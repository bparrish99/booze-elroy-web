// Behind the big waterfall (the owner, 2026-12-18): row straight through the falling water and the world changes shape behind it: a long winding tunnel, dark,
// then a vast underground lake. The look is the owner's picture from Scanner Sombre: the rock itself black, its shape traced by countless specks of colored
// light, gold close by, then green, teal and blue into the distance, every one twinkling; the lake a still black mirror of them. Its own scene (shore.js swaps
// it in inside the fall's whiteout), set where it really is behind the cliff in the beach's own coordinates, so the boat simply goes on.
// The shape is lakeshape.js (one carvable solid); it is made in lake.worker.js the first time the boat comes near the fall.
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { frameOf, blocked, tunC, tunW, tunTop, SEA, CAV, LSPOT, lookDir, FILL } from "./lakeshape.js";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const CURTAIN = -1.8; // (a: where the falling water hangs across the mouth, seen from inside)

export function makeLake(renderer, { fall, OFF }) {
  const F = frameOf(fall), scene = new THREE.Scene(), root = new THREE.Group(); root.position.set(OFF.x, 0, OFF.z); scene.add(root); scene.background = new THREE.Color(0x000000);
  scene.add(new THREE.AmbientLight(0x6f94b8, 0.16)); const fill = new THREE.DirectionalLight(0x7fc8d8, 0.1); fill.position.set(0, 1, 0); scene.add(fill); // (just enough to make out the boat: the specks give no light)
  const U = { uT: { value: 0 }, uPx: { value: 600 }, uDay: { value: 1 }, uMouth: { value: new THREE.Vector3() }, uBoat: { value: new THREE.Vector3(0, 0, 0) }, uSteady: { value: 0 }, uFig: { value: 1 }, uGlow: { value: 0 }, uOver: { value: 0 }, uDim: { value: 0 } };
  { const [x, z] = F.toXZ(CURTAIN, tunC(CURTAIN)); U.uMouth.value.set(x + OFF.x, SEA + 1.5, z + OFF.z); }

  // ---- the specks (Scanner Sombre's look): each a soft round dot of a few pixels, its color by how far it is from you (gold, yellow-green, green, teal, blue,
  // indigo), wandering a little from place to place; each twinkles on its own beat, now and then one flares; near the mouth they pale with the day behind the fall
  // ---- the little lights (the owner, 2026-12-18: "little lights sparkling all over the walls, lighting your way", after a first try as Scanner Sombre's dense
  // scan that changed color as you came near: "not so dense, larger"): each its own color (in patches: lake.worker.js), a bright bead in a soft halo, most
  // breathing gently, one in five twinkling, one in fifteen shining with a four-point glint; near the mouth paled by the daylight behind the fall
  const dotM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uT, uPx, uDay, uSteady, uFig, uGlow, uOver, uDim; uniform vec3 uMouth; attribute vec3 aS, aCol; attribute float aW; varying vec3 vC; varying float vA, vG, vH, vP;
      void main() { vec3 bob = vec3(sin(uT * .23 + aS.x * 40.), sin(uT * .31 + aS.y * 40.) * .7, sin(uT * .19 + aS.z * 40.)) * .3; float pic = step(aW, 0.); bob *= 1. - pic; /* (the picture's lights hold perfectly still) */ vec4 w = modelMatrix * vec4(position + bob, 1.), mv = viewMatrix * w; float d = -mv.z; /* (floating: drifting a little) */
        float kind = fract(aS.z * 7.31), tw = kind < .2 ? .78 + .22 * sin(uT * (.35 + .8 * aS.y) + aS.x * 6.2832) : .92 + .08 * sin(uT * (.15 + .25 * aS.y) + aS.x * 6.2832); /* (gentle: strong fast twinkles strobed in the reflection, the owner) */
        float sh = kind > .935 ? .6 * pow(.5 + .5 * sin(uT * (.18 + .25 * aS.y) + aS.x * 40.), 6.) : 0.; tw = mix(tw, .9, uSteady); sh *= 1. - uSteady; tw = mix(tw, .95, pic * uGlow); sh *= 1. - pic * uGlow; /* (the picture's lights steady as they brighten) */ /* (in the water's reflection they hold still: twinkling there flickered, the owner) */
        float s = uPx * .16 * abs(aW) / max(d, .1), far = smoothstep(30., 260., d), px = clamp(s, mix(mix(7., 3., far), 2.5, step(aW, 0.)), 46.); /* (far: the far ones shrink, fade and cool, as distant lights in haze; they piled up as a bright wall, which reads as near and dense: the owner, 2026-12-18, the cavern "doesn't FEEL" huge) */ /* (the picture's lights may be small: they're each a game pixel) */ /* (orbs, not stars) */ /* (larger: the owner) */ float mag = .55 + .45 * fract(aS.y * 13.7 + aS.x); px *= (.75 + .4 * mag) * mix(mix(1., .5, far), 1., pic * uGlow); /* (smaller with distance; the picture's back to its own size as it glows) */ vH = clamp(s / 5., .35, 1.) * mag * mix(1., .08, step(aW, 0.)); /* (the picture's lights without halos, or they run together) */ vG = sh; vA = (.35 + .65 * tw + 2. * sh) * (.25 + 1.4 * mag) * mix(1. / (1. + pow(d / 95., 1.7)), 1. / (1. + d / 220.), pic * uGlow) * mix(1., uFig, pic) * (1. - .6 * pic * step(.085, aS.z)); /* (no brighter than the rest: they'd give the place away; the five's dimmer still, every pixel a light) */ /* (the five's lights dimmer: every pixel a light, they glared white) */ /* (the picture's lights a touch brighter: far off, and they go as the game comes) */ /* (a star's magnitude: most faint, a few bright) */
        vC = mix(aCol, vec3(.42, .55, .85) * dot(aCol, vec3(.4)), .5 * far * (1. - pic * uGlow)); float m = uDay * exp(-distance(w.xyz, uMouth) / 9.); vC = mix(vC, vec3(.85, .95, 1.), clamp(m, 0., .7)) * (1. + m);
        gl_PointSize = max(px * (1. + .8 * sh), 7. * uSteady); vP = gl_PointSize; gl_Position = projectionMatrix * mv;
        vA *= (1. + 1.6 * pic * uGlow) * (1. - .5 * uDim * (1. - pic)); /* (the cavern's own lights halved while the game shows, under the veil (about 10% in all; 7% was "TOO much"): a veil over points of light barely read as dimming, the owner) */ /* (as the maze comes in they brighten to it smoothly, as the garden's flowers glow up: the owner) */
        #ifdef OVER
        vA *= pic * uOver; if (pic < .5) gl_Position = vec4(2., 2., 2., 1.); /* (only the picture's lights, again, over the dimming: they stay bright while the cavern goes dark) */
        #endif
        }`,
    fragmentShader: `varying vec3 vC; varying float vA, vG, vH, vP; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = length(q); if (r > 1.) discard;
      float rp = r * vP * .5, cr = max(1.05, vP * .075), core = exp(-rp * rp / (cr * cr)) * 2.2, /* (the core in screen pixels, never under ~2 across: a sub-pixel core blinked in and out as you moved, the owner) */ halo = exp(-r * 5.) * .55 * vH * (1. - r), glint = vG * (exp(-abs(q.x) * 22.) + exp(-abs(q.y) * 22.)) * (1. - r) * 1.2;
      gl_FragColor = vec4(vC * vA * (core + halo + glint), 1.); }` });
  const overM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, defines: { OVER: 1 }, vertexShader: dotM.vertexShader, fragmentShader: dotM.fragmentShader });
  // the rock: dark, lit only by the lights near it (their glow summed per corner in the worker, a little rough by a noise of its own), so its shape shows in pools of color
  // the landmarks' glow (the owner, 2026-12-18: "all the pillars and stuff are pitch black ... pulse with a very faint electric glow, to show where they are"): each
  // column, stalagmite and stalactite (FILL) breathes a faint electric blue, a slow band of it running up and down, veined by a drifting noise; the walls stay dark
  const LAND = FILL.map((f) => { const [x, z] = F.toXZ(f.a, f.c); return new THREE.Vector4(x, z, f.r * 1.2 + (f.k === "col" ? 9 : 3), f.w || 0); }); U.uLand = { value: LAND };
  const rockM = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2, /* (no slope factor: the mirror sees the walls' feet edge on, and it pushed them back so far the lights behind showed through: the owner) */
    vertexShader: "attribute vec3 aL; attribute float aK; varying vec3 vL, vW, vO; varying float vK; void main() { vL = aL; vK = aK; vO = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uDim, uT; uniform vec4 uLand[${LAND.length}]; varying vec3 vL, vW, vO; varying float vK; float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float n(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      void main() { float g = .55 + .3 * n(vW * 1.7) + .25 * n(vW * 6.1); float lv = dot(vL, vec3(.3, .5, .2)); vec3 c = mix(vec3(lv) * vec3(.75, .9, 1.), vL, .3) * .03 * g * (1. - .5 * uDim); /* (faint, and mostly one soft tone: each light's own color pooled on the rock read as rainbow) */ /* (the floating lights' faint glow on the rock: lake.worker.js) */
        /* (then "more visible ... a pulsing, swirling sort of blue-green, brighter ... so you can see them through all the blinky lights": the owner) */
        float e = 0., sw = 0.; for (int i = 0; i < ${LAND.length}; i++) { vec4 L = uLand[i]; vec2 dv = vO.xz - L.xy; float k = 1. - smoothstep(L.z + 6., L.z + 14., length(dv)); if (k > 0.) { float br = .5 + .5 * sin(uT * .6 + L.w * 2.3), band = .5 + .5 * sin(vO.y * .06 - uT * .9 + L.w * 5.), ang = atan(dv.y, dv.x);
          float s2 = .5 + .5 * sin(ang * 9. + L.w * 7. + 2.5 * n(vO * vec3(.08, .012, .08)) + .4 * sin(uT * .3 + L.w)); /* (streaks running down its length: height, not a spiral's soft blobs) */ float v = k * (.3 + .7 * br) * (.45 + .55 * band); if (v > e) { e = v; sw = s2; } } } /* (a spiral of color turning round each one as it breathes) */
        e *= vK; /* (only on the landmark's own rock: the roof round a stalactite's root glowed too, mushroom caps) */ if (e > 0.) { float vein = smoothstep(.3, .85, n(vO * vec3(.2, .06, .2) + vec3(0., uT * .06, 0.))); vec3 tint = mix(vec3(.02, .42, .4), vec3(.06, .22, .62), sw); c += tint * e * (.35 + .65 * vein) * (.35 + .65 * sw) * .55 * (1. - .7 * uDim); } gl_FragColor = vec4(c / (1. + c), 1.); }` });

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
        vec2 sl = vec2(0.); for (int i = 0; i < 6; i++) { float fi = float(i), L = 7.3 * pow(.66, fi), a = fi * 2.4 + .3, k = 6.2832 / L, w = sqrt(9.8 * k) * .55; vec2 dr = vec2(cos(a), sin(a)); sl += dr * cos(dot(dr, p) * k - w * uT + fi * 1.7) * .028 * (1. - .08 * fi); } /* (a gentle living surface: six small swells of every size at their own (slowed) water speeds, never still: the owner, it was "dead still") */
        float far = 1. / (1. + distance(vW, cameraPosition) / 25.); vec2 o = vec2(sin(p.x * .45 + p.y * .2 + uT * .22) + sin(p.y * .9 - uT * .3) * .5, sin(p.y * .5 - p.x * .15 + uT * .18) + sin(p.x * .8 + uT * .26) * .5) * .0035 + sl * .03 * (.3 + .7 * far) + normalize(p - uBoat.xy + 1e-4) * ring * .04; /* (a plain mirror, bent by slow wide ripples: the streaks read as "wiggly lines", the owner) */
        vec3 c = vec3(0.); float wsum = 0.; for (int k = -1; k <= 1; k++) { float t = float(k), w = k == 0 ? 1. : .5; c += texture2DProj(tDiffuse, vec4(vUv.xy + (o + vec2(0., t * .0012)) * vUv.w, vUv.zw)).rgb * w; wsum += w; }
        c /= wsum; c *= .88 + .5 * (sl.x + sl.y) * (.4 + .6 * far); /* (the swells catch the light a little) */ float l = dot(c, vec3(.3, .5, .2)); c = mix(c, vec3(.1, .55, .7) * l * 1.6, .45) * .42;
        /* (depth: deep blues and greens faintly echoing up from below, wide soft patches drifting past each other, most looking down near you, gone at the grazing far where the mirror takes over: the owner, 2026-12-18, "a little depth and flavor") */
        vec2 q = p + sl * 6.; float b1 = sin(q.x * .220 + q.y * .155 + uT * .100) + sin(q.x * -.133 + q.y * .284 - uT * .082) + sin(q.x * .407 - q.y * .076 + uT * .066) * .6, g1 = sin(q.x * .187 - q.y * .238 - uT * .092) + sin(q.x * .320 + q.y * .112 + uT * .076) + sin(-q.x * .097 + q.y * .436 - uT * .058) * .6;
        float bk = smoothstep(-.8, 2., b1), gk = smoothstep(.2, 2.2, g1) * (1. - .6 * bk), look = clamp(far * 2.2, 0., 1.);
        c += (vec3(.0006, .0025, .011) * bk + vec3(.0005, .0065, .0035) * gk) * (.35 + .65 * look); gl_FragColor = vec4(c, 1.); }` } });
  water.rotation.x = -Math.PI / 2; { const [x, z] = F.toXZ(CAV.a - 60, CAV.c); water.position.set(x, SEA, z); } root.add(water); { const before = water.onBeforeRender; water.onBeforeRender = (...a) => { U.uSteady.value = 1; before.apply(water, a); U.uSteady.value = 0; }; } /* (the stars it mirrors hold still and a little soft) */

  // ---- made in the worker, then handed over
  const ready = new Promise((ok, no) => { const w = new Worker(new URL("./lake.worker.js", import.meta.url), { type: "module" }); w.onerror = no;
    w.onmessage = (e) => { const d = e.data; w.terminate(); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(d.pos, 3)); g.setAttribute("aL", new THREE.BufferAttribute(d.vcol, 3)); g.setAttribute("aK", new THREE.BufferAttribute(d.land, 1)); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); const rock = new THREE.Mesh(g, rockM); rock.frustumCulled = false; root.add(rock);
      const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(d.dot, 3)); pg.setAttribute("aS", new THREE.BufferAttribute(d.seed, 3)); pg.setAttribute("aCol", new THREE.BufferAttribute(d.lcol, 3)); pg.setAttribute("aW", new THREE.BufferAttribute(d.wsz, 1)); const pts = new THREE.Points(pg, dotM); pts.frustumCulled = false; root.add(pts); const over = new THREE.Points(pg, overM); over.frustumCulled = false; over.renderOrder = 998.5; over.visible = false; root.add(over); api.over = over;
      api.dots = d.dot.length / 3; api.picLights = d.made; ok(api); }; w.postMessage({ fall }); });

  // ---- THE PICTURE's spot and the game (the owner, 2026-12-18): where the eye must be (beach local), the way to look, and the game's own picture on the screen's plane,
  // over everything, its black see-through, a dark feathered panel behind it (as the garden's: gardenwitness.js)
  const SP = (() => { const [x, z] = F.toXZ(LSPOT.a, LSPOT.c), f = lookDir(112, 144), fx = F.D[0] * f[0] + F.C[0] * f[1], fz = F.D[1] * f[0] + F.C[1] * f[1], h = Math.hypot(fx, fz); return { x, z, y: LSPOT.y, yaw: Math.atan2(fz, fx), pitch: Math.atan2(f[2], h), f: new THREE.Vector3(fx, f[2], fz) }; })();
  // pinned to the window, not the world: placed in the world, every hair the boat settled moved it a fraction of a pixel and the walls "shivered" (the owner); sampled
  // sharp but even (each game pixel's edge blended over one screen pixel), so no wall comes out a pixel wider than its twin
  const SV = "uniform vec4 uR; varying vec2 vU; void main() { vU = uv; gl_Position = vec4(uR.xy + uv * uR.zw, 0.0, 1.0); }";
  const ov = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uArt: { value: null }, uFade: { value: 0 }, uHush: { value: 0 }, uR: { value: new THREE.Vector4() }, uS: { value: 2 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: SV,
    fragmentShader: "uniform sampler2D uArt; uniform float uFade, uHush, uS; varying vec2 vU; void main() { vec2 g = vU * vec2(224.0, 288.0), f = floor(g), r = clamp((fract(g) - 0.5) * uS + 0.5, 0.0, 1.0); vec3 c = texture2D(uArt, (f + r) / vec2(224.0, 288.0)).rgb; float a = max(c.r, max(c.g, c.b)); if (a < 0.01) discard; vec2 px = vec2(g.x, 288.0 - g.y); if (uHush > 0.5 && px.x > 64.0 && px.x < 168.0 && px.y > 108.0 && px.y < 124.0) { vec3 n = texture2D(uArt, (f + 0.5) / vec2(224.0, 288.0)).rgb; vec3 m = max(max(texture2D(uArt, (f + vec2(1.5, 0.5)) / vec2(224.0, 288.0)).rgb, texture2D(uArt, (f + vec2(-0.5, 0.5)) / vec2(224.0, 288.0)).rgb), max(texture2D(uArt, (f + vec2(0.5, 1.5)) / vec2(224.0, 288.0)).rgb, texture2D(uArt, (f + vec2(0.5, -0.5)) / vec2(224.0, 288.0)).rgb)); if ((n.r < 0.5 && n.g > 0.5 && n.b > 0.5) || (m.r < 0.5 && m.g > 0.5 && m.b > 0.5 && n.r + n.g + n.b < 0.3)) discard; } /* (by the game's own pixels, and their blended edges: the outline still read) */ /* (PLAYER ONE, as in the garden: READY only) */ float al = smoothstep(0.0, 0.12, a); gl_FragColor = vec4(pow(c, vec3(2.2)) / max(al, 0.01) * 0.85, al * uFade); }" }));
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uFade: { value: 0 }, uR: { value: new THREE.Vector4(-1, -1, 2, 2) }, uG: { value: new THREE.Vector4() } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: SV,
    fragmentShader: "uniform float uFade; uniform vec4 uG; varying vec2 vU; void main() { vec2 q = (vU * 2.0 - 1.0 - uG.xy) / uG.zw, e = min(q, 1.0 - q); float k = smoothstep(-0.03, 0.02, min(e.x, e.y)); gl_FragColor = vec4(0.0, 0.0, 0.0, mix(0.8, 0.9, k) * uFade); }" })); /* (the whole cavern dimmed while you play, darker still behind the game: the owner; half was too little to notice) */
  for (const [m, r] of [[veil, 998], [ov, 999]]) { m.renderOrder = r; m.frustumCulled = false; m.visible = false; scene.add(m); }
  let T = 0; const size = new THREE.Vector2();
  const api = { scene, root, ready, F, dots: 0, on: false, spot: SP,
    setGame(tx) { ov.material.uniforms.uArt.value = tx; }, hush(on) { ov.material.uniforms.uHush.value = on ? 1 : 0; }, show(k) { U.uDim.value = k; ov.material.uniforms.uFade.value = k; veil.material.uniforms.uFade.value = k; ov.visible = k > 0.001 && !!ov.material.uniforms.uArt.value; veil.visible = k > 0.001; }, figs(k) { U.uFig.value = k; }, glow(k) { U.uGlow.value = k; U.uOver.value = k; if (api.over) api.over.visible = k > 0.001; },
    glassAt(w, h) { const b = h * Math.tan(LSPOT.half) / Math.tan(31 * Math.PI / 180), a = b * 224 / 288; return { x: (w - a) / 2, y: (h - b) / 2, w: a, h: b }; },
    pin(w, h, dpr) { const r = api.glassAt(w, h), R = [r.x / w * 2 - 1, 1 - (r.y + r.h) / h * 2, r.w / w * 2, r.h / h * 2]; ov.material.uniforms.uR.value.set(...R); veil.material.uniforms.uG.value.set(...R); ov.material.uniforms.uS.value = r.h * dpr / 288; }, /* (the game's rect on the window, each frame) */ /* (the game's place on the window, locked at the spot: the view is 62 degrees tall) */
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
