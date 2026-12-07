// ROLE: the two maps of the whole Halyard Reach. The sector chart (M): all 20 places at once,
// charted ones named with what a scan still pays and whether the rover can land, a gold ring and
// dig count on each world the rover has worked, which worlds still hold a refit, the hazard
// zones, the route flown so far as one bold line, the dashed course ahead, the skiff, and the next
// choice priced: a dotted leg to each of the two nearest unscanned worlds with its distance, the
// fuel the turn burns and the seconds it takes off the window. And the
// end screen's route map: the same Reach shifted left of the score card, only the worlds you
// scanned named, a gold ring on each world the rover dug, and where the Far Beacon was grappled.
import { BODIES } from './worlds.js';
import { VIEW } from './config.js';
import { paintBody, paintShip } from './painters.js';
import { surfaceOf } from './surface.js';
import { refitAt } from './refits.js';
import { fuelForTurn } from './physics.js';
import { backdrop, courseLine, hazards, label, routeLine, toScreen, towLine } from './render.js';

/** The camera that fits the whole sector on screen, leaving room for the chart's panels. */
export function chartCamera() {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const body of BODIES) {
    minX = Math.min(minX, body.x - body.r);
    maxX = Math.max(maxX, body.x + body.r);
    minY = Math.min(minY, body.y - body.r);
    maxY = Math.max(maxY, body.y + body.r);
  }
  const zoom = Math.min((VIEW.width - 360) / (maxX - minX), (VIEW.height - 200) / (maxY - minY));
  return { x: (minX + maxX) / 2 + 150 / zoom, y: (minY + maxY) / 2 + 10 / zoom, zoom };
}

/** A world drawn larger than true scale, so each one reads as a place even on a small cover. */
function chartRadius(body, cam, least) {
  return Math.max(least, body.r * cam.zoom * 2.5);
}

/** The sector chart: the whole Reach at once, with the route flown so far and the course ahead. */
export function drawChart(ctx, state, plan, time) {
  const cam = chartCamera();
  backdrop(ctx, cam);
  hazards(ctx, cam, time);
  routeLine(ctx, cam, state.route);
  courseLine(ctx, cam, plan);
  for (const body of BODIES) {
    if (body.kind === 'beacon' && state.tow) continue;
    const p = toScreen(cam, body.x, body.y);
    const known = state.known.has(body.id);
    const r = chartRadius(body, cam, 9);
    ctx.save();
    if (!known) ctx.globalAlpha = 0.28;
    paintBody(ctx, body, p.x, p.y, r, time);
    ctx.restore();
    const ground = surfaceOf(body.id);
    const lands = ground !== null;
    // Worlds the rover has already worked carry a gold ring and their dig count, so the chart
    // shows both halves of the run: where the skiff flew and where the rover went down.
    const dug = lands ? ground.sites.filter((site) => state.dug.has(site.id)).length : 0;
    let sub = '';
    if (known && body.scan === null) sub = 'HOME';
    else if (dug > 0) sub = `ROVER · ${dug}/${ground.sites.length} DUG`;
    else if (known && state.scanned.has(body.id)) sub = lands ? 'SCANNED · LAND' : 'SCANNED';
    else if (known) sub = lands ? `+${body.scan.data} · LAND` : `+${body.scan.data}`;
    // A world still holding a refit says so, which is what makes a landing worth the detour.
    const spare = lands && known && dug === 0 ? ground.sites.filter((site) => refitAt(site.id) !== null).length : 0;
    if (spare > 0) sub += spare > 1 ? ` · ${spare} REFITS` : ' · REFIT';
    if (dug > 0) {
      ctx.save();
      ctx.strokeStyle = '#ffd27a';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const tint = dug > 0 ? '#ffd27a' : state.scanned.has(body.id) ? '#8a93a8' : '#9fe8c8';
    // The station's name goes above it, clear of Corve's label just below and to the right.
    label(ctx, p.x, body.kind === 'port' ? p.y - r - 26 : p.y + r + 16, known ? body.name.toUpperCase() : '?', sub, tint);
  }
  towLine(ctx, cam, state, time);
  if (!state.tow) choices(ctx, cam, state);
  const s = toScreen(cam, state.ship.x, state.ship.y);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,180,84,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  paintShip(ctx, s.x, s.y, state.ship.angle, 40, state.ship.burning, time);
  label(ctx, s.x, s.y - 52, 'SKIFF', `FUEL ${Math.round(state.ship.fuel)}`, '#ffb454');
}

/** Speed the skiff holds between worlds on a good run, used to price a leg in seconds. */
const CRUISE = 190;

/**
 * The next decision, priced on the chart: a dotted leg from the skiff to each of the two nearest
 * charted worlds not yet scanned, tagged with how far it is, the fuel the turn towards it burns
 * and the seconds it costs off the return window.
 */
function choices(ctx, cam, state) {
  const ship = state.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  const heading = Math.atan2(ship.vy, ship.vx);
  const near = BODIES.filter((body) => state.known.has(body.id) && body.scan !== null && !state.scanned.has(body.id))
    .map((body) => ({ body, d: Math.hypot(body.x - ship.x, body.y - ship.y) - body.r }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 2);
  const s = toScreen(cam, ship.x, ship.y);
  for (const { body, d } of near) {
    const p = toScreen(cam, body.x, body.y);
    let turn = Math.atan2(body.y - ship.y, body.x - ship.x) - heading;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const fuel = Math.round(fuelForTurn(speed, turn));
    const seconds = Math.round(d / Math.max(speed, CRUISE));
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.restore();
    // The price sits just past the world, on the far side from the skiff, clear of the labels round it.
    const len = Math.hypot(p.x - s.x, p.y - s.y) || 1;
    const mx = p.x + ((p.x - s.x) / len) * 64;
    const my = p.y + ((p.y - s.y) / len) * 64;
    const tag = `${Math.round(d).toLocaleString('en-US')} m · ~${fuel} fuel · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    ctx.save();
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(tag).width + 16;
    ctx.fillStyle = 'rgba(10,14,24,0.85)';
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mx - w / 2, my - 12, w, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f1f4fa';
    ctx.textAlign = 'center';
    ctx.fillText(tag, mx, my + 4);
    ctx.restore();
  }
}

/** The end screen's map: the whole run at a glance, left of the score card. */
export function drawRouteMap(ctx, state, time) {
  const wide = chartCamera();
  const zoom = wide.zoom * 0.92;
  // Centre the Reach on x = 350, the middle of the space left of the score card, as big as fits.
  const cam = { x: wide.x - 150 / wide.zoom + 290 / zoom, y: wide.y, zoom };
  backdrop(ctx, cam);
  routeLine(ctx, cam, state.route);
  for (const body of BODIES) {
    if (body.kind === 'beacon') {
      if (state.phase !== 'won') continue;
      // Where the Beacon was grappled, at the far corner of the loop.
      const b = toScreen(cam, body.x, body.y);
      paintBody(ctx, body, b.x, b.y, 12, time);
      label(ctx, b.x + 8, b.y + 30, 'FAR BEACON', 'GRAPPLED · TOWED HOME', '#7ff0d8');
      continue;
    }
    const p = toScreen(cam, body.x, body.y);
    const scanned = state.scanned.has(body.id) || body.scan === null;
    const r = chartRadius(body, cam, 7);
    ctx.save();
    if (!scanned) ctx.globalAlpha = 0.3;
    paintBody(ctx, body, p.x, p.y, r, time);
    ctx.restore();
    if (!scanned) continue;
    const surface = surfaceOf(body.id);
    const dug = surface === null ? 0 : surface.sites.filter((site) => state.dug.has(site.id)).length;
    label(ctx, p.x, body.kind === 'port' ? p.y - r - 26 : p.y + r + 16, body.name.toUpperCase(), dug > 0 ? `ROVER · ${dug} DUG` : '', dug > 0 ? '#ffd27a' : '#8a93a8');
    if (dug === 0) continue;
    ctx.save();
    ctx.strokeStyle = '#ffd27a';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffb454';
  ctx.fillText('THE ROUTE YOU FLEW', 32, 44);
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8a93a8';
  ctx.fillText('Orange: your wake. Gold rings: worlds the rover dug.', 32, 66);
  ctx.restore();
}
