// Willowmere Vale — shared constants, palette and tiny drawing helpers.
export const TITLE = 'Willowmere Vale';
export const SUBTITLE = 'The Lantern Road';
export const WORLD = { w: 3600, h: 2600 };
export const WALK_SPEED = 215;
export const SPRINT_SPEED = 330;
export const CART_MAX_SPEED = 560;
export const CART_OFFROAD_SPEED = 310;
export const CART_ACCEL = 340;
export const DAY_LENGTH = 360; // seconds for a full day-night cycle
export const START_CLOCK = 0.34; // 8:45 in the morning
export const TAU = Math.PI * 2;

export const PAL = {
  ink: '#26313d',
  inkSoft: '#42536b',
  cream: '#fff6df',
  paper: '#fffaf0',
  gold: '#f4b942',
  goldDeep: '#d98a1f',
  coral: '#ef6f5c',
  coralDeep: '#c94f43',
  teal: '#1f8a8c',
  tealDeep: '#14666e',
  grass: '#79b657',
  grassLight: '#9ccc65',
  grassDark: '#4e8f4a',
  meadow: '#b7d977',
  wheat: '#e8c15a',
  wheatDark: '#c99a35',
  road: '#e3c493',
  roadEdge: '#c8a26b',
  roadLine: '#fff3cf',
  water: '#4fa8c9',
  waterDeep: '#2e7fa8',
  waterLight: '#9fd8e8',
  rock: '#8d99a6',
  rockDark: '#66727f',
  snow: '#f7fbff',
  trunk: '#7a5230',
  leaf: '#3f8f4f',
  leafLight: '#63b45e',
  pine: '#2f7355',
  autumn: '#e08a3c',
  autumnRed: '#c95f3d',
  willow: '#7fbf6a',
  mushroomCap: '#d9534f',
  mushroomStem: '#f3e2c2',
  brass: '#c9973f',
  brassLight: '#e9c46a',
  stone: '#a9b2ba',
  stoneDark: '#7d8894',
  roofs: ['#c95f3d', '#a84f4a', '#d98a3d', '#7a6aa8', '#4f7fa8'],
  walls: ['#fff1d6', '#f7dfba', '#f3e6cf', '#ead9c2'],
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const angleTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);

export function angleLerp(a, b, t) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + d * clamp(t, 0, 1);
}

// Deterministic linear congruential generator so the valley is identical
// on every load (and in every screenshot).
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function roundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// A soft cream panel with a thin ink edge, used across the HUD.
export function panel(ctx, x, y, w, h, r = 14, alpha = 0.92) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PAL.paper;
  roundedRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(38,49,61,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color = PAL.ink, align = 'left', weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function outlinedText(ctx, str, x, y, size, fill = PAL.cream, align = 'center') {
  ctx.save();
  ctx.font = `800 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(38,49,61,0.85)';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
  ctx.restore();
}

// clock is a fraction of a day: 0 = midnight, 0.5 = noon.
export function clockLabel(clock) {
  const mins = Math.floor((((clock % 1) + 1) % 1) * 24 * 60);
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h24 >= 12 ? 'pm' : 'am';
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function distanceLabel(units) {
  if (units < 1000) return `${Math.round(units)} m`;
  return `${(units / 1000).toFixed(1)} km`;
}
