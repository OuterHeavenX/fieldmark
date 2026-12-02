/**
 * Daily Requests: three small tasks per local day, picked deterministically from the date.
 * Each completed request pays out immediately; finishing all three pays a bonus.
 */
import { fnv1a, mulberry32 } from '../shared/core';
import { SPECIES_BY_ID, type Habitat } from '../data/species';
import type { BattleState } from './battle';
import type { Profile } from './profile';

export type RequestKind = 'capture' | 'capture-habitat' | 'capture-uncommon' | 'disperse' | 'brace' | 'companion' | 'survey';
export interface Request { kind: RequestKind; target: number; habitat?: Habitat; coins: number; jars: number; text: string }
export interface RequestsState { day: number; list: Request[]; progress: number[]; done: boolean[]; bonus: boolean }

export const BONUS = { coins: 60, jars: 2 };

const HABS: Habitat[] = ['urban', 'water', 'green', 'transit'];

export function requestsForDay(day: number): Request[] {
  const rng = mulberry32(fnv1a('requests|' + day));
  const pool: (() => Request)[] = [
    () => { const n = 2 + Math.floor(rng() * 3); return { kind: 'capture', target: n, coins: 20 * n, jars: 0, text: `Capture ${n} Lingerlings` }; },
    () => { const h = HABS[Math.floor(rng() * 4)]; return { kind: 'capture-habitat', target: 1, habitat: h, coins: 50, jars: 1, text: `Capture ${/^[aeiou]/.test(h) ? 'an' : 'a'} ${h[0].toUpperCase() + h.slice(1)} Lingerling` }; },
    () => ({ kind: 'capture-uncommon', target: 1, coins: 60, jars: 1, text: 'Capture an Uncommon or rarer Lingerling' }),
    () => { const n = 2 + Math.floor(rng() * 2); return { kind: 'disperse', target: n, coins: 15 * n, jars: 0, text: `Disperse ${n} Lingerlings` }; },
    () => ({ kind: 'brace', target: 2, coins: 40, jars: 0, text: 'Brace 2 released charges' }),
    () => ({ kind: 'companion', target: 4, coins: 40, jars: 0, text: 'Use companion abilities 4 times' }),
    () => ({ kind: 'survey', target: 2, coins: 30, jars: 0, text: 'Survey for leads twice' }),
  ];
  const picks: number[] = [];
  while (picks.length < 3) { const i = Math.floor(rng() * pool.length); if (!picks.includes(i)) picks.push(i); }
  return picks.sort((a, b) => a - b).map((i) => pool[i]());
}

export function ensureRequests(p: Profile, day: number): boolean {
  if (p.requests && p.requests.day === day) return false;
  const list = requestsForDay(day);
  p.requests = { day, list, progress: list.map(() => 0), done: list.map(() => false), bonus: false };
  return true;
}

function bump(p: Profile, match: (r: Request) => number, messages: string[]) {
  const st = p.requests;
  if (!st) return;
  st.list.forEach((r, i) => {
    if (st.done[i]) return;
    const add = match(r);
    if (!add) return;
    st.progress[i] = Math.min(r.target, st.progress[i] + add);
    if (st.progress[i] >= r.target) {
      st.done[i] = true;
      p.coins += r.coins; p.jars += r.jars;
      messages.push(`Daily Request done: ${r.text} (+${r.coins} coins${r.jars ? `, +${r.jars} Field Jar` : ''}).`);
    }
  });
  if (!st.bonus && st.done.every(Boolean)) {
    st.bonus = true;
    p.coins += BONUS.coins; p.jars += BONUS.jars;
    messages.push(`All Daily Requests complete! Bonus +${BONUS.coins} coins and +${BONUS.jars} Field Jars.`);
  }
}

/** Track a resolved battle. Called from resolveBattle so it shares the same atomic save. */
export function trackBattle(p: Profile, b: BattleState, messages: string[]) {
  const sp = SPECIES_BY_ID[b.speciesId];
  bump(p, (r) => {
    switch (r.kind) {
      case 'capture': return b.outcome === 'captured' ? 1 : 0;
      case 'capture-habitat': return b.outcome === 'captured' && sp.habitat === r.habitat ? 1 : 0;
      case 'capture-uncommon': return b.outcome === 'captured' && sp.tier >= 2 && sp.tier !== 4 ? 1 : 0;
      case 'disperse': return b.outcome === 'dispersed' ? 1 : 0;
      case 'brace': return b.stats.bracedReleases;
      case 'companion': return b.stats.companionUses;
      default: return 0;
    }
  }, messages);
}

export function trackSurvey(p: Profile, messages: string[]) {
  bump(p, (r) => (r.kind === 'survey' ? 1 : 0), messages);
}
