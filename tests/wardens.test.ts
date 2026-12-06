import { describe, expect, it } from 'vitest';
import { SPECIES, SPECIES_BY_ID } from '../src/data/species';
import { TYPE_IDS, effectiveness } from '../src/data/types';
import { WARDENS, WARDEN_BY_ID, TYPE_WARDENS } from '../src/data/wardens';
import { actDuel, canAct, foeIntent, startDuel, suggestTeam, SIG_COST, type DuelState } from '../src/game/duel';
import { badgeCount, beginDuel, canChallenge, chapter2Info, giftLeads, giftSpecies, onGiftEncounter, resolveDuel, wardenState } from '../src/game/wardens';
import { chapterLeads } from '../src/game/chapter';
import { newProfile, type Profile } from '../src/game/profile';
import { emptySave, validateSave } from '../src/store/save';

const own = (p: Profile, id: string, n = 1) => { p.guide[id] = { state: 'cataloged', seen: n, captures: n, firstSeen: 0, copies: n }; };
const stats = (level: number) => ({ level, power: Math.floor(level / 3), resolve: Math.floor(level / 4), guide: {} as Record<string, { captures: number }> });
const wildPool = (maxTier: number) => SPECIES.filter((s) => !s.evolvedFrom && s.tier <= maxTier && s.tier !== 4).map((s) => s.id);

/** Sensible play: Guard telegraphed Signatures, spend Spirit, Cheer when low, swap in the best counter. */
function playSmart(d: DuelState): DuelState {
  for (let i = 0; i < 300 && !d.outcome; i++) {
    const y = d.you[d.ya];
    let a: any;
    if (d.mustSwap) {
      const f = d.foe[d.fa];
      const best = d.you.map((x, j) => ({ x, j })).filter((o) => !o.x.tired).sort((p, q) => effectiveness(q.x.type, f.type) - effectiveness(p.x.type, f.type))[0];
      a = { kind: 'swap', to: best.j };
    } else if (foeIntent(d) === 'sig') a = { kind: 'guard' };
    else if (d.spirit >= SIG_COST) a = { kind: 'sig' };
    else if (y.hp < y.maxHp * 0.35 && !d.cheerUsed) a = { kind: 'cheer' };
    else a = { kind: 'strike' };
    d = actDuel(d, a).d;
  }
  return d;
}
function playNaive(d: DuelState): DuelState {
  for (let i = 0; i < 300 && !d.outcome; i++) d = actDuel(d, d.mustSwap ? { kind: 'swap', to: d.you.findIndex((x) => !x.tired) } : { kind: 'strike' }).d;
  return d;
}

describe('Warden roster', () => {
  it('has one Warden per type plus the Grand Warden, with real teams', () => {
    expect(TYPE_WARDENS.map((w) => w.type).sort()).toEqual([...TYPE_IDS].sort());
    expect(WARDEN_BY_ID.grand.gate).toBe(11);
    for (const w of WARDENS) {
      expect(w.team.length).toBeGreaterThanOrEqual(2);
      for (const id of w.team) expect(SPECIES_BY_ID[id], `${w.id}: ${id}`).toBeTruthy();
      if (w.type) expect(SPECIES_BY_ID[w.team[0]].type).toBe(w.type);
    }
  });
  it('tiers open in order as badges are earned', () => {
    const sorted = [...WARDENS].sort((a, b) => a.tier - b.tier);
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i].gate).toBeGreaterThanOrEqual(sorted[i - 1].gate);
      expect(sorted[i].level).toBeGreaterThanOrEqual(sorted[i - 1].level);
    }
    // there are always enough Wardens below a gate to reach it
    for (const w of WARDENS) expect(WARDENS.filter((o) => o.type && o.gate < w.gate || (o.type && o.gate === 0)).length).toBeGreaterThanOrEqual(w.gate);
  });
});

describe('duel rules', () => {
  const d0 = () => startDuel('leaf', ['candlewick', 'kitewisp'], stats(2), 7);

  it('is deterministic for a seed', () => {
    expect(playSmart(d0())).toEqual(playSmart(d0()));
  });
  it('Signature needs Spirit; Strike and Guard build it', () => {
    const d = d0();
    expect(canAct(d, { kind: 'sig' }).ok).toBe(false);
    const a = actDuel(d, { kind: 'strike' }).d;
    expect(a.spirit).toBe(2);
    const b = actDuel(a, { kind: 'guard' }).d;
    expect(b.spirit).toBe(4);
    expect(canAct(b, { kind: 'sig' }).ok).toBe(true);
    expect(actDuel(b, { kind: 'sig' }).d.spirit).toBe(1);
  });
  it('type matchups change damage', () => {
    const fire = actDuel(startDuel('leaf', ['candlewick'], stats(2), 1), { kind: 'strike' });
    const water = actDuel(startDuel('leaf', ['fizzfin'], stats(2), 1), { kind: 'strike' });
    const hit = (r: typeof fire) => r.events.find((e) => e.type === 'you-hit')!;
    expect(hit(fire).mult).toBe(1.5);
    expect(hit(water).mult).toBe(0.75);
    expect(hit(fire).amount!).toBeGreaterThan(hit(water).amount! * 1.5);
  });
  it('guarding a charged Signature blocks most of it and knocks the Warden off balance', () => {
    let d = d0();
    // tier 1 pattern: strike, strike, charge, sig
    d = actDuel(d, { kind: 'strike' }).d; d = actDuel(d, { kind: 'strike' }).d;
    d = actDuel(d, { kind: 'strike' }).d;
    expect(d.charging).toBe(true);
    expect(foeIntent(d)).toBe('sig');
    const r = actDuel(d, { kind: 'guard' });
    expect(r.events.some((e) => e.type === 'block')).toBe(true);
    expect(r.d.staggered).toBe(true);
    const next = actDuel(r.d, { kind: 'strike' });
    expect(next.events.find((e) => e.type === 'you-hit')!.text).toMatch(/off balance/);
  });
  it('Cheer heals once; a tired Lingerling must be swapped for free', () => {
    let d = startDuel('tide', ['shelterback', 'candlewick'], stats(4), 3);
    d = actDuel(d, { kind: 'strike' }).d;
    expect(canAct(d, { kind: 'cheer' }).ok).toBe(true);
    d = actDuel(d, { kind: 'cheer' }).d;
    expect(canAct(d, { kind: 'cheer' }).ok).toBe(false);
    for (let i = 0; i < 20 && !d.mustSwap && !d.outcome; i++) d = actDuel(d, { kind: 'strike' }).d;
    expect(d.mustSwap).toBe(true);
    expect(canAct(d, { kind: 'strike' }).ok).toBe(false);
    const hpBefore = d.you[1].hp;
    d = actDuel(d, { kind: 'swap', to: 1 }).d;
    expect(d.ya).toBe(1);
    expect(d.you[1].hp).toBe(hpBefore); // free swap: the Warden does not act
  });
  it('the duel ends when one side is all tired out', () => {
    const won = playSmart(startDuel('leaf', ['candlewick', 'kilnfox', 'kitewisp'], stats(6), 2));
    expect(won.outcome).toBe('won');
    expect(won.foe.every((f) => f.tired)).toBe(true);
    const lost = playNaive(startDuel('grand', ['curbsprout'], stats(1), 2));
    expect(lost.outcome).toBe('lost');
  });
});

describe('balance', () => {
  it('every Warden is beatable at its recommended level with sensible play and a good team', () => {
    for (const w of WARDENS) {
      const s = stats(w.level);
      const team = suggestTeam(w.id, wildPool(3), s);
      let wins = 0;
      for (let seed = 0; seed < 20; seed++) if (playSmart(startDuel(w.id, team, s, seed)).outcome === 'won') wins++;
      expect(wins, `${w.name} with ${team.join(', ')}`).toBeGreaterThanOrEqual(16);
    }
  });
  it('mashing Strike with a weak team does not beat tier 3+ Wardens at their level', () => {
    for (const w of WARDENS.filter((x) => x.tier >= 3)) {
      const weak = ['pebblepup', 'fizzfin', 'curbsprout'].filter((id) => !w.type || effectiveness(SPECIES_BY_ID[id].type, w.type) <= 1);
      let wins = 0;
      for (let seed = 0; seed < 10; seed++) if (playNaive(startDuel(w.id, weak, stats(w.level), seed)).outcome === 'won') wins++;
      expect(wins, w.name).toBeLessThanOrEqual(2);
    }
  });
  it('suggests counters to the Warden’s types', () => {
    const team = suggestTeam('leaf', ['fizzfin', 'candlewick', 'kitewisp', 'pebblepup'], stats(2));
    expect(team.slice(0, 2).sort()).toEqual(['candlewick', 'kitewisp']);
  });
});

describe('Chapter 2 progression', () => {
  const ready = () => { const p = newProfile('demo', 0); own(p, 'candlewick'); own(p, 'kitewisp'); p.level = 9; return p; };
  const win = (p: Profile, id: Parameters<typeof beginDuel>[1], day = 100) => {
    expect(beginDuel(p, id, ['candlewick', 'kitewisp'], 1000).ok).toBe(true);
    p.duel!.outcome = 'won';
    return resolveDuel(p, p.duel!, 2000, day);
  };

  it('gates Wardens by badges and blocks duels during encounters', () => {
    const p = ready();
    expect(canChallenge(p, 'leaf').ok).toBe(true);
    expect(canChallenge(p, 'tide').ok).toBe(false);
    expect(canChallenge(p, 'grand').why).toMatch(/11 badges/);
    const empty = newProfile('demo', 0);
    expect(canChallenge(empty, 'leaf').ok).toBe(false);
  });
  it('a first win gives the badge, rewards and a gift signal; rematches pay once a day', () => {
    const p = ready();
    const coins = p.coins, jars = p.jars;
    const r = win(p, 'leaf');
    expect(r.first && r.badge).toBe('Sprout Badge');
    expect(p.coins).toBeGreaterThan(coins);
    expect(p.jars).toBeGreaterThan(jars);
    expect(badgeCount(p)).toBe(1);
    expect(r.gift).toBe(giftSpecies('leaf', p));
    expect(chapterLeads(p).some((l) => l.id.startsWith('w2:gift:leaf') && l.speciesId === r.gift)).toBe(true);
    const r2 = win(p, 'leaf');
    expect(r2.rematch && r2.coins).toBeGreaterThan(0);
    const r3 = win(p, 'leaf');
    expect(r3.practice).toBe(true);
    expect(r3.coins).toBe(0);
    expect(win(p, 'leaf', 101).rematch).toBe(true);
  });
  it('a lost duel costs nothing and adds a little Bond', () => {
    const p = ready();
    const coins = p.coins;
    beginDuel(p, 'leaf', ['candlewick'], 0);
    p.duel!.outcome = 'lost';
    const r = resolveDuel(p, p.duel!, 1, 1);
    expect(r.won).toBe(false);
    expect(p.coins).toBe(coins);
    expect(p.bond!['candlewick']).toBe(1);
    expect(p.duel).toBeNull();
  });
  it('gift signals respawn if they slip away and stop once caught', () => {
    const p = ready();
    win(p, 'leaf');
    const lead = giftLeads(p)[0];
    onGiftEncounter(p, lead.id, false, []);
    expect(giftLeads(p)[0].id).not.toBe(lead.id);
    onGiftEncounter(p, giftLeads(p)[0].id, true, []);
    expect(giftLeads(p)).toHaveLength(0);
  });
  it('eleven badges open the Grand Warden, whose defeat completes Chapter 2', () => {
    const p = ready();
    for (const w of TYPE_WARDENS) wardenState(p).badges[w.id] = 1;
    expect(chapter2Info(p).title).toBe('The Grand Warden');
    const r = win(p, 'grand');
    expect(r.chapterDone).toBe(true);
    expect(wardenState(p).completedAt).toBe(2000);
    expect(chapter2Info(p).title).toBe('Chapter 2 complete');
  });
  it('saves with a duel in progress and refuses broken duel data', () => {
    const p = ready();
    beginDuel(p, 'leaf', ['candlewick', 'kitewisp'], 0);
    const s = emptySave();
    s.profiles.demo = JSON.parse(JSON.stringify(p));
    expect(validateSave(JSON.parse(JSON.stringify(s))).ok).toBe(true);
    (s.profiles.demo as any).duel.you = [];
    expect(validateSave(s).ok).toBe(false);
  });
});
