// The cavern, heard (the owner, 2026-12-09: "synthesized cavern ambiance"; then "it's mostly about the beauty of the natural cavern": no creatures).
// All made here: the air moving through a huge space (noise, slowly breathing, never a steady note: no hum), the river (a babble of moving filters, louder
// and placed the nearer you are), water dripping somewhere, now and then a few drops together, everything in a long, open echo.
const rnd = (a, b) => a + Math.random() * (b - a);
export function makeCavernSound(ctx) {
  const node = (t, o) => { const n = ctx["create" + t](); for (const k in o) if (n[k] instanceof AudioParam) n[k].value = o[k]; else n[k] = o[k]; return n; }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n.at(-1); }, sr = ctx.sampleRate, now = () => ctx.currentTime;
  const all = node("Gain", { gain: 0 }), hushF = node("BiquadFilter", { type: "lowpass", frequency: 18000, Q: 0.5 }), hush = node("Gain", { gain: 1 }); chain(all, hushF, hush, ctx.destination); // (the grotto: everything out there heard through the rock, far and muffled)
  const noise = ctx.createBuffer(1, sr * 6, sr); { const d = noise.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + 0.029 * w; b1 = 0.985 * b1 + 0.032 * w; b2 = 0.95 * b2 + 0.048 * w; d[i] = (b0 + b1 + b2 + w * 0.05) * 2.2; } } // (pinkish)
  // the echo: long and open, a few early reflections off the far walls, then a slow tail
  const ir = ctx.createBuffer(2, sr * 6, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; l += (Math.random() * 2 - 1 - l) * 0.25; d[i] = l * Math.exp(-t * 0.95) * Math.min(1, t * 30) * 0.5; } for (const [t, a] of [[0.21, 0.5], [0.37, 0.35], [0.58, 0.3], [0.83, 0.22]]) { const k = Math.floor((t + rnd(-0.02, 0.02)) * sr); for (let j = 0; j < 600; j++) d[k + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / 150) * 0.5; } }
  const hall = node("Convolver", { buffer: ir }), wet = node("Gain", { gain: 0.9 }); chain(hall, node("BiquadFilter", { type: "lowpass", frequency: 4200 }), wet, all);
  const src = () => { const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true; n.start(0, rnd(0, 5)); return n; }, F = (type, frequency, Q = 0.7) => node("BiquadFilter", { type, frequency, Q });
  // air: two layers of soft noise, each breathing on its own slow wave
  const airLo = node("Gain", { gain: 0 }), airHi = node("Gain", { gain: 0 }); chain(src(), F("bandpass", 260, 0.5), F("lowpass", 700), airLo, all); airLo.connect(hall); chain(src(), F("bandpass", 2400, 0.4), airHi, all); airHi.connect(hall);
  // the river, a quiet stream (the owner: the first one "sounds like a jet engine"): a soft hiss of moving water and little bubbles, each a tiny rising
  // ping, more and louder the nearer you are, from the water's side
  const river = node("Gain", { gain: 0 }), pan = node("StereoPanner", { pan: 0 }); chain(river, pan, all); const rw = node("Gain", { gain: 0.25 }); river.connect(rw); rw.connect(hall);
  chain(src(), F("highpass", 700, 0.5), F("lowpass", 3800, 0.5), node("Gain", { gain: 0.35 }), river);
  const bubble = (t, loud, p) => { const o = node("Oscillator", { type: "sine" }), g = node("Gain", { gain: 0 }), s = node("StereoPanner", { pan: p }), f = rnd(450, 1700), len = rnd(0.018, 0.06); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * rnd(1.4, 2.2), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0002, t + len); chain(o, g, s, river); o.start(t); o.stop(t + len + 0.01); };
  const tone = (t, f0, f1, len, loud, p) => { const o = node("Oscillator", { type: "sine" }), g = node("Gain", { gain: 0 }), s = node("StereoPanner", { pan: p }); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0003, t + len); chain(o, g, s, all); s.connect(hall); o.start(t); o.stop(t + len + 0.02); };
  const drop = (t, far) => { const f = rnd(900, 2600), p = rnd(-0.9, 0.9), k = far ? 0.25 : 1; tone(t, f, f * rnd(0.45, 0.6), rnd(0.08, 0.16), rnd(0.006, 0.016) * k, p); if (Math.random() < 0.3) tone(t + 0.012, f * 1.9, f * 1.1, 0.05, 0.004 * k, p); };
  // the drone (the owner, 2026-12-09: "a mysterious, somewhat musical drone as you walk into the cavern, giving it some additional magnificence"): not a hum,
  // a slow chord of soft voices high enough to sing, each swelling and fading on its own long breath, the chord drifting from one to the next every half
  // minute or so, all of it in the hall; it blooms as you come in, then settles back under the cavern's own sounds
  const D = 146.83 / 2 ** (7 / 12), st = (n) => D * 2 ** (n / 12), /* (a fifth lower than at first: the owner, "deepen the tones ... less high-pitched top-end") */ CHORDS = [[0, 7, 14, 15, 19, 22], [-4, 3, 12, 19, 22, 26], [5, 12, 19, 20, 24, 27], [-2, 5, 10, 14, 17, 24]];
  const drone = node("Gain", { gain: 0 }); chain(drone, F("lowpass", 1300, 0.3), all); const dw = node("Gain", { gain: 1.4 }); drone.connect(dw); dw.connect(hall);
  const voices = CHORDS[0].map((n, i) => { const g = node("Gain", { gain: 0 }), p = node("StereoPanner", { pan: (i / 5) * 1.4 - 0.7 }), f = st(n), oscs = [["triangle", 0], ["sine", rnd(3, 6)], ["sine", -rnd(3, 6)]].map(([type, detune]) => { const o = node("Oscillator", { type, detune }); o.frequency.value = f; chain(o, node("Gain", { gain: type === "sine" ? 0.5 : 0.35 }), g); o.start(); return o; });
    chain(g, p, drone); return { g, oscs, per: rnd(9, 21), ph: rnd(0, 6.3), lvl: 1 / (1 + i * 0.25) }; });
  let chord = 0, chordT = rnd(25, 40), bloom = 0, wasIn = false;
  let mixNow = 0, dripT = 2, babT = 0, breath = rnd(0, 9);
  const to = (p, v, k = 0.4) => p.setTargetAtTime(v, now(), k);
  return {
    // mix: how far into the cavern (0 in the passage's mouth, 1 inside); rv: the river's nearness (0..1); rp: its side (-1 left .. 1 right); grotto: how far into the grotto (0 at its mouth, 1 in the room)
    frame(dt, mix, rv, rp, grotto = 0) {
      if (Math.abs(mix - mixNow) > 0.01 || mix === 0) { mixNow = mix; to(all.gain, mix * 0.9, 0.6); }
      if (mix < 0.1) wasIn = false; else if (mix > 0.6 && !wasIn) { wasIn = true; bloom = 1; }
      if (mix <= 0) return; breath += dt; bloom = Math.max(0, bloom - dt / 30);
      to(drone.gain, mix * (0.05 + 0.07 * bloom * bloom), 1.5);
      to(hush.gain, 1 - 0.88 * grotto, 0.8); to(hushF.frequency, 18000 * Math.pow(700 / 18000, grotto), 0.8); // (the grotto, "a hidden, quiet reprieve from the cacophony outside" (the owner, 2026-12-09): down the corridor the whole cavern, drone, river, air and its echo, fades and dulls as if through the rock, to an eighth and a muffle in the room)
      if ((chordT -= dt) < 0) { chordT = rnd(25, 45); chord = (chord + 1 + Math.floor(Math.random() * (CHORDS.length - 1))) % CHORDS.length; voices.forEach((v, i) => { const f = st(CHORDS[chord][i]), t = now() + i * rnd(0.4, 1.6); for (const o of v.oscs) { o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(o.frequency.value, t); o.frequency.exponentialRampToValueAtTime(f, t + rnd(5, 9)); } }); }
      for (const v of voices) { const w = 0.5 + 0.5 * Math.sin(breath * 6.283 / v.per + v.ph); to(v.g.gain, v.lvl * (0.25 + 0.75 * w * w), 1.2); }
      to(airLo.gain, 0.05 + 0.035 * Math.sin(breath * 0.13) + 0.02 * Math.sin(breath * 0.051 + 2), 1); to(airHi.gain, 0.006 + 0.004 * Math.sin(breath * 0.09 + 1), 1);
      to(river.gain, 0.004 + 0.07 * rv * rv, 0.5); to(pan.pan, rp * 0.6 * rv, 0.3);
      babT += dt * (2 + 26 * rv * rv); while (babT > 1) { babT -= 1; if (rv > 0.05) bubble(now() + rnd(0, 0.04), rnd(0.15, 0.6) * (Math.random() < 0.15 ? 1.8 : 1), rnd(-0.35, 0.35)); }
      if ((dripT -= dt) < 0) { dripT = rnd(0.8, 4.5); const t = now(), far = Math.random() < 0.6; drop(t, far); if (Math.random() < 0.15) for (let i = 1; i < 4; i++) drop(t + i * rnd(0.12, 0.35), true); }
    },
    quiet() { mixNow = 0; to(all.gain, 0, 0.2); },
  };
}
