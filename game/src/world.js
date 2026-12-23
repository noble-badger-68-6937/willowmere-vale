// The valley itself: landmarks, roads, buildings, trees, people and the
// route graph the golden guide-line follows. Everything is placed by
// hand or by a seeded scatter, so the world is the same every visit.

import { WORLD_W, WORLD_H, makeRng, dist, clamp } from './config.js';

export const LANDMARKS = [
  { id: 'village', name: 'Brindleford Village', icon: '⌂', x: 820, y: 1720, r: 300,
    blurb: 'Coral roofs, a clocktower and the best plum tarts in the vale.' },
  { id: 'windmill', name: 'Tallow Windmill', icon: '✿', x: 620, y: 600, r: 210,
    blurb: 'Its sails have turned since before anyone can remember.' },
  { id: 'grove', name: 'Mushroom Grove', icon: '🍄', x: 1480, y: 970, r: 260,
    blurb: 'Caps as big as umbrellas. Starshards fall here at night.' },
  { id: 'emberwood', name: 'Emberwood', icon: '🍂', x: 1280, y: 420, r: 280,
    blurb: 'Autumn all year round, and the leaves never quite land.' },
  { id: 'stones', name: 'The Old Stones', icon: '◆', x: 2320, y: 1150, r: 220,
    blurb: 'Nine stones, one hum. Nobody agrees what they count.' },
  { id: 'lake', name: 'Willowmere Lake', icon: '≈', x: 2050, y: 1860, r: 420,
    blurb: 'Still as glass at dawn; the dock boats leave at first light.' },
  { id: 'falls', name: 'Crystal Falls', icon: '✦', x: 2920, y: 740, r: 240,
    blurb: 'The river leaps off the cliff in a sheet of rainbows.' },
  { id: 'beacon', name: 'Sunspire Beacon', icon: '☀', x: 3120, y: 380, r: 230,
    blurb: 'Light it at dusk and the whole vale answers with lanterns.' },
];

export const LAKE = { x: 2050, y: 1880, rx: 580, ry: 330 };
// The river runs from Crystal Falls down to the lake's north shore.
export const RIVER = [
  [2920, 800], [2760, 980], [2560, 1150], [2400, 1330],
  [2280, 1500], [2200, 1640], [2140, 1760],
];

// Road graph: the golden route is a shortest path over these nodes.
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
  ['village', 'crossroads'], ['crossroads', 'grove'], ['grove', 'emberwood'],
  ['crossroads', 'bridge'], ['bridge', 'stones'], ['stones', 'fallsfoot'],
  ['fallsfoot', 'falls'], ['falls', 'summitpath'], ['summitpath', 'beacon'],
  ['village', 'southfield'], ['southfield', 'dockroad'], ['dockroad', 'dock'],
  ['dockroad', 'lakeshore'], ['lakeshore', 'bridge'], ['grove', 'bridge'],
  ['northgate', 'crossroads'],
];

// Curved road ribbons painted on the ground (through the graph nodes).
export const ROADS = [
  [[820, 2050], [820, 1830], [795, 1460], [715, 1060], [645, 690], [628, 625]],
  [[820, 1830], [1180, 1490], [1470, 1090], [1480, 985]],
  [[1470, 1090], [1310, 580], [1285, 450]],
  [[1180, 1490], [1990, 1345], [2320, 1225], [2700, 940], [2895, 805]],
  [[2895, 805], [3035, 555], [3120, 420]],
  [[820, 1900], [1050, 2180], [1390, 2090], [2010, 2235]],
  [[1390, 2090], [1640, 1960], [1990, 1345]],
  [[1470, 1090], [1990, 1345]],
];

export const HOUSES = [
  // Brindleford village ring around the plaza
  { x: 600, y: 1620, w: 150, h: 110, roof: '#d9534a', wall: '#f6e7c8', sign: 'Bakery' },
  { x: 1045, y: 1625, w: 145, h: 108, roof: '#1f8a8c', wall: '#f7d9c4', sign: 'Inn' },
  { x: 575, y: 1860, w: 138, h: 104, roof: '#7a4a8c', wall: '#f6e7c8', sign: 'Post' },
  { x: 1060, y: 1875, w: 150, h: 112, roof: '#d9534a', wall: '#fdf0d5', sign: 'Smithy' },
  { x: 665, y: 1485, w: 128, h: 96, roof: '#1f8a8c', wall: '#f7d9c4' },
  { x: 985, y: 1480, w: 132, h: 98, roof: '#e8873a', wall: '#f6e7c8' },
  { x: 470, y: 1740, w: 120, h: 92, roof: '#d9534a', wall: '#fdf0d5' },
  { x: 1175, y: 1745, w: 124, h: 94, roof: '#1f8a8c', wall: '#f6e7c8' },
  // Outlying farms and cottages
  { x: 430, y: 920, w: 132, h: 100, roof: '#d9534a', wall: '#f6e7c8', sign: 'Farm' },
  { x: 1080, y: 760, w: 120, h: 92, roof: '#7a4a8c', wall: '#f7d9c4' },
  { x: 1760, y: 820, w: 126, h: 96, roof: '#1f8a8c', wall: '#fdf0d5', sign: 'Herbalist' },
  { x: 2520, y: 1520, w: 130, h: 98, roof: '#e8873a', wall: '#f6e7c8' },
  { x: 1880, y: 2320, w: 128, h: 96, roof: '#1f8a8c', wall: '#f7d9c4', sign: 'Dock' },
  { x: 330, y: 2150, w: 134, h: 100, roof: '#7a4a8c', wall: '#f6e7c8' },
];

export const NPCS = [
  { id: 'poppy', name: 'Elder Poppy', x: 880, y: 1790, home: [880, 1790], wander: 60,
    cloak: '#7a4a8c', hat: '#ffc53d', skin: '#f2c49b',
    lines: ['Mira! The Sunparcel must reach the windmill before dusk.',
      'Follow the golden route, dear. It never lies.'] },
  { id: 'marta', name: 'Marta the Baker', x: 690, y: 1745, home: [690, 1745], wander: 45,
    cloak: '#d9534a', hat: '#fff7e6', skin: '#c98a5e',
    lines: ['Plum tarts, still warm!', 'The clocktower bell rings on the hour.'] },
  { id: 'pip', name: 'Pip', x: 760, y: 1880, home: [820, 1860], wander: 170,
    cloak: '#12808a', hat: '#ff6b4a', skin: '#f2c49b',
    lines: ['I hid a starshard by the big mushroom!', 'Race you to the bridge!'] },
  { id: 'bram', name: 'Bram the Miller', x: 700, y: 665, home: [700, 665], wander: 55,
    cloak: '#8a5a36', hat: '#f2c94c', skin: '#e0a878',
    lines: ['Mind the sails, courier.', 'Flour for the whole vale, ground by wind.'] },
  { id: 'fern', name: 'Fern', x: 1430, y: 1010, home: [1430, 1010], wander: 120,
    cloak: '#2c7a47', hat: '#e4572e', skin: '#a86b42',
    lines: ['The grove glows after rain.', 'Starshards sing if you hold them close.'] },
  { id: 'tam', name: 'Old Tam', x: 2285, y: 1205, home: [2285, 1205], wander: 40,
    cloak: '#67737f', hat: '#22303c', skin: '#f2c49b',
    lines: ['Nine stones. I counted again this morning.', 'They hum louder near dusk.'] },
  { id: 'rue', name: 'Captain Rue', x: 1985, y: 2205, home: [1985, 2205], wander: 70,
    cloak: '#1d7fa8', hat: '#d9534a', skin: '#8a5a3b',
    lines: ['Lake is calm. Good rowing weather.', 'Mind the shallows by the reeds.'] },
  { id: 'sella', name: 'Sella', x: 2830, y: 845, home: [2830, 845], wander: 90,
    cloak: '#8b6fd8', hat: '#7fe3e0', skin: '#f2c49b',
    lines: ['The falls throw rainbows at noon.', 'The summit path starts just east.'] },
];

export const SHARDS = [
  [1420, 905], [1560, 1010], [1365, 1055], [1525, 860], [1610, 940],
  [700, 520], [1180, 1330], [2280, 1085], [2980, 660], [1760, 2060],
  [420, 1320], [2640, 1080],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

export function isWater(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  if (dx * dx + dy * dy < 1) return true;
  for (let i = 0; i < RIVER.length - 1; i++) {
    if (segmentDist(x, y, RIVER[i], RIVER[i + 1]) < 46) return true;
  }
  return false;
}

export function segmentDist(px, py, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const t = clamp(((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy), 0, 1);
  return dist(px, py, a[0] + vx * t, a[1] + vy * t);
}

export function roadDist(x, y) {
  let best = 1e9;
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      best = Math.min(best, segmentDist(x, y, road[i], road[i + 1]));
    }
  }
  return best;
}

// Shortest road route from a point to a target, as a list of waypoints.
export function findRoute(fromX, fromY, toX, toY) {
  const ids = Object.keys(ROAD_NODES);
  const nearest = (x, y) => ids.reduce((best, id) =>
    dist(x, y, ...ROAD_NODES[id]) < dist(x, y, ...ROAD_NODES[best]) ? id : best, ids[0]);
  const start = nearest(fromX, fromY), goal = nearest(toX, toY);
  const cost = { [start]: 0 }, prev = {}, open = new Set([start]);
  while (open.size) {
    let cur = null;
    for (const id of open) if (cur === null || cost[id] < cost[cur]) cur = id;
    if (cur === goal) break;
    open.delete(cur);
    for (const [a, b] of ROAD_EDGES) {
      const next = a === cur ? b : b === cur ? a : null;
      if (!next) continue;
      const c = cost[cur] + dist(...ROAD_NODES[cur], ...ROAD_NODES[next]);
      if (cost[next] === undefined || c < cost[next]) {
        cost[next] = c; prev[next] = cur; open.add(next);
      }
    }
  }
  const path = [];
  for (let id = goal; id; id = prev[id]) path.unshift(ROAD_NODES[id]);
  return [[fromX, fromY], ...path, [toX, toY]];
}

export function routeLength(points) {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    total += dist(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
  }
  return total;
}

function scatterClear(x, y, margin) {
  if (x < 90 || y < 90 || x > WORLD_W - 90 || y > WORLD_H - 90) return false;
  if (isWater(x, y)) return false;
  if (roadDist(x, y) < margin) return false;
  if (dist(x, y, 820, 1780) < 330) return false;          // village plaza
  for (const h of HOUSES) if (dist(x, y, h.x, h.y) < 150) return false;
  for (const lm of LANDMARKS) if (dist(x, y, lm.x, lm.y) < 120) return false;
  return true;
}

// Seeded scatter of trees, rocks, lamps and critters for the whole vale.
export function buildScatter() {
  const rng = makeRng(20261224);
  const trees = [], rocks = [], lamps = [], flowers = [], sheep = [], deer = [];
  const treeKind = (x, y) => {
    if (dist(x, y, 1280, 420) < 430) return 'autumn';
    if (dist(x, y, 1480, 970) < 330) return rng() < 0.55 ? 'mushroom' : 'round';
    if (x > 2350 || y < 520) return rng() < 0.72 ? 'pine' : 'round';
    if (dist(x, y, 2050, 1880) < 760) return rng() < 0.6 ? 'willow' : 'round';
    return rng() < 0.82 ? 'round' : 'pine';
  };
  for (let i = 0; i < 1500 && trees.length < 430; i++) {
    const x = 80 + rng() * (WORLD_W - 160), y = 80 + rng() * (WORLD_H - 160);
    if (!scatterClear(x, y, 78)) continue;
    trees.push({ x, y, kind: treeKind(x, y), s: 0.8 + rng() * 0.65, seed: rng() * 10 });
  }
  // A proud avenue of round trees flanking the village north road.
  for (let y = 1180; y <= 1560; y += 95) {
    trees.push({ x: 690, y, kind: 'round', s: 1.15, seed: y });
    trees.push({ x: 905, y: y + 40, kind: 'round', s: 1.05, seed: y + 3 });
  }
  for (let i = 0; i < 500 && rocks.length < 130; i++) {
    const x = 80 + rng() * (WORLD_W - 160), y = 80 + rng() * (WORLD_H - 160);
    if (!scatterClear(x, y, 62)) continue;
    rocks.push({ x, y, s: 0.6 + rng() * 1.1, seed: rng() * 10 });
  }
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = dist(ax, ay, bx, by), steps = Math.floor(len / 230);
      for (let k = 1; k < steps; k++) {
        const t = k / steps;
        const side = k % 2 ? 1 : -1;
        const nx = -(by - ay) / len, ny = (bx - ax) / len;
        lamps.push({ x: ax + (bx - ax) * t + nx * 58 * side,
                     y: ay + (by - ay) * t + ny * 58 * side });
      }
    }
  }
  for (let i = 0; i < 260; i++) {
    const x = 80 + rng() * (WORLD_W - 160), y = 80 + rng() * (WORLD_H - 160);
    if (isWater(x, y) || roadDist(x, y) < 55) continue;
    flowers.push({ x, y, hue: rng(), s: 0.7 + rng() * 0.9, seed: rng() * 10 });
  }
  const flock = (cx, cy, n, list) => {
    for (let i = 0; i < n; i++) {
      list.push({ x: cx + (rng() - 0.5) * 260, y: cy + (rng() - 0.5) * 190,
        home: [cx, cy], phase: rng() * 10, dir: rng() * 6.28, vx: 0, vy: 0 });
    }
  };
  flock(420, 1420, 7, sheep); flock(1720, 560, 6, sheep); flock(2620, 1760, 6, sheep);
  flock(1120, 420, 4, deer); flock(2150, 760, 4, deer); flock(560, 2050, 3, deer);
  return { trees, rocks, lamps, flowers, sheep, deer };
}

// Solid circles the player and the runabout cannot walk through.
export function buildColliders(scatter) {
  const colliders = [];
  for (const h of HOUSES) colliders.push({ x: h.x, y: h.y - 6, r: h.w * 0.42 });
  colliders.push({ x: 820, y: 1605, r: 62 });       // clocktower
  colliders.push({ x: 620, y: 600, r: 74 });        // windmill
  colliders.push({ x: 3120, y: 380, r: 66 });       // beacon
  for (let i = 0; i < 9; i++) {                     // old stones ring
    const a = (i / 9) * Math.PI * 2;
    colliders.push({ x: 2320 + Math.cos(a) * 105, y: 1150 + Math.sin(a) * 78, r: 30 });
  }
  for (const t of scatter.trees) colliders.push({ x: t.x, y: t.y, r: 17 * t.s });
  for (const r of scatter.rocks) if (r.s > 0.95) colliders.push({ x: r.x, y: r.y, r: 26 * r.s });
  return colliders;
}
