"""After ./build.sh, run python case_test.py with Playwright and Chromium."""
import json
import shutil
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

# Use the shipped app with a deterministic save with two adjacent cases.
seed = subprocess.check_output(["node", "-e", """
const mod = {exports:{}};
const code = require("esbuild").buildSync({
  entryPoints:["sim.js"],bundle:true,platform:"node",write:false
}).outputFiles[0].text;
new Function("module",code)(mod);
const s=mod.exports.world(0,"solo",2);
Object.assign(mod.exports.join(s,"local"),{x:35,z:6,a:0,pitch:.7});
s.bots=[];
s.items=[{kind:"gun",gun:{k:1,n:5}},{kind:"armor",points:2},{kind:"ammo",caliber:1},{kind:"ammo",caliber:1}].map(v=>({x:35,z:5,f:0,caseId:500,uid:++s.seq,...v}));
s.items.push({x:35,z:4.7,f:0,uid:++s.seq,kind:"armor",points:5});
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
    page.evaluate("document.querySelector('#resume').click();advance(3)")
    def tap(sel):
        p=page.locator(sel).first.bounding_box()
        assert p,(sel,errors)
        page.touchscreen.tap(p["x"]+p["width"]*.5,p["y"]+p["height"]*.5)
        page.evaluate("advance(2)")
    print(page.locator("#use").get_attribute("data-action"),errors)
    tap("#use")
    for n in range(4,0,-1):
        assert page.locator("#ground button").count()==n,(n,errors)
        print(page.locator("#groundName").inner_text())
        tap("#ground button")
        tap("#inspect")
        if n==4:
            tap("#closeBag")
            assert page.locator("#use").get_attribute("data-action")=="case500"
            tap("#use")
    assert page.locator("#inventory").is_hidden()
    tap("#use")
    assert page.locator("#ground button").count()==1
    assert not errors,errors
    print("Caisse tactile, retour, dernier retrait et armure isolée OK")
