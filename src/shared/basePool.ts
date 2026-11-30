/**
 * The small subset of encounter data shared with the Scriptable widget.
 * Only species that may appear in BASE slots (anywhere, any terrain) belong here.
 * Weights are per time-of-day phase. Tier 1 = common, 2 = uncommon, 3 = rare.
 */
export type Phase = 'dawn' | 'day' | 'dusk' | 'night';

export interface BaseSpecies {
  id: string;
  name: string;
  habitat: string;
  tier: 1 | 2 | 3;
  clue: string;
  w: Record<Phase, number>;
}

export const BASE_POOL: BaseSpecies[] = [
  { id: 'porchlight-moth', name: 'Porchlight Moth', habitat: 'urban', tier: 1, clue: 'A warm flicker, like a porch bulb left on.', w: { dawn: 2, day: 1, dusk: 6, night: 5 } },
  { id: 'crosswalk-choir', name: 'Crosswalk Choir', habitat: 'urban', tier: 1, clue: 'Rhythmic blinking, four beats to a bar.', w: { dawn: 3, day: 6, dusk: 4, night: 2 } },
  { id: 'curbsprout', name: 'Curbsprout', habitat: 'green', tier: 1, clue: 'Something green pushing through a crack.', w: { dawn: 5, day: 6, dusk: 2, night: 1 } },
  { id: 'turnstile-hare', name: 'Turnstile Hare', habitat: 'transit', tier: 1, clue: 'A click-clack of quick, counted steps.', w: { dawn: 3, day: 4, dusk: 4, night: 2 } },
  { id: 'static-lark', name: 'Static Lark', habitat: 'transit', tier: 2, clue: 'A buzzing trill along overhead wires.', w: { dawn: 3, day: 2, dusk: 2, night: 2 } },
  { id: 'hedgewhistle', name: 'Hedgewhistle', habitat: 'green', tier: 2, clue: 'A leafy whistle at the edge of hearing.', w: { dawn: 5, day: 2, dusk: 1, night: 0 } },
  { id: 'windowwake', name: 'Windowwake', habitat: 'urban', tier: 3, clue: 'A reflection that moves a beat too late.', w: { dawn: 0, day: 0, dusk: 1, night: 2 } },
];
