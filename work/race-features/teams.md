# Race teams (teams agent, 2026-12-19)

## Applied now (outside the Codex-owned files)
- `src/game/Teams.ts` (new): 16 fictional teams, two per core car (redline, porsche, amg, huracan, mclaren, corvette, bmw, ferrari):
  id, name, 3-letter code, car, livery colours, chip colour, two numbers, two drivers, pace (0.97-1.025), sponsor wordmarks, livery shape.
  Per-circuit entry lists `ENTRIES.spa/monza/nordschleife` (whole teams are taken from the top). `buildField(circuit|trackName, car, teamId, rivals, rng?)`
  returns `{ player, rivals }`: team-mate first, then whole teams (odd count: last team runs one car), rivals sorted by pace + scatter (grid order).
  Team liveries are registered lazily in `LIVERIES` as `team-<id>-<number>` via livery.ts `team()`.
  Storage: `apex.team.v1` = `{ team: { <carId>: <teamId|'privateer'> }, damage: bool }` (never touches redline.settings.v1 / apex.car.v1).
  Default pick for a car: its works team; cars no team runs (the 8 fleet cars) get Privateer only.
- `src/car/livery.ts`: `team()` exported (one word change).
- `src/ui/front.ts` + `front.css`: race setup gains a Team row (teams running the current car + Privateer, chip/code/name/number/team-mate)
  and a Crash damage On/Off row; `raceSetup` gains `team` and `damage`, so main.ts's `{...front.raceSetup}` passes them to Race.
- `src/ui/index.ts` + `styles.css`: timing tower rows get a team-code column (`<u>`), `.mate` (team-mate: tint + accent edge), `.dnf`
  (dimmed, struck name, red DNF gap); board rows are read through a local `TowerRow` type with optional team fields, so it compiles before
  and after the patch. Tyre widget in the race plate (2x2, FL FR / RL RR from `vehicle.tyreHealth`: green >= .7, amber, red < .35,
  blown = red outline blinking, label "Puncture"). Tower moved down 2.6u to make room.
- `src/main.ts`: `dressForRace()` before `new Race` repaints the player's CarModel in the team livery (`Model.repaint`) and remembers the
  car's own livery and `vehicle.damageOn`; `undress()` (called where the race is torn down in startSession/toMenu) puts both back.
  PlayerCar keeps `model` private, so main reaches it through a cast; a public `PlayerCar.repaint()` would be cleaner (car/index.ts not mine).
  Until the damage agent implements `Model.repaint`, the player's car keeps its own livery.

## Pending: work/race-features/teams-pending.patch (NOT applied; Codex-owned files)
`git apply work/race-features/teams-pending.patch` from the repo root (checked with `git apply --check` against the current working tree).
- AI.ts: `Racer.entry?`, `AiDriver.entry / retired (-1 racing, else seconds stopped) / out`; collide() calls `vehicle.hitTyre()` on both cars at
  the contact point (world -> car space via the inverse quaternion + cg) when the closing speed is >= 5 m/s (the steward's heavy impact).
- AiCars.ts: bodies are a pool (not one per car id): a driver gets a kept body of its car already in its livery, else a kept one repainted
  (`Model.repaint`), else a new body built with its team paint/livery in the config (correct even before repaint lands). Out cars hidden.
- Race.ts: options `team?`, `damage?` (sets `vehicle.damageOn` on every racer; default on); field from `buildField(track.name, ...)` (max 7);
  AI skill = min(1, skill * entry.pace); names are the team drivers. Retirement: an AI with `blownCount > 0` (not finished) retires: slows
  (vmax -7 m/s²), steers to 2.5 m past the road edge on its side, stops (HOLD), and is taken away 8 s later (3 s if it stopped on the road,
  so a crashed car does not block the line); out cars are not stepped, not in contact/draft/racecraft, not a hazard; recover() never moves a
  retired car; crews skip retired cars. Order and classification: retired cars last, by distance; board gap and standings gap 'DNF'.
  Board rows gain `short, number, dnf, mate`, colour = team chip. Standing gains `team, short, color, number, dnf`. `contact[]` stays per racer
  (collide writes a field-indexed scratch array, copied back), since out cars leave `field`. `v.behind` ignores a DNF car.
- RaceDirector.ts: a parked car with a blown tyre always gets service; service end calls `car.repair()`; engineer advice
  "Puncture. Box this lap · Pit right in N m".
- Session.ts (optional): results lines show the team name, no penalty on a DNF line.
- work/ai/race-sim.mjs: env TEAM, DAMAGE=0, BLOW=<k>@<s> (blows AI k's front-left tyre), prints the field and team/number/DNF in the classification.

## Verified
- `npx tsc --noEmit` on the real tree: pass. Patch: `git apply --check` on the real tree: pass; scratch copy with patch applied: tsc pass.
- race-sim (scratch, patched), `TRACK=spa RIVALS=7 LAPS=2 TEAM=redline-works BLOW=2@45`:
  field KSW/TNW/RLW/EBM (player RLW #27, team-mate J. Okafor #28); F. Lindner blown at 45.0 s (242 km/h), stopped 2.5 m past the edge
  (t=-9.3, half width 6.8), taken away at 62.4 s; classification P8 TNW #98 F. Lindner DNF; others classified with team names.
  race.step 0.48 ms/frame for 7 AI (was ~0.40 in the same run family).
- Without BLOW, with the damage agent's current Vehicle damage on: 2, 2 and 0 DNFs in three 2-lap Spa races with 7 rivals (crashes between
  AI cars at 17-23 m/s blow tyres). DAMAGE=0: no DNFs, contact hardest 5-21 m/s. The DNF rate is the damage tuning plus AI contact (not mine).
- Monza field (Fiamma privateer): FMC, SQT, SVM, VLC; Nordschleife: TNW, KSW, EBM, HLR.
- Screenshots (headless Edge, own profile, so no user localStorage touched): work/race-features/shots/teams-*.jpg (real tree, old field:
  the patch is not applied, so the tower has no codes yet) and patched-*.jpg (scratch build with the patch: team codes, team-mate row,
  team liveries on the grid, DNF row, tyre widget).

## Notes / open
- Port 5205 was taken by another agent's screenshot saver (scratchpad saver.mjs); I served dist-teams on 5215 and the patched build (scratch) on 5216; both stopped.
- A privateer keeps its car's own livery number, which can equal the works team's number (e.g. two #51 at Monza).
- fleet.ts / livery.ts give the 8 fleet cars real brand names in their names and liveries (AUDI, NISSAN, ...), against RULES (not my change).
- If Codex changes Race.ts/AI.ts/AiCars.ts/RaceDirector.ts before the lead applies the patch, rebase it by hand: the hunks are small and listed above.
