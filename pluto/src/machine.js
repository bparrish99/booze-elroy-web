// The BOOZE ELROY machine's pictures and its glass, wherever one stands.
import * as THREE from "three";
const PI = Math.PI, FONT = "'Arial Narrow','Helvetica Neue',Arial,sans-serif", canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; return [c, x]; };
export function machineArt(img, banner) { // the sign, the side, the panel
  const spr = (x, n, dx, dy, s) => x.drawImage(img, (n - 1) % 12 * 16, Math.floor((n - 1) / 12) * 16, 16, 16, dx, dy, s, s), pac = (x, cx, cy, r, open = 0.55, a = 0) => { x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, a + open, a + 2 * PI - open); x.fill(); };
  const [mc, mx] = canvas(620, 210); mx.fillStyle = "#d8480a"; mx.fillRect(0, 0, 620, 210); mx.drawImage(banner, 4, 4, 191, 40, 14, 14, 592, 182);
  const [cc, cx] = canvas(400, 900); { cx.fillStyle = "#e8a80c"; cx.fillRect(0, 0, 400, 900); cx.fillStyle = "#d4380c"; cx.beginPath(); cx.moveTo(0, 520); cx.lineTo(400, 330); cx.lineTo(400, 430); cx.lineTo(0, 620); cx.fill(); cx.fillStyle = "#14141c"; cx.beginPath(); cx.moveTo(0, 620); cx.lineTo(400, 430); cx.lineTo(400, 900); cx.lineTo(0, 900); cx.fill(); spr(cx, 100, 60, 590, 250); cx.fillStyle = "#14141c"; cx.save(); cx.scale(-1, 1); pac(cx, -270, 225, 84, 0.6, 0); /* (back from the front edge, which cuts in under the screen: at 175 / 95 he was cut off there, the owner's catch) */ cx.restore(); }
  const [jc, jx] = canvas(620, 240); jx.fillStyle = "#14141c"; jx.fillRect(0, 0, 620, 240); jx.strokeStyle = "#e8a80c"; jx.lineWidth = 6; jx.strokeRect(14, 14, 592, 212); for (let i = 0; i < 11; i++) if (i !== 5) { jx.fillStyle = "#ffb897"; jx.beginPath(); jx.arc(60 + i * 50, 196, 6, 0, 7); jx.fill(); } jx.fillStyle = "#cfc6ae"; jx.font = `700 20px ${FONT}`; jx.textAlign = "center"; jx.fillText("1 PLAYER", 110, 160); // (no second player, the owner: "sadly")
  return [mc, cc, jc];
}
export function machineGlass(sc, game) {
  const shot = new THREE.Mesh(new THREE.PlaneGeometry(sc.w, sc.h), new THREE.ShaderMaterial({ uniforms: { uArt: { value: game || null }, uOn: { value: game ? 1 : 0 } }, vertexShader: "varying vec2 v; varying vec3 vW, vN; void main() { v = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform sampler2D uArt; uniform float uOn; varying vec2 v; varying vec3 vW, vN;
      void main() { vec2 p = v * 2.0 - 1.0, q = p * (1.0 + 0.035 * p.yx * p.yx) * 1.02, e = smoothstep(vec2(1.0), vec2(0.985), abs(q)); vec2 t = q * 0.5 + 0.5; vec3 c = pow(texture2D(uArt, t).rgb, vec3(2.2)); float px = fwidth(t.y) * 288.0, l = 0.5 - 0.5 * cos(t.y * 288.0 * 6.2832); c *= mix(1.0, 0.72 + 0.5 * l, smoothstep(0.6, 0.25, px)); c *= 1.35; c = min(c, 0.9 + (c - 0.9) * 0.5) + vec3(0.006, 0.007, 0.009); c *= e.x * e.y * uOn * (1.0 - 0.15 * dot(p, p) * 0.5);
      // the glass itself (the owner, 2026-12-09: clean, "but maybe subtly reflect the light of the room"; smudges and dust were tried and dropped):
      // a soft band of the room's light that slides as you move, and a little more from above, where the lights are
      vec3 r = reflect(normalize(vW - cameraPosition), normalize(vN)); vec2 s = v + r.xy * 0.45;
      float band = exp(-pow((s.x * 0.8 + s.y * 0.6 - 0.95) * 3.2, 2.0)), above = smoothstep(-0.3, 0.9, r.y);
      c += vec3(1.0, 0.9, 0.78) * (0.0007 + 0.008 * band + 0.0025 * above) * e.x * e.y;
      gl_FragColor = vec4(c, 1.0); }` }));
  const yw = sc.yaw || 0; shot.position.set(sc.at[0] - 0.008 * Math.cos(yw), sc.at[1], sc.at[2] + 0.008 * Math.sin(yw)); shot.rotation.set(-sc.lean, -PI / 2 + yw, 0, "YXZ"); /* (yaw: a machine turned from facing -x) */ shot.updateMatrixWorld(); const out = new THREE.Vector3(0, 0, 1).transformDirection(shot.matrixWorld);
  return { shot, out };
}
export function glassAt(sc, w, h) { const k = h / (2 * Math.max(0.5, 0.5 * 0.86 / Math.max(0.2, w / h)) * Math.tan(31 * PI / 180)), a = sc.w * k, b = sc.h * k; return { x: (w - a) / 2, y: (h - b) / 2, w: a, h: b }; }
