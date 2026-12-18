// THE INKY EXPRESS's theming (the owner, 2026-12-18: "on-ride pac-man theming"; their picks of what was offered: 1, 2 and 3):
// 1 THE MARTINI: a glass 18 m tall at the first far turn, the track going in through its wall under the rim and out the other side, an olive on a
//   pick laid across the rim right over the riders' heads, a little gin in the bottom. The holes are cut in its shader (a fragment within HR of the
//   track's path is thrown away, a bright cut edge round each), so they're exactly the train's way through, wherever the turn and the drop take it.
//   The track's own bents stop where the track is inside the glass (inBowl): the glass carries it.
// 2 THE MAZE TUNNEL: the low run home goes through a block built like the game's maze walls: black, outlined in double lines of the arcade's blue
//   neon, inside and out (roofUnder keeps the timber of the stretch crossing over it clear of its roof and of the open track at its mouths).
//   THE DOTS: lamps on the handrail posts of the middle run, eaten, with a chomp, as the train reaches them.
// 3 THE DOTS (the owner's twist on the energizers offered, 2026-12-18): energizers' globes on every handrail post of the middle run, eaten as the train
//   reaches them. (Blinking energizers on the four airtime crests came first; the owner took them out the same day.)
// Our own shapes; no character is modelled. K: the track (coastertrack.js); hz: the coaster's materials' haze and night light; night: its lamps.
import * as THREE from "three";

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const GLASS_S = 250, HR = 2.0, LIFT = 0.55; // (the hole's radius round a point LIFT above the rails, the middle of the train and its riders)
export const TUN = [449, 472], DOTS = [358, 412];
const SLOPE = 1.2, R = 7.5; // (the bowl's wall: 50 degrees, a martini's; its rim 15 m across)

export function coasterTheme(K, { hz, BASE, night }) {
  const g = new THREE.Group(), at = (s, side, up) => { const f = K.frame(s); return V3(f.p[0] + f.r[0] * side + f.u[0] * up, f.p[1] + f.r[1] * side + f.u[1] * up, f.p[2] + f.r[2] * side + f.u[2] * up); };
  // ---- 1 the martini
  const mid = at(GLASS_S, 0, LIFT), A = V3(mid.x, 0, mid.z), path = []; for (let s = GLASS_S - 26; s <= GLASS_S + 26; s += 0.8) { const c = at(s, 0, LIFT); if (Math.hypot(c.x - A.x, c.z - A.z) < R + HR + 1) path.push(c); }
  const cmax = Math.max(...path.filter((c) => Math.hypot(c.x - A.x, c.z - A.z) < R + 0.5).map((c) => c.y)), YR = cmax + 2.55, YA = YR - R * SLOPE, coneR = (y) => (y - YA) / SLOPE;
  const inBowl = (x, y, z) => Math.hypot(x - A.x, z - A.z) < coneR(y) + 0.3 && y > YA - 0.5;
  const NP = path.length, uPath = { value: path }, glassOf = (o) => { const m = hz(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.86, 0.95, 0.97), transparent: true, opacity: o, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.7, side: THREE.DoubleSide, depthWrite: false })), prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh) => { prev(sh); sh.uniforms.uPath = uPath; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGL = position;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vGL; uniform vec3 uPath[${NP}]; float gEdge = 0.;`).replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
{ float d = 1e9; for (int i = 0; i < ${NP - 1}; i++) { vec3 a = uPath[i], b = uPath[i + 1], ab = b - a; float h = clamp(dot(vGL - a, ab) / dot(ab, ab), 0., 1.); d = min(d, distance(vGL, a + ab * h)); } if (d < ${HR.toFixed(2)}) discard; gEdge = 1. - smoothstep(${HR.toFixed(2)}, ${(HR + 0.09).toFixed(2)}, d); }`)
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{ float fr = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.); diffuseColor.a = max(mix(diffuseColor.a, .8, fr), gEdge * .9); }")
        .replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.rgb += gEdge * vec3(.5, .56, .6);"); };
    const key = m.customProgramCacheKey; m.customProgramCacheKey = () => key() + "-glass" + NP; return m; };
  { const NY = 110, NS = 200, pos = [], nor = [], ix = []; /* (the bowl: a cone from just above its point to the rim, both sides drawn) */
    for (let j = 0; j <= NY; j++) { const y = YA + 0.03 + (YR - YA - 0.03) * j / NY, r = coneR(y); for (let i = 0; i <= NS; i++) { const a = i / NS * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a); pos.push(A.x + r * ca, y, A.z + r * sa); const nl = Math.hypot(1, 1 / SLOPE); nor.push(ca / nl, -1 / SLOPE / nl, sa / nl); if (j < NY && i < NS) { const k = j * (NS + 1) + i; ix.push(k, k + NS + 1, k + 1, k + 1, k + NS + 1, k + NS + 2); } } }
    const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); b.setIndex(ix); const m = new THREE.Mesh(b, glassOf(0.24)); m.renderOrder = 2; g.add(m); }
  const solidGlass = hz(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.8, 0.92, 0.95), transparent: true, opacity: 0.42, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.8, depthWrite: false }));
  { const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.09, 10, 200).rotateX(Math.PI / 2), solidGlass); rim.position.set(A.x, YR, A.z); rim.renderOrder = 3; g.add(rim);
    const stem = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [3.3, 0], [3.3, 0.12], [2.9, 0.3], [1.2, 0.42], [0.62, 0.6], [0.5, 1.4], [0.42, YA - BASE - 1.6], [0.6, YA - BASE - 0.9], [0.4, YA - BASE - 0.4], [0.15, YA - BASE + 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 48), solidGlass); stem.position.set(A.x, BASE, A.z); stem.renderOrder = 3; g.add(stem); /* (the foot, a knot under the bowl) */
    const YL = YA + 2.4, drinkM = hz(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.9, 0.86, 0.55), transparent: true, opacity: 0.55, roughness: 0.08, clearcoat: 1, emissive: new THREE.Color(0.5, 0.45, 0.2), emissiveIntensity: 0, depthWrite: false })); g.userData.drink = drinkM;
    const drink = new THREE.Mesh(new THREE.ConeGeometry(coneR(YL) - 0.03, YL - YA - 0.05, 64, 1, false).rotateX(Math.PI), drinkM); drink.position.set(A.x, (YL + YA + 0.05) / 2, A.z); drink.renderOrder = 1; g.add(drink); /* (the gin, a little in the bottom: its flat top is the cone's base) */
    // the pick, across the rim square to the track there, the olive on it over the middle
    const T = K.frame(GLASS_S).t, side = V3(-T[2], 0, T[0]).normalize(), pick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2 * R + 2, 12), hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.8, 0.62, 0.36), roughness: 0.6 })));
    const Y0 = YR + 0.15; pick.position.set(A.x, Y0, A.z); pick.quaternion.setFromUnitVectors(V3(0, 1, 0), side); g.add(pick);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), hz(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.7, 0.05, 0.05), roughness: 0.25, clearcoat: 1 }))); ball.position.copy(V3(A.x, Y0, A.z).addScaledVector(side, R + 1)); g.add(ball);
    const olive = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), hz(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.32, 0.42, 0.1), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, envMapIntensity: 1.2 }))); olive.scale.set(0.95, 1.25, 0.95); const ol = new THREE.Group(); ol.add(olive);
    const pim = hz(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.75, 0.08, 0.04), roughness: 0.4, clearcoat: 0.6 })); for (const q of [-1, 1]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 12), pim); p.scale.set(1, 0.45, 1); p.position.y = q * 1.16; ol.add(p); } /* (the pimento, out both ends where the pick runs through) */
    ol.position.set(A.x, Y0, A.z); ol.quaternion.copy(pick.quaternion); g.add(ol); }
  // ---- 2 the maze tunnel: walls of the arcade's black outlined in its blue, both ends open
  const top = (s) => K.frame(s).p[1] + 2.65, horiz = (s) => { const r = K.frame(s).r; const l = Math.hypot(r[0], r[2]); return [r[0] / l, r[2] / l]; }, OUT = 2.15, IN = 1.95;
  const roofUnder = (x, z, s) => { if (s > TUN[0] - 15 && s < TUN[1] + 15) return -99; let best = -99; for (let u = TUN[0] - 12; u <= TUN[1] + 12; u += 0.5) { const p = K.frame(u).p; if (Math.hypot(p[0] - x, p[2] - z) < OUT + 2.6) best = Math.max(best, u < TUN[0] || u > TUN[1] ? p[1] + 2.95 : top(u) + 0.3); } return best; }; /* (and the open track 12 m past each mouth, the ordinary clearance: a brace of the crossing set just over the roof ran across the track before the mouth at the riders' heads, the owner's "board in the face", 2026-12-18) */
  const darkM = hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.012, 0.012, 0.03), roughness: 0.55, side: THREE.DoubleSide }));
  { const pos = [], ix = [], quad = (a, b, c, d) => { const k = pos.length / 3; pos.push(...a, ...b, ...c, ...d); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }, pt = (s, w, y) => { const p = K.frame(s).p, [rx, rz] = horiz(s); return [p[0] + rx * w, y, p[2] + rz * w]; };
    for (let s = TUN[0]; s < TUN[1] - 1e-6; s += 0.5) { const e = Math.min(s + 0.5, TUN[1]), t0 = top(s), t1 = top(e); for (const q of [-1, 1]) { quad(pt(s, q * OUT, BASE), pt(e, q * OUT, BASE), pt(e, q * OUT, t1), pt(s, q * OUT, t0)); quad(pt(s, q * IN, BASE), pt(e, q * IN, BASE), pt(e, q * IN, t1 - 0.2), pt(s, q * IN, t0 - 0.2)); }
      quad(pt(s, -OUT, t0), pt(e, -OUT, t1), pt(e, OUT, t1), pt(s, OUT, t0)); quad(pt(s, -IN, t0 - 0.2), pt(e, -IN, t1 - 0.2), pt(e, IN, t1 - 0.2), pt(s, IN, t0 - 0.2)); }
    for (const s of TUN) { const t0 = top(s); for (const q of [-1, 1]) quad(pt(s, q * IN, BASE), pt(s, q * OUT, BASE), pt(s, q * OUT, t0), pt(s, q * IN, t0 - 0.2)); quad(pt(s, -IN, t0 - 0.2), pt(s, -OUT, t0), pt(s, OUT, t0), pt(s, IN, t0 - 0.2)); }
    const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(ix); b.computeVertexNormals(); g.add(new THREE.Mesh(b, darkM));
    // the neon: white-hot down the middle, the arcade's blue at the edges, brighter at night
    const neonM = new THREE.ShaderMaterial({ uniforms: { uK: night }, vertexShader: "varying vec3 vN, vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
      fragmentShader: "uniform float uK; varying vec3 vN, vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))); vec3 c = mix(vec3(.05, .05, 1.1), vec3(.45, .45, 2.2), pow(f, 6.)); gl_FragColor = vec4(c * (.8 + .5 * uK), 1.); }" });
    const line = (pts) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), false, "catmullrom", 0), Math.max(8, pts.length * 2), 0.032, 6), neonM));
    const run = (w, dy, fromTop) => { const o = []; for (let s = TUN[0] + 0.06; s <= TUN[1] - 0.06 + 1e-6; s += 0.5) o.push(pt(s, w, fromTop ? top(s) + dy : K.frame(s).p[1] + dy)); line(o); };
    for (const q of [-1, 1]) { run(q * (OUT + 0.02), 0.02, true); run(q * (OUT - 0.24), 0.03, true); /* (the double line round the roof) */ for (const y of [0.16, 0.4]) { const o = []; for (let s = TUN[0] + 0.06; s <= TUN[1] - 0.06 + 1e-6; s += 0.5) o.push(pt(s, q * (OUT + 0.02), BASE + y)); line(o); }
      run(q * (IN - 0.03), 0.95, false); run(q * (IN - 0.03), 1.2, false); run(q * (IN - 0.03), -0.24, true); /* (inside: at the riders' shoulders, and along the ceiling) */ }
    for (const s of TUN) { const t0 = top(s), d = s === TUN[0] ? -0.03 : 0.03, f = K.frame(s), ts = Math.hypot(f.t[0], f.t[2]), off = (p) => [p[0] + f.t[0] / ts * d, p[1], p[2] + f.t[2] / ts * d]; /* (round each mouth, twice) */
      line([pt(s, -OUT - 0.02, BASE), pt(s, -OUT - 0.02, t0 + 0.02), pt(s, OUT + 0.02, t0 + 0.02), pt(s, OUT + 0.02, BASE)].map(off)); line([pt(s, -IN + 0.03, BASE), pt(s, -IN + 0.03, t0 - 0.23), pt(s, IN - 0.03, t0 - 0.23), pt(s, IN - 0.03, BASE)].map(off)); } }
  // the dark inside, for the coaster's own materials (beachcoaster.js hz): how far in a point is, 0 outside, fading in over the first 2 m of each mouth
  const TP = []; for (let u = TUN[0]; u <= TUN[1] + 1e-6; u += (TUN[1] - TUN[0]) / 23) { const p = K.frame(u).p; TP.push(V3(p[0], p[1], p[2])); } const lo = TP.reduce((a, p) => a.min(p), TP[0].clone()), hi = TP.reduce((a, p) => a.max(p), TP[0].clone());
  const tunGLSL = (ox, oz) => `uniform vec3 uTun[${TP.length}];
float inTun(vec3 w) { w -= vec3(${ox.toFixed(2)}, 0., ${oz.toFixed(2)}); if (w.x < ${(lo.x - 3).toFixed(2)} || w.x > ${(hi.x + 3).toFixed(2)} || w.z < ${(lo.z - 3).toFixed(2)} || w.z > ${(hi.z + 3).toFixed(2)} || w.y > ${(hi.y + 3).toFixed(2)}) return 0.;
  float best = 1e9, u = 0., run = 0., y = 0.; for (int i = 0; i < ${TP.length - 1}; i++) { vec3 a = uTun[i], b = uTun[i + 1]; vec2 ab = b.xz - a.xz; float l = length(ab), h = clamp(dot(w.xz - a.xz, ab) / (l * l), 0., 1.), d = distance(w.xz, a.xz + ab * h); if (d < best) { best = d; u = run + h * l; y = mix(a.y, b.y, h); } run += l; }
  return (1. - smoothstep(${(IN - 0.15).toFixed(2)}, ${(IN + 0.05).toFixed(2)}, best)) * (1. - smoothstep(y + 2.3, y + 2.5, w.y)) * smoothstep(0., 2., u) * smoothstep(0., 2., run - u); }`;
  // ---- the dots (the owner, 2026-12-18; floating down the tunnel's middle they were "not realistic"): the energizers' globes, one on every handrail post
  // down the middle run (the X, out over its two hills), both sides, solid on, each pair going dark with a chomp (coastersound.js) just as Inky's nose
  // reaches it, so from the ground the train is eating them; back once it's well past. The posts are beachcoaster.js's: every third crosstie, 1.52 m
  // either side; each carried up to its globe by a pole of the energizers' own.
  const NT = Math.round(K.L / 0.8), DS = []; for (let i = 0; i < NT; i += 3) { const s = i * K.L / NT; if (s > DOTS[0] && s < DOTS[1]) DS.push(s); }
  const peach = new THREE.Color(0.98, 0.5, 0.42), GLOW = new THREE.Color(1, 0.42, 0.3), DIM = new THREE.Color(0.3, 0.13, 0.1), /* (their face dark, their light their color: lit by the sun as well they went white) */ postM = hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.9, 0.89, 0.86), roughness: 0.7 }));
  const dotM = hz(new THREE.MeshStandardMaterial({ color: DIM, emissive: GLOW, emissiveIntensity: 2.6, roughness: 0.4 })), offM = hz(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.8, 0.77, 0.73), roughness: 0.3 })) /* (a milky globe, unlit) */, eaten = DS.map(() => false), dotG = new THREE.SphereGeometry(0.26, 24, 14);
  const pole = (a, b) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, a.distanceTo(b), 10), postM); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); };
  const lamps = DS.map((s) => [-1, 1].map((q) => { pole(at(s, q * 1.52, 0.95), at(s, q * 1.52, 1.62)); const m = new THREE.Mesh(dotG, dotM); m.position.copy(at(s, q * 1.52, 1.86)); g.add(m); return m; }));
  let chomps = 0; /* (lamps eaten so far: coastersound.js chomps on each new one) */
  function frame(dt, S, k) { const front = S.s + 1.25;
    for (let i = 0; i < DS.length; i++) { const gone = front >= DS[i] - 0.6 && front < DS[i] + 45; if (gone !== eaten[i]) { eaten[i] = gone; if (gone && S.mode === "run") chomps++; for (const m of lamps[i]) m.material = gone ? offM : dotM; } }
    g.userData.drink.emissiveIntensity = 0.5 * k; }
  return { group: g, inBowl, roofUnder, frame, tunGLSL, uTun: { value: TP }, glass: { A, YA, YR, R }, dots: () => eaten.filter(Boolean).length, chomps: () => chomps };
}
