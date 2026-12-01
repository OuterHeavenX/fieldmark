import { describe, expect, it } from 'vitest';
import { apMax, AP_REGEN_MS, craft, currentAp, dailyRestock, encounterCost, msToNextAp, residueFor, spendAp, DAILY_JARS } from '../src/game/economy';
import { newProfile, snapshot, claimKey } from '../src/game/profile';
import { act, canUse, createBattle } from '../src/game/battle';
import { resolveBattle } from '../src/game/chapter';
import { terrainLeads } from '../src/game/encounters';
import { validateSave, emptySave } from '../src/store/save';
import { SPECIES_BY_ID } from '../src/data/species';
import { playBattle } from './sim';

const T0 = Date.UTC(2026, 11, 1, 12, 0);

describe('AP (Action Points)', () => {
  it('costs scale with rarity; the first chapter lead is free', () => {
    expect(encounterCost('curbsprout', null)).toBe(1);
    expect(encounterCost('static-lark', null)).toBe(2);
    expect(encounterCost('fogloom', null)).toBe(3);
    expect(encounterCost('moonwell-whale', null)).toBe(4);
    expect(encounterCost('porchlight-moth', 'ch:moth')).toBe(0);
    expect(encounterCost('railknell', 'ch:railknell')).toBe(1);
  });
  it('limits a sitting and regenerates over real time', () => {
    const p = newProfile('live', T0);
    expect(currentAp(p, T0)).toBe(10);
    let n = 0;
    while (spendAp(p, 2, T0)) n++;
    expect(n).toBe(5);
    expect(spendAp(p, 1, T0)).toBe(false);
    expect(currentAp(p, T0 + AP_REGEN_MS - 1)).toBe(0);
    expect(currentAp(p, T0 + AP_REGEN_MS)).toBe(1);
    expect(msToNextAp(p, T0 + AP_REGEN_MS + 1000)).toBe(AP_REGEN_MS - 1000);
    expect(currentAp(p, T0 + 60 * 60_000)).toBe(10); // ~1 hour to full
    expect(currentAp(p, T0 + 10 * 60 * 60_000)).toBe(apMax(p)); // capped
  });
  it('partial regen progress is kept when spending', () => {
    const p = newProfile('live', T0);
    spendAp(p, 10, T0);
    spendAp(p, 1, T0 + AP_REGEN_MS * 1.5); // regained 1, spent it; half a tick banked
    expect(currentAp(p, T0 + AP_REGEN_MS * 2)).toBe(1);
  });
  it('level-up refills AP', () => {
    const p = newProfile('demo', T0);
    spendAp(p, 9, T0);
    p.xp = 49; // one XP short of level 2
    const b = { ...createBattle({ key: claimKey('lv'), speciesId: 'curbsprout', difficulty: 1, player: snapshot(p), companions: [], nonce: 1, jars: 3 }), outcome: 'captured' as const };
    const r = resolveBattle(p, b, T0, 1);
    expect(r.levels).toBe(1);
    expect(currentAp(p, T0)).toBe(apMax(p));
  });
});

describe('Field Jars, Residue and crafting', () => {
  it('every Bind uses a jar, hit or miss; no jars → no Bind', () => {
    const p = newProfile('demo', T0);
    let b = createBattle({ key: claimKey('j'), speciesId: 'shelterback', difficulty: 3, player: snapshot(p), companions: [], nonce: 1, jars: 1 });
    expect(canUse(b, 'bind').ok).toBe(true);
    b = act(b, 'bind').state;
    if (!b.outcome) {
      expect(b.jars).toBe(0);
      expect(canUse(b, 'bind')).toEqual({ ok: false, why: 'Out of Field Jars' });
    }
  });
  it('jars used in battle are written back to the profile once', () => {
    const p = newProfile('demo', T0);
    p.jars = 4;
    let b = createBattle({ key: claimKey('w'), speciesId: 'plugpup', difficulty: 1, player: snapshot(p), companions: [], nonce: 1, jars: p.jars });
    ({ b } = playBattle(b));
    resolveBattle(p, b, T0, 1);
    expect(p.jars).toBe(b.jars);
    expect(p.jars).toBeLessThan(4);
  });
  it('Gilded Bind adds +15% and uses a gilded jar', () => {
    const p = newProfile('demo', T0);
    let b = createBattle({ key: claimKey('g'), speciesId: 'curbsprout', difficulty: 1, player: snapshot(p), companions: [], nonce: 1, jars: 0, gilded: 1 });
    expect(canUse(b, 'bind').ok).toBe(false);
    expect(canUse(b, 'bind-gilded').ok).toBe(true);
    b = act(b, 'bind-gilded').state;
    expect(b.gilded).toBe(0);
  });
  it('Disperse needs the capture band, gives Residue, uses the signal, and is not allowed on chapter leads', () => {
    const p = newProfile('demo', T0);
    let b = createBattle({ key: claimKey('d'), speciesId: 'turnstile-hare', difficulty: 1, player: snapshot(p), companions: [], nonce: 1, jars: 5 });
    expect(canUse(b, 'disperse').ok).toBe(false);
    ({ b } = playBattle(b, { disperse: true }));
    expect(b.outcome).toBe('dispersed');
    const r = resolveBattle(p, b, T0, 1);
    expect(p.residue).toBe(residueFor('turnstile-hare'));
    expect(r.residue).toBe(2);
    expect(claimKey('d') in p.claims).toBe(true);
    expect(p.guide['turnstile-hare'].state).toBe('observed');
    const lead = createBattle({ key: claimKey('ch:moth'), speciesId: 'porchlight-moth', difficulty: 1, lead: 'ch:moth', player: snapshot(p), companions: [], nonce: 1, jars: 5 });
    expect(canUse({ ...lead, flux: 10 }, 'disperse').ok).toBe(false);
  });
  it('crafting converts Residue into jars; blocked mid-battle', () => {
    const p = newProfile('demo', T0);
    p.residue = 11; p.jars = 0;
    expect(craft(p, 'jar').ok).toBe(true);
    expect(craft(p, 'gilded').ok).toBe(true);
    expect(p).toMatchObject({ jars: 1, gilded: 1, residue: 0 });
    expect(craft(p, 'jar')).toEqual({ ok: false, why: 'Needs 3 Residue' });
    p.residue = 9; p.battle = createBattle({ key: 'x', speciesId: 'curbsprout', difficulty: 1, player: snapshot(p), companions: [], nonce: 1 });
    expect(craft(p, 'jar').ok).toBe(false);
  });
  it('daily restock happens once per local day', () => {
    const p = newProfile('live', T0);
    expect(dailyRestock(p, T0, 0)).toBe(0); // day one: starter kit only
    expect(dailyRestock(p, T0 + 24 * 3600_000, 0)).toBe(DAILY_JARS);
    expect(dailyRestock(p, T0 + 25 * 3600_000, 0)).toBe(0);
    expect(dailyRestock(p, T0 + 48 * 3600_000, 0)).toBe(DAILY_JARS);
    expect(p.jars).toBe(5 + 2 * DAILY_JARS);
  });
});

describe('Rare escapes and Mythic spawns', () => {
  it('Rare/Mythic Lingerlings escape after their turn limit and the signal is used up', () => {
    const p = newProfile('demo', T0);
    let b = createBattle({ key: claimKey('esc'), speciesId: 'moonwell-whale', difficulty: 3, player: { ...snapshot(p), resolve: 5, level: 10 }, companions: [], nonce: 1, jars: 0 });
    for (let i = 0; i < 30 && !b.outcome; i++) b = act(b, 'brace').state;
    expect(b.outcome).toBe('escaped');
    expect(b.turn).toBe(SPECIES_BY_ID['moonwell-whale'].escapeAfter! + 1);
    resolveBattle(p, b, T0, 9);
    expect(claimKey('esc') in p.claims).toBe(true);
  });
  it('Mythics only roll in their habitat and phase, at an extremely rare rate', () => {
    let nightWater = 0, dayWater = 0, total = 0;
    for (let i = 0; i < 4000; i++) {
      const c = { la: 3000 + (i % 80), lo: 9000 + Math.floor(i / 80) };
      // window chosen so local hour (tz 0) is 2am (night) vs noon (day)
      nightWater += terrainLeads(c, 499994, 0, "water").filter((l) => l.speciesId === 'moonwell-whale').length;
      dayWater += terrainLeads(c, 500004, 0, "water").filter((l) => l.speciesId === 'moonwell-whale').length;
      total++;
    }
    expect(dayWater).toBe(0);
    expect(nightWater / total).toBeGreaterThan(0.012);
    expect(nightWater / total).toBeLessThan(0.04);
    for (let i = 0; i < 2000; i++) expect(terrainLeads({ la: i, lo: 1 }, 499994, 0, "urban").some((l) => l.speciesId === 'moonwell-whale')).toBe(false);
  });
});

describe('save migration', () => {
  it('older saves gain AP, jars and residue', () => {
    const s = emptySave() as any;
    const p = newProfile('demo', T0) as any;
    delete p.ap; delete p.apAt; delete p.jars; delete p.gilded; delete p.residue; delete p.lastRestockDay;
    s.profiles.demo = p;
    const r = validateSave(JSON.parse(JSON.stringify(s)));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.save.profiles.demo).toMatchObject({ ap: 10, jars: 5, gilded: 0, residue: 0 });
  });
});
