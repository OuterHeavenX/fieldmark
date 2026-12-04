/**
 * Team boosts: every equipped companion gives a passive stat bonus based on its habitat.
 *   Urban → +Power · Transit → +Perception · Green → +Resolve · Water → +max Focus
 * Strength: Common/Uncommon 1 · Rare or Evolved 2 · Ultra Rare / Legendary / boss 3
 * Mastered research (5+ captures) adds +1. Bond: Close (50+) +1, Best friends (100) +2. Two companions of the same habitat add a +1 pair bonus.
 */
import { SPECIES_BY_ID, type Habitat } from '../data/species';
import type { GuideEntry } from './profile';

export type BoostStat = 'power' | 'perception' | 'resolve' | 'focus';
export const HABITAT_BOOST: Record<Exclude<Habitat, 'neutral'>, BoostStat> = { urban: 'power', transit: 'perception', green: 'resolve', water: 'focus' };
export const BOOST_LABEL: Record<BoostStat, string> = { power: 'Power', perception: 'Perception', resolve: 'Resolve', focus: 'Max Focus' };

export interface CompanionBoost { id: string; stat: BoostStat; amount: number; parts: string[] }
export interface TeamBonus { power: number; perception: number; resolve: number; focus: number; boosts: CompanionBoost[]; pair: BoostStat | null }

export function boostStrength(id: string): number {
  const sp = SPECIES_BY_ID[id];
  if (!sp) return 0;
  if (sp.evolvedFrom || sp.tier === 3) return 2;
  if (sp.tier >= 4) return 3;
  return 1;
}

export function companionBoost(id: string, guide: Record<string, GuideEntry>, bond?: Record<string, number>): CompanionBoost | null {
  const sp = SPECIES_BY_ID[id];
  if (!sp || sp.habitat === 'neutral') return null;
  const stat = HABITAT_BOOST[sp.habitat];
  const base = boostStrength(id);
  const parts = [`${sp.evolvedFrom ? 'Evolved' : ['', 'Common', 'Uncommon', 'Rare', 'Chapter', 'Ultra Rare', 'Legendary'][sp.tier]} +${base}`];
  let amount = base;
  if ((guide[id]?.captures ?? 0) >= 5) { amount += 1; parts.push('Mastered +1'); }
  const bd = bond?.[id] ?? 0;
  if (bd >= 100) { amount += 2; parts.push('Best friends +2'); } else if (bd >= 50) { amount += 1; parts.push('Close bond +1'); }
  return { id, stat, amount, parts };
}

export function teamBonus(companions: string[], guide: Record<string, GuideEntry>, bond?: Record<string, number>): TeamBonus {
  const t: TeamBonus = { power: 0, perception: 0, resolve: 0, focus: 0, boosts: [], pair: null };
  for (const id of companions.slice(0, 2)) {
    const b = companionBoost(id, guide, bond);
    if (!b) continue;
    t.boosts.push(b);
    t[b.stat] += b.amount;
  }
  if (t.boosts.length === 2 && t.boosts[0].stat === t.boosts[1].stat) { t.pair = t.boosts[0].stat; t[t.pair] += 1; }
  return t;
}
