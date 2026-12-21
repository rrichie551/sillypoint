// Day arithmetic. A "day key" is the player's local calendar date, YYYY-MM-DD.
export const DAY_MS = 86_400_000;

export function isDayKey(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
}

export function dayKeyOf(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function utcDayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function daysBetween(fromKey: string, toKey: string): number {
  return Math.round((Date.parse(toKey + 'T00:00:00Z') - Date.parse(fromKey + 'T00:00:00Z')) / DAY_MS);
}

export function addDays(key: string, n: number): string {
  return new Date(Date.parse(key + 'T00:00:00Z') + n * DAY_MS).toISOString().slice(0, 10);
}

/** Round number for a date: launch day is No. 1. */
export function roundNumber(launchKey: string, key: string): number {
  return daysBetween(launchKey, key) + 1;
}
