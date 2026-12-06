/**
 * Field Medals (long-term goals with bronze / silver / gold tiers), the daily
 * check-in streak, and the Sanctuary (pet your Lingerlings once a day).
 * Pure rules, no DOM. Nothing here touches location: days are local day numbers.
 */
import { SPECIES, SPECIES_BY_ID } from '../data/species';
import { TYPE_IDS } from '../data/types';
import { addBond, BOND_MAX, bondOf } from './station';
import { addXp, type Profile } from './profile';
import { badgeCount } from './wardens';

// ------------------------------------------------------------------ rewards
export interface Reward { coins?: number; jars?: number; gilded?: number; residue?: number; xp?: number }

export function grant(p: Profile, r: Reward): { levels: number } {
  p.coins += r.coins ?? 0;
  p.jars += r.jars ?? 0;
  p.gilded += r.gilded ?? 0;
  p.residue += r.residue ?? 0;
  return r.xp ? addXp(p, r.xp) : { levels: 0 };
}

export function rewardText(r: Reward): string {
  const out: string[] = [];
  if (r.coins) out.push(`${r.coins} coins`);
  if (r.jars) out.push(`${r.jars} Field Jar${r.jars > 1 ? 's' : ''}`);
  if (r.gilded) out.push(`${r.gilded} Gilded Jar${r.gilded > 1 ? 's' : ''}`);
  if (r.residue) out.push(`${r.residue} Residue`);
  if (r.xp) out.push(`${r.xp} XP`);
  return out.join(' · ');
}

// ------------------------------------------------------------------ daily streak
export interface StreakState { day: number; count: number; best: number; total: number }

/** Rewards for day 1–7 of a streak; day 7 repeats from then on. */
export const STREAK_REWARDS: Reward[] = [
  { coins: 30 },
  { jars: 2 },
  { coins: 50, xp: 20 },
  { residue: 6 },
  { jars: 3 },
  { coins: 80, xp: 40 },
  { gilded: 1, coins: 100 },
];

export function streakReward(count: number): Reward { return STREAK_REWARDS[Math.min(count, 7) - 1]; }

/** Check in for today. Returns null if already checked in today. */
export function checkIn(p: Profile, day: number): { count: number; reward: Reward; broken: boolean; levels: number } | null {
  const s = p.streak;
  if (s && s.day === day) return null;
  const cont = !!s && s.day === day - 1;
  const count = cont ? s!.count + 1 : 1;
  const broken = !!s && !cont && s.count > 1;
  p.streak = { day, count, best: Math.max(s?.best ?? 0, count), total: (s?.total ?? 0) + 1 };
  const reward = streakReward(count);
  const { levels } = grant(p, reward);
  return { count, reward, broken, levels };
}

// ------------------------------------------------------------------ medals
export type Tier = 1 | 2 | 3;
export const TIER_NAME = ['', 'Bronze', 'Silver', 'Gold'] as const;
export interface Medal { id: string; name: string; text: string; /** ic-* icon class name */ icon: string; goals: [number, number, number]; metric: (p: Profile) => number }

const owned = (p: Profile) => SPECIES.filter((s) => (p.guide[s.id]?.captures ?? 0) > 0);
export const MEDALS: Medal[] = [
  { id: 'catalog', name: 'Cataloguer', text: 'Catalog different Lingerlings.', icon: 'note', goals: [5, 15, 30], metric: (p) => Object.values(p.guide).filter((g) => g.state === 'cataloged').length },
  { id: 'captures', name: 'Jar Juggler', text: 'Capture Lingerlings (duplicates count).', icon: 'jar', goals: [10, 40, 120], metric: (p) => p.totals.captures },
  { id: 'battles', name: 'Field Veteran', text: 'Finish encounters.', icon: 'spark', goals: [10, 50, 150], metric: (p) => p.totals.battles },
  { id: 'types', name: 'Rainbow Researcher', text: 'Own a Lingerling of each type.', icon: 'lingerling', goals: [4, 8, TYPE_IDS.length], metric: (p) => new Set(owned(p).map((s) => s.type)).size },
  { id: 'evolve', name: 'Metamorphosis', text: 'Evolve Lingerlings.', icon: 'gilded', goals: [1, 4, 10], metric: (p) => p.totals.evolutions ?? 0 },
  { id: 'gleam', name: 'Gleam Seeker', text: 'Find gleaming variants.', icon: 'spark', goals: [1, 3, 8], metric: (p) => Object.values(p.guide).reduce((n, g) => n + (g.variants ?? 0), 0) },
  { id: 'rare', name: 'Rarity Hunter', text: 'Own Rare or rarer Lingerlings.', icon: 'gilded', goals: [1, 4, 10], metric: (p) => owned(p).filter((s) => s.tier >= 3).length },
  { id: 'bond', name: 'Best Friends', text: 'Reach max Bond with Lingerlings.', icon: 'team', goals: [1, 3, 6], metric: (p) => Object.keys(p.bond ?? {}).filter((id) => bondOf(p, id) >= BOND_MAX).length },
  { id: 'badges', name: 'Badge Collector', text: 'Earn Warden badges.', icon: 'crate', goals: [1, 5, 11], metric: (p) => badgeCount(p) },
  { id: 'duels', name: 'Duelist', text: 'Win Warden duels (rematches count).', icon: 'ap', goals: [3, 15, 40], metric: (p) => p.wardens?.wins ?? 0 },
  { id: 'trips', name: 'Trailblazer', text: 'Complete expeditions.', icon: 'tea', goals: [3, 15, 40], metric: (p) => p.station?.trips ?? 0 },
  { id: 'lessons', name: 'Top of the Class', text: 'Answer lesson questions correctly.', icon: 'note', goals: [9, 45, 120], metric: (p) => p.station?.lessons ?? 0 },
  { id: 'streak', name: 'Regular', text: 'Best daily check-in streak.', icon: 'requests', goals: [3, 7, 30], metric: (p) => p.streak?.best ?? 0 },
  { id: 'pets', name: 'Gentle Hands', text: 'Pet Lingerlings in the Sanctuary.', icon: 'team', goals: [10, 60, 200], metric: (p) => p.sanctuary?.total ?? 0 },
  { id: 'level', name: 'Senior Researcher', text: 'Reach researcher levels.', icon: 'spark', goals: [5, 10, 20], metric: (p) => p.level },
];
export const MEDAL_BY_ID: Record<string, Medal> = Object.fromEntries(MEDALS.map((m) => [m.id, m]));

export function medalReward(tier: Tier): Reward {
  return tier === 1 ? { coins: 60, jars: 2 } : tier === 2 ? { coins: 150, jars: 3, residue: 6 } : { coins: 300, gilded: 2, xp: 120 };
}

/** Tier reached by the metric right now (0–3). */
export function reached(p: Profile, m: Medal): number { const v = m.metric(p); return m.goals.filter((g) => v >= g).length; }
export function claimedTier(p: Profile, id: string): number { return p.medals?.[id] ?? 0; }
export function claimable(p: Profile): Medal[] { return MEDALS.filter((m) => reached(p, m) > claimedTier(p, m.id)); }

export function claimMedal(p: Profile, id: string): { tier: Tier; reward: Reward; levels: number } | null {
  const m = MEDAL_BY_ID[id];
  if (!m) return null;
  const c = claimedTier(p, id);
  if (reached(p, m) <= c) return null;
  const tier = (c + 1) as Tier;
  p.medals = { ...(p.medals ?? {}), [id]: tier };
  const reward = medalReward(tier);
  return { tier, reward, levels: grant(p, reward).levels };
}

// ------------------------------------------------------------------ Sanctuary
export interface SanctuaryState { day: number; petted: string[]; total: number }
export const PETS_PER_DAY = 5;
export const PET_BOND = 3;

export function sanctuary(p: Profile, day: number): SanctuaryState {
  p.sanctuary ??= { day, petted: [], total: 0 };
  if (p.sanctuary.day !== day) p.sanctuary = { day, petted: [], total: p.sanctuary.total };
  return p.sanctuary;
}
export function residents(p: Profile): string[] {
  return owned(p).sort((a, b) => bondOf(p, b.id) - bondOf(p, a.id) || b.tier - a.tier).slice(0, 12).map((s) => s.id);
}
export function petsLeft(p: Profile, day: number): number { return Math.max(0, PETS_PER_DAY - sanctuary(p, day).petted.length); }

export function pet(p: Profile, id: string, day: number): { ok: boolean; why?: string; text?: string } {
  const sp = SPECIES_BY_ID[id];
  if (!sp || (p.guide[id]?.captures ?? 0) < 1) return { ok: false, why: 'Not in your Sanctuary' };
  const s = sanctuary(p, day);
  if (s.petted.includes(id)) return { ok: false, why: `${sp.name} already had a pet today` };
  if (s.petted.length >= PETS_PER_DAY) return { ok: false, why: 'Your hands are tired — come back tomorrow' };
  s.petted.push(id);
  s.total++;
  const r = addBond(p, id, PET_BOND);
  const up = r.after.min > r.before.min ? ` It feels ${r.after.name.toLowerCase()} with you now!` : '';
  return { ok: true, text: `${sp.name} loved that! +${PET_BOND} Bond.${up}` };
}

// ------------------------------------------------------------------ validation
const isInt = (v: unknown, lo = 0, hi = 1e9) => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
export function validExtras(p: any): string | null {
  if (p.streak !== undefined && !(p.streak && isInt(p.streak.day) && isInt(p.streak.count, 1) && isInt(p.streak.best, 1) && isInt(p.streak.total))) return 'bad streak';
  if (p.medals !== undefined && !(p.medals && typeof p.medals === 'object' && Object.entries<any>(p.medals).every(([k, v]) => MEDAL_BY_ID[k] && isInt(v, 0, 3)))) return 'bad medals';
  if (p.sanctuary !== undefined && !(p.sanctuary && isInt(p.sanctuary.day) && isInt(p.sanctuary.total) && Array.isArray(p.sanctuary.petted) && p.sanctuary.petted.every((id: unknown) => typeof id === 'string' && SPECIES_BY_ID[id as string]))) return 'bad sanctuary';
  return null;
}
