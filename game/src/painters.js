// ROLE: the look of every place and of the ship. One painter per body kind (station, rock, ice,
// ocean, lava, gas giant, ruin, star, beacon), each drawn lit from the same side with a night-side
// shadow and an atmosphere rim, plus the SKIFF, the player's ship: a needle nose with a glass
// canopy, swept twin booms ending in drive pods, panel seams and the same upper-left light, and an
// amber drive flame, drawn big enough that its silhouette always reads.
import { makeRandom } from './random.js';

/** Where the light comes from (unit vector, screen space): the upper left. */
const LIGHT = { x: -0.62, y: -0.78 };

function hash(text) {
  let h = 2166136261;
  for (let index = 0; index < text.length; index += 1) h = Math.imul(h ^ text.charCodeAt(index), 16777619);
  return h >>> 0;
}

/** The lit sphere every solid body starts from: a radial gradient from the lit side. */
function sphere(ctx, x, y, r, light, dark) {
  const g = ctx.createRadialGradient(x + LIGHT.x * r * 0.45, y + LIGHT.y * r * 0.45, r * 0.1, x, y, r);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** The night side: a soft dark crescent away from the light, and a thin rim of atmosphere. */
function shade(ctx, x, y, r, rim) {
  const g = ctx.createLinearGradient(x + LIGHT.x * r, y + LIGHT.y * r, x - LIGHT.x * r, y - LIGHT.y * r);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.05)');
  g.addColorStop(1, 'rgba(2,4,12,0.78)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (rim !== null) {
    const a = ctx.createRadialGradient(x, y, r * 0.96, x, y, r * 1.16);
    a.addColorStop(0, rim);
    a.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.16, 0, Math.PI * 2);
    ctx.fill();
  }
}

function clipCircle(ctx, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
}

function paintRock(ctx, body, x, y, r) {
  sphere(ctx, x, y, r, body.colors[0], body.colors[1]);
  const rand = makeRandom(hash(body.id));
  clipCircle(ctx, x, y, r);
  for (let index = 0; index < 14; index += 1) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * r * 0.9;
    const cr = r * (0.05 + rand() * 0.14);
    const cx = x + Math.cos(a) * d;
    const cy = y + Math.sin(a) * d;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = Math.max(1, cr * 0.18);
    ctx.beginPath();
    ctx.arc(cx, cy, cr, Math.PI * 0.9, Math.PI * 1.6);
    ctx.stroke();
  }
  ctx.restore();
  shade(ctx, x, y, r, null);
}

function paintIce(ctx, body, x, y, r) {
  sphere(ctx, x, y, r, body.colors[0], body.colors[1]);
  const rand = makeRandom(hash(body.id));
  clipCircle(ctx, x, y, r);
  ctx.strokeStyle = 'rgba(40,70,120,0.45)';
  ctx.lineWidth = Math.max(1, r * 0.025);
  for (let index = 0; index < 9; index += 1) {
    let px = x + (rand() - 0.5) * r * 1.8;
    let py = y + (rand() - 0.5) * r * 1.8;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let k = 0; k < 5; k += 1) {
      px += (rand() - 0.5) * r * 0.6;
      py += (rand() - 0.5) * r * 0.6;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.82, r * 0.55, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  shade(ctx, x, y, r, 'rgba(190,230,255,0.35)');
}

function paintOcean(ctx, body, x, y, r) {
  sphere(ctx, x, y, r, body.colors[0], body.colors[1]);
  const rand = makeRandom(hash(body.id));
  clipCircle(ctx, x, y, r);
  ctx.fillStyle = 'rgba(70,150,90,0.75)';
  for (let index = 0; index < 5; index += 1) {
    const cx = x + (rand() - 0.5) * r * 1.4;
    const cy = y + (rand() - 0.5) * r * 1.4;
    ctx.beginPath();
    for (let k = 0; k < 9; k += 1) {
      const a = (k / 9) * Math.PI * 2;
      const d = r * (0.12 + rand() * 0.2);
      ctx.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.lineCap = 'round';
  for (let index = 0; index < 6; index += 1) {
    const cy = y + (rand() - 0.5) * r * 1.6;
    const cx = x + (rand() - 0.5) * r;
    ctx.beginPath();
    ctx.arc(cx, cy, r * (0.3 + rand() * 0.4), Math.PI * 1.1, Math.PI * 1.6);
    ctx.stroke();
  }
  ctx.restore();
  shade(ctx, x, y, r, 'rgba(120,200,255,0.45)');
}

function paintLava(ctx, body, x, y, r) {
  sphere(ctx, x, y, r, '#5a2a1c', body.colors[1]);
  const rand = makeRandom(hash(body.id));
  clipCircle(ctx, x, y, r);
  ctx.strokeStyle = body.colors[0];
  ctx.shadowColor = body.colors[0];
  ctx.shadowBlur = r * 0.15;
  ctx.lineWidth = Math.max(1.5, r * 0.04);
  for (let index = 0; index < 8; index += 1) {
    let px = x + (rand() - 0.5) * r * 1.6;
    let py = y + (rand() - 0.5) * r * 1.6;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let k = 0; k < 4; k += 1) {
      px += (rand() - 0.5) * r * 0.7;
      py += (rand() - 0.5) * r * 0.7;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
  shade(ctx, x, y, r, 'rgba(255,110,40,0.4)');
}

function paintRings(ctx, body, x, y, r, front) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  ctx.beginPath();
  if (front) ctx.rect(-r * 2.4, 0, r * 4.8, r * 2);
  else ctx.rect(-r * 2.4, -r * 2, r * 4.8, r * 2);
  ctx.clip();
  for (let index = 0; index < 4; index += 1) {
    ctx.strokeStyle = index % 2 === 0 ? 'rgba(216,244,234,0.55)' : 'rgba(143,209,194,0.35)';
    ctx.lineWidth = r * (0.07 + index * 0.02);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * (1.45 + index * 0.17), r * (0.36 + index * 0.045), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function paintGas(ctx, body, x, y, r) {
  if (body.rings) paintRings(ctx, body, x, y, r, false);
  sphere(ctx, x, y, r, body.colors[2], body.colors[1]);
  const rand = makeRandom(hash(body.id));
  clipCircle(ctx, x, y, r);
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  for (let index = 0; index < 13; index += 1) {
    const by = -r + (index + rand() * 0.5) * (2 * r / 13);
    ctx.fillStyle = index % 2 === 0 ? body.colors[0] : body.colors[1];
    ctx.globalAlpha = 0.35 + rand() * 0.35;
    ctx.beginPath();
    ctx.moveTo(-r, by);
    for (let k = 0; k <= 12; k += 1) ctx.lineTo(-r + (k / 12) * 2 * r, by + Math.sin(k * 1.3 + index) * r * 0.03);
    ctx.lineTo(r, by + r * 0.09);
    ctx.lineTo(-r, by + r * 0.09);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(120,40,20,0.55)';
  ctx.beginPath();
  ctx.ellipse(r * 0.28, r * 0.3, r * 0.2, r * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  shade(ctx, x, y, r, body.rings ? 'rgba(160,240,220,0.35)' : 'rgba(255,210,150,0.35)');
  if (body.rings) paintRings(ctx, body, x, y, r, true);
}

function paintRuin(ctx, body, x, y, r, time) {
  paintRock(ctx, body, x, y, r);
  ctx.save();
  ctx.strokeStyle = body.colors[2];
  ctx.shadowColor = body.colors[2];
  ctx.shadowBlur = r * 0.4;
  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(time * 2);
  ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.62, r * 0.62, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let index = 0; index < 6; index += 1) {
    const a = (index / 6) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62);
    ctx.lineTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86);
    ctx.stroke();
  }
  ctx.restore();
}

function paintStar(ctx, body, x, y, r, time) {
  const glow = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 3.2);
  glow.addColorStop(0, 'rgba(255,170,70,0.55)');
  glow.addColorStop(0.4, 'rgba(255,110,40,0.16)');
  glow.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(x, y, 0, x, y, r);
  core.addColorStop(0, body.colors[0]);
  core.addColorStop(0.7, body.colors[1]);
  core.addColorStop(1, body.colors[2]);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,120,0.5)';
  ctx.lineWidth = Math.max(1, r * 0.03);
  for (let index = 0; index < 5; index += 1) {
    const a = index * 1.26 + time * 0.2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, r * 0.22, a + 1.8, a + 4.5);
    ctx.stroke();
  }
}

function paintPort(ctx, body, x, y, r, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = body.colors[0];
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = Math.max(1, r * 0.06);
  for (let index = 0; index < 6; index += 1) {
    const a = (index / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
    ctx.fillStyle = index % 2 === 0 ? '#ffd27a' : '#7ff0d8';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(2, r * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = body.colors[1];
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintBeacon(ctx, body, x, y, r, time) {
  const pulse = (time * 0.8) % 1;
  ctx.save();
  ctx.strokeStyle = body.colors[0];
  ctx.globalAlpha = 1 - pulse;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r * (1 + pulse * 3), 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.shadowColor = body.colors[0];
  ctx.shadowBlur = r * 0.8;
  ctx.fillStyle = body.colors[0];
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.6, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.6, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const PAINTERS = {
  port: paintPort,
  rock: paintRock,
  ice: paintIce,
  ocean: paintOcean,
  lava: paintLava,
  gas: paintGas,
  ruin: paintRuin,
  star: paintStar,
  beacon: paintBeacon,
};

/** Paint `body` centred at screen (x, y) with screen radius r. */
export function paintBody(ctx, body, x, y, r, time) {
  PAINTERS[body.kind](ctx, body, x, y, r, time);
}

/**
 * The SKIFF at screen (x, y) pointing along `angle`: a needle nose, two swept booms with fins, a
 * dark cockpit slit and, while burning, an amber drive flame. `size` is its length in pixels.
 */
export function paintShip(ctx, x, y, angle, size, burning, time) {
  const s = size / 30;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  if (burning) {
    const flicker = 0.8 + 0.2 * Math.sin(time * 40);
    const flame = ctx.createLinearGradient(-12, 0, -12 - 26 * flicker, 0);
    flame.addColorStop(0, 'rgba(255,240,190,1)');
    flame.addColorStop(0.4, 'rgba(255,160,50,0.9)');
    flame.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-11, -4);
    ctx.lineTo(-12 - 26 * flicker, 0);
    ctx.lineTo(-11, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#e9edf2';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(4, -4);
  ctx.lineTo(-6, -13);
  ctx.lineTo(-13, -13);
  ctx.lineTo(-9, -4);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-9, 4);
  ctx.lineTo(-13, 13);
  ctx.lineTo(-6, 13);
  ctx.lineTo(4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Lit from the upper left like the planets: the far wing and belly fall into shade.
  const shade = ctx.createLinearGradient(0, -13, 0, 13);
  shade.addColorStop(0, 'rgba(255,255,255,0.25)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(40,52,74,0.45)');
  ctx.fillStyle = shade;
  ctx.fill();
  // Panel seams down the spine and across each boom.
  ctx.strokeStyle = 'rgba(60,72,94,0.55)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, 0);
  ctx.moveTo(-2, -7);
  ctx.lineTo(-9, -7);
  ctx.moveTo(-2, 7);
  ctx.lineTo(-9, 7);
  ctx.stroke();
  // Twin drive pods at the back of the booms, glowing a cool idle blue when the engine is cold.
  ctx.fillStyle = '#5a6577';
  ctx.fillRect(-14, -11, 4, 4);
  ctx.fillRect(-14, 7, 4, 4);
  ctx.fillStyle = burning ? '#ffd27a' : 'rgba(127,220,255,0.9)';
  ctx.fillRect(-15, -10, 1.5, 2);
  ctx.fillRect(-15, 8, 1.5, 2);
  ctx.fillStyle = '#d2452f';
  ctx.beginPath();
  ctx.moveTo(-6, -13);
  ctx.lineTo(-13, -13);
  ctx.lineTo(-11, -9);
  ctx.lineTo(-5, -9);
  ctx.closePath();
  ctx.moveTo(-6, 13);
  ctx.lineTo(-13, 13);
  ctx.lineTo(-11, 9);
  ctx.lineTo(-5, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1b2433';
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(4, -2);
  ctx.lineTo(2, 0);
  ctx.lineTo(4, 2);
  ctx.closePath();
  ctx.fill();
  // A glint on the canopy, so the cockpit reads as glass.
  ctx.fillStyle = 'rgba(127,220,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(9, -0.3);
  ctx.lineTo(5, -1.4);
  ctx.lineTo(4.4, -0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(-12, -2, 2, 4);
  ctx.restore();
}
