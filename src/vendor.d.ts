declare module '@mapbox/vector-tile' {
  export class VectorTile {
    constructor(pbf: unknown);
    layers: Record<string, { extent: number; length: number; feature(i: number): { type: number; properties: Record<string, unknown>; loadGeometry(): { x: number; y: number }[][] } }>;
  }
}
declare module 'pbf' {
  export default class Pbf { constructor(buf: ArrayBuffer | Uint8Array); }
}
