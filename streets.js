// Repeated quay furniture and parked vehicles, batched into nearby cells.
const parkedCars = [];

function parked(x, z, a, paint) {
  const model = floor(abs(sin(x * 13.97 + z * 2.7)) * 1234) % 3;
  const length = [3.92, 4.52, 4.32][model];
  solidBox(x, z, 1.82, length, a);
  parkedCars.push({
    x,
    z,
    a,
    paint,
    model,
    length
  })
}
const parkingColors = [0xf1efe4, 0xa3adb0, 0x466280, 0xe9e9e9, 0x8a3031, 0x464b52, 0xcacdd1, 0xedece3];
const parkingLots = [];

function parkingRow(x, z, a, total) {
  const u = cos(a),
    v = sin(a);
  parkingLots.push([x, z, a, total]);
  for (let i = 0; i < total; i++) {
    const X = x + (i + .5) * u * 2.65,
      Z = z + (i + .5) * v * 2.65;
    let hit = nearest(X, Z);
    if (rand() < .24 || !hit || hit.dist < hit.s.w * .5 + 3) continue;
    if (X < -680 && Z > -1009 && Z < -982) continue;
    parked(X, Z, a + (rand() > .5 ? PI : 0), pick(parkingColors))
  }
}
parkingRow(-698, -1041, -1.51, 30);
parkingRow(-697, -1031, 1.66, 18);
parkingRow(-478, -414, 1.64, 56);
parkingRow(-466, -414, 1.64, 56);
parkingRow(-460, -412, 1.64, 56);
parkingRow(-475, -238, 1.48, 30);
parkingRow(-463, -238, 1.48, 30);
parkingRow(-141, -63, -.63, 27);

// Draw wear in road coordinates. World-space segment origins keep patches
// and markings continuous when a street crosses a terrain tile boundary.
function roadWear(c, s, line) {
  if (s.w < 4 || s.d < 2) return;
  const w = s.w === 10 ? 7.5 : s.w,
    half = w * .5;
  for (const sign of [-1, 1]) {
    line(s, .33, '#16161755', sign * (half - .17));
    line(s, .07, '#bbb9ae80', sign * (half - .32));
    const lane = w >= 6.3 ? sign * half * .5 : 0;
    for (const offset of [-.79, .79]) {
      line(s, .68, '#1c1c1c13', lane + offset);
      line(s, .37, '#1d1d1d13', lane + offset)
    }
    if (!lane) break
  }
  if (s.d < 14) return;
  c.save();
  c.translate(s.x, s.z);
  c.rotate(atan2(s.Z - s.z, s.X - s.x));
  const phase = abs(sin(s.x * 13.4 + s.z * 3.1));
  c.fillStyle = '#41414161';
  for (let t = 7 + phase * 12; t < s.d - 4; t += 34.3) {
    const y = half - .45;
    c.fillStyle = '#393939';
    c.fillRect(t, y, .83, .4);
    c.fillStyle = '#898989';
    for (let i = 1; i < 6; i++) c.fillRect(t + i * .14, y, .054, .4)
  }
  for (let t = 9 + phase * 26; t < s.d - 7; t += 53.2) {
    const y = .42 * sin(t);
    c.fillStyle = '#333333';
    c.beginPath();
    c.arc(t, y, .37, 0, 2 * PI);
    c.fill();
    c.fillStyle = '#787878';
    c.beginPath();
    c.arc(t, y, .285, 0, 2 * PI);
    c.fill();
    c.fillStyle = '#454545';
    for (let j = -1; j < 2; j++) c.fillRect(t - .18, y + j * .135, .36, .069)
  }
  if (!low && s.d > 24) {
    for (let t = 10 + phase * 8; t < s.d - 6; t += 23.3) {
      const offset = sin(t * 3) * half * .59;
      c.fillStyle = '#24242430';
      c.fillRect(t, offset - .54, 1.3 + phase * 2, .97);
      c.fillStyle = '#86868647';
      c.fillRect(t + .12, offset - .43, 1.1 + phase * 2, .74)
    }
  }
  if (s.name === 'Avenida Juan Pérez Arriete' && s.d > 32) {
    c.fillStyle = '#e7e5df';
    for (let t = s.d > 180 ? 42 : 23; t < s.d - 6; t += 57) {
      const Z = s.z + (s.Z - s.z) * t / s.d;
      if (abs(Z + 1100) < 6) continue;
      for (const sign of [-1, 1]) {
        const y = sign * half * .5;
        c.fillRect(t - 2.36, y - .14, 3.2, .28);
        c.beginPath();
        c.moveTo(t + .3, y - .54);
        c.lineTo(t + 2.42, y);
        c.lineTo(t + .3, y + .54);
        c.fill()
      }
    }
  }
  c.restore()
}

function groundDetails(c, x, z, detail) {
  if (x >= -840 && x <= -600 && z >= -1200 && z <= -960) {
    c.fillStyle = '#696969';
    c.fillRect(-703, -1120, 19, 114);
    c.fillRect(-704, -985, 20, 78);
    c.fillStyle = '#b8aa96';
    c.fillRect(-686, -1120, 1.35, 213)
  }
  for (const [X, Z, a, count] of parkingLots) {
    if (abs(X - x - 60) > 225 || abs(Z - z - 60) > 225) continue;
    c.save();
    c.translate(X, Z);
    c.rotate(a);
    c.fillStyle = '#606060';
    c.fillRect(0, -2.62, count * 2.65, 5.24);
    c.fillStyle = '#ece6d5';
    for (let i = 0; i <= count; i++) c.fillRect(i * 2.65, -2.6, .105, 5.2);
    c.restore()
  }
  if (x <= -600 && x >= -840 && z >= -1440 && z <= -960) {

    c.fillStyle = '#969777';
    c.fillRect(-713, -1070, 11, 130)
  }
  for (const car of parkedCars) {
    if (abs(car.x - x - 60) > 64 || abs(car.z - z - 60) > 64) continue;
    c.save();
    c.translate(car.x, car.z);
    c.rotate(car.a);
    c.scale(1.37, car.length * .68);
    const shade = c.createRadialGradient(0, 0, .32, 0, 0, 1.12);
    shade.addColorStop(0, '#08090ae0');
    shade.addColorStop(.64, '#1114199c');
    shade.addColorStop(1, '#11141900');
    c.fillStyle = shade;
    c.fillRect(-1.15, -1.15, 2.3, 2.3);
    c.restore()
  }
}

function zebra(x, z, angle, width) {
  add(x, z, () => {
    for (let i = -width / 2 + .4; i < width / 2; i += .92) {
      const X = x + i * cos(angle),
        Z = z + i * sin(angle);
      const start = pos.length;
      strip(X - sin(angle) * 1.75, Z + cos(angle) * 1.75, X + sin(angle) * 1.75, Z - cos(angle) * 1.75,
        .46, .032, 0xf1ece1);
      for (let j = start; j < pos.length; j += 3) pos[j + 1] += elevation(pos[j], pos[j + 2]) -
        elevation(x, z)
    }
  })
}
zebra(-663, -1100, .065, 16);
zebra(-508, -380, .07, 8.5);
zebra(-521, -380, .07, 8.5);
zebra(-466, 102, -.28, 6.2);
for (let z = -1280; z < -960; z += 5) {
  const X = nearest(-645, z).x - 4.25;
  add(X, z, () => {
    box(X, 0, z, .97, .21, 5.08, 0xd4ac4b, .071);
    box(X, .21, z, .78, .024, 5.04, 0x82929a, .071);
    if (z % 25 === 0) {
      box(X, .19, z, .67, .46, 1.65, 0xac8460, .071);
      shrub(X, .49, z, .64, .96, true);
      tuft(X, .54, z - .49, .66);
      tuft(X, .54, z + .49, .71)
    }
  })
}
// Median lighting and the raised-crossing warning on the waterfront.
for (let z = -1075; z >= -1265; z -= 32) {
  const x = nearest(-645, z).x - 4.25;
  add(x, z, () => {
    cylinder(x, z, .2, .092, 9.3, 0x858c8c, 8);
    for (const side of [-1, 1]) {
      box(x + side * .82, 9.23, z, 1.7, .11, .105, 0x727d80);
      box(x + side * 1.52, 9.14, z, .79, .15, .37, 0x566268);
      box(x + side * 1.52, 9.11, z, .55, .04, .32, 0xd4d8cb)
    }
  })
}

function crossingSign(x, z) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  for (const [inset, color] of [
      [0, '#a32a25'],
      [22, '#f8f6ef']
    ]) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(128, 4 + inset * 2);
    c.lineTo(3 + inset * 1.7, 231 - inset);
    c.lineTo(253 - inset * 1.7, 231 - inset);
    c.fill();
    c.beginPath();
    c.arc(128, 376, 121 - inset, 0, 2 * PI);
    c.fill()
  }
  c.fillStyle = '#1b1d1c';
  c.beginPath();
  c.moveTo(67, 182);
  c.quadraticCurveTo(128, 91, 189, 182);
  c.fill();
  c.font = 'bold 119px Arial';
  c.textAlign = 'center';
  c.fillText('20', 128, 416);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(new T.PlaneGeometry(.91, 1.82), new T.MeshBasicMaterial({
    map: texture,
    alphaTest: .5,
    side: T.DoubleSide
  }));
  sign.position.set(x, elevation(x, z) + 3.36, z + .13);
  scene.add(sign)
}
crossingSign(nearest(-645, -1075).x - 4.25, -1075);
// Populate the open slopes as cells stream in. Avoid putting brush on streets.
function countryside(gx, gz, detail) {
  if (gx > -3850 && gz < 4800 && elevation(gx + 60, gz + 60) < 110) return;
  seed = key(gx, gz) * 73 + 17;
  for (let i = 0; i < 42; i++) {
    const X = gx + 120 * rand(),
      Z = gz + 120 * rand(),
      h = elevation(X, Z);
    if (h < 6 || (nearest(X, Z)?.dist ?? 100) < 10 || !insideTown(X, Z)) continue;
    const r = rand(),
      size = .6 + rand() * 1.25;
    if (r > .85 && h < 620) {
      grove(X, Z, false, h, detail)
    } else {
      shrub(X, h - .18, Z, size * 1.35, size, detail)
    }
    if (detail) {
      for (let j = 0; j < 7; j++) {
        const a = X + rand() * 8 - 4,
          b = Z + rand() * 8 - 4,
          y = elevation(a, b);
        tuft(a, y - .04, b, .26 + rand() * .36)
      }
    }
  }
}
