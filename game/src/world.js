// ROLE: the rules of SLINGSHOT. One run: launch from Halyard Station with one tank of fuel and an
// 8-minute return window, coast on gravity, scan worlds for data (each scan can refuel, scorch the
// hull, and reveal the next places on the chart), swing round planets to turn for free, grapple the
// Far Beacon and bring it home before the window shuts. Over a landable world the skiff can hold
// orbit and drop its rover instead (surface.js runs the ground game while it is down). Reads the
// map from worlds.js and the dangers from hazards.js; knows nothing about drawing.
import { BODIES, HOME_ID } from './worlds.js';
import { HAZARDS } from './hazards.js';
import { SCAN, SCORE, SHIP, WINDOW_SECONDS } from './config.js';
import { advance, bodyHit, fuelForTurn, forecast } from './physics.js';
import { contractPay, land, landable, surfaceStep } from './surface.js';
import { refitFactor } from './refits.js';

export const EVENT_SCAN = 1;
export const EVENT_REVEAL = 2;
export const EVENT_SWING = 4;
export const EVENT_HURT = 8;
export const EVENT_END = 16;
export const EVENT_TOW = 32;

const BY_ID = new Map(BODIES.map((body) => [body.id, body]));
const HOME = BY_ID.get(HOME_ID);
/** How close (beyond the surface, in radii) a pass must come to count as a gravity swing. */
const SWING_SPHERE = 3.2;
const SWING_MIN_DEGREES = 30;
const TRAIL_EVERY = 8;
const TRAIL_MAX = 1400;
const LOG_MAX = 6;

export function bodyById(id) {
  return BY_ID.get(id);
}

/** The fresh state of a run: docked beside the station, full tank, window open. */
export function freshState() {
  return {
    ship: { x: HOME.x + 150, y: HOME.y - 40, vx: 40, vy: -10, angle: -0.25, fuel: SHIP.fuelMax, hull: SHIP.hullMax, burning: false },
    time: 0,
    known: new Set(BODIES.filter((body) => body.known).map((body) => body.id)),
    scanned: new Set(),
    scan: { id: null, progress: 0 },
    log: [{ t: 0, text: 'Launched from Halyard. One tank. Bring back the Far Beacon.', kind: 'info' }],
    data: 0,
    swings: 0,
    fuelSaved: 0,
    /** The last scan's reveals, { from, ids, t }, drawn as pointers for a few seconds; or null. */
    reveal: null,
    /** The last gravity swing ({ id, path (its stretch of wake), degrees, saved, used, t }), or null. */
    lastSwing: null,
    swing: null,
    tow: false,
    trail: [],
    /** Every 4th wake point of the whole run (never trimmed), and how many wake points so far. */
    route: [],
    trailCount: 0,
    banner: { text: 'LAUNCH', sub: 'Gravity is free. Fuel is not.', age: 0 },
    phase: 'fly',
    endReason: '',
    score: 0,
    steps: 0,
    hazard: null,
    /** The rover's ground game while it is down ({ id, rover, battery, dig, tracks, ... }), or null. */
    landed: null,
    dug: new Set(),
    cargo: { ore: 0, ice: 0, bio: 0, relic: 0, log: 0 },
    landings: 0,
    /** Ids of the refits the rover has dug up and fitted (refits.js). */
    refits: new Set(),
  };
}

export function addLog(state, text, kind) {
  state.log.unshift({ t: state.time, text, kind });
  if (state.log.length > LOG_MAX) state.log.length = LOG_MAX;
}

export function setBanner(state, text, sub) {
  state.banner = { text, sub, age: 0 };
}

/** Seconds left on the return window. */
export function windowLeft(state) {
  return Math.max(0, WINDOW_SECONDS - state.time);
}

export function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

/** The unscanned body in scan range of the ship (nearest first), or null. */
export function scannable(state) {
  let best = null;
  let bestD = Infinity;
  for (let index = 0; index < BODIES.length; index += 1) {
    const body = BODIES[index];
    if (body.scan === null || state.scanned.has(body.id)) continue;
    const d = Math.hypot(body.x - state.ship.x, body.y - state.ship.y) - body.r;
    if (d < SCAN.range && d < bestD) {
      best = body;
      bestD = d;
    }
  }
  return best;
}

/**
 * The place the HUD points at: the nearest known, unscanned body (or home once the beacon is in
 * tow), with its distance, its value, and whether the free-coast course passes inside scan range.
 */
export function target(state, course) {
  let best = null;
  let bestD = Infinity;
  for (let index = 0; index < BODIES.length; index += 1) {
    const body = BODIES[index];
    const wanted = state.tow ? body.id === HOME_ID : state.known.has(body.id) && body.scan !== null && !state.scanned.has(body.id);
    if (!wanted) continue;
    const d = Math.hypot(body.x - state.ship.x, body.y - state.ship.y) - body.r;
    if (d < bestD) {
      best = body;
      bestD = d;
    }
  }
  if (best === null) return null;
  const pass = course === undefined ? undefined : course.passes.get(best.id);
  return {
    body: best,
    distance: Math.max(0, bestD),
    onCourse: pass !== undefined && pass.d < SCAN.range,
    eta: pass !== undefined && pass.d < SCAN.range ? pass.t : null,
    value: best.scan === null ? 0 : best.scan.data,
    danger: course === undefined ? null : hazardAhead(course),
  };
}

/** The first hazard zone the free-coast course runs into, or null when the coast is clear. */
function hazardAhead(course) {
  for (let p = 0; p < course.points.length; p += 1) {
    const point = course.points[p];
    for (let index = 0; index < HAZARDS.length; index += 1) {
      const zone = HAZARDS[index];
      if (Math.hypot(point.x - zone.x, point.y - zone.y) < zone.r) return zone;
    }
  }
  return null;
}

/** Finish scanning `body`: bank its data, apply its fuel and hull, reveal what it reveals. */
export function completeScan(state, body) {
  const scan = body.scan;
  state.scanned.add(body.id);
  state.known.add(body.id);
  state.data += scan.data;
  state.ship.fuel = Math.min(SHIP.fuelMax, Math.max(0, state.ship.fuel + scan.fuel));
  state.ship.hull = Math.min(SHIP.hullMax, state.ship.hull + scan.hull);
  let revealed = 0;
  const fresh = [];
  for (let index = 0; index < scan.reveals.length; index += 1) {
    const id = scan.reveals[index];
    if (!state.known.has(id)) {
      state.known.add(id);
      revealed += 1;
      fresh.push(id);
    }
  }
  if (fresh.length > 0) state.reveal = { from: body.id, ids: fresh, t: state.time };
  if (scan.tow === true) state.tow = true;
  addLog(state, scan.log, scan.hull < 0 ? 'hurt' : scan.fuel > 0 ? 'fuel' : 'data');
  const bits = [`+${scan.data} DATA`];
  if (scan.fuel > 0) bits.push(`+${scan.fuel} FUEL`);
  if (scan.hull !== 0) bits.push(`${scan.hull > 0 ? '+' : ''}${scan.hull} HULL`);
  if (revealed > 0) bits.push(`${revealed} NEW ON CHART`);
  setBanner(state, scan.tow === true ? 'BEACON IN TOW' : `SCANNED ${body.name.toUpperCase()}`, bits.join('  ·  '));
  let events = EVENT_SCAN;
  if (revealed > 0) events |= EVENT_REVEAL;
  if (scan.tow === true) events |= EVENT_TOW;
  return events;
}

/** Follow a pass near a pulling body; when it ends, log the free turn gravity gave. */
function trackSwing(state) {
  const ship = state.ship;
  let near = null;
  for (let index = 0; index < BODIES.length; index += 1) {
    const body = BODIES[index];
    if (body.mass === 0) continue;
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (d < body.r * SWING_SPHERE) near = body;
  }
  const heading = Math.atan2(ship.vy, ship.vx);
  if (state.swing === null && near !== null) {
    state.swing = { id: near.id, heading, fuel: ship.fuel, mark: state.trail.length };
    return 0;
  }
  if (state.swing !== null && (near === null || near.id !== state.swing.id)) {
    const body = BY_ID.get(state.swing.id);
    const swingStart = state.swing.mark;
    let turn = heading - state.swing.heading;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn < -Math.PI) turn += 2 * Math.PI;
    const degrees = Math.round(Math.abs(turn) * 180 / Math.PI);
    const used = state.swing.fuel - ship.fuel;
    state.swing = null;
    if (degrees >= SWING_MIN_DEGREES) {
      const saved = Math.max(0, Math.round(fuelForTurn(speedOf(ship), turn) - used));
      state.swings += 1;
      state.fuelSaved += saved;
      state.data += Math.round((degrees / 6) * refitFactor(state, 'swing'));
      // Remembered for the drawing: where on the wake the swing began, and what it gave.
      state.lastSwing = { id: body.id, path: state.trail.slice(Math.max(0, swingStart - 2)), degrees, saved, used: Math.max(0, Math.round(used)), t: state.time };
      addLog(state, `Swung round ${body.name}: turned ${degrees}°, saved ${saved} fuel.`, 'swing');
      setBanner(state, `SLINGSHOT ${body.name.toUpperCase()}`, `TURNED ${degrees}°  ·  ${saved} FUEL SAVED`);
      return EVENT_SWING;
    }
  }
  return 0;
}

function end(state, won, reason) {
  state.phase = won ? 'won' : 'lost';
  state.endReason = reason;
  state.score = state.data + (won ? SCORE.beaconHome + contractPay(state) + Math.round(state.ship.fuel * SCORE.perFuel) + Math.round(windowLeft(state) * SCORE.perSecond) : 0);
  setBanner(state, won ? 'BEACON HOME' : 'LOST', reason);
  return EVENT_END;
}

/**
 * Advance one step. `input` is { turn: -1 | 0 | 1, thrust: bool, scan: bool, land: bool }. Returns
 * the events that happened as bit flags (EVENT_* here and in surface.js).
 */
export function step(state, dt, input) {
  if (state.phase !== 'fly') return 0;
  const ship = state.ship;
  let events = 0;
  state.time += dt;
  state.steps += 1;
  state.banner.age += dt;
  if (state.landed !== null) {
    // The skiff holds orbit; the rover is on the ground.
    events |= surfaceStep(state, dt, input);
    if (ship.hull <= 0) {
      ship.hull = 0;
      return events | end(state, false, `Rover lost: ${state.hazard !== null ? state.hazard.name : 'too much damage'}.`);
    }
    if (windowLeft(state) <= 0) return events | end(state, false, 'The return window closed with the rover still down.');
    return events;
  }
  if (input.land === true) {
    const ground = landable(state);
    if (ground !== null) return land(state, ground);
  }
  ship.angle += input.turn * SHIP.turn * dt;
  ship.burning = input.thrust && ship.fuel > 0;
  if (ship.burning) ship.fuel = Math.max(0, ship.fuel - SHIP.burn * refitFactor(state, 'burn') * dt);

  let pushX = 0;
  let pushY = 0;
  state.hazard = null;
  for (let index = 0; index < HAZARDS.length; index += 1) {
    const zone = HAZARDS[index];
    const dx = ship.x - zone.x;
    const dy = ship.y - zone.y;
    const d = Math.hypot(dx, dy);
    if (d > zone.r) continue;
    state.hazard = zone;
    let hull = zone.hull;
    if (zone.kind === 'belt' && speedOf(ship) > zone.fast) hull *= 2;
    if (hull > 0) {
      ship.hull -= hull * refitFactor(state, 'hurt') * dt;
      events |= EVENT_HURT;
    }
    if (zone.fuel > 0) ship.fuel = Math.max(0, ship.fuel - zone.fuel * dt);
    if (zone.kind === 'shear') {
      pushX += (-dy / d) * zone.push;
      pushY += (dx / d) * zone.push;
    }
  }
  advance(ship, dt, ship.burning, pushX, pushY);
  if (state.steps % TRAIL_EVERY === 0) {
    state.trail.push({ x: ship.x, y: ship.y });
    if (state.trail.length > TRAIL_MAX) state.trail.shift();
    // The whole run, sampled more sparsely and never trimmed, for the end screen's route map.
    if (state.trailCount % 4 === 0) state.route.push({ x: ship.x, y: ship.y });
    state.trailCount += 1;
  }
  events |= trackSwing(state);

  const near = scannable(state);
  if (input.scan && near !== null) {
    if (state.scan.id !== near.id) state.scan = { id: near.id, progress: 0 };
    state.scan.progress += dt / (SCAN.seconds * refitFactor(state, 'scan'));
    if (state.scan.progress >= 1) {
      state.scan = { id: null, progress: 0 };
      events |= completeScan(state, near);
    }
  } else if (!input.scan) {
    state.scan.progress = Math.max(0, state.scan.progress - dt);
  }

  const hit = bodyHit(ship.x, ship.y);
  if (hit !== null) return events | end(state, false, `Crashed into ${hit.name}.`);
  if (ship.hull <= 0) {
    ship.hull = 0;
    return events | end(state, false, `Hull breached: ${state.hazard !== null ? state.hazard.name : 'too much damage'}.`);
  }
  if (state.tow) {
    const home = Math.hypot(HOME.x - ship.x, HOME.y - ship.y) - HOME.r;
    if (home < 140 && speedOf(ship) < SHIP.dockSpeed) return events | end(state, true, 'Docked at Halyard with the Far Beacon.');
  }
  if (windowLeft(state) <= 0) return events | end(state, false, 'The return window closed.');
  return events;
}

/** The free-coast course from the ship right now, for the HUD and the dashed line. */
export function course(state, seconds, every, dt) {
  return forecast(state.ship, seconds, every, dt);
}
