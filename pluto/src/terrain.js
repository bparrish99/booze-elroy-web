// The ground, drawn: rings of grid round the camera, each twice as coarse as the one inside it, lifted to the ground's height on the
// graphics card, every ring easing into the next so no seams show.
import * as THREE from "three";
import { L, N, CELL, P1, P1B, N1, P2, N2, AMP_B, RS } from "./world.js";
import { ORG, VOX, VX, VY, VZ } from "./cave.js";
import { COMMON } from "./glsl.js";
import { GLOBE } from "./globe.js";
const LEVELS = 9, BASE = 0.2;
const f = (x) => x.toFixed(6);
const half = (a) => { const o = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) o[i] = THREE.DataUtils.toHalfFloat(a[i]); return o; };
function tex(data, n, format, type, mip = true, internal) {
  const t = new THREE.DataTexture(data, n, n, format, type); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (internal) t.internalFormat = internal;
  t.magFilter = mip ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter; t.generateMipmaps = mip; t.anisotropy = mip ? 8 : 1; t.needsUpdate = true; return t;
}
export function makeTextures(g) {
  return {
    uH: { value: tex(g.h, N, THREE.RedFormat, THREE.FloatType, false, "R32F") }, uM: { value: tex(half(g.m), N, THREE.RGBAFormat, THREE.HalfFloatType) },
    uD1: { value: tex(half(g.d1), N1, THREE.RGBAFormat, THREE.HalfFloatType) }, uS1: { value: tex(half(g.s1), N1, THREE.RedFormat, THREE.HalfFloatType) },
    uD2: { value: tex(half(g.d2), N2, THREE.RGBAFormat, THREE.HalfFloatType) },
  };
}
export function makeTerrain(shared, cells) {
  const pos = new Float32Array((cells + 1) ** 2 * 3); let k = 0;
  for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) { pos[k++] = i; pos[k++] = 0; pos[k++] = j; }
  const attr = new THREE.BufferAttribute(pos, 3), q = cells / 4;
  const geo = (hole, ox, oz) => {
    const idx = []; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
      if (hole && i >= q + ox && i < 3 * q + ox && j >= q + oz && j < 3 * q + oz) continue;
      const a = j * (cells + 1) + i, b = a + 1, c = a + cells + 1, d = c + 1; if ((i + j) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", attr); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); return g;
  };
  const full = geo(false), rings = [geo(true, 0, 0), geo(true, 1, 0), geo(true, 0, 1), geo(true, 1, 1)];
  const group = new THREE.Group(), levels = [];
  for (let l = 0; l < LEVELS; l++) {
    const u = { ...shared, uOrg: { value: new THREE.Vector2() }, uStep: { value: BASE * 2 ** l }, uCells: { value: cells }, uLast: { value: l === LEVELS - 1 ? 1 : 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS }), m = new THREE.Mesh(full, mat); m.frustumCulled = false; group.add(m); levels.push(m);
  }
  group.userData.place = (cx, cz) => {
    let px = 0, pz = 0;
    levels.forEach((m, l) => {
      const s = BASE * 2 ** l, S = 2 * s, ix = Math.floor(cx / S) * S, iz = Math.floor(cz / S) * S; // (this ring's middle)
      if (l) m.geometry = rings[(px - ix > s * 0.5 ? 1 : 0) + (pz - iz > s * 0.5 ? 2 : 0)];
      m.material.uniforms.uOrg.value.set(ix - cells / 2 * s, iz - cells / 2 * s); px = ix; pz = iz;
    });
  };
  return group;
}
const VS = COMMON + /* glsl */`
uniform sampler2D uH, uM, uD1; uniform vec2 uOrg; uniform float uStep, uCells, uLast; uniform vec3 uCam; uniform float uBend; // uCam: the camera, in the world
out vec3 vRel; out vec2 vW; out float vDet;
float H(ivec2 p) { return texelFetch(uH, p & ${N - 1}, 0).r; }
float macro(vec2 w) { vec2 f = w / ${f(CELL)}; ivec2 i = ivec2(floor(f + 0.5)); vec2 a = f - vec2(i), x0 = 0.5 * (0.5 - a) * (0.5 - a), x1 = 0.75 - a * a, x2 = 0.5 * (0.5 + a) * (0.5 + a);
  return x0.y * (H(i + ivec2(-1, -1)) * x0.x + H(i + ivec2(0, -1)) * x1.x + H(i + ivec2(1, -1)) * x2.x)
       + x1.y * (H(i + ivec2(-1, 0)) * x0.x + H(i) * x1.x + H(i + ivec2(1, 0)) * x2.x)
       + x2.y * (H(i + ivec2(-1, 1)) * x0.x + H(i + ivec2(0, 1)) * x1.x + H(i + ivec2(1, 1)) * x2.x); }
void main() {
  vec2 g = position.xz, w = uOrg + g * uStep, e = abs(w - uCam.xz) / (uStep * uCells * 0.5);
  float m = uLast > 0.5 ? 0.0 : smoothstep(0.72, 0.94, max(e.x, e.y));
  g -= fract(g * 0.5) * 2.0 * m; w = uOrg + g * uStep;
  float lod = log2(uStep) + m;
  vDet = textureLod(uM, w / ${f(L)} + ${f(0.5 / N)}, 0.0).a * (textureLod(uD1, w / ${f(P1)}, max(lod + ${f(Math.log2(N1 / P1))}, 0.0)).r + ${f(AMP_B)} * textureLod(uD1, w / ${f(P1B)}, max(lod + ${f(Math.log2(N1 / P1B))}, 0.0)).r);
  vec3 p = vec3(w.x, macro(w) + vDet, w.y); vW = w; vRel = p - uCam;
  vRel.y -= dot(vRel.xz, vRel.xz) * uBend; // (the planet's own curve)
  gl_Position = projectionMatrix * viewMatrix * vec4(vRel, 1.0);
}`;
const FS = COMMON + /* glsl */`
uniform sampler2D uM, uD1; uniform float uBend; uniform vec3 uHole;` + GLOBE + /* glsl */`
uniform sampler2D uS1, uD2, uTrack; uniform vec3 uCam; uniform vec2 uRover; uniform vec3 uMouth; precision highp sampler3D; uniform sampler3D uCave;
in vec3 vRel; in vec2 vW; in float vDet;
void main() {
  float dist = length(vRel); vec2 ho = vW - uHole.xy; if (dot(ho, ho) < uHole.z * uHole.z) discard; // (the launch pad, open)
  vec4 M = texture(uM, vW / ${f(L)} + ${f(0.5 / N)}), A = texture(uD1, vW / ${f(P1)}), B = texture(uD1, vW / ${f(P1B)}), C = texture(uD2, vW / ${f(P2)}), C2 = texture(uD2, vW.yx / ${f(P2 * 8)}), C3 = texture(uD2, vW.yx / ${f(P2 / 4)} + 0.37);
  float y = vRel.y + uCam.y + dot(vRel.xz, vRel.xz) * uBend, cx = smoothstep(0.6, 1.0, abs(M.x)), cz = smoothstep(0.6, 1.0, abs(M.y)) * (1.0 - cx); // (cliffs take their grain from the side, or it smears down them)
  if (cx + cz > 0.0) { vec2 sd = cx > cz ? vec2(vW.y, y) : vec2(vW.x, y); float k = cx + cz; C = mix(C, texture(uD2, sd / ${f(P2)}) * 1.6, k); C2 = mix(C2, texture(uD2, sd / ${f(P2 * 5)}) * 2.2, k); C3 *= 1.0 - k; }
  const float kB = ${f(AMP_B * P1 / P1B)};
  vec2 gs = M.xy + M.a * (A.yz + kB * B.yz);
  vec3 mo = vec3(vW.x, vRel.y + uCam.y, vW.y) - uMouth; if (mo.x > -40.0 && mo.x < 14.0 && mo.y > 0.13 && abs(mo.z) < 9.0 && mo.y < 12.0 && textureLod(uCave, ((mo - vec3(${f(ORG.x)}, ${f(ORG.y)}, ${f(ORG.z)})) / ${f(VOX)} + 0.5) / vec3(${VX}.0, ${VY}.0, ${VZ}.0), 0.0).r * 8.0 - 4.0 < -0.04) discard; // (the mouth of the cave)
  // layered ice: every slope cut into fine ledges that follow its height
  float band = y * 1.15 + 1.4 * texture(uD1, vW / ${f(L / 16)}).r, fw = fwidth(band);
  float led = cos(band * 6.2832) * (1.0 - smoothstep(0.25, 0.9, fw)) + 0.6 * cos(band * 17.1) * (1.0 - smoothstep(0.08, 0.35, fw)), sl = length(gs);
  led *= smoothstep(-0.25, 0.35, B.r + 0.5 * A.r + 8.0 * C2.r);
  gs *= 1.0 + 0.75 * led * smoothstep(0.08, 0.4, sl) * (1.0 - 0.95 * smoothstep(0.45, 1.0, sl));
  float grain = 0.55 + 0.45 * M.a; gs += (C.yz * 0.75 + C2.zy * 0.5 + C3.zy * 0.55) * grain;
  float var = M.a * M.a * (max(A.w - dot(A.yz, A.yz), 0.0) + kB * kB * max(B.w - dot(B.yz, B.yz), 0.0)) + grain * grain * (0.56 * max(C.w - dot(C.yz, C.yz), 0.0) + 0.25 * max(C2.w - dot(C2.yz, C2.yz), 0.0) + 0.3 * max(C3.w - dot(C3.yz, C3.yz), 0.0));
  // where a wheel has been: pressed frost, darker, ribbed
  vec2 tr = vW - uRover; float track = texture(uTrack, vW / 128.0).r * (1.0 - smoothstep(52.0, 62.0, max(abs(tr.x), abs(tr.y))));
  vec3 n = normalize(vec3(-gs.x, 1.0, -gs.y));
  float lit = smoothstep(-0.35, 0.35, vDet - M.b) * mix(smoothstep(0.05, -0.05, texture(uS1, vW / ${f(P1)}).r - 0.06) * smoothstep(0.10, -0.08, texture(uS1, vW / ${f(P1B)}).r - 0.10), 1.0, smoothstep(0.12, 0.45, -M.x)); // (slopes that face the sun: no small shadows)
  if (dist < 60.0) lit *= roverShade(vRel);
  // two kinds of ground: bright clean methane frost, and older, darker, duller ice
  float fr = smoothstep(-0.35, 0.45, texture(uD1, vW / ${f(L / 9)}).r + 0.6 * texture(uD1, vW.yx / ${f(L / 23)}).r + (0.35 - sl) * 0.5);
  vec3 alb = mix(vec3(0.085, 0.088, 0.094), vec3(0.30, 0.31, 0.315), fr) * (0.8 + 6.0 * clamp(C.r + C2.r + 0.6 * C3.r, -0.06, 0.06));
  alb *= 1.0 - 0.45 * track;
  float rough = sqrt(clamp(mix(0.42, 0.25, fr) * mix(0.42, 0.25, fr) + var * 0.9 + track * 0.1, 0.0, 0.6));
  float ao = clamp(0.8 + 0.5 * (A.r * M.a), 0.35, 1.15);
  vec3 col = light(vRel, n, alb, rough, lit, ao);
  if (uAir > 0.5) { float e = max(smoothstep(3400.0, 5900.0, length(vRel.xz)), smoothstep(2500.0, 7000.0, uHigh)); if (e > 0.0) col = mix(col, farGround(normalize(uEye + uL2P * vRel / ${f(RS)}), vRel), e); } // (its edge melts into the globe)
  gl_FragColor = vec4(hazed(col, vRel), 1.0);
}`;
