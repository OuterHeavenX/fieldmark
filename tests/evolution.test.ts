import { describe, expect, it } from 'vitest';
import { copiesOf, evolutionChecks, evolutionHelp, evolve, minutesUntilPhase } from '../src/game/evolution';
import { newProfile, snapshot, claimKey } from '../src/game/profile';
import { createBattle } from '../src/game/battle';
import { resolveBattle } from '../src/game/chapter';
import { ensureRequests, requestHelp, requestsForDay, trackSurvey } from '../src/game/requests';
import { legendaryConditionMet, moonPhase, terrainLeads } from '../src/game/encounters';
import { playBattle } from './sim';

const DAY = Date.UTC(2026, 11, 2, 12, 0); // Wednesday noon UTC
const hourWin = (ms: number) => Math.floor(ms / 3600_000);

let keySeq = 0;
function captureN(p: ReturnType<typeof newProfile>, id: string, n: number) {
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < 6; a++) {
      let b = createBattle({ key: claimKey(id + ':' + (keySeq++)), speciesId: id, difficulty: 1, player: snapshot(p), companions: [], nonce: i * 10 + a + 1, jars: 99 });
      ({ b } = playBattle(b));
      resolveBattle(p, b, DAY, 1);
      if (b.outcome === 'captured') break;
    }
  }
}

describe('evolution', () => {
  it('needs copies, level, residue, coins (and time of day for some lines)', () => {
    const p = newProfile('demo', DAY);
    captureN(p, 'turnstile-hare', 2);
    let c = evolutionChecks(p, 'turnstile-hare', DAY, 0);
    expect(c.ok).toBe(false);
    captureN(p, 'turnstile-hare', 2);
    expect(copiesOf(p, 'turnstile-hare')).toBe(4);
    p.level = Math.max(p.level, 5); p.residue = 10; p.coins = 150;
    c = evolutionChecks(p, 'turnstile-hare', DAY, 0);
    expect(c.checks.filter((x) => !x.met)).toEqual([]);
    const r = evolve(p, 'turnstile-hare', DAY, 0);
    expect(r).toEqual({ ok: true, to: 'gatekeeper-hare' });
    expect(copiesOf(p, 'turnstile-hare')).toBe(1);
    expect(p.guide['gatekeeper-hare']).toMatchObject({ state: 'cataloged', captures: 1 });
    expect(p).toMatchObject({ residue: 0, coins: 0 });
    expect(evolve(p, 'turnstile-hare', DAY, 0).ok).toBe(false); // used up
  });
  it('time-of-day lines refuse at the wrong hour', () => {
    const p = newProfile('demo', DAY);
    p.guide['porchlight-moth'] = { state: 'cataloged', seen: 4, captures: 4, firstSeen: 0, copies: 4 };
    p.level = 6; p.residue = 50; p.coins = 500;
    expect(evolve(p, 'porchlight-moth', DAY, 0).ok).toBe(false); // noon
    const r = evolve(p, 'porchlight-moth', Date.UTC(2026, 11, 2, 22, 0), 0); // 10pm
    expect(r.ok).toBe(true);
  });
  it('an equipped companion evolves in place; not allowed mid-encounter', () => {
    const p = newProfile('demo', DAY);
    p.guide['plugpup'] = { state: 'cataloged', seen: 4, captures: 5, firstSeen: 0 };
    p.companions = ['plugpup']; p.level = 6; p.residue = 12; p.coins = 180;
    p.battle = createBattle({ key: 'x', speciesId: 'curbsprout', difficulty: 1, player: snapshot(p), companions: [], nonce: 1 });
    expect(evolve(p, 'plugpup', DAY, 0).ok).toBe(false);
    p.battle = null;
    expect(evolve(p, 'plugpup', DAY, 0).ok).toBe(true);
    expect(p.companions).toEqual(['hydrant-hound']);
  });
  it('evolved forms never appear in the wild', () => {
    const evolved = new Set(['lampwright-moth', 'boulevard-choir', 'pavement-lion', 'gatekeeper-hare', 'hydrant-hound', 'stonestride', 'platform-monitor', 'mossdrake']);
    for (let i = 0; i < 3000; i++) for (const h of ['urban', 'water', 'green', 'transit'] as const)
      for (const l of terrainLeads({ la: i, lo: 7 }, 499990 + (i % 24), 0, h)) expect(evolved.has(l.speciesId)).toBe(false);
  });
});

describe('Legendaries', () => {
  it('moon phase is computed correctly for known dates', () => {
    const nm = moonPhase(Date.UTC(2024, 3, 8, 18, 21)); // new moon / eclipse Apr 8 2024
    expect(nm < 0.03 || nm > 0.97).toBe(true);
    const full = moonPhase(Date.UTC(2024, 3, 23, 23, 49)); // full moon Apr 23 2024
    expect(full).toBeGreaterThan(0.47); expect(full).toBeLessThan(0.53);
  });
  it('conditions: weekend nights, weekend dawn, full and new moon', () => {
    const fri23 = hourWin(Date.UTC(2026, 11, 4, 23, 0)); // Friday 23:00 UTC
    const wed23 = hourWin(Date.UTC(2026, 11, 2, 23, 0));
    expect(legendaryConditionMet('weekend-night', fri23, 0)).toBe(true);
    expect(legendaryConditionMet('weekend-night', wed23, 0)).toBe(false);
    expect(legendaryConditionMet('weekend-dawn', hourWin(Date.UTC(2026, 11, 6, 6, 0)), 0)).toBe(true); // Sunday
    expect(legendaryConditionMet('full-moon', hourWin(Date.UTC(2024, 3, 23, 23, 0)), 0)).toBe(true);
    expect(legendaryConditionMet('new-moon', hourWin(Date.UTC(2024, 3, 23, 23, 0)), 0)).toBe(false);
  });
  it('appear only when their condition holds, and very rarely', () => {
    const fri23 = hourWin(Date.UTC(2026, 11, 4, 23, 0));
    const wed23 = hourWin(Date.UTC(2026, 11, 2, 23, 0));
    let on = 0, off = 0, n = 0;
    for (let i = 0; i < 30000; i++) {
      const c = { la: 100 + (i % 200), lo: 400 + Math.floor(i / 200) };
      on += terrainLeads(c, fri23, 0, 'urban').filter((l) => l.speciesId === 'neonarch').length;
      off += terrainLeads(c, wed23, 0, 'urban').filter((l) => l.speciesId === 'neonarch').length;
      n++;
    }
    expect(off).toBe(0);
    expect(on / n).toBeGreaterThan(0.002);
    expect(on / n).toBeLessThan(0.012);
  });
});

describe('Daily Requests', () => {
  it('three distinct deterministic requests per day', () => {
    const a = requestsForDay(20000), b = requestsForDay(20000), c = requestsForDay(20001);
    expect(a).toEqual(b);
    expect(a).toHaveLength(3);
    expect(new Set(a.map((r) => r.kind)).size).toBe(3);
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(c));
  });
  it('progress from battles and surveys pays once, plus a bonus for all three', () => {
    const p = newProfile('demo', DAY);
    let day = 0;
    for (let d = 20000; d < 20400; d++) { const k = requestsForDay(d).map((r) => r.kind); if (k.includes('survey') && k.includes('capture') && k.includes('disperse')) { day = d; break; } }
    expect(day).toBeGreaterThan(0);
    ensureRequests(p, day);
    const coins0 = p.coins;
    const msgs: string[] = [];
    trackSurvey(p, msgs); trackSurvey(p, msgs);
    const st = p.requests!;
    const capN = st.list.find((r) => r.kind === 'capture')!.target;
    const disN = st.list.find((r) => r.kind === 'disperse')!.target;
    captureN(p, 'curbsprout', capN);
    for (let i = 0; i < disN; i++) {
      let b = createBattle({ key: claimKey('disp' + i), speciesId: 'postling', difficulty: 1, player: snapshot(p), companions: [], nonce: 50 + i, jars: 99 });
      ({ b } = playBattle(b, { disperse: true }));
      resolveBattle(p, b, DAY, 1);
    }
    expect(p.requests!.done).toEqual([true, true, true]);
    expect(p.requests!.bonus).toBe(true);
    const rewards = st.list.reduce((a, r) => a + r.coins, 0) + 60;
    expect(p.coins - coins0).toBeGreaterThanOrEqual(rewards);
    expect(ensureRequests(p, day)).toBe(false);
    expect(ensureRequests(p, day + 1)).toBe(true);
  });
});

describe('Daily Request help', () => {
  it('every request kind explains what it means, how to do it, and a tip', () => {
    const kinds = new Set<string>();
    for (let d = 20000; d < 20300; d++) for (const r of requestsForDay(d)) {
      kinds.add(r.kind);
      const h = requestHelp(r);
      expect(h.what.length, r.kind).toBeGreaterThan(30);
      expect(h.how.length, r.kind).toBeGreaterThanOrEqual(3);
      expect(h.tip.length, r.kind).toBeGreaterThan(20);
      expect(h.go.length, r.kind).toBeGreaterThan(3);
      if (r.kind === 'capture-habitat') expect(h.what.toLowerCase()).toContain(r.habitat!);
    }
    expect(kinds.size).toBe(10);
  });
});

describe('Evolution requirement help', () => {
  it('every requirement has an explanation card with status and steps', () => {
    const p = newProfile('demo', DAY);
    p.guide['porchlight-moth'] = { state: 'cataloged', seen: 2, captures: 2, firstSeen: 0, copies: 2 };
    const { checks } = evolutionChecks(p, 'porchlight-moth', DAY, 0);
    expect(checks.map((c) => c.key)).toEqual(['copies', 'level', 'residue', 'coins', 'phase', 'battle']);
    for (const c of checks) {
      const h = evolutionHelp(p, 'porchlight-moth', c.key, DAY, 0);
      expect(h.what.length, c.key).toBeGreaterThan(30);
      expect(h.how.length, c.key).toBeGreaterThanOrEqual(3);
      expect(h.status.length, c.key).toBeGreaterThan(5);
    }
    expect(evolutionHelp(p, 'porchlight-moth', 'copies', DAY, 0).status).toBe('You have 2 — need 4.');
    expect(evolutionHelp(p, 'porchlight-moth', 'copies', DAY, 0).go).toBe('find-species');
    expect(evolutionHelp(p, 'porchlight-moth', 'residue', DAY, 0).go).toBe('disperse');
  });
  it('time-of-day requirement counts down to the next window', () => {
    // DAY is 12:00 UTC; with tz 0, dusk starts at 17:00 → 300 minutes
    expect(minutesUntilPhase(['dusk', 'night'], DAY, 0)).toBe(300);
    expect(minutesUntilPhase(['day'], DAY, 0)).toBe(0);
    expect(minutesUntilPhase(['dawn'], DAY, 0)).toBe(17 * 60);
    const p = newProfile('demo', DAY);
    p.guide['porchlight-moth'] = { state: 'cataloged', seen: 1, captures: 1, firstSeen: 0 };
    expect(evolutionHelp(p, 'porchlight-moth', 'phase', DAY, 0).status).toBe('Opens in 5h 0m (your local time).');
  });
});

describe('habitat requests accept the matching type', () => {
  it('a Tide fish living in an urban fountain counts as a Water Lingerling', async () => {
    const { matchesHabitat } = await import('../src/game/requests');
    const { SPECIES_BY_ID } = await import('../src/data/species');
    expect(matchesHabitat(SPECIES_BY_ID['fizzfin'], 'water')).toBe(true);
    expect(matchesHabitat(SPECIES_BY_ID['coinkoi'], 'water')).toBe(true);
    expect(matchesHabitat(SPECIES_BY_ID['lampcrane'], 'water')).toBe(true); // lives by water
    expect(matchesHabitat(SPECIES_BY_ID['candlewick'], 'water')).toBe(false);
    expect(matchesHabitat(SPECIES_BY_ID['curbsprout'], 'green')).toBe(true);
    expect(matchesHabitat(SPECIES_BY_ID['fizzfin'], 'urban')).toBe(true);
  });
});
