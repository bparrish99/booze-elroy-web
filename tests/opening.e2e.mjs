// THE TWO ADDRESSES (template/index.html OPENING; public/handover.html): booze-elroy.com opens in the motel, game.booze-elroy.com is the plain game. The real names, every one of them pointed at this
// computer inside the test's own browser, so the browser's rules between the two (one site, two storages) are the real ones and nothing leaves the machine
import { chromium } from "playwright";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { door } from "../netlify/lib/door.mjs";
let bad = 0; const check = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) bad++; };
let doors = true; const [page, hand, front, kart] = await Promise.all(["index.html", "handover.html", "door.html", "karts.html"].map((f) => readFile(new URL("../public/" + f, import.meta.url))));
const srv = http.createServer((q, r) => { const u = q.url.split("?")[0], html = (b) => { r.writeHead(200, { "content-type": "text/html" }); r.end(b); }; const d = u === "/" && doors && door("http://" + q.headers.host + q.url, "motel"); if (d) html(d.pathname === "/karts.html" ? kart : front); else if (u === "/") html(page); else if (u === "/handover.html") html(hand); else if (u === "/pluto/") html("<title>motel</title>"); else if (u === "/none") html(""); else if (u === "/framer") html('<iframe src="/handover.html"></iframe><script>window.got = []; addEventListener("message", (e) => got.push(e.data));</script>'); else { r.writeHead(404); r.end(); } });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const P = ":" + srv.address().port, FRONT = "http://booze-elroy.com" + P, GAME = "http://game.booze-elroy.com" + P, KARTS = "http://karts.booze-elroy.com" + P;
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--host-resolver-rules=MAP * 127.0.0.1"] });
const up = (p) => p.waitForFunction(() => window.__core && window.__core.g.scene), umb = (p) => p.evaluate(() => { const u = document.getElementById("umb"); return !!u && u.classList.contains("on"); });
async function visitor(opening, o = {}) { const ctx = await b.newContext({ viewport: { width: 900, height: 700 }, ...o }); await ctx.addInitScript((v) => { window.__testOpening = v; }, opening); const p = await ctx.newPage(); p.on("pageerror", (e) => check(false, "page error: " + e.message)); return { ctx, p }; }
const keep = async (p, at, o) => { await p.goto(at + "/none"); await p.evaluate((d) => { for (const k in d) localStorage.setItem(k, d[k]); }, o); }, kept = (p, k) => p.evaluate((n) => localStorage.getItem(n), k);

await Promise.all([(async () => { // the front door
  const { ctx, p } = await visitor("motel"); await p.goto(FRONT + "/"); await p.waitForURL("**/pluto/?wake"); check(p.url() === FRONT + "/pluto/?wake", "booze-elroy.com opens in the motel");
  { const D = String(front), words = (D.match(/<(title|meta)[^]*?>/g) || []).join(" "); check(/<title>booze-elroy\.com<\/title>/.test(D) && !/og:|twitter:|description/.test(D) && !/pac-man|parrish|game/i.test(words), "its link preview gives nothing away"); check(/og:title" content="Booze Elroy: Pac-Man/.test(String(page)), "the game's page keeps its banner"); }
  for (const [u, o, yes] of [["https://booze-elroy.com/", "motel", 1], ["https://www.booze-elroy.com/", "motel", 1], ["https://booze-elroy.com/", "title", 0], ["https://booze-elroy.com/?panel", "motel", 0], ["https://booze-elroy.com/?cfg=a", "motel", 0], ["https://game.booze-elroy.com/", "motel", 0], ["https://booze-elroy.com/pluto/", "motel", 0]]) check(!!door(u, o) === !!yes, (yes ? "the front door: " : "not the front door: ") + u + (o === "title" ? " (old opening)" : ""));
  await p.goto(FRONT + "/?cfg=abc&x=1#y"); await p.waitForURL(GAME + "/**"); check(p.url() === GAME + "/?cfg=abc&x=1#y", "a shared link goes on to the game's address whole: " + p.url());
  await p.goto(FRONT + "/?game"); await up(p); check(p.url() === FRONT + "/?game", "?game stays on the plain game"); await ctx.close();
})(), (async () => {
  const { ctx, p } = await visitor("motel", { hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } }); await p.goto(FRONT + "/"); await p.waitForURL(GAME + "/**"); check(p.url() === GAME + "/", "a phone goes to the plain game"); await ctx.close();
})(), (async () => { // a regular's things follow them
  const { ctx, p } = await visitor("motel"); await keep(p, FRONT, { "booze-elroy-elroids-best": "12340", "booze-elroy-name": "PINBACK", "booze-elroy-volume": "0.3", other: "x" }); await keep(p, GAME, { "booze-elroy-volume": "0.7" });
  await p.goto(GAME + "/"); await p.waitForFunction(() => localStorage.getItem("booze-elroy-moved"), null, { timeout: 15000 }); await p.waitForTimeout(500); await up(p);
  check(await kept(p, "booze-elroy-elroids-best") === "12340" && await kept(p, "booze-elroy-name") === "PINBACK", "best scores and name handed over"); check(await kept(p, "booze-elroy-volume") === "0.7", "nothing already at the new address is overwritten"); check(await kept(p, "other") === null, "only the game's own things"); check(!await umb(p), "no umbrella there");
  await keep(p, FRONT, { "booze-elroy-invaders-best": "9" }); await p.goto(GAME + "/"); await up(p); await p.waitForTimeout(1500); check(await kept(p, "booze-elroy-invaders-best") === null, "handed over once only"); await ctx.close();
})(), (async () => { // nobody else can have them
  const { ctx, p } = await visitor("motel"); await keep(p, FRONT, { "booze-elroy-name": "PINBACK" }); for (const o of ["http://pw.booze-elroy.com", "http://elsewhere.test"]) { await p.goto(o + P + "/none"); await p.setContent(`<script>window.got = []; addEventListener("message", (e) => got.push(e.data));</script><iframe src="${FRONT}/handover.html"></iframe>`); await p.waitForTimeout(1200); check((await p.evaluate(() => window.got.length)) === 0, "handover.html tells " + o + " nothing"); } await ctx.close();
})()]);
const karts = async (how) => { // karts.booze-elroy.com: the kart track, and a phone to the plain game
  for (const o of ["motel", "title"]) { const { ctx, p } = await visitor(o); await p.goto(KARTS + "/"); await p.waitForURL("**/pluto/?karts&start"); check(p.url() === KARTS + "/pluto/?karts&start", "karts. opens at the track" + how + " (" + o + ")"); await ctx.close(); }
  const { ctx, p } = await visitor("motel", { hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } }); await p.goto(KARTS + "/"); await p.waitForURL(GAME + "/**"); check(p.url() === GAME + "/", "karts. on a phone: the plain game" + how); await ctx.close(); };
await (async () => { // the machines out there still get their game
  const { ctx, p } = await visitor("motel"); await p.goto(KARTS + "/none"); await p.evaluate(() => { const f = document.createElement("iframe"); f.src = "/?cabinet"; document.body.append(f); });
  const ok = await p.waitForFunction(() => !!document.querySelector("iframe").contentWindow.__core, null, { timeout: 20000 }).then(() => true, () => false); check(ok, "the lounge's machine has its game at karts."); check(!door("https://karts.booze-elroy.com/?cabinet", "motel") && !!door("https://karts.booze-elroy.com/", "motel"), "karts.' front door: the bare address only"); await ctx.close(); })();
await karts("");
doors = false; await karts(", without its front door"); await (async () => { // the front door missed out (Netlify's edge function failing): the game's page finds the way by itself
  const { ctx, p } = await visitor("motel"); await p.goto(FRONT + "/"); await p.waitForURL("**/pluto/?wake"); check(true, "without the front door, still the motel"); await ctx.close();
})();
await (async () => { // the switch back
  const { ctx, p } = await visitor("title"); await p.goto(FRONT + "/"); await up(p); await p.waitForTimeout(1500); check(p.url() === FRONT + "/", "OPENING \"title\": the old opening, right there"); check(await umb(p), "with its umbrella"); await ctx.close();
})();
await b.close(); srv.close(); if (bad) process.exit(1);
