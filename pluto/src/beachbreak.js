// The breakers (beach.js; 2026-12-12): where a wave reaches shallow water its top runs ahead of its foot, leans out, throws its lip over and tumbles on as a bank
// of whitewater. The sea's grid is moved by surf() (not just up and down: forward too, so the lip really overhangs), fine where the waves break; spray is thrown off
// the lip. Where and how big each wave breaks is in beach.js (swell, power, brk), so the sound and the sight keep together.
import * as THREE from "three";
export const BREAK = /* glsl */ `
float pitchK(float u, float pw) { return smoothstep(20., 16.2, u) * smoothstep(12.6, 15.2, u) * smoothstep(.4, .75, pw); } // (how far over the lip has gone: 0 upright, 1 thrown)
vec3 surf(vec2 p) { float v = p.y - shoreZ(p.x); vec3 P = vec3(p.x, waterH(p), p.y); float W = swWide(), W2 = W * W, H = 1. + .55 * (uSwellK - 1.); /* (a storm's: thicker, the lip heavier) */ if (v > 34. + 1.3 * swOut() || v < .5) return P; vec3 sw = swellP(p); float u = v - sw.z, e = (1. - sw.x) * 26., b = sw.x * 26., k = floor(swell(p.x, v) + .3); bool ahead = sw.x > .5; if ((ahead ? e : b) > 7. * W) return P;
  float calm = (1. - coveK(p)) * (1. - smoothstep(130., 180., abs(p.x + 30.))), q = pitchK(u, sw.y) * calm, rag = .7 + .6 * vn(vec2(p.x * .55 + k * 7.3, k * 3.1)) + .25 * (vn(vec2(p.x * 2.1, k * 5.7)) - .5); /* (a ragged lip, further over here than there) */
  P.z -= 1.9 * H * q * sw.y * rag * (ahead ? exp(-e * e / .34 / W2) : exp(-b * b / 1.5 / W2)); P.y -= .5 * H * q * q * sw.y * rag * (ahead ? exp(-e * e / .1 / W2) : exp(-b * b / .3 / W2));
  float roll = smoothstep(16., 13., u) * smoothstep(.5, 4., v) * calm * (ahead ? exp(-e * e / 2.2 / W2) : exp(-b * b / 9. / W2)); /* (the bank of whitewater: lumps, boiling) */
  if (roll > .01) { float l = vn(vec2(p.x * 1.1 + k * 5., e * .9 + uT * 1.7)) * .6 + vn(vec2(p.x * 2.7 - k * 3., (ahead ? e : -b) * 2.1 + uT * 2.9)) * .4; P.y += H * roll * sw.y * (l - .25) * .8; P.z -= H * roll * sw.y * (l - .3) * 1.2; }
  return P; }
`;
// the grid: rows along the shore's own line, 13 cm apart where the waves break, wider elsewhere; its outer edge the rectangle the far sea leaves open
export function seaGrid(shoreZ) {
  const X0 = -220, X1 = 160, Z0 = -5, Z1 = 145, rows = []; for (let v = -16; v < 95;) { rows.push(v); v += v < -12 ? 1 : v < 2 ? 0.35 : v < 9 ? 0.22 : v < 22 ? 0.13 : v < 30 ? 0.25 : v < 50 ? 0.6 : 1.2; } const NX = Math.round((X1 - X0) / 0.6) + 1, NR = rows.length + 2, pos = new Float32Array(NX * NR * 3), idx = new Uint32Array((NX - 1) * (NR - 1) * 6);
  for (let j = 0; j < NR; j++) for (let i = 0; i < NX; i++) { const x = X0 + (X1 - X0) * i / (NX - 1), z = j === 0 ? Z0 : j === NR - 1 ? Z1 : Math.max(Z0 + j * 0.001, Math.min(Z1 - 1, shoreZ(x) + rows[j - 1])), o = (j * NX + i) * 3; pos[o] = x; pos[o + 2] = z; }
  let n = 0; for (let j = NR - 2; j >= 0; j--) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; idx[n++] = a; idx[n++] = a + NX; idx[n++] = a + 1; idx[n++] = a + 1; idx[n++] = a + NX; idx[n++] = a + NX + 1; } // (the far rows first: seen from the beach, the sea behind a lip is there when the lip is laid over it)
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(-30, 0, 70), 260); return g;
}
// the spray: drops and puffs of mist off each lip as it goes over and where it lands. W: swell, power, brk, shoreZ, waterH, calm (0..1: none in the cove)
export function makeSpray(root, U, W, SEA) {
  const N = 3000, P = new Float32Array(N * 3).fill(-999), V = new Float32Array(N * 3), S = new Float32Array(N * 2), life = new Float32Array(N), full = new Float32Array(N).fill(1), puff = new Uint8Array(N), size = new Float32Array(N); let next = 0, owed = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("aS", new THREE.BufferAttribute(S, 2)); const m = new THREE.ShaderMaterial({ uniforms: { uFoam: U.uFoam }, transparent: true, depthWrite: false,
    vertexShader: "attribute vec2 aS; varying float vA; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; float px = aS.x * projectionMatrix[1][1] * 450. / max(-q.z, .3); gl_PointSize = clamp(px, 1.5, 160.); vA = aS.y * clamp(px * px / 2., .25, 1.) * smoothstep(.4, 2., -q.z); }",
    fragmentShader: "uniform vec3 uFoam; varying float vA; void main() { float r = length(gl_PointCoord - .5) * 2.; float a = vA * smoothstep(1., .25, r); if (a < .004) discard; gl_FragColor = vec4(uFoam * .95, a); }" });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 3; root.add(pts); const rnd = (a, b) => a + Math.random() * (b - a);
  const put = (x, y, z, vx, vy, vz, L, s, isPuff) => { const i = next; next = (next + 1) % N; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; V[i * 3] = vx; V[i * 3 + 1] = vy; V[i * 3 + 2] = vz; life[i] = full[i] = L; size[i] = s; puff[i] = isPuff ? 1 : 0; };
  return { frame(t, dt, eye) { const G = 1 + 0.35 * (W.big() - 1); /* (a storm's spray: higher, further, bigger puffs) */ // (eye: local x of whoever looks: spray only within ~70 m of them)
    owed = Math.min(40, owed + dt * 1200); for (; owed >= 1; owed -= 1) { const x = eye + (Math.random() + Math.random() - 1) * 70; if (x < -205 || x > 92) continue; /* a try: is a wave going over here? */
      for (let j = 0, v = rnd(10, 24) + W.out(), k = Math.ceil(W.swell(x, v, t) - 0.5); j < 1; j++) { for (let it = 0; it < 4; it++) v -= (W.swell(x, v, t) - k) * 23; const pw = W.power(k, x), u = v - W.brk(k, x, pw); if (u < 13.2 || u > 18.6 || pw < 0.5 || Math.random() > W.calm(x, v + W.shoreZ(x)) * (pw - 0.3) * 1.3) continue;
        const z = W.shoreZ(x) + v, y = W.waterH(x, z, t), landing = u < 15.4; // (first off the tip of the lip, then up from where it lands)
        for (let n = landing ? 6 : 4; n > 0; n--) { const big = Math.random() < 0.1; if (landing) put(x + rnd(-0.3, 0.3), SEA + rnd(0.15, 0.5), z - rnd(1.2, 2.2), rnd(-0.9, 0.9), rnd(0.8, 3.6) * pw * G * G, -rnd(1.5, 4) * G, rnd(0.5, 1) * G, big ? rnd(0.5, 1) * G * G : rnd(0.008, 0.03), big); else put(x + rnd(-0.3, 0.3), y - 0.05, z - rnd(0.6, 1.5) * pw, rnd(-0.5, 0.5), rnd(0.2, 1.5) * G, -rnd(2, 3.4) * G, rnd(0.35, 0.8) * G, big ? rnd(0.3, 0.7) * G : rnd(0.006, 0.022), big); } } }
    for (let i = 0; i < N; i++) { const o = i * 3; if (life[i] <= 0) { S[i * 2 + 1] = 0; continue; } life[i] -= dt; const f = Math.max(0, life[i] / full[i]), drag = puff[i] ? 2.2 : 0.5; V[o + 1] -= (puff[i] ? 1.4 : 9.4) * dt; V[o] *= 1 - drag * dt; V[o + 2] *= 1 - drag * dt; if (puff[i]) V[o + 1] *= 1 - drag * dt; for (let q = 0; q < 3; q++) P[o + q] += V[o + q] * dt; if (P[o + 1] < SEA) life[i] = 0;
      S[i * 2] = size[i] * (puff[i] ? 1.7 - 0.7 * f : 1); S[i * 2 + 1] = puff[i] ? 0.065 * f * Math.min(1, (1 - f) * 6) : 0.8 * Math.min(1, f * 3); }
    g.attributes.position.needsUpdate = g.attributes.aS.needsUpdate = true; } };
}
