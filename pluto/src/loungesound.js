// The base lounge's music (the owner, 2026-12-09: "really jazz up the lounge ... a little music"): a mellow downtempo tune made here as it plays, out of the two
// speakers by the window: an electric piano on a slow four-chord turn, a round bass, a soft kick, brushed hats and a shaker, now and then a few vibraphone notes over it.
// Loudest in the lounge, faint down the spine, muffled further off; it fades away by itself once frame() stops being called (you've left the base).
const rnd = (a, b) => a + Math.random() * (b - a);
export function makeLoungeMusic(ctx, LX = 44, DOOR = 36.8) { // (LX: the lounge's middle; DOOR: its doorway, both along x)
  const node = (t, o) => { const n = ctx["create" + t](); for (const k in o) if (n[k] instanceof AudioParam) n[k].value = o[k]; else n[k] = o[k]; return n; }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }, sr = ctx.sampleRate;
  const all = node("Gain", { gain: 0 }), muff = node("BiquadFilter", { type: "lowpass", frequency: 9000, Q: 0.4 }), pan = node("StereoPanner", {}); chain(all, muff, pan, ctx.destination);
  const ir = ctx.createBuffer(2, Math.floor(sr * 1.4), sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  const room = node("Convolver", { buffer: ir }), wet = node("Gain", { gain: 0.22 }); chain(room, wet, all);
  const mix = node("Gain", { gain: 1 }); mix.connect(all); mix.connect(room);
  const noise = ctx.createBuffer(1, sr, sr); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const hz = (m) => 440 * 2 ** ((m - 69) / 12), B = 60 / 86; // (86 to the minute; a step is an eighth)
  // the chords: Fmaj9, Em7, Dm9, Cmaj9 / G6, two bars each, voiced close round middle C
  const CH = [[53, [57, 60, 64, 67]], [52, [55, 59, 62, 66]], [50, [53, 57, 60, 64]], [48, [52, 55, 59, 62]]];
  const keys = (t, m, len, v) => { const g = node("Gain", { gain: 0 }), trem = node("Gain", { gain: 1 }), lfo = node("Oscillator", { frequency: 4.2 }), lg = node("Gain", { gain: 0.18 }); chain(lfo, lg, trem.gain); chain(g, trem, mix);
    for (const [k, a] of [[1, 1], [2, 0.22], [3, 0.05]]) { const o = node("Oscillator", { frequency: hz(m) * k, detune: rnd(-4, 4) }), q = node("Gain", { gain: a }); chain(o, q, g); o.start(t); o.stop(t + len + 0.6); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(v * 0.4, t + 0.5); g.gain.setTargetAtTime(0, t + len, 0.18); lfo.start(t); lfo.stop(t + len + 0.6); };
  const bass = (t, m, len) => { const o = node("Oscillator", { type: "triangle", frequency: hz(m) }), f = node("BiquadFilter", { type: "lowpass", frequency: 420, Q: 0.7 }), g = node("Gain", { gain: 0 }); chain(o, f, g, mix); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.02); g.gain.setTargetAtTime(0.05, t + 0.05, 0.2); g.gain.setTargetAtTime(0, t + len, 0.05); o.start(t); o.stop(t + len + 0.3); };
  const kick = (t) => { const o = node("Oscillator", { frequency: 110 }), g = node("Gain", { gain: 0 }); chain(o, g, mix); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.start(t); o.stop(t + 0.32); };
  const hiss = (t, f, q, len, v) => { const n = ctx.createBufferSource(), b = node("BiquadFilter", { type: "bandpass", frequency: f, Q: q }), g = node("Gain", { gain: 0 }); n.buffer = noise; chain(n, b, g, mix); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + len); n.start(t, rnd(0, 0.8)); n.stop(t + len + 0.02); };
  const vibe = (t, m, v) => { const o = node("Oscillator", { frequency: hz(m) }), o2 = node("Oscillator", { frequency: hz(m) * 4 }), g = node("Gain", { gain: 0 }), g2 = node("Gain", { gain: 0.06 }), vib = node("Oscillator", { frequency: 5.5 }), vg = node("Gain", { gain: hz(m) * 0.004 }); chain(vib, vg, o.frequency); chain(o, g, mix); chain(o2, g2, g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.6); for (const q of [o, o2, vib]) { q.start(t); q.stop(t + 1.7); } };
  const SCALE = [60, 62, 64, 67, 69, 72, 74, 76];
  let step = 0, due = 0, line = [], timer = 0, seen = -10, on = false;
  function play(t, n) { const bar = Math.floor(n / 8), q = n % 8, [root, ch] = CH[Math.floor(bar / 2) % 4], sw = q % 2 ? B * 0.08 : 0; // (a little swing on the offbeats)
    if (q === 0 && bar % 2 === 0) for (const [i, m] of ch.entries()) keys(t + i * 0.012, m, B * 7.4, 0.028);
    if (q === 5 && Math.random() < 0.5) for (const m of ch.slice(1)) keys(t + sw, m + (Math.random() < 0.3 ? 12 : 0), B * 1.4, 0.016);
    if (q === 0) bass(t, root - 12, B * 2.6); if (q === 3) bass(t + sw, root - 12 + (Math.random() < 0.5 ? 7 : 12), B * 0.9); if (q === 6) bass(t, root - 12 + (bar % 2 ? 5 : 7), B * 1.6);
    if (q === 0 || q === 4) kick(t); if (q === 4) hiss(t, 1800, 0.9, 0.16, 0.05); // (a brushed snare on the backbeat)
    hiss(t + sw, 8200, 1.2, q % 2 ? 0.05 : 0.09, q % 2 ? 0.018 : 0.03); if (Math.random() < 0.7) hiss(t + B / 2 + sw, 5200, 2, 0.04, 0.008);
    if (q === 0 && bar % 4 === 2) line = Math.random() < 0.7 ? Array.from({ length: 3 + Math.floor(Math.random() * 4) }, (_, i) => [i * (Math.random() < 0.3 ? 2 : 1), SCALE[Math.floor(Math.random() * SCALE.length)] + 12]) : [];
    const pos = n % 16; for (const [w, m] of line) if (w === pos % 8 && pos < 8) vibe(t + sw, m, 0.035); }
  const tick = () => { if (ctx.state !== "running") return; const t = ctx.currentTime; if (on && performance.now() / 1000 - seen > 0.6) { on = false; all.gain.setTargetAtTime(0, t, 0.4); } if (!on) return; if (due < t) due = t + 0.1; while (due < t + 0.5) { play(due, step++); due += B / 2; } };
  return {
    // me: where you are in the base (x, z, yaw); quiet: true while you play the machine
    frame(me, quiet) { const t = ctx.currentTime, d = Math.hypot(me.x - LX - 4, me.z), inLounge = me.x > DOOR, k = inLounge ? 1 / (1 + (d / 6) ** 2) * 0.9 + 0.1 : 0.06 / (1 + Math.max(0, DOOR - me.x) / 6);
      seen = performance.now() / 1000; if (!on) { on = true; step = Math.floor(rnd(0, 4)) * 16; clearInterval(timer); timer = setInterval(tick, 100); }
      all.gain.setTargetAtTime(0.75 * k /* (2.2 was too loud: the owner) */ * (quiet ? 0.35 : 1), t, 0.3); muff.frequency.setTargetAtTime(inLounge ? 9000 : 900, t, 0.3); pan.pan.setTargetAtTime(Math.sin(Math.atan2(-me.z, LX + 4 - me.x) - me.yaw) * 0.5, t, 0.2); },
  };
}
