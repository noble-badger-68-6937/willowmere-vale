// The hand-built valley: landmarks, roads, houses, people and scatter.
import { WORLD, makeRng, dist } from './config.js';

export const LANDMARKS = [
  { id: 'village', name: 'Brindleford Village', icon: '⌂', x: 820, y: 1720, radius: 420 },
  { id: 'windmill', name: 'Tallow Windmill', icon: '✿', x: 620, y: 600, radius: 300 },
  { id: 'grove', name: 'Mushroom Grove', icon: '🍄', x: 1480, y: 970, radius: 320 },
  { id: 'emberwood', name: 'Emberwood', icon: '🍂', x: 1280, y: 420, radius: 320 },
  { id: 'stones', name: 'The Old Stones', icon: '◆', x: 2320, y: 1150, radius: 300 },
  { id: 'lake', name: 'Willowmere Lake', icon: '≈', x: 2050, y: 1860, radius: 420 },
  { id: 'falls', name: 'Crystal Falls', icon: '✦', x: 2920, y: 740, radius: 320 },
  { id: 'beacon', name: 'Sunspire Beacon', icon: '☀', x: 3120, y: 380, radius: 320 },
];

export const LAKE = { x: 2050, y: 1860, rx: 580, ry: 330 };
export const RIVER = [
  [2920, 800], [2760, 960], [2560, 1120], [2380, 1240],
  [2285, 1295], [2220, 1460], [2160, 1640], [2140, 1760],
];
export const BRIDGE = { x: 2285, y: 1295, rot: -0.62 };
export const DOCK = { x: 2010, y: 2235 };
export const CLOCKTOWER = { x: 820, y: 1668 };
export const PLAZA = { x: 820, y: 1780 };
export const WINDMILL = { x: 620, y: 600 };
export const BEACON = { x: 3120, y: 380 };
export const FALLS = { x: 2920, y: 740 };
export const STONES = { x: 2320, y: 1150, rx: 105, ry: 78 };
export const STALLS = [
  { x: 655, y: 1835, awning: '#ef6f5c' },
  { x: 985, y: 1835, awning: '#1f8a8c' },
];
export const SIGNPOSTS = [
  { x: 905, y: 1560, a: 'Windmill', b: 'Village' },
  { x: 1215, y: 1510, a: 'Old Stones', b: 'Mushrooms' },
  { x: 2025, y: 1370, a: 'Crystal Falls', b: 'Lake Dock' },
];

// Road graph used for the golden route (Dijkstra over these nodes).
export const ROAD_NODES = {
  village: [820, 1830], northgate: [795, 1460], millroad: [715, 1060],
  windmill: [645, 690], crossroads: [1180, 1490], grove: [1470, 1090],
  emberwood: [1310, 580], bridge: [1990, 1345], stones: [2320, 1225],
  fallsfoot: [2700, 940], falls: [2895, 805], summitpath: [3035, 555],
  beacon: [3120, 420], dockroad: [1390, 2090], dock: [2010, 2235],
  lakeshore: [1640, 1960], southfield: [1050, 2180],
};
export const ROAD_EDGES = [
  ['village', 'northgate'], ['northgate', 'millroad'], ['millroad', 'windmill'],
  ['northgate', 'crossroads'], ['crossroads', 'grove'], ['grove', 'emberwood'],
  ['millroad', 'emberwood'], ['crossroads', 'bridge'], ['bridge', 'stones'],
  ['stones', 'fallsfoot'], ['fallsfoot', 'falls'], ['falls', 'summitpath'],
  ['summitpath', 'beacon'], ['village', 'southfield'], ['southfield', 'dockroad'],
  ['dockroad', 'lakeshore'], ['lakeshore', 'dock'], ['dockroad', 'crossroads'],
  ['grove', 'bridge'],
];
// Painted road ribbons following the same graph (with gentle bends).
export const ROADS = [
  [[820, 1830], [805, 1650], [795, 1460], [760, 1250], [715, 1060], [680, 860], [645, 690]],
  [[795, 1460], [980, 1490], [1180, 1490], [1330, 1290], [1470, 1090], [1400, 830], [1310, 580]],
  [[715, 1060], [920, 900], [1120, 720], [1310, 580]],
  [[1180, 1490], [1500, 1420], [1780, 1370], [1990, 1345], [2160, 1280], [2320, 1225]],
  [[1470, 1090], [1720, 1170], [1990, 1345]],
  [[2320, 1225], [2500, 1080], [2700, 940], [2895, 805], [3035, 555], [3120, 420]],
  [[820, 1830], [900, 2020], [1050, 2180], [1240, 2140], [1390, 2090], [1520, 2020], [1640, 1960], [1840, 2120], [2010, 2235]],
  [[1390, 2090], [1310, 1800], [1180, 1490]],
];

const house = (x, y, w, h, roof, sign) => ({ x, y, w, h, roof, sign });
// Eight houses ring the plaza; six farms sit further out.
export const HOUSES = [
  house(600, 1620, 150, 120, 0, 'Bakery'), house(1040, 1620, 150, 120, 3, 'Inn'),
  house(560, 1780, 140, 112, 2, 'Post'), house(1080, 1780, 150, 118, 1, 'Smithy'),
  house(540, 2090, 138, 110, 4, ''), house(1100, 2090, 138, 110, 0, ''),
  house(700, 1520, 126, 104, 1, ''), house(950, 1520, 126, 104, 2, ''),
  house(380, 1180, 132, 106, 2, 'Farm'), house(1240, 1980, 132, 106, 0, 'Farm'),
  house(420, 2260, 140, 112, 4, 'Farm'), house(1720, 560, 126, 102, 1, ''),
  house(2580, 1620, 132, 106, 3, 'Farm'), house(860, 760, 124, 100, 0, ''),
];

export const NPCS = [
  { name: 'Elder Poppy', x: 880, y: 1790, cloak: '#7a6aa8', hat: '#f4b942', skin: '#f2c49b',
    lines: ['Mira! The Sunparcel is warm today — it wants the road.', 'Take it north to Bram at the windmill, dear. Follow the gold.'] },
  { name: 'Marta the Baker', x: 640, y: 1740, cloak: '#c94f43', hat: '#fff6df', skin: '#e8a87c',
    lines: ['Honey buns, still warm! The whole vale smells of them.', 'Mind the sheep on the mill road, they own it.'] },
  { name: 'Pip', x: 740, y: 1900, cloak: '#4f7fa8', hat: '#ef6f5c', skin: '#f7d2ae',
    lines: ['I counted twelve starshards fell last night!', 'The grove ones are biggest. I saw them glow.'] },
  { name: 'Bram the Miller', x: 700, y: 665, cloak: '#8a6d3b', hat: '#e8c15a', skin: '#d99a6c',
    lines: ['A Sunparcel? For me? The sails will sing tonight.', 'While you are out — gather me five fallen starshards.'] },
  { name: 'Fern', x: 1460, y: 1010, cloak: '#3f8f4f', hat: '#d9534f', skin: '#f2c49b',
    lines: ['Shh. The mushrooms are dreaming in colour.', 'Starshards hum if you hold them to your ear.'] },
  { name: 'Old Tam', x: 2320, y: 1060, cloak: '#66727f', hat: '#42536b', skin: '#c98a5e',
    lines: ['The stones remember every road ever walked.', 'You came by runabout? Then the east road knows you.'] },
  { name: 'Captain Rue', x: 1980, y: 2200, cloak: '#14666e', hat: '#26313d', skin: '#a86a42',
    lines: ['Lake is glass today. Perfect for drifting.', 'The falls feed her, the beacon watches her.'] },
  { name: 'Sella', x: 2860, y: 830, cloak: '#d98a3d', hat: '#7a6aa8', skin: '#f7d2ae',
    lines: ['Crystal Falls sings in three notes. Listen…', 'Light the Sunspire and the whole vale answers.'] },
];

export const SHARDS = [
  [1420, 905], [1560, 1010], [1365, 1055], [1525, 860], [1610, 940],
  [700, 520], [1180, 1330], [2280, 1085], [2980, 660], [1760, 2060],
  [420, 1320], [2640, 1080],
].map(([x, y]) => ({ x, y, taken: false }));

export function segmentDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

export function isWater(x, y) {
  const e = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  if (e < 1) return true;
  for (let i = 0; i < RIVER.length - 1; i++) {
    if (segmentDist(x, y, ...RIVER[i], ...RIVER[i + 1]) < 46) return true;
  }
  return false;
}

export function roadDist(x, y) {
  let best = Infinity;
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      best = Math.min(best, segmentDist(x, y, ...road[i], ...road[i + 1]));
    }
  }
  return best;
}

function nearestNode(x, y) {
  let best = null, bestD = Infinity;
  for (const [name, [nx, ny]] of Object.entries(ROAD_NODES)) {
    const d = dist(x, y, nx, ny);
    if (d < bestD) { bestD = d; best = name; }
  }
  return best;
}

// Dijkstra over the road graph; returns world points from -> target.
export function findRoute(fx, fy, tx, ty) {
  const start = nearestNode(fx, fy), goal = nearestNode(tx, ty);
  const adj = new Map(Object.keys(ROAD_NODES).map((n) => [n, []]));
  for (const [a, b] of ROAD_EDGES) {
    const w = dist(...ROAD_NODES[a], ...ROAD_NODES[b]);
    adj.get(a).push([b, w]); adj.get(b).push([a, w]);
  }
  const distMap = new Map([[start, 0]]);
  const prev = new Map();
  const queue = [[0, start]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [d, node] = queue.shift();
    if (node === goal) break;
    if (d > (distMap.get(node) ?? Infinity)) continue;
    for (const [next, w] of adj.get(node)) {
      const nd = d + w;
      if (nd < (distMap.get(next) ?? Infinity)) {
        distMap.set(next, nd); prev.set(next, node); queue.push([nd, next]);
      }
    }
  }
  const names = [goal];
  while (names[0] !== start && prev.has(names[0])) names.unshift(prev.get(names[0]));
  const points = [{ x: fx, y: fy }, ...names.map((n) => ({ x: ROAD_NODES[n][0], y: ROAD_NODES[n][1] })), { x: tx, y: ty }];
  // Drop near-duplicate joints so the ribbon does not kink.
  return points.filter((p, i) => i === 0 || dist(p.x, p.y, points[i - 1].x, points[i - 1].y) > 24);
}

export function routeLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1].x, points[i - 1].y, points[i].x, points[i].y);
  return total;
}

// Kept clear of trees so key spots (the bridge approach, the village
// green, the summit path) always read at a glance.
const CLEARINGS = [
  [2092, 1342, 210], [902, 2038, 180], [2978, 618, 190], [3062, 545, 170],
];

function scatterClear(x, y, margin = 0) {
  for (const [cx, cy, r] of CLEARINGS) if (dist(x, y, cx, cy) < r) return false;
  if (x < 90 || y < 210 || x > WORLD.w - 90 || y > WORLD.h - 70) return false;
  if (isWater(x, y)) return false;
  if (roadDist(x, y) < 108 + margin) return false;
  if (dist(x, y, PLAZA.x, PLAZA.y) < 330) return false;
  for (const h of HOUSES) if (dist(x, y, h.x, h.y) < 150) return false;
  for (const l of LANDMARKS) if (dist(x, y, l.x, l.y) < 150) return false;
  return true;
}

function treeKind(x, y, rng) {
  if (dist(x, y, 1480, 970) < 330) return rng() < 0.55 ? 'mushroom' : 'round';
  if (dist(x, y, 1280, 420) < 360) return 'autumn';
  if (dist(x, y, LAKE.x, LAKE.y) < 720) return rng() < 0.5 ? 'willow' : 'round';
  if (y < 520 || x > 2950) return rng() < 0.6 ? 'pine' : 'round';
  return rng() < 0.22 ? 'pine' : 'round';
}

// Trees, rocks, lamps, flowers and animals — all from one fixed seed.
export function buildScatter() {
  const rng = makeRng(20261224);
  const trees = [], rocks = [], lamps = [], flowers = [], sheep = [], deer = [];
  let guard = 0;
  while (trees.length < 430 && guard++ < 9000) {
    const x = 110 + rng() * (WORLD.w - 220);
    const y = 240 + rng() * (WORLD.h - 340);
    if (!scatterClear(x, y)) continue;
    trees.push({ x, y, kind: treeKind(x, y, rng), s: 0.7 + rng() * 0.55, phase: rng() * 6.28 });
  }
  // A planted avenue flanking the north road out of the village.
  for (let y = 1180; y <= 1560; y += 95) {
    trees.push({ x: 690, y, kind: 'round', s: 1.05, phase: y * 0.01 });
    trees.push({ x: 905, y: y + 40, kind: 'round', s: 1.0, phase: y * 0.013 });
  }
  guard = 0;
  while (rocks.length < 130 && guard++ < 4000) {
    const x = 110 + rng() * (WORLD.w - 220);
    const y = 240 + rng() * (WORLD.h - 340);
    if (!scatterClear(x, y, -30)) continue;
    rocks.push({ x, y, s: 0.5 + rng() * 1.3, phase: rng() * 6.28 });
  }
  // Road lamps every ~230 units, alternating sides.
  for (const road of ROADS) {
    let carry = 0, side = 1;
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = dist(ax, ay, bx, by);
      for (let d = 230 - carry; d < len; d += 230) {
        const t = d / len;
        const nx = -(by - ay) / len, ny = (bx - ax) / len;
        lamps.push({ x: ax + (bx - ax) * t + nx * 58 * side, y: ay + (by - ay) * t + ny * 58 * side });
        side = -side;
      }
      carry = (carry + len) % 230;
    }
  }
  guard = 0;
  while (flowers.length < 260 && guard++ < 5000) {
    const x = 110 + rng() * (WORLD.w - 220);
    const y = 240 + rng() * (WORLD.h - 340);
    if (isWater(x, y) || roadDist(x, y) < 60) continue;
    flowers.push({ x, y, hue: Math.floor(rng() * 4), s: 0.7 + rng() * 0.8 });
  }
  for (const [cx, cy] of [[420, 1420], [1720, 560], [2620, 1760]]) {
    for (let i = 0; i < 6; i++) {
      sheep.push({ x: cx + (rng() - 0.5) * 260, y: cy + (rng() - 0.5) * 190, angle: rng() * 6.28, phase: rng() * 6.28, vx: 0, vy: 0 });
    }
  }
  for (const [cx, cy] of [[1120, 420], [2150, 760], [560, 2050]]) {
    for (let i = 0; i < 3; i++) {
      deer.push({ x: cx + (rng() - 0.5) * 220, y: cy + (rng() - 0.5) * 160, angle: rng() * 6.28, phase: rng() * 6.28, vx: 0, vy: 0 });
    }
  }
  return { trees, rocks, lamps, flowers, sheep, deer };
}

export function buildColliders(scatter) {
  const colliders = [];
  for (const h of HOUSES) colliders.push({ x: h.x, y: h.y - 6, r: h.w * 0.42 });
  colliders.push({ x: 820, y: 1605, r: 62 }); // clocktower base
  colliders.push({ x: WINDMILL.x, y: WINDMILL.y, r: 74 });
  colliders.push({ x: BEACON.x, y: BEACON.y, r: 66 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    colliders.push({ x: STONES.x + Math.cos(a) * STONES.rx, y: STONES.y + Math.sin(a) * STONES.ry, r: 30 });
  }
  for (const t of scatter.trees) colliders.push({ x: t.x, y: t.y, r: 17 * t.s });
  for (const r of scatter.rocks) if (r.s > 1.05) colliders.push({ x: r.x, y: r.y, r: 22 * r.s });
  return colliders;
}
