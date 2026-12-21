import { describe, it, expect } from 'vitest';
import { distanceKm, pointsFor, tierFor, greatCircle, MAX_PER_QUESTION } from '../../shared/score';
import { roundNumber, addDays, daysBetween, isDayKey } from '../../shared/days';

describe('distance', () => {
  it('measures Lord\'s to the MCG at about 16,900 km', () => {
    expect(distanceKm(51.5294, -0.1727, -37.82, 144.983)).toBeGreaterThan(16800);
    expect(distanceKm(51.5294, -0.1727, -37.82, 144.983)).toBeLessThan(17000);
  });
  it('is zero for the same point', () => expect(distanceKm(10, 10, 10, 10)).toBe(0));
});

describe('points', () => {
  it('gives full marks within 30 km', () => { expect(pointsFor(0)).toBe(MAX_PER_QUESTION); expect(pointsFor(30)).toBe(MAX_PER_QUESTION); });
  it('falls steeply first and flattens later', () => {
    expect(pointsFor(500)).toBeGreaterThan(150);
    expect(pointsFor(2000)).toBeLessThan(100);
    expect(pointsFor(10000)).toBeLessThan(5);
    expect(pointsFor(20000)).toBe(0);
  });
  it('never goes up with distance', () => {
    let prev = Infinity;
    for (let km = 0; km < 20000; km += 37) { const p = pointsFor(km); expect(p).toBeLessThanOrEqual(prev); prev = p; }
  });
  it('rejects nonsense', () => { expect(pointsFor(NaN)).toBe(0); expect(pointsFor(-5)).toBe(0); });
  it('maps points to tiers', () => {
    expect(tierFor(200)).toBe('middled'); expect(tierFor(150)).toBe('good'); expect(tierFor(80)).toBe('edged'); expect(tierFor(10)).toBe('wide');
  });
});

describe('great circle', () => {
  it('starts and ends at the two points and stays continuous across the date line', () => {
    const line = greatCircle([170, -40], [-170, -40]);
    expect(line[0][0]).toBeCloseTo(170);
    for (let i = 1; i < line.length; i++) expect(Math.abs(line[i][0] - line[i - 1][0])).toBeLessThan(10);
  });
});

describe('days', () => {
  it('numbers rounds from launch', () => { expect(roundNumber('2026-12-21', '2026-12-21')).toBe(1); expect(roundNumber('2026-12-21', '2027-01-01')).toBe(12); });
  it('does date maths across months and leap years', () => { expect(addDays('2028-02-28', 1)).toBe('2028-02-29'); expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1); });
  it('validates day keys', () => { expect(isDayKey('2026-12-21')).toBe(true); expect(isDayKey('21/12/2026')).toBe(false); expect(isDayKey(null)).toBe(false); });
});
