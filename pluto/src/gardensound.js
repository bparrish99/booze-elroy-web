// The garden, heard (the owner, 2026-12-17: "steps, wildlife, a light breeze outside, all the good stuff. Use real sounds for the environment when possible,
// but only if they don't obviously repeat. I'd rather fake sounds that don't repeat than a noticeable loop").
// So nothing here is a loop. Every bed (birdsong, leaves in the wind, crickets, bees) is a COLLAGE: overlapping windows of a few seconds cut at random from
// several long real recordings, each at a slightly different pitch, crossfaded (equal power), so the order is never the same twice. The woodpecker's
// drumming and the owl are single calls from the recordings, now and then, from somewhere round you. Footsteps: each step a different real one, picked by
// what's underfoot (gravel walks, lawns and the wood's floor, stone in the house and on the stairs). The breeze under it all is made here (noise that
// swells with the same gusts the flowers sway to). All recordings CC0, from freesound.org (previews, cut by whole MP3 frames):
// birds1 853112 (hoshisato: blackcap, nightingale, robin, chaffinch), birds2 385280 (bajko: forest, spring afternoon), birds3 118464 (Bansemer: songbirds,
// a mourning dove, a woodpecker), leaves1 523389 (Anya_Media: trees rustling in the wind), leaves2 378725 (lunchmoney), leaves3 347557 (Kinoton),
// crickets1 522299 (Defelozedd94), crickets2 333221 (hdfreema: night crickets), bees1 93571 (pete668: bees round flowers), bees2 152789 (Cheeseheadburger:
// bumblebees on blossom), woodpecker 102972 (DjangoAltona), owl 398734 (Anthousai), gravel 274832 (rempen), grass 206030 (Yuval), stone 208103 (Phil25),
// stone2 521590 (Fission9). Turned down: 187912 (one bird chirping on a steady beat: it would sound like a loop), 415646 (swans honking).
import { lanes, unsnap, even } from "./soundbeds.js";
import birds1U from "./garden/birds1.mp3";
import birds2U from "./garden/birds2.mp3";
import birds3U from "./garden/birds3.mp3";
import leaves1U from "./garden/leaves1.mp3";
import leaves2U from "./garden/leaves2.mp3";
import leaves3U from "./garden/leaves3.mp3";
import crickets1U from "./garden/crickets1.mp3";
import crickets2U from "./garden/crickets2.mp3";
import bees1U from "./garden/bees1.mp3";
import bees2U from "./garden/bees2.mp3";
import woodU from "./garden/woodpecker.mp3";
import owlU from "./garden/owl.mp3";
import gravelU from "./garden/gravel.mp3";
import grassU from "./garden/grass.mp3";
import stoneU from "./garden/stone.mp3";
import stone2U from "./garden/stone2.mp3";
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// (calm: the motel's way with the same recordings: soundbeds.js; the garden's own is as it was)
export function makeGardenSound(ctx, { calm = false } = {}) {
  const node = (t, o = {}) => { const n = ctx["create" + t](); for (const k in o) if (n[k] instanceof AudioParam) n[k].value = o[k]; else n[k] = o[k]; return n; }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n.at(-1); };
  const now = () => ctx.currentTime, to = (p, v, tc = 0.5) => p.setTargetAtTime(v, now(), tc), F = (type, frequency, Q = 0.7) => node("BiquadFilter", { type, frequency, Q });
  // all of it -> (indoors: duller) -> the speakers. `out` is what's outside; the steps go straight to `all`
  const MASTER = 0.35; /* (everything a third of where it started: the owner, "blisteringly loud") */ const all = node("Gain", { gain: 0 }), outF = F("lowpass", 18000, 0.5), out = node("Gain", { gain: 1 }); chain(out, outF, all, ctx.destination);
  // a little air round the things heard from a distance (the woodpecker, the owl): a short outdoor tail
  const ir = ctx.createBuffer(2, ctx.sampleRate * 2.5, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const t = i / ctx.sampleRate; l += (Math.random() * 2 - 1 - l) * 0.3; d[i] = l * Math.exp(-t * 2.4) * Math.min(1, t * 60) * 0.6; } }
  const verb = node("Convolver", { buffer: ir }); chain(verb, F("lowpass", 3500), node("Gain", { gain: 0.5 }), out);
  const B = {}, load = (k, u, f) => fetch(u).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).then(async (b) => { B[k] = f ? await f(b) : b; }).catch(() => {});
  // each recording brought to the same loudness (its RMS), so the mix's levels are ours
  const level = (b, want = 0.1) => { let q = 0, n = 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i += 4) { q += d[i] * d[i]; n++; } } const k = want / (Math.sqrt(q / n) || 1); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } return b; };
  const peak = (b, want) => { let m = 0; for (let c = 0; c < b.numberOfChannels; c++) for (const v of b.getChannelData(c)) m = Math.max(m, Math.abs(v)); const k = want / (m || 1); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } return b; }; // (single calls: by their loudest moment)
  // the loud moments of a recording (a footstep, a burst of drumming): where its 10 ms envelope rises over `over` times its median, merged across gaps under `gap` s
  const hits = (b, over, gap, pre, post) => { const d = b.getChannelData(0), H = Math.floor(b.sampleRate / 100), env = []; for (let i = 0; i + H <= d.length; i += H) { let m = 0; for (let j = 0; j < H; j++) m = Math.max(m, Math.abs(d[i + j])); env.push(m); }
    const med = [...env].sort((a, c) => a - c)[env.length >> 1] || 1e-4, top = Math.max(...env), thr = Math.max(med * over, top * 0.12), out = []; let on = -1, last = -1;
    env.forEach((v, i) => { if (v > thr) { if (on < 0 || (i - last) / 100 > gap) { if (on >= 0) out.push([on / 100 - pre, last / 100 + post]); on = i; } last = i; } }); if (on >= 0) out.push([on / 100 - pre, last / 100 + post]);
    return out.map(([a, z]) => [Math.max(0, a), Math.min(b.duration, z)]).filter(([a, z]) => z - a > 0.08); };
  const marks = {};
  load("birds1", birds1U, level); load("birds2", birds2U, level); load("birds3", birds3U, level); const leafy = calm ? async (b) => level(even(await unsnap(b))) : level; load("leaves1", leaves1U, leafy); load("leaves2", leaves2U, leafy); load("leaves3", leaves3U, leafy);
  load("crickets1", crickets1U, level); load("crickets2", crickets2U, level); load("bees1", bees1U, level); load("bees2", bees2U, level); load("owl", owlU, (b) => peak(b, 0.5));
  load("wood", woodU, (b) => { peak(b, 0.5); marks.wood = hits(b, 4, 0.5, 0.15, 0.5).filter(([a, z]) => z - a < 4); return b; });
  for (const [k, u] of [["gravel", gravelU], ["grass", grassU], ["stone", stoneU], ["stone2", stone2U]]) load(k, u, (b) => { peak(b, 0.6); marks[k] = hits(b, 3, 0.18, 0.015, 0.3).map(([a, z]) => [a, Math.min(z, a + 0.45)]); return b; });
  // ---- the beds: a collage each
  const fadeIn = new Float32Array(32).map((_, i) => Math.sin((i / 31) * Math.PI / 2)), fadeOut = fadeIn.slice().reverse();
  const bed = (keys, o) => { const g = node("Gain", { gain: 0 }), b = { keys, g, next: 0, ...o }; chain(g, ...(o.chain || []), out); return b; };
  const BEDS = { birds: bed(["birds1", "birds2", "birds3"], { len: [6, 11], xf: 2.2, rate: [0.96, 1.04], wide: 0.7, chain: [F("highpass", 260, 0.6)] }),
    leaves: bed(["leaves1", "leaves2", "leaves3"], { len: [3, 6], xf: 1.5, rate: [0.9, 1.08], wide: 0.8, chain: [F("highpass", 170, 0.6), ...(calm ? [node("BiquadFilter", { type: "highshelf", frequency: 4200, gain: -3 })] : [])] }), /* (the pines: a little less hiss than leaves. It was 8 dB less for a day: "I feel we/I cut the richness a bit too much ... bring a little more high-end into it", the owner, 2026-12-29; the crackle was the snaps, and `unsnap` holds those) */
    crickets: bed(["crickets1", "crickets2"], { len: [5, 9], xf: 2, rate: [0.97, 1.03], wide: 0.8, chain: [F("highpass", 1500, 0.6)] }),
    bees: bed(["bees1", "bees2"], { len: [4, 8], xf: 1.6, rate: [0.93, 1.07], wide: 0.6, chain: [F("highpass", 120, 0.6)] }) };
  const grain = (b, t) => { const have = b.keys.filter((k) => B[k]); if (!have.length) return false; const buf = B[have[Math.floor(Math.random() * have.length)]], len = rnd(...b.len), r = rnd(...b.rate), span = len * r;
    if (buf.duration < span + 0.1) return false; const s = node("BufferSource", { buffer: buf }), e = node("Gain", { gain: 0 }), p = node("StereoPanner", { pan: rnd(-b.wide, b.wide) }); s.playbackRate.value = r; chain(s, e, p, b.g);
    e.gain.setValueCurveAtTime(fadeIn, t, b.xf); e.gain.setValueCurveAtTime(fadeOut, t + len - b.xf, b.xf); s.start(t, rnd(0, buf.duration - span), span); s.stop(t + len + 0.05); b.next = t + len - b.xf; return true; };
  const LN = calm ? lanes(ctx) : null; if (calm) for (const b of Object.values(BEDS)) b.keys.forEach((k, i, a) => LN.add(() => B[k], b.g, { pan: (i / Math.max(1, a.length - 1) - 0.5) * 1.1, gain: 1 / Math.sqrt(a.length) }));
  const feed = () => { if (calm) { LN.feed(); return; } for (const b of Object.values(BEDS)) { if (b.next < now()) b.next = now() + 0.05; let n = 0; while (b.next < now() + 1.5 && n++ < 4) if (!grain(b, b.next)) break; } };
  // ---- the breeze (made: noise swelling with the gusts; a long buffer at a drifting speed, so it never comes round the same)
  const sr = ctx.sampleRate, noise = ctx.createBuffer(2, sr * 23, sr); for (let c = 0; c < 2; c++) { const d = noise.getChannelData(c), n = sr * 2, tail = new Float32Array(n); let l = 0; for (let i = 0; i < d.length + n; i++) { l = 0.985 * l + 0.12 * (Math.random() * 2 - 1); if (i < d.length) d[i] = l; else tail[i - d.length] = l; } for (let i = 0; i < n; i++) { const t = i / n * Math.PI / 2; d[i] = d[i] * Math.sin(t) + tail[i] * Math.cos(t); } } /* (its end runs into its beginning: there was a small thud every time round) */
  const breezeG = node("Gain", { gain: 0 }), breezeF = F("lowpass", 420, 0.5), bs = node("BufferSource", { buffer: noise, loop: true }); chain(bs, F("highpass", 70, 0.5), breezeF, breezeG, out); bs.start(0, rnd(0, 20));
  // ---- the pines' sough, under their rustle: the smooth rush of wind through needles, opening up as a gust comes (made: not one snap in it, so it can carry the high end)
  const SOUGH = 0.8, pines = calm ? (() => { const g = node("Gain", { gain: 0 }), f = F("lowpass", 3000, 0.3); chain(f, g, out); for (const [pan, sec] of [[-0.7, 17.3], [0.7, 21.9]]) { const b = ctx.createBuffer(1, Math.floor(sr * sec), sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = node("BufferSource", { buffer: b, loop: true }); s.playbackRate.value = rnd(0.94, 1.03); chain(s, F("highpass", 420, 0.4), F("peaking", 1500, 0.5), node("StereoPanner", { pan }), f); s.start(0, rnd(0, sec)); } return { g, f }; })() : null;
  // ---- things heard now and then, from a place round you
  let ear = { x: 0, z: 0, yaw: 0 };
  const call = (buf, off, dur, x, z, loud, rate = 1) => { const dx = x - ear.x, dz = z - ear.z, d = Math.hypot(dx, dz), side = Math.sin(Math.atan2(dz, dx) - ear.yaw); const s = node("BufferSource", { buffer: buf }), f = F("lowpass", 16000 * Math.pow(1800 / 16000, clamp(d / 70, 0, 1)), 0.5), g = node("Gain", { gain: 0 }), p = node("StereoPanner", { pan: clamp(side, -1, 1) * 0.85 });
    s.playbackRate.value = rate; chain(s, f, g, p, out); const wet = node("Gain", { gain: clamp(d / 40, 0.15, 0.8) }); p.connect(wet); wet.connect(verb); const t = now() + 0.05, len = dur / rate; g.gain.setValueAtTime(0, t); const soft = calm && len > 1.4; g.gain.linearRampToValueAtTime(loud * 14 / (14 + d), t + (soft ? 0.4 : 0.03)); g.gain.setValueAtTime(loud * 14 / (14 + d), t + len - (soft ? 0.7 : 0.08)); /* (calm: the recording's own hush eased in and out too) */ g.gain.linearRampToValueAtTime(0, t + len); s.start(t, off, dur); s.stop(t + len + 0.05); };
  let woodT = rnd(15, 40), owlT = rnd(30, 90), steps = -1, mixNow = 0;
  const wind = { leaves: BEDS.leaves.g, sough: pines && pines.g };
  const api = { wind,
    // h: where you are and what's round you (garden.js hear()); on: in the garden at all
    frame(dt, h) {
      if (ctx.state !== "running") return; ear = h; feed(); const day = sm(-0.08, 0.1, h.sunY), night = 1 - sm(-0.16, 0.0, h.sunY), dawn = h.morning ? 1 - sm(0.05, 0.35, h.sunY) : 0, duck = h.game ? 0.45 : 1, gust = h.gust;
      if (mixNow < 1) { mixNow = 1; to(all.gain, MASTER, 1.2); }
      to(outF.frequency, h.house ? 2600 : 18000, 0.6); to(out.gain, (h.house ? 0.6 : 1) * duck, 0.6);
      to(BEDS.birds.g.gain, 0.42 * (h.song === undefined ? day : h.song * sm(0.02, 0.2, h.sunY)) /* (the motel's own share of birds: motelsound.js) */ * (0.75 + 0.25 * h.woods + 0.5 * dawn), 1.5);
      if (pines) { const w = (0.05 + 0.07 * h.woods) * (0.06 + 1.14 * gust); to(BEDS.leaves.g.gain, w * 2.8, 1.6); to(pines.g.gain, w * SOUGH * (0.4 + 0.9 * gust), 1.6); to(pines.f.frequency, 1800 + 4200 * gust, 1.6); } /* (by the dumpster the trees "are clearly being rustled by a stiff breeze, but I cannot really hear it", the owner, 2026-12-29: louder, and it comes and goes with the gusts that move them) */ else
      to(BEDS.leaves.g.gain, (0.05 + 0.07 * h.woods) * (0.6 + 0.4 * gust), 1.5); /* (a gentle rustle: at first it was a rushing wind, "it should be pretty peaceful in the woods": the owner) */
      to(BEDS.crickets.g.gain, 0.24 * night * (0.7 + 0.3 * h.woods), 2);
      to(BEDS.bees.g.gain, 0.2 * day * h.flowers, 1);
      to(breezeG.gain, 0.015 * (1 - 0.7 * h.woods) * (0.4 + 0.6 * gust), 1.5); to(breezeF.frequency, 260 + 380 * gust, 0.8); bs.playbackRate.setTargetAtTime(0.85 + 0.3 * gust, now(), 2);
      // the woodpecker (by day, in or near the wood), the owl (at night)
      woodT -= dt; if (woodT < 0) { woodT = rnd(25, 80); const m = marks.wood; if (B.wood && m && m.length && day > 0.5) { const [a, z] = m[Math.floor(Math.random() * m.length)], ang = rnd(0, 2 * Math.PI), d = h.woods > 0.5 ? rnd(14, 40) : rnd(45, 80); call(B.wood, a, z - a, h.x + Math.cos(ang) * d, Math.max(48, h.z + Math.sin(ang) * d), 0.55, rnd(0.95, 1.05)); } }
      owlT -= dt; if (owlT < 0) { owlT = rnd(45, 140); if (B.owl && night > 0.6 && h.song === undefined) { const ang = rnd(0, 2 * Math.PI), d = rnd(30, 70); call(B.owl, 0, B.owl.duration, h.x + Math.cos(ang) * d, Math.max(48, h.z + Math.sin(ang) * d), 0.35, rnd(0.94, 1.04)); } }
      // a footstep for every one taken
      if (h.steps !== steps) { const first = steps < 0; steps = h.steps; if (!first && h.surface) api.step(h.surface, h.run); }
    },
    step(surface, run) { const keys = surface === "stone" ? ["stone", "stone2"] : [surface], have = keys.filter((k) => B[k] && marks[k] && marks[k].length); if (!have.length) return; const k = have[Math.floor(Math.random() * have.length)], m = marks[k], [a, z] = m[Math.floor(Math.random() * m.length)];
      const s = node("BufferSource", { buffer: B[k] }), g = node("Gain", { gain: 0 }), r = rnd(0.93, 1.07) * (run ? 0.9 : 1); s.playbackRate.value = r; /* (running: a little lower, heavier) */ chain(s, F("highpass", 90, 0.6), g, all); const t = now() + 0.01, len = (z - a) / r, v = ({ gravel: 0.32, grass: 0.3, stone: 0.26, stone2: 0.26 })[k] * (run ? 1.3 : 1) * rnd(0.8, 1.1);
      g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + len - 0.05); g.gain.linearRampToValueAtTime(0, t + len); s.start(t, a, z - a); s.stop(t + len + 0.05); },
    quiet() { if (mixNow) { mixNow = 0; to(all.gain, 0, 0.25); } },
    get loaded() { return Object.keys(B).length; }, marks, all,
  };
  return api;
}
