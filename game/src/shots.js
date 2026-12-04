// ROLE: the four screenshot scenes behind ?shot=chart|swing|scan|home. Each one flies a fresh run
// with the demo pilot (pilot.js) under the real rules, along the route a good player takes
// (Corve, Thessaly, Ondine, Pell, Brann, Lumen, the Far Beacon, Grave, home), and stops at a
// moment from the table below, so every frame is real play and the same every time.
import { STEP } from './config.js';
import { EVENT_END, EVENT_SWING, bodyById, freshState, step } from './world.js';
import { pilot, resetPilot } from './pilot.js';

export const ROUTE = ['corve', 'thessaly', 'ondine', 'pell', 'brann', 'lumen', 'beacon', 'grave', 'halyard'];

/**
 * When each scene stops: after the n-th event of a kind (plus some seconds), or mid-scan of a
 * given world at a given progress; `screen` is what main.js draws, `zoom` the camera.
 */
const SCENES = {
  chart: { scanned: 'lumen', after: 3, screen: 'chart', zoom: 0.34 },
  swing: { swung: 'Brann', after: 0, focus: 'brann', screen: 'fly', zoom: 0.36 },
  scan: { scanned: 'thessaly', after: 1.2, screen: 'fly', zoom: 0.3 },
  home: { event: EVENT_END, count: 1, after: 0, focus: 'halyard', shift: 300, screen: 'end', zoom: 1.25 },
};

const LIMIT_SECONDS = 480;

/** Fly the named scene (any unknown name is the cover, chart). Returns { state, screen, zoom }. */
export function stageShot(name) {
  const scene = SCENES[name] ?? SCENES.chart;
  const state = freshState();
  resetPilot();
  let leg = 0;
  let seen = 0;
  let stopAt = Infinity;
  for (let index = 0; index < LIMIT_SECONDS / STEP && state.time < stopAt; index += 1) {
    const events = step(state, STEP, pilot(state, ROUTE[leg]));
    if (leg < ROUTE.length - 1 && state.scanned.has(ROUTE[leg])) leg += 1;
    if (scene.event !== undefined && (events & scene.event) !== 0) {
      seen += 1;
      if (seen === scene.count) stopAt = state.time + scene.after;
    }
    if (scene.scanned !== undefined && stopAt === Infinity && state.scanned.has(scene.scanned)) stopAt = state.time + scene.after;
    // A finished gravity swing round the named world: its banner is up for the frame.
    if (scene.swung !== undefined && stopAt === Infinity && (events & EVENT_SWING) !== 0 && state.log[0].text.startsWith(`Swung round ${scene.swung}`)) stopAt = state.time + scene.after;
    if (scene.near !== undefined) {
      const body = bodyById(scene.near);
      if (Math.hypot(body.x - state.ship.x, body.y - state.ship.y) < body.r * scene.within) break;
    }
    if (scene.scanning !== undefined && state.scan.id === scene.scanning && state.scan.progress >= scene.progress) break;
    if (state.phase !== 'fly') break;
  }
  return { state, screen: scene.screen, zoom: scene.zoom, focus: scene.focus === undefined ? null : bodyById(scene.focus), shift: scene.shift ?? 0 };
}
