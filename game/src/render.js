// Rendering: a pre-painted terrain canvas for the whole valley, then
// y-sorted buildings, trees, people and the runabout on top, with the
// golden route, quest beacon, water sparkle and day-night light.

import { WORLD_W, WORLD_H, PAL, clamp, makeRng, dist } from './config.js';
import { LANDMARKS, LAKE, RIVER, ROADS, HOUSES } from './world.js';
import {
  drawCharacter, drawHouse, drawClocktower, drawWindmill, drawBeacon,
  drawTree, drawRock, drawStone, drawStall, drawLamp, drawSignpost,
  drawCart, drawSheep, drawDeer, drawBoat, drawShard, glowOrb,
} from './sprites.js';

const TERRAIN_SCALE = 0.5;

export function paintTerrain(scatter) {
  const c = document.createElement('canvas');
  c.width = WORLD_W * TERRAIN_SCALE;
  c.height = WORLD_H * TERRAIN_SCALE;
  const ctx = c.getContext('2d');
  ctx.scale(TERRAIN_SCALE, TERRAIN_SCALE);
  const rng = makeRng(777);

  const base = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  base.addColorStop(0, '#8fce62');
  base.addColorStop(0.45, PAL.grass);
  base.addColorStop(1, '#6db457');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Rolling meadow patches in two greens.
  for (let i = 0; i < 340; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H, r = 90 + rng() * 260;
    ctx.fillStyle = rng() < 0.5 ? 'rgba(168,216,110,0.35)' : 'rgba(62,158,95,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, rng() * 3, 0, Math.PI * 2); ctx.fill();
  }
  // Region tints: emberwood floor, grove moss, summit rock, pine shade.
  regionTint(ctx, 1280, 420, 470, 'rgba(232,135,58,0.30)');
  regionTint(ctx, 1480, 970, 380, 'rgba(44,122,71,0.38)');
  regionTint(ctx, 3120, 380, 430, 'rgba(141,153,166,0.55)');
  regionTint(ctx, 2920, 740, 360, 'rgba(141,153,166,0.42)');
  regionTint(ctx, 620, 600, 330, 'rgba(242,201,76,0.28)');

  // Wheat fields with furrows.
  wheatField(ctx, 250, 1080, 430, 300, -0.12);
  wheatField(ctx, 980, 2280, 520, 260, 0.08);
  wheatField(ctx, 2450, 300, 460, 240, 0.15);
  wheatField(ctx, 300, 300, 380, 250, 0.05);

  // Flower meadows from the scatter.
  const petal = ['#ff8fab', '#ffc53d', '#ffffff', '#c39bd8', '#ff6b4a'];
  for (const f of scatter.flowers) {
    ctx.fillStyle = petal[Math.floor(f.hue * petal.length)];
    for (let k = 0; k < 7; k++) {
      const a = f.seed + k * 2.4, r = 9 * f.s + (k % 3) * 7;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.7, 3.4 * f.s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  paintLakeAndRiver(ctx, rng);
  paintRoads(ctx);
  paintPlaza(ctx);
  paintFallsCliff(ctx);
  paintMountains(ctx, rng);
  return c;
}

function regionTint(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

function wheatField(ctx, x, y, w, h, rot) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = PAL.wheat;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 46); ctx.fill();
  ctx.strokeStyle = 'rgba(223,169,46,0.75)';
  ctx.lineWidth = 7;
  for (let fx = -w / 2 + 26; fx < w / 2 - 10; fx += 34) {
    ctx.beginPath(); ctx.moveTo(fx, -h / 2 + 16); ctx.lineTo(fx + 12, h / 2 - 16); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(138,90,54,0.6)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 46); ctx.stroke();
  ctx.restore();
}

function paintLakeAndRiver(ctx, rng) {
  // Sandy shore, then the lake.
  ctx.fillStyle = '#f2ddae';
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 34, LAKE.ry + 30, 0, 0, Math.PI * 2);
  ctx.fill();
  const water = ctx.createRadialGradient(LAKE.x - 160, LAKE.y - 110, 80, LAKE.x, LAKE.y, LAKE.rx);
  water.addColorStop(0, '#57c4de');
  water.addColorStop(0.6, PAL.water);
  water.addColorStop(1, PAL.waterDeep);
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(223,246,251,0.8)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx - 16, LAKE.ry - 14, 0, 0, Math.PI * 2);
  ctx.stroke();
  // River ribbon from the falls to the lake.
  for (const [width, color] of [[104, '#f2ddae'], [86, PAL.water], [52, '#57c4de']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  // Reeds around the shore.
  ctx.strokeStyle = '#3e9e5f';
  ctx.lineWidth = 4;
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const x = LAKE.x + Math.cos(a) * (LAKE.rx - 8), y = LAKE.y + Math.sin(a) * (LAKE.ry - 8);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 4, y - 22, x + (rng() - 0.5) * 16, y - 34 - rng() * 14);
    ctx.stroke();
  }
}

function roadPath(ctx, road) {
  ctx.beginPath();
  road.forEach(([x, y], i) => {
    if (!i) { ctx.moveTo(x, y); return; }
    const [px, py] = road[i - 1];
    ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    if (i === road.length - 1) ctx.lineTo(x, y);
  });
}

function paintRoads(ctx) {
  for (const road of ROADS) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = PAL.roadEdge; ctx.lineWidth = 74;
    roadPath(ctx, road); ctx.stroke();
    ctx.strokeStyle = PAL.road; ctx.lineWidth = 62;
    roadPath(ctx, road); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,235,0.55)'; ctx.lineWidth = 5;
    ctx.setLineDash([26, 30]);
    roadPath(ctx, road); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Wooden bridge where the east road crosses the river.
  ctx.save();
  ctx.translate(2285, 1295);
  ctx.rotate(-0.62);
  ctx.fillStyle = '#a06838';
  ctx.fillRect(-95, -40, 190, 80);
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 4;
  for (let px = -88; px <= 88; px += 16) {
    ctx.beginPath(); ctx.moveTo(px, -40); ctx.lineTo(px, 40); ctx.stroke();
  }
  ctx.fillStyle = '#8a5a36';
  ctx.fillRect(-95, -48, 190, 10);
  ctx.fillRect(-95, 38, 190, 10);
  ctx.restore();
}

function paintPlaza(ctx) {
  ctx.fillStyle = PAL.plaza;
  ctx.beginPath(); ctx.ellipse(820, 1780, 265, 205, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,130,90,0.55)';
  for (const r of [70, 130, 195, 255]) {
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(820, 1780, r, r * 0.77, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Fountain at the plaza heart.
  ctx.fillStyle = '#9fb0bc';
  ctx.beginPath(); ctx.ellipse(820, 1780, 58, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#57c4de';
  ctx.beginPath(); ctx.ellipse(820, 1778, 48, 35, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#77828e';
  ctx.beginPath(); ctx.ellipse(820, 1772, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
}

function paintFallsCliff(ctx) {
  const cliff = ctx.createLinearGradient(0, 470, 0, 820);
  cliff.addColorStop(0, '#a7b2bd');
  cliff.addColorStop(1, '#77828e');
  ctx.fillStyle = cliff;
  ctx.beginPath();
  ctx.moveTo(2720, 830);
  ctx.lineTo(2780, 560); ctx.lineTo(2880, 500); ctx.lineTo(3000, 520);
  ctx.lineTo(3080, 640); ctx.lineTo(3060, 840);
  ctx.quadraticCurveTo(2900, 900, 2720, 830);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,72,84,0.4)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(2760 + i * 62, 820);
    ctx.quadraticCurveTo(2800 + i * 58, 660, 2840 + i * 48, 545);
    ctx.stroke();
  }
  // Crystal spires flanking the falls.
  for (const [x, y, h] of [[2795, 760, 120], [3035, 720, 96], [2830, 830, 74]]) {
    const g = ctx.createLinearGradient(0, y - h, 0, y);
    g.addColorStop(0, '#d8fbff'); g.addColorStop(1, '#2fa8c9');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 22, y); ctx.lineTo(x, y - h); ctx.lineTo(x + 22, y);
    ctx.closePath(); ctx.fill();
  }
}

function paintMountains(ctx, rng) {
  const peak = (x, y, w, h) => {
    const g = ctx.createLinearGradient(0, y - h, 0, y);
    g.addColorStop(0, '#93a5b5'); g.addColorStop(1, '#67737f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.snow;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.17, y - h * 0.66);
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + w * 0.17, y - h * 0.66);
    ctx.lineTo(x + w * 0.06, y - h * 0.58);
    ctx.lineTo(x - w * 0.05, y - h * 0.62);
    ctx.closePath(); ctx.fill();
  };
  for (let x = -60; x < WORLD_W + 120; x += 215) {
    peak(x + rng() * 60, 130 + rng() * 40, 330 + rng() * 130, 250 + rng() * 130);
  }
  for (let y = 260; y < WORLD_H; y += 240) {
    peak(WORLD_W - 40 + rng() * 40, y + 130, 320 + rng() * 110, 240 + rng() * 110);
  }
  for (let y = 420; y < WORLD_H; y += 300) {
    peak(-30, y + 120, 260 + rng() * 90, 190 + rng() * 90);
  }
}

export class Renderer {
  constructor(terrain, scatter) {
    this.terrain = terrain;
    this.scatter = scatter;
    this.sparkles = [];
    const rng = makeRng(4242);
    for (let i = 0; i < 130; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng());
      this.sparkles.push({
        x: LAKE.x + Math.cos(a) * LAKE.rx * 0.94 * r,
        y: LAKE.y + Math.sin(a) * LAKE.ry * 0.94 * r,
        phase: rng() * 10,
      });
    }
    this.fireflies = Array.from({ length: 70 }, () => ({
      x: rng() * WORLD_W, y: rng() * WORLD_H, phase: rng() * 10,
    }));
  }

  draw(ctx, game, w, h) {
    const cam = game.camera;
    const zoom = cam.zoom;
    const viewW = w / zoom, viewH = h / zoom;
    const left = cam.x - viewW / 2, top = cam.y - viewH / 2;
    ctx.fillStyle = '#5da864';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-left, -top);
    ctx.drawImage(this.terrain, 0, 0, WORLD_W, WORLD_H);
    this.drawWaterLife(ctx, game);
    this.drawEntities(ctx, game, left, top, viewW, viewH);
    this.drawRoute(ctx, game);
    this.drawQuestMarker(ctx, game);
    ctx.restore();
    this.drawLight(ctx, game, w, h);
  }

  drawWaterLife(ctx, game) {
    const t = game.time;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const s of this.sparkles) {
      const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.7 + s.phase));
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, 13, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Crystal Falls: a falling sheet with drifting mist.
    const fall = ctx.createLinearGradient(0, 520, 0, 830);
    fall.addColorStop(0, 'rgba(216,251,255,0.95)');
    fall.addColorStop(1, 'rgba(87,196,222,0.85)');
    ctx.fillStyle = fall;
    ctx.beginPath();
    ctx.moveTo(2886, 525);
    ctx.quadraticCurveTo(2920, 680, 2912, 828);
    ctx.lineTo(2962, 828);
    ctx.quadraticCurveTo(2952, 670, 2946, 525);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const fx = 2898 + i * 15;
      const off = (t * 260 + i * 90) % 300;
      ctx.beginPath();
      ctx.moveTo(fx, 540 + off);
      ctx.lineTo(fx + 3, 590 + off);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const ph = (t * 0.35 + i / 4) % 1;
      ctx.fillStyle = `rgba(240,252,255,${0.5 * (1 - ph)})`;
      ctx.beginPath();
      ctx.ellipse(2936, 838 - ph * 26, 44 + ph * 52, 15 + ph * 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fountain spray in the plaza.
    ctx.strokeStyle = 'rgba(190,240,255,0.9)';
    ctx.lineWidth = 3.4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 0.6;
      ctx.beginPath();
      ctx.moveTo(820, 1752);
      ctx.quadraticCurveTo(820 + Math.cos(a) * 26, 1726,
        820 + Math.cos(a) * 42, 1776 + Math.sin(a) * 8);
      ctx.stroke();
    }
  }

  drawRoute(ctx, game) {
    const route = game.route;
    if (!route || route.length < 2 || game.quests.finished) return;
    // Golden guide dots flowing toward the task target.
    // A soft golden ribbon under the flowing dots.
    ctx.strokeStyle = 'rgba(255,197,61,0.38)';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    route.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    let travelled = 0;
    const spacing = 50;
    const offset = (game.time * 90) % spacing;
    for (let i = 0; i < route.length - 1; i++) {
      const [ax, ay] = route[i], [bx, by] = route[i + 1];
      const len = dist(ax, ay, bx, by);
      for (let d = spacing - ((travelled + offset) % spacing); d < len; d += spacing) {
        if (travelled + d < 70) continue;             // keep feet clear
        const t = d / len;
        const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
        const pulse = 0.75 + 0.25 * Math.sin(game.time * 4 - (travelled + d) * 0.02);
        glowOrb(ctx, x, y, 24 * pulse, 0.55);
        ctx.fillStyle = PAL.gold;
        ctx.beginPath(); ctx.arc(x, y, 9 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,247,230,0.9)';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath(); ctx.arc(x - 2.5, y - 2.5, 3.4 * pulse, 0, Math.PI * 2); ctx.fill();
      }
      travelled += len;
    }
  }

  drawEntities(ctx, game, left, top, viewW, viewH) {
    const t = game.time;
    const dark = game.darkness;
    const inView = (x, y, m = 240) =>
      x > left - m && x < left + viewW + m && y > top - m && y < top + viewH + m;
    const drawables = [];
    const add = (y, fn) => drawables.push([y, fn]);

    for (const boat of game.boats) {
      if (inView(boat.x, boat.y)) {
        add(boat.y + 20, () => drawBoat(ctx, boat.x, boat.y, boat.angle, t, boat.sail));
      }
    }
    for (const tree of this.scatter.trees) {
      if (inView(tree.x, tree.y)) add(tree.y, () => drawTree(ctx, tree, t));
    }
    for (const rock of this.scatter.rocks) {
      if (inView(rock.x, rock.y)) add(rock.y, () => drawRock(ctx, rock));
    }
    for (const lamp of this.scatter.lamps) {
      if (inView(lamp.x, lamp.y)) add(lamp.y, () => drawLamp(ctx, lamp.x, lamp.y, dark, t));
    }
    for (const h of HOUSES) {
      if (inView(h.x, h.y, 320)) add(h.y, () => drawHouse(ctx, h, t, dark));
    }
    add(1668, () => drawClocktower(ctx, 820, 1668, game.clock, dark));
    add(648, () => drawWindmill(ctx, 620, 648, t));
    add(428, () => drawBeacon(ctx, 3120, 428, t, game.beaconLit, dark));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const sx = 2320 + Math.cos(a) * 105, sy = 1150 + Math.sin(a) * 78;
      add(sy, () => drawStone(ctx, sx, sy, 96 + (i % 3) * 22, i * 7));
    }
    add(1835, () => drawStall(ctx, 655, 1835, PAL.coral, t));
    add(1835, () => drawStall(ctx, 985, 1835, PAL.teal, t));
    add(1560, () => drawSignpost(ctx, 905, 1560, ['Windmill', 'Village']));
    add(1510, () => drawSignpost(ctx, 1215, 1510, ['Old Stones', 'Mushrooms']));
    add(1370, () => drawSignpost(ctx, 2025, 1370, ['Crystal Falls', 'Lake Dock']));
    for (const shard of game.shards) {
      if (!shard.taken && inView(shard.x, shard.y)) {
        add(shard.y, () => drawShard(ctx, shard.x, shard.y, t, shard.id));
      }
    }
    for (const a of this.scatter.sheep) add(a.y, () => drawSheep(ctx, a, t));
    for (const a of this.scatter.deer) add(a.y, () => drawDeer(ctx, a, t));
    for (const npc of game.npcs) {
      if (!inView(npc.x, npc.y)) continue;
      const near = dist(npc.x, npc.y, game.player.x, game.player.y) < 330;
      add(npc.y, () => drawCharacter(ctx, npc.x, npc.y, {
        cloak: npc.cloak, hat: npc.hat, skin: npc.skin, facing: npc.facing,
        walkPhase: npc.walkPhase, moving: npc.moving,
        name: near ? npc.name : null, scarf: PAL.gold,
      }));
    }
    add(game.cart.y + 14, () => drawCart(ctx, game.cart, t, dark));
    if (!game.driving) {
      const p = game.player;
      add(p.y, () => drawCharacter(ctx, p.x, p.y, {
        cloak: PAL.teal, hat: PAL.gold, skin: '#f2c49b', facing: p.facing,
        walkPhase: p.walkPhase, moving: p.moving, parcel: game.carryingParcel,
        scale: 1.12,
      }));
    }
    drawables.sort((a, b) => a[0] - b[0]);
    for (const [, fn] of drawables) fn();
    this.drawParticles(ctx, game);
  }

  drawParticles(ctx, game) {
    for (const p of game.particles) {
      const t = p.age / p.life;
      ctx.globalAlpha = clamp(1 - t, 0, 1);
      ctx.fillStyle = p.color;
      if (p.shape === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.age * p.spin);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.grow ? 0.5 + t : 1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawQuestMarker(ctx, game) {
    const q = game.quests.current();
    if (!q) return;
    const [x, y] = q.target;
    const bounce = Math.sin(game.time * 3.2) * 9;
    const beam = ctx.createLinearGradient(0, y - 340, 0, y);
    beam.addColorStop(0, 'rgba(255,197,61,0)');
    beam.addColorStop(1, 'rgba(255,197,61,0.34)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 13, y); ctx.lineTo(x - 4, y - 340);
    ctx.lineTo(x + 4, y - 340); ctx.lineTo(x + 13, y);
    ctx.closePath(); ctx.fill();
    glowOrb(ctx, x, y - 118 + bounce, 52, 0.8);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath(); ctx.arc(x, y - 118 + bounce, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff7e6'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.font = '800 27px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(q.icon, x, y - 117 + bounce);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 88 + bounce);
    ctx.lineTo(x + 11, y - 88 + bounce);
    ctx.lineTo(x, y - 66 + bounce);
    ctx.closePath(); ctx.fill();
    // Ring on the ground where the task waits.
    ctx.strokeStyle = 'rgba(255,197,61,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 46 + Math.sin(game.time * 3.2) * 6, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawLight(ctx, game, w, h) {
    const dark = game.darkness;
    if (dark > 0.02) {
      ctx.fillStyle = `rgba(24,32,84,${dark * 0.42})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (game.sunsetGlow > 0.02) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, `rgba(255,140,80,${game.sunsetGlow * 0.20})`);
      g.addColorStop(1, `rgba(255,90,90,${game.sunsetGlow * 0.08})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    if (dark > 0.3) {
      const cam = game.camera;
      for (const f of this.fireflies) {
        const sx = (f.x - cam.x) * cam.zoom + w / 2;
        const sy = (f.y - cam.y) * cam.zoom + h / 2 +
          Math.sin(game.time * 1.4 + f.phase) * 14;
        if (sx < 0 || sx > w || sy < 0 || sy > h) continue;
        const a = dark * (0.35 + 0.65 * Math.abs(Math.sin(game.time * 2 + f.phase * 3)));
        glowOrb(ctx, sx, sy, 13, a * 0.8);
      }
    }
    // Drifting cloud shadows.
    ctx.fillStyle = 'rgba(40,70,60,0.10)';
    for (let i = 0; i < 4; i++) {
      const cx = ((game.time * (14 + i * 5) + i * 470) % (w + 620)) - 310;
      const cy = 90 + i * 165 + Math.sin(game.time * 0.1 + i) * 24;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 250, 62, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.52, w / 2, h / 2, h * 0.98);
    vig.addColorStop(0, 'rgba(16,28,36,0)');
    vig.addColorStop(1, 'rgba(16,28,36,0.30)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }
}

export { LANDMARKS };
