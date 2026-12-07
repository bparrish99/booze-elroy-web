// Copies Booze Elroy's built page in as public/game/index.html, with a small script in front of it: it keeps the plain look on black,
// routes its sound through a gain / filter / pan the drive controls (window.__wall), and answers its online calls with "not here".
// The game itself is untouched. Run again after the game changes: npm run sync-game
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const src = process.argv[2] || new URL("../../public/index.html", import.meta.url);
const inject = `<script>(() => {
  // its own throwaway storage: it's on booze-elroy.com, where the real one holds the player's options, scores and login
  const M = new Map(), S = { getItem: (k) => (M.has(String(k)) ? M.get(String(k)) : null), setItem: (k, v) => { M.set(String(k), String(v)); }, removeItem: (k) => { M.delete(String(k)); }, clear: () => M.clear(), key: (i) => [...M.keys()][i] ?? null, get length() { return M.size; } };
  Object.defineProperty(window, "localStorage", { value: S, configurable: true }); if (window.localStorage !== S) throw new Error("no private storage");
  const K = "booze-elroy-options";
  localStorage.setItem(K, JSON.stringify({ background: "none", crtEffect: false }));
  localStorage.setItem("booze-elroy-muted", "0"); localStorage.setItem("booze-elroy-volume", "80");
  const f = window.fetch, one = () => new Response(JSON.stringify({ picks: [{ name: "PAC-MAN", board: "pac.0.f.f.f.3.1.f.0.4.t.f.f" }] })); // (the list of games is the one thing asked online; offline, just the classic)
  window.fetch = (u, ...a) => String(u) === "/api/account/picks" ? f(u, ...a).then(async (r) => { const { picks } = await r.json(); for (const p of picks) if (p.name.toUpperCase() === "BEST GAME EVER") p.name = "PAC-MAN"; return picks.length ? new Response(JSON.stringify({ picks })) : one(); }).catch(one) : /\\/api\\//.test(String(u && u.url || u)) ? Promise.resolve(new Response("{}", { status: 404 })) : f(u, ...a);
  const wall = window.__wall = { gain: 0, cut: 400, pan: 0, outs: [], dry: false, inside(on) { this.dry = on; for (const x of this.outs) { const t = x.ctx.currentTime; x.wet.gain.setTargetAtTime(on ? 0 : 1, t, 0.1); x.dry.gain.setTargetAtTime(on ? 1 : 0, t, 0.1); } }, set(g, c, p) { this.gain = g; this.cut = c; this.pan = p; for (const x of this.outs) { const t = x.ctx.currentTime; x.g.gain.setTargetAtTime(g, t, 0.12); x.f.frequency.setTargetAtTime(c, t, 0.12); x.p.pan.setTargetAtTime(p, t, 0.12); } } };
  const con = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (d, ...a) {
    const ctx = this.context;
    if (d !== ctx.destination || ctx instanceof OfflineAudioContext) return con.call(this, d, ...a);
    if (!ctx.__out) { const g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner(); g.gain.value = wall.gain; f.type = "lowpass"; f.frequency.value = wall.cut; p.pan.value = wall.pan; con.call(g, f); const wet = ctx.createGain(), dry = ctx.createGain(); wet.gain.value = wall.dry ? 0 : 1; dry.gain.value = wall.dry ? 1 : 0; con.call(p, wet); con.call(wet, ctx.destination); con.call(g, dry); con.call(dry, ctx.destination); // (dry: inside the maze, not out of the rock)
     
      const mk = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; }, n = Math.floor(ctx.sampleRate * 1.1), ir = ctx.createBuffer(2, n, ctx.sampleRate), cv = ctx.createConvolver(), body = ctx.createBiquadFilter(), dl = ctx.createDelay(1), dark = ctx.createBiquadFilter(), fb = mk(0.22);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) - l) * 0.35; d[i] = l * Math.pow(1 - i / n, 3.5); } } cv.buffer = ir; // out of the rock: its own short, dark ring, a bump in the low mids, and one echo off the ground in front
      body.type = "peaking"; body.frequency.value = 330; body.Q.value = 0.9; body.gain.value = 5; dl.delayTime.value = 0.21; dark.type = "lowpass"; dark.frequency.value = 900;
      const link = (...c) => { for (let i = 0; i < c.length - 1; i++) con.call(c[i], c[i + 1]); }; link(f, body, mk(0.5), p); link(body, cv, mk(0.75), p); link(body, dl, dark, mk(0.3), p); link(dark, fb, dl); link(dark, cv); ctx.__out = g; wall.outs.push({ ctx, g, f, p, wet, dry }); }
    con.call(this, ctx.__out); return d;
  };
})();</script>`;
const html = readFileSync(src, "utf8"), at = html.indexOf("<head>") + 6;
if (at < 6) throw new Error("no <head> in " + src);
mkdirSync(new URL("../public/game/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/game/index.html", import.meta.url), html.slice(0, at) + inject + html.slice(at));
console.log("synced", String(src));
