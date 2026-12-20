#!/usr/bin/env bash
# Rebuild the web-ready GT3 car models.  Usage: tools/cars/build_cars.sh [id ...]   (default: every car in config.py)
#   1. Blender: import, orient/scale to the game contract, debadge, simplify -> work/cars/<id>.raw.glb + <id>.meta.json
#   2. gltf-transform optimize (meshopt, WebP <= 1024px, no simplify) -> public/models/<id>.glb
#   3. Blender: render check images work/cars/<id>_front.png / _rear.png from the optimised file
#   4. finalize.py: merge meta + file sizes into public/models/cars.json
set -e
cd "$(dirname "$0")/../.."
BLENDER="${BLENDER:-C:/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
IDS=("$@")
[ ${#IDS[@]} -eq 0 ] && IDS=(porsche amg huracan mclaren bmw ferrari296 corvette)
mkdir -p work/cars public/models
for id in "${IDS[@]}"; do
  echo "== $id"
  "$BLENDER" -b -P tools/cars/build_cars.py -- build "$id" 2>&1 | grep -E "^\[cars\]|Error|Traceback" || true
  [ -f "work/cars/$id.raw.glb" ] || { echo "build failed for $id"; exit 1; }
  npx --yes gltf-transform optimize "work/cars/$id.raw.glb" "public/models/$id.glb" \
    --compress meshopt --texture-compress webp --texture-size 1024 --simplify false --flatten false --join false 2>&1 | tail -3
  "$BLENDER" -b -P tools/cars/build_cars.py -- render "$id" 2>&1 | grep -E "^\[cars\]|Error|Traceback" || true
done
python tools/cars/finalize.py
