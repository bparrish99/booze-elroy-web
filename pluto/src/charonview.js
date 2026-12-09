// Charon and the four small moons, drawn: squares of ground, finer the nearer you are, made by two workers while you fly (so there's nothing to wait for). Drawn right after the sky, with their own depth, which is wiped after: everything else is in front of them.
import * as THREE from "three";
import { COMMON } from "./glsl.js";
import { CHARON, SUNV } from "./globe.js";
import { moonsAt } from "./moons.js";
import { RS } from "./world.js";
import { CR, LEVELS, height, faces, ROCKS, rockHeight, SITE, PL, SUN } from "./charon.js";
import { AXES } from "./basegeo.js";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Z = V(0.36, 0.87, 0.34).normalize(), X = SUNV.clone().addScaledVector(Z, -SUNV.dot(Z)).normalize(), Y = Z.clone().cross(X), w = V(), n = V(), P_ = 8192;
// q: its own directions -> the pad's; big: how far out everything is its own size (flight.js `wide`)
const luna = { name: "CHARON", k: -1, at: CHARON.at, R: CR, r: CR, levels: LEVELS, big: RS, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)), h: height, top: 1.06 };
export const SMALL = ROCKS.map((b, k) => { const s = new THREE.Vector3(Math.sin(b.seed), Math.cos(b.seed * 1.7) * 0.6, Math.cos(b.seed * 3.1)).normalize(); return { name: b.name, k, at: V(), R: b.R, r: b.R, levels: b.levels, big: RS * 0.45, q: new THREE.Quaternion(), q0: new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), s), axis: s.clone().cross(V(0.3, 1, 0.2)).normalize(), turn: b.turn, h: (x, y, z) => rockHeight(b, x, y, z), top: 1.75 }; });
export const WORLDS = [luna, ...SMALL]; for (const b of WORLDS) b.qi = b.q.clone().invert();
// where the small ones really are just now (their directions from Pluto, and their distances, by flight.js's way of counting); they stay put for a trip
export function settle() { moonsAt(Date.now()).forEach((m, i) => { SMALL[i].at.copy(m.d).multiplyScalar(RS * (2.4 + m.km / 3150)); }); } settle();
const dq = new THREE.Quaternion(); export function spin(dt) { for (const b of SMALL) { b.a = (b.a || 0) + dt * 2 * Math.PI / b.turn; b.q.copy(b.q0).premultiply(dq.setFromAxisAngle(b.axis, b.a)); b.qi.copy(b.q).invert(); } } spin(0);
export const toBody = (P, o, b = luna) => o.copy(P).sub(b.at).applyQuaternion(b.qi), fromBody = (p, o, b = luna) => o.copy(p).applyQuaternion(b.q).add(b.at);
// the base (basegeo.js): its own directions in the pad's, where its middle is, a point of it -> the pad's
export const BASE = (() => { const v = (a) => V(...a).applyQuaternion(luna.q), X = v(AXES.x), Y = v(AXES.y), Z = v(AXES.z), P0 = fromBody(V(...SITE.n).multiplyScalar(CR + SITE.h + 0.25), V()), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const pl = CHARON.at.clone().negate().normalize().applyQuaternion(luna.qi), su = SUNV.clone().applyQuaternion(luna.qi); if (pl.distanceTo(V(...PL)) > 0.01 || su.distanceTo(V(...SUN)) > 0.01) console.error("charon.js PL / SUN no longer match globe.js", pl.toArray(), su.toArray());
  return { X, Y, Z, P0, q, qi: q.clone().invert(), at: (x, y, z, o = V()) => o.copy(P0).addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z) }; })();
export function over(P, b = luna) { toBody(P, w, b); const r = w.length(); if (r > b.R * 3) return r - b.R; n.copy(w).divideScalar(r || 1); return r - b.R - b.h(n.x, n.y, n.z); } // (how high above its ground)
export function makeCharon(shared) {
  const g = new THREE.Group(), U = { uFade: { value: 1 }, uOff: { value: V() }, uSunV: { value: V() }, uPl: { value: V() } }; g.visible = false; let workers = null, t = 0, fade = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: { ...shared, ...U },
    vertexShader: `attribute vec4 tint; uniform vec3 uOff; varying vec3 vN, vQ, vR; varying vec4 vC; void main() { vN = normal; vC = tint; vQ = position + uOff; vec4 p = modelMatrix * vec4(position, 1.0); vR = transpose(mat3(modelMatrix)) * p.xyz; gl_Position = projectionMatrix * viewMatrix * p; float w = max(gl_Position.w, 0.5); gl_Position.z = (2.0 * log(w / 0.5) / log(1.6e7) - 1.0) * gl_Position.w; }`,
    fragmentShader: COMMON + `uniform sampler2D uD1, uD2; uniform float uFade; uniform vec3 uSunV, uPl; varying vec3 vN, vQ, vR; varying vec4 vC;
    vec3 tri(sampler2D s, vec3 p, vec3 b, out vec3 g) { vec3 a = texture(s, p.yz).xyz * b.x, c = texture(s, p.zx).xyz * b.y, d = texture(s, p.xy).xyz * b.z; g = vec3(c.z + d.y, a.y + d.z, a.z + c.y); return vec3(a.x + c.x + d.x); }
    void main() { if (hash(gl_FragCoord.xy) > uFade) discard; vec3 n = normalize(vN), b = n * n; b /= b.x + b.y + b.z; float d = length(vR); vec3 v = -vR / d, g, h; vec3 alb = vC.rgb;
      float k = exp(-d / 26000.0), k1 = exp(-d / 4200.0), k2 = exp(-d / 260.0); float t = 0.0; vec3 q = vec3(0.0);
      t += k * 0.3 * tri(uD1, vQ / 2048.0, b, g).x; q += g * k * 0.5; t += k1 * 0.26 * tri(uD1, vQ / 256.0, b, h).x; q += h * k1 * 0.5; if (k2 > 0.01) { t += k2 * 0.24 * tri(uD2, vQ / 8.0, b, h).x; q += h * k2 * 0.4; float k3 = exp(-d / 45.0); if (k3 > 0.01) { t += k3 * 0.2 * tri(uD2, vQ / 1.7, b, h).x; q += h * k3 * 0.22; t += k3 * 0.1 * tri(uD1, vQ / 0.45, b, h).x; q += h * k3 * 0.1; } } // (k3: grit and pebbles up close, for the rover)
      n = normalize(n - (q - n * dot(q, n))); alb *= clamp(1.0 + t, 0.5, 1.6); float nl = mix(max(dot(normalize(vN), uSunV), 0.0), clamp((dot(n, uSunV) + 0.08) / 1.08, 0.0, 1.0), 0.5) /* (the texture's grain only shades the light the ground itself gets: with the sun so low, every grain tilted away went black, "painted on") */, nv = max(dot(n, v), 0.0);
      vec3 c = alb * SUNC * vC.a * mix(nl, 2.0 * nl / max(nl + nv, 0.05), 0.35); // (airless dust: its edge is as bright as its middle)
      c += alb * vec3(0.05, 0.047, 0.042) * (0.12 + max(dot(n, uPl), 0.0)); // (a little light off Pluto)
      c += alb * SUNC * 0.02 * smoothstep(-0.15, 0.3, dot(normalize(vN), uSunV)); gl_FragColor = vec4(c, 1.0); }` });
  const index = new THREE.BufferAttribute(new Uint16Array(faces()), 1), bits = new Map(); let waiting = 0;
  const wipe = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ colorWrite: false })); wipe.frustumCulled = false; wipe.renderOrder = -7; wipe.onAfterRender = (r) => r.clearDepth(); g.add(wipe);
  // from far off, a point of light
  const dots = new THREE.BufferGeometry(); dots.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3)); dots.setAttribute("b", new THREE.BufferAttribute(new Float32Array(4), 1)); const spots = new THREE.Points(dots, new THREE.ShaderMaterial({ uniforms: shared, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: `uniform float uPx; attribute float b; out float vB; void main() { vB = b; gl_PointSize = 4.4 * uPx; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }`, fragmentShader: `precision highp float; in float vB; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.98, 0.95) * vB * max(1.0 - r * r, 0.0), 1.0); }` })); spots.frustumCulled = false; spots.renderOrder = -8.5; g.add(spots);
  function got([id, p]) { waiting--; const b = bits.get(id); if (!b) return; const q = new THREE.BufferGeometry(), B = b.B; q.setAttribute("position", new THREE.BufferAttribute(p.pos, 3)); q.setAttribute("normal", new THREE.BufferAttribute(p.nor, 3)); q.setAttribute("tint", new THREE.BufferAttribute(p.col, 4)); q.setIndex(index); q.boundingSphere = new THREE.Sphere(V(), p.rad); const m = new THREE.Mesh(q, mat), c = V(...p.c), off = V(...p.c.map((v) => ((v % P_) + P_) % P_)); m.renderOrder = -8; m.visible = false; m.onBeforeRender = () => { U.uOff.value.copy(off); U.uSunV.value.copy(SUNV).applyQuaternion(B.qi); U.uPl.value.copy(B.at).negate().normalize().applyQuaternion(B.qi); U.uFade.value = B === luna ? fade : 1; mat.uniformsNeedUpdate = true; }; g.add(m); b.m = m; b.c = c; b.rad = p.rad; }
  const bit = (B, f, l, i, j) => { const id = `${B.k}/${f}/${l}/${i}/${j}`; let b = bits.get(id); if (!b) bits.set(id, b = { id, B, f, l, i, j, m: null, sent: false, used: t }); b.used = t; return b; }, want = [], E = V(), shown = [], q = new THREE.Quaternion();
  const ask = (b, d) => { if (!b.m && !b.sent) want.push([d, b]); return !!b.m; };
  function walk(b) { if (!ask(b, 0)) return; const d = Math.max(1, b.c.distanceTo(E) - b.rad * 0.75); if (b.l < b.B.levels && d < b.rad * 2.6) { const k = [0, 1, 2, 3].map((q) => bit(b.B, b.f, b.l + 1, b.i * 2 + (q & 1), b.j * 2 + (q >> 1))); let all = true; for (const q of k) if (!ask(q, d / b.rad + b.l * 0.2)) all = false; if (all) { k.forEach(walk); return; } } shown.push(b); }
  return { group: g, get ready() { return g.visible && fade >= 1; }, get waiting() { return waiting + want.length; }, off() { g.visible = false; fade = 0; },
    // eye: where you look from (the pad's directions); Qi: those -> the picture's
    frame(dt, eye, Qi) {
      if (!workers) workers = [0, 1].map(() => { const k = new Worker(new URL("./charon.worker.js", import.meta.url), { type: "module" }); k.onmessage = (e) => got(e.data); return k; });
      t++; want.length = 0; g.visible = true; for (const b of bits.values()) if (b.m) b.m.visible = false;
      for (const B of WORLDS) { const far = eye.distanceTo(B.at); if (B === luna ? far > RS * 9.2 : far > B.R * 900) { if (B === luna) fade = 0; continue; }
        toBody(eye, E, B); shown.length = 0; const top = [0, 1, 2, 3, 4, 5].map((f) => bit(B, f, 0, 0, 0)), all = top.map((b) => ask(b, 0)).every(Boolean); if (all) top.forEach(walk); q.copy(B.q).premultiply(Qi); for (const b of shown) { b.m.visible = true; b.m.quaternion.copy(q); b.m.position.copy(b.c).sub(E).applyQuaternion(q); }
        if (B === luna) fade = all ? Math.min(1, fade + dt * 0.25, Math.max(0, (9.2 * RS - far) / (0.5 * RS))) : 0; }
      want.sort((a, b) => a[0] - b[0]); for (const [, b] of want) { if (waiting >= 6) break; b.sent = true; waiting++; workers[b.i + b.j + b.l + t & 1].postMessage([b.id, b.f, b.l, b.i, b.j, SUNV.clone().applyQuaternion(luna.qi).toArray(), b.B.k]); }
      const high = eye.length() > RS + 60000; SMALL.forEach((b, i) => { w.copy(b.at).sub(eye); const d = w.length(); w.divideScalar(d); const r = eye.dot(w), hid = r < 0 && eye.lengthSq() - r * r < RS * RS, c = V().copy(luna.at).sub(eye), s = c.dot(w), hid2 = s > 0 && s < d && c.lengthSq() - s * s < CR * CR, px = b.R / d; dots.attributes.b.array[i] = !high || (hid && -r < d) || hid2 ? 0 : 2.4 * Math.sqrt((1 - w.dot(SUNV)) / 2) * Math.min(1, 0.35 + px * 700) * Math.max(0, Math.min(1, (0.006 - px) / 0.003)); w.applyQuaternion(Qi).multiplyScalar(50).toArray(dots.attributes.position.array, i * 3); }); dots.attributes.position.needsUpdate = dots.attributes.b.needsUpdate = true;
      if (bits.size > 900 && t % 60 === 0) for (const b of bits.values()) if (b.m && b.l > 1 && t - b.used > 600) { g.remove(b.m); b.m.geometry.dispose(); bits.delete(b.id); } },
  };
}
