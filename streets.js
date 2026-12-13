// Repeated quay furniture and parked vehicles, batched into nearby cells.
function parked(x, z, a, paint) {
  solidBox(x, z, 1.79, 4.14, a);
  add(x, z, detail => localFrame(x, z, a, () => {
    const glass = 0x304350;
    box(0, .17, 0, 1.79, .65, 4.14, paint);
    box(0, .78, .06, 1.63, .65, 2.4, glass);
    box(0, 1.41, .03, 1.66, .08, 2.44, paint);
    for (let side of [-1, 1]) {
      const Z = side * 1.17;
      quad([-.82, .79, Z + side * .54], [.82, .79, Z + side * .54], [.82, 1.42, Z], [-.82, 1.42, Z],
        glass);
      for (let end of [-1, 1]) {
        box(side * .83, .06, end * 1.29, .21, .53, .61, 0x22262b);
        box(side * .61, .48, end * 2.08, .46, .17, .04, end > 0 ? 0xc44034 : 0xf9f3dd)
      }
      if (detail) box(side * .824, .81, 0, .03, .62, .12, paint)
    }
    if (detail) box(0, .3, 2.09, .49, .13, .04, 0xfffcf4);
    disc(.12, .06, -.12, 1.32, 2.43, 0x494848)
  }))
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

function groundDetails(c, x, z, detail) {
  for (const [X, Z, a, count] of parkingLots) {
    if (abs(X - x - 60) > 225 || abs(Z - z - 60) > 225) continue;
    c.save();
    c.translate(X, Z);
    c.rotate(a);
    c.fillStyle = '#888881';
    c.fillRect(0, -2.62, count * 2.65, 5.24);
    c.fillStyle = '#ece6d5';
    for (let i = 0; i <= count; i++) c.fillRect(i * 2.65, -2.6, .105, 5.2);
    c.restore()
  }
  if (x <= -600 && x >= -840 && z >= -1440 && z <= -960) {
    c.fillStyle = '#706b60';
    c.fillRect(-696, -1043, 11, 56);
    c.fillStyle = '#969777';
    c.fillRect(-713, -1070, 11, 130)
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
    box(X, 0, z, .82, .22, 5.1, 0xd3b365, .071);
    if (z % 25 === 0) {
      box(X, .19, z, .67, .46, 1.65, 0xac8460, .071);
      for (let j = 0; j < 13; j++) {
        const a = j * 2.4;
        tri([X - .13, .55, z], [X + .13, .55, z], [X + .62 * cos(a), 1.3 + rand() * .46, z + .83 * sin(
          a)], pick([0x3e734d, 0x819351, 0x506333]))
      }
    }
  })
}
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
      box(X, h - .84, Z, .47, 4.35, .49, 0x64513c);
      blob(X, h + 3.68, Z, 2.95, 2.48, 2.86, 0x4a6537, 5);
      blob(X + 1.4, h + 3.28, Z - .72, 2.3, 1.65, 2.06, 0x637b41, 5)
    } else {
      blob(X, h - .12, Z, size * 1.35, size * .77, size, pick([0x657337, 0x808340, 0x6a793c, 0x84775f,
        0x616d38
      ]), 5)
    }
    if (detail) {
      for (let j = 0; j < 7; j++) {
        const a = X + rand() * 8 - 4,
          b = Z + rand() * 8 - 4,
          y = elevation(a, b);
        tri([a - .17, y - .04, b], [a + .15, y - .06, b], [a + .09, y + rand() * .45, b + .11], 0xb8ac63)
      }
    }
  }
}
