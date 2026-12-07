// ROLE: the interface over both views. In space: fuel (with seconds of burn left), hull, the
// return window clock, data banked and fuel saved by swings, the discovery log, the next-place
// card that says whether the free coast reaches it, the mini chart, the drop-rover prompt and the
// banners. On the ground: battery, hull and the window, with the sample hold, the refits and the
// station's contract board shown on the lander pad, and the dig meter. Also the sector chart's legend.
// The title and end cards are screens.js's job.
import { BODIES, HOME_ID } from './worlds.js';
import { CONTRACTS } from './contracts.js';
import { ROVER, SHIP, VIEW } from './config.js';
import { bodyById, speedOf, windowLeft } from './world.js';
import { contractDone, contractPay, landable, sitesLeft, surfaceOf } from './surface.js';
import { REFITS, refitFactor } from './refits.js';

export const FONT = '"Segoe UI", system-ui, sans-serif';
export const INK = '#f1f4fa';
export const DIM = '#8a93a8';
export const TEAL = '#7ff0d8';
export const AMBER = '#ffb347';
export const RED = '#ff6a55';
const KIND_COLOR = { info: DIM, data: TEAL, fuel: '#ffd27a', hurt: RED, swing: AMBER };

/** A rounded dark card with a faint teal edge; every panel in the interface uses it. */
export function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,9,20,0.78)';
  ctx.strokeStyle = 'rgba(127,240,216,0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
}

/** One line of interface text in the house font. */
export function text(ctx, value, x, y, size, color, weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

function clock(seconds) {
  const s = Math.ceil(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Wrap `value` into lines no wider than `width` at the current font. */
function wrapLines(ctx, value, width) {
  const words = value.split(' ');
  const lines = [];
  let line = '';
  for (let index = 0; index < words.length; index += 1) {
    const next = line === '' ? words[index] : `${line} ${words[index]}`;
    if (ctx.measureText(next).width > width && line !== '') {
      lines.push(line);
      line = words[index];
    } else line = next;
  }
  if (line !== '') lines.push(line);
  return lines;
}

function gauges(ctx, state) {
  const ship = state.ship;
  panel(ctx, 16, 14, 330, 96);
  const fuelColor = ship.fuel < 20 ? RED : AMBER;
  text(ctx, 'FUEL', 30, 42, 14, DIM, 700);
  text(ctx, `${Math.round(ship.fuel)}`, 84, 46, 30, fuelColor, 800);
  text(ctx, `${(ship.fuel / (SHIP.burn * refitFactor(state, 'burn'))).toFixed(1)} s of burn left`, 150, 42, 13, DIM, 600);
  bar(ctx, 30, 54, 300, 8, ship.fuel / SHIP.fuelMax, fuelColor);
  text(ctx, 'HULL', 30, 88, 14, DIM, 700);
  bar(ctx, 84, 78, 150, 8, ship.hull / SHIP.hullMax, ship.hull < 35 ? RED : '#7fc8ff');
  text(ctx, `${Math.round(ship.hull)}`, 244, 89, 16, INK, 700);
  text(ctx, `${Math.round(speedOf(ship))} m/s`, 330, 89, 14, INK, 600, 'right');
  // The hold and the contract board in one line under the gauges: samples carried, jobs filled.
  panel(ctx, 16, 116, 420, 34);
  cargoRow(ctx, state, 30, 138);
  const filled = CONTRACTS.filter((c) => contractDone(state, c)).length;
  text(ctx, `JOBS ${filled}/${CONTRACTS.length}`, 422, 138, 13, filled > 0 ? '#9fe8a0' : DIM, 800, 'right');

  const left = windowLeft(state);
  panel(ctx, VIEW.width / 2 - 120, 14, 240, 70);
  text(ctx, state.tow ? 'GET HOME BEFORE' : 'RETURN WINDOW', VIEW.width / 2, 36, 12, DIM, 700, 'center');
  text(ctx, clock(left), VIEW.width / 2, 72, 34, left < 60 ? RED : INK, 800, 'center');

  panel(ctx, VIEW.width - 346, 14, 330, 70);
  text(ctx, 'DATA', VIEW.width - 330, 40, 12, DIM, 700);
  text(ctx, `${state.data}`, VIEW.width - 330, 72, 28, TEAL, 800);
  text(ctx, 'SCANNED', VIEW.width - 222, 40, 12, DIM, 700);
  text(ctx, `${state.scanned.size}/${BODIES.length - 1}`, VIEW.width - 222, 72, 28, INK, 800);
  text(ctx, 'SWINGS · SAVED', VIEW.width - 120, 40, 12, DIM, 700);
  text(ctx, `${state.swings} · ${state.fuelSaved}`, VIEW.width - 120, 72, 24, AMBER, 800);
}

function logPanel(ctx, state, top = 96) {
  const x = VIEW.width - 346;
  const y = top;
  const w = 330;
  panel(ctx, x, y, w, 236);
  text(ctx, 'DISCOVERY LOG', x + 14, y + 24, 13, TEAL, 800);
  ctx.font = `600 13px ${FONT}`;
  let line = y + 48;
  for (let index = 0; index < state.log.length && line < y + 226; index += 1) {
    const entry = state.log[index];
    text(ctx, clock(entry.t), x + 14, line, 12, DIM, 600);
    ctx.font = `600 13px ${FONT}`;
    const lines = wrapLines(ctx, entry.text, w - 76);
    for (let k = 0; k < lines.length && line < y + 226; k += 1) {
      text(ctx, lines[k], x + 60, line, 13, index === 0 ? INK : KIND_COLOR[entry.kind], 600);
      line += 17;
    }
    line += 6;
  }
}

function targetCard(ctx, info) {
  if (info === null) return;
  const x = 16;
  const y = VIEW.height - 132;
  panel(ctx, x, y, 400, 116);
  const body = info.body;
  text(ctx, info.body.id === HOME_ID ? 'HEAD HOME' : 'NEXT WORLD', x + 14, y + 24, 12, DIM, 700);
  text(ctx, body.name.toUpperCase(), x + 14, y + 52, 24, INK, 800);
  text(ctx, `${Math.round(info.distance).toLocaleString('en-US')} m`, x + 386, y + 52, 18, INK, 700, 'right');
  if (body.scan !== null) {
    const bits = [`+${body.scan.data} data`];
    if (body.scan.fuel > 0) bits.push(`+${body.scan.fuel} fuel`);
    if (body.scan.hull !== 0) bits.push(`${body.scan.hull > 0 ? '+' : ''}${body.scan.hull} hull`);
    if (body.scan.reveals.length > 0) bits.push(`reveals ${body.scan.reveals.length}`);
    text(ctx, bits.join('  ·  '), x + 14, y + 76, 14, body.scan.hull < 0 ? '#ff9c7a' : TEAL, 600);
  } else text(ctx, 'Dock under 90 m/s with the Beacon in tow', x + 14, y + 76, 14, TEAL, 600);
  if (info.onCourse) text(ctx, `ON COURSE: coasts into range in ${Math.ceil(info.eta)}s for 0 fuel`, x + 14, y + 102, 14, '#9fe8a0', 700);
  else text(ctx, 'COAST MISSES IT: burn to bend the dashed line', x + 14, y + 102, 14, AMBER, 700);
  if (info.danger !== null) {
    // The free coast runs through a hazard: say which, and what it costs per second inside.
    const zone = info.danger;
    const cost = zone.hull > 0 ? `-${zone.hull} hull/s` : zone.fuel > 0 ? `-${zone.fuel} fuel/s` : 'shoves you sideways';
    panel(ctx, x, y - 44, 400, 36);
    text(ctx, `COAST CROSSES ${zone.name.toUpperCase()}: ${cost}`, x + 14, y - 21, 13, RED, 800);
  }
}

function miniChart(ctx, state) {
  const w = 230;
  const h = 150;
  const x = VIEW.width - w - 16;
  const y = VIEW.height - h - 16;
  panel(ctx, x, y, w, h);
  text(ctx, 'SECTOR CHART  [M]', x + 10, y + 18, 11, DIM, 700);
  const zoom = 0.0155;
  const ox = x + 24;
  const oy = y + h / 2 + 12;
  for (let index = 0; index < BODIES.length; index += 1) {
    const body = BODIES[index];
    const known = state.known.has(body.id);
    ctx.fillStyle = !known ? 'rgba(138,147,168,0.35)' : state.scanned.has(body.id) ? DIM : body.kind === 'star' ? '#ffb347' : TEAL;
    ctx.beginPath();
    ctx.arc(ox + body.x * zoom, oy + body.y * zoom, known ? Math.max(2.5, body.r * zoom * 1.8) : 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,190,110,0.85)';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // The whole run so far, not just the recent wake, so the loop you flew shows at a glance.
  for (let index = 0; index < state.route.length; index += 1) {
    const p = state.route[index];
    if (index === 0) ctx.moveTo(ox + p.x * zoom, oy + p.y * zoom);
    else ctx.lineTo(ox + p.x * zoom, oy + p.y * zoom);
  }
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ox + state.ship.x * zoom, oy + state.ship.y * zoom, 4, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'YOU', ox + state.ship.x * zoom + 7, oy + state.ship.y * zoom + 4, 10, INK, 800);
}

function banner(ctx, state, top = 100) {
  const b = state.banner;
  if (b.age > 3.2 || b.text === '') return;
  const alpha = b.age < 2.4 ? 1 : 1 - (b.age - 2.4) / 0.8;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 30px ${FONT}`;
  let w = Math.max(ctx.measureText(b.text).width, 300) + 60;
  // A dig that also fits a refit gets a third line saying how the run just changed.
  const refit = b.refit ?? '';
  if (refit !== '') {
    ctx.font = `800 15px ${FONT}`;
    w = Math.max(w, ctx.measureText(refit).width + 60);
  }
  panel(ctx, VIEW.width / 2 - w / 2, top, w, refit === '' ? 74 : 100);
  text(ctx, b.text, VIEW.width / 2, top + 36, 30, b.text.startsWith('SLINGSHOT') || b.text.startsWith('DUG') ? AMBER : TEAL, 800, 'center');
  text(ctx, b.sub, VIEW.width / 2, top + 62, 15, INK, 700, 'center');
  if (refit !== '') text(ctx, refit, VIEW.width / 2, top + 88, 15, '#9fe8a0', 800, 'center');
  ctx.restore();
}

function scanMeter(ctx, state, near) {
  if (near === null) return;
  const x = VIEW.width / 2 - 150;
  const y = VIEW.height - 64;
  panel(ctx, x, y, 300, 46);
  const active = state.scan.id === near.id && state.scan.progress > 0;
  text(ctx, active ? `SCANNING ${near.name.toUpperCase()}` : `HOLD E TO SCAN ${near.name.toUpperCase()}`, x + 150, y + 20, 13, TEAL, 800, 'center');
  bar(ctx, x + 16, y + 30, 268, 6, active ? state.scan.progress : 0, TEAL);
}

/** The contract board's header height and row pitch; it grows with the contract table. */
const BOARD_TOP = 30;
const BOARD_ROW = 18;

/** The station's contract board: each job, what it pays, and a tick once the hold fills it. */
function contractBoard(ctx, state, x, y, w) {
  panel(ctx, x, y, w, BOARD_TOP + CONTRACTS.length * BOARD_ROW);
  text(ctx, 'HALYARD CONTRACTS', x + 14, y + 22, 13, AMBER, 800);
  text(ctx, `paid on docking: ${contractPay(state)}`, x + w - 14, y + 22, 12, DIM, 700, 'right');
  for (let index = 0; index < CONTRACTS.length; index += 1) {
    const c = CONTRACTS[index];
    const done = contractDone(state, c);
    const line = y + 44 + index * BOARD_ROW;
    const progress = c.site !== undefined ? '' : ` ${Math.min(c.count, state.cargo[c.kind])}/${c.count}`;
    text(ctx, done ? 'DONE' : '·', x + 14, line, 11, done ? '#9fe8a0' : DIM, 800);
    text(ctx, `${c.title}${done ? '' : progress}`, x + 58, line, 13, done ? '#9fe8a0' : INK, 600);
    text(ctx, `+${c.reward}`, x + w - 14, line, 13, done ? '#9fe8a0' : AMBER, 800, 'right');
  }
}

/** The hold: samples carried, by kind. */
function cargoRow(ctx, state, x, y) {
  const kinds = [['ORE', 'ore', '#ffd27a'], ['ICE', 'ice', '#9fe8ff'], ['BIO', 'bio', '#9fe8a0'], ['RELIC', 'relic', '#d8b4ff'], ['LOG', 'log', '#ffb454']];
  text(ctx, 'HOLD', x, y, 12, DIM, 800);
  let cx = x + 46;
  for (let index = 0; index < kinds.length; index += 1) {
    const [name, key, color] = kinds[index];
    text(ctx, `${name} ${state.cargo[key]}`, cx, y, 13, state.cargo[key] > 0 ? color : DIM, 800);
    cx += name.length * 8 + 22;
  }
}

/** The refits fitted so far, by name, out of all the table holds. */
function refitRow(ctx, state, x, y) {
  const fitted = REFITS.filter((refit) => state.refits.has(refit.id));
  text(ctx, `REFITS ${fitted.length}/${REFITS.length}`, x, y, 12, fitted.length > 0 ? '#9fe8a0' : DIM, 800);
  if (fitted.length > 0) text(ctx, fitted.map((refit) => refit.name).join(' · '), x + 92, y, 12, INK, 700);
}

/** Every panel of the ground view: battery and hull, hold, contracts, log, dig meter, banner. */
export function drawGroundHud(ctx, state, site) {
  const ground = state.landed;
  const body = bodyById(ground.id);
  const surface = surfaceOf(ground.id);
  // On the lander pad the rover is planning its next dig, so the panel also shows the hold and the
  // refits and the station's job board opens; out on the ground only the gauges stay, so the view
  // stays clear for driving.
  const pad = surface.lander;
  const onPad = Math.hypot(pad.x - ground.rover.x, pad.y - ground.rover.y) < ROVER.landerRange;
  panel(ctx, 16, 136, 330, onPad ? 212 : 150);
  text(ctx, `ON ${body.name.toUpperCase()}`, 30, 162, 13, TEAL, 800);
  text(ctx, `${sitesLeft(state, surface).length} of ${surface.sites.length} sites left`, 332, 162, 12, DIM, 700, 'right');
  text(ctx, 'BATTERY', 30, 190, 12, DIM, 700);
  text(ctx, `${Math.round(ground.battery)}`, 332, 192, 22, ground.battery < 30 ? RED : INK, 800, 'right');
  bar(ctx, 30, 200, 300, 8, ground.battery / ROVER.battery, ground.battery < 30 ? RED : TEAL);
  text(ctx, 'HULL', 30, 230, 12, DIM, 700);
  text(ctx, `${Math.round(state.ship.hull)}`, 332, 232, 18, INK, 800, 'right');
  bar(ctx, 30, 240, 300, 6, state.ship.hull / 100, state.ship.hull < 35 ? RED : '#c9d3e0');
  text(ctx, 'RETURN WINDOW', 30, 270, 12, DIM, 700);
  text(ctx, clock(windowLeft(state)), 332, 272, 20, windowLeft(state) < 60 ? RED : INK, 800, 'right');
  logPanel(ctx, state, 136);
  if (onPad) {
    cargoRow(ctx, state, 30, 304);
    refitRow(ctx, state, 30, 330);
    contractBoard(ctx, state, 16, VIEW.height - 16 - (BOARD_TOP + CONTRACTS.length * BOARD_ROW), 420);
  }
  if (site !== null) {
    const x = VIEW.width / 2 - 150;
    const y = VIEW.height - 64;
    panel(ctx, x, y, 300, 46);
    const active = ground.dig.id === site.id && ground.dig.progress > 0;
    text(ctx, active ? `DIGGING ${site.name.toUpperCase()}` : `HOLD E TO DIG ${site.name.toUpperCase()}`, x + 150, y + 20, 13, AMBER, 800, 'center');
    bar(ctx, x + 16, y + 30, 268, 6, active ? ground.dig.progress : 0, AMBER);
  } else text(ctx, 'W drive  ·  A/D steer  ·  E dig  ·  back on the lander pad, L lifts off', VIEW.width / 2 + 120, VIEW.height - 20, 13, '#f1f4fa', 600, 'center');
  if (state.phase === 'fly') banner(ctx, state, 136);
}

/** Every flying-view HUD panel. `info` is world.target(); `near` is the body in scan range or null. */
export function drawHud(ctx, state, info, near) {
  gauges(ctx, state);
  logPanel(ctx, state);
  targetCard(ctx, info);
  miniChart(ctx, state);
  scanMeter(ctx, state, near);
  if (state.phase === 'fly') banner(ctx, state);
  const ground = state.phase === 'fly' ? landable(state) : null;
  if (ground !== null && near === null) {
    const x = VIEW.width / 2 - 170;
    panel(ctx, x, VIEW.height - 64, 340, 46);
    text(ctx, `L: DROP ROVER ON ${bodyById(ground.id).name.toUpperCase()}`, x + 170, VIEW.height - 44, 14, AMBER, 800, 'center');
    text(ctx, `${sitesLeft(state, ground).length} dig sites  ·  -${ROVER.dropFuel} fuel`, x + 170, VIEW.height - 26, 12, INK, 600, 'center');
  } else if (near === null) text(ctx, 'W thrust · A/D turn · E scan · L land · M chart', VIEW.width / 2 + 40, VIEW.height - 20, 13, DIM, 600, 'center');
}

/** The chart screen's legend and title, over drawChart. */
export function drawChartHud(ctx, state) {
  text(ctx, 'SLINGSHOT', VIEW.width / 2 - 40, 44, 34, INK, 900, 'center');
  text(ctx, 'One tank to the Far Beacon: gravity bends your course for free, fuel does not', VIEW.width / 2 - 40, 68, 14, AMBER, 700, 'center');
  panel(ctx, 16, 14, 300, 250);
  text(ctx, 'SECTOR CHART', 30, 44, 20, INK, 800);
  text(ctx, 'HALYARD REACH', 30, 66, 13, DIM, 700);
  const rows = [
    ['Charted', `${state.known.size}/${BODIES.length}`],
    ['Scanned', `${state.scanned.size}/${BODIES.length - 1}`],
    ['Data banked', `${state.data}`],
    ['Fuel left', `${Math.round(state.ship.fuel)}`],
    ['Window', clock(windowLeft(state))],
    ['Beacon', state.tow ? 'IN TOW' : state.known.has('beacon') ? 'LOCATED' : 'NOT FOUND'],
  ];
  for (let index = 0; index < rows.length; index += 1) {
    text(ctx, rows[index][0], 30, 100 + index * 26, 15, DIM, 600);
    text(ctx, rows[index][1], 300, 100 + index * 26, 16, index === 5 && state.tow ? TEAL : INK, 800, 'right');
  }
  logPanel(ctx, state);
  text(ctx, 'Orange wake: the route you flew. Dashed: where you coast from here. M to return.', VIEW.width / 2, VIEW.height - 20, 13, DIM, 600, 'center');
}
