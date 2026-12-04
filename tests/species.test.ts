import { describe, expect, it } from 'vitest';
import { SPECIES, HABITAT_POOL, ULTRA_BY_HABITAT, LEGENDARY_BY_HABITAT } from '../src/data/species';
import { ART_IDS } from '../src/art/creatures';
import { createBattle, useCompanion, act } from '../src/game/battle';
import { newProfile, snapshot, claimKey } from '../src/game/profile';
import { isGleaming, GLEAM_CHANCE } from '../src/game/encounters';
import { BASE_POOL } from '../src/shared/basePool';
import { playBattle } from './sim';

describe('Lingerling roster', () => {
  it('has 80 species with unique ids, art and distinct companion abilities', () => {
    expect(SPECIES).toHaveLength(80);
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(80);
    for (const s of SPECIES) expect(ART_IDS, s.id).toContain(s.id);
    expect(new Set(SPECIES.map((s) => s.companion.id)).size).toBe(80);
    expect(SPECIES.filter((s) => s.tier === 1).length).toBeGreaterThanOrEqual(14);
    expect(SPECIES.filter((s) => s.tier === 3 && !s.evolvedFrom).length).toBeGreaterThanOrEqual(7);
    expect(SPECIES.filter((s) => s.tier === 5).length).toBe(6);
    expect(SPECIES.filter((s) => s.tier === 6).length).toBe(4);
    expect(SPECIES.filter((s) => s.evolvedFrom).length).toBe(8);
    for (const s of SPECIES) if (s.evolution) expect(SPECIES.find((x) => x.id === s.evolution!.to)?.evolvedFrom, s.id).toBe(s.id);
  });
  it('covers four habitats with at least five species each', () => {
    for (const h of ['urban', 'water', 'green', 'transit'] as const) expect(SPECIES.filter((s) => s.habitat === h).length).toBeGreaterThanOrEqual(5);
  });
  it('every species appears in some pool (base, terrain or chapter)', () => {
    const pooled = new Set([...BASE_POOL.map((b) => b.id), ...Object.values(HABITAT_POOL).flat().map((x) => x.id), 'midnight-terminus', ...Object.values(ULTRA_BY_HABITAT).flat(), ...Object.values(LEGENDARY_BY_HABITAT).map((l) => l.id), ...SPECIES.filter((s) => s.evolvedFrom).map((s) => s.id)]);
    for (const s of SPECIES) expect(pooled.has(s.id), s.id).toBe(true);
  });
  it('the widget base pool is unchanged (existing widgets stay in parity)', () => {
    expect(BASE_POOL.map((b) => b.id)).toEqual(['porchlight-moth', 'crosswalk-choir', 'curbsprout', 'turnstile-hare', 'static-lark', 'hedgewhistle', 'windowwake']);
  });
  it('every companion ability has an effect in battle', () => {
    for (const s of SPECIES) {
      const p = newProfile('demo', 0);
      // a charging foe so interrupts are valid
      const b = createBattle({ key: claimKey('t'), speciesId: 'railknell', difficulty: 1, player: snapshot(p), companions: [s.id], nonce: 1 });
      const before = { ...b, hp: b.hp - 10, focus: 1, flux: b.flux };
      const r = useCompanion(before, s.id);
      expect(r.state, s.id).not.toBe(before);
      const changed = JSON.stringify({ ...r.state, cooldowns: {}, companionUsedTurn: 0, stats: {}, log: [] }) !== JSON.stringify({ ...before, cooldowns: {}, companionUsedTurn: 0, stats: {}, log: [] });
      expect(changed, s.id).toBe(true);
    }
  });
  it('every species can be captured by the scripted player', () => {
    for (const s of SPECIES) {
      let p = newProfile('demo', 0);
      p.level = s.tier >= 4 ? (s.tier === 6 ? 10 : 7) : 3; p.attrs = s.tier >= 4 ? { power: 5, perception: 4, resolve: 5 } : { power: 3, perception: 2, resolve: 3 };
      let caught = false;
      for (let n = 0; n < 16 && !caught; n++) {
        const { b } = playBattle(createBattle({ key: claimKey('c:' + s.id + n), speciesId: s.id, difficulty: 1, player: snapshot(p), companions: [], nonce: n + 1 }));
        caught = b.outcome === 'captured';
      }
      expect(caught, s.id).toBe(true);
    }
  });
});

describe('Gleaming variants', () => {
  it('are deterministic and roughly 1 in 16', () => {
    let n = 0;
    for (let i = 0; i < 8000; i++) { if (isGleaming('b:1_' + i + ':0:500000')) n++; }
    expect(isGleaming('b:1_7:0:500000')).toBe(isGleaming('b:1_7:0:500000'));
    expect(n / 8000).toBeGreaterThan(GLEAM_CHANCE * 0.7);
    expect(n / 8000).toBeLessThan(GLEAM_CHANCE * 1.3);
    expect(isGleaming('ch:moth')).toBe(false);
  });
  it('a Gleaming capture is recorded once with a bonus', async () => {
    const { resolveBattle } = await import('../src/game/chapter');
    const p = newProfile('demo', 0);
    let b = createBattle({ key: claimKey('g1'), speciesId: 'plugpup', difficulty: 1, variant: true, player: snapshot(p), companions: [], nonce: 1 });
    ({ b } = playBattle(b));
    const r = resolveBattle(p, b, 1, 1);
    expect(r.gleaming).toBe(true);
    expect(p.guide['plugpup'].variants).toBe(1);
    resolveBattle(p, b, 2, 1);
    expect(p.guide['plugpup'].variants).toBe(1);
    void act;
  });
});
