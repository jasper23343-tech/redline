# Fans in the grandstands (crowd agent)

Files: src/world/env/Crowd.ts (new), src/world/env/Buildings.ts (+12 lines: exports `StandRec`, `Buildings.stands`, records each stand's seat frame in addGrandstand), src/world/env/index.ts (build after Buildings, update, prewarm, setDetail, stats.crowd). main.ts untouched: the cheer uses the `focus` that env.update already gets (the player car).

Design
- Every seat row of every stand (Buildings records a0/a1/d1/yFront/rise/rd/rows) is walked at a 0.55 m pitch. Occupancy 66-86 % per stand, clustered (value noise), aisles every 13 m, seats under hill-side terrain skipped (hf.heightAt), front rows partly standing, ~3 % wavers, ~1 % flag holders.
- Fans are boxes (legs, torso, head, arms+hands). 4 shared base geometries: L0 64 tris (<24 m), L1 24 (<70 m), L2 12 (<150 m), L3 4 tris (<480 m, then hidden); distances x quality (low .6, medium .8, high 1).
- One InstancedBufferGeometry mesh per LOD per 56 m chunk of stand (chunks share the instance attribute buffers; only one LOD visible per chunk per frame, box-distance based). Bounding spheres per chunk, frustum culled. All flags of the circuit are one mesh (always drawn, 82 tris per flag).
- Instance data: pos(3 f32), data(4 f32: yaw, phase, random, trait), 2 x rgba8 (shirt+trouser id, hair/hat+skin id) = 36 B per fan. Colours/skin/trousers are looked up in the vertex shader.
- Animation in the vertex shader from uTime and uCar (car xyz + strength): idle sway, wavers, flags rippling, and cheering: fans within ~14-100 m of the car rise and raise arms (strength follows the car's speed, 12 % at rest so a few wave on the grid). Individual thresholds are random so it ripples.
- Material: MeshLambertMaterial + onBeforeCompile (one program, key 'redline-crowd-2'; far LODs have receiveShadow off = second variant). No new lights, no alpha-tested cards, nothing shadow-casting. Prewarm: Crowd.showAll(true) around the compileAsync in env's prewarmRig. Not tagged for the puddle mirror.
- No logos/text; flags are 2-3 solid colour bands.

Counts (Spa / Monza / Nordschleife)
- fans 14.5k / 36.6k / 51.7k, flags 219 / 555 / 760, chunks 15 / 49 / 43, build 52 / ~60 / 86 ms.
- worst-case triangles if every chunk were at one LOD: see env.stats.crowd.ifAll; real views below.

Measured (1024x768, RTX 3050 laptop, other GPU work running so wall times are noisy; GPU timer query is the stable one)
- Views: Spa = Raidillon stand from the track (s 640 -> 700, lat -45); Monza = main stand (s 5490 -> 5560, lat -40).
- Spa: base 281 calls / 1.155 M tris; crowd 295 calls / 1.249 M tris (+14 calls, +94 k tris, ~0.2 M of them flags + L3).
- Monza: base ~405-410 calls / ~2.0 M tris; crowd ~423 / ~2.17 M (+15-18 calls, +100-190 k tris).
- Frame time, alternating base tab (5206) and crowd tab (5203), 30 renders + 1 readback, median of 7, 3 pairs each: Spa 5.01 -> 5.25 ms (+0.24); Monza 5.63 -> 6.25 ms (+0.6, noisier: later pairs 9.0/8.1/6.0/9.4 under load, unusable).
- GPU timer (EXT_disjoint_timer_query_webgl2, 25 frames median): Spa 2.25 -> 2.37 ms (+0.12); Monza 2.50 -> 2.65 (+0.15); crowd on/off in one tab, 14 pairs: Monza +0.16 ms median. So GPU cost is ~0.15 ms; the rest of the wall-clock delta is CPU draw submission (~15 extra draws). Merging flags into one draw and 56 m chunks were done for that; if more is needed, make chunks larger or merge L3 per stand.

Screenshots (work/race-features/shots): spa-raidillon-stand, spa-raidillon-far, spa-pit-straight, spa-closeup(2), spa-rain, spa-night, monza-main-stand, monza-cheer (car passing at 45 m/s: standing fans, arms up), monza-rain, monza-night.

Rig: work/race-features/rig.js + saver.mjs (copies of work/gfx with port 5207, shots dir work/race-features/shots).

Not done / notes
- Fans do not look at the car (all face the track); no crowd sound; no reaction to AI cars (only the player).
- Stands without enough rows get few seats; stands buried in a hill lose their lowest rows' fans (22 % at Spa).
- Fan colours are random (no team identity).
