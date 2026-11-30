/**
 * Fieldmarks shared core.
 *
 * PURE functions only: no DOM, no Node, no imports. This file is bundled into
 * the web game AND into scriptable/FieldmarksScanner.js (see scripts/build-widget.mjs),
 * so the widget and the browser compute identical cells, time windows and leads.
 */
import { BASE_POOL, type BaseSpecies, type Phase } from './basePool';

export const CORE_VERSION = 1;
/** Cell height in degrees latitude (~278 m). Longitude step widens with latitude. */
export const CELL_DEG = 0.0025;
/** Encounters re-roll every hour (UTC-aligned, so all devices agree). */
export const WINDOW_MS = 60 * 60 * 1000;
/** Base slots per cell: these are the leads the widget can calculate. */
export const BASE_SLOTS = 2;
/** Any signal within this radius is playable from where you stand. */
export const PLAY_RADIUS_M = 450;

export interface Cell { la: number; lo: number }
export interface Bounds { south: number; north: number; west: number; east: number }
export interface BaseLead {
  id: string;
  cellKey: string;
  slot: number;
  window: number;
  speciesId: string;
  /** Position inside the cell, 0..1 (x = west→east, y = south→north). */
  fx: number;
  fy: number;
  difficulty: 1 | 2 | 3;
  phase: Phase;
}

/** FNV-1a 32-bit hash. */
export function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Small deterministic PRNG. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic float in [0,1) from any list of parts. */
export function hashFloat(...parts: (string | number)[]): number {
  return mulberry32(fnv1a(parts.join('|')))();
}

export function lonStepFor(la: number): number {
  const centerLat = (la + 0.5) * CELL_DEG;
  const c = Math.cos((centerLat * Math.PI) / 180);
  return CELL_DEG / Math.max(0.2, c);
}

export function cellOf(lat: number, lon: number): Cell {
  const la = Math.floor(lat / CELL_DEG);
  const lo = Math.floor(lon / lonStepFor(la));
  return { la, lo };
}

export function cellKey(c: Cell): string {
  return c.la + '_' + c.lo;
}

export function cellBounds(c: Cell): Bounds {
  const step = lonStepFor(c.la);
  return { south: c.la * CELL_DEG, north: (c.la + 1) * CELL_DEG, west: c.lo * step, east: (c.lo + 1) * step };
}

export function cellCenter(c: Cell): { lat: number; lon: number } {
  const b = cellBounds(c);
  return { lat: (b.south + b.north) / 2, lon: (b.west + b.east) / 2 };
}

/** 3x3 neighborhood (rows share a latitude band so lon index is comparable). */
export function neighborhood(c: Cell): Cell[] {
  const out: Cell[] = [];
  for (let dla = -1; dla <= 1; dla++) {
    for (let dlo = -1; dlo <= 1; dlo++) out.push({ la: c.la + dla, lo: c.lo + dlo });
  }
  return out;
}

/** Equirectangular distance in metres (accurate enough at neighborhood scale). */
export function distanceM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const x = ((lon2 - lon1) * Math.PI) / 180 * Math.cos((((lat1 + lat2) / 2) * Math.PI) / 180);
  const y = ((lat2 - lat1) * Math.PI) / 180;
  return Math.sqrt(x * x + y * y) * R;
}

export function timeWindow(ms: number): number {
  return Math.floor(ms / WINDOW_MS);
}

/** Local hour at the start of a window. tzOffsetMin = minutes east of UTC (= -Date#getTimezoneOffset()). */
export function localHourOfWindow(win: number, tzOffsetMin: number): number {
  const mins = win * 60 + tzOffsetMin;
  const m = ((mins % 1440) + 1440) % 1440;
  return Math.floor(m / 60);
}

export function phaseOfHour(h: number): Phase {
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'dusk';
  return 'night';
}

export function pickWeighted(pool: BaseSpecies[], phase: Phase, r: number): BaseSpecies {
  let total = 0;
  for (const s of pool) total += s.w[phase];
  let x = r * total;
  for (const s of pool) {
    x -= s.w[phase];
    if (x < 0) return s;
  }
  return pool[pool.length - 1];
}

/** The shared base encounter pool for one cell + window. Identical in browser and widget. */
export function baseLeads(c: Cell, win: number, tzOffsetMin: number): BaseLead[] {
  const key = cellKey(c);
  const phase = phaseOfHour(localHourOfWindow(win, tzOffsetMin));
  const leads: BaseLead[] = [];
  for (let slot = 0; slot < BASE_SLOTS; slot++) {
    const rng = mulberry32(fnv1a('fm1|' + key + '|' + slot + '|' + win));
    const sp = pickWeighted(BASE_POOL, phase, rng());
    const fx = 0.15 + rng() * 0.7;
    const fy = 0.15 + rng() * 0.7;
    const d = rng();
    const difficulty = (Math.min(3, sp.tier + (d > 0.8 ? 1 : 0)) as 1 | 2 | 3);
    leads.push({ id: 'b:' + key + ':' + slot + ':' + win, cellKey: key, slot, window: win, speciesId: sp.id, fx, fy, difficulty, phase });
  }
  return leads;
}

export function leadLatLon(l: { fx: number; fy: number }, c: Cell): { lat: number; lon: number } {
  const b = cellBounds(c);
  return { lat: b.south + (b.north - b.south) * l.fy, lon: b.west + (b.east - b.west) * l.fx };
}

export function parseCellKey(k: string): Cell {
  const [la, lo] = k.split('_').map(Number);
  return { la, lo };
}

/** Broad clue for the widget: never reveals coordinates or a cell id. */
export function broadClue(speciesId: string): string {
  for (const s of BASE_POOL) if (s.id === speciesId) return s.clue;
  return 'A faint signal nearby.';
}

export function speciesLabel(speciesId: string): { name: string; habitat: string } {
  for (const s of BASE_POOL) if (s.id === speciesId) return { name: s.name, habitat: s.habitat };
  return { name: 'Unknown', habitat: 'neutral' };
}
