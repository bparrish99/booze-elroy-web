// End-to-end: ?panel, the whole game on the glass panel of Pluto's beach (inside a frame): the site's own settings and login, its
// background kept apart (none to start), no door to Pluto, the site's volume untouched.
//   node tests/panel.e2e.mjs
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { startDev } from "../tools/dev-server.mjs";

const blobsDir = mkdtempSync(join(tmpdir(), "booze-panel-e2e-"));
const dev = await startDev({ port: 0, blobsDir, password: "pw", quiet: true });
const check = (ok, msg) => { console.log((ok ? "PASS " : "FAIL ") + msg); if (!ok) process.exitCode = 1; };
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const ctx = await b.newContext({ viewport: { width: 600, height: 700 } }), own = { background: "ocean", mazeColor: 12, crtEffect: "vector", startingLives: 1 };
  const site = await ctx.newPage(); await site.goto(dev.url + "/robots.txt");
  await site.evaluate((o) => { localStorage.setItem("booze-elroy-options", JSON.stringify(o)); localStorage.setItem("booze-elroy-volume", "15"); }, own);
  const saved = () => site.evaluate(() => JSON.parse(localStorage.getItem("booze-elroy-options")));
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  const open = async (q = "?panel") => {
    await p.goto(dev.url + "/robots.txt");
    await p.evaluate((u) => { document.body.innerHTML = `<iframe id="m" src="${u}" style="width:500px;height:640px;border:0"></iframe>`; }, dev.url + "/" + q);
    await p.waitForFunction(() => { const w = document.getElementById("m").contentWindow; return w && w.__core && w.__core.g.scene; }, null, { timeout: 20000 });
  };
  const fr = () => p.frame({ url: /panel/ });
  const cfg = () => fr().evaluate(() => { const c = window.__core.g.config; return { background: c.background, mazeColor: c.mazeColor, crtEffect: c.crtEffect, startingLives: c.startingLives }; });
  await open();
  let c = await cfg();
  check(c.background === "none" && c.crtEffect === false, `nothing behind the game to start, plain: ${JSON.stringify(c)}`);
  check(c.mazeColor === 12 && c.startingLives === 1, "the player's maze style and settings come through");
  await p.click("#m", { position: { x: 5, y: 600 } }); await fr().evaluate(() => window.__core.setScene("options"));
  await p.keyboard.press("c"); await p.keyboard.press("="); await p.keyboard.press("]"); await p.waitForTimeout(300);
  c = await cfg(); let s = await saved();
  check(c.background === "stars" && c.mazeColor === 13 && c.crtEffect === false, `its own style keys work, C doesn't: ${JSON.stringify(c)}`);
  check(s.background === "ocean" && s.crtEffect === "vector" && s.mazeColor === 13, `the site keeps its background and look: ${JSON.stringify(s)}`);
  await open(); c = await cfg(); check(c.background === "stars", "the panel remembers its own background");
  // from the umbrella (?panel=site): one background for both
  await site.evaluate(() => localStorage.setItem("booze-elroy-panel-background", "stars"));
  await open("?panel=site"); c = await cfg(); check(c.background === "ocean" && c.crtEffect === false, "from the umbrella: the site's background, plain");
  await p.click("#m", { position: { x: 5, y: 600 } }); await fr().evaluate(() => window.__core.setScene("options")); await p.keyboard.press("="); await p.waitForTimeout(300);
  c = await cfg(); s = await saved(); check(c.background !== "ocean" && s.background === c.background && s.crtEffect === "vector", `changed there, changed on the site: ${s.background}`);
  await open();
  // the account: made here, known to the site
  await fr().evaluate(() => window.__core.setScene("options"));
  const box = await fr().evaluate(() => { const B = window.__R.accountBox(), r = document.getElementById("screen").getBoundingClientRect(); return B && { x: r.left + (B.x0 + B.x1) / 448 * r.width, y: r.top + (B.y0 + B.y1) / 576 * r.height }; });
  check(!!box, "the login corner is there"); await p.waitForTimeout(300);
  const off = await p.locator("#m").boundingBox(); await p.mouse.click(off.x + box.x, off.y + box.y); await p.waitForTimeout(300);
  check(await fr().evaluate(() => !!document.querySelector("#account[open]")), "login opens its dialog"); await p.keyboard.press("Escape");
  // Pluto behind the title: no door there
  await fr().evaluate(() => { const k = window.__core; k.g.config.background = "pluto"; k.applyLooks("background"); k.setScene("attract"); }); await p.waitForTimeout(6500);
  check(await fr().evaluate(() => window.__core.g.scene.name === "attract" && !window.__R.creditsLinks().some((l) => l.mouse)), "no door to Pluto on Pluto");
  check(await site.evaluate(() => localStorage.getItem("booze-elroy-volume")) === "15", "the site's saved volume untouched");
  check(!errs.length, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
} finally { await b.close(); await dev.stop(); rmSync(blobsDir, { recursive: true, force: true }); }
