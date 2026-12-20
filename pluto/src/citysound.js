// The city, heard (2026-12-18): late at night after rain. Nothing here is a loop: each bed is a COLLAGE, overlapping windows of a few seconds cut at random
// from long real recordings, each at a slightly different pitch, crossfaded (the garden's way). The city's own hum far off (a quiet night-air tone, a Vancouver
// night with distant traffic and air conditioners), the water left by the rain (a gully dripping into a drain, a downspout draining), a footstep for every
// step (leather shoes on wet pavement). Made here: the hiss of a steaming manhole, close to; the faint buzz of a lit shop sign, close to. In the tunnels the
// city goes dull and a long echo comes up. All recordings CC0, from freesound.org (previews): air 427841 (leonelmail: city quiet night air tone), night 723696
// (HECKFRICKER: city ambience, night, Vancouver), night2 454822 (Nimlos: city night, semibinaural), gully 249927 (launemax: gully with water drips), steps 205817 (Yuval: footsteps on wet pavement, leather shoes), rumble 368650 (Kinoton: a subway train passing, heard here through the street: lowpassed, every few minutes, far under you).
// heli 455879 (LA distant news helicopter: 3 minutes of it, mono; swelling and fading with the real distance of the helicopter's lights, its highs dulled far off, panned to where it is),
// fountain 863058 (water from a fountain splashing into the basin) and fountain2 457615 (Berlin, Maerchenbrunnen, close): Ghost Pen Park's fountain, heard as you near it.
// THE CAR: engine 748027 (Dmitry_mansurev64: sedan engine loop), its pitch and brightness with the revs, through four gears; squeal 71736 (audible-edge: Chrysler LHS tire squeal), under the hand brake and in a slide;
// wetroad 795866 (a car's interior on a wet highway, its low end cut: the tires' hiss and spray), up with the speed; crash 151624 (qubodup: clank car crash collision) and thump 329516 (hood impact) when it hits something, by how hard.
import { makeJazz } from "./citybarsound.js";
import { makeTopSound } from "./citytopsound.js";
import airU from "./city/air.mp3";
import nightU from "./city/night.mp3";
import night2U from "./city/night2.mp3";
import gullyU from "./city/gully.mp3";
import stepsU from "./city/steps.mp3";
import rumbleU from "./city/rumble.mp3";
import heliU from "./city/heli.mp3";
import fountU from "./city/fountain.mp3";
import fount2U from "./city/fountain2.mp3";
import engineU from "./city/engine.mp3";
import squealU from "./city/squeal.mp3";
import wetU from "./city/wetroad.mp3";
import crashU from "./city/crash.mp3";
import thumpU from "./city/thump.mp3";
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function makeCitySound(ctx) {
  const node = (t, o = {}) => { const n = ctx["create" + t](); for (const k in o) if (n[k] instanceof AudioParam) n[k].value = o[k]; else n[k] = o[k]; return n; }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n.at(-1); };
  const now = () => ctx.currentTime, to = (p, v, tc = 0.5) => p.setTargetAtTime(v, now(), tc), F = (type, frequency, Q = 0.7) => node("BiquadFilter", { type, frequency, Q });
  const MASTER = 0.32, all = node("Gain", { gain: 0 }), outF = F("lowpass", 18000, 0.5), out = node("Gain", { gain: 1 }); chain(out, outF, all, ctx.destination);
  // the tunnels' echo: a long dark tail, only brought up in there
  const ir = ctx.createBuffer(2, ctx.sampleRate * 3.5, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const t = i / ctx.sampleRate; l += (Math.random() * 2 - 1 - l) * 0.25; d[i] = l * Math.exp(-t * 1.6) * Math.min(1, t * 40) * 0.5; } }
  const verb = node("Convolver", { buffer: ir }), verbG = node("Gain", { gain: 0 }); chain(verb, F("lowpass", 2400), verbG, all); out.connect(verb);
  const B = {}, load = (k, u, f) => fetch(u).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).then((b) => { B[k] = f ? f(b) : b; }).catch(() => {});
  const level = (b, want = 0.1) => { let q = 0, n = 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i += 4) { q += d[i] * d[i]; n++; } } const k = want / (Math.sqrt(q / n) || 1); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } return b; };
  const tame = (b) => { const W = Math.floor(b.sampleRate * 0.04), N = Math.floor(b.length / W), r = new Float32Array(N); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < N; i++) for (let j = i * W; j < (i + 1) * W; j++) r[i] += d[j] * d[j]; } for (let i = 0; i < N; i++) r[i] = Math.sqrt(r[i] / W);
    const med = [...r].sort((x, y) => x - y)[Math.floor(N / 2)], g = Array.from(r, (v) => Math.min(1, (med * 2.5) / (v || 1))), gs = g.map((_, i) => Math.min(...g.slice(Math.max(0, i - 2), i + 3))); /* (each 40 ms held to under 8 dB over the middle level, eased over its neighbors) */
    for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let j = 0; j < d.length; j++) { const f = j / W - 0.5, i = Math.max(0, Math.min(N - 1, Math.floor(f))), k = Math.max(0, Math.min(N - 1, i + 1)), u = Math.min(1, Math.max(0, f - i)); d[j] *= gs[i] + (gs[k] - gs[i]) * u; } } return b; }; /* (the squeal: one burst a second in was 15 dB over the rest, "piercing": the owner, 2026-12-19) */
  const peak = (b, want) => { let m = 0; for (let c = 0; c < b.numberOfChannels; c++) for (const v of b.getChannelData(c)) m = Math.max(m, Math.abs(v)); const k = want / (m || 1); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } return b; };
  // the footsteps' own moments: where the 10 ms envelope rises well over its median
  const hits = (b, over, gap, pre, post) => { const d = b.getChannelData(0), H = Math.floor(b.sampleRate / 100), env = []; for (let i = 0; i + H <= d.length; i += H) { let m = 0; for (let j = 0; j < H; j++) m = Math.max(m, Math.abs(d[i + j])); env.push(m); }
    const med = [...env].sort((a, c) => a - c)[env.length >> 1] || 1e-4, top = Math.max(...env), thr = Math.max(med * over, top * 0.12), o = []; let on = -1, last = -1;
    env.forEach((v, i) => { if (v > thr) { if (on < 0 || (i - last) / 100 > gap) { if (on >= 0) o.push([on / 100 - pre, last / 100 + post]); on = i; } last = i; } }); if (on >= 0) o.push([on / 100 - pre, last / 100 + post]);
    return o.map(([a, z]) => [Math.max(0, a), Math.min(b.duration, z)]).filter(([a, z]) => z - a > 0.08); };
  const marks = {};
  // the yellow car: a loop made seamless (its tail crossfaded into its head), its revs by playback rate; the tires' squeal the same way, up with the slide
  const seam = (b, xf = 0.35) => { const n = Math.floor(xf * b.sampleRate), L = b.length - n, o = ctx.createBuffer(1, L, b.sampleRate), d = o.getChannelData(0), s0 = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = s0[i]; for (let i = 0; i < n; i++) { const t = i / n; d[i] = s0[i] * Math.sin(t * Math.PI / 2) + s0[L + i] * Math.cos(t * Math.PI / 2); } return o; };
  const carG = node("Gain", { gain: 0 }), carLP = F("lowpass", 1200, 0.7), carP = node("StereoPanner", { pan: 0 }), sqG = node("Gain", { gain: 0 }), sqP = node("StereoPanner", { pan: 0 }); chain(carLP, carG, carP, out); chain(sqG, F("highpass", 500, 0.6), sqP, out); let eng = null, eng2 = null, sq = null, wet = null;
  const subLP = F("lowpass", 260, 0.8), subG = node("Gain", { gain: 0 }); chain(subLP, subG, carP); /* (the same engine an octave down, dark: the weight under it) */
  const wetG = node("Gain", { gain: 0 }), wetLP = F("lowpass", 4000, 0.5); chain(wetLP, wetG, out); /* (the tires on the wet street) */
  const hitG = node("Gain", { gain: 1.0 }); hitG.connect(out); let hitT = 0;
  const loopOf = (b, dest) => { const s = node("BufferSource", { buffer: b, loop: true }); s.connect(dest); s.start(0, Math.random() * b.duration); return s; };
  const oneShot = (k, g, rate) => { if (!B[k]) return; const s = node("BufferSource", { buffer: B[k] }), e = node("Gain", { gain: g }); s.playbackRate.value = rate; chain(s, e, hitG); s.start(); };
  load("engine", engineU, (b) => { const o = seam(level(b, 0.2)); eng = loopOf(o, carLP); eng2 = loopOf(o, subLP); return o; }); load("wet", wetU, (b) => { const o = seam(level(b, 0.2)); wet = loopOf(o, wetLP); return o; }); load("crash", crashU, (b) => peak(b, 0.9)); load("thump", thumpU, (b) => peak(b, 0.9)); load("squeal", squealU, (b) => { const o = seam(level(tame(b), 0.2)); sq = loopOf(o, sqG); return o; });
  for (const [k, u] of [["air", airU], ["night", nightU], ["night2", night2U], ["gully", gullyU], ["heli", heliU], ["fount", fountU], ["fount2", fount2U]]) load(k, u, level);
  load("rumble", rumbleU, (b) => peak(b, 0.5)); load("steps", stepsU, (b) => { peak(b, 0.6); marks.steps = hits(b, 3, 0.2, 0.015, 0.3).map(([a, z]) => [a, Math.min(z, a + 0.4)]); return b; });
  // ---- the beds
  const fadeIn = new Float32Array(32).map((_, i) => Math.sin((i / 31) * Math.PI / 2)), fadeOut = fadeIn.slice().reverse();
  const bed = (keys, o) => { const g = node("Gain", { gain: 0 }), b = { keys, g, next: 0, ...o }; chain(g, ...(o.chain || []), out); return b; };
  const BEDS = { hum: bed(["air", "night", "night2"], { len: [7, 13], xf: 3, rate: [0.97, 1.03], wide: 0.6, chain: [F("highpass", 40, 0.6)] }),
    water: bed(["gully"], { len: [4, 8], xf: 1.6, rate: [0.94, 1.06], wide: 0.75, chain: [F("highpass", 300, 0.6)] }),
    heli: bed(["heli"], { len: [6, 11], xf: 2.5, rate: [0.98, 1.02], wide: 0.05, chain: [F("highpass", 45, 0.6), F("lowpass", 3000, 0.5), node("StereoPanner", { pan: 0 })] }),
    fount: bed(["fount", "fount2"], { len: [4, 8], xf: 1.5, rate: [0.95, 1.05], wide: 0.35, chain: [F("lowpass", 9000, 0.5), node("StereoPanner", { pan: 0 })] }) };
  const grain = (b, t) => { const have = b.keys.filter((k) => B[k]); if (!have.length) return false; const buf = B[have[Math.floor(Math.random() * have.length)]], len = rnd(...b.len), r = rnd(...b.rate), span = len * r;
    if (buf.duration < span + 0.1) return false; const s = node("BufferSource", { buffer: buf }), e = node("Gain", { gain: 0 }), p = node("StereoPanner", { pan: rnd(-b.wide, b.wide) }); s.playbackRate.value = r; chain(s, e, p, b.g);
    e.gain.setValueCurveAtTime(fadeIn, t, b.xf); e.gain.setValueCurveAtTime(fadeOut, t + len - b.xf, b.xf); s.start(t, rnd(0, buf.duration - span), span); s.stop(t + len + 0.05); b.next = t + len - b.xf; return true; };
  const feed = () => { for (const b of Object.values(BEDS)) { if (b.next < now()) b.next = now() + 0.05; let n = 0; while (b.next < now() + 1.5 && n++ < 4) if (!grain(b, b.next)) break; } };
  // ---- made here: the steam's hiss (soft noise, high and breathy, swelling a little) and a shop sign's buzz (a mains hum and its overtones, very faint)
  const sr = ctx.sampleRate, noise = ctx.createBuffer(2, sr * 17, sr); for (let c = 0; c < 2; c++) { const d = noise.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const hissG = node("Gain", { gain: 0 }), hs = node("BufferSource", { buffer: noise, loop: true }), hissP = node("StereoPanner", { pan: 0 }); chain(hs, F("bandpass", 2600, 0.5), F("highpass", 900, 0.5), hissG, hissP, out); hs.start(0, rnd(0, 15));
  const buzzG = node("Gain", { gain: 0 }), buzzP = node("StereoPanner", { pan: 0 }); chain(buzzG, F("lowpass", 1400, 0.5), buzzP, out); for (const [f, a] of [[120, 1], [240, 0.5], [360, 0.25], [480, 0.12]]) { const o = node("Oscillator", { type: "sine", frequency: f }), g = node("Gain", { gain: a }); chain(o, g, buzzG); o.start(); }
  let steps = -1, mixNow = 0, T = 0, rumT = rnd(40, 90); const band = makeJazz(ctx); /* (THE OTHER THREE at THE NINTH KEY) */ const top = makeTopSound(ctx); /* (CHERRY ON TOP: its piano, its elevator) */
  const pan = (h, x, z) => clamp(Math.sin(Math.atan2(z - h.z, x - h.x) - h.yaw), -1, 1) * 0.8;
  const api = {
    // h: city.js hear(): where you are, the tunnel's depth, the nearest steaming manhole and lit shop
    frame(dt, h, quiet) {
      if (ctx.state !== "running") return; T += dt; feed(); band.frame(h, quiet); top.frame(dt, h, h.piano || { x: 0, z: 0 }); if (mixNow < 1) { mixNow = 1; to(all.gain, MASTER, 1.5); }
      const tun = h.tunnel, bin = Math.max(h.bar || 0, 0.92 * (h.top || 0)); /* (CHERRY ON TOP: the lobby's glass, the elevator, 80 floors up: the street far away) */ to(outF.frequency, Math.min(18000 - 16500 * tun, 18000 - 17300 * bin), 0.6); /* (down THE NINTH KEY's steps and in the bar, the street muffled away above) */ to(verbG.gain, 0.9 * tun, 0.8);
      { const c = h.car; if (c) { const k = c.drive ? 1 : 0, mu = 1 - 0.8 * bin; /* (the owner, 2026-12-19: "the car sounds need to be louder and more effective") */
        if (eng) to(eng.playbackRate, 0.5 + 1.3 * c.rpm, 0.03); if (eng2) to(eng2.playbackRate, 0.25 + 0.65 * c.rpm, 0.03); /* (the revs: fast, so the shifts are heard) */
        to(carLP.frequency, 600 + 2600 * c.rpm + 4200 * c.load * (0.3 + 0.7 * c.rpm), 0.05); to(carG.gain, k * mu * (0.32 + 0.5 * c.load + 0.35 * c.rpm), c.drive ? 0.06 : 0.5); to(subG.gain, k * mu * (0.5 + 0.6 * c.load) * (1 - 0.4 * c.rpm), 0.08); /* (on the gas: louder and brighter; off it, the engine just turning over) */
        if (sq) to(sq.playbackRate, 0.85 + 0.3 * c.slide, 0.05); to(sqG.gain, k * mu * c.slide * Math.min(1, c.speed / 4) * 2.4, 0.03); /* (loud: every hand-brake slide screeches (the owner, twice)) */
        if (wet) to(wet.playbackRate, 0.55 + Math.min(1, c.speed / 30) * 0.7, 0.1); to(wetLP.frequency, 900 + 160 * c.speed, 0.1); to(wetG.gain, k * mu * Math.min(1, c.speed / 25) ** 1.3 * 0.75, 0.1);
        hitT -= dt; if (c.drive && c.bump > 1.2 && hitT <= 0) { hitT = 0.25; const v = Math.min(1, c.bump / 14); if (v > 0.35) oneShot("crash", 0.35 + 0.65 * v, 0.9 + 0.2 * Math.random()); oneShot("thump", 0.4 + 0.6 * v, 0.85 + 0.3 * Math.random()); } } } /* (hitting something: a thump, and the crunch of metal if hard) */
      to(BEDS.hum.g.gain, 0.5 * (1 - 0.4 * tun) * (1 - 0.75 * bin), 1.5); to(BEDS.water.g.gain, 0.07 * (1 - 0.6 * tun) * (1 - bin) * (0.55 + 0.45 * Math.sin(T * 0.05 + Math.sin(T * 0.013) * 3)), 2.5); /* (only the drips into a drain now, quieter, coming and going: the downspout's steady stream followed you everywhere and sounded like someone peeing (the owner, 2026-12-19)) */
      const v = h.vent; to(hissG.gain, v ? 0.05 * (6 / (6 + v.d * v.d * 0.3)) * (0.75 + 0.25 * Math.sin(T * 0.6 + Math.sin(T * 0.23) * 2)) : 0, 0.4); if (v) to(hissP.pan, pan(h, v.x, v.z), 0.2);
      const s = h.shop; to(buzzG.gain, s ? 0.006 * Math.max(0, 1 - s.d / 7) : 0, 0.4); if (s) to(buzzP.pan, pan(h, s.x, s.z), 0.2);
      { const hc = h.heli, B2 = BEDS.heli, lp = B2.chain[1], hp = B2.chain[2]; if (hc) { const d = Math.hypot(hc.x - h.x, hc.y - 1.6, hc.z - h.z), k = 1 / (1 + (d / 260) * (d / 260)); to(B2.g.gain, 0.85 * k * (1 - 0.5 * h.tunnel) * (1 - 0.8 * bin), 0.5); to(lp.frequency, 700 + 3800 * 300 / (300 + d), 0.5); to(hp.pan, pan(h, hc.x, hc.z) * 0.8, 0.3); } else to(B2.g.gain, 0, 1.0); } /* (the helicopter: nearer, louder and brighter; far, a dull thud under the city's hum) */
      { const f = h.fount, B2 = BEDS.fount, d = Math.max(0, f.d - 7); to(B2.g.gain, d > 70 ? 0 : 0.42 / (1 + (d / 9) * (d / 9)) * (1 - d / 70), 0.4); to(B2.chain[1].pan, f.d < 8 ? 0 : pan(h, f.x, f.z) * 0.7, 0.3); to(B2.chain[0].frequency, 2500 + 6500 / (1 + d / 10), 0.4); } /* (Ghost Pen Park's fountain) */
      rumT -= dt; if (rumT < 0) { rumT = rnd(150, 360); if (B.rumble) { const s = node("BufferSource", { buffer: B.rumble }), g = node("Gain", { gain: 0.3 * (1 - 0.5 * tun) * (h.topLvl === 1 ? 0 : 1) }), p = node("StereoPanner", { pan: rnd(-0.4, 0.4) }); s.playbackRate.value = rnd(0.88, 1.0); chain(s, F("lowpass", 420, 0.5), F("lowpass", 700, 0.5), g, p, out); s.start(); } } /* (a train under the street now and then, felt more than heard) */
      if (h.steps !== steps) { const first = steps < 0; steps = h.steps; if (!first) api.step(h.run, h.tunnel); }
    },
    step(run, tun) { const m = marks.steps; if (!B.steps || !m || !m.length) return; const [a, z] = m[Math.floor(Math.random() * m.length)]; const s = node("BufferSource", { buffer: B.steps }), g = node("Gain", { gain: 0 }), r = rnd(0.93, 1.06) * (run ? 0.92 : 1); s.playbackRate.value = r;
      chain(s, F("highpass", 90, 0.6), g, all); if (tun > 0.05) g.connect(verb); const t = now() + 0.01, len = (z - a) / r, vv = 0.3 * (run ? 1.3 : 1) * rnd(0.8, 1.1); g.gain.setValueAtTime(vv, t); g.gain.setValueAtTime(vv, t + len - 0.05); g.gain.linearRampToValueAtTime(0, t + len); s.start(t, a, z - a); s.stop(t + len + 0.05); },
    quiet() { if (mixNow) { mixNow = 0; to(all.gain, 0, 0.25); } top.quiet(); },
    get loaded() { return Object.keys(B).length; }, marks, all, BEDS, band, top,
  };
  return api;
}
