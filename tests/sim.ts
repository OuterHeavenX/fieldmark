import { act, captureOdds, companionReady, createBattle, inBand, intentAt, useCompanion, canUse, type BattleState } from '../src/game/battle';
import { type Profile, snapshot, unlock, spendAttr } from '../src/game/profile';

/** A reasonable scripted player used by tests to play encounters end-to-end. */
export function playBattle(b: BattleState, opts: { needAttunes?: number; needCompanions?: number; disperse?: boolean } = {}): { b: BattleState; turns: number } {
  let turns = 0;
  while (!b.outcome && turns < 60) {
    const it = intentAt(b);
    // Companion quick action
    for (const c of b.companions) {
      if (!companionReady(b, c).ok) continue;
      const want =
        (c === 'crosswalk-choir' && (it.kind === 'charge')) ||
        (c === 'rainprint' && (it.kind === 'strike' || it.kind === 'release')) ||
        (c === 'rootscript' && b.focus <= 3) ||
        (c === 'porchlight-moth' && inBand(b) && b.steady >= 1) ||
        (c === 'railknell' && !inBand(b)) ||
        (c === 'turnstile-hare' && !inBand(b)) ||
        !['crosswalk-choir', 'rainprint', 'rootscript', 'porchlight-moth', 'railknell', 'turnstile-hare'].includes(c);
      if (want) { b = useCompanion(b, c).state; break; }
    }
    const needA = (opts.needAttunes ?? 0) > b.stats.attunes;
    const needC = (opts.needCompanions ?? 0) > b.stats.companionUses;
    let id: any;
    if (it.kind === 'release') id = canUse(b, 'hold-fast').ok ? 'hold-fast' : 'brace';
    else if (!inBand(b)) id = canUse(b, 'focused-strike').ok && b.focus >= 4 ? 'focused-strike' : 'probe';
    else if ((b.steady < 2 || needA) && canUse(b, 'attune').ok) id = 'attune';
    else if (needA || needC) id = 'brace';
    else if (captureOdds(b).p < 0.55 && canUse(b, 'attune').ok) id = 'attune';
    else if (opts.disperse && canUse(b, 'disperse').ok) id = 'disperse';
    else if (canUse(b, 'bind').ok) id = 'bind';
    else if (canUse(b, 'bind-gilded').ok) id = 'bind-gilded';
    else if (canUse(b, 'disperse').ok) id = 'disperse';
    else id = 'brace';
    b = act(b, id).state;
    turns++;
  }
  return { b, turns };
}

export function spendPoints(p: Profile) {
  // simple build: alternate resolve/power/perception, learn Hold Fast when possible
  while (p.skillPoints > 0) {
    if (p.level >= 3 && !p.unlocked.includes('hold-fast') && unlock(p, 'hold-fast')) continue;
    if (p.level >= 2 && !p.unlocked.includes('focused-strike') && unlock(p, 'focused-strike')) continue;
    const order = ['resolve', 'power', 'perception'] as const;
    const a = order.reduce((m, x) => (p.attrs[x] < p.attrs[m] ? x : m), order[0]);
    if (!spendAttr(p, a)) break;
  }
}

export function start(p: Profile, s: { key: string; speciesId: string; difficulty: 1 | 2 | 3; guided?: boolean; lead?: string | null }) {
  return createBattle({ ...s, player: snapshot(p), companions: p.companions, nonce: p.nonce, jars: p.jars, gilded: p.gilded });
}
