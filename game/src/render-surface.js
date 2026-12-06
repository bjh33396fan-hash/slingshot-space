// ROLE: the ground view. Draws one frame of the rover on a world's surface: the terrain painted
// from the world's row in surfaces.js (craters, ice cracks, shallows, lava flows, carved glyphs or
// a crashed ship) under the same upper-left sun as the planets, its hazard patches with names and costs, the dig sites (glowing until dug, then
// marked), the lander pad, the rover's tyre tracks and the rover itself, and the skiff holding
// orbit in the sky band. The ground HUD on top is hud.js's job.
import { GROUND } from './surfaces.js';
import { VIEW, ROVER } from './config.js';
import { makeRandom } from './random.js';
import { bodyById } from './world.js';
import { surfaceOf } from './surface.js';
import { paintBody, paintShip } from './painters.js';

/** Surface pixels per screen pixel: the ground view shows about two thirds of a surface. */
const ZOOM = 0.82;
const SKY = 120;

function hashId(text) {
  let h = 2166136261;
  for (let index = 0; index < text.length; index += 1) h = Math.imul(h ^ text.charCodeAt(index), 16777619);
  return h >>> 0;
}

/** Ground camera: follows the rover, kept inside the surface. */
export function groundCamera(ground) {
  const halfW = VIEW.width / 2 / ZOOM;
  const halfH = (VIEW.height - SKY) / 2 / ZOOM;
  return {
    x: Math.min(GROUND.width - halfW, Math.max(halfW, ground.rover.x)),
    y: Math.min(GROUND.height - halfH, Math.max(halfH, ground.rover.y)),
  };
}

function toGround(cam, x, y) {
  return { x: VIEW.width / 2 + (x - cam.x) * ZOOM, y: SKY + (VIEW.height - SKY) / 2 + (y - cam.y) * ZOOM };
}

function terrain(ctx, surface, cam) {
  const [base, dark, light] = surface.ground;
  const g = ctx.createLinearGradient(0, SKY, 0, VIEW.height);
  g.addColorStop(0, light);
  g.addColorStop(0.18, base);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fillRect(0, SKY, VIEW.width, VIEW.height - SKY);
  const rand = makeRandom(hashId(surface.id));
  // Pebbles and dust everywhere, then the world's own features.
  for (let index = 0; index < 900; index += 1) {
    const p = toGround(cam, rand() * GROUND.width, rand() * GROUND.height);
    const s = 1 + rand() * 3;
    ctx.fillStyle = rand() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.10)';
    ctx.fillRect(p.x, p.y, s, s);
  }
  // A far ridge on the horizon, so the ground reads as a world with distance, not a flat floor.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(0, SKY + 2);
  for (let x = 0; x <= VIEW.width; x += 40) ctx.lineTo(x, SKY - 6 - rand() * 26);
  ctx.lineTo(VIEW.width, SKY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillRect(0, SKY, VIEW.width, 3);
  // Boulders lit from the upper left like the planets, each with a shadow falling down-right.
  for (let index = 0; index < 46; index += 1) {
    const p = toGround(cam, rand() * GROUND.width, rand() * GROUND.height);
    const r = (8 + rand() * 22) * ZOOM;
    if (p.y - r < SKY + 4) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x + r * 0.7, p.y + r * 0.45, r * 1.2, r * 0.45, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(p.x - r * 0.3, p.y - r * 0.28, r * 0.5, r * 0.3, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.save();
  for (let index = 0; index < 34; index += 1) {
    const p = toGround(cam, rand() * GROUND.width, rand() * GROUND.height);
    const r = (30 + rand() * 120) * ZOOM;
    if (p.y + r < SKY) continue;
    if (surface.terrain === 'craters') {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 2, r, r * 0.6, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    } else if (surface.terrain === 'cracks') {
      ctx.strokeStyle = 'rgba(40,90,120,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      let x = p.x;
      let y = p.y;
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k += 1) {
        x += (rand() - 0.5) * r;
        y += (rand() - 0.5) * r * 0.6;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (surface.terrain === 'shallows') {
      ctx.fillStyle = 'rgba(120,230,230,0.16)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r * 1.4, r * 0.5, rand(), 0, Math.PI * 2);
      ctx.fill();
    } else if (surface.terrain === 'flows') {
      ctx.strokeStyle = `rgba(255,${100 + Math.floor(rand() * 80)},40,0.35)`;
      ctx.lineWidth = 3 + rand() * 4;
      ctx.beginPath();
      ctx.moveTo(p.x - r, p.y);
      ctx.quadraticCurveTo(p.x, p.y - r * 0.6, p.x + r, p.y + r * 0.2);
      ctx.stroke();
    } else if (surface.terrain === 'glyphs') {
      ctx.strokeStyle = 'rgba(216,180,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.5, 0, Math.PI * 2);
      ctx.moveTo(p.x - r * 0.5, p.y);
      ctx.lineTo(p.x + r * 0.5, p.y);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(30,28,34,0.5)';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r * 0.3);
      ctx.lineTo(p.x + r * 0.6, p.y);
      ctx.lineTo(p.x + r * 0.1, p.y + r * 0.25);
      ctx.lineTo(p.x - r * 0.5, p.y + r * 0.05);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Daylight over the ground, from the same upper-left sun that lights the planets and boulders:
 * a warm pool of light in the world's glow colour near the horizon, haze where the ground meets
 * the sky, and the far corners sinking into shadow, so the surface reads as a lit place with
 * depth rather than an even floor. Painted under the sites and labels, which stay crisp.
 */
function sunlight(ctx, surface) {
  const glow = surface.ground[3];
  const span = VIEW.height - SKY;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pool = ctx.createRadialGradient(VIEW.width * 0.3, SKY + span * 0.15, 0, VIEW.width * 0.3, SKY + span * 0.15, VIEW.width * 0.55);
  pool.addColorStop(0, glow);
  pool.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = pool;
  ctx.fillRect(0, SKY, VIEW.width, span);
  ctx.restore();
  ctx.save();
  const haze = ctx.createLinearGradient(0, SKY, 0, SKY + 70);
  haze.addColorStop(0, 'rgba(255,240,220,0.22)');
  haze.addColorStop(1, 'rgba(255,240,220,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, SKY, VIEW.width, 70);
  const shade = ctx.createRadialGradient(VIEW.width * 0.42, SKY + span * 0.4, span * 0.45, VIEW.width * 0.5, SKY + span * 0.5, VIEW.width * 0.72);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(8,4,12,0.5)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, SKY, VIEW.width, span);
  ctx.restore();
}

function sky(ctx, state, surface, time) {
  const body = bodyById(surface.id);
  const g = ctx.createLinearGradient(0, 0, 0, SKY);
  g.addColorStop(0, '#03050c');
  g.addColorStop(1, '#141a2c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, SKY);
  const rand = makeRandom(11);
  ctx.fillStyle = '#ffffff';
  for (let index = 0; index < 120; index += 1) ctx.fillRect(rand() * VIEW.width, rand() * SKY, 1, 1);
  // The world's horizon curve (inside the sky band only), and the skiff overhead holding orbit.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, SKY);
  ctx.clip();
  ctx.fillStyle = surface.ground[2];
  ctx.beginPath();
  ctx.ellipse(VIEW.width / 2, SKY + 900, 1400, 912, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const thessaly = bodyById('thessaly');
  if (body.id !== 'thessaly') paintBody(ctx, thessaly, 1150, 62, 34, time);
  // The skiff big enough to read as the same ship from the space view, on its dashed orbit line.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, SKY);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,180,84,0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -time * 20;
  ctx.beginPath();
  ctx.ellipse(VIEW.width / 2, 300, 820, 268, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const halo = ctx.createRadialGradient(300, 56, 0, 300, 56, 52);
  halo.addColorStop(0, 'rgba(255,220,170,0.28)');
  halo.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(240, 0, 120, SKY);
  paintShip(ctx, 300, 56, 0.1, 62, false, time);
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb454';
  ctx.fillText(`SKIFF HOLDING ORBIT OVER ${body.name.toUpperCase()}  ·  FUEL ${Math.round(state.ship.fuel)}`, 350, 62);
}

function pad(ctx, cam, surface, time) {
  const p = toGround(cam, surface.lander.x, surface.lander.y);
  ctx.strokeStyle = 'rgba(255,180,84,0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, ROVER.landerRange * ZOOM, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // The lander: a squat cabin on three legs, its beacon light pulsing.
  ctx.fillStyle = '#d6dbe4';
  ctx.beginPath();
  ctx.moveTo(p.x - 34, p.y + 10);
  ctx.lineTo(p.x - 22, p.y - 22);
  ctx.lineTo(p.x + 22, p.y - 22);
  ctx.lineTo(p.x + 34, p.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6c7586';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p.x - 30, p.y + 8);
  ctx.lineTo(p.x - 46, p.y + 30);
  ctx.moveTo(p.x + 30, p.y + 8);
  ctx.lineTo(p.x + 46, p.y + 30);
  ctx.stroke();
  ctx.fillStyle = `rgba(255,180,84,${0.5 + 0.5 * Math.sin(time * 4)})`;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 26, 5, 0, Math.PI * 2);
  ctx.fill();
  tag(ctx, p.x, p.y + 52, 'LANDER', 'recharge · L to lift off', '#ffb454');
}

function tag(ctx, x, y, title, sub, color) {
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(3,5,12,0.8)';
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.strokeText(title, x, y);
  ctx.fillStyle = '#f1f4fa';
  ctx.fillText(title, x, y);
  if (sub === '') return;
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.strokeText(sub, x, y + 16);
  ctx.fillStyle = color;
  ctx.fillText(sub, x, y + 16);
}

function patches(ctx, cam, surface, time) {
  for (let index = 0; index < surface.hazards.length; index += 1) {
    const patch = surface.hazards[index];
    const p = toGround(cam, patch.x, patch.y);
    const r = patch.r * ZOOM;
    const hot = patch.hull >= 10;
    const g = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r);
    g.addColorStop(0, hot ? 'rgba(255,90,40,0.55)' : 'rgba(160,120,255,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hot ? 'rgba(255,110,80,0.8)' : 'rgba(190,160,255,0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -time * 20;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const cost = patch.hull > 0 ? `-${patch.hull} hull/s` : `-${patch.battery} battery/s`;
    tag(ctx, p.x, p.y + 4, patch.name.toUpperCase(), cost, '#ff8a70');
  }
}

const SITE_COLOR = { ore: '#ffd27a', ice: '#9fe8ff', bio: '#9fe8a0', relic: '#d8b4ff', log: '#ffb454' };

/** How long a freshly dug site keeps bursting. */
const DIG_BURST_SECONDS = 4;

function sites(ctx, cam, state, surface, time) {
  for (let index = 0; index < surface.sites.length; index += 1) {
    const site = surface.sites[index];
    const p = toGround(cam, site.x, site.y);
    const dug = state.dug.has(site.id);
    const color = SITE_COLOR[site.kind];
    if (!dug) {
      const pulse = 22 + 6 * Math.sin(time * 3 + index);
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, pulse * 1.8);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, pulse * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = dug ? 'rgba(20,20,26,0.6)' : color;
    ctx.strokeStyle = '#0b0e18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 14);
    ctx.lineTo(p.x + 12, p.y);
    ctx.lineTo(p.x, p.y + 14);
    ctx.lineTo(p.x - 12, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const value = [`+${site.data} data`];
    if (site.fuel > 0) value.push(`+${site.fuel} fuel`);
    if (site.hull > 0) value.push(`+${site.hull} hull`);
    tag(ctx, p.x, p.y + 32, site.name.toUpperCase(), dug ? 'DUG' : value.join(' · '), dug ? '#8a93a8' : color);
    const last = state.landed.lastDig;
    if (last !== undefined && last.id === site.id) digBurst(ctx, p, site, color, state.time - last.t);
  }
}

/** The moment a find lands: rings bursting out of the site and its data rising off it. */
function digBurst(ctx, p, site, color, age) {
  if (age < 0 || age > DIG_BURST_SECONDS) return;
  const fade = 1 - age / DIG_BURST_SECONDS;
  ctx.save();
  ctx.strokeStyle = color;
  for (let ring = 0; ring < 3; ring += 1) {
    const r = 24 + (age * 70 + ring * 26) % 110;
    ctx.globalAlpha = fade * (1 - r / 140);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let ray = 0; ray < 8; ray += 1) {
    const a = (ray / 8) * Math.PI * 2 + 0.3;
    ctx.globalAlpha = fade * 0.8;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20);
    ctx.lineTo(p.x + Math.cos(a) * (40 + age * 30), p.y + Math.sin(a) * (40 + age * 30));
    ctx.stroke();
  }
  ctx.globalAlpha = fade;
  ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(3,5,12,0.85)';
  const rise = p.y - 46 - age * 22;
  ctx.strokeText(`+${site.data} DATA`, p.x, rise);
  ctx.fillStyle = color;
  ctx.fillText(`+${site.data} DATA`, p.x, rise);
  ctx.restore();
}

function tracks(ctx, cam, ground) {
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let index = 0; index < ground.tracks.length; index += 1) {
    const t = ground.tracks[index];
    const p = toGround(cam, t.x, t.y);
    const nx = -Math.sin(t.a) * 9;
    const ny = Math.cos(t.a) * 9;
    ctx.fillRect(p.x + nx - 2, p.y + ny - 2, 4, 4);
    ctx.fillRect(p.x - nx - 2, p.y - ny - 2, 4, 4);
  }
}

/**
 * The rover's next job: a marching dashed line from the rover to the nearest site not yet dug,
 * with the distance, so the ground always says where to drive next. Home to the lander when the
 * battery is low or every site is dug.
 */
function nextSite(ctx, cam, state, surface, r, time) {
  const ground = state.landed;
  let goal = null;
  let best = Infinity;
  if (ground.battery >= 30) {
    for (const site of surface.sites) {
      if (state.dug.has(site.id)) continue;
      const d = Math.hypot(site.x - ground.rover.x, site.y - ground.rover.y);
      if (d < best) {
        best = d;
        goal = { x: site.x, y: site.y, name: site.name, color: SITE_COLOR[site.kind] };
      }
    }
  }
  if (goal === null) {
    best = Math.hypot(surface.lander.x - ground.rover.x, surface.lander.y - ground.rover.y);
    goal = { x: surface.lander.x, y: surface.lander.y, name: 'Lander', color: '#ffb454' };
  }
  if (best < ROVER.digRange) return;
  const g = toGround(cam, goal.x, goal.y);
  const len = Math.hypot(g.x - r.x, g.y - r.y);
  const ux = (g.x - r.x) / len;
  const uy = (g.y - r.y) / len;
  const sx = r.x + ux * 52;
  const sy = r.y + uy * 52;
  const ex = g.x - ux * 30;
  const ey = g.y - uy * 30;
  ctx.save();
  ctx.strokeStyle = goal.color;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -time * 30;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = goal.color;
  ctx.beginPath();
  ctx.moveTo(ex + ux * 10, ey + uy * 10);
  ctx.lineTo(ex - uy * 8, ey + ux * 8);
  ctx.lineTo(ex + uy * 8, ey - ux * 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // The label sits beside the middle of the line, on the side away from the sky.
  const side = uy * -1 >= 0 ? 1 : -1;
  tag(ctx, (sx + ex) / 2 - uy * 22 * side, (sy + ey) / 2 + ux * 22 * side, `NEXT: ${goal.name.toUpperCase()}`, `${Math.round(best)} m`, goal.color);
}

/** The rover THISTLE: six wheels, a long cab, a mast with a dish, a lamp throwing light ahead. */
export function paintRover(ctx, x, y, angle, size, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const k = size / 40;
  ctx.scale(k, k);
  const lamp = ctx.createRadialGradient(40, 0, 4, 90, 0, 80);
  lamp.addColorStop(0, 'rgba(255,240,190,0.45)');
  lamp.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.moveTo(26, -8);
  ctx.lineTo(150, -60);
  ctx.lineTo(150, 60);
  ctx.lineTo(26, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-30, -20, 64, 44);
  ctx.fillStyle = '#1b1f2a';
  for (let index = -1; index <= 1; index += 1) {
    ctx.fillRect(index * 20 - 7, -22, 14, 8);
    ctx.fillRect(index * 20 - 7, 14, 14, 8);
  }
  ctx.fillStyle = '#e8ecf3';
  ctx.beginPath();
  ctx.roundRect(-28, -15, 56, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#c84a3a';
  ctx.fillRect(-28, -15, 10, 30);
  ctx.fillStyle = '#2a3a52';
  ctx.beginPath();
  ctx.roundRect(8, -11, 18, 22, 4);
  ctx.fill();
  ctx.strokeStyle = '#8a93a8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-10, -26);
  ctx.stroke();
  ctx.fillStyle = '#ffb454';
  ctx.beginPath();
  ctx.ellipse(-10, -28, 9, 4, Math.sin(time * 2) * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The world's one big named feature, drawn at ground scale behind the sites. */
function landmark(ctx, cam, surface, time) {
  const mark = surface.landmark;
  const p = toGround(cam, mark.x, mark.y);
  const k = ZOOM;
  const [, dark, light, glow] = surface.ground;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(20 * k, 30 * k, 230 * k, 60 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  if (surface.terrain === 'wreck') {
    // The Kestrel: a long broken hull nose-down in a furrow, one wing torn back, a fire still lit.
    ctx.rotate(-0.25);
    ctx.fillStyle = '#3a3840';
    ctx.fillRect(-260 * k, -14 * k, 120 * k, 28 * k);
    ctx.fillStyle = '#b9bcc6';
    ctx.beginPath();
    ctx.moveTo(-130 * k, -40 * k);
    ctx.lineTo(150 * k, -30 * k);
    ctx.lineTo(220 * k, 0);
    ctx.lineTo(150 * k, 30 * k);
    ctx.lineTo(-130 * k, 40 * k);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7d808c';
    ctx.beginPath();
    ctx.moveTo(-40 * k, 38 * k);
    ctx.lineTo(-150 * k, 150 * k);
    ctx.lineTo(-90 * k, 150 * k);
    ctx.lineTo(40 * k, 36 * k);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c84a3a';
    ctx.fillRect(-100 * k, -40 * k, 24 * k, 80 * k);
    ctx.fillStyle = '#26303f';
    ctx.fillRect(120 * k, -14 * k, 50 * k, 28 * k);
    ctx.strokeStyle = '#1c1c22';
    ctx.lineWidth = 6 * k;
    ctx.beginPath();
    ctx.moveTo(10 * k, -36 * k);
    ctx.lineTo(30 * k, 0);
    ctx.lineTo(0, 36 * k);
    ctx.stroke();
    const flame = 18 + 6 * Math.sin(time * 9);
    const g = ctx.createRadialGradient(-150 * k, 0, 2, -150 * k, 0, flame * 3 * k);
    g.addColorStop(0, 'rgba(255,220,120,0.95)');
    g.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(-150 * k, 0, flame * 3 * k, 0, Math.PI * 2);
    ctx.fill();
  } else if (surface.terrain === 'glyphs') {
    ctx.strokeStyle = light;
    ctx.lineWidth = 34 * k;
    ctx.beginPath();
    ctx.arc(0, 0, 130 * k, Math.PI * 0.95, Math.PI * 2.05);
    ctx.stroke();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 4 * k;
    ctx.beginPath();
    ctx.arc(0, 0, 130 * k, Math.PI, Math.PI * 2);
    ctx.stroke();
  } else if (surface.terrain === 'flows') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(0, 0, 220 * k, 120 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 110 * k);
    g.addColorStop(0, 'rgba(255,220,120,1)');
    g.addColorStop(1, 'rgba(255,80,20,0.1)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 130 * k, 64 * k, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Pylons, reeds or ice spires: a cluster of tall shapes in the world's light colour.
    for (let index = 0; index < 7; index += 1) {
      const x = (index - 3) * 50 * k;
      const h = (90 + ((index * 53) % 70)) * k;
      ctx.fillStyle = index % 2 === 0 ? light : glow;
      ctx.beginPath();
      ctx.moveTo(x - 14 * k, 20 * k);
      ctx.lineTo(x, 20 * k - h);
      ctx.lineTo(x + 14 * k, 20 * k);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
  tag(ctx, p.x, p.y + 96 * k, mark.name.toUpperCase(), '', '#f1f4fa');
}

/** One frame of the ground game; `view`, a surface point, pins the camera there instead. */
export function drawGround(ctx, state, time, view = null) {
  const ground = state.landed;
  const surface = surfaceOf(ground.id);
  const cam = view ?? groundCamera(ground);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, SKY, VIEW.width, VIEW.height - SKY);
  ctx.clip();
  terrain(ctx, surface, cam);
  sunlight(ctx, surface);
  patches(ctx, cam, surface, time);
  landmark(ctx, cam, surface, time);
  tracks(ctx, cam, ground);
  pad(ctx, cam, surface, time);
  sites(ctx, cam, state, surface, time);
  const r = toGround(cam, ground.rover.x, ground.rover.y);
  nextSite(ctx, cam, state, surface, r, time);
  paintRover(ctx, r.x, r.y, ground.rover.angle, 76, time);
  tag(ctx, r.x, r.y - 56, 'ROVER THISTLE', `BATTERY ${Math.round(ground.battery)}`, ground.battery < 30 ? '#ff6a55' : '#7ff0d8');
  ctx.restore();
  sky(ctx, state, surface, time);
}
