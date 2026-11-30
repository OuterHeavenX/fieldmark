import { describe, expect, it } from 'vitest';
import { loadWidget, texts } from './helpers';
import { baseLeads, cellOf, timeWindow, broadClue } from '../src/shared/core';
import { buildSignals } from '../src/game/encounters';
import { newProfile, claimKey } from '../src/game/profile';

const CASES: [number, number, number, number][] = [
  [40.758, -73.9855, Date.UTC(2026, 10, 30, 23, 15), -300],
  [51.5014, -0.1419, Date.UTC(2026, 5, 1, 7, 59, 59), 60],
  [35.6595, 139.7005, Date.UTC(2026, 0, 15, 12, 0, 0), 540],
  [-33.8568, 151.2153, Date.UTC(2026, 2, 3, 3, 30), 660],
  [19.4326, -99.1332, Date.UTC(2026, 7, 9, 2, 5), -360],
  [64.1466, -21.9426, Date.UTC(2026, 11, 21, 15, 0), 0],
];

describe('widget ↔ browser seed parity', () => {
  it('generated widget computes identical leads to the TS core', async () => {
    const w = await loadWidget();
    for (const [lat, lon, t, tz] of CASES) {
      const fromWidget = w.computeLeads(lat, lon, t, tz);
      const core = baseLeads(cellOf(lat, lon), timeWindow(t), tz);
      expect(fromWidget.leads.map((l: any) => l.id)).toEqual(core.map((l) => l.id));
      expect(fromWidget.leads.map((l: any) => l.speciesId)).toEqual(core.map((l) => l.speciesId));
      expect(fromWidget.leads.map((l: any) => l.difficulty)).toEqual(core.map((l) => l.difficulty));
      expect(fromWidget.leads.map((l: any) => l.clue)).toEqual(core.map((l) => broadClue(l.speciesId)));
    }
  });
  it('every widget lead is a real encounter in the browser base pool', async () => {
    const w = await loadWidget();
    for (const [lat, lon, t, tz] of CASES) {
      const p = newProfile('live', t);
      p.chapter.step = 6;
      const cell = cellOf(lat, lon);
      const sigs = buildSignals({ lat, lon, cell, now: t, tzOffsetMin: tz, habitatOf: () => 'urban', profile: p });
      for (const l of w.computeLeads(lat, lon, t, tz).leads) {
        const s = sigs.find((x) => x.id === l.id);
        expect(s, l.id).toBeTruthy();
        expect(s!.kind).toBe('base');
        expect(s!.speciesId).toBe(l.speciesId);
        expect(s!.playable).toBe(true);
      }
    }
  });
  it('a claimed lead disappears in the browser (no regenerated reward)', async () => {
    const [lat, lon, t, tz] = CASES[0];
    const w = await loadWidget();
    const lead = w.computeLeads(lat, lon, t, tz).leads[0];
    const p = newProfile('live', t);
    p.claims[claimKey(lead.id)] = timeWindow(t);
    const sigs = buildSignals({ lat, lon, cell: cellOf(lat, lon), now: t, tzOffsetMin: tz, habitatOf: () => 'neutral', profile: p });
    expect(sigs.find((s) => s.id === lead.id)).toBeUndefined();
  });
});

describe('Scriptable widget runtime (mocked)', () => {
  it('renders leads, links only to the static #scan intent, suggests refresh', async () => {
    const w = await loadWidget({ run: true, location: { latitude: 40.758, longitude: -73.9855, horizontalAccuracy: 30 } });
    const wd = w.widget();
    expect(wd.url).toBe('https://outerheavenx.github.io/fieldmarks/#scan');
    expect(wd.url).not.toMatch(/\d{2}\.\d|lat|lon|cell/);
    expect(wd.refreshAfterDate).toBeInstanceOf(Date);
    const tx = texts(wd).join(' | ');
    expect(tx).toMatch(/signal/);
    expect(tx).toMatch(/Scanned/);
  });
  it('shows "Open to scan" when location is unavailable or imprecise', async () => {
    for (const location of [null, 'throw', { latitude: 1, longitude: 1, horizontalAccuracy: 5000 }]) {
      const w = await loadWidget({ run: true, location, widgetFamily: 'small' });
      const wd = w.widget();
      expect(texts(wd)).toContain('Open to scan');
      expect(wd.url).toBe('https://outerheavenx.github.io/fieldmarks/#scan');
    }
  });
  it('contains no Node imports and embeds only the base pool', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('../scriptable/FieldmarksScanner.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/require\(|^import /m);
    expect(src).not.toMatch(/midnight-terminus|rainprint|fogloom/);
    expect(src).not.toMatch(/FileManager|Keychain\.set/);
  });
});
