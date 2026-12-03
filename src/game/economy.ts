/**
 * Field economy: AP (Action Points) gate how many encounters you can start per sitting,
 * Field Jars are spent on every Bind, and Residue (from Dispersing) crafts more jars.
 * Pure functions over the Profile; the app persists after each call.
 *
 *   AP max      = 10 + floor(level / 2)          regen 1 AP every 6 minutes (≈ 1 h to full)
 *   AP cost     = Common 1 · Uncommon 2 · Rare 3 · Ultra Rare 4 · Legendary 5 · chapter lead 1 · first lead free
 *   Jars        = start with 5; +3 daily restock from day two; +1 per level-up; +1 per assignment
 *   Crafting    = 3 Residue → Field Jar · 8 Residue → Gilded Jar (+15% Bind)
 *   Disperse    = release a Lingerling in the capture band for Residue (Common 2 … Legendary 15)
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
  return t === 6 ? 5 : t === 5 ? 4 : t === 4 ? 2 : t;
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
  p.coins += DAILY_COINS;
  return DAILY_JARS;
}

export function residueFor(speciesId: string): number {
  const t = SPECIES_BY_ID[speciesId]?.tier ?? 1;
  return [0, 2, 3, 5, 6, 10, 15][t];
}

export function craft(p: Profile, kind: 'jar' | 'gilded'): { ok: boolean; why?: string } {
  if (p.battle) return { ok: false, why: 'Finish your encounter first' };
  const cost = kind === 'jar' ? JAR_COST : GILDED_COST;
  if (p.residue < cost) return { ok: false, why: `Needs ${cost} Residue` };
  p.residue -= cost;
  if (kind === 'jar') p.jars++; else p.gilded++;
  return { ok: true };
}

// ---------------------------------------------------------------- Coins & the Field Supply Shop
/**
 * Coins are an in-game currency only (no real money). Earned by playing:
 *   capture  = 10 × rarity tier (Ultra Rare 120, Legendary 250, chapter boss 100), +50% if Gleaming, half for duplicates
 *   disperse = 6 × rarity tier          level-up = +25 each      assignment = +50     chapter = +200
 *   daily supplies = +20 (with the jar restock, from day two)    sell Residue = 5 each
 */
export const START_COINS = 50;
export const DAILY_COINS = 20;
export const RESIDUE_SELL = 5;
export const THERMOS_AP = 3;

export interface ShopItem { id: 'jar' | 'jar5' | 'gilded' | 'thermos'; name: string; icon: string; price: number; text: string }
export const SHOP: ShopItem[] = [
  { id: 'jar', name: 'Field Jar', icon: 'jar', price: 30, text: 'One capture attempt.' },
  { id: 'jar5', name: 'Jar Crate (×5)', icon: 'crate', price: 135, text: 'Five Field Jars — save 15 coins.' },
  { id: 'gilded', name: 'Gilded Jar', icon: 'gilded', price: 120, text: '+15% to a Bind. For Rares and rarer.' },
  { id: 'thermos', name: 'Thermos of Tea', icon: 'tea', price: 60, text: `+${THERMOS_AP} AP. One per day.` },
];

export function coinsForCapture(speciesId: string, duplicate: boolean, gleaming: boolean): number {
  const t = SPECIES_BY_ID[speciesId]?.tier ?? 1;
  let c = t === 6 ? 250 : t === 5 ? 120 : t === 4 ? 100 : 10 * t;
  if (duplicate) c = Math.round(c / 2);
  if (gleaming) c = Math.round(c * 1.5);
  return c;
}
export function coinsForDisperse(speciesId: string): number {
  const t = SPECIES_BY_ID[speciesId]?.tier ?? 1;
  return t === 6 ? 60 : 6 * t;
}

/**
 * Buy an item. Jars bought mid-encounter go straight into the encounter's jar count
 * (they are carried in battle state and written back on resolve).
 */
export function buy(p: Profile, id: ShopItem['id'], now: number, tzOffsetMin: number): { ok: boolean; why?: string } {
  const item = SHOP.find((s) => s.id === id);
  if (!item) return { ok: false, why: 'Unknown item' };
  if (p.coins < item.price) return { ok: false, why: `Needs ${item.price} coins` };
  if (id === 'thermos') {
    const d = localDay(now, tzOffsetMin);
    if (p.lastThermosDay === d) return { ok: false, why: 'One Thermos per day' };
    if (currentAp(p, now) >= apMax(p)) return { ok: false, why: 'AP is already full' };
    p.lastThermosDay = d;
    grantAp(p, THERMOS_AP, now);
  } else {
    const holder = p.battle ?? p;
    if (id === 'gilded') holder.gilded = (holder.gilded ?? 0) + 1;
    else holder.jars = (holder.jars ?? 0) + (id === 'jar5' ? 5 : 1);
  }
  p.coins -= item.price;
  return { ok: true };
}

export function sellResidue(p: Profile, n: number): { ok: boolean; why?: string } {
  if (n < 1 || p.residue < n) return { ok: false, why: 'Not enough Residue' };
  p.residue -= n;
  p.coins += n * RESIDUE_SELL;
  return { ok: true };
}

// ---------------------------------------------------------------- explanation cards
export type ShopHelpId = ShopItem['id'] | 'sell';
export interface ShopHelp { title: string; icon: string; what: string; use: string[]; when: string; tip: string }

export function shopHelp(id: ShopHelpId): ShopHelp {
  switch (id) {
    case 'jar':
      return {
        title: 'Field Jar', icon: 'jar',
        what: 'Field Jars are your capture devices. Every Bind uses one jar, whether the capture works or not. With no jars you cannot Bind at all.',
        use: ['Bring a Lingerling into the capture band (Flux at or below 50%).', 'Attune to raise your odds.', 'Tap Bind — one jar is used and the capture chance on the button is rolled.'],
        when: 'Buy one when you are about to run out, or mid-encounter: jars bought during a fight go straight into it.',
        tip: `Crafting is cheaper: ${JAR_COST} Residue makes a jar in Researcher → Field Kit, and you get +${DAILY_JARS} free jars each day from day two.`,
      };
    case 'jar5':
      return {
        title: 'Jar Crate (×5)', icon: 'crate',
        what: 'Five Field Jars in one box — the same jars as the single ones, for 27 coins each instead of 30.',
        use: ['All five jars are added to your kit at once.', 'Each Bind uses one jar.', 'If you buy it during an encounter, the jars go straight into that fight.'],
        when: 'Best before a long session or a hunt for rare Lingerlings, when several Binds might miss.',
        tip: 'Rare and rarer Lingerlings escape after a set number of turns — having spare jars means you can keep trying.',
      };
    case 'gilded':
      return {
        title: 'Gilded Jar', icon: 'gilded',
        what: `A better capture device. A Gilded Bind adds +${Math.round(GILDED_BONUS * 100)}% to your capture chance (still capped at 95%) and uses one Gilded Jar instead of a Field Jar.`,
        use: ['In an encounter, a Gilded Bind button appears next to Bind when you own one.', 'Bring the Lingerling into the capture band and Attune first.', 'Tap Gilded Bind for the boosted chance.'],
        when: 'Save them for Rare, Ultra Rare and Legendary Lingerlings — they are hard to bind and slip away if you take too long.',
        tip: `You can also craft one from ${GILDED_COST} Residue, and the chapter rewards include some.`,
      };
    case 'thermos':
      return {
        title: 'Thermos of Tea', icon: 'tea',
        what: `Gives you +${THERMOS_AP} AP (Action Points) immediately. AP is spent to start encounters, and normally refills at 1 point every 6 minutes.`,
        use: ['Buy it when your AP is low and you want to keep playing now.', `The ${THERMOS_AP} AP are added instantly.`, 'You can buy one Thermos per day, and not while your AP is already full.'],
        when: 'Good for finishing a Daily Request or chasing a rare signal before it shifts at the top of the hour.',
        tip: 'Leveling up refills your AP completely for free — check if you are close to the next level first.',
      };
    case 'sell':
      return {
        title: 'Sell Residue', icon: 'residue',
        what: `Trade Residue for coins at ${RESIDUE_SELL} coins each. Residue comes from Dispersing Lingerlings.`,
        use: ['Tap Sell 1 or Sell all in the shop.', 'Coins are added immediately.', 'The Residue is gone — it cannot be bought back.'],
        when: 'Only when you have more Residue than you need and want coins for something specific.',
        tip: `Residue is usually worth more kept: ${JAR_COST} Residue crafts a Field Jar (worth 30 coins), and evolutions need 10–14 Residue.`,
      };
  }
}

export const COINS_INFO = [
  'Coins are an in-game currency earned by playing. There is no real money anywhere in Fieldmarks.',
  'Capturing pays 10 × rarity (Ultra Rare 120, Legendary 250); repeat captures pay half, and Gleaming ones pay 50% more.',
  'Dispersing pays 6 × rarity. Level-ups give +25, chapter assignments +50, the chapter +200, and daily supplies +20 from day two.',
  'Daily Requests pay coins too — often the fastest way to earn.',
  'Spend coins here on jars and tea, or on evolutions in the Field Guide.',
];
