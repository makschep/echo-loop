import { CONFIG, SKINS } from './config.js';
import { getTodayUTC } from './rng.js';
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
    this.lastRoundSummary = null;
    this.lastFrameTime = 0;
    this.toastTimer = null;

    this.dom = {
      canvas: document.getElementById('game-canvas'),
      hud: document.getElementById('hud'),
      hudMode: document.getElementById('hud-mode'),
      hudScore: document.getElementById('hud-score'),
      hudCombo: document.getElementById('hud-combo'),
      hudComboBar: document.getElementById('hud-combo-bar'),
      hudEchoes: document.getElementById('hud-echoes'),
      touchHint: document.getElementById('touch-hint'),

      screenMenu: document.getElementById('screen-menu'),
      screenSkins: document.getElementById('screen-skins'),
      screenPause: document.getElementById('screen-pause'),
      screenGameOver: document.getElementById('screen-gameover'),

      heroSphereCanvas: document.getElementById('hero-sphere-canvas'),
      menuBestClassic: document.getElementById('menu-best-classic'),
      menuBestDaily: document.getElementById('menu-best-daily'),
      menuTotalGrazes: document.getElementById('menu-total-grazes'),
      menuDailyDate: document.getElementById('menu-daily-date'),
      menuSkinCount: document.getElementById('menu-skin-count'),
      skinsList: document.getElementById('skins-list'),

      goModeLabel: document.getElementById('go-mode-label'),
      goNewRecord: document.getElementById('go-new-record'),
      goScore: document.getElementById('go-score'),
      goUnlockBanner: document.getElementById('go-unlock-banner'),
      echoMapCanvas: document.getElementById('echo-map-canvas'),
      goBeacons: document.getElementById('go-beacons'),
      goGrazes: document.getElementById('go-grazes'),
      goBest: document.getElementById('go-best'),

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
      btnShare: document.getElementById('btn-share'),
      btnMenuGo: document.getElementById('btn-menu-go'),

      toast: document.getElementById('toast')
    };

    this.renderer = new Renderer(this.dom.canvas);
    this.world = new GameWorld({
      onCollect: ({ combo, isPurge }) => this.handleCollect(combo, isPurge),
      onPurge: () => this.handlePurge(),
      onGraze: () => this.handleGraze(),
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

    // Подготавливаем спокойный фоновый мир под меню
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

    this.dom.btnPlayClassic.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.startGame('classic');
    });

    this.dom.btnPlayDaily.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.startGame('daily');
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
      this.startGame(this.activeMode);
    });

    this.dom.btnExitPause.addEventListener('click', () => {
      audio.playUiTap();
      this.returnToMenu();
    });

    this.dom.btnRestartGo.addEventListener('click', () => {
      audio.playUiTap();
      tg.hapticImpact('light');
      this.startGame(this.activeMode);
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

  startGame(mode) {
    this.activeMode = mode === 'daily' ? 'daily' : 'classic';
    const rect = this.renderer.resize();

    this.world.reset(this.activeMode, rect.width, rect.height);
    this.input.reset(this.world.player.x, this.world.player.y);
    this.input.setEnabled(true);

    this.state = STATE.PLAYING;
    this.showScreen(null);

    this.dom.hud.classList.remove('hidden');
    this.dom.hudMode.textContent =
      this.activeMode === 'daily' ? `ВЫЗОВ ДНЯ • ${this.world.dateStr}` : 'КЛАССИКА';
    this.dom.touchHint.classList.remove('hidden');

    this.updateHUD();
    this.lastFrameTime = performance.now();
  }

  pauseGame() {
    if (this.state !== STATE.PLAYING) return;
    this.state = STATE.PAUSED;
    this.input.setEnabled(false);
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
    this.dom.hud.classList.add('hidden');
    this.dom.touchHint.classList.add('hidden');
    this.refreshMenuUI();
    this.showScreen(this.dom.screenMenu);
  }

  handleCollect(combo, isPurge) {
    if (!isPurge) {
      audio.playCollect(combo);
      tg.hapticImpact(combo >= 3 ? 'medium' : 'light');
    }
  }

  handlePurge() {
    audio.playPurge();
    tg.hapticImpact('heavy');
  }

  handleGraze() {
    audio.playGraze();
    tg.hapticImpact('light');
  }

  handleGameOver(summary) {
    this.state = STATE.GAMEOVER;
    this.input.setEnabled(false);
    this.lastRoundSummary = summary;

    audio.playGameOver();
    tg.hapticNotification('error');

    this.dom.hud.classList.add('hidden');
    this.dom.touchHint.classList.add('hidden');

    const result = storage.recordGameResult({
      mode: summary.mode,
      score: summary.score,
      grazes: summary.grazes,
      dateStr: summary.dateStr
    });

    this.dom.goModeLabel.textContent =
      summary.mode === 'daily' ? `ВЫЗОВ ДНЯ • ${summary.dateStr}` : 'КЛАССИКА';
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

    this.renderer.renderEchoMapPreview(this.dom.echoMapCanvas, summary);
    this.showScreen(this.dom.screenGameOver);
  }

  async shareEchoMap() {
    const summary = this.lastRoundSummary;
    if (!summary) return;

    const modeTitle =
      summary.mode === 'daily' ? `Вызов дня (${summary.dateStr})` : 'Классика';
    const shareText = `Эхо-петля — ${modeTitle}\nСчёт: ${summary.score} | Маяки: ${summary.beacons} | Graze: ${summary.grazes}`;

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

      // Fallback: скачивание PNG-карточки + копирование текста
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
        this.showToast('Карта сохранена, результат скопирован');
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
    this.dom.hudEchoes.textContent = String(this.world.echoes.length);
    this.dom.hudCombo.textContent = `x${this.world.combo}`;

    if (this.world.combo > 1) {
      this.dom.hudCombo.classList.add('active');
    } else {
      this.dom.hudCombo.classList.remove('active');
    }

    const ratio =
      this.world.comboTimer > 0
        ? Math.max(0, Math.min(1, this.world.comboTimer / CONFIG.comboWindow))
        : 0;
    this.dom.hudComboBar.style.width = `${(ratio * 100).toFixed(1)}%`;
  }

  loop(now) {
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(0, rawDt), CONFIG.maxDeltaTime);

    if (this.state === STATE.PLAYING) {
      this.input.update(dt, this.world.player, this.world.width, this.world.height);
      this.world.update(dt);
      this.updateHUD();
    }

    const skinId = storage.getState().selectedSkin;
    this.renderer.render(this.world, skinId);

    requestAnimationFrame(this.loop);
  }
}

const app = new EchoLoopApp();
app.boot();
