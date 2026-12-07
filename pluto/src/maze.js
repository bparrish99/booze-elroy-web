// Inside the rock (the owner, 2026-12-07): Booze Elroy, standard Pac-Man, in three dimensions, the rover in Pac-Man's place. Nothing of
// the game is imitated here: the game itself runs in its hidden page, as it does for the paint on the front, and this draws what it
// says is where (and hands it which way to turn). So the speeds, the corners, the ghosts and the scores are the game's own.
// 1 tile = T metres, x = the game's x, z = its y. The tunnel's round trip is 32 tiles: the maze's 28 and 2 more at each end, hidden in the
// arcade; here the tunnel runs those 2 out to a portal, exactly where the game jumps from one end to the other, so going through takes its time.
import * as THREE from "three";
import { mod, smooth } from "./world.js";
import SPR from "../../assets/sprites/spr16.png?inline";
export const T = 2, P = 32, WALL = 2.1;
const END = [-2 * T, (P - 2) * T]; // the portals
const PX = T / 8, SPAN = P * T, near = (d) => mod(d + SPAN / 2, SPAN) - SPAN / 2, turn = (a) => mod(a + Math.PI, 2 * Math.PI) - Math.PI;
const FOG = "float fog(float d) { return exp(-pow(d / 46.0, 1.5)); }";

// ---- the walls, from the game's own map: the open ground is every tile he can reach and half a tile round it (the lines run through the
// middle of the wall tiles, as drawn in the arcade), its edge followed round, corners rounded
function outlines(cm) {
  const W = P * 2, H = cm.h * 2, tiles = new Set(), todo = [[cm.pacStart.x, cm.pacStart.y]], key = (x, y) => y * P + mod(x, P);
  const free = (x, y) => { x = mod(x, P); return y >= 0 && y < cm.h && (x >= cm.w ? cm.map[y][0] === "_" : !cm.isWall(x, y)); };
  while (todo.length) { const [x, y] = todo.pop(); if (!free(x, y) || tiles.has(key(x, y))) continue; tiles.add(key(x, y)); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  const open = (i, j) => { for (const x of [Math.floor((i - 1) / 2), Math.floor((i + 1) / 2)]) for (const y of [Math.floor((j - 1) / 2), Math.floor((j + 1) / 2)]) if (y >= 0 && y < cm.h && tiles.has(key(x, y))) return true; return false; };
  const from = new Map(), vk = (x, y) => (y + 2) * W + mod(x, W), edge = (x, y, dx, dy) => from.set(vk(x, y), { x, y, dx, dy });
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (open(i, j)) { // (the solid side is always (dy, -dx) of the way it's followed)
    if (!open(i + 1, j)) edge(i + 1, j, 0, 1); if (!open(i, j + 1)) edge(i + 1, j + 1, -1, 0); if (!open(i - 1, j)) edge(i, j + 1, 0, -1); if (!open(i, j - 1)) edge(i, j, 1, 0); }
  const loops = [];
  while (from.size) {
    const s = from.values().next().value, pts = []; let x = s.x, y = s.y, e, was = null;
    while ((e = from.get(vk(x, y)))) { from.delete(vk(x, y)); if (!was || was.dx !== e.dx || was.dy !== e.dy) pts.push([x / 2, y / 2]); was = e; x += e.dx; y += e.dy; }
    if (was.dx === s.dx && was.dy === s.dy) pts.shift(); // (it began in the middle of a straight)
    loops.push({ pts, off: (x - s.x) / 2 }); // (off: a wall that goes on through the tunnel comes back a whole maze along)
  }
  return loops;
}
function rounded({ pts, off, line }, r = 0.42) { // -> points a step apart with the way along, and the solid side
  const n = pts.length, at = (i) => { const k = Math.floor(i / n), p = pts[mod(i, n)]; return [p[0] + k * off, p[1]]; }, out = [];
  for (let i = 0; i < n; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), u = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], v = [Math.sign(c[0] - b[0]), Math.sign(c[1] - b[1])];
    if (line && (i === 0 || i === n - 1)) { out.push(b); continue; }
    for (let k = 0; k <= 6; k++) { const t = k / 6 * Math.PI / 2, p = 1 - Math.sin(t), q = 1 - Math.cos(t); out.push([b[0] - u[0] * r * p + v[0] * r * q, b[1] - u[1] * r * p + v[1] * r * q]); }
  }
  if (!line) out.push([out[0][0] + off, out[0][1]]);
  return out;
}
function cutAt(pts, off) { // a wall that goes on through the tunnel -> one run from portal to portal
  const n = pts.length - 1, cell = (x) => Math.floor((x + 2) / P);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1]; if (cell(a[0]) === cell(b[0])) continue;
    const X = Math.max(cell(a[0]), cell(b[0])) * P - 2, sh = off > 0 ? -2 - X : P - 2 - X, out = [[X + sh, a[1]]];
    for (let j = i + 1; j <= i + n; j++) { const q = pts[j % n]; out.push([q[0] + Math.floor(j / n) * off + sh, q[1]]); }
    out.push([X + off + sh, a[1]]); return out.filter((q, j) => !j || Math.hypot(q[0] - out[j - 1][0], q[1] - out[j - 1][1]) > 1e-6); }
  return pts;
}
function build(cm) {
  const pos = [], e = [], quad = (a, b, c, d, ea, eb, ec, ed) => { pos.push(...a, ...b, ...c, ...b, ...d, ...c); e.push(...ea, ...eb, ...ec, ...eb, ...ed, ...ec); };
  const wall = (pts, thick, closed, off) => { // the face, the lines along its top, and (a thin wall) its other face
    const n = pts.length, N = pts.map((p, i) => { const a = i ? pts[i - 1] : closed ? [pts[n - 2][0] - off, pts[n - 2][1]] : p, b = i < n - 1 ? pts[i + 1] : closed ? [pts[1][0] + off, pts[1][1]] : p, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; });
    let len = 0; const S = pts.map((p, i) => (len += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0)), k = Math.max(1, Math.round(len)) / len, w = (thick || 0.07);
    for (let i = 0; i < n - 1; i++) {
      const P0 = (j, d, y) => [(pts[j][0] + N[j][0] * d) * T, y, (pts[j][1] + N[j][1] * d) * T], s0 = S[i] * k, s1 = S[i + 1] * k;
      quad(P0(i, 0, 0), P0(i + 1, 0, 0), P0(i, 0, WALL), P0(i + 1, 0, WALL), [s0, 0, 0], [s1, 0, 0], [s0, WALL, 0], [s1, WALL, 0]);
      const y = WALL + 0.01, tw = w * T, kind = thick ? 1 : 2; quad(P0(i, 0, y), P0(i + 1, 0, y), P0(i, w, y), P0(i + 1, w, y), [0, tw, kind], [0, tw, kind], [tw, 0, kind], [tw, 0, kind]);
      if (thick) quad(P0(i, w, 0), P0(i + 1, w, 0), P0(i, w, WALL), P0(i + 1, w, WALL), [s0, 0, 0], [s1, 0, 0], [s0, WALL, 0], [s1, WALL, 0]);
    }
    if (!closed) for (const j of [0, n - 1]) { const A = (d, y) => [(pts[j][0] + N[j][0] * d) * T, y, (pts[j][1] + N[j][1] * d) * T]; quad(A(0, 0), A(w, 0), A(0, WALL), A(w, WALL), [0, 0, 0], [1, 0, 0], [0, WALL, 0], [1, WALL, 0]); }
  };
  const hc = cm.houseCenter;
  for (const L of outlines(cm)) {
    const xs = L.pts.map((p) => p[0]), ys = L.pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (!L.off && x0 < hc.x && x1 > hc.x && y0 < hc.y && y1 > hc.y && x1 - x0 < 9) { wall(rounded({ pts: [[hc.x - 1, y0], [x0, y0], [x0, y1], [x1, y1], [x1, y0], [hc.x + 1, y0]], off: 0, line: true }), 0.25, false, 0); continue; } // the ghosts' house: a wall round it, open at the door
    const pts = rounded(L); if (L.off) { wall(cutAt(pts, L.off), 0.5, false, 0); continue; } // the outer wall: the arcade's double line
    wall(pts, 0, true, 0);
    const c = pts.slice(0, -1).map((p) => new THREE.Vector2(p[0], p[1])), tri = THREE.ShapeUtils.triangulateShape(c, []); for (const t of tri) for (const i of t) { pos.push(c[i].x * T, WALL, c[i].y * T); e.push(0, 0, 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("e", new THREE.BufferAttribute(new Float32Array(e), 3)); return g;
}

// ---- the ghosts
const COLORS = { blinky: [1, 0.02, 0.02], pinky: [1, 0.32, 0.72], inky: [0, 0.9, 0.95], clyde: [1, 0.36, 0.05] }, BASE = { blinky: 10, pinky: 18, inky: 26, clyde: 34 };
function ghostGeo() {
  const R = 1.5, H = 3.2, foot = 0.32, rows = [], A = 64; for (let i = 0; i <= 6; i++) rows.push([R, foot + (H - R - foot) * i / 6]); for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI / 2; rows.push([R * Math.cos(a), H - R + R * Math.sin(a)]); }
  const pos = [], nor = [], idx = []; rows.forEach(([r, y]) => { for (let i = 0; i <= A; i++) { const a = i / A * 2 * Math.PI, up = Math.max(0, (y - (H - R)) / R); pos.push(Math.cos(a) * r, y, Math.sin(a) * r); nor.push(Math.cos(a) * Math.sqrt(1 - up * up), up, Math.sin(a) * Math.sqrt(1 - up * up)); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, c = a + A + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); return g;
}
const glow = (r, g, b, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), ...o }), CUT = { clippingPlanes: [new THREE.Plane(new THREE.Vector3(1, 0, 0), -END[0]), new THREE.Plane(new THREE.Vector3(-1, 0, 0), END[1])] }; // (CUT: what has gone through a portal is gone)
function makeGhost(name, geo, M) {
  const g = new THREE.Group(), u = { uC: { value: new THREE.Vector3() }, uT: { value: 0 } }, put = (ge, m, x, y, z, to) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); to.add(o); return o; };
  const VS = `uniform float uT; out vec3 vN, vE; out float vD, vY, vX; void main() { vec3 p = position; float k = 1.0 - smoothstep(0.3, 1.1, p.y), a = atan(p.z, p.x); p.y += k * 0.24 * cos(a * 7.0 + uT); vY = p.y; vec4 w = modelMatrix * vec4(p, 1.0), v = viewMatrix * w; vX = w.x; vN = mat3(modelMatrix) * normal; vE = cameraPosition - w.xyz; vD = length(v.xyz); gl_Position = projectionMatrix * v; }`;
  const body = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: `${FOG} uniform vec3 uC; in vec3 vN, vE; in float vD, vY, vX; void main() { if (vX < ${END[0].toFixed(1)} || vX > ${END[1].toFixed(1)}) discard; float f = clamp(1.0 - abs(dot(normalize(vN), normalize(vE))), 0.0, 1.0); vec3 c = uC * (0.30 + 0.10 * vY / 3.2 + 1.5 * pow(f, 2.6)); if (!gl_FrontFacing) c = uC * 0.12; gl_FragColor = vec4(c * (0.25 + 0.75 * fog(vD)), 1.0); }` }));
  // behind a wall: its outline, faintly, through it
  const seen = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, blending: THREE.AdditiveBlending, vertexShader: VS, fragmentShader: `${FOG} uniform vec3 uC; in vec3 vN, vE; in float vD, vY, vX; void main() { if (vX < ${END[0].toFixed(1)} || vX > ${END[1].toFixed(1)}) discard; float f = clamp(1.0 - abs(dot(normalize(vN), normalize(vE))), 0.0, 1.0); gl_FragColor = vec4(uC * (0.03 + 0.5 * pow(f, 2.5)) * fog(vD * 0.8), 1.0); }` })); seen.renderOrder = 5;
  const eyes = new THREE.Group(), face = new THREE.Group(); for (const z of [-0.56, 0.56]) { put(M.eye, M.white, 1.13, 2.12, z, eyes).scale.set(0.7, 1.25, 1); put(M.pupil, M.blue, 1.42, 2.1, z * 0.98, eyes).scale.set(0.5, 1.1, 1); put(M.box, M.peach, 1.42, 2.15, z * 0.8, face).scale.set(0.2, 0.34, 0.34); }
  for (let i = 0; i < 6; i++) { const z = (i - 2.5) * 0.33, o = put(M.box, M.peach, Math.sqrt(1.56 * 1.56 - z * z), 1.22, z, face); o.scale.set(0.12, 0.13, 0.46); o.rotation.set(i % 2 ? 0.75 : -0.75, 0, 0); }
  g.add(body, seen, eyes, face); return { g, body, seen, eyes, face, u, name, x: null, z: 0, yaw: 0 };
}

export function makeMaze(core, screen) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(new THREE.HemisphereLight(0x8fa4ff, 0x1a2a90, 2.2)); const key = new THREE.DirectionalLight(0xfff2d8, 1.6); key.position.set(-3, 8, -4); scene.add(key);
  const uW = { uC: { value: new THREE.Vector3() }, uOn: { value: 1 }, uHide: { value: 0 } };
  const VS = `attribute vec3 e; centroid out vec3 vE; out float vD; void main() { vE = e; vec4 v = modelViewMatrix * vec4(position, 1.0); vD = length(v.xyz); gl_Position = projectionMatrix * v; }`;
  const LINES = `${FOG} uniform vec3 uC; uniform float uOn; centroid in vec3 vE; in float vD; // (centroid, and the max(0)s: a wall seen edge-on has its values run far past its edges, and the glow, exp(-d), was blinding)
  float ln(float d, float w, float px) { float s = max(w, px * 0.75); return smoothstep(s + px * 0.6, s - px * 0.6, d) * min(1.0, w / s + 0.15); }
  float lines(out float halo) { halo = 0.0; vec2 px = clamp(fwidth(vE.xy), 1e-4, 50.0);
    if (vE.z > 2.5) return 0.0; if (vE.z > 1.5) return 1.0;
    if (vE.z > 0.5) { float d = max(min(vE.x, vE.y), 0.0); halo = exp(-d * 5.0); return ln(d, 0.07, px.x); }
    float a = abs(fract(vE.x + 0.5) - 0.5) * ${T.toFixed(1)}, b = max(min(vE.y, ${WALL.toFixed(2)} - vE.y), 0.0), px1 = px.x * ${T.toFixed(1)};
    halo = exp(-b * 4.5) + 0.35 * exp(-a * 6.0); return max(ln(b, 0.045, px.y), 0.5 * ln(a, 0.022, px1) * smoothstep(0.9, 0.3, px1)); }`;
  const wallMat = new THREE.ShaderMaterial({ uniforms: uW, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: `${LINES} void main() { float h, l = lines(h); gl_FragColor = vec4((uC * (l + 0.045 * h) + uC * 0.006) * fog(vD) * uOn, 1.0); }` });
  const ghostLines = new THREE.ShaderMaterial({ uniforms: uW, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, blending: THREE.AdditiveBlending, vertexShader: VS, fragmentShader: `${LINES} void main() { float h, l = lines(h); if (vE.z > 2.5) discard; gl_FragColor = vec4(uC * l * 0.028 * fog(vD * 1.6) * uOn, 1.0); }` }); // (the far walls' lines through the near ones, barely: wireframe)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(SPAN * 5, 200).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: uW, vertexShader: `out vec2 vP; out float vD; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; vec4 v = viewMatrix * w; vD = length(v.xyz); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `${FOG} uniform vec3 uC; uniform float uOn; in vec2 vP; in float vD; void main() { vec2 g = abs(fract(vP / ${T.toFixed(1)}) - 0.5) * ${T.toFixed(1)}; g = ${(T / 2).toFixed(1)} - g; vec2 px = fwidth(vP), l = smoothstep(0.02 + px, vec2(0.0), g) * smoothstep(vec2(0.8), vec2(0.1), px); gl_FragColor = vec4(uC * (0.004 + 0.022 * max(l.x, l.y)) * fog(vD) * uOn, 1.0); }` }));
  floor.position.set(SPAN / 2, 0, 31); scene.add(floor);
  const M = { eye: new THREE.SphereGeometry(0.42, 20, 14), pupil: new THREE.SphereGeometry(0.2, 14, 10), box: new THREE.BoxGeometry(1, 1, 1), white: glow(0.75, 0.75, 0.8, CUT), blue: glow(0.01, 0.02, 0.6, CUT), peach: glow(1.1, 0.62, 0.45, CUT) }, gg = ghostGeo();
  const ghosts = Object.keys(COLORS).map((n) => makeGhost(n, gg, M)); for (const o of ghosts) { o.twin = o.g.clone(); o.twin.visible = false; scene.add(o.g, o.twin); }
  const still = (o) => { o.frustumCulled = false; scene.add(o); return o; }, dots = still(new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8), glow(1.0, 0.6, 0.46), 320)), powers = Array.from({ length: 4 }, () => still(new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 16), glow(1.5, 0.9, 0.7))));
  // the dots and energizers behind the walls: faintly, through them (the owner)
  const thru = (k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, blending: THREE.AdditiveBlending, vertexShader: `out float vD; void main() { vec4 p = vec4(position, 1.0);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  vec4 v = modelViewMatrix * p; vD = length(v.xyz); gl_Position = projectionMatrix * v; }`, fragmentShader: `${FOG} in float vD; void main() { gl_FragColor = vec4(vec3(1.0, 0.6, 0.46) * ${k.toFixed(2)} * fog(vD), 1.0); }` });
  const faint = still(new THREE.InstancedMesh(dots.geometry, thru(0.2), 320)); faint.instanceMatrix = dots.instanceMatrix; faint.renderOrder = 4; for (const m of powers) { const o = new THREE.Mesh(m.geometry, thru(0.28)); o.frustumCulled = false; o.renderOrder = 4; m.add(o); }
  const bubbles = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(M.pupil, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.6, 1), transparent: true, opacity: 0.5, depthWrite: false })); m.visible = false; m.t = 0; scene.add(m); return m; }); let bi = 0, known = new WeakSet();
  const warm = new THREE.PointLight(0xffd24a, 5, 7, 1.6); scene.add(warm);

  // the portals: from the maze, a slow whirlpool of light you can't see through; from behind (the view from outside, coming out of one), only its rim
  const uP = { uT: { value: 0 }, uOn: { value: 1 } }, portalGeo = new THREE.PlaneGeometry(5.2, 5.2).translate(0, 2.1, 0), tunnel = (cm) => cm.map.findIndex((r) => r[0] === "_");
  const portalMat = new THREE.ShaderMaterial({ uniforms: uP, side: THREE.DoubleSide, vertexShader: "out vec2 vQ; out float vD; void main() { vQ = position.xy; vec4 v = modelViewMatrix * vec4(position, 1.0); vD = length(v.xyz); gl_Position = projectionMatrix * v; }",
    fragmentShader: `${FOG} uniform float uT, uOn; in vec2 vQ; in float vD; void main() {
    vec2 q = (vQ - vec2(0.0, 2.1)) / vec2(1.98, 2.1); float r = length(q), a = atan(q.y, q.x), rim = exp(-pow((r - 0.95) / 0.045, 2.0)); if (r > 1.08 || (!gl_FrontFacing && r < 0.86)) discard;
    float l = log(max(r, 0.02)), s1 = 0.5 + 0.5 * sin(a * 3.0 + l * 5.0 + uT * 2.2), s2 = 0.5 + 0.5 * sin(a * 5.0 + l * 9.0 + uT * 3.1 + 1.5 * sin(l * 3.0 - uT)), in_ = smoothstep(0.97, 0.9, r);
    vec3 c = in_ * (mix(vec3(0.10, 0.02, 0.35), vec3(0.05, 0.55, 0.9), s1 * s1) * (0.25 + 0.75 * s2) + vec3(0.5, 0.75, 1.0) * 0.9 * exp(-r * 5.0)) + vec3(0.45, 0.9, 1.5) * rim;
    gl_FragColor = vec4(c * (0.2 + 0.8 * fog(vD)) * uOn, 1.0); }` });

  // the arcade's little pictures (the fruit, the points), each pixel a cube
  let sheet = null; const im = new Image(), made = new Map(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); sheet = { x, cols: Math.floor(im.width / 16) }; }; im.src = SPR;
  const cubeMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  function cubes(quads) { // sprite numbers (from 1), side by side
    const k = quads.join(); if (made.has(k)) return made.get(k); if (!sheet) return null; const pos = [], col = [], box = M.box.toNonIndexed().attributes, c = new THREE.Color(), shade = [0.6, 0.6, 1.1, 0.45, 1, 1]; let x0 = 99, x1 = 0; const px = [];
    quads.forEach((q, s) => { const d = sheet.x.getImageData((q - 1) % sheet.cols * 16, Math.floor((q - 1) / sheet.cols) * 16, 16, 16).data; for (let i = 0; i < 256; i++) if (d[i * 4 + 3] > 99 && d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] > 40) { const x = i % 16 + s * 16; px.push([x, i >> 4, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); } });
    for (const [x, y, r, g, b] of px) { c.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); for (let v = 0; v < 36; v++) { const f = shade[Math.floor(v / 6)]; pos.push(box.position.getX(v) + x - (x0 + x1) / 2, box.position.getY(v) + 7.5 - y, box.position.getZ(v) * 2); col.push(c.r * f, c.g * f, c.b * f); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(col), 3)); made.set(k, g); return g;
  }
  const none = new THREE.BufferGeometry(), pic = (s) => { const m = new THREE.Mesh(none, cubeMat); m.scale.setScalar(s); m.visible = false; m.frustumCulled = false; scene.add(m); return m; }, fruit = pic(0.13), points = pic(0.075), fruitPoints = pic(0.075);
  const show = (m, q) => { const g = q && cubes(q); m.visible = !!g; if (g) m.geometry = g; };

  let walls = null, wallsOf = null, seenDots = -1, sign = null, clock = 0; const me = { x: 0, z: 0, yaw: Math.PI, v: 0, gone: 0, port: 0, snap: false }, st = { rel: null, held: false, used: false, till: 0, dir: null, spot: null }, m4 = new THREE.Matrix4();
  function board(cm) {
    if (walls) { scene.remove(walls); walls.children[0].geometry.dispose(); } const g = build(cm); walls = new THREE.Group(); wallsOf = cm;
    for (const m of [wallMat, ghostLines]) { const w = new THREE.Mesh(g, m); w.frustumCulled = false; if (m === ghostLines) w.renderOrder = 4; walls.add(w); }
    const d = new THREE.Group(); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(M.box, glow(1.0, 0.36, 0.62)); b.scale.set(2 * T, 0.07, 0.07); b.position.set(cm.houseCenter.x * T, 0.35 + i * 0.5, (cm.houseCenter.y - 1.5 + 0.12) * T); d.add(b); } walls.add(d); // (and the house's pink door)
    for (const x of END) { const p = new THREE.Mesh(portalGeo, portalMat); p.position.set(x, 0, (tunnel(cm) + 0.5) * T); p.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; walls.add(p); }
    scene.add(walls); sign = null;
  }
  // BO OZE ELR OY on top of its blocks, as on the arcade maze: cut out of the game's own picture once it's up
  function lettering() {
    const c = document.createElement("canvas"); c.width = 224; c.height = 8; c.getContext("2d").drawImage(screen, 0, 48, 224, 8, 0, 0, 224, 8); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; sign = t;
    const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const [x, n] of [[3, 2], [8, 3], [17, 3], [23, 2]]) { const g = new THREE.PlaneGeometry(n * T, T).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, (x + uv.getX(i) * n) / 28); const m = new THREE.Mesh(g, mat); m.position.set((x + n / 2) * T, WALL + 0.03, 3.5 * T); walls.add(m); }
  }
  const chase = (o, x, z, dt) => { if (o.x === null || Math.abs(near(x - o.x)) + Math.abs(z - o.z) > 3 * T) { o.x = x; o.z = z; return 0; } const k = 1 - Math.exp(-dt * 24), dx = near(x - o.x) * k, dz = (z - o.z) * k; o.x = mod(o.x + dx + 2 * T, SPAN) - 2 * T; o.z += dz; return Math.hypot(dx, dz); }; // (the game moves in whole pixels, 60 times a second: smoothed)

  return {
    scene, me, on: false,
    start() { // a new game: standard Pac-Man, whatever the rock was set to
      const c = core(), g = c.g; c.setScene("attract", true); Object.assign(g.config, g.defaultConfig, { background: "none", crtEffect: false, volume: g.config.volume }); c.applyVolume();
      g.autoplay = g.attract = false; c.setScene("game"); g.sounds.coindrop.play(); this.fresh(); this.on = true;
    },
    fresh() { st.rel = st.spot = null; st.held = false; me.x = null; for (const o of ghosts) o.x = null; }, // (nothing asked for, everyone straight to their places)
    // which way: -1 left, 1 right, 2 back the way you came, 0 straight on (forgets a turn asked for). Held, it counts at every junction; a tap
    // is remembered half a second, no longer (kept until he could take it, it turned him when you'd forgotten it, even in the next life)
    steer(rel) { if (core().g.paused) return; st.rel = rel || null; st.held = true; st.used = false; },
    release() { st.held = false; st.till = clock + 0.5; if (st.used) st.rel = null; },
    want() { // the stick, as the game reads it
      const g = core().g, pac = g.chars && g.chars.pac; if (!pac) return null; const [tx, , ty] = wallsOf ? wallsOf.occ(pac) : [0, 0, 0], at = ty * 99 + tx;
      if (g.mode !== "normal" && g.mode !== "ateGhost") { st.dir = pac.dir; st.spot = null; if (!st.held || g.mode === "dying") { st.rel = null; st.held = false; } return null; } // (dying forgets even a key still down: a new life starts with what you press then)
      if (st.dir !== pac.dir) { const round = mod(pac.dir - st.dir, 4) === 2; st.dir = pac.dir; st.spot = round ? null : at; st.used = true; if (round ? st.rel === 2 : !st.held) st.rel = null; }
      if (!st.held && clock > st.till) st.rel = null; if (st.spot !== null && st.spot !== at) st.spot = null;
      return st.rel === null || (st.rel !== 2 && st.spot !== null) ? null : mod(pac.dir + st.rel, 4); // (a turn just made: the next waits for the next junction, or holding left would send him straight back)
    },
    over() { const n = core().g.scene.name; return n !== "game" && n !== "mina"; },
    film() { const m = core().g.mode || ""; return /intermission/i.test(m) || core().g.scene.name === "mina"; },
    frame(dt, rover, eye) {
      const c = core(), g = c.g; if (!g.chars || !g.chars.pac || this.over()) return; const cm = c.getCurrentMaze(), pac = g.chars.pac, mode = g.mode; if (cm !== wallsOf) board(cm);
      const run = g.paused ? 0 : dt; clock += run; if (!sign && mode === "normal") lettering();
      const flash = mode === "levelAnimation" && g.modeTimer % 20 > 10, dark = g.state.hideMaze || mode === "pause" ? 0 : 1; uW.uOn.value += (dark - uW.uOn.value) * Math.min(1, dt * 5); if (flash) uW.uC.value.set(1.5, 1.5, 1.8); else uW.uC.value.set(0.14, 0.26, 3.4);
      // the rover
      const moved = me.x === null || Math.abs(near(pac.x * PX - me.x)) + Math.abs(pac.y * PX - me.z) > 3 * T || (me.gone > 0.5 && mode !== "dying" && mode !== "gameover"); // (a new life, a new board: facing his way at once, no swinging round)
      const went = chase(me, pac.x * PX, pac.y * PX, dt), dir = pac.dir * Math.PI / 2; me.v += (went / Math.max(dt, 1e-3) - me.v) * Math.min(1, dt * 12); if (moved) { me.yaw = dir; me.snap = true; } else me.yaw += turn(dir - me.yaw) * (1 - Math.exp(-dt * 11));
      me.gone = mode === "dying" ? smooth(150, 75, g.modeTimer) : mode === "gameover" ? 1 : 0;
      const s = Math.max(0.001, 1 - me.gone), spin = me.gone * me.gone * 14; rover.spin += went / 0.34; rover.mesh.matrix.makeRotationY(-me.yaw - spin).scale(new THREE.Vector3(s, s, s)).setPosition(me.x, 0, me.z); rover.mesh.matrixAutoUpdate = false; rover.wheels.forEach((w) => { w.position.y = 0.34; w.rotation.set(0, 0, -rover.spin, "YXZ"); }); rover.mesh.updateMatrixWorld(true);
      warm.position.set(me.x, 2.6, me.z); warm.intensity = 5 * s;
      const toEnd = Math.min(me.x - END[0], END[1] - me.x); me.port = Math.max(0, 1 - toEnd / 3.2); uP.uT.value = clock; uP.uOn.value = uW.uOn.value;
      // the dots, and the energizers blinking as they do
      const nd = (g.dots || []).length, up = dark && mode !== "pregame"; dots.visible = faint.visible = !!up; if (nd !== seenDots) { seenDots = nd; let i = 0; for (const d of g.dots) if (i < 320) dots.setMatrixAt(i++, m4.makeTranslation((d.x + 0.5) * T, 0.72, (d.y + 0.5) * T)); dots.count = faint.count = i; dots.instanceMatrix.needsUpdate = true; }
      powers.forEach((m, i) => { const p = (g.powers || [])[i]; m.visible = !!(up && p && p.animator().frames[(p.frame || 1) - 1] !== 1000); if (p) m.position.set((p.x + 0.5) * T, 0.85, (p.y + 0.5) * T); });
      // the ghosts: whichever picture the game would draw says what each is (itself, blue, flashing white, just eyes) and which way it looks
      for (const o of ghosts) {
        const q = g.chars[o.name]; o.g.visible = !!(q && g.state.showGhosts && !q.hidden && dark); if (!q) { o.twin.visible = false; continue; } const f = q.animator().frames[0], eyes = f >= 70 && f <= 73, blue = f === 66 || f === 102, white = f === 68 || f === 104, look = eyes ? f - 70 : blue || white ? q.dir : (f - BASE[o.name]) >> 1;
        if (!o.g.visible) { o.x = null; o.twin.visible = false; continue; } const fresh = o.x === null; chase(o, q.x * PX, q.y * PX, dt); o.yaw = fresh ? look * Math.PI / 2 : o.yaw + turn(look * Math.PI / 2 - o.yaw) * (1 - Math.exp(-dt * 12));
        o.g.position.set(o.x, eyes ? 0 : 0.06 * Math.sin(clock * 5 + BASE[o.name]), o.z); o.g.rotation.y = -o.yaw; o.u.uT.value = clock * 9; o.body.visible = o.seen.visible = !eyes; o.eyes.visible = !blue && !white; o.face.visible = blue || white;
        const L = o.x - END[0] < 2 ? SPAN : END[1] - o.x < 2 ? -SPAN : 0; o.twin.visible = !!L; if (L) { o.twin.position.copy(o.g.position); o.twin.position.x += L; o.twin.rotation.copy(o.g.rotation); o.g.children.forEach((m, i) => { o.twin.children[i].visible = m.visible; }); } // (halfway through a portal: the rest of it at the other)
        if (blue) o.u.uC.value.set(0.04, 0.07, 1.5); else if (white) o.u.uC.value.set(1.1, 1.1, 1.2); else o.u.uC.value.set(...COLORS[o.name]);
      }
      // Elroy's bubbles: one for each the game blows
      for (const p of g.particles || []) if (p.bubble && !known.has(p)) { known.add(p); const b = bubbles[bi++ % 40], bl = ghosts[0]; b.t = 1; b.position.set(bl.g.position.x + Math.random() - 0.5, 3.1, bl.z + Math.random() - 0.5); b.r = 0.4 + Math.random() * 0.9; b.w = Math.random() * 6; }
      for (const b of bubbles) { b.visible = b.t > 0 && !!dark; if (b.t > 0) { b.t -= run * 0.7; b.position.y += run * 1.3; b.position.x += Math.sin(clock * 4 + b.w) * run * 0.5; b.scale.setScalar(b.r * (1.3 - 0.5 * b.t)); b.material.opacity = 0.5 * Math.max(0, b.t); } }
      // the fruit turning on its spot, and the points
      const fl = cm.fruitLoc, fx = fl.x * PX, fs = { 100: 114, 300: 117, 500: 120, 700: 123, 1000: 126, 2000: 129, 3000: 132, 5000: 135 }[g.level.fruit.score], face = (m) => { m.rotation.y = Math.atan2(eye.x - m.position.x, eye.z - m.position.z); };
      show(fruit, g.fruitTimer && dark ? [g.level.fruit.quad] : null); fruit.position.set(fx, 1.25 + 0.1 * Math.sin(clock * 3), fl.y * PX); fruit.rotation.y = clock * 1.8;
      show(fruitPoints, g.fruitScoreTimer && dark ? [fs, fs + 1, fs + 2] : null); fruitPoints.position.set(fx, 2.6, fl.y * PX); face(fruitPoints);
      const gs = mode === "ateGhost" ? { 200: 106, 400: 107, 800: 108, 1600: 109 }[g.ghostScore] : 0; show(points, gs ? [gs] : null); points.position.set(me.x + Math.cos(me.yaw) * 4.2, 1.9, me.z + Math.sin(me.yaw) * 4.2); face(points);
    },
  };
}

// ---- the way in: a small cave at the back of the rock, the rock giving way to wireframe as it goes in. In the butte's own space (u, y, v)
export const DOOR = { w: 3.1, h: 4.9, y: 5.6, deep: 13 };
export function makeDoor(shared, COMMON, depth) {
  const A = 28, rings = [[-0.9, 1.34], [0.45, 1.24], [0.75, 1.1], [0.45, 1.0], [0, 0.97]]; for (let d = 0.6; d <= DOOR.deep + 1; d += 0.6) rings.push([-d, 0.97 + 0.05 * Math.sin(d * 1.7) + 0.03 * Math.sin(d * 4.1)]);
  const pos = [], idx = [], S = rings.length; rings.forEach(([out, s], j) => { for (let i = 0; i <= A; i++) { const a = Math.PI * (i / A * 1.24 - 0.12), c = Math.cos(a), q = Math.sin(a), k = Math.pow(Math.abs(c) ** 3 + Math.abs(q) ** 3, -1 / 3), n = s * (1 + 0.05 * Math.sin(i * 1.9 + j * 0.8) + 0.035 * Math.sin(i * 4.3 - j * 2.1)); pos.push(c * k * DOOR.w * n, DOOR.y + q * k * DOOR.h * n, -depth - out); } if (j < S - 1) for (let i = 0; i < A; i++) { const p = j * (A + 1) + i, r = p + A + 1; idx.push(p, r, p + 1, p + 1, r, r + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: shared, side: THREE.DoubleSide, vertexShader: `out vec3 vP, vN, vRel; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vRel = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: COMMON + `uniform sampler2D uD2; in vec3 vP, vN, vRel; void main() {
  float in_ = vP.z + ${depth.toFixed(1)}; vec3 n = normalize(vN); if (dot(n, vRel) > 0.0) n = -n; vec4 a = texture(uD2, vec2(vP.z, vP.y + vP.x) / 8.0); n = normalize(n + vec3(a.y, a.z, a.y) * 0.5);
  vec3 c = light(vRel, n, vec3(0.15, 0.154, 0.16) * clamp(0.9 + 9.0 * a.r, 0.3, 1.5), 0.6, smoothstep(0.02, 0.2, dot(n, SUN)) * smoothstep(2.2, -0.2, in_), smoothstep(5.0, -1.0, in_)) * smoothstep(12.0, 5.0, in_);
  vec2 q = vec2(in_ / 1.2, atan(vP.y - ${DOOR.y.toFixed(1)}, vP.x) * 3.5), g = abs(fract(q) - 0.5), px = fwidth(q); vec2 l = smoothstep(0.02 + px, vec2(0.0), 0.5 - g);
  float k = smoothstep(2.5, 11.0, in_); c += vec3(0.14, 0.26, 3.4) * (max(l.x, l.y) * k * k * 0.9 + 0.02 * k); gl_FragColor = vec4(c, 1.0); }` })); m.frustumCulled = false;
  const end = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShaderMaterial({ vertexShader: `out vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: `in vec2 v; void main() { float r = max(abs(v.x), abs(v.y)), q = -log(max(r, 0.02) / 7.0) * 3.0, p = fwidth(q), l = smoothstep(0.06 + p, 0.0, 0.5 - abs(fract(q) - 0.5)) * smoothstep(0.1, 0.5, r); gl_FragColor = vec4(vec3(0.14, 0.26, 3.4) * (l * 0.8 + 0.02), 1.0); }`, side: THREE.DoubleSide })); end.position.set(0, DOOR.y + 1.6, -depth + DOOR.deep + 0.5); end.frustumCulled = false; m.add(end);
  return m;
}
