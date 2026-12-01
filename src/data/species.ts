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

export interface Species {
  id: string;
  name: string;
  habitat: Habitat;
  /** 1 Common · 2 Uncommon · 3 Rare · 4 Chapter boss · 5 Mythic (extremely rare) */
  tier: 1 | 2 | 3 | 4 | 5;
  /** Rare and Mythic Lingerlings slip away after this many turns. */
  escapeAfter?: number;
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
    companion: { id: 'walk-signal', name: 'Walk Signal', text: 'Interrupts a charging move. The Lingerling is left Spent and Exposed.', cooldown: 4 },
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
  ],
  water: [
    { id: 'rainprint', w: { dawn: 4, day: 4, dusk: 4, night: 5 } },
    { id: 'fogloom', w: { dawn: 0, day: 0, dusk: 1, night: 3 } },
    { id: 'coinkoi', w: { dawn: 3, day: 3, dusk: 3, night: 3 } },
    { id: 'skimmerling', w: { dawn: 5, day: 4, dusk: 1, night: 0 } },
    { id: 'runnel-otter', w: { dawn: 2, day: 1, dusk: 4, night: 4 } },
  ],
  green: [
    { id: 'rootscript', w: { dawn: 4, day: 5, dusk: 2, night: 1 } },
    { id: 'hedgewhistle', w: { dawn: 5, day: 3, dusk: 1, night: 0 } },
    { id: 'curbsprout', w: { dawn: 3, day: 4, dusk: 1, night: 1 } },
    { id: 'bloomwraith', w: { dawn: 0, day: 0, dusk: 1.2, night: 1 } },
    { id: 'mossquito', w: { dawn: 5, day: 1, dusk: 4, night: 1 } },
    { id: 'thimbleknight', w: { dawn: 3, day: 4, dusk: 1, night: 0 } },
    { id: 'sprinklershrew', w: { dawn: 5, day: 3, dusk: 0, night: 0 } },
  ],
  transit: [
    { id: 'railknell', w: { dawn: 3, day: 3, dusk: 4, night: 3 } },
    { id: 'turnstile-hare', w: { dawn: 3, day: 4, dusk: 3, night: 1 } },
    { id: 'static-lark', w: { dawn: 2, day: 2, dusk: 2, night: 2 } },
    { id: 'semaphore-stag', w: { dawn: 1.2, day: 0.5, dusk: 0, night: 0 } },
    { id: 'ticketbat', w: { dawn: 0, day: 0, dusk: 3, night: 5 } },
    { id: 'shelterback', w: { dawn: 3, day: 3, dusk: 3, night: 2 } },
    { id: 'gapgecko', w: { dawn: 3, day: 5, dusk: 3, night: 0 } },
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
];

/** One Mythic per habitat. Only rolls in its habitat during its phases. */
export const MYTHIC_BY_HABITAT: Record<Exclude<Habitat, 'neutral'>, string> = {
  urban: 'marquee-kirin', water: 'moonwell-whale', green: 'hollowheart', transit: 'junction-phoenix',
};
export const MYTHIC_CHANCE_TERRAIN = 0.025;
export const MYTHIC_CHANCE_SURVEY = 0.01;

export const RARITY: Record<number, { label: string; color: string }> = {
  1: { label: 'Common', color: '#8f8470' },
  2: { label: 'Uncommon', color: '#3f8a4f' },
  3: { label: 'Rare', color: '#2e6fd1' },
  4: { label: 'Chapter', color: '#8a5cc7' },
  5: { label: 'Mythic', color: '#c8860a' },
};

export const HABITAT_LABEL: Record<Habitat, string> = {
  urban: 'Urban', water: 'Water', green: 'Green', transit: 'Transit', neutral: 'Neutral',
};
