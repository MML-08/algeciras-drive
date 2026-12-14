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
// The local street extract misspells the avenue name.
for (const road of roads)
  if (road[0] === 'Paseo Juan Pérez Arriate') road[0] = 'Avenida Juan Pérez Arriete';
const renderer = new T.WebGLRenderer({
  canvas: $('game'),
  antialias: true,
  powerPreference: 'low-power'
});
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(63, 1, .13, 78500);
scene.background = new T.Color(0xc9ebf5);
scene.fog = new T.FogExp2(0xb8cdd8, .0016);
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

const routes = [];
for (const [id, [name, w, p]] of roads.entries()) {
  const route = { id, name, w, length: 0, parts: [] };
  routes.push(route);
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
      name,
      route,
      start: route.length
    };
    route.length += d;
    route.parts.push(s);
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
          width: 0,
          links: []
        };
      entry.links.push(s);
      entry.count++;
      entry.width = max(entry.width, w);
      junctions.set(k, entry)
    }
    for (let j = 0; j <= d; j += 40) {
      let k = key(x + (X - x) * j / d, z + (Z - z) * j / d, 48);
      if (!index.has(k)) index.set(k, []);
      index.get(k).push(s)
    }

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
  // cristina.js plants Parque María Cristina and the Plaza Mayor court itself.
  if (p[0] === -878.7 && p[1] === -595.2 || p[0] === -703.9 && p[1] === -609.3) continue;
  if (['park', 'forest', 'wood', 'garden'].includes(k))
    for (let i = 0; i < p.length; i += 10) {
      let x = p[i],
        z = p[i + 1];
      if ((nearest(x, z)?.dist ?? 30) > 7) add(x, z, detail => grove(x,z,false,0,detail))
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
        streets: [], zones: [], paths: [], walks: [], markings: [], crossings: [], yields: [], shadows: []
      });
      pavement.get(id)[type].push(item)
    }
}
for (const s of segments) cover(min(s.x, s.X), min(s.z, s.Z), max(s.x, s.X), max(s.z, s.Z), 'streets', s);
// Only retain references to the original footprints in the tile index.
// The small static gradients are baked once when a street tile loads.
for (const [, p] of buildings) {
  let x=Infinity, z=Infinity, X=-Infinity, Z=-Infinity;
  for(let i=0;i<p.length;i+=2){
    x=min(x,p[i]);X=max(X,p[i]);
    z=min(z,p[i+1]);Z=max(Z,p[i+1])
  }
  cover(x,z,X,Z,'shadows',p)
}
function shadeWalls(c,tile) {
  if(!tile?.shadows.length) return;
  c.save();
  c.lineJoin='round';
  c.beginPath();
  for(const p of tile.shadows){
    c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath()
  }
  for(const [w,color] of [[5.2,'#30343a0e'],[2.62,'#171c2012'],[1.13,'#16191c1e'],[.47,'#181a203a']]){
    c.lineWidth=w;
    c.strokeStyle=color;
    c.stroke()
  }
  c.restore()
}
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
  shader.uniforms.localAtlas={value:orthophoto};
  shader.uniforms.grassPhoto={value:surfaces.grass};
  shader.uniforms.roadPhoto={value:surfaces.asphalt};
  shader.uniforms.stonePhoto={value:surfaces.pavers};
  shader.fragmentShader='uniform sampler2D roadPhoto,stonePhoto,grassPhoto,localAtlas;\n'+shader.fragmentShader.replace(
    '#include <map_fragment>', `
    #include <map_fragment>
    vec3 paint=diffuseColor.rgb;
    float asphalt=1.-smoothstep(.005,.032,abs(paint.r-paint.b));
    vec2 uv=vStreetPos.xz;
    vec3 aerial=texture2D(localAtlas,(uv+vec2(10563.,5643.))/vec2(13086.,15126.)).rgb;
    float rural=1.-smoothstep(.005,.026,distance(paint,vec3(.314,.3005,.1384)));
    float vacant=1.-smoothstep(.005,.026,distance(paint,vec3(.5841,.4969,.3763)));
    float wild=max(rural,vacant*smoothstep(78.,138.,vStreetPos.y));
    float dry=smoothstep(.22,.62,aerial.g);
    vec3 scrub=mix(vec3(.095,.113,.055),vec3(.451,.36,.176),dry);
    vec3 plain=mix(vec3(.51,.452,.377),aerial*aerial,.36);
    diffuseColor.rgb=mix(diffuseColor.rgb,plain,vacant);
    diffuseColor.rgb=mix(diffuseColor.rgb,scrub,wild);
    vec3 grit=texture2D(roadPhoto,uv*.14).rgb;
    float macro=texture2D(roadPhoto,uv*.047).r-.35;
    vec3 road=clamp(vec3(1.)+(grit-vec3(.355,.352,.332))*2.35+macro*.72,.38,1.96);
    float tile=texture2D(stonePhoto,uv*.32).r;
    float pavement=smoothstep(.22,.37,paint.r)*(1.-smoothstep(.60,.78,paint.r));
    vec3 stone=vec3(1.)+(tile-.50)*4.7;
    vec3 grain=mix(mix(road*.85,stone,pavement),road,asphalt);
    // Fine aggregate over a second, rotated layer of worn asphalt.
    if(asphalt>.55 || paint.r>.72){
      vec2 diagonal=mat2(.8,.6,-.6,.8)*uv;
      float fine=texture2D(roadPhoto,diagonal*.47).g;
      grain=grain*.9+vec3(.11+(fine-.36)*1.12);
      if(paint.r>.72) grain*=.92+.08*smoothstep(.18,.48,fine);
    }
    if((paint.g>paint.b+.075 && paint.r<paint.g+.032)||wild>.5){
      float grass=texture2D(grassPhoto,uv*.27).g;
      float patches=texture2D(grassPhoto,uv*.032).r;
      grain=vec3(.91,.93,.8)*clamp(.85+(grass-.4)*2.3+(patches-.4)*1.5,.36,1.58);
      diffuseColor.rgb*=.79+.41*dry;
    }
    diffuseColor.rgb*=max(vec3(.24),grain);
  `)
}
function distantGround(shader) {
  shader.uniforms.localAtlas={value:orthophoto};
  shader.fragmentShader='uniform sampler2D localAtlas;\n'+shader.fragmentShader.replace(
    '#include <map_fragment>', `
      #include <map_fragment>
      vec3 paint=diffuseColor.rgb;
      vec3 aerial=texture2D(localAtlas,(vStreetPos.xz+vec2(10563.,5643.))/vec2(13086.,15126.)).rgb;
      float fade=smoothstep(105.,365.,length(cameraPosition-vStreetPos));
      float rural=1.-smoothstep(.005,.026,distance(paint,vec3(.314,.3005,.1384)));
      float dry=smoothstep(.22,.62,aerial.g);
      vec3 scrub=mix(vec3(.095,.113,.055),vec3(.451,.36,.176),dry);
      vec3 base=mix(paint,scrub,rural);
      float keepRoads=1.-smoothstep(.004,.028,abs(paint.r-paint.b));
      diffuseColor.rgb=mix(base,aerial*aerial,.16+.52*fade-.15*keepRoads);
    `)
}
function surfaceTexture(x, z, detail) {
  let tile = pavement.get(key(x, z));
  const promenade = x >= -600 && x <= -300 && z >= -840 && z < -120;
  const size = tile?.streets.length || promenade ? (detail ? (low ? 512 : 960) : 192) :
    tile?.walks.length ? (detail ? 512 : 192) : 96;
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
    paintPaths(c, tile);
    groundDetails(c, x, z, detail);
    paintRinconcillo(c, x, z, detail);
    paintStreets(c, tile, x, z, detail);
    if (typeof finishRinconcillo === 'function') finishRinconcillo(c,x,z,detail);
  }
  if (!tile) {
    paintWaterfront(c,x,z);
    paintRinconcillo(c,x,z,detail)
  }
  if(detail) shadeWalls(c,tile);
  paintTreeWells(c,detail);
  paintParkedShadows(c, x, z);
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
    fog: false,
    vertexColors: true
  });
  m.onBeforeCompile = detail ? roadShader : distantGround;
  lightMaterial(m,"ground");
  return new T.Mesh(cutQuay(g,x,z), m)
}

// Coarse outer ring with six-metre samples along the shared inner edge.
// Its vertices are updated only on crossing a 120 m cell boundary.
let hills;

function refreshHills(x, z, r) {
  const cx = floor(x / 120) * 120 + 60,
    cz = floor(z / 120) * 120 + 60;
  const inner = 120 * r + 60,
    outer = low ? 684 : 1020;
  const vertices = [];
  setPanorama(cx,cz,outer);

  function point(a, b) {
    const X = cx + a,
      Z = cz + b;
    return [X, elevation(X, Z), Z]
  }

  function face(a, b, c) {
    vertices.push(...a, ...b, ...c);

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
  // A short skirt hides differences between the precise grid and the much
  // coarser triangle mesh on distant slopes when looking down from a hill.
  for (const sign of [-1,1]) for (let i=-outer; i<outer; i+=24) {
    for (const [a,b] of [
      [point(i,outer*sign),point(i+24,outer*sign)],
      [point(outer*sign,i),point(outer*sign,i+24)]
    ]) {
      if (a[1]<=0 && b[1]<=0) continue;
      const c=[a[0],a[1]-125,a[2]],d=[b[0],b[1]-125,b[2]];
      face(a,b,c);
      face(b,c,d)
    }
  }
  if (hills) {
    hills.geometry.dispose();
    scene.remove(hills)
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  hills = new T.Mesh(g, hillMaterial);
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
    parkCell(m,id);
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
        for (const child of m.children.slice(1)) {
          if (child.isInstancedMesh) child.dispose();
          else child.geometry.dispose()
        }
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
for (let i = 0; i < 90; i++) {
  let X = -862 + rand() * 120,
    Z = -595 + rand() * 185;
  if (X < -867 + (Z + 595) * .34 || X > -766 + (Z + 595) * .1) continue;
  add(X, Z, () => grove(X, Z))
}
for (let s of segments) {
  if (s.name === 'N-350' && s.z > -890 && s.z < -475 && s.x < -450) continue;
  if (s.name === 'Avenida Virgen del Carmen' || s.d < 34 || s.w < 9 || s.name === 'Avenida Juan Pérez Arriete') continue;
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
