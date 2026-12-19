import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { atan2, hypot, key, max, min } from '../core/network.js';
import { passages, roadMove } from '../core/roadworks.js';
import { box, cells, cylinder, pavement, quad } from '../scene/world.js';
import { localObstacle } from '../core/roam.js';
import { roadWidth } from '../scene/markings.js';
register({ get accesoNorte() { return accesoNorte } });

// Acceso Norte al Puerto de Algeciras: the dual-carriageway viaduct that leaves
// the N-357 north of the Cámara de Comercio, runs east along the old breakwater
// causeway, curves south-east across the bay water and lands on the Isla Verde
// container quay.
//
// The OSM ways give the first 60 m (two one-way 'bridge' ways, 1620 and 203),
// the causeway (way 204) and the quay road (way 205); the 240 m crossing between
// them is unmapped. transport.js carries one span along the centreline of the
// whole viaduct (the gap closed with a smooth curve that follows the causeway
// heading and the quay heading), so driving, walking, the camera and the 2D map
// all follow the deck through the shared span mechanism. This file replaces the
// generic profile with a gentle crown over the water and draws the box girder,
// the slender piers with hammerhead caps, the median barrier and the lamps.
// The pier spacing, the girder depth and the profile are interpretations from
// the aerial view; nothing is bundled from a photograph.
const accesoNorte = (() => {
  const track = passages.get(1620);
  if (!track) return;
  const nodes = track.nodes, sS = track.start, sE = track.end, W = track.half;
  track.viaduct = true;

  // ---------------------------------------------------------- profile --
  const sAt = (x, z) => {
    let best = nodes[0], d = Infinity;
    for (const p of nodes) {
      const e = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (e < d) { d = e; best = p }
    }
    return best.s
  };
  const sGap0 = sAt(-330.9, -2112.3), sGap1 = sAt(-149.2, -1957);
  const sMid = (sGap0 + sGap1) / 2;
  const keys = [
    // The viaduct leaves the ground at its abutment, where the mapped bridge
    // begins past the N-357 junction, and climbs at about 4% over the
    // promenade by the beach, staying high over the water.
    [sS, nodes.find(p => p.s === sS).h + .3], [sS + 120, 12.5], [sGap0 - 60, 13.5],
    [sMid, 18], [sGap1 + 20, 15.5], [sE, 12]
  ];
  const target = s => {
    for (let i = 1; i < keys.length; i++) if (s <= keys[i][0]) {
      const [s0, y0] = keys[i - 1], [s1, y1] = keys[i];
      return y0 + (y1 - y0) * (s - s0) / (s1 - s0)
    }
    return keys.at(-1)[1]
  };
  const first = nodes.findIndex(p => p.s === sS), last = nodes.findIndex(p => p.s === sE);
  let y = nodes.slice(first, last + 1).map(p => target(p.s));
  // Round the kinks of the piecewise grade with a moving average.
  for (let pass = 0; pass < 4; pass++) {
    const q = y.slice();
    for (let i = 1; i < y.length - 1; i++) {
      let t = 0, n = 0;
      for (let k = -6; k <= 6; k++) {
        const j = i + k;
        if (j < 0 || j >= y.length) continue;
        t += y[j]; n++
      }
      q[i] = t / n
    }
    y = q
  }
  for (let i = 0; i < y.length; i++) nodes[first + i].y = max(y[i], nodes[first + i].h + 1.2);
  // Ramps: the same easing roadworks.js uses, now towards the new deck level.
  for (const p of nodes) {
    if (p.s >= sS && p.s <= sE) continue;
    // From the N-357 to the abutment the road runs on the ground, as in the
    // aerial view: no ramp, no walls.
    if (p.s < sS) { p.y = p.h; p.mix = 0; p.grade = true; continue }
    const before = p.s < sS, outer = before ? nodes[0] : nodes.at(-1), inner = nodes[before ? first : last];
    const t = (p.s - outer.s) / (inner.s - outer.s), f = t * t * (3 - 2 * t);
    p.y = max(outer.h + (inner.y - outer.h) * (.56 * t + .44 * f), p.h);
    p.mix = min(1, t * 4)
  }

  // ------------------------------------------------------------ driving --
  // resolveMove() refuses every point on water or outside the town outline
  // before it looks at the decks, so a bridge over the bay could not be driven.
  // Let a deck that is a bridge carry traffic over such points.
  const groundMove = hub.resolveMove;
  hub.resolveMove = function (X, Z, a, placing = false, walking = false, current = null, lift = 0) {
    const hit = groundMove(X, Z, a, placing, walking, current, lift);
    if (hit) return hit;
    const deck = roadMove(X, Z, a, placing, walking, current);
    return deck && deck.track.bridge ? deck : hit
  };

  // The generic parapets followed the old ramp. Rebuild them along the
  // approaches where the deck now stands more than a metre off the ground.
  for (const wall of track.walls || []) wall.p.fill(1e7);
  for (const { a, b, span } of track.sections) {
    if (span || a.grade || Math.max(a.y - a.h, b.y - b.h) <= 1) continue;
    for (const r of [-W, W])
      localObstacle([a.x + a.u * r, a.z + a.v * r, b.x + b.u * r, b.z + b.v * r], 'parapet').top = Math.max(a.y, b.y) + 1.1
  }

  // ----------------------------------------------------------- stream --
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }
  const P = (p, r, dy) => [p.x + p.u * r, p.y + dy, p.z + p.v * r];
  const CONC = 0xbdb9b0, CONC_D = 0x9c9a94, EDGE = 0xd4d1c7;

  // Hexahedron between two cross sections of the same node (taper along r).
  function girder(a, b) {
    const hw = W - 2.4, bw = W - 5.4, top = -.72, bot = -2.75;
    for (const s of [-1, 1]) {
      quad(P(a, s * hw, top), P(b, s * hw, top), P(b, s * bw, bot), P(a, s * bw, bot), CONC_D, .9);
      // Wing soffit rising to the edge, and a pale fascia strip.
      quad(P(a, s * W, top), P(b, s * W, top), P(b, s * hw, top), P(a, s * hw, top), CONC, .8);
      quad(P(a, s * W, top), P(b, s * W, top), P(b, s * W, -.1), P(a, s * W, -.1), EDGE, 1)
    }
    quad(P(a, -bw, bot), P(b, -bw, bot), P(b, bw, bot), P(a, bw, bot), CONC, .72)
  }

  // Concrete median barrier, 0.85 m high with a sloped profile.
  function median(a, b) {
    quad(P(a, -.45, .04), P(b, -.45, .04), P(b, -.2, .85), P(a, -.2, .85), 0xcfccc2, .92);
    quad(P(a, .45, .04), P(b, .45, .04), P(b, .2, .85), P(a, .2, .85), 0xcfccc2, .76);
    quad(P(a, -.2, .85), P(b, -.2, .85), P(b, .2, .85), P(a, .2, .85), 0xe0ddd2, 1)
  }

  // Double-arm post at the median is not used: a single arm per edge lights
  // its own carriageway, as on the real viaduct.
  function lamp(p, side) {
    const r = side * (W - .55), [x, , z] = P(p, r, 0), y0 = p.y + .76;
    cylinder(x, z, y0, .24, .45, 0x7d8284, 8);
    cylinder(x, z, y0 + .45, .105, 9.2, 0x8d9396, 8);
    const hx = x - p.u * side * 2.5, hz = z - p.v * side * 2.5;
    quad([x, y0 + 9.5, z], [x, y0 + 9.68, z], [hx, y0 + 9.88, hz], [hx, y0 + 9.7, hz], 0x7d8284, 1);
    box(hx, y0 + 9.66, hz, .95, .14, .34, 0xe7e6d8, atan2(p.v, p.u));
    box(hx, y0 + 9.8, hz, 1.05, .1, .4, 0x5d6467, atan2(p.v, p.u))
  }

  // Hammerhead pier: round-edged column, flaring cap under the girder.
  function pier(p, along, detail) {
    const ground = elevation(p.x, p.z), water = ground < .1;
    const base = water ? -1.6 : ground - .5, capTop = p.y - 2.75, capBot = capTop - 1.25;
    if (capBot - base < .6) return;
    const u = [along[0], along[1]], v = [p.u, p.v];
    const C = (s, r, h) => [p.x + u[0] * s + v[0] * r, h, p.z + u[1] * s + v[1] * r];
    const ring = (sw, rw, h0, h1, shade) => {
      for (const [i, j, sa, ra] of [[0, 1, -1, -1], [1, 2, 1, -1], [2, 3, 1, 1], [3, 0, -1, 1]]) {
        const A = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        const [s0, r0] = A[i], [s1, r1] = A[j];
        quad(C(s0 * sw, r0 * rw, h0), C(s1 * sw, r1 * rw, h0), C(s1 * sw, r1 * rw, h1), C(s0 * sw, r0 * rw, h1),
          CONC, [.62, .8, .98, .52][i] * shade)
      }
    };
    const colTop = capBot;
    // Column: slightly tapering upward, wide across the bridge.
    const taper = (sw0, rw0, sw1, rw1, h0, h1) => {
      const A = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++) {
        const [s0, r0] = A[i], [s1, r1] = A[(i + 1) % 4];
        quad(C(s0 * sw0, r0 * rw0, h0), C(s1 * sw0, r1 * rw0, h0), C(s1 * sw1, r1 * rw1, h1), C(s0 * sw1, r0 * rw1, h1),
          CONC, [.62, .8, .98, .52][i])
      }
    };
    taper(.95, 1.65, .8, 1.35, base, colTop);
    // Cap: flares to the underside of the girder width.
    taper(.8, 1.35, 1.35, 3.9, capBot, capTop);
    // Bearing plinth under the girder and, in the water, a pile cap at tide level.
    ring(1.45, 4.0, capTop, capTop + .01, .6);
    if (water) {
      taper(2.6, 3.6, 2.2, 3.1, -1.6, 1.1);
      quad(C(-2.2, -3.1, 1.1), C(2.2, -3.1, 1.1), C(2.2, 3.1, 1.1), C(-2.2, 3.1, 1.1), CONC, .85)
    }
    if (detail) {
      // Shadow lines on the column faces.
      for (const rs of [-1, 1])
        quad(C(0, rs * 1.67, base + .01), C(0, rs * 1.67, base + .01), C(0, rs * 1.39, colTop), C(0, rs * 1.39, colTop), CONC_D, 1)
    }
  }

  // Piers stand off the roads that pass underneath.
  function clear(p) {
    const list = pavement.get(key(p.x, p.z))?.streets || [];
    for (const s of list) {
      if (s.route.structure === track) continue;
      const t = max(0, min(s.d, (p.x - s.x) * s.dx + (p.z - s.z) * s.dz));
      if (hypot(p.x - s.x - t * s.dx, p.z - s.z - t * s.dz) < roadWidth(s) * .5 + 3.5) return false
    }
    return true
  }

  // Under the bridge, between the abutment and the beach, the ground is a
  // paved pedestrian promenade with benches, as on the real site.
  const PAVING = 0xcbc3b1, PAVING_D = 0xc3bba9;
  function promenade(a, b, j) {
    const span = W + 7, n = 6;
    for (let i = 0; i < n; i++) {
      const r0 = -span + 2 * span * i / n, r1 = -span + 2 * span * (i + 1) / n;
      const G = (p, r) => { const x = p.x + p.u * r, z = p.z + p.v * r; return [x, elevation(x, z) + .06, z] };
      quad(G(a, r0), G(b, r0), G(b, r1), G(a, r1), (i + j) % 2 ? PAVING : PAVING_D, .95)
    }
    if (j % 4 === 0) for (const side of [-1, 1]) {
      const r = side * (W + 4.2), x = a.x + a.u * r, z = a.z + a.v * r, y = elevation(x, z) + .06;
      box(x, y + .38, z, 1.8, .08, .5, 0x8a6a4a, atan2(a.v, a.u) + Math.PI / 2);
      box(x, y, z, .3, .38, .4, 0x6f7477, atan2(a.v, a.u) + Math.PI / 2)
    }
  }
  for (const sec of track.sections) {
    const { a, b, index: j } = sec;
    if (!sec.span || a.s > sGap0 + 20) continue;
    if (a.y - a.h < 5 || elevation(a.x, a.z) < .4) continue;
    site((a.x + b.x) / 2, (a.z + b.z) / 2, () => promenade(a, b, j))
  }

  const PIER_EVERY = 12;       // nodes, about 43 m
  const LAMP_EVERY = 10;       // nodes, about 36 m
  for (const sec of track.sections) {
    if (!sec.span) continue;
    const { a, b, index: j } = sec;
    site((a.x + b.x) / 2, (a.z + b.z) / 2, detail => {
      girder(a, b);
      median(a, b);
      if (detail) {
        if (j % LAMP_EVERY === 3) lamp(a, -1);
        if (j % LAMP_EVERY === 8) lamp(a, 1)
      }
    });
    if (j % PIER_EVERY === 6 && a.s - sS > 12 && sE - a.s > 12 && clear(a))
      site(a.x, a.z, detail => pier(a, [sec.dx, sec.dz], detail))
  }
  return { track }
})();

export { accesoNorte };
