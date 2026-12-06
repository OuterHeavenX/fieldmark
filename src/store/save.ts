/**
 * Versioned save file in IndexedDB (localStorage fallback). Writes are serialized
 * so the last state always wins. Contains no coordinates or cell ids.
 */
import { isValidDuel, validWardenState } from '../game/wardens';
import { validExtras } from '../game/medals';
import { isValidBattle } from '../game/battle';
import { type Mode, type Profile, BASE_ABILITIES, newProfile } from '../game/profile';
import { SPECIES_BY_ID } from '../data/species';
import { ABILITIES, type AbilityId } from '../data/abilities';

export const SCHEMA = 1;

export interface Settings { muted: boolean; reducedMotion: 'system' | 'on' | 'off'; threeD?: boolean }
export interface SaveFile {
  app: 'fieldmarks';
  schema: number;
  savedAt: number;
  settings: Settings;
  lastMode: Mode | null;
  profiles: Partial<Record<Mode, Profile>>;
}

export function emptySave(): SaveFile {
  return { app: 'fieldmarks', schema: SCHEMA, savedAt: 0, settings: { muted: false, reducedMotion: 'system', threeD: true }, lastMode: null, profiles: {} };
}

const isNum = (x: unknown, min = -Infinity, max = Infinity) => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;

function validProfile(p: any, mode: Mode): string | null {
  if (!p || typeof p !== 'object') return 'profile missing';
  if (p.mode !== mode) return 'profile mode mismatch';
  if (!isNum(p.level, 1, 99) || !isNum(p.xp, 0) || !isNum(p.skillPoints, 0, 99)) return 'bad level/xp';
  if (!p.attrs || !['power', 'perception', 'resolve'].every((k) => isNum(p.attrs[k], 0, 5))) return 'bad attributes';
  if (!Array.isArray(p.unlocked) || !p.unlocked.every((a: string) => a in ABILITIES)) return 'bad abilities';
  if (!p.guide || typeof p.guide !== 'object') return 'bad guide';
  for (const [k, g] of Object.entries<any>(p.guide)) {
    if (!SPECIES_BY_ID[k]) return 'unknown species ' + k;
    if (!['observed', 'cataloged'].includes(g.state) || !isNum(g.captures, 0) || !isNum(g.seen, 0)) return 'bad guide entry';
  }
  if (!Array.isArray(p.companions) || p.companions.length > 2 || !p.companions.every((c: string) => (p.guide[c]?.captures ?? 0) > 0)) return 'bad companions';
  if (!p.claims || typeof p.claims !== 'object' || !Object.values(p.claims).every((w) => isNum(w, 0))) return 'bad claims';
  if (!p.chapter || !isNum(p.chapter.step, 0, 7) || !isNum(p.chapter.clues, 0, 3)) return 'bad chapter';
  if (!Array.isArray(p.surveys)) return 'bad surveys';
  for (const k of ['ap', 'jars', 'gilded', 'residue', 'coins'] as const) if (p[k] !== undefined && !isNum(p[k], 0, 999999)) return 'bad ' + k;
  if (p.battle !== null && !isValidBattle(p.battle)) return 'bad battle state';
  if (p.bond !== undefined && (typeof p.bond !== 'object' || !Object.entries<any>(p.bond).every(([k, v]) => SPECIES_BY_ID[k] && isNum(v, 0, 100)))) return 'bad bond';
  if (p.station !== undefined) {
    const ex = p.station?.expeditions;
    if (ex !== undefined && (!Array.isArray(ex) || ex.length > 3 || !ex.every((e: any) => e && SPECIES_BY_ID[e.id] && ['meadow', 'quarry', 'harbor', 'hills'].includes(e.dest) && isNum(e.start) && isNum(e.end) && isNum(e.seed)))) return 'bad expeditions';
  }
  if (!validWardenState(p.wardens)) return 'bad warden progress';
  if (p.duel != null && !isValidDuel(p.duel)) return 'bad duel state';
  { const bad = validExtras(p); if (bad) return bad; }
  // Privacy guard: refuse anything that looks like raw coordinates.
  const text = JSON.stringify(p);
  if (/"(lat|lon|latitude|longitude|cellKey)"\s*:/.test(text)) return 'save contains location fields';
  return null;
}

export function validateSave(x: unknown): { ok: true; save: SaveFile } | { ok: false; error: string } {
  const s = x as SaveFile;
  if (!s || typeof s !== 'object' || s.app !== 'fieldmarks') return { ok: false, error: 'Not a Fieldmarks save file.' };
  if (!isNum(s.schema, 1, SCHEMA)) return { ok: false, error: `Unsupported save version ${String(s.schema)}.` };
  if (!s.profiles || typeof s.profiles !== 'object') return { ok: false, error: 'Save has no profiles.' };
  for (const m of ['live', 'demo'] as Mode[]) {
    const p = s.profiles[m];
    if (p === undefined) continue;
    const err = validProfile(p, m);
    if (err) return { ok: false, error: `${m} profile: ${err}` };
  }
  const settings: Settings = {
    muted: !!s.settings?.muted,
    reducedMotion: ['system', 'on', 'off'].includes(s.settings?.reducedMotion as string) ? s.settings.reducedMotion : 'system',
    threeD: s.settings?.threeD !== false,
  };
  return { ok: true, save: { ...migrate(s), settings } };
}

function migrate(s: SaveFile): SaveFile {
  // Schema 1 is current; future migrations go here.
  for (const p of Object.values(s.profiles)) {
    if (!p) continue;
    for (const a of BASE_ABILITIES) if (!p.unlocked.includes(a as AbilityId)) p.unlocked.push(a);
    p.totals ??= { captures: 0, battles: 0 };
    // v1.2 economy fields (older saves): full AP, a starting kit of jars
    if (typeof p.ap !== 'number') { p.ap = 10; p.apAt = Date.now(); }
    if (typeof p.jars !== 'number') p.jars = 5;
    p.gilded ??= 0;
    p.residue ??= 0;
    p.lastRestockDay ??= -1;
    if (typeof p.coins !== 'number') p.coins = 50;
    p.lastThermosDay ??= -1;
    if (p.battle && typeof p.battle.jars !== 'number') { p.battle.jars = p.jars; p.battle.gilded = p.gilded; }
    p.demoPos ??= { x: 0, y: 0 };
    // v1.4 Field Station
    p.bond ??= {};
    p.station ??= { expeditions: [] };
    p.station.expeditions ??= [];
    p.duel ??= null;
  }
  return { ...s, schema: SCHEMA };
}

export function ensureProfile(s: SaveFile, mode: Mode, now: number): Profile {
  if (!s.profiles[mode]) s.profiles[mode] = newProfile(mode, now);
  return s.profiles[mode]!;
}

// ---------------- persistence ----------------
const DB = 'fieldmarks';
const STORE = 'kv';
const KEY = 'save';

function openDb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

let dbp: Promise<IDBDatabase> | null = null;
function db() { return (dbp ??= openDb()); }
let chain: Promise<unknown> = Promise.resolve();
export let storageKind: 'indexeddb' | 'localstorage' | 'memory' = 'indexeddb';

export async function loadSave(): Promise<SaveFile> {
  let raw: unknown = null;
  try {
    const d = await db();
    raw = await new Promise((res, rej) => {
      const t = d.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
      t.onsuccess = () => res(t.result ?? null);
      t.onerror = () => rej(t.error);
    });
  } catch {
    try { storageKind = 'localstorage'; raw = JSON.parse(localStorage.getItem('fieldmarks-save') || 'null'); } catch { storageKind = 'memory'; }
  }
  if (!raw) return emptySave();
  const v = validateSave(raw);
  return v.ok ? v.save : emptySave();
}

/** Serialized write. Snapshot is taken synchronously so later mutations can't leak in. */
export function writeSave(s: SaveFile): Promise<void> {
  s.savedAt = Date.now();
  const snap = JSON.parse(JSON.stringify(s));
  chain = chain.then(async () => {
    if (storageKind === 'indexeddb') {
      try {
        const d = await db();
        await new Promise<void>((res, rej) => {
          const tx = d.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).put(snap, KEY);
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        });
        return;
      } catch { storageKind = 'localstorage'; }
    }
    if (storageKind === 'localstorage') {
      try { localStorage.setItem('fieldmarks-save', JSON.stringify(snap)); } catch { storageKind = 'memory'; }
    }
  });
  return chain as Promise<void>;
}

export function exportSave(s: SaveFile): string {
  return JSON.stringify({ ...s, exportedAt: Date.now() }, null, 1);
}

export function importSave(text: string): { ok: true; save: SaveFile } | { ok: false; error: string } {
  let x: unknown;
  try { x = JSON.parse(text); } catch { return { ok: false, error: 'That file is not valid JSON.' }; }
  return validateSave(x);
}
