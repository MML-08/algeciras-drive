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
  cylinder(x, z, 0, .195, h, 0x886145, 8);
  for (let j = 0; j < h; j += .55) cylinder(x, z, j, .213, .09, 0x624735, 8);
  // Arched fronds with paired, tapered leaflets on a curved central rib.
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4 + x, u = cos(a), v = sin(a);
    const tier = i / 17, r = (2.43 + sin(PI * tier) - tier + .24 * sin(a * 7)) * q;
    const c = pick([0x486136, 0x657934, 0x334f31, 0x79883f, 0x486731]);
    const point = (t, side = 0, drop = 0) => [x + r*t*u - v*side,
      h + q * (t * (2.6 + tier * 3.2) - 4.1*t*t - drop), z + r*t*v + u*side];
    for (let j = 0; j < 8; j++) {
      const t = j / 8, end = t + .125;
      const width = (.13 + .43 * sin(PI*t)) * q;
      for (let sign of [-1, 1]) {
        const f = (.67 + .39*tier) * (sign > 0 ? 1 : .79);
        const outer = point(t + .2, sign*width, width * (1.1 + .35*sin(j*9+a)));
        tri(point(t), point(end+.025), outer, c, f);
        tri(point(t), outer, point(t+.105,sign*width*.73,width*.84), c, f*.86)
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
  cells.get(k).push(detail => {
    const start = pos.length,
      facadeStart = fronts.length;
    fn(detail);
    // Keep architecture upright, extend foundations to meet uneven ground.
    const level = elevation(x, z);
    for (let i = facadeStart + 1; i < fronts.length; i += 3) fronts[i] += level;
    for (let i = start; i < pos.length; i += 3) {
      const base = pos[i + 1];
      if (base === 0) pos[i + 1] = min(level, elevation(pos[i], pos[i + 2])) - .6;
      else pos[i + 1] += level
    }
  })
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
  if (Z < z && z < -900 && z > -1405) {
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
    if (name !== 'Paseo Juan Pérez Arriate') continue;
    let parts = Math.ceil(d / 6);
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
const walls = new Map();
for (let [h, p, style] of buildings) {
  add(p[0], p[1], detail => building(h, p, detail, style));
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
// Paint the street layers onto a shared surface. The markings follow precisely
// the same triangles as the wheels, even through intersections and sharp crests.
const pavement = new Map();

function cover(x, z, X, Z, type, item) {
  for (let i = floor((x - 9) / 120); i <= floor((X + 9) / 120); i++)
    for (let j = floor((z - 9) / 120); j <= floor((Z + 9) / 120); j++) {
      const id = i * 10000 + j;
      if (!pavement.has(id)) pavement.set(id, {
        streets: [],
        zones: [],

        junctions: []
      });
      pavement.get(id)[type].push(item)
    }
}
for (const s of segments) cover(min(s.x, s.X), min(s.z, s.Z), max(s.x, s.X), max(s.z, s.Z), 'streets', s);
for (const j of junctions.values())
  if (j.count >= 3) cover(j.a, j.b, j.a, j.b, 'junctions', j);
for (const [k, p] of areas) {
  let x = Infinity,
    z = Infinity,
    X = -Infinity,
    Z = -Infinity;
  const path = new Path2D();
  for (let i = 0; i < p.length; i += 2) {
    x = min(x, p[i]);
    X = max(X, p[i]);
    z = min(z, p[i + 1]);
    Z = max(Z, p[i + 1]);
    path.lineTo(p[i], p[i + 1])
  }
  path.closePath();
  const color = k === 'beach' ? '#d7c098' : k === 'water' ? '#528392' : k === 'pitch' ? '#779363' :
    '#899968';
  cover(x, z, X, Z, 'zones', {
    path,
    color
  })
}

// Single small repeating grain texture shared by all road surfaces.
const grainBytes = new Uint8Array(256 * 256);
for (let i = 0; i < grainBytes.length; i++) grainBytes[i] = floor(rand() * 255);
const grain = new T.DataTexture(grainBytes, 256, 256, T.RedFormat);
grain.wrapS = grain.wrapT = T.RepeatWrapping;
grain.magFilter = T.LinearFilter;
grain.generateMipmaps = true;
grain.minFilter = T.LinearMipmapLinearFilter;
grain.needsUpdate = true;

function roadShader(shader) {
  shader.uniforms.roadPhoto={value:surfaces.asphalt};
  shader.uniforms.stonePhoto={value:surfaces.pavers};
  shader.fragmentShader='uniform sampler2D roadPhoto,stonePhoto;\n'+shader.fragmentShader.replace(
    '#include <map_fragment>', `
    #include <map_fragment>
    vec3 paint=diffuseColor.rgb;
    float asphalt=1.-smoothstep(.005,.032,abs(paint.r-paint.b));
    vec2 uv=vStreetPos.xz;
    vec3 grit=texture2D(roadPhoto,uv*.14).rgb;
    float macro=texture2D(roadPhoto,uv*.047).r-.35;
    vec3 road=clamp(vec3(1.)+(grit-vec3(.355,.352,.332))*2.35+macro*.72,.38,1.96);
    float tile=texture2D(stonePhoto,uv*.32).r;
    float pavement=smoothstep(.22,.37,paint.r)*(1.-smoothstep(.60,.78,paint.r));
    vec3 stone=vec3(1.)+(tile-.50)*4.7;
    vec3 grain=mix(mix(road*.85,stone,pavement),road,asphalt);
    diffuseColor.rgb*=max(vec3(.24),grain);
  `)
}
function surfaceTexture(x, z, detail) {
  let tile = pavement.get(key(x, z));
  const size = tile?.streets.length ? (detail ? (low ? 512 : 960) : 192) : 96;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size + 4;
  const c = canvas.getContext('2d', {
    alpha: false
  });
  c.fillStyle = z > 4800 || x < -4100 ? '#989568' : '#c9bba5';
  c.fillRect(0, 0, size + 4, size + 4);
  const scale = size / 120;
  c.setTransform(scale, 0, 0, scale, 2 - x * scale, 2 - z * scale);
  if (tile) {
    for (let {
        path,
        color
      }
      of tile.zones) {
      c.fillStyle = color;
      c.fill(path)
    }
    if (x < -610 && x + 120 > -700 && z < -80 && z + 120 > -180) {
      c.save();
      c.translate(-654, -129);
      c.rotate(-.30);
      c.fillStyle = '#be9383';
      c.fillRect(-31, -34, 62, 68);
      c.strokeStyle = '#a68173';
      c.lineWidth = .05;
      c.beginPath();
      for (let i = -30; i <= 30; i++) {
        c.moveTo(i, -34);
        c.lineTo(i, 34);
        c.moveTo(-31, i);
        c.lineTo(31, i)
      }
      c.stroke();
      for (let i = 0; i < 4; i++) {
        c.fillStyle = '#ecddc4';
        c.fillRect(-30, -.45, 60, .9);
        c.rotate(PI / 4)
      }
      c.restore()
    }
    groundDetails(c, x, z, detail);
    c.lineCap = 'round';

    function line(s, w, color, offset = 0) {
      const u = (s.Z - s.z) * offset / s.d,
        v = (s.x - s.X) * offset / s.d;
      c.beginPath();
      c.moveTo(s.x + u, s.z + v);
      c.lineTo(s.X + u, s.Z + v);
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke()
    }
    for (let [extra, color] of [
        [3.8, '#c7af97'],
        [.46, '#e1d7c5'],
        [0, '#737373']
      ]) {
      for (let s of tile.streets) line(s, (s.w === 10 ? 7.5 : s.w) + extra, color)
    }
    c.lineCap = 'butt';
    for (let s of tile.streets)
      if (s.w >= 9) {
        for (let side of [-1, 1]) line(s, .18, '#efe9d9', side * ((s.w === 10 ? 7.5 : s.w) / 2 - .35));
        c.setLineDash([3.25, 4]);
        line(s, .21, '#f8f2e5');
        c.setLineDash([])
      }
    c.fillStyle = '#737373';
    for (let {
        a,
        b,
        width
      }
      of tile.junctions) {
      c.beginPath();
      c.arc(a, b, width * .49, 0, 2 * PI);
      c.fill()
    }

  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  tex.repeat.setScalar(size / (size + 4));
  tex.offset.setScalar(2 / (size + 4));
  tex.anisotropy = low ? 2 : 8;
  if (detail) tex.minFilter = T.LinearFilter;
  return tex
}

function ground(x, z, detail) {
  const g = new T.PlaneGeometry(120, 120, 20, 20);
  g.rotateX(-PI / 2);
  g.translate(x + 60, 0, z + 60);
  const attr = g.attributes.position;
  for (let i = 0; i < attr.count; i++) attr.setY(i, elevation(attr.getX(i), attr.getZ(i)));
  // PlaneGeometry has V=1 on the north edge. Canvas row zero is north.
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  // Shade slopes from the same world-space samples on both sides of each seam.
  const shades = [];
  for (let i = 0; i < attr.count; i++) {
    const X = attr.getX(i),
      Z = attr.getZ(i);
    const shade = max(.65, min(1.13, .97 + .024 * (elevation(X + 6, Z + 6) - elevation(X - 6, Z - 6))));
    shades.push(shade, shade, shade)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
  const m = new T.MeshBasicMaterial({
    map: surfaceTexture(x, z, detail),
    vertexColors: true
  });
  if (detail) m.onBeforeCompile = roadShader;
  lightMaterial(m,"ground");
  return new T.Mesh(g, m)
}

// Open water remains at sea level rather than rising with the street.
const ocean = new T.Mesh(new T.PlaneGeometry(34000, 34000), new T.ShaderMaterial({
  uniforms: {
    clouds: { value: surfaces.skyMap },
    grain: {
      value: grain
    }
  },
  vertexShader: `
    varying vec3 w;
    void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader: `
    varying vec3 w;
    uniform sampler2D grain, clouds;
    void main(){
      vec3 ray=w-cameraPosition;
      float dist=length(ray);
      vec2 uv=w.xz*vec2(.004,.033);
      float ripple=texture2D(grain,uv).r*.62+texture2D(grain,uv*2.6).r*.38;
      float chop=texture2D(grain,uv.yx*vec2(.31,4.)).r-.5;
      vec3 n=normalize(vec3(chop*.29,1.,(ripple-.5)*.39));
      vec3 R=reflect(ray/dist,n);
      vec2 sphere=vec2(atan(R.z,R.x)*.15915494+.5,acos(clamp(R.y,0.,1.))*.63661977);
      vec3 sky=texture2D(clouds,sphere).rgb;
      float fresnel=pow(1.-clamp(dot(n,-ray/dist),0.,1.),5.);
      vec3 blue=mix(vec3(.045,.31,.39),sky*vec3(.69,.85,.96),.09+.58*fresnel);
      blue+=(ripple-.5)*.14+pow(max(0.,dot(R,normalize(vec3(.82,1.,.48)))),240.);
      gl_FragColor=vec4(mix(blue,vec3(.76,.86,.90),smoothstep(100.,1150.,dist)),1.);
    }`
}));
ocean.rotation.x = -PI / 2;
scene.add(ocean);
// Coarse outer ring with six-metre samples along the shared inner edge.
// Its vertices are updated only on crossing a 120 m cell boundary.
let hills;

function refreshHills(x, z, r) {
  const cx = floor(x / 120) * 120 + 60,
    cz = floor(z / 120) * 120 + 60;
  const inner = 120 * r + 60,
    outer = low ? 684 : 1020;
  const vertices = [],
    colors = [];

  function point(a, b) {
    const X = cx + a,
      Z = cz + b;
    return [X, elevation(X, Z), Z]
  }

  function face(a, b, c) {
    vertices.push(...a, ...b, ...c);
    const shade = max(.65, min(1.15, .88 + (b[1] - c[1]) * .016));
    const base = col(a[1] < 4 ? 0xb7af8d : 0x89956e);
    for (let i = 0; i < 3; i++) colors.push(base.r * shade, base.g * shade, base.b * shade)
  }
  for (let i = -outer; i < outer; i += 24)
    for (let j = -outer; j < outer; j += 24) {
      if (abs(i + 12) < inner && abs(j + 12) < inner) continue;
      const a = point(i, j),
        b = point(i + 24, j),
        c = point(i + 24, j + 24),
        d = point(i, j + 24);
      if (max(abs(i + 12), abs(j + 12)) === inner + 12) {
        const center = point(i + 12, j + 12);
        for (const [u, v] of [
            [a, b],
            [b, c],
            [c, d],
            [d, a]
          ]) {
          let last = u;
          const split = max(abs((u[0] + v[0]) / 2 - cx), abs((u[2] + v[2]) / 2 - cz)) === inner ? 4 : 1;
          for (let l = 1; l <= split; l++) {
            const next = l === split ? v : point(u[0] - cx + (v[0] - u[0]) * l / 4, u[2] - cz + (v[2] - u[
              2]) * l / 4);
            face(last, next, center);
            last = next
          }
        }
      } else {
        face(a, b, d);
        face(b, c, d)
      }
    }
  if (hills) {
    hills.geometry.dispose();
    scene.remove(hills)
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  hills = new T.Mesh(g, material);
  scene.add(hills)
}

// Keep both levels of detail cached. Stream changed cells over several frames.
const chunks = new Map();
let lastChunk, low = false,
  queue = [];

function chunkKey(id, detail) {
  return id * 3 + (detail ? (low ? 2 : 1) : 0)
}

function refresh(x, z) {
  let k = key(x, z),
    instant = lastChunk == null || abs(k - lastChunk) > 10001;
  if (lastChunk !== k) {
    lastChunk = k;
    queue = [];
    for (let m of chunks.values()) m.visible = false;
    let r = low ? 2 : 3;
    refreshHills(x, z, r);
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        let id = k + i * 10000 + j;
        let distance = max(abs(i), abs(j)),
          detail = distance <= 1,
          cacheKey = chunkKey(id, detail);
        let m = chunks.get(cacheKey);
        if (m) m.visible = true;
        else {
          let old = chunks.get(chunkKey(id, !detail));
          if (old) old.visible = true;
          queue.push({
            id,
            gx: (floor(x / 120) + i) * 120,
            gz: (floor(z / 120) + j) * 120,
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
      gx,
      gz,
      detail,
      cacheKey,
      old
    } = queue.shift();
    if (old) old.visible = false;
    for (let [i, fn] of(cells.get(id) || []).entries()) {
      seed = id * 179 + i * 2171;
      fn(detail)
    }
    countryside(gx, gz, detail);
    let m = mesh();
    m.add(ground(gx, gz, detail));
    flushFronts(m);
    chunks.set(cacheKey, m);
    scene.add(m);
    if (!instant && performance.now() > deadline) break
  }
  if (chunks.size > 68)
    for (let [id, m] of chunks)
      if (!m.visible) {
        scene.remove(m);
        m.geometry.dispose();
        const patch = m.children[0];
        patch.geometry.dispose();
        patch.material.map.dispose();
        patch.material.dispose();
        m.children[1]?.geometry.dispose();
        chunks.delete(id)
      }
}
// Distant scenery stays on the horizon as the player travels.
const sky = new T.Mesh(new T.SphereGeometry(2900, 36, 22), new T.ShaderMaterial({
  side: T.BackSide,
  depthWrite: false,
  vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  uniforms:{photo:{value:surfaces.skyMap}},
  fragmentShader:`
    varying vec3 v;
    uniform sampler2D photo;
    void main(){
      vec3 ray=normalize(v);
      vec2 uv=vec2(atan(ray.z,ray.x)*.15915494+.5,acos(max(ray.y,0.))*.63661977);
      vec3 sky=texture2D(photo,uv).rgb;
      gl_FragColor=vec4(mix(vec3(.85,.89,.92),sky,smoothstep(-.02,.16,ray.y)),1.);
    }`
}));
sky.renderOrder = -5;
scene.add(sky);
// Staggered ridgelines with a gradual descent to the bay.
for (let j = 0; j < 3; j++) {
  let prev;
  for (let i = 0; i <= 1080; i++) {
    const a = i * PI / 540, r = 950 - 76*j;
    const x = sin(a)*r, z = -cos(a)*r;
    const coast = min(1,max(0,(.82-a)*5,(a-2.8)*4));
    const inland = min(1,max(0,min(a-3.5,6.26-a)*3));
    const t = a + j*.14;
    const rough = 6*sin(44*t)+3*cos(93*t)+1.8*sin(201*t)+sin(337*t);
    const h = coast*(1+inland)*(59+24*sin(8*t)+15*cos(15*t)+rough-j*14);
    const p = [x,h,z];
    if (prev && (h > 0 || prev[1] > 0)) {
      quad(prev,p,[x,-20,z],[prev[0],-20,prev[2]],[0xb1c7d4,0x9bb7c4,0x84a4ac][j],
        .97+.024*sin(45*t)+.014*cos(89*t))
    }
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
    800
  ], [sin(a) * 800, -4, -cos(a) * 800], 0x819fb0, .89 + rand() * .16)
}
const horizon = mesh(new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  fog: false
}));
scene.add(horizon);

function drape() {
  for (let i = 0; i < pos.length; i += 3) pos[i + 1] += elevation(pos[i], pos[i + 2]);
  scene.add(mesh())
}
for (let z = -1370; z < -915; z += 19) {
  let hit = nearest(-645, z);
  if (!hit) continue;
  if (z === -1085 || z === -1066 || z === -1047) continue;
  let x = hit.x;
  palm(x + 6.45, z, 7 + rand() * 3);
}
for (let z = -1310; z < -943; z += 15) {
  let x = nearest(-675, z).x - 7.5;
  palm(x, z, 8 + rand() * 3);
  disc(x, .16, z, 1.6, 1.4, 0x767f43);
}
for (let z = -1290; z < -934; z += 36) lamp(nearest(-675, z).x - 6.5, z, 1)
drape();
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

function grove(x, z, small = false) {
  const scale = small ? .72 : 1;
  box(x, 0, z, .29, 3.3 * scale, .28, 0x624a35);
  for (let j = 0; j < 7; j++) {
    const a = 2.4 * j,
      r = (j ? 1.26 : 0) * scale;
    const c = pick([0x586f36, 0x486736, 0x698345, 0x435f32, 0x5c773b]);
    const X = x + r * cos(a),
      Z = z + r * sin(a),
      h = (j ? 3.9 + rand() * .63 : 5.12) * scale;
    blob(X, h, Z, 1.56 * scale, 1.41 * scale, 1.55 * scale, c, 5);
    if (small)
      for (let i = 0; i < 3; i++) blob(X + cos(a + i * .48) * 1.03, h - .3 + rand() * .6, Z + sin(a + i *
        .48) * 1.03, .076, .083, .076, 0xf49734, 4)
  }
  disc(x, .05, z, .69, .69, 0x747c47)
}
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
add(1227, 5862, () => {
  box(1231, 0, 5858, 15, 6, 16, 0xffedcd);
  cylinder(1227, 5862, 0, 4.9, 19, 0xc18a52);
  for (let i of [6, 17, 19]) cylinder(1227, 5862, i, 5.4, .62, 0xf2cd8b);
  cylinder(1227, 5862, 19.5, 3.1, 4, 0x344a54);
  cylinder(1227, 5862, 20, 3.2, 2, 0xffe794);
  blob(1227, 23.5, 5862, 3.5, 2.6, 3.5, 0x334553)
});
for (let i = 0; i < 90; i++) {
  let X = -862 + rand() * 120,
    Z = -595 + rand() * 185;
  if (X < -867 + (Z + 595) * .34 || X > -766 + (Z + 595) * .1) continue;
  add(X, Z, () => grove(X, Z))
}
// Median plantings on the paired carriageways of Virgen del Carmen.
for (const s of segments) {
  if (s.name !== 'Avenida Virgen del Carmen' || s.z < -490 || s.z > 150 || s.Z > s.z || s.d < 13) continue;
  const dx = (s.X - s.x) / s.d,
    dz = (s.Z - s.z) / s.d;
  for (let j = 7; j < s.d - 3; j += 6) {
    const X = s.x + dx * j + dz * 5.7,
      Z = s.z + dz * j - dx * 5.7;
    const hit = nearest(X, Z);
    if (hit.dist < 4.8) continue;
    add(X, Z, detail => {
      box(X, 0, Z, 1.15, .46, 5.9, 0xa46e54, atan2(-dx, dz));
      box(X, .4, Z, 1.11, .36, 5.9, 0x647541, atan2(-dx, dz));
      if (detail && j % 18 === 7) palm(X, Z, 10)
    })
  }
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
  m.position.set(x, elevation(x, z) + 3.8, z);
  m.rotation.y = dir;
  scene.add(m);
  const start = pos.length;
  for (let i of [-1, 1]) box(x + i * 1.72 * cos(dir), 0, z - i * 1.72 * sin(dir) - .1, .11, 3.6, .11,
    0x758289);
  box(x, 2.9, z - .08, 5.44, 1.82, .08, 0xadb4b5, -dir);
  for (let i = start + 1; i < pos.length; i += 3) pos[i] += elevation(x, z)
}
signBoard(-650.4, -1080, -.06, ['↑  El Rinconcillo', '←  Centro']);
signBoard(-639.3, -1247, -.06, ['↑  El Rinconcillo', '←  A-7']);
scene.add(mesh());
