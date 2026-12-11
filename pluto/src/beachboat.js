// The beach beyond the portal, further out (the owner, 2026-12-10): a wooden pier with a little varnished runabout moored at its end, the boat itself (E boards,
// W / S row, A / D steer, E gets out wherever there's somewhere to step), and a distant island with a small jetty facing the beach.
// The island is part of the ground (isleH, here and in GLSL, taken into beach.js sandH), so the sea's depth, its colour and the walk all know it.
// Built in the beach's local coordinates (x along the beach, z out to sea). Deterministic shapes; the boat's life runs on the beach's clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import PLANKS from "./bar/planks-c.webp?url";
import PLANKS_N from "./bar/planks-n.webp?url";
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const SEA = -1.0;
export const MUSEUM_BUILT = typeof location !== "undefined" && new URLSearchParams(location.search).has("museum"); // (?museum: the finished Pac-Man Museum instead of its construction site, until the owner picks how it opens)
// ---- the island: an uneven round of sand rising to a grassy hill; its shore where isleH crosses SEA (u ~0.96)
export const ISLE = { x: -140, z: 640, R: 105 };
const isleRR = (a) => ISLE.R * (1 + 0.12 * Math.sin(3 * a + 1) + 0.07 * Math.sin(5 * a + 2) + 0.04 * Math.sin(9 * a + 0.5));
const isleU = (x, z) => Math.hypot(x - ISLE.x, z - ISLE.z) / isleRR(Math.atan2(z - ISLE.z, x - ISLE.x + 1e-6));
const isleProf = (u) => { const e = Math.max(0, u - 1.05); return SEA + 1.2 - 12 * Math.max(0, u - 0.86) - 20 * e * e + 26 * (1 - sm(0, 0.8, u)) + 1.5 * (1 - sm(0.7, 0.86, u)); };
// its top flattened for the Pac-Man Museum's building site (the owner, 2026-12-10): a soft min with TOP, so the hill becomes a plateau with a rounded rim
export const TOP = SEA + 17, SITE = (() => { const l = Math.hypot(ISLE.x, ISLE.z), fx = -ISLE.x / l, fz = -ISLE.z / l; return { x: ISLE.x, z: ISLE.z, fx, fz, W: 21, D: 17 }; })(); // (the site's front faces the beach: fx, fz; the fence W x D either side of the middle)
export const siteL = (x, z) => { const dx = x - SITE.x, dz = z - SITE.z; return [dx * SITE.fz - dz * SITE.fx, dx * SITE.fx + dz * SITE.fz]; }; // (across, toward the front)
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
export function isleH(x, z, noise) { const u = isleU(x, z); if (u > 2.2) return -40; let h = isleProf(u); if (noise) h += noise(x, z) * (1 - sm(0.6, 0.84, u)); return smin(h, TOP, 5); } // (the noise only inland, far above the sea: the GLSL copy has none)
export const ISLE_GLSL = /* glsl */ `float isleH(vec2 p) { vec2 d = p - vec2(${ISLE.x.toFixed(1)}, ${ISLE.z.toFixed(1)}); float a = atan(d.y, d.x + 1e-6);
  float u = length(d) / (${ISLE.R.toFixed(1)} * (1. + .12 * sin(3. * a + 1.) + .07 * sin(5. * a + 2.) + .04 * sin(9. * a + .5))), e = max(0., u - 1.05);
  float h = ${SEA.toFixed(2)} + 1.2 - 12. * max(0., u - .86) - 20. * e * e + 26. * (1. - smoothstep(0., .8, u)) + 1.5 * (1. - smoothstep(.7, .86, u)), q = max(5. - abs(h - ${TOP.toFixed(2)}), 0.) / 5.; return min(h, ${TOP.toFixed(2)}) - q * q * 1.25; }`;
// ---- where things stand (the beach keeps its palms and boulders clear of them)
export const PIER = { x: 28, z0: 6, ramp: 9, z2: 112.2, hw: 1.3, y: SEA + 1.9, head: { x0: 23.8, x1: 32.2, z0: 107, z1: 112.2 } };
export const CAB = { x: -11.2, z: 14.8, fx: 0.24, fz: 0.97 }; // (the owner, 2026-12-10: in the view as you step out of the portal, to its right)
export const keepClear = (x, z) => (Math.abs(x - PIER.x) < 5 && z < 125) || Math.hypot(x - CAB.x, z - CAB.z) < 8;
const HOME = { x: 29.4, z: 113.35, yaw: 0 }; // (the boat's berth: along the T's seaward face, port side to it)
// a seeded random
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// a box from a to b (its length along a -> b), wdt across, hgt up: a matrix for one instance of a unit box
const UP = V3(0, 1, 0), REF = V3(0, 0, 1);
function beamM(a, b, wdt, hgt) { const X = b.clone().sub(a), len = X.length(); X.normalize(); const Z = X.clone().cross(Math.abs(X.y) > 0.99 ? REF : UP).normalize(), Y = Z.clone().cross(X); const m = new THREE.Matrix4().makeBasis(X, Y, Z); m.scale(V3(len, hgt, wdt)); m.setPosition(a.clone().add(b).multiplyScalar(0.5)); return m; }
function instanced(geo, mat, list) { const m = new THREE.InstancedMesh(geo, mat, list.length), c = new THREE.Color(); list.forEach(([M, col], i) => { m.setMatrixAt(i, M); m.setColorAt(i, c.setRGB(...col)); }); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; return m; }
const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,210,140,1)"); g.addColorStop(0.3, "rgba(255,160,70,0.35)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
// ---- boat textures: mahogany grain (hull, a few seams), the deck's planks with pale caulking along them, the transom's name
function woodCanvas(w, h, seams, caulk, seed) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), r = rng(seed); x.fillStyle = "#c8c8c8"; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const y = r() * h, l = 40 + r() * w * 0.6, x0 = r() * w, v = 150 + Math.floor(r() * 105); x.strokeStyle = `rgba(${v},${v},${v},${0.15 + r() * 0.25})`; x.lineWidth = 0.6 + r() * 1.6; x.beginPath(); x.moveTo(x0, y); x.bezierCurveTo(x0 + l * 0.3, y + (r() - 0.5) * 3, x0 + l * 0.7, y + (r() - 0.5) * 3, x0 + l, y + (r() - 0.5) * 2); x.stroke(); }
  for (let i = 0; i < seams; i++) { const y = (i + 0.5) * h / seams; x.fillStyle = caulk ? "rgba(255,246,222,0.95)" : "rgba(40,30,25,0.55)"; x.fillRect(0, y - (caulk ? 1.4 : 0.8), w, caulk ? 2.8 : 1.6); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function nameTex() { const c = document.createElement("canvas"); c.width = 512; c.height = 160; const x = c.getContext("2d"); x.clearRect(0, 0, 512, 160); x.textAlign = "center"; x.fillStyle = "#e9c46a"; x.strokeStyle = "#5a3a10"; x.lineWidth = 3;
  x.font = "italic bold 72px Georgia, serif"; x.strokeText("Last Call", 256, 82); x.fillText("Last Call", 256, 82); x.font = "bold 26px Georgia, serif"; x.fillText("BEYOND THE PORTAL", 256, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// ---- the boat: a varnished mahogany runabout, 5.2 m; local +x forward, +z starboard, y 0 its waterline
const BL = 5.2, BB = 1.95;
const bhb = (t) => BB / 2 * (t < 0.55 ? 0.86 + 0.14 * Math.sin(t / 0.55 * PI / 2) : Math.pow(Math.max(0, Math.cos((t - 0.55) / 0.45 * PI / 2)), 0.8)), bsheer = (t) => 0.78 + 0.22 * t ** 2.2, bkeel = (t) => -0.3 + 0.8 * sm(0.5, 1.0, t) ** 1.7;
const bx = (t) => (t - 0.5) * BL;
function hullGeo() { const NS = 64, SUB = 4, P = [], C = [], UV = [], I = []; let ring = 0;
  const side = (t) => { const k = bkeel(t), sh = bsheer(t), ch = Math.min(sh - 0.05, k + 0.13 + 0.12 * t), cp = [[0, k], [0.5, k + 0.55 * (ch - k)], [0.88, ch], [0.98, ch + 0.5 * (sh - ch)], [1, sh]], out = [];
    for (let s = 0; s < cp.length - 1; s++) for (let j = 0; j < SUB; j++) { const f = j / SUB; out.push([cp[s][0] + (cp[s + 1][0] - cp[s][0]) * f, cp[s][1] + (cp[s + 1][1] - cp[s][1]) * f]); } out.push(cp[cp.length - 1]); return out; };
  const colOf = (y) => (y < 0.05 ? [0.36, 0.07, 0.05] : y < 0.13 ? [0.95, 0.93, 0.88] : [0.62, 0.24, 0.1]);
  for (let i = 0; i <= NS; i++) { const t = i / NS, hb = bhb(t), sd = side(t), pts = [...sd.slice(1).reverse().map(([f, y]) => [-f, y]), ...sd]; ring = pts.length;
    pts.forEach(([f, y], j) => { P.push(bx(t), y, f * hb); C.push(...colOf(y)); UV.push(t * 3.4, j / (pts.length - 1) * 2); }); }
  for (let i = 0; i < NS; i++) for (let j = 0; j < ring - 1; j++) { const a = i * ring + j, b = a + ring; I.push(a, a + 1, b, a + 1, b + 1, b); }
  { const c0 = P.length / 3, hb = bhb(0), sd = side(0); let cy = 0; sd.forEach(([, y]) => (cy += y)); cy /= sd.length; P.push(bx(0) - 0.001, cy, 0); C.push(0.62, 0.24, 0.1); UV.push(0.5, 0.5); // the transom
    for (let j = 0; j < ring; j++) { P.push(P[j * 3] - 0.001, P[j * 3 + 1], P[j * 3 + 2]); C.push(...colOf(P[j * 3 + 1])); UV.push(P[j * 3 + 2] / hb, P[j * 3 + 1] * 2); } for (let j = 0; j < ring - 1; j++) I.push(c0, c0 + 1 + j, c0 + 2 + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
function deckStrip(t0, t1, crown, width, yOf, NS = 24, NW = 10) { const P = [], UV = [], I = []; // a crowned surface between the sheers (or across the cockpit floor), planks along it
  for (let i = 0; i <= NS; i++) { const t = t0 + (t1 - t0) * i / NS, hb = width(t); for (let j = 0; j <= NW; j++) { const f = j / NW * 2 - 1, z = f * hb; P.push(bx(t), yOf(t) + crown * (1 - f * f) * (hb / (BB / 2)), z); UV.push(bx(t) / 1.6, z / BB * 1.0 + 0.5); } }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j, b = a + NW + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } // (facing up)
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
function makeBoatMesh(env) { const B = new THREE.Group(), r = rng(5);
  const hullTex = woodCanvas(1024, 256, 10, false, 11), deckTex = woodCanvas(1024, 512, 9, true, 12);
  const hullM = env(new THREE.MeshStandardMaterial({ vertexColors: true, map: hullTex, roughness: 0.22, metalness: 0, envMapIntensity: 1.3, side: THREE.DoubleSide }));
  const deckM = env(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.62, 0.26, 0.11), map: deckTex, roughness: 0.2, envMapIntensity: 1.4 }));
  const floorM = env(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.55, 0.38, 0.22), map: deckTex, roughness: 0.6 }));
  const chrome = env(new THREE.MeshStandardMaterial({ color: 0xd8dde2, roughness: 0.12, metalness: 1, envMapIntensity: 1.6 })), leather = env(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.86, 0.8, 0.68), roughness: 0.55 }));
  const white = env(new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.35 })), dark = env(new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.5, metalness: 0.3 }));
  B.add(new THREE.Mesh(hullGeo(), hullM));
  const FD = 0.58, AD = 0.12, FLOOR = 0.16;
  B.add(new THREE.Mesh(deckStrip(FD, 1, 0.07, bhb, bsheer), deckM)); B.add(new THREE.Mesh(deckStrip(0, AD, 0.04, bhb, bsheer, 6), deckM)); // foredeck, aft deck
  B.add(new THREE.Mesh(deckStrip(AD, FD, 0, (t) => bhb(t) * 0.86, () => FLOOR, 16, 6), floorM)); // the cockpit's floor
  for (const t of [AD, FD]) { const hb = bhb(t), sh = bsheer(t), s = new THREE.Shape([new THREE.Vector2(-hb * 0.86, FLOOR), new THREE.Vector2(hb * 0.86, FLOOR), new THREE.Vector2(hb * 0.985, sh), new THREE.Vector2(-hb * 0.985, sh)]); // its bulkheads
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), hullM.clone()); m.material.vertexColors = false; m.material.color.setRGB(0.5, 0.19, 0.08); m.material.side = THREE.DoubleSide; m.rotation.y = PI / 2; m.position.x = bx(t); B.add(m); }
  { const pts = (sgn) => Array.from({ length: 41 }, (_, i) => { const t = i / 40; return V3(bx(t), bsheer(t) - 0.015, sgn * bhb(t) * 1.005); }); // the rub rail, round the bow
    const P = [...pts(-1), ...pts(1).reverse().slice(1)]; B.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 160, 0.022, 6), chrome)); }
  { const hb = bhb(FD) * 0.93, sh = bsheer(FD), N = 16, H = 0.26, P = [], I = []; // the windscreen: curved, leaning back
    for (let i = 0; i <= N; i++) { const f = i / N * 2 - 1, z = f * hb, x0 = bx(FD) + 0.02 - 0.26 * f * f; P.push(x0, sh + 0.01, z, x0 - 0.17, sh + H, z * 0.97); } for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const glass = new THREE.Mesh(g, env(new THREE.MeshStandardMaterial({ color: 0x9fc4cc, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.22, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false }))); glass.renderOrder = 7; B.add(glass);
    const top = [], left = [], right = []; for (let i = 0; i <= N; i++) top.push(V3(P[i * 6 + 3], P[i * 6 + 4], P[i * 6 + 5])); B.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(top), 40, 0.016, 6), chrome));
    for (const [arr, i] of [[left, 0], [right, N]]) { arr.push(V3(P[i * 6], P[i * 6 + 1], P[i * 6 + 2]), V3(P[i * 6 + 3], P[i * 6 + 4], P[i * 6 + 5])); B.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(arr[0], arr[1]), 2, 0.016, 6), chrome)); } }
  { const dash = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, bhb(FD) * 1.7), deckM); dash.position.set(bx(FD) - 0.06, bsheer(FD) - 0.2, 0); dash.rotation.z = 0.5; B.add(dash); // the dash: gauges and the wheel
    for (const z of [0.2, 0.42, 0.64]) { const g = new THREE.Group(); g.position.set(bx(FD) - 0.11, bsheer(FD) - 0.19, z - 0.42 + 0.0); g.rotation.set(0, -PI / 2, 0); g.rotateX(-0.5); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 20), chrome), face = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.85, 0.7) })), needle = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.035, 0.002), new THREE.MeshBasicMaterial({ color: 0x222222 })); needle.position.set(0.01, 0.01, 0.002); needle.rotation.z = -0.7 + z; g.add(rim, face, needle); B.add(g); }
    const wheel = new THREE.Group(); wheel.position.set(0.16, 0.93, 0.42); wheel.rotation.set(-0.5, -PI / 2, 0, "YXZ"); B.add(wheel); const ivory = env(new THREE.MeshStandardMaterial({ color: 0xf1e8d2, roughness: 0.3 }));
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.014, 8, 36), ivory)); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6), chrome); const a = PI / 2 + i * 2 * PI / 3; s.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0); s.rotation.z = a - PI / 2; wheel.add(s); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.05, 12), chrome); hub.rotation.x = PI / 2; wheel.add(hub); const col = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), chrome); col.rotation.x = PI / 2; col.position.z = -0.14; wheel.add(col); B.wheel = wheel; }
  for (const [x, w] of [[-0.3, 0.84], [-1.5, 0.86]]) { const t = x / BL + 0.5, hb = bhb(t) * w; // the benches: a cream cushion on a mahogany base, a back leaning against what's behind
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.26, hb * 2), deckM); base.position.set(x, FLOOR + 0.13, 0); B.add(base);
    const cush = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.12, hb * 2 - 0.04, 3, 0.05), leather); cush.position.set(x + 0.01, FLOOR + 0.32, 0); B.add(cush);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.46, hb * 2 - 0.06, 3, 0.05), leather); back.position.set(x - 0.3, FLOOR + 0.58, 0); back.rotation.z = 0.2; B.add(back);
    for (let i = 1; i < 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.36, 0.01), env(new THREE.MeshStandardMaterial({ color: 0xb8ad94, roughness: 0.6 }))); p.position.set(x - 0.24, FLOOR + 0.58, -hb + (2 * hb) * i / 4); p.rotation.z = 0.2; B.add(p); } } // (tufted seams on the backs)
  { const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), new THREE.MeshStandardMaterial({ map: nameTex(), transparent: true, roughness: 0.3, metalness: 0.6, color: 0xffffff })); nm.position.set(bx(0) - 0.012, 0.46, 0); nm.rotation.y = -PI / 2; B.add(nm); } // the name on the transom
  for (const [t, s] of [[0.93, 0], [0.04, -1], [0.04, 1]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.035), chrome); c.position.set(bx(t), bsheer(t) + 0.04 + (s ? 0 : 0.03), s * bhb(t) * 0.75); B.add(c); } // cleats
  { const fl = new THREE.Group(); fl.position.set(bx(0) + 0.2, bsheer(0), -bhb(0) * 0.6); B.add(fl); const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.7, 6), chrome); staff.position.y = 0.35; fl.add(staff); // the pennant, a red one, streaming with the wind
    const g = new THREE.BufferGeometry(), N = 10, pos = new Float32Array((N + 1) * 2 * 3), I = []; for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(I);
    const flag = new THREE.Mesh(g, env(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.75, 0.06, 0.05), roughness: 0.8, side: THREE.DoubleSide }))); flag.position.y = 0.52; flag.frustumCulled = false; fl.add(flag); B.flag = { fl, flag, pos, N }; }
  { const ob = new THREE.Group(); ob.position.set(bx(0) - 0.12, 0, 0); B.add(ob); B.motor = ob; // the outboard: cowling, its leg into the water, a propeller
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.22), dark); bracket.position.set(0.06, 0.72, 0); ob.add(bracket);
    const cowl = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.42, 0.38, 3, 0.09), white); cowl.position.set(-0.12, 1.0, 0); ob.add(cowl); const band = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.1, 0.4, 2, 0.04), dark); band.position.set(-0.12, 0.82, 0); ob.add(band);
    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.17), dark); mid.position.set(-0.06, 0.62, 0); ob.add(mid); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.95, 0.07), white); leg.position.set(-0.04, 0.0, 0); ob.add(leg);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.2), white); plate.position.set(-0.06, -0.3, 0); ob.add(plate); const gear = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.24, 4, 10), white); gear.rotation.z = PI / 2; gear.position.set(-0.04, -0.45, 0); ob.add(gear);
    const prop = new THREE.Group(); prop.position.set(-0.22, -0.45, 0); ob.add(prop); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.07), chrome); b.position.y = 0.08; const h = new THREE.Group(); h.rotation.x = i * 2 * PI / 3; b.rotation.y = 0.5; h.add(b); prop.add(h); } B.prop = prop; }
  const fenders = new THREE.Group(); for (const x of [-1.2, 0.6]) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.32, 4, 12), white); f.position.set(x, 0.42, -bhb(x / BL + 0.5) - 0.1); fenders.add(f); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 4), white); l.position.set(x, 0.72, -bhb(x / BL + 0.5) - 0.06); fenders.add(l); } B.add(fenders); B.fenders = fenders;
  void r; return B; }
// ---- the pier, the island's jetty: a deck (its own photographed planks), what holds it up, rails; one instanced mesh of boxes, one of pilings, for everything
function deckSurface(d, mat) { const P = [], UV = [], I = [], ss = d.ramp > 0 ? [0, d.ramp, d.len] : [0, d.len];
  for (const s of ss) for (const w of [-d.hw, d.hw]) { P.push(s, d.floorS(s), w); UV.push(s / 1.4, w / 1.4); } for (let i = 0; i < ss.length - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } // (facing up)
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return new THREE.Mesh(g, mat); }
export function makeExtras(root, X) { // X: what beach.js lends (U, hz, sandH, waterH, plantPalm, boulders, fbm2, cliffOut, time)
  const { hz, sandH, waterH, boulders } = X, R = 0.26, decks = [], boxes = [], piles = [], lamps = [], seats = [], solids = []; // (solids: circles [x, z, r] on decks and the like, for walking)
  const wood = (k) => [0.36 * k, 0.3 * k, 0.24 * k];
  const loader = new THREE.TextureLoader(), planks = loader.load(PLANKS), planksN = loader.load(PLANKS_N); for (const t of [planks, planksN]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } planks.colorSpace = THREE.SRGBColorSpace;
  const deckM = hz(new THREE.MeshStandardMaterial({ map: planks, normalMap: planksN, normalScale: new THREE.Vector2(0.7, 0.7), color: new THREE.Color(1.75, 1.62, 1.45), roughness: 0.88, envMapIntensity: 0.6 })); // (sun-bleached: the bar's dark planks lifted toward silver)
  function addDeck(d) { // d: start (ax, az), unit way along (ux, uz), len, hw, y0 -> y1 over ramp; low: where its sides start blocking; rails; skip: rail gaps [[s0, s1, side]]
    d.floorS = (s) => (d.ramp > 0 && s < d.ramp ? d.y0 + (d.y1 - d.y0) * clamp(s / d.ramp, 0, 1) : d.y1);
    d.to = (x, z) => [(x - d.ax) * d.ux + (z - d.az) * d.uz, -(x - d.ax) * d.uz + (z - d.az) * d.ux]; decks.push(d);
    const g = new THREE.Group(); g.position.set(d.ax, 0, d.az); g.rotation.y = -Math.atan2(d.uz, d.ux); root.add(g); g.add(deckSurface(d, deckM)); d.group = g;
    const L = (s, y, w) => V3(s, y, w), W = d.hw, r = rng(Math.floor(d.ax * 7 + d.az * 13) >>> 0), toW = (s, w) => [d.ax + d.ux * s - d.uz * w, d.az + d.uz * s + d.ux * w], M = new THREE.Matrix4().makeRotationY(-Math.atan2(d.uz, d.ux)).setPosition(d.ax, 0, d.az);
    const box = (a, b, wd, h, k = 1) => boxes.push([beamM(a, b, wd, h).premultiply(M), wood(k * (0.85 + 0.3 * r()))]);
    const segs = d.ramp > 0 ? [[0, d.ramp], [d.ramp, d.len]] : [[0, d.len]];
    for (const sd of [-1, 1]) for (const [a, b] of segs) box(L(a, d.floorS(a) - 0.1, sd * (W + 0.025)), L(b, d.floorS(b) - 0.1, sd * (W + 0.025)), 0.05, 0.22, 0.8); // fascia boards
    for (const [a, b] of segs) for (const w of [-W + 0.15, 0, W - 0.15]) box(L(a, d.floorS(a) - 0.17, w), L(b, d.floorS(b) - 0.17, w), 0.1, 0.12, 0.7); // stringers
    const s0 = d.firstPile ?? Math.max(d.ramp, 1.2); for (let s = s0; s <= d.len - 0.3 + 1e-6; s += d.bent || 3) { const y = d.floorS(s); box(L(s, y - 0.33, -W - 0.22), L(s, y - 0.33, W + 0.22), 0.16, 0.2, 0.75); // a bent: a cap, two pilings, an X of braces
      for (const sd of [-1, 1]) { const [x, z] = toW(s, sd * (W - 0.05)), gy = Math.max(sandH(x, z), -16); piles.push([x, gy - 1.5, z, y - 0.2]); }
      const [mx, mz] = toW(s, 0), gy = sandH(mx, mz); if (y - gy > 1.6) { const lo = Math.max(gy + 0.4, SEA - 0.6); box(L(s + 0.12, y - 0.45, -W + 0.05), L(s + 0.12, lo, W - 0.05), 0.06, 0.14, 0.6); box(L(s + 0.12, y - 0.45, W - 0.05), L(s + 0.12, lo, -W + 0.05), 0.06, 0.14, 0.6); } }
    if (d.rails) { const H = 1.0, gaps = d.skip || [], open = (s, sd) => gaps.some(([a, b, q]) => (q === sd || q === 0) && s > a - 0.01 && s < b + 0.01);
      for (const sd of d.rails) { const posts = []; for (let s = d.railFrom ?? 0.15; s <= (d.railTo ?? d.len - 0.15) + 1e-6; s += 2.5) posts.push(s); const last = d.railTo ?? d.len - 0.15; if (posts[posts.length - 1] < last - 0.3) posts.push(last);
        for (const s of posts) if (!open(s, sd)) box(L(s, d.floorS(s) - 0.05, sd * (W - 0.05)), L(s, d.floorS(s) + H, sd * (W - 0.05)), 0.11, 0.11, 0.9);
        for (let i = 0; i < posts.length - 1; i++) { const a = posts[i], b = posts[i + 1]; if (open(a, sd) || open(b, sd)) continue; for (const h of [H - 0.04, 0.5]) box(L(a, d.floorS(a) + h, sd * (W - 0.05)), L(b, d.floorS(b) + h, sd * (W - 0.05)), h > 0.9 ? 0.14 : 0.06, h > 0.9 ? 0.06 : 0.1, h > 0.9 ? 1.05 : 0.85); } } }
    return d; }
  // the pier: a long run from the sand (a ramp up) to a T-shaped head
  addDeck({ ax: PIER.x, az: PIER.z0, ux: 0, uz: 1, len: PIER.z2 - PIER.z0, hw: PIER.hw, y0: sandH(PIER.x, PIER.z0) + 0.06, y1: PIER.y, ramp: PIER.ramp, low: 3.5, rails: [-1, 1], railFrom: 2.5, railTo: PIER.head.z0 - PIER.z0 - 0.1 });
  const H = PIER.head; addDeck({ ax: H.x0, az: (H.z0 + H.z1) / 2, ux: 1, uz: 0, len: H.x1 - H.x0, hw: (H.z1 - H.z0) / 2, y0: PIER.y, y1: PIER.y, ramp: 0, low: -1, rails: [1, -1], railFrom: 0.15, firstPile: 0.4, bent: 2.6, skip: [[2.6, 5.8, -1], [3.2, 5.6, 1], [-0.2, 0.2, 0], [8.2, 8.6, 0]] }); // (gaps: the run coming in (landward), the ladder down to the boat (seaward))
  for (const x of [H.x0 + 0.12, H.x1 - 0.12]) { const a = V3(x, PIER.y - 0.05, H.z0 + 0.2), b = V3(x, PIER.y + 1.0, H.z0 + 0.2), c = V3(x, PIER.y - 0.05, H.z1 - 0.2), d2 = V3(x, PIER.y + 1, H.z1 - 0.2); boxes.push([beamM(a, b, 0.11, 0.11), wood(0.9)], [beamM(c, d2, 0.11, 0.11), wood(0.9)], [beamM(V3(x, PIER.y + 0.96, H.z0 + 0.2), V3(x, PIER.y + 0.96, H.z1 - 0.2), 0.14, 0.06), wood(1.05)], [beamM(V3(x, PIER.y + 0.5, H.z0 + 0.2), V3(x, PIER.y + 0.5, H.z1 - 0.2), 0.06, 0.1), wood(0.85)]); } // (the head's ends)
  { const lx = 31.3; for (let i = 0; i < 7; i++) { const y = PIER.y - 0.3 - i * 0.3; boxes.push([beamM(V3(lx - 0.22, y, H.z1 + 0.08), V3(lx + 0.22, y, H.z1 + 0.08), 0.04, 0.04), [0.6, 0.6, 0.62]]); } for (const s of [-1, 1]) boxes.push([beamM(V3(lx + s * 0.24, PIER.y + 0.9, H.z1 + 0.1), V3(lx + s * 0.24, SEA - 0.8, H.z1 + 0.1), 0.05, 0.05), [0.62, 0.62, 0.64]]); } // the ladder (galvanized)
  // lamps along the pier: a post, a lantern, its warm glow; the two at the head light the boat (real lights)
  const lampSpots = [[PIER.x - PIER.hw + 0.05, 24, -1], [PIER.x + PIER.hw - 0.05, 46, 1], [PIER.x - PIER.hw + 0.05, 68, -1], [PIER.x + PIER.hw - 0.05, 90, 1], [H.x0 + 0.15, H.z1 - 0.2, -1], [H.x1 - 0.15, H.z1 - 0.2, 1]];
  const lanternM = hz(new THREE.MeshStandardMaterial({ color: 0x23252a, roughness: 0.5, metalness: 0.6 })), bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.7), toneMapped: false }), bulbOn = bulbM.color.clone(), bulbOff = new THREE.Color(0.35, 0.32, 0.27), lampL = []; // (on from dusk to dawn: beach.js day.lamps)
  const lampAt = lampSpots.map(([x, z, sd]) => new THREE.Vector3(x + sd * 0.42, PIER.y + 2.32, z)); // (where the bulbs are: the sea and the sand reflect them, beach.js uLamps)
  lampSpots.forEach(([x, z, sd], i) => { const y = PIER.y; boxes.push([beamM(V3(x, y - 0.05, z), V3(x, y + 2.6, z), 0.12, 0.12), wood(0.8)]); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.05), lanternM); arm.position.set(x + sd * 0.2, y + 2.55, z); root.add(arm);
    const lan = new THREE.Group(); lan.position.set(x + sd * 0.42, y + 2.32, z); root.add(lan); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 6), lanternM); cap.position.y = 0.17; lan.add(cap); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 6, 1, true), hz(new THREE.MeshStandardMaterial({ color: 0xffe2b0, roughness: 0.2, transparent: true, opacity: 0.35, side: THREE.DoubleSide }))); lan.add(body);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), bulbM); lan.add(bulb); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 })); gl.scale.setScalar(1.3); lan.add(gl); lamps.push(gl);
    if (i >= 4) { const L = new THREE.PointLight(new THREE.Color(1, 0.62, 0.3), 2.2, 9, 1.6); L.position.set(x + sd * 0.42, y + 2.2, z); root.add(L); lampL.push(L); } solids.push([x, z, 0.2]); });
  // on the head: a bench facing the sunset, a life ring on its rail, cleats, a coil of rope
  { const bz = H.z0 + 0.55, bx0 = 26.0, iron = hz(new THREE.MeshStandardMaterial({ color: 0x1e1f22, roughness: 0.6, metalness: 0.5 })); for (let i = 0; i < 4; i++) boxes.push([beamM(V3(bx0 - 0.85, PIER.y + 0.45, bz - 0.2 + i * 0.13), V3(bx0 + 0.85, PIER.y + 0.45, bz - 0.2 + i * 0.13), 0.1, 0.035), wood(1.15)]);
    for (let i = 0; i < 3; i++) { const z = bz - 0.3 - 0.01 * i, y = PIER.y + 0.6 + i * 0.13; boxes.push([beamM(V3(bx0 - 0.85, y, z - i * 0.04), V3(bx0 + 0.85, y, z - i * 0.04), 0.035, 0.1), wood(1.15)]); }
    for (const s of [-0.75, 0.75]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.5), iron); e.position.set(bx0 + s, PIER.y + 0.22, bz); root.add(e); const bk = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), iron); bk.position.set(bx0 + s, PIER.y + 0.65, bz - 0.36); bk.rotation.x = -0.12; root.add(bk); }
    solids.push(["box", bx0 - 0.95, bz - 0.45, bx0 + 0.95, bz + 0.3]); seats.push([bx0 - 0.4, bz + 0.05, PI / 2, PIER.y + 1.15, -0.02]); seats.push([bx0 + 0.4, bz + 0.05, PI / 2, PIER.y + 1.15, -0.02]);
    const ring = new THREE.TorusGeometry(0.3, 0.075, 10, 32), col = [], a = ring.attributes.position; for (let i = 0; i < a.count; i++) { const ang = Math.atan2(a.getY(i), a.getX(i)), band = Math.floor(((ang + PI) / (2 * PI)) * 8) % 2; col.push(...(band ? [0.95, 0.93, 0.9] : [0.95, 0.3, 0.06])); } ring.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const lr = new THREE.Mesh(ring, hz(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }))); lr.position.set(H.x0 + 1.6, PIER.y + 0.7, H.z1 - 0.02); root.add(lr);
    for (const x of [27.4, 32.0]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.08), iron); c.position.set(x, PIER.y + 0.04, H.z1 - 0.12); root.add(c); }
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 24), hz(new THREE.MeshStandardMaterial({ color: 0xc9b48a, roughness: 0.9 }))); coil.rotation.x = PI / 2; coil.position.set(24.8, PIER.y + 0.05, H.z1 - 0.6); root.add(coil); solids.push([24.8, H.z1 - 0.6, 0.25]); }
  // ---- the island: its ground (a polar grid), palms in a ring, rocks, bushes, a jetty facing the beach
  const islandM = hz(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 1.3 })) /* (the side away from the low sun was black) */, inoise = (x, z) => 2.2 * X.fbm2(x * 0.02, z * 0.02, 3);
  { const NA = 200, NR = 90, P = [], C = [], I = [], r = rng(77);
    for (let j = 0; j <= NR; j++) { const u = 1.6 * (j / NR) ** 1.15; for (let i = 0; i < NA; i++) { const a = i / NA * 2 * PI, rr = isleRR(a), x = ISLE.x + Math.cos(a) * rr * u, z = ISLE.z + Math.sin(a) * rr * u, h = isleH(x, z, inoise); P.push(x, h, z);
        const v = 0.85 + 0.3 * X.fbm2(x * 0.15, z * 0.15, 2) + 0.06 * (r() - 0.5), grass = sm(0.88, 0.8, u), wet = sm(SEA + 0.5, SEA - 0.1, h), sub = sm(SEA - 0.1, SEA - 2.5, h);
        const sand = [0.8 * v, 0.64 * v, 0.47 * v].map((c, k) => c * (1 - 0.45 * wet) * (1 - 0.35 * sub) + [0, 0.03, 0.04][k] * sub), gr = [0.1 * v, 0.27 * v, 0.05 * v + 0.02 * X.fbm2(x * 0.05, z * 0.05, 2)];
        const [la, lb] = siteL(x, z), yard = sm(2.5, -0.5, Math.max(Math.abs(la) - SITE.W, Math.abs(lb) - SITE.D)) * (0.9 + 0.1 * X.fbm2(x * 0.3, z * 0.3, 2)), dirt = MUSEUM_BUILT ? [0.13 * v, 0.31 * v, 0.07 * v] : [0.4 * v, 0.31 * v, 0.22 * v]; // (the building site's trodden dirt; round the finished museum a mown lawn)
        C.push(...sand.map((c, k) => { const g = c + (gr[k] - c) * grass; return g + (dirt[k] - g) * yard; })); } }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA, c = a + NA, d = b + NA; I.push(a, b, c, b, d, c); } // (facing up)
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); root.add(new THREE.Mesh(g, islandM)); }
  const jet = (() => { const dx = 0 - ISLE.x, dz = 0 - ISLE.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; let s = 40; while (isleH(ISLE.x + ux * s, ISLE.z + uz * s) > SEA + 0.95 && s < 200) s += 0.25; // (from where the sand is about the deck's height, out over the water)
    return addDeck({ ax: ISLE.x + ux * s, az: ISLE.z + uz * s, ux, uz, len: 20, hw: 0.95, y0: SEA + 1.15, y1: SEA + 1.15, ramp: 0, low: 1.5, bent: 2.5, firstPile: 1.5 }); })();
  { const r = rng(4242); let n = 0; for (let c = 0; c < 1500 && n < 45; c++) { const a = r() * 2 * PI, u = 0.55 + r() * 0.32, rr = isleRR(a), x = ISLE.x + Math.cos(a) * rr * u, z = ISLE.z + Math.sin(a) * rr * u; // palms: round the hill's foot, leaning out to sea
      if (isleH(x, z, inoise) < SEA + 0.6 || boulders.some(([p, q]) => Math.hypot(x - p, z - q) < 3) || Math.hypot(x - jet.ax, z - jet.az) < 6) continue; X.plantPalm(x, z, Math.cos(a), Math.sin(a), r); n++;
      if (r() < 0.5) { const x2 = x + (r() - 0.5) * 4, z2 = z + (r() - 0.5) * 4; if (isleH(x2, z2) > SEA + 0.6 && !boulders.some(([p, q]) => Math.hypot(x2 - p, z2 - q) < 2.2)) { X.plantPalm(x2, z2, Math.cos(a), Math.sin(a), r); n++; } } }
    const rockM = X.rockM, geo = new THREE.IcosahedronGeometry(1, 1); for (let i = 0; i < 18; i++) { const a = r() * 2 * PI, u = 0.9 + r() * 0.14, rr = isleRR(a), x = ISLE.x + Math.cos(a) * rr * u, z = ISLE.z + Math.sin(a) * rr * u, s = 0.6 + r() * r() * 2.6;
      if (Math.hypot(x - jet.ax, z - jet.az) < 7 + s) continue; const g = geo.clone(), p = g.attributes.position, col = []; for (let j = 0; j < p.count; j++) { const f = 1 + 0.3 * X.N2(p.getX(j) * 1.7 + i * 3, p.getY(j) * 1.7 + p.getZ(j)); p.setXYZ(j, p.getX(j) * f, p.getY(j) * f * 0.7, p.getZ(j) * f); const v = 0.8 + 0.3 * r(); col.push(0.42 * v, 0.27 * v, 0.17 * v); }
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, rockM); m.scale.set(s * (0.8 + r() * 0.5), s, s * (0.8 + r() * 0.5)); m.rotation.y = r() * 2 * PI; m.position.set(x, isleH(x, z, inoise) + s * 0.15, z); root.add(m); boulders.push([x, z, s * 1.1]); }
    { const P = [], C = [], tr = rng(31); for (let k = 0; k < 26; k++) { const a = tr() * 2 * PI, d = tr() * 0.25, h = 0.45 + tr() * 0.55, lean = 0.25 + tr() * 0.5, w = 0.025 + tr() * 0.02, bx = Math.cos(a) * d, bz = Math.sin(a) * d, tx = bx + Math.cos(a) * lean * h, tz = bz + Math.sin(a) * lean * h, px = -Math.sin(a) * w, pz = Math.cos(a) * w; // grass: one tuft of blades, instanced over the hill
        P.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx, h, tz); const g0 = [0.09, 0.2, 0.05], g1 = [0.32 + 0.1 * tr(), 0.42, 0.14]; C.push(...g0, ...g0, ...g1); }
      const tuft = new THREE.BufferGeometry(); tuft.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); tuft.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); tuft.computeVertexNormals(); { const n = tuft.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 1, n.getZ(i) * 0.3); n.needsUpdate = true; } // (normals mostly up: blades lit like the ground they stand on)
      const tl = []; for (let i = 0; i < 1400; i++) { const a = r() * 2 * PI, u = Math.sqrt(r()) * 0.86, rr = isleRR(a), x = ISLE.x + Math.cos(a) * rr * u, z = ISLE.z + Math.sin(a) * rr * u; if (Math.hypot(x - jet.ax, z - jet.az) < 3) continue; { const [la, lb] = siteL(x, z); if (Math.abs(la) < SITE.W + 1.5 && Math.abs(lb) < SITE.D + 1.5) continue; if (MUSEUM_BUILT && ((Math.abs(la) < 19.5 && lb > -28 && lb < 26) || (Math.abs(la) < 2.4 && lb > 0))) continue; /* (the finished museum: none on its plaza or the path down to the jetty) */ } const sc = 0.7 + r() * 0.9, k = 0.75 + r() * 0.45;
        tl.push([new THREE.Matrix4().compose(V3(x, isleH(x, z, inoise) - 0.05, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.3, 0)), V3(sc, sc * (u > 0.8 ? 0.6 : 1), sc)), [k, k, k]]); }
      root.add(instanced(tuft, hz(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 1.3 })), tl)); } }
  root.add(instanced(new THREE.BoxGeometry(1, 1, 1), hz(new THREE.MeshStandardMaterial({ roughness: 0.85, envMapIntensity: 0.5 })), boxes));
  { const cyl = new THREE.CylinderGeometry(0.16, 0.18, 1, 10), list = piles.map(([x, y0, z, y1]) => [new THREE.Matrix4().compose(V3(x, (y0 + y1) / 2, z), new THREE.Quaternion(), V3(1, y1 - y0, 1)), [0.24, 0.19, 0.15]]); // (dark, wet-looking pilings; a pale tide line baked into their colour would need a per-vertex height: not worth it)
    root.add(instanced(cyl, hz(new THREE.MeshStandardMaterial({ roughness: 0.9 })), list)); }
  // ---- the boat
  const mesh = makeBoatMesh(hz); root.add(mesh); const boat = { x: HOME.x, z: HOME.z, yaw: HOME.yaw, v: 0, w: 0, th: 0, y: SEA, pitch: 0, roll: 0, rpm: 0, steer: 0, bump: 0, moved: false, on: false, tips: 0, ph: 0, dir: 1, ev: [] };
  const ropes = new THREE.Group(); root.add(ropes); { const rm = hz(new THREE.MeshStandardMaterial({ color: 0xcdb98e, roughness: 0.9 })); for (const [bxl, px] of [[2.0, 32.0], [-2.4, 27.4]]) { const a = V3(HOME.x + bxl, SEA + 0.9, HOME.z), b = V3(px, PIER.y + 0.08, H.z1 - 0.12), m = a.clone().lerp(b, 0.5); m.y = Math.min(a.y, b.y) - 0.25; ropes.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 16, 0.018, 5), rm)); } }
  const chop = (x, z, t) => { const w = (dx, dz, L, A, sp) => { const k = 2 * PI / L; return A * Math.sin((dx * x + dz * z) * k + t * sp * k); }; return w(0.1, -0.995, 26, 0.06, 2.9) + w(0.507, -0.862, 7.3, 0.045, 1.5) + w(-0.6, -0.8, 4.1, 0.03, 1.1); };
  const surface = (x, z, t) => waterH(x, z, t) + chop(x, z, t);
  const deckRect = (d, x, z, m) => { const [s, w] = d.to(x, z), ds = Math.max(0, -s, s - d.len), dw = Math.max(0, Math.abs(w) - d.hw); return Math.hypot(ds, dw) < m; };
  function hitN(x, z, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw); let n = 0; for (const o of [-2.1, 0, 2.1]) { const px = x + c * o, pz = z + s * o; let h = SEA - sandH(px, pz) < 0.45 || X.cliffOut(px, pz) < 4.5 || px < -360 || px > 900 || pz > 1500;
      if (!h) for (const d of decks) if (deckRect(d, px, pz, 0.8)) { h = true; break; } if (!h) for (const [bx2, bz2, br] of boulders) if ((px - bx2) ** 2 + (pz - bz2) ** 2 < (br + 0.9) ** 2) { h = true; break; } n += h; } return n; }
  let stuckAt = 0; const hits = (x, z, yaw) => hitN(x, z, yaw) > stuckAt; // (already touching, anything no worse goes: the way out; it pinned at the pier's end before)
  const eye = V3(0, 0, 0), EYE = V3(-0.34, 1.42, 0.42), STERN = V3(-2.9, 0, 0); let T = 0, driven = false, eyeY = 0;
  // rowed, not motored (the owner, 2026-12-10: the outboard "sounds like a malfunctioning weedwhacker"; slower, peaceful rowing): W / S row in strokes, a pull (the first 40% of
  // the stroke) then a glide while the oars swing back; ~2.3 m/s at a steady stroke, ~2.8 with Shift (a quicker stroke); backing water is gentler; it turns slowly even stopped
  function update(dt, k) { const t = T, go = k ? k.go || 0 : 0, fast = k && k.fast ? 1.27 : 1; boat.th += (go - boat.th) * Math.min(1, dt * 2);
    let a = 0; if (go !== 0 || boat.ph > 0) { if (boat.ph === 0) { boat.dir = go >= 0 ? 1 : -1; boat.ev.push(["catch", fast]); } const was = boat.ph; boat.ph += dt / 2.0 * fast; /* (2.8 s strokes and ~2.3 m/s were "too slow": the owner) */
      if (was < 0.4 && boat.ph >= 0.4) boat.ev.push(["release", fast]); if (boat.ph < 0.4) a = boat.dir * (boat.dir > 0 ? 4.5 : 2.6) * fast * Math.sin(PI * boat.ph / 0.4); if (boat.ph >= 1) boat.ph = go !== 0 ? boat.ph - 1 : 0; if (boat.ph > 0 && boat.ph < was) { boat.dir = go >= 0 ? 1 : -1; boat.ev.push(["catch", fast]); } }
    a -= 0.12 * boat.v + 0.03 * boat.v * Math.abs(boat.v); boat.v += a * dt; if (!k && Math.abs(boat.v) < 0.02) boat.v = 0;
    const grip = clamp(Math.abs(boat.v) / 4, 0, 1), wT = (k ? k.side || 0 : 0) * (0.16 + 0.22 * grip) * (boat.v >= -0.05 ? 1 : -1); boat.w += (wT - boat.w) * Math.min(1, dt * 2.5); boat.steer += ((k ? k.side || 0 : 0) - boat.steer) * Math.min(1, dt * 4);
    stuckAt = hitN(boat.x, boat.z, boat.yaw); const ny = boat.yaw + boat.w * dt, nx = boat.x + Math.cos(ny) * boat.v * dt, nz = boat.z + Math.sin(ny) * boat.v * dt;
    // blocked: try it without the turn; then slide along what it's against, the way it was going, turning as asked; then the turn alone; then a bounce
    // (at the berth any bow toward the pier was refused, and turning on the spot won every time, so it never slid off: the owner, "as if it was stuck")
    if (!hits(nx, nz, ny)) { boat.x = nx; boat.z = nz; boat.yaw = ny; }
    else { const sx = boat.x + Math.cos(boat.yaw) * boat.v * dt, sz = boat.z + Math.sin(boat.yaw) * boat.v * dt; let done = false; if (!hits(sx, sz, boat.yaw)) { boat.x = sx; boat.z = sz; boat.w *= 0.5; done = true; }
      if (!done && Math.abs(boat.v) > 0.05) { const st = Math.abs(boat.v) * dt, sg = Math.sign(boat.v), fx = Math.cos(boat.yaw) * sg, fz = Math.sin(boat.yaw) * sg; let best = null, bd = -1;
        for (let i = 0; i < 16; i++) { const an = i / 16 * 2 * PI, dx = Math.cos(an), dz = Math.sin(an), q = dx * fx + dz * fz; if (q > bd && q > 0.05 && !hits(boat.x + dx * st, boat.z + dz * st, ny)) { bd = q; best = [dx, dz]; } }
        if (best) { boat.x += best[0] * st; boat.z += best[1] * st; boat.yaw = ny; boat.v *= 1 - (1 - bd) * 0.5 * Math.min(1, dt * 10); done = true; } }
      if (!done && !hits(boat.x, boat.z, ny)) { boat.yaw = ny; boat.v *= 0.9; done = true; }
      if (!done) { if (Math.abs(boat.v) > 0.6) boat.bump = Math.min(1, Math.abs(boat.v) / 5); boat.v *= -0.25; boat.w *= 0.3; } }
    if (!boat.moved && Math.hypot(boat.x - HOME.x, boat.z - HOME.z) > 0.6) { boat.moved = true; ropes.visible = false; mesh.fenders.visible = false; }
    // riding the water: its height under the bow, stern and sides; bow up with speed, a heel into the turns
    const c = Math.cos(boat.yaw), s = Math.sin(boat.yaw), at = (ox, oz) => surface(boat.x + c * ox - s * oz, boat.z + s * ox + c * oz, t), hb = at(2, 0), hs = at(-2, 0), hp = at(0, -0.9), hsb = at(0, 0.9), sp = Math.abs(boat.v);
    const yT = (hb + hs + hp + hsb) / 4 + 0.08 * sm(4, 10, sp), pT = Math.atan2(hb - hs, 4) * 0.8 + 0.085 * sm(1.5, 5, sp) * (1 - 0.45 * sm(6, 11, sp)), rT = -Math.atan2(hsb - hp, 1.8) * 0.8 + clamp(boat.w * sp * 0.035, -0.2, 0.2);
    const e = Math.min(1, dt * 4); boat.y += (yT - boat.y) * e; boat.pitch += (pT - boat.pitch) * e; boat.roll += (rT - boat.roll) * e;
    mesh.position.set(boat.x, boat.y, boat.z); mesh.rotation.set(boat.roll, -boat.yaw, boat.pitch, "YXZ"); mesh.updateMatrixWorld(true);
    mesh.motor.rotation.y = boat.steer * 0.45; if (mesh.wheel) mesh.wheel.rotation.z = -boat.steer * 1.2;
    { const F = mesh.flag, wx = -(boat.v * c), wz = -3 - boat.v * s, la = Math.atan2(wz, wx), loc = la + boat.yaw; F.fl.rotation.y = -loc; const P = F.pos; for (let i = 0; i <= F.N; i++) { const f = i / F.N, x = f * 0.42, y = (1 - f) * 0.09, fl = Math.sin(t * 9 - f * 6) * 0.04 * f; P.set([x, y + 0.0, fl, x, -y, fl], i * 6); } F.flag.geometry.attributes.position.needsUpdate = true; F.flag.geometry.computeVertexNormals(); } }
  // the wake: a trail of points behind the stern, widening and fading, drawn as one strip of foam
  const WN = 120, wk = [], wpos = new Float32Array(WN * 2 * 3), wa = new Float32Array(WN * 2), ws = new Float32Array(WN * 2); let wkT = 0;
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.BufferAttribute(wpos, 3)); wg.setAttribute("aA", new THREE.BufferAttribute(wa, 1)); wg.setAttribute("aS", new THREE.BufferAttribute(ws, 1)); { const I = []; for (let i = 0; i < WN - 1; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } wg.setIndex(I); }
  const wakeM = new THREE.ShaderMaterial({ uniforms: X.U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: "attribute float aA, aS; varying float vA, vS; varying vec3 vW; void main() { vA = aA; vS = aS; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: X.COMMON + "uniform vec3 uFoam; varying float vA, vS; varying vec3 vW; void main() { float n = vn(vW.xz * 1.7 + uT * .2) * .6 + vn(vW.xz * 5.3 - uT * .1) * .4, s = abs(vS), f = max(smoothstep(.45, .95, s) * (1. - smoothstep(.95, 1., s)), (1. - smoothstep(0., .3, s)) * .75); float a = vA * smoothstep(.3, .75, n * .75 + f * .55) * (1. - smoothstep(.85, 1., s)); gl_FragColor = vec4(haze(uFoam * .73, vW, cameraPosition), clamp(a * .7, 0., .7)); }" });
  const wake = new THREE.Mesh(wg, wakeM); wake.frustumCulled = false; wake.renderOrder = 3; root.add(wake);
  function wakeFrame(dt) { const sp = Math.abs(boat.v); wkT += dt; for (const p of wk) p.age += dt; while (wk.length && wk[wk.length - 1].age > 6) wk.pop();
    if (sp > 0.8 && wkT > 0.07) { wkT = 0; const st = STERN.clone().applyMatrix4(mesh.matrixWorld); wk.unshift({ x: st.x - root.position.x, z: st.z - root.position.z, px: -Math.sin(boat.yaw), pz: Math.cos(boat.yaw), age: 0, sp }); if (wk.length > WN) wk.pop(); }
    const n = wk.length; for (let i = 0; i < n; i++) { const p = wk[i], wd = 0.6 + p.age * (0.5 + 0.13 * p.sp), y = surface(p.x, p.z, T) + 0.05, al = (1 - p.age / 6) ** 1.5 * Math.min(1, p.sp / 5);
      wpos.set([p.x + p.px * wd, y, p.z + p.pz * wd, p.x - p.px * wd, y, p.z - p.pz * wd], i * 6); wa[i * 2] = wa[i * 2 + 1] = al * (i === 0 ? 0 : 1); ws[i * 2] = 1; ws[i * 2 + 1] = -1; }
    wg.attributes.position.needsUpdate = wg.attributes.aA.needsUpdate = wg.attributes.aS.needsUpdate = true; wg.setDrawRange(0, Math.max(0, n - 1) * 6); }
  // ---- walking: the decks (their planks; the sides blocked where they're up off the sand), what stands on them
  function walk(x, z) { let on = null; for (const d of decks) { const [s, w] = d.to(x, z); if (s >= 0 && s <= d.len && Math.abs(w) <= d.hw - R) { on = d; break; } }
    if (on) { for (const q of solids) { if (q[0] === "box") { if (x > q[1] - R && x < q[3] + R && z > q[2] - R && z < q[4] + R) return false; } else if (Math.hypot(x - q[0], z - q[1]) < q[2] + R) return false; } return true; }
    for (const d of decks) { const [s, w] = d.to(x, z); if (s > d.low && s < d.len + R && Math.abs(w) < d.hw + R) return false; } return null; }
  function floor(x, z) { for (const d of decks) { const [s, w] = d.to(x, z); if (s >= -0.05 && s <= d.len + 0.05 && Math.abs(w) <= d.hw + 0.05) return d.floorS(clamp(s, 0, d.len)); } return null; }
  const api = { decks, seats, walk, floor, boat, mesh, lampAt,
    get boating() { return boat.on; }, get eyeY() { return eyeY; },
    near(x, z, yaw) { if (boat.on || Math.abs(boat.v) > 1.5) return false; const d = Math.hypot(boat.x - x, boat.z - z); return d < 3.4 && Math.cos(Math.atan2(boat.z - z, boat.x - x) - yaw) > 0.2; },
    board(me, off) { boat.on = true; boat.tips = 12; me.vx = me.vz = 0; me.pitch = 0; const fy = boat.yaw; me.yaw = fy; api.ride(me, off); },
    spotOut(off) { let best = null, bd = 1e9; for (const r of [1.7, 2.2, 2.8, 3.4]) for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, x = boat.x + Math.cos(a) * r, z = boat.z + Math.sin(a) * r; if (!X.free(x, z)) continue; const d = Math.hypot(x - boat.x, z - boat.z) - (floor(x, z) !== null ? 0.8 : 0); if (d < bd) { bd = d; best = [x, z]; } } return best && [best[0] + off.x, best[1] + off.z]; },
    getOut(me, off) { const p = api.spotOut(off); if (!p) return false; boat.on = false; Object.assign(me, { x: p[0], z: p[1], vx: 0, vz: 0 }); me.y = X.floorAt(p[0] - off.x, p[1] - off.z); return true; },
    steer(dt, k, me, off) { driven = true; const y0 = boat.yaw; update(dt, k); me.yaw += boat.yaw - y0; boat.tips -= dt; api.ride(me, off); wakeFrame(dt); },
    ride(me, off) { eye.copy(EYE).applyMatrix4(mesh.matrixWorld); me.x = eye.x; me.z = eye.z; eyeY = eye.y; void off; },
    toIsland(me, off) { // (?island, the owner, 2026-12-10: you start at the island's jetty, the boat tied up alongside its end so you can row back)
      const e = { x: jet.ax + jet.ux * jet.len, z: jet.az + jet.uz * jet.len }, sx = -jet.uz, sz = jet.ux; boat.x = e.x - jet.ux * 2.6 + sx * (jet.hw + 1.05); boat.z = e.z - jet.uz * 2.6 + sz * (jet.hw + 1.05); boat.yaw = Math.atan2(jet.uz, jet.ux); boat.v = 0; boat.w = 0;
      boat.moved = true; ropes.visible = false; mesh.fenders.visible = false; const s = 1.2; Object.assign(me, { x: off.x + jet.ax + jet.ux * s, z: off.z + jet.az + jet.uz * s, yaw: Math.atan2(-jet.uz, -jet.ux), pitch: 0.12, vx: 0, vz: 0 }); },
    sound() { const b = boat.bump, ev = boat.ev; boat.bump = 0; boat.ev = []; return { on: boat.on, speed: Math.abs(boat.v), bump: b, ev }; },
    frame(dt) { T = X.time(); if (!driven) { update(dt, null); wakeFrame(dt); } driven = false; const on = X.day().lamps, nt = X.day().night; for (const l of lamps) { l.material.opacity = on * (0.5 - 0.15 * nt + 0.05 * Math.sin(T * 3.1 + l.id)); l.scale.setScalar(1.3 - 0.4 * nt); /* (a big halo at night was "a little cheesy": the owner; the bulb's own brightness and its reflections carry it) */ l.visible = on > 0.01; } bulbM.color.lerpColors(bulbOff, bulbOn, on).multiplyScalar(1 + 2.2 * nt); for (const L of lampL) { L.intensity = 2.2 * on * (1 + 2.5 * nt); L.distance = 9 + 7 * nt; } /* (at night they really shine: the owner, 2026-12-10, "weak, pale yellow") */ /* (intensity only: hiding a light recompiles every shader) */ } };
  return api;
}
export { beamM, instanced, rng, glowTex };
