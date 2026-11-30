/** Original illustrated creatures as inline SVG (100×100). Silhouette mode = ink only. */
import { SPECIES_BY_ID } from '../data/species';

const INK = '#2b2419';

type Draw = (a: string, b: string, ink: string, sil: boolean) => string;

const ART: Record<string, Draw> = {
  'porchlight-moth': (a, b, k, sil) => `
    <path d="M50 46 L12 18 L20 58 Z" fill="${sil ? k : b}" stroke="${k}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M50 46 L88 18 L80 58 Z" fill="${sil ? k : b}" stroke="${k}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M50 50 L22 62 L34 82 Z M50 50 L78 62 L66 82 Z" fill="${sil ? k : a}" stroke="${k}" stroke-width="2.5" stroke-linejoin="round"/>
    ${sil ? '' : `<path d="M20 30 L44 44 M80 30 L56 44" stroke="${k}" stroke-width="1" opacity=".5"/>`}
    <ellipse cx="50" cy="56" rx="7" ry="20" fill="${sil ? k : '#5a4630'}" stroke="${k}" stroke-width="2.5"/>
    <circle cx="50" cy="52" r="5" fill="${sil ? k : '#ffd36b'}"/>${sil ? '' : `<circle cx="50" cy="52" r="10" fill="#ffd36b" opacity=".35"/>`}
    <path d="M47 36 Q40 22 34 20 M53 36 Q60 22 66 20" stroke="${k}" stroke-width="2" fill="none"/>`,
  'crosswalk-choir': (a, b, k, sil) => `
    <rect x="47" y="56" width="6" height="38" fill="${k}"/>
    ${[[18, 22], [40, 10], [62, 24], [30, 44], [56, 46]].map(([x, y], i) => `
      <rect x="${x}" y="${y}" width="22" height="20" rx="3" fill="${sil ? k : '#2f3a36'}" stroke="${k}" stroke-width="2.5"/>
      ${sil ? '' : `<g fill="${i % 2 ? a : b}"><circle cx="${x + 11}" cy="${y + 6}" r="2.2"/><path d="M${x + 11} ${y + 8} l-3 7 m3 -7 l3 7 m-3 -5 l-4 2 m4 -2 l4 2" stroke="${i % 2 ? a : b}" stroke-width="1.8" fill="none"/></g>`}`).join('')}
    ${sil ? '' : `<circle cx="29" cy="50" r="2" fill="${k}"/><circle cx="35" cy="50" r="2" fill="${k}"/>`}`,
  rainprint: (a, b, k, sil) => `
    ${sil ? '' : `<defs><linearGradient id="slick" x1="0" x2="1"><stop offset="0" stop-color="#6a7fd6"/><stop offset=".35" stop-color="#58c4b3"/><stop offset=".65" stop-color="#e3a6e6"/><stop offset="1" stop-color="#f4d36d"/></linearGradient></defs>`}
    <ellipse cx="50" cy="78" rx="40" ry="12" fill="${sil ? k : 'url(#slick)'}" stroke="${k}" stroke-width="2.5"/>
    <path d="M30 76 Q26 50 44 42 Q58 36 60 22 Q62 12 74 14 Q84 18 78 26 Q70 30 70 38 Q68 56 54 72" fill="${sil ? k : a}" stroke="${k}" stroke-width="2.5" stroke-linejoin="round"/>
    ${sil ? '' : `<circle cx="72" cy="19" r="2.4" fill="${k}"/><path d="M40 60 Q50 54 58 58" stroke="${b}" stroke-width="2" fill="none"/><path d="M64 14 l-4 -6 m10 4 l1 -7" stroke="${k}" stroke-width="2"/>`}`,
  railknell: (a, b, k, sil) => `
    <path d="M34 10 L34 46 Q34 60 50 60 Q66 60 66 46 L66 10 L58 10 L58 46 Q58 52 50 52 Q42 52 42 46 L42 10 Z" fill="${sil ? k : a}" stroke="${k}" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="46" y="58" width="8" height="12" fill="${sil ? k : a}" stroke="${k}" stroke-width="2.5"/>
    <path d="M48 70 L30 94 M50 70 L42 96 M50 70 L58 96 M52 70 L70 94" stroke="${k}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    ${sil ? '' : `<path d="M28 12 q-6 6 0 12 M72 12 q6 6 0 12 M22 8 q-9 10 0 20 M78 8 q9 10 0 20" stroke="${b}" stroke-width="2" fill="none"/><circle cx="50" cy="40" r="2" fill="${k}"/>`}`,
  rootscript: (a, b, k, sil) => `
    <path d="M22 14 Q50 4 78 14 Q86 50 78 86 Q50 96 22 86 Q14 50 22 14 Z" fill="${sil ? k : '#8b6a45'}" stroke="${k}" stroke-width="2.5"/>
    ${sil ? '' : `<g fill="none" stroke="${b}" stroke-width="1.8">
      <ellipse cx="50" cy="50" rx="24" ry="30"/><ellipse cx="50" cy="50" rx="16" ry="21"/><ellipse cx="50" cy="50" rx="8" ry="11"/></g>
      <path d="M30 30 q6 -4 10 2 t10 0 M56 72 q6 4 12 -2" stroke="${a}" stroke-width="2" fill="none"/>
      <circle cx="42" cy="44" r="2.5" fill="${k}"/><circle cx="58" cy="44" r="2.5" fill="${k}"/>`}
    <path d="M30 86 l-8 10 M50 92 l0 6 M70 86 l8 10" stroke="${k}" stroke-width="2.5"/>`,
  windowwake: (a, b, k, sil) => `
    <rect x="12" y="8" width="76" height="84" rx="2" fill="${sil ? k : '#27344a'}" stroke="${k}" stroke-width="2.5"/>
    ${sil ? '' : `<path d="M50 8 V92 M12 50 H88" stroke="#4c5d7a" stroke-width="2"/><path d="M18 14 L40 36" stroke="#ffffff" stroke-width="3" opacity=".25"/>`}
    <path d="M28 72 Q24 52 36 44 L30 24 L44 36 L56 36 L70 24 L64 44 Q78 52 72 72 Q60 80 50 76 Q40 80 28 72 Z" fill="none" stroke="${sil ? '#5c4e3a' : b}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M70 70 Q90 70 84 50" fill="none" stroke="${sil ? '#5c4e3a' : b}" stroke-width="3" stroke-linecap="round"/>
    ${sil ? '' : `<circle cx="43" cy="54" r="2" fill="${b}"/><circle cx="57" cy="54" r="2" fill="${b}"/>`}`,
  curbsprout: (a, b, k, sil) => `
    <path d="M4 94 L40 92 L46 86 L54 92 L96 94" stroke="${k}" stroke-width="2.5" fill="none"/>
    <path d="M50 88 Q48 70 50 58" stroke="${sil ? k : '#5d8a3a'}" stroke-width="4" fill="none"/>
    ${sil ? '' : `<path d="M50 78 q-14 -2 -16 -12 q12 0 16 8 M50 74 q12 -4 16 -14 q-12 2 -16 10" fill="#7aa64a" stroke="${k}" stroke-width="1.5"/>`}
    <g stroke="${k}" stroke-width="2">${Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; const x = 50 + Math.cos(t) * 30, y = 36 + Math.sin(t) * 28; return `<path d="M50 36 L${x.toFixed(1)} ${y.toFixed(1)}" />`; }).join('')}</g>
    <circle cx="50" cy="36" r="27" fill="${sil ? k : a}" stroke="${k}" stroke-width="2.5" stroke-dasharray="6 3"/>
    <circle cx="50" cy="38" r="14" fill="${sil ? k : b}" stroke="${k}" stroke-width="2"/>
    ${sil ? '' : `<circle cx="45" cy="35" r="2" fill="${k}"/><circle cx="55" cy="35" r="2" fill="${k}"/><path d="M46 43 q4 4 8 0" stroke="${k}" stroke-width="2" fill="none"/>`}`,
  'turnstile-hare': (a, b, k, sil) => `
    <ellipse cx="54" cy="68" rx="28" ry="20" fill="${sil ? k : a}" stroke="${k}" stroke-width="2.5"/>
    <circle cx="32" cy="52" r="14" fill="${sil ? k : a}" stroke="${k}" stroke-width="2.5"/>
    <g stroke="${sil ? k : '#9aa3ab'}" stroke-width="6" stroke-linecap="round"><path d="M30 40 L22 10"/><path d="M34 40 L44 10"/><path d="M32 40 L32 6" opacity="${sil ? 1 : 0.7}"/></g>
    <circle cx="32" cy="40" r="5" fill="${sil ? k : '#9aa3ab'}" stroke="${k}" stroke-width="2"/>
    <path d="M40 84 l-4 10 M66 84 l6 10" stroke="${k}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="84" cy="62" r="6" fill="${sil ? k : b}" stroke="${k}" stroke-width="2"/>
    ${sil ? '' : `<circle cx="28" cy="50" r="2.4" fill="${k}"/><path d="M48 64 h20 M48 70 h20" stroke="${b}" stroke-width="2"/>`}`,
  fogloom: (a, b, k, sil) => `
    ${sil ? '' : `<ellipse cx="50" cy="86" rx="44" ry="8" fill="#dfeff2" opacity=".8"/><ellipse cx="30" cy="80" rx="22" ry="6" fill="#eef8fa" opacity=".8"/>`}
    <path d="M46 84 L44 60 M54 84 L56 60" stroke="${k}" stroke-width="2.5"/>
    <path d="M30 56 Q36 36 54 38 Q72 40 70 60 Q60 66 44 64 Z" fill="${sil ? k : a}" stroke="${k}" stroke-width="2.5"/>
    <path d="M58 40 Q56 22 66 16 Q74 14 74 20" fill="none" stroke="${sil ? k : a}" stroke-width="7" stroke-linecap="round"/>
    <path d="M74 18 L94 24 L74 22 Z" fill="${sil ? k : '#d9b45a'}" stroke="${k}" stroke-width="2"/>
    ${sil ? '' : `<circle cx="92" cy="28" r="4" fill="#ffe08a"/><circle cx="92" cy="28" r="8" fill="#ffe08a" opacity=".35"/><circle cx="70" cy="18" r="1.8" fill="${k}"/><path d="M36 54 Q48 46 62 52" stroke="${b}" stroke-width="2" fill="none"/>`}`,
  hedgewhistle: (a, b, k, sil) => `
    <path d="M24 60 Q22 34 46 30 Q70 28 76 50 Q78 72 52 76 Q30 78 24 60 Z" fill="${sil ? k : a}" stroke="${k}" stroke-width="2.5"/>
    ${sil ? '' : Array.from({ length: 7 }, (_, i) => `<path d="M${32 + i * 6} ${46 + (i % 2) * 10} q6 -8 10 0 q-4 6 -10 0" fill="#7fb36d" stroke="${k}" stroke-width="1"/>`).join('')}
    <path d="M74 46 L90 42 L76 52 Z" fill="${sil ? k : '#c9a24a'}" stroke="${k}" stroke-width="2"/>
    <path d="M24 58 L6 50 L10 66 Z" fill="${sil ? k : '#3f7346'}" stroke="${k}" stroke-width="2"/>
    <path d="M46 76 l-4 14 M58 76 l4 14" stroke="${k}" stroke-width="2.5"/>
    ${sil ? '' : `<circle cx="66" cy="42" r="2.6" fill="${k}"/><path d="M88 30 q4 -4 8 0 M86 22 q6 -6 12 0" stroke="${k}" stroke-width="1.5" fill="none"/>`}`,
  'static-lark': (a, b, k, sil) => `
    <path d="M0 30 Q50 44 100 28" stroke="${k}" stroke-width="2" fill="none"/>
    <path d="M26 58 L36 40 L44 52 L54 34 L62 50 L76 40 L70 62 Q56 74 38 70 Z" fill="${sil ? k : a}" stroke="${k}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M70 46 L88 40 L76 54" fill="${sil ? k : a}" stroke="${k}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M26 60 L8 66 L14 56" fill="none" stroke="${k}" stroke-width="2.5"/>
    <path d="M44 70 L42 84 M56 70 L58 84" stroke="${k}" stroke-width="2.5"/>
    ${sil ? '' : `<path d="M30 62 l6 -4 l4 4 l6 -6 l4 4 l8 -6" stroke="${b}" stroke-width="2" fill="none"/><circle cx="78" cy="46" r="2" fill="${k}"/><path d="M90 52 l4 -2 l-2 4 l4 -1" stroke="#f3d34a" stroke-width="2" fill="none"/>`}`,
  'midnight-terminus': (a, b, k, sil) => `
    <path d="M8 80 Q20 50 40 60 Q60 70 70 44 Q78 22 94 20" stroke="${k}" stroke-width="22" fill="none" stroke-linecap="round"/>
    <path d="M8 80 Q20 50 40 60 Q60 70 70 44 Q78 22 94 20" stroke="${sil ? k : a}" stroke-width="16" fill="none" stroke-linecap="round"/>
    ${sil ? '' : [[14, 70], [24, 58], [36, 59], [48, 64], [60, 62], [68, 50], [74, 36], [82, 26]].map(([x, y]) => `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" fill="${b}"/>`).join('')}
    ${sil ? '' : `<circle cx="92" cy="18" r="3" fill="#fff6d0"/><circle cx="92" cy="18" r="9" fill="#ffd27a" opacity=".3"/>`}`,
};

export function creatureSvg(id: string, opts: { silhouette?: boolean; size?: number; cls?: string } = {}): string {
  const sp = SPECIES_BY_ID[id];
  const sil = !!opts.silhouette;
  const draw = ART[id];
  const [a, b] = sp?.colors ?? ['#999', '#ddd'];
  const label = sil ? 'Unknown Fieldmark silhouette' : sp?.name ?? 'Fieldmark';
  const body = draw ? draw(a, b, INK, sil) : '';
  return `<svg class="${opts.cls ?? 'creature'}" viewBox="0 0 100 100" width="${opts.size ?? 96}" height="${opts.size ?? 96}" role="img" aria-label="${label}"><g ${sil ? 'opacity="0.85"' : ''}>${body}</g></svg>`;
}
