class TelegramAdapter {
  constructor() {
    this.webapp = null;
    this.isTelegram = false;
  }

  init() {
    const wa = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
    const hasContext = Boolean(wa && typeof wa.initData === 'string' && wa.initData.length > 0);

    this.webapp = wa;
    this.isTelegram = hasContext;

    if (!wa) return;

    try {
      wa.ready();
    } catch (_) {
      // Игнорируем в обычном браузере
    }

    try {
      wa.expand();
    } catch (_) {
      // Игнорируем
    }

    try {
      if (typeof wa.disableVerticalSwipes === 'function') {
        if (!wa.isVersionAtLeast || wa.isVersionAtLeast('7.7')) {
          wa.disableVerticalSwipes();
        }
      }
    } catch (_) {
      // Не поддерживается клиентом
    }

    try {
      if (hasContext && typeof wa.requestFullscreen === 'function') {
        if (!wa.isVersionAtLeast || wa.isVersionAtLeast('8.0')) {
          wa.requestFullscreen();
        }
      }
    } catch (_) {
      // Fullscreen опционален
    }

    try {
      if (typeof wa.setHeaderColor === 'function') {
        wa.setHeaderColor('#0e1013');
      }
      if (typeof wa.setBackgroundColor === 'function') {
        wa.setBackgroundColor('#0e1013');
      }
    } catch (_) {
      // Игнорируем на старых клиентах
    }

    this.syncSafeArea();
    if (typeof wa.onEvent === 'function') {
      try {
        wa.onEvent('safeAreaChanged', () => this.syncSafeArea());
        wa.onEvent('contentSafeAreaChanged', () => this.syncSafeArea());
      } catch (_) {
        // События поддерживаются с Bot API 8.0+
      }
    }
  }

  syncSafeArea() {
    if (!this.webapp) return;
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
    try {
      this.webapp.HapticFeedback.impactOccurred(style);
    } catch (_) {
      // Игнорируем
    }
  }

  hapticNotification(type = 'error') {
    if (!this.isTelegram || !this.webapp || !this.webapp.HapticFeedback) return;
    try {
      this.webapp.HapticFeedback.notificationOccurred(type);
    } catch (_) {
      // Игнорируем
    }
  }

  hapticSelection() {
    if (!this.isTelegram || !this.webapp || !this.webapp.HapticFeedback) return;
    try {
      this.webapp.HapticFeedback.selectionChanged();
    } catch (_) {
      // Игнорируем
    }
  }
}

export const tg = new TelegramAdapter();
