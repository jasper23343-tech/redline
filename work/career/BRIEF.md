# Career mode, shared rules for parallel agents (2026-12-22)

Project: C:/Users/soups/Documents/redline (three.js + Vite + TypeScript racing game). Career mode is `?career=1`,
code in `src/career`. The owner wants it to match the F1 2026 console game's career mode as closely as possible.
Their reference screenshots are in `work/career/refs/` (3 driver details, 4 driver market, 5 driver statistics,
6 recognition, 7 and 8 in-race view, 2 their kart). Look at the ones that concern you before you design.

## Rules for everyone
- Several agents work in this folder at the same time. Edit ONLY the files your prompt lists as yours. If you need
  a change elsewhere, say so in your final report (exact file, exact change). Do not work around it.
- No git commands that change anything (no add, commit, stash, checkout, reset). No installs, downloads, uploads or
  publishing. No network use except http://localhost:5188.
- The dev server already runs at http://localhost:5188. Never stop or restart it and never start a second one on 5188.
  Never touch the user's own browser tab or the mcp browser tools.
- The computer has about 2.5 GB free memory. Every Blender run and every scripted browser run MUST go through the queue:
  `node work/career/turn.mjs <your-label> <command...>` (2 slots, 200 s limit). One browser per run, closed at the end.
  Aim for runs under a minute. Split long ones.
- Scripted browser: copy the launch code at the top of `work/career/screens.cjs` (Playwright + Edge, throwaway profile,
  blocks the hot-reload socket). `node work/career/screens.cjs <outdir> [w] [h] [create,home,tabs,kart,events,season,podium]`
  shoots the menu screens. `work/career/seed.js` makes a career part-way through. `work/career/flow.cjs <outdir> <tier>`
  plays a whole weekend. Put your output in `work/career/out/<your-label>/` and your own scripts in `work/career/<your-label>/`.
- Judge visual work by rendered screenshots that you open and look at, next to the reference. Iterate at least three times.
  Be harsh: list what still looks worse than the reference and fix it.
- Type check with `npx tsc --noEmit`. Errors in files that are not yours may be another agent mid-edit: ignore them, recheck later.
  Files use CRLF or LF as found: keep it. Write whole files in one go (Vite reloads on save).
- Do not add doc comments that narrate. Match the style of the surrounding code. Plain, short wording in the UI, sentence case
  except titles, no em dashes, no invented hype.
- Keep performance: menus 60 fps, races as they are now. Geometry and materials shared across the grid.
- Finish with a short report: what you changed (files), what you checked and the result, what is weak or unverified, and requests for other files.

## Shared types (already in place, do not change them)
- `state.ts`: `Look`, `defaultLook()`, `lookOf(c, id)`, `driverLook(k)`, `numberOf(c, id)`, `nameOf`, `teamName(tier, team)`,
  `teamPaint(tier, team)`, `kartTeams`, `Guest`, `c.look`, `c.guests`. Seat ids: car id i, team = i >> 1, player's car = `me(c)`, teammate +1.
- Tiers: 0 kart (five real-name fan liveries: Tony Kart, Birel ART, KR, CRG, Sodi), 1 F4, 2 F3, 3 F2, 4 F1 (11 fictional teams).
- `helmet.ts`: `W`, `H`, `paintHelmet(ctx, look, tier, team)` draws the helmet shell art for race cars, menus and editor.
- `hub/stage.ts`: `Person`, `personOf(c, id, pose?)`, `Spec` with `people`, `frame: 'full' | 'waist' | 'face'`. `hub/figure.ts`: `Pose`.
- `hub/look.ts`: `look(c)` returns the editor page's HTML, `changeLook(c, code)` applies `data-do="look:<field>:<value>"`.
- `net/index.ts`: `online(root, c, routes)` full-screen online racing, opened by `data-do="online"`.
- `record.ts`: types for the statistics, contract performance, market and recognition pages.

## Look of the game (from the references)
- Background: near-black charcoal to deep navy, with very large soft diagonal shapes, faint. No crimson streaks, no neon gradients, no side strip.
- Primary red #f5222d (active tab, key actions) and dark red band #7d1a20 behind sub-tabs. Greens #35d04f for good and target,
  amber #e0a030 for retain and caution, purple only for recognition and fastest laps.
- Shapes: rectangles with the bottom-right corner cut at 45 degrees (10 to 16 px). No rounded corners, no pills.
- Panels: neutral grey glass (rgba(60,62,68,.55) down to rgba(28,29,33,.6)), 1 px border rgba(255,255,255,.18).
- Selected list item: grey gradient (#8b8c90 to #5a5b5f), 2 px white outline, cut corner. Others: dark grey gradient fading right, no outline.
- Type: Saira Variable, wide (font-stretch 118 to 125%). Titles heavy caps. Items and values in regular weight sentence case. Labels small and light.
