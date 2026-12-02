/**
 * Evolution: duplicate captures become "copies". Evolving needs several copies (all but one
 * are used up), a minimum level, Residue and coins — and some lines only evolve at certain
 * times of day. Evolved forms are only obtainable this way.
 */
import { SPECIES_BY_ID } from '../data/species';
import { localHourOfWindow, phaseOfHour, timeWindow } from '../shared/core';
import type { Profile } from './profile';

export function copiesOf(p: Profile, id: string): number {
  const g = p.guide[id];
  if (!g) return 0;
  return g.copies ?? g.captures;
}

export interface EvoCheck { label: string; met: boolean }

export function evolutionChecks(p: Profile, id: string, now: number, tzOffsetMin: number): { checks: EvoCheck[]; ok: boolean } {
  const sp = SPECIES_BY_ID[id];
  const e = sp?.evolution;
  if (!e) return { checks: [], ok: false };
  const phase = phaseOfHour(localHourOfWindow(timeWindow(now), tzOffsetMin));
  const checks: EvoCheck[] = [
    { label: `${e.copies} copies of ${sp.name} (you have ${copiesOf(p, id)}; ${e.copies - 1} are used)`, met: copiesOf(p, id) >= e.copies },
    { label: `Researcher level ${e.level} (you are ${p.level})`, met: p.level >= e.level },
    { label: `${e.residue} Residue (you have ${p.residue})`, met: p.residue >= e.residue },
    { label: `${e.coins} coins (you have ${p.coins})`, met: p.coins >= e.coins },
  ];
  if (e.phases) checks.push({ label: `Only at ${e.phases.join(' or ')} (now: ${phase})`, met: e.phases.includes(phase) });
  checks.push({ label: 'No encounter in progress', met: !p.battle });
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
