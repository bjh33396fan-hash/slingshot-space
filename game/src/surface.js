// ROLE: the rules of the ground game. Over a scanned world in surfaces.js the skiff can hold orbit
// and drop its rover (L): drive it (W/A/D) across the terrain, dodge the hazard patches, dig the
// sites (hold E) for data, fuel, hull and samples, then drive back to the lander and lift off (L).
// The return window keeps running the whole time, so every landing is a trade. Some finds are
// refits (refits.js) fitted on the spot. Also the contract
// board: which of contracts.js's jobs the samples in the hold have already filled.
import { GROUND, SURFACES } from './surfaces.js';
import { CONTRACTS } from './contracts.js';
import { ROVER, SCAN } from './config.js';
import { addLog, bodyById, setBanner } from './world.js';
import { refitAt, refitFactor } from './refits.js';

export const EVENT_LAND = 64;
export const EVENT_DIG = 128;
export const EVENT_LIFT = 256;

const BY_ID = new Map(SURFACES.map((surface) => [surface.id, surface]));
const TRACK_EVERY = 5;
const TRACK_MAX = 600;

/** The ground of world `id`, or null when it cannot be landed on. */
export function surfaceOf(id) {
  return BY_ID.get(id) ?? null;
}

/** True when contract `c` is filled by what is in the hold. */
export function contractDone(state, c) {
  return c.site !== undefined ? state.dug.has(c.site) : state.cargo[c.kind] >= c.count;
}

/** The pay for every filled contract, banked when the Beacon docks. */
export function contractPay(state) {
  let pay = 0;
  for (let index = 0; index < CONTRACTS.length; index += 1) if (contractDone(state, CONTRACTS[index])) pay += CONTRACTS[index].reward;
  return pay;
}

/** The scanned, landable world under the skiff right now (within scan range), or null. */
export function landable(state) {
  if (state.landed !== null || state.ship.fuel < ROVER.dropFuel) return null;
  for (let index = 0; index < SURFACES.length; index += 1) {
    const surface = SURFACES[index];
    if (!state.scanned.has(surface.id)) continue;
    const body = bodyById(surface.id);
    if (Math.hypot(body.x - state.ship.x, body.y - state.ship.y) - body.r < SCAN.range) return surface;
  }
  return null;
}

/** Sites on this ground still to dig. */
export function sitesLeft(state, surface) {
  return surface.sites.filter((site) => !state.dug.has(site.id));
}

/** Drop the rover onto `surface`; the skiff freezes in orbit until it comes back. */
export function land(state, surface) {
  const body = bodyById(surface.id);
  state.ship.fuel -= ROVER.dropFuel;
  state.ship.burning = false;
  state.landings += 1;
  state.landed = {
    id: surface.id,
    rover: { x: surface.lander.x + 70, y: surface.lander.y, angle: 0, speed: 0 },
    battery: ROVER.battery,
    dig: { id: null, progress: 0 },
    tracks: [],
    haul: 0,
    flat: false,
  };
  addLog(state, `Dropped the rover on ${body.name}. The skiff holds orbit; the window keeps running.`, 'info');
  setBanner(state, `ROVER DOWN ON ${body.name.toUpperCase()}`, `${sitesLeft(state, surface).length} DIG SITES  ·  -${ROVER.dropFuel} FUEL`);
  return EVENT_LAND;
}

/** The undug site in dig range of the rover, or null. */
export function diggable(state) {
  const ground = state.landed;
  if (ground === null) return null;
  const surface = BY_ID.get(ground.id);
  let best = null;
  let bestD = ROVER.digRange;
  for (let index = 0; index < surface.sites.length; index += 1) {
    const site = surface.sites[index];
    if (state.dug.has(site.id)) continue;
    const d = Math.hypot(site.x - ground.rover.x, site.y - ground.rover.y);
    if (d < bestD) {
      best = site;
      bestD = d;
    }
  }
  return best;
}

function dig(state, site) {
  const filledBefore = CONTRACTS.filter((c) => contractDone(state, c)).length;
  state.dug.add(site.id);
  state.cargo[site.kind] += 1;
  state.landed.haul += 1;
  // Remembered so the ground view can burst the site open for a few seconds.
  state.landed.lastDig = { id: site.id, t: state.time };
  state.data += site.data;
  state.ship.fuel = Math.min(100, state.ship.fuel + site.fuel);
  state.ship.hull = Math.min(100, state.ship.hull + site.hull);
  addLog(state, site.log, site.fuel > 0 ? 'fuel' : 'data');
  const bits = [`+${site.data} DATA`, `1 ${site.kind.toUpperCase()} SAMPLE`];
  if (site.fuel > 0) bits.push(`+${site.fuel} FUEL`);
  if (site.hull > 0) bits.push(`+${site.hull} HULL`);
  const filled = CONTRACTS.filter((c) => contractDone(state, c));
  if (filled.length > filledBefore) {
    const job = filled.find((c) => c.site === site.id) ?? filled[filled.length - 1];
    bits.push(`CONTRACT FILLED: +${job.reward}`);
    addLog(state, `Contract filled: ${job.title}. Station pays ${job.reward} on docking.`, 'swing');
  }
  setBanner(state, `DUG ${site.name.toUpperCase()}`, bits.join('  ·  '));
  // Some finds are parts the skiff can use: fitted on the spot, they change the rest of the run.
  const refit = refitAt(site.id);
  if (refit !== null && !state.refits.has(refit.id)) {
    state.refits.add(refit.id);
    addLog(state, `Refit fitted: ${refit.name}. From now on ${refit.line}.`, 'fuel');
    state.banner.refit = `REFIT FITTED: ${refit.name.toUpperCase()}  ·  ${refit.line}`;
  }
  return EVENT_DIG;
}

function lift(state) {
  const body = bodyById(state.landed.id);
  const haul = state.landed.haul;
  state.landed = null;
  state.ship.fuel = Math.max(0, state.ship.fuel - ROVER.liftFuel);
  addLog(state, `Rover back aboard from ${body.name} with ${haul} sample${haul === 1 ? '' : 's'}.`, 'info');
  setBanner(state, 'LIFT OFF', `${haul} SAMPLE${haul === 1 ? '' : 'S'} FROM ${body.name.toUpperCase()}  ·  -${ROVER.liftFuel} FUEL`);
  return EVENT_LIFT;
}

/**
 * One step on the ground. `input` is { turn, thrust, scan (dig), land (lift off) }. The rover
 * drives on its battery, hazard patches cost hull or battery, the lander recharges it.
 */
export function surfaceStep(state, dt, input) {
  const ground = state.landed;
  const surface = BY_ID.get(ground.id);
  const rover = ground.rover;
  let events = 0;
  rover.angle += input.turn * ROVER.turn * dt;
  const top = ground.battery > 0 ? ROVER.maxSpeed : ROVER.crawl;
  if (input.thrust) {
    rover.speed = Math.min(top, rover.speed + ROVER.accel * dt);
    ground.battery = Math.max(0, ground.battery - ROVER.drain * refitFactor(state, 'drain') * dt);
  } else rover.speed *= Math.exp(-ROVER.brake * dt);
  rover.speed = Math.min(rover.speed, top);
  rover.x = Math.min(GROUND.width - 40, Math.max(40, rover.x + Math.cos(rover.angle) * rover.speed * dt));
  rover.y = Math.min(GROUND.height - 40, Math.max(40, rover.y + Math.sin(rover.angle) * rover.speed * dt));
  if (state.steps % TRACK_EVERY === 0 && rover.speed > 5) {
    ground.tracks.push({ x: rover.x, y: rover.y, a: rover.angle });
    if (ground.tracks.length > TRACK_MAX) ground.tracks.shift();
  }
  if (ground.battery === 0 && !ground.flat) {
    ground.flat = true;
    addLog(state, 'Rover battery flat. Crawling back to the lander.', 'hurt');
  }
  state.hazard = null;
  for (let index = 0; index < surface.hazards.length; index += 1) {
    const patch = surface.hazards[index];
    if (Math.hypot(rover.x - patch.x, rover.y - patch.y) > patch.r) continue;
    state.hazard = patch;
    if (patch.hull > 0) {
      state.ship.hull -= patch.hull * refitFactor(state, 'hurt') * dt;
      events |= 8;
    }
    ground.battery = Math.max(0, ground.battery - patch.battery * dt);
  }
  const home = Math.hypot(surface.lander.x - rover.x, surface.lander.y - rover.y) < ROVER.landerRange;
  if (home) {
    ground.battery = Math.min(ROVER.battery, ground.battery + ROVER.recharge * dt);
    if (ground.battery > 0) ground.flat = false;
  }
  const site = diggable(state);
  if (input.scan && site !== null) {
    if (ground.dig.id !== site.id) ground.dig = { id: site.id, progress: 0 };
    ground.dig.progress += dt / (ROVER.digSeconds * refitFactor(state, 'dig'));
    if (ground.dig.progress >= 1) {
      ground.dig = { id: null, progress: 0 };
      events |= dig(state, site);
    }
  } else if (!input.scan) ground.dig.progress = Math.max(0, ground.dig.progress - dt);
  if (input.land && home) events |= lift(state);
  return events;
}
