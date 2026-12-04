import { describe, expect, it } from 'vitest';
import { SPECIES, SPECIES_BY_ID } from '../src/data/species';
import { STRONG, TYPES, TYPE_IDS, counters, effectiveness } from '../src/data/types';
import { act, createBattle, typeMult } from '../src/game/battle';
import { teamBonus } from '../src/game/companions';
import { resolveBattle } from '../src/game/chapter';
import { equip, newProfile, snapshot, claimKey, type Profile } from '../src/game/profile';
import { ensureRequests } from '../src/game/requests';
import {
  answerQuiz, bondLevel, bondOf, checkup, checkupsLeft, claimExpedition, canSend, clinicHeal, DESTS, expeditionReward,
  giveTreat, quizForDay, quizState, sendExpedition, CHECKUPS_PER_DAY,
} from '../src/game/station';
import { validateSave, emptySave } from '../src/store/save';

const own = (p: Profile, id: string, n = 1) => { p.guide[id] = { state: 'cataloged', seen: n, captures: n, firstSeen: 0, copies: n }; };

describe('Elemental types', () => {
  it('every Lingerling has one of the 11 types and every type has Lingerlings', () => {
    expect(TYPE_IDS).toHaveLength(11);
    for (const s of SPECIES) expect(TYPES[s.type], s.id).toBeTruthy();
    for (const t of TYPE_IDS) expect(SPECIES.filter((s) => s.type === t).length, t).toBeGreaterThanOrEqual(3);
  });
  it('matchups: strong ×1.5, the reverse ×0.75, everything else ×1', () => {
    expect(effectiveness('tide', 'ember')).toBe(1.5);
    expect(effectiveness('ember', 'tide')).toBe(0.75);
    expect(effectiveness('leaf', 'spark')).toBe(1);
    expect(effectiveness(null, 'ember')).toBe(1);
    for (const t of TYPE_IDS) expect(counters(t).length, t).toBeGreaterThanOrEqual(1);
    for (const [a, ds] of Object.entries(STRONG)) for (const d of ds) expect(TYPE_IDS).toContain(d as never), expect(a).not.toBe(d);
  });
  it('your lead companion’s type changes damage both ways', () => {
    const p = newProfile('demo', 0);
    own(p, 'fizzfin'); own(p, 'candlewick');
    const mk = (lead: string) => createBattle({ key: claimKey('t'), speciesId: 'kilnfox', difficulty: 1, player: snapshot(p), companions: [lead], nonce: 1 });
    const strong = mk('fizzfin'), weak = mk('candlewick');
    expect(typeMult(strong)).toEqual({ atk: 1.5, def: 0.75 });
    expect(typeMult(weak)).toEqual({ atk: 1, def: 1 });
    const a = act(strong, 'probe'), b = act(weak, 'probe');
    expect(strong.flux - a.state.flux).toBeGreaterThan(weak.flux - b.state.flux);
    expect(a.events.some((e) => /Super effective/.test(e.text))).toBe(true);
  });
});

describe('Professor Wren — lessons', () => {
  it('three deterministic questions a day with a valid answer and an explanation', () => {
    const p = newProfile('demo', 0);
    for (let d = 20000; d < 20060; d++) {
      const qs = quizForDay(d, p);
      expect(qs).toHaveLength(3);
      expect(quizForDay(d, p)).toEqual(qs);
      for (const q of qs) {
        expect(q.options.length).toBe(3);
        expect(new Set(q.options).size, q.prompt).toBe(3);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.explain.length).toBeGreaterThan(20);
      }
    }
  });
  it('correct answers pay XP and coins once; a perfect day pays a Gilded Jar', () => {
    const p = newProfile('demo', 0);
    const day = 20100;
    ensureRequests(p, day);
    const qs = quizForDay(day, p);
    const c0 = p.coins, g0 = p.gilded;
    const msgs: string[] = [];
    const r = answerQuiz(p, day, 0, qs[0].answer, msgs);
    expect(r.correct).toBe(true);
    expect(p.coins).toBe(c0 + 15);
    expect(answerQuiz(p, day, 0, qs[0].answer, msgs).ok).toBe(false);
    answerQuiz(p, day, 1, qs[1].answer, msgs);
    answerQuiz(p, day, 2, qs[2].answer, msgs);
    expect(p.gilded).toBe(g0 + 1);
    expect(quizState(p, day + 1).answers).toEqual([null, null, null]);
  });
  it('a wrong answer still gives a little XP', () => {
    const p = newProfile('demo', 0);
    const q = quizForDay(20200, p)[0];
    const r = answerQuiz(p, 20200, 0, (q.answer + 1) % 3, []);
    expect(r.correct).toBe(false);
    expect(p.xp).toBe(5);
  });
});

describe('Dr. Mossby — clinic and Bond', () => {
  it('three free checkups a day, once per Lingerling, raising Bond', () => {
    const p = newProfile('demo', 0);
    for (const id of ['curbsprout', 'rainprint', 'fizzfin', 'duskcat']) own(p, id);
    const day = 20300;
    expect(checkup(p, 'curbsprout', day).ok).toBe(true);
    expect(checkup(p, 'curbsprout', day).ok).toBe(false);
    expect(bondOf(p, 'curbsprout')).toBe(8);
    checkup(p, 'rainprint', day); checkup(p, 'fizzfin', day);
    expect(checkupsLeft(p, day)).toBe(0);
    expect(checkup(p, 'duskcat', day).why).toMatch(/No checkups/);
    expect(checkupsLeft(p, day + 1)).toBe(CHECKUPS_PER_DAY);
    expect(checkup(p, 'windowwake', day + 1).ok).toBe(false); // not captured
  });
  it('treats cost coins or Residue and Bond levels boost companions', () => {
    const p = newProfile('demo', 0);
    own(p, 'curbsprout');
    p.coins = 1000; p.residue = 30;
    const base = teamBonus(['curbsprout'], p.guide, p.bond).resolve;
    while (bondOf(p, 'curbsprout') < 50) expect(giveTreat(p, 'curbsprout', 'berry').ok).toBe(true);
    expect(bondLevel(bondOf(p, 'curbsprout')).name).toBe('Close');
    expect(teamBonus(['curbsprout'], p.guide, p.bond).resolve).toBe(base + 1);
    while (bondOf(p, 'curbsprout') < 100) giveTreat(p, 'curbsprout', 'crystal');
    expect(teamBonus(['curbsprout'], p.guide, p.bond).resolve).toBe(base + 2);
    expect(giveTreat(p, 'curbsprout', 'berry').ok).toBe(false);
    p.coins = 0;
    own(p, 'rainprint');
    expect(giveTreat(p, 'rainprint', 'berry').why).toMatch(/coins/);
  });
  it('companions gain Bond from encounters; the clinic heals you', () => {
    const p = newProfile('demo', 0);
    own(p, 'curbsprout');
    equip(p, 'curbsprout');
    const b = createBattle({ key: claimKey('x'), speciesId: 'parcelpine', difficulty: 1, player: snapshot(p), companions: p.companions, nonce: 1 });
    resolveBattle(p, { ...b, outcome: 'dispersed' }, 0, 1);
    expect(bondOf(p, 'curbsprout')).toBe(2);
    p.hp = 1; p.recoverUntil = Date.now() + 30000;
    expect(clinicHeal(p, 1000).ok).toBe(true);
    expect(p.hp).toBeGreaterThan(30);
    expect(p.recoverUntil).toBe(0);
  });
});

describe('Ranger Juno — expeditions', () => {
  it('sends an unequipped Lingerling, blocks equipping it, and pays out when it returns', () => {
    const p = newProfile('demo', 0);
    own(p, 'kitewisp'); own(p, 'curbsprout');
    equip(p, 'curbsprout');
    expect(canSend(p, 'curbsprout', 'meadow').ok).toBe(false);
    expect(canSend(p, 'kitewisp', 'harbor').why).toMatch(/level/);
    const t0 = 1_000_000;
    expect(sendExpedition(p, 'kitewisp', 'meadow', t0).ok).toBe(true);
    expect(equip(p, 'kitewisp').ok).toBe(false);
    expect(claimExpedition(p, 0, t0 + 60_000, []).ok).toBe(false);
    const est = expeditionReward(p.station!.expeditions[0]);
    expect(est.match).toBe(true); // Gale fits the meadow
    const c0 = p.coins, r0 = p.residue;
    const r = claimExpedition(p, 0, t0 + DESTS.meadow.minutes * 60_000, []);
    expect(r.ok).toBe(true);
    expect(p.coins).toBe(c0 + est.coins);
    expect(p.residue).toBe(r0 + est.residue);
    expect(p.station!.expeditions).toHaveLength(0);
    expect(bondOf(p, 'kitewisp')).toBe(5);
    if (est.find) expect(p.guide[est.find].captures).toBeGreaterThan(0);
  });
  it('type match pays more and finds only bring back common types from that place', () => {
    let finds = 0;
    for (let seed = 1; seed < 400; seed++) {
      const m = expeditionReward({ dest: 'quarry', id: 'cobblecub', start: 0, end: 0, seed });
      const n = expeditionReward({ dest: 'quarry', id: 'fizzfin', start: 0, end: 0, seed });
      expect(m.coins).toBeGreaterThan(n.coins);
      if (m.find) { finds++; expect(DESTS.quarry.types).toContain(SPECIES_BY_ID[m.find].type); expect(SPECIES_BY_ID[m.find].tier).toBeLessThanOrEqual(2); }
    }
    expect(finds).toBeGreaterThan(40);
  });
  it('slots are limited and saves with station data validate', () => {
    const p = newProfile('demo', 0);
    for (const id of ['kitewisp', 'cloverlamb', 'lumishroom']) own(p, id);
    sendExpedition(p, 'kitewisp', 'meadow', 0);
    sendExpedition(p, 'cloverlamb', 'meadow', 0);
    expect(canSend(p, 'lumishroom', 'meadow').why).toMatch(/slots/);
    const s = emptySave();
    s.profiles.demo = p;
    expect(validateSave(JSON.parse(JSON.stringify(s))).ok).toBe(true);
    const bad = JSON.parse(JSON.stringify(s));
    bad.profiles.demo.station.expeditions[0].dest = 'moon';
    expect(validateSave(bad).ok).toBe(false);
  });
  it('old saves without station data migrate cleanly', () => {
    const p: any = newProfile('demo', 0);
    delete p.bond; delete p.station;
    const s: any = emptySave();
    s.profiles.demo = p;
    const v = validateSave(s);
    expect(v.ok).toBe(true);
    if (v.ok) expect(v.save.profiles.demo!.station).toEqual({ expeditions: [] });
  });
});
