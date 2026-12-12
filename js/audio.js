const PENTATONIC = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0, 1046.5];

class AudioSynthesizer {
  constructor() {
    this.ctx = null;
    this.masterFilter = null;
    this.masterGain = null;
    this.muted = false;
    this.slowMoActive = false;

    this.ambient = null;
    this.ambientTier = 0;
    this.ambientStopTimer = null;
  }

  ensureContext() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterFilter = this.ctx.createBiquadFilter();
      this.masterFilter.type = 'lowpass';
      this.masterFilter.frequency.value = 16000;
      this.masterFilter.Q.value = 0.5;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.92;

      this.masterFilter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  getOutputNode() {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    return this.masterFilter || ctx.destination;
  }

  unlock() {
    if (this.muted) return;
    this.ensureContext();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.stopAmbientImmediate();
    }
  }

  isMuted() {
    return this.muted;
  }

  setSlowMo(isSlow) {
    const flag = Boolean(isSlow);
    if (this.slowMoActive === flag) return;
    this.slowMoActive = flag;

    if (!this.ctx || !this.masterFilter || this.muted) return;
    const now = this.ctx.currentTime;
    const targetFreq = flag ? 1650 : 16000;
    this.masterFilter.frequency.cancelScheduledValues(now);
    this.masterFilter.frequency.setTargetAtTime(targetFreq, now, 0.045);

    if (flag) {
      this.playTone(146.83, {
        type: 'sine',
        attack: 0.01,
        decay: 0.14,
        volume: 0.055,
        endFreq: 110
      });
    }
  }

  ensureAmbientNodes() {
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out) return null;
    if (this.ambient) return this.ambient;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(200, now);
    filter.Q.setValueAtTime(0.7, now);

    const baseGain = ctx.createGain();
    baseGain.gain.setValueAtTime(0.0001, now);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.0001, now);

    // D2 + A2 тёплая квинтовая основа
    const oscRoot = ctx.createOscillator();
    oscRoot.type = 'sine';
    oscRoot.frequency.setValueAtTime(73.42, now);

    const oscFifth = ctx.createOscillator();
    oscFifth.type = 'triangle';
    oscFifth.frequency.setValueAtTime(110.0, now);

    // Высокая гармоническая ступень для комбо x4..x5
    const oscHarm = ctx.createOscillator();
    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(220.0, now);

    // Мягкий LFO дыхания фильтра (~1.1 Гц)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(1.1, now);

    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(36, now);

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    oscRoot.connect(baseGain);
    oscFifth.connect(baseGain);
    oscHarm.connect(harmGain);

    baseGain.connect(filter);
    harmGain.connect(filter);
    filter.connect(out);

    oscRoot.start(now);
    oscFifth.start(now);
    oscHarm.start(now);
    lfo.start(now);

    this.ambient = {
      filter,
      baseGain,
      harmGain,
      oscRoot,
      oscFifth,
      oscHarm,
      lfo,
      lfoGain
    };
    return this.ambient;
  }

  stopAmbientImmediate() {
    if (this.ambientStopTimer) {
      clearTimeout(this.ambientStopTimer);
      this.ambientStopTimer = null;
    }
    this.ambientTier = 0;
    if (!this.ambient) return;

    const nodes = this.ambient;
    this.ambient = null;
    try {
      if (this.ctx) {
        const now = this.ctx.currentTime;
        nodes.baseGain.gain.cancelScheduledValues(now);
        nodes.harmGain.gain.cancelScheduledValues(now);
        nodes.baseGain.gain.setTargetAtTime(0.0001, now, 0.05);
        nodes.harmGain.gain.setTargetAtTime(0.0001, now, 0.05);
      }
      setTimeout(() => {
        try { nodes.oscRoot.stop(); } catch (_) {}
        try { nodes.oscFifth.stop(); } catch (_) {}
        try { nodes.oscHarm.stop(); } catch (_) {}
        try { nodes.lfo.stop(); } catch (_) {}
        try { nodes.filter.disconnect(); } catch (_) {}
      }, 180);
    } catch (_) {}
  }

  /**
   * Плавное управление фоновым эмбиент-пульсом по текущему комбо (x1: тишина, x2-x3: пульс, x4-x5: гармония).
   */
  updateAmbient(combo = 1, active = false) {
    const desiredTier = !this.muted && active && combo >= 2 ? Math.min(5, combo) : 0;
    if (desiredTier === this.ambientTier) return;
    this.ambientTier = desiredTier;

    if (desiredTier === 0) {
      if (!this.ambient || !this.ctx) return;
      const now = this.ctx.currentTime;
      this.ambient.baseGain.gain.cancelScheduledValues(now);
      this.ambient.harmGain.gain.cancelScheduledValues(now);
      this.ambient.baseGain.gain.setTargetAtTime(0.0001, now, 0.16);
      this.ambient.harmGain.gain.setTargetAtTime(0.0001, now, 0.16);

      if (this.ambientStopTimer) clearTimeout(this.ambientStopTimer);
      this.ambientStopTimer = setTimeout(() => {
        if (this.ambientTier === 0) {
          this.stopAmbientImmediate();
        }
      }, 650);
      return;
    }

    if (this.ambientStopTimer) {
      clearTimeout(this.ambientStopTimer);
      this.ambientStopTimer = null;
    }

    const amb = this.ensureAmbientNodes();
    if (!amb || !this.ctx) return;

    const now = this.ctx.currentTime;
    let baseVol = 0.024;
    let harmVol = 0.0001;
    let cutoff = 205;
    let harmFreq = 220.0;

    if (desiredTier === 3) {
      baseVol = 0.031;
      harmVol = 0.004;
      cutoff = 220;
      harmFreq = 220.0;
    } else if (desiredTier === 4) {
      baseVol = 0.034;
      harmVol = 0.014;
      cutoff = 285;
      harmFreq = 220.0;
    } else if (desiredTier >= 5) {
      baseVol = 0.035;
      harmVol = 0.020;
      cutoff = 330;
      harmFreq = 293.66;
    }

    amb.baseGain.gain.cancelScheduledValues(now);
    amb.harmGain.gain.cancelScheduledValues(now);
    amb.filter.frequency.cancelScheduledValues(now);
    amb.oscHarm.frequency.cancelScheduledValues(now);

    amb.baseGain.gain.setTargetAtTime(baseVol, now, 0.2);
    amb.harmGain.gain.setTargetAtTime(harmVol, now, 0.22);
    amb.filter.frequency.setTargetAtTime(cutoff, now, 0.22);
    amb.oscHarm.frequency.setTargetAtTime(harmFreq, now, 0.15);
  }

  spatialFromArena(x, y, w, h) {
    if (!Number.isFinite(x) || !Number.isFinite(w) || w <= 0) {
      return { pan: 0, depthGain: 1 };
    }
    const nx = Math.max(-1, Math.min(1, (x / w) * 2 - 1));
    const ny =
      Number.isFinite(y) && Number.isFinite(h) && h > 0
        ? Math.max(0, Math.min(1, y / h))
        : 0.5;
    return {
      pan: nx * 0.62,
      depthGain: 0.85 + ny * 0.17
    };
  }

  playTone(
    freq,
    {
      type = 'sine',
      delay = 0,
      attack = 0.005,
      decay = 0.12,
      volume = 0.12,
      endFreq = null,
      pan = 0,
      depthGain = 1
    } = {}
  ) {
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + decay);
    }

    const effVol = Math.max(0.0002, volume * depthGain);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(effVol, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);

    osc.connect(gain);

    if (typeof ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.01) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), start);
      gain.connect(panner);
      panner.connect(out);
    } else {
      gain.connect(out);
    }

    osc.start(start);
    osc.stop(start + attack + decay + 0.015);
  }

  playUiTap() {
    this.playTone(PENTATONIC[4], {
      type: 'sine',
      attack: 0.002,
      decay: 0.028,
      volume: 0.055,
      endFreq: PENTATONIC[1]
    });
  }

  playCollect(combo = 1, stepIndex = 0, spatial = {}) {
    const idx = Math.min(PENTATONIC.length - 2, Math.max(0, combo - 1 + (stepIndex % 3)));
    const baseFreq = PENTATONIC[idx];
    const fifthFreq = PENTATONIC[Math.min(PENTATONIC.length - 1, idx + 2)];

    this.playTone(baseFreq * 1.02, {
      type: 'sine',
      attack: 0.004,
      decay: 0.13,
      volume: 0.14,
      endFreq: baseFreq,
      pan: spatial.pan || 0,
      depthGain: spatial.depthGain || 1
    });

    this.playTone(fifthFreq, {
      type: 'triangle',
      delay: 0.012,
      attack: 0.004,
      decay: 0.075,
      volume: 0.046,
      pan: spatial.pan || 0,
      depthGain: spatial.depthGain || 1
    });
  }

  playGraze(spatial = {}) {
    this.playTone(PENTATONIC[8], {
      type: 'triangle',
      attack: 0.003,
      decay: 0.055,
      volume: 0.072,
      endFreq: PENTATONIC[9],
      pan: spatial.pan || 0,
      depthGain: spatial.depthGain || 1
    });
  }

  playShieldReady(spatial = {}) {
    this.playTone(PENTATONIC[6], {
      type: 'sine',
      attack: 0.004,
      decay: 0.11,
      volume: 0.095,
      pan: spatial.pan || 0
    });
    this.playTone(PENTATONIC[9], {
      type: 'sine',
      delay: 0.045,
      attack: 0.004,
      decay: 0.16,
      volume: 0.105,
      pan: spatial.pan || 0
    });
  }

  playShieldBreak(spatial = {}) {
    this.playTone(PENTATONIC[5], {
      type: 'triangle',
      attack: 0.003,
      decay: 0.2,
      volume: 0.18,
      endFreq: PENTATONIC[0] * 0.5,
      pan: spatial.pan || 0
    });
    this.playTone(PENTATONIC[7], {
      type: 'sine',
      attack: 0.003,
      decay: 0.14,
      volume: 0.1,
      endFreq: PENTATONIC[3],
      pan: spatial.pan || 0
    });
  }

  playNeedleEye(spatial = {}) {
    const chord = [PENTATONIC[5], PENTATONIC[6], PENTATONIC[8], PENTATONIC[9]];
    for (let i = 0; i < chord.length; i++) {
      this.playTone(chord[i], {
        type: i % 2 === 0 ? 'sine' : 'triangle',
        delay: i * 0.028,
        attack: 0.004,
        decay: 0.24,
        volume: 0.088,
        pan: (spatial.pan || 0) * 0.7
      });
    }
  }

  playPurge(spatial = {}) {
    this.playTone(PENTATONIC[0] * 0.75, {
      type: 'sine',
      attack: 0.01,
      decay: 0.28,
      volume: 0.2,
      endFreq: 68,
      pan: (spatial.pan || 0) * 0.5
    });
    this.playTone(PENTATONIC[4], {
      type: 'sine',
      delay: 0.02,
      attack: 0.006,
      decay: 0.22,
      volume: 0.082,
      endFreq: PENTATONIC[7],
      pan: spatial.pan || 0
    });
  }

  playDuelWin() {
    const notes = [PENTATONIC[3], PENTATONIC[5], PENTATONIC[6], PENTATONIC[8]];
    for (let i = 0; i < notes.length; i++) {
      this.playTone(notes[i], {
        type: 'sine',
        delay: i * 0.055,
        attack: 0.005,
        decay: 0.2,
        volume: 0.11
      });
    }
  }

  playLevelWin() {
    const notes = [PENTATONIC[4], PENTATONIC[5], PENTATONIC[7], PENTATONIC[9]];
    for (let i = 0; i < notes.length; i++) {
      this.playTone(notes[i], {
        type: i === 3 ? 'triangle' : 'sine',
        delay: i * 0.065,
        attack: 0.005,
        decay: 0.26,
        volume: 0.12
      });
    }
  }

  playBumperHit(spatial = {}) {
    this.playTone(PENTATONIC[2], {
      type: 'triangle',
      attack: 0.003,
      decay: 0.11,
      volume: 0.14,
      endFreq: PENTATONIC[5],
      pan: spatial.pan || 0,
      depthGain: spatial.depthGain || 1
    });
    this.playTone(PENTATONIC[6], {
      type: 'sine',
      delay: 0.015,
      attack: 0.003,
      decay: 0.09,
      volume: 0.065,
      pan: spatial.pan || 0
    });
  }

  playPortalWarp(spatial = {}) {
    this.playTone(PENTATONIC[4], {
      type: 'sine',
      attack: 0.004,
      decay: 0.14,
      volume: 0.11,
      endFreq: PENTATONIC[8],
      pan: spatial.pan || 0
    });
    this.playTone(PENTATONIC[7], {
      type: 'triangle',
      delay: 0.04,
      attack: 0.004,
      decay: 0.16,
      volume: 0.09,
      endFreq: PENTATONIC[9],
      pan: -(spatial.pan || 0)
    });
  }

  playBeamWarning(spatial = {}) {
    this.playTone(PENTATONIC[7], {
      type: 'sine',
      attack: 0.002,
      decay: 0.045,
      volume: 0.048,
      endFreq: PENTATONIC[6],
      pan: spatial.pan || 0
    });
  }

  playTutorialStep() {
    this.playTone(PENTATONIC[5], {
      type: 'sine',
      attack: 0.004,
      decay: 0.12,
      volume: 0.09,
      endFreq: PENTATONIC[7]
    });
  }

  playGameOver() {
    this.updateAmbient(1, false);
    const ctx = this.ensureContext();
    const out = this.getOutputNode();
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const body = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(62, now + 0.28);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(PENTATONIC[0] * 0.5, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.28);

    body.type = 'triangle';
    body.frequency.setValueAtTime(98, now);
    body.frequency.exponentialRampToValueAtTime(34, now + 0.24);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    osc.connect(filter);
    body.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(now);
    body.start(now);
    osc.stop(now + 0.31);
    body.stop(now + 0.26);
  }
}

export const audio = new AudioSynthesizer();
