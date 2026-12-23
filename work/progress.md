# Redline — progress

Personal browser racing sim (Three.js + Vite + TS), deployed to GitHub Pages. Long-term: career modes (GT3 first, then F4–F1, rally, Le Mans), multiplayer, many real cars, custom handling, real tracks.

## Milestone 1: Nordschleife (in progress, 2026-12-17)
- Data pipeline (`npm run data`, needs data/raw from OSM API + AWS terrarium tiles):
  - tools/osm_merge.py merges OSM API tiles; tools/extract_loop.py chains relation 38566 into the lap
  - tools/build_world.py → public/data/nordschleife/{track.json, terrain.bin/json, landcover.png/json, trees.bin, buildings.json, roads.json}
  - 20,752 m lap, 2 m samples, start at T13; grades clamped to +17.5/-13.5 %; bridges from man_made=bridge outlines
- Runtime contracts: src/world/TrackData.ts (road surface = physics surface), src/core/{types,settings,palette}.ts, src/main.ts
- Parallel agents (file ownership): world/track (road + trackside), world/env + gfx (terrain, forest, buildings, sky, post), car (physics, model, cockpit, camera, input, audio), ui + game/LapTimer
- Car model: placeholder three.js ferrari.glb (Draco). Real GT3 models (Sketchfab CC-BY) need the user's login to download.

## Next
- Integrate agents' work, playtest, tune perf on M2/M3
- Push to GitHub (needs repo name + OK), enable Pages

## Visual upgrade to Strada level (2026-12-17)
- User raised the bar to Strada Passo Sera quality. Pulled CC0 Poly Haven assets (tools/fetch_polyhaven.py):
  textures → public/assets/ph (WebP diff/nor_gl/arm), small models → public/assets/opt (tools/optimize_models.sh, meshopt GLB),
  HDRI kloppenheim_06 (puresky 2k + 1k). Index: public/assets/manifest.json. ~50 MB total.
- Scanned trees (fir 7M tris, pine 14M) are unusable raw; simplification destroyed foliage. Baked 8-view impostor atlases
  (albedo + view-space normals) in the browser via tools/bake/index.html + save_server.py → public/assets/impostors
  (fir 3 variants, broadleaf 1, sapling 3). pine_tree_01 (914 MB) not baked: tab crashes; not needed.
- Env agent resumed with the upgrade brief; track and car agents told about the assets.

## First playtest feedback (2026-12-17)
- User: env looks nice; glare far too bright; a black box sticks out of the car; steering far too sensitive.
- Fixed steering (src/car/Vehicle.ts, Input.ts): speed-scaled lock (lock/(1+V/7)), input curve |s|^1.5, key ramp 0.34 s in / 0.16 s out,
  slower assisted wheel rate. src/car/steer-test.mjs compares full-press response (bundle with rolldown like sim-test).
- Fixed black box: cockpit rear bulkhead (Cockpit.ts) was a full-width rectangle whose top corners poked through the narrowing roof.
- Glare: sent to env agent (bloom/threshold, sun-side haze and god rays, exposure clamp). Not yet fixed.
- Pending tsc errors: env/index.ts (env agent mid-edit), track/veg.ts simplifySloppy typing.
- Karussell terrain carve fixed in tools/build_world.py (bowl dish now in road_height).

## Perf + camera pass (2026-12-17, commit 82617d5)
- "Crashes" were Vite HMR full reloads from agents editing files. Play/test on `npm run play` (build + preview :5189), not the dev server :5188.
- White flashes: transparent canvas + resize after render showed the white page. Now opaque canvas, dark body, resize before render.
- Shader hitches: main.ts warmShaders() compiles everything (forces visible/count/frustumCulled) during loading.
- Dynamic resolution: fixed steps + hysteresis, ignores hidden tab/hitches. maxPixelRatio high 1.25 / med 1.0 / low 0.85.
- Remaining cost (RTX 3050 laptop, 1080p): ~19 ms/frame; 4x MSAA on HDR target = ~7 ms (foliage alpha-to-coverage). Scene ~2.2M tris, ~390 calls.
- CameraRig: cockpit/bonnet mouse look (±0.6 rad yaw, ±0.21 pitch, deadzone 0.12, tau 0.28); chase height on mouse wheel (localStorage redline.chaseLevel.v1, default 0.45); chase hint reset on snap.
- Track: road repair patches desaturated (road_damaged scan looked like dirt).
- In flight when handed off: handling agent (Vehicle/Tyre/Input/GT3_SPEC: stop the drifting, stability assist) and car-visuals agent (transparency bug, GT3 interior rebuild, livery). Their edits in src/car may be partial/uncommitted.
- Gamedev skills repo cloned to scratch only; install into ~/.claude/skills was blocked (would overwrite existing physics-tuning/game-feel/procedural-gen).
- UPDATE: handling agent finished (uncommitted: Vehicle.ts, Tyre.ts, Input.ts, GT3_SPEC in config.ts, sim-test.mjs, steer-test.mjs).
  Root causes: steering assist fed spins (front-slip clamp ignored rear slide), identical front/rear tyres with 57% rear weight,
  brake bias 0.60, soft 7 deg tyre peak, loose TC. Fixes: per-axle tyres (rear mu x1.04), yaw damper + rear-referenced countersteer,
  ESC on outside front, bias 0.67, alphaPeak 5.5. Step steer 220 km/h: spun -> beta 1.8 deg; keys bot lap 8:45 (6 resets) -> 7:39.7 (0).
  Not yet playtested by the user. Still running: car-visuals agent.
- UPDATE: car-visuals agent finished. Transparency root cause: cockpitHide hid interior_light/interior_dark, which are whole-car meshes
  (diffuser, exhaust surround, underbody, arches); now shown with a cabinCutMask (cabinTrim.ts). Interior rebuilt (src/car/cockpit/*,
  Cockpit.ts): dash, binnacle display, detailed wheel, button box, cage with padding, seat/harness, small mirror. Livery "Redline Apex"
  (src/car/livery.ts, LIVERIES incl. 'nightfall'), projected in car space in the paint shader. Cockpit 36 calls/44k tris; model 75/310k.
- Lead: hill hold when stopped with no input (car rolled up to 40 km/h on grades), reverse capped ~25 km/h. Verified in :5189 build.

## Temporal AA (2026-12-17, commit 413b8ab)
- Why: Strada (three.js r180, WebGL2) renders single-sampled to an 8-bit target and anti-aliases with its own TAA; tried the same here.
- src/gfx/Taa.ts: jittered projection (Halton 8), resolve pass (depth reprojection for the world, the car's own motion for
  pixels inside the car's bounding box, 3x3 variance clip, Catmull-Rom history), then a sharpen + output pass. History is kept
  in a compressed range, so small hot speculars come out dimmer than with MSAA (less roof/exhaust glare).
- AA mode is one setting: aaMode() in src/core/settings.ts. TAA is the default on every tier; `?aa=msaa` and `?aa=fxaa` keep
  the old paths for comparison. Forest impostors blend two views under TAA (the per-pixel view dither turned into ghost trees).
- Measured with work/bench-aa.js (drives frames itself, 1-pixel readback per frame, same 150 m of track, RTX 3050, high tier,
  2400x1350 = 1080p at 1.25 scale): MSAA 11.1-11.8 ms (5 runs), TAA 10.0-12.3 ms (5 runs), FXAA 10.5 ms (1 run). No reliable
  frame-time difference. At 1920x1080: MSAA 9.3, TAA 8.2 (1 run each).
- The "4x MSAA = ~7 ms" and "~19 ms/frame" figures above did not reproduce in this benchmark (hidden browser pane, menu attract
  camera). The frame is bound by geometry: ~2.2M triangles and ~460 draw calls a frame (Strada: ~1M and ~170), about 3.3 ms of it CPU.
  Going from 1080p to 1350p (+56 % pixels) costs only ~2.4 ms. Next perf lever is triangle and draw-call count, not AA or resolution.
- Checked in stills at identical camera positions (native-resolution crops): cleaner hard edges and armco, slightly softer grass,
  no ghosting on the car in chase view at ~120 km/h. Not yet judged in live motion by the user (shimmer, ghosting while steering).
- __redline.frame() runs one whole frame (used by the benchmark). .claude/launch.json has a redline-play entry.
- The car commit bd29237 (handling, cockpit, livery) was made by another chat while this checkout was on perf/taa, so it sits on
  perf/taa and master does not have it yet.

## Racing line (2026-12-17)
- src/game/RacingLine.ts: ribbon along track.json's `line` offsets for the next 260 m, drawn with a draw range so it costs ~260 triangles.
  Colour compares the car's speed with a target speed per sample (cornering grip + downforce on the line's own curvature, then a
  backward braking pass): green fine, amber to red = slow down. Margins (GRIP, BRAKING) are set under the car's real limits.
- Setting `racingLine` (default on), toggle in Settings. Hidden in the menu. Crests, banking and gradient are not in the speed model.
- Checked in a chase-view drive off the start: green on the straight, amber then red into the first bend. Target speeds span 65-288 km/h.

## Apex Circuit front end + modes (2026-12-18)
Renamed to **Apex Circuit** (page title, README, wordmark). Storage keys keep their `redline.*` names.
- Modes are one table, `src/game/modes.ts`; menus, Session and HUD all read it.
  - Playable: GT3 hot lap, Endurance (3/6/12 laps), Time Trial (ghost/solo), Drifting (score attack 3 min / freerun), Open Drive (afternoon/golden/morning).
  - Shown locked "Coming soon": Formula, Career, Karting, Rally. Names avoid real trademarks (no F1 or Le Mans).
- `src/game/Session.ts` runs one mode:
  - Drift scoring: angle > 12°, combo up to ×5. Banked after 1.2 s calm; lost off track, on impact, or on a spin.
  - Endurance: fuel burn, tyre wear, a pit box at the line (stop 1.5 s; refuel plus new tyres), and the clock runs 13:30 → 19:42. Past about 19:45 the scene goes black because there is no night lighting yet.
  - XP and levels live in `src/game/Profile.ts`.
- Drift mode fits a drift-spec car: rear grip × 0.8, steering lock × 2.5, steering assist off. These come from new `Vehicle.rearGrip` and `lockScale` (default 1). The stock car would not slide past about 3° from the keyboard.
- Garage setup (`src/game/Setup.ts`) holds fuel (sets mass), compound (grip/wear), brake bias, TC and ABS. TC and ABS are integer levels 0..5, and the defaults 3/4 equal the old tuning. They moved out of Settings.
- Ghost (`src/game/Ghost.ts`): pose at 20 Hz, about 7.5 KB a lap in localStorage, drawn as a depth-prepass lime shell.
- UI: `src/ui/front.ts` + `front.css` (menus, garage, records, settings, pause, results, arrow-key nav). The HUD (`src/ui/index.ts`) gained drift and endurance panels.
- Card art is in-game renders in `public/assets/ui/cards/*.webp`, about 0.9 MB total. To redo them: `node tools/card-saver.mjs`, then in the page eval `work/capture-cards.js` (fetch it from :5199) and `await __cards.run()`.
- Verified in the browser (1600×900):
  - Menu, garage (stepper, orbit cam), pause/resume, results.
  - Drift chain build/bank/lose, endurance pit (20 L → 45 L, tyres reset, car held during service).
  - Ghost record/replay interpolation, Open Drive clock and its restore on quit, arrow-key nav.
- Sim test lap 7:39.70 with default factors.
- Bugs found and fixed:
  - The root's `data-screen` attribute swallowed every pause and row click.
  - Card art URLs resolved against the CSS file.
  - The canvas's inline gap scrolled the page by 4 px.
- Not done:
  - The livery and cockpit textures still say REDLINE (`src/car/livery.ts`, cockpit textures).
  - A real full-lap time-trial run with the ghost was not driven end to end; record/commit/replay was checked through the API.
  - Hidden-pane screenshots blend stale frames; show the Browser pane before judging visuals.

## Weather, optimal racing line, pit lane (2026-12-18, uncommitted)
- **Weather** (`src/gfx/Weather.ts`): clear / cloudy / overcast / rain / fog. Each preset sets cloud cover, sun strength, overcast deck (Sky `setOvercast`), fog density, road wetness (`uWet` in road + kerb shaders: darker, glossier) and rain streaks (`RainFx`, 7k line segments wrapped around the camera, half on low quality). Wet grip: `Vehicle.wetness` × `WET_LOSS` per surface. Setting lives in Settings ▸ World & sound and in the Garage; the garage shows the track conditions.
  - Measured (headless): 200→0 km/h braking takes 82 m dry vs 105 m wet; 0–200 km/h takes 10.1 s vs 11.8 s.
  - Rain has no direct sun; the exposure cap rises under the cloud deck so dusk rain stays readable.
- **Racing line** (`tools/racing-line.mjs`, rewrites only `line` in track.json): a minimum-curvature solver, coarse to fine, keeping the car centre ≥ 1.6 m inside the asphalt edge. The old heuristic in build_world.py had its sign inverted (outside at the apex). **Rerun the tool after any build_world.py rebuild.**
  - Headless bot: 7:34.4 → 7:14.9; offs 11 → 7. `LINEPROFILE=1` in sim-test makes the bot plan from the line's own curvature.
  - Known bug: `bowl` data flips sign abruptly at the ends of the Karussell bowls. The line avoids it; players driving deep there can still feel a step.
- **Pit lane** (`TrackData.pit` = `PIT_T13`, `src/world/track/pit.ts`): the real Nordschleife has no pits (races use the GP circuit's), so this is a compact lane on the left of the T13 straight, from −74 m to +66 m.
  - Its position is boxed in by the Hohenrain kerbs before it and a bridge at +70 m.
  - Layout: an asphalt apron widens off the edge; a 1.05 m swept pit wall runs from s1−8 to s2+8; 9 garages sit behind the armco; the start gantry spans the lane.
  - Paint: limit lines, a dashed lane split, and the player's yellow box at −4.25 m.
  - Physics: per-side verge/barrier widths (`vergeAtK`, `apronAtK`, `barrierOffset(s, side)`); apron surface is asphalt with 1 % fall; two-sided wall collision in `collideBarriers`; pit limiter (`pitSpeedCap`, 60 km/h, auto-brakes on the way in, HUD "PIT 60").
  - Endurance service now needs the car stopped in the box (`Session.inPitBox(tel)`).
  - Verified headless: limiter holds about 59 km/h; wall hits from both sides at 60–150 km/h deflect with zero penetration; the circuit lap is identical with and without the pit (7:14.93).
- Next: livery and cockpit still say REDLINE; `graphify-out/` is untracked; the minimap doesn't draw the pit lane.

## Spa-Francorchamps, second circuit (2026-12-19, uncommitted)
- **Data pipeline is per-track** (`tools/tracks.py` holds each circuit's config; pick with `TRACK=<id>` or a first argument, default nordschleife). `extract_loop.py`, `dem.py`, `build_world.py` read it; `OUT=<dir>` builds elsewhere for diffing. A Nordschleife rebuild to a scratch dir matched the committed data byte for byte (all track.json keys but `line`, terrain, trees, landcover, buildings, roads).
- **Spa build**: `python tools/fetch_track.py spa` (Overpass bbox + 42 z14 terrarium tiles, ~25 MB in data/raw/spa, gitignored) → `python tools/osm_merge.py data/raw/spa/osm data/raw/spa/osm.json` → `python tools/extract_loop.py spa` → `python tools/build_world.py spa` → `node tools/racing-line.mjs public/data/spa/track.json`. OSM has no Spa relation: the loop is a listed chain of oneway raceway ways; corner names come from OSM plus a per-way table (Rivage, Pouhon, Stavelot, Paul Frère, Bus Stop, Pit Straight). Length 6999 m, 17 sections, elevation 365..470 m.
- **Pit lane from OSM**: build_world projects the `pit_way` (OSM 323851541) onto the centreline and writes `track.json.pit` (a `PitLane`: right side, −246..341 m, 14.1 m apron, box at +64.7 m). It ends before La Source: the real lane runs inside the hairpin and exits on the Eau Rouge descent, which the apron model cannot follow. `TrackData.pit` = JSON `pit` ?? `PIT_T13` for the Nordschleife.
- **Game**: `src/world/circuits.ts` is the registry (id, track name, menu copy, gantry/marshal text, catch-fence sections, sector splits) plus the saved pick (`apex.circuit.v1`, `?track=` overrides). Play screen has a circuit picker; switching saves and reloads. Profile drift/endurance records moved to `profile.records[trackName]` (old top-level ones migrate to the Nordschleife). Best laps and ghosts were already keyed by track name.
- **Verified**: tsc; every mode starts on Spa (dist-spa preview, port 5190); Nordschleife loads and drives after switching back; headless `TRACK=spa node sim.mjs lap` = 2:35.48, 3 impacts, 1 off (Nordschleife unchanged at 7:14.93, 17 impacts).
- **Open**: Spa uses the Nordschleife card art; width is a flat 12 m (OSM has no width tags); the bot is ~12 % off a real GT3 lap at Spa.

## Thunderstorm, puddle reflections, night lights (2026-12-19, uncommitted)
- **Thunderstorm** weather (`src/gfx/Weather.ts`): darker deck, heavier slanted rain (rain uses 62 % of a now larger 11k-drop pool), `gloom` 0.6 on the adapted exposure, lightning (`Lightning`: a strike every 6–20 s, 2–4 flickers, its own unshadowed light; `Lighting.setFlash` scales fill, deck and exposure without a PMREM rebuild, gentler by day) and thunder (`Thunder`: synthesised noise roll, delayed by strike distance, follows the volume setting).
- **Puddles** (`src/gfx/Mirror.ts`, road shader in `materials.ts`): one planar capture per frame (640×360 HalfFloat; 480×270 every 2nd frame on Low) of the scenery mirrored in the road plane under the car, with an oblique near plane. Only objects on `REFLECT_LAYER` (3) are drawn into it: sky, forest, buildings, terrain, track structures/armco/fences/lamps, dressing, and every light (so the light count, and the programs, match the main pass). The road shader masks puddles from world-space macro noise (coverage grows with `puddle`: about 15–20 % in rain, more in a storm, more at the edges, less on the rubbered wheel tracks), sets them near-mirror and mixes in the projected capture with ripple distortion, distance and border fades. The car's footprint blocks sky reflection; tail lights streak on a wet road. Setting: Graphics ▸ Puddle reflections (Off/Low/High). Debug: the road material's `uPuddleDebug` uniform (`renderer.properties.get(mat).uniforms`) 1 = mask, 2 = capture only.
- **Night**: time of day now runs to 23:00. After sunset the key light becomes a cold moon (`keyDirW`), the sky gets a moonlit floor, stars and a moon disc, and exposure adapts up to 2.8. `Lighting.darkness` (0..1 from irradiance vs the 17:30 reference, gloom included) drives `lightState.lamps`.
  - **Track lamps** (`src/world/track/lamps.ts`): a 9.5 m mast every 45 m, alternating sides behind the barrier, skipping bridges (455 on the Nordschleife, 154 at Spa), instanced, with emissive heads. Road/kerb/verge/rail/concrete shaders light themselves from the nearest 16 lamps analytically (`LAMP_LIGHT` through the material's own `RE_Direct`, so wet asphalt gets highlights); two real point lights follow the nearest lamps to light the car.
  - **Car**: two unshadowed spot lights just ahead of the nose (lamp centres found per vertex in the projector-glass mesh), brighter lenses and tail lights, a dim warm cabin glow in the cockpit, backlit switch legends. Settings ▸ Headlights Auto/On/Off (auto: dusk, rain, thick fog). Beam strength scales with darkness, so daytime rain shows lit lenses but no light pool.
  - The car's lights live in `player-car-lights`, outside `PlayerCar.object`, because the ghost clones that object.
  - `lightState.rig` puts all the night's real lights in or out of the scene together; the other state is compiled in the background (`renderer.compileAsync`) 1.5 s after the first frame, so dusk in an endurance run causes no compile stall (measured: one ~6 ms frame). All 1203 materials held programs for both states afterwards.
- Modes: Open Drive has a Night variant (22:30); endurance now runs 13:30 → 20:45 and ends in the dark.
- **Frame cost** (RTX 3050 laptop, 1339×949, DPR 1, stationary chase cam on T13, 150 frames per run with a pixel readback each frame, runs alternated): clear day 7.7–8.1 ms median; clear night with all lights 8.3–8.4 ms; rain with reflections off / low / high 8.0–8.2 / 8.5–8.6 / 8.8–8.9 ms (3 runs each); night storm 9.3 ms. Reflections are the main cost (+0.7 ms on High).
- Not done: rain on the windscreen; headlights are one round cone (a real low-beam cut-off would need a shadow-casting spot for its cookie); puddles reflect nothing of the car itself (it is masked instead).

## Car choice (2026-12-19, uncommitted)
- **Registry** `src/car/cars.ts`: id, name, tagline, layout blurb, ModelConfig, CarSpec for 8 GT3 cars (fictional names; each entry's comment names its role/body). Pick saved in `apex.car.v1`, `?car=<id>` overrides without saving. `carStats(spec)` gives the picker's power / weight / downforce at 200 km/h / top speed.
- **Saves per car + circuit**: `recordKey(trackName, carId)` is the bare track name for `redline` (so old best laps, ghosts and records stay its own) and `"<track>|<id>"` for the rest. Used by LapTimer (`redline.best.v1.*`), Ghost (`apex.ghost.v1.*`) and Profile records (Session, Records screen).
- **Threading**: `PlayerCar(ctx, car)`, `CarAudio(spec)` (gear whine from the car's wheel radius and final drive), `Session(..., recordKey)`, `FrontEnd({ ..., car })`; main.ts handles the `car` event by saving and reloading (keeps `?track=`).
- **Menus**: car strip under the Play heading (paint-colour placeholder thumbs, tagline, layout, 4 stat bars on fixed GT3 ranges); Garage title, layout line, mass and the Car box show the chosen car; Records names it.
- **Handling**: specs differ in mass, CG, weight split, inertia, torque curve/limiter, final drive (scaled to the limiter so speed per gear stays comparable), aero, springs/dampers/ARB, LSD, brake bias. Chassis knobs were picked by a random search on the bot laps (both circuits) inside each car's role band. `CAR=<id>` selects the car in `sim-test.mjs` and `steer-test.mjs`.
- Bot laps (default BOTMU): see the table in the hand-off; every car within 2 % of redline on both circuits, no frames over 34 deg, impacts <= redline. At BOTMU 1.38 the bmw shows 7 spin frames and corvette/bmw 20 impacts (redline 11), so those two are tuned close to the edge of this bot.
- **Plugging in the real models** (data only, in cars.ts): replace `placeholder(0x...)` on each car with its own ModelConfig (url `models/<id>.glb`, aoUrl, wheelNodes, paint/glass material names, eye, bonnetEye, cabin, hull, tyreRadius), e.g. built from `public/models/cars.json`. Wheel positions come from the model's wheel nodes at load, so wheelbase differences (bmw long) arrive with the model. If `tyreRadius` differs from 0.36, set the spec's `wheelRadius` to match. Rerun the bot laps after: the wheelbase changes handling.
- Not done: the engine sound is the flat-six for every car (cylinder count / firing order would need an Audio worklet parameter); `steer-test.mjs`'s skidpad stub gained `pitSpeedCap` (it crashed before this change).

## Monza, third circuit (2026-12-19, uncommitted)
- **Build**: `python tools/fetch_track.py monza` (bbox 45.600..45.644 N, 9.258..9.306 E: 13.7 MB OSM + 25 z14 terrarium tiles in data/raw/monza). Python's urllib failed TLS to overpass-api.de (CERTIFICATE_VERIFY_FAILED, expired chain in Python's store; curl.exe works), so the bbox query was run with `curl.exe --data-urlencode "data=[out:xml][timeout:180];(nwr(45.600,9.258,45.644,9.306););(._;>;);out body;"` into data/raw/monza/osm/bbox.osm, then fetch_track.py fetched the tiles. Then `osm_merge.py data/raw/monza/osm data/raw/monza/osm.json`, `extract_loop.py monza`, `build_world.py monza`, `node tools/racing-line.mjs public/data/monza/track.json`.
- **Loop**: 20 listed oneway raceway ways (OSM circuit relation 284565 has the same chain). Start/finish at the relation's start node 1828499259 (`start: {node}` in tracks.py, new). 5797 m (real 5793), 10 sections, elevation 180..196 m, grades within 2.5 %.
- **Width**: OSM has no width tags. extract_loop.py now takes OSM `width` first, else a per-section `widths` table (Main Straight 15, Rettifilo 12.5, Curva Grande 13.5, Roggia/Lesmos 12, Serraglio/Ascari 12.5, Rettifilo Centro 13, Parabolica 14 m; approximations).
- **Pit lane**: OSM way 38168747 "Pit Lane" leaves the inside of the Parabolica and rejoins the main straight about 450 m before the first chicane. `pit_band` (new knob, default 6.5..10.5) widened to 4..14 m for Monza; result: right side, s -504..119, 16.1 m apron (lane centre 10.6 m past the edge), box at -178. Entry starts in the Parabolica exit and the exit closes at +119 m, both from the real way.
- **Oval bridge**: `over_raceway` (new) lets a raceway bridge that is not part of the loop count as an over-bridge, and a raceway deck wins the 12 m dedup against a path on it. The Sopraelevata Nord crossing lands at s=3298 (Serraglio, before Ascari) as the stock concrete over-bridge, 16 m deck.
- **Scenery**: `spruce` threshold (new, default 0.47) set to 0.80: 48k broadleaf, 0.7k spruce, 5k bushes from the park's OSM woodland. `h_sigma` (new, default 14) = 50 smooths DEM canopy noise out of the flat profile. 5762 OSM buildings (130k tris in the game, 30 meshes).
- **Gated changes**: every new build_world/extract_loop knob defaults to the old behaviour. A Spa rebuild to a scratch OUT matched trees/terrain/buildings/landcover/roads byte for byte and every track.json key but `line` (racing-line.mjs output).
- **Game**: `circuits.ts` entry `monza` (trackName "Autodromo Nazionale Monza", 11 corners, splits at Roggia and Rettifilo Centro, catch fences at the chicanes, Lesmo 2, Ascari, Parabolica). Preview: launch config `redline-monza` (dist-monza, port 5191, gitignored).
- **Verified**: tsc, vite build; headless `TRACK=monza` bot lap 1:58.13 default, 1:55.05 with LINEPROFILE=1, 0 impacts, 0 offs, no spins (BOTMU 1.55: 1:53.4, 1.70: 1:51.9). Spa unchanged at 2:35.48. Screenshots in work/monza/.
- **Open**: the bot gap to a real GT3 (~1:47) is acceleration/top speed (260 km/h at the end of the straights; 100->250 km/h takes ~13 s) plus the bot's conservative mu, not the track. Monza reuses Nordschleife card art; OSM buildings render as generic blocks (grandstands look like offices); run-off is grass, not Monza's gravel/asphalt; the minimap does not draw the pit lane.

## Tyre smoke, spray, grass and sparks (2026-12-19, uncommitted)
- New `src/gfx/TyreFx.ts`: one instanced draw call, ring buffer of 3072 particles (Low: 1536 and half the emission), no per-frame allocation. Particles are ballistic with drag, so the vertex shader evaluates them from their birth state; the CPU only writes the new rows (`addUpdateRange`). Premultiplied blend (sparks add), depth-tested, no depth write, renderOrder 19000, default layer only so the puddle mirror does not draw them. No lights added. Lit per particle from the sun, hemisphere light, haze colour (FogExp2), a forward-scatter lobe toward the sun, and the car's tail/brake lights at night.
- Hook: `PlayerCar` owns a `TyreFx`; `update()` calls `fx.update`, `reset()` clears it, `applySettings` sets the level. Setting `particles` (Off/Low/High, default High) in Graphics, label "Tyre smoke & spray".
- Fires on: smoke = asphalt/concrete/kerb, wheel slip (`wheelSlip`, 1 = grip peak, lockups read 5+) above 1.25, wheel or car above ~5-15 m/s, not wet. Grass = `verge` surface above ~3 m/s: dark clippings and soil, dust only while dry. Wet spray = `vehicle.wetness`^1.4 (more with puddles), scales with speed (smoothstep 14..55 m/s, so ~nothing at 60 km/h, a veil at 200), rear wheels full, fronts 45 %. Sparks = `impactSeq` change while within 3.4 m of the barrier offset.
- No gravel or dirt surface exists in the physics (`Surface` is asphalt/kerb/concrete/verge), so there is no gravel effect.
- Tuning notes: the chase camera sits 6 m back, so spray only reads if it is born with ~0.7-0.95 of the car's speed (wake) and big; the near-camera fade is 1.5..7 m for mist.
- Not done: soft (depth-fade) particles. The TAA path reads the scene depth texture from the same target, so sampling it in the scene pass would be a feedback loop. A ground fade and a near-camera fade stand in.
- Cost (RTX 3050, 1339x949, rain, 200 km/h spray, 120 frames, interleaved off/high): CPU `fx.update` 0.02 ms per frame. Frame time was noisy here (20-25 ms median with other tabs sharing the GPU): off 23.9/23.7, high 25.0/23.1, so the cost is inside the noise, roughly 0-1 ms.
- Harness: `__redline.car.fx` is reachable from the page; screenshots in `work/fx/`. Test used `R.input.poll` override, `R.car.vehicle.vel` set directly, `R.settings.weather` + `R.env.applySettings`, and for smoke a patched `fx.update` that forced `wheelSlip`, because the freerun car would not slide on demand.

## Trackside buildings and scenery (2026-12-19, uncommitted)
- **Why**: at Spa, OSM marshal posts (`P1`..`P19`, ~8 m² footprints) were extruded into 7 m towers on the verge (one stood in Eau Rouge).
  Grandstands and the OSM pit building came out as 4-storey grey office slabs. Every building used the same concrete look.
- **tools/buildings.py** (new; `build_world.py` calls it after writing track.json, or run `python tools/buildings.py <track> [--list]`) classifies each OSM footprint.
  Classes are house, apartments, shed, industrial, commercial, farm, church and grandstand, from the `building` tag, `building:levels`, `height`, `roof:shape`, amenity/shop, area and region.
  It picks an eave height capped at 1.15 × the footprint's short side + 1 m (so no towers), a roof shape, a wall material (render, brick, half-timber, stone, metal, concrete, glass, boards),
  a roof material (tile, slate, metal, flat) and per-region tints.
  It drops generic buildings within 25 m of the asphalt and anything over the pit-building band (pit width + 40 m), and stands within 3 m of the asphalt or with no room for a stand.
  Grandstands become track-aligned rectangles facing the track, pulled back to leave ≥ 8 m of run-off. Far stands (another layout's) face their own cluster.
  Spa now has 1263 buildings (62 dropped), Monza 5734 (28) and the Nordschleife 5645 (66).
  A scratch rebuild of Spa (`OUT=... python tools/build_world.py spa`) matches the committed trees/terrain/landcover/roads/buildings byte for byte (bld_out's rng draws are kept for that).
- **src/world/env/Buildings.ts** (rewritten, one material, still merged per 1 km chunk: 32 meshes at Spa):
  - Floors count from the high side of sloping ground; below that the wall continues as a basement/plinth. Before, eave = h + 0.6 × slope, which stacked storeys on hills.
  - Near-rectangular traces are snapped to their rectangle, so they get gable/hip roofs.
  - Roofs: mono-pitch for sheds, low pitch for industrial buildings, verge boards, flat roofs with parapets. There is a door, garage door or roller door on the longest wall.
  - The shader draws brick bond, rubble stone, half-timbering, metal ribs, concrete panels, curtain walls, boards, pantiles, slate and standing seams, with a shared screen-space bump.
    Windows are set per class (houses get glazing bars and shutters, shops get shopfronts, sheds have clerestories, churches have tall windows). `lightState.lamps` lights a share of them at night.
  - Grandstands: front wall, stepped treads, seat rows on the risers (OSM-seeded seat colour), side and back walls, and a cantilevered roof.
  - The wrapped window coordinates use `bPulseW` with the continuous coordinate's fwidth. Plain `bPulse` on `fract` drew seam lines.
  - BuildingRec gained optional `w rm c rc f` (src/world/env/data.ts). Old records still render with the earlier palette.
- **src/world/track/pit.ts**: the pit garages are now a pit building. Garages, a glazed upper floor with mullions, a roof terrace with a railing and a canopy (dark underside: the IBL's grass bounce turned a light underside olive).
- **Frame cost** (RTX 3050 laptop, 1339×949, DPR 1, `work/scenery/rig.js`, 14:00).
  Method: GPU-bound per-frame time from 30 frames rendered in one task with one readback at the end (nothing is presented, so no vsync), 200 settle frames per view, before/after builds alternated.
  The older per-frame readback loop reads 16.3–16.5 ms in both builds: it measures the 60 Hz present, not the GPU.
  Spa Eau Rouge before 3.26–3.48 / after 3.29–3.43 ms. Spa village before 2.78–2.94 / after 2.66–2.81. Spa pit straight before 3.78–3.91 / after 3.77–3.90.
  Monza main straight before 3.81–3.90 / after 3.82–4.11. Buildings on/off in the after build: 3.43/3.43, 3.32/3.35. Draw calls 274 → 276. Building triangles: Spa 31k → 37k, Monza 130k → 163k.
- Screenshots: work/scenery/before-*.jpg and after-*.jpg (same viewpoints). Preview: launch configs `redline-scenery` (dist-scenery, :5193) and `redline-scenery-before` (:5194).
- **Next**: textures. `work/scenery/download-list.md` lists 13 CC0 Poly Haven 1k sets (22.7 MB, not downloaded). `wallAlbedo()` is the drop-in point: a texture array per map, one layer per material.
  Known leftovers: some windows look speckled at night (likely the glass's env reflection). Real villages close to the Nordschleife (Breidscheid) lose their houses at 12–15 m.

## Building photo textures, per-circuit clearance, ground patch fix (2026-12-19, uncommitted)

- Downloaded the 13 approved Poly Haven 1k sets (diff, nor_gl, arm; 22.7 MB) with `python tools/fetch_polyhaven.py --tex <ids>`
  (new mode: textures only, jpg kept in data/raw/ph/tex, WebP in public/assets/ph/<id>/, merged into public/assets/manifest.json).
- photo.ts: `BUILDING_LAYERS` (15 layers: the 13 new sets + white_plaster_rough_01 + roof_slates_02) packed like the terrain
  into an albedo and a detail DataArrayTexture (normal xy, roughness, AO), 512 px per layer (256 on quality Low): ~42 MB / ~10 MB VRAM.
  arm kept: it rides in the detail array's B/A, no extra texture.
- Buildings.ts: `bLayerOf(type, material, seed)` picks a layer per wall/roof/stand surface; the photo goes over the per-building
  tint (texel / layer mean, half its hue), roughness and AO from the map, normal map faded out by texel footprint so distant
  mips fall back to the procedural height bump. Windows, timber framing, doors, seats stay procedural. Glazed office walls
  (material 6) stay procedural.
- Fixed on the way: door speckle (`big` decoded from a bare mod of the interpolated vBd.z flipped per pixel; now from bEave),
  door quads 0.1 m off the wall, window frames no longer carry the wall's relief, glass roughness 0.06 -> 0.16.
- tools/buildings.py: clearance per circuit (`bld_clear` in tracks.py; Nordschleife 9 m, others 25 m), and never closer than
  verge + 3 m. Nordschleife now 5653 buildings (58 dropped); Spa 1263, Monza 5734 unchanged.
- Blue-white grass patches: the gravel_road arm map shipped with an empty roughness channel (G ~ 0), so every paved landcover
  cell near the camera was a mirror of the sky. Rebuilt that channel (public/assets/ph/gravel_road/gravel_road_arm_1k.webp;
  original in the session scratchpad). It also feeds the track's gravel traps (track/photo.ts). All three circuits had it.
  Also: residential/farmyard landuse (and grass-surfaced car parks) are now 'yards' (landcover B = 0.75, grass) instead of
  hard paving; paving is asphalt or gravel per area instead of 5 m blotches. landcover.png regenerated for all three; trees,
  terrain, roads, buildings byte-identical.
- Frame time (batched 30 frames, median of 7, ms; baseline = previous build): Spa pit 2.68 -> 2.65, Eau Rouge 3.15 -> 3.11-3.14,
  village 2.38 -> 2.32, house close-up 2.69-2.75 -> 2.69-2.72, roof view 2.50 -> 2.54-2.58; Monza main 3.53-3.57 -> 3.57-3.63,
  apartments 2.00-2.04 -> 1.95-2.00; Nordschleife Breidscheid 3.10 -> 3.26-3.29 (now with the village back at 9 m).
- Shots: work/scenery/*-tex.jpg (pit straight, Eau Rouge, La Source, houses, Monza main / apartments / night, Breidscheid,
  close-ups: closeup-spa-stone-wall-tex, closeup-spa-halftimber-roof-tex, closeup-monza-brick-wall-tex).
- Left: one speckled window cell on a Monza apartment wall (wall type, not a door; cause not found), Quality Low path
  (256 px layers) built and typechecked but not viewed in the browser.

## Particle cost fix (2026-12-19)
- The user reported heavy lag. Measured at Spa in a storm at speed: about 119 ms/frame with particles vs 17 ms without. The cause was overdraw: wet spray filled the 3072-slot pool, with metre-sized blended quads near the camera.
- `src/gfx/TyreFx.ts`:
  - Pool cut to 640 (High) and 256 (Low).
  - Emission rates cut: spray 260→26 /s per wheel, smoke 80→24, clippings 40→24, dust 14→7. Spray and smoke sprites are a bit larger and more opaque to compensate.
  - Sprites with alpha below 0.004 are collapsed in the vertex shader instead of rasterised.
  - The puff noise is one octave instead of two.
- After the fix (measured, same scene at 83–186 km/h): particles on 5.2–5.8 ms, off 4.8–5.0 ms.
- Stale game tabs from agents (5190–5194) were also closed in the browser pane. Each ran the full game.

## Seven GT3 car models in the game (2026-12-19, uncommitted)
- Models: public/models/<id>.glb (meshopt + KHR_mesh_quantization), cars.json has wheels, eyes, licences. Configs in src/car/models.ts (gt3() builder: hull from outline, liveryFit, tailLens, headZ, ownCabin). Specs in src/car/cars.ts via spec(): wheelPos/wheelRadius from the model, final drive scaled by 0.36/r.
- Model.ts: meshopt decoder; quantized attributes widened to Float32 before baking (they clamped to ±1 before: see-through black body); mesh-name lamps (headlight split at headZ, the strip behind it hidden; taillight = brake lamp; ferrari tail lens from glass); brake_disc/caliper ride the wheel pivots. ownCabin: splitCabin() hides the model's dash/tunnel/seats (non-paint faces in the cabin below the waist) and darkens paint skins facing the driver, cockpit view only; the procedural cockpit shows only in cockpit view (index.ts setInterior). Eye = 0.12 m under / 0.36 m behind the windscreen's top edge (ferrari by its roof edge); cage header raised 0.042 m for ownCabin.
- Liveries: kestrel, granite, taurox, vortex, sidewinder, nordwerk, fiamma (livery.ts team()); in-game names are fictional, real titles only in README "Car models".
- Bot laps (sim-test.mjs, CAR= TRACK=), all within ±2 % of redline, no spins, impacts ≤ redline; tuned arb/bias/lsd/aero only. Table in the agent report.
- Car swap without reload: PlayerCar.swap(car) (new CarModel from a per-url file cache, Cockpit, Vehicle, CameraRig, lights, shadow; compiled against post.sceneTarget under a scene with the game's fog/env, textures uploaded, then old resources freed by disposeUnused). main.ts swapCar() rebuilds LapTimer/Ghost/Session for the new recordKey, sets audio.spec, re-applies setup/weather, saves the pick, drops ?car=. Measured 110-380 ms per swap once fetched, 0 new programs and ~5 ms first frame after.
- Picker: real renders public/assets/ui/cars/<id>.webp on the Play cards and the Garage car box, with ‹ › arrows; busy pulse while loading.
- Tools: tools/cars/probe.mjs (geometry landmarks), tools/cars/shot-saver.mjs + work/cars/capture.js (__shots.all(id) shots/thumb, __shots.perf()). Shots in work/cars/ingame/.
- Left: emblems, engine sound per car (all flat-six), front tyres float ~1.5 cm, corvette/bmw/mclaren have no discs, corvette/ferrari no calipers, no glass banner on the new cars.

## Strada deep dive (2026-12-19)
- work/strada-deep-dive.md: findings (custom shared shading model, aerial(), car-anchored amortised shadows, reused scissored mirror, live 256 cube probe, 5-pass optics chain with volumetric air buffer + TAAU + per-object motion blur + split-tone develop), gap table, prioritised top 10. Not implemented yet.


## Cockpit arms and walking (2026-12-19, uncommitted)
- src/car/Cockpit.ts, cockpit/arms.ts and CameraRig.ts: 1,040 triangles for both arms, no shadows. Gloves stay on the tilted wheel through full lock. Two-bone IK and a slightly lower viewing angle show the wrists.
- src/game/OnFoot.ts, src/main.ts, src/car/Input.ts: F below 5 km/h, F within 3 m to return. Click for mouse look, Esc to release, WASD/Shift to walk/jog, C for the animated driver. Physics runs on full brake with auto-reverse disarmed. Lap invalidated and session clock suspended. No Vehicle/Tyre changes.
- src/world/track/index.ts exposes groundHeight, src/world/TrackData.ts reuses sample storage. src/ui/front.ts, index.ts and styles.css add control hints.
- Passed npx tsc --noEmit, npx vite build, git diff --check (src), work/driver-test.mjs (Rolldown/Node, no storage writes). All 8 cockpit rigs cloned and swept +/-270 degrees. Max parked movement 0.116 mm in 5 s on the grid. Walk/jog speeds, clearance, eye height, avatar toggle and return range passed.
- Untested in browser: rendering/clipping, pointer lock, complete F/pause/lap flow, parking on steep grades and RTX 3050/M2 frame times. Headless Three.js warns about absent canvas texture maps.
## Race mode, Dec 19
- Integrated interrupted Bot/AI/AiCars/Race into src/main.ts, game/modes.ts and Session.ts, ui/front.ts + index.ts and CSS. Existing models, five opponents, 3 laps P4. Club .65 Sport .82 Pro .98. F disabled during race. Approximate gaps for rivals still running. Uncommitted alongside existing graphics and walking edits.
- npm run build passed. localhost:5189 serves dist. Edge 1280x720 Monza Club isolated profile, 60 frame launch sample 16.6 ms/frame. Verified lights, throttle, standings, restart, forced finish, quit and solo. Final menu contrast and grid HUD tweaks rebuilt. Browser script in Codex project work/test.mjs.
- work/ai/race-sim.mjs via rolldown. At .95 completed Monza/Spa 3 laps, Nordschleife 1 lap, 0 AI resets, one Nord player bot reset. Monza .65 player bot won by estimated 22.9s. No full manual race or wet testing.
- Follow-up complete. src/game/RaceDirector.ts, Race/AI/Session, main, modes, front/index/CSS. Race card opens setup, player tyre wear and 6s auto service both modes. Realistic penalties +3s for 1s off, +5s impact >=5m/s or reset. Race clock runs through penalty. AI not stewarded or pitting. Text radio only.
- Final build and git diff --check passed. Edge work/test2.mjs staged P1 to P2 penalty, 4 laps/7 Sport and 3 laps/6 Pro Arcade radio off. Favicon 404 only. work/ai/director-test.mjs passed all 3 pit boxes, off track, impact attribution, Arcade. 1 lap Monza 7 AI Sport bot completed. No long manual race.
## AI parity, slipstream, graphics and radio
- Redline src/game/Racecraft.ts assisted AI lane path + 6s service in separate stalls. RaceDirector per car, Realistic 3+ laps one stop required (+20s if skipped incl player). Wall-only impact vs floor hits, fault on car contact, cooldown, grip-aware Bot, Nord compression margins. Vehicle.tow scales drag up to 24%, no stacking. Race.ts timing tower + penalties. UI, main, Session, Radio.ts, 19 offline Microsoft Mark radio clips (work/ai/radio.ps1).
- Taa.ts speed/shutter blur excludes player body, off low. track/materials.ts wet coverage, asphalt/verge/rail, env/Forest.ts foliage lighting. Shader edits use existing assets.
- Build index-DoOfcl8G.js at localhost:5189. Edge 1280x720 rain/Monza 7 Sport final recheck in Codex work/recheck.mjs verified audio playing grid/green/reset, staged two penalties, HUD and motion. ~60 fps sample, favicon 404. director-test.mjs via rolldown passed all tracks + draft. Earlier 3-lap real.mjs all 7 stopped all circuits. Final 3 lap Monza 7 stops, 1 AI reset. Nord retuned 1 lap 1 AI reset. Player bot deliberately skips pit. AI can still contact or lose track. No full wet manual race. Uncommitted.

## Visual upgrades from work/strada-deep-dive.md (gfx agent, uncommitted)
- Method: own build `npx vite build --outDir dist-gfx` (launch "redline-gfx", :5196) vs session-start baseline `dist-gfx-base` (launch "redline-gfx-base", :5197); work/gfx/rig.js + saver.mjs: fixed chase/road views, 30 frames per batch + one readback, 7 batches, median. Screenshots in work/gfx/. Numbers are 1339x949 DPR1 on the RTX 3050 laptop; another game tab was rendering at the same time for the second half, so only same-session A/B pairs are comparable.
- 1 Golden hour + split tone: settings.ts timeOfDay 18.25, modes.ts golden first (18.25). Lighting.ts LOOK.lowSunKey / groundWarmth (key boost at low sun, warmer ground bounce). Post.ts GRADE: no lift, shadow/highlight tint, luminance soft shoulder before ACES, rays 0.24. Cost ~0 ms.
- 2 Budget: TAA upscale (Post.ts ScenePass renders into its own HalfFloat target at budget().sceneScale: low 0.7, medium/high 0.75; Taa.ts resolves to output res with nearest-sample confidence). Mirror.ts crops the puddle mirror to the road's screen rows. Dressing.ts sloppy-simplified LOD1, empty instanced meshes hidden (Dressing, veg.ts; env/index.ts prewarm shows them for compile). Spa clear 3.9 -> 3.0 ms, rain 4.8 -> 3.7; Nords clear 4.8 -> 3.65, rain 6.4 -> 4.5.
- 3 Probe.ts: 256 cube of road + scenery layers around the car, one face per frame (every 2nd frame on reflections low), mip chain flagged as PMREM so no new programs; paint and glass only (car/materials.ts). +0.35 ms.
- 4 Contact.ts: half-res contact shadows (ray toward the sun) + 8-tap AO from scene depth, multiplied in the TAA gather; on with TAA and quality > low. Pass alone 0.07 ms; frame A/B +0.1 ms. Depth taps snap to texel centres (otherwise lines across the road).
- 5 Road art (track/materials.ts ROAD_REST + ROAD_WET): 115 m resurfaced stretches with their own tone and roughness, 200 m drift; wet film uneven (damp sheen on the crown and rubbered line, thick glossy film in low spots and toward the edges). Rubbered line, grime, cracks, patches and worn paint were already there. Cost not isolated (inside the final A/B).
- Final A/B (base vs gfx, alternated, same session): Spa clear 5.66 -> 4.78 ms, rain 7.05 -> 5.78; Nords clear 8.35 -> 7.09, rain 10.4 -> 8.97. Draw calls up (Spa 337 -> ~405: probe faces, AI cars built since baseline).
- Not done: 6 (cascaded shadows with cross-fade), motion blur, shadow-map god rays, horizon panoramas.

## Spa to real life (2026-12-19, in progress, uncommitted)
- Diagnosis: OSM centreline and DEM elevation were already right (390 m Eau Rouge bottom -> 420 m Raidillon top, 365-470 m range vs real 102 m). What looked wrong was everything beside the road: one random 5-9 m grass verge both sides, armco everywhere, kerbs on both sides of every corner, a flat 12 m width.
- Research: work/spa/research.md (web, sonnet agent) + Google satellite checks: Eau Rouge/Raidillon, Bus Stop and La Source run-off is tarmac painted in long red/yellow/cream stripes, apex areas teal; Les Combes plain dark tarmac + gravel band; spruce forest to the barriers.
- tools/xsec.py (new, enabled by tracks.py 'xsec'): ray-casts each 2 m sample per side to OSM barrier lines, natural=shingle/gravel areas and grass areas -> track.json vergeL/R, paveL/R, grav0L/R..grav1L/R, kerbL/R, wallL/R (+ old verge/kerb kept as max/or). OSM tags Spa's armco as barrier=wall, so wall type comes from 'xsec_override' (concrete: pit straight, Bus Stop exit, La Source right, Raidillon left).
- tracks.py spa: per-section widths (15 m pit straight, 14 La Source, 13.5 Kemmel, 12-13 elsewhere; estimates), spruce 0.25 (Ardennes conifers), xsec overrides.
- tools/buildings.py: building/stand clearance per side behind the barrier (only when the track has per-side data); stands on a bend split into ~45 m track-facing pieces (Raidillon grandstand was dropped before). Nordschleife and Monza outputs byte-identical (checked).
- tools/xsec_plot.py (top-down check, work/spa/xsec-v1.png) and tools/xsec_stats.py (per-section table).
- New data is in work/spa/build/ only; public/data/spa is still the old build until integration (Codex race tests use it).
- Runtime (done): TrackData per-side API (hasXsec, vergeAtK/vergeWidth/hasKerb per side, kerbAtK, paveAtK, gravelAtK, wallAtK, paveWidth, runoffAt). surfaceAt: paved run-off = 'asphalt', gravel/grass stay 'verge'. surfaceHeight: 1.5 % fall over paved run-off then the 4 % verge drop. model.ts ring 3 sits on the pave edge; grassSpans(). runoff.ts (new): striped paved run-off (red/yellow/red/cream where pave >= 4 m, teal on tight insides), gravel, concrete wall material. barriers.ts: concrete wall + 2.5 m debris fence per side. grass/veg only on grass.
- circuits.ts `mown` (Spa only): short sparse lawn blades, no flowers/clumps on the verge (grass.ts, veg.ts). Other tracks unchanged.
- xsec fixes after review: inside-of-bend widths capped at 80 % of the radius (Bus Stop/La Source fold-over), re-smoothed, gravel never inside pave; Eau Rouge end + Raidillon right forced to tarmac (OSM maps grass there).
- Installed: public/data/spa from work/spa/build (old data backed up in work/spa/old-data/). Verified in dist-spatrack on :5198 (not dist/:5189, which Codex was using). Shots: work/spa/shots/ (after-* by the agent, final-* by me).
- Bot laps (sim-test lap, old -> new Spa): redline 2:35.48 -> 2:35.30, impacts 3 -> 0 for every car; times within about ±1 s except mclaren 2:33.22 -> 2:38.58 (bot spin at Fagnes at BOTMU 1.42; at 1.40/1.41 old and new agree within 0.1 s). Nordschleife 7:14.93 and Monza 1:58.13 unchanged.
- Frame time, same session, alternated builds, hidden pane (relative only), 1024x768, 30 frames + 1 readback, median of 7: Eau Rouge 4.14 -> 4.39 ms, Bus Stop 5.08 -> 5.03, Les Combes 5.37 -> 5.30.
- Open: track limits do not trigger on paved run-off (Vehicle.ts onTrack = verge < 2; needs runoffAt !== 'road', game/car code, ask user); gravel has grass grip (true gravel physics needs user approval); trees still read light green (Forest.ts tint, owned by gfx/Codex); pit-exit lane beside Eau Rouge/Raidillon is drawn as striped run-off, not its own lane; some barrier ends step 5-6 m per 2 m sample (angled ends); stand positions only from OSM (official spectator map not read).
Apex Circuit garage follow-up. Redline build index-DdvP62ZI.js on 5189. 16 cars incl Audi, 8 new CC BY bodies, credits in README and menu. Sketchfab daily cap, alternative Objaverse sources. Donor cockpit/physics approximations. src/ui/front.ts, main, fleet.ts, public/models, thumbnails. Shared Forest.ts fix normalized alpha in both atlas colour and normals. PitSigns.ts and HUD map/parking hints. No Spa map edits. UI source recovered after encoding failure from base + previous scripts and verified compiled HUD vs prior. Build and diff check passed. Edge work/box.mjs verified lobby, page 2, R8 race, Spa staged pit off=5 arrow and off=2 service, Kemmel and cockpit (outputs screenshots). Sim R8 vs 7 one lap passed. Recheck pit alignment after Claude integrates new Spa. No commits.
Weather complete. npm build index-BV2AaRNA.js served 5189, diff check clean. Sky.ts lower noise deck and dusk, Weather.ts Rain .9 wet, sun .54, overcast .51, camera relative streaks. src/world/water.ts basin + ripple GLSL shared with Vehicle.ts CPU grip up to 17% extra loss in standing water at high speed, AI.ts extra speed margin. track/materials.ts mirror, Forest.ts rounded normals and bough shadows, deeper roots. Edge work/rain2.mjs tested Rain, Storm, Clear, 106 km/h, no reported shader errors, screenshots outputs. Spa wet-test-run simulated R8 +5 one lap 172.9s, 0 resets, 1 off-track count. Still impostors and single-plane mirror, approximate physics. No Spa data edits. Best rain 19:00 Spa Campus.

## Race features: fans, crash damage, teams (2026-12-19, agents, uncommitted)
- Fans: src/world/env/Crowd.ts (instanced box figures per stand chunk, 4 LODs, vertex-shader sway/wave/cheer near the player), Buildings.ts records stand seat frames, env/index.ts wiring. Spa 14.5k fans, Monza 36.6k, Nord 51.7k. GPU +0.12-0.15 ms; wall +0.24 ms Spa, ~+0.6 ms Monza (noisy). Notes work/race-features/fans.md.
- Crash damage: src/car/Damage.ts (TyreDamage: HIT_MIN 6 m/s, HIT_BLOW 12 m/s, slow leaks, grip 0.3 on the rim, sag 1.5 cm, drag, wobble), small hooks in Vehicle.ts, Model.ts blown-wheel visuals + repaint(), TyreFx rim sparks, sim-test DAMAGE=1 + `crash` mode. Damage off = bit-identical bot laps. Notes work/race-features/damage.md.
- Teams: src/game/Teams.ts (16 fictional teams, 2 per car, per-circuit entry lists, buildField), livery.ts exports team(), front.ts Team + Crash damage rows (apex.team.v1), index.ts team chips/DNF rows/tyre widget, main.ts repaint. PENDING (Codex files): work/race-features/teams-pending.patch (AI.ts, AiCars.ts per-driver bodies, Race.ts field/DNF/retire, RaceDirector repair, Session) - `git apply --check` passed; not applied because Codex was editing AI.ts/Vehicle.ts. Notes work/race-features/teams.md.

## Tracks 1:1 from aerial photos + onboard video (2026-12-19, in progress)
- User: Spa still doesn't look like onboard clips; copy each track ~1:1, then the others, before new maps.
- Data (approved downloads, gitignored under data/raw): Spa Wallonia ORTHO 2023 25 cm (geoservices.wallonie.be, CC BY 4.0, 42 tiles 17.6 MB); Nordschleife RLP DOP20 (geo4.service24.rlp.de rp_dop20, dl-de/by-2.0, 156 tiles 34 MB, in data/raw/ortho); onboard videos: Spa 8_0iCbtBJGw (2023 Porsche Cup), Monza xi3QCfgeMYc (2024) + Uv_BqiotOQo (2022), Nord DpSdlaQnYuY (2021); frames at 1 fps + contact sheets next to them. README credits still to add.
- Tools: tools/ortho.py (tiles in local frame; ArcGIS needs width = px/cos(lat) or it widens the extent), ortho_strip.py (unrolled strip along s, 0.5 m x 0.25 m, previews), ortho_classify.py (HSV classes: asphalt, grass, gravel, green/red/yellow/white paint, dark; per-track 'ortho_tune'; --export -> public/data/<id>/paint.png + paint.json in (s,t) space, 8192-col segments), ortho_fit.py (centreline offset + width from photo edges; build_world 'ortho'), xsec.py ortho_side (pave/gravel/kerbs/painted walls wall=2), ortho_barrier (armco lines where OSM has none, 'ortho_barrier').
- Spa: real width 10.5-14 m (was 12-13.5), centre shift <= 1.4 m; installed (old data in work/spa/old-data2). Rendering agent: paint-map overlay, red/yellow kerbs, painted walls, catch fences (work/spa/paint-render.md when done).
- Nordschleife: built in work/nord/build (width 8.0 -> 8.8 m median, OSM armco 92-95 % + photo), NOT installed yet (waits for the render agent's baseline checks).
- Monza: no open orthophoto (AGEA licence is restricted) -> agent writing work/monza/visual-spec.md from the two onboards + satellite views by eye.
- Pipeline per track: build_world.py <id> -> node tools/racing-line.mjs <track.json> -> ortho_strip.py <id> -> ortho_classify.py <id> --export (OUT=<dir> for scratch builds).
Pit final. Build index-BDvrQIW7.js served 5189, diff check clean. work/verify-pit.mjs staged Spa box at -1.8m. Race Enter wet, one counted stop and 1.105 grip, solo hard .97 and Endurance medium 1 passed. Monza wet 7 AI all stopped 0 resets. Outputs Pit-crew.jpg Team-grid.jpg Team-choice.jpg Tyre-choice.jpg Spray-15.jpg. Historical/modern cars + 11 marks/custom Nissan team badge. No new vehicle downloads, 16 total. Uncommitted, shared with Claude.
Night QA. Redline src/car/index.ts 4800 -> 1850, Model.ts lower emissive, gfx/Atmosphere.ts 8m softened falloff and local HDR shoulder, world/track/lamps.ts mast power 420, 95 follow fade at selection, materials.ts and runoff.ts mast specular. Vite index-DYjENWZU.js. work/lights.mjs staged 6 wet Nordschleife views 22h. work/glare.py central 810x410 luminance>240 at s=2261m 9.34% -> 0.08%. Outputs Flugplatz-before/after.jpg Night-road.jpg. Moving QA pending.
Moving check passed, work/movinglight.mjs 206 frames 2180-2290m central 320x140, peak near-white 0.12%, no errors. Preview verified.
Final hangar + weather index-DXx1slFs.js 5189. src/gfx/Hangar.ts, ui/hangarMenu.ts, front.ts/css, Teams.ts 32 new livery combinations across 16 models, main.ts. Original keyboard ramps and lock restored after user clarification. RacingLine.ts earlier warning accounts for grade/wetness/health; imperfect especially Nord. Setup.ts recommendedTyre soft <16 km medium <30 km else hard, >.65 wet wets. Race weather saved to existing setting on Start; race tyres separate from garage. Edge wide.mjs verified rotate, teams/models, Polar Sport race + GT3; conditions.mjs confirmed dry medium, storm wet, manual soft, Auto rain wet and all six starters wet at Monza. drivetest.mjs passes all tracks, 16 cars. Screenshots in outputs. No additional chassis. Uncommitted.

### Look pass across the three tracks (2026-12-19, later)
- Render agent (done): src/world/track/paintmap.ts + paint.ts (photo paint-map overlay, Spa), TrackData paint/paintAt/wallTypeAtK, runoff.ts painted walls, barriers.ts continuous catch fence, circuits.ts kerb/runoffColours/catchFence/paintedWalls. Notes work/spa/paint-render.md, composites work/spa/compare/.
- Per-circuit look (me): circuits.ts `asphalt: [gain, sat]` -> materials.ts roadLook.uAsphaltGain/uAsphaltSat (neutral grey, brighter); `grassTint` -> roadLook.uGrassTint on the verge + tufts; `ground` overrides PALETTE grass at module init (one circuit per page); runoff.ts wallA/wallB (Monza green walls); fence wire darker (0x8d9296, metalness 0.35); spectator fences skipped where a continuous catchFence exists.
  Spa asphalt [1.8, 0.35], grassTint [0.55, 1.1, 0.8]; Nord [1.6, 0.4], [0.8, 1.02, 0.9]; Monza [1.25, 0.4], [0.9, 1.02, 0.9], mown, red/white kerbs, green walls, catchFence 3.5.
- Nordschleife installed from work/nord/build (old data work/nord/old-data): xsec + paint map, ortho_barrier, red/white kerbs by curvature (photo kerbs only Spa: 'ortho_kerbs'). Bot laps ferrari 7:05.97 (was 7:09.48), bmw 7:12.13 (was 7:16.92). Frame time (1024x768, 30+readback, alternated x3): +0.3 ms at 2 of 3 spots (2.5 -> 2.8 ms), 0 at the third.
- Monza installed from work/monza/build (old data work/monza/old-data): 'xsec': True + 44 xsec_override spans from work/monza/visual-spec.md. Bot laps unchanged (1:56.18 / 1:57.58). Frame time unchanged within noise.
- Final shots on the :5189 production build: work/tracks-look/.
- Teams/damage: Codex integrated teams + damage itself (GT_ENTRIES, damageOn, RaceDirector boxes on blownCount); teams-pending.patch is stale. AI DNF still unset -> work/race-features/codex-dnf.md.
- Next: Spa forest (dense spruce, earth banks), Monza tricolour kerb third colour (green), Monza run-off paint (no paint map), kerb stripe length at Spa.
- Spa forest (2026-12-19): photo canopy vs game forest mask agree on 85 % of the ground past 15 m, so placement stayed; the look changed. core/palette.ts FOREST tints (fir / broadleaf, linear) set per circuit (circuits.ts `forest`, applied at module init), Forest.ts uFirTint / uBroadTint on the impostor tint; Spa fir [0.7, 0.66, 0.74] (video spruce ~85,90,78 sRGB), broad [0.82, 0.72, 0.62], far canopy 0x2a3329. Render-only: no data or physics change. Shots work/tracks-look/forest-final-*.jpg. Not done: earth banks, bare spring broadleaf.

### Real replica liveries for the last six GT entries (2026-12-20, branch fix/replica-liveries)
- Garage showed real team names (Garage 59, GetSpeed, AF Corse, Corvette Racing, KCMG, Black Falcon) on the generic Apex sweep. Added racePaint entries + layouts 9-14 (Teams.ts racePaint, livery.ts lvField shader branches + decal branch `layout>=9`), from photo references: G59 720S Monza 2023 (blue splash / navy / orange flame, ROFGO), GetSpeed #8 N24 2024 (AMG green, dark rear, yellow plate), AF Corse #51 Spa 2023 (red, yellow pinstripes, Shell), Corvette Racing (yellow, black lower and tail), KCMG #18 Macau 2018 (white, wavy blue lower, red haunch, EVISU), Black Falcon #9 N24 2013 (white, red swoosh, porta).
- Shader colour constants are linear: reds/oranges need e.g. vec3(.72,.012,.02) / vec3(1.,.13,.005), or they render pink/pale.
- Checked in the hangar on 5189: work/liveries/garage-replicas.jpg. Corvette yellow still reads a bit pale under the hangar lights.
- Still custom only: McLaren 650S, Porsche 911 GT3 (fleet cars without a GT entry); the Redline car is fictional.

## Painted replica liveries (2026-12-19, branch fix/replica-liveries)
- Why: the shader stripes + canvas decals looked nothing like the real cars (user compared GetSpeed #3 photo vs game).
- New mode: `Livery.image` = a 4096 picture of the car in 5 flat views (right/left/top/front/rear, same atlas rows as the decal atlas). `lvImage` in livery.ts blends the views by normal (weight n^6); replaces field+decals once loaded (`lvUseAtlas`=2). `liveryImage()` caches one texture per file; the player's car (main.ts showLivery) loads 4096, AI cars `-2k`. Teams.ts racePaint `image:true` sets `l.image='liveries/<key>'`.
- Tool: tools/livery (Vite on :5211, launch config `redline-livery`). `shot.mjs` drives headless Edge: `mode=template&car=X` writes work/liveries/templates/X/{template,lines,mask}.png + info.json; `mode=preview&livery=<key>` renders the team car in the game paint shader (8 views or `cam=`). `build.mjs <key>`: livery.svg/png -> public/liveries/<key>.webp + -2k.webp, with bleed.py filling outside the silhouette. Brief for painters: work/liveries/README.md.
- 14 replicas painted by 8 parallel agents, each owning work/liveries/<key>/ + public/liveries/<key>*.
- GPU memory: 4096 RGBA+mips ~89 MB (player only), 2k ~22 MB per AI livery. KTX2/Basis would cut this ~4x (follow-up).
- All 14 replicas done and checked in the 5189 hangar (2026-12-20). Numbers/events/banners in Teams.ts follow the agents' references: AMG #3 N24 2023 (GetSpeed art car, user's photo), McLaren #159 Nürburgring 2024 (only photos found; game had #59), Ferrari #51 GTWC 2025, Corvette #3 IMSA 2025, Porsche #911 N24 2026 30-yr Grello special, SLS #9 N24 2013, GT-R #18 Macau 2018 (real car is blue/red, not white), GR #32 Motegi 2026.
- Redline GT3 renamed "Ferrari 458 Italia GT3" (it is the 458 body); id stays 'redline'. Hangar shows it under Ferrari.
- Hangar make list has monochrome logos (Simple Icons, public/assets/brands, CSS mask in the row colour; Corvette = Chevrolet bowtie). URL must be absolute: url() inside a custom property resolves against front.css's folder.
- R8 LMS GT3 Evo (id r8evo) being added by an agent (Objaverse model, tools/cars pipeline, Audi Sport launch livery).

### Sunset hangar (2026-12-20, branch fix/replica-liveries, uncommitted)
- src/gfx/Hangar.ts orchestrates src/gfx/hangar/{room,sun,frame}.ts: open roller door, low shadowed sun (az .5, el .14), poles outside striping floor + haze, ray-marched haze shafts, dust, blurred planar concrete reflection, room-baked PMREM env, own pass (4x MSAA HDR, mip glow, ACES 1.04). Lights created once in the constructor.
- Shots: work/hangar-sunset/iter-*.png (after), before-*.png. Capture/bench tool: work/hangar-sunset/shoot.mjs (headless Edge, own profile).
- Bench RTX 3050, 976x584: before ~1.0-1.5 ms, after ~3-8 ms (haze ~4 ms; sun shadow + mirror pass the rest). User OK'd stopping. Follow-up if M2 stutters: quarter-res haze, cheaper mirror pass.
- R8 LMS GT3 Evo wired: Teams.ts racePaint `r8evo` (Launch 2019, image livery) + GT entry "Audi Sport" #28 (no team badge, shows AUD). Agent notes: top speed 236-239 vs 265 for `audi` (fleet final-drive scaling from hub height, untouched); fender stripes thin because the model's bonnet/fender is a cutaway.
- Map switching (2026-12-20): a switch is a page reload; measured ~8.5 s cold / ~5.5 s warm locally, almost all world building (env ~2 s, track ~2 s, car/compile ~1.8 s), downloads small. Only data/<id>/ differs per circuit (3-12 MB). `prefetchOtherCircuits()` (world/circuits.ts, called after ui.hideLoading in main.ts) fetches the other circuits' 10 data files one at a time in idle callbacks at low priority, so on GitHub Pages (max-age=600 + ETag) a switch downloads nothing. Building all worlds up front rejected: ~3x GPU memory and start time. Next lever if wanted: cut build time itself (or switch without reload).
- Build-time investigation (2026-12-21), nothing kept: CPU profile (CDP on headless Edge, cold shader cache) showed ~7.8 s of a Nordschleife load is synchronous program linking on the first frame (env probe cube ~3 s + scene pass ~4.9 s); world JS build is only ~2.5 s. Tried (a) renderer.compileAsync(scene) into post.sceneTarget before the first frame and (b) time-sliced yieldFrame. Timed by the overlay's `out` class (an earlier text check fired too early and gave false 4 s results), neither was reliably faster; whole-scene compileAsync compiles 181 programs vs. the first frame's subset and was slower on the Nordschleife. Someone's uncommitted main.ts edit had already dropped a whole-scene compileAsync for the same reason. Headless timings swing 10-35 s while other tabs render, so measure with the GPU idle. Real lever left: switch circuits without a page reload (keep renderer, programs, car, PostFX; rebuild only env+track) — bigger refactor (PALETTE/FOREST are set at import from the selected circuit).
- In-place circuit switch (2026-12-21, uncommitted): picking a circuit no longer reloads. main.ts `switchCircuit` removes the old world (env, track, pit lane/signs, clubhouse; `buildWorld` records the scene roots it adds), frees its GPU resources with world/dispose.ts (geometry/textures now; materials after the new world's first frame so shared programs survive; textures found via renderer.properties uniforms too, onBeforeCompile ones), env.dispose() (Lighting IBL/pmrem/sky, puddle mirror, thunder AudioContext), Club.dispose() (AbortController for its window listeners; recreated on next visit). Kept and retargeted (they own window/document listeners): car camera rig (`rig.track`), PitStop (`lane`), OnFoot (`setWorld`); PlayerCar.retrack() makes a new Vehicle on ctx.track. PALETTE/FOREST reset per circuit via useCircuitPalette. UI.setVenue / FrontEnd.setCircuit update labels.
  Verified on 5189 (hidden pane): no reload, GPU counts return to the same values per circuit over 6 switches (no leak), scene census matches a fresh load (only camera-streamed grass/LOD differ), race starts on switched Spa with AI + Spa HUD/minimap, club rebuilds at Monza, frame time 10.4-13.7 ms switched vs 12.1-13.6 fresh. Switch vs reload: Spa 4.3-4.6 s vs 6.0 s, Nordschleife 5.4-6.1 s vs 7.4 s. Remaining cost is the world build (env ~2.1 s, track ~1.5 s); caching circuit-independent assets (impostors, HDRI, photos) across switches would save at most a few hundred ms.
### Career graphics and racecraft (2026-12-21, local only)
- See work/visual-notes.md, work/model-notes.md, work/driving-notes.md, work/paddock-notes.md and CAREER.md. Changes in src/career, public/career, tools/career_cars.py, tools/career-test.ts and tools/career-atlas.mjs. No GT3 edits this pass.
- Rebuilt career lighting, sky, track materials, kerbs, pine and broadleaf atlas, shaded grandstand crowd, start lights, pit wall, grass. Light mode uses 1K road textures. Rebuilt four Formula GLBs (six primitives each). Reworked kart and AI decisions, checkpoint yellow flags, class bonuses and UI.
- npm run build passed. Script work/look.py used isolated Edge at localhost:5189/?career=1&light=1, screenshots work/beforetrack.jpg, afterhq.jpg, aftertrack.jpg, afterseat.jpg, afterpause.jpg. Reached 77 km/h, switched to driver view, paused, checkpoint 4.75s. Two unattributed HTTP 404 messages also present before changes. After inspection constrained gantry lettering to 700px, darkened grass tips. Severe Windows paging, avoid concurrent browser or Blender tests, no representative frame timings. Follow up wet and Formula visuals, GT3 regression and memory profiling.

Final 2026-12-21: host session reset. Restarted 5189 (HTTP 200), reran test-career.mjs to work/verified-championship.txt: 48 rounds, 8.5459h, title true, tactical/recovery checks passed. Edge work/checktiers.py all five classes loaded, accelerated past 35, paused, returned to paddock in isolated test saves. Both 404s were favicon.ico, added public/apex.svg and icon link. Lowered relief on flatter tracks, overcast wet sky. npm run build passed work/latest-build.txt. Final wet Melbourne F1 work/checkrain.py passed without 404s, work/rain4race.jpg. GT3 and online services untested. No publish.
### Career realism follow-up (local, 2026-12-21)
- Three.js in src/career/{world,grid,carFinish,lighting,horizon,spray,venues,facades,paddock}.ts and opt-in src/world/env/Crowd.ts. See work/{car-finish,fans,venues}.md. Regenerate alternate kart indices with node tools/kart-lod.mjs after changing class0. Updated licensed class4 via Blender 5.2 tools/career_cars.py -- --f1-only. Credits in public/career/SOURCES.txt.
- npm run build passed, work/real-build.txt. 27 start areas checked with work/check-venues.mjs (architecture box bounds, not route fidelity). Procedural skyline/dunes, architecture, time of day, crew and car detail, low cam, wet spray. Track geometry remains flat and stylized.
- Edge isolated sessions work/bench-real.py, bench-quality.py from grid to 42 km/h. work/ref-perf.txt and race-perf.txt, 1100x618 light mode at 1280x720. Median calls kart 403->261, Melbourne 115->78, wet Spa 116->78. Kart tris 791k->349k, F1 Melbourne 303k->335k. 17ms rounded median frame intervals, including 1280x720 normal kart and Spa (work/quality-perf.txt). Short tests only. Shots work/qualityseat.jpg, quality4-10-1.jpg, race4-15-0.jpg. No GT3 regression or public push. Further work on elevation, non-pit scenery and long-race GPU timing.

## Career rebuild (2026-12-21 to 22, uncommitted)
- Reviewed Codex's career mode and rebuilt it: rules/calendar/AI/physics (state, sim, road, pilot), kart and F1 models, menus (hub/, written by Codex to a brief), new track scene on the main renderer (scene/, world.ts), new driving screen (drive.ts, race/).
- Shared main-game files touched: gfx/Taa.ts (tracks up to 8 other cars, stops ghosting; off when `others` is empty), gfx/Post.ts (`composer` readable).
- AI rescaled: Rookie 25 beatable by a slow keyboard driver, 100 is about the car's limit.
- Verified: `npm run test:career` 12/12, build, full karting and F1 weekends through the real menus, 60 fps (vsync) at 1600x900 on the RTX 3050 with full grids.
- Not verified: physical gamepad, sound by ear, a human-driven race.
- Codex's replaced files are in work/career/codex-originals. Dev helpers: work/career/try.js, shoot.cjs, flow.cjs.

### Career handling fix (2026-12-22)
- User found the controls "weird and drifty". `Heat.player()` in `src/career/sim.ts` no longer uses the slip-based bicycle model: steering asks for a share of the grip, yaw follows it, tyres run at about 2 degrees.
- The Steering assist (`guard()`) eases the car back only when it is about to leave the road. Off = no help, and you can push wide.
- Chase camera follows the car faster (`world.ts`, 18 instead of 9).
- Checks: `tools/check-feel.ts` (key response), `tools/check-keys.ts <tier>` (delayed on/off keyboard driver), `work/career/lap.cjs` (same driver in the live game). Lap pace against the AI is within about 1% of before.
- Not verified: feel with a real person or gamepad.

## Career bug-fix pass (2026-12-22), after three independent reviews
- Fixed: Monaco and Baku streets that overlapped a lower street (`road.ts` `part()`), retaining walls and foundations (`ground.ts`, `trackside.ts`), traction control off no longer a free speed-up, battery use in the wet, virtual safety car limit (0.63 of ideal), lost radio messages, rushed parts can fail, damaged saves open the last good copy, official corner counts, wing name direction, kart front number, shadow smear at speed (`Taa.ts` `ground`, 0 for GT3), glare cap, pit messages, gamepad pause menu, weekend arrows, career continues after the F1 title.
- Checked: tsc, build, test:career, check-tracks, check-levels, check-feel, screenshots (`work/career/bugs.cjs <out> mc|night|menu`). GT3 menu loads; a GT3 lap was not driven after this pass.
- Next: contract objectives with consequences, practice reward balance, driver transfers, podium, pit crews, team liveries, changing weather, full safety car, sound, cockpit view.

## Career depth and menu restyle (2026-12-22, uncommitted)
- New rules in `src/career/season.ts`: contracts with objectives and mid-season review, team interest, secret meetings, negotiation, specialists, factory levels, 20 accolades, driver moves, regulation reset. Save version 3 (older saves upgrade).
- Menus rebuilt in the F1 25/26 look: `career.css`, all of `hub/`, Saira typeface, `hub/figure.ts` + `public/career/driver.glb` (tools/career_driver.py), 3D podium, one-at-a-time messages after a race.
- Checked: tsc, build, test:career, check-levels tiers 0 to 4, `work/career/screens.cjs` at 1600x900, 1000x640 and 390x844, `rules.cjs` (every new action), `flow.cjs` for F1 and karts, 60 fps in menus.
- Not verified: physical gamepad, a human-played season. In simulation a driver who finishes last all season ends near 0% trust and gets one to three offers from teams.
- Next: pit crews, team liveries per car, changing weather, full safety car, sound, cockpit view.

## 2026-12-22, parallel round: karts, people, menus, HUD, online (IN PROGRESS)
- Merged Codex's V4 karts by hand (kartKit.ts, kartDash.ts, karts/*.glb, real-name kart teams via `kartTeams`, `teamName(tier, i)`, `teamPaint(tier, i)`).
  Its installer was not run: it would have overwritten state.ts, career.css, index.ts and the hub. Copy from before: work/career/before-karts/.
- Save is now v4: `c.look` (driver looks). `c.guests` is for online races only and never saved.
- Shared rules and file ownership: work/career/BRIEF.md. Agents: karts, people, ui, hud, online, record (Codex). Heavy runs queue through work/career/turn.mjs.
- After they finish: wire requests from their reports, then read-only bug testers, then test:career, build, screens, flow, two-browser online test, docs, graphify update.
- record.ts written in Claude (Codex hit its usage limit). Recognition perks are real rules: share(c), slots(c) in state.ts. test:career now has 13 parts.
- Karts agent done and checked by eye (work/career/out/karts-new.jpg). Codex's exact originals: work/career/before-karts/codex-v4-karts/. Left: driver sits a bit upright, dial cluster covers the wheel display in the kart helmet view.
- UI agent and HUD agent done, checked by eye (work/career/out/menus-new.jpg, race-vs-f1.jpg). Contract target is now 1 to 5 above the rating at season start (record.ts).
- Still running: people (faces look wrong, suit text mirrored, editor page), online. Afterwards: bug testers, drive.ts font preload -> Saira 800, delete unused public/career/streaks.webp, SOURCES.txt, graphify update.
- Online agent done, server reviewed (tools/career-room.mjs). Needs dev server restart for /career-room. npm run club now builds first. Follow-up running: online prediction; bug testers for menus and racing (read-only, reports only).
- People agent + online agent finished (faces checked by eye: ok, stylised). Menu bug hunt: 17 bugs, all fixed (rival fallback, double clicks, save checks and spare copy, season end research/build, licence, sprint points in reports, own() after karting, arrow keys, small windows). New test tools/check-seasons.ts. Code before these fixes: work/career/before-bugfix/. Retain seat rating now matters: below it your own team makes no offer.
- Waiting: race bug hunt (a9fcc2ff41e438c13). Then final checks, restart dev server for /career-room, CAREER.md, SOURCES, graphify update.
## Real teams round (2026-12-22 evening)
- User wants REAL F1/F2/F3/F4 teams, drivers, staff, liveries, sponsors, circuits, sounds, downloaded models. Repo is PUBLIC: nothing with real logos gets pushed without asking. Brief: work/career/REAL.md. Backup: work/career/before-real/.
- Wave 1 running: data f1/f2 (codex a07849ef), data f3/f4/karts (codex a5b64be6), logos (a2d29580), models (a2ad44f0), layouts + real kart circuits (aad0fee2), landmarks (aa7cbc1e), sound (a74928b0). Race bug tester a9fcc2ff asked to wrap up.
- Next, me: state.ts: teamOf/teamName/teamPaint per tier from data, old 36 fictional drivers stay first in `drivers` (old reports), real ones appended, seats per tier, save v5, grids F3 20 / F2 22, own() per tier, numberOf/driverLook/staff, career-room classes. 
- Wave 2 after that: F1 car+liveries, F2/F3/F4 liveries, kart, suits+helmets, trackside boards/pits/ground.
- 14 race bugs from the tester fixed (sim.ts, hud.ts, drive.ts, settle.ts). Real teams integrated in state.ts (save v5, teamOf, lineup, teamTint for dark menus), backup work/career/before-real2.
- Wave 2 running: suits (a4e531ed), trackside (a7d779b5). Still to launch: F1 liveries, F2/F3/F4 liveries, after models + logos.
- F4 calendar in state.ts still old: switch to it-1972 it-1951 it-1922 it-1953 it-1914 once the layouts agent has added Misano and Vallelunga.
- Owner supplied downloads/models/f4-tatuus-t014-user (CC BY 4.0, RoyalBlond): models agent makes it the F4 car.
- New GLBs for F1 to F4 installed (class1..4, old ones in before-real2). Livery agents running: f1cars (ad652cb2, owns carFinish.ts + livery/core,f1) and junior (a7375206, F2 body + livery/junior). Lamp z in cars.ts set for k1/k2.
- Owner's own F3 model (Astra, Codex/2026-12-22/new-chat-2/outputs/Formula-White.glb) copied to downloads/models/formula-white-user; junior agent makes it class2. SOURCES.txt F3 entry must then change (T-318 no longer used).
- Layouts agent done: 33 real circuits, F4 calendar switched, check-room lengths from classes. Baku jam (1 in 6 F2 races), F1 laps 6-8% slow at Melbourne Jeddah Spielberg Zandvoort Madrid Lusail: open. downloads/ git-ignored.
- Owner's F2 (f2-blue-user, Astra) goes to class3 via junior agent; owner's F1 CAD (f1-2026-user, Abu Saif CC BY 4.0) goes to class4 via models agent a2ad44f0; f1cars agent waits for its UVs. SOURCES.txt: add Abu Saif, F2/F3 owner models, drop T-318 when done.
## 2026-12-23: all real-team agents finished
- The app restart lost their final messages; reports recovered to work/career/reports/*.md (logos, models, landmarks, sound, trackside, f1cars, junior). Nothing needed resuming.
- Wired by hand (backup work/career/before-wire): cockpit.ts (F1 seat view and halo on the new body, F4 single halo and mirrors, real halo sponsors), cars.ts (lamps, F2 wheel size, 2048 paint for the player, class4-lod beyond 45 m), menu sounds in index.ts, audio.camera in drive.ts, SOURCES.txt.
- helmet.ts had two Latin-1 bytes (Hülkenberg, Pérez) that broke `vite build`; tsc does not notice that, so always run the full build.
- Build, tsc, test:career 14/14, check-room pass. Dev server restarted, /career-room answers.
- Open: Baku F2 jams (1 in 6), AI 6-8% slow on six F1 tracks, no banking, sound unheard by a person, frame time on a quiet machine, F2/F3 engine cover lettering seams, ragged F1 floor edge, conifers in Singapore/Baku, green undersides of bridges (Suzuka), Misano/Austin painted run-off, F1 helmets not shown in menus.

## 2026-12-23: lobby out, new hangar, real 458
- Walk-in clubhouse removed (src/club, assets, its GT3 online rooms and chat). Home > Play opens the mode menu. `npm run host` serves a build with the career rooms.
- Hangar rebuilt to the user's mock-up: `src/ui/hangarMenu.ts`, `.hangar` in `src/ui/front.css`, `src/gfx/hangar/{room,sun}.ts`.
- 458: `src/car/gt3Kit.ts` + Scuderia Corsa #63 livery (`work/liveries/redline/notes.md`), now its default entry.
- GitHub main (ceb6f52) was an older snapshot of this branch: merged with our tree kept.
- Garage pictures: `node work/career/turn.mjs a node work/hangar-sunset/gar.cjs <out> 1672 941 redline teams menu drive chase`.
