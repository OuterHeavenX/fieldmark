/**
 * Fallback when map tiles fail: a clearly-labelled procedural sketch of streets.
 * Habitat stays "neutral" so no objective depends on it.
 */
import { fnv1a, mulberry32 } from '../shared/core';
import { feature, type MapFeature, type MapSource, type WorldBounds } from './types';

const STEP = 1 / 2 ** 21; // ~19 m at the equator per unit; we use multiples

export const proceduralSource: MapSource = {
  id: 'procedural',
  label: 'Procedural area view',
  attributionHtml: 'Procedural area view — map tiles unavailable',
  privacyNote: 'No map requests are being made.',
  async load(b: WorldBounds) {
    const out: MapFeature[] = [];
    const g = STEP * 6;
    const x0 = Math.floor(b.minX / g) - 1, x1 = Math.ceil(b.maxX / g) + 1;
    const y0 = Math.floor(b.minY / g) - 1, y1 = Math.ceil(b.maxY / g) + 1;
    for (let i = x0; i <= x1; i++) {
      const r = mulberry32(fnv1a('px' + i))();
      if (r < 0.35) continue;
      const x = i * g + (r - 0.5) * g * 0.3;
      out.push(feature(r > 0.85 ? 'road' : 'minor', { lines: [[x, y0 * g, x + g * 0.2, y1 * g]] }));
    }
    for (let j = y0; j <= y1; j++) {
      const r = mulberry32(fnv1a('py' + j))();
      if (r < 0.35) continue;
      const y = j * g + (r - 0.5) * g * 0.3;
      out.push(feature(r > 0.85 ? 'road' : 'minor', { lines: [[x0 * g, y, x1 * g, y - g * 0.15]] }));
    }
    return out;
  },
};
