# Crash damage (tyres): notes from the damage agent, 2026-12-19

## What it does
A barrier hit's normal closing speed at the hull point that touched decides the damage to the nearest tyre on that side. Other wheels within 0.35 m of the nearest one's distance share the hit, so a nose-centre hit takes both fronts and a door hit takes both tyres on that side. The hit falls off with distance from the wheel: x1 within 0.6 m, down to x0.55 along the door.
- Under 6 m/s normal: nothing. Glancing armco scrapes stay below this.
- 6 to 12 m/s: partial. Pressure drops at once (health -0.3 x severity) and a slow puncture starts. The leak is `1/30 * sev^1.5` per s, so a light knock goes flat after laps and a hard one in tens of seconds.
- 12 m/s or more: the tyre blows at once (health 0, running on the rim).
- Hits on one tyre within 0.4 s count as one impact, so several hull points, substeps and the rebound don't stack. A later hit adds.

A deflated tyre (factor f = 1 - health) has:
- Grip `1 - 0.7 f^1.5`: 0.3 on the rim.
- Rolling resistance `x(1 + 29 f^2) x (1 + v/30 m/s)`. The shreds flail harder with speed.
- The corner's support drops by 1.5 cm x f^1.3. This is an effective drop: the stiff springs turn it into a diagonal weight shift. A larger drop (2.5 to 6 cm) unloaded the wheel completely, and the diagonal then out-pulled the rim drag (wrong-way pull).
- A once-per-turn out-of-round bump of up to 7 mm through the suspension.

Every factor is exactly neutral while the tyre is sound (x1, -0, the same float ops), so damage off is bit-identical.

## Files
- `src/car/Damage.ts` (new): `TyreDamage` (hit / step / drag / lift / repair / sync, the per-wheel factor arrays, and `last` for HUD and tests), `HIT_MIN`, `HIT_BLOW`, `tyreSag`, `tyreWobble`.
- `src/car/Vehicle.ts` hook lines:
  - `import { TyreDamage, HIT_MIN } from './Damage';`
  - `readonly damage = new TyreDamage(this.tyreHealth);`
  - `hitTyre(local, v) { if (this.damageOn) this.damage.hit(this.wheels, local, v); }`
  - `repair() { this.damage.repair(); }`
  - `this.repair();` at the top of `reset()`
  - `this.damage.step(Math.min(dt, 0.1));` in `step()`
  - `w.grip *= this.damage.grip[w.index];` after the wet-grip block
  - `const d = cosA > 0.25 ? (w.radius - this.damage.lift(w.index, w.spin) - dist) / cosA : -1;`
  - the rolling term `... * w.radius * this.damage.drag(w.index, w.omega * w.radius);`
  - `if (v > HIT_MIN) this.hitTyre({ x: hl.x + this.cg.x, z: hl.z + this.cg.z }, v);` in `collideBarriers`, after the frameImpact line (the pit wall counts too)
- `src/car/Model.ts`:
  - A tyre with health < 1 draws its rim up to 6.5 cm low with the tread spread into the road, slightly flattened and bulged. It wobbles in camber once a turn.
  - `repaint(paint, livery)`: the livery colour uniforms are taken from the paint material by running its onBeforeCompile on a stand-in shader (`liveryUniformsOf`). They are the same uniform objects every program uses, so setting them recolours the car with no new program. The atlas and windscreen-banner textures keep their identity and take the new canvases, uploaded again once the fonts are in. `livery` is no longer readonly.
- `src/gfx/TyreFx.ts`: sparks off a bare rim (health < 0.15, moving, not on grass, fewer when wet). This uses the existing SPARK particle, so there is no new program.
- `src/car/sim-test.mjs`:
  - `DAMAGE=1` turns damage on; it is off otherwise.
  - The lap run logs each tyre-damage event.
  - New `crash` mode.
- Wheel order checked: 0 FL, 1 FR, 2 RL, 3 RR (config.ts wheelPos, negative x is left, -z forward). The contract comment was right.

## Verification
- `npx tsc --noEmit` passes.
- Bot laps with damage off are identical to the pre-change baselines, every output line except the physics-cost timing:

  | Car | Spa | Monza | Nordschleife |
  |---|---|---|---|
  | ferrari | 2:33.05 | 1:56.18 | 7:09.48 |
  | bmw | 2:35.73 | 1:57.58 | 7:16.92 |

  Physics cost run serially: 0.078 to 0.094 ms before, 0.084 ms after (noise).
- `DAMAGE=1`, Spa and Monza (both cars): no tyre damage, same lap times.
- `DAMAGE=1`, Nordschleife: the bot lap isn't clean even in the baseline. The ferrari leaves the road at Spiegelkurve at 164 km/h and hits the barrier at 12.7 m/s normal (TRACE confirms it: lat 9.8 m against a barrier at 11.1 m). That blows FR and RR, so the lap becomes 7:37. The bmw has more such hits (Aremberg 11 m/s, Adenauer Forst 13.7 m/s, ...), so the lap becomes 9:18. These are real barrier crashes in the existing bot lap, not false positives.
- `node sim.mjs crash` (CAR=ferrari TRACK=monza; bmw at spa and nordschleife agree). The car coasts at 30 deg into the barrier:

  | Hit | Impact (normal) | Tyre damage |
  |---|---|---|
  | left 60 km/h | 8.0 m/s | FL 0.93, slow leak (0.82 at 30 s, 0.51 at 120 s) |
  | left 100 km/h | 13.7 m/s | FL 0.00, RL 0.71 leaking |
  | left 150 km/h | 20.5 m/s | FL 0.00, RL 0.00 |
  | right 60 / 100 / 150 km/h | same pattern | FR, then FR+RR (mirror of left) |
  | nose 85 deg, 60 / 100 km/h | 16.4 / 27.4 m/s | FL 0.00 (the leading corner) |

  Left hits damage only left tyres and right hits only right tyres, in every run at all three tracks. Scrapes: a 6 deg scrape at 150 km/h does nothing to slight damage, depending on whether the rear swings in.
- Behaviour after the crash, with the tyre state frozen (Monza, ferrari). Pull is hands off at a held speed for 3 s. The bot drives 70 s on a 0.85-grip profile.

  | Tyre state | Pull at 100 km/h | Top speed | Max lateral (0.5 s avg) |
  |---|---|---|---|
  | sound | 0.04 m | 265 km/h | 1.65 g |
  | FL blown | 0.87 m left | 251 km/h | 1.21 g |
  | FL blown + RL 0.7 | 1.54 m left | 237 km/h | 1.25 g |
  | FL + RL blown | 6.5 m left | 178 km/h | 0.59 g |
  | right side | mirror | | |

  Every case pulls toward the damaged side.
- Browser test: production build dist-damage on port 5204, Nordschleife, driven via `window.__redline` with the page loop stopped and frames stepped by hand. A 30 deg, 100 km/h left hit blew FL (12.6 m/s) and left RL at 0.73. Shots are in `work/race-features/shots/`:
  - `damage-1-impact-left-100kmh.jpg`
  - `damage-2-fl-blown-side.jpg`: FL rim low in the arch, nose dipped.
  - `damage-3-limping-lean-sparks.jpg`: limping at 90 km/h, leaning left, smoke and sparks.
  - `damage-4-repaint-team-livery.jpg`: `repaint()` to a test livery. The shader program count stayed at 202 before and after.

  No settings or localStorage were touched. The server and saver are stopped.

## Notes for the lead / other agents
- `vehicle.damage.last` (`{wheel, v, health, seq}`) changes on every tyre hit. Use it for a "puncture" HUD message or radio call. `vehicle.damage.leak[i] > 0` means a slow puncture.
- The AI runs with `damageOn = true` by default, so AI cars that crash get flats as well. `blownCount` is there for DNF logic. The AI's speed profile does not know about flats yet; it will carry on driving.
- For car-to-car contact, call `vehicle.hitTyre(carSpacePoint, closingSpeed)`. HIT_MIN (6 m/s) is exported if you want to pre-filter.
- A shredded rim also smokes, because the existing slide-smoke fires on the rim's high slip. It reads as burning rubber; I left it.
