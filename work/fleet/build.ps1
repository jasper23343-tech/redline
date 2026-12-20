param([string[]]$cars)
foreach($c in $cars){
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' -b -t 5 --python-exit-code 1 -P work/fleet/build.py -- $c *> "work/fleet/$c.log"
if($LASTEXITCODE -eq 0){
& node_modules/.bin/gltf-transform.cmd optimize "work/cars/$c.raw.glb" "public/models/$c.glb" --compress meshopt --texture-compress webp --texture-size 1024 --simplify false --flatten false --join false *>> "work/fleet/$c.log"
}
}
