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
  const U = { uT: { value: 0 }, uPx: { value: 600 }, uDay: { value: 1 }, uMouth: { value: new THREE.Vector3() }, uBoat: { value: new THREE.Vector3(0, 0, 0) }, uSteady: { value: 0 } };
  { const [x, z] = F.toXZ(CURTAIN, tunC(CURTAIN)); U.uMouth.value.set(x + OFF.x, SEA + 1.5, z + OFF.z); }

  // ---- the specks (Scanner Sombre's look): each a soft round dot of a few pixels, its color by how far it is from you (gold, yellow-green, green, teal, blue,
  // indigo), wandering a little from place to place; each twinkles on its own beat, now and then one flares; near the mouth they pale with the day behind the fall
  // ---- the little lights (the owner, 2026-12-18: "little lights sparkling all over the walls, lighting your way", after a first try as Scanner Sombre's dense
  // scan that changed color as you came near: "not so dense, larger"): each its own color (in patches: lake.worker.js), a bright bead in a soft halo, most
  // breathing gently, one in five twinkling, one in fifteen shining with a four-point glint; near the mouth paled by the daylight behind the fall
  const dotM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uT, uPx, uDay, uSteady; uniform vec3 uMouth; attribute vec3 aS, aCol; varying vec3 vC; varying float vA, vG, vH, vP;
      void main() { vec3 bob = vec3(sin(uT * .23 + aS.x * 40.), sin(uT * .31 + aS.y * 40.) * .7, sin(uT * .19 + aS.z * 40.)) * .3; vec4 w = modelMatrix * vec4(position + bob, 1.), mv = viewMatrix * w; float d = -mv.z; /* (floating: drifting a little) */
        float kind = fract(aS.z * 7.31), tw = kind < .2 ? .78 + .22 * sin(uT * (.35 + .8 * aS.y) + aS.x * 6.2832) : .92 + .08 * sin(uT * (.15 + .25 * aS.y) + aS.x * 6.2832); /* (gentle: strong fast twinkles strobed in the reflection, the owner) */
        float sh = kind > .935 ? .6 * pow(.5 + .5 * sin(uT * (.18 + .25 * aS.y) + aS.x * 40.), 6.) : 0.; tw = mix(tw, .9, uSteady); sh *= 1. - uSteady; /* (in the water's reflection they hold still: twinkling there flickered, the owner) */
        float s = uPx * .16 / max(d, .1), px = clamp(s, 7., 46.); /* (orbs, not stars) */ /* (larger: the owner) */ float mag = .55 + .45 * fract(aS.y * 13.7 + aS.x); px *= .75 + .4 * mag; vH = clamp(s / 5., .35, 1.) * mag; vG = sh; vA = (.35 + .65 * tw + 2. * sh) * (.25 + 1.4 * mag) / (1. + d / 220.); /* (a star's magnitude: most faint, a few bright) */
        vC = aCol; float m = uDay * exp(-distance(w.xyz, uMouth) / 9.); vC = mix(vC, vec3(.85, .95, 1.), clamp(m, 0., .7)) * (1. + m);
        gl_PointSize = max(px * (1. + .8 * sh), 7. * uSteady); vP = gl_PointSize; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; varying float vA, vG, vH, vP; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = length(q); if (r > 1.) discard;
      float rp = r * vP * .5, cr = max(1.05, vP * .075), core = exp(-rp * rp / (cr * cr)) * 2.2, /* (the core in screen pixels, never under ~2 across: a sub-pixel core blinked in and out as you moved, the owner) */ halo = exp(-r * 5.) * .55 * vH * (1. - r), glint = vG * (exp(-abs(q.x) * 22.) + exp(-abs(q.y) * 22.)) * (1. - r) * 1.2;
      gl_FragColor = vec4(vC * vA * (core + halo + glint), 1.); }` });
  // the rock: dark, lit only by the lights near it (their glow summed per corner in the worker, a little rough by a noise of its own), so its shape shows in pools of color
  const rockM = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2,
    vertexShader: "attribute vec3 aL; varying vec3 vL, vW; void main() { vL = aL; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `varying vec3 vL, vW; float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float n(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      void main() { float g = .55 + .3 * n(vW * 1.7) + .25 * n(vW * 6.1); float lv = dot(vL, vec3(.3, .5, .2)); vec3 c = mix(vec3(lv) * vec3(.75, .9, 1.), vL, .3) * .03 * g; /* (faint, and mostly one soft tone: each light's own color pooled on the rock read as rainbow) */ /* (the floating lights' faint glow on the rock: lake.worker.js) */ gl_FragColor = vec4(c / (1. + c), 1.); }` });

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
        vec2 o = vec2(sin(p.x * .45 + p.y * .2 + uT * .22) + sin(p.y * .9 - uT * .3) * .5, sin(p.y * .5 - p.x * .15 + uT * .18) + sin(p.x * .8 + uT * .26) * .5) * .0035 + normalize(p - uBoat.xy + 1e-4) * ring * .04; /* (a plain mirror, bent by slow wide ripples: the streaks read as "wiggly lines", the owner) */
        vec3 c = vec3(0.); float wsum = 0.; for (int k = -1; k <= 1; k++) { float t = float(k), w = k == 0 ? 1. : .5; c += texture2DProj(tDiffuse, vec4(vUv.xy + (o + vec2(0., t * .0012)) * vUv.w, vUv.zw)).rgb * w; wsum += w; }
        c /= wsum; float l = dot(c, vec3(.3, .5, .2)); c = mix(c, vec3(.1, .55, .7) * l * 1.6, .45) * .42; gl_FragColor = vec4(c, 1.); }` } });
  water.rotation.x = -Math.PI / 2; { const [x, z] = F.toXZ(CAV.a - 60, CAV.c); water.position.set(x, SEA, z); } root.add(water); { const before = water.onBeforeRender; water.onBeforeRender = (...a) => { U.uSteady.value = 1; before.apply(water, a); U.uSteady.value = 0; }; } /* (the stars it mirrors hold still and a little soft) */

  // ---- made in the worker, then handed over
  const ready = new Promise((ok, no) => { const w = new Worker(new URL("./lake.worker.js", import.meta.url), { type: "module" }); w.onerror = no;
    w.onmessage = (e) => { const d = e.data; w.terminate(); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(d.pos, 3)); g.setAttribute("aL", new THREE.BufferAttribute(d.vcol, 3)); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); const rock = new THREE.Mesh(g, rockM); rock.frustumCulled = false; root.add(rock);
      const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(d.dot, 3)); pg.setAttribute("aS", new THREE.BufferAttribute(d.seed, 3)); pg.setAttribute("aCol", new THREE.BufferAttribute(d.lcol, 3)); const pts = new THREE.Points(pg, dotM); pts.frustumCulled = false; root.add(pts);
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
