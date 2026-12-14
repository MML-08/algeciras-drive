'use strict';
// Six-metre nodes in the same east/south coordinate system as city.js.
const gridWidth = 2181,
  gridDepth = 2521;
let elevations;

function elevation(x, z) {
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
async function boot() {
  const bytes = Uint8Array.from(atob(reliefData), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  elevations = new Int16Array(await new Response(stream).arrayBuffer());
  if (elevations.length !== gridWidth * gridDepth) throw Error('Incomplete elevation grid');
  for (let i = 0; i < elevations.length; i += gridWidth) {
    for (let j = i + 1; j < i + gridWidth; j++) elevations[j] += elevations[j - 1]
  }
  surfaces=await loadSurfaces();
  for (const src of ['world.js', 'vegetation.js', 'facades.js', 'landmarks.js', 'boundary.js', 'roam.js', 'streets.js', 'waterfront.js', 'urban.js', 'markings.js', 'paseo.js', 'streetlife.js',
      'daylight.js','parking.js','coupe.js','game.js'
    ]) await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const embedded = document.getElementById('bundle-' + src);
    if (embedded) {
      script.textContent = embedded.textContent;
      document.body.appendChild(script);
      embedded.remove();
      script.remove();
      resolve();
      return
    }
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script)
  });
}
boot().catch(error => {
  document.getElementById('toast').hidden = false;
  document.getElementById('toast').textContent =
    'Could not load terrain. Use a current browser and keep all game files together.';
  console.error(error)
});
