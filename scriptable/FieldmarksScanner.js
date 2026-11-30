// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: brown; icon-glyph: binoculars;

/**
 * Fieldmarks Field Scanner — Scriptable Home Screen widget (small & medium).
 * GENERATED from scriptable/template.js + src/shared/core.ts by scripts/build-widget.mjs.
 *
 * Setup: paste this whole file into a new Scriptable script, run it once inside
 * Scriptable (allow location if asked), then add a Scriptable widget to your Home
 * Screen and choose this script.
 *
 * Privacy: location is used only on this phone to compute nearby leads. It is never
 * written to files and never put in the link — tapping opens the game with "#scan"
 * only, and the game takes its own fresh location in Safari.
 */
const GAME_URL = "https://outerheavenx.github.io/fieldmarks/";
const SCAN_URL = GAME_URL + "#scan";
const MAX_ACCURACY_M = 1500;

// ---- BEGIN SHARED CORE (generated, do not edit) ----
"use strict";
var FMCore = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/shared/widget-entry.ts
  var widget_entry_exports = {};
  __export(widget_entry_exports, {
    BASE_SLOTS: () => BASE_SLOTS,
    CORE_VERSION: () => CORE_VERSION,
    WINDOW_MS: () => WINDOW_MS,
    baseLeads: () => baseLeads,
    broadClue: () => broadClue,
    cellKey: () => cellKey,
    cellOf: () => cellOf,
    localHourOfWindow: () => localHourOfWindow,
    phaseOfHour: () => phaseOfHour,
    speciesLabel: () => speciesLabel,
    timeWindow: () => timeWindow
  });

  // src/shared/basePool.ts
  var BASE_POOL = [
    { id: "porchlight-moth", name: "Porchlight Moth", habitat: "urban", tier: 1, clue: "A warm flicker, like a porch bulb left on.", w: { dawn: 2, day: 1, dusk: 6, night: 5 } },
    { id: "crosswalk-choir", name: "Crosswalk Choir", habitat: "urban", tier: 1, clue: "Rhythmic blinking, four beats to a bar.", w: { dawn: 3, day: 6, dusk: 4, night: 2 } },
    { id: "curbsprout", name: "Curbsprout", habitat: "green", tier: 1, clue: "Something green pushing through a crack.", w: { dawn: 5, day: 6, dusk: 2, night: 1 } },
    { id: "turnstile-hare", name: "Turnstile Hare", habitat: "transit", tier: 1, clue: "A click-clack of quick, counted steps.", w: { dawn: 3, day: 4, dusk: 4, night: 2 } },
    { id: "static-lark", name: "Static Lark", habitat: "transit", tier: 2, clue: "A buzzing trill along overhead wires.", w: { dawn: 3, day: 2, dusk: 2, night: 2 } },
    { id: "hedgewhistle", name: "Hedgewhistle", habitat: "green", tier: 2, clue: "A leafy whistle at the edge of hearing.", w: { dawn: 5, day: 2, dusk: 1, night: 0 } },
    { id: "windowwake", name: "Windowwake", habitat: "urban", tier: 3, clue: "A reflection that moves a beat too late.", w: { dawn: 0, day: 0, dusk: 1, night: 2 } }
  ];

  // src/shared/core.ts
  var CORE_VERSION = 1;
  var CELL_DEG = 25e-4;
  var WINDOW_MS = 60 * 60 * 1e3;
  var BASE_SLOTS = 2;
  function fnv1a(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function() {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function lonStepFor(la) {
    const centerLat = (la + 0.5) * CELL_DEG;
    const c = Math.cos(centerLat * Math.PI / 180);
    return CELL_DEG / Math.max(0.2, c);
  }
  function cellOf(lat, lon) {
    const la = Math.floor(lat / CELL_DEG);
    const lo = Math.floor(lon / lonStepFor(la));
    return { la, lo };
  }
  function cellKey(c) {
    return c.la + "_" + c.lo;
  }
  function timeWindow(ms) {
    return Math.floor(ms / WINDOW_MS);
  }
  function localHourOfWindow(win, tzOffsetMin) {
    const mins = win * 60 + tzOffsetMin;
    const m = (mins % 1440 + 1440) % 1440;
    return Math.floor(m / 60);
  }
  function phaseOfHour(h) {
    if (h >= 5 && h < 7) return "dawn";
    if (h >= 7 && h < 17) return "day";
    if (h >= 17 && h < 20) return "dusk";
    return "night";
  }
  function pickWeighted(pool, phase, r) {
    let total = 0;
    for (const s of pool) total += s.w[phase];
    let x = r * total;
    for (const s of pool) {
      x -= s.w[phase];
      if (x < 0) return s;
    }
    return pool[pool.length - 1];
  }
  function baseLeads(c, win, tzOffsetMin) {
    const key = cellKey(c);
    const phase = phaseOfHour(localHourOfWindow(win, tzOffsetMin));
    const leads = [];
    for (let slot = 0; slot < BASE_SLOTS; slot++) {
      const rng = mulberry32(fnv1a("fm1|" + key + "|" + slot + "|" + win));
      const sp = pickWeighted(BASE_POOL, phase, rng());
      const fx = 0.15 + rng() * 0.7;
      const fy = 0.15 + rng() * 0.7;
      const d = rng();
      const difficulty = Math.min(3, sp.tier + (d > 0.8 ? 1 : 0));
      leads.push({ id: "b:" + key + ":" + slot + ":" + win, cellKey: key, slot, window: win, speciesId: sp.id, fx, fy, difficulty, phase });
    }
    return leads;
  }
  function broadClue(speciesId) {
    for (const s of BASE_POOL) if (s.id === speciesId) return s.clue;
    return "A faint signal nearby.";
  }
  function speciesLabel(speciesId) {
    for (const s of BASE_POOL) if (s.id === speciesId) return { name: s.name, habitat: s.habitat };
    return { name: "Unknown", habitat: "neutral" };
  }
  return __toCommonJS(widget_entry_exports);
})();
// ---- END SHARED CORE ----

const C = {
  bg1: new Color("#2b2419"), bg2: new Color("#3b3122"), paper: new Color("#f4ecd8"),
  dim: new Color("#cdbf9f"), accent: new Color("#ffb347"),
  urban: new Color("#ff8a3d"), water: new Color("#33b6e0"), green: new Color("#5fd16a"), transit: new Color("#b07cff"), neutral: new Color("#cfc4ad"),
};
const HAB = { urban: "Urban", water: "Water", green: "Green", transit: "Transit", neutral: "Neutral" };

function fmtTime(d) {
  const df = new DateFormatter();
  df.useNoDateStyle();
  df.useShortTimeStyle();
  return df.string(d);
}

async function getLocation() {
  try {
    Location.setAccuracyToHundredMeters();
    const timeout = new Promise((res) => Timer.schedule(9000, false, () => res(null)));
    return await Promise.race([Location.current(), timeout]);
  } catch (e) {
    return null;
  }
}

/** Pure lead computation — also used by the parity test (no Scriptable APIs). */
function computeLeads(lat, lon, nowMs, tzOffsetMin) {
  const cell = FMCore.cellOf(lat, lon);
  const win = FMCore.timeWindow(nowMs);
  const leads = FMCore.baseLeads(cell, win, tzOffsetMin);
  return {
    window: win,
    nextShiftMs: (win + 1) * FMCore.WINDOW_MS,
    leads: leads.map((l) => ({ id: l.id, speciesId: l.speciesId, difficulty: l.difficulty, habitat: FMCore.speciesLabel(l.speciesId).habitat, clue: FMCore.broadClue(l.speciesId) })),
  };
}

function header(w, family) {
  const h = w.addStack();
  h.centerAlignContent();
  const t = h.addText("FIELDMARKS");
  t.font = Font.heavySystemFont(11);
  t.textColor = C.accent;
  h.addSpacer();
  const s = h.addText("scanner");
  s.font = Font.mediumSystemFont(10);
  s.textColor = C.dim;
}

function stars(n) { return "★".repeat(n) + "☆".repeat(3 - n); }

function buildWidget(state, family) {
  const w = new ListWidget();
  const g = new LinearGradient();
  g.colors = [C.bg1, C.bg2];
  g.locations = [0, 1];
  w.backgroundGradient = g;
  w.setPadding(12, 12, 12, 12);
  w.url = SCAN_URL; // static launch intent: never coordinates, cells or history
  header(w, family);
  w.addSpacer(6);

  if (!state.ok) {
    const t = w.addText("Open to scan");
    t.font = Font.boldRoundedSystemFont(family === "small" ? 18 : 20);
    t.textColor = C.paper;
    w.addSpacer(4);
    const m = w.addText(state.reason);
    m.font = Font.systemFont(11);
    m.textColor = C.dim;
    m.minimumScaleFactor = 0.7;
    w.addSpacer();
    const f = w.addText("Tap to open the game");
    f.font = Font.mediumSystemFont(10);
    f.textColor = C.accent;
    w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
    return w;
  }

  const leads = state.leads;
  const show = family === "small" ? leads.slice(0, 1) : leads.slice(0, 3);
  if (family === "small") {
    const n = w.addText(leads.length + " signals nearby");
    n.font = Font.boldRoundedSystemFont(15);
    n.textColor = C.paper;
    w.addSpacer(4);
  }
  for (const l of show) {
    const row = w.addStack();
    row.centerAlignContent();
    const dot = row.addText("●");
    dot.font = Font.systemFont(family === "small" ? 12 : 11);
    dot.textColor = C[l.habitat] || C.neutral;
    row.addSpacer(5);
    const col = row.addStack();
    col.layoutVertically();
    const top = col.addText(HAB[l.habitat] + " signal  " + stars(l.difficulty));
    top.font = Font.semiboldSystemFont(11);
    top.textColor = C.paper;
    const clue = col.addText(l.clue);
    clue.font = Font.italicSystemFont(family === "small" ? 11 : 11);
    clue.textColor = C.dim;
    clue.lineLimit = family === "small" ? 3 : 1;
    clue.minimumScaleFactor = 0.8;
    w.addSpacer(family === "small" ? 2 : 5);
  }
  w.addSpacer();
  const stale = Date.now() >= state.nextShiftMs;
  const f = w.addText(stale ? "Leads have shifted · tap to rescan" : "Scanned " + fmtTime(new Date(state.scannedAt)) + " · shifts " + fmtTime(new Date(state.nextShiftMs)));
  f.font = Font.mediumSystemFont(9);
  f.textColor = stale ? C.accent : C.dim;
  f.minimumScaleFactor = 0.7;
  // Suggest a refresh just after the hourly time window rolls over (iOS decides the real time).
  w.refreshAfterDate = new Date(Math.min(state.nextShiftMs + 60 * 1000, Date.now() + 30 * 60 * 1000));
  return w;
}

async function run() {
  const now = new Date();
  const tz = -now.getTimezoneOffset();
  const loc = await getLocation();
  let state;
  if (!loc) state = { ok: false, reason: "Location unavailable here. The game will scan with Safari." };
  else if (loc.horizontalAccuracy > MAX_ACCURACY_M) state = { ok: false, reason: "Location too imprecise for a lead right now." };
  else state = Object.assign({ ok: true, scannedAt: now.getTime() }, computeLeads(loc.latitude, loc.longitude, now.getTime(), tz));
  // `loc` goes out of scope here; nothing is written to disk.
  const family = config.widgetFamily || "medium";
  const w = buildWidget(state, family === "small" ? "small" : "medium");
  if (config.runsInWidget) {
    Script.setWidget(w);
  } else {
    await w.presentMedium();
  }
  Script.complete();
}

if (typeof module === "undefined" || !module.__fmTest) {
  await run();
}
