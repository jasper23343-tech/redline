# gtr: KCMG #18 Nissan GT-R NISMO GT3, EVISU livery

Event: FIA GT World Cup, Macau Grand Prix (Guia Circuit), 15-18 Nov 2018. Driver Alexandre Imperatori (SUI),
qualifying race 10th. Main sponsor EVISU (Japanese denim brand): blue body with white denim-stitch dashed lines,
red roof and rear haunches, white EVISU seagull ("kamome") on the doors and bonnet, kabuki/Godhead face on the
rear quarters, "INFINITE POSSIBILITIES" and "EVISU DID ANYONE BEFORE EVERY THING" slogans. Race number 18.

Windscreen banner (Macau GP): pale yellow strip, red PIRELLI at the left, green SJM swirl and "澳博 SJM" in the
middle; an orange-yellow "18" sits on the glass under it. Suggested game text: `SJM  MACAU GRAND PRIX` on yellow.

## How it is built
- `compose.py`: the team's official livery sheet (top, left, right views) is quantised to flat paint colours,
  headlights and glass are replaced by body colour, and each colour is warped onto the atlas with a thin-plate
  spline (`warp.py`, landmark pairs in `landmarks.py`: wheel hubs, roofline, windows, nose, tail, body width).
- `overlays.py`: real logos placed over the same warp (EVISU, Pirelli, Motul, NISMO, KCMG).
- `finish.py`: paints the front and rear views (bumper corners follow the side colours row by row; bonnet and
  boot-lid rows take the top view's colours so forward/backward-facing vents and lips match) and writes livery.png.
- Run: `python -I compose.py && python -I finish.py`, then `node tools/livery/build.mjs gtr`.

## Sources
Photos and artwork (refs/):
- kcmg_GTR_GT3Evisu18_D4f.jpg: KCMG's official EVISU #18 livery sheet (top, left, right).
  https://kcmg.com.hk/?p=8250 (image https://kcmg.com.hk/wp-content/uploads/2018/11/GTR_GT3Evisu18_D4f.jpg)
- kcmg_GTR182.jpeg: the real car, studio photo, front 3/4 right. Same page,
  https://kcmg.com.hk/wp-content/uploads/2018/11/GTR182.jpeg
- dsc_livery_1.jpg: the real #18 at the Macau car show (front 3/4 left, windscreen banner).
  http://www.dailysportscar.com/2018/11/12/kcmg-show-their-18-nissan-gt-r-ahead-of-fia-gt-world-cup.html
- dsc_livery_2.jpg: sister car #35 at the same show (front view, banner text). Same article.
- rnw.jpeg: small press photo, https://racingnewsworldwide.com/sportscar/nissan-gt-r-nismo-gt3-ready-to-tackle-macau-with-kcmg

Logos (logos/):
- c_Pirelli_logo.svg https://commons.wikimedia.org/wiki/File:Pirelli_logo.svg
- c_Motul_logo.svg https://commons.wikimedia.org/wiki/File:Motul_logo.svg
- c_Nismo_logo.svg https://commons.wikimedia.org/wiki/File:Nismo_logo.svg
- wvl_evisu-1.svg (EVISU racing wordmark) https://cdn.worldvectorlogo.com/logos/evisu-1.svg
- wvl_evisu.svg (seagull) https://cdn.worldvectorlogo.com/logos/evisu.svg (not used; the sheet's seagull is used)
- wvl_kcmg.svg https://cdn.worldvectorlogo.com/logos/kcmg.svg (not used)
- kcmg_logo.png https://kcmg.com.hk/wp-content/uploads/2019/06/kcmg-logo-06122019.png

## Known differences
- No rear photo of the car was found; the rear panel is blue with the side colours carried round the corners.
- The black square on each door and on the bonnet is a part of the game's GT-R model, not the livery.
- Small sheet artwork (kabuki face, GT World Cup plate, "INFINITE POSSIBILITIES", roof slogan) comes from the
  quantised 1194 px sheet, so it is softer than the vector logos.
- The real wrap is chrome blue; the game paints a flat royal blue.
