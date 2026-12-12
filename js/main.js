import { APP_LINK, CONFIG, SKINS } from './config.js';
import { compactDateUTC, getTodayUTC } from './rng.js';
import { tg } from './telegram.js';
import { storage } from './storage.js';
import { audio } from './audio.js';
import { InputController } from './input.js';
import { GameWorld } from './physics.js';
import { Renderer, renderSkinPreview } from './renderer.js';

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

class EchoLoopApp {
  constructor() {
    this.state = STATE.MENU;
    this.activeMode = 'classic';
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
      hudDuel: document.getElementById('hud-duel'),
      hudDuelText: document.getElementById('hud-duel-text'),
      hudDuelBar: document.getElementById('hud-duel-bar'),
      hudShield: document.getElementById('hud-shield'),
      hudShieldLabel: document.getElementById('hud-shield-label'),
      hudShieldSegs: Array.from(document.querySelectorAll('#hud-shield .shield-seg')),
      hudEchoes: document.getElementById('hud-echoes'),
      hudCallout: document.getElementById('hud-callout'),
      touchHint: document.getElementById('touch-hint'),

      screenMenu: document.getElementById('screen-menu'),
      screenSkins: document.getElementById('screen-skins'),
      screenPause: document.getElementById('screen-pause'),
      screenGameOver: document.getElementById('screen-gameover'),

      duelInviteBanner: document.getElementById('duel-invite-banner'),
      duelInviteDesc: document.getElementById('duel-invite-desc'),
      btnAcceptDuel: document.getElementById('btn-accept-duel'),
      btnDismissDuel: document.getElementById('btn-dismiss-duel'),

      heroSphereCanvas: document.getElementById('hero-sphere-canvas'),
      menuBestClassic: document.getElementById('menu-best-classic'),
      menuBestDaily: document.getElementById('menu-best-daily'),
      menuTotalGrazes: document.getElementById('menu-total-grazes'),
      menuDailyDate: document.getElementById('menu-daily-date'),
      menuSkinCount: document.getElementById('menu-skin-count'),
      skinsList: document.getElementById('skins-list'),

      goModeLabel: document.getElementById('go-mode-label'),
      goTitle: document.getElementById('go-title'),
      goNewRecord: document.getElementById('go-new-record'),
      goScore: document.getElementById('go-score'),
      goUnlockBanner: document.getElementById('go-unlock-banner'),
      echoMapCanvas: document.getElementById('echo-map-canvas'),
      goBeacons: document.getElementById('go-beacons'),
      goGrazes: document.getElementById('go-grazes'),
      goBest: document.getElementById('go-best'),
      goMotivation: document.getElementById('go-motivation'),

      btnMuteMenu: document.getElementById('btn-mute-menu'),
      btnMutePause: document.getElementById('btn-mute-pause'),
      btnPlayClassic: document.getElementById('btn-play-classic'),
      btnPlayDaily: document.getElementById('btn-play-daily'),
      btnOpenSkins: document.getElementById('btn-open-skins'),
      btnCloseSkins: document.getElementById('btn-close-skins'),
      btnPause: document.getElementById('btn-pause'),
      btnResume: document.getElementById('btn-resume'),
      btnRestartPause: document.getElementById('btn-restart-pause'),
      btnExitPause: document.getElementById('btn-exit-pause'),
      btnRestartGo: document.getElementById('btn-restart-go'),
      btnChallenge: document.getElementById('btn-challenge'),
      btnShare: document.getElementById('btn-share'),
      btnMenuGo: document.getElementById('btn-menu-go'),

      toast: document.getElementById('toast')
    };

    this.renderer = new Renderer(this.dom.canvas);
    this.world = new GameWorld({
      onCollect: ({ score, combo, beacons, isPurge }) =>
        this.handleCollect(score, combo, beacons, isPurge),
      onPurge: () => this.handlePurge(),
      onGraze: ({ score, shieldJustReady }) => this.handleGraze(score, shieldJustReady),
      onNeedleEye: ({ score }) => this.handleNeedleEye(score),
      onShieldBreak: () => this.handleShieldBreak(),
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

    renderSkinPreview(this.dom.heroSphereCanvas, storage.getState().selectedSkin);
  }

  bindUI() {
    const unlockAudioOnce = () => audio.unlock();
    window.addEventListener('pointerdown', unlockAudioOnce, { once: true });

    this.dom.btnAcceptDuel.addEventListener('click', () => {
      if (!this.pendingDuel) return;
      audio.playUiTap();
      tg.hapticImpact('medium');
      this.startGame(this.pendingDuel.mode, this.pendingDuel);
    });

    this.dom.btnDismissDuel.addEventListener('click', () => {
      audio.playUiTap();
      this.pendingDuel = null;
      this.dom.duelInviteBanner.classList.add('hidden');
    });

    this.dom.btnPlayClassic.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      const duelForMode =
        this.pendingDuel && this.pendingDuel.mode === 'classic' ? this.pendingDuel : null;
      this.startGame('classic', duelForMode);
    });

    this.dom.btnPlayDaily.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      const today = getTodayUTC();
      const duelForMode =
        this.pendingDuel &&
        this.pendingDuel.mode === 'daily' &&
        this.pendingDuel.dateStr === today
          ? this.pendingDuel
          : null;
      this.startGame('daily', duelForMode);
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
      this.startGame(this.activeMode, this.activeDuel);
    });

    this.dom.btnExitPause.addEventListener('click', () => {
      audio.playUiTap();
      this.returnToMenu();
    });

    this.dom.btnRestartGo.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.startGame(this.activeMode, this.activeDuel);
    });

    this.dom.btnChallenge.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.sendDuelChallenge();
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
    this.dom.menuBestClassic.textContent = String(data.bestClassic);
    this.dom.menuBestDaily.textContent = String(data.bestDaily);
    this.dom.menuTotalGrazes.textContent = String(data.totalGrazes);
    this.dom.menuDailyDate.textContent = getTodayUTC();
    this.dom.menuSkinCount.textContent = `${data.unlockedSkins.length} / ${SKINS.length}`;
    renderSkinPreview(this.dom.heroSphereCanvas, data.selectedSkin);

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

  startGame(mode, duelInfo = null) {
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

    const rect = this.renderer.resize();
    this.world.reset(this.activeMode, rect.width, rect.height, this.activeDateStr);
    this.input.reset(this.world.player.x, this.world.player.y);
    this.input.setEnabled(true);
    audio.setSlowMo(false);

    this.state = STATE.PLAYING;
    this.showScreen(null);

    this.dom.hud.classList.remove('hidden');
    this.dom.hudCallout.classList.add('hidden');
    this.dom.hudMode.textContent =
      this.activeMode === 'daily' ? `ВЫЗОВ ДНЯ • ${this.world.dateStr}` : 'КЛАССИКА';
    this.dom.touchHint.classList.remove('hidden');

    if (this.activeDuel) {
      this.dom.hudDuel.classList.remove('hidden', 'beaten');
    } else {
      this.dom.hudDuel.classList.add('hidden');
    }

    this.updateHUD();
    this.lastFrameTime = performance.now();
  }

  pauseGame() {
    if (this.state !== STATE.PLAYING) return;
    this.state = STATE.PAUSED;
    this.input.setEnabled(false);
    audio.setSlowMo(false);
    this.showScreen(this.dom.screenPause);
  }

  resumeGame() {
    if (this.state !== STATE.PAUSED) return;
    this.state = STATE.PLAYING;
    this.input.setEnabled(true);
    this.showScreen(null);
    this.lastFrameTime = performance.now();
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
    }, 1500);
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

  handleCollect(score, combo, beacons, isPurge) {
    if (!isPurge) {
      audio.playCollect(combo, beacons);
      tg.hapticImpact(combo >= 3 ? 'medium' : 'light');
    }
    this.checkDuelProgress(score);
  }

  handlePurge() {
    audio.playPurge();
    tg.hapticImpact('heavy');
  }

  handleGraze(score, shieldJustReady) {
    if (shieldJustReady) {
      audio.playShieldReady();
      tg.hapticImpact('medium');
      this.showCallout('ЭХО-ЩИТ ЗАРЯЖЕН');
    } else {
      audio.playGraze();
      tg.hapticImpact('light');
    }
    this.checkDuelProgress(score);
  }

  handleNeedleEye(score) {
    audio.playNeedleEye();
    tg.hapticImpact('medium');
    setTimeout(() => tg.hapticImpact('light'), 75);
    this.showCallout('+5 ИГОЛЬНОЕ УШКО');
    this.checkDuelProgress(score);
  }

  handleShieldBreak() {
    audio.playShieldBreak();
    tg.hapticImpact('heavy');
    this.showCallout('ЩИТ ПОГЛОТИЛ УДАР');
  }

  buildMotivationLine(summary, bestScore, stateData) {
    // 1. В режиме дуэли, если цель ещё не побита
    if (this.activeDuel && !this.activeDuel.beaten) {
      const diff = this.activeDuel.targetScore + 1 - summary.score;
      return `До победы в вызове не хватило ${diff} очк.`;
    }

    // 2. Если до собственного рекорда осталось совсем чуть-чуть (1..5 очк.)
    const recordGap = bestScore - summary.score;
    if (recordGap > 0 && recordGap <= 5) {
      return `До нового рекорда не хватило ${recordGap} очк.`;
    }

    // 3. Ближайший закрытый материал сферы
    const maxBest = Math.max(stateData.bestClassic, stateData.bestDailyEver);
    if (!stateData.unlockedSkins.includes('titanium')) {
      const rem = Math.max(1, 10 - summary.score);
      return `До материала «Шлифованный титан» — наберите 10 (осталось ${rem} очк.)`;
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
      return `До материала «Обсидиан» — рекорд 25 (осталось ${rem} очк.)`;
    }
    if (!stateData.unlockedSkins.includes('lacquer')) {
      return 'Наберите 15+ в «Вызове дня», чтобы открыть «Красный лак»';
    }

    return `Все материалы открыты • Следующий ориентир: ${bestScore + 1} очк.`;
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

    const result = storage.recordGameResult({
      mode: summary.mode,
      score: summary.score,
      grazes: summary.grazes,
      dateStr: summary.dateStr
    });

    const updatedState = storage.getState();

    this.dom.goModeLabel.textContent =
      summary.mode === 'daily' ? `ВЫЗОВ ДНЯ • ${summary.dateStr}` : 'КЛАССИКА';
    this.dom.goTitle.textContent =
      this.activeDuel && this.activeDuel.beaten ? 'ВЫЗОВ ПОБИТ!' : 'ПЕТЛЯ ЗАМКНУЛАСЬ';
    this.dom.goScore.textContent = String(summary.score);
    this.dom.goBeacons.textContent = String(summary.beacons);
    this.dom.goGrazes.textContent = String(summary.grazes);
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

    this.dom.goMotivation.textContent = this.buildMotivationLine(
      summary,
      result.bestScore,
      updatedState
    );

    this.dom.btnChallenge.textContent =
      this.activeDuel && this.activeDuel.beaten
        ? 'Отправить ответку'
        : 'Бросить вызов другу';

    this.renderer.renderEchoMapPreview(this.dom.echoMapCanvas, summary);
    this.showScreen(this.dom.screenGameOver);
  }

  buildDuelLink(summary) {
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
      summary.mode === 'daily' ? `в Вызове дня (${summary.dateStr})` : 'в Эхо-петле';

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
          text: `${text}
${duelUrl}`
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`${text}
${duelUrl}`);
        this.showToast('Ссылка-вызов скопирована');
        return;
      }
    } catch (_) {
      // Clipboard API недоступен
    }

    this.showToast('Скопируйте ссылку: ' + duelUrl);
  }

  async shareEchoMap() {
    const summary = this.lastRoundSummary;
    if (!summary) return;

    const duelUrl = this.buildDuelLink(summary);
    const modeTitle =
      summary.mode === 'daily' ? `Вызов дня (${summary.dateStr})` : 'Классика';
    const shareText = `Эхо-петля — ${modeTitle}
Счёт: ${summary.score} | Маяки: ${summary.beacons} | Graze: ${summary.grazes}
Побить мой счёт: ${duelUrl}`;

    const blob = await this.renderer.generateEchoMapBlob(summary);
    if (blob) {
      const fileName = `echo-loop-${summary.mode}-${summary.score}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: 'Эхо-петля — Карта эха',
            text: shareText,
            files: [file]
          });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }

      // Fallback: скачивание PNG-карточки + копирование текста с ссылкой
      try {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
      } catch (_) {
        // Игнорируем блокировку скачивания в отдельных встроенных WebView
      }
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
        this.showToast('Карта сохранена, ссылка скопирована');
        return;
      }
    } catch (_) {
      // Clipboard API недоступен
    }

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
    }, 2400);
  }

  updateHUD() {
    this.dom.hudScore.textContent = String(this.world.score);
    this.dom.hudEchoes.textContent = `${this.world.echoes.length}/${this.world.getDynamicEchoCap()}`;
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

    // Обновление сегментированного индикатора Эхо-щита (0/3 .. 2/3 .. ЩИТ)
    const charge = this.world.hasShield ? CONFIG.shieldGrazesRequired : this.world.shieldCharge;
    this.dom.hudShieldLabel.textContent = this.world.hasShield
      ? 'ЩИТ'
      : `${charge}/${CONFIG.shieldGrazesRequired}`;
    this.dom.hudShield.classList.toggle('ready', this.world.hasShield);

    for (let i = 0; i < this.dom.hudShieldSegs.length; i++) {
      this.dom.hudShieldSegs[i].classList.toggle('filled', i < charge);
    }

    // Обновление прогресса дуэли
    if (this.activeDuel) {
      const targetToBeat = this.activeDuel.targetScore + 1;
      const pct = Math.min(100, (this.world.score / Math.max(1, targetToBeat)) * 100);
      this.dom.hudDuelBar.style.width = `${pct.toFixed(1)}%`;

      if (this.activeDuel.beaten) {
        this.dom.hudDuel.classList.add('beaten');
        this.dom.hudDuelText.textContent = 'ЦЕЛЬ ПОБИТА!';
      } else {
        this.dom.hudDuel.classList.remove('beaten');
        this.dom.hudDuelText.textContent = `ЦЕЛЬ: ПОБИТЬ ${this.activeDuel.targetScore}`;
      }
    }
  }

  loop(now) {
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(0, rawDt), CONFIG.maxDeltaTime);

    if (this.state === STATE.PLAYING) {
      const wantsSlowMo = this.input.isReGripping();
      this.input.update(dt, this.world.player, this.world.width, this.world.height);
      this.world.update(dt, wantsSlowMo);
      audio.setSlowMo(this.world.isSlowMo);
      this.updateHUD();
    } else {
      this.world.updateArenaSpring(dt);
    }

    const skinId = storage.getState().selectedSkin;
    this.renderer.render(this.world, skinId);

    requestAnimationFrame(this.loop);
  }
}

const app = new EchoLoopApp();
app.boot();
