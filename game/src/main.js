// ROLE: the entry point. Sizes the canvas, runs the fixed-step loop, and moves between the screens
// of a run: title (with the demo pilot flying behind it), flying, the rover on the ground, the
// sector chart, pause and the end card. With ?shot=ground|swing|chart|home it instead stages that
// screenshot scene once (shots.js), draws it, and sets the page title to "shot ready".
import { FORECAST, STEP, VIEW, CAMERA } from './config.js';
import { course, freshState, scannable, step, target } from './world.js';
import { drawSpace, followCamera } from './render.js';
import { drawChart, drawRouteMap } from './chart.js';
import { drawChartHud, drawGroundHud, drawHud } from './hud.js';
import { drawEnd, drawTitle } from './screens.js';
import { drawGround } from './render-surface.js';
import { diggable } from './surface.js';
import { attachInput, readControls, took } from './input.js';
import { pilot, resetPilot } from './pilot.js';
import { DROPS, ROUTE, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fit() {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(window.innerWidth * ratio);
  const height = Math.round(window.innerHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  const ox = (canvas.width - VIEW.width * scale) / 2;
  const oy = (canvas.height - VIEW.height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#020309';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.clip();
}

/**
 * Draw one whole frame of `state` on `screen`; `focus`, a body, holds it near the centre with the
 * ship in view, and `shift` moves that view right by so many screen pixels (to clear a side card).
 */
function frame(state, screen, zoom, time, focus = null, shift = 0, view = null, lean = 0.15) {
  ctx.save();
  fit();
  const plan = course(state, FORECAST.seconds, FORECAST.every, STEP);
  if (screen === 'chart') {
    drawChart(ctx, state, plan, time);
    drawChartHud(ctx, state);
  } else if (screen === 'end') {
    drawRouteMap(ctx, state, time);
    drawEnd(ctx, state);
  } else if (state.landed !== null && screen !== 'title') {
    drawGround(ctx, state, time, view);
    drawGroundHud(ctx, state, diggable(state));
  } else {
    const near = state.phase === 'fly' ? scannable(state) : null;
    // `lean` is how far the focus camera leans from the body towards the ship (0 body, 1 ship).
    const cam = focus === null ? followCamera(state, zoom) : { x: focus.x + (state.ship.x - focus.x) * lean + shift / zoom, y: focus.y + (state.ship.y - focus.y) * lean, zoom };
    drawSpace(ctx, state, cam, state.phase === 'fly' ? plan : null, near, time);
    if (screen === 'title') drawTitle(ctx);
    else {
      if (screen === 'end') drawEnd(ctx, state);
      else drawHud(ctx, state, target(state, plan), near);
      if (screen === 'pause') {
        ctx.fillStyle = 'rgba(3,5,12,0.5)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        ctx.fillStyle = '#f1f4fa';
        ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
      }
    }
  }
  ctx.restore();
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot !== null) {
  const staged = stageShot(shot);
  frame(staged.state, staged.screen, staged.zoom, staged.state.time, staged.focus, staged.shift, staged.view, staged.lean);
  document.title = 'shot ready';
} else {
  attachInput(canvas);
  let screen = 'title';
  let state = freshState();
  let demoLeg = 0;
  let last = performance.now();
  let spare = 0;
  resetPilot();

  const tick = (now) => {
    spare = Math.min(0.25, spare + (now - last) / 1000);
    last = now;
    if (screen === 'title' && took('start')) {
      state = freshState();
      screen = 'fly';
    } else if (screen === 'end' && took('start')) {
      state = freshState();
      screen = 'fly';
    } else if (screen === 'fly' && took('chart')) screen = 'chart';
    else if (screen === 'chart' && (took('chart') || took('pause'))) screen = 'fly';
    else if (screen === 'fly' && took('pause')) screen = 'pause';
    else if (screen === 'pause' && (took('pause') || took('start'))) screen = 'fly';
    while (spare >= STEP) {
      spare -= STEP;
      if (screen === 'title') {
        step(state, STEP, pilot(state, ROUTE[demoLeg], DROPS));
        if (demoLeg < ROUTE.length - 1 && state.scanned.has(ROUTE[demoLeg])) demoLeg += 1;
        if (state.phase !== 'fly') {
          state = freshState();
          demoLeg = 0;
          resetPilot();
        }
      } else if (screen === 'fly') {
        step(state, STEP, readControls());
        if (state.phase !== 'fly') {
          screen = 'end';
          status.textContent = `${state.banner.text}. ${state.endReason} Score ${state.score}.`;
        }
      }
    }
    frame(state, screen, CAMERA.fly, now / 1000);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
