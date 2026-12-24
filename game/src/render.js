// Terrain is painted once onto a half-scale offscreen canvas; each frame
// draws it, the living water, y-sorted entities, the golden route over
// everything, the quest marker, then screen-space light.
import { PAL, TAU, WORLD, clamp, makeRng, roundedRect, text } from './config.js';
import {
  LANDMARKS, LAKE, RIVER, ROADS, HOUSES, STALLS, SIGNPOSTS, BRIDGE, DOCK,
  CLOCKTOWER, PLAZA, WINDMILL, BEACON, FALLS, STONES,
} from './world.js';
import * as S from './sprites.js';

const WHEAT_FIELDS = [
  { x: 180, y: 760, w: 420, h: 300 }, { x: 1500, y: 220, w: 460, h: 260 },
  { x: 240, y: 1960, w: 430, h: 320 }, { x: 2620, y: 1980, w: 520, h: 340 },
];

export function paintTerrain(scatter) {
  const scale = 0.5;
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.w * scale;
  canvas.height = WORLD.h * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const rng = makeRng(987654);

  // Grass base with a soft vertical gradient.
  const grass = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  grass.addColorStop(0, PAL.grassLight);
  grass.addColorStop(0.45, PAL.grass);
  grass.addColorStop(1, PAL.grassDark);
  ctx.fillStyle = grass;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);

  // Meadow patches for texture.
  for (let i = 0; i < 340; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    const r = 40 + rng() * 150;
    ctx.fillStyle = rng() < 0.5 ? 'rgba(183,217,119,0.35)' : 'rgba(78,143,74,0.30)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.45 + rng() * 0.4), rng() * 3, 0, TAU);
    ctx.fill();
  }
  // Region tints: autumn wood, mushroom grove, beacon summit.
  const tint = (x, y, r, col) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  };
  tint(1280, 420, 430, 'rgba(224,138,60,0.34)');
  tint(1480, 970, 400, 'rgba(122,106,168,0.26)');
  tint(3120, 380, 460, 'rgba(141,153,166,0.40)');
  tint(620, 600, 380, 'rgba(232,193,90,0.28)');

  // Wheat fields with furrows.
  for (const f of WHEAT_FIELDS) {
    ctx.fillStyle = PAL.wheat;
    roundedRect(ctx, f.x, f.y, f.w, f.h, 26);
    ctx.fill();
    ctx.save();
    roundedRect(ctx, f.x, f.y, f.w, f.h, 26);
    ctx.clip();
    ctx.strokeStyle = 'rgba(201,154,53,0.65)';
    ctx.lineWidth = 5;
    for (let x = f.x + 14; x < f.x + f.w; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, f.y - 10);
      ctx.quadraticCurveTo(x + 18, f.y + f.h / 2, x, f.y + f.h + 10);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,190,0.5)';
    for (let i = 0; i < 130; i++) {
      ctx.beginPath();
      ctx.arc(f.x + rng() * f.w, f.y + rng() * f.h, 2.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(160,115,40,0.55)';
    ctx.lineWidth = 4;
    roundedRect(ctx, f.x, f.y, f.w, f.h, 26);
    ctx.stroke();
  }

  // Flower patches from the scatter.
  const flowerCols = ['#ef6f5c', '#f4b942', '#fff6df', '#c39bd8'];
  for (const fl of scatter.flowers) {
    ctx.fillStyle = flowerCols[fl.hue];
    for (let i = 0; i < 7; i++) {
      const a = rng() * TAU, r = rng() * 20 * fl.s;
      ctx.beginPath();
      ctx.arc(fl.x + Math.cos(a) * r, fl.y + Math.sin(a) * r * 0.6, 3.2 * fl.s, 0, TAU);
      ctx.fill();
    }
  }

  // Lake: sandy shore, deep-to-light water, reed fringe.
  ctx.fillStyle = '#e8d5a8';
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 34, LAKE.ry + 30, 0, 0, TAU);
  ctx.fill();
  const water = ctx.createRadialGradient(LAKE.x - 120, LAKE.y - 90, 60, LAKE.x, LAKE.y, LAKE.rx);
  water.addColorStop(0, PAL.waterLight);
  water.addColorStop(0.55, PAL.water);
  water.addColorStop(1, PAL.waterDeep);
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx - 16, LAKE.ry - 14, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#5f9e57';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const a = rng() * TAU;
    const x = LAKE.x + Math.cos(a) * (LAKE.rx + 8);
    const y = LAKE.y + Math.sin(a) * (LAKE.ry + 8);
    if (y > LAKE.y + LAKE.ry - 40 && Math.abs(x - DOCK.x) < 90) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (rng() - 0.5) * 8, y - 18, x + (rng() - 0.5) * 14, y - 30 - rng() * 16);
    ctx.stroke();
  }

  // River ribbon from the falls to the lake.
  const ribbon = (width, col) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  ribbon(104, '#e8d5a8');
  ribbon(88, PAL.water);
  ribbon(52, PAL.waterLight);

  // Roads: edge, surface, dashed centre line.
  const roadPass = (width, col, dash = null) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(dash || []);
    for (const road of ROADS) {
      ctx.beginPath();
      road.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    ctx.setLineDash([]);
  };
  roadPass(74, PAL.roadEdge);
  roadPass(62, PAL.road);
  roadPass(5, PAL.roadLine, [26, 30]);

  // Wooden bridge over the river.
  ctx.save();
  ctx.translate(BRIDGE.x, BRIDGE.y);
  ctx.rotate(BRIDGE.rot);
  ctx.fillStyle = '#a97c50';
  roundedRect(ctx, -95, -42, 190, 84, 10);
  ctx.fill();
  ctx.strokeStyle = '#6b4630';
  ctx.lineWidth = 3;
  for (let x = -85; x <= 85; x += 17) {
    ctx.beginPath(); ctx.moveTo(x, -42); ctx.lineTo(x, 42); ctx.stroke();
  }
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(-95, -48, 190, 10);
  ctx.fillRect(-95, 38, 190, 10);
  for (let x = -88; x <= 88; x += 29) {
    ctx.fillRect(x, -56, 7, 18);
    ctx.fillRect(x, 38, 7, 18);
  }
  ctx.restore();

  // Dock planks reaching into the lake.
  ctx.save();
  ctx.translate(DOCK.x, DOCK.y);
  ctx.fillStyle = '#a97c50';
  roundedRect(ctx, -34, -120, 68, 150, 8);
  ctx.fill();
  ctx.strokeStyle = '#6b4630';
  ctx.lineWidth = 3;
  for (let y = -108; y <= 24; y += 18) {
    ctx.beginPath(); ctx.moveTo(-34, y); ctx.lineTo(34, y); ctx.stroke();
  }
  ctx.fillStyle = '#8a6238';
  for (const [px, py] of [[-40, -110], [34, -110], [-40, 10], [34, 10]]) {
    ctx.beginPath(); ctx.arc(px, py, 7, 0, TAU); ctx.fill();
  }
  ctx.restore();

  // Village plaza: cobble rings and the fountain basin.
  ctx.fillStyle = '#e9dcc0';
  ctx.beginPath(); ctx.arc(PLAZA.x, PLAZA.y, 168, 0, TAU); ctx.fill();
  for (const [r, col] of [[150, '#dcc9a4'], [118, '#e9dcc0'], [86, '#dcc9a4']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(PLAZA.x, PLAZA.y, r, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(160,130,90,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    ctx.beginPath();
    ctx.moveTo(PLAZA.x + Math.cos(a) * 58, PLAZA.y + Math.sin(a) * 58);
    ctx.lineTo(PLAZA.x + Math.cos(a) * 164, PLAZA.y + Math.sin(a) * 164);
    ctx.stroke();
  }
  ctx.fillStyle = PAL.stone;
  ctx.beginPath(); ctx.arc(PLAZA.x, PLAZA.y, 56, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.water;
  ctx.beginPath(); ctx.arc(PLAZA.x, PLAZA.y, 46, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.waterLight;
  ctx.beginPath(); ctx.arc(PLAZA.x - 8, PLAZA.y - 8, 30, 0, TAU); ctx.fill();

  // Crystal Falls cliff and spires (the falling water is animated).
  ctx.fillStyle = PAL.rockDark;
  ctx.beginPath();
  ctx.moveTo(FALLS.x - 190, FALLS.y + 90);
  ctx.lineTo(FALLS.x - 130, FALLS.y - 170);
  ctx.lineTo(FALLS.x + 150, FALLS.y - 190);
  ctx.lineTo(FALLS.x + 210, FALLS.y + 80);
  ctx.quadraticCurveTo(FALLS.x, FALLS.y + 130, FALLS.x - 190, FALLS.y + 90);
  ctx.fill();
  ctx.fillStyle = PAL.rock;
  ctx.beginPath();
  ctx.moveTo(FALLS.x - 130, FALLS.y - 170);
  ctx.lineTo(FALLS.x + 150, FALLS.y - 190);
  ctx.lineTo(FALLS.x + 90, FALLS.y - 60);
  ctx.lineTo(FALLS.x - 70, FALLS.y - 40);
  ctx.closePath(); ctx.fill();
  for (const [dx, h, w] of [[-170, 150, 34], [-120, 210, 42], [150, 180, 38], [200, 120, 30], [105, 130, 28]]) {
    const grad = ctx.createLinearGradient(FALLS.x + dx, FALLS.y - h, FALLS.x + dx, FALLS.y + 60);
    grad.addColorStop(0, '#cdeffd');
    grad.addColorStop(1, '#7a6aa8');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(FALLS.x + dx - w / 2, FALLS.y + 60);
    ctx.lineTo(FALLS.x + dx, FALLS.y - h);
    ctx.lineTo(FALLS.x + dx + w / 2, FALLS.y + 60);
    ctx.closePath(); ctx.fill();
  }
  // Falls plunge pool.
  ctx.fillStyle = PAL.water;
  ctx.beginPath(); ctx.ellipse(FALLS.x, FALLS.y + 96, 120, 40, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.waterLight;
  ctx.beginPath(); ctx.ellipse(FALLS.x, FALLS.y + 90, 84, 27, 0, 0, TAU); ctx.fill();
  // The summit path climbs over the cliff shoulder to the beacon.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const [width, col] of [[74, PAL.roadEdge], [62, PAL.road]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(2895, 805);
    ctx.lineTo(3035, 555);
    ctx.lineTo(3120, 420);
    ctx.stroke();
  }
  ctx.strokeStyle = PAL.roadLine;
  ctx.lineWidth = 5;
  ctx.setLineDash([26, 30]);
  ctx.beginPath();
  ctx.moveTo(2895, 805);
  ctx.lineTo(3035, 555);
  ctx.lineTo(3120, 420);
  ctx.stroke();
  ctx.setLineDash([]);

  // Snow-capped peaks along the north, east and west edges.
  const peak = (x, y, w, h) => {
    ctx.fillStyle = '#7d8b99';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#66727f';
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x + w * 0.08, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.snow;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.17, y - h * 0.68);
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + w * 0.17, y - h * 0.68);
    ctx.lineTo(x + w * 0.07, y - h * 0.6);
    ctx.lineTo(x, y - h * 0.7);
    ctx.lineTo(x - w * 0.08, y - h * 0.58);
    ctx.closePath(); ctx.fill();
  };
  for (let x = 120; x < WORLD.w; x += 330) peak(x + rng() * 80, 235, 420, 235 + rng() * 70);
  for (let y = 420; y < WORLD.h - 200; y += 430) {
    peak(40, y + rng() * 90, 330, 300 + rng() * 80);
    peak(WORLD.w - 30, y + 180 + rng() * 90, 350, 320 + rng() * 80);
  }
  return canvas;
}

export class Renderer {
  constructor(scatter) {
    this.scatter = scatter;
    this.terrain = paintTerrain(scatter);
  }

  draw(ctx, game, view) {
    const { width, height } = view;
    const cam = game.camera;
    const time = game.time;
    const darkness = game.darkness;
    ctx.save();
    ctx.fillStyle = '#5d9c4e';
    ctx.fillRect(0, 0, width, height);
    ctx.translate(width / 2, height / 2);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);
    const viewR = Math.hypot(width, height) / 2 / cam.zoom + 220;
    const visible = (x, y, pad = 0) => Math.abs(x - cam.x) < viewR + pad && Math.abs(y - cam.y) < viewR * 0.8 + pad;

    ctx.drawImage(this.terrain, 0, 0, WORLD.w, WORLD.h);
    this.drawWaterLife(ctx, game, visible);
    this.drawEntities(ctx, game, visible);
    this.drawParticles(ctx, game);
    this.drawRoute(ctx, game);
    this.drawQuestMarker(ctx, game);
    ctx.restore();

    this.drawLight(ctx, game, view);
  }

  drawWaterLife(ctx, game, visible) {
    const time = game.time;
    // Lake sparkles drifting on the surface.
    if (visible(LAKE.x, LAKE.y, 500)) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const rng = makeRng(4242);
      for (let i = 0; i < 46; i++) {
        const a = rng() * TAU, r = Math.sqrt(rng());
        const x = LAKE.x + Math.cos(a) * LAKE.rx * 0.88 * r + Math.sin(time * 0.7 + i) * 9;
        const y = LAKE.y + Math.sin(a) * LAKE.ry * 0.88 * r;
        const len = 16 + rng() * 26;
        ctx.beginPath();
        ctx.moveTo(x - len / 2, y);
        ctx.quadraticCurveTo(x, y - 4, x + len / 2, y);
        ctx.stroke();
      }
    }
    // The falling sheet at Crystal Falls, with streaks and mist.
    if (visible(FALLS.x, FALLS.y, 300)) {
      const grad = ctx.createLinearGradient(0, FALLS.y - 150, 0, FALLS.y + 92);
      grad.addColorStop(0, 'rgba(205,239,253,0.95)');
      grad.addColorStop(1, 'rgba(120,200,235,0.75)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(FALLS.x - 44, FALLS.y - 150);
      ctx.lineTo(FALLS.x + 44, FALLS.y - 150);
      ctx.lineTo(FALLS.x + 62, FALLS.y + 92);
      ctx.lineTo(FALLS.x - 62, FALLS.y + 92);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3.5;
      for (let i = 0; i < 9; i++) {
        const x = FALLS.x - 48 + i * 12;
        const off = (time * 260 + i * 37) % 90;
        ctx.beginPath();
        ctx.moveTo(x, FALLS.y - 140 + off);
        ctx.lineTo(x + 3, FALLS.y - 70 + off);
        ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const t = (time * 0.5 + i / 6) % 1;
        ctx.fillStyle = `rgba(255,255,255,${0.4 * (1 - t)})`;
        ctx.beginPath();
        ctx.ellipse(FALLS.x + Math.sin(i * 5) * 46, FALLS.y + 86 - t * 42, 26 + t * 40, 12 + t * 16, 0, 0, TAU);
        ctx.fill();
      }
    }
    // Fountain spray in the plaza.
    if (visible(PLAZA.x, PLAZA.y, 200)) {
      ctx.strokeStyle = 'rgba(210,240,250,0.9)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + time * 0.6;
        ctx.beginPath();
        ctx.moveTo(PLAZA.x, PLAZA.y - 34);
        ctx.quadraticCurveTo(
          PLAZA.x + Math.cos(a) * 26, PLAZA.y - 58,
          PLAZA.x + Math.cos(a) * 42, PLAZA.y - 6,
        );
        ctx.stroke();
      }
      ctx.fillStyle = PAL.stoneDark;
      ctx.beginPath();
      ctx.ellipse(PLAZA.x, PLAZA.y - 16, 12, 20, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PAL.brassLight;
      ctx.beginPath(); ctx.arc(PLAZA.x, PLAZA.y - 38, 6, 0, TAU); ctx.fill();
    }
  }

  drawEntities(ctx, game, visible) {
    const time = game.time;
    const darkness = game.darkness;
    const items = [];
    const add = (y, fn) => items.push({ y, fn });

    for (const boat of game.boats) {
      if (visible(boat.x, boat.y, 120)) add(boat.y + 10, () => S.drawBoat(ctx, boat, time));
    }
    for (const t of this.scatter.trees) {
      if (visible(t.x, t.y, 140)) add(t.y, () => S.drawTree(ctx, t, time));
    }
    for (const r of this.scatter.rocks) {
      if (visible(r.x, r.y, 80)) add(r.y, () => S.drawRock(ctx, r));
    }
    for (const lamp of this.scatter.lamps) {
      if (visible(lamp.x, lamp.y, 90)) add(lamp.y, () => S.drawLamp(ctx, lamp, darkness));
    }
    for (const h of HOUSES) {
      if (visible(h.x, h.y, 220)) add(h.y + h.h * 0.44, () => S.drawHouse(ctx, h, time, darkness));
    }
    if (visible(CLOCKTOWER.x, CLOCKTOWER.y, 280)) {
      add(CLOCKTOWER.y + 62, () => S.drawClocktower(ctx, CLOCKTOWER.x, CLOCKTOWER.y, time, game.clock, darkness));
    }
    if (visible(WINDMILL.x, WINDMILL.y, 280)) {
      add(WINDMILL.y + 66, () => S.drawWindmill(ctx, WINDMILL.x, WINDMILL.y, time));
    }
    if (visible(BEACON.x, BEACON.y, 320)) {
      add(BEACON.y + 74, () => S.drawBeacon(ctx, BEACON.x, BEACON.y, time, game.beaconLit, darkness));
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const x = STONES.x + Math.cos(a) * STONES.rx;
      const y = STONES.y + Math.sin(a) * STONES.ry;
      if (visible(x, y, 120)) add(y, () => S.drawStone(ctx, x, y, time, i));
    }
    for (const stall of STALLS) {
      if (visible(stall.x, stall.y, 140)) add(stall.y + 30, () => S.drawStall(ctx, stall, time));
    }
    for (const sign of SIGNPOSTS) {
      if (visible(sign.x, sign.y, 120)) add(sign.y, () => S.drawSignpost(ctx, sign));
    }
    for (const shard of game.shards) {
      if (!shard.taken && visible(shard.x, shard.y, 90)) add(shard.y, () => S.drawShard(ctx, shard, time));
    }
    for (const s of game.sheep) {
      if (visible(s.x, s.y, 80)) add(s.y, () => S.drawSheep(ctx, s, time));
    }
    for (const d of game.deer) {
      if (visible(d.x, d.y, 100)) add(d.y, () => S.drawDeer(ctx, d, time));
    }
    for (const npc of game.npcs) {
      if (!visible(npc.x, npc.y, 120)) continue;
      const near = Math.hypot(npc.x - game.focus.x, npc.y - game.focus.y) < 340;
      add(npc.y, () => S.drawCharacter(ctx, npc.x, npc.y, {
        cloak: npc.cloak, hat: npc.hat, skin: npc.skin, scarf: PAL.cream,
        facing: npc.facing, phase: npc.phase, moving: npc.moving,
        name: near ? npc.name : null,
      }));
    }
    // The runabout, with Mira at the wheel while driving.
    const cart = game.cart;
    add(cart.y + 12, () => S.drawCart(ctx, cart, time, darkness, game.driving ? {
      cloak: PAL.teal, hat: PAL.gold, skin: '#f2c49b', scarf: PAL.coral,
      facing: Math.cos(cart.angle) >= 0 ? 1 : -1, parcel: game.carryingParcel,
    } : null));
    if (!game.driving) {
      const p = game.player;
      add(p.y, () => S.drawCharacter(ctx, p.x, p.y, {
        cloak: PAL.teal, hat: PAL.gold, skin: '#f2c49b', scarf: PAL.coral,
        facing: p.facing, phase: p.phase, moving: p.moving, parcel: game.carryingParcel,
      }));
    }
    items.sort((a, b) => a.y - b.y);
    for (const item of items) item.fn();
  }

  drawParticles(ctx, game) {
    for (const p of game.particles) {
      const t = clamp(p.age / p.life, 0, 1);
      ctx.save();
      ctx.globalAlpha = (p.alpha ?? 1) * (1 - t * 0.7);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.grow ? 0.5 + t : 1), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // The golden route: a soft ribbon with flowing dots, drawn OVER the
  // entities so the way is always readable.
  drawRoute(ctx, game) {
    const route = game.route;
    if (!route || route.length < 2 || game.quests.finished) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(217,138,31,0.35)';
    ctx.lineWidth = 17;
    ctx.beginPath();
    route.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244,185,66,0.55)';
    ctx.lineWidth = 9;
    ctx.stroke();
    // Flowing dots marching toward the target.
    let carry = (game.time * 130) % 54;
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = carry; d < len; d += 54) {
        const t = d / len;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t;
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath(); ctx.arc(x, y, 6.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = PAL.goldDeep;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      carry = (carry + len) % 54;
    }
    ctx.restore();
  }

  // Quest beacon: light beam, bouncing icon disc and a pulsing ground ring.
  drawQuestMarker(ctx, game) {
    const quest = game.quests.current;
    if (!quest) return;
    const { x, y } = quest.target;
    const time = game.time;
    ctx.save();
    const beam = ctx.createLinearGradient(0, y - 320, 0, y);
    beam.addColorStop(0, 'rgba(255,220,120,0)');
    beam.addColorStop(1, 'rgba(255,220,120,0.4)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.lineTo(x - 34, y - 320);
    ctx.lineTo(x + 34, y - 320);
    ctx.lineTo(x + 16, y);
    ctx.closePath(); ctx.fill();
    const ringR = 44 + Math.sin(time * 3.2) * 8;
    ctx.strokeStyle = 'rgba(244,185,66,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y + 6, ringR, ringR * 0.36, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,243,176,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 6, ringR * 0.68, ringR * 0.24, 0, 0, TAU);
    ctx.stroke();
    const bounce = Math.abs(Math.sin(time * 3)) * 14;
    S.glowOrb(ctx, x, y - 118 - bounce, 52, 'rgba(255,214,110,0.95)', 0.75);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath(); ctx.arc(x, y - 118 - bounce, 27, 0, TAU); ctx.fill();
    ctx.strokeStyle = PAL.cream;
    ctx.lineWidth = 4;
    ctx.stroke();
    text(ctx, quest.icon, x, y - 116 - bounce, 27, PAL.ink, 'center');
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 94 - bounce);
    ctx.lineTo(x + 10, y - 94 - bounce);
    ctx.lineTo(x, y - 76 - bounce);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Screen-space light: sunset glow, night tint, fireflies, cloud
  // shadows and a soft vignette.
  drawLight(ctx, game, view) {
    const { width, height } = view;
    const sunset = game.sunsetGlow;
    if (sunset > 0.02) {
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, `rgba(255,140,80,${0.22 * sunset})`);
      g.addColorStop(0.6, `rgba(255,110,90,${0.1 * sunset})`);
      g.addColorStop(1, 'rgba(120,70,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    }
    const darkness = game.darkness;
    if (darkness > 0.02) {
      ctx.fillStyle = `rgba(24,32,72,${0.52 * darkness})`;
      ctx.fillRect(0, 0, width, height);
    }
    // Drifting cloud shadows.
    ctx.save();
    ctx.fillStyle = 'rgba(38,60,50,0.13)';
    for (let i = 0; i < 4; i++) {
      const x = ((game.time * (14 + i * 5) + i * 520) % (width + 560)) - 280;
      const y = 90 + i * 150 + Math.sin(game.time * 0.2 + i * 2) * 30;
      ctx.beginPath();
      ctx.ellipse(x, y, 230, 62, -0.12, 0, TAU);
      ctx.ellipse(x + 130, y + 18, 160, 48, -0.12, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    // Fireflies after dusk.
    if (darkness > 0.25) {
      const rng = makeRng(777);
      for (let i = 0; i < 42; i++) {
        const bx = rng() * width, by = rng() * height;
        const x = bx + Math.sin(game.time * (0.7 + rng()) + i * 3.1) * 34;
        const y = by + Math.cos(game.time * (0.6 + rng()) + i * 2.3) * 22;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(game.time * 2 + i * 1.7));
        S.glowOrb(ctx, x, y, 13, 'rgba(255,240,160,0.95)', tw * darkness);
        ctx.fillStyle = `rgba(255,246,190,${tw})`;
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill();
      }
    }
    // Vignette.
    const v = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.42, width / 2, height / 2, Math.max(width, height) * 0.78);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(20,30,40,0.28)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, width, height);
  }
}
