// The base on Charon brought to life (basegeo.js: its shapes). Walk, sit, lie on the bed under Pluto, play the machine, back out through the airlock.
import * as THREE from "three";
import { makePlace } from "./place.js";
import * as BG from "./basegeo.js";
import { machineArt, machineGlass } from "./machine.js";
import { smooth } from "./world.js";
import BBAKE from "./deep/base-bake.bin?url";
import SPR from "../../assets/sprites/spr16.png?inline";
import BANNER from "../../assets/images/banner.png?inline";
const PI = Math.PI, tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, picture = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
export async function makeBase(renderer) {
  const [img, banner] = await Promise.all([picture(SPR), picture(BANNER)]), [mc, cc, jc] = machineArt(img, banner), D = Object.fromEntries(BG.DOMES.map((d) => [d.n, [d.x, 1.6, d.z]]));
  // the glass you can see is there (the owner: it felt "open-to-no-air outdoor"): a faint blue-grey tint, and the room's warm light reflected, stronger at a slant
  const pane = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: "varying vec3 vN; varying vec3 vV; varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; varying vec3 vW; void main() { float c = abs(dot(normalize(vN), normalize(vV))), f = pow(1.0 - c, 2.5); float streak = 0.5 + 0.5 * sin(vW.x * 0.9 + vW.y * 2.3 + vW.z * 0.7); vec3 refl = mix(vec3(0.55, 0.5, 0.42), vec3(0.95, 0.85, 0.7), streak); gl_FragColor = vec4(mix(vec3(0.16, 0.2, 0.24), refl, f), 0.13 + 0.55 * f); }" });
  const P = await makePlace(renderer, { build: BG.build, bake: BBAKE, maps: { marquee: tex(mc), cab: tex(cc), panel: tex(jc) }, probes: { lock: [-2, 1.4, 0], spine: [11, 1.4, 0], out: [-14, 2, 0], ...D }, thick: 0.0003, haze: [0, 0, 0], pane }), g = P.geo;
  P.scene.background = null; P.machine = machineGlass(g.screen, null); P.scene.add(P.machine.shot); P.reflect(); P.cab = g.cab;
  const me = P.me; P.atMachine = () => !P.sit && P.facing(g.cab.x, g.cab.z + 0.55, 1.9, 0.6) && me.z > g.cab.z + 0.5; P.atHatch = () => !P.sit && P.facing(BG.AIR.x0, 0, 1.8, 0.4); P.nearCab = () => me.x > 20;
  // where you can sit (or lie): x, z, which way you face, eye height, and how far up you look
  const SITS = [...[-1.5, 1.5].flatMap((z) => [-0.8, 0, 0.8].map((d) => [29 - 0.6 + 0.06, z + d, 0, 1.18, 0.12])), ...[-0.7, 0, 0.7].map((d) => { const a = -PI / 2 + 0.25, c = Math.cos(a), s = Math.sin(a); return [30.4 + 0.06 * c + s * d, -3.4 - 0.06 * s + c * d, -a, 1.18, 0.1]; }), ...[0, 1, 2].map((i) => [29 - 1.1 + i * 1.1, 5.0 - 0.85, PI / 2, 1.5, 0]),
    [19.65, -10.6, 0, 0.85, 0.6, "lie"], [22.7, -8.8, 0.52, 1.2, 0], ...g.seats]; P.sit = null;
  P.atSeat = () => SITS.filter((s) => Math.hypot(s[0] - me.x, s[1] - me.z) < (s[5] ? 1.8 : 1.35) && Math.cos(Math.atan2(s[1] - me.z, s[0] - me.x) - me.yaw) > 0.35).sort((a, b) => Math.hypot(a[0] - me.x, a[1] - me.z) - Math.hypot(b[0] - me.x, b[1] - me.z))[0];
  P.sitDown = (s) => { P.sit = { s, t: 0, from: [me.x, me.z, me.y, me.yaw, me.pitch], up: false }; me.vx = me.vz = 0; }; P.getUp = () => { if (P.sit && P.sit.t >= 1 && !P.sit.up) Object.assign(P.sit, { up: true, t: 0 }); };
  function seated(dt, k) { const S = P.sit, { s, from } = S, a = Math.atan2(Math.sin(s[2] - from[3]), Math.cos(s[2] - from[3])); if (S.t < 1) { const was = smooth(0, 1, S.t); S.t = Math.min(1, S.t + dt / (s[5] ? 1.3 : 0.8)); const q = smooth(0, 1, S.t), w = S.up ? 1 - q : q; me.x = from[0] + (s[0] - from[0]) * w; me.z = from[1] + (s[1] - from[1]) * w; me.y = (s[3] - 1.66) * w; if (!S.up) { me.yaw += a * (q - was); me.pitch += (s[4] - from[4]) * (q - was); } me.bob = 0; } else if (S.up) { P.sit = null; me.y = 0; } else { S.w = (S.w || 0) + dt; if (k.go || k.side) P.getUp(); } }
  P.frame = (dt, k, camera, playing, sound) => { if (P.sit) seated(dt, k); else P.move(dt, k, () => sound && sound.step(0.5)); P.look(dt, camera, playing); if (sound) sound.frame(0, 1); };
  return P;
}
