import { describe, expect, it } from 'vitest';
import { act, captureOdds, createBattle, intentAt, useCompanion, type BattleState } from '../src/game/battle';
import { newProfile, snapshot, claimKey } from '../src/game/profile';
import { resolveBattle } from '../src/game/chapter';
import { playBattle } from './sim';

const P = () => newProfile('demo', 0);
const mk = (speciesId: string, extra: Partial<Parameters<typeof createBattle>[0]> = {}) =>
  createBattle({ key: claimKey('test:' + speciesId), speciesId, difficulty: 1, player: snapshot(P()), companions: [], nonce: 1, ...extra });

describe('battle engine', () => {
  it('capture odds are bounded 5%..95%', () => {
    let b = mk('midnight-terminus');
    expect(captureOdds(b).p).toBeGreaterThanOrEqual(0.05);
    b = { ...b, flux: 10, steady: 3, exposed: true, failedBinds: 9, guided: true };
    expect(captureOdds(b).p).toBeLessThanOrEqual(0.95);
  });
  it('opening encounter has a reliable short capture route (Probe → Attune → Bind)', () => {
    let worst = 0;
    for (let n = 1; n <= 40; n++) {
      const b0 = createBattle({ key: claimKey('ch:moth') + n, speciesId: 'porchlight-moth', difficulty: 1, guided: true, lead: 'ch:moth', player: snapshot(P()), companions: [], nonce: n });
      const { b, turns } = playBattle(b0);
      expect(b.outcome).toBe('captured');
      worst = Math.max(worst, turns);
    }
    expect(worst).toBeLessThanOrEqual(9); // ~10–15 s per turn ⇒ about two minutes
  });
  it('shows the telegraphed next action and the probe reveals behavior', () => {
    let b = mk('railknell');
    expect(intentAt(b).kind).toBe('charge');
    b = act(b, 'probe').state;
    expect(b.revealed).toBe(true);
    expect(intentAt(b).kind).toBe('release');
  });
  it('bracing a release leaves the Fieldmark Exposed and counts for the assignment', () => {
    let b = mk('railknell');
    b = act(b, 'probe').state; // it charges
    const hpBefore = b.hp;
    b = act(b, 'brace').state; // toll lands, braced
    expect(b.exposed).toBe(true);
    expect(b.stats.bracedReleases).toBe(1);
    expect(hpBefore - b.hp).toBeLessThan(14);
  });
  it('unbraced release hurts more than braced', () => {
    let a = mk('railknell'); a = act(a, 'probe').state; const h0 = a.hp; a = act(a, 'probe').state;
    let c = mk('railknell'); c = act(c, 'probe').state; const h1 = c.hp; c = act(c, 'brace').state;
    expect(h0 - a.hp).toBeGreaterThan(h1 - c.hp);
  });
  it('companion abilities work: Walk Signal interrupts a charge, Slick Shield converts a hit', () => {
    let b = mk('railknell', { companions: ['crosswalk-choir', 'rainprint'] });
    b = useCompanion(b, 'crosswalk-choir').state;
    const hp = b.hp;
    b = act(b, 'probe').state;
    expect(b.exposed).toBe(true);
    expect(b.hp).toBe(hp);
    expect(intentAt(b).kind).toBe('strike'); // skipped the release
    b = act(b, 'probe').state; // Spent: it skips its next action
    let h = mk('turnstile-hare', { companions: ['rainprint'] });
    const hp0 = h.hp;
    h = useCompanion(h, 'rainprint').state;
    h = act(h, 'probe').state;
    expect(h.shield).toBeGreaterThan(0);
    expect(h.hp).toBe(hp0);
  });
  it('one companion per turn, with cooldowns', () => {
    let b = mk('curbsprout', { companions: ['rootscript', 'hedgewhistle'] });
    b = useCompanion(b, 'rootscript').state;
    const again = useCompanion(b, 'hedgewhistle');
    expect(again.state).toBe(b);
    b = act(b, 'probe').state;
    expect(useCompanion(b, 'rootscript').state).toBe(b); // cooling down
  });
  it('a failed bind costs a Steady stack and raises Flux, but adds familiarity', () => {
    let b: BattleState = { ...mk('windowwake'), flux: 80, steady: 1 };
    // force a failure by making odds minimal
    b = act(b, 'bind').state;
    if (b.outcome !== 'captured') {
      expect(b.failedBinds).toBe(1);
      expect(b.steady).toBe(0);
      expect(captureOdds(b).factors.find((f) => f.label === 'Familiarity')).toBeTruthy();
    }
  });
  it('acting on a finished battle is a no-op (double-tap safety)', () => {
    let b = mk('porchlight-moth', { guided: true });
    ({ b } = playBattle(b));
    expect(b.outcome).toBe('captured');
    expect(act(b, 'probe').state).toBe(b);
  });
  it('rewards resolve once per encounter (reload / double-resolve safety)', () => {
    const p = newProfile('demo', 0);
    let b = createBattle({ key: claimKey('b:1_1:0:5'), speciesId: 'curbsprout', difficulty: 1, player: snapshot(p), companions: [], nonce: 1 });
    ({ b } = playBattle(b));
    const r1 = resolveBattle(p, b, 1000, 5);
    const xp1 = p.xp + p.level * 1000;
    const r2 = resolveBattle(p, b, 2000, 5);
    expect(r1.xp).toBeGreaterThan(0);
    expect(r2.alreadyClaimed).toBe(true);
    expect(r2.xp).toBe(0);
    expect(p.xp + p.level * 1000).toBe(xp1);
    expect(p.guide['curbsprout'].captures).toBe(1);
  });
  it('defeat leaves the encounter unclaimed and starts a short recovery', () => {
    const p = newProfile('demo', 0);
    let b = createBattle({ key: claimKey('x'), speciesId: 'midnight-terminus', difficulty: 3, player: snapshot(p), companions: [], nonce: 1 });
    while (!b.outcome) b = act(b, 'probe').state;
    expect(b.outcome).toBe('defeated');
    resolveBattle(p, b, 0, 1);
    expect(claimKey('x') in p.claims).toBe(false);
    expect(p.recoverUntil).toBe(30_000);
  });
});
