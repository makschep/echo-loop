import { expandCompactDate } from './rng.js';

class TelegramAdapter {
  constructor() {
    this.webapp = null;
    this.isTelegram = false;
    this.backHandler = null;
    this.backBound = false;
  }

  init() {
    const wa =
      typeof window !== 'undefined' && window.Telegram && window.Telegram.WebApp
        ? window.Telegram.WebApp
        : null;
    const hasContext = Boolean(wa && typeof wa.initData === 'string' && wa.initData.length > 0);

    this.webapp = wa;
    this.isTelegram = hasContext;

    if (!wa) return;

    try { wa.ready(); } catch (_) {}
    try { wa.expand(); } catch (_) {}

    try {
      if (typeof wa.disableVerticalSwipes === 'function') {
        if (!wa.isVersionAtLeast || wa.isVersionAtLeast('7.7')) {
          wa.disableVerticalSwipes();
        }
      }
    } catch (_) {}

    try {
      if (hasContext && typeof wa.requestFullscreen === 'function') {
        if (!wa.isVersionAtLeast || wa.isVersionAtLeast('8.0')) {
          wa.requestFullscreen();
        }
      }
    } catch (_) {}

    try {
      if (typeof wa.setHeaderColor === 'function') wa.setHeaderColor('#0d0f13');
      if (typeof wa.setBackgroundColor === 'function') wa.setBackgroundColor('#0d0f13');
    } catch (_) {}

    this.syncSafeArea();
    if (typeof wa.onEvent === 'function') {
      try {
        wa.onEvent('safeAreaChanged', () => this.syncSafeArea());
        wa.onEvent('contentSafeAreaChanged', () => this.syncSafeArea());
      } catch (_) {}
    }
  }

  syncSafeArea() {
    if (!this.webapp || typeof document === 'undefined') return;
    const root = document.documentElement;
    const safe = this.webapp.safeAreaInset || {};
    const contentSafe = this.webapp.contentSafeAreaInset || {};

    const top = (safe.top || 0) + (contentSafe.top || 0);
    const bottom = (safe.bottom || 0) + (contentSafe.bottom || 0);
    const left = (safe.left || 0) + (contentSafe.left || 0);
    const right = (safe.right || 0) + (contentSafe.right || 0);

    if (top > 0) root.style.setProperty('--safe-top', `${top}px`);
    if (bottom > 0) root.style.setProperty('--safe-bottom', `${bottom}px`);
    if (left > 0) root.style.setProperty('--safe-left', `${left}px`);
    if (right > 0) root.style.setProperty('--safe-right', `${right}px`);
  }

  getLanguageCode() {
    try {
      const code = this.webapp?.initDataUnsafe?.user?.language_code;
      return typeof code === 'string' && code.length > 0 ? code : null;
    } catch (_) {
      return null;
    }
  }

  setBackButton(visible, handler = null) {
    this.backHandler = visible && typeof handler === 'function' ? handler : null;
    if (!this.isTelegram || !this.webapp || !this.webapp.BackButton) return;
    if (typeof this.webapp.isVersionAtLeast === 'function' && !this.webapp.isVersionAtLeast('6.1')) {
      return;
    }

    try {
      if (!this.backBound && typeof this.webapp.BackButton.onClick === 'function') {
        this.backBound = true;
        this.webapp.BackButton.onClick(() => {
          if (typeof this.backHandler === 'function') {
            this.backHandler();
          }
        });
      }

      if (visible) {
        this.webapp.BackButton.show();
      } else {
        this.webapp.BackButton.hide();
      }
    } catch (_) {}
  }

  setClosingConfirmation(enabled) {
    if (!this.isTelegram || !this.webapp) return;
    if (typeof this.webapp.isVersionAtLeast === 'function' && !this.webapp.isVersionAtLeast('6.2')) {
      return;
    }

    try {
      if (enabled && typeof this.webapp.enableClosingConfirmation === 'function') {
        this.webapp.enableClosingConfirmation();
      } else if (!enabled && typeof this.webapp.disableClosingConfirmation === 'function') {
        this.webapp.disableClosingConfirmation();
      }
    } catch (_) {}
  }

  getStartParam() {
    try {
      const tgParam = this.webapp?.initDataUnsafe?.start_param;
      if (typeof tgParam === 'string' && tgParam.trim().length > 0) {
        return tgParam.trim();
      }
    } catch (_) {}

    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const urlParam = params.get('startapp') || params.get('tgWebAppStartParam');
        if (typeof urlParam === 'string' && urlParam.trim().length > 0) {
          return urlParam.trim();
        }
      }
    } catch (_) {}

    return null;
  }

  parseDuelStartParam() {
    const raw = this.getStartParam();
    if (!raw) return null;

    const dailyMatch = /^d_(\d{8})_(\d{1,6})$/.exec(raw);
    if (dailyMatch) {
      const dateStr = expandCompactDate(dailyMatch[1]);
      const targetScore = parseInt(dailyMatch[2], 10);
      if (dateStr && Number.isFinite(targetScore) && targetScore >= 0) {
        return {
          mode: 'daily',
          dateStr,
          targetScore,
          raw
        };
      }
    }

    const classicMatch = /^c_(\d{1,6})$/.exec(raw);
    if (classicMatch) {
      const targetScore = parseInt(classicMatch[1], 10);
      if (Number.isFinite(targetScore) && targetScore >= 0) {
        return {
          mode: 'classic',
          dateStr: null,
          targetScore,
          raw
        };
      }
    }

    return null;
  }

  openTelegramShare(url, text) {
    const shareLink = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    if (this.isTelegram && this.webapp && typeof this.webapp.openTelegramLink === 'function') {
      try {
        this.webapp.openTelegramLink(shareLink);
        return true;
      } catch (_) {
        return false;
      }
    }
    return false;
  }

  supportsCloudStorage() {
    if (!this.isTelegram || !this.webapp || !this.webapp.CloudStorage) return false;
    if (typeof this.webapp.isVersionAtLeast === 'function') {
      return this.webapp.isVersionAtLeast('6.9');
    }
    return false;
  }

  cloudGet(keys) {
    return new Promise((resolve) => {
      if (!this.supportsCloudStorage()) {
        resolve(null);
        return;
      }

      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(null);
        }
      }, 900);

      try {
        this.webapp.CloudStorage.getItems(keys, (err, values) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(err ? null : values || null);
        });
      } catch (_) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(null);
        }
      }
    });
  }

  cloudSet(key, value) {
    return new Promise((resolve) => {
      if (!this.supportsCloudStorage()) {
        resolve(false);
        return;
      }

      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(false);
        }
      }, 900);

      try {
        this.webapp.CloudStorage.setItem(key, String(value), (err, ok) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(!err && Boolean(ok));
        });
      } catch (_) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(false);
        }
      }
    });
  }

  hapticImpact(style = 'light') {
    if (!this.isTelegram || !this.webapp || !this.webapp.HapticFeedback) return;
    try { this.webapp.HapticFeedback.impactOccurred(style); } catch (_) {}
  }

  hapticNotification(type = 'error') {
    if (!this.isTelegram || !this.webapp || !this.webapp.HapticFeedback) return;
    try { this.webapp.HapticFeedback.notificationOccurred(type); } catch (_) {}
  }

  hapticSelection() {
    if (!this.isTelegram || !this.webapp || !this.webapp.HapticFeedback) return;
    try { this.webapp.HapticFeedback.selectionChanged(); } catch (_) {}
  }
}

export const tg = new TelegramAdapter();
