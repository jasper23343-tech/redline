#!/usr/bin/env bash
# Web-size the small Poly Haven models (raw in data/raw/ph) into public/assets/opt/*.glb.
# Trees are NOT simplified (simplification destroys the needle geometry): bake them to impostors instead with
# tools/bake/index.html (served by `npm run dev`) + tools/bake/save_server.py, then convert to WebP.
set -e
for id in shrub_01 shrub_02 shrub_03 shrub_04 fern_02 grass_medium_01 grass_medium_02 dandelion_01 celandine_01 nettle_plant moss_01 rock_moss_set_01 rock_moss_set_02 boulder_01 tree_stump_01 dead_tree_trunk dry_branches_medium_01; do
  npx gltf-transform optimize "data/raw/ph/$id/${id}_1k.gltf" "public/assets/opt/$id.glb" \
    --compress meshopt --texture-compress webp --texture-size 1024 --simplify true --simplify-ratio 0.5 --simplify-error 0.002
done
