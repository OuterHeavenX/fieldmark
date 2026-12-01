/**
 * Field economy: AP (Action Points) gate how many encounters you can start per sitting,
 * Field Jars are spent on every Bind, and Residue (from Dispersing) crafts more jars.
 * Pure functions over the Profile; the app persists after each call.
 *
 *   AP max      = 10 + floor(level / 2)          regen 1 AP every 6 minutes (≈ 1 h to full)
 *   AP cost     = Common 1 · Uncommon 2 · Rare 3 · Mythic 4 · chapter lead 1 · first lead free
 *   Jars        = start with 5; +3 daily restock from day two; +1 per level-up; +1 per assignment
 *   Crafting    = 3 Residue → Field Jar · 8 Residue → Gilded Jar (+15% Bind)
 *   Disperse    = release a Lingerling in the capture band for Residue (Common 2 … Mythic 10)
 */
import { SPECIES_BY_ID } from '../data/species';
import type { Profile } from './profile';

export const AP_REGEN_MS = 6 * 60 * 1000;
export const START_JARS = 5;
export const DAILY_JARS = 3;
export const JAR_COST = 3;
export const GILDED_COST = 8;
export const GILDED_BONUS = 0.15;

export function apMax(p: Profile): number { return 10 + Math.floor(p.level / 2); }

/** Current AP, applying real-time regeneration since p.apAt. */
export function currentAp(p: Profile, now: number): number {
  const max = apMax(p);
  if (p.ap >= max) return p.ap;
  const gained = Math.floor(Math.max(0, now - p.apAt) / AP_REGEN_MS);
  return Math.min(max, p.ap + gained);
}

/** Bake regeneration into the stored value (keeps partial progress toward the next point). */
export function settleAp(p: Profile, now: number) {
  const max = apMax(p);
  if (p.ap >= max) { p.apAt = now; return; }
  const elapsed = Math.max(0, now - p.apAt);
  const gained = Math.floor(elapsed / AP_REGEN_MS);
  if (gained <= 0) return;
  p.ap = Math.min(max, p.ap + gained);
  p.apAt = p.ap >= max ? now : p.apAt + gained * AP_REGEN_MS;
}

export function msToNextAp(p: Profile, now: number): number {
  if (currentAp(p, now) >= apMax(p)) return 0;
  const elapsed = Math.max(0, now - p.apAt);
  return AP_REGEN_MS - (elapsed % AP_REGEN_MS);
}

export function encounterCost(speciesId: string, lead: string | null): number {
  if (lead === 'ch:moth') return 0;
  if (lead) return 1;
  const t = SPECIES_BY_ID[speciesId]?.tier ?? 1;
  return t === 5 ? 4 : t === 4 ? 2 : t;
}

export function spendAp(p: Profile, cost: number, now: number): boolean {
  settleAp(p, now);
  if (p.ap < cost) return false;
  const wasFull = p.ap >= apMax(p);
  p.ap -= cost;
  if (wasFull) p.apAt = now; // regen clock starts when you drop below max
  return true;
}

export function grantAp(p: Profile, n: number, now: number) {
  settleAp(p, now);
  p.ap = Math.min(apMax(p) + 5, p.ap + n); // small overflow allowed from rewards
}

/** Local calendar day number (device time zone). */
export function localDay(now: number, tzOffsetMin: number): number {
  return Math.floor((now + tzOffsetMin * 60_000) / 86_400_000);
}

/** Once per local day, restock jars. Returns the number granted (0 if already collected or mid-battle). */
export function dailyRestock(p: Profile, now: number, tzOffsetMin: number): number {
  const d = localDay(now, tzOffsetMin);
  if (p.lastRestockDay === d || p.battle) return 0;
  if (p.lastRestockDay < 0) { p.lastRestockDay = d; return 0; } // day one: the starter kit is the supply
  p.lastRestockDay = d;
  p.jars += DAILY_JARS;
  return DAILY_JARS;
}

export function residueFor(speciesId: string): number {
  const t = SPECIES_BY_ID[speciesId]?.tier ?? 1;
  return [0, 2, 3, 5, 6, 10][t];
}

export function craft(p: Profile, kind: 'jar' | 'gilded'): { ok: boolean; why?: string } {
  if (p.battle) return { ok: false, why: 'Finish your encounter first' };
  const cost = kind === 'jar' ? JAR_COST : GILDED_COST;
  if (p.residue < cost) return { ok: false, why: `Needs ${cost} Residue` };
  p.residue -= cost;
  if (kind === 'jar') p.jars++; else p.gilded++;
  return { ok: true };
}
