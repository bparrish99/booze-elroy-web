// The picture's last steps, shared by Pluto (main.js) and the beach on its own (shore.js): the glow, then the lens (exposure, a darker rim, the tone curve, grain)
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
export function makeLens(renderer, scene, camera) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), comp = new EffectComposer(renderer, rt), pass = new RenderPass(scene, camera); comp.addPass(pass);
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.75, 1.0); comp.addPass(bloom);
  const hp = bloom.materialHighPassFilter, cap = bloom.highPassUniforms.uCap = { value: 60000 }; hp.uniforms.uCap = cap; hp.fragmentShader = "uniform float uCap;\n" + hp.fragmentShader.replace("vec4 texel = texture2D( tDiffuse, vUv );", "vec4 texel = texture2D( tDiffuse, vUv ); if (!(texel.r + texel.g + texel.b >= 0.0)) texel = vec4(0.0, 0.0, 0.0, 1.0); texel.rgb = min(max(texel.rgb, vec3(0.0)), vec3(uCap));"); // (one bad pixel, spread by the glow, flashed the whole screen)
  const last = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uDeep: { value: 0 } }, vertexShader: `varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uT, uDeep; varying vec2 v; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { vec3 c = texture2D(tDiffuse, v).rgb * 1.5; if (!(c.r + c.g + c.b >= 0.0)) c = vec3(0.0); c *= 1.0 - 0.35 * dot(v - 0.5, v - 0.5) * 1.6; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3((1.0 + uDeep) / 2.2)); /* (uDeep: the beach's sunsets, darker and richer: beach.js day.deep) */ c += (h(gl_FragCoord.xy + fract(uT) * 917.0) - 0.5) * 0.022; gl_FragColor = vec4(c, 1.0); }` }); comp.addPass(last);
  return { rt, comp, pass, bloom, cap, last }; }
// a place made ready a little a frame, before it's first seen (2026-12-12; its first frame froze for ~3 s: all its shaders and shapes were handed to the graphics card
// in one go): the shaders first, in the background, then each piece drawn once, out of sight, a few a frame (layer 31: only that piece and the lights)
export function* warmBeach(renderer, camera, B, ms = 5) { // (ms: how long each frame may take over it)
  const t = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }), draw = (fn) => { const was = renderer.getRenderTarget(); renderer.setRenderTarget(t); try { fn(); } catch (e) { console.warn(e); } renderer.setRenderTarget(was); }, L = 31, c = new THREE.PerspectiveCamera(62, 1, 0.05, 14000), list = []; let done = false;
  draw(() => { renderer.compileAsync(B.scene, camera).catch(() => {}).then(() => { done = true; }); }); for (let i = 0; !done && i < 600; i++) yield;
  B.scene.traverse((o) => { if (o.isLight) o.layers.enable(L); else if (o.isMesh || o.isPoints || o.isLine || o.isSprite) list.push(o); }); c.layers.set(L); c.position.copy(B.root.position); c.updateMatrixWorld(); yield; B.warm(); yield;
  while (list.length) { const t0 = performance.now(); do { const o = list.shift(), m = o.layers.mask, f = o.frustumCulled; o.layers.enable(L); o.frustumCulled = false; const was = B.scene.matrixWorldAutoUpdate; B.scene.matrixWorldAutoUpdate = false; draw(() => renderer.render(B.scene, c)); B.scene.matrixWorldAutoUpdate = was; o.layers.mask = m; o.frustumCulled = f; } while (list.length && performance.now() - t0 < ms); yield; }
  t.dispose();
}
