import { getGuideText, getSkinText, t } from './i18n.js';

export const APP_LINK = 'https://t.me/echolp_bot/play';

export const CONFIG = {
  maxDeltaTime: 0.05,

  // Оптимизация DPR и автоадаптация разрешения
  maxCanvasDpr: 2.0,
  adaptiveDprScale: 0.82,
  fpsDropThresholdDt: 0.022,  // ~45 FPS (22 мс)
  fpsSampleWindow: 45,
  fpsDropHoldTime: 1.5,

  // Геометрия арены и иерархия размеров
  hudTopOffset: 68,
  arenaSideMargin: 14,
  arenaBottomMargin: 16,
  sphereRadiusRatio: 0.036,
  sphereRadiusMin: 11,
  sphereRadiusMax: 17,
  echoRadiusFactor: 0.80,
  beaconRadiusFactor: 0.84,

  // Параметры 2.5D камеры и объёма
  camPitchRad: 0.285,
  camDynamicPitchMax: 0.042,
  camDynamicRollMax: 0.052,
  camFocalLength: 1100,
  camFitScale25D: 0.915,
  camTransitionSpeed: 7.5,
  boardRimHeight: 11,
  boardSlabThickness: 12,
  subGridDepth: -24,
  pillarHeight: 34,
  beaconHoverBase: 11,
  beaconHoverAmp: 3.2,
  beaconLightRadiusRatio: 0.52,

  // Управление (relative drag + клавиатура Desktop)
  inputSensitivity: 1.08,
  inputSmoothing: 28,
  keyboardSpeedPx: 340,

  // «Тактический перехват» (замедление времени)
  slowMoScale: 0.25,
  focusMaxTime: 1.1,
  focusRegenDuration: 2.2,
  timeScaleLerpSpeed: 14,

  // Параметризация и упрощение траекторий Эха
  recordMinInterval: 0.016,
  recordMinDistSq: 4,
  pathSimplifyEpsilon: 1.4,   // Порог прореживания коллинеарных точек (< 1.4 px)
  minArcEffectiveLength: 48,
  echoBaseSpeed: 135,
  echoMaxSpeed: 215,
  echoSpeedPerBeacon: 3.1,
  echoTurnaroundPause: 0.23,
  echoEaseFraction: 0.20,

  // Запись «Призрака личного рекорда дня»
  dailyGhostStepSec: 0.15,
  dailyGhostMaxPoints: 1200,

  // Плавная кривая входа (первые 3 клона)
  earlyEchoCount: 3,
  earlyEchoSpeedMult: 0.80,
  earlyEchoActivationTime: 2.0,
  echoActivationTime: 1.5,

  // Затухание эха и контроль плотности арены
  echoMaxCycles: 4,
  echoFadeDuration: 1.5,
  echoForceFadeTime: 0.85,
  echoCapStart: 5,
  echoCapMax: 8,
  echoCapMaxAtBeacon: 25,

  // Хитбоксы и правила спавна маяка
  collisionRadiusFactor: 0.78,
  beaconEdgeMarginRatio: 0.14,
  beaconMinPlayerDistRatio: 0.34,
  beaconMinEchoRadiiFactor: 2.4,

  // Опасное сближение (Graze), Эхо-щит и «Игольное ушко»
  grazeRadiusFactor: 1.68,
  grazeCooldown: 0.75,
  grazeBonusPoints: 1,
  grazeComboExtend: 1.0,
  chainGrazeExtend: 1.2,
  shieldGrazesRequired: 3,
  shieldInvulnDuration: 1.0,
  needleWindow: 0.28,
  needleCooldown: 0.4,
  needleBonusPoints: 5,

  // Тактильный отклик (Game Feel) и физика прыжка по оси Z
  hitstopDuration: 0.04,
  playerHopVelocity: 82,
  playerHopGravity: 420,

  // Комбо
  comboWindow: 5.5,
  maxCombo: 5,

  // Прогрессия сложности и особые маяки
  fastEchoStartBeacon: 8,
  fastEchoInterval: 4,
  fastEchoSpeed: 1.25,
  purgeBeaconInterval: 7,
  purgeRemoveCount: 2,
  driftBeaconStart: 12,
  driftBeaconInterval: 4,
  driftOrbitRadius: 24,
  driftOrbitSpeed: 1.55
};

export const PALETTE = {
  bgOuter: '#0d0f13',
  bgArenaTop: '#11141a',
  bgArenaBottom: '#171b23',
  wallBack: '#1d222c',
  wallSide: '#181c24',
  rimTopLight: '#232833',
  rimTopDark: '#171a21',
  slabFrontTop: '#191d25',
  slabFrontBottom: '#0a0c10',
  arenaBorder: 'rgba(255, 255, 255, 0.10)',
  arenaCorner: 'rgba(255, 255, 255, 0.25)',
  arenaCornerSlowMo: 'rgba(44, 229, 216, 0.72)',
  arenaGrid: 'rgba(255, 255, 255, 0.028)',
  subGrid: 'rgba(180, 200, 230, 0.024)',
  subGridSlowMo: 'rgba(44, 229, 216, 0.055)',

  pathNormal: [218, 226, 238],
  pathFast: [255, 176, 58],
  pathSentry: [148, 163, 184],
  pathCurrent: 'rgba(255, 255, 255, 0.075)',
  dailyGhostRing: 'rgba(44, 229, 216, 0.36)',
  dailyGhostTrail: 'rgba(44, 229, 216, 0.16)',

  echoNormal: {
    highlight: '#5d6776',
    mid: '#2d333d',
    core: '#14171c',
    rim: '#a6b4c9',
    seam: 'rgba(205, 218, 235, 0.22)',
    trail: 'rgba(176, 190, 210, 0.44)',
    specular: 'rgba(255, 255, 255, 0.18)'
  },

  echoFast: {
    highlight: '#735b42',
    mid: '#382b1e',
    core: '#17120d',
    rim: '#ffb03a',
    seam: 'rgba(255, 190, 92, 0.34)',
    trail: 'rgba(255, 176, 58, 0.52)',
    specular: 'rgba(255, 214, 153, 0.24)'
  },

  echoSentry: {
    highlight: '#6b788d',
    mid: '#2a313d',
    core: '#12151a',
    rim: '#7dd3fc',
    seam: 'rgba(125, 211, 252, 0.32)',
    trail: 'rgba(125, 211, 252, 0.44)',
    specular: 'rgba(255, 255, 255, 0.24)'
  },

  pillar: {
    topHighlight: '#2c323e',
    topMid: '#1e222b',
    topCore: '#14171d',
    sideLit: '#272d38',
    sideMid: '#181c23',
    sideShade: '#0f1217',
    rim: 'rgba(255, 255, 255, 0.19)'
  },

  beaconNormal: {
    highlight: '#ffffff',
    mid: '#d4dce8',
    core: '#7d8899',
    rim: '#ffffff',
    ring: 'rgba(235, 241, 248, 0.42)',
    lightRgb: [232, 240, 255]
  },

  beaconPurge: {
    highlight: '#dcfffb',
    mid: '#39cfc3',
    core: '#135e59',
    rim: '#2ce5d8',
    ring: 'rgba(44, 229, 216, 0.55)',
    lightRgb: [44, 229, 216]
  }
};

function makeSkin(def) {
  return {
    ...def,
    get name() {
      return getSkinText(def.id).name;
    },
    get conditionText() {
      return getSkinText(def.id).cond;
    }
  };
}

export const SKINS = [
  makeSkin({
    id: 'ceramic',
    material: {
      highlight: '#f7f5f0',
      mid: '#d5d1c8',
      core: '#8c887f',
      rim: '#ffffff',
      seam: 'rgba(95, 90, 82, 0.28)',
      specular: 'rgba(255, 255, 255, 0.26)'
    },
    isUnlocked: () => true,
    getProgress: () => t('skinOpen')
  }),
  makeSkin({
    id: 'titanium',
    material: {
      highlight: '#eef3f8',
      mid: '#8e9aa8',
      core: '#3c434d',
      rim: '#d4e6ff',
      seam: 'rgba(225, 238, 255, 0.36)',
      specular: 'rgba(255, 255, 255, 0.44)'
    },
    isUnlocked: (stats) => Math.max(stats.bestClassic, stats.bestDailyEver) >= 10,
    getProgress: (stats) => `${Math.min(10, Math.max(stats.bestClassic, stats.bestDailyEver))}/10`
  }),
  makeSkin({
    id: 'obsidian',
    material: {
      highlight: '#4c5261',
      mid: '#1c1f26',
      core: '#090a0d',
      rim: '#c7d2fe',
      seam: 'rgba(199, 210, 254, 0.36)',
      specular: 'rgba(255, 255, 255, 0.38)'
    },
    isUnlocked: (stats) => Math.max(stats.bestClassic, stats.bestDailyEver) >= 25,
    getProgress: (stats) => `${Math.min(25, Math.max(stats.bestClassic, stats.bestDailyEver))}/25`
  }),
  makeSkin({
    id: 'cobalt',
    material: {
      highlight: '#6bb0ff',
      mid: '#1f57b8',
      core: '#0c2352',
      rim: '#5ce1ff',
      seam: 'rgba(120, 234, 255, 0.44)',
      specular: 'rgba(255, 255, 255, 0.40)'
    },
    isUnlocked: (stats) => stats.totalGrazes >= 15,
    getProgress: (stats) => `${Math.min(15, stats.totalGrazes)}/15`
  }),
  makeSkin({
    id: 'lacquer',
    material: {
      highlight: '#ff6b6b',
      mid: '#b81d2a',
      core: '#42070d',
      rim: '#ff9e7d',
      seam: 'rgba(255, 205, 185, 0.40)',
      specular: 'rgba(255, 240, 235, 0.50)'
    },
    isUnlocked: (stats) => stats.bestDailyEver >= 15,
    getProgress: (stats) => `${Math.min(15, stats.bestDailyEver)}/15`
  }),
  makeSkin({
    id: 'quartz',
    material: {
      highlight: '#e8fffb',
      mid: '#79c2be',
      core: '#1d4042',
      rim: '#64ffda',
      seam: 'rgba(255, 255, 255, 0.48)',
      specular: 'rgba(255, 255, 255, 0.54)'
    },
    isUnlocked: (stats) => {
      const stars = stats.levelStars || {};
      let completed = 0;
      for (let i = 1; i <= 15; i++) {
        if ((stars[i] || 0) >= 1) completed++;
      }
      return completed >= 15;
    },
    getProgress: (stats) => {
      const stars = stats.levelStars || {};
      let completed = 0;
      for (let i = 1; i <= 15; i++) {
        if ((stars[i] || 0) >= 1) completed++;
      }
      return t('skinLevelsUnit', { cur: completed });
    }
  })
];

function makeGuideCard(id, previewType) {
  return {
    id,
    previewType,
    get title() {
      return getGuideText(id).title;
    },
    get desc() {
      return getGuideText(id).desc;
    }
  };
}

export const GUIDE_CARDS = [
  makeGuideCard('echo', 'echo'),
  makeGuideCard('focus', 'focus'),
  makeGuideCard('graze', 'graze'),
  makeGuideCard('purge', 'purge'),
  makeGuideCard('fast', 'fast'),
  makeGuideCard('needle', 'needle')
];

export function getSkinById(id) {
  return SKINS.find((skin) => skin.id === id) || SKINS[0];
}
