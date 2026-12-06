/**
 * Player profile (one per mode: 'live' and 'demo', kept fully separate) and
 * pure reward / progression rules.
 *
 * PRIVACY: profiles never store coordinates or cell ids. Encounter claims and
 * survey records are stored as one-way hashes (claimKey / cellHash).
 */
import type { AbilityId, Attr } from '../data/abilities';
import { ABILITIES } from '../data/abilities';
import { SPECIES_BY_ID } from '../data/species';
import type { BattleState, PlayerSnapshot } from './battle';
import { fnv1a } from '../shared/core';
import { teamBonus } from './companions';

export type Mode = 'live' | 'demo';

export interface GuideEntry { state: 'observed' | 'cataloged'; seen: number; captures: number; firstSeen: number; variants?: number; /** captures not yet used for evolution */ copies?: number }
export interface ChapterState {
  step: number;
  clues: number;
  a1: boolean;
  a2: number; // braced released charges, target 2
  a3: boolean;
  echoes: number;
  completedAt: number | null;
}
export interface SurveyRecord { cellHash: string; window: number; n: number; speciesId: string; fx: number; fy: number; difficulty: 1 | 2 | 3 }

export interface Profile {
  mode: Mode;
  createdAt: number;
  level: number;
  xp: number;
  skillPoints: number;
  attrs: Record<Attr, number>;
  unlocked: AbilityId[];
  hp: number;
  hpAt: number;
  recoverUntil: number;
  guide: Record<string, GuideEntry>;
  companions: string[];
  claims: Record<string, number>; // claimKey -> window (or 0 for permanent)
  chapter: ChapterState;
  surveys: SurveyRecord[];
  lastSurveyAt: number;
  battle: BattleState | null;
  nonce: number;
  demoPos: { x: number; y: number };
  totals: { captures: number; battles: number; evolutions?: number };
  /** Daily Requests (see requests.ts) */
  requests?: import('./requests').RequestsState;
  /** Action Points (see economy.ts) */
  ap: number;
  apAt: number;
  /** Capture devices and crafting material */
  jars: number;
  gilded: number;
  residue: number;
  lastRestockDay: number;
  /** In-game currency (no real money) and shop limits */
  coins: number;
  lastThermosDay: number;
  /** Bond with each Lingerling, 0–100 (see station.ts) */
  bond?: Record<string, number>;
  /** Field Station: lessons, clinic care, expeditions */
  station?: import('./station').StationState;
  /** Chapter 2: Warden badges and gifts (see wardens.ts) */
  wardens?: import('./wardens').WardenState;
  /** An unfinished Warden duel (see duel.ts) */
  duel?: import('./duel').DuelState | null;
  /** Daily check-in streak, Field Medals, Sanctuary (see medals.ts) */
  streak?: import('./medals').StreakState;
  medals?: Record<string, number>;
  sanctuary?: import('./medals').SanctuaryState;
}

export const BASE_ABILITIES: AbilityId[] = ['probe', 'brace', 'attune', 'bind'];
export const MAX_ATTR = 5;

export function claimKey(id: string): string {
  return fnv1a(id).toString(36) + '.' + fnv1a('#' + id + '#').toString(36);
}
export function cellHash(cellKey: string): string {
  return fnv1a('cell:' + cellKey).toString(36);
}

export function newProfile(mode: Mode, now: number): Profile {
  const p: Profile = {
    mode, createdAt: now, level: 1, xp: 0, skillPoints: 0,
    attrs: { power: 1, perception: 1, resolve: 1 }, unlocked: [...BASE_ABILITIES],
    hp: 0, hpAt: now, recoverUntil: 0, guide: {}, companions: [], claims: {},
    chapter: { step: 0, clues: 0, a1: false, a2: 0, a3: false, echoes: 0, completedAt: null },
    surveys: [], lastSurveyAt: 0, battle: null, nonce: 1, demoPos: { x: 0, y: 0 }, totals: { captures: 0, battles: 0 },
    ap: 10, apAt: now, jars: 5, gilded: 0, residue: 0, lastRestockDay: -1, coins: 50, lastThermosDay: -1,
    bond: {}, station: { expeditions: [] },
  };
  p.hp = maxHp(p);
  return p;
}

/** Battle stats = attributes + companion team boosts (see companions.ts). */
export function snapshot(p: Profile): PlayerSnapshot {
  const t = teamBonus(p.companions, p.guide, p.bond);
  return { level: p.level, power: p.attrs.power + t.power, perception: p.attrs.perception + t.perception, resolve: p.attrs.resolve + t.resolve, bonusFocus: t.focus, unlocked: [...p.unlocked] };
}
export function maxHp(p: Profile): number { return 30 + 6 * (p.attrs.resolve + teamBonus(p.companions, p.guide, p.bond).resolve) + 3 * (p.level - 1); }
export function maxFocus(p: Profile): number { const t = teamBonus(p.companions, p.guide, p.bond); return 6 + Math.floor((p.attrs.perception + t.perception) / 2) + t.focus; }
export function xpToNext(level: number): number { return 30 + 20 * level; }

/** HP regenerates outside battle: 1 HP / 4 s; after defeat a 30 s recovery. */
export function currentHp(p: Profile, now: number): number {
  const m = maxHp(p);
  if (now < p.recoverUntil) return 0;
  if (p.recoverUntil && p.hp <= 0) return m;
  return Math.min(m, p.hp + Math.floor(Math.max(0, now - p.hpAt) / 4000));
}

export function surveyCooldownMs(p: Profile): number {
  return Math.max(45, 100 - 10 * p.attrs.perception) * 1000;
}

export function observe(p: Profile, speciesId: string, now: number): boolean {
  const g = p.guide[speciesId];
  if (g) { g.seen++; return false; }
  p.guide[speciesId] = { state: 'observed', seen: 1, captures: 0, firstSeen: now };
  return true;
}

export function addXp(p: Profile, amount: number): { levels: number } {
  p.xp += amount;
  let levels = 0;
  while (p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    p.level++;
    p.skillPoints++;
    p.jars++;
    p.coins += 25;
    levels++;
  }
  return { levels };
}

export function captureXp(speciesId: string, difficulty: number, duplicate: boolean): number {
  const sp = SPECIES_BY_ID[speciesId];
  if (sp.tier === 4) return 120;
  if (sp.tier === 5) return duplicate ? 75 : 150;
  if (sp.tier === 6) return duplicate ? 125 : 250;
  const base = 15 + 10 * sp.tier + 5 * (difficulty - 1);
  return duplicate ? Math.round(base / 2) : base;
}

export function spendAttr(p: Profile, a: Attr): boolean {
  if (p.skillPoints < 1 || p.attrs[a] >= MAX_ATTR) return false;
  p.skillPoints--;
  p.attrs[a]++;
  return true;
}

export function canUnlock(p: Profile, id: AbilityId): { ok: boolean; why?: string } {
  const ab = ABILITIES[id];
  if (!ab.unlock) return { ok: false, why: 'Always known' };
  if (p.unlocked.includes(id)) return { ok: false, why: 'Learned' };
  if (p.level < ab.unlock.level) return { ok: false, why: `Reach level ${ab.unlock.level}` };
  if (p.skillPoints < 1) return { ok: false, why: 'Needs 1 skill point' };
  return { ok: true };
}
export function unlock(p: Profile, id: AbilityId): boolean {
  if (!canUnlock(p, id).ok) return false;
  p.skillPoints--;
  p.unlocked.push(id);
  return true;
}

export function equip(p: Profile, speciesId: string): { ok: boolean; why?: string } {
  const g = p.guide[speciesId];
  if (!g || g.captures < 1) return { ok: false, why: 'Capture it first' };
  if (p.companions.includes(speciesId)) {
    p.companions = p.companions.filter((c) => c !== speciesId);
    return { ok: true };
  }
  if (p.station?.expeditions?.some((e) => e.id === speciesId)) return { ok: false, why: 'Away on an expedition' };
  if (p.companions.length >= 2) return { ok: false, why: 'Two companions max — unequip one first' };
  p.companions.push(speciesId);
  return { ok: true };
}

/** Research level from total captures: 1 = cataloged, 3 = field notes, 5 = full study. */
export function researchLevel(captures: number): number {
  return captures >= 5 ? 3 : captures >= 3 ? 2 : captures >= 1 ? 1 : 0;
}

/** Drop old hourly claims to keep saves small (chapter / permanent claims use window 0). */
export function pruneClaims(p: Profile, currentWindow: number) {
  for (const [k, w] of Object.entries(p.claims)) if (w && w < currentWindow - 72) delete p.claims[k];
  p.surveys = p.surveys.filter((s) => s.window >= currentWindow - 1);
}
