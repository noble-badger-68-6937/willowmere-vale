// Heads-up display: task card, compass, minimap, full map, stats,
// prompts, toasts, title and victory panels. The map is the game's own
// painted terrain, so what the map shows is what the world holds.

import {
  WORLD_W, WORLD_H, PAL, clamp, dist, panel, roundedRect, text,
  outlinedText, clockLabel, distanceLabel, TITLE, SUBTITLE,
} from './config.js';
import { LANDMARKS } from './world.js';
import { QUESTS } from './quests.js';

function wrapText(ctx, str, x, y, maxWidth, size, color, lineHeight, align = 'left') {
  ctx.font = `700 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, size, color, align));
  return lines.length;
}

export function drawQuestCard(ctx, game) {
  const q = game.quests.current();
  const x = 18, y = 16, w = 372;
  if (!q) {
    panel(ctx, x, y, w, 86);
    text(ctx, '☀  THE LANTERN ROAD — COMPLETE', x + 18, y + 26, 15, PAL.gold, 'left', 800);
    wrapText(ctx, 'Free roam: find every starshard and landmark in the vale.',
      x + 18, y + 54, w - 36, 15, PAL.cream, 20);
    return;
  }
  const h = 118;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = PAL.gold;
  roundedRect(ctx, x, y, 8, h, 4); ctx.fill();
  text(ctx, `TASK ${game.quests.index + 1} OF ${QUESTS.length}  •  ${q.title.toUpperCase()}`,
    x + 20, y + 24, 14.5, PAL.gold, 'left', 800);
  wrapText(ctx, game.quests.progressText(), x + 20, y + 52, w - 46, 16.5, PAL.cream, 22);
  const d = game.distanceTo(q.target);
  const bearing = Math.atan2(q.target[1] - game.focusY(), q.target[0] - game.focusX());
  ctx.save();
  ctx.translate(x + 28, y + h - 22);
  ctx.rotate(bearing);
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(11, 0); ctx.lineTo(-7, -7); ctx.lineTo(-3, 0); ctx.lineTo(-7, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, `${q.targetName}  •  ${distanceLabel(d)}`, x + 48, y + h - 21, 15, '#ffe9a8');
  if (q.reward) text(ctx, `Reward ${q.reward} coins`, x + w - 18, y + h - 21, 14, '#bfe8c8', 'right');
}

export function drawCompass(ctx, game, w) {
  const cw = 430, x = w / 2 - cw / 2, y = 16;
  panel(ctx, x, y, cw, 40, 20);
  const heading = game.driving ? game.cart.angle : game.player.angle;
  const toStrip = (angle) => {
    let rel = angle - heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    return rel / (Math.PI * 0.85);                    // -1..1 across the strip
  };
  const cardinals = [['N', -Math.PI / 2], ['E', 0], ['S', Math.PI / 2], ['W', Math.PI]];
  ctx.save();
  roundedRect(ctx, x + 6, y + 4, cw - 12, 32, 16);
  ctx.clip();
  for (const [label, angle] of cardinals) {
    const t = toStrip(angle);
    if (Math.abs(t) > 1) continue;
    text(ctx, label, x + cw / 2 + t * (cw / 2 - 26), y + 21, 16,
      label === 'N' ? PAL.coral : PAL.cream, 'center', 800);
  }
  for (const lm of LANDMARKS) {
    const angle = Math.atan2(lm.y - game.focusY(), lm.x - game.focusX());
    const t = toStrip(angle);
    if (Math.abs(t) > 1) continue;
    const d = dist(game.focusX(), game.focusY(), lm.x, lm.y);
    if (d < 260) continue;
    ctx.fillStyle = game.discovered.has(lm.id) ? '#bfe8c8' : 'rgba(255,247,230,0.65)';
    ctx.beginPath();
    ctx.arc(x + cw / 2 + t * (cw / 2 - 26), y + 21, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const q = game.quests.current();
  if (q) {
    const angle = Math.atan2(q.target[1] - game.focusY(), q.target[0] - game.focusX());
    const t = clamp(toStrip(angle), -1, 1);
    const qx = x + cw / 2 + t * (cw / 2 - 26);
    ctx.fillStyle = PAL.gold;
    ctx.save();
    ctx.translate(qx, y + 21);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = PAL.cream;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 6, y + 2); ctx.lineTo(w / 2 + 6, y + 2); ctx.lineTo(w / 2, y + 11);
  ctx.closePath(); ctx.fill();
}

function mapTransform(x, y, w, h) {
  return {
    px: (wx) => x + (wx / WORLD_W) * w,
    py: (wy) => y + (wy / WORLD_H) * h,
  };
}

const TREE_DOT = { round: '#2c7a47', pine: '#1f5c40', autumn: '#e8873a',
  willow: '#5da864', mushroom: '#e4572e' };

function drawMapTrees(ctx, game, px, py, r) {
  for (const t of game.scatter.trees) {
    ctx.fillStyle = TREE_DOT[t.kind] || '#2c7a47';
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(px(t.x), py(t.y), r * t.s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawMinimap(ctx, game, terrain, w) {
  const mw = 232, mh = 168, x = w - mw - 18, y = 16;
  panel(ctx, x - 6, y - 6, mw + 12, mh + 40, 16);
  ctx.save();
  roundedRect(ctx, x, y, mw, mh, 10);
  ctx.clip();
  ctx.drawImage(terrain, x, y, mw, mh);
  const { px, py } = mapTransform(x, y, mw, mh);
  drawMapTrees(ctx, game, px, py, 2.6);
  if (game.route && !game.quests.finished) {
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 3.4;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -game.time * 22;
    ctx.beginPath();
    game.route.forEach(([rx, ry], i) => (i ? ctx.lineTo(px(rx), py(ry)) : ctx.moveTo(px(rx), py(ry))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const lm of LANDMARKS) {
    ctx.fillStyle = game.discovered.has(lm.id) ? PAL.gold : 'rgba(255,247,230,0.85)';
    ctx.beginPath(); ctx.arc(px(lm.x), py(lm.y), 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(34,48,60,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  const q = game.quests.current();
  if (q) {
    const pulse = 5 + Math.sin(game.time * 4) * 1.8;
    ctx.fillStyle = PAL.coral;
    ctx.beginPath(); ctx.arc(px(q.target[0]), py(q.target[1]), pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#c9a24a';
  ctx.beginPath(); ctx.arc(px(game.cart.x), py(game.cart.y), 4, 0, Math.PI * 2); ctx.fill();
  // Player arrow.
  ctx.save();
  ctx.translate(px(game.focusX()), py(game.focusY()));
  ctx.rotate(game.driving ? game.cart.angle : game.player.angle);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PAL.tealDark; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(9, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  text(ctx, 'VALE MAP  •  M', x + 2, y + mh + 18, 13, PAL.cream, 'left', 800);
  const icon = game.clock > 0.28 && game.clock < 0.78 ? '☀' : '☾';
  text(ctx, `${icon} ${clockLabel(game.clock)}`, x + mw - 2, y + mh + 18, 13.5, '#ffe9a8', 'right');
}

export function drawFullMap(ctx, game, terrain, w, h) {
  ctx.fillStyle = 'rgba(18,30,40,0.62)';
  ctx.fillRect(0, 0, w, h);
  const mw = 1010, mh = 600, x = w / 2 - mw / 2, y = 52;
  panel(ctx, x - 14, y - 14, mw + 28, mh + 74, 20);
  ctx.save();
  roundedRect(ctx, x, y, mw, mh, 12);
  ctx.clip();
  ctx.drawImage(terrain, x, y, mw, mh);
  const { px, py } = mapTransform(x, y, mw, mh);
  drawMapTrees(ctx, game, px, py, 6.5);
  if (game.route && !game.quests.finished) {
    ctx.strokeStyle = 'rgba(34,48,60,0.6)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    game.route.forEach(([rx, ry], i) => (i ? ctx.lineTo(px(rx), py(ry)) : ctx.moveTo(px(rx), py(ry))));
    ctx.stroke();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 6.5;
    ctx.setLineDash([15, 10]);
    ctx.lineDashOffset = -game.time * 30;
    ctx.beginPath();
    game.route.forEach(([rx, ry], i) => (i ? ctx.lineTo(px(rx), py(ry)) : ctx.moveTo(px(rx), py(ry))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
  for (const lm of LANDMARKS) {
    const lx = px(lm.x), ly = py(lm.y);
    const found = game.discovered.has(lm.id);
    ctx.fillStyle = found ? PAL.gold : 'rgba(255,247,230,0.92)';
    ctx.beginPath(); ctx.arc(lx, ly, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, lm.icon, lx, ly + 0.5, 14, PAL.ink, 'center', 800);
    const label = found ? `${lm.name} ✓` : lm.name;
    ctx.font = '800 15px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(label).width + 16;
    const labelX = clamp(lx, x + tw / 2 + 4, x + mw - tw / 2 - 4);
    roundedRect(ctx, labelX - tw / 2, ly + 17, tw, 23, 11);
    ctx.fillStyle = 'rgba(28,42,52,0.82)';
    ctx.fill();
    text(ctx, label, labelX, ly + 29, 15, PAL.cream, 'center', 800);
  }
  const q = game.quests.current();
  if (q) {
    const qx = px(q.target[0]), qy = py(q.target[1]);
    ctx.fillStyle = PAL.coral;
    ctx.beginPath(); ctx.arc(qx, qy - 30, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, q.icon, qx, qy - 29.5, 17, '#ffffff', 'center', 800);
    ctx.fillStyle = PAL.coral;
    ctx.beginPath();
    ctx.moveTo(qx - 8, qy - 18); ctx.lineTo(qx + 8, qy - 18); ctx.lineTo(qx, qy - 4);
    ctx.closePath(); ctx.fill();
  }
  ctx.save();
  ctx.translate(px(game.focusX()), py(game.focusY()));
  ctx.rotate(game.driving ? game.cart.angle : game.player.angle);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PAL.tealDark; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(14, 0); ctx.lineTo(-9, -9); ctx.lineTo(-4, 0); ctx.lineTo(-9, 9);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  outlinedText(ctx, 'WILLOWMERE VALE', w / 2, 30, 30, PAL.cream);
  const q2 = game.quests.current();
  const foot = q2
    ? `Golden route to ${q2.targetName}  •  ${distanceLabel(game.distanceTo(q2.target))}  •  Press M to close`
    : 'Every road is open. Press M to close.';
  text(ctx, foot, w / 2, y + mh + 36, 16, '#ffe9a8', 'center', 800);
}

export function drawStats(ctx, game, h) {
  const y = h - 52;
  panel(ctx, 18, y, 348, 38, 19);
  text(ctx, `● ${game.coins}`, 40, y + 20, 16, PAL.gold, 'left', 800);
  text(ctx, `★ ${game.shardsTaken}/12`, 118, y + 20, 16, '#7fe3e0', 'left', 800);
  text(ctx, `⌂ ${game.discovered.size}/8 places`, 196, y + 20, 15, PAL.cream, 'left', 800);
  if (!game.driving) {
    roundedRect(ctx, 18, y - 24, 170, 13, 7);
    ctx.fillStyle = 'rgba(28,42,52,0.7)';
    ctx.fill();
    roundedRect(ctx, 20, y - 22, 166 * clamp(game.stamina, 0, 1), 9, 5);
    ctx.fillStyle = game.stamina > 0.25 ? '#7ac74f' : PAL.coral;
    ctx.fill();
    text(ctx, 'stamina', 196, y - 17, 12, 'rgba(255,247,230,0.85)');
  }
}

export function drawSpeedometer(ctx, game, w, h) {
  const cx = w - 104, cy = h - 92, r = 66;
  panel(ctx, cx - r - 12, cy - r - 12, (r + 12) * 2, (r + 12) * 2, 24);
  const frac = clamp(Math.abs(game.cart.speed) / 560, 0, 1);
  ctx.lineWidth = 13;
  ctx.strokeStyle = 'rgba(255,247,230,0.22)';
  ctx.beginPath(); ctx.arc(cx, cy, r - 12, Math.PI * 0.78, Math.PI * 2.22); ctx.stroke();
  ctx.strokeStyle = frac > 0.8 ? PAL.coral : PAL.gold;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 12, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * frac));
  ctx.stroke();
  text(ctx, `${Math.round(Math.abs(game.cart.speed) * 0.16)}`, cx, cy - 4, 38, PAL.cream, 'center', 800);
  text(ctx, 'km/h', cx, cy + 26, 14, '#ffe9a8', 'center');
  text(ctx, 'BRASS RUNABOUT', cx, cy + 47, 11, 'rgba(255,247,230,0.7)', 'center', 800);
}

export function drawPrompt(ctx, game, w, h) {
  if (!game.prompt) return;
  const label = game.prompt;
  ctx.font = '800 17px "Trebuchet MS", sans-serif';
  const tw = ctx.measureText(label).width + 34;
  panel(ctx, w / 2 - tw / 2, h - 118, tw, 42, 21);
  text(ctx, label, w / 2, h - 96, 17, PAL.cream, 'center', 800);
}

export function drawDialogue(ctx, game, w, h) {
  if (!game.dialogue) return;
  const bw = 560, x = w / 2 - bw / 2, y = h - 196;
  panel(ctx, x, y, bw, 76, 16);
  text(ctx, game.dialogue.name, x + 22, y + 22, 15, PAL.gold, 'left', 800);
  wrapText(ctx, `“${game.dialogue.line}”`, x + 22, y + 48, bw - 44, 16.5, PAL.cream, 21);
}

export function drawToast(ctx, game, w) {
  if (!game.toast) return;
  const t = game.toast;
  const alpha = clamp(Math.min(t.age * 4, (t.life - t.age) * 2), 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  const bw = 620, x = w / 2 - bw / 2, y = 74;
  panel(ctx, x, y, bw, t.body ? 92 : 62, 16);
  text(ctx, t.title, w / 2, y + 30, 22, PAL.gold, 'center', 800);
  if (t.body) wrapText(ctx, t.body, w / 2, y + 60, bw - 60, 15.5, PAL.cream, 20, 'center');
  ctx.restore();
}

export function drawBanner(ctx, game, w) {
  if (!game.banner) return;
  const b = game.banner;
  const alpha = clamp(Math.min(b.age * 3, (b.life - b.age) * 1.6), 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  outlinedText(ctx, b.title, w / 2, 168, 42, PAL.cream);
  if (b.body) outlinedText(ctx, b.body, w / 2, 206, 19, '#ffe9a8');
  ctx.restore();
}

export function drawControlsHint(ctx, game, w, h) {
  const hint = game.driving
    ? 'W/S drive  •  A/D steer  •  Space brake  •  E step out  •  M map'
    : 'WASD walk  •  Shift sprint  •  E talk / ride  •  M map  •  mouse looks';
  ctx.font = '700 13.5px "Trebuchet MS", sans-serif';
  const tw = ctx.measureText(hint).width + 28;
  panel(ctx, w - tw - 18, h - 46, tw, 32, 16);
  text(ctx, hint, w - tw / 2 - 18, h - 29.5, 13.5, 'rgba(255,247,230,0.92)', 'center');
}

export function drawTitle(ctx, game, w, h) {
  const grad = ctx.createLinearGradient(0, 0, w * 0.62, 0);
  grad.addColorStop(0, 'rgba(20,38,48,0.88)');
  grad.addColorStop(0.75, 'rgba(20,38,48,0.62)');
  grad.addColorStop(1, 'rgba(20,38,48,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w * 0.66, h);
  text(ctx, '✦  AN OPEN-WORLD COURIER ADVENTURE', 56, 92, 15, PAL.gold, 'left', 800);
  outlinedText(ctx, 'WILLOWMERE', 54, 152, 74, PAL.cream, 'left');
  outlinedText(ctx, 'VALE', 54, 226, 74, PAL.gold, 'left');
  text(ctx, `— ${SUBTITLE} —`, 58, 282, 24, '#bfe8c8', 'left', 800);
  wrapText(ctx,
    'You are Mira, courier of the vale. Cross one living valley on foot ' +
    'and by brass runabout: deliver the Sunparcel, gather fallen stars, ' +
    'and light the Sunspire Beacon before the lanterns answer.',
    58, 332, 470, 17.5, PAL.cream, 25);
  const rows = [
    ['WASD / arrows', 'walk the vale'],
    ['Shift', 'sprint'],
    ['E', 'talk, gather, ride the runabout'],
    ['M', 'open the map and golden route'],
    ['Mouse', 'look around, click to interact'],
  ];
  rows.forEach(([key, what], i) => {
    const y = 452 + i * 31;
    roundedRect(ctx, 58, y - 13, 132, 26, 8);
    ctx.fillStyle = 'rgba(255,247,230,0.16)';
    ctx.fill();
    text(ctx, key, 124, y + 0.5, 13.5, PAL.gold, 'center', 800);
    text(ctx, what, 206, y + 0.5, 15, PAL.cream);
  });
  const bx = 58, by = h - 86, bw = 252, bh = 54;
  const pulse = 0.5 + 0.5 * Math.sin(game.time * 3.4);
  ctx.save();
  ctx.shadowColor = `rgba(255,197,61,${0.45 + pulse * 0.4})`;
  ctx.shadowBlur = 24;
  roundedRect(ctx, bx, by, bw, bh, 27);
  const btn = ctx.createLinearGradient(bx, by, bx, by + bh);
  btn.addColorStop(0, '#ffd76a'); btn.addColorStop(1, PAL.goldDeep);
  ctx.fillStyle = btn;
  ctx.fill();
  ctx.restore();
  text(ctx, '▶  START THE ROAD', bx + bw / 2, by + bh / 2 + 1, 20, PAL.ink, 'center', 800);
  return [{ x: bx, y: by, w: bw, h: bh, action: 'start' }];
}

export function drawVictory(ctx, game, w, h) {
  const bw = 470, bh = 430, x = w - bw - 44, y = h / 2 - bh / 2;
  panel(ctx, x, y, bw, bh, 22);
  text(ctx, '☀', x + bw / 2, y + 56, 52, PAL.gold, 'center', 800);
  outlinedText(ctx, 'THE VALE IS LIT!', x + bw / 2, y + 116, 36, PAL.cream);
  wrapText(ctx, 'The Sunspire burns gold and every lantern in Willowmere answers. ' +
    'The Lantern Road is complete, courier.',
    x + 40, y + 158, bw - 80, 16, PAL.cream, 23);
  const rows = [
    ['Coins earned', `${game.coins}`],
    ['Starshards', `${game.shardsTaken} / 12`],
    ['Places discovered', `${game.discovered.size} / 8`],
    ['Tasks complete', `${QUESTS.length} / ${QUESTS.length}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 232 + i * 36;
    text(ctx, label, x + 44, ry, 16, 'rgba(255,247,230,0.85)');
    text(ctx, value, x + bw - 44, ry, 17, PAL.gold, 'right', 800);
  });
  const bx = x + 60, by = y + bh - 72, btnW = bw - 120, btnH = 48;
  roundedRect(ctx, bx, by, btnW, btnH, 24);
  ctx.fillStyle = PAL.gold;
  ctx.fill();
  text(ctx, 'KEEP EXPLORING  (Enter)', bx + btnW / 2, by + btnH / 2 + 1, 17, PAL.ink, 'center', 800);
  return [{ x: bx, y: by, w: btnW, h: btnH, action: 'explore' }];
}

export function drawPause(ctx, w, h) {
  ctx.fillStyle = 'rgba(18,30,40,0.55)';
  ctx.fillRect(0, 0, w, h);
  outlinedText(ctx, 'PAUSED', w / 2, h / 2 - 30, 54, PAL.cream);
  text(ctx, 'Press P or Esc to keep walking', w / 2, h / 2 + 26, 18, '#ffe9a8', 'center');
}

export { TITLE };
