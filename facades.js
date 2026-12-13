// One locally drawn texture sheet for the entire municipality. Each 256 px
// panel spans one storey and one bay. No per-window meshes or network requests.
function makeFronts() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext('2d');
  const paint = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h)
  };
  const line = (x, y, X, Y, color, width = 1) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke()
  };
  const names = ['CAFETERÍA', 'PANADERÍA', 'FARMACIA', 'BAZAR', 'HELADERÍA', 'ULTRAMARINOS', 'TABERNA',
    'LIBRERÍA'
  ];
  const accents = ['#852f25', '#b36928', '#166b54', '#35526f', '#2c8989', '#526636', '#803726', '#2f4565'];
  const stucco = ['#f6efe0', '#e5bd96', '#efdfc3', '#e5b29b', '#f4f0e9', '#c78161', '#e7d2ac', '#ddd8cf'];

  function glass(x, y, w, h) {
    const grad = c.createLinearGradient(x, y, x + w * .25, y + h);
    grad.addColorStop(0, '#1f3038');
    grad.addColorStop(.38, '#74919c');
    grad.addColorStop(.44, '#506770');
    grad.addColorStop(1, '#21363c');
    paint(x, y, w, h, grad);
    for (let i = 0; i < 5; i++) paint(x + rand() * w * .65, y + rand() * .45 * h, w * .29, h * .52,
      '#d7e8eb10')
  }
  for (let id = 0; id < 64; id++) {
    let i = id % 8,
      row = floor(id / 8),
      wall = stucco[i];
    c.save();
    c.translate(i * 256, row * 256);
    c.beginPath();
    c.rect(0, 0, 256, 256);
    c.clip();
    paint(0, 0, 256, 256, wall);
    if (row === 4) {
      paint(0, 0, 256, 256, '#deddd6');
      for (let x = 0; x < 256; x += 16) paint(x, 0, 3, 256, '#bfc4c1');
      paint(0, 0, 256, 15, '#556673');
      paint(0, 205, 256, 51, '#84857e');
      if (i % 2) {
        glass(7, 42, 242, 48);
        for (let x = 6; x < 256; x += 48) paint(x, 42, 4, 48, '#d5d9d4')
      } else {
        paint(20, 54, 216, 202, '#586872');
        for (let y = 59; y < 256; y += 10) paint(22, y, 212, 3, '#79858b')
      }
    } else if (row === 3) {
      // A recessed shop window with a sign, frame, shelves and a fabric awning.
      paint(0, 0, 256, 256, '#c7bca9');
      paint(8, 10, 240, 246, '#292d2a');
      glass(16, 65, 224, 182);
      for (let y = 140; y < 230; y += 29) {
        for (let x = 24; x < 157; x += 12) paint(x, y - rand() * 12, 9, 15, pick(['#e4bc7c', '#6a907c',
          '#ae6951', '#c4a99e'
        ]));
        paint(20, y + 12, 141, 3, '#262c2b')
      }
      paint(160, 63, 7, 188, '#efdcca');
      paint(172, 144, 3, 39, '#d6cbb2');
      paint(12, 13, 232, 44, accents[i]);
      c.font = 'bold 23px Arial';
      c.fillStyle = '#fff9df';
      c.textAlign = 'center';
      c.fillText(names[i], 128, 43, 212);
      paint(10, 55, 236, 36, '#10151d60');
      if (i % 2 === 0)
        for (let x = 10; x < 245; x += 15) paint(x, 58, 15, 16, x % 30 === 10 ? accents[i] : '#eee1ce');
      paint(12, 231, 148, 25, '#494c4a')
    } else if (row === 2) {
      paint(0, 191, 256, 65, '#ad9c84');
      paint(0, 188, 256, 4, '#eee8df');
      for (let y = 197; y < 256; y += 20) line(0, y, 256, y, '#8e8477');
      if (i % 3 === 0) {
        paint(33, 50, 190, 206, '#726659');
        paint(40, 56, 176, 200, '#e3dbcb');
        for (let y = 60; y < 256; y += 9) paint(40, y, 176, 2, '#acaa9d')
      } else {
        paint(60, 40, 136, 216, '#fef5df');
        paint(68, 47, 120, 209, '#49362a');
        for (let x of [76, 132])
          for (let y of [59, 147]) {
            paint(x, y, 48, 80, '#76513a');
            paint(x + 4, y + 4, 40, 72, '#573b2b')
          }
        paint(121, 147, 4, 18, '#d9b469');
        paint(204, 107, 13, 23, '#434744');
        paint(196, 67, 30, 20, '#34548a');
        c.font = 'bold 16px Arial';
        c.textAlign = 'center';
        c.fillStyle = 'white';
        c.fillText(3 + i * 2, 211, 83)
      }
    } else if (row === 6) {
      paint(0, 0, 256, 256, '#e5e4dc');
      for (let y = 0; y < 256; y += 42) line(0, y, 256, y, '#aaa99f', 2);
      for (let x = 0; x < 256; x += 85) line(x, 0, x, 256, '#afafa9', 2);
      if (i < 6) {
        glass(0, 22, 256, 184);
        for (let x = 0; x < 256; x += 64) paint(x, 22, 5, 184, '#b7c1bd');
        paint(0, 135, 256, 4, '#bcc6be')
      }
    } else if (id === 61) {
      const pane = c.createLinearGradient(0, 0, 0, 256);
      pane.addColorStop(0, '#527989');
      pane.addColorStop(1, '#214255');
      paint(0, 0, 256, 256, pane);
      for (let x = 0; x < 256; x += 64) paint(x, 0, 3, 256, '#99aeb0');
      for (let y = 0; y < 256; y += 128) paint(0, y, 256, 3, '#91a7ab')
    } else if (id >= 57) {
      paint(0, 0, 256, 256, '#e1e2dd');
      const names = ['BAHÍA DE ALGECIRAS', 'Estación Marítima', 'Terminal de Pasajeros', 'KURSAAL', '',
        'TEATRO', 'FLORIDA'
      ];
      c.scale(1, 5);
      c.fillStyle = '#254b70';
      c.font = 'bold 31px Arial';
      c.textAlign = 'center';
      c.fillText(names[id - 57], 128, 37, 240)
    } else if (row === 7) {
      paint(0, 0, 256, 256, '#d9d5bd');
      paint(0, 10, 256, 6, '#a3987d');
      for (let x = 0; x < 256; x += 64)
        for (let y = 0; y < 256; y += 64) {
          c.save();
          c.translate(x + 32, y + 32);
          c.rotate(PI / 4);
          paint(-21, -21, 42, 42, '#294f81');
          paint(-15, -15, 30, 30, '#d29d40');
          paint(-9, -9, 18, 18, '#f2e9cc');
          paint(-4, -4, 8, 8, '#2e694d');
          c.restore()
        }
    } else {
      const balcony = row === 1,
        old = row === 5;
      if (old) {
        paint(0, 0, 256, 256, '#fffaeb');
        paint(0, 0, 256, 12, '#ba9b69');
        paint(0, 13, 256, 7, '#e2cb9e')
      }
      if (balcony) {
        paint(0, 0, 256, 256, '#3c322335');
        paint(0, 0, 256, 26, '#34281f36')
      }
      let x = old ? 69 : balcony ? 35 : 60,
        y = old ? 36 : 43,
        w = 256 - 2 * x,
        h = old || balcony ? 183 : 133;
      paint(x - 10, y - 9, w + 20, h + 22, old ? '#cdad75' : '#f9f4e8');
      paint(x - 3, y - 3, w + 6, h + 6, '#483f36');
      glass(x, y, w, h);
      paint(x + w / 2 - 2, y, 5, h, '#d6d4cc');
      paint(x, y, w, 12, '#13232e6a');
      const shutter = [21, 52, 15, 103, 34, 8, 72, 30][i];
      if (!old)
        for (let j = 0; j < shutter; j += 5) {
          paint(x, y + j, w, 5, '#dedbd0');
          paint(x, y + j, w, 1, '#a4a39e')
        }
      else
        for (let j of [x - 30, x + w + 4]) {
          paint(j, y, 26, h, '#386050');
          for (let t = y + 5; t < y + h; t += 6) paint(j, t, 26, 2, '#22453e')
        }
      paint(x - 15, y + h + 10, w + 30, 7, '#83725f55');
      paint(x - 15, y + h + 4, w + 30, 6, '#fff7e2');
      if (old || balcony) {
        let start = old ? 44 : 0,
          end = 256 - start;
        paint(start, 161, end - start, 65, '#233d4930');
        for (let j = start; j < end; j += 11) paint(j, 157, 2, 68, '#283132');
        for (let t of [157, 164, 217]) paint(start, t, end - start, 4, '#2d3636');
        paint(start, 224, end - start, 12, '#f8f2e2');
        paint(start, 236, end - start, 6, '#82695265');
        if (i % 2) {
          paint(start + 7, 200, 40, 21, '#a85332');
          for (let j = 0; j < 22; j++) paint(start + rand() * 46, 184 + rand() * 17, 7, 8, pick(['#527040',
            '#435939', '#af4660'
          ]))
        }
      }
      if (i % 3 === 2 && !old) {
        paint(191, 185, 59, 39, '#514b4455');
        paint(189, 182, 55, 35, '#f3efe3');
        for (let t = 193; t < 235; t += 4) paint(t, 186, 2, 26, '#83877f')
      }
    }
    for (let j = 0; j < 900; j++) paint(rand() * 256, rand() * 256, rand() * 3, 1, '#4e473511');
    paint(0, 0, 256, 5, '#231b1420');
    c.restore()
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  const mat = new T.MeshBasicMaterial({
    map: tex,
    side: T.DoubleSide,
    vertexColors: true
  });
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      float cell=floor(vMapUv.x/128.);
      float bay=floor(mod(vMapUv.x,128.));
      if(cell>=24. && cell<32.){
        if(mod(bay,3.)==1.)cell=16.+mod(cell+1.,8.);
        else cell=24.+mod(cell+bay*3.,8.);
      }else if(cell>=16. && cell<24.){
        cell=16.+mod(cell+bay,8.);
      }
      vec2 uv=vec2(mod(cell,8.),floor(cell/8.));
      vec2 p=fract(vMapUv);
      vec2 at=(uv+.008+.984*p)*.125;
      diffuseColor*=textureGrad(map,at,dFdx(vMapUv)*.123,dFdy(vMapUv)*.123);
    `)
  };
  return mat
}
const facadeMaterial = makeFronts();
let fronts = [],
  frontUV = [],
  frontTint = [];

function front(a, b, c, d, cell, cols, rows, light, reverse = false) {
  const u = cell * 128,
    l = reverse ? u + cols : u,
    r = reverse ? u : u + cols;
  fronts.push(...a, ...b, ...c, ...a, ...c, ...d);
  frontUV.push(l, rows, r, rows, r, 0, l, rows, r, 0, l, 0);
  for (let f of [.74, .74, 1, .74, 1, 1]) frontTint.push(light * f, light * f, light * f)
}

function flushFronts(parent) {
  if (!fronts.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(fronts, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(frontTint, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(frontUV, 2));
  parent.add(new T.Mesh(g, facadeMaterial));
  fronts = [];
  frontUV = [];
  frontTint = []
}

function building(h, p, detail, style) {
  if ((p[0] === -800.9 && p[1] === 298.9) || (p[0] === -719.3 && p[1] === -198.7)) return;
  if (p[0] === -388.3 && p[1] === 382.9) return;
  const terminal = p[0] === 2.8 && p[1] === -69.1;
  if (terminal) h = 12.8;
  const industrial = style === 3,
    retail = style === 2,
    old = style === 1;
  const floors = max(1, Math.round((h - .6) / 3.05));
  const bay = industrial ? 5 : old ? 3.1 : 3.45;
  const color = floor(rand() * 8);
  const lightWall = pick([0xd5c6b3, 0xe7d8c3, 0xe1cfb9, 0xcdbca9]);
  const roof = industrial ? 0xb5b7b1 : pick([0xc48968, 0xb86a4c, 0xd4c5b5, 0xd7bda0]);
  polygon(p, h, roof);
  let sign = 0;
  for (let i = 0; i < p.length; i += 2) {
    let j = (i + 2) % p.length;
    sign += p[i] * p[j + 1] - p[j] * p[i + 1]
  }
  const n = Math.sign(sign);
  for (let i = 0; i < p.length; i += 2) {
    let j = (i + 2) % p.length,
      x = p[i],
      z = p[i + 1],
      X = p[j],
      Z = p[j + 1],
      d = hypot(X - x, Z - z);
    if (!d) continue;
    const u = (X - x) / d,
      v = (Z - z) / d,
      light = .8 + .24 * (v - u * .65) * n;
    const pt = (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r];
    const band = (y, H, k, r = 0) => quad(pt(0, y, r), pt(d, y, r), pt(d, y + H, r), pt(0, y + H, r), k,
      light);
    const cols = max(1, Math.round(d / bay));
    const balcony = !industrial && !retail && floors > 2 && (i % 4 === 0 || floors > 5);
    const commercial = retail || (!industrial && floors >= 4 && d > 5 && abs(x + 700) < 1050 && abs(z) <
      1700);
    band(0, .27, 0x776b5e);
    if (d < 2.1) {
      band(.27, h - .27, lightWall);
      continue
    }
    const bottom = industrial ? h - .15 : min(h - .18, 3.55);
    const groundID = terminal ? 48 : (industrial ? 32 : commercial ? 24 : 16) + (color + i) % 8;
    front(pt(0, .27), pt(d, .27), pt(d, bottom), pt(0, bottom), groundID, cols, 1, light, n > 0);
    if (floors > 1 && !industrial) {
      const cell = terminal ? 49 : retail ? 48 + color % 6 : old ? 40 + color : (balcony ? 8 : 0) + color;
      front(pt(0, bottom), pt(d, bottom), pt(d, h - .15), pt(0, h - .15), cell, cols, floors - 1, light, n >
        0)
    }
    band(h - .18, .23, industrial ? 0x576574 : 0xeee4d3, .02);
    if (!detail) continue;
    if (balcony && d > 5) {
      for (let j = 1; j < floors; j++) {
        const y = bottom + (j - 1) * (h - bottom) / (floors - 1) + .26;
        band(y, .13, 0xe6e1d3, .49);
        quad(pt(0, y), pt(d, y), pt(d, y, .49), pt(0, y, .49), 0x837665, .72);
        band(y + .84, .055, 0x39464a, .46)
      }
    }
    if (commercial && !terminal && d < 42) {
      const awning = [0x963c2b, 0x285955, 0x557483, 0x95482c, 0x396b58, 0xb47c43, 0x973b36, 0x394f76][
      color];
      quad(pt(0, 2.9), pt(d, 2.9), pt(d, 2.65, .64), pt(0, 2.65, .64), awning);
      band(2.51, .15, awning, .64)
    }
  }
}
