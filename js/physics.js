import { CONFIG } from './config.js';
import { createRNG, getTodayUTC } from './rng.js';

export function samplePingPong(points, duration, elapsed, speed) {
  if (!points || points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1 || duration <= 0) {
    return { x: points[0].x, y: points[0].y };
  }

  const cycle = duration * 2;
  const phase = (elapsed * speed) % cycle;
  const tEff = phase <= duration ? phase : cycle - phase;

  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (points[mid].t <= tEff) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const p0 = points[lo];
  const p1 = points[hi];
  const span = p1.t - p0.t;
  const alpha = span > 1e-6 ? (tEff - p0.t) / span : 0;

  return {
    x: p0.x + (p1.x - p0.x) * alpha,
    y: p0.y + (p1.y - p0.y) * alpha
  };
}

export class GameWorld {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;

    this.width = 360;
    this.height = 560;
    this.sphereRadius = 13;
    this.beaconRadius = 11;

    this.mode = 'classic';
    this.dateStr = getTodayUTC();
    this.rng = createRNG('classic', this.dateStr);

    this.player = { x: 180, y: 280, r: 13 };
    this.beacon = null;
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
    this.isOver = false;
  }

  computeRadii(w, h) {
    const base = Math.round(Math.min(w, h) * CONFIG.sphereRadiusRatio);
    this.sphereRadius = Math.max(CONFIG.sphereRadiusMin, Math.min(CONFIG.sphereRadiusMax, base));
    this.beaconRadius = Math.round(this.sphereRadius * CONFIG.beaconRadiusFactor);
    this.player.r = this.sphereRadius;
  }

  setArenaSize(w, h) {
    const newW = Math.max(220, w);
    const newH = Math.max(260, h);

    if (this.width > 0 && this.height > 0 && (newW !== this.width || newH !== this.height)) {
      const sx = newW / this.width;
      const sy = newH / this.height;

      this.player.x *= sx;
      this.player.y *= sy;

      if (this.beacon) {
        this.beacon.x *= sx;
        this.beacon.y *= sy;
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
    if (this.beacon) {
      this.beacon.r = this.beaconRadius;
    }
    for (const echo of this.echoes) {
      echo.r = this.sphereRadius;
    }
  }

  reset(mode, width, height) {
    this.width = Math.max(220, width);
    this.height = Math.max(260, height);
    this.computeRadii(this.width, this.height);

    this.mode = mode === 'daily' ? 'daily' : 'classic';
    this.dateStr = getTodayUTC();
    this.rng = createRNG(this.mode, this.dateStr);

    this.player.x = this.width * 0.5;
    this.player.y = this.height * 0.5;
    this.player.r = this.sphereRadius;

    this.echoes = [];
    this.allRoundPaths = [];
    this.beaconHistory = [];
    this.rings = [];

    this.score = 0;
    this.beaconsCollected = 0;
    this.grazes = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.isOver = false;

    this.startNewPathSegment();
    this.spawnBeacon();
  }

  startNewPathSegment() {
    this.segmentTime = 0;
    this.lastRecordTime = 0;
    this.currentPath = [{ x: this.player.x, y: this.player.y, t: 0 }];
  }

  recordPlayerStep(dt) {
    this.segmentTime += dt;
    const lastPt = this.currentPath[this.currentPath.length - 1];
    const dx = this.player.x - lastPt.x;
    const dy = this.player.y - lastPt.y;
    const distSq = dx * dx + dy * dy;
    const timeSinceLast = this.segmentTime - this.lastRecordTime;

    if (timeSinceLast >= CONFIG.recordMinInterval && distSq >= CONFIG.recordMinDistSq) {
      this.currentPath.push({
        x: this.player.x,
        y: this.player.y,
        t: this.segmentTime
      });
      this.lastRecordTime = this.segmentTime;
    }
  }

  buildEchoFromCurrentPath(beaconIndex) {
    const rawPoints = this.currentPath.map((p) => ({ x: p.x, y: p.y, t: p.t }));
    const last = rawPoints[rawPoints.length - 1];

    if (!last || last.x !== this.player.x || last.y !== this.player.y || last.t < this.segmentTime) {
      rawPoints.push({
        x: this.player.x,
        y: this.player.y,
        t: this.segmentTime
      });
    }

    let duration = this.segmentTime;
    if (rawPoints.length === 1) {
      rawPoints.push({ x: rawPoints[0].x, y: rawPoints[0].y, t: CONFIG.minEchoDuration });
      duration = CONFIG.minEchoDuration;
    } else if (duration < CONFIG.minEchoDuration) {
      if (duration <= 1e-5) {
        const count = rawPoints.length - 1;
        for (let i = 0; i < rawPoints.length; i++) {
          rawPoints[i].t = (i / count) * CONFIG.minEchoDuration;
        }
      } else {
        const scale = CONFIG.minEchoDuration / duration;
        for (let i = 0; i < rawPoints.length; i++) {
          rawPoints[i].t *= scale;
        }
      }
      duration = CONFIG.minEchoDuration;
    }

    const isFast =
      beaconIndex >= CONFIG.fastEchoStartBeacon &&
      beaconIndex % CONFIG.fastEchoInterval === 0;

    const echo = {
      id: beaconIndex,
      points: rawPoints,
      duration,
      elapsed: 0,
      speed: isFast ? CONFIG.fastEchoSpeed : 1.0,
      isFast,
      activationTimer: CONFIG.echoActivationTime,
      grazeCooldown: 0,
      x: rawPoints[0].x,
      y: rawPoints[0].y,
      r: this.sphereRadius
    };

    this.echoes.push(echo);
    this.allRoundPaths.push({
      isFast,
      points: rawPoints.map((p) => ({ x: p.x, y: p.y }))
    });
  }

  spawnBeacon() {
    const nextIndex = this.beaconsCollected + 1;
    const isPurge = nextIndex % CONFIG.purgeBeaconInterval === 0;

    const marginX = this.width * CONFIG.beaconEdgeMarginRatio;
    const marginY = this.height * CONFIG.beaconEdgeMarginRatio;
    const spanX = Math.max(20, this.width - marginX * 2);
    const spanY = Math.max(20, this.height - marginY * 2);

    const minPlayerDist = this.width * CONFIG.beaconMinPlayerDistRatio;
    const minEchoDist = CONFIG.beaconMinEchoRadiiFactor * (this.beaconRadius + this.sphereRadius);
    const activeEchoes = this.echoes.filter((e) => e.activationTimer <= 0);

    let chosenX = marginX + spanX * 0.5;
    let chosenY = marginY + spanY * 0.5;
    let bestFallbackScore = -1;
    let foundStrict = false;

    for (let attempt = 0; attempt < 90; attempt++) {
      const cx = marginX + this.rng.next() * spanX;
      const cy = marginY + this.rng.next() * spanY;

      const distPlayer = Math.hypot(cx - this.player.x, cy - this.player.y);
      if (distPlayer < minPlayerDist) {
        if (distPlayer > bestFallbackScore) {
          bestFallbackScore = distPlayer;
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

      const candidateScore = minPlayerDist + minCloneClearance;
      if (!foundStrict && candidateScore > bestFallbackScore) {
        bestFallbackScore = candidateScore;
        chosenX = cx;
        chosenY = cy;
      }
    }

    this.beacon = {
      x: chosenX,
      y: chosenY,
      r: this.beaconRadius,
      index: nextIndex,
      isPurge,
      pulse: 0
    };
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
      this.addRing(collected.x, collected.y, collected.r, this.width * 0.36, 0.42, '#2ce5d8');
      if (this.callbacks.onPurge) {
        this.callbacks.onPurge(removeCount);
      }
    } else {
      this.addRing(collected.x, collected.y, collected.r, collected.r * 2.8, 0.28, '#e7ebf0');
    }

    this.buildEchoFromCurrentPath(this.beaconsCollected);
    this.startNewPathSegment();
    this.spawnBeacon();

    if (this.callbacks.onCollect) {
      this.callbacks.onCollect({
        score: this.score,
        combo: this.combo,
        isPurge: collected.isPurge
      });
    }
  }

  update(dt) {
    if (this.isOver) return;

    // Таймер комбо
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) {
        this.combo = 1;
      }
    }

    // Запись текущей траектории игрока
    this.recordPlayerStep(dt);

    // Проверка сбора маяка
    if (this.beacon) {
      this.beacon.pulse += dt * 3.2;
      const distBeacon = Math.hypot(this.player.x - this.beacon.x, this.player.y - this.beacon.y);
      if (distBeacon <= this.player.r + this.beacon.r) {
        this.collectBeacon();
      }
    }

    // Обновление клонов, коллизий и Graze
    for (let i = 0; i < this.echoes.length; i++) {
      const echo = this.echoes[i];
      echo.elapsed += dt;

      const pos = samplePingPong(echo.points, echo.duration, echo.elapsed, echo.speed);
      echo.x = pos.x;
      echo.y = pos.y;

      if (echo.activationTimer > 0) {
        echo.activationTimer = Math.max(0, echo.activationTimer - dt);
        continue;
      }

      if (echo.grazeCooldown > 0) {
        echo.grazeCooldown = Math.max(0, echo.grazeCooldown - dt);
      }

      const sumRadii = this.player.r + echo.r;
      const hitDist = CONFIG.collisionRadiusFactor * sumRadii;
      const grazeDist = CONFIG.grazeRadiusFactor * sumRadii;
      const dist = Math.hypot(this.player.x - echo.x, this.player.y - echo.y);

      if (dist < hitDist) {
        this.isOver = true;
        if (this.callbacks.onGameOver) {
          this.callbacks.onGameOver(this.getRoundSummary());
        }
        return;
      }

      if (dist < grazeDist && echo.grazeCooldown <= 0) {
        echo.grazeCooldown = CONFIG.grazeCooldown;
        this.score += CONFIG.grazeBonusPoints;
        this.grazes += 1;

        const midX = (this.player.x + echo.x) * 0.5;
        const midY = (this.player.y + echo.y) * 0.5;
        this.addRing(midX, midY, this.player.r * 0.9, this.player.r * 2.5, 0.24, '#8ad8ff');

        if (this.callbacks.onGraze) {
          this.callbacks.onGraze(this.score, this.grazes);
        }
      }
    }

    // Обновление коротких геометрических колец отклика
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      ring.elapsed += dt;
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
