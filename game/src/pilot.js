// ROLE: the demo pilot. Flies a route of places the way a careful player would: point the course
// at the next world, burn only when the coast line misses it, hold the scan key once in range, and
// burn sideways when the forecast ends in a crash; on the worlds it is told to land on, drop the
// rover, drive it site to site, dig, and lift off before the battery runs low. The screenshot
// scenes and the title screen's attract mode use it, so every staged frame is real play.
import { ROVER, SCAN, STEP } from './config.js';
import { bodyById, course, speedOf } from './world.js';
import { diggable, landable, sitesLeft, surfaceOf } from './surface.js';

/** Cruise speed the pilot aims for, in world units per second. */
const CRUISE = 190;
/** Velocity error (units per second) the pilot tolerates before it burns. */
const SLACK = 30;
/** How far ahead (seconds) it checks for a crash. */
const LOOK = 9;
/** The last free-coast check of the goal (refreshed every 12 steps; it is the costly part). */
let coastCheck;
/** The body the pilot is climbing away from, and until when (null when not). */
let avoiding = null;

/** Forget the pilot's memory, for a fresh run. */
export function resetPilot() {
  coastCheck = undefined;
  avoiding = null;
}

function wrap(angle) {
  let a = angle;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/** Steering input toward the wanted heading: turn first, burn once the nose is close. */
function steer(ship, wanted, burn) {
  const off = wrap(wanted - ship.angle);
  const turn = Math.abs(off) < 0.05 ? 0 : off > 0 ? 1 : -1;
  return { turn, thrust: burn && Math.abs(off) < 0.35, scan: false };
}

/**
 * One step of input for `state` flying toward the body with id `goal`. Returns
 * { turn, thrust, scan, land } exactly as the keyboard would give it. Over a world in `drops`
 * that it has just scanned it drops the rover, and while the rover is down it drives it.
 */
export function pilot(state, goal, drops = []) {
  if (state.landed !== null) return roverPilot(state);
  const ground = landable(state);
  if (ground !== null && drops.includes(ground.id) && sitesLeft(state, ground).length === ground.sites.length) {
    return { turn: 0, thrust: false, scan: false, land: true };
  }
  const ship = state.ship;
  const body = bodyById(goal);
  const dx = body.x - ship.x;
  const dy = body.y - ship.y;
  const dist = Math.hypot(dx, dy) - body.r;
  const inRange = dist < SCAN.range * 0.8;

  const ahead = course(state, LOOK, 4, STEP * 2);
  if (ahead.crash !== null) avoiding = { body: ahead.crash.body, until: state.time + 1.5 };
  if (avoiding !== null && state.time < avoiding.until) {
    // Climb out: away from the surface, leaning the way the ship already circles.
    const from = avoiding.body;
    const away = Math.atan2(ship.y - from.y, ship.x - from.x);
    const spin = (ship.x - from.x) * ship.vy - (ship.y - from.y) * ship.vx;
    const input = steer(ship, away + (spin >= 0 ? 0.7 : -0.7), true);
    input.scan = inRange;
    return input;
  }
  avoiding = null;

  // Coast when the free course already passes inside scan range: that fuel stays in the tank.
  if (!inRange && (state.steps % 12 === 0 || coastCheck === undefined || coastCheck.goal !== goal)) {
    coastCheck = { goal, pass: course(state, 40, 8, STEP * 3).passes.get(goal) };
  }
  const pass = coastCheck === undefined ? undefined : coastCheck.pass;
  const coasting = (!inRange && pass !== undefined && pass.d < SCAN.range * 0.6) || state.swing !== null;

  // Wanted velocity: toward the goal at cruise speed, slowing to orbit speed when close.
  const speed = inRange ? 60 : Math.min(CRUISE, 40 + dist * 0.25);
  const ux = dx / Math.hypot(dx, dy);
  const uy = dy / Math.hypot(dx, dy);
  const ex = ux * speed - ship.vx;
  const ey = uy * speed - ship.vy;
  const error = Math.hypot(ex, ey);
  const input = steer(ship, Math.atan2(ey, ex), !coasting && error > SLACK && (!inRange || speedOf(ship) > 120));
  input.scan = inRange;
  return input;
}

/** Battery below this, the rover pilot stops digging and heads back to the lander. */
const RESERVE = 30;

/**
 * Drive the rover: to the nearest undug site, hold E there, and when the sites are done or the
 * battery runs low, back to the lander and lift off.
 */
function roverPilot(state) {
  const ground = state.landed;
  const rover = ground.rover;
  const surface = surfaceOf(ground.id);
  if (diggable(state) !== null) return { turn: 0, thrust: false, scan: true, land: false };
  let goal = surface.lander;
  if (ground.battery > RESERVE) {
    let bestD = Infinity;
    const left = sitesLeft(state, surface);
    for (let index = 0; index < left.length; index += 1) {
      const d = Math.hypot(left[index].x - rover.x, left[index].y - rover.y);
      if (d < bestD) {
        goal = left[index];
        bestD = d;
      }
    }
  }
  const dx = goal.x - rover.x;
  const dy = goal.y - rover.y;
  const d = Math.hypot(dx, dy);
  if (goal === surface.lander && d < ROVER.landerRange * 0.8) return { turn: 0, thrust: false, scan: false, land: true };
  const off = wrap(Math.atan2(dy, dx) - rover.angle);
  return {
    turn: Math.abs(off) < 0.06 ? 0 : off > 0 ? 1 : -1,
    thrust: Math.abs(off) < 0.6 && (d > 140 || rover.speed < 70),
    scan: false,
    land: false,
  };
}
