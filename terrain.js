'use strict';
// Six-metre nodes in the same east/south coordinate system as city.js.
const gridWidth = 2181,
  gridDepth = 2521;
let elevations, skylineBytes, orthophoto;

function elevation(x, z) {
  if (!elevations) return 1;
  const u = Math.max(0, Math.min(gridWidth - 1.001, (x + 10560) / 6));
  const v = Math.max(0, Math.min(gridDepth - 1.001, (z + 5640) / 6));
  const i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    k = i + j * gridWidth;
  const h = elevations;
  // Same diagonal as the indexed terrain mesh, including on cell boundaries.
  return (a + b <= 1 ? h[k] * (1 - a - b) + h[k + 1] * a + h[k + gridWidth] * b :
    h[k + 1] * (1 - b) + h[k + gridWidth] * (1 - a) + h[k + gridWidth + 1] * (a + b - 1)) * .05;
}

function slope(x, z, angle, r = 4) {
  const u = Math.sin(angle) * r,
    v = -Math.cos(angle) * r;
  return (elevation(x + u, z + v) - elevation(x - u, z - v)) / (2 * r)
}
async function unpack(encoded) {
  const raw = atob(encoded), bytes = new Uint8Array(raw.length);
  for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Response(stream).arrayBuffer()
}

// Classic scripts share bindings. Fetch each group in parallel while
// preserving execution order in development and in the portable file.
async function loadScripts(files) {
  if (document.getElementById('bundle-'+files[0])) {
    let started=performance.now();
    for (const src of files) {
      const embedded=document.getElementById('bundle-'+src);
      const script=document.createElement('script');
      script.textContent=embedded.textContent;
      document.body.appendChild(script);
      embedded.remove();
      script.remove();
      // On slower cores, give the browser a chance to paint and service
      // input between scripts instead of executing the entire bundle at once.
      if (performance.now()-started>24) {
        await new Promise(resolve=>setTimeout(resolve,0));
        started=performance.now()
      }
    }
    return
  }
  return Promise.all(files.map(src => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.async = false;
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script)
  })))
}

async function load3D() {
  loadStage(29,'Loading the coastline…');
  await loadScripts(['three.min.js','landform.js','surfaces.js','masonry.js','flora.js','leaves.js','photography.js']);
  loadStage(40,'Preparing textures…');
  const [horizonBytes, aerial, materials] = await Promise.all([
    unpack(bayData), decodePhoto(localPhoto), loadSurfaces()
  ]);
  skylineBytes = horizonBytes;
  orthophoto = new THREE.Texture(aerial);
  orthophoto.flipY = false;
  orthophoto.needsUpdate = true;
  surfaces = materials;
  loadStage(52,'Building neighbourhoods…');
  await loadScripts(['world.js', 'panorama.js', 'vegetation.js', 'architecture.js', 'facades.js',
    'landmarks.js', 'streets.js', 'waterfront.js', 'urban.js', 'markings.js', 'paseo.js',
    'cristina.js', 'verboom.js', 'fuerzasarmadas.js', 'streetlife.js', 'arriete.js', 'harbour.js']);
  loadStage(68,'Placing landmarks…');
  await loadScripts(['rinconcillo.js', 'daylight.js', 'punta.js', 'merinies.js', 'principe.js', 'centrohistorico.js',
    'reconquista.js', 'caridad.js', 'motorworks.js', 'parking.js', 'camara.js', 'getares.js', 'reinacristina.js', 'centenario.js', 'estacionhospital.js', 'estacionmaritima.js', 'accesonorte.js', 'mirador.js', 'italia.js', 'cementerio.js',
    'guardrails.js', 'roadsigns.js', 'roundabouts.js', 'infrastructure.js',
    'coupe.js', 'dashboard.js', 'driver.js']);
  ready3D = true
}

async function boot() {
  // Let the first frame reach the compositor before parsing the road data.
  if (!document.hidden)
    await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  await loadScripts(['city.js','heights.js','network.js','boundary.js','roam.js','graphics.js','transport.js']);
  loadStage(17,'Reading elevations…');
  if (typeof DecompressionStream==='undefined') {
    // Older browsers can still use the street network and footprint data.
    // Leave altitude readouts off rather than inventing a terrain profile.
    unavailable=flat=true;
    $('grade').hidden=true
  } else {
    flat = flat || !openGraphics();
    elevations = new Int16Array(await unpack(reliefData));
    if (elevations.length !== gridWidth * gridDepth) throw Error('Incomplete elevation grid');
    for (let i = 0; i < elevations.length; i += gridWidth) {
      for (let j = i + 1; j < i + gridWidth; j++) elevations[j] += elevations[j - 1]
    }
  }
  await loadScripts(['roadworks.js']);
  if (!flat) {
      try { await load3D() }
      catch (error) {
        console.warn('Using the 2D city because 3D assets could not be loaded.',error);
        unavailable=flat=true
      }
  }
  loadStage(84,'Preparing your car…');
  await loadScripts(['flat.js', 'walking.js', 'engine.js', 'game.js'])
}
boot().catch(error => {
  document.getElementById('stage').textContent =
    'Could not load the city. Use a current browser and keep the game files together.';
  document.getElementById('percent').hidden=true;
  document.getElementById('tour').pause();
  console.error(error)
});
