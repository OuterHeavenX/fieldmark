/**
 * OpenFreeMap vector tiles (OpenMapTiles schema, data © OpenStreetMap contributors).
 * Terms (verified 2026-11-30, https://openfreemap.org): free public instance, no
 * registration or API keys, commercial use allowed, attribution required:
 * "OpenFreeMap © OpenMapTiles Data from OpenStreetMap".
 * Tiles are fetched live and are NOT stored in the offline cache.
 */
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { feature, type FeatKind, type MapFeature, type MapSource, type WorldBounds } from './types';

const TILEJSON = 'https://tiles.openfreemap.org/planet';
const Z = 14;

const GREEN_LANDCOVER = new Set(['grass', 'wood', 'forest', 'wetland', 'meadow', 'scrub', 'park', 'farmland']);
const GREEN_LANDUSE = new Set(['cemetery', 'grass', 'park', 'recreation_ground', 'garden', 'allotments', 'village_green']);
const URBAN_LANDUSE = new Set(['residential', 'commercial', 'retail', 'industrial', 'neighbourhood', 'quarter', 'suburb']);
const MAJOR = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']);
const MINOR = new Set(['minor', 'service', 'track', 'raceway', 'busway']);

let templateP: Promise<string> | null = null;
function template(signal?: AbortSignal): Promise<string> {
  templateP ??= fetch(TILEJSON, { signal, credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin' })
    .then((r) => { if (!r.ok) throw new Error('tilejson ' + r.status); return r.json(); })
    .then((j) => String(j.tiles[0]))
    .catch((e) => { templateP = null; throw e; });
  return templateP;
}

const cache = new Map<string, Promise<MapFeature[]>>();

function classify(layer: string, props: Record<string, unknown>, type: number): FeatKind | null {
  const cls = String(props.class ?? '');
  switch (layer) {
    case 'water': return type === 3 ? 'water' : null;
    case 'waterway': return type === 2 ? 'waterway' : null;
    case 'park': return type === 3 ? 'green' : null;
    case 'landcover': return type === 3 && GREEN_LANDCOVER.has(cls) ? 'green' : null;
    case 'landuse':
      if (type !== 3) return null;
      if (GREEN_LANDUSE.has(cls)) return 'green';
      if (URBAN_LANDUSE.has(cls)) return 'urbanArea';
      return null;
    case 'building': return type === 3 ? 'building' : null;
    case 'transportation':
      if (type !== 2) return null;
      if (cls === 'rail' || cls === 'transit') return props.brunnel === 'tunnel' ? null : 'rail';
      if (cls === 'path' || cls === 'pedestrian' || cls === 'footway' || cls === 'bridleway') return 'path';
      if (MAJOR.has(cls)) return 'road';
      if (MINOR.has(cls)) return 'minor';
      return null;
    case 'poi':
      if (type === 1 && cls === 'railway' && (props.subclass === 'station' || props.subclass === 'subway' || props.subclass === 'halt' || props.subclass === 'tram_stop')) return 'transitPoint';
      return null;
  }
  return null;
}

const LAYERS = ['water', 'waterway', 'park', 'landcover', 'landuse', 'building', 'transportation', 'poi'];

async function loadTile(x: number, y: number, signal?: AbortSignal): Promise<MapFeature[]> {
  const url = (await template(signal)).replace('{z}', String(Z)).replace('{x}', String(x)).replace('{y}', String(y));
  const res = await fetch(url, { signal, credentials: 'omit' });
  if (!res.ok) throw new Error('tile ' + res.status);
  const buf = await res.arrayBuffer();
  const vt = new VectorTile(new Pbf(buf));
  const out: MapFeature[] = [];
  const n = 2 ** Z;
  for (const name of LAYERS) {
    const layer = vt.layers[name];
    if (!layer) continue;
    const ext = layer.extent;
    for (let i = 0; i < layer.length; i++) {
      const f = layer.feature(i);
      const kind = classify(name, f.properties as Record<string, unknown>, f.type);
      if (!kind) continue;
      const geom = f.loadGeometry().map((ring) => {
        const flat: number[] = [];
        for (const p of ring) flat.push((x + p.x / ext) / n, (y + p.y / ext) / n);
        return flat;
      });
      if (kind === 'transitPoint') out.push(feature(kind, { lines: geom }));
      else out.push(feature(kind, f.type === 3 ? { rings: geom } : { lines: geom }));
    }
  }
  return out;
}

export const openFreeMap: MapSource = {
  id: 'openfreemap',
  label: 'OpenFreeMap',
  attributionHtml: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  privacyNote: 'Map tiles are loaded from OpenFreeMap (tiles.openfreemap.org). Like any map provider, it can infer the general area you view from which tiles are requested. Fieldmarks itself never sends your coordinates anywhere.',
  async load(b: WorldBounds, signal?: AbortSignal) {
    const n = 2 ** Z;
    const x0 = Math.floor(b.minX * n), x1 = Math.floor(b.maxX * n);
    const y0 = Math.floor(b.minY * n), y1 = Math.floor(b.maxY * n);
    const jobs: Promise<MapFeature[]>[] = [];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      const k = `${x}/${y}`;
      if (!cache.has(k)) {
        const p = loadTile(x, y, signal).catch((e) => { cache.delete(k); throw e; });
        cache.set(k, p);
      }
      jobs.push(cache.get(k)!);
    }
    const all = await Promise.all(jobs);
    return all.flat();
  },
};
