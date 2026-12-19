import { register } from '../core/hub.js';
import { buildings } from '../core/network.js';
import { solidBox } from '../core/roam.js';
import { add, blob, box, cylinder, polygon, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';

// Keep the cadastral outline (including the two patio cutouts) and its
// existing collision. Local +Z points out towards Calle de la Trucha.
const house = buildings.find(([, p]) => p[0] === -149.5 && p[1] === 2497.6);
const x = -154.8, z = 2500.95, angle = Math.PI / 2 + .055;
const u = Math.cos(angle), v = Math.sin(angle);
const cream = 0xe6c79e, white = 0xfff8e9, red = 0x883b32, iron = 0x572e28;

if (house) {
  const [height, p] = house;
  register({ truchaFootprint: p });
  const outline = p.map((_, i) => {
    const j = i - i % 2, dx = p[j] - x, dz = p[j + 1] - z;
    return i % 2 ? dz * u - dx * v : dx * u + dz * v;
  });
  // The garden walls and gate sit outside the footprint. Register once,
  // independent of how often the renderer rebuilds this neighbourhood.
  for (const [a, b, w, d, h] of [[0, 2.55, 7.1, .2, 1.94],
    [-3.46, 1.25, .16, 2.6, 1.85], [3.46, .1, .16, 4.9, 1.85]]) {
    solidBox(x + a*u - b*v, z + a*v + b*u, w, d, angle).height = h;
  }
  add(x, z, detail => localFrame(x, z, angle, () => {
    polygon(outline, height, 0xb87d5e);
    for (let i = 0; i < outline.length; i += 2) {
      const j = (i + 2) % outline.length;
      const point = (k, y) => [outline[k], y, outline[k+1]];
      quad(point(i, 0), point(j, 0), point(j, height), point(i, height), cream,
        i === 2 || i === 6 ? 1 : .84);
    }
    // Recessed entrance, with the upper storey projecting over the porch.
    box(1.38, 3.2, -1.17, 4.34, 3.5, 2.5, cream);
    box(1.54, .12, -2.22, 3.82, 3.03, .14, 0x745143);
    box(1.54, 3.06, -.9, 4.05, .18, 3.19, 0xc49b76);
    box(3.28, 0, .47, .32, 3.16, .32, white);
    box(-.55, 0, .21, .32, 3.16, .84, white);
    box(0, 6.49, .15, 7.19, .21, .46, white);
    // Front pitch and rounded clay tile ends.
    const roof = (a, b) => [a, 6.71 + (.48 - b) * .32, b];
    quad(roof(-3.59,.48), roof(3.59,.48), roof(3.59,-3.3), roof(-3.59,-3.3), 0xb56545);
    for (const a of [-3.56, 3.56])
      tri(roof(a,.48), roof(a,-3.3), [a,6.7,-3.3], cream);
    box(0, 6.68, -3.3, 7.12, 1.24, .12, 0xb96c4b);
    for (const [a, y, b, w] of [[.45,4.14,.135,3.54], [-1.95,1.04,.12,2.1], [1.57,1.04,-2.1,1.4]]) {
      box(a,y-.09,b,w+.22,1.67,.16,white);
      box(a,y,b+.1,w,1.46,.08,0x40525b);
      box(a,y-.14,b+.07,w+.36,.1,.33,white);
      if (!detail) continue;
      for (let i=-1; i<=1; i++) box(a+i*w/4,y,b+.16,.052,1.46,.07,white);
      for (let i=0; i< (y>4 ? 12 : 5); i++)
        box(a,y+1.4-i*.068,b+.2,w,.065,.09,i%2 ? 0xeee9dd : white);
    }
    box(.43,.2,-2.06,.92,2.48,.14,0x57372c);
    box(-1.96,0,2.55,3.12,1.15,.22,0xa18a73);
    for (const a of [-3.46,3.46]) box(a,0,a<0?1.25:.1,.16,1.78,a<0?2.6:4.9,cream);
    for (const a of [-3.39,-.43,3.37]) {
      box(a,0,2.55,.32,2.15,.36,white);
      box(a,2.15,2.55,.4,.08,.42,0xc37852);
    }
    for (const a of [.55,2.42]) {
      box(a,0,2.56,1.85,1.08,.1,red);
      for (const y of [1.05,1.79,1.93]) box(a,y,2.56,1.86,.06,.12,iron);
      for (let i=-5;i<=5;i++) box(a+i*.17,.98,2.56,.036,1.03,.05,red);
    }
    cylinder(-2.34,1.31,0,.115,2.88,0x705038,8);
    for (const [a,y,b] of [[-2.37,3,1.43],[-2.96,2.7,1.58],[-1.81,2.69,1.44]])
      blob(a,y,b,.86,1.04,.79,a < -2 ? 0x486136 : 0x657b43);
    if (!detail) return;
    for (let i=0;i<13;i++) {
      const t = i * 2.4;
      blob(-2.39 + .98*Math.cos(t), 2.89 + .48*Math.sin(3*t), 1.52 + .62*Math.sin(t),
        .43,.51,.41,[0x557039,0x617c40,0x78914a,0x415c31][i%4]);
    }
    // Narrow red battens on the lower half of the two gate leaves.
    for (let i=0;i<24;i++) box(-.27+i*.153,0,2.619,.025,1.08,.025,0xa75240);
    box(1.47,1.01,2.65,.09,.19,.04,iron);
    box(1.54,1.14,2.68,.17,.029,.03,0xd4b787);
    for (const a of [-.54,3.28]) {
      box(a,2.88,.5,.42,.18,.42,white);
      box(a,2.79,.5,.38,.09,.38,0xcfa780);
    }
    for (let i=0;i<36;i++) {
      const a = -3.5 + i*.2;
      blob(a,6.71,.48,.093,.069,.106,0xc47b54,5);
      quad(roof(a-.067,.48),[a,6.79,.48],[a,8,-3.3],roof(a-.067,-3.3),0xd18a60);
      quad([a,6.79,.48],roof(a+.067,.48),roof(a+.067,-3.3),[a,8,-3.3],0x9e5037);
    }
    for (let i=0;i<5;i++) box(-1.92,1.13+i*.156,2.55,2.72,.05,.17,white);
    for (let i=0;i<14;i++) box(-3.2+i*.2,1.13,2.55,.055,.67,.17,white);
    for (let row=0;row<6;row++) for (let i=0;i<7;i++)
      box(-3.12+i*.38+(row%2)*.14,.01+row*.188,2.668,.36,.176,.045,
        [0xb69b81,0xd1b898,0x998473][(i+row*2)%3]);
    // Enamel number plaque with raised digits.
    box(-.43,1.52,2.75,.31,.23,.04,0x284568);
    for (const a of [-.5,-.36]) {
      for (const y of [1.55,1.625,1.7]) box(a,y,2.778,.092,.017,.018,white);
      box(a-.038,1.63,2.778,.017,.08,.018,white);
      box(a+.038,1.55,2.778,.017,.08,.018,white);
    }
  }));
}
