# Apex Circuit

A realistic browser racing sim. Milestone 1: the Nürburgring Nordschleife, built from real map and elevation data, driven in first person in a GT3 car.

## Run

```
npm install
npm run dev        # http://localhost:5188
npm run build      # static build in dist/, deployed to GitHub Pages by .github/workflows/deploy.yml
```

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Throttle |
| S / ↓ | Brake |
| A D / ← → | Steer |
| E / Q | Shift up / down (manual) |
| C | Camera (cockpit, bonnet, chase) |
| R | Reset to track |
| H | Hide HUD |
| B, Z / X | Look back, left / right |
| Esc | Pause |

## Track data

`npm run data` rebuilds `public/data/nordschleife/` from raw downloads in `data/raw/` (not committed):

- OpenStreetMap API tiles of the area → `tools/osm_merge.py` → the Nordschleife relation (38566) chained into the lap by `tools/extract_loop.py`
- Terrarium elevation tiles (AWS open data, zoom 14) → `tools/dem.py`
- `tools/build_world.py` writes the centerline (2 m samples, widths, banking, Karussell bowl, kerbs, bridges, corner names), a carved terrain heightmap, a landcover raster, 262k tree positions, buildings and nearby roads.

Map data © OpenStreetMap contributors (ODbL). Placeholder car: Ferrari 458 Italia model by vicent091036 (CC BY), from the three.js examples. Textures, HDRI and plant models from Poly Haven (CC0).

## Car models

The GT3 cars are built from these Sketchfab models. Each was modified for the game: simplified (fewer triangles, merged and renamed meshes, meshopt-compressed by `tools/cars/build_cars.sh`), debadged and recoloured with the game's own liveries. In the game they carry made-up names.

| Model | Author | Licence |
|---|---|---|
| [2024 Porsche 992 GT3 R](https://sketchfab.com/3d-models/2024-porsche-992-gt3-r-b76c9b2ae2d548c3869426eac4ab8a19) | [Dave Love](https://sketchfab.com/Tyler_Dave) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Mercedes-AMG GT3 EVO](https://sketchfab.com/3d-models/mercedes-amg-gt3-evo-458f9b78ab784b82a360f9efa4a8ab67) | [Dave Love](https://sketchfab.com/Tyler_Dave) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [2023 Lamborghini Huracan GT3 EVO2](https://sketchfab.com/3d-models/2023-lamborghini-huracan-gt3-evo2-f8a58f112f544a4f96f2281e0f26eccd) | [Dave Love](https://sketchfab.com/Tyler_Dave) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [2019 McLaren 720S GT3](https://sketchfab.com/3d-models/2019-mclaren-720s-gt3-d5600ac3eed54b808ad3c154ca2c8f69) | [Ddiaz Design](https://sketchfab.com/ddiaz-design) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Corvette (C8.R GT3)](https://sketchfab.com/3d-models/82fe57ca25ee4e09a8b787ed9a2be3c0) | [vecarz](https://sketchfab.com/heynic) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Ferrari 296 GT3](https://sketchfab.com/3d-models/ferrari-296-gt3-wwwvecarzcom-a463226115184535928ec75660c6571f) | [vecarz](https://sketchfab.com/heynic) | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) |
| [2022 BMW M4 GT3](https://sketchfab.com/3d-models/2022-bmw-m4-gt3-61695f14da8d4821beda6f0e376c2f73) | [Ddiaz Design](https://sketchfab.com/ddiaz-design) | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |

The modified BMW model (`public/models/bmw.glb`) is shared under the same licence, CC BY-NC-SA 4.0. The Ferrari and BMW licences do not allow commercial use.
