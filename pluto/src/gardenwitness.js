// The garden's illusion (the owner, 2026-12-17, after The Witness and a T-shirt): tall flowering plants on the bottom lawn that, seen from one exact
// spot, are Pac-Man and the four ghosts where a Classic game puts them at READY, pixel for pixel (the game's own sprites, read off its screen:
// CHARS below). Every lit pixel is one bloom; a character's pixels are split into patches, each patch one plant (a stem, a bouquet) at its own
// depth along the lines of sight, each bloom sized so that from the spot it covers its pixel. Anywhere else they are just tall plants in flower.
// The game's 224 x 288 screen stands on a plane D0 ahead of the spot, PS meters a pixel, its middle at eye height.
import * as THREE from "three";
const PI = Math.PI;
export const SPOT = { x: 0, z: 116, yaw: -PI / 2 }; // (on the bottom lawn, looking back north up the terraces at the house)
export const EYE = 1.66, D0 = 10, PS = 2 * D0 * Math.tan(29 * Math.PI / 180) / 288; /* (the screen 58 degrees tall: the view is 62) */
// READY in a Classic game: each character's middle on the game's screen and its sprite (Y yellow, R red, P pink, C cyan, O orange, W eye white, B pupil)
export const CHARS = {
  pac: { x: 112, y: 212, rows: ["................", ".....YYYYY......", "...YYYYYYYYY....", "..YYYYYYYYYYY...", "..YYYYYYYYYYY...", ".YYYYYYYYYYYYY..", ".YYYYYYYYYYYYY..", ".YYYYYYYYYYYYY..", ".YYYYYYYYYYYYY..", ".YYYYYYYYYYYYY..", "..YYYYYYYYYYY...", "..YYYYYYYYYYY...", "...YYYYYYYYY....", ".....YYYYY......", "................", "................"] },
  blinky: { x: 112, y: 116, rows: ["................", "......RRRR......", "....RRRRRRRR....", "...RRRRRRRRRR...", "..RWWRRRRWWRRR..", "..WWWWRRWWWWRR..", "..BBWWRRBBWWRR..", ".RBBWWRRBBWWRRR.", ".RRWWRRRRWWRRRR.", ".RRRRRRRRRRRRRR.", ".RRRRRRRRRRRRRR.", ".RRRRRRRRRRRRRR.", ".RRRRRRRRRRRRRR.", ".RR.RRR..RRR.RR.", ".R...RR..RR...R.", "................"] },
  pinky: { x: 112, y: 140, rows: ["................", "......PPPP......", "....PPPPPPPP....", "...PPPPPPPPPP...", "..PPPPPPPPPPPP..", "..PPWWPPPPWWPP..", "..PWWWWPPWWWWP..", ".PPWWWWPPWWWWPP.", ".PPWBBWPPWBBWPP.", ".PPPBBPPPPBBPPP.", ".PPPPPPPPPPPPPP.", ".PPPPPPPPPPPPPP.", ".PPPPPPPPPPPPPP.", ".PP.PPP..PPP.PP.", ".P...PP..PP...P.", "................"] },
  inky: { x: 96, y: 140, rows: ["................", "......CCCC......", "....BBCCCCBB....", "...WBBWCCWBBW...", "..CWWWWCCWWWWC..", "..CWWWWCCWWWWC..", "..CCWWCCCCWWCC..", ".CCCCCCCCCCCCCC.", ".CCCCCCCCCCCCCC.", ".CCCCCCCCCCCCCC.", ".CCCCCCCCCCCCCC.", ".CCCCCCCCCCCCCC.", ".CCCCCCCCCCCCCC.", ".CC.CCC..CCC.CC.", ".C...CC..CC...C.", "................"] },
  clyde: { x: 128, y: 140, rows: ["................", "......OOOO......", "....BBOOOOBB....", "...WBBWOOWBBW...", "..OWWWWOOWWWWO..", "..OWWWWOOWWWWO..", "..OOWWOOOOWWOO..", ".OOOOOOOOOOOOOO.", ".OOOOOOOOOOOOOO.", ".OOOOOOOOOOOOOO.", ".OOOOOOOOOOOOOO.", ".OOOOOOOOOOOOOO.", ".OOOOOOOOOOOOOO.", ".OO.OOO..OOO.OO.", ".O...OO..OO...O.", "................"] },
};
// the arcade's colors (linear-ish, a little deeper so they read as petals in sunlight)
const COL = { Y: [1, 0.85, 0.02], R: [0.85, 0.02, 0.02], P: [1, 0.5, 0.85], C: [0.02, 0.85, 0.95], O: [1, 0.45, 0.06], W: [0.95, 0.95, 1], B: [0.05, 0.08, 0.9] };
const RANGE = { pac: [2.4, 5.4], blinky: [13.5, 18.5], pinky: [7, 12], inky: [7.5, 17], clyde: [8, 18] }; /* (Blinky behind Pinky, or his stems hang down across her) */ // (how far each one's plants stand)
const PATCH = { pac: 16, blinky: 14, pinky: 14, inky: 13, clyde: 13 }; // (how many plants make it)
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();
// the spot's frame: f forward, r right, u up; a point on the game's screen
const F = new THREE.Vector3(Math.cos(SPOT.yaw), 0, Math.sin(SPOT.yaw)), RT = new THREE.Vector3(-F.z, 0, F.x), UP = new THREE.Vector3(0, 1, 0);
export const screenDir = (px, py) => F.clone().multiplyScalar(D0).addScaledVector(RT, (px - 112) * PS).addScaledVector(UP, (144 - py) * PS).normalize();
// what's kept clear of the garden's other plants: the cone from the spot over the five, out past the farthest
export function inView(x, z) { const dx = x - SPOT.x, dz = z - SPOT.z, a = dx * F.x + dz * F.z; if (a < 0.5 || a > 22) return false; const s = Math.abs(dx * RT.x + dz * RT.z) / a; return s < 0.13; }
// a bloom: a soft dome of petals facing +z, its outline a circle of radius ~1
function bloomGeo() {
  const parts = [], petal = (a, len, w, tilt, z0) => { const g = new THREE.CircleGeometry(1, 10); g.scale(w, len / 2, 1); g.translate(0, len / 2, 0); g.rotateX(-tilt); g.rotateZ(a); g.translate(0, 0, z0); parts.push(g); };
  for (let i = 0; i < 14; i++) petal(i * 2 * PI / 14, 0.98, 0.3, 0.35, 0);
  for (let i = 0; i < 10; i++) petal(i * 2 * PI / 10 + 0.3, 0.7, 0.28, 0.75, 0.08);
  for (let i = 0; i < 7; i++) petal(i * 2 * PI / 7 + 0.1, 0.42, 0.22, 1.1, 0.18);
  const c = new THREE.SphereGeometry(0.22, 10, 6); c.scale(1, 1, 0.6); c.translate(0, 0, 0.28); parts.push(c);
  let n = 0; for (const p of parts) n += (p.index ? p.index.count : p.attributes.position.count); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const p of parts) { const q = p.index ? p.toNonIndexed() : p; q.computeVertexNormals(); pos.set(q.attributes.position.array, o * 3); const nn = q.attributes.normal.array; for (let i = 0; i < nn.length; i += 3) { const z = nn[i + 2] < 0 ? -1 : 1; nor[o * 3 + i] = nn[i] * z * 0.5; nor[o * 3 + i + 1] = nn[i + 1] * z * 0.5; nor[o * 3 + i + 2] = Math.abs(nn[i + 2]) * 0.5 + 0.5; } o += q.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); return g;
}
export function makeWitness(scene, ground) {
  seed = 11; const V = new THREE.Vector3(SPOT.x, ground(SPOT.x, SPOT.z) + EYE, SPOT.z), blooms = [], stems = [], leaves = [], group = new THREE.Group(); scene.add(group);
  for (const [name, ch] of Object.entries(CHARS)) {
    const px = []; ch.rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== ".") px.push({ x: ch.x - 8 + i + 0.5, y: ch.y - 8 + j + 0.5, c }); }));
    // patches: seeds spread over the sprite, each pixel to the nearest (a little noise in the distance, so the edges between them wander)
    const seeds = []; for (let k = 0; k < PATCH[name]; k++) { const p = px[Math.floor(rnd() * px.length)]; seeds.push({ x: p.x + R(-0.3, 0.3), y: p.y + R(-0.3, 0.3), list: [] }); }
    for (const p of px) { let best = null, bd = 1e9; for (const s of seeds) { const d = (s.x - p.x) ** 2 + (s.y - p.y) ** 2 * 0.8 + rnd() * 0.6; if (d < bd) { bd = d; best = s; } } best.list.push(p); }
    const [t0, t1] = RANGE[name];
    for (const s of seeds) { if (!s.list.length) continue; let t = R(t0, t1); const cy = s.list.reduce((a, p) => a + p.y, 0) / s.list.length, cx = s.list.reduce((a, p) => a + p.x, 0) / s.list.length;
      const dc = screenDir(cx, cy); for (;;) { const P = V.clone().addScaledVector(dc, t); if (P.y - ground(P.x, P.z) > 0.25 || t < 1.2) break; t *= 0.9; } // (never into the ground)
      const heads = s.list.map((p) => { const d = screenDir(p.x, p.y), tt = t * (1 + R(-0.025, 0.025)), P = V.clone().addScaledVector(d, tt), r = PS * (tt / (D0 / d.dot(F))) * 0.82; return { P, r, c: COL[p.c] }; });
      const C = heads.reduce((a, h) => a.add(h.P), new THREE.Vector3()).multiplyScalar(1 / heads.length), g0 = ground(C.x, C.z), foot = new THREE.Vector3(C.x + R(-0.15, 0.15), g0 - 0.05, C.z + R(-0.15, 0.15)), fork = new THREE.Vector3().lerpVectors(foot, C, 0.72).add(new THREE.Vector3(0, -0.25, 0));
      fork.y = Math.max(fork.y, foot.y + 0.1); stems.push([foot, fork, 0.014 + 0.004 * Math.sqrt(heads.length) * Math.min(2, t / 8)]);
      for (const h of heads) { blooms.push(h); const back = h.P.clone().addScaledVector(h.P.clone().sub(V).normalize(), h.r * 0.6); stems.push([fork, back, 0.004 + h.r * 0.12]); }
      const H = fork.y - foot.y; for (let k = 0; k < 6 + Math.round(H * 3); k++) { const u = k === 0 ? 0 : rnd() ** 1.4 * 0.6, at = foot.clone().lerp(fork, u); leaves.push([at, R(0, 2 * PI), R(0.3, 0.55) * Math.min(1.5, 0.7 + H * 0.25) * (1 - 0.5 * u), 0]); } }
  }
  // the blooms: one instanced mesh, each facing the spot (so its outline is round from there)
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), Cc = new THREE.Color();
  const bm = new THREE.MeshStandardMaterial({ roughness: 0.65, side: THREE.DoubleSide, transparent: true, opacity: 1 }), bi = new THREE.InstancedMesh(bloomGeo(), bm, blooms.length);
  blooms.forEach((b, i) => { Q.setFromUnitVectors(Z, V.clone().sub(b.P).normalize()); const roll = new THREE.Quaternion().setFromAxisAngle(Z, R(0, 2 * PI)); Q.multiply(roll); M4.compose(b.P, Q, S.setScalar(b.r)); bi.setMatrixAt(i, M4); bi.setColorAt(i, Cc.setRGB(...b.c)); });
  bi.castShadow = true; bi.receiveShadow = true; bi.frustumCulled = false; group.add(bi);
  // stems (tapering tubes, a slight bow) and leaves at the feet: one mesh each
  { const P = [], N = []; const tube = (a, b, r) => { const d = b.clone().sub(a), L = d.length(), n = 5, segs = 4, side = new THREE.Vector3(-d.z, 0, d.x).normalize(), bow = side.multiplyScalar(L * 0.04); const ring = (t) => { const c = a.clone().addScaledVector(d, t).addScaledVector(bow, Math.sin(PI * t)), rr = r * (1 - 0.4 * t), ax = d.clone().normalize(), u = new THREE.Vector3().crossVectors(ax, Math.abs(ax.y) > 0.9 ? RT : UP).normalize(), v = new THREE.Vector3().crossVectors(ax, u); return Array.from({ length: n }, (_, k) => { const an = k / n * 2 * PI, o = u.clone().multiplyScalar(Math.cos(an)).addScaledVector(v, Math.sin(an)); return [c.clone().addScaledVector(o, rr), o]; }); };
      for (let s = 0; s < segs; s++) { const r0 = ring(s / segs), r1 = ring((s + 1) / segs); for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; for (const [p, o] of [r0[k], r1[k], r1[k1], r0[k], r1[k1], r0[k1]]) { P.push(p.x, p.y, p.z); N.push(o.x, o.y, o.z); } } } };
    for (const [a, b, r] of stems) tube(a, b, r);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2c5a1e, roughness: 0.8, transparent: true })); m.castShadow = true; m.receiveShadow = true; group.add(m); }
  { const P = []; for (const [f, a, len, h] of leaves) { const c = Math.cos(a), s = Math.sin(a), w = len * 0.28, b = [f.x, f.y + h, f.z], m = [f.x + c * len * 0.5, f.y + h + len * 0.3, f.z + s * len * 0.5], e = [f.x + c * len, f.y + h + len * 0.12, f.z + s * len]; const l = [m[0] - s * w, m[1], m[2] + c * w], r = [m[0] + s * w, m[1], m[2] - c * w]; P.push(...b, ...l, ...m, ...b, ...m, ...r, ...l, ...e, ...m, ...m, ...e, ...r); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2f6a22, roughness: 0.75, side: THREE.DoubleSide, transparent: true })); m.receiveShadow = true; group.add(m); }
  // the game's own picture, on the screen's plane, over everything: its black see-through, so the garden stays behind the maze
  const ov = new THREE.Mesh(new THREE.PlaneGeometry(224 * PS, 288 * PS), new THREE.ShaderMaterial({ uniforms: { uArt: { value: null }, uFade: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D uArt; uniform float uFade; varying vec2 vU; void main() { vec2 t = (floor(vU * vec2(224.0, 288.0)) + 0.5) / vec2(224.0, 288.0); vec3 c = texture2D(uArt, t).rgb; float a = max(c.r, max(c.g, c.b)); if (a < 0.01) discard; float al = smoothstep(0.0, 0.12, a); gl_FragColor = vec4(pow(c, vec3(2.2)) / max(al, 0.01) * 0.85, al * uFade); }" })); /* (the game's colors are sRGB: into the renderer's linear light, or Pinky comes out white) */
  ov.position.copy(V).addScaledVector(F, D0); ov.lookAt(V); ov.renderOrder = 999; ov.frustumCulled = false; ov.visible = false; scene.add(ov);
  const api = { V, group, count: blooms.length, ov,
    setGame(tx) { ov.material.uniforms.uArt.value = tx; },
    show(k) { ov.material.uniforms.uFade.value = k; ov.visible = k > 0.001 && !!ov.material.uniforms.uArt.value; },
    // where the screen lies in the window (for the page under it: clicks), with the view locked straight at it
    glassAt(w, h) { const b = h * Math.tan(29 * PI / 180) / Math.tan(31 * PI / 180), a = b * 224 / 288; return { x: (w - a) / 2, y: (h - b) / 2, w: a, h: b }; },
    // how near the shape is to forming: the eye's distance from the spot (meters) and the view's angle off it (radians)
    off(eye, look) { return [Math.hypot(eye.x - V.x, eye.z - V.z, (eye.y - V.y) * 0.5), Math.acos(Math.max(-1, Math.min(1, look.dot(F))))]; },
    fade(k) { group.visible = k > 0.001; for (const o of group.children) { o.material.opacity = k; o.material.depthWrite = k > 0.99; } } };
  return api;
}
