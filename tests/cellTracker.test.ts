import { describe, expect, it } from 'vitest';
import { CellTracker, HYSTERESIS_M } from '../src/geo/cellTracker';
import { cellBounds, cellOf, cellKey } from '../src/shared/core';

describe('cell hysteresis', () => {
  const start = cellOf(40.758, -73.9855);
  const b = cellBounds(start);
  const mLat = 111320;
  it('GPS jitter across an edge does not flip the cell', () => {
    const t = new CellTracker();
    t.update((b.south + b.north) / 2, (b.west + b.east) / 2, 10);
    const lon = (b.west + b.east) / 2;
    for (const dm of [-5, 10, 25, -15, 30, 5, 35]) {
      const r = t.update(b.north + dm / mLat, lon, 15);
      expect(cellKey(r.cell)).toBe(cellKey(start));
    }
  });
  it('switches once clearly inside a neighbor', () => {
    const t = new CellTracker();
    t.update((b.south + b.north) / 2, (b.west + b.east) / 2, 10);
    const r = t.update(b.north + (HYSTERESIS_M + 15) / mLat, (b.west + b.east) / 2, 10);
    expect(r.changed).toBe(true);
    expect(r.cell.la).toBe(start.la + 1);
  });
  it('poor accuracy never switches cells', () => {
    const t = new CellTracker();
    t.update((b.south + b.north) / 2, (b.west + b.east) / 2, 10);
    const r = t.update(b.north + 120 / mLat, (b.west + b.east) / 2, 400);
    expect(r.changed).toBe(false);
  });
});
