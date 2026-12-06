/**
 * Chapter 1 — "The Quiet Signal". Every step is achievable from any location
 * (chapter leads always appear beside the player) and entirely in Demo mode.
 */
import type { BattleState } from './battle';
import { type Profile, addXp, captureXp, claimKey, maxHp, observe } from './profile';
import { SPECIES_BY_ID } from '../data/species';
import { apMax, coinsForCapture, coinsForDisperse, residueFor } from './economy';
import { trackBattle } from './requests';
import { bondFromBattle } from './station';
import { chapter2Info, giftLeads, onGiftEncounter } from './wardens';

export interface ChapterLead { id: string; speciesId: string; difficulty: 1 | 2 | 3; guided: boolean; clue: string }

export const SURVEY_TARGET = 6;
export function catalogCount(p: Profile): number {
  return Object.entries(p.guide).filter(([id, g]) => g.state === 'cataloged' && id !== 'midnight-terminus').length;
}

export const TRAIL_CLUES = [
  'A metallic hum — felt in your teeth more than heard.',
  'It keeps time: four counts, then a toll. Something brass, on thin legs.',
  'It is tuning itself right beside you. When it finishes charging, Brace.',
];

export const ASSIGNMENTS = [
  { id: 'a1', name: 'First Impressions', teaches: 'Probe → Attune → Bind', text: 'Stabilize and capture your first Lingerling.' },
  { id: 'a2', name: 'Read the Charge', teaches: 'Telegraphs & Brace', text: 'Brace 2 released charges (a heavy move after “charging…”).' },
  { id: 'a3', name: 'Focus Discipline', teaches: 'Focus & companions', text: 'In one encounter: Attune twice, use companion abilities twice, then capture.' },
];

export interface StepInfo { title: string; goal: string; hint: string }

export function stepInfo(p: Profile): StepInfo {
  const c = p.chapter;
  switch (c.step) {
    case 0: return { title: 'A warm flicker', goal: 'Stabilize the warm flicker beside you.', hint: 'Tap the glowing signal. Probe it into the capture band, Attune, then Bind.' };
    case 1: return { title: 'A field partner', goal: 'Equip your Porchlight Moth as a companion.', hint: 'Open Researcher → Companions and tap Equip.' };
    case 2: return { title: 'Follow the hum', goal: `Gather clues about the hum (${c.clues}/3).`, hint: 'Survey from where you stand, or study any nearby signal. Try your companion’s ability.' };
    case 3: return { title: 'Read the Charge', goal: `Capture the Railknell and Brace released charges (${Math.min(2, c.a2)}/2).`, hint: 'When it shows “Tuning…”, the Toll lands next turn. Brace into it to leave it Exposed.' };
    case 4: return { title: 'Focus Discipline', goal: 'In one encounter: Attune ×2 and use companions ×2, then capture.', hint: 'The Rainprint drinks Focus. Brace to refill, and lean on your companions.' };
    case 5: return { title: 'Field Survey', goal: `Catalog ${SURVEY_TARGET} different Lingerlings (${catalogCount(p)}/${SURVEY_TARGET}).`, hint: 'Study the signals around you. Survey for new leads; different habitats and hours call different Fieldmarks.' };
    case 6: return { title: 'The Last Departure', goal: 'Answer the Midnight Terminus.', hint: 'Brace its arrivals, keep Focus for Attune, interrupt or shield with companions.' };
    default: { const c2 = chapter2Info(p); return { title: c2.title, goal: c2.goal, hint: 'Duel the Wardens in the Warden Hall at the Field Station. Pick Lingerlings whose type beats theirs.' }; }
  }
}

export function chapterLeads(p: Profile): ChapterLead[] {
  const c = p.chapter;
  const has = (id: string) => claimKey(id) in p.claims;
  const out: ChapterLead[] = [];
  if (c.step === 0 && !has('ch:moth')) out.push({ id: 'ch:moth', speciesId: 'porchlight-moth', difficulty: 1, guided: true, clue: 'A warm flicker right beside you, like a porch bulb left on.' });
  if (c.step === 3) {
    if (!has('ch:railknell')) out.push({ id: 'ch:railknell', speciesId: 'railknell', difficulty: 1, guided: false, clue: TRAIL_CLUES[2] });
    else if (c.a2 < 2) out.push({ id: 'ch:echo:' + c.echoes, speciesId: 'railknell', difficulty: 1, guided: false, clue: 'The Railknell’s echo still rings. Practice bracing its Toll.' });
  }
  if (c.step === 4) {
    const id = has('ch:rainprint') ? 'ch:pool:' + c.echoes : 'ch:rainprint';
    out.push({ id, speciesId: 'rainprint', difficulty: 1, guided: false, clue: 'A puddle shimmering like an oil slick — even on a dry day. Keep your Focus.' });
  }
  for (const g of giftLeads(p)) if (!has(g.id)) out.push(g);
  if (c.step === 6 && !has('ch:terminus')) out.push({ id: 'ch:terminus', speciesId: 'midnight-terminus', difficulty: 3, guided: false, clue: 'A long run of lit windows where no train should be. The last departure.' });
  return out;
}

export interface BattleResult {
  outcome: BattleState['outcome'];
  xp: number;
  levels: number;
  newCatalog: boolean;
  duplicate: boolean;
  alreadyClaimed: boolean;
  gleaming?: boolean;
  residue?: number;
  coins: number;
  messages: string[];
}

function award(p: Profile, xp: number, r: BattleResult) {
  const { levels } = addXp(p, xp);
  r.xp += xp;
  r.levels += levels;
}

function advance(p: Profile, r: BattleResult) {
  const c = p.chapter;
  let moved = true;
  while (moved) {
    moved = false;
    if (c.step === 2 && c.clues >= 3) { c.step = 3; moved = true; r.messages.push('Trail complete: a Railknell is tuning beside you.'); }
    if (c.step === 3 && c.a2 >= 2 && (p.guide['railknell']?.captures ?? 0) > 0) {
      c.step = 4; moved = true; award(p, 40, r); p.jars += 1; p.coins += 50; r.coins += 50; r.messages.push('Assignment complete: Read the Charge (+40 XP, +1 Field Jar, +50 coins). A new signal shimmers nearby.');
    }
    if (c.step === 4 && c.a3) { c.step = 5; moved = true; award(p, 40, r); p.jars += 1; p.coins += 50; r.coins += 50; r.messages.push(`Assignment complete: Focus Discipline (+40 XP, +1 Field Jar, +50 coins). Next: catalog ${SURVEY_TARGET} different Lingerlings.`); }
    if (c.step === 5 && catalogCount(p) >= SURVEY_TARGET) { c.step = 6; moved = true; award(p, 40, r); p.gilded += 1; p.coins += 50; r.coins += 50; r.messages.push('Field Survey complete (+40 XP, +1 Gilded Jar, +50 coins). The last departure is announced…'); }
  }
}

/**
 * Resolve the end of a battle exactly once. The caller clears p.battle and saves
 * profile + claims in the same write, so a reload can never double-award.
 */
export function resolveBattle(p: Profile, b: BattleState, now: number, window: number): BattleResult {
  const r: BattleResult = { outcome: b.outcome, xp: 0, levels: 0, newCatalog: false, duplicate: false, alreadyClaimed: false, coins: 0, messages: [] };
  p.battle = null;
  p.nonce = Math.max(p.nonce, b.nonce);
  p.totals.battles++;
  p.chapter.a2 += b.stats.bracedReleases;
  if (typeof b.jars === 'number') p.jars = Math.max(0, b.jars);
  if (typeof b.gilded === 'number') p.gilded = Math.max(0, b.gilded);
  const done = (res: BattleResult) => {
    if (b.lead?.startsWith('w2:gift:') && b.outcome !== 'fled' && b.outcome !== 'defeated') onGiftEncounter(p, b.lead, b.outcome === 'captured', res.messages);
    trackBattle(p, b, res.messages);
    bondFromBattle(p, b, res.messages);
    if (res.levels > 0) {
      p.ap = Math.max(p.ap, apMax(p)); p.apAt = now;
      res.coins += 25 * res.levels;
      res.messages.push(`Level up! AP refilled, +${res.levels} Field Jar${res.levels > 1 ? 's' : ''} and +${25 * res.levels} coins.`);
    }
    return res;
  };

  if (b.outcome === 'escaped') {
    p.hp = Math.max(1, b.hp); p.hpAt = now;
    if (!(b.key in p.claims)) p.claims[b.key] = b.lead ? 0 : window;
    r.messages.push(`The ${SPECIES_BY_ID[b.speciesId].name} slipped away. Rare Lingerlings don't wait — work faster next time.`);
    advance(p, r);
    return done(r);
  }
  if (b.outcome === 'dispersed') {
    p.hp = maxHp(p); p.hpAt = now; p.recoverUntil = 0;
    if (b.key in p.claims) { r.alreadyClaimed = true; return r; }
    p.claims[b.key] = window;
    observe(p, b.speciesId, now);
    const res = residueFor(b.speciesId);
    p.residue += res;
    r.residue = res;
    award(p, Math.round(captureXp(b.speciesId, b.difficulty, true) / 2), r);
    { const c = coinsForDisperse(b.speciesId); p.coins += c; r.coins += c; }
    r.messages.push(`+${res} Residue (${p.residue} total). 3 Residue crafts a Field Jar in Researcher.`);
    const c = p.chapter;
    if (c.step === 2) { c.clues = Math.min(3, c.clues + 1); r.messages.push(`Clue: ${TRAIL_CLUES[c.clues - 1]}`); }
    advance(p, r);
    return done(r);
  }

  if (b.outcome === 'defeated') {
    p.hp = 0; p.hpAt = now; p.recoverUntil = now + 30_000;
    r.messages.push('Catch your breath for 30 seconds, then try again. The signal will still be there.');
    advance(p, r);
    return done(r);
  }
  if (b.outcome !== 'captured') {
    p.hp = Math.max(1, b.hp); p.hpAt = now;
    advance(p, r);
    return done(r);
  }
  p.hp = maxHp(p); p.hpAt = now; p.recoverUntil = 0;
  if (b.key in p.claims) { r.alreadyClaimed = true; return r; }
  p.claims[b.key] = b.lead ? 0 : window;
  observe(p, b.speciesId, now);
  const g = p.guide[b.speciesId];
  r.duplicate = g.captures > 0;
  r.newCatalog = g.state !== 'cataloged';
  g.state = 'cataloged';
  g.copies = (g.copies ?? g.captures) + 1;
  g.captures++;
  p.totals.captures++;
  award(p, captureXp(b.speciesId, b.difficulty, r.duplicate), r);
  { const c = coinsForCapture(b.speciesId, r.duplicate, !!b.variant); p.coins += c; r.coins += c; }
  if (r.duplicate) r.messages.push(`Research credit: ${SPECIES_BY_ID[b.speciesId].name} ×${g.captures}.`);
  if (b.variant) { g.variants = (g.variants ?? 0) + 1; r.gleaming = true; award(p, 10, r); r.messages.push('A Gleaming specimen! Noted in your Field Guide (+10 XP).'); }

  const c = p.chapter;
  if (b.lead === 'ch:moth' && c.step === 0) { c.a1 = true; c.step = 1; award(p, 40, r); p.jars += 1; p.coins += 50; r.coins += 50; r.messages.push('Assignment complete: First Impressions (+40 XP, +1 Field Jar, +50 coins).'); }
  if (b.lead?.startsWith('ch:echo') || b.lead?.startsWith('ch:pool')) c.echoes++;
  if (c.step === 2 && !b.lead) { c.clues = Math.min(3, c.clues + 1); r.messages.push(`Clue: ${TRAIL_CLUES[c.clues - 1]}`); }
  if (c.step === 4 && b.stats.attunes >= 2 && b.stats.companionUses >= 2) c.a3 = true;
  if (c.step === 4 && !c.a3 && b.lead) r.messages.push(`Focus Discipline not met (Attune ${b.stats.attunes}/2, companions ${b.stats.companionUses}/2). Another shimmer lingers.`);
  if (b.lead === 'ch:terminus' && c.step === 6) {
    c.step = 7; c.completedAt = now; award(p, 100, r); p.jars += 3; p.gilded += 2; p.coins += 200; r.coins += 200;
    r.messages.push('Chapter complete: The Quiet Signal (+100 XP, +3 Field Jars, +2 Gilded Jars, +200 coins).');
  }
  advance(p, r);
  return done(r);
}

export function onEquip(p: Profile) {
  if (p.chapter.step === 1 && p.companions.length > 0) p.chapter.step = 2;
}

/** Survey while on the trail yields a clue. Returns the clue text if one was gained. */
export function onSurvey(p: Profile): string | null {
  const c = p.chapter;
  if (c.step !== 2 || c.clues >= 3) return null;
  c.clues++;
  const t = TRAIL_CLUES[c.clues - 1];
  if (c.clues >= 3) c.step = 3;
  return t;
}
