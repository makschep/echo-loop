import { SKINS, getSkinById } from './config.js';
import { detectDefaultLang } from './i18n.js';
import { LEVELS } from './levels.js';
import { diffDaysUTC, getTodayUTC } from './rng.js';
import { tg } from './telegram.js';

const LOCAL_KEY = 'echo_loop_save_v1';
const CLOUD_KEY = 'echo_loop_save_v1';
const DAILY_GHOST_LOCAL_KEY = 'echo_loop_daily_ghost_v1';

function createDefaultState() {
  return {
    bestClassic: 0,
    bestDaily: 0,
    dailyDate: getTodayUTC(),
    bestDailyEver: 0,
    dailyStreak: 0,
    lastDailyDate: '',
    totalGrazes: 0,
    totalGames: 0,
    selectedSkin: 'ceramic',
    unlockedSkins: ['ceramic'],
    muted: false,
    hintsEnabled: true,
    camera25d: true,
    lang: null,
    onboardingDone: false,
    usedSlowMoEver: false,
    focusReminderShown: false,
    unlockedLevel: 1,
    levelStars: {}
  };
}

class StorageManager {
  constructor() {
    this.state = createDefaultState();
  }

  parseRaw(raw) {
    if (!raw || typeof raw !== 'string') return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  mergeStates(a, b) {
    const today = getTodayUTC();
    const base = createDefaultState();
    const s1 = { ...base, ...(a || {}) };
    const s2 = { ...base, ...(b || {}) };

    const daily1 = s1.dailyDate === today ? Number(s1.bestDaily) || 0 : 0;
    const daily2 = s2.dailyDate === today ? Number(s2.bestDaily) || 0 : 0;

    // Выбор наиболее свежего дневного стрика между локальным и облачным сейвом
    let chosenLastDaily = s1.lastDailyDate || '';
    let chosenStreak = Number(s1.dailyStreak) || 0;
    if (s2.lastDailyDate) {
      if (!chosenLastDaily || s2.lastDailyDate > chosenLastDaily) {
        chosenLastDaily = s2.lastDailyDate;
        chosenStreak = Number(s2.dailyStreak) || 0;
      } else if (s2.lastDailyDate === chosenLastDaily) {
        chosenStreak = Math.max(chosenStreak, Number(s2.dailyStreak) || 0);
      }
    }

    const unlockedSet = new Set([
      'ceramic',
      ...(Array.isArray(s1.unlockedSkins) ? s1.unlockedSkins : []),
      ...(Array.isArray(s2.unlockedSkins) ? s2.unlockedSkins : [])
    ]);

    const mergedStars = {};
    const stars1 = s1.levelStars && typeof s1.levelStars === 'object' ? s1.levelStars : {};
    const stars2 = s2.levelStars && typeof s2.levelStars === 'object' ? s2.levelStars : {};
    for (let i = 1; i <= LEVELS.length; i++) {
      const v = Math.max(Number(stars1[i]) || 0, Number(stars2[i]) || 0);
      if (v > 0) mergedStars[i] = Math.min(3, v);
    }

    let highestUnlocked = Math.max(
      1,
      Number(s1.unlockedLevel) || 1,
      Number(s2.unlockedLevel) || 1
    );
    for (let i = 1; i < LEVELS.length; i++) {
      if ((mergedStars[i] || 0) >= 1) {
        highestUnlocked = Math.max(highestUnlocked, i + 1);
      }
    }
    highestUnlocked = Math.min(LEVELS.length, highestUnlocked);

    const savedLang = s2.lang || s1.lang || null;
    const resolvedLang =
      savedLang === 'en' || savedLang === 'ru'
        ? savedLang
        : detectDefaultLang(tg.getLanguageCode());

    const merged = {
      bestClassic: Math.max(Number(s1.bestClassic) || 0, Number(s2.bestClassic) || 0),
      bestDaily: Math.max(daily1, daily2),
      dailyDate: today,
      bestDailyEver: Math.max(
        Number(s1.bestDailyEver) || 0,
        Number(s2.bestDailyEver) || 0,
        daily1,
        daily2
      ),
      dailyStreak: chosenStreak,
      lastDailyDate: chosenLastDaily,
      totalGrazes: Math.max(Number(s1.totalGrazes) || 0, Number(s2.totalGrazes) || 0),
      totalGames: Math.max(Number(s1.totalGames) || 0, Number(s2.totalGames) || 0),
      selectedSkin: s2.selectedSkin || s1.selectedSkin || 'ceramic',
      unlockedSkins: Array.from(unlockedSet),
      muted: Boolean(s2.muted ?? s1.muted),
      hintsEnabled: Boolean(s2.hintsEnabled ?? s1.hintsEnabled ?? true),
      camera25d: Boolean(s2.camera25d ?? s1.camera25d ?? true),
      lang: resolvedLang,
      onboardingDone: Boolean(s1.onboardingDone || s2.onboardingDone),
      usedSlowMoEver: Boolean(s1.usedSlowMoEver || s2.usedSlowMoEver),
      focusReminderShown: Boolean(s1.focusReminderShown || s2.focusReminderShown),
      unlockedLevel: highestUnlocked,
      levelStars: mergedStars
    };

    for (const skin of SKINS) {
      if (skin.isUnlocked(merged) && !merged.unlockedSkins.includes(skin.id)) {
        merged.unlockedSkins.push(skin.id);
      }
    }

    if (!merged.unlockedSkins.includes(merged.selectedSkin)) {
      merged.selectedSkin = 'ceramic';
    } else {
      merged.selectedSkin = getSkinById(merged.selectedSkin).id;
    }

    return merged;
  }

  async load() {
    let localData = null;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localData = this.parseRaw(window.localStorage.getItem(LOCAL_KEY));
      }
    } catch (_) {
      localData = null;
    }

    this.state = this.mergeStates(null, localData);

    const cloudItems = await tg.cloudGet([CLOUD_KEY]);
    if (cloudItems && cloudItems[CLOUD_KEY]) {
      const cloudData = this.parseRaw(cloudItems[CLOUD_KEY]);
      if (cloudData) {
        this.state = this.mergeStates(localData, cloudData);
      }
    }

    this.save();
    return this.getState();
  }

  save() {
    const serialized = JSON.stringify(this.state);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(LOCAL_KEY, serialized);
      }
    } catch (_) {}
    // Безопасная защита лимита CloudStorage (4096 байт)
    if (serialized.length <= 3900) {
      tg.cloudSet(CLOUD_KEY, serialized);
    }
  }

  normalizeDailyDate() {
    const today = getTodayUTC();
    if (this.state.dailyDate !== today) {
      this.state.dailyDate = today;
      this.state.bestDaily = 0;
    }
  }

  getEffectiveDailyStreak() {
    const last = this.state.lastDailyDate;
    const streak = Number(this.state.dailyStreak) || 0;
    if (!last || streak <= 0) return 0;
    const gap = diffDaysUTC(last, getTodayUTC());
    return gap >= 0 && gap <= 1 ? streak : 0;
  }

  getState() {
    this.normalizeDailyDate();
    return {
      ...this.state,
      effectiveDailyStreak: this.getEffectiveDailyStreak(),
      unlockedSkins: [...this.state.unlockedSkins],
      levelStars: { ...this.state.levelStars }
    };
  }

  getTotalStars() {
    let sum = 0;
    for (let i = 1; i <= LEVELS.length; i++) {
      sum += Number(this.state.levelStars[i]) || 0;
    }
    return sum;
  }

  getCompletedLevelsCount() {
    let count = 0;
    for (let i = 1; i <= LEVELS.length; i++) {
      if ((Number(this.state.levelStars[i]) || 0) >= 1) count++;
    }
    return count;
  }

  setMuted(muted) {
    this.state.muted = Boolean(muted);
    this.save();
  }

  setHintsEnabled(enabled) {
    this.state.hintsEnabled = Boolean(enabled);
    this.save();
  }

  setCamera25D(enabled) {
    this.state.camera25d = Boolean(enabled);
    this.save();
  }

  setLanguage(lang) {
    this.state.lang = lang === 'en' ? 'en' : 'ru';
    this.save();
  }

  setOnboardingDone() {
    if (!this.state.onboardingDone) {
      this.state.onboardingDone = true;
      this.save();
    }
  }

  markSlowMoUsed() {
    if (!this.state.usedSlowMoEver) {
      this.state.usedSlowMoEver = true;
      this.save();
    }
  }

  markFocusReminderShown() {
    if (!this.state.focusReminderShown) {
      this.state.focusReminderShown = true;
      this.save();
    }
  }

  selectSkin(skinId) {
    if (!this.state.unlockedSkins.includes(skinId)) return false;
    this.state.selectedSkin = skinId;
    this.save();
    return true;
  }

  /**
   * Сохраняет трек «Призрака личного рекорда дня» ТОЛЬКО в localStorage (не трогая CloudStorage!).
   */
  saveDailyGhost(dateStr, stepSec, normFlatPoints, score) {
    if (!dateStr || !Array.isArray(normFlatPoints) || normFlatPoints.length < 4) return;
    const payload = {
      date: dateStr,
      score: Number(score) || 0,
      step: Number(stepSec) || 0.15,
      pts: normFlatPoints
    };
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(DAILY_GHOST_LOCAL_KEY, JSON.stringify(payload));
      }
    } catch (_) {}
  }

  loadDailyGhost(dateStr) {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      const raw = window.localStorage.getItem(DAILY_GHOST_LOCAL_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        parsed.date === dateStr &&
        typeof parsed.step === 'number' &&
        Array.isArray(parsed.pts) &&
        parsed.pts.length >= 4
      ) {
        return parsed;
      }
    } catch (_) {}
    return null;
  }

  checkNewSkins() {
    const newlyUnlocked = [];
    for (const skin of SKINS) {
      if (!this.state.unlockedSkins.includes(skin.id) && skin.isUnlocked(this.state)) {
        this.state.unlockedSkins.push(skin.id);
        newlyUnlocked.push(skin);
      }
    }
    return newlyUnlocked;
  }

  recordLevelResult({ levelId, won, stars, grazes, usedSlowMo }) {
    this.state.totalGames += 1;
    this.state.totalGrazes += Math.max(0, Number(grazes) || 0);
    if (usedSlowMo) {
      this.state.usedSlowMoEver = true;
    }

    if (levelId >= 1 && won) {
      this.state.onboardingDone = true;
    }

    const prevStars = Number(this.state.levelStars[levelId]) || 0;
    let bestStars = prevStars;
    let nextLevelUnlocked = false;

    if (won) {
      bestStars = Math.max(prevStars, Math.min(3, Math.max(1, stars)));
      this.state.levelStars[levelId] = bestStars;
      if (levelId < LEVELS.length && this.state.unlockedLevel < levelId + 1) {
        this.state.unlockedLevel = levelId + 1;
        nextLevelUnlocked = true;
      }
    }

    const newlyUnlocked = this.checkNewSkins();
    this.save();

    return {
      prevStars,
      bestStars,
      nextLevelUnlocked,
      newlyUnlocked
    };
  }

  recordGameResult({ mode, score, grazes, dateStr, usedSlowMo, ghostFlatPoints, ghostStepSec }) {
    this.normalizeDailyDate();
    const actualToday = getTodayUTC();
    const playedDate = dateStr || actualToday;
    let isNewRecord = false;

    this.state.totalGames += 1;
    this.state.totalGrazes += Math.max(0, Number(grazes) || 0);
    if (usedSlowMo) {
      this.state.usedSlowMoEver = true;
    }

    if (mode === 'daily') {
      // Обновление серии дней (стрика) за сегодняшний UTC-день при счёте >= 1
      if (playedDate === actualToday && score >= 1) {
        const last = this.state.lastDailyDate;
        if (last === actualToday) {
          this.state.dailyStreak = Math.max(1, Number(this.state.dailyStreak) || 1);
        } else if (diffDaysUTC(last, actualToday) === 1) {
          this.state.dailyStreak = (Number(this.state.dailyStreak) || 0) + 1;
          this.state.lastDailyDate = actualToday;
        } else {
          this.state.dailyStreak = 1;
          this.state.lastDailyDate = actualToday;
        }
      }

      if (playedDate === actualToday) {
        if (score > this.state.bestDaily) {
          this.state.bestDaily = score;
          isNewRecord = score > 0;
          if (isNewRecord && Array.isArray(ghostFlatPoints) && ghostFlatPoints.length >= 4) {
            this.saveDailyGhost(actualToday, ghostStepSec, ghostFlatPoints, score);
          }
        }
      }
      if (score > this.state.bestDailyEver) {
        this.state.bestDailyEver = score;
        if (playedDate !== actualToday && score > 0) {
          isNewRecord = true;
        }
      }
    } else if (mode === 'classic') {
      if (score > this.state.bestClassic) {
        this.state.bestClassic = score;
        isNewRecord = score > 0;
      }
    }

    const newlyUnlocked = this.checkNewSkins();
    this.save();

    const bestScore =
      mode === 'daily'
        ? playedDate === actualToday
          ? this.state.bestDaily
          : Math.max(score, this.state.bestDailyEver)
        : this.state.bestClassic;

    return {
      isNewRecord,
      newlyUnlocked,
      bestScore
    };
  }
}

export const storage = new StorageManager();
