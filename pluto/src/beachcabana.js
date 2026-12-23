// A cabana on the beach (the owner, 2026-12-10: "let's also add a cabana"): a low teak platform, four posts, a peaked canvas canopy in cream and terracotta
// stripes with a scalloped valance, sheer white curtains tied back at the corners and drawn across the back, all moving on the breeze; inside a daybed
// heaped with cushions and a side table with a martini and a hurricane lantern; two teak loungers on the sand in front. E lies down on any of them.
// Built in its own frame (local x across, local z out to sea), placed at CAB in the beach's coordinates. Deterministic shapes.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CAB } from "./beachboat.js";
import { dressCabana } from "./beachcabana2.js";
const PI = Math.PI;
const PH = 0.18, HALF = 2.2, POST = 1.95, TOP = 3.85, APEX = 4.95; /* (a meter taller since 2026-12-11: the big game on the sand is seen whole from the daybed, under the valance) */ // (the platform's top, its half-size, where the posts stand, the eaves, the peak)
function stripes() { const c = document.createElement("canvas"); c.width = 512; c.height = 64; const x = c.getContext("2d"); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "#b4492f" : "#efe4cc"; x.fillRect(i * 64, 0, 64, 64); }
  const d = x.getImageData(0, 0, 512, 64); for (let i = 0; i < d.data.length; i += 4) { const p = i / 4, u = p % 512, v = Math.floor(p / 512), n = ((u % 2) ^ (v % 2)) * 10 - 5 + ((u * 7 + v * 13) % 11) - 5; for (let k = 0; k < 3; k++) d.data[i + k] = Math.max(0, Math.min(255, d.data[i + k] + n)); } x.putImageData(d, 0, 0); // (a canvas weave)
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function makeCabana(root, X) { // X: hz, sandH, U, time
  const { hz } = X, yaw = Math.atan2(CAB.fx, CAB.fz), c = Math.cos(yaw), s = Math.sin(yaw), G = new THREE.Group(), y0 = X.sandH(CAB.x, CAB.z) + 0.06; G.position.set(CAB.x, y0, CAB.z); G.rotation.y = yaw; root.add(G); const old = new THREE.Group(); let into = old; G.add(old); /* (old: what the one made in Blender replaces: beachcabana2.js) */
  const toL = (x, z) => { const dx = x - CAB.x, dz = z - CAB.z; return [dx * c - dz * s, dx * s + dz * c]; }, toW = (u, w) => [CAB.x + u * c + w * s, CAB.z - u * s + w * c]; // (local x = (cos, -sin), local z = (sin, cos): three's rotation.y)
  const teak = hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.5, 0.33, 0.2), roughness: 0.7 })), teakD = hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.38, 0.24, 0.14), roughness: 0.75 }));
  const linen = hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.93, 0.9, 0.84), roughness: 0.92 })), canvasT = stripes();
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); into.add(m); return m; };
  // the platform: boards across, a fascia round it, a step at the front
  for (let i = 0; i < 29; i++) { const z = -HALF + 0.08 + i * 0.152; add(new THREE.BoxGeometry(HALF * 2, 0.04, 0.14), (i % 3 ? teak : teakD), 0, PH - 0.02, z); }
  for (const [w, d, x, z] of [[HALF * 2 + 0.06, 0.04, 0, HALF], [HALF * 2 + 0.06, 0.04, 0, -HALF], [0.04, HALF * 2, HALF, 0], [0.04, HALF * 2, -HALF, 0]]) add(new THREE.BoxGeometry(w, PH + 0.3, d), teakD, x, (PH - 0.3) / 2, z);
  add(new THREE.BoxGeometry(1.6, 0.08, 0.36), teak, 0, 0.04, HALF + 0.2);
  // posts, the beams round the top
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { add(new THREE.BoxGeometry(0.13, TOP - PH + 0.1, 0.13), teak, sx * POST, (TOP + PH) / 2, sz * POST); add(new THREE.BoxGeometry(0.17, 0.1, 0.17), teakD, sx * POST, PH + 0.05, sz * POST); }
  for (const [w, d, x, z] of [[POST * 2 + 0.2, 0.1, 0, POST], [POST * 2 + 0.2, 0.1, 0, -POST], [0.1, POST * 2 + 0.2, POST, 0], [0.1, POST * 2 + 0.2, -POST, 0]]) add(new THREE.BoxGeometry(w, 0.14, d), teak, x, TOP, z);
  // the canopy: four triangles of striped canvas sagging between the eaves and the peak, a finial; the valance under its edge
  const E = POST + 0.32, eave = TOP + 0.06, flutter = [];
  const roofM = hz(new THREE.MeshStandardMaterial({ map: canvasT, roughness: 0.85, side: THREE.DoubleSide }));
  const corners = [[-E, -E], [E, -E], [E, E], [-E, E]];
  for (let f = 0; f < 4; f++) { const [ax, az] = corners[f], [bx, bz] = corners[(f + 1) % 4], NS = 14, NT = 9, P = [], UV = [], I = [];
    const nx = (az + bz) / 2, nz = -(ax + bx) / 2, nl = Math.hypot(nx, nz); // (inward, under the face: the sag pulls toward the middle and down)
    for (let j = 0; j <= NT; j++) for (let i = 0; i <= NS; i++) { const u = i / NS, t = j / NT, x = (ax + (bx - ax) * u) * (1 - t), z = (az + (bz - az) * u) * (1 - t), y = eave + (APEX - eave) * t, sag = 0.1 * Math.sin(PI * u) * Math.sin(PI * Math.min(1, t * 1.1)); P.push(x - (nx / nl) * sag * 0.3, y - sag, z - (nz / nl) * sag * 0.3); UV.push(u * 3, t); }
    for (let j = 0; j < NT; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + NS + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); const m = add(g, roofM, 0, 0, 0);
    flutter.push({ g, base: Float32Array.from(P), amp: (i, P0) => { const u = (i % (NS + 1)) / NS, t = Math.floor(i / (NS + 1)) / NT; void P0; return Math.sin(PI * u) * Math.sin(PI * t) * 0.025; }, dir: [nx / nl, 0.6, nz / nl], ph: f * 1.7 }); void m;
    // the valance: hanging from this edge, scalloped, a little outside it
    const VN = 48, VP = [], VUV = [], VI = [], ex = (ax + bx) / 2, ez = (az + bz) / 2, ol = Math.hypot(ex, ez), ox = ex / ol * 0.02, oz = ez / ol * 0.02;
    for (let i = 0; i <= VN; i++) { const u = i / VN, x = ax + (bx - ax) * u + ox, z = az + (bz - az) * u + oz, q = (u * 7) % 1, drop = 0.2 + 0.11 * Math.sin(PI * q); VP.push(x, eave + 0.01, z, x, eave - drop, z); VUV.push(u * 7 / 8 * 3, 0, u * 7 / 8 * 3, 1); }
    for (let i = 0; i < VN; i++) { const a = i * 2; VI.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const vg = new THREE.BufferGeometry(); vg.setAttribute("position", new THREE.Float32BufferAttribute(VP, 3)); vg.setAttribute("uv", new THREE.Float32BufferAttribute(VUV, 2)); vg.setIndex(VI); vg.computeVertexNormals(); add(vg, roofM, 0, 0, 0);
    flutter.push({ g: vg, base: Float32Array.from(VP), amp: (i) => (i % 2 ? 0.07 : 0), dir: [ex / ol, 0.15, ez / ol], ph: f * 2.3 + 0.5, fast: true }); }
  { const fin = add(new THREE.SphereGeometry(0.07, 12, 8), teakD, 0, APEX + 0.05, 0); void fin; }
  // sheer curtains: gathered drapes tied back at the posts (front posts both faces, back posts their sides), a full curtain across the back
  const sheer = hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.97, 0.95, 0.9), roughness: 0.9, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  const backM = hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.97, 0.95, 0.9), roughness: 0.9, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false }));
  const ties = [], ropeM = hz(new THREE.MeshStandardMaterial({ color: 0xcdb98e, roughness: 0.9 }));
  function drape(px, pz, ax, az, width, tied) { // from the post (px, pz) along (ax, az) toward the middle; the out-of-plane way is (az, -ax) or its opposite, chosen to face out
    const NC = 14, NR = 18, H = TOP - 0.06 - PH - 0.03, P = [], I = [], on = [-az, ax], tieR = 0.52;
    for (let j = 0; j <= NR; j++) for (let i = 0; i <= NC; i++) { const cU = i / NC, r = j / NR, g = tied ? (r < tieR ? 1 - (1 - 0.1) * Math.pow(r / tieR, 0.8) : 0.1 + 0.32 * Math.pow((r - tieR) / (1 - tieR), 1.3)) : 1, d = cU * width * g, pl = 0.045 * Math.sin(cU * PI * 9) * (0.3 + 0.7 * g) + 0.01;
      P.push(px + ax * d + on[0] * pl, TOP - 0.06 - r * H, pz + az * d + on[1] * pl); }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NC; i++) { const a = j * (NC + 1) + i, b = a + NC + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = add(g, tied ? sheer : backM, 0, 0, 0); m.renderOrder = 8;
    flutter.push({ g, base: Float32Array.from(P), amp: (i) => { const cU = (i % (NC + 1)) / NC, r = Math.floor(i / (NC + 1)) / NR; return tied ? cU * (r > tieR ? (r - tieR) * 0.35 : (tieR - r) * 0.12) + 0.01 * r : (0.04 + 0.16 * Math.sin(PI * cU)) * Math.pow(r, 1.2); }, dir: tied ? [0.24, 0, -0.97] : [0, 0, -1], ph: px * 1.3 + pz * 0.7 + (tied ? 0 : 2), curtain: true });
    if (tied) { const ty = TOP - 0.06 - tieR * H; const t = add(new THREE.TorusGeometry(0.06, 0.012, 6, 14), ropeM, px + ax * width * 0.06, ty, pz + az * width * 0.06, PI / 2, 0, 0); ties.push(t); } }
  for (const sx of [-1, 1]) { drape(sx * (POST - 0.08), POST + 0.03, -sx, 0, 0.95, true); drape(sx * (POST + 0.03), POST - 0.08, 0, -1, 0.95, true); drape(sx * (POST + 0.03), -POST + 0.08, 0, 1, 0.8, true); }
  drape(-POST + 0.08, -POST - 0.05, 1, 0, POST - 0.08, false); drape(POST - 0.08, -POST - 0.05, -1, 0, POST - 0.08, false); // (the back: two panels meeting in the middle)
  // the daybed: a teak frame, a thick mattress, cushions in the canopy's colours and the sea's, a rolled towel
  const dbW = 2.1, dbD = 1.45, dbZ = -POST + 0.5 + dbD / 2, dbY = PH + 0.32;
  add(new THREE.BoxGeometry(dbW + 0.1, 0.3, dbD + 0.1), teakD, 0, PH + 0.15, dbZ); add(new RoundedBoxGeometry(dbW, 0.2, dbD, 3, 0.06), linen, 0, dbY + 0.1, dbZ);
  const cushion = (col, w, h, x, y, z, rx, ry = 0) => add(new RoundedBoxGeometry(w, h, 0.2, 4, 0.09), hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(...col), roughness: 0.85 })), x, y, z, rx, ry);
  cushion([0.7, 0.28, 0.18], 0.66, 0.6, -0.68, dbY + 0.48, dbZ - dbD / 2 + 0.2, -0.32, 0.06); cushion([0.92, 0.88, 0.8], 0.66, 0.6, 0, dbY + 0.48, dbZ - dbD / 2 + 0.2, -0.3); cushion([0.16, 0.42, 0.45], 0.66, 0.6, 0.68, dbY + 0.48, dbZ - dbD / 2 + 0.2, -0.33, -0.05);
  cushion([0.86, 0.7, 0.42], 0.42, 0.36, -0.42, dbY + 0.36, dbZ - dbD / 2 + 0.45, -0.45, 0.3); cushion([0.7, 0.28, 0.18], 0.42, 0.36, 0.5, dbY + 0.36, dbZ - dbD / 2 + 0.45, -0.5, -0.25);
  { const towel = add(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 14), hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.16, 0.42, 0.45), roughness: 0.95 })), 0.7, dbY + 0.29, dbZ + dbD / 2 - 0.2, 0, 0, PI / 2); void towel; }
  // the side table: a martini (Elroy's drink) and a hurricane lantern, its candle flickering
  const tb = [1.45, -0.75]; add(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 24), teak, tb[0], PH + 0.55, tb[1]); add(new THREE.CylinderGeometry(0.04, 0.05, 0.52, 10), teakD, tb[0], PH + 0.28, tb[1]); add(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 20), teakD, tb[0], PH + 0.02, tb[1]);
  into = G; const glassM = hz(new THREE.MeshStandardMaterial({ color: 0xdfeff2, roughness: 0.05, transparent: true, opacity: 0.35, envMapIntensity: 2, side: THREE.DoubleSide, depthWrite: false }));
  { const g = new THREE.LatheGeometry([[0.004, 0], [0.035, 0.003], [0.004, 0.008], [0.004, 0.09], [0.06, 0.15], [0.062, 0.152]].map(([r, y]) => new THREE.Vector2(r, y)), 24), m = add(g, glassM, tb[0] - 0.08, PH + 0.57, tb[1] + 0.06); m.renderOrder = 9;
    const drink = add(new THREE.ConeGeometry(0.052, 0.05, 20, 1, true), hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.85, 0.82, 0.6), roughness: 0.1, transparent: true, opacity: 0.6, depthWrite: false })), tb[0] - 0.08, PH + 0.57 + 0.115, tb[1] + 0.06, PI); drink.renderOrder = 8;
    add(new THREE.SphereGeometry(0.012, 10, 8), hz(new THREE.MeshStandardMaterial({ color: 0x5a7a20, roughness: 0.5 })), tb[0] - 0.08, PH + 0.57 + 0.12, tb[1] + 0.06); add(new THREE.CylinderGeometry(0.002, 0.002, 0.1, 4), teak, tb[0] - 0.075, PH + 0.57 + 0.14, tb[1] + 0.06, 0, 0, 0.4); }
  const flame = new THREE.Group(); { const lx = tb[0] + 0.1, lz = tb[1] - 0.08; add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16), teakD, lx, PH + 0.58, lz); const gl = add(new THREE.LatheGeometry([[0.05, 0], [0.075, 0.08], [0.07, 0.16], [0.045, 0.24], [0.05, 0.26]].map(([r, y]) => new THREE.Vector2(r, y)), 20), glassM, lx, PH + 0.59, lz); gl.renderOrder = 9;
    add(new THREE.CylinderGeometry(0.025, 0.025, 0.07, 10), linen, lx, PH + 0.625, lz); flame.position.set(lx, PH + 0.685, lz); G.add(flame);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.8, 0.6), toneMapped: false })); f.scale.y = 2; flame.add(f);
    const tx = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,200,120,1)"); g.addColorStop(0.35, "rgba(255,140,50,0.3)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 })); sp.scale.setScalar(0.5); flame.add(sp); flame.glow = sp;
    const L = new THREE.PointLight(new THREE.Color(1, 0.6, 0.28), 0.9, 4.5, 1.8); L.position.y = 0.05; flame.add(L); flame.light = L; }
  // two teak loungers on the sand in front, backs raised toward the cabana, a towel on each
  const loungers = [[-0.8, 3.6, [0.7, 0.28, 0.18]], [0.8, 3.6, [0.16, 0.42, 0.45]]];
  for (const [lx, lz, col] of loungers) { const [wx, wz] = toW(lx, lz), gy = X.sandH(wx, wz) - y0, L = new THREE.Group(); L.position.set(lx, gy, lz); old.add(L);
    for (let i = 0; i < 9; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.09), teak); sl.position.set(0, 0.34, 0.12 + i * 0.11); L.add(sl); } // the seat's slats (toward the sea)
    const back = new THREE.Group(); back.position.set(0, 0.36, 0.08); back.rotation.x = 0.85; L.add(back); for (let i = 0; i < 6; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.09), teak); sl.position.set(0, 0, -0.06 - i * 0.11); back.add(sl); }
    for (const sx of [-0.32, 0.32]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 1.95), teakD); rail.position.set(sx, 0.3, 0.45); L.add(rail); for (const z of [-0.4, 1.3]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), teakD); leg.position.set(sx, 0.13, z); L.add(leg); } }
    { const tw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.9), hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(...col), roughness: 0.95 }))); tw.position.set(0, 0.37, 0.7); L.add(tw); const tw2 = tw.clone(); tw2.scale.z = 0.62; tw2.position.set(0, 0.015, -0.27); back.add(tw2); } }
  // seats (in the beach's coordinates): the daybed, the loungers; facing the sea
  const to = (x, z) => Math.atan2(X.panel.z - z, X.panel.x - x), seats = []; /* (turned to the game, looking up at it a little) */
  { const [x, z] = toW(0, dbZ - 0.05); seats.push([x, z, to(x, z), y0 + dbY + 0.72, 0.25, "lie"]); }
  for (const [lx, lz] of loungers) { const [x, z] = toW(lx, lz + 0.35); seats.push([x, z, to(x, z), X.sandH(x, z) + 0.95, 0.3, "lie"]); }
  // walking: up onto the platform (its floor), never through the posts, the bed, the table or the back curtain; round the loungers
  const R = 0.26;
  function walk(x, z) { const [u, w] = toL(x, z); for (const [lx, lz] of loungers) if (Math.abs(u - lx) < 0.36 + R && w > lz - 0.5 - R && w < lz + 1.4 + R) return false;
    if (Math.abs(u) > HALF + R || Math.abs(w) > HALF + R) return null; if (w < -POST + 0.1) return false;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (Math.hypot(u - sx * POST, w - sz * POST) < 0.1 + R) return false;
    if (Math.abs(u) < dbW / 2 + 0.05 + R && w < dbZ + dbD / 2 + 0.05 + R) return false; if (Math.hypot(u - tb[0], w - tb[1]) < 0.28 + R) return false; return true; }
  function floor(x, z) { const [u, w] = toL(x, z); return Math.abs(u) <= HALF + 0.05 && Math.abs(w) <= HALF + 0.05 ? y0 + PH : Math.abs(u) < 0.8 && w > HALF && w < HALF + 0.4 ? y0 + 0.08 : null; }
  // the breeze off the sea: the canvas and the curtains move (gusts as the palms'), the flame flickers
  function frame(dt, T) { const gust = X.weather.gust * Math.min(X.weather.wind, 2.3), t = X.weather.t; /* (the canvas is tied down: it can only take so much) */
    nu?.frame(); if (old.visible) for (const f of flutter) { const P = f.g.attributes.position.array, B = f.base, n = B.length / 3, sp = f.fast ? 3.1 : f.curtain ? 1.3 : 2.2;
      for (let i = 0; i < n; i++) { const a = f.amp(i), y = B[i * 3 + 1], ph = t * sp + f.ph + y * 1.6 + B[i * 3] * 0.9 + B[i * 3 + 2] * 0.7, k = a * gust * (0.65 + 0.35 * Math.sin(ph) + (f.curtain ? 0.25 * Math.sin(ph * 2.3 + 1) : 0));
        P[i * 3] = B[i * 3] + f.dir[0] * k; P[i * 3 + 1] = B[i * 3 + 1] + f.dir[1] * k * (f.curtain ? 0 : 1); P[i * 3 + 2] = B[i * 3 + 2] + f.dir[2] * k; }
      f.g.attributes.position.needsUpdate = true; f.g.computeVertexNormals(); }
    const fl = 0.85 + 0.1 * Math.sin(T * 17) + 0.06 * Math.sin(T * 29 + 1) + 0.04 * Math.sin(T * 43); flame.scale.setScalar(fl); flame.glow.material.opacity = 0.5 * fl; flame.light.intensity = (0.9 + 2.2 * X.day().night) * fl; }
  const nu = X.cabNew && dressCabana(G, X.cabNew, { hz, weather: () => X.weather, loungers: loungers.map(([x, z, c], i) => { const [wx, wz] = toW(x, z); void c; return { x, y: X.sandH(wx, wz) - y0, z, color: new THREE.Color(...[[0.44, 0.115, 0.055], [0.05, 0.19, 0.215]][i]) }; }) }); const show = (v) => { v = !!(v && nu); old.visible = !v; if (nu) nu.group.visible = v; return v; };
  return { walk, floor, seats, frame, group: G, flame, show };
}
