/**
 * Field Station: three helpers, each a way to progress without catching.
 *   Professor Wren — daily lessons (a three-question quiz) for XP and coins.
 *   Dr. Mossby     — heals you; checkups and treats raise Bond with your Lingerlings.
 *   Ranger Juno    — real-time expeditions: send a Lingerling away, it comes back with loot.
 * Pure rules, no DOM. Nothing here touches location.
 */
import { fnv1a, mulberry32 } from '../shared/core';
import { HABITAT_LABEL, SPECIES, SPECIES_BY_ID, type Habitat } from '../data/species';
import { STRONG, TYPES, TYPE_IDS, counters, effectiveness, type ElemType } from '../data/types';
import type { BattleState } from './battle';
import { addXp, maxHp, type Profile } from './profile';
import { trackStation } from './requests';

// ------------------------------------------------------------------ state
export interface Expedition { dest: DestId; id: string; start: number; end: number; seed: number }
export interface StationState {
  quiz?: { day: number; answers: (number | null)[] };
  care?: { day: number; checkups: string[] };
  expeditions: Expedition[];
  lessons?: number;
  trips?: number;
}

export function station(p: Profile): StationState {
  p.station ??= { expeditions: [] };
  p.station.expeditions ??= [];
  return p.station;
}

// ------------------------------------------------------------------ Bond
export interface BondLevel { name: string; min: number; next: number | null; boost: number }
export const BOND_LEVELS: BondLevel[] = [
  { name: 'Shy', min: 0, next: 20, boost: 0 },
  { name: 'Friendly', min: 20, next: 50, boost: 0 },
  { name: 'Close', min: 50, next: 100, boost: 1 },
  { name: 'Best friends', min: 100, next: null, boost: 2 },
];
export const BOND_MAX = 100;
export function bondOf(p: Pick<Profile, 'bond'>, id: string): number { return Math.max(0, Math.min(BOND_MAX, p.bond?.[id] ?? 0)); }
export function bondLevel(n: number): BondLevel { return [...BOND_LEVELS].reverse().find((l) => n >= l.min)!; }
export function addBond(p: Profile, id: string, n: number): { before: BondLevel; after: BondLevel; value: number } {
  p.bond ??= {};
  const before = bondLevel(bondOf(p, id));
  p.bond[id] = Math.min(BOND_MAX, bondOf(p, id) + n);
  return { before, after: bondLevel(p.bond[id]), value: p.bond[id] };
}

/** Companions grow closer by sharing encounters. Called from resolveBattle. */
export function bondFromBattle(p: Profile, b: BattleState, messages: string[]) {
  if (b.outcome === 'fled') return;
  const n = b.outcome === 'captured' ? 4 : 2;
  for (const id of b.companions) {
    if (!SPECIES_BY_ID[id] || (p.guide[id]?.captures ?? 0) < 1) continue;
    const r = addBond(p, id, n);
    if (r.after.min > r.before.min) messages.push(`${SPECIES_BY_ID[id].name} feels ${r.after.name.toLowerCase()} with you now!${r.after.boost ? ` Team boost +${r.after.boost}.` : ''}`);
  }
}

// ------------------------------------------------------------------ Dr. Mossby
export const CHECKUPS_PER_DAY = 3;
export const CHECKUP_BOND = 8;
export const TREATS = {
  berry: { name: 'Sunberry Treat', cost: 25, pay: 'coins' as const, bond: 15, text: 'A sweet, sticky berry. Every Lingerling loves them.' },
  crystal: { name: 'Residue Crystal', cost: 3, pay: 'residue' as const, bond: 12, text: 'Pressed Residue that sparkles. Crunchy!' },
};
export type TreatId = keyof typeof TREATS;

function careToday(p: Profile, day: number) {
  const st = station(p);
  if (!st.care || st.care.day !== day) st.care = { day, checkups: [] };
  return st.care;
}
export function checkupsLeft(p: Profile, day: number): number { return CHECKUPS_PER_DAY - careToday(p, day).checkups.length; }
export function hadCheckup(p: Profile, id: string, day: number): boolean { return careToday(p, day).checkups.includes(id); }

export function canCare(p: Profile, id: string): { ok: boolean; why?: string } {
  if (!SPECIES_BY_ID[id] || (p.guide[id]?.captures ?? 0) < 1) return { ok: false, why: 'Capture it first' };
  if (onExpedition(p, id)) return { ok: false, why: 'Away on an expedition' };
  if (bondOf(p, id) >= BOND_MAX) return { ok: false, why: 'Already best friends' };
  return { ok: true };
}

export function checkup(p: Profile, id: string, day: number, messages: string[] = []): { ok: boolean; why?: string; text?: string } {
  const c = canCare(p, id);
  if (!c.ok) return c;
  const care = careToday(p, day);
  if (care.checkups.includes(id)) return { ok: false, why: 'Already checked today' };
  if (care.checkups.length >= CHECKUPS_PER_DAY) return { ok: false, why: 'No checkups left today' };
  care.checkups.push(id);
  const r = addBond(p, id, CHECKUP_BOND);
  trackStation(p, 'care', 1, messages);
  const sp = SPECIES_BY_ID[id];
  return { ok: true, text: `${sp.name} got a checkup: ${checkupLine(sp.id, day)} Bond +${CHECKUP_BOND}${r.after.min > r.before.min ? ` — now ${r.after.name}!` : '.'}` };
}

const CHECKUP_LINES = [
  'healthy and bouncy!', 'a little sleepy, but happy.', 'very proud of its last capture.', 'ticklish behind the ears.',
  'in tip-top shape.', 'hungry for a snack.', 'glowing with good health.', 'wiggling with excitement.',
];
function checkupLine(id: string, day: number) { return CHECKUP_LINES[fnv1a(id + '|' + day) % CHECKUP_LINES.length]; }

export function giveTreat(p: Profile, id: string, treat: TreatId, messages: string[] = []): { ok: boolean; why?: string; text?: string } {
  const c = canCare(p, id);
  if (!c.ok) return c;
  const t = TREATS[treat];
  if (t.pay === 'coins' && p.coins < t.cost) return { ok: false, why: `Needs ${t.cost} coins` };
  if (t.pay === 'residue' && p.residue < t.cost) return { ok: false, why: `Needs ${t.cost} Residue` };
  if (t.pay === 'coins') p.coins -= t.cost; else p.residue -= t.cost;
  const r = addBond(p, id, t.bond);
  trackStation(p, 'care', 1, messages);
  return { ok: true, text: `${SPECIES_BY_ID[id].name} loved the ${t.name}! Bond +${t.bond}${r.after.min > r.before.min ? ` — now ${r.after.name}!` : '.'}` };
}

/** Free full heal (also ends the 30-second recovery after a defeat). */
export function clinicHeal(p: Profile, now: number): { ok: boolean; why?: string } {
  if (p.battle) return { ok: false, why: 'Finish your encounter first' };
  p.hp = maxHp(p); p.hpAt = now; p.recoverUntil = 0;
  return { ok: true };
}

// ------------------------------------------------------------------ Ranger Juno
export type DestId = 'meadow' | 'quarry' | 'harbor' | 'hills';
export interface Destination { name: string; minutes: number; types: ElemType[]; coins: number; residue: number; level: number; find: number; blurb: string; colors: [string, string] }
export const DESTS: Record<DestId, Destination> = {
  meadow: { name: 'Sunflower Meadow', minutes: 30, types: ['leaf', 'gale', 'glow'], coins: 25, residue: 1, level: 1, find: 0.15, blurb: 'Tall flowers, warm breezes and glowing mushrooms.', colors: ['#ffd23a', '#7cd36b'] },
  quarry: { name: 'Old Quarry', minutes: 60, types: ['stone', 'terra', 'steel'], coins: 45, residue: 2, level: 2, find: 0.25, blurb: 'Rocky ledges, rusty machines and soft digging dirt.', colors: ['#b9a58a', '#7c93a8'] },
  harbor: { name: 'Misty Harbor', minutes: 120, types: ['tide', 'frost', 'spark'], coins: 80, residue: 4, level: 3, find: 0.35, blurb: 'Foggy docks, icy spray and buzzing harbor lights.', colors: ['#3a7ee0', '#6fd0de'] },
  hills: { name: 'Ember Hills', minutes: 240, types: ['ember', 'shade', 'stone'], coins: 150, residue: 7, level: 5, find: 0.5, blurb: 'Warm volcanic hills with long, spooky shadows.', colors: ['#ee5a2c', '#6b5aa6'] },
};
export const DEST_IDS = Object.keys(DESTS) as DestId[];
export const TYPE_MATCH_MULT = 1.5;

export function expeditionSlots(p: Profile): number { return p.level >= 6 ? 3 : 2; }
export function onExpedition(p: Profile, id: string): boolean { return !!p.station?.expeditions?.some((e) => e.id === id); }

export function canSend(p: Profile, id: string, dest: DestId): { ok: boolean; why?: string } {
  const d = DESTS[dest];
  if (!d) return { ok: false, why: 'Unknown place' };
  if (p.level < d.level) return { ok: false, why: `Reach level ${d.level}` };
  if (!SPECIES_BY_ID[id] || (p.guide[id]?.captures ?? 0) < 1) return { ok: false, why: 'Capture it first' };
  if (p.companions.includes(id)) return { ok: false, why: 'Unequip it first (companions stay with you)' };
  if (onExpedition(p, id)) return { ok: false, why: 'Already exploring' };
  if (station(p).expeditions.length >= expeditionSlots(p)) return { ok: false, why: 'All expedition slots are busy' };
  return { ok: true };
}

export function sendExpedition(p: Profile, id: string, dest: DestId, now: number): { ok: boolean; why?: string } {
  const c = canSend(p, id, dest);
  if (!c.ok) return c;
  const st = station(p);
  st.expeditions.push({ dest, id, start: now, end: now + DESTS[dest].minutes * 60_000, seed: fnv1a(`${id}|${dest}|${now}|${p.nonce}`) });
  p.nonce++;
  return { ok: true };
}

export interface ExpeditionReward { coins: number; residue: number; jars: number; find: string | null; match: boolean; bond: number }

/** Deterministic reward for an expedition (shown as an estimate before it ends). */
export function expeditionReward(e: Expedition): ExpeditionReward {
  const d = DESTS[e.dest];
  const sp = SPECIES_BY_ID[e.id];
  const rng = mulberry32(e.seed);
  const match = d.types.includes(sp.type);
  const tier = sp.evolvedFrom ? 3 : Math.min(sp.tier, 6);
  const mult = (1 + 0.15 * (tier - 1)) * (match ? TYPE_MATCH_MULT : 1);
  const coins = Math.round(d.coins * mult);
  const residue = d.residue + (match ? 1 : 0);
  const jars = d.minutes >= 120 ? 1 : rng() < 0.3 ? 1 : 0;
  let find: string | null = null;
  const findRoll = rng();
  if (findRoll < d.find * (match ? 1 : 0.5)) {
    const pool = SPECIES.filter((s) => d.types.includes(s.type) && s.tier <= 2 && !s.evolvedFrom);
    if (pool.length) find = pool[Math.floor(rng() * pool.length)].id;
  }
  return { coins, residue, jars, find, match, bond: 5 };
}

export function expeditionsReady(p: Profile, now: number): number {
  return (p.station?.expeditions ?? []).filter((e) => now >= e.end).length;
}

export function claimExpedition(p: Profile, index: number, now: number, messages: string[]): { ok: boolean; why?: string; reward?: ExpeditionReward; newFind?: boolean } {
  const st = station(p);
  const e = st.expeditions[index];
  if (!e) return { ok: false, why: 'Nothing here' };
  if (now < e.end) return { ok: false, why: 'Still exploring' };
  const r = expeditionReward(e);
  st.expeditions.splice(index, 1);
  st.trips = (st.trips ?? 0) + 1;
  p.coins += r.coins; p.residue += r.residue; p.jars += r.jars;
  addBond(p, e.id, r.bond);
  let newFind = false;
  if (r.find) {
    const g = p.guide[r.find];
    newFind = !g || g.captures < 1;
    if (g) { g.state = 'cataloged'; g.captures++; g.copies = (g.copies ?? Math.max(0, g.captures - 1)) + 1; g.seen++; }
    else p.guide[r.find] = { state: 'cataloged', seen: 1, captures: 1, firstSeen: now, copies: 1 };
    p.totals.captures++;
  }
  trackStation(p, 'expedition', 1, messages);
  return { ok: true, reward: r, newFind };
}

// ------------------------------------------------------------------ Professor Wren
export type QuizKind = 'counter' | 'species-type' | 'habitat' | 'matchup';
export interface QuizQ { kind: QuizKind; prompt: string; options: string[]; answer: number; explain: string; species?: string; types?: ElemType[] }
export const QUIZ_XP = 30;
export const QUIZ_COINS = 15;
export const QUIZ_WRONG_XP = 5;

const typeName = (t: ElemType) => `${TYPES[t].label} (${TYPES[t].plain})`;

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Three questions per day. Species questions prefer Lingerlings you have already met. */
export function quizForDay(day: number, p: Pick<Profile, 'guide'>): QuizQ[] {
  const rng = mulberry32(fnv1a('quiz|' + day));
  const met = SPECIES.filter((s) => p.guide[s.id] && s.tier !== 4);
  const pool = met.length >= 4 ? met : SPECIES.filter((s) => s.tier === 1);
  const pick = <T>(a: T[]) => a[Math.floor(rng() * a.length)];
  const make: Record<QuizKind, () => QuizQ> = {
    counter: () => {
      const t = pick(TYPE_IDS.filter((x) => counters(x).length > 0));
      const good = pick(counters(t));
      const bad = shuffle(TYPE_IDS.filter((x) => x !== good && x !== t && effectiveness(x, t) <= 1), rng).slice(0, 2);
      const opts = shuffle([good, ...bad], rng);
      return { kind: 'counter', prompt: `Which type is strong against ${typeName(t)}?`, options: opts.map(typeName), answer: opts.indexOf(good), types: [t, good],
        explain: `${TYPES[good].label} beats ${TYPES[t].label}: its hits do ×1.5. Lead with a ${TYPES[good].label} companion when you meet ${TYPES[t].label} Lingerlings.` };
    },
    'species-type': () => {
      const s = pick(pool);
      const wrong = shuffle(TYPE_IDS.filter((x) => x !== s.type), rng).slice(0, 2);
      const opts = shuffle([s.type, ...wrong], rng);
      return { kind: 'species-type', prompt: `What type is ${s.name}?`, options: opts.map(typeName), answer: opts.indexOf(s.type), species: s.id, types: [s.type],
        explain: `${s.name} is ${TYPES[s.type].label} type. ${TYPES[s.type].blurb}` };
    },
    habitat: () => {
      const s = pick(pool.filter((x) => x.habitat !== 'neutral'));
      const habs: Habitat[] = ['urban', 'water', 'green', 'transit'];
      const wrong = shuffle(habs.filter((h) => h !== s.habitat), rng).slice(0, 2);
      const opts = shuffle([s.habitat, ...wrong], rng);
      return { kind: 'habitat', prompt: `Where are you most likely to find ${s.name}?`, options: opts.map((h) => HABITAT_LABEL[h]), answer: opts.indexOf(s.habitat), species: s.id,
        explain: `${s.name} lives in ${HABITAT_LABEL[s.habitat]} places. ${s.timeClue}` };
    },
    matchup: () => {
      const a = pick(TYPE_IDS);
      const want = pick([1.5, 1, 0.75]);
      const cands = TYPE_IDS.filter((d) => effectiveness(a, d) === want);
      const d = cands.length ? pick(cands) : pick(TYPE_IDS);
      const m = effectiveness(a, d);
      const opts = ['Super effective (×1.5)', 'Normal (×1)', 'Not very effective (×0.75)'];
      const answer = m > 1 ? 0 : m < 1 ? 2 : 1;
      const why = m > 1 ? `${TYPES[a].label} is strong against ${TYPES[d].label}.` : m < 1 ? `${TYPES[d].label} resists ${TYPES[a].label} (${TYPES[d].label} is strong against it).` : `Neither type has the edge — ${TYPES[a].label} is strong against ${STRONG[a].map((x) => TYPES[x].label).join(', ')}.`;
      return { kind: 'matchup', prompt: `A ${TYPES[a].label} Lingerling hits a ${TYPES[d].label} one. How well does it work?`, options: opts, answer, types: [a, d], explain: why };
    },
  };
  const kinds = shuffle<QuizKind>(['counter', 'species-type', 'habitat', 'matchup'], rng).slice(0, 3);
  return kinds.map((k) => make[k]());
}

export function quizState(p: Profile, day: number) {
  const st = station(p);
  if (!st.quiz || st.quiz.day !== day) st.quiz = { day, answers: [null, null, null] };
  return st.quiz;
}

export function answerQuiz(p: Profile, day: number, i: number, choice: number, messages: string[]): { ok: boolean; why?: string; correct?: boolean; xp?: number; coins?: number; levels?: number; perfect?: boolean } {
  const qs = quizForDay(day, p);
  const q = qs[i];
  if (!q) return { ok: false, why: 'No such question' };
  const st = quizState(p, day);
  if (st.answers[i] !== null) return { ok: false, why: 'Already answered' };
  st.answers[i] = choice;
  const correct = choice === q.answer;
  const xp = correct ? QUIZ_XP : QUIZ_WRONG_XP;
  const coins = correct ? QUIZ_COINS : 0;
  p.coins += coins;
  const { levels } = addXp(p, xp);
  if (correct) { station(p).lessons = (station(p).lessons ?? 0) + 1; trackStation(p, 'quiz', 1, messages); }
  const perfect = st.answers.every((a, j) => a !== null && a === qs[j].answer);
  if (perfect) { p.gilded++; messages.push('Perfect lesson! Professor Wren gives you a Gilded Jar.'); }
  return { ok: true, correct, xp, coins, levels, perfect };
}

