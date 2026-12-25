// End-to-end: "in normal mode, use all the screen space, otherwise scroll" (the owner, 2026-12-25): with the CRT off a maze bigger than
// the arcade's screen shows whole (render.js pickView); the other looks, narrow windows and every menu keep the 224x288
import { chromium } from "playwright";
let bad = 0; const check = (ok, what) => { console.log((ok ? "PASS " : "FAIL ") + what); if (!ok) bad++; };
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
async function open(width, height) {
  const p = await b.newPage({ viewport: { width, height } }); p.on("pageerror", (e) => check(false, "page error: " + e.message));
  await p.goto(new URL("../public/index.html", import.meta.url).href); await p.waitForFunction(() => window.__core && window.__core.g.scene);
  const play = async (cfg, want = 224) => { // (want: how wide the picture should become; given a while, a busy machine draws slowly)
    await p.evaluate((c) => { const k = window.__core; Object.assign(k.g.config, { proMode: true, ghostCount: 4, crtEffect: false }, c); k.g.autoplay = false; k.setScene("game"); }, cfg);
    await p.waitForTimeout(400); await p.waitForFunction((w) => window.__R.view().w === w, want, { timeout: 8000 }).catch(() => {});
    return p.evaluate(() => { const v = window.__R.view(), cv = window.__R.screen, r = document.querySelector("canvas").getBoundingClientRect(); return { w: v.w, h: v.h, same: cv.width === v.w && cv.height === v.h, fits: r.width <= innerWidth + 1 && r.height <= innerHeight + 1 }; });
  };
  return { p, play };
}
{
  const { p, play } = await open(1280, 720);
  let v = await play({ mazepack: "2027" }, 352); check(v.w === 352 && v.h === 288 && v.same && v.fits, "normal look: the whole of 2027: " + JSON.stringify(v));
  v = await play({ mazepack: "junior" }, 432); check(v.w === 432 && v.h === 288 && v.same && v.fits, "and a Junior maze: " + JSON.stringify(v));
  v = await play({ mazepack: "pac" }); check(v.w === 224 && v.h === 288 && v.same, "the arcade's maze as ever");
  v = await play({ mazepack: "2027", crtEffect: true }); check(v.w === 224 && v.h === 288 && v.same, "CRT: it scrolls");
  await play({ mazepack: "2027" }, 352); await p.evaluate(() => window.__core.setScene("options")); await p.waitForTimeout(300);
  check(await p.evaluate(() => window.__R.screen.width === 224), "a menu: the arcade's size again");
  // a click still lands on the row it's on
  const at = await p.evaluate(() => { const c = [...document.querySelectorAll("canvas")].map((x) => x.getBoundingClientRect()).find((r) => Math.abs(r.width / r.height - 224 / 288) < 0.02); return c && { x: c.left + c.width * 150 / 224, y: c.top + c.height * 100 / 288 }; });
  if (at) { await p.mouse.move(at.x, at.y); await p.waitForTimeout(100); check(await p.evaluate(() => window.__core.optMenu[window.__core.optMenu.selectedItem - 1].key === "startingLives"), "the mouse picks the right row after it"); } else check(false, "the game's canvas has the arcade's shape on a menu");
}
{
  const { play } = await open(390, 760);
  const v = await play({ mazepack: "2027" }); check(v.w === 224 && v.fits, "an upright phone: too narrow to show it whole, so it scrolls: " + JSON.stringify(v));
}
await b.close(); console.log(bad ? "wide FAILED" : "wide ok"); process.exit(bad ? 1 : 0);
