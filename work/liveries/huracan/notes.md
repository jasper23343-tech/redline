# huracan: GRT Grasser Racing Team #63 Lamborghini Huracán GT3 Evo, ORANGE1 livery, Blancpain GT Series 2019

Car: #63 GRT Grasser Racing Team Huracán GT3 Evo (Mirko Bortolotti, Christian Engelhart, Andrea Caldarelli),
Blancpain GT Series Endurance Cup 2019, as raced at the Paul Ricard 1000 km (1 June 2019). Race number 63.
Windscreen banner: BLANCPAIN. The 2019 ADAC GT Masters car (Pertamina/Dekra, big "1") is a different livery
and was not used.

Livery: lime green; orange V stripes on the hood (outboard of the hood vents, inboard of the headlights, meeting
the bumper either side of the centre); orange roof with the winged GRT emblem; orange engine cover with a grey
centre panel and tone-on-tone ORANGE1 lettering; orange band under the side windows (ORANGE1 Electric Motors);
blue lower front bumper and blue rear haunch with ZF; black sill with GRASSER-RACING.COM; BIO-CIRCLE on the doors
and the nose; Fastron on the rear fenders; brose front, rear and on the rear quarters; SRO/Blancpain PRO number
boards on the doors and the hood (car's right); black wing with PERTAMINA; green tail with 63, Lamborghini, PRO.

## Files
- `make_livery.py`: writes `livery.png`. All geometry in livery-space metres.
- `render_logos.cjs`: renders `logos/*.svg` to `art/*.png` (from the repo root: `node work/liveries/huracan/render_logos.cjs`).
- `probe.py`: debug atlas (each view tinted, metre lines) to see which view paints which surface; renders in
  `probe-front.png`, `probe-rear.png`. Findings: the hood back to the windscreen is top view down to z -2.0, the
  nose below that is front view, the hood vents' inner walls are front view (y 0.45-0.75); the rear face above the
  tail lights is rear view, the deck above it top view; the rear wing face is rear view (y 1.03-1.10).
  The probe webp was deleted after use.
- `grid.py`: metre-grid overlay of a template view.

## Photos (refs/), all © racingsportscars.com photographers, used for reference only
- Paul Ricard 1000 km 2019 (Raymond Bonnello): left side `rsc-Paul_Ricard-2019-06-02-063.jpg`, right side `-063a`,
  head-on `-063b`, high front 3/4 `-063c`.
  https://www.racingsportscars.com/photo/2019/Paul_Ricard-2019-06-02-063.jpg (and -063a/b/c)
- Spa 24 h test days 2019 (Marcel Snijders): `rsc-Spa-2019-07-03-063.jpg` (right side), `-063a` (rear 3/4, used for
  the engine cover, deck and tail). https://www.racingsportscars.com/photo/2019/Spa-2019-07-03-063a.jpg
- Spa 24 h 2019 and Zandvoort 2019: `rsc-Spa-2019-07-28-063*.jpg`, `rsc-Zandvoort-2019-07-14-063*.jpg` (cross-checks).
- Driver photo index used to find them: https://www.racingsportscars.com/driver/photo/Mirko-Bortolotti-I.html

## Logos (logos/, Wikimedia Commons)
- ZF: https://commons.wikimedia.org/wiki/File:ZF_Friedrichshafen_logo.svg (white parts keyed out)
- brose: https://commons.wikimedia.org/wiki/File:Brose.svg (word only, white)
- Blancpain: https://commons.wikimedia.org/wiki/File:Blancpain_logo.svg (number boards)
- Pirelli: https://commons.wikimedia.org/wiki/File:Pirelli_logo.svg (red on a yellow box, as on the car)
- Lamborghini wordmark: https://commons.wikimedia.org/wiki/File:Lamborghini_logo.svg
- Drawn in the script (no clean source found): BIO-CIRCLE arrows logo, ORANGE1 Electric Motors, Fastron,
  GRT winged emblem, OMP box, number boards, PERTAMINA, HURACAN GT3 EVO, GRASSER-RACING.COM.

## Still differs
- BIO-CIRCLE, ORANGE1, Fastron, GRT emblem and OMP are redrawn with Windows fonts, not the real artwork.
- The sponsor list on the grey engine-cover panel, the small stickers (Lamborghini Squadra Corse shield,
  La Biosthétique detail, SRO, Hankook/Total-style contingency stickers) and the driver names are left out.
- The wing end plates' text shows mirrored from the inside (side views project through the plate).
- Top surfaces look paler than the photos because of the preview lighting; side colours match well.
