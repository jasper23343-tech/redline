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
        'default_width': 12.0, 'width_clip': (10.0, 16.0),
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
