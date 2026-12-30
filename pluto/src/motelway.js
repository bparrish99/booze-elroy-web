// THE MOTEL's road, its line and its height (the owner, 2026-12-29: "Make the roads go waaaay further in either direction, and about a mile up the road... a gas station/convenience store! ...
// I'd love a horse farm on the other end of the road"). By the motel exactly as it was: a long gentle bend, climbing to the right. Past 150 m it winds and dips along the valley, about three
// kilometers each way; straight and level only where something stands beside it. Worked out once, a point every meter.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const ROADW = 3.7, WAYEND = 3250, ROUND = 2950; /* (half its width; how far it's built; where you come in again at the other end) */
const N = 3400, zs = new Float64Array(2 * N + 1), ys = new Float64Array(2 * N + 1), ss = new Float64Array(2 * N + 1), hyp = (x) => 25 + 60 * (Math.sqrt(1 + (x / 140) ** 2) - 1), hypS = (x) => 60 * x / (140 * 140 * Math.sqrt(1 + (x / 140) ** 2)), hill = (x) => 0.03 * x * sm(45, 130, Math.abs(x));
const GX = -1600, FX = 1600, level = (x) => (1 - sm(170, 75, Math.abs(x - GX))) * (1 - sm(230, 120, Math.abs(x - FX))); /* (0 beside the storage place and the farm) */
for (let i = -150; i <= 150; i++) { zs[i + N] = hyp(i); ys[i + N] = hill(i); ss[i + N] = hypS(i); }
for (const d of [1, -1]) { let z = hyp(150), y = hill(150 * d); for (let i = 151; i <= N; i++) { const x = i * d, w = sm(250, 520, i), L = level(x), s = (hypS(x) * (1 - sm(150, 480, i)) + d * w * (0.21 * Math.sin(i / 128 + (d > 0 ? 0.4 : 2.1)) + 0.12 * Math.sin(i / 61 + (d > 0 ? 3 : 0.8)) + (82 - z) * 0.0028)) * L, g = (0.03 * d * (1 - sm(150, 420, i)) + w * (0.034 * Math.sin(i / 190 + (d > 0 ? 2.6 : 1.2)) + 0.021 * Math.sin(i / 83 + 1) + ((d > 0 ? 11 : 6) - y) * 0.0016)) * L; z += s * d; y += g; zs[x + N] = z; ys[x + N] = y; ss[x + N] = s; } }
const at = (T, x) => { const q = clamp(x + N, 0, 2 * N - 0.001), i = Math.floor(q), f = q - i; return T[i] * (1 - f) + T[i + 1] * f; };
export const roadZ = (x) => (Math.abs(x) < 150 ? hyp(x) : at(zs, x)), roadY = (x) => (Math.abs(x) < 150 ? hill(x) : at(ys, x)), roadDir = (x) => { const s = Math.abs(x) < 150 ? hypS(x) : at(ss, x), l = Math.hypot(1, s); return [1 / l, s / l]; }, roadDist = (x, z) => Math.abs(z - roadZ(x)) * roadDir(x)[0];
// the two places on it, both on the mountains' side: their middle on the road's center line; w: half their width along it, d: how deep they go from it
export const STORE = { x: GX, z: roadZ(GX), y: roadY(GX), w: 35, d: 60 } /* (the self-storage place, since 2026-12-30; the gas station stood here) */, FARM = { x: FX, z: roadZ(FX), y: roadY(FX), w: 105, d: 112 };
const box = (S, x, z, m) => { const a = Math.max(0, Math.abs(x - S.x) - S.w), v = S.z - z, b = Math.max(0, v - S.d, -v); return 1 - sm(0, m, Math.hypot(a, b)); };
/* the ground levelled for them (farm: only gentled, a pasture rolls) */
export const levelled = (x, z, y) => { if (Math.abs(x - GX) < 60) y += (STORE.y - y) * box(STORE, x, z, 15); else if (Math.abs(x - FX) < 150) y += (FARM.y - y) * box(FARM, x, z, 30) * (0.8 + 0.2 * sm(-40, -25, -Math.abs(x - FX))); return y; };
export const opened = (x, z) => (Math.abs(x - GX) < 60 ? box(STORE, x, z, 5) > 0 : Math.abs(x - FX) < 150 ? box(FARM, x, z, 6) > 0 : false); /* (where no tree stands) */
