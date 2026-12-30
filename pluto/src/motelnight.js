// THE MOTEL's small hours, for whoever sits out all night (the owner, 2026-12-29: "I'm gonna be sittin' out front all night by the dumpster ... What other variety can we bring out there"):
// moths at the walk's lamps, and now and then, at some odd hour, a TV going behind the curtains of a room that had gone dark. (A raccoon was on the list: "no raccoon, that could be cheesy".)
import * as THREE from "three";
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const N = 34;
export function makeNight(scene, { rooms, lamps, spillM, wall, parked }) {
  // ---- moths: too quick to see plainly: a soft brown blur of wings, drawn out along the way it flies, only as bright as the lamp it's near, never sitting still (on the wall they looked like flecks of paper again). Each keeps losing
  // the lamp and finding it again. How many, and at which lamps, is new every visit and drifts through the night. (First they were two flat pale triangles each: "the moths don't work for me, they look like paper scraps", the owner, 2026-12-29)
  const G = new THREE.InstancedBufferGeometry(); { const q = new THREE.PlaneGeometry(2, 2); G.index = q.index; G.setAttribute("position", q.attributes.position); } G.instanceCount = N; const at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); G.setAttribute(n, a); return a; }, aP = at("aP"), aV = at("aV"), aK = at("aK"), P = new THREE.Vector3(), uPx = { value: 0.001 };
  /* aP: where, how big; aV: how it's moving, how open its wings; aK: the light on it, how much of it shows, which one */
  const swarm = new THREE.Mesh(G, new THREE.ShaderMaterial({ uniforms: { uPx }, transparent: true, depthWrite: false, fog: false, vertexShader: `#include <common>
    #include <logdepthbuf_pars_vertex>
    attribute vec4 aP, aV, aK; uniform float uPx; varying vec2 vQ; varying vec4 vK; varying float vW;
    void main() { vQ = position.xy; vK = aK; vW = aV.w; vec3 to = cameraPosition - aP.xyz; float d = length(to); to /= max(d, 0.01); vec3 X, Y; float s = aP.w, l = s;
      { vec3 v = aV.xyz - to * dot(aV.xyz, to); float sp = length(v); Y = sp > 0.02 ? v / sp : normalize(cross(to, vec3(1.0, 0.0, 0.01))); X = normalize(cross(Y, to)); l = s * 0.7 + min(sp, 2.0) * 0.011; }
      float px = d * uPx * 1.3, k = max(1.0, px / s), m = max(1.0, px / l); vK.y /= k * m; vec4 mvPosition = viewMatrix * vec4(aP.xyz + X * position.x * s * k + Y * position.y * l * m, 1.0); gl_Position = aK.y < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mvPosition;
      #include <logdepthbuf_vertex>
    }`, fragmentShader: `#include <common>
    #include <logdepthbuf_pars_fragment>
    varying vec2 vQ; varying vec4 vK; varying float vW;
    void main() {
      #include <logdepthbuf_fragment>
      float x = abs(vQ.x), y = vQ.y, a; vec3 c = mix(vec3(0.3, 0.21, 0.13), vec3(0.42, 0.33, 0.23), fract(vK.w * 7.3));
      { float o = 0.2 + 0.4 * vW, e = smoothstep(1.0, 0.55, max(x, abs(y))), body = exp(-(x * x * 45.0 + y * y * 3.2)), wing = exp(-((x - o) * (x - o) * 11.0 + y * y * 4.5)); a = min(1.0, 0.75 * body + 0.42 * wing) * e; c *= 1.0 - 0.45 * body; }
      a *= vK.y; if (a < 0.004) discard; gl_FragColor = vec4(c * vec3(1.0, 0.78, 0.5) * vK.x, a); }` })); swarm.frustumCulled = false; swarm.renderOrder = 6; scene.add(swarm);
  const moths = Array.from({ length: N }, () => ({ at: null, p: new THREE.Vector3(), v: new THREE.Vector3(), ph: Math.random() * 9, s: 1, r: 1, tone: 1, go: 0, k: Math.random() }));
  let crowd = [], drawT = 0; const liked = () => { crowd = lamps.map(() => (Math.random() < 0.55 ? rnd(0.4, 3.2) ** 1.3 : 0)); const k = lamps.length - 1; if (Math.random() < 0.8) crowd[k] = rnd(1.5, 4); }, choose = () => { const t = crowd.reduce((a, b) => a + b, 0); let q = Math.random() * (t || 1); for (let i = 0; i < lamps.length; i++) if ((q -= crowd[i]) < 0) return lamps[i]; return null; };
  const settle = (m, l) => { m.at = l; m.s = rnd(0.009, 0.017); m.r = rnd(0.16, 0.5); m.tone = rnd(0.55, 1); m.go = rnd(60, 400); m.p.copy(l).add(P.set(rnd(-1, 1), rnd(-0.6, 0.5), rnd(0.2, 1.4))); m.v.set(0, 0, 0); };
  // ---- a TV at an odd hour: its blue light out through the curtains onto the walk
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6).rotateX(-Math.PI / 2), spillM); spill.renderOrder = 4; spill.position.y = wall.step + 0.012; scene.add(spill); let tvT = 0;
  return { moths, get tvIn() { return tvT; }, set tvIn(v) { tvT = v; },
    fresh() { liked(); drawT = rnd(200, 700); tvT = rnd(300, 5400); for (const m of moths) { m.at = null; m.go = rnd(0, 3); } },
    frame(dt, rate, hr, dusk, rain, eye) { uPx.value = 1.1 / Math.max(300, innerHeight * Math.min(2, devicePixelRatio || 1)); /* (about a dot, a meter off) */
      const late = hr >= 0.4 && hr < 5.4, on = rooms.find((r) => r.st === "tv"); if (late && !on && (tvT -= dt * rate) < 0) { const L = rooms.filter((r) => r.st === "dark" && r.n < 109 && parked().some((c) => c.n === r.n)), r = L[Math.floor(Math.random() * L.length)]; if (r) { r.st = "tv"; r.t = rnd(900, 5200); } tvT = rnd(2400, 11000); } /* (only where someone's staying) */
      spillM.opacity = on && on.n < 109 ? 0.3 * dusk * (on.s || 0) : 0; if (on) { spill.position.x = on.wx; spill.position.z = wall.z + 0.95; }
      if ((drawT -= dt) < 0) { drawT = rnd(200, 900); const i = Math.floor(Math.random() * crowd.length); crowd[i] = crowd[i] ? 0 : rnd(0.4, 3); }
      const want = Math.round(clamp(crowd.reduce((a, b) => a + b, 0) * 1.6, 0, N) * sm(0.5, 0.95, dusk) * (1 - sm(0.02, 0.12, rain)) * (hr > 4 && hr < 12 ? 0.6 : 1)); let k = Math.min(dt, 0.05);
      for (let i = 0; i < N; i++) { const m = moths[i]; if ((m.go -= dt) < 0) { if (m.at && Math.random() < 0.5) { m.at = null; m.go = rnd(5, 40); } else { const l = i < want ? choose() : null; if (l) settle(m, l); else { m.at = null; m.go = rnd(5, 25); } } } if (m.at && i >= want && m.go > 6) m.go = rnd(0, 6);
        if (!m.at || Math.abs(m.at.x - eye.x) > 45 || Math.abs(eye.z) > 40) { aK.setXYZW(i, 0, 0, 0, 0); continue; }
        const l = m.at, d = P.copy(l).sub(m.p), q = d.length(); let beat = 0;
        { const pull = 5 * (q - m.r) / (0.3 + q); m.v.addScaledVector(d, pull * k / Math.max(q, 0.05)); P.set(d.z, 0, -d.x).multiplyScalar((i % 2 ? 1 : -1) * 3.2 * k / Math.max(q, 0.1)); m.v.add(P); const j = 26 * Math.sqrt(k) * 0.16; m.v.x += rnd(-j, j); m.v.y += rnd(-j, j); m.v.z += rnd(-j, j); m.v.multiplyScalar(Math.exp(-k * 1.9)); m.p.addScaledVector(m.v, k); m.ph += dt * rnd(75, 115);
          if (m.p.z < wall.z + 0.05) { m.p.z = wall.z + 0.05; m.v.z = Math.abs(m.v.z) * 0.6; } beat = 0.5 + 0.5 * Math.sin(m.ph); }
        const near = 1 / (1 + (q / 0.5) ** 2); aP.setXYZW(i, m.p.x, m.p.y, m.p.z, m.s * 1.25); aV.setXYZW(i, m.v.x, m.v.y, m.v.z, clamp(beat, 0, 1)); aK.setXYZW(i, (0.1 + 1.15 * near) * m.tone * dusk, 0.62 * sm(0.03, 0.4, near), 0, m.k); }
      for (const a of [aP, aV, aK]) a.needsUpdate = true; } };
}
