// Scoring and geometry shared by the browser and the server.
export const MAX_PER_QUESTION = 200;
export const QUESTIONS_PER_ROUND = 5;
export const MAX_SCORE = MAX_PER_QUESTION * QUESTIONS_PER_ROUND;
const EARTH_KM = 6371.0088;
const PERFECT_KM = 30;
const DECAY_KM = 2250;

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLon = (lon2 - lon1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Points for one guess: full marks within 30 km, then a curve that is steep early and flat late. */
export function pointsFor(km: number): number {
  if (!Number.isFinite(km) || km < 0) return 0;
  if (km <= PERFECT_KM) return MAX_PER_QUESTION;
  return Math.max(0, Math.round(MAX_PER_QUESTION * Math.exp(-(km - PERFECT_KM) / DECAY_KM)));
}

export type Tier = 'middled' | 'good' | 'edged' | 'wide';
export const TIERS: Record<Tier, { label: string; emoji: string }> = {
  middled: { label: 'Middled it', emoji: '🟢' },
  good: { label: 'Good length', emoji: '🟡' },
  edged: { label: 'Edged', emoji: '🟠' },
  wide: { label: 'Wide', emoji: '🔴' },
};

export function tierFor(points: number): Tier {
  const f = points / MAX_PER_QUESTION;
  if (f >= 0.95) return 'middled';
  if (f >= 0.7) return 'good';
  if (f >= 0.35) return 'edged';
  return 'wide';
}

/** Points along the great circle between two coordinates, for drawing the miss line. */
export function greatCircle(a: [number, number], b: [number, number], steps = 64): [number, number][] {
  const r = Math.PI / 180;
  const [lon1, lat1] = [a[0] * r, a[1] * r];
  const [lon2, lat2] = [b[0] * r, b[1] * r];
  const d = 2 * Math.asin(Math.sqrt(Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2));
  if (d < 1e-9) return [a, b];
  const out: [number, number][] = [];
  let prevLon: number | null = null;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    let lon = Math.atan2(y, x) / r;
    const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) / r;
    // keep the line continuous across the antimeridian
    if (prevLon !== null) {
      while (lon - prevLon > 180) lon -= 360;
      while (lon - prevLon < -180) lon += 360;
    }
    prevLon = lon;
    out.push([lon, lat]);
  }
  return out;
}
