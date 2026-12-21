// Everything the game remembers lives in localStorage under one key.
import { dayKeyOf, addDays, daysBetween } from '../../shared/days';
import { MAX_SCORE } from '../../shared/score';

export interface Pick { lat: number; lon: number; km: number; points: number }
export interface Play { key: string; number: number; date: string; picks: Pick[]; total: number; done: boolean; at: number }
interface State {
  plays: Record<string, Play>;
  seenHowTo?: boolean;
  nudgeHiddenUntil?: number;
  pro?: { token: string; email?: string | null; checkedAt: number };
}
const KEY = 'sillypoint:v1';
let state: State = load();

function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { plays: {}, ...s };
  } catch {
    return { plays: {} };
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: play still works */ }
}

export const store = {
  get: () => state,
  play: (key: string) => state.plays[key],
  savePlay(p: Play) { state.plays[p.key] = p; save(); },
  setSeenHowTo() { state.seenHowTo = true; save(); },
  hideNudge(days: number) { state.nudgeHiddenUntil = Date.now() + days * 86_400_000; save(); },
  setPro(pro: State['pro']) { state.pro = pro; save(); },
  reset() { state = { plays: {} }; save(); },
};

export function today() { return dayKeyOf(new Date()); }

export interface Stats { played: number; average: number; best: number; streak: number; maxStreak: number; buckets: number[] }
export function stats(now = today()): Stats {
  const daily = Object.values(state.plays).filter((p) => p.done && p.number > 0);
  const dates = new Set(daily.map((p) => p.date));
  let streak = 0;
  let cursor = dates.has(now) ? now : addDays(now, -1);
  while (dates.has(cursor)) { streak++; cursor = addDays(cursor, -1); }
  const sorted = [...dates].sort();
  let maxStreak = 0, run = 0, prev = '';
  for (const d of sorted) { run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1; maxStreak = Math.max(maxStreak, run); prev = d; }
  const buckets = [0, 0, 0, 0, 0];
  for (const p of daily) buckets[Math.min(4, Math.floor((p.total / MAX_SCORE) * 5))]++;
  return {
    played: daily.length,
    average: daily.length ? Math.round(daily.reduce((a, p) => a + p.total, 0) / daily.length) : 0,
    best: daily.reduce((a, p) => Math.max(a, p.total), 0),
    streak,
    maxStreak,
    buckets,
  };
}
