/** Wave 3 Lingerlings: commons, rares, ultra rares, legendaries and evolved forms. Original SVG art. */
import { eye, shine, blush, glow, shade, S, type Draw, type P } from './kit';

const star = (x: number, y: number, r: number, fill: string, stroke = 'none') =>
  `<path d="M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28} Z" fill="${fill}" stroke="${stroke}" stroke-width=".8"/>`;
const rays = (p: P, cx: number, cy: number, r: number, color: string, n = 12) => p.sil ? '' :
  `<g opacity=".35">${Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const a2 = a + Math.PI / n / 1.6; return `<path d="M${cx} ${cy} L${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)} L${(cx + Math.cos(a2) * r).toFixed(1)} ${(cy + Math.sin(a2) * r).toFixed(1)} Z" fill="${color}"/>`; }).join('')}</g>`;

export const WAVE3: Record<string, Draw> = {
  // ---------------------------------------------------------------- commons
  postling: (p) => `
    <path d="M60 58 L92 50 L88 62 L96 66 L64 70 Z" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M64 60 L88 55 M66 66 L90 64" stroke="${shade(p.B, -0.3)}" stroke-width="1"/>`}
    <ellipse cx="50" cy="62" rx="24" ry="18" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M30 56 L50 70 L70 56" fill="none" stroke="${p.k}" stroke-width="2"/>
    ${p.sil ? '' : `<path d="M30 56 L50 70 L70 56 Z" fill="${shade(p.A, 0.25)}" opacity=".7"/><rect x="58" y="64" width="9" height="7" fill="#e86b5a" stroke="${p.k}" stroke-width="1"/>`}
    <circle cx="34" cy="38" r="13" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M30 46 Q34 52 42 48" stroke="#7fbfa8" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/>`}
    <path d="M22 38 L12 41 L22 43 Z" fill="${p.sil ? p.k : '#e0a34a'}" stroke="${p.k}" stroke-width="1.8"/>
    ${eye(p, 30, 35, 2.8)}
    <path d="M44 80 l-3 12 M56 80 l3 12" stroke="${p.sil ? p.k : '#d9705a'}" stroke-width="3" stroke-linecap="round"/>
    ${shine(p, 44, 54, 8, 4, -15)}`,
  flyerling: (p) => `
    <path d="M30 22 L76 16 L80 70 L60 66 L40 76 L26 68 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M30 22 L26 68 L40 76" fill="${shade(p.A, -0.12)}" opacity=".6"/>
      <text x="53" y="31" font-size="8" font-weight="900" font-family="system-ui,sans-serif" text-anchor="middle" fill="#c03a2b">LOST</text>
      <circle cx="53" cy="44" r="9" fill="#fff" stroke="${p.k}" stroke-width="1.2"/><path d="M47 40 l2 -5 l3 4 M59 40 l-2 -5 l-3 4" stroke="${p.k}" stroke-width="1.2" fill="none"/><circle cx="50" cy="44" r="1" fill="${p.k}"/><circle cx="56" cy="44" r="1" fill="${p.k}"/>
      <g stroke="${p.k}" stroke-width=".8" opacity=".5"><path d="M38 58 h30 M38 62 h22"/></g>
      <g stroke="${p.k}" stroke-width="1" opacity=".55"><path d="M34 68 v6 M40 70 v6 M46 68 v6"/></g>
      <circle cx="53" cy="18" r="2.4" fill="#d24a3b" stroke="${p.k}" stroke-width="1"/>`}
    ${eye(p, 40, 62, 2.4)}${eye(p, 66, 60, 2.4)}
    ${p.sil ? '' : `<path d="M10 30 q8 -4 14 2 M84 44 q8 -6 12 0 M14 54 q6 -4 10 0" stroke="${p.k}" stroke-width="1.4" fill="none" opacity=".6"/>`}`,
  bottlecrab: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="88" rx="40" ry="6" fill="#e9d8a8" opacity=".8"/>`}
    <path d="M40 30 Q40 20 50 18 L70 16 Q80 16 84 26 L88 56 Q88 70 74 72 L50 74 Q36 74 36 60 Z" fill="${p.sil ? p.k : `url(#gb-${p.u})`}" stroke="${p.k}" ${S} opacity="${p.sil ? 1 : 0.9}"/>
    <rect x="62" y="8" width="12" height="10" rx="2" fill="${p.sil ? p.k : '#a7774a'}" stroke="${p.k}" stroke-width="1.8"/>
    ${p.sil ? '' : `<path d="M48 26 Q46 46 50 66" stroke="#fff" stroke-width="3" opacity=".6" fill="none"/><rect x="56" y="34" width="20" height="14" rx="1" fill="#fff8e6" stroke="${p.k}" stroke-width="1" transform="rotate(-8 66 41)"/><path d="M59 39 h14 M59 43 h10" stroke="${p.k}" stroke-width=".8" opacity=".5" transform="rotate(-8 66 41)"/>`}
    <ellipse cx="38" cy="70" rx="15" ry="11" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M24 64 Q12 56 14 46 Q22 48 26 56 Z M24 70 Q8 72 8 82 Q18 82 26 76" fill="${p.a}" stroke="${p.k}" stroke-width="2.2"/>
    <path d="M30 80 l-6 10 M38 82 l-2 10 M46 80 l4 10" stroke="${p.k}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M34 60 L32 50 M42 60 L44 50" stroke="${p.k}" stroke-width="2"/>
    ${eye(p, 32, 49, 2.6)}${eye(p, 44, 49, 2.6)}${shine(p, 34, 66, 4, 2)}`,
  padtoad: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="88" rx="38" ry="6" fill="#9cc2cb" opacity=".7"/>`}
    <path d="M50 8 Q50 50 50 52" stroke="${p.k}" stroke-width="2.4"/>
    <path d="M14 30 Q50 4 86 30 Q74 26 66 30 Q58 24 50 30 Q42 24 34 30 Q26 26 14 30 Z" fill="${p.sil ? p.k : '#4f9a45'}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M50 12 L50 28 M30 22 L48 28 M70 22 L52 28" stroke="#8cc678" stroke-width="1.4"/>`}
    <ellipse cx="50" cy="70" rx="28" ry="18" fill="${p.a}" stroke="${p.k}" ${S}/>
    <ellipse cx="50" cy="76" rx="18" ry="10" fill="${p.sil ? p.k : p.b}"/>
    <circle cx="36" cy="54" r="8" fill="${p.a}" stroke="${p.k}" stroke-width="2.2"/><circle cx="64" cy="54" r="8" fill="${p.a}" stroke="${p.k}" stroke-width="2.2"/>
    ${eye(p, 36, 54, 4)}${eye(p, 64, 54, 4)}
    ${p.sil ? '' : `<path d="M40 70 Q50 76 60 70" stroke="${p.k}" stroke-width="2" fill="none"/>${blush(p, 30, 68)}${blush(p, 70, 68)}`}
    <path d="M22 82 q-6 6 -2 10 h10 M78 82 q6 6 2 10 h-10" fill="${p.a}" stroke="${p.k}" stroke-width="2"/>`,
  pinecub: (p) => `
    <ellipse cx="50" cy="66" rx="26" ry="24" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="${shade(p.A, -0.25)}" stroke="${p.k}" stroke-width="1">${Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 - (r % 2) }, (_, c) => `<path d="M${36 + c * 9 + (r % 2) * 4.5} ${52 + r * 9} q4.5 -6 9 0 q-4.5 4 -9 0"/>`).join('')).join('')}</g>`}
    <circle cx="50" cy="34" r="18" fill="${p.a}" stroke="${p.k}" ${S}/>
    <circle cx="36" cy="20" r="6" fill="${p.a}" stroke="${p.k}" stroke-width="2.2"/><circle cx="64" cy="20" r="6" fill="${p.a}" stroke="${p.k}" stroke-width="2.2"/>
    ${p.sil ? '' : `<circle cx="36" cy="20" r="3" fill="${p.B}"/><circle cx="64" cy="20" r="3" fill="${p.B}"/>`}
    <ellipse cx="50" cy="40" rx="9" ry="7" fill="${p.sil ? p.k : p.b}"/>
    <ellipse cx="50" cy="37" rx="3.4" ry="2.4" fill="${p.k}"/>
    ${eye(p, 43, 30, 2.8)}${eye(p, 57, 30, 2.8)}${blush(p, 38, 38)}${blush(p, 62, 38)}
    ${p.sil ? '' : `<path d="M47 43 q3 2 6 0" stroke="${p.k}" stroke-width="1.6" fill="none"/><path d="M70 20 q6 -10 14 -8 q-2 8 -14 8" fill="#5f8a3a" stroke="${p.k}" stroke-width="1.4"/><circle cx="74" cy="54" r="2.4" fill="#f2c14a" opacity=".9"/>`}
    <ellipse cx="34" cy="88" rx="8" ry="5" fill="${p.a}" stroke="${p.k}" stroke-width="2"/><ellipse cx="66" cy="88" rx="8" ry="5" fill="${p.a}" stroke="${p.k}" stroke-width="2"/>`,
  bollardsnail: (p) => `
    <path d="M8 84 Q20 70 40 72 L82 74 Q92 76 92 84 Z" fill="${p.sil ? p.k : '#b7c49a'}" stroke="${p.k}" ${S}/>
    <path d="M44 74 L48 20 Q60 14 72 20 L76 74 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M46 52 L74 52 L75 62 L45 62 Z M47 34 L73 34 L74 42 L46 42 Z" fill="${p.B}"/><path d="M50 22 L52 72" stroke="#fff" stroke-width="3" opacity=".55"/>`}
    <ellipse cx="60" cy="20" rx="12" ry="4" fill="${p.sil ? p.k : '#d8d8d2'}" stroke="${p.k}" stroke-width="2"/>
    ${p.sil ? '' : `<circle cx="60" cy="19" r="2.4" fill="#ffd36b"/>`}
    <path d="M20 74 Q16 60 22 54 M28 72 Q28 58 34 54" stroke="${p.k}" stroke-width="2.4" fill="none"/>
    ${eye(p, 22, 53, 2.6)}${eye(p, 34, 53, 2.6)}
    ${p.sil ? '' : `<path d="M14 80 q6 3 12 0" stroke="${p.k}" stroke-width="1.6" fill="none"/><path d="M92 86 q-30 4 -60 2" stroke="#fff" stroke-width="2" opacity=".5" fill="none"/>`}`,

  // ---------------------------------------------------------------- rares
  muralynx: (p) => `
    ${p.sil ? '' : `<rect x="4" y="10" width="92" height="80" fill="#f0e2c8" stroke="${p.k}" stroke-width="1.4" opacity=".7"/><g stroke="${p.k}" stroke-width=".8" opacity=".25"><path d="M4 30 H96 M4 50 H96 M4 70 H96 M30 10 V30 M60 30 V50 M24 50 V70 M70 70 V90"/></g>`}
    <path d="M24 82 Q16 56 32 46 L28 22 L42 38 L58 38 L72 22 L68 46 Q84 56 76 82 Q50 92 24 82 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M32 60 l8 4 M30 70 l8 2 M68 60 l-8 4 M70 70 l-8 2" stroke="${shade(p.A, -0.4)}" stroke-width="2.4" stroke-linecap="round"/><path d="M28 22 l-2 -8 M72 22 l2 -8" stroke="${p.k}" stroke-width="2"/>
      <path d="M38 48 q12 -6 24 0" stroke="${p.B}" stroke-width="3" fill="none"/><g fill="#e8508a"><circle cx="18" cy="86" r="3"/><circle cx="84" cy="88" r="3"/></g><g fill="#f2c14a"><circle cx="12" cy="76" r="2"/><circle cx="90" cy="78" r="2"/></g>`}
    <ellipse cx="50" cy="66" rx="9" ry="6" fill="${p.sil ? p.k : p.b}"/>
    <path d="M47 64 L50 67 L53 64 Z" fill="${p.k}"/>
    ${eye(p, 42, 54, 3.4)}${eye(p, 58, 54, 3.4)}
    ${p.sil ? '' : `<path d="M44 70 l-14 -2 M44 72 l-14 4 M56 70 l14 -2 M56 72 l14 4" stroke="${p.k}" stroke-width=".9" opacity=".7"/>`}`,
  wakeray: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="84" rx="46" ry="8" fill="#9cc7d6" opacity=".6"/><path d="M8 84 q10 -5 20 0 t20 0 t20 0 t20 0" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`}
    <path d="M50 30 Q30 30 6 52 Q30 50 40 62 Q50 72 60 62 Q70 50 94 52 Q70 30 50 30 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M20 48 Q36 44 44 54 M80 48 Q64 44 56 54" stroke="${p.B}" stroke-width="2.4" fill="none" opacity=".9"/><path d="M14 52 q4 3 8 1 M78 53 q4 2 8 -1" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`}
    <path d="M50 64 Q52 84 66 92" stroke="${p.k}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M42 32 Q40 22 44 18 M58 32 Q60 22 56 18" stroke="${p.k}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${eye(p, 43, 42, 2.6)}${eye(p, 57, 42, 2.6)}${shine(p, 40, 38, 8, 3, -10)}
    ${p.sil ? '' : `<path d="M46 50 q4 3 8 0" stroke="${p.k}" stroke-width="1.6" fill="none"/>`}`,
  escalapillar: (p) => `
    ${Array.from({ length: 6 }, (_, i) => { const x = 14 + i * 13, y = 78 - i * 9; return `<g><rect x="${x}" y="${y}" width="16" height="14" rx="3" fill="${p.a}" stroke="${p.k}" ${S}/>${p.sil ? '' : `<g stroke="${shade(p.A, -0.35)}" stroke-width="1">${[3, 6, 9, 12].map((d) => `<path d="M${x + 2} ${y + d} h12"/>`).join('')}</g><rect x="${x}" y="${y}" width="16" height="3" fill="${p.B}"/>`}<path d="M${x + 4} ${y + 14} v4 M${x + 12} ${y + 14} v4" stroke="${p.k}" stroke-width="2.2" stroke-linecap="round"/></g>`; }).join('')}
    <circle cx="90" cy="24" r="11" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M86 14 L82 4 M94 14 L98 4" stroke="${p.k}" stroke-width="2"/><circle cx="82" cy="4" r="2.4" fill="${p.sil ? p.k : p.B}"/><circle cx="98" cy="4" r="2.4" fill="${p.sil ? p.k : p.B}"/>
    ${eye(p, 86, 22, 2.4)}${eye(p, 94, 22, 2.4)}
    ${p.sil ? '' : `<path d="M86 29 q4 3 8 0" stroke="${p.k}" stroke-width="1.6" fill="none"/><path d="M6 94 L94 34" stroke="${p.k}" stroke-width="2" opacity=".35"/>`}`,

  // ---------------------------------------------------------------- ultra rares
  'stargazer-fawn': (p) => `
    ${glow(p, 50, 50, 44, '#8c9cff', 0.22)}
    ${p.sil ? '' : `<g>${[[14, 18, 2.6], [84, 14, 2.2], [90, 54, 1.8], [10, 60, 2]].map(([x, y, r]) => star(x, y, r * 2, '#fff6c8')).join('')}</g>`}
    <path d="M30 88 L32 64 M42 88 L42 66 M60 88 L60 66 M72 88 L70 64" stroke="${p.k}" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M24 66 Q22 48 40 46 L64 44 Q80 44 80 58 Q80 70 66 70 L36 72 Q26 72 24 66 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M64 46 Q66 28 76 22 Q88 20 88 30 Q86 40 76 44 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M74 22 Q68 10 72 4 M80 22 Q86 12 84 6" stroke="${p.k}" stroke-width="2" fill="none"/>
    <path d="M70 24 Q62 18 64 12 Q72 16 72 24" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="1.6"/>
    ${p.sil ? '' : `<g fill="#fff6c8">${[[34, 54], [42, 60], [50, 52], [58, 58], [66, 52], [46, 66], [38, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g><path d="M34 54 L42 60 L50 52 L58 58 L66 52" stroke="#fff6c8" stroke-width=".8" fill="none" opacity=".7"/>`}
    ${eye(p, 80, 30, 3)}
    ${p.sil ? '' : `<path d="M24 60 Q14 56 16 48 Q22 52 24 56" fill="${p.B}" stroke="${p.k}" stroke-width="1.4"/>`}`,
  'rooftop-griffin': (p) => `
    ${glow(p, 50, 50, 44, '#ffd6a0', 0.25)}
    <path d="M6 92 L22 72 L78 72 L94 92 Z" fill="${p.sil ? p.k : '#8e4b3a'}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g stroke="${p.k}" stroke-width=".9" opacity=".45">${Array.from({ length: 5 }, (_, i) => `<path d="M${10 + i * 4} ${88 - i * 4} H${90 - i * 4}"/>`).join('')}</g>`}
    <path d="M50 46 L12 20 Q16 44 28 56 Z" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    <path d="M50 46 L88 20 Q84 44 72 56 Z" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g stroke="${p.k}" stroke-width="1.4"><path d="M18 28 L42 48 M24 22 L30 38 M82 28 L58 48 M76 22 L70 38"/></g><g stroke="${p.k}" stroke-width="1.6"><path d="M20 20 V10 M16 12 H24 M80 20 V10 M76 12 H84"/></g>`}
    <rect x="36" y="44" width="28" height="30" rx="6" fill="${p.a}" stroke="${p.k}" ${S}/>
    <rect x="38" y="30" width="24" height="18" rx="5" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M58 38 L68 40 L58 44 Z" fill="${p.sil ? p.k : '#e0a34a'}" stroke="${p.k}" stroke-width="1.6"/>
    <path d="M44 30 L42 18 L48 26 L50 14 L54 26 L58 18 L56 30" fill="${p.sil ? p.k : '#c9cfd6'}" stroke="${p.k}" stroke-width="1.6"/>
    ${eye(p, 50, 37, 2.8)}
    ${p.sil ? '' : `<path d="M50 4 V14 M44 8 H56 M50 4 L54 8" stroke="${p.k}" stroke-width="1.6"/><path d="M40 52 h20 M40 58 h20 M40 64 h20" stroke="${shade(p.A, -0.35)}" stroke-width="1.2"/>`}
    <path d="M40 74 l-2 8 M60 74 l2 8" stroke="${p.k}" stroke-width="3" stroke-linecap="round"/>`,

  // ---------------------------------------------------------------- legendaries
  neonarch: (p) => `
    ${rays(p, 50, 46, 50, '#ff3d9a')}
    ${glow(p, 50, 46, 42, '#7af7ff', 0.22)}
    <path d="M8 80 Q24 56 40 64 Q58 72 66 48" stroke="${p.k}" stroke-width="16" fill="none" stroke-linecap="round"/>
    <path d="M8 80 Q24 56 40 64 Q58 72 66 48" stroke="${p.sil ? p.k : p.A}" stroke-width="10" fill="none" stroke-linecap="round"/>
    ${p.sil ? '' : `<path d="M8 80 Q24 56 40 64 Q58 72 66 48" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>`}
    <path d="M40 60 L22 30 L36 40 L34 22 L48 44 Z" fill="${p.sil ? p.k : 'rgba(122,247,255,.35)'}" stroke="${p.sil ? p.k : p.B}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M58 40 Q60 22 74 18 Q90 18 90 32 Q88 44 74 46 Q64 48 58 40 Z" fill="${p.sil ? p.k : '#2a1630'}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M58 40 Q60 22 74 18 Q90 18 90 32 Q88 44 74 46 Q64 48 58 40 Z" fill="none" stroke="${p.A}" stroke-width="2.4"/><path d="M84 36 l8 2 l-8 3" fill="none" stroke="${p.B}" stroke-width="2"/>`}
    <path d="M64 20 L62 6 L70 16 L74 2 L78 16 L86 6 L84 20 Z" fill="${p.sil ? p.k : '#ffd25a'}" stroke="${p.k}" stroke-width="1.8"/>
    ${p.sil ? '' : `<circle cx="74" cy="8" r="2" fill="${p.A}"/>`}
    ${eye(p, 78, 30, 3)}
    ${p.sil ? '' : `<g>${[[18, 14], [90, 60], [10, 50], [46, 88]].map(([x, y]) => star(x, y, 4, '#fff', '#ff3d9a')).join('')}</g>`}`,
  beaconback: (p) => `
    ${glow(p, 50, 50, 46, '#fff2a8', 0.25)}
    ${p.sil ? '' : `<path d="M58 22 L100 6 L100 26 Z" fill="#fff2a8" opacity=".55"/><ellipse cx="50" cy="90" rx="46" ry="7" fill="#3e6f86" opacity=".6"/>`}
    <path d="M10 76 Q12 50 50 46 Q88 50 90 76 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="none" stroke="${shade(p.A, -0.35)}" stroke-width="1.6"><path d="M24 74 L32 56 L50 52 L68 56 L76 74 M32 56 L40 74 M68 56 L60 74 M50 52 L50 74"/></g>`}
    <path d="M30 50 Q40 36 50 38 Q60 36 70 50 Z" fill="${p.sil ? p.k : '#8cc678'}" stroke="${p.k}" stroke-width="2"/>
    <path d="M48 40 L46 18 L54 18 L52 40 Z" fill="${p.sil ? p.k : '#fffaf0'}" stroke="${p.k}" stroke-width="2"/>
    ${p.sil ? '' : `<path d="M47 26 h6 M46.6 32 h6.8" stroke="#d24a3b" stroke-width="3"/>`}
    <rect x="45" y="12" width="10" height="7" rx="1" fill="${p.sil ? p.k : '#ffe58a'}" stroke="${p.k}" stroke-width="1.6"/>
    <path d="M44 12 L50 6 L56 12 Z" fill="${p.sil ? p.k : '#d24a3b'}" stroke="${p.k}" stroke-width="1.6"/>
    <path d="M10 70 Q0 66 2 58 Q8 56 14 62" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${eye(p, 6, 62, 2)}
    <path d="M22 76 q-6 8 -2 12 M78 76 q6 8 2 12" stroke="${p.k}" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  sylvastag: (p) => `
    ${rays(p, 50, 40, 50, '#ffd6e6', 10)}
    ${glow(p, 50, 40, 44, '#ffd6e6', 0.25)}
    <path d="M38 40 Q30 26 20 20 M30 30 Q22 30 14 26 M38 40 Q36 22 30 10 M62 40 Q70 26 80 20 M70 30 Q78 30 86 26 M62 40 Q64 22 70 10" stroke="${p.sil ? p.k : '#6e4a2a'}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    ${p.sil ? '' : `<g>${[[20, 20], [14, 26], [30, 10], [80, 20], [86, 26], [70, 10], [24, 14], [76, 14]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5.5" fill="${i % 2 ? p.B : '#8cc678'}" stroke="${p.k}" stroke-width="1"/>`).join('')}</g>`}
    <path d="M28 90 L30 70 M40 90 L40 72 M60 90 L60 72 M72 90 L70 70" stroke="${p.k}" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M22 72 Q20 56 36 54 L64 54 Q80 56 78 72 Q72 80 50 80 Q28 80 22 72 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M40 56 Q38 40 50 38 Q62 40 60 56 Q56 64 50 64 Q44 64 40 56 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M28 62 q6 8 0 16 M72 62 q-6 8 0 16 M40 70 q10 4 20 0" stroke="${shade(p.A, -0.35)}" stroke-width="1.6" fill="none"/>`}
    <ellipse cx="50" cy="58" rx="5" ry="3.4" fill="${p.sil ? p.k : p.b}"/>
    ${eye(p, 45, 48, 2.8)}${eye(p, 55, 48, 2.8)}`,
  meridian: (p) => `
    ${rays(p, 60, 44, 48, '#ffcf5a', 14)}
    ${p.sil ? '' : `<path d="M60 44 Q30 52 2 86" stroke="#ffcf5a" stroke-width="14" fill="none" stroke-linecap="round" opacity=".35"/><path d="M60 44 Q34 56 8 92" stroke="#fff6c2" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
      <g fill="#fffaf0" stroke="${p.k}" stroke-width=".8">${[[34, 62, -30], [22, 74, -38], [12, 84, -46]].map(([x, y, r]) => `<rect x="${x - 5}" y="${y - 3}" width="10" height="6" rx="1" transform="rotate(${r} ${x} ${y})"/>`).join('')}</g>`}
    <path d="M60 46 L30 30 Q38 44 34 52 Q46 50 54 56 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M60 46 L90 22 Q84 40 88 48 Q74 48 66 56 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <ellipse cx="60" cy="48" rx="10" ry="12" fill="${p.a}" stroke="${p.k}" ${S}/>
    <circle cx="66" cy="32" r="9" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<circle cx="66" cy="32" r="6" fill="#fffaf0" stroke="${p.k}" stroke-width="1"/><path d="M66 32 V28 M66 32 L69 33" stroke="${p.k}" stroke-width="1.2"/>`}
    <path d="M74 32 L84 34 L74 37 Z" fill="${p.sil ? p.k : p.B}" stroke="${p.k}" stroke-width="1.4"/>
    ${eye(p, 70, 28, 1.8)}
    ${p.sil ? '' : `<g>${[[90, 10], [94, 66], [40, 18]].map(([x, y]) => star(x, y, 4, '#fff6c2', '#c8860a')).join('')}</g>`}`,

  // ---------------------------------------------------------------- evolved forms
  'lampwright-moth': (p) => `
    ${glow(p, 50, 50, 40, '#ffd36b', 0.3)}
    <path d="M50 46 L4 10 Q2 40 18 64 Z" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    <path d="M50 46 L96 10 Q98 40 82 64 Z" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="#ffd36b" stroke="${p.k}" stroke-width="1"><circle cx="20" cy="30" r="4"/><circle cx="80" cy="30" r="4"/><circle cx="16" cy="46" r="3"/><circle cx="84" cy="46" r="3"/></g><path d="M12 22 L44 44 M88 22 L56 44" stroke="${shade(p.A, -0.3)}" stroke-width="1.2"/>`}
    <path d="M50 50 L18 64 L30 90 Z M50 50 L82 64 L70 90 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <ellipse cx="50" cy="58" rx="9" ry="24" fill="${p.sil ? p.k : '#4a3a2a'}" stroke="${p.k}" ${S}/>
    <rect x="44" y="48" width="12" height="14" rx="3" fill="${p.sil ? p.k : '#ffe08a'}" stroke="${p.k}" stroke-width="1.6"/>
    ${p.sil ? '' : `<circle cx="50" cy="55" r="3" fill="#fff"/><circle cx="50" cy="55" r="14" fill="#ffd36b" opacity=".3"/>`}
    ${eye(p, 46, 40, 2.4)}${eye(p, 54, 40, 2.4)}
    <path d="M46 34 Q38 18 28 14 M54 34 Q62 18 72 14" stroke="${p.k}" stroke-width="2" fill="none"/>
    <path d="M24 12 l4 2 l-2 4 Z M76 12 l-4 2 l2 4 Z" fill="${p.sil ? p.k : '#ffd36b'}" stroke="${p.k}" stroke-width="1.2"/>`,
  'boulevard-choir': (p) => `
    <rect x="18" y="62" width="6" height="32" fill="${p.k}"/><rect x="76" y="62" width="6" height="32" fill="${p.k}"/><rect x="18" y="60" width="64" height="5" rx="2" fill="${p.sil ? p.k : '#4b4f52'}" stroke="${p.k}" stroke-width="1.6"/>
    ${[[6, 34], [24, 18], [42, 8], [60, 18], [78, 34], [32, 40], [52, 40]].map(([x, y], i) => `
      <rect x="${x}" y="${y}" width="20" height="20" rx="5" fill="${p.sil ? p.k : '#2f3a36'}" stroke="${p.k}" ${S}/>
      ${p.sil ? '' : `<rect x="${x + 3}" y="${y + 3}" width="14" height="14" rx="3" fill="${i % 2 ? p.a : '#1d2522'}"/><g stroke="${i % 2 ? '#fff' : p.A}" stroke-width="1.6" fill="none"><circle cx="${x + 10}" cy="${y + 7}" r="1.6" fill="${i % 2 ? '#fff' : p.A}"/><path d="M${x + 10} ${y + 9} l-2.5 6 m2.5 -6 l2.5 6"/></g>`}`).join('')}
    ${p.sil ? '' : `<path d="M30 6 q4 -4 8 0 M62 6 q4 -4 8 0" stroke="${p.A}" stroke-width="2" fill="none"/><text x="50" y="74" font-size="7" font-weight="800" font-family="system-ui,sans-serif" text-anchor="middle" fill="#fff">WALK</text>`}
    ${eye(p, 40, 50, 2)}${eye(p, 60, 50, 2)}`,
  'pavement-lion': (p) => `
    <path d="M4 94 L96 94" stroke="${p.k}" stroke-width="2.6"/>
    <g fill="${p.a}" stroke="${p.k}" stroke-width="2">${Array.from({ length: 18 }, (_, i) => { const t = (i / 18) * Math.PI * 2; const x = 40 + Math.cos(t) * 32, y = 38 + Math.sin(t) * 30; const x1 = 40 + Math.cos(t - 0.18) * 22, y1 = 38 + Math.sin(t - 0.18) * 20, x2 = 40 + Math.cos(t + 0.18) * 22, y2 = 38 + Math.sin(t + 0.18) * 20; return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z"/>`; }).join('')}</g>
    ${p.sil ? '' : `<g fill="#fff" opacity=".85">${[[8, 14], [74, 8], [80, 26], [4, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/><path d="M${x} ${y} l-3 6 M${x} ${y} l3 6 M${x} ${y} l0 7" stroke="#fff" stroke-width=".8"/>`).join('')}</g>`}
    <path d="M54 58 Q76 56 84 66 Q88 82 76 88 L46 88 Q38 82 44 66 Z" fill="${p.sil ? p.k : '#e8c25a'}" stroke="${p.k}" ${S}/>
    <path d="M84 70 Q96 66 94 56" stroke="${p.k}" stroke-width="3" fill="none"/><circle cx="94" cy="54" r="4" fill="${p.a}" stroke="${p.k}" stroke-width="1.6"/>
    <circle cx="40" cy="38" r="20" fill="${p.a}" stroke="${p.k}" ${S}/>
    <circle cx="40" cy="41" r="13" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="2"/>
    ${eye(p, 34, 37, 2.8)}${eye(p, 46, 37, 2.8)}${blush(p, 30, 44)}${blush(p, 50, 44)}
    ${p.sil ? '' : `<path d="M36 47 q4 4 8 0" stroke="${p.k}" stroke-width="2" fill="none"/><path d="M38 44 L40 46 L42 44 Z" fill="${p.k}"/>`}
    <path d="M52 88 v6 M74 88 v6" stroke="${p.k}" stroke-width="3.4" stroke-linecap="round"/>`,
  'gatekeeper-hare': (p) => `
    <ellipse cx="55" cy="70" rx="28" ry="20" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<rect x="40" y="58" width="30" height="22" rx="4" fill="#2f3f6a" stroke="${p.k}" stroke-width="1.6"/><g fill="#ffd25a"><circle cx="55" cy="64" r="1.6"/><circle cx="55" cy="70" r="1.6"/><circle cx="55" cy="76" r="1.6"/></g>`}
    <circle cx="32" cy="50" r="16" fill="${p.a}" stroke="${p.k}" ${S}/>
    <g stroke="${p.sil ? p.k : '#9aa3ab'}" stroke-width="7" stroke-linecap="round"><path d="M26 36 L16 8"/><path d="M38 36 L48 8"/></g>
    ${p.sil ? '' : '<g stroke="#d9dee2" stroke-width="2" stroke-linecap="round"><path d="M24 30 L17 12"/><path d="M40 30 L47 12"/></g>'}
    <path d="M16 38 Q32 26 48 38 L46 42 L18 42 Z" fill="${p.sil ? p.k : '#2f3f6a'}" stroke="${p.k}" stroke-width="2"/>
    <rect x="14" y="40" width="36" height="4" rx="2" fill="${p.sil ? p.k : '#1d2540'}"/>
    ${p.sil ? '' : `<circle cx="32" cy="35" r="2.6" fill="#ffd25a" stroke="${p.k}" stroke-width="1"/>`}
    ${eye(p, 26, 50, 2.8)}${eye(p, 38, 50, 2.8)}${blush(p, 22, 56)}
    ${p.sil ? '' : `<path d="M30 58 l6 0 l2 4" stroke="${p.k}" stroke-width="1.6" fill="none"/><circle cx="40" cy="62" r="2.4" fill="#c9cfd6" stroke="${p.k}" stroke-width="1"/>`}
    <path d="M40 88 l-4 8 M68 88 l6 8" stroke="${p.k}" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="86" cy="62" r="7" fill="${p.sil ? p.k : p.b}" stroke="${p.k}" stroke-width="2"/>`,
  'hydrant-hound': (p) => `
    <path d="M60 50 Q86 48 90 64 Q92 84 76 88 L52 88 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M88 60 Q98 52 96 42" stroke="${p.k}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <rect x="22" y="30" width="40" height="56" rx="10" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M18 30 Q42 6 66 30 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    <rect x="36" y="6" width="12" height="8" rx="2" fill="${p.sil ? p.k : shade(p.A, -0.25)}" stroke="${p.k}" stroke-width="2"/>
    <path d="M22 30 Q10 14 6 26 Q8 40 20 40 M62 30 Q74 14 78 26 Q76 40 64 40" fill="${p.sil ? p.k : shade(p.A, -0.2)}" stroke="${p.k}" stroke-width="2"/>
    <rect x="20" y="52" width="44" height="7" rx="3" fill="${p.sil ? p.k : '#d9a83a'}" stroke="${p.k}" stroke-width="1.6"/>
    ${p.sil ? '' : `<circle cx="42" cy="62" r="4" fill="#ffd25a" stroke="${p.k}" stroke-width="1.2"/>`}
    <circle cx="42" cy="46" r="5" fill="${p.sil ? p.k : '#c7c7c7'}" stroke="${p.k}" stroke-width="2"/>
    ${eye(p, 34, 38, 3)}${eye(p, 50, 38, 3)}
    ${p.sil ? '' : `<path d="M8 70 q-6 -8 -2 -16 M4 76 q-6 -2 -4 -10" stroke="#7cc6ec" stroke-width="2.4" fill="none" stroke-linecap="round"/>`}
    ${shine(p, 30, 50, 3, 10, 0)}
    <rect x="20" y="84" width="44" height="8" rx="2" fill="${p.sil ? p.k : shade(p.A, -0.3)}" stroke="${p.k}" stroke-width="2"/>`,
  stonestride: (p) => `
    ${p.sil ? '' : `<ellipse cx="50" cy="86" rx="46" ry="8" fill="#bcd8de" opacity=".7"/><g fill="none" stroke="#fff" stroke-width="1.5" opacity=".8">${[[10, 88], [30, 84], [70, 84], [90, 88]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="2"/>`).join('')}</g>`}
    <path d="M40 50 Q20 30 4 42 Q0 60 10 88 M60 50 Q80 30 96 42 Q100 60 90 88 M44 56 Q30 66 30 86 M56 56 Q70 66 70 86" stroke="${p.k}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
    ${p.sil ? '' : `<g fill="${p.a}" stroke="${p.k}" stroke-width="1"><ellipse cx="4" cy="42" rx="4" ry="3"/><ellipse cx="96" cy="42" rx="4" ry="3"/></g>`}
    <ellipse cx="50" cy="54" rx="18" ry="11" fill="${p.a}" stroke="${p.k}" ${S}/>
    <ellipse cx="50" cy="38" rx="12" ry="10" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="${shade(p.A, 0.25)}" stroke="${shade(p.A, -0.35)}" stroke-width=".8"><ellipse cx="44" cy="54" rx="5" ry="3"/><ellipse cx="56" cy="56" rx="5" ry="3"/></g>`}
    ${eye(p, 45, 36, 2.6)}${eye(p, 55, 36, 2.6)}
    <path d="M44 30 Q36 14 28 12 M56 30 Q64 14 72 12" stroke="${p.k}" stroke-width="1.8" fill="none"/>`,
  'platform-monitor': (p) => `
    ${p.sil ? '' : `<rect x="0" y="80" width="100" height="10" fill="#f2d24a"/><path d="M0 80 H100" stroke="${p.k}" stroke-width="2"/>`}
    <path d="M70 62 Q96 66 96 50 Q96 38 84 36" stroke="${p.k}" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M70 62 Q96 66 96 50 Q96 38 84 36" stroke="${p.sil ? p.k : p.A}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M22 62 Q48 44 76 62 Q58 78 22 70 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<path d="M38 52 L60 52 L66 70 L32 70 Z" fill="#ff8a2b" opacity=".9" stroke="${p.k}" stroke-width="1.2"/><path d="M36 60 H64 M34 66 H66" stroke="#e8f2f5" stroke-width="2.2"/>`}
    <path d="M30 68 L22 80 M42 70 L40 80 M60 68 L64 80 M70 66 L80 78" stroke="${p.k}" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M24 56 Q8 54 4 62 Q8 70 24 68 Z" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${eye(p, 16, 59, 3)}
    ${p.sil ? '' : `<path d="M4 64 l-4 2 M4 64 l-4 -1" stroke="#e2483d" stroke-width="1.4"/>`}`,
  mossdrake: (p) => `
    ${glow(p, 50, 50, 40, '#d9f2c4', 0.3)}
    ${p.sil ? '' : `<path d="M34 40 Q8 10 28 6 Q44 12 46 34 Z M66 40 Q92 10 72 6 Q56 12 54 34 Z" fill="#eef6ff" opacity=".85" stroke="${p.k}" stroke-width="1.5"/><path d="M28 10 L42 32 M72 10 L58 32" stroke="#bcd6ef" stroke-width="1"/>`}
    ${p.sil ? `<path d="M34 40 Q8 10 28 6 Q44 12 46 34 Z M66 40 Q92 10 72 6 Q56 12 54 34 Z" fill="${p.k}"/>` : ''}
    <path d="M60 70 Q84 76 92 64 Q86 86 62 82" fill="${p.a}" stroke="${p.k}" ${S}/>
    <ellipse cx="50" cy="62" rx="18" ry="17" fill="${p.a}" stroke="${p.k}" ${S}/>
    ${p.sil ? '' : `<g fill="${shade(p.A, 0.3)}">${[[42, 56], [52, 52], [58, 62], [46, 68], [52, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</g>`}
    <circle cx="44" cy="38" r="12" fill="${p.a}" stroke="${p.k}" ${S}/>
    <path d="M38 28 L36 20 L42 26 M50 28 L52 20 L46 26" fill="${p.a}" stroke="${p.k}" stroke-width="1.6"/>
    ${eye(p, 40, 36, 2.6)}${eye(p, 49, 36, 2.6)}
    ${p.sil ? '' : `<path d="M34 44 q-10 2 -18 -2 q4 6 14 6" fill="#eef8fa" opacity=".9" stroke="#bcd6ef" stroke-width="1"/>`}
    <path d="M42 78 v10 M58 78 v10" stroke="${p.k}" stroke-width="3.2" stroke-linecap="round"/>`,
};
