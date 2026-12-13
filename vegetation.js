'use strict';
// Eight tiles share one draw per terrain cell. The three broadleaf variants
// are seeded once, so crossing a cell boundary never reshuffles the trees.
function plantAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const c = canvas.getContext('2d');
  let state = 89213;
  const random = () => ((state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296);

  function blade(x, y, X, Y, bend, w, color) {
    const dx = X - x,
      dy = Y - y,
      d = hypot(dx, dy) || 1;
    const nx = -dy / d,
      ny = dx / d;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y);
    for (const s of [1, -1]) {
      const r = bend + s * w;
      c.quadraticCurveTo(x + dx * .53 + nx * r, y + dy * .53 + ny * r, s === 1 ? X : x, s === 1 ? Y : y)
    }
    c.fill()
  }
  for (let id = 0; id < 8; id++) {
    c.save();
    c.translate(id % 4 * 512, floor(id / 4) * 512);
    c.beginPath();
    c.rect(1, 1, 510, 510);
    c.clip();
    if (id === 4 || id === 5) {
      c.drawImage(surfaces.plants[id - 4], 0, 0, 512, 512);
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = id === 4 ? '#d9b992' : '#f9e5cd';
      c.fillRect(0, 0, 512, 512)
    } else if (id === 6) {
      // A single pinnate frond, mapped along a bent spine in 3D.
      blade(256, 519, 256, 2, 0, 13, '#978241');
      for (let j = 0; j < 61; j++)
        for (const s of [-1, 1]) {
          const t = j / 61,
            y = 496 - t * 478;
          const length = (.26 + .73 * Math.pow(sin(PI * t), .63)) * (198 + random() * 48);
          blade(256, y, 256 + s * length, y - 24 - random() * 65, s * (10 + 27 * random()), 4 + random() *
            8,
            'hsl(' + (66 + random() * 25) + ',44%,' + (23 + random() * 20 + t * 8) + '%)')
        }
    } else if (id === 3) {
      for (let i = 0; i < 380; i++) {
        const x = 120 + random() * 272;
        blade(x, 520, x + random() * 250 - 125, 40 + random() * 378, random() * 100 - 50, 3 + random() * 10,
          'hsl(' + (43 + random() * 31) + ',40%,' + (29 + random() * 33) + '%)')
      }
    } else {
      const hue = [90, 76, 108, 0, 0, 0, 0, 98][id];
      for (let i = 0; i < 96; i++) {
        const theta = random() * 2 * PI,
          r = 184 * Math.sqrt(random());
        const x = 256 + r * cos(theta),
          y = 256 + r * sin(theta);
        blade(256, 382, x, y, random() * 30, 3, '#55432a');
        const sun = (1 - y / 512) * 12 + random() * 11;
        for (let j = 0; j < 38; j++) {
          const a = random() * 2 * PI,
            d = 56 * Math.sqrt(random());
          const X = x + d * cos(a),
            Y = y + d * sin(a);
          const L = 13 + random() * 21,
            dir = a + random() - .5;
          const tone = 13 + random() * 13 + sun + j * .13;
          blade(X, Y, X + cos(dir) * L, Y + sin(dir) * L, 4, 7 + random() * 10,
            'hsl(' + (hue + random() * 18 - 8) + ',' + (32 + random() * 22) + '%,' + tone + '%)')
        }
        if (id === 7 && random() < .34) {
          const g = c.createRadialGradient(x - 3, y - 3, 1, x, y, 9);
          g.addColorStop(0, '#ffcb52');
          g.addColorStop(1, '#b84909');
          c.fillStyle = g;
          c.beginPath();
          c.arc(x, y, 9, 0, PI * 2);
          c.fill()
        }
      }
    }
    c.restore()
  }
  surfaces.plants.length = 0;
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  return tex
}

const plantFaces = [];
const foliage = new T.MeshBasicMaterial({
  map: plantAtlas(),
  side: T.DoubleSide,
  vertexColors: true,
  alphaTest: .39
});
foliage.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>',
    '#include <uv_vertex>\n vMapUv.x=-vMapUv.x;')
};

// Negative U marks the alpha-tested geometry in the shared shadow pass.
function leafQuad(a, b, c, d, id, tint = 1, lo = 0, hi = 1, left = 0, right = 1) {
  const first = fronts.length / 3;
  fronts.push(...a, ...b, ...c, ...a, ...c, ...d);
  const u = t => -(id % 4 + .007 + .986 * t) / 4,
    v = t => (floor(id / 4) + .007 + .986 * (1 - t)) / 2;
  const l = u(left),
    r = u(right),
    y = v(lo),
    Y = v(hi);
  frontUV.push(l, y, r, y, r, Y, l, y, r, Y, l, Y);
  for (let i = 0; i < 6; i++) {
    plantFaces.push(first + i);
    const f = tint * (i === 0 || i === 1 || i === 3 ? .74 : 1.04);
    frontTint.push(f, f, f)
  }
}

function stem(x, y, z, X, Y, Z, r, R, id, n = 7) {
  const count = id === 4 ? max(1, Math.round((Y - y) / 2.1)) : 1;

  function point(i, t) {
    const a = 2 * PI * i / n,
      w = r + (R - r) * t;
    return [x + (X - x) * t + w * cos(a), y + (Y - y) * t, z + (Z - z) * t + w * sin(a)]
  }
  for (let j = 0; j < count; j++)
    for (let i = 0; i < n; i++) {
      const t = j / count,
        T = (j + 1) / count;
      leafQuad(point(i, t), point(i + 1, t), point(i + 1, T), point(i, T), id, 1.15, 0, 1, i / n, (i + 1) /
        n)
    }
}

function spray(x, y, z, w, h, angle, id, tint, lean = 0) {
  const u = cos(angle) * w,
    v = sin(angle) * w;
  const dx = -sin(angle) * lean,
    dz = cos(angle) * lean;
  leafQuad([x - u, y, z - v], [x + u, y, z + v], [x + u + dx, y + h, z + v + dz], [x - u + dx, y + h, z -
    v + dz
  ], id, tint)
}

function tuft(x, y, z, h) {
  for (let j = 0; j < 2; j++) spray(x, y, z, h * .67, h, j * PI * .5 + x, 3, 1.03)
}

function shrub(x, y, z, r, h, detail = true) {
  const phase = x * 3 + z;
  for (let j = 0; j < (detail && !low ? 5 : 3); j++) {
    const a = j * 2.4 + phase;
    spray(x + r * .26 * cos(a), y - h * .12, z + r * .26 * sin(a), r, h * 1.28, a, j % 2, .83 + .17 * cos(
      a), h * .24)
  }
}

function grove(x, z, small = false, y = 0, detail = true) {
  const phase = rand() * 6.28,
    scale = small ? .7 : .84 + rand() * .36;
  const height = scale * (small ? 3.9 : 4.1 + rand() * .74);
  const dense = detail && !low;
  const type = small ? 7 : floor(rand() * 3);
  const bx = x + .15 * cos(phase),
    bz = z + .15 * sin(phase);
  stem(x, y - .48, z, bx, y + height * .8, bz, .23 * scale, .115 * scale, 5, dense ? 8 : 5);
  const count = dense ? 9 : 5;
  for (let i = 0; i < count; i++) {
    const a = phase + i * 2.4,
      r = scale * (i === 0 ? 0 : 1.29 + .41 * sin(a * 7));
    const X = x + cos(a) * r,
      Z = z + sin(a) * r;
    const H = y + height + scale * (i === 0 ? 1.12 : .45 * sin(a * 3));
    if (dense && i > 0) {
      const size = scale * (.73 + .16 * cos(a));
      spray(X + .86 * scale * cos(a), H - .59 * scale, Z + .86 * scale * sin(a), size, size * 1.67, a +
        1.57, type, 1.08, -.32)
    }
    if (i < 5 && detail) stem(bx, y + height * .49, bz, X, H, Z, .104 * scale, .036 * scale, 5, 4);
    for (let j = 0; j < (dense ? 3 : 2); j++) {
      const tilt = (j === 2 ? 1.45 : .47) * scale;
      spray(X, H - 1.6 * scale, Z, 1.75 * scale, 3.27 * scale, a + j * 1.17, type,
        (i === 0 ? 1.18 : .82 + .15 * cos(a)) * (j === 0 ? .81 : 1), tilt)
    }
  }
  if (detail)
    for (let k = 0; k < 4; k++) {
      const a = k * 1.58 + phase;
      tuft(x + cos(a) * .3, y - .04, z + sin(a) * .3, .22 + .08 * sin(a))
    }
}

function palm(x, z, h = 8) {
  const a = rand() * 6.28,
    q = Math.sqrt(h / 8);
  const X = x + .33 * cos(a),
    Z = z + .33 * sin(a);
  stem(x, -.3, z, X, h, Z, .238 * q, .172 * q, 4, low ? 7 : 10);
  stem(X, h - .79, Z, X, h + .11, Z, .2 * q, .39 * q, 4, 8);
  const count = low ? 20 : 30,
    steps = low ? 4 : 7;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996 + a,
      tier = i / count,
      u = cos(angle),
      v = sin(angle);
    const r = (1.74 + 1.79 * sin(tier * PI) + .37 * cos(i * 13.4)) * q;
    const rise = (tier * 5.45 - 2.65 + .37 * sin(angle * 8.)) * q;
    const point = (t, s) => {
      const w = s * (.38 + .23 * sin(t * PI)) * q;
      const d = r * t * (1 + .36 * (1 - t));
      return [X + d * u - w * v, h + rise * t + 5.1 * q * t * (1 - t) + w * .39, Z + d * v + w * u]
    };
    for (let j = 0; j < steps; j++) {
      const t = j / steps,
        T = (j + 1) / steps;
      leafQuad(point(t, -1), point(t, 1), point(T, 1), point(T, -1), 6, .64 + tier * .69, t, T)
    }
  }
}
