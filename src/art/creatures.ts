/**
 * Original illustrated Lingerlings as inline SVG (100×100 viewBox).
 * Shared shading kit: gradient bodies, soft ground shadow, highlights, eyes with catchlights.
 * Silhouette mode draws ink only (Field Guide "Unknown" state).
 * Every SVG gets unique gradient ids, so many portraits can share a page.
 */
import { SPECIES_BY_ID } from '../data/species';

import { INK, shade, eye, shine, blush, glow, S, type P, type Draw } from './kit';
import { WAVE3 } from './wave3';
import { WAVE4, WAVE4_MOTIONS } from './wave4';
import { mode3d } from './mode3d';
let uidSeq = 0;

const ART: Record<string, Draw> = {
  // ------------------------------------------------------------------ wave 1
  'porchlight-moth': (p) => `
    <path d="M50 46 L10 16 Q8 40 20 60 Z" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    <path d="M50 46 L90 16 Q92 40 80 60 Z" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M18 26 L44 44 M82 26 L56 44 M16 40 L42 48 M84 40 L58 48" stroke="${shade(p.A, -0.25)}" stroke-width="1.2" opacity=".6"/>`}
    <path d="M50 50 L22 62 L34 84 Z M50 50 L78 62 L66 84 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<circle cx="50" cy="52" r="16" fill="#ffd36b" opacity=".28"/>`}
    <ellipse cx="50" cy="57" rx="8" ry="21" fill="${p.sil ? p.k : '#5a4630'}" stroke="${p.k}" ${S}/>
    <circle cx="50" cy="52" r="5" fill="${p.sil ? p.k : '#ffe08a'}"/>${p.sil ? '' : '<circle cx="50" cy="52" r="2.2" fill="#fff"/>'}
    ${eye(p, 46, 40, 2.2)}${eye(p, 54, 40, 2.2)}
    <path d="M47 36 Q40 22 32 20 M53 36 Q60 22 68 20" stroke="${p.k}" stroke-width="2" fill="none"/>
    <circle cx="32" cy="20" r="2.4" fill="${p.k}"/><circle cx="68" cy="20" r="2.4" fill="${p.k}"/>`,
  'crosswalk-choir': (p) => `
    <rect x="46" y="58" width="8" height="36" rx="2" fill="${p.sil ? p.k : '#4b4f52'}" stroke="${p.k}" stroke-width="2"/>
    ${[[16, 24], [39, 10], [62, 24], [28, 44], [52, 46]].map(([x, y], i) => `
      <rect x="${x}" y="${y}" width="24" height="22" rx="5" fill="${p.sil ? p.k : '#2f3a36'}" stroke="${p.k}" ${S}/>
      ${p.sil ? '' : `<rect x="${x + 3}" y="${y + 3}" width="18" height="16" rx="3" fill="${i % 2 ? p.a : '#1d2522'}"/>
      <g stroke="${i % 2 ? '#fff' : p.A}" stroke-width="1.8" fill="none"><circle cx="${x + 12}" cy="${y + 7}" r="1.8" fill="${i % 2 ? '#fff' : p.A}"/><path d="M${x + 12} ${y + 9} l-3 7 m3 -7 l3 7 m-3 -5 l-4 2 m4 -2 l4 2"/></g>`}`).join('')}
    ${eye(p, 36, 56, 2)}${eye(p, 44, 56, 2)}`,
  rainprint: (p) => `
    ${p.sil ? '' : `<defs><linearGradient id="slick-${p.u}" x1="0" x2="1"><stop offset="0" stop-color="#6a7fd6"/><stop offset=".35" stop-color="#58c4b3"/><stop offset=".65" stop-color="#e3a6e6"/><stop offset="1" stop-color="#f4d36d"/></linearGradient></defs>`}
    <ellipse cx="50" cy="80" rx="42" ry="12" fill="${p.sil ? p.k : `url(#slick-${p.u})`}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : '<ellipse cx="38" cy="77" rx="14" ry="3" fill="#fff" opacity=".35"/>'}
    <path d="M28 78 Q24 50 44 42 Q58 36 60 22 Q62 10 75 13 Q86 17 79 26 Q70 31 70 39 Q68 58 54 74" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M38 64 Q48 54 60 58 M36 54 Q46 46 56 48" stroke="${p.B}" stroke-width="2.2" fill="none" opacity=".9"/>`}
    <path d="M66 14 l-5 -7 l7 3 l2 -8 l3 9" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="1.8"/>
    ${eye(p, 73, 19, 2.6)}${shine(p, 46, 50, 5, 9)}`,
  railknell: (p) => `
    <path d="M32 8 L32 46 Q32 62 50 62 Q68 62 68 46 L68 8 L58 8 L58 46 Q58 53 50 53 Q42 53 42 46 L42 8 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${shine(p, 36, 24, 2.5, 12, 0)}${shine(p, 62, 24, 2.5, 12, 0)}
    <rect x="45" y="60" width="10" height="12" rx="2" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M48 72 L28 95 M50 72 L41 97 M50 72 L59 97 M52 72 L72 95" stroke="${p.k}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${p.sil ? '' : `<path d="M26 10 q-7 7 0 14 M74 10 q7 7 0 14 M19 6 q-11 11 0 22 M81 6 q11 11 0 22" stroke="${p.B}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`}
    ${eye(p, 46, 44, 2.2)}${eye(p, 54, 44, 2.2)}`,
  rootscript: (p) => `
    <path d="M22 14 Q50 3 78 14 Q87 50 78 86 Q50 97 22 86 Q13 50 22 14 Z" fill="${p.sil ? p.k : `url(#bark-${p.u})`}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<defs><radialGradient id="bark-${p.u}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#b48a5c"/><stop offset="1" stop-color="#6e5133"/></radialGradient></defs>
      <g fill="none" stroke="${p.B}" stroke-width="1.8" opacity=".9"><ellipse cx="50" cy="52" rx="24" ry="30"/><ellipse cx="50" cy="52" rx="16" ry="21"/><ellipse cx="50" cy="52" rx="8" ry="11"/></g>
      <path d="M30 30 q6 -4 10 2 t10 0 M56 74 q6 4 12 -2" stroke="${p.A}" stroke-width="2.2" fill="none"/>
      <path d="M70 18 q8 -8 14 -4 q-4 8 -14 4" fill="${p.A}" stroke="${p.k}" stroke-width="1.5"/>`}
    ${eye(p, 42, 46, 2.8)}${eye(p, 58, 46, 2.8)}
    <path d="M30 86 l-8 10 M50 92 l0 6 M70 86 l8 10" stroke="${p.k}" stroke-width="2.6" stroke-linecap="round"/>`,
  windowwake: (p) => `
    <rect x="12" y="8" width="76" height="84" rx="3" fill="${p.sil ? p.k : `url(#night-${p.u})`}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<defs><linearGradient id="night-${p.u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34466a"/><stop offset="1" stop-color="#1b2438"/></linearGradient></defs>
      <path d="M50 8 V92 M12 50 H88" stroke="#4c5d7a" stroke-width="2.4"/><path d="M18 14 L42 38 M24 14 L44 34" stroke="#fff" stroke-width="2.5" opacity=".18"/>`}
    <path d="M28 72 Q24 52 36 44 L30 24 L44 36 L56 36 L70 24 L64 44 Q78 52 72 72 Q60 80 50 76 Q40 80 28 72 Z" fill="${p.sil ? 'none' : 'rgba(200,225,255,.08)'}" stroke="${p.sil ? '#5c4e3a' : p.B}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M70 70 Q92 70 84 48" fill="none" stroke="${p.sil ? '#5c4e3a' : p.B}" stroke-width="3" stroke-linecap="round"/>
    ${p.sil ? '' : `<circle cx="43" cy="55" r="2.4" fill="${p.B}"/><circle cx="57" cy="55" r="2.4" fill="${p.B}"/><path d="M48 63 l2 2 l2 -2" stroke="${p.B}" stroke-width="1.6" fill="none"/>`}`,
  curbsprout: (p) => `
    <path d="M4 94 L40 92 L46 86 L54 92 L96 94" stroke="${p.k}" stroke-width="2.6" fill="none"/>
    <path d="M50 88 Q48 70 50 58" stroke="${p.sil ? p.k : '#5d8a3a'}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    ${p.sil ? '' : `<path d="M50 78 q-14 -2 -16 -12 q12 0 16 8 M50 74 q12 -4 16 -14 q-12 2 -16 10" fill="#7aa64a" stroke="${p.k}" stroke-width="1.5"/>`}
    <g fill="${p.a}" stroke="${p.k}" stroke-width="2">${Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; const x = 50 + Math.cos(t) * 31, y = 36 + Math.sin(t) * 29; const x1 = 50 + Math.cos(t - 0.22) * 22, y1 = 36 + Math.sin(t - 0.22) * 20, x2 = 50 + Math.cos(t + 0.22) * 22, y2 = 36 + Math.sin(t + 0.22) * 20; return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z"/>`; }).join('')}</g>
    <circle cx="50" cy="36" r="22" fill="${p.a}" stroke="${p.k}" ${S}/>
    <circle cx="50" cy="38" r="14" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="2"/>
    ${eye(p, 45, 35, 2.4)}${eye(p, 55, 35, 2.4)}${blush(p, 41, 41)}${blush(p, 59, 41)}
    ${p.sil ? '' : `<path d="M46 43 q4 4 8 0" stroke="${p.k}" stroke-width="2" fill="none"/>`}`,
  'turnstile-hare': (p) => `
    <ellipse cx="55" cy="68" rx="28" ry="20" fill="${p.a}" stroke="${p.k}" ${S}/>
    <circle cx="32" cy="53" r="15" fill="${p.a}" stroke="${p.k}" ${S}/>
    <g stroke="${p.sil ? p.k : '#9aa3ab'}" stroke-width="7" stroke-linecap="round"><path d="M30 40 L21 9"/><path d="M34 40 L45 9"/><path d="M32 40 L32 5" opacity="${p.sil ? 1 : 0.75}"/></g>
    ${p.sil ? '' : '<g stroke="#d9dee2" stroke-width="2" stroke-linecap="round"><path d="M28 34 L22 13"/><path d="M36 34 L43 13"/></g>'}
    <circle cx="32" cy="40" r="5.5" fill="${p.sil ? p.k : '#9aa3ab'}" stroke="${p.k}" stroke-width="2"/>
    <path d="M40 85 l-4 10 M67 85 l6 10" stroke="${p.k}" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="85" cy="62" r="7" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="2"/>
    ${eye(p, 27, 51, 2.8)}${blush(p, 24, 58)}${shine(p, 52, 60, 9, 4, -10)}
    ${p.sil ? '' : `<path d="M48 70 h22 M48 76 h22" stroke="${p.B}" stroke-width="2.2" stroke-linecap="round"/>`}`,
  fogloom: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="88" rx="46" ry="8" fill="#dfeff2" opacity=".85"/><ellipse cx="26" cy="82" rx="22" ry="6" fill="#eef8fa" opacity=".85"/><ellipse cx="76" cy="84" rx="18" ry="5" fill="#eef8fa" opacity=".7"/>`}
    <path d="M46 86 L44 60 M54 86 L56 60" stroke="${p.k}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M28 56 Q36 34 54 37 Q73 40 71 60 Q60 67 43 65 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M58 40 Q56 22 66 15 Q75 12 75 20" fill="none" stroke="${p.k}" stroke-width="10" stroke-linecap="round"/>
    <path d="M58 40 Q56 22 66 15 Q75 12 75 20" fill="none" stroke="${p.sil ? p.k : p.A}" stroke-width="6" stroke-linecap="round"/>
    <path d="M74 17 L95 24 L74 22 Z" fill="${p.sil ? p.k : '#d9b45a'}" stroke="${p.k}" stroke-width="2"/>
    ${p.sil ? '' : `<circle cx="93" cy="29" r="4" fill="#ffe08a"/><circle cx="93" cy="29" r="9" fill="#ffe08a" opacity=".35"/><path d="M34 54 Q48 45 63 51" stroke="${p.B}" stroke-width="2.2" fill="none"/>`}
    ${eye(p, 70, 18, 2)}`,
  hedgewhistle: (p) => `
    <path d="M24 60 Q22 33 46 29 Q71 27 77 50 Q79 73 52 77 Q29 79 24 60 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : Array.from({ length: 8 }, (_, i) => `<path d="M${30 + i * 6} ${44 + (i % 2) * 11} q6 -8 10 0 q-4 6 -10 0" fill="${shade(p.A, 0.25)}" stroke="${p.k}" stroke-width="1"/>`).join('')}
    <path d="M75 46 L92 42 L77 53 Z" fill="${p.sil ? p.k : '#e0b44a'}" stroke="${p.k}" stroke-width="2"/>
    <path d="M24 58 L5 49 L9 67 Z" fill="${p.sil ? p.k : shade(p.A, -0.3)}" stroke="${p.k}" stroke-width="2"/>
    <path d="M46 77 l-4 15 M58 77 l4 15" stroke="${p.k}" stroke-width="2.6" stroke-linecap="round"/>
    ${eye(p, 66, 42, 3)}${blush(p, 64, 49)}
    ${p.sil ? '' : `<path d="M88 30 q4 -4 8 0 M86 22 q6 -6 12 0" stroke="${p.k}" stroke-width="1.6" fill="none"/>`}`,
  'static-lark': (p) => `
    <path d="M0 30 Q50 44 100 28" stroke="${p.k}" stroke-width="2" fill="none"/>
    <path d="M24 58 L35 39 L44 52 L54 33 L62 50 L77 39 L71 63 Q56 76 37 71 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M70 45 L89 39 L77 55" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M25 60 L6 67 L13 55" fill="none" stroke="${p.k}" stroke-width="2.6"/>
    <path d="M44 71 L42 85 M56 71 L58 85" stroke="${p.k}" stroke-width="2.6" stroke-linecap="round"/>
    ${p.sil ? '' : `<path d="M29 63 l6 -4 l4 4 l6 -6 l4 4 l8 -6" stroke="${p.B}" stroke-width="2" fill="none"/><path d="M91 52 l5 -3 l-3 5 l5 -1" stroke="#f3d34a" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M14 40 l4 -4 l-1 4 l4 -3" stroke="#f3d34a" stroke-width="2" fill="none"/>`}
    ${eye(p, 76, 46, 2.4)}`,
  'midnight-terminus': (p) => `<g transform="translate(9 8) scale(0.82)">
    <path d="M6 82 Q20 50 40 60 Q60 70 70 44 Q78 22 94 20" stroke="${p.k}" stroke-width="24" fill="none" stroke-linecap="round"/>
    <path d="M6 82 Q20 50 40 60 Q60 70 70 44 Q78 22 94 20" stroke="${p.sil ? p.k : p.A}" stroke-width="17" fill="none" stroke-linecap="round"/>
    ${p.sil ? '' : `<path d="M6 82 Q20 50 40 60 Q60 70 70 44 Q78 22 94 20" stroke="#fff" stroke-width="3" fill="none" opacity=".18" transform="translate(-2 -4)"/>`}
    ${p.sil ? '' : [[13, 71], [23, 59], [35, 59], [47, 64], [59, 62], [67, 51], [74, 37], [82, 27]].map(([x, y]) => `<rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" rx="1" fill="${p.B}"/><rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="3" fill="#fff" opacity=".4"/>`).join('')}
    ${p.sil ? '' : `<circle cx="93" cy="18" r="3.5" fill="#fff6d0"/><circle cx="93" cy="18" r="11" fill="#ffd27a" opacity=".32"/>`}</g>`,

  // ------------------------------------------------------------------ wave 2
  neonewt: (p) => `
    ${p.sil ? '' : `<path d="M14 70 Q30 50 50 58 Q70 66 86 44" stroke="${p.A}" stroke-width="20" fill="none" stroke-linecap="round" opacity=".18"/>`}
    <path d="M14 70 Q30 50 50 58 Q70 66 86 44" stroke="${p.k}" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M14 70 Q30 50 50 58 Q70 66 86 44" stroke="${p.sil ? p.k : p.A}" stroke-width="8" fill="none" stroke-linecap="round"/>
    ${p.sil ? '' : `<path d="M14 70 Q30 50 50 58 Q70 66 86 44" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".85"/>`}
    <path d="M36 60 l-6 16 M58 64 l4 15 M30 58 l-10 -10 M64 60 l8 -12" stroke="${p.k}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="86" cy="42" r="10" fill="${p.sil ? p.k : p.A}" stroke="${p.k}" ${S}/>
    ${eye(p, 89, 39, 2.6)}
    ${p.sil ? '' : `<rect x="6" y="14" width="34" height="18" rx="4" fill="#2a1630" stroke="${p.k}" stroke-width="2"/><text x="23" y="27.5" font-size="11" font-family="system-ui,sans-serif" font-weight="800" fill="${p.A}" text-anchor="middle">OPE</text><path d="M23 32 L24 42" stroke="${p.k}" stroke-width="1.5"/>`}`,
  parcelpine: (p) => `
    <g stroke="${p.k}" stroke-width="2.2" fill="${p.sil ? p.k : '#d8cfa8'}">${Array.from({ length: 9 }, (_, i) => { const t = Math.PI * (0.95 + i * 0.13); const x = 50 + Math.cos(t) * 40, y = 62 + Math.sin(t) * 38; const x1 = 50 + Math.cos(t - 0.07) * 24, y1 = 62 + Math.sin(t - 0.07) * 22, x2 = 50 + Math.cos(t + 0.07) * 24, y2 = 62 + Math.sin(t + 0.07) * 22; return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z"/>`; }).join('')}</g>
    <path d="M18 80 L22 50 L50 38 L80 50 L84 80 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M22 50 L50 60 L80 50 M50 60 L50 84" stroke="${p.k}" stroke-width="2" fill="none"/>
    ${p.sil ? '' : `<path d="M36 45 L64 55" stroke="#c9b98a" stroke-width="5" opacity=".9"/><text x="64" y="76" font-size="7" font-family="system-ui,sans-serif" fill="${p.k}" opacity=".6" transform="rotate(-8 64 76)">FRAGILE</text>`}
    <ellipse cx="22" cy="68" rx="9" ry="8" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    ${eye(p, 19, 66, 2.2)}<circle cx="14" cy="69" r="1.8" fill="${p.k}"/>
    <path d="M34 84 v8 M68 84 v8" stroke="${p.k}" stroke-width="3" stroke-linecap="round"/>`,
  plugpup: (p) => `
    <rect x="30" y="34" width="40" height="52" rx="10" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M26 34 Q50 12 74 34 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <rect x="44" y="12" width="12" height="8" rx="2" fill="${p.sil ? p.k : shade(p.A, -0.25)}" stroke="${p.k}" stroke-width="2"/>
    <rect x="20" y="52" width="12" height="12" rx="3" fill="${p.a}" stroke="${p.k}" stroke-width="2.2"/>
    <rect x="68" y="52" width="12" height="12" rx="3" fill="${p.a}" stroke="${p.k}" stroke-width="2.2"/>
    <circle cx="50" cy="58" r="6" fill="${p.sil ? p.k : '#c7c7c7'}" stroke="${p.k}" stroke-width="2"/>
    <path d="M30 34 Q22 22 18 30 Q22 40 30 40 M70 34 Q78 22 82 30 Q78 40 70 40" fill="${p.sil ? p.k : shade(p.A, -0.2)}" stroke="${p.k}" stroke-width="2"/>
    ${eye(p, 43, 44, 2.8)}${eye(p, 57, 44, 2.8)}${blush(p, 38, 51)}${blush(p, 62, 51)}
    ${p.sil ? '' : `<path d="M47 66 q3 3 6 0" stroke="${p.k}" stroke-width="1.8" fill="none"/><path d="M80 58 q10 -2 14 -10 M80 62 q12 2 16 -4" stroke="#7cc6ec" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="96" cy="46" r="2" fill="#7cc6ec"/>`}
    ${shine(p, 38, 50, 3, 10, 0)}
    <rect x="28" y="84" width="44" height="8" rx="2" fill="${p.sil ? p.k : shade(p.A, -0.3)}" stroke="${p.k}" stroke-width="2"/>`,
  coinkoi: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="84" rx="40" ry="7" fill="#9cc2cb" opacity=".6"/><path d="M14 84 q8 -4 16 0 M68 86 q8 -4 16 0" stroke="#fff" stroke-width="1.5" fill="none" opacity=".7"/>`}
    <path d="M14 52 Q36 26 66 40 Q80 46 84 52 Q80 58 66 64 Q36 78 14 52 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M82 52 L98 36 L94 52 L98 68 Z" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    <path d="M44 34 Q50 20 60 30" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="2.2"/>
    ${p.sil ? '' : [[34, 46], [44, 42], [54, 44], [64, 48], [40, 56], [50, 54], [60, 58], [48, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${shade(p.A, 0.25)}" stroke="${shade(p.A, -0.35)}" stroke-width="1.3"/><circle cx="${x - 1.2}" cy="${y - 1.2}" r="1.2" fill="#fff" opacity=".8"/>`).join('')}
    ${eye(p, 24, 49, 2.6)}
    ${p.sil ? '' : `<path d="M16 56 q4 2 6 0" stroke="${p.k}" stroke-width="1.6" fill="none"/><path d="M18 46 q-8 -6 -12 -2 M18 58 q-8 6 -12 2" stroke="${p.k}" stroke-width="1.4" fill="none"/>`}`,
  skimmerling: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="80" rx="44" ry="9" fill="#bcd8de" opacity=".7"/><g fill="none" stroke="#fff" stroke-width="1.5" opacity=".8"><ellipse cx="18" cy="82" rx="8" ry="2.5"/><ellipse cx="82" cy="82" rx="8" ry="2.5"/><ellipse cx="30" cy="78" rx="5" ry="1.6"/><ellipse cx="70" cy="78" rx="5" ry="1.6"/></g>`}
    <path d="M40 56 Q24 44 8 54 Q4 66 18 82 M60 56 Q76 44 92 54 Q96 66 82 82 M44 60 Q30 70 30 82 M56 60 Q70 70 70 82" stroke="${p.k}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <ellipse cx="50" cy="56" rx="16" ry="10" fill="${p.a}" stroke="${p.k}" ${S}/>
    <ellipse cx="50" cy="42" rx="11" ry="9" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M40 56 q10 6 20 0" stroke="${shade(p.A, -0.3)}" stroke-width="1.4" fill="none"/>`}
    ${eye(p, 46, 40, 2.4)}${eye(p, 55, 40, 2.4)}${shine(p, 46, 52, 5, 2.5, -8)}
    <path d="M45 34 Q40 22 34 20 M55 34 Q60 22 66 20" stroke="${p.k}" stroke-width="1.8" fill="none"/>`,
  'runnel-otter': (p) => `
    <path d="M74 74 Q94 72 92 54 Q90 66 76 66" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M22 80 Q18 48 40 40 Q62 34 74 52 Q82 70 70 82 Q46 92 22 80 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <ellipse cx="44" cy="64" rx="15" ry="13" fill="${p.sil ? p.k : p.b}"/>
    <circle cx="38" cy="36" r="17" fill="${p.a}" stroke="${p.k}" ${S}/>
    <circle cx="25" cy="24" r="5" fill="${p.a}" stroke="${p.k}" stroke-width="2"/><circle cx="51" cy="24" r="5" fill="${p.a}" stroke="${p.k}" stroke-width="2"/>
    <ellipse cx="38" cy="42" rx="9" ry="6.5" fill="${p.sil ? p.k : p.b}"/>
    <ellipse cx="38" cy="39" rx="3" ry="2.2" fill="${p.k}"/>
    ${eye(p, 31, 33, 2.6)}${eye(p, 45, 33, 2.6)}
    ${p.sil ? '' : `<path d="M30 44 l-10 -2 M30 46 l-10 2 M46 44 l10 -2 M46 46 l10 2" stroke="${p.k}" stroke-width="1" opacity=".7"/><circle cx="44" cy="66" r="6" fill="#d24a3b" stroke="${p.k}" stroke-width="1.6"/><circle cx="44" cy="66" r="3" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="2 1.4"/>`}
    <path d="M30 84 v7 M58 84 v7" stroke="${p.k}" stroke-width="3" stroke-linecap="round"/>`,
  mossquito: (p) => `
    ${p.sil ? '' : `<path d="M30 40 Q12 18 30 14 Q42 18 44 36 Z M70 40 Q88 18 70 14 Q58 18 56 36 Z" fill="#eef6ff" opacity=".85" stroke="${p.k}" stroke-width="1.5"/>`}
    ${p.sil ? `<path d="M30 40 Q12 18 30 14 Q42 18 44 36 Z M70 40 Q88 18 70 14 Q58 18 56 36 Z" fill="${p.k}"/>` : ''}
    <path d="M44 56 L30 82 M50 58 L50 88 M56 56 L70 82 M44 54 L22 70 M56 54 L78 70" stroke="${p.k}" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="50" cy="52" rx="14" ry="13" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="${shade(p.A, 0.3)}">${[[44, 48], [52, 46], [56, 54], [46, 58], [50, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>`}
    <circle cx="50" cy="36" r="9" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M50 42 Q50 52 44 60" stroke="${p.sil ? p.k : '#f3f0e3'}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${p.sil ? '' : '<circle cx="43" cy="61" r="4" fill="#fff" opacity=".9"/><circle cx="43" cy="61" r="4" fill="none" stroke="#cfc7ad" stroke-width="1" stroke-dasharray="1.5 1.2"/>'}
    ${eye(p, 46, 34, 2.4)}${eye(p, 54, 34, 2.4)}`,
  thimbleknight: (p) => `
    <path d="M70 26 L94 8" stroke="${p.sil ? p.k : '#5d7f3a'}" stroke-width="3" stroke-linecap="round"/>
    <path d="M30 88 L34 60 Q50 54 66 60 L70 88 Z" fill="${p.sil ? p.k : '#8c6a3c'}" stroke="${p.k}" ${S}/>
    <ellipse cx="50" cy="48" rx="18" ry="16" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M30 40 Q32 16 50 14 Q68 16 70 40 Z" fill="${p.sil ? p.k : '#c9ccd1'}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="#9aa0a8">${Array.from({ length: 12 }, (_, i) => `<circle cx="${36 + (i % 6) * 5.6}" cy="${24 + Math.floor(i / 6) * 7}" r="1.4"/>`).join('')}</g>`}
    <rect x="34" y="38" width="32" height="6" rx="2" fill="${p.sil ? p.k : '#a9adb3'}" stroke="${p.k}" stroke-width="1.8"/>
    ${eye(p, 44, 52, 2.6)}${eye(p, 56, 52, 2.6)}${blush(p, 40, 58)}${blush(p, 60, 58)}
    <ellipse cx="22" cy="66" rx="14" ry="17" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M14 58 Q22 50 30 58 M14 66 Q22 58 30 66" stroke="${shade(p.B, -0.35)}" stroke-width="1.4" fill="none"/>`}
    ${shine(p, 40, 26, 3, 7, 20)}`,
  sprinklershrew: (p) => `
    ${p.sil ? '' : `<g stroke="#7cc6ec" stroke-width="2" stroke-linecap="round" fill="none">${Array.from({ length: 7 }, (_, i) => { const t = -Math.PI * (0.15 + i * 0.12); return `<path d="M82 56 Q${(82 + Math.cos(t) * 14).toFixed(1)} ${(56 + Math.sin(t) * 22).toFixed(1)} ${(82 + Math.cos(t) * 18).toFixed(1)} ${(56 + Math.sin(t) * 10).toFixed(1)}"/>`; }).join('')}</g>`}
    <path d="M62 66 Q76 66 80 58" stroke="${p.k}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <rect x="76" y="50" width="12" height="10" rx="3" fill="${p.sil ? p.k : '#9aa3ab'}" stroke="${p.k}" stroke-width="2"/>
    <ellipse cx="46" cy="64" rx="22" ry="17" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M28 58 Q14 58 8 66 Q16 72 28 68" fill="${p.a}" stroke="${p.k}" ${S}/>
    <circle cx="8" cy="66" r="2.4" fill="${p.k}"/>
    <circle cx="36" cy="48" r="7" fill="${p.a}" stroke="${p.k}" stroke-width="2.2"/><circle cx="36" cy="48" r="3.5" fill="${p.sil ? p.k : '#ffb7c5'}"/>
    ${eye(p, 22, 61, 2.4)}${blush(p, 22, 67)}${shine(p, 50, 56, 8, 4, -10)}
    <path d="M36 80 v8 M56 80 v8" stroke="${p.k}" stroke-width="3" stroke-linecap="round"/>`,
  ticketbat: (p) => `
    <path d="M50 44 L8 26 L16 40 L6 50 L20 52 L18 64 L42 56 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M50 44 L92 26 L84 40 L94 50 L80 52 L82 64 L58 56 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="${p.k}" opacity=".65"><circle cx="22" cy="44" r="1.8"/><circle cx="30" cy="48" r="1.8"/><circle cx="78" cy="44" r="1.8"/><circle cx="70" cy="48" r="1.8"/></g><path d="M14 38 L40 48 M86 38 L60 48" stroke="${shade(p.A, -0.35)}" stroke-width="1" stroke-dasharray="3 2"/>`}
    <rect x="38" y="36" width="24" height="30" rx="6" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    <path d="M40 38 L36 26 L46 36 M60 38 L64 26 L54 36" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="2"/>
    ${p.sil ? '' : `<text x="50" y="62" font-size="6" font-family="system-ui,sans-serif" font-weight="700" fill="${p.k}" text-anchor="middle" opacity=".7">ADMIT 1</text><path d="M46 52 l2 2 l2 -2 l2 2" stroke="${p.k}" stroke-width="1.3" fill="none"/>`}
    ${eye(p, 45, 46, 2.6)}${eye(p, 55, 46, 2.6)}`,
  shelterback: (p) => `
    <ellipse cx="50" cy="74" rx="36" ry="14" fill="${p.sil ? p.k : '#6f8a5a'}" stroke="${p.k}" ${S}/>
    <path d="M18 70 L18 30 L84 30 L84 70" fill="${p.sil ? p.k : 'rgba(200,230,250,.55)'}" stroke="${p.k}" ${S}/>
    <path d="M12 30 Q50 14 90 30 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<rect x="56" y="36" width="22" height="26" rx="2" fill="#fffaf0" stroke="${p.k}" stroke-width="1.6"/><g stroke="${p.k}" stroke-width="1" opacity=".55"><path d="M59 42 h16 M59 46 h12 M59 50 h16 M59 54 h10 M59 58 h14"/></g><path d="M22 36 L34 60" stroke="#fff" stroke-width="2.5" opacity=".5"/><circle cx="51" cy="22" r="5" fill="${p.B}" stroke="${p.k}" stroke-width="1.6"/><text x="51" y="24.5" font-size="6" font-weight="800" font-family="system-ui,sans-serif" text-anchor="middle" fill="${p.k}">B</text>`}
    <ellipse cx="12" cy="68" rx="9" ry="8" fill="${p.sil ? p.k : '#8ea873'}" stroke="${p.k}" ${S}/>
    ${eye(p, 9, 66, 2.2)}
    <path d="M26 84 v8 M46 86 v7 M66 84 v8" stroke="${p.k}" stroke-width="4" stroke-linecap="round"/>`,
  gapgecko: (p) => `
    ${p.sil ? '' : `<rect x="0" y="78" width="100" height="10" fill="#f2d24a" opacity=".9"/><path d="M0 78 H100" stroke="${p.k}" stroke-width="2"/><g fill="${p.k}" opacity=".5">${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 10 + 2}" y="81" width="6" height="4" rx="1"/>`).join('')}</g>`}
    <path d="M74 60 Q92 64 94 48 Q96 36 86 34" stroke="${p.k}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M74 60 Q92 64 94 48 Q96 36 86 34" stroke="${p.sil ? p.k : p.A}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M30 60 Q50 48 76 60 Q60 72 30 66 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M38 64 L28 78 M48 66 L46 78 M62 64 L68 78 M70 62 L82 76" stroke="${p.k}" stroke-width="3" stroke-linecap="round"/>
    <g fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="1.4"><circle cx="27" cy="78" r="2.6"/><circle cx="45" cy="78" r="2.6"/><circle cx="69" cy="78" r="2.6"/><circle cx="83" cy="76" r="2.6"/></g>
    <ellipse cx="22" cy="58" rx="14" ry="10" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="${shade(p.A, -0.25)}"><circle cx="46" cy="58" r="2"/><circle cx="56" cy="56" r="2"/><circle cx="64" cy="60" r="2"/></g>`}
    ${eye(p, 18, 54, 3.4)}${eye(p, 28, 53, 3.4)}
    ${p.sil ? '' : `<path d="M12 62 q6 3 12 0" stroke="${p.k}" stroke-width="1.6" fill="none"/>`}`,
  // ------------------------------------------------------------------ rare & mythic
  bloomwraith: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="50" rx="40" ry="38" fill="${p.A}" opacity=".18"/>`}
    <path d="M38 92 Q30 74 36 58 Q50 50 64 58 Q70 74 62 92 Q56 86 50 92 Q44 86 38 92 Z" fill="${p.sil ? p.k : '#efe6cf'}" stroke="${p.k}" ${S} opacity="${p.sil ? 1 : 0.92}"/>
    ${p.sil ? '' : `<path d="M40 64 h20 M41 70 h18 M42 76 h16" stroke="#9c9178" stroke-width="1.2"/>`}
    ${[[36, 40, 12], [56, 34, 13], [66, 50, 10], [44, 54, 10], [28, 54, 9], [50, 22, 9]].map(([x, y, r]) => `<g>${Array.from({ length: 5 }, (_, i) => { const t = (i / 5) * Math.PI * 2; return `<circle cx="${(x + Math.cos(t) * r * 0.55).toFixed(1)}" cy="${(y + Math.sin(t) * r * 0.55).toFixed(1)}" r="${(r * 0.5).toFixed(1)}" fill="${p.a}" stroke="${p.k}" stroke-width="1.6"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="${r * 0.3}" fill="${p.sil ? p.k : '#ffe08a'}"/></g>`).join('')}
    ${eye(p, 44, 64, 2.4)}${eye(p, 56, 64, 2.4)}
    ${p.sil ? '' : `<path d="M47 70 q3 2 6 0" stroke="${p.k}" stroke-width="1.4" fill="none"/><g fill="${p.A}" opacity=".7"><ellipse cx="16" cy="30" rx="3" ry="5" transform="rotate(30 16 30)"/><ellipse cx="84" cy="24" rx="3" ry="5" transform="rotate(-30 84 24)"/><ellipse cx="86" cy="70" rx="3" ry="5" transform="rotate(60 86 70)"/></g>`}`,
  'semaphore-stag': (p) => `
    <path d="M40 44 L34 16 M34 26 L22 20 M36 34 L26 32 M60 44 L66 16 M66 26 L78 20 M64 34 L74 32" stroke="${p.k}" stroke-width="4" stroke-linecap="round"/>
    <rect x="16" y="14" width="12" height="7" rx="2" fill="${p.sil ? p.k : '#d93a2b'}" stroke="${p.k}" stroke-width="1.6" transform="rotate(-20 22 18)"/>
    <rect x="72" y="14" width="12" height="7" rx="2" fill="${p.sil ? p.k : '#3aa35a'}" stroke="${p.k}" stroke-width="1.6" transform="rotate(20 78 18)"/>
    ${p.sil ? '' : `<circle cx="22" cy="18" r="2" fill="#fff"/><circle cx="78" cy="18" r="2" fill="#fff"/><circle cx="22" cy="18" r="7" fill="#ff5a3d" opacity=".3"/>`}
    <path d="M30 70 Q28 54 42 52 L62 52 Q78 54 76 70 Q74 80 62 80 L44 80 Q32 80 30 70 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M38 80 L36 96 M48 80 L48 96 M60 80 L62 96 M70 78 L72 94" stroke="${p.k}" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M40 54 Q38 40 50 38 Q62 40 60 54 Q56 62 50 62 Q44 62 40 54 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <ellipse cx="50" cy="56" rx="6" ry="4" fill="${p.sil ? p.k : p.b}"/>
    ${eye(p, 45, 48, 2.6)}${eye(p, 55, 48, 2.6)}${shine(p, 40, 64, 6, 3, -10)}
    ${p.sil ? '' : `<path d="M34 66 h40" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 4" opacity=".7"/>`}`,
  'marquee-kirin': (p) => `
    ${p.sil ? '' : `<circle cx="50" cy="52" r="44" fill="#ffd36b" opacity=".18"/>`}
    <path d="M22 76 Q20 52 40 48 L66 44 Q82 44 82 60 Q82 76 66 78 L36 80 Q24 80 22 76 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M30 80 L26 96 M42 80 L42 96 M60 78 L62 96 M72 76 L76 92" stroke="${p.k}" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M66 46 Q70 24 82 18 Q94 18 92 30 Q90 40 80 44 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M82 18 L86 4 L88 18" fill="${p.sil ? p.k : '#fff6d2'}" stroke="${p.k}" stroke-width="2"/>
    <path d="M20 66 Q6 60 8 44 Q16 54 22 54" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="2.2"/>
    ${p.sil ? '' : `<g>${[[30, 56], [38, 52], [46, 50], [54, 48], [62, 47], [70, 40], [74, 32], [78, 26], [12, 48], [16, 56]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#fff6c2" stroke="${p.k}" stroke-width="1"/><circle cx="${x}" cy="${y}" r="6" fill="#ffd36b" opacity="${i % 2 ? 0.35 : 0.2}"/>`).join('')}</g>`}
    ${p.sil ? '' : `<rect x="32" y="62" width="40" height="10" rx="2" fill="#2b2419"/><text x="52" y="70" font-size="7" font-weight="800" font-family="system-ui,sans-serif" fill="#ffd36b" text-anchor="middle">TONIGHT</text>`}
    ${eye(p, 84, 28, 2.6)}`,
  'moonwell-whale': (p) => `
    ${p.sil ? '' : `<circle cx="50" cy="48" r="44" fill="#cfe0ff" opacity=".25"/><ellipse cx="50" cy="86" rx="44" ry="8" fill="#3c5a8a" opacity=".55"/><g fill="none" stroke="#e4ecff" stroke-width="1.4" opacity=".8"><ellipse cx="50" cy="86" rx="30" ry="4"/><ellipse cx="50" cy="86" rx="40" ry="6"/></g>`}
    <path d="M10 60 Q12 34 44 32 Q74 30 84 48 Q86 62 74 72 Q50 84 24 76 Q10 72 10 60 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M82 52 Q96 40 96 28 Q88 36 84 38 Q86 30 80 22 Q78 38 82 52 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M14 64 Q40 76 70 66 Q60 80 30 76 Q18 72 14 64 Z" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="1.8"/>
    ${p.sil ? '' : `<g stroke="${p.B}" stroke-width="1.2" opacity=".8"><path d="M20 70 h44 M24 74 h36"/></g><circle cx="44" cy="40" r="7" fill="#fff8d8" opacity=".9"/><circle cx="47" cy="38" r="6" fill="${p.A}" opacity=".9"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="${20 + i * 11}" cy="${46 + (i % 2) * 6}" r="1.2" fill="#fff" opacity=".8"/>`).join('')}`}
    <path d="M38 32 q-2 -10 4 -16 M44 30 q2 -12 10 -16" stroke="${p.sil ? p.k : '#e4ecff'}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${eye(p, 24, 56, 2.8)}
    ${p.sil ? '' : `<path d="M14 62 q5 3 10 1" stroke="${p.k}" stroke-width="1.6" fill="none"/>`}`,
  hollowheart: (p) => `
    ${p.sil ? '' : `<circle cx="50" cy="50" r="44" fill="#e8f0c8" opacity=".35"/>`}
    <path d="M18 92 Q14 50 30 30 Q50 10 70 30 Q86 50 82 92 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M22 40 L14 18 L32 30 M78 40 L86 18 L68 30" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="none" stroke="${shade(p.A, -0.35)}" stroke-width="1.6"><path d="M26 60 q4 14 0 28 M74 60 q-4 14 0 28 M34 52 q-2 18 2 36 M66 52 q2 18 -2 36"/></g>`}
    <circle cx="38" cy="44" r="11" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="2.2"/><circle cx="62" cy="44" r="11" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="2.2"/>
    ${eye(p, 38, 44, 5)}${eye(p, 62, 44, 5)}
    <path d="M46 52 L50 60 L54 52 Z" fill="${p.sil ? p.k : '#d9a83a'}" stroke="${p.k}" stroke-width="1.6"/>
    <ellipse cx="50" cy="74" rx="10" ry="13" fill="${p.sil ? p.k : '#3d2a17'}" stroke="${p.k}" stroke-width="2"/>
    ${p.sil ? '' : `<circle cx="50" cy="76" r="4" fill="#ffd36b"/><circle cx="50" cy="76" r="8" fill="#ffd36b" opacity=".3"/><g fill="#7aa64a" stroke="${p.k}" stroke-width="1">${[[24, 26], [76, 26], [50, 16]].map(([x, y]) => `<path d="M${x} ${y} q6 -8 10 0 q-4 6 -10 0"/>`).join('')}</g>`}`,
  'junction-phoenix': (p) => `
    ${p.sil ? '' : `<circle cx="50" cy="46" r="42" fill="#ffb347" opacity=".2"/>`}
    <path d="M50 54 L10 26 Q18 46 14 56 Q30 52 42 62 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M50 54 L90 26 Q82 46 86 56 Q70 52 58 62 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M16 34 L40 52 M84 34 L60 52 M18 46 L40 58 M82 46 L60 58" stroke="#fff0c2" stroke-width="1.6"/>`}
    <path d="M44 62 L34 94 L46 82 L50 96 L54 82 L66 94 L56 62 Z" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    <ellipse cx="50" cy="52" rx="11" ry="14" fill="${p.a}" stroke="${p.k}" ${S}/>
    <circle cx="50" cy="32" r="9" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M46 24 L42 10 L50 20 L54 6 L56 22" fill="${p.sil ? p.k : '#fff0c2'}" stroke="${p.k}" stroke-width="1.8"/>
    <path d="M56 32 L64 34 L56 37 Z" fill="${p.sil ? p.k : '#5a4630'}" stroke="${p.k}" stroke-width="1.4"/>
    ${eye(p, 52, 30, 2.2)}
    ${p.sil ? '' : `<g stroke="#ffe58a" stroke-width="2" stroke-linecap="round">${[[20, 80], [80, 78], [30, 14], [72, 12], [12, 64], [88, 62]].map(([x, y]) => `<path d="M${x} ${y} l2 -6 m-2 6 l-4 -3"/>`).join('')}</g><path d="M0 8 L100 4" stroke="${p.k}" stroke-width="1.6"/>`}`,
};

/** Signature idle motion per species (CSS classes idle-*). */
const MOTIONS: Record<string, string[]> = {
  flap: ['porchlight-moth', 'lampwright-moth', 'mossquito', 'mossdrake', 'ticketbat', 'junction-phoenix', 'meridian', 'hedgewhistle', 'static-lark', 'rooftop-griffin', 'postling'],
  blink: ['crosswalk-choir', 'boulevard-choir', 'marquee-kirin'],
  flicker: ['neonewt', 'neonarch', 'windowwake'],
  float: ['rainprint', 'fogloom', 'moonwell-whale', 'bloomwraith', 'stargazer-fawn', 'beaconback'],
  swim: ['coinkoi', 'wakeray', 'runnel-otter'],
  vibrate: ['railknell', 'escalapillar'],
  hop: ['turnstile-hare', 'gatekeeper-hare', 'curbsprout', 'pavement-lion', 'pinecub', 'plugpup', 'hydrant-hound', 'padtoad', 'sprinklershrew', 'parcelpine'],
  sway: ['rootscript', 'hollowheart', 'sylvastag', 'thimbleknight', 'flyerling', 'midnight-terminus', 'muralynx', 'semaphore-stag'],
  skitter: ['skimmerling', 'stonestride', 'gapgecko', 'platform-monitor', 'bottlecrab'],
  creep: ['shelterback', 'bollardsnail'],
};
export const IDLE: Record<string, string> = Object.fromEntries([...Object.entries(MOTIONS), ...Object.entries(WAVE4_MOTIONS)].flatMap(([m, ids]) => ids.map((id) => [id, m])));

/** Rare "Gleaming" variant: shifted palette and sparkles (cosmetic). */
const VARIANT_SHIFT = 150;

/** Flat-colored vector source for the 3D builder (lighting replaces gradients and filters). */
export function creatureSource(id: string): string {
  const sp = SPECIES_BY_ID[id];
  const draw = ART[id] ?? WAVE3[id] ?? WAVE4[id];
  const [A, B] = sp?.colors ?? ['#999999', '#dddddd'];
  const body = draw ? draw({ a: A, b: B, A, B, k: INK, sil: false, u: 'z' }) : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body.replace(/url\(#ga-[^)]*\)/g, A).replace(/url\(#gb-[^)]*\)/g, B).replace(/url\(#[^)]*\)/g, A)}</svg>`;
}

export interface CreatureOpts { silhouette?: boolean; size?: number; cls?: string; variant?: boolean; shadow?: boolean; flat?: boolean; aura?: boolean; sketch?: boolean; /** live, animated 3D model (else a cached 3D snapshot) */ live?: boolean; /** always plain SVG (map markers) */ raw?: boolean }

/** Creature art: a 3D placeholder (upgraded by three3d.ts) wrapping the SVG, or the SVG alone. */
export function creatureSvg(id: string, opts: CreatureOpts = {}): string {
  const svg = creatureSvg2d(id, opts);
  if (!mode3d.on || opts.raw || opts.silhouette || opts.sketch || !SPECIES_BY_ID[id]) return svg;
  const sp = SPECIES_BY_ID[id];
  const size = opts.size ?? 96;
  const aura = (opts.aura ?? size >= 80) && ((sp.tier >= 3 && sp.tier !== 4) || !!sp.evolvedFrom);
  const auraCls = aura ? ` c3d-aura a${sp.evolvedFrom ? 'e' : sp.tier}` : '';
  return `<span class="c3d${opts.live ? ' live' : ''}${auraCls}${opts.variant ? ' gleam' : ''}" data-c3d="${id}" data-var="${opts.variant ? 1 : 0}" data-motion="${IDLE[id] ?? 'breathe'}">${svg}</span>`;
}

function creatureSvg2d(id: string, opts: CreatureOpts = {}): string {
  const sp = SPECIES_BY_ID[id];
  const sil = !!opts.silhouette;
  const draw = ART[id] ?? WAVE3[id] ?? WAVE4[id];
  const [A, B] = sp?.colors ?? ['#999999', '#dddddd'];
  const u = 'c' + (++uidSeq).toString(36);
  const size = opts.size ?? 96;
  const sketch = !sil && !!opts.sketch;
  const flat = sil || opts.flat || size < 40 || sketch;
  const tier = sp?.tier ?? 1;
  const aura = !sil && (opts.aura ?? size >= 80) && (tier >= 3 && tier !== 4 || !!sp?.evolvedFrom);
  const auraColor = sp?.evolvedFrom ? '#ff9a5a' : tier === 6 ? '#ffc93a' : tier === 5 ? '#d65bd0' : '#5b8cff';
  const p: P = { a: sil ? INK : `url(#ga-${u})`, b: sil ? INK : `url(#gb-${u})`, A, B, k: INK, sil, u };
  const label = sil ? 'Unknown Lingerling silhouette' : (opts.variant ? 'Gleaming ' : '') + (sp?.name ?? 'Lingerling');
  const defs = sil ? '' : `<defs>
    <radialGradient id="ga-${u}" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${shade(A, 0.45)}"/><stop offset=".55" stop-color="${A}"/><stop offset="1" stop-color="${shade(A, -0.28)}"/></radialGradient>
    <radialGradient id="gb-${u}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="${B}"/><stop offset="1" stop-color="${shade(B, -0.18)}"/></radialGradient>
    ${opts.variant ? `<filter id="gv-${u}"><feColorMatrix type="hueRotate" values="${VARIANT_SHIFT}"/></filter>` : ''}
    ${flat ? '' : `<filter id="vol-${u}" x="-8%" y="-8%" width="116%" height="116%">
      <feOffset in="SourceAlpha" dx="-3" dy="-4" result="o1"/><feGaussianBlur in="o1" stdDeviation="2.4" result="b1"/>
      <feComposite in="SourceAlpha" in2="b1" operator="out" result="e1"/><feFlood flood-color="#1d140a" flood-opacity=".3"/><feComposite in2="e1" operator="in" result="sh"/>
      <feOffset in="SourceAlpha" dx="2.2" dy="2.6" result="o2"/><feGaussianBlur in="o2" stdDeviation="1.5" result="b2"/>
      <feComposite in="SourceAlpha" in2="b2" operator="out" result="e2"/><feFlood flood-color="#fffdf4" flood-opacity=".42"/><feComposite in2="e2" operator="in" result="hl"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sh"/><feMergeNode in="hl"/></feMerge></filter>`}
    ${sketch ? `<filter id="sk-${u}" x="-5%" y="-5%" width="110%" height="110%"><feColorMatrix in="SourceGraphic" type="saturate" values="0" result="gray"/>
      <feComponentTransfer in="gray" result="pencil"><feFuncR type="table" tableValues="0.24 0.84 0.95 0.97"/><feFuncG type="table" tableValues="0.22 0.81 0.92 0.95"/><feFuncB type="table" tableValues="0.18 0.74 0.86 0.9"/></feComponentTransfer>
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7" result="wob"/><feDisplacementMap in="pencil" in2="wob" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>` : ''}
    ${aura ? `<radialGradient id="au-${u}" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="${auraColor}" stop-opacity=".55"/><stop offset="1" stop-color="${auraColor}" stop-opacity="0"/></radialGradient>` : ''}
  </defs>`;
  const ground = opts.shadow === false ? '' : `<ellipse cx="50" cy="95" rx="30" ry="3.6" fill="${INK}" opacity="${sil ? 0.12 : 0.18}"/>`;
  const sparkles = opts.variant && !sil ? `<g fill="#fff6c2" stroke="#e0b53a" stroke-width=".8">${[[14, 14, 4], [86, 22, 3], [80, 80, 3.5], [10, 62, 2.6]].map(([x, y, r]) => `<path d="M${x} ${y - r * 2} L${x + r * 0.5} ${y - r * 0.5} L${x + r * 2} ${y} L${x + r * 0.5} ${y + r * 0.5} L${x} ${y + r * 2} L${x - r * 0.5} ${y + r * 0.5} L${x - r * 2} ${y} L${x - r * 0.5} ${y - r * 0.5} Z"/>`).join('')}</g>` : '';
  const body = draw ? draw(p) : '';
  const auraLayer = aura ? `<g class="aura t${sp?.evolvedFrom ? 'e' : tier}"><circle cx="50" cy="52" r="50" fill="url(#au-${u})"/>${tier === 6 ? Array.from({ length: 8 }, (_, i) => `<path d="M50 52 L${(50 + Math.cos((i / 8) * Math.PI * 2) * 60).toFixed(1)} ${(52 + Math.sin((i / 8) * Math.PI * 2) * 60).toFixed(1)} L${(50 + Math.cos((i / 8) * Math.PI * 2 + 0.18) * 60).toFixed(1)} ${(52 + Math.sin((i / 8) * Math.PI * 2 + 0.18) * 60).toFixed(1)} Z" fill="${auraColor}" opacity=".18"/>`).join('') : ''}</g>` : '';
  return `<svg class="${opts.cls ?? 'creature'}" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${label}">${defs}${auraLayer}${ground}<g class="body idle-${IDLE[id] ?? 'breathe'}" ${sil ? 'opacity="0.85"' : ''} ${opts.variant && !sil ? `filter="url(#gv-${u})"` : ''}><g ${sketch ? `filter="url(#sk-${u})"` : flat ? '' : `filter="url(#vol-${u})"`}>${body}</g></g>${sparkles}</svg>`;
}

/** Data URL for drawing a portrait onto the map canvas. */
export function creatureDataUrl(id: string, silhouette = false): string {
  const svg = creatureSvg(id, { silhouette, size: 64, shadow: false, raw: true }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export const ART_IDS = [...Object.keys(ART), ...Object.keys(WAVE3), ...Object.keys(WAVE4)];
