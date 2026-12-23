exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
G='src/career/hub/stage.ts'
sub(G,[("import { seatHelmet","import { dressKart, shells } from '../kartKit';\nimport { teamPaint } from '../state';\nimport { seatHelmet") if "import { seatHelmet" in open(G).read() else ("import { finishCar","import { dressKart, shells } from '../kartKit';\nimport { teamPaint, defaultLook, type Look } from '../state';\nimport { finishCar"),
("  const { scene: model } = await new GLTFLoader().loadAsync('./career/class' + tier + '.glb');\n","  const [{ scene: model }, bodies] = await Promise.all([new GLTFLoader().loadAsync('./career/class' + tier + '.glb'), tier ? undefined : shells([team])]);\n"),
("m.color.set(colors[team]);\n    }\n  });\n  finishCar","m.color.set(teamPaint(tier, team));\n    }\n  });\n  if (bodies) dressKart(model, bodies.get(team)!, team * 2);\n  finishCar"),
])
