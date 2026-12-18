// Behind the big waterfall (the owner, 2026-12-18): row straight through the falling water and the world changes shape behind it: a long winding tunnel, dark,
// then a vast underground lake. The look is the owner's picture from Scanner Sombre: the rock itself black, its shape traced by countless specks of colored
// light, gold close by, then green, teal and blue into the distance, every one twinkling; the lake a still black mirror of them. Its own scene (shore.js swaps
// it in inside the fall's whiteout), set where it really is behind the cliff in the beach's own coordinates, so the boat simply goes on.
// The shape is lakeshape.js (one carvable solid); it is made in lake.worker.js the first time the boat comes near the fall.
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { frameOf, blocked, tunC, tunW, tunTop, SEA, CAV } from "./lakeshape.js";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const CURTAIN = -1.8; // (a: where the falling water hangs across the mouth, seen from inside)

export function makeLake(renderer, { fall, OFF }) {
  const F = frameOf(fall), scene = new THREE.Scene(), root = new THREE.Group(); root.position.set(OFF.x, 0, OFF.z); scene.add(root); scene.background = new THREE.Color(0x000000);
  scene.add(new THREE.AmbientLight(0x6f94b8, 0.16)); const fill = new THREE.DirectionalLight(0x7fc8d8, 0.1); fill.position.set(0, 1, 0); scene.add(fill); // (just enough to make out the boat: the specks give no light)
  const U = { uT: { value: 0 }, uPx: { value: 600 }, uDay: { value: 1 }, uMouth: { value: new THREE.Vector3() }, uBoat: { value: new THREE.Vector3(0, 0, 0) } };
  { const [x, z] = F.toXZ(CURTAIN, tunC(CURTAIN)); U.uMouth.value.set(x + OFF.x, SEA + 1.5, z + OFF.z); }

  // ---- the specks (Scanner Sombre's look): each a soft round dot of a few pixels, its color by how far it is from you (gold, yellow-green, green, teal, blue,
  // indigo), wandering a little from place to place; each twinkles on its own beat, now and then one flares; near the mouth they pale with the day behind the fall
  const dotM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    // (the owner, 2026-12-18: "fewer, slightly larger, and some should twinkle and shimmer / shine": most hold steady, breathing a little; one in five twinkles;
    // one in fifteen shines, swelling and flickering fast with a soft four-point glint)
    vertexShader: `uniform float uT, uPx, uDay; uniform vec3 uMouth; attribute vec3 aS; varying vec3 vC; varying float vA, vG;
      vec3 pal(float d) { d = max(d, 0.); vec3 c = mix(vec3(1., .62, .14), vec3(.75, .92, .2), smoothstep(2., 9., d)); c = mix(c, vec3(.15, .85, .4), smoothstep(8., 20., d)); c = mix(c, vec3(.1, .75, .8), smoothstep(18., 40., d)); c = mix(c, vec3(.18, .4, 1.), smoothstep(38., 75., d)); return mix(c, vec3(.32, .2, .85), smoothstep(80., 150., d)); }
      void main() { vec4 w = modelMatrix * vec4(position, 1.), mv = viewMatrix * w; float d = -mv.z, wob = 1. + .28 * sin(w.x * .045 + w.y * .07 + 1.3) * sin(w.z * .05 - w.y * .03 + aS.z * 1.5);
        float kind = fract(aS.z * 7.31), tw = kind < .2 ? .5 + .5 * sin(uT * (.8 + 2.4 * aS.y) + aS.x * 6.2832) : .82 + .18 * sin(uT * (.25 + .4 * aS.y) + aS.x * 6.2832);
        float sh = kind > .935 ? pow(.5 + .5 * sin(uT * (.35 + .5 * aS.y) + aS.x * 40.), 6.) * (.7 + .3 * sin(uT * 23. + aS.x * 90.)) : 0.;
        float s = uPx * .011 / max(d, .1), px = clamp(s, 2., 3.5); vG = sh; vA = (.3 + .7 * tw + 2.2 * sh) * clamp(s / 2., .6, 1.) * (.55 + .45 * smoothstep(1.5, 8., d)) / (1. + d / 260.);
        vC = pal(d * wob); float m = uDay * exp(-distance(w.xyz, uMouth) / 9.); vC = mix(vC, vec3(.85, .95, 1.), clamp(m, 0., .8)) * (1. + 1.4 * m);
        gl_PointSize = px * (1. + 3. * sh); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; varying float vA, vG; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard;
      float k = 1. + 3. * vG, core = max(1. - r * k * k, 0.), glint = vG * (exp(-abs(q.x) * 18.) + exp(-abs(q.y) * 18.)) * (1. - sqrt(r)); gl_FragColor = vec4(vC * vA * (core * core + glint * .6), 1.); }` });
  // the rock: pure black, only there to hide what's behind it (pushed back a hair, so the specks on it are never lost in it)
  const rockM = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });

  // ---- the curtain: the fall seen from behind, across the tunnel's mouth: streaks of water racing down, lit by whatever daylight is out there
  const cw = (tunW(CURTAIN) + 2.5) * 2, ch = tunTop(CURTAIN) - SEA + 2.5, curtain = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch, 1, 1), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: "varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform float uT, uDay; varying vec2 vU; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float x = vU.x * 34., y = vU.y; float s = n(vec2(x, y * 3. + uT * 2.3)) * .55 + n(vec2(x * 2.7, y * 7. + uT * 4.1)) * .3 + n(vec2(x * 7., y * 16. + uT * 7.)) * .15;
        float sheet = smoothstep(.25, .75, s), edge = smoothstep(0., .08, vU.x) * smoothstep(1., .92, vU.x), foot = smoothstep(.28, 0., vU.y);
        vec3 day = mix(vec3(.03, .05, .09), vec3(.34, .4, .48), uDay); float a = clamp((.55 + .45 * sheet + foot * .4) * edge, 0., 1.);
        gl_FragColor = vec4(day * (.45 + .9 * sheet + .6 * foot), a); }` }));
  { const [x, z] = F.toXZ(CURTAIN, tunC(CURTAIN)); curtain.position.set(x, SEA - 0.5 + ch / 2, z); curtain.rotation.y = -Math.atan2(F.C[1], F.C[0]); root.add(curtain); curtain.renderOrder = 2; }

  // ---- the lake: a still black mirror (the specks and the boat in it), barely stirring, rings spreading from the boat as it moves
  const water = new Reflector(new THREE.PlaneGeometry(800, 800), { textureWidth: 1024, textureHeight: 1024, clipBias: 0.003, multisample: 0, shader: {
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: U.uT, uBoat: U.uBoat },
    vertexShader: "uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main() { vUv = textureMatrix * vec4(position, 1.); vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; uniform vec3 uBoat; varying vec4 vUv; varying vec3 vW;
      // (not a perfect mirror: the owner, 2026-12-18, the lights above and their reflection were "too similar". So each speck's image is drawn out into a
      // short wavering streak, as lights on water are, the surface breathes with slow ripples that bend it, and it's darker and sunk into a deep blue-green)
      void main() { vec2 p = vW.xz; float d = distance(p, uBoat.xy), ring = uBoat.z * exp(-d / 5.) * sin(d * 3.2 - uT * 3.5) * smoothstep(0., 2.5, d);
        vec2 o = vec2(sin(p.x * .7 + uT * .4) + sin(p.y * 1.3 - uT * .55) * .6, sin(p.y * .6 + uT * .35) + sin(p.x * 1.1 + uT * .5) * .6) * .006 + vec2(sin(p.y * 4.1 + uT * 1.3), 0.) * .0025 + normalize(p - uBoat.xy + 1e-4) * ring * .04;
        vec3 c = vec3(0.); float wsum = 0.; for (int k = -5; k <= 5; k++) { float t = float(k), w = exp(-t * t / 12.); vec2 q = vUv.xy + (o + vec2(sin(t * 1.7 + p.x * 2. + uT) * .0015, t * .0042)) * vUv.w; c += texture2DProj(tDiffuse, vec4(q, vUv.zw)).rgb * w; wsum += w; }
        c /= wsum; float l = dot(c, vec3(.3, .5, .2)); c = mix(c, vec3(.1, .55, .7) * l * 1.6, .45) * .42; gl_FragColor = vec4(c, 1.); }` } });
  water.rotation.x = -Math.PI / 2; { const [x, z] = F.toXZ(CAV.a - 60, CAV.c); water.position.set(x, SEA, z); } root.add(water);

  // ---- made in the worker, then handed over
  const ready = new Promise((ok, no) => { const w = new Worker(new URL("./lake.worker.js", import.meta.url), { type: "module" }); w.onerror = no;
    w.onmessage = (e) => { const d = e.data; w.terminate(); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(d.pos, 3)); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); const rock = new THREE.Mesh(g, rockM); rock.frustumCulled = false; root.add(rock);
      const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(d.dot, 3)); pg.setAttribute("aS", new THREE.BufferAttribute(d.seed, 3)); const pts = new THREE.Points(pg, dotM); pts.frustumCulled = false; root.add(pts);
      api.dots = d.dot.length / 3; ok(api); }; w.postMessage({ fall }); });

  let T = 0; const size = new THREE.Vector2();
  const api = { scene, root, ready, F, dots: 0, on: false,
    ac: (x, z) => F.toAC(x, z), // (beach local x, z -> a, c)
    // the boat's world in here (beachboat.js): the rock at the water, and the water dead flat
    world: { hit: (x, z) => { const [a, c] = F.toAC(x, z); return blocked(a, c, 0.9); }, surface: () => SEA, out: true },
    // how far in, 0 at the curtain to 1 well into the tunnel; how open, 0 in the tunnel to 1 out on the lake
    depth(x, z) { const [a] = F.toAC(x, z); return sm(CURTAIN, 22, a); }, open(x, z) { const [a, c] = F.toAC(x, z), u = (a - CAV.a) / CAV.ra, v = (c - CAV.c) / CAV.rc; return sm(1.05, 0.8, Math.hypot(u, v)); },
    mouth(x, z, yaw) { const dx = U.uMouth.value.x - OFF.x - x, dz = U.uMouth.value.z - OFF.z - z, d = Math.hypot(dx, dz); return [d, (dx * -Math.sin(yaw) + dz * Math.cos(yaw)) / Math.max(d, 1)]; }, // (how far back to the fall, and which side it's on)
    frame(dt, camera, boat, night) { T += dt; U.uT.value = T; renderer.getDrawingBufferSize(size); U.uPx.value = size.y / (2 * Math.tan(camera.fov * Math.PI / 360)); U.uDay.value = 1 - 0.9 * night;
      if (boat) U.uBoat.value.set(boat.x + OFF.x, boat.z + OFF.z, clamp(Math.abs(boat.v) / 3, 0, 1)); } };
  return api;
}
