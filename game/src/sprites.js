// Every character, building and prop in the vale, painted with canvas
// shapes — no image files. Ground position (x, y) is the feet/base;
// height rises upward from there in a gentle oblique view.

import { PAL, roundedRect, text } from './config.js';

function shadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.fillStyle = `rgba(30,50,40,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCharacter(ctx, x, y, opts) {
  const { cloak, hat, skin, facing = 1, walkPhase = 0, moving = false,
    parcel = false, scale = 1, name = null, scarf = PAL.coral } = opts;
  const s = scale;
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 3.2 * s : Math.sin(walkPhase * 0.4) * 0.8 * s;
  shadow(ctx, x, y + 2 * s, 17 * s, 6 * s);
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(facing * s, s);
  const swing = moving ? Math.sin(walkPhase) * 8 : 0;
  // legs and boots
  ctx.strokeStyle = '#4a3b2c';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -16); ctx.lineTo(-4 + swing, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -16); ctx.lineTo(5 - swing, -1); ctx.stroke();
  // backpack, with the Sunparcel glowing on top when carried
  ctx.fillStyle = '#a06838';
  roundedRect(ctx, -17, -46, 13, 24, 5); ctx.fill();
  ctx.fillStyle = '#c08547';
  roundedRect(ctx, -17, -46, 13, 8, 4); ctx.fill();
  if (parcel) {
    const glow = ctx.createRadialGradient(-11, -54, 2, -11, -54, 22);
    glow.addColorStop(0, 'rgba(255,197,61,0.85)');
    glow.addColorStop(1, 'rgba(255,197,61,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(-11, -54, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7d774';
    roundedRect(ctx, -19, -62, 16, 14, 3); ctx.fill();
    ctx.strokeStyle = '#b97a1e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-11, -62); ctx.lineTo(-11, -48); ctx.stroke();
  }
  // cloak body
  const cloakGrad = ctx.createLinearGradient(0, -52, 0, -12);
  cloakGrad.addColorStop(0, cloak);
  cloakGrad.addColorStop(1, shade(cloak, -28));
  ctx.fillStyle = cloakGrad;
  ctx.beginPath();
  ctx.moveTo(-11, -14);
  ctx.quadraticCurveTo(-14, -40, -7, -50);
  ctx.lineTo(9, -50);
  ctx.quadraticCurveTo(14, -38, 12, -14);
  ctx.quadraticCurveTo(0, -9, -11, -14);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,247,230,0.9)';
  ctx.fillRect(-8, -27, 17, 4);                       // belt
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(-1, -27, 5, 4);                        // buckle
  // swinging arm
  ctx.strokeStyle = shade(cloak, -14);
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(7, -46);
  ctx.quadraticCurveTo(13, -34, 11 - swing * 0.7, -24);
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(11 - swing * 0.7, -23, 3.6, 0, Math.PI * 2); ctx.fill();
  // scarf tails flutter behind
  ctx.fillStyle = scarf;
  ctx.beginPath();
  ctx.moveTo(-4, -52);
  ctx.quadraticCurveTo(-20, -50 + Math.sin(walkPhase * 1.7) * 3, -24, -40);
  ctx.quadraticCurveTo(-13, -42, -5, -44);
  ctx.closePath(); ctx.fill();
  // head and wide-brim hat
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(1, -58, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath(); ctx.arc(-4, -60, 7.5, Math.PI * 0.55, Math.PI * 1.45); ctx.fill(); // hair
  ctx.fillStyle = PAL.ink;
  ctx.beginPath(); ctx.arc(6.5, -58, 1.7, 0, Math.PI * 2); ctx.fill();   // eye
  ctx.strokeStyle = 'rgba(90,50,30,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(6, -53.5, 3.4, 0.15, Math.PI * 0.75); ctx.stroke(); // smile
  ctx.fillStyle = 'rgba(255,120,90,0.55)';
  ctx.beginPath(); ctx.arc(8.5, -54.5, 3, 0, Math.PI * 2); ctx.fill();   // cheek
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(0, -66, 17, 5.2, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9.5, -66);
  ctx.quadraticCurveTo(-8, -80, 0, -80);
  ctx.quadraticCurveTo(9, -80, 9.5, -66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = scarf;
  ctx.fillRect(-9.5, -69.5, 19, 4);
  ctx.restore();
  if (name) {
    ctx.save();
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(name).width + 14;
    roundedRect(ctx, x - w / 2, y - 108 * s, w, 20, 10);
    ctx.fillStyle = 'rgba(28,42,52,0.72)';
    ctx.fill();
    text(ctx, name, x, y - 97.5 * s, 13, PAL.cream, 'center');
    ctx.restore();
  }
}

export function drawHouse(ctx, h, time, darkness) {
  const { x, y, w } = h;
  const wallH = h.h * 0.66, roofH = h.h * 0.62;
  shadow(ctx, x + 8, y + 6, w * 0.58, 16, 0.2);
  ctx.fillStyle = shade(h.wall, -22);                 // side wall
  ctx.fillRect(x + w / 2, y - wallH, 16, wallH);
  ctx.fillStyle = h.wall;                             // front wall
  ctx.fillRect(x - w / 2, y - wallH, w, wallH);
  ctx.strokeStyle = 'rgba(138,90,54,0.55)';           // timber beams
  ctx.lineWidth = 4;
  ctx.strokeRect(x - w / 2 + 2, y - wallH + 2, w - 4, wallH - 2);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - wallH * 0.52); ctx.lineTo(x + w / 2, y - wallH * 0.52);
  ctx.stroke();
  // roof prism with a lit ridge
  const roofGrad = ctx.createLinearGradient(0, y - wallH - roofH, 0, y - wallH);
  roofGrad.addColorStop(0, shade(h.roof, 26));
  roofGrad.addColorStop(1, shade(h.roof, -16));
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 14, y - wallH + 4);
  ctx.lineTo(x - w * 0.22, y - wallH - roofH);
  ctx.lineTo(x + w * 0.34, y - wallH - roofH);
  ctx.lineTo(x + w / 2 + 16, y - wallH + 4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,30,20,0.28)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 14 + (w * 0.28 + 14) * t, y - wallH + 4 - roofH * t);
    ctx.lineTo(x + w / 2 + 16 - (w * 0.16 + 16) * t, y - wallH + 4 - roofH * t);
    ctx.stroke();
  }
  // chimney with drifting smoke
  ctx.fillStyle = '#9a6a52';
  ctx.fillRect(x + w * 0.24, y - wallH - roofH - 16, 15, 30);
  for (let i = 0; i < 3; i++) {
    const ph = (time * 0.14 + i / 3) % 1;
    ctx.fillStyle = `rgba(255,252,245,${0.5 * (1 - ph)})`;
    ctx.beginPath();
    ctx.arc(x + w * 0.24 + 8 + ph * 26, y - wallH - roofH - 22 - ph * 42,
      6 + ph * 13, 0, Math.PI * 2);
    ctx.fill();
  }
  // door and glowing windows
  ctx.fillStyle = '#6e4525';
  roundedRect(ctx, x - 13, y - 46, 26, 46, 10); ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath(); ctx.arc(x + 7, y - 24, 2.6, 0, Math.PI * 2); ctx.fill();
  const winGlow = 0.35 + darkness * 0.65;
  for (const wx of [x - w * 0.34, x + w * 0.3]) {
    ctx.fillStyle = `rgba(255,197,61,${winGlow})`;
    roundedRect(ctx, wx - 11, y - wallH + 18, 22, 24, 4); ctx.fill();
    ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 3;
    ctx.strokeRect(wx - 11, y - wallH + 18, 22, 24);
    ctx.beginPath();
    ctx.moveTo(wx, y - wallH + 18); ctx.lineTo(wx, y - wallH + 42);
    ctx.stroke();
  }
  if (h.sign) {
    ctx.fillStyle = '#5a3a22';
    roundedRect(ctx, x - 34, y - wallH - 4, 68, 19, 5); ctx.fill();
    text(ctx, h.sign.toUpperCase(), x, y - wallH + 6, 11.5, PAL.cream, 'center', 800);
  }
}

export function drawClocktower(ctx, x, y, clock, darkness) {
  shadow(ctx, x + 12, y + 8, 74, 18, 0.22);
  const towerGrad = ctx.createLinearGradient(x - 46, 0, x + 46, 0);
  towerGrad.addColorStop(0, '#e8d9b8');
  towerGrad.addColorStop(1, '#c9b184');
  ctx.fillStyle = towerGrad;
  ctx.fillRect(x - 46, y - 252, 92, 252);
  ctx.strokeStyle = 'rgba(120,90,50,0.4)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(x - 46, y - i * 42); ctx.lineTo(x + 46, y - i * 42); ctx.stroke();
  }
  ctx.fillStyle = '#6e4525';
  roundedRect(ctx, x - 17, y - 58, 34, 58, 14); ctx.fill();
  // clock face with real hands
  ctx.fillStyle = PAL.cream;
  ctx.beginPath(); ctx.arc(x, y - 208, 35, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.tealDark; ctx.lineWidth = 6; ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.arc(x + Math.sin(a) * 28, y - 208 - Math.cos(a) * 28, i % 3 ? 1.8 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const hourA = (clock % 0.5) * Math.PI * 4, minA = (clock * 24 % 1) * Math.PI * 2;
  ctx.strokeStyle = PAL.ink; ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, y - 208);
  ctx.lineTo(x + Math.sin(hourA) * 19, y - 208 - Math.cos(hourA) * 19); ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(x, y - 208);
  ctx.lineTo(x + Math.sin(minA) * 27, y - 208 - Math.cos(minA) * 27); ctx.stroke();
  // bell arch, spire and pennant
  ctx.fillStyle = '#8a5a36';
  roundedRect(ctx, x - 26, y - 300, 52, 52, 20); ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath(); ctx.arc(x, y - 268, 13, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 13, y - 268, 26, 12);
  const spire = ctx.createLinearGradient(0, y - 392, 0, y - 298);
  spire.addColorStop(0, '#1f8a8c'); spire.addColorStop(1, '#0b5a63');
  ctx.fillStyle = spire;
  ctx.beginPath();
  ctx.moveTo(x - 40, y - 298); ctx.lineTo(x, y - 394); ctx.lineTo(x + 40, y - 298);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y - 394); ctx.lineTo(x, y - 424); ctx.stroke();
  ctx.fillStyle = PAL.coral;
  ctx.beginPath();
  ctx.moveTo(x, y - 424); ctx.lineTo(x + 34, y - 416); ctx.lineTo(x, y - 407);
  ctx.closePath(); ctx.fill();
  if (darkness > 0.25) glowOrb(ctx, x, y - 208, 60, darkness * 0.5);
}

export function drawWindmill(ctx, x, y, time) {
  shadow(ctx, x + 14, y + 8, 86, 20, 0.22);
  const body = ctx.createLinearGradient(x - 62, 0, x + 62, 0);
  body.addColorStop(0, '#f3e3c0'); body.addColorStop(1, '#d3ba8c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x - 62, y); ctx.lineTo(x - 38, y - 218);
  ctx.lineTo(x + 38, y - 218); ctx.lineTo(x + 62, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,50,0.35)'; ctx.lineWidth = 3;
  for (let i = 1; i < 5; i++) {
    const t = i / 5, half = 62 - 24 * t;
    ctx.beginPath();
    ctx.moveTo(x - half, y - 218 * t); ctx.lineTo(x + half, y - 218 * t);
    ctx.stroke();
  }
  ctx.fillStyle = '#6e4525';
  roundedRect(ctx, x - 16, y - 56, 32, 56, 13); ctx.fill();
  ctx.fillStyle = 'rgba(255,197,61,0.9)';
  roundedRect(ctx, x - 11, y - 150, 22, 26, 5); ctx.fill();
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 3;
  ctx.strokeRect(x - 11, y - 150, 22, 26);
  ctx.fillStyle = '#d9534a';                          // cap
  ctx.beginPath();
  ctx.moveTo(x - 50, y - 214); ctx.lineTo(x, y - 282); ctx.lineTo(x + 50, y - 214);
  ctx.closePath(); ctx.fill();
  // four turning sails
  ctx.save();
  ctx.translate(x, y - 236);
  ctx.rotate(time * 0.45);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i / 4) * Math.PI * 2);
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -138); ctx.stroke();
    const sail = ctx.createLinearGradient(0, -138, 44, -30);
    sail.addColorStop(0, '#fff7e6'); sail.addColorStop(1, '#f0dcb4');
    ctx.fillStyle = sail;
    ctx.beginPath();
    ctx.moveTo(4, -134); ctx.lineTo(46, -118); ctx.lineTo(40, -34); ctx.lineTo(4, -44);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(138,90,54,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = PAL.gold;
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b97a1e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

export function drawBeacon(ctx, x, y, time, lit, darkness) {
  shadow(ctx, x + 12, y + 8, 80, 19, 0.24);
  const stone = ctx.createLinearGradient(x - 52, 0, x + 52, 0);
  stone.addColorStop(0, '#a7b2bd'); stone.addColorStop(1, '#77828e');
  ctx.fillStyle = stone;
  ctx.beginPath();
  ctx.moveTo(x - 54, y); ctx.lineTo(x - 36, y - 196);
  ctx.lineTo(x + 36, y - 196); ctx.lineTo(x + 54, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,72,84,0.45)'; ctx.lineWidth = 3;
  for (let i = 1; i < 5; i++) {
    const t = i / 5, half = 54 - 18 * t;
    ctx.beginPath(); ctx.moveTo(x - half, y - 196 * t); ctx.lineTo(x + half, y - 196 * t); ctx.stroke();
  }
  ctx.fillStyle = PAL.teal;
  ctx.beginPath();
  ctx.moveTo(x - 20, y - 120); ctx.lineTo(x + 20, y - 120);
  ctx.lineTo(x + 14, y - 62); ctx.lineTo(x - 14, y - 62);
  ctx.closePath(); ctx.fill();
  text(ctx, '☀', x, y - 92, 30, PAL.gold, 'center', 800);
  ctx.fillStyle = '#4c3a26';                          // brazier bowl
  ctx.beginPath();
  ctx.moveTo(x - 44, y - 196); ctx.lineTo(x + 44, y - 196);
  ctx.lineTo(x + 26, y - 166); ctx.lineTo(x - 26, y - 166);
  ctx.closePath(); ctx.fill();
  if (lit) {
    const flick = Math.sin(time * 9) * 5 + Math.sin(time * 23) * 3;
    glowOrb(ctx, x, y - 232, 150, 0.75);
    const flame = ctx.createLinearGradient(0, y - 300, 0, y - 196);
    flame.addColorStop(0, '#fff3b0'); flame.addColorStop(0.5, '#ffc53d');
    flame.addColorStop(1, '#ff6b4a');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 198);
    ctx.quadraticCurveTo(x - 34, y - 258, x + flick, y - 302);
    ctx.quadraticCurveTo(x + 34, y - 258, x + 30, y - 198);
    ctx.quadraticCurveTo(x, y - 182, x - 30, y - 198);
    ctx.fill();
  } else {
    ctx.fillStyle = '#3a2c1e';
    ctx.beginPath(); ctx.ellipse(x, y - 198, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
    if (darkness > 0.2) glowOrb(ctx, x, y - 210, 44, darkness * 0.35);
  }
}

export function glowOrb(ctx, x, y, r, alpha) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, `rgba(255,214,110,${alpha})`);
  g.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

export function drawTree(ctx, t, time) {
  const { x, y, kind, s } = t;
  const sway = Math.sin(time * 0.9 + t.seed * 3) * 2.2 * s;
  shadow(ctx, x + 7 * s, y + 4, 34 * s, 10 * s, 0.18);
  if (kind === 'mushroom') {
    ctx.fillStyle = '#f3e2c2';
    ctx.beginPath();
    ctx.moveTo(x - 13 * s, y);
    ctx.quadraticCurveTo(x - 9 * s, y - 58 * s, x - 15 * s, y - 74 * s);
    ctx.lineTo(x + 15 * s, y - 74 * s);
    ctx.quadraticCurveTo(x + 9 * s, y - 58 * s, x + 13 * s, y);
    ctx.closePath(); ctx.fill();
    const cap = ctx.createLinearGradient(0, y - 128 * s, 0, y - 66 * s);
    cap.addColorStop(0, '#f0764a'); cap.addColorStop(1, '#c94a28');
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.ellipse(x + sway, y - 78 * s, 58 * s, 40 * s, 0, Math.PI, 0);
    ctx.quadraticCurveTo(x + sway, y - 58 * s, x - 58 * s + sway, y - 78 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,247,230,0.92)';
    for (const [ox, oy, r] of [[-30, -96, 9], [6, -112, 12], [34, -90, 8], [-8, -86, 6]]) {
      ctx.beginPath();
      ctx.ellipse(x + sway + ox * s, y + oy * s, r * s, r * 0.62 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.moveTo(x - 7 * s, y);
  ctx.quadraticCurveTo(x - 4 * s, y - 44 * s, x - 3 * s, y - 66 * s);
  ctx.lineTo(x + 5 * s, y - 66 * s);
  ctx.quadraticCurveTo(x + 6 * s, y - 40 * s, x + 8 * s, y);
  ctx.closePath(); ctx.fill();
  if (kind === 'pine') {
    const tiers = [[52, -52], [42, -88], [30, -122]];
    tiers.forEach(([half, top], i) => {
      ctx.fillStyle = ['#2e7d5b', '#35936a', '#3fa878'][i];
      ctx.beginPath();
      ctx.moveTo(x - half * s + sway * (i + 1) * 0.4, y + top * s + 44 * s);
      ctx.lineTo(x + sway * (i + 1) * 0.5, y + top * s - 30 * s);
      ctx.lineTo(x + half * s + sway * (i + 1) * 0.4, y + top * s + 44 * s);
      ctx.closePath(); ctx.fill();
    });
    return;
  }
  const cols = kind === 'autumn'
    ? ['#d95f43', '#e8873a', '#f2a541']
    : kind === 'willow' ? ['#5da864', '#74bd74', '#93d173']
    : ['#2c7a47', '#3e9e5f', '#5cb874'];
  const blobs = [[-30, -84, 34], [30, -88, 36], [0, -118, 42], [-14, -66, 30], [18, -64, 28]];
  blobs.forEach(([ox, oy, r], i) => {
    ctx.fillStyle = cols[i % 3];
    ctx.beginPath();
    ctx.arc(x + sway + ox * s, y + oy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  });
  if (kind === 'willow') {
    ctx.strokeStyle = 'rgba(116,189,116,0.75)';
    ctx.lineWidth = 3.4 * s;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + sway + i * 15 * s, y - 96 * s);
      ctx.quadraticCurveTo(x + i * 19 * s, y - 58 * s, x + i * 17 * s, y - 22 * s);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(255,255,220,0.28)';
  ctx.beginPath(); ctx.arc(x + sway - 14 * s, y - 128 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
  if (kind === 'round' && t.seed % 3 < 1) {           // fruit dots
    ctx.fillStyle = '#ff6b4a';
    for (const [ox, oy] of [[-26, -96], [16, -112], [34, -78], [-6, -72]]) {
      ctx.beginPath(); ctx.arc(x + sway + ox * s, y + oy * s, 4.4 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawRock(ctx, r) {
  shadow(ctx, r.x + 5, r.y + 4, 30 * r.s, 9 * r.s, 0.18);
  const g = ctx.createLinearGradient(0, r.y - 44 * r.s, 0, r.y);
  g.addColorStop(0, '#a7b2bd'); g.addColorStop(1, '#77828e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(r.x - 30 * r.s, r.y);
  ctx.lineTo(r.x - 20 * r.s, r.y - 34 * r.s);
  ctx.lineTo(r.x + 4 * r.s, r.y - 46 * r.s);
  ctx.lineTo(r.x + 28 * r.s, r.y - 24 * r.s);
  ctx.lineTo(r.x + 32 * r.s, r.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(r.x - 20 * r.s, r.y - 34 * r.s);
  ctx.lineTo(r.x + 4 * r.s, r.y - 46 * r.s);
  ctx.lineTo(r.x + 10 * r.s, r.y - 28 * r.s);
  ctx.lineTo(r.x - 8 * r.s, r.y - 22 * r.s);
  ctx.closePath(); ctx.fill();
}

export function drawStone(ctx, x, y, h, seed) {
  shadow(ctx, x + 8, y + 5, 34, 10, 0.2);
  const g = ctx.createLinearGradient(x - 24, 0, x + 24, 0);
  g.addColorStop(0, '#9fb0bc'); g.addColorStop(1, '#6d7b88');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 24, y);
  ctx.lineTo(x - 19 + (seed % 5), y - h);
  ctx.quadraticCurveTo(x, y - h - 14, x + 19, y - h + 4);
  ctx.lineTo(x + 24, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(127,227,224,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y - h * 0.58, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - h * 0.58 - 16); ctx.lineTo(x, y - h * 0.58 + 16);
  ctx.stroke();
}

export function drawStall(ctx, x, y, stripe, time) {
  shadow(ctx, x + 6, y + 6, 66, 15, 0.2);
  ctx.fillStyle = '#8a5a36';
  ctx.fillRect(x - 52, y - 44, 104, 44);
  ctx.fillStyle = '#a06838';
  ctx.fillRect(x - 52, y - 44, 104, 10);
  const goods = ['#ff6b4a', '#ffc53d', '#7ac74f', '#e4572e', '#f2c94c'];
  goods.forEach((c, i) => {
    ctx.fillStyle = c;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(x - 38 + i * 19 + (k % 2) * 6, y - 50 - Math.floor(k / 2) * 9, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 5;
  for (const px of [-52, 52]) {
    ctx.beginPath(); ctx.moveTo(x + px, y); ctx.lineTo(x + px, y - 96); ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {                       // striped awning
    ctx.fillStyle = i % 2 ? PAL.cream : stripe;
    ctx.beginPath();
    const ax = x - 66 + i * 22;
    ctx.moveTo(ax, y - 92);
    ctx.lineTo(ax + 11, y - 122);
    ctx.lineTo(ax + 33, y - 122);
    ctx.lineTo(ax + 22, y - 92);
    ctx.quadraticCurveTo(ax + 11, y - 84, ax, y - 92);
    ctx.fill();
  }
}

export function drawLamp(ctx, x, y, darkness, time) {
  ctx.strokeStyle = '#3c4a56';
  ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 62); ctx.quadraticCurveTo(x + 12, y - 68, x + 14, y - 56); ctx.stroke();
  const lit = 0.35 + darkness * 0.65;
  if (darkness > 0.12) glowOrb(ctx, x + 14, y - 48, 52, darkness * 0.55);
  ctx.fillStyle = `rgba(255,214,110,${lit})`;
  ctx.beginPath(); ctx.arc(x + 14, y - 48, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3c4a56'; ctx.lineWidth = 2.5; ctx.stroke();
}

export function drawSignpost(ctx, x, y, lines) {
  shadow(ctx, x + 4, y + 4, 22, 7, 0.2);
  ctx.fillStyle = '#6e4525';
  ctx.fillRect(x - 4, y - 86, 8, 86);
  lines.forEach((line, i) => {
    const dir = i % 2 ? -1 : 1;
    ctx.fillStyle = '#a06838';
    ctx.beginPath();
    const sy = y - 84 + i * 24;
    ctx.moveTo(x - 6 * dir, sy);
    ctx.lineTo(x + 62 * dir, sy);
    ctx.lineTo(x + 76 * dir, sy + 9);
    ctx.lineTo(x + 62 * dir, sy + 18);
    ctx.lineTo(x - 6 * dir, sy + 18);
    ctx.closePath(); ctx.fill();
    text(ctx, line, x + 30 * dir, sy + 9.5, 11, PAL.cream, 'center', 800);
  });
}

export function drawCart(ctx, cart, time, darkness) {
  const { x, y, angle, speed } = cart;
  shadow(ctx, x + 6, y + 12, 52, 17, 0.26);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // wheels
  ctx.fillStyle = '#2c343c';
  for (const [wx, wy] of [[-30, -26], [30, -26], [-30, 26], [30, 26]]) {
    ctx.beginPath(); ctx.ellipse(wx, wy, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9a24a';
    ctx.beginPath(); ctx.arc(wx, wy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c343c';
  }
  // body: coral shell, brass boiler, cream seat
  const body = ctx.createLinearGradient(0, -30, 0, 30);
  body.addColorStop(0, '#ff8563'); body.addColorStop(0.5, '#f0563a'); body.addColorStop(1, '#c93f28');
  ctx.fillStyle = body;
  roundedRect(ctx, -48, -29, 96, 58, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,18,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#c9a24a';                          // brass boiler nose
  roundedRect(ctx, 22, -20, 28, 40, 14); ctx.fill();
  ctx.fillStyle = '#e8c877';
  ctx.beginPath(); ctx.ellipse(44, 0, 8, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6a2a';                          // chimney stack
  ctx.fillRect(30, -6, 10, 12);
  if (Math.abs(speed) > 30) {
    for (let i = 0; i < 3; i++) {
      const ph = (time * 1.6 + i / 3) % 1;
      ctx.fillStyle = `rgba(255,252,245,${0.55 * (1 - ph)})`;
      ctx.beginPath();
      ctx.arc(35 - ph * 34, -ph * 26, 5 + ph * 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#f6e7c8';                          // seat bench
  roundedRect(ctx, -30, -21, 34, 42, 10); ctx.fill();
  ctx.fillStyle = '#a06838';                          // parcel crate at the back
  roundedRect(ctx, -47, -17, 15, 34, 4); ctx.fill();
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 2.5; ctx.stroke();
  // headlamps
  for (const ly of [-19, 19]) {
    if (darkness > 0.15) glowOrb(ctx, 56, ly, 34, darkness * 0.6);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(50, ly, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.restore();
  if (cart.driver) {
    // Mira at the wheel, drawn upright over the seat
    drawCharacter(ctx, x - Math.cos(angle) * 12, y - Math.sin(angle) * 12 + 16, {
      cloak: PAL.teal, hat: PAL.gold, skin: '#f2c49b',
      facing: Math.cos(angle) >= 0 ? 1 : -1, walkPhase: time * 2,
      moving: false, scale: 0.92,
    });
  }
}

export function drawSheep(ctx, a, time) {
  const flip = a.vx < -2 ? -1 : 1;
  shadow(ctx, a.x + 4, a.y + 3, 24, 7, 0.16);
  ctx.save(); ctx.translate(a.x, a.y); ctx.scale(flip, 1);
  ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const step = Math.hypot(a.vx, a.vy) > 4 ? Math.sin(time * 9 + a.phase) * 5 : 0;
  for (const [lx, ph] of [[-13, 0], [12, 1]]) {
    ctx.beginPath(); ctx.moveTo(lx, -12); ctx.lineTo(lx + (ph ? step : -step), 0); ctx.stroke();
  }
  ctx.fillStyle = '#fdf6ea';
  for (const [ox, oy, r] of [[-14, -24, 15], [0, -30, 18], [14, -24, 15], [0, -18, 16]]) {
    ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#4a3b2c';
  ctx.beginPath(); ctx.ellipse(27, -26, 9, 7.5, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.cream;
  ctx.beginPath(); ctx.arc(30, -28, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawDeer(ctx, a, time) {
  const flip = a.vx < -2 ? -1 : 1;
  shadow(ctx, a.x + 4, a.y + 3, 26, 7, 0.16);
  ctx.save(); ctx.translate(a.x, a.y); ctx.scale(flip, 1);
  ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  const step = Math.hypot(a.vx, a.vy) > 4 ? Math.sin(time * 10 + a.phase) * 6 : 0;
  for (const [lx, ph] of [[-15, 0], [-9, 1], [13, 1], [18, 0]]) {
    ctx.beginPath(); ctx.moveTo(lx, -20); ctx.lineTo(lx + (ph ? step : -step), 0); ctx.stroke();
  }
  ctx.fillStyle = '#b07a48';
  ctx.beginPath(); ctx.ellipse(0, -30, 27, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,247,230,0.85)';
  for (const [ox, oy] of [[-12, -34], [2, -28], [12, -36]]) {
    ctx.beginPath(); ctx.arc(ox, oy, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#b07a48'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(20, -36); ctx.lineTo(32, -56); ctx.stroke();
  ctx.fillStyle = '#b07a48';
  ctx.beginPath(); ctx.ellipse(37, -58, 10, 7, 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(32, -63);
    ctx.quadraticCurveTo(28 + s * 4, -78, 22 + s * 9, -84);
    ctx.moveTo(29, -74); ctx.lineTo(22 + s * 3, -80);
    ctx.stroke();
  }
  ctx.fillStyle = PAL.ink;
  ctx.beginPath(); ctx.arc(40, -59, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBoat(ctx, x, y, angle, time, sailColor) {
  ctx.save(); ctx.translate(x, y + Math.sin(time * 1.3 + x) * 2.5); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(20,80,110,0.3)';
  ctx.beginPath(); ctx.ellipse(4, 12, 52, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a36';
  ctx.beginPath();
  ctx.moveTo(-52, 0); ctx.quadraticCurveTo(0, 26, 52, 0);
  ctx.lineTo(40, -10); ctx.lineTo(-40, -10);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -84); ctx.stroke();
  ctx.fillStyle = sailColor;
  ctx.beginPath();
  ctx.moveTo(3, -82);
  ctx.quadraticCurveTo(38, -48, 34, -14);
  ctx.lineTo(3, -14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,247,230,0.9)';
  ctx.beginPath();
  ctx.moveTo(-3, -76);
  ctx.quadraticCurveTo(-28, -46, -25, -14);
  ctx.lineTo(-3, -14);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawShard(ctx, x, y, time, seed) {
  const bob = Math.sin(time * 2.4 + seed * 2) * 5;
  glowOrb(ctx, x, y - 26 + bob, 40, 0.65);
  ctx.save();
  ctx.translate(x, y - 26 + bob);
  ctx.rotate(Math.sin(time * 1.8 + seed) * 0.25);
  const g = ctx.createLinearGradient(0, -20, 0, 20);
  g.addColorStop(0, '#d8fbff'); g.addColorStop(0.5, '#7fe3e0'); g.addColorStop(1, '#2fa8c9');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -21); ctx.lineTo(11, -4); ctx.lineTo(6, 19);
  ctx.lineTo(-6, 19); ctx.lineTo(-11, -4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-3, -9, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  shadow(ctx, x, y + 3, 15, 5, 0.18);
}

// Lighten (positive) or darken (negative) a #rrggbb colour.
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
