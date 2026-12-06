/**
 * Warden duels: your team of up to three Lingerlings against a Warden's team. Pure and deterministic
 * (no DOM); every random roll is seeded from the duel seed + turn, so a reload never re-rolls.
 *
 * Each turn you pick one action, then the Warden acts:
 *   Strike     type move: damage = Attack × type matchup (×1.5 / ×0.75) × 0.9–1.1. +1 Spirit.
 *   Guard      halve the next hit; a guarded Signature only does a third of its damage and knocks the
 *              Warden off balance (your next hit ×1.5). +2 Spirit.
 *   Signature  costs 3 Spirit: double damage.
 *   Cheer      once per duel: heal your active Lingerling 40%.
 *   Swap       switch Lingerlings (the newcomer takes the Warden's move). Free when one is tired out.
 * The Warden telegraphs its next move. "Charging…" means its Signature lands next turn: Guard!
 * Tier 3+ Wardens swap out a Lingerling that is weak against yours (once per Lingerling).
 */
import { SPECIES_BY_ID } from '../data/species';
import { effectiveness, type ElemType } from '../data/types';
import { MOVES, WARDEN_BY_ID, type WardenId } from '../data/wardens';
import { hashFloat } from '../shared/core';

export type FoeMove = 'strike' | 'guard' | 'charge' | 'sig';
export type DuelAction = { kind: 'strike' } | { kind: 'guard' } | { kind: 'sig' } | { kind: 'cheer' } | { kind: 'swap'; to: number };

export interface Fighter { id: string; type: ElemType; hp: number; maxHp: number; atk: number; tired: boolean; pi: number; swapped?: boolean }
export interface DuelState {
  v: 1;
  warden: WardenId;
  seed: number;
  turn: number;
  you: Fighter[];
  foe: Fighter[];
  ya: number;
  fa: number;
  spirit: number;
  guard: boolean;
  foeGuard: boolean;
  charging: boolean;
  staggered: boolean;
  cheerUsed: boolean;
  mustSwap: boolean;
  log: string[];
  outcome: null | 'won' | 'lost';
  stats: { sigs: number; blocks: number; superHits: number; swaps: number };
}
export interface DuelEvent { type: 'you-hit' | 'foe-hit' | 'block' | 'heal' | 'swap' | 'charge' | 'tired' | 'info'; text: string; amount?: number; mult?: number }

export const SPIRIT_MAX = 5;
export const SIG_COST = 3;
export const MAX_TEAM = 3;
const GUARD_MULT = 0.5;
const GUARDED_SIG = 1 / 3;
const STAGGER = 1.5;

export const PATTERNS: Record<1 | 2 | 3 | 4 | 5, FoeMove[]> = {
  1: ['strike', 'strike', 'charge', 'sig'],
  2: ['strike', 'guard', 'strike', 'charge', 'sig'],
  3: ['strike', 'charge', 'sig', 'strike', 'guard'],
  4: ['charge', 'sig', 'strike', 'guard', 'strike'],
  5: ['strike', 'charge', 'sig', 'guard', 'charge', 'sig'],
};

/** Wardens are tougher than wild Lingerlings of the same level (they also lose turns charging and guarding). */
export const FOE_BOOST: Record<1 | 2 | 3 | 4 | 5, { hp: number; atk: number }> = {
  1: { hp: 2.5, atk: 1.55 },
  2: { hp: 2.3, atk: 1.5 },
  3: { hp: 2.2, atk: 1.45 },
  4: { hp: 1.95, atk: 1.38 },
  5: { hp: 2.1, atk: 1.45 },
};

/** Strength score of a species: Common 1 … Legendary 6, evolved forms 3. */
export function tierScore(id: string): number {
  const sp = SPECIES_BY_ID[id];
  return sp.evolvedFrom ? 3 : sp.tier;
}

export function makeFighter(id: string, level: number, bonusAtk = 0, bonusHp = 0): Fighter {
  const ts = tierScore(id);
  const maxHp = Math.round(44 + 9 * ts + 4 * level + bonusHp);
  return { id, type: SPECIES_BY_ID[id].type, hp: maxHp, maxHp, atk: Math.round(9 + 3 * ts + 1.5 * level + bonusAtk), tired: false, pi: 0 };
}

export interface YourStats { level: number; power: number; resolve: number; guide: Record<string, { captures: number }>; bond?: Record<string, number> }
/** Your Lingerling's duel stats grow with your level, Power/Resolve, research (5+ captures) and Bond. */
export function yourFighter(id: string, s: YourStats): Fighter {
  const bond = s.bond?.[id] ?? 0;
  const mastered = (s.guide[id]?.captures ?? 0) >= 5 ? 2 : 0;
  return makeFighter(id, s.level, s.power + mastered + Math.floor(bond / 25), 3 * s.resolve + Math.floor(bond / 10));
}

export function startDuel(warden: WardenId, team: string[], s: YourStats, seed: number): DuelState {
  const w = WARDEN_BY_ID[warden];
  const you = team.slice(0, MAX_TEAM).map((id) => yourFighter(id, s));
  const boost = FOE_BOOST[w.tier];
  const foe = w.team.map((id) => { const f = makeFighter(id, w.level); f.maxHp = f.hp = Math.round(f.maxHp * boost.hp); f.atk = Math.round(f.atk * boost.atk); return f; });
  const d: DuelState = { v: 1, warden, seed, turn: 1, you, foe, ya: 0, fa: 0, spirit: 1, guard: false, foeGuard: false, charging: false, staggered: false, cheerUsed: false, mustSwap: false, log: [], outcome: null, stats: { sigs: 0, blocks: 0, superHits: 0, swaps: 0 } };
  d.fa = bestFoeIndex(d);
  d.log.push(`${w.name} sends out ${SPECIES_BY_ID[d.foe[d.fa].id].name}!`);
  return d;
}

const nameOf = (f: Fighter) => SPECIES_BY_ID[f.id].name;
const clone = (d: DuelState): DuelState => JSON.parse(JSON.stringify(d));

/** The Warden's next move (what the intent card shows). */
export function foeIntent(d: DuelState): FoeMove {
  const w = WARDEN_BY_ID[d.warden];
  const f = d.foe[d.fa];
  if (d.charging) return 'sig';
  const pat = PATTERNS[w.tier];
  return pat[f.pi % pat.length];
}

export function foeIntentText(d: DuelState): { title: string; hint: string } {
  const f = d.foe[d.fa];
  const m = MOVES[f.type];
  switch (foeIntent(d)) {
    case 'strike': return { title: m.strike, hint: 'A normal hit. Strike back, or Guard to build Spirit.' };
    case 'guard': return { title: 'Guard up', hint: 'Your next hit will be halved — a good turn to Guard or Cheer.' };
    case 'charge': return { title: `Charging ${m.sig}…`, hint: 'It lands next turn. Get ready to Guard!' };
    case 'sig': return { title: `${m.sig}!`, hint: 'Guard now to block most of it and knock it off balance.' };
  }
}

function roll(d: DuelState, salt: string) { return 0.9 + 0.2 * hashFloat(d.seed, d.turn, salt); }

/** The Warden picks the Lingerling that does best against your active one. */
function bestFoeIndex(d: DuelState): number {
  const you = d.you[d.ya];
  let best = -1, score = -Infinity;
  d.foe.forEach((f, i) => {
    if (f.tired) return;
    const s = effectiveness(f.type, you.type) - effectiveness(you.type, f.type) + f.hp / f.maxHp / 10;
    if (s > score + 1e-9) { score = s; best = i; }
  });
  return best;
}

export function canAct(d: DuelState, a: DuelAction): { ok: boolean; why?: string } {
  if (d.outcome) return { ok: false, why: 'The duel is over.' };
  if (d.mustSwap && a.kind !== 'swap') return { ok: false, why: 'Your Lingerling is tired — choose who goes next.' };
  if (a.kind === 'sig' && d.spirit < SIG_COST) return { ok: false, why: `Needs ${SIG_COST} Spirit (Strike +1, Guard +2).` };
  if (a.kind === 'cheer') {
    if (d.cheerUsed) return { ok: false, why: 'Cheer is used up for this duel.' };
    const y = d.you[d.ya]; if (y.hp >= y.maxHp) return { ok: false, why: 'Already at full health.' };
  }
  if (a.kind === 'swap') {
    const t = d.you[a.to];
    if (!t || a.to === d.ya) return { ok: false, why: 'Already in the duel.' };
    if (t.tired) return { ok: false, why: 'Too tired to duel.' };
  }
  return { ok: true };
}

function hitFoe(d: DuelState, mult: number, label: string, ev: DuelEvent[]) {
  const y = d.you[d.ya], f = d.foe[d.fa];
  const tm = effectiveness(y.type, f.type);
  let dmg = y.atk * mult * tm * roll(d, 'y');
  const notes: string[] = [];
  if (d.staggered) { dmg *= STAGGER; d.staggered = false; notes.push('off balance ×1.5'); }
  if (d.foeGuard) { dmg *= GUARD_MULT; d.foeGuard = false; notes.push('guarded'); }
  const n = Math.max(1, Math.round(dmg));
  f.hp = Math.max(0, f.hp - n);
  if (tm > 1) d.stats.superHits++;
  ev.push({ type: 'you-hit', amount: n, mult: tm, text: `${nameOf(y)} used ${label}: ${n} damage${tm > 1 ? ' — super effective!' : tm < 1 ? ' — not very effective.' : ''}${notes.length ? ` (${notes.join(', ')})` : ''}` });
}

function hitYou(d: DuelState, sig: boolean, ev: DuelEvent[]) {
  const y = d.you[d.ya], f = d.foe[d.fa];
  const tm = effectiveness(f.type, y.type);
  const m = MOVES[f.type];
  let dmg = f.atk * (sig ? 2 : 1) * tm * roll(d, 'f');
  if (d.guard) {
    if (sig) {
      dmg *= GUARDED_SIG; d.staggered = true; d.stats.blocks++;
      ev.push({ type: 'block', text: `Blocked! ${nameOf(f)} is off balance — your next hit does ×1.5.` });
    } else dmg *= GUARD_MULT;
  }
  const n = Math.max(1, Math.round(dmg));
  y.hp = Math.max(0, y.hp - n);
  ev.push({ type: 'foe-hit', amount: n, mult: tm, text: `${nameOf(f)} used ${sig ? m.sig : m.strike}: ${n} damage${tm > 1 ? ' — super effective!' : tm < 1 ? ' — not very effective.' : ''}${d.guard ? ' (guarded)' : ''}` });
}

function foeTurn(d: DuelState, ev: DuelEvent[]) {
  const w = WARDEN_BY_ID[d.warden];
  const f = d.foe[d.fa], y = d.you[d.ya];
  // Smart swap: tier 3+ Wardens pull out a Lingerling that is weak against yours.
  if (w.tier >= 3 && !d.charging && !f.swapped && effectiveness(y.type, f.type) > 1) {
    const alt = d.foe.findIndex((o, i) => i !== d.fa && !o.tired && effectiveness(y.type, o.type) <= 1);
    if (alt >= 0) {
      f.swapped = true;
      d.fa = alt;
      d.foe[alt].swapped = true;
      ev.push({ type: 'swap', text: `${w.name} swaps ${nameOf(f)} for ${nameOf(d.foe[alt])}!` });
      return;
    }
  }
  const move = foeIntent(d);
  if (move !== 'sig') f.pi++;
  if (move === 'strike') hitYou(d, false, ev);
  else if (move === 'guard') { d.foeGuard = true; ev.push({ type: 'info', text: `${nameOf(f)} raises its guard.` }); }
  else if (move === 'charge') { d.charging = true; ev.push({ type: 'charge', text: `${nameOf(f)} is charging ${MOVES[f.type].sig}! Guard next turn.` }); }
  else { d.charging = false; f.pi++; hitYou(d, true, ev); }
}

/** Apply your action and the Warden's reply. Returns a new state. */
export function actDuel(prev: DuelState, a: DuelAction): { d: DuelState; events: DuelEvent[] } {
  const ev: DuelEvent[] = [];
  if (!canAct(prev, a).ok) return { d: prev, events: ev };
  const d = clone(prev);
  const y = () => d.you[d.ya];
  const m = MOVES[y().type];
  let foeActs = true;

  switch (a.kind) {
    case 'strike': hitFoe(d, 1, m.strike, ev); d.spirit = Math.min(SPIRIT_MAX, d.spirit + 1); break;
    case 'sig': d.spirit -= SIG_COST; d.stats.sigs++; hitFoe(d, 2, m.sig, ev); break;
    case 'guard': d.guard = true; d.spirit = Math.min(SPIRIT_MAX, d.spirit + 2); ev.push({ type: 'info', text: `${nameOf(y())} braces itself. +2 Spirit.` }); break;
    case 'cheer': {
      d.cheerUsed = true;
      const before = y().hp; y().hp = Math.min(y().maxHp, y().hp + Math.round(y().maxHp * 0.4));
      ev.push({ type: 'heal', amount: y().hp - before, text: `You cheer on ${nameOf(y())}! +${y().hp - before} HP.` });
      break;
    }
    case 'swap': {
      const free = d.mustSwap;
      d.ya = a.to; d.mustSwap = false; d.stats.swaps++;
      ev.push({ type: 'swap', text: `Go, ${nameOf(y())}!` });
      if (free) foeActs = false;
      break;
    }
  }

  const f = d.foe[d.fa];
  if (f.hp <= 0 && !f.tired) {
    f.tired = true; d.charging = false; d.foeGuard = false; d.staggered = false;
    ev.push({ type: 'tired', text: `${nameOf(f)} is tired out!` });
    const next = bestFoeIndex(d);
    if (next < 0) { d.outcome = 'won'; d.log.push(...ev.map((e) => e.text)); return { d, events: ev }; }
    d.fa = next;
    ev.push({ type: 'swap', text: `${WARDEN_BY_ID[d.warden].name} sends out ${nameOf(d.foe[next])}!` });
    foeActs = false;
  }

  if (foeActs) foeTurn(d, ev);
  d.guard = false;

  if (y().hp <= 0 && !y().tired) {
    y().tired = true;
    ev.push({ type: 'tired', text: `${nameOf(y())} is tired out!` });
    if (d.you.every((x) => x.tired)) d.outcome = 'lost';
    else d.mustSwap = true;
  }
  d.turn++;
  d.log.push(...ev.map((e) => e.text));
  if (d.log.length > 40) d.log.splice(0, d.log.length - 40);
  return { d, events: ev };
}

/** Best team suggestion from what you have caught: counters to the Warden's types first, then strongest. */
export function suggestTeam(warden: WardenId, caught: string[], s: YourStats): string[] {
  const w = WARDEN_BY_ID[warden];
  const foeTypes = w.team.map((id) => SPECIES_BY_ID[id].type);
  const score = (id: string) => {
    const t = SPECIES_BY_ID[id].type;
    const off = foeTypes.reduce((a, ft) => a + effectiveness(t, ft), 0) / foeTypes.length;
    const def = foeTypes.reduce((a, ft) => a + effectiveness(ft, t), 0) / foeTypes.length;
    const f = yourFighter(id, s);
    return off * 2 - def + (f.atk + f.maxHp / 4) / 40;
  };
  const sorted = [...caught].sort((a, b) => score(b) - score(a));
  // prefer variety: don't take three of the same type if alternatives exist
  const out: string[] = [];
  for (const id of sorted) { if (out.length >= MAX_TEAM) break; if (out.filter((o) => SPECIES_BY_ID[o].type === SPECIES_BY_ID[id].type).length < 2) out.push(id); }
  for (const id of sorted) { if (out.length >= MAX_TEAM) break; if (!out.includes(id)) out.push(id); }
  return out;
}

/** Light structural check for saved duels. */
export function isValidDuel(d: any): boolean {
  if (!d || typeof d !== 'object' || d.v !== 1 || !WARDEN_BY_ID[d.warden as WardenId]) return false;
  const okF = (f: any) => f && SPECIES_BY_ID[f.id] && typeof f.hp === 'number' && typeof f.maxHp === 'number' && typeof f.atk === 'number';
  return Array.isArray(d.you) && d.you.length >= 1 && d.you.length <= MAX_TEAM && d.you.every(okF)
    && Array.isArray(d.foe) && d.foe.length >= 1 && d.foe.every(okF)
    && d.ya >= 0 && d.ya < d.you.length && d.fa >= 0 && d.fa < d.foe.length && typeof d.spirit === 'number';
}
