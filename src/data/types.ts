/**
 * Elemental types. Every Lingerling has one. In an encounter your lead companion
 * (the first one equipped) sets your type, both for the hits you deal and the hits you take.
 *   strong matchup ×1.5 · weak matchup ×0.75 · otherwise ×1
 */
export type ElemType = 'gale' | 'terra' | 'tide' | 'spark' | 'leaf' | 'stone' | 'steel' | 'ember' | 'frost' | 'glow' | 'shade';

export interface TypeInfo { label: string; plain: string; color: string; soft: string; blurb: string }

export const TYPES: Record<ElemType, TypeInfo> = {
  gale: { label: 'Gale', plain: 'air', color: '#5fb7e8', soft: '#e3f4fd', blurb: 'Breezy flyers and drifters that ride the wind.' },
  terra: { label: 'Terra', plain: 'land', color: '#b9814a', soft: '#f6eadc', blurb: 'Diggers and burrowers who know every patch of ground.' },
  tide: { label: 'Tide', plain: 'water', color: '#3a7ee0', soft: '#e0ecfd', blurb: 'Splashy Lingerlings of puddles, pipes, rivers and rain.' },
  spark: { label: 'Spark', plain: 'lightning', color: '#f2b812', soft: '#fff5cf', blurb: 'Buzzing, crackling Lingerlings full of electricity.' },
  leaf: { label: 'Leaf', plain: 'grass', color: '#4fb04a', soft: '#e3f6df', blurb: 'Green growers that sprout from cracks, lawns and bark.' },
  stone: { label: 'Stone', plain: 'rock', color: '#8d8a83', soft: '#eeede9', blurb: 'Tough, slow and steady — made of pebbles, cobbles and walls.' },
  steel: { label: 'Steel', plain: 'metal', color: '#7c93a8', soft: '#e8eef3', blurb: 'Clanking Lingerlings of rails, rivets, signs and gears.' },
  ember: { label: 'Ember', plain: 'fire', color: '#ee5a2c', soft: '#fde5dc', blurb: 'Warm, glowing Lingerlings of candles, kilns and coals.' },
  frost: { label: 'Frost', plain: 'ice', color: '#6fd0de', soft: '#e1f7fa', blurb: 'Chilly Lingerlings of frost, fog, snow and ice.' },
  glow: { label: 'Glow', plain: 'light', color: '#e98ee0', soft: '#fbe6f8', blurb: 'Shining Lingerlings of lamps, signs, stars and prisms.' },
  shade: { label: 'Shade', plain: 'dark', color: '#6b5aa6', soft: '#ebe7f6', blurb: 'Shy shadow Lingerlings that come out after dark.' },
};

export const TYPE_IDS = Object.keys(TYPES) as ElemType[];

/** Who each type is strong against (×1.5). The reverse matchup is weak (×0.75). */
export const STRONG: Record<ElemType, ElemType[]> = {
  tide: ['ember', 'terra', 'stone'],
  ember: ['leaf', 'frost', 'steel'],
  leaf: ['tide', 'terra', 'stone'],
  spark: ['tide', 'gale', 'steel'],
  terra: ['spark', 'ember', 'steel'],
  stone: ['gale', 'ember', 'frost'],
  steel: ['stone', 'frost'],
  gale: ['leaf', 'terra'],
  frost: ['leaf', 'gale', 'terra'],
  glow: ['shade'],
  shade: ['glow'],
};

export const STRONG_MULT = 1.5;
export const WEAK_MULT = 0.75;

export function effectiveness(attacker: ElemType | null | undefined, defender: ElemType | null | undefined): number {
  if (!attacker || !defender) return 1;
  if (STRONG[attacker].includes(defender)) return STRONG_MULT;
  if (STRONG[defender].includes(attacker)) return WEAK_MULT;
  return 1;
}

/** Types that are strong against `t` (good picks to fight it). */
export function counters(t: ElemType): ElemType[] {
  return TYPE_IDS.filter((a) => STRONG[a].includes(t));
}

export function matchupWord(m: number): string {
  return m > 1 ? 'Super effective' : m < 1 ? 'Not very effective' : 'Normal';
}
