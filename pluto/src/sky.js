import * as THREE from "three";
import { COMMON } from "./glsl.js";
// The sky: the haze, a point of a sun, Charon (a real lit ball, so its crescent is the true one for where the sun is), the stars
export function makeSky(shared) {
  const mat = new THREE.ShaderMaterial({
    uniforms: shared, depthWrite: false, depthTest: false, side: THREE.BackSide,
    vertexShader: `out vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }`,
    fragmentShader: COMMON + /* glsl */`
in vec3 vD;
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = 0.0; for (int k = 0; k < 8; k++) { vec3 o = vec3(k & 1, (k >> 1) & 1, k >> 2), w = mix(1.0 - f, f, o); a += w.x * w.y * w.z * hash(i.xy + o.xy + (i.z + o.z) * 37.0); } return a; }
void main() {
  vec3 d = normalize(vD), col = skyCol(d);
  float c = dot(d, SUN), a = acos(min(c, 1.0));
  col += vec3(1.0, 0.97, 0.9) * (26.0 * smoothstep(0.0034, 0.0020, a) + 0.016 / (a * 22.0 + 0.03) * exp(-a * 9.0));
  const vec3 CH = normalize(vec3(0.80, 0.165, -0.56)); const float R = 0.052;   // Charon: it never moves from this spot
  float b = dot(d, CH), q = 1.0 - b * b, disc = R * R - q;
  if (b > 0.0 && disc > -0.0004) {
    vec3 n = normalize(d * (b - sqrt(max(disc, 0.0))) - CH); float edge = smoothstep(-0.00006, 0.00006, disc);
    float t = vn(n * 3.0) * 0.5 + vn(n * 7.0) * 0.3 + vn(n * 17.0) * 0.2 + vn(n * 38.0) * 0.12, l = dot(n, SUN);
    vec3 m = vec3(0.60, 0.62, 0.64) * (0.35 + 0.95 * smoothstep(0.3, 0.75, t)) * pow(clamp(l * 1.1 + 0.02 * (t - 0.5), 0.0, 1.0), 0.75) * 0.95;
    col = mix(col, m + skyCol(d), edge);
  }
  gl_FragColor = vec4(col, 1.0);
}` });
  const g = new THREE.Group(), box = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), mat); box.frustumCulled = false; box.renderOrder = -10; g.add(box);
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const n = 5200, pos = new Float32Array(n * 3), col = new Float32Array(n * 4), CH = new THREE.Vector3(0.8, 0.165, -0.56).normalize(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    do { v.set(rnd() * 2 - 1, rnd(), rnd() * 2 - 1); } while (v.lengthSq() > 1 || v.lengthSq() < 0.05 || v.normalize().distanceTo(CH) < 0.054);
    const m = Math.min(1, 0.035 / Math.pow(rnd() + 0.004, 0.62)), k = rnd(); v.toArray(pos, i * 3);
    col.set([0.75 + 0.25 * k, 0.86, 1.15 - 0.4 * k, m], i * 4);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("c", new THREE.BufferAttribute(col, 4));
  const st = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: shared, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uPx; attribute vec4 c; out vec4 vC; void main() { vC = c; float fade = smoothstep(0.02, 0.35, position.y); vC.a *= fade; gl_PointSize = (1.5 + 1.6 * c.a) * uPx; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * 50.0, 1.0); }`,
    fragmentShader: `precision highp float; in vec4 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC.rgb * vC.a * 1.5 * max(1.0 - r * r, 0.0), 1.0); }` }));
  st.frustumCulled = false; st.renderOrder = -9; g.add(st);
  return g;
}
