// Steady background sound with no start, stop or repeat to hear (the owner, 2026-12-29, of the motel's night: "on obvious loops with starts/stops... no obvious 'computer pressing a button
// to make a sound' stuff"). What gave it away: one bed hopping every five seconds between two different recordings, each from a new side. Here every recording has a lane of its own,
// always from the same side, playing long stretches cut at random and melted into each other over several seconds; the lanes run together and never change places.
const rnd = (a, b) => a + Math.random() * (b - a), IN = new Float32Array(64).map((_, i) => Math.sin(i / 63 * Math.PI / 2)), OUT = IN.slice().reverse();
export function lanes(ctx) {
  const L = [];
  return {
    // get: the recording once it's loaded; dest: where it goes; pan: its side; gain: its share
    add(get, dest, { pan = 0, gain = 1, rate = [0.985, 1.015] } = {}) { const g = ctx.createGain(), p = ctx.createStereoPanner(); g.gain.value = gain; p.pan.value = pan; g.connect(p); p.connect(dest); L.push({ get, g, rate, next: 0, xf: 2 }); },
    // (fed eight seconds ahead: a stutter, or a look at another tab, leaves no hole)
    feed() { const now = ctx.currentTime; for (const l of L) { const b = l.get(); if (!b) continue; if (l.next < now) { l.next = now + 0.05; l.xf = 2; } let n = 0; while (l.next < now + 8 && n++ < 3) { const have = b.duration - 1.2, r = rnd(...l.rate), span = Math.min(30, have * rnd(0.62, 0.86)), len = span / r, xf = Math.min(6, len * 0.36), s = ctx.createBufferSource(), e = ctx.createGain(); s.buffer = b; s.playbackRate.value = r; e.gain.value = 0; s.connect(e); e.connect(l.g); const t = l.next; e.gain.setValueCurveAtTime(IN, t, l.xf); e.gain.setValueCurveAtTime(OUT, t + len - xf, xf - 0.01); s.start(t, rnd(0, have - span), span); s.stop(t + len + 0.05); l.next = t + len - xf; l.xf = xf; } } },
  };
}
// a recording made into a ring: its tail melted into its head, so going round has no seam
export const seam = (ctx, b, xf = 0.35) => { const n = Math.floor(xf * b.sampleRate), L = b.length - n, o = ctx.createBuffer(1, L, b.sampleRate), d = o.getChannelData(0), s = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = s[i]; for (let i = 0; i < n; i++) { const t = i / n * Math.PI / 2; d[i] = s[i] * Math.sin(t) + s[L + i] * Math.cos(t); } return o; };
// the snaps taken out of a recording of leaves ("a tiny bit too much of a "crackle" ... just a hint of bacon frying", the owner, 2026-12-29): above `split` Hz no thousandth of a second may stand more than
// `over` times above the tenth of a second round it. What's under that, and the swell of the wind, stay as they were. A little at a time, so the picture doesn't stop for it
export async function unsnap(b, { split = 2000, over = 1.25 } = {}) {
  const sr = b.sampleRate, H = Math.round(sr / 1000), W = 50, a = 1 - Math.exp(-2 * Math.PI * split / sr), rest = () => new Promise((r) => setTimeout(r, 0));
  for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c), n = d.length, M = Math.ceil(n / H), hi = new Float32Array(n), e = new Float32Array(M), sum = new Float64Array(M + 1), g = new Float32Array(M); let l = 0, m = 0;
    for (let i = 0; i < n; i++) { l += a * (d[i] - l); m += a * (l - m); hi[i] = d[i] - m; d[i] = m; e[Math.floor(i / H)] += hi[i] * hi[i]; if (i % 400000 === 399999) await rest(); }
    for (let i = 0; i < M; i++) { e[i] = Math.sqrt(e[i] / H); sum[i + 1] = sum[i] + e[i]; } await rest();
    for (let i = 0; i < M; i++) { const p = Math.max(0, i - W), q = Math.min(M, i + W + 1); g[i] = Math.min(1, over * (sum[q] - sum[p]) / (q - p) / (e[i] || 1e-9)); }
    for (let i = 0; i < n; i++) { const f = i / H - 0.5, k = Math.max(0, Math.floor(f)), u = Math.max(0, f - k), at = (j) => Math.min(g[Math.max(0, j - 1)], g[Math.min(M - 1, j)], g[Math.min(M - 1, j + 1)]); if (i % H === 0) { l = at(k); m = at(k + 1); } d[i] += hi[i] * (l + (m - l) * Math.min(1, u)); if (i % 400000 === 399999) await rest(); } }
  return b;
}
// a recording's own bursts and lulls evened out, its silent ends cut off: only its texture left, for the wind to swell ("rustle RUSTLE rustle.. rustle RUSTLE RUSTLE rustle... instead of an ebb and flow", the
// owner, 2026-12-29: two of the three gusted every three seconds, whatever the wind was doing). `keep`: how much of its own coming and going stays
export function even(b, keep = 0.12) {
  const sr = b.sampleRate, H = Math.round(sr / 20), C = b.numberOfChannels, M = Math.floor(b.length / H), e = new Float64Array(M); for (let c = 0; c < C; c++) { const d = b.getChannelData(c); for (let i = 0; i < M; i++) for (let j = i * H; j < (i + 1) * H; j++) e[i] += d[j] * d[j] / (H * C); }
  const mid = [...e].sort((x, y) => x - y)[M >> 1] || 1e-9; let p = 0, q = M; while (p < q && e[p] < mid * 0.01) p++; while (q > p && e[q - 1] < mid * 0.01) q--; if (p) p += 4; if (q < M) q -= 4;
  const g = new Float64Array(M); for (let i = p; i < q; i++) { let s = 0, w = 0; for (let k = Math.max(p, i - 12); k < Math.min(q, i + 13); k++) { const u = Math.exp(-(((k - i) / 6) ** 2)); s += u * e[k]; w += u; } g[i] = Math.min(6, Math.max(0.15, Math.sqrt(mid / (s / w + 1e-12)) ** (1 - keep))); }
  const n = (q - p) * H, o = new AudioBuffer({ length: n, numberOfChannels: C, sampleRate: sr }); for (let c = 0; c < C; c++) { const d = b.getChannelData(c), r = o.getChannelData(c); for (let i = 0; i < n; i++) { const f = i / H - 0.5, k = Math.max(0, Math.floor(f)), u = Math.min(1, Math.max(0, f - k)), x = g[p + k], y = g[Math.min(q - 1, p + k + 1)]; r[i] = d[p * H + i] * (x + (y - x) * u); } }
  return o;
}
