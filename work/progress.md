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
