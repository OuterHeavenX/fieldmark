import { describe, expect, it } from 'vitest';
import { checkIn, claimable, claimMedal, MEDALS, MEDAL_BY_ID, PETS_PER_DAY, pet, petsLeft, reached, residents, streakReward } from '../src/game/medals';
import { newProfile, type Profile } from '../src/game/profile';
import { bondOf } from '../src/game/station';
import { emptySave, validateSave } from '../src/store/save';

const own = (p: Profile, id: string) => { p.guide[id] = { state: 'cataloged', seen: 1, captures: 1, firstSeen: 1, copies: 1 }; };

describe('daily streak', () => {
  it('pays once per day and grows on consecutive days', () => {
    const p = newProfile('demo', 0);
    const c0 = p.coins;
    const a = checkIn(p, 100)!;
    expect(a.count).toBe(1);
    expect(p.coins).toBe(c0 + 30);
    expect(checkIn(p, 100)).toBeNull();
    expect(checkIn(p, 101)!.count).toBe(2);
    expect(checkIn(p, 102)!.count).toBe(3);
    expect(p.streak!.best).toBe(3);
  });
  it('resets after a missed day but keeps the best', () => {
    const p = newProfile('demo', 0);
    checkIn(p, 1); checkIn(p, 2); checkIn(p, 3);
    const r = checkIn(p, 5)!;
    expect(r.count).toBe(1);
    expect(r.broken).toBe(true);
    expect(p.streak!.best).toBe(3);
    expect(p.streak!.total).toBe(4);
  });
  it('day 7 and beyond pay the big reward', () => {
    expect(streakReward(7).gilded).toBe(1);
    expect(streakReward(30)).toEqual(streakReward(7));
  });
});

describe('field medals', () => {
  it('every medal has rising goals', () => {
    for (const m of MEDALS) expect(m.goals[0] < m.goals[1] && m.goals[1] < m.goals[2]).toBe(true);
  });
  it('tiers are claimed one at a time and only when reached', () => {
    const p = newProfile('demo', 0);
    expect(claimMedal(p, 'catalog')).toBeNull();
    ['candlewick', 'kilnfox', 'kitewisp', 'fizzfin', 'cobblecub'].forEach((id) => own(p, id));
    expect(reached(p, MEDAL_BY_ID.catalog)).toBe(1);
    expect(claimable(p).map((m) => m.id)).toContain('catalog');
    const coins = p.coins;
    const r = claimMedal(p, 'catalog')!;
    expect(r.tier).toBe(1);
    expect(p.coins).toBeGreaterThan(coins);
    expect(claimMedal(p, 'catalog')).toBeNull();
    expect(claimable(p).map((m) => m.id)).not.toContain('catalog');
  });
});

describe('sanctuary', () => {
  it('petting raises Bond once per Lingerling per day, with a daily cap', () => {
    const p = newProfile('demo', 0);
    const ids = ['candlewick', 'kilnfox', 'kitewisp', 'fizzfin', 'cobblecub', 'curbsprout'];
    ids.forEach((id) => own(p, id));
    expect(residents(p).length).toBe(6);
    expect(pet(p, 'candlewick', 10).ok).toBe(true);
    expect(bondOf(p, 'candlewick')).toBe(3);
    expect(pet(p, 'candlewick', 10).ok).toBe(false);
    ids.slice(1, PETS_PER_DAY).forEach((id) => expect(pet(p, id, 10).ok).toBe(true));
    expect(petsLeft(p, 10)).toBe(0);
    expect(pet(p, 'curbsprout', 10).ok).toBe(false);
    expect(petsLeft(p, 11)).toBe(PETS_PER_DAY);
    expect(pet(p, 'candlewick', 11).ok).toBe(true);
    expect(p.sanctuary!.total).toBe(PETS_PER_DAY + 1);
  });
  it('cannot pet a Lingerling you do not own', () => {
    expect(pet(newProfile('demo', 0), 'candlewick', 1).ok).toBe(false);
  });
});

describe('save', () => {
  it('streak, medals and sanctuary survive validation; junk is rejected', () => {
    const p = newProfile('demo', 0);
    own(p, 'candlewick');
    checkIn(p, 5); pet(p, 'candlewick', 5);
    p.medals = { catalog: 1 };
    const s = emptySave(); s.profiles.demo = p;
    expect(validateSave(JSON.parse(JSON.stringify(s))).ok).toBe(true);
    (p as any).medals = { nope: 2 };
    expect(validateSave(JSON.parse(JSON.stringify(s))).ok).toBe(false);
  });
});
