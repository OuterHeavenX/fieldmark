import { App } from './app';

const app = new App(document.getElementById('app')!);
void app.boot();
(window as any).__fm = app; // handy for debugging & automated tests; holds no secrets

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js', { scope: import.meta.env.BASE_URL }).catch(() => {});
  });
}
