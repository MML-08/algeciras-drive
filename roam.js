'use strict';
// Driving is independent of the street index. Test a short capsule against
// nearby edges, including when there are no mapped roads for kilometres.
const solids = new Map(),
  borderBands = new Map();
const obstacleCell = 20;

function insideRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if ((ring[i + 1] > z) !== (ring[j + 1] > z) &&
      x < (ring[j] - ring[i]) * (z - ring[i + 1]) / (ring[j + 1] - ring[i + 1]) + ring[i]) inside = !inside;
  }
  return inside
}

function insideTown(x, z) {
  const edges = borderBands.get(floor(z / 40));
  if (!edges) return false;
  let inside = false;
  for (const [a, b, u, v] of edges) {
    if ((b > z) !== (b + v > z) && x < a + u * (z - b) / v) inside = !inside
  }
  return inside
}

function localObstacle(p, type = 'wall') {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    left = min(left, p[i]);
    right = max(right, p[i]);
    top = min(top, p[i + 1]);
    bottom = max(bottom, p[i + 1])
  }
  const obstacle = {
    p,
    type,
    left: left - 3,
    right: right + 3,
    top: top - 3,
    bottom: bottom + 3
  };
  for (let i = floor(obstacle.left / obstacleCell); i <= floor(obstacle.right / obstacleCell); i++) {
    for (let j = floor(obstacle.top / obstacleCell); j <= floor(obstacle.bottom / obstacleCell); j++) {
      const id = i * 10000 + j;
      if (!solids.has(id)) solids.set(id, []);
      solids.get(id).push(obstacle)
    }
  }
}

function solidBox(x, z, w, d, a = 0, type) {
  const p = [];
  for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ]) {
    p.push(x + .5 * (u * w * cos(a) - v * d * sin(a)), z + .5 * (u * w * sin(a) + v * d * cos(a)))
  }
  localObstacle(p, type)
}

function solidCircle(x, z, r) {
  const p = [];
  for (let i = 0; i < 24; i++) p.push(x + r * cos(i * PI / 12), z + r * sin(i * PI / 12));
  localObstacle(p)
}
for (let i = 0; i < perimeter.length; i += 2) {
  const j = (i + 2) % perimeter.length,
    a = perimeter[i],
    b = perimeter[i + 1],
    u = perimeter[j] - a,
    v = perimeter[j + 1] - b;
  for (let k = floor(min(b, b + v) / 40); k <= floor(max(b, b + v) / 40); k++) {
    if (!borderBands.has(k)) borderBands.set(k, []);
    borderBands.get(k).push([a, b, u, v])
  }
  const steps = Math.ceil(hypot(u, v) / 30);
  for (let n = 0; n < steps; n++) localObstacle([a + u * n / steps, b + v * n / steps, a + u * (n + 1) /
    steps, b + v * (n + 1) / steps
  ], 'limit')
}
for (const [, p] of buildings) localObstacle(p);
for (const [kind, p] of areas)
  if (kind === 'water') localObstacle(p, 'water');
solidCircle(-654, -129, 8.1);
solidCircle(-499.5, 111.5, 23);
solidCircle(-1755, -1031, 54);
solidCircle(1227, 5862, 5);
solidCircle(-396, 383, 3.35);
solidBox(-700, -102, 28, 35, -1.77);
solidBox(-596, -111, 8, 20, 1.28);
solidBox(-754, -999, 96, 60, -1.55);
solidBox(-2262, -3674, 124, 145, .12);
const noObstacles = [];

function resolveMove(X, Z, a, placing = false) {
  if (!insideTown(X, Z) || elevation(X, Z) < .1) return null;
  const list = solids.get(key(X, Z, obstacleCell)) || noObstacles;
  const dx = sin(a) * 1.14,
    dz = -cos(a) * 1.14;
  let contact = false;
  for (let pass = 0; pass < 3; pass++) {
    let corrected = false;
    for (const obj of list) {
      if (X < obj.left || X > obj.right || Z < obj.top || Z > obj.bottom) continue;
      const p = obj.p;
      if (obj.type === 'water') {
        const road = nearest(X, Z);
        if (road && road.dist < road.s.w / 2) continue
      }
      if (placing && insideRing(X, Z, p)) return null;
      for (let j = 0; j < p.length; j += 2) {
        const k = (j + 2) % p.length,
          x0 = p[j],
          z0 = p[j + 1],
          u = p[k] - x0,
          v = p[k + 1] - z0;
        const len = u * u + v * v;
        if (!len) continue;
        for (let l = -1; l <= 1; l++) {
          const rx = X + dx * l - x0,
            rz = Z + dz * l - z0,
            t = max(0, min(1, (rx * u + rz * v) / len));
          const nx = rx - u * t,
            nz = rz - v * t,
            d2 = nx * nx + nz * nz;
          if (d2 >= 1.02 * 1.02) continue;
          if (placing || d2 < .000001) return null;
          const amount = 1.021 / Math.sqrt(d2) - 1;
          X += nx * amount;
          Z += nz * amount;
          corrected = contact = true
        }
      }
    }
    if (!corrected) break
  }
  if (contact && (!insideTown(X, Z) || elevation(X, Z) < .1)) return null;
  return {
    x: X,
    z: Z,
    contact
  }
}
// Choose a clear spot near the selected map point, never inside a footprint.
function freeSpot(X, Z, a) {
  if (!insideTown(X, Z)) return null;
  for (let radius = 0; radius <= 75; radius += 3) {
    const steps = max(1, radius * 2);
    for (let i = 0; i < steps; i++) {
      const b = i * PI * 2 / steps;
      const pt = resolveMove(X + radius * cos(b), Z + radius * sin(b), a, true);
      if (pt) return pt
    }
  }
  return null
}
