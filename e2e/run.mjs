// End-to-end checks against the production build served under /fieldmark/.
// Usage: npm run build && node e2e/run.mjs [baseUrl]
// Uses emulated iPhone viewports and MOCKED geolocation (Playwright), never a real device.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
import { preview } from 'vite';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';

const OUT = new URL('./out/', import.meta.url).pathname;
const WATER_N = 15; // water-habitat species in the roster
mkdirSync(OUT, { recursive: true });
let server = null;
let BASE = process.argv[2];
if (!BASE) {
  server = await preview({ preview: { port: 4317, strictPort: true }, logLevel: 'silent' });
  BASE = 'http://localhost:4317/fieldmark/';
}
const iPhone = devices['iPhone 13'];
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };
const NYC = { latitude: 40.7536, longitude: -73.9832, accuracy: 15 }; // Bryant Park area (public place)

const browser = await chromium.launch();
const newCtx = (opts = {}) => browser.newContext({ ...iPhone, deviceScaleFactor: 2, ...opts });

async function act(page, id) {
  const sel = `#v-battle [data-act="act"][data-id="${id}"]`;
  await page.waitForSelector(sel);
  await page.click(sel);
  await page.waitForTimeout(380);
}
async function battleState(page) { return page.evaluate(() => { const b = window.__fm.p.battle || window.__fm.lastBattle; return b && JSON.parse(JSON.stringify(b)); }); }
/** UI-driven policy: read the intent + odds shown on screen, choose like a player would. */
async function playUI(page, opts = {}) {
  for (let i = 0; i < 40; i++) {
    const b = await battleState(page);
    if (!b || b.outcome) return b;
    const intent = await page.textContent('#v-battle .intent');
    const odds = Number((await page.textContent('#v-battle .odds b')).replace('%', ''));
    const inBand = b.flux <= b.maxFlux * 0.5;
    if (opts.companion && b.companions.length) {
      const btn = await page.$('#v-battle [data-act="comp"]:not([aria-disabled="true"])');
      if (btn && (inBand || opts.companionAlways)) { await btn.click(); await page.waitForTimeout(150); }
    }
    let id;
    if (/Brace now/.test(intent)) id = 'brace';
    else if (!inBand) id = 'probe';
    else if (b.steady < 1 && b.focus >= 2) id = 'attune';
    else if (odds < 55 && b.focus >= 2 && b.steady < 3) id = 'attune';
    else id = 'bind';
    await act(page, id);
  }
  return battleState(page);
}

try {
  // ---------------------------------------------------------------- 1. Demo opening loop
  {
    const ctx = await newCtx();
    const page = await ctx.newPage();
    const reqs = [];
    page.on('request', (r) => reqs.push(r.url()));
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    const t0 = Date.now();
    await page.goto(BASE);
    await page.waitForSelector('[data-act="start-demo"]');
    check('start screen loads under /fieldmark/', true, `${Date.now() - t0} ms`);
    await page.screenshot({ path: OUT + '01-start.png' });
    await page.click('[data-act="start-demo"]');
    await page.waitForSelector('.sig');
    await page.waitForTimeout(600);
    check('Demo mode is clearly labelled', (await page.textContent('#modeBadge')) === 'Demo' && /Demo mode/.test(await page.textContent('#banner')));
    const first = await page.textContent('.list .sig');
    check('a common encounter is in reach at the start position', /Chapter signal/.test(first) && /beside you/.test(first), first.trim().slice(0, 60));
    await page.screenshot({ path: OUT + '02-explore-demo.png' });
    await page.click('.list .sig');
    await page.waitForSelector('#sigDetail');
    const det = await page.textContent('#sigDetail');
    check('signal detail shows clue, difficulty and distance', /“/.test(det) && /beside you/i.test(det));
    await page.screenshot({ path: OUT + '03-signal-detail.png' });
    const battleStart = Date.now();
    await page.click('#sigDetail [data-act="begin"]');
    await page.waitForSelector('#v-battle .intent');
    check('battle shows next enemy action and capture odds', (await page.textContent('#v-battle .intent')).includes('Next action') && /%/.test(await page.textContent('#v-battle .odds')));
    await page.screenshot({ path: OUT + '04-battle.png' });

    // double-tap protection: two quick clicks resolve one turn
    const tBefore = (await battleState(page)).turn;
    await page.evaluate(() => { const b = document.querySelector('#v-battle [data-act="act"][data-id="probe"]'); b.click(); b.click(); });
    await page.waitForTimeout(500);
    check('double-tapping an action resolves only one turn', (await battleState(page)).turn === tBefore + 1);

    const fxSeen = await page.evaluate(() => !!document.querySelector('#arena .fx'));
    check('battle actions play visual effects', fxSeen);
    // mid-battle reload
    const mid = await battleState(page);
    await page.reload();
    await page.waitForSelector('#v-battle .intent');
    const after = await battleState(page);
    check('mid-battle reload resumes the exact encounter', after && after.turn === mid.turn && after.flux === mid.flux && after.key === mid.key);

    await page.evaluate(() => { window.__jarSeen = false; new MutationObserver(() => { if (document.querySelector('.jarfx')) window.__jarSeen = true; }).observe(document.body, { childList: true, subtree: true }); });
    const fin = await playUI(page);
    await page.waitForTimeout(400);
    check('Bind plays the capture-jar animation', await page.evaluate(() => window.__jarSeen));
    check('a Bind used a Field Jar', fin.jars < 5, `jars left ${fin.jars}`);
    check('first capture achieved', fin.outcome === 'captured', `${fin.turn} turns, ${Math.round((Date.now() - battleStart) / 1000)} s automated`);
    await page.waitForSelector('#modal .panel');
    const res = await page.textContent('#modal .panel');
    check('capture result shows Field Guide entry + XP', /Cataloged!/.test(res) && /\+\d+ XP/.test(res));
    await page.waitForSelector('#modal .result-hero canvas.c3d-live', { timeout: 20000 });
    await page.waitForTimeout(700);
    const heroW = await page.$eval('#modal .result-hero canvas.c3d-live', (c) => ({ css: c.clientWidth, px: c.width }));
    check('catch result shows a full-size 3D Lingerling (not shrunk by the pop-in)', heroW.css >= 110 && heroW.px >= 110, JSON.stringify(heroW));
    await page.screenshot({ path: OUT + '05-capture-result.png' });
    const xp = await page.evaluate(() => ({ xp: window.__fm.p.xp, level: window.__fm.p.level, sp: window.__fm.p.skillPoints, g: window.__fm.p.guide['porchlight-moth'] }));
    check('player XP gained and guide entry cataloged', (xp.xp > 0 || xp.level > 1) && xp.g.state === 'cataloged', JSON.stringify(xp));
    await page.click('#modal [data-act="result-equip"]');
    await page.waitForTimeout(300);
    const comp = await page.evaluate(() => ({ c: window.__fm.p.companions, step: window.__fm.p.chapter.step, view: window.__fm.view }));
    check('companion equipped and back on the map', comp.c.includes('porchlight-moth') && comp.view === 'explore' && comp.step === 2, JSON.stringify(comp));

    // guide view
    await page.click('#tab-guide');
    await page.waitForSelector('.entry');
    const gtxt = await page.textContent('#v-guide');
    check('Field Guide shows totals and the new entry', /1<\/b>\/80/.test(await page.innerHTML('#v-guide')) && /Porchlight Moth/.test(gtxt));
    await page.screenshot({ path: OUT + '06-field-guide.png' });
    await page.click('[data-act="gfilter-s"][data-v="unknown"]');
    const sketch = await page.evaluate(() => { const a = window.__fm; const prevF = { ...a.guideFilter }; const had = a.p.guide['crosswalk-choir']; if (!had) a.p.guide['crosswalk-choir'] = { state: 'observed', seen: 1, captures: 0, firstSeen: 1 }; a.guideFilter = { hab: 'all', state: 'all', type: 'all' }; a.renderGuide(); const card = document.querySelector('.entry[data-id="crosswalk-choir"]'); const ok = !!card && card.classList.contains('st-observed') && /id="sk-/.test(card.innerHTML); if (!had) delete a.p.guide['crosswalk-choir']; a.guideFilter = prevF; a.renderGuide(); return ok; });
    check('journal Field Guide shows observed Lingerlings as pencil sketches', sketch);
    check('map palette follows the time of day', ['dawn', 'day', 'dusk', 'night'].includes(await page.evaluate(() => window.__fm.renderer.phase)));
    check('Field Guide filters by discovery state', (await page.$$('.entry')).length === 79);
    await page.click('[data-act="gfilter-s"][data-v="all"]');
    await page.click('[data-act="gfilter-h"][data-v="water"]');
    check('Field Guide filters by habitat', (await page.$$('.entry')).length === WATER_N);
    await page.click('[data-act="gfilter-h"][data-v="all"]');
    await page.click('[data-act="entry"][data-id="porchlight-moth"]');
    await page.waitForSelector('#modal .panel');
    await page.screenshot({ path: OUT + '07-guide-entry.png' });
    await page.click('#modal [data-act="close"]');

    // Survey (stationary lead + trail clue)
    await page.click('#tab-explore');
    await page.waitForSelector('[data-act="survey"]');
    await page.click('[data-act="survey"]');
    await page.waitForTimeout(300);
    const clues = await page.evaluate(() => window.__fm.p.chapter.clues);
    { const tt = await page.textContent('#toast'); check('stationary Survey pulls a new lead and a trail clue', clues === 1 && /Clue:/.test(tt), `clues=${clues} toast=${tt}`); }

    // next encounter using the companion ability
    const nb = await page.evaluate(() => window.__fm.signals.find((s) => s.kind !== 'chapter' && s.playable)?.id);
    await page.evaluate((id) => window.__fm.select(id), nb);
    const apBefore = await page.evaluate(() => window.__fm.p.ap);
    await page.click('#sigDetail [data-act="begin"]');
    await page.waitForSelector('#v-battle [data-act="comp"]');
    const apAfter = await page.evaluate(() => window.__fm.p.ap);
    check('starting a normal encounter spends AP', apAfter < apBefore, `${apBefore} → ${apAfter}`);
    check('top bar shows AP and Field Jars (custom icons, no emoji)', !!(await page.$('#kitPill .ic-ap')) && !!(await page.$('#kitPill .ic-jar')) && !/[⚡🫙🪙]/u.test(await page.textContent('#kitPill')));
    check('Disperse is offered for ordinary signals', !!(await page.$('#v-battle [data-act="act"][data-id="disperse"]')));
    await page.screenshot({ path: OUT + '08-battle-companion.png' });
    const before2 = await battleState(page);
    await page.click('#v-battle [data-act="comp"]');
    await page.waitForTimeout(200);
    const used = await battleState(page);
    check('companion ability usable in the next encounter', used.stats.companionUses === 1 && used.cooldowns['porchlight-moth'] > 0 && before2.forecast !== null);
    const fin2 = await playUI(page);
    if (fin2.outcome) { await page.waitForSelector('#modal .panel'); await page.click('#modal [data-act="result-map"]'); }
    check('second encounter resolves', !!fin2.outcome, fin2.outcome);

    // Researcher + skill points
    await page.click('#tab-researcher');
    await page.waitForSelector('#v-researcher .card');
    await page.screenshot({ path: OUT + '09-researcher.png', fullPage: false });
    // demo movement changes cells
    await page.click('#tab-explore');
    const c0 = await page.evaluate(() => window.__fm.cell);
    for (let i = 0; i < 9; i++) { await page.click('[data-act="move"][data-dx="1"]'); }
    await page.waitForTimeout(300);
    const c1 = await page.evaluate(() => window.__fm.cell);
    check('Demo pretend-walking changes cells', c0.lo !== c1.lo, `${c0.lo} → ${c1.lo}`);
    await page.screenshot({ path: OUT + '10-demo-walk.png' });
    check('no uncaught page errors (demo)', errors.length === 0, errors.join('; '));
    const external = reqs.filter((u) => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:'));
    check('Demo mode makes no third-party requests', external.length === 0, external.slice(0, 3).join(', '));
    check('no coordinates in URLs', reqs.every((u) => !/40\.75|12\.34|-38\.76/.test(u)));

    // shop: buy a jar with coins
    await page.click('#kitPill');
    await page.waitForSelector('#modal .shop');
    await page.screenshot({ path: OUT + '09b-shop.png' });
    const w0 = await page.evaluate(() => ({ c: window.__fm.p.coins, j: window.__fm.p.jars }));
    await page.click('#modal [data-act="buy"][data-id="jar"]');
    await page.waitForTimeout(250);
    const w1 = await page.evaluate(() => ({ c: window.__fm.p.coins, j: window.__fm.p.jars }));
    check('shop: buying a Field Jar spends coins and adds a jar', w1.j === w0.j + 1 && w1.c === w0.c - 30, `${JSON.stringify(w0)} → ${JSON.stringify(w1)}`);
    const saved = await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('fieldmarks'); r.onsuccess = () => { const g = r.result.transaction('kv').objectStore('kv').get('save'); g.onsuccess = () => res(g.result.profiles.demo.coins); }; }));
    check('shop purchase is saved', saved === w1.c);
    await page.click('#modal [data-act="shop-item"][data-id="gilded"]');
    await page.waitForSelector('#modal .req-modal');
    const shopCard = await page.textContent('#modal .req-modal');
    check('tapping a shop item explains what it is and when to use it', /What it is/.test(shopCard) && /When to use it/.test(shopCard) && /\+15%/.test(shopCard));
    await page.screenshot({ path: OUT + '09c-shop-item-help.png' });
    const coinsA = await page.evaluate(() => window.__fm.p.coins);
    await page.click('#modal [data-act="shop"]');
    await page.waitForSelector('#modal .shop');
    await page.click('#modal [data-act="shop-item"][data-id="jar"]');
    await page.waitForSelector('#modal .req-modal [data-act="buy"]');
    await page.click('#modal .req-modal [data-act="buy"]');
    await page.waitForTimeout(250);
    const coinsB = await page.evaluate(() => window.__fm.p.coins);
    check('buying from a shop item card works', coinsB === coinsA - 30, `${coinsA} → ${coinsB}`);
    await page.click('#modal [data-act="coins-info"]');
    check('the shop info button explains coins', /no real money/i.test(await page.textContent('#modal')));
    await page.click('#modal [data-act="shop"]');
    await page.click('#modal [data-act="close"]');
    // export / import
    await page.click('#tab-researcher');
    await page.click('[data-act="rtab"][data-v="settings"]');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="export"]')]);
    const path = OUT + 'export.json';
    await dl.saveAs(path);
    const exported = readFileSync(path, 'utf8');
    check('export produces a valid save without coordinates', JSON.parse(exported).app === 'fieldmarks' && !/"lat"|"lon"|latitude/.test(exported));
    const bad = OUT + 'bad.json';
    writeFileSync(bad, '{"app":"fieldmarks","schema":1,"profiles":{"demo":{"mode":"demo","level":-4}}}');
    await page.setInputFiles('#importFile', bad);
    await page.waitForTimeout(300);
    check('import rejects an invalid file with a message', /Import failed/.test(await page.textContent('#toast')));
    const mod = JSON.parse(exported); mod.profiles.demo.level = 9;
    writeFileSync(OUT + 'mod.json', JSON.stringify(mod));
    await page.setInputFiles('#importFile', OUT + 'mod.json');
    await page.waitForTimeout(500);
    check('import of a valid save restores progress', (await page.evaluate(() => window.__fm.p.level)) === 9);
    await ctx.close();
  }

  // ---------------------------------------------------------------- 2. Live location: real map, poor GPS, cell change
  {
    const ctx = await newCtx({ geolocation: NYC, permissions: ['geolocation'] });
    const page = await ctx.newPage();
    const reqs = [];
    page.on('request', (r) => reqs.push(r.url()));
    await page.goto(BASE);
    await page.click('[data-act="start-live"]');
    await page.waitForFunction(() => window.__fm.mapState === 'ok' || window.__fm.mapState === 'failed', null, { timeout: 25000 });
    const ms = await page.evaluate(() => ({ s: window.__fm.mapState, n: window.__fm.feats.length, hab: [...window.__fm.habitat.values()] }));
    check('live map loads real OpenFreeMap tiles', ms.s === 'ok' && ms.n > 50, `${ms.n} features, cell habitats ${ms.hab.join('/')}`);
    check('attribution visible', /OpenStreetMap/.test(await page.textContent('#attrib')));
    const tileReqs = reqs.filter((u) => u.includes('openfreemap'));
    check('production map requests go only to tiles.openfreemap.org', tileReqs.length > 0 && reqs.every((u) => u.startsWith(BASE) || u.startsWith('https://tiles.openfreemap.org/') || u.startsWith('data:') || u.startsWith('blob:')), `${tileReqs.length} tile requests`);
    check('tile URLs contain tile indices only (no raw coordinates)', tileReqs.every((u) => !/40\.75|73\.98/.test(u)));
    await page.waitForTimeout(800);
    await page.screenshot({ path: OUT + '11-live-map.png' });
    const n = await page.evaluate(() => window.__fm.signals.filter((s) => s.playable).length);
    check('live signals available from the current position', n >= 3, `${n} playable`);
    // poor accuracy
    await ctx.setGeolocation({ ...NYC, accuracy: 350 });
    await page.waitForTimeout(1500);
    check('poor GPS accuracy is explained', /accuracy ±/.test(await page.textContent('#banner')));
    await page.screenshot({ path: OUT + '12-poor-gps.png' });
    // GPS drift across the cell edge does not reset signals; a real move does
    const before = await page.evaluate(() => ({ c: window.__fm.cell, ids: window.__fm.signals.map((s) => s.id).join() }));
    const b = await page.evaluate(() => { const c = window.__fm.cell; const s = 0.0025; return { north: (c.la + 1) * s }; });
    await ctx.setGeolocation({ ...NYC, latitude: b.north + 0.00015, accuracy: 15 }); // ~17 m past the edge
    await page.waitForTimeout(1500);
    const drift = await page.evaluate(() => window.__fm.cell);
    check('GPS drift at a cell edge keeps the same cell (hysteresis)', drift.la === before.c.la && drift.lo === before.c.lo);
    await ctx.setGeolocation({ ...NYC, latitude: b.north + 0.0012, accuracy: 15 }); // ~130 m past
    await page.waitForTimeout(2500);
    const moved = await page.evaluate(() => window.__fm.cell);
    check('moving into a neighbor cell changes the active cell', moved.la === before.c.la + 1);
    // hidden page stops watching
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    check('location watch stops when the page is hidden', (await page.evaluate(() => window.__fm.loc.isWatching())) === false);
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    check('location watch resumes when visible again', (await page.evaluate(() => window.__fm.loc.isWatching())) === true);
    // saves contain no coordinates
    const saved = await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('fieldmarks'); r.onsuccess = () => { const g = r.result.transaction('kv').objectStore('kv').get('save'); g.onsuccess = () => res(JSON.stringify(g.result)); }; }));
    check('IndexedDB save contains no coordinates or cell ids', !/40\.7|-73\.9|"lat"|"lon"|cellKey/.test(saved) && !new RegExp(`${before.c.la}_${before.c.lo}`).test(saved));
    // habitat variety from real map data: a park location should read as Green
    await ctx.setGeolocation({ latitude: 40.7812, longitude: -73.9665, accuracy: 10 });
    await page.waitForFunction(() => window.__fm.mapState === 'ok' && window.__fm.cell && Math.abs(window.__fm.cell.la - Math.floor(40.7812 / 0.0025)) === 0, null, { timeout: 25000 });
    await page.waitForTimeout(1500);
    const hab2 = await page.evaluate(() => [...window.__fm.habitat.entries()]);
    const centerHab = await page.evaluate(() => window.__fm.habitat.get(window.__fm.cell.la + '_' + window.__fm.cell.lo));
    check('real map data classifies a park cell as Green habitat', centerHab === 'green', hab2.map((x) => x[1]).join('/'));
    const terr = await page.evaluate(() => window.__fm.signals.filter((s) => s.kind === 'terrain').map((s) => s.speciesId));
    check('terrain slots add habitat-specific encounters', terr.length > 0, [...new Set(terr)].join(', '));
    await page.screenshot({ path: OUT + '11b-live-park.png' });
    // live vs demo separation
    const prof = await page.evaluate(() => Object.keys(window.__fm.save.profiles));
    check('live progress kept separate from demo', prof.includes('live'));
    await ctx.close();
  }

  // ---------------------------------------------------------------- 3. Failed map requests → procedural view
  {
    const ctx = await newCtx({ geolocation: NYC, permissions: ['geolocation'] });
    await ctx.route('https://tiles.openfreemap.org/**', (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto(BASE);
    await page.click('[data-act="start-live"]');
    await page.waitForFunction(() => window.__fm.mapState === 'failed', null, { timeout: 20000 });
    const ban = await page.textContent('#banner');
    check('failed map requests fall back to a labelled procedural view', /Procedural area view/.test(ban) && /Procedural/.test(await page.textContent('#attrib')));
    const ok = await page.evaluate(() => ({ n: window.__fm.signals.filter((s) => s.playable).length, ch: window.__fm.signals.some((s) => s.kind === 'chapter') }));
    check('play continues on the procedural view (chapter signal present)', ok.n > 0 && ok.ch);
    await page.waitForTimeout(500);
    await page.screenshot({ path: OUT + '13-map-failed.png' });
    await ctx.close();
  }

  // ---------------------------------------------------------------- 4. Denied location
  {
    const ctx = await newCtx(); // no permission granted → denied
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      navigator.geolocation.watchPosition = (_s, e) => { setTimeout(() => e({ code: 1, message: 'denied', PERMISSION_DENIED: 1 }), 50); return 1; };
    });
    await page.goto(BASE);
    await page.click('[data-act="start-live"]');
    await page.waitForSelector('.note.bad');
    check('denied permission explains next steps and offers Demo', /denied/.test(await page.textContent('#banner')) && !!(await page.$('#banner [data-act="to-demo"]')));
    await page.screenshot({ path: OUT + '14-denied.png' });
    await page.click('#banner [data-act="to-demo"]');
    await page.waitForSelector('.sig');
    check('player can continue in Demo after denial', (await page.textContent('#modeBadge')) === 'Demo');
    await ctx.close();
  }

  // ---------------------------------------------------------------- 5. Widget launch intent (#scan), stale link, timeout
  {
    const ctx = await newCtx({ geolocation: NYC, permissions: ['geolocation'] });
    const page = await ctx.newPage();
    await page.goto(BASE + '#scan');
    await page.waitForFunction(() => window.__fm.mode === 'live' && window.__fm.pos, null, { timeout: 15000 });
    check('#scan with granted permission opens a fresh live scan', true);
    check('#scan intent is removed from the URL', !page.url().includes('#'));
    const sigs = await page.evaluate(() => window.__fm.signals.filter((s) => s.kind === 'base').map((s) => s.id));
    check('browser shows current base leads (shared with the widget)', sigs.length >= 3);
    await ctx.close();

    const ctx2 = await newCtx(); // permission not granted: show start with Scan + Demo
    const p2 = await ctx2.newPage();
    await p2.goto(BASE + '#scan');
    await p2.waitForSelector('.start');
    check('#scan without permission asks for an explicit tap and offers Demo', /Scan with My Location/.test(await p2.textContent('.start')) && !!(await p2.$('[data-act="start-demo"]')));
    await p2.screenshot({ path: OUT + '15-scan-intent.png' });
    await ctx2.close();

    // stale widget link: an hour-old lead no longer shown, new window leads are; time-window rollover in-page
    const ctx3 = await newCtx({ geolocation: NYC, permissions: ['geolocation'] });
    const p3 = await ctx3.newPage();
    await p3.clock.install({ time: new Date('2026-11-30T21:58:00Z') });
    await p3.goto(BASE + '#scan');
    await p3.waitForFunction(() => window.__fm.pos && window.__fm.signals.length, null, { timeout: 15000 });
    const w1 = await p3.evaluate(() => window.__fm.signals.filter((s) => s.kind === 'base').map((s) => s.id));
    await p3.clock.fastForward('03:05');
    await p3.waitForTimeout(400);
    const w2 = await p3.evaluate(() => window.__fm.signals.filter((s) => s.kind === 'base').map((s) => s.id));
    check('time-window rollover refreshes signals (stale widget leads expire gracefully)', w1.length && w2.length && !w1.some((id) => w2.includes(id)));
    await ctx3.close();

    // location timeout
    const ctx4 = await newCtx();
    const p4 = await ctx4.newPage();
    await p4.addInitScript(() => { navigator.geolocation.watchPosition = (_s, e) => { setTimeout(() => e({ code: 3, message: 'timeout', TIMEOUT: 3 }), 50); return 1; }; });
    await p4.goto(BASE);
    await p4.click('[data-act="start-live"]');
    await p4.waitForSelector('.note.warn');
    check('location timeout is explained with Retry and Demo', /waiting|unavailable/i.test(await p4.textContent('#banner')) && !!(await p4.$('[data-act="retry-loc"]')));
    await ctx4.close();
  }

  // ---------------------------------------------------------------- 6. Offline shell (service worker) + manifest
  {
    const ctx = await newCtx();
    const page = await ctx.newPage();
    await page.goto(BASE);
    await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready.then(() => true), null, { timeout: 10000 });
    await page.waitForTimeout(1500);
    await page.reload();
    await page.waitForTimeout(800);
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.scope);
    check('service worker registered with the repo subpath scope', scope?.endsWith('/fieldmark/'), scope);
    const man = await page.evaluate(async () => (await fetch(document.querySelector('link[rel=manifest]').href)).json());
    check('manifest resolves under the subpath', man.start_url === './' && man.icons.length >= 3);
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('[data-act="start-demo"]', { timeout: 8000 });
    await page.click('[data-act="start-demo"]');
    await page.waitForSelector('.sig');
    check('game shell + Demo work offline', true);
    await ctx.close();
  }

  // ---------------------------------------------------------------- 7. Small phone layout + reduced motion
  {
    const ctx = await browser.newContext({ ...devices['iPhone SE'], reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(BASE);
    await page.click('[data-act="start-demo"]');
    await page.waitForSelector('.sig');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    check('no horizontal overflow at 320–375 px', !overflow);
    const small = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && (b.getBoundingClientRect().height < 40 || b.getBoundingClientRect().width < 40)).map((b) => (b.getAttribute('aria-label') || b.textContent.trim()).slice(0, 24) + ' ' + Math.round(b.getBoundingClientRect().height)));
    check('tap targets ≥ 40 px', small.length === 0, small.join(', '));
    await page.screenshot({ path: OUT + '16-iphone-se.png' });
    await page.click('.list .sig');
    await page.click('#sigDetail [data-act="begin"]');
    await page.waitForSelector('#v-battle .intent');
    const anim = await page.evaluate(() => getComputedStyle(document.querySelector('.arena .art .c3d, .arena .art svg')).animationName);
    check('reduced motion disables battle animation', anim === 'none', anim);
    await page.click('#v-battle [data-act="act"][data-id="probe"]');
    await page.waitForTimeout(200);
    check('reduced motion skips battle effects', !(await page.$('#arena .fx')));
    await page.screenshot({ path: OUT + '17-iphone-se-battle.png', fullPage: true });
    await ctx.close();
  }

  // ---------------------------------------------------------------- 8. Wide screen (iPhone Duo / landscape) + evolution UI
  {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto(BASE);
    await page.click('[data-act="start-demo"]');
    await page.waitForSelector('.sig');
    await page.waitForTimeout(600);
    const lay = await page.evaluate(() => { const s = document.querySelector('#sheet').getBoundingClientRect(); const m = document.querySelector('#map').getBoundingClientRect(); return { sheetLeft: s.left, sheetH: s.height, mapW: m.width, overflow: document.documentElement.scrollWidth > innerWidth }; });
    check('wide screen: signal panel sits beside the map', lay.sheetLeft > 500 && lay.mapW < 700 && lay.sheetH > 500 && !lay.overflow, JSON.stringify(lay));
    check('wide screen: Daily Requests shown in the panel', !!(await page.$('#sheet .requests')));
    await page.click('#sheet button.req');
    await page.waitForSelector('#modal .req-modal');
    const helpText = await page.textContent('#modal .req-modal');
    check('tapping a Daily Request explains what it means and how to do it', /What it means/.test(helpText) && /How to do it/.test(helpText) && /Reward/.test(helpText));
    await page.screenshot({ path: OUT + '20b-request-help.png' });
    const go = await page.$('#modal [data-act="req-go"]');
    if (go) {
      await go.click();
      await page.waitForTimeout(400);
      const after = await page.evaluate(() => ({ modal: !!document.querySelector('#modal .req-modal'), view: window.__fm.view, toast: document.querySelector('#toast')?.textContent || '', sel: window.__fm.selected }));
      check('"Show me" jumps to a matching signal or explains what to do', !after.modal && after.view === 'explore' && (after.sel || after.toast.length > 10), JSON.stringify(after));
    }
    await page.click('#sheet [data-act="req-info"]');
    await page.waitForSelector('#modal h2');
    check('the info button explains Daily Requests', /three small tasks/.test(await page.textContent('#modal')));
    await page.click('#modal [data-act="close"]');
    await page.screenshot({ path: OUT + '20-wide-explore.png' });
    await page.click('.list .sig');
    await page.click('#sigDetail [data-act="begin"]');
    await page.waitForSelector('#v-battle .intent');
    const cols = await page.evaluate(() => { const c = [...document.querySelectorAll('.battle-grid .bcol')].map((e) => e.getBoundingClientRect()); return c.length === 2 && c[1].left > c[0].right - 2 && Math.abs(c[0].top - c[1].top) < 4; });
    check('wide screen: battle uses two columns', cols);
    await page.screenshot({ path: OUT + '21-wide-battle.png' });
    await page.evaluate(() => { const a = window.__fm; a.p.battle = null; a.p.guide['turnstile-hare'] = { state: 'cataloged', seen: 5, captures: 5, firstSeen: 1, copies: 4 }; a.p.level = 6; a.p.residue = 20; a.p.coins = 400; a.persist(); a.setView('guide'); a.openEntry('turnstile-hare'); });
    await page.waitForSelector('#modal [data-act="evolve"]');
    await page.screenshot({ path: OUT + '22-evolution-ready.png' });
    await page.click('#modal button.check[data-k="residue"]');
    await page.waitForSelector('#modal .req-modal');
    const evoHelp = await page.textContent('#modal .req-modal');
    check('tapping an evolution requirement explains it', /What it means/.test(evoHelp) && /How to get it/.test(evoHelp) && /Residue/.test(evoHelp));
    await page.screenshot({ path: OUT + '22b-evolution-help.png' });
    await page.click('#modal [data-act="entry"]');
    await page.waitForSelector('#modal [data-act="evolve"]');
    await page.click('#modal [data-act="evo-info"]');
    check('the evolution info button explains how evolution works', /copies/.test(await page.textContent('#modal')));
    await page.click('#modal [data-act="entry"]');
    await page.waitForSelector('#modal [data-act="evolve"]');
    await page.click('#modal [data-act="evolve"]');
    await page.waitForSelector('#modal .evo-stage');
    await page.waitForTimeout(2300);
    await page.screenshot({ path: OUT + '23-evolved.png' });
    const ev = await page.evaluate(() => ({ g: window.__fm.p.guide['gatekeeper-hare'], c: window.__fm.p.guide['turnstile-hare'].copies, res: window.__fm.p.residue, coins: window.__fm.p.coins }));
    check('evolution through the UI creates the evolved form and spends the costs', ev.g && ev.g.state === 'cataloged' && ev.c === 1 && ev.res === 10 && ev.coins === 250, JSON.stringify(ev));
    await page.click('#modal [data-act="close"]');
    await page.click('#tab-researcher');
    await page.click('[data-act="rtab"][data-v="evolution"]');
    await page.waitForSelector('#v-researcher .evo-line');
    const rsLayout = await page.evaluate(() => { const v = document.querySelector('#v-researcher'); const nav = document.querySelector('.rs-nav').getBoundingClientRect(); const body = document.querySelector('.rs-body').getBoundingClientRect(); return { hScroll: v.scrollWidth > v.clientWidth + 2, navLeft: nav.right <= body.left + 2 }; });
    check('wide Researcher: one screen with a side menu and no sideways scrolling', !rsLayout.hScroll && rsLayout.navLeft, JSON.stringify(rsLayout));
    for (const tabId of ['lingerlings', 'profile', 'companions', 'kit', 'goals', 'settings']) {
      await page.click(`[data-act="rtab"][data-v="${tabId}"]`);
      const ok = await page.evaluate(() => { const v = document.querySelector('#v-researcher'); return v.scrollWidth <= v.clientWidth + 2 && !!document.querySelector('.rs-body .card'); });
      if (!ok) check(`Researcher section ${tabId} fits without sideways scrolling`, false);
    }
    check('every Researcher section opens and fits the screen', true);
    await page.evaluate(() => { const a = window.__fm; ['porchlight-moth', 'crosswalk-choir', 'rainprint', 'railknell', 'curbsprout', 'turnstile-hare', 'hedgewhistle', 'fogloom', 'plugpup', 'coinkoi', 'mossquito'].forEach((id, i) => { a.p.guide[id] = { state: 'cataloged', seen: 2, captures: 1 + (i % 3), firstSeen: 1, copies: 1 + (i % 3) }; }); a.p.companions = ['porchlight-moth', 'fogloom']; a.renderResearcher(); });
    await page.click('[data-act="rtab"][data-v="lingerlings"]');
    const grid = await page.evaluate(() => { const cards = [...document.querySelectorAll('.lgrid .lcard:not(.empty)')]; const cols = new Set(cards.map((c) => Math.round(c.getBoundingClientRect().left))).size; return { n: cards.length, cols, art: cards.every((c) => !!c.querySelector('svg, img, canvas')), eq: !!document.querySelector('.lcard.eq .eq-ribbon'), pager: !!document.querySelector('.pager') }; });
    check('Lingerlings section shows a 3x3 grid of art cards with paging', grid.n === 9 && grid.cols === 3 && grid.art && grid.eq && grid.pager, JSON.stringify(grid));
    await page.screenshot({ path: OUT + '24c-wide-lingerlings.png' });
    await page.click('[data-act="lpage"][data-d="1"]');
    check('Lingerlings grid pages forward', (await page.$$('.lgrid .lcard:not(.empty)')).length >= 2);
    await page.click('[data-act="rtab"][data-v="companions"]');
    const team = await page.evaluate(() => ({ slots: document.querySelectorAll('.tslot:not(.empty)').length, table: !!document.querySelector('.stat-table tr.up'), boost: document.querySelector('.boost-chip')?.textContent || '' }));
    check('Companions shows the team with stat boosts and totals', team.slots === 2 && team.table && /Power/.test(team.boost), JSON.stringify(team));
    await page.screenshot({ path: OUT + '24d-wide-companions.png' });
    await page.click('[data-act="rtab"][data-v="profile"]');
    await page.screenshot({ path: OUT + '24b-wide-researcher-profile.png' });
    await page.click('[data-act="rtab"][data-v="evolution"]');
    await page.screenshot({ path: OUT + '24-wide-researcher.png' });
    await page.click('#tab-guide');
    await page.screenshot({ path: OUT + '25-wide-guide.png' });
    await page.evaluate(() => window.__fm.rareSplash('neonarch', 6, false, false));
    check('a Legendary appearance shows a full-screen splash', /LEGENDARY/.test(await page.textContent('.splash')));
    await page.screenshot({ path: OUT + '26-legendary-splash.png' });
    await page.click('.splash');
    await page.waitForTimeout(400);
    await page.evaluate(() => { const a = window.__fm; a.showEnding(null, { messages: ['Chapter complete: The Quiet Signal (+100 XP).'] }); });
    check('chapter completion shows the ending scene', /The Quiet Signal/.test(await page.textContent('#modal .ending')));
    await page.waitForTimeout(6000);
    await page.screenshot({ path: OUT + '27-chapter-ending.png' });
    await page.click('#modal [data-act="result-map"]');
    await ctx.close();
  }

  // ---------------------------------------------------------------- 9. Expansion: types, Field Station (lessons, clinic, expeditions)
  {
    const ctx = await newCtx();
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(BASE);
    await page.click('[data-act="start-demo"]');
    await page.waitForSelector('.sig');
    check('five tabs including the Field Station', (await page.$$('.tabbar button')).length === 5 && !!(await page.$('#tab-station')));
    await page.evaluate(() => { const a = window.__fm; ['porchlight-moth', 'fizzfin', 'kitewisp', 'cobblecub', 'curbsprout', 'candlewick'].forEach((id) => { a.p.guide[id] = { state: 'cataloged', seen: 1, captures: 1, firstSeen: 1, copies: 1 }; }); a.p.companions = ['fizzfin']; a.closeModal(); });
    await page.click('#tab-station');
    check('Station opens on Professor Wren with three questions', (await page.$$('#v-station .quiz-q')).length === 3 && /Professor Wren/.test(await page.textContent('#v-station .npc-card')));
    const coins0 = await page.evaluate(() => window.__fm.p.coins);
    await page.evaluate(() => { const a = window.__fm; a.doQuiz(0, -1); });
    check('a wrong lesson answer explains and still gives XP', /Not quite/.test(await page.textContent('#v-station .quiz-q')) && (await page.evaluate(() => window.__fm.p.xp)) >= 5);
    await page.click('#v-station .quiz-q >> nth=1 >> .qopt >> nth=0');
    check('lesson answers lock after one try', (await page.$$('#v-station .quiz-q .qexplain')).length >= 2);
    await page.screenshot({ path: OUT + '28-station-lessons.png' });
    await page.click('[data-act="stab"][data-v="mossby"]');
    await page.click('#v-station [data-act="checkup"] >> nth=0');
    check('a clinic checkup raises Bond', (await page.evaluate(() => Object.values(window.__fm.p.bond).reduce((a, b) => a + b, 0))) >= 8);
    await page.click('#v-station [data-act="treat-menu"] >> nth=0');
    await page.click('#modal [data-act="treat"][data-t="berry"]');
    check('a treat costs coins and raises Bond more', (await page.evaluate(() => window.__fm.p.coins)) < coins0 + 15 && (await page.evaluate(() => Math.max(...Object.values(window.__fm.p.bond)))) >= 23);
    await page.screenshot({ path: OUT + '29-station-clinic.png' });
    await page.click('[data-act="stab"][data-v="juno"]');
    await page.click('#v-station [data-act="exp-dest"][data-v="meadow"]');
    const eqDisabled = await page.$eval('#modal [data-act="exp-send"][data-id="fizzfin"]', (b) => b.getAttribute('aria-disabled'));
    check('companions cannot be sent on expeditions', eqDisabled === 'true');
    await page.click('#modal [data-act="exp-send"][data-id="kitewisp"]');
    check('an expedition starts with a timer', /Back in/.test(await page.textContent('#v-station .exp-slot')));
    await page.evaluate(() => { const a = window.__fm; a.p.station.expeditions[0].end = Date.now() - 1000; a.renderStation(); });
    const c1 = await page.evaluate(() => window.__fm.p.coins);
    await page.click('#v-station [data-act="exp-claim"]');
    check('claiming an expedition pays coins and shows the haul', (await page.evaluate(() => window.__fm.p.coins)) > c1 && /is back!/.test(await page.textContent('#modal')) && !!(await page.$('#modal .exp-tile')));
    await page.waitForTimeout(2200);
    await page.screenshot({ path: OUT + '30-station-expedition.png' });
    await page.click('#modal [data-act="close"]');
    const saved = await page.evaluate(async () => { const r = await new Promise((res) => { const q = indexedDB.open('fieldmarks', 1); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('save'); g.onsuccess = () => res(g.result); }; }); return JSON.stringify(r); });
    check('station data saves with no location fields', /"station"/.test(saved) && /"bond"/.test(saved) && !/"(lat|lon|latitude|longitude|cellKey)"/.test(saved));
    // battle shows the type matchup
    await page.click('#tab-explore');
    await page.click('.list .sig');
    await page.click('#sigDetail [data-act="begin"]');
    await page.waitForSelector('#v-battle .matchup');
    check('encounters show the type matchup for your lead', /vs/.test(await page.textContent('#v-battle .matchup')) && !!(await page.$('#v-battle .tchip')));
    await page.click('#tab-guide');
    await page.click('[data-act="gfilter-t"][data-v="ember"]');
    const ember = await page.$$eval('#v-guide .grid .entry', (els) => els.length);
    check('Field Guide filters by type', ember >= 4 && ember < 20, String(ember));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    check('no horizontal overflow with the type filters', !overflow);
    check('no script errors in the expansion screens', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---------------------------------------------------------------- 10. 3D Lingerlings and characters (three.js)
  {
    const ctx = await newCtx();
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(BASE);
    await page.waitForSelector('.hero canvas.c3d-live', { timeout: 20000 });
    check('start screen shows live 3D Lingerlings', (await page.$$('.hero canvas.c3d-live')).length === 3);
    await page.click('[data-act="start-demo"]');
    await page.waitForSelector('.sig');
    await page.evaluate(() => { const a = window.__fm; ['porchlight-moth', 'fizzfin', 'kitewisp', 'neonewt', 'railknell'].forEach((id) => { a.p.guide[id] = { state: 'cataloged', seen: 1, captures: 1, firstSeen: 1, copies: 1 }; }); a.closeModal(); });
    await page.click('#tab-guide');
    await page.waitForFunction(() => document.querySelectorAll('#v-guide .entry img.c3d-img').length >= 5, null, { timeout: 20000 });
    const nonBlank = await page.evaluate(async () => {
      const img = document.querySelector('#v-guide .entry img.c3d-img'); await img.decode();
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 64, 64);
      const d = x.getImageData(0, 0, 64, 64).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n;
    });
    check('Field Guide shows rendered 3D snapshots', nonBlank > 200, String(nonBlank));
    check('unknown Lingerlings stay flat silhouettes', !!(await page.$('#v-guide .entry.unknown svg')) && !(await page.$('#v-guide .entry.unknown img')));
    await page.screenshot({ path: OUT + '31-3d-guide.png' });
    await page.click('#v-guide .entry:not(.unknown)');
    await page.waitForSelector('#modal .portrait canvas.c3d-live', { timeout: 20000 });
    check('journal portrait is a live 3D model', true);
    await page.click('#modal [data-act="close"]');
    await page.click('#tab-station');
    await page.waitForSelector('#v-station .npc-card canvas.c3d-live', { timeout: 20000 });
    await page.waitForFunction(() => document.querySelectorAll('#v-station .st-nav img.c3d-img').length >= 4, null, { timeout: 20000 });
    check('Field Station characters are 3D', true);
    await page.screenshot({ path: OUT + '32-3d-station.png' });
    await page.click('#tab-explore');
    await page.click('.list .sig');
    await page.click('#sigDetail [data-act="begin"]');
    await page.waitForSelector('#v-battle .arena .art canvas.c3d-live', { timeout: 20000 });
    const box = await page.$eval('#v-battle .arena .art canvas.c3d-live', (c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; });
    check('battle shows a live 3D Lingerling at full size', box.w >= 120, String(box.w));
    await page.mouse.move(box.x, box.y); await page.mouse.down(); await page.mouse.move(box.x + 60, box.y, { steps: 6 }); await page.mouse.up();
    await page.$eval('#v-battle .arena .art canvas.c3d-live', (c) => { c.dataset.k = '1'; });
    await page.click('#v-battle [data-act="act"][data-id="probe"]');
    await page.waitForTimeout(900);
    check('the 3D canvas survives battle turns without flashing', await page.$eval('#v-battle .arena .art canvas.c3d-live', (c) => c.dataset.k === '1'));
    await page.screenshot({ path: OUT + '33-3d-battle.png' });
    await page.click('#tab-researcher');
    await page.click('[data-act="rtab"][data-v="settings"]');
    await page.click('[data-act="three-d"][data-v="off"]');
    await page.click('#tab-guide');
    check('3D can be turned off for flat art', !(await page.$('#v-guide .c3d')) && !!(await page.$('#v-guide .entry svg')));
    const saved = await page.evaluate(async () => { const r = await new Promise((res) => { const q = indexedDB.open('fieldmarks', 1); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('save'); g.onsuccess = () => res(g.result); }; }); return r.settings.threeD; });
    check('the 3D setting is saved', saved === false);
    check('no script errors with 3D art', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---------------------------------------------------------------- 11. Chapter 2: Warden Hall and duels
  {
    const ctx = await newCtx();
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(BASE);
    await page.click('[data-act="start-demo"]');
    await page.waitForSelector('.sig');
    await page.evaluate(() => { const a = window.__fm; ['candlewick', 'kilnfox', 'kitewisp', 'fizzfin', 'cobblecub', 'curbsprout'].forEach((id) => { a.p.guide[id] = { state: 'cataloged', seen: 1, captures: 1, firstSeen: 1, copies: 1 }; }); a.p.level = 3; a.closeModal(); document.querySelectorAll('.toast').forEach((t) => t.remove()); });
    await page.click('#tab-station');
    await page.click('#tab-hall');
    check('Warden Hall lists 12 Wardens with a badge case', (await page.$$('#v-station .wcard')).length === 12 && (await page.$$('#v-station .wbadge')).length === 11);
    check('only tier I Wardens are open at first', (await page.$$('#v-station .wcard:not(.locked)')).length === 3);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: OUT + '34-warden-hall.png' });
    await page.click('#v-station [data-act="w-pick"][data-id="leaf"]');
    await page.waitForSelector('#modal .picker');
    const picked = await page.$$eval('#modal .pslot:not(.empty)', (els) => els.length);
    check('the team picker pre-fills a suggested team', picked >= 2, String(picked));
    check('the picker marks strong picks against the Warden', !!(await page.$('#modal .mtag.good')));
    await page.waitForTimeout(800);
    await page.screenshot({ path: OUT + '35-team-picker.png' });
    await page.click('#modal [data-act="w-start"]');
    await page.waitForSelector('#v-battle .duel');
    check('a duel opens in the Battle tab with both Lingerlings', (await page.$$('#v-battle .duel .dside')).length === 2 && !!(await page.$('#v-battle .duel .intent')));
    await page.click('#v-battle [data-act="d-act"][data-k="strike"]');
    await page.waitForTimeout(300);
    check('striking deals damage to the Warden’s Lingerling', await page.evaluate(() => { const d = window.__fm.p.duel; return d.foe[d.fa].hp < d.foe[d.fa].maxHp || d.foe.some((f) => f.tired); }));
    await page.waitForTimeout(900);
    await page.evaluate(() => document.querySelector('#v-battle').scrollTo(0, 0));
    await page.screenshot({ path: OUT + '36-duel.png' });
    // the duel is saved: reload resumes it
    await page.reload();
    await page.waitForSelector('.sig, #v-battle');
    await page.click('#tab-battle');
    check('a duel in progress survives a reload', !!(await page.$('#v-battle .duel')));
    // play it out with sensible moves
    const outcome = await page.evaluate(async () => {
      const a = window.__fm;
      for (let i = 0; i < 80 && a.p.duel && !a.p.duel.outcome; i++) {
        const d = a.p.duel;
        if (d.mustSwap) { a.duelAct({ kind: 'swap', to: d.you.findIndex((x) => !x.tired) }); continue; }
        const intent = d.charging ? 'sig' : null;
        a.duelAct(intent ? { kind: 'guard' } : d.spirit >= 3 ? { kind: 'sig' } : { kind: 'strike' });
      }
      return a.p.duel?.outcome ?? 'resolved';
    });
    await page.waitForSelector('#modal .duel-win, #modal .duel-lose', { timeout: 5000 });
    const won = !!(await page.$('#modal .duel-win'));
    check('the duel ends with a result screen', true, won ? 'won' : 'lost');
    if (!won) {
      // force a win to test the reward path
      await page.click('#modal [data-act="w-hall"]');
      await page.evaluate(() => { const a = window.__fm; a.duelPick = { id: 'leaf', team: ['candlewick', 'kilnfox'] }; a.startDuel(); a.p.duel.outcome = 'won'; a.finishDuel(); });
      await page.waitForSelector('#modal .duel-win');
    }
    check('winning earns the Sprout Badge and shows the gift', /Sprout Badge/.test(await page.textContent('#modal')) && !!(await page.$('#modal .exp-find')));
    await page.waitForTimeout(2200);
    await page.screenshot({ path: OUT + '37-badge-earned.png' });
    check('the badge is saved and the gift signal appears on the map', await page.evaluate(() => { const a = window.__fm; return !!a.p.wardens.badges.leaf && a.signals.some((s) => s.lead && s.lead.startsWith('w2:gift:leaf')); }));
    await page.click('#modal [data-act="result-map"]');
    await page.click('#tab-station');
    await page.click('#tab-hall');
    check('the badge case shows the earned badge', (await page.$$('#v-station .wbadge.on')).length === 1);
    // loss screen
    await page.evaluate(() => { const a = window.__fm; a.duelPick = { id: 'gale', team: ['curbsprout'] }; a.startDuel(); a.p.duel.outcome = 'lost'; a.finishDuel(); });
    await page.waitForSelector('#modal .duel-lose');
    check('a lost duel explains what to try next', /Try leading with/.test(await page.textContent('#modal')) && !!(await page.$('#modal .tchip')));
    await page.screenshot({ path: OUT + '38-duel-lost.png' });
    // Chapter 2 banner after Chapter 1
    await page.evaluate(() => { const a = window.__fm; a.p.chapter.step = 7; a.closeModal(); a.renderTop(); });
    check('after Chapter 1 the goal pill shows Chapter 2', /Chapter 2/.test(await page.textContent('#goalPill')) && /badges/.test(await page.textContent('#goalPill')));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    check('no horizontal overflow in the Warden screens', !overflow);
    const saved = await page.evaluate(async () => { const r = await new Promise((res) => { const q = indexedDB.open('fieldmarks', 1); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('save'); g.onsuccess = () => res(g.result); }; }); return JSON.stringify(r); });
    check('Warden progress saves with no location fields', /"wardens"/.test(saved) && !/"(lat|lon|latitude|longitude|cellKey)"/.test(saved));
    check('no script errors in the Warden screens', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---------------------------------------------------------------- 12. Daily streak, Field Medals, Sanctuary
  {
    const ctx = await newCtx();
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(BASE);
    await page.click('[data-act="start-demo"]');
    await page.waitForSelector('.sig');
    await page.waitForSelector('#ckbanner .ckb', { timeout: 5000 });
    check('a daily check-in banner appears without blocking play', /Day 1 check-in/.test(await page.textContent('#ckbanner')) && !(await page.$('#modal .panel')));
    await page.screenshot({ path: OUT + '39-checkin-banner.png' });
    await page.evaluate(() => { const a = window.__fm; a.p.streak = { day: a.p.streak.day, count: 4, best: 4, total: 4 }; });
    await page.click('#ckbanner .ckb');
    await page.waitForSelector('#modal .checkin');
    check('tapping the banner opens the streak calendar', (await page.$$('#modal .sday')).length === 7 && (await page.$$('#modal .sday.done')).length === 3 && !!(await page.$('#modal .sday.today')));
    await page.waitForTimeout(700);
    await page.screenshot({ path: OUT + '40-checkin.png' });
    await page.click('#modal [data-act="close"]');
    // own a few Lingerlings so medals and the Sanctuary have something
    await page.evaluate(() => { const a = window.__fm; ['candlewick', 'kilnfox', 'kitewisp', 'fizzfin', 'cobblecub', 'curbsprout', 'hollowheart'].forEach((id) => { a.p.guide[id] = { state: 'cataloged', seen: 1, captures: 1, firstSeen: 1, copies: 1 }; }); a.p.bond = { candlewick: 60, kilnfox: 25 }; a.renderTop(); });
    check('a ready medal puts a dot on the Researcher tab', !!(await page.$('#tab-researcher .dot')));
    await page.click('#tab-researcher');
    await page.click('[data-act="rtab"][data-v="medals"]');
    check('the Medals tab lists every medal', (await page.$$('#v-researcher .medal-card')).length >= 12);
    await page.waitForTimeout(400);
    await page.screenshot({ path: OUT + '41-medals.png' });
    const coins = await page.evaluate(() => window.__fm.p.coins);
    await page.click('#v-researcher [data-act="medal"][data-id="catalog"]');
    await page.waitForSelector('#modal .medal-won');
    check('claiming a medal pays out and celebrates', (await page.evaluate(() => window.__fm.p.coins)) > coins && /Bronze/.test(await page.textContent('#modal')));
    await page.waitForTimeout(1200);
    await page.screenshot({ path: OUT + '42-medal-won.png' });
    await page.click('#modal [data-act="close"]');
    check('a claimed tier shows on the medal', !!(await page.$('#v-researcher .medallion.t1')));
    // Sanctuary
    await page.click('#tab-station');
    await page.click('#tab-sanct');
    check('the Sanctuary shows your Lingerlings', (await page.$$('#v-station .resident')).length === 7);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: OUT + '43-sanctuary.png' });
    await page.click('#v-station .resident[data-id="fizzfin"]', { force: true });
    await page.waitForTimeout(300);
    check('petting gives Bond with a heart burst', (await page.evaluate(() => window.__fm.p.bond.fizzfin)) === 3 && !!(await page.$('#v-station .heart-burst')));
    await page.waitForTimeout(1300);
    check('a petted Lingerling is marked for today', !!(await page.$('#v-station .resident.petted[data-id="fizzfin"]')));
    await page.click('#v-station .resident[data-id="fizzfin"]', { force: true });
    check('each Lingerling can be petted once a day', (await page.evaluate(() => window.__fm.p.bond.fizzfin)) === 3);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    check('no horizontal overflow in the new screens', !overflow);
    const saved = await page.evaluate(async () => { const r = await new Promise((res) => { const q = indexedDB.open('fieldmarks', 1); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('save'); g.onsuccess = () => res(g.result); }; }); return JSON.stringify(r); });
    check('streak, medals and Sanctuary save with no location fields', /"streak"/.test(saved) && /"medals"/.test(saved) && /"sanctuary"/.test(saved) && !/"(lat|lon|latitude|longitude|cellKey)"/.test(saved));
    check('no script errors in the new screens', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
} catch (e) {
  check('e2e run completed without exceptions', false, String(e?.stack || e));
} finally {
  await browser.close();
  if (server) await new Promise((r) => server.httpServer.close(r));
}
const failed = results.filter((r) => !r.ok);
writeFileSync(OUT + 'results.json', JSON.stringify(results, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
