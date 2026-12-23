// Willowmere Vale — shared constants, palette and small helpers.
// An original open-world courier adventure: one hand-built valley with a
// village, a lake and bridge, a windmill hill, a mushroom grove, old
// standing stones, a waterfall and a beacon summit, crossed on foot or
// in a brass runabout while a chain of delivery tasks pulls you onward.

export const TITLE = 'Willowmere Vale';
export const SUBTITLE = 'The Lantern Road';
export const WORLD_W = 3600;
export const WORLD_H = 2600;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WALK_SPEED = 215;        // world units per second on foot
export const SPRINT_SPEED = 330;
export const CART_MAX_SPEED = 560;    // the brass runabout, on a road
export const CART_ACCEL = 340;
export const DAY_LENGTH = 360;        // seconds for a full day-night cycle
export const START_CLOCK = 0.34;      // mid-morning when the game begins

export const PAL = {
  ink: '#22303c', cream: '#fff7e6', paper: 'rgba(255,247,230,0.94)',
  panel: 'rgba(28,42,52,0.78)', panelEdge: 'rgba(255,247,230,0.35)',
  gold: '#ffc53d', goldDeep: '#e8940f', coral: '#ff6b4a', teal: '#12808a',
  tealDark: '#0b5a63', leaf: '#3e9e5f', leafDark: '#2c7a47',
  grass: '#79c25e', grassLight: '#93d173', meadow: '#a8d86e',
  wheat: '#f2c94c', wheatDark: '#dfa92e', soil: '#b97a4a',
  road: '#e8d3a2', roadEdge: '#cdb27e', plaza: '#d9c8a9',
  water: '#2fa8c9', waterDeep: '#1d7fa8', foam: '#dff6fb',
  rock: '#8d99a6', rockDark: '#67737f', snow: '#f4f8fb',
  roofRed: '#d9534a', roofTeal: '#1f8a8c', roofPlum: '#7a4a8c',
  wall: '#f6e7c8', wallPink: '#f7d9c4', timber: '#8a5a36',
  autumn: '#e8873a', autumnRed: '#d95f43', pine: '#2e7d5b',
  mushroom: '#e4572e', crystal: '#7fe3e0', violet: '#8b6fd8',
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const angleTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);
export const TAU = Math.PI * 2;

// Deterministic LCG so the valley, its trees and its sheep are identical
// on every load and in every screenshot.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, r = 14) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,30,40,0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = PAL.panel;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PAL.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function outlinedText(ctx, str, x, y, size, color, align = 'center') {
  ctx.font = `800 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = 'rgba(24,36,46,0.75)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Clock fraction 0..1 (0 = midnight) to a friendly label.
export function clockLabel(clock) {
  const mins = Math.floor(clock * 24 * 60);
  const h = Math.floor(mins / 60), m = mins % 60;
  const suffix = h < 12 ? 'am' : 'pm';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function distanceLabel(units) {
  return units >= 1000 ? `${(units / 1000).toFixed(1)} km` : `${Math.round(units)} m`;
}
