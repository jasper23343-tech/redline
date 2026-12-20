# Shared rules for the fans / crash damage / teams agents (2026-12-19)

Project: C:\Users\soups\Documents\redline ("Apex Circuit", browser GT3 sim). Three.js r187, TypeScript, Vite. Branch perf/taa, lots of uncommitted work: never revert, stash, checkout or reformat files you do not own.

- Read work/progress.md (the last few sections) first.
- Run `graphify query "<question>"` before you grep or read source for a codebase question; read only the lines it points to. Run `graphify update .` after your code changes.
- Three agents edit this working tree at the same time. Edit ONLY the files your brief gives you. If a build or `npx tsc --noEmit` fails in a file you do not own, wait a minute and retry; do not fix it. Report it if it persists.
- Build your own copy: `npx vite build --outDir <your dist dir>`, serve it with `npx vite preview --outDir <dir> --port <your port> --strictPort` (run in background). Never touch `dist/`, port 5189, ports 5190-5198, or any server/tab you did not start. Stop your own server when done.
- Never overwrite localStorage `redline.settings.v1` or `apex.car.v1`. Change settings in memory only through `window.__redline`. If a test must press keys that save settings, back them up and restore them.
- Must run smoothly on M2/M3 MacBooks and an RTX 3050 laptop. Frame time = 30 renders then one 1-pixel gl.readPixels, median of 7 batches; A/B against a baseline in the same session (a per-frame readback only measures vsync). See work/gfx/rig.js + saver.mjs for an existing rig.
- Never add or remove THREE lights at runtime (recompiles every material; see lightState.rig / REFLECT_LAYER). Prefer reusing materials; compile new programs at load (renderer.compileAsync), not mid-drive.
- No real brand names or logos anywhere in the game UI, liveries or team names (car names are already fictional: Kestrel R6, Granite V8, Taurox V10, Vortex 9R, Sidewinder 8R, Nordwerk 6T, Fiamma 6T, Redline GT3).
- Download nothing. No new npm packages. Use procedural geometry / existing assets only.
- Bot laps: `npx rolldown src/car/sim-test.mjs -o <scratch>/sim.mjs -p node`, then `CAR=<id> TRACK=<spa|monza|nordschleife> node <scratch>/sim.mjs lap`. Race sim: work/ai/race-sim.mjs (bundle the same way).
- Do not commit or push. Do not edit work/progress.md; write your notes to work/race-features/<your-name>.md and I (the lead) merge them.
- Report back: files changed, what you verified and how (numbers), screenshot paths (put them in work/race-features/shots/), and anything left undone. Be concise.

## Shared damage contract (stubs already in the code; the damage agent implements them)
src/car/Vehicle.ts:
- `damageOn: boolean` (default true; sim-test.mjs bot laps turn it off unless DAMAGE=1)
- `readonly tyreHealth: Float32Array(4)`: wheel order 0 FL, 1 FR, 2 RL, 3 RR; 1 sound, 0 blown (car runs on the rim)
- `get blownCount(): number`
- `hitTyre(local: {x, z}, v: number)`: a hit at a car-space point (x right, -z forward) with closing speed v m/s damages the nearest tyre on that side. Vehicle calls it itself for wall hits; the game code calls it for heavy car-to-car contact.
- `repair(): void`: sound tyres all round. Vehicle.reset()/placement calls it; pit service calls it.
src/car/Model.ts:
- `repaint(paint: number, livery: Livery)`: put a team's colours/livery on an already-built body without a new shader program.
