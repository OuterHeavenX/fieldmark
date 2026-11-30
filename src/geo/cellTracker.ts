import { cellBounds, cellKey, cellOf, type Cell } from '../shared/core';

export const HYSTERESIS_M = 40;
/** Fixes worse than this never move you to a new cell (signals stay put). */
export const CELL_SWITCH_MAX_ACC = 150;

/** Metres by which (lat,lon) lies outside cell c (0 if inside). */
export function outsideBy(c: Cell, lat: number, lon: number): number {
  const b = cellBounds(c);
  const mLat = 111320;
  const mLon = 111320 * Math.cos((lat * Math.PI) / 180);
  const dy = lat < b.south ? (b.south - lat) * mLat : lat > b.north ? (lat - b.north) * mLat : 0;
  const dx = lon < b.west ? (b.west - lon) * mLon : lon > b.east ? (lon - b.east) * mLon : 0;
  return Math.max(dx, dy);
}

/**
 * Keeps the active cell stable at cell edges: we only switch once the fix is
 * more than HYSTERESIS_M outside the current cell, and only with usable accuracy.
 */
export class CellTracker {
  current: Cell | null = null;
  update(lat: number, lon: number, accuracy = 0): { cell: Cell; changed: boolean } {
    const raw = cellOf(lat, lon);
    if (!this.current) { this.current = raw; return { cell: raw, changed: true }; }
    if (cellKey(raw) === cellKey(this.current)) return { cell: this.current, changed: false };
    if (accuracy > CELL_SWITCH_MAX_ACC) return { cell: this.current, changed: false };
    if (outsideBy(this.current, lat, lon) > HYSTERESIS_M) { this.current = raw; return { cell: raw, changed: true }; }
    return { cell: this.current, changed: false };
  }
  reset() { this.current = null; }
}
