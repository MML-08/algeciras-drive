'use strict';
// Rear-wheel-drive coupe, local forward along -Z.
const car = new T.Group();
scene.add(car);
let yellow = 0xffb400,
  black = 0x141b27,
  glass = 0x20394d;

function shell(rings, paint) {
  let last;
  for (let [y, w, front, rear, cut] of rings) {
    let ring = [
      [-w + cut, y, front],
      [w - cut, y, front],
      [w, y, front + cut],
      [w, y, rear - cut],
      [w - cut, y, rear],
      [-w + cut, y, rear],
      [-w, y, rear - cut],
      [-w, y, front + cut]
    ];
    if (last)
      for (let i = 0; i < 8; i++) {
        let j = (i + 1) % 8;
        quad(last[i], last[j], ring[j], ring[i], paint, [.66, .94, .87, 1, .97, .76, .62, .7][i])
      }
    last = ring
  }
  for (let i = 1; i < 7; i++) tri(last[0], last[i], last[i + 1], paint, 1.12)
}
disc(-.19, .018, .12, 1.46, 2.42, 0x303743, 24);
shell([
  [.22, .92, -2, 2, .22],
  [.42, 1, -2.14, 2.14, .2],
  [.78, 1.02, -2.1, 2.1, .19],
  [.94, .97, -1.92, 1.99, .23]
], yellow);
shell([
  [.93, .89, -1.34, 1.63, .19],
  [1.44, .7, -.44, .74, .13]
], glass);
shell([
  [1.43, .715, -.46, .75, .13],
  [1.49, .67, -.39, .69, .15]
], yellow);
box(0, .49, 2.106, 1.76, .31, .06, black);
box(0, .23, 2.116, 1.72, .17, .1, black);
box(0, .86, 1.99, 1.81, .075, .19, 0xf5a600);
box(0, .956, 1.974, 1.83, .045, .18, black);
box(0, .63, 2.15, .14, .045, .02, 0xcacdd0);
for (let s of [-1, 1]) {
  quad([s * .71, 1.44, .58], [s * .57, 1.44, .75], [s * .68, .935, 1.66], [s * .91, .935, 1.46], yellow);
  quad([s * .7, 1.44, -.34], [s * .7, 1.44, -.44], [s * .9, .94, -1.26], [s * .9, .94, -1.14], yellow);
  box(s * .62, .57, 2.149, .49, .185, .045, 0x701626);
  box(s * .62, .61, 2.177, .45, .05, .016, 0xff3f29);
  box(s * .62, .54, 2.177, .44, .03, .016, 0xff291b);
  box(s * .65, .236, 2.19, .25, .115, .04, 0xc5cbd0);
  box(s * .65, .25, 2.217, .21, .08, .01, black);
  box(s * 1.03, 1, -.72, .27, .12, .17, yellow);
  box(s * 1.035, 1.01, -.62, .21, .08, .02, glass);
  box(s * 1, .24, 0, .09, .11, 3.54, black);
  for (let z of [-1.34, 1.35]) {
    let tire = new T.Mesh(new T.CylinderGeometry(.365, .365, .3, 16), new T.MeshBasicMaterial({
      color: 0x151821
    }));
    tire.rotation.z = PI / 2;
    tire.position.set(s * .91, .365, z);
    car.add(tire);
    let hub = new T.Mesh(new T.CylinderGeometry(.215, .215, .31, 12), new T.MeshBasicMaterial({
      color: 0x69717c
    }));
    hub.rotation.z = PI / 2;
    hub.position.copy(tire.position);
    car.add(hub)
  }
}
quad([-.56, 1.434, .76], [.56, 1.434, .76], [.62, 1.23, 1.13], [-.62, 1.23, 1.13], 0x45657a);
for (let i = 0; i < 7; i++) {
  let t = i / 8;
  box(0, .99 + t * .46, 1.55 - t * .81, 1.3 - t * .18, .009, .012, 0x61768a)
}
box(0, .19, 2.15, 1.8, .062, .18, 0x131923);
car.add(mesh());
let plate = document.createElement('canvas');
plate.width = 256;
plate.height = 60;
let ink = plate.getContext('2d');
ink.fillStyle = 'white';
ink.fillRect(0, 0, 256, 60);
ink.fillStyle = '#1750bc';
ink.fillRect(0, 0, 24, 60);
ink.fillStyle = 'white';
ink.font = 'bold 20px Arial';
ink.fillText('E', 5, 46);
ink.fillStyle = '#111';
ink.font = 'bold 43px Arial';
ink.fillText('1120 ALG', 38, 46);
let tag = new T.Mesh(new T.PlaneGeometry(.54, .127), new T.MeshBasicMaterial({
  map: new T.CanvasTexture(plate)
}));
tag.position.set(0, .435, 2.181);
car.add(tag);
let lights = new T.Mesh(new T.BoxGeometry(.83, .038, .045), new T.MeshBasicMaterial({
  color: 0xff2000
}));
lights.position.set(0, 1.43, .8);
car.add(lights);
let x, z, angle, camAngle, speed, steer, near, mode = '',
  quality = 0,
  view = 0,
  keys = {},
  sound = false,
  audio, osc, gain;

function spawn(X = -660, Z = -1050, a) {
  near = nearest(X, Z, true);
  x = near.x;
  z = near.z;
  let s = near.s;
  angle = camAngle = a ?? atan2(s.X - s.x, s.z - s.Z);
  speed = steer = 0;
  if (X === -660) x += 1.95;
  if (X === -660 && cos(angle) < 0) angle = camAngle = angle + PI;
  lastChunk = null;
  closeMenu()
}

function reset() {
  let s = near.s,
    a = atan2(s.X - s.x, s.z - s.Z);
  spawn(near.x, near.z, a + (cos(angle - a) < 0 ? PI : 0))
}
let moved = 0;
let drag = null,
  orbit = 0;
$('game').onpointerdown = e => {
  drag = e.clientX;
  $('game').setPointerCapture(e.pointerId)
};
$('game').onpointermove = e => {
  if (drag !== null) {
    orbit += (e.clientX - drag) * .008;
    drag = e.clientX
  }
};
$('game').onlostpointercapture = () => {
  drag = null;
  orbit = 0
};

function drive(dt) {
  let gas = keys.w || keys.arrowup,
    brake = keys.s || keys.arrowdown,
    hand = keys[' '];
  let input = Number(!!(keys.d || keys.arrowright)) - Number(!!(keys.a || keys.arrowleft));
  steer += (input - steer) * min(1, dt * 9);
  const grade = slope(x, z, angle);
  const gravity = 9.81 * grade / Math.sqrt(1 + grade * grade);
  if (abs(speed) > .12 || gas || brake) speed -= gravity * dt;
  if (gas) speed += (speed < 0 ? 15 : 7.8) * dt;
  if (brake) speed -= (speed > 0 ? 16 : 4.5) * dt;
  speed = Math.sign(speed) * max(0, abs(speed) - (hand ? 21 : 1.16 + .005 * speed * speed) * dt);
  speed = min(35, max(-9, speed));
  lights.visible = !!(hand || brake);
  angle += steer * Math.sign(speed) * min(abs(speed) * .245, 2.1 / (1 + abs(speed) * .035)) * (hand ? 1.5 :
    1) * dt;
  let X = x + sin(angle) * speed * dt,
    Z = z - cos(angle) * speed * dt,
    hit = nearest(X, Z);
  if (hit) {
    let lim = hit.s.w * .5 - .53;
    if (hit.dist > lim) {
      let u = (X - hit.x) / hit.dist,
        v = (Z - hit.z) / hit.dist;
      X = hit.x + u * lim;
      Z = hit.z + v * lim;
      let side = sin(angle) * u - cos(angle) * v;
      if (side * speed > 0) {
        speed *= Math.exp(-dt * (1.7 + side * side * 9));
        angle -= dt * side * (cos(angle) * u + sin(angle) * v) * 3
      }
    }
    x = X;
    z = Z;
    near = hit
  } else speed = 0;
  let target = angle + orbit + ((keys.e ? 1 : 0) - (keys.q ? 1 : 0)) * 1.28;
  camAngle += atan2(sin(target - camAngle), cos(target - camAngle)) * min(1, dt * 8);
  moved += abs(speed) * dt;
  if (moved > 12) $('keys').style.opacity = 0
}

function render() {
  refresh(x, z);
  const altitude = elevation(x, z);
  const pitch = Math.atan(slope(x, z, angle, 2));
  const bank = Math.atan(slope(x, z, angle + PI / 2, 2.4));
  car.position.set(x, altitude + .04, z);
  car.rotation.set(pitch, -angle, bank, 'YXZ');
  let dist = [7.25, 9.5, 3.9][view],
    height = [3.15, 5.6, 2][view];
  let clearance = cameraClearance(x, z, camAngle, dist);
  let tilt = Math.atan2(height - 1.6, clearance) - Math.atan2(height - 1.6, dist);
  dist = clearance;
  const cx = x - sin(camAngle) * dist,
    cz = z + cos(camAngle) * dist;
  const grade = slope(x, z, camAngle, 8);
  const eye = max(altitude + height - grade * dist, elevation(cx, cz) + 1.15);
  camera.position.set(cx, eye, cz);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(-[.164, .3, .085][view] - tilt + Math.atan((altitude + height - eye) / dist), -
    camAngle, 0);
  horizon.position.set(x, altitude * .9, z);
  sky.position.copy(camera.position);
  renderer.render(scene, camera)
}

function resize() {
  let scale = min(devicePixelRatio, 1.35, (low ? 960 : 1720) / innerWidth);
  renderer.setSize(innerWidth * scale, innerHeight * scale, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix()
}
window.onresize = resize;
resize();
const mapCanvas = document.createElement('canvas');
mapCanvas.width = 3000;
mapCanvas.height = 4000;
const mapCtx = mapCanvas.getContext('2d');

function path(p) {
  mapCtx.beginPath();
  mapCtx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) mapCtx.lineTo(p[i], p[i + 1])
}

function drawMap() {
  let c = mapCtx;
  c.setTransform(.25, 0, 0, .25, 2100, 1800);
  c.fillStyle = '#203447';
  c.fillRect(-8400, -7200, 12000, 16000);
  for (let [k, p] of areas) {
    path(p);
    c.fillStyle = k === 'beach' ? '#9b916c' : '#2c5a51';
    c.fill()
  }
  path(sea);
  c.fillStyle = '#126581';
  c.fill();
  c.strokeStyle = '#3890a6';
  c.lineWidth = 4;
  c.stroke();
  c.lineCap = c.lineJoin = 'round';
  for (let major of [false, true])
    for (let [n, w, p] of roads)
      if ((w >= 9) === major) {
        path(p);
        c.lineWidth = major ? 10 : 5;
        c.strokeStyle = major ? '#dce4e5' : '#8294a4';
        c.stroke()
      }
}
drawMap();

function gps(big = false) {
  let c = $(big ? 'big' : 'mini').getContext('2d'),
    size = big ? 900 : 420,
    scale = big ? .059 : 1.04;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#203447';
  c.fillRect(0, 0, size, size);
  c.translate(size / 2, size / 2);
  c.save();
  if (!big) c.rotate(-angle);
  c.scale(scale, scale);
  c.translate(big ? 2200 : -x, big ? -900 : -z);
  c.drawImage(mapCanvas, -8400, -7200, 12000, 16000);
  if (big) {
    c.fillStyle = '#126581';
    c.fillRect(3600, -7200, 4200, 16000);
    c.lineCap = 'round';
    for (let [name, w, p] of roads) {
      if (w < 6) continue;
      c.strokeStyle = w >= 9 ? '#dce4e5' : '#8294a4';
      c.lineWidth = w >= 9 ? 23 : 10;
      c.beginPath();
      c.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      c.stroke()
    }
  }
  if (big) {
    c.font = 'bold 310px Arial';
    c.textAlign = 'center';
    places.forEach(([n, X, Z], i) => {
      c.fillStyle = '#f9c14c';
      c.beginPath();
      c.arc(X, Z, 240, 0, 7);
      c.fill();
      c.fillStyle = '#142634';
      c.fillText(i + 1, X, Z + 100)
    })
  }
  c.restore();
  if (!big) {
    c.save();
    c.translate(-sin(angle) * 166, -cos(angle) * 166);
    c.fillStyle = '#102236';
    c.beginPath();
    c.arc(0, 0, 23, 0, 7);
    c.fill();
    c.fillStyle = 'white';
    c.font = 'bold 26px Arial';
    c.textAlign = 'center';
    c.fillText('N', 0, 9);
    c.restore()
  } else {
    c.translate((x + 2200) * scale, (z - 900) * scale);
    c.rotate(angle);
    c.scale(.7, .7)
  }
  c.beginPath();
  c.moveTo(0, -29);
  c.lineTo(21, 22);
  c.lineTo(0, 13);
  c.lineTo(-21, 22);
  c.closePath();
  c.lineWidth = 6;
  c.lineJoin = 'round';
  c.strokeStyle = 'white';
  c.stroke();
  c.fillStyle = '#08dcb6';
  c.fill()
}

function hud() {
  let km = Math.round(abs(speed) * 3.6);
  let percent = Math.round(slope(x, z, angle, 7) * 100);
  $('grade').textContent = Math.round(elevation(x, z)) + ' m  ·  ' + (percent > 0 ? '+' : '') + percent +
    '%';
  $('speed').textContent = km;
  $('gear').textContent = km ? (speed < 0 ? 'R' : 'D') : 'N';
  $('street').textContent = near.s.name || places.find(([, X, Z]) => hypot(X - x, Z - z) < 230)?.[0] ||
    'Algeciras';
  let g = $('gauge').getContext('2d');
  g.clearRect(0, 0, 400, 400);
  for (let i = 0; i < 53; i++) {
    let a = PI * (.74 + i * .0292);
    g.strokeStyle = i <= km / 2.5 ? '#57f2cc' : i >= 47 ? '#ff7754' : '#71808c';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(200 + 158 * cos(a), 200 + 158 * sin(a));
    g.lineTo(200 + 179 * cos(a), 200 + 179 * sin(a));
    g.stroke()
  }
  gps()
}

function closeMenu() {
  drag = null;
  orbit = 0;
  mode = '';
  $('overlay').hidden = true;
  keys = {}
}

function menu(m) {
  if (mode === m) {
    closeMenu();
    return
  }
  mode = m;
  keys = {};
  $('overlay').hidden = false;
  $('menu').hidden = m !== 'pause';
  $('atlas').hidden = m !== 'map';
  if (m === 'map') gps(true)
}
$('map').onclick = $('radar').onclick = () => menu('map');
$('pause').onclick = () => menu('pause');
$('resume').onclick = $('back').onclick = closeMenu;
$('restart').onclick = () => spawn();

function graphics(isLow) {
  low = isLow;
  lastChunk = null;
  scene.fog.density = low ? .0036 : .0022;
  resize();
  $('quality').textContent = 'Graphics · ' + ['Auto', 'Low', 'High'][quality]
}
$('quality').onclick = () => {
  quality = (quality + 1) % 3;
  graphics(quality === 1)
};
$('sound').onclick = () => {
  if (!audio) {
    audio = new AudioContext();
    osc = audio.createOscillator();
    gain = audio.createGain();
    gain.gain.value = 0;
    osc.type = 'triangle';
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start()
  }
  sound = !sound;
  audio.resume();
  $('waves').setAttribute('d', sound ? 'M16 9q3 3 0 6m3-9q6 6 0 12' : 'm16 10 5 5m0-5-5 5')
};
window.onkeydown = e => {
  let k = e.key.toLowerCase();
  if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
  if (e.repeat) return;
  if (k === 'escape' || k === 'p') {
    if (mode) closeMenu();
    else menu('pause')
  } else if (k === 'm') menu('map');
  else if (k === 'v') $('sound').click();
  else if (!mode) {
    keys[k] = true;
    if (k === 'r') reset();
    if (k === 'c') view = (view + 1) % 3
  }
};
window.onkeyup = e => keys[e.key.toLowerCase()] = false;
window.onblur = () => {
  keys = {};
  if (!mode) menu('pause')
};
document.querySelectorAll('[data-key]').forEach(b => {
  b.onpointerdown = e => {
    b.setPointerCapture(e.pointerId);
    keys[b.dataset.key] = true
  };
  b.onlostpointercapture = () => keys[b.dataset.key] = false
});
let lastPose = "",
  last = 0,
  hudTime = -100,
  frames = 0,
  total = 0;

function frame(now) {
  let dt = min(.1, (now - last) / 1000);
  last = now;
  if (audio) {
    gain.gain.setTargetAtTime(sound && !mode ? .045 : 0, audio.currentTime, .04);
    osc.frequency.setTargetAtTime(54 + abs(speed) * 4, audio.currentTime, .05)
  }
  if (!mode) {
    if (!quality && !low && now > 1400 && abs(speed) > 1) {
      total += dt;
      if (++frames === 55) {
        if (total > 1.85) graphics(true);
        frames = total = 0
      }
    }
    while (dt > 0) {
      let s = min(dt, 1 / 90);
      drive(s);
      dt -= s
    }
    let pose = [x, z, angle, camAngle, view, lights.visible, innerWidth, innerHeight, low].join(',');
    if (pose !== lastPose || queue.length || lastChunk === null) {
      render();
      lastPose = pose
    }
    if (now - hudTime > 65) {
      hud();
      hudTime = now
    }
  }
  requestAnimationFrame(frame)
}
const places = [
  ['El Rinconcillo', -222, -3525, 1.97],
  ['Nuevo Mirador', -2350, -3610, .11],
  ['Las Palomas', -1827, -940, -.12],
  ['Paseo Juan Pérez Arriate', -660, -1050],
  ['Parque María Cristina', -738, -400, -.08],
  ['Plaza Alta', -628, -159, 2.85],
  ['Playa de Getares', -440, 3635, 1.33],
  ['Punta Carnero', 1170, 5710, 2.84]
];
places.forEach(([n, X, Z, a], i) => {
  let b = document.createElement('button');
  b.textContent = (i + 1) + ' · ' + n;
  b.onclick = () => spawn(X, Z, a);
  $('places').append(b)
});
spawn();
requestAnimationFrame(frame);
