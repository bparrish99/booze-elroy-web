// CHERRY ON TOP, heard (2026-12-19). The owner: a grand piano, but "soft background music ... No real music recordings": cocktail piano made here as it
// plays, Blinky at the keys. A slow ballad in D-flat at 64, rubato: the left hand a low root and a rolled shell, the right hand a melody that wanders the
// chord's tones and the pentatonic, sometimes a broken chord rising; a 32-bar tune (A A B A), round and round, new every chorus. The piano itself: each
// note a few stretched partials (a real string's are a little sharp going up), each dying away at its own rate, a felt hammer's knock, a room round it.
// Heard only up there, from the piano as the ring carries it round; soft under the room.
// The elevator: its arrival a real glass's ding (freesound 467299, XfiXy8: "Elevator Ding", a wine glass flicked, CC0): once going up, twice coming down,
// as elevators do. Its ride and its doors made here (the owner, 2026-12-20: the recorded ride and door "clunky and bad. declasse... a less mechanical-sounding
// option"): a luxury express is all but silent: air rushing past in the shaft, brighter and fuller with the speed, nothing that
// knocks or grinds; the doors a soft hush as they glide. (The office building's ride, freesound 633121, and the Chicago door, 476800, were these before.)
import dingU from "./city/liftding.mp3";
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function makeTopSound(ctx) {
  const node = (t, o = {}) => { const n = ctx["create" + t](); for (const k in o) if (n[k] instanceof AudioParam) n[k].value = o[k]; else n[k] = o[k]; return n; }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }, sr = ctx.sampleRate;
  const out = node("Gain", { gain: 0 }); out.connect(ctx.destination);
  // ---- the piano, in a room
  const pAll = node("Gain", { gain: 0 }), pPan = node("StereoPanner", {}), tone = node("BiquadFilter", { type: "lowpass", frequency: 2600, Q: 0.3 }), hp = node("BiquadFilter", { type: "highpass", frequency: 95, Q: 0.5 }), warm = node("BiquadFilter", { type: "peaking", frequency: 320, Q: 0.8, gain: 3 }); chain(pAll, hp, warm, tone, pPan, out); /* (the owner: "too trebly and 60-cycle tone ... not so shrill": the top rolled off, the hum cut, a little body) */
  const ir = ctx.createBuffer(2, Math.floor(sr * 2.2), sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { l += ((Math.random() * 2 - 1) - l) * 0.35; d[i] = l * (1 - i / d.length) ** 2.6 * Math.min(1, i / (sr * 0.012)); } }
  const room = node("Convolver", { buffer: ir }), wet = node("Gain", { gain: 0.42 }), dry = node("Gain", { gain: 1 }), bus = node("Gain", { gain: 1 }); chain(bus, dry, pAll); chain(bus, room, wet, pAll);
  const noise = ctx.createBuffer(1, sr, sr); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const note = (t, m, v, len) => { const f = hz(m), T0 = clamp(4.2 * (220 / f) ** 0.55, 0.7, 7), g = node("Gain", { gain: 0 }), lp = node("BiquadFilter", { type: "lowpass", frequency: clamp(f * (2.2 + 3.5 * v), 500, 3800), Q: 0.2 }); chain(lp, g, bus);
    const end = t + Math.min(len, T0 * 2.5) + 0.25, n = f > 1400 ? 3 : f > 700 ? 5 : 7;
    const low = clamp((300 - f) / 220, 0, 1); /* (a real piano's bass is mostly its overtones: a pure low fundamental is a hum) */
    for (let k = 1; k <= n; k++) { const fk = k * f * Math.sqrt(1 + 0.00045 * k * k); if (fk > 4500) break; for (const dt2 of k <= 3 ? [-1, 1] : [0]) { const o = node("Oscillator", { frequency: fk }), a = node("Gain", { gain: 0 }), amp = (k <= 3 ? 0.6 : 1) * 0.1 * v * (k === 1 ? 1 - 0.65 * low : (0.5 + 0.25 * v) * (k === 2 ? 1 + 0.4 * low : 1) / k ** 1.6); o.detune.value = dt2 * (0.8 + 0.6 * Math.random()); chain(o, a, lp); const tau = T0 / (1 + 0.9 * (k - 1)); /* (two strings a hair apart for the lower partials: the slow shimmer a real one has) */
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(amp, t + 0.006); a.gain.setTargetAtTime(amp * 0.45, t + 0.004, 0.08 + 0.15 / k); a.gain.setTargetAtTime(0, t + 0.2, tau * 0.5); o.start(t); o.stop(end + 0.4); } }
    g.gain.setValueAtTime(1, t); g.gain.setValueAtTime(1, t + len); g.gain.setTargetAtTime(0, t + len, 0.12); /* (a damper lifting off: the note held its length, then let go) */
    const h = node("BufferSource", { buffer: noise }), hb = node("BiquadFilter", { type: "bandpass", frequency: Math.min(4000, f * 3), Q: 1.2 }), hg = node("Gain", { gain: 0 }); chain(h, hb, hg, bus); hg.gain.setValueAtTime(0.005 * v, t); hg.gain.exponentialRampToValueAtTime(0.0002, t + 0.04); h.start(t, rnd(0, 0.8)); h.stop(t + 0.06); }; /* (the felt hammer's knock) */
  // ---- the tune's changes: a bar a chord, [root (MIDI, low), its tones (semitones over the root), the scale to sing in]
  const maj9 = [4, 7, 11, 14], m9 = [3, 7, 10, 14], dom13 = [4, 10, 14, 21], m7b5 = [3, 6, 10], dom7b9 = [4, 10, 13];
  const A = [[37, maj9], [46, m9], [39, m9], [44, dom13], [41, [3, 7, 10, 14]], [46, dom7b9], [39, m9], [44, dom13]], B = [[42, maj9], [43, m7b5], [41, m9], [46, m9], [39, m9], [44, dom13], [37, maj9], [44, dom13]];
  const FORM = [...A, ...A, ...B, ...A], BPM = 64, BEAT = 60 / BPM, PENT = [1, 3, 5, 8, 10]; /* (D-flat's pentatonic: the black keys) */
  let bar = 0, due = 0, timer = 0, on = false, seen = -10, lastTop = 75, t0 = 0, beats = 0;
  const playBar = (t, [root, tones], i) => { const rb = (x) => t + x * BEAT + rnd(-0.015, 0.02), q = i % 8;
    // the left hand: the root low, then the shell rolled up on 2 (or a walking tenth now and then)
    let r = root; while (r > 50) r -= 12; while (r < 38) r += 12; /* (the bass up a few notes: less rumble) */ note(rb(0), r, rnd(0.5, 0.62), BEAT * 1.9); if (Math.random() < 0.35) note(rb(2), r + 7, rnd(0.35, 0.45), BEAT * 1.8);
    const shell = tones.slice(0, 3).map((x) => root + 12 + x).map((m) => { while (m > 66) m -= 12; while (m < 50) m += 12; return m; }).sort((a, b) => a - b); shell.forEach((m, k) => note(rb(1 + k * 0.06), m, rnd(0.3, 0.4), BEAT * 2.7));
    // the right hand: chord tones and the pentatonic, an octave or so up, in a few shapes
    const pool = []; for (let m = 63; m <= 81; m++) { const pc = ((m - root) % 12 + 12) % 12, pk = (((m - 1) % 12) + 12) % 12; if (tones.map((x) => x % 12).includes(pc) || PENT.includes(pk)) pool.push(m); } const near = (m) => pool.reduce((a, c) => (Math.abs(c - m) < Math.abs(a - m) ? c : a), pool[0]);
    const shape = q === 7 ? "rest" : Math.random() < 0.18 ? "arp" : Math.random() < 0.2 ? "sigh" : "line";
    if (shape === "arp") { const base = near(lastTop - 7); let m = base; for (let k = 0; k < 6; k++) { note(rb(2 + k * 0.33), m, rnd(0.32, 0.42), BEAT * 2); m = pool.find((x) => x > m + 2) || m; } lastTop = m; return; } /* (a broken chord rising) */
    if (shape === "rest") { if (Math.random() < 0.5) note(rb(2.5), near(lastTop), rnd(0.3, 0.38), BEAT * 1.5); return; }
    const n = shape === "sigh" ? 2 : Math.floor(rnd(2, 5)), at = [0, 0.5, 1, 1.5, 2, 2.5, 3].filter(() => Math.random() < 0.55).slice(0, n); if (!at.length) at.push(0.5);
    for (const b of at) { lastTop = clamp(near(lastTop + pick([-5, -3, -2, -2, 2, 2, 3, 4, -7])), 65, 79); /* (the melody in the middle of the keyboard, not up in its tinkle) */ const v = rnd(0.38, 0.55); note(rb(b), lastTop, v, BEAT * (b === at[at.length - 1] ? 2.2 : 0.9)); if (Math.random() < 0.3) note(rb(b), lastTop - (Math.random() < 0.5 ? 12 : pick([3, 4, 5])), v * 0.6, BEAT * 0.9); } /* (sometimes doubled below, an octave or a third) */ };
  const tick = () => { if (ctx.state !== "running") return; const t = ctx.currentTime; if (on && performance.now() / 1000 - seen > 0.6) { on = false; pAll.gain.setTargetAtTime(0, t, 0.4); } if (!on) return; if (due < t) { due = t + 0.15; t0 = due - beats * BEAT; }
    while (due < t + 1.2) { playBar(due, FORM[bar % FORM.length], bar); bar++; beats += 4; due += 4 * BEAT * (bar % 8 === 0 ? 1.08 : 1); } }; /* (a breath at each section's end) */
  // ---- the elevator: its ride, its ding
  const BUF = {}, load = (k, u, f) => fetch(u).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).then((b) => { BUF[k] = f ? f(b) : b; }).catch(() => {});
  const rideG = node("Gain", { gain: 0 }), rideLP = node("BiquadFilter", { type: "lowpass", frequency: 1800, Q: 0.4 }); chain(rideLP, rideG, out); let ride = null;
  const seam = (b, xf = 1.2) => { const n = Math.floor(xf * b.sampleRate), L = b.length - n, o = ctx.createBuffer(1, L, b.sampleRate), d = o.getChannelData(0), s0 = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = s0[i]; for (let i = 0; i < n; i++) { const q = i / n; d[i] = s0[i] * Math.sin(q * Math.PI / 2) + s0[L + i] * Math.cos(q * Math.PI / 2); } return o; };
  const level = (b, want) => { let q = 0, n = 0; const d = b.getChannelData(0); for (let i = 0; i < d.length; i += 4) { q += d[i] * d[i]; n++; } const k = want / (Math.sqrt(q / n) || 1); for (let c = 0; c < b.numberOfChannels; c++) { const e = b.getChannelData(c); for (let i = 0; i < e.length; i++) e[i] *= k; } return b; };
  /* (the air in the shaft: soft brown noise through a gentle band that opens with the speed; no hum: a low one reads as mains hum, which the owner dislikes) */
  const air = ctx.createBuffer(2, sr * 4, sr); for (let c = 0; c < 2; c++) { const d = air.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } } const airB = seam(air, 0.8);
  ride = node("BufferSource", { buffer: airB, loop: true }); const airBP = node("BiquadFilter", { type: "bandpass", frequency: 320, Q: 0.5 }); chain(ride, airBP, rideLP); ride.start(0, Math.random() * 3);
  load("ding", dingU);
  const ding = (t, rate) => { if (!BUF.ding) return; const s = node("BufferSource", { buffer: BUF.ding }), g = node("Gain", { gain: 0.07 }); s.playbackRate.value = rate; chain(s, g, out); s.start(t); };
  const door = (t, k) => { const s = node("BufferSource", { buffer: airB }), bp = node("BiquadFilter", { type: "bandpass", frequency: 700, Q: 0.6 }), g = node("Gain", { gain: 0 }), D = 1.5; bp.frequency.setValueAtTime(520, t); bp.frequency.linearRampToValueAtTime(900, t + D * 0.5); bp.frequency.linearRampToValueAtTime(600, t + D);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k * 0.55, t + 0.45); g.gain.linearRampToValueAtTime(0, t + D); chain(s, bp, g, out); s.start(t, Math.random() * 2); s.stop(t + D + 0.05); }; /* (a hush as they glide, swelling and gone: no slide, no stop) */
  let dings = -1, mix = 0, lastD = 0, dDir = 0;
  return {
    beat: () => (on ? (ctx.currentTime - t0) / BEAT : performance.now() / 1000 * 1.07),
    // h: city.js hear() (where you are, which floor, the lift), pianoAt: where the piano is now
    frame(dt, h, pianoAt) { if (ctx.state !== "running") return; const t = ctx.currentTime; if (!mix) { mix = 1; out.gain.setTargetAtTime(1, t, 0.5); }
      const L = h.lift; if (L) { { const dir = Math.sign(Math.round((L.D - lastD) * 1e4)); if (dir !== 0 && dir !== dDir && h.top > 0.3 && h.topLvl === L.lvl) door(t + 0.02, h.top > 0.8 && h.topLvl !== 1 || Math.hypot(h.x - 273.4, h.z - 56) < 1.4 ? 0.1 : 0.06); if (dir !== 0 || L.D <= 0 || L.D >= 1) dDir = dir; lastD = L.D; } /* (the doors: a real recording of an elevator's doors sliding, freesound 476800, jamie7001, CC0; each time they start to open or to close) */ if (dings < 0) dings = L.ding; if (L.ding !== dings) { dings = L.ding; if (h.top > 0.8) { ding(t + 0.05, 1); if (L.lvl === 0) ding(t + 0.75, 0.84); } } /* (once arriving up, twice down) */
        const v = Math.abs(L.v || 0), inCar = h.top > 0.8 && h.topLvl !== 1 || (h.topLvl === 1 && L.st === "ride"); const sp = Math.min(1, v / 24); rideG.gain.setTargetAtTime(inCar && L.st === "ride" ? 0.04 + 0.1 * sp : 0, t, 0.6); airBP.frequency.setTargetAtTime(240 + 420 * sp, t, 0.6); rideLP.frequency.setTargetAtTime(700 + 1300 * sp, t, 0.6); /* (slow to change: it glides up to speed and back down) */ }
      if (h.topLvl === 1 && h.top >= 1 && !(L && L.st === "ride" && L.lvl === 1)) { seen = /* (not on the way down: it played you all the way to the street (the owner, 2026-12-20)) */ performance.now() / 1000; if (!on) { on = true; bar = 8 * Math.floor(rnd(0, 4)); beats = bar * 4; clearInterval(timer); timer = setInterval(tick, 120); }
        const d = Math.hypot(pianoAt.x - h.x, pianoAt.z - h.z); pAll.gain.setTargetAtTime(0.5 * (0.55 + 0.45 / (1 + (d / 7) ** 2)), t, 0.3); pPan.pan.setTargetAtTime(clamp(Math.sin(Math.atan2(pianoAt.z - h.z, pianoAt.x - h.x) - h.yaw), -1, 1) * 0.35 * Math.min(1, d / 6), t, 0.3); } },
    quiet() { if (mix) { mix = 0; out.gain.setTargetAtTime(0, ctx.currentTime, 0.25); } },
  };
}
