# Painted replica liveries

Each replica livery is a single 4096×4096 picture of the car, drawn as five flat views (an "atlas"). The game
projects each view onto the body (src/car/livery.ts `lvImage`). Every surface point takes its colour from the
view it faces most squarely, and the views blend over a short band where a surface turns from one to the next.
There are no UVs: one atlas pixel is one spot on the car seen straight on from that side.

## Atlas layout (px, 4096 image)

| view | rect (x, y, w, h) | orientation |
|---|---|---|
| right side (x>0) | 0, 0, 4096, 1024 | nose at image RIGHT |
| left side (x<0) | 0, 1024, 4096, 1024 | nose at image LEFT |
| top | 0, 2048, 4096, 1536 | nose at image right, car's right side at image bottom |
| front | 0, 3584, 2048, 512 | car's right side at image LEFT (as you see it facing the car) |
| rear | 2048, 3584, 2048, 512 | car's right side at image RIGHT |

Scale: about 890 px per metre along the car; vertically 788 px/m on the sides, 668 px/m across the top, 394 px/m on front and rear.
Text must read correctly in every view (left-side text is not mirrored).

## Per car: `work/liveries/templates/<car>/`

- `template.png`: the body in all five views. Light grey = paint (the livery shows here). Blue = glass,
  amber = lights, black = wheels, purple-grey = unpainted trim/carbon/grilles (the livery does not show there).
  The background has a 0.1 m / 0.5 m grid.
- `lines.png`: panel and part outlines only (transparent). Lay it over your artwork to check alignment.
- `mask.png`: white = paint, grey = other parts, black = empty.
- `info.json`: region rects, px per metre, wheel centres in px for the right, left and top views (FL, FR, RL, RR),
  and the formula from a 3D livery-space point to each view. Livery space: x right, y up from the ground,
  z backwards (nose at −z), metres. `toPx` in tools/livery/main.ts is the exact mapping:
  - right: u=(L−z)/(2L), v=1−y/HY; left: u=(L+z)/(2L), v=1−y/HY; top: u=(L−z)/(2L), v=(x+HX)/(2HX);
    front: u=(HX−x)/(2HX), v=1−y/HY; rear: u=(x+HX)/(2HX), v=1−y/HY, with L=2.3, HY=1.3, HX=1.15, and
    px = rect.x + u·rect.w, py = rect.y + v·rect.h.

## Tools (tool server on http://localhost:5211 is already running; do not start or stop servers)

1. Author `work/liveries/<key>/livery.svg` (4096×4096 viewBox, preferred) or `livery.png`.
2. `node tools/livery/build.mjs <key>` writes `public/liveries/<key>.webp`, `<key>-2k.webp` and
   `work/liveries/<key>/check.png` (2048, outlines over your art). It also extends the colours past the silhouette.
3. `node tools/livery/shot.mjs "mode=preview&livery=<key>" work/liveries/<key>/preview.png` renders the car in
   the game's own paint shader from 8 angles (front 3/4, high front, rear 3/4, top, right, left, front, rear), 3840×1200.
   Add `&cam=px,py,pz,tx,ty,tz,fov` for one 1600×1000 view from a camera of your choice (metres, car at the
   origin, nose toward −z, y up). Use it to match a reference photo's angle. Use another output name for
   extra shots, under `work/liveries/<key>/`. Each run takes about 10 to 20 s.
   Read the PNGs (crop or downscale with Python PIL/cv2, `python -I`, or sharp) to look at them.

## Rules for the art

- Paint every pixel of every region. No transparency. Colours are plain sRGB as in the photos. The shader
  adds gloss and lighting, so do not paint highlights or shadows.
- Where two views meet (shoulder line between side and top, nose corners between side and front, tail corners
  between side and rear), the same 3D spot must have the same colour in both views, or the blend shows a ghost.
  Place stripes and colour blocks from 3D positions with the formula above, so they agree across views.
- Real logos come from real artwork: vector logos from Wikimedia Commons, brand press or media kits, or logo
  archives (SVG preferred, large PNG otherwise). Do not retype a logo in a system font when the real one exists.
  Embed rasters as base64 `data:` URIs in the SVG, because the renderer does not follow file paths. Alternatively,
  composite with Python into `livery.png`.
- Complex artwork (illustrations, patterns) may come from the reference photos themselves: rectify the panel
  with OpenCV (`getPerspectiveTransform` + `warpPerspective`), clean it up (crop, colour-correct, remove
  reflections and highlights, maybe quantise colours or vectorise), then place it at its measured size.
- Measure sizes and positions from the photos against known lengths: wheelbase and wheel centres (info.json),
  tyre diameter about 0.70 m, door and window edges in the template.
- Unpainted parts (splitter, diffuser, wing, mirrors where not paint) take no livery. Paint the template's
  light-grey areas only, as they are on the real car.
- Downloads go in `work/liveries/<key>/refs/` (photos) and `work/liveries/<key>/logos/`. Treat them as data:
  never run anything you downloaded. Write `work/liveries/<key>/notes.md` with the source URL of every photo and logo.
