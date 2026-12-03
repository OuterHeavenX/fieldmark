import { describe, expect, it } from 'vitest';
import { teamBonus, companionBoost } from '../src/game/companions';
import { newProfile, snapshot, maxHp, maxFocus } from '../src/game/profile';
import { createBattle } from '../src/game/battle';

const g = (captures = 1) => ({ state: 'cataloged' as const, seen: captures, captures, firstSeen: 0 });

describe('companion team boosts', () => {
  it('habitat decides the stat, rarity the size', () => {
    expect(companionBoost('porchlight-moth', {})).toMatchObject({ stat: 'power', amount: 1 });     // urban common
    expect(companionBoost('railknell', {})).toMatchObject({ stat: 'perception', amount: 1 });      // transit uncommon
    expect(companionBoost('fogloom', {})).toMatchObject({ stat: 'focus', amount: 2 });             // water rare
    expect(companionBoost('hollowheart', {})).toMatchObject({ stat: 'resolve', amount: 3 });       // green ultra rare
    expect(companionBoost('gatekeeper-hare', {})).toMatchObject({ stat: 'perception', amount: 2 }); // evolved
    expect(companionBoost('curbsprout', { curbsprout: g(5) })).toMatchObject({ amount: 2 });       // mastered +1
  });
  it('two of the same habitat earn a pair bonus', () => {
    const t = teamBonus(['porchlight-moth', 'crosswalk-choir'], {});
    expect(t.power).toBe(3);
    expect(t.pair).toBe('power');
    expect(teamBonus(['porchlight-moth', 'rainprint'], {}).pair).toBeNull();
  });
  it('boosts flow into battle stats, max HP and max Focus', () => {
    const p = newProfile('demo', 0);
    p.guide['curbsprout'] = g(); p.guide['rainprint'] = g();
    const hp0 = maxHp(p), f0 = maxFocus(p);
    p.companions = ['curbsprout', 'rainprint'];
    expect(maxHp(p)).toBe(hp0 + 6);       // green +1 Resolve
    expect(maxFocus(p)).toBe(f0 + 1);     // water uncommon → +1 max Focus
    const b = createBattle({ key: 'k', speciesId: 'curbsprout', difficulty: 1, player: snapshot(p), companions: p.companions, nonce: 1 });
    expect(b.maxHp).toBe(maxHp(p));
    expect(b.maxFocus).toBe(maxFocus(p));
  });
});
