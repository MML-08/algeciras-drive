"""Run with Python, Playwright and an installed Chrome."""
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
import sys
from playwright.sync_api import sync_playwright

with TemporaryDirectory() as isolated, sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width":1280,"height":720})
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    target = Path("index.html").resolve()
    if "--standalone" in sys.argv:
        target = Path(isolated) / "Algeciras Drive.html"
        shutil.copyfile("Algeciras Drive.html", target)
        page.context.set_offline(True)
        page.on("request", lambda r: errors.append(r.url[:100])
                if r.url != target.as_uri() and not r.url.startswith(("data:", "blob:")) else None)
    page.goto(target.as_uri())
    page.wait_for_function("typeof renderer !== 'undefined' && renderer.info.render.frame > 0")
    # Check the offline distant mesh and the deck on the land side of the
    # balustrade. The 6 m raster previously submerged part of the promenade.
    assert page.evaluate("""() => {
        const rock=panoramaLevels[1].attributes.position;
        let summit=0;
        for(let i=0;i<rock.count;i++) {
            if (rock.getX(i)>6750 && rock.getX(i)<10250 && Math.abs(rock.getZ(i))<3150)
              summit=Math.max(summit,rock.getY(i))
        }
        for(const z of [-960,-990,-1010,-1050,-1090,-1140,-1180,-1230]){
            const x=promenadeAxis(z), shore=wallLine(z);
            if(Math.abs(elevation(x,z)-elevation(x+11,z))>.18 ||
               !resolveMove(x+9,z,0,true) || resolveMove(shore+2,z,0,true)) return false
        }
        return summit>423 && summit<427 && horizon.geometry===panoramaLevels[1] &&
               cityOutline.geometry.index.count>25000 && orthophoto.image.width===2181
    }""")
    assert page.evaluate("near.s.name.includes('Arriete') && !parkedCars.some(c=>c.x < -670 && c.z < -900 && c.z > -1260 && c.x > -713)")
    assert page.evaluate("""() => {
        if (seafrontNorth===seafrontSouth || crossings.length<300) return false;
        const row = parkedCars.filter(c=>c.z < -524 && c.z > -665 && c.x < -482 && c.x > -590);
        const east = row.filter(c=>nearest(c.x,c.z).s.route===seafrontNorth);
        const west = row.filter(c=>nearest(c.x,c.z).s.route===seafrontSouth);
        return east.length>15 && west.length>15 &&
          row.every(c=>nearest(c.x,c.z).dist>6.8) &&
          [seafrontNorth,seafrontSouth].every(r=>r.oneWay && r.lanes===2 &&
            r.parts.every((s,i)=>i===0 || Math.abs(s.start-r.parts[i-1].start-r.parts[i-1].d)<1e-6));
    }""")
    page.evaluate("spawn(-504,-354,.06); render()")
    # Check the three shared vehicle models and their street-level placement.
    assert page.evaluate("""() => {
        const models=new Set();
        for(const chunk of chunks.values()) for(const vehicle of chunk.children){
            if(!vehicle.isInstancedMesh) continue;
            const matrix=new THREE.Matrix4();
            for(let i=0;i<vehicle.count;i++){
                vehicle.getMatrixAt(i,matrix);
                const [x,y,z]=matrix.elements.slice(12,15);
                if(Math.abs(y-elevation(x,z))>.04) return false;
            }
            models.add(vehicle.geometry);
        }
        return models.size>=3
    }""")
    page.evaluate("spawn(); render()")
    # Free flight must stream scenery independently and leave the car in place.
    parked = page.evaluate("[x,z,angle,view]")
    page.keyboard.press("f")
    page.wait_for_function("mode==='flight' && !car.visible && !$('flightHelp').hidden")
    page.keyboard.press("1")
    page.wait_for_function("camera.position.x===-1008 && lastChunk===key(-1008,-832)")
    eye = page.evaluate("camera.position.y")
    page.keyboard.down("e")
    page.wait_for_function("camera.position.y > " + str(eye + .5))
    page.keyboard.up("e")
    page.keyboard.down("w")
    page.wait_for_function("camera.position.z < -833")
    page.keyboard.up("w")
    page.mouse.move(400, 350)
    page.mouse.down()
    page.mouse.move(475, 390)
    page.mouse.up()
    page.wait_for_function("camera.rotation.y < .1 && camera.rotation.x < -.4")
    page.keyboard.press("h")
    assert page.evaluate("$('flightHelp').hidden && !car.visible")
    page.keyboard.press("f")
    page.wait_for_function("!mode && car.visible && lastChunk===key(x,z)")
    assert page.evaluate("[x,z,angle,view]") == parked
    page.keyboard.press("Escape")
    page.click("#quality")
    page.click("#resume")
    page.wait_for_function("low && !mode && horizon.geometry===panoramaLevels[0] && !bayTarget")
    page.keyboard.down("w")
    page.wait_for_function("speed > 4")
    print("Moving FPS (Low)",page.evaluate("""async () => {
        let start=performance.now(), n=0, active=true;
        function count(){if(active){n++; requestAnimationFrame(count)}}
        requestAnimationFrame(count);
        await new Promise(resolve=>setTimeout(resolve,3000));
        active=false;
        return Math.round(1000*n/(performance.now()-start))
    }"""))
    page.keyboard.up("w")
    assert page.evaluate("z < -1060")
    page.keyboard.down("a")
    page.wait_for_function("angle < -.1")
    page.keyboard.up("a")
    page.keyboard.down("Space")
    page.wait_for_function("speed===0")
    page.keyboard.up("Space")
    page.keyboard.down("s")
    page.wait_for_function("speed < -1")
    page.keyboard.up("s")
    page.keyboard.press("r")
    assert page.evaluate("speed===0 && near.dist < .01")
    for i in range(page.locator("#places button").count()):
        page.keyboard.press("m")
        page.locator("#places button").nth(i).click()
        page.wait_for_function("!mode && lastChunk===key(x,z) && !queue.length")
        assert page.evaluate("near.dist<2.1 && renderer.info.render.triangles>1000")
    # Click into open terrain, zoom around the cursor, drive without any
    # nearby road and use the recovery control.
    page.keyboard.press("m")
    bounds=page.locator("#big").bounding_box()
    X=bounds["x"]+bounds["width"]*(.5+(-6000+3800)*.058/900)
    Z=bounds["y"]+bounds["height"]*(.5+(1000-1800)*.058/900)
    page.mouse.move(X,Z)
    page.mouse.wheel(0,-120)
    page.wait_for_function("atlasView.scale > .058")
    page.mouse.click(X,Z)
    page.wait_for_function("!document.getElementById('target').hidden")
    assert "Altitud" in page.locator("#mapHint").inner_text()
    assert page.evaluate("mode==='map'")
    # Dragging pans the atlas without choosing a new destination.
    view = page.evaluate("atlasView.x")
    page.mouse.move(X,Z); page.mouse.down(); page.mouse.move(X+60,Z+40,steps=5); page.mouse.up()
    assert page.evaluate(f"atlasView.x < {view} && mode==='map'")
    page.click("#go")
    page.wait_for_function("!mode && lastChunk===key(x,z)")
    assert page.evaluate("!near && insideTown(x,z) && elevation(x,z)>200")
    assert page.is_visible("#toast")
    before = page.evaluate("[x,z]")
    mini = page.locator("#mini").bounding_box()
    page.mouse.click(mini["x"]+mini["width"]*.5, mini["y"]+mini["height"]*.4, button="right")
    assert page.evaluate("([X,Z]) => Math.abs(Math.hypot(x-X,z-Z)-40)<4 && !mode && speed===0",before)
    assert page.evaluate("""() => {
        const X=x,Z=z;
        angle=Math.PI/2;keys.w=true;
        for(let i=0;i<270;i++)drive(1/90);
        keys.w=false;
        return hypot(x-X,z-Z)>12 && insideTown(x,z)
    }""")
    page.keyboard.press("r")
    assert page.evaluate("near.dist<1 && speed===0")
    checks=page.evaluate("""() => {
      const results=[];
      for(const [X,Z,a] of [[-300,3720,1.56],[-803,-510,2.7],[-645,-145,0],[-485,-280,1.57]]){
        let start=freeSpot(X,Z,a);
        if(!start)return false;
        x=start.x;z=start.z;angle=a;speed=0;keys.w=true;
        for(let i=0;i<110;i++)drive(1/90);
        keys.w=false;
        results.push(hypot(x-start.x,z-start.z)>2 && insideTown(x,z))
      }
      // A street can be exited, but the fountain, bay and municipal edge are solid.
      spawn(-508,-288,Math.PI/2);keys.w=true;
      for(let i=0;i<175;i++)drive(1/90);
      keys.w=false;
      return results.every(Boolean) && x>-500 && !freeSpot(3000,0,0) &&
        !resolveMove(-654,-129,0,true) && !resolveMove(-500,-1200,0,true)
    }""")
    assert checks
    # Confirm that the mesh, car and longitudinal acceleration share the DEM.
    result = page.evaluate("""() => {
        const [name,X,Z,a]=places[2];
        spawn(X,Z,a); render();
        const hill=elevation(x,z),grade=slope(x,z,a),pitch=car.rotation.x;
        const coast=elevation(-660,-1050),plaza=elevation(-623,-140);
        const patch=chunks.get(chunkKey(key(x,z),true)).children[0];
        const ray=new THREE.Raycaster(new THREE.Vector3(x,1000,z),new THREE.Vector3(0,-1,0));
        const surface=ray.intersectObject(patch)[0].point.y;
        speed=10;drive(.01);const uphill=speed;
        spawn(X,Z,a+Math.PI);speed=10;drive(.01);const downhill=speed;
        return {hill,grade,pitch,coast,plaza,surface,uphill,downhill}
    }""")
    print("Terrain", result)
    assert 2 < result["coast"] < 6 and 14 < result["plaza"] < 20
    assert 42 < result["hill"] < 60 and result["grade"] > .02
    assert abs(result["hill"] - result["surface"]) < .005
    assert result["pitch"] > 0 and result["uphill"] < result["downhill"]
    page.keyboard.press("c")
    page.keyboard.press("v")
    assert page.evaluate("view===1 && sound")
    page.keyboard.press("Escape")
    assert page.is_visible("#menu")
    assert not errors, errors
    print("All checks passed.")
    browser.close()
