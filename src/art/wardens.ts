/**
 * Warden portraits: one template (animal head, cloak in the type colour, hat, and a staff topped with the
 * type's glyph orb) so all twelve read as a family. Flat colours only, so three3d.ts can build them in 3D.
 */
import { TYPES } from '../data/types';
import { WARDEN_BY_ID, type Warden, type WardenId } from '../data/wardens';
import { mode3d } from './mode3d';
import { GLYPH } from './npcs';

const K = '#2b2419';
const SW = `stroke="${K}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const eye = (x: number, y: number, r = 2.6) => `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="${K}"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.4}" fill="#fff"/></g>`;

function ears(w: Warden): string {
  const f = w.fur, i = '#f2a6b4';
  switch (w.animal) {
    case 'rabbit': return `<ellipse cx="40" cy="16" rx="6" ry="15" fill="${f}" ${SW} transform="rotate(-10 40 16)"/><ellipse cx="60" cy="16" rx="6" ry="15" fill="${f}" ${SW} transform="rotate(10 60 16)"/><ellipse cx="40" cy="17" rx="2.6" ry="10" fill="${i}" transform="rotate(-10 40 17)"/><ellipse cx="60" cy="17" rx="2.6" ry="10" fill="${i}" transform="rotate(10 60 17)"/>`;
    case 'owl': return `<path d="M31 32 L30 16 L42 27 Z M69 32 L70 16 L58 27 Z" fill="${f}" ${SW}/>`;
    case 'fox': return `<path d="M31 34 L29 12 L45 27 Z M69 34 L71 12 L55 27 Z" fill="${f}" ${SW}/><path d="M33 30 L32 18 L41 27 Z M67 30 L68 18 L59 27 Z" fill="#2b2419" opacity=".55"/>`;
    case 'cat': return `<path d="M32 32 L32 16 L44 27 Z M68 32 L68 16 L56 27 Z" fill="${f}" ${SW}/><path d="M35 29 L35 21 L41 27 Z M65 29 L65 21 L59 27 Z" fill="${i}"/>`;
    case 'bear': return `<circle cx="33" cy="29" r="7" fill="${f}" ${SW}/><circle cx="67" cy="29" r="7" fill="${f}" ${SW}/><circle cx="33" cy="29" r="3" fill="${w.fur2}"/><circle cx="67" cy="29" r="3" fill="${w.fur2}"/>`;
    case 'mouse': return `<circle cx="30" cy="27" r="11" fill="${f}" ${SW}/><circle cx="70" cy="27" r="11" fill="${f}" ${SW}/><circle cx="30" cy="27" r="6" fill="${i}"/><circle cx="70" cy="27" r="6" fill="${i}"/>`;
    case 'otter': return `<circle cx="33" cy="32" r="5" fill="${f}" ${SW}/><circle cx="67" cy="32" r="5" fill="${f}" ${SW}/>`;
    case 'mole': return '';
  }
}

function face(w: Warden): string {
  const m = w.fur2;
  switch (w.animal) {
    case 'owl': return `<ellipse cx="42" cy="44" rx="9" ry="8" fill="${m}"/><ellipse cx="58" cy="44" rx="9" ry="8" fill="${m}"/>${eye(42, 44, 3.2)}${eye(58, 44, 3.2)}<path d="M47 50 L50 57 L53 50 Z" fill="#f2b54a" ${SW}/>`;
    case 'mole': return `${eye(43, 42, 1.8)}${eye(57, 42, 1.8)}<ellipse cx="50" cy="51" rx="9" ry="6" fill="${m}" ${SW}/><ellipse cx="50" cy="49" rx="4" ry="3" fill="#f28aa0" ${SW}/>`;
    default: return `<ellipse cx="50" cy="52" rx="10" ry="7" fill="${m}"/>${eye(42, 43)}${eye(58, 43)}<ellipse cx="50" cy="49" rx="3.4" ry="2.4" fill="${K}"/><path d="M46 54 Q50 57 54 54" stroke="${K}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  }
}

function hat(w: Warden): string {
  const c = w.type ? TYPES[w.type].color : '#ffd23a';
  switch (w.hat) {
    case 'hardhat': return `<path d="M30 33 Q32 16 50 16 Q68 16 70 33 Z" fill="#ffd23a" ${SW}/><rect x="26" y="31" width="48" height="5" rx="2.5" fill="#ffd23a" ${SW}/><path d="M50 16 v15" stroke="${K}" stroke-width="1.6"/>`;
    case 'rainhat': return `<path d="M22 34 Q50 24 78 34 Q74 38 50 36 Q26 38 22 34 Z" fill="#ffd23a" ${SW}/><path d="M34 32 Q36 16 50 16 Q64 16 66 32 Z" fill="#ffd23a" ${SW}/>`;
    case 'beanie': return `<path d="M31 32 Q31 14 50 14 Q69 14 69 32 Z" fill="${w.id === 'frost' ? '#e8403a' : c}" ${SW}/><rect x="30" y="29" width="40" height="6" rx="3" fill="#fff" ${SW}/><circle cx="50" cy="12" r="5" fill="#fff" ${SW}/>`;
    case 'helmet': return `<path d="M30 34 Q30 14 50 14 Q70 14 70 34 Z" fill="#9aa1ab" ${SW}/><path d="M32 30 h36" stroke="${K}" stroke-width="2"/><circle cx="50" cy="22" r="3" fill="#ffd23a" ${SW}/>`;
    case 'crown': return `<path d="M34 28 L36 12 L43 21 L50 9 L57 21 L64 12 L66 28 Z" fill="#ffd23a" ${SW}/><circle cx="50" cy="20" r="2.4" fill="#e8403a"/><circle cx="40" cy="22" r="1.8" fill="#5aa7ff"/><circle cx="60" cy="22" r="1.8" fill="#5fc48a"/>`;
    case 'flower': return [[34, 28, '#ff8ac0'], [42, 23, '#ffd23a'], [50, 21, '#ff8ac0'], [58, 23, '#ffd23a'], [66, 28, '#ff8ac0']].map(([x, y, col]) => `<circle cx="${x}" cy="${y}" r="4.4" fill="${col}" ${SW}/><circle cx="${x}" cy="${y}" r="1.4" fill="#fff"/>`).join('');
    case 'goggles': return `<path d="M30 32 Q50 26 70 32" stroke="#6e4a2a" stroke-width="4" fill="none"/><circle cx="41" cy="30" r="6" fill="#bfe8ff" ${SW}/><circle cx="59" cy="30" r="6" fill="#bfe8ff" ${SW}/>`;
    case 'bandana': return `<path d="M30 31 Q50 20 70 31 L70 35 Q50 27 30 35 Z" fill="#e8403a" ${SW}/><path d="M70 32 l8 4 l-6 3" fill="#e8403a" ${SW}/>`;
    case 'hood': case 'none': return '';
  }
}

/** Inner SVG (100×100) for a Warden. */
export function wardenBody(id: WardenId): string {
  const w = WARDEN_BY_ID[id];
  const tc = w.type ? TYPES[w.type].color : '#ffd23a';
  const glyph = w.type ? GLYPH[w.type] : '<path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#fff"/>';
  const hood = w.hat === 'hood' ? `<path d="M24 50 Q22 14 50 12 Q78 14 76 50 Q66 34 50 33 Q34 34 24 50 Z" fill="${w.outfit}" ${SW}/>` : '';
  return `
    <path d="M80 40 L77 96" stroke="#7a5230" stroke-width="4" stroke-linecap="round"/>
    <circle cx="80" cy="33" r="9" fill="${tc}" ${SW}/><g transform="translate(73 26) scale(.7)">${glyph}</g>
    <path d="M26 97 Q24 64 50 60 Q76 64 74 97 Z" fill="${w.outfit}" ${SW}/>
    <path d="M42 62 L50 74 L58 62" fill="${w.fur2}" ${SW}/>
    ${w.id === 'grand' ? `<path d="M26 97 Q24 64 50 60" stroke="#ffd23a" stroke-width="3" fill="none"/><path d="M74 97 Q76 64 50 60" stroke="#ffd23a" stroke-width="3" fill="none"/>` : ''}
    <circle cx="50" cy="82" r="7.5" fill="${tc}" ${SW}/><g transform="translate(44.5 76.5) scale(.55)">${glyph}</g>
    <ellipse cx="73" cy="70" rx="5" ry="6" fill="${w.fur}" ${SW}/>
    <ellipse cx="28" cy="74" rx="5" ry="6" fill="${w.fur}" ${SW}/>
    ${hood}${ears(w)}
    <ellipse cx="50" cy="44" rx="21" ry="19" fill="${w.fur}" ${SW}/>
    ${face(w)}
    ${hat(w)}`;
}

export function wardenSource(id: WardenId): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${wardenBody(id)}</svg>`;
}

export function wardenSvg(id: WardenId, size = 72, live = false): string {
  const w = WARDEN_BY_ID[id];
  const tc = w.type ? TYPES[w.type].color : '#b48cff';
  const svg = `<svg class="npc warden w-${id}" viewBox="0 0 100 100" width="${size}" height="${size}" style="width:${size}px;height:${size}px" role="img" aria-label="${w.name}"><circle cx="50" cy="54" r="46" fill="${tc}" opacity=".22"/>${wardenBody(id)}</svg>`;
  return mode3d.on ? `<span class="c3d npc3d${live ? ' live' : ''}" data-c3d="npc:warden-${id}" data-motion="${w.tier >= 4 ? 'float' : 'sway'}">${svg}</span>` : svg;
}
