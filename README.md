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

Map data © OpenStreetMap contributors (ODbL). Trackside layout traced from orthophotos: Spa-Francorchamps © SPW - Service public de Wallonie, ORTHO 2023 (CC BY 4.0); Nürburgring Nordschleife ©GeoBasis-DE / LVermGeoRP (2026), dl-de/by-2-0, http://www.lvermgeo.rlp.de [Daten bearbeitet] (DOP20). Placeholder car: Ferrari 458 Italia model by vicent091036 (CC BY), from the three.js examples. Textures, HDRI and plant models from Poly Haven (CC0).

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

The Ferrari 458 is the `ferrari.glb` car from the [three.js examples](https://threejs.org/examples/#webgl_materials_car), a model by vicent091036; its GT3 roof, wing, aero and wheels are built in `src/car/gt3Kit.ts`.

## Apex Circuit garage additions

These [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) models were optimized, scaled, rigged and adapted for in-game liveries. Handling and cockpit setups are approximations.

- [Audi R8 Lms](https://sketchfab.com/3d-models/18686ee8ea0b493da1ad006185ae5bc7) by [Todor Malakchiev](https://sketchfab.com/todormalakchiev)
- [2018 Nissan GT-R NISMO GT3](https://sketchfab.com/3d-models/7497eb706fc046a2ab39a4af1ea57bb8) by [Dave Love SketchFab](https://sketchfab.com/Tyler_Dave)
- [2024 Ford Mustang GT3](https://sketchfab.com/3d-models/c0d2b1abff39408abff55a0a51496191) by [Dave Love SketchFab](https://sketchfab.com/Tyler_Dave)
- [Toyota GR GT3](https://sketchfab.com/3d-models/e0dd16fe1f524bab82e237b645c53faa) by [toddeppe](https://sketchfab.com/toddeppe)
- [2015 McLaren 650S GT3](https://sketchfab.com/3d-models/e3e3452c86d74f6aa74a1ba60cfdf19b) by [Dave Love SketchFab](https://sketchfab.com/Tyler_Dave)
- [Mercedes SLS GT3](https://sketchfab.com/3d-models/5ec93bea4816494cbe3e7333bbfca5f6) by [Dave Love SketchFab](https://sketchfab.com/Tyler_Dave)
- [Bentley Gt3](https://sketchfab.com/3d-models/139381df7cf94d3784a38e0cae2f0baf) by [MattDoesBlender](https://sketchfab.com/MattDoesBlender)
- [Porsche 911 GT3](https://sketchfab.com/3d-models/78d5c47ab2554c2592b7e499179a0792) by [ChevroletSS](https://sketchfab.com/ChevroletSS)

## Pit lane credits

[CesiumMan](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CesiumMan) by Cesium, 2017, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Recoloured, animated and fitted with helmets. Team marks remain the property of their respective owners. Historical and modern team pairings, custom liveries and fictional drivers.

- [audi](https://www.sainteloc.com/wp-content/uploads/2022/06/favicon-192.png)
- [mustang](https://www.hauptracingteam.de/files/hrt_theme/public/img/favicon/apple-icon-180x180.png)
- [bmw](https://www.w-racingteam.com/frontend/themes/wrt/assets/favicon/apple-icon-180x180.png)
- [amg](https://getspeed.de/wp-content/uploads/2018/02/getspeed-favicon-66x66.png)
- [porsche](https://www.manthey-racing.com/themes/custom/grounded_manthey/src/images/icons/manthey_logo_icon.png)
- [bentley](https://static.wixstatic.com/media/89553f_f43bcc78a0ba4cdea683b7b898365087~mv2.png/v1/fill/w_207,h_50,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/M-Sport_Logo_White.png)
- [sls](https://www.black-falcon.de/images/favicons/bf-favicon-114x114.png)
- [corvette](https://www.prattmiller.com/wp-content/uploads/2019/05/corvette-racing-logo.png)
- [ferrari](https://afcorse.it/cdn/shop/files/afcorse_300x300.png?v=1685956301)
- [mclaren](https://static.wixstatic.com/media/5605b8_95b3ec5c244043658aa3c079844c9448%7Emv2.png/v1/fill/w_192%2Ch_192%2Clg_1%2Cusm_0.66_1.00_0.01/5605b8_95b3ec5c244043658aa3c079844c9448%7Emv2.png)
- [Grasser Racing Team](https://www.grasser-racing.com/wp-content/uploads/2025/02/GRT_Favicon-150x150.png)
- KCMG uses a custom text badge.

Make logos in the hangar (`public/assets/brands/`) are from [Simple Icons](https://simpleicons.org) (CC0); the brands are trademarks of their owners. The painted replica liveries (`public/liveries/`) were traced from press and race photos and use sponsor logos from Wikimedia Commons and brand media kits; each livery's sources are listed in `work/liveries/<key>/notes.md`.
