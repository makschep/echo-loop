export const CONFIG = {
  maxDeltaTime: 0.05,

  // Геометрия арены и объектов
  hudTopOffset: 68,
  arenaSideMargin: 14,
  arenaBottomMargin: 16,
  sphereRadiusRatio: 0.036,
  sphereRadiusMin: 11,
  sphereRadiusMax: 17,
  beaconRadiusFactor: 0.84,

  // Управление (relative drag)
  inputSensitivity: 1.08,
  inputSmoothing: 28,

  // Запись и воспроизведение Эхо
  recordMinInterval: 0.016,
  recordMinDistSq: 4, // 2 px в квадрате
  minEchoDuration: 0.35,
  echoActivationTime: 1.5,

  // Хитбоксы и правила спавна маяка
  collisionRadiusFactor: 0.85,
  beaconEdgeMarginRatio: 0.14,
  beaconMinPlayerDistRatio: 0.35,
  beaconMinEchoRadiiFactor: 2.5,

  // Опасное сближение (Graze)
  grazeRadiusFactor: 1.65,
  grazeCooldown: 0.8,
  grazeBonusPoints: 1,

  // Комбо
  comboWindow: 4.0,
  maxCombo: 5,

  // Прогрессия сложности и баланс
  fastEchoStartBeacon: 8,
  fastEchoInterval: 4,
  fastEchoSpeed: 1.25,
  purgeBeaconInterval: 10,
  purgeRemoveCount: 2
};

export const PALETTE = {
  bgOuter: '#0e1013',
  bgArena: '#14171c',
  arenaBorder: 'rgba(255, 255, 255, 0.08)',
  arenaCorner: 'rgba(255, 255, 255, 0.22)',
  arenaGrid: 'rgba(255, 255, 255, 0.025)',

  pathNormal: 'rgba(218, 226, 238, 0.11)',
  pathFast: 'rgba(255, 176, 58, 0.13)',
  pathCurrent: 'rgba(255, 255, 255, 0.06)',

  echoNormal: {
    highlight: '#596270',
    mid: '#2c313a',
    core: '#15181d',
    rim: '#9aa7ba',
    specular: 'rgba(255, 255, 255, 0.16)'
  },

  echoFast: {
    highlight: '#6e5840',
    mid: '#362a1e',
    core: '#18130e',
    rim: '#ffb03a',
    specular: 'rgba(255, 214, 153, 0.22)'
  },

  beaconNormal: {
    highlight: '#ffffff',
    mid: '#cfd7e3',
    core: '#7d8899',
    rim: '#ffffff',
    ring: 'rgba(235, 241, 248, 0.38)'
  },

  beaconPurge: {
    highlight: '#d6fffb',
    mid: '#39cfc3',
    core: '#135e59',
    rim: '#2ce5d8',
    ring: 'rgba(44, 229, 216, 0.5)'
  }
};

export const SKINS = [
  {
    id: 'ceramic',
    name: 'Матовая керамика',
    conditionText: 'Базовый материал',
    material: {
      highlight: '#f7f5f0',
      mid: '#d5d1c8',
      core: '#8c887f',
      rim: '#ffffff',
      specular: 'rgba(255, 255, 255, 0.25)'
    },
    isUnlocked: () => true,
    getProgress: () => 'Открыт'
  },
  {
    id: 'titanium',
    name: 'Шлифованный титан',
    conditionText: 'Наберите рекорд 10 в любом режиме',
    material: {
      highlight: '#eef3f8',
      mid: '#8e9aa8',
      core: '#3c434d',
      rim: '#d4e6ff',
      specular: 'rgba(255, 255, 255, 0.42)'
    },
    isUnlocked: (stats) => Math.max(stats.bestClassic, stats.bestDailyEver) >= 10,
    getProgress: (stats) => `${Math.min(10, Math.max(stats.bestClassic, stats.bestDailyEver))}/10`
  },
  {
    id: 'obsidian',
    name: 'Обсидиан',
    conditionText: 'Наберите рекорд 25 в любом режиме',
    material: {
      highlight: '#4c5261',
      mid: '#1c1f26',
      core: '#090a0d',
      rim: '#c7d2fe',
      specular: 'rgba(255, 255, 255, 0.36)'
    },
    isUnlocked: (stats) => Math.max(stats.bestClassic, stats.bestDailyEver) >= 25,
    getProgress: (stats) => `${Math.min(25, Math.max(stats.bestClassic, stats.bestDailyEver))}/25`
  },
  {
    id: 'cobalt',
    name: 'Анодированный кобальт',
    conditionText: 'Выполните 15 опасных сближений (Graze)',
    material: {
      highlight: '#6bb0ff',
      mid: '#1f57b8',
      core: '#0c2352',
      rim: '#5ce1ff',
      specular: 'rgba(255, 255, 255, 0.38)'
    },
    isUnlocked: (stats) => stats.totalGrazes >= 15,
    getProgress: (stats) => `${Math.min(15, stats.totalGrazes)}/15`
  },
  {
    id: 'lacquer',
    name: 'Красный лак',
    conditionText: 'Завершите «Вызов дня» со счётом 15+',
    material: {
      highlight: '#ff6b6b',
      mid: '#b81d2a',
      core: '#42070d',
      rim: '#ff9e7d',
      specular: 'rgba(255, 240, 235, 0.48)'
    },
    isUnlocked: (stats) => stats.bestDailyEver >= 15,
    getProgress: (stats) => `${Math.min(15, stats.bestDailyEver)}/15`
  }
];

export function getSkinById(id) {
  return SKINS.find((skin) => skin.id === id) || SKINS[0];
}
