import './style.css';
import './icons.css';
import { creatureDataUrl, creatureSvg } from './art/creatures';
import { mode3d, enable3d, disable3d, webglAvailable } from './art/mode3d';
import { backdropSvg } from './art/backdrops';
import { npcSvg, typeChip, typeIcon, NPCS, type NpcId } from './art/npcs';
import { wardenSvg } from './art/wardens';
import { BADGE_NAME, MOVES, TYPE_WARDENS, WARDENS, WARDEN_BY_ID, type WardenId } from './data/wardens';
import { actDuel, canAct, foeIntent, foeIntentText, MAX_TEAM, SIG_COST, SPIRIT_MAX, suggestTeam, yourFighter, type DuelAction, type DuelEvent } from './game/duel';
import { badgeCount, beginDuel, canChallenge, caughtIds, chapter2Info, duelStats, firstWinReward, rematchReward, resolveDuel, wardenState, type DuelResult } from './game/wardens';
import { STRONG, TYPES, TYPE_IDS, counters, effectiveness, type ElemType } from './data/types';
import {
  answerQuiz, BOND_LEVELS, bondLevel, bondOf, canCare, canSend, checkup, checkupsLeft, claimExpedition, clinicHeal, DEST_IDS, DESTS, expeditionReward,
  expeditionSlots, expeditionsReady, giveTreat, hadCheckup, onExpedition, quizForDay, quizState, sendExpedition, station, TREATS, CHECKUPS_PER_DAY,
  QUIZ_COINS, QUIZ_XP, type DestId, type TreatId,
} from './game/station';
import { sfx, setMuted } from './audio';
import { ABILITIES, ATTR_INFO, type AbilityId, type Attr } from './data/abilities';
import { EVOLVED_LABEL, HABITAT_LABEL, RARITY, SPECIES, SPECIES_BY_ID, type Habitat, type Intent } from './data/species';
import { teamBonus, companionBoost, BOOST_LABEL, HABITAT_BOOST } from './game/companions';
import { copiesOf, evolutionChecks, evolutionHelp, evolve, EVOLUTION_INFO, type EvoKey } from './game/evolution';
import { ensureRequests, requestHelp, REQUESTS_INFO, trackSurvey, BONUS } from './game/requests';
import {
  act, canUse, captureOdds, companionReady, createBattle, flee, forecastDepth, inBand, intentAt, species as bSpecies,
  useCompanion, turnsLeft, typeMult, leadType, type BattleEvent, type BattleState,
} from './game/battle';
import { ASSIGNMENTS, onEquip, onSurvey, resolveBattle, stepInfo, type BattleResult } from './game/chapter';
import { buildSignals, makeSurvey, type Signal } from './game/encounters';
import {
  canUnlock, currentHp, equip, maxHp, maxFocus, observe, pruneClaims, researchLevel, snapshot, spendAttr, surveyCooldownMs, unlock,
  xpToNext, type Mode, type Profile, MAX_ATTR,
} from './game/profile';
import { CellTracker } from './geo/cellTracker';
import { apMax, buy, craft, currentAp, dailyRestock, encounterCost, GILDED_COST, JAR_COST, msToNextAp, sellResidue, spendAp, DAILY_JARS, DAILY_COINS, RESIDUE_SELL, SHOP, localDay, shopHelp, COINS_INFO, type ShopItem, type ShopHelpId } from './game/economy';
import { LocationController, POOR_ACCURACY_M, UNUSABLE_ACCURACY_M } from './geo/location';
import { demoLatLon, demoSource } from './map/demo';
import { classifyCell } from './map/habitat';
import { openFreeMap } from './map/openfreemap';
import { proceduralSource } from './map/procedural';
import { MapRenderer } from './map/renderer';
import { latToY, lonToX, type MapFeature, type MapSource } from './map/types';
import { cellBounds, cellKey, neighborhood, phaseOfHour, PLAY_RADIUS_M, timeWindow, type Cell } from './shared/core';
import { checkIn, claimable, claimedTier, claimMedal, MEDALS, PETS_PER_DAY, pet, petsLeft, reached, residents, rewardText, sanctuary, STREAK_REWARDS, TIER_NAME, type Reward } from './game/medals';
import { ensureProfile, exportSave, importSave, loadSave, storageKind, writeSave, type SaveFile } from './store/save';

type View = 'explore' | 'battle' | 'guide' | 'station' | 'researcher';
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const HAB_COLOR: Record<Habitat, string> = { urban: '#ff8a3d', water: '#33b6e0', green: '#5fd16a', transit: '#b07cff', neutral: '#cfc4ad' };
const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
const INTENT_ICON: Record<string, string> = { strike: '⚔︎', charge: '⏳', release: '💥', drain: '🌀', surge: '⬆︎', flicker: '<i class="ic ic-residue" aria-hidden="true"></i>', gather: '✧' };

const ICONS = {
  explore: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/></svg>',
  battle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
  guide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 1 2-2h13"/><path d="M9 7h6"/></svg>',
  station: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/><path d="M16 6V3h2v4.5"/></svg>',
  researcher: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
};

export class App {
  save!: SaveFile;
  mode: Mode | null = null;
  p!: Profile;
  loc = new LocationController();
  tracker = new CellTracker();
  pos: { lat: number; lon: number; accuracy: number; at: number } | null = null;
  cell: Cell | null = null;
  source: MapSource = demoSource;
  mapState: 'idle' | 'loading' | 'ok' | 'failed' = 'idle';
  feats: MapFeature[] = [];
  habitat = new Map<string, Habitat>();
  signals: Signal[] = [];
  selected: string | null = null;
  view: View = 'explore';
  busy = false;
  lastBattle: BattleState | null = null;
  researcherTab = 'lingerlings';
  stationTab: NpcId | 'hall' | 'sanctuary' = 'wren';
  duelPick: { id: WardenId; team: string[] } | null = null;
  careAll = false;
  lingerPage = 0;
  /** Visual effects to play on the next battle render (cleared after use). */
  fx: { action?: AbilityId; enemy?: string | null; companion?: string } | null = null;
  sheetOpen = true;
  follow = true;
  guideFilter: { hab: Habitat | 'all'; state: 'all' | 'unknown' | 'observed' | 'cataloged'; type: ElemType | 'all' } = { hab: 'all', state: 'all', type: 'all' };
  locMessage = '';
  renderer!: MapRenderer;
  lastWindow = timeWindow(Date.now());
  private mapLoadSeq = 0;
  private chimed = new Set<string>();
  private raf = 0;
  root: HTMLElement;

  constructor(root: HTMLElement) { this.root = root; }

  get tz() { return -new Date().getTimezoneOffset(); }
  now() { return Date.now(); }

  // ------------------------------------------------------------------ boot
  async boot() {
    this.save = await loadSave();
    setMuted(this.save.settings.muted);
    this.applyMotion();
    if (this.save.settings.threeD !== false) this.start3d();
    this.buildShell();
    this.loc.on((s) => this.onLocation(s.status, s.message));
    window.addEventListener('hashchange', () => { if (location.hash === '#scan') void this.handleScanIntent(); });
    setInterval(() => this.tick(), 5000);
    const scan = location.hash === '#scan';
    if (scan) history.replaceState(null, '', location.pathname + location.search);
    if (scan) return this.handleScanIntent();
    if (this.save.lastMode === 'demo') return this.enterMode('demo');
    if (this.save.lastMode === 'live' && (await geoPermission()) === 'granted') return this.enterMode('live');
    this.showStart(false);
  }

  async handleScanIntent() {
    // Widget launch: always get a fresh browser fix. Never reads anything from the URL but the static intent.
    if ((await geoPermission()) === 'granted') { await this.enterMode('live'); this.toast('Scanning with a fresh location…'); }
    else this.showStart(true);
  }

  /** Load the three.js engine; placeholders render as 2D until it is ready, then upgrade in place. */
  start3d() {
    void enable3d(() => { this.icons.clear(); this.refreshSignals(); });
  }
  set3d(on: boolean) {
    this.save.settings.threeD = on;
    if (on) this.start3d(); else { disable3d(); this.icons.clear(); }
    void this.persist();
    this.renderResearcher(); this.refreshSignals();
  }

  applyMotion() {
    const rm = this.save.settings.reducedMotion;
    document.documentElement.classList.toggle('rm', rm === 'on');
    document.documentElement.classList.toggle('rm-auto', rm === 'system');
  }
  get reducedMotion() {
    const rm = this.save.settings.reducedMotion;
    return rm === 'on' || (rm === 'system' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  buildShell() {
    this.root.innerHTML = `
      <header class="topbar">
        <span class="badge" id="modeBadge">—</span>
        <button class="kit" id="kitPill" data-act="shop" aria-label="Field kit and shop"></button>
        <button class="goal" id="goalPill" data-act="goal"><small>Chapter 1 · The Quiet Signal</small><span id="goalText">…</span></button>
        <button class="iconbtn" data-act="mute" id="muteBtn" aria-label="Mute sound">🔊</button>
      </header>
      <main>
        <section class="view active" id="v-explore" aria-label="Explore">
          <canvas id="map" aria-label="Map of nearby signals. Use the signal list below for an accessible alternative."></canvas>
          <div class="banner" id="banner"></div>
          <div class="map-ui">
            <button class="fab" data-act="recenter" aria-label="Recenter on you">◎</button>
            <button class="fab" data-act="zoom" data-d="0.6" aria-label="Zoom in">＋</button>
            <button class="fab" data-act="zoom" data-d="-0.6" aria-label="Zoom out">－</button>
          </div>
          <div class="dpad" id="dpad" hidden>
            <span></span><button data-act="move" data-dx="0" data-dy="1" aria-label="Walk north">▲</button><span></span>
            <button data-act="move" data-dx="-1" data-dy="0" aria-label="Walk west">◀</button><button class="c" data-act="demohome" aria-label="Return to the demo starting point">DEMO</button><button data-act="move" data-dx="1" data-dy="0" aria-label="Walk east">▶</button>
            <span></span><button data-act="move" data-dx="0" data-dy="-1" aria-label="Walk south">▼</button><span></span>
          </div>
          <div class="attrib" id="attrib"></div>
          <div class="sheet" id="sheet"></div>
        </section>
        <section class="view" id="v-battle" aria-label="Battle"></section>
        <section class="view" id="v-guide" aria-label="Field Guide"></section>
        <section class="view" id="v-station" aria-label="Field Station"></section>
        <section class="view" id="v-researcher" aria-label="Researcher"></section>
      </main>
      <nav class="tabbar" aria-label="Main">
        ${(['explore', 'battle', 'guide', 'station', 'researcher'] as View[]).map((v) => `<button data-act="tab" data-v="${v}" id="tab-${v}">${ICONS[v]}<span>${v === 'guide' ? 'Field Guide' : v[0].toUpperCase() + v.slice(1)}</span></button>`).join('')}
      </nav>
      <div id="modal"></div><div id="toast" role="status" aria-live="polite"></div><div id="ckbanner" role="status" aria-live="polite"></div><div id="start"></div>`;
    this.root.addEventListener('click', (e) => this.onClick(e));
    this.root.addEventListener('change', (e) => this.onChange(e));
    const canvas = this.root.querySelector<HTMLCanvasElement>('#map')!;
    this.renderer = new MapRenderer(canvas);
    this.renderer.onTap = (id) => { if (id) { this.select(id); } };
    this.renderer.onPan = () => { this.follow = false; };
    this.renderer.onCluster = (cl) => {
      // zoom in on a stack of signals; at max zoom, just select the first one
      if (this.renderer.zoom >= 17.6) { this.select(cl.ids[0]); return; }
      this.follow = false;
      this.renderer.cx = cl.wx; this.renderer.cy = cl.wy;
      this.renderer.zoom = Math.min(18, this.renderer.zoom + 1);
      this.refreshSignals();
      this.toast(`${cl.ids.length} signals here — zoomed in.`);
    };
    new ResizeObserver(() => { this.renderer.resize(); this.updateSheetHeight(); }).observe(canvas);
    matchMedia('(min-width: 760px)').addEventListener?.('change', () => { this.renderer.resize(); this.updateSheetHeight(); this.renderSheet(); });
    const loop = (t: number) => {
      if (this.view === 'explore' && document.visibilityState === 'visible') this.renderer.draw(t);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------------ start / modes
  showStart(scan: boolean) {
    const el = this.root.querySelector('#start')!;
    const has = (m: Mode) => !!this.save.profiles[m];
    el.innerHTML = `<div class="start" role="dialog" aria-label="Start"><div class="inner">
      <div class="hero">${heroLineup().map((id, i) => creatureSvg(id, { size: i === 1 ? 112 : 84, live: true })).join('')}</div>
      <h1>Fieldmarks</h1>
      <p class="tag">Places leave behind living impressions — <b>Lingerlings</b>. You are the field researcher who finds them, steadies them, and writes them into your Field Guide.</p>
      ${scan ? `<div class="note">The Field Scanner widget sent you here. Tap below to scan with a fresh location from this browser — or continue in Demo if location isn't allowed here.</div>` : ''}
      <button class="btn primary wide" data-act="start-live">${scan ? 'Scan with My Location' : has('live') ? 'Continue with My Location' : 'Use My Location'}<small>Your surroundings become the map</small></button>
      <button class="btn blue wide" data-act="start-demo">${has('demo') ? 'Continue Demo' : 'Play Demo'}<small>Fictional neighborhood, pretend walking, full chapter</small></button>
      <p class="fine">Location is requested only after you tap, used only while the game is open and visible, and kept in memory — never in saves, links or logs. No accounts, analytics or trackers. ${esc(openFreeMap.privacyNote)}</p>
      <p class="fine">Live and Demo progress are kept separate. Saves live in this browser; export a backup from Researcher.</p>
    </div></div>`;
  }

  async enterMode(mode: Mode) {
    if (this.mode === 'live' && mode !== 'live') this.loc.stop();
    this.mode = mode;
    this.p = ensureProfile(this.save, mode, this.now());
    pruneClaims(this.p, timeWindow(this.now()));
    this.save.lastMode = mode;
    void this.persist();
    this.root.querySelector('#start')!.innerHTML = '';
    this.source = mode === 'demo' ? demoSource : openFreeMap;
    this.tracker.reset();
    this.pos = null; this.cell = null; this.feats = []; this.habitat.clear(); this.signals = []; this.selected = null; this.follow = true;
    this.mapState = 'idle';
    (this.root.querySelector('#dpad') as HTMLElement).hidden = mode !== 'demo';
    if (mode === 'demo') this.setDemoPos();
    else { this.locMessage = ''; this.loc.start(); }
    this.renderAll();
    this.restock();
    if (this.p.battle?.outcome) { this.setView('battle'); void this.finishBattle(); }
    else if (this.p.battle) this.setView('battle');
    else this.setView('explore');
  }

  restock() {
    if (ensureRequests(this.p, localDay(this.now(), this.tz))) { void this.persist(); }
    const n = dailyRestock(this.p, this.now(), this.tz);
    if (n) { void this.persist(); setTimeout(() => this.toast(`Daily field supplies: +${n} Field Jars and +${DAILY_COINS} coins.`, { soft: true }), 600); this.renderTop(); }
    const ci = checkIn(this.p, localDay(this.now(), this.tz));
    if (ci) {
      void this.persist();
      this.renderTop();
      setTimeout(() => this.showCheckInBanner(ci.count, ci.reward, ci.broken), 900);
    }
  }

  /** A small banner that slides in at the top; never blocks play. Tap it for the full calendar. */
  private ckTimer = 0;
  showCheckInBanner(count: number, reward: Reward, broken: boolean) {
    const host = this.root.querySelector('#ckbanner');
    if (!host) return;
    sfx.levelUp();
    host.innerHTML = `<button class="ckb" data-act="checkin" data-n="${count}" data-b="${broken ? 1 : 0}" aria-label="Day ${count} check-in: ${esc(rewardText(reward))}. Open the streak calendar.">
      <i class="ic ic-spark ck-flame" aria-hidden="true"></i><span><b>Day ${count} check-in!</b><small>+ ${esc(rewardText(reward))}</small></span>
      <span class="ckb-dots" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i class="${i < Math.min(count, 7) ? 'on' : ''}"></i>`).join('')}</span></button>`;
    clearTimeout(this.ckTimer);
    this.ckTimer = window.setTimeout(() => { host.querySelector('.ckb')?.classList.add('out'); setTimeout(() => { host.innerHTML = ''; }, 400); }, 6500);
  }

  /** Seven-day calendar: the days behind you are stamped, today glows, the rest wait. */
  streakHtml(count: number): string {
    const week = Math.floor((Math.min(count, 7) - 1) / 7);
    return `<div class="streak-cal">${STREAK_REWARDS.map((r, i) => {
      const d = i + 1 + week * 7;
      const cls = d < Math.min(count, 7) ? 'done' : d === Math.min(count, 7) ? 'today' : '';
      const ic = r.gilded ? 'gilded' : r.jars ? 'jar' : r.residue ? 'residue' : 'coin';
      return `<span class="sday ${cls} ${i === 6 ? 'big' : ''}"><small>Day ${i + 1}${i === 6 && count > 7 ? '+' : ''}</small><i class="ic ic-${ic}" aria-hidden="true"></i><b>${esc(rewardText(r).split(' · ')[0])}</b>${cls === 'done' ? '<em aria-label="claimed">✓</em>' : ''}</span>`;
    }).join('')}</div>`;
  }

  showCheckIn(count: number, reward: Reward, broken: boolean) {
    sfx.levelUp();
    const best = this.p.streak?.best ?? count;
    this.modal(`<div class="checkin"><div class="exp-rays" aria-hidden="true"></div>
      <p class="ck-kicker">Daily check-in</p>
      <h2 class="ck-day"><i class="ic ic-spark ck-flame" aria-hidden="true"></i> Day ${count}</h2>
      <p class="muted">${broken ? 'Your streak restarted — welcome back! ' : ''}${count >= 7 ? 'A full week! Every day from now on pays the big reward.' : `Come back tomorrow for Day ${count + 1}. Best streak: ${best} days.`}</p>
      ${this.streakHtml(count)}
      <div class="ck-reward"><span>Today's gift</span><b>${esc(rewardText(reward))}</b></div>
      <button class="btn primary" data-act="close" style="width:100%">Thanks!</button></div>`);
  }

  setDemoPos() {
    const ll = demoLatLon(this.p.demoPos.x, this.p.demoPos.y);
    this.onFix(ll.lat, ll.lon, 5, this.now());
  }

  onLocation(status: string, message: string) {
    if (this.mode !== 'live') return;
    this.locMessage = message;
    const f = this.loc.fix;
    if (status === 'active' && f) this.onFix(f.lat, f.lon, f.accuracy, f.at);
    else this.renderBanner();
  }

  onFix(lat: number, lon: number, accuracy: number, at: number) {
    if (accuracy > UNUSABLE_ACCURACY_M && !this.pos) { this.renderBanner(); return; }
    if (accuracy > UNUSABLE_ACCURACY_M) { this.renderBanner(); return; }
    this.pos = { lat, lon, accuracy, at };
    const { cell, changed } = this.tracker.update(lat, lon, accuracy);
    this.cell = cell;
    if (changed) void this.loadMap();
    this.refreshSignals();
    if (this.follow) this.centerOnPlayer();
    this.renderBanner();
  }

  centerOnPlayer() {
    if (!this.pos) return;
    this.renderer.cx = lonToX(this.pos.lon);
    this.renderer.cy = latToY(this.pos.lat);
  }

  async loadMap() {
    if (!this.cell) return;
    const seq = ++this.mapLoadSeq;
    const cells = neighborhood(this.cell);
    const b0 = cellBounds(cells[0]), b8 = cellBounds(cells[8]);
    const bounds = { minX: lonToX(Math.min(b0.west, b8.west)), maxX: lonToX(Math.max(b0.east, b8.east)), minY: latToY(b8.north), maxY: latToY(b0.south) };
    const pad = (bounds.maxX - bounds.minX) * 0.25;
    bounds.minX -= pad; bounds.maxX += pad; bounds.minY -= pad; bounds.maxY += pad;
    this.mapState = 'loading';
    this.renderBanner();
    let feats: MapFeature[]; let ok = true;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 12_000);
    try {
      if ((window as any).__FM_FORCE_MAP_FAIL) throw new Error('forced');
      feats = await this.source.load(bounds, ctl.signal);
    } catch {
      ok = false;
      feats = await proceduralSource.load(bounds);
    } finally { clearTimeout(timer); }
    if (seq !== this.mapLoadSeq) return;
    this.feats = feats;
    this.mapState = ok ? 'ok' : 'failed';
    this.habitat.clear();
    for (const c of cells) this.habitat.set(cellKey(c), ok ? classifyCell(c, feats) : 'neutral');
    this.renderer.feats = feats;
    this.refreshSignals();
    this.renderBanner();
  }

  private icons = new Map<string, HTMLImageElement>();
  icon(id: string): HTMLImageElement {
    let im = this.icons.get(id);
    if (!im) { im = new Image(); im.src = mode3d.snap?.(id) ?? creatureDataUrl(id); this.icons.set(id, im); }
    return im;
  }

  refreshSignals() {
    if (!this.pos || !this.cell || !this.mode) { this.signals = []; this.renderSheet(); return; }
    this.signals = buildSignals({ lat: this.pos.lat, lon: this.pos.lon, cell: this.cell, now: this.now(), tzOffsetMin: this.tz, habitatOf: (k) => this.habitat.get(k) ?? 'neutral', profile: this.p });
    if (this.selected && !this.signals.find((s) => s.id === this.selected)) this.selected = null;
    for (const s of this.signals) if (s.chime && s.playable && !this.chimed.has(s.id)) { this.chimed.add(s.id); sfx.chimes(); { const lab = RARITY[SPECIES_BY_ID[s.speciesId].tier].label.toLowerCase(); this.toast(`♪ ♪ ♪ ${article(lab) === 'an' ? 'An' : 'A'} ${lab} signal is close: “${s.clue}”`, { soft: true }); } }
    const r = this.renderer;
    r.player = { x: lonToX(this.pos.lon), y: latToY(this.pos.lat), accPx: 0 };
    const mpu = 40075016.686 * Math.cos((this.pos.lat * Math.PI) / 180);
    r.metersPerUnit = mpu;
    const pxPerM = r.scale() / mpu;
    r.player.accPx = this.pos.accuracy * pxPerM;
    r.radiusPx = PLAY_RADIUS_M * pxPerM;
    r.reducedMotion = this.reducedMotion;
    r.signals = this.signals.map((s) => ({ id: s.id, x: lonToX(s.lon), y: latToY(s.lat), color: s.kind === 'chapter' ? '#ffd23d' : HAB_COLOR[s.habitat], selected: s.id === this.selected, playable: s.playable, chime: s.chime, known: !!this.p.guide[s.speciesId], icon: this.p.guide[s.speciesId] ? this.icon(s.speciesId) : null, variant: s.variant, rarity: SPECIES_BY_ID[s.speciesId].tier, pinned: s.kind === 'chapter' || s.id === this.selected }));
    r.phase = phaseOfHour(new Date().getHours());
    this.renderSheet();
  }

  tick() {
    if (!this.mode) return;
    const w = timeWindow(this.now());
    if (w !== this.lastWindow) { this.lastWindow = w; pruneClaims(this.p, w); this.refreshSignals(); this.toast('The hour turned — signals have shifted.', { soft: true }); }
    this.restock();
    this.renderKit();
    if (this.view === 'explore') { this.renderSheet(); this.renderBanner(); }
    if (this.view === 'station' && this.stationTab === 'juno' && !this.root.querySelector('#modal .panel')) this.renderStation();
    this.renderTop();
  }

  // ------------------------------------------------------------------ persistence
  persist() { return writeSave(this.save); }

  // ------------------------------------------------------------------ events
  onClick(e: Event) {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!t) return;
    const a = t.dataset.act!;
    if (t.getAttribute('aria-disabled') === 'true') { if (t.dataset.why) this.toast(t.dataset.why); return; }
    switch (a) {
      case 'start-live': sfx.tap(); void this.enterMode('live'); break;
      case 'start-demo': sfx.tap(); void this.enterMode('demo'); break;
      case 'tab': this.setView(t.dataset.v as View); break;
      case 'goal': if (this.p.chapter.step >= 7) { this.stationTab = 'hall'; this.setView('station'); break; } this.setView('explore'); this.sheetOpen = true; this.renderSheet(); break;
      case 'w-pick': this.openTeamPicker(t.dataset.id as WardenId); break;
      case 'w-toggle': this.toggleTeam(t.dataset.id!); break;
      case 'w-start': this.startDuel(); break;
      case 'd-act': this.duelAct({ kind: t.dataset.k as 'strike' | 'guard' | 'sig' | 'cheer' }); break;
      case 'd-swap': this.duelAct({ kind: 'swap', to: Number(t.dataset.i) }); break;
      case 'd-quit': this.forfeitDuel(); break;
      case 'w-hall': this.closeModal(); this.stationTab = 'hall'; this.setView('station'); break;
      case 'mute': this.save.settings.muted = !this.save.settings.muted; setMuted(this.save.settings.muted); void this.persist(); this.renderTop(); break;
      case 'recenter': this.follow = true; this.centerOnPlayer(); break;
      case 'zoom': this.renderer.zoom = Math.max(14.8, Math.min(18, this.renderer.zoom + Number(t.dataset.d))); this.refreshSignals(); break;
      case 'move': this.moveDemo(Number(t.dataset.dx), Number(t.dataset.dy)); break;
      case 'demohome': this.p.demoPos = { x: 0, y: 0 }; void this.persist(); this.follow = true; this.setDemoPos(); break;
      case 'sheet': this.sheetOpen = !this.sheetOpen; this.renderSheet(); break;
      case 'select': this.select(t.dataset.id!); break;
      case 'begin': void this.beginEncounter(t.dataset.id!); break;
      case 'survey': this.survey(); break;
      case 'retry-map': void this.loadMap(); break;
      case 'retry-loc': this.loc.stop(); this.loc.start(); this.renderBanner(); break;
      case 'to-demo': void this.enterMode('demo'); break;
      case 'to-live': void this.enterMode('live'); break;
      case 'act': void this.playerAct(t.dataset.id as AbilityId, Number(t.dataset.turn)); break;
      case 'comp': void this.companionAct(t.dataset.id!, Number(t.dataset.turn)); break;
      case 'leave': this.confirmLeave(); break;
      case 'leave-yes': void this.leaveBattle(); break;
      case 'close': this.closeModal(); break;
      case 'medal': this.doClaimMedal(t.dataset.id!); break;
      case 'checkin': { const st = this.p.streak; this.root.querySelector('#ckbanner')!.innerHTML = ''; if (st) this.showCheckIn(st.count, STREAK_REWARDS[Math.min(st.count, 7) - 1], t.dataset.b === '1'); break; }
      case 'pet': this.doPet(t.dataset.id!, t); break;
      case 'result-equip': this.doEquip(t.dataset.id!); this.closeModal(); this.setView('explore'); break;
      case 'result-map': this.closeModal(); this.setView('explore'); break;
      case 'result-guide': this.closeModal(); this.setView('guide'); this.openEntry(t.dataset.id!); break;
      case 'gfilter-h': this.guideFilter.hab = t.dataset.v as any; this.renderGuide(); break;
      case 'gfilter-s': this.guideFilter.state = t.dataset.v as any; this.renderGuide(); break;
      case 'gfilter-t': this.guideFilter.type = t.dataset.v as any; this.renderGuide(); break;
      case 'stab': this.stationTab = t.dataset.v as NpcId | 'hall' | 'sanctuary'; if (this.view !== 'station') this.setView('station'); else this.renderStation(); this.root.querySelector('#v-station')?.scrollTo({ top: 0 }); break;
      case 'quiz': this.doQuiz(Number(t.dataset.i), Number(t.dataset.c)); break;
      case 'heal': { const r = clinicHeal(this.p, this.now()); if (r.ok) { sfx.attune(); void this.persist(); this.toast('Dr. Mossby patches you up. HP full!'); this.renderStation(); } else this.toast(r.why!); break; }
      case 'checkup': this.doCare(() => checkup(this.p, t.dataset.id!, this.day(), this.msgs = [])); break;
      case 'treat-menu': this.openTreats(t.dataset.id!); break;
      case 'treat': this.closeModal(); this.doCare(() => giveTreat(this.p, t.dataset.id!, t.dataset.t as TreatId, this.msgs = [])); break;
      case 'care-all': this.careAll = !this.careAll; this.renderStation(); break;
      case 'exp-dest': this.openExpPicker(t.dataset.v as DestId); break;
      case 'exp-send': this.doSend(t.dataset.id!, t.dataset.v as DestId); break;
      case 'exp-claim': this.doClaim(Number(t.dataset.i)); break;
      case 'type-chart': this.openTypeChart(); break;
      case 'make-lead': { const id = t.dataset.id!; if (this.p.companions.includes(id)) { this.p.companions = [id, ...this.p.companions.filter((c) => c !== id)]; void this.persist(); sfx.tap(); this.toast(`${SPECIES_BY_ID[id].name} now leads — your battle type is ${TYPES[SPECIES_BY_ID[id].type].label}.`); this.renderResearcher(); } break; }
      case 'entry': this.openEntry(t.dataset.id!); if (t.dataset.scroll) setTimeout(() => this.root.querySelector('#modal .evo-row')?.scrollIntoView({ block: 'center' }), 30); break;
      case 'equip': this.doEquip(t.dataset.id!); break;
      case 'attr': if (spendAttr(this.p, t.dataset.id as Attr)) { sfx.attune(); void this.persist(); this.renderResearcher(); } break;
      case 'craft': { const r = craft(this.p, t.dataset.id as 'jar' | 'gilded'); if (r.ok) { sfx.attune(); void this.persist(); this.toast(t.dataset.id === 'jar' ? 'Crafted a Field Jar.' : 'Crafted a Gilded Jar.'); this.renderResearcher(); this.renderKit(); } else this.toast(r.why!); break; }
      case 'shop': this.openShop(); break;
      case 'lpage': this.lingerPage += Number(t.dataset.d); this.renderResearcher(); break;
      case 'rtab': this.researcherTab = t.dataset.v!; if (this.view !== 'researcher') this.setView('researcher'); else this.renderResearcher(); this.root.querySelector('#v-researcher')?.scrollTo({ top: 0 }); break;
      case 'shop-item': this.openShopItem(t.dataset.id as ShopHelpId); break;
      case 'coins-info': this.openCoinsInfo(); break;
      case 'evolve': this.evolveNow(t.dataset.id!); break;
      case 'req': this.openRequest(Number(t.dataset.i)); break;
      case 'evo-req': this.openEvoReq(t.dataset.id!, t.dataset.k as EvoKey); break;
      case 'evo-info': this.openEvoInfo(t.dataset.id); break;
      case 'evo-go': this.evoGo(t.dataset.id!, t.dataset.go!); break;
      case 'req-info': this.openRequestsInfo(); break;
      case 'req-go': this.requestGo(Number(t.dataset.i)); break;
      case 'buy': {
        const r = buy(this.p, t.dataset.id as ShopItem['id'], this.now(), this.tz);
        if (r.ok) { sfx.capture(); void this.persist(); const it = SHOP.find((s) => s.id === t.dataset.id)!; this.toast(`Bought: ${it.name}.`); this.openShop(); this.renderKit(); if (this.view === 'battle') this.renderBattle(); if (this.view === 'researcher') this.renderResearcher(); if (this.view === 'explore') this.renderSheet(); }
        else this.toast(r.why!);
        break;
      }
      case 'sell': {
        const n = t.dataset.id === 'all' ? this.p.residue : 1;
        const r = sellResidue(this.p, n);
        if (r.ok) { sfx.tap(); void this.persist(); this.toast(`Sold ${n} Residue for ${n * RESIDUE_SELL} coins.`); this.openShop(); this.renderKit(); } else this.toast(r.why!);
        break;
      }
      case 'unlock': if (unlock(this.p, t.dataset.id as AbilityId)) { sfx.levelUp(); void this.persist(); this.renderResearcher(); } break;
      case 'export': this.doExport(); break;
      case 'import': (this.root.querySelector('#importFile') as HTMLInputElement)?.click(); break;
      case 'three-d': this.set3d(t.dataset.v === 'on'); break;
      case 'motion': this.save.settings.reducedMotion = t.dataset.v as any; this.applyMotion(); void this.persist(); this.renderResearcher(); break;
      case 'reset-mode': this.confirmReset(); break;
      case 'reset-yes': this.doReset(); break;
    }
  }

  onChange(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.id === 'importFile' && t.files?.[0]) {
      const f = t.files[0];
      void f.text().then((txt) => this.doImport(txt));
      t.value = '';
    }
  }

  setView(v: View) {
    this.view = v;
    for (const id of ['explore', 'battle', 'guide', 'station', 'researcher']) {
      this.root.querySelector(`#v-${id}`)!.classList.toggle('active', id === v);
      const tb = this.root.querySelector(`#tab-${id}`)!;
      if (id === v) tb.setAttribute('aria-current', 'page'); else tb.removeAttribute('aria-current');
    }
    if (v === 'explore') { this.renderer.resize(); this.refreshSignals(); this.renderBanner(); }
    if (v === 'battle') this.renderBattle();
    if (v === 'guide') this.renderGuide();
    if (v === 'station') this.renderStation();
    if (v === 'researcher') this.renderResearcher();
    this.renderTop();
  }

  renderAll() { this.renderTop(); this.renderBanner(); this.renderSheet(); }

  medalKey: string | null = null;
  renderTop() {
    if (!this.mode) return;
    const b = this.root.querySelector('#modeBadge')!;
    this.renderKit();
    b.textContent = this.mode === 'demo' ? 'Demo' : 'Live';
    b.className = 'badge' + (this.mode === 'live' ? ' live' : '');
    this.root.querySelector('#goalText')!.textContent = stepInfo(this.p).goal;
    this.root.querySelector('#goalPill small')!.textContent = this.p.chapter.step >= 7 ? 'Chapter 2 · The Eleven Wardens' : 'Chapter 1 · The Quiet Signal';
    const m = this.root.querySelector('#muteBtn')!;
    m.textContent = this.save.settings.muted ? '🔇' : '🔊';
    m.setAttribute('aria-label', this.save.settings.muted ? 'Unmute sound' : 'Mute sound');
    m.setAttribute('aria-pressed', String(this.save.settings.muted));
    const bt = this.root.querySelector('#tab-battle')!;
    bt.querySelector('.dot')?.remove();
    if (this.p.battle || this.p.duel) bt.insertAdjacentHTML('beforeend', `<i class="dot" aria-label="${this.p.duel ? 'Duel' : 'Encounter'} in progress"></i>`);
    const stb = this.root.querySelector('#tab-station')!;
    stb.querySelector('.dot')?.remove();
    if (this.stationTodo().total) stb.insertAdjacentHTML('beforeend', '<i class="dot" aria-label="Something to do at the Field Station"></i>');
    const rb = this.root.querySelector('#tab-researcher');
    rb?.querySelector('.dot')?.remove();
    const ready = claimable(this.p);
    if (ready.length) rb?.insertAdjacentHTML('beforeend', '<i class="dot" aria-label="A medal is ready to claim"></i>');
    const key = this.mode + ':' + ready.map((m) => m.id + claimedTier(this.p, m.id)).join(',');
    if (this.medalKey !== null && key !== this.medalKey && this.medalKey.startsWith(this.mode + ':') && ready.length) {
      const fresh = ready.find((m) => !this.medalKey!.includes(m.id + claimedTier(this.p, m.id)));
      if (fresh && Date.now() > this.toastUntil && this.researcherTab !== 'medals') this.toast(`Medal ready: ${fresh.name} (${TIER_NAME[claimedTier(this.p, fresh.id) + 1]}) — claim it in Researcher → Medals.`);
    }
    this.medalKey = key;
    this.root.querySelector('#attrib')!.innerHTML = this.mapState === 'failed' ? proceduralSource.attributionHtml : this.source.attributionHtml;
  }

  renderKit() {
    const el = this.root.querySelector('#kitPill');
    if (!el || !this.p) return;
    const ap = currentAp(this.p, this.now());
    const jars = this.p.battle ? (this.p.battle.jars ?? this.p.jars) : this.p.jars;
    el.innerHTML = `<span><i class="ic ic-ap" aria-hidden="true"></i> <b>${ap}</b><small>/${apMax(this.p)}</small></span><span><i class="ic ic-jar" aria-hidden="true"></i> <b>${jars}</b></span><span class="coins"><i class="ic ic-coin" aria-hidden="true"></i> <b>${this.p.coins}</b></span>`;
    el.setAttribute('aria-label', `${ap} of ${apMax(this.p)} Action Points, ${jars} Field Jars, ${this.p.coins} coins. Open the shop.`);
  }

  renderBanner() {
    const el = this.root.querySelector('#banner');
    if (!el || !this.mode) return;
    const notes: string[] = [];
    if (this.mode === 'demo') notes.push(`<div class="note"><b>Demo mode</b> · Marrow Bend is fictional. Use the arrows to pretend-walk.</div>`);
    if (this.mode === 'live') {
      const st = this.loc.status;
      if (st === 'denied') notes.push(`<div class="note bad"><b>Location permission denied.</b> To play with your surroundings, allow location, then retry. ${locationHelp()} Or play Demo.<div class="row"><button class="btn" data-act="retry-loc">Retry</button><button class="btn blue" data-act="to-demo">Play Demo</button></div></div>`);
      else if (st === 'insecure' || st === 'unsupported') notes.push(`<div class="note bad">${esc(this.locMessage)} <button class="btn blue" data-act="to-demo">Play Demo</button></div>`);
      else if (!this.pos) {
        const fx = this.loc.fix;
        if (fx && fx.accuracy > UNUSABLE_ACCURACY_M) notes.push(`<div class="note warn"><b>Location too imprecise</b> (±${fmtDist(fx.accuracy)}). Move near a window or wait a moment.<div class="row"><button class="btn" data-act="retry-loc">Retry</button><button class="btn blue" data-act="to-demo">Play Demo</button></div></div>`);
        else if (st === 'timeout' || st === 'unavailable') notes.push(`<div class="note warn">${esc(this.locMessage || 'Waiting for a location fix…')}<div class="row"><button class="btn" data-act="retry-loc">Retry</button><button class="btn blue" data-act="to-demo">Play Demo</button></div></div>`);
        else notes.push(`<div class="note">Finding you… <span class="muted">(allow location when asked)</span></div>`);
      } else {
        const q = this.loc.quality();
        if (q === 'stale') notes.push(`<div class="note warn">Last fix ${Math.round((this.now() - this.pos.at) / 60000)} min ago — waiting for an update. Signals stay playable.</div>`);
        else if (this.pos.accuracy > POOR_ACCURACY_M) notes.push(`<div class="note warn">GPS accuracy ±${fmtDist(this.pos.accuracy)}. Signals within ${PLAY_RADIUS_M} m stay playable; your area won't shift until accuracy improves.</div>`);
      }
    }
    if (this.mapState === 'loading') notes.push(`<div class="note">Sketching the neighborhood…</div>`);
    if (this.mapState === 'failed') notes.push(`<div class="note warn"><b>Procedural area view</b> — map tiles couldn't load, so this is a sketch, not your real streets. Every signal is still playable.<div class="row"><button class="btn" data-act="retry-map">Retry map</button></div></div>`);
    el.innerHTML = notes.join('');
    this.renderTop();
  }

  updateSheetHeight() {
    const s = this.root.querySelector<HTMLElement>('#sheet');
    if (!s) return;
    const wide = matchMedia('(min-width: 760px)').matches;
    this.root.querySelector<HTMLElement>('#v-explore')!.style.setProperty('--sheet-h', wide ? '0px' : s.offsetHeight + 'px');
    if (this.renderer) this.renderer.offsetY = wide ? 0 : -s.offsetHeight / 2 + 20;
  }

  signalName(s: Signal) {
    return this.p.guide[s.speciesId] ? SPECIES_BY_ID[s.speciesId].name : s.kind === 'chapter' ? 'Chapter signal' : 'Unidentified signal';
  }

  renderSheet() {
    const el = this.root.querySelector('#sheet');
    if (!el || !this.mode) return;
    const info = stepInfo(this.p);
    const now = this.now();
    const hp = currentHp(this.p, now);
    const recovering = now < this.p.recoverUntil;
    const cd = Math.max(0, this.p.lastSurveyAt + surveyCooldownMs(this.p) - now);
    const sel = this.signals.find((s) => s.id === this.selected);
    let html = `<button class="grab" data-act="sheet" aria-expanded="${this.sheetOpen}" aria-label="${this.sheetOpen ? 'Collapse' : 'Expand'} signal list"></button>`;
    html += `<div class="row between"><div><b>${esc(info.title)}</b><div class="muted" style="font-size:13px">${esc(info.hint)}</div></div></div>`;
    if (this.sheetOpen) {
      if (matchMedia('(min-width: 760px)').matches) html += this.requestsHtml(true);
      else if (this.p.requests) { const st = this.p.requests; const n = st.done.filter(Boolean).length; html += `<button class="req-pill" data-act="rtab" data-v="goals"><i class="ic ic-requests" aria-hidden="true"></i> Daily Requests <b>${n}/3</b>${st.bonus ? ' · bonus earned' : ''} <span aria-hidden="true">›</span></button>`; }
    }
    if (this.sheetOpen) {
      if (sel) {
        const known = !!this.p.guide[sel.speciesId];
        const cost = encounterCost(sel.speciesId, sel.lead);
        const ap = currentAp(this.p, now);
        const apOk = ap >= cost;
        const tier = SPECIES_BY_ID[sel.speciesId].tier;
        const can = sel.playable && !recovering && !this.p.battle && apOk;
        const why = recovering ? 'Catching your breath…' : !apOk ? `Needs ${cost} AP — next AP in ${fmtClock(msToNextAp(this.p, now))}` : 'Out of reach';
        html += `<div class="card" style="margin:8px 0" id="sigDetail">
          <div class="detail"><div class="portrait h-bg-${sel.habitat}">${creatureSvg(sel.speciesId, { silhouette: !known, variant: known && sel.variant })}</div>
          <div><h2 style="font-size:18px">${esc(this.signalName(sel))}${sel.variant ? ' <span class="gleam-tag inline">✦</span>' : ''}</h2>
            <div class="row" style="flex-wrap:wrap"><span class="chip h-${sel.habitat}">${HABITAT_LABEL[sel.habitat]}</span><span class="stars" aria-label="Difficulty ${sel.difficulty} of 3">${stars(sel.difficulty)}</span>${rarityChip(tier, sel.speciesId)}</div>
            <div class="muted" style="font-size:13px">${sel.kind === 'chapter' ? 'Right beside you' : `≈ ${fmtDist(sel.distance)} away · ${sel.playable ? 'within reach from here' : 'out of reach'}`}</div></div></div>
          <p style="margin:4px 0 8px"><i>“${esc(sel.clue)}”</i></p>
          ${this.p.battle ? '<p class="muted">Finish your current encounter first.</p>' : ''}
          <button class="btn primary wide" data-act="begin" data-id="${sel.id}" ${can ? '' : `aria-disabled="true" data-why="${why}"`}>${recovering ? `Catching your breath… ${Math.ceil((this.p.recoverUntil - now) / 1000)}s` : !apOk ? `Need ${cost} AP · next in ${fmtClock(msToNextAp(this.p, now))}` : `Begin encounter · ${cost ? `<i class="ic ic-ap" aria-hidden="true"></i>${cost} AP` : 'free'}`}</button>
          ${tier >= 3 && SPECIES_BY_ID[sel.speciesId].escapeAfter ? `<p class="fine"><b>${RARITY[tier].label}:</b> it will slip away after ${SPECIES_BY_ID[sel.speciesId].escapeAfter} turns. Bring jars and a plan.</p>` : ''}
          <p class="fine">Signals are impressions, not destinations — play them from wherever you're standing safely.</p></div>`;
      }
      html += `<ul class="list" aria-label="Nearby signals">` + (this.signals.length ? this.signals.slice(0, 8).map((s) => `<li><button class="sig" data-act="select" data-id="${s.id}" aria-pressed="${s.id === this.selected}">
          <span class="swatch" style="background:${s.kind === 'chapter' ? '#ffd23d' : HAB_COLOR[s.habitat]}">${this.p.guide[s.speciesId] ? creatureSvg(s.speciesId, { size: 30, shadow: false, variant: s.variant }) : '?'}</span>
          <span class="t"><b>${esc(this.signalName(s))}${s.chime ? ' ♪' : ''}${s.variant ? ' <span class="gleam-tag inline">✦</span>' : ''}</b><small>${s.kind === 'chapter' ? 'beside you' : '≈ ' + fmtDist(s.distance)} · ${esc(s.clue)}</small></span>
          <span class="col-r"><span class="stars" aria-label="Difficulty ${s.difficulty}">${stars(s.difficulty)}</span>${SPECIES_BY_ID[s.speciesId].tier >= 2 ? rarityChip(SPECIES_BY_ID[s.speciesId].tier) : ''}</span></button></li>`).join('')
        : `<li class="muted">${this.pos ? 'No signals right now.' : 'Signals appear once you have a position.'}</li>`) + `</ul>`;
      html += `<div class="row" style="margin-top:8px"><button class="btn wide" data-act="survey" ${!this.pos || cd > 0 ? `aria-disabled="true" data-why="${!this.pos ? 'Needs a position' : 'Survey recharging'}"` : ''}>Survey here${cd > 0 ? ` · ${Math.ceil(cd / 1000)}s` : ''}<small>Stand still and listen for a new lead</small></button></div>`;
      const apNow = currentAp(this.p, now);
      html += `<div class="kitline" aria-label="Field kit"><span><i class="ic ic-ap" aria-hidden="true"></i> AP <b>${apNow}</b>/${apMax(this.p)}${apNow < apMax(this.p) ? ` <small>+1 in ${fmtClock(msToNextAp(this.p, now))}</small>` : ''}</span><span><i class="ic ic-jar" aria-hidden="true"></i> <b>${this.p.jars}</b> jars</span>${this.p.gilded ? `<span><i class="ic ic-gilded" aria-hidden="true"></i> <b>${this.p.gilded}</b> gilded</span>` : ''}<span><i class="ic ic-residue" aria-hidden="true"></i> <b>${this.p.residue}</b> residue</span><span><i class="ic ic-coin" aria-hidden="true"></i> <b>${this.p.coins}</b></span><button class="linkbtn" data-act="shop"><i class="ic ic-shop" aria-hidden="true"></i> Shop</button></div>`;
      if (this.p.jars === 0 && !this.p.gilded) html += `<p class="note warn" style="margin:6px 0">Out of Field Jars. <b>Disperse</b> Lingerlings for Residue and craft jars in Researcher (${JAR_COST} Residue each), buy them in the <button class="linkbtn" data-act="shop"><i class="ic ic-shop" aria-hidden="true"></i> Shop</button>, or wait for tomorrow's restock (+${DAILY_JARS}).</p>`;
      html += `<p class="fine">HP ${hp}/${maxHp(this.p)}${recovering ? ' · recovering' : ''} · Lv ${this.p.level}${this.p.skillPoints ? ` · <b>${this.p.skillPoints} skill point${this.p.skillPoints > 1 ? 's' : ''}</b> to spend in Researcher` : ''}</p>`;
    }
    el.innerHTML = html;
    this.updateSheetHeight();
  }

  select(id: string) {
    sfx.tap();
    this.selected = id;
    this.sheetOpen = true;
    const s = this.signals.find((x) => x.id === id);
    if (s?.chime) sfx.chimes();
    this.refreshSignals();
    this.root.querySelector('#sigDetail')?.scrollIntoView({ block: 'nearest' });
  }

  moveDemo(dx: number, dy: number) {
    if (this.mode !== 'demo') return;
    const step = 40;
    this.p.demoPos = { x: Math.max(-1300, Math.min(1300, this.p.demoPos.x + dx * step)), y: Math.max(-1300, Math.min(1300, this.p.demoPos.y + dy * step)) };
    void this.persist();
    this.follow = true;
    this.setDemoPos();
  }

  survey() {
    if (!this.cell || !this.pos) return;
    const now = this.now();
    if (now < this.p.lastSurveyAt + surveyCooldownMs(this.p)) return;
    const rec = makeSurvey(this.p, this.cell, now, this.tz, this.habitat.get(cellKey(this.cell)) ?? 'neutral');
    const clue = onSurvey(this.p);
    const reqMsgs: string[] = [];
    trackSurvey(this.p, reqMsgs);
    if (reqMsgs.length) setTimeout(() => this.toast(reqMsgs.join(' '), { soft: true }), 2600);
    void this.persist();
    sfx.attune();
    this.refreshSignals();
    const s = this.signals.find((x) => x.kind === 'survey' && x.speciesId === rec.speciesId);
    if (s) this.selected = s.id;
    this.renderTop();
    this.refreshSignals();
    // toast last, so a rare-signal chime from the refresh can't hide the clue
    this.toast(clue ? `Clue: ${clue}` : 'You hold still and listen… a new lead resolves nearby.');
  }

  // ------------------------------------------------------------------ battle
  async beginEncounter(id: string) {
    const s = this.signals.find((x) => x.id === id);
    if (!s || this.p.battle || !s.playable) return;
    const now = this.now();
    if (now < this.p.recoverUntil) return;
    const hp = currentHp(this.p, now);
    const cost = encounterCost(s.speciesId, s.lead);
    if (!spendAp(this.p, cost, now)) { this.toast(`Not enough AP. Next AP in ${fmtClock(msToNextAp(this.p, now))}.`); return; }
    observe(this.p, s.speciesId, now);
    this.p.battle = createBattle({ key: s.key, speciesId: s.speciesId, difficulty: s.difficulty, guided: s.guided, lead: s.lead, variant: s.variant, player: snapshot(this.p), companions: this.p.companions, nonce: this.p.nonce, hp: Math.max(1, hp), jars: this.p.jars, gilded: this.p.gilded });
    this.p.hp = hp; this.p.hpAt = now;
    await this.persist();
    sfx.tap();
    this.setView('battle');
    const tier = SPECIES_BY_ID[s.speciesId].tier;
    if ((tier >= 3 && tier !== 4) || s.variant) this.rareSplash(s.speciesId, tier, s.variant, !!this.p.guide[s.speciesId] && this.p.guide[s.speciesId].seen > 1);
  }

  /** Full-screen "A RARE LINGERLING APPEARS!" moment. Tap to skip. */
  rareSplash(id: string, tier: number, gleaming: boolean, known: boolean) {
    const label = gleaming && tier < 3 ? 'A GLEAMING LINGERLING' : tier === 6 ? 'A LEGENDARY LINGERLING' : tier === 5 ? 'AN ULTRA RARE LINGERLING' : 'A RARE LINGERLING';
    const el = document.createElement('div');
    el.className = `splash t${gleaming && tier < 3 ? 'g' : tier}`;
    el.setAttribute('role', 'alert');
    el.innerHTML = `<div class="splash-rays"></div><div class="splash-art">${creatureSvg(id, { size: 180, silhouette: !known, variant: gleaming, aura: true, live: true })}</div><div class="splash-text"><small>${label}</small><b>APPEARS!</b></div><p class="splash-hint">Tap to begin</p>`;
    const done = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
    el.addEventListener('click', done);
    this.root.appendChild(el);
    tier >= 5 ? sfx.levelUp() : sfx.chimes();
    setTimeout(done, this.reducedMotion ? 1200 : 2600);
  }

  levelBanner(): string {
    const colors = ['#ff8a3d', '#ffd25a', '#5fd16a', '#33b6e0', '#b07cff', '#ff5a8a'];
    return `<div class="levelup" role="status"><div class="confetti" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i style="left:${(i * 41) % 100}%;background:${colors[i % 6]};animation-delay:${(i % 8) * 0.08}s;--r:${(i * 67) % 360}deg"></i>`).join('')}</div>
      <div class="ribbon"><span>LEVEL ${this.p.level}!</span></div>
      <p class="levelup-sub"><i class="ic ic-spark" aria-hidden="true"></i> +1 skill point · <i class="ic ic-ap" aria-hidden="true"></i> AP refilled · <i class="ic ic-jar" aria-hidden="true"></i> +1 jar · <i class="ic ic-coin" aria-hidden="true"></i> +25</p></div>`;
  }

  /** Chapter 1 ending scene. */
  showEnding(b: BattleState, r: BattleResult) {
    const p = this.p;
    const cataloged = SPECIES.filter((s) => p.guide[s.id]?.state === 'cataloged').length;
    const lines = [
      'The last departure pulls away into the dark.',
      'Its windows go out one by one — every night it carried, settling back into the city.',
      'The signals you steadied are quieter now. Not gone. Never gone.',
      'Somewhere, a porch light is still on for someone.',
    ];
    sfx.capture(); setTimeout(() => sfx.levelUp(), 900);
    this.modal(`<div class="ending">
      <div class="ending-stage">${backdropSvg('transit', 'night')}<div class="ending-train">${creatureSvg('midnight-terminus', { size: 200, aura: true })}</div>
        <div class="confetti" aria-hidden="true">${Array.from({ length: 30 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#ffd27a', '#fff6c2', '#ffb347'][i % 3]};animation-delay:${1 + (i % 10) * 0.12}s;--r:${(i * 53) % 360}deg"></i>`).join('')}</div></div>
      ${lines.map((l, i) => `<p class="hand ending-line" style="animation-delay:${0.8 + i * 0.9}s">${esc(l)}</p>`).join('')}
      <div class="ending-title" style="animation-delay:${0.8 + lines.length * 0.9}s"><small>Chapter 1</small><b>The Quiet Signal</b><span>Complete</span></div>
      <div class="ending-stats" style="animation-delay:${1.2 + lines.length * 0.9}s">
        <div><b>${cataloged}</b><small>cataloged</small></div><div><b>${p.totals.captures}</b><small>captures</small></div><div><b>${p.level}</b><small>level</small></div><div><b>${p.totals.evolutions ?? 0}</b><small>evolutions</small></div></div>
      <div class="ending-rewards" style="animation-delay:${1.4 + lines.length * 0.9}s">${r.messages.map((m) => `<p><i class="ic ic-note" aria-hidden="true"></i> ${esc(m)}</p>`).join('')}</div>
      <button class="btn primary wide" data-act="result-map" style="animation-delay:${1.6 + lines.length * 0.9}s">Keep exploring</button>
      <p class="fine" style="text-align:center">Rare Lingerlings still leave clues in the Field Guide. Legendaries wait for the right night.</p></div>`);
    void b;
  }

  async playerAct(id: AbilityId, turn: number) {
    const b = this.p.battle;
    if (!b || this.busy || b.turn !== turn || b.outcome) return; // double-tap / stale-tap guard
    this.busy = true;
    const prevIntent = intentAt(b);
    const isBind = id === 'bind' || id === 'bind-gilded';
    const odds = Math.min(0.95, captureOdds(b).p + (id === 'bind-gilded' ? 0.15 : 0));
    const res = act(b, id);
    if (res.state === b) { this.busy = false; this.toast(res.events[0]?.text ?? ''); return; }
    this.p.battle = res.state;
    await this.persist(); // saved before any animation, so a reload can never lose or repeat the turn
    const o = res.state.outcome;
    const enemy = o === 'captured' || o === 'dispersed' ? null
      : b.lull ? 'lull' : b.spent ? null
      : b.interrupt && (prevIntent.kind === 'charge' || prevIntent.kind === 'release') ? 'interrupted'
      : prevIntent.kind;
    if (isBind && !this.reducedMotion) await this.playJar(o === 'captured', odds, id === 'bind-gilded');
    else this.playEvents(res.events, id);
    this.fx = { action: id, enemy };
    this.renderBattle(res.events);
    if (res.state.outcome) await this.finishBattle();
    setTimeout(() => { this.busy = false; }, this.reducedMotion ? 50 : 300);
  }

  async companionAct(cid: string, turn: number) {
    const b = this.p.battle;
    if (!b || this.busy || b.turn !== turn) return;
    const res = useCompanion(b, cid);
    if (res.state === b) { this.toast(res.events[0]?.text ?? ''); return; }
    this.p.battle = res.state;
    await this.persist();
    sfx.attune();
    this.fx = { companion: cid };
    this.renderBattle(res.events);
  }

  /** Capture-jar sequence on the current stage: throw, swirl in, wobble, then seal or pop. */
  async playJar(success: boolean, odds: number, gilded: boolean) {
    const stage = this.root.querySelector<HTMLElement>('#arena .stage');
    const art = stage?.querySelector<HTMLElement>('.art');
    if (!stage || !art) return;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const wobbles = success ? 3 : odds >= 0.6 ? 2 : odds >= 0.3 ? 1 : 0;
    const jar = document.createElement('div');
    jar.className = 'jarfx' + (gilded ? ' gilded' : '');
    jar.innerHTML = `<div class="jar-body">${jarSvg(gilded)}</div><div class="jar-swirl"></div>`;
    stage.appendChild(jar);
    sfx.tap();
    await wait(480);
    art.classList.add('sucked');
    jar.classList.add('catch');
    sfx.attune();
    await wait(520);
    for (let i = 0; i < wobbles; i++) {
      jar.classList.remove('wobble'); void jar.offsetWidth; jar.classList.add('wobble');
      sfx.tap();
      await wait(620);
    }
    if (success) {
      jar.classList.add('sealed');
      sfx.capture();
      await wait(800);
    } else {
      jar.classList.add('pop');
      art.classList.remove('sucked');
      art.classList.add('popout');
      sfx.fail();
      await wait(560);
    }
  }

  playEvents(ev: BattleEvent[], id: AbilityId) {
    if (id === 'probe' || id === 'focused-strike') sfx.probe();
    if (id === 'brace' || id === 'hold-fast') sfx.brace();
    if (id === 'attune') sfx.attune();
    if (ev.some((e) => e.type === 'player-hit')) setTimeout(() => sfx.hurt(), 180);
    if (ev.some((e) => e.type === 'capture')) sfx.capture();
    if (ev.some((e) => e.type === 'fail')) sfx.fail();
  }

  confirmLeave() {
    this.modal(`<h2>Leave this encounter?</h2><p>The signal stays where it is and you can try again. Progress inside this encounter is lost.</p>
      <div class="row"><button class="btn primary" data-act="leave-yes">Leave</button><button class="btn" data-act="close">Stay</button></div>`);
  }

  async leaveBattle() {
    this.closeModal();
    if (!this.p.battle) return;
    this.p.battle = flee(this.p.battle);
    await this.finishBattle(true);
  }

  async finishBattle(quiet = false) {
    const b = this.p.battle;
    if (!b || !b.outcome) return;
    this.lastBattle = b;
    const r = resolveBattle(this.p, b, this.now(), timeWindow(this.now()));
    await this.persist();
    if (r.levels) setTimeout(() => sfx.levelUp(), 600);
    this.refreshSignals();
    this.renderTop();
    if (quiet) { this.setView('explore'); if (r.messages.length) this.toast(r.messages.join(' ')); return; }
    const ending = r.messages.some((m) => m.startsWith('Chapter complete'));
    setTimeout(() => (ending ? this.showEnding(b, r) : this.showResult(b, r)), this.reducedMotion ? 50 : 900);
  }

  showResult(b: BattleState, r: BattleResult) {
    const sp = bSpecies(b);
    const g = this.p.guide[sp.id];
    if (b.outcome === 'captured') {
      const canEquip = !this.p.companions.includes(sp.id) && this.p.companions.length < 2;
      this.modal(`${r.levels ? this.levelBanner() : ''}<div class="result-hero h-bg-${sp.habitat}">${creatureSvg(sp.id, { variant: !!b.variant, size: 120, live: true })}<div class="burst" aria-hidden="true"><b></b><b></b>${'<i></i>'.repeat(10)}</div></div><div class="detail" style="grid-template-columns:1fr"><div><h2>${r.newCatalog ? 'Cataloged!' : 'Bound again'}${b.variant ? ' <span class="gleam-tag inline">✦ Gleaming</span>' : ''}</h2><b>${esc(sp.name)}</b><div class="muted">${r.duplicate ? `Research credit · ${g.captures} captured` : 'New Field Guide entry'}</div></div></div>
        <p><b>+${r.xp} XP</b>${r.coins ? ` · <b>+${r.coins} <i class="ic ic-coin" aria-hidden="true"></i></b>` : ''}${r.levels ? ` · <b>Level up!</b> You are level ${this.p.level} with ${this.p.skillPoints} skill point${this.p.skillPoints === 1 ? '' : 's'} to spend.` : ''}</p>
        <div class="bar xp" aria-label="XP"><i style="width:${(100 * this.p.xp) / xpToNext(this.p.level)}%"></i></div>
        <p class="muted">Companion ability — <b>${esc(sp.companion.name)}</b>: ${esc(sp.companion.text)}</p>
        ${r.alreadyClaimed ? '<p class="muted">This signal was already recorded — no duplicate reward.</p>' : ''}
        ${r.messages.map((m) => `<p><i class="ic ic-note" aria-hidden="true"></i> ${esc(m)}</p>`).join('')}
        <div style="display:grid;gap:8px">
          ${canEquip ? `<button class="btn primary wide" data-act="result-equip" data-id="${sp.id}">Equip ${esc(sp.name)} as companion</button>` : ''}
          <button class="btn wide" data-act="result-guide" data-id="${sp.id}">View Field Guide entry</button>
          <button class="btn blue wide" data-act="result-map">Back to the map</button></div>`);
    } else {
      const title = { defeated: 'Overwhelmed', dispersed: 'Dispersed', escaped: 'It slipped away', fled: 'You stepped back' }[b.outcome as string] ?? 'Encounter over';
      const body = b.outcome === 'defeated' ? `The ${esc(sp.name)} scattered your focus. It hasn't gone anywhere.`
        : b.outcome === 'dispersed' ? `You let the ${esc(sp.name)} go. It left Residue behind${r.xp ? ` (+${r.xp} XP, +${r.coins} coins)` : ''}.`
        : b.outcome === 'escaped' ? `The ${esc(sp.name)} faded before you could bind it. That signal is gone.`
        : 'The signal lingers. You can return any time (the AP you spent is used).';
      this.modal(`${r.levels ? this.levelBanner() : ''}<div class="result-hero h-bg-${sp.habitat}" style="height:110px">${creatureSvg(sp.id, { variant: !!b.variant, size: 90, silhouette: b.outcome === 'escaped' && !this.p.guide[sp.id] })}</div><h2>${title}</h2>
        <p>${body}</p>
        ${r.messages.map((m) => `<p><i class="ic ic-note" aria-hidden="true"></i> ${esc(m)}</p>`).join('')}
        <p class="muted">Tip: ${esc(sp.behavior)}</p>
        <button class="btn blue wide" data-act="result-map">Back to the map</button>`);
    }
  }

  renderBattle(events: BattleEvent[] = []) {
    const el = this.root.querySelector('#v-battle')!;
    const b = this.p?.battle;
    if (!b && this.p?.duel) { this.renderDuel(); return; }
    if (!b) {
      el.innerHTML = `<div class="card"><h2>No active encounter</h2><p>Tap a signal on the map, then <b>Begin encounter</b>. Encounters save every turn, so you can close the app and pick up exactly where you left off.</p><div class="row" style="gap:8px"><button class="btn blue" data-act="tab" data-v="explore">Go to the map</button><button class="btn" data-act="w-hall">Duel a Warden</button></div></div>`;
      return;
    }
    const sp = bSpecies(b);
    const odds = captureOdds(b);
    const it = intentAt(b);
    const depth = forecastDepth(b);
    const fluxPct = (100 * b.flux) / b.maxFlux;
    const anim = b.outcome === 'captured' ? 'anim-capture' : events.some((e) => e.type === 'hit') ? 'anim-hit' : (it.kind === 'charge' || it.kind === 'release') ? 'anim-charge' : 'anim-idle';
    const hitAmt = events.find((e) => e.type === 'hit')?.amount;
    const fx = this.reducedMotion ? null : this.fx;
    this.fx = null;
    const blocked = events.some((e) => e.type === 'block' || e.type === 'shield');
    const playerFx = !fx?.action ? '' : ({
      probe: '<div class="fx fx-beam"></div>', 'focused-strike': '<div class="fx fx-beam big"></div>',
      brace: `<div class="fx fx-shield ${blocked ? 'held' : 'hit'}"></div>`, 'hold-fast': '<div class="fx fx-shield held big"></div>',
      attune: '<div class="fx fx-rings"><i></i><i></i><i></i></div>', 'read-timing': '<div class="fx fx-rings blue"><i></i><i></i><i></i></div>',
      disperse: `<div class="fx fx-disperse">${'<i></i>'.repeat(12)}</div>`,
    } as Record<string, string>)[fx.action] ?? '';
    const enemyFx = !fx?.enemy ? '' : ({
      strike: '<div class="fx fx-slash e"><i></i><i></i><i></i></div>',
      release: '<div class="fx fx-shock e"><i></i><i></i></div>',
      drain: `<div class="fx fx-drain e">${'<i></i>'.repeat(8)}</div>`,
      surge: `<div class="fx fx-motes e">${'<i></i>'.repeat(10)}</div>`, gather: `<div class="fx fx-motes gold e">${'<i></i>'.repeat(10)}</div>`,
      charge: `<div class="fx fx-charge e">${'<i></i>'.repeat(8)}</div>`, flicker: '<div class="fx fx-ghost e"></div>',
      interrupted: '<div class="fx fx-interrupt e">✕</div>', lull: '<div class="fx fx-zzz e">z z z</div>',
    } as Record<string, string>)[fx.enemy] ?? '';
    const compFx = fx?.companion ? `<div class="fx fx-companion">${creatureSvg(fx.companion, { size: 64, flat: true })}<b>${esc(SPECIES_BY_ID[fx.companion].companion.name)}</b></div>` : '';
    const charging = !b.outcome && intentAt(b).kind === 'release' ? `<div class="fx fx-charging">${'<i></i>'.repeat(6)}</div>` : '';
    const fxHtml = playerFx + enemyFx + compFx + (this.reducedMotion ? '' : charging);
    const shake = fx?.enemy === 'release' ? 'shake-big' : fx?.enemy === 'strike' ? 'shake' : '';
    const ph = events.find((e) => e.type === 'player-hit');
    const statuses = [
      b.exposed && '<span class="chip" style="color:var(--good)">Exposed +15%</span>',
      b.flicker && '<span class="chip">Flickering</span>',
      b.spent && '<span class="chip">Spent</span>',
      b.lull && '<span class="chip">Lulled</span>',
      turnsLeft(b) !== null && `<span class="chip" style="color:${(turnsLeft(b) ?? 9) <= 3 ? 'var(--bad)' : 'var(--accent2)'}">Escapes in ${turnsLeft(b)} turn${turnsLeft(b) === 1 ? '' : 's'}</span>`,
      rarityChip(sp.tier, sp.id),
    ].filter(Boolean).join('');
    const pstat = [
      b.shield && `<span class="chip">Shield ${b.shield}</span>`, b.decoy && '<span class="chip">Decoy</span>', b.slick && '<span class="chip">Slick Shield ready</span>',
      b.jolt && '<span class="chip">Jolt</span>', b.interrupt && '<span class="chip">Walk Signal ready</span>', b.tollCharged && '<span class="chip">Toll charging</span>',
    ].filter(Boolean).join('');
    const intentText = (x: Intent) => {
      const m = Math.round(x.power * (1 + 0.25 * (b.difficulty - 1)));
      switch (x.kind) {
        case 'strike': return `${x.label} — hits for ~${m}`;
        case 'charge': return `${x.label} — next move is heavy. Brace or interrupt.`;
        case 'release': return `${x.label} — heavy hit ~${m}. Brace now!`;
        case 'drain': return `${x.label} — drains ${x.power} Focus`;
        case 'surge': case 'gather': return `${x.label} — regains ${x.power}% Flux`;
        case 'flicker': return `${x.label} — Probes graze next turn`;
      }
    };
    const abil = b.player.unlocked;
    const order: AbilityId[] = ['probe', 'brace', 'attune', 'bind', 'bind-gilded', 'disperse', 'focused-strike', 'read-timing', 'hold-fast'];
    el.innerHTML = `
      <div class="battle-grid"><div class="bcol">
      <div class="arena ${anim} ${shake}" id="arena">
        <div class="stage">${backdropSvg(sp.habitat, phaseOfHour(new Date().getHours()))}<div class="art">${b.outcome === 'captured' && !this.reducedMotion ? `<div class="sealed-jar">${jarSvg(fx?.action === 'bind-gilded')}</div>` : creatureSvg(sp.id, { variant: !!b.variant, size: 132, aura: true, live: true })}</div>
          ${hitAmt ? `<div class="float">−${hitAmt}</div><div class="spark" aria-hidden="true">${'<i></i>'.repeat(6)}</div>` : ''}
          ${fxHtml}
          ${b.outcome === 'captured' ? `<div class="burst" aria-hidden="true"><b></b><b></b>${'<i></i>'.repeat(10)}</div>` : ''}
          ${b.variant ? '<span class="gleam-tag">✦ Gleaming</span>' : ''}</div>
        <div class="foe">
          <div style="flex:1;min-width:0"><div class="row between"><h2 style="font-size:20px">${esc(sp.name)}</h2><span class="stars">${stars(b.difficulty)}</span></div>
            <div class="row" style="gap:6px;flex-wrap:wrap">${typeChip(sp.type, { small: true })}<span class="chip h-${sp.habitat}" title="Habitat: where it lives">${HABITAT_LABEL[sp.habitat]} habitat</span><span class="muted" style="font-size:13px">${inBand(b) ? '<b style="color:var(--good)">In capture band</b>' : 'Volatile'}</span></div>
            <div style="margin-top:6px" aria-label="Flux ${b.flux} of ${b.maxFlux}"><div class="row between" style="font-size:12px"><span>Flux ${b.flux}/${b.maxFlux}</span><span>band ≤ 50%</span></div><div class="bar flux"><span class="band"></span><i style="width:${fluxPct}%"></i><span class="mark"></span></div></div>
            <div class="row" style="margin-top:6px;font-size:12px">Steady <span class="pips steady">${[0, 1, 2].map((i) => `<i class="${i < b.steady ? 'on' : ''}"></i>`).join('')}</span></div>
            <div class="statuses">${statuses}</div></div></div>
        ${b.outcome ? '' : this.matchupHtml(b)}
        ${b.outcome ? '' : `<div class="intent k-${it.kind}" aria-live="polite"><span class="ico" aria-hidden="true">${INTENT_ICON[it.kind]}</span><div><small class="muted">Next action</small><div><b>${esc(intentText(it))}</b></div></div></div>
        ${depth > 1 ? `<div class="forecast" aria-label="Forecast">${Array.from({ length: depth - 1 }, (_, i) => `<span>then: ${esc(intentAt(b, i + 1).label)}</span>`).join('')}</div>` : ''}`}
      </div></div><div class="bcol">
      ${b.outcome ? '' : `
      <div class="row between strip" aria-label="Your status"><span>HP <b>${b.hp}</b>/${b.maxHp}</span><span class="row" style="gap:4px">Focus <span class="pips">${Array.from({ length: b.maxFocus }, (_, i) => `<i class="${i < b.focus ? 'on' : ''}"></i>`).join('')}</span></span><span>Bind <b>${Math.round(odds.p * 100)}%</b></span></div>
      <div class="actions">${order.filter((id) => abil.includes(id) || (id === 'disperse' && !b.lead) || (id === 'bind-gilded' && (b.gilded ?? 0) > 0)).map((id) => {
        const a = ABILITIES[id]; const c = canUse(b, id);
        return `<button class="btn ${id === 'bind' ? 'primary' : id === 'bind-gilded' ? 'gold' : id === 'disperse' ? 'ghosted' : ''}" data-act="act" data-id="${id}" data-turn="${b.turn}" ${c.ok ? '' : `aria-disabled="true" data-why="${esc(c.why!)}"`}>${a.name}${a.cost ? ` · ${a.cost}F` : ''}<small>${shortText(id, b)}</small></button>`;
      }).join('')}</div>
      ${(b.jars ?? 0) < 1 && (b.gilded ?? 0) < 1 ? `<p class="note warn" style="margin:0 0 8px">Out of jars. <button class="linkbtn" data-act="shop"><i class="ic ic-shop" aria-hidden="true"></i> Buy jars with coins</button> or Disperse it for Residue.</p>` : ''}
      ${b.companions.length ? `<h3 style="font-size:15px;margin:4px 0">Companions <span class="muted" style="font-size:12px">(free, one per turn)</span></h3><div class="comp">${b.companions.map((cid) => {
        const c = SPECIES_BY_ID[cid]; const r = companionReady(b, cid);
        return `<button class="btn" data-act="comp" data-id="${cid}" data-turn="${b.turn}" ${r.ok ? '' : `aria-disabled="true" data-why="${esc(r.why!)}"`}>${creatureSvg(cid, { size: 36 })}<span><b>${esc(c.companion.name)}</b><small>${r.ok ? esc(c.companion.text) : esc(r.why!)}</small></span></button>`;
      }).join('')}</div>` : `<p class="fine">No companions equipped. Capture a Lingerling and equip it in Researcher.</p>`}`}
      <div class="card ${ph ? 'player-hit' : ''}" style="padding:10px">
        <div class="row between"><b>You · Lv ${b.player.level}</b><span style="font-size:13px">HP ${b.hp}/${b.maxHp}</span></div>
        <div class="bar hp"><i style="width:${(100 * b.hp) / b.maxHp}%"></i></div>
        <div class="row between" style="margin-top:6px"><span style="font-size:13px">Focus ${b.focus}/${b.maxFocus}</span><span class="pips">${Array.from({ length: b.maxFocus }, (_, i) => `<i class="${i < b.focus ? 'on' : ''}"></i>`).join('')}</span></div>
        <div class="statuses">${pstat}</div>
        <div style="margin-top:6px" class="odds"><span>Bind chance</span><b>${Math.round(odds.p * 100)}%</b><span class="muted" style="font-size:12px">${inBand(b) ? 'in the capture band' : 'Probe it into the band first'}</span></div>
        <div class="factors" aria-label="What affects capture">${odds.factors.map((f) => `<span class="${f.value >= 0 ? 'pos' : 'neg'}">${esc(f.label)} ${f.value >= 0 ? '+' : '−'}${Math.round(Math.abs(f.value) * 100)}%</span>`).join('')}</div>
      </div>
      <div class="log" role="log" aria-live="polite" style="margin-top:10px">${b.log.slice(-5).map((l) => `<p>${esc(l)}</p>`).join('')}</div>
      ${b.outcome ? '' : `<button class="btn ghost wide" style="margin-top:8px" data-act="leave">Leave encounter</button>`}</div></div>`;
    this.renderTop();
  }

  // ------------------------------------------------------------------ guide
  renderGuide() {
    const el = this.root.querySelector('#v-guide')!;
    if (!this.p) return;
    const obs = SPECIES.filter((s) => this.p.guide[s.id]).length;
    const cat = SPECIES.filter((s) => this.p.guide[s.id]?.state === 'cataloged').length;
    const habs: (Habitat | 'all')[] = ['all', 'urban', 'water', 'green', 'transit'];
    const sts = ['all', 'unknown', 'observed', 'cataloged'] as const;
    const list = SPECIES.filter((s) => {
      const st = this.p.guide[s.id]?.state ?? 'unknown';
      return (this.guideFilter.hab === 'all' || s.habitat === this.guideFilter.hab) && (this.guideFilter.state === 'all' || st === this.guideFilter.state) && (this.guideFilter.type === 'all' || s.type === this.guideFilter.type);
    });
    el.innerHTML = `<div class="card"><h2>Field Guide</h2><div class="row guide-stats" style="gap:16px"><span><b>${obs}</b>/${SPECIES.length} observed</span><span><b>${cat}</b>/${SPECIES.length} cataloged</span><span><b>${this.p.totals.captures}</b> captures</span></div></div>
      <div class="filters" role="group" aria-label="Filter by habitat">${habs.map((h) => `<button data-act="gfilter-h" data-v="${h}" aria-pressed="${this.guideFilter.hab === h}">${h === 'all' ? 'All habitats' : HABITAT_LABEL[h]}</button>`).join('')}</div>
      <div class="filters tfilters" role="group" aria-label="Filter by type"><button data-act="gfilter-t" data-v="all" aria-pressed="${this.guideFilter.type === 'all'}">All types</button>${TYPE_IDS.map((t) => `<button data-act="gfilter-t" data-v="${t}" aria-pressed="${this.guideFilter.type === t}" style="--tc:${TYPES[t].color}">${typeIcon(t, 16)} ${TYPES[t].label}</button>`).join('')}<button class="info" data-act="type-chart" aria-label="Type chart">ⓘ</button></div>
      <div class="filters" role="group" aria-label="Filter by discovery">${sts.map((s) => `<button data-act="gfilter-s" data-v="${s}" aria-pressed="${this.guideFilter.state === s}">${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}</div>
      <div class="grid">${list.map((s) => {
        const g = this.p.guide[s.id];
        const no = String(SPECIES.indexOf(s) + 1).padStart(2, '0');
        const state = g ? g.state : 'unknown';
        const rl = researchLevel(g?.captures ?? 0);
        const tilt = ((SPECIES.indexOf(s) * 37) % 7 - 3) * 0.6;
        return `<button class="entry hab-${s.habitat} st-${state} ${g ? '' : 'unknown'}" style="--tilt:${tilt}deg" data-act="entry" data-id="${s.id}"><span class="no">No.${no}</span>${g?.variants ? '<span class="gl" aria-label="Gleaming seen">✦</span>' : ''}${rl >= 2 ? `<span class="stamp ${rl >= 3 ? 'gold' : ''}">${rl >= 3 ? 'MASTERED' : 'STUDIED'}</span>` : ''}<span class="photo">${creatureSvg(s.id, { silhouette: !g, sketch: state === 'observed' })}</span><b class="${g ? 'hand' : ''}">${g ? esc(s.name) : '???'}</b><small>${g ? `<span class="etype">${typeIcon(s.type, 14)}</span>` : ''}${g ? (g.state === 'cataloged' ? `×${copiesOf(this.p, s.id)} copies` : 'Sketched') : 'Unknown'} · ${HABITAT_LABEL[s.habitat]}</small>${s.tier >= 3 && s.tier !== 4 || s.evolvedFrom ? rarityChip(s.tier, s.id) : ''}${s.evolution && evolutionChecks(this.p, s.id, this.now(), this.tz).ok ? '<span class="evo-ready"><i class="ic ic-spark" aria-hidden="true"></i> Ready to evolve</span>' : ''}</button>`;
      }).join('') || '<p class="muted">Nothing matches these filters yet.</p>'}</div>`;
  }

  openEntry(id: string) {
    const s = SPECIES_BY_ID[id];
    const g = this.p.guide[id];
    const st = g?.state ?? 'unknown';
    const rl = researchLevel(g?.captures ?? 0);
    const companion = g && g.captures > 0;
    this.modal(`<div class="journal"><div class="detail"><div class="portrait photo st-${st}">${creatureSvg(id, { silhouette: !g, sketch: st === 'observed', size: 96, live: true })}${rl >= 2 ? `<span class="stamp ${rl >= 3 ? 'gold' : ''}">${rl >= 3 ? 'MASTERED' : 'STUDIED'}</span>` : ''}</div><div><h2>${g ? esc(s.name) : 'Unknown Lingerling'}</h2>
      <div class="row" style="flex-wrap:wrap">${g ? typeChip(s.type, { plain: true }) : ''}<span class="chip h-${s.habitat}" title="Habitat: where it lives">Lives: ${HABITAT_LABEL[s.habitat]}</span><span class="chip">${st[0].toUpperCase() + st.slice(1)}</span>${rarityChip(s.tier, s.id)}</div></div></div>
      ${g ? `<p class="hand">${esc(s.blurb)}</p>` : `<p class="muted hand">Not yet observed. Keep your eyes open…</p>`}
      ${st === 'observed' ? '<p class="fine">Only a sketch so far — capture one to fill in the colors.</p>' : ''}
      <h3>Time & place</h3><p class="hand">${esc(g ? s.timeClue : (s.rareClue ?? s.timeClue))}</p>
      ${s.rareClue && g ? `<p class="hand rumor">Field rumor: ${esc(s.rareClue)}</p>` : ''}
      <h3>Encounter behavior</h3><p class="hand">${g ? esc(s.behavior) : '—'}</p>
      ${g ? `<h3>Type matchups <button class="info" data-act="type-chart" aria-label="Type chart">ⓘ</button></h3><div class="mrow"><span class="muted">Its hits are strong against</span>${STRONG[s.type].map((t) => typeChip(t, { small: true })).join('')}</div><div class="mrow"><span class="muted">Lead with these to beat it</span>${counters(s.type).map((t) => typeChip(t, { small: true })).join('')}</div>` : ''}
      ${g && g.captures > 0 ? `<h3>Bond</h3>${this.bondHtml(id)}` : ''}
      <h3>Research</h3><p>Captures: <b>${g?.captures ?? 0}</b> · Copies: <b>${copiesOf(this.p, id)}</b> · Sightings: ${g?.seen ?? 0}${g?.variants ? ` · Gleaming ×${g.variants}` : ''}</p>
      ${g?.variants ? `<div class="row" style="gap:8px">${creatureSvg(id, { size: 64 })}${creatureSvg(id, { size: 64, variant: true })}<span class="muted" style="font-size:13px">Normal and Gleaming</span></div>` : ''}
      <div class="bar xp" aria-label="Research progress"><i style="width:${(rl / 3) * 100}%"></i></div>
      <p class="fine">Research levels at 1, 3 and 5 captures. Duplicate captures earn research credit; each signal rewards once.</p>
      <h3>Companion ability</h3><p>${st === 'cataloged' ? `<b>${esc(s.companion.name)}</b> — ${esc(s.companion.text)} <span class="muted">(cooldown ${s.companion.cooldown})</span>` : 'Capture it to learn.'}</p>
      ${this.evolutionHtml(id)}
      ${companion ? `<button class="btn ${this.p.companions.includes(id) ? '' : 'primary'} wide" style="margin-top:8px" data-act="equip" data-id="${id}">${this.p.companions.includes(id) ? 'Unequip companion' : 'Equip as companion'}</button>` : ''}
      <button class="btn wide" style="margin-top:8px" data-act="close">Close</button></div>`);
  }

  doEquip(id: string) {
    const r = equip(this.p, id);
    if (!r.ok) { this.toast(r.why!); return; }
    const before = this.p.chapter.step;
    onEquip(this.p);
    void this.persist();
    sfx.tap();
    this.toast(this.p.companions.includes(id) ? `${SPECIES_BY_ID[id].name} joins you as a companion.` : 'Companion unequipped.');
    if (before === 1 && this.p.chapter.step === 2) setTimeout(() => this.toast('New goal: follow the hum. Survey or study signals for clues.', { soft: true }), 1800);
    if (this.view === 'researcher') this.renderResearcher();
    if (this.root.querySelector('#modal .panel')) this.openEntry(id);
    this.renderTop();
    this.refreshSignals();
  }

  // ------------------------------------------------------------------ researcher
  renderResearcher() {
    const el = this.root.querySelector('#v-researcher')!;
    if (!this.p) return;
    const p = this.p;
    const caps = SPECIES.filter((s) => (p.guide[s.id]?.captures ?? 0) > 0);
    const c = p.chapter;
    const aDone = [c.a1, c.a2 >= 2 && c.step >= 4, c.a3];
    const secRequests = `<div class="card">${this.requestsHtml()}</div>`;
    const secEvo = `<div class="card"><div class="req-head"><h2>Evolution Lab</h2><button class="info" data-act="evo-info" aria-label="How evolution works">ⓘ</button></div>
        <p class="fine">Collect copies (duplicate captures) to evolve. Evolving uses all but one copy, plus Residue and coins, and needs a minimum level — some lines only evolve at certain times of day.</p>
        ${SPECIES.filter((s) => s.evolution && (p.guide[s.id]?.captures ?? 0) > 0).map((s) => { const e = s.evolution!; const c = copiesOf(p, s.id); const ok = evolutionChecks(p, s.id, this.now(), this.tz).ok; return `<button class="evo-line" data-act="entry" data-id="${s.id}">${creatureSvg(s.id, { size: 40, flat: true })}<span class="t"><b>${esc(s.name)} ➜ ${p.guide[e.to] ? esc(SPECIES_BY_ID[e.to].name) : '???'}</b><span class="bar xp"><i style="width:${Math.min(100, (100 * c) / e.copies)}%"></i></span><small>${c}/${e.copies} copies · Lv ${e.level} · ${e.residue} Residue · ${e.coins} coins${e.phases ? ' · ' + e.phases.join('/') : ''}</small></span>${ok ? '<span class="evo-ready"><i class="ic ic-spark" aria-hidden="true"></i> Ready</span>' : ''}</button>`; }).join('') || '<p class="muted">Capture an evolvable Lingerling (Porchlight Moth, Crosswalk Choir, Curbsprout, Turnstile Hare, Plugpup, Skimmerling, Gapgecko, Mossquito) to start.</p>'}</div>`;
    const secKit = `<div class="card"><h2>Field Kit</h2>
        <div class="row between" style="margin:6px 0"><span><i class="ic ic-ap" aria-hidden="true"></i> Action Points</span><b>${currentAp(p, this.now())}/${apMax(p)}</b></div>
        <div class="bar xp" aria-label="Action Points"><i style="width:${(100 * currentAp(p, this.now())) / apMax(p)}%"></i></div>
        <p class="fine">Starting an encounter costs AP (Common 1 · Uncommon 2 · Rare 3 · Ultra Rare 4 · Legendary 5). +1 AP every 6 minutes${currentAp(p, this.now()) < apMax(p) ? ` (next in ${fmtClock(msToNextAp(p, this.now()))})` : ''}; full refill on level-up.</p>
        <div class="row between" style="margin:6px 0"><span><i class="ic ic-jar" aria-hidden="true"></i> Field Jars</span><b>${p.jars}</b></div>
        <div class="row between" style="margin:6px 0"><span><i class="ic ic-gilded" aria-hidden="true"></i> Gilded Jars <small class="muted">(+15% Bind)</small></span><b>${p.gilded}</b></div>
        <div class="row between" style="margin:6px 0"><span><i class="ic ic-residue" aria-hidden="true"></i> Residue</span><b>${p.residue}</b></div>
        <div class="row between" style="margin:6px 0"><span><i class="ic ic-coin" aria-hidden="true"></i> Coins</span><b>${p.coins}</b></div>
        <p class="fine">Every Bind uses a jar, hit or miss. Disperse Lingerlings for Residue, then craft. +${DAILY_JARS} jars restock each day; +1 per level-up; assignments give more.</p>
        <div class="row" style="flex-wrap:wrap"><button class="btn" data-act="craft" data-id="jar" ${p.residue >= JAR_COST && !p.battle ? '' : `aria-disabled="true" data-why="${p.battle ? 'Finish your encounter first' : `Needs ${JAR_COST} Residue`}"`}>Craft Field Jar<small>${JAR_COST} Residue</small></button>
          <button class="btn gold" data-act="craft" data-id="gilded" ${p.residue >= GILDED_COST && !p.battle ? '' : `aria-disabled="true" data-why="${p.battle ? 'Finish your encounter first' : `Needs ${GILDED_COST} Residue`}"`}>Craft Gilded Jar<small>${GILDED_COST} Residue</small></button>
          <button class="btn primary" data-act="shop"><i class="ic ic-shop" aria-hidden="true"></i> Shop<small>Spend coins</small></button></div></div>`;
    const secAttrs = `<div class="card"><h2>Attributes</h2>${(Object.keys(ATTR_INFO) as Attr[]).map((a) => `<div class="row between" style="margin:8px 0"><div><b>${ATTR_INFO[a].name} ${p.attrs[a]}</b><div class="muted" style="font-size:13px">${ATTR_INFO[a].text}</div></div>
        <button class="btn" data-act="attr" data-id="${a}" aria-label="Raise ${ATTR_INFO[a].name}" ${p.skillPoints > 0 && p.attrs[a] < MAX_ATTR ? '' : `aria-disabled="true" data-why="${p.attrs[a] >= MAX_ATTR ? 'Maxed' : 'No skill points'}"`}>+1</button></div>`).join('')}</div>`;
    const secAbilities = `<div class="card"><h2>Abilities</h2>${(Object.keys(ABILITIES) as AbilityId[]).map((id) => {
        const a = ABILITIES[id]; const has = p.unlocked.includes(id); const cu = canUnlock(p, id);
        return `<div class="row between" style="margin:8px 0"><div><b>${a.name}${a.cost ? ` · ${a.cost} Focus` : ''}</b>${a.unlock ? ` <span class="chip">${ATTR_INFO[a.unlock.attr].name} · Lv ${a.unlock.level}</span>` : ''}<div class="muted" style="font-size:13px">${esc(a.text)}</div></div>
          ${has ? '<span class="chip" style="color:var(--good)">Known</span>' : `<button class="btn" data-act="unlock" data-id="${id}" ${cu.ok ? '' : `aria-disabled="true" data-why="${esc(cu.why!)}"`}>Learn</button>`}</div>`;
      }).join('')}</div>`;
    const secCompanions = `<div class="card"><h2>Companions <span class="muted" style="font-size:14px">(${p.companions.length}/2)</span></h2>
        ${caps.length ? caps.map((s) => `<div class="row between" style="margin:8px 0"><div class="row">${creatureSvg(s.id, { size: 44 })}<div><b>${esc(s.name)}</b><div class="muted" style="font-size:13px">${esc(s.companion.name)}: ${esc(s.companion.text)}</div></div></div>
          <button class="btn ${p.companions.includes(s.id) ? '' : 'primary'}" data-act="equip" data-id="${s.id}">${p.companions.includes(s.id) ? 'Unequip' : 'Equip'}</button></div>`).join('') : '<p class="muted">Capture a Lingerling to gain a companion.</p>'}</div>`;
    const secAssign = `<div class="card"><h2>Research assignments</h2>${ASSIGNMENTS.map((a, i) => `<div style="margin:8px 0"><b>${aDone[i] ? '✅' : '⬜️'} ${a.name}</b> <span class="chip">${a.teaches}</span><div class="muted" style="font-size:13px">${a.text}${i === 1 ? ` (${Math.min(2, c.a2)}/2)` : ''}</div></div>`).join('')}
        <h3>Chapter 1 · The Quiet Signal</h3><p>${c.step >= 7 ? 'Complete ✔︎' : `Step ${c.step + 1}/7 — ${esc(stepInfo(p).goal)}`}</p>
        <h3>Chapter 2 · The Eleven Wardens</h3><p>${esc(chapter2Info(p).goal)} <button class="btn" data-act="w-hall">Warden Hall</button></p></div>`;
    const secSettings = `<div class="card"><h2>Settings</h2>
        <div class="row between" style="margin:6px 0"><span>Sound</span><button class="btn" data-act="mute" aria-pressed="${this.save.settings.muted}">${this.save.settings.muted ? 'Muted' : 'On'}</button></div>
        <div class="row between" style="margin:6px 0"><span>3D Lingerlings<small class="muted" style="display:block;font-size:12px">${webglAvailable() ? 'Drag a 3D Lingerling to spin it' : 'Not supported on this device'}</small></span><div class="filters" role="group" aria-label="3D art">${(['on', 'off'] as const).map((v) => `<button data-act="three-d" data-v="${v}" aria-pressed="${(this.save.settings.threeD !== false) === (v === 'on')}" ${webglAvailable() ? '' : 'aria-disabled="true"'}>${v === 'on' ? '3D' : 'Flat'}</button>`).join('')}</div></div>
        <div style="margin:6px 0"><span>Reduced motion</span><div class="filters" role="group" aria-label="Reduced motion">${(['system', 'on', 'off'] as const).map((v) => `<button data-act="motion" data-v="${v}" aria-pressed="${this.save.settings.reducedMotion === v}">${v === 'system' ? 'Follow system' : v === 'on' ? 'Reduce' : 'Full motion'}</button>`).join('')}</div></div>
        <div class="row" style="flex-wrap:wrap;margin:6px 0"><button class="btn" data-act="${this.mode === 'live' ? 'to-demo' : 'to-live'}">Switch to ${this.mode === 'live' ? 'Demo' : 'My Location'}</button></div>
        <h3>Save backup</h3>
        <p class="fine">Progress is stored in this browser (${storageKind === 'indexeddb' ? 'IndexedDB' : storageKind}). iOS may clear website data for sites you haven't opened in a while, and private browsing doesn't keep it — export a backup now and then. Saves contain no coordinates.</p>
        <div class="row"><button class="btn" data-act="export">Export save</button><button class="btn" data-act="import">Import save</button><input type="file" id="importFile" accept="application/json,.json" hidden /></div>
        <h3>Privacy</h3><p class="fine">Your location stays in memory while the game is open and visible; it is never written to saves, links, logs or analytics (there are none). ${esc(this.mode === 'demo' ? demoSource.privacyNote : openFreeMap.privacyNote)}</p>
        <p class="fine">Map: ${this.source.attributionHtml}</p>
        <button class="btn ghost" data-act="reset-mode">Reset ${this.mode} progress…</button></div>`;
    const now = this.now();
    const evoReady = SPECIES.filter((s) => s.evolution && (p.guide[s.id]?.captures ?? 0) > 0 && evolutionChecks(p, s.id, now, this.tz).ok).length;
    const reqDone = p.requests ? p.requests.done.filter(Boolean).length : 0;
    const tabs: { id: string; label: string; icon: string; badge?: string; hot?: boolean }[] = [
      { id: 'lingerlings', label: 'Lingerlings', icon: 'lingerling', badge: String(SPECIES.filter((s) => (p.guide[s.id]?.captures ?? 0) > 0).length) },
      { id: 'profile', label: 'Skills', icon: 'spark', badge: p.skillPoints ? String(p.skillPoints) : '', hot: p.skillPoints > 0 },
      { id: 'companions', label: 'Companions', icon: 'team', badge: `${p.companions.length}/2` },
      { id: 'evolution', label: 'Evolution', icon: 'gilded', badge: evoReady ? String(evoReady) : '', hot: evoReady > 0 },
      { id: 'kit', label: 'Kit & Shop', icon: 'jar', badge: String(p.jars) },
      { id: 'medals', label: 'Medals', icon: 'crate', badge: claimable(p).length ? String(claimable(p).length) : `${MEDALS.reduce((n, m) => n + claimedTier(p, m.id), 0)}/${MEDALS.length * 3}`, hot: claimable(p).length > 0 },
      { id: 'goals', label: 'Goals', icon: 'requests', badge: `${reqDone}/3`, hot: !!p.requests && reqDone < 3 },
      { id: 'settings', label: 'Settings', icon: 'shop' },
    ];
    const tab = tabs.some((x) => x.id === this.researcherTab) ? this.researcherTab : 'lingerlings';
    const body: Record<string, string> = {
      profile: `<div class="rs-grid">${secAttrs}${secAbilities}</div>`,
      lingerlings: this.lingerlingsHtml(),
      companions: this.teamHtml(),
      evolution: secEvo,
      kit: secKit,
      goals: `<div class="rs-grid">${secRequests}${secAssign}</div>`,
      medals: this.medalsHtml(),
      settings: secSettings,
    };
    const ap = currentAp(p, now);
    el.innerHTML = `<div class="rs">
      <header class="rs-head card">
        <div class="rs-id"><span class="rs-avatar" aria-hidden="true"><i class="ic ic-note"></i></span>
          <div class="rs-name"><b>Researcher · Lv ${p.level}</b><span class="badge ${this.mode === 'live' ? 'live' : ''}">${this.mode}</span>
            <div class="bar xp" aria-label="XP ${p.xp} of ${xpToNext(p.level)}"><i style="width:${(100 * p.xp) / xpToNext(p.level)}%"></i></div>
            <small class="muted">XP ${p.xp}/${xpToNext(p.level)} · HP ${currentHp(p, now)}/${maxHp(p)}</small></div></div>
        <div class="rs-kit">
          <button class="rs-stat" data-act="rtab" data-v="kit"><i class="ic ic-ap" aria-hidden="true"></i><b>${ap}</b><small>/${apMax(p)} AP</small></button>
          <button class="rs-stat" data-act="rtab" data-v="kit"><i class="ic ic-jar" aria-hidden="true"></i><b>${p.jars}</b><small>jars</small></button>
          <button class="rs-stat" data-act="shop"><i class="ic ic-coin" aria-hidden="true"></i><b>${p.coins}</b><small>coins</small></button>
          ${p.skillPoints ? `<button class="rs-stat hot" data-act="rtab" data-v="profile"><i class="ic ic-spark" aria-hidden="true"></i><b>${p.skillPoints}</b><small>to spend</small></button>` : ''}
        </div>
      </header>
      <nav class="rs-nav" role="tablist" aria-label="Researcher sections">${tabs.map((x) => `<button role="tab" aria-selected="${x.id === tab}" data-act="rtab" data-v="${x.id}" class="${x.id === tab ? 'on' : ''}"><i class="ic ic-${x.icon}" aria-hidden="true"></i><span>${x.label}</span>${x.badge ? `<em class="${x.hot ? 'hot' : ''}">${x.badge}</em>` : ''}</button>`).join('')}</nav>
      <section class="rs-body" role="tabpanel">${body[tab]}</section>
    </div>`;
  }

  // ------------------------------------------------------------------ field station
  msgs: string[] = [];
  day() { return localDay(this.now(), this.tz); }

  /** What is waiting at the station (drives the tab dot and section badges). */
  stationTodo(): { quiz: number; care: number; exp: number; total: number } {
    if (!this.p) return { quiz: 0, care: 0, exp: 0, total: 0 };
    const d = this.day();
    const st = this.p.station;
    const quiz = st?.quiz?.day === d ? st.quiz.answers.filter((a) => a === null).length : 3;
    const owned = SPECIES.some((s) => (this.p.guide[s.id]?.captures ?? 0) > 0);
    const care = owned ? (st?.care?.day === d ? CHECKUPS_PER_DAY - st.care.checkups.length : CHECKUPS_PER_DAY) : 0;
    const exp = expeditionsReady(this.p, this.now());
    return { quiz, care, exp, total: quiz + care + exp };
  }

  hearts(id: string): string {
    const n = bondOf(this.p, id);
    const full = n >= 100 ? 4 : n >= 50 ? 3 : n >= 20 ? 2 : n > 0 ? 1 : 0;
    return Array.from({ length: 4 }, (_, i) => `<i class="${i < full ? 'on' : ''}">♥</i>`).join('');
  }

  bondHtml(id: string, compact = false): string {
    const n = bondOf(this.p, id);
    const lv = bondLevel(n);
    const pct = lv.next ? ((n - lv.min) / (lv.next - lv.min)) * 100 : 100;
    return `<div class="bond ${compact ? 'compact' : ''}"><span class="hearts">${this.hearts(id)}</span><b>${lv.name}</b><span class="bar bondbar" aria-label="Bond ${n} of 100"><i style="width:${pct}%"></i></span><small class="muted">${n}/100${lv.next ? ` · ${lv.next - n} to ${bondLevel(lv.next).name}` : ' · max'}${lv.boost ? ` · +${lv.boost} boost` : ''}</small></div>`;
  }

  matchupHtml(b: BattleState): string {
    const lt = leadType(b);
    const sp = bSpecies(b);
    if (!lt) return `<div class="matchup none">${typeIcon(sp.type, 18)}<span>It is <b>${TYPES[sp.type].label}</b> type. Equip a companion — your lead's type can hit it harder.</span></div>`;
    const m = typeMult(b);
    const word = (x: number) => (x > 1 ? 'strong' : x < 1 ? 'weak' : 'even');
    return `<div class="matchup a-${word(m.atk)} d-${word(m.def)}"><span class="mt">${typeIcon(lt, 18)}<b>${TYPES[lt].label}</b><i>vs</i>${typeIcon(sp.type, 18)}<b>${TYPES[sp.type].label}</b></span>
      <span class="mx"><em class="${word(m.atk)}">Your hits ×${m.atk}</em><em class="${m.def > 1 ? 'weak' : m.def < 1 ? 'strong' : 'even'}">Its hits ×${m.def}</em></span></div>`;
  }

  flushMsgs() { for (const m of this.msgs.splice(0)) this.toast(m, { soft: true }); }

  renderStation() {
    const el = this.root.querySelector('#v-station');
    if (!el || !this.p) return;
    const todo = this.stationTodo();
    const tabs: { id: NpcId; badge: string; hot: boolean }[] = [
      { id: 'wren', badge: todo.quiz ? `${todo.quiz} new` : '✓', hot: todo.quiz > 0 },
      { id: 'mossby', badge: todo.care ? `${todo.care} free` : '✓', hot: todo.care > 0 },
      { id: 'juno', badge: todo.exp ? `${todo.exp} back!` : `${station(this.p).expeditions.length}/${expeditionSlots(this.p)}`, hot: todo.exp > 0 },
    ];
    const openNew = WARDENS.some((w) => !wardenState(this.p).badges[w.id] && badgeCount(this.p) >= w.gate);
    const hallTab = { badge: this.p.duel ? 'Duel!' : `${badgeCount(this.p)}/${TYPE_WARDENS.length} badges`, hot: !!this.p.duel || openNew };
    const tab = this.stationTab;
    const c2 = chapter2Info(this.p);
    const res = residents(this.p);
    const pl = petsLeft(this.p, this.day());
    const sanctTab = { badge: res.length ? (pl ? `${pl} pets` : '✓') : '—', hot: res.length > 0 && pl > 0 };
    const sHello = res.length ? [`${SPECIES_BY_ID[res[0]].name} is waiting for you!`, 'Everyone is napping in the sun.', 'Someone wants a scratch behind the ears.'] : ['It is quiet here. Catch a Lingerling to bring it home.'];
    const n = tab === 'hall' ? { name: 'Warden Hall', role: `Chapter 2 · ${c2.title}`, hello: [c2.goal] } : tab === 'sanctuary' ? { name: 'Sanctuary', role: `${res.length} Lingerling${res.length === 1 ? '' : 's'} at home`, hello: sHello } : NPCS[tab];
    const hello = n.hello[(this.day() + tab.length) % n.hello.length];
    const body = tab === 'sanctuary' ? this.sanctuaryHtml() : tab === 'hall' ? this.hallHtml() : tab === 'wren' ? this.lessonsHtml() : tab === 'mossby' ? this.clinicHtml() : this.expeditionsHtml();
    el.innerHTML = `<div class="rs st">
      <header class="rs-head card st-head"><div class="rs-id"><span class="st-logo" aria-hidden="true">${ICONS.station}</span><div class="rs-name"><b>Field Station</b><small class="muted">Learn, care and explore — no catching needed.</small></div></div>
        <div class="rs-kit"><span class="rs-stat"><i class="ic ic-coin" aria-hidden="true"></i><b>${this.p.coins}</b><small>coins</small></span><span class="rs-stat"><i class="ic ic-residue" aria-hidden="true"></i><b>${this.p.residue}</b><small>Residue</small></span></div></header>
      <nav class="rs-nav st-nav" role="tablist" aria-label="Station helpers"><button role="tab" id="tab-hall" aria-selected="${tab === 'hall'}" data-act="stab" data-v="hall" class="${tab === 'hall' ? 'on' : ''}">${wardenSvg('grand', 34)}<span>Warden Hall</span><em class="${hallTab.hot ? 'hot' : ''}">${hallTab.badge}</em></button><button role="tab" id="tab-sanct" aria-selected="${tab === 'sanctuary'}" data-act="stab" data-v="sanctuary" class="${tab === 'sanctuary' ? 'on' : ''}">${res.length ? creatureSvg(res[0], { size: 34 }) : npcSvg('mossby', 34)}<span>Sanctuary</span><em class="${sanctTab.hot ? 'hot' : ''}">${sanctTab.badge}</em></button>${tabs.map((x) => `<button role="tab" aria-selected="${x.id === tab}" data-act="stab" data-v="${x.id}" class="${x.id === tab ? 'on' : ''}">${npcSvg(x.id, 34)}<span>${NPCS[x.id].name}</span><em class="${x.hot ? 'hot' : ''}">${x.badge}</em></button>`).join('')}</nav>
      <section class="rs-body" role="tabpanel">
        <div class="card npc-card npc-${tab}">${tab === 'hall' ? wardenSvg('grand', 96, true) : tab === 'sanctuary' ? (res.length ? creatureSvg(res[0], { size: 96, live: true }) : npcSvg('mossby', 96, true)) : npcSvg(tab, 96, true)}<div><b>${n.name}</b><small class="muted">${n.role}</small><p class="speech">${esc(hello)}</p></div></div>
        ${body}
      </section></div>`;
  }

  // ------------------------------------------------------------------ Chapter 2: Warden Hall & duels
  hallHtml(): string {
    const p = this.p;
    const st = wardenState(p);
    const n = badgeCount(p);
    const day = this.day();
    const caseHtml = TYPE_WARDENS.map((w) => `<span class="wbadge ${st.badges[w.id] ? 'on' : ''}" style="--tc:${TYPES[w.type!].color}" title="${esc(BADGE_NAME[w.id])}${st.badges[w.id] ? '' : ' (not yet earned)'}">${typeIcon(w.type!, 24)}<small>${esc(BADGE_NAME[w.id].replace(' Badge', ''))}</small></span>`).join('');
    const card = (id: WardenId) => {
      const w = WARDEN_BY_ID[id];
      const won = !!st.badges[id];
      const gate = canChallenge(p, id);
      const locked = n < w.gate;
      const tc = w.type ? TYPES[w.type].color : '#8a6ad8';
      const rw = won ? rematchReward(w.tier) : firstWinReward(w.tier);
      const label = locked ? `Locked · ${w.gate} badges` : !won ? 'Challenge' : st.rematch[id] === day ? 'Practice' : 'Rematch';
      const sub = locked ? '' : !won ? `+${rw.xp} XP · +${rw.coins} coins · badge` : st.rematch[id] === day ? 'rewards again tomorrow' : `+${rw.xp} XP · +${rw.coins} coins`;
      return `<div class="wcard ${locked ? 'locked' : ''} ${won ? 'won' : ''}" style="--tc:${tc}">
        <div class="wcard-art">${wardenSvg(id, 84)}${won ? '<span class="wstamp">BADGE</span>' : ''}</div>
        <div class="wcard-body"><b>${esc(w.name)}</b><small class="muted">${esc(w.title)}</small>
          <div class="wmeta">${w.type ? typeChip(w.type, { small: true }) : '<span class="chip">Mixed team</span>'}<span class="chip">Lv ${w.level}</span></div>
          <div class="wteam" aria-label="Their team">${w.team.map((sid) => `<span title="${p.guide[sid] ? esc(SPECIES_BY_ID[sid].name) : 'Unknown'}">${creatureSvg(sid, { size: 30, flat: true, silhouette: !p.guide[sid], shadow: false })}</span>`).join('')}</div>
          <button class="btn ${!locked && !won ? 'primary' : ''} wbtn" data-act="w-pick" data-id="${id}" ${gate.ok ? '' : `aria-disabled="true" data-why="${esc(gate.why!)}"`}>${label}${sub ? `<small>${sub}</small>` : ''}</button>
        </div></div>`;
    };
    const tiers = ([1, 2, 3, 4, 5] as const).map((t) => {
      const ws = WARDENS.filter((w) => w.tier === t);
      const gate = ws[0].gate;
      const name = t === 5 ? 'The Grand Warden' : `Tier ${['', 'I', 'II', 'III', 'IV'][t]}`;
      return `<div class="hall-tier ${n < gate ? 'locked' : ''}"><h3>${name}${gate ? ` <span class="muted">· opens at ${gate} badges</span>` : ' <span class="muted">· open now</span>'}</h3><div class="hall-grid">${ws.map((w) => card(w.id)).join('')}</div></div>`;
    }).join('');
    return `${p.duel ? `<div class="card note good"><b>A duel is in progress</b> against ${esc(WARDEN_BY_ID[p.duel.warden].name)}. <button class="btn primary" data-act="tab" data-v="battle">Continue duel</button></div>` : ''}
      <div class="card"><div class="req-head"><h2>Badge case</h2><span class="badge">${n}/${TYPE_WARDENS.length}</span></div>
        <p class="muted" style="margin:4px 0 8px">Duel each type’s Warden with a team of up to ${MAX_TEAM} Lingerlings. Bring types that beat theirs — and Guard when they charge up!</p>
        <div class="badge-case">${caseHtml}</div></div>
      ${tiers}`;
  }

  /** Team picker for a Warden challenge. */
  openTeamPicker(id: WardenId) {
    const c = canChallenge(this.p, id);
    if (!c.ok) { this.toast(c.why!); return; }
    const st = wardenState(this.p);
    const caught = caughtIds(this.p);
    const keep = (this.duelPick?.id === id ? this.duelPick.team : st.team).filter((x) => caught.includes(x));
    this.duelPick = { id, team: keep.length ? keep : suggestTeam(id, caught, duelStats(this.p)) };
    this.renderTeamPicker();
  }

  toggleTeam(sid: string) {
    if (!this.duelPick) return;
    const t = this.duelPick.team;
    const i = t.indexOf(sid);
    if (i >= 0) t.splice(i, 1);
    else if (t.length < MAX_TEAM) t.push(sid);
    else { this.toast(`A team has up to ${MAX_TEAM} Lingerlings — tap one to remove it first.`); return; }
    const sc = this.root.querySelector('#modal .panel')?.scrollTop ?? 0;
    this.renderTeamPicker();
    const panel = this.root.querySelector('#modal .panel'); if (panel) panel.scrollTop = sc;
  }

  renderTeamPicker() {
    const pick = this.duelPick!;
    const w = WARDEN_BY_ID[pick.id];
    const s = duelStats(this.p);
    const foeTypes = [...new Set(w.team.map((id) => SPECIES_BY_ID[id].type))];
    const good = [...new Set(foeTypes.flatMap((t) => counters(t)))];
    const suggested = suggestTeam(pick.id, caughtIds(this.p), s);
    const order = [...suggested, ...caughtIds(this.p).filter((x) => !suggested.includes(x)).sort((a, b) => {
      const sc = (id: string) => foeTypes.reduce((acc, ft) => acc + effectiveness(SPECIES_BY_ID[id].type, ft), 0);
      return sc(b) - sc(a);
    })];
    const tag = (id: string) => {
      const t = SPECIES_BY_ID[id].type;
      const off = Math.max(...foeTypes.map((ft) => effectiveness(t, ft)));
      const def = Math.max(...foeTypes.map((ft) => effectiveness(ft, t)));
      if (off > 1) return '<span class="mtag good">Strong vs them</span>';
      if (def > 1) return '<span class="mtag bad">Weak vs them</span>';
      return '<span class="mtag">Even</span>';
    };
    this.modal(`<div class="picker">
      <div class="picker-head" style="--tc:${w.type ? TYPES[w.type].color : '#8a6ad8'}">${wardenSvg(pick.id, 76, true)}<div><h2>${esc(w.name)}</h2><p class="speech">${esc(w.hello)}</p></div></div>
      <div class="mrow"><span class="muted">Their team</span>${w.team.map((id) => typeChip(SPECIES_BY_ID[id].type, { small: true })).join('')}<span class="chip">Lv ${w.level}</span></div>
      <div class="mrow"><span class="muted">Strong picks</span>${good.map((t) => typeChip(t, { small: true })).join('') || '<span class="muted">any</span>'}</div>
      <h3>Your team <span class="muted">(${pick.team.length}/${MAX_TEAM}) · tap to add or remove</span></h3>
      <div class="pick-team">${Array.from({ length: MAX_TEAM }, (_, i) => { const id = pick.team[i]; return id ? `<button class="pslot" data-act="w-toggle" data-id="${id}">${creatureSvg(id, { size: 52 })}<small>${i === 0 ? 'Leads' : `#${i + 1}`}</small></button>` : '<span class="pslot empty">+</span>'; }).join('')}</div>
      <div class="pick-grid">${order.map((id) => { const f = yourFighter(id, s); const on = pick.team.includes(id); return `<button class="pchoice ${on ? 'on' : ''}" data-act="w-toggle" data-id="${id}" aria-pressed="${on}">${creatureSvg(id, { size: 48, flat: true })}<span><b>${esc(SPECIES_BY_ID[id].name)}</b><small>${typeIcon(SPECIES_BY_ID[id].type, 14)} ${TYPES[SPECIES_BY_ID[id].type].label} · ${f.maxHp} HP · ${f.atk} ATK</small>${tag(id)}</span>${suggested.includes(id) ? '<em>Suggested</em>' : ''}</button>`; }).join('')}</div>
      <button class="btn primary wide" data-act="w-start" ${pick.team.length ? '' : 'aria-disabled="true" data-why="Pick at least one Lingerling."'}>Start duel!</button></div>`);
  }

  startDuel() {
    const pick = this.duelPick;
    if (!pick) return;
    const r = beginDuel(this.p, pick.id, pick.team, this.now());
    if (!r.ok) { this.toast(r.why!); return; }
    void this.persist();
    this.closeModal();
    sfx.chimes();
    this.setView('battle');
    this.renderTop();
  }

  duelAct(a: DuelAction) {
    const d = this.p.duel;
    if (!d) return;
    const c = canAct(d, a);
    if (!c.ok) { this.toast(c.why!); return; }
    const r = actDuel(d, a);
    this.p.duel = r.d;
    if (a.kind === 'guard') sfx.brace(); else if (a.kind === 'sig') sfx.attune(); else if (a.kind === 'cheer') sfx.levelUp(); else if (a.kind === 'strike') sfx.probe();
    if (r.events.some((e) => e.type === 'foe-hit')) setTimeout(() => sfx.hurt(), 260);
    void this.persist();
    this.renderDuel(r.events);
    this.renderTop();
    if (r.d.outcome) setTimeout(() => this.finishDuel(), this.reducedMotion ? 200 : 1100);
  }

  forfeitDuel() {
    const d = this.p.duel;
    if (!d) return;
    if (!confirm('Leave this duel? You can challenge again any time — nothing is lost.')) return;
    this.p.duel = { ...d, outcome: 'lost' };
    this.finishDuel();
  }

  finishDuel() {
    const d = this.p.duel;
    if (!d?.outcome) return;
    const r = resolveDuel(this.p, d, this.now(), this.day());
    void this.persist();
    this.refreshSignals();
    this.renderTop();
    this.renderBattle();
    if (this.view === 'station') this.renderStation();
    this.showDuelResult(r, d.you.map((f) => f.id));
  }

  showDuelResult(r: DuelResult, team: string[]) {
    const w = WARDEN_BY_ID[r.warden];
    const tc = w.type ? TYPES[w.type].color : '#8a6ad8';
    const soft = w.type ? TYPES[w.type].soft : '#efe6ff';
    if (!r.won) {
      sfx.fail();
      const foeTypes = [...new Set(w.team.map((id) => SPECIES_BY_ID[id].type))];
      const good = [...new Set(foeTypes.flatMap((t) => counters(t)))];
      this.modal(`<div class="duel-lose"><div class="row" style="gap:10px">${wardenSvg(w.id, 72)}<div><h2>Your team needs a rest</h2><p class="speech">${esc(w.lose)}</p></div></div>
        <div class="mrow"><span class="muted">Try leading with</span>${good.map((t) => typeChip(t, { small: true })).join('')}</div>
        <ul class="tips"><li>When ${esc(w.name.split(' ').pop()!)}’s Lingerling is <b>charging</b>, tap <b>Guard</b> — you’ll block most of it and your next hit does ×1.5.</li><li>Strike and Guard build <b>Spirit</b>; spend 3 on a <b>Signature</b> for double damage.</li><li>Save <b>Cheer</b> for when you’re low — it heals 40%, once per duel.</li></ul>
        <p class="muted" style="font-size:13px">Nothing is lost — your team rests instantly and Bond still grows a little.</p>
        <div class="row" style="gap:8px"><button class="btn" data-act="w-hall">Warden Hall</button><button class="btn primary" data-act="w-pick" data-id="${w.id}">Try again</button></div></div>`);
      return;
    }
    sfx.fanfare();
    const confetti = Array.from({ length: 32 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${[tc, '#ffd23a', '#fff3b0', '#ff8a5c'][i % 4]};animation-delay:${0.2 + (i % 9) * 0.09}s;--r:${(i * 61) % 360}deg"></i>`).join('');
    const tiles = [
      { ic: 'spark', n: r.xp, label: 'XP', cls: 'violet' },
      { ic: 'coin', n: r.coins, label: 'coins', cls: 'gold' },
      ...(r.jars ? [{ ic: 'jar', n: r.jars, label: r.jars > 1 ? 'jars' : 'jar', cls: 'blue' }] : []),
      ...(r.gilded ? [{ ic: 'gilded', n: r.gilded, label: 'Gilded', cls: 'gold' }] : []),
    ].filter((t) => t.n > 0);
    const ribbon = r.chapterDone ? 'CHAPTER 2 COMPLETE!' : r.first ? 'BADGE EARNED!' : 'VICTORY!';
    const title = r.chapterDone ? 'Grand Researcher!' : r.first ? esc(r.badge!) : r.practice ? 'Practice win!' : 'Rematch won!';
    this.modal(`<div class="exp-result exp-win duel-win${r.chapterDone ? ' grand' : ''}">
      <div class="levelup exp-ribbon"><div class="confetti" aria-hidden="true">${confetti}</div><div class="ribbon">${ribbon}</div></div>
      <div class="exp-hero" style="--d0:${tc};--d1:${soft}">
        <div class="exp-rays" aria-hidden="true"></div>
        <div class="burst" aria-hidden="true"><b></b><b></b>${'<i></i>'.repeat(10)}</div>
        <div class="exp-figs">${creatureSvg(team[0], { size: 104, live: true })}${r.first ? `<span class="medal" style="--tc:${tc}">${w.type ? typeIcon(w.type, 46) : '<b>★</b>'}</span>` : ''}${wardenSvg(w.id, 92, true)}</div>
        <span class="exp-plaque">${esc(w.name)}</span>
      </div>
      <h2 class="exp-title">${title}</h2>
      <p class="exp-sub speech">${esc(w.win)}</p>
      ${tiles.length ? `<div class="exp-tiles" style="--n:${tiles.length}">${tiles.map((t, i) => `<div class="exp-tile ${t.cls}" style="animation-delay:${0.45 + i * 0.14}s"><i class="ic ic-${t.ic}" aria-hidden="true"></i><b>+<span data-count="${t.n}">${t.n}</span></b><small>${t.label}</small></div>`).join('')}</div>` : ''}
      ${r.gift ? `<div class="exp-find new"><b>✦ Warden’s gift ✦</b><span>A rare <b>${esc(SPECIES_BY_ID[r.gift].name)}</b> signal is waiting beside you on the map. Catch it!</span></div>` : ''}
      ${r.messages.filter((m) => !m.includes('gift')).map((m) => `<p class="note">${esc(m)}</p>`).join('')}
      <div class="row" style="gap:8px">${r.gift ? '<button class="btn" data-act="w-hall">Warden Hall</button><button class="btn primary exp-go" data-act="result-map">Find the gift</button>' : '<button class="btn primary wide exp-go" data-act="w-hall">Hooray!</button>'}</div></div>`);
    this.countUp();
  }

  renderDuel(events: DuelEvent[] = []) {
    const el = this.root.querySelector('#v-battle')!;
    const d = this.p.duel!;
    const w = WARDEN_BY_ID[d.warden];
    const y = d.you[d.ya], f = d.foe[d.fa];
    const ysp = SPECIES_BY_ID[y.id], fsp = SPECIES_BY_ID[f.id];
    const intent = foeIntentText(d);
    const im = foeIntent(d);
    const tm = effectiveness(y.type, f.type);
    const hitFoe = events.some((e) => e.type === 'you-hit'), hitYou = events.some((e) => e.type === 'foe-hit');
    const bar = (x: typeof y) => `<span class="bar hp"><i style="width:${(100 * x.hp) / x.maxHp}%"></i></span><small>${x.hp}/${x.maxHp}</small>`;
    const pips = (arr: typeof d.you) => arr.map((x, i) => `<i class="pip ${x.tired ? 'out' : ''} ${arr === d.foe ? (i === d.fa ? 'cur' : '') : (i === d.ya ? 'cur' : '')}"></i>`).join('');
    const btn = (k: 'strike' | 'guard' | 'sig' | 'cheer', name: string, sub: string, cls = '') => {
      const c = canAct(d, { kind: k });
      return `<button class="btn dbtn ${cls}" data-act="d-act" data-k="${k}" ${c.ok ? '' : `aria-disabled="true" data-why="${esc(c.why!)}"`}>${name}<small>${sub}</small></button>`;
    };
    const fx = events.filter((e) => e.amount && (e.type === 'you-hit' || e.type === 'foe-hit' || e.type === 'heal')).map((e) => `<span class="dmg ${e.type}">${e.type === 'heal' ? '+' : '−'}${e.amount}${e.mult && e.mult > 1 ? '!' : ''}</span>`).join('');
    const tc = TYPES[f.type].color;
    el.innerHTML = `<div class="duel" style="--tc:${tc};--yc:${TYPES[y.type].color}">
      <div class="card duel-top"><div class="row" style="gap:8px">${wardenSvg(w.id, 44)}<div><b>${esc(w.name)}</b><small class="muted">${esc(w.title)}</small></div></div><span class="pips" aria-label="Their team">${pips(d.foe)}</span></div>
      <div class="duel-stage ${this.reducedMotion ? '' : 'anim'}">
        <div class="duel-rays" aria-hidden="true"></div>
        <div class="dside dfoe ${hitFoe ? 'anim-hit' : ''}"><div class="dplate"><b>${esc(fsp.name)}</b>${typeChip(f.type, { small: true })}${bar(f)}${d.charging ? '<span class="chg">CHARGING</span>' : ''}${d.foeGuard ? '<span class="grd">GUARD</span>' : ''}${d.staggered ? '<span class="stg">OFF BALANCE</span>' : ''}</div><div class="art">${creatureSvg(f.id, { size: 118, live: true })}</div></div>
        <div class="dside dyou ${hitYou ? 'anim-hit' : ''}"><div class="art">${creatureSvg(y.id, { size: 128, live: true })}</div><div class="dplate"><b>${esc(ysp.name)}</b>${typeChip(y.type, { small: true })}${bar(y)}</div></div>
        <div class="dfx" aria-live="polite">${fx}</div>
      </div>
      <div class="intent ${im === 'charge' || im === 'sig' ? 'warn' : ''}"><i class="ic ic-${im === 'guard' ? 'note' : 'spark'}" aria-hidden="true"></i><div><small>Next from ${esc(fsp.name)}</small><b>${esc(intent.title)}</b><span>${esc(intent.hint)}</span></div></div>
      <div class="card duel-ctrl">
        <div class="row between"><span>Spirit <span class="spirit">${Array.from({ length: SPIRIT_MAX }, (_, i) => `<i class="${i < d.spirit ? 'on' : ''}"></i>`).join('')}</span></span><span class="pips" aria-label="Your team">${pips(d.you)}</span></div>
        ${d.mustSwap ? `<p class="note warn"><b>${esc(ysp.name)} is tired out.</b> Choose who goes next.</p>` : `<div class="dgrid">
          ${btn('strike', MOVES[y.type].strike, tm > 1 ? 'Super effective! +1 Spirit' : tm < 1 ? 'Not very effective · +1 Spirit' : 'Normal hit · +1 Spirit', tm > 1 ? 'good' : '')}
          ${btn('guard', 'Guard', im === 'sig' ? 'Block the Signature! +2 Spirit' : 'Halve the next hit · +2 Spirit', im === 'sig' ? 'primary' : '')}
          ${btn('sig', MOVES[y.type].sig, `Double damage · ${SIG_COST} Spirit`, d.spirit >= SIG_COST ? 'gold' : '')}
          ${btn('cheer', 'Cheer', d.cheerUsed ? 'Used' : 'Heal 40% · once')}
        </div>`}
        <div class="dbench">${d.you.map((x, i) => i === d.ya ? '' : `<button class="bench ${x.tired ? 'out' : ''} ${d.mustSwap && !x.tired ? 'pulse' : ''}" data-act="d-swap" data-i="${i}" ${x.tired ? 'aria-disabled="true" data-why="Too tired to duel."' : ''}>${creatureSvg(x.id, { size: 40, flat: true })}<span><b>${esc(SPECIES_BY_ID[x.id].name)}</b><small>${x.tired ? 'Tired out' : `Swap in · ${x.hp}/${x.maxHp} HP · ${effectiveness(x.type, f.type) > 1 ? 'strong vs it' : effectiveness(f.type, x.type) > 1 ? 'weak vs it' : 'even'}`}</small></span></button>`).join('')}</div>
        <div class="dlog">${d.log.slice(-3).map((l) => `<p>${esc(l)}</p>`).join('')}</div>
        <button class="btn ghosted small" data-act="d-quit">Leave duel</button>
      </div></div>`;
  }

  // ------------------------------------------------------------------ Field Medals
  medalsHtml(): string {
    const p = this.p;
    const got = MEDALS.reduce((n, m) => n + claimedTier(p, m.id), 0);
    const st = p.streak;
    const cards = MEDALS.map((m) => {
      const c = claimedTier(p, m.id);
      const r = reached(p, m);
      const v = m.metric(p);
      const next = m.goals[Math.min(c, 2)];
      const ready = r > c;
      const pct = c >= 3 ? 100 : Math.min(100, (100 * v) / next);
      return `<div class="medal-card t${c} ${ready ? 'ready' : ''}">
        <span class="medallion t${c}" aria-hidden="true"><i class="ic ic-${m.icon}"></i></span>
        <div class="mc-t"><b>${esc(m.name)}</b>${c ? `<span class="mtier t${c}">${TIER_NAME[c]}</span>` : ''}<small class="muted">${esc(m.text)}</small>
          <span class="mpips">${m.goals.map((g, i) => `<i class="${i < c ? 'on t' + (i + 1) : i < r ? 'ready' : ''}" title="${TIER_NAME[i + 1]}: ${g}">${g}</i>`).join('')}</span>
          ${c >= 3 ? '<small class="good">All tiers complete!</small>' : `<span class="bar xp" aria-label="${v} of ${next}"><i style="width:${pct}%"></i></span><small class="muted">${Math.min(v, next)}/${next} for ${TIER_NAME[c + 1]}</small>`}</div>
        ${ready ? `<button class="btn primary" data-act="medal" data-id="${m.id}">Claim<small>${TIER_NAME[c + 1]}</small></button>` : ''}</div>`;
    }).join('');
    return `<div class="card"><div class="req-head"><h2>Field Medals</h2><span class="chip">${got}/${MEDALS.length * 3} earned</span></div>
      <p class="fine">Long-term goals. Every medal has Bronze, Silver and Gold tiers, each with its own reward.</p>
      ${st ? `<div class="streak-box"><div class="row between"><b><i class="ic ic-spark" aria-hidden="true"></i> Daily streak: ${st.count} day${st.count > 1 ? 's' : ''}</b><small class="muted">Best ${st.best} · ${st.total} check-ins</small></div>${this.streakHtml(st.count)}</div>` : ''}
      <div class="medal-grid">${cards}</div></div>`;
  }

  doClaimMedal(id: string) {
    const m = MEDALS.find((x) => x.id === id);
    const r = claimMedal(this.p, id);
    if (!m || !r) return;
    sfx.fanfare();
    void this.persist();
    this.renderTop(); this.renderResearcher();
    this.modal(`<div class="medal-won t${r.tier}"><div class="exp-rays" aria-hidden="true"></div>
      <span class="medallion big t${r.tier}" aria-hidden="true"><i class="ic ic-${m.icon}"></i></span>
      <p class="ck-kicker">${TIER_NAME[r.tier]} medal</p><h2>${esc(m.name)}</h2>
      <div class="ck-reward"><span>Reward</span><b>${esc(rewardText(r.reward))}</b></div>
      ${r.levels ? `<p class="good" style="text-align:center">Level up! You're now level ${this.p.level}.</p>` : ''}
      <button class="btn primary" data-act="close" style="width:100%">Wonderful!</button></div>`);
  }

  // ------------------------------------------------------------------ Sanctuary
  sanctuaryHtml(): string {
    const p = this.p;
    const day = this.day();
    const ids = residents(p);
    const left = petsLeft(p, day);
    const petted = sanctuary(p, day).petted;
    if (!ids.length) return '<div class="card"><p class="muted">Capture a Lingerling and it will come to live here.</p></div>';
    const hab: Habitat = 'green';
    const phase = phaseOfHour(new Date(this.now()).getHours());
    const spots = ids.map((id, i) => {
      const x = 10 + ((i * 37) % 80), y = 56 + ((i * 29) % 34);
      const done = petted.includes(id);
      return `<button class="resident ${done ? 'petted' : ''}" data-act="pet" data-id="${id}" style="left:${x}%;top:${y}%;--d:${(i * 1.7) % 6}s;--dx:${i % 2 ? -1 : 1}" aria-label="Pet ${esc(SPECIES_BY_ID[id].name)}${done ? ' (already petted today)' : ''}">${creatureSvg(id, { size: 64 })}<span class="rhearts">${this.hearts(id)}</span></button>`;
    }).join('');
    return `<div class="card"><div class="req-head"><h2>Sanctuary</h2><span class="chip ${left ? '' : 'muted'}">${left}/${PETS_PER_DAY} pets left today</span></div>
      <p class="fine">Your Lingerlings relax here. Tap one to give it a pet: +3 Bond each, up to ${PETS_PER_DAY} a day. Your closest friends come first.</p>
      <div class="sanct">${backdropSvg(hab, phase)}<div class="sanct-yard">${spots}</div></div></div>`;
  }

  doPet(id: string, btn: HTMLElement) {
    const r = pet(this.p, id, this.day());
    if (!r.ok) { this.toast(r.why!); return; }
    sfx.pet();
    void this.persist();
    btn.classList.add('petting');
    const burst = document.createElement('span');
    burst.className = 'heart-burst'; burst.setAttribute('aria-hidden', 'true');
    burst.innerHTML = '<i>♥</i><i>♥</i><i>♥</i><i>♥</i><i>♥</i>';
    btn.appendChild(burst);
    this.toast(r.text!);
    setTimeout(() => { if (this.view === 'station' && this.stationTab === 'sanctuary') this.renderStation(); }, 1100);
  }

  lessonsHtml(): string {
    const d = this.day();
    const qs = quizForDay(d, this.p);
    const st = quizState(this.p, d);
    const right = st.answers.filter((a, i) => a !== null && a === qs[i].answer).length;
    const answered = st.answers.filter((a) => a !== null).length;
    const qHtml = qs.map((q, i) => {
      const a = st.answers[i];
      const done = a !== null;
      return `<div class="quiz-q ${done ? (a === q.answer ? 'right' : 'wrong') : ''}">
        <div class="qhead"><span class="qn">${i + 1}</span>${q.species && this.p.guide[q.species] ? creatureSvg(q.species, { size: 48, flat: true }) : q.types ? `<span class="qtypes">${q.types.map((t) => typeIcon(t, 22)).join('')}</span>` : ''}<b>${esc(q.prompt)}</b></div>
        <div class="qopts">${q.options.map((o, j) => `<button class="qopt ${done && j === q.answer ? 'correct' : ''} ${done && j === a && a !== q.answer ? 'picked' : ''}" data-act="quiz" data-i="${i}" data-c="${j}" ${done ? 'aria-disabled="true" data-why="Already answered — new questions tomorrow"' : ''}>${esc(o)}</button>`).join('')}</div>
        ${done ? `<p class="qexplain">${a === q.answer ? `<b>Correct!</b> +${QUIZ_XP} XP, +${QUIZ_COINS} coins.` : '<b>Not quite.</b> +5 XP for trying.'} ${esc(q.explain)}</p>` : ''}
      </div>`;
    }).join('');
    return `<div class="rs-grid">
      <div class="card"><div class="req-head"><h2>Today’s lesson</h2><span class="badge">${right}/3 right</span></div>
        <p class="fine">Three new questions every day. Each right answer: +${QUIZ_XP} XP and +${QUIZ_COINS} coins. Get all three for a Gilded Jar.</p>
        ${qHtml}
        ${answered === 3 ? `<p class="note">${right === 3 ? 'Perfect lesson! See you tomorrow, top student.' : 'Lesson finished. New questions tomorrow!'}</p>` : ''}
        <p class="fine">Lessons passed: ${station(this.p).lessons ?? 0}</p></div>
      <div class="card"><div class="req-head"><h2>Type chart</h2><button class="info" data-act="type-chart" aria-label="Type chart help">ⓘ</button></div>
        <p class="fine">Every Lingerling has a type. Your <b>lead companion</b> sets your type in encounters.</p>
        ${this.typeChartHtml()}</div>
    </div>`;
  }

  typeChartHtml(): string {
    return `<div class="tchart">${TYPE_IDS.map((t) => `<div class="trow">${typeChip(t, { plain: true })}<span class="tarrow" aria-label="beats">➜</span><span class="tbeats">${STRONG[t].map((x) => typeChip(x, { small: true })).join('')}</span></div>`).join('')}</div>`;
  }

  openTypeChart() {
    this.modal(`<h2>Type chart</h2>
      <p>Every Lingerling has one of 11 types. In an encounter, your <b>lead companion</b> (the first one in Researcher → Companions) sets your type.</p>
      <ul class="help-list"><li><b>Strong</b>: your hits do <b>×1.5</b> Flux damage.</li><li><b>Weak</b>: if its type beats yours, your hits do ×0.75 — and its hits on you do ×1.5.</li><li>No companion equipped? Everything is ×1.</li></ul>
      ${this.typeChartHtml()}
      <p class="fine">Tip: before a big encounter, open Companions and tap <b>Make lead</b> on the Lingerling whose type beats your target.</p>
      <button class="btn wide" data-act="close">Close</button>`);
  }

  doQuiz(i: number, c: number) {
    this.msgs = [];
    const r = answerQuiz(this.p, this.day(), i, c, this.msgs);
    if (!r.ok) { this.toast(r.why!); return; }
    if (r.correct) sfx.capture(); else sfx.tap();
    void this.persist();
    this.toast(r.correct ? `Correct! +${r.xp} XP, +${r.coins} coins.` : `Not quite — +${r.xp} XP for trying.`);
    if (r.levels) this.msgs.push(`Level up! You are now level ${this.p.level}.`);
    this.flushMsgs();
    this.renderStation();
    this.renderTop();
  }

  clinicHtml(): string {
    const p = this.p;
    const now = this.now();
    const d = this.day();
    const hp = currentHp(p, now), mhp = maxHp(p);
    const owned = SPECIES.filter((s) => (p.guide[s.id]?.captures ?? 0) > 0)
      .sort((a, b) => Number(p.companions.includes(b.id)) - Number(p.companions.includes(a.id)) || bondOf(p, b.id) - bondOf(p, a.id) || a.name.localeCompare(b.name));
    const shown = this.careAll ? owned : owned.slice(0, 6);
    const left = checkupsLeft(p, d);
    return `<div class="rs-grid">
      <div class="card"><h2>Patch me up</h2>
        <div class="row between" style="margin:4px 0"><span>Your HP</span><b>${hp}/${mhp}</b></div><div class="bar hp"><i style="width:${(100 * hp) / mhp}%"></i></div>
        <p class="fine">Free, any time. Also ends the 30-second rest after a defeat.</p>
        <button class="btn blue" data-act="heal" ${hp >= mhp && now >= p.recoverUntil ? 'aria-disabled="true" data-why="You are already fully healed"' : ''}>Heal me</button></div>
      <div class="card"><h2>Bond</h2>
        <p class="fine">Bond is how close you are with each Lingerling. It grows with checkups, treats, expeditions and every encounter you share as companions.</p>
        <ul class="bond-levels">${BOND_LEVELS.map((l) => `<li><span class="hearts">${Array.from({ length: 4 }, (_, i) => `<i class="${i < BOND_LEVELS.indexOf(l) + 1 ? 'on' : ''}">♥</i>`).join('')}</span><b>${l.name}</b><small>${l.min}+${l.boost ? ` · +${l.boost} team boost` : ''}</small></li>`).join('')}</ul></div>
    </div>
    <div class="card"><div class="req-head"><h2>Checkups & treats</h2><span class="badge">${left}/${CHECKUPS_PER_DAY} free checkups</span></div>
      ${owned.length ? `<div class="care-grid">${shown.map((s) => {
        const c = canCare(p, s.id);
        const had = hadCheckup(p, s.id, d);
        return `<div class="care hab-${s.habitat}"><button class="care-art" data-act="entry" data-id="${s.id}" aria-label="${esc(s.name)} details">${creatureSvg(s.id, { size: 64 })}</button>
          <div class="care-info"><b>${esc(s.name)}</b>${p.companions.includes(s.id) ? '<small class="chip">Companion</small>' : ''}${this.bondHtml(s.id, true)}
          <div class="row" style="gap:6px"><button class="btn" data-act="checkup" data-id="${s.id}" ${!c.ok ? `aria-disabled="true" data-why="${esc(c.why!)}"` : had ? 'aria-disabled="true" data-why="Already checked today"' : !left ? 'aria-disabled="true" data-why="No free checkups left — come back tomorrow, or give a treat"' : ''}>${had ? 'Checked ✓' : 'Checkup'}<small>free · Bond +8</small></button>
          <button class="btn gold" data-act="treat-menu" data-id="${s.id}" ${!c.ok ? `aria-disabled="true" data-why="${esc(c.why!)}"` : ''}>Treat<small>Bond +12–15</small></button></div></div></div>`;
      }).join('')}</div>
      ${owned.length > 6 ? `<button class="btn ghost wide" data-act="care-all">${this.careAll ? 'Show fewer' : `Show all ${owned.length}`}</button>` : ''}` : '<p class="muted">Capture a Lingerling first, then bring it here for a checkup.</p>'}
    </div>`;
  }

  openTreats(id: string) {
    const sp = SPECIES_BY_ID[id];
    this.modal(`<div class="detail">${creatureSvg(id, { size: 80 })}<div><h2>A treat for ${esc(sp.name)}</h2>${this.bondHtml(id, true)}</div></div>
      ${(Object.keys(TREATS) as TreatId[]).map((t) => { const x = TREATS[t]; const have = x.pay === 'coins' ? this.p.coins : this.p.residue; return `<button class="treat" data-act="treat" data-id="${id}" data-t="${t}" ${have < x.cost ? `aria-disabled="true" data-why="Needs ${x.cost} ${x.pay === 'coins' ? 'coins' : 'Residue'}"` : ''}><i class="ic ic-${x.pay === 'coins' ? 'coin' : 'residue'}" aria-hidden="true"></i><span><b>${x.name}</b><small>${x.text}</small></span><em>${x.cost} ${x.pay === 'coins' ? 'coins' : 'Residue'}<br>Bond +${x.bond}</em></button>`; }).join('')}
      <button class="btn wide" data-act="close">Close</button>`);
  }

  doCare(fn: () => { ok: boolean; why?: string; text?: string }) {
    const r = fn();
    if (!r.ok) { this.toast(r.why!); return; }
    sfx.attune();
    void this.persist();
    this.toast(r.text!);
    this.flushMsgs();
    this.renderStation();
    this.renderTop();
  }

  expeditionsHtml(): string {
    const p = this.p;
    const now = this.now();
    const st = station(p);
    const slots = expeditionSlots(p);
    const slotHtml = Array.from({ length: slots }, (_, i) => {
      const e = st.expeditions[i];
      if (!e) return `<div class="exp-slot empty"><i class="ic ic-team" aria-hidden="true"></i><b>Free slot</b><small class="muted">Pick a place below to send a Lingerling.</small></div>`;
      const d = DESTS[e.dest];
      const sp = SPECIES_BY_ID[e.id];
      const done = now >= e.end;
      const pct = Math.min(100, (100 * (now - e.start)) / (e.end - e.start));
      const r = expeditionReward(e);
      return `<div class="exp-slot ${done ? 'done' : ''}" style="--d1:${d.colors[0]};--d2:${d.colors[1]}">
        <div class="exp-top">${creatureSvg(e.id, { size: 64, flat: true })}<div><b>${esc(sp.name)}</b><small>${esc(d.name)}${r.match ? ' · <span class="match">type match!</span>' : ''}</small></div></div>
        <div class="bar exp"><i style="width:${pct}%"></i></div>
        ${done ? `<button class="btn primary wide" data-act="exp-claim" data-i="${i}">Claim rewards</button>` : `<small class="muted">Back in ${fmtLong(e.end - now)} · about ${r.coins} coins, ${r.residue} Residue${r.jars ? ', a Field Jar' : ''}</small>`}
      </div>`;
    }).join('');
    const destHtml = DEST_IDS.map((id) => {
      const d = DESTS[id];
      const locked = p.level < d.level;
      return `<button class="dest" style="--d1:${d.colors[0]};--d2:${d.colors[1]}" data-act="exp-dest" data-v="${id}" ${locked ? `aria-disabled="true" data-why="Reach level ${d.level} to explore ${esc(d.name)}"` : st.expeditions.length >= slots ? 'aria-disabled="true" data-why="All expedition slots are busy — wait for one to come back"' : ''}>
        <span class="dest-name"><b>${esc(d.name)}</b><em>${d.minutes >= 60 ? `${d.minutes / 60} h` : `${d.minutes} min`}</em></span>
        <small>${esc(d.blurb)}</small>
        <span class="dest-types">${d.types.map((t) => typeChip(t, { small: true })).join('')}</span>
        <span class="dest-loot"><i class="ic ic-coin" aria-hidden="true"></i> ${d.coins}+ <i class="ic ic-residue" aria-hidden="true"></i> ${d.residue}+${d.minutes >= 120 ? ' <i class="ic ic-jar" aria-hidden="true"></i> 1' : ''}</span>
        ${locked ? `<span class="lock">Level ${d.level}</span>` : ''}</button>`;
    }).join('');
    return `<div class="card"><div class="req-head"><h2>Out exploring</h2><span class="badge">${st.expeditions.length}/${slots}</span></div><div class="exp-slots">${slotHtml}</div>
        <p class="fine">Expeditions run in real time — even with the app closed. ${slots < 3 ? 'A third slot opens at level 6.' : ''}</p></div>
      <div class="card"><h2>Where to?</h2>
        <p class="fine">Send a Lingerling that isn't a companion. If its type matches the place, it brings back <b>×1.5 coins</b>, extra Residue and a better chance to make a new friend — a Lingerling that joins your collection!</p>
        <div class="dests">${destHtml}</div>
        <p class="fine">Trips taken: ${st.trips ?? 0}</p></div>`;
  }

  openExpPicker(dest: DestId) {
    const d = DESTS[dest];
    const p = this.p;
    const cand = SPECIES.filter((s) => (p.guide[s.id]?.captures ?? 0) > 0)
      .map((s) => ({ s, c: canSend(p, s.id, dest), r: expeditionReward({ dest, id: s.id, start: 0, end: 0, seed: 1 }) }))
      .sort((a, b) => Number(b.c.ok) - Number(a.c.ok) || Number(b.r.match) - Number(a.r.match) || b.r.coins - a.r.coins);
    this.modal(`<h2>${esc(d.name)}</h2><p class="fine">${esc(d.blurb)} Takes ${d.minutes >= 60 ? `${d.minutes / 60} hour${d.minutes > 60 ? 's' : ''}` : `${d.minutes} minutes`}. Best types: ${d.types.map((t) => typeChip(t, { small: true })).join(' ')}</p>
      ${cand.length ? `<div class="pick-list">${cand.map(({ s, c, r }) => `<button class="pick ${r.match ? 'match' : ''}" data-act="exp-send" data-id="${s.id}" data-v="${dest}" ${c.ok ? '' : `aria-disabled="true" data-why="${esc(c.why!)}"`}>${creatureSvg(s.id, { size: 48, flat: true })}<span><b>${esc(s.name)}</b><small>${typeIcon(s.type, 14)} ${TYPES[s.type].label}${r.match ? ' · <span class="match">type match ×1.5</span>' : ''}</small></span><em>${c.ok ? `~${r.coins} coins` : esc(c.why!)}</em></button>`).join('')}</div>` : '<p class="muted">Capture a Lingerling first.</p>'}
      <button class="btn wide" data-act="close">Cancel</button>`);
  }

  doSend(id: string, dest: DestId) {
    const r = sendExpedition(this.p, id, dest, this.now());
    if (!r.ok) { this.toast(r.why!); return; }
    sfx.tap();
    void this.persist();
    this.closeModal();
    this.toast(`${SPECIES_BY_ID[id].name} sets off for ${DESTS[dest].name}!`);
    this.renderStation();
    this.renderTop();
  }

  /** Numbers in the open modal tick up from 0 (instant with reduced motion). */
  countUp() {
    const els = [...document.querySelectorAll<HTMLElement>('#modal [data-count]')];
    if (this.reducedMotion) return;
    const t0 = performance.now() + 450;
    const step = (now: number) => {
      let busy = false;
      els.forEach((el, i) => {
        const n = Number(el.dataset.count), k = Math.min(1, Math.max(0, (now - t0 - i * 140) / 700));
        el.textContent = String(Math.round(n * (1 - Math.pow(1 - k, 3))));
        if (k < 1) busy = true;
      });
      if (busy && els[0]?.isConnected) requestAnimationFrame(step);
    };
    els.forEach((el) => { el.textContent = '0'; });
    requestAnimationFrame(step);
  }

  doClaim(i: number) {
    const e = station(this.p).expeditions[i];
    if (!e) return;
    this.msgs = [];
    const r = claimExpedition(this.p, i, this.now(), this.msgs);
    if (!r.ok) { this.toast(r.why!); return; }
    const w = r.reward!;
    sfx.fanfare();
    void this.persist();
    const sp = SPECIES_BY_ID[e.id];
    const f = w.find ? SPECIES_BY_ID[w.find] : null;
    const d = DESTS[e.dest];
    const confetti = Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${[d.colors[0], d.colors[1], '#fff3b0', '#ff8a5c'][i % 4]};animation-delay:${0.25 + (i % 9) * 0.09}s;--r:${(i * 61) % 360}deg"></i>`).join('');
    const tiles = [
      { ic: 'coin', n: w.coins, label: 'coins', cls: 'gold' },
      { ic: 'residue', n: w.residue, label: 'Residue', cls: 'violet' },
      ...(w.jars ? [{ ic: 'jar', n: w.jars, label: w.jars > 1 ? 'jars' : 'jar', cls: 'blue' }] : []),
      { ic: '', n: w.bond, label: 'Bond', cls: 'pink' },
    ];
    this.modal(`<div class="exp-result exp-win">
      <div class="levelup exp-ribbon"><div class="confetti" aria-hidden="true">${confetti}</div><div class="ribbon">EXPEDITION COMPLETE!</div></div>
      <div class="exp-hero" style="--d0:${d.colors[0]};--d1:${d.colors[1]}">
        <div class="exp-rays" aria-hidden="true"></div>
        <div class="burst" aria-hidden="true"><b></b><b></b>${'<i></i>'.repeat(10)}</div>
        <div class="exp-figs">${creatureSvg(e.id, { size: 120, live: true })}${f ? `<span class="plus">+</span>${creatureSvg(f.id, { size: 104, aura: true, live: true })}` : ''}</div>
        <span class="exp-plaque">${esc(d.name)}</span>
        ${w.match ? '<span class="exp-stamp">TYPE MATCH<small>×1.5 coins · +1 Residue</small></span>' : ''}
      </div>
      <h2 class="exp-title">${esc(sp.name)} is back!</h2>
      <p class="exp-sub">Home safe from ${esc(d.name)}, pockets full of treasure.</p>
      <div class="exp-tiles" style="--n:${tiles.length}">${tiles.map((t, i) => `<div class="exp-tile ${t.cls}" style="animation-delay:${0.45 + i * 0.14}s">${t.ic ? `<i class="ic ic-${t.ic}" aria-hidden="true"></i>` : '<span class="heart" aria-hidden="true">♥</span>'}<b>+<span data-count="${t.n}">${t.n}</span></b><small>${t.label}</small></div>`).join('')}</div>
      ${f ? `<div class="exp-find${r.newFind ? ' new' : ''}">${r.newFind ? '<b>✦ New Lingerling! ✦</b>' : '<b>A friend tagged along!</b>'}<span>${esc(f.name)} followed ${esc(sp.name)} home and joined your collection${r.newFind ? '' : ' (+1 copy)'}.</span></div>` : ''}
      <button class="btn primary wide exp-go" data-act="close">Hooray!</button></div>`);
    this.countUp();
    this.flushMsgs();
    this.renderStation();
    this.renderTop();
  }

  /** Researcher → Lingerlings: your caught Lingerlings as a 3×3 grid of cards, paged. */
  lingerlingsHtml(): string {
    const p = this.p;
    const caught = SPECIES.filter((s) => (p.guide[s.id]?.captures ?? 0) > 0);
    if (!caught.length) return `<div class="card"><h2>Your Lingerlings</h2><p>No Lingerlings yet. Find a signal on the map, bring it into the capture band and Bind it.</p><button class="btn blue" data-act="tab" data-v="explore">Go exploring</button></div>`;
    const per = 9;
    const pages = Math.ceil(caught.length / per);
    this.lingerPage = Math.max(0, Math.min(pages - 1, this.lingerPage));
    const pageItems = caught.slice(this.lingerPage * per, this.lingerPage * per + per);
    const totalCaps = caught.reduce((a, s) => a + (p.guide[s.id]?.captures ?? 0), 0);
    return `<div class="card lgrid-card">
      <div class="row between lg-head"><div><h2>Your Lingerlings</h2><small class="muted">${caught.length} species · ${totalCaps} captured · tap one for details</small></div>
        ${pages > 1 ? `<div class="pager"><button class="pg" data-act="lpage" data-d="-1" ${this.lingerPage === 0 ? 'aria-disabled="true" data-why="First page"' : ''} aria-label="Previous page">‹</button><span>${this.lingerPage + 1}/${pages}</span><button class="pg" data-act="lpage" data-d="1" ${this.lingerPage >= pages - 1 ? 'aria-disabled="true" data-why="Last page"' : ''} aria-label="Next page">›</button></div>` : ''}</div>
      <div class="lgrid">${pageItems.map((s) => {
        const g = p.guide[s.id];
        const eq = p.companions.includes(s.id);
        const b = companionBoost(s.id, p.guide, p.bond);
        const ready = s.evolution && evolutionChecks(p, s.id, this.now(), this.tz).ok;
        return `<button class="lcard hab-${s.habitat} ${eq ? 'eq' : ''}" data-act="entry" data-id="${s.id}" aria-label="${esc(s.name)}${eq ? ', equipped' : ''}">
          ${eq ? '<span class="eq-ribbon">Equipped</span>' : ''}${ready ? '<span class="evo-dot" title="Ready to evolve"><i class="ic ic-spark"></i></span>' : ''}
          <span class="lart h-bg-${s.habitat}">${creatureSvg(s.id, { size: 84, variant: !!g?.variants && false })}</span>
          <b>${esc(s.name)}</b>
          <span class="lmeta">${typeIcon(s.type, 16)}${rarityChip(s.tier, s.id)}<small>×${copiesOf(p, s.id)}</small></span>
          ${onExpedition(p, s.id) ? '<small class="laway">Exploring</small>' : b ? `<small class="lboost">+${b.amount} ${BOOST_LABEL[b.stat]}</small>` : ''}
          ${bondOf(p, s.id) ? `<span class="hearts" aria-label="Bond ${bondOf(p, s.id)}">${this.hearts(s.id)}</span>` : ''}
        </button>`;
      }).join('')}${Array.from({ length: per - pageItems.length }, () => '<span class="lcard empty" aria-hidden="true"><i class="ic ic-lingerling"></i></span>').join('')}</div>
    </div>`;
  }

  /** Researcher → Companions: your team, what each one boosts, and the totals. */
  teamHtml(): string {
    const p = this.p;
    const t = teamBonus(p.companions, p.guide, p.bond);
    const icon: Record<string, string> = { power: 'ap', perception: 'spark', resolve: 'gilded', focus: 'residue' };
    const slot = (i: number) => {
      const id = p.companions[i];
      if (!id) return `<div class="tslot empty"><span class="tslot-art"><i class="ic ic-team"></i></span><b>Empty slot</b><small class="muted">Equip a Lingerling to gain its ability and a stat boost.</small><button class="btn blue" data-act="rtab" data-v="lingerlings">Choose a Lingerling</button></div>`;
      const sp = SPECIES_BY_ID[id];
      const b = companionBoost(id, p.guide, p.bond);
      return `<div class="tslot hab-${sp.habitat}">${i === 0 ? '<span class="lead-tag">Lead · sets your battle type</span>' : ''}<span class="tslot-art h-bg-${sp.habitat}">${creatureSvg(id, { size: 104, aura: true, live: true })}</span>
        <b>${esc(sp.name)}</b><span class="lmeta">${typeChip(sp.type, { small: true })}${rarityChip(sp.tier, id)}<span class="chip h-${sp.habitat}">${HABITAT_LABEL[sp.habitat]}</span></span>
        <div class="tbond">${this.bondHtml(id, true)}</div>
        ${b ? `<div class="boost-chip"><i class="ic ic-${icon[b.stat]}" aria-hidden="true"></i> +${b.amount} ${BOOST_LABEL[b.stat]}<small>${b.parts.join(' · ')}</small></div>` : ''}
        <p class="tslot-ab"><b>${esc(sp.companion.name)}</b> — ${esc(sp.companion.text)} <span class="muted">(cooldown ${sp.companion.cooldown})</span></p>
        <div class="row" style="gap:6px;flex-wrap:wrap;justify-content:center">${i > 0 ? `<button class="btn blue" data-act="make-lead" data-id="${id}">Make lead</button>` : ''}<button class="btn" data-act="entry" data-id="${id}">Details</button><button class="btn ghost" data-act="equip" data-id="${id}">Unequip</button></div></div>`;
    };
    const baseHp = 30 + 6 * p.attrs.resolve + 3 * (p.level - 1);
    const baseFocus = 6 + Math.floor(p.attrs.perception / 2);
    const rows: [string, string, number, number, number, string][] = [
      ['ap', 'Power', p.attrs.power, t.power, p.attrs.power + t.power, `Probe deals ${12 + 4 * (p.attrs.power + t.power) + p.level - 1} Flux`],
      ['spark', 'Perception', p.attrs.perception, t.perception, p.attrs.perception + t.perception, `+${3 * (p.attrs.perception + t.perception)}% Bind chance`],
      ['gilded', 'Resolve', p.attrs.resolve, t.resolve, p.attrs.resolve + t.resolve, `Brace blocks ${Math.round(Math.min(0.9, 0.5 + 0.08 * (p.attrs.resolve + t.resolve)) * 100)}%`],
      ['note', 'Max HP', baseHp, maxHp(p) - baseHp, maxHp(p), 'from Resolve and level'],
      ['residue', 'Max Focus', baseFocus, maxFocus(p) - baseFocus, maxFocus(p), 'for Attune and skills'],
    ];
    return `<div class="card"><div class="req-head"><h2>Your team</h2><span class="badge">${p.companions.length}/2</span></div>
        <div class="tslots">${slot(0)}${slot(1)}</div>
        ${t.pair ? `<p class="pair-banner"><i class="ic ic-spark" aria-hidden="true"></i> Habitat pair! Two ${HABITAT_LABEL[(Object.keys(HABITAT_BOOST) as (keyof typeof HABITAT_BOOST)[]).find((h) => HABITAT_BOOST[h] === t.pair)!]} companions: +1 extra ${BOOST_LABEL[t.pair]}.</p>` : ''}
      </div>
      <div class="rs-grid">
      <div class="card"><h2>Team boosts</h2>
        <table class="stat-table"><thead><tr><th>Stat</th><th>You</th><th>Team</th><th>Total</th></tr></thead><tbody>
        ${rows.map(([ic, name, base, add, total, eff]) => `<tr class="${add > 0 ? 'up' : ''}"><td><i class="ic ic-${ic}" aria-hidden="true"></i> ${name}<small>${eff}</small></td><td>${base}</td><td>${add > 0 ? `+${add}` : '—'}</td><td><b>${total}</b></td></tr>`).join('')}
        </tbody></table>
        <p class="fine">Team boosts apply in every encounter, on top of the attributes you train in Skills.</p></div>
      <div class="card"><h2>How boosts work</h2>
        <ul class="boost-rules">
          <li><span class="chip h-urban">Urban</span> <i class="ic ic-ap"></i> +Power</li>
          <li><span class="chip h-transit">Transit</span> <i class="ic ic-spark"></i> +Perception</li>
          <li><span class="chip h-green">Green</span> <i class="ic ic-gilded"></i> +Resolve (HP and Brace)</li>
          <li><span class="chip h-water">Water</span> <i class="ic ic-residue"></i> +Max Focus</li>
        </ul>
        <p class="fine">Common and Uncommon give +1, Rare and Evolved +2, Ultra Rare and Legendary +3. A mastered Lingerling (5+ captures) adds +1. Bond: Close +1, Best friends +2 (raise it at Dr. Mossby’s clinic). Two companions from the same habitat earn a +1 pair bonus.</p>
        <p class="fine"><b>Your lead</b> (the first companion) sets your type in encounters: ×1.5 against types it beats, ×0.75 against types that resist it. <button class="linkbtn" data-act="type-chart">See the type chart</button></p></div>
      </div>`;
  }

  doExport() {
    const blob = new Blob([exportSave(this.save)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fieldmarks-save-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    this.toast('Save exported.');
  }

  async doImport(text: string) {
    const r = importSave(text);
    if (!r.ok) { this.toast('Import failed: ' + r.error); return; }
    this.save = r.save;
    setMuted(this.save.settings.muted);
    await this.persist();
    this.toast('Save imported.');
    await this.enterMode(this.mode ?? this.save.lastMode ?? 'demo');
    this.setView('researcher');
  }

  confirmReset() {
    this.modal(`<h2>Reset ${this.mode} progress?</h2><p>This erases the ${this.mode} profile on this device. Export a backup first if you might want it.</p><div class="row"><button class="btn primary" data-act="reset-yes">Reset</button><button class="btn" data-act="close">Cancel</button></div>`);
  }
  doReset() {
    if (!this.mode) return;
    delete this.save.profiles[this.mode];
    this.closeModal();
    void this.enterMode(this.mode);
  }

  requestsHtml(compact = false): string {
    const st = this.p.requests;
    if (!st) return '';
    const all = st.done.every(Boolean);
    return `<div class="requests ${compact ? 'compact' : ''}" aria-label="Daily Requests">
      <div class="req-head"><b><i class="ic ic-requests" aria-hidden="true"></i> Daily Requests</b><button class="info" data-act="req-info" aria-label="What are Daily Requests?">ⓘ</button></div>
      <small class="muted">${all ? 'All done — bonus earned!' : `Finish all 3 for +${BONUS.coins} coins and +${BONUS.jars} jars · tap one for help`}</small>
      ${st.list.map((r, i) => `<button class="req ${st.done[i] ? 'done' : ''}" data-act="req" data-i="${i}" aria-label="${esc(r.text)}: ${st.progress[i]} of ${r.target}. Tap for details.">
        <span class="req-t">${st.done[i] ? '✅' : '⬜️'} ${esc(r.text)}<span class="chev" aria-hidden="true">›</span></span>
        <span class="req-m">${st.progress[i]}/${r.target} · <i class="ic ic-coin" aria-hidden="true"></i> ${r.coins}${r.jars ? ` · <i class="ic ic-jar" aria-hidden="true"></i> ${r.jars}` : ''}</span>
        <i class="req-bar" style="width:${(100 * st.progress[i]) / r.target}%"></i></button>`).join('')}</div>`;
  }

  requestsResetIn(): string {
    const now = this.now();
    const next = (localDay(now, this.tz) + 1) * 86_400_000 - this.tz * 60_000;
    const m = Math.max(0, Math.round((next - now) / 60_000));
    return `${Math.floor(m / 60)}h ${m % 60}m`;
  }

  openRequest(i: number) {
    const st = this.p.requests;
    if (!st || !st.list[i]) return;
    const r = st.list[i];
    const h = requestHelp(r);
    const done = st.done[i];
    const pct = Math.round((100 * st.progress[i]) / r.target);
    this.modal(`<div class="req-modal">
      <div class="row between"><h2>${done ? '✅ ' : ''}${esc(h.title)}</h2></div>
      <div class="bar xp" aria-label="Progress ${st.progress[i]} of ${r.target}"><i style="width:${pct}%"></i></div>
      <p class="row between" style="margin:4px 0 10px"><b>${st.progress[i]} / ${r.target} done</b><span>Reward: <i class="ic ic-coin" aria-hidden="true"></i> ${r.coins}${r.jars ? ` + <i class="ic ic-jar" aria-hidden="true"></i> ${r.jars} Field Jar` : ''}</span></p>
      <h3>What it means</h3><p>${esc(h.what)}</p>
      <h3>How to do it</h3><ol class="how">${h.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <p class="tipbox">💡 ${esc(h.tip)}</p>
      <p class="fine">${done ? 'Completed — reward already added.' : 'Progress counts automatically; no need to claim.'} New requests in ${this.requestsResetIn()}.</p>
      <div style="display:grid;gap:8px">${done ? '' : `<button class="btn primary wide" data-act="req-go" data-i="${i}">${esc(h.go)}</button>`}
      <button class="btn wide" data-act="close">Got it</button></div></div>`);
  }

  openRequestsInfo() {
    this.modal(`<h2><i class="ic ic-requests" aria-hidden="true"></i> ${REQUESTS_INFO.title}</h2>
      <ul class="how">${REQUESTS_INFO.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      ${this.requestsHtml()}
      <p class="fine">New requests in ${this.requestsResetIn()}.</p>
      <button class="btn wide" data-act="close">Close</button>`);
  }

  /** "Show me": jump to a signal that fits the request (or run a Survey). */
  requestGo(i: number) {
    const r = this.p.requests?.list[i];
    if (!r) return;
    this.closeModal();
    if (r.kind === 'quiz' || r.kind === 'care' || r.kind === 'expedition') {
      this.stationTab = r.kind === 'quiz' ? 'wren' : r.kind === 'care' ? 'mossby' : 'juno';
      this.setView('station');
      return;
    }
    this.setView('explore');
    this.sheetOpen = true;
    if (r.kind === 'survey') {
      const ready = this.pos && this.now() >= this.p.lastSurveyAt + surveyCooldownMs(this.p);
      if (ready) this.survey(); else this.toast(this.pos ? 'Survey is recharging — the button shows the time left.' : 'Survey needs a position first.');
      this.renderSheet();
      setTimeout(() => this.root.querySelector('[data-act="survey"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
      return;
    }
    const ok = (s: Signal) => s.playable && s.kind !== 'chapter' && (
      r.kind === 'capture-habitat' ? (s.habitat === r.habitat || SPECIES_BY_ID[s.speciesId].habitat === r.habitat)
      : r.kind === 'capture-uncommon' ? SPECIES_BY_ID[s.speciesId].tier >= 2 && SPECIES_BY_ID[s.speciesId].tier !== 4
      : r.kind === 'brace' ? SPECIES_BY_ID[s.speciesId].pattern.some((x) => x.kind === 'charge')
      : true);
    const match = this.signals.find(ok);
    if (match) {
      this.select(match.id);
      this.toast(r.kind === 'capture-habitat' ? `This ${r.habitat} signal fits the request.` : r.kind === 'brace' ? 'This one charges up — Brace when it says "Brace now!".' : 'This signal works for the request.');
    } else {
      this.renderSheet();
      this.toast(r.kind === 'capture-habitat' ? `No ${r.habitat} signals in reach right now. Move toward that kind of place, or tap Survey here.` : 'Nothing matching in reach right now — try Survey here or come back next hour.');
      setTimeout(() => this.root.querySelector('[data-act="survey"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
    }
  }

  openEvoReq(id: string, key: EvoKey) {
    const h = evolutionHelp(this.p, id, key, this.now(), this.tz);
    const met = evolutionChecks(this.p, id, this.now(), this.tz).checks.find((c) => c.key === key)?.met;
    this.modal(`<div class="req-modal">
      <div class="row" style="gap:10px">${creatureSvg(id, { size: 56, flat: true })}<h2>${met ? '✅ ' : ''}${esc(h.title)}</h2></div>
      <p class="statusline ${met ? 'met' : ''}">${met ? 'Met · ' : ''}${esc(h.status)}</p>
      <h3>What it means</h3><p>${esc(h.what)}</p>
      <h3>How to get it</h3><ol class="how">${h.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <p class="tipbox">💡 ${esc(h.tip)}</p>
      <div style="display:grid;gap:8px">${!met && h.go ? `<button class="btn primary wide" data-act="evo-go" data-id="${id}" data-go="${h.go}">${esc(h.goLabel)}</button>` : ''}
      <button class="btn wide" data-act="entry" data-id="${id}" data-scroll="evo">← Back to evolution</button></div></div>`);
  }

  openEvoInfo(id?: string) {
    this.modal(`<h2><i class="ic ic-spark" aria-hidden="true"></i> How evolution works</h2><ul class="how">${EVOLUTION_INFO.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      <div style="display:grid;gap:8px">${id ? `<button class="btn wide" data-act="entry" data-id="${id}" data-scroll="evo">← Back</button>` : '<button class="btn wide" data-act="close">Close</button>'}</div>`);
  }

  evoGo(id: string, go: string) {
    const sp = SPECIES_BY_ID[id];
    this.closeModal();
    if (go === 'battle') { this.setView('battle'); return; }
    if (go === 'shop') { this.openShop(); return; }
    this.setView('explore');
    this.sheetOpen = true;
    const playable = this.signals.filter((s) => s.playable && s.kind !== 'chapter');
    const match = go === 'find-species' ? playable.find((s) => s.speciesId === id) : playable[0];
    if (match) {
      this.select(match.id);
      this.toast(go === 'find-species' ? `A ${sp.name} is in reach.` : go === 'disperse' ? 'Bring it into the capture band, then tap Disperse.' : 'This signal is in reach.');
      return;
    }
    this.renderSheet();
    this.toast(go === 'find-species' ? `No ${sp.name} in reach right now. Try Survey here, look around ${sp.habitat} places, or check back next hour.` : 'Nothing in reach right now — try Survey here or come back next hour.');
    setTimeout(() => this.root.querySelector('[data-act="survey"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
  }

  evolveNow(id: string) {
    const before = SPECIES_BY_ID[id];
    const r = evolve(this.p, id, this.now(), this.tz);
    if (!r.ok) { this.toast(r.why!); return; }
    void this.persist();
    const to = SPECIES_BY_ID[r.to!];
    sfx.levelUp();
    this.modal(`<div class="evo-stage h-bg-${to.habitat}"><div class="evo-from">${creatureSvg(before.id, { size: 130, aura: false })}</div><div class="evo-flash"></div><div class="evo-to">${creatureSvg(to.id, { size: 140, aura: true, live: true })}</div><div class="burst" aria-hidden="true"><b></b><b></b>${'<i></i>'.repeat(10)}</div></div>
      <h2>${esc(before.name)} evolved into ${esc(to.name)}!</h2>
      <p>${esc(to.blurb)}</p>
      <p class="muted">Companion ability — <b>${esc(to.companion.name)}</b>: ${esc(to.companion.text)}</p>
      ${this.p.companions.includes(to.id) ? '<p><i class="ic ic-note" aria-hidden="true"></i> Your equipped companion evolved in place.</p>' : ''}
      <div style="display:grid;gap:8px">${!this.p.companions.includes(to.id) && this.p.companions.length < 2 ? `<button class="btn primary wide" data-act="result-equip" data-id="${to.id}">Equip ${esc(to.name)}</button>` : ''}
      <button class="btn blue wide" data-act="close">Wonderful</button></div>`);
    this.renderTop();
    if (this.view === 'guide') this.renderGuide();
    if (this.view === 'researcher') this.renderResearcher();
  }

  evolutionHtml(id: string): string {
    const s = SPECIES_BY_ID[id];
    if (s.evolvedFrom) return `<h3>Evolution</h3><p class="muted">Evolved from <b>${esc(SPECIES_BY_ID[s.evolvedFrom].name)}</b>.</p>`;
    if (!s.evolution) return '';
    const to = SPECIES_BY_ID[s.evolution.to];
    const known = !!this.p.guide[to.id];
    const { checks, ok } = evolutionChecks(this.p, id, this.now(), this.tz);
    return `<div class="req-head"><h3>Evolution</h3><button class="info" data-act="evo-info" data-id="${id}" aria-label="How evolution works">ⓘ</button></div>
      <div class="evo-row"><div class="portrait">${creatureSvg(id, { size: 64, flat: true })}</div><span class="arrow">➜</span><div class="portrait">${creatureSvg(to.id, { size: 64, silhouette: !known })}</div><div><b>${known ? esc(to.name) : '???'}</b><div class="muted" style="font-size:12px">${known ? esc(to.companion.name) + ': ' + esc(to.companion.text) : 'Evolve to discover it.'}</div></div></div>
      <div class="checks">${checks.map((c) => `<button class="check ${c.met ? 'met' : ''}" data-act="evo-req" data-id="${id}" data-k="${c.key}" aria-label="${esc(c.label)}${c.met ? ' (met)' : ''}. Tap for details."><span>${c.met ? '✅' : '⬜️'} ${esc(c.label)}</span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div>
      <button class="btn ${ok ? 'primary' : ''} wide" data-act="evolve" data-id="${id}" ${ok ? '' : `aria-disabled="true" data-why="${esc(checks.find((c) => !c.met)?.label ?? '')}"`}><i class="ic ic-spark" aria-hidden="true"></i> Evolve</button>`;
  }

  // ------------------------------------------------------------------ shop
  openShopItem(id: ShopHelpId) {
    const h = shopHelp(id);
    const p = this.p;
    const item = SHOP.find((s) => s.id === id);
    const inBattle = !!p.battle;
    const jars = inBattle ? (p.battle!.jars ?? 0) : p.jars;
    const gilded = inBattle ? (p.battle!.gilded ?? 0) : p.gilded;
    const now = this.now();
    const owned = id === 'gilded' ? `You own ${gilded} Gilded Jar${gilded === 1 ? '' : 's'}.` : id === 'thermos' ? `Your AP: ${currentAp(p, now)}/${apMax(p)}${p.lastThermosDay === localDay(now, this.tz) ? ' · already used today' : ''}.` : id === 'sell' ? `You have ${p.residue} Residue.` : `You own ${jars} Field Jar${jars === 1 ? '' : 's'}.`;
    const afford = item ? p.coins >= item.price : p.residue > 0;
    const thermosBlocked = id === 'thermos' && (p.lastThermosDay === localDay(now, this.tz) || currentAp(p, now) >= apMax(p));
    const buyBtn = item
      ? `<button class="btn ${afford && !thermosBlocked ? 'primary' : ''} wide" data-act="buy" data-id="${item.id}" ${afford && !thermosBlocked ? '' : `aria-disabled="true" data-why="${!afford ? `Needs ${item.price} coins` : p.lastThermosDay === localDay(now, this.tz) ? 'One Thermos per day' : 'AP is already full'}"`}>Buy for <i class="ic ic-coin" aria-hidden="true"></i> ${item.price}</button>`
      : `<div class="row"><button class="btn" data-act="sell" data-id="one" ${afford ? '' : 'aria-disabled="true" data-why="No Residue"'}>Sell 1</button><button class="btn" data-act="sell" data-id="all" ${afford ? '' : 'aria-disabled="true" data-why="No Residue"'}>Sell all</button></div>`;
    this.modal(`<div class="req-modal">
      <div class="row" style="gap:10px"><span class="shop-hero" aria-hidden="true"><i class="ic ic-${h.icon}" style="width:48px;height:48px"></i></span><div><h2>${esc(h.title)}</h2><div class="muted">${item ? `<i class="ic ic-coin" aria-hidden="true"></i> ${item.price} coins` : `<i class="ic ic-coin" aria-hidden="true"></i> ${RESIDUE_SELL} coins each`} · you have <i class="ic ic-coin" aria-hidden="true"></i> ${p.coins}</div></div></div>
      <p class="statusline">${esc(owned)}</p>
      <h3>What it is</h3><p>${esc(h.what)}</p>
      <h3>How it works</h3><ol class="how">${h.use.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <h3>When to use it</h3><p>${esc(h.when)}</p>
      <p class="tipbox">💡 ${esc(h.tip)}</p>
      <div style="display:grid;gap:8px">${buyBtn}
      <button class="btn wide" data-act="shop">← Back to shop</button></div></div>`);
  }

  openCoinsInfo() {
    this.modal(`<h2><i class="ic ic-coin" aria-hidden="true"></i> How coins work</h2><ul class="how">${COINS_INFO.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      <p class="statusline">You have <i class="ic ic-coin" aria-hidden="true"></i> ${this.p.coins}.</p>
      <button class="btn wide" data-act="shop">← Back to shop</button>`);
  }

  openShop() {
    if (!this.p) return;
    const p = this.p;
    const now = this.now();
    const inBattle = !!p.battle;
    const jars = inBattle ? (p.battle!.jars ?? 0) : p.jars;
    const gilded = inBattle ? (p.battle!.gilded ?? 0) : p.gilded;
    const thermosUsed = p.lastThermosDay === localDay(now, this.tz);
    const owned: Record<string, string> = { jar: `You have ${jars}`, jar5: `You have ${jars}`, gilded: `You have ${gilded}`, thermos: thermosUsed ? 'Used today' : `AP ${currentAp(p, now)}/${apMax(p)}` };
    this.modal(`<div class="shop-head"><div><h2>Field Supply Shop</h2><p class="muted" style="margin:2px 0 0">Coins are earned by playing — no real money.</p></div><div class="row" style="gap:6px"><button class="info" data-act="coins-info" aria-label="How coins work">ⓘ</button><div class="purse" aria-label="${p.coins} coins"><i class="ic ic-coin" aria-hidden="true"></i> <b>${p.coins}</b></div></div></div>
      <p class="fine" style="margin:6px 0 0">Tap an item to see what it does.</p>
      ${inBattle ? '<p class="note" style="margin:8px 0">Jars you buy now go straight into your current encounter.</p>' : ''}
      <ul class="shop">${SHOP.map((it) => {
        const afford = p.coins >= it.price;
        const blocked = it.id === 'thermos' && (thermosUsed || currentAp(p, now) >= apMax(p));
        const why = !afford ? `Needs ${it.price} coins` : thermosUsed ? 'One Thermos per day' : 'AP is already full';
        return `<li><button class="shop-info" data-act="shop-item" data-id="${it.id}" aria-label="${it.name}: what it does"><span class="ico" aria-hidden="true"><i class="ic ic-${it.icon} xl"></i></span><span class="t"><b>${it.name} <span class="chev" aria-hidden="true">ⓘ</span></b><small>${it.text}</small><small class="muted">${owned[it.id]}</small></span></button>
          <button class="btn ${afford && !blocked ? 'primary' : ''}" data-act="buy" data-id="${it.id}" ${afford && !blocked ? '' : `aria-disabled="true" data-why="${why}"`}><i class="ic ic-coin" aria-hidden="true"></i> ${it.price}</button></li>`;
      }).join('')}</ul>
      <div class="card" style="margin-top:10px"><div class="row between"><div><button class="linkbtn" style="padding:0;color:var(--ink);text-decoration:none" data-act="shop-item" data-id="sell" aria-label="Sell Residue: what it means"><b>Sell Residue ⓘ</b></button><div class="muted" style="font-size:13px">${RESIDUE_SELL} coins each · you have ${p.residue} (crafting is better value: ${JAR_COST} Residue = 1 jar)</div></div></div>
        <div class="row" style="margin-top:6px"><button class="btn" data-act="sell" data-id="one" ${p.residue ? '' : 'aria-disabled="true" data-why="No Residue"'}>Sell 1</button><button class="btn" data-act="sell" data-id="all" ${p.residue ? '' : 'aria-disabled="true" data-why="No Residue"'}>Sell all</button></div></div>
      <p class="fine">Earn coins: captures (10 × rarity, Ultra Rare 120, Legendary 250), Disperse (6 × rarity), level-ups (+25), assignments (+50), chapter (+200) and daily supplies (+${DAILY_COINS}).</p>
      <button class="btn wide" data-act="close">Close</button>`);
  }

  // ------------------------------------------------------------------ ui helpers
  modal(html: string) {
    const m = this.root.querySelector('#modal')!;
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="panel" tabindex="-1">${html}</div></div>`;
    const panel = m.querySelector<HTMLElement>(".panel");
    if (panel) { panel.scrollTop = 0; panel.focus({ preventScroll: true }); }
  }
  closeModal() { this.root.querySelector('#modal')!.innerHTML = ''; }
  private toastTimer = 0;
  private toastUntil = 0;
  private toastQueue: string[] = [];
  /**
   * Show a message. Direct results of a tap replace whatever is showing; `soft` (background)
   * messages wait their turn so they never hide the result of what the player just did.
   */
  toast(msg: string, opts: { soft?: boolean } = {}) {
    if (!msg) return;
    if (opts.soft && Date.now() < this.toastUntil) { if (!this.toastQueue.includes(msg)) this.toastQueue.push(msg); return; }
    this.showToast(msg);
  }
  private showToast(msg: string) {
    const t = this.root.querySelector('#toast')!;
    t.innerHTML = `<div class="toast">${esc(msg)}</div>`;
    clearTimeout(this.toastTimer);
    this.toastUntil = Date.now() + 4200;
    this.toastTimer = window.setTimeout(() => {
      t.innerHTML = '';
      this.toastUntil = 0;
      const next = this.toastQueue.shift();
      if (next) setTimeout(() => this.showToast(next), 250);
    }, 4200);
  }
}

function shortText(id: AbilityId, b: BattleState): string {
  const p = b.player;
  switch (id) {
    case 'probe': return `−${12 + 4 * p.power + p.level - 1} Flux, +1 Focus`;
    case 'brace': return `Block ${Math.round(Math.min(0.9, 0.5 + 0.08 * p.resolve) * 100)}%, +2 Focus`;
    case 'attune': return '+1 Steady (+10%)';
    case 'bind': return `${Math.round(captureOdds(b).p * 100)}% · <i class="ic ic-jar" aria-hidden="true"></i> ${b.jars ?? 0} left`;
    case 'focused-strike': return `−${20 + 6 * p.power + p.level - 1} Flux`;
    case 'read-timing': return 'See ahead, +15% next Bind';
    case 'hold-fast': return 'Block 100%, +1 Focus';
    case 'bind-gilded': return `${Math.round(Math.min(0.95, captureOdds(b).p + 0.15) * 100)}% · <i class="ic ic-gilded" aria-hidden="true"></i> ${b.gilded ?? 0} left`;
    case 'disperse': return 'Release for Residue';
  }
}

/** Browser-specific steps for re-enabling location. */
export function locationHelp(ua = navigator.userAgent): string {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document);
  if (/CriOS/.test(ua)) return 'Chrome on iPhone: Settings app › Privacy & Security › Location Services › Chrome › While Using the App (Precise on). Then in Chrome tap the icon left of the address bar › Permissions › Location.';
  if (/FxiOS/.test(ua)) return 'Firefox on iPhone: Settings app › Privacy & Security › Location Services › Firefox › While Using the App.';
  if (/EdgiOS/.test(ua)) return 'Edge on iPhone: Settings app › Privacy & Security › Location Services › Edge › While Using the App.';
  if (ios) return 'Safari: Settings app › Privacy & Security › Location Services › Safari Websites › While Using, or the aA menu › Website Settings › Location.';
  if (/Android/.test(ua)) return 'Android: tap the icon left of the address bar › Permissions › Location › Allow, and make sure device Location is on.';
  return 'Use the icon left of the address bar to allow Location for this site.';
}

/** Three Lingerlings for the title screen, changing daily. */
function heroLineup(): string[] {
  const pool = SPECIES.filter((s) => s.tier < 4).map((s) => s.id);
  const d = Math.floor(Date.now() / 86_400_000);
  return [pool[d % pool.length], pool[(d * 7 + 3) % pool.length], pool[(d * 13 + 5) % pool.length]].filter((v, i, a) => a.indexOf(v) === i);
}

function jarSvg(gilded: boolean): string {
  const glass = gilded ? '#ffe58a' : '#cfeef5', lid = gilded ? '#c8860a' : '#b98a55', liquid = gilded ? '#f2b93a' : '#7cc6ec';
  return `<svg viewBox="0 0 48 56" width="56" height="64" aria-hidden="true"><rect x="13" y="3" width="22" height="8" rx="2.5" fill="${lid}" stroke="#2b2419" stroke-width="2.4" class="lid"/><path d="M11 14 Q10 11 14 11 H34 Q38 11 37 14 L38 46 Q38 52 32 52 H16 Q10 52 10 46 Z" fill="${glass}" stroke="#2b2419" stroke-width="2.4"/><path d="M11 32 Q24 28 37 32 L37.6 46 Q37.6 50.5 32 50.5 H16 Q10.4 50.5 10.4 46 Z" fill="${liquid}" opacity=".55" class="liquid"/><path d="M16 17 Q15 30 16.4 44" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".9"/><circle cx="29" cy="38" r="3" fill="#fff6c2" class="glint"/></svg>`;
}

function fmtClock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function rarityChip(tier: number, speciesId?: string): string {
  const evolved = speciesId && SPECIES_BY_ID[speciesId]?.evolvedFrom;
  const r = evolved ? EVOLVED_LABEL : RARITY[tier];
  return `<span class="rarity r${evolved ? 'e' : tier}" style="--rc:${r.color}">${r.label}</span>`;
}

function article(word: string) { return /^[aeiou]/i.test(word) ? 'an' : 'a'; }

function fmtDist(m: number) { return m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m'; }

async function geoPermission(): Promise<PermissionState | 'unknown'> {
  try { return (await navigator.permissions.query({ name: 'geolocation' as PermissionName })).state; } catch { return 'unknown'; }
}

function fmtLong(ms: number): string {
  const m = Math.max(1, Math.ceil(ms / 60_000));
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}
