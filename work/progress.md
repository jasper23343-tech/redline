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

## Temporal AA (2026-12-17, branch perf/taa, uncommitted)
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
