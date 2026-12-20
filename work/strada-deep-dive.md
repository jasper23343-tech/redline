# Strada Passo Sera: what makes it look good, and what Apex Circuit should copy

Inspected 2026-12-19 in the in-app browser (game at strada-passo-sera.lexn8.chatgpt.site, the iframe behind stradapassosera.com), RTX 3050 / ANGLE D3D11. Method: resource timing, the context attributes, string search of the 1.87 MB bundle for GLSL and uniforms, two in-game screenshots. No Strada code is reproduced; technique names are paraphrased. Builds on `D:\Downloads\Redline_Strada_Rendering_Research_Report.md` and `work/progress.md` (which already measured ~1M tris / ~170 calls for Strada vs our ~2.2M / ~460).

**The short version:** Strada does not use three.js lighting for the world. It ships about **270 KB of hand-written GLSL in 109 shaders**, all reading one shared uniform block: sun, key light, bounce, mist, one shadow map, one reflection probe, one mirror, rain and dusk values. Every surface is lit by the same art-directed model and goes through the same `aerial()` haze. The look comes from that consistency, plus a low-sun default and a five-pass post chain built around temporal accumulation. Fancy features matter less than that discipline.

## 1. Findings

| # | Technique | Evidence |
|---|---|---|
| F1 | **Custom shading model everywhere.** World materials are `ShaderMaterial`/`RawShaderMaterial` (23 in the bundle). Lighting is `bounce*(a+b*n.y)+keyLight*lit*scatter`, times AO, then `aerial(col, worldPos)`. Renderer tone mapping is off. | GLSL fragments; shared uniform class with `sun, keyLight, bounce, mist, dusk, damp, rain, forest, sight(650), canopySample, under, tunnelHue` |
| F2 | **Aerial perspective as a function, not `scene.fog`.** Extinction rises with forest density and rain cloud, plus a falloff toward the `sight` distance. The colour comes from `fogTint(viewDir)` with sun shafts mixed in. Every shader calls it, including the leaves and the car's failure state. | `aerial`, `haze`, `fogTint`, `sunShaft` in the GLSL |
| F3 | **Low sun and strong art direction.** The default style is "afternoon/dusk", with a low warm key light, long shadows and backlit foliage. Weather presets swap in an overcast, wet look with valley mist layers. | Screenshots: loading grid at golden hour; in-game overcast and wet with mist banks |
| F4 | **Shadows: a tight, car-anchored ortho map of 110 × 66 m at 2048².** It is double-buffered and re-rendered only when the anchor drifts about 9 m or 0.2 s passes. The old and new maps cross-fade (`shadeLast`, `shadeLastVP`, `shadeHistory`), so updates never pop. A second "light map" covers distance, and the near and far maps share one tap budget. | Shadow class `advance`/`complete`; comment about the "110 x 66 m orthographic shadow map"; volumetric-pass comments about "two light maps" |
| F5 | **One planar mirror per frame, reused** for puddles, the side glass and the rear-view mirror. Its FOV is +4° for ripple slack. It uses a reduced layer mask (79/155/267 by camera mode), a cheaper vegetation pass (`selectPass(1)`), and a **scissor crop** to the rows where road chunks project. Shaders know which pass they are in (`passId`) and skip recursion. | `mirrorVP`, `mirrorTex`, `reflectionCrop`, `nature.selectPass(1)` |
| F6 | **A live 256² scene CubeCamera** (layers 1 and 3, mipmapped, near 0.11 m, far 1300 m) as the reflection `probe` for paint, glass and wet surfaces. The car reflects real trees and rock, not only the sky. | `cubeTarget = 256`, `u.probe = cubeTarget.texture` |
| F7 | **Post chain "optics", 5 full-screen passes:** (1) **volumetric light and contact shadow** ray-marched through the shadow maps into a low-res "air" buffer (1/1.5 to 1/3.5 res by quality), accumulated over time (`localAir`/`previousAir`); (2) **TAA resolve** with a 5-tap Catmull-Rom history, separate reprojection for world, car body and sky (`worldFlow`, `bodyFlow`, `skyFlow`), **TAA upscaling** when display res > render res, and a photo mode that accumulates jittered camera positions for real DOF; (3) a hue-aware bright pass (red tail-lights may bloom, sunlit leaves may not); (4) blur at 1/2.85 to 1/4 res; (5) **"develop"**: per-object **motion blur** (only landscape and asphalt streak, cars keep their silhouettes), a grade with a warm sky, neutral paint and a cool shadow toe, a highlight shoulder after glare, noise. | Optics class uniforms and pass list; shader comments; measured viewports 1339×949, 547×388 (air), 335×238 (bloom) |
| F8 | **Single-sample 8-bit canvas** (`antialias:false`, no stencil, high-performance); AA is entirely temporal. When the car is parked, the history is accumulated *without* clipping, so stills supersample. | `getContextAttributes()`; TAA shader comments |
| F9 | **Textures: plain PNG/WebP atlases, no KTX2/Basis, no GLB.** About 20 biome or kit atlases of 1–3 K: `slate`, `schist`, `bark`, `chip`, `groves`, `fields`, `weather`, `villages` 3072², `botany` 2048², `bridges`/`forte` 1536². **Horizon panoramas** are wide strips: `luce`/`tramonto` 6144×1536 and `aretes` 8192×768 (ridge silhouettes). Anisotropy 2–4 is set per atlas. Geometry is custom `.bin` per set (scenery, start, settlements, shores, traffic, tunnels, bridges). The total load is **~71 MB**. | Resource timing; image natural sizes |
| F10 | **Wind from a precomputed spectrum** (`onda.bin`, 1 MB), and a forest-floor field (`bosco.bin`). Leaves are rigid per shoot, light and eye sample the canopy separately, and there are branch and leaf masks. | Loader errors "Missing wind spectrum", "forest floor"; foliage comments |
| F11 | **Hand-modelled detail at the road edge:** rock faces with real relief, shrubs, delineator posts, chevrons, armco on posts, a wet sheen with sharp puddle mirrors and a sun glint. Detail density falls off with distance from the road. | Screenshots |
| F12 | **Everything is compiled during loading** with `compileAsync` over every root (car, reflector, sky, nature, trails, leaves, rain). | Boot code |

## 2. Gap analysis (Apex Circuit today)

| Area | Strada | Apex Circuit | Gap |
|---|---|---|---|
| Lighting model | One custom model, art-directed bounce and key | three.js PBR + sky-only PMREM + hemi fill (`Lighting.ts`) | **Large.** The PBR look is flat and grey at midday (see `work/cars/ingame/ferrari-chase.jpg`) |
| Time of day / grade | Low sun by default; warm sky / neutral / cool toe | Midday default; ACES + warm WB + vignette + grain (`Post.ts GRADE`) | **Large, cheap to fix** |
| Haze | Per-shader `aerial()`, density by biome and weather | FogExp2 + sun-directional haze + height falloff (`Atmosphere.ts`) | Small; ours is already close |
| Car reflections | Live scene cube probe | Sky-only PMREM | **Large.** Paint reads as plastic |
| Shadows | 110×66 m tight near map + far map, amortised and cross-faded | One map, 2048², 90 m range on high | Medium: blurrier near, no far shadows |
| Volumetrics | Shadow-map ray-march, low res, temporal | Screen-space radial god rays | Medium |
| Contact shading | Contact shadow / cavity in the air pass | None (no SSAO) | **Large.** Objects float |
| Motion blur | Per-object, world only | None | Medium (sense of speed) |
| Road mirror | One mirror reused, scissor-cropped, cheap veg pass | `RoadMirror` 640×360, puddles only | Small: add the crop and the reuse |
| AA | TAA + TAAU + parked accumulation | TAA (`Taa.ts`) at full res | Small: add the upscale |
| Horizon | Painted panorama strips | Analytic sky + clouds, empty horizon beyond the terrain | Medium |
| Roadside / buildings | Dense hand-made verge; atlas-textured villages | Grass and armco; box buildings with photo textures | **Large** (art content) |
| Budget | ~1M tris, ~170 calls | ~2.2M tris, ~460 calls | We must cut geometry before adding passes |

## 3. Top 10 changes, prioritised

Costs are estimates for 1080p. On an RTX 3050 laptop, our frame is ~8–11 ms today. An M2 MacBook (ANGLE/Metal) is roughly 1.5–2× slower on fill-heavy passes.

**1. Golden-hour default and a split-tone grade.** *Impact: very high. Cost: ~0 ms.*
Files: `src/gfx/Lighting.ts` (LOOK, default time), `src/gfx/Weather.ts`, `src/gfx/Post.ts` (GradeShader).
Sketch: default sun elevation 12–20°, key light 3–4× fill, bounce tinted cool-blue in the shade and warm on sunlit ground. In the grade: lift shadows toward cyan, keep mids neutral and push highlights slightly warm. Add a soft shoulder that compresses only the brightest highlights after bloom and keeps reds saturated. Keep midday as a menu option, not the default.

**2. Live scene reflection probe for the car.** *Impact: very high on the hero car. Cost: 0.3–0.6 ms (3050), 0.6–1 ms (M2).*
Files: new `src/gfx/Probe.ts`, `Lighting.ts`, car material setup in `src/car/*`.
Sketch: a 256² `CubeCamera` that follows the car and renders the `REFLECT_LAYER` set (sky, terrain, impostor trees, buildings; no grass or particles). Update **one face per frame** (round-robin) and run `PMREMGenerator.fromCubemap` every 6th frame, or just use the mip chain like Strada. Assign it to car paint and glass `envMap` only. The world keeps the sky PMREM.

**3. Screen-space contact shadows and AO.** *Impact: high (grounds the car, armco, buildings, kerbs). Cost: 0.7–1.2 ms at half res.*
Files: `src/gfx/Post.ts` (new pass before TAA output), `src/gfx/Taa.ts` (share depth and the jitter sequence).
Sketch: at half res, (a) march 8–12 depth steps from each pixel toward the sun (`lightView`) for contact shadows; (b) a 6–8 tap horizon AO. Rotate the noise per frame and let TAA accumulate it, which is how Strada gets away with few taps. Multiply into the lit colour before grading.

**4. Two-level amortised shadows.** *Impact: high (crisp near shadows, trees shadow the distant track). Cost: −0.5 to +0.5 ms net, because the far map is rarely redrawn.*
Files: `src/gfx/Lighting.ts` (`setShadows`/`updateShadow`), shared shadow chunk via `onBeforeCompile` in `src/world/track/materials.ts` and `src/world/env/*`.
Sketch: the near map is a 2048² ortho of about 110 × 66 m, stretched along the car's heading and snapped to texels. The far map is 2048² over about 600 m, re-rendered only when the car moves about 40 m, with a cross-fade from the previous map over 0.2 s. Blend the two by distance in the shader. three.js `CSM` is an option, but a custom two-map version gives the cross-fade.

**5. Road surface art.** *Impact: high (the road fills ~40 % of the frame). Cost: <0.2 ms.*
Files: `src/world/track/road.ts`, `textures.ts`, `materials.ts`.
Sketch: layer macro variation (a 50–200 m noise in albedo and roughness), a darker and smoother rubbered racing line (we already compute the line), an edge dirt band, crack and patch decals, and paint wear on the lines. In the wet, mix a puddle mask (sharp mirror) with damp tarmac (glossy, darker) and add a sun glint. Strada's road reads as a material; ours reads as a flat colour.

**6. Volumetric light via the shadow map.** *Impact: medium-high at low sun and in fog or rain. Cost: 0.8–1.5 ms at 1/2.5 res.*
Files: `src/gfx/Post.ts` (replace `GodRaysPass`), `Lighting.ts` (expose the shadow matrix and depth texture).
Sketch: march 8–16 steps per pixel from the camera to the depth (capped at about 150 m) in a low-res buffer. Test each step against the shadow map, accumulate the in-scattered sun with a phase function, jitter per frame, blend with reprojected history, then add it upsampled with a depth-aware filter. Trees then cut real shafts through fog.

**7. Per-object motion blur.** *Impact: medium (sense of speed). Cost: 0.4–0.8 ms.*
Files: `src/gfx/Post.ts`, `src/gfx/Taa.ts` (reuse the reprojection matrices and the car mask).
Sketch: compute screen velocity from depth and the previous view-projection (as TAA already does). Inside the car's mask the velocity is zero, so the car stays sharp. Take 6–8 taps along the velocity, with a shutter of about 1/90 s, clamped to 24 px.

**8. Horizon panoramas.** *Impact: medium (distant mountains, skyline, depth). Cost: ~0 ms, about 2 MB of texture.*
Files: `src/gfx/Sky.ts`, a per-circuit asset.
Sketch: an alpha-cut ring of distant ridge or treeline silhouettes, 8192×768 per circuit (Eifel hills, Ardennes, Monza park), drawn after the sky and before the terrain, with the same haze colour applied. Generate the strips from the DEM we already download, rendered far out and baked.

**9. Dense roadside dressing within ~30 m of the track.** *Impact: high (the camera is always there). Cost: ~0.3 ms, paid for by item 10.*
Files: `src/world/track/verge.ts`, `veg.ts`, `furniture.ts`, `src/world/env/Dressing.ts`, `Buildings.ts`.
Sketch: instanced shrubs, rocks, posts, signs, marshal posts and fence lines along the verge, with density falling with distance. Texture buildings from 2–3 shared facade atlases (Strada uses one 3072² village atlas) instead of per-building photos.

**10. Budget levers so items 2–7 fit.** *Impact: enabling. Cost: saves 2–4 ms.*
Files: `src/gfx/Taa.ts`, `main.ts` (dynamic res), `Mirror.ts`, scene LOD in `src/world/*`.
Sketch: (a) **TAA upscale**: render at about 0.75 scale and resolve to display res, as Strada does. (b) Crop the mirror with a scissor to the rows where the road projects, and give the mirror pass a cheap vegetation variant. (c) Use one mirror for puddles, the car's side glass and the rear-view mirror. (d) Bring the world from ~2.2M tris / ~460 calls toward 1.2M / 250 by merging static scenery per sector and tightening impostor distances. (e) When parked, accumulate TAA history without clipping for clean stills and a photo mode.

**Suggested order:** 1 → 10a/b → 2 → 3 → 5 → 4 → 7 → 6 → 8 → 9. Items 1, 2, 3 and 5 alone close most of the visible gap in `ferrari-chase.jpg`.
