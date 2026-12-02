import type { Phase } from '../shared/basePool';

export type Habitat = 'urban' | 'water' | 'green' | 'transit' | 'neutral';

export type IntentKind = 'strike' | 'charge' | 'release' | 'drain' | 'surge' | 'flicker' | 'gather';

export interface Intent {
  kind: IntentKind;
  /** damage for strike/release, focus for drain, flux % for surge */
  power: number;
  label: string;
}

/** Generic, data-driven companion effects (used by newer species). */
export interface CompanionEffects {
  focus?: number;      // restore Focus
  heal?: number;       // restore fraction of max HP
  steady?: number;     // free Steady stacks
  bind?: number;       // bonus to a Bind this turn
  trim?: number;       // reduce Flux by fraction of max (never below the 8% floor)
  shield?: number;     // flat shield points
  decoy?: boolean;     // absorb the next hit
  lull?: boolean;      // Lingerling skips its next action
  jolt?: boolean;      // halve the next attack
  forecast?: number;   // see further ahead for N turns
}

export interface CompanionAbility {
  id: string;
  name: string;
  text: string;
  cooldown: number;
  effects?: CompanionEffects;
}

export interface Evolution {
  to: string;
  /** Copies you must own; all but one are used up. */
  copies: number;
  level: number;
  residue: number;
  coins: number;
  /** Optional: only possible during these local times of day. */
  phases?: Phase[];
}

export interface Species {
  id: string;
  name: string;
  habitat: Habitat;
  /** 1 Common · 2 Uncommon · 3 Rare · 4 Chapter boss · 5 Ultra Rare · 6 Legendary */
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  /** Rare and rarer Lingerlings slip away after this many turns. */
  escapeAfter?: number;
  /** How this species can evolve (consumes duplicate captures). */
  evolution?: Evolution;
  /** Set on evolved forms: they are only obtained by evolving. */
  evolvedFrom?: string;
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
    evolution: { to: 'lampwright-moth', copies: 4, level: 5, residue: 12, coins: 150, phases: ['dusk', 'night'] },
  },
  {
    id: 'crosswalk-choir', name: 'Crosswalk Choir', habitat: 'urban', tier: 1,
    blurb: 'A cluster of little walk signals that flash in rhythm. Somewhere, one is always a half-beat off.',
    timeClue: 'Busiest in daylight, near any crossing.',
    behavior: 'Counts down, then releases a bright chord. Brace on the downbeat.',
    phases: ['day', 'dawn', 'dusk'], maxFlux: 70,
    pattern: [S('strike', 5, 'Blink'), S('charge', 0, 'Counting down…'), S('release', 12, 'Full chord'), S('surge', 10, 'Reset signal')],
    companion: { id: 'walk-signal', name: 'Walk Signal', text: 'Interrupts a charging move. The Lingerling is left Spent and Exposed.', cooldown: 4 },
    colors: ['#59c3a8', '#e9fff8'],
    evolution: { to: 'boulevard-choir', copies: 4, level: 6, residue: 12, coins: 180 },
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
    id: 'windowwake', name: 'Windowwake', habitat: 'urban', tier: 3, escapeAfter: 14,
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
    evolution: { to: 'pavement-lion', copies: 4, level: 5, residue: 10, coins: 150, phases: ['dawn', 'day'] },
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
    evolution: { to: 'gatekeeper-hare', copies: 4, level: 5, residue: 10, coins: 150 },
  },
  {
    id: 'fogloom', name: 'Fogloom', habitat: 'water', tier: 3, escapeAfter: 14,
    blurb: 'A lamp-lit heron made of mist. Three short chimes mean it is close.',
    timeClue: 'Near water, after dark.',
    rareClue: 'Near water after dark. Listen for three short chimes.',
    behavior: 'Drains Focus through the fog, then dives. Saves its strength for one big strike.',
    phases: ['night', 'dusk'], maxFlux: 100,
    pattern: [S('drain', 2, 'Fog settles'), S('strike', 8, 'Beak'), S('charge', 0, 'Rising…'), S('release', 16, 'Dive')],
    companion: { id: 'lull', name: 'Lull', text: 'The Lingerling skips its next action.', cooldown: 5 },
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
    companion: { id: 'jolt', name: 'Jolt', text: 'Halves the damage of the Lingerling’s next attack.', cooldown: 3 },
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
  // ---------------------------------------------------------------- Wave 2 (Lingerlings 13–24)
  {
    id: 'neonewt', name: 'Neonewt', habitat: 'urban', tier: 2,
    blurb: 'A newt bent from buzzing neon tube. It spells half a word, then forgets which one.',
    timeClue: 'Shopfronts and late diners, after dark.',
    behavior: 'Flickers its sign on and off, then zaps. Probe while it is lit.',
    phases: ['dusk', 'night'], maxFlux: 75,
    pattern: [S('strike', 5, 'Buzz'), S('flicker', 0, 'Sign goes dark'), S('strike', 8, 'Neon lash'), S('surge', 10, 'Re-lights')],
    companion: { id: 'flicker-sign', name: 'Flicker Sign', text: 'See three moves ahead for two turns, and +1 Focus.', cooldown: 3, effects: { forecast: 2, focus: 1 } },
    colors: ['#ff4fa3', '#ffe0f0'],
  },
  {
    id: 'parcelpine', name: 'Parcelpine', habitat: 'urban', tier: 1,
    blurb: 'A cardboard porcupine bristling with packing-tape quills. It was delivered to the wrong address and stayed.',
    timeClue: 'Doorsteps and lobbies, daytime.',
    behavior: 'Curls up to refill, then rolls into you. Slow and readable.',
    phases: ['dawn', 'day', 'dusk'], maxFlux: 70,
    pattern: [S('strike', 5, 'Quill prick'), S('surge', 12, 'Curls up'), S('charge', 0, 'Winding up…'), S('release', 11, 'Box roll')],
    companion: { id: 'taped-up', name: 'Taped Up', text: 'Gain an 8-point shield and +1 Steady.', cooldown: 4, effects: { shield: 8, steady: 1 } },
    colors: ['#c79a5b', '#f7e3c2'],
  },
  {
    id: 'plugpup', name: 'Plugpup', habitat: 'urban', tier: 1,
    blurb: 'A fire-hydrant puppy with a bolt for a nose. On hot days it sprays everyone who passes.',
    timeClue: 'Curbs and corners, warm afternoons.',
    behavior: 'Yaps, sprays, wags. Its sprays drain a little Focus.',
    phases: ['day', 'dusk'], maxFlux: 60,
    pattern: [S('strike', 4, 'Yap'), S('drain', 1, 'Spray'), S('strike', 6, 'Pounce')],
    companion: { id: 'spray-down', name: 'Spray Down', text: 'Trims 8% Flux and +1 Focus.', cooldown: 3, effects: { trim: 0.08, focus: 1 } },
    colors: ['#e2483d', '#ffe1d6'],
    evolution: { to: 'hydrant-hound', copies: 4, level: 6, residue: 12, coins: 180 },
  },
  {
    id: 'coinkoi', name: 'Coinkoi', habitat: 'water', tier: 2,
    blurb: 'A koi scaled with wishing-well coins. Every coin is a wish someone forgot they made.',
    timeClue: 'Fountains and ponds, any hour.',
    behavior: 'Glints to blind you, then splashes. Refills from the wishes around it.',
    phases: ['dawn', 'day', 'dusk', 'night'], maxFlux: 80,
    pattern: [S('drain', 1, 'Coin glint'), S('strike', 6, 'Fin slap'), S('surge', 12, 'Makes a wish')],
    companion: { id: 'wishing-toss', name: 'Wishing Toss', text: '+18% to a Bind this turn.', cooldown: 4, effects: { bind: 0.18 } },
    colors: ['#e9a63a', '#fff4cf'],
  },
  {
    id: 'skimmerling', name: 'Skimmerling', habitat: 'water', tier: 1,
    blurb: 'A water strider built from skipping stones. It counts its own bounces under its breath.',
    timeClue: 'Calm water and puddles, mornings.',
    behavior: 'Skips out of reach, then darts back. Probe between the skips.',
    phases: ['dawn', 'day'], maxFlux: 55,
    pattern: [S('flicker', 0, 'Skips away'), S('strike', 5, 'Dart'), S('strike', 5, 'Dart again')],
    companion: { id: 'skip-stone', name: 'Skip Stone', text: 'The Lingerling skips its next action.', cooldown: 6, effects: { lull: true } },
    colors: ['#7f97a3', '#e8f2f5'],
    evolution: { to: 'stonestride', copies: 4, level: 6, residue: 12, coins: 180, phases: ['dawn', 'day'] },
  },
  {
    id: 'runnel-otter', name: 'Runnel Otter', habitat: 'water', tier: 2,
    blurb: 'An otter that lives in storm drains and gutters, polishing bottle caps it finds there.',
    timeClue: 'Drains and channels, best after dark.',
    behavior: 'Tumbles in, drags your Focus under, then charges a big splash. Brace the splash.',
    phases: ['dusk', 'night', 'dawn'], maxFlux: 85,
    pattern: [S('strike', 6, 'Tumble'), S('drain', 2, 'Undertow'), S('charge', 0, 'Building a wave…'), S('release', 13, 'Gutter splash')],
    companion: { id: 'rinse', name: 'Rinse', text: 'Restores 20% HP and +1 Focus.', cooldown: 4, effects: { heal: 0.2, focus: 1 } },
    colors: ['#5f7f9e', '#d8eaf7'],
  },
  {
    id: 'mossquito', name: 'Mossquito', habitat: 'green', tier: 1,
    blurb: 'A mosquito of soft moss with a dandelion-fluff proboscis. It only drinks morning dew.',
    timeClue: 'Shady lawns and damp walls, dawn and dusk.',
    behavior: 'Sips your Focus, then hovers out of reach.',
    phases: ['dawn', 'dusk'], maxFlux: 50,
    pattern: [S('drain', 1, 'Sip'), S('flicker', 0, 'Hovers off'), S('strike', 5, 'Prick')],
    companion: { id: 'sap', name: 'Sap', text: 'Trims 10% Flux and restores 10% HP.', cooldown: 3, effects: { trim: 0.1, heal: 0.1 } },
    colors: ['#6f9b3d', '#e2f2c4'],
    evolution: { to: 'mossdrake', copies: 4, level: 7, residue: 14, coins: 220, phases: ['dawn', 'dusk'] },
  },
  {
    id: 'thimbleknight', name: 'Thimbleknight', habitat: 'green', tier: 2,
    blurb: 'An acorn-cap knight with a thimble helm and a pine-needle lance. It guards one particular flowerbed.',
    timeClue: 'Gardens and allotments, by day.',
    behavior: 'Raises its acorn shield, then charges with its lance. Brace the charge.',
    phases: ['dawn', 'day'], maxFlux: 85,
    pattern: [S('surge', 10, 'Raises shield'), S('strike', 6, 'Needle jab'), S('charge', 0, 'Lowers lance…'), S('release', 14, 'Lance charge')],
    companion: { id: 'thimble-guard', name: 'Thimble Guard', text: 'Gain a 14-point shield.', cooldown: 4, effects: { shield: 14 } },
    colors: ['#a0703c', '#f3e0c0'],
  },
  {
    id: 'sprinklershrew', name: 'Sprinklershrew', habitat: 'green', tier: 1,
    blurb: 'A shrew with a lawn sprinkler for a tail. It spins when it is happy, which is always.',
    timeClue: 'Lawns and parks, early morning.',
    behavior: 'Spins and spritzes in quick bursts.',
    phases: ['dawn', 'day'], maxFlux: 55,
    pattern: [S('strike', 4, 'Spritz'), S('strike', 4, 'Spritz'), S('surge', 10, 'Spin')],
    companion: { id: 'mist-cycle', name: 'Mist Cycle', text: '+2 Focus and halves the next attack.', cooldown: 4, effects: { focus: 2, jolt: true } },
    colors: ['#4aa6a0', '#d9f6f2'],
  },
  {
    id: 'ticketbat', name: 'Ticketbat', habitat: 'transit', tier: 2,
    blurb: 'A bat folded from an old paper ticket, still punched for a stop that no longer exists.',
    timeClue: 'Station roofs and underpasses, at night.',
    behavior: 'Swoops, punches holes in your Focus, and hides in the rafters.',
    phases: ['dusk', 'night'], maxFlux: 70,
    pattern: [S('flicker', 0, 'Into the rafters'), S('drain', 2, 'Hole punch'), S('strike', 7, 'Swoop')],
    companion: { id: 'punch-card', name: 'Punch Card', text: 'See three moves ahead for two turns, and +8% to a Bind this turn.', cooldown: 3, effects: { forecast: 2, bind: 0.08 } },
    colors: ['#d8c8a0', '#fffaf0'],
  },
  {
    id: 'shelterback', name: 'Shelterback', habitat: 'transit', tier: 2,
    blurb: 'A tortoise wearing a bus shelter as a shell, timetable and all. It is always running late.',
    timeClue: 'Bus stops and tram stops, all day.',
    behavior: 'Slow, sturdy, and hard to move. Refills often; Attune to wear it down.',
    phases: ['dawn', 'day', 'dusk', 'night'], maxFlux: 110,
    pattern: [S('surge', 12, 'Retreats into shell'), S('strike', 7, 'Shell bump'), S('strike', 6, 'Timetable slap')],
    companion: { id: 'shelter', name: 'Shelter', text: 'Halves the next attack and gives a 6-point shield.', cooldown: 3, effects: { jolt: true, shield: 6 } },
    colors: ['#5c8fb3', '#e3f0f8'],
  },
  {
    id: 'gapgecko', name: 'Gapgecko', habitat: 'transit', tier: 1,
    blurb: 'A gecko that clings to platform edges, minding the gap so you do not have to.',
    timeClue: 'Platform edges, rush hour.',
    behavior: 'Darts in, clings, and darts in again. Quick but light.',
    phases: ['dawn', 'day', 'dusk'], maxFlux: 55,
    pattern: [S('strike', 4, 'Dart'), S('flicker', 0, 'Clings to the edge'), S('strike', 6, 'Tail flick')],
    companion: { id: 'mind-the-gap', name: 'Mind the Gap', text: 'Creates a decoy that absorbs one hit.', cooldown: 5, effects: { decoy: true } },
    colors: ['#f2c330', '#fff6cc'],
    evolution: { to: 'platform-monitor', copies: 4, level: 7, residue: 14, coins: 220 },
  },
  // ---------------------------------------------------------------- Rare & Mythic (25–30)
  {
    id: 'bloomwraith', name: 'Bloomwraith', habitat: 'green', tier: 3, escapeAfter: 14,
    blurb: 'A ghostly bouquet left on a park bench, still wrapped in yesterday’s newspaper. It drifts after whoever is walking alone.',
    timeClue: 'Parks at dusk and after dark.',
    rareClue: 'Parks at dusk. A scent of flowers where none are growing.',
    behavior: 'Drains Focus with its perfume, then sheds a storm of petals. Brace the storm.',
    phases: ['dusk', 'night'], maxFlux: 95,
    pattern: [S('drain', 2, 'Heavy perfume'), S('flicker', 0, 'Petals scatter'), S('charge', 0, 'Gathering petals…'), S('release', 15, 'Petal storm'), S('surge', 12, 'Re-blooms')],
    companion: { id: 'pressed-flower', name: 'Pressed Flower', text: 'Restores 25% HP and +2 Focus.', cooldown: 5, effects: { heal: 0.25, focus: 2 } },
    colors: ['#c79bd8', '#fbeefe'],
  },
  {
    id: 'semaphore-stag', name: 'Semaphore Stag', habitat: 'transit', tier: 3, escapeAfter: 14,
    blurb: 'A stag whose antlers are railway signal arms. It changes them from stop to go when nobody is looking.',
    timeClue: 'Along rails at dawn.',
    rareClue: 'Along rails at dawn. Watch for a red light that blinks back.',
    behavior: 'Flips its signals to charge, then rams. Its antlers telegraph everything: read them.',
    phases: ['dawn', 'day'], maxFlux: 100,
    pattern: [S('strike', 7, 'Antler sweep'), S('charge', 0, 'Signals to STOP…'), S('release', 16, 'Signal ram'), S('surge', 10, 'Signals to GO')],
    companion: { id: 'all-clear', name: 'All Clear', text: 'See three moves ahead for two turns and +1 Steady.', cooldown: 4, effects: { forecast: 2, steady: 1 } },
    colors: ['#b5523b', '#ffe7d6'],
  },
  {
    id: 'marquee-kirin', name: 'Marquee Kirin', habitat: 'urban', tier: 5, escapeAfter: 12,
    blurb: 'A kirin made of theater marquee bulbs, its mane spelling a show that closed decades ago. Every light on the street dims when it passes.',
    timeClue: 'The busiest streets, late at night.',
    rareClue: 'Busy streets near midnight. Every light flickers at once, then one stays lit.',
    behavior: 'Dazzles, drains and charges in a long, showy cycle. Bring shields and spare Focus.',
    phases: ['night'], maxFlux: 150,
    pattern: [S('drain', 2, 'House lights down'), S('strike', 9, 'Hoof flash'), S('charge', 0, 'Overture…'), S('release', 20, 'Grand finale'), S('flicker', 0, 'Intermission'), S('surge', 14, 'Encore')],
    companion: { id: 'standing-ovation', name: 'Standing Ovation', text: '+3 Focus, +1 Steady and +15% to a Bind this turn.', cooldown: 6, effects: { focus: 3, steady: 1, bind: 0.15 } },
    colors: ['#e0b23c', '#fff6d2'],
  },
  {
    id: 'moonwell-whale', name: 'Moonwell Whale', habitat: 'water', tier: 5, escapeAfter: 12,
    blurb: 'A small whale of moonlight that surfaces in fountains and ponds. Its song makes ripples where there is no wind.',
    timeClue: 'Still water, deep in the night.',
    rareClue: 'Still water after midnight. Ripples that move against the wind.',
    behavior: 'Sings away your Focus, dives, then breaches with enormous force. Brace the breach.',
    phases: ['night'], maxFlux: 160,
    pattern: [S('drain', 3, 'Whale song'), S('surge', 12, 'Deep breath'), S('charge', 0, 'Diving deep…'), S('release', 22, 'Breach'), S('strike', 8, 'Tail wave')],
    companion: { id: 'tide-song', name: 'Tide Song', text: 'Restores 35% HP and gives a 12-point shield.', cooldown: 6, effects: { heal: 0.35, shield: 12 } },
    colors: ['#4f6fb8', '#e4ecff'],
  },
  {
    id: 'hollowheart', name: 'Hollowheart', habitat: 'green', tier: 5, escapeAfter: 12,
    blurb: 'An owl grown from a hollow oak, centuries old, with a heartbeat of falling acorns. It remembers every footpath that ever crossed the park.',
    timeClue: 'Deep in parks, at dawn.',
    rareClue: 'The oldest tree in the park, at first light. You can hear it breathing.',
    behavior: 'Shrouds itself in leaves, regrows, and swoops with an ancient strike. Patience beats it.',
    phases: ['dawn'], maxFlux: 160,
    pattern: [S('flicker', 0, 'Leaf shroud'), S('surge', 14, 'Grows a ring'), S('strike', 9, 'Talon'), S('charge', 0, 'Wings spread…'), S('release', 21, 'Ancient swoop')],
    companion: { id: 'old-growth', name: 'Old Growth', text: '+2 Steady and the Lingerling skips its next action.', cooldown: 6, effects: { steady: 2, lull: true } },
    colors: ['#7d5a36', '#e8f0c8'],
  },
  {
    id: 'junction-phoenix', name: 'Junction Phoenix', habitat: 'transit', tier: 5, escapeAfter: 12,
    blurb: 'A phoenix of sparks thrown from overhead wires where rail lines cross. The sparks fly upward and never fall.',
    timeClue: 'Rail junctions, after dark.',
    rareClue: 'Where rails cross, after dark. Sparks that fly upward and never fall.',
    behavior: 'Crackles, charges and erupts, then rises from its own sparks. Interrupt or shield the eruption.',
    phases: ['night', 'dusk'], maxFlux: 150,
    pattern: [S('strike', 9, 'Spark peck'), S('drain', 2, 'Static crackle'), S('charge', 0, 'Arcing…'), S('release', 22, 'Eruption'), S('surge', 16, 'Rises again')],
    companion: { id: 'rekindle', name: 'Rekindle', text: '+3 Focus and +20% to a Bind this turn.', cooldown: 6, effects: { focus: 3, bind: 0.2 } },
    colors: ['#ff7a2f', '#fff0c2'],
  },
  // ---------------------------------------------------------------- Wave 3: commons (31–36)
  {
    id: 'postling', name: 'Postling', habitat: 'urban', tier: 1,
    blurb: 'A pigeon folded from lost envelopes. It delivers nothing, but it is very proud of it.',
    timeClue: 'Plazas, ledges and mailboxes, daytime.',
    behavior: 'Pecks and flaps in short bursts. A friendly first catch.',
    phases: ['dawn', 'day', 'dusk'], maxFlux: 55,
    pattern: [S('strike', 4, 'Peck'), S('strike', 4, 'Flap'), S('surge', 8, 'Puffs up')],
    companion: { id: 'return-to-sender', name: 'Return to Sender', text: 'Halves the next attack and +1 Focus.', cooldown: 3, effects: { jolt: true, focus: 1 } },
    colors: ['#c9c2b4', '#f6f1e6'],
  },
  {
    id: 'flyerling', name: 'Flyerling', habitat: 'urban', tier: 1,
    blurb: 'A lost-cat poster that learned to fly. It flutters from lamppost to lamppost, still looking.',
    timeClue: 'Lampposts and noticeboards, windy hours.',
    behavior: 'Blows out of reach, then papercuts. Probe when it settles.',
    phases: ['dawn', 'day', 'dusk', 'night'], maxFlux: 50,
    pattern: [S('flicker', 0, 'Caught by the wind'), S('strike', 5, 'Papercut'), S('strike', 4, 'Flutter')],
    companion: { id: 'have-you-seen', name: 'Have You Seen?', text: 'See three moves ahead for two turns.', cooldown: 3, effects: { forecast: 2 } },
    colors: ['#f0e48a', '#fffbe0'],
  },
  {
    id: 'bottlecrab', name: 'Bottlecrab', habitat: 'water', tier: 1,
    blurb: 'A hermit crab living in a washed-up glass bottle. There is a message inside it will not let you read.',
    timeClue: 'Shorelines, fountains and drains, any hour.',
    behavior: 'Pinches, then hides in its bottle to recover.',
    phases: ['dawn', 'day', 'dusk', 'night'], maxFlux: 60,
    pattern: [S('strike', 5, 'Pinch'), S('surge', 12, 'Hides in bottle'), S('strike', 6, 'Double pinch')],
    companion: { id: 'glass-house', name: 'Glass House', text: 'Gain a 10-point shield.', cooldown: 3, effects: { shield: 10 } },
    colors: ['#e07a4f', '#d6f3ec'],
  },
  {
    id: 'padtoad', name: 'Padtoad', habitat: 'water', tier: 1,
    blurb: 'A toad wearing a lily pad like an umbrella. It croaks the same note as the nearest car alarm.',
    timeClue: 'Ponds and puddles, evenings.',
    behavior: 'Croaks your Focus away, then hops in.',
    phases: ['dusk', 'night', 'dawn'], maxFlux: 55,
    pattern: [S('drain', 1, 'Croak'), S('strike', 5, 'Hop'), S('strike', 4, 'Tongue flick')],
    companion: { id: 'lily-umbrella', name: 'Lily Umbrella', text: '+2 Focus.', cooldown: 3, effects: { focus: 2 } },
    colors: ['#6aa84f', '#d8f0c8'],
  },
  {
    id: 'pinecub', name: 'Pinecub', habitat: 'green', tier: 1,
    blurb: 'A bear cub made of a pine cone, all scales and sap. It rolls downhill whenever it is excited.',
    timeClue: 'Under evergreens, daytime.',
    behavior: 'Rolls in, curls up to refill, rolls again.',
    phases: ['dawn', 'day'], maxFlux: 60,
    pattern: [S('strike', 5, 'Roll'), S('surge', 10, 'Curls up'), S('strike', 6, 'Sappy swipe')],
    companion: { id: 'sap-hug', name: 'Sap Hug', text: 'Restores 20% HP.', cooldown: 3, effects: { heal: 0.2 } },
    colors: ['#9b6a3c', '#f0dcc0'],
  },
  {
    id: 'bollardsnail', name: 'Bollardsnail', habitat: 'transit', tier: 1,
    blurb: 'A snail whose shell is a striped traffic bollard. It is never in a hurry and never in the way, somehow.',
    timeClue: 'Bus lanes and crossings, all day.',
    behavior: 'Slow and sturdy. Retreats into its shell often.',
    phases: ['dawn', 'day', 'dusk', 'night'], maxFlux: 70,
    pattern: [S('surge', 10, 'Retreats'), S('strike', 5, 'Slime slap'), S('strike', 5, 'Shell nudge')],
    companion: { id: 'keep-left', name: 'Keep Left', text: 'Trims 10% Flux.', cooldown: 3, effects: { trim: 0.1 } },
    colors: ['#f2f2ee', '#e2483d'],
  },
  // ---------------------------------------------------------------- Wave 3: rares (37–39)
  {
    id: 'muralynx', name: 'Muralynx', habitat: 'urban', tier: 3, escapeAfter: 14,
    blurb: 'A lynx that peeled itself off a painted wall. It leaves wet paint pawprints that dry into flowers.',
    timeClue: 'Murals and alleys, at dusk.',
    rareClue: 'Painted walls at dusk. A pawprint in fresh paint where no one has walked.',
    behavior: 'Splashes paint to blind you, then pounces from the wall. Brace the pounce.',
    phases: ['dusk', 'day'], maxFlux: 95,
    pattern: [S('drain', 2, 'Paint splash'), S('flicker', 0, 'Back into the mural'), S('charge', 0, 'Crouching…'), S('release', 15, 'Pounce'), S('surge', 10, 'Touches up')],
    companion: { id: 'fresh-coat', name: 'Fresh Coat', text: 'Decoy plus +1 Steady.', cooldown: 5, effects: { decoy: true, steady: 1 } },
    colors: ['#3fa7a0', '#ffe2b8'],
  },
  {
    id: 'wakeray', name: 'Wakeray', habitat: 'water', tier: 3, escapeAfter: 14,
    blurb: 'A manta ray made from the white wake of a ferry. It glides in loops long after the boat has gone.',
    timeClue: 'Rivers, harbors and lakes, daytime.',
    rareClue: 'Open water by day. A ferry wake that keeps going after the ferry stops.',
    behavior: 'Glides out of reach, then sweeps in with a crashing wave.',
    phases: ['dawn', 'day'], maxFlux: 100,
    pattern: [S('flicker', 0, 'Glides off'), S('strike', 8, 'Wing slap'), S('charge', 0, 'Building a wake…'), S('release', 16, 'Wake crash')],
    companion: { id: 'slipstream', name: 'Slipstream', text: '+2 Focus and the Lingerling skips its next action.', cooldown: 6, effects: { focus: 2, lull: true } },
    colors: ['#3d6e9a', '#f2fbff'],
  },
  {
    id: 'escalapillar', name: 'Escalapillar', habitat: 'transit', tier: 3, escapeAfter: 14,
    blurb: 'A caterpillar made of escalator steps that rolls forever upward. Riding it takes you nowhere, pleasantly.',
    timeClue: 'Stations, at night.',
    rareClue: 'A station after hours. An escalator still moving with nobody on it.',
    behavior: 'Climbs, stomps and climbs again. Charges a long, rolling crush.',
    phases: ['night', 'dusk'], maxFlux: 100,
    pattern: [S('strike', 7, 'Step stomp'), S('surge', 10, 'Keeps climbing'), S('charge', 0, 'Reaching the top…'), S('release', 16, 'Rolling crush')],
    companion: { id: 'stand-on-the-right', name: 'Stand on the Right', text: '+1 Steady and a 10-point shield.', cooldown: 4, effects: { steady: 1, shield: 10 } },
    colors: ['#8d9aa6', '#f2c330'],
  },
  // ---------------------------------------------------------------- Wave 3: ultra rares (40–41)
  {
    id: 'stargazer-fawn', name: 'Stargazer Fawn', habitat: 'green', tier: 5, escapeAfter: 12,
    blurb: 'A fawn whose spots are constellations, and they move with the real sky. It only grazes where the city lights are dim.',
    timeClue: 'Dark parks, late at night.',
    rareClue: 'The darkest corner of a park after midnight. The stars on the grass are not reflections.',
    behavior: 'Blinks between stars, drains your Focus, then leaps with a shower of light.',
    phases: ['night'], maxFlux: 150,
    pattern: [S('flicker', 0, 'Blinks to a star'), S('drain', 3, 'Starlight'), S('strike', 9, 'Hoof flicker'), S('charge', 0, 'Gathering stars…'), S('release', 20, 'Meteor leap')],
    companion: { id: 'wish-upon', name: 'Wish Upon', text: '+25% to a Bind this turn and +2 Focus.', cooldown: 6, effects: { bind: 0.25, focus: 2 } },
    colors: ['#3a3f7a', '#fff6c8'],
  },
  {
    id: 'rooftop-griffin', name: 'Rooftop Griffin', habitat: 'urban', tier: 5, escapeAfter: 12,
    blurb: 'A griffin assembled from chimney pots, TV aerials and weathervanes. It nests on the tallest roof in the neighborhood and guards it fiercely.',
    timeClue: 'High rooftops, at dawn.',
    rareClue: 'At dawn, look at the highest roof. One weathervane is pointing against the wind.',
    behavior: 'Swoops, screeches and dives from a great height. Brace the dive.',
    phases: ['dawn'], maxFlux: 150,
    pattern: [S('strike', 9, 'Talon swipe'), S('drain', 2, 'Static screech'), S('surge', 12, 'Circles higher'), S('charge', 0, 'Folding wings…'), S('release', 21, 'Chimney dive')],
    companion: { id: 'weathervane', name: 'Weathervane', text: 'See three moves ahead, +2 Steady.', cooldown: 6, effects: { forecast: 2, steady: 2 } },
    colors: ['#8a5a44', '#e8edf2'],
  },
  // ---------------------------------------------------------------- Legendaries (42–45)
  {
    id: 'neonarch', name: 'Neonarch', habitat: 'urban', tier: 6, escapeAfter: 10,
    blurb: 'A crowned dragon of a thousand neon signs. When it wakes, every storefront in the city flickers in its colors.',
    timeClue: 'City streets, late on Friday and Saturday nights.',
    rareClue: 'Friday or Saturday, close to midnight. Every sign on the street flickers in the same color.',
    behavior: 'A storm of drains, flickers and blinding charges. Bring shields, Gilded Jars and patience.',
    phases: ['night'], maxFlux: 200,
    pattern: [S('drain', 3, 'Neon glare'), S('strike', 10, 'Claw of light'), S('flicker', 0, 'Signs go dark'), S('charge', 0, 'Powering up…'), S('release', 24, 'Neon breath'), S('surge', 14, 'Recharges')],
    companion: { id: 'grand-opening', name: 'Grand Opening', text: '+3 Focus, +2 Steady and +20% to a Bind this turn.', cooldown: 7, effects: { focus: 3, steady: 2, bind: 0.2 } },
    colors: ['#ff3d9a', '#7af7ff'],
  },
  {
    id: 'beaconback', name: 'Beaconback', habitat: 'water', tier: 6, escapeAfter: 10,
    blurb: 'A vast turtle carrying a tiny island and a working lighthouse on its shell. It surfaces only by the light of the full moon.',
    timeClue: 'Near water, on full-moon nights.',
    rareClue: 'Full moon, near water. A lighthouse beam where there is no lighthouse.',
    behavior: 'Slow and enormous. Its beam sweeps your Focus away before a crushing wave.',
    phases: ['night', 'dusk'], maxFlux: 220,
    pattern: [S('drain', 3, 'Beam sweep'), S('surge', 14, 'Withdraws'), S('strike', 9, 'Flipper'), S('charge', 0, 'Rising tide…'), S('release', 24, 'Tidal crash')],
    companion: { id: 'safe-harbor', name: 'Safe Harbor', text: 'Restores 40% HP and gives a 15-point shield.', cooldown: 7, effects: { heal: 0.4, shield: 15 } },
    colors: ['#4c8a7a', '#fff2a8'],
  },
  {
    id: 'sylvastag', name: 'Sylvastag', habitat: 'green', tier: 6, escapeAfter: 10,
    blurb: 'A great stag of roots and blossom whose antlers are a whole canopy. Birds nest in them and sing it awake on weekend mornings.',
    timeClue: 'Parks, at dawn on weekends.',
    rareClue: 'Saturday or Sunday at first light. Every bird in the park sings at once, then stops.',
    behavior: 'Rooted and patient. It regrows constantly, then charges with its whole canopy.',
    phases: ['dawn'], maxFlux: 220,
    pattern: [S('surge', 14, 'Takes root'), S('strike', 10, 'Antler sweep'), S('flicker', 0, 'Hides in blossom'), S('charge', 0, 'Lowering canopy…'), S('release', 24, 'Forest charge')],
    companion: { id: 'canopy', name: 'Canopy', text: '+2 Steady, a 12-point shield and the Lingerling skips its next action.', cooldown: 7, effects: { steady: 2, shield: 12, lull: true } },
    colors: ['#5f8f3e', '#ffd6e6'],
  },
  {
    id: 'meridian', name: 'Meridian', habitat: 'transit', tier: 6, escapeAfter: 10,
    blurb: 'A comet-bird that circles the city exactly on schedule. Its tail is made of every timetable that was ever on time.',
    timeClue: 'Rail lines, at dusk on new-moon evenings.',
    rareClue: 'A moonless evening by the rails. A light crosses the sky right on the minute.',
    behavior: 'Fast and precise. Strikes on a strict schedule — read it and you can beat it.',
    phases: ['dusk', 'night'], maxFlux: 200,
    pattern: [S('strike', 10, 'On time'), S('strike', 10, 'On time'), S('drain', 3, 'Delay announcement'), S('charge', 0, 'Final approach…'), S('release', 26, 'Comet arrival'), S('surge', 14, 'Next departure')],
    companion: { id: 'right-on-time', name: 'Right on Time', text: 'See three moves ahead, +3 Focus and halves the next attack.', cooldown: 7, effects: { forecast: 2, focus: 3, jolt: true } },
    colors: ['#3b3f8f', '#ffcf5a'],
  },
  // ---------------------------------------------------------------- Evolved forms (46–53): only by evolution
  {
    id: 'lampwright-moth', name: 'Lampwright Moth', habitat: 'urban', tier: 3, evolvedFrom: 'porchlight-moth',
    blurb: 'A Porchlight Moth that has learned to light other lamps. Streetlights hum when it passes.',
    timeClue: 'Evolves from Porchlight Moth at dusk or night.',
    behavior: 'Bright and patient.',
    phases: ['dusk', 'night'], maxFlux: 90,
    pattern: [S('strike', 7, 'Lamp flare'), S('gather', 10, 'Gathers glow'), S('strike', 8, 'Filament')],
    companion: { id: 'lamplight', name: 'Lamplight', text: 'Passive: see two moves ahead. Active: +22% to a Bind this turn and +1 Focus.', cooldown: 3, effects: { bind: 0.22, focus: 1 } },
    colors: ['#ffb02e', '#fff6d6'],
  },
  {
    id: 'boulevard-choir', name: 'Boulevard Choir', habitat: 'urban', tier: 3, evolvedFrom: 'crosswalk-choir',
    blurb: 'A whole avenue of walk signals singing in harmony. Traffic flows perfectly around it.',
    timeClue: 'Evolves from Crosswalk Choir.',
    behavior: 'A tight rhythm.',
    phases: ['day'], maxFlux: 100,
    pattern: [S('strike', 7, 'Chord'), S('charge', 0, 'Counting in…'), S('release', 15, 'Full chorus')],
    companion: { id: 'all-walk', name: 'All Walk', text: 'Interrupts a charging move and +1 Steady.', cooldown: 4 },
    colors: ['#2fb38f', '#e9fff8'],
  },
  {
    id: 'pavement-lion', name: 'Pavement Lion', habitat: 'green', tier: 3, evolvedFrom: 'curbsprout',
    blurb: 'A Curbsprout grown into a full dandelion lion, mane bursting with seeds. It patrols the cracks of a whole block.',
    timeClue: 'Evolves from Curbsprout by day.',
    behavior: 'Proud and sunny.',
    phases: ['day'], maxFlux: 95,
    pattern: [S('strike', 8, 'Roar'), S('surge', 12, 'Regrows mane'), S('strike', 9, 'Pounce')],
    companion: { id: 'seed-storm', name: 'Seed Storm', text: 'Restores 35% HP and trims 8% Flux.', cooldown: 4, effects: { heal: 0.35, trim: 0.08 } },
    colors: ['#f2b51f', '#fff4c2'],
  },
  {
    id: 'gatekeeper-hare', name: 'Gatekeeper Hare', habitat: 'transit', tier: 3, evolvedFrom: 'turnstile-hare',
    blurb: 'A Turnstile Hare promoted to station master, with a peaked cap and a whistle. Nobody passes without a ticket.',
    timeClue: 'Evolves from Turnstile Hare.',
    behavior: 'Counts in fours now.',
    phases: ['day'], maxFlux: 95,
    pattern: [S('strike', 6, 'One'), S('strike', 6, 'Two'), S('strike', 6, 'Three'), S('strike', 9, 'Whistle!')],
    companion: { id: 'tickets-please', name: 'Tickets Please', text: 'Precisely trims 18% Flux.', cooldown: 2, effects: { trim: 0.18 } },
    colors: ['#c4472b', '#ffe4d9'],
  },
  {
    id: 'hydrant-hound', name: 'Hydrant Hound', habitat: 'urban', tier: 3, evolvedFrom: 'plugpup',
    blurb: 'A Plugpup grown into a loyal hound with a brass collar. On hot days, the whole street queues to be sprayed.',
    timeClue: 'Evolves from Plugpup.',
    behavior: 'Loyal, loud and wet.',
    phases: ['day'], maxFlux: 95,
    pattern: [S('strike', 7, 'Bark'), S('drain', 2, 'Full blast'), S('strike', 9, 'Tackle')],
    companion: { id: 'full-pressure', name: 'Full Pressure', text: 'Trims 14% Flux and +2 Focus.', cooldown: 3, effects: { trim: 0.14, focus: 2 } },
    colors: ['#c8302a', '#ffe1d6'],
  },
  {
    id: 'stonestride', name: 'Stonestride', habitat: 'water', tier: 3, evolvedFrom: 'skimmerling',
    blurb: 'A Skimmerling grown into a long-legged strider of river stones. It can cross a whole lake in seven skips.',
    timeClue: 'Evolves from Skimmerling by day.',
    behavior: 'Graceful and quick.',
    phases: ['day'], maxFlux: 90,
    pattern: [S('flicker', 0, 'Seven skips'), S('strike', 8, 'Stone kick'), S('strike', 8, 'Stone kick')],
    companion: { id: 'seventh-skip', name: 'Seventh Skip', text: 'Skips the Lingerling’s next action and +1 Focus.', cooldown: 5, effects: { lull: true, focus: 1 } },
    colors: ['#6c8490', '#e8f2f5'],
  },
  {
    id: 'platform-monitor', name: 'Platform Monitor', habitat: 'transit', tier: 3, evolvedFrom: 'gapgecko',
    blurb: 'A Gapgecko grown into a great monitor lizard in a hi-vis vest. It announces delays before they happen.',
    timeClue: 'Evolves from Gapgecko.',
    behavior: 'Watchful and steady.',
    phases: ['day'], maxFlux: 100,
    pattern: [S('strike', 8, 'Tail sweep'), S('flicker', 0, 'Stands back'), S('strike', 9, 'Snap')],
    companion: { id: 'stand-clear', name: 'Stand Clear', text: 'Decoy, +1 Steady and see further ahead.', cooldown: 5, effects: { decoy: true, steady: 1, forecast: 2 } },
    colors: ['#e2a91c', '#fff6cc'],
  },
  {
    id: 'mossdrake', name: 'Mossdrake', habitat: 'green', tier: 3, evolvedFrom: 'mossquito',
    blurb: 'A Mossquito grown into a tiny dragon of velvet moss and dew-glass wings. It breathes mist instead of fire.',
    timeClue: 'Evolves from Mossquito at dawn or dusk.',
    behavior: 'Misty and elusive.',
    phases: ['dawn', 'dusk'], maxFlux: 90,
    pattern: [S('drain', 2, 'Mist breath'), S('flicker', 0, 'Into the mist'), S('strike', 8, 'Wing gust')],
    companion: { id: 'dew-breath', name: 'Dew Breath', text: 'Trims 14% Flux and restores 15% HP.', cooldown: 3, effects: { trim: 0.14, heal: 0.15 } },
    colors: ['#4f8f3a', '#e2f2c4'],
  },
];

export const SPECIES_BY_ID: Record<string, Species> = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

/** Terrain slot pools (browser-only extras, depend on mapped habitat). */
export const HABITAT_POOL: Record<Exclude<Habitat, 'neutral'>, { id: string; w: Record<Phase, number> }[]> = {
  urban: [
    { id: 'crosswalk-choir', w: { dawn: 3, day: 5, dusk: 3, night: 1 } },
    { id: 'porchlight-moth', w: { dawn: 1, day: 1, dusk: 5, night: 5 } },
    { id: 'windowwake', w: { dawn: 0, day: 0, dusk: 2, night: 4 } },
    { id: 'neonewt', w: { dawn: 0, day: 0, dusk: 3, night: 5 } },
    { id: 'parcelpine', w: { dawn: 3, day: 5, dusk: 2, night: 0 } },
    { id: 'plugpup', w: { dawn: 1, day: 5, dusk: 3, night: 0 } },
    { id: 'postling', w: { dawn: 4, day: 5, dusk: 3, night: 0 } },
    { id: 'flyerling', w: { dawn: 3, day: 3, dusk: 3, night: 2 } },
    { id: 'muralynx', w: { dawn: 0, day: 0.6, dusk: 1.2, night: 0 } },
  ],
  water: [
    { id: 'rainprint', w: { dawn: 4, day: 4, dusk: 4, night: 5 } },
    { id: 'fogloom', w: { dawn: 0, day: 0, dusk: 1, night: 3 } },
    { id: 'coinkoi', w: { dawn: 3, day: 3, dusk: 3, night: 3 } },
    { id: 'skimmerling', w: { dawn: 5, day: 4, dusk: 1, night: 0 } },
    { id: 'runnel-otter', w: { dawn: 2, day: 1, dusk: 4, night: 4 } },
    { id: 'bottlecrab', w: { dawn: 4, day: 4, dusk: 4, night: 3 } },
    { id: 'padtoad', w: { dawn: 3, day: 1, dusk: 5, night: 4 } },
    { id: 'wakeray', w: { dawn: 1, day: 1, dusk: 0, night: 0 } },
  ],
  green: [
    { id: 'rootscript', w: { dawn: 4, day: 5, dusk: 2, night: 1 } },
    { id: 'hedgewhistle', w: { dawn: 5, day: 3, dusk: 1, night: 0 } },
    { id: 'curbsprout', w: { dawn: 3, day: 4, dusk: 1, night: 1 } },
    { id: 'bloomwraith', w: { dawn: 0, day: 0, dusk: 1.2, night: 1 } },
    { id: 'mossquito', w: { dawn: 5, day: 1, dusk: 4, night: 1 } },
    { id: 'thimbleknight', w: { dawn: 3, day: 4, dusk: 1, night: 0 } },
    { id: 'sprinklershrew', w: { dawn: 5, day: 3, dusk: 0, night: 0 } },
    { id: 'pinecub', w: { dawn: 4, day: 5, dusk: 1, night: 0 } },
  ],
  transit: [
    { id: 'railknell', w: { dawn: 3, day: 3, dusk: 4, night: 3 } },
    { id: 'turnstile-hare', w: { dawn: 3, day: 4, dusk: 3, night: 1 } },
    { id: 'static-lark', w: { dawn: 2, day: 2, dusk: 2, night: 2 } },
    { id: 'semaphore-stag', w: { dawn: 1.2, day: 0.5, dusk: 0, night: 0 } },
    { id: 'ticketbat', w: { dawn: 0, day: 0, dusk: 3, night: 5 } },
    { id: 'shelterback', w: { dawn: 3, day: 3, dusk: 3, night: 2 } },
    { id: 'gapgecko', w: { dawn: 3, day: 5, dusk: 3, night: 0 } },
    { id: 'bollardsnail', w: { dawn: 4, day: 4, dusk: 4, night: 3 } },
    { id: 'escalapillar', w: { dawn: 0, day: 0, dusk: 0.8, night: 1.2 } },
  ],
};

/** Species that survey can call in when no habitat is mapped (keeps variety in neutral areas). */
export const NEUTRAL_SURVEY_EXTRA: { id: string; w: Record<Phase, number> }[] = [
  { id: 'parcelpine', w: { dawn: 2, day: 3, dusk: 2, night: 0 } },
  { id: 'plugpup', w: { dawn: 1, day: 3, dusk: 2, night: 0 } },
  { id: 'neonewt', w: { dawn: 0, day: 0, dusk: 2, night: 3 } },
  { id: 'mossquito', w: { dawn: 3, day: 1, dusk: 2, night: 1 } },
  { id: 'gapgecko', w: { dawn: 2, day: 3, dusk: 2, night: 0 } },
  { id: 'skimmerling', w: { dawn: 2, day: 2, dusk: 0, night: 0 } },
  { id: 'ticketbat', w: { dawn: 0, day: 0, dusk: 2, night: 3 } },
  { id: 'postling', w: { dawn: 3, day: 3, dusk: 2, night: 0 } },
  { id: 'flyerling', w: { dawn: 2, day: 2, dusk: 2, night: 2 } },
  { id: 'bottlecrab', w: { dawn: 1, day: 1, dusk: 1, night: 1 } },
  { id: 'pinecub', w: { dawn: 2, day: 2, dusk: 0, night: 0 } },
  { id: 'bollardsnail', w: { dawn: 2, day: 2, dusk: 2, night: 2 } },
];

/** Ultra Rares per habitat. Only roll in their habitat during their phases. */
export const ULTRA_BY_HABITAT: Record<Exclude<Habitat, 'neutral'>, string[]> = {
  urban: ['marquee-kirin', 'rooftop-griffin'], water: ['moonwell-whale'], green: ['hollowheart', 'stargazer-fawn'], transit: ['junction-phoenix'],
};
/** Legendaries: one per habitat, each with a real-world condition on top of habitat + time of day. */
export type LegendaryCondition = 'weekend-night' | 'full-moon' | 'weekend-dawn' | 'new-moon';
export const LEGENDARY_BY_HABITAT: Record<Exclude<Habitat, 'neutral'>, { id: string; when: LegendaryCondition }> = {
  urban: { id: 'neonarch', when: 'weekend-night' },
  water: { id: 'beaconback', when: 'full-moon' },
  green: { id: 'sylvastag', when: 'weekend-dawn' },
  transit: { id: 'meridian', when: 'new-moon' },
};
export const LEGENDARY_CHANCE = 0.006;
export const MYTHIC_CHANCE_TERRAIN = 0.025;
export const MYTHIC_CHANCE_SURVEY = 0.01;

export const RARITY: Record<number, { label: string; color: string }> = {
  1: { label: 'Common', color: '#8f8470' },
  2: { label: 'Uncommon', color: '#3f8a4f' },
  3: { label: 'Rare', color: '#2e6fd1' },
  4: { label: 'Chapter', color: '#8a5cc7' },
  5: { label: 'Ultra Rare', color: '#b0389b' },
  6: { label: 'Legendary', color: '#c8860a' },
};
export const EVOLVED_LABEL = { label: 'Evolved', color: '#d0542a' };

export const HABITAT_LABEL: Record<Habitat, string> = {
  urban: 'Urban', water: 'Water', green: 'Green', transit: 'Transit', neutral: 'Neutral',
};
