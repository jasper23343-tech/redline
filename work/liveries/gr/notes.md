# gr: Rookie Racing #32 ENEOS X PRIME GR GT3 (concept)

Event: Super GT 2026, Motegi double-header (Mobility Resort Motegi, 7-8 Nov 2026). This was the GR GT3's first race,
run in GT300 as a special entry, on Bridgestone tyres. Driver listed: Hiroaki Ishiura.
Livery: ENEOS orange body with a red bonnet centre, red and dark-red diagonal bands, and an olive-gold swoosh from the
front wing along the door bottom that rises to the rear arch. Gold sawtooth fins on the wing crests. Black roof, rear
deck and rear quarters, with orange, white and black zigzag "tiger" stripes on the rear haunches. Large white ENEOS
on the bonnet nose and the doors, with a white X PRIME. The number plate is AUTOBACS, 32, PONOS. Gold "ENEOS X PRIME"
on the rear deck lip, and a blue AISIN wing endplate (the wing is not paint in the game).

Race number: 32.
Windscreen banner (Super GT 2026): yellow strip, "seven  seven" in dark lettering, with the Super GT "G" logo at each end.
"GR GAZOO Racing" is above it on the roof edge. Suggested game text: `seven   seven` on yellow.

## How it is built
- `warp.py` + `landmarks.py`: warps the left-profile photo refs/cw_012.jpg onto the atlas left view with a
  thin-plate spline (wheel hubs, nose, tail, door, roof, C-pillar, windscreen base).
- `make.py`: erases the photo's sponsor text and quantises the paint to flat livery colours. It cleans
  reflections on the wing tops and thickens the gold swoosh. The right side is the mirror image of the left.
  The top view (bonnet panels, gold fins, black roof and deck, side colours wrapped onto the wing and haunch tops),
  the front and the rear are drawn in code. Then it places the logos. ENEOS, Bridgestone, AISIN and AUTOBACS are
  real vector logos. X PRIME, 32, PONOS and the small stickers are set in Windows system fonts.
- Run: `python -I warp.py left && python -I make.py`, then `node tools/livery/build.mjs gr`.

## Sources
Photos (refs/):
- tsb_Toyota-GR-GT3-Motegi.jpg, tsb_Toyota-GR-GT3-scaled.jpeg: the brief's article,
  https://www.thesupercarblog.com/toyota-gr-gt3-makes-its-racing-debut-in-striking-eneos-livery/
  (images .../wp-content/uploads/2026/11/Toyota-GR-GT3-Motegi.jpg and Toyota-GR-GT3-scaled.jpeg)
- cw_001 ... cw_015.jpg (front, rear 3/4, left profile cw_012, details): Car Watch,
  https://car.watch.impress.co.jp/docs/news/2154613.html (images https://asset.watch.impress.co.jp/img/car/docs/2154/613/NNN_l.jpg)
- asw_OGA38007.jpg, asw_e01.jpg (on track at Motegi): autosport web,
  https://www.as-web.jp/supergt/1385047/attachment/oga38007 and https://www.as-web.jp/supergt/1371120/attachment/e01-16
  (images https://cdn-image.as-web.jp/2026/12/18125851/OGA38007.jpg, https://cdn-image.as-web.jp/2026/11/06112058/e01.jpg)
- Entry details: https://sportscar365.com/super-gt/gr-gt3-confirmed-for-motegi-miyata-replaces-osullivan/ and
  https://jp.motorsport.com/supergt/galleries/2026-sgt-motegi-gr-gt3/14532/ (the gallery images could not be downloaded)

Logos (logos/, from Wikimedia Commons, https://commons.wikimedia.org/wiki/File:<name>):
- c_ENEOS_logo.svg (only the wordmark is used), c_Bridgestone_logo.svg, c_Aisin_Seiki_logo.svg,
  c_Autobacs_Seven_logo.svg, c_Toyota_Gazoo_Racing_emblem.svg (not used)

## Known differences
- No flat livery sheet exists. The sides come from one photo, so the zigzag stripes and the swoosh keep that
  photo's shapes, slightly blobby. The right side is a mirror, except the text, which is laid out as on the car.
- The bonnet's red stripe pattern, the gold fins and the rear panel are drawn from the 3/4 photos, not measured.
- Black panels render as glossy dark grey under the preview's hangar lights, and the orange renders a little pale.
- The white lower front lamps and the headlights are model lights, not livery; on the real car these are black panels.
- Small stickers (docomo Business, Mitsui Fudosan, TGR-D, VTEC, ThreeBond, NSK, SMBC, KINTO) are approximations in
  system fonts. Driver names, Hayashi, asics, Endless and puma were left off.
