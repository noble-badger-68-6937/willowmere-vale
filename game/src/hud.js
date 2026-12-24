// HUD: task card, compass, minimap, full map, stats, dialogue, title…
import { PAL, TAU, WORLD, clamp, panel, roundedRect, text, outlinedText, clockLabel, distanceLabel } from './config.js';
import { LANDMARKS, LAKE, RIVER, ROADS } from './world.js';
import { QUESTS } from './quests.js';
import { glowOrb } from './sprites.js';

export function wrapText(ctx, str, maxWidth, size, weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  const words = str.split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  ctx.restore();
  return lines;
}

export function drawQuestCard(ctx, game, x = 22, y = 20) {
  const quest = game.quests.current;
  const w = 372;
  if (!quest) {
    panel(ctx, x, y, w, 86, 16);
    text(ctx, '☀  THE VALE IS LIT', x + 20, y + 28, 17, PAL.goldDeep);
    const lines = wrapText(ctx, 'Every lantern on the road is burning. Explore freely, gather the last starshards, or press R to walk it again.', w - 40, 15);
    lines.slice(0, 2).forEach((line, i) => text(ctx, line, x + 20, y + 54 + i * 19, 15, PAL.inkSoft, 'left', 600));
    return;
  }
  const objective = game.quests.progressText();
  const lines = wrapText(ctx, objective, w - 118, 16.5);
  const h = 74 + lines.length * 21;
  panel(ctx, x, y, w, h, 16);
  // Icon disc.
  glowOrb(ctx, x + 38, y + 40, 34, 'rgba(255,214,110,0.9)', 0.6);
  ctx.fillStyle = PAL.gold;
  ctx.beginPath(); ctx.arc(x + 38, y + 40, 23, 0, TAU); ctx.fill();
  ctx.strokeStyle = PAL.cream; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, quest.icon, x + 38, y + 41, 23, PAL.ink, 'center');
  text(ctx, `TASK ${game.quests.index + 1} OF ${QUESTS.length}  •  ${quest.title.toUpperCase()}`, x + 74, y + 24, 13.5, PAL.goldDeep);
  // Progress dots down the right edge: filled for finished tasks,
  // ringed for the current one.
  for (let i = 0; i < QUESTS.length; i++) {
    const dx = x + w - 17;
    ctx.beginPath();
    ctx.arc(dx, y + 20 + i * 17, i === game.quests.index ? 6 : 4.5, 0, TAU);
    if (i < game.quests.index) {
      ctx.fillStyle = PAL.teal;
      ctx.fill();
    } else if (i === game.quests.index) {
      ctx.fillStyle = PAL.gold;
      ctx.fill();
      ctx.strokeStyle = PAL.goldDeep;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(66,83,107,0.5)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }
  lines.forEach((line, i) => text(ctx, line, x + 74, y + 48 + i * 21, 16.5, PAL.ink, 'left', 600));
  // Bearing arrow, target and distance; reward on the right.
  const focus = game.focus;
  const angle = Math.atan2(quest.target.y - focus.y, quest.target.x - focus.x);
  const distTo = Math.hypot(quest.target.x - focus.x, quest.target.y - focus.y);
  const ay = y + h - 22;
  ctx.save();
  ctx.translate(x + 38, ay);
  ctx.rotate(angle);
  ctx.fillStyle = PAL.coral;
  ctx.beginPath();
  ctx.moveTo(11, 0); ctx.lineTo(-7, -7); ctx.lineTo(-3, 0); ctx.lineTo(-7, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, `${quest.target.label}  •  ${distanceLabel(distTo)}`, x + 58, ay, 15, PAL.inkSoft);
  if (quest.reward > 0) {
    ctx.fillStyle = PAL.gold;
    ctx.beginPath(); ctx.arc(x + w - 66, ay, 9, 0, TAU); ctx.fill();
    ctx.strokeStyle = PAL.goldDeep; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, `+${quest.reward}`, x + w - 52, ay, 15, PAL.goldDeep);
  }
}

export function drawCompass(ctx, game, cx, y = 18) {
  const w = 430, h = 40;
  const x = cx - w / 2;
  panel(ctx, x, y, w, h, 20, 0.85);
  const heading = game.driving ? game.cart.angle : game.player.angle;
  // heading 0 = east; compass bearing 0 = north, clockwise.
  const bearing = heading + Math.PI / 2;
  const pxPerRad = w / 2.4;
  ctx.save();
  roundedRect(ctx, x + 6, y + 4, w - 12, h - 8, 16);
  ctx.clip();
  const cardinals = [[0, 'N'], [Math.PI / 2, 'E'], [Math.PI, 'S'], [-Math.PI / 2, 'W']];
  for (const [a, label] of cardinals) {
    let d = a - bearing;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    const px = cx + d * pxPerRad;
    if (px > x + 14 && px < x + w - 14) {
      text(ctx, label, px, y + h / 2, label === 'N' ? 19 : 16, label === 'N' ? PAL.coralDeep : PAL.ink);
    }
  }
  // Landmark ticks.
  for (const lm of LANDMARKS) {
    const a = Math.atan2(lm.y - game.focus.y, lm.x - game.focus.x) + Math.PI / 2;
    let d = a - bearing;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    const px = cx + d * pxPerRad;
    if (px <= x + 12 || px >= x + w - 12) continue;
    ctx.fillStyle = game.discovered.has(lm.id) ? PAL.teal : 'rgba(66,83,107,0.55)';
    ctx.beginPath(); ctx.arc(px, y + h - 9, 3.4, 0, TAU); ctx.fill();
  }
  // Quest diamond.
  const quest = game.quests.current;
  if (quest) {
    const a = Math.atan2(quest.target.y - game.focus.y, quest.target.x - game.focus.x) + Math.PI / 2;
    let d = a - bearing;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    const px = clamp(cx + d * pxPerRad, x + 16, x + w - 16);
    ctx.fillStyle = PAL.gold;
    ctx.save();
    ctx.translate(px, y + 11);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5.5, -5.5, 11, 11);
    ctx.strokeStyle = PAL.goldDeep; ctx.lineWidth = 1.8;
    ctx.strokeRect(-5.5, -5.5, 11, 11);
    ctx.restore();
  }
  ctx.restore();
  // Centre needle.
  ctx.fillStyle = PAL.coral;
  ctx.beginPath();
  ctx.moveTo(cx - 7, y + 2); ctx.lineTo(cx + 7, y + 2); ctx.lineTo(cx, y + 12);
  ctx.closePath(); ctx.fill();
}

// Shared little map painter for minimap and full map.
function paintMapBase(ctx, game, x, y, w, h, full) {
  const sx = (wx) => x + (wx / WORLD.w) * w;
  const sy = (wy) => y + (wy / WORLD.h) * h;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#9ccc65');
  grad.addColorStop(1, '#5d9c4e');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  // Wheat tint blobs.
  ctx.fillStyle = 'rgba(232,193,90,0.55)';
  for (const [wx, wy, r] of [[390, 910, 190], [1730, 350, 200], [455, 2120, 190], [2880, 2150, 220]]) {
    ctx.beginPath();
    ctx.ellipse(sx(wx), sy(wy), (r / WORLD.w) * w, (r / WORLD.h) * h * 0.75, 0, 0, TAU);
    ctx.fill();
  }
  // Lake and river.
  ctx.fillStyle = PAL.water;
  ctx.beginPath();
  ctx.ellipse(sx(LAKE.x), sy(LAKE.y), (LAKE.rx / WORLD.w) * w, (LAKE.ry / WORLD.h) * h, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PAL.water;
  ctx.lineWidth = full ? 9 : 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  RIVER.forEach(([rx, ry], i) => (i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))));
  ctx.stroke();
  // Roads.
  ctx.strokeStyle = 'rgba(227,196,147,0.95)';
  ctx.lineWidth = full ? 7 : 3.4;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => (i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))));
    ctx.stroke();
  }
  // Tree dots.
  ctx.fillStyle = 'rgba(47,115,85,0.75)';
  const dotR = full ? 6.5 : 2.6;
  for (const t of game.scatter.trees) {
    ctx.beginPath();
    ctx.arc(sx(t.x), sy(t.y), dotR * (0.7 + t.s * 0.4), 0, TAU);
    ctx.fill();
  }
  // Golden route, dashed.
  if (game.route && game.route.length > 1 && !game.quests.finished) {
    if (full) {
      ctx.strokeStyle = 'rgba(38,49,61,0.55)';
      ctx.lineWidth = 11.5;
      ctx.setLineDash([20, 10]);
      ctx.beginPath();
      game.route.forEach((p, i) => (i ? ctx.lineTo(sx(p.x), sy(p.y)) : ctx.moveTo(sx(p.x), sy(p.y))));
      ctx.stroke();
    }
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = full ? 7.5 : 3.4;
    ctx.setLineDash(full ? [20, 10] : [7, 6]);
    ctx.beginPath();
    game.route.forEach((p, i) => (i ? ctx.lineTo(sx(p.x), sy(p.y)) : ctx.moveTo(sx(p.x), sy(p.y))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  return { sx, sy };
}

export function drawMinimap(ctx, game, view) {
  const w = 232, h = 168;
  const x = view.width - w - 22, y = 20;
  panel(ctx, x - 8, y - 8, w + 16, h + 44, 16, 0.94);
  ctx.save();
  roundedRect(ctx, x, y, w, h, 10);
  ctx.clip();
  const { sx, sy } = paintMapBase(ctx, game, x, y, w, h, false);
  // Landmark dots, quest diamond, cart square, player arrow.
  for (const lm of LANDMARKS) {
    ctx.fillStyle = game.discovered.has(lm.id) ? PAL.tealDeep : 'rgba(255,246,223,0.9)';
    ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 4.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(38,49,61,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  const quest = game.quests.current;
  if (quest) {
    ctx.save();
    ctx.translate(sx(quest.target.x), sy(quest.target.y));
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(-5.5, -5.5, 11, 11);
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.6;
    ctx.strokeRect(-5.5, -5.5, 11, 11);
    ctx.restore();
  }
  if (!game.driving) {
    ctx.fillStyle = PAL.coral;
    ctx.fillRect(sx(game.cart.x) - 4, sy(game.cart.y) - 4, 8, 8);
    ctx.strokeStyle = PAL.cream; ctx.lineWidth = 1.5;
    ctx.strokeRect(sx(game.cart.x) - 4, sy(game.cart.y) - 4, 8, 8);
  }
  const heading = game.driving ? game.cart.angle : game.player.angle;
  ctx.save();
  ctx.translate(sx(game.focus.x), sy(game.focus.y));
  ctx.rotate(heading);
  ctx.fillStyle = PAL.cream;
  ctx.beginPath();
  ctx.moveTo(10, 0); ctx.lineTo(-7, -6.5); ctx.lineTo(-3.5, 0); ctx.lineTo(-7, 6.5);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.restore();
  ctx.restore();
  // Short footer so the clock never overlaps.
  text(ctx, 'VALE MAP • M', x + 2, y + h + 20, 14, PAL.inkSoft);
  const icon = game.darkness > 0.45 ? '☾' : '☀';
  text(ctx, `${icon} ${clockLabel(game.clock)}`, x + w - 2, y + h + 20, 14.5, PAL.goldDeep, 'right');
}

export function drawFullMap(ctx, game, view) {
  ctx.fillStyle = 'rgba(24,36,48,0.55)';
  ctx.fillRect(0, 0, view.width, view.height);
  const w = Math.min(1010, view.width - 90);
  const h = Math.min(600, view.height - 110);
  const x = (view.width - w) / 2, y = (view.height - h) / 2 - 14;
  panel(ctx, x - 14, y - 46, w + 28, h + 104, 20, 0.97);
  text(ctx, '🗺  WILLOWMERE VALE', x + 4, y - 24, 21, PAL.ink);
  text(ctx, 'M or Esc to close', x + w - 4, y - 24, 15, PAL.inkSoft, 'right', 600);
  ctx.save();
  roundedRect(ctx, x, y, w, h, 12);
  ctx.clip();
  const { sx, sy } = paintMapBase(ctx, game, x, y, w, h, true);
  // Labelled landmark icons with a tick once discovered.
  for (const lm of LANDMARKS) {
    const found = game.discovered.has(lm.id);
    ctx.fillStyle = found ? PAL.teal : 'rgba(66,83,107,0.85)';
    ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 17, 0, TAU); ctx.fill();
    ctx.strokeStyle = PAL.cream; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, lm.icon, sx(lm.x), sy(lm.y) + 1, 17, PAL.cream, 'center');
    const label = found ? `${lm.name} ✓` : lm.name;
    ctx.font = '700 15px "Trebuchet MS", system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 16;
    const lx = clamp(sx(lm.x) - tw / 2, x + 4, x + w - tw - 4);
    const ly = sy(lm.y) + 22;
    ctx.fillStyle = 'rgba(255,250,240,0.92)';
    roundedRect(ctx, lx, ly, tw, 24, 8);
    ctx.fill();
    text(ctx, label, lx + tw / 2, ly + 12.5, 15, PAL.ink, 'center');
  }
  // Quest pin.
  const quest = game.quests.current;
  if (quest) {
    const qx = sx(quest.target.x), qy = sy(quest.target.y);
    glowOrb(ctx, qx, qy - 26, 40, 'rgba(255,214,110,0.95)', 0.8);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath(); ctx.arc(qx, qy - 26, 19, 0, TAU); ctx.fill();
    ctx.strokeStyle = PAL.cream; ctx.lineWidth = 3.5; ctx.stroke();
    text(ctx, quest.icon, qx, qy - 25, 19, PAL.ink, 'center');
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(qx - 8, qy - 10); ctx.lineTo(qx + 8, qy - 10); ctx.lineTo(qx, qy + 4);
    ctx.closePath(); ctx.fill();
  }
  // Cart marker and player arrow.
  if (!game.driving) {
    ctx.fillStyle = PAL.coral;
    ctx.fillRect(sx(game.cart.x) - 7, sy(game.cart.y) - 7, 14, 14);
    ctx.strokeStyle = PAL.cream; ctx.lineWidth = 2.5;
    ctx.strokeRect(sx(game.cart.x) - 7, sy(game.cart.y) - 7, 14, 14);
    text(ctx, 'runabout', sx(game.cart.x), sy(game.cart.y) + 20, 13, PAL.ink, 'center');
  }
  const heading = game.driving ? game.cart.angle : game.player.angle;
  ctx.save();
  ctx.translate(sx(game.focus.x), sy(game.focus.y));
  ctx.rotate(heading);
  ctx.fillStyle = PAL.cream;
  ctx.beginPath();
  ctx.moveTo(17, 0); ctx.lineTo(-12, -11); ctx.lineTo(-6, 0); ctx.lineTo(-12, 11);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.restore();
  text(ctx, 'Mira', sx(game.focus.x), sy(game.focus.y) + 26, 14, PAL.ink, 'center');
  ctx.restore();
  // Footer: route distance and discovery count.
  const routeInfo = quest
    ? `Golden route to ${quest.target.label}: ${distanceLabel(game.routeDistance)}`
    : 'The vale is lit — roam free.';
  text(ctx, routeInfo, x + 4, y + h + 30, 16, PAL.inkSoft, 'left', 600);
  text(ctx, `Places ${game.discovered.size}/${LANDMARKS.length}  •  ★ ${game.shardsTaken}/${game.shards.length}`, x + w - 4, y + h + 30, 16, PAL.goldDeep, 'right');
}

export function drawStats(ctx, game, view) {
  const pills = [
    { icon: '●', label: `${game.coins}`, color: PAL.goldDeep },
    { icon: '★', label: `${game.shardsTaken}/${game.shards.length}`, color: '#b8860b' },
    { icon: '⌂', label: `${game.discovered.size}/${LANDMARKS.length}`, color: PAL.tealDeep },
  ];
  let x = 22;
  const y = view.height - 52;
  for (const pill of pills) {
    ctx.font = '700 16px "Trebuchet MS", system-ui, sans-serif';
    const w = ctx.measureText(pill.label).width + 52;
    panel(ctx, x, y, w, 36, 18, 0.9);
    text(ctx, pill.icon, x + 20, y + 19, 16, pill.color, 'center');
    text(ctx, pill.label, x + 36, y + 19, 16, PAL.ink);
    x += w + 10;
  }
  // Stamina bar while on foot.
  if (!game.driving) {
    const w = 150;
    panel(ctx, x, y, w, 36, 18, 0.9);
    text(ctx, '⚡', x + 18, y + 19, 15, PAL.goldDeep, 'center');
    ctx.fillStyle = 'rgba(38,49,61,0.16)';
    roundedRect(ctx, x + 32, y + 12, w - 44, 12, 6);
    ctx.fill();
    ctx.fillStyle = game.stamina < 0.25 ? PAL.coral : PAL.teal;
    roundedRect(ctx, x + 32, y + 12, Math.max(10, (w - 44) * clamp(game.stamina, 0, 1)), 12, 6);
    ctx.fill();
  }
}

export function drawSpeedometer(ctx, game, view) {
  const cx = view.width - 104, cy = view.height - 96, r = 72;
  panel(ctx, cx - r - 14, cy - r - 8, (r + 14) * 2, r + 78, 20, 0.92);
  const ratio = clamp(Math.abs(game.cart.speed) / 560, 0, 1);
  const start = Math.PI * 0.85, sweep = Math.PI * 1.3;
  ctx.strokeStyle = 'rgba(38,49,61,0.16)';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, r - 12, start, start + sweep); ctx.stroke();
  ctx.strokeStyle = ratio > 0.82 ? PAL.coral : PAL.teal;
  ctx.beginPath(); ctx.arc(cx, cy, r - 12, start, start + sweep * ratio); ctx.stroke();
  for (let i = 0; i <= 4; i++) {
    const a = start + (i / 4) * sweep;
    text(ctx, `${i * 25}`, cx + Math.cos(a) * (r - 34), cy + Math.sin(a) * (r - 34), 12, PAL.inkSoft, 'center', 600);
  }
  const kmh = Math.round(Math.abs(game.cart.speed) * 0.16);
  text(ctx, `${kmh}`, cx, cy - 4, 40, PAL.ink, 'center');
  text(ctx, 'km/h', cx, cy + 24, 14, PAL.inkSoft, 'center', 600);
  text(ctx, 'BRASS RUNABOUT', cx, cy + 50, 12.5, PAL.goldDeep, 'center');
}

export function drawPrompt(ctx, game, view) {
  if (!game.prompt) return;
  const label = `E  •  ${game.prompt}`;
  ctx.font = '700 17px "Trebuchet MS", system-ui, sans-serif';
  const w = ctx.measureText(label).width + 44;
  const x = (view.width - w) / 2, y = view.height - 118;
  panel(ctx, x, y, w, 42, 21, 0.95);
  ctx.fillStyle = PAL.gold;
  ctx.beginPath(); ctx.arc(x + 26, y + 21, 14, 0, TAU); ctx.fill();
  text(ctx, 'E', x + 26, y + 22, 16, PAL.ink, 'center');
  text(ctx, game.prompt, x + 48, y + 22, 17, PAL.ink);
}

export function drawDialogue(ctx, game, view) {
  if (!game.dialogue) return;
  const w = Math.min(640, view.width - 80);
  const x = (view.width - w) / 2, y = view.height - 196;
  panel(ctx, x, y, w, 92, 18, 0.96);
  ctx.fillStyle = game.dialogue.color || PAL.teal;
  ctx.beginPath(); ctx.arc(x + 40, y + 42, 24, 0, TAU); ctx.fill();
  text(ctx, game.dialogue.name.charAt(0), x + 40, y + 43, 24, PAL.cream, 'center');
  text(ctx, game.dialogue.name, x + 78, y + 26, 17, PAL.goldDeep);
  const lines = wrapText(ctx, `“${game.dialogue.line}”`, w - 104, 16.5);
  lines.slice(0, 2).forEach((line, i) => text(ctx, line, x + 78, y + 52 + i * 21, 16.5, PAL.ink, 'left', 600));
}

export function drawToast(ctx, game, view) {
  if (!game.toast) return;
  const age = game.toast.age;
  const alpha = clamp(Math.min(age * 4, (game.toast.life - age) * 2), 0, 1);
  const w = 520;
  const x = (view.width - w) / 2, y = 84;
  ctx.save();
  ctx.globalAlpha = alpha;
  panel(ctx, x, y, w, game.toast.body ? 92 : 64, 18, 0.96);
  text(ctx, game.toast.title, view.width / 2, y + 28, 20, PAL.goldDeep, 'center');
  if (game.toast.body) {
    const lines = wrapText(ctx, game.toast.body, w - 56, 15.5);
    lines.slice(0, 2).forEach((line, i) => text(ctx, line, view.width / 2, y + 56 + i * 20, 15.5, PAL.inkSoft, 'center', 600));
  }
  ctx.restore();
}

export function drawBanner(ctx, game, view) {
  if (!game.banner) return;
  const age = game.banner.age;
  const alpha = clamp(Math.min(age * 2.2, (game.banner.life - age) * 1.4), 0, 1);
  const rise = (1 - clamp(age * 2.2, 0, 1)) * 18;
  ctx.save();
  ctx.globalAlpha = alpha;
  outlinedText(ctx, game.banner.title, view.width / 2, view.height * 0.3 - rise, 46, PAL.cream);
  if (game.banner.body) {
    outlinedText(ctx, game.banner.body, view.width / 2, view.height * 0.3 + 40 - rise, 20, '#ffe9a8');
  }
  ctx.restore();
}

export function drawControlsHint(ctx, game, view) {
  const label = game.driving
    ? 'W drive  •  A/D steer  •  S reverse  •  Space brake  •  E step out  •  M map'
    : 'WASD move  •  Shift sprint  •  E talk / ride  •  M map  •  P pause  •  N mute';
  ctx.font = '600 14.5px "Trebuchet MS", system-ui, sans-serif';
  const w = ctx.measureText(label).width + 36;
  const x = view.width - w - 22, y = view.height - 52;
  panel(ctx, x, y, w, 36, 18, 0.82);
  text(ctx, label, x + w / 2, y + 19, 14.5, PAL.inkSoft, 'center', 600);
}

export function drawTitle(ctx, game, view) {
  // Left gradient scrim over the live village behind.
  const grad = ctx.createLinearGradient(0, 0, view.width * 0.72, 0);
  grad.addColorStop(0, 'rgba(24,42,52,0.78)');
  grad.addColorStop(0.65, 'rgba(24,42,52,0.42)');
  grad.addColorStop(1, 'rgba(24,42,52,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.width, view.height);
  const x = 64;
  text(ctx, '☀  A LANTERN-ROAD ADVENTURE', x, 92, 16, '#ffe9a8');
  outlinedText(ctx, 'WILLOWMERE', x, 150, 72, PAL.cream, 'left');
  outlinedText(ctx, 'VALE', x, 222, 72, PAL.gold, 'left');
  text(ctx, '— The Lantern Road —', x + 4, 272, 24, '#ffe9a8', 'left', 600);
  const blurb = 'Courier Mira crosses one hand-built valley: deliver the glowing Sunparcel, gather fallen starshards, race the brass runabout east over the bridge, and light the Sunspire Beacon at dusk.';
  wrapText(ctx, blurb, 470, 17.5).forEach((line, i) => {
    text(ctx, line, x + 4, 312 + i * 25, 17.5, 'rgba(255,246,223,0.94)', 'left', 600);
  });
  const rows = [
    ['WASD / Arrows', 'walk the vale'],
    ['Shift', 'sprint (stamina)'],
    ['E', 'talk, ride, light the beacon'],
    ['M', 'full map & golden route'],
    ['P / Esc', 'pause    •    N mute    •    R restart'],
  ];
  rows.forEach(([key, what], i) => {
    const y = 448 + i * 34;
    ctx.fillStyle = 'rgba(255,250,240,0.16)';
    roundedRect(ctx, x, y - 14, 150, 28, 8);
    ctx.fill();
    text(ctx, key, x + 75, y + 1, 14.5, PAL.cream, 'center');
    text(ctx, what, x + 166, y + 1, 15.5, 'rgba(255,246,223,0.9)', 'left', 600);
  });
  // Pulsing start button; rect returned for mouse clicks.
  const pulse = 1 + Math.sin(game.time * 3.4) * 0.025;
  const bw = 300 * pulse, bh = 58 * pulse;
  const bx = x, by = view.height - 104;
  glowOrb(ctx, bx + bw / 2, by + bh / 2, 130, 'rgba(244,185,66,0.9)', 0.55);
  ctx.fillStyle = PAL.coral;
  roundedRect(ctx, bx, by, bw, bh, 29);
  ctx.fill();
  ctx.strokeStyle = PAL.cream; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '▶  START THE ROAD', bx + bw / 2, by + bh / 2 + 1, 21, PAL.cream, 'center');
  text(ctx, 'or press Enter', bx + bw + 18, by + bh / 2, 15, 'rgba(255,246,223,0.85)', 'left', 600);
  return { start: { x: bx, y: by, w: bw, h: bh } };
}

export function drawVictory(ctx, game, view) {
  const w = 400, h = 404;
  const x = view.width - w - 44, y = view.height - h - 64;
  panel(ctx, x, y, w, h, 22, 0.97);
  text(ctx, '☀', x + w / 2, y + 42, 40, PAL.gold, 'center');
  text(ctx, 'THE VALE IS LIT!', x + w / 2, y + 86, 31, PAL.ink, 'center');
  const lines = wrapText(ctx, 'The Sunspire burns over Willowmere, and every lantern on the road answers. The valley is yours, Mira.', w - 64, 16);
  lines.forEach((line, i) => text(ctx, line, x + w / 2, y + 118 + i * 22, 16, PAL.inkSoft, 'center', 600));
  const stats = [
    ['Coins earned', `${game.coins}`],
    ['Starshards', `${game.shardsTaken} / ${game.shards.length}`],
    ['Places discovered', `${game.discovered.size} / ${LANDMARKS.length}`],
    ['Tasks complete', `${QUESTS.length} / ${QUESTS.length}`],
  ];
  stats.forEach(([label, value], i) => {
    const yy = y + 192 + i * 32;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(244,185,66,0.14)';
      roundedRect(ctx, x + 28, yy - 15, w - 56, 30, 9);
      ctx.fill();
    }
    text(ctx, label, x + 44, yy + 1, 16, PAL.inkSoft, 'left', 600);
    text(ctx, value, x + w - 44, yy + 1, 17, PAL.ink, 'right');
  });
  const bw = 264, bh = 52;
  const bx = x + (w - bw) / 2, by = y + h - 66;
  ctx.fillStyle = PAL.teal;
  roundedRect(ctx, bx, by, bw, bh, 26);
  ctx.fill();
  ctx.strokeStyle = PAL.cream; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'KEEP EXPLORING', bx + bw / 2, by + bh / 2 + 1, 18, PAL.cream, 'center');
  return { explore: { x: bx, y: by, w: bw, h: bh } };
}

export function drawPause(ctx, game, view) {
  ctx.fillStyle = 'rgba(24,36,48,0.55)';
  ctx.fillRect(0, 0, view.width, view.height);
  const w = 420, h = 300;
  const x = (view.width - w) / 2, y = (view.height - h) / 2;
  panel(ctx, x, y, w, h, 22, 0.97);
  text(ctx, '⏸  PAUSED', view.width / 2, y + 56, 32, PAL.ink, 'center');
  const rows = [
    'WASD / Arrows — walk      Shift — sprint',
    'E — talk / ride / light    M — map',
    'W A S D — drive & steer    Space — brake',
    'P / Esc — resume    N — mute    R — restart',
  ];
  rows.forEach((row, i) => text(ctx, row, view.width / 2, y + 112 + i * 34, 16.5, PAL.inkSoft, 'center', 600));
  text(ctx, game.audio.muted ? 'Sound is off (N to unmute)' : 'Press P to keep walking the road', view.width / 2, y + h - 38, 15, PAL.goldDeep, 'center', 600);
}
