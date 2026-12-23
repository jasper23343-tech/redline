import type { RealTeam } from './types';

export const teams: RealTeam[] = [
  { // Kart slot 0
    name: 'Tony Kart Racing Team', full: 'Tony Kart Racing Team', mark: 'TONY KART', nation: 'IT',
    paint: '#f3f1e7', trim: '#009b57', third: '#db2635',
    boss: 'Roberto Robazzi', staff: [{ name: 'Giacomo Aliprandi', role: 'Team Manager' }],
    engine: 'TM Kart', sponsors: ['OMP', 'TM Kart', 'LeCont', 'ETS Racing Fuels'],
    suit: { body: '#f3f1e7', sleeves: '#009b57', trim: '#db2635' },
    livery: 'Use pearl white on the front bumper, Nassau panel and sidepods. Sweep paired green and red lines out from the number panel and repeat them along the pod tops. Keep TONY KART prominent on both sides, OMP on the suit and LeCont on the tyres.',
    drivers: [
      { name: 'Tom Leuillet', nation: 'FR', number: 33, skill: 0.65, helmet: ['#f3f1e7', '#009b57', '#db2635'] },
      { name: 'Lorenzo Camplese', nation: 'IT', number: 15, skill: 0.54, helmet: ['#f3f1e7', '#009b57', '#db2635'] },
      { name: 'Matteo Viganò', nation: 'IT', number: 9, skill: 0.283, helmet: ['#f3f1e7', '#009b57', '#db2635'] },
    ],
  },
  { // Kart slot 1
    name: 'Birel ART Racing', full: 'Birel ART Racing', mark: 'BIREL ART', nation: 'IT',
    paint: '#df1627', trim: '#f7f6f3', third: '#1c1b20',
    boss: 'Ronni Sala', staff: [{ name: 'Riccardo Longhi', role: 'KZ Team Manager' }],
    engine: 'IAME', sponsors: ['IAME', 'LeCont', 'ETS Racing Fuels'],
    suit: { body: '#df1627', sleeves: '#1c1b20', trim: '#f7f6f3' },
    livery: 'Make the front fairing red with sharply inset white panels. Carry black darts through the red and white sidepods around yellow number blocks. Keep Birel ART legible on the bumper shoulders, IAME on the engine and LeCont on the tyres.',
    drivers: [
      { name: 'Pedro Hiltbrand', nation: 'ES', number: 59, skill: 0.503, helmet: ['#df1627', '#f7f6f3', '#1c1b20'] },
      { name: 'Cristian Bertuca', nation: 'IT', number: 31, skill: 0.247, helmet: ['#df1627', '#f7f6f3', '#1c1b20'] },
      { name: 'Riccardo Longhi', nation: 'IT', number: 93, skill: 0.1, helmet: ['#df1627', '#f7f6f3', '#1c1b20'] },
    ],
  },
  { // Kart slot 2
    name: 'Kart Republic', full: 'KR Motorsport', mark: 'KR', nation: 'IT',
    paint: '#163878', trim: '#f9cb21', third: '#f0f1f5',
    boss: 'Dino Chiesa', staff: [],
    engine: 'IAME', sponsors: ['IAME', 'LeCont', 'ETS Racing Fuels'],
    suit: { body: '#163878', sleeves: '#163878', trim: '#f0f1f5' },
    livery: 'Wrap dark blue across the nose fairing and sidepods. Frame the yellow number blocks with white diagonals and open a clear area for the KR monogram along each side. Use IAME on the engine casing of the lead kart and LeCont on the tyres.',
    drivers: [
      { name: 'Danilo Albanese', nation: 'IT', number: 27, skill: 0.943, helmet: ['#163878', '#f9cb21', '#f0f1f5'] },
      { name: 'Mathias Torreggiani', nation: 'IT', number: 54, skill: 0.1, helmet: ['#163878', '#f9cb21', '#f0f1f5'] },
      { name: 'Paolo Ippolito', nation: 'IT', number: 22, skill: 0.1, helmet: ['#163878', '#f9cb21', '#f0f1f5'] },
    ],
  },
  { // Kart slot 3
    name: 'CRG Racing Team', full: 'CRG Racing Team', mark: 'CRG', nation: 'IT',
    paint: '#19191d', trim: '#ff681b', third: '#ffd422',
    boss: 'Jérémy Iglesias', staff: [],
    engine: 'TM Kart', sponsors: ['TM Kart', 'LeCont', 'ETS Racing Fuels'],
    suit: { body: '#19191d', sleeves: '#19191d', trim: '#ff681b' },
    livery: 'Keep the bumper and sidepods black with jagged orange sweeps pointing inward. Frame the yellow front number panel in black and orange, repeating the motif on the sides. Place CRG on both shoulders, TM Kart on the exposed engine and LeCont on the tyres.',
    drivers: [
      { name: 'Viktor Gustafsson', nation: 'SE', number: 65, skill: 0.907, helmet: ['#19191d', '#ff681b', '#ffd422'] },
      { name: 'Adrián Malheiro Suñé', nation: 'ES', number: 77, skill: 0.797, helmet: ['#19191d', '#ff681b', '#ffd422'] },
      { name: 'Luís Alves', nation: 'PT', number: 74, skill: 0.1, helmet: ['#19191d', '#ff681b', '#ffd422'] },
    ],
  },
  { // Kart slot 4
    name: 'Sodikart', full: 'Sodikart', mark: 'SODI', nation: 'FR',
    paint: '#ff751e', trim: '#202126', third: '#f5f4ef',
    boss: 'Bertrand Pignolet', staff: [],
    engine: 'TM Kart', sponsors: ['TM Kart', 'LeCont', 'ETS Racing Fuels'],
    suit: { body: '#202126', sleeves: '#ff751e', trim: '#202126' },
    livery: 'Use orange across the front bumper and sides with black SODI lettering. Leave the centre of the upright panel white below the yellow number block and run a blue accent down the sides. Add TM Kart to the engine and LeCont to the tyre sidewalls.',
    drivers: [
      { name: 'Matteo Spirgel', nation: 'FR', number: 1, skill: 0.723, helmet: ['#ff751e', '#202126', '#f5f4ef'] },
      { name: 'Jean Nomblot', nation: 'FR', number: 10, skill: 0.687, helmet: ['#ff751e', '#202126', '#f5f4ef'] },
      { name: 'Senna van Walstijn', nation: 'NL', number: 3, skill: 0.32, helmet: ['#ff751e', '#202126', '#f5f4ef'] },
    ],
  },
];
