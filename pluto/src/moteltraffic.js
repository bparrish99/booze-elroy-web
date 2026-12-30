// Cars and trucks going by THE MOTEL, made here, each one its own (the owner, 2026-12-29: "Every truck has the same rumble, every car has that same little "bump" sound as it passes": they were eight cars
// and one truck recorded from one spot, by a seam in that road). What's heard of a real one at a distance: its tires (a roar whose pitch depends on their tread), the air it pushes, its engine, all
// swelling, sinking in pitch as it goes by, and duller the farther off. Every pass is dealt anew; a truck is two things, its cab and then its trailer. Nothing here is a clip, so nothing can come round again.
const rnd = (a, b) => a + (b - a) * Math.random(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (o) => { let n = Math.random() * Object.values(o).reduce((a, b) => a + b, 0); for (const k in o) if ((n -= o[k]) <= 0) return k; };
/* how loud each thing about it is, the tires' pitch, the engine's (its firing, a second, at a cruise), how many beats make one lumpy round of it */
const CARS = {
  sedan: () => ({ roar: rnd(0.8, 1), hz: rnd(620, 900), q: rnd(0.5, 0.8), body: rnd(0.25, 0.4), air: rnd(0.12, 0.2), eng: rnd(0.25, 0.45), fire: rnd(75, 100), lump: 2, dull: rnd(420, 600) }),
  quiet: () => ({ roar: rnd(0.6, 0.75), hz: rnd(720, 980), q: rnd(0.45, 0.7), body: rnd(0.12, 0.25), air: rnd(0.16, 0.24), eng: rnd(0.08, 0.2), fire: rnd(80, 95), lump: 2, dull: 380 }),
  boat: () => ({ roar: rnd(0.7, 0.9), hz: rnd(480, 700), q: rnd(0.5, 0.7), body: rnd(0.5, 0.75), air: rnd(0.08, 0.14), eng: rnd(0.7, 1), fire: rnd(88, 122), lump: 8, dull: rnd(300, 460) }), /* (a big old one, its eight cylinders burbling) */
  buzzy: () => ({ roar: rnd(0.55, 0.75), hz: rnd(740, 1000), q: rnd(0.6, 0.9), body: rnd(0.12, 0.2), air: rnd(0.12, 0.2), eng: rnd(0.35, 0.55), fire: rnd(118, 150), lump: 4, dull: rnd(600, 900) }), /* (a little one working hard) */
  knobby: () => ({ roar: rnd(0.75, 0.95), hz: rnd(420, 620), q: rnd(0.6, 1), body: rnd(0.45, 0.7), air: rnd(0.1, 0.18), eng: rnd(0.35, 0.6), fire: rnd(80, 110), lump: 6, dull: 420, sing: rnd(0.35, 0.7), note: rnd(230, 370) }), /* (a pickup on heavy tread, which hums) */
};
/* (a rig is its engine first: a big diesel, growling, over a low rumble. At first it was mostly air: "I saw A big rig roll by and it was just a whoosh", the owner, 2026-12-29) */
const CAB = () => ({ roar: rnd(0.9, 1.3), hz: rnd(480, 700), q: rnd(0.45, 0.7), body: rnd(0.6, 0.95), air: 0.03, eng: rnd(2.01, 2.6), fire: rnd(62, 100), lump: rnd(0, 1) < 0.5 ? 3 : 6, dull: rnd(420, 760) });
const TRAILERS = {
  box: () => ({ roar: rnd(1.7, 2.4), hz: rnd(520, 780), q: rnd(0.4, 0.6), body: rnd(0.8, 1.2), air: 0.04, eng: 0 }), /* (a wall of air behind it; and eighteen tires to a car's four, heard over the engine: "it had no tires-on the road sound, it was all just engine", the owner, 2026-12-29) */
  tanker: () => ({ roar: rnd(1.5, 2.1), hz: rnd(560, 840), q: rnd(0.5, 0.8), body: rnd(0.6, 0.85), air: 0.03, eng: 0, sing: rnd(0.5, 0.9), note: rnd(120, 175) }), /* (hollow) */
  singing: () => ({ roar: rnd(1.5, 2.1), hz: rnd(600, 880), q: rnd(0.5, 0.8), body: rnd(0.6, 0.9), air: 0.03, eng: 0, sing: rnd(0.5, 0.9), note: rnd(230, 380) }), /* (its worn tires all on one note) */
};
/* how bright the whole thing can get: what the real ones measured, their top 20 to 28 dB under the rest ("way too trebly", the owner) */
const c_ = (V) => V.eng > 2; /* (a diesel) */
const TONE = { car: () => rnd(1050, 1450), truck: () => rnd(1000, 1300) };
/* its gears, top first: how much faster the engine turns in each; and the speed it cruises at in top */
const GEARS = { car: [1, 1.35, 1.85, 2.7, 4.1], truck: [1, 1.22, 1.5, 1.85, 2.3, 2.9, 3.7] }, TOP = { car: 19, truck: 15 };
export function makeTraffic(ctx, { gain, filt, chain, to, out }) {
  const sr = ctx.sampleRate, now = () => ctx.currentTime, noise = [13.7, 17.9].map((s) => { const b = ctx.createBuffer(1, Math.floor(sr * s), sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 1.6 - 0.8; return b; });
  // one thing that rolls: its noise in four parts, its engine
  const part = (V, off, tone) => { const p = { V, off, src: [], osc: [], lp: filt("lowpass", 800, 0.3), g: gain(0), pan: ctx.createStereoPanner() }; chain(p.lp, filt("lowpass", tone, 0.5), p.g, p.pan, out);
    const n = noise.map((b) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rnd(0.92, 1.08); s.start(0, rnd(0, b.duration)); p.src.push(s); return s; });
    p.roar = filt("bandpass", V.hz, V.q); chain(n[0], p.roar, gain(V.roar * 0.9), p.lp); chain(n[1], filt("lowpass", 210, 0.4), filt("highpass", 38, 0.5), gain(V.body * 1.6), p.lp); p.air = gain(V.air * 0.35); chain(n[1], filt("highpass", 1500, 0.4), filt("lowpass", 3800, 0.4), p.air, p.lp);
    if (V.sing) { p.sing = filt("bandpass", V.note, 9); chain(n[0], p.sing, gain(V.sing * 1.5), p.lp); }
    if (V.eng) { const N = V.lump * 7, re = new Float32Array(N + 1), im = new Float32Array(N + 1); for (let k = 1; k <= N; k++) { const a = (k % V.lump ? 0.22 : 1) * rnd(0.5, 1) / (k / V.lump + 0.6) ** 0.9, f = rnd(0, 6.3); re[k] = a * Math.cos(f); im[k] = a * Math.sin(f); } const w = ctx.createPeriodicWave(re, im), f = filt("lowpass", V.dull, 0.5); p.rough = gain(1); for (const d of [1, rnd(1.002, 1.006)]) { const o = ctx.createOscillator(); o.setPeriodicWave(w); o.frequency.value = V.fire / V.lump; o.start(); chain(o, f); p.osc.push([o, d]); } { const j = filt("lowpass", 16, 0.5), a = gain(c_(V) ? 16 : 8), w2 = gain(c_(V) ? 1100 : 600); n[1].connect(j); chain(j, a); a.connect(p.rough.gain); for (const [o] of p.osc) { j.connect(w2); w2.connect(o.detune); } } /* (never quite steady: it shudders and wanders a hair, as a real one does) */ p.eg = gain(0); chain(f, p.rough, p.eg, p.lp); }
    return p; };
  let last = "";
  return {
    // a new one coming: kind, a truck's length
    make(c) { const V = [], tone = TONE[c.truck ? "truck" : "car"](); if (c.truck) { const box = c.garb ? "" : pick({ box: 5, tanker: 2.5, singing: 3 }); V.push([CAB(), 5]); if (box) V.push([TRAILERS[box](), -7]); } else { let k; do k = c.hot ? "boat" : pick({ sedan: 4, quiet: 3, boat: 2, buzzy: 1.6, knobby: 2.4 }); while (k === last && !c.hot && Math.random() < 0.8); last = k; V.push([CARS[k](), 0]); }
      return { parts: V.map(([v, o]) => part(v, o, tone)), loud: c.truck ? rnd(0.8, 1.2) : rnd(0.68, 1.15), pace: rnd(0.95, 1.05), reach: rnd(48, 85), t: 0, wob: [rnd(0, 6.3), rnd(0.9, 1.7)], bold: rnd(0.7, 1.5), gear: null, rest: 0, dip: 0 }; },
    stop(m) { for (const p of m.parts) { to(p.g.gain, 0, 0.25); for (const s of p.src) s.stop(now() + 1.6); for (const [o] of p.osc) o.stop(now() + 1.6); setTimeout(() => p.pan.disconnect(), 2500); } },
    // level: 0 to 1, faded out for one hardly rolling; pan(x, z): which side
    frame(m, c, h, dt, level, pan) { m.t += dt; const k = c.v / 24, kind = c.truck ? "truck" : "car", R = GEARS[kind], r = c.v / TOP[kind], load = c.load || 0, lo = 0.78;
      // its gears, really worked: down one when it's asked to pull, up again as the engine winds out (the owner, 2026-12-30: "occasionally you'd hear people speeding up, shifting gears, slowing down")
      if (m.gear === null) { m.gear = 0; while (m.gear < R.length - 1 && r * R[m.gear] < lo) m.gear++; } m.rest -= dt; if (m.dip > 0) m.dip -= dt;
      if (m.rest < 0) { const rev = r * R[m.gear], hi = (c.truck ? 1.1 : 1.08) + (c.truck ? 0.16 : 0.42) * Math.max(0, load) * m.bold, g = m.gear; if (g > 0 && rev > hi) m.gear--; else if (g < R.length - 1 && (rev < 0.68 - 0.1 * Math.max(0, -load) || (load > 0.6 && !m.kicked && rev * R[g + 1] / R[g] < hi))) { m.gear++; m.kicked = load > 0.6; } if (load < -0.1) m.kicked = false; if (m.gear !== g) { m.rest = rnd(1.1, 2); m.dip = c.truck ? rnd(0.5, 0.8) : rnd(0.22, 0.4); } }
      for (const p of m.parts) { const V = p.V, x = c.x + c.s * p.off, dx = x - h.x, dz = c.z - h.ez, d = Math.max(5, Math.hypot(dx, dz)), vr = -c.s * c.v * dx / d, dop = 343 / (343 - vr), far = c.truck ? clamp((740 - d) / 380, 0, 1) : clamp((450 - d) / 190, 0, 1);
        to(p.g.gain, level * m.loud * (c.truck ? 0.5 : 1.3) * (34 / (12 + d)) ** 1.15 * far * far * (0.35 + 0.65 * clamp(k, 0, 1.3)) * (h.behind ? 0.5 : 1), 0.16); to(p.lp.frequency, h.behind ? 700 : (c.truck ? 260 : 520) + 5200 * Math.exp(-d / 62), 0.2); to(p.pan.pan, pan(x, c.z), 0.15);
        to(p.roar.frequency, V.hz * (0.72 + 0.28 * k) * dop, 0.12); if (p.sing) to(p.sing.frequency, V.note * k * m.pace * dop, 0.12); to(p.air.gain, V.air * 0.35 * k * (1 + 1.3 * (h.wx?.wet || 0)), 0.3); /* (spray, on a wet road) */
        if (V.eng) { { const q = c.truck ? 1 : clamp((m.reach * (1 + 0.45 * Math.max(0, load)) - d) / (m.reach - 16), 0, 1); to(p.eg.gain, V.eng * 0.34 * (load > 0 ? 1 + (c.truck ? 0.3 : 0.9) * load : 1 + 0.5 * load) * (c.truck ? 1 : 0.8 * q * q * (3 - 2 * q)), 0.25); } /* (a car's engine only as it goes by; far off it's the hush of its tires: "the engine hum starts too early and ends too late. It's too recognizable, here comes a computer car again...", the owner, 2026-12-29) */ const f = V.fire / V.lump * m.pace * Math.max(0.5, r * R[m.gear]) * dop * (1 + 0.004 * Math.sin(m.t * m.wob[1] + m.wob[0])); for (const [o, q] of p.osc) to(o.frequency, f * q, m.dip > 0 ? 0.3 : 0.12); to(p.rough.gain, (m.dip > 0 ? 0.35 : 1) * (0.9 + 0.1 * Math.sin(m.t * 2.1 * m.wob[1])), 0.15); } } },
  };
}
