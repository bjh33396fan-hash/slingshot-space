// ROLE: Halyard Station's contracts, as data: 8 jobs on the board at launch, each paid when you
// dock home with the Far Beacon. A contract wants either one named dig site (a sample only one
// world holds) or a count of samples of one kind. surface.js checks them; hud.js shows the board.

export const CONTRACTS = [
  { id: 'core', title: 'Ondine deep ice core', site: 'ondine-core', reward: 120 },
  { id: 'rubbing', title: 'Rubbing of the Vow glyph', site: 'vow-glyph', reward: 150 },
  { id: 'recorder', title: 'Kestrel flight recorder', site: 'grave-recorder', reward: 150 },
  { id: 'ore', title: '4 ore samples', kind: 'ore', count: 4, reward: 100 },
  { id: 'bio', title: '2 living samples', kind: 'bio', count: 2, reward: 120 },
  { id: 'bell', title: 'Lumen bell crystal', site: 'lumen-bell', reward: 130 },
  { id: 'voice', title: 'The voice in Echo\'s stone', site: 'echo-voice', reward: 140 },
  { id: 'ice', title: '3 ice samples', kind: 'ice', count: 3, reward: 90 },
];
