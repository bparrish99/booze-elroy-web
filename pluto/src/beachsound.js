// The beach beyond the portal (beach.js), heard: the surf in step with the waves you see (each one breaking, then its wash running up the sand and hissing
// back), a low roar of the sea further out, a light wind, now and then a gull far off. All synthesized; nothing hums. Louder near the water, from the sea's side.
export function makeBeachSound(ctx) {
  const sr = ctx.sampleRate, now = () => ctx.currentTime, rnd = (a, b) => a + Math.random() * (b - a);
  const all = ctx.createGain(); all.gain.value = 0; all.connect(ctx.destination); const pan = ctx.createStereoPanner(); pan.connect(all); const sea = ctx.createGain(); sea.connect(pan); // (the sea's voices, from its side)
  const white = ctx.createBuffer(1, sr * 4, sr), brown = ctx.createBuffer(1, sr * 6, sr); { const d = white.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const e = brown.getChannelData(0); let b = 0; for (let i = 0; i < e.length; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; e[i] = b * 3.5; } }
  const loop = (buf, to, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, rnd(0, 3)); return s; };
  const filt = (type, f, q, to) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.connect(to); return x; }, gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const ease = (p, v, k = 0.1) => p.setTargetAtTime(v, now(), k);
  const roarG = gain(0, sea); loop(brown, filt("lowpass", 380, 0.6, roarG), 0.8); // (the sea further out)
  const washG = gain(0, sea), washF = filt("highpass", 1400, 0.5, washG); loop(white, filt("lowpass", 7000, 0.5, washF)); // (the wash on the sand: a hiss rising and falling with it)
  const windG = gain(0, all), windF = filt("bandpass", 420, 0.7, windG); loop(brown, windF, 2.2);
  function crash(k) { const t = now(), s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), s2 = ctx.createBufferSource(), g2 = ctx.createGain(), f2 = ctx.createBiquadFilter(); // a wave breaking: a broad rush, and its weight under it
    s.buffer = white; f.type = "bandpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(450, t + 3); f.Q.value = 0.45; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.32 * k, t + 0.35); g.gain.exponentialRampToValueAtTime(0.001, t + 3.6); s.connect(f); f.connect(g); g.connect(sea); s.start(t, rnd(0, 2)); s.stop(t + 3.8);
    s2.buffer = brown; f2.type = "lowpass"; f2.frequency.value = 160; g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(0.5 * k, t + 0.2); g2.gain.exponentialRampToValueAtTime(0.001, t + 2.2); s2.connect(f2); f2.connect(g2); g2.connect(sea); s2.start(t, rnd(0, 4)); s2.stop(t + 2.4); }
  function gull() { const t = now() + 0.05, p = ctx.createStereoPanner(), g = ctx.createGain(), f = ctx.createBiquadFilter(); p.pan.value = rnd(-0.9, 0.9); f.type = "bandpass"; f.frequency.value = 1700; f.Q.value = 1.6; g.gain.value = 0; g.connect(p); p.connect(all); f.connect(g); // a gull far off: two to four falling cries
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), og = ctx.createGain(); o.type = "sawtooth"; o2.type = "triangle"; og.gain.value = 0.5; o.connect(f); o2.connect(og); og.connect(f); const n = 2 + Math.floor(Math.random() * 3), base = rnd(1150, 1500), loud = rnd(0.012, 0.03); let at = t;
    for (let i = 0; i < n; i++) { const len = rnd(0.28, 0.45), f0 = base * rnd(0.95, 1.08); for (const q of [o, o2]) { q.frequency.setValueAtTime(f0 * 0.8, at); q.frequency.linearRampToValueAtTime(f0, at + 0.05); q.frequency.exponentialRampToValueAtTime(f0 * 0.62, at + len); } g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + 0.04); g.gain.linearRampToValueAtTime(loud * 0.6, at + len * 0.7); g.gain.linearRampToValueAtTime(0, at + len); at += len + rnd(0.12, 0.3); }
    o.start(t); o2.start(t); o.stop(at + 0.1); o2.stop(at + 0.1); }
  let lastQ = null, lastRun = 0, gullT = rnd(6, 14), wasOn = false;
  return {
    frame(dt, on, B, x, z, yaw) { ease(all.gain, on ? 0.75 : 0, on ? 0.6 : 0.15); if (!on) { wasOn = false; return; } const w = B.waves(x), d = Math.max(0, w.shore - z), near = Math.max(0.12, Math.min(1, 1 - (d - 8) / 110)); // (how near the water: full within 8 m)
      ease(pan.pan, Math.max(-0.7, Math.min(0.7, Math.cos(yaw) * 0.7)), 0.2); ease(sea.gain, near, 0.3); ease(roarG.gain, 0.09 + 0.05 * (1 - near), 0.5);
      const run = w.run, dr = (run - lastRun) / Math.max(dt, 1e-3); lastRun = run; ease(washG.gain, Math.min(0.09, (run / 0.3) * 0.045 + Math.abs(dr) * 0.06), 0.12); ease(washF.frequency, dr > 0 ? 1100 : 1900, 0.3); // (rushing up, then a thinner fizz going back)
      const BREAK = 1 - 15 / 26; if (wasOn && lastQ !== null && lastQ < BREAK && w.phase >= BREAK) crash(rnd(0.75, 1.1)); lastQ = w.phase; wasOn = true; // (a wave breaks when its crest is ~15 m out: beach.js draws its whitewater there)
      ease(windG.gain, 0.012 + 0.01 * Math.max(0, Math.sin(now() * 0.13) * Math.sin(now() * 0.071 + 1)), 1); ease(windF.frequency, 380 + 160 * Math.sin(now() * 0.09), 1);
      if ((gullT -= dt) < 0) { gullT = rnd(14, 40); gull(); } } };
}
