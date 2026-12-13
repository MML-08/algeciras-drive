// Geometry is authored in metres, with positive local Z facing the square or road.
function localFrame(x, z, a, draw) {
  const first = pos.length,
    start = fronts.length;
  draw();
  for (const [array, offset] of [
      [pos, first],
      [fronts, start]
    ]) {
    for (let i = offset; i < array.length; i += 3) {
      const X = array[i],
        Z = array[i + 2];
      array[i] = x + X * cos(a) - Z * sin(a);
      array[i + 2] = z + X * sin(a) + Z * cos(a)
    }
  }
}

function arcFace(x, y, z, r, color, ratio = 1) {
  const point = a => [x + r * cos(a), y + r * ratio * sin(a), z];
  for (let i = 0; i < 24; i++) tri([x, y, z], point(i * PI / 12), point((i + 1) * PI / 12), color)
}

function entrance(x, y, z, w, h, trim, door) {
  for (let i of [0, 1]) {
    let r = w * .5 - i * .22;
    box(x, y, z + .08 * i, 2 * r, h, .1, i ? door : trim);
    arcFace(x, y + h, z + .06 + i * .08, r, i ? door : trim)
  }
}

function spire(x, z, y, r, h, stone) {
  for (let i = 0; i < 8; i++) {
    const a = PI * i / 4,
      b = a + PI / 4;
    tri([x + r * cos(a), y, z + r * sin(a)], [x + r * cos(b), y, z + r * sin(b)], [x, y + h, z], stone,
      .84 + .16 * cos(a))
  }
}

function cross(x, z, y) {
  box(x, y, z, .12, 2.1, .12, 0x443b33);
  box(x, y + 1.24, z, 1.3, .12, .12, 0x443b33)
}

function tilePanel(x, y, z, w, h) {
  front([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], 56, max(1, Math
    .round(w / 1.5)), 1, 1)
}
const ivory = 0xfffaed,
  sandstone = 0xb99872,
  stoneEdge = 0xe6d4ad,
  wood = 0x49332d;
add(-682, -105, () => localFrame(-682, -105, -1.77, () => {
  // The white nave of La Palma, with the stone tower to the viewer's left.
  box(0, 0, -18, 28, 12, 35, ivory);
  box(0, 11, -18, 13, 4, 35, ivory);
  for (let s of [-1, 1]) {
    const a = [0, 17.4, 0],
      b = [s * 7, 15, 0],
      c = [s * 7, 15, -36],
      d = [0, 17.4, -36];
    quad(a, b, c, d, 0xad6d46, s === 1 ? .93 : .75);
    tri(a, b, [0, 15, 0], ivory);
    box(s * 10, 12, -18, 8, .35, 36, 0xb77550);
    box(s * 3.1, 0, -.08, .67, 11, .83, sandstone);
    box(s * 3.1, 10.5, .04, .97, .45, .96, stoneEdge)
  }
  box(0, 0, -.27, 13.7, 15, .53, ivory);
  entrance(0, 0, .24, 4.6, 5.25, sandstone, wood);
  box(0, 7.8, .18, 6.2, .45, .86, sandstone);
  entrance(0, 8.35, .17, 1.75, 1.55, stoneEdge, 0x56514a);
  arcFace(0, 13, .08, 1.5, sandstone);
  arcFace(0, 13, .1, 1.13, 0x46525b);
  for (let i = 0; i < 8; i++) box(0, 12.95, .14, 2.23, .09, .08, stoneEdge, i * PI / 8);
  cross(0, 0, 17.3);
  const x = -10.1;
  box(x, 0, -3.6, 7.8, 20.8, 7.8, sandstone);
  box(x, .6, .34, 5.4, 18.3, .1, ivory);
  for (let y of [1, 13.4, 19.5, 20.3, 27.7, 28.5]) {
    box(x, y, -3.6, 8.6, .45, 8.6, stoneEdge);
    box(x, y + .44, -3.6, 8.25, .25, 8.25, 0x957857)
  }
  arcFace(x, 16.75, .46, 1.61, 0x665342);
  arcFace(x, 16.75, .49, 1.35, 0xf5ebd7);
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6;
    box(x + 1.13 * cos(a), 16.7 + 1.13 * sin(a), .53, .1, .16, .08, wood)
  }
  box(x, 16.75, .57, .084, .9, .08, wood);
  box(x + .28, 16.7, .58, .65, .1, .08, wood);
  box(x, 20.9, -3.6, 7.35, 7, 7.35, sandstone);
  for (let i = 0; i < 4; i++) localFrame(x, -3.6, i * PI / 2, () => {
    entrance(0, 21.5, 3.8, 3.4, 3.6, stoneEdge, 0x3c3931);
    blob(0, 24, 3.98, .65, .83, .2, 0x907345);
    for (let s of [-1, 1]) {
      cylinder(s * 2.7, 3.65, 21, .36, 6.6, stoneEdge, 8);
      box(s * 2.7, 27.2, 3.65, .91, .43, .84, sandstone)
    }
  });
  cylinder(x, -3.6, 29, 3.4, 1.3, sandstone, 8);
  spire(x, -3.6, 30, 3.7, 3.9, 0x846548);
  cross(x, -3.6, 33.8)
}));
add(-606, -108, () => localFrame(-606, -108, 1.28, () => {
  // Baroque stone portal and white bell gable of the Europa chapel.
  box(0, 0, -10, 8.3, 11.8, 20, ivory);
  box(0, 0, .07, 8.12, 11.3, .4, 0x907c67);
  for (let y of [.5, 6.2, 10.9, 11.45]) box(0, y, .27, 8.5, .34, .97, 0xc0ad8e);
  for (let side of [-1, 1]) {
    cylinder(side * 2.64, .55, 0, .42, 6.3, 0xb5a083, 10);
    box(side * 2.64, 5.85, .56, 1.3, .54, 1.25, stoneEdge);
    box(side * 3.31, 6.42, .4, .7, 4.5, .6, 0xc4b49d)
  }
  entrance(0, 0, .65, 4.1, 3.59, 0xb7a58d, 0x352d2e);
  entrance(0, 6.15, .85, 1.8, 1.18, stoneEdge, 0x544d42);
  blob(0, 7, .99, .33, .79, .19, ivory);
  arcFace(0, 9.7, .4, .72, stoneEdge);
  box(0, 11.8, -.25, 4, 3, .8, ivory);
  entrance(0, 12, .25, 1.62, 1.25, 0xe5bb7b, 0x343232);
  box(0, 14.62, -.22, 4.28, .32, 1, 0xe2ad64);
  arcFace(0, 14.85, .18, 1.28, ivory);
  cross(0, -.2, 16)
}));

// Fuente de Plaza Alta and ceramic benches. The paving is drawn on the DEM.
add(-654, -129, () => {
  const x = -654,
    z = -129;
  cylinder(x, z, 0, 7.3, .66, 0xe4c38d, 48);
  cylinder(x, z, .65, 7.45, .19, 0x304e77, 48);
  disc(x, .86, z, 7.02, 7.02, 0x65999c, 48);
  for (let i = 0; i < 32; i++) {
    const a = i * PI / 16;
    localFrame(x, z, a, () => {
      tilePanel(0, .1, 7.31, 1.43, .5);
      box(.72, 0, 8.1, .05, 1.04, .05, 0x303935);
      box(0, .86, 8.12, 1.61, .055, .05, 0x303935)
    })
  }
  for (let i = 0; i < 3; i++) {
    const r = 1.94 - i * .53,
      y = .85 + i * 1.63;
    box(x, y, z, r * 2, 1.62, r * 2, 0x214679);
    box(x, y + 1.48, z, r * 2 + .44, .25, r * 2 + .44, 0xb89055);
    for (let j = 0; j < 4; j++) localFrame(x, z, j * PI / 2, () => tilePanel(0, y + .14, r + .016, r *
      1.72, 1.17))
  }
  cylinder(x, z, 5.78, .16, 2.4, 0x253332);
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2;
    box(x + .64 * cos(a), 6.42, z + .64 * sin(a), 1.42, .095, .095, 0x333632, a);
    blob(x + 1.24 * cos(a), 6.8, z + 1.24 * sin(a), .31, .5, .31, 0xf9dfaa)
  }
  blob(x, 8.3, z, .43, .68, .43, 0xf9e5c4)
});
for (let i = 0; i < 12; i++) {
  const a = i * PI / 6 + .16,
    x = -654 + 23 * cos(a),
    z = -129 + 22 * sin(a);
  add(x, z, () => localFrame(x, z, a - PI / 2, () => {
    box(0, 0, 0, 4, .56, 1, ivory);
    box(0, .5, -.4, 4, .63, .24, 0x224374);
    tilePanel(0, .56, -.27, 3.86, .51);
    if (i % 3 === 0) palm(0, 2.1, 11);
    else if (i !== 0 && i !== 11) grove(0, 2.1, true)
  }))
}
// Mercado Ingeniero Torroja. 18.2 m octagon, eight spherical shell sectors.
add(-499.5, 111.5, () => {
  const x = -499.5,
    z = 111.5,
    r = 9.1 / Math.tan(PI / 8),
    R = 44.1;
  const roof = (u, v) => 10.95 + Math.sqrt(R * R - u * u - v * v) - R;
  for (let i = 0; i < 8; i++) localFrame(x, z, i * PI / 4 + .13, () => {
    box(-9.1, 0, r, .96, 5.05, 1.1, ivory);
    box(0, 0, r - 1, 18.2, 4.38, .8, 0xebebe1);
    box(0, 0, r - .56, 18.2, 2.4, .15, 0x9b4435);
    box(0, 0, r - .45, 18.2, .5, .12, 0x5b3931);
    if (i % 2 === 0) {
      box(0, 0, r - .42, 5.6, 3.35, .4, 0x233438);
      for (let j of [-2, 0, 2]) box(j, 0, r - .15, .12, 3.38, .2, 0xd4d7cd)
    }
    for (let j = -4; j <= 4; j++) box(j * 1.98, 3.64, r - .52, 1.66, .52, .2, 0x617478);

    function surface(t, a) {
      const u = t * 9.1 * a,
        v = t * r;
      return [u, roof(u, v), v]
    }
    for (let j = 0; j < 12; j++) {
      const a = j / 6 - 1,
        b = (j + 1) / 6 - 1;
      for (let k = 1; k < 7; k++) {
        let t = k / 7,
          T = (k + 1) / 7;
        quad(surface(t, a), surface(t, b), surface(T, b), surface(T, a), 0xf3f2eb, 1.03 - .095 *
          cos(i * .785))
      }
      const lip = t => [t * 9.1, 4.12 + 2.55 * (1 - t * t), r + 1.55];
      const A = lip(a),
        B = lip(b);
      quad(surface(1, a), surface(1, b), B, A, ivory);
      quad(A, B, [B[0], B[1] - .31, B[2]], [A[0], A[1] - .31, A[2]], 0xd9d8d1);
      quad([a * 9.1, 4.35, r - .52], [b * 9.1, 4.35, r - .52], B, A, 0x495052)
    }
  });
  cylinder(x, z, 10.65, 3.55, .63, 0x9dafb5, 8);
  disc(x, 11.32, z, 3.53, 3.53, 0xe3f6f7, 8)
});
// Custom architectural panels use the same material as the city's facades.
function panel(x, y, z, w, h, id, cols = 1, rows = 1) {
  front([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], id, cols, rows,
    1)
}
add(-754, -999, () => localFrame(-754, -999, -1.55, () => {
  // The mall's glazed bays flank a taller ceramic-clad entrance block.
  box(0, 0, -5, 96, 21, 49, 0xe8e8e4);
  box(0, 19, -6, 89, 3, 44, 0x697074);
  for (let side of [-1, 1]) {
    const x = side * 26;
    box(x, 0, 20, 23, 19, 10, 0x52788a);
    panel(x, .5, 25.1, 23, 18.3, 61, 5, 4);
    box(side * 42, 0, 4, 13, 19, 27, ivory);
    panel(side * 42, 0, 19.65, 12, 19, 54, 4, 6);
    panel(side * 42, 14, 19.75, 12, 2.4, 61, 4);
    for (let i = 0; i < 5; i++) {
      box(side * 14, 3 + i * 3.65, 24, 3.8, .21, 7.3, 0xe2e1d6);
      box(side * 35, 3 + i * 3.65, 22, 4, .21, 6, 0xe2e1d6)
    }
  }
  box(0, 0, 26, 26, 26, 11, ivory);
  panel(0, 0, 31.54, 26, 26, 54, 8, 7);
  panel(-1.5, 21, 31.62, 20, 4.2, 57);
  panel(7.7, 5, 31.6, 1.94, 15.9, 61, 1, 4);
  box(-2.3,9.3,31.62,7.88,10.96,.21,0x596573);
  panel(-2.3,9.47,31.75,7.57,10.64,55);
  for (const side of [-1,1]) {
    const x=side*26;
    box(x,0,28.6,26,6.65,7,0xb7b6af);
    box(x,6.6,28.6,26,.36,7.4,ivory);
    panel(x,.1,32.16,25.9,6.4,54,8,2);
    for(let i=-2;i<=2;i++){
      const X=x+i*4.44;
      box(X,1.08,32.2,3.54,4.03,.22,0x6a6e71);
      panel(X,1.21,32.34,3.26,3.77,i%2?55:61);
      box(X,7,32.04,.086,1.04,.082,0x5e6267)
    }
    for(const y of [7.28,7.96])box(x,y,32.04,26,.073,.092,0x565e65)
  }
  panel(0, 0, 31.65, 21, 4.7, 61, 6);
  box(0, 4.82, 34, 32, .52, 6, 0xeae5d8);
  for (let x = -15; x <= 15; x += 5) cylinder(x, 36, 0, .24, 4.84, 0xebe4d6, 8);
  for (let i = -2; i <= 2; i++) {
    box(i * 6, 0, 41, 5, .79, 2, 0xa78765);
    for(let j=-2;j<=2;j++) shrub(i*6+j,.72,41,1.07,1.12,true)
  }
}));
// Glazed access pavilion opposite the shopping centre.
add(-696,-996,()=>localFrame(-696,-996,-1.51,()=>{
  box(0,0,0,20,3.76,12.4,0x727d84);
  for(const s of [-1,1]){
    panel(0,.15,s*6.23,19.94,3.35,61,5);
    for(let i=-9;i<=9;i+=3)box(i,0,s*6.26,.17,3.68,.22,0x525b60);
    quad([10*s,.17,-6],[10*s,.17,6],[10*s,3.5,6],[10*s,3.5,-6],0x477080)
  }
  box(0,3.64,0,21,.36,13.2,0xd7d8d1)
}));
// The passenger entrance faces southwest across the express parking lane.
add(-23, 1, () => localFrame(-23, 1, .93, () => {
  box(0, 0, -4, 33, 12.4, 7.8, 0xd4d8d5);
  panel(0, 0, -.06, 32, 12.45, 54, 9, 4);
  panel(0, 0, .03, 25, 8.35, 61, 8, 2);
  box(0, 7.8, 2.2, 38, .68, 8, 0xe8e6d9);
  box(0, 10.6, 1.3, 30, .44, 5.2, ivory);
  panel(-5.3, 10.97, 3.91, 16, 2.2, 58);
  panel(8.7, 10.97, 3.91, 11, 1.7, 59);
  for (let i = -3; i <= 3; i++) {
    cylinder(i * 4.4, 3.1, 0, .29, 10.8, 0xcacbb9, 10);
    box(i * 4.4, 0, 6.45, .15, .95, .15, 0x446a81)
  }
}));
// Kursaal, at the end of Paseo de la Conferencia.
add(-396, 383, () => {
  const x = -396,
    z = 383;
  cylinder(x, z, 0, 3.35, 28.5, 0xf4f1df, 32);
  for (let i = 0; i < 16; i++) localFrame(x, z, i * PI / 8, () => {
    if (i % 2 === 0)
      for (let y = 3; y < 28; y += 3.8) box(0, y, 3.36, .52, .86, .08, 0x344653);
    box(0, 28.45, 3.18, 1.24, 4.2, .12, 0x425560);
    box(.6, 28.45, 3.3, .14, 4.2, .22, ivory)
  });
  cylinder(x, z, 32.62, 3.5, .4, ivory, 24);
  cylinder(x, z, 33, .12, 4, 0x576472, 8);
  blob(x, 33.8, z, .56, .63, .56, 0x566774);
  localFrame(-399, 408, 1.6, () => {
    box(0, 0, -7.3, 45, 11.3, 14, ivory);
    box(0, 10.8, -7, 46, .65, 15.2, 0xe2ded0);
    for (let i = -6; i <= 6; i++) {
      box(i * 3.25, 6.3, -.25, 1.41, 2.83, .21, 0x314453);
      box(i * 3.25, 6.18, -.12, 1.74, .22, .47, 0xc4bda9);
      if (abs(i) > 2) box(i * 3.25, 1.6, -.22, 1.28, 1.85, .31, 0x46525c)
    }
    panel(0, .12, 0, 12, 4.2, 61, 4);
    panel(0, 4.6, .01, 8, 1.32, 60);
    for (let i of [-7, -4, 4, 7]) box(i, 0, .4, .6, 6, .83, ivory)
  })
});
// Teatro Florida on the pointed corner of Agustín Bálsamo.
add(-801, 299, () => localFrame(-801, 299, PI + .097, () => {
  const brick = 0xa5523c,
    plaster = 0xf5dfcc;
  box(0, 0, -25, 18.3, 14, 43, plaster);
  box(0, 12.9, -18, 14.4, 2.7, 30, 0x737571);
  for (let side of [-1, 1]) {
    localFrame(4.6 * side, -1.7, .34 * side, () => {
      box(0, 0, -1.23, 9.5, 13.3, 2.4, plaster);
      for (let x of [-4.25, 4.25]) box(x, 0, .03, .77, 13.6, .6, brick);
      box(2.51 * side, 0, 0, 2.58, 12.8, .33, brick);
      box(2.51 * side, 4.2, .19, 1.43, 7.44, .15, 0x344653);
      for (let y = 5; y < 12; y += 1.2) box(2.51 * side, y, .29, 1.5, .075, .09, 0x866756);
      box(-1.5 * side, 0, .1, 3.55, 3.52, .23, 0x695a4d);
      box(-1.5 * side, 0, .24, .085, 3.52, .11, 0xdfd5c9);
      box(-.7 * side, 3.5, 1.05, 8.2, .34, 2.7, 0xb67c63);
      panel(-.7 * side, 3.85, 2.39, 7.1, 1.04, side === 1 ? 63 : 62)
    });
    for (let i = 0; i < 8; i++) {
      const z = -6 - i * 5.2;
      box(9.18 * side, 0, z, .55, 14.12, .84, brick);
      box(9.18 * side, 2.4, z - 2.46, .11, 8.8, 1.95, 0x445661);
      box(9.22 * side, 1.95, z - 2.46, .18, .43, 2.15, brick)
    }
  }
  for (let i of [-1, 0, 1]) {
    box(i * 1.65, 5, .3, .06, 5.1, .07, 0x454645);
    for (let j = 0; j < 3; j++) box(i * 1.65 - .55, 8 + j * .42, .31, 1.1, .42, .055,
      [
        [0x42805a, ivory, 0x42805a],
        [0xa33b2f, 0xecc242, 0xa33b2f],
        [0x3b528a, 0x3b528a, 0x3b528a]
      ][i + 1][j])
  }
}));
// The sandstone and brick town hall facade faces Alfonso XI.
add(-684.5, -222, () => localFrame(-684.5, -222, -1.97, () => {
  box(0, 0, -17, 16.3, 10.3, 34, 0xbc8b6e);
  for (let y = 0; y < 10; y += 1.04) box(0, y, .04, 16.3, .49, .14, 0xd7b390);
  box(0, 0, .18, 6.1, 11.44, .62, sandstone);
  for (let i of [-1, 1]) {
    for (let y of [1.3, 6.4]) {
      box(i * 5.49, y, .23, 2.94, 2.76, .18, 0x3a4147);
      box(i * 5.49, y + 2.75, .28, 3.6, .32, .5, stoneEdge);
      for (let t = -1; t <= 1; t++) box(i * 5.49 + t * .77, y, .37, .09, 2.76, .11, wood)
    }
    box(i * 7.71, 0, .16, .74, 10.4, .51, sandstone)
  }
  entrance(0, 0, .53, 3.51, 3.19, stoneEdge, wood);
  entrance(0, 6, .58, 3.97, 1.41, stoneEdge, 0x435262);
  box(0, 5.53, .61, 6.8, .35, 1.19, stoneEdge);
  for (let i = -9; i <= 9; i++) box(i * .31, 5.83, 1.15, .06, .88, .06, 0x252f35);
  box(0, 6.68, 1.14, 5.69, .09, .12, 0x252f35);
  arcFace(0, 9.73, .77, .71, 0x524033);
  arcFace(0, 9.73, .78, .62, ivory);
  box(0, 9.68, .81, .05, .54, .04, wood);
  box(.19, 9.68, .81, .4, .05, .04, wood);
  box(0, 11.24, .15, 6.57, .39, 1, stoneEdge)
}));
