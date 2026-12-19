// THE OTHER THREE, live at THE NINTH KEY (the owner, 2026-12-19: "just do something like your lounge music in the moon base"): an instrumental jazz trio made
// here as it plays: a tenor sax (Punky), an upright bass walking (Gronky), drums with the ride cymbal's swing, brushes and a feathered kick (Gunky).
// An original tune, a slow-burning minor blues in C at 126: the head twice, the sax blows a couple of choruses (new every time), a chorus with the sax out
// (bass and brushes), the head again, round and round. Heard from the stage in the room; through the door, muffled, on the steps; faintly on the corner.
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
export function makeJazz(ctx) {
  const node = (t, o) => { const n = ctx["create" + t](); for (const k in o) if (n[k] instanceof AudioParam) n[k].value = o[k]; else n[k] = o[k]; return n; }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }, sr = ctx.sampleRate;
  const all = node("Gain", { gain: 0 }), muff = node("BiquadFilter", { type: "lowpass", frequency: 9000, Q: 0.4 }), pan = node("StereoPanner", {}); chain(all, muff, pan, ctx.destination);
  const ir = ctx.createBuffer(2, Math.floor(sr * 1.1), sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.5; }
  const room = node("Convolver", { buffer: ir }), wet = node("Gain", { gain: 0.2 }); chain(room, wet, all); const mix = node("Gain", { gain: 1 }); mix.connect(all); mix.connect(room);
  const noise = ctx.createBuffer(1, sr * 2, sr); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const hz = (m) => 440 * 2 ** ((m - 69) / 12), B = 60 / 126, SW = 2 / 3; /* (a beat; where the swung "and" falls) */
  // the form: a minor blues in C, a bar each
  const FORM = [[36, 0], [41, 0], [36, 0], [36, 0], [41, 0], [41, 0], [36, 0], [36, 0], [44, 1], [43, 1], [36, 0], [43, 1]], TONES = [[0, 3, 7, 10], [0, 4, 7, 10]];
  // ---- the voices
  const bass = (t, m, len, v = 1) => { const o = node("Oscillator", { type: "triangle", frequency: hz(m) }), o2 = node("Oscillator", { frequency: hz(m) * 2 }), g2 = node("Gain", { gain: 0.25 }), f = node("BiquadFilter", { type: "lowpass", frequency: 900, Q: 0.8 }), g = node("Gain", { gain: 0 }); chain(o, f, g, mix); chain(o2, g2, f);
    f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(320, t + 0.25); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2 * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.07 * v, t + 0.22); g.gain.setTargetAtTime(0, t + len * 0.92, 0.04); for (const q of [o, o2]) { q.start(t); q.stop(t + len + 0.3); } };
  const hiss = (t, f, q, len, v, type = "bandpass") => { const n = node("BufferSource", { buffer: noise }), b = node("BiquadFilter", { type, frequency: f, Q: q }), g = node("Gain", { gain: 0 }); chain(n, b, g, mix); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0004, t + len); n.start(t, rnd(0, 1.5)); n.stop(t + len + 0.02); };
  const ride = (t, v) => { hiss(t, 7400, 0.6, 1.1, 0.035 * v); hiss(t, 11000, 0.8, 0.5, 0.02 * v, "highpass"); const g = node("Gain", { gain: 0 }), b = node("BiquadFilter", { type: "bandpass", frequency: 4200, Q: 3 }); chain(b, g, mix); g.gain.setValueAtTime(0.012 * v, t); g.gain.exponentialRampToValueAtTime(0.0003, t + 0.9);
    for (const f of [3150, 4730, 5890]) { const o = node("Oscillator", { type: "square", frequency: f * rnd(0.995, 1.005) }); o.connect(b); o.start(t); o.stop(t + 0.95); } };
  const kick = (t, v) => { const o = node("Oscillator", { frequency: 90 }), g = node("Gain", { gain: 0 }); chain(o, g, mix); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); g.gain.setValueAtTime(0.07 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.start(t); o.stop(t + 0.25); };
  const brush = (t, len, v) => { const n = node("BufferSource", { buffer: noise }), b = node("BiquadFilter", { type: "bandpass", frequency: 2600, Q: 0.7 }), g = node("Gain", { gain: 0 }); chain(n, b, g, mix); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * 0.4); g.gain.linearRampToValueAtTime(0, t + len); b.frequency.setValueAtTime(2200, t); b.frequency.linearRampToValueAtTime(3400, t + len); n.start(t, rnd(0, 1.5)); n.stop(t + len + 0.02); };
  const saxT = []; /* (when the sax is sounding: for Punky's swaying) */
  const sax = (t, m, len, v = 1) => { const f0 = hz(m), o = node("Oscillator", { type: "sawtooth", frequency: f0 }), o2 = node("Oscillator", { type: "square", frequency: f0 * 1.003 }), g2 = node("Gain", { gain: 0.35 }), lp = node("BiquadFilter", { type: "lowpass", frequency: 900, Q: 0.9 }), fm = node("BiquadFilter", { type: "peaking", frequency: 1150, Q: 1.4, gain: 6 }), g = node("Gain", { gain: 0 });
    chain(o, lp, fm, g, mix); chain(o2, g2, lp); const vib = node("Oscillator", { frequency: 5.2 }), vg = node("Gain", { gain: 0 }); chain(vib, vg); vg.connect(o.frequency); vg.connect(o2.frequency); vg.gain.setValueAtTime(0, t); if (len > 0.5) vg.gain.linearRampToValueAtTime(f0 * 0.006, t + len); /* (a little vibrato coming in on the long ones) */
    for (const q of [o, o2]) { q.frequency.setValueAtTime(f0 * 0.965, t); q.frequency.exponentialRampToValueAtTime(f0, t + 0.05); } /* (scooped up into each note) */
    const end = t + len, A = 0.075 * v; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(A, t + 0.035); g.gain.setTargetAtTime(A * 0.8, t + 0.06, 0.12); g.gain.setTargetAtTime(0, end, 0.035); lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(1500 + 700 * v, t + 0.06); lp.frequency.setTargetAtTime(1150 + 400 * v, t + 0.1, 0.2);
    const br = node("BufferSource", { buffer: noise }), bb = node("BiquadFilter", { type: "bandpass", frequency: 2400, Q: 0.8 }), bg = node("Gain", { gain: 0 }); chain(br, bb, bg, mix); bg.gain.setValueAtTime(0, t); bg.gain.linearRampToValueAtTime(0.006 * v, t + 0.02); bg.gain.setTargetAtTime(0.002 * v, t + 0.05, 0.1); bg.gain.setTargetAtTime(0, end, 0.03); br.start(t, rnd(0, 1.5)); br.stop(end + 0.3); /* (breath) */
    for (const q of [o, o2, vib]) { q.start(t); q.stop(end + 0.3); } saxT.push([t, end]); if (saxT.length > 40) saxT.shift(); };
  // ---- the tune (concert pitch; [beat in the chorus, length in beats, note])
  const R = (b0, ns) => ns.map(([b, l, m]) => [b0 + b, l, m]);
  const riff = [[0, SW, 67], [SW, 1 - SW, 70], [1, 1, 72], [2, SW, 70], [2 + SW, 1.2, 67]];
  const HEAD = [...R(0, riff), ...R(4, [[SW, 1 - SW, 63], [1, SW, 65], [1 + SW, 1.8, 67]]), ...R(8, riff), ...R(12, [[SW, 1 - SW, 63], [1, SW, 62], [1 + SW, 2, 60]]),
    ...R(16, [[0, SW, 65], [SW, 1 - SW, 68], [1, 1, 72], [2, SW, 68], [2 + SW, 1.2, 65]]), ...R(20, [[SW, 1 - SW, 63], [1, SW, 65], [1 + SW, 1.8, 68]]), ...R(24, riff), ...R(28, [[SW, 1 - SW, 63], [1, SW, 62], [1 + SW, 2, 60]]),
    ...R(32, [[0, SW, 68], [SW, 1 - SW, 72], [1, 1.5, 75], [2 + SW, 1 - SW, 72], [3, 0.9, 68]]), ...R(36, [[0, SW, 67], [SW, 1 - SW, 71], [1, 1.5, 74], [2 + SW, 1 - SW, 71], [3, 0.9, 67]]),
    ...R(40, [[0, SW, 63], [SW, 1 - SW, 62], [1, 2.2, 60]]), ...R(44, [[SW, 1 - SW, 62], [1, SW, 65], [1 + SW, 1 - SW, 67], [2, 1.6, 71]])];
  const SCALE = [55, 58, 60, 63, 65, 66, 67, 70, 72, 75]; /* (the C minor blues scale, G below middle C to E-flat an octave and a half up) */
  function solo() { const L = []; for (let seg = 0; seg < 6; seg++) { if (Math.random() < 0.22) continue; const [root, ty] = FORM[seg * 2], tones = TONES[ty].map((x) => (root + x) % 12);
      let b = seg * 8 + pick([0, SW, 1, 1 + SW, 2]), i = Math.floor(rnd(2, SCALE.length - 2)), n = Math.floor(rnd(4, 11)); while (n-- > 0 && b < seg * 8 + 7) { const last = n === 0, len = last ? rnd(1, 2) : Math.random() < 0.18 ? 1 : (b % 1 === 0 ? SW : 1 - SW);
        let m = SCALE[i]; if (last || b % 1 === 0) { const ct = SCALE.filter((x) => tones.includes(x % 12)); if (ct.length) m = ct.reduce((a, c) => (Math.abs(c - m) < Math.abs(a - m) ? c : a), ct[0]); } L.push([b, Math.min(len, seg * 8 + 7.8 - b), m]); b += len; i = Math.max(0, Math.min(SCALE.length - 1, i + pick([-2, -1, -1, 1, 1, 2, -3]))); } }
    return L; }
  // ---- playing it: a chorus is 48 beats; the plan says what the sax does in each
  const PLAN = ["head", "head", "solo", "solo", "out", "head"]; let chorus = 0, lines = HEAD, prevBass = 36, nb = 0, due = 0, t0 = 0, timer = 0, seen = -10, on = false;
  function beat(t, n) { const c = Math.floor(n / 48), q = n % 48, bar = Math.floor(q / 4), bt = q % 4, [root, ty] = FORM[bar], tones = TONES[ty], sw = (x) => t + x * B;
    if (q === 0) { chorus = c; const p = PLAN[c % PLAN.length]; lines = p === "head" ? HEAD : p === "solo" ? solo() : []; }
    // the bass: the root on one, chord tones, a step into the next bar's root on four
    { const next = FORM[(bar + 1) % 12][0]; let m; if (bt === 0) m = root; else if (bt === 3) m = next + pick([-1, 1, 7 - 12, -2]); else m = root + pick(tones.slice(1)) + (Math.random() < 0.2 ? 12 : 0); while (m - prevBass > 7) m -= 12; while (prevBass - m > 7) m += 12; if (m < 31) m += 12; if (m > 50) m -= 12; prevBass = m; bass(t, m, B * 0.95, bt === 0 ? 1 : 0.85); }
    // the drums: ding, ding-a, ding, ding-a on the ride, the hi-hat's chick on 2 and 4, the kick feathered, brushes and the odd snare
    ride(t, bt % 2 ? 1 : 0.8); if (bt % 2) { ride(sw(SW), 0.55); hiss(t, 3000, 1.2, 0.06, 0.03); } kick(t, 0.6); if (Math.random() < 0.18) hiss(sw(SW), 1800, 0.9, 0.12, rnd(0.02, 0.05)); brush(t, B * 0.9, 0.006);
    if (bar === 11 && bt >= 2 && Math.random() < 0.7) for (let k = 0; k < 3; k++) hiss(sw(k * SW / 1.5), 1600 + k * 300, 0.9, 0.1, 0.04); /* (a little fill into the next chorus) */
    for (const [b, l, m] of lines) if (b >= q && b < q + 1) sax(sw(b - q), m, l * B * 0.97, 0.85 + 0.15 * Math.random()); }
  const tick = () => { if (ctx.state !== "running") return; const t = ctx.currentTime; if (on && performance.now() / 1000 - seen > 0.6) { on = false; all.gain.setTargetAtTime(0, t, 0.4); } if (!on) return; if (due < t) { due = t + 0.1; t0 = due - nb * B; } while (due < t + 0.6) { beat(due, nb++); due += B; } };
  return { all,
    beat: () => (on ? (ctx.currentTime - t0) / B : performance.now() / 1000 * 2.1), blow: () => { const t = ctx.currentTime; return saxT.some(([a, b]) => t >= a && t <= b + 0.05) ? 1 : 0; },
    // h: city.js hear(): where you are; quiet: true while you play the machine
    frame(h, quiet) { const t = ctx.currentTime, SXp = 393.2, SZp = 441.4, dd = Math.hypot(h.x - h.barDoor.x, h.z - h.barDoor.z); if (!h.barRoom && dd > 75) return; /* (out of earshot: it stops by itself) */
      seen = performance.now() / 1000; if (!on) { on = true; nb = 48 * Math.floor(rnd(0, PLAN.length)); clearInterval(timer); timer = setInterval(tick, 100); }
      let k, f, tx = h.barDoor.x, tz = h.barDoor.z; if (h.barRoom) { const d = Math.hypot(h.x - SXp, h.z - SZp); k = 0.6 * (0.75 / (1 + (d / 6) ** 2) + 0.35); /* (a bit under the lounge's level: "2.2 was too loud" there) */ f = 11000; tx = SXp; tz = SZp; } else if (h.bar > 0) { k = 0.12 + 0.35 * (h.bar - 0.25) / 0.5; f = 700 + 2200 * (h.bar - 0.25) / 0.5; } else { k = 0.13 / (1 + (dd / 7) ** 2); f = 520; }
      all.gain.setTargetAtTime(0.8 * k * (quiet ? 0.35 : 1), t, 0.25); muff.frequency.setTargetAtTime(f, t, 0.25); pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, Math.sin(Math.atan2(tz - h.z, tx - h.x) - h.yaw))) * 0.5, t, 0.2); },
  };
}
