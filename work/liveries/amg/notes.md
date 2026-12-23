# amg: Mercedes-AMG Team GetSpeed #3 "Beast of the Green Hell"

Car: Mercedes-AMG GT3 Evo #3, Mercedes-AMG Team GetSpeed. Drivers: Maro Engel, Jules Gounon, Daniel Juncadella.
Event: 51st ADAC TotalEnergies 24h Nurburgring, 18-21 May 2023 (class SP9). The art car was painted by artist Andrew Mytro. The car started 2nd and did not finish.
Race number: 3. Windscreen banner: "GRAN TURISMO - THE REAL DRIVING SIMULATOR" (with the GT logo).

Build: `python -I make.py` (writes livery.png), then `node tools/livery/build.mjs amg` from the repo root. `node rast.mjs` rasterises logos/*.svg to logos/png/.

## Photos (refs/)
- ei-1.jpg (front, the same shot as user-photo-front.webp), ei-2.jpg (roof from the car's right). Endurance-Info article https://en.endurance-info.com/auto/article/107117-mercedes-amg-team-getspeed-fields-art-car-24h-nurburgring
  - https://en.endurance-info.com/sites/default/files/2023-05/2023_05_17_24HNBR_2%20%281%29.jpg
  - https://en.endurance-info.com/sites/default/files/2023-05/2023_05_17_24HNBR_3.jpg
- s365-1..4.jpg (Gruppe C Photography): front 3/4, bonnet, roof, rear deck. https://sportscar365.com/?p=115599 (images under sportscar365.com/wp-content/uploads/2023/05/)
- mbp-1.jpg, mbp-2.jpg: https://mbpassion.de/2023/05/gt3-art-car-mit-hommage-an-den-mythos-gruene-hoelle/
- gs-9a14dc1b.jpg (front 3/4, left side): https://getspeed.de/wp-content/uploads/2023/05/9a14dc1b-9f90-cd12-92c8-18b1cd95b1ef.jpg
- rsc-2023-003.jpg (left side in the race, (c) Thomas Morper): https://www.racingsportscars.com/photo/2023/Nurburgring-2023-05-21-003.jpg
- dsc-8-2024.jpg, dsc-all-2024.jpg: the 2024 #8 variant, from dailysportscar.com/wp-content/uploads/2024/05/. Not used.

## Logos (logos/)
- Wikimedia Commons (https://commons.wikimedia.org/wiki/Special:FilePath/<name>): ADAC-Logo.svg, AMG_Logo.svg, Falken_Tire_logo.svg, Mercedes-Benz_Star_2022.svg
- worldvectorlogo (https://cdn.worldvectorlogo.com/logos/<name>.svg): totalenergies-1, michelin, michelin-1, h-r, h-r-1, msi-3, puma-logo, remus
- GetSpeed: https://getspeed.de/wp-content/uploads/2019/10/logo.png and https://getspeed.de/wp-content/uploads/2020/11/partner-logo-racetaxi.png

## How the art was made
- Bonnet beast and Affalterbach medallion: ei-1.jpg rectified onto the top view with a homography. Pixels are sorted into flat paint, leaf, ink and medallion classes, then cleaned (photo plate erased, shading blobs dropped). The bonnet plate is redrawn on top.
- Roof graffiti: ei-2.jpg rectified, local threshold, output as white, black and red.
- Sides: traced from gs-9a14dc1b and rsc-2023-003 (chequer fade, grey ribbon over the rear arch, beltline stripe), plus real logos.

## Differences from the real car
- The template body is the pre-Evo GT3, so the Evo's bonnet slots and lamp shapes differ.
- The wing is not paintable (it is green with AMG on the real car).
- The roof graffiti has a glare patch from the photo and is simplified.
- The driver names and flags are left out, and so is the small sponsor stack on the rear quarter.
- The bonnet art is a 3-tone vector-style trace, not the artist's original file.
