import { APP_LINK, CONFIG, GUIDE_CARDS, SKINS } from './config.js';
import { LEVELS, getLevelById } from './levels.js';
import { compactDateUTC, getTodayUTC } from './rng.js';
import { tg } from './telegram.js';
import { storage } from './storage.js';
import { audio } from './audio.js';
import { InputController } from './input.js';
import { GameWorld } from './physics.js';
import {
  Renderer,
  renderGuideCardPreview,
  renderHeroDiorama,
  renderSkinPreview
} from './renderer.js';

const STATE = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAMEOVER: 'GAMEOVER'
};

const ICON_SOUND_ON = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
  </svg>
`;

const ICON_SOUND_OFF = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <line x1="23" y1="9" x2="17" y2="15"></line>
    <line x1="17" y1="9" x2="23" y2="15"></line>
  </svg>
`;

function formatStars(count) {
  const c = Math.max(0, Math.min(3, Number(count) || 0));
  return '★'.repeat(c) + '☆'.repeat(3 - c);
}

class EchoLoopApp {
  constructor() {
    this.state = STATE.MENU;
    this.activeMode = 'classic';
    this.activeLevelId = 1;
    this.selectedLevelId = 1;
    this.postTutorialMode = 'classic';
    this.guideReturnScreen = null;

    this.activeDateStr = null;
    this.pendingDuel = null;
    this.activeDuel = null;
    this.lastRoundSummary = null;
    this.lastFrameTime = 0;
    this.toastTimer = null;
    this.calloutTimer = null;

    this.dom = {
      canvas: document.getElementById('game-canvas'),
      hud: document.getElementById('hud'),
      hudMode: document.getElementById('hud-mode'),
      hudScore: document.getElementById('hud-score'),
      hudCombo: document.getElementById('hud-combo'),
      hudComboBar: document.getElementById('hud-combo-bar'),
      hudCenterBox: document.getElementById('hud-center-box'),
      hudCenterText: document.getElementById('hud-center-text'),
      hudCenterBar: document.getElementById('hud-center-bar'),
      hudShield: document.getElementById('hud-shield'),
      hudShieldLabel: document.getElementById('hud-shield-label'),
      hudShieldSegs: Array.from(document.querySelectorAll('#hud-shield .shield-seg')),
      hudEchoesBox: document.getElementById('hud-echoes-box'),
      hudEchoes: document.getElementById('hud-echoes'),
      btnSkipTutorial: document.getElementById('btn-skip-tutorial'),
      hudCallout: document.getElementById('hud-callout'),
      touchHint: document.getElementById('touch-hint'),

      screenMenu: document.getElementById('screen-menu'),
      screenOnboarding: document.getElementById('screen-onboarding'),
      screenLevels: document.getElementById('screen-levels'),
      screenGuide: document.getElementById('screen-guide'),
      screenSkins: document.getElementById('screen-skins'),
      screenPause: document.getElementById('screen-pause'),
      screenGameOver: document.getElementById('screen-gameover'),

      duelInviteBanner: document.getElementById('duel-invite-banner'),
      duelInviteDesc: document.getElementById('duel-invite-desc'),
      btnAcceptDuel: document.getElementById('btn-accept-duel'),
      btnDismissDuel: document.getElementById('btn-dismiss-duel'),

      heroSphereCanvas: document.getElementById('hero-sphere-canvas'),
      menuLevelsProgress: document.getElementById('menu-levels-progress'),
      menuTotalStars: document.getElementById('menu-total-stars'),
      menuBestClassic: document.getElementById('menu-best-classic'),
      menuBestDaily: document.getElementById('menu-best-daily'),
      menuClassicBadge: document.getElementById('menu-classic-badge'),
      menuDailyDate: document.getElementById('menu-daily-date'),
      menuSkinCount: document.getElementById('menu-skin-count'),

      btnCloseOnboarding: document.getElementById('btn-close-onboarding'),
      btnStartTutorial: document.getElementById('btn-start-tutorial'),
      btnSkipOnboarding: document.getElementById('btn-skip-onboarding'),

      levelsStarsSummary: document.getElementById('levels-stars-summary'),
      levelsGrid: document.getElementById('levels-grid'),
      lvlDetailNum: document.getElementById('lvl-detail-num'),
      lvlDetailStars: document.getElementById('lvl-detail-stars'),
      lvlDetailTitle: document.getElementById('lvl-detail-title'),
      lvlDetailSub: document.getElementById('lvl-detail-sub'),
      lvlGoal1: document.getElementById('lvl-goal-1'),
      lvlGoal2: document.getElementById('lvl-goal-2'),
      lvlGoal3: document.getElementById('lvl-goal-3'),
      btnLaunchLevel: document.getElementById('btn-launch-level'),
      btnCloseLevels: document.getElementById('btn-close-levels'),

      guideCardsList: document.getElementById('guide-cards-list'),
      btnCloseGuide: document.getElementById('btn-close-guide'),
      btnReplayTutorial: document.getElementById('btn-replay-tutorial'),

      skinsList: document.getElementById('skins-list'),

      goModeLabel: document.getElementById('go-mode-label'),
      goTitle: document.getElementById('go-title'),
      goNewRecord: document.getElementById('go-new-record'),
      goStarsPill: document.getElementById('go-stars-pill'),
      goScore: document.getElementById('go-score'),
      goUnlockBanner: document.getElementById('go-unlock-banner'),
      echoMapCanvas: document.getElementById('echo-map-canvas'),
      goBeacons: document.getElementById('go-beacons'),
      goGrazes: document.getElementById('go-grazes'),
      goThirdLabel: document.getElementById('go-third-label'),
      goBest: document.getElementById('go-best'),
      goMotivation: document.getElementById('go-motivation'),

      btnCamMenu: document.getElementById('btn-cam-menu'),
      btnCamPause: document.getElementById('btn-cam-pause'),
      btnHintsMenu: document.getElementById('btn-hints-menu'),
      btnHintsPause: document.getElementById('btn-hints-pause'),
      btnOpenGuide: document.getElementById('btn-open-guide'),
      btnGuidePause: document.getElementById('btn-guide-pause'),
      btnMuteMenu: document.getElementById('btn-mute-menu'),
      btnMutePause: document.getElementById('btn-mute-pause'),
      btnOpenLevels: document.getElementById('btn-open-levels'),
      btnPlayClassic: document.getElementById('btn-play-classic'),
      btnPlayDaily: document.getElementById('btn-play-daily'),
      btnOpenSkins: document.getElementById('btn-open-skins'),
      btnCloseSkins: document.getElementById('btn-close-skins'),
      btnPause: document.getElementById('btn-pause'),
      pauseNote: document.getElementById('pause-note'),
      btnResume: document.getElementById('btn-resume'),
      btnRestartPause: document.getElementById('btn-restart-pause'),
      btnExitPause: document.getElementById('btn-exit-pause'),
      btnNextLevel: document.getElementById('btn-next-level'),
      btnRestartGo: document.getElementById('btn-restart-go'),
      btnChallenge: document.getElementById('btn-challenge'),
      btnShare: document.getElementById('btn-share'),
      btnLevelsGo: document.getElementById('btn-levels-go'),
      btnMenuGo: document.getElementById('btn-menu-go'),

      toast: document.getElementById('toast')
    };

    this.renderer = new Renderer(this.dom.canvas);
    this.world = new GameWorld({
      onCollect: ({ score, combo, beacons, isPurge, x, y }) =>
        this.handleCollect(score, combo, beacons, isPurge, x, y),
      onPurge: ({ x, y }) => this.handlePurge(x, y),
      onGraze: ({ score, shieldJustReady, x, y }) =>
        this.handleGraze(score, shieldJustReady, x, y),
      onNeedleEye: ({ score, x, y }) => this.handleNeedleEye(score, x, y),
      onShieldBreak: ({ x, y }) => this.handleShieldBreak(x, y),
      onPhaseChange: (phaseText) => this.showCallout(phaseText),
      onTutorialStep: () => {
        audio.playTutorialStep();
        tg.hapticSelection();
      },
      onTutorialComplete: () => this.handleTutorialComplete(),
      onLevelWin: (summary) => this.handleLevelWin(summary),
      onGameOver: (summary) => this.handleGameOver(summary)
    });

    this.input = new InputController(this.dom.canvas, () => {
      this.dom.touchHint.classList.add('hidden');
    });

    this.loop = this.loop.bind(this);
  }

  async boot() {
    tg.init();
    const saved = await storage.load();
    audio.setMuted(saved.muted);
    this.renderer.setCamera25D(saved.camera25d, true);
    this.selectedLevelId = saved.unlockedLevel || 1;

    this.pendingDuel = tg.parseDuelStartParam();

    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === STATE.PLAYING) {
        this.pauseGame();
      }
    });

    window.addEventListener('blur', () => {
      if (this.state === STATE.PLAYING) {
        this.pauseGame();
      }
    });

    this.bindUI();
    this.refreshMuteIcons();
    this.refreshCameraButtons();
    this.refreshHintsButtons();
    this.refreshMenuUI();

    const rect = this.renderer.arenaRect;
    this.world.reset('classic', rect.width, rect.height);

    this.lastFrameTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  handleResize() {
    const prevW = this.world.width;
    const prevH = this.world.height;
    const rect = this.renderer.resize();
    this.world.setArenaSize(rect.width, rect.height);

    if (prevW > 0 && prevH > 0) {
      this.input.shiftTargetProportionally(rect.width / prevW, rect.height / prevH);
    }

    renderHeroDiorama(this.dom.heroSphereCanvas, storage.getState().selectedSkin, performance.now());
  }

  bindUI() {
    const unlockAudioOnce = () => audio.unlock();
    window.addEventListener('pointerdown', unlockAudioOnce, { once: true });

    this.dom.btnAcceptDuel.addEventListener('click', () => {
      if (!this.pendingDuel) return;
      audio.playUiTap();
      tg.hapticImpact('medium');
      storage.setOnboardingDone();
      this.startEndlessGame(this.pendingDuel.mode, this.pendingDuel);
    });

    this.dom.btnDismissDuel.addEventListener('click', () => {
      audio.playUiTap();
      this.pendingDuel = null;
      this.dom.duelInviteBanner.classList.add('hidden');
    });

    this.dom.btnOpenLevels.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticSelection();
      this.selectedLevelId = storage.getState().unlockedLevel || 1;
      this.openLevelsScreen();
    });

    this.dom.btnPlayClassic.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.tryStartEndlessWithOnboardingChoice('classic');
    });

    this.dom.btnPlayDaily.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.tryStartEndlessWithOnboardingChoice('daily');
    });

    this.dom.btnOpenSkins.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticSelection();
      this.openSkinsScreen();
    });

    this.dom.btnCloseSkins.addEventListener('click', () => {
      audio.playUiTap();
      this.showScreen(this.dom.screenMenu);
      this.refreshMenuUI();
    });

    // Переключатель 2.5D / 2D
    this.dom.btnCamMenu.addEventListener('click', () => this.toggleCamera25D());
    this.dom.btnCamPause.addEventListener('click', () => this.toggleCamera25D());

    // Подсказки и Справочник [?]
    this.dom.btnHintsMenu.addEventListener('click', () => this.toggleHints());
    this.dom.btnHintsPause.addEventListener('click', () => this.toggleHints());

    this.dom.btnOpenGuide.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticSelection();
      this.openGuideScreen(this.dom.screenMenu);
    });

    this.dom.btnGuidePause.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticSelection();
      this.openGuideScreen(this.dom.screenPause);
    });

    this.dom.btnCloseGuide.addEventListener('click', () => {
      audio.playUiTap();
      this.showScreen(this.guideReturnScreen || this.dom.screenMenu);
    });

    this.dom.btnReplayTutorial.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.postTutorialMode = 'classic';
      this.startTutorial();
    });

    this.dom.btnCloseOnboarding.addEventListener('click', () => {
      audio.playUiTap();
      this.showScreen(this.dom.screenMenu);
    });

    this.dom.btnStartTutorial.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      storage.setOnboardingDone();
      this.startTutorial();
    });

    this.dom.btnSkipOnboarding.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      storage.setOnboardingDone();
      this.launchSelectedEndless(this.postTutorialMode);
    });

    this.dom.btnSkipTutorial.addEventListener('click', () => {
      audio.playUiTap();
      storage.setOnboardingDone();
      this.launchSelectedEndless(this.postTutorialMode || 'classic');
    });

    this.dom.btnCloseLevels.addEventListener('click', () => {
      audio.playUiTap();
      this.refreshMenuUI();
      this.showScreen(this.dom.screenMenu);
    });

    this.dom.btnLaunchLevel.addEventListener('click', () => {
      const data = storage.getState();
      if (this.selectedLevelId > data.unlockedLevel) return;
      audio.playUiTap();
      tg.hapticImpact('light');
      this.startLevel(this.selectedLevelId);
    });

    this.dom.btnMuteMenu.addEventListener('click', () => this.toggleMute());
    this.dom.btnMutePause.addEventListener('click', () => this.toggleMute());

    this.dom.btnPause.addEventListener('click', () => {
      if (this.state === STATE.PLAYING) {
        audio.playUiTap();
        tg.hapticSelection();
        this.pauseGame();
      }
    });

    this.dom.btnResume.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.resumeGame();
    });

    this.dom.btnRestartPause.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.restartCurrentMode();
    });

    this.dom.btnExitPause.addEventListener('click', () => {
      audio.playUiTap();
      if (this.activeMode === 'level') {
        this.returnToLevels();
      } else {
        this.returnToMenu();
      }
    });

    this.dom.btnNextLevel.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('medium');
      const nextId = Math.min(LEVELS.length, this.activeLevelId + 1);
      this.selectedLevelId = nextId;
      this.startLevel(nextId);
    });

    this.dom.btnRestartGo.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.restartCurrentMode();
    });

    this.dom.btnChallenge.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.sendDuelChallenge();
    });

    this.dom.btnLevelsGo.addEventListener('click', () => {
      audio.playUiTap();
      this.returnToLevels();
    });

    this.dom.btnMenuGo.addEventListener('click', () => {
      audio.playUiTap();
      this.returnToMenu();
    });

    this.dom.btnShare.addEventListener('click', () => {
      audio.playUiTap();
      this.shareEchoMap();
    });
  }

  restartCurrentMode() {
    if (this.activeMode === 'level') {
      this.startLevel(this.activeLevelId);
    } else if (this.activeMode === 'tutorial') {
      this.startTutorial();
    } else {
      this.startEndlessGame(this.activeMode, this.activeDuel);
    }
  }

  tryStartEndlessWithOnboardingChoice(mode) {
    const data = storage.getState();
    this.postTutorialMode = mode;

    if (!data.onboardingDone && data.totalGames === 0) {
      this.showScreen(this.dom.screenOnboarding);
      return;
    }

    this.launchSelectedEndless(mode);
  }

  launchSelectedEndless(mode) {
    const today = getTodayUTC();
    let duelForMode = null;
    if (this.pendingDuel) {
      if (mode === 'classic' && this.pendingDuel.mode === 'classic') {
        duelForMode = this.pendingDuel;
      } else if (
        mode === 'daily' &&
        this.pendingDuel.mode === 'daily' &&
        this.pendingDuel.dateStr === today
      ) {
        duelForMode = this.pendingDuel;
      }
    }
    this.startEndlessGame(mode, duelForMode);
  }

  toggleCamera25D() {
    const next = !storage.getState().camera25d;
    storage.setCamera25D(next);
    this.renderer.setCamera25D(next, false);
    this.refreshCameraButtons();
    audio.playUiTap();
    tg.hapticSelection();
    this.showToast(next ? 'Перспектива 2.5D включена' : 'Плоский вид 2D включён');
  }

  refreshCameraButtons() {
    const is25d = storage.getState().camera25d;
    const label = is25d ? '2.5D' : '2D';
    this.dom.btnCamMenu.textContent = label;
    this.dom.btnCamPause.textContent = label;
    this.dom.btnCamMenu.classList.toggle('on', is25d);
    this.dom.btnCamPause.classList.toggle('on', is25d);
  }

  toggleHints() {
    const cur = storage.getState().hintsEnabled;
    const next = !cur;
    storage.setHintsEnabled(next);
    this.refreshHintsButtons();
    audio.playUiTap();
    tg.hapticSelection();

    if (!next && this.world && this.world.mode !== 'tutorial') {
      this.world.floorTextAlpha = 0;
    } else if (next && this.world && this.world.levelConfig && this.world.levelConfig.floorHint) {
      this.world.floorText = `УРОВЕНЬ ${this.world.levelConfig.id} • ${this.world.levelConfig.name.toUpperCase()}`;
      this.world.floorSubText = this.world.levelConfig.floorHint;
      this.world.floorTextAlpha = 0.85;
    }
  }

  refreshHintsButtons() {
    const on = storage.getState().hintsEnabled;
    const label = on ? 'ПОДСК.' : 'БЕЗ ПОДСК.';
    this.dom.btnHintsMenu.textContent = label;
    this.dom.btnHintsPause.textContent = label;
    this.dom.btnHintsMenu.classList.toggle('on', on);
    this.dom.btnHintsPause.classList.toggle('on', on);
  }

  toggleMute() {
    const nextMuted = !audio.isMuted();
    audio.setMuted(nextMuted);
    storage.setMuted(nextMuted);
    this.refreshMuteIcons();
    if (!nextMuted) {
      audio.unlock();
      audio.playUiTap();
    }
    tg.hapticSelection();
  }

  refreshMuteIcons() {
    const icon = audio.isMuted() ? ICON_SOUND_OFF : ICON_SOUND_ON;
    this.dom.btnMuteMenu.innerHTML = icon;
    this.dom.btnMutePause.innerHTML = icon;
  }

  showScreen(targetScreen) {
    const screens = [
      this.dom.screenMenu,
      this.dom.screenOnboarding,
      this.dom.screenLevels,
      this.dom.screenGuide,
      this.dom.screenSkins,
      this.dom.screenPause,
      this.dom.screenGameOver
    ];
    for (const scr of screens) {
      if (scr === targetScreen) {
        scr.classList.add('active');
      } else {
        scr.classList.remove('active');
      }
    }
  }

  refreshMenuUI() {
    const data = storage.getState();
    const completed = storage.getCompletedLevelsCount();
    const totalStars = storage.getTotalStars();

    this.dom.menuLevelsProgress.textContent = `${completed}/${LEVELS.length}`;
    this.dom.menuTotalStars.textContent = `${totalStars} ★`;
    this.dom.menuBestClassic.textContent = String(data.bestClassic);
    this.dom.menuBestDaily.textContent = String(data.bestDaily);
    this.dom.menuClassicBadge.textContent =
      data.bestClassic > 0 ? `ЛУЧШИЙ ${data.bestClassic}` : 'СТАРТ →';
    this.dom.menuDailyDate.textContent = getTodayUTC();
    this.dom.menuSkinCount.textContent = `${data.unlockedSkins.length} / ${SKINS.length}`;
    renderHeroDiorama(this.dom.heroSphereCanvas, data.selectedSkin, performance.now());

    if (this.pendingDuel) {
      const modeName =
        this.pendingDuel.mode === 'daily'
          ? `Вызов дня (${this.pendingDuel.dateStr})`
          : 'Классика';
      this.dom.duelInviteDesc.textContent = `${modeName} • Цель: побить ${this.pendingDuel.targetScore}`;
      this.dom.duelInviteBanner.classList.remove('hidden');
    } else {
      this.dom.duelInviteBanner.classList.add('hidden');
    }
  }

  openLevelsScreen() {
    const data = storage.getState();
    const totalStars = storage.getTotalStars();
    this.dom.levelsStarsSummary.textContent = `Собрано звёзд: ${totalStars} / ${LEVELS.length * 3} ★`;
    this.dom.levelsGrid.innerHTML = '';

    for (const lvl of LEVELS) {
      const stars = Number(data.levelStars[lvl.id]) || 0;
      const unlocked = lvl.id <= data.unlockedLevel;
      const selected = lvl.id === this.selectedLevelId;

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = [
        'level-tile',
        selected ? 'selected' : '',
        stars >= 1 ? 'completed' : '',
        unlocked ? '' : 'locked'
      ]
        .filter(Boolean)
        .join(' ');

      const num = document.createElement('span');
      num.className = 'level-tile-num';
      num.textContent = String(lvl.id);

      const st = document.createElement('span');
      st.className = 'level-tile-stars';
      st.textContent = unlocked ? formatStars(stars) : 'ЗАКРЫТ';

      tile.appendChild(num);
      tile.appendChild(st);

      tile.addEventListener('click', () => {
        audio.playUiTap();
        tg.hapticSelection();
        this.selectedLevelId = lvl.id;
        this.openLevelsScreen();
      });

      this.dom.levelsGrid.appendChild(tile);
    }

    this.renderLevelDetail(this.selectedLevelId, data);
    this.showScreen(this.dom.screenLevels);
  }

  renderLevelDetail(levelId, data) {
    const lvl = getLevelById(levelId);
    const stars = Number(data.levelStars[lvl.id]) || 0;
    const unlocked = lvl.id <= data.unlockedLevel;

    this.dom.lvlDetailNum.textContent = `УРОВЕНЬ ${lvl.id} ИЗ ${LEVELS.length}`;
    this.dom.lvlDetailStars.textContent = formatStars(stars);
    this.dom.lvlDetailTitle.textContent = lvl.name;
    this.dom.lvlDetailSub.textContent = lvl.subtitle;

    this.dom.lvlGoal1.textContent = `★ ${lvl.goalText}`;
    this.dom.lvlGoal2.textContent = `★★ ${lvl.star2Desc}`;
    this.dom.lvlGoal3.textContent = `★★★ ${lvl.star3Desc}`;

    this.dom.lvlGoal1.classList.toggle('earned', stars >= 1);
    this.dom.lvlGoal2.classList.toggle('earned', stars >= 2);
    this.dom.lvlGoal3.classList.toggle('earned', stars >= 3);

    if (unlocked) {
      this.dom.btnLaunchLevel.disabled = false;
      this.dom.btnLaunchLevel.style.opacity = '1';
      this.dom.btnLaunchLevel.textContent = stars >= 1 ? 'Переиграть уровень' : 'Запустить уровень';
    } else {
      this.dom.btnLaunchLevel.disabled = true;
      this.dom.btnLaunchLevel.style.opacity = '0.45';
      this.dom.btnLaunchLevel.textContent = `Сначала пройдите уровень ${lvl.id - 1}`;
    }
  }

  openGuideScreen(returnScreen) {
    this.guideReturnScreen = returnScreen || this.dom.screenMenu;
    const skinId = storage.getState().selectedSkin;
    this.dom.guideCardsList.innerHTML = '';

    for (const card of GUIDE_CARDS) {
      const row = document.createElement('div');
      row.className = 'guide-card';

      const canvas = document.createElement('canvas');
      canvas.className = 'guide-preview';
      canvas.width = 52;
      canvas.height = 52;

      const body = document.createElement('div');
      body.className = 'guide-card-body';

      const title = document.createElement('div');
      title.className = 'guide-card-title';
      title.textContent = card.title;

      const desc = document.createElement('div');
      desc.className = 'guide-card-desc';
      desc.textContent = card.desc;

      body.appendChild(title);
      body.appendChild(desc);

      row.appendChild(canvas);
      row.appendChild(body);
      this.dom.guideCardsList.appendChild(row);

      renderGuideCardPreview(canvas, card.previewType, skinId);
    }

    this.showScreen(this.dom.screenGuide);
  }

  openSkinsScreen() {
    const data = storage.getState();
    this.dom.skinsList.innerHTML = '';

    for (const skin of SKINS) {
      const unlocked = data.unlockedSkins.includes(skin.id);
      const selected = data.selectedSkin === skin.id;

      const item = document.createElement('div');
      item.className = `skin-item${selected ? ' selected' : ''}${unlocked ? '' : ' locked'}`;

      const previewCanvas = document.createElement('canvas');
      previewCanvas.className = 'skin-preview';
      previewCanvas.width = 44;
      previewCanvas.height = 44;

      const info = document.createElement('div');
      info.className = 'skin-info';

      const title = document.createElement('div');
      title.className = 'skin-name';
      title.textContent = skin.name;

      const cond = document.createElement('div');
      cond.className = 'skin-cond';
      cond.textContent = skin.conditionText;

      info.appendChild(title);
      info.appendChild(cond);

      const status = document.createElement('div');
      status.className = 'skin-status';
      if (selected) {
        status.textContent = 'ВЫБРАН';
      } else if (unlocked) {
        status.textContent = 'ДОСТУПЕН';
      } else {
        status.textContent = skin.getProgress(data);
      }

      item.appendChild(previewCanvas);
      item.appendChild(info);
      item.appendChild(status);

      if (unlocked) {
        item.addEventListener('click', () => {
          storage.selectSkin(skin.id);
          audio.playUiTap();
          tg.hapticSelection();
          this.openSkinsScreen();
        });
      }

      this.dom.skinsList.appendChild(item);
      renderSkinPreview(previewCanvas, skin.id);
    }

    this.showScreen(this.dom.screenSkins);
  }

  startTutorial() {
    this.activeMode = 'tutorial';
    this.activeDuel = null;
    const rect = this.renderer.resize();

    this.world.reset('tutorial', rect.width, rect.height, { hintsEnabled: true });
    this.input.reset(this.world.player.x, this.world.player.y);
    this.input.setEnabled(true);
    audio.setSlowMo(false);

    this.state = STATE.PLAYING;
    this.showScreen(null);

    this.dom.hud.classList.remove('hidden');
    this.dom.hudMode.textContent = 'БЫСТРЫЙ ВВОД';
    this.dom.hudCenterBox.classList.add('hidden');
    this.dom.btnSkipTutorial.classList.remove('hidden');
    this.dom.hudEchoesBox.classList.add('hidden');
    this.dom.touchHint.classList.add('hidden');
    this.dom.hudCallout.classList.add('hidden');

    this.updateHUD();
    this.lastFrameTime = performance.now();
  }

  handleTutorialComplete() {
    storage.setOnboardingDone();
    audio.playLevelWin();
    tg.hapticNotification('success');
    this.showToast('Отлично! Вы готовы к 2.5D-петле');
    this.launchSelectedEndless(this.postTutorialMode || 'classic');
  }

  startLevel(levelId) {
    const lvl = getLevelById(levelId);
    this.activeMode = 'level';
    this.activeLevelId = lvl.id;
    this.activeDuel = null;

    const data = storage.getState();
    const rect = this.renderer.resize();
    this.world.reset('level', rect.width, rect.height, {
      levelConfig: lvl,
      hintsEnabled: data.hintsEnabled
    });

    this.input.reset(this.world.player.x, this.world.player.y);
    this.input.setEnabled(true);
    audio.setSlowMo(false);

    this.state = STATE.PLAYING;
    this.showScreen(null);

    this.dom.hud.classList.remove('hidden');
    this.dom.btnSkipTutorial.classList.add('hidden');
    this.dom.hudEchoesBox.classList.remove('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.dom.hudMode.textContent = `УР. ${lvl.id} • ${lvl.name.toUpperCase()}`;

    this.dom.hudCenterBox.classList.remove('hidden', 'beaten');
    this.dom.hudCenterBox.classList.add('level-goal');

    if (data.hintsEnabled) {
      this.dom.touchHint.textContent = lvl.goalText;
      this.dom.touchHint.classList.remove('hidden');
    } else {
      this.dom.touchHint.classList.add('hidden');
    }

    this.updateHUD();
    this.lastFrameTime = performance.now();
  }

  startEndlessGame(mode, duelInfo = null) {
    this.activeMode = mode === 'daily' ? 'daily' : 'classic';
    this.activeDuel = duelInfo
      ? {
          mode: this.activeMode,
          dateStr: duelInfo.dateStr || getTodayUTC(),
          targetScore: duelInfo.targetScore,
          beaten: false
        }
      : null;

    this.activeDateStr =
      this.activeMode === 'daily'
        ? (this.activeDuel && this.activeDuel.dateStr) || getTodayUTC()
        : getTodayUTC();

    const data = storage.getState();
    const rect = this.renderer.resize();
    this.world.reset(this.activeMode, rect.width, rect.height, {
      customDateStr: this.activeDateStr,
      hintsEnabled: data.hintsEnabled
    });

    if (
      data.hintsEnabled &&
      data.totalGames >= 2 &&
      !data.usedSlowMoEver &&
      !data.focusReminderShown
    ) {
      storage.markFocusReminderShown();
      this.world.floorText = 'ТАКТИЧЕСКИЙ СОВЕТ';
      this.world.floorSubText = 'Отпустите палец от экрана в опасный момент для замедления 25%';
      this.world.floorTextAlpha = 0.95;
    }

    this.input.reset(this.world.player.x, this.world.player.y);
    this.input.setEnabled(true);
    audio.setSlowMo(false);

    this.state = STATE.PLAYING;
    this.showScreen(null);

    this.dom.hud.classList.remove('hidden');
    this.dom.btnSkipTutorial.classList.add('hidden');
    this.dom.hudEchoesBox.classList.remove('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.dom.hudMode.textContent =
      this.activeMode === 'daily' ? `ВЫЗОВ ДНЯ • ${this.world.dateStr}` : 'НА РЕКОРД';

    if (data.hintsEnabled) {
      this.dom.touchHint.textContent = 'Водите пальцем • Отпустите для замедления';
      this.dom.touchHint.classList.remove('hidden');
    } else {
      this.dom.touchHint.classList.add('hidden');
    }

    this.dom.hudCenterBox.classList.remove('level-goal');
    if (this.activeDuel) {
      this.dom.hudCenterBox.classList.remove('hidden', 'beaten');
    } else {
      this.dom.hudCenterBox.classList.add('hidden');
    }

    this.updateHUD();
    this.lastFrameTime = performance.now();
  }

  pauseGame() {
    if (this.state !== STATE.PLAYING) return;
    this.state = STATE.PAUSED;
    this.input.setEnabled(false);
    audio.setSlowMo(false);

    if (this.activeMode === 'level') {
      const lvl = getLevelById(this.activeLevelId);
      this.dom.pauseNote.textContent = `Уровень ${lvl.id} «${lvl.name}»: ${lvl.goalText}.`;
      this.dom.btnExitPause.textContent = 'К выбору уровней';
    } else {
      this.dom.pauseNote.textContent = 'Траектории зафиксированы. Готовы продолжить цикл?';
      this.dom.btnExitPause.textContent = 'В главное меню';
    }

    this.showScreen(this.dom.screenPause);
  }

  resumeGame() {
    if (this.state !== STATE.PAUSED) return;
    this.state = STATE.PLAYING;
    this.input.setEnabled(true);
    this.showScreen(null);
    this.lastFrameTime = performance.now();
  }

  returnToLevels() {
    this.state = STATE.MENU;
    this.input.setEnabled(false);
    audio.setSlowMo(false);
    this.dom.hud.classList.add('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.dom.touchHint.classList.add('hidden');
    this.openLevelsScreen();
  }

  returnToMenu() {
    this.state = STATE.MENU;
    this.input.setEnabled(false);
    audio.setSlowMo(false);
    this.dom.hud.classList.add('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.dom.touchHint.classList.add('hidden');
    this.refreshMenuUI();
    this.showScreen(this.dom.screenMenu);
  }

  showCallout(text) {
    if (this.calloutTimer) {
      clearTimeout(this.calloutTimer);
    }
    this.dom.hudCallout.textContent = text;
    this.dom.hudCallout.classList.remove('hidden');
    this.calloutTimer = setTimeout(() => {
      this.dom.hudCallout.classList.add('hidden');
    }, 1550);
  }

  checkDuelProgress(currentScore) {
    if (!this.activeDuel || this.activeDuel.beaten) return;
    if (currentScore > this.activeDuel.targetScore) {
      this.activeDuel.beaten = true;
      audio.playDuelWin();
      tg.hapticNotification('success');
      this.showCallout('ЦЕЛЬ ПОБИТА!');
    }
  }

  getSpatial(x, y) {
    return audio.spatialFromArena(x, y, this.world.width, this.world.height);
  }

  handleCollect(score, combo, beacons, isPurge, x, y) {
    if (!isPurge) {
      audio.playCollect(combo, beacons, this.getSpatial(x, y));
      tg.hapticImpact(combo >= 3 ? 'medium' : 'light');
    }
    this.checkDuelProgress(score);
  }

  handlePurge(x, y) {
    audio.playPurge(this.getSpatial(x, y));
    tg.hapticImpact('heavy');
  }

  handleGraze(score, shieldJustReady, x, y) {
    const sp = this.getSpatial(x, y);
    if (shieldJustReady) {
      audio.playShieldReady(sp);
      tg.hapticImpact('medium');
      this.showCallout('ЭХО-ЩИТ ЗАРЯЖЕН');
    } else {
      audio.playGraze(sp);
      tg.hapticImpact('light');
    }
    this.checkDuelProgress(score);
  }

  handleNeedleEye(score, x, y) {
    audio.playNeedleEye(this.getSpatial(x, y));
    tg.hapticImpact('medium');
    setTimeout(() => tg.hapticImpact('light'), 75);
    this.showCallout('+5 ИГОЛЬНОЕ УШКО');
    this.checkDuelProgress(score);
  }

  handleShieldBreak(x, y) {
    audio.playShieldBreak(this.getSpatial(x, y));
    tg.hapticImpact('heavy');
    this.showCallout('ЩИТ ПОГЛОТИЛ УДАР');
  }

  handleLevelWin(summary) {
    this.state = STATE.GAMEOVER;
    this.input.setEnabled(false);
    audio.setSlowMo(false);
    this.lastRoundSummary = summary;

    audio.playLevelWin();
    tg.hapticNotification('success');

    this.dom.hud.classList.add('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.dom.touchHint.classList.add('hidden');

    const lvl = getLevelById(summary.levelId);
    const res = storage.recordLevelResult({
      levelId: summary.levelId,
      won: true,
      stars: summary.stars,
      grazes: summary.grazes,
      usedSlowMo: summary.usedSlowMo
    });

    this.dom.goModeLabel.textContent = `УРОВЕНЬ ${lvl.id} • ${lvl.name.toUpperCase()}`;
    this.dom.goTitle.textContent =
      lvl.id === LEVELS.length ? 'КАМПАНИЯ ПРОЙДЕНА!' : 'ГЛАВА ПРОЙДЕНА!';
    this.dom.goTitle.classList.add('victory');

    this.dom.goNewRecord.classList.add('hidden');
    this.dom.goStarsPill.textContent = formatStars(summary.stars);
    this.dom.goStarsPill.classList.remove('hidden');
    this.dom.goScore.textContent = String(summary.score);

    this.dom.goBeacons.textContent = `${summary.beacons}/${lvl.targetBeacons}`;
    this.dom.goGrazes.textContent = String(summary.grazes);
    this.dom.goThirdLabel.textContent = 'ЗВЁЗДЫ';
    this.dom.goBest.textContent = `${res.bestStars}/3 ★`;

    if (res.newlyUnlocked.length > 0) {
      const names = res.newlyUnlocked.map((s) => `«${s.name}»`).join(', ');
      this.dom.goUnlockBanner.textContent = `Открыт новый материал: ${names}`;
      this.dom.goUnlockBanner.classList.remove('hidden');
    } else {
      this.dom.goUnlockBanner.classList.add('hidden');
    }

    if (summary.stars < 3) {
      const nextStarHint = summary.stars === 1 ? lvl.star2Desc : lvl.star3Desc;
      this.dom.goMotivation.textContent = `На ${summary.stars + 1}★: ${nextStarHint}`;
    } else if (lvl.id < LEVELS.length) {
      const nextLvl = getLevelById(lvl.id + 1);
      this.dom.goMotivation.textContent = `Далее — Уровень ${nextLvl.id}: «${nextLvl.name}»`;
    } else {
      this.dom.goMotivation.textContent = 'Идеальное мастерство 3★ в финале Абсолютной петли!';
    }

    if (lvl.id < LEVELS.length) {
      this.dom.btnNextLevel.classList.remove('hidden');
      this.dom.btnRestartGo.className = 'btn btn-secondary';
      this.dom.btnRestartGo.textContent = 'Улучшить звёзды';
    } else {
      this.dom.btnNextLevel.classList.add('hidden');
      this.dom.btnRestartGo.className = 'btn btn-primary';
      this.dom.btnRestartGo.textContent = 'Сыграть снова';
    }

    this.dom.btnChallenge.classList.add('hidden');
    this.dom.btnLevelsGo.classList.remove('hidden');

    this.renderer.renderEchoMapPreview(this.dom.echoMapCanvas, summary);
    this.showScreen(this.dom.screenGameOver);
  }

  buildEndlessMotivationLine(summary, bestScore, stateData) {
    if (this.activeDuel && !this.activeDuel.beaten) {
      const diff = this.activeDuel.targetScore + 1 - summary.score;
      return `До победы в вызове не хватило ${diff} очк.`;
    }

    const recordGap = bestScore - summary.score;
    if (recordGap > 0 && recordGap <= 5) {
      return `До нового рекорда не хватило ${recordGap} очк.`;
    }

    const maxBest = Math.max(stateData.bestClassic, stateData.bestDailyEver);
    if (!stateData.unlockedSkins.includes('titanium')) {
      const rem = Math.max(1, 10 - summary.score);
      return `До материала «Шлифованный титан» — рекорд 10 (ещё ${rem} очк.)`;
    }
    if (!stateData.unlockedSkins.includes('cobalt')) {
      const rem = Math.max(1, 15 - stateData.totalGrazes);
      return `Ещё ${rem} Graze до материала «Анодированный кобальт»`;
    }
    if (!stateData.unlockedSkins.includes('lacquer') && summary.mode === 'daily') {
      const rem = Math.max(1, 15 - summary.score);
      return `Ещё ${rem} очк. в «Вызове дня» до материала «Красный лак»`;
    }
    if (!stateData.unlockedSkins.includes('obsidian')) {
      const rem = Math.max(1, 25 - Math.max(maxBest, summary.score));
      return `До материала «Обсидиан» — рекорд 25 (ещё ${rem} очк.)`;
    }
    if (!stateData.unlockedSkins.includes('quartz')) {
      const done = storage.getCompletedLevelsCount();
      return `Кампания: пройдено ${done}/15 глав до материала «Кварцевый монолит»`;
    }

    return `Следующий ориентир: ${bestScore + 1} очк.`;
  }

  handleGameOver(summary) {
    this.state = STATE.GAMEOVER;
    this.input.setEnabled(false);
    audio.setSlowMo(false);
    this.lastRoundSummary = summary;

    audio.playGameOver();
    tg.hapticNotification('error');

    this.dom.hud.classList.add('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.dom.touchHint.classList.add('hidden');
    this.dom.goTitle.classList.remove('victory');
    this.dom.goStarsPill.classList.add('hidden');
    this.dom.btnNextLevel.classList.add('hidden');
    this.dom.btnRestartGo.className = 'btn btn-primary';
    this.dom.btnRestartGo.textContent = 'Заново';

    if (summary.mode === 'level') {
      const lvl = getLevelById(summary.levelId);
      const res = storage.recordLevelResult({
        levelId: summary.levelId,
        won: false,
        stars: 0,
        grazes: summary.grazes,
        usedSlowMo: summary.usedSlowMo
      });

      this.dom.goModeLabel.textContent = `УРОВЕНЬ ${lvl.id} • ${lvl.name.toUpperCase()}`;
      this.dom.goTitle.textContent = 'ПОПЫТКА ПРЕРВАНА';
      this.dom.goNewRecord.classList.add('hidden');
      this.dom.goScore.textContent = `${summary.beacons}/${lvl.targetBeacons}`;
      this.dom.goBeacons.textContent = `${summary.beacons}/${lvl.targetBeacons}`;
      this.dom.goGrazes.textContent = String(summary.grazes);
      this.dom.goThirdLabel.textContent = 'ЛУЧШИЙ';
      this.dom.goBest.textContent = `${res.bestStars}/3 ★`;

      if (res.newlyUnlocked.length > 0) {
        const names = res.newlyUnlocked.map((s) => `«${s.name}»`).join(', ');
        this.dom.goUnlockBanner.textContent = `Открыт новый материал: ${names}`;
        this.dom.goUnlockBanner.classList.remove('hidden');
      } else {
        this.dom.goUnlockBanner.classList.add('hidden');
      }

      if (summary.failReason) {
        this.dom.goMotivation.textContent = summary.failReason;
      } else if (
        lvl.requireShieldCharged &&
        summary.beacons >= lvl.targetBeacons &&
        summary.shieldsCharged < 1
      ) {
        this.dom.goMotivation.textContent = 'Не хватило заряда Эхо-щита (нужно 3 Graze)';
      } else if (
        lvl.requireNeedle &&
        summary.beacons >= lvl.targetBeacons &&
        summary.needleEyes < 1
      ) {
        this.dom.goMotivation.textContent = 'Для победы нужно выполнить 1 «Игольное ушко»';
      } else {
        const rem = Math.max(1, lvl.targetBeacons - summary.beacons);
        this.dom.goMotivation.textContent = `До завершения главы осталось собрать ${rem} маяк.`;
      }

      this.dom.btnChallenge.classList.add('hidden');
      this.dom.btnLevelsGo.classList.remove('hidden');
      this.renderer.renderEchoMapPreview(this.dom.echoMapCanvas, summary);
      this.showScreen(this.dom.screenGameOver);
      return;
    }

    const result = storage.recordGameResult({
      mode: summary.mode,
      score: summary.score,
      grazes: summary.grazes,
      dateStr: summary.dateStr,
      usedSlowMo: summary.usedSlowMo
    });

    const updatedState = storage.getState();

    this.dom.goModeLabel.textContent =
      summary.mode === 'daily' ? `ВЫЗОВ ДНЯ • ${summary.dateStr}` : 'НА РЕКОРД';
    this.dom.goTitle.textContent =
      this.activeDuel && this.activeDuel.beaten ? 'ВЫЗОВ ПОБИТ!' : 'ПЕТЛЯ ЗАМКНУЛАСЬ';
    if (this.activeDuel && this.activeDuel.beaten) {
      this.dom.goTitle.classList.add('victory');
    }

    this.dom.goScore.textContent = String(summary.score);
    this.dom.goBeacons.textContent = String(summary.beacons);
    this.dom.goGrazes.textContent = String(summary.grazes);
    this.dom.goThirdLabel.textContent = 'ЛУЧШИЙ';
    this.dom.goBest.textContent = String(result.bestScore);

    if (result.isNewRecord) {
      this.dom.goNewRecord.classList.remove('hidden');
    } else {
      this.dom.goNewRecord.classList.add('hidden');
    }

    if (result.newlyUnlocked.length > 0) {
      const names = result.newlyUnlocked.map((s) => `«${s.name}»`).join(', ');
      this.dom.goUnlockBanner.textContent = `Открыт новый материал: ${names}`;
      this.dom.goUnlockBanner.classList.remove('hidden');
    } else {
      this.dom.goUnlockBanner.classList.add('hidden');
    }

    this.dom.goMotivation.textContent = this.buildEndlessMotivationLine(
      summary,
      result.bestScore,
      updatedState
    );

    this.dom.btnChallenge.classList.remove('hidden');
    this.dom.btnLevelsGo.classList.add('hidden');
    this.dom.btnChallenge.textContent =
      this.activeDuel && this.activeDuel.beaten
        ? 'Отправить ответку'
        : 'Бросить вызов другу';

    this.renderer.renderEchoMapPreview(this.dom.echoMapCanvas, summary);
    this.showScreen(this.dom.screenGameOver);
  }

  buildDuelLink(summary) {
    if (!summary || summary.mode === 'level') return APP_LINK;
    const score = Math.max(1, summary.score);
    const param =
      summary.mode === 'daily'
        ? `d_${compactDateUTC(summary.dateStr)}_${score}`
        : `c_${score}`;
    return `${APP_LINK}?startapp=${param}`;
  }

  async sendDuelChallenge() {
    const summary = this.lastRoundSummary;
    if (!summary) return;

    const duelUrl = this.buildDuelLink(summary);
    const isReply = Boolean(this.activeDuel && this.activeDuel.beaten);
    const modeLabel =
      summary.mode === 'daily' ? `в Вызове дня (${summary.dateStr})` : 'в Эхо-петле 2.5D';

    const text = isReply
      ? `Твой счёт побит! Мой результат ${modeLabel}: ${summary.score}. Попробуй обойти:`
      : `Мой счёт ${modeLabel}: ${summary.score}. Сможешь побить на той же арене?`;

    if (tg.openTelegramShare(duelUrl, text)) {
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Эхо-петля — Вызов',
          text: `${text}\n${duelUrl}`
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`${text}\n${duelUrl}`);
        this.showToast('Ссылка-вызов скопирована');
        return;
      }
    } catch (_) {}

    this.showToast('Скопируйте ссылку: ' + duelUrl);
  }

  async shareEchoMap() {
    const summary = this.lastRoundSummary;
    if (!summary) return;

    const shareUrl = this.buildDuelLink(summary);
    let modeTitle = 'На рекорд';
    if (summary.mode === 'daily') {
      modeTitle = `Вызов дня (${summary.dateStr})`;
    } else if (summary.mode === 'level') {
      modeTitle = `Уровень ${summary.levelId} «${summary.levelName}» ${summary.won ? formatStars(summary.stars) : ''}`;
    }

    const shareText = `Эхо-петля 2.5D — ${modeTitle}\nСчёт: ${summary.score} | Маяки: ${summary.beacons} | Graze: ${summary.grazes}\nИграть: ${shareUrl}`;

    const blob = await this.renderer.generateEchoMapBlob(summary);
    if (blob) {
      const fileName = `echo-loop-25d-${summary.mode}-${summary.score}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: 'Эхо-петля 2.5D — Карта эха',
            text: shareText,
            files: [file]
          });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }

      try {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
      } catch (_) {}
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
        this.showToast('Карта сохранена, ссылка скопирована');
        return;
      }
    } catch (_) {}

    this.showToast('Карта эха сохранена в PNG');
  }

  showToast(message) {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.dom.toast.textContent = message;
    this.dom.toast.classList.remove('hidden');
    this.toastTimer = setTimeout(() => {
      this.dom.toast.classList.add('hidden');
    }, 2300);
  }

  updateHUD() {
    this.dom.hudScore.textContent = String(this.world.score);

    const playerCloneCount = this.world.echoes.filter((e) => !e.isSentry).length;
    this.dom.hudEchoes.textContent = `${playerCloneCount}/${this.world.getDynamicEchoCap()}`;
    this.dom.hudCombo.textContent = `x${this.world.combo}`;

    if (this.world.combo > 1) {
      this.dom.hudCombo.classList.add('active');
    } else {
      this.dom.hudCombo.classList.remove('active');
    }

    const comboRatio =
      this.world.comboTimer > 0
        ? Math.max(0, Math.min(1, this.world.comboTimer / CONFIG.comboWindow))
        : 0;
    this.dom.hudComboBar.style.width = `${(comboRatio * 100).toFixed(1)}%`;

    const charge = this.world.hasShield ? CONFIG.shieldGrazesRequired : this.world.shieldCharge;
    this.dom.hudShieldLabel.textContent = this.world.hasShield
      ? 'ЩИТ'
      : `${charge}/${CONFIG.shieldGrazesRequired}`;
    this.dom.hudShield.classList.toggle('ready', this.world.hasShield);

    for (let i = 0; i < this.dom.hudShieldSegs.length; i++) {
      this.dom.hudShieldSegs[i].classList.toggle('filled', i < charge);
    }

    if (this.activeMode === 'level' && this.world.levelConfig) {
      const lvl = this.world.levelConfig;
      const pct = Math.min(100, (this.world.beaconsCollected / Math.max(1, lvl.targetBeacons)) * 100);
      this.dom.hudCenterBar.style.width = `${pct.toFixed(1)}%`;

      let extraReq = '';
      if (lvl.requireShieldCharged && this.world.shieldsChargedTotal < 1) {
        extraReq = ' • ЩИТ 0/1';
      } else if (lvl.requireNeedle && this.world.needleEyesTotal < 1) {
        extraReq = ' • УШКО 0/1';
      }
      this.dom.hudCenterText.textContent = `МАЯКИ ${Math.min(this.world.beaconsCollected, lvl.targetBeacons)}/${lvl.targetBeacons}${extraReq}`;
    } else if (this.activeDuel) {
      const targetToBeat = this.activeDuel.targetScore + 1;
      const pct = Math.min(100, (this.world.score / Math.max(1, targetToBeat)) * 100);
      this.dom.hudCenterBar.style.width = `${pct.toFixed(1)}%`;

      if (this.activeDuel.beaten) {
        this.dom.hudCenterBox.classList.add('beaten');
        this.dom.hudCenterText.textContent = 'ЦЕЛЬ ПОБИТА!';
      } else {
        this.dom.hudCenterBox.classList.remove('beaten');
        this.dom.hudCenterText.textContent = `ЦЕЛЬ: ПОБИТЬ ${this.activeDuel.targetScore}`;
      }
    }
  }

  loop(now) {
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(0, rawDt), CONFIG.maxDeltaTime);
    const skinId = storage.getState().selectedSkin;

    if (this.state === STATE.PLAYING) {
      const wantsSlowMo = this.input.isReGripping();
      const bounds = this.world.getActiveBounds();
      this.input.setPerspectiveCompensation(this.renderer.camera.getInputYCompensation());
      this.input.update(dt, this.world.player, bounds, this.world.pillars);
      this.world.update(dt, wantsSlowMo, this.input.totalDragDistance);
      audio.setSlowMo(this.world.isSlowMo);
      this.updateHUD();
    } else {
      this.world.updateArenaSpring(dt);
      if (this.dom.screenMenu.classList.contains('active')) {
        renderHeroDiorama(this.dom.heroSphereCanvas, skinId, now);
      }
    }

    this.renderer.updateCamera(dt, this.world);
    this.renderer.render(this.world, skinId);

    requestAnimationFrame(this.loop);
  }
}

const app = new EchoLoopApp();
app.boot();
