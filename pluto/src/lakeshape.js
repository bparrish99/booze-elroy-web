// The way through the big waterfall (the owner, 2026-12-18): behind the falling water a long winding tunnel, then a vast underground lake. The rock is ONE solid,
// a signed distance (air < 0, rock > 0) skinned by surface nets (the owner's standing rule since the cove: new rock is a carvable volume, never a sheet), so a new
// passage, room or opening later is one more entry in CARVE (air added, blended) or FILL (rock added), and nothing else changes. No three.js here: the worker
// (lake.worker.js) builds from it, and node can check it.
// Coordinates: the beach's own (local, before OFF), turned into the fall's frame: a = metres into the rock from the cliff's face at the fall (FALL, beach.js;
// the cove is a < 0), c = metres to the side (to the RIGHT as you row in; long written "left", which mirrored the cavern's picture), y = height (the sea and the lake at SEA). The cave is its own scene, but where it is matches
// the beach, so the boat goes on exactly where it was when the scenes change.
export const SEA = -1.0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }, smax = (a, b, k) => -smin(-a, -b, k);

// ---- noise: hashed value noise, smooth, the same everywhere (no Math.random: every visit the same cave)
const hash = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function vn(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const a = mix(hash(i, j, k), hash(i + 1, j, k), u), b = mix(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), c = mix(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), d = mix(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u);
  return mix(mix(a, b, v), mix(c, d, v), w) * 2 - 1; }
const fbm = (x, y, z, n) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < n; o++) { s += a * vn(x * f + o * 17.3, y * f - o * 9.1, z * f + o * 5.7); f *= 2.03; a *= 0.5; } return s; };
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- the tunnel: from just outside the face (behind the curtain) winding into the rock; its line swings side to side so you never see far down it
export const TUN = { a0: -6, a1: 122 }; // (where it starts, and where it has run on into the cavern)
export const tunC = (a) => 10 * Math.sin(a / 18) * sm(4, 26, a) + 5 * sm(70, 118, a); // (its middle, sideways)
const tunSlope = (a) => (tunC(a + 0.5) - tunC(a - 0.5));
export const tunW = (a) => 4.3 + 0.7 * vn(a * 0.07, 3.1, 0.4) + 1.2 * sm(95, 118, a) + 2.6 * sm(10, -3, a); // (wider at the mouth: a boat coming through the fall off its middle isn't caught) // (half its width at the water)
export const tunTop = (a) => SEA + 3.7 + 1.3 * vn(a * 0.05, 7.7, 1.9) + 0.9 * Math.max(0, vn(a * 0.13, 2.2, 5.1)) + 8 * sm(100, 122, a); // (its roof over the water: low in places)
function tunnel(a, c, y) { if (a < TUN.a0 - 6 || a > TUN.a1 + 8) return 1e3; const aa = clamp(a, TUN.a0, TUN.a1), l = (c - tunC(aa)) / Math.sqrt(1 + tunSlope(aa) ** 2), W = tunW(aa), yc = SEA + 0.2, H = tunTop(aa) - yc;
  const e = Math.hypot(l / W, (y - yc) / (y > yc ? H : 4)) - 1; return Math.max(e * Math.min(W, H) * 0.9, TUN.a0 - a); } // (an ellipse round the water; the end inside the curtain cut square)

// ---- the cavern: a vast hollow, longer than it is wide, its roof high over the lake; the tunnel comes into its near end
export const CAV = { a: 330, c: 18, ra: 222, rc: 170, up: 90, dn: 14 }; // (huge, so the picture in its lights hides in it: the owner, 2026-12-18, "not clear where it is when you go in"; it was 92 / 74 / 40, then 140 / 110 / 62)
// THE PICTURE (the owner, 2026-12-18, the garden's trick on the lake): from one spot on the water, looking this way, lights floating at every depth line up into the
// game's screen: the maze, Pac-Man and the four ghosts at READY. lake.worker.js places them, beachlake.js shows the game, shore.js locks the view there.
// y: the boat's eye (the camera sits SEA + 1.42 in it); th: the way you look, off straight in toward c (left); pitch: up; half: half the screen's height (D0 a plane's distance)
export const LSPOT = { a: 450, c: 40, y: SEA + 1.42, th: Math.PI - 0.3, /* (at the far end, looking back up toward the way in: coming in you face the picture from its wrong side, where it's all scattered) */ pitch: 25 * Math.PI / 180, half: 23 * Math.PI / 180, D0: 10 };
export const LPS = 2 * LSPOT.D0 * Math.tan(LSPOT.half) / 288; // (meters a game pixel on that plane)
export function lookDir(px, py) { const ch = Math.cos(LSPOT.th), sh = Math.sin(LSPOT.th), cp = Math.cos(LSPOT.pitch), sp = Math.sin(LSPOT.pitch), D = LSPOT.D0, x = (px - 112) * LPS, y = (144 - py) * LPS; /* (a: in, c: to the RIGHT as you row in (frameOf's C), so the picture's right is +c turned) */
  const f = [cp * ch, cp * sh, sp], u = [-sp * ch, -sp * sh, cp], r = [-sh, ch, 0] /* (was [sh, -ch]: the picture came out mirrored, Blinky looking right and Inky and Clyde swapped (the owner, 2026-12-20, "clearly the worst bug in the history of this game")) */, v = [f[0] * D + r[0] * x + u[0] * y, f[1] * D + r[1] * x + u[1] * y, f[2] * D + r[2] * x + u[2] * y], l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; } // ([da, dc, dy])
function ellipsoid(x, y, z, rx, ry, rz) { const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return k0 * (k0 - 1) / k1; }
function cavern(a, c, y) { const da = a - CAV.a, dc = c - CAV.c, dy = y - SEA; return ellipsoid(da, dy, dc, CAV.ra, dy > 0 ? CAV.up : CAV.dn, CAV.rc); }

// ---- FILL: rock added later goes here (each { k, a, c, r, ... }, read by fill()); the shapes fill() knows: col, rock, tite / stite (stalactites)
export const FILL = [{ k: "col", a: 163.6, c: 12.7, r: 12, w: 1.3, rough: 0.6 },
  // landmarks for scale (the owner, 2026-12-18: huge but it didn't FEEL huge, "some general scale markers", not crowding the place): two more columns, stalagmites
  // rising out of the water, great stalactites hanging from the roof, at every distance; all out of the picture's view from the spot (38+ degrees off its middle)
  // and off the straight way from the tunnel to the spot. Made bigger the same day: small, "a bunch of them just look like nipples" (the owner)
  // then "these look like clown hats. We just need BIG ASS ROCK FORMATIONS" (the owner): cones and smooth columns out; great rugged masses of rock (crag) rising from the
  // water, a column like a mountain's flank, hanging masses (tite) from the roof, all rough as the walls are
  // and then ("This is the way"): "no more drippy upside-down clown hats, it should ALL be these cool big rock formations/mountains from the ground up, and as many and as
  // large as you can fit without obscuring ... the thing": packed biggest first (scratch script), 27+ degrees off the picture's middle, clear of the way from the
  // tunnel to the spot (needlessly: see below), its mouth and the spot, and 10 m between them to row through
  { k: "crag", a: 252, c: -101, r: 42, H: 41, w: 4.2 }, { k: "crag", a: 397, c: -127, r: 42, H: 30, w: 5.1 }, { k: "crag", a: 497, c: -45, r: 42, H: 46, w: 1.6 }, { k: "crag", a: 472, c: 142, r: 42, H: 22, w: 0.2 }, { k: "crag", a: 343, c: -33, r: 27, H: 55, w: 1.4 }, { k: "crag", a: 143, c: -61, r: 27, H: 20, w: 4.9 }, { k: "crag", a: 541, c: 52, r: 24, H: 19, w: 2.9 }, { k: "crag", a: 368, c: 179, r: 24, H: 23, w: 1.9 }, { k: "crag", a: 412, c: -8, r: 15, H: 41, w: 0.5 }, { k: "crag", a: 263, c: -14, r: 10, H: 30, w: 3.6 }, { k: "crag", a: 205, c: -23, r: 10, H: 30, w: 3.1 }, { k: "crag", a: 390, c: 120, r: 8, H: 26, w: 3.4 },
  // and on the way (the owner: "there are no rock formations in between you and the magic spot ... I'd love more big mountains/rocks along that journey"): the way was
  // kept clear for nothing; only the picture's lights need clear air, all within 150 m of the spot, so in its view a rock may stand past 168 m from it, behind them
  { k: "crag", a: 229, c: 43, r: 25, H: 63, w: 3.7 }, { k: "crag", a: 144, c: 92, r: 32, H: 29, w: 3.9 }, { k: "crag", a: 243, c: 149, r: 40, H: 28, w: 2.5 }]; // (moved over and widened the same day: from the mouth it now hides Blinky's red streak too, the picture's lights 1-25 degrees off the way in, 22 m outside the picture's cone; the cavern was EMPTY by the owner's word ("none of them big ass poles") until they asked for this one, 2026-12-18: one column 80 m in, on the line from the way in to THE PICTURE's spot, so coming in it hides where the picture's lights crowd; outside the picture's cone from the spot by 25 m, never in its way)
const roofAt = (a, c) => { const u = (a - CAV.a) / CAV.ra, v = (c - CAV.c) / CAV.rc, q = 1 - u * u - v * v; return SEA + CAV.up * Math.sqrt(Math.max(q, 0)); };
for (const f of FILL) if (f.k === "tite") f.top = roofAt(f.a, f.c) + 3;
// a coarse grid of what's near, so each sample only looks at its neighbours
const CELL = 12, GRID = new Map(); for (const f of FILL) { const reach = f.r * 1.35 + (f.k === "col" ? 12 : 8); /* (a column flares 6 m at its top) */ for (let i = Math.floor((f.a - reach) / CELL); i <= Math.floor((f.a + reach) / CELL); i++) for (let j = Math.floor((f.c - reach) / CELL); j <= Math.floor((f.c + reach) / CELL); j++) { const key = i * 1000 + j; if (!GRID.has(key)) GRID.set(key, []); GRID.get(key).push(f); } }
// THE ROCKS, MADE IN BLENDER (the owner, 2026-12-23: "the rocks and pillars are cheesy and lame looking"; scripts/lake/rocks.py, src/lake/rocks.bin.gz): the same places and sizes as FILL, real broken rock.
// The file: how long its list is, the list (JSON), then the numbers. For each: its shape, the shade of every corner, and how far its rock is from anywhere near (g3: a 2 m grid; g2: .5 m at the boat's height)
let ROCKS = null;
export function readRocks(buf) { const n = new Uint32Array(buf, 0, 1)[0], base = 4 + n, H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  return H.map((h) => { const p = h.pos.map((o) => new Uint16Array(buf, base + o, h.nv)), m = h.nrm.map((o) => new Int8Array(buf, base + o, h.nv)), code = new Uint32Array(buf, base + h.idx, h.nt * 3), P = new Float32Array(h.nv * 3), N = new Float32Array(h.nv * 3), I = new Uint32Array(h.nt * 3), at = [0, 0, 0];
    for (let i = 0; i < h.nv; i++) for (let k = 0; k < 3; k++) { at[k] = (at[k] + p[k][i]) & 65535; P[i * 3 + k] = h.lo[k] + at[k] / 65535 * (h.hi[k] - h.lo[k]); N[i * 3 + k] = m[k][i] / 127; } for (let i = 0; i < h.nv; i++) { P[i * 3] += h.a; P[i * 3 + 1] += h.c; }
    let hw = 0; for (let i = 0; i < I.length; i++) { const v = hw - code[i]; I[i] = v; if (v === hw) hw++; } /* (a, c, y) */
    return { ...h, P, N, I, ao: new Uint8Array(buf, base + h.ao, h.nv), G3: new Int8Array(buf, base + h.g3, h.n3[0] * h.n3[0] * h.n3[1]), G2: new Int8Array(buf, base + h.g2, h.n2 * h.n2) }; }); }
export const setRocks = (l) => { ROCKS = l; }, rocks = () => ROCKS;
const near3 = (a, c, y) => { let d = 1e3; for (const f of ROCKS) { const [n, m] = f.n3, x = (a - f.a + f.ext) / 2, z = (c - f.c + f.ext) / 2, h = Math.max(0, (y - SEA + 1) / 2); if (x < 0 || z < 0 || x >= n - 1 || z >= n - 1 || h >= m - 1) continue; const i = Math.floor(x), j = Math.floor(z), k = Math.floor(h), u = x - i, v = z - j, w = h - k, g = (p, q, r) => f.G3[((i + p) * n + j + q) * m + k + r]; d = Math.min(d, 0.1 * mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w)); } return d; };
const near2 = (a, c) => { let d = 1e3; for (const f of ROCKS) { const n = f.n2, x = (a - f.a + f.ext) * 2, z = (c - f.c + f.ext) * 2; if (x < 0 || z < 0 || x >= n - 1 || z >= n - 1) continue; const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, g = (p, q) => f.G2[(i + p) * n + j + q]; d = Math.min(d, 0.1 * mix(mix(g(0, 0), g(1, 0), u), mix(g(0, 1), g(1, 1), u), v)); } return d; };
export function fill(a, c, y) { if (ROCKS) return near3(a, c, y); const L = GRID.get(Math.floor(a / CELL) * 1000 + Math.floor(c / CELL)); if (!L) return 1e3; let d = 1e3;
  for (const f of L) { const h = Math.hypot(a - f.a, c - f.c), o = f.w * 31.7, rough = (k) => k * (5.5 * fbm(a / 24 + o, y / 19, c / 24, 3) + 1.9 * fbm(a / 7.5, y / 5.5 + o, c / 7.5, 2) + 0.45 * fbm(a / 2.2, y / 1.7, c / 2.2 + o, 2)); /* (rough as the walls: great lumps, crags, grain) */
    if (f.k === "col") { const wob = 0.8 * Math.sin(y * 0.15 + f.w) + 0.5 * Math.sin(y * 0.37 + f.w * 2), flare = 4 * Math.exp(-(((y - SEA) / 5) ** 2)) + 2 * sm(CAV.up * 0.8, CAV.up, y - SEA), flute = 0.55 * Math.sin(Math.atan2(c - f.c, a - f.a) * 9 + f.w + 0.02 * y); d = smin(d, h - (f.r + 0.6 * wob + flare + flute) + rough(f.rough || 0), 2); } /* (its top no longer swells into the roof: "the weird bulbous part at the top", the owner, 2026-12-18) */
    else if (f.k === "rock") d = smin(d, ellipsoid(a - f.a, y - SEA, c - f.c, f.r, f.h, f.r * (0.7 + 0.3 * Math.sin(f.w))), 1.5);
    else if (f.k === "crag") { const t = clamp((y - SEA) / f.H, 0, 1.3), lx = Math.cos(f.w * 2.1) * 0.18 * (y - SEA), lz = Math.sin(f.w * 2.1) * 0.18 * (y - SEA), hh = Math.hypot(a - f.a - lx, c - f.c - lz), R = f.r * (1 - 0.62 * Math.min(1, t) ** 1.3);
      d = smin(d, smax((hh - R) * 0.75, y - SEA - f.H, 6) + rough(1), 3); } /* (a crag: a broad foot under the water, leaning a little as it climbs, tapering to a blunt broken top) */
    else { const t = clamp((f.top - y) / (f.L + 3), 0, 1), rad = f.r * (1 - t) ** 1.15, tip = f.top - f.L - 3 - y; d = smin(d, Math.max((h - rad) * 0.75, tip) + rough(0.35 + 0.5 * (1 - t)), 2); } } /* (a great hanging mass (tite), rough, its point less so) */
  return d; }

// ---- CARVE: air added later goes here (each [fn(a, c, y) -> distance, blend]); empty for now, the way the cave can grow
export const CARVE = [];

// the whole shape: air < 0 (cave: the tunnel and the cavern alone, without the rocks standing in it)
export function air(a, c, y) { const d = cave(a, c, y); if (d > 12) return d; const r = fill(a, c, y); return r < 1e3 ? smax(d, -r, 0.8) : d; }
export function cave(a, c, y) { let d = smin(tunnel(a, c, y), cavern(a, c, y), 7); for (const [f, k] of CARVE) d = smin(d, f(a, c, y), k);
  if (d > 12) return d; // (far into the rock: nothing below can bring it back)
  const big = a > 95 ? 6.5 * fbm(a / 38, y / 30, c / 38, 3) * sm(95, 125, a) : 0, mid = 1.6 * fbm(a / 9, y / 7, c / 9, 2) * (a > 95 ? 1 : 0.55), fine = 0.35 * fbm(a / 2.2, y / 1.6, c / 2.2, 2);
  return d + big + mid + fine; }

// ---- the frame: from the beach's (local) x, z to a, c and back (fall: { x, z, nx, nz }, the face's outward normal, as beach.js FALL)
export function frameOf(fall) { const Dx = -fall.nx, Dz = -fall.nz, Cx = -Dz, Cz = Dx; // (D into the rock; C to its RIGHT as you row in (y up: facing -z, C is +x); the notes long said left)
  return { toAC: (x, z) => [(x - fall.x) * Dx + (z - fall.z) * Dz, (x - fall.x) * Cx + (z - fall.z) * Cz], toXZ: (a, c) => [fall.x + Dx * a + Cx * c, fall.z + Dz * a + Cz * c], D: [Dx, Dz], C: [Cx, Cz] }; }

// the boat's rule here: blocked within m of rock at the water and a little above it (its sides), or anywhere outside the cave's water
export const blocked = (a, c, m = 1.0) => ROCKS ? Math.max(Math.min(cave(a, c, SEA + 0.25), cave(a, c, SEA + 1.1)), -near2(a, c)) > -m : Math.min(air(a, c, SEA + 0.25), air(a, c, SEA + 1.1)) > -m;

// ---- surface nets: in a box (in a, c, y) on a grid of h, a vertex in every cell the surface crosses (the mean of its crossings), a quad across every crossed
// edge, facing the air; normals from the shape itself. keep(a, c, y): whether a quad belongs to this box (boxes overlap a little, each keeping its own side)
export function nets(box, h, keep, air) { const [a0, c0, y0, a1, c1, y1] = box, NA = Math.ceil((a1 - a0) / h) + 1, NY = Math.ceil((y1 - y0) / h) + 1, NC = Math.ceil((c1 - c0) / h) + 1, id = (i, j, k) => (i * NY + j) * NC + k;
  const V = new Float32Array(NA * NY * NC); for (let i = 0; i < NA; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NC; k++) V[id(i, j, k)] = air(a0 + i * h, c0 + k * h, y0 + j * h);
  const cv = new Int32Array(NA * NY * NC).fill(-1), P = [], E3 = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float64Array(8);
  for (let i = 0; i < NA - 1; i++) for (let j = 0; j < NY - 1; j++) for (let k = 0; k < NC - 1; k++) { let pos = 0; for (let e = 0; e < 8; e++) { v[e] = V[id(i + E3[e][0], j + E3[e][1], k + E3[e][2])]; if (v[e] > 0) pos++; } if (pos === 0 || pos === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [p, q] of ED) { const va = v[p], vb = v[q]; if ((va > 0) === (vb > 0)) continue; const t = va / (va - vb), A = E3[p], B = E3[q]; sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; n++; }
    cv[id(i, j, k)] = P.length / 3; P.push(a0 + (i + sx / n) * h, y0 + (j + sy / n) * h, c0 + (k + sz / n) * h); }
  const Q = [], quad = (p, q, r, s, flip) => { if (p < 0 || q < 0 || r < 0 || s < 0) return; const m = [p, q, r, s]; let ma = 0, mc = 0, my = 0; for (const x of m) { ma += P[x * 3]; my += P[x * 3 + 1]; mc += P[x * 3 + 2]; } if (keep && !keep(ma / 4, mc / 4, my / 4)) return; Q.push(...(flip ? [p, s, r, q] : [p, q, r, s])); };
  for (let i = 1; i < NA - 1; i++) for (let j = 1; j < NY - 1; j++) for (let k = 1; k < NC - 1; k++) { const s0 = V[id(i, j, k)] > 0;
    if (s0 !== (V[id(i + 1, j, k)] > 0)) quad(cv[id(i, j - 1, k - 1)], cv[id(i, j, k - 1)], cv[id(i, j, k)], cv[id(i, j - 1, k)], !s0);
    if (s0 !== (V[id(i, j + 1, k)] > 0)) quad(cv[id(i - 1, j, k - 1)], cv[id(i, j, k - 1)], cv[id(i, j, k)], cv[id(i - 1, j, k)], s0);
    if (s0 !== (V[id(i, j, k + 1)] > 0)) quad(cv[id(i - 1, j - 1, k)], cv[id(i, j - 1, k)], cv[id(i, j, k)], cv[id(i - 1, j, k)], !s0); }
  const N = new Float32Array(P.length), e = h * 0.5; for (let x = 0; x < P.length; x += 3) { const a = P[x], y = P[x + 1], c = P[x + 2], gx = air(a + e, c, y) - air(a - e, c, y), gy = air(a, c, y + e) - air(a, c, y - e), gz = air(a, c + e, y) - air(a, c - e, y), l = Math.hypot(gx, gy, gz) || 1; N[x] = -gx / l; N[x + 1] = -gy / l; N[x + 2] = -gz / l; } // (pointing into the air)
  return { P: new Float32Array(P), N, Q }; }
