import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lightGLSL, sunUniforms } from './daylight.js';

// Low-poly Kenney Car Kit models (CC0). Each type is merged into one
// geometry and drawn as one InstancedMesh. Boarding one swaps in the
// detailed player car, scaled by `tall` and length.
const streetKinds = [
  ['sedan', 4.4, 1, false],
  ['sedan-sports', 4.3, .95, false],
  ['hatchback-sports', 3.9, 1, false],
  ['suv', 4.6, 1.15, false],
  ['suv-luxury', 4.9, 1.18, false],
  ['taxi', 4.4, 1, true],
  ['police', 4.5, 1, true],
  ['delivery', 5.2, 1.32, true],
  ['van', 4.9, 1.28, true],
  ['ambulance', 5.3, 1.38, true]
].map(([name, length, tall, fixed]) => ({name, length, tall, fixed, batch: null, base: null}));
const weights = [0,0,0,1,1,2,2,3,3,4,5,6,7,8,9,0,1,3];
const pickKind = (x, z) => weights[Math.floor(Math.abs(Math.sin(x * 7.31 + z * 3.17)) * 1000) % weights.length];

function bodyColour(mesh) {
  const img = mesh.material.map?.image, uv = mesh.geometry.attributes.uv;
  const fallback = new THREE.Color(.5, .5, .5);
  if (!img || !uv) return fallback;
  const w = img.width, h = img.height, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d', {willReadFrequently: true});
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h).data, bins = new Map();
  for (let i = 0; i < uv.count; i++) {
    const px = Math.min(w - 1, Math.max(0, Math.floor(uv.getX(i) * w))), py = Math.min(h - 1, Math.max(0, Math.floor(uv.getY(i) * h)));
    const o = (py * w + px) * 4, r = d[o], gg = d[o + 1], b = d[o + 2];
    if (r * .3 + gg * .59 + b * .11 < 40) continue;
    const k = (r >> 4) << 8 | (gg >> 4) << 4 | b >> 4, e = bins.get(k) || [0, 0, 0, 0];
    e[0]++; e[1] += r; e[2] += gg; e[3] += b;
    bins.set(k, e)
  }
  // The most common colour is the tinted body; the livery a fixed-colour
  // vehicle shows is its largest saturated colour (the van's box, not its cab).
  let best = null, livery = null, score = 0;
  for (const e of bins.values()) {
    if (!best || e[0] > best[0]) best = e;
    const r = e[1] / e[0], g = e[2] / e[0], b = e[3] / e[0], hi = Math.max(r, g, b), sat = hi ? (hi - Math.min(r, g, b)) / hi : 0;
    if (e[0] * (.25 + sat) > score) { score = e[0] * (.25 + sat); livery = e }
  }
  const rgb = e => new THREE.Color().setRGB(e[1] / e[0] / 255, e[2] / e[0] / 255, e[3] / e[0] / 255, THREE.SRGBColorSpace);
  if (!best) return fallback;
  const colour = rgb(best);
  colour.livery = rgb(livery);
  return colour
}

function material(map, base) {
  return new THREE.ShaderMaterial({
    uniforms: {...sunUniforms, map: {value: map}, base: {value: base}},
    vertexShader: `
      varying vec3 vN,vPaint,vWorld;
      varying vec2 vUV;
      void main(){
        vUV=uv;
        vPaint=instanceColor;
        vN=mat3(modelMatrix*instanceMatrix)*normal;
        vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
        vWorld=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: lightGLSL + `
      uniform sampler2D map;
      uniform vec3 base;
      varying vec3 vN,vPaint,vWorld;
      varying vec2 vUV;
      void main(){
        vec3 V=normalize(cameraPosition-vWorld);
        vec3 N=normalize(vN);
        if(dot(N,V)<0.) N=-N;
        vec3 t=texture2D(map,vUV).rgb;
        float w=1.-smoothstep(.04,.14,distance(t,base));
        vec3 painted=vPaint*(dot(t,vec3(.3,.59,.11))/max(dot(base,vec3(.3,.59,.11)),.02));
        t=mix(t,min(painted,vec3(1.)),w);
        float lit=1.-shelter(vWorld,N);
        vec3 ambient=vec3(.34,.4,.47)*(.62+.17*N.y);
        vec3 sun=vec3(1.,.92,.76)*max(0.,dot(N,sunVector))*lit;
        float away=length(cameraPosition-vWorld);
        gl_FragColor=vec4(mix(t*(ambient+sun),vec3(.5,.635,.726),smoothstep(72.,eco?286.:514.,away)),1.);
        #include <colorspace_fragment>
      }`
  })
}

// Loads every model once and builds an instanced batch per type. Calls
// ready(kindIndex) after each finishes. Failures leave the legacy cars.
function loadStreetCars(scene, capacity, ready) {
  const loader = new GLTFLoader(), root = import.meta.env.BASE_URL + 'models/cars/';
  streetKinds.forEach((kind, index) => {
    loader.loadAsync(root + kind.name + '.glb').then(gltf => {
      gltf.scene.updateMatrixWorld(true);
      const parts = [];
      let body = null;
      gltf.scene.traverse(m => {
        if (!m.isMesh) return;
        if (m.name === 'body') body = m;
        const g = new THREE.BufferGeometry();
        for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, m.geometry.attributes[a].clone());
        g.setIndex(m.geometry.index.clone());
        g.applyMatrix4(m.matrixWorld);
        parts.push(g)
      });
      const geometry = mergeGeometries(parts);
      geometry.computeBoundingBox();
      const size = geometry.boundingBox.getSize(new THREE.Vector3()), c = geometry.boundingBox.getCenter(new THREE.Vector3());
      const s = kind.length / Math.max(size.z, size.x);
      geometry.translate(-c.x, -geometry.boundingBox.min.y, -c.z);
      geometry.scale(s, s, s);
      if (size.x > size.z) geometry.rotateY(Math.PI / 2);
      const base = bodyColour(body || gltf.scene.getObjectByProperty('isMesh', true));
      const batch = new THREE.InstancedMesh(geometry, material(body.material.map, base), capacity);
      batch.setColorAt(0, base);
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      batch.instanceColor.setUsage(THREE.DynamicDrawUsage);
      batch.frustumCulled = batch.matrixAutoUpdate = false;
      batch.userData.cars = [];
      batch.count = 0;
      batch.visible = false;
      scene.add(batch);
      kind.base = base;
      kind.livery = base.livery || base;
      kind.batch = batch;
      ready(index)
    }).catch(() => { /* keep the original parked cars */ })
  })
}

export { streetKinds, pickKind, loadStreetCars };
