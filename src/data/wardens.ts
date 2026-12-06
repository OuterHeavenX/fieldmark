/**
 * Chapter 2 — "The Eleven Wardens". One original Warden per elemental type, plus the Grand Warden.
 * Wardens open in tiers as you earn badges; each fights with a small team of Lingerlings.
 */
import type { ElemType } from './types';

export type WardenId = ElemType | 'grand';
export type Animal = 'rabbit' | 'owl' | 'mole' | 'otter' | 'fox' | 'bear' | 'cat' | 'mouse';
export type Hat = 'none' | 'hardhat' | 'rainhat' | 'beanie' | 'helmet' | 'hood' | 'crown' | 'flower' | 'goggles' | 'bandana';

export interface Warden {
  id: WardenId;
  /** null for the Grand Warden, who uses a mixed team */
  type: ElemType | null;
  name: string;
  title: string;
  /** 1–4 type tiers, 5 = finale */
  tier: 1 | 2 | 3 | 4 | 5;
  /** badges needed before this Warden accepts a challenge */
  gate: number;
  /** strength of the Warden's Lingerlings (compare with your researcher level) */
  level: number;
  team: string[];
  animal: Animal;
  fur: string;
  fur2: string;
  hat: Hat;
  outfit: string;
  hello: string;
  win: string;
  lose: string;
}

export const WARDENS: Warden[] = [
  { id: 'leaf', type: 'leaf', name: 'Warden Fern', title: 'Keeper of the Green', tier: 1, gate: 0, level: 2, team: ['curbsprout', 'mossquito'], animal: 'rabbit', fur: '#d9b48a', fur2: '#fff1dc', hat: 'flower', outfit: '#4fb04a',
    hello: 'Every crack in the pavement is a garden waiting. Let’s see how yours grows!', win: 'You bloomed beautifully. Take the Sprout Badge!', lose: 'Roots take time. Try a type that dries up my garden — Ember, Gale or Frost.' },
  { id: 'gale', type: 'gale', name: 'Warden Zephyr', title: 'Rider of the Breeze', tier: 1, gate: 0, level: 2, team: ['kitewisp', 'hedgewhistle'], animal: 'owl', fur: '#9a8a76', fur2: '#efe4d2', hat: 'goggles', outfit: '#5fb7e8',
    hello: 'Hold onto your hat — we fly fast up here!', win: 'You caught the wind! The Feather Badge is yours.', lose: 'Blown away! Spark, Stone and Frost Lingerlings stand firm against the wind.' },
  { id: 'terra', type: 'terra', name: 'Warden Clod', title: 'Digger of Deep Tunnels', tier: 1, gate: 0, level: 2, team: ['burrowbun', 'potholer'], animal: 'mole', fur: '#6e5848', fur2: '#c9a88e', hat: 'hardhat', outfit: '#b9814a',
    hello: 'Dig deep, stand steady. Show me what’s under your feet!', win: 'Solid ground! Here’s the Shovel Badge.', lose: 'Buried! Tide, Leaf, Gale and Frost all wash or blow away my tunnels.' },
  { id: 'tide', type: 'tide', name: 'Warden Marina', title: 'Captain of the Canals', tier: 2, gate: 2, level: 4, team: ['skimmerling', 'coinkoi', 'runnel-otter'], animal: 'otter', fur: '#8a6a4a', fur2: '#e9d6bd', hat: 'rainhat', outfit: '#3a7ee0',
    hello: 'Ahoy! My crew rides every puddle in the city. Ready to make a splash?', win: 'What a wave! You’ve earned the Ripple Badge.', lose: 'Washed out! Spark and Leaf Lingerlings soak up water.' },
  { id: 'spark', type: 'spark', name: 'Warden Volta', title: 'Spark of the Night Market', tier: 2, gate: 2, level: 4, team: ['sparkfly', 'volterret', 'static-lark'], animal: 'fox', fur: '#f2b812', fur2: '#fff6d6', hat: 'beanie', outfit: '#3b3f6a',
    hello: 'Bzzt! My team runs on pure energy. Can you keep up?', win: 'Shocking! The Bolt Badge is all yours.', lose: 'Zapped! Terra Lingerlings ground electricity — they barely feel it.' },
  { id: 'stone', type: 'stone', name: 'Warden Basalt', title: 'Guardian of Old Walls', tier: 2, gate: 2, level: 4, team: ['cobblecub', 'pebblepup', 'shelterback'], animal: 'bear', fur: '#7a6a5e', fur2: '#cfc2b4', hat: 'none', outfit: '#8d8a83',
    hello: 'Slow and steady. My walls have stood for a hundred years.', win: 'You moved a mountain. Take the Cobble Badge.', lose: 'Rock solid! Tide, Leaf and Steel break stone down.' },
  { id: 'steel', type: 'steel', name: 'Warden Rivet', title: 'Engineer of the Bridges', tier: 3, gate: 4, level: 7, team: ['rivetbug', 'lampcrane', 'girderling'], animal: 'cat', fur: '#9aa1ab', fur2: '#e8eef3', hat: 'helmet', outfit: '#7c93a8',
    hello: 'Every bolt tightened, every gear oiled. Let’s test your build!', win: 'Precision work! You’ve earned the Gear Badge.', lose: 'Clang! Ember, Spark and Terra melt, short or rust my metal.' },
  { id: 'ember', type: 'ember', name: 'Warden Cinder', title: 'Keeper of the Kilns', tier: 3, gate: 4, level: 7, team: ['candlewick', 'grillbit', 'kilnfox'], animal: 'fox', fur: '#e8603a', fur2: '#fff1dc', hat: 'bandana', outfit: '#ee5a2c',
    hello: 'Things are heating up! Show me your fire.', win: 'You’re on fire! The Flame Badge is yours.', lose: 'Too hot! Tide, Terra and Stone put out flames.' },
  { id: 'frost', type: 'frost', name: 'Warden Flurry', title: 'Painter of Frosty Windows', tier: 3, gate: 4, level: 7, team: ['snowcone', 'rimefern', 'fogloom'], animal: 'bear', fur: '#f4f7fa', fur2: '#ffffff', hat: 'beanie', outfit: '#6fd0de',
    hello: 'Brrr! Bundle up — my team never melts.', win: 'Cool moves! Here’s the Snowflake Badge.', lose: 'Frozen! Ember, Stone and Steel shrug off the cold.' },
  { id: 'glow', type: 'glow', name: 'Warden Lumen', title: 'Lamplighter of the Old Streets', tier: 4, gate: 7, level: 9, team: ['lumishroom', 'prismpup', 'muralynx'], animal: 'mouse', fur: '#c8b4a0', fur2: '#fff4e6', hat: 'none', outfit: '#e98ee0',
    hello: 'Every lamp in this city knows my name. Shall we shine?', win: 'Dazzling! The Lantern Badge is yours.', lose: 'Too bright! Only Shade Lingerlings can dim my lights.' },
  { id: 'shade', type: 'shade', name: 'Warden Umbra', title: 'Watcher After Midnight', tier: 4, gate: 7, level: 9, team: ['bootling', 'bloomwraith', 'windowwake'], animal: 'cat', fur: '#3b3446', fur2: '#6b5aa6', hat: 'hood', outfit: '#6b5aa6',
    hello: '…You found me. Most people walk right past the shadows.', win: 'You saw through the dark. Take the Moon Badge.', lose: 'Lost in the dark! Glow Lingerlings light the way.' },
  { id: 'grand', type: null, name: 'Grand Warden Halcyon', title: 'Head of the Warden Council', tier: 5, gate: 11, level: 12, team: ['rooftop-griffin', 'moonwell-whale', 'junction-phoenix'], animal: 'owl', fur: '#7a5a9a', fur2: '#f2e6ff', hat: 'crown', outfit: '#4a3a7a',
    hello: 'Eleven badges. The Council has watched you grow. Now face all three winds of the city!', win: 'The city has a new Grand Researcher. Chapter 2 is complete!', lose: 'A worthy try. Bring a mixed team — my three Lingerlings are Gale, Tide and Ember.' },
];

export const WARDEN_BY_ID = Object.fromEntries(WARDENS.map((w) => [w.id, w])) as Record<WardenId, Warden>;
export const WARDEN_IDS = WARDENS.map((w) => w.id);
export const TYPE_WARDENS = WARDENS.filter((w) => w.type);

/** Move names per type, used by both sides in duels. */
export const MOVES: Record<ElemType, { strike: string; sig: string }> = {
  gale: { strike: 'Gust', sig: 'Cyclone Dive' },
  terra: { strike: 'Mud Slap', sig: 'Earthquake Stomp' },
  tide: { strike: 'Splash', sig: 'Tidal Wave' },
  spark: { strike: 'Zap', sig: 'Thunder Jolt' },
  leaf: { strike: 'Leaf Flick', sig: 'Petal Storm' },
  stone: { strike: 'Pebble Toss', sig: 'Boulder Roll' },
  steel: { strike: 'Clank', sig: 'Iron Bash' },
  ember: { strike: 'Ember Puff', sig: 'Fire Burst' },
  frost: { strike: 'Frost Breath', sig: 'Blizzard' },
  glow: { strike: 'Flash', sig: 'Radiant Beam' },
  shade: { strike: 'Shadow Poke', sig: 'Night Veil' },
};

export const BADGE_NAME: Record<WardenId, string> = {
  leaf: 'Sprout Badge', gale: 'Feather Badge', terra: 'Shovel Badge', tide: 'Ripple Badge', spark: 'Bolt Badge', stone: 'Cobble Badge',
  steel: 'Gear Badge', ember: 'Flame Badge', frost: 'Snowflake Badge', glow: 'Lantern Badge', shade: 'Moon Badge', grand: 'Council Crest',
};
