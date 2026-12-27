// Pure zero-DOM deterministic Daily Seed chart generator.
import { start, countPaths, nextChart } from './core.js';

function hashDate(dateStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < dateStr.length; i++) {
    h ^= dateStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 5921;
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Returns today's UTC date string (YYYY-MM-DD) or validates a supplied date string.
 */
export function formatDateKey(date = new Date()) {
  if (typeof date === 'string') return date;
  return date.toISOString().slice(0, 10);
}

/**
 * Deterministically generates a verified solvable Standard-band chart for a given date.
 */
export function dailyChart(date = new Date()) {
  const dateKey = formatDateKey(date);
  const rng = makeRng(hashDate(`mouth-of-the-flood:${dateKey}`));
  // assists=1 targets the Standard band (10..27 winning routes) for balanced daily play
  const picked = nextChart('', 1, rng);
  const paths = countPaths(start(picked.map));
  return {
    date: dateKey,
    map: picked.map,
    level: picked.level,
    paths,
  };
}
