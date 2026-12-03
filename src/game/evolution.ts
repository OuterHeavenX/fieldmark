/**
 * Evolution: duplicate captures become "copies". Evolving needs several copies (all but one
 * are used up), a minimum level, Residue and coins — and some lines only evolve at certain
 * times of day. Evolved forms are only obtainable this way.
 */
import { SPECIES_BY_ID } from '../data/species';
import { localHourOfWindow, phaseOfHour, timeWindow } from '../shared/core';
import type { Phase } from '../shared/basePool';
import type { Profile } from './profile';

export function copiesOf(p: Profile, id: string): number {
  const g = p.guide[id];
  if (!g) return 0;
  return g.copies ?? g.captures;
}

export type EvoKey = 'copies' | 'level' | 'residue' | 'coins' | 'phase' | 'battle';
export interface EvoCheck { key: EvoKey; label: string; met: boolean }

export function evolutionChecks(p: Profile, id: string, now: number, tzOffsetMin: number): { checks: EvoCheck[]; ok: boolean } {
  const sp = SPECIES_BY_ID[id];
  const e = sp?.evolution;
  if (!e) return { checks: [], ok: false };
  const phase = phaseOfHour(localHourOfWindow(timeWindow(now), tzOffsetMin));
  const checks: EvoCheck[] = [
    { key: 'copies', label: `${e.copies} copies of ${sp.name} (you have ${copiesOf(p, id)}; ${e.copies - 1} are used)`, met: copiesOf(p, id) >= e.copies },
    { key: 'level', label: `Researcher level ${e.level} (you are ${p.level})`, met: p.level >= e.level },
    { key: 'residue', label: `${e.residue} Residue (you have ${p.residue})`, met: p.residue >= e.residue },
    { key: 'coins', label: `${e.coins} coins (you have ${p.coins})`, met: p.coins >= e.coins },
  ];
  if (e.phases) checks.push({ key: 'phase', label: `Only at ${e.phases.join(' or ')} (now: ${phase})`, met: e.phases.includes(phase) });
  checks.push({ key: 'battle', label: 'No encounter in progress', met: !p.battle });
  return { checks, ok: checks.every((c) => c.met) };
}

export function evolve(p: Profile, id: string, now: number, tzOffsetMin: number): { ok: boolean; to?: string; why?: string } {
  const sp = SPECIES_BY_ID[id];
  const e = sp?.evolution;
  if (!e) return { ok: false, why: 'This Lingerling does not evolve' };
  const { checks, ok } = evolutionChecks(p, id, now, tzOffsetMin);
  if (!ok) return { ok: false, why: checks.find((c) => !c.met)!.label };
  const g = p.guide[id];
  g.copies = copiesOf(p, id) - (e.copies - 1);
  p.residue -= e.residue;
  p.coins -= e.coins;
  const t = p.guide[e.to];
  if (t) { t.state = 'cataloged'; t.captures++; t.copies = (t.copies ?? t.captures - 1) + 1; }
  else p.guide[e.to] = { state: 'cataloged', seen: 1, captures: 1, firstSeen: now, copies: 1 };
  // An equipped companion evolves in place.
  const i = p.companions.indexOf(id);
  if (i >= 0 && !p.companions.includes(e.to)) p.companions[i] = e.to;
  p.totals.evolutions = (p.totals.evolutions ?? 0) + 1;
  return { ok: true, to: e.to };
}

// ---------------------------------------------------------------- explanation cards
export const PHASE_HOURS: Record<Phase, [number, number]> = { dawn: [5, 7], day: [7, 17], dusk: [17, 20], night: [20, 5] };

/** Minutes until the next local time that falls inside one of `phases` (0 if already inside). */
export function minutesUntilPhase(phases: Phase[], now: number, tzOffsetMin: number): number {
  const localMin = ((Math.floor(now / 60_000) + tzOffsetMin) % 1440 + 1440) % 1440;
  for (let m = 0; m < 1440; m++) {
    const h = Math.floor(((localMin + m) % 1440) / 60);
    if (phases.includes(phaseOfHour(h))) return m;
  }
  return 0;
}

export type EvoGo = 'find-species' | 'disperse' | 'signal' | 'battle' | 'shop' | null;
export interface EvoHelp { title: string; status: string; what: string; how: string[]; tip: string; go: EvoGo; goLabel: string }

const fmtHM = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);

export function evolutionHelp(p: Profile, id: string, key: EvoKey, now: number, tzOffsetMin: number): EvoHelp {
  const sp = SPECIES_BY_ID[id];
  const e = sp.evolution!;
  const to = SPECIES_BY_ID[e.to];
  const toName = p.guide[to.id] ? to.name : 'its evolved form';
  switch (key) {
    case 'copies': {
      const have = copiesOf(p, id);
      return {
        title: `${e.copies} copies of ${sp.name}`, status: `You have ${have} — need ${e.copies}.`,
        what: `A copy is one ${sp.name} you have captured and not yet used. Every capture of the same species adds a copy. Evolving needs ${e.copies} copies and uses up ${e.copies - 1} of them — you keep one ${sp.name}, and get ${toName}.`,
        how: [`Capture more ${sp.name}. Repeat captures count, even if you already have one.`, `${sp.name} lives in ${sp.habitat} places: ${sp.timeClue}`, 'Use Survey here to pull in new leads without walking, and check again next hour — signals change every hour.'],
        tip: 'Dispersing does not give copies — only captures do. Your Field Guide card shows "×N copies".',
        go: 'find-species', goLabel: `Find a ${sp.name}`,
      };
    }
    case 'level':
      return {
        title: `Researcher level ${e.level}`, status: `You are level ${p.level} — need ${e.level}.`,
        what: 'Your Researcher level rises as you earn XP. Bigger evolutions need a more experienced researcher.',
        how: ['Capture Lingerlings — rarer ones give more XP.', 'Disperse Lingerlings for smaller amounts of XP.', 'Finish chapter assignments for large XP rewards.'],
        tip: 'Each level-up also refills your AP and gives a Field Jar and coins.',
        go: 'signal', goLabel: 'Find a signal',
      };
    case 'residue':
      return {
        title: `${e.residue} Residue`, status: `You have ${p.residue} — need ${e.residue}.`,
        what: 'Residue is what a Lingerling leaves behind when you Disperse it (release it instead of capturing). Evolution uses Residue as material.',
        how: ['Start an encounter with an ordinary signal (not a yellow chapter signal).', 'Probe until its Flux is at or below 50% — the capture band.', 'Tap Disperse. Commons give 2 Residue, Uncommons 3, Rares 5, and rarer ones much more.'],
        tip: 'Residue also crafts Field Jars, so you may want a little extra. Avoid selling it in the Shop while you are saving up.',
        go: 'disperse', goLabel: 'Find a signal to disperse',
      };
    case 'coins':
      return {
        title: `${e.coins} coins`, status: `You have ${p.coins} — need ${e.coins}.`,
        what: 'Coins are the in-game currency. Evolution costs coins on top of the other requirements.',
        how: ['Capture Lingerlings (10 coins × rarity) and Disperse them (6 × rarity).', 'Finish Daily Requests and chapter assignments.', 'Level up (+25), collect daily supplies (+20), or sell spare Residue in the Shop (5 each).'],
        tip: 'Daily Requests are usually the fastest coins — tap a request to see how to finish it.',
        go: 'signal', goLabel: 'Find a signal',
      };
    case 'phase': {
      const ph = e.phases ?? [];
      const wait = minutesUntilPhase(ph, now, tzOffsetMin);
      const hours = ph.map((x) => `${x} (${PHASE_HOURS[x][0]}:00–${PHASE_HOURS[x][1]}:00)`).join(' or ');
      return {
        title: `Only at ${ph.join(' or ')}`, status: wait === 0 ? 'The time is right — you can evolve now.' : `Opens in ${fmtHM(wait)} (your local time).`,
        what: `${sp.name} only evolves at certain times of day, using your device's local time: ${hours}.`,
        how: ['Meet the other requirements any time.', `Come back during ${ph.join(' or ')} and tap Evolve.`, 'The rest of the requirements stay saved while you wait.'],
        tip: 'Different Lingerlings also appear at different times — night and dusk bring their own species.',
        go: null, goLabel: '',
      };
    }
    case 'battle':
      return {
        title: 'No encounter in progress', status: p.battle ? 'You are in the middle of an encounter.' : 'No encounter in progress.',
        what: 'You cannot evolve while an encounter is active, because your Lingerlings are busy in the field.',
        how: ['Open the Battle tab.', 'Finish the encounter, or tap Leave encounter.', 'Then come back and tap Evolve.'],
        tip: 'Encounters save every turn, so leaving the app mid-battle does not end it.',
        go: 'battle', goLabel: 'Go to the encounter',
      };
  }
}

export const EVOLUTION_INFO = [
  'Some Lingerlings can evolve into a stronger form with a better companion ability. Evolved forms are never found in the wild.',
  'You need several copies of the same Lingerling (repeat captures). Evolving uses all but one copy, so you keep the original.',
  'You also need a minimum Researcher level, Residue (from Dispersing) and coins. A few lines only evolve at certain times of day.',
  'If the Lingerling is your equipped companion, it evolves in place and keeps its slot.',
  'Tap any requirement to see what it means and how to meet it.',
];
