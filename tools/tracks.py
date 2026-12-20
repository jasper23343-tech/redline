# Per-circuit build config for extract_loop.py, dem.py and build_world.py.
# Pick a circuit with the TRACK environment variable or a first argument (default nordschleife):
#   python tools/extract_loop.py spa && python tools/build_world.py spa
import os, sys

TRACKS = {
    'nordschleife': {
        'name': 'Nürburgring Nordschleife',
        'raw': 'data/raw',                 # osm.json, loop.json, dem/
        'out': 'public/data/nordschleife',
        'lat0': 50.3590, 'lon0': 6.9630,
        'relation': '38566',               # the loop is this relation's ways, in order
        'default_width': 9.0, 'width_clip': (7.0, 12.5),
        'grade': (0.175, 0.135),           # max up / down grade
        'verge': (2.2, 3.0),               # base, random extra (m)
        'start': {'section': 'T13', 'frac': 0.5},
        'bowls': {'Karussell': (10, 1.4, 0.2, 1.0), 'Mini-Karussell': (8, 1.2, 0.3, 0.5)},
        'bld_clear': 9.0,                  # villages (Breidscheid, Adenau side) really sit 10-15 m from the road (buildings.py)
        # orthophoto (RLP DOP20, tools/ortho.py): width / centreline fit, armco lines where OSM has none, run-off
        # surfaces, kerbs and the paint map; Eifel gravel is beige and there is no yellow paint
        'xsec': True, 'ortho': True, 'ortho_barrier': True,
        'ortho_tune': {'pale_yellow': False, 'beige_gravel': True},
        'seed': 1927,
    },
    'spa': {
        'name': 'Spa-Francorchamps',
        'raw': 'data/raw/spa',
        'out': 'public/data/spa',
        'lat0': 50.4370, 'lon0': 5.9680,
        'bbox': (50.412, 5.935, 50.461, 6.002),   # for fetch_track.py
        # the GP loop in race order (all ways are oneway in the driving direction): pit straight first
        'ways': ['613486590', '126807099', '175178443', '175178448', '126807110', '126835639', '126835637',
                 '126835638', '1430527230', '24449918', '126807113', '175195997', '126807111', '126807112',
                 '1359025268', '126807106', '1359025267', '126807103', '126807101', '126807109', '126807116',
                 '175371353', '175371365', '126807100', '176133746', '126807114', '176133745', '178964809',
                 '126807105', '637268672'],
        # corner names by way where OSM has none or uses another name
        'way_names': {'613486590': 'Pit Straight', '126807099': 'Pit Straight', '175178448': 'La Source',
                      '126807110': 'Eau Rouge', '126807113': 'Les Combes', '126807111': 'Rivage',
                      '126807112': 'Bruxelles', '1359025268': 'Bruxelles', '126807106': 'No Name',
                      '126807103': 'Pouhon', '126807101': 'Pouhon', '126807116': 'Fagnes',
                      '175371365': 'Stavelot', '126807100': 'Stavelot', '176133746': 'Paul Frère', '126807114': 'Paul Frère',
                      '178964809': 'Blanchimont', '126807105': 'Bus Stop', '637268672': 'Bus Stop'},
        # OSM has no width tags: estimates from aerial photos (wide pit straight, hairpin and Kemmel) (m)
        'widths': {'Pit Straight': 15.0, 'La Source': 14.0, 'Eau Rouge': 12.5, 'Raidillon': 12.5, 'Kemmel': 13.5,
                   'Les Combes': 13.0, 'Malmedy': 12.0, 'Rivage': 12.5, 'Bruxelles': 12.0, 'No Name': 12.0,
                   'Pouhon': 13.0, 'Fagnes': 12.0, 'Campus': 12.0, 'Stavelot': 12.5, 'Paul Frère': 12.0,
                   'Blanchimont': 12.5, 'Bus Stop': 13.0},
        'default_width': 12.0, 'width_clip': (10.0, 16.0),
        'xsec': True,                      # per-side walls, paved run-off, gravel traps and kerbs from OSM (xsec.py)
        # concrete walls (wall=1) where aerial photos show them; OSM cannot tell armco from concrete here
        'xsec_override': [
            {'sections': ['Pit Straight'], 'side': 'LR', 'wall': 1},
            {'span': ('Bus Stop', 0.55, 1.0), 'side': 'LR', 'wall': 1},
            {'span': ('La Source', 0.5, 1.0), 'side': 'R', 'wall': 1},       # pit-exit lane wall
            {'sections': ['Raidillon'], 'side': 'L', 'wall': 1},             # in front of the Raidillon grandstand
        ],
        # orthophoto (tools/ortho.py): centreline / width fit (ortho_fit.py), run-off surfaces, kerbs and painted
        # walls (xsec.ortho_side) and the trackside paint map (ortho_classify.py --export)
        'ortho': True, 'ortho_kerbs': True,
        'spruce': 0.25,                    # Ardennes: mostly spruce plantations, some beech
        'grade': (0.20, 0.16),             # Raidillon is ~18 % up
        'verge': (5.0, 4.0),               # GP run-off: wide
        'start': {'section': 'Pit Straight', 'frac': 0.42},
        'bowls': {},
        'pit_way': '323851541',            # the F1/GT pit lane, beside the start/finish straight
        'seed': 1950,
    },
    'monza': {
        'name': 'Autodromo Nazionale Monza',
        'raw': 'data/raw/monza',
        'out': 'public/data/monza',
        'lat0': 45.6200, 'lon0': 9.2830,
        'bbox': (45.600, 9.258, 45.644, 9.306),   # for fetch_track.py
        # current GP layout in race order from the start line (clockwise; ways oneway in the driving direction)
        'ways': ['19842206', '179968242', '179968264', '179968220', '179968262', '179968245', '179968263',
                 '179968229', '179968251', '179968230', '179968252', '179968228', '1443867792', '1443867793',
                 '179968254', '179968226', '179968249', '179968239', '179968257', '179968234'],
        'way_names': {'19842206': 'Main Straight', '179968264': 'Curva Grande', '179968220': 'Curva Grande',
                      '179968262': 'Curva Grande', '179968263': 'Lesmo 1', '179968251': 'Lesmo 2',
                      '179968252': 'Serraglio', '179968228': 'Serraglio', '1443867792': 'Serraglio',
                      '1443867793': 'Serraglio', '179968254': 'Serraglio', '179968226': 'Ascari',
                      '179968249': 'Ascari', '179968239': 'Ascari', '179968257': 'Rettifilo Centro',
                      '179968234': 'Parabolica'},
        # OSM has no width tags here: published/measured approximations per section (m)
        'widths': {'Main Straight': 15.0, 'Variante del Rettifilo': 12.5, 'Curva Grande': 13.5,
                   'Variante della Roggia': 12.0, 'Lesmo 1': 12.0, 'Lesmo 2': 12.0, 'Serraglio': 12.5,
                   'Ascari': 12.5, 'Rettifilo Centro': 13.0, 'Parabolica': 14.0},
        'default_width': 12.5, 'width_clip': (11.0, 16.0),
        # per-side trackside from the 2022/2024 onboard laps + satellite views (work/monza/visual-spec.md)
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
        'grade': (0.06, 0.06),             # flat park: the DEM's tree-canopy noise must not make hills
        'h_sigma': 50,                     # profile smoothing (samples of 2 m)
        'verge': (6.0, 4.0),               # wide gravel / asphalt run-off
        'start': {'node': '1828499259'},   # OSM start/finish node of relation 284565
        'bowls': {},
        'pit_way': '38168747',             # Pit Lane: leaves inside the Parabolica, rejoins before the first chicane
        'pit_band': (4.0, 14.0),           # lane centre to circuit edge along the pit straight (m)
        'over_raceway': True,              # the old banked oval's bridge over the Serraglio
        'spruce': 0.80,                    # mostly broadleaf park woodland (oak, plane, hornbeam)
        'seed': 1922,
    },
}

def track_id():
    a = [x for x in sys.argv[1:] if not x.startswith('-')]
    return a[0] if a else os.environ.get('TRACK', 'nordschleife')

def config(tid=None):
    tid = tid or track_id()
    if tid not in TRACKS: raise SystemExit(f'unknown track {tid!r}: {", ".join(TRACKS)}')
    return dict(TRACKS[tid], id=tid)
