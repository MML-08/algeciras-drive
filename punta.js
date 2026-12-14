'use strict';
// Punta Carnero: the 1874 lighthouse by Jaime Font, its keeper's house, the
// service road from Avenida de Punta Carnero and the flysch shore below.
// Footprints come from the cadastre and OpenStreetMap in the city grid.
// Heights are relative to the IGN surface. Tower 19 m, focal plane ~22 m
// above the ground, Fl(4) WR 20 s (Puertos de Andalucía, Wikipedia).
// Massing, colours and the flysch ribs follow the Wikimedia Commons
// category "Punta Carnero Lighthouse" and "Punta Carnero (3)". No
// photograph or texture from any source is included.
const puntaCarnero = (() => {
  // Local frame of the keeper's house. U points east-northeast along the short
  // side of the cadastral footprint, V south-southeast along the long side.
  const CX = 1237, CZ = 5868, A = -.4067, CA = cos(A), SA = sin(A);
  const W = (u, v) => [CX + u * CA - v * SA, CZ + u * SA + v * CA];
  const toLocal = (x, z) => [(x - CX) * CA + (z - CZ) * SA, -(x - CX) * SA + (z - CZ) * CA];
  let floorLevel = -Infinity;
  for (let u = -12; u <= 13; u += 1.5)
    for (let v = -12; v <= 12; v += 1.5) floorLevel = max(floorLevel, elevation(...W(u, v)));
  const F = floorLevel + .12;
  const P = (u, y, v) => {
    const [x, z] = W(u, v);
    return [x, F + y, z]
  };
  const groundAt = (u, v) => elevation(...W(u, v)) - F;

  // A small deterministic generator, so the scene never consumes the shared
  // sequence that places the rest of the city's trees and parked cars.
  function generator(s) {
    return () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }

  // Register geometry drawn directly in world coordinates. Unlike add(), no
  // vertex is moved after drawing.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }

  // House plan (U, V). The east bay is the rounded base of the tower.
  const tower = { u: 6.65, v: .6 };
  const apse = [];
  for (let i = 0; i <= 8; i++) {
    const a = -1.13 + 2.27 * i / 8;
    apse.push([tower.u + 6.35 * cos(a), tower.v + 6.35 * sin(a)])
  }
  const plan = [
    [8.9, -12], [1.8, -12], [1.8, -6.5], [-3.3, -6.5], [-3.3, -12], [-7.6, -12], [-7.6, -2],
    [-7.8, 2.4], [-7.8, 12.2], [-3.4, 12.2], [-3.4, 6.6], [1.6, 6.6],
    [1.6, 12.25], [8.7, 12.25], ...apse.reverse(), [8.85, -5.4]
  ];
  // The entrance porch is lower, with a hipped roof (cadastre: 4.5 x 4.4 m).
  const porch = [[-7.6, -2], [-12.1, -2], [-12.1, 2.4], [-7.8, 2.4]];
  const frontRoof = [[-7.6, -12], [-3.3, -12], [-3.3, 6.6], [-3.4, 12.2], [-7.8, 12.2], [-7.8, -12]];
  const backRoof = [[-3.3, -6.5], [1.8, -6.5], [1.8, -12], [8.9, -12], [8.85, -5.4], ...apse.slice().reverse(),
    [8.7, 12.25], [1.6, 12.25], [1.6, 6.6], [-3.4, 6.6]];
  const white = 0xf0ede4,
    stone = 0xcfa073,
    darkStone = 0xa88257,
    redRoof = 0xc8503d,
    greyRoof = 0x747676,
    frame = 0x6e4c35,
    glassDark = 0x2b3338;

  function vertical(a, b, y0, y1, color, out = 0, f = 1, n = null) {
    const [du, dv] = [b[0] - a[0], b[1] - a[1]];
    const l = hypot(du, dv) || 1;
    const [nu, nv] = n || [dv / l, -du / l];
    const A = [a[0] + nu * out, a[1] + nv * out], B = [b[0] + nu * out, b[1] + nv * out];
    const low0 = y0 === null ? groundAt(...A) - .45 : y0,
      low1 = y0 === null ? groundAt(...B) - .45 : y0;
    quad(P(A[0], low0, A[1]), P(B[0], low1, B[1]), P(B[0], y1, B[1]), P(A[0], y1, A[1]), color, f)
  }

  function ledge(a, b, y, inner, outer, color, n) {
    const [nu, nv] = n;
    quad(P(a[0] + nu * inner, y, a[1] + nv * inner), P(b[0] + nu * inner, y, b[1] + nv * inner),
      P(b[0] + nu * outer, y, b[1] + nv * outer), P(a[0] + nu * outer, y, a[1] + nv * outer), color, 1.08)
  }

  function flat(ring, y, color) {
    const p = [];
    for (const [u, v] of ring) p.push(...W(u, v));
    polygon(p, F + y, color)
  }

  function orientation(ring) {
    let s = 0;
    for (let i = 0; i < ring.length; i++) {
      const [a, b] = ring[i], [c, d] = ring[(i + 1) % ring.length];
      s += a * d - c * b
    }
    return Math.sign(s)
  }

  // White rendered walls on a sandstone plinth, pilasters, a moulded cornice
  // and a parapet. Bays carry a brown-framed window.
  function walls(ring, top, detail, opts = {}) {
    const sign = orientation(ring);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const du = b[0] - a[0], dv = b[1] - a[1], l = hypot(du, dv);
      if (l < .05 || opts.skip?.(i)) continue;
      const n = [sign * dv / l, -sign * du / l];
      const light = .86 + .16 * (n[0] * .7 - n[1] * .45);
      vertical(a, b, null, .78, darkStone, .05, light, n);
      vertical(a, b, .78, top - .5, white, 0, light, n);
      vertical(a, b, top - .5, top - .1, stone, .1, light, n);
      ledge(a, b, top - .5, 0, .1, 0xb38e66, n);
      if (!opts.eaves) {
        vertical(a, b, top - .1, top + .45, white, 0, light, n);
        vertical(a, b, top - .1, top + .45, 0xe4dfd3, -.24, .9, n);
        ledge(a, b, top + .45, -.27, .09, stone, n)
      }
      if (opts.plain) continue;
      const bays = max(1, Math.round(l / 4.4));
      const point = (t, out) => [a[0] + du * t / l + n[0] * out, a[1] + dv * t / l + n[1] * out];
      for (let k = 0; k <= bays; k++) {
        const t = l * k / bays, w = k === 0 || k === bays ? .62 : .46;
        const s = max(0, min(l - w, t - w / 2));
        const p0 = point(s, .07), p1 = point(s + w, .07);
        vertical(p0, p1, .78, top - .5, stone, 0, light * .97, n);
        if (detail) {
          vertical(point(s, 0), p0, .78, top - .5, darkStone, 0, light * .8, [du / l, dv / l]);
          vertical(p1, point(s + w, 0), .78, top - .5, darkStone, 0, light * .8, [-du / l, -dv / l])
        }
      }
      if (!detail || l < 2.6 || opts.blind?.(i)) continue;
      for (let k = 0; k < bays; k++) {
        const t = l * (k + .5) / bays;
        if (opts.door?.(i, k)) {
          const d0 = point(t - .8, .03), d1 = point(t + .8, .03);
          vertical(d0, d1, .02, 2.62, 0x5a3b2a, 0, light * .9, n);
          vertical(point(t - 1.02, .06), point(t + 1.02, .06), 2.62, 2.86, stone, 0, light, n);
          continue
        }
        if (opts.garage?.(i, k)) {
          vertical(point(t - 1.5, .03), point(t + 1.5, .03), .1, 2.7, 0xe9e7df, 0, light * .96, n);
          vertical(point(t - 1.32, .05), point(t + 1.32, .05), 1.55, 2.05, glassDark, 0, 1, n);
          for (let j = -1; j <= 1; j++)
            vertical(point(t + j * .66 - .03, .06), point(t + j * .66 + .03, .06), 1.55, 2.05, 0xe9e7df, 0, 1, n);
          continue
        }
        const w = opts.wide ? 1.5 : 1.08;
        vertical(point(t - w / 2 - .12, .02), point(t + w / 2 + .12, .02), 1.2, 2.98, frame, 0, light * .9, n);
        vertical(point(t - w / 2, .035), point(t + w / 2, .035), 1.3, 2.88, glassDark, 0, 1, n);
        vertical(point(t - .04, .045), point(t + .04, .045), 1.3, 2.88, frame, 0, light, n);
        vertical(point(t - w / 2, .045), point(t + w / 2, .045), 2.24, 2.31, frame, 0, light, n);
        vertical(point(t - w / 2 - .2, .02), point(t + w / 2 + .2, .02), 1.12, 1.24, stone, .12, light, n);
        ledge(point(t - w / 2 - .2, 0), point(t + w / 2 + .2, 0), 1.24, 0, .14, stone, n)
      }
    }
  }

  function chimney(u, v, y) {
    const [x, z] = W(u, v);
    box(x, F + y, z, .62, 1.3, .62, white, A);
    box(x, F + y + 1.3, z, .82, .12, .82, stone, A);
    box(x, F + y + 1.42, z, .34, .22, .34, 0x9a9d9b, A)
  }

  // Square masonry block on the road side, with a red cap.
  function lookoutBlock() {
    const [x, z] = W(3.4, -16.4);
    const g = elevation(x, z);
    box(x, g - .6, z, 2.7, 6.2, 2.7, 0xd9b48a, A);
    for (let y = 1.1; y < 5.4; y += 1.05) box(x, g + y, z, 2.74, .05, 2.74, 0xc49f78, A);
    box(x, g + 5.6, z, 3, .2, 3, 0xe3c39b, A);
    box(x, g + 5.8, z, 2.8, .1, 2.8, 0xb8513f, A);
    localFrame(x, z, A, () => box(0, g + .1, -1.58, .9, 2, .06, 0x5c4331))
  }

  function house(detail) {
    const top = 4.45;
    walls(plan, top, detail, {
      blind: i => i === 0 || i === 6 || i >= 14 && i <= 22,
      garage: (i, k) => i === 2 && k === 0
    });
    const low = 3.35;
    walls(porch, low, detail, {
      eaves: true,
      skip: i => i === 3,
      blind: i => i !== 1,
      door: i => i === 1
    });
    flat(frontRoof, top - .1, greyRoof);
    flat(backRoof, top - .1, redRoof);
    // Porch roof with three short slopes against the front wall.
    const [u0, u1, v0, v1] = [-12.45, -7.6, -2.35, 2.75], h = low - .12, r = low + .8;
    const ridge = [P(-10.4, r, .2), P(-7.7, r, .2)];
    tri(P(u0, h, v0), P(u0, h, v1), ridge[0], 0xd05a44, 1.02);
    quad(P(u0, h, v1), P(u1, h, v1), ridge[1], ridge[0], 0xc14d3a, .9);
    quad(P(u1, h, v0), P(u0, h, v0), ridge[0], ridge[1], 0xd15d47, 1.08);
    for (const [a, b] of [[[u0, v0], [u0, v1]], [[u0, v1], [u1, v1]], [[u1, v0], [u0, v0]]])
      quad(P(a[0], h, a[1]), P(b[0], h, b[1]), P(b[0], h - .16, b[1]), P(a[0], h - .16, a[1]), stone, .9);
    // Raised central block between the front wing and the tower.
    const centre = [[-3.0, -5.2], [4.3, -5.2], [4.3, 5.6], [-3.0, 5.6]];
    walls(centre, top + 1.3, detail, { plain: true });
    flat(centre, top + 1.2, redRoof);
    if (detail) {
      chimney(-5.4, -9.1, top + .4);
      chimney(5.9, 9.6, top + .4);
      chimney(-1.2, 3.8, top + 1.6);
      // Portal frame over the drive beside the north wing.
      for (const v of [-12.3, -8.4]) {
        const [x, z] = W(-12.9, v);
        box(x, elevation(x, z) - .4, z, .36, 3.65, .36, white, A)
      }
      const [x, z] = W(-10.25, -10.35);
      box(x, F + 2.9, z, 5.7, .42, 4.4, white, A);
      box(x, F + 3.3, z, 5.8, .08, 4.5, stone, A)
    }
  }

  // A low rendered wall with sandstone coping along the cliff side.
  const enclosure = [[-24.6, -4], [-25, 8], [-24.4, 16.5], [-19.5, 23.2], [-6, 23.6], [6.5, 21.2],
    [13.5, 15.8], [16.5, 8]];

  function enclosureWall() {
    for (let i = 0; i < enclosure.length - 1; i++) {
      const a = enclosure[i], b = enclosure[i + 1];
      const l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 2.5);
      for (let k = 0; k < n; k++) {
        const s = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
        const e = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n];
        const g0 = groundAt(...s), g1 = groundAt(...e);
        const n0 = [(e[1] - s[1]) / l * n, -(e[0] - s[0]) / l * n];
        for (const [out, c, f] of [[.17, white, 1], [-.17, 0xe2ddd1, .86]]) {
          const A = [s[0] + n0[0] * out, s[1] + n0[1] * out], B = [e[0] + n0[0] * out, e[1] + n0[1] * out];
          quad(P(A[0], g0 - .4, A[1]), P(B[0], g1 - .4, B[1]), P(B[0], g1 + .82, B[1]), P(A[0], g0 + .82, A[1]), c, f)
        }
        const A0 = [s[0] + n0[0] * .23, s[1] + n0[1] * .23], B0 = [e[0] + n0[0] * .23, e[1] + n0[1] * .23];
        const A1 = [s[0] - n0[0] * .23, s[1] - n0[1] * .23], B1 = [e[0] - n0[0] * .23, e[1] - n0[1] * .23];
        quad(P(A0[0], g0 + .82, A0[1]), P(B0[0], g1 + .82, B0[1]), P(B1[0], g1 + .82, B1[1]), P(A1[0], g0 + .82, A1[1]), stone, 1.1);
        quad(P(A0[0], g0 + .9, A0[1]), P(B0[0], g1 + .9, B0[1]), P(B1[0], g1 + .9, B1[1]), P(A1[0], g0 + .9, A1[1]), stone, 1.14);
        quad(P(A0[0], g0 + .82, A0[1]), P(B0[0], g1 + .82, B0[1]), P(B0[0], g1 + .9, B0[1]), P(A0[0], g0 + .9, A0[1]), stone, .9)
      }
    }
  }

  // Ground-hugging surfaces, subdivided until they follow the IGN triangles.
  function drape(ring, color, lift = .05, maxEdge = 3, tint = null) {
    const pts = ring.map(([x, z]) => new T.Vector2(x, z));
    const out = (a, b, c, depth) => {
      const ab = hypot(a[0] - b[0], a[1] - b[1]), bc = hypot(b[0] - c[0], b[1] - c[1]),
        ca = hypot(c[0] - a[0], c[1] - a[1]), m = max(ab, bc, ca);
      if (m > maxEdge && depth < 9) {
        if (m === ab) {
          const d = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          out(a, d, c, depth + 1);
          out(d, b, c, depth + 1)
        } else if (m === bc) {
          const d = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
          out(a, b, d, depth + 1);
          out(a, d, c, depth + 1)
        } else {
          const d = [(c[0] + a[0]) / 2, (c[1] + a[1]) / 2];
          out(a, b, d, depth + 1);
          out(d, b, c, depth + 1)
        }
        return
      }
      const v = p => [p[0], elevation(p[0], p[1]) + lift, p[1]];
      const cx = (a[0] + b[0] + c[0]) / 3, cz = (a[1] + b[1] + c[1]) / 3;
      tri(v(a), v(b), v(c), color, tint ? tint(cx, cz) : 1)
    };
    for (const f of T.ShapeUtils.triangulateShape(pts, [])) out(ring[f[0]], ring[f[1]], ring[f[2]], 0)
  }

  // Forecourt in front of the house, up to the end of the service road.
  const apron = [[-19.4, -13.5], [-24.2, -3.5], [-24.5, 8], [-23.9, 16.2], [-19.2, 22.6], [-6, 23], [6.2, 20.6],
    [8.7, 12.35], [-7.8, 12.35], [-7.8, 2.5], [-12.2, 2.5], [-12.2, -2.1], [-7.7, -2.1], [-7.7, -13.2]];
  const yard = [[-3.3, -6.4], [1.8, -6.4], [1.8, -12.3], [9.2, -12.4], [9.5, -17.5], [-8, -17.5], [-8, -12.1], [-3.3, -12.1]];

  // Lattice mast of the power line and the radar and radio mast on the point.
  function lattice(x, z, h, base, topW, color, n = 7) {
    const g = elevation(x, z) - .3;
    const leg = (s, t, y) => {
      const w = base + (topW - base) * y / h;
      return [x + s * w / 2, g + y, z + t * w / 2]
    };
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [s, t] of corners) {
      const a = leg(s, t, 0), b = leg(s, t, h);
      const r = .06;
      quad([a[0] - r, a[1], a[2]], [a[0] + r, a[1], a[2]], [b[0] + r, b[1], b[2]], [b[0] - r, b[1], b[2]], color, .9);
      quad([a[0], a[1], a[2] - r], [a[0], a[1], a[2] + r], [b[0], b[1], b[2] + r], [b[0], b[1], b[2] - r], color, .75)
    }
    for (let k = 0; k < n; k++) {
      const y0 = h * k / n, y1 = h * (k + 1) / n;
      for (let c = 0; c < 4; c++) {
        const [s, t] = corners[c], [S, U] = corners[(c + 1) % 4];
        const a = leg(s, t, y0), b = leg(S, U, y1), d = leg(S, U, y0), e = leg(s, t, y1);
        for (const [p, q] of [[a, b], [d, e]]) {
          quad([p[0], p[1] - .04, p[2]], [q[0], q[1] - .04, q[2]], [q[0], q[1] + .04, q[2]], [p[0], p[1] + .04, p[2]], color, .85)
        }
      }
    }
    return g + h
  }

  function pylon() {
    const [x, z] = W(-5.6, -22.4);
    const top = lattice(x, z, 13.5, 2.1, .7, 0x8e9497, 8);
    localFrame(x, z, A + .2, () => {
      box(0, top - 2.2, 0, 4.6, .16, .16, 0x8e9497);
      box(0, top - .9, 0, 3.2, .14, .14, 0x8e9497);
      for (const s of [-2.1, 0, 2.1]) box(s, top - 2.75, 0, .12, .55, .12, 0x6c7c86)
    })
  }

  function radarMast() {
    const [x, z] = W(13.2, 10.6);
    const top = lattice(x, z, 9.2, 1.3, .55, 0xe7e8e3, 6);
    box(x, top, z, 1, .12, 1, 0xe7e8e3);
    localFrame(x, z, .7, () => {
      box(0, top + .12, 0, .3, .55, .3, 0x50595e);
      box(0, top + .7, 0, 3.1, .22, .28, 0xf2f2ee);
      box(0, top + .74, -.18, 3.1, .14, .08, 0x2f3539)
    });
    cylinder(x + .4, z, top, .04, 2.6, 0x50595e, 5)
  }

  // The gate in the cutting where the service road leaves the avenue.
  function gate() {
    const x = 1199.8, z = 5786.6, a = atan2(.956, .293) - PI / 2;
    const g = elevation(x, z);
    localFrame(x, z, a, () => {
      for (const s of [-1, 1]) {
        box(s * 3.95, g - .5, 0, .62, 2.35, .62, 0xece8de);
        box(s * 3.95, g + 1.85, 0, .74, .14, .74, 0xc9a27a);
        // Open leaves rest against the banks.
        const leaf = s * 3.6;
        for (let k = 0; k < 6; k++) box(leaf, g + .15 + k * .3, -1.45, .05, .05, 2.75, 0x40524a);
        for (let k = 0; k < 10; k++) box(leaf, g + .1, -.2 - k * .28, .05, 1.6, .05, 0x40524a)
      }
    })
  }

  // Coastal battery above the western shore. OSM retaining walls (ruins).
  const battery = [
    [897.5, 5725.8, 908.1, 5717.7, 909, 5719.1, 906.5, 5720.8, 911.9, 5729.6, 913.8, 5729.3, 916.1, 5729.1, 916.7,
      5731.1, 917, 5732.8, 916.7, 5734.4, 916.1, 5736.5, 914.2, 5737.3, 912.2, 5737.1, 911.3, 5736, 910.3, 5734.7,
      910, 5732.8, 910.6, 5731.2, 905.2, 5722.9, 898.8, 5727.2, 897.5, 5725.8],
    [914.2, 5711.9, 936.6, 5694.2, 937.5, 5695.6, 934, 5699, 940.7, 5707.1, 942.7, 5706.2, 944.9, 5706.5, 946.8,
      5708.1, 947.4, 5710, 946.2, 5712.7, 943.9, 5713.8, 942.3, 5713.7, 939.4, 5713, 939.1, 5711.1, 939.8, 5708.1,
      932.7, 5700.3, 920.2, 5710.5, 924.7, 5716.1, 926, 5715.6, 929.2, 5716.1, 930.5, 5717.7, 931.1, 5719.7, 930.8,
      5722.3, 929.2, 5724.8, 927.3, 5725.2, 925.4, 5724.8, 922.5, 5723.6, 920.9, 5721.5, 921.2, 5719.1, 922.8,
      5717.3, 918.3, 5711.4, 915.4, 5713.3, 914.2, 5711.9],
    [943, 5689.6, 949.7, 5684.5, 950.7, 5685.4, 949.1, 5686.4, 955.1, 5693.9, 957.7, 5693.4, 959.3, 5693.4, 960.9,
      5694.4, 961.9, 5696, 962.2, 5698.7, 960.9, 5700.7, 959.3, 5702.5, 957.1, 5702.6, 954.5, 5702, 953.5, 5699.5,
      953.2, 5698.2, 953.9, 5695.6, 948.1, 5688.6, 944.6, 5691.2, 943, 5689.6]
  ];

  function ruinWall(p) {
    for (let i = 0; i < p.length - 2; i += 2) {
      const [x, z, X, Z] = p.slice(i, i + 4), l = hypot(X - x, Z - z);
      if (l < .2) continue;
      const nx = (Z - z) / l * .22, nz = -(X - x) / l * .22;
      const h = 1.05 + .3 * sin(i * 1.7), H = 1.05 + .3 * sin(i * 1.7 + 1.7);
      const g = elevation(x, z), G = elevation(X, Z);
      for (const s of [-1, 1])
        quad([x + nx * s, g - .4, z + nz * s], [X + nx * s, G - .4, Z + nz * s], [X + nx * s, G + H, Z + nz * s],
          [x + nx * s, g + h, z + nz * s], 0x9e998c, s > 0 ? .95 : .8);
      quad([x + nx, g + h, z + nz], [X + nx, G + H, Z + nz], [X - nx, G + H, Z - nz], [x - nx, g + h, z - nz], 0xb4ae9f, 1.1)
    }
  }

  // Flysch: tilted sandstone beds weather into long ribs with one smooth dip
  // face, a broken scarp and orange lichen on the crest.
  const strike = .5, sx = cos(strike), sz = sin(strike);

  function rib(x, z, length, width, height, base, dir, rnd, lichen = .25) {
    const n = max(3, Math.round(length / 2.2));
    const ux = sx * dir, uz = sz * dir, vx = -uz, vz = ux;
    const rows = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, along = t * length;
      const taper = Math.pow(sin(PI * (.06 + .88 * t)), .55);
      const crest = base + height * taper * (1 - .45 * t) * (.8 + .4 * rnd());
      const w = width * (.55 + .45 * taper) * (.85 + .3 * rnd());
      const cxp = x + ux * along, czp = z + uz * along;
      const lean = w * .35;
      rows.push([
        [cxp - vx * w, base - 1.2, czp - vz * w],
        [cxp - vx * w * .55, base + (crest - base) * .55, czp - vz * w * .55],
        [cxp + vx * lean, crest, czp + vz * lean],
        [cxp + vx * w * .9, crest - .25 * height, czp + vz * w * .9],
        [cxp + vx * w, base - 1.2, czp + vz * w]
      ])
    }
    const tones = [0x5b574e, 0x7f7a6b, 0x6a655a, 0x45423c];
    for (let i = 0; i < n; i++) {
      const a = rows[i], b = rows[i + 1];
      for (let k = 0; k < 4; k++) {
        let c = tones[k];
        if (k === 1 && rnd() < lichen) c = 0x9c7444;
        quad(a[k], b[k], b[k + 1], a[k + 1], c, (k === 1 ? 1.05 : k === 3 ? .72 : .9) * (.9 + .2 * rnd()))
      }
    }
    for (const [r, f] of [[rows[0], .8], [rows[n], .7]])
      for (let k = 1; k < 4; k++) tri(r[0], r[k], r[k + 1], 0x625e55, f)
  }

  function stack(x, z, h, r, rnd) {
    // Sea stack with stepped bedding, like the one off the point.
    const g = -1.3;
    let prev = null;
    const levels = 5;
    for (let j = 0; j <= levels; j++) {
      const t = j / levels, y = g + (h - g) * t;
      const ring = [];
      for (let i = 0; i < 7; i++) {
        const a = i * PI * 2 / 7 + strike, w = r * (1 - .78 * t * t) * (.8 + .35 * rnd());
        ring.push([x + w * cos(a) * (1 + .6 * abs(cos(a - strike))), y, z + w * sin(a)])
      }
      if (prev)
        for (let i = 0; i < 7; i++) quad(prev[i], prev[(i + 1) % 7], ring[(i + 1) % 7], ring[i],
          j === levels && i % 3 === 0 ? 0xa77b45 : 0x7d786c, .78 + .3 * cos(i * .9 + j));
      prev = ring
    }
    const c = prev.reduce((s, p) => [s[0] + p[0] / 7, s[1] + p[1] / 7, s[2] + p[2] / 7], [0, 0, 0]);
    for (let i = 0; i < 7; i++) tri(prev[i], prev[(i + 1) % 7], [c[0], c[1] + .3, c[2]], 0x8e8a7b, 1.05)
  }

  const shore = [];
  for (let i = 0; i < sea.length - 2; i += 2) {
    const [x, z, X, Z] = sea.slice(i, i + 4);
    if (min(x, X) > 1360 || max(x, X) < 240 || min(z, Z) > 6010 || max(z, Z) < 4840) continue;
    const l = hypot(X - x, Z - z);
    for (let t = 0; t < l; t += 7) shore.push([x + (X - x) * t / l, z + (Z - z) * t / l])
  }

  function seaward(x, z) {
    // Ribs run out to sea along the bedding strike.
    const ahead = elevation(x + sx * 12, z + sz * 12), behind = elevation(x - sx * 12, z - sz * 12);
    if (abs(ahead - behind) < 1.5) return 0;
    return ahead < behind ? 1 : -1
  }
  const ribs = [], stacks = [], boulders = [];
  {
    const rnd = generator(5711);
    for (const [x, z] of shore) {
      const dir = seaward(x, z);
      if (!dir) continue;
      // Densest below the lighthouse, sparser along the avenue.
      const far = hypot(x - CX, z - CZ) > 420;
      const count = far ? floor(rnd() * 1.8) : 1 + floor(rnd() * 2.6);
      for (let j = 0; j < count; j++) {
        const off = (rnd() - .5) * 7, back = 2 + rnd() * 6;
        const bx = x - sx * dir * back - sz * off, bz = z - sz * dir * back + sx * off;
        ribs.push([bx, bz, 10 + rnd() * 30, 1.1 + rnd() * 1.5, .9 + rnd() * 1.4, -.35, dir, floor(rnd() * 1e9), .07])
      }
    }
    // Reefs off the east face and the point, visible from the forecourt.
    for (let i = 0; i < 14; i++) {
      const x = 1290 + rnd() * 60, z = 5760 + rnd() * 170;
      if (elevation(x, z) > -.5) continue;
      ribs.push([x, z, 12 + rnd() * 26, 1 + rnd(), .55 + rnd() * .8, -.35, 1, floor(rnd() * 1e9), .04])
    }
    stacks.push([1312, 5869, 4.6, 2.6], [1296, 5925, 2.7, 1.9], [1276, 5953, 3.4, 2.2]);
    // Isla de la Cabrita, a low islet of the same beds (OSM 1528065497).
    for (let i = 0; i < 6; i++) ribs.push([1449 + i * 3, 5934 + i * 5 - 4, 26 + rnd() * 18, 2 + rnd() * 1.4,
      1.4 + rnd() * 1.6, -.4, 1, floor(rnd() * 1e9)]);
    // Bare outcrops on the bluff between the house and the water.
    for (let i = 0; i < 90; i++) {
      const x = 1230 + rnd() * 80, z = 5600 + rnd() * 370, h = elevation(x, z);
      if (h < 1.5 || h > 23.4) continue;
      const [u, v] = toLocal(x, z);
      if (u < 19 && v < 26 && v > -24) continue;
      boulders.push([x, z, 2.5 + rnd() * 5, .9 + rnd() * 1.2, .5 + rnd() * 1.1, floor(rnd() * 1e9)])
    }
  }
  for (const r of ribs) site(r[0], r[1], () => rib(r[0], r[1], r[2], r[3], r[4], r[5], r[6], generator(r[7]), r[8] ?? .15));
  for (const s of stacks) site(s[0], s[1], () => stack(s[0], s[1], s[2], s[3], generator(s[0] * 7 + s[1])));
  for (const b of boulders) {
    site(b[0], b[1], detail => {
      if (!detail && b[4] < 1.2) return;
      const g = elevation(b[0], b[1]);
      rib(b[0], b[1], b[2], b[3], b[4], g - .45, elevation(b[0] + sx, b[1] + sz) < g ? 1 : -1, generator(b[5]), .18)
    });
    if (b[4] > 1.25) solidBox(b[0] + sx * b[2] / 2, b[1] + sz * b[2] / 2, b[2], b[3] * 1.4, strike)
  }

  // Dense Mediterranean scrub (lentisco, palmito, acebuche) over the headland.
  const compound = (x, z) => {
    const [u, v] = toLocal(x, z);
    return u > -26 && u < 17.5 && v > -23 && v < 24.5
  };
  const service = routes.find(r => r.parts.some(s => hypot(s.X - 1216, s.Z - 5842.1) < 1.5));

  function maquis(gx, gz, detail) {
    const rnd = generator(gx * 31 + gz * 7);
    const count = detail ? (low ? 70 : 115) : (low ? 22 : 45);
    for (let i = 0; i < count; i++) {
      const x = gx + rnd() * 120, z = gz + rnd() * 120, h = elevation(x, z);
      const r = rnd(), size = .8 + rnd() * 1.3;
      if (h < 2.2 || compound(x, z) || !insideTown(x, z) || indoors(x, z)) continue;
      const road = nearest(x, z);
      if (road && road.dist < road.s.w / 2 + 1.6 + size) continue;
      if (r < .06) grove(x, z, true, h - .1, detail);
      else if (r < .14 && detail) palmetto(x, h, z, .55 + size * .4, rnd);
      else shrub(x, h - .25, z, size * 1.3, size * (.8 + .5 * rnd()), detail)
    }
  }

  function indoors(x, z) {
    for (const o of solids.get(key(x, z, obstacleCell)) || [])
      if (o.type === 'wall' && o.p.length > 6 && insideRing(x, z, o.p)) return true;
    return false
  }

  function palmetto(x, y, z, s, rnd) {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + rnd(), r = s * (.5 + .4 * rnd());
      spray(x + cos(a) * r * .3, y - .1, z + sin(a) * r * .3, s * .55, s * (.9 + .4 * rnd()), a, 8, .78, s * .3)
    }
  }

  function pine(x, z, h, rnd) {
    const g = elevation(x, z), lean = .6 * rnd();
    const top = [x + lean, g + h * .62, z - lean * .5];
    stem(x, g - .3, z, ...top, .3, .2, 5, 7);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996 + rnd(), r = (i < 4 ? .6 : 2.2 + 1.3 * rnd()) * h / 9;
      const X = top[0] + cos(a) * r, Z = top[2] + sin(a) * r, Y = g + h * (.66 + .32 * rnd());
      if (i >= 4) stem(top[0], top[1] - .2, top[2], X, Y - .4, Z, .12, .05, 5, 4);
      spray(X, Y - 1.7, Z, 2.1, 2.6, a + PI / 2, 2, .62 + .14 * rnd(), .5);
      spray(X, Y - 1.6, Z, 1.9, 2.3, a, 2, .52 + .12 * rnd(), -.4)
    }
  }

  function agave(x, z, s) {
    const g = elevation(x, z);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996, tilt = .35 + .5 * (i % 4) / 3, l = s * (1.15 - .25 * (i % 3) / 2);
      const c = cos(a), d = sin(a), w = .11 * s;
      const tip = [x + c * l * cos(tilt), g + .1 + l * sin(tilt) * .85, z + d * l * cos(tilt)];
      tri([x - d * w, g + .05, z + c * w], [x + d * w, g + .05, z - c * w], tip, 0x7d9a8c, .8 + .3 * cos(a - .6));
      tri([x - d * w, g + .05, z + c * w], [x, g + .18, z], tip, 0x91ab9c, 1.04)
    }
  }

  function pricklyPear(x, z, rnd) {
    const g = elevation(x, z);
    const pad = (px, py, pz, s, a) => localFrame(px, pz, a, () => blob(0, py, 0, .28 * s, .34 * s, .07 * s, 0x6f8c43, 6));
    for (let i = 0; i < 7; i++) {
      const a = rnd() * PI, r = rnd() * .6;
      pad(x + cos(a * 2) * r, g + .3 + (i % 3) * .5, z + sin(a * 2) * r, 1 + .3 * rnd(), a)
    }
  }

  // Exposed shale where the road cuts the hillside, as on the final bend.
  function cutting(route, from, to, detail) {
    if (!route) return;
    const half = roadWidth(route.parts[0]) / 2;
    for (const side of [-1, 1]) {
      let last = null;
      for (let t = from; t <= to; t += 3) {
        const p = streetPoint(route, t, 0);
        const base = elevation(p.x, p.z);
        let reach = 0;
        for (let d = half + 1.2; d < half + 14; d += 1) {
          const q = streetPoint(route, t, side * d);
          if (elevation(q.x, q.z) - base > .55 * (d - half)) reach = d;
          else if (reach) break
        }
        const row = reach > half + 2.5 ? [streetPoint(route, t, side * (half + 1.1)), streetPoint(route, t, side * reach)] : null;
        if (row && last) {
          const ring = [[last[0].x, last[0].z], [row[0].x, row[0].z], [row[1].x, row[1].z], [last[1].x, last[1].z]];
          drape(side > 0 ? ring : ring.reverse(), 0x7c7262, .06, detail ? 1.6 : 4,
            (x, z) => .78 + .24 * sin(elevation(x, z) * 4.1 + x * .05) + .08 * sin(z * 1.7));
        }
        last = row
      }
    }
  }

  // Steep IGN cells on the point read as bedded rock instead of grass. The
  // drape follows the same two triangles per six-metre cell as the terrain.
  function rockFaces(gx, gz, detail) {
    for (let x = gx; x < gx + 120; x += 6)
      for (let z = gz; z < gz + 120; z += 6) {
        const a = elevation(x, z), b = elevation(x + 6, z), c = elevation(x, z + 6), d = elevation(x + 6, z + 6);
        const hi = max(a, b, c, d), lo = min(a, b, c, d);
        if (hi - lo < 3.6 || hi < .5 || lo > 14 || compound(x + 3, z + 3)) continue;
        const road = nearest(x + 3, z + 3);
        if (road && road.dist < road.s.w / 2 + 2) continue;
        // Subdivide each terrain triangle so the beds can change colour.
        const n = detail && !low ? 3 : 1, rnd = generator(x * 977 + z);
        const k = hi - lo > 7 ? 0x7a7366 : 0x857c69;
        const at = (i, j) => {
          const s = i / n, t = j / n;
          const y = s + t <= 1 ? a * (1 - s - t) + b * s + c * t : b * (1 - t) + c * (1 - s) + d * (s + t - 1);
          return [x + 6 * s, y + .09, z + 6 * t]
        };
        const tone = (p, q, r) => {
          const y = (p[1] + q[1] + r[1]) / 3;
          return .72 + .17 * sin(y * 2.6 + x * .09 - z * .05) + .11 * sin(y * 8.3) + .1 * rnd()
        };
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            const p = at(i, j), q = at(i + 1, j), r = at(i, j + 1), w = at(i + 1, j + 1);
            // The sub-diagonals run parallel to the terrain diagonal.
            tri(p, q, r, k, tone(p, q, r));
            tri(q, w, r, k, tone(q, w, r))
          }
      }
  }

  // Register everything in the 120 m cells it occupies.
  const [hx, hz] = W(0, 0);
  site(hx, hz, detail => {
    house(detail);
    enclosureWall();
    drape(apron.map(p => W(...p)), 0xc2bdb1, .05, detail ? 2.6 : 6,
      (x, z) => .93 + .07 * sin(x * 1.31 + z * .77));
    drape(yard.map(p => W(...p)), 0xb6b1a5, .05, detail ? 2.6 : 6);
    if (detail) {
      radarMast();
      const rnd = generator(874);
      for (const [u, v] of [[-17, 19.6], [-20, 12], [10.5, 17.5], [14.6, 12.6], [-14, 21]]) agave(...W(u, v), .9 + .4 * rnd());
      for (const [u, v] of [[-23.5, 8], [15.5, -3]]) pricklyPear(...W(u, v), rnd);
      pine(...W(4, -24.5), 10.5, rnd);
      pine(...W(16, -14), 8.4, rnd);
      pine(...W(-25, -18), 7.2, rnd)
    }
  });
  site(...W(3.4, -16.4), () => lookoutBlock());
  site(...W(-5.6, -22.4), detail => detail && pylon());
  site(1199.8, 5786.6, detail => {
    gate();
    if (service) cutting(service, 0, service.length - 25, detail)
  });
  for (const p of battery) site(p[0], p[1], () => ruinWall(p));
  for (let gx = 240; gx < 1320; gx += 120)
    for (let gz = 4800; gz < 6000; gz += 120) site(gx + 60, gz + 60, detail => {
      maquis(gx, gz, detail);
      rockFaces(gx, gz, detail)
    });

  // Edge lines on the narrow service road, as in the approach to the house.
  if (service)
    for (const s of service.parts)
      for (const side of [-1, 1]) stripe(s, nearbyStreets(s), side * (roadWidth(s) / 2 - .3), null, .12);

  // Collisions: the cadastral footprint already blocks the house.
  for (let i = 0; i < enclosure.length - 1; i++) localObstacle([...W(...enclosure[i]), ...W(...enclosure[i + 1])]);
  solidBox(...W(3.4, -16.4), 2.7, 2.7, A);
  solidBox(...W(-5.6, -22.4), 2.1, 2.1, A);
  solidBox(...W(13.2, 10.6), 1.3, 1.3, A);
  for (const v of [-12.3, -8.4]) solidBox(...W(-12.9, v), .5, .5, A);
  {
    const a = atan2(.956, .293) - PI / 2;
    for (const s of [-1, 1]) solidBox(1199.8 + s * 3.95 * cos(a), 5786.6 + s * 3.95 * sin(a), .7, .7, a)
  }
  for (const p of battery)
    for (let i = 0; i < p.length - 2; i += 2) localObstacle(p.slice(i, i + 4));

  // Replace the generic cadastral volume of the keeper's house.
  const cadastral = building;
  building = (h, p, detail, style) => {
    if (abs(p[0] - 1247.8) < .06 && abs(p[1] - 5870.4) < .06) return;
    return cadastral(h, p, detail, style)
  };
  // Keep the shared rural scatter off the forecourt and out of the house.
  const scatter = countryside;
  countryside = (gx, gz, detail) => {
    const first = fronts.length, uv = frontUV.length, plants = plantFaces.length;
    scatter(gx, gz, detail);
    if (gx > 1300 || gx + 120 < 1180 || gz > 5920 || gz + 120 < 5820) return;
    const kept = [], keptUV = [], keptTint = [];
    for (let q = first, k = uv; q < fronts.length; q += 18, k += 12) {
      if (compound(fronts[q], fronts[q + 2])) continue;
      kept.push(...fronts.slice(q, q + 18));
      keptUV.push(...frontUV.slice(k, k + 12));
      keptTint.push(...frontTint.slice(q, q + 18))
    }
    fronts.length = first;
    frontUV.length = uv;
    frontTint.length = first;
    plantFaces.length = plants;
    for (let i = 0; i < kept.length / 3; i++) plantFaces.push(first / 3 + i);
    fronts.push(...kept);
    frontUV.push(...keptUV);
    frontTint.push(...keptTint)
  };

  // The tower is always in the scene so it stands on the skyline from Getares
  // and the bay. Sandstone ashlar, a corbelled gallery and a grey lantern.
  const [tx, tz] = W(tower.u, tower.v);
  const lantern = new T.Group();
  {
    const savedPos = pos, savedColors = colors;
    pos = [];
    colors = [];
    const rnd = generator(1874);
    const n = 20, shaft = 15.75;
    const radius = y => 2.12 - .021 * y;
    const ring = (y, r, a) => [tx + r * cos(a), F + y, tz + r * sin(a)];
    const course = .56;
    for (let y = -1.2, j = 0; y < shaft; y += course, j++) {
      const Y = min(shaft, y + course);
      for (let i = 0; i < n; i++) {
        const a = (i + (j % 2) * .5) * 2 * PI / n, b = a + 2 * PI / n;
        const tone = j < 2 ? 0xa57f58 : rnd() < .5 ? 0xc89a6f : 0xbf8f66;
        quad(ring(y, radius(y), a), ring(y, radius(y), b), ring(Y, radius(Y), b), ring(Y, radius(Y), a), tone,
          .9 + .14 * rnd())
      }
    }
    // Plinth course and narrow windows facing the road and the sea.
    for (let i = 0; i < n; i++) {
      const a = i * 2 * PI / n, b = a + 2 * PI / n;
      quad(ring(4.2, 2.2, a), ring(4.2, 2.2, b), ring(4.75, 2.17, b), ring(4.75, 2.17, a), 0xd8b48a, 1.05)
    }
    const facing = atan2(-SA - CA * .3, -CA + SA * .3);
    for (const [y, side] of [[6.2, 0], [8.9, PI], [11.6, 0], [14.1, PI]]) {
      const a = facing + side, r = radius(y) + .02;
      localFrame(tx + r * cos(a), tz + r * sin(a), a - PI / 2, () => {
        box(0, F + y - .12, 0, .82, 1.32, .1, 0xd9b68d);
        box(0, F + y, .03, .46, 1.02, .1, 0x2d3437);
        box(0, F + y - .2, .08, .9, .1, .2, 0xd9b68d)
      })
    }
    // Moulded cornice and corbels under the gallery.
    const band = (y0, y1, r0, r1, c) => {
      for (let i = 0; i < 24; i++) {
        const a = i * PI / 12, b = a + PI / 12;
        quad(ring(y0, r0, a), ring(y0, r0, b), ring(y1, r1, b), ring(y1, r1, a), c, .92 + .12 * cos(a - .8))
      }
      disc(tx, F + y1, tz, r1, r1, c, 24)
    };
    band(shaft, shaft + .18, 1.82, 2.02, 0xd8b48a);
    band(shaft + .18, shaft + .32, 2.02, 2.02, 0xcfa47a);
    for (let i = 0; i < 16; i++) {
      const a = i * PI / 8;
      localFrame(tx + 2.05 * cos(a), tz + 2.05 * sin(a), a - PI / 2, () => {
        box(0, F + shaft + .32, 0, .3, .48, .34, 0xd2a97d);
        box(0, F + shaft + .55, .06, .3, .25, .48, 0xd2a97d)
      })
    }
    band(shaft + .8, shaft + 1.02, 2.5, 2.5, 0xddd6c6);
    const deck = shaft + 1.02;
    // Railing.
    for (let i = 0; i < 28; i++) {
      const a = i * PI / 14;
      box(tx + 2.4 * cos(a), F + deck, tz + 2.4 * sin(a), .05, 1.02, .05, 0xeef0ec);
      for (const y of [.48, 1]) box(tx + 2.4 * cos(a + PI / 28), F + deck + y, tz + 2.4 * sin(a + PI / 28), .56, .05, .05,
        0xeef0ec, a + PI / 28 + PI / 2)
    }
    // Lantern pedestal, astragals and a ribbed dome with ventilator and vane.
    const glassBase = deck + .72, glassTop = glassBase + 1.9;
    band(deck, glassBase - .06, 1.36, 1.36, 0xe8e7e1);
    localFrame(tx + 1.36 * cos(facing), tz + 1.36 * sin(facing), facing - PI / 2, () =>
      box(0, F + deck + .03, .02, .5, .6, .04, 0x5c6568));
    band(glassBase - .06, glassBase, 1.3, 1.3, 0x4c5558);
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6;
      box(tx + 1.25 * cos(a), F + glassBase, tz + 1.25 * sin(a), .07, 1.9, .07, 0x3e4648, a + PI / 2);
      box(tx + 1.25 * cos(a + PI / 12), F + glassBase + .93, tz + 1.25 * sin(a + PI / 12), .66, .05, .05, 0x3e4648,
        a + PI / 12 + PI / 2)
    }
    band(glassTop, glassTop + .16, 1.5, 1.5, 0x4f5a5f);
    let prev = null;
    for (let j = 0; j <= 4; j++) {
      const t = j / 4, y = glassTop + .16 + 1 * sin(t * PI / 2), r = 1.42 * cos(t * PI / 2) + .05;
      const row = [];
      for (let i = 0; i < 16; i++) row.push(ring(y, r, i * PI / 8));
      if (prev)
        for (let i = 0; i < 16; i++) quad(prev[i], prev[(i + 1) % 16], row[(i + 1) % 16], row[i], 0x5c676c,
          (.78 + .3 * cos(i * PI / 8 - .8)) * (i % 2 ? 1 : .94));
      prev = row
    }
    blob(tx, F + glassTop + 1.42, tz, .25, .25, .25, 0x4a5458);
    cylinder(tx, tz, glassTop + F + 1.6, .035, 1.25, 0x3a4144, 5);
    box(tx, F + glassTop + 2.45, tz, .95, .05, .04, 0x3a4144, .9);
    box(tx + .4 * cos(.9), F + glassTop + 2.38, tz + .4 * sin(.9), .22, .2, .02, 0x3a4144, .9);
    for (const a of [0, PI / 2]) box(tx, F + glassTop + 2.12, tz, .7, .03, .03, 0x3a4144, a);
    const body = mesh();
    lantern.add(body);
    pos = savedPos;
    colors = savedColors;
    // Glazing and the lit optic inside.
    const glass = new T.Mesh(new T.CylinderGeometry(1.24, 1.24, 1.84, 12, 1, true), new T.MeshBasicMaterial({
      color: 0xa9c4cc,
      transparent: true,
      opacity: .3,
      depthWrite: false,
      side: T.DoubleSide
    }));
    glass.position.set(tx, F + glassBase + .95, tz);
    glass.renderOrder = 2;
    const lamp = new T.Mesh(new T.CylinderGeometry(.42, .42, 1.15, 10), new T.MeshBasicMaterial({ color: 0x8b7a55 }));
    lamp.position.set(tx, F + glassBase + .9, tz);
    const dim = new T.Color(0x8b7a55), lit = new T.Color(0xfff6dc);
    // Fl(4) 20 s: four short flashes, then a long eclipse.
    lamp.onBeforeRender = () => {
      const t = performance.now() / 1000 % 20;
      const k = t < 10 ? max(0, 1 - abs(t % 2.5 - .25) / .25) : 0;
      lamp.material.color.copy(dim).lerp(lit, k)
    };
    lantern.add(glass, lamp);
    lantern.userData = { focal: F + glassBase + .9 };
    scene.add(lantern)
  }
  return { F, lantern, tower: { x: tx, z: tz }, frame: W, toLocal, service }
})();
