"""Repeatable local frame-time sample through several parts of the game."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

ROUTES = [
    ('Arriete', -667, -952, .09, 142),
    ('Virgen del Carmen', -498.4, -497, -.15, 119),
    ('Llano Amarillo', -504, -354, .067, 105),
    ('Centro', -676, -335, .06, 110),
    ('Bajo el puerto', -424, -60, -.63, 144),
]

SAMPLE = """async ([name,X,Z,yaw,distance,frames,quality])=>{
  mode='measuring';
  if(low!==quality) graphics(quality);
  x=X;z=Z;angle=camAngle=yaw;
  lastChunk=null;
  speed=steer=0;
  render();
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  for (let i=0;i<6;i++) await next();
  const dt=[],tris=[],cost=[];
  let prev=await next(), start=prev;
  for(let i=0;i<frames;i++) {
    x=X+distance*i/frames*sin(yaw);
    z=Z-distance*i/frames*cos(yaw);
    const t=performance.now();
    render();
    cost.push(performance.now()-t);
    tris.push(renderer.info.render.triangles);
    const now=await next();
    dt.push(now-prev);
    prev=now;
  }
  const stat=(l,q)=>Math.round(l.sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*q))]*10)/10;
  return {fps:Math.round(1000*frames/(prev-start)),p50:stat(dt,.5),p95:stat(dt,.95),longest:stat(dt,1),
          render95:stat(cost,.95),maxK:Math.round(stat(tris,1)/1000),textures:renderer.info.memory.textures,
          meshes:renderer.info.memory.geometries,draws:renderer.info.render.calls}
}"""

if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        p = browser.new_page(viewport={'width': 1366, 'height': 768})
        p.on('pageerror', lambda e: print(e, e.stack))
        p.on('console', lambda m: print(m.text[:400]) if m.type == 'error' else None)
        target = 'Algeciras Drive.html' if '--standalone' in sys.argv else 'index.html'
        if '--standalone' in sys.argv:
            p.context.set_offline(True)
        p.goto(Path(target).resolve().as_uri())
        p.wait_for_function("typeof renderer!=='undefined' && renderer.info.render.frame>0", timeout=60000)
        for low in [True, False]:
            for route in ROUTES[:3] if '--short' in sys.argv else ROUTES:
                data = p.evaluate(SAMPLE, [*route, 90 if '--short' in sys.argv else 180, low])
                print('Low' if low else 'High', route[0], data, flush=True)
        browser.close()
