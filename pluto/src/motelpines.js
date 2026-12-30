// The pines round THE MOTEL in the wind, made here (the owner, 2026-12-29, of the recordings of leaves that were here: "kill that leaf recording" ... "kill that wav and do yo thang"). Those had gusts of their own;
// this has none: a low push through the boughs, a great many long soft brushes of needles, each melting into the next (no snaps: "bacon frying"), and a little air. Only the wind swells it, and it
// comes through the trees: four clumps round you, each feeling the gust a little after the last.
const rnd = (a, b) => a + (b - a) * Math.random();
const BOUGHS = 2, NEEDLES = 1.0, AIR = 0.16;
export function makePines(ctx, out) {
  const sr = ctx.sampleRate, buf = (n) => ctx.createBuffer(1, n, sr), F = (type, f, Q = 0.5) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = Q; return n; }, G = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); };
  /* white noise, and two duller cuts of it, all as loud as each other */
  const N = sr * 7, cut = [0, 5200, 2300].map((c) => { const d = new Float32Array(N), a = c ? 1 - Math.exp(-2 * Math.PI * c / sr) : 1; let y = 0, q = 0; for (let i = 0; i < N; i++) { y += a * (Math.random() * 2 - 1 - y); d[i] = y; q += y * y; } const k = 0.3 / Math.sqrt(q / N); for (let i = 0; i < N; i++) d[i] *= k; return d; });
  const hiss = [19.3, 26.7].map((s) => { const b = buf(Math.floor(sr * s)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 0.8 - 0.4; return b; });
  /* the needles: long brushes, half a second to two, some fifteen of them at any moment (a twentieth to a fifth of a second at first, and they fluttered: "less "whoosh" and more "rattattat"", the owner, 2026-12-29), none much louder than another; laid round a ring, so it has no seam */
  const brush = [23.9, 31.1].map((s) => { const n = Math.floor(sr * s), b = buf(n), d = b.getChannelData(0); for (let c = Math.floor(s * 14); c > 0; c--) { const L = Math.floor(sr * 0.6 * 3 ** Math.random()), t = cut[Math.floor(Math.random() * 3)], o = Math.floor(Math.random() * (N - L)), at = Math.floor(Math.random() * n), v = rnd(0.28, 0.46), st = Math.PI / L; let k = at; for (let i = 0; i < L; i++) { const w = Math.sin(st * i); d[k] += t[o + i] * v * w * w; if (++k === n) k = 0; } } return b; });
  const all = G(1); all.connect(out);
  const play = (b, ...to) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rnd(0.9, 1.08); chain(s, ...to); s.start(0, rnd(0, b.duration)); };
  const clumps = [[-0.85, 0.4], [-0.3, 1.3], [0.35, 2.3], [0.85, 3.2]].sort(() => Math.random() - 0.5).map(([pan], i) => { const g = G(0), f = F("lowpass", 1800, 0.3), f2 = F("lowpass", 5200, 0.3), top = G(0), p = ctx.createStereoPanner(); p.pan.value = pan; chain(f, f2, g, p, all); play(brush[i % 2], F("highpass", rnd(650, 900), 0.4), G(NEEDLES), f); play(hiss[i % 2], F("bandpass", rnd(300, 420), 0.35), G(BOUGHS), f); play(hiss[(i + 1) % 2], F("highpass", 1800, 0.4), top, f); return { g, f, top, lag: 0.3 + i * rnd(0.7, 1.1), v: 0.4, w: rnd(0.02, 0.05), p: rnd(0, 6.3) }; });
  let t = rnd(0, 500);
  return { all,
    // gust: how hard it blows, 0 to 1; near: how much forest there is round you, 0 to 1
    frame(dt, gust, near) { t += dt; const now = ctx.currentTime, to = (p, v) => p.setTargetAtTime(v, now, 0.9); for (const c of clumps) { c.v += (gust - c.v) * (1 - Math.exp(-dt / c.lag)); const v = c.v; to(c.g.gain, (0.05 + 0.07 * near) * (0.05 + 1.15 * v) * (1 + 0.16 * Math.sin(t * c.w * 6.28 + c.p))); to(c.f.frequency, 1350 + 2300 * v * v + 300 * v); /* (then "a touch more treble back in the mix", for the gusts) */ /* (a hard wind is deeper and fuller, not brighter: it opened to 12 kHz, "too trebly. Kill the high end", the owner, 2026-12-29) */ to(c.top.gain, AIR * (0.4 + 0.6 * v)); } } };
}
