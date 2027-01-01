// THE KART TRACK, heard. Real recordings, all ones we had: footsteps on stone (freesound 208103, Phil25; 521590, Fission9), softened on the lounge's carpet; crickets out past the floodlights
// (522299, Defelozedd94; 333221, hdfreema), only a breath of them behind the lounge's glass; the closet's door (520682, jvmyka), the call button (235540, simosco). The elevator is CHERRY ON TOP's
// (citytopsound.js): air in the shaft, a hush of doors, a real glass's ding. All CC0.
import { lanes } from "./soundbeds.js";
import { makeTopSound } from "./citytopsound.js";
import stoneU from "./garden/stone.mp3";
import stone2U from "./garden/stone2.mp3";
import crickets1U from "./garden/crickets1.mp3";
import crickets2U from "./garden/crickets2.mp3";
import doorsU from "./motel/doors.mp3";
const rnd = (a, b) => a + Math.random() * (b - a), CLIPS = { open: [[0.15, 0.92], [1.22, 1.01]], slam: [[2.38, 0.89], [3.42, 0.87]], click: [6.61, 6.985, 7.36, 7.735, 8.11, 8.485, 8.86, 9.235].map((a) => [a, 0.225]) };
export function makeKartSound(ctx) {
  const node = (t, o = {}) => { const n = ctx["create" + t](); for (const k in o) if (n[k] instanceof AudioParam) n[k].value = o[k]; else n[k] = o[k]; return n; }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }, now = () => ctx.currentTime;
  const all = node("Gain", { gain: 0 }); all.connect(ctx.destination); const top = makeTopSound(ctx), B = {}, marks = {}, load = (k, u, f) => fetch(u).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).then((b) => { B[k] = f ? f(b) : b; }).catch(() => {});
  const scale = (b, k) => { for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } return b; }, peakOf = (b) => { let m = 0; for (const v of b.getChannelData(0)) m = Math.max(m, Math.abs(v)); return m || 1; }, rmsOf = (b) => { let q = 0; const d = b.getChannelData(0); for (let i = 0; i < d.length; i += 4) q += d[i] * d[i]; return Math.sqrt(q / (d.length / 4)) || 1; };
  // each footfall in a recording: where its loudness jumps well over the middle level
  const falls = (b) => { const d = b.getChannelData(0), H = Math.floor(b.sampleRate / 100), env = []; for (let i = 0; i + H <= d.length; i += H) { let m = 0; for (let j = 0; j < H; j++) m = Math.max(m, Math.abs(d[i + j])); env.push(m); } const med = [...env].sort((p, q) => p - q)[env.length >> 1] || 1e-4, thr = Math.max(med * 3, Math.max(...env) * 0.12), o = []; let last = -99; env.forEach((v, i) => { if (v > thr) { if (i - last > 18) o.push(Math.max(0, i / 100 - 0.015)); last = i; } }); return o.filter((a) => a + 0.4 < b.duration); };
  for (const [k, u] of [["stone", stoneU], ["stone2", stone2U]]) load(k, u, (b) => { scale(b, 0.6 / peakOf(b)); marks[k] = falls(b); return b; }); for (const [k, u] of [["cr1", crickets1U], ["cr2", crickets2U]]) load(k, u, (b) => scale(b, 0.1 / rmsOf(b))); load("doors", doorsU);
  // the night outside, and the walls it comes through; the tunnel's ring
  const nightG = node("Gain", { gain: 0 }), nightF = node("BiquadFilter", { type: "lowpass", frequency: 900, Q: 0.4 }), L = lanes(ctx); chain(nightG, nightF, all); L.add(() => B.cr1, nightG, { pan: -0.45, gain: 0.7 }); L.add(() => B.cr2, nightG, { pan: 0.5, gain: 0.6 });
  const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.6), ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const t = i / ctx.sampleRate; l += (Math.random() * 2 - 1 - l) * 0.3; d[i] = l * Math.exp(-t * 3.4) * Math.min(1, t * 60) * 0.5; } } const verb = node("Convolver", { buffer: ir }), wet = node("Gain", { gain: 0 }), feet = node("Gain", { gain: 1 }); feet.connect(all); chain(feet, verb, wet, all);
  let mix = 0, steps = -1, due = 0; const last = {};
  const play = (k, v, wait = 0) => { if (!B.doors || ctx.state !== "running") return; const C = CLIPS[k]; let i = Math.floor(Math.random() * C.length); if (C.length > 1 && i === last[k]) i = (i + 1) % C.length; last[k] = i; const s = node("BufferSource", { buffer: B.doors }), g = node("Gain", { gain: v }); s.playbackRate.value = rnd(0.94, 1.03); chain(s, g, feet); s.start(now() + wait, C[i][0] - 0.005, C[i][1] + 0.05); };
  const step = (soft, run) => { const have = ["stone", "stone2"].filter((k) => marks[k] && marks[k].length); if (!have.length) return; const k = have[Math.floor(Math.random() * have.length)], m = marks[k], s = node("BufferSource", { buffer: B[k] }), f = node("BiquadFilter", { type: "lowpass", frequency: soft ? 420 : 5200, Q: 0.4 }), g = node("Gain", { gain: 0 }), t = now() + 0.01, v = (soft ? 0.2 : 0.17) * (run ? 1.3 : 1) * rnd(0.8, 1.1); s.playbackRate.value = rnd(0.92, 1.06) * (run ? 0.92 : 1); chain(s, f, g, feet); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.setValueAtTime(v, t + 0.22); g.gain.linearRampToValueAtTime(0, t + 0.38); s.start(t, m[Math.floor(Math.random() * m.length)], 0.42); };
  return { all, play,
    // h: karts.js hear(): which room, the steps taken, the elevator, what has just been pressed or opened
    frame(dt, h) { if (ctx.state !== "running") return; const t = now(), to = (p, v, k) => p.setTargetAtTime(v, t, k); if (!mix) { mix = 1; to(all.gain, 1, 0.3); steps = h.steps; } due -= dt; if (due <= 0) { due = 0.5; L.feed(); }
      to(nightG.gain, h.out ? 0.16 : h.room === "lounge" || h.room === "lobby" ? 0.05 : h.room === "tunnel" ? 0.02 + 0.1 * h.near : 0.0, 0.5); to(nightF.frequency, h.out ? 9000 : 700 + 3000 * h.near, 0.5); to(wet.gain, h.room === "tunnel" ? 0.55 : h.room === "lobby" ? 0.16 : 0.03, 0.4);
      if (h.steps !== steps) { steps = h.steps; step(h.soft, h.run); } while (h.did.length) { const q = h.did.shift(); play(...q); }
      top.frame(dt, { top: h.lift.near ? 1 : 0, topLvl: h.lift.lvl ? 2 : 0, x: h.x, z: h.z, yaw: h.yaw, lift: { D: h.lift.D, lvl: h.lift.lvl ? 2 : 0, v: h.lift.v, st: h.lift.inside ? h.lift.st : "", ding: h.lift.ding } }, { x: 0, z: 0 }); },
    quiet() { if (mix) { mix = 0; all.gain.setTargetAtTime(0, now(), 0.25); } top.quiet(); } };
}
