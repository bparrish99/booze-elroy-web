// The pines round THE MOTEL in the wind, made here (the owner, 2026-12-29, of the recordings of leaves that were here: "kill that leaf recording" ... "kill that wav and do yo thang"). Those had gusts of their own;
// this has none: only the wind swells it, and it comes through the trees, four clumps round you, each feeling the gust a little after the last.
// It sighs (2026-12-30, "that wind sound is still too "staticky""; it was even noise through a filter, which is what static is). A pine's needles each hum faintly as the air slides past, higher the faster
// it goes, so a clump is a handful of soft, wide, breathy notes that climb and swell with the gust and sink after it, each wandering by itself, over a low push through the boughs. No plain hiss anywhere.
// Tried before: short brushes of noise ("rattattat"), opening to 12 kHz in a gust ("too trebly"), closed to 2.4 ("a touch more treble back").
const rnd = (a, b) => a + (b - a) * Math.random();
const LEVEL = 1.5, BOUGHS = 0.6;
/* the breathy notes: pitch at a fair breeze, how loud, how much of it only comes with a hard wind */
const SIGHS = [[310, 0.7, 0], [480, 1.05, 0], [720, 1.45, 0.05], [1050, 1.75, 0.2], [1520, 1.8, 0.45], [2200, 1.5, 0.75]];
/* how loud, by how hard it blows. It was a straight line, and in a light air the crickets were louder: "The pines appeared to be rustling so I would have expected a little wind sound but there was none" (the owner, 2026-12-30). Now a light air is heard, a hush is still a hush, and from a stiff wind up it's as it was */
const loud = (v) => { const x = 0.05 + 1.15 * v, k = Math.min(1, Math.max(0, v / 0.12)); return Math.max(x, 0.855 * (Math.min(x, 0.855) / 0.855) ** 0.4 * k * k * (3 - 2 * k)); };
export function makePines(ctx, out) {
  const sr = ctx.sampleRate, F = (type, f, Q = 0.5) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = Q; return n; }, G = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; }, chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); };
  /* soft noise (pink: as much in every octave, where hiss is nearly all treble), its end melted into its start */
  const pink = [19.3, 23.9, 26.7].map((s) => { const n = Math.floor(sr * s), X = Math.floor(sr * 0.5), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), t = new Float32Array(n + X), p = [0, 0, 0]; for (let i = 0; i < n + X; i++) { const w = Math.random() * 2 - 1; p[0] = 0.99765 * p[0] + w * 0.099046; p[1] = 0.963 * p[1] + w * 0.2965164; p[2] = 0.57 * p[2] + w * 1.0526913; t[i] = (p[0] + p[1] + p[2] + w * 0.1848) * 0.16; } for (let i = 0; i < n; i++) { const k = i < X ? i / X : 1; d[i] = k < 1 ? t[i] * Math.sqrt(k) + t[n + i] * Math.sqrt(1 - k) : t[i]; } return b; });
  const all = G(LEVEL); all.connect(out);
  const play = (b, r) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = r; s.start(0, rnd(0, b.duration)); return s; };
  const clumps = [[-0.85], [-0.3], [0.35], [0.85]].sort(() => Math.random() - 0.5).map(([pan], i) => { const g = G(0), p = ctx.createStereoPanner(), src = [play(pink[i % 3], rnd(0.92, 1.08)), play(pink[(i + 1) % 3], rnd(0.92, 1.08))], size = rnd(0.88, 1.14); p.pan.value = pan; chain(g, p, all); chain(src[0], F("bandpass", rnd(130, 190), 0.5), G(BOUGHS), g);
    const notes = SIGHS.map(([f, k, hard], j) => { const a = F("bandpass", f, 1.1), b = F("bandpass", f, 1.1), v = G(0); chain(src[j % 2], a, b, v, g); return { f: f * size * rnd(0.93, 1.07), k, hard, a, b, v, up: rnd(0.4, 1), at: rnd(0.4, 1), bend: 0, to: 0, t: rnd(0, 3) }; }); return { g, notes, lag: 0.3 + i * rnd(0.7, 1.1), v: 0.4 }; });
  return { all,
    // gust: how hard it blows, 0 to 1; near: how much forest there is round you, 0 to 1
    frame(dt, gust, near) { const now = ctx.currentTime, to = (p, v, c = 0.5) => p.setTargetAtTime(v, now, c); for (const c of clumps) { c.v += (gust - c.v) * (1 - Math.exp(-dt / c.lag)); const v = c.v; to(c.g.gain, (0.05 + 0.07 * near) * loud(v), 0.9);
      for (const n of c.notes) { if ((n.t -= dt) < 0) { n.t = rnd(1.6, 6.5); n.at = rnd(0.3, 1); n.to = rnd(-0.12, 0.12); } /* (each comes and goes in its own time, never on a beat) */ const e = 1 - Math.exp(-dt / 1.7); n.up += (n.at - n.up) * e; n.bend += (n.to - n.bend) * e; const f = n.f * (0.66 + 0.68 * v) * (1 + n.bend); to(n.a.frequency, f); to(n.b.frequency, f * 1.12); to(n.v.gain, n.k * n.up * (1 - n.hard + n.hard * Math.min(1.3, 1.5 * v * v))); } } } };
}
