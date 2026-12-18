"""Repeatable local frame-time sample through several parts of the game."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from serve import ROOT, serve

ROUTES = [
    ('Arriete', -667, -952, .09, 142),
    ('Virgen del Carmen', -498.4, -497, -.15, 119),
    ('Llano Amarillo', -504, -354, .067, 105),
    ('Centro', -676, -335, .06, 110),
    ('Bajo el puerto', -424, -60, -.63, 144),
]

SAMPLE = """async ([name,X,Z,yaw,distance,frames,preset,baseline])=>{
  mode='measuring';
  if(baseline) {
    if(low!==(preset==='low')) graphics(preset==='low')
  } else if(quality!==preset) await graphics(preset);
  x=X;z=Z;angle=camAngle=yaw;
  lastChunk=null;
  speed=steer=0;
  render();
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  while (queue.length || (!low && face<6)) {
    await next();
    render()
  }
  for (let i=0;i<6;i++) await next();
  const dt=[],tris=[],cost=[],draws=[];
  let prev=await next(), start=prev;
  for(let i=0;i<frames;i++) {
    x=X+distance*i/frames*sin(yaw);
    z=Z-distance*i/frames*cos(yaw);
    const t=performance.now();
    render();
    cost.push(performance.now()-t);
    tris.push(renderer.info.render.triangles);
    draws.push(renderer.info.render.calls);
    const now=await next();
    dt.push(now-prev);
    prev=now;
  }
  const stat=(l,q)=>Math.round(l.sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*q))]*10)/10;
  return {fps:Math.round(1000*frames/(prev-start)),p50:stat(dt,.5),p95:stat(dt,.95),longest:stat(dt,1),
          render95:stat(cost,.95),maxK:Math.round(stat(tris,1)/1000),textures:renderer.info.memory.textures,
          meshes:renderer.info.memory.geometries,draws:stat(draws,.5)}
}"""

if __name__ == '__main__':
    with serve() as url, sync_playwright() as pw:
        flags = ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] if '--software' in sys.argv else []
        browser = pw.chromium.launch(channel='chrome',args=flags)
        p = browser.new_page(viewport={'width': 1366, 'height': 768})
        p.on('pageerror', lambda e: print(e, e.stack))
        p.on('console', lambda m: print(m.text[:400]) if m.type == 'error' else None)
        baseline = '--baseline' in sys.argv
        if baseline:
            target = Path(sys.argv[sys.argv.index('--baseline')+1]).resolve().as_uri()
        elif '--standalone' in sys.argv:
            target = (ROOT / 'dist' / 'Algeciras Drive.html').as_uri()
            p.context.set_offline(True)
        else:
            target = url
        p.goto(target + '?debug')
        p.wait_for_function("""typeof renderer!=='undefined' && renderer.info.render.frame>0 &&
                             !document.getElementById('intro')""", timeout=60000)
        presets = ['low','high'] if baseline else ['lite','low','high']
        if '--quality' in sys.argv:
            presets = [sys.argv[sys.argv.index('--quality')+1]]
        for preset in presets:
            for route in ROUTES[:3] if '--short' in sys.argv else ROUTES:
                data = p.evaluate(SAMPLE, [*route, 90 if '--short' in sys.argv else 180, preset, baseline])
                print(preset.title(), route[0], data, flush=True)
        browser.close()
