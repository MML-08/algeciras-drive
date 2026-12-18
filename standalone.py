"""Build the portable offline HTML from local assets, using only Python stdlib."""
import base64
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8-sig")


def script(name, attrs=""):
    # Keep script bodies separate to preserve classic script global bindings.
    code = read(name)
    if "</script" in code.lower():
        raise ValueError(f"Unescaped closing script tag in {name}")
    return f"<script{attrs}>\n{code}\n</script>"


def build():
    html = read("index.html")
    for font in ("barlow.ttf", "display.ttf"):
        data = base64.b64encode((ROOT / font).read_bytes()).decode("ascii")
        html = html.replace(f"url({font})", f"url(data:font/ttf;base64,{data})")
    for name, mime in (("tour.jpg", "image/jpeg"), ("tour.mp4", "video/mp4")):
        data = base64.b64encode((ROOT / name).read_bytes()).decode("ascii")
        html = html.replace(f'"{name}"', f'"data:{mime};base64,{data}"')
    loader = read("terrain.js")
    modules = re.findall(r"'([\w.-]+\.js)'", loader)
    if not modules or modules[-1] != "game.js":
        raise ValueError("Check terrain.js module list")
    delayed = "".join(script(name, f' type="text/plain" id="bundle-{name}"') for name in modules)
    licenses = "\n".join(read(name) for name in ("THREE-LICENSE.txt", "OFL.txt", "README.md"))
    html = html.replace('<script src="terrain.js">', delayed + '<script src="terrain.js">')
    html = re.sub(r'<script src="([^"]+)"></script>', lambda m: script(m[1]), html)
    html = html.replace("</body></html>", '<script type="text/plain" id="licenses">\n' +
                        licenses + "\n</script></body></html>")
    output = ROOT / "Algeciras Drive.html"
    output.write_text(html, encoding="utf-8", newline="\n")
    print(output, output.stat().st_size, "bytes")


if __name__ == "__main__":
    build()
