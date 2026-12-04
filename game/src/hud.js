// ROLE: the interface over the space view: fuel (with seconds of burn left), hull, the return
// window clock, data banked and fuel saved by swings, the discovery log, the next-place card that
// says whether the free coast reaches it, the mini chart, the scan and event banners, and the
// title, chart and end-of-run screens.
import { BODIES, HOME_ID } from './worlds.js';
import { SHIP, VIEW } from './config.js';
import { speedOf, windowLeft } from './world.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
const INK = '#f1f4fa';
const DIM = '#8a93a8';
const TEAL = '#7ff0d8';
const AMBER = '#ffb347';
const RED = '#ff6a55';
const KIND_COLOR = { info: DIM, data: TEAL, fuel: '#ffd27a', hurt: RED, swing: AMBER };

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,9,20,0.78)';
  ctx.strokeStyle = 'rgba(127,240,216,0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, value, x, y, size, color, weight = 600, align = 'left') {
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
  text(ctx, `${(ship.fuel / SHIP.burn).toFixed(1)} s of burn left`, 150, 42, 13, DIM, 600);
  bar(ctx, 30, 54, 300, 8, ship.fuel / SHIP.fuelMax, fuelColor);
  text(ctx, 'HULL', 30, 88, 14, DIM, 700);
  bar(ctx, 84, 78, 150, 8, ship.hull / SHIP.hullMax, ship.hull < 35 ? RED : '#7fc8ff');
  text(ctx, `${Math.round(ship.hull)}`, 244, 89, 16, INK, 700);
  text(ctx, `${Math.round(speedOf(ship))} m/s`, 330, 89, 14, INK, 600, 'right');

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

function logPanel(ctx, state) {
  const x = VIEW.width - 346;
  const y = 96;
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
  ctx.strokeStyle = 'rgba(255,190,110,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let index = 0; index < state.trail.length; index += 4) {
    const p = state.trail[index];
    if (index === 0) ctx.moveTo(ox + p.x * zoom, oy + p.y * zoom);
    else ctx.lineTo(ox + p.x * zoom, oy + p.y * zoom);
  }
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ox + state.ship.x * zoom, oy + state.ship.y * zoom, 3, 0, Math.PI * 2);
  ctx.fill();
}

function banner(ctx, state) {
  const b = state.banner;
  if (b.age > 3.2 || b.text === '') return;
  const alpha = b.age < 2.4 ? 1 : 1 - (b.age - 2.4) / 0.8;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 30px ${FONT}`;
  const w = Math.max(ctx.measureText(b.text).width, 300) + 60;
  panel(ctx, VIEW.width / 2 - w / 2, 100, w, 74);
  text(ctx, b.text, VIEW.width / 2, 136, 30, b.text.startsWith('SLINGSHOT') ? AMBER : TEAL, 800, 'center');
  text(ctx, b.sub, VIEW.width / 2, 162, 15, INK, 700, 'center');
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

/** Every flying-view HUD panel. `info` is world.target(); `near` is the body in scan range or null. */
export function drawHud(ctx, state, info, near) {
  gauges(ctx, state);
  logPanel(ctx, state);
  targetCard(ctx, info);
  miniChart(ctx, state);
  scanMeter(ctx, state, near);
  if (state.phase === 'fly') banner(ctx, state);
  if (near === null) text(ctx, 'W thrust  ·  A/D turn  ·  E scan  ·  M chart  ·  the dashed line is where you coast for free', VIEW.width / 2, VIEW.height - 20, 13, DIM, 600, 'center');
}

/** The title screen, drawn over the attract-mode flight. */
export function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(3,5,12,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'SLINGSHOT', VIEW.width / 2, 250, 96, INK, 900, 'center');
  text(ctx, 'ONE TANK TO THE FAR BEACON', VIEW.width / 2, 296, 22, AMBER, 800, 'center');
  const lines = [
    'Gravity bends your course for free. Every burn costs fuel you cannot buy back.',
    'Scan worlds for data. Each scan can refuel you, scorch you, or put new places on the chart.',
    'Grapple the Far Beacon at the edge of the Reach and dock it at Halyard before the window shuts.',
  ];
  for (let index = 0; index < lines.length; index += 1) text(ctx, lines[index], VIEW.width / 2, 350 + index * 28, 17, '#c9d3e0', 600, 'center');
  text(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 470, 20, TEAL, 800, 'center');
  text(ctx, 'W thrust · A/D turn · E scan · M sector chart · P pause', VIEW.width / 2, 506, 14, DIM, 600, 'center');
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

/** The end-of-run card: won or lost, why, and the score worked out line by line. */
export function drawEnd(ctx, state) {
  // The scene stays visible on the left (station, beacon on its tow line); the card sits right.
  const x = VIEW.width - 560;
  const shade = ctx.createLinearGradient(x - 200, 0, x + 80, 0);
  shade.addColorStop(0, 'rgba(3,5,12,0)');
  shade.addColorStop(1, 'rgba(3,5,12,0.72)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - 200, 0, VIEW.width - x + 200, VIEW.height);
  const won = state.phase === 'won';
  const mid = x + 260;
  panel(ctx, x, 120, 520, 440);
  text(ctx, won ? 'BEACON HOME' : 'LOST IN THE REACH', mid, 180, 40, won ? TEAL : RED, 900, 'center');
  text(ctx, state.endReason, mid, 214, 17, INK, 600, 'center');
  const rows = [
    ['Data from scans and swings', state.data],
    ['Beacon docked', won ? 500 : 0],
    ['Fuel left x3', won ? Math.round(state.ship.fuel * 3) : 0],
    ['Seconds left on window', won ? Math.round(windowLeft(state)) : 0],
  ];
  for (let index = 0; index < rows.length; index += 1) {
    text(ctx, rows[index][0], x + 36, 270 + index * 34, 18, DIM, 600);
    text(ctx, `${rows[index][1]}`, x + 484, 270 + index * 34, 20, INK, 800, 'right');
  }
  text(ctx, 'SCORE', x + 36, 426, 22, AMBER, 800);
  text(ctx, `${state.score}`, x + 484, 428, 34, AMBER, 900, 'right');
  text(ctx, `${state.scanned.size} worlds scanned · ${state.swings} slingshots · ${state.fuelSaved} fuel saved`, mid, 476, 15, DIM, 600, 'center');
  text(ctx, 'PRESS ENTER TO FLY AGAIN', mid, 526, 16, TEAL, 800, 'center');
}
