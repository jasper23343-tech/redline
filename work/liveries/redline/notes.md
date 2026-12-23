# Ferrari 458 Italia GT3: Scuderia Corsa #63

IMSA TUDOR United SportsCar Championship, GTD class, Virginia International Raceway, August 2014.

- Painted from photos on Wikimedia Commons, "File:63 Ferrari 458 Italia at VIR (NNN).jpg", CC BY 2.0. The photos are references only and are not in the repository.
- Logos: Continental and Motorola marks from Wikimedia Commons (public domain as simple shapes; trademarks of their owners). VP Racing, Motegi Racing, IMSA, IC720 and Ultratech are redrawn as plain lettering.
- Left out: the Patron panel (alcohol) and the Total sticker (no logo of the right year found).
- `make_livery.py` writes `livery.png`; `node tools/livery/build.mjs redline` packs it. Its logos go in `logos/`.
- The body is the open-top 458 from the three.js examples; `src/car/gt3Kit.ts` adds the coupe roof, windows, cage, wing, splitter, skirts and race wheels.
