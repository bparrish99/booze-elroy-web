// THE FRONT MAZE (main.js FRONT): what a visit opens on, what's saved, and what the beach's panel plays
import { chromium } from "playwright";
import http from "node:http";
import { readFile } from "node:fs/promises";
let bad = 0; const check = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) bad++; };
const page = await readFile(new URL("../public/index.html", import.meta.url));
const srv = http.createServer((q, r) => { const u = q.url.split("?")[0]; if (u === "/") { r.writeHead(200, { "content-type": "text/html" }); r.end(page); } else if (u === "/host") { r.writeHead(200, { "content-type": "text/html" }); r.end('<iframe src="/?panel=site" width=600 height=700></iframe>'); } else { r.writeHead(404); r.end(); } });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const url = "http://127.0.0.1:" + srv.address().port;
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const up = (f) => f.waitForFunction(() => window.__core && window.__core.g.scene), now = (f) => f.evaluate(() => { const g = window.__core.g, c = g.config; return { pack: c.mazepack, maze: g.currentMaze, bg: g.currentBackground, ability: c.ability, ghosts: c.ghostCount }; });
const saved = (f) => f.evaluate(() => JSON.parse(localStorage.getItem("booze-elroy-options") || "null"));
async function visitor(own) {
  const ctx = await b.newContext({ viewport: { width: 900, height: 700 } }); await ctx.addInitScript(() => { window.__front = true; });
  const p = await ctx.newPage(); p.on("pageerror", (e) => check(false, "page error: " + e.message));
  if (own) { await p.goto(url + "/none"); await p.evaluate((o) => localStorage.setItem("booze-elroy-options", JSON.stringify(o)), own); }
  await p.goto(url); await up(p); return { ctx, p };
}
async function panel(ctx) { const p = await ctx.newPage(); await p.goto(url + "/host"); const f = p.frames().find((q) => q.url().includes("panel")); await up(f); const r = await now(f); await p.close(); return r; }
const pick = (p, v) => p.evaluate((v) => { const c = window.__core, row = c.optMenu.find((i) => i.key === "mazepack"); c.setScene("options"); c.optMenu.selectedItem = c.optMenu.indexOf(row) + 1; for (let i = 0; i < 20 && c.g.config.mazepack !== v; i++) c.keypressed("right"); }, v);

await Promise.all([(async () => {
  const { ctx, p } = await visitor(null); let s = await now(p);
  check(s.pack === "2027" && s.maze === "2027" && s.bg === "midnight", "a first visit opens on 2027: " + JSON.stringify(s));
  await p.keyboard.press("KeyC"); check((await saved(p)).mazepack === "pac", "changing the look there saves the normal maze underneath");
  s = await panel(ctx); check(s.pack === "pac" && s.bg === "none", "the beach's panel: the normal game: " + JSON.stringify(s));
  await ctx.close();
})(), (async () => {
  const { ctx, p } = await visitor({ mazepack: "booze", ability: 2, ghostCount: 6, background: "ocean" }); let s = await now(p);
  check(s.pack === "2027" && s.ability === false && s.ghosts === 4, "a regular's visit opens on 2027 too: " + JSON.stringify(s));
  await p.keyboard.press("KeyC"); const o = await saved(p); check(o.mazepack === "booze" && o.ability === 2 && o.ghostCount === 6 && o.background === "ocean", "their own settings kept: " + JSON.stringify(o));
  s = await panel(ctx); check(s.pack === "booze" && s.ability === 2 && s.bg === "ocean", "the panel: their own game: " + JSON.stringify(s));
  await pick(p, "pac"); s = await now(p); check(s.pack === "pac" && s.ability === 2 && s.ghosts === 6 && s.bg === "ocean", "another maze picked: their own settings back: " + JSON.stringify(s));
  await p.reload(); await up(p); check((await now(p)).pack === "pac", "and the next visit opens on their pick");
  await pick(p, "2027"); await p.reload(); await up(p); check((await now(p)).pack === "2027", "2027 picked again: opens on it again");
  s = await panel(ctx); check(s.pack === "pac", "and the panel still the normal game: " + JSON.stringify(s));
  await ctx.close();
})(), (async () => {
  const ctx = await b.newContext(), p = await ctx.newPage(); await p.goto(url); await up(p); check((await now(p)).pack === "pac", "(off in the other tests)"); await ctx.close();
})()]);
await b.close(); srv.close(); if (bad) process.exit(1);
