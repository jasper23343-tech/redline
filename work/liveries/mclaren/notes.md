# mclaren notes
Car painted: Garage 59 McLaren 720S GT3 Evo, Gulf/ROFGO livery, #159 (GT World Challenge Europe, photographed 2024 Nuerburgring). Same scheme debuted on the 2023 Pro car (#188), per Garage 59 X post https://x.com/Garage_59/status/1643912428076388352 .
Refs (CC BY-SA, Wikimedia Commons, user-provided photographer credit on file pages):
- https://commons.wikimedia.org/wiki/File:GT_World_Challenge_Europe_2024_N%C3%BCrburg_Nr._159_Gamble,_Goethe,_MacDonald_(1).jpg  -> refs/full1.jpg (left side, high angle)
- https://commons.wikimedia.org/wiki/File:GT_World_Challenge_Europe_2024_N%C3%BCrburg_Nr._159_Gamble,_Goethe,_MacDonald_(2).jpg -> refs/full2.jpg (right front 3/4)
Only these two #159 photos were obtainable (racingsportscars.com blocks hotlinking, X needs login).

Logos: logos/Gulf_logo.png (https://commons.wikimedia.org/wiki/File:Gulf_logo.png), logos/Gulf_Oil_logo.png, logos/TAG_Heuer_logo.svg (downloaded, TAG one unused; TAG/Venture/ROFGO/bulldog/MOUSE/aws marks on the sides are taken from the photo itself).
Method: compose.py (run `python -I compose.py` in this folder) writes livery.png. Left side = photo 1 TPS-warped to the template (warp.py) and palette-quantised (pal.py) to flat albedo colours; right side = mirrored left with logo rectangles pasted unmirrored; top/front/rear drawn procedurally (procedural blue line-art pattern in patgen.py, orange roof/cowl/swooshes, Gulf roundels from the real logo, drawn #159 plates).
Guesses (no photo of these): rear face, roof/engine-cover layout beyond what photo 1 shows, hood text left of "ESTATES" (cut off in the photo).
