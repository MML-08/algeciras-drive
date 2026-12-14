'use strict';
// Local panels use metres and the same orientation as localFrame.
function waterfrontLabel(x, z, a, u, y, v, w, h, text, color, style = 'bold', back = null) {
  const sheet = document.createElement('canvas');
  sheet.width = Math.min(1400, Math.round(192 * w / h));
  sheet.height = 192;
  const c = sheet.getContext('2d');
  if (back) {
    c.fillStyle = back;
    c.fillRect(0, 0, sheet.width, 192)
  }
  c.font = style + ' 150px ' + (style.includes('italic') ? 'Georgia' : 'Arial');
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.shadowColor = '#17232f99';
  c.shadowOffsetX = 6;
  c.shadowOffsetY = 9;
  c.shadowBlur = 5;
  c.fillStyle = color;
  c.fillText(text, sheet.width * .5, 102, sheet.width * .96);
  const texture = new T.CanvasTexture(sheet);
  texture.colorSpace = T.SRGBColorSpace;
  const label = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({
    map: texture,
    alphaTest: .36,
    polygonOffset: true,
    polygonOffsetFactor: -1
  }));
  label.rotation.y = -a;
  label.position.set(x + u * cos(a) - v * sin(a), elevation(x, z) + y, z + u * sin(a) + v * cos(a));
  scene.add(label)
}

const mallFrame = [-754, -999, -1.55];

function mallGlass(x, y, z, w, h, panes, levels) {
  const step = w / panes;
  for (let i = 0; i < panes; i++) {
    const X = x - w / 2 + (i + .5) * step;
    const base = [0x174151, 0x1b4658, 0x204857, 0x1e4551][i % 4];
    for (let j = 0; j < levels; j++) {
      const lo = y + j * h / levels,
        hi = lo + h / levels;
      quad([X - step / 2, lo, z], [X + step / 2, lo, z], [X + step / 2, hi, z], [X - step / 2, hi, z], base,
        .84 + .15 * j)
    }
    box(X - step / 2, y, z + .04, .05, h, .07, 0x384f56)
  }
  for (let j = 0; j <= levels; j++) box(x, y + j * h / levels, z + .05, w, .065, .09, 0x39474a)
}

add(-754, -999, detail => localFrame(...mallFrame, () => {
  const white = 0xe6e4df;
  box(0, 0, -6, 96, 21, 48, white);
  box(0, 20.8, -6, 93, 2.38, 46, 0x343936);
  for (const s of [-1, 1]) {
    box(s * 22.4, 0, 21, 19.7, 20.7, 8, white);
    mallGlass(s * 23.5, 4.2, 25.08, 17, 15.2, 10, 7);
    box(s * 40, 0, 16, 16, 21.9, 12, white);
    panel(s * 40, 0, 22.07, 16, 21.9, 54, 4, 5);
    mallGlass(s * 40, 15.1, 22.16, 15.8, 2.45, 9, 2);
    for (let j = 0; j < 5; j++) {
      box(s * 13.9, 4.5 + j * 3.1, 25.7, 2.65, .18, 4, white);
      box(s * 32.3, 4.5 + j * 3.1, 24.3, 2.75, .18, 4.6, white)
    }
    box(s * 34, 0, 25.6, 28, 4.7, 5.3, 0xb6b8b2);
    panel(s * 34, 0, 28.28, 28, 4.7, 54, 8, 1);
    for (let i = 0; i < 4; i++) mallGlass(s * (22.7 + i * 6.4), .45, 28.34, 4.8, 3.54, 3, 1)
  }
  box(0, 0, 24, 26, 26, 15, white);
  panel(0, 0, 31.54, 26, 26, 54, 8, 7);
  mallGlass(7.98, 5.4, 31.66, 1.81, 14.9, 2, 7);
  box(-2.2, 10.6, 31.67, 7.11, 9.81, .22, 0x777e81);
  panel(-2.2, 10.76, 31.81, 6.81, 9.47, 55);
  for (let i = -1; i <= 1; i++) box(-2.2 + i * 3, 10.31, 32, .24, .21, .53, 0x41494b);
  mallGlass(0, .1, 31.69, 20, 5.16, 14, 2);
  box(0, 5.44, 33, 23, .4, 4.3, white);
  for (let j = -2; j <= 2; j++) cylinder(j * 5, 34.8, 0, .17, 5.44, 0xbcc0bc, 8);
  if (detail)
    for (let i = -4; i <= 4; i++) {
      box(i * 4.6, 23.1, -3, 3.6, .89, 4.3, 0x888d89);
      box(i * 4.6, 24, -3, 3.7, .11, 4.45, 0xbfc6bf)
    }
}));
waterfrontLabel(...mallFrame, -1.97, 22.47, 31.76, 18.86, 2.81, 'BAHÍA DE ALGECIRAS', '#224c94',
  'italic bold');
waterfrontLabel(...mallFrame, -6.69, 24.05, 31.77, 9.45, 1.12, 'CENTRO COMERCIAL', '#00644d');
waterfrontLabel(...mallFrame, -40, 19.65, 22.32, 14.4, 2.93, 'HIPERCOR', '#28529d');
waterfrontLabel(...mallFrame, 40, 19.68, 22.34, 15.76, 3.1, 'El Corte Inglés', '#007851', 'italic bold');
waterfrontLabel(...mallFrame, -6, 3.7, 31.91, 7, 1.61, 'El Corte Inglés', '#f4f4e9', 'italic bold',
  '#006d48');

// Continuous shopfront, upper dining terrace and taxi rank on Pérez Arriete.
const terrace = [-697, -996, -1.48];
solidBox(...terrace.slice(0, 2), 58, 13, terrace[2]);
add(-697, -996, detail => localFrame(...terrace, () => {
  const stone = 0xb5b3ab;
  box(0, 0, -6, 35.6, 4.22, 24, stone);
  box(0, 0, -11, 58, 4.22, 14, stone);
  box(0, 4.17, -6, 36, 1.36, 25, 0xaaa99f);
  box(0, 5.51, -6, 36, .15, 25.32, 0xdeddd5);
  mallGlass(0, .54, 6.11, 35.6, 3.54, 24, 1);
  for (let i = -4; i <= 4; i++) {
    if (i % 2 === 0) panel(i * 3.89, .59, 6.22, 3.81, 3.43, 55);
    else {
      mallGlass(i * 3.89, .59, 6.22, 3.81, 3.43, 3, 2);
      panel(i * 3.89, 1.51, 6.32, 2.1, 1.28, 55)
    }
    box(i * 3.89 - 1.94, .5, 6.24, .105, 3.64, .09, 0x161e23)
  }
  for (const s of [-1, 1]) {
    box(s * 25, 0, 1.5, 8, 7.66, 10.2, 0xe3e2dd);
    mallGlass(s * 25, .14, 6.69, 6.52, 3.31, 5, 1);
    for (let i = -2; i <= 2; i++) {
      const u = s * 25 + i * 1.22;
      box(u, .12, 6.78, .086, 3.32, .132, 0x263031);
      box(u, .95, 6.84, .041, .72, .063, 0xd1c4ad)
    }
    for (const y of [.23, 2.77, 3.32]) box(s * 25, y, 6.78, 6.5, .087, .11, 0x283232);
    mallGlass(s * 25, 4.64, 6.69, 6.49, 2.14, 3, 1);
    box(s * 25, 3.54, 6.73, 6.83, 1.06, .3, 0x272d2c);
    for (let i = 0; i < 30; i++) box(s * 19.4, .15 + i * .18, 6.52 - i * .31, 2.74, .19, .32,
      0xd5d3c9);
    for (let j = 0; j < 2; j++) box(s * (17.92 + j * 2.83), 0, 6.42, .25, 5.58, .33, 0x8c8a83)
  }
  for (let i = -20; i <= 20; i += 2) box(i, 5.64, 6.26, .069, 1.08, .06, 0x55636a);
  for (let y of [5.82, 6.22, 6.66]) box(0, y, 6.32, 41, .068, .07, 0x616d70);
  for (const x of [-12, -6, 0, 6, 12]) {
    for (const z of [-3, 4]) box(x, 5.6, z, .14, 3.4, .14, 0xe7e6dc);
    box(x, 8.94, .5, .16, .17, 7.4, 0xf5f2ea);
    if (detail)
      for (const z of [1.6, 3.3]) {
        cylinder(x + .9, z, 5.68, .04, .68, 0x564f42, 6);
        cylinder(x + .9, z, 6.36, .63, .075, 0xd7d1b3, 10)
      }
  }
  for (const y of [8.52, 9.12]) box(0, y, 4.04, 25, .1, .13, 0xeaeae1);
  for (let j = -12; j <= 12; j++) box(j, 9, .5, .7, .095, 7.18, 0xb8a384);
  for (const i of [-15, 15]) {
    box(i, 5.6, 2.4, 1.25, .84, 1.25, 0xe7e0d1);
    // Small palms on the roof are raised relative to the main pavement.
    const start = fronts.length;
    palm(i, 2.4, 4.8);
    for (let k = start + 1; k < fronts.length; k += 3) fronts[k] += 6.35
  }
  for (const x of [-11, 9]) {
    box(x, .38, 8.3, 3.6, .19, .61, 0xafaba5);
    for (const t of [-1, 1]) box(x + t, 0, 8.3, .22, .38, .55, stone)
  }
}));
for (const s of [-1, 1]) {
  waterfrontLabel(...terrace, s * 25, 4.06, 6.93, 6.42, 1.04, 'El Corte Inglés', '#00664b', 'italic bold',
    '#f4f3e8');
  const z = -996 + s * 14,
    x = -685 - (z + 996) * .09;
  add(x, z, () => {
    cylinder(x, z, 0, .048, 3.36, 0x8a908c, 7);
    box(x, 2.62, z, .08, .54, .79, 0x184585);
    for (let i = 0; i < 2; i++) {
      const r = i ? .29 : .36;
      for (let j = 0; j < 24; j++) {
        const point = a => [x + .07 + i * .01, 2.12 + r * cos(a), z + r * sin(a)];
        tri([x + .07 + i * .01, 2.12, z], point(j * PI / 12), point((j + 1) * PI / 12), i ? 0x2d56a4 :
          0xb6292d)
      }
    }
  });
  waterfrontLabel(x, z, -1.48, 0, 2.91, .094, .88, .44, 'TAXI', '#ffffff', 'bold', '#17458e')
}

// The long east edge of the Llano is the straight quay in the coastline data.
// The DEM transitions to water about ten metres inland of the OSM line.
const quayX = z => -418.1 - (z + 103) * .1329;

function paintWaterfront(c, x, z) {
  if (x >= -840 && x <= -600 && z >= -1200 && z <= -960) {
    c.fillStyle = '#b9b6ad';
    c.fillRect(-720, -1066, 42, 148)
  }
  if (x >= -720 && x <= -600 && z >= -1200 && z <= -960) {
    c.fillStyle = '#bbaaaa';
    c.fillRect(-669, -1022.7, 2.7, 5.3);
    c.fillStyle = '#e3e1d7';
    c.fillRect(-683, -1023.9, 6.6, .19)
  }
  if (x < -720 || x > -300 || z < -960 || z > -120) return;

  function belt(from, to, left, right, color) {
    c.fillStyle = color;
    c.beginPath();
    for (const [Z, u] of [
        [from, left],
        [to, left],
        [to, right],
        [from, right]
      ]) c.lineTo(quayX(Z) - u, Z);
    c.closePath();
    c.fill()
  }
  // Avenue-side cycle path follows the eastern kerb to the port access.
  const path = [
    [-487, -456],
    [-487, -430],
    [-492, -358],
    [-498, -266],
    [-500, -215],
    [-499, -185],
    [-495, -155],
    [-484, -121],
    [-472, -96],
    [-459, -68]
  ];
  c.beginPath();
  for (const [X, Z] of path) c.lineTo(X, Z);
  for (const [width, color] of [
      [4.4, '#c7c1ad'],
      [3.1, '#a76454'],
      [.11, '#ebdfce']
    ]) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke()
  }
  belt(-830, -412, 17, 144, '#819459');
  belt(-831, -109, -2, 19, '#c0987c');
  belt(-825, -110, 5, 10, '#e1d5bc');
  belt(-825, -110, 17, 20, '#b0604c');
  belt(-825, -110, 18.43, 18.53, '#f7d8af');
  belt(-828, -413, 43, 46, '#d7c9ae');
  belt(-822, -413, 78, 83, '#d7c9ae');
  c.fillStyle = '#84934f';
  c.beginPath();
  c.moveTo(-496, -503);
  c.lineTo(-531, -705);
  c.lineTo(-549, -742);
  c.lineTo(-482, -742);
  c.lineTo(-482, -503);
  c.fill();
  belt(-404, -127, 19, 91, '#747474');
  for (let j = -801; j < -411; j += 64) belt(j, j + 4, 18, 114, '#d6cbb9');
  for (let j = -390; j < -150; j += 29) belt(j, j + .12, 22, 82, '#e7e4d7');
  c.fillStyle = '#737373';
  c.fillRect(-478, -404, 54, 151);
  paintNorthApproach(c);
  c.fillStyle = '#af765d';
  c.beginPath();
  c.arc(-573, -824, 14, 0, PI * 2);
  c.fill();
  c.fillStyle = '#c2baa4';
  c.fillRect(-469, -797, 58, 52)
}

function waterfrontLight(x, z, h = 7) {
  cylinder(x, z, 0, .068, h, 0x3f4544, 7);
  for (const side of [-1, 1]) {
    box(x + side * .33, h - .61 + side * .31, z, .75, .062, .088, 0x343b3c);
    box(x + side * .62, h - .74 + side * .31, z, .42, .16, .25, 0x5c6466)
  }
}

function seat(x, z, a) {
  localFrame(x, z, a, () => {
    for (const u of [-1, 1]) box(u, 0, 0, .105, .52, .56, 0x424745);
    for (let j = 0; j < 4; j++) box(0, .47, -.24 + j * .146, 2.55, .091, .121, 0x9f6242);
    for (let j = 0; j < 3; j++) box(0, .61 + j * .16, -.31, 2.55, .136, .092, 0x8b5236)
  })
}
for (let z = -812; z < -120; z += 19) {
  const x = quayX(z);
  if (abs(z + 397) < 6) continue;
  add(x - 5, z, detail => {
    waterfrontLight(x - 5, z);
    if (detail) seat(x - 9, z, -1.44)
  });
  if (z < -410 && (z + 812) % 38 === 0) add(x - 14, z, () => localFrame(x - 14, z, .132, () => {
    for (const s of [-1, 1])
      for (const t of [-1, 1]) box(2 * s, 0, 4 * t, .11, 3.76, .11, 0x4e5150);
    box(0, 3.72, 0, 4.48, .21, 8.58, 0x484742);
    box(0, 3.94, 0, 4.38, .06, 8.51, 0xc1bba6)
  }));
  if (z > -410) add(x - 24, z, () => palm(x - 24, z, 6.4 + rand() * 2))
}
for (let z = -812; z < -416; z += 14) {
  const x = quayX(z);
  for (const offset of [26, 67, 103]) {
    const X = x - offset + 3 * sin(z * offset),
      Z = z + 4 * cos(offset * z);
    if (hypot(X + 438, Z + 771) < 25 || hypot(X + 573, Z + 824) < 17 || hypot(X + 443, Z + 510) < 24)
      continue;
    add(X, Z, detail => {
      if (offset === 26 || z % 3 === 0) palm(X, Z, 6 + rand() * 3);
      else grove(X, Z, false, 0, detail);
      if (detail) shrub(X + 1, 0, Z + 1, 1.76, .74)
    })
  }
}

// Sloped armour stones below the pedestrian edge.
for (let z = -825; z < -130; z += 6) {
  const x = quayX(z) - 3.3;
  add(x, z, detail => {
    box(x, 0, z, .51, .28, 6.14, 0xcac1ab, .132);
    if (!detail) return;
    for (let i = 0; i < 6; i++) {
      const d = 1.6 + rand() * 2.9;
      blob(x + d, .41 - d * .58, z - 3 + i, .94, .72, .92, pick([0xa6a090, 0xa69b88, 0xb9ae9e,
        0x89857e
      ]), 4)
    }
  })
}

// UCA-SEA. Recessed ground floor and three bands of aluminium louvres.
add(-438, -771, detail => localFrame(-438, -771, .132, () => {
  box(0, 0, 0, 22.4, 14.4, 22.4, 0x243337);
  for (let i = 0; i < 4; i++) localFrame(0, 0, i * PI / 2, () => {
    mallGlass(0, .12, 11.29, 22.4, 3.28, 12, 1);
    for (let j = 0; j < 3; j++) {
      const y = 3.55 + j * 3.64;
      box(0, y, 11.64, 25, 3.55, 1.36, 0x303b40);
      box(0, y, 11.94, 25, .27, 1.21, 0x161a1b);
      if (detail)
        for (let k = -38; k <= 38; k++) {
          if (j === 1 && k > 16 && k < 29) continue;
          box(k * .32, y + .38, 12.41, .138, 3.17, .29, 0xbabebc, .36 * sin(k * .21))
        }
      else box(0, y + .38, 12.4, 24.8, 3.14, .12, 0x9ba2a2)
    }
  });
  box(0, 14.41, 0, 25.14, .33, 25.14, 0x2a3031)
}));
waterfrontLabel(-438, -771, .132, 0, 2.77, 11.48, 8.2, 1.12, 'UCA · SEA', '#ffffff');
// Curved stainless steel slide and red lattice play tower.
function tube(points, r, color) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  const g = new T.TubeGeometry(curve, points.length * 3, r, 8, false);
  const a = g.attributes.position;
  for (let i = 0; i < g.index.count; i += 3) {
    const v = j => [a.getX(j), a.getY(j), a.getZ(j)];
    tri(v(g.index.getX(i)), v(g.index.getX(i + 1)), v(g.index.getX(i + 2)), color)
  }
  g.dispose()
}
add(-573, -824, () => localFrame(-573, -824, .28, () => {
  const red = 0xb3372c;
  for (const s of [-1, 1]) {
    tube([
      [-4, 0, s * 2],
      [-2, 5, s * 1.35],
      [0, 6, s * 1.39],
      [3, 5, s * 1.27],
      [5, 0, s * 2]
    ], .14, red);
    for (let i = 0; i < 9; i++) {
      const x = -4 + i * .84;
      tube([
        [x, 5.08, s * 1.23],
        [x + .42, 6.45, s * 1.25],
        [x + .84, 5.08, s * 1.23]
      ], .052, red)
    }
    tube([
      [-6, 5.76, 0],
      [-3, 6.5, s * 1.25],
      [2, 6.5, s * 1.25],
      [4, 5.08, 0]
    ], .09, red)
  }
  box(0, 4.91, 0, 6.3, .22, 2.7, red);
  tube([
    [2.45, 5.61, 0],
    [4, 5.33, .4],
    [6, 3.54, 1.24],
    [8, 1.24, 2],
    [9.3, .76, 2.2]
  ], .61, 0xbfc6ca);
  for (let i = 0; i < 12; i++) box(-5 + i * .32, .24 + i * .39, 0, .47, .12, 1.52, 0x966147)
}));

// White aggregate median beds on the paired carriageways.
for (const s of segments) {
  if (s.name !== 'Avenida Virgen del Carmen' || s.z < -470 || s.z > 2 || s.Z > s.z || s.d < 10) continue;
  const dx = (s.X - s.x) / s.d,
    dz = (s.Z - s.z) / s.d;
  const count = Math.floor(s.d / 5.5);
  for (let i = 0; i < count; i++) {
    const t = (i + .5) * s.d / count;
    const x = s.x + dx * t + dz * 5.6,
      z = s.z + dz * t - dx * 5.6;
    if (nearest(x, z).dist < 4.87 || abs(z + 274) < 4.4 || abs(z + 380) < 4) continue;
    const n = Math.abs(Math.round(z / 6));
    add(x, z, detail => {
      const a = atan2(-dx, dz),
        len = s.d / count;
      box(x, 0, z, 1.87, .23, len + .02, 0xc0bcae, a);
      box(x, .227, z, 1.61, .045, len, 0xeee7d3, a);
      if (!detail) return;
      if (n % 5 === 0) waterfrontLight(x, z, 9.3);
      else if (n % 4 === 0) palm(x, z, 7.65);
      else if (n % 3 === 0)
        for (let k = 0; k < 4; k++) shrub(x, .22 + k * .71, z, .63 - k * .09, 1.37, true);
      for (const side of [-1, 1]) {
        const X = x + side * dx * 1.82,
          Z = z + side * dz * 1.82;
        shrub(X, .24, Z, .64, .59, true);
        if (n % 3 === 2)
          for (let j = 0; j < 6; j++)
            blob(X + .38 * cos(j * 2.4), .76 + sin(7 * j) * .109, Z + .32 * sin(j * 2.4), .14, .13, .14,
              side > 0 ? 0xc64b60 : 0x995aa2, 4)
      }
    });
    if (i % 2 === 0) {
      const setback = z < -246 && z > -424 ? 11.6 : 6.3;
      const X = s.x + dx * t - dz * setback,
        Z = s.z + dz * t + dx * setback;
      if (abs(Z + 274) < 5 || abs(Z + 380) < 5) continue;
      add(X, Z, detail => {
        if (detail && i % 4 === 0) palm(X, Z, 7.25);
        else if (detail) grove(X, Z, true);
        if (i % 4 === 0) seat(X - dz * 2, Z + dx * 2, 1.52)
      })
    }
  }
}
for (let j = 0; j < 12; j++) {
  const z = -396 + j * 11,
    x = -446 - j * 1.34;
  add(x, z, () => palm(x, z, 6.4 + rand() * 2))
}
for (let j = 0; j < 8; j++) {
  const z = -392 + j * 16;
  add(-459, z, () => waterfrontLight(-459, z, 10.5))
}


// Low hedges separate the avenue promenade from the Llano access lanes.
for (let z = -448; z < -151; z += 4) {
  const x = -484.25 - (z + 430) * .063;
  if (abs(z + 288) < 6 || abs(z + 411) < 9 || abs(z + 380) < 5 || abs(z + 265) < 7 || z > -193) continue;
  add(x, z, detail => {
    box(x, .02, z, 1.22, .21, 4.1, 0xccc6af, .063);
    for (let i = -1; i <= 1; i++) shrub(x - i * .09, .18, z + i * 1.35, .96, .93, detail)
  })
}
for (const [x, z] of [
    [-497, -377],
    [-504.3, -271],
    [-516, -384],
    [-503, -259],
    [-500, -420]
  ]) {
  add(x, z, () => {
    cylinder(x, z, 0, .076, 3.8, 0x465a35, 8);
    box(x, 2.4, z, .46, 1.38, .36, 0x24292c);
    for (let i = 0; i < 3; i++) {
      blob(x, 2.67 + .421 * i, z + .19, .144, .144, .058, [0x21d579, 0x5d4527, 0x5b2725][i], 8);
      box(x, 2.84 + .421 * i, z + .25, .38, .045, .24, 0x212728)
    }
  })
}
for (const [x, z] of [
    [-493, -399],
    [-498, -281]
  ]) {
  add(x, z, () => cylinder(x, z, 0, .059, 3.46, 0x595c5e, 7));
  waterfrontLabel(x, z, 0, 0, 3.16, .08, .92, 1.04, 'P', '#fff', 'bold', '#154588');
  waterfrontLabel(x, z, 0, 0, 2.25, .08, 2.82, .59, 'Llano Amarillo →', '#fff', 'bold', '#174681')
}


// Angled bays are confined to the east kerb of Virgen del Carmen.
const avenueBays = [];
for (const s of segments) {
  if (s.name !== 'Avenida Virgen del Carmen' || s.Z >= s.z || s.z < -430 || s.z > -244) continue;
  const dx = (s.X - s.x) / s.d,
    dz = (s.Z - s.z) / s.d;
  for (let t = 2; t < s.d - 1.6; t += 3.18) {
    const x = s.x + dx * t - dz * 7.26,
      z = s.z + dz * t + dx * 7.26;
    // Leave clear entrances at both crossings and the Llano access lane.
    if (z < -404 || z > -280 || abs(z + 288) < 5 || abs(z + 380) < 6) continue;
    const a = atan2(-dz, -dx) - .45;
    avenueBays.push([x, z, a]);
    const i = avenueBays.length;
    if (i % 6 !== 3) parked(x, z, a + (i % 4 === 0 ? PI : 0), parkingColors[(i * 5 + floor(i / 3)) %
      parkingColors.length])
  }
}

function markAvenueBays(c, x, z) {
  if(x<=-480 && x>=-720 && z===-360){
    c.fillStyle='#777776';
    c.fillRect(-504,-291.7,22,7.4)
  }
  for (const [X, Z] of avenueBays) {
    if (abs(X - x - 60) > 65 || abs(Z - z - 60) > 65) continue;
    c.save();
    c.translate(X, Z);
    c.rotate(.065);
    c.fillStyle = '#777776';
    c.fillRect(-2.97, -1.65, 5.92, 3.3);
    c.fillStyle = '#1f1f1f55';
    c.fillRect(-.9, -1.1, 2.1, 2.2);
    c.fillStyle = '#eeece3';
    c.fillRect(-2.84, -1.04, .16, 1.67);
    c.restore()
  }
}
for (const [x, z] of [
    [-515.4, -279],
    [-508.1, -383]
  ]) {
  add(x, z, () => {
    cylinder(x, z, 0, .053, 3.46, 0x454947, 8);
    box(x, 2.2, z, 2.54, 1.36, .1, 0x27323a)
  });
  for (const [i, name] of ['Hospital ↑', 'Cádiz ↑', '← Centro urbano'].entries())
    waterfrontLabel(x, z, 0, 0, 3.33 - i * .445, .083, 2.45, .392, name, '#172336', 'bold', '#f6f4ea')
}

// Northern approach. Follow the surveyed alignment of the two carriageways.
const northPath = [
  [-501, -488],
  [-505, -509],
  [-509, -547],
  [-520, -633],
  [-527, -659],
  [-532, -678],
  [-556, -737],
  [-570, -762],
  [-595, -800],
  [-604, -812],
  [-640, -837]
];

function paintNorthApproach(c) {
  c.fillStyle = '#ccac90';
  c.beginPath();
  c.moveTo(-636, -865);
  c.lineTo(-453, -839);
  c.lineTo(-454, -789);
  c.lineTo(-558, -774);
  c.lineTo(-613, -813);
  c.closePath();
  c.fill();
  c.beginPath();
  for (const [x, z] of northPath) c.lineTo(x + 10, z - 3);
  c.lineJoin = 'round';
  for (const [w, color] of [
      [15, '#cbab92'],
      [4.4, '#f1e4d7'],
      [4, '#bdb9ac'],
      [.12, '#fcf5e1']
    ]) {
    c.strokeStyle = color;
    c.lineWidth = w;
    if (w < 1) c.setLineDash([1.74, 2.1]);
    c.stroke();
    c.setLineDash([])
  }
  for (const [x, z, r] of [
      [-507.5, -477.4, 6.6],
      [-683.1, -861.8, 20.56]
    ]) {
    c.fillStyle = '#728643';
    c.beginPath();
    c.arc(x, z, r, 0, PI * 2);
    c.fill();
    c.strokeStyle = '#c9ac71';
    c.lineWidth = .36;
    c.stroke()
  }
}

add(-507.5, -477.4, () => localFrame(-507.5, -477.4, 0, () => {
  cylinder(0, 0, 0, 6.46, .17, 0xc0b897, 44);
  disc(0, .19, 0, 6.26, 6.26, 0x699043, 44);
  for (let i = 0; i < 13; i++) shrub(2.28 * sin(i * .483), .18, 2.28 * cos(i * .483), .84, .77);
  cylinder(0, 0, .15, .088, 12.4, 0xb5baba, 8);
  for (let i = 0; i < 18; i++) {
    const pt = (j, k) => [j * .29, 12.46 - k - .26 * sin(j * .22) + k * .06 * sin(j * .46), .51 * sin(
      j * .55) + .05 * k];
    for (let k = 0; k < 3; k++) quad(pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1), k === 1 ?
      0xf9f8e9 : 0x16844c)
  }
}));

add(-683.1, -861.8, detail => localFrame(-683.1, -861.8, 0, () => {
  cylinder(0, 0, 0, 20.34, .21, 0xc4a458, 72);
  disc(0, .22, 0, 20.09, 20.09, 0x668540, 72);
  cylinder(0, 0, .23, 5.86, .79, 0x407972, 48);
  disc(0, 1.04, 0, 5.56, 5.56, 0x68b7c1, 48);
  cylinder(0, 0, 1.05, .83, .68, 0x819d98, 12);
  for (let i = 0; i < 16; i++) {
    const a = PI * i / 8,
      r = i % 2 ? 4.92 : 3.98;
    const jet = t => [r * t * cos(a), 1.2 + sin(t * PI) * (i % 2 ? 2.16 : 3.02), r * t * sin(a)];
    tube([jet(.05), jet(.27), jet(.51), jet(.74), jet(1)], .044, 0xb3e1ee);
    blob(r * cos(a), 1.1, r * sin(a), .48, .21, .49, 0xc0e7e9, 5);
    if (i % 2 === 0) tube([
      [.3 * cos(a), 1.19, .3 * sin(a)],
      [.33 * cos(a), 3.7, .33 * sin(a)],
      [.59 * cos(a), 5.58 + .45 * sin(i), .59 * sin(a)]
    ], .108, 0xcce7ee)
  }
  for (let i = 0; i < 5; i++) {
    const a = i * PI * .4,
      r = 14;
    palm(r * cos(a), r * sin(a), 8.32 + 1.4 * cos(i));
    for (let j = 0; j < 7; j++) {
      const X = 10 * cos(a) + 2.5 * sin(j * 3),
        Z = 10 * sin(a) + 1.9 * cos(j * 4);
      shrub(X, .22, Z, 1.31, 1.03, detail);
      if (detail) tuft(X - .86, .22, Z, .94)
    }
  }
}));

// The approach from the N-350 looks towards the glazed side of the mall.
add(-703, -914, detail => localFrame(-703, -914, .08, () => {
  box(0, 0, 0, 26, 2.65, .43, 0x9d4538);
  box(0, 2.66, 0, 26, .14, .49, 0xd3c5a3);
  for (const x of [-11, -3, 4, 10]) grove(x, 3.8, true, 0, detail);
  for (const x of [-7, 7]) palm(x, 2, 10.8)
}));
add(-754, -999, () => localFrame(...mallFrame, () => {
  localFrame(-48.72, 0, -.5 * PI, () => {
    panel(0, 0, 0, 36, 19.5, 54, 9, 5);
    mallGlass(-5, 5, .12, 15.2, 12.8, 10, 6)
  })
}));
waterfrontLabel(-755.02, -950.1, -1.55 - PI / 2, 0, 19.1, .09, 14, 2.3, 'El Corte Inglés', '#006042',
  'bold italic');

// Curved signal arms, crossings and pavement lights in front of the park.
for (const [x, z, a] of [
    [-518, -615, -.133],
    [-614, -818, -.94]
  ]) {
  zebra(x, z, a, 8.52);
  add(x, z, () => localFrame(x, z, a, () => {
    tube([
      [4.91, .01, 2],
      [4.91, 3.21, 2],
      [4.36, 5.15, 2],
      [3, 6.15, 2],
      [.44, 6.28, 2]
    ], .115, 0x42543d);
    for (const [X, Y] of [
        [.5, 5.18],
        [4.91, 2.5]
      ]) {
      box(X, Y, 2, .48, 1.27, .36, 0x202c2e);
      for (let j = 0; j < 3; j++)
        blob(X, Y + .21 + j * .407, 2.21, .153, .163, .06, [0x39df84, 0x43332a, 0x622827][j], 7)
    }
    strip(-4.3, 4.35, 4.3, 4.35, .27, .055, 0xeee9d9)
  }))
}

for (let i = 1; i < northPath.length; i++) {
  const [x, z] = northPath[i - 1], [X, Z] = northPath[i];
  const d = hypot(X - x, Z - z),
    dx = (X - x) / d,
    dz = (Z - z) / d;
  for (let j = 6; j < d; j += 15) {
    const u = x + j * dx,
      v = z + j * dz;
    const P = u - 15 * dz,
      Q = v + 15 * dx;
    if (hypot(P + 573, Q + 824) > 14) add(P, Q, detail => {
      if (v < -705) palm(P, Q, 5.62 + rand() * 2.9);
      else grove(P, Q, true, 0, detail)
    });
    const px = u - dz * 6.9,
      pz = v + dx * 6.9;
    if (v < -510 && v > -735) {
      const X = u + dz * 6.7,
        Z = v - dx * 6.7;
      if (nearest(X, Z).dist > 5.33) add(X, Z, detail => {
        box(X, 0, Z, 2.21, .26, 11.67, 0xd3cfc5, atan2(-dx, dz));
        if (detail)
          for (let k = -2; k <= 2; k++) {
            shrub(X + dx * 2 * k, .27, Z + dz * 2 * k, .83, k ? .74 : 1.28, true);
            tuft(X + dx * 2 * k - .76, .26, Z + dz * 2 * k, .64)
          }
      })
    }
    if (abs(pz + 615) < 8 || abs(pz + 818) < 8) continue;
    add(px, pz, () => {
      cylinder(px, pz, 0, .062, 5.55, 0x414345, 7);
      box(px + .28, 5.51, pz, .74, .121, .27, 0x434849);
      cylinder(px + .58, pz, 5.45, .21, .055, 0xf5ebca, 8)
    })
  }
}

// Long-span blue gantries and container stacks on the non-drivable port skyline.
for (let i = 0; i < 5; i++) {
  const x = -111 + i * 13,
    z = -590 + i * 90;
  localFrame(x, z, 0, () => {
    const steel = 0x33769a;
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        box(10 * s, 0, 10 * t, 1.61, 35, 1.44, steel);
        box(10 * s, .48, 10 * t, 4.6, 2.17, 3.3, 0x29495b);
        tube([
          [10 * s, 3, 10 * t],
          [6 * s, 25, 10 * t],
          [0, 38, 10 * t]
        ], .48, steel)
      }
      box(0, 32, s * 10, 26, 3.8, 1.49, steel);
      box(0, 34, s * 9, 1.42, 20, 1.16, steel);
      tube([
        [-53, 35, s * 3],
        [0, 54, s * 9],
        [29, 35, s * 3]
      ], .19, 0x354858)
    }
    box(-11, 34, 0, 91, 1.64, 6, steel);
    box(17, 35.6, 0, 17, 5.87, 8.97, 0xe2e4dd);
    box(-18, 31, 0, 4.6, 3.1, 4, 0xeee9dc);
    for (let j = 0; j < 7; j++)
      for (let k = 0; k < 3; k++)
        box(26, 2.63 * k, j * 3 - 10, 12.1, 2.54, 2.86, pick([0x904637, 0x284f66, 0xbdb9b2, 0x29716a]))
  })
}
scene.add(mesh());

// Covered bus stop and seating where the cycle track meets the bay.
add(-632, -852, detail => localFrame(-632, -852, .64, () => {
  for (const x of [-3, 0, 3]) box(x, 0, -1, .12, 3, .12, 0x344442);
  box(0, 2.99, 0, 6.65, .18, 2.62, 0x293d39);
  box(0, 2.91, 1.28, 6.61, .12, .068, 0xcacbc5);
  box(-3, .2, 0, .14, 2.63, 2.23, 0x2a423e);
  if (detail) {
    seat(0, 0, 0);
    for (const x of [3.5, 6.5, 9.5]) box(x, 0, .32, 2.24, .48, .68, 0xbfbdb2)
  }
}));
waterfrontLabel(-632, -852, .64, 0, 2.71, 1.3, 4.2, .43, 'BUS   ·   AVE MARÍA', '#ffffff', 'bold',
  '#21554b');

for (let i = 0; i < 17; i++) {
  const x = -623 + i * 8.74,
    z = -862 + 5.4 * sin(i * .27);
  add(x, z, detail => {
    if (i % 3 === 0) waterfrontLight(x, z, 6.4);
    if (detail) seat(x + 2, z + 2, 0);
    if (i % 2 === 0) grove(x - 2, z + 5.2, true);
    else palm(x - 2, z + 5.2, 6.3)
  })
}
for (let i = 0; i < 9; i++) {
  const x = -570 + i * 6.52,
    z = -802 - 3.52 * i;
  if (hypot(x + 573, z + 824) > 14) add(x, z, () => palm(x, z, 6.8 + rand() * 2.2))
}

// Recessed blue shop fascia below the corner apartments.
add(-529, -489, () => localFrame(-529, -489, -1.68, () => {
  box(13, 3.54, 5.83, 24.3, 2.17, .77, 0x375d94);
  for (let i = 0; i < 12; i++) {
    box(2 + i * 1.98, 4.31, 6.28, 1.89, .95, .18, 0x859eac);
    box(2 + i * 1.98, 3.94, 6.29, .35, .18, .19, 0xf0f0ec)
  }
  for (const t of [2, 8, 14, 20]) box(t, 0, 6.02, .16, 3.54, .18, 0xdedbd0)
}));
waterfrontLabel(-529, -489, -1.68, 12, 3.05, 6.25, 9.4, .74, 'CAFETERÍA   ·   PANADERÍA', '#eeeeea', 'bold',
  '#225740');
