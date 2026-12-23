// Willowmere Vale — game state, input, movement on foot and by runabout,
// the task chain, discoveries, camera, demo poses and the main loop.

import {
  WORLD_W, WORLD_H, PAL, clamp, dist, makeRng,
  WALK_SPEED, SPRINT_SPEED, CART_MAX_SPEED, CART_ACCEL,
  DAY_LENGTH, START_CLOCK,
} from './config.js';
import {
  LANDMARKS, NPCS, SHARDS, buildScatter, buildColliders,
  findRoute, routeLength, isWater, roadDist,
} from './world.js';
import { QuestLog, QUESTS } from './quests.js';
import { paintTerrain, Renderer } from './render.js';
import {
  drawQuestCard, drawCompass, drawMinimap, drawFullMap, drawStats,
  drawSpeedometer, drawPrompt, drawDialogue, drawToast, drawBanner,
  drawControlsHint, drawTitle, drawVictory, drawPause,
} from './hud.js';
import { ValeAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

export class Game {
  constructor() {
    this.scatter = buildScatter();
    this.colliders = buildColliders(this.scatter);
    this.terrain = paintTerrain(this.scatter);
    this.renderer = new Renderer(this.terrain, this.scatter);
    this.audio = new ValeAudio();
    this.reset();
  }

  reset() {
    this.phase = 'title';                 // title | playing | paused
    this.mapOpen = false;
    this.victory = false;
    this.frozen = false;
    this.time = 0;
    this.clock = START_CLOCK;
    this.player = { x: 820, y: 1965, angle: -Math.PI / 2, facing: 1,
      walkPhase: 0, moving: false, speed: 0 };
    this.cart = { x: 985, y: 1935, angle: -0.08, speed: 0, driver: false };
    this.driving = false;
    this.droveHere = false;
    this.stamina = 1;
    this.coins = 0;
    this.carryingParcel = false;
    this.beaconLit = false;
    this.quests = new QuestLog();
    this.shards = SHARDS.map((s) => ({ ...s, taken: false }));
    this.shardsTaken = 0;
    this.discovered = new Set(['village']);
    this.npcs = NPCS.map((n) => ({ ...n, facing: 1, walkPhase: Math.random() * 6,
      moving: false, tx: n.x, ty: n.y, wait: Math.random() * 3, lineIndex: 0 }));
    this.boats = [
      { x: 1900, y: 1830, angle: 0.4, sail: '#ff6b4a', phase: 0 },
      { x: 2240, y: 1980, angle: 2.6, sail: '#1f8a8c', phase: 2.2 },
      { x: 2060, y: 1680, angle: -1.2, sail: '#ffc53d', phase: 4.1 },
    ];
    this.particles = [];
    this.toast = null;
    this.banner = null;
    this.dialogue = null;
    this.prompt = null;
    this.route = null;
    this.routeTimer = 0;
    this.camera = { x: 820, y: 1810, zoom: 0.96 };
    this.mouse = { x: 640, y: 360 };
    this.keys = new Set();
    this.buttons = [];
    this.stepTimer = 0;
    this.victoryTimer = -1;
    this.updateRoute(true);
  }

  start() {
    if (this.phase === 'title') {
      this.phase = 'playing';
      this.audio.ensure();
      this.showBanner('Brindleford Village', 'Willowmere Vale — follow the golden route');
      this.announce('Welcome to Willowmere Vale. Talk to Elder Poppy.');
    }
  }

  announce(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  showToast(title, body = '') {
    this.toast = { title, body, age: 0, life: 4.6 };
  }

  showBanner(title, body = '') {
    this.banner = { title, body, age: 0, life: 4.2 };
  }

  focusX() { return this.driving ? this.cart.x : this.player.x; }
  focusY() { return this.driving ? this.cart.y : this.player.y; }

  distanceTo([x, y]) {
    return dist(this.focusX(), this.focusY(), x, y);
  }

  get darkness() {
    const sun = Math.sin((this.clock - 0.25) * Math.PI * 2);
    return clamp((0.10 - sun) * 1.7, 0, 1);
  }

  get sunsetGlow() {
    const dusk = clamp(1 - Math.abs(this.clock - 0.755) / 0.055, 0, 1);
    const dawn = clamp(1 - Math.abs(this.clock - 0.255) / 0.05, 0, 1) * 0.7;
    return Math.max(dusk, dawn);
  }

  updateRoute(force = false) {
    const q = this.quests.current();
    if (!q) { this.route = null; return; }
    if (!force && this.routeTimer > 0) return;
    this.routeTimer = 0.45;
    this.route = findRoute(this.focusX(), this.focusY(), q.target[0], q.target[1]);
    this.routeDist = routeLength(this.route);
  }

  burst(x, y, colors, n = 26, speed = 190, shape = 'dot') {
    const rng = Math.random;
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2, v = speed * (0.35 + rng() * 0.85);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
        age: 0, life: 0.7 + rng() * 0.9, size: 4 + rng() * 6,
        color: colors[i % colors.length], shape, spin: (rng() - 0.5) * 14,
        gravity: shape === 'confetti' ? 300 : 130,
      });
    }
  }

  dust(x, y, n = 2) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 22, y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 36, vy: -18 - Math.random() * 26,
        age: 0, life: 0.55 + Math.random() * 0.4, size: 7 + Math.random() * 8,
        color: 'rgba(232,211,162,0.55)', shape: 'dot', grow: true, gravity: -30,
      });
    }
  }

  fireworks(x, y) {
    const palettes = [
      ['#ffc53d', '#ff6b4a', '#fff3b0'], ['#7fe3e0', '#1f8a8c', '#ffffff'],
      ['#ff8fab', '#8b6fd8', '#ffc53d'],
    ];
    palettes.forEach((colors, i) => {
      this.burst(x + (i - 1) * 190, y - 300 - i * 46, colors, 42, 300, 'confetti');
    });
  }

  completeQuest(result) {
    if (!result) return;
    const { quest, reward, next, finished } = result;
    this.coins += reward;
    if (quest.id === 'parcel') this.carryingParcel = true;
    if (quest.id === 'deliver') this.carryingParcel = false;
    this.audio.questDone();
    if (reward) this.audio.coin();
    this.burst(this.focusX(), this.focusY() - 70,
      [PAL.gold, PAL.coral, '#7fe3e0', '#ffffff'], 34, 230, 'confetti');
    if (finished) {
      this.showToast('☀  THE LANTERN ROAD IS COMPLETE', quest.doneText);
      this.victoryTimer = 1.4;
    } else {
      this.showToast(`✓ ${quest.title} — task complete${reward ? `  (+${reward} coins)` : ''}`,
        `${quest.doneText}  Next: ${next.objective}.`);
    }
    this.announce(`Task complete: ${quest.title}. ${next ? next.objective : 'Free roam.'}`);
    this.updateRoute(true);
  }

  nearestNpc(maxDist = 105) {
    let best = null, bestD = maxDist;
    for (const npc of this.npcs) {
      const d = dist(this.player.x, this.player.y, npc.x, npc.y);
      if (d < bestD) { bestD = d; best = npc; }
    }
    return best;
  }

  interact() {
    if (this.phase !== 'playing' || this.mapOpen) return;
    this.audio.ensure();
    const q = this.quests.current();
    if (this.driving) {
      this.driving = false;
      this.cart.driver = false;
      this.cart.speed = 0;
      this.player.x = this.cart.x - Math.sin(this.cart.angle) * 58;
      this.player.y = this.cart.y + Math.cos(this.cart.angle) * 58;
      this.audio.door();
      this.prompt = null;
      return;
    }
    if (q && q.kind === 'beacon' && this.distanceTo(q.target) < 165 && !this.beaconLit) {
      this.beaconLit = true;
      this.clock = Math.max(this.clock, 0.762);       // dusk falls for the lighting
      this.audio.beacon();
      this.fireworks(3120, 430);
      this.completeQuest(this.quests.completeBeacon());
      return;
    }
    const npc = this.nearestNpc();
    if (npc) {
      npc.facing = this.player.x >= npc.x ? 1 : -1;
      const line = npc.lines[npc.lineIndex++ % npc.lines.length];
      this.dialogue = { name: npc.name, line, age: 0, life: 5.2 };
      this.audio.talk();
      this.completeQuest(this.quests.completeByTalk(npc.id));
      return;
    }
    if (dist(this.player.x, this.player.y, this.cart.x, this.cart.y) < 112) {
      this.driving = true;
      this.cart.driver = true;
      this.droveHere = false;
      this.audio.door();
      this.showToast('⚙  The brass runabout', 'W/S to drive, A/D to steer, E to step out. Roads are fastest.');
    }
  }

  resolveCollisions(body, radius, isCart = false) {
    let hit = false;
    for (const c of this.colliders) {
      const d = dist(body.x, body.y, c.x, c.y);
      const min = radius + c.r;
      if (d > 0.01 && d < min) {
        body.x = c.x + ((body.x - c.x) / d) * min;
        body.y = c.y + ((body.y - c.y) / d) * min;
        hit = true;
      }
    }
    const onBridge = dist(body.x, body.y, 2285, 1295) < 128;
    const atDock = dist(body.x, body.y, 2010, 2235) < 105;
    if (isWater(body.x, body.y) && !onBridge && !atDock) {
      // Deep in the lake: slide straight out to the nearest shore point.
      const ldx = (body.x - 2050) / 580, ldy = (body.y - 1880) / 330;
      const lakeD = Math.hypot(ldx, ldy);
      if (lakeD < 1 && lakeD > 0.01) {
        body.x = 2050 + (ldx / lakeD) * 592;
        body.y = 1880 + (ldy / lakeD) * 342;
        if (isCart) this.audio.splash();
        return true;
      }
      // In the river: push back out along the shallowest escape.
      let best = null;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        for (const step of [26, 52, 84, 124]) {
          const x = body.x + Math.cos(a) * step, y = body.y + Math.sin(a) * step;
          if (!isWater(x, y)) {
            if (!best || step < best.step) best = { x, y, step };
            break;
          }
        }
      }
      if (best) { body.x = best.x; body.y = best.y; }
      hit = true;
      if (isCart) this.audio.splash();
    }
    body.x = clamp(body.x, 70, WORLD_W - 70);
    body.y = clamp(body.y, 185, WORLD_H - 60);
    return hit;
  }

  updatePlayer(dt) {
    const p = this.player;
    let vx = 0, vy = 0;
    if (this.keys.has('left')) vx -= 1;
    if (this.keys.has('right')) vx += 1;
    if (this.keys.has('up')) vy -= 1;
    if (this.keys.has('down')) vy += 1;
    const wantSprint = this.keys.has('sprint') && this.stamina > 0.02;
    const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
    p.moving = vx !== 0 || vy !== 0;
    if (p.moving) {
      const len = Math.hypot(vx, vy);
      p.x += (vx / len) * speed * dt;
      p.y += (vy / len) * speed * dt;
      p.angle = Math.atan2(vy, vx);
      if (vx !== 0) p.facing = vx > 0 ? 1 : -1;
      p.walkPhase += dt * (wantSprint ? 13.5 : 9.5);
      p.speed = speed;
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = wantSprint ? 0.27 : 0.38;
        this.audio.step(wantSprint);
        if (wantSprint) this.dust(p.x, p.y + 4, 1);
      }
      if (wantSprint) this.stamina = Math.max(0, this.stamina - dt * 0.24);
    } else {
      p.speed = 0;
      p.walkPhase += dt * 1.6;
    }
    if (!wantSprint) this.stamina = Math.min(1, this.stamina + dt * 0.16);
    this.resolveCollisions(p, 20);
  }

  updateCart(dt) {
    const cart = this.cart;
    if (this.driving) {
      const offRoad = roadDist(cart.x, cart.y) > 58;
      const maxSpeed = offRoad ? 310 : CART_MAX_SPEED;
      if (this.keys.has('up')) cart.speed += CART_ACCEL * dt;
      else if (this.keys.has('down')) cart.speed -= CART_ACCEL * 1.25 * dt;
      else cart.speed -= cart.speed * 0.55 * dt;
      if (this.keys.has('brake')) cart.speed -= cart.speed * 3.2 * dt;
      cart.speed = clamp(cart.speed, -190, maxSpeed);
      const steer = (this.keys.has('left') ? -1 : 0) + (this.keys.has('right') ? 1 : 0);
      if (steer && Math.abs(cart.speed) > 8) {
        cart.angle += steer * 1.85 * dt * clamp(Math.abs(cart.speed) / 260, 0.25, 1) *
          Math.sign(cart.speed);
      }
      if (Math.abs(cart.speed) > 120) this.droveHere = true;
      if (Math.abs(cart.speed) > 240 && Math.random() < 0.6) {
        this.dust(cart.x - Math.cos(cart.angle) * 46, cart.y - Math.sin(cart.angle) * 46 + 12, 2);
      }
    } else {
      cart.speed -= cart.speed * 2.4 * dt;
      if (Math.abs(cart.speed) < 2) cart.speed = 0;
    }
    cart.x += Math.cos(cart.angle) * cart.speed * dt;
    cart.y += Math.sin(cart.angle) * cart.speed * dt;
    const before = cart.speed;
    if (this.resolveCollisions(cart, 40, true) && Math.abs(before) > 150) {
      cart.speed = before * 0.32;
      this.audio.bump();
      this.burst(cart.x, cart.y - 26, ['#ffc53d', '#ffffff'], 10, 150);
    }
    if (this.driving) {
      this.player.x = cart.x;
      this.player.y = cart.y;
      this.player.angle = cart.angle;
    }
  }

  updatePeopleAndAnimals(dt) {
    for (const npc of this.npcs) {
      npc.wait -= dt;
      const d = dist(npc.x, npc.y, npc.tx, npc.ty);
      if (d < 12) {
        npc.moving = false;
        if (npc.wait <= 0) {
          npc.wait = 2 + Math.random() * 4;
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * npc.wander;
          npc.tx = npc.home[0] + Math.cos(a) * r;
          npc.ty = npc.home[1] + Math.sin(a) * r * 0.75;
        }
      } else {
        npc.moving = true;
        const a = Math.atan2(npc.ty - npc.y, npc.tx - npc.x);
        npc.x += Math.cos(a) * 52 * dt;
        npc.y += Math.sin(a) * 52 * dt;
        npc.facing = Math.cos(a) >= 0 ? 1 : -1;
        npc.walkPhase += dt * 8;
      }
    }
    const wanderAnimal = (a, speed, fleeRange) => {
      const fd = dist(a.x, a.y, this.focusX(), this.focusY());
      if (fd < fleeRange) {
        const away = Math.atan2(a.y - this.focusY(), a.x - this.focusX());
        a.vx = Math.cos(away) * speed * 2.1;
        a.vy = Math.sin(away) * speed * 2.1;
      } else if (Math.random() < dt * 0.25) {
        const ang = Math.random() * Math.PI * 2;
        const sp = Math.random() < 0.55 ? 0 : speed;
        a.vx = Math.cos(ang) * sp;
        a.vy = Math.sin(ang) * sp;
      }
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      const hd = dist(a.x, a.y, a.home[0], a.home[1]);
      if (hd > 330) {
        a.vx = (a.home[0] - a.x) / hd * speed;
        a.vy = (a.home[1] - a.y) / hd * speed;
      }
      if (isWater(a.x, a.y)) { a.vx *= -1; a.vy *= -1; a.x += a.vx * dt * 3; a.y += a.vy * dt * 3; }
    };
    this.scatter.sheep.forEach((a) => wanderAnimal(a, 34, 120));
    this.scatter.deer.forEach((a) => wanderAnimal(a, 62, 190));
    for (const boat of this.boats) {
      boat.phase += dt * 0.05;
      boat.x += Math.cos(boat.phase) * 9 * dt;
      boat.y += Math.sin(boat.phase * 1.3) * 7 * dt;
      boat.angle += Math.sin(this.time * 0.2 + boat.phase) * 0.02 * dt;
    }
  }

  updatePickupsAndPlaces() {
    for (const shard of this.shards) {
      if (shard.taken) continue;
      if (dist(this.focusX(), this.focusY(), shard.x, shard.y) < 52) {
        shard.taken = true;
        this.shardsTaken++;
        this.coins += 10;
        this.audio.pickup();
        this.burst(shard.x, shard.y - 30, ['#7fe3e0', '#ffffff', PAL.gold], 22, 180);
        const q = this.quests.current();
        if (q && q.kind === 'collect') {
          this.quests.collected = Math.min(this.shardsTaken, q.need);
          this.showToast(`★ Starshard ${this.quests.collected} of ${q.need}`,
            this.quests.collected >= q.need ? 'The shards chime together!' : 'Keep gathering in the grove.');
        } else {
          this.showToast(`★ Starshard found (${this.shardsTaken}/12)`, '+10 coins. It hums a tiny tune.');
        }
      }
    }
    for (const lm of LANDMARKS) {
      if (this.discovered.has(lm.id)) continue;
      if (dist(this.focusX(), this.focusY(), lm.x, lm.y) < lm.r) {
        this.discovered.add(lm.id);
        this.coins += 15;
        this.audio.discover();
        this.showBanner(lm.name, `${lm.blurb}  (+15 coins)`);
        this.announce(`Discovered ${lm.name}.`);
      }
    }
  }

  updatePrompt() {
    if (this.phase !== 'playing' || this.mapOpen) { this.prompt = null; return; }
    const q = this.quests.current();
    if (this.driving) { this.prompt = 'E — step out of the runabout'; return; }
    if (q && q.kind === 'beacon' && this.distanceTo(q.target) < 165 && !this.beaconLit) {
      this.prompt = 'E — light the Sunspire Beacon ☀';
      return;
    }
    const npc = this.nearestNpc();
    if (npc) { this.prompt = `E — talk to ${npc.name}`; return; }
    if (dist(this.player.x, this.player.y, this.cart.x, this.cart.y) < 112) {
      this.prompt = 'E — ride the brass runabout ⚙';
      return;
    }
    this.prompt = null;
  }

  update(dt) {
    if (this.phase !== 'playing') {
      this.time += dt * 0.35;             // title world breathes slowly
      this.updatePeopleAndAnimals(dt * 0.35);
      return;
    }
    this.time += dt;
    this.clock = (this.clock + dt / DAY_LENGTH) % 1;
    this.routeTimer -= dt;
    if (!this.mapOpen) {
      if (this.driving) this.updateCart(dt);
      else { this.updatePlayer(dt); this.updateCart(dt); }
      this.updatePeopleAndAnimals(dt);
      this.updatePickupsAndPlaces();
      const q = this.quests.current();
      if (q && q.kind === 'collect') {
        this.quests.collected = Math.min(this.shardsTaken, q.need);
      }
      this.completeQuest(this.quests.tryComplete(this));
    }
    this.updatePrompt();
    this.updateRoute();
    // Camera follows the courier (or cart), leaning toward the mouse.
    const lookX = clamp((this.mouse.x - canvas.width / 2) * 0.16, -130, 130);
    const lookY = clamp((this.mouse.y - canvas.height / 2) * 0.14, -90, 90);
    const targetZoom = this.victory ? 0.8 : this.driving ? 0.84 : 0.98;
    this.camera.zoom += (targetZoom - this.camera.zoom) * Math.min(1, dt * 2.4);
    const tx = this.focusX() + lookX, ty = this.focusY() - 40 + lookY;
    const ease = Math.min(1, dt * 4.2);
    this.camera.x += (tx - this.camera.x) * ease;
    this.camera.y += (ty - this.camera.y) * ease;
    const vw = canvas.width / this.camera.zoom, vh = canvas.height / this.camera.zoom;
    this.camera.x = clamp(this.camera.x, vw / 2 - 260, WORLD_W - vw / 2 + 260);
    this.camera.y = clamp(this.camera.y, vh / 2 - 320, WORLD_H - vh / 2 + 160);
    // Particles and timed overlays.
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.gravity ?? 120) * dt;
      p.vx *= 0.985;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const key of ['toast', 'banner', 'dialogue']) {
      if (this[key]) {
        this[key].age += dt;
        if (this[key].age > this[key].life) this[key] = null;
      }
    }
    if (this.victoryTimer > 0) {
      this.victoryTimer -= dt;
      if (this.victoryTimer <= 0) this.victory = true;
    }
    this.audio.update(dt, this.driving, Math.abs(this.cart.speed) / CART_MAX_SPEED);
  }

  draw() {
    const w = canvas.width, h = canvas.height;
    this.renderer.draw(ctx, this, w, h);
    this.buttons = [];
    if (this.phase === 'title') {
      this.buttons = drawTitle(ctx, this, w, h);
      drawMinimap(ctx, this, this.terrain, w);
      return;
    }
    if (this.mapOpen) {
      drawFullMap(ctx, this, this.terrain, w, h);
      if (this.phase === 'paused') drawPause(ctx, w, h);
      return;
    }
    drawQuestCard(ctx, this);
    if (!this.victory) {
      drawCompass(ctx, this, w);
      drawMinimap(ctx, this, this.terrain, w);
    }
    drawStats(ctx, this, h);
    if (this.driving && !this.victory) drawSpeedometer(ctx, this, w, h);
    else if (!this.victory) drawControlsHint(ctx, this, w, h);
    drawBanner(ctx, this, w);
    drawToast(ctx, this, w);
    drawDialogue(ctx, this, w, h);
    drawPrompt(ctx, this, w, h);
    if (this.victory) this.buttons = drawVictory(ctx, this, w, h);
    if (this.phase === 'paused') drawPause(ctx, w, h);
  }

  state() {
    const q = this.quests.current();
    return {
      phase: this.phase, mapOpen: this.mapOpen, victory: this.victory,
      player: { x: Math.round(this.player.x), y: Math.round(this.player.y) },
      cart: { x: Math.round(this.cart.x), y: Math.round(this.cart.y),
        speed: Math.round(this.cart.speed) },
      driving: this.driving, coins: this.coins, shards: this.shardsTaken,
      discovered: [...this.discovered], beaconLit: this.beaconLit,
      quest: q ? q.id : null, questIndex: this.quests.index,
      carryingParcel: this.carryingParcel, clock: Number(this.clock.toFixed(3)),
      routePoints: this.route ? this.route.length : 0,
    };
  }
}

const game = new Game();

// ---- Demo poses for screenshots (?shot=cover|map|drive|beacon|title) ----
function placeNpc(id, x, y, facing = 1) {
  const npc = game.npcs.find((n) => n.id === id);
  if (npc) { npc.x = x; npc.y = y; npc.tx = x; npc.ty = y; npc.facing = facing; npc.moving = false; }
}

function demoPose(name) {
  game.frozen = true;
  game.time = 12.4;
  if (name === 'title') {
    game.phase = 'title';
    game.clock = 0.37;
    game.player.x = 820; game.player.y = 1905;
    game.camera = { x: 900, y: 1740, zoom: 0.94 };
    placeNpc('poppy', 905, 1815, -1);
    placeNpc('marta', 690, 1760, 1);
    placeNpc('pip', 745, 1865, 1);
    return;
  }
  game.phase = 'playing';
  if (name === 'cover') {
    game.clock = 0.365;
    game.quests.index = 1;                        // delivering the Sunparcel
    game.carryingParcel = true;
    game.coins = 25;
    game.discovered = new Set(['village']);
    game.player.x = 812; game.player.y = 1945;
    game.player.angle = -Math.PI / 2; game.player.facing = 1;
    game.player.moving = true; game.player.walkPhase = 2.2;
    game.cart.x = 902; game.cart.y = 2038; game.cart.angle = 0.18;
    game.camera = { x: 828, y: 1752, zoom: 0.92 };
    game.mouse = { x: 640, y: 360 };
    placeNpc('poppy', 888, 1868, -1);
    placeNpc('marta', 688, 1772, 1);
    placeNpc('pip', 728, 1895, 1);
    game.updateRoute(true);
    game.showBanner('Brindleford Village', 'Willowmere Vale — The Lantern Road');
    game.banner.age = 0.6;
  } else if (name === 'map') {
    game.clock = 0.43;
    game.quests.index = 3;                        // the long road east
    game.coins = 165; game.shardsTaken = 6;
    game.shards.forEach((s, i) => { s.taken = i < 6; });
    game.discovered = new Set(['village', 'windmill', 'grove', 'emberwood', 'lake']);
    game.driving = true; game.cart.driver = true; game.droveHere = true;
    game.cart.x = 1545; game.cart.y = 1408; game.cart.angle = -0.12; game.cart.speed = 0;
    game.player.x = game.cart.x; game.player.y = game.cart.y;
    game.camera = { x: 1545, y: 1380, zoom: 0.84 };
    game.mapOpen = true;
    game.updateRoute(true);
  } else if (name === 'drive') {
    game.clock = 0.56;
    game.quests.index = 3;
    game.coins = 165; game.shardsTaken = 6;
    game.shards.forEach((s, i) => { s.taken = i < 6; });
    game.discovered = new Set(['village', 'windmill', 'grove', 'emberwood', 'lake']);
    game.driving = true; game.cart.driver = true; game.droveHere = true;
    game.cart.x = 2092; game.cart.y = 1342; game.cart.angle = -0.16; game.cart.speed = 438;
    game.player.x = game.cart.x; game.player.y = game.cart.y;
    game.camera = { x: 2262, y: 1252, zoom: 0.82 };
    game.mouse = { x: 640, y: 360 };
    placeNpc('tam', 2288, 1212, 1);
    const rng = makeRng(99);
    for (let i = 0; i < 16; i++) {
      game.particles.push({
        x: 2092 - Math.cos(-0.16) * (52 + i * 17) + (rng() - 0.5) * 26,
        y: 1342 - Math.sin(-0.16) * (52 + i * 17) + 14 + (rng() - 0.5) * 14,
        vx: 0, vy: -14, age: i * 0.05, life: 1.1, size: 9 + i * 1.5,
        color: 'rgba(232,211,162,0.5)', shape: 'dot', grow: true, gravity: -20,
      });
    }
    game.updateRoute(true);
  } else if (name === 'beacon') {
    game.clock = 0.792;
    game.quests.index = QUESTS.length;
    game.quests.finished = true;
    game.beaconLit = true;
    game.victory = true;
    game.coins = 385; game.shardsTaken = 9;
    game.shards.forEach((s, i) => { s.taken = i < 9; });
    game.discovered = new Set(LANDMARKS.map((l) => l.id));
    game.player.x = 3062; game.player.y = 545;
    game.player.angle = -Math.PI / 2; game.player.facing = -1;
    game.cart.x = 2978; game.cart.y = 618; game.cart.angle = -0.9;
    game.camera = { x: 2990, y: 670, zoom: 0.64 };
    placeNpc('sella', 3008, 532, 1);
    game.fireworks(2830, 660);
    game.particles.forEach((p) => {
      p.age = 0.45;
      p.x += p.vx * 0.45;
      p.y += p.vy * 0.45 + 30;
    });
    game.route = null;
  }
}

// ---- Input ----
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'sprint', ShiftRight: 'sprint', Space: 'brake',
};

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  game.audio.ensure();
  if (KEYMAP[e.code]) game.keys.add(KEYMAP[e.code]);
  if (e.repeat) return;
  if (e.code === 'Enter') {
    if (game.phase === 'title') game.start();
    else if (game.victory) game.victory = false;
  } else if (e.code === 'KeyE') {
    if (game.phase === 'title') game.start();
    else game.interact();
  } else if (e.code === 'KeyM') {
    if (game.phase === 'playing') game.mapOpen = !game.mapOpen;
  } else if (e.code === 'KeyP' || e.code === 'Escape') {
    if (game.mapOpen) game.mapOpen = false;
    else if (game.phase === 'playing') game.phase = 'paused';
    else if (game.phase === 'paused') game.phase = 'playing';
  } else if (e.code === 'KeyR' && game.phase !== 'title') {
    const phase = game.phase;
    game.reset();
    game.phase = phase === 'paused' ? 'playing' : phase;
    game.showToast('A new morning in the vale', 'The Lantern Road begins again.');
  } else if (e.code === 'KeyN') {
    const muted = game.audio.toggleMute();
    game.showToast(muted ? 'Sound off' : 'Sound on');
  }
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) game.keys.delete(KEYMAP[e.code]);
});
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  game.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
  game.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
});
canvas.addEventListener('click', (e) => {
  game.audio.ensure();
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
  const my = (e.clientY - rect.top) * (canvas.height / rect.height);
  for (const b of game.buttons) {
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
      if (b.action === 'start') game.start();
      if (b.action === 'explore') game.victory = false;
      return;
    }
  }
  if (game.phase === 'playing' && !game.mapOpen) game.interact();
});

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const shot = new URLSearchParams(location.search).get('shot');
if (shot) demoPose(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) game.update(dt);
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for headless playtests (movement, vehicle, tasks, map).
window.__vale = {
  game,
  start: () => game.start(),
  state: () => game.state(),
  step: (seconds, keys = []) => {
    game.keys = new Set(keys);
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i++) game.update(1 / 60);
    game.keys = new Set();
    return game.state();
  },
  teleport: (x, y) => {
    if (game.driving) { game.cart.x = x; game.cart.y = y; }
    game.player.x = x; game.player.y = y;
    game.camera.x = x; game.camera.y = y;
    game.updateRoute(true);
    return game.state();
  },
  interact: () => { game.interact(); return game.state(); },
  toggleMap: () => { game.mapOpen = !game.mapOpen; return game.state(); },
};
