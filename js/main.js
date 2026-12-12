import { APP_LINK, CONFIG, GUIDE_CARDS, SKINS } from './config.js';
import { getLang, setLang, t } from './i18n.js';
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
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
  </svg>
`;

const ICON_SOUND_OFF = `
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
    this.selectedStage = 1;
    this.postTutorialMode = 'classic';
    this.guideReturnScreen = null;
    this.currentModalScreen = null;

    this.activeDateStr = null;
    this.pendingDuel = null;
    this.activeDuel = null;
    this.lastRoundSummary = null;
    this.lastLevelRes = null;
    this.lastEndlessRes = null;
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

      levelsPanel: document.querySelector('#screen-levels .levels-panel'),
      levelsStarsSummary: document.getElementById('levels-stars-summary'),
      btnStage1: document.getElementById('btn-stage-1'),
      btnStage2: document.getElementById('btn-stage-2'),
      btnStage3: document.getElementById('btn-stage-3'),
      stageTabStars1: document.getElementById('stage-tab-stars-1'),
      stageTabStars2: document.getElementById('stage-tab-stars-2'),
      stageTabStars3: document.getElementById('stage-tab-stars-3'),
      stageBannerTitle: document.getElementById('stage-banner-title'),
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

      btnLangMenu: document.getElementById('btn-lang-menu'),
      btnLangPause: document.getElementById('btn-lang-pause'),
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

    this.currentModalScreen = this.dom.screenMenu;

    this.renderer = new Renderer(this.dom.canvas);
    this.world = new GameWorld({
      onCollect: ({ score, combo, beacons, isPurge, x, y }) =>
        this.handleCollect(score, combo, beacons, isPurge, x, y),
      onPurge: ({ x, y }) => this.handlePurge(x, y),
      onGraze: ({ score, shieldJustReady, x, y }) =>
        this.handleGraze(score, shieldJustReady, x, y),
      onNeedleEye: ({ score, x, y }) => this.handleNeedleEye(score, x, y),
      onShieldBreak: ({ x, y }) => this.handleShieldBreak(x, y),
      onExternalShift: (dx, dy) => this.input.applyExternalOffset(dx, dy),
      onBumperHit: ({ x, y }) => {
        audio.playBumperHit(this.getSpatial(x, y));
        tg.hapticImpact('medium');
      },
      onPortalWarp: ({ toX, toY }) => {
        this.input.teleportTo(toX, toY);
        audio.playPortalWarp(this.getSpatial(toX, toY));
        tg.hapticImpact('medium');
      },
      onBeamWarning: ({ x, y }) => {
        audio.playBeamWarning(this.getSpatial(x, y));
      },
      onPhaseChange: (phaseText) => this.showCallout(phaseText),
      onTutorialStep: () => {
        audio.playTutorialStep();
        tg.hapticSelection();
      },
      onTutorialComplete: () => this.handleTutorialComplete(),
      onLevelWin: (summary) => this.handleLevelWin(summary),
      onGameOver: (summary) => this.handleGameOver(summary)
    });

    this.input = new InputController(
      this.dom.canvas,
      () => {
        this.dom.touchHint.classList.add('hidden');
      },
      (action) => this.handleKeyboardShortcut(action)
    );

    this.loop = this.loop.bind(this);
  }

  async boot() {
    tg.init();
    const saved = await storage.load();

    setLang(saved.lang);
    audio.setMuted(saved.muted);
    this.renderer.setCamera25D(saved.camera25d, true);
    this.selectedLevelId = saved.unlockedLevel || 1;
    this.selectedStage = getLevelById(this.selectedLevelId).stage;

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
    this.applyLanguage();
    this.refreshMuteIcons();
    this.refreshCameraButtons();
    this.refreshHintsButtons();
    this.refreshMenuUI();
    this.syncTelegramNavigation();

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

    renderHeroDiorama(
      this.dom.heroSphereCanvas,
      storage.getState().selectedSkin,
      performance.now()
    );
  }

  applyLanguage() {
    document.title = t('appTitle');
    const nodes = document.querySelectorAll('[data-i18n]');
    for (const el of nodes) {
      const key = el.getAttribute('data-i18n');
      if (key) {
        el.textContent = t(key);
      }
    }

    const codeLabel = getLang().toUpperCase();
    this.dom.btnLangMenu.textContent = codeLabel;
    this.dom.btnLangPause.textContent = codeLabel;

    this.refreshHintsButtons();
    this.refreshMenuUI();

    const data = storage.getState();
    this.world.refreshLocalizedStrings(data.hintsEnabled);

    if (this.currentModalScreen === this.dom.screenLevels) {
      this.openLevelsScreen();
    } else if (this.currentModalScreen === this.dom.screenSkins) {
      this.openSkinsScreen();
    } else if (this.currentModalScreen === this.dom.screenGuide) {
      this.openGuideScreen(this.guideReturnScreen);
    } else if (this.currentModalScreen === this.dom.screenPause) {
      this.refreshPauseTexts();
    } else if (
      this.currentModalScreen === this.dom.screenGameOver &&
      this.lastRoundSummary
    ) {
      this.refreshGameOverTexts();
    }

    if (this.state === STATE.PLAYING || this.state === STATE.PAUSED) {
      this.refreshHudModeTitle();
      this.updateHUD();
    }
  }

  toggleLanguage() {
    const next = getLang() === 'ru' ? 'en' : 'ru';
    setLang(next);
    storage.setLanguage(next);
    audio.playUiTap();
    tg.hapticSelection();
    this.applyLanguage();
  }

  /**
   * Синхронизация нативной кнопки Telegram BackButton и защиты от случайного закрытия.
   */
  syncTelegramNavigation() {
    const activeRound = this.state === STATE.PLAYING || this.state === STATE.PAUSED;
    tg.setClosingConfirmation(activeRound);

    if (this.state === STATE.PLAYING && !this.currentModalScreen) {
      tg.setBackButton(true, () => this.pauseGame());
      return;
    }

    if (this.currentModalScreen === this.dom.screenGuide) {
      tg.setBackButton(true, () => this.closeGuideScreen());
      return;
    }

    if (this.state === STATE.PAUSED) {
      tg.setBackButton(true, () => this.resumeGame());
      return;
    }

    if (this.state === STATE.GAMEOVER) {
      tg.setBackButton(true, () => {
        if (this.lastRoundSummary && this.lastRoundSummary.mode === 'level') {
          this.returnToLevels();
        } else {
          this.returnToMenu();
        }
      });
      return;
    }

    if (
      this.currentModalScreen === this.dom.screenLevels ||
      this.currentModalScreen === this.dom.screenSkins ||
      this.currentModalScreen === this.dom.screenOnboarding
    ) {
      tg.setBackButton(true, () => this.returnToMenu());
      return;
    }

    tg.setBackButton(false, null);
  }

  handleKeyboardShortcut(action) {
    if (action === 'pause') {
      if (this.currentModalScreen === this.dom.screenGuide) {
        audio.playUiTap();
        this.closeGuideScreen();
      } else if (
        this.currentModalScreen === this.dom.screenLevels ||
        this.currentModalScreen === this.dom.screenSkins ||
        this.currentModalScreen === this.dom.screenOnboarding
      ) {
        audio.playUiTap();
        this.returnToMenu();
      } else if (this.state === STATE.PLAYING) {
        audio.playUiTap();
        this.pauseGame();
      } else if (this.state === STATE.PAUSED) {
        audio.playUiTap();
        this.resumeGame();
      } else if (this.state === STATE.GAMEOVER) {
        audio.playUiTap();
        if (this.lastRoundSummary && this.lastRoundSummary.mode === 'level') {
          this.returnToLevels();
        } else {
          this.returnToMenu();
        }
      }
      return;
    }

    if (action === 'restart') {
      if (this.state === STATE.GAMEOVER || this.state === STATE.PAUSED) {
        audio.playUiTap();
        this.restartCurrentMode();
      }
      return;
    }

    if (action === 'enter') {
      if (this.state === STATE.GAMEOVER && this.currentModalScreen === this.dom.screenGameOver) {
        audio.playUiTap();
        if (
          this.lastRoundSummary &&
          this.lastRoundSummary.mode === 'level' &&
          this.lastRoundSummary.won &&
          this.activeLevelId < LEVELS.length
        ) {
          const nextId = Math.min(LEVELS.length, this.activeLevelId + 1);
          this.selectedLevelId = nextId;
          this.startLevel(nextId);
        } else {
          this.restartCurrentMode();
        }
      }
    }
  }

  bindUI() {
    const unlockAudioOnce = () => audio.unlock();
    window.addEventListener('pointerdown', unlockAudioOnce, { once: true });
    window.addEventListener('keydown', unlockAudioOnce, { once: true });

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
      this.selectedStage = getLevelById(this.selectedLevelId).stage;
      this.openLevelsScreen();
    });

    for (const stId of [1, 2, 3]) {
      const btn = this.dom[`btnStage${stId}`];
      btn.addEventListener('click', () => {
        if (this.selectedStage === stId) return;
        audio.playUiTap();
        tg.hapticSelection();
        this.selectedStage = stId;
        const data = storage.getState();
        const firstInStage = (stId - 1) * 10 + 1;
        const lastInStage = stId * 10;
        if (this.selectedLevelId < firstInStage || this.selectedLevelId > lastInStage) {
          const candidate = Math.min(lastInStage, Math.max(firstInStage, data.unlockedLevel || 1));
          this.selectedLevelId = candidate;
        }
        this.openLevelsScreen();
      });
    }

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
      this.returnToMenu();
    });

    // Переключатель языка RU / EN
    this.dom.btnLangMenu.addEventListener('click', () => this.toggleLanguage());
    this.dom.btnLangPause.addEventListener('click', () => this.toggleLanguage());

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
      this.closeGuideScreen();
    });

    this.dom.btnReplayTutorial.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.postTutorialMode = 'classic';
      this.startTutorial();
    });

    this.dom.btnCloseOnboarding.addEventListener('click', () => {
      audio.playUiTap();
      this.returnToMenu();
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
      this.returnToMenu();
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
      this.selectedStage = getLevelById(nextId).stage;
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

  closeGuideScreen() {
    this.showScreen(this.guideReturnScreen || this.dom.screenMenu);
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
    this.showToast(next ? t('toastCam25D') : t('toastCam2D'));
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

    this.world.refreshLocalizedStrings(next);
    if (next && this.world && this.world.levelConfig && this.world.levelConfig.floorHint) {
      this.world.floorTextAlpha = 0.85;
    }
  }

  refreshHintsButtons() {
    const on = storage.getState().hintsEnabled;
    const label = on ? t('hintsShortOn') : t('hintsShortOff');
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
    this.currentModalScreen = targetScreen || null;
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
    this.syncTelegramNavigation();
  }

  refreshMenuUI() {
    const data = storage.getState();
    const completed = storage.getCompletedLevelsCount();
    const totalStars = storage.getTotalStars();
    const today = getTodayUTC();

    this.dom.menuLevelsProgress.textContent = `${completed}/${LEVELS.length}`;
    this.dom.menuTotalStars.textContent = `${totalStars} ★`;
    this.dom.menuBestClassic.textContent = String(data.bestClassic);
    this.dom.menuBestDaily.textContent = String(data.bestDaily);
    this.dom.menuClassicBadge.textContent =
      data.bestClassic > 0
        ? t('menuBestBadge', { score: data.bestClassic })
        : t('menuStartArrow');

    if (data.effectiveDailyStreak >= 1) {
      this.dom.menuDailyDate.textContent = t('menuStreakBadge', {
        n: data.effectiveDailyStreak,
        date: today
      });
      this.dom.menuDailyDate.classList.add('streak-active');
    } else {
      this.dom.menuDailyDate.textContent = today;
      this.dom.menuDailyDate.classList.remove('streak-active');
    }

    this.dom.menuSkinCount.textContent = `${data.unlockedSkins.length} / ${SKINS.length}`;
    renderHeroDiorama(this.dom.heroSphereCanvas, data.selectedSkin, performance.now());

    if (this.pendingDuel) {
      this.dom.duelInviteDesc.textContent =
        this.pendingDuel.mode === 'daily'
          ? t('duelInviteDaily', {
              date: this.pendingDuel.dateStr,
              score: this.pendingDuel.targetScore
            })
          : t('duelInviteClassic', { score: this.pendingDuel.targetScore });
      this.dom.duelInviteBanner.classList.remove('hidden');
    } else {
      this.dom.duelInviteBanner.classList.add('hidden');
    }
  }

  getStageStars(data, stageId) {
    const start = (stageId - 1) * 10 + 1;
    const end = stageId * 10;
    let sum = 0;
    for (let i = start; i <= end; i++) {
      sum += Number(data.levelStars[i]) || 0;
    }
    return sum;
  }

  openLevelsScreen() {
    const data = storage.getState();
    const totalStars = storage.getTotalStars();
    this.dom.levelsStarsSummary.textContent = t('levelsStarsSummary', {
      cur: totalStars,
      max: LEVELS.length * 3
    });

    if (!this.selectedStage) {
      this.selectedStage = getLevelById(this.selectedLevelId).stage;
    }

    // Обновляем 3 вкладки этапов и мягко переключаем палитру 2.5D-арены на фоне
    this.renderer.setPreviewStage(this.selectedStage);
    if (this.dom.levelsPanel) {
      this.dom.levelsPanel.setAttribute('data-stage', String(this.selectedStage));
    }
    this.dom.stageBannerTitle.textContent = t(`stage${this.selectedStage}FullName`);

    for (const stId of [1, 2, 3]) {
      const stBtn = this.dom[`btnStage${stId}`];
      const stStarsEl = this.dom[`stageTabStars${stId}`];
      stBtn.classList.toggle('active', stId === this.selectedStage);
      stStarsEl.textContent = `${this.getStageStars(data, stId)}/30 ★`;
    }

    this.dom.levelsGrid.innerHTML = '';
    const stageLevels = LEVELS.filter((l) => l.stage === this.selectedStage);

    for (const lvl of stageLevels) {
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
      st.textContent = unlocked ? formatStars(stars) : t('levelLockedTile');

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

    this.dom.lvlDetailNum.textContent = t('levelNumOf', {
      id: lvl.id,
      max: LEVELS.length
    });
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
      this.dom.btnLaunchLevel.textContent =
        stars >= 1 ? t('levelReplayBtn') : t('levelLaunchBtn');
    } else {
      this.dom.btnLaunchLevel.disabled = true;
      this.dom.btnLaunchLevel.style.opacity = '0.45';
      this.dom.btnLaunchLevel.textContent = t('levelLockedBtn', { prev: lvl.id - 1 });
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
        status.textContent = t('skinSelected');
      } else if (unlocked) {
        status.textContent = t('skinAvailable');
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

  refreshHudModeTitle() {
    if (this.activeMode === 'tutorial') {
      this.dom.hudMode.textContent = t('hudModeTutorial');
    } else if (this.activeMode === 'level') {
      const lvl = getLevelById(this.activeLevelId);
      this.dom.hudMode.textContent = t('hudModeLevel', {
        id: lvl.id,
        name: lvl.name.toUpperCase()
      });
    } else if (this.activeMode === 'daily') {
      this.dom.hudMode.textContent = t('hudModeDaily', { date: this.world.dateStr });
    } else {
      this.dom.hudMode.textContent = t('hudModeEndless');
    }
  }

  startTutorial() {
    this.activeMode = 'tutorial';
    this.activeDuel = null;
    const rect = this.renderer.resize();

    this.world.reset('tutorial', rect.width, rect.height, { hintsEnabled: true });
    this.input.reset(this.world.player.x, this.world.player.y);
    this.input.setEnabled(true);
    audio.setSlowMo(false);
    audio.updateAmbient(1, false);

    this.state = STATE.PLAYING;
    this.showScreen(null);

    this.dom.hud.classList.remove('hidden');
    this.refreshHudModeTitle();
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
    this.showToast(t('toastTutorialDone'));
    this.launchSelectedEndless(this.postTutorialMode || 'classic');
  }

  startLevel(levelId) {
    const lvl = getLevelById(levelId);
    this.selectedStage = lvl.stage;
    this.renderer.setPreviewStage(lvl.stage);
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
    audio.updateAmbient(1, true);

    this.state = STATE.PLAYING;
    this.showScreen(null);

    this.dom.hud.classList.remove('hidden');
    this.dom.btnSkipTutorial.classList.add('hidden');
    this.dom.hudEchoesBox.classList.remove('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.refreshHudModeTitle();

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
    this.renderer.setPreviewStage(1);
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
    const dailyGhost =
      this.activeMode === 'daily' ? storage.loadDailyGhost(this.activeDateStr) : null;

    const rect = this.renderer.resize();
    this.world.reset(this.activeMode, rect.width, rect.height, {
      customDateStr: this.activeDateStr,
      hintsEnabled: data.hintsEnabled,
      dailyGhost
    });

    if (
      data.hintsEnabled &&
      data.totalGames >= 2 &&
      !data.usedSlowMoEver &&
      !data.focusReminderShown
    ) {
      storage.markFocusReminderShown();
      this.world.showTacticalTip();
    }

    this.input.reset(this.world.player.x, this.world.player.y);
    this.input.setEnabled(true);
    audio.setSlowMo(false);
    audio.updateAmbient(1, true);

    this.state = STATE.PLAYING;
    this.showScreen(null);

    this.dom.hud.classList.remove('hidden');
    this.dom.btnSkipTutorial.classList.add('hidden');
    this.dom.hudEchoesBox.classList.remove('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.refreshHudModeTitle();

    if (data.hintsEnabled) {
      this.dom.touchHint.textContent = t('touchHintDefault');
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

  refreshPauseTexts() {
    if (this.activeMode === 'level') {
      const lvl = getLevelById(this.activeLevelId);
      this.dom.pauseNote.textContent = t('pauseNoteLevel', {
        id: lvl.id,
        name: lvl.name,
        goal: lvl.goalText
      });
      this.dom.btnExitPause.textContent = t('pauseExitLevelsBtn');
    } else {
      this.dom.pauseNote.textContent = t('pauseNoteDefault');
      this.dom.btnExitPause.textContent = t('pauseExitMenuBtn');
    }
  }

  pauseGame() {
    if (this.state !== STATE.PLAYING) return;
    this.state = STATE.PAUSED;
    this.input.setEnabled(false);
    audio.setSlowMo(false);
    audio.updateAmbient(1, false);
    this.refreshPauseTexts();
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
    audio.updateAmbient(1, false);
    this.dom.hud.classList.add('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.dom.touchHint.classList.add('hidden');
    this.openLevelsScreen();
  }

  returnToMenu() {
    this.state = STATE.MENU;
    this.input.setEnabled(false);
    audio.setSlowMo(false);
    audio.updateAmbient(1, false);
    this.dom.hud.classList.add('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.dom.touchHint.classList.add('hidden');
    this.renderer.setPreviewStage(1);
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
      this.showCallout(t('calloutDuelBeaten'));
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
      this.showCallout(t('calloutShieldReady'));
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
    this.showCallout(t('calloutNeedleEye'));
    this.checkDuelProgress(score);
  }

  handleShieldBreak(x, y) {
    audio.playShieldBreak(this.getSpatial(x, y));
    tg.hapticImpact('heavy');
    this.showCallout(t('calloutShieldBreak'));
  }

  refreshGameOverTexts() {
    const summary = this.lastRoundSummary;
    if (!summary) return;
    const updatedState = storage.getState();

    if (summary.mode === 'level' && summary.won && this.lastLevelRes) {
      const lvl = getLevelById(summary.levelId);
      const res = this.lastLevelRes;
      summary.levelName = lvl.name;

      this.dom.goModeLabel.textContent = t('levelFloorHeader', {
        id: lvl.id,
        name: lvl.name.toUpperCase()
      });
      this.dom.goTitle.textContent =
        lvl.id === LEVELS.length
          ? t('goTitleCampaignWon')
          : lvl.id % 10 === 0
          ? t('goTitleStageWon')
          : t('goTitleChapterWon');
      this.dom.goTitle.classList.add('victory');

      this.dom.goNewRecord.classList.add('hidden');
      this.dom.goStarsPill.textContent = formatStars(summary.stars);
      this.dom.goStarsPill.classList.remove('hidden');
      this.dom.goScore.textContent = String(summary.score);

      this.dom.goBeacons.textContent = `${summary.beacons}/${lvl.targetBeacons}`;
      this.dom.goGrazes.textContent = String(summary.grazes);
      this.dom.goThirdLabel.textContent = t('goMetricStars');
      this.dom.goBest.textContent = `${res.bestStars}/3 ★`;

      if (res.newlyUnlocked.length > 0) {
        const names = res.newlyUnlocked.map((s) => `«${s.name}»`).join(', ');
        this.dom.goUnlockBanner.textContent = t('goSkinUnlocked', { names });
        this.dom.goUnlockBanner.classList.remove('hidden');
      } else {
        this.dom.goUnlockBanner.classList.add('hidden');
      }

      if (summary.stars < 3) {
        const nextStarHint = summary.stars === 1 ? lvl.star2Desc : lvl.star3Desc;
        this.dom.goMotivation.textContent = t('motNextStar', {
          star: summary.stars + 1,
          desc: nextStarHint
        });
      } else if (lvl.id < LEVELS.length) {
        const nextLvl = getLevelById(lvl.id + 1);
        this.dom.goMotivation.textContent = t('motNextLevel', {
          id: nextLvl.id,
          name: nextLvl.name
        });
      } else {
        this.dom.goMotivation.textContent = t('motPerfectFinal');
      }

      if (lvl.id < LEVELS.length) {
        this.dom.btnNextLevel.classList.remove('hidden');
        this.dom.btnRestartGo.className = 'btn btn-secondary';
        this.dom.btnRestartGo.textContent = t('goImproveStarsBtn');
      } else {
        this.dom.btnNextLevel.classList.add('hidden');
        this.dom.btnRestartGo.className = 'btn btn-primary';
        this.dom.btnRestartGo.textContent = t('goPlayAgainBtn');
      }

      this.dom.btnChallenge.classList.add('hidden');
      this.dom.btnLevelsGo.classList.remove('hidden');
      this.renderer.renderEchoMapPreview(this.dom.echoMapCanvas, summary);
      return;
    }

    if (summary.mode === 'level' && !summary.won && this.lastLevelRes) {
      const lvl = getLevelById(summary.levelId);
      const res = this.lastLevelRes;
      summary.levelName = lvl.name;

      this.dom.goTitle.classList.remove('victory');
      this.dom.goStarsPill.classList.add('hidden');
      this.dom.btnNextLevel.classList.add('hidden');
      this.dom.btnRestartGo.className = 'btn btn-primary';
      this.dom.btnRestartGo.textContent = t('goRestartBtn');

      this.dom.goModeLabel.textContent = t('levelFloorHeader', {
        id: lvl.id,
        name: lvl.name.toUpperCase()
      });
      this.dom.goTitle.textContent = t('goTitleAttemptFailed');
      this.dom.goNewRecord.classList.add('hidden');
      this.dom.goScore.textContent = `${summary.beacons}/${lvl.targetBeacons}`;
      this.dom.goBeacons.textContent = `${summary.beacons}/${lvl.targetBeacons}`;
      this.dom.goGrazes.textContent = String(summary.grazes);
      this.dom.goThirdLabel.textContent = t('goMetricBest');
      this.dom.goBest.textContent = `${res.bestStars}/3 ★`;

      if (res.newlyUnlocked.length > 0) {
        const names = res.newlyUnlocked.map((s) => `«${s.name}»`).join(', ');
        this.dom.goUnlockBanner.textContent = t('goSkinUnlocked', { names });
        this.dom.goUnlockBanner.classList.remove('hidden');
      } else {
        this.dom.goUnlockBanner.classList.add('hidden');
      }

      if (this.world.failReasonKey) {
        this.dom.goMotivation.textContent = t(this.world.failReasonKey);
      } else if (
        lvl.requireShieldCharged &&
        summary.beacons >= lvl.targetBeacons &&
        summary.shieldsCharged < 1
      ) {
        this.dom.goMotivation.textContent = t('motNeedShield');
      } else if (
        lvl.requireNeedle &&
        summary.beacons >= lvl.targetBeacons &&
        summary.needleEyes < 1
      ) {
        this.dom.goMotivation.textContent = t('motNeedNeedle');
      } else {
        const rem = Math.max(1, lvl.targetBeacons - summary.beacons);
        this.dom.goMotivation.textContent = t('motBeaconsLeft', { rem });
      }

      this.dom.btnChallenge.classList.add('hidden');
      this.dom.btnLevelsGo.classList.remove('hidden');
      this.renderer.renderEchoMapPreview(this.dom.echoMapCanvas, summary);
      return;
    }

    if (this.lastEndlessRes) {
      const result = this.lastEndlessRes;
      this.dom.goTitle.classList.remove('victory');
      this.dom.goStarsPill.classList.add('hidden');
      this.dom.btnNextLevel.classList.add('hidden');
      this.dom.btnRestartGo.className = 'btn btn-primary';
      this.dom.btnRestartGo.textContent = t('goRestartBtn');

      this.dom.goModeLabel.textContent =
        summary.mode === 'daily'
          ? t('hudModeDaily', { date: summary.dateStr })
          : t('hudModeEndless');
      this.dom.goTitle.textContent =
        this.activeDuel && this.activeDuel.beaten
          ? t('goTitleDuelWon')
          : t('goTitleLoopClosed');
      if (this.activeDuel && this.activeDuel.beaten) {
        this.dom.goTitle.classList.add('victory');
      }

      this.dom.goScore.textContent = String(summary.score);
      this.dom.goBeacons.textContent = String(summary.beacons);
      this.dom.goGrazes.textContent = String(summary.grazes);
      this.dom.goThirdLabel.textContent = t('goMetricBest');
      this.dom.goBest.textContent = String(result.bestScore);

      if (result.isNewRecord) {
        this.dom.goNewRecord.classList.remove('hidden');
      } else {
        this.dom.goNewRecord.classList.add('hidden');
      }

      if (result.newlyUnlocked.length > 0) {
        const names = result.newlyUnlocked.map((s) => `«${s.name}»`).join(', ');
        this.dom.goUnlockBanner.textContent = t('goSkinUnlocked', { names });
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
          ? t('goReplyChallengeBtn')
          : t('goChallengeBtn');

      this.renderer.renderEchoMapPreview(this.dom.echoMapCanvas, summary);
    }
  }

  handleLevelWin(summary) {
    this.state = STATE.GAMEOVER;
    this.input.setEnabled(false);
    audio.setSlowMo(false);
    audio.updateAmbient(1, false);
    this.lastRoundSummary = summary;
    this.lastEndlessRes = null;

    audio.playLevelWin();
    tg.hapticNotification('success');

    this.dom.hud.classList.add('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.dom.touchHint.classList.add('hidden');

    this.lastLevelRes = storage.recordLevelResult({
      levelId: summary.levelId,
      won: true,
      stars: summary.stars,
      grazes: summary.grazes,
      usedSlowMo: summary.usedSlowMo
    });

    this.refreshGameOverTexts();
    this.showScreen(this.dom.screenGameOver);
  }

  buildEndlessMotivationLine(summary, bestScore, stateData) {
    if (this.activeDuel && !this.activeDuel.beaten) {
      const diff = this.activeDuel.targetScore + 1 - summary.score;
      return t('motDuelShort', { diff });
    }

    const recordGap = bestScore - summary.score;
    if (recordGap > 0 && recordGap <= 5) {
      return t('motRecordShort', { gap: recordGap });
    }

    const maxBest = Math.max(stateData.bestClassic, stateData.bestDailyEver);
    if (!stateData.unlockedSkins.includes('titanium')) {
      const rem = Math.max(1, 10 - summary.score);
      return t('motSkinTitanium', { rem });
    }
    if (!stateData.unlockedSkins.includes('cobalt')) {
      const rem = Math.max(1, 15 - stateData.totalGrazes);
      return t('motSkinCobalt', { rem });
    }
    if (!stateData.unlockedSkins.includes('lacquer') && summary.mode === 'daily') {
      const rem = Math.max(1, 15 - summary.score);
      return t('motSkinLacquerDaily', { rem });
    }
    if (!stateData.unlockedSkins.includes('obsidian')) {
      const rem = Math.max(1, 25 - Math.max(maxBest, summary.score));
      return t('motSkinObsidian', { rem });
    }
    if (!stateData.unlockedSkins.includes('quartz')) {
      const done = storage.getCompletedLevelsCount();
      return t('motSkinQuartz', { done: Math.min(10, done) });
    }
    if (!stateData.unlockedSkins.includes('bronze')) {
      const done = storage.getCompletedLevelsCount();
      return t('motSkinBronze', { done: Math.min(20, done) });
    }
    if (!stateData.unlockedSkins.includes('horizon')) {
      const done = storage.getCompletedLevelsCount();
      return t('motSkinHorizon', { done: Math.min(30, done) });
    }

    return t('motNextMilestone', { target: bestScore + 1 });
  }

  handleGameOver(summary) {
    this.state = STATE.GAMEOVER;
    this.input.setEnabled(false);
    audio.setSlowMo(false);
    audio.updateAmbient(1, false);
    this.lastRoundSummary = summary;

    audio.playGameOver();
    tg.hapticNotification('error');

    this.dom.hud.classList.add('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.dom.touchHint.classList.add('hidden');

    if (summary.mode === 'level') {
      this.lastEndlessRes = null;
      this.lastLevelRes = storage.recordLevelResult({
        levelId: summary.levelId,
        won: false,
        stars: 0,
        grazes: summary.grazes,
        usedSlowMo: summary.usedSlowMo
      });
      this.refreshGameOverTexts();
      this.showScreen(this.dom.screenGameOver);
      return;
    }

    this.lastLevelRes = null;
    this.lastEndlessRes = storage.recordGameResult({
      mode: summary.mode,
      score: summary.score,
      grazes: summary.grazes,
      dateStr: summary.dateStr,
      usedSlowMo: summary.usedSlowMo,
      ghostFlatPoints: summary.ghostFlatPoints,
      ghostStepSec: summary.ghostStepSec
    });

    this.refreshGameOverTexts();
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
      summary.mode === 'daily'
        ? t('shareDuelModeDaily', { date: summary.dateStr })
        : t('shareDuelModeEndless');

    const text = isReply
      ? t('shareDuelReplyText', { mode: modeLabel, score: summary.score })
      : t('shareDuelInviteText', { mode: modeLabel, score: summary.score });

    if (tg.openTelegramShare(duelUrl, text)) {
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: t('shareDuelTitle'),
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
        this.showToast(t('toastChallengeCopied'));
        return;
      }
    } catch (_) {}

    this.showToast(t('toastCopyPrompt', { url: duelUrl }));
  }

  async shareEchoMap() {
    const summary = this.lastRoundSummary;
    if (!summary) return;

    const shareUrl = this.buildDuelLink(summary);
    let modeTitle = t('shareMapModeEndless');
    if (summary.mode === 'daily') {
      modeTitle = t('shareMapModeDaily', { date: summary.dateStr });
    } else if (summary.mode === 'level') {
      const lvl = getLevelById(summary.levelId);
      modeTitle = t('shareMapModeLevel', {
        id: lvl.id,
        name: lvl.name,
        stars: summary.won ? formatStars(summary.stars) : ''
      });
    }

    const shareText = t('shareMapBody', {
      mode: modeTitle,
      score: summary.score,
      beacons: summary.beacons,
      grazes: summary.grazes,
      url: shareUrl
    });

    const blob = await this.renderer.generateEchoMapBlob(summary);
    if (blob) {
      const fileName = `echo-loop-25d-${summary.mode}-${summary.score}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: t('shareMapTitle'),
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
        this.showToast(t('toastMapSavedCopied'));
        return;
      }
    } catch (_) {}

    this.showToast(t('toastMapSaved'));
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
      ? t('hudShieldReady')
      : `${charge}/${CONFIG.shieldGrazesRequired}`;
    this.dom.hudShield.classList.toggle('ready', this.world.hasShield);

    for (let i = 0; i < this.dom.hudShieldSegs.length; i++) {
      this.dom.hudShieldSegs[i].classList.toggle('filled', i < charge);
    }

    if (this.activeMode === 'level' && this.world.levelConfig) {
      const lvl = this.world.levelConfig;
      const pct = Math.min(
        100,
        (this.world.beaconsCollected / Math.max(1, lvl.targetBeacons)) * 100
      );
      this.dom.hudCenterBar.style.width = `${pct.toFixed(1)}%`;

      let extraReq = '';
      if (lvl.requireShieldCharged && this.world.shieldsChargedTotal < 1) {
        extraReq = t('hudExtraShield');
      } else if (lvl.requireNeedle && this.world.needleEyesTotal < 1) {
        extraReq = t('hudExtraNeedle');
      }
      this.dom.hudCenterText.textContent = t('hudBeaconsGoal', {
        cur: Math.min(this.world.beaconsCollected, lvl.targetBeacons),
        max: lvl.targetBeacons,
        extra: extraReq
      });
    } else if (this.activeDuel) {
      const targetToBeat = this.activeDuel.targetScore + 1;
      const pct = Math.min(100, (this.world.score / Math.max(1, targetToBeat)) * 100);
      this.dom.hudCenterBar.style.width = `${pct.toFixed(1)}%`;

      if (this.activeDuel.beaten) {
        this.dom.hudCenterBox.classList.add('beaten');
        this.dom.hudCenterText.textContent = t('hudDuelBeaten');
      } else {
        this.dom.hudCenterBox.classList.remove('beaten');
        this.dom.hudCenterText.textContent = t('hudDuelGoal', {
          score: this.activeDuel.targetScore
        });
      }
    }
  }

  loop(now) {
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(0, rawDt), CONFIG.maxDeltaTime);
    const skinId = storage.getState().selectedSkin;

    this.renderer.monitorFrameTime(
      rawDt,
      this.state === STATE.PLAYING && this.world.hasStartedMoving
    );

    if (this.state === STATE.PLAYING) {
      const wantsSlowMo = this.input.isReGripping();
      const bounds = this.world.getActiveBounds();
      this.input.setPerspectiveCompensation(this.renderer.camera.getInputYCompensation());
      this.input.update(dt, this.world.player, bounds, this.world.getCollidablePillars());
      this.world.update(
        dt,
        wantsSlowMo,
        this.input.totalDragDistance,
        this.input.hasMovedInRound
      );
      audio.setSlowMo(this.world.isSlowMo);
      audio.updateAmbient(
        this.world.combo,
        this.world.hasStartedMoving && this.activeMode !== 'tutorial'
      );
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
