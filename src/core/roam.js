import { hub, register } from './hub.js';
import { elevation, elevations } from './terrain.js';
import { PI, areas, buildings, cos, floor, hypot, key, max, min, nearest, sea, sin } from './network.js';
import { perimeter } from '../data/boundary.js';
register({ get solids() { return solids }, get borderBands() { return borderBands }, get obstacleCell() { return obstacleCell }, get insideRing() { return insideRing }, set insideRing(v) { insideRing = v }, get insideTown() { return insideTown }, set insideTown(v) { insideTown = v }, get localObstacle() { return localObstacle }, set localObstacle(v) { localObstacle = v }, get solidBox() { return solidBox }, set solidBox(v) { solidBox = v }, get solidCircle() { return solidCircle }, set solidCircle(v) { solidCircle = v }, get noObstacles() { return noObstacles }, get cameraClearance() { return cameraClearance }, set cameraClearance(v) { cameraClearance = v }, get resolveMove() { return resolveMove }, set resolveMove(v) { resolveMove = v }, get freeSpot() { return freeSpot }, set freeSpot(v) { freeSpot = v } });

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
for (const [, p] of buildings) localObstacle(p, 'building');
for (const [kind, p] of areas)
  if (kind === 'water') localObstacle(p, 'water');
solidBox(-754, -999, 96, 60, -1.55);
solidBox(-2262, -3674, 124, 145, .12);
const noObstacles = [];

// Query the same footprints as the physics code. Storing a second, densely
// sampled copy of every wall just for a 10 metre camera ray is expensive.
function cameraClearance(x, z, a, d) {
  const dx = -sin(a), dz = cos(a);
  const x1 = x + dx * (d + 1), z1 = z + dz * (d + 1);
  const left = min(x,x1), right = max(x,x1), top = min(z,z1), bottom = max(z,z1);
  for (let i = floor(left / obstacleCell); i <= floor(right / obstacleCell); i++)
    for (let j = floor(top / obstacleCell); j <= floor(bottom / obstacleCell); j++) {
      const list = solids.get(i * 10000 + j);
      if (!list) continue;
      for (const obj of list) {
        if (obj.type !== 'building' || left > obj.right || right < obj.left ||
            top > obj.bottom || bottom < obj.top) continue;
        const p = obj.p;
        for (let k = 0, l = p.length - 2; k < p.length; l = k, k += 2) {
          const X = p[l] - x, Z = p[l+1] - z, u = p[k] - p[l], v = p[k+1] - p[l+1];
          const det = dx * v - dz * u;
          if (!det) continue;
          const s = (X * dz - Z * dx) / det;
          if (s < 0 || s > 1) continue;
          const t = (X * v - Z * u) / det;
          if (t > 0 && t < d + 1) d = max(.5, t - 1)
        }
      }
    }
  return d
}

function resolveMove(X, Z, a, placing = false, walking = false, track = null) {
  if (!insideTown(X, Z) || elevation(X, Z) < .1 || (!elevations && insideRing(X,Z,sea))) return null;
  const deck=hub.roadMove(X,Z,a,placing,walking,track);
  if (deck!==undefined) return deck;
  const list = solids.get(key(X, Z, obstacleCell)) || noObstacles;
  const radius = walking ? .32 : 1.02, reach = walking ? 0 : 1;
  const dx = sin(a) * 1.14, dz = -cos(a) * 1.14;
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
        for (let l = -reach; l <= reach; l++) {
          const rx = X + dx * l - x0,
            rz = Z + dz * l - z0,
            t = max(0, min(1, (rx * u + rz * v) / len));
          const nx = rx - u * t,
            nz = rz - v * t,
            d2 = nx * nx + nz * nz;
          if (d2 >= radius * radius) continue;
          if (placing || d2 < .000001) return null;
          const amount = (radius + .001) / Math.sqrt(d2) - 1;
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
function freeSpot(X, Z, a, walking = false, track = null) {
  if (!insideTown(X, Z)) return null;
  for (let radius = 0; radius <= 75; radius += 3) {
    const steps = max(1, radius * 2);
    for (let i = 0; i < steps; i++) {
      const b = i * PI * 2 / steps;
      const pt = resolveMove(X + radius * cos(b), Z + radius * sin(b), a, true, walking, track);
      if (pt && (!walking || hub.outsideCoupe(pt.x,pt.z))) return pt
    }
  }
  return null
}

export { solids, borderBands, obstacleCell, insideRing, insideTown, localObstacle, solidBox, solidCircle, noObstacles, cameraClearance, resolveMove, freeSpot };
