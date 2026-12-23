"""Per-car rules for build_cars.py.

Each rule is (regex, category) tested against a lowercase "key" made of every ancestor node name, the object name and the
material names of the raw mesh. First match wins; unmatched meshes fall back to DEFAULT_CAT.

Categories (each ends up as one mesh / one material in the output):
  paint     body shell the game repaints (material "paint")
  glass     all glazing (material "glass")
  headlight / taillight  lamp lenses and housings
  tyre rim disc caliper  wheel parts, split per corner by position (tyre+rim ride on wheel_xx, disc+caliper stay on the body)
  carbon metal trim under   exterior bits of different finish; "under" = underbody, decimated hardest
  interior  everything inside the cabin (hidden in cockpit view)
  drop      deleted (sponsor banners, badges, number boards, blur discs, duplicate inner glass ...)
"""

DEFAULT_CAT = 'trim'

# Unreal-exported Dave Love models (porsche, amg, huracan) share one naming scheme.
_UNREAL = [
    (r'banner|antenna|logo|badge|sticker|numberboard|number_plate|caliper_?mark|caliperdecal|rim_blur|worldgrid', 'drop'),
    (r'(?<![a-z])int_(windows|windshield|glass)', 'drop'),
    (r'tire|tyre|mi_tyre', 'tyre'),
    (r'rim_static|(?<![a-z])rim(?!_blur)|ext_rim', 'rim'),
    (r'disc', 'disc'),
    (r'caliper', 'caliper'),
    (r'(?<![a-z])int_|cockpit|cinture|sparco|seat|belt|steer|racelogic|sas_|display|phisics|led_|lumirank|rollcage|dash|cable|_net|net_|mang|borracha|foam|stitching|welding|plate_azul|metal_gray|metal_black|plastic_gray|cab_', 'interior'),
    (r'emissive_light_front|glass_emissive_front|glass_emissive_headlights|headlight|aux_light|st_front|lighthouse|headlamp', 'headlight'),
    (r'emissive_light_rear|emissive_rear|rear_light|turnsignal|glass_emissive_rear|rain_light|brakelight|taillight', 'taillight'),
    (r'ext_window|ext_glass_door|windshield', 'glass'),
    (r'carpaint', 'paint'),
    (r'carbon', 'carbon'),
    (r'chassis|chasis|radiator|exalst|exalts|tamp_fuel|wheelhouse|mechanics(?!.*wiper)|exhaust|kevlar', 'under'),
    (r'mirror|chrome', 'metal'),
]

_CORVETTE = [
    (r'glass-banner', 'drop'),
    (r'(?<![a-z])tire', 'tyre'),
    (r'wheelfront|wheelrear', 'rim'),
    (r'cockpit|interior', 'interior'),
    (r'chassis', 'under'),
    (r'headlightcover|glass-lowerlightmount_', 'headlight'),
    (r'taillight|rainlight', 'taillight'),
    (r'glass-glass|windowslide', 'glass'),
    (r'carbonfiber', 'carbon'),
    (r'glass-steel|glass-mirror|lowerlightmountchrome|hoodpin|body-steel|body-fuel', 'metal'),
    (r'glass-|plasticblack|towhook', 'trim'),
    (r'body', 'paint'),
]

def _m(*ids):
    return r'(?<![0-9a-z])mat_(%s)(?![0-9])' % '|'.join(str(i) for i in ids)

_FERRARI = [
    (_m(216, 73, 57, 74, 37), 'drop'),          # driver suit / helmet (sponsors), race numbers, stickers, prancing-horse atlas
    (_m(235), 'tyre'), (_m(75), 'rim'), (_m(36), 'disc'),
    (_m(220), 'paint'),
    (r'ar3dmat_pbr_light', 'headlight'),
    (r'(?<![a-z])window(?![a-z])', 'glass'),
    (_m(219), 'carbon'),
    (_m(262), 'metal'),
    (_m(232, 227), 'under'),
    (_m(224, 236, 225, 217, 218, 214, 215, 223, 46, 226, 211) + r'|plastic_grey|light_grey_metallic', 'interior'),
]

_GT3_MESHY = [  # ddiaz-design models: wheels / calipers are hundreds of loose pieces under "Combined_*" groups
    (r'badge|number|plate|sticker|decal', 'drop'),
    (r'windowinside|window_inside', 'drop'),
    (r'combined_wheels|3dwheel', 'wheel'),
    (r'callip', 'caliper'),
    (r'seatbelt|interior', 'interior'),
    (r'(?<![a-z])window', 'glass'),
    (r'carbon|kevlar', 'carbon'),
    (r'paint|coloured', 'paint'),
]

_BMW = [(r'2022textureda_|body2:textured', 'paint'), (r'red_glass', 'taillight'), (r'textured2', 'carbon')] + _GT3_MESHY

CARS = {
    'bmw': dict(
        src='data/raw/cars/bmw/scene.gltf', rules=_BMW, flip=True, split_lamps=r'light_geo|lighta',
        license=dict(title='2022 BMW M4 GT3', author='Ddiaz Design', authorUrl='https://sketchfab.com/ddiaz-design',
                     license='CC BY-NC-SA 4.0', source='https://sketchfab.com/3d-models/2022-bmw-m4-gt3-61695f14da8d4821beda6f0e376c2f73'),
    ),
    'mclaren': dict(
        src='data/raw/cars/mclaren/scene.gltf', rules=_GT3_MESHY, flip=True, split_lamps=r'light_geo|lighta',
        license=dict(title='2019 McLaren 720S GT3', author='Ddiaz Design', authorUrl='https://sketchfab.com/ddiaz-design',
                     license='CC BY 4.0', source='https://sketchfab.com/3d-models/2019-mclaren-720s-gt3-d5600ac3eed54b808ad3c154ca2c8f69'),
    ),
    # output id is ferrari296: public/models/ferrari.glb is the existing three.js example car and must not be overwritten
    'ferrari296': dict(
        src='data/raw/cars/ferrari/scene.gltf',
        rules=_FERRARI, fix_normals=True, rim_color=0x1e1f22,
        license=dict(title='Ferrari 296 GT3', author='vecarz (heynic)', authorUrl='https://sketchfab.com/heynic',
                     license='CC BY-NC 4.0', source='https://sketchfab.com/3d-models/ferrari-296-gt3-wwwvecarzcom-a463226115184535928ec75660c6571f'),
    ),
    'corvette': dict(
        src='data/raw/cars/corvette/scene.glb',
        kill_islands={'plasticblack': [dict(box=[-0.06, 0.06, 0.45, 0.62, -2.36, -2.2], maxdim=0.2)]},
        rules=_CORVETTE,
        license=dict(title='Corvette (C8.R GT3)', author='vecarz (heynic)', authorUrl='https://sketchfab.com/heynic',
                     license='CC BY 4.0', source='https://sketchfab.com/3d-models/82fe57ca25ee4e09a8b787ed9a2be3c0'),
    ),
    'huracan': dict(
        src='data/raw/cars/huracan/scene.gltf',
        rules=_UNREAL,
        license=dict(title='2023 Lamborghini Huracan GT3 EVO2', author='Dave Love (Tyler_Dave)', authorUrl='https://sketchfab.com/Tyler_Dave',
                     license='CC BY 4.0', source='https://sketchfab.com/3d-models/2023-lamborghini-huracan-gt3-evo2-f8a58f112f544a4f96f2281e0f26eccd'),
    ),
    'amg': dict(
        src='data/raw/cars/amg/scene.gltf', key_mats=False,
        kill_islands={'grille': [dict(box=[-0.14, 0.14, 0.25, 0.6, -2.3, -2.1], maxdim=0.24)]},
        rules=[(r'grille', 'trim')] + _UNREAL,
        license=dict(title='Mercedes-AMG GT3 EVO', author='Dave Love (Tyler_Dave)', authorUrl='https://sketchfab.com/Tyler_Dave',
                     license='CC BY 4.0', source='https://sketchfab.com/3d-models/mercedes-amg-gt3-evo-458f9b78ab784b82a360f9efa4a8ab67'),
    ),
    'porsche': dict(
        src='data/raw/cars/porsche/scene.gltf',
        rules=_UNREAL,
        license=dict(title='2024 Porsche 992 GT3 R', author='Dave Love (Tyler_Dave)', authorUrl='https://sketchfab.com/Tyler_Dave',
                     license='CC BY 4.0', source='https://sketchfab.com/3d-models/2024-porsche-992-gt3-r-b76c9b2ae2d548c3869426eac4ab8a19'),
    ),
}
