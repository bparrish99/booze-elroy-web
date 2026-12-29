// The foam on the beach's water (beach.js; the owner's wife, 2026-12-12: "the water didn't look good"): one tiling picture, made on the graphics card as the beach loads.
// r: the foam as a height, high along the walls of its bubbles, low in their middles, so raising a threshold through it (foamAt in FOAM) opens holes, then leaves a
// net, then torn strands, as real foam dies; g: fine bubbles; b: the net of light the ripples throw on the bottom (caustics); a: soft patches.
import * as THREE from "three";
import LACE from "./beach/water-lace.webp?url";
import CHURN from "./beach/water-churn.webp?url";
import AO from "./beach/water-ao.webp?url";
// the foam made in Blender (the owner, 2026-12-23: "them breaking waves still look, you know, like something from 1998"): scripts/beach/water.py. lace: in the same four parts as the
// first one's (r, g, b, a, below); churn: the boiling whitewater, which way it faces (rg), its height (b), its shade (a)
export async function loadWater(renderer) {
  const [l, c, a] = await Promise.all([LACE, CHURN, AO].map((u) => new THREE.TextureLoader().loadAsync(u))); for (const t of [l, c, a]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  const sc = new THREE.Scene(), cam = new THREE.Camera(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), was = renderer.getRenderTarget(); q.frustumCulled = false; sc.add(q);
  const pack = (t, last) => { const N = 1024, rt = new THREE.WebGLRenderTarget(N, N, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: 8 }), m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: t }, a: { value: a } }, vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `uniform sampler2D t, a; varying vec2 v; void main() { gl_FragColor = vec4(texture2D(t, v).rgb, texture2D(a, v).${last}); }` }); q.material = m; renderer.setRenderTarget(rt); renderer.render(sc, cam); m.dispose(); return rt.texture; };
  const lace = pack(l, "g"), churn = pack(c, "r"); renderer.setRenderTarget(was); q.geometry.dispose(); for (const t of [l, c, a]) t.dispose(); return { lace, churn };
}
export function foamTexture(renderer, N = 1024) {
  const rt = new THREE.WebGLRenderTarget(N, N, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: 8 });
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `varying vec2 v;
    uint hs(uvec2 q) { uint h = (q.x * 1597334677u) ^ (q.y * 3812015801u); h *= 1597334677u; h ^= h >> 16; h *= 2246822519u; h ^= h >> 13; return h; }
    vec2 h2(vec2 c, float n, float s) { vec2 w = mod(c, n); uint a = hs(uvec2(w + s * 64.)), b = hs(uvec2(w + s * 64. + 31.)); return vec2(float(a), float(b)) / 4294967295.; }
    float vt(vec2 p, float n, float s) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i, n, s).x, h2(i + vec2(1, 0), n, s).x, f.x), mix(h2(i + vec2(0, 1), n, s).x, h2(i + vec2(1, 1), n, s).x, f.x), f.y); }
    float fb(vec2 u, float n, float s) { float a = .5, r = 0.; for (int i = 0; i < 5; i++) { r += a * vt(u * n, n, s + float(i)); n *= 2.; a *= .5; } return r; }
    vec2 cell(vec2 p, float n, float s) { vec2 i = floor(p), f = p - i; float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), d = o + .08 + .84 * h2(i + o, n, s) - f; float q = length(d); if (q < a) { b = a; a = q; } else if (q < b) b = q; } return vec2(a, b); }
    float wall(vec2 u, float n, float s) { vec2 c = cell(u * n, n, s); return 1. - clamp((c.y - c.x) * 1.5, 0., 1.); } /* (1 on the wall between two bubbles, 0 in the middle) */
    void main() { vec2 w = vec2(fb(v, 4., 1.), fb(v, 4., 9.)) - .5, w2 = vec2(fb(v, 12., 17.), fb(v, 12., 25.)) - .5, u = v + w * .16 + w2 * .035;
      float big = wall(u, 9., 33.), mid = wall(u + w2 * .02, 21., 41.), small = wall(v + w2 * .02, 52., 49.), pat = smoothstep(.25, .75, fb(v, 5., 57.));
      float h = pow(big, 2.2) * .5 + pow(mid, 2.) * .3 + small * .14 + pat * .3 - .06;
      vec2 c = v + w * .1; float ca = pow(wall(c, 8., 65.), 5.) + .5 * pow(wall(c + w2 * .05, 15., 73.), 5.);
      gl_FragColor = vec4(clamp(h, 0., 1.), small * .6 + .4 * wall(v, 101., 81.), clamp(ca, 0., 1.), pat); }` });
  const sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), cam = new THREE.Camera(), was = renderer.getRenderTarget(); q.frustumCulled = false; sc.add(q); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(was); m.dispose(); q.geometry.dispose(); return rt.texture;
}
// GLSL, after beach.js COMMON (swell, power, runup, shoreZ). Where a drop of water on the surface started from, so the foam rides with it: drawn up the sand by each
// run-up (the water between the edge and 14 m out stretches), pushed in by the breaker, sliding back after; every wave its own piece of the picture (k).
export const FOAM = /* glsl */ `
uniform sampler2D uFoamT;
vec2 foamAt(vec2 p, float k) { vec4 a = texture2D(uFoamT, p / 8.3 + vec2(k * .37, k * .61)), b = texture2D(uFoamT, vec2(p.y * .6 - p.x * .8, p.x * .6 + p.y * .8) / 3.7 + vec2(k * .23, .4)); return vec2(a.r * .68 + b.r * .38, b.g); }
vec3 foamN(vec2 p, float k, vec2 gx, vec2 gy) { /* (the same, its mip chosen by hand: left to the card, a line of wrong pixels ran wherever the picture changes; z: a broad, soft lumpiness) */ mat2 r = mat2(-.8, .6, .6, .8); vec4 a = textureGrad(uFoamT, p / 8.3 + vec2(k * .37, k * .61), gx / 8.3, gy / 8.3), b = textureGrad(uFoamT, r * p / 3.7 + vec2(k * .23, .4), r * gx / 3.7, r * gy / 3.7); return vec3(a.r * .68 + b.r * .38, b.g, a.a * .5 + b.a * .5); }
float cut(float h, float c, float soft) { float t = mix(1.02, -.02 - soft, clamp(c, 0., 1.)); return smoothstep(t, t + soft, h); } // (how much foam is left at coverage c: 1 a solid sheet, .5 a net, .2 strands)
vec3 drop(vec2 p, float v, float run) { float e = -run / .035, m = v < 14. ? 14. * (v - e) / (14. - e) : v, f = swell(p.x, max(v, 0.)) + .05 * (1. - smoothstep(6., 12., v)), k = floor(f), ph = f - k; m += (2.2 * smoothstep(0., .25, ph) - 3. * smoothstep(.25, 1., ph)) * smoothstep(0., 8., v); return vec3(p.x + .25 * sin(p.y * .9 + uT * .3), m, k); }
// the foam a wave leaves lying on the sand as it slides back: how much of it is here (h: the sand's height over the sea's level, up: how far above the water now). The sand draws it, and so does the last of the
// water before its edge, where the sliding foam comes to rest: the two pictures met in a straight cut line, "another layer of thin water appears to wash over it going back up the sand" (the owner, 2026-12-28)
float stranded(vec2 p, float v, float h, float up) { float f = swell(p.x, 0.) + .05, k = floor(f), q = f - k, peak = reach(k, p.x), left = smoothstep(.53, .62, q * uLam) * (1. - smoothstep(.8, .98, q)) * smoothstep(0., .03, peak - h) * (1. - smoothstep(.0, .16, up)); if (left <= 0.) return 0.; vec3 dp = drop(p, v, peak); vec2 fh = foamAt(dp.xy, dp.z); return cut(fh.x, .3 * left, .3) * .7 * (.5 + .5 * fh.y); }
float web(vec2 p) { vec2 d = vec2(uT * .031, uT * .024); p += .35 * vec2(sin(p.y * .9 + uT * .7), sin(p.x * .8 - uT * .6)); float w = min(texture2D(uFoamT, p / 4.1 + d).b, texture2D(uFoamT, vec2(p.y, -p.x) / 4.9 - d.yx).b), f = min(texture2D(uFoamT, p / 2.3 - d * 1.3).b, texture2D(uFoamT, vec2(-p.y, p.x) / 2.7 + d.yx * 1.2).b); return pow(w, 1.7) * 1.35 + pow(f, 1.5) * .5; } // (light on the bottom: two nets sliding over each other)
`;
