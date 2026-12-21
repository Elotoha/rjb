"""After ./build.sh, run python radar_test.py with Playwright and Chromium."""
import json
import shutil
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

# Use the shipped app with a deterministic save in the Café.
seed = subprocess.check_output(["node", "-e", """
const mod = {exports:{}};
const code = require("esbuild").buildSync({
  entryPoints:["sim.js"],bundle:true,platform:"node",write:false
}).outputFiles[0].text;
new Function("module",code)(mod);
const s=mod.exports.world(0,"solo",2);
Object.assign(mod.exports.join(s,"local"),{x:-24,z:7,a:-.8});
s.fragments=["v0","v1"];
for(const b of s.bots) if(s.fragments.includes(b.id)||b.escort==="v0"){
  b.hp=0;
  delete b.weapon;
}
for(const [i,k] of [8,2,3,2,3,2,3].entries())
  s.items.push({uid:++s.seq,kind:"gun",gun:{k,n:1},f:0,x:-24+i*.15,z:7});
console.log(JSON.stringify({state:s,marks:[],lamp:false}));
"""], text=True)

assets = Path("build/assets")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("https://game.test/**", lambda route: route.fulfill(
        path=assets / route.request.url.split("/")[-1]))
    page.add_init_script("""
        window.requestAnimationFrame = f => window.nextFrame = f;
        window.advance = n => {
          let t = performance.now() + 100;
          while (n--) {
            const frame = window.nextFrame;
            window.nextFrame = null;
            frame(t);
            t += 51;
          }
        };
        // Exercise the render pipeline without rasterizing the entire village.
        for (const name of ["drawArrays","drawElements","drawElementsInstanced","drawArraysInstanced"])
          WebGL2RenderingContext.prototype[name] = () => {};
    """)
    page.goto("https://game.test/index.html")
    page.evaluate("seed => {advance(1); localStorage.veille3 = seed}", seed)
    page.evaluate("""() => {
        document.querySelector('#resume').click();
        advance(1);
        document.querySelector('#use').click();
        advance(1);
    }""")
    assert "Radar" in page.locator("#swap").inner_text()
    touch = page.context.new_cdp_session(page)

    def forward():
        touch.send("Input.dispatchTouchEvent", {
            "type": "touchStart", "touchPoints": [{"x": 120, "y": 249}]
        })

    forward()
    page.evaluate("""() => {
        const c = document.querySelector('#map').getContext('2d');
        const clear = c.clearRect;
        c.clearRect = function() {
            c.clearRect = clear;
            throw new Error('test interruption');
        };
        try { advance(1); } catch(e) { if(e.message !== 'test interruption') throw e; }
        if(c.clearRect !== clear) throw Error('fault injection missed');
        advance(3);
    }""")
    touch.send("Input.dispatchTouchEvent", {"type": "touchCancel", "touchPoints": []})
    page.evaluate("""() => {
        for(const id of ['map','map','bag','closeBag','swap'])
            document.getElementById(id).click();
        advance(1);
    }""")
    assert "Pistolet" in page.locator("#swap").inner_text()
    forward()
    page.evaluate("advance(6); document.querySelector('#pause').click()")
    saved = json.loads(page.evaluate("localStorage.veille3"))["state"]
    player = saved["players"]["local"]
    assert player["moving"] and player["x"] < -24.8
    assert len(saved["fragments"]) == 2 and player["inventory"][1]["k"] == 8
    assert not errors, errors
    print("Radar, reprise du rendu et déplacement tactile OK")
