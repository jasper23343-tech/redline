# Graph Report - redline  (2026-12-19)

## Corpus Check
- 144 files · ~305,755 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 44 file(s) not represented in the graph (top: .glb 32, .bin 6, .hdr 2)

## Summary
- 4360 nodes · 12190 edges · 241 communities (200 shown, 41 thin omitted)
- Extraction: 85% EXTRACTED · 15% INFERRED · 0% AMBIGUOUS · INFERRED: 1875 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1ee0232d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ha
- draco_wasm_wrapper.js
- index-DrEmplcX.js
- ki
- steer-test.mjs
- Ka
- main.ts
- build_world.py
- build_cars.py
- Post.ts
- draco_decoder.js
- Cockpit.ts
- env/index.ts
- models
- Vehicle.ts
- c
- env/photo.ts
- furniture.ts
- Vc
- package.json
- deploy.yml
- Ka
- track/photo.ts
- PlayerCar
- TreeAtlas.ts
- Terrain.ts
- Forest.ts
- Vehicle
- ce
- model.ts
- ma
- MeshBuilder
- livery.ts
- TrackData
- veg.ts
- ha
- track/index.ts
- Ka
- copy
- ExceptionInfo
- Dressing.ts
- cockpit/textures.ts
- abort
- h
- KeyboardInput
- compilerOptions
- f
- main
- main.ts
- Redline — progress
- Mirror.ts
- callRuntimeCallbacks
- scale
- front.ts
- os
- draco_wasm_wrapper-DxJM36Ib.js
- textures
- Apex Circuit
- racing-line.mjs
- meshopt.d.ts
- capture-cards.js
- asphalt_track
- bark_brown_02
- brushed_concrete
- concrete_wall_008
- dirt
- Pa
- forest_leaves_02
- gravel_road
- leafy_grass
- metal_plate
- mossy_rock
- pine_bark
- rock_face
- roof_slates_02
- sparse_grass
- white_plaster_rough_01
- worn_asphalt
- emscripten_realloc_buffer
- intArrayFromString
- update
- optimize_models.sh
- MeshoptSimplifier
- e
- render
- draco_decoder-fzg4nYZr.js
- dist-spa/draco/draco_decoder.js
- vv
- ma
- constructor
- getDependency
- g
- draco_wasm_wrapper-fZCQGLGb.js
- U
- gk
- Wa
- CarAudio
- _d
- substep
- copy
- load
- lerpArr
- updateWorldMatrix
- getValueSize
- setHSL
- rn
- fromScene
- getPoint
- Pa
- models
- Model.ts
- ExceptionInfo
- CS
- ExceptionInfo
- abort
- O
- A
- abort
- A
- A
- t
- c
- t3
- impostors
- impostors
- lg
- Buildings.ts
- e6
- ty
- a
- o5
- updateHUD
- json
- distanceToPoint
- iI
- Tn
- beige_wall_001
- ey
- textures
- callRuntimeCallbacks
- Heightfield
- at
- buildings.py
- sn
- interpolate_
- gy
- callRuntimeCallbacks
- updateProjectionMatrix
- r_
- dist-spa/assets/manifest.json
- blue_metal_plate
- applyOutline
- probe.mjs
- h1
- brick_wall_001
- emscripten_realloc_buffer
- intArrayFromString
- printChar
- af
- CreateFromMorphTargetSequence
- castle_brick_07
- clay_roof_tiles_02
- e4
- concrete_wall_006
- sv
- translateOnAxis
- aerial_grass_rock
- asphalt_track
- bark_brown_02
- concrete_wall_008
- dirt
- forest_leaves_02
- gravel_road
- leafy_grass
- metal_plate
- mossy_rock
- pine_bark
- road_damaged
- rock_face
- roof_slates_02
- sparse_grass
- white_plaster_rough_01
- worn_asphalt
- emscripten_realloc_buffer
- intArrayFromString
- corrugated_iron_02
- forest_ground_04
- concreteK
- determinantAffine
- e7
- _getShaderStage
- getObjectByProperty
- ringLookup
- ay
- _addNodeRef
- apronAtK
- bilinear
- commit
- compose
- convertSRGBToLinear
- cross
- distanceTo
- distBeyondBarrier
- dropSteer
- estimateTris
- extinction
- extractRotation
- force
- fromHalfFloat
- getNormalMatrix
- getViewBounds
- setFromCoplanarPoints
- setFromCylindrical
- setFromSpherical
- setHudVisible
- setInterior
- y0
- updateMatrices
- px
- applyMatrix4
- raycast
- data.ts
- H
- rig.js
- build_cars.sh script
- bind
- painted_plaster_wall
- Scenery textures to download (awaiting approval)
- red_brick_03
- roof_slates_03
- stone_wall
- weathered_planks
- computeBoundingBox
- capture.js
- clone
- W
- bM
- hy
- n

## God Nodes (most connected - your core abstractions)
1. `ma()` - 273 edges
2. `ha()` - 235 edges
3. `ha()` - 234 edges
4. `oa()` - 179 edges
5. `ja()` - 145 edges
6. `ja()` - 144 edges
7. `b()` - 132 edges
8. `Pa()` - 124 edges
9. `constructor()` - 121 edges
10. `v()` - 107 edges

## Surprising Connections (you probably didn't know these)
- `Tyre smoke, spray, grass and sparks (2026-12-19, uncommitted)` --references--> `PlayerCar`  [INFERRED]
  work/progress.md → src/car/index.ts
- `Weather, optimal racing line, pit lane (2026-12-18, uncommitted)` --references--> `RainFx`  [INFERRED]
  work/progress.md → src/gfx/Weather.ts
- `Thunderstorm, puddle reflections, night lights (2026-12-19, uncommitted)` --references--> `Lightning`  [INFERRED]
  work/progress.md → src/gfx/Weather.ts
- `Thunderstorm, puddle reflections, night lights (2026-12-19, uncommitted)` --references--> `Thunder`  [INFERRED]
  work/progress.md → src/gfx/Weather.ts
- `Tyre smoke, spray, grass and sparks (2026-12-19, uncommitted)` --references--> `TyreFx`  [INFERRED]
  work/progress.md → src/gfx/TyreFx.ts

## Import Cycles
- None detected.

## Communities (241 total, 41 thin omitted)

### Community 0 - "ha"
Cohesion: 0.05
Nodes (68): ha(), Ae(), ah(), $b(), bg(), bi(), Ce(), ch() (+60 more)

### Community 1 - "draco_wasm_wrapper.js"
Cohesion: 0.09
Nodes (35): ag(), Bf(), de(), $h(), kc(), mh(), ne(), Ph() (+27 more)

### Community 2 - "index-DrEmplcX.js"
Cohesion: 0.01
Nodes (5): computeBoneTexture(), getInterpolatedAttribute(), getNormal(), setFromArrayCamera(), setMorphAt()

### Community 3 - "ki"
Cohesion: 0.25
Nodes (23): ac(), bc(), $c(), cc(), ei(), Ga(), he(), Hh() (+15 more)

### Community 4 - "steer-test.mjs"
Cohesion: 0.22
Nodes (24): exitTest(), f(), _f, grassTest(), inp(), isBad(), kerbTest(), launchAt() (+16 more)

### Community 5 - "Ka"
Cohesion: 0.12
Nodes (30): Ab(), Be(), Cb(), Dc(), di(), fg(), hg(), Ig() (+22 more)

### Community 6 - "main.ts"
Cohesion: 0.05
Nodes (50): ABS_DEFAULT, TC_DEFAULT, CarTelemetry, decode(), encode(), Ghost, _p, _p2 (+42 more)

### Community 7 - "build_world.py"
Cohesion: 0.17
Nodes (13): crossings(), fill(), lc_at(), rings_from(), road_height(), roll(), seg_intersect(), to_latlon() (+5 more)

### Community 8 - "build_cars.py"
Cohesion: 0.14
Nodes (22): apply_matrix(), build(), hubs_from(), world_verts(), classify(), decimate(), eye_points(), islands() (+14 more)

### Community 9 - "Post.ts"
Cohesion: 0.07
Nodes (12): AAMode, GodRaysPass, GRADE, GradeOutputPass, GradeShader, PostFX, _size, _v (+4 more)

### Community 10 - "draco_decoder.js"
Cohesion: 0.08
Nodes (24): AttributeOctahedronTransform(), AttributeQuantizationTransform(), AttributeTransformData(), castObject(), Decoder(), DecoderBuffer(), destroy(), DracoFloat32Array() (+16 more)

### Community 11 - "Cockpit.ts"
Cohesion: 0.13
Nodes (38): Cockpit, CockpitMaterials, AddOpts, along(), at(), atY(), band(), Batch (+30 more)

### Community 12 - "env/index.ts"
Cohesion: 0.14
Nodes (9): HdriInfo, lum(), meanSkyLum(), SunLighting, SkyDome, SkyModel, sunDirection(), WeatherLook (+1 more)

### Community 13 - "models"
Cohesion: 0.08
Nodes (23): hdris, kloppenheim_06, kloppenheim_06_puresky, license, models, boulder_01, celandine_01, dandelion_01 (+15 more)

### Community 14 - "Vehicle.ts"
Cohesion: 0.04
Nodes (63): carById(), CARS, CarStats, carStats(), saveCar(), selectedCar(), SpecDelta, torqueAt() (+55 more)

### Community 15 - "c"
Cohesion: 0.10
Nodes (31): c(), ag(), Bf(), Cg(), Df(), Hd(), hg(), Ig() (+23 more)

### Community 16 - "env/photo.ts"
Cohesion: 0.15
Nodes (23): assetUrl(), bitmapPixels(), bitmapTexture(), ImpostorFiles, loadBitmap(), loadGLB(), loadHDR(), loadJSON() (+15 more)

### Community 17 - "furniture.ts"
Cohesion: 0.11
Nodes (25): Cell, GrassField, boxBlurWrap(), buildSignAtlas(), canvasToDilated(), createTrackTextures(), dataTex(), fbm() (+17 more)

### Community 18 - "Vc"
Cohesion: 0.22
Nodes (26): Ba(), Ca(), Eb(), Eg(), Hc(), ic(), If(), jc() (+18 more)

### Community 19 - "package.json"
Cohesion: 0.07
Nodes (30): author, dependencies, @fontsource/barlow-semi-condensed@^5.3.1, @fontsource-variable/inter@^5.3.2, three@^0.187.0, description, devDependencies, @gltf-transform/cli@^4.5.1 (+22 more)

### Community 20 - "deploy.yml"
Cohesion: 0.07
Nodes (30): runs-on, steps, concurrency, cancel-in-progress, group, environment, needs, runs-on (+22 more)

### Community 21 - "Ka"
Cohesion: 0.17
Nodes (47): $a(), Aa(), Ad(), ai(), Bd(), Cd(), Cf(), $d() (+39 more)

### Community 22 - "track/photo.ts"
Cohesion: 0.10
Nodes (31): createMaterials(), inject(), MAX_DECALS, TrackMaterials, arrayTexture(), buildPhotoLayerSet(), decode(), dummyArray() (+23 more)

### Community 23 - "PlayerCar"
Cohesion: 0.09
Nodes (7): CameraRig, clamp(), ease(), Lcd, PlayerCar, CarTelemetryEx, TyreFx

### Community 24 - "TreeAtlas.ts"
Cohesion: 0.24
Nodes (14): clamp255(), fbm(), getNoiseTexture(), normalize(), rng(), smooth(), buildTreeAtlas(), CELLS (+6 more)

### Community 25 - "Terrain.ts"
Cohesion: 0.15
Nodes (11): PALETTE, valueNoise2(), NOISE_GLSL, TerrainPhoto, computeCanopy(), makeTemplate(), ss(), STRIDES (+3 more)

### Community 26 - "Forest.ts"
Cohesion: 0.13
Nodes (16): hash2(), Landcover, buildForest(), canopyCovers(), cardPlacer(), Chunk, edgeUndergrowth(), Forest (+8 more)

### Community 27 - "Vehicle"
Cohesion: 0.18
Nodes (4): projectTrack(), clamp(), smooth01(), Vehicle

### Community 28 - "ce"
Cohesion: 0.12
Nodes (32): c(), Ah(), Cc(), ce(), Cg(), Ch(), Fa(), Fb() (+24 more)

### Community 29 - "model.ts"
Cohesion: 0.07
Nodes (30): Chunk, CHUNK_SAMPLES, _p, RING_BLEND, RINGS, SlowCorner, smooth01(), wrapDiff() (+22 more)

### Community 30 - "ma"
Cohesion: 0.04
Nodes (76): ma(), Ae(), Ai(), Be(), Bf(), bi(), Cb(), cf() (+68 more)

### Community 31 - "MeshBuilder"
Cohesion: 0.12
Nodes (13): armcoPostGeometry(), BarrierPt, BEAM, buildRailGeometry(), _c, _p, PROFILE, PROFILE_N (+5 more)

### Community 32 - "livery.ts"
Cohesion: 0.10
Nodes (35): BANNER_FRAG_COLOR, BANNER_FRAG_DECL, BannerShape, decal(), fitText(), hex(), Livery, LIVERY_FRAG_COLOR (+27 more)

### Community 33 - "TrackData"
Cohesion: 0.10
Nodes (20): bad(), brakeTest(), buildProfile(), f(), findStraight(), gradeAt(), inp(), lapTest() (+12 more)

### Community 34 - "veg.ts"
Cohesion: 0.11
Nodes (22): SharedUniforms, PhotoAsset, bake(), Cell, floatAttr(), instanced(), Kind, KINDS (+14 more)

### Community 35 - "ha"
Cohesion: 0.06
Nodes (69): li(), ui(), b(), ha(), Ae(), ah(), $b(), Ba() (+61 more)

### Community 36 - "track/index.ts"
Cohesion: 0.07
Nodes (53): circuitOf(), barrierPoints(), buildPosts(), railRuns(), BridgeRun, buildOverBridges(), buildTrackBridges(), _c (+45 more)

### Community 37 - "Ka"
Cohesion: 0.14
Nodes (45): $a(), Aa(), Ad(), ai(), Bd(), Cd(), Cf(), $d() (+37 more)

### Community 38 - "copy"
Cohesion: 0.15
Nodes (13): addGroup(), bF(), copy(), _f(), fromEquirectangularTexture(), gf(), hf(), mF() (+5 more)

### Community 40 - "Dressing.ts"
Cohesion: 0.22
Nodes (9): Manifest, CAP, Cls, DressingModel, Group, loadDressingModels(), simplified(), Spec (+1 more)

### Community 41 - "cockpit/textures.ts"
Cohesion: 0.17
Nodes (19): brushedTextures(), canvas(), heightToNormal(), PANEL, PANEL_BUTTONS, PanelButton, panelFaceTexture(), rnd() (+11 more)

### Community 42 - "abort"
Cohesion: 0.17
Nodes (16): abort(), addOnInit(), addRunDependency(), assert(), createWasm(), instantiateArrayBuffer(), instantiateAsync(), receiveInstance() (+8 more)

### Community 44 - "KeyboardInput"
Cohesion: 0.11
Nodes (11): ACTIONS, BRAKE, CarAction, isTyping(), KeyboardInput, LEFT, PREVENT, RAMP (+3 more)

### Community 45 - "compilerOptions"
Cohesion: 0.14
Nodes (13): compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals, noUnusedParameters (+5 more)

### Community 46 - "f"
Cohesion: 0.10
Nodes (31): de(), Fa(), $h(), Lg(), ne(), Yh(), y(), B() (+23 more)

### Community 47 - "main"
Cohesion: 0.12
Nodes (6): LapTimer, main(), ctx, fmtTime(), UI, sectorSplits()

### Community 49 - "main.ts"
Cohesion: 0.05
Nodes (51): three, AA_MODES, aaMode(), budget(), DEFAULT_SETTINGS, loadSettings(), Quality, saveSettings() (+43 more)

### Community 50 - "Redline — progress"
Cohesion: 0.11
Nodes (17): PitLane, Apex Circuit front end + modes (2026-12-18), Building photo textures, per-circuit clearance, ground patch fix (2026-12-19, uncommitted), Car choice (2026-12-19, uncommitted), First playtest feedback (2026-12-17), Milestone 1: Nordschleife (in progress, 2026-12-17), Monza, third circuit (2026-12-19, uncommitted), Next (+9 more)

### Community 51 - "Mirror.ts"
Cohesion: 0.05
Nodes (48): _e, _fwd, LookState, _m, _proj, _q, _q2, _up (+40 more)

### Community 52 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 53 - "scale"
Cohesion: 0.25
Nodes (8): i_(), iridescenceThicknessRange(), multiply(), multiplyMatrices(), multiplyQuaternions(), premultiply(), rotate(), wt()

### Community 54 - "front.ts"
Cohesion: 0.05
Nodes (38): Car, CarId, recordKey(), modeById(), ModeDef, levelOf(), recordsFor(), SessionResult (+30 more)

### Community 55 - "os"
Cohesion: 0.19
Nodes (7): smooth(), pix(), get(), save(), tile(), config(), track_id()

### Community 56 - "draco_wasm_wrapper-DxJM36Ib.js"
Cohesion: 0.13
Nodes (25): A(), ba(), e(), C(), D(), E(), f(), G() (+17 more)

### Community 57 - "textures"
Cohesion: 0.15
Nodes (13): arm, diff, nor_gl, arm, diff, nor_gl, textures, aerial_grass_rock (+5 more)

### Community 58 - "Apex Circuit"
Cohesion: 0.33
Nodes (5): Apex Circuit, Car models, Controls, Run, Track data

### Community 59 - "racing-line.mjs"
Cohesion: 0.07
Nodes (24): OUT, DIRS, a, args, check, CREST, cx, cz (+16 more)

### Community 61 - "capture-cards.js"
Cohesion: 0.70
Nodes (4): place(), preview(), render(), run()

### Community 62 - "asphalt_track"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, asphalt_track

### Community 63 - "bark_brown_02"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, bark_brown_02

### Community 64 - "brushed_concrete"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, brushed_concrete

### Community 65 - "concrete_wall_008"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, concrete_wall_008

### Community 66 - "dirt"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, dirt

### Community 67 - "Pa"
Cohesion: 0.19
Nodes (35): A(), B(), $a(), Aa(), ab(), Ac(), Af(), Ba() (+27 more)

### Community 68 - "forest_leaves_02"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, forest_leaves_02

### Community 69 - "gravel_road"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, gravel_road

### Community 70 - "leafy_grass"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, leafy_grass

### Community 71 - "metal_plate"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, metal_plate

### Community 72 - "mossy_rock"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, mossy_rock

### Community 73 - "pine_bark"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, pine_bark

### Community 75 - "rock_face"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, rock_face

### Community 76 - "roof_slates_02"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, roof_slates_02

### Community 77 - "sparse_grass"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, sparse_grass

### Community 78 - "white_plaster_rough_01"
Cohesion: 0.50
Nodes (4): white_plaster_rough_01, arm, diff, nor_gl

### Community 79 - "worn_asphalt"
Cohesion: 0.50
Nodes (4): worn_asphalt, arm, diff, nor_gl

### Community 80 - "emscripten_realloc_buffer"
Cohesion: 0.50
Nodes (4): emscripten_realloc_buffer(), _emscripten_resize_heap(), getHeapMax(), updateMemoryViews()

### Community 81 - "intArrayFromString"
Cohesion: 0.50
Nodes (4): ensureString(), intArrayFromString(), lengthBytesUTF8(), stringToUTF8Array()

### Community 82 - "update"
Cohesion: 0.06
Nodes (46): si(), add(), attach(), bank(), burst(), clear(), completeLap(), connect() (+38 more)

### Community 86 - "e"
Cohesion: 0.20
Nodes (37): Be(), Db(), Dc(), Eb(), gb(), Gc(), Hc(), If() (+29 more)

### Community 87 - "render"
Cohesion: 0.08
Nodes (44): activate(), adjust(), bindRows(), bR(), card(), circuitPicker(), CR(), cycle() (+36 more)

### Community 88 - "draco_decoder-fzg4nYZr.js"
Cohesion: 0.08
Nodes (22): AttributeOctahedronTransform(), AttributeQuantizationTransform(), AttributeTransformData(), castObject(), Decoder(), DecoderBuffer(), destroy(), DracoFloat32Array() (+14 more)

### Community 89 - "dist-spa/draco/draco_decoder.js"
Cohesion: 0.08
Nodes (24): AttributeOctahedronTransform(), AttributeQuantizationTransform(), AttributeTransformData(), castObject(), Decoder(), DecoderBuffer(), destroy(), DracoFloat32Array() (+16 more)

### Community 90 - "vv"
Cohesion: 0.06
Nodes (37): av(), aw(), box(), cC(), C(), ev(), a(), o() (+29 more)

### Community 91 - "ma"
Cohesion: 0.14
Nodes (42): Ab(), ac(), Bb(), bc(), $c(), Cb(), cc(), ei() (+34 more)

### Community 92 - "constructor"
Cohesion: 0.06
Nodes (27): addRun(), ak(), b1(), bx(), constructor(), ee(), L(), R() (+19 more)

### Community 93 - "getDependency"
Cohesion: 0.07
Nodes (37): _9(), _applyTexData(), assignTexture(), _assignVertexColorSpace(), createDataTexture(), _createGeometry(), createNodeAttachment(), createUniqueName() (+29 more)

### Community 94 - "g"
Cohesion: 0.15
Nodes (42): l(), Aj(), Ca(), Dh(), dj(), Fd(), Fj(), gf() (+34 more)

### Community 95 - "draco_wasm_wrapper-fZCQGLGb.js"
Cohesion: 0.11
Nodes (25): B(), C(), D(), E(), f(), e(), G(), H() (+17 more)

### Community 96 - "U"
Cohesion: 0.14
Nodes (37): calculateInverses(), computeLineDistances(), fromJSON(), init(), toNonIndexed(), U(), y(), A() (+29 more)

### Community 97 - "gk"
Cohesion: 0.08
Nodes (34): aE(), aO(), bw(), Cb(), cE(), cO(), eC(), eT() (+26 more)

### Community 98 - "Wa"
Cohesion: 0.17
Nodes (35): ad(), _b(), Bc(), $c(), cd(), Db(), Ea(), Ec() (+27 more)

### Community 99 - "CarAudio"
Cohesion: 0.24
Nodes (3): CarAudio, clamp01(), isEx()

### Community 100 - "_d"
Cohesion: 0.10
Nodes (31): ad(), bd(), cd(), _d(), dd(), ed(), EE(), Eu() (+23 more)

### Community 101 - "substep"
Cohesion: 0.11
Nodes (30): bj(), wj(), yj(), applyImpulse(), autoGearbox(), blank(), collideBarriers(), collideGround() (+22 more)

### Community 103 - "copy"
Cohesion: 0.11
Nodes (26): absarc(), absellipse(), arc(), computeTangents(), computeVertexNormals(), ellipse(), expandByObject(), expandByPoint() (+18 more)

### Community 104 - "load"
Cohesion: 0.05
Nodes (39): applyMaster(), bakeToCarSpace(), bS(), bt(), build(), buildStandIn(), dS(), E2() (+31 more)

### Community 106 - "lerpArr"
Cohesion: 0.13
Nodes (25): apron(), bankDeg(), barrierOffset(), centerAt(), centerY(), curvature(), frameAt(), halfWidth() (+17 more)

### Community 107 - "updateWorldMatrix"
Cohesion: 0.29
Nodes (7): getWorldDirection(), getWorldPosition(), getWorldQuaternion(), getWorldScale(), localToWorld(), updateWorldMatrix(), worldToLocal()

### Community 108 - "getValueSize"
Cohesion: 0.08
Nodes (24): b9(), containsPoint(), _createAnimationTracks(), _createCubicSplineTrackInterpolant(), g9(), _getArrayFromAccessor(), getBarycoord(), getInterpolation() (+16 more)

### Community 110 - "setHSL"
Cohesion: 0.07
Nodes (28): aN(), bN(), cf(), cn(), convertLinearToSRGB(), copyLinearToSRGB(), df(), eN() (+20 more)

### Community 111 - "rn"
Cohesion: 0.11
Nodes (13): a_(), c(), s(), c_(), rn(), Cv(), dg(), fg() (+5 more)

### Community 112 - "fromScene"
Cohesion: 0.13
Nodes (19): _allocateTarget(), _applyPMREM(), _blur(), compileCubemapShader(), compileEquirectangularShader(), _compileMaterial(), e_(), eg() (+11 more)

### Community 113 - "getPoint"
Cohesion: 0.14
Nodes (19): computeFrenetFrames(), cu(), ef(), extractPoints(), getCurveLengths(), getLength(), getLengths(), getPoint() (+11 more)

### Community 114 - "Pa"
Cohesion: 0.18
Nodes (43): bb(), Bg(), $d(), dc(), ef(), Eh(), fc(), gc() (+35 more)

### Community 115 - "models"
Cohesion: 0.11
Nodes (18): models, boulder_01, celandine_01, dandelion_01, dead_tree_trunk, dry_branches_medium_01, fern_02, grass_medium_01 (+10 more)

### Community 116 - "Model.ts"
Cohesion: 0.10
Nodes (19): CabinBox, CabinCut, cabinCutMask(), cabinFaceMask(), DEFAULT_CABIN_BOX, INNER_CABIN_BOX, DEFAULT_LIVERY, LIVERIES (+11 more)

### Community 118 - "CS"
Cohesion: 0.12
Nodes (17): _8(), applySettings(), b8(), CS(), e5(), fb(), h8(), ix() (+9 more)

### Community 120 - "abort"
Cohesion: 0.17
Nodes (16): abort(), addOnInit(), addRunDependency(), assert(), createWasm(), instantiateArrayBuffer(), instantiateAsync(), receiveInstance() (+8 more)

### Community 123 - "abort"
Cohesion: 0.17
Nodes (16): abort(), addOnInit(), addRunDependency(), assert(), createWasm(), instantiateArrayBuffer(), instantiateAsync(), receiveInstance() (+8 more)

### Community 126 - "t"
Cohesion: 0.14
Nodes (15): c(), decodePrimitive(), draw(), e0(), em(), Ep(), hardTop(), np() (+7 more)

### Community 127 - "c"
Cohesion: 0.14
Nodes (21): c(), Bb(), bh(), Cg(), Df(), Dg(), Hd(), Id() (+13 more)

### Community 128 - "t3"
Cohesion: 0.22
Nodes (13): _4(), b4(), c4(), e3(), g4(), h4(), S4(), T2() (+5 more)

### Community 129 - "impostors"
Cohesion: 0.15
Nodes (13): albedo, meta, normal, albedo, meta, normal, impostors, broadleaf (+5 more)

### Community 130 - "impostors"
Cohesion: 0.15
Nodes (13): albedo, meta, normal, albedo, meta, normal, impostors, broadleaf (+5 more)

### Community 131 - "lg"
Cohesion: 0.26
Nodes (9): lg(), h(), l(), m(), p(), s(), u(), v() (+1 more)

### Community 132 - "Buildings.ts"
Cohesion: 0.15
Nodes (15): addBuilding(), addDoor(), addGrandstand(), Builder, CLS, col(), minRect(), OLD_ROOFS (+7 more)

### Community 133 - "e6"
Cohesion: 0.20
Nodes (11): _3(), C3(), e6(), g3(), h3(), m3(), p3(), t6() (+3 more)

### Community 134 - "ty"
Cohesion: 0.27
Nodes (10): cg(), m(), ty(), a(), i(), n(), o(), r() (+2 more)

### Community 135 - "a"
Cohesion: 0.27
Nodes (9): a(), A(), ne(), O(), R(), re(), te(), z() (+1 more)

### Community 136 - "o5"
Cohesion: 0.24
Nodes (10): a5(), c5(), i5(), l5(), n5(), o5(), r3(), r5() (+2 more)

### Community 137 - "updateHUD"
Cohesion: 0.24
Nodes (10): buildTicks(), bz(), drawMap(), hz(), setCls(), setSession(), setText(), updateHUD() (+2 more)

### Community 139 - "distanceToPoint"
Cohesion: 0.22
Nodes (10): clampPoint(), distanceSqToPoint(), distanceToPoint(), distanceToSphere(), intersectLine(), intersectsLine(), intersectsObject(), intersectsSphere() (+2 more)

### Community 140 - "iI"
Cohesion: 0.12
Nodes (21): aI(), cage(), CP(), dash(), doors(), fF(), floorAndTunnel(), iF() (+13 more)

### Community 141 - "Tn"
Cohesion: 0.24
Nodes (10): bn(), cn(), En(), ln(), Tn(), un(), wn(), xn() (+2 more)

### Community 142 - "beige_wall_001"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, beige_wall_001

### Community 143 - "ey"
Cohesion: 0.39
Nodes (8): ey(), c(), d(), f(), l(), o(), s(), u()

### Community 144 - "textures"
Cohesion: 0.22
Nodes (9): arm, diff, nor_gl, arm, diff, nor_gl, textures, brushed_concrete (+1 more)

### Community 145 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 146 - "Heightfield"
Cohesion: 0.14
Nodes (7): site(), Heightfield, RoadRec, Dressing, placeDressing(), Roads, buildApron()

### Community 147 - "at"
Cohesion: 0.25
Nodes (8): at(), distanceToPlane(), intersectBox(), intersectPlane(), intersectsBox(), intersectSphere(), intersectTriangle(), recast()

### Community 148 - "buildings.py"
Cohesion: 0.24
Nodes (6): build(), h01(), num(), obb(), pick(), wall_tint()

### Community 150 - "sn"
Cohesion: 0.05
Nodes (49): angleTo(), applyMatrix3(), applyNormalMatrix(), Ca(), clamp(), clampLength(), clampScalar(), conjugate() (+41 more)

### Community 151 - "interpolate_"
Cohesion: 0.32
Nodes (8): copySampleValue_(), evaluate(), fp(), getSettings_(), interpolate_(), intervalChanged_(), mp(), pp()

### Community 152 - "gy"
Cohesion: 0.46
Nodes (6): gy(), ae(), ce(), ne(), se(), z()

### Community 153 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 154 - "updateProjectionMatrix"
Cohesion: 0.29
Nodes (7): clearViewOffset(), getFilmHeight(), getFilmWidth(), getFocalLength(), setFocalLength(), setViewOffset(), updateProjectionMatrix()

### Community 155 - "r_"
Cohesion: 0.48
Nodes (7): r_(), a(), c(), i(), l(), o(), s()

### Community 157 - "dist-spa/assets/manifest.json"
Cohesion: 0.33
Nodes (5): hdris, kloppenheim_06, kloppenheim_06_puresky, license, note

### Community 158 - "blue_metal_plate"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, blue_metal_plate

### Community 159 - "applyOutline"
Cohesion: 0.40
Nodes (5): applyOutline(), gx(), hideLoading(), setLoading(), setTrack()

### Community 160 - "probe.mjs"
Cohesion: 0.25
Nodes (4): bbox(), FILE, io, r3()

### Community 162 - "h1"
Cohesion: 0.40
Nodes (5): d0(), g1(), h1(), l0(), v1()

### Community 163 - "brick_wall_001"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, brick_wall_001

### Community 164 - "emscripten_realloc_buffer"
Cohesion: 0.50
Nodes (4): emscripten_realloc_buffer(), _emscripten_resize_heap(), getHeapMax(), updateMemoryViews()

### Community 165 - "intArrayFromString"
Cohesion: 0.50
Nodes (4): ensureString(), intArrayFromString(), lengthBytesUTF8(), stringToUTF8Array()

### Community 166 - "printChar"
Cohesion: 0.50
Nodes (4): _fd_write(), printChar(), UTF8ArrayToString(), UTF8ToString()

### Community 167 - "af"
Cohesion: 0.50
Nodes (4): af(), b5(), rf(), triangulateShape()

### Community 168 - "CreateFromMorphTargetSequence"
Cohesion: 0.50
Nodes (4): ap(), CreateClipsFromMorphTargetSequences(), CreateFromMorphTargetSequence(), ip()

### Community 169 - "castle_brick_07"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, castle_brick_07

### Community 170 - "clay_roof_tiles_02"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, clay_roof_tiles_02

### Community 171 - "e4"
Cohesion: 0.50
Nodes (4): e4(), n3(), t4(), w3()

### Community 172 - "concrete_wall_006"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, concrete_wall_006

### Community 174 - "translateOnAxis"
Cohesion: 0.50
Nodes (4): translateOnAxis(), translateX(), translateY(), translateZ()

### Community 175 - "aerial_grass_rock"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, aerial_grass_rock

### Community 176 - "asphalt_track"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, asphalt_track

### Community 177 - "bark_brown_02"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, bark_brown_02

### Community 178 - "concrete_wall_008"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, concrete_wall_008

### Community 179 - "dirt"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, dirt

### Community 180 - "forest_leaves_02"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, forest_leaves_02

### Community 181 - "gravel_road"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, gravel_road

### Community 182 - "leafy_grass"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, leafy_grass

### Community 183 - "metal_plate"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, metal_plate

### Community 184 - "mossy_rock"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, mossy_rock

### Community 185 - "pine_bark"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, pine_bark

### Community 186 - "road_damaged"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, road_damaged

### Community 187 - "rock_face"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, rock_face

### Community 188 - "roof_slates_02"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, roof_slates_02

### Community 189 - "sparse_grass"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, sparse_grass

### Community 190 - "white_plaster_rough_01"
Cohesion: 0.50
Nodes (4): white_plaster_rough_01, arm, diff, nor_gl

### Community 191 - "worn_asphalt"
Cohesion: 0.50
Nodes (4): worn_asphalt, arm, diff, nor_gl

### Community 192 - "emscripten_realloc_buffer"
Cohesion: 0.50
Nodes (4): emscripten_realloc_buffer(), _emscripten_resize_heap(), getHeapMax(), updateMemoryViews()

### Community 193 - "intArrayFromString"
Cohesion: 0.50
Nodes (4): ensureString(), intArrayFromString(), lengthBytesUTF8(), stringToUTF8Array()

### Community 194 - "corrugated_iron_02"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, corrugated_iron_02

### Community 195 - "forest_ground_04"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, forest_ground_04

### Community 196 - "concreteK"
Cohesion: 0.67
Nodes (3): concreteK(), ringHeight(), ringOffsets()

### Community 197 - "determinantAffine"
Cohesion: 0.67
Nodes (3): decompose(), determinantAffine(), extractBasis()

### Community 198 - "e7"
Cohesion: 0.67
Nodes (3): e7(), extendMaterialParams(), getMaterialType()

### Community 199 - "_getShaderStage"
Cohesion: 0.67
Nodes (3): getFragmentShaderStage(), _getShaderStage(), getVertexShaderStage()

### Community 200 - "getObjectByProperty"
Cohesion: 0.67
Nodes (3): getObjectById(), getObjectByName(), getObjectByProperty()

### Community 201 - "ringLookup"
Cohesion: 0.67
Nodes (3): groundHeight(), ringIndex(), ringLookup()

### Community 202 - "ay"
Cohesion: 0.40
Nodes (5): ay(), iy(), ny(), oy(), sy()

### Community 227 - "px"
Cohesion: 0.67
Nodes (3): dx(), fx(), px()

### Community 228 - "applyMatrix4"
Cohesion: 0.22
Nodes (11): applyAxisAngle(), applyEuler(), applyMatrix4(), applyQuaternion(), coplanarPoint(), lookAt(), rotateOnAxis(), rotateX() (+3 more)

### Community 230 - "raycast"
Cohesion: 0.29
Nodes (8): al(), computeBoundingSphere(), _computeIntersections(), getMatrixAt(), gl(), raycast(), vs(), ys()

### Community 232 - "data.ts"
Cohesion: 0.29
Nodes (8): EnvData, fetchOk(), LandcoverMeta, littleEndianF32(), loadEnvData(), TerrainMeta, DecodedImage, decodePNG()

### Community 234 - "rig.js"
Cohesion: 0.60
Nodes (5): batch(), bench(), settle(), view(), world()

### Community 238 - "bind"
Cohesion: 0.29
Nodes (8): bind(), getValue(), _getValue_unbound(), setOptional(), setValue(), _setValue_unbound(), updateMatrix(), updateMatrixWorld()

### Community 239 - "painted_plaster_wall"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, painted_plaster_wall

### Community 240 - "Scenery textures to download (awaiting approval)"
Cohesion: 0.50
Nodes (3): How they drop in, Not on the list, Scenery textures to download (awaiting approval)

### Community 241 - "red_brick_03"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, red_brick_03

### Community 242 - "roof_slates_03"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, roof_slates_03

### Community 243 - "stone_wall"
Cohesion: 0.50
Nodes (4): arm, diff, nor_gl, stone_wall

### Community 244 - "weathered_planks"
Cohesion: 0.50
Nodes (4): weathered_planks, arm, diff, nor_gl

### Community 245 - "computeBoundingBox"
Cohesion: 0.40
Nodes (5): applyBoneTransform(), center(), computeBoundingBox(), getVertexPosition(), translate()

### Community 249 - "capture.js"
Cohesion: 0.44
Nodes (7): all(), bench(), live(), orbit(), perf(), save(), thumb()

### Community 251 - "clone"
Cohesion: 0.33
Nodes (6): clone(), on(), sn(), on(), St(), vo()

### Community 252 - "W"
Cohesion: 0.50
Nodes (4): Ct(), s_(), vw(), W()

### Community 254 - "bM"
Cohesion: 0.70
Nodes (5): bM(), a(), i(), n(), r()

### Community 255 - "hy"
Cohesion: 0.60
Nodes (4): hy(), D(), T(), w()

### Community 257 - "n"
Cohesion: 0.67
Nodes (4): gn(), hn(), n(), vn()

## Knowledge Gaps
- **1 isolated node(s):** `MeshoptSimplifier`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1181 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **41 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `raycast()` connect `raycast` to `index-DrEmplcX.js`, `Wa`, `Ka`, `Pa`, `Terrain.ts`?**
  _High betweenness centrality (0.260) - this node is a cross-community bridge._
- **Are the 204 inferred relationships involving `ma()` (e.g. with `$a()` and `Ac()`) actually correct?**
  _`ma()` has 204 INFERRED edges - model-reasoned connections that need verification._
- **What connects `MeshoptSimplifier` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `ha` be split into smaller, more focused modules?**
  _Cohesion score 0.051490514905149054 - nodes in this community are weakly interconnected._
- **Why does `ss()` connect `Terrain.ts` to `raycast`?**
  _High betweenness centrality (0.259) - this node is a cross-community bridge._
- **Are the 179 inferred relationships involving `ha()` (e.g. with `intersectsTriangle()` and `ac()`) actually correct?**
  _`ha()` has 179 INFERRED edges - model-reasoned connections that need verification._
- **Should `draco_wasm_wrapper.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0861952861952862 - nodes in this community are weakly interconnected._