import { getLevelText } from './i18n.js';

function makeLevel(def) {
  const stage = def.id <= 10 ? 1 : def.id <= 20 ? 2 : 3;
  return {
    stage,
    ...def,
    get name() {
      return getLevelText(def.id).name;
    },
    get subtitle() {
      return getLevelText(def.id).subtitle;
    },
    get goalText() {
      return getLevelText(def.id).goalText;
    },
    get floorHint() {
      return getLevelText(def.id).floorHint;
    },
    get star2Desc() {
      return getLevelText(def.id).star2Desc;
    },
    get star3Desc() {
      return getLevelText(def.id).star3Desc;
    }
  };
}

export const LEVELS = [
  // ЭТАП I — Графитовый монолит (1–10)
  makeLevel({
    id: 1, targetBeacons: 5, speedMult: 0.75,
    evalStars(stats) { return stats.maxCombo >= 3 ? 3 : stats.maxCombo >= 2 ? 2 : 1; }
  }),
  makeLevel({
    id: 2, targetBeacons: 6, speedMult: 0.85, crossSpawn: true,
    evalStars(stats) {
      if (stats.focusUsedTime >= 0.25 && stats.maxCombo >= 3) return 3;
      return stats.focusUsedTime >= 0.18 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 3, targetBeacons: 6, requireShieldCharged: true, speedMult: 0.85,
    sentries: [{ x1: 0.24, y1: 0.5, x2: 0.76, y2: 0.5, speed: 95, phase: 0 }],
    evalStars(stats) {
      if (stats.grazes >= 4 && stats.endedWithShield) return 3;
      return stats.endedWithShield ? 2 : 1;
    }
  }),
  makeLevel({
    id: 4, targetBeacons: 8, purgeInterval: 4, speedMult: 0.92,
    evalStars(stats) { return stats.maxCombo >= 4 ? 3 : stats.maxCombo >= 3 ? 2 : 1; }
  }),
  makeLevel({
    id: 5, targetBeacons: 8, playerStart: { x: 0.5, y: 0.5 },
    sentries: [
      { x1: 0.16, y1: 0.34, x2: 0.84, y2: 0.34, speed: 122, phase: 0.0 },
      { x1: 0.84, y1: 0.66, x2: 0.16, y2: 0.66, speed: 122, phase: 0.0 }
    ],
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 3) return 3;
      return stats.grazes >= 2 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 6, targetBeacons: 9, fastStart: 2, fastInterval: 2, purgeInterval: 5,
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.grazes >= 3) return 3;
      return stats.maxCombo >= 3 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 7, targetBeacons: 9, allDrifting: true, purgeInterval: 5,
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 4) return 3;
      return stats.maxCombo >= 3 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 8, targetBeacons: 8, requireNeedle: true, playerStart: { x: 0.5, y: 0.8 }, crossVertical: true,
    sentries: [
      { x1: 0.15, y1: 0.48, x2: 0.42, y2: 0.48, speed: 112, phase: 0 },
      { x1: 0.85, y1: 0.52, x2: 0.58, y2: 0.52, speed: 112, phase: 0 }
    ],
    evalStars(stats) {
      if (stats.needleEyes >= 2 || stats.grazes >= 5) return 3;
      return stats.endedWithShield ? 2 : 1;
    }
  }),
  makeLevel({
    id: 9, targetBeacons: 10, playerStart: { x: 0.5, y: 0.78 },
    pillars: [{ x: 0.5, y: 0.5, rRatio: 0.135 }], purgeInterval: 5,
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.grazes >= 3) return 3;
      return stats.maxCombo >= 3 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 10, targetBeacons: 11, twinBeacons: true, playerStart: { x: 0.5, y: 0.8 },
    pillars: [{ x: 0.5, y: 0.52, rRatio: 0.12 }],
    sentries: [{ x1: 0.18, y1: 0.23, x2: 0.82, y2: 0.23, speed: 118, phase: 0 }],
    purgeInterval: 5,
    evalStars(stats) {
      if (stats.maxCombo >= 5 && stats.shieldsBroken === 0) return 3;
      return stats.maxCombo >= 4 ? 2 : 1;
    }
  }),

  // ЭТАП II — Медная кузня (11–20)
  makeLevel({
    id: 11, targetBeacons: 8, playerStart: { x: 0.5, y: 0.5 },
    bumpers: [{ x: 0.32, y: 0.5 }, { x: 0.68, y: 0.5 }], purgeInterval: 5,
    evalStars(stats) {
      if (stats.bumperHits >= 2 && stats.maxCombo >= 3) return 3;
      return stats.bumperHits >= 1 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 12, targetBeacons: 9, playerStart: { x: 0.5, y: 0.5 },
    streams: [
      { x: 0.08, y: 0.14, w: 0.22, h: 0.72, dirX: 0, dirY: -1, speed: 86 },
      { x: 0.70, y: 0.14, w: 0.22, h: 0.72, dirX: 0, dirY: 1, speed: 86 }
    ],
    purgeInterval: 5,
    evalStars(stats) {
      if (stats.maxCombo >= 4 && stats.shieldsBroken === 0) return 3;
      return stats.maxCombo >= 3 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 13, targetBeacons: 10, breathingArena: true, purgeInterval: 4,
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 4) return 3;
      return stats.grazes >= 3 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 14, targetBeacons: 10, playerStart: { x: 0.5, y: 0.78 },
    movingPillars: [{ x1: 0.28, y1: 0.50, x2: 0.72, y2: 0.50, rRatio: 0.105, speed: 0.95, phase: 0 }],
    purgeInterval: 5,
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.grazes >= 3) return 3;
      return stats.maxCombo >= 3 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 15, targetBeacons: 10, playerStart: { x: 0.5, y: 0.62 },
    bumpers: [{ x: 0.50, y: 0.31 }, { x: 0.27, y: 0.66 }, { x: 0.73, y: 0.66 }],
    fastStart: 3, fastInterval: 3, purgeInterval: 5,
    evalStars(stats) {
      if (stats.maxCombo >= 4 && stats.shieldsBroken === 0) return 3;
      return stats.bumperHits >= 2 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 16, targetBeacons: 11, eternalEchoes: true, echoCap: 12, purgeInterval: 4,
    playerStart: { x: 0.5, y: 0.75 },
    streams: [{ x: 0.16, y: 0.42, w: 0.68, h: 0.16, dirX: 1, dirY: 0, speed: 82 }],
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.grazes >= 4) return 3;
      return stats.endedWithShield ? 2 : 1;
    }
  }),
  makeLevel({
    id: 17, targetBeacons: 11, playerStart: { x: 0.5, y: 0.5 },
    pillars: [{ x: 0.5, y: 0.29, rRatio: 0.10 }, { x: 0.5, y: 0.71, rRatio: 0.10 }],
    bumpers: [{ x: 0.20, y: 0.50 }, { x: 0.80, y: 0.50 }],
    fastStart: 3, fastInterval: 3, purgeInterval: 5,
    evalStars(stats) {
      if (stats.grazes >= 4 && stats.shieldsBroken === 0) return 3;
      return stats.grazes >= 3 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 18, targetBeacons: 12, chainReaction: true, twinBeacons: true, purgeInterval: 5,
    streams: [
      { x: 0.12, y: 0.20, w: 0.76, h: 0.14, dirX: 1, dirY: 0, speed: 92 },
      { x: 0.12, y: 0.66, w: 0.76, h: 0.14, dirX: -1, dirY: 0, speed: 92 }
    ],
    evalStars(stats) {
      if (stats.grazes >= 3 && stats.shieldsBroken === 0) return 3;
      return stats.maxCombo >= 5 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 19, targetBeacons: 12, allDrifting: true, playerStart: { x: 0.5, y: 0.5 },
    movingPillars: [
      { x1: 0.28, y1: 0.33, x2: 0.72, y2: 0.33, rRatio: 0.095, speed: 1.05, phase: 0 },
      { x1: 0.72, y1: 0.67, x2: 0.28, y2: 0.67, rRatio: 0.095, speed: 1.05, phase: 0 }
    ],
    purgeInterval: 5,
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.grazes >= 4) return 3;
      return stats.maxCombo >= 4 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 20, targetBeacons: 14, forgeBossPhases: true, playerStart: { x: 0.5, y: 0.78 },
    bumpers: [{ x: 0.26, y: 0.50 }, { x: 0.74, y: 0.50 }],
    movingPillars: [{ x1: 0.34, y1: 0.32, x2: 0.66, y2: 0.32, rRatio: 0.098, speed: 1.0, phase: 0 }],
    purgeInterval: 4,
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 5) return 3;
      return stats.maxCombo >= 4 && stats.grazes >= 3 ? 2 : 1;
    }
  }),

  // ЭТАП III — Кобальтовый горизонт (21–30)
  makeLevel({
    id: 21, targetBeacons: 9, playerStart: { x: 0.5, y: 0.80 },
    wells: [{ x: 0.50, y: 0.50, rRatio: 0.28, strength: 115 }], purgeInterval: 5,
    evalStars(stats) {
      if (stats.maxCombo >= 4 && stats.shieldsBroken === 0) return 3;
      return stats.maxCombo >= 3 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 22, targetBeacons: 10, playerStart: { x: 0.5, y: 0.68 },
    portals: [{ ax: 0.22, ay: 0.24, bx: 0.78, by: 0.76 }],
    sentries: [{ x1: 0.16, y1: 0.50, x2: 0.84, y2: 0.50, speed: 118, phase: 0 }],
    purgeInterval: 5,
    evalStars(stats) {
      if (stats.portalWarps >= 2 && stats.maxCombo >= 4) return 3;
      return stats.portalWarps >= 1 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 23, targetBeacons: 10, playerStart: { x: 0.5, y: 0.75 },
    pulseBeams: [{ x1: 0.12, y1: 0.50, x2: 0.88, y2: 0.50, offDur: 2.4, warnDur: 1.0, onDur: 1.4, phase: 0 }],
    purgeInterval: 5,
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 4) return 3;
      return stats.maxCombo >= 3 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 24, targetBeacons: 11, allDrifting: true, playerStart: { x: 0.5, y: 0.50 },
    wells: [
      { x: 0.50, y: 0.30, rRatio: 0.24, strength: 108 },
      { x: 0.50, y: 0.70, rRatio: 0.24, strength: 108 }
    ],
    purgeInterval: 5,
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.grazes >= 3) return 3;
      return stats.maxCombo >= 4 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 25, targetBeacons: 10, requireNeedle: true, playerStart: { x: 0.5, y: 0.82 },
    portals: [{ ax: 0.20, ay: 0.22, bx: 0.80, by: 0.78 }],
    sentries: [
      { x1: 0.16, y1: 0.48, x2: 0.42, y2: 0.48, speed: 114, phase: 0 },
      { x1: 0.84, y1: 0.52, x2: 0.58, y2: 0.52, speed: 114, phase: 0 }
    ],
    purgeInterval: 5,
    evalStars(stats) {
      if (stats.needleEyes >= 2 || stats.grazes >= 5) return 3;
      return stats.portalWarps >= 1 && stats.endedWithShield ? 2 : 1;
    }
  }),
  makeLevel({
    id: 26, targetBeacons: 11, playerStart: { x: 0.28, y: 0.72 },
    pulseBeams: [
      { x1: 0.12, y1: 0.50, x2: 0.88, y2: 0.50, offDur: 2.4, warnDur: 1.0, onDur: 1.4, phase: 0.0 },
      { x1: 0.50, y1: 0.14, x2: 0.50, y2: 0.86, offDur: 2.4, warnDur: 1.0, onDur: 1.4, phase: 0.5 }
    ],
    purgeInterval: 5,
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.grazes >= 3) return 3;
      return stats.maxCombo >= 4 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 27, targetBeacons: 12, playerStart: { x: 0.5, y: 0.82 },
    wells: [{ x: 0.50, y: 0.50, rRatio: 0.25, strength: 114 }],
    bumpers: [{ x: 0.22, y: 0.50 }, { x: 0.78, y: 0.50 }],
    fastStart: 3, fastInterval: 3, purgeInterval: 5,
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.grazes >= 4) return 3;
      return stats.bumperHits >= 1 && stats.maxCombo >= 4 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 28, targetBeacons: 12, eternalEchoes: true, echoCap: 12, purgeInterval: 4,
    playerStart: { x: 0.5, y: 0.50 },
    portals: [{ ax: 0.22, ay: 0.24, bx: 0.78, by: 0.76 }],
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.grazes >= 4) return 3;
      return stats.portalWarps >= 2 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 29, targetBeacons: 13, chainReaction: true, twinBeacons: true, purgeInterval: 5,
    playerStart: { x: 0.5, y: 0.78 },
    movingPillars: [{ x1: 0.30, y1: 0.34, x2: 0.70, y2: 0.34, rRatio: 0.092, speed: 1.0, phase: 0 }],
    wells: [{ x: 0.50, y: 0.64, rRatio: 0.22, strength: 102 }],
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.grazes >= 4) return 3;
      return stats.maxCombo >= 5 ? 2 : 1;
    }
  }),
  makeLevel({
    id: 30, targetBeacons: 15, bossPhases: true, purgeInterval: 5,
    playerStart: { x: 0.5, y: 0.50 },
    portals: [{ ax: 0.20, ay: 0.22, bx: 0.80, by: 0.78 }],
    sentries: [
      { x1: 0.18, y1: 0.34, x2: 0.82, y2: 0.34, speed: 122, phase: 0 },
      { x1: 0.82, y1: 0.66, x2: 0.18, y2: 0.66, speed: 122, phase: 0 }
    ],
    evalStars(stats) {
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 5) return 3;
      return stats.maxCombo >= 4 && stats.grazes >= 4 ? 2 : 1;
    }
  })
];

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === Number(id)) || LEVELS[0];
}
