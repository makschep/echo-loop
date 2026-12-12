export const LEVELS = [
  {
    id: 1,
    name: 'Первый след',
    subtitle: 'Основы движения и предпросмотр цели в 2.5D',
    goalText: 'Соберите 5 парящих маяков',
    floorHint: 'Водите пальцем в любом месте • Пунктир на полу — будущая цель',
    targetBeacons: 5,
    speedMult: 0.75,
    star2Desc: 'Достичь комбо x2',
    star3Desc: 'Достичь комбо x3',
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 2) s = 2;
      if (stats.maxCombo >= 3) s = 3;
      return s;
    }
  },
  {
    id: 2,
    name: 'Перехват',
    subtitle: 'Управление временем при отрыве пальца',
    goalText: 'Соберите 6 маяков',
    floorHint: 'Отпустите палец от экрана, чтобы замедлить время до 25%',
    targetBeacons: 6,
    speedMult: 0.85,
    crossSpawn: true,
    star2Desc: 'Использовать замедление времени',
    star3Desc: 'Использовать фокус и достичь комбо x3',
    evalStars(stats) {
      let s = 1;
      if (stats.focusUsedTime >= 0.18) s = 2;
      if (stats.focusUsedTime >= 0.25 && stats.maxCombo >= 3) s = 3;
      return s;
    }
  },
  {
    id: 3,
    name: 'На грани',
    subtitle: 'Опасное сближение (Graze) и зарядка Эхо-щита',
    goalText: 'Соберите 6 маяков и зарядите 1 Эхо-щит (3 Graze)',
    floorHint: 'Проскользните рядом с центральным эхом 3 раза для зарядки щита',
    targetBeacons: 6,
    requireShieldCharged: true,
    speedMult: 0.85,
    sentries: [
      { x1: 0.24, y1: 0.50, x2: 0.76, y2: 0.50, speed: 95, phase: 0 }
    ],
    star2Desc: 'Финишировать с активным щитом',
    star3Desc: 'Выполнить 4+ опасных сближения (Graze)',
    evalStars(stats) {
      let s = 1;
      if (stats.endedWithShield) s = 2;
      if (stats.grazes >= 4 && stats.endedWithShield) s = 3;
      return s;
    }
  },
  {
    id: 4,
    name: 'Сброс цикла',
    subtitle: 'Комбо-дуга и бирюзовый Очищающий маяк',
    goalText: 'Соберите 8 маяков',
    floorHint: 'Каждый 4-й маяк (бирюзовый) стирает 2 старых эха',
    targetBeacons: 8,
    purgeInterval: 4,
    speedMult: 0.92,
    star2Desc: 'Достичь комбо x3',
    star3Desc: 'Достичь комбо x4',
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 3) s = 2;
      if (stats.maxCombo >= 4) s = 3;
      return s;
    }
  },
  {
    id: 5,
    name: 'Маятник',
    subtitle: 'Два вечных часовых делят 3D-стол на 3 коридора',
    goalText: 'Соберите 8 маяков',
    floorHint: 'Отпускайте палец перед пересечением линии часовых',
    targetBeacons: 8,
    playerStart: { x: 0.5, y: 0.5 },
    sentries: [
      { x1: 0.16, y1: 0.34, x2: 0.84, y2: 0.34, speed: 122, phase: 0.0 },
      { x1: 0.84, y1: 0.66, x2: 0.16, y2: 0.66, speed: 122, phase: 0.0 }
    ],
    star2Desc: 'Выполнить 2+ Graze',
    star3Desc: 'Без потери щита и комбо x3+',
    evalStars(stats) {
      let s = 1;
      if (stats.grazes >= 2) s = 2;
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 3) s = 3;
      return s;
    }
  },
  {
    id: 6,
    name: 'Янтарный импульс',
    subtitle: 'Каждый 2-й ваш клон — Ускоренный (1.25x)',
    goalText: 'Соберите 9 маяков',
    floorHint: 'Чертите короткие маршруты у 3D-бортов для янтарных клонов',
    targetBeacons: 9,
    fastStart: 2,
    fastInterval: 2,
    purgeInterval: 5,
    star2Desc: 'Достичь комбо x3',
    star3Desc: 'Без потери щита и 3+ Graze',
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 3) s = 2;
      if (stats.shieldsBroken === 0 && stats.grazes >= 3) s = 3;
      return s;
    }
  },
  {
    id: 7,
    name: 'Орбита',
    subtitle: 'Все маяки на арене плавно скользят по орбитам',
    goalText: 'Соберите 9 дрейфующих маяков',
    floorHint: 'Ориентируйтесь по проекции кольца маяка на полу арены',
    targetBeacons: 9,
    allDrifting: true,
    purgeInterval: 5,
    star2Desc: 'Достичь комбо x3',
    star3Desc: 'Без потери щита и комбо x4+',
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 3) s = 2;
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 4) s = 3;
      return s;
    }
  },
  {
    id: 8,
    name: 'Игольное ушко',
    subtitle: 'Синхронные ворота из двух часовых в центре',
    goalText: 'Соберите 8 маяков и выполните 1 «Игольное ушко»',
    floorHint: 'Проскочите точно в зазор между двумя центральными сферами',
    targetBeacons: 8,
    requireNeedle: true,
    playerStart: { x: 0.5, y: 0.80 },
    crossVertical: true,
    sentries: [
      { x1: 0.15, y1: 0.48, x2: 0.42, y2: 0.48, speed: 112, phase: 0 },
      { x1: 0.85, y1: 0.52, x2: 0.58, y2: 0.52, speed: 112, phase: 0 }
    ],
    star2Desc: 'Финишировать с активным щитом',
    star3Desc: 'Выполнить 2+ «Игольных ушка» или 5+ Graze',
    evalStars(stats) {
      let s = 1;
      if (stats.endedWithShield) s = 2;
      if (stats.needleEyes >= 2 || stats.grazes >= 5) s = 3;
      return s;
    }
  },
  {
    id: 9,
    name: 'Монолит',
    subtitle: 'Объёмная 3D-колонна в центре меняет геометрию путей',
    goalText: 'Соберите 10 маяков',
    floorHint: 'Закручивайте траектории по кольцу вокруг 3D-монолита',
    targetBeacons: 10,
    playerStart: { x: 0.5, y: 0.78 },
    pillars: [
      { x: 0.5, y: 0.5, rRatio: 0.135 }
    ],
    purgeInterval: 5,
    star2Desc: 'Достичь комбо x3',
    star3Desc: 'Без потери щита и 3+ Graze',
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 3) s = 2;
      if (stats.shieldsBroken === 0 && stats.grazes >= 3) s = 3;
      return s;
    }
  },
  {
    id: 10,
    name: 'Двойной резонанс',
    subtitle: 'Два активных маяка одновременно — выбор маршрута за вами',
    goalText: 'Соберите 10 маяков (выбирая безопасный из пары)',
    floorHint: 'Берите тот маяк из двух, который не запрёт вас в углу',
    targetBeacons: 10,
    twinBeacons: true,
    purgeInterval: 5,
    star2Desc: 'Достичь комбо x4',
    star3Desc: 'Достичь комбо x5 без потери щита',
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 4) s = 2;
      if (stats.maxCombo >= 5 && stats.shieldsBroken === 0) s = 3;
      return s;
    }
  },
  {
    id: 11,
    name: 'Дыхание рамки',
    subtitle: 'Силовые 3D-борта арены сжимаются и расширяются при очистке',
    goalText: 'Соберите 10 маяков',
    floorHint: 'Бирюзовый маяк раздвигает силовые борта до полного размера',
    targetBeacons: 10,
    breathingArena: true,
    purgeInterval: 4,
    star2Desc: 'Выполнить 3+ Graze',
    star3Desc: 'Без потери щита и комбо x4+',
    evalStars(stats) {
      let s = 1;
      if (stats.grazes >= 3) s = 2;
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 4) s = 3;
      return s;
    }
  },
  {
    id: 12,
    name: 'Вечное эхо',
    subtitle: 'Клоны не затухают сами — спасает только Очищающий маяк',
    goalText: 'Соберите 11 маяков',
    floorHint: 'Эхо живёт вечно • Планируйте путь до бирюзовой очистки',
    targetBeacons: 11,
    eternalEchoes: true,
    echoCap: 12,
    purgeInterval: 4,
    star2Desc: 'Финишировать с активным щитом',
    star3Desc: 'Без потери щита и 4+ Graze',
    evalStars(stats) {
      let s = 1;
      if (stats.endedWithShield) s = 2;
      if (stats.shieldsBroken === 0 && stats.grazes >= 4) s = 3;
      return s;
    }
  },
  {
    id: 13,
    name: 'Цепная реакция',
    subtitle: 'Дуга комбо — ваша жизнь. Погаснет таймер — петля прервётся',
    goalText: 'Соберите 12 маяков, не дав погаснуть комбо-таймеру',
    floorHint: 'Таймер комбо = жизнь • Каждый Graze даёт +1.2 сек запаса',
    targetBeacons: 12,
    chainReaction: true,
    twinBeacons: true,
    purgeInterval: 5,
    star2Desc: 'Удержать комбо x5',
    star3Desc: 'Выполнить 3+ Graze и без потери щита',
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 5) s = 2;
      if (stats.grazes >= 3 && stats.shieldsBroken === 0) s = 3;
      return s;
    }
  },
  {
    id: 14,
    name: 'Восьмёрка',
    subtitle: 'Две симметричные 3D-колонны и ускоренные отражения',
    goalText: 'Соберите 12 маяков',
    floorHint: 'Плетите траекторию восьмёркой между двумя колоннами',
    targetBeacons: 12,
    playerStart: { x: 0.5, y: 0.5 },
    pillars: [
      { x: 0.5, y: 0.29, rRatio: 0.105 },
      { x: 0.5, y: 0.71, rRatio: 0.105 }
    ],
    fastStart: 3,
    fastInterval: 3,
    purgeInterval: 5,
    star2Desc: 'Выполнить 3+ Graze',
    star3Desc: 'Выполнить 4+ Graze без потери щита',
    evalStars(stats) {
      let s = 1;
      if (stats.grazes >= 3) s = 2;
      if (stats.grazes >= 4 && stats.shieldsBroken === 0) s = 3;
      return s;
    }
  },
  {
    id: 15,
    name: 'Абсолютная петля',
    subtitle: 'Финал в 3 фазы: Часовые → Парный резонанс → Сжатие и орбиты',
    goalText: 'Соберите 15 маяков через 3 смены фаз',
    floorHint: 'Фаза I: Часовые • Фаза II: Пары • Фаза III: Сжатие + Орбиты',
    targetBeacons: 15,
    bossPhases: true,
    purgeInterval: 5,
    sentries: [
      { x1: 0.18, y1: 0.32, x2: 0.82, y2: 0.32, speed: 124, phase: 0 },
      { x1: 0.82, y1: 0.68, x2: 0.18, y2: 0.68, speed: 124, phase: 0 }
    ],
    star2Desc: 'Достичь комбо x4 и 4+ Graze',
    star3Desc: 'Пройти без потери щита и достичь комбо x5',
    evalStars(stats) {
      let s = 1;
      if (stats.maxCombo >= 4 && stats.grazes >= 4) s = 2;
      if (stats.shieldsBroken === 0 && stats.maxCombo >= 5) s = 3;
      return s;
    }
  }
];

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === Number(id)) || LEVELS[0];
}
