from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import sys
from serve import serve
with serve() as url, sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(viewport={'width':1366,'height':768})
 p.on('pageerror',lambda e:print(e,e.stack));p.on('console',lambda msg:print(msg.text[:600]))
 p.goto((Path(sys.argv[1]).resolve().as_uri() if len(sys.argv)>1 else url)+'?debug')
 p.wait_for_function("typeof renderer!=='undefined' && renderer.info.render.frame>0",timeout=40000)

 import json,os
 shots=json.loads(os.getenv('SHOTS')) if os.getenv('SHOTS') else [[-496,-461,-.23,-.23],[-513,-591,-.13,-.13],[-596,-801,-.67,-.55],[-667,-841,-1.12,-1.12],[-504,-354,.06,1.5],[-508,-258.7,.06,.06]]
 if os.getenv('EXTRA'):print(p.evaluate(os.getenv('EXTRA')))
 if os.getenv('LOOK'):p.add_style_tag(content='body>*:not(#game){display:none!important}')
 img=Image.new('RGB',(1280,1080))
 for i,coords in enumerate(shots):
  if os.getenv('LOOK'):
   print(p.evaluate('([X,Z,Y,x0,z0,y0])=>{x=X;z=Z;lastChunk=null;mode="photo";render();car.visible=false;camera.position.set(X,elevation(X,Z)+Y,Z);camera.lookAt(x0,elevation(x0,z0)+y0,z0);sky.position.copy(camera.position);renderer.render(scene,camera);car.visible=true;return [x,z,renderer.info.render.triangles]}',coords))
  else:print(p.evaluate('([X,Z,a,yaw,cam])=>{view=cam??view;spawn(X,Z,a);if(X===-490||X===-430){x=X;z=Z}camAngle=yaw??angle;render();hud();render();mode="photo";return [x,z,renderer.info.render.triangles]}',coords))
  p.screenshot(path=f'v{i}.jpg',quality=94)
  img.paste(Image.open(f'v{i}.jpg').resize((640,360)),(i%2*640,i//2*360))
 img.save('vt.jpg',quality=94)

