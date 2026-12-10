// see.mjs <url-query> <out-name> [wait ms] : the page on the real GPU (an off-screen window), its frame rate and a picture
import { chromium } from "/home/pinback/booze-elroy-web/node_modules/playwright/index.mjs";
const [q = "?cavern", name = "see", wait = "12000"] = process.argv.slice(2), OUT = "/tmp/claude-1000/s/823331031093/scratchpad/";
const b = await chromium.launch({ headless: false, args: ["--use-gl=angle", "--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", "--window-position=-3000,-3000", "--window-size=1600,900"] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on("pageerror", (e) => console.log("ERR", e.message));
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () {}; });
await p.goto("http://localhost:5180/" + q + (q.includes("?") ? "&" : "?") + "full"); await p.waitForTimeout(3000); await p.keyboard.press("KeyL"); await p.waitForTimeout(+wait);
const fps = await p.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r((n / (performance.now() - t0) * 1000).toFixed(1)); }; requestAnimationFrame(f); }));
console.log("fps", fps); await p.screenshot({ path: OUT + name + ".png" }); await b.close();
