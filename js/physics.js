import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { createRNG, getTodayUTC } from './rng.js';

function smoothTrapezoidProgress(tVal, easeFrac = CONFIG.echoEaseFraction) {
  if (tVal <= 0) return 0;
  if (tVal >= 1) return 1;
  const e = Math.min(0.45, Math.max(0.04, easeFrac));
  const norm = 1 - e;

  if (tVal < e) {
    return (0.5 * tVal - (e / (2 * Math.PI)) * Math.sin((Math.PI * tVal) / e)) / norm;
  }
  if (tVal <= 1 - e) {
    return (tVal - 0.5 * e) / norm;
  }
  const rem = 1 - tVal;
  return 1 - (0.5 * rem - (e / (2 * Math.PI)) * Math.sin((Math.PI * rem) / e)) / norm;
}

/**
 * Итеративное прореживание записанной траектории (Ramer-Douglas-Peucker)
 * Удаляет почти коллинеарные точки с отклонением < epsilon (1.4 px), сохраняя края.
 */
export function simplifyPathRDP(points, epsilon = CONFIG.pathSimplifyEpsilon) {
  const n = points ? points.length : 0;
  if (n <= 2) return points ? points.slice() : [];

  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;

  const epsSq = epsilon * epsilon;
  const stack = [0, n - 1];

  while (stack.length > 0) {
    const end = stack.pop();
    const start = stack.pop();
    if (end - start <= 1) continue;

    const ax = points[start].x;
    const ay = points[start].y;
    const bx = points[end].x;
    const by = points[end].y;
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;

    let maxDistSq = -1;
    let index = -1;

    for (let i = start + 1; i < end; i++) {
      const px = points[i].x;
      const py = points[i].y;
      let distSq = 0;

      if (lenSq < 1e-6) {
        const vx = px - ax;
        const vy = py - ay;
        distSq = vx * vx + vy * vy;
      } else {
        let proj = ((px - ax) * dx + (py - ay) * dy) / lenSq;
        proj = proj < 0 ? 0 : proj > 1 ? 1 : proj;
        const cx = ax + proj * dx;
        const cy = ay + proj * dy;
        const ex = px - cx;
        const ey = py - cy;
        distSq = ex * ex + ey * ey;
      }

      if (distSq > maxDistSq) {
        maxDistSq = distSq;
        index = i;
      }
    }

    if (maxDistSq > epsSq && index !== -1) {
      keep[index] = 1;
      stack.push(start, index, index, end);
    }
  }

  const simplified = [];
  for (let i = 0; i < n; i++) {
    if (keep[i]) {
      simplified.push({ x: points[i].x, y: points[i].y });
    }
  }
  return simplified;
}

export function sampleArcPingPong(echo, motionTime) {
  const pts = echo.points;
  if (!pts || pts.length === 0) {
    return { x: 0, y: 0, movingForward: true };
  }
  if (pts.length === 1 || echo.totalLength < 1.5) {
    return { x: pts[0].x, y: pts[0].y, movingForward: true };
  }

  const travelDur = echo.travelDuration;
  const pause = CONFIG.echoTurnaroundPause;
  const legPeriod = travelDur + pause;
  const cyclePeriod = legPeriod * 2;

  const tCycle = ((motionTime % cyclePeriod) + cyclePeriod) % cyclePeriod;
  let frac = 0;
  let movingForward = true;

  if (tCycle < travelDur) {
    frac = smoothTrapezoidProgress(tCycle / travelDur);
    movingForward = true;
  } else if (tCycle < legPeriod) {
    frac = 1;
    movingForward = false;
  } else if (tCycle < legPeriod + travelDur) {
    frac = 1 - smoothTrapezoidProgress((tCycle - legPeriod) / travelDur);
    movingForward = false;
  } else {
    frac = 0;
    movingForward = true;
  }

  const targetDist = frac * echo.totalLength;
  const cum = echo.cumDist;

  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= targetDist) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const d0 = cum[lo];
  const d1 = cum[hi];
  const span = d1 - d0;
  const alpha = span > 1e-5 ? (targetDist - d0) / span : 0;

  return {
    x: pts[lo].x + (pts[hi].x - pts[lo].x) * alpha,
    y: pts[lo].y + (pts[hi].y - pts[lo].y) * alpha,
    movingForward
  };
}

function buildCumulativeDistances(points) {
  const cumDist = new Array(points.length);
  cumDist[0] = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    cumDist[i] = cumDist[i - 1] + Math.hypot(dx, dy);
  }
  return {
    cumDist,
    totalLength: cumDist[points.length - 1] || 0
  };
}

export function createIdentityMat3() {
  return [
    0.866, 0.25, 0.433,
    -0.5, 0.433, 0.75,
    0.0, -0.866, 0.5
  ];
}

export function rollSphereMatrix(mat, dx, dy, radius) {
  const dist = Math.hypot(dx, dy);
  if (dist < 0.04 || radius <= 1) return;

  const kx = -dy / dist;
  const ky = dx / dist;
  const angle = Math.min(0.65, dist / radius);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const omc = 1 - c;

  for (let i = 0; i < 9; i += 3) {
    const vx = mat[i];
    const vy = mat[i + 1];
    const vz = mat[i + 2];

    const dot = kx * vx + ky * vy;
    const cx = ky * vz;
    const cy = -kx * vz;
    const cz = kx * vy - ky * vx;

    mat[i] = vx * c + cx * s + kx * dot * omc;
    mat[i + 1] = vy * c + cy * s + ky * dot * omc;
    mat[i + 2] = vz * c + cz * s;
  }

  const l0 = Math.hypot(mat[0], mat[1], mat[2]) || 1;
  mat[0] /= l0; mat[1] /= l0; mat[2] /= l0;

  const d01 = mat[0] * mat[3] + mat[1] * mat[4] + mat[2] * mat[5];
  mat[3] -= d01 * mat[0];
  mat[4] -= d01 * mat[1];
  mat[5] -= d01 * mat[2];
  const l1 = Math.hypot(mat[3], mat[4], mat[5]) || 1;
  mat[3] /= l1; mat[4] /= l1; mat[5] /= l1;

  mat[6] = mat[1] * mat[5] - mat[2] * mat[4];
  mat[7] = mat[2] * mat[3] - mat[0] * mat[5];
  mat[8] = mat[0] * mat[4] - mat[1] * mat[3];
}

export class GameWorld {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;

    this.width = 360;
    this.height = 560;
    this.playerRadius = 14;
    this.echoRadius = 11.2;
    this.beaconRadius = 11.8;

    this.mode = 'classic';
    this.levelConfig = null;
    this.dateStr = getTodayUTC();
    this.rng = createRNG('classic', this.dateStr);

    this.player = {
      x: 180,
      y: 280,
      r: 14,
      dx: 0,
      dy: 0,
      zHop: 0,
      vzHop: 0,
      zFloat: 0,
      rot: createIdentityMat3()
    };

    this.beacons = [];
    this.nextBeacon = null;
    this.echoes = [];
    this.pillars = [];
    this.movingPillars = [];
    this.allCollidablePillars = [];
    this.bumpers = [];
    this.streams = [];
    this.wells = [];
    this.portals = [];
    this.pulseBeams = [];
    this.allRoundPaths = [];
    this.beaconHistory = [];
    this.rings = [];

    this.shrinkRatio = 0;
    this.targetShrinkRatio = 0;

    // Фаза ожидания первого касания
    this.hasStartedMoving = false;

    // «Призрак личного рекорда дня»
    this.loadedDailyGhost = null;
    this.recordedGhostFlat = [];
    this.nextGhostSampleTime = 0;
    this.ghostMarker = {
      active: false,
      x: 0,
      y: 0,
      alpha: 0,
      trail: [
        { x: 0, y: 0 },
        { x: 0, y: 0 },
        { x: 0, y: 0 }
      ],
      trailCount: 0
    };

    this.tutorialStep = 0;
    this.floorSource = null; // 'tutorial' | 'level' | 'tip' | null
    this.floorText = '';
    this.floorSubText = '';
    this.floorTextAlpha = 0;

    this.currentPath = [];
    this.segmentTime = 0;
    this.lastRecordTime = 0;

    this.score = 0;
    this.beaconsCollected = 0;
    this.spawnSerial = 0;
    this.grazes = 0;
    this.combo = 1;
    this.maxComboReached = 1;
    this.comboTimer = 0;

    this.shieldCharge = 0;
    this.hasShield = false;
    this.shieldsChargedTotal = 0;
    this.shieldsBrokenTotal = 0;
    this.needleEyesTotal = 0;
    this.bumperHitsTotal = 0;
    this.portalWarpsTotal = 0;
    this.invulnTimer = 0;

    this.roundSimTime = 0;
    this.lastGrazeEvent = null;
    this.lastNeedleTime = -10;

    this.focusTime = CONFIG.focusMaxTime;
    this.focusUsedTotal = 0;
    this.timeScale = 1.0;
    this.isSlowMo = false;

    this.hitstopTimer = 0;
    this.arenaSpring = { x: 0, y: 0, vx: 0, vy: 0 };
    this.post12NormalCounter = 0;

    this.crossToggle = 0;
    this.bossPhase = 1;

    this.isOver = false;
    this.isVictory = false;
    this.failReasonKey = '';
  }

  computeRadii(w, h) {
    const base = Math.round(Math.min(w, h) * CONFIG.sphereRadiusRatio);
    this.playerRadius = Math.max(CONFIG.sphereRadiusMin, Math.min(CONFIG.sphereRadiusMax, base));
    this.echoRadius = Number((this.playerRadius * CONFIG.echoRadiusFactor).toFixed(2));
    this.beaconRadius = Number((this.playerRadius * CONFIG.beaconRadiusFactor).toFixed(2));
    this.player.r = this.playerRadius;
  }

  getActiveBounds() {
    const insetX = this.width * this.shrinkRatio * 0.5;
    const insetY = this.height * this.shrinkRatio * 0.5;
    return {
      minX: insetX,
      maxX: this.width - insetX,
      minY: insetY,
      maxY: this.height - insetY,
      width: this.width - insetX * 2,
      height: this.height - insetY * 2
    };
  }

  setArenaSize(w, h) {
    const newW = Math.max(220, w);
    const newH = Math.max(260, h);

    if (this.width > 0 && this.height > 0 && (newW !== this.width || newH !== this.height)) {
      const sx = newW / this.width;
      const sy = newH / this.height;

      this.player.x *= sx;
      this.player.y *= sy;

      const scaleBeacon = (b) => {
        if (!b) return;
        b.anchorX *= sx;
        b.anchorY *= sy;
        b.x *= sx;
        b.y *= sy;
      };

      for (const b of this.beacons) scaleBeacon(b);
      scaleBeacon(this.nextBeacon);

      const minDim = Math.min(newW, newH);
      for (const p of this.pillars) {
        p.x = p.nx * newW;
        p.y = p.ny * newH;
        p.r = minDim * p.rRatio;
      }
      for (const mp of this.movingPillars) {
        mp.x1 = mp.nx1 * newW;
        mp.y1 = mp.ny1 * newH;
        mp.x2 = mp.nx2 * newW;
        mp.y2 = mp.ny2 * newH;
        mp.r = minDim * mp.rRatio;
        const s = 0.5 - 0.5 * Math.cos(mp.t + mp.phase * Math.PI * 2);
        mp.x = mp.x1 + (mp.x2 - mp.x1) * s;
        mp.y = mp.y1 + (mp.y2 - mp.y1) * s;
      }
      for (const b of this.bumpers) {
        b.x = b.nx * newW;
        b.y = b.ny * newH;
        b.r = minDim * b.rRatio;
      }
      for (const st of this.streams) {
        st.x = st.nx * newW;
        st.y = st.ny * newH;
        st.w = st.nw * newW;
        st.h = st.nh * newH;
      }
      for (const w of this.wells) {
        w.x = w.nx * newW;
        w.y = w.ny * newH;
        w.radius = minDim * w.rRatio;
        w.coreR = Math.max(10, minDim * 0.036);
      }
      for (const port of this.portals) {
        port.ax = port.nax * newW;
        port.ay = port.nay * newH;
        port.bx = port.nbx * newW;
        port.by = port.nby * newH;
        port.r = minDim * CONFIG.portalRadiusRatio;
      }
      for (const bm of this.pulseBeams) {
        bm.x1 = bm.nx1 * newW;
        bm.y1 = bm.ny1 * newH;
        bm.x2 = bm.nx2 * newW;
        bm.y2 = bm.ny2 * newH;
      }

      for (const pt of this.currentPath) {
        pt.x *= sx;
        pt.y *= sy;
      }

      for (const echo of this.echoes) {
        echo.x *= sx;
        echo.y *= sy;
        for (const pt of echo.points) {
          pt.x *= sx;
          pt.y *= sy;
        }
        const arc = buildCumulativeDistances(echo.points);
        echo.cumDist = arc.cumDist;
        echo.totalLength = arc.totalLength;
        const effLen = Math.max(CONFIG.minArcEffectiveLength, echo.totalLength);
        echo.travelDuration = effLen / echo.speedPx;
        echo.cycleDuration = 2 * (echo.travelDuration + CONFIG.echoTurnaroundPause);
        if (!echo.isEternal) {
          echo.maxActiveTime = echo.cycleDuration * CONFIG.echoMaxCycles;
        }
      }

      for (const record of this.allRoundPaths) {
        for (const pt of record.points) {
          pt.x *= sx;
          pt.y *= sy;
        }
      }

      for (const b of this.beaconHistory) {
        b.x *= sx;
        b.y *= sy;
      }
    }

    this.width = newW;
    this.height = newH;
    this.computeRadii(newW, newH);
    for (const b of this.beacons) b.r = this.beaconRadius;
    if (this.nextBeacon) this.nextBeacon.r = this.beaconRadius;
    for (const echo of this.echoes) {
      echo.r = this.echoRadius;
    }
    this.updateDailyGhostPlayback();
  }

  refreshLocalizedStrings(hintsEnabled = true) {
    if (this.floorSource === 'tutorial') {
      if (this.tutorialStep === 1) {
        this.floorText = t('tutStep1Title');
        this.floorSubText = t('tutStep1Sub');
      } else if (this.tutorialStep === 2) {
        this.floorText = t('tutStep2Title');
        this.floorSubText = t('tutStep2Sub');
      } else if (this.tutorialStep === 3) {
        this.floorText = t('tutStep3Title');
        this.floorSubText = t('tutStep3Sub');
      }
    } else if (this.floorSource === 'level' && this.levelConfig) {
      if (hintsEnabled) {
        this.floorText = t('levelFloorHeader', {
          id: this.levelConfig.id,
          name: this.levelConfig.name.toUpperCase()
        });
        this.floorSubText = this.levelConfig.floorHint;
      } else {
        this.floorTextAlpha = 0;
      }
    } else if (this.floorSource === 'tip') {
      if (hintsEnabled) {
        this.floorText = t('tacticalTipTitle');
        this.floorSubText = t('tacticalTipSub');
      } else {
        this.floorTextAlpha = 0;
      }
    }
  }

  showTacticalTip() {
    this.floorSource = 'tip';
    this.floorText = t('tacticalTipTitle');
    this.floorSubText = t('tacticalTipSub');
    this.floorTextAlpha = 0.95;
  }

  reset(mode, width, height, options = {}) {
    this.width = Math.max(220, width);
    this.height = Math.max(260, height);
    this.computeRadii(this.width, this.height);

    this.mode = mode;
    this.levelConfig = mode === 'level' ? options.levelConfig || null : null;
    this.dateStr = options.customDateStr || getTodayUTC();

    if (mode === 'level' && this.levelConfig) {
      this.rng = createRNG('level', this.dateStr, `ECHO_LOOP_LEVEL_V3_${this.levelConfig.id}`);
    } else if (mode === 'tutorial') {
      this.rng = createRNG('tutorial', this.dateStr, 'ECHO_LOOP_TUTORIAL_V3');
    } else {
      this.rng = createRNG(this.mode === 'daily' ? 'daily' : 'classic', this.dateStr);
    }

    const pStart = this.levelConfig?.playerStart || { x: 0.5, y: 0.5 };
    this.player.x = this.width * pStart.x;
    this.player.y = this.height * pStart.y;
    this.player.r = this.playerRadius;
    this.player.dx = 0;
    this.player.dy = 0;
    this.player.zHop = 0;
    this.player.vzHop = 0;
    this.player.zFloat = 0;
    this.player.rot = createIdentityMat3();

    this.beacons = [];
    this.nextBeacon = null;
    this.echoes = [];
    this.pillars = [];
    this.movingPillars = [];
    this.allCollidablePillars = [];
    this.bumpers = [];
    this.streams = [];
    this.wells = [];
    this.portals = [];
    this.pulseBeams = [];
    this.allRoundPaths = [];
    this.beaconHistory = [];
    this.rings = [];

    this.shrinkRatio = 0;
    this.targetShrinkRatio = 0;
    this.hasStartedMoving = false;

    // Инициализация записи и воспроизведения «Призрака рекорда дня»
    this.loadedDailyGhost = mode === 'daily' && options.dailyGhost ? options.dailyGhost : null;
    this.recordedGhostFlat = [];
    this.nextGhostSampleTime = 0;
    this.ghostMarker.active = false;
    this.ghostMarker.alpha = 0;
    this.ghostMarker.trailCount = 0;

    this.score = 0;
    this.beaconsCollected = 0;
    this.spawnSerial = 0;
    this.grazes = 0;
    this.combo = 1;
    this.maxComboReached = 1;
    this.comboTimer = 0;

    this.shieldCharge = 0;
    this.hasShield = false;
    this.shieldsChargedTotal = 0;
    this.shieldsBrokenTotal = 0;
    this.needleEyesTotal = 0;
    this.bumperHitsTotal = 0;
    this.portalWarpsTotal = 0;
    this.invulnTimer = 0;

    this.roundSimTime = 0;
    this.lastGrazeEvent = null;
    this.lastNeedleTime = -10;

    this.focusTime = CONFIG.focusMaxTime;
    this.focusUsedTotal = 0;
    this.timeScale = 1.0;
    this.isSlowMo = false;

    this.hitstopTimer = 0;
    this.arenaSpring = { x: 0, y: 0, vx: 0, vy: 0 };
    this.post12NormalCounter = 0;
    this.crossToggle = 0;
    this.bossPhase = 1;

    this.isOver = false;
    this.isVictory = false;
    this.failReasonKey = '';

    this.tutorialStep = 0;
    this.floorSource = null;
    this.floorText = '';
    this.floorSubText = '';
    this.floorTextAlpha = 0;

    this.startNewPathSegment();

    if (this.mode === 'tutorial') {
      this.setupTutorial();
      return;
    }

    if (this.levelConfig) {
      this.setupLevelEntities(this.levelConfig, Boolean(options.hintsEnabled));
    }

    const twin = this.isTwinBeaconsActive();
    const b1 = this.nextSpawnedBeacon(this.player.x, this.player.y);
    this.beacons.push(b1);

    if (twin) {
      const b2 = this.nextSpawnedBeacon(b1.anchorX, b1.anchorY);
      this.beacons.push(b2);
    }

    this.nextBeacon = this.nextSpawnedBeacon(b1.anchorX, b1.anchorY);
    this.updateDailyGhostPlayback();
  }

  sampleDailyGhostRecord(force = false) {
    if (this.mode !== 'daily') return;
    if (this.recordedGhostFlat.length >= CONFIG.dailyGhostMaxPoints * 2) return;
    if (!force && this.roundSimTime < this.nextGhostSampleTime) return;

    const nx = Math.round((this.player.x / Math.max(1, this.width)) * 10000) / 10000;
    const ny = Math.round((this.player.y / Math.max(1, this.height)) * 10000) / 10000;
    this.recordedGhostFlat.push(nx, ny);
    if (!force) {
      this.nextGhostSampleTime += CONFIG.dailyGhostStepSec;
    }
  }

  sampleGhostPointAt(simTime, out) {
    const g = this.loadedDailyGhost;
    if (!g || !Array.isArray(g.pts) || g.pts.length < 4) return false;

    const step = g.step || CONFIG.dailyGhostStepSec;
    const count = g.pts.length >> 1;
    const maxTime = (count - 1) * step;
    if (simTime > maxTime + 0.65) return false;

    const clampedT = Math.max(0, Math.min(maxTime, simTime));
    const exactIdx = clampedT / step;
    const i0 = Math.min(count - 1, Math.floor(exactIdx));
    const i1 = Math.min(count - 1, i0 + 1);
    const frac = exactIdx - i0;

    const x0 = g.pts[i0 * 2] * this.width;
    const y0 = g.pts[i0 * 2 + 1] * this.height;
    const x1 = g.pts[i1 * 2] * this.width;
    const y1 = g.pts[i1 * 2 + 1] * this.height;

    out.x = x0 + (x1 - x0) * frac;
    out.y = y0 + (y1 - y0) * frac;
    return true;
  }

  updateDailyGhostPlayback() {
    const gm = this.ghostMarker;
    const g = this.loadedDailyGhost;
    if (this.mode !== 'daily' || !g || !Array.isArray(g.pts) || g.pts.length < 4) {
      gm.active = false;
      return;
    }

    const step = g.step || CONFIG.dailyGhostStepSec;
    const count = g.pts.length >> 1;
    const maxTime = (count - 1) * step;

    if (!this.sampleGhostPointAt(this.roundSimTime, gm)) {
      gm.active = false;
      return;
    }

    gm.active = true;
    if (this.roundSimTime > maxTime) {
      gm.alpha = Math.max(0, 1 - (this.roundSimTime - maxTime) / 0.65);
    } else {
      gm.alpha = this.hasStartedMoving ? 1.0 : 0.55;
    }

    let tc = 0;
    for (let k = 1; k <= 3; k++) {
      const prevT = this.roundSimTime - k * 0.12;
      if (prevT >= 0 && this.sampleGhostPointAt(prevT, gm.trail[tc])) {
        tc++;
      }
    }
    gm.trailCount = tc;
  }

  triggerPlayerHop(scale = 1.0) {
    this.player.vzHop = Math.max(this.player.vzHop, CONFIG.playerHopVelocity * scale);
  }

  setupTutorial() {
    this.tutorialStep = 1;
    this.floorSource = 'tutorial';
    this.floorText = t('tutStep1Title');
    this.floorSubText = t('tutStep1Sub');
    this.floorTextAlpha = 1;
    this.beacons = [];
    this.nextBeacon = null;
  }

  advanceTutorialStep(step) {
    this.tutorialStep = step;
    if (step === 2) {
      this.spawnSentry(
        {
          x1: 0.2,
          y1: 0.46,
          x2: 0.8,
          y2: 0.46,
          speed: 110,
          phase: 0
        },
        901
      );
      this.floorText = t('tutStep2Title');
      this.floorSubText = t('tutStep2Sub');
      this.floorTextAlpha = 1;
      if (this.callbacks.onTutorialStep) this.callbacks.onTutorialStep(2);
    } else if (step === 3) {
      this.floorText = t('tutStep3Title');
      this.floorSubText = t('tutStep3Sub');
      this.floorTextAlpha = 1;
      const b1 = this.nextSpawnedBeacon(this.player.x, this.player.y);
      this.beacons = [b1];
      this.nextBeacon = this.nextSpawnedBeacon(b1.anchorX, b1.anchorY);
      if (this.callbacks.onTutorialStep) this.callbacks.onTutorialStep(3);
    } else if (step === 4) {
      this.isOver = true;
      this.isVictory = true;
      if (this.callbacks.onTutorialComplete) {
        this.callbacks.onTutorialComplete();
      }
    }
  }

  getCollidablePillars() {
    this.allCollidablePillars.length = 0;
    for (let i = 0; i < this.pillars.length; i++) this.allCollidablePillars.push(this.pillars[i]);
    for (let i = 0; i < this.movingPillars.length; i++) this.allCollidablePillars.push(this.movingPillars[i]);
    for (let i = 0; i < this.wells.length; i++) {
      const w = this.wells[i];
      this.allCollidablePillars.push({ x: w.x, y: w.y, r: w.coreR });
    }
    return this.allCollidablePillars;
  }

  setupLevelEntities(lvl, hintsEnabled) {
    const minDim = Math.min(this.width, this.height);

    if (Array.isArray(lvl.pillars)) {
      for (const p of lvl.pillars) {
        this.pillars.push({
          nx: p.x, ny: p.y, rRatio: p.rRatio,
          x: p.x * this.width, y: p.y * this.height,
          r: minDim * p.rRatio, h: CONFIG.pillarHeight
        });
      }
    }

    if (Array.isArray(lvl.movingPillars)) {
      for (const mp of lvl.movingPillars) {
        const x1 = mp.x1 * this.width, y1 = mp.y1 * this.height;
        const x2 = mp.x2 * this.width, y2 = mp.y2 * this.height;
        const phase = mp.phase || 0;
        const s = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
        this.movingPillars.push({
          nx1: mp.x1, ny1: mp.y1, nx2: mp.x2, ny2: mp.y2,
          x1, y1, x2, y2,
          rRatio: mp.rRatio || 0.098,
          r: minDim * (mp.rRatio || 0.098),
          h: CONFIG.pillarHeight,
          speed: mp.speed || 1.0,
          phase, t: 0,
          x: x1 + (x2 - x1) * s, y: y1 + (y2 - y1) * s
        });
      }
    }

    if (Array.isArray(lvl.bumpers)) {
      for (const b of lvl.bumpers) {
        const rRatio = b.rRatio || CONFIG.bumperRadiusRatio;
        this.bumpers.push({
          nx: b.x, ny: b.y, rRatio,
          x: b.x * this.width, y: b.y * this.height,
          r: minDim * rRatio, h: CONFIG.bumperHeight,
          pulse: 0, hitAnim: 0, cooldown: 0
        });
      }
    }

    if (Array.isArray(lvl.streams)) {
      for (const st of lvl.streams) {
        const len = Math.hypot(st.dirX || 0, st.dirY || 0) || 1;
        this.streams.push({
          nx: st.x, ny: st.y, nw: st.w, nh: st.h,
          x: st.x * this.width, y: st.y * this.height,
          w: st.w * this.width, h: st.h * this.height,
          dirX: (st.dirX || 0) / len, dirY: (st.dirY || 0) / len,
          speed: st.speed || CONFIG.streamDefaultSpeed,
          flowOffset: 0
        });
      }
    }

    if (Array.isArray(lvl.wells)) {
      for (const w of lvl.wells) this.spawnWell(w);
    }

    if (Array.isArray(lvl.portals)) {
      for (const port of lvl.portals) {
        this.portals.push({
          nax: port.ax, nay: port.ay, nbx: port.bx, nby: port.by,
          ax: port.ax * this.width, ay: port.ay * this.height,
          bx: port.bx * this.width, by: port.by * this.height,
          r: minDim * CONFIG.portalRadiusRatio,
          cooldown: 0, pulse: 0
        });
      }
    }

    if (Array.isArray(lvl.pulseBeams)) {
      for (const bm of lvl.pulseBeams) this.spawnPulseBeam(bm);
    }

    if (Array.isArray(lvl.sentries)) {
      for (let i = 0; i < lvl.sentries.length; i++) {
        this.spawnSentry(lvl.sentries[i], 800 + i);
      }
    }

    if (lvl.chainReaction) {
      this.comboTimer = CONFIG.comboWindow;
    }

    this.floorSource = 'level';
    if (hintsEnabled && lvl.floorHint) {
      this.floorText = t('levelFloorHeader', {
        id: lvl.id,
        name: lvl.name.toUpperCase()
      });
      this.floorSubText = lvl.floorHint;
      this.floorTextAlpha = 1;
    }
  }

  spawnSentry(def, id) {
    const p1 = { x: def.x1 * this.width, y: def.y1 * this.height };
    const p2 = { x: def.x2 * this.width, y: def.y2 * this.height };
    const pts = [p1, p2];
    const { cumDist, totalLength } = buildCumulativeDistances(pts);
    const speedPx = def.speed || 115;
    const effLen = Math.max(CONFIG.minArcEffectiveLength, totalLength);
    const travelDuration = effLen / speedPx;
    const cycleDuration = 2 * (travelDuration + CONFIG.echoTurnaroundPause);

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const d = Math.hypot(dx, dy) || 1;

    const echo = {
      id,
      points: pts,
      cumDist,
      totalLength,
      speedPx,
      travelDuration,
      cycleDuration,
      maxActiveTime: Infinity,
      motionElapsed: (def.phase || 0) * cycleDuration,
      activeElapsed: 0,
      isFast: false,
      isSentry: true,
      isEternal: true,
      activationMax: 0.9,
      activationTimer: 0.9,
      forceFading: false,
      forceFadeTimer: 0,
      lifeAlpha: 1.0,
      grazeCooldown: 0,
      x: p1.x,
      y: p1.y,
      dirX: dx / d,
      dirY: dy / d,
      rot: createIdentityMat3(),
      trailDots: [],
      r: this.echoRadius
    };

    const initPos = sampleArcPingPong(echo, echo.motionElapsed);
    echo.x = initPos.x;
    echo.y = initPos.y;
    this.echoes.push(echo);
  }

  spawnWell(w) {
    const minDim = Math.min(this.width, this.height);
    const rRatio = w.rRatio || 0.25;
    this.wells.push({
      nx: w.x, ny: w.y, rRatio,
      x: w.x * this.width, y: w.y * this.height,
      radius: minDim * rRatio,
      coreR: Math.max(10, minDim * 0.036),
      strength: w.strength || CONFIG.wellDefaultStrength,
      phase: 0
    });
  }

  spawnPulseBeam(bm) {
    this.pulseBeams.push({
      nx1: bm.x1, ny1: bm.y1, nx2: bm.x2, ny2: bm.y2,
      x1: bm.x1 * this.width, y1: bm.y1 * this.height,
      x2: bm.x2 * this.width, y2: bm.y2 * this.height,
      offDur: bm.offDur || CONFIG.beamOffDuration,
      warnDur: bm.warnDur || CONFIG.beamWarnDuration,
      onDur: bm.onDur || CONFIG.beamActiveDuration,
      phase: bm.phase || 0,
      state: 'off', stateProgress: 0, warnedCycle: -1
    });
  }

  isTwinBeaconsActive() {
    if (!this.levelConfig) return false;
    if (this.levelConfig.twinBeacons) return true;
    if (this.levelConfig.forgeBossPhases && this.bossPhase === 2) return true;
    if (this.levelConfig.bossPhases && this.bossPhase === 2) return true;
    return false;
  }

  isBreathingArenaActive() {
    if (!this.levelConfig) return false;
    if (this.levelConfig.breathingArena) return true;
    if (this.levelConfig.forgeBossPhases && this.bossPhase === 2) return true;
    if (this.levelConfig.bossPhases && this.bossPhase === 3) return true;
    return false;
  }

  getPurgeInterval() {
    if (this.levelConfig && this.levelConfig.purgeInterval) {
      return this.levelConfig.purgeInterval;
    }
    return CONFIG.purgeBeaconInterval;
  }

  getDynamicEchoCap() {
    if (this.levelConfig && this.levelConfig.echoCap) {
      return this.levelConfig.echoCap;
    }
    const progress = Math.min(1, this.beaconsCollected / CONFIG.echoCapMaxAtBeacon);
    return Math.min(
      CONFIG.echoCapMax,
      CONFIG.echoCapStart + Math.floor(progress * (CONFIG.echoCapMax - CONFIG.echoCapStart + 0.99))
    );
  }

  triggerHitstop(duration = CONFIG.hitstopDuration) {
    this.hitstopTimer = Math.max(this.hitstopTimer, duration);
  }

  triggerArenaImpulse(dx, dy, magnitude = 2.6) {
    const len = Math.hypot(dx, dy);
    const nx = len > 1e-4 ? dx / len : 0;
    const ny = len > 1e-4 ? dy / len : 1;
    this.arenaSpring.vx += nx * magnitude * 38;
    this.arenaSpring.vy += ny * magnitude * 38;
  }

  updateArenaSpring(rawDt) {
    const s = this.arenaSpring;
    const stiffness = 260;
    const damping = 18;
    s.vx += (-stiffness * s.x - damping * s.vx) * rawDt;
    s.vy += (-stiffness * s.y - damping * s.vy) * rawDt;
    s.x += s.vx * rawDt;
    s.y += s.vy * rawDt;

    const maxDisp = 3.5;
    s.x = Math.max(-maxDisp, Math.min(maxDisp, s.x));
    s.y = Math.max(-maxDisp, Math.min(maxDisp, s.y));

    if (
      Math.abs(s.x) < 0.02 &&
      Math.abs(s.y) < 0.02 &&
      Math.abs(s.vx) < 0.05 &&
      Math.abs(s.vy) < 0.05
    ) {
      s.x = 0;
      s.y = 0;
      s.vx = 0;
      s.vy = 0;
    }
  }

  startNewPathSegment() {
    this.segmentTime = 0;
    this.lastRecordTime = 0;
    this.currentPath = [{ x: this.player.x, y: this.player.y }];
  }

  recordPlayerStep(simDt) {
    this.segmentTime += simDt;
    const lastPt = this.currentPath[this.currentPath.length - 1];
    const dx = this.player.x - lastPt.x;
    const dy = this.player.y - lastPt.y;
    const distSq = dx * dx + dy * dy;
    const timeSinceLast = this.segmentTime - this.lastRecordTime;

    if (timeSinceLast >= CONFIG.recordMinInterval && distSq >= CONFIG.recordMinDistSq) {
      this.currentPath.push({
        x: this.player.x,
        y: this.player.y
      });
      this.lastRecordTime = this.segmentTime;
    }
  }

  computeCloneBaseSpeed(beaconIndex) {
    const raw = CONFIG.echoBaseSpeed + (beaconIndex - 1) * CONFIG.echoSpeedPerBeacon;
    const clamped = Math.min(CONFIG.echoMaxSpeed, raw);
    const levelMult = this.levelConfig?.speedMult || 1.0;
    if (!this.levelConfig && beaconIndex <= CONFIG.earlyEchoCount) {
      return clamped * CONFIG.earlyEchoSpeedMult;
    }
    return clamped * levelMult;
  }

  buildEchoFromCurrentPath(beaconIndex) {
    const rawCopy = this.currentPath.map((p) => ({ x: p.x, y: p.y }));
    const last = rawCopy[rawCopy.length - 1];

    if (!last || Math.hypot(this.player.x - last.x, this.player.y - last.y) > 0.5) {
      rawCopy.push({
        x: this.player.x,
        y: this.player.y
      });
    }

    // Оптимизация v4.1: прореживание почти коллинеарных точек (< 1.4 px)
    const rawPoints = simplifyPathRDP(rawCopy, CONFIG.pathSimplifyEpsilon);

    if (rawPoints.length === 1) {
      rawPoints.push({ x: rawPoints[0].x, y: rawPoints[0].y });
    }

    const { cumDist, totalLength } = buildCumulativeDistances(rawPoints);

    const isFinaleP3 = Boolean(this.levelConfig?.bossPhases && this.bossPhase === 3);
    const fastStart = isFinaleP3 ? 11 : (this.levelConfig?.fastStart ?? CONFIG.fastEchoStartBeacon);
    const fastInterval = isFinaleP3 ? 2 : (this.levelConfig?.fastInterval ?? CONFIG.fastEchoInterval);
    const isFast = beaconIndex >= fastStart && beaconIndex % fastInterval === 0;

    const baseSpeed = this.computeCloneBaseSpeed(beaconIndex);
    const speedPx = isFast ? baseSpeed * CONFIG.fastEchoSpeed : baseSpeed;
    const effectiveLength = Math.max(CONFIG.minArcEffectiveLength, totalLength);
    const travelDuration = effectiveLength / speedPx;
    const cycleDuration = 2 * (travelDuration + CONFIG.echoTurnaroundPause);
    const activationTime =
      !this.levelConfig && beaconIndex <= CONFIG.earlyEchoCount
        ? CONFIG.earlyEchoActivationTime
        : CONFIG.echoActivationTime;

    let initDirX = 1;
    let initDirY = 0;
    for (let i = 1; i < rawPoints.length; i++) {
      const dx = rawPoints[i].x - rawPoints[0].x;
      const dy = rawPoints[i].y - rawPoints[0].y;
      const d = Math.hypot(dx, dy);
      if (d > 1) {
        initDirX = dx / d;
        initDirY = dy / d;
        break;
      }
    }

    const isEternal = Boolean(this.levelConfig?.eternalEchoes);

    const echo = {
      id: beaconIndex,
      points: rawPoints,
      cumDist,
      totalLength,
      speedPx,
      travelDuration,
      cycleDuration,
      maxActiveTime: isEternal ? Infinity : cycleDuration * CONFIG.echoMaxCycles,
      motionElapsed: 0,
      activeElapsed: 0,
      isFast,
      isSentry: false,
      isEternal,
      activationMax: activationTime,
      activationTimer: activationTime,
      forceFading: false,
      forceFadeTimer: 0,
      lifeAlpha: 1.0,
      grazeCooldown: 0,
      x: rawPoints[0].x,
      y: rawPoints[0].y,
      dirX: initDirX,
      dirY: initDirY,
      rot: createIdentityMat3(),
      trailDots: [],
      r: this.echoRadius
    };

    this.echoes.push(echo);
    this.enforceDynamicEchoCap();

    this.allRoundPaths.push({
      isFast,
      points: rawPoints.map((p) => ({ x: p.x, y: p.y }))
    });
  }

  enforceDynamicEchoCap() {
    const cap = this.getDynamicEchoCap();
    const playerClones = this.echoes.filter((e) => !e.isSentry && !e.forceFading);
    if (playerClones.length <= cap) return;

    const excess = playerClones.length - cap;
    for (let i = 0; i < excess; i++) {
      playerClones[i].forceFading = true;
      playerClones[i].forceFadeTimer = CONFIG.echoForceFadeTime;
    }
  }

  pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-5) return Math.hypot(px - x1, py - y1);
    let u = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    u = u < 0 ? 0 : u > 1 ? 1 : u;
    return Math.hypot(px - (x1 + u * dx), py - (y1 + u * dy));
  }

  isInsideAnyPillar(x, y, clearance) {
    for (let i = 0; i < this.pillars.length; i++) {
      const p = this.pillars[i];
      if (Math.hypot(x - p.x, y - p.y) < p.r + clearance) return true;
    }
    for (let i = 0; i < this.movingPillars.length; i++) {
      const mp = this.movingPillars[i];
      if (this.pointToSegmentDist(x, y, mp.x1, mp.y1, mp.x2, mp.y2) < mp.r + clearance) return true;
    }
    for (let i = 0; i < this.bumpers.length; i++) {
      const b = this.bumpers[i];
      if (Math.hypot(x - b.x, y - b.y) < b.r + clearance) return true;
    }
    for (let i = 0; i < this.wells.length; i++) {
      const w = this.wells[i];
      if (Math.hypot(x - w.x, y - w.y) < w.coreR * 2.1 + clearance) return true;
    }
    for (let i = 0; i < this.portals.length; i++) {
      const port = this.portals[i];
      if (Math.hypot(x - port.ax, y - port.ay) < port.r * 1.7 + clearance) return true;
      if (Math.hypot(x - port.bx, y - port.by) < port.r * 1.7 + clearance) return true;
    }
    for (let i = 0; i < this.pulseBeams.length; i++) {
      const bm = this.pulseBeams[i];
      if (Math.hypot(x - bm.x1, y - bm.y1) < 16 + clearance) return true;
      if (Math.hypot(x - bm.x2, y - bm.y2) < 16 + clearance) return true;
    }
    return false;
  }

  nextSpawnedBeacon(refX, refY) {
    this.spawnSerial += 1;
    return this.generateBeaconCandidate(this.spawnSerial, refX, refY);
  }

  generateBeaconCandidate(beaconIndex, refX, refY) {
    const purgeInt = this.getPurgeInterval();
    const isPurge = this.mode !== 'tutorial' && beaconIndex % purgeInt === 0;
    let isDrifting = false;

    if (!isPurge) {
      if (this.levelConfig?.allDrifting) {
        isDrifting = true;
      } else if (this.levelConfig?.bossPhases && beaconIndex >= 11) {
        isDrifting = true;
      } else if (!this.levelConfig && beaconIndex >= CONFIG.driftBeaconStart) {
        if (this.post12NormalCounter % CONFIG.driftBeaconInterval === 0) {
          isDrifting = true;
        }
        this.post12NormalCounter += 1;
      }
    }

    const bounds = this.getActiveBounds();
    const orbitExtra = isDrifting ? CONFIG.driftOrbitRadius + 4 : 0;
    const marginX = bounds.width * CONFIG.beaconEdgeMarginRatio + orbitExtra;
    const marginY = bounds.height * CONFIG.beaconEdgeMarginRatio + orbitExtra;
    const minBX = bounds.minX + marginX;
    const maxBX = Math.max(minBX + 10, bounds.maxX - marginX);
    const minBY = bounds.minY + marginY;
    const maxBY = Math.max(minBY + 10, bounds.maxY - marginY);

    const minRefDist = bounds.width * CONFIG.beaconMinPlayerDistRatio;
    const minEchoDist = CONFIG.beaconMinEchoRadiiFactor * (this.beaconRadius + this.echoRadius);
    const pillarClearance = this.beaconRadius * 2.1 + orbitExtra;
    const activeEchoes = this.echoes.filter((e) => e.activationTimer <= 0 && !e.forceFading);

    if (this.levelConfig?.crossSpawn) {
      const anchors = [
        { x: 0.22, y: 0.22 },
        { x: 0.78, y: 0.78 },
        { x: 0.78, y: 0.22 },
        { x: 0.22, y: 0.78 }
      ];
      const pt = anchors[this.crossToggle % anchors.length];
      this.crossToggle += 1;
      const cx = minBX + (maxBX - minBX) * pt.x;
      const cy = minBY + (maxBY - minBY) * pt.y;
      return this.createBeaconObject(cx, cy, beaconIndex, isPurge, isDrifting);
    }

    if (this.levelConfig?.crossVertical) {
      const topSide = this.crossToggle % 2 === 0;
      this.crossToggle += 1;
      const cx = minBX + (0.25 + this.rng.next() * 0.5) * (maxBX - minBX);
      const cy = topSide
        ? minBY + this.rng.next() * 0.22 * (maxBY - minBY)
        : minBY + (0.78 + this.rng.next() * 0.22) * (maxBY - minBY);
      return this.createBeaconObject(cx, cy, beaconIndex, isPurge, isDrifting);
    }

    let chosenX = (minBX + maxBX) * 0.5;
    let chosenY = (minBY + maxBY) * 0.5;
    let bestFallbackScore = -1;
    let foundStrict = false;

    for (let attempt = 0; attempt < 95; attempt++) {
      const cx = minBX + this.rng.next() * (maxBX - minBX);
      const cy = minBY + this.rng.next() * (maxBY - minBY);

      if (this.isInsideAnyPillar(cx, cy, pillarClearance)) {
        continue;
      }

      let tooCloseToExistingBeacon = false;
      for (let b = 0; b < this.beacons.length; b++) {
        if (
          Math.hypot(cx - this.beacons[b].anchorX, cy - this.beacons[b].anchorY) <
          minRefDist * 0.85
        ) {
          tooCloseToExistingBeacon = true;
          break;
        }
      }
      if (tooCloseToExistingBeacon) continue;

      const distRef = Math.hypot(cx - refX, cy - refY);
      if (distRef < minRefDist) {
        if (distRef > bestFallbackScore) {
          bestFallbackScore = distRef;
          chosenX = cx;
          chosenY = cy;
        }
        continue;
      }

      let minCloneClearance = Infinity;
      for (let i = 0; i < activeEchoes.length; i++) {
        const d = Math.hypot(cx - activeEchoes[i].x, cy - activeEchoes[i].y);
        if (d < minCloneClearance) minCloneClearance = d;
      }

      if (minCloneClearance >= minEchoDist) {
        chosenX = cx;
        chosenY = cy;
        foundStrict = true;
        break;
      }

      const candidateScore = minRefDist + minCloneClearance;
      if (!foundStrict && candidateScore > bestFallbackScore) {
        bestFallbackScore = candidateScore;
        chosenX = cx;
        chosenY = cy;
      }
    }

    return this.createBeaconObject(chosenX, chosenY, beaconIndex, isPurge, isDrifting);
  }

  createBeaconObject(chosenX, chosenY, beaconIndex, isPurge, isDrifting) {
    const orbitPhase = this.rng.next() * Math.PI * 2;
    const orbitDir = this.rng.next() < 0.5 ? 1 : -1;
    const orbitRadius = isDrifting ? CONFIG.driftOrbitRadius : 0;

    return {
      anchorX: chosenX,
      anchorY: chosenY,
      x: chosenX + Math.cos(orbitPhase) * orbitRadius,
      y: chosenY + Math.sin(orbitPhase) * orbitRadius,
      z: CONFIG.beaconHoverBase,
      r: this.beaconRadius,
      index: beaconIndex,
      isPurge,
      isDrifting,
      orbitRadius,
      orbitPhase,
      orbitDir,
      pulse: 0
    };
  }

  ensurePromotedBeaconSafe(beacon) {
    if (!beacon) return;
    const bounds = this.getActiveBounds();
    const orbitExtra = beacon.isDrifting ? beacon.orbitRadius + 4 : 0;
    const minX = bounds.minX + bounds.width * CONFIG.beaconEdgeMarginRatio + orbitExtra;
    const maxX = Math.max(
      minX + 8,
      bounds.maxX - bounds.width * CONFIG.beaconEdgeMarginRatio - orbitExtra
    );
    const minY = bounds.minY + bounds.height * CONFIG.beaconEdgeMarginRatio + orbitExtra;
    const maxY = Math.max(
      minY + 8,
      bounds.maxY - bounds.height * CONFIG.beaconEdgeMarginRatio - orbitExtra
    );

    beacon.anchorX = Math.min(maxX, Math.max(minX, beacon.anchorX));
    beacon.anchorY = Math.min(maxY, Math.max(minY, beacon.anchorY));

    const minEchoDist = CONFIG.beaconMinEchoRadiiFactor * (this.beaconRadius + this.echoRadius);
    const minPlayerDist = bounds.width * CONFIG.beaconMinPlayerDistRatio * 0.75;
    const pillarClearance = this.beaconRadius * 2.0 + orbitExtra;
    const activeEchoes = this.echoes.filter((e) => e.activationTimer <= 0 && e.lifeAlpha > 0.25);

    const checkPoint = (ax, ay) => {
      if (this.isInsideAnyPillar(ax, ay, pillarClearance)) return false;
      const bx = ax + Math.cos(beacon.orbitPhase) * beacon.orbitRadius;
      const by = ay + Math.sin(beacon.orbitPhase) * beacon.orbitRadius;
      if (Math.hypot(bx - this.player.x, by - this.player.y) < minPlayerDist) return false;
      for (let b = 0; b < this.beacons.length; b++) {
        if (
          this.beacons[b] !== beacon &&
          Math.hypot(ax - this.beacons[b].anchorX, ay - this.beacons[b].anchorY) < minPlayerDist
        ) {
          return false;
        }
      }
      for (let i = 0; i < activeEchoes.length; i++) {
        if (Math.hypot(bx - activeEchoes[i].x, by - activeEchoes[i].y) < minEchoDist) {
          return false;
        }
      }
      return true;
    };

    if (checkPoint(beacon.anchorX, beacon.anchorY)) {
      beacon.x = beacon.anchorX + Math.cos(beacon.orbitPhase) * beacon.orbitRadius;
      beacon.y = beacon.anchorY + Math.sin(beacon.orbitPhase) * beacon.orbitRadius;
      return;
    }

    const radii = [28, 56, 86, 118, 152];
    const angles = 12;
    for (let rIdx = 0; rIdx < radii.length; rIdx++) {
      const rad = radii[rIdx];
      for (let aIdx = 0; aIdx < angles; aIdx++) {
        const ang = (aIdx / angles) * Math.PI * 2;
        const cx = Math.min(maxX, Math.max(minX, beacon.anchorX + Math.cos(ang) * rad));
        const cy = Math.min(maxY, Math.max(minY, beacon.anchorY + Math.sin(ang) * rad));
        if (checkPoint(cx, cy)) {
          beacon.anchorX = cx;
          beacon.anchorY = cy;
          beacon.x = cx + Math.cos(beacon.orbitPhase) * beacon.orbitRadius;
          beacon.y = cy + Math.sin(beacon.orbitPhase) * beacon.orbitRadius;
          return;
        }
      }
    }
  }

  addRing(x, y, startR, endR, duration, color, z = 0.8) {
    this.rings.push({
      x,
      y,
      z,
      startR,
      endR,
      duration,
      elapsed: 0,
      color
    });
  }

  checkLevelVictory() {
    if (this.mode !== 'level' || !this.levelConfig) return false;
    const lvl = this.levelConfig;
    if (this.beaconsCollected < lvl.targetBeacons) return false;
    if (lvl.requireShieldCharged && this.shieldsChargedTotal < 1) return false;
    if (lvl.requireNeedle && this.needleEyesTotal < 1) return false;

    this.isOver = true;
    this.isVictory = true;
    const summary = this.getRoundSummary();
    if (this.callbacks.onLevelWin) {
      this.callbacks.onLevelWin(summary);
    }
    return true;
  }

  updateBossPhases() {
    if (this.levelConfig?.forgeBossPhases) {
      if (this.beaconsCollected >= 7 && this.bossPhase === 1) {
        this.bossPhase = 2;
        this.movingPillars.length = 0;
        this.targetShrinkRatio = 0.15;
        if (this.beacons.length < 2) {
          const extra = this.nextSpawnedBeacon(this.player.x, this.player.y);
          this.beacons.push(extra);
        }
        if (this.callbacks.onPhaseChange) {
          this.callbacks.onPhaseChange(t('calloutForgePhase2'));
        }
      }
      return;
    }

    if (!this.levelConfig?.bossPhases) return;
    if (this.beaconsCollected >= 5 && this.bossPhase === 1) {
      this.bossPhase = 2;
      for (const e of this.echoes) {
        if (e.isSentry) {
          e.forceFading = true;
          e.forceFadeTimer = 0.7;
        }
      }
      this.portals.length = 0;
      this.spawnWell({ x: 0.50, y: 0.50, rRatio: 0.24, strength: 108 });
      this.spawnPulseBeam({
        x1: 0.12, y1: 0.25, x2: 0.88, y2: 0.25,
        offDur: 2.4, warnDur: 1.0, onDur: 1.4, phase: 0
      });
      if (this.beacons.length < 2) {
        const extra = this.nextSpawnedBeacon(this.player.x, this.player.y);
        this.beacons.push(extra);
      }
      if (this.callbacks.onPhaseChange) {
        this.callbacks.onPhaseChange(t('calloutPhase2'));
      }
    } else if (this.beaconsCollected >= 10 && this.bossPhase === 2) {
      this.bossPhase = 3;
      this.wells.length = 0;
      this.pulseBeams.length = 0;
      if (this.beacons.length > 1) {
        this.beacons.length = 1;
      }
      this.targetShrinkRatio = 0.16;
      if (this.callbacks.onPhaseChange) {
        this.callbacks.onPhaseChange(t('calloutPhase3'));
      }
    }
  }

  collectBeacon(beaconIdx) {
    const collected = this.beacons[beaconIdx];
    this.beacons.splice(beaconIdx, 1);
    this.beaconsCollected += 1;

    if (this.beaconsCollected === 1) {
      this.combo = 1;
    } else if (this.comboTimer > 0) {
      this.combo = Math.min(CONFIG.maxCombo, this.combo + 1);
    } else {
      this.combo = 1;
    }
    this.maxComboReached = Math.max(this.maxComboReached, this.combo);
    this.comboTimer = CONFIG.comboWindow;

    const gained = 1 * this.combo;
    this.score += gained;

    this.beaconHistory.push({
      x: collected.x,
      y: collected.y,
      isPurge: collected.isPurge
    });

    const removableClones = this.echoes.filter((e) => !e.isSentry);
    if (collected.isPurge) {
      this.triggerPlayerHop(1.25);
      if (this.isBreathingArenaActive()) {
        this.targetShrinkRatio = 0;
      }
      if (removableClones.length > 0) {
        let toRemove = Math.min(CONFIG.purgeRemoveCount, removableClones.length);
        for (let i = 0; i < this.echoes.length && toRemove > 0; i++) {
          if (!this.echoes[i].isSentry) {
            this.echoes.splice(i, 1);
            i--;
            toRemove--;
          }
        }
      }
      this.addRing(collected.x, collected.y, collected.r, this.width * 0.42, 0.44, '#2ce5d8', 1.0);
      this.addRing(
        collected.x,
        collected.y,
        collected.r * 0.8,
        this.width * 0.26,
        0.36,
        '#ffffff',
        9.0
      );
      this.triggerHitstop(CONFIG.hitstopDuration);
      this.triggerArenaImpulse(
        collected.x - this.width * 0.5,
        collected.y - this.height * 0.5,
        2.5
      );
      if (this.callbacks.onPurge) {
        this.callbacks.onPurge({ x: collected.x, y: collected.y });
      }
    } else {
      this.triggerPlayerHop(0.75);
      this.addRing(
        collected.x,
        collected.y,
        collected.r,
        collected.r * 2.9,
        0.28,
        '#e7ebf0',
        0.8
      );
      if (this.isBreathingArenaActive()) {
        this.targetShrinkRatio = Math.min(0.22, this.targetShrinkRatio + 0.065);
      }
    }

    this.buildEchoFromCurrentPath(this.beaconsCollected);
    this.startNewPathSegment();

    if (this.mode === 'tutorial') {
      if (this.beaconsCollected >= 2) {
        this.advanceTutorialStep(4);
        return;
      }
      const nextB = this.nextBeacon || this.nextSpawnedBeacon(this.player.x, this.player.y);
      this.ensurePromotedBeaconSafe(nextB);
      this.beacons.push(nextB);
      this.nextBeacon = this.nextSpawnedBeacon(nextB.anchorX, nextB.anchorY);
      if (this.callbacks.onCollect) {
        this.callbacks.onCollect({
          score: this.score,
          combo: this.combo,
          beacons: this.beaconsCollected,
          isPurge: collected.isPurge,
          x: collected.x,
          y: collected.y
        });
      }
      return;
    }

    if (this.checkLevelVictory()) {
      return;
    }

    this.updateBossPhases();

    const promoted = this.nextBeacon || this.nextSpawnedBeacon(this.player.x, this.player.y);
    this.ensurePromotedBeaconSafe(promoted);
    this.beacons.push(promoted);

    const desiredCount = this.isTwinBeaconsActive() ? 2 : 1;
    while (this.beacons.length < desiredCount) {
      const extra = this.nextSpawnedBeacon(promoted.anchorX, promoted.anchorY);
      this.ensurePromotedBeaconSafe(extra);
      this.beacons.push(extra);
    }

    this.nextBeacon = this.nextSpawnedBeacon(promoted.anchorX, promoted.anchorY);

    if (this.callbacks.onCollect) {
      this.callbacks.onCollect({
        score: this.score,
        combo: this.combo,
        beacons: this.beaconsCollected,
        isPurge: collected.isPurge,
        x: collected.x,
        y: collected.y
      });
    }
  }

  updateTimeScale(rawDt, wantsSlowMo) {
    if (!this.hasStartedMoving) {
      this.isSlowMo = false;
      this.timeScale = 1.0;
      return;
    }

    if (wantsSlowMo && this.focusTime > 0.01) {
      this.focusTime = Math.max(0, this.focusTime - rawDt);
      this.focusUsedTotal += rawDt;
      this.isSlowMo = this.focusTime > 0;
    } else {
      this.isSlowMo = false;
      if (!wantsSlowMo) {
        const regenRate = CONFIG.focusMaxTime / CONFIG.focusRegenDuration;
        this.focusTime = Math.min(CONFIG.focusMaxTime, this.focusTime + regenRate * rawDt);
      }
    }

    const targetScale = this.isSlowMo ? CONFIG.slowMoScale : 1.0;
    const lerp = 1 - Math.exp(-CONFIG.timeScaleLerpSpeed * rawDt);
    this.timeScale += (targetScale - this.timeScale) * lerp;
  }

  updatePlayer3DState(rawDt, simDt) {
    rollSphereMatrix(this.player.rot, this.player.dx, this.player.dy, this.player.r);

    if (this.player.zHop > 0 || this.player.vzHop > 0) {
      this.player.zHop += this.player.vzHop * simDt;
      this.player.vzHop -= CONFIG.playerHopGravity * simDt;
      if (this.player.zHop <= 0) {
        this.player.zHop = 0;
        this.player.vzHop = 0;
      }
    }

    const targetFloat = this.isSlowMo ? 3.8 : this.hasShield ? 1.2 : 0;
    const fLerp = 1 - Math.exp(-12 * rawDt);
    this.player.zFloat += (targetFloat - this.player.zFloat) * fLerp;
  }

  updateEchoMotionAndTrail(echo) {
    const prevX = echo.x;
    const prevY = echo.y;

    const pos = sampleArcPingPong(echo, echo.motionElapsed);
    echo.x = pos.x;
    echo.y = pos.y;

    const dx = echo.x - prevX;
    const dy = echo.y - prevY;
    const moved = Math.hypot(dx, dy);
    if (moved > 0.15) {
      echo.dirX = dx / moved;
      echo.dirY = dy / moved;
      rollSphereMatrix(echo.rot, dx, dy, echo.r);
    } else if (echo.totalLength >= 1.5) {
      const lookAhead = sampleArcPingPong(echo, echo.motionElapsed + 0.04);
      const ldx = lookAhead.x - echo.x;
      const ldy = lookAhead.y - echo.y;
      const ld = Math.hypot(ldx, ldy);
      if (ld > 0.1) {
        echo.dirX = ldx / ld;
        echo.dirY = ldy / ld;
      }
    }

    echo.trailDots.length = 0;
    if (echo.totalLength >= 4 && this.hasStartedMoving) {
      const stepTime = Math.min(0.055, (echo.r * 0.72) / Math.max(60, echo.speedPx));
      for (let k = 1; k <= 3; k++) {
        const tBack = Math.max(0, echo.motionElapsed - stepTime * k);
        const tp = sampleArcPingPong(echo, tBack);
        echo.trailDots.push({
          x: tp.x,
          y: tp.y,
          z: echo.r * (0.82 - k * 0.18)
        });
      }
    }
  }

  handleShieldAbsorb(echoIndex) {
    const echo = this.echoes[echoIndex];
    this.hasShield = false;
    this.shieldCharge = 0;
    this.shieldsBrokenTotal += 1;
    this.invulnTimer = CONFIG.shieldInvulnDuration;

    const hitX = echo.x;
    const hitY = echo.y;
    if (!echo.isSentry) {
      this.echoes.splice(echoIndex, 1);
    }

    this.triggerPlayerHop(1.15);
    this.triggerHitstop(CONFIG.hitstopDuration);
    this.triggerArenaImpulse(this.player.x - hitX, this.player.y - hitY, 3.0);
    this.addRing(hitX, hitY, this.echoRadius * 0.8, this.playerRadius * 4.2, 0.34, '#2ce5d8', 1.2);
    this.addRing(
      this.player.x,
      this.player.y,
      this.player.r,
      this.player.r * 2.6,
      0.28,
      '#ffffff',
      7.0
    );

    if (this.callbacks.onShieldBreak) {
      this.callbacks.onShieldBreak({ x: hitX, y: hitY });
    }
  }

  registerGraze(echo) {
    echo.grazeCooldown = CONFIG.grazeCooldown;
    this.score += CONFIG.grazeBonusPoints;
    this.grazes += 1;

    const extendSec = this.levelConfig?.chainReaction
      ? CONFIG.chainGrazeExtend
      : CONFIG.grazeComboExtend;

    if (this.comboTimer > 0) {
      this.comboTimer = Math.min(CONFIG.comboWindow, this.comboTimer + extendSec);
    }

    const midX = (this.player.x + echo.x) * 0.5;
    const midY = (this.player.y + echo.y) * 0.5;
    this.addRing(midX, midY, this.player.r * 0.85, this.player.r * 2.4, 0.24, '#8ad8ff', 2.0);

    if (
      this.lastGrazeEvent &&
      this.lastGrazeEvent.echoId !== echo.id &&
      this.roundSimTime - this.lastGrazeEvent.time <= CONFIG.needleWindow &&
      this.roundSimTime - this.lastNeedleTime > CONFIG.needleCooldown
    ) {
      this.lastNeedleTime = this.roundSimTime;
      this.lastGrazeEvent = null;

      this.score += CONFIG.needleBonusPoints;
      this.needleEyesTotal += 1;
      const wasShielded = this.hasShield;
      this.shieldCharge = CONFIG.shieldGrazesRequired;
      this.hasShield = true;
      if (!wasShielded) {
        this.shieldsChargedTotal += 1;
      }

      this.triggerPlayerHop(1.3);
      this.triggerHitstop(CONFIG.hitstopDuration);
      this.triggerArenaImpulse(0, -1, 2.2);
      this.addRing(
        this.player.x,
        this.player.y,
        this.player.r * 0.9,
        this.player.r * 3.9,
        0.36,
        '#2ce5d8',
        1.2
      );
      this.addRing(
        this.player.x,
        this.player.y,
        this.player.r * 0.6,
        this.player.r * 2.5,
        0.28,
        '#ffffff',
        8.5
      );

      if (this.callbacks.onNeedleEye) {
        this.callbacks.onNeedleEye({
          score: this.score,
          grazes: this.grazes,
          shieldJustCharged: !wasShielded,
          x: this.player.x,
          y: this.player.y
        });
      }
      this.checkLevelVictory();
      return;
    }

    this.lastGrazeEvent = {
      echoId: echo.id,
      time: this.roundSimTime
    };

    let shieldJustReady = false;
    if (!this.hasShield) {
      this.shieldCharge = Math.min(CONFIG.shieldGrazesRequired, this.shieldCharge + 1);
      if (this.shieldCharge >= CONFIG.shieldGrazesRequired) {
        this.hasShield = true;
        this.shieldsChargedTotal += 1;
        shieldJustReady = true;
        this.triggerPlayerHop(0.65);
        this.addRing(
          this.player.x,
          this.player.y,
          this.player.r * 1.9,
          this.player.r * 1.25,
          0.26,
          '#2ce5d8',
          5.0
        );
      }
    }

    if (this.callbacks.onGraze) {
      this.callbacks.onGraze({
        score: this.score,
        grazes: this.grazes,
        shieldJustReady,
        x: midX,
        y: midY
      });
    }

    this.checkLevelVictory();
  }

  clampPlayerInsideBounds() {
    const bounds = this.getActiveBounds();
    const minX = bounds.minX + this.player.r;
    const maxX = Math.max(minX, bounds.maxX - this.player.r);
    const minY = bounds.minY + this.player.r;
    const maxY = Math.max(minY, bounds.maxY - this.player.r);
    this.player.x = Math.min(maxX, Math.max(minX, this.player.x));
    this.player.y = Math.min(maxY, Math.max(minY, this.player.y));
  }

  updateStageHazards(simDt) {
    for (let i = 0; i < this.movingPillars.length; i++) {
      const mp = this.movingPillars[i];
      mp.t += simDt * mp.speed * 1.45;
      const s = 0.5 - 0.5 * Math.cos(mp.t + mp.phase * Math.PI * 2);
      mp.x = mp.x1 + (mp.x2 - mp.x1) * s;
      mp.y = mp.y1 + (mp.y2 - mp.y1) * s;

      const dx = this.player.x - mp.x;
      const dy = this.player.y - mp.y;
      const dist = Math.hypot(dx, dy);
      const minDist = this.player.r + mp.r;
      if (dist < minDist) {
        const nx = dist > 1e-4 ? dx / dist : 0;
        const ny = dist > 1e-4 ? dy / dist : 1;
        const push = minDist - dist;
        this.player.x += nx * push;
        this.player.y += ny * push;
        this.clampPlayerInsideBounds();
        if (this.callbacks.onExternalShift) this.callbacks.onExternalShift(nx * push, ny * push);
      }
    }

    for (let i = 0; i < this.streams.length; i++) {
      const st = this.streams[i];
      st.flowOffset = (st.flowOffset + simDt * st.speed) % 36;
      if (
        this.player.x >= st.x &&
        this.player.x <= st.x + st.w &&
        this.player.y >= st.y &&
        this.player.y <= st.y + st.h
      ) {
        const sx = st.dirX * st.speed * simDt;
        const sy = st.dirY * st.speed * simDt;
        this.player.x += sx;
        this.player.y += sy;
        this.clampPlayerInsideBounds();
        if (this.callbacks.onExternalShift) this.callbacks.onExternalShift(sx, sy);
      }
    }

    for (let i = 0; i < this.bumpers.length; i++) {
      const b = this.bumpers[i];
      b.pulse += simDt * 3.0;
      if (b.hitAnim > 0) b.hitAnim = Math.max(0, b.hitAnim - simDt * 4.2);
      if (b.cooldown > 0) b.cooldown = Math.max(0, b.cooldown - simDt);

      const dx = this.player.x - b.x;
      const dy = this.player.y - b.y;
      const dist = Math.hypot(dx, dy);
      const minDist = this.player.r + b.r;

      if (dist < minDist) {
        const nx = dist > 1e-4 ? dx / dist : 0;
        const ny = dist > 1e-4 ? dy / dist : 1;
        const kick = b.cooldown <= 0 ? CONFIG.bumperBounceImpulse * 0.22 : (minDist - dist + 1);

        this.player.x = b.x + nx * (minDist + 2);
        this.player.y = b.y + ny * (minDist + 2);
        this.clampPlayerInsideBounds();

        if (this.callbacks.onExternalShift) this.callbacks.onExternalShift(nx * kick, ny * kick);

        if (b.cooldown <= 0) {
          b.cooldown = 0.18;
          b.hitAnim = 1.0;
          this.bumperHitsTotal += 1;
          this.triggerPlayerHop(1.05);
          this.triggerArenaImpulse(nx, ny, 1.8);
          this.addRing(b.x, b.y, b.r * 0.9, b.r * 2.5, 0.26, '#ffd166', 4.0);
          if (this.callbacks.onBumperHit) this.callbacks.onBumperHit({ x: b.x, y: b.y });
        }
      }
    }

    for (let i = 0; i < this.wells.length; i++) {
      const w = this.wells[i];
      w.phase += simDt * 2.2;
      const dx = w.x - this.player.x;
      const dy = w.y - this.player.y;
      const dist = Math.hypot(dx, dy);

      if (dist < w.radius && dist > w.coreR + this.player.r) {
        const falloff = 1 - dist / w.radius;
        const pull = falloff * w.strength * simDt;
        const px = (dx / dist) * pull;
        const py = (dy / dist) * pull;
        this.player.x += px;
        this.player.y += py;
        this.clampPlayerInsideBounds();
        if (this.callbacks.onExternalShift) this.callbacks.onExternalShift(px, py);
      } else if (dist < w.coreR + this.player.r && dist > 1e-4) {
        const push = w.coreR + this.player.r - dist;
        this.player.x -= (dx / dist) * push;
        this.player.y -= (dy / dist) * push;
        this.clampPlayerInsideBounds();
      }
    }

    for (let i = 0; i < this.portals.length; i++) {
      const port = this.portals[i];
      port.pulse += simDt * 3.4;
      if (port.cooldown > 0) {
        port.cooldown = Math.max(0, port.cooldown - simDt);
        continue;
      }

      const trigDist = port.r + this.player.r * 0.62;
      const dA = Math.hypot(this.player.x - port.ax, this.player.y - port.ay);
      const dB = Math.hypot(this.player.x - port.bx, this.player.y - port.by);

      let fromX = 0, fromY = 0, toX = 0, toY = 0, warped = false;
      if (dA < trigDist) {
        fromX = port.ax; fromY = port.ay; toX = port.bx; toY = port.by; warped = true;
      } else if (dB < trigDist) {
        fromX = port.bx; fromY = port.by; toX = port.ax; toY = port.ay; warped = true;
      }

      if (warped) {
        port.cooldown = CONFIG.portalCooldown;
        this.portalWarpsTotal += 1;

        if (this.currentPath.length >= 2) {
          this.allRoundPaths.push({
            isFast: false,
            points: simplifyPathRDP(this.currentPath, CONFIG.pathSimplifyEpsilon)
          });
        }

        this.player.x = toX;
        this.player.y = toY;
        this.player.dx = 0;
        this.player.dy = 0;
        this.startNewPathSegment();
        this.triggerPlayerHop(1.25);

        this.addRing(fromX, fromY, port.r * 0.6, port.r * 2.4, 0.28, '#4cc9f0', 2.0);
        this.addRing(toX, toY, port.r * 0.5, port.r * 2.8, 0.32, '#b388ff', 5.0);

        if (this.callbacks.onPortalWarp) {
          this.callbacks.onPortalWarp({ fromX, fromY, toX, toY });
        }
      }
    }

    for (let i = 0; i < this.pulseBeams.length; i++) {
      const bm = this.pulseBeams[i];
      const total = bm.offDur + bm.warnDur + bm.onDur;
      const rawTime = this.roundSimTime + bm.phase * total;
      const cycleIndex = Math.floor(rawTime / total);
      const tCycle = rawTime - cycleIndex * total;

      if (tCycle < bm.offDur) {
        bm.state = 'off';
        bm.stateProgress = tCycle / bm.offDur;
      } else if (tCycle < bm.offDur + bm.warnDur) {
        bm.state = 'warn';
        bm.stateProgress = (tCycle - bm.offDur) / bm.warnDur;
        if (bm.stateProgress >= 0.68 && bm.warnedCycle !== cycleIndex) {
          bm.warnedCycle = cycleIndex;
          if (this.callbacks.onBeamWarning) {
            this.callbacks.onBeamWarning({
              x: (bm.x1 + bm.x2) * 0.5,
              y: (bm.y1 + bm.y2) * 0.5
            });
          }
        }
      } else {
        bm.state = 'active';
        bm.stateProgress = (tCycle - bm.offDur - bm.warnDur) / bm.onDur;

        const segDist = this.pointToSegmentDist(
          this.player.x, this.player.y, bm.x1, bm.y1, bm.x2, bm.y2
        );
        if (segDist < this.player.r * 0.76 && this.invulnTimer <= 0 && this.mode !== 'tutorial') {
          if (this.hasShield) {
            this.hasShield = false;
            this.shieldCharge = 0;
            this.shieldsBrokenTotal += 1;
            this.invulnTimer = CONFIG.shieldInvulnDuration;
            this.triggerPlayerHop(1.15);
            this.triggerHitstop(CONFIG.hitstopDuration);
            this.triggerArenaImpulse(0, 1, 2.8);
            this.addRing(
              this.player.x, this.player.y, this.player.r, this.player.r * 3.0, 0.3, '#4cc9f0', CONFIG.beamHeightZ
            );
            if (this.callbacks.onShieldBreak) {
              this.callbacks.onShieldBreak({ x: this.player.x, y: this.player.y });
            }
          } else {
            this.isOver = true;
            this.isVictory = false;
            this.failReasonKey = 'motBeamHit';
            this.triggerArenaImpulse(0, 1, 3.2);
            if (this.callbacks.onGameOver) {
              this.callbacks.onGameOver(this.getRoundSummary());
            }
            return true;
          }
        }
      }
    }
    return false;
  }

  update(rawDt, wantsSlowMo = false, dragDistance = 0, inputHasMoved = false) {
    this.updateArenaSpring(rawDt);
    if (this.isOver) return;

    if (!this.hasStartedMoving && (inputHasMoved || dragDistance > 4)) {
      this.hasStartedMoving = true;
      this.sampleDailyGhostRecord(true);
    }

    if (Math.abs(this.shrinkRatio - this.targetShrinkRatio) > 0.0005) {
      const sLerp = 1 - Math.exp(-3.5 * rawDt);
      this.shrinkRatio += (this.targetShrinkRatio - this.shrinkRatio) * sLerp;
      const bounds = this.getActiveBounds();
      for (const b of this.beacons) {
        const pad = b.r * 1.6 + b.orbitRadius;
        b.anchorX = Math.min(bounds.maxX - pad, Math.max(bounds.minX + pad, b.anchorX));
        b.anchorY = Math.min(bounds.maxY - pad, Math.max(bounds.minY + pad, b.anchorY));
      }
    }

    // Фаза «Ожидание первого касания»: игрок может спокойно прочитать цель на полу и осмотреть арену
    if (!this.hasStartedMoving) {
      for (let bIdx = 0; bIdx < this.beacons.length; bIdx++) {
        const b = this.beacons[bIdx];
        b.pulse += rawDt * 2.4;
        b.z = CONFIG.beaconHoverBase + Math.sin(b.pulse * 0.85) * CONFIG.beaconHoverAmp;
      }
      for (const b of this.bumpers) b.pulse += rawDt * 2.2;
      for (const port of this.portals) port.pulse += rawDt * 2.5;
      for (const w of this.wells) w.phase += rawDt * 1.8;
      this.updateDailyGhostPlayback();
      return;
    }

    this.updateTimeScale(rawDt, wantsSlowMo);

    if (this.mode === 'tutorial') {
      if (this.tutorialStep === 1 && dragDistance >= 48) {
        this.advanceTutorialStep(2);
      } else if (this.tutorialStep === 2 && this.focusUsedTotal >= 0.24) {
        this.advanceTutorialStep(3);
      }
    }

    if (this.mode !== 'tutorial' && this.floorTextAlpha > 0 && this.beaconsCollected >= 2) {
      this.floorTextAlpha = Math.max(0.28, this.floorTextAlpha - rawDt * 0.4);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      return;
    }

    const simDt = rawDt * this.timeScale;
    this.roundSimTime += simDt;
    this.updatePlayer3DState(rawDt, simDt);

    // Запись и обновление «Призрака личного рекорда дня»
    this.sampleDailyGhostRecord(false);
    this.updateDailyGhostPlayback();

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - simDt);
    }

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - simDt);
      if (this.comboTimer === 0) {
        this.combo = 1;
        if (this.levelConfig?.chainReaction) {
          this.isOver = true;
          this.isVictory = false;
          this.failReasonKey = 'motChainBroken';
          this.triggerArenaImpulse(0, 1, 2.8);
          if (this.callbacks.onGameOver) {
            this.callbacks.onGameOver(this.getRoundSummary());
          }
          return;
        }
      }
    }

    if (this.updateStageHazards(simDt)) {
      return;
    }

    this.recordPlayerStep(simDt);

    for (let bIdx = this.beacons.length - 1; bIdx >= 0; bIdx--) {
      const b = this.beacons[bIdx];
      b.pulse += simDt * 3.2;
      b.z = CONFIG.beaconHoverBase + Math.sin(b.pulse * 0.85) * CONFIG.beaconHoverAmp;
      if (b.isDrifting) {
        b.orbitPhase += simDt * CONFIG.driftOrbitSpeed * b.orbitDir;
        b.x = b.anchorX + Math.cos(b.orbitPhase) * b.orbitRadius;
        b.y = b.anchorY + Math.sin(b.orbitPhase) * b.orbitRadius;
      } else {
        b.x = b.anchorX;
        b.y = b.anchorY;
      }

      const distBeacon = Math.hypot(this.player.x - b.x, this.player.y - b.y);
      if (distBeacon <= this.player.r + b.r) {
        this.collectBeacon(bIdx);
        if (this.isOver) return;
        break;
      }
    }

    for (let i = this.echoes.length - 1; i >= 0; i--) {
      const echo = this.echoes[i];
      echo.motionElapsed += simDt;
      this.updateEchoMotionAndTrail(echo);

      if (echo.forceFading) {
        echo.forceFadeTimer -= simDt;
        if (echo.forceFadeTimer <= 0) {
          this.echoes.splice(i, 1);
          continue;
        }
        echo.lifeAlpha = Math.min(
          echo.lifeAlpha,
          Math.max(0, echo.forceFadeTimer / CONFIG.echoForceFadeTime)
        );
      }

      if (echo.activationTimer > 0) {
        echo.activationTimer = Math.max(0, echo.activationTimer - simDt);
        continue;
      }

      if (!echo.isEternal) {
        echo.activeElapsed += simDt;
        const remainingLife = echo.maxActiveTime - echo.activeElapsed;
        if (remainingLife <= 0) {
          this.echoes.splice(i, 1);
          continue;
        }

        const lastCycleWindow = Math.max(CONFIG.echoFadeDuration, echo.cycleDuration);
        if (remainingLife < lastCycleWindow) {
          const naturalAlpha = Math.max(0, remainingLife / lastCycleWindow);
          echo.lifeAlpha = echo.forceFading
            ? Math.min(echo.lifeAlpha, naturalAlpha)
            : naturalAlpha;
        } else if (!echo.forceFading) {
          echo.lifeAlpha = 1.0;
        }
      }

      if (echo.grazeCooldown > 0) {
        echo.grazeCooldown = Math.max(0, echo.grazeCooldown - simDt);
      }

      if (echo.lifeAlpha < 0.22) {
        continue;
      }

      const sumRadii = this.player.r + echo.r;
      const hitDist = CONFIG.collisionRadiusFactor * sumRadii;
      const grazeDist = CONFIG.grazeRadiusFactor * sumRadii;
      const dist = Math.hypot(this.player.x - echo.x, this.player.y - echo.y);

      if (dist < hitDist) {
        if (this.invulnTimer > 0) {
          continue;
        }
        if (this.mode === 'tutorial') {
          this.invulnTimer = 0.8;
          this.addRing(
            this.player.x,
            this.player.y,
            this.player.r,
            this.player.r * 2.2,
            0.24,
            '#ffffff',
            3.0
          );
          continue;
        }
        if (this.hasShield) {
          this.handleShieldAbsorb(i);
          continue;
        }

        this.isOver = true;
        this.isVictory = false;
        this.sampleDailyGhostRecord(true);
        this.triggerArenaImpulse(this.player.x - echo.x, this.player.y - echo.y, 3.2);
        if (this.callbacks.onGameOver) {
          this.callbacks.onGameOver(this.getRoundSummary());
        }
        return;
      }

      if (dist < grazeDist && echo.grazeCooldown <= 0) {
        this.registerGraze(echo);
        if (this.isOver) return;
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      ring.elapsed += simDt;
      if (ring.elapsed >= ring.duration) {
        this.rings.splice(i, 1);
      }
    }
  }

  getRoundSummary() {
    const finalPaths = [...this.allRoundPaths];
    if (this.currentPath.length > 1) {
      finalPaths.push({
        isFast: false,
        points: simplifyPathRDP(this.currentPath, CONFIG.pathSimplifyEpsilon)
      });
    }

    let starsEarned = 0;
    if (this.mode === 'level' && this.levelConfig && this.isVictory) {
      starsEarned = this.levelConfig.evalStars({
        maxCombo: this.maxComboReached,
        grazes: this.grazes,
        focusUsedTime: this.focusUsedTotal,
        endedWithShield: this.hasShield,
        shieldsBroken: this.shieldsBrokenTotal,
        shieldsCharged: this.shieldsChargedTotal,
        needleEyes: this.needleEyesTotal,
        bumperHits: this.bumperHitsTotal,
        portalWarps: this.portalWarpsTotal
      });
    }

    return {
      mode: this.mode,
      levelId: this.levelConfig ? this.levelConfig.id : null,
      levelName: this.levelConfig ? this.levelConfig.name : null,
      won: this.isVictory,
      stars: starsEarned,
      failReason: this.failReasonKey ? t(this.failReasonKey) : '',
      dateStr: this.dateStr,
      score: this.score,
      beacons: this.beaconsCollected,
      targetBeacons: this.levelConfig ? this.levelConfig.targetBeacons : null,
      grazes: this.grazes,
      maxCombo: this.maxComboReached,
      needleEyes: this.needleEyesTotal,
      shieldsCharged: this.shieldsChargedTotal,
      usedSlowMo: this.focusUsedTotal >= 0.15,
      ghostFlatPoints: this.mode === 'daily' ? this.recordedGhostFlat.slice() : null,
      ghostStepSec: CONFIG.dailyGhostStepSec,
      arenaWidth: this.width,
      arenaHeight: this.height,
      paths: finalPaths,
      stage: this.levelConfig ? this.levelConfig.stage : 1,
      pillars: [
        ...this.pillars.map((p) => ({ x: p.x, y: p.y, r: p.r })),
        ...this.movingPillars.map((p) => ({ x: p.x, y: p.y, r: p.r }))
      ],
      beaconNodes: [...this.beaconHistory],
      crashPoint: this.isVictory ? null : { x: this.player.x, y: this.player.y }
    };
  }
}
