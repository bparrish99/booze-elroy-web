// The cave's walls, drawn: old blue ice, lit by the headlights (with true shadows) and, near the way out, the sun.
import * as THREE from "three";
import { MOUTH, VOX, VX, VY, VZ, ORG, BANDS } from "./cave.js";
import { CELL, N } from "./world.js";
import { COMMON } from "./glsl.js";
const f = (x) => x.toFixed(6);
export function caveTexture(d) { const a = new Uint8Array(d.length); for (let i = 0; i < a.length; i++) a[i] = Math.max(0, Math.min(255, Math.round((d[i] + 4) / 8 * 255))); const t = new THREE.Data3DTexture(a, VX, VY, VZ); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
export function makeCave(shared, skin) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(skin.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(skin.nor, 3)); g.setIndex(new THREE.BufferAttribute(skin.idx, 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: shared, side: THREE.DoubleSide,
    vertexShader: `uniform vec3 uMouthRel; out vec3 vP, vN, vRel; void main() { vP = position; vN = normal; vRel = position + uMouthRel; gl_Position = projectionMatrix * viewMatrix * vec4(vRel, 1.0); }`,
    fragmentShader: COMMON + /* glsl */`
precision highp sampler3D;
uniform sampler2D uD2, uH, uCaveTrack; uniform sampler3D uCave; uniform vec3 uMouth, uMouthRel, uBar; in vec3 vP, vN, vRel;
float sd(vec3 p) { return textureLod(uCave, ((p - vec3(${f(ORG.x)}, ${f(ORG.y)}, ${f(ORG.z)})) / ${f(VOX)} + 0.5) / vec3(${VX}.0, ${VY}.0, ${VZ}.0), 0.0).r * 8.0 - 4.0; }
float ray(vec3 p, vec3 d, float far, float soft) { float t = 0.25, s = 1.0; for (int i = 0; i < 48; i++) { float h = -sd(p + d * t); if (h < 0.0) return 0.0; s = min(s, soft * (h + 0.05) / t); t += max(h * 0.9, 0.2); if (t > far) return clamp(s, 0.0, 1.0); } return 0.0; } // (run out of steps: call it rock, or light leaks in)
float H(ivec2 p) { return texelFetch(uH, p & ${N - 1}, 0).r; }
float macro(vec2 w) { vec2 g = w / ${f(CELL)}; ivec2 i = ivec2(floor(g + 0.5)); vec2 a = g - vec2(i), x0 = 0.5 * (0.5 - a) * (0.5 - a), x1 = 0.75 - a * a, x2 = 0.5 * (0.5 + a) * (0.5 + a); float r = 0.0;
  for (int k = -1; k < 2; k++) for (int n = -1; n < 2; n++) r += H(i + ivec2(n, k)) * (n < 0 ? x0.x : n > 0 ? x2.x : x1.x) * (k < 0 ? x0.y : k > 0 ? x2.y : x1.y); return r; }
float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) { vec3 i = floor(p), q = fract(p); q = q * q * q * (q * (q * 6.0 - 15.0) + 10.0); vec2 e = vec2(0.0, 1.0); i += 400.0;
  return mix(mix(mix(h31(i), h31(i + e.yxx), q.x), mix(h31(i + e.xyx), h31(i + e.yyx), q.x), q.y), mix(mix(h31(i + e.xxy), h31(i + e.yxy), q.x), mix(h31(i + e.xyy), h31(i + e.yyy), q.x), q.y), q.z); }
const mat3 TURN = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64); // (each layer of noise turned, so no direction ever lines up)
// the ice itself, through and through (solid, not a wallpaper: nothing to stretch or repeat): x clouds, y fine speckle, z relief (pale cracks through it were tried: they looked like veins, "ewww")
vec3 ice(vec3 p) {
  vec3 w = vec3(vn(p * 0.21), vn(TURN * p * 0.21 + 7.0), vn(p.zxy * 0.21 + 19.0)) - 0.5, q = TURN * (p + w * 5.0); // (bent, so nothing runs straight)
  float a = vn(q * 0.33), b = vn(TURN * q * 0.81), c = vn(TURN * TURN * q * 1.9), e = vn(q.yzx * 4.3), cloud = a * 0.5 + b * 0.28 + c * 0.15 + e * 0.07;
  return vec3(cloud, 0.5 * e + 0.5 * vn(TURN * q * 9.0), b * 0.16 - (b * 2.0 - 1.0) * (b * 2.0 - 1.0) * 0.08 + c * 0.09 + e * 0.05);
}
void main() {
  if (vP.x > -40.0 && vP.y + uMouth.y > macro(vP.xz + uMouth.xz) + (vN.y > 0.5 ? 0.02 : 0.2)) discard; // (the tube stops where the hillside does)
  vec3 n0 = normalize(vN), w = pow(abs(n0), vec3(4.0)); w /= w.x + w.y + w.z;
  vec4 a = texture(uD2, vP.zy / 5.0) * w.x + texture(uD2, vP.xz / 5.0) * w.y + texture(uD2, vP.xy / 5.0) * w.z, b = texture(uD2, vP.zy / 23.0 + 0.3) * w.x + texture(uD2, vP.xz / 23.0 + 0.3) * w.y + texture(uD2, vP.xy / 23.0 + 0.3) * w.z;
  vec3 t = normalize(cross(vec3(0.0, 1.0, 0.0013), n0) + 1e-4), u = cross(n0, t), n;
  float up = smoothstep(0.4, 0.95, n0.y + 2.0 * b.r), tone = clamp(0.95 + (4.0 * a.r + 3.0 * b.r) * (0.35 + 0.65 * up), 0.4, 1.4); vec3 I = ice(vP); float layer = smoothstep(0.36, 0.64, I.x);
  { // relief: the walls from the solid ice, the floor from the frost's grain
    vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, n0), r2 = cross(n0, dx); float det = dot(dx, r1), rl = I.z, far = 1.0 - smoothstep(14.0, 45.0, length(vRel));
    vec3 g = sign(det) * (dFdx(rl) * r1 + dFdy(rl) * r2) / max(abs(det), 1e-7); g *= min(1.0, 1.6 / max(length(g), 1e-4));
    float k = 0.22 + 0.6 * up; n = normalize(n0 - g * 1.5 * far * (1.0 - 0.6 * up) - t * (a.y + b.y) * k - u * (a.z + b.z) * k);
  }
  vec3 alb = mix(mix(vec3(0.075, 0.115, 0.155), vec3(0.17, 0.215, 0.25), layer), vec3(0.23, 0.245, 0.26), up) * tone; alb *= 1.0 + (1.0 - up) * (I.y - 0.5) * 0.7; // walls of blue ice, frost on the floor
  if (up > 0.0) { vec4 q = texture(uCaveTrack, (vP.xz + vec2(246.0, 128.0)) / 256.0); alb *= 1.0 - 0.6 * up * (vP.y < ${f(BANDS[0])} ? q.r : vP.y < ${f(BANDS[1])} ? q.g : vP.y < ${f(BANDS[2])} ? q.b : q.a); }
  vec3 p = vP + n0 * 0.12; float day = smoothstep(-62.0, 2.0, vP.x); day *= day * day;
  float lit = vP.x > -75.0 ? ray(p, SUN, 80.0, 26.0) : 0.0;
  vec3 l = uLampP.xyz - vRel; float d = length(l); gLamp = d < 70.0 ? ray(vP + n0 * 0.45, l / d, d - 0.6, 9.0) : 0.0;
  lit *= roverShade(vRel);
  vec3 col = light(vRel, n, alb, 0.38, lit, day * 1.6 + 0.012);
  if (gLamp > 0.0) { // the ice glitters back, and the light leaks round a little
    vec3 h = normalize(l / d - normalize(vRel)); float sp = pow(max(dot(n, h), 0.0), 46.0), c = pow(max(dot(-l / d, normalize(uLampD)), 0.0), 3.0);
    col += (vec3(1.0, 0.9, 0.72) * sp * 0.2 * c * smoothstep(0.25, 0.7, dot(n0, l / d)) + alb * vec3(0.8, 0.85, 0.9) * (0.09 + 0.4 * c)) * gLamp * uLampP.w * 9.0 / (10.0 + d * d * 0.12);
  }
  float back = 0.35 + 0.65 * smoothstep(-0.9, 0.9, n.y * 0.5 + dot(n, normalize(-vRel + vec3(0.0, 0.6, 0.0)))); // (light going round and round in the ice: no shadow is quite black; the owner, 2026-12-08)
  col += alb * back * (I.y * 0.5 + 0.75) * (vec3(0.62, 0.8, 1.0) * (uLampP.w * 0.062 / (1.0 + d * d * 0.006) + uHat.w * 0.045 / (1.0 + dot(vRel, vRel) * 0.01)) + vec3(0.5, 0.75, 1.0) * 0.004);
  vec3 q = uBar - vP; float far = length(q); if (far < 16.0) col += alb * vec3(1.0, 0.46, 0.16) * ray(vP + n0 * 0.3, q / far, far - 0.3, 5.0) * (0.25 + 0.75 * max(dot(n, q / far), 0.0)) * 0.75 * smoothstep(16.0, 5.0, far) / (0.5 + far * far * 0.35); // (the bar's window, warm on the ice)
  gl_FragColor = vec4(col, 1.0);
}` })); m.frustumCulled = false; void MOUTH; return m;
}
