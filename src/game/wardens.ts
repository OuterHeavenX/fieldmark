/**
 * Chapter 2 progression: Warden badges, rewards, rematches and the rare "Warden's gift" signals.
 * PRIVACY: nothing here stores location — gifts appear as abstract chapter leads beside the player.
 */
import { SPECIES, SPECIES_BY_ID } from '../data/species';
import { TYPE_IDS, type ElemType } from '../data/types';
import { BADGE_NAME, TYPE_WARDENS, WARDEN_BY_ID, WARDEN_IDS, type WardenId } from '../data/wardens';
import { addXp, type Profile } from './profile';
import { apMax } from './economy';
import { addBond } from './station';
import { MAX_TEAM, isValidDuel, startDuel, type DuelState, type YourStats } from './duel';
import { fnv1a } from '../shared/core';

export interface WardenState {
  /** first-win timestamps */
  badges: Partial<Record<WardenId, number>>;
  /** gift Lingerling caught */
  gifts: Partial<Record<ElemType, boolean>>;
  /** gift signals that slipped away (a new one appears) */
  tries: Partial<Record<ElemType, number>>;
  /** local day of the last rewarded rematch */
  rematch: Partial<Record<WardenId, number>>;
  /** last team used */
  team: string[];
  wins: number;
  completedAt: number | null;
}

export function wardenState(p: Profile): WardenState {
  p.wardens ??= { badges: {}, gifts: {}, tries: {}, rematch: {}, team: [], wins: 0, completedAt: null };
  return p.wardens;
}

export const badgeCount = (p: Profile) => TYPE_WARDENS.filter((w) => wardenState(p).badges[w.id]).length;
export const caughtIds = (p: Profile) => Object.entries(p.guide).filter(([, g]) => g.captures > 0).map(([id]) => id);

export function duelStats(p: Profile): YourStats {
  return { level: p.level, power: p.attrs.power, resolve: p.attrs.resolve, guide: p.guide, bond: p.bond };
}

export function canChallenge(p: Profile, id: WardenId): { ok: boolean; why?: string } {
  const w = WARDEN_BY_ID[id];
  if (!w) return { ok: false, why: 'Unknown Warden.' };
  const n = badgeCount(p);
  if (n < w.gate) return { ok: false, why: `Earn ${w.gate} badge${w.gate > 1 ? 's' : ''} first (${n}/${w.gate}).` };
  if (p.battle) return { ok: false, why: 'Finish your current encounter first.' };
  if (p.duel) return { ok: false, why: 'You are already in a duel.' };
  if (caughtIds(p).length < 1) return { ok: false, why: 'Capture a Lingerling to build a team.' };
  return { ok: true };
}

export function beginDuel(p: Profile, id: WardenId, team: string[], now: number): { ok: boolean; why?: string } {
  const c = canChallenge(p, id);
  if (!c.ok) return c;
  const t = [...new Set(team)].filter((s) => (p.guide[s]?.captures ?? 0) > 0).slice(0, MAX_TEAM);
  if (!t.length) return { ok: false, why: 'Pick at least one Lingerling.' };
  p.nonce = (p.nonce ?? 0) + 1;
  p.duel = startDuel(id, t, duelStats(p), fnv1a(`duel|${id}|${now}|${p.nonce}`));
  wardenState(p).team = t;
  return { ok: true };
}

export interface DuelResult {
  won: boolean;
  first: boolean;
  rematch: boolean;
  practice: boolean;
  warden: WardenId;
  badge: string | null;
  xp: number;
  levels: number;
  coins: number;
  jars: number;
  gilded: number;
  gift: string | null;
  chapterDone: boolean;
  messages: string[];
}

export const firstWinReward = (tier: number) => ({ xp: 40 + 25 * tier, coins: 60 + 40 * tier, jars: tier >= 2 ? 1 : 2, gilded: tier >= 2 ? 1 : 0 });
export const rematchReward = (tier: number) => ({ xp: 15 + 10 * tier, coins: 20 + 15 * tier });

/** The rare Lingerling a Warden sends your way: the strongest wild species of its type (not evolved, not the chapter boss). */
export function giftSpecies(t: ElemType, p?: Profile): string {
  const pool = SPECIES.filter((s) => s.type === t && !s.evolvedFrom && s.tier !== 4 && s.tier <= 5).sort((a, b) => b.tier - a.tier);
  const uncaught = p ? pool.find((s) => (p.guide[s.id]?.captures ?? 0) === 0 && s.tier >= 2) : undefined;
  return (uncaught ?? pool[0]).id;
}

/** Resolve a finished duel exactly once (the caller saves straight after). */
export function resolveDuel(p: Profile, d: DuelState, now: number, day: number): DuelResult {
  const st = wardenState(p);
  const w = WARDEN_BY_ID[d.warden];
  const won = d.outcome === 'won';
  const r: DuelResult = { won, first: false, rematch: false, practice: false, warden: w.id, badge: null, xp: 0, levels: 0, coins: 0, jars: 0, gilded: 0, gift: null, chapterDone: false, messages: [] };
  p.duel = null;
  for (const f of d.you) {
    const b = addBond(p, f.id, won ? 4 : 1);
    if (b.after.min > b.before.min) r.messages.push(`${SPECIES_BY_ID[f.id].name} feels ${b.after.name.toLowerCase()} with you now!`);
  }
  if (!won) { r.messages.push(w.lose); return r; }
  st.wins++;
  if (!st.badges[w.id]) {
    r.first = true;
    st.badges[w.id] = now;
    r.badge = BADGE_NAME[w.id];
    const rw = firstWinReward(w.tier);
    Object.assign(r, { coins: rw.coins, jars: rw.jars, gilded: rw.gilded });
    r.xp = rw.xp;
    if (w.type) {
      r.gift = giftSpecies(w.type, p);
      r.messages.push(`${w.name}’s gift: a rare ${SPECIES_BY_ID[r.gift].name} signal is waiting beside you on the map.`);
    }
    if (w.id === 'grand') {
      st.completedAt = now; r.chapterDone = true;
      r.xp += 150; r.coins += 300; r.gilded += 2;
      r.messages.push('Chapter complete: The Eleven Wardens (+150 XP, +300 coins, +2 Gilded Jars). You are a Grand Researcher!');
    } else if (badgeCount(p) === TYPE_WARDENS.length) {
      r.messages.push('All eleven badges! Grand Warden Halcyon is waiting in the Warden Hall.');
    }
  } else if (st.rematch[w.id] !== day) {
    r.rematch = true;
    st.rematch[w.id] = day;
    const rw = rematchReward(w.tier);
    r.xp = rw.xp; r.coins = rw.coins;
  } else {
    r.practice = true;
    r.messages.push('Practice duel — rematch rewards come back tomorrow.');
  }
  p.coins += r.coins; p.jars += r.jars; p.gilded += r.gilded;
  if (r.xp) r.levels = addXp(p, r.xp).levels;
  if (r.levels > 0) {
    p.ap = Math.max(p.ap, apMax(p)); p.apAt = now;
    p.coins += 25 * r.levels; r.coins += 25 * r.levels;
    r.messages.push(`Level up! AP refilled and +${25 * r.levels} coins.`);
  }
  return r;
}

/** Gift signals (shown with the chapter leads). At most two at a time. */
export function giftLeads(p: Profile): { id: string; speciesId: string; difficulty: 1 | 2 | 3; guided: boolean; clue: string }[] {
  const st = p.wardens;
  if (!st) return [];
  const out = [];
  for (const t of TYPE_IDS) {
    if (!st.badges[t] || st.gifts[t]) continue;
    const sp = giftSpecies(t, p);
    out.push({ id: `w2:gift:${t}:${st.tries[t] ?? 0}`, speciesId: sp, difficulty: Math.min(3, SPECIES_BY_ID[sp].tier) as 1 | 2 | 3, guided: false, clue: `${WARDEN_BY_ID[t].name}’s gift: a rare ${SPECIES_BY_ID[sp].name}, right beside you.` });
    if (out.length >= 2) break;
  }
  return out;
}

/** Called when a wild encounter from a gift lead ends. */
export function onGiftEncounter(p: Profile, lead: string, captured: boolean, messages: string[]) {
  const m = /^w2:gift:([a-z]+):/.exec(lead);
  if (!m || !p.wardens) return;
  const t = m[1] as ElemType;
  if (captured) { p.wardens.gifts[t] = true; messages.push(`You caught ${WARDEN_BY_ID[t].name}’s gift!`); }
  else { p.wardens.tries[t] = (p.wardens.tries[t] ?? 0) + 1; messages.push('The gift signal faded — another will appear beside you soon.'); }
}

/** Chapter 2 banner text. */
export function chapter2Info(p: Profile): { title: string; goal: string } {
  const st = wardenState(p);
  const n = badgeCount(p);
  if (st.completedAt) return { title: 'Chapter 2 complete', goal: 'Grand Researcher! Rematch Wardens daily for rewards and catch their gifts.' };
  if (n >= TYPE_WARDENS.length) return { title: 'The Grand Warden', goal: 'All 11 badges! Challenge Grand Warden Halcyon in the Warden Hall.' };
  return { title: 'The Eleven Wardens', goal: `Earn Warden badges at the Field Station (${n}/${TYPE_WARDENS.length}).` };
}

export function validWardenState(x: any): boolean {
  if (x === undefined) return true;
  if (!x || typeof x !== 'object') return false;
  const ids = new Set<string>(WARDEN_IDS);
  return typeof x.badges === 'object' && Object.keys(x.badges ?? {}).every((k) => ids.has(k))
    && Array.isArray(x.team ?? []) && (x.team ?? []).every((id: string) => SPECIES_BY_ID[id]);
}
export { isValidDuel };
