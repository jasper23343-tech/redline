# Scenery textures to download (awaiting approval)

Nothing here is downloaded yet. Sizes come from the Poly Haven files API (`api.polyhaven.com/files/<id>`).
All files are CC0 1k JPGs: albedo (`diff`), OpenGL normal (`nor_gl`) and AO/roughness/metal (`arm`).
Total: 13 sets, 39 files, **22.7 MB**.

Already in `public/assets/ph`, so not downloaded again: `white_plaster_rough_01` (render, in use),
`roof_slates_02` (slate, in use), `brushed_concrete`, `concrete_wall_008` and `metal_plate`.

To fetch them, add the ids to `TEX` in `tools/fetch_polyhaven.py` at `'1k'` and run it. It writes them to
`public/assets/ph/<id>/` and adds them to `manifest.json`.

| Material (wall `w` / roof `rm` id) | Poly Haven id | diff | nor_gl | arm | Set |
|---|---|---|---|---|---|
| Render, coloured (w0, half-timber infill w2) | `painted_plaster_wall` | 687 KB | 900 KB | 511 KB | 2.10 MB |
| Render, smooth Italian (w0, Monza) | `beige_wall_001` | 33 KB | 153 KB | 87 KB | 0.27 MB |
| Brick, red (w1) | `red_brick_03` | 695 KB | 955 KB | 163 KB | 1.81 MB |
| Brick, dark/old (w1, variant) | `brick_wall_001` | 574 KB | 295 KB | 123 KB | 0.99 MB |
| Rubble stone, Ardennes/Eifel (w3) | `stone_wall` | 837 KB | 1172 KB | 587 KB | 2.60 MB |
| Dressed stone (w3 churches, plinths) | `castle_brick_07` | 659 KB | 999 KB | 267 KB | 1.93 MB |
| Clay roof tiles (rm0) | `clay_roof_tiles_02` | 904 KB | 990 KB | 565 KB | 2.46 MB |
| Slate, second variant (rm1) | `roof_slates_03` | 654 KB | 789 KB | 828 KB | 2.27 MB |
| Corrugated metal cladding (w4, rm2) | `corrugated_iron_02` | 568 KB | 490 KB | 904 KB | 1.96 MB |
| Painted metal panels (w4, pit/industrial) | `blue_metal_plate` | 396 KB | 238 KB | 420 KB | 1.05 MB |
| Timber boards, barns/sheds (w7) | `weathered_planks` | 600 KB | 682 KB | 528 KB | 1.81 MB |
| Timber boards, grey (w7 variant) | `wood_planks_grey` | 228 KB | 157 KB | 155 KB | 0.54 MB |
| Precast concrete, grandstands (w5) | `concrete_wall_006` | 769 KB | 1195 KB | 963 KB | 2.93 MB |

URL pattern (exact, from the API):
`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/<id>/<id>_<map>_1k.jpg`
(`brick_wall_001`'s albedo is `brick_wall_001_diffuse_1k.jpg`.)

## Not on the list
- **Window glass**: no CC0 set improves on the procedural glass. Windows are drawn per building in the shader
  (frames, bars, curtains and night lights), and a photo of a facade would repeat visibly.
- **Models** (Poly Haven, Kenney, Quaternius): none is clearly better than the procedural geometry. OSM gives every
  building a different footprint, and grandstands and the pit building are fitted to the track. A prop pack
  (benches, bins, flags, TV towers) could follow later as a separate item.

## How they drop in
`src/world/env/Buildings.ts` already sends every building through a single material. `wallAlbedo(mat, uv, ...)`
picks the look per wall material id, with uv in metres. Roofs branch on `bMat` in `BUILD_SHADE`. To add the textures:
1. Load the albedo maps into one `THREE.DataArrayTexture` with a layer per wall material, and do the same for
   normals and ARM. That makes 3 samplers for walls and 3 for roofs, whatever the number of materials.
   Resize them all to 1024² at load time, the way `photo.ts` already decodes bitmaps.
2. In `wallAlbedo`, replace the procedural branch for each material with
   `texture(uWallA, vec3(uv / tileSize[mat], layer))`. Multiply it by the vertex tint divided by the layer's mean
   colour, as the plaster path does with `uPlasterMean`, so the per-building colour variation stays.
   Keep the procedural `bH` bump for distant mip levels.
3. Tile sizes: brick 1.0 m, stone 2.0 m, plaster 2.2 m, cladding 2.0 m, planks 2.0 m, roof tiles 2.4 m, slate 2.4 m.
   At 1k that gives about 400 to 500 texels per metre. That matches the plaster and slate already in use.

Draw calls stay the same (one material, 32 chunk meshes at Spa). Texture memory: 13 sets × 3 maps × about 1.4 MB
(RGBA8 with mips) comes to about 55 MB of VRAM. To halve it, drop the `arm` maps and keep roughness procedural.
