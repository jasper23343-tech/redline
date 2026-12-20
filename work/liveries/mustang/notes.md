# mustang - HRT Ford Racing Mustang GT3 #64 (GT World Challenge Europe 2026)
Car: Ford Mustang GT3, #64 (Maini/Drouet/Scherer), blue, Allianz Philipp Thode, ROWE, Ford Racing, Ravenol, Pirelli.
Windscreen banner (game-drawn): GT WORLD
Build: `python work/liveries/mustang/compose.py` (needs hood.py, warp_left.py, seg.py run first: warp_left -> seg -> hood -> compose), then `node tools/livery/build.mjs mustang`.
Sources (HRT Haupt Racing Team official press renders, studio shots, used as the art source and warped into the atlas):
- Team/car/event: https://www.fordracing.com/articles/series/road-racing/2026/5/sro-gtwce-monza (page lists car #64, no images could be fetched: akamai access denied)
- Allianz on the blue #64: https://media.hauptracingteam.de/en/detail/item/268.html
- Photos: https://media.hauptracingteam.de/files/media/images/20260402_haupt-racing-team/download/id-20260402_hrt-NN.jpg (01..10, saved as refs/hrt-NN.jpg). hrt-07 = left side (#64), hrt-03 = right 3/4, hrt-09 = high front-left (hood), hrt-05/06 front 3/4.
Method: left side = hrt-07 affine-fit to template wheel centres, background segmented and filled; right side = mirrored with text boxes re-flipped; hood = homography from hrt-09 (Allianz block moved between the game's hood vents); roof/rear/front painted as vectors.
Differs: the HRT photos are of the Ford Racing/Allianz season-launch scheme; Monza race car may carry extra stickers. Roof, rear deck, rear fascia and front fascia are approximated (no orthographic photo). Sponsor details on game-body panels that differ from the real body are slightly shifted.
