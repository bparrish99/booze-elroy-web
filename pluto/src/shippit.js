// The cockpit's furniture (the owner, 2026-12-10: "very very plain ... more 'space ship cockpit' and less 'squares with a number on it'"): two side panels
// angled at the pilot (analog gauges with live needles, toggle switches, a guarded red one, knobs, status lights), the annunciator strip on the brow
// and a glow along the brow's lip. In the pit's own directions (shipgeo.js: x ahead, y up, z right, the eye at 0).
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const FONT = "'DejaVu Sans Mono',Consolas,Menlo,monospace", V = (x, y, z) => new THREE.Vector3(x, y, z);
const canvasTex = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, x: c.getContext("2d"), t }; };
const facing = (pos) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(V(0, -0.03, 0), pos, V(0, 1, 0))); // (its +z toward the eye)
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };

export function dressPit(pit, { trim, worn, soft }) {
  const ticks = [];
  // ---- a side panel: a plate facing the pilot, painted (labels, gauge faces, seams, screws), with real needles, switches and lights on it
  const PW = 0.22, PH = 0.15, PX = 510, PY = Math.round(PX * PH / PW), m = PW / PX; // (canvas pixels to metres)
  const P = (px, py, z = 0) => [(px / PX - 0.5) * PW, (0.5 - py / PY) * PH, z];
  function gaugeFace(x, cx, cy, r, label, red) { // 270 degrees of scale, 0 at lower left
    const g = x.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r); g.addColorStop(0, "#14181a"); g.addColorStop(1, "#050607"); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    x.strokeStyle = "#5d636b"; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, r + 3, 0, 7); x.stroke();
    const A = (f) => Math.PI * (0.75 + 1.5 * f); if (red) { x.strokeStyle = "rgba(255,70,40,.9)"; x.lineWidth = 7; x.beginPath(); x.arc(cx, cy, r * 0.84, A(0.8), A(1)); x.stroke(); }
    for (let i = 0; i <= 20; i++) { const a = A(i / 20), big = i % 4 === 0; x.strokeStyle = big ? "#d8f5e6" : "#7d9a8c"; x.lineWidth = big ? 3.5 : 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * (big ? 0.68 : 0.76), cy + Math.sin(a) * r * (big ? 0.68 : 0.76)); x.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9); x.stroke(); }
    x.fillStyle = "#cfeedd"; x.font = `700 ${Math.round(r * 0.2)}px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle"; for (let i = 0; i <= 5; i++) { const a = A(i / 5); x.fillText(String(i * 2), cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5); }
    x.fillStyle = "#8fb8a4"; x.font = `600 ${Math.round(r * 0.17)}px ${FONT}`; x.fillText(label, cx, cy + r * 0.62); }
  function sidePanel(s, at, paint, kit) {
    const g = new THREE.Group(); g.position.copy(at); g.quaternion.copy(facing(at)); pit.add(g);
    const box = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.016, PH + 0.016, 0.03).translate(0, 0, -0.016), trim); g.add(box);
    const T = canvasTex(PX, PY), x = T.x; x.fillStyle = "#1a1c20"; x.fillRect(0, 0, PX, PY); for (let i = 0; i < 2600; i++) { const k = 22 + Math.random() * 10; x.fillStyle = `rgba(${k},${k + 1},${k + 3},.5)`; x.fillRect(Math.random() * PX, Math.random() * PY, 2, 2); } // (a little grain)
    x.strokeStyle = "#0b0c0e"; x.lineWidth = 3; x.strokeRect(8, 8, PX - 16, PY - 16); x.strokeStyle = "#33373d"; x.lineWidth = 1.5; x.strokeRect(11, 11, PX - 22, PY - 22);
    for (const [a, b] of [[22, 22], [PX - 22, 22], [22, PY - 22], [PX - 22, PY - 22]]) { x.fillStyle = "#4b5058"; x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); x.strokeStyle = "#16181b"; x.lineWidth = 2; x.beginPath(); x.moveTo(a - 5, b); x.lineTo(a + 5, b); x.stroke(); }
    paint(x); const face = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: T.t, roughness: 0.75, metalness: 0.2, emissive: 0xffffff, emissiveMap: T.t, emissiveIntensity: 0.22 })); face.position.z = 0.0005; g.add(face);
    return kit(g); }
  const needle = (g, px, py, r) => { const n = new THREE.Group(); n.position.set(...P(px, py, 0.004)); n.add(new THREE.Mesh(new THREE.BoxGeometry(0.0022, r * m * 0.86, 0.0015).translate(0, r * m * 0.43 - 0.004, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.75, 0.25) })), new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 14).rotateX(Math.PI / 2), worn)); const glass = new THREE.Mesh(new THREE.CircleGeometry(r * m * 1.02, 32), new THREE.MeshStandardMaterial({ color: 0x0a0c0e, roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.18, depthWrite: false })); glass.position.set(...P(px, py, 0.0065)); g.add(n, glass); return (f) => { n.rotation.z = -Math.PI * (0.75 + 1.5 * Math.min(1.04, Math.max(-0.02, f))) - Math.PI / 2; }; }; // (canvas angles run clockwise; the needle's 0 points up)
  const led = (g, px, py, c) => { const mt = new THREE.MeshBasicMaterial({ color: 0x000000 }), o = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 12, 8), mt); o.position.set(...P(px, py, 0.0015)); o.scale.z = 0.6; g.add(o); return (on) => mt.color.setRGB(...c.map((v) => v * (on ? 1 : 0.05))); };
  const toggle = (g, px, py, up) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0085, 0.006, 16).rotateX(Math.PI / 2), worn); b.position.set(...P(px, py, 0.003)); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0025, 0.022, 10).translate(0, 0.011, 0), worn); l.position.set(...P(px, py, 0.005)); l.rotation.x = up ? -0.45 : -2.7; const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 10, 8), worn); tip.position.set(0, 0.022, 0); l.add(tip); g.add(b, l); };
  const knob = (g, px, py) => { const k = new THREE.Group(); k.position.set(...P(px, py, 0)); k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.012, 20).rotateX(Math.PI / 2).translate(0, 0, 0.006), soft), new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.009, 0.001).translate(0, 0.004, 0.0125), new THREE.MeshBasicMaterial({ color: 0xd8f5e6 }))); k.rotation.z = (Math.random() - 0.5) * 3; g.add(k); };
  const label = (x, s, a, b, sz = 15, c = "#8fb8a4") => { x.fillStyle = c; x.font = `600 ${sz}px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(s, a, b); };
  const G1 = [128, 128, 82], G2 = [382, 128, 82], SW = [70, 185, 300, 420], SY = 292;
  // left: thrust (follows the throttle) and the reactor (rising behind it), the four power switches
  sidePanel(-1, V(0.6, -0.4, -0.585), (x) => { gaugeFace(x, ...G1, "THRUST", true); gaugeFace(x, ...G2, "REACTOR", true); for (const [i, n] of ["MAIN", "AUX", "FUEL", "ARM"].entries()) label(x, n, SW[i], SY - 50); x.strokeStyle = "#c22"; x.lineWidth = 2; rr(x, SW[3] - 30, SY - 66, 60, 96, 8); x.stroke(); label(x, "POWER", 255, 228, 14, "#5f7d70"); x.strokeStyle = "#33373d"; x.beginPath(); x.moveTo(30, 228); x.lineTo(200, 228); x.moveTo(310, 228); x.lineTo(480, 228); x.stroke(); }, (g) => {
    const n1 = needle(g, ...G1), n2 = needle(g, ...G2); const l = SW.map((a, i) => led(g, a, SY - 30, i === 3 ? [3, 0.2, 0.1] : [0.3, 3, 0.9])); SW.forEach((a, i) => toggle(g, a, SY + 12, i < 3));
    const guard = new THREE.Group(); guard.position.set(...P(SW[3], SY + 34, 0.002)); guard.rotation.x = -1.25; guard.add(new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(0.028, 0.002, 0.016).translate(0, 0.022, 0.008), ...[-1, 1].map((k) => new THREE.BoxGeometry(0.002, 0.024, 0.016).translate(k * 0.013, 0.011, 0.008))]), new THREE.MeshStandardMaterial({ color: 0xb01818, roughness: 0.4, metalness: 0.3 }))); g.add(guard); // (ARM: under a red guard, flipped up)
    let re = 0; ticks.push((t, S, dt) => { const thr = S.burn > 0.01 ? 1 : S.thr; n1(thr + 0.012 * Math.sin(t * 23) * thr); re += (Math.min(1, 0.18 + thr * 0.75) - re) * Math.min(1, dt * 0.8); n2(re + 0.008 * Math.sin(t * 3.1)); l[0](true); l[1](true); l[2](true); l[3](t % 1.4 < 0.7); }); });
  // right: hull temperature (the tunnel drive heats it), oxygen, the comms lights and two knobs
  sidePanel(1, V(0.6, -0.4, 0.585), (x) => { gaugeFace(x, ...G1, "HULL TEMP", true); gaugeFace(x, ...G2, "O2 KPA", false); label(x, "COMMS", 128, 228, 14, "#5f7d70"); label(x, "NAV  TRIM", 382, 228, 14, "#5f7d70"); for (let i = 0; i < 6; i++) label(x, "ABCDEF"[i], 44 + i * 34, 270, 12); x.strokeStyle = "#33373d"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(30, 228); x.lineTo(78, 228); x.moveTo(178, 228); x.lineTo(300, 228); x.moveTo(464, 228); x.lineTo(480, 228); x.stroke(); }, (g) => {
    const n1 = needle(g, ...G1), n2 = needle(g, ...G2); const l = Array.from({ length: 6 }, (_, i) => led(g, 44 + i * 34, 300, i < 4 ? [0.3, 3, 0.9] : [3, 1.8, 0.2])); knob(g, 340, 300); knob(g, 424, 300);
    let heat = 0.3, next = 0, on = [1, 1, 0, 1, 0, 0]; ticks.push((t, S, dt) => { heat += ((S.burn > 0.01 ? 0.92 : 0.28 + 0.3 * S.thr) - heat) * Math.min(1, dt * 0.25); n1(heat + 0.004 * Math.sin(t * 1.7)); n2(0.62 + 0.006 * Math.sin(t * 0.4)); if (t > next) { next = t + 0.12 + Math.random() * 0.5; on = on.map((v, i) => (i < 2 ? 1 : Math.random() < 0.45 ? 1 : 0)); } l.forEach((f, i) => f(on[i])); }); });

  // ---- the annunciators: two strips of four on the brow either side of the tunnel drive's light; they follow what the ship is doing
  const ann = [-1, 1].map((s) => { const g = new THREE.Group(), q = new THREE.Group(), T = canvasTex(720, 120), mt = new THREE.MeshBasicMaterial({ map: T.t }); q.add(new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.0283), mt)); q.rotation.x = -0.7; g.add(q); g.rotation.y = -Math.PI / 2; g.position.set(0.806, -0.229, s * 0.2); pit.add(g); return { ...T, names: s < 0 ? ["GEAR", "DOCK", "NAV", "COMM"] : ["PWR", "SHLD", "O2", "THRST"], last: "" }; });
  const AC = { off: ["#0c0e0d", "#34403a", "#2a312d"], g: ["#0b3a20", "#9dffc8", "#2e8a58"], a: ["#3d2a06", "#ffd16a", "#a87a1e"], r: ["#3d0b08", "#ff8a70", "#a8301e"] };
  function annDraw(a, st) { const key = st.join(""); if (key === a.last) return; a.last = key; const { x, c } = a, w = c.width / 4; x.fillStyle = "#050607"; x.fillRect(0, 0, c.width, c.height);
    st.forEach((k, i) => { const [bg, fg, bd] = AC[k]; rr(x, i * w + 6, 8, w - 12, c.height - 16, 10); x.fillStyle = bg; x.fill(); x.strokeStyle = bd; x.lineWidth = 3; x.stroke(); x.fillStyle = fg; x.font = `700 44px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(a.names[i], i * w + w / 2, c.height / 2 + 2, w - 26); }); a.t.needsUpdate = true; }
  ticks.push((t, S, dt, legsOut) => { const mv = ["land", "dock", "lift", "undock", "base", "unbase"].includes(S.mode), sat = ["parked", "docked", "based"].includes(S.mode), b = t % 1 < 0.6;
    annDraw(ann[0], [legsOut ? "g" : "off", sat ? "g" : mv ? (b ? "a" : "off") : "off", S.mode === "free" ? (S.burn > 0.01 ? "a" : "g") : "off", t % 5 < 4.7 ? "g" : "off"]);
    annDraw(ann[1], ["g", "g", "g", S.burn > 0.01 ? "a" : S.thr > 0.9 ? (b ? "r" : "off") : "off"]); });

  // ---- a glow along the brow's lip (a combiner glass for the HUD was tried and taken out at once: "don't love the green HUD square", the owner)
  pit.add(new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0035, 1.26).translate(0.797, -0.2635, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.1, 0.95) })));

  return (t, S, dt, legsOut) => { for (const f of ticks) f(t, S, dt, legsOut); };
}
