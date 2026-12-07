# SLINGSHOT: One Tank to the Far Beacon

[![best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/bjh33396fan-hash/slingshot-space/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/bjh33396fan-hash/slingshot-space/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A space exploration game where **fuel is the route**. You fly the survey skiff out of Halyard
Station with one tank and an 8-minute return window. Gravity bends your course for free; every
burn costs fuel you cannot buy back. The dashed line in front of the ship is where you will coast
if you burn nothing more, and the next-world card says whether that free coast reaches it.

- **Explore:** 20 places in the Halyard Reach: Halyard Station, 17 worlds (4 rock, 4 ice, 2 ocean,
  2 lava, 3 gas giants and 2 carved ruins), the star Cinder and the Far Beacon. Only 2 are on the
  chart at launch; each scan reveals the next ones and points at them with their distance.
- **Decide:** scans can refuel you (Ondine +35, Mire +30, Grave +25, Sorrel +20, Quill +15, Tern
  +15, Pell +10), scorch you (Kessa -15, Cinder -10, Ashfall -10) or point the way (Vow, Lumen and
  the Kestrel wreck on Grave lead to the Beacon). The far worlds pay the most data: Nadir, at the
  edge, pays 120; the ruin Echo pays 90.
- **Swing:** pass close to a planet and gravity turns you for free; the arc you just flew lights
  up with the degrees it turned you and the fuel that turn would have cost on the engine.
- **Land:** over 12 scanned worlds (Corve, Mire, Ondine, Kessa, Vow, Grave, Pell, Lumen, Sorrel,
  Ashfall, Echo and Tern) the skiff can hold
  orbit and drop the rover THISTLE (L). Each world has its own ground (crater fields, ice cracks,
  shallows, lava flows, carved glyphs, the wreck of the Kestrel), 33 dig sites in all and 14 ground
  hazards (lava, thin ice, a live reactor...). Drive on a 25-second battery, dig for data, fuel,
  hull and samples, and get back to the lander before the battery or the window runs out: the
  return window keeps running while you are down.
- **Contracts:** Halyard Station posts 8 jobs worth 1,000 in all (the Ondine ice core, the Vow
  glyph rubbing, the Kestrel recorder, the Lumen bell crystal, the voice in Echo's stone, 4 ore
  samples, 2 living samples, 3 ice samples), paid when you dock.
- **Refits:** 6 of the dig sites hold parts the skiff fits on the spot, and each changes the rest
  of the run: Cold cells (Ondine, rover battery lasts longer), Forge drill (Kessa, faster digs),
  Ward plating (Vow, hazards hurt less), Kestrel nav-log (Grave, faster scans), Kestrel fuel
  baffles (Grave, the engine burns 20% less) and Star tablet charts (Echo, slingshots bank double
  data). Where you land decides what you fly home with.
- **Danger:** 6 hazard zones: the Cinder flare shell, two rock belts (the Teeth, Harrow gravel),
  two ion storms that drain fuel (the Static Veil, the Murk) and the Brann shear (shoves you
  sideways). The next-world card warns when your free coast runs into one and what it costs. Crash
  into a world, lose the hull or let the window shut and the run is lost.
- **Win:** grapple the Far Beacon and dock it at Halyard under 90 m/s. Score = data + 500 for the
  Beacon + contracts filled + 3 per unit of fuel left + 1 per second left on the window.

Controls: W or Up to thrust (or drive), A/D or Left/Right to turn, hold E or Space to scan (or
dig), L to drop the rover or lift off, M for the sector chart, P to pause, Enter to launch. On
touch: hold the left half of the screen to turn, the right half to thrust.

## Run it

Open `game/index.html` through any static server (`node serve.ts`, then http://localhost:8080).
It is plain HTML, canvas and ES modules: no library, no network request, no build step.

## Code

| file | job |
| --- | --- |
| `game/src/worlds.js` | the map as data: the 20 places, their pull, look and what each scan gives and reveals |
| `game/src/hazards.js` | the 6 hazard zones as data |
| `game/src/surfaces.js` | the ground as data: 12 landable worlds, 33 dig sites, 14 ground hazards |
| `game/src/contracts.js` | the station's 8 contracts as data |
| `game/src/refits.js` | the 6 refits the rover can dig up, and the rule each one changes |
| `game/src/config.js` | every tuning number: thrust, fuel burn, gravity, scan range, rover, window, scoring |
| `game/src/physics.js` | gravity, thrust and drift, the crash test, the free-coast forecast |
| `game/src/world.js` | the rules of a run: scans, reveals, swings, hazards, towing, win and loss |
| `game/src/surface.js` | the rules of the ground: drop, drive, battery, dig, lift off, contracts |
| `game/src/painters.js` | the look of each kind of place and of the skiff |
| `game/src/render.js` | the space view through the follow camera (the skiff grows when the camera closes in), with the swing arc and scan pointers |
| `game/src/chart.js` | the sector chart (with the next two legs priced in distance, fuel and seconds) and the end screen's route map |
| `game/src/render-surface.js` | the ground view: terrain, landmark, sites, hazards, lander, rover |
| `game/src/hud.js` | fuel, hull, window, log, next-world card, battery; on the lander pad the hold, refits and contract board; chart legend |
| `game/src/screens.js` | the title card and the end-of-run score card |
| `game/src/input.js` | keyboard and touch controls |
| `game/src/pilot.js` | the demo pilot that flies (and drives) the title screen and the screenshot scenes |
| `game/src/shots.js` | the screenshot scenes (`?shot=swing` the cover, `ground`, `ice`, `chart`, `home`); shots.json shoots the first four |
| `game/src/main.js` | the loop and the screens |
| `main.ts` | hands the game in for make.fun |

Entry for [make.fun: Make the best space exploration game](https://make.fun/c/best-space-exploration-game-20261204-1200). MIT licence.
