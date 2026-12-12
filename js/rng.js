export function getTodayUTC() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function compactDateUTC(dateStr) {
  return String(dateStr || getTodayUTC()).replace(/-/g, '');
}

export function expandCompactDate(yyyymmdd) {
  if (!/^\d{8}$/.test(yyyymmdd)) return null;
  const y = yyyymmdd.slice(0, 4);
  const m = yyyymmdd.slice(4, 6);
  const d = yyyymmdd.slice(6, 8);
  return `${y}-${m}-${d}`;
}

export function hashDateToSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRNG(mode, dateStr = getTodayUTC(), customSeedStr = null) {
  if (customSeedStr) {
    const seed = hashDateToSeed(customSeedStr);
    return {
      mode,
      dateStr,
      next: mulberry32(seed)
    };
  }

  if (mode === 'daily') {
    const seed = hashDateToSeed(`ECHO_LOOP_DAILY_${dateStr}`);
    return {
      mode: 'daily',
      dateStr,
      next: mulberry32(seed)
    };
  }

  return {
    mode: 'classic',
    dateStr,
    next: () => Math.random()
  };
}
