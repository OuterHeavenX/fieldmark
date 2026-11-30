import type { Phase } from '../shared/basePool';

export type Habitat = 'urban' | 'water' | 'green' | 'transit' | 'neutral';

export type IntentKind = 'strike' | 'charge' | 'release' | 'drain' | 'surge' | 'flicker' | 'gather';

export interface Intent {
  kind: IntentKind;
  /** damage for strike/release, focus for drain, flux % for surge */
  power: number;
  label: string;
}

export interface CompanionAbility {
  id: string;
  name: string;
  text: string;
  cooldown: number;
}

export interface Species {
  id: string;
  name: string;
  habitat: Habitat;
  tier: 1 | 2 | 3 | 4;
  blurb: string;
  timeClue: string;
  /** Subtle hint shown in the Field Guide before discovery for rare marks. */
  rareClue?: string;
  behavior: string;
  phases: Phase[];
  maxFlux: number;
  pattern: Intent[];
  companion: CompanionAbility;
  colors: [string, string];
}

const S = (kind: IntentKind, power: number, label: string): Intent => ({ kind, power, label });

export const SPECIES: Species[] = [
  {
    id: 'porchlight-moth', name: 'Porchlight Moth', habitat: 'urban', tier: 1,
    blurb: 'A folded paper moth with a warm filament in its chest. It circles whatever light was left on for someone.',
    timeClue: 'Most active at dusk and into the night.',
    behavior: 'Flutters in small strikes, then gathers its glow. Gentle — a good first study.',
    phases: ['dusk', 'night'], maxFlux: 60,
    pattern: [S('strike', 4, 'Wing flutter'), S('gather', 6, 'Gathers glow'), S('strike', 5, 'Paper cut')],
    companion: { id: 'lantern-read', name: 'Lantern Read', text: 'Passive: see two moves ahead. Active: +12% to your next Bind this turn.', cooldown: 3 },
    colors: ['#f2b54a', '#fff1c9'],
  },
  {
    id: 'crosswalk-choir', name: 'Crosswalk Choir', habitat: 'urban', tier: 1,
    blurb: 'A cluster of little walk signals that flash in rhythm. Somewhere, one is always a half-beat off.',
    timeClue: 'Busiest in daylight, near any crossing.',
    behavior: 'Counts down, then releases a bright chord. Brace on the downbeat.',
    phases: ['day', 'dawn', 'dusk'], maxFlux: 70,
    pattern: [S('strike', 5, 'Blink'), S('charge', 0, 'Counting down…'), S('release', 12, 'Full chord'), S('surge', 10, 'Reset signal')],
    companion: { id: 'walk-signal', name: 'Walk Signal', text: 'Interrupts a charging move. The Fieldmark is left Spent and Exposed.', cooldown: 4 },
    colors: ['#59c3a8', '#e9fff8'],
  },
  {
    id: 'rainprint', name: 'Rainprint', habitat: 'water', tier: 2,
    blurb: 'A puddle dragon whose body shines like an oil slick. It sleeps in any dip that remembers rain.',
    timeClue: 'Near water, any hour. Stronger after dark.',
    behavior: 'Draws your Focus into its ripples, then splashes. Keep Focus in reserve.',
    phases: ['dawn', 'day', 'dusk', 'night'], maxFlux: 90,
    pattern: [S('drain', 2, 'Ripple pull'), S('strike', 7, 'Tail splash'), S('surge', 12, 'Refills'), S('drain', 2, 'Ripple pull')],
    companion: { id: 'slick-shield', name: 'Slick Shield', text: 'The next hit you take becomes a shield instead of damage.', cooldown: 4 },
    colors: ['#6a7fd6', '#c8f2ff'],
  },
  {
    id: 'railknell', name: 'Railknell', habitat: 'transit', tier: 2,
    blurb: 'A brass tuning fork that runs on spindly legs. You feel it in your teeth before you hear it.',
    timeClue: 'Along rails and platforms. Hums louder at rush hour.',
    behavior: 'Charges a long ring. If it finishes, the toll lands hard — Brace it and it rings itself out.',
    phases: ['dawn', 'day', 'dusk', 'night'], maxFlux: 100,
    pattern: [S('charge', 0, 'Tuning…'), S('release', 14, 'Toll'), S('strike', 6, 'Rail step'), S('charge', 0, 'Tuning…'), S('release', 16, 'Double toll')],
    companion: { id: 'toll', name: 'Toll', text: 'Starts a charge. Next turn it rings for heavy Flux damage.', cooldown: 4 },
    colors: ['#c99a3b', '#fff0c0'],
  },
  {
    id: 'rootscript', name: 'Rootscript', habitat: 'green', tier: 1,
    blurb: 'A piece of bark whose rings move like handwriting. Researchers argue about what it is writing.',
    timeClue: 'Parks and tree lines, mostly by day.',
    behavior: 'Slow and steady; heals itself with long sentences.',
    phases: ['dawn', 'day'], maxFlux: 80,
    pattern: [S('strike', 4, 'Splinter'), S('surge', 12, 'New ring'), S('strike', 6, 'Root snap')],
    companion: { id: 'margin-notes', name: 'Margin Notes', text: 'Restores 3 Focus.', cooldown: 3 },
    colors: ['#7aa05a', '#e5f3c8'],
  },
  {
    id: 'windowwake', name: 'Windowwake', habitat: 'urban', tier: 3,
    blurb: 'A fox-shaped reflection with an empty outline. It is only ever in the glass, never in the street.',
    timeClue: 'Urban, after dark.',
    rareClue: 'After dark, watch shop windows. A reflection that moves a beat too late.',
    behavior: 'Flickers out of reach, then strikes from the glass. Probe when it is solid.',
    phases: ['dusk', 'night'], maxFlux: 90,
    pattern: [S('flicker', 0, 'Slips into glass'), S('strike', 9, 'Pane strike'), S('charge', 0, 'Gathers its shape'), S('release', 15, 'Shatter lunge')],
    companion: { id: 'decoy', name: 'Decoy', text: 'Creates a reflection that absorbs one hit.', cooldown: 4 },
    colors: ['#9db4d9', '#f0f6ff'],
  },
  {
    id: 'curbsprout', name: 'Curbsprout', habitat: 'green', tier: 1,
    blurb: 'A dandelion with a lion’s mane that grows from sidewalk cracks. It roars at pigeons.',
    timeClue: 'Sunny cracks and verges, daytime.',
    behavior: 'Puffs seeds and regrows. Steady Probes keep it in range.',
    phases: ['dawn', 'day'], maxFlux: 55,
    pattern: [S('strike', 4, 'Seed puff'), S('strike', 5, 'Tiny roar'), S('surge', 10, 'Regrow')],
    companion: { id: 'patch', name: 'Patch', text: 'Restores 30% of your HP.', cooldown: 4 },
    colors: ['#e0c23a', '#fff9d6'],
  },
  {
    id: 'turnstile-hare', name: 'Turnstile Hare', habitat: 'transit', tier: 1,
    blurb: 'A hare built from turnstile arms. It counts everyone through and never loses track.',
    timeClue: 'Stations and stops, busy hours.',
    behavior: 'Quick jabs in threes. Predictable once you count along.',
    phases: ['dawn', 'day', 'dusk'], maxFlux: 65,
    pattern: [S('strike', 4, 'One'), S('strike', 4, 'Two'), S('strike', 7, 'Three!')],
    companion: { id: 'count-off', name: 'Count Off', text: 'Precisely trims 12% Flux — fine control for the capture band.', cooldown: 2 },
    colors: ['#d46a4c', '#ffe4d9'],
  },
  {
    id: 'fogloom', name: 'Fogloom', habitat: 'water', tier: 3,
    blurb: 'A lamp-lit heron made of mist. Three short chimes mean it is close.',
    timeClue: 'Near water, after dark.',
    rareClue: 'Near water after dark. Listen for three short chimes.',
    behavior: 'Drains Focus through the fog, then dives. Saves its strength for one big strike.',
    phases: ['night', 'dusk'], maxFlux: 100,
    pattern: [S('drain', 2, 'Fog settles'), S('strike', 8, 'Beak'), S('charge', 0, 'Rising…'), S('release', 16, 'Dive')],
    companion: { id: 'lull', name: 'Lull', text: 'The Fieldmark skips its next action.', cooldown: 5 },
    colors: ['#8fa4a8', '#eefcff'],
  },
  {
    id: 'hedgewhistle', name: 'Hedgewhistle', habitat: 'green', tier: 2,
    blurb: 'A sparrow woven from privet leaves. Its whistle sounds like a kettle three houses away.',
    timeClue: 'Hedges and gardens, best at dawn.',
    behavior: 'Darts out of reach, whistles to recover. Attune calms it.',
    phases: ['dawn', 'day'], maxFlux: 75,
    pattern: [S('flicker', 0, 'Darts into hedge'), S('strike', 6, 'Peck'), S('surge', 10, 'Whistle')],
    companion: { id: 'calm-air', name: 'Calm Air', text: 'Grants one free Steady stack.', cooldown: 4 },
    colors: ['#4f8a57', '#dcf7d8'],
  },
  {
    id: 'static-lark', name: 'Static Lark', habitat: 'transit', tier: 2,
    blurb: 'A lark of tangled overhead wire. Its song crackles in your headphones.',
    timeClue: 'Under wires, rails and tram lines.',
    behavior: 'Crackles your Focus away and zaps. Brace to keep Focus flowing.',
    phases: ['dawn', 'day', 'dusk', 'night'], maxFlux: 70,
    pattern: [S('drain', 1, 'Crackle'), S('strike', 7, 'Zap'), S('strike', 5, 'Spark hop')],
    companion: { id: 'jolt', name: 'Jolt', text: 'Halves the damage of the Fieldmark’s next attack.', cooldown: 3 },
    colors: ['#8a6fd1', '#efe8ff'],
  },
  {
    id: 'midnight-terminus', name: 'Midnight Terminus', habitat: 'transit', tier: 4,
    blurb: 'A long serpent of lit train windows that arrives where the last train used to stop. Every window shows a different night.',
    timeClue: 'It comes when the chapter calls it.',
    rareClue: 'The last departure. Answer it once you can read a charge, keep your Focus, and trust your companions.',
    behavior: 'Drains, charges and refuels in long cycles. Brace the arrivals, keep Focus for Attune, and use companions to break its rhythm.',
    phases: ['dawn', 'day', 'dusk', 'night'], maxFlux: 160,
    pattern: [
      S('strike', 7, 'Doors close'), S('drain', 2, 'Window glare'), S('charge', 0, 'Approaching…'), S('release', 18, 'Arrival'),
      S('surge', 14, 'Refuels'), S('strike', 8, 'Signal flash'), S('charge', 0, 'Last call…'), S('release', 20, 'Departure'),
    ],
    companion: { id: 'last-call', name: 'Last Call', text: '+2 Focus and +20% to your next Bind this turn.', cooldown: 5 },
    colors: ['#3b4a7a', '#ffd27a'],
  },
];

export const SPECIES_BY_ID: Record<string, Species> = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

/** Terrain slot pools (browser-only extras, depend on mapped habitat). */
export const HABITAT_POOL: Record<Exclude<Habitat, 'neutral'>, { id: string; w: Record<Phase, number> }[]> = {
  urban: [
    { id: 'crosswalk-choir', w: { dawn: 3, day: 5, dusk: 3, night: 1 } },
    { id: 'porchlight-moth', w: { dawn: 1, day: 1, dusk: 5, night: 5 } },
    { id: 'windowwake', w: { dawn: 0, day: 0, dusk: 2, night: 4 } },
  ],
  water: [
    { id: 'rainprint', w: { dawn: 4, day: 4, dusk: 4, night: 5 } },
    { id: 'fogloom', w: { dawn: 0, day: 0, dusk: 1, night: 3 } },
  ],
  green: [
    { id: 'rootscript', w: { dawn: 4, day: 5, dusk: 2, night: 1 } },
    { id: 'hedgewhistle', w: { dawn: 5, day: 3, dusk: 1, night: 0 } },
    { id: 'curbsprout', w: { dawn: 3, day: 4, dusk: 1, night: 1 } },
  ],
  transit: [
    { id: 'railknell', w: { dawn: 3, day: 3, dusk: 4, night: 3 } },
    { id: 'turnstile-hare', w: { dawn: 3, day: 4, dusk: 3, night: 1 } },
    { id: 'static-lark', w: { dawn: 2, day: 2, dusk: 2, night: 2 } },
  ],
};

export const HABITAT_LABEL: Record<Habitat, string> = {
  urban: 'Urban', water: 'Water', green: 'Green', transit: 'Transit', neutral: 'Neutral',
};
