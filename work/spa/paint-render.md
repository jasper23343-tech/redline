# Spa paint-map rendering (2026-12-19)

## What changed
- `src/world/track/paintmap.ts` (new): `PaintMap` (texel lookup per paint.json layout), exact 8-bit grey PNG decoder
  (`decodeGreyPNG`, browser inflate via DecompressionStream, node can pass `zlib.inflateSync`), `loadPaintMap(base)`
  (null when paint.json / paint.png are missing or served as HTML), `cleanPaintMap` (in place, ~110 ms for Spa):
  lone texels -> neighbour majority; per column: shade/unknown runs <= 4 m inside run-off take the inner class;
  white runs >= 3 m (or >= 1.25 m next to gravel) -> gravel (pale stone reads white in the photo); 1-2 texel
  white/gravel fringes at the asphalt edge (the edge line) and 1-texel gravel slivers join their neighbour.
- `TrackData.ts`: `paint`, `setPaint()`, `paintAt(s, t)`; `load()` fetches the map in parallel (optional).
  `surfaceAt` beyond the edge (after kerb): classes 1,4,5,6,7 -> 'asphalt', 2/3 -> 'verge', 0/8 -> old cross-section rule.
  `runoffAt` same with paved / gravel / grass. `wallTypeAtK()` (0 armco, 1 concrete, 2 painted); `wallAtK` = type != 0.
  Node sim-test does not load the map (unchanged physics there); `work/spa/paint-tools/sim-paint.mjs` is a copy that does.
- `track/paint.ts` (new): one overlay per chunk and side, asphalt edge (or kerb outer edge 1.1 m) to barrier - 0.05,
  rows trimmed to where the map draws (+-0.5 m), columns on every verge ring (heights = verge mesh = surfaceHeight).
  Shader: 2x2 texelFetch class indicators, bilinear, jittered by macro noise, sharpened with a pixel-footprint power
  (smooth curved boundaries, no 0.5 x 0.25 m steps); grass/shade/unknown discarded (verge shows); asphalt run-off
  (asphalt scan, 0.12 albedo), paint (worn, tyre marks near the edge), gravel (gravel scan + cellular stones),
  wet darkening like the old run-off overlays. R8 texture, nearest, no mips, NoColorSpace.
- `runoff.ts`: material `paint` (both photo sets), `wallPaint` (red/yellow 2.56 m blocks on face + top, the pair period
  divides S_PERIOD), colours per circuit. Old paved/gravel overlays still used when there is no paint map.
- `model.ts`: `grassSpans` uses the map when present (no grass tufts / plants on paint, gravel, asphalt);
  `paintedWalls` flag + `wallType()` (wall 2 drawn as armco unless the circuit opts in: Monza's data has wall 2 too).
- `barriers.ts`: typed runs (armco / plain / painted), `buildBarrierFences(model, parts, H)`: continuous catch fence
  behind every barrier (0.5 m behind armco, on top of walls), same alpha-blended chain-link material as the other
  fences (mipmapped alpha, no alpha-test shimmer), posts every 4 m + top wire, merged per chunk.
- `materials.ts` (minimal): exported `kerbColours` uniforms (uKerbA/B), defaults = the old literals.
- `circuits.ts`: per-circuit `kerb`, `runoffColours`, `catchFence`, `paintedWalls` (Spa: red/yellow kerbs, video-matched
  paint colours, 4 m fence, painted walls). `index.ts` wires it all.

## Verified
- `npx tsc --noEmit` clean.
- Bot laps (node, no paint map, so identical before/after): Spa ferrari 2:32.77, bmw 2:35.65 (old data before the
  rebuild: 2:32.80 / 2:35.30). Monza 1:56.18 / 1:57.58, Nordschleife 7:09.48 / 7:16.92, identical to baseline.
  With the paint map attached (sim-paint.mjs): Spa ferrari 2:32.67 (off-track 13x / 3.5 s), bmw 2:35.40 (17x / 5.1 s):
  painted run-off now drives as asphalt, the count goes up because grass/paint boundaries are finer.
- Monza track geometry identical to the baseline build (per-mesh vertex counts + position hash under `track`).
- Frame time (1280x720, high, hidden pane, 30 renders + readback, median of 7, base/new alternated 3 rounds):
  Eau Rouge base 6.14/5.34/6.11 vs new 6.18/5.51/6.11 (median diff +0.04 ms); Les Combes 5.51/4.49/5.51 vs
  5.49/5.40/5.55 (+0.04). In-tab toggle of paint + fences + painted walls (9 alternations): +0.11 / -0.03 ms.
  GPU is shared with other agents' tabs, so single runs swing by +-1 ms.
- Composites (real above, game below): work/spa/compare/f012-la-source-exit.jpg, f021-eau-rouge.jpg, f028-kemmel.jpg,
  f042-les-combes.jpg, f051-rivage-approach.jpg, f076-pouhon.jpg, f104-stavelot.jpg, f121-blanchimont.jpg,
  f130-bus-stop-approach.jpg. Close-ups in work/spa/compare/game/close-*.jpg (incl. rain / night).
  Tools: work/spa/paint-tools/ (rig.js + saver.mjs on port 5218, compose.py, sheet.py, preview.py, dump-clean.mjs).

## Left / for the lead
- Biggest remaining mismatches vs the video are outside these files: the racing asphalt is dark brown-grey in game
  (~(96,87,86) sRGB at Bus Stop) vs light neutral grey in the video (~(158,158,157)); the mown verge reads khaki
  ((143,134,90)) vs green in the video. Road shader / PALETTE.grass / verge material.
- Kerb stripe length is still 1 m (KERB_REST period); Spa's look longer. Needs a period uniform in materials.ts.
- Camera positions in the composites come from a bot-lap time mapping; a few (Pouhon, Les Combes) are 20-50 m or a
  few degrees of yaw off the real frame.
- Spa's spectator crank fences (circuits.ts fences) still stand 1 m behind the new continuous fence.
