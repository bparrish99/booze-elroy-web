// End-to-end: the game's speed (the keypad's - / +): the keys, how fast it really runs, and that a slowed game stays off the boards.
//   node tests/speed.e2e.mjs
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { startDev } from "../tools/dev-server.mjs";

const blobsDir = mkdtempSync(join(tmpdir(), "booze-speed-e2e-"));
const dev = await startDev({ port: 0, blobsDir, password: "pw", quiet: true });
const check = (ok, msg) => { console.log((ok ? "PASS " : "FAIL ") + msg); if (!ok) process.exitCode = 1; };
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const p = await (await b.newContext({ viewport: { width: 448, height: 576 } })).newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem("booze-elroy-options", JSON.stringify({ crtEffect: false, proMode: true, startingLives: 1 })));
  await p.goto(dev.url + "/"); await p.waitForTimeout(1200);
  const press = async (k, n) => { for (let i = 0; i < n; i++) await p.keyboard.press("Numpad" + k); };
  const note = () => p.evaluate(() => window.__core.g.note && window.__core.g.note.label + " " + window.__core.g.note.value);
  // steps of the game a second, counted
  const rate = () => p.evaluate(async () => { const c = window.__replay, was = c.beforeStep; let n = 0; c.beforeStep = (...a) => { n++; return was.apply(c, a); }; const t = performance.now(); await new Promise((r) => setTimeout(r, 2000)); c.beforeStep = was; return n / ((performance.now() - t) / 1000); });
  const bg = await p.evaluate(() => window.__core.g.config.background);
  const r100 = await rate(); await press("Add", 10); check(await note() === "speed 200", "+ ten times: speed 200"); const r200 = await rate();
  await press("Subtract", 15); check(await note() === "speed 50", "- fifteen times: speed 50"); const r50 = await rate();
  check(Math.abs(r200 / r100 - 2) < 0.2 && Math.abs(r50 / r100 - 0.5) < 0.1, `it runs at them (${[r50, r100, r200].map(Math.round)} steps a second)`);
  check(await p.evaluate(() => window.__core.g.config.background) === bg, "the background stays (that's the main - / =)");
  await press("Subtract", 10); check(await note() === "speed 20", "no slower than 20"); await press("Add", 40); check(await note() === "speed 300", "no faster than 300");
  // a game at a speed, over with a score: name entry or not
  const game = async (end) => {
    await p.evaluate(() => { const c = window.__core; c.setScene("attract"); c.g.autoplay = false; c.g.attract = false; c.setScene("game"); }); await p.waitForFunction(() => window.__core.g.mode === "normal", null, { timeout: 15000 });
    await end(); await p.waitForTimeout(700); /* (a few dots eaten: the local best) */ await p.evaluate(() => { const c = window.__core; c.g.score = 5000; c.mode.setMode("gameover"); });
    await p.waitForFunction(() => window.__core.g.scene.name !== "game", null, { timeout: 15000 });
    return p.evaluate(() => [window.__core.g.scene.name, localStorage.getItem("booze-elroy-highscores") || ""]);
  };
  await press("Subtract", 25); // (50)
  let [sc, best] = await game(async () => { await p.waitForTimeout(300); await press("Add", 25); });
  check(sc !== "nameEntry" && !/:\d/.test(best), `slowed for a moment: off the boards, no best (${sc})`);
  [sc, best] = await game(async () => {});
  check(sc === "nameEntry" && /:\d/.test(best), `the next one, fast all along: counts (${sc})`);
  check(!errs.length, "no page errors " + errs.join("; "));
} finally { await b.close(); await dev.close?.(); rmSync(blobsDir, { recursive: true, force: true }); }
process.exit();
