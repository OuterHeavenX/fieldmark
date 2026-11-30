import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { emptySave, ensureProfile, exportSave, importSave, loadSave, validateSave, writeSave } from '../src/store/save';
import { createBattle, act } from '../src/game/battle';
import { claimKey, snapshot } from '../src/game/profile';

describe('save file', () => {
  it('round-trips through export/import', () => {
    const s = emptySave();
    const p = ensureProfile(s, 'demo', 1);
    p.guide['curbsprout'] = { state: 'cataloged', seen: 2, captures: 1, firstSeen: 1 };
    p.companions = ['curbsprout'];
    const r = importSave(exportSave(s));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.save.profiles.demo!.companions).toEqual(['curbsprout']);
  });
  it('rejects invalid or foreign files with a clear error', () => {
    expect(importSave('nope').ok).toBe(false);
    expect(importSave('{"app":"other"}').ok).toBe(false);
    const s = emptySave(); const p = ensureProfile(s, 'live', 1);
    p.companions = ['porchlight-moth']; // not captured
    expect(validateSave(JSON.parse(JSON.stringify(s))).ok).toBe(false);
    const s2 = emptySave(); s2.schema = 99;
    expect(validateSave(s2).ok).toBe(false);
  });
  it('refuses saves that contain coordinates', () => {
    const s = emptySave(); const p = ensureProfile(s, 'live', 1) as any;
    p.lastSeen = { lat: 40.7, lon: -74 };
    const r = validateSave(JSON.parse(JSON.stringify(s)));
    expect(r.ok).toBe(false);
  });
  it('persists and resumes mid-battle state in IndexedDB', async () => {
    const s = emptySave();
    const p = ensureProfile(s, 'demo', 1);
    let b = createBattle({ key: claimKey('b:x'), speciesId: 'railknell', difficulty: 1, player: snapshot(p), companions: [], nonce: 1 });
    b = act(b, 'probe').state;
    p.battle = b;
    s.lastMode = 'demo';
    await writeSave(s);
    const back = await loadSave();
    expect(back.lastMode).toBe('demo');
    expect(back.profiles.demo!.battle!.turn).toBe(2);
    expect(back.profiles.demo!.battle!.flux).toBe(b.flux);
    expect(JSON.stringify(back)).not.toMatch(/"lat"|"lon"/);
  });
});
