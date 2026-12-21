"""Measure geometry submitted by a local instrumented build, without changing the APK."""
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

SCENES = [
    ("Départ", 0, 0, 11.44, 0, 0, False),
    ("Place", 0, 0, -15, -.31, .07, False),
    ("Rue basse", 0, 17, 10, 0, .03, False),
    ("Monastère", 0, 0, -51, 0, .1, True),
    ("Maintenance", 1, 0, -9, 0, .03, True),
    ("Vivarium", 5, 0, -91, 3.14, .06, True),
    ("Complexe", 7, 0, -135, 0, 0, True),
    ("Hospice", 0, -26, -54, 0, .1, True),
]
PROBE = """
renderer.info.autoReset = false;
window.bench = ([f,x,z,a,pit,lit]) => {
  Object.assign(self(), {x,z,f,shield:480});
  state.doors.fill(0);
  yaw=a; pitch=pit; drawAt=-10; dread.lit=lit; prefs.graphics=2;
  let calls=0, triangles=0;
  for(let i=0;i<6;i++) {
    renderer.info.reset();
    frame(previous+20);
    if(i>=2) {
      calls+=renderer.info.render.calls;
      triangles+=renderer.info.render.triangles;
    }
  }
  return [calls/4,triangles/4];
}
"""
source = Path("game.js").read_text()
tick = "simulate(state, { local: input }, dt);"
assert source.count(tick) == 1
script = subprocess.run(
    ["node_modules/.bin/esbuild", "--bundle", "--loader:.ogg=binary"],
    input=source.replace(tick, "state.t += dt;") + PROBE,
    capture_output=True, text=True, check=True
).stdout
origin = "http://127.0.0.1:4299/"
files = {"": Path("index.html").read_bytes(), "game.js": script.encode()}
for name in ("the_glass_corridor.mp3", "la_regle_du_silence.mp3"):
    files[name] = (Path("sound") / name).read_bytes()


def serve(route):
    key = route.request.url.removeprefix(origin)
    mime = ("audio/mpeg" if key.endswith(".mp3") else
            "text/javascript" if key.endswith(".js") else "text/html")
    route.fulfill(body=files.get(key, b""), content_type=mime)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True)
    page.route("**/*", serve)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.add_init_script("""
        window.requestAnimationFrame = f => window.fn = f;
        let seed=312;
        Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
    """)
    page.goto(origin)
    page.evaluate("fn(performance.now()+100)")
    page.evaluate("document.getElementById('go').click()")
    print("Scene / calls / triangles")
    for title, *args in SCENES:
        print(title, *page.evaluate("args => bench(args)", args), flush=True)
    assert not errors, errors
    browser.close()
