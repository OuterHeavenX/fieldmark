import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';

/** Base path for GitHub Pages project sites. Override with FM_BASE=/ for root hosting. */
const base = process.env.FM_BASE ?? '/fieldmark/';

/**
 * Generates sw.js with a precache list of the game shell + Demo assets.
 * Third-party map tiles are deliberately never cached.
 */
function serviceWorker(): Plugin {
  return {
    name: 'fieldmarks-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
      const publicFiles = ['manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
      const all = ['', ...files.filter((f) => f !== 'index.html'), ...publicFiles];
      const version = createHash('sha256').update(all.join('|') + JSON.stringify(Object.keys(bundle).map((k) => (bundle[k] as any).code?.length ?? 0))).digest('hex').slice(0, 12);
      const src = `/* Fieldmarks service worker (generated). Caches the game shell + Demo only. */
const CACHE = 'fieldmarks-${version}';
const BASE = ${JSON.stringify(base)};
const PRECACHE = ${JSON.stringify(all)}.map((f) => BASE + f);
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('fieldmarks-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return; // map tiles etc. go straight to network
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(BASE, cp)); return r; }).catch(() => caches.match(BASE, { ignoreVary: true, ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreVary: true }).then((hit) => hit || fetch(e.request)));
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

export default defineConfig({
  base,
  plugins: [serviceWorker()],
  build: { target: 'es2020', sourcemap: false, chunkSizeWarningLimit: 600 },
  test: { environment: 'node' },
} as any);
