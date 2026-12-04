/** Wave 4 Lingerlings: the elemental expansion (Gale, Terra, Stone, Steel, Spark, Ember, Frost, Glow, Shade…). Original SVG art. */
import { eye, shine, blush, glow, shade, S, type Draw, type P } from './kit';

const D = (p: P, color: string) => (p.sil ? p.k : color);
const smile = (p: P, x: number, y: number, w = 6) => p.sil ? '' : `<path d="M${x - w / 2} ${y} Q${x} ${y + w * 0.6} ${x + w / 2} ${y}" stroke="${p.k}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
const bolt = (x: number, y: number, s: number, fill: string, k: string) =>
  `<path d="M${x} ${y} l${-4 * s} ${9 * s} h${3.5 * s} l${-2.5 * s} ${9 * s} l${8 * s} ${-11 * s} h${-4 * s} l${3 * s} ${-7 * s} Z" fill="${fill}" stroke="${k}" stroke-width="1.6" stroke-linejoin="round"/>`;
const flake = (x: number, y: number, r: number, c: string) =>
  `<g stroke="${c}" stroke-width="1.4" stroke-linecap="round">${[0, 60, 120].map((a) => `<path d="M${x} ${y - r} V${y + r}" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g>`;
const flame = (x: number, y: number, s: number, outer: string, inner: string, k: string) =>
  `<path d="M${x} ${y - 16 * s} C${x + 9 * s} ${y - 6 * s} ${x + 8 * s} ${y + 2 * s} ${x} ${y + 4 * s} C${x - 8 * s} ${y + 2 * s} ${x - 9 * s} ${y - 6 * s} ${x - 2 * s} ${y - 10 * s} C${x - 1 * s} ${y - 6 * s} ${x + 1 * s} ${y - 6 * s} ${x} ${y - 16 * s} Z" fill="${outer}" stroke="${k}" stroke-width="1.8" stroke-linejoin="round"/>
   <path d="M${x} ${y - 7 * s} C${x + 4 * s} ${y - 2 * s} ${x + 3 * s} ${y + 2 * s} ${x} ${y + 2 * s} C${x - 3 * s} ${y + 2 * s} ${x - 4 * s} ${y - 2 * s} ${x} ${y - 7 * s} Z" fill="${inner}"/>`;

export const WAVE4: Record<string, Draw> = {
  // ---------------------------------------------------------------- Gale
  kitewisp: (p) => `
    ${p.sil ? '' : `<path d="M50 70 Q40 78 46 84 Q54 90 44 96" stroke="${shade(p.A, -0.2)}" stroke-width="2" fill="none"/>`}
    <path d="M50 66 Q58 74 52 80 Q46 86 56 92" stroke="${p.k}" stroke-width="1.6" fill="none"/>
    ${[[52, 78, '#ffd23a'], [50, 86, '#6fd0de'], [54, 92, '#ff7aa8']].map(([x, y, c]) => `<path d="M${x} ${y} l-6 -3 l1 6 Z M${x} ${y} l6 -3 l-1 6 Z" fill="${D(p, c as string)}" stroke="${p.k}" stroke-width="1"/>`).join('')}
    <path d="M50 8 L80 36 L50 68 L20 36 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M50 8 L50 68 M20 36 L80 36" stroke="${p.k}" stroke-width="1.4" opacity=".7"/><path d="M50 8 L80 36 L50 36 Z M50 36 L20 36 L50 68 Z" fill="${p.B}" opacity=".55"/>`}
    ${eye(p, 42, 32, 3)}${eye(p, 58, 32, 3)}
    ${smile(p, 50, 42, 7)}${blush(p, 36, 40)}${blush(p, 64, 40)}
    ${shine(p, 38, 24, 6, 3, -40)}
    ${p.sil ? '' : `<path d="M8 20 q8 -4 14 0 M78 60 q8 -4 14 0" stroke="${p.k}" stroke-width="1.3" fill="none" opacity=".5"/>`}`,
  breezeling: (p) => `
    <path d="M50 52 L52 94" stroke="${D(p, '#c9a46a')}" stroke-width="4" stroke-linecap="round"/>
    <path d="M50 52 L52 94" stroke="${p.k}" stroke-width="1" opacity=".4"/>
    <g>${[0, 90, 180, 270].map((a, i) => `<path d="M50 50 L50 18 Q66 22 50 50 Z" fill="${p.sil ? p.k : i % 2 ? p.b : p.a}" stroke="${p.k}" stroke-width="2.2" stroke-linejoin="round" transform="rotate(${a} 50 50)"/>`).join('')}</g>
    <circle cx="50" cy="50" r="13" fill="${p.b}" stroke="${p.k}" ${S}/>
    ${eye(p, 45, 48, 2.6)}${eye(p, 55, 48, 2.6)}${smile(p, 50, 54, 6)}${blush(p, 42, 54)}${blush(p, 58, 54)}
    ${p.sil ? '' : `<path d="M10 40 q10 -6 18 0 M74 72 q10 -6 18 0 M14 70 q6 -4 12 0" stroke="${p.k}" stroke-width="1.3" fill="none" opacity=".45"/>`}`,
  gustowl: (p) => `
    <path d="M24 50 Q10 64 18 84 Q30 76 32 64 Z M76 50 Q90 64 82 84 Q70 76 68 64 Z" fill="${p.a}" stroke="${p.k}" stroke-width="2.4"/>
    <ellipse cx="50" cy="60" rx="27" ry="32" fill="${p.a}" stroke="${p.k}" ${S}/>
    <ellipse cx="50" cy="70" rx="17" ry="18" fill="${p.b}" stroke="${p.k}" stroke-width="1.6"/>
    ${p.sil ? '' : `<g stroke="${shade(p.A, -0.3)}" stroke-width="1.3" fill="none">${[62, 70, 78].map((y) => `<path d="M40 ${y} q3 3 6 0 q3 3 6 0 q3 3 6 0"/>`).join('')}</g>`}
    <path d="M26 34 L30 20 L40 30 M74 34 L70 20 L60 30" fill="${p.a}" stroke="${p.k}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="40" cy="44" r="10" fill="${D(p, '#fff8e6')}" stroke="${p.k}" stroke-width="2"/><circle cx="60" cy="44" r="10" fill="${D(p, '#fff8e6')}" stroke="${p.k}" stroke-width="2"/>
    ${eye(p, 40, 44, 5)}${eye(p, 60, 44, 5)}
    <path d="M46 52 L50 60 L54 52 Z" fill="${D(p, '#f2b54a')}" stroke="${p.k}" stroke-width="1.6"/>
    <path d="M40 92 l-4 4 M44 92 v5 M56 92 v5 M60 92 l4 4" stroke="${D(p, '#f2b54a')}" stroke-width="2.6" stroke-linecap="round"/>
    ${p.sil ? '' : `<path d="M4 30 q10 -6 18 0 q8 6 16 0 M66 14 q8 -5 14 0 q6 5 14 0" stroke="${p.k}" stroke-width="1.3" fill="none" opacity=".45"/>`}
    ${shine(p, 38, 30, 6, 3)}`,

  // ---------------------------------------------------------------- Terra
  burrowbun: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="90" rx="34" ry="7" fill="#8a6a46" opacity=".55"/><path d="M22 88 q4 -6 10 -2 M70 86 q6 -6 10 0" stroke="#6b4f30" stroke-width="2" fill="none"/>`}
    <path d="M34 34 Q24 4 34 4 Q44 6 42 32 Z M66 34 Q76 4 66 4 Q56 6 58 32 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M35 30 Q30 12 35 10 Q39 12 39 28 Z M65 30 Q70 12 65 10 Q61 12 61 28 Z" fill="${D(p, '#a9b4bd')}" stroke="${p.k}" stroke-width="1.2"/>`}
    <ellipse cx="50" cy="64" rx="28" ry="26" fill="${p.a}" stroke="${p.k}" ${S}/>
    <ellipse cx="50" cy="72" rx="16" ry="14" fill="${p.b}"/>
    ${eye(p, 40, 54, 3.2)}${eye(p, 60, 54, 3.2)}
    <path d="M47 61 Q50 64 53 61" fill="${D(p, '#e8807a')}" stroke="${p.k}" stroke-width="1.4"/>
    ${smile(p, 50, 65, 5)}${blush(p, 34, 62)}${blush(p, 66, 62)}
    <ellipse cx="34" cy="88" rx="8" ry="5" fill="${p.a}" stroke="${p.k}" stroke-width="2"/><ellipse cx="66" cy="88" rx="8" ry="5" fill="${p.a}" stroke="${p.k}" stroke-width="2"/>
    ${shine(p, 38, 46, 7, 3.5)}`,
  potholer: (p) => `
    <ellipse cx="50" cy="86" rx="38" ry="10" fill="${D(p, '#3b3631')}" stroke="${p.k}" stroke-width="2.4"/>
    ${p.sil ? '' : `<path d="M14 84 l-6 -4 M86 84 l6 -3 M20 92 l-6 3 M80 92 l8 2" stroke="#5a534b" stroke-width="2.4" stroke-linecap="round"/>`}
    <path d="M24 86 Q22 44 50 40 Q78 44 76 86 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M28 38 Q50 14 72 38 Z" fill="${p.b}" stroke="${p.k}" ${S}/>
    <path d="M22 40 h56" stroke="${p.k}" stroke-width="4" stroke-linecap="round"/>
    ${p.sil ? '' : `<path d="M22 40 h56" stroke="${p.B}" stroke-width="2" stroke-linecap="round"/><rect x="46" y="24" width="8" height="8" rx="1" fill="#fff" stroke="${p.k}" stroke-width="1.2"/>`}
    ${eye(p, 41, 54, 2.4)}${eye(p, 59, 54, 2.4)}
    <ellipse cx="50" cy="62" rx="6" ry="4.5" fill="${D(p, '#ff8fa0')}" stroke="${p.k}" stroke-width="1.6"/>
    ${p.sil ? '' : `<path d="M44 66 h-12 M44 68 l-11 3 M56 66 h12 M56 68 l11 3" stroke="${p.k}" stroke-width="1" opacity=".6"/>`}
    <path d="M26 74 q-10 2 -10 10 q8 2 14 -4 M74 74 q10 2 10 10 q-8 2 -14 -4" fill="${D(p, '#ffb2b8')}" stroke="${p.k}" stroke-width="2"/>
    ${shine(p, 38, 48, 6, 3)}`,
  dunebeetle: (p) => `
    <circle cx="74" cy="70" r="18" fill="${p.b}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="${shade(p.B, -0.25)}">${[[68, 62], [80, 66], [72, 78], [82, 76], [64, 72]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3"/>`).join('')}</g>`}
    <ellipse cx="40" cy="64" rx="26" ry="20" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M40 44 V84" stroke="${p.k}" stroke-width="1.8"/>
    ${p.sil ? '' : `<path d="M22 54 Q30 46 38 48 M58 54 Q50 46 42 48" stroke="#fff" stroke-width="2" opacity=".5" fill="none"/>`}
    <circle cx="20" cy="52" r="11" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M14 42 Q8 30 14 26 M22 41 Q24 30 30 28" stroke="${p.k}" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${eye(p, 16, 50, 2.6)}${eye(p, 24, 50, 2.6)}
    <path d="M24 80 l-6 10 M36 84 l-2 10 M48 84 l2 10 M58 76 l8 2" stroke="${p.k}" stroke-width="2.6" stroke-linecap="round"/>
    ${shine(p, 32, 56, 8, 4)}`,

  // ---------------------------------------------------------------- Stone
  cobblecub: (p) => `
    <circle cx="30" cy="26" r="9" fill="${p.a}" stroke="${p.k}" ${S}/><circle cx="70" cy="26" r="9" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<circle cx="30" cy="26" r="4" fill="${p.B}"/><circle cx="70" cy="26" r="4" fill="${p.B}"/>`}
    <path d="M22 60 Q18 30 50 26 Q82 30 78 60 Q80 92 50 92 Q20 92 22 60 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="none" stroke="${shade(p.A, -0.35)}" stroke-width="1.6">${[[30, 66, 10, 7], [52, 72, 11, 8], [38, 82, 9, 6], [62, 84, 8, 6], [70, 64, 7, 6]].map(([x, y, w, h]) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="3"/>`).join('')}</g>`}
    <ellipse cx="50" cy="48" rx="12" ry="9" fill="${p.b}" stroke="${p.k}" stroke-width="1.6"/>
    <ellipse cx="50" cy="45" rx="4" ry="3" fill="${p.k}"/>
    ${smile(p, 50, 50, 6)}
    ${eye(p, 40, 38, 3)}${eye(p, 60, 38, 3)}${blush(p, 33, 46)}${blush(p, 67, 46)}
    ${shine(p, 36, 34, 7, 3.5)}`,
  pebblepup: (p) => `
    <path d="M78 58 Q92 46 88 34" stroke="${p.k}" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M78 58 Q92 46 88 34" stroke="${p.sil ? p.k : p.A}" stroke-width="3.4" stroke-linecap="round" fill="none"/>
    <ellipse cx="58" cy="66" rx="24" ry="18" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="${shade(p.A, -0.2)}" stroke="${p.k}" stroke-width=".8">${[[52, 60, 5], [64, 66, 6], [56, 74, 4], [70, 58, 4]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.7}"/>`).join('')}</g>`}
    <path d="M42 80 v10 M52 82 v10 M66 82 v10 M76 78 v10" stroke="${p.k}" stroke-width="6" stroke-linecap="round"/>
    <path d="M42 80 v10 M52 82 v10 M66 82 v10 M76 78 v10" stroke="${p.sil ? p.k : p.A}" stroke-width="3.4" stroke-linecap="round"/>
    <ellipse cx="32" cy="46" rx="20" ry="17" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M16 34 Q8 46 14 56 Q20 50 22 40 Z M44 30 Q54 36 52 48 Q46 44 40 36 Z" fill="${p.b}" stroke="${p.k}" stroke-width="2"/>
    <ellipse cx="24" cy="54" rx="8" ry="6" fill="${p.b}" stroke="${p.k}" stroke-width="1.6"/>
    <ellipse cx="20" cy="51" rx="3" ry="2.2" fill="${p.k}"/>
    ${eye(p, 28, 42, 3)}${eye(p, 40, 42, 3)}${blush(p, 40, 52)}
    ${p.sil ? '' : `<path d="M24 58 q4 6 8 0" fill="#ff8fa0" stroke="${p.k}" stroke-width="1.2"/>`}
    ${shine(p, 30, 36, 6, 3)}`,
  gargoylet: (p) => `
    <path d="M30 48 Q6 30 4 54 Q14 50 18 60 Q22 52 30 58 Z M70 48 Q94 30 96 54 Q86 50 82 60 Q78 52 70 58 Z" fill="${p.b}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M8 50 L24 54 M92 50 L76 54" stroke="${p.k}" stroke-width="1.2" opacity=".6"/>`}
    <rect x="22" y="84" width="56" height="10" rx="2" fill="${D(p, '#9aa1ab')}" stroke="${p.k}" stroke-width="2.2"/>
    <path d="M32 84 Q28 58 50 54 Q72 58 68 84 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M36 84 q2 -8 8 -6 M64 84 q-2 -8 -8 -6" stroke="${p.k}" stroke-width="2" fill="none"/>
    <circle cx="50" cy="40" r="18" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M36 28 L30 10 L42 24 M64 28 L70 10 L58 24" fill="${p.a}" stroke="${p.k}" stroke-width="2.4" stroke-linejoin="round"/>
    ${p.sil ? '' : `<path d="M38 32 l8 3 M62 32 l-8 3" stroke="${p.k}" stroke-width="2" stroke-linecap="round"/><path d="M40 70 l4 4 l-2 4 M60 66 l-3 6" stroke="${shade(p.A, -0.35)}" stroke-width="1.2" fill="none"/>`}
    ${eye(p, 43, 39, 3.2)}${eye(p, 57, 39, 3.2)}
    <path d="M42 48 Q50 54 58 48" stroke="${p.k}" stroke-width="2" fill="none"/>
    ${p.sil ? '' : `<path d="M45 49 l1 3 l1 -2.4 M53 49 l1 2.4 l1 -3" fill="#fff" stroke="${p.k}" stroke-width=".8"/>`}
    ${p.sil ? '' : `<circle cx="84" cy="14" r="7" fill="#fff4c2" opacity=".8"/>`}
    ${shine(p, 42, 30, 6, 3)}`,

  // ---------------------------------------------------------------- Steel
  rivetbug: (p) => `
    <path d="M28 76 l-10 10 M38 82 l-6 12 M62 82 l6 12 M72 76 l10 10" stroke="${p.k}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="50" cy="32" r="13" fill="${D(p, '#3b3f4a')}" stroke="${p.k}" ${S}/>
    <path d="M42 22 Q36 10 30 12 M58 22 Q64 10 70 12" stroke="${p.k}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="30" cy="12" r="3" fill="${p.b}" stroke="${p.k}" stroke-width="1.4"/><circle cx="70" cy="12" r="3" fill="${p.b}" stroke="${p.k}" stroke-width="1.4"/>
    <ellipse cx="50" cy="62" rx="30" ry="26" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M50 36 V88" stroke="${p.k}" stroke-width="2"/>
    ${p.sil ? '' : `<g fill="${p.B}" stroke="${p.k}" stroke-width="1">${[[34, 50], [30, 64], [36, 78], [66, 50], [70, 64], [64, 78], [44, 42], [56, 42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g><path d="M28 56 h16 M56 56 h16 M30 72 h14 M56 72 h14" stroke="${shade(p.A, -0.35)}" stroke-width="1.2"/>`}
    ${eye(p, 45, 32, 2.6)}${eye(p, 55, 32, 2.6)}
    ${shine(p, 38, 50, 8, 4)}${shine(p, 62, 50, 8, 4, 25)}`,
  lampcrane: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="92" rx="30" ry="5" fill="#7fb3d0" opacity=".55"/>`}
    <path d="M48 66 L46 94 M56 66 L58 80 L50 82" stroke="${D(p, '#3c4b57')}" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="M30 56 Q36 40 58 44 Q80 48 84 62 Q70 70 52 68 Q34 68 30 56 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M44 52 Q58 50 74 58 M46 60 Q60 58 72 64" stroke="${shade(p.A, -0.3)}" stroke-width="1.4" fill="none"/><g fill="${shade(p.A, 0.4)}">${[[40, 54], [60, 50], [70, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4"/>`).join('')}</g>`}
    <path d="M36 50 Q30 34 36 22" stroke="${p.k}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M36 50 Q30 34 36 22" stroke="${p.sil ? p.k : p.A}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    ${glow(p, 38, 18, 16, '#ffe28a', 0.45)}
    <path d="M28 18 Q38 6 48 18 Z" fill="${D(p, '#3c4b57')}" stroke="${p.k}" stroke-width="2"/>
    <rect x="31" y="18" width="14" height="9" rx="2" fill="${p.b}" stroke="${p.k}" stroke-width="2"/>
    <path d="M45 22 L58 24 L45 26 Z" fill="${D(p, '#f2b54a')}" stroke="${p.k}" stroke-width="1.4"/>
    ${eye(p, 38, 22, 2.2)}
    ${shine(p, 48, 52, 7, 3)}`,
  girderling: (p) => `
    <path d="M70 70 L92 58 L88 70 L96 72 L74 82" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M74 72 L86 66 M78 78 L90 72" stroke="${p.k}" stroke-width="1.2"/>`}
    <path d="M42 46 L18 22 L22 40 L10 40 L34 58 Z" fill="${p.b}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M20 26 L32 50 M14 40 L30 52 M24 38 L28 30" stroke="${p.k}" stroke-width="1.2"/>`}
    <rect x="30" y="50" width="44" height="32" rx="6" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M34 54 L46 78 L58 54 L70 78" stroke="${shade(p.A, -0.35)}" stroke-width="2" fill="none"/><g fill="${p.B}" stroke="${p.k}" stroke-width=".8">${[[34, 54], [46, 78], [58, 54], [70, 78], [70, 54], [34, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/>`).join('')}</g>`}
    <path d="M36 82 v10 h6 M64 82 v10 h6" stroke="${p.k}" stroke-width="5" stroke-linecap="round" fill="none"/>
    <path d="M36 82 v10 h6 M64 82 v10 h6" stroke="${p.sil ? p.k : p.A}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    <rect x="50" y="22" width="30" height="24" rx="7" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M56 22 L54 12 L62 20 M72 22 L76 12 L76 22" fill="${p.b}" stroke="${p.k}" stroke-width="2" stroke-linejoin="round"/>
    ${eye(p, 60, 32, 2.8)}${eye(p, 72, 32, 2.8)}
    <path d="M60 40 h14" stroke="${p.k}" stroke-width="2" stroke-linecap="round"/>
    ${p.sil ? '' : `<path d="M63 40 v2 M67 40 v2 M71 40 v2" stroke="#fff" stroke-width="1.4"/>`}
    ${shine(p, 58, 26, 5, 2.5)}`,

  // ---------------------------------------------------------------- Spark
  sparkfly: (p) => `
    ${glow(p, 50, 70, 24, '#fff27a', 0.5)}
    <path d="M44 40 Q20 18 14 34 Q18 48 42 48 Z M56 40 Q80 18 86 34 Q82 48 58 48 Z" fill="${D(p, '#e8f3ff')}" stroke="${p.k}" stroke-width="2.2" opacity="${p.sil ? 1 : 0.85}"/>
    ${p.sil ? '' : `<path d="M20 32 Q30 36 40 44 M80 32 Q70 36 60 44" stroke="#9fb7d9" stroke-width="1.2" fill="none"/>`}
    <ellipse cx="50" cy="70" rx="13" ry="17" fill="${p.b}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M38 66 h24 M39 74 h22" stroke="${shade(p.B, -0.3)}" stroke-width="1.4"/>`}
    <ellipse cx="50" cy="46" rx="12" ry="11" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M44 36 Q40 24 34 22 M56 36 Q60 24 66 22" stroke="${p.k}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    ${p.sil ? '' : `<circle cx="34" cy="22" r="2.4" fill="#fff27a" stroke="${p.k}" stroke-width="1"/><circle cx="66" cy="22" r="2.4" fill="#fff27a" stroke="${p.k}" stroke-width="1"/>`}
    ${eye(p, 45, 46, 2.8)}${eye(p, 55, 46, 2.8)}${smile(p, 50, 51, 5)}
    ${p.sil ? '' : `${bolt(28, 70, 0.7, '#fff27a', p.k)}${bolt(74, 66, 0.6, '#fff27a', p.k)}`}`,
  volterret: (p) => `
    <path d="M72 70 Q90 72 90 56 Q90 44 80 44" stroke="${p.k}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M72 70 Q90 72 90 56 Q90 44 80 44" stroke="${D(p, '#3b3f4a')}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <rect x="72" y="36" width="12" height="10" rx="2" fill="${D(p, '#3b3f4a')}" stroke="${p.k}" stroke-width="2"/>
    <path d="M75 36 v-6 M81 36 v-6" stroke="${D(p, '#d9b65a')}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M18 70 Q16 50 40 48 Q64 46 76 62 Q78 80 56 82 L30 82 Q18 82 18 70 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M24 72 Q40 66 70 70 Q60 80 40 80 Q26 80 24 72 Z" fill="${p.b}"/>
    <path d="M28 82 v8 M40 82 v8 M58 82 v8 M68 80 v8" stroke="${p.k}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="28" cy="46" r="15" fill="${p.a}" stroke="${p.k}" ${S}/>
    <circle cx="18" cy="34" r="5" fill="${p.a}" stroke="${p.k}" stroke-width="2"/><circle cx="36" cy="32" r="5" fill="${p.a}" stroke="${p.k}" stroke-width="2"/>
    ${p.sil ? '' : `<path d="M16 44 Q22 38 28 44 Q34 38 40 44 L38 50 Q28 46 18 50 Z" fill="${shade(p.A, -0.35)}" opacity=".7"/>`}
    ${eye(p, 22, 44, 2.6)}${eye(p, 34, 44, 2.6)}
    <circle cx="28" cy="52" r="2.4" fill="${D(p, '#ff8fa0')}" stroke="${p.k}" stroke-width="1"/>
    ${p.sil ? '' : `${bolt(54, 22, 0.7, '#fff27a', p.k)}<path d="M60 52 l4 -6 M48 50 l2 -6" stroke="#fff27a" stroke-width="1.6" stroke-linecap="round"/>`}`,
  stormkit: (p) => `
    ${p.sil ? '' : `<path d="M60 8 q8 -8 16 -2 q8 -6 14 2 q6 0 6 6 H58 q-4 -6 2 -6 Z" fill="#cfd6e6" stroke="${p.k}" stroke-width="1.4"/>${bolt(78, 16, 0.55, '#fff27a', p.k)}`}
    <path d="M66 66 L88 44 L80 44 L94 26 L72 46 L80 46 L62 62 Z" fill="${p.b}" stroke="${p.k}" ${S}/>
    <ellipse cx="46" cy="70" rx="22" ry="16" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M34 82 v10 M44 84 v10 M54 84 v10 M62 80 v10" stroke="${p.k}" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M18 46 Q18 28 34 26 Q50 28 50 46 Q48 60 34 60 Q20 60 18 46 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M20 34 L16 12 L30 26 M48 34 L52 12 L38 26" fill="${p.a}" stroke="${p.k}" stroke-width="2.4" stroke-linejoin="round"/>
    ${p.sil ? '' : `<path d="M20 30 L18 18 L26 26 M48 30 L50 18 L42 26" fill="#fff"/>`}
    <path d="M24 50 Q34 62 44 50 Q40 58 34 58 Q28 58 24 50 Z" fill="${p.b}"/>
    ${eye(p, 28, 42, 2.8)}${eye(p, 40, 42, 2.8)}
    <circle cx="34" cy="51" r="2.2" fill="${p.k}"/>
    ${blush(p, 22, 50)}${blush(p, 46, 50)}
    ${shine(p, 40, 64, 7, 3.5)}`,

  // ---------------------------------------------------------------- Ember
  candlewick: (p) => `
    ${glow(p, 50, 24, 20, '#ffcf5a', 0.45)}
    <ellipse cx="50" cy="90" rx="26" ry="6" fill="${D(p, '#c9a46a')}" stroke="${p.k}" stroke-width="2"/>
    <path d="M32 40 L32 86 Q50 92 68 86 L68 40 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <ellipse cx="50" cy="40" rx="18" ry="5" fill="${D(p, shade(p.A, 0.35))}" stroke="${p.k}" stroke-width="2"/>
    ${p.sil ? '' : `<path d="M34 42 q2 10 -1 16 q4 0 4 -10 M62 42 q0 8 3 12 q2 -6 0 -12" fill="${shade(p.A, 0.4)}" stroke="${p.k}" stroke-width="1.2"/>`}
    <path d="M50 38 V30" stroke="${p.k}" stroke-width="2"/>
    ${flame(50, 30, 1, p.sil ? p.k : '#ff9a3c', p.sil ? p.k : '#fff1a8', p.k)}
    ${eye(p, 43, 60, 3)}${eye(p, 57, 60, 3)}${smile(p, 50, 67, 6)}${blush(p, 38, 67)}${blush(p, 62, 67)}
    ${shine(p, 38, 54, 3, 8, 0)}`,
  grillbit: (p) => `
    <path d="M36 70 L26 94 M64 70 L74 94 M50 72 V94" stroke="${p.k}" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M18 46 Q18 76 50 76 Q82 76 82 46 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M22 54 Q50 62 78 54" stroke="#6a6262" stroke-width="1.4" fill="none"/>`}
    <path d="M14 44 h72" stroke="${p.k}" stroke-width="4" stroke-linecap="round"/>
    ${p.sil ? '' : `<path d="M14 44 h72" stroke="#c9c2bc" stroke-width="2" stroke-linecap="round"/><g stroke="#c9c2bc" stroke-width="1.6">${[24, 34, 44, 56, 66, 76].map((x) => `<path d="M${x} 40 v8"/>`).join('')}</g>`}
    ${p.sil ? '' : `<g fill="#ff7b3a" stroke="${p.k}" stroke-width="1">${[[30, 40], [44, 38], [58, 40], [70, 38]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3"/>`).join('')}</g>`}
    ${p.sil ? '' : `<path d="M34 30 q-4 -8 2 -14 M50 28 q-4 -8 2 -16 M66 30 q-4 -8 2 -14" stroke="#b9b2ad" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/>`}
    <circle cx="40" cy="60" r="6" fill="${D(p, '#fff8e6')}" stroke="${p.k}" stroke-width="1.6"/><circle cx="60" cy="60" r="6" fill="${D(p, '#fff8e6')}" stroke="${p.k}" stroke-width="1.6"/>
    ${eye(p, 40, 60, 3)}${eye(p, 60, 60, 3)}
    ${smile(p, 50, 67, 7)}
    ${shine(p, 30, 54, 6, 3)}`,
  kilnfox: (p) => `
    <path d="M66 70 Q92 68 92 46 Q86 56 72 58 Z" fill="${p.b}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M84 52 l-4 6 l4 2" stroke="#ff7b3a" stroke-width="1.6" fill="none"/>`}
    <ellipse cx="50" cy="70" rx="22" ry="16" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M40 62 l4 6 l-3 6 M56 64 l-2 6 l4 4" stroke="#ffcf5a" stroke-width="2" fill="none" stroke-linecap="round"/>`}
    <path d="M36 82 v10 M46 84 v10 M56 84 v10 M64 80 v10" stroke="${p.k}" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M14 44 Q22 24 40 26 Q54 30 52 46 Q46 58 32 58 Q20 58 14 44 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M22 32 L20 12 L34 26 M46 32 L52 14 L38 26" fill="${p.a}" stroke="${p.k}" stroke-width="2.4" stroke-linejoin="round"/>
    ${p.sil ? '' : `<path d="M24 28 L22 18 L30 26" fill="#ffcf5a"/><path d="M28 40 l3 4 M44 38 l-2 5" stroke="#ffcf5a" stroke-width="1.8" stroke-linecap="round"/>`}
    <path d="M14 46 Q22 54 30 52 Q22 58 14 46 Z" fill="${p.b}"/>
    ${eye(p, 30, 40, 2.8)}${eye(p, 42, 40, 2.8)}
    <circle cx="15" cy="46" r="2.2" fill="${p.k}"/>
    ${p.sil ? '' : `${flame(84, 32, 0.45, '#ff9a3c', '#fff1a8', p.k)}${flame(64, 20, 0.35, '#ff9a3c', '#fff1a8', p.k)}`}
    ${shine(p, 30, 32, 6, 3)}`,

  // ---------------------------------------------------------------- Frost
  snowcone: (p) => `
    <path d="M30 52 L50 94 L70 52 Z" fill="${D(p, '#f2d6a2')}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M34 60 L62 60 M38 70 L58 70 M42 80 L54 80 M36 56 L56 88 M64 56 L44 88" stroke="#c9a46a" stroke-width="1.2"/>`}
    <path d="M24 52 Q20 34 34 30 Q38 14 54 16 Q70 16 70 32 Q84 36 76 52 Z" fill="${p.b}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M30 46 Q44 32 62 40 Q70 30 74 44 L74 50 L28 50 Z" fill="${p.A}" opacity=".75"/>`}
    ${p.sil ? '' : `<g stroke-width="2.4" stroke-linecap="round">${[[36, 26, '#ff6a6a'], [56, 22, '#ffd23a'], [64, 30, '#5fb7e8'], [46, 20, '#6cc35a'], [40, 34, '#9b6bd6']].map(([x, y, c]) => `<path d="M${x} ${y} l3 1.4" stroke="${c}"/>`).join('')}</g>`}
    ${eye(p, 42, 42, 3)}${eye(p, 58, 42, 3)}${smile(p, 50, 47, 6)}${blush(p, 36, 47)}${blush(p, 64, 47)}
    ${p.sil ? '' : `${flake(16, 22, 4, '#7ccfe0')}${flake(86, 64, 3.4, '#7ccfe0')}`}
    ${shine(p, 40, 28, 7, 3)}`,
  rimefern: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="90" rx="22" ry="5" fill="#cfe7ef" opacity=".8"/>`}
    <path d="M50 92 Q48 60 50 30" stroke="${p.k}" stroke-width="3" fill="none"/>
    ${[[-1, 76, 26], [1, 70, 26], [-1, 60, 22], [1, 54, 22], [-1, 44, 16], [1, 38, 16]].map(([d, y, len]) => `<path d="M50 ${y} Q${50 + d * len * 0.6} ${y - 10} ${50 + d * len} ${y - 4} Q${50 + d * len * 0.5} ${y + 2} 50 ${y} Z" fill="${p.a}" stroke="${p.k}" stroke-width="2" stroke-linejoin="round"/>`).join('')}
    ${p.sil ? '' : `<g stroke="#fff" stroke-width="1" opacity=".8">${[[-1, 76, 26], [1, 70, 26], [-1, 60, 22], [1, 54, 22]].map(([d, y, len]) => `<path d="M50 ${y} Q${50 + d * len * 0.5} ${y - 6} ${50 + d * len * 0.9} ${y - 4}"/>`).join('')}</g>`}
    <circle cx="50" cy="24" r="13" fill="${p.b}" stroke="${p.k}" ${S}/>
    <path d="M42 14 Q50 2 58 14" fill="${p.a}" stroke="${p.k}" stroke-width="2"/>
    ${eye(p, 45, 24, 2.6)}${eye(p, 55, 24, 2.6)}${smile(p, 50, 29, 5)}
    ${p.sil ? '' : `${flake(20, 30, 4, '#7ccfe0')}${flake(82, 22, 3.4, '#7ccfe0')}${flake(84, 76, 3, '#7ccfe0')}`}
    ${shine(p, 44, 18, 4, 2)}`,
  floegrebe: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="88" rx="44" ry="8" fill="#9cc2d6" opacity=".6"/>`}
    <path d="M14 84 L24 74 L76 72 L88 82 L70 90 L28 92 Z" fill="${D(p, '#f2fbff')}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M24 74 L32 84 L76 72 M32 84 L28 92" stroke="#a9d8ea" stroke-width="1.4" fill="none"/>`}
    <path d="M28 70 Q26 50 50 48 Q76 48 80 66 Q74 74 54 74 Q34 76 28 70 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M44 58 Q60 54 74 64 Q60 68 46 66 Z" fill="${shade(p.A, -0.2)}" stroke="${p.k}" stroke-width="1"/>`}
    <path d="M34 54 Q28 36 36 26" stroke="${p.k}" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M34 54 Q28 36 36 26" stroke="${p.sil ? p.k : p.B}" stroke-width="6.6" fill="none" stroke-linecap="round"/>
    <circle cx="38" cy="22" r="11" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M40 12 Q48 4 52 12 Q46 10 42 16 Z" fill="${D(p, '#ffb627')}" stroke="${p.k}" stroke-width="1.4"/>
    <path d="M28 22 L16 25 L28 27 Z" fill="${D(p, '#3b3f4a')}" stroke="${p.k}" stroke-width="1.4"/>
    ${p.sil ? '' : `<circle cx="36" cy="20" r="4.2" fill="#e8403a"/>`}
    ${eye(p, 36, 20, 2.4)}
    ${p.sil ? '' : `${flake(80, 30, 4, '#7ccfe0')}${flake(66, 18, 3, '#7ccfe0')}`}
    ${shine(p, 52, 56, 8, 3)}`,

  // ---------------------------------------------------------------- Glow
  lumishroom: (p) => `
    ${glow(p, 50, 40, 34, '#c9fff0', 0.45)}
    <path d="M40 54 Q38 86 34 90 L66 90 Q62 86 60 54 Z" fill="${p.b}" stroke="${p.k}" ${S}/>
    <path d="M14 54 Q14 18 50 16 Q86 18 86 54 Q50 62 14 54 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="#d9fff4" stroke="${p.k}" stroke-width="1">${[[32, 34, 5], [52, 26, 6], [70, 38, 4.5], [44, 46, 3.5], [62, 48, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`}
    ${eye(p, 43, 70, 3)}${eye(p, 57, 70, 3)}${smile(p, 50, 76, 5)}${blush(p, 39, 77)}${blush(p, 61, 77)}
    ${p.sil ? '' : `<g fill="#d9fff4">${[[16, 72, 2], [86, 70, 1.6], [24, 16, 1.4], [80, 14, 1.8], [92, 40, 1.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`}
    ${shine(p, 34, 28, 9, 4)}`,
  prismpup: (p) => `
    ${p.sil ? '' : `<g opacity=".55">${['#ff6a6a', '#ffb627', '#ffe14a', '#6cc35a', '#5fb7e8', '#9b6bd6'].map((c, i) => `<path d="M54 52 L96 ${30 + i * 5} L96 ${35 + i * 5} Z" fill="${c}"/>`).join('')}</g>`}
    <path d="M70 62 Q84 52 82 40" stroke="${p.k}" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M70 62 Q84 52 82 40" stroke="${p.sil ? p.k : p.A}" stroke-width="3.4" stroke-linecap="round" fill="none"/>
    <ellipse cx="52" cy="68" rx="22" ry="16" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M38 80 v10 M48 82 v10 M60 82 v10 M68 78 v10" stroke="${p.k}" stroke-width="6" stroke-linecap="round"/>
    <path d="M38 80 v10 M48 82 v10 M60 82 v10 M68 78 v10" stroke="${p.sil ? p.k : p.A}" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="34" cy="44" r="17" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M20 34 Q10 46 16 58 Q22 50 24 40 Z M48 34 Q58 46 52 58 Q46 50 44 40 Z" fill="${p.b}" stroke="${p.k}" stroke-width="2"/>
    ${eye(p, 28, 42, 3)}${eye(p, 40, 42, 3)}
    <ellipse cx="34" cy="50" rx="3" ry="2.2" fill="${p.k}"/>
    ${smile(p, 34, 53, 5)}${blush(p, 24, 50)}${blush(p, 44, 50)}
    <path d="M24 60 Q34 64 44 60" stroke="${D(p, '#e8403a')}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M34 62 L28 72 L40 72 Z" fill="${p.b}" stroke="${p.k}" stroke-width="1.8" stroke-linejoin="round"/>
    ${p.sil ? '' : `<path d="M34 62 L34 72 M34 62 L30 72" stroke="#fff" stroke-width="1"/>`}
    ${shine(p, 30, 36, 6, 3)}`,

  // ---------------------------------------------------------------- Shade
  duskcat: (p) => `
    <path d="M70 80 Q94 76 88 52 Q84 44 78 50 Q84 62 70 70 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M28 92 Q22 66 36 56 Q50 48 64 56 Q78 66 72 92 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M36 92 v-6 M46 92 v-4 M56 92 v-4 M64 92 v-6" stroke="${p.k}" stroke-width="1.8"/>
    <circle cx="50" cy="40" r="20" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M32 32 L30 12 L44 24 M68 32 L70 12 L56 24" fill="${p.a}" stroke="${p.k}" stroke-width="2.4" stroke-linejoin="round"/>
    ${p.sil ? '' : `<path d="M33 28 L32 18 L40 25 M67 28 L68 18 L60 25" fill="#8a7ab8"/>`}
    ${p.sil ? '' : `<ellipse cx="41" cy="40" rx="6" ry="6.5" fill="${p.B}"/><ellipse cx="59" cy="40" rx="6" ry="6.5" fill="${p.B}"/><ellipse cx="41" cy="40" rx="1.8" ry="5" fill="${p.k}"/><ellipse cx="59" cy="40" rx="1.8" ry="5" fill="${p.k}"/><circle cx="39" cy="37" r="1.4" fill="#fff"/><circle cx="57" cy="37" r="1.4" fill="#fff"/>`}
    <path d="M48 48 L50 50 L52 48 Z" fill="${D(p, '#ff8fa0')}" stroke="${p.k}" stroke-width="1"/>
    ${p.sil ? '' : `<path d="M46 52 Q50 55 54 52 M28 46 h-10 M28 50 l-9 3 M72 46 h10 M72 50 l9 3" stroke="#c9bff0" stroke-width="1.1" fill="none"/>`}
    ${p.sil ? '' : `<circle cx="84" cy="16" r="7" fill="#fff4c2"/>`}
    ${shine(p, 40, 28, 6, 2.6)}`,
  bootling: (p) => `
    ${p.sil ? '' : `<path d="M14 92 q10 -4 18 0 q10 4 18 0" stroke="${p.k}" stroke-width="1.2" fill="none" opacity=".35"/>`}
    <path d="M32 18 L64 18 L64 62 Q86 64 88 80 L88 90 L28 90 L28 70 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M28 84 H88 V92 H28 Z" fill="${D(p, '#3b2a1e')}" stroke="${p.k}" stroke-width="2.2"/>
    <path d="M30 18 H66 V26 H30 Z" fill="${p.b}" stroke="${p.k}" stroke-width="2.2"/>
    ${p.sil ? '' : `<g stroke="${p.k}" stroke-width="1.4">${[34, 42, 50].map((y) => `<path d="M58 ${y} l8 2 M58 ${y + 2} l8 -2"/>`).join('')}</g><path d="M66 36 Q80 26 76 16 M66 38 Q86 40 86 28" stroke="${p.B}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M66 36 Q80 26 76 16 M66 38 Q86 40 86 28" stroke="${p.k}" stroke-width=".8" fill="none"/>`}
    ${p.sil ? '' : `<path d="M34 30 Q40 50 34 70" stroke="${shade(p.A, 0.3)}" stroke-width="2.4" fill="none" opacity=".6"/>`}
    ${eye(p, 40, 46, 3.2)}${eye(p, 52, 46, 3.2)}
    ${p.sil ? '' : `<path d="M41 54 Q46 58 51 54" stroke="${p.k}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`}
    ${blush(p, 36, 54)}${blush(p, 56, 54)}
    ${p.sil ? '' : `<path d="M8 40 q4 -6 8 0 q4 6 8 0" stroke="#8a7ab8" stroke-width="1.4" fill="none" opacity=".6"/>`}`,

  // ---------------------------------------------------------------- Tide & Leaf
  fizzfin: (p) => `
    ${p.sil ? '' : `<g fill="#fff" stroke="${p.A}" stroke-width="1.2" opacity=".85">${[[20, 30, 4], [28, 18, 3], [16, 52, 2.6], [80, 22, 3.4], [86, 40, 2.4], [74, 10, 2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`}
    <path d="M72 58 L94 42 L90 60 L94 78 Z" fill="${p.b}" stroke="${p.k}" ${S}/>
    <ellipse cx="48" cy="60" rx="30" ry="22" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M40 38 Q50 22 62 40 Z M40 80 Q48 92 58 80 Z" fill="${p.b}" stroke="${p.k}" stroke-width="2.2"/>
    ${p.sil ? '' : `<g fill="#fff" opacity=".55">${[[56, 54, 3], [64, 64, 2.4], [52, 70, 2], [66, 50, 1.6], [44, 72, 1.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`}
    ${eye(p, 34, 54, 4)}
    <path d="M22 64 Q26 68 30 64" stroke="${p.k}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    ${blush(p, 38, 64)}
    ${shine(p, 40, 46, 9, 4)}`,
  cloverlamb: (p) => `
    <path d="M32 78 v14 M44 80 v14 M58 80 v14 M70 78 v14" stroke="${D(p, '#5a4a3a')}" stroke-width="5" stroke-linecap="round"/>
    <g>${[[30, 56, 14], [46, 48, 15], [62, 50, 14], [74, 62, 12], [56, 70, 15], [38, 70, 14], [24, 66, 10]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.a}" stroke="${p.k}" stroke-width="2.2"/>`).join('')}</g>
    ${p.sil ? '' : `<g fill="${shade(p.A, -0.25)}">${[[40, 56], [60, 60], [50, 72], [70, 56]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle cx="-2.4" cy="-1.6" r="2.6"/><circle cx="2.4" cy="-1.6" r="2.6"/><circle cx="0" cy="2.4" r="2.6"/></g>`).join('')}</g>`}
    <ellipse cx="22" cy="48" rx="14" ry="13" fill="${p.b}" stroke="${p.k}" ${S}/>
    <path d="M10 40 Q0 40 2 48 Q8 48 12 44 Z M34 40 Q42 36 42 44 Q36 46 32 44 Z" fill="${p.b}" stroke="${p.k}" stroke-width="2"/>
    ${p.sil ? '' : `<g transform="translate(22 34)" fill="#4f9a45" stroke="${p.k}" stroke-width=".8"><circle cx="-3" cy="-2" r="3"/><circle cx="3" cy="-2" r="3"/><circle cx="-3" cy="3" r="3"/><circle cx="3" cy="3" r="3"/></g>`}
    ${eye(p, 17, 48, 2.6)}${eye(p, 27, 48, 2.6)}
    ${smile(p, 22, 54, 5)}${blush(p, 13, 54)}${blush(p, 31, 54)}
    ${shine(p, 44, 40, 7, 3)}`,
};

/** Idle motions for wave 4 (merged into IDLE in creatures.ts). */
export const WAVE4_MOTIONS: Record<string, string[]> = {
  flap: ['gustowl', 'sparkfly', 'gargoylet'],
  float: ['kitewisp', 'lumishroom', 'fizzfin'],
  sway: ['breezeling', 'rimefern', 'candlewick', 'lampcrane', 'bootling'],
  hop: ['burrowbun', 'pebblepup', 'cloverlamb', 'prismpup', 'snowcone', 'volterret', 'stormkit'],
  skitter: ['dunebeetle', 'rivetbug', 'kilnfox', 'duskcat'],
  creep: ['cobblecub', 'potholer', 'girderling', 'grillbit'],
  swim: ['floegrebe'],
};
