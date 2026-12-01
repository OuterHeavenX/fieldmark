import { describe, expect, it } from 'vitest';
import { chapterLeads, onEquip, onSurvey, resolveBattle } from '../src/game/chapter';
import { buildSignals } from '../src/game/encounters';
import { claimKey, equip, newProfile, type Profile } from '../src/game/profile';
import { craft } from '../src/game/economy';
import { cellOf, timeWindow } from '../src/shared/core';
import { playBattle, spendPoints, start } from './sim';

/** Grind: disperse ordinary signals for Residue and craft jars until we have enough. */
let grinds = 0;
function ensureJars(p: Profile, now: number, need = 2) {
  let w = 0;
  while (p.jars + p.gilded < need && w < 40) {
    const sigs = buildSignals({ lat: 12.3456, lon: -38.7654, cell: cellOf(12.3456, -38.7654), now: now + w * 3600_000, tzOffsetMin: 0, habitatOf: () => 'neutral', profile: p });
    const s = sigs.find((x) => x.kind === 'base');
    if (!s) { w++; continue; }
    const r = playBattle(start(p, { key: s.key, speciesId: s.speciesId, difficulty: s.difficulty }), { disperse: true });
    resolveBattle(p, r.b, now, timeWindow(now + w * 3600_000));
    grinds++;
    while (craft(p, 'jar').ok) { /* craft all we can */ }
  }
}

function playLead(p: Profile, now: number, opts = {}) {
  ensureJars(p, now);
  const lead = chapterLeads(p)[0];
  let res;
  for (let attempt = 0; attempt < 6; attempt++) {
    ensureJars(p, now);
    const r = playBattle(start(p, { key: claimKey(lead.id), speciesId: lead.speciesId, difficulty: lead.difficulty, guided: lead.guided, lead: lead.id }), opts);
    res = resolveBattle(p, r.b, now, timeWindow(now));
    if (r.b.outcome === 'captured') return { turns: r.turns, res, attempts: attempt + 1 };
    now += 31_000;
  }
  throw new Error('could not finish lead ' + lead.id + ' ' + JSON.stringify(res));
}

describe('Chapter 1 — complete from fresh state with no terrain data (any location / Demo)', () => {
  it('plays the full chapter loop', () => {
    const p = newProfile('demo', 0);
    let now = Date.UTC(2026, 10, 30, 22, 0);
    let turns = 0;
    let battles = 0;
    // Step 0: tutorial signal beside the player
    expect(chapterLeads(p)[0].id).toBe('ch:moth');
    const first = playLead(p, now);
    turns += first.turns; battles++;
    expect(first.turns).toBeLessThanOrEqual(9);
    expect(p.guide['porchlight-moth'].state).toBe('cataloged');
    expect(p.chapter.step).toBe(1);
    expect(p.xp + p.level).toBeGreaterThan(1);
    // Step 1: equip
    expect(equip(p, 'porchlight-moth').ok).toBe(true);
    onEquip(p);
    expect(p.chapter.step).toBe(2);
    // Step 2: trail of clues — one by capturing a nearby base signal (using the companion), two by stationary survey
    const sigs = buildSignals({ lat: 12.3456, lon: -38.7654, cell: cellOf(12.3456, -38.7654), now, tzOffsetMin: 0, habitatOf: () => 'neutral', profile: p });
    const base = sigs.find((s) => s.kind === 'base')!;
    expect(base).toBeTruthy();
    for (let i = 0; i < 6; i++) {
      const r = playBattle(start(p, { key: base.key, speciesId: base.speciesId, difficulty: base.difficulty }));
      turns += r.turns; battles++;
      resolveBattle(p, r.b, now, timeWindow(now));
      if (r.b.outcome === 'captured') break;
      now += 31_000;
    }
    expect(p.chapter.clues).toBe(1);
    expect(onSurvey(p)).toBeTruthy();
    expect(onSurvey(p)).toBeTruthy();
    expect(p.chapter.step).toBe(3);
    spendPoints(p);
    // Step 3: Railknell — telegraphs & Brace
    expect(chapterLeads(p)[0].speciesId).toBe('railknell');
    while (p.chapter.step === 3) { const r = playLead(p, now); turns += r.turns; battles += r.attempts; now += 60_000; }
    expect(p.chapter.a2).toBeGreaterThanOrEqual(2);
    spendPoints(p);
    // Step 4: Focus discipline with companions
    if (p.companions.length < 2) equip(p, 'railknell');
    expect(chapterLeads(p)[0].speciesId).toBe('rainprint');
    while (p.chapter.step === 4) { const r = playLead(p, now, { needAttunes: 2, needCompanions: 2 }); turns += r.turns; battles += r.attempts; now += 60_000; }
    expect(p.chapter.a3).toBe(true);
    spendPoints(p);
    // Step 5: Field Survey — catalog 6 different species from ordinary signals (no terrain data)
    expect(p.chapter.step).toBe(5);
    let hours = 0;
    while (p.chapter.step === 5 && hours < 12) {
      const sigs2 = buildSignals({ lat: 12.3456, lon: -38.7654, cell: cellOf(12.3456, -38.7654), now, tzOffsetMin: 0, habitatOf: () => 'neutral', profile: p });
      const target = sigs2.find((s) => s.kind !== 'chapter' && !(p.guide[s.speciesId]?.state === 'cataloged'));
      if (!target) { now += 3600_000; hours++; continue; }
      ensureJars(p, now);
      const r = playBattle(start(p, { key: target.key, speciesId: target.speciesId, difficulty: target.difficulty }));
      turns += r.turns; battles++;
      resolveBattle(p, r.b, now, timeWindow(now));
      now += 60_000;
      spendPoints(p);
    }
    expect(p.chapter.step).toBe(6);
    // Step 6: the finale
    spendPoints(p);
    p.companions = ['crosswalk-choir', 'rainprint'].filter((c) => p.guide[c]?.captures).concat(p.companions).slice(0, 2);
    expect(chapterLeads(p)[0].speciesId).toBe('midnight-terminus');
    const fin = playLead(p, now); turns += fin.turns; battles += fin.attempts;
    expect(p.chapter.step).toBe(7);
    expect(p.chapter.completedAt).not.toBeNull();
    expect(chapterLeads(p)).toHaveLength(0);
    // pacing sanity: a handful of battles; leveling gave several skill decisions
    expect(p.level).toBeGreaterThanOrEqual(4);
    expect(battles).toBeLessThan(30);
    expect(turns).toBeLessThan(260);
    console.log(`chapter sim: battles=${battles} turns=${turns} level=${p.level} jarsLeft=${p.jars} gilded=${p.gilded} residue=${p.residue} sittings≈${Math.ceil(((battles + grinds) * 1.6) / 10)} grinds=${grinds}`);
  });
});
