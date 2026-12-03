import { describe, expect, it } from 'vitest';
import { buy, sellResidue, shopHelp, SHOP, spendAp, currentAp, apMax, coinsForCapture, coinsForDisperse, dailyRestock, DAILY_COINS } from '../src/game/economy';
import { newProfile, snapshot, claimKey } from '../src/game/profile';
import { createBattle } from '../src/game/battle';
import { resolveBattle } from '../src/game/chapter';
import { emptySave, validateSave } from '../src/store/save';
import { playBattle } from './sim';

const T0 = Date.UTC(2026, 11, 1, 12, 0);
const price = (id: string) => SHOP.find((s) => s.id === id)!.price;

describe('Field Supply Shop', () => {
  it('buys jars with coins and refuses when you cannot afford it', () => {
    const p = newProfile('demo', T0);
    expect(p.coins).toBe(50);
    expect(buy(p, 'jar', T0, 0).ok).toBe(true);
    expect(p).toMatchObject({ jars: 6, coins: 50 - price('jar') });
    expect(buy(p, 'jar', T0, 0)).toEqual({ ok: false, why: `Needs ${price('jar')} coins` });
    expect(p.jars).toBe(6);
  });
  it('a crate gives 5 jars and is cheaper per jar; gilded jars too', () => {
    const p = newProfile('demo', T0);
    p.coins = 1000;
    buy(p, 'jar5', T0, 0); buy(p, 'gilded', T0, 0);
    expect(p).toMatchObject({ jars: 10, gilded: 1, coins: 1000 - price('jar5') - price('gilded') });
    expect(price('jar5')).toBeLessThan(price('jar') * 5);
  });
  it('jars bought mid-encounter go into the encounter and survive the write-back', () => {
    const p = newProfile('demo', T0);
    p.coins = 100; p.jars = 0;
    p.battle = createBattle({ key: claimKey('m'), speciesId: 'plugpup', difficulty: 1, player: snapshot(p), companions: [], nonce: 1, jars: 0 });
    expect(buy(p, 'jar', T0, 0).ok).toBe(true);
    expect(p.battle!.jars).toBe(1);
    expect(p.jars).toBe(0);
    let b = p.battle!;
    b = { ...b, outcome: 'fled' };
    resolveBattle(p, b, T0, 1);
    expect(p.jars).toBe(1);
  });
  it('Thermos gives AP once per day and not when AP is full', () => {
    const p = newProfile('demo', T0);
    p.coins = 500;
    expect(buy(p, 'thermos', T0, 0)).toEqual({ ok: false, why: 'AP is already full' });
    spendAp(p, 6, T0);
    expect(buy(p, 'thermos', T0, 0).ok).toBe(true);
    expect(currentAp(p, T0)).toBe(7);
    expect(buy(p, 'thermos', T0, 0)).toEqual({ ok: false, why: 'One Thermos per day' });
    spendAp(p, 8, T0 + 86_400_000);
    expect(buy(p, 'thermos', T0 + 86_400_000, 0).ok).toBe(true);
    expect(currentAp(p, T0 + 86_400_000)).toBeLessThanOrEqual(apMax(p) + 5);
  });
  it('sells Residue for coins', () => {
    const p = newProfile('demo', T0);
    p.residue = 4;
    expect(sellResidue(p, 4).ok).toBe(true);
    expect(p).toMatchObject({ residue: 0, coins: 70 });
    expect(sellResidue(p, 1).ok).toBe(false);
  });
});

describe('earning coins', () => {
  it('captures and disperses pay coins by rarity; duplicates pay half; Gleaming pays more', () => {
    expect(coinsForCapture('curbsprout', false, false)).toBe(10);
    expect(coinsForCapture('fogloom', false, false)).toBe(30);
    expect(coinsForCapture('moonwell-whale', false, false)).toBe(120);
    expect(coinsForCapture('curbsprout', true, false)).toBe(5);
    expect(coinsForCapture('curbsprout', false, true)).toBe(15);
    expect(coinsForDisperse('static-lark')).toBe(12);
  });
  it('a capture adds coins once (no double award on reload)', () => {
    const p = newProfile('demo', T0);
    let b = createBattle({ key: claimKey('c1'), speciesId: 'curbsprout', difficulty: 1, player: snapshot(p), companions: [], nonce: 1, jars: 5 });
    ({ b } = playBattle(b));
    const before = p.coins;
    const r = resolveBattle(p, b, T0, 1);
    expect(r.coins).toBeGreaterThanOrEqual(10);
    const after = p.coins;
    resolveBattle(p, b, T0, 1);
    expect(p.coins).toBe(after);
    expect(after - before).toBe(r.coins);
  });
  it('daily supplies include coins from day two', () => {
    const p = newProfile('demo', T0);
    dailyRestock(p, T0, 0);
    expect(p.coins).toBe(50);
    dailyRestock(p, T0 + 86_400_000, 0);
    expect(p.coins).toBe(50 + DAILY_COINS);
  });
  it('older saves get a starting purse', () => {
    const s = emptySave() as any;
    const p = newProfile('demo', T0) as any;
    delete p.coins; delete p.lastThermosDay;
    s.profiles.demo = p;
    const r = validateSave(JSON.parse(JSON.stringify(s)));
    expect(r.ok && r.save.profiles.demo!.coins).toBe(50);
  });
});

describe('shop explanation cards', () => {
  it('every item (and selling Residue) explains what it is, how it works, when to use it', () => {
    for (const id of [...SHOP.map((s) => s.id), 'sell'] as const) {
      const h = shopHelp(id);
      expect(h.what.length, id).toBeGreaterThan(40);
      expect(h.use.length, id).toBeGreaterThanOrEqual(3);
      expect(h.when.length, id).toBeGreaterThan(20);
      expect(h.tip.length, id).toBeGreaterThan(20);
    }
    expect(shopHelp('gilded').what).toContain('+15%');
    expect(shopHelp('thermos').what).toContain('+3 AP');
  });
});
