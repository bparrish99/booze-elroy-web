// A KART'S ENGINE, revving, out of a real one that only idles (freesound 178666 "Go kart start.wav", Hanbaal, CC0, https://freesound.org/people/Hanbaal/sounds/178666/, its preview copy: "The 6.5HP drift 2 go-kart starts
// on the second pull", then half a minute ticking over at twelve bangs a second; the owner, 2026-12-31: "that's the only one that sounded possibly useful... you'll have to do a lot of finessing it though"). Sped up it only
// turns into a toy, so each bang is lifted out by itself and they're fired again faster, one real bang after another, as an engine does it: every bang keeps its own weight and only the beat climbs.
export const BEATS = [13, 19, 28, 40, 58, 82]; /* bangs a second */
// where each bang in the recording begins
export function bangs(d, R) {
  const H = Math.round(R / 1000), n = Math.floor(d.length / H), e = new Float32Array(n); let l = 0; const k = 1 - Math.exp(-2 * Math.PI * 400 / R); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < H; j++) { l += (d[i * H + j] - l) * k; s += l * l; } e[i] = s / H; }
  const sm = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - 5); j <= Math.min(n - 1, i + 5); j++) { s += e[j]; c++; } sm[i] = s / c; } const o = []; let at = 0, hi = -1; for (let i = 0; i < 90; i++) if (sm[i] > hi) { hi = sm[i]; at = i; }
  while (at < n - 100) { let q = at, lo = at; const top = sm[at]; while (lo > 0 && lo > at - 30 && sm[lo] > top * 0.12) lo--; o.push(lo * H); hi = -1; for (let i = at + 66; i < at + 102 && i < n; i++) if (sm[i] > hi) { hi = sm[i]; q = i; } if (q <= at) break; at = q; } return o;
}
// one loop for each beat, about three seconds long, its end running into its start; the faster, the shorter and tighter each bang, or they'd smear into one roar with no note in it
export function revs(d, R, rnd = Math.random) {
  const at = bangs(d, R), pre = Math.round(R * 0.004), ok = at.filter((a) => a - pre >= 0 && a + Math.round(R * 0.1) < d.length); return BEATS.map((f) => { const len = Math.min(0.078, 2 / f), T = (f / 13) ** 0.24, L = Math.round(R * len), W = new Float32Array(L); for (let i = 0; i < L; i++) W[i] = Math.min(1, i / pre) * (i < L * 0.35 ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (i - L * 0.35) / (L * 0.65)));
    const n = Math.round(3.1 * f), N = Math.round(n * R / f), o = new Float32Array(N), J = 0.05 * 13 / f; let was = -1; for (let i = 0; i < n; i++) { let q; do q = Math.floor(rnd() * ok.length); while (q === was && ok.length > 1); was = q; const a = ok[q] - pre, s = Math.round((i + (rnd() - 0.5) * J) * R / f) + N, g = 0.9 + 0.2 * rnd(); for (let j = 0; j < L; j++) { const x = j * T, u = Math.floor(x), v = x - u; o[(s + j) % N] += (d[a + u] * (1 - v) + d[a + u + 1] * v) * W[j] * g; } }
    let m = 0; for (const v of o) m += v; m /= N; let q = 0; for (let i = 0; i < N; i++) { o[i] -= m; q += o[i] * o[i]; } const k = 0.2 / (Math.sqrt(q / N) || 1); for (let i = 0; i < N; i++) o[i] *= k; return o; });
}
// an engine: set(beat, t) for its revs; the nearest two loops carry it, each bent only a little
export function makeEngine(ctx, loops) {
  const out = ctx.createGain(), V = loops.map((b) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(out); s.start(ctx.currentTime, Math.random() * b.duration); return { s, g }; });
  return { out, set(f, t, k = 0.05) { f = Math.max(BEATS[0] * 0.8, Math.min(BEATS[BEATS.length - 1] * 1.25, f)); let i = 0; while (i < BEATS.length - 2 && f > BEATS[i + 1]) i++; const u = Math.max(0, Math.min(1, Math.log(f / BEATS[i]) / Math.log(BEATS[i + 1] / BEATS[i]))); V.forEach((v, j) => { const g = j === i ? Math.cos(u * Math.PI / 2) : j === i + 1 ? Math.sin(u * Math.PI / 2) : 0; v.g.gain.setTargetAtTime(g, t, k); v.s.playbackRate.setTargetAtTime(Math.max(0.5, Math.min(2, f / BEATS[j])), t, k); }); } };
}
