// The breakers (beach.js), built anew 2026-12-23 (the owner: "the waves just suck ... start the breakers over"): each has a surface of its own that travels with it
// (breakerMesh: its rows are pinned to the crest, so nothing pops as it goes by; the sea's grid leaves that strip open, cut by the same bandK), and one clock per place
// along its line, the time since its lip was thrown there (tp). Before that it is clean dark water; then the lip flies out and falls as a thrown thing does, lands, and
// what is left tumbles on as a bank of whitewater, with puffs of it (makePuffs) thrown up along its front; what it leaves on the water is the sea shader's trail.
// Where and when each wave breaks is still beach.js's (swell, power, brk), so the sound and the sight keep together.
import * as THREE from "three";
const C = (26 / 9).toFixed(4); /* (a wave's speed, m/s) */
export const BREAK = /* glsl */ `
float seaCalm(vec2 p) { return (1. - coveK(p)) * (1. - smoothstep(130., 180., abs(p.x + 30.))); }
float ahead(float ph) { return ph > .7 ? (1. - ph) * waveL() : -ph * waveL(); } // (meters shoreward of the crest; behind it, less than 0)
float thrownFor(float uc) { return (18.8 - uc) / ${C}; } // (seconds since the lip went, the crest at uc)
float fallFor(float A) { return sqrt(2. * max(A, .05) * .85 / 3.4); } /* (slower than it would truly fall: at true speed the curl was over in a blink and read as "the top of the wave exploding": the owner, 2026-12-23) */
float landed(float sr, float e) { float r = 3.4 * clamp(e / .8, 0., 1.); return smoothstep(-.05, .1, e) * (sr > .8 ? smoothstep(r + .25, r - .35, abs(sr - 1.9)) : smoothstep(1.05 - r * .4, 1.3 - r * .4, sr < .4 ? (sr + .5) / .9 + .25 : 1.25)); } // (the white, from where the lip comes down outward, back over the wave last)
bool bandK(vec2 p) { float v = p.y - shoreZ(p.x), s = ahead(fract(swell(p.x, v))), W = swWide(), vc = v + s; return s < min(5. * W, 7.4) && s > -7. * W && vc > 6.5 && vc < 26. + swOut(); } // (the strip that belongs to the breaker's own surface)
float lumps(vec2 q, float k) { return vn(vec2(q.x * .9 + k * 5., q.y * .8 - uT * 1.1)) * .7 + vn(vec2(q.x * 1.9 - k * 3., q.y * 1.7 - uT * 1.7)) * .3; }
vec3 surf(vec2 p) { float v = p.y - shoreZ(p.x); vec3 sw = swellP(p), P = vec3(p.x, waterH(p), p.y); float s = ahead(sw.x), W = swWide(), uc = v + s - sw.z, t = thrownFor(uc), calm = seaCalm(p), k = floor(swell(p.x, v) + .3); if (t <= 0. || calm <= .01) return P;
  float A = 1.05 * sw.y * uSwellK * calm, TL = fallFor(A), tw = min(t, TL), sr = s / W, live = smoothstep(6.8, 10., v + s) * calm, q = smoothstep(.45, .68, sw.y) * live, m = smoothstep(TL, TL + .8, t); vec3 T = P;
  if (q > 0. && m < 1. && sr > -.5) { float rag = .84 + .32 * vn(vec2(p.x * .45 + k * 7.3, k * 3.1)), X = 2.1 * sqrt(A) * tw * rag, Y = 1.7 * tw * tw, w, o, y;
    if (sr < .8) { bool over = sr < .4; w = over ? (sr + .5) / .9 : 1. - (sr - .4) / .4; float o0 = over ? mix(-.5, .1, w) * W : .1 * W; o = o0 + w * w * X; y = waterH(vec2(p.x, p.y + s - o0)) - Y * w * w * w - (over ? 0. : .16 * A * (1. - w)); } /* (the lip: out from the crest, over, and back along its underside) */
    else { o = .1 * W + (s - .8 * W) * 4.9 / 4.2; float h = (o / W - .6) / .5; y = waterH(vec2(p.x, p.y + s - o)) - .16 * A * exp(-(sr - .8) / .25) - .2 * A * exp(-h * h); } /* (the hollow face under it) */
    y = max(y, waterH(vec2(p.x, p.y + s - 5. * W)) - .12 * A); T = mix(P, vec3(p.x, y, p.y + s - o), q * smoothstep(0., .14, t)); }
  if (m > 0.) { float e = max(t - TL, 0.), c = mix(1.5, .5, smoothstep(0., 1.2, e)), f = sr - c, bank = exp(-f * f / (sr > c ? 1.5 : 5.)) * smoothstep(0., .5, e); P.y += A * live * bank * (.26 * exp(-e / 1.8) + .16) * (.45 + 1.1 * lumps(vec2(p.x, s), k)); P.z -= A * live * bank * .5 * (lumps(vec2(p.x + 9., s), k) - .4); } /* (the bank of whitewater: it leaps up where the lip lands, then sinks, lumpy, tumbling forward) */
  return mix(T, P, m); }
`;
// a wave's own surface: x along the shore, y meters ahead of its crest, z which wave (up to WAVES of them, only as many drawn as bandK leaves room for: show); the vertex shader finds where that wave is
const WAVES = 5; export function breakerMesh(mat) {
  const xs = [], ss = []; for (let x = -205; x < 100;) { xs.push(x); x += Math.abs(x) < 36 ? 0.25 : 0.6; } for (let s = -7.3; s < 5.3;) { ss.push(s); s += s < -1.5 ? 0.2 : s < -0.6 ? 0.1 : s < 1.2 ? 0.045 : s < 2.5 ? 0.09 : 0.16; } ss.push(5.3); /* (a little past its strip both ways, the shader cuts it to bandK; measured in the wave's own phase, as bandK is: in plain meters it fell short where the waves stand further apart, and the sea tore open along them: the owner, 2026-12-23, "swoops quickly over itself") */
  const NX = xs.length, NS = ss.length, pos = new Float32Array(NX * NS * WAVES * 3), per = (NX - 1) * (NS - 1) * 6, idx = new Uint32Array(per * WAVES); let o = 0, n = 0;
  for (let w = WAVES - 1; w >= 0; w--) { const b = o / 3; for (const s of ss) for (const x of xs) { pos[o++] = x; pos[o++] = s; pos[o++] = w; } for (let j = 0; j < NS - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = b + j * NX + i; idx[n++] = a; idx[n++] = a + 1; idx[n++] = a + NX; idx[n++] = a + 1; idx[n++] = a + NX + 1; idx[n++] = a + NX; } } /* (the further wave, and the back of each, first) */
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.show = (n) => { n = Math.max(0, Math.min(WAVES, n)); g.setDrawRange((WAVES - n) * per, n * per); }; return mesh;
}
export const CREST = /* glsl */ `uniform float uK0; float crestV(float x, float k) { float v = 16.; for (int i = 0; i < 10; i++) v -= (swell(x, v) - k) * 22. * uLam; return v; }`; // (how far out wave k's crest is at x)
// the whitewater itself: soft lit puffs thrown up along the bank's front, carried with it, falling back; all worked out on the card
export function makePuffs(root, U, COMMON, uK0) {
  const N = 5200, a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute("aR", new THREE.BufferAttribute(a, 4));
  const uEye = { value: 0 }, m = new THREE.ShaderMaterial({ uniforms: { ...U, uK0, uEye }, transparent: true, depthWrite: false, vertexShader: COMMON + BREAK + CREST + `uniform float uEye; attribute vec4 aR; varying float vA, vS, vR; void main() {
      float life = .55 + .55 * aR.y, c = uT / life + aR.z * 7., n = floor(c), f = c - n; vec2 r = vec2(hh(vec2(n, aR.x * 9000.)), hh(vec2(n + 77., aR.w * 9000.))); /* (each life in a new place) */
      float cell = 64., x = (aR.x + r.x * .13) * cell; x = uEye + mod(x - uEye + cell * .5, cell) - cell * .5; float k = uK0 + step(.5, aR.w), vc = crestV(x, k), pw = power(k, x), t = thrownFor(vc - brk(k, x, pw)), W = swWide(), A = 1.05 * pw * uSwellK; vec2 p = vec2(x, vc + shoreZ(x)); float calm = seaCalm(p), TL = fallFor(A), e = t - TL;
      float on = smoothstep(0., .25, e) * (.25 + .75 * exp(-max(e, 0.) / 1.3)) * smoothstep(.4, .75, pw) * smoothstep(8., 11., vc) * calm * step(-205., x) * step(x, 92.), o = (mix(1.5 - 2.2 * smoothstep(0., 1.1, e), 2.1, r.y) + .4 * f) * W; vec3 q = surf(p - vec2(0., o)); q.y += (.03 + (.2 + .55 * aR.y) * f * (1. - f)) * A; q.z -= .5 * f * A * aR.y;
      vec4 mv = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mv; float px = mix(.16, .5, aR.w) * (.6 + .7 * f) * (.7 + .3 * uSwellK) * projectionMatrix[1][1] * 450. / max(-mv.z, .3); gl_PointSize = clamp(px, 1., 220.); vR = aR.x * 60.; vS = r.x;
      vA = on * .36 * smoothstep(0., .2, f) * smoothstep(1., .45, f) * smoothstep(.5, 2.2, -mv.z) * smoothstep(1.5, 5., px); if (vA < .004) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `uniform sampler2D uFoamT; uniform vec3 uFoam, uSun; varying float vA, vS, vR; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = length(q); if (r > 1.) discard; vec4 f = texture2D(uFoamT, q * .035 + vec2(vR * .37, vS)); float a = vA * smoothstep(1., .2, r + (f.r - .4) * .7); if (a < .004) discard; vec3 n = normalize(vec3(q.x, -q.y + .5, sqrt(max(1. - r * r, 0.)))); gl_FragColor = vec4(uFoam * (.6 + .26 * max(n.y, 0.) + .2 * f.r), a); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 3; root.add(pts); return { pts, frame(eye) { uEye.value = eye; } };
}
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
    vertexShader: "attribute vec2 aS; varying float vA; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; float px = aS.x * projectionMatrix[1][1] * 450. / max(-q.z, .3); gl_PointSize = clamp(px, 1.5, 160.); vA = aS.y * clamp(px * px / 2., .06, 1.) * smoothstep(.4, 2., -q.z); }",
    fragmentShader: "uniform vec3 uFoam; varying float vA; void main() { float r = length(gl_PointCoord - .5) * 2.; float a = vA * smoothstep(1., .25, r); if (a < .004) discard; gl_FragColor = vec4(uFoam * .95, a); }" });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 3; root.add(pts); const rnd = (a, b) => a + Math.random() * (b - a);
  const put = (x, y, z, vx, vy, vz, L, s, isPuff) => { const i = next; next = (next + 1) % N; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; V[i * 3] = vx; V[i * 3 + 1] = vy; V[i * 3 + 2] = vz; life[i] = full[i] = L; size[i] = s; puff[i] = isPuff ? 1 : 0; };
  return { frame(t, dt, eye) { const G = 1 + 0.35 * (W.big() - 1); /* (a storm's spray: higher, further, bigger puffs) */ // (eye: local x of whoever looks: spray only within ~70 m of them)
    owed = Math.min(40, owed + dt * 1200); for (; owed >= 1; owed -= 1) { const x = eye + (Math.random() + Math.random() - 1) * 70; if (x < -205 || x > 92) continue; /* a try: is a wave going over here? */
      for (let j = 0, v = rnd(10, 24) + W.out(), k = Math.ceil(W.swell(x, v, t) - 0.5); j < 1; j++) { for (let it = 0; it < 4; it++) v -= (W.swell(x, v, t) - k) * 23 * W.lam(); const pw = W.power(k, x), u = v - W.brk(k, x, pw); if (u < 13.2 || u > 18 || pw < 0.5 || Math.random() > W.calm(x, v + W.shoreZ(x)) * (pw - 0.3) * 1.3) continue;
        const z = W.shoreZ(x) + v, y = W.waterH(x, z, t), landing = u < 16; // (first off the tip of the lip, then up from where it lands)
        for (let n = landing ? 5 : 1; n > 0; n--) { const big = Math.random() < 0.1; if (landing) put(x + rnd(-0.3, 0.3), SEA + rnd(0.15, 0.5), z - rnd(1.2, 2.2), rnd(-0.9, 0.9), rnd(0.4, 1.7) * pw * G * G, -rnd(1.5, 4) * G, rnd(0.5, 1) * G, big ? rnd(0.5, 1) * G * G : rnd(0.008, 0.03), big); else put(x + rnd(-0.3, 0.3), y - 0.05, z - rnd(0.6, 1.5) * pw, rnd(-0.5, 0.5), rnd(-0.3, 0.4) * G, -rnd(2, 3.4) * G, rnd(0.35, 0.8) * G, big ? rnd(0.3, 0.7) * G : rnd(0.006, 0.022), big); } } }
    for (let i = 0; i < N; i++) { const o = i * 3; if (life[i] <= 0) { S[i * 2 + 1] = 0; continue; } life[i] -= dt; const f = Math.max(0, life[i] / full[i]), drag = puff[i] ? 2.2 : 0.5; V[o + 1] -= (puff[i] ? 1.4 : 9.4) * dt; V[o] *= 1 - drag * dt; V[o + 2] *= 1 - drag * dt; if (puff[i]) V[o + 1] *= 1 - drag * dt; for (let q = 0; q < 3; q++) P[o + q] += V[o + q] * dt; if (P[o + 1] < SEA) life[i] = 0;
      S[i * 2] = size[i] * (puff[i] ? 1.7 - 0.7 * f : 1); S[i * 2 + 1] = puff[i] ? 0.065 * f * Math.min(1, (1 - f) * 6) : 0.8 * Math.min(1, f * 3); }
    g.attributes.position.needsUpdate = g.attributes.aS.needsUpdate = true; } };
}
