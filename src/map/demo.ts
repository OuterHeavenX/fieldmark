/**
 * "Marrow Bend" — a bundled, fictional neighborhood for Demo mode. It is placed
 * at an open-ocean coordinate so it can never match a real place, and it is
 * generated from a fixed seed (no network, works offline).
 */
import { mulberry32 } from '../shared/core';
import { feature, latToY, lonToX, type MapFeature, type MapSource } from './types';

export const DEMO_ORIGIN = { lat: 12.3456, lon: -38.7654 };
const M_PER_DEG = 111320;

export function demoLatLon(xm: number, ym: number) {
  return { lat: DEMO_ORIGIN.lat + ym / M_PER_DEG, lon: DEMO_ORIGIN.lon + xm / (M_PER_DEG * Math.cos((DEMO_ORIGIN.lat * Math.PI) / 180)) };
}
function W(xm: number, ym: number): [number, number] {
  const ll = demoLatLon(xm, ym);
  return [lonToX(ll.lon), latToY(ll.lat)];
}
const flat = (pts: [number, number][]) => pts.flatMap(([x, y]) => W(x, y));
const rect = (x0: number, y0: number, x1: number, y1: number) => flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]);

let built: MapFeature[] | null = null;
export function demoFeatures(): MapFeature[] {
  if (built) return built;
  const f: MapFeature[] = [];
  const R = 1400;
  f.push(feature('urbanArea', { rings: [rect(-R, -R, R, R)] }));
  // River along the south, with a pond.
  const river: [number, number][] = [];
  for (let x = -R; x <= R; x += 100) river.push([x, -420 + Math.sin(x / 260) * 70]);
  const riverS: [number, number][] = river.map((p): [number, number] => [p[0], p[1] - 90]).reverse();
  f.push(feature('water', { rings: [flat([...river, ...riverS, river[0]])] }));
  f.push(feature('water', { rings: [flat(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [380 + Math.cos(a) * 55, 300 + Math.sin(a) * 40] as [number, number]; }))] }));
  // Park (Hollow Green) in the north-east, and a small pocket park.
  f.push(feature('green', { rings: [flat([[220, 160], [640, 140], [700, 520], [260, 560], [220, 160]])] }));
  f.push(feature('green', { rings: [rect(-520, 260, -380, 380)] }));
  f.push(feature('green', { rings: [rect(-R, -330, R, -300)] }));
  // Street grid with a crooked avenue.
  for (let x = -R; x <= R; x += 140) if (x < 220 || x > 700) f.push(feature(x % 420 === 0 ? 'road' : 'minor', { lines: [flat([[x, -300], [x + 30, R]])] }));
  for (let y = -300; y <= R; y += 120) f.push(feature(y === 60 ? 'road' : 'minor', { lines: [flat([[-R, y], [y > 120 && y < 560 ? 220 : R, y]])] }));
  f.push(feature('road', { lines: [flat([[-R, -260], [-200, 40], [200, 120], [R, 700]])] }));
  // Park paths and the riverside walk.
  f.push(feature('path', { lines: [flat([[230, 180], [420, 330], [690, 500]]), flat([[270, 540], [450, 260], [630, 160]])] }));
  f.push(feature('path', { lines: [flat(river.map(([x, y]) => [x, y + 25]))] }));
  // Rail line + station.
  f.push(feature('rail', { lines: [flat([[-R, 820], [-300, 600], [200, -40], [R, -260]])] }));
  f.push(feature('transitPoint', { lines: [W(-60, 280)] }));
  // Buildings: small blocks between streets, deterministic.
  const rng = mulberry32(42);
  for (let bx = -R; bx < R; bx += 140) for (let by = -300; by < R; by += 120) {
    if (bx > 200 && bx < 700 && by > 120 && by < 560) continue;
    if (rng() < 0.25) continue;
    const n = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const x = bx + 18 + rng() * 80, y = by + 18 + rng() * 60;
      f.push(feature('building', { rings: [rect(x, y, x + 18 + rng() * 22, y + 14 + rng() * 22)] }));
    }
  }
  built = f;
  return f;
}

export const demoSource: MapSource = {
  id: 'demo',
  label: 'Marrow Bend (fictional demo)',
  attributionHtml: 'Demo map: Marrow Bend, a fictional neighborhood',
  privacyNote: 'Demo mode uses a bundled fictional map and never asks for your location.',
  async load() { return demoFeatures(); },
};
