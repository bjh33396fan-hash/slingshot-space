// ROLE: the demo pilot. Flies a route of places the way a careful player would: point the course
// at the next world, burn only when the coast line misses it, hold the scan key once in range, and
// burn sideways when the forecast ends in a crash. The screenshot scenes and the title screen's
// attract mode use it, so every staged frame is real play under the real rules.
import { SCAN, STEP } from './config.js';
import { bodyById, course, speedOf } from './world.js';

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
 * { turn, thrust, scan } exactly as the keyboard would give it.
 */
export function pilot(state, goal) {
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
  const coasting = (!inRange && pass !== undefined && pass.d < SCAN.range * 0.6) || (state.swing !== null && state.swing.id !== goal);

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
