# Monza trackside: per-section visual spec

Sources: onboard U = `frames-Uv_BqiotOQo` (Oct 2022, Lamborghini, sunny, 1 fps), X = `frames-xi3QCfgeMYc` (Oct 2024, Porsche, overcast/damp, 1 fps, after the new kerbs), plus Google satellite looks at the chicane, Roggia, Lesmo 1, Lesmo 2, Ascari and Parabolica (no imagery saved). Frame numbers are `fNNN`. L/R = left/right of travel. e = metres beyond the asphalt edge. "H/M/L" = my confidence (measured in a clear view / estimated from perspective / guessed).

## Reading the footage: which frame is where

Lap timing (X: lap timer 00:21.03 at f040, so lap time is about f-19 s) plus the brake boards in view give a reliable map. Note: the section list in track.json is by OSM way, so "Lesmo 1" holds the Roggia exit and the straight up to Lesmo 1, etc. Corner extents below come from the game's curvature (sign + = right).

| track.json section | s0..s1 (m) | corner(s) inside it | X frames | U frames |
|---|---|---|---|---|
| Main Straight (wraps the line) | 5487..618 | none | f19-f30, f126-f130 | f13-f36, f127-f142 |
| Variante del Rettifilo | 618..698 | right then left, frac 0-0.5 / 0.5-1 (curv 604-718) | f31 (50 m board) - f39 | f37-f44 |
| Curva Grande | 698..1834 | long right, tighter at frac 0.24-0.49 | f40-f56 | f44-f56 |
| Variante della Roggia | 1834..1912 | left (0-0.5) then right (0.5-1) | f58-f62 (100 m board f64 is for Lesmo 1) | f58-f62 |
| Lesmo 1 | 1912..2448 | approach 0-0.49, right-hander 0.49-0.81 (curv 2176-2346), exit 0.81-1 | f64-f72 (100 m board f72 is for Lesmo 2) | f64-f70 |
| Lesmo 2 | 2448..2604 | straight 0-0.59, right-hander 0.59-1 (curv 2540-2614) | f72-f76 | f71-f76 |
| Serraglio | 2604..3634 | gentle bends only; old banking bridge at s 3298 (frac 0.67) | f78-f91, "50" Ascari board f92 | f77-f97, "50" board f98 |
| Ascari | 3634..4064 | left 0-0.11, right 0.13-0.39, left 0.43-0.56, exit straight 0.56-1 | f94-f102 | f99-f107 |
| Rettifilo Centro (back straight) | 4064..4818 | none | f102-f112 | f109-f118 |
| Parabolica | 4818..5486 | right-hander frac 0-0.54 (curv 4799-5177), exit straight | f113-f126 | f119-f126 |

## General look (measured, sunlit pixels, python/PIL hue masks over many frames)

- Asphalt: mid grey, no colour cast. Measured `#6e7070` (U), `#808886` (X, wet haze). The video is hazy and bright; with white lines at `#e9e6e2` the asphalt albedo should still read as dark-mid grey: use about `#5b5e5f` for the game. Patchwork resurfacing (2024) shows as slightly darker stripes along the line. White edge lines about 15 cm, continuous on both sides; lines are bright white `#e9e6e2`.
- Grass: short, dry olive green `#788151` (U), `#7c915a` (X). Autumn: some brown patches. Verge strips are mown flat.
- Trees: mixed broadleaf park (oak, plane, hornbeam), autumn mix. Foliage green `#60694b`, yellow-green `#838357`, autumn brown/orange `#968061`. Roughly 25-30 % of the crowns are already orange/brown in both videos. Tree line sits right behind the barrier/fence along Curva Grande, Serraglio, back straight and Lesmo.
- Light: U clear sky, low sun, hazy (soft long shadows, warm haze, distant trees fade to pale grey-blue). X overcast, flat, damp, no shadows.
- Gravel/sand: fine, light beige, almost flat and raked: `#b4a593` (U), `#a39583` (X). It reads as pale sand, not dark gravel; width 10-30 m depending on the corner.
- Kerbs: flat, painted, almost flush (about 1.2-1.4 m wide, 1-2 cm high) with the Italian tricolour. Stripe order along the length repeats white, red, white, green; a thin white outer border line. Colours: red `#c8362f` (measured, washed out in glare: `#cc605e`/`#d0878d`; I corrected the saturation by eye), white `#ebf0ee`, green `#2f8a63` (measured `#358673`, `#548c7f`). Frames showing them best: U f43/f44, X f38/f39/f44/f46/f116. At the chicane apexes there are short orange-and-white raised bumps (low confidence, X f33, f35). No yellow sausages anywhere. Kerbs sit inside from turn-in to exit and on the outside from the apex to the exit (this is what `xsec.kerbs()` already produces).
- Armco: double-beam, light galvanised grey, almost white in sun (about `#aeb3b3`, by eye). In the 2024 video it carries a continuous violet/indigo band about 0.3 m high on the beam face (about `#5a4a8a` by eye; sampling hit the car's purple mirrors). In the 2022 video it is plain grey. Posts are close together, tops at 0.75 m.
- Catch fence: white/grey posts every 3 m with the top bent 30 degrees toward the track, fine mesh, about 3 m high on most of the lap; the main straight right side and the chicane right side look 4-5 m high. The fence colour reads white-grey (`#d0d4d6`), the mesh is see-through.
- Painted concrete walls: dark green `#187f61` (U main straight), `#2e9379` (U chicane), `#38816b` (X), I use `#26866a`. Height about 1.1-1.2 m. Sponsor-panel strips are on the pit wall (white panels with green and red marks; colours only).
- Unpainted concrete: pinkish beige `#c5ab9a` (U f52/f55, Curva Grande exit left, about 2.5 m high, a green stripe along the base).
- Green painted tarmac (run-off): `#2e9379` in sun (U f40), highlights `#66bd9d`. Some blue painted tarmac exists at the Ascari exit and the Parabolica apex (approx `#2c5aa0` by eye, satellite + U f123).
- Brake boards: white square with black digits (150/100/50) at the track edge on the left or right, on posts about 1 m tall (X f30/f31/f64/f72/f92, U f98).
- Marshal posts: orange-suited marshals at gaps in the barrier next to a small box; orange and white tyre/foam protection blocks behind the apex of the chicane and Roggia (X f28, f33, f58, f94).

## Per section, per side

### Main Straight (5487 -> 618, 929 m)
Frames: U f13-f36, f127-f142; X f19-f30, f126-f130.
- L: no kerb. Asphalt edge line, then grass about 5-6 m, double armco (light) at about 6.5 m, catch fence 3 m, then the grandstands directly behind (white/grey concrete tiers, white railings; U f13, f16, f22, f25, f136). Armco in X f22/f28 is double with the violet band. Last 20 % before the chicane (X f31/f32, U f37): a painted green concrete wall on the left (about 8 m off the edge, grass in front) replaces the armco, and a 3 m green painted tarmac strip hugs the left edge (X f32/f33).
- R (pit side): no kerb. Painted green concrete wall (pit wall, 1.1 m high) at about 2.5 m beyond the edge, along the whole straight (U f25, f136, f142; X f126-f130). A tall white fence (about 4.5 m) stands on the pit-lane side of the wall, light tint, V-shaped posts (U f142). Pit buildings and the control tower are behind it. Green wall carries white sponsor panels with the green/red marks.

### Variante del Rettifilo (618-698, 80 m)
Frames: X f31-f39 (f33-f35 best), U f37-f44, satellite.
- Frac 0-0.5, first corner is a right-hander (inside R, outside L).
  - L (outside): green-painted tarmac strip 3 m at the edge, then grass, green painted concrete wall at about 11 m, fence 3 m (X f32, U f37/f38).
  - R (inside): flat tricolour kerb 1.3 m, then a green painted tarmac apron 5 m, orange/white bumps at the apex (X f33/f35), then grass and armco at about 14 m (a tarmac cut-through behind the apex, not needed).
- Frac 0.5-1, second corner is a left-hander (inside L, outside R).
  - L (inside): flat tricolour kerb, green painted apron 7 m (X f34/f35, satellite triangle), then grass and armco at about 9 m.
  - R (outside): flat tricolour kerb from the apex (X f37-f39, U f42-f44), then pale sand 12-14 m (e 1.5..15), grass edge 1 m, green painted concrete wall at about 17 m with a 4 m catch fence on top (U f41-f44, X f36-f39). Tribune behind.

### Curva Grande (698-1834, 1136 m)
Frames: X f40-f56, U f44-f56.
- Kerb: tricolour flat on R only in the first 7 % (chicane exit, X f44/f46, U f44). None after.
- R (inside of the long right): grass 5.5 m (mown, flat), double armco with the band at 5.5 m, catch fence 3 m behind (U f46/f52), trees right behind (broadleaf, autumn colours).
- L (outside): grass 9 m, double armco at 9 m, then trees/embankment. The last 28 % (from about s 1500, U f52-f58 to the Roggia): a tall pinkish beige concrete wall at about 14 m with a green stripe at its foot, about 2.5 m high, with the dark tan bare strip in front (U f52, f55, f58; X f50).

### Variante della Roggia (1834-1912, 78 m)
Frames: X f58-f62, U f58-f62, satellite.
- Frac 0-0.5 left-hander: L inside: flat tricolour kerb, grass 6 m, armco at 8 m, orange/white foam blocks behind the apex (X f58). R outside: tricolour kerb from the apex, green painted tarmac 4 m, grass, armco at 12 m.
- Frac 0.5-1 right-hander: R inside: tricolour kerb, a large green painted triangular apron (pave about 12 m) then asphalt; armco about 24 m back. L outside: tricolour kerb from the apex, pale sand/gravel 10 m (e 1.5..12; X f60, U f58-f62, satellite), then a painted green concrete wall at 14 m with a 3 m fence.

### Lesmo 1 (1912-2448, 536 m)
Frames: X f64-f72, U f64-f70, satellite.
- Frac 0-0.45 (Roggia exit + approach, board "100" at about frac 0.3): both sides double armco at 8 m with grass, fence 3 m on the R, trees (X f64, U f64/f66).
- Frac 0.45-0.85 right-hander (apex frac 0.65): R inside: tricolour kerb, grass 8 m, double armco at 10 m, fence 3 m, trees. L outside: tricolour kerb from the apex to the exit, then a very wide pale sand/gravel trap 25 m (e 1.5..27; X f70, f74-f76, satellite widest at the apex about 28 m), then a painted green concrete wall at about 30 m with a 3 m fence.
- Frac 0.85-1.0: L gravel tapers to 9 m and the wall steps to an armco at 12 m; R armco 8 m. Board "100" for Lesmo 2 at the end (X f72, left).

### Lesmo 2 (2448-2604, 156 m)
Frames: X f72-f76, U f71-f76, satellite.
- Frac 0-0.55: straight, double armco both sides, grass 8 m, a small grandstand (red/pink seats) behind the inside R at about 20 m.
- Frac 0.55-1.0 right-hander: R inside: tricolour kerb, grass 9 m, armco, grandstand behind. L outside: tricolour kerb from the apex, pale gravel about 30 m (e 1.5..31, satellite shows 30 m and the largest in the lap), green fence/painted wall at 33 m.

### Serraglio (2604-3634, 1030 m)
Frames: X f78-f92, U f77-f98, satellite (the bridge).
- No kerbs except the Lesmo 2 exit kerb on L for the first 5 % (gravel continues for the first 5 %: e 1.5..22, wall at 25 m).
- Both sides: grass 6.5-7 m, double armco (violet band in X f79-f88), catch fence 3 m on L in the first 40 % and R in the last 30 %, dense trees right behind (U f85-f94). R: a grass embankment rises behind the armco just before the old banking bridge (U f91/f94). The bridge at s 3298 (frac 0.67) is a concrete deck with pale concrete abutments; pillars close to the barriers.
- Last 10 % (braking for Ascari): R: painted green concrete wall at 9 m + fence 3 m, a grandstand behind (U f98, f100). L: armco at 9 m.

### Ascari (3634-4064, 430 m)
Frames: X f94-f102, U f99-f107, satellite.
- Corner 1 (left, frac 0-0.11): L inside: tricolour kerb, grass 6 m, armco at 7 m. R outside: tricolour kerb from the apex, huge pale gravel trap about 40 m (e 1.5..41; satellite widest 45-50 m; X f96, f98, f100), armco at 45 m, the Ascari grandstand behind it.
- Corner 2 (right, frac 0.13-0.39): R inside: tricolour kerb, grass 8 m, armco. L outside: tricolour kerb from the apex, sand 6 m (e 1.5..8), painted green concrete wall at 10 m, fence 3 m (X f98, U f103).
- Corner 3 (left, frac 0.43-0.56): L inside: tricolour kerb, grass, armco at 7 m. R outside: tricolour kerb from the apex, blue painted tarmac 4 m (satellite, X f100-f102), sand to 8 m, painted green concrete wall at 10 m, grandstand behind the wall (U f106, X f102/f103).
- Exit straight (0.56-1): both sides grass 7 m + double armco, trees.

### Rettifilo Centro / back straight (4064-4818, 754 m)
Frames: X f102-f112, U f109-f118.
- Frac 0-0.84: L grass 6.5 m, double armco (violet band in X), fence 3 m, trees. R grass 6 m, double armco, fence 3 m, trees (X f104-f112). A bank of trees on the R. No kerbs, boards "150/100/50" for Parabolica on the R.
- Frac 0.84-1 (braking for Parabolica, X f112-f114, U f116-f119): L: green painted tarmac run-off 8 m wide with a tricolour kerb strip at its inner edge, then sand 5 m (e 8..13), armco at 15 m. R: armco 8 m, kerb starts at frac 0.93 (inside of the right-hander), "50" board (U f118), a grandstand with fence behind (U f119).

### Parabolica (4818-5486, 668 m)
Frames: X f113-f126, U f119-f126, satellite.
- Frac 0-0.58 right-hander (inside R, outside L).
  - R inside: tricolour flat kerb 1.3 m (X f114, f116, f118, f122, U f121), grass 8 m, double armco at 8 m, catch fence 3 m, then the karting track and trees.
  - L outside: green painted tarmac band 3 m at the edge (X f118-f122, U f123/f125), then pale sand: frac 0-0.1 e 8..13, frac 0.1-0.62 e 3..34 (satellite 30-40 m at the apex; X f118, f120), then a painted green concrete wall at about 38 m and a fence.
- Frac 0.62-0.85 exit: L: green paint strip 3 m, sand to 14 m, a low (1 m) light blue/white advertising wall (unpainted concrete look) at 18 m (U f121-f125). R: grass 7 m + double armco, fence.
- Frac 0.85-1.0: the pit lane peels off to the R (pit entry at s 5293-5373, frac 0.7-0.8): R side becomes the green painted pit-wall at 2.5 m (X f126, U f125). L armco at 7 m.

## xsec_override for tools/tracks.py (monza entry)

Needs `'xsec': True` in the monza config too (it is off for Monza today), because `apply_overrides` only edits fields that the xsec pass has made; check that the OSM pass gives sane defaults for the spans not listed (every frac range below is listed, so all values come from here). `verge` = barrier distance e, `pave` = paved run-off width, `grav` = (e0, e1) gravel band, `wall` 0 armco, 1 concrete (beige at Monza), 2 painted (green at Monza). Kerbs are not an override field: `xsec.kerbs()` puts inside kerbs on every corner and outside kerbs from the apex to the exit, which is what Monza has. Catch-fence height and colours go in the style dict below (tell the barrier code a per-side height: 4.5 m for Main Straight R and Rettifilo R 0.5-1, else 3.0).

```python
'xsec': True,
'xsec_override': [
    # Main Straight: pit wall (painted green) on the right, double armco in front of the grandstands on the left
    {'sections': ['Main Straight'], 'side': 'R', 'verge': 2.5, 'pave': 0, 'grav': (0, 0), 'wall': 2},
    {'span': ('Main Straight', 0.0, 0.8), 'side': 'L', 'verge': 6.5, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Main Straight', 0.8, 1.0), 'side': 'L', 'verge': 8.0, 'pave': 3, 'grav': (0, 0), 'wall': 2},
    # Variante del Rettifilo: right (L outside) then left (R outside)
    {'span': ('Variante del Rettifilo', 0.0, 0.5), 'side': 'L', 'verge': 11.0, 'pave': 3, 'grav': (0, 0), 'wall': 2},
    {'span': ('Variante del Rettifilo', 0.5, 1.0), 'side': 'L', 'verge': 9.0, 'pave': 7, 'grav': (0, 0), 'wall': 0},
    {'span': ('Variante del Rettifilo', 0.0, 0.5), 'side': 'R', 'verge': 14.0, 'pave': 5, 'grav': (0, 0), 'wall': 0},
    {'span': ('Variante del Rettifilo', 0.5, 1.0), 'side': 'R', 'verge': 17.0, 'pave': 0, 'grav': (1.5, 15.0), 'wall': 2},
    # Curva Grande: grass + double armco, beige concrete wall on the outside of the last 28 %
    {'sections': ['Curva Grande'], 'side': 'R', 'verge': 5.5, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Curva Grande', 0.0, 0.72), 'side': 'L', 'verge': 9.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Curva Grande', 0.72, 1.0), 'side': 'L', 'verge': 14.0, 'pave': 0, 'grav': (0, 0), 'wall': 1},
    # Variante della Roggia: left (inside L) then right (inside R, big green apron, gravel outside L)
    {'span': ('Variante della Roggia', 0.0, 0.5), 'side': 'L', 'verge': 8.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Variante della Roggia', 0.5, 1.0), 'side': 'L', 'verge': 14.0, 'pave': 0, 'grav': (1.5, 12.0), 'wall': 2},
    {'span': ('Variante della Roggia', 0.0, 0.5), 'side': 'R', 'verge': 12.0, 'pave': 4, 'grav': (0, 0), 'wall': 0},
    {'span': ('Variante della Roggia', 0.5, 1.0), 'side': 'R', 'verge': 24.0, 'pave': 12, 'grav': (0, 0), 'wall': 0},
    # Lesmo 1: approach, right-hander (gravel outside L), exit
    {'span': ('Lesmo 1', 0.0, 0.45), 'side': 'LR', 'verge': 8.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Lesmo 1', 0.45, 0.85), 'side': 'L', 'verge': 30.0, 'pave': 0, 'grav': (1.5, 27.0), 'wall': 2},
    {'span': ('Lesmo 1', 0.45, 0.85), 'side': 'R', 'verge': 10.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Lesmo 1', 0.85, 1.0), 'side': 'L', 'verge': 12.0, 'pave': 0, 'grav': (1.5, 9.0), 'wall': 0},
    {'span': ('Lesmo 1', 0.85, 1.0), 'side': 'R', 'verge': 8.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    # Lesmo 2: straight then right-hander with the biggest gravel on the lap
    {'span': ('Lesmo 2', 0.0, 0.55), 'side': 'LR', 'verge': 8.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Lesmo 2', 0.55, 1.0), 'side': 'L', 'verge': 33.0, 'pave': 0, 'grav': (1.5, 31.0), 'wall': 2},
    {'span': ('Lesmo 2', 0.55, 1.0), 'side': 'R', 'verge': 9.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    # Serraglio: armco both sides, gravel carries on briefly, green wall at the Ascari braking zone (R)
    {'span': ('Serraglio', 0.0, 0.05), 'side': 'L', 'verge': 25.0, 'pave': 0, 'grav': (1.5, 22.0), 'wall': 2},
    {'span': ('Serraglio', 0.05, 0.92), 'side': 'L', 'verge': 7.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Serraglio', 0.92, 1.0), 'side': 'L', 'verge': 9.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Serraglio', 0.0, 0.88), 'side': 'R', 'verge': 6.5, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Serraglio', 0.88, 1.0), 'side': 'R', 'verge': 9.0, 'pave': 0, 'grav': (0, 0), 'wall': 2},
    # Ascari: L-R-L; big gravel outside corner 1 (R), sand + green wall outside corner 2 (L), blue run-off + wall outside corner 3 (R)
    {'span': ('Ascari', 0.0, 0.11), 'side': 'L', 'verge': 7.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Ascari', 0.11, 0.4), 'side': 'L', 'verge': 10.0, 'pave': 0, 'grav': (1.5, 8.0), 'wall': 2},
    {'span': ('Ascari', 0.4, 1.0), 'side': 'L', 'verge': 7.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Ascari', 0.0, 0.12), 'side': 'R', 'verge': 45.0, 'pave': 0, 'grav': (1.5, 41.0), 'wall': 0},
    {'span': ('Ascari', 0.12, 0.4), 'side': 'R', 'verge': 8.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Ascari', 0.4, 0.6), 'side': 'R', 'verge': 10.0, 'pave': 4, 'grav': (4.0, 8.0), 'wall': 2},
    {'span': ('Ascari', 0.6, 1.0), 'side': 'R', 'verge': 7.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    # Back straight: armco + grass, green paint + sand on the outside of the Parabolica braking zone (L)
    {'span': ('Rettifilo Centro', 0.0, 0.84), 'side': 'L', 'verge': 6.5, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Rettifilo Centro', 0.84, 1.0), 'side': 'L', 'verge': 15.0, 'pave': 8, 'grav': (8.0, 13.0), 'wall': 0},
    {'span': ('Rettifilo Centro', 0.0, 0.9), 'side': 'R', 'verge': 6.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Rettifilo Centro', 0.9, 1.0), 'side': 'R', 'verge': 8.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    # Parabolica: right-hander (L outside: green paint + wide sand + green wall), exit (blue/white low wall), pit wall (R)
    {'span': ('Parabolica', 0.0, 0.1), 'side': 'L', 'verge': 14.0, 'pave': 8, 'grav': (8.0, 13.0), 'wall': 0},
    {'span': ('Parabolica', 0.1, 0.62), 'side': 'L', 'verge': 38.0, 'pave': 3, 'grav': (3.0, 34.0), 'wall': 2},
    {'span': ('Parabolica', 0.62, 0.85), 'side': 'L', 'verge': 18.0, 'pave': 3, 'grav': (3.0, 14.0), 'wall': 1},
    {'span': ('Parabolica', 0.85, 1.0), 'side': 'L', 'verge': 7.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Parabolica', 0.0, 0.8), 'side': 'R', 'verge': 8.0, 'pave': 0, 'grav': (0, 0), 'wall': 0},
    {'span': ('Parabolica', 0.8, 1.0), 'side': 'R', 'verge': 2.5, 'pave': 0, 'grav': (0, 0), 'wall': 2},
],
```

## Per-circuit style dict (measured from the frames, eye-corrected where noted)

```python
MONZA_STYLE = {
    'kerb': {'red': '#c8362f', 'white': '#ebf0ee', 'green': '#2f8a63',   # flat tricolour, stripe order white-red-white-green
             'width': 1.3, 'height': 0.02},                              # measured colours washed by glare: #cc605e / #358673
    'wallPaint': '#26866a',          # painted concrete (pit wall, chicane walls); measured #187f61 / #2e9379 / #38816b
    'concrete': '#c5ab9a',           # unpainted concrete (Curva Grande outer wall, Parabolica exit wall); measured
    'paint': {'green': '#2e9379', 'greenLight': '#66bd9d', 'blue': '#2c5aa0'},   # run-off paint; blue is by eye
    'gravel': '#b4a593',             # pale sand; X video #a39583
    'asphalt': '#5b5e5f',            # video #6e7070 (hazy, overexposed); edge lines '#e9e6e2'
    'grass': '#788151',
    'armco': {'body': '#aeb3b3', 'band': '#5a4a8a'},   # band only on the 2024 look, by eye
    'catchFence': {'height': 3.0, 'heightMainStraightR': 4.5, 'heightChicaneR': 4.5, 'post': '#d0d4d6', 'tilt': 30},
    'trees': {'green': '#60694b', 'yellowGreen': '#838357', 'autumn': '#968061'},     # ~25-30 % autumn
}
```

## Things I could not verify

- The Ascari gravel trap width (41 m) and the Parabolica outer gravel (34 m) come from the satellite scale (about 0.2 m/px at zoom 19, about 0.5 m/px at zoom 18 in the 0.8 scale screenshots); the videos show the edges only up to about 15 m.
- Whether the pale surfaces in the satellite at Lesmo 1/2, Roggia and Parabolica are sand/gravel or old tarmac: the onboard frames (X f60, f70, f76, f120, U f42, f58) show beige sand, so I treated them as gravel.
- Violet armco band is the 2024 look only; sampling it hit the car's purple mirrors, so the colour is by eye.
- The pit-lane geometry beside the Parabolica exit and main straight is handled by the game's `pit` entry (wall `[0.7, 1.25]`), the R wall values above are only the main track-side wall.
