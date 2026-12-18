# Redline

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
