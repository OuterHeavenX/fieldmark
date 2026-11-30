import { describe, expect, it } from 'vitest';
import { baseLeads, cellOf, cellKey, cellBounds, neighborhood, timeWindow, WINDOW_MS, localHourOfWindow, phaseOfHour, distanceM, BASE_SLOTS } from '../src/shared/core';

const T = Date.UTC(2026, 10, 30, 18, 20, 0);

describe('shared core', () => {
  it('cells are deterministic and contain their point', () => {
    for (const [lat, lon] of [[40.7128, -74.006], [51.5072, -0.1276], [-33.8688, 151.2093], [64.1466, -21.9426], [0.0001, -0.0001]]) {
      const c = cellOf(lat, lon);
      const b = cellBounds(c);
      expect(lat).toBeGreaterThanOrEqual(b.south); expect(lat).toBeLessThan(b.north);
      expect(lon).toBeGreaterThanOrEqual(b.west); expect(lon).toBeLessThan(b.east);
      expect(cellKey(cellOf(lat, lon))).toBe(cellKey(c));
      const h = distanceM(b.south, b.west, b.north, b.west);
      expect(h).toBeGreaterThan(250); expect(h).toBeLessThan(300);
    }
  });
  it('neighborhood is 3x3 and unique', () => {
    const n = neighborhood(cellOf(40.7, -74));
    expect(new Set(n.map(cellKey)).size).toBe(9);
  });
  it('base leads are deterministic per cell/slot/window', () => {
    const c = cellOf(40.7128, -74.006);
    const a = baseLeads(c, timeWindow(T), -300);
    const b = baseLeads(c, timeWindow(T), -300);
    expect(a).toEqual(b);
    expect(a).toHaveLength(BASE_SLOTS);
    expect(new Set(a.map((l) => l.id)).size).toBe(BASE_SLOTS);
  });
  it('time window rolls over exactly on the hour', () => {
    const top = Math.ceil(T / WINDOW_MS) * WINDOW_MS;
    expect(timeWindow(top - 1)).toBe(timeWindow(top) - 1);
    const c = cellOf(51.5, -0.12);
    const before = baseLeads(c, timeWindow(top - 1), 0).map((l) => l.id);
    const after = baseLeads(c, timeWindow(top), 0).map((l) => l.id);
    expect(before.some((id) => after.includes(id))).toBe(false);
  });
  it('phase follows local time via tz offset', () => {
    const w = timeWindow(Date.UTC(2026, 10, 30, 23, 30)); // 23:00 UTC
    expect(localHourOfWindow(w, 0)).toBe(23);
    expect(localHourOfWindow(w, -300)).toBe(18); // New York
    expect(phaseOfHour(localHourOfWindow(w, -300))).toBe('dusk');
    expect(localHourOfWindow(w, 330)).toBe(4); // India, +5:30 → 04:30
  });
  it('lead distributions vary across cells', () => {
    const species = new Set<string>();
    for (let i = 0; i < 60; i++) for (const l of baseLeads({ la: 1000 + i, lo: 2000 }, 500000, 0)) species.add(l.speciesId);
    expect(species.size).toBeGreaterThanOrEqual(4);
  });
});
