// ROLE: the dangers of the Halyard Reach, as data: 6 hazard zones (a solar flare shell, two rock
// belts, two ion storms and a gravity shear), each a row with where it is, how big, and what it costs
// per second inside. world.js applies every row the same way; render.js and chart.js draw each zone by its kind.
//
// kind   flare (hull), belt (hull, worse when fast), storm (fuel), shear (shoves the ship sideways)
// hull   hull lost per second inside; fuel: fuel lost per second inside
// fast   for belts: above this speed the hull loss doubles

export const HAZARDS = [
  { id: 'cinder-flare', name: 'Cinder flare shell', kind: 'flare', x: 4300, y: -3900, r: 1150, hull: 3, fuel: 0 },
  { id: 'teeth', name: 'The Teeth (rock belt)', kind: 'belt', x: 6300, y: 900, r: 650, hull: 5, fuel: 0, fast: 260 },
  { id: 'static', name: 'Static Veil (ion storm)', kind: 'storm', x: 7600, y: 2900, r: 760, hull: 0, fuel: 2.5 },
  { id: 'shear', name: 'Brann shear', kind: 'shear', x: 10200, y: 1300, r: 520, hull: 0, fuel: 0, push: 70 },
  { id: 'gravel', name: 'Harrow gravel (rock belt)', kind: 'belt', x: 5900, y: 5100, r: 560, hull: 4, fuel: 0, fast: 240 },
  { id: 'murk', name: 'The Murk (ion storm)', kind: 'storm', x: -900, y: 2300, r: 600, hull: 0, fuel: 2 },
];
