import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { GLOBE } from "./globe.js";
import { RS } from "./world.js";
// what's far off, seen from the ground (fading into the horizon) or from the ship (behind the globe, behind Charon, or not)
export const STARV = `uniform float uAir, uHigh; uniform vec3 uEye; uniform mat3 uL2P; uniform vec4 uChar;
vec3 here(vec3 p) { return uAir > 0.5 ? p * uL2P : p; }
float seen(vec3 p, float lo, float hi) { if (uAir < 0.5) return smoothstep(lo, hi, p.y); vec3 l = p * uL2P; float a = uHigh / ${RS.toFixed(1)}, c = a * (2.0 + a), b = dot(uEye, p), q = dot(uChar.xyz, p), e = q * q - dot(uChar.xyz, uChar.xyz) + uChar.w * uChar.w; if ((b < 0.0 && b * b > c) || (q > 0.0 && e > 0.0)) return 0.0; return mix(smoothstep(lo, hi, l.y + sqrt(c)), 1.0, smoothstep(800.0, 12000.0, uHigh)); }\n`;
// The sky: the haze, a point of a sun, Charon (a real lit ball, so its crescent is the true one for where the sun is), the stars
export function makeSky(shared) {
  const mat = new THREE.ShaderMaterial({
    uniforms: shared, depthWrite: false, depthTest: false, side: THREE.BackSide,
    vertexShader: `out vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }`,
    fragmentShader: COMMON + "uniform sampler2D uM, uD1;" + GLOBE + /* glsl */`
in vec3 vD;
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = 0.0; for (int k = 0; k < 8; k++) { vec3 o = vec3(k & 1, (k >> 1) & 1, k >> 2), w = mix(1.0 - f, f, o); a += w.x * w.y * w.z * hash(i.xy + o.xy + (i.z + o.z) * 37.0); } return a; }
vec3 charon(vec3 n) { float t = vn(n * 3.0) * 0.5 + vn(n * 7.0) * 0.3 + vn(n * 17.0) * 0.2 + vn(n * 38.0) * 0.12 + (uAir > 0.5 ? 0.3 * (vn(n * 90.0) - 0.5) + 0.2 * (vn(n * 210.0) - 0.5) : 0.0), l = dot(n, SUN); return vec3(0.60, 0.62, 0.64) * (0.35 + 0.95 * smoothstep(0.3, 0.75, t)) * pow(clamp(l * 1.1 + 0.02 * (t - 0.5), 0.0, 1.0), 0.75) * 0.95; }
void air(vec3 d) { // from the ship: black overhead, the haze a thin blue line round the globe, the globe under it all
  vec3 D = normalize(uL2P * d); float a = uHigh / ${RS.toFixed(1)}, up = smoothstep(800.0, 16000.0, uHigh), b = dot(uEye, D), dip = sqrt(a * (2.0 + a)) / (1.0 + a), t = ballT(D);
  vec3 col = skyCol(normalize(vec3(d.x, d.y + dip, d.z) + 1e-5)) * (1.0 - up), hz = vec3(0.10, 0.19, 0.40); float s = dot(D, SUN), sa = acos(clamp(s, -1.0, 1.0));
  if (t < 0.0) {
    col += vec3(1.0, 0.97, 0.9) * (26.0 * smoothstep(0.0034, 0.0020, sa) + 0.016 / (sa * 22.0 + 0.03) * exp(-sa * 9.0));
    vec3 q = uChar.xyz; float cb = dot(q, D), cq = cb * cb - dot(q, q) + uChar.w * uChar.w; if (cb > 0.0 && cq > 0.0) { vec3 n = normalize(D * (cb - sqrt(cq)) - q); col += charon(n); }
    { vec3 p = uEye - D * min(b, 0.0); float h = length(p) - 1.0; col += exp(-max(b, 0.0) * 5.0) * hz * up * (exp(-h * 130.0) + 0.35 * exp(-h * 38.0)) * smoothstep(-0.25, 0.35, dot(normalize(p), SUN)) * (1.0 + 2.5 * pow(max(s, 0.0), 6.0)); }
  } else { // (thin: the air is only so deep, however far off you are: without that, Pluto was a shiny blue ball from space)
    vec3 n = normalize(uEye + D * t), rel = d * t * ${RS.toFixed(1)}; float rim = 1.0 - abs(dot(n, D)); vec3 thin = rel * min(1.0, mix(170000.0, 9000.0, smoothstep(75000.0, 260000.0, uHigh)) / length(rel)); col = hazed(farGround(n, rel), thin) + hz * up * 0.5 * pow(clamp(rim, 0.0, 1.0), mix(5.0, 9.0, smoothstep(75000.0, 260000.0, uHigh))) * smoothstep(-0.2, 0.4, dot(n, SUN));
  }
  gl_FragColor = vec4(col, 1.0);
}
void main() {
  if (uAir > 0.5) { air(normalize(vD)); return; }
  vec3 d = normalize(vD), col = skyCol(d);
  float c = dot(d, SUN), a = acos(clamp(c, -1.0, 1.0));
  col += vec3(1.0, 0.97, 0.9) * (26.0 * smoothstep(0.0034, 0.0020, a) + 0.016 / (a * 22.0 + 0.03) * exp(-a * 9.0));
  const vec3 CH = normalize(vec3(0.80, 0.165, -0.56)); const float R = 0.052;   // Charon: it never moves from this spot
  float b = dot(d, CH), q = 1.0 - b * b, disc = R * R - q;
  if (b > 0.0 && disc > -0.0004) {
    vec3 n = normalize(d * (b - sqrt(max(disc, 0.0))) - CH); float edge = smoothstep(-0.00006, 0.00006, disc);
    vec3 m = charon(n);
    col = mix(col, m + skyCol(d), edge);
  }
  gl_FragColor = vec4(col, 1.0);
}` });
  /* (a box: a sphere has a hairline crack where its ends meet, a dotted black line down the sky) */ const g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(120, 120, 120), mat); box.frustumCulled = false; box.renderOrder = -10; g.add(box);
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const n = 5200, nAll = 10400, pos = new Float32Array(nAll * 3), col = new Float32Array(nAll * 4), CH = new THREE.Vector3(0.8, 0.165, -0.56).normalize(), v = new THREE.Vector3();
  for (let i = 0; i < nAll; i++) { // (the second half: the stars under the horizon, for the ship)
    do { v.set(rnd() * 2 - 1, rnd(), rnd() * 2 - 1); } while (v.lengthSq() > 1 || v.lengthSq() < 0.05 || v.normalize().distanceTo(CH) < 0.054); if (i >= n) v.y *= -1;
    const m = Math.min(1, 0.035 / Math.pow(rnd() + 0.004, 0.62)), k = rnd(); v.toArray(pos, i * 3);
    col.set([0.75 + 0.25 * k, 0.86, 1.15 - 0.4 * k, m], i * 4);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("c", new THREE.BufferAttribute(col, 4));
  const st = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: shared, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: STARV + `uniform float uPx; attribute vec4 c; out vec4 vC; void main() { vC = c; vC.a *= seen(position, 0.02, 0.35); gl_PointSize = (1.5 + 1.6 * c.a) * uPx; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * here(position) * 50.0, 1.0); }`,
    fragmentShader: `precision highp float; in vec4 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC.rgb * vC.a * 1.5 * max(1.0 - r * r, 0.0), 1.0); }` }));
  st.frustumCulled = false; st.renderOrder = -9; g.add(st);
  return g;
}
