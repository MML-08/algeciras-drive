'use strict';
const $ = id => document.getElementById(id),
  T = THREE,
  PI = Math.PI,
  {
    sin,
    cos,
    hypot,
    atan2,
    abs,
    min,
    max,
    floor
  } = Math;
const [roads, buildings, areas, sea] = CITY;
const renderer = new T.WebGLRenderer({
  canvas: $('game'),
  antialias: true,
  powerPreference: 'low-power'
});
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(63, 1, .13, 3400);
scene.background = new T.Color(0xc9ebf5);
scene.fog = new T.FogExp2(0xc6e4ed, .0022);
const material = new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide
});
let seed = 211,
  rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296),
  pick = a => a[floor(rand() * a.length)];
const rgb = new Map();

function col(c) {
  if (!rgb.has(c)) rgb.set(c, new T.Color(c));
  return rgb.get(c)
}
let pos = [],
  colors = [];

function tri(a, b, c, k, f = 1) {
  pos.push(...a, ...b, ...c);
  let v = col(k);
  for (let i = 0; i < 3; i++) colors.push(v.r * f, v.g * f, v.b * f)
}

function quad(a, b, c, d, k, f) {
  tri(a, b, c, k, f);
  tri(a, c, d, k, f)
}

function mesh(mat = material) {
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  pos = [];
  colors = [];
  return new T.Mesh(g, mat)
}

function box(x, y, z, w, h, d, c, a = 0) {
  let u = cos(a) * w / 2,
    v = sin(a) * w / 2,
    r = -sin(a) * d / 2,
    s = cos(a) * d / 2;
  let b = [
      [x - u - r, y, z - v - s],
      [x + u - r, y, z + v - s],
      [x + u + r, y, z + v + s],
      [x - u + r, y, z - v + s]
    ],
    t = b.map(([x, y, z]) => [x, y + h, z]);
  for (let i = 0; i < 4; i++) {
    let j = (i + 1) % 4;
    quad(b[i], b[j], t[j], t[i], c, [.63, .8, 1, .52][i])
  }
  quad(...t, c, 1.12)
}

function strip(x, z, X, Z, w, y, k) {
  let d = hypot(X - x, Z - z) || 1,
    u = (Z - z) * w / d / 2,
    v = (x - X) * w / d / 2;
  quad([x - u, y, z - v], [x + u, y, z + v], [X + u, y, Z + v], [X - u, y, Z - v], k)
}

function disc(x, y, z, r, d, c, n = 12) {
  let prev = [x + r, y, z];
  for (let i = 1; i <= n; i++) {
    let a = i * 2 * PI / n,
      p = [x + r * cos(a), y, z + d * sin(a)];
    tri([x, y, z], prev, p, c);
    prev = p
  }
}

function polygon(p, y, c) {
  let pts = [];
  for (let i = 0; i < p.length; i += 2) pts.push(new T.Vector2(p[i], p[i + 1]));
  for (let face of T.ShapeUtils.triangulateShape(pts, [])) tri(...face.map(i => [p[i * 2], y, p[i * 2 +
    1]]), c)
}

function blob(x, y, z, w, h, d, c, n = 7) {
  let prev;
  for (let j = 0; j <= 4; j++) {
    let a = j * PI / 4,
      ring = [];
    for (let i = 0; i < n; i++) {
      let b = i * PI * 2 / n;
      ring.push([x + w * sin(a) * cos(b), y + h * cos(a), z + d * sin(a) * sin(b)])
    }
    if (prev)
      for (let i = 0; i < n; i++) {
        let k = (i + 1) % n;
        quad(prev[i], prev[k], ring[k], ring[i], c, (1.27 - j * .17) * (1 + .12 * sin(i)))
      }
    prev = ring
  }
}

function palm(x, z, h = 8) {
  const q = h / 8;
  box(x, 0, z, .36, h, .36, 0x966444, .4);
  for (let j = 0; j < h; j += .65) box(x, j, z, .41, .13, .41, 0x72503c, .4);
  for (let i = 0; i < 15; i++) {
    let a = i * 2.4,
      r = (i < 9 ? 3.6 : 2.4) * q,
      u = cos(a) * r,
      v = sin(a) * r,
      l = (i < 9 ? 1 : 2.1) * q;
    let b = [x, h, z],
      tip = [x + u, h + l - 1.6 * q, z + v],
      m = [x + u * .48, h + l, z + v * .48];
    for (let s of [-1, 1]) {
      let side = [m[0] - s * v * .155, m[1] - .42, m[2] + s * u * .155],
        c = pick([0x348249, 0x58a13f, 0x27693e, 0x83b83d, 0x459443]);
      tri(b, m, side, c);
      tri(m, tip, side, c, .79);
      for (let j = 2; j < 7; j++) {
        let t = j / 8;
        tri([x + u * t, h + l * sin(PI * t) - t * .55, z + v * t], [x + u * (t + .14), h + l * sin(PI * (t +
          .14)) - .3, z + v * (t + .14)], [x + u * (t + .24) - s * v * .17, h + l * sin(PI * t) - 1.12,
          z + v * (t + .24) + s * u * .17
        ], c, .85)
      }
    }
  }
}

function lamp(x, z, dir) {
  box(x, 0, z, .13, 8, .13, 0x435560);
  box(x, 7.92, z + 0.01, .14, .18, .16, 0x344653);
  box(x + dir * 1.1, 8, z, 2.3, .12, .15, 0x435560);
  box(x + dir * 2.1, 7.88, z, 1, .15, .45, 0xd4e1df)
}
const junctions = new Map(),
  segments = [],
  cells = new Map(),
  index = new Map(),
  cellSize = 120;

function key(x, z, s = cellSize) {
  return floor(x / s) * 10000 + floor(z / s)
}

function add(x, z, fn) {
  let k = key(x, z);
  if (!cells.has(k)) cells.set(k, []);
  cells.get(k).push(fn)
}

function road(s) {
  let {
    x,
    z,
    X,
    Z,
    w,
    d,
    name
  } = s, dx = (X - x) / d, dz = (Z - z) / d;
  for (let [width, y, c] of [
      [w + 3.8, .09, 0xd6c9b4],
      [w + .56, .115, 0xf4eee2],
      [w, .13, 0x515966]
    ]) {
    strip(x, z, X, Z, width, y, c);
    disc(x, y, z, width / 2, width / 2, c);
    disc(X, y, Z, width / 2, width / 2, c)
  }
  if (w >= 9) {
    for (let side of [-1, 1]) {
      let u = side * dz * (w / 2 - .35),
        v = -side * dx * (w / 2 - .35);
      strip(x + u, z + v, X + u, Z + v, .13, .148, 0xfff9df)
    }
    for (let i = 1; i < d - 1; i += 7) strip(x + dx * i, z + dz * i, x + dx * min(d, i + 3.3), z + dz * min(
      d, i + 3.3), .17, .155, 0xfffced);
  }
  if (name === 'Paseo Juan Pérez Arriate' && Z < z && z < -900 && z > -1405) {
    for (let i = 0; i < d; i += 4) {
      let u = x + dx * i - dz * 7.7,
        v = z + dz * i + dx * 7.7;
      box(u, 0, v, .14, 1.28, .14, 0x476171);
      for (let y of [.5, 1.2]) box(u + dx * 2, y, v + dz * 2, .1, .09, 4.1, 0xc0d1cb, atan2(-dx, dz))
    }
  }
}
for (let [name, w, p] of roads)
  for (let i = 2; i < p.length; i += 2) {
    let [x, z, X, Z] = p.slice(i - 2, i + 2), d = hypot(X - x, Z - z);
    if (!d) continue;
    let s = {
      x,
      z,
      X,
      Z,
      w,
      d,
      name
    };
    segments.push(s);
    for (let [a, b] of [
        [x, z],
        [X, Z]
      ]) {
      let k = a + ',' + b,
        entry = junctions.get(k) || {
          count: 0,
          a,
          b,
          width: 0
        };
      entry.count++;
      entry.width = max(entry.width, w);
      junctions.set(k, entry)
    }
    for (let j = 0; j <= d; j += 40) {
      let k = key(x + (X - x) * j / d, z + (Z - z) * j / d, 48);
      if (!index.has(k)) index.set(k, []);
      index.get(k).push(s)
    }
    let parts = Math.ceil(d / 110);
    for (let j = 0; j < parts; j++) {
      let a = j / parts,
        b = (j + 1) / parts;
      let sub = {
        x: x + (X - x) * a,
        z: z + (Z - z) * a,
        X: x + (X - x) * b,
        Z: z + (Z - z) * b,
        w,
        d: d / parts,
        name
      };
      add((sub.x + sub.X) / 2, (sub.z + sub.Z) / 2, () => road(sub))
    }
  }
for (let {
    count,
    a,
    b,
    width
  }
  of junctions.values()) {
  if (count >= 3 && width >= 9) add(a, b, () => disc(a, .159, b, width * .56, width * .56, 0x515966, 16))
}

function nearest(x, z, all = false) {
  let best = Infinity,
    hit;

  function scan(s) {
    let dx = s.X - s.x,
      dz = s.Z - s.z,
      t = max(0, min(1, ((x - s.x) * dx + (z - s.z) * dz) / (s.d * s.d))),
      X = s.x + t * dx,
      Z = s.z + t * dz,
      dist = hypot(x - X, z - Z),
      score = dist - s.w * .42;
    if (score < best) {
      best = score;
      hit = {
        s,
        x: X,
        z: Z,
        dist
      }
    }
  }
  if (all) segments.forEach(scan);
  else {
    let k = key(x, z, 48);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) index.get(k + i * 10000 + j)?.forEach(scan)
  }
  return hit
}
const paints = [0xfff4db, 0xfff5e6, 0xffdfad, 0xe29b77, 0xfffaf0, 0xffcc88, 0xeac6ac, 0xe8edeb, 0xfff4d5,
  0xf6c29d
];

function building(h, p, detail) {
  let c = pick(paints),
    roof = pick([0xd69169, 0xb9694a, 0xe3d5c6, 0xd7bda0]);
  polygon(p, h, roof);
  let sign = 0;
  for (let i = 0; i < p.length; i += 2) {
    let j = (i + 2) % p.length;
    sign += p[i] * p[j + 1] - p[j] * p[i + 1]
  }
  for (let i = 0; i < p.length; i += 2) {
    let j = (i + 2) % p.length,
      x = p[i],
      z = p[i + 1],
      X = p[j],
      Z = p[j + 1],
      d = hypot(X - x, Z - z);
    if (!d) continue;
    let u = (X - x) / d,
      v = (Z - z) / d,
      n = Math.sign(sign),
      light = .76 + .23 * (v - u * .45) * n;

    function wall(t, w, y, H, k, r = 0, f = 1) {
      let a = x + t * u + v * n * r,
        b = z + t * v - u * n * r;
      quad([a, y, b], [a + w * u, y, b + w * v], [a + w * u, y + H, b + w * v], [a, y + H, b], k, light * f)
    }
    wall(0, d, 0, h, c);
    wall(0, d, h - .35, .4, 0xfff8ea, .035);
    if (!detail || d < 2.6) continue;
    let cols = min(13, floor(d / 2.95)),
      step = d / cols;
    let shade = pick([0x334f62, 0x435664, 0x446475, 0x456470]);
    wall(0, d, 0, .7, 0xa99a8f, .04);
    for (let y = 1; y < h - 1.6; y += 3.14)
      for (let k = 0; k < cols; k++) {
        let t = step * (k + .5),
          w = min(step * .58, 1.7);
        wall(t - w / 2 - .1, w + .2, y - .12, 1.74, 0xfffbdf, .06);
        wall(t - w / 2, w, y, 1.5, shade, .09);
        wall(t - w / 2, w, y + 1.23, .27, 0x233d4b, .1);
        if (y > 3 && k % 2 === 0) {
          wall(t - w * .76, w * 1.52, y - .24, .22, 0xfff6df, .38);
          wall(t - w * .76, w * 1.52, y + .42, .09, 0x415162, .38)
        }
        if (y === 1 && k % 3 === 0) {
          wall(t - w * .76, w * 1.52, 2.4, .48, pick([0x16877c, 0xcf5038, 0xffb345]), .35)
        }
      }
  }
}
const walls = new Map();
for (let [h, p] of buildings) {
  add(p[0], p[1], detail => building(h, p, detail));
  for (let i = 0; i < p.length; i += 2) {
    let j = (i + 2) % p.length,
      X = p[i],
      Z = p[i + 1],
      u = p[j] - X,
      v = p[j + 1] - Z;
    let steps = max(1, Math.ceil(hypot(u, v) / 20));
    for (let t = 0; t <= steps; t++) {
      let k = key(X + u * t / steps, Z + v * t / steps, 32);
      if (!walls.has(k)) walls.set(k, []);
      walls.get(k).push([X, Z, u, v])
    }
  }
}

function cameraClearance(x, z, a, d) {
  let k = key(x, z, 32),
    dx = -sin(a),
    dz = cos(a);
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      let list = walls.get(k + i * 10000 + j);
      if (!list) continue;
      for (let [X, Z, u, v] of list) {
        let det = dx * v - dz * u,
          t = ((X - x) * v - (Z - z) * u) / det,
          l = ((X - x) * dz - (Z - z) * dx) / det;
        if (l >= 0 && l <= 1 && t > 0 && t < d + 1) d = max(.5, t - 1)
      }
    }
  return d
}
for (let [k, p] of areas) {
  polygon(p, .018, k === 'beach' ? 0xf5dfaa : k === 'water' ? 0x36b6c9 : k === 'pitch' ? 0x70aa62 :
    0x98bd67);
  if (['park', 'forest', 'wood', 'garden'].includes(k))
    for (let i = 0; i < p.length; i += 10) {
      let x = p[i],
        z = p[i + 1];
      if ((nearest(x, z)?.dist ?? 30) > 7) add(x, z, () => {
        box(x, 0, z, .4, 3, .4, 0x71503c);
        blob(x, 4, z, 2.5, 2.8, 2.5, 0x629e48)
      })
    }
}
polygon(sea, .04, 0x1daac3);
box(0, -1, 0, 35000, 1, 35000, 0xd3cbb6);
scene.add(mesh());
// Keep both levels of detail cached. Stream changed cells over several frames.
const chunks = new Map();
let lastChunk, low = false,
  queue = [];

function refresh(x, z) {
  let k = key(x, z),
    instant = lastChunk == null || abs(k - lastChunk) > 10001;
  if (lastChunk !== k) {
    lastChunk = k;
    queue = [];
    for (let m of chunks.values()) m.visible = false;
    let r = low ? 2 : 3;
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        let id = k + i * 10000 + j,
          list = cells.get(id);
        if (!list) continue;
        let distance = max(abs(i), abs(j)),
          detail = distance <= 1,
          cacheKey = id * 2 + Number(detail);
        let m = chunks.get(cacheKey);
        if (m) m.visible = true;
        else {
          let old = chunks.get(id * 2 + Number(!detail));
          if (old) old.visible = true;
          queue.push({
            id,
            detail,
            cacheKey,
            distance,
            old
          })
        }
      }
    queue.sort((a, b) => a.distance - b.distance)
  }
  let deadline = performance.now() + 2;
  while (queue.length) {
    let {
      id,
      detail,
      cacheKey,
      old
    } = queue.shift();
    if (old) old.visible = false;
    for (let [i, fn] of cells.get(id).entries()) {
      seed = id * 179 + i * 2171;
      fn(detail)
    }
    let m = mesh();
    chunks.set(cacheKey, m);
    scene.add(m);
    if (!instant && performance.now() > deadline) break
  }
  if (chunks.size > 95)
    for (let [id, m] of chunks)
      if (!m.visible) {
        scene.remove(m);
        m.geometry.dispose();
        chunks.delete(id)
      }
}
// Distant scenery stays on the horizon as the player travels.
const sky = new T.Mesh(new T.SphereGeometry(2900, 36, 22), new T.ShaderMaterial({
  side: T.BackSide,
  depthWrite: false,
  vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 v;void main(){float t=normalize(v).y;gl_FragColor=vec4(mix(vec3(.86,.95,.99),vec3(.17,.61,.94),pow(clamp(t*1.6,0.,1.),.58)),1.);}'
}));
sky.renderOrder = -5;
scene.add(sky);
for (let i = 0; i < 23; i++) {
  let a = rand() * 6.28,
    y = 140 + rand() * 420;
  for (let j = 0; j < 6; j++) blob(1200 * sin(a) + j * 48, y + rand() * 30, 1200 * cos(a), 65 + rand() * 45,
    12 + rand() * 35, 70, 0xffffff, 8)
}
for (let j = 0; j < 2; j++) {
  let prev;
  for (let i = 0; i <= 200; i++) {
    let a = i * PI / 100,
      x = sin(a) * (930 - j * 90),
      z = -cos(a) * (930 - j * 90),
      h = 53 + 25 * sin(8 * a) + 18 * cos(15 * a) + rand() * 12;
    if (a > .77 && a < 2.8) h = 0;
    if (a > 3.7 && a < 6.1) h *= 2;
    let p = [x, h - j * 25, z];
    if (prev) quad(prev, p, [x, -20, z], [prev[0], -20, prev[2]], j ? 0x8db4ba : 0xa0c0ce, .96 + rand() *
      .07);
    prev = p
  }
}
// The Rock seen across the bay.
let profile = [
  [1.27, 0],
  [1.31, 13],
  [1.32, 45],
  [1.34, 54],
  [1.36, 51],
  [1.39, 42],
  [1.43, 46],
  [1.48, 30],
  [1.52, 25],
  [1.55, 0]
];
for (let i = 1; i < profile.length; i++) {
  let [a, h] = profile[i - 1], [b, H] = profile[i];
  quad([sin(a) * 800, h, -cos(a) * 800], [sin(b) * 800, H, -cos(b) * 800], [sin(b) * 800, -4, -cos(b) *
    800], [sin(a) * 800, -4, -cos(a) * 800], 0x819fb0, .89 + rand() * .16)
}
const horizon = mesh(new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  fog: false
}));
scene.add(horizon);
for (let z = -1370; z < -915; z += 19) {
  let hit = nearest(-645, z);
  if (!hit) continue;
  if (z === -1085 || z === -1066) continue;
  let x = hit.x;
  palm(x + 6.45, z, 7 + rand() * 3);
  let a = x + 6.45,
    b = z;
  strip(a, b, a - 5, b + 2, .28, .165, 0x414955);
  for (let i = 0; i < 10; i++) strip(a - 5, b + 2, a - 5 + 2 * cos(i * 2.4), b + 2 + sin(i * 2.4), .42,
    .165, 0x414955);

}
for (let z = -1310; z < -943; z += 15) {
  let x = nearest(-675, z).x - 7.5;
  palm(x, z, 8 + rand() * 3);
  disc(x, .16, z, 1.6, 1.4, 0x829e4a);
}
for (let z = -1290; z < -934; z += 36) lamp(nearest(-675, z).x - 6.5, z, 1)
for (let i = 0; i < 1100; i++) {
  let x = -627 + rand() * 480,
    z = -1240 - rand() * 820;
  strip(x, z, x + rand() * 6, z, .14, .063, pick([0x67d9df, 0x47cbd9, 0x9fe5e6]))
}

function boat(x, z, s) {
  box(x, .04, z, 4 * s, 1.45 * s, 12 * s, 0xf5f6ef);
  box(x, 1.46 * s, z, 3.3 * s, 1.4 * s, 5 * s, 0xeef4ef);
  box(x, 2 * s, z, 3.4 * s, .65 * s, 4.7 * s, 0x33536c);
  box(x, 2 * s, z, .12 * s, 10 * s, .13 * s, 0xffffff);
  tri([x + .2 * s, 11 * s, z], [x + .2 * s, 3.2 * s, z], [x + 3.6 * s, 3.2 * s, z + 1], 0xfffcf0)
}
boat(-579, -1190, 1.1);
boat(-534, -1290, 1.4);
boat(-510, -1180, .8)

function crane(x, z) {
  let c = 0xe35935;
  for (let side of [-1, 1])
    for (let dir of [-1, 1]) box(x + dir * 7, 0, z + side * 7, 2, 34, 2, c);
  box(x, 33, z, 20, 3, 21, c);
  box(x, 35, z, 3, 26, 3, c);
  box(x - 12, 39, z, 78, 2.4, 4, c);
  box(x + 17, 41, z, 12, 5, 6, 0xffeee0);
  for (let d of [-48, -30, 21]) quad([x, 60, z], [x + d, 41, z], [x + d + .6, 41, z], [x + .6, 60, z],
    0x67473d)
}
for (let i = 0; i < 7; i++) crane(225 + i * 36, -1050 + i * 116);
for (let i = 0; i < 4; i++) crane(-415 + i * 40, -1500 - i * 12);
scene.add(mesh());
// Local monuments. The footprints are in the same metre grid as the roads.
function cylinder(x, z, y, r, h, c, n = 24) {
  disc(x, y + h, z, r, r, c, n);
  for (let i = 0; i < n; i++) {
    let a = i * PI * 2 / n,
      b = (i + 1) * PI * 2 / n;
    let X = x + r * cos(a),
      Z = z + r * sin(a),
      U = x + r * cos(b),
      V = z + r * sin(b);
    quad([X, y, Z], [U, y, V], [U, y + h, V], [X, y + h, Z], c, .83 + .23 * sin(a + .7))
  }
}

function grove(x, z) {
  box(x, 0, z, .55, 4, .55, 0x765034);
  blob(x, 5, z, 3.8, 3.7, 3.8, pick([0x4e913c, 0x338447, 0x72a342]));
  disc(x - .7, .075, z, 3.6, 3, 0x648f47)
}
add(-651, -130, () => {
  const x = -652,
    z = -131;
  disc(x, .057, z, 28, 28, 0xffe6b9, 48);
  for (let i = 0; i < 32; i++) {
    let a = i * PI / 16;
    strip(x + 9 * cos(a), z + 9 * sin(a), x + 27 * cos(a), z + 27 * sin(a), .28, .071, 0x357ea1);
    if (i % 4 === 0) palm(x + 24 * cos(a), z + 24 * sin(a), 10);
    if (i % 4 !== 0) {
      let X = x + 19 * cos(a),
        Z = z + 19 * sin(a);
      box(X, 0, Z, 1, 1.1, 3.6, 0xf6f1dc, a);
      box(X, .5, Z, 1.06, .42, 3.62, 0x2257a0, a)
    }
  }
  cylinder(x, z, 0, 8, 1, 0x2764ab);
  cylinder(x, z, 1, 8.2, .26, 0xffe3af);
  disc(x, 1.27, z, 7.6, 7.6, 0x2ecada, 32);
  cylinder(x, z, 1, 1, 4, 0xf5c777);
  cylinder(x, z, 3, 3, .4, 0xf9eac7);
  cylinder(x, z, 5, 1.8, .4, 0xffe5ad);
  for (let i = 0; i < 12; i++) {
    let a = i * PI / 6;
    strip(x, z, x + 5 * cos(a), z + 5 * sin(a), .12, 1.35, 0xfafafa);
    for (let j = 0; j < 10; j++) blob(x + j * .57 * cos(a), 5.5 + .7 * j - .13 * j * j, z + j * .57 *
      sin(a), .14, .36, .14, 0xb7edf6, 4)
  }
  // Nuestra Señora de la Palma
  box(-697, 0, -94, 37, 15, 28, 0xffdfa0, .32);
  for (let y of [0, 13, 22, 29]) {
    box(-681, y, -111, 8, y === 0 ? 13 : 8, 8, 0xe4b37b);
    box(-681, y, -111, 8.8, .75, 8.8, 0xfff3d9)
  }
  for (let y of [16, 24, 31]) {
    box(-677, y, -111, .15, 4, 2.7, 0x554536);
    box(-681, y, -115, 2.8, 4, .16, 0x554536)
  }
  blob(-681, 37, -111, 4.4, 5, 4.4, 0xc97948);
  box(-681, 41, -111, .22, 3, .22, 0x493729);
  box(-681, 43, -111, 2, .22, .22, 0x493729)
});
add(-1755, -1031, () => {
  cylinder(-1755, -1031, 0, 54, 12, 0xffedcd, 64);
  cylinder(-1755, -1031, 12, 55, .8, 0xad4a32, 64);
  for (let i = 0; i < 60; i++) {
    let a = i * PI / 30,
      X = -1755 + 54 * cos(a),
      Z = -1031 + 54 * sin(a);
    box(X, 0, Z, 1, 11, 1, 0xd99047, a);
    box(X, 4, Z, 1.2, 4, 2.8, 0x873f2a, a);
    box(X, 11, Z, 1.4, 3, 1.5, 0xf1cf88, a)
  }
});
add(-2262, -3674, () => {
  for (let s of [-1, 1]) {
    box(-2262 + s * 58, 0, -3674, 15, 14, 144, 0xd4dce1, .12);
    box(-2262 + s * 58, 13, -3674, 19, 2, 146, 0xc73939, .12);
    box(-2262, 0, -3674 + s * 72, 110, 9, 10, 0xededeb, .12);
    for (let t of [-1, 1]) {
      let X = -2262 + s * 58,
        Z = -3674 + t * 68;
      box(X, 0, Z, .9, 32, .9, 0x64707b);
      box(X, 29, Z, 9, 4, 1.5, 0xfaf9e6);
    }
  }
});
add(1220, 5862, () => {
  box(1216, 0, 5860, 23, 6, 16, 0xffedcd);
  cylinder(1220, 5862, 0, 4.9, 19, 0xc18a52);
  for (let i of [6, 17, 19]) cylinder(1220, 5862, i, 5.4, .62, 0xf2cd8b);
  cylinder(1220, 5862, 19.5, 3.1, 4, 0x344a54);
  cylinder(1220, 5862, 20, 3.2, 2, 0xffe794);
  blob(1220, 23.5, 5862, 3.5, 2.6, 3.5, 0x334553)
});
for (let i = 0; i < 90; i++) {
  let X = -862 + rand() * 120,
    Z = -595 + rand() * 185;
  if (X < -867 + (Z + 595) * .34 || X > -766 + (Z + 595) * .1) continue;
  add(X, Z, () => grove(X, Z))
}
for (let s of segments) {
  if (s.d < 34 || s.w < 9 || s.name === 'Paseo Juan Pérez Arriate') continue;
  let u = (s.X - s.x) / s.d,
    v = (s.Z - s.z) / s.d;
  for (let j = 16; j < s.d; j += 32) {
    let sign = rand() > .5 ? 1 : -1,
      X = s.x + u * j + v * sign * (s.w / 2 + 1.35),
      Z = s.z + v * j - u * sign * (s.w / 2 + 1.35);
    if (nearest(X, Z)?.dist < s.w / 2 + 1) continue;
    add(X, Z, detail => {
      if (detail) {
        if (rand() < .25) palm(X, Z, 7);
        else grove(X, Z)
      }
    })
  }
}
for (let i = 0; i < 38; i++) {
  let Z = 3190 + i * 22,
    X = -370 + abs(Z - 3600) * .24;
  if (nearest(X, Z)?.dist < 7) continue;
  add(X, Z, () => palm(X, Z, 8))
}
// Direction signs use a small local texture so text stays legible at a distance.
function signBoard(x, z, dir, lines) {
  let canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  let c = canvas.getContext('2d');
  c.fillStyle = '#135184';
  c.fillRect(0, 0, 768, 256);
  c.strokeStyle = 'white';
  c.lineWidth = 7;
  c.strokeRect(9, 9, 750, 238);
  c.fillStyle = 'white';
  c.font = 'bold 72px Arial';
  lines.forEach((line, i) => c.fillText(line, 36, 103 + i * 100, 700));
  let texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  let m = new T.Mesh(new T.PlaneGeometry(5.4, 1.8), new T.MeshBasicMaterial({
    map: texture
  }));
  m.position.set(x, 3.8, z);
  m.rotation.y = dir;
  scene.add(m);
  for (let i of [-1, 1]) box(x + i * 1.72 * cos(dir), 0, z - i * 1.72 * sin(dir) - .1, .11, 3.6, .11,
    0x758289);
  box(x, 2.9, z - .08, 5.44, 1.82, .08, 0xadb4b5, -dir)
}
signBoard(-650.4, -1080, -.06, ['↑  El Rinconcillo', '←  Centro']);
signBoard(-639.3, -1247, -.06, ['↑  El Rinconcillo', '←  A-7']);
scene.add(mesh());
