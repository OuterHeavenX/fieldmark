export type AbilityId = 'probe' | 'brace' | 'attune' | 'bind' | 'bind-gilded' | 'disperse' | 'focused-strike' | 'read-timing' | 'hold-fast';
export type Attr = 'power' | 'perception' | 'resolve';

export interface PlayerAbility {
  id: AbilityId;
  name: string;
  cost: number;
  text: string;
  /** Unlock: requires a skill point and minimum level. */
  unlock?: { attr: Attr; level: number };
}

export const ABILITIES: Record<AbilityId, PlayerAbility> = {
  probe: { id: 'probe', name: 'Probe', cost: 0, text: 'Controlled Flux damage (12 + 4×Power). +1 Focus. The first Probe reveals a behavior note.' },
  brace: { id: 'brace', name: 'Brace', cost: 0, text: 'Reduce the next hit by 50% + 8% per Resolve. +2 Focus. Bracing a released charge leaves the Lingerling Exposed.' },
  attune: { id: 'attune', name: 'Attune', cost: 2, text: 'Spend 2 Focus: +1 Steady (max 3, +10% capture each) and ease Flux down a little.' },
  bind: { id: 'bind', name: 'Bind', cost: 0, text: 'Uses 1 Field Jar to attempt capture. Best inside the capture band (Flux at or below 50%).' },
  'bind-gilded': { id: 'bind-gilded', name: 'Gilded Bind', cost: 0, text: 'Uses 1 Gilded Jar: a Bind with +15% capture odds.' },
  disperse: { id: 'disperse', name: 'Disperse', cost: 0, text: 'Release a Lingerling in the capture band for Residue (crafts Field Jars). The signal is used up.' },
  'focused-strike': { id: 'focused-strike', name: 'Focused Strike', cost: 2, text: 'Spend 2 Focus: heavy Flux damage (20 + 6×Power) that ignores Flicker.', unlock: { attr: 'power', level: 2 } },
  'read-timing': { id: 'read-timing', name: 'Read Timing', cost: 1, text: 'Spend 1 Focus: see three moves ahead and +15% to a Bind on your next turn.', unlock: { attr: 'perception', level: 2 } },
  'hold-fast': { id: 'hold-fast', name: 'Hold Fast', cost: 2, text: 'Spend 2 Focus: fully block the next hit and +1 Focus. Counts as Brace.', unlock: { attr: 'resolve', level: 3 } },
};

export const ATTR_INFO: Record<Attr, { name: string; text: string }> = {
  power: { name: 'Power', text: '+4 Probe damage and stronger direct abilities per point.' },
  perception: { name: 'Perception', text: '+3% capture odds per point, faster Survey cooldown, sharper intent reading.' },
  resolve: { name: 'Resolve', text: '+6 max HP and +8% Brace reduction per point.' },
};
