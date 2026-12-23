// The cabana made in Blender (the owner, 2026-12-23: "Let's try it with two more parts of the beach scene, the cabana and the palm trees"). scripts/beach/cabana.py makes it: worn teak, canvas
// on its frame, cushions blown up and a throw let fall by Blender's cloth, gathered curtains, the shade of all of it on itself. It stands in the first cabana's own frame (beachcabana.js), in the
// same places; the seats, the walking, the drink, the lantern and its flame are still that one's. The wind moves the canvas and the curtains here, on the card.
import * as THREE from "three";
import SHAPES from "./beach/cabana.bin.gz?url";
import TOWER from "./beach/tower.bin.gz?url";
import TEAK_C from "./beach/teak-c.webp?url";
import TEAK_N from "./beach/teak-n.webp?url";
import WEAVE_N from "./beach/weave-n.webp?url";
import { unpack } from "./beachcliff.js";
/* a set of shapes packed by scripts/beach/kit.py: place, way, tint, shade and wind (aX), place in its picture */
export async function shapes(url) {
  const bin = await unpack(url), n = new DataView(bin).getUint32(0, true), G = {}; let o = 4 + n; const take = (T, k) => { const a = new T(bin.slice(o, o + k * T.BYTES_PER_ELEMENT)); o += k * T.BYTES_PER_ELEMENT; return a; };
  for (const { name, v, f, lo, s } of JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n)))) { const p = take(Uint16Array, v * 3), q = take(Int8Array, v * 3), c = take(Uint8Array, v * 3), a = take(Uint8Array, v), w = take(Uint8Array, v), u = take(Int16Array, v * 2), ix = take(Uint16Array, f * 3), X = new Float32Array(v * 2), g = new THREE.BufferGeometry(); for (let i = 0; i < v; i++) { X[i * 2] = a[i] / 255; X[i * 2 + 1] = w[i] / 255 * 2; }
    g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(p, (x, i) => lo[i % 3] + x * s), 3)); g.setAttribute("normal", new THREE.BufferAttribute(Float32Array.from(q, (x) => x / 127), 3)); g.setAttribute("color", new THREE.BufferAttribute(Float32Array.from(c, (x) => (x / 255) ** 2 * 2), 3)); g.setAttribute("aX", new THREE.BufferAttribute(X, 2)); g.setAttribute("uv", new THREE.BufferAttribute(Float32Array.from(u, (x) => x / 2048), 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); G[name] = g; }
  return G;
}
export async function loadCabana(renderer) {
  const tex = (u, srgb) => new THREE.TextureLoader().loadAsync(u).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
  const [G, tower, wood, woodN, weave] = await Promise.all([shapes(SHAPES), shapes(TOWER), tex(TEAK_C, true), tex(TEAK_N), tex(WEAVE_N)]);
  return { G, tower, wood, woodN, weave };
}
/* the shade under the canvas: where the line to the sun comes through it. p and s in the cabana's own frame */
export const CANOPY = "float canopy(vec3 p, vec3 s) { if (s.y < .02) return 1.; float t = (4.02 - p.y) / s.y; if (t < 0.) return 1.; vec2 q = abs(p.xz + s.xz * t); float w = .02 + .02 * t; return 1. - smoothstep(2.27 + w, 2.27 - w, q.x) * smoothstep(2.27 + w, 2.27 - w, q.y) * .86; }";
export function dressCabana(group, P, { hz, weather, loungers }) {
  const { G } = P, u = { uCabI: { value: new THREE.Matrix4() }, uG: { value: 0 }, uWt: { value: 0 } }, own = new THREE.Group(); group.add(own); let set = false;
  const mat = (o, key, move, light, color = "") => { const m = hz(new THREE.MeshStandardMaterial({ vertexColors: true, ...o })), was = m.onBeforeCompile; m.onBeforeCompile = (sh) => { was(sh); Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aX; uniform float uG, uWt; uniform mat4 uCabI; varying float vA; varying vec3 vCab; varying vec2 vU0;").replace("#include <begin_vertex>", `#include <begin_vertex>\nvA = aX.x; vU0 = uv; ${move}`).replace("#include <fog_vertex>", "#include <fog_vertex>\nvCab = (uCabI * vec4(vHW, 1.)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform mat4 uCabI; varying float vA; varying vec3 vCab; varying vec2 vU0; ${CANOPY}`).replace("#include <color_fragment>", `#include <color_fragment>\n${color}`).replace("#include <aomap_fragment>", `#include <aomap_fragment>\n{ vec3 sL = (uCabI * vec4(uSun, 0.)).xyz; float day = smoothstep(-.03, .12, uSun.y) * (1. - uWx.x * .7), ao = smoothstep(.0, .85, vA); ${light} }`); }; m.customProgramCacheKey = () => "hz-cab-" + key; return m; };
  const solid = "float cp = canopy(vCab, sL); reflectedLight.directDiffuse *= mix(vec3(1.), vec3(1.15, .92, .78), 1. - cp) * cp * (.55 + .45 * ao); reflectedLight.directSpecular *= cp * ao; float un = smoothstep(2.6, 1.6, max(abs(vCab.x), abs(vCab.z))) * step(vCab.y, 4.); reflectedLight.indirectDiffuse *= (.16 + .84 * ao) * (1. - .22 * un); reflectedLight.indirectSpecular *= ao * ao * (1. - .5 * un);";
  const wv = P.weave.clone(); wv.repeat.set(18, 18); const cv = P.weave.clone(); cv.repeat.set(6.5, 26);
  const teak = mat({ map: P.wood, normalMap: P.woodN, roughness: 0.74, envMapIntensity: 0.9 }, "teak", "", solid), cloth = (c) => mat({ color: c, normalMap: wv, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.95, envMapIntensity: 0.9 }, "cloth", "", solid);
  const canvas = mat({ normalMap: cv, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.9, side: THREE.DoubleSide }, "canvas", `{ float w = aX.y, e = max(w - 1., 0.), ph = uWt * mix(2.2, 3.1, step(1., w)) + position.y * 1.6 + position.x * .9 + position.z * .7; transformed += normal * uG * (w > 1. ? .085 * e * (.6 + .4 * sin(ph) + .3 * sin(ph * 2.7 + position.x * 3. + position.z * 3.)) : .05 * w * (.5 + .5 * sin(ph))); }`,
    "float under = step(0., -dot(normalize(vNormal), normalize(vViewPosition)) * (gl_FrontFacing ? 1. : -1.)); under = gl_FrontFacing ? 0. : 1.; reflectedLight.directDiffuse *= mix(1., .0, under); reflectedLight.indirectDiffuse *= mix(1., .55, under) * (.4 + .6 * ao); reflectedLight.directDiffuse += diffuseColor.rgb * diffuseColor.rgb * under * day * vec3(1.5, 1.25, 1.) * max(sL.y, .12) * .95; /* (from below: the sun through the cloth) */",
    "if (vU0.x > -5.) { float q = vU0.x * .5, fw = max(fwidth(q), 1e-4), k = abs(fract(q) - .5) - .25; float st = clamp(k / fw + .5, 0., 1.); float seam = smoothstep(.035, .0, abs(k)); diffuseColor.rgb *= mix(vec3(.80, .72, .58), vec3(.50, .115, .06), st) * (1. - .16 * seam * (1. - smoothstep(.02, .08, fw))); } else diffuseColor.rgb *= vec3(.82, .75, .62);");
  const sheer = mat({ color: 0xf4efe4, roughness: 0.95, transparent: true, side: THREE.DoubleSide, depthWrite: false }, "sheer", "{ float a = aX.y / 3., ph = uWt * 1.3 + position.y * 1.6 + position.x * 2.2 + position.z * 1.7; transformed += vec3(.24, 0., -.97) * a * uG * (.65 + .35 * sin(ph) + .25 * sin(ph * 2.3 + 1.)); }",
    "float cp = canopy(vCab, sL); reflectedLight.directDiffuse *= .6 * cp; reflectedLight.directDiffuse += diffuseColor.rgb * day * vec3(1., .95, .86) * .55 * max(cp, .25) * (1. - max(dot(normalize(vNormal), normalize((viewMatrix * vec4(uSun, 0.)).xyz)), 0.) * .5); reflectedLight.indirectDiffuse *= .8;",
    "{ float nv = max(abs(dot(normalize(vNormal), normalize(vViewPosition))), .12); diffuseColor.a = 1. - pow(vColor.r < .95 ? .22 : .56, 1. / nv); } /* (a thin cloth: seen edge-on, more of it) */");
  const put = (g, m, to = own) => { const o = new THREE.Mesh(g, m); to.add(o); return o; }; put(G.teak, teak); put(G.cloth, cloth(0xffffff)); put(G.canvas, canvas); put(G.sheer, sheer).renderOrder = 8;
  for (const { x, y, z, color } of loungers) { const L = new THREE.Group(); L.position.set(x, y, z); own.add(L); put(G.lounger, teak, L); put(G.pad, cloth(color), L); }
  return { group: own, u, frame() { if (!set) { set = true; group.updateWorldMatrix(true, false); u.uCabI.value.copy(group.matrixWorld).invert(); } u.uG.value = weather().gust * Math.min(weather().wind, 2.3); u.uWt.value = weather().t; } };
}
