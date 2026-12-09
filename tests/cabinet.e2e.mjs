// End-to-end: ?cabinet, the page as the screen of Pluto's BOOZE ELROY machines: one look (no background, the default maze style, plain),
// no changing it, and the player's own saved looks untouched.
//   node tests/cabinet.e2e.mjs
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { startDev } from "../tools/dev-server.mjs";

const blobsDir = mkdtempSync(join(tmpdir(), "booze-cabinet-e2e-"));
const dev = await startDev({ port: 0, blobsDir, password: "pw", quiet: true });
const check = (ok, msg) => { console.log((ok ? "PASS " : "FAIL ") + msg); if (!ok) process.exitCode = 1; };
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const ctx = await b.newContext({ viewport: { width: 600, height: 700 } }), own = { background: "ocean", mazeColor: 12, crtEffect: "vector", proMode: true, startingLives: 1 };
  const site = await ctx.newPage(); await site.goto(dev.url + "/"); await site.evaluate((o) => { localStorage.setItem("booze-elroy-options", JSON.stringify(o)); localStorage.setItem("booze-elroy-volume", "15"); localStorage.setItem("booze-elroy-muted", "1"); }, own);
  const saved = () => site.evaluate(() => JSON.parse(localStorage.getItem("booze-elroy-options")));
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(dev.url + "/robots.txt"); // (a page of the same site holding the machine)
  await p.evaluate((u) => { document.body.innerHTML = `<iframe id="m" src="${u}/?cabinet" style="width:500px;height:640px;border:0"></iframe>`; }, dev.url);
  const fr = () => p.frame({ url: /cabinet/ });
  await p.waitForFunction(() => { const w = document.getElementById("m").contentWindow; return w && w.__core && w.__core.g.scene; }, null, { timeout: 20000 });
  const cfg = () => fr().evaluate(() => { const c = window.__core.g.config; return { background: c.background, mazeColor: c.mazeColor, crtEffect: c.crtEffect, proMode: c.proMode, startingLives: c.startingLives }; });
  check(!(await fr().evaluate(() => document.getElementById("mute").classList.contains("muted"))), "the site's mute doesn't carry into the machine");
  let c = await cfg();
  check(c.background === "none" && c.mazeColor === 99 && c.crtEffect === false, `locked look: ${JSON.stringify(c)}`);
  check(c.proMode === true && c.startingLives === 1, "the player's other settings come through");
  await p.click("#m"); for (const k of ["c", "[", "]", "-", "="]) await p.keyboard.press(k); await p.waitForTimeout(300);
  c = await cfg(); check(c.background === "none" && c.mazeColor === 99 && c.crtEffect === false, "C, [ ], - = change nothing");
  await fr().evaluate(() => { const c = window.__core; c.g.config.startingLives = 5; localStorage.setItem("booze-elroy-options", JSON.stringify(c.g.config)); });
  const s = await saved();
  check(s.background === "ocean" && s.mazeColor === 12 && s.crtEffect === "vector", `the player's saved looks untouched: ${JSON.stringify(s)}`);
  check(s.startingLives === 5, "other settings still save");
  // the site itself, not framed: no lock
  const top = await ctx.newPage(); await top.goto(dev.url + "/?cabinet"); await top.waitForFunction(() => window.__core && window.__core.g.scene, null, { timeout: 20000 });
  check(await top.evaluate(() => window.__core.g.config.background) === "ocean", "?cabinet outside a frame does nothing");
  await fr().evaluate(() => window.__core.setScene("game")); await p.keyboard.press("m"); await p.waitForTimeout(200);
  check(await site.evaluate(() => localStorage.getItem("booze-elroy-volume") + "/" + localStorage.getItem("booze-elroy-muted")) === "15/1", "the site's saved volume and mute untouched");
  check(!errs.length, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
} finally { await b.close(); await dev.stop(); rmSync(blobsDir, { recursive: true, force: true }); }
