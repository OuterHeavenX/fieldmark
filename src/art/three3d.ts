/**
 * 3D Lingerlings and Station helpers, built with three.js from each character's own vector design:
 * every filled shape becomes a rounded, toy-like slab (stacked front-to-back in drawing order) and
 * every line becomes a 3D tube. Loaded lazily (see mode3d.ts).
 *
 * - Static placeholders (lists, grids, map markers) get a cached snapshot image.
 * - `.c3d.live` placeholders (battle stage, detail cards, team, Station helpers) get a live,
 *   animated canvas you can drag to spin. All live views share ONE WebGL context.
 */
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { creatureSource } from './creatures';
import { npcSource, type NpcId } from './npcs';

const INK = '#2b2419';
const STEP = 0.34;          // depth between stacked shapes (viewBox units)
const GLEAM_HUE = 150 / 360;

// ------------------------------------------------------------------ model building
const isWhite = (c: string) => /^#?(fff|ffffff)$/i.test(c.trim()) || c.trim().toLowerCase() === 'white';
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** "rgba(r,g,b,a)" → ["rgb(r,g,b)", a] so three.js gets an opaque color and we keep the alpha. */
function splitAlpha(c: string): [string, number] {
  const m = /^rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)$/i.exec(c.trim());
  return m ? [`rgb(${m[1]},${m[2]},${m[3]})`, Number(m[4])] : [c, 1];
}

function sourceFor(key: string): string {
  if (key.startsWith('npc:')) return npcSource(key.slice(4) as NpcId);
  return creatureSource(key);
}

function polylineCurve(pts: THREE.Vector3[], closed: boolean): THREE.CurvePath<THREE.Vector3> {
  const cp = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 0; i < pts.length - 1; i++) cp.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  if (closed && pts.length > 2) cp.add(new THREE.LineCurve3(pts[pts.length - 1], pts[0]));
  return cp;
}

/** Thick lines become rounded ribbons (shallow in z) so lines stacked on top of each other stay visible. */
const MAX_TUBE_DEPTH = 1.5;
function flattenZ(g: THREE.BufferGeometry, zc: number, r: number): THREE.BufferGeometry {
  if (r <= MAX_TUBE_DEPTH) return g;
  const k = MAX_TUBE_DEPTH / r;
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, zc + (pos.getZ(i) - zc) * k);
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/** Build a 3D figure from SVG markup (viewBox 0 0 100 100). */
export function buildFromSvg(svg: string, gleam = false): THREE.Group {
  const data = new SVGLoader().parse(svg);
  const groups = new Map<string, { geos: THREE.BufferGeometry[]; color: string; opacity: number; ink: boolean }>();
  const push = (kind: string, color: string, opacity: number, geo: THREE.BufferGeometry, ink: boolean) => {
    const key = `${kind}|${color}|${opacity.toFixed(2)}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { geos: [], color, opacity, ink }));
    g.geos.push(geo);
  };
  let k = 0;
  for (const path of data.paths) {
    const st = (path.userData?.style ?? {}) as Record<string, any>;
    const op = Number(st.opacity ?? 1);
    const [fill, fa] = splitAlpha(typeof st.fill === 'string' ? st.fill : 'none');
    const fillOp = op * fa * Number(st.fillOpacity ?? 1);
    const [stroke, sa] = splitAlpha(typeof st.stroke === 'string' ? st.stroke : 'none');
    const sw = Number(st.strokeWidth ?? 1);
    const strokeOp = op * sa * Number(st.strokeOpacity ?? 1);
    const front = k * STEP;
    k++;
    let filled = false;
    let edgeZ = front;
    if (fill !== 'none' && !fill.startsWith('url') && fillOp > 0.05) {
      for (const shape of SVGLoader.createShapes(path)) {
        const pts = shape.getPoints(8);
        if (pts.length < 3) continue;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
        const w = maxX - minX, h = maxY - minY, m = Math.min(w, h);
        if (m < 0.2) continue;
        // drop soft highlights, glows and big translucent backdrops: real lighting replaces them
        if (fillOp < 0.6 && (isWhite(fill) || w * h > 250)) continue;
        const T = clamp(m * 0.5, 1, 18);
        const bevel = Math.min(T * 0.46, m * 0.24, 7);
        const depth = Math.max(0.05, T - 2 * bevel);
        const geo = new THREE.ExtrudeGeometry(shape, {
          depth, curveSegments: 10, bevelEnabled: bevel > 0.12, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4,
        });
        geo.translate(0, 0, front - depth - bevel);
        push('f', fill, fillOp < 0.95 ? fillOp : 1, geo, false);
        filled = true;
        edgeZ = front - bevel * 0.8;
      }
    }
    if (stroke !== 'none' && !stroke.startsWith('url') && sw > 0.3 && strokeOp >= 0.6) {
      const r = (filled ? 0.42 : 0.5) * sw;
      for (const sub of path.subPaths) {
        const raw = sub.getPoints(10);
        const pts: THREE.Vector3[] = [];
        for (const p of raw) {
          const last = pts[pts.length - 1];
          if (!last || Math.hypot(last.x - p.x, last.y - p.y) > 0.05) pts.push(new THREE.Vector3(p.x, p.y, filled ? edgeZ : front));
        }
        if (pts.length < 2) continue;
        const first = pts[0], lastP = pts[pts.length - 1];
        const closed = (sub as any).autoClose || (pts.length > 2 && first.distanceTo(lastP) < 0.2);
        if (closed && first.distanceTo(lastP) < 0.2) pts.pop();
        const curve = polylineCurve(pts, closed);
        const len = curve.getLength();
        if (len < 0.3) continue;
        const zc = first.z;
        const tube = flattenZ(new THREE.TubeGeometry(curve as any, clamp(Math.round(len / 1.2), 4, 260), r, 6, closed), zc, r);
        push('t', stroke, 1, tube, true);
        if (!closed) for (const e of [first, lastP]) { const cap = new THREE.SphereGeometry(r, 8, 6); cap.translate(e.x, e.y, e.z); push('t', stroke, 1, flattenZ(cap, zc, r), true); }
      }
    }
  }
  const inner = new THREE.Group();
  for (const g of groups.values()) {
    const merged = g.geos.length === 1 ? g.geos[0] : mergeGeometries(g.geos, false);
    if (!merged) continue;
    const color = new THREE.Color(g.color === 'currentColor' ? INK : g.color);
    if (gleam && !g.ink) color.offsetHSL(GLEAM_HUE, 0.05, 0);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: g.ink ? 0.7 : 0.42, metalness: 0, transparent: g.opacity < 1, opacity: g.opacity });
    if (g.opacity < 1) mat.depthWrite = false;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.renderOrder = g.opacity < 1 ? 2 : 0;
    inner.add(mesh);
    if (g.geos.length > 1) g.geos.forEach((x) => x.dispose());
  }
  inner.scale.set(1, -1, 1); // SVG y points down
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const fit = 2 / Math.max(size.x, size.y, 1);
  inner.position.set(-center.x, -center.y, -center.z);
  const outer = new THREE.Group();
  const holder = new THREE.Group();
  holder.add(inner);
  holder.scale.setScalar(fit);
  outer.add(holder);
  outer.userData.bottom = -(size.y * fit) / 2;
  outer.userData.halfW = (size.x * fit) / 2;
  return outer;
}

const models = new Map<string, THREE.Group>();
function model(key: string, gleam: boolean): THREE.Group {
  const k = key + (gleam ? '|g' : '');
  let m = models.get(k);
  if (!m) { m = buildFromSvg(sourceFor(key), gleam); models.set(k, m); }
  return m;
}

// ------------------------------------------------------------------ scene
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let shadow: THREE.Mesh;
function setupScene() {
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcdbfa6, 1.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(-3, 5, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xcfe2ff, 0.9); fill.position.set(5, 1, 3); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.4); rim.position.set(1, 3, -6); scene.add(rim);
  camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  // soft contact shadow
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 2, 32, 32, 32); grd.addColorStop(0, 'rgba(43,36,25,.45)'); grd.addColorStop(1, 'rgba(43,36,25,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
}

interface Pose { yaw: number; pitch?: number; x?: number; y?: number; roll?: number; scale?: number }
function stage(m: THREE.Group, pose: Pose) {
  m.rotation.set(pose.pitch ?? 0, pose.yaw, pose.roll ?? 0);
  m.position.set(pose.x ?? 0, pose.y ?? 0, 0);
  m.scale.setScalar(pose.scale ?? 1);
  const bottom = m.userData.bottom as number;
  shadow.position.set(pose.x ?? 0, bottom - 0.02, 0);
  const hw = (m.userData.halfW as number) * 1.5;
  const lift = Math.max(0, pose.y ?? 0);
  shadow.scale.set(hw * 1.6 * (1 - lift * 0.8), hw * 0.9 * (1 - lift * 0.8), 1);
  (shadow.material as THREE.MeshBasicMaterial).opacity = 1 - lift * 1.5;
  camera.position.set(0, 0.55, 4.9);
  camera.lookAt(0, -0.02, 0);
  scene.add(m);
}

// ------------------------------------------------------------------ snapshots (static images)
let snapR: THREE.WebGLRenderer | null = null;
const SNAP = 256;
const snaps = new Map<string, string>();
function snapshot(key: string, gleam: boolean): string {
  const k = key + (gleam ? '|g' : '');
  const hit = snaps.get(k);
  if (hit) return hit;
  if (!snapR) {
    snapR = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    snapR.setPixelRatio(1);
    snapR.setSize(SNAP, SNAP, false);
  }
  const m = model(key, gleam);
  camera.aspect = 1; camera.updateProjectionMatrix();
  stage(m, { yaw: 0.5, pitch: 0.04 });
  snapR.render(scene, camera);
  scene.remove(m);
  const url = snapR.domElement.toDataURL('image/png');
  snaps.set(k, url);
  return url;
}
/** For the map: a snapshot data URL (or null if 3D is not ready). */
export function snapshotUrl(id: string): string | null {
  if (!running) return null;
  try { return snapshot(id, false); } catch { return null; }
}

// ------------------------------------------------------------------ live views
interface View { host: HTMLElement; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; key: string; gleam: boolean; motion: string; born: number; yaw: number; dragging: boolean; lastX: number; spin: number; hitAt?: number; goneAt?: number }
let liveR: THREE.WebGLRenderer | null = null;
const views = new Set<View>();
let raf = 0;
let running = false;

function reducedMotion() {
  const h = document.documentElement;
  return h.classList.contains('rm') || (h.classList.contains('rm-auto') && matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function poseFor(v: View, t: number, still: boolean): Pose {
  const base = 0.38 + v.yaw;
  if (still) return { yaw: base };
  const s = t - v.born;
  const sway = Math.sin(s * 0.55) * 0.32;
  const p: Pose = { yaw: base + (v.dragging ? 0 : sway) };
  switch (v.motion) {
    case 'flap': p.y = 0.12 + Math.sin(s * 5.5) * 0.05; p.roll = Math.sin(s * 2.7) * 0.04; break;
    case 'float': p.y = 0.08 + Math.sin(s * 1.7) * 0.07; break;
    case 'hop': p.y = Math.abs(Math.sin(s * 2.3)) * 0.16; p.scale = 1 + Math.sin(s * 4.6) * 0.015; break;
    case 'sway': p.roll = Math.sin(s * 1.6) * 0.07; break;
    case 'swim': p.yaw += Math.sin(s * 1.3) * 0.3; p.y = Math.sin(s * 2.6) * 0.03; break;
    case 'vibrate': p.x = Math.sin(s * 70) * 0.012; break;
    case 'skitter': p.x = Math.sin(s * 2.2) * 0.08; p.y = Math.abs(Math.sin(s * 9)) * 0.015; break;
    case 'creep': p.x = Math.sin(s * 0.8) * 0.05; p.scale = 1 + Math.sin(s * 1.6) * 0.012; break;
    case 'flicker': p.scale = 1 + Math.sin(s * 3) * 0.01; p.roll = Math.sin(s * 0.9) * 0.03; break;
    default: p.scale = 1 + Math.sin(s * 1.8) * 0.018;
  }
  // hit flinch when the encounter just took a hit
  const h = t - (v.hitAt ?? v.born);
  if (h < 0.45 && v.host.closest('.anim-hit')) { p.x = (p.x ?? 0) + Math.sin(h * 60) * 0.06 * (1 - h / 0.45); p.roll = (p.roll ?? 0) - 0.08 * (1 - h / 0.45); }
  return p;
}

function frame(now: number) {
  raf = 0;
  if (!running) return;
  const t0 = performance.now();
  const t = now / 1000;
  const still = reducedMotion();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const live: { v: View; w: number; h: number }[] = [];
  for (const v of views) {
    if (!v.canvas.isConnected) { if (t0 - (v.goneAt ??= t0) > 1500) views.delete(v); continue; }
    v.goneAt = undefined;
    const r = v.canvas.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    if (v.canvas.clientWidth < 2) continue;
    const w = Math.round((v.canvas.clientWidth || r.width) * dpr), h = Math.round((v.canvas.clientHeight || r.height) * dpr);
    if (v.canvas.width !== w || v.canvas.height !== h) { v.canvas.width = w; v.canvas.height = h; }
    live.push({ v, w, h });
  }
  if (live.length) {
    if (!liveR) { liveR = new THREE.WebGLRenderer({ alpha: true, antialias: true }); liveR.setPixelRatio(1); liveR.setScissorTest(true); }
    const W = Math.max(...live.map((x) => x.w)), H = Math.max(...live.map((x) => x.h));
    const cur = liveR.getSize(new THREE.Vector2());
    if (cur.x < W || cur.y < H) liveR.setSize(Math.max(W, cur.x), Math.max(H, cur.y), false);
    const RH = liveR.getSize(new THREE.Vector2()).y;
    for (const { v, w, h } of live) {
      if (!v.dragging && v.spin) { v.yaw += v.spin; v.spin *= 0.92; if (Math.abs(v.spin) < 0.001) v.spin = 0; }
      if (!v.dragging && !v.spin) v.yaw *= 0.97; // ease back to the 3/4 view
      const m = model(v.key, v.gleam);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      stage(m, poseFor(v, t, still));
      liveR.setViewport(0, 0, w, h); liveR.setScissor(0, 0, w, h);
      liveR.setClearColor(0x000000, 0); liveR.clear();
      liveR.render(scene, camera);
      scene.remove(m);
      v.ctx.clearRect(0, 0, w, h);
      v.ctx.drawImage(liveR.domElement, 0, RH - h, w, h, 0, 0, w, h);
    }
  }
  if (views.size && !still) raf = requestAnimationFrame(frame);
  else if (views.size) setTimeout(() => { if (!raf && running) raf = requestAnimationFrame(frame); }, 250);
}
function kick() { if (!raf && running) raf = requestAnimationFrame(frame); }

// ------------------------------------------------------------------ upgrading placeholders
const queue: HTMLElement[] = [];
let pumping = false;

/** Layout size of the placeholder. Uses computed sizes, not getBoundingClientRect, which shrinks while a
 *  pop-in / scale animation is running (result cards, modals) and would bake in a tiny model. */
function hostSize(host: HTMLElement): number {
  if (!host.getClientRects().length) return 0; // not rendered yet
  const svg = host.querySelector('svg');
  if (svg) {
    const cs = getComputedStyle(svg);
    const w = parseFloat(cs.width), h = parseFloat(cs.height);
    if (w > 0 && h > 0) return Math.round(Math.max(w, h));
    const a = Number(svg.getAttribute('width')) || 0;
    if (a) return a;
  }
  return Math.max(host.offsetWidth, host.offsetHeight) || 0;
}

function upgrade(host: HTMLElement): boolean {
  const size = hostSize(host);
  if (!size) return false; // not visible yet; try again later
  const key = host.dataset.c3d!;
  const gleam = host.dataset.var === '1';
  host.dataset.up = '1';
  host.style.width = host.style.height = size + 'px';
  if (host.classList.contains('live')) {
    // Re-rendered screens (battle turns) get the same figure back: keep its canvas so nothing flashes.
    for (const old of views) {
      if (old.canvas.isConnected || old.key !== key || old.gleam !== gleam || old.canvas.style.width !== size + 'px') continue;
      old.host = host; old.dragging = false;
      if (host.closest('.anim-hit')) old.hitAt = performance.now() / 1000;
      host.replaceChildren(old.canvas);
      kick();
      return true;
    }
    const canvas = document.createElement('canvas');
    canvas.className = 'c3d-live';
    canvas.style.width = canvas.style.height = size + 'px';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', host.querySelector('svg')?.getAttribute('aria-label') ?? 'Lingerling');
    const v: View = { host, canvas, ctx: canvas.getContext('2d')!, key, gleam, motion: host.dataset.motion ?? 'breathe', born: performance.now() / 1000, yaw: 0, dragging: false, lastX: 0, spin: 0 };
    canvas.addEventListener('pointerdown', (e) => { v.dragging = true; v.lastX = e.clientX; v.spin = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!v.dragging) return; const dx = e.clientX - v.lastX; v.lastX = e.clientX; v.yaw += dx * 0.012; v.spin = dx * 0.012; kick(); });
    const end = () => { v.dragging = false; kick(); };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    host.replaceChildren(canvas);
    views.add(v);
    kick();
  } else {
    const img = new Image();
    img.className = 'c3d-img';
    img.width = img.height = size;
    img.alt = host.querySelector('svg')?.getAttribute('aria-label') ?? 'Lingerling';
    img.decoding = 'async';
    img.src = snapshot(key, gleam);
    host.replaceChildren(img);
  }
  return true;
}

function pump() {
  pumping = false;
  const t0 = performance.now();
  while (queue.length && performance.now() - t0 < 14) {
    const host = queue.shift()!;
    if (!host.isConnected || host.dataset.up) continue;
    try { if (!upgrade(host)) delete host.dataset.q; } catch (e) { host.dataset.up = 'err'; console.warn('3D art failed for', host.dataset.c3d, e); }
  }
  if (queue.length) { pumping = true; requestAnimationFrame(pump); }
}

function scan() {
  if (!running) return;
  // cached and live ones first: they are instant or matter most
  const hosts = [...document.querySelectorAll<HTMLElement>('.c3d:not([data-up]):not([data-q])')];
  hosts.sort((a, b) => Number(b.classList.contains('live')) - Number(a.classList.contains('live')));
  for (const h of hosts) { h.dataset.q = '1'; queue.push(h); }
  if (queue.length && !pumping) pump();
}

let observer: MutationObserver | null = null;
let scanQueued = false;
function queueScan() { if (scanQueued) return; scanQueued = true; requestAnimationFrame(() => { scanQueued = false; scan(); }); }

export function start() {
  if (running) return;
  running = true;
  if (!scene) setupScene();
  observer = new MutationObserver(scan); // runs before paint, so placeholders rarely show their 2D fallback
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', queueScan);
  queueScan();
}

export function stop() {
  running = false;
  observer?.disconnect();
  views.clear();
  queue.length = 0;
}

/** Test/debug hook: how many 3D figures are on screen. */
export function stats() { return { views: views.size, snaps: snaps.size, models: models.size }; }
