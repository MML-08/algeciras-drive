"""Run with Python, Playwright and an installed Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width":1280,"height":720})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(Path("index.html").resolve().as_uri())
    page.wait_for_function("renderer.info.render.frame > 0")
    page.keyboard.press("Escape")
    page.click("#quality")
    page.click("#resume")
    assert page.evaluate("low && !mode")
    page.keyboard.down("w")
    page.wait_for_function("speed > 4")
    print("Moving FPS (Low)",page.evaluate("""async () => {
        let start=performance.now(), n=renderer.info.render.frame;
        await new Promise(resolve=>setTimeout(resolve,3000));
        return Math.round(1000*(renderer.info.render.frame-n)/(performance.now()-start))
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
    for i in range(8):
        page.keyboard.press("m")
        page.locator("#places button").nth(i).click()
        page.wait_for_function("!mode && lastChunk===key(x,z) && !queue.length")
        assert page.evaluate("near.dist<2.1 && renderer.info.render.triangles>1000")
    page.keyboard.press("c")
    page.keyboard.press("v")
    assert page.evaluate("view===1 && sound")
    page.keyboard.press("Escape")
    assert page.is_visible("#menu")
    assert not errors, errors
    print("All checks passed.")
    browser.close()
