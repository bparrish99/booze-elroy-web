// Charon, drawn: squares of ground, finer the nearer you are, made by two workers while you fly (so there's nothing to wait for). Drawn right after the sky, with its own depth, which is wiped after: everything else is in front of it.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { CHARON, SUNV } from "./globe.js";
import { RS } from "./world.js";
import { CR, LEVELS, height, faces } from "./charon.js";
const Z = new THREE.Vector3(0.36, 0.87, 0.34).normalize(), X = SUNV.clone().addScaledVector(Z, -SUNV.dot(Z)).normalize(), Y = Z.clone().cross(X), MB = new THREE.Matrix4().makeBasis(X, Y, Z), QB = new THREE.Quaternion().setFromRotationMatrix(MB), QBi = QB.clone().invert(); // (its own directions -> the pad's)
const SUNB = SUNV.clone().applyQuaternion(QBi).toArray(), w = new THREE.Vector3(), n = new THREE.Vector3(), P_ = 8192;
export const toBody = (P, o) => o.copy(P).sub(CHARON.at).applyQuaternion(QBi), fromBody = (p, o) => o.copy(p).applyQuaternion(QB).add(CHARON.at);
export function over(P) { toBody(P, w); const r = w.length(); if (r > CR * 1.6) return r - CR; n.copy(w).divideScalar(r); return r - CR - height(n.x, n.y, n.z); } // (how high above its ground)
export function makeCharon(shared) {
  const g = new THREE.Group(), U = { uFade: { value: 0 }, uOff: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() }, uSunV: { value: new THREE.Vector3() }, uPl: { value: new THREE.Vector3() }, uNear: { value: 1 } }; g.visible = false; let workers = null, t = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: { ...shared, ...U }, vertexColors: false,
    vertexShader: `attribute vec4 tint; uniform vec3 uOff; varying vec3 vN, vQ, vR; varying vec4 vC; void main() { vN = normal; vC = tint; vQ = position + uOff; vec4 p = modelMatrix * vec4(position, 1.0); vR = transpose(mat3(modelMatrix)) * p.xyz; gl_Position = projectionMatrix * viewMatrix * p; float w = max(gl_Position.w, 0.5); gl_Position.z = (2.0 * log(w / 0.5) / log(4e6) - 1.0) * gl_Position.w; }`,
    fragmentShader: COMMON + `uniform sampler2D uD1, uD2; uniform float uFade; uniform vec3 uSunV, uPl; varying vec3 vN, vQ, vR; varying vec4 vC;
    vec3 tri(sampler2D s, vec3 p, vec3 b, out vec3 g) { vec3 a = texture(s, p.yz).xyz * b.x, c = texture(s, p.zx).xyz * b.y, d = texture(s, p.xy).xyz * b.z; g = vec3(c.z + d.y, a.y + d.z, a.z + c.y); return vec3(a.x + c.x + d.x); }
    void main() { if (hash(gl_FragCoord.xy) > uFade) discard; vec3 n = normalize(vN), b = n * n; b /= b.x + b.y + b.z; float d = length(vR); vec3 v = -vR / d, g, h; vec3 alb = vC.rgb;
      float k = exp(-d / 26000.0), k1 = exp(-d / 4200.0), k2 = exp(-d / 260.0); float t = 0.0; vec3 q = vec3(0.0);
      t += k * 0.3 * tri(uD1, vQ / 2048.0, b, g).x; q += g * k * 0.5; t += k1 * 0.26 * tri(uD1, vQ / 256.0, b, h).x; q += h * k1 * 0.5; if (k2 > 0.01) { t += k2 * 0.24 * tri(uD2, vQ / 8.0, b, h).x; q += h * k2 * 0.4; }
      n = normalize(n - (q - n * dot(q, n))); alb *= clamp(1.0 + t, 0.5, 1.6); float nl = max(dot(n, uSunV), 0.0), nv = max(dot(n, v), 0.0);
      vec3 c = alb * SUNC * vC.a * mix(nl, 2.0 * nl / max(nl + nv, 0.05), 0.35); // (airless dust: its edge is as bright as its middle)
      c += alb * vec3(0.05, 0.047, 0.042) * (0.12 + max(dot(n, uPl), 0.0)); // (a little light off Pluto)
      c += alb * SUNC * 0.02 * smoothstep(-0.15, 0.3, dot(normalize(vN), uSunV)) ; gl_FragColor = vec4(c, 1.0); }` });
  const index = new THREE.BufferAttribute(new Uint16Array(faces()), 1), bits = new Map(); let waiting = 0;
  const wipe = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ colorWrite: false })); wipe.frustumCulled = false; wipe.renderOrder = -7; wipe.onAfterRender = (r) => r.clearDepth(); g.add(wipe);
  function got([id, p]) { waiting--; const b = bits.get(id); if (!b) return; const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(p.pos, 3)); q.setAttribute("normal", new THREE.BufferAttribute(p.nor, 3)); q.setAttribute("tint", new THREE.BufferAttribute(p.col, 4)); q.setIndex(index); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), p.rad); const m = new THREE.Mesh(q, mat), c = new THREE.Vector3(...p.c), off = c.clone().set(...p.c.map((v) => ((v % P_) + P_) % P_)); m.renderOrder = -8; m.visible = false; m.onBeforeRender = () => { U.uOff.value.copy(off); mat.uniformsNeedUpdate = true; }; g.add(m); b.m = m; b.c = c; b.rad = p.rad; }
  const bit = (f, l, i, j) => { const id = `${f}/${l}/${i}/${j}`; let b = bits.get(id); if (!b) bits.set(id, b = { id, f, l, i, j, m: null, sent: false, used: t }); b.used = t; return b; }, want = [];
  const ask = (b, d) => { if (!b.m && !b.sent) want.push([d, b]); return !!b.m; }, E = new THREE.Vector3(), shown = [];
  function walk(b) { if (!ask(b, 0)) return; const d = Math.max(1, b.c.distanceTo(E) - b.rad * 0.75); if (b.l < LEVELS && d < b.rad * 2.6) { const k = [0, 1, 2, 3].map((q) => bit(b.f, b.l + 1, b.i * 2 + (q & 1), b.j * 2 + (q >> 1))); let all = true; for (const q of k) if (!ask(q, d / b.rad + b.l * 0.2)) all = false; if (all) { k.forEach(walk); return; } } shown.push(b); }
  return { group: g, get ready() { return U.uFade.value >= 1; }, get waiting() { return waiting + want.length; }, off() { g.visible = false; U.uFade.value = 0; },
    // eye: where you look from (the pad's directions); Qi: those -> the picture's
    frame(dt, eye, Qi) { const far = eye.distanceTo(CHARON.at); if (far > RS * 9.2) { g.visible = false; U.uFade.value = 0; return; }
      if (!workers) workers = [0, 1].map(() => { const k = new Worker(new URL("./charon.worker.js", import.meta.url), { type: "module" }); k.onmessage = (e) => got(e.data); return k; });
      t++; toBody(eye, E); want.length = shown.length = 0; const top = [0, 1, 2, 3, 4, 5].map((f) => bit(f, 0, 0, 0)); const all = top.map((b) => ask(b, 0)).every(Boolean); if (all) top.forEach(walk); want.sort((a, b) => a[0] - b[0]); for (const [, b] of want) { if (waiting >= 6) break; b.sent = true; waiting++; workers[b.i + b.j + b.l + t & 1].postMessage([b.id, b.f, b.l, b.i, b.j, SUNB]); }
      for (const b of bits.values()) if (b.m) b.m.visible = false; const q = QB.clone().premultiply(Qi); for (const b of shown) { b.m.visible = true; b.m.quaternion.copy(q); b.m.position.copy(b.c).sub(E).applyQuaternion(q); }
      if (bits.size > 900 && t % 60 === 0) for (const b of bits.values()) if (b.m && b.l > 1 && t - b.used > 600) { g.remove(b.m); b.m.geometry.dispose(); bits.delete(b.id); }
      U.uSunV.value.set(...SUNB); U.uPl.value.copy(CHARON.at).negate().normalize().applyQuaternion(QBi); g.visible = all; U.uFade.value = all ? Math.min(1, U.uFade.value + dt * 0.25, Math.max(0, (9.2 * RS - far) / (0.5 * RS))) : 0; },
  };
}
