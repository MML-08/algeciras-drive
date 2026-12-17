'use strict';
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
tag.position.set(0, .504, 2.238);
car.add(tag);
let lights = new T.Mesh(new T.BoxGeometry(.83, .038, .045), new T.MeshBasicMaterial({
  color: 0xff2000
}));
lights.position.set(0, .868, 2.229);
lights.visible = false;
car.add(lights);
let x, z, angle, camAngle, speed, steer, near, mode = '',
  quality = 0,
  view = 0,
  keys = {},
  sound = false,
  audio, osc, gain;

let overview = null;

function spawn(X = -660, Z = -1050, a, look) {
  near = nearest(X, Z, true);
  x = near.x;
  z = near.z;
  let s = near.s;
  angle = camAngle = a ?? atan2(s.X - s.x, s.z - s.Z);
  speed = steer = 0;
  if (X === -660) x += 1.95;
  if (X === -660 && cos(angle) < 0) angle = camAngle = angle + PI;
  let clear = freeSpot(x, z, angle);
  if (!clear) {
    clear = freeSpot(near.x, near.z, angle)
  }
  if (clear) {
    x = clear.x;
    z = clear.z;
    near = nearest(x, z)
  }
  lastChunk = null;
  overview = look ?? null;
  if (overview !== null) camAngle = overview;
  closeMenu()
}

function reset() {
  near = nearest(x, z, true);
  let s = near.s,
    a = atan2(s.X - s.x, s.z - s.Z);
  spawn(near.x, near.z, a + (cos(angle - a) < 0 ? PI : 0))
}
let moved = 0;
let drag = null,
  orbit = 0;
// Fly with the same camera and streaming queue, keeping the driving pose intact.
let flight = null;
function toggleFlight() {
  const leaving = mode === 'flight';
  closeMenu();
  document.body.classList.toggle('flying', !leaving);
  $('flightHelp').hidden = leaving;
  car.visible = leaving;
  lastPose = '';
  if (leaving) {
    flight = null;
    render();
    hud();
    return
  }
  speed = steer = 0;
  lights.visible = false;
  lampStrength.value = 0;
  const rotation = new T.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
  flight = {yaw: rotation.y, pitch: rotation.x, pointerY: 0};
  mode = 'flight'
}

function fly(dt) {
  const p = camera.position, f = flight;
  const axis = (plus, minus) => Number(!!keys[plus]) - Number(!!keys[minus]);
  f.yaw += axis('arrowleft','arrowright') * dt * 1.6;
  f.pitch = max(-1.555, min(1.555, f.pitch + axis('arrowup','arrowdown') * dt * 1.3));
  const side = axis('d','a'), forward = axis('w','s'), up = axis('e','q');
  const step = dt * (keys.shift ? 55 : 11) / max(1, hypot(side,forward,up));
  p.x += step * (side*cos(f.yaw) - forward*sin(f.yaw));
  p.z -= step * (side*sin(f.yaw) + forward*cos(f.yaw));
  const groundHeight = elevation(p.x,p.z);
  p.y = max(.4, groundHeight + .4, p.y + step*up);
  const pose = [p.x,p.y,p.z,f.yaw,f.pitch,innerWidth,innerHeight].join(',');
  if (pose === lastPose && !queue.length && lastChunk !== null) return;
  lastPose = pose;
  camera.rotation.set(f.pitch,f.yaw,0,'YXZ');
  refresh(p.x,p.z);
  nearbyCars(p.x,p.z);
  sky.position.copy(p);
  updateLight(p.x,p.z,groundHeight);
  // The driving shader normally paints a contact shadow beneath the car.
  sunUniforms.carOrigin.value.set(50000,0,50000);
  car.visible = false;
  updateBay(p.x,p.z,-f.yaw);
  renderer.render(scene,camera);
  $('flightPosition').textContent = 'X ' + p.x.toFixed(1) + ' · Z ' + p.z.toFixed(1) +
    ' · Altura ' + (p.y-groundHeight).toFixed(1) + ' m'
}

$('game').onpointerdown = e => {
  drag = e.clientX;
  if (flight) flight.pointerY = e.clientY;
  $('game').setPointerCapture(e.pointerId)
};
$('game').onpointermove = e => {
  if (drag !== null) {
    if (flight) {
      flight.yaw -= (e.clientX - drag) * .004;
      flight.pitch -= (e.clientY - flight.pointerY) * .004;
      flight.pointerY = e.clientY
    } else orbit += (e.clientX - drag) * .008;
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
  lampStrength.value = lights.visible ? 1 : 0;
  angle += steer * Math.sign(speed) * min(abs(speed) * .245, 2.1 / (1 + abs(speed) * .035)) * (hand ? 1.5 :
    1) * dt;
  if (speed !== 0) {
    const advance = speed * dt / Math.sqrt(1 + grade * grade);
    const X = x + sin(angle) * advance,
      Z = z - cos(angle) * advance;
    const result = resolveMove(X, Z, angle);
    if (!result) speed = 0;
    else {
      if (result.contact) {
        const progress = ((result.x - x) * sin(angle) - (result.z - z) * cos(angle)) / advance;
        speed *= max(0, min(.99, progress));
        if (abs(speed) < .1) speed = 0
      }
      x = result.x;
      z = result.z;
      near = nearest(x, z)
    }
  }
  if (gas || brake || input || keys.q || keys.e || drag !== null) overview = null;
  let target = overview ?? (angle + orbit + ((keys.e ? 1 : 0) - (keys.q ? 1 : 0)) * 1.28);
  camAngle += atan2(sin(target - camAngle), cos(target - camAngle)) * min(1, dt * 8);
  for(const wheel of wheels){
    wheel.rotation.order='YXZ';
    wheel.rotation.x-=speed*dt/.36;
    if(wheel.position.z<0)wheel.rotation.y=-steer*.38
  }
  moved += abs(speed) * dt;
  if (moved > 12) $('keys').style.opacity = 0
}

function render() {
  refresh(x, z);
  nearbyCars(x,z);
  const altitude = elevation(x, z);
  scene.fog.color.setHex(altitude>95 ? 0x929f9d : 0xb8cdd8);
  const pitch = Math.atan(slope(x, z, angle, 2));
  const bank = Math.atan(slope(x, z, angle + PI / 2, 2.4));
  car.position.set(x, altitude + .04, z);
  car.rotation.set(pitch, -angle, bank, 'YXZ');
  if (!driverCamera()) chaseCamera(altitude);
  sky.position.copy(camera.position);
  updateLight(x,z,altitude);
  updateBay();
  reflectSurroundings();
  renderer.render(scene, camera)
}

function chaseCamera(altitude) {
  let dist = [7.25, 9.5][view], height = [3.15, 5.6][view];
  let clearance = cameraClearance(x, z, camAngle, dist);
  let tilt = Math.atan2(height - 1.6, clearance) - Math.atan2(height - 1.6, dist);
  dist = clearance;
  const cx = x - sin(camAngle) * dist,
    cz = z + cos(camAngle) * dist;
  const grade = slope(x, z, camAngle, 8);
  const eye = max(altitude + height - grade * dist, elevation(cx, cz) + 1.15);
  camera.position.set(cx, eye, cz);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(-[.164, .3][view] - tilt + Math.atan((altitude + height - eye) / dist), -
    camAngle, 0)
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
mapCanvas.width = 3600;
mapCanvas.height = 4000;
const mapCtx = mapCanvas.getContext('2d');

function path(p) {
  mapCtx.beginPath();
  mapCtx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) mapCtx.lineTo(p[i], p[i + 1])
}

function drawMap() {
  let c = mapCtx;
  c.setTransform(.25, 0, 0, .25, 2700, 1650);
  c.fillStyle = '#203447';
  c.fillRect(-10800, -6600, 14400, 16000);
  for (let [k, p] of areas) {
    path(p);
    c.fillStyle = k === 'beach' ? '#9b916c' : '#2c5a51';
    c.fill()
  }
  // Shaded contours also give the minimap context away from roads.
  const relief = document.createElement('canvas');
  relief.width = 1090;
  relief.height = 1260;
  const ctx = relief.getContext('2d'),
    image = ctx.createImageData(1090, 1260);
  for (let j = 1; j < 1259; j++)
    for (let i = 1; i < 1089; i++) {
      const idx = 2 * (j * gridWidth + i),
        h = elevations[idx] * .05;
      if (h < 22) continue;
      const light = min(40, max(-22, (elevations[idx + 2] - elevations[idx - 2]) * .13));
      const k = 4 * (j * 1090 + i);
      image.data[k] = 45 + light;
      image.data[k + 1] = 85 + light;
      image.data[k + 2] = 72 + light;
      image.data[k + 3] = min(230, h * 1.35) + (h % 25 < 2 ? 32 : 0)
    }
  ctx.putImageData(image, 0, 0);
  c.save();
  path(perimeter);
  c.clip();
  c.drawImage(relief, -10560, -5640, 13080, 15120);
  c.restore();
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

const mapHome = {
  scale: .058,
  x: -3800,
  z: 1800
};
let atlasView = {
    ...mapHome
  },
  pins = [];

function gps(big = false) {
  let c = $(big ? 'big' : 'mini').getContext('2d'),
    size = big ? 900 : 420,
    scale = big ? atlasView.scale : 1.04;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#203447';
  c.fillRect(0, 0, size, size);
  c.translate(size / 2, size / 2);
  c.save();
  if (!big) c.rotate(-angle);
  c.scale(scale, scale);
  c.translate(big ? -atlasView.x : -x, big ? -atlasView.z : -z);
  c.drawImage(mapCanvas, -10800, -6600, 14400, 16000);
  if (big) {
    c.fillStyle = '#126581';
    c.fillRect(3600, -6600, 1100, 16000);
    c.beginPath();
    for (let i = 0; i < perimeter.length; i += 2) c.lineTo(perimeter[i], perimeter[i + 1]);
    c.closePath();
    c.fillStyle = '#38656275';
    c.fill();
    c.strokeStyle = '#59edce';
    c.lineWidth = 1.5 / scale;
    c.stroke();
    c.lineCap = 'round';
    for (let [name, w, p] of roads) {
      if (w < 6) continue;
      c.strokeStyle = w >= 9 ? '#dce4e5' : '#8294a4';
      c.lineWidth = max(w, (w >= 9 ? 1.33 : .65) / scale);
      c.beginPath();
      c.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      c.stroke()
    }
  }
  if (big) {
    pins = [];
    const ratio = .058 / scale;
    c.font = 'bold ' + 310 * ratio + 'px Arial';
    c.textAlign = 'center';
    places.forEach(([n, X, Z], i) => {
      // Spread the labels at the tightly clustered city-centre stops.
      const offsets = {
        3: [450, -400],
        4: [-260, -140],
        5: [-680, 140],
        8: [-460, 490],
        9: [410, 120],
        10: [-70, 680],
        11: [-800, -400],
        12: [-870, 420],
        13: [0,-540],
        14: [880,-530]
      };
      if (offsets[i] && ratio > .44) {
        c.strokeStyle = '#f9c14c';
        c.lineWidth = 16;
        c.beginPath();
        c.moveTo(X, Z);
        X += offsets[i][0] * ratio;
        Z += offsets[i][1] * ratio;
        c.lineTo(X, Z);
        c.stroke()
      }
      c.fillStyle = '#f9c14c';
      c.beginPath();
      pins.push([X, Z, i]);
      c.arc(X, Z, 240 * ratio, 0, 7);
      c.fill();
      c.fillStyle = '#142634';
      c.fillText(i + 1, X, Z + 100 * ratio)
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
    c.translate((x - atlasView.x) * scale, (z - atlasView.z) * scale);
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
  const roadName = near && near.dist < near.s.w / 2 + 1.5 ? near.s.name : '';
  const landmark = places.find(([, X, Z]) => hypot(X - x, Z - z) < 90);
  const waterfront = x > -490 && x < -305 && z < -110 && z > -830;
  $('street').textContent = roadName || (waterfront ? 'Llano Amarillo' : landmark?.[0]) || (near && near.dist < 6 ? 'Algeciras' :
    'Campo a través');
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
  drawCluster(km,percent)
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
  clearTarget();
  if (m === 'map') {
    atlasView = {
      ...mapHome
    };
    gps(true)
  }
}
$('map').onclick = $('radar').onclick = () => menu('map');
$('pause').onclick = () => menu('pause');
$('resume').onclick = $('back').onclick = closeMenu;
$('restart').onclick = () => spawn();

function graphics(isLow) {
  low = isLow;
  lastChunk = null;
  scene.fog.density = low ? .00248 : .0016;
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
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
  if (e.repeat) return;
  if ((k === 'f' && !mode) || (flight && (k === 'f' || k === 'escape'))) return toggleFlight();
  if (flight) {
    keys[k] = true;
    if (k === 'h') $('flightHelp').hidden = !$('flightHelp').hidden;
    const jump = {'1':[-1008,-832,.35], '2':[-633,-151,2.4], '3':[-469,80,2.4]}[k];
    if (jump) {
      const [X,Z,yaw] = jump;
      camera.position.set(X,elevation(X,Z)+13,Z);
      flight.yaw = yaw;
      flight.pitch = -.32
    }
    return
  }
  if (k === 'escape' || k === 'p') {
    if (mode) closeMenu();
    else menu('pause')
  } else if (k === 'm') menu('map');
  else if (mode === 'map' && (k === '+' || k === '=')) zoomAtlas(1.6);
  else if (mode === 'map' && k === '-') zoomAtlas(1 / 1.6);
  else if (mode === 'map' && k === 'enter') $('go').click();
  else if (mode === 'map' && ['arrowleft','arrowright','arrowup','arrowdown','a','d','w','s'].includes(k)) {
    const step = 150 / atlasView.scale, h = 'arrowleft a arrowright d'.split(' ').indexOf(k), v = 'arrowup w arrowdown s'.split(' ').indexOf(k);
    atlasView = {...atlasView, x: atlasView.x + (h < 0 ? 0 : h < 2 ? -step : step), z: atlasView.z + (v < 0 ? 0 : v < 2 ? -step : step)};
    gps(true);
    placeMarker()
  }
  else if (k === 'v') $('sound').click();
  else if (!mode) {
    keys[k] = true;
    if (k === 'r') reset();
    if (k === 'c') {
      view = (view + 1) % 4;
      if(view===2){
        $('keys').style.opacity=0;
        cabin.visible=true;
        hud()
      }
    }
  }
};
window.onkeyup = e => keys[e.key.toLowerCase()] = false;
window.onblur = () => {
  keys = {};
  drag = null;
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
  if (flight) fly(dt);
  else if (!mode) {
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
    let pose = [x, z, angle, camAngle, view, Math.round(steer*250), lights.visible, innerWidth, innerHeight, low].join(',');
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
  ['Avenida Juan Pérez Arriete', -660, -1050],
  ['Parque María Cristina', -738, -400, -.08],
  ['Plaza Alta', -626, -151, 2.85, 4.2],
  ['Playa de Getares', -440, 3635, 1.33],
  ['Punta Carnero', 1170, 5710, 2.84],
  ['Mercado Torroja', -474, 80, 2.65, 3.82],
  ['Estación Marítima', -94, 37, 4.1, 1.08],
  ['Kursaal', -353, 377, -1.49, -1.71],
  ['El Corte Inglés', -661, -1026, .06, -1.94],
  ['Teatro Florida', -785, 287, 4.8, 3.98],
  ['Virgen del Carmen', -508, -258.7, .06],
  ['Llano Amarillo', -391, -397, .14]
];
places.forEach(([n, X, Z, a, look], i) => {
  let b = document.createElement('button');
  b.textContent = (i + 1) + ' · ' + n;
  b.onclick = () => {
    spawn(X, Z, a, look);
    teleportNotice(n)
  };
  $('places').append(b)
});

function mapPosition(e) {
  const b = $('big').getBoundingClientRect();
  const dx = ((e.clientX - b.left) / b.width - .5) * 900;
  const dz = ((e.clientY - b.top) / b.height - .5) * 900;
  return {
    X: atlasView.x + dx / atlasView.scale,
    Z: atlasView.z + dz / atlasView.scale,
    dx,
    dz
  }
}
// Atlas: drag to pan, wheel or buttons to zoom, click to choose a
// destination and the "Ir aquí" button to teleport there.
let chosen = null, mapDrag = null;
const mapHelp = 'Arrastra para moverte · Rueda o +/− para acercar · Haz clic para elegir destino';

function zoomAtlas(factor, dx = 0, dz = 0) {
  const X = atlasView.x + dx / atlasView.scale, Z = atlasView.z + dz / atlasView.scale;
  const scale = max(mapHome.scale, min(2, atlasView.scale * factor));
  atlasView = {scale, x: X - dx / scale, z: Z - dz / scale};
  gps(true);
  placeMarker()
}
$('big').onwheel = e => {
  e.preventDefault();
  const {dx, dz} = mapPosition(e);
  zoomAtlas(e.deltaY < 0 ? 1.45 : 1 / 1.45, dx, dz)
};
$('zoomIn').onclick = () => zoomAtlas(1.6);
$('zoomOut').onclick = () => zoomAtlas(1 / 1.6);
$('mapHome').onclick = () => {
  atlasView = {...mapHome};
  gps(true);
  placeMarker()
};
$('mapMe').onclick = () => {
  atlasView = {scale: max(atlasView.scale, .5), x, z};
  gps(true);
  placeMarker()
};
$('go').onclick = () => {
  if (!chosen) return;
  if (chosen.index !== undefined) return $('places').children[chosen.index].click();
  teleport(chosen)
};
let toastTimer;
function teleportNotice(message) {
  const toast = $('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.hidden = true, 1800)
}

function clearTarget() {
  chosen = null;
  $('target').hidden = true;
  $('go').disabled = true;
  $('go').textContent = 'Elige un destino en el mapa';
  $('mapHint').textContent = mapHelp
}

function targetAt(e) {
  const {X, Z} = mapPosition(e);
  const pin = pins.find(([u, v]) => hypot(u-X, v-Z)*atlasView.scale < 14);
  if (pin) {
    const [name, x, z] = places[pin[2]];
    return {x, z, name, index:pin[2]}
  }
  return freeSpot(X, Z, angle)
}

function placeMarker() {
  const marker = $('target');
  if (!chosen) return marker.hidden = true;
  marker.hidden = false;
  marker.classList.remove('invalid');
  marker.style.left = (50 + (chosen.x-atlasView.x)*atlasView.scale/9) + '%';
  marker.style.top = (50 + (chosen.z-atlasView.z)*atlasView.scale/9) + '%'
}

function chooseTarget(e) {
  const spot = targetAt(e);
  if (!spot) {
    const {dx, dz} = mapPosition(e), marker = $('target');
    clearTarget();
    marker.hidden = false;
    marker.classList.add('invalid');
    marker.style.left = (50 + dx/9) + '%';
    marker.style.top = (50 + dz/9) + '%';
    $('mapHint').textContent = 'Elige un punto en tierra dentro de Algeciras.';
    return
  }
  chosen = spot;
  placeMarker();
  const d = hypot(spot.x-x,spot.z-z);
  const distance = d < 1000 ? Math.round(d)+' m' : (d/1000).toFixed(1)+' km';
  $('mapHint').textContent = (spot.name || 'Punto elegido')+' · '+distance+' · Altitud '+Math.round(elevation(spot.x,spot.z))+' m';
  $('go').disabled = false;
  $('go').textContent = 'Ir a ' + (spot.name || 'este punto')
}

$('big').onpointerdown = e => {
  mapDrag = {id: e.pointerId, sx: e.clientX, sy: e.clientY, x: atlasView.x, z: atlasView.z, moved: false};
  $('big').setPointerCapture(e.pointerId)
};
$('big').onpointermove = e => {
  if (!mapDrag || mapDrag.id !== e.pointerId) return;
  const b = $('big').getBoundingClientRect();
  const mx = (e.clientX - mapDrag.sx) / b.width * 900, mz = (e.clientY - mapDrag.sy) / b.height * 900;
  if (!mapDrag.moved && hypot(mx, mz) < 8) return;
  mapDrag.moved = true;
  $('big').style.cursor = 'grabbing';
  atlasView = {...atlasView, x: mapDrag.x - mx / atlasView.scale, z: mapDrag.z - mz / atlasView.scale};
  gps(true);
  placeMarker()
};
$('big').onpointerup = $('big').onpointercancel = e => {
  if (!mapDrag || mapDrag.id !== e.pointerId) return;
  const moved = mapDrag.moved;
  mapDrag = null;
  $('big').style.cursor = 'grab';
  if (!moved && e.type === 'pointerup') chooseTarget(e)
};
$('big').ondblclick = e => {
  const {dx, dz} = mapPosition(e);
  zoomAtlas(1.8, dx, dz)
};

// Invert the heading-up minimap transform for short-range jumps.
$('radar').oncontextmenu = e => {
  e.preventDefault();
  if (mode) return;
  const b = $('mini').getBoundingClientRect();
  const dx = ((e.clientX-b.left)/b.width-.5)*420/1.04;
  const dz = ((e.clientY-b.top)/b.height-.5)*420/1.04;
  const spot = freeSpot(x+dx*cos(angle)-dz*sin(angle),z+dx*sin(angle)+dz*cos(angle),angle);
  if (spot) teleport(spot);
  else teleportNotice('Elige un punto en tierra dentro de Algeciras.')
};

function teleport(spot) {
  x = spot.x;
  z = spot.z;
  near = nearest(x, z);
  camAngle = angle;
  speed = steer = 0;
  overview = null;
  lastChunk = null;
  closeMenu();
  teleportNotice(near && near.dist < 6 && near.s.name ? near.s.name : 'Teletransporte completado')
}
spawn();
requestAnimationFrame(frame);
