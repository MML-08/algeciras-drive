import { hub, register } from '../core/hub.js';
import { PI, cos, max, sin } from '../core/network.js';
import { add, box, cylinder, pos, tri } from './world.js';
import { front, fronts } from './facades.js';
register({ get localFrame() { return localFrame }, set localFrame(v) { localFrame = v }, get arcFace() { return arcFace }, set arcFace(v) { arcFace = v }, get entrance() { return entrance }, set entrance(v) { entrance = v }, get spire() { return spire }, set spire(v) { spire = v }, get cross() { return cross }, set cross(v) { cross = v }, get tilePanel() { return tilePanel }, set tilePanel(v) { tilePanel = v }, get ivory() { return ivory }, get sandstone() { return sandstone }, get stoneEdge() { return stoneEdge }, get wood() { return wood }, get panel() { return panel }, set panel(v) { panel = v } });
// Geometry is authored in metres, with positive local Z facing the square or road.
function localFrame(x, z, a, draw) {
  const first = pos.length,
    start = fronts.length, u = cos(a), v = sin(a);
  draw();
  for (const [array, offset] of [
      [pos, first],
      [fronts, start]
    ]) {
    for (let i = offset; i < array.length; i += 3) {
      const X = array[i],
        Z = array[i + 2];
      array[i] = x + X * u - Z * v;
      array[i + 2] = z + X * v + Z * u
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
// Custom architectural panels use the same material as the city's facades.
function panel(x, y, z, w, h, id, cols = 1, rows = 1) {
  front([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], id, cols, rows,
    1)
}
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

export { localFrame, arcFace, entrance, spire, cross, tilePanel, ivory, sandstone, stoneEdge, wood, panel };
