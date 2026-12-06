// ROLE: the two full-screen cards that frame a run. The title card (SLINGSHOT, the one-line
// promise, three lines of how to play and the controls) over the demo pilot flying behind it, and
// the end card (won or lost, why, and the score worked out line by line: data, the Beacon,
// contracts paid, fuel and seconds left, then every find the rover brought home), which sits
// right of the route map drawn by chart.js.
import { VIEW } from './config.js';
import { SURFACES } from './surfaces.js';
import { windowLeft } from './world.js';
import { contractPay } from './surface.js';
import { AMBER, DIM, INK, RED, TEAL, panel, text } from './hud.js';

/** The title card, over the attract-mode flight. */
export function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(3,5,12,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'SLINGSHOT', VIEW.width / 2, 250, 96, INK, 900, 'center');
  text(ctx, 'ONE TANK TO THE FAR BEACON', VIEW.width / 2, 296, 22, AMBER, 800, 'center');
  const lines = [
    'Gravity bends your course for free. Every burn costs fuel you cannot buy back.',
    'Scan worlds for data. Over twelve of them, hold orbit and drop the rover to dig their ground.',
    'Grapple the Far Beacon at the edge of the Reach and dock it at Halyard before the window shuts.',
  ];
  for (let index = 0; index < lines.length; index += 1) text(ctx, lines[index], VIEW.width / 2, 350 + index * 28, 17, '#c9d3e0', 600, 'center');
  text(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 470, 20, TEAL, 800, 'center');
  text(ctx, 'W thrust · A/D turn · E scan or dig · L land · M sector chart · P pause', VIEW.width / 2, 506, 14, DIM, 600, 'center');
}

/** The end-of-run card: won or lost, why, and the score worked out line by line. */
export function drawEnd(ctx, state) {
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
    ['Data from scans, swings and digs', state.data],
    ['Beacon docked', won ? 500 : 0],
    ['Contracts paid', won ? contractPay(state) : 0],
    ['Fuel left x3', won ? Math.round(state.ship.fuel * 3) : 0],
    ['Seconds left on window', won ? Math.round(windowLeft(state)) : 0],
  ];
  for (let index = 0; index < rows.length; index += 1) {
    text(ctx, rows[index][0], x + 36, 256 + index * 32, 18, DIM, 600);
    text(ctx, `${rows[index][1]}`, x + 484, 256 + index * 32, 20, INK, 800, 'right');
  }
  text(ctx, 'SCORE', x + 36, 430, 22, AMBER, 800);
  text(ctx, `${state.score}`, x + 484, 432, 34, AMBER, 900, 'right');
  text(ctx, `${state.scanned.size} worlds scanned · ${state.landings} landings · ${state.dug.size} sites dug · ${state.refits.size} refits · ${state.swings} slingshots`, mid, 476, 15, DIM, 600, 'center');
  text(ctx, 'PRESS ENTER TO FLY AGAIN', mid, 526, 16, TEAL, 800, 'center');
  finds(ctx, state, x, 576, 520);
}

/** What the rover brought home: every dug site by name, in its sample colour, under the card. */
function finds(ctx, state, x, y, w) {
  const dug = [];
  for (const surface of SURFACES) {
    for (const site of surface.sites) {
      if (state.dug.has(site.id)) dug.push(site);
    }
  }
  if (dug.length === 0) return;
  const colors = { ore: '#ffd27a', ice: '#9fe8ff', bio: '#9fe8a0', relic: '#d8b4ff', log: '#ffb454' };
  panel(ctx, x, y, w, 112);
  text(ctx, 'FOUND ON THIS RUN', x + 20, y + 26, 13, AMBER, 800);
  ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
  let cx = x + 20;
  let cy = y + 54;
  for (const site of dug) {
    const width = ctx.measureText(site.name).width + 26;
    if (cx + width > x + w - 12) {
      cx = x + 20;
      cy += 26;
    }
    text(ctx, site.name, cx, cy, 14, colors[site.kind], 600);
    cx += width;
  }
}
