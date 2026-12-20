// THE NINTH KEY (the owner, 2026-12-19): live music at a bar on a corner across town, found from a flyer on the bulletin board by Ghost Pen Park's gate.
// Underground, Cheers-style: a railed stairwell down from the sidewalk at KEY AVE & 9TH ST (where Key Ave ends, so its neon sign is straight ahead the
// whole way down the avenue), a door at the bottom, and a low dive bar under the block: brick, a long bar, booths, a BOOZE ELROY machine by the door,
// and on a little stage the band, THE OTHER THREE: the game's other three ghosts, Punky (purple) on tenor sax, Gronky (gray) on upright bass, Gunky (green) on drums.
// No patrons (the owner: "No patrons for now"). Its own lights (the city's shaders ignore them), so it's lit like a room, not like the street.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { machineArt, machineGlass, glassAt } from "./machine.js";
import { cherryFlyer } from "./citytop.js";
const PI = Math.PI;
// where it is: the block's face at z = FZ (the sidewalk north of it, the street beyond); the stairwell in the sidewalk, the room under the block
export const BAR = { FZ: 435, PX0: 384, PX1: 392, PZ0: 433.35, TOP: 391.3, FOOT: 386.1, FLOOR: -3.0, CEIL: -0.5, RX0: 376, RX1: 396, RZ1: 447, DX0: 384.6, DX1: 385.6, SIGN: 388 };
export const BOARD = { x: 214.6, z: 194.35 }; /* (the bulletin board: on the sidewalk by the park's gate, its back to the railings, facing the street) */
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; };
let seed = 7; const r1 = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; /* (all of it the same every visit) */

// ---- the pictures: brick, planks, velvet, the neon
function brick(w = 1024, h = 512, base = [120, 52, 38]) { const [c, x] = canvas(w, h); x.fillStyle = "#2a2520"; x.fillRect(0, 0, w, h); const bw = 64, bh = 22;
  for (let r = 0; r * bh < h; r++) for (let k = -1; k * bw < w; k++) { const o = (r % 2) * bw / 2, v = 0.7 + 0.45 * r1(), d = r1() < 0.08 ? 0.55 : 1; x.fillStyle = `rgb(${base[0] * v * d | 0},${base[1] * v * d | 0},${base[2] * v * d | 0})`; x.fillRect(k * bw + o + 2, r * bh + 2, bw - 4, bh - 4);
    for (let s = 0; s < 6; s++) { x.fillStyle = `rgba(0,0,0,${0.12 * r1()})`; x.fillRect(k * bw + o + 2 + r1() * (bw - 10), r * bh + 2 + r1() * (bh - 8), 3 + r1() * 8, 2 + r1() * 4); } }
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(0,0,0,0.45)"); g.addColorStop(0.35, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.25)"); x.fillStyle = g; x.fillRect(0, 0, w, h); return tex(c, true); }
function planks() { const [c, x] = canvas(512, 1024); for (let i = 0; i < 8; i++) { const v = 0.75 + 0.35 * r1(); x.fillStyle = `rgb(${70 * v | 0},${44 * v | 0},${26 * v | 0})`; x.fillRect(i * 64, 0, 64, 1024); for (let s = 0; s < 40; s++) { x.strokeStyle = `rgba(20,10,5,${0.15 + 0.2 * r1()})`; x.lineWidth = 1 + r1(); const px = i * 64 + 4 + r1() * 56; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + 6 * (r1() - 0.5), 300, px + 6 * (r1() - 0.5), 700, px, 1024); x.stroke(); }
  x.fillStyle = "rgba(10,5,2,0.9)"; x.fillRect(i * 64, 0, 2, 1024); const j = r1() * 1024; x.fillRect(i * 64, j, 64, 2); }
  for (let s = 0; s < 60; s++) { x.fillStyle = `rgba(0,0,0,${0.08 * r1()})`; x.beginPath(); x.arc(r1() * 512, r1() * 1024, 10 + 40 * r1(), 0, 2 * PI); x.fill(); } return tex(c, true); }
function velvet() { const [c, x] = canvas(512, 64); for (let i = 0; i < 512; i++) { const f = 0.5 + 0.5 * Math.sin(i / 512 * PI * 2 * 9 + Math.sin(i / 37) * 0.8); x.fillStyle = `rgb(${40 + 110 * f | 0},${6 + 10 * f | 0},${12 + 14 * f | 0})`; x.fillRect(i, 0, 1, 64); } return tex(c, true); }
// neon: tubes drawn as lines of light with a soft glow round them; the picture is light itself (added on, never lit)
function neon(w, h, draw) { const [c, x] = canvas(w, h); x.lineCap = x.lineJoin = "round"; const pass = (col, lw, blur, a) => { x.save(); x.globalAlpha = a; x.strokeStyle = x.fillStyle = col; x.lineWidth = lw; x.shadowColor = col; x.shadowBlur = blur; draw(x, lw); x.restore(); };
  return { c, x, pass }; }
const glowMat = (t, k = 2.2) => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(k, k, k), toneMapped: false, fog: false });
function neonSign(w, h, layers, k) { const { c, pass } = neon(w, h, (x, lw) => layers.cur(x, lw)); for (const L of layers.list) { layers.cur = L.draw; pass(L.col, L.lw * 3.2, L.lw * 6, 0.35); pass(L.col, L.lw * 1.6, L.lw * 2.5, 0.8); pass(L.core || "#fff6ee", L.lw * 0.55, 0, 0.9); } return glowMat(tex(c), k); }
const textPath = (font, s, cx, cy, sp = 0, maxW = 1e9) => (x) => { x.font = font; x.textAlign = "center"; x.textBaseline = "middle"; { const w = x.measureText(s).width + sp * (s.length - 1); if (w > maxW) { x.save(); x.translate(cx, cy); x.scale(maxW / w, 1); x.translate(-cx, -cy); textPath(font, s, cx, cy, sp)(x); x.restore(); return; } } /* (squeezed to fit where a machine lacks the narrow font) */ if (!sp) { x.strokeText(s, cx, cy); return; } const ws = [...s].map((ch) => x.measureText(ch).width + sp), tot = ws.reduce((a, b) => a + b, 0) - sp; let px = cx - tot / 2; [...s].forEach((ch, i) => { x.strokeText(ch, px + ws[i] / 2 - sp / 2, cy); px += ws[i]; }); };
const keyPath = (cx, cy, s) => (x) => { x.beginPath(); x.arc(cx - 1.1 * s, cy, 0.55 * s, 0, 2 * PI); x.moveTo(cx - 0.55 * s, cy); x.lineTo(cx + 1.6 * s, cy); x.moveTo(cx + 1.0 * s, cy); x.lineTo(cx + 1.0 * s, cy + 0.45 * s); x.moveTo(cx + 1.35 * s, cy); x.lineTo(cx + 1.35 * s, cy + 0.6 * s); x.moveTo(cx + 1.6 * s, cy); x.lineTo(cx + 1.6 * s, cy + 0.4 * s); x.stroke(); x.beginPath(); x.arc(cx - 1.1 * s, cy, 0.22 * s, 0, 2 * PI); x.stroke(); };

// ---- shapes
function taper(curve, n, rf, seg = 14) { const P = [], N = [], I = [], fr = curve.computeFrenetFrames(n, false), v = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const t = i / n, c = curve.getPointAt(t), r = rf(t); for (let j = 0; j <= seg; j++) { const a = j / seg * 2 * PI, nx = fr.normals[i].clone().multiplyScalar(Math.cos(a)).add(fr.binormals[i].clone().multiplyScalar(Math.sin(a))); v.copy(c).addScaledVector(nx, r); P.push(v.x, v.y, v.z); N.push(nx.x, nx.y, nx.z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
export function ghostGeo() { const dome = new THREE.SphereGeometry(0.5, 40, 16, 0, 2 * PI, 0, PI / 2); dome.translate(0, 0.72, 0); const body = new THREE.CylinderGeometry(0.5, 0.5, 0.72, 40, 6, true); body.translate(0, 0.36, 0);
  const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)); if (y < 0.01) p.setY(i, -0.1 + 0.1 * Math.cos(a * 6)); else if (y < 0.13) p.setY(i, y - 0.03 * (1 + Math.cos(a * 6))); } body.computeVertexNormals();
  const flat = (g) => { g = g.toNonIndexed(); g.deleteAttribute("uv"); return g; }; const a = flat(dome), b = flat(body), P = new Float32Array(a.attributes.position.count * 3 + b.attributes.position.count * 3), N = new Float32Array(P.length); P.set(a.attributes.position.array); P.set(b.attributes.position.array, a.attributes.position.array.length); N.set(a.attributes.normal.array); N.set(b.attributes.normal.array, a.attributes.normal.array.length);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); return g; }
export function makeGhost(col, M) { const G = new THREE.Group(), body = new THREE.Mesh(ghostGeo(), new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, emissive: col, emissiveIntensity: 0.06, side: THREE.DoubleSide })); G.add(body);
  const eyes = new THREE.Group(); G.add(eyes); const pupils = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(M.sph, M.eye); e.scale.set(0.13, 0.17, 0.08); e.position.set(s * 0.18, 0.74, 0.43); eyes.add(e); const p = new THREE.Mesh(M.sph, M.pupil); p.scale.set(0.065, 0.075, 0.04); p.position.set(s * 0.18, 0.72, 0.5); eyes.add(p); pupils.push(p); }
  G.userData = { body, pupils }; return G; }

export function makeBar(scene, renderer, SPR, BANNER) {
  const { FZ, PX0, PX1, PZ0, TOP, FOOT, FLOOR, CEIL, RX0, RX1, RZ1, DX0, DX1, SIGN } = BAR, CURB = 0.15, RZ0 = FZ + 0.3, H = CEIL - FLOOR;
  const out = new THREE.Group(), room = new THREE.Group(); scene.add(out, room); /* (the stairwell and the sign: always; the room: only when you're near) */
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, fog: false, ...o });
  const M = { sph: new THREE.SphereGeometry(1, 20, 14), eye: std({ color: 0xdedeff, roughness: 0.4, emissive: 0xdedeff, emissiveIntensity: 0.05 }), pupil: std({ color: 0x2121de, roughness: 0.3 }),
    brick: std({ map: brick(), roughness: 0.92 }), brick2: std({ map: brick(1024, 512, [92, 86, 80]), roughness: 0.95 }), floor: std({ map: planks(), roughness: 0.55, metalness: 0.0 }), ceil: std({ color: 0x0b0b0c, roughness: 0.95 }),
    wood: std({ color: 0x3a1c0e, roughness: 0.4, envMap: env, envMapIntensity: 0.05 }), wood2: std({ color: 0x24120a, roughness: 0.6 }), vinyl: std({ color: 0x7a0f12, roughness: 0.45, envMap: env, envMapIntensity: 0.05 }),
    chrome: std({ color: 0xd8d8dc, metalness: 1, roughness: 0.25, envMap: env, envMapIntensity: 0.09 }), brass: std({ color: 0xd6a54a, metalness: 1, roughness: 0.32, envMap: env, envMapIntensity: 0.14 }), iron: std({ color: 0x111112, metalness: 0.6, roughness: 0.5, envMap: env, envMapIntensity: 0.05 }),
    conc: std({ color: 0x55524e, roughness: 0.95 }), black: std({ color: 0x0a0a0a, roughness: 0.6 }), curtain: std({ map: velvet(), roughness: 0.85 }), stage: std({ color: 0x1a1210, roughness: 0.5 }) };
  M.brick.map.repeat.set(1, 1); const add = (g, m, x, y, z, P = room) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); P.add(o); return o; };
  const boxAt = (x0, y0, z0, x1, y1, z1, m, P = room) => add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, P);
  // a wall: a plane facing (nx, nz), its brick repeated a meter to a meter
  const wall = (x0, z0, x1, z1, y0, y1, m, P = room) => { const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(L, y1 - y0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L / 3.2, u.getY(i) * (y1 - y0) / 1.6); const o = add(g, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, P); o.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); return o; };

  // ---- outside: the stairwell, its rail, the door, the sign
  { const SW = FZ - PZ0, n = 18, run = (TOP - FOOT) / n, rise = (CURB - FLOOR) / n;
    for (let i = 0; i < n; i++) { const x1 = TOP - i * run, y = CURB - (i + 1) * rise; boxAt(x1 - run, y - 0.3, PZ0, x1, y, FZ, M.conc, out); boxAt(x1 - run - 0.01, y - 0.004, PZ0 + 0.02, x1 - run + 0.04, y + 0.002, FZ - 0.02, M.iron, out); } /* (the steps, each a slab with a worn steel nosing) */
    boxAt(PX0, FLOOR - 0.3, PZ0, FOOT, FLOOR, FZ, M.conc, out); boxAt(TOP, CURB - 0.3, PZ0, PX1, CURB, FZ, M.conc, out); boxAt(PX1 - 0.02, FLOOR, PZ0, PX1 + 0.2, CURB, FZ, M.conc, out);
    wall(PX0, PZ0, PX1, PZ0, FLOOR - 0.3, CURB, M.brick2, out); wall(PX0, FZ, PX0, PZ0, FLOOR - 0.3, CURB, M.brick2, out); /* (the pit's north and west walls, facing in) */
    for (const [a, b] of [[PX0, DX0], [DX1, PX1]]) wall(a, FZ, b, FZ, FLOOR - 0.3, 0.02, M.brick, out).rotation.y = PI; wall(DX0, FZ, DX1, FZ, FLOOR + 2.15, 0.02, M.brick, out).rotation.y = PI; /* (the block's face below the street, round the door) */
    boxAt(PX0 - 0.12, -0.02, PZ0 - 0.12, PX1, CURB + 0.02, PZ0, M.conc, out); boxAt(PX0 - 0.12, -0.02, PZ0, PX0, CURB + 0.02, FZ, M.conc, out); /* (the coping round the top) */
    const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), nn = Math.max(2, Math.round(L / 1.1) + 1); for (let i = 0; i < nn; i++) { const t = i / (nn - 1); add(new THREE.CylinderGeometry(0.022, 0.022, 0.98, 8), M.iron, x0 + (x1 - x0) * t, CURB + 0.51, z0 + (z1 - z0) * t, out); }
      for (const y of [0.5, 1.0]) { const o = add(new THREE.CylinderGeometry(y > 0.8 ? 0.028 : 0.016, y > 0.8 ? 0.028 : 0.016, L, 8), M.iron, (x0 + x1) / 2, CURB + y, (z0 + z1) / 2, out); o.rotation.set(0, Math.atan2(-(z1 - z0), x1 - x0), PI / 2); }
      for (let k = 0; k < L / 0.13; k++) { const t = k * 0.13 / L; add(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 5), M.iron, x0 + (x1 - x0) * t, CURB + 0.75, z0 + (z1 - z0) * t, out); } };
    rail(PX0 - 0.06, PZ0 - 0.06, TOP + 0.05, PZ0 - 0.06); rail(PX0 - 0.06, PZ0 - 0.06, PX0 - 0.06, FZ - 0.05);
    // a handrail down the steps, on the wall
    { const c = new THREE.LineCurve3(new THREE.Vector3(TOP + 0.3, CURB + 0.9, FZ - 0.07), new THREE.Vector3(FOOT - 0.2, FLOOR + 0.9, FZ - 0.07)); out.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.022, 8), M.brass)); }
    // the door: a frame, the door itself standing open into the room, a little window in it; a caged bulb over it
    for (const x of [DX0 - 0.06, DX1 + 0.06]) boxAt(x - 0.06, FLOOR, FZ - 0.04, x + 0.06, FLOOR + 2.2, FZ + 0.32, M.wood2, out); boxAt(DX0 - 0.12, FLOOR + 2.15, FZ - 0.04, DX1 + 0.12, FLOOR + 2.27, FZ + 0.32, M.wood2, out);
    { const d = new THREE.Group(); d.position.set(DX0, FLOOR, RZ0); d.rotation.y = -1.75; room.add(d); const L = new THREE.Mesh(new THREE.BoxGeometry(DX1 - DX0, 2.12, 0.05), std({ color: 0x2a140a, roughness: 0.6 })); L.position.set((DX1 - DX0) / 2, 1.06, 0); d.add(L); const k = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), M.brass); k.position.set(DX1 - DX0 - 0.1, 1.0, 0.04); d.add(k);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 0.8, 0.4), toneMapped: false })); w.position.set((DX1 - DX0) / 2, 1.6, -0.03); w.rotation.y = PI; d.add(w); }
    const cage = add(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.2, 1.6), toneMapped: false }), (DX0 + DX1) / 2, FLOOR + 2.45, FZ - 0.14, out); add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), M.iron, cage.position.x, FLOOR + 2.53, FZ - 0.14, out);
    const bulb = new THREE.PointLight(0xffb070, 2.2, 7, 2); bulb.position.set((DX0 + DX1) / 2, FLOOR + 2.3, FZ - 0.4); out.add(bulb); const spill = new THREE.PointLight(0xff9a50, 0.9, 6, 2); spill.position.set((DX0 + DX1) / 2, FLOOR + 1.2, FZ - 0.5); out.add(spill);
    const top = new THREE.PointLight(0xffc090, 1.0, 6, 2); top.position.set(TOP - 0.6, CURB + 1.6, (PZ0 + FZ) / 2); out.add(top); /* (a little light from the street lamp at the top of the steps) */
    // a painted name on the door's lintel
    { const [c, x] = canvas(512, 64); x.fillStyle = "#1a0d06"; x.fillRect(0, 0, 512, 64); x.fillStyle = "#d9b36a"; x.font = "bold 38px Georgia, serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("THE NINTH KEY", 256, 34, 480); const o = add(new THREE.PlaneGeometry(1.5, 0.19), std({ map: tex(c), roughness: 0.5 }), (DX0 + DX1) / 2, FLOOR + 2.62, FZ - 0.015, out); o.rotation.y = PI; }
  }
  // the sign over the stairwell, on the block's face: THE NINTH KEY in warm neon round a cyan key, LIVE JAZZ under it, blinking, with an arrow down the steps
  const blink = [];
  { const W = 6.4, Hs = 2.2, y0 = 2.55, z = FZ - 0.18, zf = z - 0.08; boxAt(SIGN - W / 2 - 0.1, y0 - 0.1, z - 0.05, SIGN + W / 2 + 0.1, y0 + Hs + 0.1, FZ, M.black, out); for (const s of [-1, 1]) boxAt(SIGN + s * 2.6 - 0.03, y0 + Hs + 0.1, z, SIGN + s * 2.6 + 0.03, y0 + Hs + 0.9, FZ, M.iron, out);
    const m1 = neonSign(1280, 440, { list: [{ col: "#ff5a28", lw: 9, draw: textPath("bold 150px 'Arial Narrow', 'Liberation Sans Narrow', Arial, sans-serif", "THE NINTH KEY", 690, 170, 6, 900) }, { col: "#29d8ff", lw: 9, draw: keyPath(110, 170, 52) }] }, 2.4);
    const s1 = add(new THREE.PlaneGeometry(W, W * 440 / 1280), m1, SIGN, y0 + Hs * 0.6, zf, out); s1.rotation.y = PI;
    const m2 = neonSign(1280, 200, { list: [{ col: "#ff3fa8", lw: 7, draw: textPath("bold 110px 'Arial Narrow', Arial, sans-serif", "LIVE  JAZZ", 640, 100, 14, 1200) }] }, 2.2);
    const s2 = add(new THREE.PlaneGeometry(W * 0.62, W * 0.62 * 200 / 1280), m2, SIGN + 0.4, y0 + 0.36, zf, out); s2.rotation.y = PI; blink.push(m2);
    const m3 = neonSign(256, 256, { list: [{ col: "#ff3fa8", lw: 8, draw: (x) => { x.beginPath(); x.moveTo(128, 30); x.lineTo(128, 200); x.moveTo(70, 140); x.lineTo(128, 210); x.lineTo(186, 140); x.stroke(); } }] }, 2.2);
    const s3 = add(new THREE.PlaneGeometry(0.6, 0.6), m3, SIGN - 2.65, y0 + 0.36, zf, out); s3.rotation.y = PI; s3.rotation.z = PI / 2; blink.push(m3); /* (pointing west, down the steps) */
    const glow = new THREE.PointLight(0xff6a3a, 3.5, 9, 2); glow.position.set(SIGN, y0 + 0.4, FZ - 1.4); out.add(glow); }

  // ---- the room
  const RXM = (RX0 + RX1) / 2, RZM = (RZ0 + RZ1) / 2;
  { const g = new THREE.PlaneGeometry(RX1 - RX0, RZ1 - RZ0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (RX1 - RX0) / 2.2, u.getY(i) * (RZ1 - RZ0) / 4.4); const f = add(g, M.floor, RXM, FLOOR + 0.001, RZM); f.rotation.x = -PI / 2;
    const c = add(new THREE.PlaneGeometry(RX1 - RX0, RZ1 - RZ0), M.ceil, RXM, CEIL, RZM); c.rotation.x = PI / 2; }
  wall(RX0, RZ0, DX0, RZ0, FLOOR, CEIL, M.brick); wall(DX1, RZ0, RX1, RZ0, FLOOR, CEIL, M.brick); wall(DX0, RZ0, DX1, RZ0, FLOOR + 2.15, CEIL, M.brick);
  wall(RX0, RZ1, RX1, RZ1, FLOOR, CEIL, M.brick).rotation.y = PI; wall(RX0, RZ1, RX0, RZ0, FLOOR, CEIL, M.brick); wall(RX1, RZ0, RX1, RZ1, FLOOR, CEIL, M.brick);
  for (const s of [RZ0 - 0.02, FZ]) boxAt(DX0, FLOOR, Math.min(s, FZ), DX1, FLOOR + 0.002, Math.max(s, RZ0), M.floor); /* (the doorway's sides are the wooden frame: a brick lining here sat in the same faces and flickered) */
  // under the ceiling: a duct and pipes, dark
  { const d = add(new THREE.BoxGeometry(RX1 - RX0, 0.36, 0.6), M.iron, RXM, CEIL - 0.2, RZ0 + 0.5); d.material = std({ color: 0x2a2a2c, metalness: 0.5, roughness: 0.5, envMap: env, envMapIntensity: 0.15 });
    for (const [z, r] of [[RZ1 - 0.5, 0.05], [RZ1 - 0.7, 0.03], [RZ1 - 1.3, 0.04]]) { const p = add(new THREE.CylinderGeometry(r, r, RX1 - RX0, 10), M.iron, RXM, CEIL - 0.1 - r, z); p.rotation.z = PI / 2; } }
  // the bar, along the west wall: a back bar of shelves and bottles under a mirror, the counter with a brass rail, the stools
  const BX = 379.6, BZ0 = 437.0, BZ1 = 445.6;
  boxAt(BX - 0.35, FLOOR, BZ0, BX + 0.35, FLOOR + 1.02, BZ1, M.wood); boxAt(BX - 0.45, FLOOR + 1.02, BZ0 - 0.1, BX + 0.45, FLOOR + 1.08, BZ1 + 0.1, M.wood); boxAt(BX + 0.33, FLOOR, BZ0, BX + 0.36, FLOOR + 0.1, BZ1, M.black);
  { const p = add(new THREE.CylinderGeometry(0.025, 0.025, BZ1 - BZ0, 10), M.brass, BX + 0.48, FLOOR + 0.22, (BZ0 + BZ1) / 2); p.rotation.x = PI / 2; for (let z = BZ0 + 0.3; z < BZ1; z += 1.4) add(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), M.brass, BX + 0.42, FLOOR + 0.2, z).rotation.z = PI / 2; }
  boxAt(RX0, FLOOR, BZ0 - 0.4, RX0 + 0.55, FLOOR + 0.95, BZ1 + 0.4, M.wood2); boxAt(RX0, FLOOR + 0.95, BZ0 - 0.4, RX0 + 0.6, FLOOR + 1.0, BZ1 + 0.4, M.wood);
  { const mir = add(new THREE.PlaneGeometry(BZ1 - BZ0 - 0.6, 0.9), std({ color: 0x1c1d22, metalness: 1, roughness: 0.08, envMap: env, envMapIntensity: 0.5 }), RX0 + 0.02, FLOOR + 1.95, (BZ0 + BZ1) / 2); mir.rotation.y = PI / 2;
    const bot = new THREE.LatheGeometry([[0, 0], [0.035, 0], [0.036, 0.18], [0.03, 0.22], [0.012, 0.26], [0.012, 0.32], [0, 0.32]].map(([a, b]) => new THREE.Vector2(a, b)), 12), BC = [0x2c5a1c, 0x5a2a0c, 0x8a5a1a, 0xc8c0a0, 0x1a3a5a, 0x6a1010, 0xb07020, 0x203a20];
    for (const y of [FLOOR + 1.0, FLOOR + 1.42, FLOOR + 1.84]) { if (y > FLOOR + 1.1) boxAt(RX0, y - 0.03, BZ0 + 0.1, RX0 + 0.3, y, BZ1 - 0.1, M.wood); for (let z = BZ0 + 0.3; z < BZ1 - 0.2; z += 0.11 + 0.05 * r1()) { if (r1() < 0.12) continue; const b = add(bot, std({ color: BC[Math.floor(r1() * BC.length)], roughness: 0.15, metalness: 0.1, envMap: env, envMapIntensity: 1.0, transparent: true, opacity: 0.85 }), RX0 + 0.12 + 0.12 * r1(), y, z); b.scale.setScalar(0.85 + 0.35 * r1()); } }
    const strip = add(new THREE.BoxGeometry(0.02, 0.02, BZ1 - BZ0 - 0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.6, 0.6), toneMapped: false }), RX0 + 0.29, FLOOR + 0.99, (BZ0 + BZ1) / 2); strip.visible = true; }
  const seats = []; /* (everywhere you can sit: E by one; eyes where a seated person's are) */ const stools = []; for (let z = BZ0 + 0.5; z < BZ1 - 0.2; z += 0.95) { const x = BX + 0.95; add(new THREE.CylinderGeometry(0.2, 0.22, 0.02, 16), M.chrome, x, FLOOR + 0.01, z); add(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), M.chrome, x, FLOOR + 0.38, z); add(new THREE.TorusGeometry(0.16, 0.012, 6, 20), M.chrome, x, FLOOR + 0.3, z).rotation.x = PI / 2; add(new THREE.CylinderGeometry(0.19, 0.18, 0.09, 18), M.vinyl, x, FLOOR + 0.78, z); stools.push({ x, z, r: 0.2 }); seats.push({ x, z, yaw: PI, y: FLOOR + 1.62 - 1.66 }); } /* (on a stool, facing the bar) */
  for (const z of [BZ0 + 1.5, BZ0 + 4.2, BZ1 - 1.4]) { const y = CEIL - 0.6; add(new THREE.CylinderGeometry(0.004, 0.004, 0.6, 4), M.black, BX, CEIL - 0.3, z); add(new THREE.ConeGeometry(0.17, 0.2, 18, 1, true), std({ color: 0x5a3a10, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.4 }), BX, y, z); add(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 3.6, 1.6), toneMapped: false }), BX, y - 0.08, z);
    const L = new THREE.PointLight(0xffa860, 1.8, 5.5, 2); L.position.set(BX, y - 0.15, z); out.add(L); }
  // booths along the south wall, red vinyl, a table in each with a candle in a red glass
  const solid = []; /* (rectangles you can't walk through: x0, z0, x1, z1) */ const candles = [];
  for (const x of [382.0, 384.9, 387.8]) { const zb = RZ1;
    for (const s of [-1, 1]) { seats.push({ x: x + s * 0.88, z: zb - 0.88, yaw: s < 0 ? 0 : PI, y: FLOOR + 1.2 - 1.66 }); boxAt(x + s * 0.9 - 0.25, FLOOR, zb - 1.55, x + s * 0.9 + 0.25, FLOOR + 0.45, zb - 0.25, M.vinyl); boxAt(x + s * 1.05 - 0.1, FLOOR + 0.45, zb - 1.55, x + s * 1.05 + 0.1, FLOOR + 1.1, zb - 0.25, M.vinyl); }
    boxAt(x - 0.45, FLOOR + 0.72, zb - 1.5, x + 0.45, FLOOR + 0.76, zb - 0.2, M.wood); add(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), M.iron, x, FLOOR + 0.36, zb - 0.85);
    candles.push([x, FLOOR + 0.76, zb - 0.85]); solid.push([x - 1.3, zb - 1.6, x + 1.3, zb]); }
  // two little round tables in the middle, two chairs each
  for (const [x, z] of [[384.4, 440.6], [387.3, 442.4]]) { add(new THREE.CylinderGeometry(0.34, 0.34, 0.035, 22), M.wood, x, FLOOR + 0.74, z); add(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8), M.iron, x, FLOOR + 0.37, z); add(new THREE.CylinderGeometry(0.22, 0.25, 0.02, 16), M.iron, x, FLOOR + 0.01, z); candles.push([x, FLOOR + 0.76, z]); solid.push([x - 0.36, z - 0.36, x + 0.36, z + 0.36]);
    for (const s of [-1, 1]) { const cx = x + s * 0.62, ch = new THREE.Group(); ch.position.set(cx, FLOOR, z); ch.rotation.y = s > 0 ? PI / 2 : -PI / 2; room.add(ch); seats.push({ x: cx, z, yaw: s < 0 ? 0 : PI, y: FLOOR + 1.22 - 1.66 }); const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), M.wood2); seat.position.y = 0.46; ch.add(seat); const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.03), M.wood2); back.position.set(0, 0.7, 0.2); ch.add(back);
      for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.46, 0.03), M.wood2); l.position.set(a, 0.23, b); ch.add(l); } solid.push([cx - 0.24, z - 0.24, cx + 0.24, z + 0.24]); } }
  { const jar = new THREE.CylinderGeometry(0.035, 0.03, 0.08, 12), jm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.25, 0.12), toneMapped: false, transparent: true, opacity: 0.9 }), fl = new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 4.5, 1.5), toneMapped: false });
    for (const [x, y, z] of candles) { add(jar, jm, x, y + 0.04, z); add(new THREE.SphereGeometry(0.008, 6, 4), fl, x, y + 0.075, z); } for (const [x, y, z] of candles.slice(0, 3)) { const L = new THREE.PointLight(0xff5020, 0.35, 2.2, 2); L.position.set(x, y + 0.25, z); out.add(L); } }
  // a door to the restrooms, closed, at the west end of the south wall
  { boxAt(RX0 + 0.25, FLOOR, RZ1 - 0.04, RX0 + 1.15, FLOOR + 2.05, RZ1, M.wood2); const [c, x] = canvas(256, 64); x.fillStyle = "#111"; x.fillRect(0, 0, 256, 64); x.fillStyle = "#ccc"; x.font = "bold 30px Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("RESTROOMS", 128, 33); const o = add(new THREE.PlaneGeometry(0.5, 0.125), std({ map: tex(c) }), RX0 + 0.7, FLOOR + 1.6, RZ1 - 0.05); o.rotation.y = PI; }
  // the stage at the east end: a low platform, red velvet behind, a spotlight bar; the band
  const SX = 390.6, SZ0 = 436.6, SZ1 = 446.2, SY = FLOOR + 0.4; boxAt(SX, FLOOR, SZ0, RX1, SY, SZ1, M.stage); boxAt(SX - 0.02, FLOOR, SZ0, SX, SY, SZ1, M.black); solid.push([SX - 0.15, SZ0 - 0.15, RX1, SZ1 + 0.15]);
  { const g = new THREE.PlaneGeometry(SZ1 - SZ0 + 0.6, CEIL - SY), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2.2, u.getY(i)); const o = add(g, M.curtain, RX1 - 0.1, (SY + CEIL) / 2, (SZ0 + SZ1) / 2); o.rotation.y = -PI / 2; }
  { const m = neonSign(1024, 200, { list: [{ col: "#3a7bff", lw: 7, draw: textPath("italic bold 96px Georgia, serif", "The Other Three", 512, 104, 0, 960) }] }, 1.8); const o = add(new THREE.PlaneGeometry(3.4, 0.66), m, RX1 - 0.16, CEIL - 0.55, (SZ0 + SZ1) / 2); o.rotation.y = -PI / 2; }
  { const p = add(new THREE.CylinderGeometry(0.03, 0.03, SZ1 - SZ0, 8), M.iron, SX - 0.4, CEIL - 0.12, (SZ0 + SZ1) / 2); p.rotation.x = PI / 2; for (const z of [438.4, 441.4, 444.4]) { const can = add(new THREE.CylinderGeometry(0.08, 0.11, 0.26, 12), M.black, SX - 0.4, CEIL - 0.3, z); can.rotation.z = -0.9; } }
  const spot = new THREE.SpotLight(0xffe0b0, 9, 12, 0.75, 0.6, 2); spot.position.set(SX - 0.6, CEIL - 0.3, (SZ0 + SZ1) / 2); spot.target.position.set(RX1 - 1.4, SY + 0.6, (SZ0 + SZ1) / 2); out.add(spot, spot.target);
  const fill = new THREE.PointLight(0x7040ff, 2.2, 7, 2); fill.position.set(RX1 - 0.8, CEIL - 0.4, (SZ0 + SZ1) / 2); out.add(fill);
  const roomL = new THREE.PointLight(0xff8a50, 2.4, 11, 2); roomL.position.set(385.5, CEIL - 0.25, 442.5); out.add(roomL); const roomL2 = new THREE.PointLight(0xff9a60, 1.6, 7, 2); roomL2.position.set(385, CEIL - 0.3, RZ1 - 1.0); out.add(roomL2); const amb = new THREE.HemisphereLight(0x6a4030, 0x1c0e08, 1.0); out.add(amb); /* (lit enough to see the room by, and the walls) */
  // neon on the walls: the key over the machine, COCKTAILS over the back bar, and a little OPEN by the door
  { const m = neonSign(512, 256, { list: [{ col: "#29d8ff", lw: 10, draw: keyPath(256, 128, 80) }] }, 1.8); const o = add(new THREE.PlaneGeometry(1.2, 0.6), m, 380.9, CEIL - 0.75, RZ0 + 0.03); }
  { const m = neonSign(1024, 200, { list: [{ col: "#ff2a3a", lw: 7, draw: textPath("bold 120px 'Arial Narrow', Arial, sans-serif", "COCKTAILS", 512, 100, 10, 960) }] }, 1.8); const o = add(new THREE.PlaneGeometry(2.6, 0.5), m, RX0 + 0.04, CEIL - 0.42, (BZ0 + BZ1) / 2); o.rotation.y = PI / 2;
    const L = new THREE.PointLight(0xff3040, 0.9, 4, 2); L.position.set(RX0 + 0.6, CEIL - 0.5, (BZ0 + BZ1) / 2); out.add(L); }
  { const L = new THREE.PointLight(0x30c8ff, 0.6, 3.5, 2); L.position.set(380.9, CEIL - 0.8, RZ0 + 0.5); out.add(L); }
  // the band
  const band = { gronky: makeGhost(0x808080, M), punky: makeGhost(0x8000ff, M), gunky: makeGhost(0x008000, M) };
  const POS = { gronky: [393.6, 438.9], punky: [392.4, 441.6], gunky: [394.6, 444.2] }; for (const k in band) { band[k].position.set(POS[k][0], SY + 0.45, POS[k][1]); band[k].rotation.y = -PI / 2; band[k].scale.setScalar(1.15); room.add(band[k]); }
  band.gunky.rotation.y = -PI / 2 - 0.25; band.gronky.rotation.y = -PI / 2 + 0.3;
  // Gronky's upright bass
  const bass = new THREE.Group(); { const s = new THREE.Shape(), R = [[0.0, 0.0], [0.27, 0.03], [0.33, 0.24], [0.29, 0.46], [0.19, 0.6], [0.24, 0.78], [0.21, 0.97], [0.08, 1.08], [0.0, 1.1]]; s.moveTo(0, 0); const right = R.map(([a, b]) => new THREE.Vector2(a, b)), left = R.slice().reverse().map(([a, b]) => new THREE.Vector2(-a, b)); s.splineThru(right.slice(1)); s.splineThru(left.slice(1));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 3, curveSegments: 24 }); g.translate(0, 0, -0.08); const wd = std({ color: 0x6a2e10, roughness: 0.3, envMap: env, envMapIntensity: 0.4 }); const b = new THREE.Mesh(g, wd); b.position.y = 0.12; bass.add(b);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.05), wd); neck.position.set(0, 1.62, 0.07); bass.add(neck); const fb = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.05, 0.02), M.black); fb.position.set(0, 1.38, 0.12); fb.rotation.x = -0.05; bass.add(fb);
    const sc = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.02, 8, 16), wd); sc.position.set(0, 2.08, 0.06); sc.rotation.y = PI / 2; bass.add(sc); const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.004, 0.14, 6), M.chrome); pin.position.y = 0.05; bass.add(pin);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.015), std({ color: 0xc8a878 })); br.position.set(0, 0.62, 0.13); bass.add(br); const tp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.02), M.black); tp.position.set(0, 0.36, 0.12); bass.add(tp);
    for (const x of [-0.021, -0.007, 0.007, 0.021]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1.62, 4), M.chrome); st.position.set(x, 1.2, 0.14); bass.add(st); }
    bass.position.set(POS.gronky[0] - 0.85, SY, POS.gronky[1] - 0.12); bass.rotation.set(0, -PI / 2 + 0.35, 0); room.add(bass); }
  // Punky's tenor sax, a brass J with its bell turned up and out
  const sax = new THREE.Group(); { const c = new THREE.CatmullRomCurve3([[0, 0.63, 0.16], [0, 0.6, 0.06], [0, 0.5, 0.0], [0, 0.2, 0.0], [0, -0.2, 0.0], [0.025, -0.33, 0.0], [0.1, -0.36, 0.0], [0.15, -0.28, 0.0], [0.17, -0.1, 0.0], [0.19, 0.02, 0.0]].map((p) => new THREE.Vector3(...p)));
    sax.add(new THREE.Mesh(taper(c, 60, (t) => 0.008 + 0.042 * Math.pow(t, 0.8)), M.brass)); const bell = new THREE.Mesh(new THREE.LatheGeometry([[0.05, 0], [0.055, 0.03], [0.07, 0.07], [0.1, 0.1], [0.11, 0.105]].map(([a, b]) => new THREE.Vector2(a, b)), 24), M.brass);
    bell.material = M.brass.clone(); bell.material.side = THREE.DoubleSide; bell.position.set(0.19, 0.02, 0); bell.rotation.z = -0.1; sax.add(bell); const mp = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.07, 8), M.black); mp.position.set(0, 0.645, 0.2); mp.rotation.x = PI / 2 - 0.3; sax.add(mp);
    for (let i = 0; i < 7; i++) { const t = 0.3 + i * 0.07, p = c.getPointAt(t), k = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 10), M.brass); k.position.set(p.x - 0.03, p.y, p.z + 0.03); k.rotation.x = PI / 2; sax.add(k); }
    sax.position.set(POS.punky[0] - 0.82, SY + 0.36, POS.punky[1] + 0.06); sax.rotation.set(0, PI / 2, 0.3); room.add(sax); }
  // Gunky's kit: kick, snare, toms, hi-hat, ride, and two sticks in the air
  const kit = new THREE.Group(), sticks = []; { const shell = std({ color: 0x0d3b8a, roughness: 0.25, metalness: 0.3, envMap: env, envMapIntensity: 0.6 }), head = std({ color: 0xeeeadf, roughness: 0.6 });
    const [c, x] = canvas(512, 512); x.fillStyle = "#efe9dc"; x.beginPath(); x.arc(256, 256, 256, 0, 2 * PI); x.fill(); x.fillStyle = "#16161a"; x.font = "italic bold 62px Georgia, serif"; x.textAlign = "center"; x.fillText("The Other", 256, 200); x.fillText("Three", 256, 270); x.imageSmoothingEnabled = false; for (const [i, n] of [[0, 43], [1, 58], [2, 51]]) x.drawImage(SPR, ((n - 1) % 12) * 16, Math.floor((n - 1) / 12) * 16, 16, 16, 150 + i * 76, 310, 64, 64);
    const drum = (r, d, x0, y, z0, rx = 0, rz = 0, front) => { const g = new THREE.Group(); g.position.set(x0, y, z0); g.rotation.set(rx, 0, rz); kit.add(g); const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 28, 1, true), shell); s.material.side = THREE.DoubleSide; g.add(s); for (const k of [-1, 1]) { const h = new THREE.Mesh(new THREE.CircleGeometry(r, 28), k > 0 && front ? std({ map: tex(c), roughness: 0.6 }) : head); h.position.y = k * d / 2; h.rotation.x = -k * PI / 2; if (k > 0 && front) h.rotateZ(-PI / 2); g.add(h); const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 28), M.chrome); ring.position.y = k * d / 2; ring.rotation.x = PI / 2; g.add(ring); } return g; };
    drum(0.28, 0.4, 0, 0.28, 0, 0, PI / 2, true); /* (its front head, with the band's name, toward the room) */
    drum(0.17, 0.13, -0.42, 0.65, 0.3, 0, -0.15); drum(0.15, 0.17, -0.12, 0.72, 0.12, 0, -0.35); drum(0.2, 0.36, 0.12, 0.38, -0.5);
    const cym = (r, x0, y, z0, tilt = 0.15) => { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, y, 6), M.chrome); st.position.set(x0, y / 2, z0); kit.add(st); const cy = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.025], [0.03, 0.022], [0.045, 0.012], [r, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 32), M.brass.clone()); cy.material.side = THREE.DoubleSide; cy.position.set(x0, y, z0); cy.rotation.z = tilt; kit.add(cy); return cy; };
    const hat = cym(0.18, -0.5, 0.92, 0.62, 0.05); cym(0.18, -0.5, 0.9, 0.62, 0.05).rotation.z = PI + 0.05; const ride = cym(0.27, -0.25, 1.15, -0.55, 0.25); const crash = cym(0.22, -0.3, 1.3, 0.55, 0.3);
    for (const s of [-1, 1]) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.4, 6), std({ color: 0xe0c898, roughness: 0.5 })); m.position.y = 0.2; g.add(m); kit.add(g); sticks.push(g); }
    kit.userData = { hat, ride, crash }; kit.position.set(POS.gunky[0] - 1.2, SY, POS.gunky[1]); kit.rotation.y = 0.25; kit.scale.setScalar(1.2); room.add(kit); }
  // the BOOZE ELROY machine, by the door, its back to the north wall, facing into the room
  const CABX = 382.5; let machine = null, sc = null;
  { const [mc, cc, jc] = machineArt(SPR, BANNER), G = new THREE.Group(); G.position.set(CABX, FLOOR, RZ0); G.rotation.y = PI / 2; room.add(G);
    const SIDE = [[0, 0], [0.74, 0], [0.74, 0.1], [0.72, 0.76], [0.8, 0.86], [0.78, 0.94], [0.56, 1.03], [0.4, 1.56], [0.6, 1.64], [0.6, 1.86], [0.08, 1.86], [0, 1.7]], W = 0.62;
    const sh = new THREE.Shape(SIDE.map(([d, y]) => new THREE.Vector2(-d, y))), sg = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: false }), su = sg.attributes.uv, sp = sg.attributes.position; { const sn = sg.attributes.normal; for (let i = 0; i < su.count; i++) if (Math.abs(sn.getZ(i)) < 0.5) su.setXY(i, 0.03, 0.97); else su.setXY(i, 1 + sp.getX(i) / 0.8, sp.getY(i) / 1.86); } /* (the art's front edge is its left: drawn the other way round, Pac-Man fell off the front where it cuts in under the screen (the owner, 2026-12-19, as once before); the board's edges plain yellow, as the others') */
    const sideM = std({ map: tex(cc), roughness: 0.5 }); for (const s of [-1, 1]) { const o = new THREE.Mesh(sg, sideM); o.position.z = s > 0 ? W / 2 : -W / 2 - 0.022; G.add(o); }
    const black = std({ color: 0x050506, roughness: 0.45 }), face = (d0, y0, d1, y1, m) => { const L = Math.hypot(d1 - d0, y1 - y0), o = new THREE.Mesh(new THREE.PlaneGeometry(W, L), m); o.position.set(-(d0 + d1) / 2, (y0 + y1) / 2, 0); o.rotation.set(0, -PI / 2, 0); o.rotateX(-Math.atan2(-(d1 - d0), y1 - y0)); G.add(o); return o; };
    face(0.7, 0.02, 0.69, 0.76, black); face(0.69, 0.76, 0.775, 0.86, black); face(0.775, 0.86, 0.765, 0.925, black); face(0.765, 0.925, 0.54, 1.015, std({ map: tex(jc), roughness: 0.5 })); face(0.54, 1.015, 0.37, 1.565, black); face(0.37, 1.565, 0.585, 1.645, black);
    face(0.585, 1.645, 0.585, 1.855, new THREE.MeshBasicMaterial({ map: tex(mc), color: new THREE.Color(1.6, 1.6, 1.6), toneMapped: false })); const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.52, W), black); tp.rotation.set(-PI / 2, 0, PI / 2); tp.position.set(-0.33, 1.86, 0); G.add(tp);
    { const js = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), M.black); js.position.set(-0.66, 1.0, -0.06); G.add(js); const bl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), std({ color: 0xaa0808, roughness: 0.3 })); bl.position.set(-0.66, 1.04, -0.06); G.add(bl); for (const z of [0.08, 0.16]) { const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 12), std({ color: 0xc81010 })); bt.position.set(-0.66, 0.985, z); G.add(bt); } }
    sc = { at: [CABX, FLOOR + 1.318, RZ0 + 0.463], lean: Math.atan2(0.17, 0.55), w: 0.4, h: 0.514, yaw: PI / 2 }; machine = machineGlass(sc, null); room.add(machine.shot);
    const glow = new THREE.PointLight(0x6080ff, 0.5, 2.5, 2); glow.position.set(CABX, FLOOR + 1.3, RZ0 + 1.0); out.add(glow); solid.push([CABX - 0.36, RZ0, CABX + 0.36, RZ0 + 0.82]); }
  solid.push([BX - 0.5, BZ0 - 0.15, BX + 0.5, BZ1 + 0.15], [RX0, BZ0 - 0.45, RX0 + 0.62, BZ1 + 0.45], [DX0 - 0.3, RZ0, DX0 + 0.08, RZ0 + 1.1]); /* (the counter, the back bar, the open door) */

  // ---- the bulletin board by the park's gate: cork in a wooden frame on two posts under a little roof, a lamp over it
  { const { x, z } = BOARD, Wb = 2.5, Hb = 1.05, y0 = 1.0, /* (widened 2026-12-19 for a second flyer, CHERRY ON TOP's) */ G = new THREE.Group(); G.position.set(x, CURB, z); G.rotation.y = PI; scene.add(G); /* (its face toward -z, the street) */
    const wd = std({ color: 0x3a2414, roughness: 0.7 }), pst = (px) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.09, y0 + Hb + 0.35, 0.09), wd); o.position.set(px, (y0 + Hb + 0.35) / 2, -0.06); G.add(o); }; pst(-Wb / 2 - 0.05); pst(Wb / 2 + 0.05);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(Wb + 0.14, Hb + 0.14, 0.06), wd); fr.position.set(0, y0 + Hb / 2, -0.03); G.add(fr); const roof = new THREE.Mesh(new THREE.BoxGeometry(Wb + 0.4, 0.04, 0.42), std({ color: 0x1d2a1d, roughness: 0.6 })); roof.position.set(0, y0 + Hb + 0.36, 0.06); roof.rotation.x = 0.18; G.add(roof);
    const [c, cx] = canvas(2500, 1050); { cx.fillStyle = "#9a6b3f"; cx.fillRect(0, 0, 2500, 1050); for (let i = 0; i < 40000; i++) { cx.fillStyle = `rgba(${r1() < 0.5 ? "60,35,15" : "200,160,110"},${0.25 * r1()})`; cx.fillRect(r1() * 2500, r1() * 1050, 2 + r1() * 3, 2 + r1() * 3); }
      const pin = (px, py, col) => { cx.fillStyle = "rgba(0,0,0,0.35)"; cx.beginPath(); cx.arc(px + 4, py + 5, 11, 0, 2 * PI); cx.fill(); cx.fillStyle = col; cx.beginPath(); cx.arc(px, py, 11, 0, 2 * PI); cx.fill(); cx.fillStyle = "rgba(255,255,255,0.5)"; cx.beginPath(); cx.arc(px - 3, py - 3, 4, 0, 2 * PI); cx.fill(); };
      const paper = (px, py, w, h, rot, col, draw) => { cx.save(); cx.translate(px, py); cx.rotate(rot); cx.fillStyle = "rgba(0,0,0,0.3)"; cx.fillRect(-w / 2 + 6, -h / 2 + 8, w, h); cx.fillStyle = col; cx.fillRect(-w / 2, -h / 2, w, h); if (draw) draw(w, h); cx.restore(); };
      // old ones, faded past reading, scraps and staples: texture, never promises
      for (const [px, py, w, h, rot, col] of [[150, 240, 250, 360, -0.06, "#d8d2b8"], [2360, 250, 240, 280, 0.05, "#c9c3a8"], [160, 800, 260, 300, 0.08, "#cfc0a0"], [2370, 800, 220, 330, -0.04, "#d6cdb2"], [1240, 330, 200, 260, 0.1, "#bfb8a0"], [1245, 790, 190, 240, -0.08, "#c8b898"]]) paper(px, py, w, h, rot, col, (w2, h2) => { cx.fillStyle = "rgba(60,50,40,0.18)"; for (let l = 0; l < 9; l++) cx.fillRect(-w2 / 2 + 24, -h2 / 2 + 40 + l * (h2 - 80) / 9, (w2 - 48) * (0.4 + 0.6 * r1()), 10); if (h2 > 280) for (let t = 0; t < 7; t++) { cx.fillStyle = t % 3 === 1 ? "rgba(0,0,0,0)" : "rgba(220,214,195,1)"; cx.fillRect(-w2 / 2 + t * w2 / 7, h2 / 2 - 8, w2 / 7 - 4, 60); } });
      for (const [px, py] of [[150, 70], [2360, 120], [160, 660], [2370, 645], [1240, 210], [1245, 680], [330, 1000], [2150, 40]]) pin(px, py, ["#c81d1d", "#1d5ac8", "#e8c020", "#1d9a3c"][Math.floor(r1() * 4)]);
      // the flyer: LIVE JAZZ at THE NINTH KEY
      paper(690, 530, 760, 940, 0.012, "#151018", (w, h) => { const X = cx, put = (f, px, t, y) => { let n = px; X.font = f.replace("#", n + "px"); while (X.measureText(t).width > 660 && n > 10) { n -= 2; X.font = f.replace("#", n + "px"); } X.fillText(t, 0, y); }; /* (each line shrunk to fit the paper: Georgia on a Windows machine is much wider than the fonts here) */ X.textAlign = "center"; X.textBaseline = "middle"; X.fillStyle = "#e6c46a"; put("bold # Georgia, serif", 46, "TONIGHT  &  EVERY NIGHT", -390);
        X.fillStyle = "#ff4fa8"; put("bold # 'Arial Narrow', Arial, sans-serif", 150, "LIVE JAZZ", -275); X.fillStyle = "#f2ead8"; put("italic # Georgia, serif", 52, "instrumental, all night long", -175);
        X.imageSmoothingEnabled = false; for (const [i, n] of [[-1, 43], [0, 58], [1, 51]]) X.drawImage(SPR, ((n - 1) % 12) * 16, Math.floor((n - 1) / 12) * 16, 16, 16, i * 190 - 72, -120, 144, 144);
        X.fillStyle = "#9ec0ff"; put("italic bold # Georgia, serif", 92, "The Other Three", 95); X.fillStyle = "#cfc6b4"; put("# Georgia, serif", 40, "sax  ·  upright bass  ·  drums", 165);
        X.strokeStyle = "#e6c46a"; X.lineWidth = 4; X.beginPath(); X.moveTo(-300, 215); X.lineTo(300, 215); X.stroke(); X.fillStyle = "#f2ead8"; put("italic # Georgia, serif", 36, "at", 243); X.fillStyle = "#ff7a48"; put("bold # Georgia, serif", 68, "THE NINTH KEY", 292);
        X.fillStyle = "#e6c46a"; put("bold # 'Arial Narrow', Arial, sans-serif", 64, "KEY AVE  &  9TH ST", 355); X.fillStyle = "#a89e8c"; put("italic # Georgia, serif", 38, "downstairs  ·  no cover", 420); });
      pin(690, 82, "#c81d1d");
      // the second: 2 FOR 1 at CHERRY ON TOP (citytop.js), black and gold
      paper(1790, 528, 760, 940, -0.01, "#0c0b0d", (w, h) => cherryFlyer(cx, w, h)); pin(1790, 80, "#e8c020"); }
    const face = new THREE.Mesh(new THREE.PlaneGeometry(Wb, Hb), std({ map: tex(c), roughness: 0.85 })); face.position.set(0, y0 + Hb / 2, 0.005); G.add(face);
    for (const ax of [-0.62, 0.62]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.42), M.iron); arm.position.set(ax, y0 + Hb + 0.28, 0.2); G.add(arm); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.1, 14, 1, true), std({ color: 0x1d2a1d, side: THREE.DoubleSide })); hd.position.set(ax, y0 + Hb + 0.24, 0.4); G.add(hd);
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.4, 2.6), toneMapped: false })); bl.position.set(ax, y0 + Hb + 0.2, 0.4); G.add(bl);
      const L = new THREE.SpotLight(0xfff2e4, 2.6, 4, 0.9, 0.6, 2); /* (near white: under a warm lamp Gronky's gray read as Clyde's orange) */ L.position.set(x - ax, CURB + y0 + Hb + 0.15, z - 0.4); L.target.position.set(x - ax, CURB + y0 + Hb / 2, z); scene.add(L, L.target); } } /* (two lamps now, one over each flyer) */

  // ---- walking: the stairwell and the room (undefined: not here, null: in the way, else the floor's height)
  const near = (x, z, L, r) => L.some((q) => Math.hypot(x - q.x, z - q.z) < r + q.r);
  const stand = (x, z) => { if (Math.abs(x - BOARD.x) < 1.4 && z > BOARD.z - 0.12 && z < BOARD.z + 0.25) return null; /* (the bulletin board) */
    if (x > PX0 - 0.3 && x < PX1 + 0.2 && z > PZ0 - 0.15 && z < FZ + 0.001) { if (z < PZ0 + 0.12) return x > TOP ? CURB : null; if (x < PX0 + 0.12) return null; if (z > FZ - 0.12 && !(x > DX0 && x < DX1)) return null; if (x >= TOP) return CURB; if (x <= FOOT) return FLOOR; return CURB - (CURB - FLOOR) * (TOP - x) / (TOP - FOOT); }
    if (x > RX0 && x < RX1 && z >= FZ && z < RZ1) { if (z < RZ0 + 0.12) return x > DX0 && x < DX1 && z < RZ0 + 0.02 ? FLOOR : z >= RZ0 && x > DX0 && x < DX1 ? FLOOR : null; if (x < RX0 + 0.12 || x > RX1 - 0.12 || z > RZ1 - 0.12) return null;
      for (const [a, b, c, d] of solid) if (x > a && x < c && z > b && z < d) return null; if (near(x, z, stools, 0)) return null; return FLOOR; }
    return undefined; };
  const inRoom = (x, z) => x > RX0 && x < RX1 && z > RZ0 - 0.05 && z < RZ1;
  const inside = (x, z) => (inRoom(x, z) ? 1 : x > PX0 - 0.2 && x < PX1 && z > PZ0 && z < FZ + 0.3 ? 0.25 + 0.5 * Math.max(0, Math.min(1, (TOP - x) / (TOP - FOOT))) : 0);
  const facing = (me, x, z, r, c) => Math.hypot(x - me.x, z - me.z) < r && Math.cos(Math.atan2(z - me.z, x - me.x) - me.yaw) > c;

  // ---- the band plays: bobbing and swaying to the beat (the music's own clock when it's on), Gunky's sticks on the ride and the snare, Punky's sax up when he's blowing
  let t = 0, sx = 0;
  const api = { seats, out, room, stand, inRoom, inside, machine, sc, BAR, pic: null,
    nearCab: (me) => inRoom(me.x, me.z) && Math.hypot(me.x - CABX, me.z - (RZ0 + 0.6)) < 9,
    atMachine: (me) => inRoom(me.x, me.z) && Math.abs(me.x - CABX) < 0.9 && facing(me, CABX, RZ0 + 0.5, 1.9, 0.6) && me.z > RZ0 + 0.7,
    glassAt: (w, h) => glassAt(sc, w, h), setGame(tx) { const u = machine.shot.material.uniforms; u.uArt.value = tx; u.uOn.value = tx ? 1 : 0; },
    frame(dt, me, beat, blow) { t += dt; const near_ = Math.hypot(me.x - RXM, me.z - RZM) < 34; room.visible = near_; for (const m of blink) m.opacity = (t % 2.4) < 1.6 ? 1 : (t % 2.4) < 1.7 ? 0.15 : (t % 2.4) < 1.8 ? 1 : 0.1; if (!near_) return;
      const b = beat, ph = b % 1, swing = (x) => Math.sin(x * PI); sx += ((blow || 0) - sx) * Math.min(1, dt * 6);
      const G = band.gronky, P = band.punky, D = band.gunky; G.position.y = SY + 0.45 + 0.035 * swing(ph); G.rotation.z = 0.05 * Math.sin(b * PI); bass.rotation.z = 0.035 * Math.sin(b * PI);
      P.position.y = SY + 0.45 + 0.05 * Math.sin(b * PI * 0.5) + 0.02 * sx; P.rotation.x = 0.12 * sx * Math.sin(b * PI * 0.25); sax.rotation.z = 0.3 + 0.12 * sx + 0.06 * Math.sin(b * PI * 0.5); sax.position.y = SY + 0.36 + P.position.y - (SY + 0.45);
      D.position.y = SY + 0.45 + 0.03 * swing(ph); D.rotation.z = 0.03 * Math.sin(b * PI);
      // the ride: on every beat and the swung "and" of 2 and 4; the left stick on the snare now and then
      const rideHit = (x) => { const q = x % 4, e = [0, 1, 1.67, 2, 3, 3.67]; let best = 9; for (const v of e) { const d = q - v; if (d >= 0 && d < best) best = d; } if (q < 0.3 && 4 - 3.67 + q < best) best = 4 - 3.67 + q; return best; };
      const rH = rideHit(b), lift = (d) => Math.max(0, 1 - Math.exp(-d * 9)) * 0.8;
      const rs = sticks[0], ls = sticks[1], sn = ((b + 1) % 2); rs.position.set(0.12, 1.1, -0.42); rs.rotation.set(0, 0, PI / 2 + 0.35 - 0.9 * lift(rH)); ls.position.set(0.05, 0.72, 0.28); ls.rotation.set(0, 0, PI / 2 + 0.2 - 0.7 * lift(sn < 0.6 ? sn : 0.6)); /* (they're the kit's own: its frame) */
      kit.userData.ride.rotation.x = 0.04 * Math.exp(-rH * 4) * Math.sin(t * 30); kit.userData.hat.position.y = 0.92 + 0.02 * Math.max(0, Math.sin(b * PI));
      for (const k in band) { const g = band[k], pu = g.userData.pupils; for (const p of pu) { const look = k === "punky" ? 0.012 * Math.sin(b * 0.25) : 0.0; p.position.x = (p.position.x > 0 ? 0.18 : -0.18) + look; } } } };
  return api;
}
