// The great hall as you see it through the museum's open doors, from outside (src/museum/hall-view-*.webp, hung at the end of each doorway: beachmuseumbuilt.js):
// taken in the real page, from where you'd stand out on the porch. Retake them when the hall's middle changes: npm run dev, then node scripts/hall-views.mjs
import { writeFileSync } from "fs";
import { chromium } from "../../node_modules/playwright/index.mjs";
const b = await chromium.launch({ headless: false, args: ["--use-gl=angle", "--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", "--window-position=-3000,-3000", "--window-size=1600,900"] }), p = await b.newPage({ viewport: { width: 1200, height: 1200 } });
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () {}; }); await p.goto("http://localhost:5180/?hall&full"); await p.waitForTimeout(16000);
await p.addStyleTag({ content: "body > *:not(#view) { opacity: 0 !important; }" }); const pg = await b.newPage(), got = []; /* (written at the end: the dev server reloads the page when they change) */
for (const [i, a, w, h] of [[0, 0, 3.0, 4.3], [1, -6, 2.0, 3.6], [2, 6, 2.0, 3.6]]) {
  await p.evaluate(([a, w, h]) => { const M = window.__pluto.trip.museum, D = 6, n = D - 0.05, X0 = -31.4, Z = 15.95 + a * 5.2 / 6, Y = 1.66, k = n / D; M.look = (dt, c) => { c.position.set(X0 - D, Y, Z); c.up.set(0, 1, 0); c.lookAt(X0, Y, Z); c.updateMatrixWorld(); c.projectionMatrix.makePerspective(-w / 2 * k, w / 2 * k, (h - Y) * k, -Y * k, n, 200, c.coordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }; }, [a, w, h]); // (the window he sees through: the doorway itself; everything nearer, the closed doors, cut away)
  await p.waitForTimeout(1200); const shot = (await p.screenshot()).toString("base64");
  const out = await pg.evaluate(async ([s, w, h]) => { const im = new Image(); im.src = "data:image/png;base64," + s; await im.decode(); const c = document.createElement("canvas"); c.height = 1024; c.width = Math.round(1024 * w / h); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL("image/webp", 0.86).split(",")[1]; }, [shot, w, h]);
  got.push([i, out]); console.log("hall-view", i, Math.round(out.length * 0.75 / 1024), "KB"); }
await b.close(); for (const [i, out] of got) writeFileSync(new URL(`../src/museum/hall-view-${i}.webp`, import.meta.url), Buffer.from(out, "base64"));
