// THE MOTEL, heard: the night outdoors is the garden's own real recordings (crickets, an owl, leaves, birds by day, a footstep for every step: gardensound.js, never a loop);
// each car's tires and engine, from the city's real recordings (citysound.js: wetroad, engine), coming up through the trees before you see it, falling in pitch as it goes by.
// Made here: the sign's and the lamps' faint mains buzz, close to.
import wetU from "./city/wetroad.mp3";
import engineU from "./city/engine.mp3";
import { makeGardenSound } from "./gardensound.js";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function makeMotelSound(ctx) {
  const G = makeGardenSound(ctx), now = () => ctx.currentTime, to = (p, v, tc = 0.12) => p.setTargetAtTime(v, now(), tc), gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; }, filt = (t, f, q = 0.6) => { const b = ctx.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; };
  const all = gain(0); all.connect(ctx.destination); const B = {}; for (const [k, u] of [["road", wetU], ["engine", engineU]]) fetch(u).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).then((b) => { B[k] = b; }).catch(() => {});
  const slots = new Map(); /* (one per car on the road) */
  const start = () => { if (!B.road || !B.engine) return null; const s = { out: gain(0), lp: filt("lowpass", 800), pan: ctx.createStereoPanner(), src: [] }; s.lp.connect(s.out); s.out.connect(s.pan); s.pan.connect(all); for (const [k, v, f] of [["road", 0.8, 180], ["engine", 0.32, 50]]) { const a = ctx.createBufferSource(), g = gain(v), h = filt("highpass", f); a.buffer = B[k]; a.loop = true; a.connect(h); h.connect(g); g.connect(s.lp); a.start(0, Math.random() * B[k].duration); s.src.push(a); } s.base = 0.92 + Math.random() * 0.16; return s; };
  const stop = (s) => { to(s.out.gain, 0, 0.2); for (const a of s.src) a.stop(now() + 1.2); };
  const buzz = gain(0), bp = ctx.createStereoPanner(); { const f = filt("lowpass", 900); for (const [h, a] of [[120, 0.5], [240, 0.32], [360, 0.12], [600, 0.06]]) { const o = ctx.createOscillator(), g = gain(a); o.type = h < 200 ? "triangle" : "sine"; o.frequency.value = h; o.connect(g); g.connect(f); o.start(); } f.connect(buzz); buzz.connect(bp); bp.connect(all); }
  let on = false;
  return { all, garden: G, slots,
    frame(dt, h) { G.frame(dt, h); if (ctx.state !== "running") return; if (!on) { on = true; to(all.gain, 0.5, 0.8); }
      const pan = (x, z) => clamp(Math.sin(Math.atan2(z - h.ez, x - h.x) - h.yaw), -1, 1) * 0.8;
      for (const c of h.cars) { let s = slots.get(c.id); if (!s) { s = start(); if (!s) continue; slots.set(c.id, s); } const d = Math.max(4, c.d), v = 0.5 * (9 / (9 + d)) ** 1.25 * clamp((430 - d) / 160, 0, 1) * (h.behind ? 0.6 : 1) * (c.truck ? 1.7 : 1); to(s.out.gain, v); to(s.lp.frequency, 260 + 5200 * Math.exp(-d / 45) * (h.behind ? 0.4 : 1)); to(s.pan.pan, pan(c.x, c.z)); const dop = 343 / (343 - c.vr); s.src[0].playbackRate.setTargetAtTime(s.base * dop, now(), 0.1); s.src[1].playbackRate.setTargetAtTime((c.truck ? 0.62 : 1.05) * s.base * dop, now(), 0.1); }
      for (const [id, s] of slots) if (!h.cars.some((c) => c.id === id)) { stop(s); slots.delete(id); }
      let bv = 0, bx = null; for (const [x, z, k] of h.hums) { const v = k * (1.5 / (1.5 + Math.hypot(x - h.x, z - h.ez))) ** 2; if (v > bv) { bv = v; bx = [x, z]; } } to(buzz.gain, bv * 0.05, 0.2); if (bx) to(bp.pan, pan(...bx)); },
    quiet() { G.quiet(); if (on) { on = false; to(all.gain, 0, 0.25); for (const s of slots.values()) stop(s); slots.clear(); } } };
}
