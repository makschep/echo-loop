const DICTS = {
  ru: {
    appTitle: 'Эхо-петля 2.5D — Трилогия',
    heroTitle: 'ЭХО-ПЕТЛЯ',
    heroSubtitle: 'Собирайте парящие маяки. Каждый пройденный путь становится вашим отражением.',
    statLevels: 'ГЛАВЫ',
    statRecord: 'РЕКОРД',
    statDaily: 'ВЫЗОВ ДНЯ',

    menuCampaignTitle: 'Кампания • Трилогия',
    menuCampaignSub: '30 глав • 3 атмосферных 2.5D-этапа',
    menuEndlessTitle: 'На рекорд',
    menuEndlessSub: 'Бесконечная петля',
    menuStartArrow: 'СТАРТ →',
    menuBestBadge: 'ЛУЧШИЙ {score}',
    menuDailyTitle: 'Вызов дня',
    menuDailySub: 'Единая арена для всех игроков',
    menuStreakBadge: 'СЕРИЯ {n}Д • {date}',
    menuSkinsTitle: 'Материалы сферы',

    hintsShortOn: 'ПОДСК.',
    hintsShortOff: 'БЕЗ ПОДСК.',
    toastCam25D: 'Перспектива 2.5D включена',
    toastCam2D: 'Плоский вид 2D включён',

    duelIncomingBadge: 'ВХОДЯЩИЙ ВЫЗОВ',
    duelAcceptBtn: 'Принять вызов',
    duelInviteClassic: 'На рекорд • Цель: побить {score}',
    duelInviteDaily: 'Вызов дня ({date}) • Цель: побить {score}',

    onboardingTitle: 'ПЕРЕД СТАРТОМ',
    onboardingDesc: 'Хотите за 20 секунд освоить управление на 2.5D-столе, замедление времени и уклонение от эха — или начать сразу?',
    onboardingStartBtn: 'Быстрый ввод (20 сек)',
    onboardingSkipBtn: 'Сразу в игру',

    levelsModalTitle: 'КАМПАНИЯ • 30 ГЛАВ',
    stage1Tab: 'I. Монолит',
    stage2Tab: 'II. Кузня',
    stage3Tab: 'III. Горизонт',
    stage1FullName: 'ЭТАП I • ГРАФИТОВЫЙ МОНОЛИТ',
    stage2FullName: 'ЭТАП II • МЕДНАЯ КУЗНЯ',
    stage3FullName: 'ЭТАП III • КОБАЛЬТОВЫЙ ГОРИЗОНТ',
    levelsStarsSummary: 'Собрано звёзд: {cur} / {max} ★',
    levelNumOf: 'УРОВЕНЬ {id} ИЗ {max}',
    levelLockedTile: 'ЗАКРЫТ',
    levelLaunchBtn: 'Запустить уровень',
    levelReplayBtn: 'Переиграть уровень',
    levelLockedBtn: 'Сначала пройдите уровень {prev}',

    guideModalTitle: 'МЕХАНИКИ ИГРЫ',
    guideModalSub: 'Интерактивная памятка всех 3 этапов',
    guideReplayBtn: 'Пройти интерактивную тренировку (20 сек)',

    skinsModalTitle: 'МАТЕРИАЛЫ СФЕРЫ',
    skinSelected: 'ВЫБРАН',
    skinAvailable: 'ДОСТУПЕН',
    skinOpen: 'Открыт',
    skinStageProgress: '{cur}/{max} ур.',

    pauseTitle: 'ПАУЗА',
    pauseNoteDefault: 'Траектории зафиксированы. Готовы продолжить цикл?',
    pauseNoteLevel: 'Уровень {id} «{name}»: {goal}.',
    pauseResumeBtn: 'Продолжить',
    pauseRestartBtn: 'Начать заново',
    pauseExitMenuBtn: 'В главное меню',
    pauseExitLevelsBtn: 'К выбору уровней',

    hudModeEndless: 'НА РЕКОРД',
    hudModeDaily: 'ВЫЗОВ ДНЯ • {date}',
    hudModeTutorial: 'БЫСТРЫЙ ВВОД',
    hudModeLevel: 'УР. {id} • {name}',
    hudSkipTutorial: 'В игру →',
    hudEchoes: 'ЭХО',
    hudShieldReady: 'ЩИТ',
    hudBeaconsGoal: 'МАЯКИ {cur}/{max}{extra}',
    hudExtraShield: ' • ЩИТ 0/1',
    hudExtraNeedle: ' • УШКО 0/1',
    hudDuelGoal: 'ЦЕЛЬ: ПОБИТЬ {score}',
    hudDuelBeaten: 'ЦЕЛЬ ПОБИТА!',
    touchHintDefault: 'Водите пальцем • Отпустите для замедления',

    calloutDuelBeaten: 'ЦЕЛЬ ПОБИТА!',
    calloutShieldReady: 'ЭХО-ЩИТ ЗАРЯЖЕН',
    calloutNeedleEye: '+5 ИГОЛЬНОЕ УШКО',
    calloutShieldBreak: 'ЩИТ ПОГЛОТИЛ УДАР',
    calloutForgePhase2: 'ФАЗА II • СЖАТИЕ КУЗНИ',
    calloutPhase2: 'ФАЗА II • ГРАВИТАЦИЯ И ЛУЧ',
    calloutPhase3: 'ФАЗА III • СЖАТИЕ И ОРБИТЫ',

    tutStep1Title: 'ШАГ 1/3 • ДВИЖЕНИЕ В 2.5D',
    tutStep1Sub: 'Проведите пальцем (или WASD) в любом месте экрана',
    tutStep2Title: 'ШАГ 2/3 • ПЕРЕХВАТ ВРЕМЕНИ',
    tutStep2Sub: 'Отпустите палец (или зажмите Пробел), чтобы замедлить эхо до 25%',
    tutStep3Title: 'ШАГ 3/3 • ПЕТЛЯ И ПАРЯЩИЕ МАЯКИ',
    tutStep3Sub: 'Соберите 2 маяка, ориентируясь по кольцам на полу',
    toastTutorialDone: 'Отлично! Вы готовы к 2.5D-петле',

    tacticalTipTitle: 'ТАКТИЧЕСКИЙ СОВЕТ',
    tacticalTipSub: 'Отпустите палец от экрана в опасный момент для замедления 25%',
    levelFloorHeader: 'УРОВЕНЬ {id} • {name}',

    goTitleLoopClosed: 'ПЕТЛЯ ЗАМКНУЛАСЬ',
    goTitleDuelWon: 'ВЫЗОВ ПОБИТ!',
    goTitleChapterWon: 'ГЛАВА ПРОЙДЕНА!',
    goTitleStageWon: 'ЭТАП ЗАВЕРШЁН!',
    goTitleCampaignWon: 'ТРИЛОГИЯ ПРОЙДЕНА!',
    goTitleAttemptFailed: 'ПОПЫТКА ПРЕРВАНА',
    goNewRecord: 'НОВЫЙ РЕКОРД',
    goMetricBeacons: 'МАЯКИ',
    goMetricGrazes: 'GRAZE',
    goMetricBest: 'ЛУЧШИЙ',
    goMetricStars: 'ЗВЁЗДЫ',
    goSkinUnlocked: 'Открыт новый материал: {names}',
    goNextLevelBtn: 'Следующий уровень →',
    goRestartBtn: 'Заново',
    goImproveStarsBtn: 'Улучшить звёзды',
    goPlayAgainBtn: 'Сыграть снова',
    goChallengeBtn: 'Бросить вызов другу',
    goReplyChallengeBtn: 'Отправить ответку',
    goShareMapBtn: 'Поделиться картой',
    goLevelsBtn: 'Уровни',
    goMenuBtn: 'Меню',

    motNextStar: 'На {star}★: {desc}',
    motNextLevel: 'Далее — Уровень {id}: «{name}»',
    motPerfectFinal: 'Идеальное мастерство 3★ в финале Абсолютной петли!',
    motChainBroken: 'Комбо-цепь прервалась — не давайте таймеру погаснуть',
    motBeamHit: 'Контакт с активным импульсным лучом — следите за пунктиром',
    motNeedShield: 'Не хватило заряда Эхо-щита (нужно 3 Graze)',
    motNeedNeedle: 'Для победы нужно выполнить 1 «Игольное ушко»',
    motBeaconsLeft: 'До завершения главы осталось собрать {rem} маяк.',
    motDuelShort: 'До победы в вызове не хватило {diff} очк.',
    motRecordShort: 'До нового рекорда не хватило {gap} очк.',
    motSkinTitanium: 'До материала «Шлифованный титан» — рекорд 10 (ещё {rem} очк.)',
    motSkinCobalt: 'Ещё {rem} Graze до материала «Анодированный кобальт»',
    motSkinLacquerDaily: 'Ещё {rem} очк. в «Вызове дня» до материала «Красный лак»',
    motSkinObsidian: 'До материала «Обсидиан» — рекорд 25 (ещё {rem} очк.)',
    motSkinQuartz: 'Этап I: пройдено {done}/10 глав до «Кварцевого монолита»',
    motSkinBronze: 'Этап II: пройдено {done}/20 глав до «Литой бронзы»',
    motSkinHorizon: 'Трилогия: пройдено {done}/30 глав до «Хромового горизонта»',
    motNextMilestone: 'Следующий ориентир: {target} очк.',

    posterTitle: 'ЭХО-ПЕТЛЯ // V5.0',
    posterEndless: 'НА РЕКОРД • {date}',
    posterDaily: 'ВЫЗОВ ДНЯ • {date}',
    posterLevel: 'УРОВЕНЬ {id}: {name}{stars}',
    posterStats: 'МАЯКИ {beacons}  •  GRAZE {grazes}',

    shareDuelModeDaily: 'в Вызове дня ({date})',
    shareDuelModeEndless: 'в Эхо-петле 2.5D',
    shareDuelReplyText: 'Твой счёт побит! Мой результат {mode}: {score}. Попробуй обойти:',
    shareDuelInviteText: 'Мой счёт {mode}: {score}. Сможешь побить на той же арене?',
    shareDuelTitle: 'Эхо-петля — Вызов',
    shareMapTitle: 'Эхо-петля 2.5D — Карта эха',
    shareMapModeEndless: 'На рекорд',
    shareMapModeDaily: 'Вызов дня ({date})',
    shareMapModeLevel: 'Уровень {id} «{name}» {stars}',
    shareMapBody: 'Эхо-петля 2.5D — {mode}\nСчёт: {score} | Маяки: {beacons} | Graze: {grazes}\nИграть: {url}',
    toastChallengeCopied: 'Ссылка-вызов скопирована',
    toastCopyPrompt: 'Скопируйте ссылку: {url}',
    toastMapSavedCopied: 'Карта сохранена, ссылка скопирована',
    toastMapSaved: 'Карта эха сохранена в PNG',

    skins: {
      ceramic: { name: 'Матовая керамика', cond: 'Базовый материал' },
      titanium: { name: 'Шлифованный титан', cond: 'Наберите рекорд 10 в любом режиме' },
      obsidian: { name: 'Обсидиан', cond: 'Наберите рекорд 25 в любом режиме' },
      cobalt: { name: 'Анодированный кобальт', cond: 'Выполните 15 опасных сближений (Graze)' },
      lacquer: { name: 'Красный лак', cond: 'Завершите «Вызов дня» со счётом 15+' },
      quartz: { name: 'Кварцевый монолит', cond: 'Пройдите Этап I кампании (уровни 1–10)' },
      bronze: { name: 'Литая бронза', cond: 'Пройдите Этап II кампании (уровни 1–20)' },
      horizon: { name: 'Хромовый горизонт', cond: 'Завершите всю Трилогию (все 30 уровней)' }
    },

    guide: {
      echo: {
        title: '2.5D Арена, Эхо и Призрак цели',
        desc: 'Каждый путь порождает объёмного клона на 4 цикла. Маяки парят над полом с лучом-проекцией, а пунктир показывает следующую цель.'
      },
      focus: {
        title: 'Тактический перехват',
        desc: 'Отпустите палец (или зажмите Пробел) — время замедлится до 25% на 1.1 сек, а сфера приподнимется над столом для точного манёвра.'
      },
      graze: {
        title: 'Graze и Эхо-щит',
        desc: 'Проскользните вплотную к клону для бонуса +1 и продления комбо. Каждые 3 Graze заряжают Эхо-щит, поглощающий удар.'
      },
      purge: {
        title: 'Очищающий маяк',
        desc: 'Бирюзовый парящий маяк освещает арену и при сборе стирает 2 самых старых ваших отражения.'
      },
      fast: {
        title: 'Ускоренное эхо и Монолиты',
        desc: 'Янтарные клоны двигаются на 25% быстрее. В главах кампании встречаются 3D-колонны, парные маяки и сжимающиеся борта.'
      },
      needle: {
        title: 'Игольное ушко',
        desc: 'Проскок между двумя клонами одновременно даёт +5 очков и мгновенно полностью заряжает Эхо-щит.'
      },
      forge: {
        title: 'Этап II: 3D-Бамперы и Потоки',
        desc: 'Упругие бронзовые бамперы безопасно отбрасывают сферу от зажима, а ветровые дорожки на полу ускоряют скольжение по потоку.'
      },
      gravity: {
        title: 'Этап III: Гравитация и Порталы',
        desc: 'Вогнутые колодцы изгибают маршрут для гравитационной пращи. Парные 3D-порталы мгновенно переносят сферу, разрывая линию записи.'
      },
      beams: {
        title: 'Этап III: Импульсные лучи',
        desc: 'Энергетический луч между двумя пилонами сначала мигает пунктиром 1.0 сек, затем активируется на 1.4 сек. Пересекайте в фазе паузы.'
      }
    },

    levels: {
      1: {
        name: 'Первый след',
        subtitle: 'Основы движения и предпросмотр цели в 2.5D',
        goalText: 'Соберите 5 парящих маяков',
        floorHint: 'Водите пальцем в любом месте • Пунктир на полу — будущая цель',
        star2Desc: 'Достичь комбо x2',
        star3Desc: 'Достичь комбо x3'
      },
      2: {
        name: 'Перехват',
        subtitle: 'Управление временем при отрыве пальца',
        goalText: 'Соберите 6 маяков',
        floorHint: 'Отпустите палец от экрана, чтобы замедлить время до 25%',
        star2Desc: 'Использовать замедление времени',
        star3Desc: 'Использовать фокус и достичь комбо x3'
      },
      3: {
        name: 'На грани',
        subtitle: 'Опасное сближение (Graze) и зарядка Эхо-щита',
        goalText: 'Соберите 6 маяков и зарядите 1 Эхо-щит (3 Graze)',
        floorHint: 'Проскользните рядом с центральным эхом 3 раза для зарядки щита',
        star2Desc: 'Финишировать с активным щитом',
        star3Desc: 'Выполнить 4+ опасных сближения (Graze)'
      },
      4: {
        name: 'Сброс цикла',
        subtitle: 'Комбо-дуга и бирюзовый Очищающий маяк',
        goalText: 'Соберите 8 маяков',
        floorHint: 'Каждый 4-й маяк (бирюзовый) стирает 2 старых эха',
        star2Desc: 'Достичь комбо x3',
        star3Desc: 'Достичь комбо x4'
      },
      5: {
        name: 'Маятник',
        subtitle: 'Два вечных часовых делят 3D-стол на 3 коридора',
        goalText: 'Соберите 8 маяков',
        floorHint: 'Отпускайте палец перед пересечением линии часовых',
        star2Desc: 'Выполнить 2+ Graze',
        star3Desc: 'Без потери щита и комбо x3+'
      },
      6: {
        name: 'Янтарный импульс',
        subtitle: 'Каждый 2-й ваш клон — Ускоренный (1.25x)',
        goalText: 'Соберите 9 маяков',
        floorHint: 'Чертите короткие маршруты у 3D-бортов для янтарных клонов',
        star2Desc: 'Достичь комбо x3',
        star3Desc: 'Без потери щита и 3+ Graze'
      },
      7: {
        name: 'Орбита',
        subtitle: 'Все маяки на арене плавно скользят по орбитам',
        goalText: 'Соберите 9 дрейфующих маяков',
        floorHint: 'Ориентируйтесь по проекции кольца маяка на полу арены',
        star2Desc: 'Достичь комбо x3',
        star3Desc: 'Без потери щита и комбо x4+'
      },
      8: {
        name: 'Игольное ушко',
        subtitle: 'Синхронные ворота из двух часовых в центре',
        goalText: 'Соберите 8 маяков и выполните 1 «Игольное ушко»',
        floorHint: 'Проскочите точно в зазор между двумя центральными сферами',
        star2Desc: 'Финишировать с активным щитом',
        star3Desc: 'Выполнить 2+ «Игольных ушка» или 5+ Graze'
      },
      9: {
        name: 'Монолит',
        subtitle: 'Объёмная 3D-колонна в центре меняет геометрию путей',
        goalText: 'Соберите 10 маяков',
        floorHint: 'Закручивайте траектории по кольцу вокруг 3D-монолита',
        star2Desc: 'Достичь комбо x3',
        star3Desc: 'Без потери щита и 3+ Graze'
      },
      10: {
        name: 'Резонанс монолита',
        subtitle: 'Финал Этапа I: парные маяки, 3D-колонна и верхний часовой',
        goalText: 'Соберите 11 маяков, выбирая безопасный из пары',
        floorHint: 'Берите тот маяк из двух, который не запрёт вас за монолитом',
        star2Desc: 'Достичь комбо x4',
        star3Desc: 'Достичь комбо x5 без потери щита'
      },
      11: {
        name: 'Отскок',
        subtitle: 'Медная кузня: упругие 3D-бамперы для резкого смещения',
        goalText: 'Соберите 8 маяков',
        floorHint: 'Коснитесь бронзового бампера для безопасного упругого рывка',
        star2Desc: 'Использовать отскок от бампера',
        star3Desc: '2+ отскока и достичь комбо x3'
      },
      12: {
        name: 'Встречный поток',
        subtitle: 'Два ветровых коридора ускоряют скольжение вдоль бортов',
        goalText: 'Соберите 9 маяков',
        floorHint: 'Используйте попутные дорожки на полу для быстрых переходов',
        star2Desc: 'Достичь комбо x3',
        star3Desc: 'Достичь комбо x4 без потери щита'
      },
      13: {
        name: 'Дыхание рамки',
        subtitle: 'Силовые 3D-борта сжимаются и расширяются при очистке',
        goalText: 'Соберите 10 маяков',
        floorHint: 'Бирюзовый маяк раздвигает силовые борта до полного размера',
        star2Desc: 'Выполнить 3+ Graze',
        star3Desc: 'Без потери щита и комбо x4+'
      },
      14: {
        name: 'Сдвиг плит',
        subtitle: 'Скользящий 3D-монолит движется по центральной рельсе',
        goalText: 'Соберите 10 маяков',
        floorHint: 'Обходите движущуюся колонну со стороны свободного хода',
        star2Desc: 'Достичь комбо x3',
        star3Desc: 'Без потери щита и 3+ Graze'
      },
      15: {
        name: 'Пинбол-петля',
        subtitle: 'Треугольник из 3 упругих бамперов и янтарные клоны',
        goalText: 'Соберите 10 маяков',
        floorHint: 'Отталкивайтесь от бамперов, чтобы уходить от быстрых эхо',
        star2Desc: 'Сделать 2+ отскока от бамперов',
        star3Desc: 'Достичь комбо x4 без потери щита'
      },
      16: {
        name: 'Вечное эхо',
        subtitle: 'Клоны не затухают сами — помогает поток и очистка',
        goalText: 'Соберите 11 маяков',
        floorHint: 'Эхо живёт вечно • Планируйте путь до бирюзовой очистки',
        star2Desc: 'Финишировать с активным щитом',
        star3Desc: 'Без потери щита и 4+ Graze'
      },
      17: {
        name: 'Восьмёрка кузни',
        subtitle: 'Две 3D-колонны, боковые бамперы и ускоренные клоны',
        goalText: 'Соберите 11 маяков',
        floorHint: 'Плетите траекторию восьмёркой между двумя колоннами',
        star2Desc: 'Выполнить 3+ Graze',
        star3Desc: 'Выполнить 4+ Graze без потери щита'
      },
      18: {
        name: 'Цепная реакция',
        subtitle: 'Таймер комбо = жизнь. Потоки и парные маяки держат темп',
        goalText: 'Соберите 12 маяков, не дав погаснуть комбо-дуге',
        floorHint: 'Дуга комбо = жизнь • Потоки ускоряют, Graze даёт +1.2 сек',
        star2Desc: 'Удержать комбо x5',
        star3Desc: 'Выполнить 3+ Graze без потери щита'
      },
      19: {
        name: 'Пресс',
        subtitle: 'Два скользящих 3D-монолита в противофазе и орбиты',
        goalText: 'Соберите 12 дрейфующих маяков',
        floorHint: 'Ныряйте в расходящийся коридор между двумя колоннами',
        star2Desc: 'Достичь комбо x4',
        star3Desc: 'Без потери щита и 4+ Graze'
      },
      20: {
        name: 'Сердце кузни',
        subtitle: 'Босс Этапа II в 2 фазы: Подвижный пресс → Сжатие и пары',
        goalText: 'Соберите 14 маяков через 2 фазы кузни',
        floorHint: 'Фаза I: Бамперы + Колонна • Фаза II: Сжатие бортов + Пары',
        star2Desc: 'Достичь комбо x4 и 3+ Graze',
        star3Desc: 'Без потери щита и достичь комбо x5'
      },
      21: {
        name: 'Точка притяжения',
        subtitle: 'Кобальтовый горизонт: гравитационный колодец в центре',
        goalText: 'Соберите 9 маяков',
        floorHint: 'Используйте тягу воронки для плавной гравитационной пращи',
        star2Desc: 'Достичь комбо x3',
        star3Desc: 'Достичь комбо x4 без потери щита'
      },
      22: {
        name: 'Фазовый переход',
        subtitle: 'Пара связанных 3D-порталов разрывает запись маршрута',
        goalText: 'Соберите 10 маяков',
        floorHint: 'Вход в голубой портал мгновенно переносит в фиолетовый',
        star2Desc: 'Совершить прыжок через портал',
        star3Desc: '2+ телепорта и достичь комбо x4'
      },
      23: {
        name: 'Ритм луча',
        subtitle: 'Импульсный луч между пилонами с честным предупреждением',
        goalText: 'Соберите 10 маяков',
        floorHint: 'Пунктир мигает 1 сек перед включением опасного луча',
        star2Desc: 'Достичь комбо x3',
        star3Desc: 'Без потери щита и комбо x4+'
      },
      24: {
        name: 'Двойная орбита',
        subtitle: 'Два гравитационных колодца и дрейфующие маяки',
        goalText: 'Соберите 11 маяков',
        floorHint: 'Огибайте воронки по внешнему радиусу для сохранения скорости',
        star2Desc: 'Достичь комбо x4',
        star3Desc: 'Без потери щита и 3+ Graze'
      },
      25: {
        name: 'Квантовый срез',
        subtitle: 'Синхронные ворота часовых и обходная пара порталов',
        goalText: 'Соберите 10 маяков и выполните 1 «Игольное ушко»',
        floorHint: 'Проскочите между часовыми и уходите через портал',
        star2Desc: 'Использовать портал и финишировать со щитом',
        star3Desc: '2+ «Игольных ушка» или 5+ Graze'
      },
      26: {
        name: 'Сетка импульсов',
        subtitle: 'Перекрёстные импульсные лучи работают строго в противофазе',
        goalText: 'Соберите 11 маяков',
        floorHint: 'Когда горизонтальный луч гаснет — предупреждает вертикальный',
        star2Desc: 'Достичь комбо x4',
        star3Desc: 'Без потери щита и 3+ Graze'
      },
      27: {
        name: 'Вихрь и кузня',
        subtitle: 'Синтез этапов: центральная гравитация и боковые бамперы',
        goalText: 'Соберите 12 маяков',
        floorHint: 'Бамперы мгновенно выталкивают сферу из тяги колодца',
        star2Desc: 'Отскок от бампера и комбо x4',
        star3Desc: 'Без потери щита и 4+ Graze'
      },
      28: {
        name: 'Горизонт событий',
        subtitle: 'Вечное эхо и пара порталов — чистые прыжки сквозь поле',
        goalText: 'Соберите 12 маяков',
        floorHint: 'Порталы позволяют перепрыгнуть плотную сеть вечных клонов',
        star2Desc: 'Совершить 2+ прыжка через портал',
        star3Desc: 'Без потери щита и 4+ Graze'
      },
      29: {
        name: 'Ускорение времени',
        subtitle: 'Цепная реакция, скользящий монолит и гравитационная линза',
        goalText: 'Соберите 13 маяков на непрерывном таймере комбо',
        floorHint: 'Парные маяки и тяга воронки помогают не уронить дугу комбо',
        star2Desc: 'Удержать комбо x5',
        star3Desc: 'Без потери щита и 4+ Graze'
      },
      30: {
        name: 'Абсолютная петля',
        subtitle: 'Гранд-финал Трилогии: Порталы → Гравитация и луч → Сжатие',
        goalText: 'Соберите 15 маяков через 3 финальные фазы',
        floorHint: 'Фаза I: Порталы • Фаза II: Колодец + Луч • Фаза III: Сжатие',
        star2Desc: 'Достичь комбо x4 и 4+ Graze',
        star3Desc: 'Пройти без потери щита и достичь комбо x5'
      }
    }
  },

  en: {
    appTitle: 'Echo Loop 2.5D — Trilogy',
    heroTitle: 'ECHO LOOP',
    heroSubtitle: 'Collect floating beacons. Every path you trace becomes your reflection.',
    statLevels: 'CHAPTERS',
    statRecord: 'BEST',
    statDaily: 'DAILY',

    menuCampaignTitle: 'Campaign • Trilogy',
    menuCampaignSub: '30 chapters • 3 atmospheric 2.5D stages',
    menuEndlessTitle: 'Endless Score',
    menuEndlessSub: 'Infinite echo loop',
    menuStartArrow: 'PLAY →',
    menuBestBadge: 'BEST {score}',
    menuDailyTitle: 'Daily Challenge',
    menuDailySub: 'Same deterministic arena for everyone',
    menuStreakBadge: '{n}D STREAK • {date}',
    menuSkinsTitle: 'Sphere Materials',

    hintsShortOn: 'HINTS',
    hintsShortOff: 'NO HINTS',
    toastCam25D: '2.5D perspective enabled',
    toastCam2D: 'Flat 2D view enabled',

    duelIncomingBadge: 'INCOMING CHALLENGE',
    duelAcceptBtn: 'Accept Challenge',
    duelInviteClassic: 'Endless • Goal: beat {score}',
    duelInviteDaily: 'Daily ({date}) • Goal: beat {score}',

    onboardingTitle: 'BEFORE YOU START',
    onboardingDesc: 'Take a 20-second interactive intro to feel 2.5D controls, time slow-mo, and echo dodging — or jump straight in?',
    onboardingStartBtn: 'Quick Intro (20s)',
    onboardingSkipBtn: 'Play Immediately',

    levelsModalTitle: 'CAMPAIGN • 30 CHAPTERS',
    stage1Tab: 'I. Monolith',
    stage2Tab: 'II. Forge',
    stage3Tab: 'III. Horizon',
    stage1FullName: 'STAGE I • GRAPHITE MONOLITH',
    stage2FullName: 'STAGE II • COPPER FORGE',
    stage3FullName: 'STAGE III • COBALT HORIZON',
    levelsStarsSummary: 'Stars earned: {cur} / {max} ★',
    levelNumOf: 'LEVEL {id} OF {max}',
    levelLockedTile: 'LOCKED',
    levelLaunchBtn: 'Start Level',
    levelReplayBtn: 'Replay Level',
    levelLockedBtn: 'Complete Level {prev} first',

    guideModalTitle: 'GAME MECHANICS',
    guideModalSub: 'Interactive reference across all 3 stages',
    guideReplayBtn: 'Replay Interactive Intro (20s)',

    skinsModalTitle: 'SPHERE MATERIALS',
    skinSelected: 'EQUIPPED',
    skinAvailable: 'UNLOCKED',
    skinOpen: 'Unlocked',
    skinStageProgress: '{cur}/{max} lvls',

    pauseTitle: 'PAUSED',
    pauseNoteDefault: 'Trajectories locked. Ready to resume the cycle?',
    pauseNoteLevel: 'Level {id} "{name}": {goal}.',
    pauseResumeBtn: 'Resume',
    pauseRestartBtn: 'Restart',
    pauseExitMenuBtn: 'Main Menu',
    pauseExitLevelsBtn: 'Back to Levels',

    hudModeEndless: 'ENDLESS',
    hudModeDaily: 'DAILY • {date}',
    hudModeTutorial: 'QUICK INTRO',
    hudModeLevel: 'LVL {id} • {name}',
    hudSkipTutorial: 'Play →',
    hudEchoes: 'ECHO',
    hudShieldReady: 'SHIELD',
    hudBeaconsGoal: 'BEACONS {cur}/{max}{extra}',
    hudExtraShield: ' • SHIELD 0/1',
    hudExtraNeedle: ' • NEEDLE 0/1',
    hudDuelGoal: 'GOAL: BEAT {score}',
    hudDuelBeaten: 'GOAL BEATEN!',
    touchHintDefault: 'Drag anywhere • Lift finger for slow-mo',

    calloutDuelBeaten: 'GOAL BEATEN!',
    calloutShieldReady: 'ECHO SHIELD READY',
    calloutNeedleEye: '+5 NEEDLE EYE',
    calloutShieldBreak: 'SHIELD ABSORBED HIT',
    calloutForgePhase2: 'PHASE II • FORGE COMPRESSION',
    calloutPhase2: 'PHASE II • GRAVITY & PULSE BEAM',
    calloutPhase3: 'PHASE III • COMPRESSION & ORBITS',

    tutStep1Title: 'STEP 1/3 • 2.5D MOVEMENT',
    tutStep1Sub: 'Drag anywhere on screen (or use WASD / Arrows)',
    tutStep2Title: 'STEP 2/3 • TACTICAL SLOW-MO',
    tutStep2Sub: 'Lift finger (or hold Space) to slow echoes down to 25%',
    tutStep3Title: 'STEP 3/3 • LOOP & FLOATING BEACONS',
    tutStep3Sub: 'Collect 2 beacons using floor target rings',
    toastTutorialDone: 'Great! Ready for the 2.5D loop',

    tacticalTipTitle: 'TACTICAL TIP',
    tacticalTipSub: 'Lift your finger in tight spots to trigger 25% time slow-mo',
    levelFloorHeader: 'LEVEL {id} • {name}',

    goTitleLoopClosed: 'LOOP CLOSED',
    goTitleDuelWon: 'CHALLENGE BEATEN!',
    goTitleChapterWon: 'CHAPTER COMPLETE!',
    goTitleStageWon: 'STAGE COMPLETE!',
    goTitleCampaignWon: 'TRILOGY COMPLETE!',
    goTitleAttemptFailed: 'CYCLE INTERRUPTED',
    goNewRecord: 'NEW BEST',
    goMetricBeacons: 'BEACONS',
    goMetricGrazes: 'GRAZE',
    goMetricBest: 'BEST',
    goMetricStars: 'STARS',
    goSkinUnlocked: 'New material unlocked: {names}',
    goNextLevelBtn: 'Next Level →',
    goRestartBtn: 'Retry',
    goImproveStarsBtn: 'Improve Stars',
    goPlayAgainBtn: 'Play Again',
    goChallengeBtn: 'Challenge a Friend',
    goReplyChallengeBtn: 'Send Counter-Challenge',
    goShareMapBtn: 'Share Echo Map',
    goLevelsBtn: 'Levels',
    goMenuBtn: 'Menu',

    motNextStar: 'For {star}★: {desc}',
    motNextLevel: 'Up next — Level {id}: "{name}"',
    motPerfectFinal: 'Flawless 3★ mastery in the Absolute Loop finale!',
    motChainBroken: 'Combo chain expired — keep the arc timer alive',
    motBeamHit: 'Hit an active pulse beam — watch for the 1s warning dashes',
    motNeedShield: 'Echo Shield was not charged (need 3 Grazes)',
    motNeedNeedle: 'Perform 1 "Needle Eye" to complete this chapter',
    motBeaconsLeft: '{rem} more beacon(s) needed to clear the chapter.',
    motDuelShort: '{diff} pt(s) short of beating the challenge.',
    motRecordShort: 'Only {gap} pt(s) away from a new personal best.',
    motSkinTitanium: 'Reach score 10 to unlock "Brushed Titanium" ({rem} left)',
    motSkinCobalt: '{rem} more Graze(s) to unlock "Anodized Cobalt"',
    motSkinLacquerDaily: '{rem} more pt(s) in Daily Challenge for "Red Lacquer"',
    motSkinObsidian: 'Reach score 25 to unlock "Obsidian" ({rem} left)',
    motSkinQuartz: 'Stage I: {done}/10 chapters cleared for "Quartz Monolith"',
    motSkinBronze: 'Stage II: {done}/20 chapters cleared for "Cast Bronze"',
    motSkinHorizon: 'Trilogy: {done}/30 chapters cleared for "Chrome Horizon"',
    motNextMilestone: 'Next target milestone: {target} pts.',

    posterTitle: 'ECHO LOOP // V5.0',
    posterEndless: 'ENDLESS • {date}',
    posterDaily: 'DAILY CHALLENGE • {date}',
    posterLevel: 'LEVEL {id}: {name}{stars}',
    posterStats: 'BEACONS {beacons}  •  GRAZE {grazes}',

    shareDuelModeDaily: 'in Daily Challenge ({date})',
    shareDuelModeEndless: 'in Echo Loop 2.5D',
    shareDuelReplyText: 'Beat your score! My result {mode}: {score}. Your turn:',
    shareDuelInviteText: 'My score {mode}: {score}. Can you beat it on the same arena?',
    shareDuelTitle: 'Echo Loop — Challenge',
    shareMapTitle: 'Echo Loop 2.5D — Echo Map',
    shareMapModeEndless: 'Endless',
    shareMapModeDaily: 'Daily Challenge ({date})',
    shareMapModeLevel: 'Level {id} "{name}" {stars}',
    shareMapBody: 'Echo Loop 2.5D — {mode}\nScore: {score} | Beacons: {beacons} | Graze: {grazes}\nPlay: {url}',
    toastChallengeCopied: 'Challenge link copied',
    toastCopyPrompt: 'Copy link: {url}',
    toastMapSavedCopied: 'Echo Map saved & link copied',
    toastMapSaved: 'Echo Map saved as PNG',

    skins: {
      ceramic: { name: 'Matte Ceramic', cond: 'Default sphere material' },
      titanium: { name: 'Brushed Titanium', cond: 'Reach score 10 in any mode' },
      obsidian: { name: 'Obsidian', cond: 'Reach score 25 in any mode' },
      cobalt: { name: 'Anodized Cobalt', cond: 'Perform 15 close grazes in total' },
      lacquer: { name: 'Red Lacquer', cond: 'Finish Daily Challenge with score 15+' },
      quartz: { name: 'Quartz Monolith', cond: 'Complete Stage I of Campaign (Levels 1–10)' },
      bronze: { name: 'Cast Bronze', cond: 'Complete Stage II of Campaign (Levels 1–20)' },
      horizon: { name: 'Chrome Horizon', cond: 'Complete the entire Trilogy (all 30 Levels)' }
    },

    guide: {
      echo: {
        title: '2.5D Arena, Echo & Target Ghost',
        desc: 'Every path spawns a 3D clone for 4 cycles. Beacons hover with a floor projection ring, while a dashed marker previews the next spawn.'
      },
      focus: {
        title: 'Tactical Slow-Mo',
        desc: 'Lift your finger (or hold Space) to slow time to 25% for 1.1s while elevating your sphere for precise re-gripping.'
      },
      graze: {
        title: 'Graze & Echo Shield',
        desc: 'Skim close to an active clone for +1 pt and +1s combo time. Every 3 Grazes charge an Echo Shield that absorbs one impact.'
      },
      purge: {
        title: 'Purge Beacon',
        desc: 'Cyan floating beacons illuminate the board and erase your 2 oldest reflections on pickup.'
      },
      fast: {
        title: 'Amber Echo & Monoliths',
        desc: 'Amber clones move 25% faster. Campaign chapters introduce extruded 3D monoliths, twin beacons, and compressing rails.'
      },
      needle: {
        title: 'Needle Eye',
        desc: 'Slipping through the gap between two clones at once grants +5 pts and immediately charges your Echo Shield.'
      },
      forge: {
        title: 'Stage II: 3D Bumpers & Streams',
        desc: 'Elastic bronze bumpers safely rebound your sphere out of tight corners, while floor wind streams boost your glide speed.'
      },
      gravity: {
        title: 'Stage III: Gravity Wells & Portals',
        desc: 'Sunken wells curve your path for slingshot turns. Paired 3D portals warp your sphere across the board and cleanly split path recording.'
      },
      beams: {
        title: 'Stage III: Pulse Beams',
        desc: 'Energy beams between twin pylons blink dashed warnings for 1.0s before firing for 1.4s. Cross safely during the off cycle.'
      }
    },

    levels: {
      1: {
        name: 'First Trace',
        subtitle: '2.5D movement basics and next-target preview',
        goalText: 'Collect 5 floating beacons',
        floorHint: 'Drag anywhere • Dashed floor ring previews your next target',
        star2Desc: 'Reach x2 combo',
        star3Desc: 'Reach x3 combo'
      },
      2: {
        name: 'Re-Grip',
        subtitle: 'Time control when lifting your finger',
        goalText: 'Collect 6 beacons',
        floorHint: 'Lift your finger off the screen to slow time down to 25%',
        star2Desc: 'Use tactical slow-mo',
        star3Desc: 'Use slow-mo and reach x3 combo'
      },
      3: {
        name: 'On the Edge',
        subtitle: 'Close Graze bonus and Echo Shield charging',
        goalText: 'Collect 6 beacons and charge 1 Echo Shield (3 Grazes)',
        floorHint: 'Skim close to the central sentry 3 times to charge your shield',
        star2Desc: 'Finish with an active shield',
        star3Desc: 'Perform 4+ close Grazes'
      },
      4: {
        name: 'Cycle Reset',
        subtitle: 'Combo arc timer and cyan Purge Beacons',
        goalText: 'Collect 8 beacons',
        floorHint: 'Every 4th beacon (cyan) erases 2 oldest echoes',
        star2Desc: 'Reach x3 combo',
        star3Desc: 'Reach x4 combo'
      },
      5: {
        name: 'Pendulum',
        subtitle: 'Two eternal sentries split the 3D board into 3 lanes',
        goalText: 'Collect 8 beacons',
        floorHint: 'Lift finger for slow-mo right before crossing sentry lanes',
        star2Desc: 'Perform 2+ Grazes',
        star3Desc: 'No shield breaks and x3+ combo'
      },
      6: {
        name: 'Amber Pulse',
        subtitle: 'Every 2nd clone becomes Accelerated (1.25x)',
        goalText: 'Collect 9 beacons',
        floorHint: 'Trace short paths along 3D rims for amber reflections',
        star2Desc: 'Reach x3 combo',
        star3Desc: 'No shield breaks and 3+ Grazes'
      },
      7: {
        name: 'Orbit',
        subtitle: 'All beacons smoothly glide along circular orbits',
        goalText: 'Collect 9 drifting beacons',
        floorHint: 'Read the projected floor ring beneath each orbiting beacon',
        star2Desc: 'Reach x3 combo',
        star3Desc: 'No shield breaks and x4+ combo'
      },
      8: {
        name: 'Needle Eye',
        subtitle: 'Synchronized central gate formed by two sentries',
        goalText: 'Collect 8 beacons and pull off 1 "Needle Eye"',
        floorHint: 'Slip right between the two central spheres as they converge',
        star2Desc: 'Finish with an active shield',
        star3Desc: 'Perform 2+ "Needle Eyes" or 5+ Grazes'
      },
      9: {
        name: 'Monolith',
        subtitle: 'An extruded 3D cylinder reshapes arena routing',
        goalText: 'Collect 10 beacons',
        floorHint: 'Wrap your trajectories around the central 3D monolith',
        star2Desc: 'Reach x3 combo',
        star3Desc: 'No shield breaks and 3+ Grazes'
      },
      10: {
        name: 'Monolith Resonance',
        subtitle: 'Stage I Finale: twin beacons, 3D column, and top sentry',
        goalText: 'Collect 11 beacons by picking the safer twin',
        floorHint: 'Pick whichever twin beacon keeps your lane around the monolith open',
        star2Desc: 'Reach x4 combo',
        star3Desc: 'Reach x5 combo with no shield breaks'
      },
      11: {
        name: 'Rebound',
        subtitle: 'Copper Forge: elastic 3D bumpers for instant repositioning',
        goalText: 'Collect 8 beacons',
        floorHint: 'Tap a bronze bumper for a safe elastic bounce',
        star2Desc: 'Bounce off a bumper',
        star3Desc: '2+ bumper bounces and reach x3 combo'
      },
      12: {
        name: 'Counterstream',
        subtitle: 'Opposing wind corridors boost gliding along the rims',
        goalText: 'Collect 9 beacons',
        floorHint: 'Ride the floor chevron streams for rapid lane transitions',
        star2Desc: 'Reach x3 combo',
        star3Desc: 'Reach x4 combo with no shield breaks'
      },
      13: {
        name: 'Breathing Frame',
        subtitle: '3D energy rails compress and expand upon purge',
        goalText: 'Collect 10 beacons',
        floorHint: 'Cyan purge beacons expand the 3D rails back to full size',
        star2Desc: 'Perform 3+ Grazes',
        star3Desc: 'No shield breaks and x4+ combo'
      },
      14: {
        name: 'Plate Shift',
        subtitle: 'A sliding 3D monolith glides along a central floor rail',
        goalText: 'Collect 10 beacons',
        floorHint: 'Pass behind the moving column as it opens the corridor',
        star2Desc: 'Reach x3 combo',
        star3Desc: 'No shield breaks and 3+ Grazes'
      },
      15: {
        name: 'Pinball Loop',
        subtitle: 'Triangle of 3 elastic bumpers with accelerated amber clones',
        goalText: 'Collect 10 beacons',
        floorHint: 'Use bumper rebounds to dodge fast amber reflections',
        star2Desc: 'Perform 2+ bumper bounces',
        star3Desc: 'Reach x4 combo with no shield breaks'
      },
      16: {
        name: 'Eternal Echo',
        subtitle: 'Clones never fade on their own — ride the stream to purge',
        goalText: 'Collect 11 beacons',
        floorHint: 'Echoes last forever • Route carefully until cyan purge',
        star2Desc: 'Finish with an active shield',
        star3Desc: 'No shield breaks and 4+ Grazes'
      },
      17: {
        name: 'Forge Eight',
        subtitle: 'Twin 3D columns, side bumpers, and accelerated clones',
        goalText: 'Collect 11 beacons',
        floorHint: 'Weave figure-eight paths between the twin columns',
        star2Desc: 'Perform 3+ Grazes',
        star3Desc: 'Perform 4+ Grazes with no shield breaks'
      },
      18: {
        name: 'Chain Reaction',
        subtitle: 'Combo arc = lifeline. Boost streams and twins keep the pace',
        goalText: 'Collect 12 beacons without letting the combo arc expire',
        floorHint: 'Combo arc = life • Streams speed you up, Graze adds +1.2s',
        star2Desc: 'Reach x5 combo',
        star3Desc: 'Perform 3+ Grazes with no shield breaks'
      },
      19: {
        name: 'The Press',
        subtitle: 'Two counter-sliding 3D monoliths and orbiting beacons',
        goalText: 'Collect 12 drifting beacons',
        floorHint: 'Dive through the widening gap between the two sliding columns',
        star2Desc: 'Reach x4 combo',
        star3Desc: 'No shield breaks and 4+ Grazes'
      },
      20: {
        name: 'Heart of the Forge',
        subtitle: 'Stage II Boss in 2 phases: Sliding Press → Compression & Twins',
        goalText: 'Collect 14 beacons across 2 forge phases',
        floorHint: 'Phase I: Bumpers + Press • Phase II: Rail Compression + Twins',
        star2Desc: 'Reach x4 combo and 3+ Grazes',
        star3Desc: 'Clear with no shield breaks and reach x5 combo'
      },
      21: {
        name: 'Point of Attraction',
        subtitle: 'Cobalt Horizon: a sunken gravity well curves the center',
        goalText: 'Collect 9 beacons',
        floorHint: 'Use the well pull for smooth gravitational slingshot turns',
        star2Desc: 'Reach x3 combo',
        star3Desc: 'Reach x4 combo with no shield breaks'
      },
      22: {
        name: 'Phase Shift',
        subtitle: 'Paired 3D portals warp your sphere and split path recording',
        goalText: 'Collect 10 beacons',
        floorHint: 'Entering the cyan portal warps you straight out of violet',
        star2Desc: 'Warp through a portal',
        star3Desc: '2+ portal warps and reach x4 combo'
      },
      23: {
        name: 'Beam Rhythm',
        subtitle: 'A pulse beam fires between twin pylons after a clear warning',
        goalText: 'Collect 10 beacons',
        floorHint: 'Dashed line blinks for 1.0s before the beam activates',
        star2Desc: 'Reach x3 combo',
        star3Desc: 'No shield breaks and x4+ combo'
      },
      24: {
        name: 'Binary Orbit',
        subtitle: 'Twin gravity wells and drifting orbital beacons',
        goalText: 'Collect 11 beacons',
        floorHint: 'Skirt the outer rim of both wells to maintain momentum',
        star2Desc: 'Reach x4 combo',
        star3Desc: 'No shield breaks and 3+ Grazes'
      },
      25: {
        name: 'Quantum Cut',
        subtitle: 'Synchronized sentry gate paired with a bypass portal',
        goalText: 'Collect 10 beacons and pull off 1 "Needle Eye"',
        floorHint: 'Thread the central sentry gate and escape via portal',
        star2Desc: 'Use a portal and finish with an active shield',
        star3Desc: 'Perform 2+ "Needle Eyes" or 5+ Grazes'
      },
      26: {
        name: 'Pulse Grid',
        subtitle: 'Intersecting horizontal and vertical beams fire out of phase',
        goalText: 'Collect 11 beacons',
        floorHint: 'As one beam shuts down, the perpendicular beam begins warning',
        star2Desc: 'Reach x4 combo',
        star3Desc: 'No shield breaks and 3+ Grazes'
      },
      27: {
        name: 'Vortex & Forge',
        subtitle: 'Stage fusion: central gravity well flanked by elastic bumpers',
        goalText: 'Collect 12 beacons',
        floorHint: 'Side bumpers kick your sphere cleanly out of gravity pull',
        star2Desc: 'Bumper bounce and reach x4 combo',
        star3Desc: 'No shield breaks and 4+ Grazes'
      },
      28: {
        name: 'Event Horizon',
        subtitle: 'Eternal echoes and paired portals — warp across the web',
        goalText: 'Collect 12 beacons',
        floorHint: 'Use portals to leapfrog dense webs of eternal reflections',
        star2Desc: 'Warp 2+ times through portals',
        star3Desc: 'No shield breaks and 4+ Grazes'
      },
      29: {
        name: 'Time Dilation',
        subtitle: 'Chain Reaction, sliding monolith, and gravitational lens',
        goalText: 'Collect 13 beacons on a continuous combo timer',
        floorHint: 'Twin beacons and gravity slingshots keep your combo arc alive',
        star2Desc: 'Reach x5 combo',
        star3Desc: 'No shield breaks and 4+ Grazes'
      },
      30: {
        name: 'Absolute Loop',
        subtitle: 'Trilogy Grand Finale: Portals → Gravity & Beam → Compression',
        goalText: 'Collect 15 beacons across 3 shifting finale phases',
        floorHint: 'Phase I: Portals • Phase II: Well + Beam • Phase III: Rails',
        star2Desc: 'Reach x4 combo and 4+ Grazes',
        star3Desc: 'Clear with no shield breaks and reach x5 combo'
      }
    }
  }
};

const RU_LANG_PREFIXES = ['ru', 'uk', 'be', 'kk'];

export function detectDefaultLang(tgLangCode = null) {
  let raw = tgLangCode;
  if (!raw && typeof navigator !== 'undefined') {
    raw = navigator.language || (Array.isArray(navigator.languages) ? navigator.languages[0] : '');
  }
  const code = String(raw || '').toLowerCase().slice(0, 2);
  return RU_LANG_PREFIXES.includes(code) ? 'ru' : 'en';
}

let currentLang = 'ru';

export function setLang(lang) {
  currentLang = lang === 'en' ? 'en' : 'ru';
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = currentLang;
  }
  return currentLang;
}

export function getLang() {
  return currentLang;
}

export function t(key, params = null) {
  const dict = DICTS[currentLang] || DICTS.ru;
  let val = dict[key] ?? DICTS.ru[key] ?? key;
  if (params && typeof val === 'string') {
    for (const [k, v] of Object.entries(params)) {
      val = val.replaceAll(`{${k}}`, String(v));
    }
  }
  return val;
}

export function getSkinText(skinId) {
  const dict = DICTS[currentLang] || DICTS.ru;
  return dict.skins[skinId] || DICTS.ru.skins[skinId] || { name: skinId, cond: '' };
}

export function getGuideText(cardId) {
  const dict = DICTS[currentLang] || DICTS.ru;
  return dict.guide[cardId] || DICTS.ru.guide[cardId] || { title: cardId, desc: '' };
}

export function getLevelText(levelId) {
  const dict = DICTS[currentLang] || DICTS.ru;
  return dict.levels[levelId] || DICTS.ru.levels[levelId];
}
