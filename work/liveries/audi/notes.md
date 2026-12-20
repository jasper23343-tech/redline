# audi - Saintéloc Racing Audi R8 LMS GT3 Evo II #25 (GT World Challenge Europe 2023, blue/black)
Race number: 25. Windscreen banner (game-drawn): FANATEC (as on the car).
Source (only one usable image exists; the article page has no other car photos):
- https://www.endurance-info.com/auto/article/105992-cinq-tres-beaux-equipages-chez-sainteloc-racing  ->  .../sites/default/files/styles/image_richtext/public/2023-02/Audi%20R8%20LMS%20GT3%202023%20Livery.jpg  (saved refs/src1.jpg, 1920x1097 official 3D render of the car, high front-left view)
- Same image on https://en.endurance-info.com/auto/article/105990-sainteloc-junior-team-between-novelty-and-continuity-2023
- Cross-check of the 2023 car/line-ups: audi-mediacenter.com Spa 2023 release (the Spa 24h #25 wore a one-off silver Auto Union tribute scheme, NOT used).
Method: left side = homography of the door quad (rear intake / door front / sill) from src1.jpg onto the template left view; window glass and headlight pixels removed by nearest fill; rear fenders black; right side = mirror with plate, SAINTéLOC logo, rings and sill-sticker boxes re-flipped so text reads correctly. Hood = homography (4 points) from src1.jpg onto the top view. Roof, rear deck black with Audi rings, wing blue with rings, front and rear faces painted as vectors (no photo shows them).
Build: `python work/liveries/audi/compose.py` (uses warp.py), then `node tools/livery/build.mjs audi`.
Differs: only one view of the real car exists, so the right side, roof, rear, rear fenders, wing and front/rear faces are inferred; the template body is the older R8 shape so decals sit slightly differently from the Evo II body; black parts look silver-grey under the game's gloss/clearcoat.
