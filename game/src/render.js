// ROLE: the space view. Draws one frame of the Halyard Reach through the follow camera: deep-space
// backdrop with parallax stars and nebulae, the hazard zones, the ship's wake, every place (charted
// ones lit and named, uncharted ones a dim unknown signal), the scan ring, the dashed free-coast
// course with its impact warning, pointers to the places a scan just revealed, the Far Beacon on
// its tow line and the ship with an arrow for where it is drifting, and the glowing arc of the
// last gravity swing with its free turn.
// It also lends chart.js the shared pieces (backdrop, hazards, labels, route and course lines).
// The HUD panels on top are hud.js's job.
import { BODIES } from './worlds.js';
import { HAZARDS } from './hazards.js';
import { SCAN, VIEW } from './config.js';
import { makeRandom } from './random.js';
import { paintBody, paintShip } from './painters.js';
import { bodyById, speedOf } from './world.js';

const STARS = (() => {
  const rand = makeRandom(7);
  const stars = [];
  for (let index = 0; index < 520; index += 1) {
    stars.push({ x: rand() * 4000, y: rand() * 2400, depth: 0.04 + rand() * rand() * 0.3, size: rand() < 0.08 ? 2 : 1, tint: rand() });
  }
  return stars;
})();

const NEBULAE = [
  { x: 2600, y: -2600, r: 2600, color: '120,60,170' },
  { x: 8200, y: 2600, r: 3000, color: '40,110,150' },
  { x: 11000, y: -3000, r: 2200, color: '150,50,90' },
  { x: -800, y: 3200, r: 2000, color: '40,80,140' },
];

/** World point to screen point through camera `cam` ({ x, y, zoom }). */
export function toScreen(cam, x, y) {
  return { x: (x - cam.x) * cam.zoom + VIEW.width / 2, y: (y - cam.y) * cam.zoom + VIEW.height / 2 };
}

export function backdrop(ctx, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#05070f');
  g.addColorStop(1, '#0a0d1c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let index = 0; index < NEBULAE.length; index += 1) {
    const n = NEBULAE[index];
    const p = toScreen(cam, n.x, n.y);
    const r = n.r * cam.zoom * 1.4;
    const neb = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    neb.addColorStop(0, `rgba(${n.color},0.32)`);
    neb.addColorStop(0.5, `rgba(${n.color},0.12)`);
    neb.addColorStop(1, `rgba(${n.color},0)`);
    ctx.fillStyle = neb;
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }
  for (let index = 0; index < STARS.length; index += 1) {
    const star = STARS[index];
    const x = (((star.x - cam.x * star.depth) % 4000) + 4000) % 4000 / 4000 * VIEW.width * 1.0;
    const y = (((star.y - cam.y * star.depth) % 2400) + 2400) % 2400 / 2400 * VIEW.height;
    ctx.fillStyle = star.tint < 0.15 ? '#ffd9a8' : star.tint < 0.3 ? '#a8c8ff' : '#e6ecff';
    ctx.globalAlpha = 0.35 + star.depth * 2;
    ctx.fillRect(x, y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

export function hazards(ctx, cam, time) {
  for (let index = 0; index < HAZARDS.length; index += 1) {
    const zone = HAZARDS[index];
    const p = toScreen(cam, zone.x, zone.y);
    const r = zone.r * cam.zoom;
    if (p.x + r < 0 || p.x - r > VIEW.width || p.y + r < 0 || p.y - r > VIEW.height) continue;
    ctx.save();
    if (zone.kind === 'flare') {
      ctx.strokeStyle = 'rgba(255,120,50,0.35)';
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (zone.kind === 'belt') {
      const rand = makeRandom(31);
      ctx.fillStyle = '#6d655c';
      for (let k = 0; k < 120; k += 1) {
        const a = rand() * Math.PI * 2;
        const d = Math.sqrt(rand()) * r;
        const s = 1.5 + rand() * 5 * cam.zoom * 3;
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a + time * 0.02) * d, p.y + Math.sin(a + time * 0.02) * d, s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (zone.kind === 'storm') {
      ctx.strokeStyle = 'rgba(170,120,255,0.3)';
      ctx.lineWidth = 3;
      for (let k = 0; k < 7; k += 1) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * (0.3 + k * 0.1), time * 0.3 + k, time * 0.3 + k + 1.6);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = 'rgba(120,230,255,0.28)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 5; k += 1) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * (0.4 + k * 0.14), -time * 0.4 + k * 1.3, -time * 0.4 + k * 1.3 + 1.1);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,190,150,0.75)';
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(zone.name.toUpperCase(), p.x, p.y - r - 8);
  }
}

/** The whole route flown so far as one bold glowing line, for the chart and the end map. */
export function routeLine(ctx, cam, route) {
  if (route.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [width, color] of [[10, 'rgba(255,170,70,0.16)'], [3, 'rgba(255,200,120,0.9)']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (let index = 0; index < route.length; index += 1) {
      const p = toScreen(cam, route[index].x, route[index].y);
      if (index === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function wake(ctx, cam, trail) {
  if (trail.length < 2) return;
  ctx.lineWidth = 3;
  for (let index = 1; index < trail.length; index += 1) {
    const a = toScreen(cam, trail[index - 1].x, trail[index - 1].y);
    const b = toScreen(cam, trail[index].x, trail[index].y);
    ctx.strokeStyle = `rgba(255,190,110,${0.08 + 0.5 * (index / trail.length)})`;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

export function label(ctx, x, y, title, sub, color) {
  ctx.textAlign = 'center';
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(3,5,12,0.85)';
  ctx.strokeText(title, x, y);
  ctx.fillStyle = '#f1f4fa';
  ctx.fillText(title, x, y);
  if (sub !== '') {
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.strokeText(sub, x, y + 16);
    ctx.fillStyle = color;
    ctx.fillText(sub, x, y + 16);
  }
}

function places(ctx, cam, state, time) {
  for (let index = 0; index < BODIES.length; index += 1) {
    const body = BODIES[index];
    if (body.kind === 'beacon' && state.tow) continue;
    const p = toScreen(cam, body.x, body.y);
    const r = Math.max(4, body.r * cam.zoom);
    if (p.x + r * 3 < 0 || p.x - r * 3 > VIEW.width || p.y + r * 3 < 0 || p.y - r * 3 > VIEW.height) continue;
    const known = state.known.has(body.id);
    ctx.save();
    if (!known) ctx.globalAlpha = 0.3;
    paintBody(ctx, body, p.x, p.y, r, time);
    ctx.restore();
    if (!known) {
      label(ctx, p.x, p.y + r + 20, 'UNCHARTED SIGNAL', 'scan a charted world to reveal', '#8a93a8');
      continue;
    }
    let sub = '';
    let color = '#9fe8c8';
    if (body.scan === null) sub = state.tow ? 'HOME: DOCK HERE' : 'HOME STATION';
    else if (state.scanned.has(body.id)) {
      sub = 'SCANNED';
      color = '#8a93a8';
    } else {
      const bits = [`+${body.scan.data} DATA`];
      if (body.scan.fuel > 0) bits.push(`+${body.scan.fuel} FUEL`);
      if (body.scan.hull < 0) bits.push(`${body.scan.hull} HULL`);
      sub = bits.join(' · ');
      color = body.scan.hull < 0 ? '#ff9c7a' : body.scan.fuel > 0 ? '#ffd27a' : '#9fe8c8';
    }
    label(ctx, p.x, p.y + r + 22, body.name.toUpperCase(), sub, color);
  }
}

function scanRing(ctx, cam, state, near) {
  if (near === null) return;
  const p = toScreen(cam, near.x, near.y);
  const r = (near.r + SCAN.range) * cam.zoom;
  ctx.save();
  ctx.strokeStyle = 'rgba(127,240,216,0.55)';
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (state.scan.id === near.id && state.scan.progress > 0) {
    const s = toScreen(cam, state.ship.x, state.ship.y);
    ctx.strokeStyle = '#7ff0d8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, near.r * cam.zoom + 10, -Math.PI / 2, -Math.PI / 2 + state.scan.progress * Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.restore();
}

export function courseLine(ctx, cam, plan) {
  if (plan === null || plan.points.length < 2) return;
  ctx.save();
  ctx.lineWidth = 2.5;
  ctx.setLineDash([9, 7]);
  const n = plan.points.length;
  const split = plan.crash !== null ? Math.floor(n * 0.7) : n;
  const runs = [[0, split, 'rgba(127,240,216,0.85)'], [split - 1, n, 'rgba(255,90,70,0.95)']];
  for (let r = 0; r < runs.length; r += 1) {
    const [from, to, color] = runs[r];
    if (to - from < 2) continue;
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (let index = from; index < to; index += 1) {
      const p = toScreen(cam, plan.points[index].x, plan.points[index].y);
      if (index === from) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  ctx.restore();
  if (plan.crash !== null) {
    const c = toScreen(cam, plan.crash.x, plan.crash.y);
    ctx.save();
    ctx.strokeStyle = '#ff5a46';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c.x - 9, c.y - 9);
    ctx.lineTo(c.x + 9, c.y + 9);
    ctx.moveTo(c.x + 9, c.y - 9);
    ctx.lineTo(c.x - 9, c.y + 9);
    ctx.stroke();
    ctx.restore();
    label(ctx, c.x, c.y - 18, `IMPACT ${plan.crash.body.name.toUpperCase()} IN ${Math.ceil(plan.crash.t)}s`, '', '#ff5a46');
  }
}

export function towLine(ctx, cam, state, time) {
  if (!state.tow) return;
  const ship = state.ship;
  const v = Math.max(1, speedOf(ship));
  const bx = ship.x - (ship.vx / v) * 120;
  const by = ship.y - (ship.vy / v) * 120;
  const s = toScreen(cam, ship.x, ship.y);
  const b = toScreen(cam, bx, by);
  ctx.save();
  ctx.strokeStyle = 'rgba(127,240,216,0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
  paintBody(ctx, BODIES.find((body) => body.kind === 'beacon'), b.x, b.y, 12, time);
}

/** Draw the flying view: everything but the HUD. `plan` is the free-coast forecast or null. */
const SWING_SECONDS = 4;

/**
 * The swing just flown: its stretch of wake drawn thick and glowing, arrows at the way in and the
 * way out, and the turn gravity gave written beside the planet, for a few seconds after it ends.
 */
function swingArc(ctx, cam, state) {
  const swing = state.lastSwing;
  if (swing === null || state.time - swing.t > SWING_SECONDS || swing.path.length < 3) return;
  const pts = swing.path.map((p) => toScreen(cam, p.x, p.y));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [width, color] of [[16, 'rgba(255,170,70,0.18)'], [7, 'rgba(255,190,100,0.55)'], [3, '#ffe0a8']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let index = 1; index < pts.length; index += 1) ctx.lineTo(pts[index].x, pts[index].y);
    ctx.stroke();
  }
  const arrow = (a, b, label) => {
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.fillStyle = '#ffe0a8';
    ctx.beginPath();
    ctx.moveTo(b.x + Math.cos(ang) * 14, b.y + Math.sin(ang) * 14);
    ctx.lineTo(b.x + Math.cos(ang + 2.5) * 12, b.y + Math.sin(ang + 2.5) * 12);
    ctx.lineTo(b.x + Math.cos(ang - 2.5) * 12, b.y + Math.sin(ang - 2.5) * 12);
    ctx.closePath();
    ctx.fill();
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(3,5,12,0.85)';
    ctx.strokeText(label, b.x - Math.sin(ang) * 22, b.y + Math.cos(ang) * 22);
    ctx.fillText(label, b.x - Math.sin(ang) * 22, b.y + Math.cos(ang) * 22);
  };
  arrow(pts[0], pts[1], 'IN');
  arrow(pts[pts.length - 2], pts[pts.length - 1], 'OUT');
  // The label sits on the far side of the arc's middle from the planet.
  const body = bodyById(swing.id);
  const c = toScreen(cam, body.x, body.y);
  const mid = pts[Math.floor(pts.length / 2)];
  const away = Math.atan2(mid.y - c.y, mid.x - c.x);
  const lx = mid.x + Math.cos(away) * 70;
  const ly = mid.y + Math.sin(away) * 50;
  ctx.textAlign = Math.cos(away) > 0.3 ? 'left' : Math.cos(away) < -0.3 ? 'right' : 'center';
  ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeText(`${swing.degrees}° FREE TURN`, lx, ly);
  ctx.fillStyle = '#ffb347';
  ctx.fillText(`${swing.degrees}° FREE TURN`, lx, ly);
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.lineWidth = 4;
  const sub = `${swing.used} fuel burned · ${swing.saved} fuel saved`;
  ctx.strokeText(sub, lx, ly + 22);
  ctx.fillStyle = '#f1f4fa';
  ctx.fillText(sub, lx, ly + 22);
  ctx.restore();
}

export function drawSpace(ctx, state, cam, plan, near, time) {
  backdrop(ctx, cam);
  hazards(ctx, cam, time);
  wake(ctx, cam, state.trail);
  places(ctx, cam, state, time);
  swingArc(ctx, cam, state);
  scanRing(ctx, cam, state, near);
  courseLine(ctx, cam, plan);
  towLine(ctx, cam, state, time);
  revealPointers(ctx, cam, state);
  const s = toScreen(cam, state.ship.x, state.ship.y);
  // A soft halo so the skiff's silhouette reads against planets and black alike, then the ship
  // itself at a size a judge sees on a small cover, with its name beside it. Close in (a hero
  // shot round a planet) the skiff grows with the zoom, up to a cap.
  const size = Math.round(Math.min(100, Math.max(56, (56 * cam.zoom) / 0.36)));
  const glow = size * 0.82;
  const halo = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, glow);
  halo.addColorStop(0, 'rgba(255,220,170,0.22)');
  halo.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(s.x, s.y, glow, 0, Math.PI * 2);
  ctx.fill();
  paintShip(ctx, s.x, s.y, state.ship.angle, size, state.ship.burning, time);
  ctx.save();
  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(3,5,12,0.85)';
  ctx.strokeText('SKIFF', s.x + size * 0.6, s.y - size * 0.46);
  ctx.fillStyle = '#ffb454';
  ctx.fillText('SKIFF', s.x + size * 0.6, s.y - size * 0.46);
  ctx.restore();
  driftArrow(ctx, s, state.ship);
}

/**
 * The drift arrow: where the skiff is actually sliding, which is rarely where its nose points.
 * Its length grows with speed, so a burn that changes the drift shows at once.
 */
function driftArrow(ctx, s, ship) {
  const v = speedOf(ship);
  if (v < 20) return;
  const ux = ship.vx / v;
  const uy = ship.vy / v;
  const from = 40;
  const to = from + Math.min(90, 24 + v * 0.3);
  const ax = s.x + ux * to;
  const ay = s.y + uy * to;
  ctx.save();
  // White, so it never blends into the teal course line it usually runs along.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s.x + ux * from, s.y + uy * from);
  ctx.lineTo(ax, ay);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax + ux * 10, ay + uy * 10);
  ctx.lineTo(ax - uy * 7, ay + ux * 7);
  ctx.lineTo(ax + uy * 7, ay - ux * 7);
  ctx.closePath();
  ctx.fill();
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(3,5,12,0.85)';
  const label = `DRIFT ${Math.round(v)}`;
  // Beside the arrowhead, not past it, so the label never covers the head.
  ctx.strokeText(label, ax - uy * 20, ay + ux * 20 + 4);
  ctx.fillText(label, ax - uy * 20, ay + ux * 20 + 4);
  ctx.restore();
}

/** How long a scan's reveal pointers stay up, in seconds. */
const REVEAL_SECONDS = 3.5;

/**
 * After a scan reveals new places: a dashed pointer from the scanned world toward each one, ending
 * at the body if it is on screen or at the screen edge with its name and distance if not.
 */
function revealPointers(ctx, cam, state) {
  const reveal = state.reveal;
  if (reveal === null || state.time - reveal.t > REVEAL_SECONDS) return;
  const fade = 1 - (state.time - reveal.t) / REVEAL_SECONDS;
  const from = bodyById(reveal.from);
  const a = toScreen(cam, from.x, from.y);
  ctx.save();
  ctx.globalAlpha = Math.min(1, fade * 2);
  for (let index = 0; index < reveal.ids.length; index += 1) {
    const body = bodyById(reveal.ids[index]);
    const b = toScreen(cam, body.x, body.y);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    // Stop the pointer inside a 60 px margin so its label stays readable.
    let k = 1;
    const margin = 60;
    if (b.x < margin) k = Math.min(k, (margin - a.x) / dx);
    if (b.x > VIEW.width - margin) k = Math.min(k, (VIEW.width - margin - a.x) / dx);
    if (b.y < 210) k = Math.min(k, (210 - a.y) / dy);
    if (b.y > VIEW.height - margin - 60) k = Math.min(k, (VIEW.height - margin - 60 - a.y) / dy);
    k = Math.max(0.05, k);
    const ex = a.x + dx * k;
    const ey = a.y + dy * k;
    ctx.strokeStyle = '#9fe8c8';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.setLineDash([]);
    const angle = Math.atan2(dy, dx);
    ctx.fillStyle = '#9fe8c8';
    ctx.beginPath();
    ctx.moveTo(ex + Math.cos(angle) * 12, ey + Math.sin(angle) * 12);
    ctx.lineTo(ex + Math.cos(angle + 2.5) * 10, ey + Math.sin(angle + 2.5) * 10);
    ctx.lineTo(ex + Math.cos(angle - 2.5) * 10, ey + Math.sin(angle - 2.5) * 10);
    ctx.fill();
    const km = Math.round(Math.hypot(body.x - from.x, body.y - from.y));
    label(ctx, ex, ey + 30, `NEW: ${body.name.toUpperCase()}`, `${km.toLocaleString('en-US')} m · +${body.scan === null ? 0 : body.scan.data} data`, '#9fe8c8');
  }
  ctx.restore();
}

/** The camera for the flying view: on the ship, led a little ahead along its drift. */
export function followCamera(state, zoom) {
  const ship = state.ship;
  return { x: ship.x + ship.vx * 0.9, y: ship.y + ship.vy * 0.9, zoom };
}
