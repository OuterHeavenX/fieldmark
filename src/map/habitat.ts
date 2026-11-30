/** Classify a cell's habitat from the map features the source actually exposes. */
import { cellBounds, type Cell } from '../shared/core';
import type { Habitat } from '../data/species';
import { latToY, lonToX, type MapFeature } from './types';

function pointInRings(x: number, y: number, rings: number[][]): boolean {
  let inside = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

export function classifyCell(c: Cell, feats: MapFeature[]): Habitat {
  if (!feats.length) return 'neutral';
  const b = cellBounds(c);
  const minX = lonToX(b.west), maxX = lonToX(b.east), minY = latToY(b.north), maxY = latToY(b.south);
  const local = feats.filter((f) => f.bbox[2] >= minX && f.bbox[0] <= maxX && f.bbox[3] >= minY && f.bbox[1] <= maxY);
  if (!local.length) return 'neutral';
  const N = 7;
  let water = 0, green = 0, urban = 0;
  const waters = local.filter((f) => f.kind === 'water' && f.rings);
  const greens = local.filter((f) => f.kind === 'green' && f.rings);
  const urbans = local.filter((f) => f.kind === 'urbanArea' && f.rings);
  const hit = (fs: MapFeature[], x: number, y: number) => fs.some((f) => x >= f.bbox[0] && x <= f.bbox[2] && y >= f.bbox[1] && y <= f.bbox[3] && pointInRings(x, y, f.rings!));
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = minX + ((i + 0.5) / N) * (maxX - minX), y = minY + ((j + 0.5) / N) * (maxY - minY);
    if (hit(waters, x, y)) water++;
    else if (hit(greens, x, y)) green++;
    else if (hit(urbans, x, y)) urban++;
  }
  const total = N * N;
  const rail = local.some((f) => f.kind === 'rail' || f.kind === 'transitPoint');
  const buildings = local.filter((f) => f.kind === 'building').length;
  if (water / total >= 0.12) return 'water';
  if (green / total >= 0.4) return 'green';
  if (rail) return 'transit';
  if (green / total >= 0.25) return 'green';
  if (buildings >= 6 || urban / total >= 0.3) return 'urban';
  return 'neutral';
}
