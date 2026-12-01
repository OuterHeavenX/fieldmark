/** Battle-stage scenery per habitat, tinted by the player's local time of day. Original SVG. */
import type { Habitat } from '../data/species';
import type { Phase } from '../shared/basePool';

const SKY: Record<Phase, [string, string]> = {
  dawn: ['#f4b48f', '#fbe7cc'],
  day: ['#9fd3ea', '#eef7ee'],
  dusk: ['#d9765a', '#f4c58a'],
  night: ['#161d36', '#3a4170'],
};
let seq = 0;

export function backdropSvg(habitat: Habitat, phase: Phase): string {
  const u = 'bd' + (++seq).toString(36);
  const [s0, s1] = SKY[phase];
  const dark = phase === 'night';
  const lit = phase === 'night' || phase === 'dusk';
  const ink = dark ? '#0d1120' : '#2b2419';
  const sky = `<defs><linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s0}"/><stop offset="1" stop-color="${s1}"/></linearGradient>
    <radialGradient id="${u}g" cx=".5" cy="1" r=".7"><stop offset="0" stop-color="#fff" stop-opacity="${dark ? 0.12 : 0.35}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <rect width="400" height="160" fill="url(#${u}s)"/>`;
  const celestial = dark
    ? `<circle cx="330" cy="30" r="13" fill="#f6f1d6"/><circle cx="336" cy="26" r="12" fill="${s0}"/>${Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 97) % 400}" cy="${(i * 53) % 70 + 6}" r="${i % 3 ? 0.9 : 1.5}" fill="#fff" opacity="${0.4 + (i % 4) * 0.15}"/>`).join('')}`
    : phase === 'day' ? `<circle cx="340" cy="32" r="16" fill="#fff6c9" opacity=".9"/><g fill="#fff" opacity=".8"><ellipse cx="80" cy="30" rx="28" ry="8"/><ellipse cx="100" cy="24" rx="18" ry="8"/><ellipse cx="250" cy="44" rx="22" ry="6"/></g>`
    : `<circle cx="${phase === 'dawn' ? 70 : 330}" cy="70" r="20" fill="#ffe2a8" opacity=".85"/>`;
  let scene = '';
  switch (habitat) {
    case 'urban': {
      const blds = [[0, 60, 46], [44, 40, 38], [80, 74, 30], [108, 52, 44], [150, 30, 30], [178, 66, 52], [228, 44, 34], [260, 78, 40], [298, 50, 30], [326, 36, 42], [366, 64, 34]];
      scene = `<g fill="${dark ? '#262c48' : phase === 'dusk' ? '#7a4f52' : '#b9ad96'}">${blds.map(([x, top, w]) => `<rect x="${x}" y="${top}" width="${w}" height="${130 - top}"/>`).join('')}</g>
        ${lit ? `<g fill="#ffd77a">${blds.flatMap(([x, top, w], i) => Array.from({ length: 6 }, (_, j) => ((i * 7 + j * 3) % 5 < 2 ? `<rect x="${x + 5 + (j % 2) * (w / 2 - 2)}" y="${top + 8 + Math.floor(j / 2) * 14}" width="6" height="7" opacity=".9"/>` : ''))).join('')}</g>` : ''}
        <rect y="122" width="400" height="38" fill="${dark ? '#3a3f55' : '#cfc3a8'}"/><path d="M0 124 H400" stroke="${ink}" stroke-width="2"/>
        <g stroke="${dark ? '#f2f2f2' : '#fff'}" stroke-width="5" opacity=".55">${Array.from({ length: 8 }, (_, i) => `<path d="M${30 + i * 48} 142 h24"/>`).join('')}</g>
        <path d="M352 124 V58 q0 -8 -10 -8 h-10" stroke="${ink}" stroke-width="3" fill="none"/>${lit ? `<circle cx="330" cy="54" r="16" fill="#ffd77a" opacity=".35"/>` : ''}<rect x="324" y="50" width="12" height="6" rx="2" fill="${lit ? '#ffd77a' : '#e6dcc4'}" stroke="${ink}" stroke-width="1.5"/>`;
      break;
    }
    case 'water':
      scene = `<path d="M0 96 Q60 82 120 92 T240 90 T400 88 V160 H0 Z" fill="${dark ? '#26304d' : '#8fb59a'}"/>
        <rect y="104" width="400" height="56" fill="${dark ? '#1e3a55' : '#6fb2c6'}"/>
        <g stroke="#fff" stroke-width="2" fill="none" opacity="${dark ? 0.3 : 0.6}">${Array.from({ length: 9 }, (_, i) => `<path d="M${(i * 53) % 380} ${112 + (i % 4) * 11} q10 -4 20 0 t20 0"/>`).join('')}</g>
        ${dark ? `<ellipse cx="330" cy="118" rx="8" ry="2" fill="#f6f1d6" opacity=".7"/><ellipse cx="330" cy="128" rx="5" ry="1.6" fill="#f6f1d6" opacity=".5"/>` : ''}
        <g stroke="${ink}" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M24 108 V70 M32 108 V78 M40 108 V66 M362 108 V74 M372 108 V64"/></g>
        <g fill="${dark ? '#5a4a3a' : '#8a6a40'}"><ellipse cx="40" cy="64" rx="3" ry="8"/><ellipse cx="372" cy="62" rx="3" ry="8"/></g>`;
      break;
    case 'green':
      scene = `<path d="M0 100 Q80 70 170 92 T400 84 V160 H0 Z" fill="${dark ? '#24402e' : '#9cc47a'}"/>
        <path d="M0 116 Q120 98 220 112 T400 106 V160 H0 Z" fill="${dark ? '#1d3626' : '#7fb15e'}"/>
        <g>${[[50, 96, 26], [330, 90, 32], [380, 98, 20]].map(([x, y, r]) => `<rect x="${x - 3}" y="${y}" width="6" height="22" fill="${dark ? '#2b2017' : '#6b4c2e'}"/><circle cx="${x}" cy="${y - r * 0.4}" r="${r}" fill="${dark ? '#2c5136' : '#5c9a4a'}" stroke="${ink}" stroke-width="2"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.75}" r="${r * 0.35}" fill="#fff" opacity="${dark ? 0.05 : 0.15}"/>`).join('')}</g>
        <g stroke="${dark ? '#3f6b48' : '#4f8a3e'}" stroke-width="2" stroke-linecap="round">${Array.from({ length: 30 }, (_, i) => `<path d="M${i * 13 + 4} 150 l${(i % 3) - 1} -${8 + (i % 4) * 3}"/>`).join('')}</g>
        ${!dark ? `<g fill="#fff6a0">${[[120, 128], [190, 140], [260, 132], [300, 146]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4"/>`).join('')}</g>` : `<g fill="#d8ff8a">${[[120, 96], [210, 80], [280, 104]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/><circle cx="${x}" cy="${y}" r="6" opacity=".25"/>`).join('')}</g>`}`;
      break;
    case 'transit':
      scene = `<rect y="104" width="400" height="56" fill="${dark ? '#2d2f3d' : '#a39d90'}"/>
        <rect y="100" width="400" height="8" fill="#f2d24a"/><g fill="${ink}" opacity=".45">${Array.from({ length: 20 }, (_, i) => `<rect x="${i * 20 + 4}" y="102" width="10" height="4" rx="1"/>`).join('')}</g>
        <g stroke="${ink}" stroke-width="3"><path d="M0 134 H400 M0 150 H400"/></g>
        <g fill="${dark ? '#4a4038' : '#7a6a58'}">${Array.from({ length: 14 }, (_, i) => `<rect x="${i * 30}" y="130" width="14" height="24" opacity=".6"/>`).join('')}</g>
        <g stroke="${ink}" stroke-width="3" fill="none"><path d="M40 100 V24 H360 V100"/><path d="M0 34 Q100 40 200 34 T400 34" stroke-width="1.5"/></g>
        <rect x="150" y="36" width="100" height="18" rx="3" fill="${dark ? '#0f1220' : '#2b2419'}"/><text x="200" y="49" font-size="10" font-family="ui-monospace,monospace" fill="#ffb347" text-anchor="middle">${dark ? 'LAST TRAIN 00:12' : 'NEXT 2 MIN'}</text>`;
      break;
    default:
      scene = `<rect y="110" width="400" height="50" fill="${dark ? '#3a3a46' : '#d9ccae'}"/><path d="M0 112 H400" stroke="${ink}" stroke-width="2"/>`;
  }
  return `<svg class="backdrop" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${sky}${celestial}${scene}<rect width="400" height="160" fill="url(#${u}g)"/></svg>`;
}
