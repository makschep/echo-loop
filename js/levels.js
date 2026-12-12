import { getLevelText } from './i18n.js';

function makeLevel(def) {
  return {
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
  makeLevel({
    id: 1,
    targetBeacons: 5,
    speedMult: 0.75,
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 2) s = 2;
      if (stats.maxCombo >= 3) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 2,
    targetBeacons: 6,
    speedMult: 0.85,
    crossSpawn: true,
    evalStars(stats) {
      let s = 1;
      if (stats.focusUsedTime >= 0.18) s = 2;
      if (stats.focusUsedTime >= 0.25 && stats.maxCombo >= 3) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 3,
    targetBeacons: 6,
    requireShieldCharged: true,
    speedMult: 0.85,
    sentries: [{ x1: 0.24, y1: 0.5, x2: 0.76, y2: 0.5, speed: 95, phase: 0 }],
    evalStars(stats) {
      let s = 1;
      if (stats.endedWithShield) s = 2;
      if (stats.grazes >= 4 && stats.endedWithShield) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 4,
    targetBeacons: 8,
    purgeInterval: 4,
    speedMult: 0.92,
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 3) s = 2;
      if (stats.maxCombo >= 4) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 5,
    targetBeacons: 8,
    playerStart: { x: 0.5, y: 0.5 },
    sentries: [
      { x1: 0.16, y1: 0.34, x2: 0.84, y2: 0.34, speed: 122, phase: 0.0 },
      { x1: 0.84, y1: 0.66, x2: 0.16, y2: 0.66, speed: 122, phase: 0.0 }
    ],
    evalStars(stats) {
      let s = 1;
      if (stats.grazes >= 2) s = 2;
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 3) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 6,
    targetBeacons: 9,
    fastStart: 2,
    fastInterval: 2,
    purgeInterval: 5,
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 3) s = 2;
      if (stats.shieldsBroken === 0 && stats.grazes >= 3) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 7,
    targetBeacons: 9,
    allDrifting: true,
    purgeInterval: 5,
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 3) s = 2;
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 4) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 8,
    targetBeacons: 8,
    requireNeedle: true,
    playerStart: { x: 0.5, y: 0.8 },
    crossVertical: true,
    sentries: [
      { x1: 0.15, y1: 0.48, x2: 0.42, y2: 0.48, speed: 112, phase: 0 },
      { x1: 0.85, y1: 0.52, x2: 0.58, y2: 0.52, speed: 112, phase: 0 }
    ],
    evalStars(stats) {
      let s = 1;
      if (stats.endedWithShield) s = 2;
      if (stats.needleEyes >= 2 || stats.grazes >= 5) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 9,
    targetBeacons: 10,
    playerStart: { x: 0.5, y: 0.78 },
    pillars: [{ x: 0.5, y: 0.5, rRatio: 0.135 }],
    purgeInterval: 5,
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 3) s = 2;
      if (stats.shieldsBroken === 0 && stats.grazes >= 3) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 10,
    targetBeacons: 10,
    twinBeacons: true,
    purgeInterval: 5,
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 4) s = 2;
      if (stats.maxCombo >= 5 && stats.shieldsBroken === 0) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 11,
    targetBeacons: 10,
    breathingArena: true,
    purgeInterval: 4,
    evalStars(stats) {
      let s = 1;
      if (stats.grazes >= 3) s = 2;
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 4) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 12,
    targetBeacons: 11,
    eternalEchoes: true,
    echoCap: 12,
    purgeInterval: 4,
    evalStars(stats) {
      let s = 1;
      if (stats.endedWithShield) s = 2;
      if (stats.shieldsBroken === 0 && stats.grazes >= 4) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 13,
    targetBeacons: 12,
    chainReaction: true,
    twinBeacons: true,
    purgeInterval: 5,
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 5) s = 2;
      if (stats.grazes >= 3 && stats.shieldsBroken === 0) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 14,
    targetBeacons: 12,
    playerStart: { x: 0.5, y: 0.5 },
    pillars: [
      { x: 0.5, y: 0.29, rRatio: 0.105 },
      { x: 0.5, y: 0.71, rRatio: 0.105 }
    ],
    fastStart: 3,
    fastInterval: 3,
    purgeInterval: 5,
    evalStars(stats) {
      let s = 1;
      if (stats.grazes >= 3) s = 2;
      if (stats.grazes >= 4 && stats.shieldsBroken === 0) s = 3;
      return s;
    }
  }),
  makeLevel({
    id: 15,
    targetBeacons: 15,
    bossPhases: true,
    purgeInterval: 5,
    sentries: [
      { x1: 0.18, y1: 0.32, x2: 0.82, y2: 0.32, speed: 124, phase: 0 },
      { x1: 0.82, y1: 0.68, x2: 0.18, y2: 0.68, speed: 124, phase: 0 }
    ],
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 4 && stats.grazes >= 4) s = 2;
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 5) s = 3;
      return s;
    }
  })
];

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === Number(id)) || LEVELS[0];
}
