/**
 * Daily Requests: three small tasks per local day, picked deterministically from the date.
 * Each completed request pays out immediately; finishing all three pays a bonus.
 */
import { fnv1a, mulberry32 } from '../shared/core';
import { SPECIES_BY_ID, type Habitat } from '../data/species';
import type { BattleState } from './battle';
import type { ElemType } from '../data/types';

/** A habitat request also accepts the matching type: a Tide (water) fish in a city fountain is still a Water Lingerling. */
export const HABITAT_TYPE: Partial<Record<Habitat, ElemType>> = { water: 'tide', green: 'leaf' };
export function matchesHabitat(sp: { habitat: Habitat; type: ElemType }, h: Habitat): boolean {
  return sp.habitat === h || HABITAT_TYPE[h] === sp.type;
}
import type { Profile } from './profile';

export type RequestKind = 'capture' | 'capture-habitat' | 'capture-uncommon' | 'disperse' | 'brace' | 'companion' | 'survey' | 'quiz' | 'care' | 'expedition';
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
    () => ({ kind: 'quiz', target: 2, coins: 30, jars: 0, text: 'Answer 2 of Professor Wren’s questions correctly' }),
    () => ({ kind: 'care', target: 2, coins: 30, jars: 0, text: 'Care for Lingerlings at Dr. Mossby’s clinic twice' }),
    () => ({ kind: 'expedition', target: 1, coins: 40, jars: 1, text: 'Bring back a Lingerling from an expedition' }),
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
      case 'capture-habitat': return b.outcome === 'captured' && !!r.habitat && matchesHabitat(sp, r.habitat) ? 1 : 0;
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

/** Field Station progress: correct lesson answers, clinic care, finished expeditions. */
export function trackStation(p: Profile, kind: 'quiz' | 'care' | 'expedition', n: number, messages: string[]) {
  bump(p, (r) => (r.kind === kind ? n : 0), messages);
}

export interface RequestHelp { title: string; what: string; how: string[]; tip: string; go: string }

const HAB_WHERE: Record<string, string> = {
  urban: 'busy streets, shopfronts, crossings and buildings (orange markers)',
  water: 'ponds, rivers, fountains, canals and the shore (blue markers)',
  green: 'parks, gardens, lawns and tree lines (green markers)',
  transit: 'stations, rail lines, bus and tram stops (purple markers)',
};

/** Plain-language explanation for a request card. */
export function requestHelp(r: Request): RequestHelp {
  switch (r.kind) {
    case 'capture':
      return {
        title: r.text, go: 'Find a signal',
        what: `Successfully Bind (capture) ${r.target} Lingerlings today. Any species counts, including ones you already have — repeats also give copies for evolution.`,
        how: ['Tap any signal on the map or in the list.', 'Tap Begin encounter (costs AP).', 'Probe until its Flux bar is at or below 50% — the striped capture band.', 'Attune once or twice to raise your odds, then tap Bind (uses a Field Jar).'],
        tip: 'Commons are the cheapest (1 AP) and easiest to bind. Bind when the chance is 55% or higher.',
      };
    case 'capture-habitat': {
      const h = r.habitat ?? 'urban';
      const name = h[0].toUpperCase() + h.slice(1);
      return {
        title: r.text, go: `Find a ${name} signal`,
        what: `Capture one Lingerling whose habitat is ${name}${HABITAT_TYPE[h] ? ` — or any ${h === 'water' ? 'Tide (water)' : 'Leaf (grass)'}-type Lingerling, wherever it lives` : ''}. Every Lingerling belongs to a habitat; ${name} ones gather around ${HAB_WHERE[h]}.`,
        how: [`Look for ${name}-colored markers on the map, or check the habitat chip when you tap a signal.`, `Not seeing any? Walk toward ${HAB_WHERE[h].split(' (')[0]}, or tap Survey here — surveys near the right terrain pull in matching leads.`, 'Begin the encounter, bring it into the capture band, and Bind.'],
        tip: 'Habitat comes from the real map around you. In Demo, Marrow Bend has a river (water), a park (green) and a rail line (transit).',
      };
    }
    case 'capture-uncommon':
      return {
        title: r.text, go: 'Find an Uncommon signal',
        what: 'Capture a Lingerling that is Uncommon, Rare, Ultra Rare or Legendary — anything above Common.',
        how: ['Signals show a rarity badge (UNCOMMON, RARE…) in the list once you know them; unknown ones show it after you tap them.', 'Uncommons cost 2 AP and are a little harder to bind.', 'Use Attune and a companion ability before you Bind.'],
        tip: 'Gilded Jars (+15%) help with rarer catches — buy them in the Shop or craft them from Residue.',
      };
    case 'disperse':
      return {
        title: r.text, go: 'Find a signal to disperse',
        what: `Disperse means releasing a Lingerling instead of capturing it. Do it ${r.target} times today. Each one gives you Residue (crafts Field Jars) and some coins, and uses no jar.`,
        how: ['Start an encounter with any ordinary signal (not a yellow chapter signal).', 'Probe until its Flux is in the capture band (50% or less).', 'Tap Disperse in the action buttons.'],
        tip: 'Dispersing is the best way to grind for jars: 3 Residue crafts a Field Jar in Researcher → Field Kit.',
      };
    case 'brace':
      return {
        title: r.text, go: 'Find a charging Lingerling',
        what: 'Some Lingerlings charge up a big attack. The Next action box shows "…charging" or "Tuning…", and the heavy hit (the release) lands on their following turn. Bracing at that moment counts.',
        how: ['Fight a Lingerling that charges — Railknell, Crosswalk Choir, Windowwake, Runnel Otter and Thimbleknight all do.', 'When the Next action says the heavy hit is coming ("Brace now!"), tap Brace.', 'Do it twice today (it can be across different encounters).'],
        tip: 'A braced release also leaves the Lingerling Exposed: +15% to your next Bind.',
      };
    case 'companion':
      return {
        title: r.text, go: 'Find a signal',
        what: `Use your companions' special abilities ${r.target} times in encounters today.`,
        how: ['Equip up to two captured Lingerlings in Researcher → Companions.', 'In an encounter, tap a companion button under the actions. It is a free extra move — one per turn.', 'Each ability has a short cooldown before you can use it again.'],
        tip: 'Using companions also makes captures easier — many give Focus, shields or bonus Bind chance.',
      };
    case 'survey':
      return {
        title: r.text, go: 'Survey now',
        what: `Survey ${r.target} times today. Surveying means standing still and listening for a new lead — no walking needed.`,
        how: ['Open Explore and scroll the signal list to the Survey here button.', 'Tap it: a new signal appears near you.', 'Survey recharges after about a minute and a half (faster with more Perception).'],
        tip: 'Surveys are free (no AP) — a great way to finish this one while waiting for AP to refill.',
      };
    case 'quiz':
      return {
        title: r.text, go: 'Visit Professor Wren',
        what: `Professor Wren asks three questions every day about types, habitats and Lingerlings. Get ${r.target} right today.`,
        how: ['Open the Station tab and tap Professor Wren.', 'Read each question and tap the answer you think is right.', 'Wrong answers still teach you something — Wren explains every answer.'],
        tip: 'Check the type chart in the Lessons section first: it shows which types beat which.',
      };
    case 'care':
      return {
        title: r.text, go: 'Visit Dr. Mossby',
        what: `Look after your Lingerlings at the clinic ${r.target} times today. Free checkups and treats both count.`,
        how: ['Open the Station tab and tap Dr. Mossby.', 'Pick a Lingerling and tap Checkup (3 free per day), or give it a treat.', 'Each one raises Bond. Close and Best-friend Lingerlings give bigger team boosts.'],
        tip: 'Checkups are free — use all three every day on your companions.',
      };
    case 'expedition':
      return {
        title: r.text, go: 'Visit Ranger Juno',
        what: 'Send a Lingerling on an expedition with Ranger Juno and claim it when it comes home.',
        how: ['Open the Station tab and tap Ranger Juno.', 'Pick a place and a Lingerling that is not equipped as a companion.', 'Come back when the timer ends and tap Claim. The Sunflower Meadow takes only 30 minutes.'],
        tip: 'Send a Lingerling whose type matches the place for ×1.5 coins and a better chance to bring back a new friend.',
      };
  }
}

export const REQUESTS_INFO = {
  title: 'Daily Requests',
  lines: [
    'Every day you get three small tasks. They change at midnight (your local time).',
    'Progress counts automatically as you play — you never have to claim anything.',
    'Each finished request pays its reward right away. Finish all three for a bonus of +60 coins and +2 Field Jars.',
    'Tap any request to see exactly what it means and how to do it.',
  ],
};
