/** Shared drawing kit for Lingerling art. */
export const INK = '#2b2419';

export interface P {
  /** body fill (gradient url, or ink in silhouette mode) */ a: string;
  /** accent fill */ b: string;
  /** raw colors */ A: string; B: string;
  k: string;
  sil: boolean;
  u: string;
}

export type Draw = (p: P) => string;

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), bl = f(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

export const eye = (p: P, x: number, y: number, r = 3) => p.sil ? '' :
  `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="${p.k}"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${Math.max(0.8, r * 0.38)}" fill="#fff"/><circle cx="${x + r * 0.3}" cy="${y + r * 0.35}" r="${Math.max(0.5, r * 0.16)}" fill="#fff" opacity=".7"/></g>`;
/** A soft glow disc behind a creature. */
export const glow = (p: P, x: number, y: number, r: number, color: string, op = 0.3) => p.sil ? '' : `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" opacity="${op}"/>`;
export const shine = (p: P, x: number, y: number, rx: number, ry: number, rot = -25) => p.sil ? '' :
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".38" transform="rotate(${rot} ${x} ${y})"/>`;
export const blush = (p: P, x: number, y: number) => p.sil ? '' : `<ellipse cx="${x}" cy="${y}" rx="3.2" ry="2" fill="#ff7a7a" opacity=".45"/>`;
export const S = 'stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';

