// Interior of the two plaza shops. The entrance faces +Z.
export function shopRoom(T, candy) {
  const scene = new T.Scene();
  const blocks = [], boxes = [], round = [];
  const p = candy
    ? {wall: 0xf3aecb, trim: 0x80d8b8, dark: 0x355d55, floor: 0xf2d5d9, sign: '#ef93b8', ink: '#244c43'}
    : {wall: 0x823449, trim: 0xe9b940, dark: 0x48212a, floor: 0xd8bd89, sign: '#762939', ink: '#ffdc63'};
  scene.background = new T.Color(p.wall);
  const box = (x, y, z, w, h, d, color) => boxes.push({x, y, z, w, h, d, color});
  const block = (x, z, w, d) => blocks.push([x, z, w / 2 + .24, d / 2 + .24]);
  box(0, -.12, 0, 8.3, .24, 10.3, p.floor);
  box(0, 1.8, -5.05, 8.3, 3.6, .18, p.wall);
  for (const x of [-4.05, 4.05]) {
    box(x, 1.8, 0, .18, 3.6, 10.2, p.wall);
    box(x * .975, .19, 0, .12, .38, 10, p.dark);
  }
  // Front doorway and lintel.
  for (const x of [-2.7, 2.7]) box(x, 1.8, 5.05, 2.65, 3.6, .18, p.wall);
  box(0, 3.35, 5.05, 2.8, .5, .18, p.trim);
  box(0, 3.68, 0, 8.3, .16, 10.3, 0xf4e7d4);
  for (let z = -4; z <= 4; z += 1) box(0, .006, z, 7.9, .012, .018, p.trim);
  const product = candy
    ? [0xf04b82, 0xffc749, 0x5bcfb5, 0x9271db, 0xf4774d]
    : [0xe4c583, 0xad5639, 0x718a91, 0xeee1bb, 0x99595a];
  // Wall shelves along each side, with individual packages and labels.
  for (const side of [-1, 1]) {
    const x = side * 3.48;
    box(x, 1.38, .1, .77, 2.75, 8.5, p.dark);
    block(x, .1, .77, 8.5);
    for (let row = 0; row < 4; row++) {
      const y = .36 + row * .68;
      box(x - side * .18, y, .1, .94, .09, 8.5, p.trim);
      for (let i = 0; i < 24; i++) {
        const z = -3.87 + i * .345;
        const color = product[(i * 3 + row * 2 + (side + 1)) % product.length];
        box(x - side * .33, y + .23, z, .43, .36, .26, color);
        box(x - side * .552, y + .23, z, .018, .095, .2, 0xf3dfb7);
      }
    }
  }
  // Counter, register and employee.
  box(0, .53, -3.05, 4.3, 1.06, 1.05, p.wall);
  box(0, 1.1, -3.05, 4.55, .15, 1.2, p.trim);
  block(0, -3.05, 4.55, 1.2);
  box(1.33, 1.3, -3.08, .55, .27, .48, p.dark);
  box(1.33, 1.56, -3.19, .45, .29, .08, 0x38666b);
  box(0, .94, -4.17, .62, 1.05, .39, p.trim);
  box(0, 1.54, -4.17, .58, .25, .35, p.dark);
  round.push({x: 0, y: 1.85, z: -4.17, color: 0xd6a184, sx: .22, sy: .26, sz: .22});
  round.push({x: 0, y: 2.02, z: -4.19, color: 0x49332b, sx: .23, sy: .14, sz: .23});
  block(0, -4.17, .65, .42);
  for (const x of [-1.4, -.7, .1]) {
    box(x, 1.24, -2.94, .48, .13, .57, p.dark);
    if (candy) {
      for (let i = 0; i < 5; i++)
        round.push({x: x + (i % 3 - 1) * .12, y: 1.39 + (i > 2 ? .05 : 0), z: -3.1 + Math.floor(i / 3) * .22,
          color: product[i], sx: .085, sy: .085, sz: .085});
    } else {
      for (let i = 0; i < 3; i++)
        box(x + (i - 1) * .13, 1.39, -2.94, .11, .16, .37, product[i]);
    }
  }
  // Back wall display.
  for (const x of [-2.7, 2.7]) {
    box(x, 1.4, -4.72, 1.65, 2.65, .39, p.dark);
    block(x, -4.72, 1.65, .39);
    for (let row = 0; row < 4; row++) {
      const y = .38 + row * .62;
      box(x, y, -4.58, 1.65, .07, .55, p.trim);
      for (let i = 0; i < 5; i++)
        box(x - .64 + i * .32, y + .22, -4.57, .25, .35, .29, product[(i + row) % product.length]);
    }
  }
  function instances(geometry, items, transform) {
    if (!items.length) return;
    const mesh = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({roughness: .8}), items.length);
    const o = new T.Object3D();
    items.forEach((v, i) => {
      o.position.set(v.x, v.y, v.z);
      transform(o, v);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, new T.Color(v.color));
    });
    scene.add(mesh);
  }
  instances(new T.BoxGeometry(1, 1, 1), boxes, (o, v) => o.scale.set(v.w, v.h, v.d));
  instances(new T.SphereGeometry(1, 10, 7), round, (o, v) => o.scale.set(v.sx, v.sy, v.sz));
  function sign(text, x, y, z, width, height, rotation = 0) {
    const canvas = document.createElement('canvas');
    canvas.width = 768; canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = p.sign; ctx.fillRect(0, 0, 768, 160);
    ctx.strokeStyle = p.ink; ctx.lineWidth = 4; ctx.strokeRect(9, 9, 750, 142);
    ctx.fillStyle = p.ink; ctx.font = 'bold 82px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 384, 82, 720);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({map}));
    mesh.position.set(x, y, z); mesh.rotation.y = rotation;
    scene.add(mesh);
  }
  sign(candy ? 'DON CARAMELO' : 'ESTANCO', 0, 2.98, -4.94, 4.4, .75);
  sign(candy ? 'GOLOSINAS' : 'TABACO', -3.93, 3.16, 0, 3.3, .46, Math.PI / 2);
  sign(candy ? 'CHOCOLATES' : 'PRENSA', 3.93, 3.16, 0, 3.3, .46, -Math.PI / 2);
  scene.add(new T.HemisphereLight(0xffeddb, 0xffe6d4, 2));
  for (const z of [-3, 2]) {
    const light = new T.PointLight(0xffe5bc, 22, 12);
    light.position.set(0, 3.35, z);
    scene.add(light);
  }
  return {scene, blocks};
}
