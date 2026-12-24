// Willowmere Vale — The Lantern Road. Game state, input and the loop.
import {
  WORLD, WALK_SPEED, SPRINT_SPEED, CART_MAX_SPEED, CART_OFFROAD_SPEED,
  CART_ACCEL, DAY_LENGTH, START_CLOCK, TAU, clamp, lerp, angleLerp,
} from './config.js';
import {
  LANDMARKS, LAKE, RIVER, BRIDGE, DOCK, NPCS, SHARDS,
  isWater, roadDist, findRoute, routeLength, buildScatter, buildColliders, segmentDist,
} from './world.js';
import { QuestLog } from './quests.js';
import { Renderer } from './render.js';
import * as HUD from './hud.js';
import { ValeAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const view = { width: 1280, height: 720 };

class Game {
  constructor() {
    this.scatter = buildScatter();
    this.colliders = buildColliders(this.scatter);
    this.renderer = new Renderer(this.scatter);
    this.audio = new ValeAudio();
    this.keys = new Set();
    this.mouse = { x: 640, y: 360, down: false };
    this.buttons = {};
    this.reset();
  }

  reset() {
    this.phase = 'title'; // title | playing | paused
    this.time = 0;
    this.clock = START_CLOCK;
    this.player = { x: 820, y: 1965, angle: -Math.PI / 2, facing: 1, phase: 0, moving: false, speed: 0 };
    // Parked facing east on the road — a north-east heading hits the smithy.
    this.cart = { x: 985, y: 1935, angle: -0.08, speed: 0 };
    this.driving = false;
    this.droveHere = false;
    this.stamina = 1;
    this.coins = 0;
    this.carryingParcel = false;
    this.beaconLit = false;
    this.victory = false;
    this.victoryTimer = 0;
    this.quests = new QuestLog();
    this.shards = SHARDS.map((s) => ({ ...s, taken: false }));
    this.shardsTaken = 0;
    this.discovered = new Set(['village']);
    this.npcs = NPCS.map((n) => ({
      ...n, homeX: n.x, homeY: n.y, facing: 1, phase: Math.random() * 6,
      moving: false, wanderTimer: Math.random() * 3, tx: n.x, ty: n.y, lineIndex: 0,
    }));
    this.sheep = this.scatter.sheep.map((s) => ({ ...s }));
    this.deer = this.scatter.deer.map((d) => ({ ...d }));
    this.boats = [
      { x: 1880, y: 1780, phase: 0.4, hull: '#c94f43', sail: '#f4b942', drift: 0.011 },
      { x: 2240, y: 1980, phase: 2.2, hull: '#14666e', sail: '#ef6f5c', drift: -0.009 },
      { x: 2050, y: 1640, phase: 4.1, hull: '#7a6aa8', sail: '#fff6df', drift: 0.007 },
    ];
    this.particles = [];
    this.toast = null;
    this.banner = null;
    this.dialogue = null;
    this.prompt = null;
    this.mapOpen = false;
    this.camera = { x: 830, y: 1780, zoom: 0.92 };
    this.route = [];
    this.routeDistance = 0;
    this.routeTimer = 0;
    this.stepTimer = 0;
    this.updateRoute(true);
  }

  get focus() {
    return this.driving ? this.cart : this.player;
  }

  // 0 in full day, 1 in full night.
  get darkness() {
    const c = this.clock;
    if (c > 0.3 && c < 0.72) return 0;
    if (c >= 0.72 && c < 0.84) return (c - 0.72) / 0.12;
    if (c >= 0.84 || c < 0.2) return 1;
    return 1 - (c - 0.2) / 0.1;
  }

  get sunsetGlow() {
    const d = Math.min(Math.abs(this.clock - 0.76), Math.abs(this.clock - 0.27));
    return clamp(1 - d / 0.07, 0, 1);
  }

  start() {
    if (this.phase === 'playing') return;
    this.phase = 'playing';
    this.audio.ensure();
    this.announce('Brindleford Village', 'Willowmere Vale — The Lantern Road');
    this.toastMessage('✉  The Sunparcel', 'Elder Poppy is waiting by the fountain. Follow the golden route.');
    if (statusEl) statusEl.textContent = 'Playing Willowmere Vale. Talk to Elder Poppy.';
  }

  announce(title, body) {
    this.banner = { title, body, age: 0, life: 3.6 };
  }

  toastMessage(title, body = '') {
    this.toast = { title, body, age: 0, life: 4.2 };
  }

  distanceTo(x, y) {
    return Math.hypot(this.focus.x - x, this.focus.y - y);
  }

  updateRoute(force = false) {
    if (!force && this.routeTimer > 0) return;
    this.routeTimer = 0.45;
    const quest = this.quests.current;
    if (!quest) {
      this.route = [];
      this.routeDistance = 0;
      return;
    }
    this.route = findRoute(this.focus.x, this.focus.y, quest.target.x, quest.target.y);
    this.routeDistance = routeLength(this.route);
  }

  burst(x, y, colors, count = 26, speed = 190) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const v = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
        age: 0, life: 0.8 + Math.random() * 0.7, size: 5 + Math.random() * 6,
        color: colors[i % colors.length], shape: 'rect', rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 12, gravity: 300,
      });
    }
  }

  dust(x, y, count = 2) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 26, y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 40, vy: -18 - Math.random() * 26,
        age: 0, life: 0.7 + Math.random() * 0.6, size: 9 + Math.random() * 10,
        color: '#d9c39c', shape: 'circle', grow: true, alpha: 0.5, gravity: -14,
      });
    }
  }

  fireworks(x, y) {
    const palettes = [
      ['#f4b942', '#ef6f5c', '#fff3b0'], ['#7fd4e8', '#7a6aa8', '#fff6df'],
      ['#63b45e', '#f4b942', '#ef6f5c'], ['#ff9ecb', '#fff3b0', '#7fd4e8'],
    ];
    palettes.forEach((colors, i) => {
      const cx = x + (i - 1.5) * 150;
      const cy = y - 160 - (i % 2) * 90;
      for (let j = 0; j < 42; j++) {
        const a = (j / 42) * TAU + Math.random() * 0.12;
        const v = 150 + Math.random() * 130;
        this.particles.push({
          x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          age: 0, life: 1.3 + Math.random() * 0.6, size: 4.5,
          color: colors[j % colors.length], shape: 'circle', gravity: 120,
        });
      }
    });
  }

  completeQuest(done) {
    if (!done) return;
    if (done.reward > 0) {
      this.coins += done.reward;
      this.audio.coin();
    }
    if (done.id === 'parcel') this.carryingParcel = true;
    if (done.id === 'deliver') this.carryingParcel = false;
    const next = this.quests.current;
    this.audio.questDone();
    this.burst(this.focus.x, this.focus.y - 50, ['#f4b942', '#ef6f5c', '#63b45e', '#fff3b0'], 34);
    if (next) {
      this.toastMessage(`${done.icon}  Task complete: ${done.title}`, `Next — ${next.title}: ${next.objective}`);
    }
    this.updateRoute(true);
  }

  nearestNpc(maxDist = 92) {
    let best = null, bestD = maxDist;
    for (const npc of this.npcs) {
      const d = Math.hypot(npc.x - this.player.x, npc.y - this.player.y);
      if (d < bestD) { bestD = d; best = npc; }
    }
    return best;
  }

  interact() {
    if (this.phase !== 'playing') return;
    this.audio.ensure();
    if (this.driving) {
      this.driving = false;
      this.player.x = this.cart.x + Math.cos(this.cart.angle + Math.PI / 2) * 52;
      this.player.y = this.cart.y + Math.sin(this.cart.angle + Math.PI / 2) * 52;
      this.player.angle = this.cart.angle;
      this.resolveCollisions(this.player, 18);
      this.audio.door();
      return;
    }
    const quest = this.quests.current;
    if (quest && quest.kind === 'beacon' && this.distanceTo(3120, 430) <= 165) {
      this.lightBeacon();
      return;
    }
    const npc = this.nearestNpc();
    if (npc) {
      const line = npc.lines[npc.lineIndex % npc.lines.length];
      npc.lineIndex += 1;
      npc.facing = this.player.x >= npc.x ? 1 : -1;
      this.dialogue = { name: npc.name, line, color: npc.cloak, age: 0, life: 5 };
      this.audio.talk();
      const done = this.quests.completeByTalk(npc.name);
      if (done) this.completeQuest(done);
      return;
    }
    if (Math.hypot(this.cart.x - this.player.x, this.cart.y - this.player.y) < 96) {
      this.driving = true;
      this.dialogue = null;
      this.audio.door();
      this.toastMessage('⚙  Brass Runabout', 'W to drive, A/D to steer, Space to brake. Roads are faster than meadows.');
    }
  }

  lightBeacon() {
    const done = this.quests.completeBeacon();
    this.beaconLit = true;
    if (this.clock < 0.762 || this.clock > 0.95) this.clock = 0.792;
    this.audio.beacon();
    this.fireworks(3120, 430);
    this.burst(3120, 300, ['#f4b942', '#fff3b0', '#ef6f5c'], 46, 260);
    this.announce('☀  The Sunspire is lit', 'Every lantern on the road answers');
    this.victoryTimer = 1.4;
    if (done) {
      this.coins += done.reward;
      this.audio.coin();
    }
    this.updateRoute(true);
    if (statusEl) statusEl.textContent = 'The Sunspire Beacon is lit. You win.';
  }

  // Circle colliders plus water. Deep lake water slides the body out to
  // the shore ellipse (a step-search alone cannot escape the centre);
  // the river is shallow, so a short search finds the bank. The bridge
  // and dock are exempt from water.
  resolveCollisions(body, radius) {
    body.x = clamp(body.x, 70, WORLD.w - 70);
    body.y = clamp(body.y, 185, WORLD.h - 60);
    for (const c of this.colliders) {
      const dx = body.x - c.x, dy = body.y - c.y;
      const d = Math.hypot(dx, dy);
      const min = c.r + radius;
      if (d > 0.01 && d < min) {
        body.x = c.x + (dx / d) * min;
        body.y = c.y + (dy / d) * min;
        body.hit = true;
      }
    }
    const onBridge = Math.hypot(body.x - BRIDGE.x, body.y - BRIDGE.y) < 128;
    const onDock = Math.hypot(body.x - DOCK.x, body.y - DOCK.y) < 105;
    if (!onBridge && !onDock && isWater(body.x, body.y)) {
      const ex = (body.x - LAKE.x) / LAKE.rx;
      const ey = (body.y - LAKE.y) / LAKE.ry;
      const e = ex * ex + ey * ey;
      if (e < 1) {
        const scale = e > 0.0001 ? 1.02 / Math.sqrt(e) : 0;
        if (scale > 0) {
          body.x = LAKE.x + (body.x - LAKE.x) * scale;
          body.y = LAKE.y + (body.y - LAKE.y) * scale;
        } else {
          body.x = LAKE.x;
          body.y = LAKE.y - LAKE.ry * 1.02;
        }
        body.hit = true;
      } else {
        // River: step outward in widening rings until dry land.
        outer: for (let r = 14; r <= 150; r += 14) {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * TAU;
            const nx = body.x + Math.cos(a) * r;
            const ny = body.y + Math.sin(a) * r;
            if (!isWater(nx, ny)) {
              body.x = nx; body.y = ny; body.hit = true;
              break outer;
            }
          }
        }
      }
    }
    body.x = clamp(body.x, 70, WORLD.w - 70);
    body.y = clamp(body.y, 185, WORLD.h - 60);
  }

  updatePlayer(dt) {
    const p = this.player;
    let mx = 0, my = 0;
    if (this.keys.has('left')) mx -= 1;
    if (this.keys.has('right')) mx += 1;
    if (this.keys.has('up')) my -= 1;
    if (this.keys.has('down')) my += 1;
    const len = Math.hypot(mx, my);
    p.moving = len > 0;
    const wantSprint = this.keys.has('sprint') && this.stamina > 0.02;
    if (p.moving) {
      mx /= len; my /= len;
      const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
      p.speed = speed;
      p.angle = Math.atan2(my, mx);
      if (Math.abs(mx) > 0.1) p.facing = mx > 0 ? 1 : -1;
      p.x += mx * speed * dt;
      p.y += my * speed * dt;
      p.phase += dt * (wantSprint ? 13 : 9.5);
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = wantSprint ? 0.26 : 0.36;
        this.audio.step(wantSprint);
        if (wantSprint) this.dust(p.x, p.y + 4, 1);
      }
      if (wantSprint) this.stamina = clamp(this.stamina - 0.24 * dt, 0, 1);
    } else {
      p.speed = 0;
      p.phase += dt * 2;
    }
    if (!wantSprint) this.stamina = clamp(this.stamina + 0.16 * dt, 0, 1);
    p.hit = false;
    this.resolveCollisions(p, 18);
  }

  updateCart(dt) {
    const cart = this.cart;
    const offRoad = roadDist(cart.x, cart.y) > 58;
    const maxSpeed = offRoad ? CART_OFFROAD_SPEED : CART_MAX_SPEED;
    if (this.keys.has('up')) cart.speed += CART_ACCEL * dt;
    else if (this.keys.has('down')) cart.speed -= CART_ACCEL * 0.8 * dt;
    else cart.speed -= cart.speed * Math.min(1, 0.55 * dt);
    if (this.keys.has('brake')) {
      const dec = 520 * dt;
      cart.speed = Math.abs(cart.speed) <= dec ? 0 : cart.speed - Math.sign(cart.speed) * dec;
    }
    cart.speed = clamp(cart.speed, -190, maxSpeed);
    if (Math.abs(cart.speed) < 2 && !this.keys.has('up') && !this.keys.has('down')) cart.speed = 0;
    const steer = (this.keys.has('left') ? -1 : 0) + (this.keys.has('right') ? 1 : 0);
    if (steer !== 0 && Math.abs(cart.speed) > 4) {
      const authority = clamp(Math.abs(cart.speed) / 300, 0.25, 1.15);
      cart.angle += steer * 1.65 * authority * Math.sign(cart.speed) * dt;
    }
    cart.x += Math.cos(cart.angle) * cart.speed * dt;
    cart.y += Math.sin(cart.angle) * cart.speed * dt;
    if (Math.abs(cart.speed) > 120) this.droveHere = true;
    if (Math.abs(cart.speed) > 90 && (offRoad || Math.abs(cart.speed) > 380)) {
      this.dust(cart.x - Math.cos(cart.angle) * 48, cart.y - Math.sin(cart.angle) * 48, 2);
    }
    cart.hit = false;
    const beforeSpeed = cart.speed;
    this.resolveCollisions(cart, 34);
    if (cart.hit && Math.abs(beforeSpeed) > 130) {
      cart.speed = beforeSpeed * 0.35;
      this.audio.bump();
      this.dust(cart.x, cart.y, 5);
    }
    this.player.x = cart.x;
    this.player.y = cart.y;
    this.player.angle = cart.angle;
  }

  updatePeopleAndAnimals(dt) {
    for (const npc of this.npcs) {
      npc.wanderTimer -= dt;
      if (npc.wanderTimer <= 0) {
        npc.wanderTimer = 2.5 + Math.random() * 4;
        npc.tx = npc.homeX + (Math.random() - 0.5) * 150;
        npc.ty = npc.homeY + (Math.random() - 0.5) * 110;
      }
      const dx = npc.tx - npc.x, dy = npc.ty - npc.y;
      const d = Math.hypot(dx, dy);
      npc.moving = d > 8;
      if (npc.moving) {
        npc.x += (dx / d) * 52 * dt;
        npc.y += (dy / d) * 52 * dt;
        npc.facing = dx >= 0 ? 1 : -1;
        npc.phase += dt * 8;
      } else npc.phase += dt * 2;
    }
    const flee = (animal, radius, speed) => {
      const dx = animal.x - this.focus.x, dy = animal.y - this.focus.y;
      const d = Math.hypot(dx, dy);
      if (d < radius && d > 1) {
        animal.vx += (dx / d) * speed * dt * 3.2;
        animal.vy += (dy / d) * speed * dt * 3.2;
      }
      animal.vx *= Math.pow(0.12, dt);
      animal.vy *= Math.pow(0.12, dt);
      animal.x += animal.vx * dt;
      animal.y += animal.vy * dt;
      if (Math.hypot(animal.vx, animal.vy) > 6) animal.angle = Math.atan2(animal.vy, animal.vx);
      animal.x = clamp(animal.x, 90, WORLD.w - 90);
      animal.y = clamp(animal.y, 230, WORLD.h - 80);
      if (isWater(animal.x, animal.y)) {
        animal.x -= animal.vx * dt * 2;
        animal.y -= animal.vy * dt * 2;
      }
    };
    for (const s of this.sheep) flee(s, 150, 95);
    for (const d of this.deer) flee(d, 230, 210);
    for (const boat of this.boats) {
      const a = this.time * boat.drift + boat.phase;
      boat.x += Math.cos(a) * 7 * dt;
      boat.y += Math.sin(a * 1.3) * 5 * dt;
      const ex = (boat.x - LAKE.x) / (LAKE.rx * 0.78);
      const ey = (boat.y - LAKE.y) / (LAKE.ry * 0.78);
      if (ex * ex + ey * ey > 1) {
        boat.x = LAKE.x + ex * LAKE.rx * 0.78;
        boat.y = LAKE.y + ey * LAKE.ry * 0.78;
      }
    }
  }

  updatePickupsAndPlaces() {
    for (const shard of this.shards) {
      if (shard.taken) continue;
      if (Math.hypot(shard.x - this.focus.x, shard.y - this.focus.y) < 46) {
        shard.taken = true;
        this.shardsTaken += 1;
        this.coins += 10;
        this.audio.pickup();
        this.audio.coin();
        this.burst(shard.x, shard.y - 26, ['#ffe9a8', '#f4b942', '#fff6df'], 16, 130);
        this.toastMessage('★  Starshard gathered', `${this.shardsTaken} of ${this.shards.length} in the vale  •  +10 coins`);
      }
    }
    for (const lm of LANDMARKS) {
      if (this.discovered.has(lm.id)) continue;
      if (Math.hypot(lm.x - this.focus.x, lm.y - this.focus.y) < lm.radius) {
        this.discovered.add(lm.id);
        this.coins += 15;
        this.audio.discover();
        this.announce(`${lm.icon}  ${lm.name}`, 'Discovered  •  +15 coins');
      }
    }
  }

  updatePrompt() {
    this.prompt = null;
    if (this.phase !== 'playing' || this.mapOpen) return;
    if (this.driving) {
      this.prompt = 'Step out of the runabout';
      return;
    }
    const quest = this.quests.current;
    if (quest && quest.kind === 'beacon' && this.distanceTo(3120, 430) <= 165) {
      this.prompt = 'Light the Sunspire Beacon';
      return;
    }
    const npc = this.nearestNpc();
    if (npc) {
      this.prompt = `Talk to ${npc.name}`;
      return;
    }
    if (Math.hypot(this.cart.x - this.player.x, this.cart.y - this.player.y) < 96) {
      this.prompt = 'Ride the brass runabout';
    }
  }

  update(dt) {
    this.time += dt;
    if (this.phase === 'playing') {
      this.clock = (this.clock + dt / DAY_LENGTH) % 1;
      if (!this.mapOpen) {
        if (this.driving) this.updateCart(dt);
        else this.updatePlayer(dt);
        this.updatePeopleAndAnimals(dt);
        this.updatePickupsAndPlaces();
      }
      // Collect progress mirrors total shards, so gathering early can
      // never soft-lock the chain.
      this.quests.collected = Math.min(this.shardsTaken, 5);
      const done = this.quests.tryComplete(this);
      if (done) this.completeQuest(done);
      if (this.victoryTimer > 0) {
        this.victoryTimer -= dt;
        if (this.victoryTimer <= 0) this.victory = true;
      }
      this.routeTimer -= dt;
      this.updateRoute();
      this.updatePrompt();
      this.audio.update(dt, this.darkness, this.driving, Math.abs(this.cart.speed) / CART_MAX_SPEED);
    }
    // Timers and particles run in every phase so banners fade on title.
    if (this.toast) {
      this.toast.age += dt;
      if (this.toast.age > this.toast.life) this.toast = null;
    }
    if (this.banner) {
      this.banner.age += dt;
      if (this.banner.age > this.banner.life) this.banner = null;
    }
    if (this.dialogue) {
      this.dialogue.age += dt;
      if (this.dialogue.age > this.dialogue.life) this.dialogue = null;
    }
    for (const p of this.particles) {
      p.age += dt;
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.vr) p.rot += p.vr * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    // Camera follows the focus with a gentle mouse lean.
    const leanX = this.phase === 'playing' ? clamp((this.mouse.x / view.width - 0.5) * 2, -1, 1) * 130 : 0;
    const leanY = this.phase === 'playing' ? clamp((this.mouse.y / view.height - 0.5) * 2, -1, 1) * 90 : 0;
    const targetX = this.phase === 'title' ? 830 : this.focus.x + leanX;
    const targetY = this.phase === 'title' ? 1760 : this.focus.y + leanY;
    const targetZoom = this.phase === 'title' ? 0.92 : this.victory ? 0.8 : this.driving ? 0.84 : 0.98;
    const k = 1 - Math.pow(0.0018, dt);
    this.camera.x = lerp(this.camera.x, targetX, k);
    this.camera.y = lerp(this.camera.y, targetY, k);
    this.camera.zoom = lerp(this.camera.zoom, targetZoom, 1 - Math.pow(0.01, dt));
    const halfW = view.width / 2 / this.camera.zoom;
    const halfH = view.height / 2 / this.camera.zoom;
    this.camera.x = clamp(this.camera.x, Math.min(halfW, WORLD.w / 2), Math.max(WORLD.w - halfW, WORLD.w / 2));
    this.camera.y = clamp(this.camera.y, Math.min(halfH, WORLD.h / 2), Math.max(WORLD.h - halfH, WORLD.h / 2));
  }

  draw() {
    this.renderer.draw(ctx, this, view);
    if (this.phase === 'title') {
      this.buttons = HUD.drawTitle(ctx, this, view);
      HUD.drawMinimap(ctx, this, view);
      return;
    }
    if (this.mapOpen) {
      // The full map replaces the rest of the HUD.
      HUD.drawFullMap(ctx, this, view);
      return;
    }
    HUD.drawQuestCard(ctx, this);
    HUD.drawCompass(ctx, this, view.width / 2);
    HUD.drawMinimap(ctx, this, view);
    HUD.drawStats(ctx, this, view);
    if (this.driving) HUD.drawSpeedometer(ctx, this, view);
    else HUD.drawControlsHint(ctx, this, view);
    HUD.drawBanner(ctx, this, view);
    HUD.drawToast(ctx, this, view);
    HUD.drawDialogue(ctx, this, view);
    HUD.drawPrompt(ctx, this, view);
    if (this.victory) this.buttons = HUD.drawVictory(ctx, this, view);
    if (this.phase === 'paused') HUD.drawPause(ctx, this, view);
  }

  state() {
    const quest = this.quests.current;
    return {
      phase: this.phase,
      quest: quest ? quest.id : null,
      questIndex: this.quests.index,
      coins: this.coins,
      shards: this.shardsTaken,
      carryingParcel: this.carryingParcel,
      driving: this.driving,
      beaconLit: this.beaconLit,
      victory: this.victory,
      mapOpen: this.mapOpen,
      discovered: [...this.discovered],
      routePoints: this.route.length,
      clock: this.clock,
      player: { x: Math.round(this.player.x), y: Math.round(this.player.y) },
      cart: { x: Math.round(this.cart.x), y: Math.round(this.cart.y), speed: Math.round(this.cart.speed) },
    };
  }
}

const game = new Game();

// Frozen demo poses for screenshots (?shot=cover|map|drive|beacon|title).
function placeNpc(name, x, y, facing = 1) {
  const npc = game.npcs.find((n) => n.name === name);
  if (!npc) return;
  npc.x = x; npc.y = y; npc.homeX = x; npc.homeY = y;
  npc.tx = x; npc.ty = y; npc.facing = facing; npc.moving = false;
}

function demoPose(name) {
  game.time = 12.4;
  if (name === 'title') return;
  game.phase = 'playing';
  game.banner = null;
  game.toast = null;
  game.dialogue = null;
  if (name === 'cover') {
    game.clock = 0.365;
    game.quests.index = 1;
    game.carryingParcel = true;
    game.coins = 25;
    game.discovered = new Set(['village']);
    game.player.x = 812; game.player.y = 1945;
    game.player.angle = -Math.PI / 2; game.player.facing = 1;
    game.player.moving = true; game.player.phase = 2.2;
    game.cart.x = 902; game.cart.y = 2038; game.cart.angle = 0.18; game.cart.speed = 0;
    game.camera = { x: 828, y: 1752, zoom: 0.92 };
    placeNpc('Elder Poppy', 888, 1868, -1);
    placeNpc('Marta the Baker', 688, 1772, 1);
    placeNpc('Pip', 728, 1895, 1);
    game.banner = { title: 'Brindleford Village', body: 'Willowmere Vale — The Lantern Road', age: 0.6, life: 3.6 };
  } else if (name === 'map') {
    game.clock = 0.43;
    game.quests.index = 3;
    game.coins = 165;
    game.shardsTaken = 6;
    game.shards.forEach((s, i) => { s.taken = i < 6; });
    game.discovered = new Set(['village', 'windmill', 'grove', 'emberwood', 'lake']);
    game.driving = true;
    game.cart.x = 1545; game.cart.y = 1408; game.cart.angle = 0.06; game.cart.speed = 320;
    game.player.x = game.cart.x; game.player.y = game.cart.y;
    game.camera = { x: 1545, y: 1408, zoom: 0.84 };
    game.mapOpen = true;
  } else if (name === 'drive') {
    game.clock = 0.56;
    game.quests.index = 3;
    game.coins = 165;
    game.shardsTaken = 6;
    game.shards.forEach((s, i) => { s.taken = i < 6; });
    game.discovered = new Set(['village', 'windmill', 'grove', 'emberwood', 'lake']);
    game.driving = true;
    game.cart.x = 2092; game.cart.y = 1342; game.cart.angle = -0.16; game.cart.speed = 438;
    game.player.x = game.cart.x; game.player.y = game.cart.y;
    game.camera = { x: 2262, y: 1252, zoom: 0.82 };
    placeNpc('Old Tam', 2288, 1212, -1);
    // Seeded dust trailing behind the runabout.
    for (let i = 0; i < 16; i++) {
      const back = 52 + i * 17;
      game.particles.push({
        x: game.cart.x - Math.cos(game.cart.angle) * back + Math.sin(i * 7.3) * 14,
        y: game.cart.y - Math.sin(game.cart.angle) * back + 12 + Math.cos(i * 5.1) * 8,
        vx: 0, vy: 0, age: i * 0.045, life: 1.15,
        size: 10 + i * 1.5, color: '#d9c39c', shape: 'circle', grow: true, alpha: 0.55, gravity: 0,
      });
    }
  } else if (name === 'beacon') {
    game.clock = 0.792;
    game.quests.index = 5;
    game.quests.finished = true;
    game.beaconLit = true;
    game.victory = true;
    game.coins = 385;
    game.shardsTaken = 9;
    game.shards.forEach((s, i) => { s.taken = i < 9; });
    game.discovered = new Set(LANDMARKS.map((l) => l.id));
    game.player.x = 3062; game.player.y = 545;
    game.player.angle = -0.8; game.player.facing = 1; game.player.moving = false;
    game.cart.x = 2978; game.cart.y = 618; game.cart.angle = -0.9; game.cart.speed = 0;
    game.camera = { x: 2990, y: 670, zoom: 0.64 };
    placeNpc('Sella', 3008, 532, 1);
    game.fireworks(2830, 660);
    // Pre-advance bursts so they read as spread shells, not clusters.
    for (const p of game.particles) {
      p.x += p.vx * 0.45;
      p.y += p.vy * 0.45 + 30;
      p.age = 0.45;
    }
  }
  game.updateRoute(true);
  game.prompt = null; // clean frozen frames for screenshots
}

const shot = new URLSearchParams(window.location.search).get('shot');
const frozen = Boolean(shot);
if (frozen) demoPose(shot);

// --- Input ---------------------------------------------------------------
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'sprint', ShiftRight: 'sprint', Space: 'brake',
};

window.addEventListener('keydown', (event) => {
  const mapped = KEYMAP[event.code];
  if (mapped) {
    game.keys.add(mapped);
    event.preventDefault();
  }
  if (event.repeat) return;
  if (event.code === 'Enter') {
    if (game.phase === 'title') game.start();
    else if (game.victory) game.victory = false;
  } else if (event.code === 'KeyE') {
    if (game.phase === 'playing' && !game.mapOpen) game.interact();
  } else if (event.code === 'KeyM') {
    if (game.phase === 'playing') game.mapOpen = !game.mapOpen;
  } else if (event.code === 'KeyP' || event.code === 'Escape') {
    if (game.mapOpen) game.mapOpen = false;
    else if (game.phase === 'playing') game.phase = 'paused';
    else if (game.phase === 'paused') game.phase = 'playing';
  } else if (event.code === 'KeyN') {
    const muted = game.audio.toggleMute();
    game.toastMessage(muted ? '🔇  Sound off' : '🔊  Sound on');
  } else if (event.code === 'KeyR') {
    const wasPlaying = game.phase !== 'title';
    game.reset();
    if (wasPlaying) game.start();
  }
});
window.addEventListener('keyup', (event) => {
  const mapped = KEYMAP[event.code];
  if (mapped) game.keys.delete(mapped);
});
window.addEventListener('blur', () => game.keys.clear());

canvas.addEventListener('mousemove', (event) => {
  game.mouse.x = event.clientX;
  game.mouse.y = event.clientY;
});
canvas.addEventListener('mousedown', (event) => {
  game.mouse.x = event.clientX;
  game.mouse.y = event.clientY;
  game.audio.ensure();
  const hit = (rect) => rect && event.clientX >= rect.x && event.clientX <= rect.x + rect.w
    && event.clientY >= rect.y && event.clientY <= rect.y + rect.h;
  if (game.phase === 'title' && hit(game.buttons.start)) {
    game.start();
    return;
  }
  if (game.victory && hit(game.buttons.explore)) {
    game.victory = false;
    return;
  }
  if (game.phase === 'playing' && !game.mapOpen) game.interact();
});

function resize() {
  view.width = window.innerWidth;
  view.height = window.innerHeight;
  canvas.width = view.width;
  canvas.height = view.height;
}
window.addEventListener('resize', resize);
resize();

// --- Loop ----------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!frozen) game.update(dt);
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Playtest hooks.
window.__vale = {
  game,
  start: () => { game.start(); return game.state(); },
  state: () => game.state(),
  step: (seconds, keys = []) => {
    game.keys = new Set(keys);
    const steps = Math.max(1, Math.round(seconds / (1 / 60)));
    for (let i = 0; i < steps; i++) game.update(1 / 60);
    game.keys = new Set();
    return game.state();
  },
  teleport: (x, y) => {
    if (game.driving) {
      game.cart.x = x; game.cart.y = y;
    }
    game.player.x = x; game.player.y = y;
    game.updateRoute(true);
    return game.state();
  },
  interact: () => { game.interact(); return game.state(); },
  toggleMap: () => { game.mapOpen = !game.mapOpen; return game.state(); },
};
