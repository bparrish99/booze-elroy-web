// The Pac-Man Museum, finished (the owner, 2026-12-10: "a classic Chicago museum, pillars out front"; built 2026-12-11; open at once,
// the construction site that stood here before (beachmuseum.js, in git history) gone: the owner's pick the same day).
// REAL, NOT OTHERWORLDLY (the owner's rule for the museum): white limestone (Poly Haven marble_01, CC0), bronze, granite, glass; carved reliefs, printed
// banners, lamp standards and floodlights; game things only as things a museum could make (a carved frieze, bronze statues, banners).
// The site's own plan grown up: the same podium height, the same eight columns 3 m apart on the same line, the grand steps toward the beach; behind them
// the main block (the great hall's, its barrel-vaulted glass skylight rising behind the pediment) and two lower wings.
// Built in the site's frame (x across, z toward the front, which faces the beach; y up from the plateau, TOP). Deterministic. No shadows on the beach
// (only the cliff's), so shade is painted into the stone (vertex colours): the portico's depths, the doors' reveals, the feet of the walls.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TOP, SITE, SEA, ISLE, isleH, glowTex } from "./beachboat.js";
import STONE_C from "./museum/marble_01_diff.jpg?url";
import STONE_N from "./museum/marble_01_nor_gl.jpg?url";
import STONE_R from "./museum/marble_01_rough.jpg?url";
import GRAN_C from "./museum/granite_tile_diff.jpg?url";
import GRAN_N from "./museum/granite_tile_nor_gl.jpg?url";
import VIEW0 from "./museum/hall-view-0.webp?url";
import VIEW1 from "./museum/hall-view-1.webp?url";
import VIEW2 from "./museum/hall-view-2.webp?url";
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- the plan (metres, the site's frame)
const PH = 1.2, POD = { x0: -24, x1: 24, z0: -26, z1: 6 }, STEPS = { x0: -10, x1: 10, n: 6, d: 0.5 }, SZ1 = POD.z1 + STEPS.n * STEPS.d; // (podium; the steps run to SZ1)
const COLZ = 3.5, colX = (k) => -10.5 + 3 * k, BASE = 0.6, SHAFT = 8.5, CAP = 0.6, EY0 = PH + BASE + SHAFT + CAP; // (the columns, as the site has them; the entablature starts at EY0)
const ARCH = EY0 + 1.1, FRZ = ARCH + 1.2, EY = FRZ + 0.6, PED = EY + 3.4; // (architrave top, frieze top, cornice top, the pediment's peak)
const MAIN = { x0: -14, x1: 14, z0: -24, z1: 0 }, WING = { x0: 14, x1: 23, z0: -22, z1: -2, top: PH + 9.0 }, CLER = { x0: -8, x1: 8, z0: -21, z1: -3, top: PED - 0.2 };
const PLAZA = { x0: -18, x1: 18, z0: SZ1, z1: 24.5 }, GHOSTS = [[-13.6, 8.6, "BLINKY", "SHADOW", 1], [13.6, 8.6, "PINKY", "SPEEDY", -1]]; // (the bronze ghosts' pedestals, either side of the steps)

// shade painted into the stone: under the portico it darkens with depth; reveals and the feet of walls a little
function porch(x, y, z, nx, ny, nz) { let f = 1; if (Math.abs(x) < 12.9 && z > -0.8 && z < 4.45 && y > PH - 0.01 && y < ARCH) f = 0.52 + 0.3 * clamp(z / 4.4, 0, 1) + 0.18 * Math.max(nz, 0) * clamp(z / 4.4, 0, 1) - (ny < -0.5 ? 0.12 : 0); if (y < PH + 0.6 && y > PH - 0.05) f *= 0.86 + 0.14 * clamp((y - PH) / 0.6, 0, 1); return f; }

export function makeMuseumBuilt(root, X) {
  const { hz } = X, G = new THREE.Group(), bronzeV = hz(new THREE.MeshStandardMaterial({ color: 0x8a6a44, vertexColors: true, metalness: 0.75, roughness: 0.5, envMapIntensity: 1.1 })), bronzeP = hz(new THREE.MeshStandardMaterial({ color: 0x6e5636, metalness: 0.85, roughness: 0.42, envMapIntensity: 1.1 }));
  const globeM = hz(new THREE.MeshStandardMaterial({ color: 0xf2ece0, emissive: 0xffd9a0, emissiveIntensity: 0.1, roughness: 0.35, transparent: true, opacity: 0.94 })); /* (bronze with a dark patina; the lamps' frosted globes) */
  G.name = "museum"; G.position.set(SITE.x, TOP, SITE.z); G.rotation.y = Math.atan2(SITE.fx, SITE.fz); root.add(G); // (local +z = toward the beach)
  const toW = (a, b) => [SITE.x + a * SITE.fz + b * SITE.fx, SITE.z - a * SITE.fx + b * SITE.fz];
  const B = { stone: [], plain: [], gran: [], bronze: [], polish: [], dark: [], glass: [], roof: [], pave: [], hedge: [], lamp: [] };
  // every piece: non-indexed, world-scaled box-projected UVs (the stone's blocks the same size everywhere), shade in its vertex colours
  function put(k, g, ao = porch, S = 3.0) { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, N = p.count, uv = new Float32Array(N * 2), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); let u, v; if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax >= az) { u = z; v = y; } else { u = x; v = y; }
      uv[i * 2] = u / S; uv[i * 2 + 1] = v / S; const f = typeof ao === "function" ? ao(x, y, z, nx, ny, nz) : ao; if (Array.isArray(f)) col.set(f, i * 3); else col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = f; }
    const o = new THREE.BufferGeometry(); o.setAttribute("position", p); o.setAttribute("normal", n); o.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); o.setAttribute("color", new THREE.BufferAttribute(col, 3)); B[k].push(o); return o; }
  const bg = (x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
  const bx = (k, x0, y0, z0, x1, y1, z1, ao) => put(k, bg(x0, y0, z0, x1, y1, z1), ao);
  const at = (g, x, y, z, ry = 0, rx = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
  const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const solids = [], circles = []; // (what the walk can't enter: boxes [x0, z0, x1, z1], circles [x, z, r])

  // ---- the podium, its paving, the grand steps and their cheek walls, a balustrade along its edges
  bx("stone", POD.x0, -2.5, POD.z0, POD.x1, PH - 0.16, POD.z1, (x, y, z, nx, ny) => (ny > 0.5 ? 0.9 : 0.8 + 0.2 * clamp((y + 0.5) / 1.5, 0, 1)));
  bx("stone", POD.x0 - 0.1, PH - 0.16, POD.z0 - 0.1, POD.x1 + 0.1, PH - 0.02, POD.z1 + 0.1, 0.95); // (its moulded cap)
  put("pave", bg(POD.x0 + 0.02, PH - 0.02, POD.z0 + 0.02, POD.x1 - 0.02, PH, POD.z1 - 0.02), porch, 1.5);
  for (let i = 0; i < STEPS.n; i++) { const top = PH * (STEPS.n - i) / STEPS.n, z0 = POD.z1 + i * STEPS.d - 0.02; put("pave", bg(STEPS.x0, -0.6, z0, STEPS.x1, top, z0 + STEPS.d + 0.02), (x, y, z, nx, ny, nz) => (ny > 0.5 ? 0.97 : nz > 0.5 ? 0.82 : 0.88), 1.5); }
  for (const s of [-1, 1]) { bx("stone", s > 0 ? STEPS.x1 : -11.4, -0.6, POD.z1 - 0.3, s > 0 ? 11.4 : STEPS.x0, PH + 0.5, SZ1 + 0.4, 0.92); bx("stone", s > 0 ? STEPS.x1 - 0.06 : -11.46, PH + 0.5, POD.z1 - 0.36, s > 0 ? 11.46 : STEPS.x0 + 0.06, PH + 0.66, SZ1 + 0.46, 0.97); solids.push([s > 0 ? STEPS.x1 : -11.4, POD.z1 - 0.3, s > 0 ? 11.4 : STEPS.x0, SZ1 + 0.4]); }
  const baluster = lathe([[0, 0], [0.1, 0], [0.1, 0.08], [0.06, 0.12], [0.05, 0.2], [0.09, 0.36], [0.1, 0.44], [0.07, 0.56], [0.045, 0.62], [0.06, 0.66], [0.06, 0.7], [0, 0.7]], 8);
  const balRun = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.32), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; put("plain", at(baluster.clone(), x0 + ux * L * t, PH + 0.12, z0 + uz * L * t), 0.93); }
    const box2 = (y0, y1, ww) => { const g = new THREE.BoxGeometry(L, y1 - y0, ww * 2); g.rotateY(-Math.atan2(uz, ux)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
    put("stone", box2(PH, PH + 0.12, 0.17), 0.9); put("stone", box2(PH + 0.82, PH + 0.96, 0.19), 0.95); };
  for (const s of [-1, 1]) { balRun(s * 11.4, POD.z1 - 0.2, s * (POD.x1 - 0.2), POD.z1 - 0.2); balRun(s * (POD.x1 - 0.2), POD.z1 - 0.2, s * (POD.x1 - 0.2), POD.z0 + 0.2); for (const x of [s * 11.4, s * (POD.x1 - 0.2)]) bx("stone", x - 0.22, PH, POD.z1 - 0.42, x + 0.22, PH + 1.05, POD.z1 + 0.02, 0.93); }
  balRun(POD.x0 + 0.2, POD.z0 + 0.2, POD.x1 - 0.2, POD.z0 + 0.2);

  // ---- the colonnade: eight Ionic columns, fluted, with entasis, Attic bases, volutes
  const shaftG = (() => { const A = 192, Y = 16, pos = [], idx = []; for (let j = 0; j <= Y; j++) { const t = j / Y, R = 0.62 - 0.09 * Math.pow(t, 1.6), edge = Math.min(1, t / 0.03, (1 - t) / 0.03); for (let i = 0; i <= A; i++) { const a = i / A * 2 * PI, s = (a * 24 / (2 * PI)) % 1, d = s > 0.12 && s < 0.88 ? Math.sqrt(1 - ((s - 0.5) / 0.38) ** 2) : 0, r = R * (1 - 0.055 * d * clamp(edge, 0, 1)); pos.push(r * Math.cos(a), t * SHAFT, r * Math.sin(a)); if (i < A && j < Y) { const p = j * (A + 1) + i, q = p + A + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const baseG = lathe([[0, 0], [0.8, 0], [0.8, 0.3], [0.74, 0.3], [0.79, 0.36], [0.78, 0.42], [0.7, 0.45], [0.66, 0.47], [0.65, 0.52], [0.7, 0.55], [0.7, 0.58], [0.63, 0.6], [0, 0.6]], 40); // (plinth, torus, scotia, torus)
  const neckG = lathe([[0, 0], [0.56, 0], [0.6, 0.04], [0.56, 0.08], [0.58, 0.1], [0.68, 0.2], [0.7, 0.24], [0, 0.24]], 40); // (astragal, echinus)
  const volute = (() => { const pts = []; for (let i = 0; i <= 80; i++) { const t = i / 80, a = t * 2.6 * 2 * PI, r = 0.3 * (1 - 0.82 * t); pts.push(V3(r * Math.cos(a + PI / 2), r * Math.sin(a + PI / 2), 0)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.028, 6, false); })();
  for (let k = 0; k < 8; k++) { const x = colX(k), y = PH;
    put("plain", at(baseG.clone(), x, y, COLZ), porch); put("plain", at(shaftG.clone(), x, y + BASE, COLZ), porch); const ct = y + BASE + SHAFT; put("plain", at(neckG.clone(), x, ct, COLZ), porch);
    for (const s of [-1, 1]) { const vx = x + s * 0.6, vy = ct + 0.12; put("plain", at(new THREE.CylinderGeometry(0.3, 0.3, 1.28, 28), vx, vy, COLZ, 0, PI / 2), porch); // (the bolster, front to back)
      for (const f of [-1, 1]) put("plain", at(volute.clone(), vx, vy, COLZ + f * 0.645, s > 0 ? 0 : PI), porch); } // (the scroll on its face)
    bx("plain", x - 0.94, ct + 0.36, COLZ - 0.66, x + 0.94, ct + 0.44, COLZ + 0.66, porch); bx("plain", x - 0.78, EY0 - 0.16, COLZ - 0.78, x + 0.78, EY0, COLZ + 0.78, porch); // (the canalis between the scrolls; the abacus)
    circles.push([x, COLZ, 0.66]); }

  // ---- the entablature over the portico: architrave in two fasciae, the frieze (carved below), the cornice with dentils; the portico's coffered ceiling
  const EX = 12.6; bx("stone", -EX, EY0, -0.5, EX, ARCH - 0.55, 4.3); bx("stone", -EX, ARCH - 0.55, -0.5, EX, ARCH, 4.4); bx("stone", -EX, ARCH, -0.5, EX, FRZ, 4.3, 0.97);
  bx("stone", -EX - 0.15, FRZ, -0.5, EX + 0.15, FRZ + 0.18, 4.52, 0.9); for (let x = -EX; x <= EX + 0.01; x += 0.24) bx("plain", x - 0.06, FRZ + 0.02, 4.5, x + 0.06, FRZ + 0.16, 4.62, 0.88); // (bed moulding, dentils)
  bx("stone", -EX - 0.5, FRZ + 0.18, -0.5, EX + 0.5, EY, 5.0, (x, y, z, nx, ny) => (ny < -0.5 ? 0.7 : 0.97));
  for (let i = 0; i < 6; i++) { const z = 0.4 + i * 0.8; bx("plain", -EX + 0.4, EY0 - 0.32, z, EX - 0.4, EY0, z + 0.14, porch); } for (let k = 0; k < 9; k++) { const x = -12 + 3 * k; bx("plain", x - 0.07, EY0 - 0.32, 0, x + 0.07, EY0, 4.2, porch); } // (coffers)
  // ---- the pediment: a triangle of stone back to the main block, its raking cornices, a lead roof on its slopes
  { const sh = new THREE.Shape(); sh.moveTo(-EX - 0.3, 0); sh.lineTo(EX + 0.3, 0); sh.lineTo(0, PED - EY); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 5.3, bevelEnabled: false }); g.translate(0, EY, -1.0); put("stone", g, 0.93);
    const slope = Math.atan2(PED - EY, EX + 0.3), L = Math.hypot(EX + 0.3, PED - EY) + 0.5; for (const s of [-1, 1]) { const g2 = new THREE.BoxGeometry(L, 0.5, 0.75); g2.rotateZ(-s * slope); g2.translate(s * (EX + 0.3) / 2, EY + (PED - EY) / 2 + 0.22, 4.65); put("stone", g2, (x, y, z, nx, ny) => (ny < -0.5 ? 0.72 : 0.97));
      const g3 = new THREE.BoxGeometry(L, 0.08, 6.0); g3.rotateZ(-s * slope); g3.translate(s * (EX + 0.3) / 2, EY + (PED - EY) / 2 + 0.5, 1.95); put("roof", g3, 1); } }

  // ---- the main block's walls: the front behind the columns with its three doorways, the sides and back with tall windows; the entablature runs round it
  const views = [], doors = [[0, 3.0, 5.6], [-6, 2.0, 4.6], [6, 2.0, 4.6]]; // (x, width, height)
  { const xs = [MAIN.x0, ...doors.flatMap(([x, w]) => [x - w / 2, x + w / 2]).sort((a, b) => a - b), MAIN.x1]; for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], d = doors.find(([x, w]) => Math.abs(x - w / 2 - a) < 1e-6); if (d) bx("stone", a, PH + d[2], -0.6, b, EY, 0, porch); else bx("stone", a, PH, -0.6, b, EY, 0, porch); }
    // (the openings: walls either side and above; inside each, a dark vestibule, the reveals, the stone surround, a hood on the middle one, the bronze doors)
  }
  for (const [x, w, h] of doors) { const y = PH, x0 = x - w / 2, x1 = x + w / 2;
    const tr = w > 2.5 ? 1.3 : 1.0, dz = -0.55, leafH = h - tr, lw = w / 2, VZ = -2.4; // (the bronze leaves stand open: the owner, 2026-12-11, couldn't tell how to get in)
    bx("stone", x0 - 0.02, y, VZ, x0, y + leafH, -0.6, 0.72); bx("stone", x1, y, VZ, x1 + 0.02, y + leafH, -0.6, 0.72); bx("stone", x0, y + leafH, VZ, x1, y + leafH + 0.05, -0.6, 0.6); bx("dark", x0, y + leafH + 0.05, -1.0, x1, y + h, -0.9, 0.3); bx("stone", x0 - 0.02, y + leafH, -0.9, x0, y + h, -0.6, 0.45); bx("stone", x1, y + leafH, -0.9, x1 + 0.02, y + h, -0.6, 0.45); bx("pave", x0, y - 0.02, VZ, x1, y + 0.012, 0, 0.8); // (the passage in: its sides, ceiling, floor; behind the transom, dark)
    views.push([x, y, VZ + 0.01, w, leafH]); // (at its end, the hall itself)
    for (const s of [-1, 1]) bx("stone", s < 0 ? x0 - 0.42 : x1, y, 0, s < 0 ? x0 : x1 + 0.42, y + h + 0.42, 0.14, porch); bx("stone", x0 - 0.42, y + h, 0, x1 + 0.42, y + h + 0.42, 0.14, porch); // (the surround)
    if (w > 2.5) { bx("stone", x0 - 0.7, y + h + 0.42, -0.1, x1 + 0.7, y + h + 0.62, 0.55, porch); bx("stone", x0 - 0.9, y + h + 0.62, -0.1, x1 + 0.9, y + h + 0.9, 0.7, porch); for (const s of [-1, 1]) bx("stone", (s < 0 ? x0 - 0.62 : x1 + 0.42), y + h - 0.6, 0.14, (s < 0 ? x0 - 0.42 : x1 + 0.62), y + h + 0.42, 0.5, porch); } // (the hood on its consoles)
    // the bronze: two leaves, each a frame and three raised panels, swung in flat against the sides; a grille in the transom over dark glass
    for (const s of [-1, 1]) { const X = (d) => (s < 0 ? x0 + d : x1 - d), lb = (k, d0, yy0, u0, d1, yy1, u1) => bx(k, Math.min(X(d0), X(d1)), yy0, -0.62 - u1, Math.max(X(d0), X(d1)), yy1, -0.62 - u0, 1); lb("bronze", 0.02, y + 0.02, 0, 0.08, y + leafH - 0.03, lw); const pw = lw - 0.36; for (let p = 0; p < 3; p++) { const ph = (leafH - 0.18 * 4) / 3, py = y + 0.18 + p * (ph + 0.18); lb("bronze", 0.08, py, 0.18, 0.115, py + ph, 0.18 + pw); lb("bronze", 0.115, py + 0.08, 0.26, 0.14, py + ph - 0.08, 0.1 + pw); }
      put("polish", at(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 10), X(0.2), y + leafH * 0.48, -0.62 - lw + 0.12), 1); for (const yy of [-0.45, 0.45]) lb("polish", 0.08, y + leafH * 0.48 + yy - 0.015, lw - 0.135, 0.2, y + leafH * 0.48 + yy + 0.015, lw - 0.105); }
    bx("bronze", x0, y + leafH, dz - 0.06, x1, y + leafH + 0.12, dz + 0.04, 1); bx("glass", x0, y + leafH + 0.12, dz - 0.1, x1, y + h, dz - 0.05, 1); const nb = Math.round(w / 0.22); for (let i = 1; i < nb; i++) { const bxx = x0 + w * i / nb; bx("bronze", bxx - 0.015, y + leafH + 0.12, dz - 0.05, bxx + 0.015, y + h, dz, 1); }
    put("bronze", at(new THREE.TorusGeometry(Math.min(0.42, tr * 0.36), 0.03, 8, 40), x, y + leafH + 0.12 + (tr - 0.12) / 2, dz - 0.02), 1); }
  bx("stone", MAIN.x0, PH, MAIN.z0, MAIN.x0 + 0.6, EY, -0.6, 0.86); bx("stone", MAIN.x1 - 0.6, PH, MAIN.z0, MAIN.x1, EY, -0.6, 0.86); bx("stone", MAIN.x0, PH, MAIN.z0, MAIN.x1, EY, MAIN.z0 + 0.6, 0.86); // (sides and back)
  bx("stone", MAIN.x0 + 0.6, EY - 0.6, MAIN.z0 + 0.6, MAIN.x1 - 0.6, EY, -0.6, 0.9); // (the roof, behind the parapet)
  const band = (x0, z0, x1, z1, y0, y1, out) => bx("stone", x0 - out, y0, z0 - out, x1 + out, y1, z1 + out, (x, y, z, nx, ny) => (ny < -0.5 ? 0.72 : 0.96));
  band(MAIN.x0, MAIN.z0, MAIN.x1, -0.5, ARCH, FRZ, 0.08); band(MAIN.x0, MAIN.z0, MAIN.x1, -0.5, FRZ, FRZ + 0.18, 0.2); band(MAIN.x0, MAIN.z0, MAIN.x1, -0.5, FRZ + 0.18, EY, 0.5); band(MAIN.x0, MAIN.z0, MAIN.x1, -0.5, EY, EY + 0.9, 0.0); // (round the block; a parapet over it)
  band(MAIN.x0, MAIN.z0, MAIN.x1, -3.2, PH, PH + 1.0, 0.12); // (a base course: round the sides and back, stopping behind the front wall: it ran across the doorways, a step three feet high)
  // windows: a dark pane, a bronze frame and mullions, a stone surround, sill and cornice; pilasters between, each with a little capital
  function windowOn(face, c, y0, w, h) { // face: [ox, oz, nx, nz] (a point on the wall and its outward normal), c: the window's centre along the wall
    const [ox, oz, nx, nz] = face, tx = -nz, tz = nx, P = (u, v, d) => [ox + tx * u + nx * d, v, oz + tz * u + nz * d], bb = (k, u0, v0, d0, u1, v1, d1, ao) => { const a = P(u0, v0, d0), b = P(u1, v1, d1); bx(k, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2]), ao); };
    bb("glass", c - w / 2, y0, 0, c + w / 2, y0 + h, 0.03, 1); for (const u of [c - w / 2, c + w / 2]) bb("bronze", u - 0.05, y0, 0.03, u + 0.05, y0 + h, 0.08, 1); for (const v of [y0, y0 + h * 0.62, y0 + h]) bb("bronze", c - w / 2, v - 0.05, 0.03, c + w / 2, v + 0.05, 0.08, 1); bb("bronze", c - 0.035, y0, 0.03, c + 0.035, y0 + h, 0.07, 1);
    for (const s of [-1, 1]) { bb("stone", c + s * (w / 2 + 0.22), y0 - 0.05, 0, c + s * w / 2, y0 + h + 0.15, 0.2, 1); bb("dark", c + s * w / 2, y0, 0, c + s * (w / 2 - 0.01), y0 + h, 0.2, 0.5); } bb("stone", c - w / 2 - 0.22, y0 + h, 0, c + w / 2 + 0.22, y0 + h + 0.15, 0.2, 1); bb("stone", c - w / 2 - 0.3, y0 - 0.2, 0, c + w / 2 + 0.3, y0 - 0.05, 0.22, 0.95); bb("stone", c - w / 2 - 0.35, y0 + h + 0.15, 0, c + w / 2 + 0.35, y0 + h + 0.4, 0.28, (x, y, z, nnx, ny) => (ny < -0.5 ? 0.72 : 0.96)); }
  function pilaster(face, c, y0, y1) { const [ox, oz, nx, nz] = face, tx = -nz, tz = nx, P = (u, v, d) => [ox + tx * u + nx * d, v, oz + tz * u + nz * d], bb = (u0, v0, d0, u1, v1, d1) => { const a = P(u0, v0, d0), b = P(u1, v1, d1); bx("stone", Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2]), 0.95); };
    bb(c - 0.4, y0, 0, c + 0.4, y1, 0.24); bb(c - 0.5, y0, 0, c + 0.5, y0 + 0.4, 0.32); bb(c - 0.5, y1 - 0.3, 0, c + 0.5, y1, 0.34); }
  for (const s of [-1, 1]) { const fx = s * MAIN.x1; for (const z of [-22.6, -1.4]) pilaster([fx, 0, s, 0], s * z, PH + 1.0, ARCH); } // (along a face [ox, oz, nx, nz] u runs along (-nz, nx): a front face u = -x, a back face u = x, a side face u = nx * z) // (the main block's exposed side corners)
  for (const c of [-10.5, -5.5, 0, 5.5, 10.5]) windowOn([0, MAIN.z0, 0, -1], c, PH + 2.2, 1.7, 6.6); for (const c of [-13, -8, -3, 3, 8, 13]) pilaster([0, MAIN.z0, 0, -1], c, PH + 1.0, ARCH);
  // ---- the wings: lower, set back, pilasters and tall windows on every face, a cornice and an attic parapet
  for (const s of [-1, 1]) { const x0 = s > 0 ? WING.x0 : -WING.x1, x1 = s > 0 ? WING.x1 : -WING.x0, xo = s > 0 ? x1 : x0; bx("stone", x0, PH, WING.z0, x1, WING.top, WING.z1, 0.84); solids.push([x0, WING.z0, x1, WING.z1]);
    band(x0, WING.z0, x1, WING.z1, WING.top - 0.6, WING.top - 0.45, 0.2); band(x0, WING.z0, x1, WING.z1, WING.top - 0.45, WING.top, 0.45); band(x0, WING.z0, x1, WING.z1, WING.top, WING.top + 0.8, 0.0); band(x0, WING.z0, x1, WING.z1, PH, PH + 1.0, 0.12);
    const front = [0, WING.z1, 0, 1], side = [xo, 0, s, 0], back = [0, WING.z0, 0, -1]; // (along each face: u runs with (-nz, nx))
    for (const u of [14.5, 18.5, 22.5]) pilaster(front, -(s * u), PH + 1.0, WING.top - 0.6);
    for (const c of [16.5, 20.5]) windowOn(front, -(s * c), PH + 1.8, 1.6, 4.6);
    for (const z of [-2.5, -6.5, -10.5, -14.5, -18.5, -21.5]) pilaster(side, s * z, PH + 1.0, WING.top - 0.6);
    for (const z of [-4.5, -8.5, -12.5, -16.5, -20]) windowOn(side, s * z, PH + 1.8, 1.6, 4.6);
    for (const c of [16.5, 20.5]) windowOn(back, s * c, PH + 1.8, 1.6, 4.6); }
  // ---- the clerestory over the great hall and its glass barrel vault (from the front, rising over the pediment)
  bx("stone", CLER.x0, EY - 0.6, CLER.z0, CLER.x1, CLER.top, CLER.z1, 0.86); band(CLER.x0, CLER.z0, CLER.x1, CLER.z1, CLER.top - 0.3, CLER.top, 0.3);
  for (const s of [-1, 1]) for (let z = -5; z >= -19; z -= 2.8) windowOn([s * CLER.x1, 0, s, 0], s * z, EY + 1.2, 1.3, 2.0);
  { const RX = 8, RY = 3.4, y0 = CLER.top, arc = (n) => { const p = []; for (let i = 0; i <= n; i++) { const a = PI * i / n; p.push([RX * Math.cos(a), y0 + RY * Math.sin(a)]); } return p; }, A = arc(40);
    const pos = [], idx = []; for (let i = 0; i < A.length; i++) for (const z of [CLER.z0, CLER.z1]) pos.push(A[i][0], A[i][1], z); for (let i = 0; i < A.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const gv = g.toNonIndexed(); gv.computeVertexNormals(); for (let i = 0; i < gv.attributes.normal.count; i++) { const x = gv.attributes.position.getX(i), y = gv.attributes.position.getY(i) - y0, l = Math.hypot(x / RX / RX, y / RY / RY); gv.attributes.normal.setXYZ(i, x / RX / RX / l, y / RY / RY / l, 0); } put("glass", gv, 1); // (smooth, outward)
    for (const z of [CLER.z0, CLER.z1]) { const sh = new THREE.Shape(); A.forEach(([x, y], i) => (i ? sh.lineTo(x, y - y0) : sh.moveTo(x, y - y0))); sh.closePath(); const e = new THREE.ShapeGeometry(sh); if (z === CLER.z0) e.rotateY(PI); e.translate(0, y0, z); put("glass", e, 1); } // (each end facing out)
    for (let z = CLER.z0; z <= CLER.z1 + 0.01; z += 2) { const curve = new THREE.CatmullRomCurve3(A.map(([x, y]) => V3(x, y + 0.03, z))); put("bronze", new THREE.TubeGeometry(curve, 60, 0.07, 6, false), 0.8); }
    for (let i = 4; i < A.length - 1; i += 4) { const [x, y] = A[i]; put("bronze", at(new THREE.CylinderGeometry(0.04, 0.04, CLER.z1 - CLER.z0, 6), x, y + 0.03, (CLER.z0 + CLER.z1) / 2, 0, PI / 2), 0.8); } }
  solids.push([MAIN.x0, MAIN.z0, MAIN.x1, -0.05]); // (the doors: E at one goes in, into the great hall, a place of its own: greathallgeo.js)

  // ---- carving: the frieze (a chase told in two halves: Pac-Man fleeing the four ghosts toward the dots; the energizer in the middle; then Pac-Man chasing them,
  // frightened), and the pediment (Pac-Man in the middle, dots to the left, ghosts to the right getting smaller into the corner); low relief in the same stone
  const relief = []; const ex = (sh, d = 0.08) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 18 });
  const pacS = (r, dir) => { const s = new THREE.Shape(), o = 0.62, a0 = dir > 0 ? o : PI + o, a1 = dir > 0 ? 2 * PI - o : 3 * PI - o; s.moveTo(0, 0); s.absarc(0, 0, r, a0, a1, false); s.closePath(); return s; };
  const ghostS = (w, h, look, scared) => { const s = new THREE.Shape(), r = w / 2, b = 0, f = h * 0.14; s.moveTo(-r, b); s.lineTo(-r, h - r); s.absarc(0, h - r, r, PI, 0, true); s.lineTo(r, b); for (let i = 1; i <= 6; i++) s.lineTo(r - w * i / 6, b + (i % 2 ? f : 0)); s.closePath();
    const ey = h - r * 1.0, eh = r * 0.42, ew = r * 0.3; if (!scared) for (const e of [-1, 1]) { const hl = new THREE.Path(); hl.absellipse(e * r * 0.4 + look * r * 0.08, ey, ew, eh, 0, 2 * PI, false); s.holes.push(hl); }
    else { for (const e of [-1, 1]) { const hl = new THREE.Path(), cx = e * r * 0.36, q = r * 0.12; hl.moveTo(cx - q, ey - q); hl.lineTo(cx + q, ey - q); hl.lineTo(cx + q, ey + q); hl.lineTo(cx - q, ey + q); hl.closePath(); s.holes.push(hl); }
      const m = new THREE.Path(), my = h * 0.3, mw = r * 0.7, t = r * 0.07; m.moveTo(-mw, my); for (let i = 1; i <= 6; i++) m.lineTo(-mw + 2 * mw * i / 6, my + (i % 2 ? t * 2 : 0)); m.lineTo(mw, my - t); for (let i = 5; i >= 0; i--) m.lineTo(-mw + 2 * mw * i / 6, my - t + (i % 2 ? t * 2 : 0)); m.closePath(); s.holes.push(m); } return s; };
  const dotS = (r) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, 2 * PI, false); return s; };
  const carve = (sh, x, y, z, d = 0.08) => relief.push(at(ex(sh, d), x, y, z));
  { const y = ARCH + 0.12, z = 4.3, h = 0.92; for (let x = -11.8; x <= -8.9; x += 0.55) carve(dotS(0.075), x, y + h / 2, z); carve(pacS(h / 2 - 0.02, -1), -7.9, y + h / 2, z); [-6.4, -5.1, -3.8, -2.5].forEach((x, i) => { carve(ghostS(0.82, h, -1, false), x, y, z); for (const e of [-1, 1]) carve(dotS(0.07), x + e * 0.164 - 0.08, y + h - 0.41, z, 0.1); void i; });
    carve(dotS(0.24), 0, y + h / 2, z, 0.1); for (const r2 of [0.34]) { const ring = dotS(r2); ring.holes.push((() => { const p = new THREE.Path(); p.absarc(0, 0, r2 - 0.04, 0, 2 * PI, true); return p; })()); carve(ring, 0, y + h / 2, z, 0.05); }
    carve(pacS(h / 2 - 0.02, 1), 2.4, y + h / 2, z); [3.9, 5.2, 6.5, 7.8].forEach((x) => carve(ghostS(0.82, h, 0, true), x, y, z)); for (let x = 9.0; x <= 11.9; x += 0.55) carve(dotS(0.075), x, y + h / 2, z); }
  { const z = 4.25, y0 = EY + 0.12; carve(pacS(1.15, -1), 0, y0 + 1.3, z, 0.14); [[-2.9, 0.2], [-4.6, 0.2], [-6.3, 0.2], [-8.4, 0.32]].forEach(([x, r2]) => carve(dotS(r2), x, y0 + 0.75 - (x < -8 ? 0.2 : 0), z, 0.12));
    [[2.8, 1.75], [5.0, 1.45], [7.2, 1.1], [9.0, 0.72]].forEach(([x, h]) => { carve(ghostS(h * 0.97, h, -1, false), x, y0, z, 0.12); for (const e of [-1, 1]) carve(dotS(h * 0.05), x + e * h * 0.97 / 2 * 0.4 - h * 0.97 / 2 * 0.12, y0 + h - h * 0.97 / 2, z, 0.14); }); }
  for (const g of relief) put("plain", g, (x, y, z, nx, ny) => (ny < -0.4 ? 0.7 : 0.98));

  // ---- the inscription, cut into the architrave's upper fascia: PAC-MAN MUSEUM (letters incised: dark with a lit lower lip)
  const canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  { const t = canvasTex(4096, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "600 104px Georgia, 'Times New Roman', serif"; x.letterSpacing = "38px"; x.fillStyle = "rgba(250,244,230,0.9)"; x.fillText("PAC-MAN MUSEUM", w / 2 + 4, h / 2 + 5); x.fillStyle = "rgba(60,54,44,0.92)"; x.fillText("PAC-MAN MUSEUM", w / 2, h / 2); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 0.69), hz(new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.05, roughness: 0.9, depthWrite: false }))); m.position.set(0, ARCH - 0.275, 4.405); G.add(m); }

  // ---- the bronze ghosts on their granite pedestals (where the Art Institute has its lions), names on bronze plaques; their eyes polished by visitors' hands
  const ghostBody = (R, H) => { const pos = [], idx = [], A = 64, Bn = 40, yc = H - R; for (let j = 0; j <= Bn; j++) for (let i = 0; i <= A; i++) { const a = 2 * PI * i / A, s = j / Bn, hem = 0.16 * R * (0.5 + 0.5 * Math.cos(8 * a)); let r, y; if (s < 0.6) { const q = s / 0.6; y = hem + (yc - hem) * q; r = R * (1 - 0.035 * (1 - q) - 0.02 * Math.sin(q * PI)); } else { const q = (s - 0.6) / 0.4 * PI / 2; y = yc + R * Math.sin(q); r = R * Math.cos(q); }
      pos.push(r * Math.cos(a), y, r * Math.sin(a)); if (i < A && j < Bn) { const p = j * (A + 1) + i, q2 = p + A + 1; idx.push(p, q2, p + 1, p + 1, q2, q2 + 1); } }
    const pa = []; for (let i = 0; i <= A; i++) { const a = 2 * PI * i / A, hem = 0.16 * R * (0.5 + 0.5 * Math.cos(8 * a)); pa.push(R * 0.965 * Math.cos(a), hem, R * 0.965 * Math.sin(a)); } const o = pos.length / 3; pos.push(...pa, 0, 0.02, 0); for (let i = 0; i < A; i++) idx.push(o + i, o + i + 1, o + A + 1); // (closed underneath)
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const ghostTex = (name, sub) => canvasTex(512, 200, (x, w, h) => { x.fillStyle = "#6d5534"; x.fillRect(0, 0, w, h); x.strokeStyle = "#c9a66b"; x.lineWidth = 8; x.strokeRect(14, 14, w - 28, h - 28); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#e7c98f"; x.font = "700 78px Georgia, serif"; x.letterSpacing = "10px"; x.fillText(name, w / 2, 86); x.font = "600 34px Georgia, serif"; x.letterSpacing = "6px"; x.fillText(sub, w / 2, 150); });
  const plaques = [];
  for (const [px, pz, name, sub, look] of GHOSTS) { const w = 2.3, d = 3.0, hp = 1.75;
    put("gran", bg(px - w / 2 - 0.15, -0.6, pz - d / 2 - 0.15, px + w / 2 + 0.15, 0.35, pz + d / 2 + 0.15), 0.9, 2.3); put("gran", bg(px - w / 2, 0.35, pz - d / 2, px + w / 2, hp, pz + d / 2), 0.95, 2.3); put("gran", bg(px - w / 2 - 0.12, hp, pz - d / 2 - 0.12, px + w / 2 + 0.12, hp + 0.22, pz + d / 2 + 0.12), 1, 2.3);
    solids.push([px - w / 2 - 0.15, pz - d / 2 - 0.15, px + w / 2 + 0.15, pz + d / 2 + 0.15]);
    const R = 0.98, H = 2.55, gy0 = hp + 0.22; /* (its whites polished bronze, its pupils the patina: real statues' eyes are cast, not painted) */ put("bronze", at(ghostBody(R, H), px, gy0, pz), (x, y, z, nx, ny) => { const a = Math.atan2(z - pz, x - px), u = (y - gy0) / H, streak = Math.pow(0.5 + 0.5 * Math.sin(a * 11 + Math.sin(a * 3) * 2), 3) * (0.3 + 0.7 * (1 - u)), green = Math.min(1, 0.55 * Math.max(ny, 0) ** 2 + 0.6 * streak * (0.35 + 0.65 * Math.max(0, 1 - Math.abs(ny))) + 0.5 * Math.max(0, 0.15 - u) / 0.15); return [1.0 - 0.45 * green, 1.0 + 0.55 * green, 0.92 + 0.6 * green]; }); put("bronze", bg(px - 0.8, gy0 - 0.06, pz - 0.8, px + 0.8, gy0 + 0.02, pz + 0.8), 1); // (the statue on a thin bronze base)
    const ey = gy0 + H - R * 1.02; for (const e of [-1, 1]) { const ex2 = px + e * R * 0.4, ez = pz + Math.sqrt(R * R - (R * 0.4) ** 2) * 0.93; const wb = new THREE.SphereGeometry(1, 24, 16); wb.scale(R * 0.27, R * 0.36, R * 0.16); put("polish", at(wb, ex2, ey, ez), 1);
      const pu = new THREE.SphereGeometry(1, 16, 12); pu.scale(R * 0.14, R * 0.14, R * 0.08); put("bronze", at(pu, ex2 + look * R * 0.1, ey - R * 0.04, ez + R * 0.11), 0.85); }
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.51), null); pl.position.set(px, 1.05, pz + d / 2 + 0.012); plaques.push([pl, ghostTex(name, sub)]); }

  // ---- banners between the columns (printed cloth on bronze rods), swaying a little in the wind
  const bannerTex = (kind) => canvasTex(480, 2048, (x, w, h) => { const C = { blue: "#14247a", red: "#8e1a1f", black: "#101114", gold: "#d7a21c" }; x.textAlign = "center"; x.textBaseline = "middle";
    const pac = (cx, cy, r, col = "#ffd21f") => { x.fillStyle = col; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, 0.62, 2 * PI - 0.62); x.closePath(); x.fill(); };
    const ghost = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, PI, 0); x.lineTo(cx + r, cy + r); for (let i = 1; i <= 6; i++) x.lineTo(cx + r - i * r / 3, cy + r - (i % 2 ? r * 0.28 : 0)); x.closePath(); x.fill(); for (const s of [-1, 1]) { x.fillStyle = "#fff"; x.beginPath(); x.ellipse(cx + s * r * 0.38, cy - r * 0.05, r * 0.22, r * 0.3, 0, 0, 2 * PI); x.fill(); x.fillStyle = "#1c2bd0"; x.beginPath(); x.arc(cx + s * r * 0.38 - r * 0.07, cy, r * 0.12, 0, 2 * PI); x.fill(); } };
    const text = (t, y, size, col, sp = 8) => { x.font = `900 ${size}px 'Arial Black', Impact, sans-serif`; x.letterSpacing = `${sp}px`; x.fillStyle = col; let s = size; while (x.measureText(t).width > w - 60 && s > 20) { s -= 4; x.font = `900 ${s}px 'Arial Black', Impact, sans-serif`; } x.fillText(t, w / 2, y); };
    if (kind === 0) { x.fillStyle = C.blue; x.fillRect(0, 0, w, h); pac(w / 2, 420, 150); for (let i = 0; i < 4; i++) { x.fillStyle = "#f6d8b8"; x.beginPath(); x.arc(w / 2, 650 + i * 70, 13, 0, 2 * PI); x.fill(); } text("PAC-MAN", 1040, 110, "#ffd21f", 4); text("MUSEUM", 1180, 100, "#ffffff", 6); x.fillStyle = "#ffd21f"; x.fillRect(80, 1290, w - 160, 6); text("NOW OPEN", 1400, 58, "#ffb8e6", 10); }
    if (kind === 1) { x.fillStyle = C.black; x.fillRect(0, 0, w, h); x.strokeStyle = "#2a3bff"; x.lineWidth = 10; x.lineJoin = "round"; const m = (pts) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
      m([[70, 200], [410, 200], [410, 700], [70, 700], [70, 200]]); m([[150, 280], [330, 280], [330, 360], [150, 360], [150, 280]]); m([[150, 440], [200, 440], [200, 620], [150, 620], [150, 440]]); m([[280, 440], [330, 440], [330, 620], [280, 620], [280, 440]]); x.fillStyle = "#f6d8b8"; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(110 + i * 52, 240, 7, 0, 2 * PI); x.fill(); x.beginPath(); x.arc(110 + i * 52, 660, 7, 0, 2 * PI); x.fill(); }
      text("THE", 900, 90, "#ffffff", 14); text("MAZE", 1040, 150, "#2a3bff", 6); text("LIFE-SIZE", 1220, 56, "#ffd21f", 8); text("WALK THE", 1300, 44, "#bdb8ae", 6); text("ORIGINAL", 1356, 44, "#bdb8ae", 6); }
    if (kind === 2) { x.fillStyle = C.red; x.fillRect(0, 0, w, h); ghost(w / 2, 400, 140, "#ff2a2a"); x.strokeStyle = "#ffd6d6"; x.lineWidth = 4; x.strokeRect(40, 40, w - 80, h - 80); text("BLINKY", 760, 66, "#ffffff", 8); text("PINKY", 850, 66, "#ffb8e6", 8); text("INKY", 940, 66, "#5ff0ff", 8); text("CLYDE", 1030, 66, "#ffb640", 8); x.fillStyle = "#ffd6d6"; x.fillRect(120, 1120, w - 240, 4); text("THE GHOSTS", 1230, 54, "#ffffff", 6); text("OF ARCADES", 1300, 54, "#ffffff", 6); text("PAST", 1370, 54, "#ffffff", 6); }
    if (kind === 3) { x.fillStyle = C.gold; x.fillRect(0, 0, w, h); x.fillStyle = "#1a1405"; x.font = "900 230px Georgia, serif"; x.letterSpacing = "0px"; x.save(); x.translate(w / 2, 760); x.rotate(-PI / 2); x.fillText("1980", 0, 0); x.restore(); pac(w / 2, 1330, 100, "#1a1405"); text("TORU", 1560, 60, "#1a1405", 10); text("IWATANI", 1640, 60, "#1a1405", 6); text("NAMCO", 1740, 46, "#3a2c0a", 10); }
    x.fillStyle = "rgba(0,0,0,0.25)"; x.fillRect(0, 0, w, 24); x.fillRect(0, h - 24, w, 24); });
  const banners = []; { const bm = [0, 1, 2, 3].map((k) => hz(new THREE.MeshStandardMaterial({ map: bannerTex(k), roughness: 0.85, side: THREE.DoubleSide }))), BH = 5.6, BW = 1.35, top = EY0 - 0.45;
    [[-9, 2], [-3, 0], [3, 1], [9, 3]].forEach(([x, k], i) => { const pv = new THREE.Group(); pv.position.set(x, top, COLZ); G.add(pv); const cl = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH, 1, 8), bm[k]); cl.position.y = -BH / 2 - 0.06; pv.add(cl);
      for (const yy of [-0.03, -BH - 0.09]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, BW + 0.16, 8), bronzeP); rod.rotation.z = PI / 2; rod.position.y = yy; pv.add(rod); } banners.push({ g: pv, ph: i * 1.7 });
      for (const s of [-1, 1]) put("bronze", at(new THREE.CylinderGeometry(0.008, 0.008, 0.45, 4), x + s * (BW / 2 - 0.05), top + 0.2, COLZ), 1); }); }

  // ---- lamp standards: on the cheek walls and at the plaza's front; frosted globes, lit from dusk to dawn
  const STAIR = { segs: [] };
  const lampAt = [[-10.7, PH + 0.66, SZ1 - 0.1, 3.0], [10.7, PH + 0.66, SZ1 - 0.1, 3.0], [-4.5, 0.05, PLAZA.z1 - 0.8, 3.8], [4.5, 0.05, PLAZA.z1 - 0.8, 3.8]], globes = [];
  for (const [x, y, z, h] of lampAt) { put("bronze", at(lathe([[0, 0], [0.22, 0], [0.22, 0.12], [0.14, 0.2], [0.12, 0.6], [0.07, 0.75], [0.055, h - 0.4], [0.09, h - 0.3], [0.11, h - 0.18], [0.07, h - 0.12], [0, h - 0.12]], 16), x, y, z), 1);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), globeM); gl.position.set(x, y + h + 0.1, z); G.add(gl); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd9a0, transparent: true, depthWrite: false, opacity: 0 })); sp.position.copy(gl.position); sp.scale.setScalar(1.4); G.add(sp); globes.push(sp); circles.push([x, z, 0.3]); }

  // ---- the plaza: limestone paving out to the plateau's edge, two planters of clipped box; a flagstone path down the hill to the jetty
  put("pave", bg(PLAZA.x0, -1.2, POD.z1 - 0.3, PLAZA.x1, 0.05, PLAZA.z1), (x, y, z, nx, ny) => (ny > 0.5 ? 0.97 : 0.8), 1.5);
  for (const s of [-1, 1]) { const x = s * 9.5, z = 15.5; bx("stone", x - 1.7, 0.05, z - 0.65, x + 1.7, 0.75, z + 0.65, 0.92); bx("stone", x - 1.8, 0.75, z - 0.75, x + 1.8, 0.85, z + 0.75, 0.97); solids.push([x - 1.8, z - 0.75, x + 1.8, z + 0.75]);
    const h2 = new THREE.BoxGeometry(3.2, 0.7, 1.1, 8, 3, 3), hp = h2.attributes.position; for (let i = 0; i < hp.count; i++) { const k = 1 - 0.07 * Math.max(0, Math.abs(hp.getX(i)) / 1.6 - 0.8) - 0.12 * Math.max(0, hp.getY(i) / 0.35 - 0.3); hp.setX(i, hp.getX(i) * k); hp.setZ(i, hp.getZ(i) * k); } h2.computeVertexNormals(); put("hedge", at(h2, x, 1.2, z), 1, 0.7); }
  { const l = Math.hypot(ISLE.x, ISLE.z), ux = -ISLE.x / l, uz = -ISLE.z / l; let s = 40; while (isleH(ISLE.x + ux * s, ISLE.z + uz * s) > SEA + 0.95 && s < 200) s += 0.25; // (where the jetty starts: the same search as the jetty's own)
    /* the stairs (the owner, 2026-12-11: tiered flights, not a ramp): risers 0.16, treads 0.36, a flight (5 to 12 steps) running on while the hill falls away under it, then a landing at least 1.4 m long; never below the ground, so the grass never covers a step, and where the hill falls faster than they do they stand on masonry; low cheek walls both sides */
    const gh = (b) => { const [wx, wz] = toW(0, b); return Math.max(X.sandH(wx, wz), isleH(wx, wz)) - TOP; }, RISE = 0.16, RUN = 0.36, b0 = PLAZA.z1 - 0.3, b1 = s - 0.6, hw = 1.3, segs = []; let y = 0.05, b = b0, land = b0;
    const below = (y2, c0, c1) => { for (let c = c0; c <= c1 + 1e-6; c += 0.06) if (gh(c) > y2 - 0.03) return false; return true; };
    while (b < b1 - 0.01) { if (b - land >= 1.4 && b + 12 * RUN < b1 && [1, 2, 3, 4, 5].every((k) => below(y - k * RISE, b + (k - 1) * RUN, b + k * RUN))) { segs.push([land, b, y]); let k = 0; while (k < 12 && b + RUN < b1 && below(y - RISE, b, b + RUN)) { y -= RISE; segs.push([b, b + RUN, y]); b += RUN; k++; } segs.pop(); land = b - RUN; continue; } b += 0.06; }
    { const deck = SEA + 1.15 - TOP, n = Math.max(1, Math.round((y - deck) / RISE)), e = b1 - n * RUN, down = (y - deck) / n; segs.push([land, e, y]); for (let k = 1; k <= n; k++) segs.push([e + (k - 1) * RUN, k === n ? s : e + k * RUN, (y -= down)]); } /* (and down to the jetty: the last tread level with its planks and right up against them. They stopped 0.6 m short of it, lower, the water between: "The pier and museum steps don't quite meet at the bottom", the owner, 2026-12-30) */ STAIR.segs = segs; STAIR.hw = hw; STAIR.b0 = b0; STAIR.b1 = s;
    for (const [c0, c1, yy] of segs) { let lo = yy; for (let c = c0; c <= c1; c += 0.2) lo = Math.min(lo, gh(c)); lo = Math.min(lo, gh(c1)) - 0.5; const flight = c1 - c0 < RUN + 0.01;
      put("pave", bg(-hw, lo, c0, hw, yy - 0.05, c1), (x2, y2, z2, nx, ny, nz) => (ny > 0.5 ? 0.95 : nz > 0.5 ? 0.72 : 0.8), 1.5); put("pave", bg(-hw, yy - 0.05, c0, hw, yy, c1 + (flight || c1 < b1 - 0.01 ? 0.03 : 0)), (x2, y2, z2, nx, ny, nz) => (ny > 0.5 ? 0.97 : 0.85), 1.5); // (the body, the tread with a little nosing)
} /* the cheek walls: flat along a landing, sloping with a flight (the line of its nosings), a coping on top */
    const slab = (a0, a1, lo, c0, c1, t0, t1) => { const g = bg(a0, lo, c0, a1, 1, c1), q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) > 0.5) q.setY(i, t0 + (t1 - t0) * (q.getZ(i) - c0) / (c1 - c0)); g.computeVertexNormals(); return g; }, cope = (a0, a1, c0, c1, t0, t1) => { const g = bg(a0, -0.12, c0, a1, 0, c1), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + t0 + (t1 - t0) * (q.getZ(i) - c0) / (c1 - c0)); g.computeVertexNormals(); return g; }, runs = [];
    for (let i = 0; i < segs.length;) { const [c0, c1, yy] = segs[i]; if (c1 - c0 > RUN + 0.01) { runs.push([c0, c1, yy + 0.42, yy + 0.42]); i++; continue; } let j = i; while (j + 1 < segs.length && segs[j + 1][1] - segs[j + 1][0] < RUN + 0.01) j++; runs.push([c0, segs[j][1], yy + RISE + 0.42, segs[j][2] + 0.42]); i = j + 1; }
    for (const [c0, c1, t0, t1] of runs) { let lo = 1e9; for (let c = c0; c <= c1; c += 0.2) lo = Math.min(lo, gh(c)); lo = Math.min(lo, gh(c1), t1 - 0.42) - 0.5; const r0 = Math.max(t0, gh(c0) + 0.12), r1 = Math.max(t1, gh(c1) + 0.12);
      for (const sd of [-1, 1]) { const a0 = sd < 0 ? -hw - 0.3 : hw, a1 = a0 + 0.3; put("stone", slab(a0, a1, lo, c0, c1, r0 - 0.06, r1 - 0.06), 0.86, 1.5); put("stone", cope(a0 - 0.03, a1 + 0.03, c0, c1, r0, r1), (x2, y2, z2, nx, ny) => (ny > 0.5 ? 0.98 : 0.84), 1.5); } } }

  // ---- materials: limestone (marble_01, whitened), plain carved stone, granite, bronze (dark, with a green-brown patina), polished bronze, dark glass
  const ld = new THREE.TextureLoader(), tex = (u, srgb) => { const t = ld.load(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const stoneC = tex(STONE_C, true), stoneN = tex(STONE_N), stoneR = tex(STONE_R), granC = tex(GRAN_C, true), granN = tex(GRAN_N);
  const flood = { value: 0 }; // floodlights at night: warm light washing up the stone from fixtures at its foot (the front faces, the colonnade, the steps' cheeks)
  const floodlit = (m) => { const prev = m.onBeforeCompile; m.onBeforeCompile = (sh) => { prev(sh); sh.uniforms.uFlood = flood; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLP; varying vec3 vLN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLP = position; vLN = normal;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#ifdef USE_MAP\n{ vec4 tc = texture2D(map, vMapUv); float l = dot(tc.rgb, vec3(0.3, 0.5, 0.2)); tc.rgb = mix(vec3(l), tc.rgb, 0.45); tc.rgb = mix(vec3(0.42), tc.rgb, 0.6); diffuseColor *= tc; }\n#endif").replace("#include <common>", "#include <common>\nuniform float uFlood; varying vec3 vLP; varying vec3 vLN;").replace("#include <opaque_fragment>", `{ float up = vLP.y - ${PH.toFixed(2)}, f = exp(-max(up, 0.) / 7.) * (0.35 + 0.65 * max(vLN.z, 0.)) * smoothstep(-0.5, 2.5, vLP.z + 0.5) * (1. - smoothstep(13., 16., abs(vLP.x)));
        f += 0.5 * exp(-max(vLP.y - ${(EY - 4).toFixed(2)}, 0.) / 2.5) * smoothstep(${(EY - 5.5).toFixed(2)}, ${(EY - 3).toFixed(2)}, vLP.y) * max(vLN.z, 0.) * step(${EY0.toFixed(2)}, vLP.y); // (and the entablature and pediment, lit from the portico's top)
        outgoingLight += diffuseColor.rgb * vec3(1.0, 0.82, 0.6) * uFlood * f * 0.55; }\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => "hz-flood"; return m; };
  const M = {
    stone: floodlit(hz(new THREE.MeshStandardMaterial({ map: stoneC, normalMap: stoneN, roughnessMap: stoneR, color: new THREE.Color(1.78, 1.74, 1.66), vertexColors: true, roughness: 1, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 0.9 }))),
    pave: floodlit(hz(new THREE.MeshStandardMaterial({ map: stoneC, normalMap: stoneN, roughnessMap: stoneR, color: new THREE.Color(1.5, 1.46, 1.38), vertexColors: true, roughness: 1, envMapIntensity: 0.9 }))),
    plain: floodlit(hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.86, 0.82, 0.73), vertexColors: true, roughness: 0.82, envMapIntensity: 0.9 }))),
    gran: hz(new THREE.MeshStandardMaterial({ map: granC, normalMap: granN, color: new THREE.Color(0.75, 0.74, 0.76), vertexColors: true, roughness: 0.45, envMapIntensity: 1.0 })),
    bronze: bronzeV, polish: hz(new THREE.MeshStandardMaterial({ color: 0xc8975a, vertexColors: true, metalness: 1, roughness: 0.28, envMapIntensity: 1.2 })),
    dark: hz(new THREE.MeshStandardMaterial({ color: 0x0b0a09, vertexColors: true, roughness: 0.9 })), glass: hz(new THREE.MeshStandardMaterial({ color: 0x23323a, vertexColors: true, metalness: 0.9, roughness: 0.07, envMapIntensity: 1.4, side: THREE.DoubleSide })),
    roof: hz(new THREE.MeshStandardMaterial({ color: 0x5c6468, vertexColors: true, metalness: 0.3, roughness: 0.65 })), hedge: hz(new THREE.MeshStandardMaterial({ color: 0x2b4a1c, vertexColors: true, roughness: 0.95 })) };
  for (const k of Object.keys(B)) if (B[k].length && M[k]) { const g = mergeGeometries(B[k]); g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, M[k]); G.add(mesh); if (k === "pave") mesh.material.polygonOffset = true, mesh.material.polygonOffsetFactor = -1, mesh.material.polygonOffsetUnits = -2; }
  views.forEach(([x, y, z, w, h], i) => { const t = ld.load([VIEW0, VIEW1, VIEW2][i]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.8, 0.75, 0.66) })); m.position.set(x, y + h / 2, z); G.add(m); }); // (through each open door, the great hall: pictures of it, taken from where you'd stand: scripts/hall-views.mjs; retake them when the hall changes)
  for (const [pl, t] of plaques) { pl.material = hz(new THREE.MeshStandardMaterial({ map: t, metalness: 0.85, roughness: 0.4 })); G.add(pl); }

  // ---- walking: the podium only by its steps (its edges and balustrade a band you can't cross), the columns, the walls, the pedestals, planters, lamps
  const R = 0.26, inPod = (a, b, m) => a > POD.x0 - m && a < POD.x1 + m && b > POD.z0 - m && b < POD.z1 + m, onSteps = (a, b) => a > STEPS.x0 + R && a < STEPS.x1 - R && b > POD.z1 - 0.6 && b < SZ1 + R; /* (right through the edge's band, 0.55 deep: stopping short of its inside left an invisible wall on the top step) */
  const onStair = (a, b) => b > STAIR.b0 + 0.2 && b < STAIR.b1 && Math.abs(a) < STAIR.hw + 0.3, stairY = (b) => { for (const [c0, c1, y] of STAIR.segs) if (b >= c0 && b < c1) return y; return STAIR.segs.at(-1)[2]; };
  function walk(x, z) { const dx = x - SITE.x, dz = z - SITE.z, a = dx * SITE.fz - dz * SITE.fx, b = dx * SITE.fx + dz * SITE.fz; if (onStair(a, b) && b > PLAZA.z1) return Math.abs(a) < STAIR.hw - R; /* (the stairs: between their cheek walls, on and off only at the ends) */ if (Math.abs(a) > 34 || b > 34 || b < -34) return null;
    if (b < 0.35 && b > -1.9 && doors.some(([c, w]) => Math.abs(a - c) < w / 2 - 0.2 - R)) return true; // (through an open door)
    for (const q of solids) if (a > q[0] - R && a < q[2] + R && b > q[1] - R && b < q[3] + R) return false; for (const [cx, cz, r] of circles) if (Math.hypot(a - cx, b - cz) < r + R) return false;
    if (inPod(a, b, R) && !inPod(a, b, -0.55) && !onSteps(a, b)) return false; // (the edge: the balustrade inside it, the steps the only way up)
    if (inPod(a, b, -0.55) && (a < MAIN.x0 - 0.2 || a > MAIN.x1 + 0.2) && b > WING.z1 - 0.3) return false; // (the terrace in front of the wings: walled off by the balustrade's return; only the portico)
    return Math.abs(a) < 30 && b < 30 && b > -32 ? true : null; }
  function floor(x, z) { const dx = x - SITE.x, dz = z - SITE.z, a = dx * SITE.fz - dz * SITE.fx, b = dx * SITE.fx + dz * SITE.fz;
    if (inPod(a, b, 0)) return TOP + PH; if (a > STEPS.x0 && a < STEPS.x1 && b >= POD.z1 && b < SZ1) return TOP + PH * Math.ceil(STEPS.n * (SZ1 - b) / (SZ1 - POD.z1) - 1e-6) / STEPS.n;
    if (a > PLAZA.x0 && a < PLAZA.x1 && b >= POD.z1 && b < PLAZA.z1) return TOP + 0.05; if (onStair(a, b)) return TOP + stairY(b); return null; }
  let T = 0;
  function frame(dt) { T += dt; const d = X.day ? X.day() : { lamps: 0, night: 0 }; flood.value = d.lamps * (0.45 + 0.55 * d.night); globeM.emissiveIntensity = 0.1 + 2.6 * d.lamps; for (const s of globes) { s.material.opacity = d.lamps * 0.55; s.scale.setScalar(1.1 + 0.5 * d.night); }
    for (const b of banners) b.g.rotation.x = 0.035 * Math.sin(T * 0.9 + b.ph) + 0.02 * Math.sin(T * 2.3 + b.ph * 2) - 0.02; }
  const q = typeof location !== "undefined" ? new URLSearchParams(location.search).get("at") : null, [qa, qb, qy, qp] = q ? q.split(",").map(Number) : [0, PLAZA.z1 - 2.5, 0, 0.1], [sx, sz] = toW(qa, qb);
  const doorAt = (x, z, yaw) => { const dx = x - SITE.x, dz = z - SITE.z, a = dx * SITE.fz - dz * SITE.fx, b = dx * SITE.fx + dz * SITE.fz; if (b < -2 || b > 4.6 || Math.cos(yaw - Math.atan2(-SITE.fz, -SITE.fx)) < 0.4) return -1; return doors.findIndex(([dx2, w]) => Math.abs(a - dx2) < w / 2 + 1); };
  const round = (x, z, yaw, dt) => { const dx = x - SITE.x, dz = z - SITE.z, a = dx * SITE.fz - dz * SITE.fx, b = dx * SITE.fx + dz * SITE.fz, hx = Math.cos(yaw), hz2 = Math.sin(yaw), ha = hx * SITE.fz - hz2 * SITE.fx, hb = hx * SITE.fx + hz2 * SITE.fz;
    for (const [cx, cz, r] of circles) { const u = a - cx, v = b - cz, d = Math.hypot(u, v); if (d > r + R + 0.08 || d < 1e-3) continue; const n = [u / d, v / d], into = -(ha * n[0] + hb * n[1]); if (into < 0.02) return null; const to = doors.reduce((m, [c]) => (Math.abs(c - cx) < Math.abs(m - cx) ? c : m), 99) - cx, side = into > 0.8 && cz === COLZ ? (-n[1] * to >= 0 ? 1 : -1) /* (head on: the side its door is on) */ : ha * -n[1] + hb * n[0] >= 0 ? 1 : -1, t = [-n[1] * side, n[0] * side], q = r + R + 0.03, m = 1.7 * dt, e = [cx + n[0] * q + t[0] * m, cz + n[1] * q + t[1] * m]; return toW(e[0], e[1]); } return null; }; // (walking straight into a column: round it, not stuck on it)
  const through = (x, z) => { const dx = x - SITE.x, dz = z - SITE.z, a = dx * SITE.fz - dz * SITE.fx, b = dx * SITE.fx + dz * SITE.fz; return b < -0.9 && b > -2.5 ? doors.findIndex(([c, w]) => Math.abs(a - c) < w / 2) : -1; }, faceIn = Math.atan2(-SITE.fz, -SITE.fx); // (walked in through one: its number) // (on the portico, facing one of the doors, close: E goes in)
  const doorSpot = (a) => { const [x, z] = toW(a, 1.5); return { x, z, yaw: Math.atan2(SITE.fz, SITE.fx), y: TOP + PH }; }; // (just outside a door, facing the steps: coming out)
  return { doorAt, through, round, faceIn, doorSpot, doors: doors.map(([x]) => x), walk, floor, frame, group: G, top: TOP, start: { x: sx, z: sz, yaw: Math.atan2(-SITE.fz, -SITE.fx) + (qy || 0), pitch: qp ?? 0.1 } }; // (start: on the plaza, facing the steps; &at=across,toward-the-front,turn,pitch in the site's frame, for close-ups)
}
