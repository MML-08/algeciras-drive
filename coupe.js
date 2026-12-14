'use strict';
// Local axes: +Z is the rear bumper, +Y is up. Body and glazing share
// longitudinal sections to keep the pillars flush with the glass.
const car = new T.Group();
scene.add(car);
const reflectionTarget = new T.WebGLCubeRenderTarget(128, {
  minFilter: T.LinearFilter
});
const probe = new T.CubeCamera(.35, 3500, reflectionTarget);
const finish = new T.ShaderMaterial({
  uniforms: {
    ...sunUniforms,
    localView: {
      value: reflectionTarget.texture
    },
    clouds: {
      value: surfaces.skyMap
    }
  },
  side: T.DoubleSide,
  vertexColors: true,
  vertexShader: `
    varying vec3 vStreetPos,vN,vPaint;
    void main(){
      vN=mat3(modelMatrix)*normal;
      vPaint=color;
      vStreetPos=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(vStreetPos,1.);
    }`,
  fragmentShader: lightGLSL + `
    varying vec3 vN,vPaint;
    uniform samplerCube localView;
    uniform sampler2D clouds;
    void main(){
      vec3 N=normalize(vN),V=normalize(cameraPosition-vStreetPos);
      if(dot(N,V)<0.)N=-N;
      vec3 R=reflect(-V,N);
      vec2 uv=vec2(atan(R.z,R.x)*.15915494+.5,acos(max(0.,R.y))*.63661977);
      vec3 sky=texture2D(clouds,uv).rgb;
      vec3 env=eco?mix(vec3(.13,.135,.14),sky*sky,smoothstep(-.28,.25,R.y)):textureCube(localView,R).rgb;
      float sun=(1.-shelter(vStreetPos,N));
      float fresnel=pow(1.-clamp(dot(N,V),0.,1.),4.);
      float glass=step(vPaint.r,vPaint.b*.65);
      vec3 base=vPaint*(vec3(.39,.46,.54)+vec3(1.,.92,.76)*sun*max(0.,dot(N,sunVector)));
      float highlight=pow(max(0.,dot(R,sunVector)),165.);
      vec3 paint=base+env*(.09+.57*fresnel)+vec3(1.,.94,.76)*highlight*sun*1.65;
      vec3 window=mix(vec3(.009,.021,.029),env,.21+fresnel*.63);
      gl_FragColor=vec4(mix(paint,window,glass),1.);
      #include <colorspace_fragment>
    }`
});
let probeX = Infinity,
  probeZ = Infinity,
  face = 6;

function reflectSurroundings() {
  if (low) {
    probeX = Infinity;
    districtProbe.value = null;
    districtReflect.value = false;
    return
  }
  const {
    x,
    y,
    z
  } = car.position;
  const delta = hypot(probeX - x, probeZ - z);
  if (delta < 4 && face === 6) return;
  car.visible = false;
  // The storefronts share this cube. Never sample the current render target.
  districtProbe.value = null;
  districtReflect.value = false;
  if (delta > 35) {
    probe.position.set(x, y + 1.12, z);
    probe.update(renderer, scene);
    face = 6;
    probeX = x;
    probeZ = z
  } else {
    // One mirrored direction per frame avoids a six-view spike while driving.
    if (face === 6) {
      face = 0;
      probeX = x;
      probeZ = z
    }
    probe.position.set(x, y + 1.12, z);
    probe.updateMatrixWorld(true);
    renderer.setRenderTarget(reflectionTarget, face);
    renderer.render(scene, probe.children[face++]);
    renderer.setRenderTarget(null)
  }
  districtProbe.value = reflectionTarget.texture;
  districtReflect.value = true;
  car.visible = true
}
const gold = 0xffb707,
  carbon = 0x141619,
  glazing = 0x11283a;

function panelGrid(rows, pigment) {
  const vertices = [],
    rgb = [],
    idx = [],
    count = rows[0].length;
  const paint = new T.Color(pigment);
  for (let i = 0; i < rows.length; i++)
    for (let j = 0; j < count; j++) {
      const v = i * count + j;
      vertices.push(...rows[i][j]);
      rgb.push(paint.r, paint.g, paint.b);
      if (i && j) idx.push(v - count - 1, v - count, v, v - count - 1, v, v - 1)
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  car.add(new T.Mesh(geo, finish))
}

function section(points, z) {
  for (let i = 1; i < points.length; i++) {
    let [a, A] = points[i - 1], [b, B] = points[i];
    if (z <= b) return A + (B - A) * (z - a) / (b - a)
  }
  return points.at(-1)[1]
}
const stations = [
  [-2.23, .74],
  [-2.16, .858],
  [-1.95, .945],
  [-1.48, .99],
  [-1.12, .969],
  [-.64, .934],
  [.28, .932],
  [.95, .98],
  [1.39, 1.016],
  [1.76, 1.003],
  [2.04, .957],
  [2.16, .912],
  [2.21, .835]
];
const deck = [
  [-2.23, .61],
  [-2.13, .718],
  [-1.72, .808],
  [-1.2, .89],
  [-.84, .927],
  [.48, .945],
  [1.32, .987],
  [1.88, .989],
  [2.095, 1.01],
  [2.21, .925]
];
const body = [];
for (let i = 0; i <= 124; i++) {
  const z = -2.23 + 4.44 * i / 124,
    w = section(stations, z),
    h = section(deck, z);
  const gap = Math.min(abs(z - 1.355), abs(z + 1.355));
  const arch = gap < .408 ? .367 + Math.sqrt(.408 ** 2 - gap ** 2) : .145;
  const flare = Math.exp(-gap * gap * 4.6);
  const edge = h - .115 + .088 * flare;
  let row = [
    [0, h, z],
    [w * .45, h - .008, z],
    [w * .68, h - .032, z],
    [w * .78, h - .024 + .058 * flare, z],
    [w * .883, h - .037 + .083 * flare, z],
    [w * .95, h - .065 + .085 * flare, z],
    [w * .994, edge, z],
    [w, edge - .05, z],
    [w * .986, arch + (edge - arch) * .53, z],
    [w * .974, arch + .05, z],
    [w * .961, arch, z],
    [w * .83, arch - .018, z]
  ];
  body.push([...row.slice(1).reverse().map(([x, y, z]) => [-x, y, z]), ...row])
}
panelGrid(body, gold);
for (const row of [body[0], body.at(-1)]) {
  for (let i = 1; i < row.length; i++) {
    const a = row[i - 1],
      b = row[i];
    quad(a, b, [b[0], .144, b[2]], [a[0], .144, a[2]], gold)
  }
}
const roof = [
  [-1.27, .892],
  [-1.14, .953],
  [-.57, 1.342],
  [-.42, 1.401],
  [-.23, 1.43],
  [.29, 1.434],
  [.55, 1.407],
  [.72, 1.352],
  [1.39, 1.045],
  [1.58, .982]
];

function canopy(z, t) {
  const h = section(roof, z),
    base = section(deck, z) - .051;
  let w = .852 - .383 * (h - base);
  return [t * w, h - .055 * t * t - .024 * Math.pow(t, 8), z]
}

function sideGlass(z, t, s) {
  const [x, y] = canopy(z, s);
  const base = section(deck, z) - .07;
  return [x * (1 - t) + s * .866 * t, y * (1 - t) + base * t, z]
}
for (const [a, b, c] of [
    [-1.27, -1.16, gold],
    [-1.16, -.54, glazing],
    [-.54, .6, gold],
    [.6, 1.475, glazing],
    [1.475, 1.58, gold]
  ]) {
  const strip = [];
  for (let i = 0; i <= 22; i++) strip.push(Array.from({
    length: 21
  }, (_, j) => canopy(a + (b - a) * i / 22, j / 10 - 1)));
  panelGrid(strip, c)
}
for (const s of [-1, 1]) {
  for (const [a, b, c] of [
      [-1.27, -1.08, gold],
      [-1.08, .295, glazing],
      [.295, .378, carbon],
      [.378, .89, glazing],
      [.89, 1.58, gold]
    ]) {
    const panels = [];
    for (let i = 0; i <= 16; i++) {
      const z = a + (b - a) * i / 16;
      panels.push([sideGlass(z, 0, s), sideGlass(z, 1, s)])
    }
    panelGrid(panels, c)
  }
  const frame = [];
  for (let i = 0; i <= 50; i++) {
    const z = -1.24 + i * 2.8 / 50;
    frame.push([canopy(z, .916 * s), canopy(z, s), sideGlass(z, .08, s)].map(([x, y, z]) => [x + s * .004,
      y + .006, z
    ]))
  }
  panelGrid(frame, gold);
  box(s * .944, .16, 0, .074, .095, 1.96, carbon);
  box(s * .947, .796, .47, .031, .039, .195, 0x35312c);
  box(s * .895, .946, -.78, .194, .04, .083, carbon);
  blob(s * 1.04, 1.008, -.79, .154, .075, .105, gold, 12);
  box(s * 1.043, .961, -.703, .219, .079, .014, glazing);
  // Rear surround, twin LED blades, lower vents and stainless exhaust tips.
  box(s * .57, .695, 2.214, .56, .165, .029, 0x3f1015);
  for (let j = 0; j < 2; j++) {
    box(s * .57, .661 + j * .064, 2.238, .506, .031, .012, 0xf51a12);
    box(s * .57, .672 + j * .064, 2.246, .476, .008, .004, 0xff8061)
  }
  box(s * .816, .314, 2.18, .115, .134, .07, carbon);
  box(s * .762, .395, 2.218, .16, .026, .02, 0xc41c19);
  for (let n = 0; n < 2; n++) {
    const X = s * (.555 + n * .145);
    for (let [r, c, z] of [
        [.067, 0xb7b5ad, 2.248],
        [.053, 0x121314, 2.252]
      ]) {
      for (let j = 0; j < 18; j++) {
        const point = k => [X + r * cos(k * PI / 9), .217 + r * sin(k * PI / 9), z];
        tri([X, .217, z], point(j), point(j + 1), c)
      }
    }
  }
  box(s * .55, .505, -2.233, .424, .099, .029, carbon);
  box(s * .55, .544, -2.255, .402, .022, .012, 0xfff9d9);
  box(s * .656, .29, -2.22, .241, .15, .058, carbon)
}
box(0, .595, 2.21, 1.7, .206, .025, carbon);
box(0, .65, 2.227, .133, .035, .02, 0xd1d4d5);
box(0, .148, 2.155, 1.61, .14, .167, carbon);
box(0, .147, -2.17, 1.57, .042, .19, carbon);
box(0, .21, -2.239, .91, .206, .052, 0x13181e);
for (let i = -3; i <= 3; i++) box(i * .126, .113, 2.157, .026, .115, .208, 0x26282a);
box(0, .915, 2.165, 1.72, .035, .155, carbon);
box(0, .409, 2.221, .582, .167, .019, carbon);
const details = mesh(finish);
details.geometry.computeVertexNormals();
car.add(details);
const wheels = [];
for (const s of [-1, 1])
  for (const z of [-1.355, 1.355]) {
    const wheel = new T.Group();
    wheel.position.set(s * .871, .353, z);
    car.add(wheel);
    wheels.push(wheel);
    // Tyre and rim are concentric turned surfaces around the local X axis.
    function turned(profile, color) {
      for (let i = 0; i < 32; i++) {
        const at = (j, t) => [s * profile[j][0], profile[j][1] * cos(t * PI / 16), profile[j][1] * sin(t *
          PI / 16)];
        for (let j = 1; j < profile.length; j++) quad(at(j - 1, i), at(j, i), at(j, i + 1), at(j - 1, i +
          1), color)
      }
    }
    turned([
      [-.17, .23],
      [-.165, .337],
      [-.135, .362],
      [.085, .362],
      [.121, .339],
      [.127, .257]
    ], 0x1d1e20);
    turned([
      [.125, .263],
      [.133, .244],
      [.119, .235],
      [.06, .23]
    ], 0xbab9b2);
    turned([
      [.075, .23],
      [.075, 0]
    ], 0x333943);
    turned([
      [.126, .065],
      [.13, 0]
    ], 0x989d9a);
    for (let j = 0; j < 10; j++) {
      const at = (a, r) => [s * .124, r * cos(a), r * sin(a)];
      let a = j * PI / 5;
      quad(at(a, .055), at(a + .4, .055), at(a + .24, .244), at(a + .08, .244), 0xadb2b8)
    }
    const part = mesh(finish);
    part.geometry.computeVertexNormals();
    wheel.add(part)
  }
