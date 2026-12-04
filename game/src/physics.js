// ROLE: the flight model of SLINGSHOT: gravity from every body that pulls, thrust along the nose,
// drift that never stops on its own, the crash test, and the forecast that traces the dashed course
// line the player steers by (where you will coast for free if you burn nothing more).
import { BODIES } from './worlds.js';
import { GRAVITY, SHIP } from './config.js';

const PULLERS = BODIES.filter((body) => body.mass > 0);

/** Gravity acceleration at (x, y) from every body that pulls. */
export function gravityAt(x, y) {
  let ax = 0;
  let ay = 0;
  for (let index = 0; index < PULLERS.length; index += 1) {
    const body = PULLERS[index];
    const dx = body.x - x;
    const dy = body.y - y;
    const d2 = dx * dx + dy * dy + GRAVITY.soften * GRAVITY.soften;
    const d = Math.sqrt(d2);
    const a = (GRAVITY.G * body.mass) / d2;
    ax += (a * dx) / d;
    ay += (a * dy) / d;
  }
  return { ax, ay };
}

/** The body whose surface (x, y) is inside, or null. The station and the beacon are never hit. */
export function bodyHit(x, y) {
  for (let index = 0; index < BODIES.length; index += 1) {
    const body = BODIES[index];
    if (body.kind === 'port' || body.kind === 'beacon') continue;
    const dx = body.x - x;
    const dy = body.y - y;
    if (dx * dx + dy * dy < body.r * body.r) return body;
  }
  return null;
}

/**
 * Advance a ship-like { x, y, vx, vy, angle } by dt: gravity always, thrust along the nose when
 * `burning`, plus any extra push (ax, ay) from a hazard. Semi-implicit Euler, stable at STEP.
 */
export function advance(ship, dt, burning, pushX = 0, pushY = 0) {
  const g = gravityAt(ship.x, ship.y);
  let ax = g.ax + pushX;
  let ay = g.ay + pushY;
  if (burning) {
    ax += Math.cos(ship.angle) * SHIP.thrust;
    ay += Math.sin(ship.angle) * SHIP.thrust;
  }
  ship.vx += ax * dt;
  ship.vy += ay * dt;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
}

/**
 * The free-coast forecast: where the ship goes from now with the engine off. Returns the sampled
 * points, the body it would crash into (or null), and its closest pass of each body it comes near.
 */
export function forecast(ship, seconds, every, dt) {
  const probe = { x: ship.x, y: ship.y, vx: ship.vx, vy: ship.vy, angle: ship.angle };
  const points = [];
  const passes = new Map();
  let crash = null;
  const steps = Math.round(seconds / dt);
  for (let index = 0; index < steps; index += 1) {
    advance(probe, dt, false);
    if (index % every === 0) points.push({ x: probe.x, y: probe.y });
    for (let b = 0; b < BODIES.length; b += 1) {
      const body = BODIES[b];
      const d = Math.hypot(body.x - probe.x, body.y - probe.y) - body.r;
      const best = passes.get(body.id);
      if (d < 900 && (best === undefined || d < best.d)) passes.set(body.id, { d, x: probe.x, y: probe.y, t: index * dt });
    }
    const hit = bodyHit(probe.x, probe.y);
    if (hit !== null) {
      crash = { body: hit, x: probe.x, y: probe.y, t: index * dt };
      points.push({ x: probe.x, y: probe.y });
      break;
    }
  }
  return { points, crash, passes };
}

/** Fuel a turn of `angle` radians at `speed` would have cost with the engine alone. */
export function fuelForTurn(speed, angle) {
  const dv = 2 * speed * Math.sin(Math.abs(angle) / 2);
  return (dv / SHIP.thrust) * SHIP.burn;
}
