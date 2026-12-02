/**
 * Assembles the playable signal list. Base slots come from the shared core
 * (identical to the widget). Terrain slots are browser-only extras that depend
 * on habitat read from the map source. Chapter leads always sit beside the player.
 */
import {
  baseLeads, cellKey, distanceM, fnv1a, hashFloat, leadLatLon, localHourOfWindow, mulberry32, neighborhood, phaseOfHour,
  PLAY_RADIUS_M, timeWindow, type Cell,
} from '../shared/core';
import type { Phase } from '../shared/basePool';
import { BASE_POOL } from '../shared/basePool';
import { HABITAT_POOL, LEGENDARY_BY_HABITAT, LEGENDARY_CHANCE, ULTRA_BY_HABITAT, MYTHIC_CHANCE_SURVEY, MYTHIC_CHANCE_TERRAIN, NEUTRAL_SURVEY_EXTRA, SPECIES_BY_ID, type Habitat, type LegendaryCondition } from '../data/species';
import { WINDOW_MS } from '../shared/core';
import { chapterLeads } from './chapter';
import { cellHash, claimKey, type Profile, type SurveyRecord } from './profile';

export type SignalKind = 'base' | 'terrain' | 'survey' | 'chapter';

export interface Signal {
  id: string;
  key: string;
  speciesId: string;
  difficulty: 1 | 2 | 3;
  kind: SignalKind;
  lat: number;
  lon: number;
  distance: number;
  playable: boolean;
  guided: boolean;
  lead: string | null;
  clue: string;
  chime: boolean;
  habitat: Habitat;
  /** Rare cosmetic "Gleaming" variant (deterministic per signal). */
  variant: boolean;
}

export const GLEAM_CHANCE = 1 / 16;
export function isGleaming(id: string): boolean {
  return !id.startsWith('ch:') && hashFloat('gleam', id) < GLEAM_CHANCE;
}

export const TERRAIN_SLOTS = [2];

function pickFrom(list: { id: string; w: Record<Phase, number> }[], phase: Phase, r: number): string {
  const total = list.reduce((a, s) => a + s.w[phase], 0);
  if (total <= 0) return list[0].id;
  let x = r * total;
  for (const s of list) { x -= s.w[phase]; if (x < 0) return s.id; }
  return list[list.length - 1].id;
}

export function terrainLeads(c: Cell, win: number, tzOffsetMin: number, habitat: Habitat) {
  if (habitat === 'neutral') return [];
  const key = cellKey(c);
  const phase = phaseOfHour(localHourOfWindow(win, tzOffsetMin));
  return TERRAIN_SLOTS.map((slot) => {
    const rng = mulberry32(fnv1a('fm1t|' + key + '|' + slot + '|' + win + '|' + habitat));
    let speciesId = pickFrom(HABITAT_POOL[habitat], phase, rng());
    const ultras = ULTRA_BY_HABITAT[habitat].filter((id) => SPECIES_BY_ID[id].phases.includes(phase));
    const u = hashFloat('mythic', key, slot, win);
    if (ultras.length && u < MYTHIC_CHANCE_TERRAIN) speciesId = ultras[Math.floor((u / MYTHIC_CHANCE_TERRAIN) * ultras.length) % ultras.length];
    const leg = LEGENDARY_BY_HABITAT[habitat];
    if (SPECIES_BY_ID[leg.id].phases.includes(phase) && legendaryConditionMet(leg.when, win, tzOffsetMin) && hashFloat('legend', key, slot, win) < LEGENDARY_CHANCE) speciesId = leg.id;
    const fx = 0.15 + rng() * 0.7, fy = 0.15 + rng() * 0.7;
    const tier = SPECIES_BY_ID[speciesId].tier;
    const difficulty = Math.min(3, tier + (rng() > 0.8 ? 1 : 0)) as 1 | 2 | 3;
    return { id: `t:${key}:${slot}:${win}`, speciesId, fx, fy, difficulty, phase };
  });
}

/** Moon phase 0..1 (0 = new, 0.5 = full), from a reference new moon (2000-01-06 18:14 UTC). */
export function moonPhase(ms: number): number {
  const days = (ms - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000;
  const p = (days / 29.530588853) % 1;
  return p < 0 ? p + 1 : p;
}

/** Real-world conditions for Legendaries, evaluated at the start of the hourly window (local time). */
export function legendaryConditionMet(when: LegendaryCondition, win: number, tzOffsetMin: number): boolean {
  const ms = win * WINDOW_MS;
  const local = ms + tzOffsetMin * 60_000;
  const day = Math.floor(local / 86_400_000);
  const weekday = ((day + 4) % 7 + 7) % 7; // 0 Sunday … 6 Saturday
  const hour = Math.floor((((local % 86_400_000) + 86_400_000) % 86_400_000) / 3_600_000);
  const moon = moonPhase(ms);
  switch (when) {
    case 'weekend-night': return ((weekday === 5 || weekday === 6) && hour >= 20) || ((weekday === 6 || weekday === 0) && hour < 5);
    case 'weekend-dawn': return weekday === 6 || weekday === 0;
    case 'full-moon': return moon > 0.44 && moon < 0.56;
    case 'new-moon': return moon < 0.06 || moon > 0.94;
  }
}

export function speciesClue(speciesId: string): string {
  const b = BASE_POOL.find((s) => s.id === speciesId);
  if (b) return b.clue;
  const sp = SPECIES_BY_ID[speciesId];
  return sp.rareClue ?? sp.timeClue;
}

export interface BuildOpts {
  lat: number;
  lon: number;
  cell: Cell;
  now: number;
  tzOffsetMin: number;
  habitatOf: (cellKey: string) => Habitat;
  profile: Profile;
}

export function buildSignals(o: BuildOpts): Signal[] {
  const win = timeWindow(o.now);
  const out: Signal[] = [];
  const claimed = o.profile.claims;
  const push = (s0: Omit<Signal, 'key' | 'distance' | 'playable' | 'variant'>) => {
    const s = { ...s0, variant: isGleaming(s0.id) };
    const key = claimKey(s.id);
    if (key in claimed) return;
    const distance = distanceM(o.lat, o.lon, s.lat, s.lon);
    if (distance > PLAY_RADIUS_M * 1.15) return;
    out.push({ ...s, key, distance, playable: distance <= PLAY_RADIUS_M });
  };
  const cells = neighborhood(o.cell);
  for (const c of cells) {
    const ck = cellKey(c);
    const hab = o.habitatOf(ck);
    for (const l of baseLeads(c, win, o.tzOffsetMin)) {
      const ll = leadLatLon(l, c);
      push({ id: l.id, speciesId: l.speciesId, difficulty: l.difficulty, kind: 'base', ...ll, guided: false, lead: null, clue: speciesClue(l.speciesId), chime: false, habitat: (SPECIES_BY_ID[l.speciesId].habitat) });
    }
    for (const l of terrainLeads(c, win, o.tzOffsetMin, hab)) {
      const ll = leadLatLon(l, c);
      push({ id: l.id, speciesId: l.speciesId, difficulty: l.difficulty, kind: 'terrain', ...ll, guided: false, lead: null, clue: speciesClue(l.speciesId), chime: SPECIES_BY_ID[l.speciesId].tier >= 3, habitat: hab });
    }
    const h = cellHash(ck);
    for (const s of o.profile.surveys) {
      if (s.cellHash !== h || s.window !== win) continue;
      const ll = leadLatLon(s, c);
      push({ id: `s:${ck}:${s.window}:${s.n}`, speciesId: s.speciesId, difficulty: s.difficulty, kind: 'survey', ...ll, guided: false, lead: null, clue: speciesClue(s.speciesId), chime: SPECIES_BY_ID[s.speciesId].tier >= 3, habitat: SPECIES_BY_ID[s.speciesId].habitat });
    }
  }
  chapterLeads(o.profile).forEach((l, i) => {
    // Abstract signal a few metres from the player — never a destination.
    const ang = (i * 2.1 + 0.8);
    const dm = 22;
    const lat = o.lat + (dm * Math.sin(ang)) / 111320;
    const lon = o.lon + (dm * Math.cos(ang)) / (111320 * Math.cos((o.lat * Math.PI) / 180));
    push({ id: l.id, speciesId: l.speciesId, difficulty: l.difficulty, kind: 'chapter', lat, lon, guided: l.guided, lead: l.id, clue: l.clue, chime: false, habitat: SPECIES_BY_ID[l.speciesId].habitat });
  });
  out.sort((a, b) => (a.kind === 'chapter' ? -1 : 0) - (b.kind === 'chapter' ? -1 : 0) || a.distance - b.distance);
  return out;
}

/** Stationary survey: pulls a new lead into the current cell. Stored by hashed cell only. */
export function makeSurvey(p: Profile, c: Cell, now: number, tzOffsetMin: number, habitat: Habitat): SurveyRecord {
  const win = timeWindow(now);
  const ck = cellKey(c);
  const h = cellHash(ck);
  const n = p.surveys.filter((s) => s.cellHash === h && s.window === win).length;
  const rng = mulberry32(fnv1a('fm1s|' + ck + '|' + win + '|' + n));
  const phase = phaseOfHour(localHourOfWindow(win, tzOffsetMin));
  const base = BASE_POOL.map((b) => ({ id: b.id, w: b.w }));
  const pool = habitat === 'neutral' ? [...base, ...NEUTRAL_SURVEY_EXTRA] : [...HABITAT_POOL[habitat], ...base];
  let speciesId = pickFrom(pool, phase, rng());
  if (habitat !== 'neutral') {
    const ultras = ULTRA_BY_HABITAT[habitat].filter((id) => SPECIES_BY_ID[id].phases.includes(phase));
    const u = rng();
    if (ultras.length && u < MYTHIC_CHANCE_SURVEY) speciesId = ultras[n % ultras.length];
  }
  const rec: SurveyRecord = { cellHash: h, window: win, n, speciesId, fx: 0.25 + rng() * 0.5, fy: 0.25 + rng() * 0.5, difficulty: Math.min(3, SPECIES_BY_ID[speciesId].tier) as 1 | 2 | 3 };
  p.surveys.push(rec);
  p.lastSurveyAt = now;
  return rec;
}
