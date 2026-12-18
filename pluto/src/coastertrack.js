// The wooden coaster's line (the owner, 2026-12-13: "a wooden beach coaster"), as plain numbers (no three.js: scripts can check it): a closed smooth curve through PTS,
// the speed a train really has along it (gravity, a little drag, the chain, the brakes), and how far each bend leans. beachcoaster.js builds and runs it.
// In the bay between the cabana and the lighthouse (the beach's own coordinates). A double out-and-back, as compact as the real ones (the owner, after the first ride: no
// "lazy meandering", two trips out instead of one, the lift "completely straight, with a chain"): out of the station, one tight turn, the lift, the turn at the top;
// out toward the lighthouse along the sea side, a high turn back TOWARD THE BEACH (the owner: all of it inside one rectangle, nothing further out than the first drop),
// back beside the lift over a hill; a turn, out and back again in the middle, inside the first, its two ways crossing in a long X (the owner: "right now, the coaster is all right turns"):
// over a hill, round to the left, back under that hill; then home under the first trip and through the lift's own timber.
const G = 9.81, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// [x, z, y]: what the curve is pulled toward (a cubic B-spline: dead straight wherever four in a row are, a little inside them in the bends and at the crests)
export const PTS = [
  [-82, 23, 1.3], [-90, 23, 1.3], [-97, 23, 1.3], [-104, 23, 1.3], [-110.5, 23.6, 1.4], [-115.5, 30, 1.6], [-110.5, 36.4, 1.8], [-103, 37, 2.8], // the station, the turn to the lift
  [-96, 37, 6], [-89, 37, 9.7], [-82, 37, 13.4], [-75, 37, 17.1], [-68, 37, 20.8], [-61.5, 37, 24.2], [-56.5, 37, 26.9], [-52, 37, 28.5], [-48, 37, 28.3], // the lift, dead straight right over its crest, where the chain lets go (the owner)
  [-43.8, 38.8, 27.1], [-41.3, 44, 26.3], [-41.3, 52, 26.2], [-43.5, 61, 26.1], [-49, 67.4, 26], [-54.5, 69, 25.8], // a dip as it lets go, for speed (at the chain's own it was "deathly slow" round here: the owner), then the turn at the top, all but level
  [-59.5, 69, 24.8], [-64, 69, 18.4], [-68.5, 69, 11], [-74, 69, 4.6], [-80.5, 69, 2], [-88, 69, 2], [-96, 69, 4.6], [-104.5, 69, 9.8], [-113, 69, 13.8], // out: THE first drop, steep (the owner: "more pronounced"), up to the far turn
  [-121, 68.4, 15], [-128.5, 65.4, 14.8], [-133, 59.5, 14.4], [-133, 52.5, 13.8], [-128.5, 47.4, 12.6], [-121, 45, 10.4], // round, toward the beach
  [-113, 45, 6.4], [-105, 45, 3.4], [-97, 45, 3.2], [-89, 45, 5.8], [-81, 45, 9.6], [-73, 45, 11.3], [-65.5, 45, 9.6], // back beside the lift: a drop, a hill (sharpened for airtime, 2026-12-18: the owner found the second half "a little too flat")
  [-58.5, 45, 9.7], [-52.2, 47.3, 10.5], [-49.6, 53.4, 10.6], [-51.9, 59.6, 10.4], [-58, 62, 9.4], // the near turn
  [-64.8, 61, 7.4], [-71.5, 59.3, 6.2], [-78.2, 57.6, 8.4], [-85, 55.9, 10.2], [-91.8, 54.2, 8.8], [-98.6, 52.5, 11.2], [-105.4, 51, 9.2], // out again, slanting across the middle: a hill right over the way back (two floaty crests in a row since 2026-12-18)
  [-112.2, 50.2, 11.4], [-118.2, 52, 12.8], [-120.8, 57, 12.8], [-118.4, 62.2, 11.8], [-112.4, 64.2, 9.4], // the far turn, to the LEFT (entered high: dipping into it threw 2 g sideways, the owner felt it coming)
  [-105.4, 62.8, 5.4], [-98.6, 60.8, 2.7], [-91.8, 58.8, 2.2], [-85, 56.8, 2.2], [-78.2, 54.8, 2.8], [-71.6, 52.8, 4.6], // and back, slanting the other way, under the hill, then a pop of air on the way home (2026-12-18)
  [-65, 49.4, 3.1],
  [-60.9, 43.6, 2.9], [-61.2, 36, 3], [-62.5, 29.4, 2.3], [-67.5, 24.2, 1.6], [-74.5, 23, 1.4] ]; // under it, through the lift, into the brakes
export const STEP = 0.25, CAR = 2.75, CARS = 4;
export function makeTrack() {
  const N = PTS.length, at = (u) => { const i = Math.floor(u), t = u - i, b = [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6], o = [0, 0, 0]; for (let k = 0; k < 4; k++) { const p = PTS[(i + k + N - 1) % N]; o[0] += p[0] * b[k]; o[1] += p[2] * b[k]; o[2] += p[1] * b[k]; } return o; };
  const raw = [], S = [0], M = N * 200; for (let i = 0; i <= M; i++) { raw.push(at(i / M * N)); if (i) S.push(S[i - 1] + Math.hypot(...raw[i].map((v, k) => v - raw[i - 1][k]))); }
  const L = S[M], n = Math.round(L / STEP), ds = L / n, P = []; for (let i = 0, j = 0; i < n; i++) { const s = i * ds; while (S[j + 1] < s) j++; const t = (s - S[j]) / (S[j + 1] - S[j]); P.push(raw[j].map((v, k) => v + (raw[j + 1][k] - v) * t)); }
  const w = (i) => ((i % n) + n) % n, sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const T = P.map((_, i) => unit(sub(P[w(i + 1)], P[w(i - 1)]))), K = P.map((_, i) => sub(T[w(i + 4)], T[w(i - 4)]).map((v) => v / (8 * ds))), Rt = T.map((t) => unit(cross(t, [0, 1, 0])));
  const near = (x, z, from = 0) => { let b = 0, d = 1e9; for (let i = from; i < n; i++) { const q = (P[i][0] - x) ** 2 + (P[i][2] - z) ** 2; if (q < d) { d = q; b = i; } } return b * ds; };
  const stop = near(-91, 23), lift0 = near(-104, 37), lift1 = near(-52.5, 37), brake = near(-64.5, 47, n >> 1); // (where the front car stands; the chain from and to; the brakes from)
  // one step of a train: s the front car's place, v its speed, gone how far since it set off; what pulls it: the middle of the train's slope
  const len = CAR * (CARS - 1), slope = (s) => { let y = 0; for (let k = 0; k < CARS; k++) y += T[w(Math.round((s - k * CAR) / ds))][1]; return y / CARS; };
  function step(v, s, gone, dt) { const u = ((s % L) + L) % L, home = L - gone; let a = -G * slope(u) - Math.sign(v) * (0.011 * G + 0.0009 * v * v);
    if (gone < L / 2 && u > stop - 1 && u < lift0) { a = clamp((3.6 - v) * 1.5, -1.5, 0.9); } else if (u >= lift0 - 1 && u < lift1 + len && v < 2.9) a = clamp((2.9 - v) * 3, -2, 2); else if (u >= lift0 && u < lift1 - 4) a = clamp((2.9 - v) * 3, -3, 3); // (pushed along to the lift; the chain, until the hill takes over)
    else if (gone > L / 2 && u > brake || (gone > L / 2 && u < stop)) { const t = Math.sqrt(Math.max(0, 2 * 1.9 * home)) + 0.05; a = v > t ? Math.max(-4.5, (t - v) / Math.max(dt, 0.02)) : Math.min(a, 0.2); if (v < 1 && home > 0.3) a = 0.8; }
    return Math.max(0, v + a * dt); }
  function lap(dt = 1 / 120) { const V = new Array(n).fill(0); let s = stop, v = 0, gone = 0, t = 0, i0 = Math.round(stop / ds); while (gone < L - 0.02 && t < 400) { v = step(v, s, gone, dt); if (v < 0.02 && t > 3 && gone < L - 1) return { stuck: gone, at: P[w(Math.round(s / ds))], t, V }; gone += v * dt; s += v * dt; t += dt; const i1 = Math.round(s / ds); for (let i = i0; i <= i1; i++) V[w(i)] = v; i0 = i1; } return { V, t }; }
  const run = lap(), V = run.V; // the lean: toward the middle of the bend, most of what would take the sideways pull away, eased along the track
  const lat = P.map((_, i) => dot(K[i], Rt[i]) * V[i] ** 2), smooth = (A, r) => { let acc = 0; const o = new Array(n); for (let i = -r; i <= r; i++) acc += A[w(i)]; for (let i = 0; i < n; i++) { o[i] = acc / (2 * r + 1); acc += A[w(i + r + 1)] - A[w(i - r)]; } return o; };
  const bank = smooth(smooth(lat.map((a, i) => { const u = i * ds, flat = Math.abs(u - stop) < 16 || (u > lift0 && u < lift1 + 1) ? 0 : 1; return flat * clamp(Math.atan(a / G) * 0.95, -1.03, 1.03); }), 14), 14);
  const U = T.map((t, i) => { const u0 = cross(Rt[i], t), c = Math.cos(bank[i]), s = Math.sin(bank[i]); return unit(u0.map((v, k) => v * c + Rt[i][k] * s)); }), R = T.map((t, i) => unit(cross(t, U[i])));
  // anywhere along it, between the points: { p, t, u, r }
  const mix = (A, i, f) => { const a = A[w(i)], b = A[w(i + 1)]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  const frame = (s) => { const q = s / ds, i = Math.floor(q), f = q - i; return { p: mix(P, i, f), t: unit(mix(T, i, f)), u: unit(mix(U, i, f)), r: unit(mix(R, i, f)) }; };
  return { P, T, U, R, V, K, Rt, bank, n, ds, L, stop, lift0, lift1, brake, len, step, frame, run };
}
