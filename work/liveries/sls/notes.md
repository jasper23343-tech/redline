# sls: Black Falcon #9 Mercedes SLS AMG GT3, winner of the 2013 ADAC Zurich 24h Nürburgring

Car: Black Falcon #9 (Bernd Schneider, Jeroen Bleekemolen, Nicki Thiim, Sean Edwards), overall winner of the
41st 24h Nürburgring, 19-20 May 2013. White, red front band from the lower front over the fender crests to the
doors (solid lower edge, halftone fade toward the hood), red rear-shoulder band to the tail lights, yellow
Deutsche Post centre band (hood, roof, rear deck), porta! on hood and doors, ADAC Zurich number boards,
BLACK FALCON on the nose, black-falcon.com sill. Windscreen banner on the car: GRAN TURISMO (THE REAL DRIVING
SIMULATOR). Race number: 9.

## Files
- `make_livery.py`: writes `livery.png` (all geometry in livery-space metres, see the comments).
- `extract_wordmark.py`: rectifies the BLACK FALCON nose lettering from the Techno Classica photo into
  `art/bf_wordmark.png`; the falcon comes from the team's own falcon mark (`logos/bf-favicon-114.png`).
  Run: `python -I extract_wordmark.py 0.5 art/bf_wordmark_raw.png 0.6 clean`.
- `render_logos.mjs`: renders the SVG logos to `art/*.png` (run from the repo root: `node work/liveries/sls/render_logos.mjs`).
- `probe.py`: debug atlas (top view striped by z, front/rear by y) used to find which view the nose and rear
  deck show (`probe-front.png`, `probe-rear.png`). Finding: the panel between the hood shut line and the grille,
  and the rear deck between the rear window and the third brake light, are top-view surfaces.
- `grid.py`, `logosheet.py`: measuring and logo contact-sheet helpers.

## Photos (refs/)
- `essen2013-front34-left.jpg`: the winning car at Motorshow Essen, 30 Nov 2013. Axel Schwenke, CC BY-SA 2.0.
  https://commons.wikimedia.org/wiki/File:Motorshow_Essen_2013-11-30_10-32-21_(11733016523).jpg
- `technoclassica2014-front.jpg`: the same car at Techno Classica 2014. Triple-green, CC BY-SA 2.0.
  https://commons.wikimedia.org/wiki/File:Mercedes-Benz_SLS_AMG_GT3_(37919824135).jpg
- `rsc-n24-2013-right.jpg` (actually the car's LEFT side, nose at image left) and `rsc-n24-2013-front.jpg`:
  in the race, © Thomas Morper / racingsportscars.com.
  https://www.racingsportscars.com/photo/2013/Nurburgring-2013-05-20-009.jpg (and -009a)
- `adac-n24-2013-pit-left.jpg` (#9 in the pits), `adac-n24-2013-car10-front.jpg`, `adac-n24-2013-car10-rear.jpg`
  (sister car #10, same team layout, used only for the rear: Deutsche Post horn panel on the rear deck,
  BLACK FALCON on the bumper, Dunlop either side, Bilstein below). ADAC race photos from
  https://www.supercars.net/blog/?p=125782 (files 1065796, 1065816, 1065812).

## Logos (logos/)
- porta! (old logo, as on the car): https://commons.wikimedia.org/wiki/File:Porta-M%C3%B6bel-Logo.svg (1280 px PNG render)
- Deutsche Post (horn cut out, black): https://commons.wikimedia.org/wiki/File:Deutsche_Post-Logo.svg
- Zurich: https://commons.wikimedia.org/wiki/File:Zurich_Insurance_Group_logo.svg (+ _Horizontal.svg, unused)
- Falken: https://commons.wikimedia.org/wiki/File:Falken_Tire_logo.svg
- Dunlop (yellow decal): https://commons.wikimedia.org/wiki/File:LogoDunlopTire.svg ; dunlop.svg = File:Dunlop_brand_logo.svg (unused)
- Bilstein: https://commons.wikimedia.org/wiki/File:Bilstein_Logo.svg (1280 px PNG render)
- Fuchs: https://commons.wikimedia.org/wiki/File:FUCHS_Logo-Claim_Color_sRGB.png (mark + name only, recoloured black as on the 2013 car)
- ADAC: https://commons.wikimedia.org/wiki/File:ADAC-Logo.svg (unused); porta2.svg = File:Porta-Moebel.svg (newer logo, unused)
- Black Falcon: https://www.black-falcon.de/images/bf-logo-weis-280.png (reference only, too small) and
  https://www.black-falcon.de/images/favicons/bf-favicon-114x114.png (falcon silhouette)

## Measurements (photo -> livery space, wheelbase 2.50 m, front wheel z -1.315, rear z +1.183)
Number board z -0.80..-0.25, y 0.29..0.78; FALKEN z -1.17..-0.80, y 0.665; porta z 0..0.87, y 0.50..0.77;
sill band z -0.9..0.8 (grey to black), BLACK-FALCON.COM z -0.36..0.48; Fuchs/Bilstein on the bumper sides
z -1.7 and +1.6; hood shut line z -1.99, grille top z -2.15 (probe).

## Still differs
- The ADAC Zurich number boards and the driver names are rebuilt (Zurich logo is real, text is Arial).
- The rear is inferred from the sister car #10 (no clear rear photo of #9 found).
- The falcon artwork on the rear side windows and the porta! on the rear wing are not painted (glass/wing take no livery).
- Small stickers left out: Pagid RS, Reissdorf (mirrors), the Mercedes roundel next to the nose falcon.
- The hood vent of the game model sits where porta! is on the real car, so porta! is a little smaller and the
  yellow band stops at the vent. Faint copies of top-view decals appear on up-facing grille parts (projection).
