/** Field Station helpers (original characters) and elemental type glyphs. */
import { TYPES, type ElemType } from '../data/types';
import { mode3d } from './mode3d';
import { wardenSource } from './wardens';
import type { WardenId } from '../data/wardens';

const K = '#2b2419';
const SW = 'stroke="#2b2419" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const eyes = (x1: number, x2: number, y: number, r = 2.6) => [x1, x2].map((x) => `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="${K}"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.4}" fill="#fff"/></g>`).join('');

export type NpcId = 'wren' | 'mossby' | 'juno';

export const NPCS: Record<NpcId, { name: string; role: string; color: string; hello: string[] }> = {
  wren: { name: 'Professor Wren', role: 'Teacher · Lessons', color: '#ffb84d', hello: [
    'Good day, researcher! Ready for today’s lesson?',
    'A curious mind catches more than any jar. Shall we begin?',
    'Every type has a friend and a foe. Let’s learn which!',
  ] },
  mossby: { name: 'Dr. Mossby', role: 'Doctor · Clinic & Bond', color: '#5fc48a', hello: [
    'Welcome to the clinic! Who needs a checkup today?',
    'A happy Lingerling is a strong Lingerling. Bring them by often.',
    'Slow and steady, that’s how friendships grow.',
  ] },
  juno: { name: 'Ranger Juno', role: 'Ranger · Expeditions', color: '#5aa7ff', hello: [
    'Trails are open! Who’s coming exploring?',
    'Send a Lingerling that matches the place — they find the best stuff.',
    'Out there, the wild Lingerlings tell stories. Mine always come back with souvenirs!',
  ] },
};

const NPC_BODY: Record<NpcId, string> = {
    // a round little wren in a mortarboard and big round glasses
    wren: `
      <path d="M70 58 L94 44 L90 56 L96 60 L74 70 Z" fill="#9a6a3c" ${SW}/>
      <ellipse cx="50" cy="62" rx="30" ry="28" fill="#c98c52" ${SW}/>
      <ellipse cx="46" cy="72" rx="18" ry="16" fill="#fff1d9"/>
      <path d="M30 62 Q40 80 60 76" stroke="#9a6a3c" stroke-width="2" fill="none"/>
      <circle cx="40" cy="50" r="9" fill="#fff" ${SW}/><circle cx="60" cy="50" r="9" fill="#fff" ${SW}/><path d="M49 50 h2" stroke="${K}" stroke-width="2.4"/>
      ${eyes(40, 60, 50, 3)}
      <path d="M46 58 L50 66 L54 58 Z" fill="#f2b54a" ${SW}/>
      <path d="M26 30 L50 20 L74 30 L50 40 Z" fill="#3b3f6a" ${SW}/>
      <path d="M36 34 v10 Q50 50 64 44 v-10" fill="#3b3f6a" ${SW}/>
      <path d="M74 30 v14" stroke="#ffd23a" stroke-width="2.4"/><circle cx="74" cy="46" r="3" fill="#ffd23a" stroke="${K}" stroke-width="1.4"/>
      <path d="M40 90 v6 M56 90 v6" stroke="#e08a3a" stroke-width="3" stroke-linecap="round"/>
      <rect x="10" y="62" width="14" height="18" rx="2" fill="#e8403a" ${SW}/><path d="M13 66 h8 M13 70 h8" stroke="#fff" stroke-width="1.4"/>`,
    // a kind tortoise doctor with a mossy shell, head mirror and stethoscope
    mossby: `
      <path d="M14 70 Q14 34 50 32 Q86 34 86 70 Z" fill="#6aa84f" ${SW}/>
      <g fill="#4f8a3a" stroke="${K}" stroke-width="1.4"><path d="M30 64 l8 -12 l12 2 l4 12 Z"/><path d="M54 66 l4 -12 l12 -2 l8 12 Z"/><path d="M40 50 l10 -10 l10 10 Z"/></g>
      <g fill="#9ad66c">${[[24, 50, 4], [40, 40, 3], [64, 40, 4], [76, 52, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
      <path d="M10 70 h80 v6 Q50 84 10 76 Z" fill="#e8dcc0" ${SW}/>
      <circle cx="78" cy="58" r="16" fill="#b9d98a" ${SW}/>
      ${eyes(74, 84, 56, 2.4)}
      <path d="M74 64 Q79 68 84 64" stroke="${K}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <circle cx="80" cy="44" r="6" fill="#e9eef2" ${SW}/><circle cx="80" cy="44" r="2.2" fill="#fff"/><path d="M68 46 Q78 40 92 46" stroke="${K}" stroke-width="2" fill="none"/>
      <path d="M62 66 Q56 84 44 84 Q36 84 36 76" stroke="#3b3f4a" stroke-width="2.4" fill="none"/><circle cx="36" cy="74" r="4" fill="#9aa1ab" ${SW}/>
      <path d="M26 78 v12 M42 80 v12 M60 80 v12" stroke="#8fbf6a" stroke-width="7" stroke-linecap="round"/>
      <path d="M44 22 h12 M50 16 v12" stroke="#e8403a" stroke-width="4" stroke-linecap="round"/>`,
    // a cheerful badger ranger with a wide hat, scarf and backpack
    juno: `
      <rect x="62" y="48" width="22" height="30" rx="6" fill="#d9822b" ${SW}/><path d="M66 56 h14" stroke="${K}" stroke-width="1.6"/>
      <path d="M24 92 Q22 60 50 58 Q78 60 76 92 Z" fill="#6e8a4a" ${SW}/>
      <path d="M34 62 Q50 72 66 62 L64 70 Q50 78 36 70 Z" fill="#e8403a" ${SW}/>
      <ellipse cx="50" cy="44" rx="22" ry="20" fill="#e9e6e0" ${SW}/>
      <path d="M36 30 Q38 44 42 58 L48 56 Q44 42 44 28 Z M64 30 Q62 44 58 58 L52 56 Q56 42 56 28 Z" fill="#3b3631"/>
      ${eyes(41, 59, 44, 2.6)}
      <ellipse cx="50" cy="52" rx="4" ry="3" fill="${K}"/>
      <path d="M45 56 Q50 60 55 56" stroke="${K}" stroke-width="1.6" fill="none"/>
      <circle cx="30" cy="30" r="5" fill="#3b3631" ${SW}/><circle cx="70" cy="30" r="5" fill="#3b3631" ${SW}/>
      <path d="M14 30 Q50 18 86 30 Q74 34 50 32 Q26 34 14 30 Z" fill="#b9874a" ${SW}/>
      <path d="M32 28 Q34 10 50 10 Q66 10 68 28 Z" fill="#b9874a" ${SW}/>
      <path d="M33 24 Q50 20 67 24" stroke="#6e4a2a" stroke-width="3"/>
      <path d="M56 14 l6 -6 l2 8" fill="#5fc48a" stroke="${K}" stroke-width="1.4"/>`,
};

export function npcSvg(id: NpcId, size = 72, live = false): string {
  const svg = npcSvg2d(id, size);
  return mode3d.on ? `<span class="c3d npc3d${live ? ' live' : ''}" data-c3d="npc:${id}" data-motion="${id === 'wren' ? 'hop' : id === 'mossby' ? 'creep' : 'sway'}">${svg}</span>` : svg;
}

/** Vector source for the 3D builder. */
export function npcSource(id: NpcId | string): string {
  if (id.startsWith('warden-')) return wardenSource(id.slice(7) as WardenId);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${NPC_BODY[id as NpcId]}</svg>`;
}

function npcSvg2d(id: NpcId, size: number): string {
  const n = NPCS[id];
  return `<svg class="npc npc-${id}" viewBox="0 0 100 100" width="${size}" height="${size}" style="width:${size}px;height:${size}px" role="img" aria-label="${n.name}"><circle cx="50" cy="54" r="46" fill="${n.color}" opacity=".22"/>${NPC_BODY[id]}</svg>`;
}

/** Tiny glyph per type, drawn in a 20×20 box. */
export const GLYPH: Record<ElemType, string> = {
  gale: '<path d="M3 7h9a3 3 0 1 0-3-3M3 11h12a3 3 0 1 1-3 3M3 15h6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
  terra: '<path d="M2 16 L8 6 L11 11 L13 8 L18 16 Z" fill="#fff"/>',
  tide: '<path d="M10 2 C14 8 16 10 16 13 a6 6 0 0 1-12 0 C4 10 6 8 10 2 Z" fill="#fff"/>',
  spark: '<path d="M11 1 L4 11 h5 l-2 8 l8-11 h-5 Z" fill="#fff"/>',
  leaf: '<path d="M4 16 C4 6 10 3 17 3 C17 11 13 16 4 16 Z M4 16 L12 8" fill="#fff" stroke="#fff" stroke-width="1.2"/>',
  stone: '<path d="M3 14 L5 7 L11 4 L17 8 L16 15 L9 17 Z" fill="#fff"/>',
  steel: '<circle cx="10" cy="10" r="6.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="3 2"/><circle cx="10" cy="10" r="2.4" fill="#fff"/>',
  ember: '<path d="M10 1 C15 6 16 10 14.5 14 A5 5 0 0 1 5.5 14 C4 11 6 9 7.5 7 C8 10 9.5 10.5 10 9 C11 6 10 3 10 1 Z" fill="#fff"/>',
  frost: '<g stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M10 2v16M3 6l14 8M17 6L3 14"/></g>',
  glow: '<path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#fff"/>',
  shade: '<path d="M14 3 A8 8 0 1 0 17 14 A6 6 0 0 1 14 3 Z" fill="#fff"/>',
};

export function typeIcon(t: ElemType, size = 18): string {
  return `<svg class="tglyph" viewBox="0 0 20 20" width="${size}" height="${size}" style="width:${size}px;height:${size}px" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="${TYPES[t].color}"/><g transform="translate(2 2) scale(.8)">${GLYPH[t]}</g></svg>`;
}

/** A colored chip like "⚡ Spark". */
export function typeChip(t: ElemType, opts: { plain?: boolean; small?: boolean } = {}): string {
  const T = TYPES[t];
  return `<span class="tchip t-${t}${opts.small ? ' sm' : ''}" style="--tc:${T.color};--ts:${T.soft}">${typeIcon(t, opts.small ? 14 : 16)}${T.label}${opts.plain ? ` <small>${T.plain}</small>` : ''}</span>`;
}
