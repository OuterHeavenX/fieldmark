/** Compact canvas renderer with a subdued field-journal palette and bright signals. */
import type { MapFeature } from './types';

export interface DrawSignal { id: string; x: number; y: number; color: string; selected: boolean; playable: boolean; chime: boolean; known: boolean; icon?: HTMLImageElement | null; variant?: boolean; rarity?: number }

const PAL = {
  paper: '#efe6d0', urban: '#e7dcc2', green: '#c5d49f', greenHatch: '#a9bd7c', water: '#9cc2cb', waterEdge: '#6f9aa6',
  building: '#d8cbae', buildingEdge: '#bfae8b', minor: '#fbf6e9', minorEdge: '#c2b28f', road: '#f7e7b5', roadEdge: '#a8915e',
  path: '#8c7a55', rail: '#4e4337', ink: '#3a3226',
};

export class MapRenderer {
  ctx: CanvasRenderingContext2D;
  feats: MapFeature[] = [];
  cx = 0.5; cy = 0.5;
  zoom = 16.2;
  player: { x: number; y: number; accPx: number } | null = null;
  signals: DrawSignal[] = [];
  radiusPx = 0;
  /** Screen-space shift of the map centre (e.g. to keep the player above a bottom sheet). */
  offsetY = 0;
  metersPerUnit = 40075016;
  reducedMotion = false;
  onTap: (id: string | null) => void = () => {};
  onPan: () => void = () => {};
  private dpr = 1;
  private w = 0; private h = 0;
  private drag: { x: number; y: number; cx: number; cy: number; moved: boolean } | null = null;

  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      this.drag = { x: e.clientX, y: e.clientY, cx: this.cx, cy: this.cy, moved: false };
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) this.drag.moved = true;
      if (this.drag.moved) {
        const s = this.scale();
        this.cx = this.drag.cx - dx / s; this.cy = this.drag.cy - dy / s;
        this.onPan();
      }
    });
    canvas.addEventListener('pointerup', (e) => {
      const d = this.drag; this.drag = null;
      if (d && !d.moved) {
        const r = canvas.getBoundingClientRect();
        this.onTap(this.hit(e.clientX - r.left, e.clientY - r.top));
      }
    });
    canvas.addEventListener('pointercancel', () => { this.drag = null; });
  }

  scale() { return 256 * 2 ** this.zoom; }
  toScreen(x: number, y: number): [number, number] {
    const s = this.scale();
    return [(x - this.cx) * s + this.w / 2, (y - this.cy) * s + this.h / 2 + this.offsetY];
  }
  viewBounds() {
    const s = this.scale();
    return { minX: this.cx - this.w / 2 / s, maxX: this.cx + this.w / 2 / s, minY: this.cy - (this.h / 2 + this.offsetY) / s, maxY: this.cy + (this.h / 2 - this.offsetY) / s };
  }

  hit(px: number, py: number): string | null {
    let best: string | null = null, bd = 30 * 30;
    for (const s of this.signals) {
      const [x, y] = this.toScreen(s.x, s.y);
      const d = (x - px) ** 2 + (y - py) ** 2;
      if (d < bd) { bd = d; best = s.id; }
    }
    return best;
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = r.width; this.h = r.height;
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
  }

  private path(arr: number[], close: boolean) {
    const c = this.ctx;
    for (let i = 0; i < arr.length; i += 2) {
      const [x, y] = this.toScreen(arr[i], arr[i + 1]);
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    if (close) c.closePath();
  }

  private polys(kind: string, fill: string, stroke?: string) {
    const c = this.ctx;
    const vb = this.viewBounds();
    c.beginPath();
    for (const f of this.feats) {
      if (f.kind !== kind || !f.rings) continue;
      if (f.bbox[2] < vb.minX || f.bbox[0] > vb.maxX || f.bbox[3] < vb.minY || f.bbox[1] > vb.maxY) continue;
      for (const r of f.rings) this.path(r, true);
    }
    c.fillStyle = fill;
    c.fill('evenodd');
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
  }

  private lines(kind: string, width: number, color: string, dash: number[] = []) {
    const c = this.ctx;
    const vb = this.viewBounds();
    c.beginPath();
    for (const f of this.feats) {
      if (f.kind !== kind || !f.lines) continue;
      if (f.bbox[2] < vb.minX || f.bbox[0] > vb.maxX || f.bbox[3] < vb.minY || f.bbox[1] > vb.maxY) continue;
      for (const l of f.lines) this.path(l, false);
    }
    c.setLineDash(dash);
    c.lineWidth = width; c.strokeStyle = color; c.lineCap = 'round'; c.lineJoin = 'round';
    c.stroke();
    c.setLineDash([]);
  }

  draw(t: number) {
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = PAL.paper;
    c.fillRect(0, 0, this.w, this.h);
    this.polys('urbanArea', PAL.urban);
    this.polys('green', PAL.green);
    this.polys('water', PAL.water, PAL.waterEdge);
    this.lines('waterway', 3, PAL.water);
    this.polys('building', PAL.building, PAL.buildingEdge);
    this.lines('path', 1.4, PAL.path, [3, 4]);
    this.lines('minor', 6, PAL.minorEdge);
    this.lines('minor', 4.2, PAL.minor);
    this.lines('road', 9, PAL.roadEdge);
    this.lines('road', 6.5, PAL.road);
    this.lines('rail', 4, PAL.rail);
    this.lines('rail', 2, PAL.paper, [4, 6]);
    for (const f of this.feats) if (f.kind === 'transitPoint' && f.lines) {
      const [x, y] = this.toScreen(f.lines[0][0], f.lines[0][1]);
      if (x < -10 || y < -10 || x > this.w + 10 || y > this.h + 10) continue;
      c.fillStyle = PAL.rail; c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill();
      c.fillStyle = PAL.paper; c.beginPath(); c.arc(x, y, 2, 0, Math.PI * 2); c.fill();
    }
    // paper grain vignette
    const g = c.createRadialGradient(this.w / 2, this.h / 2, Math.min(this.w, this.h) * 0.3, this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.75);
    g.addColorStop(0, 'rgba(255,250,235,0)'); g.addColorStop(1, 'rgba(120,96,60,0.22)');
    c.fillStyle = g; c.fillRect(0, 0, this.w, this.h);

    if (this.player) {
      const [px, py] = this.toScreen(this.player.x, this.player.y);
      if (this.radiusPx > 0) {
        c.setLineDash([6, 6]); c.strokeStyle = 'rgba(58,50,38,0.45)'; c.lineWidth = 1.5;
        c.beginPath(); c.arc(px, py, this.radiusPx, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      }
      if (this.player.accPx > 8) {
        c.fillStyle = 'rgba(46,111,149,0.12)'; c.beginPath(); c.arc(px, py, this.player.accPx, 0, Math.PI * 2); c.fill();
      }
    }
    const pulse = this.reducedMotion ? 0.5 : (Math.sin(t / 420) + 1) / 2;
    for (const s of this.signals) {
      const [x, y] = this.toScreen(s.x, s.y);
      if (x < -40 || y < -40 || x > this.w + 40 || y > this.h + 40) continue;
      const a = s.playable ? 1 : 0.45;
      const rr = 15 + pulse * 7;
      const grd = c.createRadialGradient(x, y, 2, x, y, rr + 8);
      grd.addColorStop(0, hexA(s.color, 0.85 * a)); grd.addColorStop(1, hexA(s.color, 0));
      c.fillStyle = grd; c.beginPath(); c.arc(x, y, rr + 8, 0, Math.PI * 2); c.fill();
      const icon = s.icon && s.icon.complete && s.icon.naturalWidth ? s.icon : null;
      const R = icon ? 15 : 10;
      const tierR = s.rarity ?? 1;
      if (tierR >= 3 && tierR !== 4) {
        const col = tierR === 6 ? '#e7a514' : tierR === 5 ? '#c03aa8' : '#2e6fd1';
        c.save();
        c.globalAlpha = a * (0.6 + pulse * 0.4);
        if (tierR === 6) {
          const g = c.createRadialGradient(x, y, R, x, y, R + 26);
          g.addColorStop(0, 'rgba(255,214,90,.55)'); g.addColorStop(1, 'rgba(255,214,90,0)');
          c.fillStyle = g; c.beginPath(); c.arc(x, y, R + 26, 0, Math.PI * 2); c.fill();
          for (let k = 0; k < 8; k++) {
            const ang = t / 1600 + (k * Math.PI) / 4;
            c.strokeStyle = 'rgba(231,165,20,.7)'; c.lineWidth = 2;
            c.beginPath(); c.moveTo(x + Math.cos(ang) * (R + 8), y + Math.sin(ang) * (R + 8)); c.lineTo(x + Math.cos(ang) * (R + 18 + pulse * 4), y + Math.sin(ang) * (R + 18 + pulse * 4)); c.stroke();
          }
        }
        c.strokeStyle = col; c.lineWidth = tierR >= 5 ? 4 : 3;
        c.setLineDash(tierR === 3 ? [5, 4] : []);
        c.beginPath(); c.arc(x, y, R + 6 + pulse * 3, 0, Math.PI * 2); c.stroke();
        if (tierR >= 5) { c.strokeStyle = tierR === 6 ? '#fff3b0' : '#f3c6ee'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, R + 11 + pulse * 4, 0, Math.PI * 2); c.stroke(); }
        c.restore();
      }
      c.globalAlpha = a;
      c.lineWidth = s.selected ? 4 : 2.5; c.strokeStyle = s.selected ? '#1d1a14' : '#2a2418';
      c.fillStyle = icon ? '#fbf6e8' : s.color;
      c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fill();
      if (icon) {
        c.save(); c.beginPath(); c.arc(x, y, R - 1.5, 0, Math.PI * 2); c.clip();
        c.fillStyle = hexA(s.color, 0.35); c.fillRect(x - R, y - R, R * 2, R * 2);
        c.drawImage(icon, x - R + 1, y - R + 1, R * 2 - 2, R * 2 - 2);
        c.restore();
        c.strokeStyle = s.selected ? '#1d1a14' : s.color; c.lineWidth = s.selected ? 4 : 3;
      }
      c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.stroke();
      if (!icon) {
        c.fillStyle = '#1d1a14'; c.font = 'bold 12px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(s.known ? '✦' : '?', x, y + 0.5);
      }
      if (s.variant) {
        c.fillStyle = '#ffe58a'; c.strokeStyle = '#a07a12'; c.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
          const ang = t / 900 + (k * Math.PI * 2) / 3;
          const sx = x + Math.cos(ang) * (R + 7), sy = y + Math.sin(ang) * (R + 7);
          c.beginPath();
          for (let q = 0; q < 8; q++) { const rr = q % 2 ? 1.6 : 4.2; const aa = (q * Math.PI) / 4; c.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr); }
          c.closePath(); c.fill(); c.stroke();
        }
      }
      c.globalAlpha = 1;
      if (s.chime) {
        for (let i = 0; i < 3; i++) {
          c.strokeStyle = hexA('#1d1a14', 0.6); c.lineWidth = 1.5;
          c.beginPath(); c.arc(x, y, 18 + i * 5 + pulse * 2, -0.6, 0.6); c.stroke();
        }
      }
    }
    if (this.player) {
      const [px, py] = this.toScreen(this.player.x, this.player.y);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, 10, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#2e6f95'; c.beginPath(); c.arc(px, py, 7, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#1d1a14'; c.lineWidth = 1.5; c.beginPath(); c.arc(px, py, 10, 0, Math.PI * 2); c.stroke();
    }
  }
}

function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
