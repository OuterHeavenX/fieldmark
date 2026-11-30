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
const GAME_URL = "__GAME_URL__";
const SCAN_URL = GAME_URL + "#scan";
const MAX_ACCURACY_M = 1500;

// ---- BEGIN SHARED CORE (generated, do not edit) ----
__CORE__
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
