/**
 * Browser location: requested only after an explicit tap, watched only while
 * the page is visible, stopped when hidden. Raw coordinates live only in memory.
 */
export type LocStatus = 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'insecure';

export interface Fix { lat: number; lon: number; accuracy: number; at: number }

export const POOR_ACCURACY_M = 100;
export const UNUSABLE_ACCURACY_M = 1500;
export const STALE_MS = 90_000;

export interface LocListener { (s: { status: LocStatus; fix: Fix | null; message: string }): void }

export class LocationController {
  status: LocStatus = 'idle';
  fix: Fix | null = null;
  private watchId: number | null = null;
  private wanted = false;
  private listeners: LocListener[] = [];
  private geo: Geolocation | undefined;

  constructor(geo: Geolocation | undefined = typeof navigator !== 'undefined' ? navigator.geolocation : undefined) {
    this.geo = geo;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') this.pause();
        else if (this.wanted) this.startWatch();
      });
    }
  }

  on(l: LocListener) { this.listeners.push(l); }
  private emit(message = '') { for (const l of this.listeners) l({ status: this.status, fix: this.fix, message }); }

  /** Must be called from a user gesture (tap). */
  start() {
    if (typeof window !== 'undefined' && !window.isSecureContext) { this.status = 'insecure'; this.emit('Location needs HTTPS.'); return; }
    if (!this.geo) { this.status = 'unsupported'; this.emit('This browser has no location support.'); return; }
    this.wanted = true;
    this.status = 'requesting';
    this.emit('Asking for your location…');
    this.startWatch();
  }

  stop() { this.wanted = false; this.pause(); this.fix = null; this.status = 'idle'; }

  private pause() {
    if (this.watchId !== null && this.geo) this.geo.clearWatch(this.watchId);
    this.watchId = null;
  }

  isWatching() { return this.watchId !== null; }

  private startWatch() {
    if (!this.geo || this.watchId !== null) return;
    this.watchId = this.geo.watchPosition(
      (pos) => {
        this.fix = { lat: pos.coords.latitude, lon: pos.coords.longitude, accuracy: pos.coords.accuracy, at: pos.timestamp || Date.now() };
        this.status = 'active';
        this.emit();
      },
      (err) => {
        if (err.code === 1) { this.status = 'denied'; this.wanted = false; this.pause(); this.emit('Location permission was denied.'); }
        else if (err.code === 3) { this.status = this.fix ? 'active' : 'timeout'; this.emit('Still waiting for a location fix…'); }
        else { this.status = this.fix ? 'active' : 'unavailable'; this.emit('Location is unavailable right now.'); }
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
  }

  quality(now = Date.now()): 'good' | 'poor' | 'unusable' | 'stale' | 'none' {
    if (!this.fix) return 'none';
    if (now - this.fix.at > STALE_MS) return 'stale';
    if (this.fix.accuracy > UNUSABLE_ACCURACY_M) return 'unusable';
    if (this.fix.accuracy > POOR_ACCURACY_M) return 'poor';
    return 'good';
  }
}
