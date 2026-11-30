export type FeatKind = 'water' | 'green' | 'urbanArea' | 'building' | 'road' | 'minor' | 'path' | 'rail' | 'waterway' | 'transitPoint';

/** Geometry is in Web Mercator "world units" (0..1). Rings/lines are flat [x0,y0,x1,y1,…]. */
export interface MapFeature {
  kind: FeatKind;
  rings?: number[][];
  lines?: number[][];
  bbox: [number, number, number, number];
}

export interface WorldBounds { minX: number; minY: number; maxX: number; maxY: number }

/** A map source. Keep provider-specific logic behind this interface. */
export interface MapSource {
  id: string;
  label: string;
  attributionHtml: string;
  /** Short privacy note shown in settings / start screen. */
  privacyNote: string;
  load(b: WorldBounds, signal?: AbortSignal): Promise<MapFeature[]>;
}

export function lonToX(lon: number): number { return (lon + 180) / 360; }
export function latToY(lat: number): number {
  const s = Math.sin((lat * Math.PI) / 180);
  return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
}
export function xToLon(x: number): number { return x * 360 - 180; }
export function yToLat(y: number): number {
  const n = Math.PI - 2 * Math.PI * y;
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

export function bboxOf(arrs: number[][]): [number, number, number, number] {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const r of arrs) for (let i = 0; i < r.length; i += 2) {
    if (r[i] < a) a = r[i]; if (r[i] > c) c = r[i];
    if (r[i + 1] < b) b = r[i + 1]; if (r[i + 1] > d) d = r[i + 1];
  }
  return [a, b, c, d];
}

export function feature(kind: FeatKind, geom: { rings?: number[][]; lines?: number[][] }): MapFeature {
  return { kind, ...geom, bbox: bboxOf(geom.rings ?? geom.lines ?? []) };
}
