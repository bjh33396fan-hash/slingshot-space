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
- **Swing:** pass close to a planet and gravity turns you for free; the log tells you how many
  degrees it turned you and how much fuel that turn would have cost on the engine.
- **Danger:** 6 hazard zones: the Cinder flare shell, two rock belts (the Teeth, Harrow gravel),
  two ion storms that drain fuel (the Static Veil, the Murk) and the Brann shear (shoves you
  sideways). The next-world card warns when your free coast runs into one and what it costs. Crash
  into a world, lose the hull or let the window shut and the run is lost.
- **Win:** grapple the Far Beacon and dock it at Halyard under 90 m/s. Score = data + 500 for the
  Beacon + 3 per unit of fuel left + 1 per second left on the window.

Controls: W or Up to thrust, A/D or Left/Right to turn, hold E or Space to scan, M for the sector
chart, P to pause, Enter to launch. On touch: hold the left half of the screen to turn, the right
half to thrust.

## Run it

Open `game/index.html` through any static server (`node serve.ts`, then http://localhost:8080).
It is plain HTML, canvas and ES modules: no library, no network request, no build step.

## Code

| file | job |
| --- | --- |
| `game/src/worlds.js` | the map as data: the 20 places, their pull, look and what each scan gives and reveals |
| `game/src/hazards.js` | the 6 hazard zones as data |
| `game/src/config.js` | every tuning number: thrust, fuel burn, gravity, scan range, window, scoring |
| `game/src/physics.js` | gravity, thrust and drift, the crash test, the free-coast forecast |
| `game/src/world.js` | the rules of a run: scans, reveals, swings, hazards, towing, win and loss |
| `game/src/painters.js` | the look of each kind of place and of the skiff |
| `game/src/render.js` | the space view through the follow camera, and the sector chart |
| `game/src/hud.js` | fuel, hull, window clock, discovery log, next-world card, title and end screens |
| `game/src/input.js` | keyboard and touch controls |
| `game/src/pilot.js` | the demo pilot that flies the title screen and the screenshot scenes |
| `game/src/shots.js` | the 4 screenshot scenes (`?shot=chart`, `swing`, `scan`, `home`) |
| `game/src/main.js` | the loop and the screens |
| `main.ts` | hands the game in for make.fun |

Entry for [make.fun: Make the best space exploration game](https://make.fun/c/best-space-exploration-game-20261204-1200). MIT licence.
