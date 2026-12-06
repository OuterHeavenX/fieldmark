# Fieldmarks

*A pocket field-journal RPG that turns the streets around you into a small playable map.*

Places leave behind living impressions called **Lingerlings**: a train passing at night, wind through a vacant lot, rain on a sidewalk. You're a field researcher. You find them, stabilize them in short turn-based encounters, and record them in your **Field Guide**. Lingerlings you capture become companions with their own abilities.

- **Play:** https://outerheavenx.github.io/fieldmark/ (opens on iPhone Safari with zero setup; tap **Play Demo** if you don't want to share your location)
- **Widget script:** [`scriptable/FieldmarksScanner.js`](scriptable/FieldmarksScanner.js), also served at https://outerheavenx.github.io/fieldmark/FieldmarksScanner.js
- **Stack:** TypeScript + Vite, static build, no framework, about 40 kB gzipped JS. Canvas map renderer fed by vector tiles.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173/fieldmark/
npm test           # unit tests, including widget ↔ browser seed parity
npm run build      # regenerates the widget, type-checks, builds dist/ for /fieldmark/
npm run preview    # serve dist/ at http://localhost:4173/fieldmark/
npm run e2e        # Playwright checks against the production build (emulated iPhone, mocked GPS)
```

`FM_BASE=/ npm run build` builds for root hosting. `FM_GAME_URL=… npm run widget` points the widget at another deployment.

Geolocation needs HTTPS (or `localhost`). To test on a phone over your LAN, use Demo mode or an HTTPS tunnel.

## The first ten minutes

1. **Use My Location** or **Play Demo**.
2. A small illustrated map is centered on you, and a warm *Chapter signal* sits right beside you.
3. Tap it to see its clue, difficulty (★) and distance.
4. In the encounter, read the telegraphed **Next action**. **Probe** it into the capture band (Flux ≤ 50%), **Attune** to steady it, then **Bind**.
5. On capture, the Field Guide entry fills in and you earn XP and, at level-up, skill points.
6. **Equip** your new companion. Its ability is a free action in the next encounter.
7. Follow a trail of clues, using **Survey** (stationary) or by studying signals, to a Railknell. It teaches a different strategy: Brace its charged Toll.

### Chapter 1: The Quiet Signal (about 30–45 minutes)

| Step | Goal | Teaches |
|---|---|---|
| 1 | Capture the warm flicker (guided) | Probe → Attune → Bind |
| 2 | Equip a companion | Companions |
| 3 | Follow the hum: 3 clues from Survey or nearby signals | Stationary play, scanning |
| 4 | **Read the Charge**: capture a Railknell, Brace 2 released charges | Telegraphs and Brace |
| 5 | **Focus Discipline**: in one encounter Attune ×2 and use companions ×2, then capture | Focus economy, companions |
| 6 | **Field Survey**: catalog 6 different Fieldmarks | Exploration, habitats, hours |
| 7 | **The Last Departure**: the Midnight Terminus | Combines telegraphs, Focus and companions |

Afterwards, exploration continues. Rare Fieldmarks leave clues in the Field Guide, for example Fogloom: *"Near water after dark. Listen for three short chimes."* (The game plays three chimes and draws ripples on the signal.)

Every chapter step can be completed from any location or entirely in Demo mode. Chapter leads always appear beside the player and never depend on terrain data.

## Rules

**Player.** Level, XP, HP and Focus. Three attributes, raised with one skill point per level:

- **Power**: +4 Probe damage per point, stronger Focused Strike.
- **Perception**: +3% capture odds per point, faster Survey cooldown, +Focus every 2 points.
- **Resolve**: +6 max HP per point, +8% Brace reduction per point.

**Abilities.**

- Available from the start: **Probe** (controlled Flux damage, +1 Focus, the first one reveals a behavior note), **Brace** (reduce the next hit and restore 2 Focus; bracing a *released charge* leaves the Fieldmark **Exposed**), **Attune** (2 Focus: +1 Steady, max 3) and **Bind** (capture).
- Unlocked with skill points: **Focused Strike** (Power, Lv 2), **Read Timing** (Perception, Lv 2) and **Hold Fast** (Resolve, Lv 3).

**Capture formula.** This is documented in `src/game/battle.ts`. The result is always clamped to 5%–95%.

```
p = 0.20
  + 0.30 if Flux ≤ 50% (capture band), else −min(0.30, (flux% − 50%) × 0.6)
  + 0.10 × Steady (max 3)          + 0.03 × Perception
  + 0.15 if Exposed                + timing bonuses (Read Timing 0.15, Lantern Read 0.12, Last Call 0.20)
  + 0.10 × failed Binds this encounter (familiarity, so failures never become a grind)
  + 0.25 Guided (first encounter only)
  − rarity (uncommon 0.05, rare 0.12, chapter boss 0.15)
```

A failed Bind costs one Steady stack, adds 8% Flux and gives the Fieldmark its turn. The roll is seeded from the encounter key plus a save nonce, so reloading can't re-roll it. Probes can't drop Flux below 8%, so damage stays controlled. The UI always shows the next enemy action, the bind chance, and every factor affecting it.

**Defeat and leaving.** You can leave at any time. The signal stays and only progress inside that encounter is lost. After a defeat you catch your breath for 30 seconds, then retry.

**Companions.** Equip up to two. Each species has one support ability: a free quick action, one per turn, with a cooldown.

**Duplicates.** A repeat capture gives research credit (research levels at 1, 3 and 5 captures) and half XP. Each encounter rewards once.

**Lingerlings.** There are 80 original species across four habitats and eleven elemental types: 72 found in the wild and 8 evolved forms.

| Habitat | Common / Uncommon | Rare | Ultra Rare | Legendary |
|---|---|---|---|---|
| Urban | Porchlight Moth, Crosswalk Choir, Neonewt, Parcelpine, Plugpup, Postling, Flyerling | Windowwake, Muralynx | Marquee Kirin, Rooftop Griffin | Neonarch |
| Water | Rainprint, Coinkoi, Skimmerling, Runnel Otter, Bottlecrab, Padtoad | Fogloom, Wakeray | Moonwell Whale | Beaconback |
| Green | Rootscript, Curbsprout, Hedgewhistle, Mossquito, Thimbleknight, Sprinklershrew, Pinecub | Bloomwraith | Hollowheart, Stargazer Fawn | Sylvastag |
| Transit | Railknell, Turnstile Hare, Static Lark, Ticketbat, Shelterback, Gapgecko, Bollardsnail | Semaphore Stag, Escalapillar | Junction Phoenix | Meridian |

The Midnight Terminus is the chapter boss.

**Evolved forms:** Lampwright Moth, Boulevard Choir, Pavement Lion, Gatekeeper Hare, Hydrant Hound, Stonestride, Platform Monitor, Mossdrake.

**Art.** Everything is original inline SVG. A shared shading kit adds gradient bodies, a volume filter (inner shadow plus rim light) and catchlight eyes. In battle, on result screens and in evolutions, Lingerlings blink and breathe. Rare and rarer creatures get an aura: blue for Rare, magenta for Ultra Rare, and spinning gold rays for Legendary. Silhouettes are shown until a species is observed.

**Rarity.** The ladder is **Common → Uncommon → Rare → Ultra Rare → Legendary**. Rare and rarer signals ring three chimes and get a map halo: dashed blue, magenta, or gold with rays. In battle they **escape** after 14 turns (Rare), 12 (Ultra Rare) or 10 (Legendary), and the signal is gone.

- **Ultra Rare:** each appears only in its habitat during its hours, about 2.5% per terrain signal there and 1% per Survey.
- **Legendary:** one per habitat, about 0.6% per terrain signal, and *only* when a real-world condition is met:
  - Neonarch: urban, Friday or Saturday night.
  - Beaconback: water, full moon.
  - Sylvastag: green, weekend dawn.
  - Meridian: transit, new-moon evenings.

Moon phase is computed on the device. Clues are in the Field Guide.

**Evolution.** Duplicate captures become *copies*. Eight Lingerlings can evolve. Evolving needs:

- 4 copies, of which 3 are used up,
- a minimum Researcher level (5–7),
- Residue (10–14),
- coins (150–220),
- for some lines, a time of day: Porchlight Moth at dusk or night, Curbsprout and Skimmerling by day, Mossquito at dawn or dusk.

An equipped companion evolves in place. Evolved forms have stronger companion abilities and can't be found in the wild. Tap any requirement for an explanation card: status (have vs need), what it means, how to get it, a tip, and a "Show me" action. The time-of-day requirement shows a countdown; ⓘ explains evolution overall. See **Field Guide → entry → Evolution**, or **Researcher → Evolution Lab**.

**Daily Requests.** Tap any request for a plain-language card: what it means, step-by-step how to do it, progress, reward, time until reset, and a "Show me" button that jumps to a matching signal (or runs a Survey). The ⓘ button explains the system. Three tasks per local day, for example "Capture 3 Lingerlings", "Capture a Water Lingerling", "Disperse 2", "Brace 2 released charges", "Survey twice". Each pays coins (and sometimes a jar); finishing all three pays +60 coins and +2 jars.

**AP (Action Points).** Starting an encounter costs AP: Common 1, Uncommon 2, Rare 3, Ultra Rare 4, Legendary 5. Chapter leads cost 1, and the very first is free.

- You have 10 AP plus 1 per two levels.
- AP regenerates 1 every 6 minutes, about an hour to full, and refills on level-up.
- In practice that's about 5–7 encounters per sitting, so the collection takes many visits.

**Field Jars (capture devices).** Every Bind uses a jar, hit or miss. You start with 5.

- More jars: +3 daily restock from day two, +1 per level-up, +1 per assignment, and more at chapter completion.
- **Grinding:** *Disperse* a Lingerling in the capture band to release it for **Residue** (Common 2 up to Legendary 15). 3 Residue crafts a Field Jar in Researcher → Field Kit.
- **Gilded Jars** (8 Residue, or from chapter rewards) add +15% to a Bind. Save them for Ultra Rares and Legendaries.
- Jars carried into an encounter are saved with the battle and written back once, so a reload never duplicates or loses them.

**Coins and the Field Supply Shop.** Coins are an in-game currency earned by playing. There is no real money and no purchases outside the game. Tap the ⚡/🫙/🪙 pill in the top bar, or **Researcher → Field Kit → Shop**.

| Item | Price |
|---|---|
| Field Jar | 30 🪙 |
| Jar Crate (×5) | 135 🪙 |
| Gilded Jar (+15% Bind) | 120 🪙 |
| Thermos of Tea (+3 AP, once per day) | 60 🪙 |

- **Earning:** captures pay 10 × rarity (Ultra Rare 120, Legendary 250; half for duplicates, +50% if Gleaming). Disperse pays 6 × rarity. Level-ups give +25, assignments +50, the chapter +200, and daily supplies +20 from day two.
- You start with 50 coins.
- Residue can be sold for 5 coins each, but crafting is better value.
- Jars bought mid-encounter go straight into the encounter.
- Tap any item (or Sell Residue) for an explanation card: what it is, how it works, when to use it, how many you own, and a Buy button. The ⓘ next to your coins explains how coins work.

**Gleaming variants.** About 1 in 16 signals is a *Gleaming* specimen: a recolored Lingerling with sparkles on the map, in battle and in the Field Guide, worth +10 XP. The roll is deterministic per signal, so reloading can't reroll it.

**Battle stages.** Each habitat has its own backdrop (skyline, pond, park, platform), lit by your local time of day: dawn, day, dusk or night with stars and lit windows.

## Types

Every Lingerling has one of eleven types: **Gale** (air), **Terra** (land), **Tide** (water), **Spark** (lightning), **Leaf** (grass), **Stone** (rock), **Steel** (metal), **Ember** (fire), **Frost** (ice), **Glow** (light) and **Shade** (dark). The chart lives in `src/data/types.ts`.

| Type | Strong against |
| --- | --- |
| Tide | Ember, Terra, Stone |
| Ember | Leaf, Frost, Steel |
| Leaf | Tide, Terra, Stone |
| Spark | Tide, Gale, Steel |
| Terra | Spark, Ember, Steel |
| Stone | Gale, Ember, Frost |
| Steel | Stone, Frost |
| Gale | Leaf, Terra |
| Frost | Leaf, Gale, Terra |
| Glow | Shade |
| Shade | Glow |

- In an encounter, your **lead companion** (the first one equipped) sets your type.
- If your type beats the Lingerling's, Probe and Focused Strike do **×1.5** Flux damage. If its type beats yours, your hits do ×0.75 and its hits on you do ×1.5.
- With no companion equipped, everything is ×1.
- The battle screen shows the matchup. Researcher → Companions has a **Make lead** button. The Field Guide can filter by type.

## Field Station

The fifth tab gives you ways to progress without catching anything. Rules are in `src/game/station.ts`.

- **Professor Wren (Lessons).** Three new questions each local day about type matchups, habitats and Lingerling types (species questions prefer ones you have met).
  - Each correct answer: +30 XP and +15 coins.
  - A wrong answer gives +5 XP and an explanation.
  - All three right earns a Gilded Jar.
  - Includes the full type chart.
- **Dr. Mossby (Clinic and Bond).**
  - Free full heal any time, which also skips the 30-second rest after a defeat.
  - Three free **checkups** per day (Bond +8 each, once per Lingerling).
  - **Treats**: Sunberry Treat costs 25 coins (+15 Bond); Residue Crystal costs 3 Residue (+12 Bond).
  - Companions also gain Bond from every encounter they share: +2, or +4 on a capture.
  - Bond levels are Shy, Friendly (20), Close (50, +1 team boost) and Best friends (100, +2 team boost).
- **Ranger Juno (Expeditions).** Send a Lingerling that isn't a companion on a real-time trip. You get 2 slots, or 3 from level 6.

  | Place | Time | Types | Unlocks at |
  | --- | --- | --- | --- |
  | Sunflower Meadow | 30 min | Leaf, Gale, Glow | Level 1 |
  | Old Quarry | 1 h | Stone, Terra, Steel | Level 2 |
  | Misty Harbor | 2 h | Tide, Frost, Spark | Level 3 |
  | Ember Hills | 4 h | Ember, Shade, Stone | Level 5 |

  - Rewards are coins, Residue, sometimes a Field Jar, and Bond +5. They scale with trip length and rarity.
  - A type match gives ×1.5 coins, +1 Residue and double the chance of a **new friend**: a Common or Uncommon Lingerling of that place's types that joins your collection.
  - Rewards are seeded at departure, so reloading can't re-roll them.
- **Daily Requests** can also ask for lessons, clinic care or an expedition.

## Visuals

- **Custom icons:** hand-drawn SVG icons for jars, Gilded Jars, coins, AP, Residue, tea, crates, requests and the shop (`src/icons.css`, generated). They look the same on every device, unlike emoji.
- **Capture jar:** Bind throws a jar, swirls the Lingerling in, and wobbles 1–3 times (more wobbles means better odds) before sealing with a burst, or popping open on a miss. The turn is saved before the animation plays, so a reload can't change the outcome.
- **Move effects:**
  - Your moves: Probe fires a light beam, Brace raises a shield that cracks when it's hit, and Attune draws tightening rings.
  - Their moves: strikes slash, a charge glows with orbiting sparks, a release lands with a shockwave and screen shake, drains pull particles out of you, and surges send motes rising.
  - Companions slide in with an assist card.
- **Signature idle motions:** each Lingerling moves in its own way. Moths flap, signs blink or flicker, whales float, hares hop, trees sway, the Railknell vibrates, striders skitter.
- **Map by time of day:** dawn, day, dusk and night palettes. At night you get lit windows and street-lamp glow, and at any hour there's shimmering water and hatched parks. Overlapping signals stack into numbered clusters; tap one to zoom in.
- **Journal Field Guide:** observed Lingerlings are pencil sketches, cataloged ones are taped-in photos, and STUDIED and MASTERED stamps mark research levels. Notes are hand-lettered (Noteworthy on iPhone).
- **Celebrations:** a level-up ribbon with confetti, a full-screen "A RARE / ULTRA RARE / LEGENDARY LINGERLING APPEARS!" splash, and a chapter ending scene with the Midnight Terminus departing.
- **Reduced motion:** all of these respect the setting. Effects and the jar animation are skipped, and splashes stay brief and static.

## Chapter 2: The Eleven Wardens

Chapter 2 adds the **Warden Hall** at the Field Station. It has eleven original Wardens, one for each type, plus **Grand Warden Halcyon**. Every Warden is a 3D character like the Station helpers.

**Unlocking.** Wardens open in tiers as you earn badges:

| Tier | Opens at | Wardens |
|---|---|---|
| I | open from the start | Fern (Leaf), Zephyr (Gale), Clod (Terra) |
| II | 2 badges | Marina (Tide), Volta (Spark), Basalt (Stone) |
| III | 4 badges | Rivet (Steel), Cinder (Ember), Flurry (Frost) |
| IV | 7 badges | Lumen (Glow), Umbra (Shade) |
| Finale | all 11 badges | Grand Warden Halcyon, with a mixed team |

**Duels.** You pick a team of up to three captured Lingerlings. The picker suggests counters and marks each Lingerling as strong, even or weak against that Warden. Each turn you choose one action, then the Warden replies:

| Action | What it does |
|---|---|
| **Strike** | A type move. Damage is Attack × type matchup (×1.5 or ×0.75). +1 Spirit. |
| **Guard** | Halves the next hit and gives +2 Spirit. Guarding a telegraphed *charged* Signature blocks two thirds of it and knocks the Warden off balance, so your next hit does ×1.5. |
| **Signature** | Costs 3 Spirit. Double damage. |
| **Cheer** | Once per duel. Heals 40%. |
| **Swap** | Brings in another Lingerling. It's free when the active one is tired out. |

- The Warden shows its next move in advance, as wild Lingerlings do.
- Tier III and higher Wardens swap out a Lingerling that is weak against yours.
- Your Lingerlings' duel stats grow with your level, Power and Resolve, research (5+ captures) and Bond.

Duels are pure and seeded (`src/game/duel.ts`), so a reload never re-rolls a turn, and a duel in progress is saved.

**Balance.** Unit tests play every Warden from start to finish:
- At its recommended level, sensible play with a good team wins at least 80% of the time.
- Against tier III and higher Wardens, mashing Strike with a poorly matched team loses.

**Rewards.**
- **First win:** the Warden's badge, XP, coins and jars (plus a Gilded Jar from tier II on).
- **Warden's gift:** a rare Lingerling of that Warden's type appears beside you on the map. If it slips away, a new one appears.
- **Rematches** pay smaller rewards once a day.
- **A loss** costs nothing and still adds a little Bond.
- **Grand Warden:** beating Halcyon completes Chapter 2 and makes you a Grand Researcher.

Warden progress is stored in the save without any location data. The gift signals are abstract chapter leads placed beside you.

## Daily streak, Field Medals and the Sanctuary

- **Daily check-in.** The first time you open the game each day (your local day), a banner slides in with that day's gift. A 7-day streak calendar ramps up: coins, jars, Residue, XP, and on day 7 (and every day after) a Gilded Jar plus 100 coins. Missing a day restarts the streak; your best streak is kept. Tap the banner to see the calendar.
- **Field Medals** (Researcher → Medals). 15 long-term goals (catalog, captures, types owned, evolutions, gleaming finds, rares, best friends, Warden badges, duel wins, expeditions, lessons, streak, pets, level), each with Bronze, Silver and Gold tiers and its own reward. A dot on the Researcher tab means a tier is ready to claim.
- **Sanctuary** (Field Station). Up to 12 of your Lingerlings (closest friends first) wander a park. Tap one to pet it: +3 Bond, once per Lingerling per day, up to 5 pets a day.

None of this stores location: days are local day numbers, and saves are validated the same way as before.

## 3D Lingerlings and characters

Every Lingerling and every Field Station character is a 3D model rendered with [three.js](https://threejs.org) (0.169.0).

- **Built from the 2D art:** there are no separate model files. `src/art/three3d.ts` reads each drawing's vector shapes and builds them into rounded 3D shapes, layered front to back. Lines become rounded tubes. Gleaming variants get the same hue shift as in 2D.
- **Live models:** these places show models that move with the species' own idle motion (flapping, hopping, swimming and so on):
  - the start screen
  - encounters
  - journal portraits
  - team slots
  - catch results
  - evolutions
  - expedition returns
  - the Station helper card

  Drag a model to spin it; it eases back when you let go. Taking a hit makes it flinch. With reduced motion on, models stand still.
- **Snapshots everywhere else:** Field Guide cards, lists, chips and map markers use cached 3D renders. One shared WebGL context draws every live model, so a full Field Guide stays fast.
- **Fallbacks:** unknown Lingerlings stay as flat silhouettes and sketches. three.js is loaded on demand in its own chunk, so the first screen paints straight away with 2D art and upgrades in place.
- **Flat art option:** you can switch back under **Researcher → Settings → 3D Lingerlings → Flat**. Devices without WebGL keep the 2D art automatically.

## Look and feel

- **Palette:** bright, child-friendly colors. The top and bottom bars use a purple-to-pink gradient, cards are white, buttons are coral, sky-blue and gold, and the habitat colors are vivid. Headings are rounded, and outlines are deep indigo instead of brown.
- **Researcher → Lingerlings:** your caught Lingerlings as a 3×3 grid of art cards, nine per page, each showing rarity, copies, its team boost, an Equipped ribbon and an evolve-ready marker. Tap a card for details or to equip.
- **Researcher → Companions:** your two team slots, each with its ability and its **team boost**.
  - Habitat sets the stat: Urban +Power, Transit +Perception, Green +Resolve, Water +max Focus.
  - Rarity sets the size: Common and Uncommon +1, Rare and Evolved +2, Ultra Rare and Legendary +3.
  - A mastered Lingerling (5+ captures) adds +1, and two companions from the same habitat add a +1 pair bonus.
  - A table shows You + Team = Total, with what each stat does.
- **Researcher:** fits on one screen. A compact header shows level, XP, AP, jars, coins and unspent skill points, and there are six sections: **Skills, Companions, Evolution, Kit & Shop, Goals, Settings**. Wide screens put the section menu on the left with the content on the right, phones get a tab row, and there's no sideways scrolling.

## Layouts

- **Phones (portrait):** a full-height map with a bottom sheet listing signals.
- **Wide screens** (≥ 760 px, such as foldables, the iPhone Duo, landscape or tablets): the map and the signal/requests panel sit side by side. The battle splits into a stage column and an actions column, Researcher flows into 2–3 columns, and the Field Guide grid widens.

## Map source

The default source is **[OpenFreeMap](https://openfreemap.org)** vector tiles in the OpenMapTiles schema, with data © OpenStreetMap contributors. It needs no key or account.

- **Terms**, checked on 2026-11-30 against openfreemap.org and /tos: the public instance is free with no registration, no API keys and no request limits, and commercial use is allowed. Attribution is required: "OpenFreeMap © OpenMapTiles Data from OpenStreetMap". Bulk or offline downloads are allowed only within strict limits. **Fieldmarks does not cache tiles offline**, and the service worker ignores all cross-origin requests.
- **Attribution** stays visible on the map at all times.
- **Network.** The game fetches `https://tiles.openfreemap.org/planet` (the versioned TileJSON) and then 1–4 z14 `.pbf` tiles per area. CORS is `*`. The end-to-end test checks that live mode makes no other third-party requests.
- **Rendering.** `src/map/renderer.ts` draws roads, paths, parks, water, rail and buildings on a canvas in a subdued field-journal palette.
- **Isolation.** Provider-specific code lives only in `src/map/openfreemap.ts`, which implements the `MapSource` interface in `src/map/types.ts`. To switch providers, write another `MapSource`.
- **Habitat.** `src/map/habitat.ts` classifies each cell as water, green, transit (surface rail or stations; tunnels are ignored), urban or neutral, using only what the tiles expose.
- **Fallback.** If tiles fail, the game shows a clearly labelled **Procedural area view**. Habitat becomes neutral and play continues.

## Location and privacy

- Location is requested **only after you tap**, watched **only while the page is visible** (the watch stops when hidden) and kept **in memory**.
- **Saves, URLs, logs and Scriptable files never contain coordinates.** Encounter claims and survey records are stored as one-way hashes, so saves don't even contain cell ids. Import rejects files that contain location fields.
- There are no analytics, trackers, accounts or location history.
- The map provider can infer the general area you're viewing from which tiles are requested. That's true of every map provider. Demo mode makes no third-party requests.
- Denied permission, timeouts, poor accuracy (shown as ±m when it affects play) and stale fixes each get a clear message, with Retry and Demo options.

## World generation

The world is divided into coarse cells, about 280 m tall, with longitude width scaled by latitude. Each cell has **2 base slots**, generated from a shared deterministic seed: `hash(cell, slot, hourly window)`. Time of day uses the player's local time. These base slots are exactly what the widget computes.

The browser adds extras on top:

- **1 terrain slot** per cell, based on mapped habitat.
- **Survey** leads, one per cooldown, available without walking.
- **Chapter** leads.

Signals within 450 m are playable from where you stand. They're abstract impressions, not destinations. There are no turn-by-turn directions and nothing requires entering a building or crossing a road.

**Hysteresis.** You only change cells once a fix is more than 40 m inside a neighbor with accuracy of 150 m or better, so GPS drift at an edge doesn't reset signals.

**Consumed encounters** are saved, so reloading never regenerates a reward.

## Saves

Progress lives in **IndexedDB**, falling back to localStorage, under a versioned schema (`schema: 1`). A save holds chapter state, XP, skills, journal, companions, encounter claims, settings and the **battle resume state**.

- The battle is saved after every turn.
- Turns are locked to the turn number shown in the UI, so double taps resolve once.
- Rewards are written in the same save write that clears the battle, so a reload can't double-award.

**Researcher → Export / Import** makes validated backups. iOS can evict website storage for sites you haven't opened in a while, and private tabs don't persist, so export now and then.

Live and Demo progress are kept separate.

## Scriptable Field Scanner widget (optional)

1. Install **Scriptable** from the App Store.
2. Open [`FieldmarksScanner.js`](https://outerheavenx.github.io/fieldmark/FieldmarksScanner.js), select all, and copy.
3. In Scriptable, tap **+**, paste, and name it *Fieldmarks Scanner*.
4. **Run it once inside Scriptable** (▶︎) and allow location if asked. A medium preview appears.
5. On the Home Screen, long-press → **+** → **Scriptable** → small or medium widget → long-press it → **Edit Widget** → Script: *Fieldmarks Scanner*.

What it does:

- Computes the **same base leads** as the browser, from the same `src/shared/core.ts`, bundled by `scripts/build-widget.mjs` with no Node imports.
- Shows broad signal clues and difficulty, the last scan time and when leads shift.
- Uses `refreshAfterDate` to suggest a refresh just after the hourly rollover. iOS decides when refreshes actually happen, so after the rollover the widget says *"Leads have shifted · tap to rescan"*.

Privacy and links:

- If location is unavailable or worse than ±1.5 km, it shows **"Open to scan"**.
- Tapping always opens `https://outerheavenx.github.io/fieldmark/#scan`. The link is a static intent with no coordinates, cell id or history.
- The game then takes a fresh location in Safari. If Safari doesn't have permission, you'll see a Scan button and Demo.
- The widget writes no files and shows no level or collection counts. Saves stay in the browser and there's no sharing mechanism.

Parity is tested in `tests/parity.test.ts`. It runs the **generated** script in a mocked Scriptable runtime and compares it with the TypeScript core on fixed coordinates and timestamps. It also checks that every widget lead exists in the browser's base pool.

## Deployment

`.github/workflows/pages.yml` runs tests, builds with `FM_BASE=/<repo>/`, copies the widget into `dist/`, and deploys with the official Pages actions (`pages: write`, `id-token: write`).

In the repository: **Settings → Pages → Source: GitHub Actions**.

All asset paths, the manifest (`start_url`/`scope` `./`) and the service worker scope (`/fieldmark/`) are relative to the subpath.

## Real-iPhone acceptance checklist

- [ ] Open the live link in Safari with no setup. The start screen appears in under 2 s on LTE.
- [ ] **Play Demo**: capture the warm flicker in about 2 minutes, equip it, use Lantern Read next encounter.
- [ ] **Use My Location**: the permission prompt appears only after the tap. The map shows your real streets with attribution, and a chapter signal is beside you.
- [ ] Deny location (or set it to *Never*): a clear explanation appears, plus Demo. The steps shown match the browser (Safari, Chrome, Firefox, Edge, Android).

**Chrome on iPhone:** Settings app → Privacy & Security → Location Services → **Chrome** → *While Using the App* with *Precise Location* on. Then in Chrome, tap the icon left of the address bar → Permissions → Location.
- [ ] Walk about 300 m: the cell changes and signals update. Standing still at a cell edge does not flicker.
- [ ] Lock the phone mid-battle, reopen: the encounter resumes on the same turn.
- [ ] Airplane mode: the shell and Demo still load. Live shows the procedural view label.
- [ ] Add to Home Screen: the icon, standalone launch, safe areas and toolbar all look right.
- [ ] Mute toggle silences sound. With iOS Reduce Motion on, animations stop.
- [ ] Export a save, then import it again.
- [ ] Scriptable: paste, run once, add small and medium widgets. Leads and scan time show. Tapping opens `#scan` and the browser scans freshly.
- [ ] Scriptable with location off: the widget shows "Open to scan" and the link still works.

## Project layout

```
src/shared/      pure core shared with the widget (cells, windows, seeds, base pool)
src/game/        battle engine, profile/progression, chapter, encounters, economy, evolution,
                 Daily Requests, companion boosts, Field Station (lessons, clinic, expeditions)
src/data/        species roster, elemental types, abilities
src/map/         MapSource interface, OpenFreeMap, demo map, procedural fallback, habitat, renderer
src/geo/         visibility-aware location controller, cell hysteresis
src/store/       versioned IndexedDB save, validation, import/export
src/art, audio   original SVG creatures, synthesized sounds (no asset files)
scriptable/      widget template + generated FieldmarksScanner.js
tests/           vitest unit tests (+ mocked Scriptable runtime)
e2e/run.mjs      Playwright end-to-end checks + screenshots
```
