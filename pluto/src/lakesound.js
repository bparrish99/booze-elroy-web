// Behind the big fall, heard (the owner, 2026-12-18: "dripping sounds in the tunnel, deep hollow ambience in the open cavern"; calm, nothing sudden: the beach is
// their sleep aid). Real recordings, all CC0 from freesound.org (previews): drips2 659964 (Beussa: cave
// water drops), hollow 609161 (nomadas: many drops of water in a big cave, the Ojo Guarena karst, Burgos), fardrips 162116 (editor_adp: water dripping, large
// echo). Nothing loops: each bed is a collage of overlapping windows cut at random from its recordings, crossfaded (as gardensound.js). The fall's roar behind
// you is the beach's own kind (noise), muffled by the rock as you go in. Everything, the oars included, rings in the place you're in: a tunnel's short echo,
// the cavern's long one (made here: decaying noise; no recording of a reverb tail could be placed).
import drips2U from "./lake/drips2.mp3";
import hollowU from "./lake/hollow.mp3";
import fardripsU from "./lake/fardrips.mp3";

export function makeLakeSound(ctx, boatOut) {
  const sr = ctx.sampleRate, now = () => ctx.currentTime, rnd = (a, b) => a + Math.random() * (b - a), ease = (p, v, k = 0.3) => p.setTargetAtTime(v, now(), k);
  const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); const bus = ctx.createGain(); bus.connect(out);
  // the echoes: noise dying away, darker as it dies; the tunnel's short with an early slap off the near wall, the cavern's long, late and dark
  const ir = (len, pre, tau, dark) => { const n = Math.round(sr * len), b = ctx.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr; if (t < pre) continue; const k = Math.exp(-(t - pre) / tau), a = Math.min(0.9, dark * (1 + 4 * t / len)); lp = lp * a + (Math.random() * 2 - 1) * (1 - a); d[i] = lp * k * 3; } } return b; };
  const verb = (buf, g) => { const c = ctx.createConvolver(); c.buffer = buf; const s = ctx.createGain(); s.gain.value = 0; s.connect(c); const o = ctx.createGain(); o.gain.value = g; c.connect(o); o.connect(out); return s; };
  const tunS = verb(ir(1.8, 0.018, 0.38, 0.35), 0.9), lakeS = verb(ir(6, 0.07, 1.6, 0.6), 1.0);
  bus.connect(tunS); bus.connect(lakeS); const boatIn = ctx.createGain(); boatIn.gain.value = 0; boatIn.connect(tunS); boatIn.connect(lakeS); if (boatOut) boatOut.connect(boatIn); // (the oars and the hull: their dry sound is the beach's, their echo here)
  // the fall behind: a roar and its weight, through the rock (lower and lower as you go in), from the mouth's side
  const cascades = []; const fallP = ctx.createStereoPanner(); fallP.connect(bus); const fallG = ctx.createGain(); fallG.gain.value = 0; fallG.connect(fallP); const fallF = ctx.createBiquadFilter(); fallF.type = "lowpass"; fallF.Q.value = 0.5; fallF.frequency.value = 2000; fallF.connect(fallG);
  { const noise = (brown) => { const b = ctx.createBuffer(1, sr * 5, sr), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; v = brown ? (v + 0.02 * w) / 1.02 : w; d[i] = brown ? v * 3.5 : w * 0.5; } const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; return s; };
    const w = noise(false), b = noise(true), wg = ctx.createGain(), bg = ctx.createGain(); wg.gain.value = 0.5; bg.gain.value = 0.9; w.connect(wg); b.connect(bg); wg.connect(fallF); bg.connect(fallF); w.start(); b.start();
    // the cavern's own two waterfalls (beachlake.js FALLS; the owner, 2026-12-18): the same kind of roar, softer, each from where it is, ringing in the cavern
    for (let i = 0; i < 2; i++) { const f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(), s1 = noise(false), s2 = noise(true), g1 = ctx.createGain(), g2 = ctx.createGain(); f.type = "lowpass"; f.Q.value = 0.4; f.frequency.value = 600; g.gain.value = 0; g1.gain.value = 0.4; g2.gain.value = 0.9;
      s1.connect(g1); s2.connect(g2); g1.connect(f); g2.connect(f); f.connect(g); g.connect(p); p.connect(bus); s1.start(); s2.start(); cascades.push({ f, g, p }); } }
  // the beds: windows from real recordings, each at a slightly different speed, equal-power crossfades, from all round
  const load = (u) => fetch(u).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).then((b) => { let q = 0, n = 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let k = 0; k < d.length; k += 4) { q += d[k] * d[k]; n++; } } const m = 0.1 / (Math.sqrt(q / n) || 1); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let k = 0; k < d.length; k++) d[k] *= m; } return b; });
  const fadeIn = new Float32Array(32).map((_, i) => Math.sin(i / 31 * Math.PI / 2) ** 2), fadeOut = fadeIn.slice().reverse();
  const bed = (urls, len, fade, wide, hp = 0) => { const g = ctx.createGain(); g.gain.value = 0; if (hp) { const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp; f.Q.value = 0.6; g.connect(f); f.connect(bus); } else g.connect(bus); const B = { g, bufs: [], next: 0, want: 0 }; for (const u of urls) load(u).then((b) => B.bufs.push(b)).catch(() => {});
    B.tick = () => { if (!B.bufs.length || g.gain.value < 0.002 && B.want < 0.002) return; if (B.next < now()) B.next = now() + 0.05; let n = 0; while (B.next < now() + 1.5 && n++ < 3) { const buf = B.bufs[Math.floor(Math.random() * B.bufs.length)], L = rnd(len[0], len[1]), r = rnd(0.96, 1.04); if (buf.duration < L * r + 0.2) break;
      const s = ctx.createBufferSource(), e = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = buf; s.playbackRate.value = r; e.gain.value = 0; p.pan.value = rnd(-wide, wide); s.connect(e); e.connect(p); p.connect(g); const t = B.next;
      e.gain.setValueCurveAtTime(fadeIn, t, fade); e.gain.setValueCurveAtTime(fadeOut, t + L - fade, fade); s.start(t, rnd(0, buf.duration - L * r), L * r); s.stop(t + L + 0.05); B.next = t + L - fade; } }; return B; };
  const drips = bed([drips2U], [5, 9], 2, 0.85, 900), hollow = bed([hollowU], [9, 15], 3, 0.6), far = bed([fardripsU], [6, 11], 2.5, 0.9, 700);
  // the boat's own little ripple (the owner, 2026-12-18: the boat should make "a light splashing" here; a recording of water at a hull was "horrible", so made: "your
  // own subtle little rippling sound"): soft grains of water-colored noise, each swelling in and dying away, now one side, now the other, a few more under way
  const wb = ctx.createBuffer(1, sr * 2, sr); { const d = wb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } let ripT = 0;
  const ripple = () => { const t = now() + 0.02, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(), a = rnd(0.06, 0.14), d = rnd(0.25, 0.5), f0 = rnd(650, 1500);
    src.buffer = wb; f.type = "bandpass"; f.Q.value = rnd(2.5, 4); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f0 * rnd(0.8, 1.25), t + a + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(rnd(0.012, 0.03), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    p.pan.value = rnd(-0.5, 0.5); src.connect(f); f.connect(g); g.connect(p); p.connect(bus); src.start(t, rnd(0, 1.4)); src.stop(t + a + d + 0.05); }; // (the drips' low plop cut away, and drips1, all plop, dropped: the owner, 2026-12-18, it "sounds like someone taking a dump" and "way too loud")
  // THE DRONE (the owner, 2026-12-18: "majestic, deep, major-key drone as you enter the cavern for additional wonder"): made here, as the mushroom cavern's
  // (cavernsound.js, "perfect"): six soft voices, a deep major chord (D), each breathing on its own long swell, gliding to the next chord every half minute
  // or so (I, IV, bVII, V: all major, the bVII the majestic one), through the cavern's own long echo; it blooms as you come out of the tunnel, then settles
  const st = (n) => 73.42 * 2 ** (n / 12), CH = [[0, 7, 12, 16, 19, 24], [-7, 5, 12, 17, 21, 24], [-2, 5, 10, 14, 17, 22], [-5, 7, 14, 19, 23, 26]];
  const drone = ctx.createGain(); drone.gain.value = 0; const dLp = ctx.createBiquadFilter(); dLp.type = "lowpass"; dLp.frequency.value = 1100; dLp.Q.value = 0.3; drone.connect(dLp); const mus = ctx.createGain(); mus.connect(bus); dLp.connect(mus); /* (mus: the music, drone and flights, turned well down while the picture's game plays: the owner, 2026-12-18) */
  const voices = CH[0].map((n, i) => { const g = ctx.createGain(); g.gain.value = 0; const p = ctx.createStereoPanner(); p.pan.value = (i / 5) * 1.4 - 0.7; g.connect(p); p.connect(drone);
    const oscs = [["triangle", 0, 0.35], ["sine", rnd(3, 6), 0.5], ["sine", -rnd(3, 6), 0.5]].map(([type, detune, lv]) => { const o = ctx.createOscillator(); o.type = type; o.detune.value = detune; o.frequency.value = st(n); const og = ctx.createGain(); og.gain.value = lv; o.connect(og); og.connect(g); o.start(); return o; });
    return { g, oscs, per: rnd(9, 21), ph: rnd(0, 6.3), lvl: 1 / (1 + i * 0.3) }; });
  let chord = 0, chordT = rnd(25, 40), bloom = 0, wasIn = false, breath = rnd(0, 9), flightT = rnd(8, 16);
  // now and then a flight of fancy (the owner, 2026-12-18: "very occasional higher-register flights of fancy in the same major motif"): a slow phrase of five
  // to nine soft notes two and three octaves up, from D major, starting on a tone of the chord under it, rising and falling in steps and the odd leap, each
  // note swelling in and ringing on into the cavern's echo, drifting across from one side to the other
  const SC = [0, 2, 4, 7, 9, 11, 12, 14, 16, 19, 21, 23, 24, 26, 28]; /* (D major from D4, the fourth left out so nothing sours against the chords) */
  const flight = () => { const n = 5 + Math.floor(rnd(0, 5)), base = 24, ct = CH[chord].map((x) => ((x % 12) + 12) % 12); let i = SC.findIndex((x) => ct.includes(x % 12) && x >= 4); if (i < 0) i = 2; i += Math.floor(rnd(0, 3)) * (Math.random() < 0.5 ? 1 : 0); let t = now() + 0.2, dir = 1; const p0 = rnd(-0.6, 0.6), p1 = -p0 * 0.8;
    // ("spooky, yet playful", the owner, 2026-12-18: each note slides up into place and wavers a little as it rings, a theremin's way; now and then two quick skipping notes)
    let pf = 0; for (let k = 0; k < n; k++) { const skip = k > 0 && k < n - 1 && Math.random() < 0.28, len = (skip ? rnd(0.28, 0.4) : rnd(0.9, 1.7)) * (k === n - 1 ? 2.2 : 1), f = st(base + SC[i]), lv = 0.085 * (k === n - 1 ? 0.9 : 1) * (0.8 + 0.3 * Math.sin(k / n * Math.PI));
      const g = ctx.createGain(), pn = ctx.createStereoPanner(); pn.pan.value = p0 + (p1 - p0) * k / Math.max(1, n - 1); g.gain.value = 0; g.connect(pn); pn.connect(mus);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.35); g.gain.setTargetAtTime(lv * 0.55, t + 0.35, 0.6); g.gain.setTargetAtTime(0, t + len, 0.9);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = rnd(4.2, 5.6); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.009, t + Math.min(1.2, len)); lfo.connect(lg); lfo.start(t); lfo.stop(t + len + 5); /* (the waver, swelling in) */
      for (const [type, mul, l] of [["sine", 1, 1], ["triangle", 1, 0.25], ["sine", 2, 0.12]]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f * mul * (pf && !skip && pf < f ? pf / f : 0.97), t); o.frequency.exponentialRampToValueAtTime(f * mul, t + (skip ? 0.04 : 0.14)); o.detune.value = rnd(-4, 4); if (mul === 1) lg.connect(o.frequency); og.gain.value = l; o.connect(og); og.connect(g); o.start(t); o.stop(t + len + 5); }
      pf = f;
      t += len * rnd(0.75, 1); if (i >= SC.length - 2) dir = -1; else if (i <= 2) dir = 1; else if (Math.random() < 0.3) dir = -dir; i = Math.max(0, Math.min(SC.length - 1, i + dir * (Math.random() < 0.2 ? 2 : 1))); } };
  let game = 0; const droneTick = (dt, op) => { if (op < 0.1) wasIn = false; else if (op > 0.5 && !wasIn) { wasIn = true; bloom = 1; } breath += dt; bloom = Math.max(0, bloom - dt / 35);
    ease(drone.gain, op * (0.26 + 0.18 * bloom * bloom), 2.5); /* (three times louder: "barely audible", the owner; then ~1.7x again, "still too subtle") */ if (op <= 0.01) return; if ((flightT -= dt) < 0) { flightT = rnd(16, 38); /* (was 45-110 s: "more frequent", the owner) */ if (op > 0.6 && game < 0.3) flight(); }
    if ((chordT -= dt) < 0) { chordT = rnd(25, 45); chord = (chord + 1) % CH.length; voices.forEach((v, i) => { const f = st(CH[chord][i]), t = now() + i * rnd(0.4, 1.6); for (const o of v.oscs) { o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(o.frequency.value, t); o.frequency.exponentialRampToValueAtTime(f, t + rnd(5, 9)); } }); }
    for (const v of voices) { const w = 0.5 + 0.5 * Math.sin(breath * 6.283 / v.per + v.ph); ease(v.g.gain, v.lvl * (0.3 + 0.7 * w * w), 1.2); } };
  let on = false;
  return {
    // s: { on, depth: 0 at the curtain .. 1 well in, open: 0 in the tunnel .. 1 out on the lake, mouth: [distance, pan] }
    frame(dt, s) { if (s.on !== on) { on = s.on; ease(out.gain, on ? 1 : 0, on ? 0.4 : 0.2); ease(boatIn.gain, on ? 0.5 : 0, 0.3); } if (!on) return;
      const [d, pan] = s.mouth, op = s.open, tun = 1 - op; ease(fallG.gain, 0.22 / (1 + (d / 7) ** 1.3), 0.3); ease(fallF.frequency, 140 + 2600 / (1 + (d / 6) ** 1.4), 0.3); ease(fallP.pan, pan * 0.8, 0.2); (s.falls || []).forEach(([fd, fp], i) => { const c = cascades[i]; if (!c) return; ease(c.g.gain, op * 0.12 / (1 + (fd / 25) ** 1.4), 0.5); ease(c.f.frequency, 250 + 1600 / (1 + (fd / 30) ** 1.3), 0.5); ease(c.p.pan, fp * 0.7, 0.3); }); /* (far off a low hush, near a rushing) */
      drips.want = 0.05 * tun * Math.min(1, s.depth * 3); hollow.want = 0.17 * op; far.want = 0.02 * op + 0.009 * tun * s.depth; /* (all the drips down again: "too prominent", the owner, 2026-12-18) */ /* (the cavern's air and far drips down, under the drone: the owner) */ ease(drips.g.gain, drips.want, 1); ease(hollow.g.gain, hollow.want, 2); ease(far.g.gain, far.want, 2); { const sp = Math.min(1, (s.speed || 0) / 2.5); if ((ripT -= dt) < 0) { ripT = rnd(0.25, 0.9) / (1 + 2 * sp); ripple(); } } /* (always, more under way: ringing in the echo with the rest) */ drips.tick(); hollow.tick(); far.tick();
      game = s.game || 0; ease(mus.gain, 1 - 0.8 * game, 0.8); droneTick(dt, Math.max(op, s.near || 0)); /* (it comes up through the tunnel's last stretch, full as it opens: the owner, "as you approach the cavern") */ ease(tunS.gain, 0.35 * tun, 1); ease(lakeS.gain, 0.45 * op, 1.5); } };
}
