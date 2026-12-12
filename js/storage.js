import { SKINS, getSkinById } from './config.js';
import { getTodayUTC } from './rng.js';
import { tg } from './telegram.js';

const LOCAL_KEY = 'echo_loop_save_v1';
const CLOUD_KEY = 'echo_loop_save_v1';

function createDefaultState() {
  return {
    bestClassic: 0,
    bestDaily: 0,
    dailyDate: getTodayUTC(),
    bestDailyEver: 0,
    totalGrazes: 0,
    totalGames: 0,
    selectedSkin: 'ceramic',
    unlockedSkins: ['ceramic'],
    muted: false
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

    const unlockedSet = new Set([
      'ceramic',
      ...(Array.isArray(s1.unlockedSkins) ? s1.unlockedSkins : []),
      ...(Array.isArray(s2.unlockedSkins) ? s2.unlockedSkins : [])
    ]);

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
      totalGrazes: Math.max(Number(s1.totalGrazes) || 0, Number(s2.totalGrazes) || 0),
      totalGames: Math.max(Number(s1.totalGames) || 0, Number(s2.totalGames) || 0),
      selectedSkin: s2.selectedSkin || s1.selectedSkin || 'ceramic',
      unlockedSkins: Array.from(unlockedSet),
      muted: Boolean(s2.muted ?? s1.muted)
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
      localData = this.parseRaw(window.localStorage.getItem(LOCAL_KEY));
    } catch (_) {
      localData = null;
    }

    this.state = this.mergeStates(this.state, localData);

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
      window.localStorage.setItem(LOCAL_KEY, serialized);
    } catch (_) {
      // localStorage может быть недоступен в приватном режиме
    }
    tg.cloudSet(CLOUD_KEY, serialized);
  }

  normalizeDailyDate() {
    const today = getTodayUTC();
    if (this.state.dailyDate !== today) {
      this.state.dailyDate = today;
      this.state.bestDaily = 0;
    }
  }

  getState() {
    this.normalizeDailyDate();
    return {
      ...this.state,
      unlockedSkins: [...this.state.unlockedSkins]
    };
  }

  setMuted(muted) {
    this.state.muted = Boolean(muted);
    this.save();
  }

  selectSkin(skinId) {
    if (!this.state.unlockedSkins.includes(skinId)) return false;
    this.state.selectedSkin = skinId;
    this.save();
    return true;
  }

  recordGameResult({ mode, score, grazes, dateStr }) {
    this.normalizeDailyDate();
    const actualToday = getTodayUTC();
    const playedDate = dateStr || actualToday;
    let isNewRecord = false;

    this.state.totalGames += 1;
    this.state.totalGrazes += Math.max(0, Number(grazes) || 0);

    if (mode === 'daily') {
      if (playedDate === actualToday) {
        if (score > this.state.bestDaily) {
          this.state.bestDaily = score;
          isNewRecord = score > 0;
        }
      }
      if (score > this.state.bestDailyEver) {
        this.state.bestDailyEver = score;
        if (playedDate !== actualToday && score > 0) {
          isNewRecord = true;
        }
      }
    } else {
      if (score > this.state.bestClassic) {
        this.state.bestClassic = score;
        isNewRecord = score > 0;
      }
    }

    const newlyUnlocked = [];
    for (const skin of SKINS) {
      if (!this.state.unlockedSkins.includes(skin.id) && skin.isUnlocked(this.state)) {
        this.state.unlockedSkins.push(skin.id);
        newlyUnlocked.push(skin);
      }
    }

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
