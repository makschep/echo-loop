// Единая мягкая пентатоническая гармония (D minor / F major pentatonic):
// D4 (293.66), F4 (349.23), G4 (392.00), A4 (440.00), C5 (523.25),
// D5 (587.33), F5 (698.46), G5 (783.99), A5 (880.00), C6 (1046.50)
const PENTATONIC = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0, 1046.5];

class AudioSynthesizer {
  constructor() {
    this.ctx = null;
    this.masterFilter = null;
    this.masterGain = null;
    this.muted = false;
    this.slowMoActive = false;
  }

  ensureContext() {
    if (this.muted) return null;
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
    const targetFreq = flag ? 1750 : 16000;
    this.masterFilter.frequency.cancelScheduledValues(now);
    this.masterFilter.frequency.setTargetAtTime(targetFreq, now, 0.045);
  }

  playTone(freq, { type = 'sine', delay = 0, attack = 0.005, decay = 0.12, volume = 0.12, endFreq = null } = {}) {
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

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);

    osc.connect(gain);
    gain.connect(out);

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

  playCollect(combo = 1, stepIndex = 0) {
    // Ступени комбо движутся вверх по пентатонике, создавая мелодичный поток
    const idx = Math.min(PENTATONIC.length - 2, Math.max(0, (combo - 1) + (stepIndex % 3)));
    const baseFreq = PENTATONIC[idx];
    const fifthFreq = PENTATONIC[Math.min(PENTATONIC.length - 1, idx + 2)];

    this.playTone(baseFreq * 1.02, {
      type: 'sine',
      attack: 0.004,
      decay: 0.13,
      volume: 0.14,
      endFreq: baseFreq
    });

    this.playTone(fifthFreq, {
      type: 'triangle',
      delay: 0.012,
      attack: 0.004,
      decay: 0.075,
      volume: 0.045
    });
  }

  playGraze() {
    // Высокий короткий гармонический импульс (A5 -> C6)
    this.playTone(PENTATONIC[8], {
      type: 'triangle',
      attack: 0.003,
      decay: 0.055,
      volume: 0.07,
      endFreq: PENTATONIC[9]
    });
  }

  playShieldReady() {
    // Мягкий восходящий двузвучный интервал готовности щита (F5 -> C6)
    this.playTone(PENTATONIC[6], {
      type: 'sine',
      attack: 0.004,
      decay: 0.11,
      volume: 0.095
    });
    this.playTone(PENTATONIC[9], {
      type: 'sine',
      delay: 0.045,
      attack: 0.004,
      decay: 0.16,
      volume: 0.105
    });
  }

  playShieldBreak() {
    // Упругий защитный импульс поглощения удара (D5 -> D4 + гармонический обертон)
    this.playTone(PENTATONIC[5], {
      type: 'triangle',
      attack: 0.003,
      decay: 0.2,
      volume: 0.18,
      endFreq: PENTATONIC[0] * 0.5
    });
    this.playTone(PENTATONIC[7], {
      type: 'sine',
      attack: 0.003,
      decay: 0.14,
      volume: 0.1,
      endFreq: PENTATONIC[3]
    });
  }

  playNeedleEye() {
    // Хрустальный пентатонический аккорд «Игольное ушко» (D5 - F5 - A5 - C6)
    const chord = [PENTATONIC[5], PENTATONIC[6], PENTATONIC[8], PENTATONIC[9]];
    for (let i = 0; i < chord.length; i++) {
      this.playTone(chord[i], {
        type: i % 2 === 0 ? 'sine' : 'triangle',
        delay: i * 0.028,
        attack: 0.004,
        decay: 0.24,
        volume: 0.085
      });
    }
  }

  playPurge() {
    // Глубокий очищающий бас + светлый пентатонический обертон
    this.playTone(PENTATONIC[0] * 0.75, {
      type: 'sine',
      attack: 0.01,
      decay: 0.28,
      volume: 0.2,
      endFreq: 68
    });
    this.playTone(PENTATONIC[4], {
      type: 'sine',
      delay: 0.02,
      attack: 0.006,
      decay: 0.22,
      volume: 0.08,
      endFreq: PENTATONIC[7]
    });
  }

  playDuelWin() {
    // Победная восходящая фраза при побитии счёта друга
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

  playGameOver() {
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
