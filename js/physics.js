import { CONFIG } from './config.js';
import { createRNG, getTodayUTC } from './rng.js';

/**
 * Плавный интеграл трапецеидального профиля скорости (C1-гладкий ease-in-out на краях
 * и строго постоянная линейная скорость на основном среднем участке маршрута).
 */
function smoothTrapezoidProgress(t, easeFrac = CONFIG.echoEaseFraction) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const e = Math.min(0.45, Math.max(0.04, easeFrac));
  const norm = 1 - e;

  if (t < e) {
    return (0.5 * t - (e / (2 * Math.PI)) * Math.sin((Math.PI * t) / e)) / norm;
  }
  if (t <= 1 - e) {
    return (t - 0.5 * e) / norm;
  }
  const rem = 1 - t;
  return 1 - (0.5 * rem - (e / (2 * Math.PI)) * Math.sin((Math.PI * rem) / e)) / norm;
}

/**
 * Вычисляет координаты и направление клона по параметризации длины дуги (cumDist)
 * с плавной паузой разворота в крайних точках пинг-понг маршрута.
 */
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

export class GameWorld {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;

    this.width = 360;
    this.height = 560;
    this.playerRadius = 14;
    this.echoRadius = 11.2;
    this.beaconRadius = 11.8;

    this.mode = 'classic';
    this.dateStr = getTodayUTC();
    this.rng = createRNG('classic', this.dateStr);

    this.player = { x: 180, y: 280, r: 14 };
    this.beacon = null;
    this.nextBeacon = null;
    this.echoes = [];
    this.allRoundPaths = [];
    this.beaconHistory = [];
    this.rings = [];

    this.currentPath = [];
    this.segmentTime = 0;
    this.lastRecordTime = 0;

    this.score = 0;
    this.beaconsCollected = 0;
    this.grazes = 0;
    this.combo = 1;
    this.comboTimer = 0;

    // Эхо-щит и неуязвимость
    this.shieldCharge = 0;
    this.hasShield = false;
    this.invulnTimer = 0;

    // Детектор «Игольного ушка»
    this.roundSimTime = 0;
    this.lastGrazeEvent = null;
    this.lastNeedleTime = -10;

    // «Тактический перехват» (замедление времени)
    this.focusTime = CONFIG.focusMaxTime;
    this.timeScale = 1.0;
    this.isSlowMo = false;

    // Микро-хитстоп и упругое смещение арены
    this.hitstopTimer = 0;
    this.arenaSpring = { x: 0, y: 0, vx: 0, vy: 0 };

    // Счётчик обычных маяков после 12-го для Дрейфующего маяка
    this.post12NormalCounter = 0;

    this.isOver = false;
  }

  computeRadii(w, h) {
    const base = Math.round(Math.min(w, h) * CONFIG.sphereRadiusRatio);
    this.playerRadius = Math.max(CONFIG.sphereRadiusMin, Math.min(CONFIG.sphereRadiusMax, base));
    this.echoRadius = Number((this.playerRadius * CONFIG.echoRadiusFactor).toFixed(2));
    this.beaconRadius = Number((this.playerRadius * CONFIG.beaconRadiusFactor).toFixed(2));
    this.player.r = this.playerRadius;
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

      scaleBeacon(this.beacon);
      scaleBeacon(this.nextBeacon);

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
        echo.maxActiveTime = echo.cycleDuration * CONFIG.echoMaxCycles;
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
    if (this.beacon) this.beacon.r = this.beaconRadius;
    if (this.nextBeacon) this.nextBeacon.r = this.beaconRadius;
    for (const echo of this.echoes) {
      echo.r = this.echoRadius;
    }
  }

  reset(mode, width, height, customDateStr = null) {
    this.width = Math.max(220, width);
    this.height = Math.max(260, height);
    this.computeRadii(this.width, this.height);

    this.mode = mode === 'daily' ? 'daily' : 'classic';
    this.dateStr = customDateStr || getTodayUTC();
    this.rng = createRNG(this.mode, this.dateStr);

    this.player.x = this.width * 0.5;
    this.player.y = this.height * 0.5;
    this.player.r = this.playerRadius;

    this.echoes = [];
    this.allRoundPaths = [];
    this.beaconHistory = [];
    this.rings = [];

    this.score = 0;
    this.beaconsCollected = 0;
    this.grazes = 0;
    this.combo = 1;
    this.comboTimer = 0;

    this.shieldCharge = 0;
    this.hasShield = false;
    this.invulnTimer = 0;

    this.roundSimTime = 0;
    this.lastGrazeEvent = null;
    this.lastNeedleTime = -10;

    this.focusTime = CONFIG.focusMaxTime;
    this.timeScale = 1.0;
    this.isSlowMo = false;

    this.hitstopTimer = 0;
    this.arenaSpring = { x: 0, y: 0, vx: 0, vy: 0 };
    this.post12NormalCounter = 0;

    this.isOver = false;

    this.startNewPathSegment();
    this.beacon = this.generateBeaconCandidate(1, this.player.x, this.player.y);
    this.nextBeacon = this.generateBeaconCandidate(2, this.beacon.anchorX, this.beacon.anchorY);
  }

  getDynamicEchoCap() {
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

    if (Math.abs(s.x) < 0.02 && Math.abs(s.y) < 0.02 && Math.abs(s.vx) < 0.05 && Math.abs(s.vy) < 0.05) {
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
    if (beaconIndex <= CONFIG.earlyEchoCount) {
      return clamped * CONFIG.earlyEchoSpeedMult;
    }
    return clamped;
  }

  buildEchoFromCurrentPath(beaconIndex) {
    const rawPoints = this.currentPath.map((p) => ({ x: p.x, y: p.y }));
    const last = rawPoints[rawPoints.length - 1];

    if (!last || Math.hypot(this.player.x - last.x, this.player.y - last.y) > 0.5) {
      rawPoints.push({
        x: this.player.x,
        y: this.player.y
      });
    }

    if (rawPoints.length === 1) {
      rawPoints.push({ x: rawPoints[0].x, y: rawPoints[0].y });
    }

    const { cumDist, totalLength } = buildCumulativeDistances(rawPoints);

    const isFast =
      beaconIndex >= CONFIG.fastEchoStartBeacon &&
      beaconIndex % CONFIG.fastEchoInterval === 0;

    const baseSpeed = this.computeCloneBaseSpeed(beaconIndex);
    const speedPx = isFast ? baseSpeed * CONFIG.fastEchoSpeed : baseSpeed;
    const effectiveLength = Math.max(CONFIG.minArcEffectiveLength, totalLength);
    const travelDuration = effectiveLength / speedPx;
    const cycleDuration = 2 * (travelDuration + CONFIG.echoTurnaroundPause);
    const activationTime =
      beaconIndex <= CONFIG.earlyEchoCount
        ? CONFIG.earlyEchoActivationTime
        : CONFIG.echoActivationTime;

    // Начальный вектор направления движения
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

    const echo = {
      id: beaconIndex,
      points: rawPoints,
      cumDist,
      totalLength,
      speedPx,
      travelDuration,
      cycleDuration,
      maxActiveTime: cycleDuration * CONFIG.echoMaxCycles,
      motionElapsed: 0,
      activeElapsed: 0,
      isFast,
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
    const nonFading = this.echoes.filter((e) => !e.forceFading);
    if (nonFading.length <= cap) return;

    const excess = nonFading.length - cap;
    for (let i = 0; i < excess; i++) {
      nonFading[i].forceFading = true;
      nonFading[i].forceFadeTimer = CONFIG.echoForceFadeTime;
    }
  }

  generateBeaconCandidate(beaconIndex, refX, refY) {
    const isPurge = beaconIndex % CONFIG.purgeBeaconInterval === 0;
    let isDrifting = false;

    if (!isPurge && beaconIndex >= CONFIG.driftBeaconStart) {
      if (this.post12NormalCounter % CONFIG.driftBeaconInterval === 0) {
        isDrifting = true;
      }
      this.post12NormalCounter += 1;
    }

    const orbitExtra = isDrifting ? CONFIG.driftOrbitRadius + 4 : 0;
    const marginX = this.width * CONFIG.beaconEdgeMarginRatio + orbitExtra;
    const marginY = this.height * CONFIG.beaconEdgeMarginRatio + orbitExtra;
    const spanX = Math.max(20, this.width - marginX * 2);
    const spanY = Math.max(20, this.height - marginY * 2);

    const minRefDist = this.width * CONFIG.beaconMinPlayerDistRatio;
    const minEchoDist = CONFIG.beaconMinEchoRadiiFactor * (this.beaconRadius + this.echoRadius);
    const activeEchoes = this.echoes.filter((e) => e.activationTimer <= 0 && !e.forceFading);

    let chosenX = marginX + spanX * 0.5;
    let chosenY = marginY + spanY * 0.5;
    let bestFallbackScore = -1;
    let foundStrict = false;

    for (let attempt = 0; attempt < 90; attempt++) {
      const cx = marginX + this.rng.next() * spanX;
      const cy = marginY + this.rng.next() * spanY;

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

    const orbitPhase = this.rng.next() * Math.PI * 2;
    const orbitDir = this.rng.next() < 0.5 ? 1 : -1;
    const orbitRadius = isDrifting ? CONFIG.driftOrbitRadius : 0;

    return {
      anchorX: chosenX,
      anchorY: chosenY,
      x: chosenX + Math.cos(orbitPhase) * orbitRadius,
      y: chosenY + Math.sin(orbitPhase) * orbitRadius,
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
    const orbitExtra = beacon.isDrifting ? beacon.orbitRadius + 4 : 0;
    const minX = this.width * CONFIG.beaconEdgeMarginRatio + orbitExtra;
    const maxX = Math.max(minX, this.width - minX);
    const minY = this.height * CONFIG.beaconEdgeMarginRatio + orbitExtra;
    const maxY = Math.max(minY, this.height - minY);

    const minEchoDist = CONFIG.beaconMinEchoRadiiFactor * (this.beaconRadius + this.echoRadius);
    const minPlayerDist = this.width * CONFIG.beaconMinPlayerDistRatio * 0.78;
    const activeEchoes = this.echoes.filter((e) => e.activationTimer <= 0 && e.lifeAlpha > 0.25);

    const checkPoint = (ax, ay) => {
      const bx = ax + Math.cos(beacon.orbitPhase) * beacon.orbitRadius;
      const by = ay + Math.sin(beacon.orbitPhase) * beacon.orbitRadius;
      if (Math.hypot(bx - this.player.x, by - this.player.y) < minPlayerDist) return false;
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

    // Детерминированный поиск ближайшей безопасной точки по концентрическим кольцам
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

  addRing(x, y, startR, endR, duration, color) {
    this.rings.push({
      x,
      y,
      startR,
      endR,
      duration,
      elapsed: 0,
      color
    });
  }

  collectBeacon() {
    const collected = this.beacon;
    this.beaconsCollected += 1;

    if (this.beaconsCollected === 1) {
      this.combo = 1;
    } else if (this.comboTimer > 0) {
      this.combo = Math.min(CONFIG.maxCombo, this.combo + 1);
    } else {
      this.combo = 1;
    }
    this.comboTimer = CONFIG.comboWindow;

    const gained = 1 * this.combo;
    this.score += gained;

    this.beaconHistory.push({
      x: collected.x,
      y: collected.y,
      isPurge: collected.isPurge
    });

    if (collected.isPurge && this.echoes.length > 0) {
      const removeCount = Math.min(CONFIG.purgeRemoveCount, this.echoes.length);
      this.echoes.splice(0, removeCount);
      this.addRing(collected.x, collected.y, collected.r, this.width * 0.4, 0.44, '#2ce5d8');
      this.triggerHitstop(CONFIG.hitstopDuration);
      this.triggerArenaImpulse(collected.x - this.width * 0.5, collected.y - this.height * 0.5, 2.5);
      if (this.callbacks.onPurge) {
        this.callbacks.onPurge(removeCount);
      }
    } else {
      this.addRing(collected.x, collected.y, collected.r, collected.r * 2.8, 0.28, '#e7ebf0');
    }

    this.buildEchoFromCurrentPath(this.beaconsCollected);
    this.startNewPathSegment();

    // Продвигаем «призрак» следующего маяка в активный маяк и генерируем новый призрак
    this.beacon = this.nextBeacon || this.generateBeaconCandidate(this.beaconsCollected + 1, this.player.x, this.player.y);
    this.ensurePromotedBeaconSafe(this.beacon);
    this.nextBeacon = this.generateBeaconCandidate(
      this.beaconsCollected + 2,
      this.beacon.anchorX,
      this.beacon.anchorY
    );

    if (this.callbacks.onCollect) {
      this.callbacks.onCollect({
        score: this.score,
        combo: this.combo,
        beacons: this.beaconsCollected,
        isPurge: collected.isPurge
      });
    }
  }

  updateTimeScale(rawDt, wantsSlowMo) {
    if (wantsSlowMo && this.focusTime > 0.01) {
      this.focusTime = Math.max(0, this.focusTime - rawDt);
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

    // 3 минималистичные точки шлейфа строго позади по дуге траектории
    echo.trailDots.length = 0;
    if (echo.totalLength >= 4) {
      const stepTime = Math.min(0.055, (echo.r * 0.72) / Math.max(60, echo.speedPx));
      for (let k = 1; k <= 3; k++) {
        const tBack = Math.max(0, echo.motionElapsed - stepTime * k);
        const tp = sampleArcPingPong(echo, tBack);
        echo.trailDots.push({ x: tp.x, y: tp.y });
      }
    }
  }

  handleShieldAbsorb(echoIndex) {
    const echo = this.echoes[echoIndex];
    this.hasShield = false;
    this.shieldCharge = 0;
    this.invulnTimer = CONFIG.shieldInvulnDuration;

    const hitX = echo.x;
    const hitY = echo.y;
    this.echoes.splice(echoIndex, 1);

    this.triggerHitstop(CONFIG.hitstopDuration);
    this.triggerArenaImpulse(this.player.x - hitX, this.player.y - hitY, 3.0);
    this.addRing(hitX, hitY, this.echoRadius * 0.8, this.playerRadius * 4.2, 0.34, '#2ce5d8');
    this.addRing(this.player.x, this.player.y, this.player.r, this.player.r * 2.6, 0.28, '#ffffff');

    if (this.callbacks.onShieldBreak) {
      this.callbacks.onShieldBreak();
    }
  }

  registerGraze(echo) {
    echo.grazeCooldown = CONFIG.grazeCooldown;
    this.score += CONFIG.grazeBonusPoints;
    this.grazes += 1;

    // Продление комбо-таймера на +1.0 сек за опасное сближение
    if (this.comboTimer > 0) {
      this.comboTimer = Math.min(CONFIG.comboWindow, this.comboTimer + CONFIG.grazeComboExtend);
    }

    const midX = (this.player.x + echo.x) * 0.5;
    const midY = (this.player.y + echo.y) * 0.5;
    this.addRing(midX, midY, this.player.r * 0.85, this.player.r * 2.4, 0.24, '#8ad8ff');

    // Проверка «Игольного ушка» (двойной Graze от двух разных клонов в окне 0.25 сек)
    if (
      this.lastGrazeEvent &&
      this.lastGrazeEvent.echoId !== echo.id &&
      this.roundSimTime - this.lastGrazeEvent.time <= CONFIG.needleWindow &&
      this.roundSimTime - this.lastNeedleTime > CONFIG.needleCooldown
    ) {
      this.lastNeedleTime = this.roundSimTime;
      this.lastGrazeEvent = null;

      this.score += CONFIG.needleBonusPoints;
      const wasShielded = this.hasShield;
      this.shieldCharge = CONFIG.shieldGrazesRequired;
      this.hasShield = true;

      this.triggerHitstop(CONFIG.hitstopDuration);
      this.triggerArenaImpulse(0, -1, 2.2);
      this.addRing(this.player.x, this.player.y, this.player.r * 0.9, this.player.r * 3.8, 0.36, '#2ce5d8');
      this.addRing(this.player.x, this.player.y, this.player.r * 0.6, this.player.r * 2.4, 0.26, '#ffffff');

      if (this.callbacks.onNeedleEye) {
        this.callbacks.onNeedleEye({
          score: this.score,
          grazes: this.grazes,
          shieldJustCharged: !wasShielded
        });
      }
      return;
    }

    this.lastGrazeEvent = {
      echoId: echo.id,
      time: this.roundSimTime
    };

    // Накопление заряда Эхо-щита (каждые 3 Graze)
    let shieldJustReady = false;
    if (!this.hasShield) {
      this.shieldCharge = Math.min(CONFIG.shieldGrazesRequired, this.shieldCharge + 1);
      if (this.shieldCharge >= CONFIG.shieldGrazesRequired) {
        this.hasShield = true;
        shieldJustReady = true;
        this.addRing(this.player.x, this.player.y, this.player.r * 1.9, this.player.r * 1.25, 0.26, '#2ce5d8');
      }
    }

    if (this.callbacks.onGraze) {
      this.callbacks.onGraze({
        score: this.score,
        grazes: this.grazes,
        shieldJustReady
      });
    }
  }

  update(rawDt, wantsSlowMo = false) {
    this.updateArenaSpring(rawDt);
    if (this.isOver) return;

    this.updateTimeScale(rawDt, wantsSlowMo);

    // Микро-хитстоп замораживает симуляцию на ~40 мс для ощущения веса удара
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      return;
    }

    const simDt = rawDt * this.timeScale;
    this.roundSimTime += simDt;

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - simDt);
    }

    // Таймер комбо
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - simDt);
      if (this.comboTimer === 0) {
        this.combo = 1;
      }
    }

    // Запись траектории игрока
    this.recordPlayerStep(simDt);

    // Дрейф и проверка сбора активного маяка
    if (this.beacon) {
      this.beacon.pulse += simDt * 3.2;
      if (this.beacon.isDrifting) {
        this.beacon.orbitPhase += simDt * CONFIG.driftOrbitSpeed * this.beacon.orbitDir;
        this.beacon.x = this.beacon.anchorX + Math.cos(this.beacon.orbitPhase) * this.beacon.orbitRadius;
        this.beacon.y = this.beacon.anchorY + Math.sin(this.beacon.orbitPhase) * this.beacon.orbitRadius;
      }

      const distBeacon = Math.hypot(this.player.x - this.beacon.x, this.player.y - this.beacon.y);
      if (distBeacon <= this.player.r + this.beacon.r) {
        this.collectBeacon();
      }
    }

    // Обновление клонов, затухания, коллизий и Graze
    for (let i = this.echoes.length - 1; i >= 0; i--) {
      const echo = this.echoes[i];
      echo.motionElapsed += simDt;
      this.updateEchoMotionAndTrail(echo);

      // Ускоренное затухание при вытеснении потолком клонов
      if (echo.forceFading) {
        echo.forceFadeTimer -= simDt;
        if (echo.forceFadeTimer <= 0) {
          this.echoes.splice(i, 1);
          continue;
        }
        echo.lifeAlpha = Math.min(echo.lifeAlpha, Math.max(0, echo.forceFadeTimer / CONFIG.echoForceFadeTime));
      }

      if (echo.activationTimer > 0) {
        echo.activationTimer = Math.max(0, echo.activationTimer - simDt);
        continue;
      }

      // Счётчик активной жизни (4 полных цикла туда-обратно)
      echo.activeElapsed += simDt;
      const remainingLife = echo.maxActiveTime - echo.activeElapsed;
      if (remainingLife <= 0) {
        this.echoes.splice(i, 1);
        continue;
      }

      // На последнем цикле или за 1.5 сек до исчезновения клон плавно затухает
      const lastCycleWindow = Math.max(CONFIG.echoFadeDuration, echo.cycleDuration);
      if (remainingLife < lastCycleWindow) {
        const naturalAlpha = Math.max(0, remainingLife / lastCycleWindow);
        echo.lifeAlpha = echo.forceFading ? Math.min(echo.lifeAlpha, naturalAlpha) : naturalAlpha;
      } else if (!echo.forceFading) {
        echo.lifeAlpha = 1.0;
      }

      if (echo.grazeCooldown > 0) {
        echo.grazeCooldown = Math.max(0, echo.grazeCooldown - simDt);
      }

      // Почти растворившийся клон на последних мгновениях не убивает игрока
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
        if (this.hasShield) {
          this.handleShieldAbsorb(i);
          continue;
        }

        this.isOver = true;
        this.triggerArenaImpulse(this.player.x - echo.x, this.player.y - echo.y, 3.2);
        if (this.callbacks.onGameOver) {
          this.callbacks.onGameOver(this.getRoundSummary());
        }
        return;
      }

      if (dist < grazeDist && echo.grazeCooldown <= 0) {
        this.registerGraze(echo);
      }
    }

    // Обновление коротких геометрических колец отклика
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
        points: this.currentPath.map((p) => ({ x: p.x, y: p.y }))
      });
    }

    return {
      mode: this.mode,
      dateStr: this.dateStr,
      score: this.score,
      beacons: this.beaconsCollected,
      grazes: this.grazes,
      arenaWidth: this.width,
      arenaHeight: this.height,
      paths: finalPaths,
      beaconNodes: [...this.beaconHistory],
      crashPoint: { x: this.player.x, y: this.player.y }
    };
  }
}
