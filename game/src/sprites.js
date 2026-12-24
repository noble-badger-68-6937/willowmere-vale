// Every sprite is painted from canvas shapes — no image assets at all.
import { PAL, TAU, clamp, roundedRect, text } from './config.js';

// Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour.
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => clamp(Math.round(v + amt * 255), 0, 255);
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `rgb(${r},${g},${b})`;
}

export function shadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.save();
  ctx.fillStyle = `rgba(38,49,61,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function glowOrb(ctx, x, y, r, color, alpha = 0.55) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// A little traveller seen from a high oblique angle. `o` carries cloak,
// hat, skin, facing (-1/1), walk phase, speed and whether the glowing
// Sunparcel rides on the backpack. Optional name tag pill overhead.
export function drawCharacter(ctx, x, y, o = {}) {
  const {
    cloak = PAL.teal, hat = PAL.gold, skin = '#f2c49b', scarf = PAL.coral,
    facing = 1, phase = 0, moving = false, parcel = false, name = null,
    scale = 1, hair = '#5a3a26',
  } = o;
  const bob = moving ? Math.abs(Math.sin(phase)) * 3 : Math.sin(phase * 0.4) * 0.8;
  const swing = moving ? Math.sin(phase) * 9 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);
  shadow(ctx, 0, 2, 17, 6, 0.25);
  // Legs and boots, alternating while walking.
  ctx.strokeStyle = '#4a3b2c';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -16 - bob); ctx.lineTo(-5 + swing, -2);
  ctx.moveTo(5, -16 - bob); ctx.lineTo(6 - swing, -2);
  ctx.stroke();
  ctx.fillStyle = '#33261a';
  ctx.beginPath();
  ctx.ellipse(-4 + swing, -1, 6, 3.4, 0, 0, TAU);
  ctx.ellipse(7 - swing, -1, 6, 3.4, 0, 0, TAU);
  ctx.fill();
  // Backpack behind the cloak, with the Sunparcel glowing on top.
  ctx.fillStyle = '#8a6d3b';
  roundedRect(ctx, -19, -44 - bob, 15, 24, 6);
  ctx.fill();
  ctx.fillStyle = shade('#8a6d3b', -0.12);
  roundedRect(ctx, -19, -44 - bob, 15, 8, 6);
  ctx.fill();
  if (parcel) {
    glowOrb(ctx, -12, -52 - bob, 30, 'rgba(255,205,80,0.9)', 0.75);
    ctx.fillStyle = '#ffe9a8';
    roundedRect(ctx, -20, -60 - bob, 17, 14, 3);
    ctx.fill();
    ctx.strokeStyle = PAL.goldDeep;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11.5, -60 - bob); ctx.lineTo(-11.5, -46 - bob);
    ctx.moveTo(-20, -53 - bob); ctx.lineTo(-3, -53 - bob);
    ctx.stroke();
  }
  // Cloak: a tapered gradient bell.
  const grad = ctx.createLinearGradient(0, -52 - bob, 0, -12 - bob);
  grad.addColorStop(0, shade(cloak, 0.14));
  grad.addColorStop(1, shade(cloak, -0.16));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-8, -50 - bob);
  ctx.quadraticCurveTo(-19, -30 - bob, -16, -13 - bob);
  ctx.quadraticCurveTo(0, -8 - bob, 16, -13 - bob);
  ctx.quadraticCurveTo(19, -30 - bob, 8, -50 - bob);
  ctx.quadraticCurveTo(0, -55 - bob, -8, -50 - bob);
  ctx.fill();
  // Belt with a brass buckle.
  ctx.fillStyle = '#5a3a26';
  ctx.fillRect(-13, -30 - bob, 26, 5);
  ctx.fillStyle = PAL.brassLight;
  ctx.fillRect(-3, -30 - bob, 7, 5);
  // Swinging arm.
  ctx.strokeStyle = shade(cloak, -0.08);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(9, -45 - bob);
  ctx.lineTo(16 - swing * 0.7, -27 - bob);
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(16 - swing * 0.7, -26 - bob, 4, 0, TAU);
  ctx.fill();
  // Fluttering scarf tail.
  const flutter = Math.sin(phase * 1.7) * 4;
  ctx.fillStyle = scarf;
  ctx.beginPath();
  ctx.moveTo(-6, -52 - bob);
  ctx.quadraticCurveTo(-20, -46 - bob + flutter, -24, -34 - bob + flutter);
  ctx.quadraticCurveTo(-15, -36 - bob, -8, -44 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1, -51 - bob, 10, 5, 0, 0, TAU);
  ctx.fill();
  // Head, hair, face.
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(-2, -62 - bob, 11.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(2, -62 - bob, 10.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(239,111,92,0.55)';
  ctx.beginPath();
  ctx.arc(8, -58 - bob, 3.4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(6.5, -63 - bob, 1.7, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(6, -59 - bob, 3.6, 0.15 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
  // Wide-brim hat.
  ctx.fillStyle = shade(hat, -0.08);
  ctx.beginPath();
  ctx.ellipse(1, -70 - bob, 19, 6, -0.06, 0, TAU);
  ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.ellipse(0, -72 - bob, 11, 8, 0, Math.PI, TAU);
  ctx.fill();
  ctx.fillRect(-11, -73 - bob, 22, 3);
  ctx.fillStyle = PAL.coral;
  ctx.fillRect(-11, -71.5 - bob, 22, 3);
  ctx.restore();
  if (name) {
    ctx.save();
    ctx.font = '700 13px "Trebuchet MS", system-ui, sans-serif';
    const w = ctx.measureText(name).width + 18;
    ctx.fillStyle = 'rgba(38,49,61,0.78)';
    roundedRect(ctx, x - w / 2, y - 102 * scale, w, 21, 10);
    ctx.fill();
    text(ctx, name, x, y - 91 * scale, 13, PAL.cream, 'center');
    ctx.restore();
  }
}

export function drawHouse(ctx, h, time, darkness) {
  const roof = PAL.roofs[h.roof % PAL.roofs.length];
  const wall = PAL.walls[h.roof % PAL.walls.length];
  const { x, y, w, h: hh } = h;
  shadow(ctx, x + 8, y + hh * 0.42, w * 0.58, 16, 0.2);
  // Side wall (slightly darker) then front wall.
  ctx.fillStyle = shade(wall, -0.1);
  ctx.fillRect(x + w / 2, y - hh * 0.28, 16, hh * 0.72);
  ctx.fillStyle = wall;
  ctx.fillRect(x - w / 2, y - hh * 0.28, w, hh * 0.72);
  // Timber beams.
  ctx.strokeStyle = 'rgba(122,82,48,0.75)';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - w / 2 + 2, y - hh * 0.28 + 2, w - 4, hh * 0.72 - 4);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y + hh * 0.08); ctx.lineTo(x + w / 2, y + hh * 0.08);
  ctx.moveTo(x - w / 6, y - hh * 0.28); ctx.lineTo(x - w / 6, y + hh * 0.44);
  ctx.moveTo(x + w / 6, y - hh * 0.28); ctx.lineTo(x + w / 6, y + hh * 0.44);
  ctx.stroke();
  // Roof prism with shingle lines.
  const ry = y - hh * 0.28, peak = y - hh * 0.95;
  ctx.fillStyle = shade(roof, -0.14);
  ctx.beginPath();
  ctx.moveTo(x + w / 2 + 12, ry); ctx.lineTo(x + w / 2 + 16, ry - hh * 0.34);
  ctx.lineTo(x + 16, peak); ctx.lineTo(x, peak); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 12, ry); ctx.lineTo(x, peak); ctx.lineTo(x + w / 2 + 12, ry);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(x - (w / 2 + 12) * (1 - t), ry - (ry - peak) * t);
    ctx.lineTo(x + (w / 2 + 12) * (1 - t), ry - (ry - peak) * t);
    ctx.stroke();
  }
  // Chimney with drifting smoke puffs.
  ctx.fillStyle = PAL.stoneDark;
  ctx.fillRect(x + w * 0.26, peak + 6, 15, 30);
  for (let i = 0; i < 3; i++) {
    const t = ((time * 0.24 + i / 3 + (x % 7) * 0.13) % 1);
    ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(x + w * 0.26 + 8 + t * 26, peak + 2 - t * 44, 6 + t * 11, 0, TAU);
    ctx.fill();
  }
  // Door and glowing windows.
  ctx.fillStyle = '#6b4630';
  roundedRect(ctx, x - 13, y + hh * 0.02, 26, hh * 0.42, 10);
  ctx.fill();
  ctx.fillStyle = PAL.brassLight;
  ctx.beginPath(); ctx.arc(x + 7, y + hh * 0.24, 2.6, 0, TAU); ctx.fill();
  for (const wx of [x - w * 0.32, x + w * 0.32]) {
    if (darkness > 0.15) glowOrb(ctx, wx, y + hh * 0.08, 30, 'rgba(255,196,86,0.85)', darkness * 0.8);
    ctx.fillStyle = darkness > 0.15 ? '#ffd98a' : '#bfe3ee';
    roundedRect(ctx, wx - 11, y - hh * 0.06, 22, 26, 4);
    ctx.fill();
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx, y - hh * 0.06); ctx.lineTo(wx, y - hh * 0.06 + 26);
    ctx.stroke();
  }
  // Hanging sign board.
  if (h.sign) {
    ctx.fillStyle = '#5a3a26';
    ctx.fillRect(x - w / 2 - 4, y - hh * 0.2, 5, 34);
    ctx.fillStyle = PAL.paper;
    roundedRect(ctx, x - w / 2 - 34, y - hh * 0.2 + 8, 66, 22, 5);
    ctx.fill();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, h.sign, x - w / 2 - 1, y - hh * 0.2 + 19, 13, PAL.ink, 'center');
  }
}

export function drawClocktower(ctx, x, y, time, clock, darkness) {
  shadow(ctx, x + 12, y + 62, 62, 15, 0.22);
  // Stone shaft, 252 units tall overall.
  const grad = ctx.createLinearGradient(x - 42, 0, x + 42, 0);
  grad.addColorStop(0, shade(PAL.stone, 0.1));
  grad.addColorStop(1, shade(PAL.stone, -0.16));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 44, y + 62); ctx.lineTo(x - 34, y - 118);
  ctx.lineTo(x + 34, y - 118); ctx.lineTo(x + 44, y + 62);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(38,49,61,0.25)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    const yy = y + 62 - i * 36;
    ctx.beginPath(); ctx.moveTo(x - 42 + i, yy); ctx.lineTo(x + 42 - i, yy); ctx.stroke();
  }
  // Arched door and slit windows.
  ctx.fillStyle = '#5a3a26';
  roundedRect(ctx, x - 14, y + 18, 28, 44, 13); ctx.fill();
  for (const wy of [y - 8, y - 46]) {
    ctx.fillStyle = darkness > 0.15 ? '#ffd98a' : '#42536b';
    roundedRect(ctx, x - 6, wy, 12, 20, 6); ctx.fill();
  }
  // Clock face with real hands from the day clock.
  if (darkness > 0.1) glowOrb(ctx, x, y - 92, 58, 'rgba(255,214,120,0.9)', darkness * 0.75);
  ctx.fillStyle = PAL.cream;
  ctx.beginPath(); ctx.arc(x, y - 92, 30, 0, TAU); ctx.fill();
  ctx.strokeStyle = PAL.goldDeep; ctx.lineWidth = 5; ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.arc(x + Math.sin(a) * 24, y - 92 - Math.cos(a) * 24, i % 3 === 0 ? 2.6 : 1.5, 0, TAU);
    ctx.fill();
  }
  const hourA = ((clock * 24) % 12) / 12 * TAU;
  const minA = ((clock * 24 * 60) % 60) / 60 * TAU;
  ctx.strokeStyle = PAL.ink; ctx.lineCap = 'round';
  ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(x, y - 92);
  ctx.lineTo(x + Math.sin(hourA) * 15, y - 92 - Math.cos(hourA) * 15); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y - 92);
  ctx.lineTo(x + Math.sin(minA) * 22, y - 92 - Math.cos(minA) * 22); ctx.stroke();
  ctx.fillStyle = PAL.coral;
  ctx.beginPath(); ctx.arc(x, y - 92, 3.5, 0, TAU); ctx.fill();
  // Bell arch under a teal spire with a coral pennant.
  ctx.fillStyle = shade(PAL.stone, -0.05);
  ctx.fillRect(x - 30, y - 152, 60, 36);
  ctx.fillStyle = '#42536b';
  roundedRect(ctx, x - 15, y - 148, 30, 32, 14); ctx.fill();
  ctx.fillStyle = PAL.brassLight;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 122); ctx.quadraticCurveTo(x, y - 146, x + 10, y - 122);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PAL.tealDeep;
  ctx.beginPath();
  ctx.moveTo(x - 40, y - 152); ctx.lineTo(x, y - 190); ctx.lineTo(x + 40, y - 152);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x, y - 190); ctx.lineTo(x, y - 206); ctx.stroke();
  const wave = Math.sin(time * 5) * 4;
  ctx.fillStyle = PAL.coral;
  ctx.beginPath();
  ctx.moveTo(x, y - 206); ctx.lineTo(x + 30, y - 200 + wave); ctx.lineTo(x, y - 194);
  ctx.closePath(); ctx.fill();
}

export function drawWindmill(ctx, x, y, time) {
  shadow(ctx, x + 14, y + 66, 78, 17, 0.2);
  const grad = ctx.createLinearGradient(x - 58, 0, x + 58, 0);
  grad.addColorStop(0, '#f3e6cf');
  grad.addColorStop(1, '#d9c39c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 58, y + 66); ctx.lineTo(x - 34, y - 108);
  ctx.lineTo(x + 34, y - 108); ctx.lineTo(x + 58, y + 66);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(122,82,48,0.5)'; ctx.lineWidth = 3;
  for (const t of [0.3, 0.55, 0.8]) {
    const yy = y + 66 - t * 174, half = 58 - t * 24;
    ctx.beginPath(); ctx.moveTo(x - half, yy); ctx.lineTo(x + half, yy); ctx.stroke();
  }
  ctx.fillStyle = '#6b4630';
  roundedRect(ctx, x - 15, y + 22, 30, 44, 12); ctx.fill();
  ctx.fillStyle = '#bfe3ee';
  roundedRect(ctx, x - 10, y - 52, 20, 24, 5); ctx.fill();
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2.5; ctx.stroke();
  // Red cap.
  ctx.fillStyle = PAL.coralDeep;
  ctx.beginPath();
  ctx.moveTo(x - 44, y - 106); ctx.quadraticCurveTo(x, y - 158, x + 44, y - 106);
  ctx.closePath(); ctx.fill();
  // Four lattice sails turning slowly.
  ctx.save();
  ctx.translate(x, y - 104);
  ctx.rotate(time * 0.45);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i / 4) * TAU);
    ctx.fillStyle = 'rgba(255,246,223,0.92)';
    ctx.beginPath();
    ctx.moveTo(6, 0); ctx.lineTo(112, -17); ctx.lineTo(112, 13); ctx.lineTo(6, 7);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.lineWidth = 2;
    for (const t of [0.35, 0.65]) {
      ctx.beginPath();
      ctx.moveTo(6 + 106 * t, -17 * t + 1); ctx.lineTo(6 + 106 * t, 13 * t + 5);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.fillStyle = PAL.brass;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, TAU); ctx.fill();
  ctx.restore();
}

export function drawBeacon(ctx, x, y, time, lit, darkness) {
  shadow(ctx, x + 14, y + 74, 84, 18, 0.22);
  // Rocky plinth.
  ctx.fillStyle = PAL.rockDark;
  ctx.beginPath();
  ctx.ellipse(x, y + 68, 92, 26, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PAL.rock;
  ctx.beginPath();
  ctx.ellipse(x - 8, y + 60, 76, 22, 0, 0, TAU);
  ctx.fill();
  // Tapered stone tower.
  const grad = ctx.createLinearGradient(x - 48, 0, x + 48, 0);
  grad.addColorStop(0, shade(PAL.stone, 0.12));
  grad.addColorStop(1, shade(PAL.stone, -0.18));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 50, y + 64); ctx.lineTo(x - 30, y - 128);
  ctx.lineTo(x + 30, y - 128); ctx.lineTo(x + 50, y + 64);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(38,49,61,0.28)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    const yy = y + 64 - i * 32, half = 50 - i * 3.4;
    ctx.beginPath(); ctx.moveTo(x - half, yy); ctx.lineTo(x + half, yy); ctx.stroke();
  }
  // Sun banner down the front.
  ctx.fillStyle = PAL.coral;
  ctx.beginPath();
  ctx.moveTo(x - 17, y - 96); ctx.lineTo(x + 17, y - 96);
  ctx.lineTo(x + 17, y - 26); ctx.lineTo(x, y - 12); ctx.lineTo(x - 17, y - 26);
  ctx.closePath(); ctx.fill();
  text(ctx, '☀', x, y - 66, 30, PAL.gold, 'center');
  ctx.fillStyle = '#5a3a26';
  roundedRect(ctx, x - 13, y + 24, 26, 40, 12); ctx.fill();
  // Brazier bowl on top.
  ctx.fillStyle = '#4a3b2c';
  ctx.beginPath();
  ctx.moveTo(x - 34, y - 128); ctx.lineTo(x + 34, y - 128);
  ctx.quadraticCurveTo(x + 24, y - 104, x, y - 104);
  ctx.quadraticCurveTo(x - 24, y - 104, x - 34, y - 128);
  ctx.fill();
  ctx.fillStyle = '#33261a';
  ctx.beginPath(); ctx.ellipse(x, y - 128, 34, 8, 0, 0, TAU); ctx.fill();
  if (lit) {
    const flicker = Math.sin(time * 11) * 4 + Math.sin(time * 23) * 2.5;
    glowOrb(ctx, x, y - 152, 150, 'rgba(255,190,70,0.95)', 0.55 + darkness * 0.4);
    for (const [w, h, col] of [[30, 62, '#ef6f5c'], [21, 50, '#f4b942'], [12, 36, '#fff3b0']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y - 126);
      ctx.quadraticCurveTo(x - w / 2, y - 126 - h * 0.55, x + flicker, y - 126 - h);
      ctx.quadraticCurveTo(x + w / 2, y - 126 - h * 0.55, x + w / 2, y - 126);
      ctx.quadraticCurveTo(x, y - 118, x - w / 2, y - 126);
      ctx.fill();
    }
    // Rising embers.
    for (let i = 0; i < 7; i++) {
      const t = (time * 0.35 + i / 7) % 1;
      ctx.fillStyle = `rgba(255,205,90,${0.9 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(x + Math.sin(i * 7 + time * 2) * 16 * t, y - 140 - t * 90, 2.6, 0, TAU);
      ctx.fill();
    }
  } else {
    // Cold logs waiting for a spark.
    ctx.strokeStyle = '#5a3a26'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 124); ctx.lineTo(x + 14, y - 136);
    ctx.moveTo(x + 18, y - 124); ctx.lineTo(x - 12, y - 138);
    ctx.stroke();
  }
}

export function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 1.1 + t.phase) * 2.2;
  const s = t.s;
  shadow(ctx, t.x + 7 * s, t.y + 4, 30 * s, 9 * s, 0.2);
  if (t.kind === 'mushroom') {
    ctx.fillStyle = PAL.mushroomStem;
    ctx.beginPath();
    ctx.moveTo(t.x - 13 * s, t.y); ctx.quadraticCurveTo(t.x - 9 * s, t.y - 52 * s, t.x, t.y - 58 * s);
    ctx.quadraticCurveTo(t.x + 9 * s, t.y - 52 * s, t.x + 13 * s, t.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.mushroomCap;
    ctx.beginPath();
    ctx.ellipse(t.x + sway, t.y - 58 * s, 42 * s, 26 * s, 0, Math.PI, TAU);
    ctx.quadraticCurveTo(t.x, t.y - 40 * s, t.x - 42 * s, t.y - 58 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,246,223,0.9)';
    for (const [dx, dy, r] of [[-20, -66, 6], [4, -76, 7.5], [22, -62, 5], [-4, -60, 4.5]]) {
      ctx.beginPath(); ctx.arc(t.x + dx * s + sway, t.y + dy * s, r * s, 0, TAU); ctx.fill();
    }
    return;
  }
  // Trunk.
  ctx.strokeStyle = PAL.trunk;
  ctx.lineWidth = 9 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(t.x, t.y);
  ctx.quadraticCurveTo(t.x + sway * 0.4, t.y - 30 * s, t.x + sway, t.y - 48 * s);
  ctx.stroke();
  if (t.kind === 'pine') {
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * s, yy = t.y - (34 + i * 30) * s;
      ctx.fillStyle = shade(PAL.pine, i * 0.06 - 0.05);
      ctx.beginPath();
      ctx.moveTo(t.x + sway - w, yy);
      ctx.lineTo(t.x + sway, yy - 44 * s);
      ctx.lineTo(t.x + sway + w, yy);
      ctx.quadraticCurveTo(t.x + sway, yy + 10 * s, t.x + sway - w, yy);
      ctx.fill();
    }
    return;
  }
  const palette = {
    round: [PAL.leaf, PAL.leafLight, shade(PAL.leaf, -0.1)],
    autumn: [PAL.autumn, PAL.autumnRed, PAL.gold],
    willow: [PAL.willow, shade(PAL.willow, 0.12), shade(PAL.willow, -0.08)],
  }[t.kind] || [PAL.leaf, PAL.leafLight, PAL.leaf];
  const blobs = [[0, -78, 40], [-30, -58, 30], [30, -58, 30], [-14, -92, 28], [16, -94, 27]];
  blobs.forEach(([dx, dy, r], i) => {
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.arc(t.x + (dx + sway) * s, t.y + dy * s, r * s, 0, TAU);
    ctx.fill();
  });
  if (t.kind === 'willow') {
    ctx.strokeStyle = 'rgba(127,191,106,0.75)';
    ctx.lineWidth = 3.5 * s;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(t.x + i * 13 * s + sway, t.y - 84 * s);
      ctx.quadraticCurveTo(t.x + i * 17 * s + sway * 1.6, t.y - 44 * s, t.x + i * 15 * s + sway, t.y - 14 * s);
      ctx.stroke();
    }
  }
  // Fruit dots on orchard-round trees.
  if (t.kind === 'round') {
    ctx.fillStyle = '#ef6f5c';
    for (const [dx, dy] of [[-22, -70], [12, -86], [26, -56], [-6, -52]]) {
      ctx.beginPath(); ctx.arc(t.x + (dx + sway) * s, t.y + dy * s, 3.6 * s, 0, TAU); ctx.fill();
    }
  }
}

export function drawRock(ctx, r) {
  shadow(ctx, r.x + 5, r.y + 3, 24 * r.s, 7 * r.s, 0.2);
  ctx.fillStyle = PAL.rock;
  ctx.beginPath();
  ctx.moveTo(r.x - 24 * r.s, r.y);
  ctx.lineTo(r.x - 14 * r.s, r.y - 22 * r.s);
  ctx.lineTo(r.x + 4 * r.s, r.y - 30 * r.s);
  ctx.lineTo(r.x + 24 * r.s, r.y - 12 * r.s);
  ctx.lineTo(r.x + 20 * r.s, r.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(PAL.rock, 0.13);
  ctx.beginPath();
  ctx.moveTo(r.x - 14 * r.s, r.y - 22 * r.s);
  ctx.lineTo(r.x + 4 * r.s, r.y - 30 * r.s);
  ctx.lineTo(r.x + 8 * r.s, r.y - 8 * r.s);
  ctx.lineTo(r.x - 6 * r.s, r.y - 6 * r.s);
  ctx.closePath(); ctx.fill();
}

export function drawStone(ctx, x, y, time, index) {
  shadow(ctx, x + 6, y + 4, 26, 8, 0.22);
  const h = 74 + (index % 3) * 14;
  const grad = ctx.createLinearGradient(x - 20, 0, x + 20, 0);
  grad.addColorStop(0, shade(PAL.stone, 0.08));
  grad.addColorStop(1, shade(PAL.stoneDark, -0.05));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 20, y);
  ctx.lineTo(x - 15, y - h);
  ctx.quadraticCurveTo(x, y - h - 12, x + 15, y - h);
  ctx.lineTo(x + 20, y);
  ctx.closePath(); ctx.fill();
  // Glowing rune.
  const pulse = 0.55 + Math.sin(time * 2 + index * 1.3) * 0.3;
  glowOrb(ctx, x, y - h * 0.55, 26, 'rgba(120,220,230,0.9)', pulse * 0.6);
  ctx.strokeStyle = `rgba(160,240,245,${pulse})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - h * 0.72);
  ctx.lineTo(x + 8, y - h * 0.52);
  ctx.lineTo(x, y - h * 0.34);
  ctx.lineTo(x - 8, y - h * 0.52);
  ctx.closePath(); ctx.stroke();
}

export function drawStall(ctx, stall, time) {
  const { x, y } = stall;
  shadow(ctx, x + 6, y + 30, 62, 12, 0.2);
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(x - 52, y - 2, 104, 34);
  ctx.fillStyle = shade('#8a6d3b', 0.12);
  ctx.fillRect(x - 56, y - 10, 112, 12);
  // Fruit piles.
  const fruits = ['#ef6f5c', '#f4b942', '#63b45e', '#7a6aa8'];
  fruits.forEach((col, i) => {
    ctx.fillStyle = col;
    for (let j = 0; j < 5; j++) {
      ctx.beginPath();
      ctx.arc(x - 38 + i * 25 + (j % 3) * 8, y - 14 - Math.floor(j / 3) * 8, 6, 0, TAU);
      ctx.fill();
    }
  });
  // Posts and striped awning.
  ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 54, y + 30); ctx.lineTo(x - 54, y - 58);
  ctx.moveTo(x + 54, y + 30); ctx.lineTo(x + 54, y - 58);
  ctx.stroke();
  const flap = Math.sin(time * 3 + x) * 2;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? PAL.cream : stall.awning;
    ctx.beginPath();
    const x0 = x - 64 + i * (128 / 6);
    ctx.moveTo(x0, y - 52 + flap);
    ctx.lineTo(x0 + 128 / 6, y - 52 + flap);
    ctx.lineTo(x0 + 128 / 6 - 6, y - 86);
    ctx.lineTo(x0 + 6, y - 86);
    ctx.closePath(); ctx.fill();
  }
}

export function drawLamp(ctx, lamp, darkness) {
  ctx.strokeStyle = '#42536b';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lamp.x, lamp.y);
  ctx.lineTo(lamp.x, lamp.y - 46);
  ctx.stroke();
  if (darkness > 0.08) glowOrb(ctx, lamp.x, lamp.y - 52, 52, 'rgba(255,205,95,0.95)', darkness * 0.85);
  ctx.fillStyle = '#26313d';
  roundedRect(ctx, lamp.x - 8, lamp.y - 62, 16, 20, 4);
  ctx.fill();
  ctx.fillStyle = darkness > 0.08 ? '#ffd98a' : '#e8f2f5';
  roundedRect(ctx, lamp.x - 5, lamp.y - 59, 10, 14, 3);
  ctx.fill();
  ctx.fillStyle = PAL.coral;
  ctx.beginPath();
  ctx.moveTo(lamp.x - 11, lamp.y - 62);
  ctx.lineTo(lamp.x, lamp.y - 72);
  ctx.lineTo(lamp.x + 11, lamp.y - 62);
  ctx.closePath(); ctx.fill();
}

export function drawSignpost(ctx, sign) {
  shadow(ctx, sign.x + 4, sign.y + 3, 16, 5, 0.2);
  ctx.strokeStyle = '#6b4630';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sign.x, sign.y);
  ctx.lineTo(sign.x, sign.y - 74);
  ctx.stroke();
  const board = (label, yy, dir) => {
    ctx.fillStyle = '#a97c50';
    ctx.beginPath();
    ctx.moveTo(sign.x, yy - 10);
    ctx.lineTo(sign.x + dir * 58, yy - 10);
    ctx.lineTo(sign.x + dir * 70, yy);
    ctx.lineTo(sign.x + dir * 58, yy + 10);
    ctx.lineTo(sign.x, yy + 10);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, label, sign.x + dir * 30, yy + 1, 12.5, PAL.cream, 'center');
  };
  board(sign.a, sign.y - 64, 1);
  board(sign.b, sign.y - 40, -1);
}

// The brass runabout, drawn rotated to its heading. The driver is drawn
// upright over the seat by the renderer (pass driver options here).
export function drawCart(ctx, cart, time, darkness, driver = null) {
  const { x, y, angle, speed } = cart;
  shadow(ctx, x + 6, y + 10, 58, 20, 0.26);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Wheels with brass hubs and spokes.
  for (const [wx, wy, r] of [[-34, -26, 15], [-34, 26, 15], [36, -24, 12], [36, 24, 12]]) {
    ctx.fillStyle = '#33261a';
    ctx.beginPath(); ctx.arc(wx, wy, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = PAL.brass; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(wx, wy, r - 3, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 2.5;
    const spin = time * speed * 0.02;
    for (let i = 0; i < 3; i++) {
      const a = spin + (i / 3) * TAU;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * (r - 4), wy - Math.sin(a) * (r - 4));
      ctx.lineTo(wx + Math.cos(a) * (r - 4), wy + Math.sin(a) * (r - 4));
      ctx.stroke();
    }
    ctx.fillStyle = PAL.brassLight;
    ctx.beginPath(); ctx.arc(wx, wy, 4, 0, TAU); ctx.fill();
  }
  // Coral shell body.
  const body = ctx.createLinearGradient(0, -30, 0, 30);
  body.addColorStop(0, shade(PAL.coral, 0.16));
  body.addColorStop(0.55, PAL.coral);
  body.addColorStop(1, PAL.coralDeep);
  ctx.fillStyle = body;
  roundedRect(ctx, -52, -28, 104, 56, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(38,49,61,0.35)'; ctx.lineWidth = 2.5; ctx.stroke();
  // Cream side stripe and rivets.
  ctx.fillStyle = PAL.cream;
  roundedRect(ctx, -50, -6, 100, 9, 4);
  ctx.fill();
  ctx.fillStyle = PAL.brass;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.arc(-42 + i * 17, -20, 2.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-42 + i * 17, 20, 2.4, 0, TAU); ctx.fill();
  }
  // Open cockpit and bench seat.
  ctx.fillStyle = '#5a3a26';
  roundedRect(ctx, -46, -21, 46, 42, 12);
  ctx.fill();
  ctx.fillStyle = '#7a4a30';
  roundedRect(ctx, -44, -18, 16, 36, 7);
  ctx.fill();
  // Steering wheel.
  ctx.strokeStyle = '#33261a'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(-4, 0, 10, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, -10); ctx.lineTo(-4, 10); ctx.stroke();
  // Crate of parcels at the back.
  ctx.fillStyle = '#a97c50';
  roundedRect(ctx, -50, -34, 22, 16, 3);
  ctx.fill();
  ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 2; ctx.stroke();
  // Brass boiler nose with bands and a round front plate.
  const boiler = ctx.createLinearGradient(0, -22, 0, 22);
  boiler.addColorStop(0, PAL.brassLight);
  boiler.addColorStop(0.5, PAL.brass);
  boiler.addColorStop(1, shade(PAL.brass, -0.2));
  ctx.fillStyle = boiler;
  roundedRect(ctx, 6, -21, 48, 42, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,38,0.6)'; ctx.lineWidth = 2.5;
  for (const bx of [18, 32, 46]) {
    ctx.beginPath(); ctx.moveTo(bx, -20); ctx.lineTo(bx, 20); ctx.stroke();
  }
  ctx.fillStyle = shade(PAL.brass, 0.18);
  ctx.beginPath(); ctx.ellipse(54, 0, 9, 19, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.coral;
  ctx.beginPath(); ctx.arc(56, 0, 5, 0, TAU); ctx.fill();
  // Chimney; smoke puffs while moving.
  ctx.fillStyle = '#42536b';
  ctx.fillRect(34, -34, 12, 16);
  ctx.fillStyle = PAL.brass;
  ctx.fillRect(31, -38, 18, 6);
  if (Math.abs(speed) > 30) {
    for (let i = 0; i < 4; i++) {
      const t = (time * 1.6 + i / 4) % 1;
      ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(40 - t * (26 + Math.abs(speed) * 0.08), -44 - t * 34, 6 + t * 13, 0, TAU);
      ctx.fill();
    }
  }
  // Headlamps (and light cones after dark).
  for (const ly of [-24, 24]) {
    if (darkness > 0.1) {
      const cone = ctx.createLinearGradient(58, ly, 190, ly);
      cone.addColorStop(0, `rgba(255,224,150,${0.4 * darkness})`);
      cone.addColorStop(1, 'rgba(255,224,150,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(58, ly);
      ctx.lineTo(190, ly - 34);
      ctx.lineTo(190, ly + 34);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = PAL.brass;
    ctx.beginPath(); ctx.arc(56, ly, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = darkness > 0.1 ? '#ffe9a8' : '#e8f2f5';
    ctx.beginPath(); ctx.arc(59, ly, 5.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
  if (driver) {
    drawCharacter(ctx, x - Math.cos(angle) * 22, y - Math.sin(angle) * 22 + 16, {
      ...driver, moving: false, phase: time * 2, scale: 0.92,
    });
  }
}

export function drawSheep(ctx, s, time) {
  const bob = Math.sin(time * 6 + s.phase) * (Math.hypot(s.vx, s.vy) > 4 ? 2 : 0.6);
  shadow(ctx, s.x + 4, s.y + 3, 22, 7, 0.2);
  ctx.save();
  ctx.translate(s.x, s.y + bob * 0.4);
  ctx.scale(Math.cos(s.angle) >= 0 ? 1 : -1, 1);
  ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 2); ctx.lineTo(-11, 12);
  ctx.moveTo(10, 2); ctx.lineTo(11, 12);
  ctx.stroke();
  // Woolly body of overlapping puffs.
  ctx.fillStyle = '#fffaf0';
  for (const [dx, dy, r] of [[-14, -8, 13], [0, -14, 16], [14, -8, 13], [-6, -4, 14], [8, -3, 13]]) {
    ctx.beginPath(); ctx.arc(dx, dy, r, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#efe3cc';
  ctx.beginPath(); ctx.arc(-4, -16, 9, 0, TAU); ctx.fill();
  // Face and ears.
  ctx.fillStyle = '#6b5a4a';
  ctx.beginPath(); ctx.ellipse(24, -10, 9, 7.5, 0.2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(18, -17, 6, 3.4, -0.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath(); ctx.arc(20, -17, 6.5, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath(); ctx.arc(27, -11, 1.8, 0, TAU); ctx.fill();
  ctx.restore();
}

export function drawDeer(ctx, d, time) {
  const speed = Math.hypot(d.vx, d.vy);
  const bob = Math.sin(time * 9 + d.phase) * (speed > 6 ? 3 : 0.7);
  shadow(ctx, d.x + 5, d.y + 4, 26, 8, 0.2);
  ctx.save();
  ctx.translate(d.x, d.y + bob * 0.4);
  ctx.scale(Math.cos(d.angle) >= 0 ? 1 : -1, 1);
  ctx.strokeStyle = '#8a5f3d'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  const legSwing = speed > 6 ? Math.sin(time * 11 + d.phase) * 8 : 0;
  ctx.beginPath();
  ctx.moveTo(-14, 0); ctx.lineTo(-15 + legSwing, 16);
  ctx.moveTo(-8, 0); ctx.lineTo(-7 - legSwing, 16);
  ctx.moveTo(14, 0); ctx.lineTo(15 - legSwing, 16);
  ctx.moveTo(20, 0); ctx.lineTo(21 + legSwing, 16);
  ctx.stroke();
  // Body with pale spots.
  ctx.fillStyle = '#b07a4a';
  ctx.beginPath(); ctx.ellipse(0, -10, 27, 15, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,223,0.85)';
  for (const [dx, dy] of [[-14, -14], [-2, -8], [8, -16], [-20, -7]]) {
    ctx.beginPath(); ctx.arc(dx, dy, 3, 0, TAU); ctx.fill();
  }
  // Neck, head, antlers, tail.
  ctx.strokeStyle = '#b07a4a'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(20, -14); ctx.lineTo(32, -32); ctx.stroke();
  ctx.fillStyle = '#c08a55';
  ctx.beginPath(); ctx.ellipse(37, -36, 11, 7.5, 0.35, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6b4630';
  ctx.beginPath(); ctx.arc(46, -33, 2.6, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath(); ctx.arc(38, -38, 2, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(32, -42);
    ctx.quadraticCurveTo(28 + dir * 4, -58, 22 + dir * 7, -66);
    ctx.moveTo(29, -52); ctx.lineTo(20 + dir * 5, -56);
    ctx.moveTo(26, -60); ctx.lineTo(30 + dir * 6, -70);
    ctx.stroke();
  }
  ctx.fillStyle = PAL.cream;
  ctx.beginPath(); ctx.ellipse(-28, -14, 6, 4.5, -0.5, 0, TAU); ctx.fill();
  ctx.restore();
}

export function drawBoat(ctx, boat, time) {
  const bob = Math.sin(time * 1.4 + boat.phase) * 3;
  const tilt = Math.sin(time * 1.1 + boat.phase) * 0.05;
  ctx.save();
  ctx.translate(boat.x, boat.y + bob);
  ctx.rotate(tilt);
  ctx.fillStyle = 'rgba(38,80,100,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 14, 44, 10, 0, 0, TAU); ctx.fill();
  // Hull.
  ctx.fillStyle = boat.hull;
  ctx.beginPath();
  ctx.moveTo(-42, -6); ctx.lineTo(42, -6);
  ctx.quadraticCurveTo(30, 16, 0, 17);
  ctx.quadraticCurveTo(-30, 16, -42, -6);
  ctx.fill();
  ctx.fillStyle = PAL.cream;
  ctx.fillRect(-42, -11, 84, 6);
  // Mast and sails.
  ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -66); ctx.stroke();
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.moveTo(3, -64); ctx.lineTo(3, -14); ctx.lineTo(34, -14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(38,49,61,0.25)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = boat.sail;
  ctx.beginPath();
  ctx.moveTo(-3, -58); ctx.lineTo(-3, -14); ctx.lineTo(-28, -14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(0, -66); ctx.lineTo(16, -61); ctx.lineTo(0, -56);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawShard(ctx, shard, time) {
  const bob = Math.sin(time * 2.4 + shard.x * 0.01) * 5;
  const spin = Math.sin(time * 2 + shard.y * 0.01) * 0.35;
  glowOrb(ctx, shard.x, shard.y - 26 + bob, 44, 'rgba(255,214,110,0.95)', 0.7);
  shadow(ctx, shard.x, shard.y + 4, 13, 4.5, 0.22);
  ctx.save();
  ctx.translate(shard.x, shard.y - 26 + bob);
  ctx.rotate(spin);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(0, -24); ctx.lineTo(11, 0); ctx.lineTo(0, 24); ctx.lineTo(-11, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(0, -24); ctx.lineTo(11, 0); ctx.lineTo(0, 4); ctx.lineTo(-4, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PAL.goldDeep; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -24); ctx.lineTo(11, 0); ctx.lineTo(0, 24); ctx.lineTo(-11, 0);
  ctx.closePath(); ctx.stroke();
  ctx.restore();
  // Sparkle cross.
  const tw = 0.5 + Math.sin(time * 4 + shard.x) * 0.5;
  ctx.strokeStyle = `rgba(255,240,190,${tw})`;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shard.x - 20, shard.y - 40 + bob); ctx.lineTo(shard.x - 12, shard.y - 40 + bob);
  ctx.moveTo(shard.x - 16, shard.y - 44 + bob); ctx.lineTo(shard.x - 16, shard.y - 36 + bob);
  ctx.stroke();
}
