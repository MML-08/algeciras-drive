'use strict';
// Auto can trim resolution before changing the cost of the scene. Named
// presets stay at their chosen setting, even after a slow load or a resize.
const graphicsKey = 'algeciras-drive.graphics';
const levels = [
  {name:'Lite', width:480}, {name:'Lite', width:640},
  {name:'Low', width:800}, {name:'Low', width:960},
  {name:'High', width:1120}, {name:'High', width:1366}, {name:'High', width:1720}
];
const presets = {lite:1, low:3, high:6};
const cores = navigator.hardwareConcurrency || 4, ram = navigator.deviceMemory || 8;
let initialLevel = cores <= 2 || ram <= 2 ? presets.lite :
  cores <= 4 || ram <= 4 || matchMedia('(pointer:coarse)').matches ? presets.low : presets.high;
let quality = 'auto';
try {
  const saved = localStorage.getItem(graphicsKey);
  if (Object.prototype.hasOwnProperty.call(presets,saved) || saved === '2d') quality = saved
} catch {} // Private or sandboxed file URLs can disable storage.

let level = presets[quality] ?? initialLevel;
let low = level <= presets.low, lite = level <= presets.lite;
let flat = quality === '2d', gl = null, ready3D = false;
let unavailable=false, loading3D=false;
let sampleTime = 0, sampleCount = 0, slowFrames = 0, headroom = 0, cooldown = 0;

function openGraphics() {
  if (unavailable) return false;
  if (gl) return true;
  const canvas = $('game');
  try {
    gl = canvas.getContext('webgl2', {alpha:false, stencil:false, antialias:true});
    if (!gl) gl = canvas.getContext('webgl2', {alpha:false, stencil:false});
  } catch {}
  unavailable=!gl;
  if (gl) {
    // Software rasterizers can report all of a desktop's CPU cores even
    // when no GPU is available. Start small and let measured frames decide.
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    const device=gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    if (/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i.test(device))
      initialLevel=0
  }
  return !!gl
}

function resetSamples() {
  sampleTime = sampleCount = slowFrames = headroom = 0
}

function sampleFrame(ms) {
  if (quality !== 'auto' || flat || ms <= 0) return;
  if (cooldown > 0) {
    cooldown -= ms;
    return
  }
  // Count slow frames, so an isolated shader compile or tile change can't
  // turn the quality down. Require several good windows before going back up.
  sampleTime += min(100, ms);
  sampleCount++;
  if (ms > 22) slowFrames++;
  if (sampleTime < 1100 || sampleCount < 12) return;
  const avg = sampleTime / sampleCount;
  const overloaded = avg > 23 && slowFrames > sampleCount * .28;
  const fast = avg < 18.5 && slowFrames <= sampleCount * .06;
  headroom = fast ? headroom + 1 : 0;
  sampleTime = sampleCount = slowFrames = 0;
  if (overloaded && level > 0) {
    setLevel(max(0,level - (avg > 44 ? 2 : 1)));
    cooldown = 1200
  } else if (headroom >= 7 && level < levels.length - 1) {
    setLevel(level + 1);
    cooldown = 1500
  }
}

function setLevel(next) {
  const changed = levels[level].name !== levels[next].name;
  level = next;
  low = level <= presets.low;
  lite = level <= presets.lite;
  resetSamples();
  if (changed) {
    lastChunk = null;
    lastSunX = probeX = Infinity
  }
  scene.fog.density = lite ? .004 : low ? .00248 : .0016;
  resize()
}

function resize() {
  const w = max(1, innerWidth), h = max(1, innerHeight);
  // Limit the long edge in portrait as well as landscape. The HUD stays at
  // CSS resolution, independently of the size of the 3D drawing buffer.
  const cap = flat ? 1024 : levels[level].width;
  // Keep the entire rotated 2D viewport inside the cached neighbourhood,
  // including the margin in which the car can travel without repainting.
  const scale = min(devicePixelRatio || 1, 1.35, cap / max(w,h),flat ? 620/hypot(w*.5,h*.56) : Infinity);
  const width = max(1,floor(w*scale)), height = max(1,floor(h*scale));
  if (flat) {
    $('flat').width = width;
    $('flat').height = height
  } else {
    if ($('game').width !== width || $('game').height !== height)
      renderer.setSize(width,height,false);
    camera.aspect = w/h;
    camera.fov=min(95,2*Math.atan(Math.tan(63*PI/360)/min(1,w/h))*180/PI);
    camera.updateProjectionMatrix()
  }
  invalidate()
}

const qualityButtons = document.querySelectorAll('[data-quality]');
function showQuality() {
  const active = flat ? '2d' : quality;
  for (const button of qualityButtons) {
    button.setAttribute('aria-pressed',String(button.dataset.quality===active));
    button.disabled = loading3D || unavailable && button.dataset.quality!=='2d'
  }
  $('qualityInfo').textContent = {
    auto: 'Adapts while you play · ' + levels[level].name,
    lite: 'Shorter views and simple shadows for slow devices',
    low: 'Reduced scenery and sky reflections',
    high: 'Full scenery, detailed shadows and live reflections',
    '2d': unavailable ? '3D unavailable · Top-down driving' : 'Top-down driving with no 3D rendering'
  }[active]
}

async function graphics(choice) {
  if (loading3D) return;
  if (choice!=='2d' && !ready3D) {
    if (!openGraphics()) {
      showQuality();
      return
    }
    loading3D=true;
    for (const button of qualityButtons) button.disabled=true;
    $('qualityInfo').textContent='Loading the 3D city…';
    try { await load3D() }
    catch {
      unavailable=true
    } finally {
      loading3D=false
    }
    if (unavailable) return showQuality();
    // Loading the detailed city adds parked cars and other obstacles.
    const spot=freeSpot(x,z,angle,false,carPassage);
    if (spot) { x=spot.x; z=spot.z; carPassage=spot.track || null }
    if (walker) {
      const step=freeSpot(walker.x,walker.z,walker.yaw,true,walker.track);
      if (step) Object.assign(walker,step,{track:step.track || null})
    }
    near=roadName(walker?.x ?? x,walker?.z ?? z,walker ? walker.track : carPassage)
  }
  quality=choice;
  flat=choice==='2d';
  try { localStorage.setItem(graphicsKey,choice) } catch {}
  applyGraphics()
}

function applyGraphics() {
  cooldown=0;
  $('flat').hidden=!flat;
  $('game').hidden=flat;
  document.body.classList.toggle('topDown',flat);
  if (flat) {
    if (ready3D) releaseSceneCache();
    resize()
  } else {
    flatTile=null;
    $('flat').width=$('flat').height=1;
    setLevel(presets[quality] ?? initialLevel)
  }
  updateControls();
  showQuality()
}
function releaseSceneCache() {
  clearQueue();
  activeCells.clear();
  evictCells(true);
  lastChunk=null;
  lastSunX=lastBayYaw=Infinity;
  shadowTarget?.dispose();
  bayTarget?.dispose();
  shadowTarget=bayTarget=null;
  sunUniforms.sunDepth.value=seaUniforms.mirror.value=null;
  resetProbe();
  reflectionTarget.dispose();
  renderer.renderLists.dispose()
}
for (const button of qualityButtons) button.onclick=()=>graphics(button.dataset.quality);
