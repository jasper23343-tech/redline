# Hand-off to Codex: AI crash -> DNF on the leaderboard

The user asked: "if AI crashes like that [a hit that blows a tyre] it says DNF on leaderboard".

Already in place (not Codex's files):
- `Vehicle.blownCount`, `Vehicle.tyreHealth[4]` (0 FL, 1 FR, 2 RL, 3 RR), `Vehicle.damageOn`, `repair()` (src/car/Damage.ts, Vehicle.ts).
- The leaderboard draws a DNF row when a standing has `dnf: true` (src/ui/index.ts, `RowData.dnf`; class `.dnf` in styles.css).

Missing (Race.ts, owned by Codex): nothing sets `dnf`.

Suggested rule (matches the earlier, now stale, work/race-features/teams-pending.patch):
- An AI car whose tyre is **blown** (`vehicle.blownCount > 0`) during green-flag running retires: it pulls off to the side it is on, stops, and after ~8 s off the road (3 s if it stopped on the road) is taken away (not driven, not drawn, no contact).
- A **slow leak** (health dropping but not blown) keeps RaceDirector's current "box this lap" behaviour.
- `standings()`: `dnf: true`, gap text `DNF`, retired cars sorted last by distance; `behind`/interval ignore retired cars.
- Reset `retired`/`out` and call `vehicle.repair()` on race restart.

The old patch's hunks for Race.ts / AiCars.ts / AI.ts show one way to do it (search for `retired`, `retire(`, `dnf(`), but they no longer apply to the current files.
