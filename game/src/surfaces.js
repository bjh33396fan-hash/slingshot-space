// ROLE: the ground of the Halyard Reach, as data: 12 worlds you can drop the rover onto (Corve,
// Mire, Ondine, Kessa, Vow, Grave, Pell, Lumen, Sorrel, Ashfall, Echo and Tern), 33 dig sites and
// 14 ground hazards in all. Each world is a
// row with its colours, the kind of terrain render-surface.js paints, where the lander sets down,
// its hazard patches (what they cost per second) and its dig sites (what each one gives and the
// log line it writes). Adding a landing world is adding a row; surface.js reads every row alike.
//
// ground   base, dark and light colour of the terrain, and the glow colour of its sites
// terrain  craters | cracks | shallows | flows | glyphs | wreck  (the painter render-surface.js uses)
// landmark the one big named feature that makes the ground read as a place (drawn per terrain)
// hazards  { name, x, y, r, hull, battery }: per second inside the patch
// sites    { id, name, kind (ore | ice | bio | relic | log), x, y, data, fuel, hull, log }

/** Every surface is the same size, in surface units (one unit is one screen pixel at zoom 1). */
export const GROUND = { width: 2400, height: 1350 };

export const SURFACES = [
  {
    id: 'corve', ground: ['#8d8173', '#4a4037', '#c2b6a5', '#ffd27a'], terrain: 'craters',
    lander: { x: 520, y: 700 }, landmark: { name: 'Survey pylon field', x: 1250, y: 980 },
    hazards: [{ name: 'Loose scree', x: 1300, y: 420, r: 190, hull: 6, battery: 0 }],
    sites: [
      { id: 'corve-pylon', name: 'Survey pylon', kind: 'log', x: 980, y: 820, data: 30, fuel: 0, hull: 0, log: 'Corve pylon: a 40-year-old survey log. The Kestrel came this way.' },
      { id: 'corve-ore', name: 'Iron seam', kind: 'ore', x: 1560, y: 980, data: 25, fuel: 0, hull: 0, log: 'Corve: cut an iron seam. Ore sample 1 in the hold.' },
      { id: 'corve-ore2', name: 'Crater floor ore', kind: 'ore', x: 1900, y: 430, data: 25, fuel: 0, hull: 0, log: 'Corve: dense ore in the crater floor. The station will pay.' },
    ],
  },
  {
    id: 'mire', ground: ['#2f7f8f', '#123a48', '#7fd0d0', '#9fe8a0'], terrain: 'shallows',
    lander: { x: 700, y: 560 }, landmark: { name: 'Glass reed forest', x: 1150, y: 260 },
    hazards: [{ name: 'Sinking mud', x: 1450, y: 760, r: 230, hull: 0, battery: 9 }],
    sites: [
      { id: 'mire-reed', name: 'Glass reeds', kind: 'bio', x: 1150, y: 380, data: 40, fuel: 0, hull: 0, log: 'Mire: the glass reeds are alive. Bio sample sealed.' },
      { id: 'mire-well', name: 'Methane well', kind: 'ice', x: 1900, y: 900, data: 20, fuel: 25, hull: 0, log: 'Mire: tapped a methane well. +25 fuel pumped up to the skiff.' },
      { id: 'mire-shell', name: 'Spiral shells', kind: 'bio', x: 540, y: 1080, data: 35, fuel: 0, hull: 0, log: 'Mire: spiral shells, still warm. Someone farmed these.' },
    ],
  },
  {
    id: 'ondine', ground: ['#cfe6f0', '#6f97ad', '#f6fdff', '#7ff0d8'], terrain: 'cracks',
    lander: { x: 600, y: 640 }, landmark: { name: 'Frozen spire', x: 1500, y: 380 },
    hazards: [{ name: 'Thin ice', x: 1250, y: 980, r: 210, hull: 8, battery: 0 }],
    sites: [
      { id: 'ondine-core', name: 'Deep ice core', kind: 'ice', x: 1180, y: 520, data: 45, fuel: 0, hull: 0, log: 'Ondine: drilled a deep ice core. The station wants this one.' },
      { id: 'ondine-vent', name: 'Water vent', kind: 'ice', x: 1760, y: 760, data: 20, fuel: 20, hull: 0, log: 'Ondine: a water vent. +20 fuel cracked from the ice.' },
      { id: 'ondine-fish', name: 'Frozen swimmer', kind: 'bio', x: 2050, y: 330, data: 60, fuel: 0, hull: 0, log: 'Ondine: something with fins, frozen mid-stroke. Bio sample sealed.' },
      { id: 'ondine-ore', name: 'Blue ore', kind: 'ore', x: 380, y: 1100, data: 25, fuel: 0, hull: 0, log: 'Ondine: blue ore under the frost. Ore in the hold.' },
    ],
  },
  {
    id: 'kessa', ground: ['#4a2420', '#1e0e0c', '#a2502e', '#ff9c4a'], terrain: 'flows',
    lander: { x: 560, y: 520 }, landmark: { name: 'Kessa caldera', x: 1500, y: 300 },
    hazards: [
      { name: 'Lava river', x: 1250, y: 700, r: 200, hull: 14, battery: 0 },
      { name: 'Ash vent', x: 1850, y: 360, r: 150, hull: 9, battery: 4 },
    ],
    sites: [
      { id: 'kessa-glass', name: 'Fire glass', kind: 'ore', x: 980, y: 1020, data: 45, fuel: 0, hull: 0, log: 'Kessa: fire glass, still hot. Worth the scorch marks.' },
      { id: 'kessa-ore', name: 'Molten seam', kind: 'ore', x: 1660, y: 980, data: 45, fuel: 0, hull: 0, log: 'Kessa: scooped a molten seam. Ore in the hold.' },
      { id: 'kessa-forge', name: 'Old forge', kind: 'relic', x: 2120, y: 760, data: 90, fuel: 0, hull: 0, log: 'Kessa: a forge, carved, cold for a thousand years. The Vow builders.' },
    ],
  },
  {
    id: 'vow', ground: ['#3b3550', '#191526', '#7a6fa0', '#d8b4ff'], terrain: 'glyphs',
    lander: { x: 640, y: 680 }, landmark: { name: 'The Ring Gate', x: 1550, y: 720 },
    hazards: [{ name: 'Humming stones', x: 1500, y: 420, r: 170, hull: 0, battery: 12 }],
    sites: [
      { id: 'vow-glyph', name: 'Ring glyph', kind: 'relic', x: 1200, y: 760, data: 80, fuel: 0, hull: 0, log: 'Vow: took a rubbing of the ring glyph. It is a map, and the Beacon is on it.' },
      { id: 'vow-door', name: 'Sealed door', kind: 'relic', x: 1900, y: 980, data: 70, fuel: 0, hull: 10, log: 'Vow: the sealed door opened a crack. Air inside. Hull patched +10 from its stores.' },
      { id: 'vow-ore', name: 'Carved ore', kind: 'ore', x: 420, y: 1120, data: 25, fuel: 0, hull: 0, log: 'Vow: ore cut into blocks, stacked, left. Ore in the hold.' },
      { id: 'vow-moss', name: 'Light moss', kind: 'bio', x: 2080, y: 380, data: 40, fuel: 0, hull: 0, log: 'Vow: moss that glows when the rover lamps touch it.' },
    ],
  },
  {
    id: 'grave', ground: ['#8a6a52', '#3a2a22', '#c49a74', '#ffb454'], terrain: 'wreck',
    lander: { x: 800, y: 720 }, landmark: { name: 'Wreck of the Kestrel', x: 1330, y: 600 },
    hazards: [
      { name: 'Live reactor', x: 1250, y: 1010, r: 150, hull: 12, battery: 0 },
      { name: 'Debris field', x: 1950, y: 1080, r: 200, hull: 5, battery: 0 },
    ],
    sites: [
      { id: 'grave-recorder', name: 'Kestrel recorder', kind: 'log', x: 1000, y: 820, data: 60, fuel: 0, hull: 0, log: 'Grave: the Kestrel flight recorder. Her last words point at the Beacon.' },
      { id: 'grave-tank', name: 'Kestrel fuel tank', kind: 'ore', x: 1600, y: 860, data: 15, fuel: 30, hull: 0, log: 'Grave: the Kestrel tank still held fuel. +30 pumped to the skiff.' },
      { id: 'grave-plate', name: 'Hull plate', kind: 'ore', x: 2120, y: 1120, data: 20, fuel: 0, hull: 20, log: 'Grave: salvaged a hull plate. Hull +20.' },
    ],
  },
  {
    id: 'pell', ground: ['#7d7186', '#3b3344', '#b9adc4', '#9fe8ff'], terrain: 'craters',
    lander: { x: 640, y: 620 }, landmark: { name: 'Frost crater rim', x: 1500, y: 520 },
    hazards: [{ name: 'Crater drop', x: 1700, y: 1000, r: 200, hull: 7, battery: 0 }],
    sites: [
      { id: 'pell-frost', name: 'Crater frost', kind: 'ice', x: 1200, y: 760, data: 25, fuel: 15, hull: 0, log: 'Pell: scraped crater frost into the tank. +15 fuel.' },
      { id: 'pell-ore', name: 'Dark ore', kind: 'ore', x: 1950, y: 600, data: 30, fuel: 0, hull: 0, log: 'Pell: dark ore that eats the lamp light. Sample in the hold.' },
    ],
  },
  {
    id: 'lumen', ground: ['#b7b4e6', '#5a5694', '#ecebff', '#d8b4ff'], terrain: 'cracks',
    lander: { x: 700, y: 680 }, landmark: { name: 'Bell crystal spires', x: 1450, y: 420 },
    hazards: [{ name: 'Singing shards', x: 1400, y: 1000, r: 200, hull: 6, battery: 4 }],
    sites: [
      { id: 'lumen-bell', name: 'Bell crystal', kind: 'relic', x: 1250, y: 620, data: 70, fuel: 0, hull: 0, log: 'Lumen: cut a bell crystal. It still rings with the Beacon\'s pulse.' },
      { id: 'lumen-ice', name: 'Blue melt', kind: 'ice', x: 1900, y: 820, data: 25, fuel: 15, hull: 0, log: 'Lumen: blue meltwater under the spires. +15 fuel.' },
      { id: 'lumen-moth', name: 'Glass moths', kind: 'bio', x: 520, y: 1080, data: 55, fuel: 0, hull: 0, log: 'Lumen: glass moths sleeping in the cracks. Bio sample sealed.' },
    ],
  },
  {
    id: 'sorrel', ground: ['#3c8c74', '#163f35', '#8fdcbc', '#9fe8a0'], terrain: 'shallows',
    lander: { x: 620, y: 600 }, landmark: { name: 'Kelp towers', x: 1500, y: 360 },
    hazards: [{ name: 'Tide pull', x: 1500, y: 950, r: 230, hull: 0, battery: 10 }],
    sites: [
      { id: 'sorrel-kelp', name: 'Tower kelp', kind: 'bio', x: 1350, y: 560, data: 40, fuel: 0, hull: 0, log: 'Sorrel: kelp taller than the station. Bio sample sealed.' },
      { id: 'sorrel-well', name: 'Brine well', kind: 'ice', x: 2000, y: 760, data: 20, fuel: 20, hull: 0, log: 'Sorrel: cracked a brine well. +20 fuel.' },
    ],
  },
  {
    id: 'ashfall', ground: ['#5b4038', '#241614', '#a0705a', '#ff9a5a'], terrain: 'flows',
    lander: { x: 560, y: 560 }, landmark: { name: 'Ash cone', x: 1550, y: 330 },
    hazards: [{ name: 'Ember field', x: 1300, y: 950, r: 220, hull: 12, battery: 0 }],
    sites: [
      { id: 'ashfall-glass', name: 'Black glass', kind: 'ore', x: 1150, y: 640, data: 40, fuel: 0, hull: 0, log: 'Ashfall: black glass, still warm. Ore sample in the hold.' },
      { id: 'ashfall-vent', name: 'Vent spores', kind: 'bio', x: 2000, y: 700, data: 60, fuel: 0, hull: 0, log: 'Ashfall: something grows on the vents. Bio sample sealed.' },
    ],
  },
  {
    id: 'echo', ground: ['#6e5f80', '#2e2638', '#b8a6cc', '#d8b4ff'], terrain: 'glyphs',
    lander: { x: 640, y: 700 }, landmark: { name: 'The Listening Arch', x: 1550, y: 620 },
    hazards: [{ name: 'Echo field', x: 1250, y: 1050, r: 210, hull: 0, battery: 12 }],
    sites: [
      { id: 'echo-voice', name: 'Recorded voice', kind: 'log', x: 1150, y: 560, data: 60, fuel: 0, hull: 0, log: 'Echo: a voice in the stone repeats the Kestrel\'s last call.' },
      { id: 'echo-tablet', name: 'Star tablet', kind: 'relic', x: 1950, y: 900, data: 80, fuel: 0, hull: 0, log: 'Echo: a tablet maps stars no chart has. Relic in the hold.' },
    ],
  },
  {
    id: 'tern', ground: ['#8a7a62', '#40372a', '#c8b898', '#ffd27a'], terrain: 'craters',
    lander: { x: 600, y: 640 }, landmark: { name: 'Last outpost', x: 1450, y: 480 },
    hazards: [{ name: 'Dust devils', x: 1750, y: 1000, r: 200, hull: 5, battery: 5 }],
    sites: [
      { id: 'tern-cache', name: 'Outpost cache', kind: 'log', x: 1250, y: 700, data: 40, fuel: 20, hull: 10, log: 'Tern: an outpost cache. +20 fuel, hull +10, and a crew diary.' },
      { id: 'tern-ore', name: 'Edge ore', kind: 'ore', x: 2000, y: 560, data: 35, fuel: 0, hull: 0, log: 'Tern: ore from the edge of the Reach. Sample in the hold.' },
    ],
  },
];
