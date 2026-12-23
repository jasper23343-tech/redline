# Road to F1

Use the Career entry on the lobby or Play grid. A direct link on a local preview is http://localhost:5189/?career=1&light=1 . The light option limits rendering resolution and disables multisampling. Run npm run build and npm run preview from the project root.

## Progress

One career is saved per browser origin under apex.career.1. This is independent of GT3 authentication and leaderboards. An active race is checkpointed every five simulation seconds and on pause or page exit. Qualifying can be abandoned for the back row. Leaving the page during qualifying lets you restart the attempt.

A straight run spans four kart meetings, five F4, eight F3, ten F2 and twenty-one F1. The top ten score 25/18/15/12/10/8/6/4/2/1. Ties use wins, podiums, best finish and driver index. Earn points, reach the tier target and keep at least 30 trust and under 10 licence points to move up. An F1 points title wins the career. A missed promotion brings new offers at the same level. Wear, grid sanctions and licence points persist. A higher category brings a new chassis and a new development tree.

W and S control throttle and brake. A and D steer. Brake before the turn and ease off the brake as you turn in. Stability assistance dampens yaw but you must steer on both settings. Gamepad left stick and triggers are supported. C cycles chase, driver-eye (kart only) and nose cameras. R recovers with a penalty. Escape pauses. B cycles soft, hard, wet and cancel for service at the next line crossing. Dry F2 and F1 races require one stop. Race weekends use a shortened calendar and race lengths, one qualifying lap, a simplified tyre service timer and projected finishing times for opponents still running. The longitudinal and lateral model follows the course in track coordinates. It does not use the GT3 suspension solver.

## Maintenance

- Weekend bonuses reward clean kart finishes, beating a teammate in F4 without penalties, gaining two places or reaching the podium in F3, a penalty-free top five in F2, and winning with fastest lap in F1. Consecutive successes increase the bonus.
- The kart responds progressively to pedal inputs. Release the brake as you turn and unwind steering on exit to reduce speed lost to tyre scrub. Opponents can commit to a pass, cover the inside or miss their braking point.
- Career scenery uses horizon.ts for the sky and ridges, verge.ts for a recycled strip of trackside grass, and lighting.ts for road, surface wear and reflections. Run `node tools/career-atlas.mjs` from the project root to regenerate the compact tree and light-mode asphalt textures from the local GT3 assets.

- src/career/state.ts holds progression and competition rules. sim.ts holds the track and heat simulation. world.ts builds the Three.js scene. drive.ts manages input, audio and checkpoint state. index.ts runs the paddock.
- node tools/test-career.mjs runs an accelerated championship and checks repeated seasons, classification, recovery, contacts, grid penalties and a missed stop.
- Rebuild route data with python tools/career_tracks.py. Run Blender in background from the repo root with --python tools/career_cars.py for formula cars and tools/racing_kart.py for the Sketchfab kart by scailman. The scripts use CC BY and CC0 assets and MIT circuit outlines. See public/career/SOURCES.txt for credit and licence paths.
