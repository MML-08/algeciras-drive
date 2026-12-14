'use strict';
// Each row shares three instanced models. Magenta and cyan encode paint and
// glazing, leaving the fittings independent of the per-instance body colour.
const parkedFinish = new T.ShaderMaterial({
  uniforms: {
    ...sunUniforms,
    clouds: {
      value: surfaces.skyMap
    }
  },
  side: T.DoubleSide,
  vertexColors: true,
  vertexShader: `
    varying vec3 vStreetPos,vPart,vBody;
    void main(){
      vPart=color;
      vBody=instanceColor;
      vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
      vStreetPos=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader: lightGLSL + `
    varying vec3 vPart,vBody;
    uniform sampler2D clouds;
    void main(){
      vec3 N=normalize(cross(dFdx(vStreetPos),dFdy(vStreetPos)));
      vec3 V=normalize(cameraPosition-vStreetPos);
      float lit=1.-shelter(vStreetPos,N);
      bool paint=vPart.r>.45 && vPart.b>.45 && vPart.g<.01;
      bool glass=vPart.g>.45 && vPart.b>.45 && vPart.r<.01;
      vec3 pigment=paint?vBody:vPart;
      vec3 result=pigment*(vec3(.41,.47,.54)+vec3(1.,.94,.83)*max(dot(N,sunVector),0.)*lit);
      if(paint||glass){
        vec3 R=reflect(-V,N);
        vec2 uv=vec2(atan(R.z,R.x)*.15915494+.5,acos(clamp(R.y,0.,1.))*.63661977);
        vec3 sky=texture2D(clouds,uv).rgb;
        vec3 env=mix(vec3(.038,.049,.057),sky*sky,smoothstep(-.16,.33,R.y));
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),4.);
        result=glass?vec3(.009,.018,.026)+env*(.115+.42*fresnel):result+env*(.062+.33*fresnel);
        result+=vec3(1.,.97,.88)*pow(max(dot(R,sunVector),0.),110.)*lit;
      }
      gl_FragColor=vec4(mix(result,vec3(.56,.74,.83),smoothstep(68.,eco?275.:470.,length(cameraPosition-vStreetPos))),1.);
      #include <colorspace_fragment>
    }`
});

function parkedModel(type, detail) {
  const paint = 0xff00ff,
    glass = 0x00ffff,
    trim = 0x171b21;
  const length = [1.96, 2.26, 2.16][type],
    axle = [1.22, 1.38, 1.31][type];
  const belt = [.88, .89, 1.02][type],
    roof = [1.47, 1.42, 1.69][type];
  const rear = [1.77, 1.51, 1.92][type],
    top = [1.26, .68, 1.39][type];
  const nose = -length,
    tail = length;
  // Taper the bumper ends and crown the bonnet across the centre line.
  const stations = [nose, nose + .13, -axle - .39, -axle - .28, -axle, -axle + .28, -axle + .39,
    0, axle - .39, axle - .28, axle, axle + .28, axle + .39, tail - .13, tail
  ];
  const rim = type === 2 ? .35 : .316;
  const width = z => .909 - .158 * Math.pow(abs(z) / length, 11);
  const height = z => belt - .17 * Math.pow(max(0, -z / length), 4) - .043 * Math.pow(max(0, z / length),
  5);
  for (const sign of [-1, 1]) {
    let prev;
    for (const z of stations) {
      const w = width(z),
        h = height(z),
        d = abs(abs(z) - axle);
      const y = d < .385 ? rim + Math.sqrt(.385 ** 2 - d * d) : .17;
      const row = [
        [0, h + .016, z],
        [sign * w * .75, h + .003, z],
        [sign * w * .95, h - .048, z],
        [sign * w, h - .105, z],
        [sign * w * .988, y + (h - .105 - y) * .34, z],
        [sign * w * .962, y, z],
        [sign * .68, y, z]
      ];
      if (prev)
        for (let k = 0; k < row.length - 1; k++) quad(prev[k], row[k], row[k + 1], prev[k + 1], k === row
          .length - 2 ? trim : paint);
      prev = row
    }
    const base = (z) => [sign * .795, height(z) - .016, z];
    const peak = (z) => [sign * .654, roof - .043, z];
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const A = base(-1.07),
      B = peak(-.38),
      C = peak(top),
      D = base(rear);
    quad(A, B, C, D, glass);
    quad(B, C, [0, roof, top], [0, roof, -.38], paint);
    for (const [a, b, t] of [
        [A, B, .13],
        [D, C, .25]
      ]) {
      const offset = a === A ? t : -t;
      quad(a, b, [b[0] + sign * .01, b[1], b[2] + offset], [a[0] + sign * .01, a[1], a[2] + offset], paint);
      quad(a, b, [0, roof, b[2]], [0, a[1] + .025, a[2]], glass)
    }
    if (detail) {
      // Painted pillars wrap around the windscreen and rear window.
      for (const [a, b] of [
          [A, B],
          [D, C]
        ]) {
        const edge = p => [p[0] + sign * .008, p[1] + .011, p[2]];
        const inner = p => [p[0] - sign * .066, p[1] + .017, p[2]];
        quad(edge(a), edge(b), inner(b), inner(a), paint)
      }
      const lower = mix(A, D, .51),
        upper = mix(B, C, .48);
      const side = (p, d) => [p[0] + sign * .018, p[1], p[2] + d];
      quad(side(lower, -.055), side(lower, .055), side(upper, .055), side(upper, -.055), trim);
      box(sign * .927, belt + .04, -.77, .214, .108, .174, paint);
      for (const z of [.12, .92]) box(sign * .907, belt - .16, z, .032, .04, .176, 0x939597);
      box(sign * .897, .158, 0, .045, .089, 1.77, trim)
    }
    for (const end of [-1, 1]) {
      const z = end * axle;
      const point = (a, r, x) => [sign * x, rim + r * sin(a), z + r * cos(a)];
      const n = detail ? 12 : 8;
      for (let j = 0; j < n; j++) {
        const a = j * 2 * PI / n,
          b = (j + 1) * 2 * PI / n;
        quad(point(a, rim, .704), point(b, rim, .704), point(b, rim, .926), point(a, rim, .926), 0x17191b);
        tri(point(a, rim, .926), point(b, rim, .926), [sign * .926, rim, z], 0x202126);
        if (detail) {
          tri(point(a, rim * .68, .931), point(b, rim * .68, .931), [sign * .931, rim, z], j % 2 ?
            0xa9aeb1 : 0x494b51);
          quad(point(a, rim * .69, .935), point(b, rim * .69, .935), point(b, rim * .60, .935), point(a,
            rim * .60, .935), 0xb9babb)
        }
      }
    }
  }
  if (detail) {
    box(0, roof - .038, top, .97, .045, .112, paint);
    box(0, roof - .057, top + .051, .45, .025, .02, 0xae221a);
    if (type === 2)
      for (const side of [-1, 1]) box(side * .54, roof - .026, .58, .048, .062, 1.53, 0x3e4148)
  }
  for (const end of [-1, 1]) {
    const z = length * end,
      h = height(z);
    box(0, .17, z - end * .074, 1.49, h - .192, .155, paint);
    for (const side of [-1, 1]) {
      const corner = (x, y, d) => [side * x, y, z + end * d];
      const shape = [
        [.145, -.057],
        [.204, .013],
        [.319, .043],
        [.397, .037],
        [.448, .006]
      ];
      for (let j = 1; j < shape.length; j++) {
        const [y, d] = shape[j - 1], [Y, D] = shape[j];
        const shade = j === 1 ? trim : paint;
        quad(corner(0, y, d), corner(.66, y, d), corner(.66, Y, D), corner(0, Y, D), shade);
        quad(corner(.66, y, d), corner(.808, y, d - .119), corner(.808, Y, D - .119), corner(.66, Y, D),
          shade)
      }
    }
    box(0, .214, z + end * .045, end < 0 ? 1.06 : .71, .114, .021, trim);
    if (detail) {
      box(0, .17, z + end * .02, 1.27, .043, .039, 0x242629);
      for (const side of [-1, 1]) {
        box(side * .578, .262, z + end * .047, .138, .049, .015, end > 0 ? 0xac1a12 : 0x9ba5a6);
        box(side * .571, h - .205, z + end * .013, .354, .022, .035, 0x27282b)
      }
      if (end > 0) box(0, h - .065, z, .84, .023, .04, 0xa0a7a5)
    }
    if (end < 0) box(0, h - .204, z, .8, .164, .034, 0x26282a);
    for (const s of [-1, 1]) {
      box(s * .586, h - .174, z, .41, .133, .05, end > 0 ? 0xb51b18 : 0xc2d0d5);
      if (detail) box(s * .586, h - .12, z + end * .03, .345, .034, .02, end > 0 ? 0xff6542 : 0xfff9df)
    }
    if (detail) {
      box(0, .366, z + end * .053, .496, .126, .024, 0xf5f3e8);
      box(-.224, .366, z + end * .069, .043, .125, .01, 0x235097);
      for (let j = -3; j <= 3; j++) box(j * .047, .39, z + end * .069, .023, .064, .009, 0x353942);
      box(0, h - .118, z + end * .031, .083, .05, .024, 0xbdc1c3)
    }
  }
  box(0, .16, 0, 1.54, .12, 3.54, trim);
  return mesh(parkedFinish).geometry
}

const fleetModels = [0, 1, 2].map(type => [parkedModel(type, false), parkedModel(type, true)]);
const fleetGroups = new Map();
for (const car of parkedCars) {
  const id = key(car.x, car.z);
  if (!fleetGroups.has(id)) fleetGroups.set(id, [
    [],
    [],
    []
  ]);
  fleetGroups.get(id)[car.model].push(car)
}

function parkCell(parent, id, detail) {
  const groups = fleetGroups.get(id);
  if (!groups) return;
  groups.forEach((cars, type) => {
    if (!cars.length) return;
    const batch = new T.InstancedMesh(fleetModels[type][Number(detail && !low)], parkedFinish, cars.length);
    cars.forEach(({
      x,
      z,
      a,
      paint
    }, i) => {
      const m = new T.Matrix4().makeRotationY(-a);
      const grade = (u, v) => (elevation(x + u, z + v) - elevation(x - u, z - v)) / 2;
      m.elements[1] = grade(cos(a), sin(a));
      m.elements[9] = grade(-sin(a), cos(a));
      m.setPosition(x, elevation(x, z) + .015, z);
      batch.setMatrixAt(i, m);
      batch.setColorAt(i, col(paint))
    });
    parent.add(batch)
  })
}
