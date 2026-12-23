# Road to F1

Open Career from the lobby or the Play grid, or go straight to `?career=1`. Teams, drivers, sponsors and kart tracks are fictional. Circuit layouts follow the real courses (MIT outlines, see public/career/SOURCES.txt). This is an unofficial fan project and uses no F1 branding.

## How it plays

Karting (4 rounds), F4 (5), F3 (8), F2 (10) and F1 (24, with sprint weekends). Each weekend has optional practice programmes, one qualifying lap and a race. The career carries on after an F1 title, so it can be defended.

- **Contract**: pay, win bonus, race target, team role and three objectives. Two objectives must be on schedule at the mid-season review. Trust below 35% at the end of the season means no renewal.
- **Moving teams**: every team tracks its interest in you, and 50% earns an offer. One secret meeting per round adds interest, with a 25% chance of a leak. At season end you can negotiate one term per team. Other drivers move, retire and arrive too.
- **Practice**: one to three sessions a weekend, chosen from five graded programmes. Each one helps the car that weekend and pays some resource points (RP). Results pay more.
- **R&D**: RP buys parts from four departments. Parts take rounds to build and can fail. Cash can rush a part, or expand the factory (cheaper research, fewer failures). Every other round a specialist offers two goals for a discount. New rules reset the advanced parts each season.
- **Accolades**: 20 of them, each with a permanent rating boost.
- **Difficulty**: AI 0 to 110. The three presets set 25, 60 and 90, and the slider covers the rest. About 100 is the limit of the car.
- **Dry F2 and F1 races need one tyre change.** Every fourth track-limits warning costs five seconds.
- One save per browser under `apex.career.1`. Races are saved every five seconds, on pause and on page exit. Old saves are upgraded on load. The last save that opened is kept under `apex.career.1.backup`.

| Key | Action | Gamepad |
| --- | --- | --- |
| W S / arrows | Throttle, brake | Triggers |
| A D / arrows | Steer | Left stick |
| E | DRS (F3, F2), straight mode (F1) | B |
| Space | Battery, overtake mode within a second (F1) | A |
| F | Flashback | X |
| B | Choose tyres for a stop this lap | Y |
| C, V | Camera, look back | LB, RB |
| R, Esc | Recover (penalty), pause | Back, Start |

`?career=1&bot=1` lets the test robot drive.

## Code (src/career)

- `state.ts` rules, calendar, progression. `sim.ts` physics, AI, pits, flashbacks. `road.ts`, `layouts.ts` course geometry and racing line. `pilot.ts` test robot.
- `session.ts` runs a session, `settle.ts` writes its result into the career, `drive.ts` is the driving screen, `race/` holds its HUD, sound and gearbox.
- `world.ts` and `scene/` build the track on the main game's renderer (post-processing, sky, forest, crowd). `scene/looks.ts` is the art direction for each venue.
- `season.ts` contracts, team interest, specialists, factory, accolades, driver moves and the messages shown after a race.
- `index.ts` and `hub/` are the menus. `hub/stage.ts` draws the car, drivers and podium behind them, `hub/figure.ts` the race suits, `hub/flags.ts` the flags.

The car model works in track coordinates and does not use the GT3 suspension solver.

## Checks

- `npm run test:career`: seasons to an F1 title, save upgrade, all venues, and a race weekend in every class with pit stop, flashback and resume. A few seconds.
- `node tools/run-ts.mjs tools/check-levels.ts <tier> [round]`: keyboard robot against each AI level. `check-race.ts`, `check-trace.ts` report whole races. `check-tracks.ts` checks geometry.
- In a browser, with the dev server running: `node work/career/screens.cjs <out> [width] [height]` captures every screen, `rules.cjs` clicks every career action, `flow.cjs <out> <tier>` plays a weekend.
- The standing driver: `blender -b --python tools/career_driver.py`.
- Models: Blender in background with `tools/career_cars.py` and `tools/racing_kart.py`. The F1 diffuser strakes were shortened directly in class4.glb, so repeat that if you export it again.
