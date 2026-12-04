/**
 * Pure, deterministic battle engine. No DOM. Every state transition returns a new object.
 *
 * Capture formula (bounded 5%–95%), documented in README:
 *   p = 0.20 base
 *     + band:   +0.30 if Flux ≤ 50% of max, else −min(0.30, (flux% − 50%) × 0.6)
 *     + 0.10 × Steady stacks (Attune, max 3)
 *     + 0.03 × Perception
 *     + 0.15 if Exposed (you braced a released charge, or interrupted one)
 *     + timing bonuses (Read Timing +0.15, Lantern Read +0.12, Last Call +0.20)
 *     + 0.10 × failed Bind attempts this encounter (familiarity)
 *     + 0.25 if Guided (first chapter encounter only)
 *     − rarity: common 0, uncommon 0.05, rare 0.12, chapter boss 0.15
 * A failed Bind costs one Steady stack and the Lingerling surges +8% Flux.
 * The roll is seeded from the encounter key + a save-level nonce, so reloading
 * cannot re-roll a result.
 */
import { SPECIES_BY_ID, type Intent, type Species } from '../data/species';
import { ABILITIES, type AbilityId } from '../data/abilities';
import { hashFloat } from '../shared/core';
import { effectiveness, type ElemType } from '../data/types';

export interface PlayerSnapshot {
  level: number;
  power: number;
  perception: number;
  resolve: number;
  unlocked: AbilityId[];
  /** Extra max Focus from Water companions. */
  bonusFocus?: number;
}

export interface BattleStats { braces: number; bracedReleases: number; attunes: number; companionUses: number; probes: number }

export interface BattleState {
  v: 1;
  key: string;
  speciesId: string;
  difficulty: 1 | 2 | 3;
  guided: boolean;
  lead: string | null;
  variant?: boolean;
  turn: number;
  flux: number;
  maxFlux: number;
  patternIndex: number;
  hp: number;
  maxHp: number;
  focus: number;
  maxFocus: number;
  steady: number;
  exposed: boolean;
  spent: boolean;
  flicker: boolean;
  bracing: number; // reduction fraction active for this enemy turn (0 = none)
  shield: number;
  slick: boolean;
  decoy: boolean;
  jolt: boolean;
  lull: boolean;
  interrupt: boolean;
  tollCharged: boolean;
  readAhead: number; // extra forecast turns remaining
  bindBonus: { label: string; value: number; turns: number }[];
  failedBinds: number;
  cooldowns: Record<string, number>;
  companionUsedTurn: number;
  companions: string[];
  revealed: boolean;
  log: string[];
  stats: BattleStats;
  outcome: null | 'captured' | 'defeated' | 'fled' | 'dispersed' | 'escaped';
  /** Capture devices carried into this encounter (written back to the profile on resolve). */
  jars?: number;
  gilded?: number;
  nonce: number;
  player: PlayerSnapshot;
}

export interface BattleEvent { type: 'hit' | 'player-hit' | 'block' | 'heal' | 'info' | 'capture' | 'fail' | 'charge' | 'shield'; text: string; amount?: number }

export function playerMaxHp(p: PlayerSnapshot): number { return 30 + 6 * p.resolve + 3 * (p.level - 1); }
export function playerMaxFocus(p: PlayerSnapshot): number { return 6 + Math.floor(p.perception / 2) + (p.bonusFocus ?? 0); }
export function probeDamage(p: PlayerSnapshot): number { return 12 + 4 * p.power + (p.level - 1); }
export function braceReduction(p: PlayerSnapshot): number { return Math.min(0.9, 0.5 + 0.08 * p.resolve); }
const TIER_PENALTY = [0, 0, 0.05, 0.12, 0.15, 0.22, 0.28];
export const GILDED_BONUS = 0.15;

export function createBattle(opts: {
  key: string; speciesId: string; difficulty: 1 | 2 | 3; guided?: boolean; lead?: string | null; variant?: boolean; jars?: number; gilded?: number;
  player: PlayerSnapshot; companions: string[]; nonce: number; hp?: number;
}): BattleState {
  const sp = SPECIES_BY_ID[opts.speciesId];
  if (!sp) throw new Error('Unknown species ' + opts.speciesId);
  const maxFlux = Math.round(sp.maxFlux * (1 + 0.2 * (opts.difficulty - 1)));
  const maxHp = playerMaxHp(opts.player);
  return {
    v: 1, key: opts.key, speciesId: sp.id, difficulty: opts.difficulty, guided: !!opts.guided, lead: opts.lead ?? null, variant: !!opts.variant,
    turn: 1, flux: maxFlux, maxFlux, patternIndex: 0,
    hp: Math.min(maxHp, opts.hp ?? maxHp), maxHp, focus: 3, maxFocus: playerMaxFocus(opts.player),
    steady: 0, exposed: false, spent: false, flicker: false, bracing: 0, shield: 0, slick: false, decoy: false,
    jolt: false, lull: false, interrupt: false, tollCharged: false, readAhead: 0, bindBonus: [], failedBinds: 0,
    cooldowns: {}, companionUsedTurn: 0, companions: opts.companions.filter((c) => SPECIES_BY_ID[c]).slice(0, 2),
    revealed: false, log: [opts.variant ? `A Gleaming ${sp.name} shimmers into view!` : `A ${sp.name} resolves out of the air.`], stats: { braces: 0, bracedReleases: 0, attunes: 0, companionUses: 0, probes: 0 },
    outcome: null, jars: opts.jars ?? 99, gilded: opts.gilded ?? 0, nonce: opts.nonce, player: { ...opts.player, unlocked: [...opts.player.unlocked] },
  };
}

export function species(b: BattleState): Species { return SPECIES_BY_ID[b.speciesId]; }
/** Your type in battle comes from your lead (first) companion. */
export function leadType(b: BattleState): ElemType | null { const c = b.companions[0]; return c && SPECIES_BY_ID[c] ? SPECIES_BY_ID[c].type : null; }
/** Type multipliers: atk = your hits on it, def = its hits on you. */
export function typeMult(b: BattleState): { atk: number; def: number } {
  const you = leadType(b), it = species(b).type;
  return { atk: effectiveness(you, it), def: effectiveness(it, you) };
}
export function dmgMult(b: BattleState): number { return 1 + 0.25 * (b.difficulty - 1); }

export function intentAt(b: BattleState, offset = 0): Intent {
  const p = species(b).pattern;
  return p[(b.patternIndex + offset) % p.length];
}

export function forecastDepth(b: BattleState): number {
  let n = 1;
  if (b.companions.includes('porchlight-moth') || b.companions.includes('lampwright-moth')) n = 2;
  if (b.readAhead > 0) n = 3;
  return n;
}

export function inBand(b: BattleState): boolean { return b.flux <= b.maxFlux * 0.5; }

export function captureOdds(b: BattleState): { p: number; factors: { label: string; value: number }[] } {
  const f: { label: string; value: number }[] = [{ label: 'Base', value: 0.2 }];
  const pct = b.flux / b.maxFlux;
  if (pct <= 0.5) f.push({ label: 'In capture band', value: 0.3 });
  else f.push({ label: 'Flux too high', value: -Math.min(0.3, (pct - 0.5) * 0.6) });
  if (b.steady) f.push({ label: `Steady ×${b.steady}`, value: 0.1 * b.steady });
  if (b.player.perception) f.push({ label: `Perception ${b.player.perception}`, value: 0.03 * b.player.perception });
  if (b.exposed) f.push({ label: 'Exposed', value: 0.15 });
  for (const x of b.bindBonus) f.push({ label: x.label, value: x.value });
  if (b.failedBinds) f.push({ label: 'Familiarity', value: 0.1 * b.failedBinds });
  if (b.guided) f.push({ label: 'Guided study', value: 0.25 });
  const tp = TIER_PENALTY[species(b).tier];
  if (tp) f.push({ label: 'Rarity', value: -tp });
  const raw = f.reduce((a, x) => a + x.value, 0);
  return { p: Math.max(0.05, Math.min(0.95, raw)), factors: f };
}

export function canUse(b: BattleState, id: AbilityId): { ok: boolean; why?: string } {
  if (b.outcome) return { ok: false, why: 'Encounter over' };
  const a = ABILITIES[id];
  if (a.unlock && !b.player.unlocked.includes(id)) return { ok: false, why: 'Locked' };
  if (b.focus < a.cost) return { ok: false, why: `Needs ${a.cost} Focus` };
  if (id === 'attune' && b.steady >= 3) return { ok: false, why: 'Steady is maxed' };
  if (id === 'bind' && (b.jars ?? 0) < 1) return { ok: false, why: 'Out of Field Jars' };
  if (id === 'bind-gilded' && (b.gilded ?? 0) < 1) return { ok: false, why: 'No Gilded Jars' };
  if (id === 'disperse' && b.lead) return { ok: false, why: 'Chapter signals must be bound' };
  if (id === 'disperse' && !inBand(b)) return { ok: false, why: 'Bring it into the capture band first' };
  return { ok: true };
}

export function companionReady(b: BattleState, cid: string): { ok: boolean; why?: string } {
  if (b.outcome) return { ok: false, why: 'Encounter over' };
  if (!b.companions.includes(cid)) return { ok: false, why: 'Not equipped' };
  if ((b.cooldowns[cid] ?? 0) > 0) return { ok: false, why: `Ready in ${b.cooldowns[cid]}` };
  if (b.companionUsedTurn === b.turn) return { ok: false, why: 'One companion per turn' };
  const it = intentAt(b);
  if ((cid === 'crosswalk-choir' || cid === 'boulevard-choir') && it.kind !== 'charge' && it.kind !== 'release') return { ok: false, why: 'Nothing charging' };
  return { ok: true };
}

function clone(b: BattleState): BattleState {
  return JSON.parse(JSON.stringify(b));
}

function pushLog(b: BattleState, s: string) {
  b.log.push(s);
  if (b.log.length > 8) b.log.splice(0, b.log.length - 8);
}

/** Companion quick action: free, once per turn, with cooldown. */
export function useCompanion(prev: BattleState, cid: string): { state: BattleState; events: BattleEvent[] } {
  const ok = companionReady(prev, cid);
  if (!ok.ok) return { state: prev, events: [{ type: 'info', text: ok.why! }] };
  const b = clone(prev);
  const sp = SPECIES_BY_ID[cid];
  const ev: BattleEvent[] = [];
  b.cooldowns[cid] = sp.companion.cooldown;
  b.companionUsedTurn = b.turn;
  b.stats.companionUses++;
  switch (cid) {
    case 'porchlight-moth': b.bindBonus.push({ label: 'Lantern Read', value: 0.12, turns: 1 }); break;
    case 'crosswalk-choir': b.interrupt = true; break;
    case 'boulevard-choir': b.interrupt = true; b.steady = Math.min(3, b.steady + 1); break;
    case 'rainprint': b.slick = true; break;
    case 'railknell': b.tollCharged = true; break;
    case 'rootscript': b.focus = Math.min(b.maxFocus, b.focus + 3); break;
    case 'windowwake': b.decoy = true; break;
    case 'curbsprout': b.hp = Math.min(b.maxHp, b.hp + Math.round(b.maxHp * 0.3)); ev.push({ type: 'heal', text: 'Patched up' }); break;
    case 'turnstile-hare': b.flux = Math.max(Math.round(b.maxFlux * 0.08), b.flux - Math.round(b.maxFlux * 0.12)); break;
    case 'fogloom': b.lull = true; break;
    case 'hedgewhistle': b.steady = Math.min(3, b.steady + 1); break;
    case 'static-lark': b.jolt = true; break;
    case 'midnight-terminus': b.focus = Math.min(b.maxFocus, b.focus + 2); b.bindBonus.push({ label: 'Last Call', value: 0.2, turns: 1 }); break;
    default: applyEffects(b, sp.companion.name, sp.companion.effects ?? {}, ev);
  }
  const msg = `${sp.name} uses ${sp.companion.name}.`;
  pushLog(b, msg);
  ev.push({ type: 'info', text: msg });
  return { state: b, events: ev };
}

function applyEffects(b: BattleState, name: string, e: import('../data/species').CompanionEffects, ev: BattleEvent[]) {
  if (e.focus) b.focus = Math.min(b.maxFocus, b.focus + e.focus);
  if (e.heal) { b.hp = Math.min(b.maxHp, b.hp + Math.round(b.maxHp * e.heal)); ev.push({ type: 'heal', text: name }); }
  if (e.steady) b.steady = Math.min(3, b.steady + e.steady);
  if (e.bind) b.bindBonus.push({ label: name, value: e.bind, turns: 1 });
  if (e.trim) b.flux = Math.max(fluxFloor(b), b.flux - Math.round(b.maxFlux * e.trim));
  if (e.shield) { b.shield += e.shield; ev.push({ type: 'shield', text: `Shield +${e.shield}` }); }
  if (e.decoy) b.decoy = true;
  if (e.lull) b.lull = true;
  if (e.jolt) b.jolt = true;
  if (e.forecast) b.readAhead = Math.max(b.readAhead, e.forecast + 1);
}

function fluxFloor(b: BattleState) { return Math.round(b.maxFlux * 0.08); }

function damageFlux(b: BattleState, amount: number, ev: BattleEvent[], label: string) {
  const before = b.flux;
  b.flux = Math.max(fluxFloor(b), b.flux - Math.round(amount));
  const d = before - b.flux;
  ev.push({ type: 'hit', text: `${label}: −${d} Flux`, amount: d });
}

/** Player main action, then the Lingerling's telegraphed action. */
export function act(prev: BattleState, id: AbilityId): { state: BattleState; events: BattleEvent[] } {
  const ok = canUse(prev, id);
  if (!ok.ok) return { state: prev, events: [{ type: 'info', text: ok.why! }] };
  const b = clone(prev);
  const ev: BattleEvent[] = [];
  const sp = species(b);
  const p = b.player;
  const tm = typeMult(b).atk;
  if ((id === 'probe' || id === 'focused-strike') && tm !== 1) {
    ev.push({ type: 'info', text: tm > 1 ? 'Super effective!' : 'Not very effective…' });
    pushLog(b, tm > 1 ? 'Super effective! Your lead’s type has the edge.' : 'Not very effective — its type resists yours.');
  }
  b.focus -= ABILITIES[id].cost;
  b.bracing = 0;
  let holdFast = false;

  if (b.tollCharged) {
    b.tollCharged = false;
    damageFlux(b, probeDamage(p) * 1.8, ev, 'Railknell tolls');
  }

  switch (id) {
    case 'probe': {
      let d = probeDamage(p) * typeMult(b).atk;
      if (b.flicker) { d = Math.round(d / 2); pushLog(b, 'It flickers — your Probe only grazes it.'); }
      damageFlux(b, d, ev, 'Probe');
      b.focus = Math.min(b.maxFocus, b.focus + 1);
      b.stats.probes++;
      if (!b.revealed) { b.revealed = true; pushLog(b, `Field note: ${sp.behavior}`); ev.push({ type: 'info', text: 'Behavior noted' }); }
      else pushLog(b, 'You probe the signal.');
      break;
    }
    case 'focused-strike':
      damageFlux(b, (20 + 6 * p.power + (p.level - 1)) * typeMult(b).atk, ev, 'Focused Strike');
      pushLog(b, 'A focused strike cuts through.');
      break;
    case 'brace':
      b.bracing = braceReduction(p);
      b.focus = Math.min(b.maxFocus, b.focus + 2);
      b.stats.braces++;
      pushLog(b, 'You brace and steady your breathing.');
      break;
    case 'hold-fast':
      b.bracing = 1; holdFast = true;
      b.focus = Math.min(b.maxFocus, b.focus + 1);
      b.stats.braces++;
      pushLog(b, 'You hold fast.');
      break;
    case 'attune':
      b.steady = Math.min(3, b.steady + 1);
      b.stats.attunes++;
      if (!inBand(b)) b.flux = Math.max(fluxFloor(b), b.flux - Math.round(b.maxFlux * 0.06));
      pushLog(b, `You attune. Steady ×${b.steady}.`);
      ev.push({ type: 'info', text: `Steady ×${b.steady}` });
      break;
    case 'read-timing':
      b.readAhead = 2;
      b.bindBonus.push({ label: 'Read Timing', value: 0.15, turns: 2 });
      pushLog(b, 'You read its timing.');
      break;
    case 'disperse':
      b.outcome = 'dispersed';
      pushLog(b, `You release the ${sp.name}. It leaves a little Residue behind.`);
      ev.push({ type: 'info', text: 'Dispersed' });
      return { state: b, events: ev };
    case 'bind-gilded':
    case 'bind': {
      const gilded = id === 'bind-gilded';
      if (gilded) b.gilded = (b.gilded ?? 0) - 1; else b.jars = (b.jars ?? 0) - 1;
      const odds = Math.min(0.95, captureOdds(b).p + (gilded ? GILDED_BONUS : 0));
      const roll = hashFloat(b.key, 'bind', b.nonce, b.turn, b.failedBinds);
      b.nonce++;
      if (roll < odds) {
        b.outcome = 'captured';
        pushLog(b, `Bound! ${sp.name} settles into your Field Guide.`);
        ev.push({ type: 'capture', text: 'Captured!' });
        return { state: b, events: ev };
      }
      b.failedBinds++;
      b.exposed = false;
      b.steady = Math.max(0, b.steady - 1);
      b.flux = Math.min(b.maxFlux, b.flux + Math.round(b.maxFlux * 0.08));
      pushLog(b, `The bind slips (${Math.round(odds * 100)}%). It shakes loose — Steady −1, Flux +8%.`);
      ev.push({ type: 'fail', text: 'Bind slipped' });
      break;
    }
  }

  // Timing bonuses expire: "this turn" bonuses last 1 action, Read Timing lasts into the next turn.
  b.bindBonus = b.bindBonus.map((x) => ({ ...x, turns: x.turns - 1 })).filter((x) => x.turns > 0);
  b.flicker = false;
  enemyTurn(b, ev, holdFast);
  if (b.readAhead > 0) b.readAhead--;
  for (const k of Object.keys(b.cooldowns)) if (b.cooldowns[k] > 0) b.cooldowns[k]--;
  b.turn++;
  const esc = sp.escapeAfter;
  if (b.hp > 0 && esc && b.turn > esc) {
    b.outcome = 'escaped';
    pushLog(b, `The ${sp.name} slips away — the signal is gone.`);
  }
  if (turnsLeft(b) === 3) pushLog(b, `The ${sp.name} is starting to fade (3 turns left).`);
  if (b.hp <= 0) {
    b.hp = 0;
    b.outcome = 'defeated';
    pushLog(b, 'You are overwhelmed. The signal scatters for now.');
  }
  return { state: b, events: ev };
}

function hitPlayer(b: BattleState, raw: number, ev: BattleEvent[], label: string, holdFast: boolean) {
  let d = Math.round(raw * dmgMult(b) * typeMult(b).def);
  if (b.jolt) { d = Math.round(d / 2); b.jolt = false; }
  if (b.decoy) { b.decoy = false; ev.push({ type: 'block', text: 'Decoy shatters instead' }); pushLog(b, `${label} hits your decoy.`); return; }
  if (b.slick) { b.slick = false; b.shield += d; ev.push({ type: 'shield', text: `Slick Shield +${d}` }); pushLog(b, `${label} turns into a ${d}-point shield.`); return; }
  if (b.bracing) d = Math.round(d * (1 - b.bracing));
  if (holdFast) d = 0;
  if (b.shield && d) { const a = Math.min(b.shield, d); b.shield -= a; d -= a; }
  b.hp -= d;
  ev.push({ type: d ? 'player-hit' : 'block', text: d ? `${label}: −${d} HP` : `${label} blocked`, amount: d });
  pushLog(b, d ? `${label} hits you for ${d}.` : `${label} is blocked.`);
}

function enemyTurn(b: BattleState, ev: BattleEvent[], holdFast: boolean) {
  const it = intentAt(b);
  const pat = species(b).pattern;
  const advance = (n = 1) => { b.patternIndex = (b.patternIndex + n) % pat.length; };
  if (b.lull) { b.lull = false; pushLog(b, 'It drifts, lulled. Nothing happens.'); advance(); return; }
  if (b.spent) { b.spent = false; pushLog(b, 'It is spent and gathers itself.'); advance(); return; }
  if (b.interrupt && (it.kind === 'charge' || it.kind === 'release')) {
    b.interrupt = false;
    b.spent = true;
    b.exposed = true;
    pushLog(b, 'Walk Signal! Its charge breaks apart — it is Exposed.');
    ev.push({ type: 'block', text: 'Interrupted' });
    advance(it.kind === 'charge' ? 2 : 1);
    return;
  }
  b.interrupt = false;
  switch (it.kind) {
    case 'strike': hitPlayer(b, it.power, ev, it.label, holdFast); break;
    case 'charge': pushLog(b, `${it.label} Its next move will be heavy.`); ev.push({ type: 'charge', text: 'Charging' }); break;
    case 'release': {
      const braced = b.bracing > 0;
      hitPlayer(b, it.power, ev, it.label, holdFast);
      if (braced) {
        b.exposed = true;
        b.stats.bracedReleases++;
        pushLog(b, 'You weathered the release — it is Exposed.');
      }
      break;
    }
    case 'drain': {
      const lost = Math.min(b.focus, it.power);
      b.focus -= b.bracing ? Math.floor(lost / 2) : lost;
      hitPlayer(b, 2, ev, it.label, holdFast);
      break;
    }
    case 'surge':
    case 'gather': {
      const add = Math.round((b.maxFlux * it.power) / 100);
      b.flux = Math.min(b.maxFlux, b.flux + add);
      ev.push({ type: 'heal', text: `${it.label}: +${add} Flux` });
      pushLog(b, `${it.label}. Flux rises.`);
      break;
    }
    case 'flicker': b.flicker = true; pushLog(b, `${it.label}. Probes will graze it next turn.`); break;
  }
  advance();
}

/** Turns before a Rare/Mythic Lingerling escapes (null if it never does). */
export function turnsLeft(b: BattleState): number | null {
  const e = species(b).escapeAfter;
  return e ? Math.max(0, e - b.turn + 1) : null;
}

export function flee(prev: BattleState): BattleState {
  const b = clone(prev);
  b.outcome = 'fled';
  return b;
}

/** Validate a stored battle before resuming (save import / reload safety). */
export function isValidBattle(x: unknown): x is BattleState {
  const b = x as BattleState;
  return !!b && b.v === 1 && typeof b.key === 'string' && !!SPECIES_BY_ID[b.speciesId] && typeof b.turn === 'number' &&
    typeof b.flux === 'number' && typeof b.hp === 'number' && Array.isArray(b.companions) && Array.isArray(b.log) && !!b.player;
}
