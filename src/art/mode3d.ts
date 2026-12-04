/**
 * Tiny switch for 3D art. Kept separate from three3d.ts so the main bundle never pulls in three.js;
 * the engine is loaded lazily and upgrades the `.c3d` placeholders it finds in the page.
 */
export const mode3d: { on: boolean; ready: boolean; snap: ((id: string) => string | null) | null } = { on: false, ready: false, snap: null };

export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

let loading: Promise<boolean> | null = null;
/** Turn 3D on and load the engine. Resolves false if WebGL or the chunk is unavailable (2D art stays). */
export function enable3d(onReady?: () => void): Promise<boolean> {
  if (!webglAvailable()) { mode3d.on = false; return Promise.resolve(false); }
  mode3d.on = true;
  loading ??= import('./three3d')
    .then((m) => { m.start(); mode3d.snap = m.snapshotUrl; mode3d.ready = true; onReady?.(); return true; })
    .catch(() => { mode3d.on = false; loading = null; return false; });
  return loading;
}

export function disable3d() {
  mode3d.on = false;
  mode3d.snap = null; mode3d.ready = false; loading = null;
  if (mode3d.ready) void import('./three3d').then((m) => m.stop());
}
