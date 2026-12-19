import * as THREE from 'three';
import { hub, register } from '../core/hub.js';
import { elevation, orthophoto } from '../core/terrain.js';
import { $, PI, abs, areas, buildings, cos, floor, hypot, key, max, min, nearest, segments, sin } from '../core/network.js';
import { gl, lite, low } from '../core/graphics.js';
import { surfaces } from './photography.js';
register({ get T() { return T }, get renderer() { return renderer }, get scene() { return scene }, get camera() { return camera }, get material() { return material }, get seed() { return seed }, set seed(v) { seed = v }, get rand() { return rand }, set rand(v) { rand = v }, get pick() { return pick }, set pick(v) { pick = v }, get rgb() { return rgb }, get col() { return col }, set col(v) { col = v }, get pos() { return pos }, set pos(v) { pos = v }, get colors() { return colors }, set colors(v) { colors = v }, get meshIndices() { return meshIndices }, set meshIndices(v) { meshIndices = v }, get tri() { return tri }, set tri(v) { tri = v }, get quad() { return quad }, set quad(v) { quad = v }, get mesh() { return mesh }, set mesh(v) { mesh = v }, get box() { return box }, set box(v) { box = v }, get strip() { return strip }, set strip(v) { strip = v }, get disc() { return disc }, set disc(v) { disc = v }, get polygon() { return polygon }, set polygon(v) { polygon = v }, get blob() { return blob }, set blob(v) { blob = v }, get cells() { return cells }, get add() { return add }, set add(v) { add = v }, get pavement() { return pavement }, get cover() { return cover }, set cover(v) { cover = v }, get shadeWalls() { return shadeWalls }, set shadeWalls(v) { shadeWalls = v }, get grainBytes() { return grainBytes }, get grain() { return grain }, get roadShader() { return roadShader }, set roadShader(v) { roadShader = v }, get distantGround() { return distantGround }, set distantGround(v) { distantGround = v }, get surfaceTexture() { return surfaceTexture }, set surfaceTexture(v) { surfaceTexture = v }, get patchGrid() { return patchGrid }, get patchGeometry() { return patchGeometry }, set patchGeometry(v) { patchGeometry = v }, get ground() { return ground }, set ground(v) { ground = v }, get hills() { return hills }, set hills(v) { hills = v }, get hillGrid() { return hillGrid }, set hillGrid(v) { hillGrid = v }, get refreshHills() { return refreshHills }, set refreshHills(v) { refreshHills = v }, get chunks() { return chunks }, get lastChunk() { return lastChunk }, set lastChunk(v) { lastChunk = v }, get queue() { return queue }, set queue(v) { queue = v }, get chunkBytes() { return chunkBytes }, set chunkBytes(v) { chunkBytes = v }, get activeCells() { return activeCells }, get chunkKey() { return chunkKey }, set chunkKey(v) { chunkKey = v }, get staticBounds() { return staticBounds }, set staticBounds(v) { staticBounds = v }, get buildCell() { return buildCell }, set buildCell(v) { buildCell = v }, get evictCells() { return evictCells }, set evictCells(v) { evictCells = v }, get clearQueue() { return clearQueue }, set clearQueue(v) { clearQueue = v }, get refresh() { return refresh }, set refresh(v) { refresh = v }, get sky() { return sky }, get cylinder() { return cylinder }, set cylinder(v) { cylinder = v } });

const T = THREE;
const renderer = new T.WebGLRenderer({
  canvas: $('game'),
  context: gl,
  stencil: false
});
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(63, 1, .13, 78500);
scene.background = new T.Color(0xc9ebf5);
scene.fog = new T.FogExp2(0xb8cdd8, .0016);
scene.matrixAutoUpdate = false;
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
// Keep one copy of each corner. The two triangles of a panel share the
// diagonal, but neighbouring panels retain their own colours and creases.
let pos = [], colors = [], meshIndices = [];

function tri(a, b, c, k, f = 1) {
  const i = pos.length / 3, v = col(k), r = v.r*f, g = v.g*f, blue = v.b*f;
  pos.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2]);
  colors.push(r,g,blue, r,g,blue, r,g,blue);
  meshIndices.push(i,i+1,i+2)
}

function quad(a, b, c, d, k, f = 1) {
  const i = pos.length / 3, v = col(k), r = v.r*f, g = v.g*f, blue = v.b*f;
  pos.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2], d[0],d[1],d[2]);
  colors.push(r,g,blue, r,g,blue, r,g,blue, r,g,blue);
  meshIndices.push(i,i+1,i+2, i,i+2,i+3)
}

function mesh(mat = material) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(meshIndices);
  pos = [];
  colors = [];
  meshIndices = [];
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

const cells = new Map();

function add(x, z, fn) {
  let k = key(x, z);
  if (!cells.has(k)) cells.set(k, []);
  cells.get(k).push(detail => {
    const start = pos.length,
      facadeStart = hub.fronts.length;
    fn(detail);
    // Keep architecture upright, extend foundations to meet uneven ground.
    const level = elevation(x, z);
    for (let i = facadeStart + 1; i < hub.fronts.length; i += 3) hub.fronts[i] += level;
    for (let i = start; i < pos.length; i += 3) {
      const base = pos[i + 1];
      if (base === 0) pos[i + 1] = min(level, elevation(pos[i], pos[i + 2])) - .6;
      else pos[i + 1] += level
    }
  })
}

for (const [h, p, style] of buildings)
  add(p[0], p[1], detail => hub.building(h, p, detail, style));

for (let [k, p] of areas) {
  // cristina.js plants Parque María Cristina and the Plaza Mayor court itself.
  if (p[0] === -878.7 && p[1] === -595.2 || p[0] === -703.9 && p[1] === -609.3) continue;
  if (['park', 'forest', 'wood', 'garden'].includes(k))
    for (let i = 0; i < p.length; i += 10) {
      let x = p[i],
        z = p[i + 1];
      // A district can keep its paths clear (hub.keepClear, checked when the
      // cell streams in, after every district has loaded).
      if ((nearest(x, z)?.dist ?? 30) > 7) add(x, z, detail => { if (!hub.keepClear?.(x, z)) hub.grove(x,z,false,0,detail) })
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
        streets: [], zones: [], paths: [], walks: [], markings: [], crossings: [], yields: [], shadows: [], parking: []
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
  const cuts=hub.rampCuts.get(key(x,z));
  const promenade = x >= -600 && x <= -300 && z >= -840 && z < -120;
  const size = tile?.streets.length || promenade ? (lite ? 320 : detail ? (low ? 512 : 960) : 192) :
    tile?.walks.length ? (detail ? (lite ? 256 : 512) : 192) : 96;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size + 4;
  const c = canvas.getContext('2d', {
    alpha: !!cuts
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
    hub.paintPaths(c, tile);
    hub.groundDetails(c, x, z, detail);
    hub.paintRinconcillo(c, x, z, detail);
    hub.paintStreets(c, tile, x, z, detail);
    if (typeof hub.finishRinconcillo === 'function') hub.finishRinconcillo(c,x,z,detail);
  }
  if (!tile) {
    hub.paintWaterfront(c,x,z);
    hub.paintRinconcillo(c,x,z,detail)
  }
  if(detail) shadeWalls(c,tile);
  hub.paintTreeWells(c,detail);
  if (tile?.parking.length) hub.paintParkedShadows(c, tile.parking);
  if (cuts) {
    c.globalCompositeOperation='destination-out';
    c.fillStyle=c.strokeStyle='#000';
    c.lineWidth=.14;
    c.fill(cuts);
    c.stroke(cuts)
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  tex.repeat.setScalar(size / (size + 4));
  tex.offset.setScalar(2 / (size + 4));
  tex.anisotropy = lite ? 1 : low ? 2 : 8;
  if (detail) {
    tex.minFilter = T.LinearFilter;
    tex.generateMipmaps = false
  }
  return tex
}

// The grid, diagonals and texture coordinates are identical for every
// patch. Only height, absolute position and slope shading vary.
const patchGrid = new T.PlaneGeometry(120,120,20,20);
patchGrid.deleteAttribute('normal');
for (let i=0; i<441; i++) patchGrid.attributes.uv.setY(i,floor(i/21)/20);
function patchGeometry(x,z) {
  const g = patchGrid.clone();
  const attr = g.attributes.position, shades = new Float32Array(441*3);
  for (let i=0; i<441; i++) {
    const X = x + (i%21)*6, Z = z + floor(i/21)*6;
    attr.setXYZ(i, X, elevation(X,Z), Z);
    const shade = max(.65, min(1.13, .97 + .024 * (elevation(X + 6, Z + 6) - elevation(X - 6, Z - 6))));
    shades[i*3] = shades[i*3+1] = shades[i*3+2] = shade
  }
  g.setAttribute('color', new T.BufferAttribute(shades, 3));
  return hub.cutQuay(g,x,z)
}

function ground(x, z, detail, geometry) {
  const m = new T.MeshBasicMaterial({
    map: surfaceTexture(x, z, detail),
    alphaTest:hub.rampCuts.has(key(x,z)) ? .5 : 0,
    fog: false,
    vertexColors: true
  });
  m.onBeforeCompile = detail && !lite ? roadShader : distantGround;
  hub.lightMaterial(m,"ground");
  return new T.Mesh(geometry || patchGeometry(x,z), m)
}

// The topology of the outer ring changes only with drawing distance. Share
// vertices and move the samples when crossing a grid boundary. The inner
// seam has the same six metre spacing and diagonal as the driving surface.
let hills;
function hillGrid(inner,outer) {
  const offsets = [], indices = [], vertices = new Map();
  function point(x,z,drop=0) {
    const id = (x+outer)*10000 + z+outer + drop*1000000;
    let index = vertices.get(id);
    if (index === undefined) {
      index = offsets.length/3;
      offsets.push(x,drop,z);
      vertices.set(id,index)
    }
    return index
  }
  for (let x=-outer; x<outer; x+=24) for (let z=-outer; z<outer; z+=24) {
    const edge = max(abs(x+12),abs(z+12));
    if (edge < inner) continue;
    const a=point(x,z), b=point(x+24,z), c=point(x+24,z+24), d=point(x,z+24);
    if (edge !== inner+12) {
      indices.push(a,b,d,b,c,d);
      continue
    }
    const mid=point(x+12,z+12), corners=[a,b,c,d];
    for (let i=0; i<4; i++) {
      const u=corners[i], v=corners[(i+1)%4];
      const X=offsets[3*u], Z=offsets[3*u+2];
      const dx=offsets[3*v]-X, dz=offsets[3*v+2]-Z;
      let prev=u;
      if (max(abs(X+dx/2),abs(Z+dz/2)) === inner) {
        for (let n=1; n<4; n++) {
          const next=point(X+dx*n/4,Z+dz*n/4);
          indices.push(prev,next,mid);
          prev=next
        }
      }
      indices.push(prev,v,mid)
    }
  }
  function skirt(x,z,X,Z) {
    const a=point(x,z), b=point(X,Z), c=point(x,z,-125), d=point(X,Z,-125);
    indices.push(a,b,c,b,c,d)
  }
  for (const sign of [-1,1]) for (let i=-outer; i<outer; i+=24) {
    skirt(i,outer*sign,i+24,outer*sign);
    skirt(outer*sign,i,outer*sign,i+24)
  }
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(offsets.length),3).setUsage(T.DynamicDrawUsage));
  g.userData={offsets:new Int16Array(offsets), outer};
  return g
}

function refreshHills(x,z,r) {
  const cx=floor(x/120)*120+60, cz=floor(z/120)*120+60;
  const outer=lite ? 492 : low ? 684 : 1020;
  hub.setPanorama(cx,cz,outer);
  if (!hills || hills.geometry.userData.outer !== outer) {
    if (hills) {
      hills.geometry.dispose();
      scene.remove(hills)
    }
    hills=new T.Mesh(hillGrid(120*r+60,outer),hub.hillMaterial);
    hills.frustumCulled=false;
    hills.renderOrder=2;
    scene.add(hills)
  }
  const g=hills.geometry, p=g.attributes.position, offsets=g.userData.offsets;
  for (let i=0; i<offsets.length; i+=3) {
    const X=cx+offsets[i], Z=cz+offsets[i+2];
    p.array[i]=X;
    p.array[i+1]=elevation(X,Z)+offsets[i+1];
    p.array[i+2]=Z
  }
  p.needsUpdate=true
}

// A cell can survive a reversal or a graphics change. Include the quality
// of the distant meshes too, as vegetation and district models depend on it.
const chunks = new Map();
let lastChunk = null, queue = [], chunkBytes = 0;
const activeCells = new Map();
function chunkKey(id, detail) {
  return id * 6 + (lite ? 4 : low ? 2 : 0) + Number(detail)
}

function staticBounds(m) {
  // All cell vertices are already in world space. A box is much tighter
  // than the default sphere for flat streets and long rows of buildings.
  const g=m.geometry, p=g.attributes.position.array;
  let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
  for (let i=0; i<p.length; i+=3) {
    x=min(x,p[i]); y=min(y,p[i+1]); z=min(z,p[i+2]);
    X=max(X,p[i]); Y=max(Y,p[i+1]); Z=max(Z,p[i+2])
  }
  g.boundingBox=new T.Box3(new T.Vector3(x,y,z),new T.Vector3(X,Y,Z));
  g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
  m.frustumCulled=m.matrixAutoUpdate=false
}

function buildCell(job) {
  const {id,gx,gz,detail,cacheKey,old,patch}=job;
  const work=cells.get(id);
  if (work) for (let i=0; i<work.length; i++) {
    seed=id*179+i*2171;
    work[i](detail)
  }
  hub.countryside(gx,gz,detail);
  const cell=new T.Object3D();
  cell.matrixAutoUpdate=false;
  cell.add(ground(gx,gz,detail,patch?.geometry));
  if (pos.length) cell.add(mesh());
  hub.flushFronts(cell);
  hub.buildStructures(cell,id,detail);
  if (patch) scene.remove(patch);
  if (old) old.visible=false;
  const image=cell.children[0].material.map.image;
  let bytes=image.width*image.height*8; // canvas and GPU texture
  for (const m of cell.children) {
    staticBounds(m);
    for (const a of Object.values(m.geometry.attributes)) bytes+=a.array.byteLength*2;
    if (m.geometry.index) bytes+=m.geometry.index.array.byteLength*2
  }
  cell.userData.bytes=bytes;
  chunkBytes+=bytes;
  chunks.set(cacheKey,cell);
  activeCells.set(id,cell);
  scene.add(cell)
}

function evictCells(all=false) {
  const limit=all ? 0 : lite ? 15 : low ? 36 : 68;
  const budget=(lite ? 28 : low ? 96 : 224)*1024*1024;
  if (chunks.size<=limit && chunkBytes<=budget) return;
  for (const [k,cell] of chunks) {
    if (cell.visible && !all) continue;
    scene.remove(cell);
    for (const m of cell.children) m.geometry.dispose();
    const material=cell.children[0].material;
    material.map.dispose();
    material.dispose();
    chunks.delete(k);
    chunkBytes-=cell.userData.bytes;
    if (chunks.size<=limit && chunkBytes<=budget) break
  }
}

function clearQueue() {
  for (const {patch} of queue) if (patch) {
    scene.remove(patch);
    patch.geometry.dispose()
  }
  queue=[]
}

function refresh(x,z) {
  const k=key(x,z);
  if (lastChunk!==k) {
    lastChunk=k;
    clearQueue();
    const previous=new Map(activeCells);
    for (const cell of previous.values()) cell.visible=false;
    activeCells.clear();
    const r=lite ? 1 : low ? 2 : 3;
    refreshHills(x,z,r);
    for (let i=-r; i<=r; i++) for (let j=-r; j<=r; j++) {
      const id=k+i*10000+j;
      const gx=(floor(x/120)+i)*120, gz=(floor(z/120)+j)*120;
      const detail=max(abs(i),abs(j))<=(lite ? 0 : 1);
      const cacheKey=chunkKey(id,detail), exact=chunks.get(cacheKey);
      const old=exact || previous.get(id) || chunks.get(chunkKey(id,!detail));
      if (old) {
        old.visible=true;
        activeCells.set(id,old)
      }
      if (exact) {
        chunks.delete(cacheKey);
        chunks.set(cacheKey,exact);
        continue
      }
      const dx=max(0,abs(gx+60-x)-60), dz=max(0,abs(gz+60-z)-60);
      let patch;
      // Preserve the driving surface during a long jump. The permanent
      // material takes ownership of this same geometry as each tile lands.
      if (!old) {
        patch=new T.Mesh(patchGeometry(gx,gz),hub.hillMaterial);
        scene.add(patch)
      }
      queue.push({id,gx,gz,detail,cacheKey,old,patch,distance:dx*dx+dz*dz})
    }
    queue.sort((a,b)=>a.distance-b.distance);
    // Signs are separate transparent decals. Never draw them farther
    // away than the neighbourhood containing their supporting building.
    for (const {label,cell} of hub.waterfrontSigns) {
      const di=Math.round((cell-k)/10000);
      label.visible=abs(di)<=r && abs(cell-k-di*10000)<=r
    }
    hub.collectCars(k,r)
  }
  const deadline=performance.now()+(lite ? 1.5 : 2.5);
  while (queue.length) {
    if (queue[0].distance>35*35 && performance.now()>=deadline) break;
    const job=queue.shift();
    buildCell(job);
    // An initial shadow or reflection taken before the near ring finished
    // must not stay stale while the player stands still.
    if (job.distance<=120*120 && (!queue.length || queue[0].distance>120*120))
      hub.lastSunX=Infinity
  }
  evictCells()
}

// Distant scenery stays on the horizon as the player travels.
const sky = new T.Mesh(new T.SphereGeometry(2900, 36, 22), new T.ShaderMaterial({
  side: T.BackSide,
  depthWrite: false,
  vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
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
// Shade the sky only where no opaque surface has written depth.
sky.renderOrder = 6;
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
  add(X, Z, () => hub.grove(X, Z))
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
      if (typeof hub.principe !== 'undefined' && hub.principe.inZone(X, Z)) return; // principe.js plants its own streets.
      if (hub.keepClear?.(X, Z)) return;
      if (detail) {
        if (rand() < .25) hub.palm(X, Z, 7);
        else hub.grove(X, Z)
      }
    })
  }
}
for (let i = 0; i < 38; i++) {
  let Z = 3190 + i * 22,
    X = -370 + abs(Z - 3600) * .24;
  if (nearest(X, Z)?.dist < 7) continue;
  add(X, Z, () => hub.palm(X, Z, 8))
}

export { T, renderer, scene, camera, material, seed, rand, pick, rgb, col, pos, colors, meshIndices, tri, quad, mesh, box, strip, disc, polygon, blob, cells, add, pavement, cover, shadeWalls, grainBytes, grain, roadShader, distantGround, surfaceTexture, patchGrid, patchGeometry, ground, hills, hillGrid, refreshHills, chunks, lastChunk, queue, chunkBytes, activeCells, chunkKey, staticBounds, buildCell, evictCells, clearQueue, refresh, sky, cylinder };
