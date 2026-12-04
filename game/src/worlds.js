// ROLE: the map of the Halyard Reach, as data: 14 places (a station, 11 worlds, a star and the Far
// Beacon), each one a row with its position, size, pull, look and what scanning it gives back,
// including which places it reveals next. Adding a world is adding a row; physics.js, world.js and
// render.js read every row the same way.
//
// kind    picks the painter in render.js: port, rock, ice, ocean, lava, gas, ruin, star, beacon
// mass    gravity pull (G * mass); 0 means the body does not pull at all
// known   true when the place is on the chart at launch; the rest appear as scans reveal them
// scan    data points, fuel and hull change, the places it reveals, and the log line it writes

export const BODIES = [
  {
    id: 'halyard', name: 'Halyard Station', kind: 'port', x: 0, y: 0, r: 70, mass: 0, known: true,
    colors: ['#c9d3e0', '#5e6b80'],
    scan: null,
  },
  {
    id: 'corve', name: 'Corve', kind: 'rock', x: 1500, y: -600, r: 120, mass: 4.5e6, known: true,
    colors: ['#a89c8c', '#4f463d'],
    scan: { data: 20, fuel: 0, hull: 0, reveals: ['thessaly', 'mire'], log: 'Corve: old survey pylon still pinging. Two new worlds on the chart.' },
  },
  {
    id: 'thessaly', name: 'Thessaly', kind: 'gas', x: 3600, y: 700, r: 320, mass: 3.8e7, known: false,
    colors: ['#e9b46a', '#a5552f', '#f6dca4'], rings: false,
    scan: { data: 40, fuel: 0, hull: 0, reveals: ['ondine', 'kessa', 'cinder'], log: 'Thessaly: storm bands read like a map. Ondine and Kessa beyond.' },
  },
  {
    id: 'mire', name: 'Mire', kind: 'ocean', x: 2300, y: 2500, r: 150, mass: 7e6, known: false,
    colors: ['#3fa0c8', '#123d63'],
    scan: { data: 30, fuel: 30, hull: 0, reveals: ['vow'], log: 'Mire: skimmed spray from the sea. +30 fuel. A ruin signal to the south.' },
  },
  {
    id: 'cinder', name: 'Cinder', kind: 'star', x: 4300, y: -3900, r: 420, mass: 6.5e7, known: false,
    colors: ['#fff3c4', '#ff9a3c', '#d2401c'],
    scan: { data: 110, fuel: 0, hull: -10, reveals: ['pell'], log: 'Cinder: close pass for a corona reading. Hull scorched -10. Pell spotted.' },
  },
  {
    id: 'ondine', name: 'Ondine', kind: 'ice', x: 6000, y: -1500, r: 130, mass: 6e6, known: false,
    colors: ['#e6f6ff', '#7fb2d6'],
    scan: { data: 30, fuel: 35, hull: 0, reveals: ['brann'], log: 'Ondine: cracked an ice shelf for water. +35 fuel. Brann rising.' },
  },
  {
    id: 'kessa', name: 'Kessa', kind: 'lava', x: 5500, y: 2800, r: 140, mass: 8e6, known: false,
    colors: ['#ff6a2a', '#3a1a14'],
    scan: { data: 60, fuel: 0, hull: -15, reveals: ['grave'], log: 'Kessa: lava vent spat at the hull -15. A wreck beacon further out.' },
  },
  {
    id: 'vow', name: 'Vow', kind: 'ruin', x: 900, y: 4200, r: 100, mass: 3e6, known: false,
    colors: ['#8c8fa6', '#2e2f40', '#7ff0d8'],
    scan: { data: 50, fuel: 0, hull: 0, reveals: ['lumen'], log: 'Vow: carved ring, star map inside. The Far Beacon lies past Lumen.' },
  },
  {
    id: 'pell', name: 'Pell', kind: 'rock', x: 7200, y: -3700, r: 80, mass: 2.5e6, known: false,
    colors: ['#b7a4c9', '#4a3a5c'],
    scan: { data: 40, fuel: 10, hull: 0, reveals: ['nadir'], log: 'Pell: frost in the craters. +10 fuel. Something dark at the edge: Nadir.' },
  },
  {
    id: 'brann', name: 'Brann', kind: 'gas', x: 8600, y: 300, r: 280, mass: 3.2e7, known: false,
    colors: ['#8fd1c2', '#2f6f7a', '#d8f4ea'], rings: true,
    scan: { data: 50, fuel: 0, hull: 0, reveals: ['lumen', 'grave'], log: 'Brann: rings hum on the scanner. Lumen and a wreck field in range.' },
  },
  {
    id: 'grave', name: 'Grave', kind: 'rock', x: 9300, y: 3000, r: 120, mass: 5e6, known: false,
    colors: ['#6f6a66', '#26221f'],
    scan: { data: 40, fuel: 25, hull: 20, reveals: ['beacon'], log: 'Grave: wreck of the Kestrel. Salvaged +25 fuel, patched hull +20. Its log points to the Beacon.' },
  },
  {
    id: 'lumen', name: 'Lumen', kind: 'ice', x: 10100, y: -2100, r: 110, mass: 4.5e6, known: false,
    colors: ['#d9c8ff', '#6c56b8'],
    scan: { data: 80, fuel: 0, hull: 0, reveals: ['beacon'], log: 'Lumen: crystal spires ring like a bell. The Far Beacon answers.' },
  },
  {
    id: 'nadir', name: 'Nadir', kind: 'ice', x: 12000, y: -4200, r: 95, mass: 3e6, known: false,
    colors: ['#3d4a6b', '#0f1424'],
    scan: { data: 120, fuel: 0, hull: 0, reveals: [], log: 'Nadir: black ice, older than the Reach. Furthest world on record.' },
  },
  {
    id: 'beacon', name: 'Far Beacon', kind: 'beacon', x: 11600, y: 500, r: 46, mass: 0, known: false,
    colors: ['#7ff0d8', '#1a6b62'],
    scan: { data: 100, fuel: 0, hull: 0, reveals: [], log: 'Far Beacon: grappled and in tow. Bring it home to Halyard before the window shuts.', tow: true },
  },
];

/** The id of the station the beacon must be brought back to. */
export const HOME_ID = 'halyard';
