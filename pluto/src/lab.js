// The lab deep in Pluto (labgeo.js: its shapes), brought to life: its screens and whiteboard (someone was studying what lies below), the failing tube,
// the lever that lets the hatch go and the hatch itself, its lamp red until the lever is down.
import * as THREE from "three";
import { makePlace } from "./place.js";
import * as LG from "./labgeo.js";
import { smooth } from "./world.js";
import LBAKE from "./deep/lab-bake.bin?url";
const PI = Math.PI, FONT = "ui-monospace,Menlo,Consolas,monospace", canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }, tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HAND = "'Segoe Print','Bradley Hand','Chalkboard SE','Comic Sans MS',cursive";
export async function makeLab(renderer) {
  const P = await makePlace(renderer, { build: LG.build, bake: LBAKE, probes: { lab: [6, 1.5, 0] }, boxes: { lab: [[0, 0, -LG.W], [LG.LEN, LG.H, LG.W]] }, haze: [0.005, 0.0055, 0.0045], thick: 0.03 }), g = P.geo; let t = 0, next = 0, fl = 1, flT = 0, burst = 0;
  const plane = (w, h, c, k = 0.8) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), color: new THREE.Color(k, k, k) }));
  // the screens: what the lab was for (analyzing the alien landscape below), never quite explained
  const CS = g.screens.map((s) => { const [c, x] = canvas(256, 168), m = plane(s.w, s.h, c, 0.7); m.position.set(...s.at); m.rotation.y = s.yaw; P.scene.add(m); return { ...s, c, x, m }; });
  function draw() { for (const { x, m, n } of CS) { const amber = n === 2 || n === 7, G = amber ? "#ffb545" : "#6dffb0", D = amber ? "#5a3a10" : "#1d5a3c"; x.fillStyle = "#03080a"; x.fillRect(0, 0, 256, 168); x.strokeStyle = D; x.fillStyle = G; x.lineWidth = 2; x.font = `700 14px ${FONT}`; const blink = t % 1.2 < 0.8;
      if (n === 0) { x.fillText("SPECTRUM  SAMPLE 14", 8, 17); for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, 26); x.lineTo(i * 32, 150); x.stroke(); } x.strokeStyle = G; x.beginPath(); for (let i = 0; i < 256; i += 2) { const w = (q, a, s) => a * Math.exp(-(((i - q) / s) ** 2)); x.lineTo(i, 150 - 6 - w(70, 92, 9) - w(128, 60, 14) - w(196, 74, 8) - 4 * Math.sin(i * 0.4 + t * 6) * Math.random()); } x.stroke(); x.font = `700 11px ${FONT}`; x.fillText("488", 58, 164); x.fillText("520", 116, 164); x.fillText("610", 184, 164); }
      else if (n === 1) { x.fillText("BIOLUMINESCENCE", 8, 17); for (let i = 0; i < 10; i++) { const h = 20 + 90 * (0.5 + 0.5 * Math.sin(t * (0.6 + i * 0.13) + i * 1.9)); x.fillRect(12 + i * 23, 150 - h, 15, h); } x.font = `700 11px ${FONT}`; x.fillText("PULSE SYNC  " + (blink ? "YES" : ""), 8, 164); }
      else if (n === 2) { x.fillText("ATMOS  SITE 4", 8, 17); [["O2", "19.6 %"], ["CO2", "0.9 %"], ["TEMP", "+13.8 C"], ["HUMID", "94 %"], ["PRESS", "0.97 ATM"]].forEach(([a, b], i) => { x.fillText(a, 10, 44 + i * 23); x.fillText(b, 120, 44 + i * 23); }); if (blink) x.fillText("RECHECK SENSORS", 10, 162); }
      else if (n === 3) { x.fillText("SPORE COUNT /M3", 8, 17); x.font = `700 30px ${FONT}`; x.fillText(String(Math.floor(48211 + t * 137 + 40 * Math.sin(t * 3))), 20, 90); x.font = `700 12px ${FONT}`; x.fillText("RISING", 20, 120); x.strokeStyle = G; x.beginPath(); for (let i = 0; i < 230; i += 3) x.lineTo(14 + i, 150 - i * 0.12 - 6 * Math.sin(i * 0.2 + t)); x.stroke(); }
      else if (n === 4) { x.fillText("SEISMIC", 8, 17); x.strokeStyle = G; x.beginPath(); for (let i = 0; i < 256; i += 2) x.lineTo(i, 92 + (Math.sin(i * 0.31 + t * 9) * 6 + Math.sin(i * 0.07 - t * 2) * 10) * (1 + 3 * Math.exp(-(((i - (t * 60) % 300) / 14) ** 2)))); x.stroke(); }
      else if (n === 5) { x.fillText("CAVERN SURVEY  -1.2 KM", 8, 17); x.strokeStyle = D; x.beginPath(); x.ellipse(128, 104, 118, 52, 0, PI, 2 * PI); x.lineTo(10, 150); x.lineTo(246, 150); x.stroke(); x.strokeStyle = G; x.beginPath(); x.moveTo(124, 150); x.lineTo(122, 92); x.moveTo(132, 150); x.lineTo(134, 92); x.ellipse(128, 90, 34, 14, 0, PI, 2 * PI); x.stroke(); x.beginPath(); x.moveTo(10, 146); x.bezierCurveTo(80, 136, 170, 156, 246, 142); x.stroke(); x.font = `700 11px ${FONT}`; x.fillText("? 40 M", 168, 84); x.fillText(blink ? "SCANNING" : "", 8, 164); }
      else if (n === 6) { x.fillText("SPECIMEN LOG", 8, 17); x.font = `700 12px ${FONT}`; ["014  FUNGUS   LUMINOUS", "015  MOSS     LUMINOUS", "016  FLOWER   LUMINOUS", "017  FUNGUS   LUMINOUS", "018  ?        MOVED", "019  LICHEN   LUMINOUS", "020  ?"].forEach((s, i) => { if (i < 6 || blink) x.fillText(s, 10, 40 + i * 18); }); }
      else if (n === 7) { x.font = `700 16px ${FONT}`; x.fillText("NO SIGNAL", 80, 90); for (let i = 0; i < 400; i++) { x.fillStyle = Math.random() < 0.5 ? "#2a2010" : "#0c0904"; x.fillRect(Math.random() * 256, Math.random() * 168, 2, 2); } }
      else { x.fillText("BIOMASS EST.", 8, 17); x.beginPath(); x.arc(128, 92, 56, 0, 7); x.stroke(); x.beginPath(); x.moveTo(128, 92); x.arc(128, 92, 56, -PI / 2, -PI / 2 + 2 * PI * 0.83); x.closePath(); x.globalAlpha = 0.6; x.fill(); x.globalAlpha = 1; x.fillText("83 % UNCLASSIFIED", 52, 164); }
      m.material.map.needsUpdate = true; } }
  // the whiteboard: someone's working notes
  { const [c, x] = canvas(920, 500); x.fillStyle = "#d9d6cc"; x.fillRect(0, 0, 920, 500); x.globalAlpha = 0.12; x.fillStyle = "#6b6b60"; for (let i = 0; i < 30; i++) { x.beginPath(); x.ellipse(Math.random() * 920, Math.random() * 500, 40 + Math.random() * 120, 10 + Math.random() * 30, Math.random(), 0, 7); x.fill(); } x.globalAlpha = 1; x.lineCap = "round";
    const ink = (col, f) => { x.strokeStyle = x.fillStyle = col; x.font = f; }; ink("#1d2a5c", `34px ${HAND}`); x.fillText("SITE 4", 40, 64); ink("#1d2a5c", `24px ${HAND}`); x.fillText("O2 19.6% ??", 44, 120); x.fillText("+14 C  (how??)", 44, 160); x.fillText("light source: NONE", 44, 200); x.fillText("it's all the plants", 44, 240);
    ink("#9a1c1c", `26px ${HAND}`); x.fillText("DO NOT OPEN HATCH", 40, 330); x.fillText("w/o clearance", 70, 366); x.lineWidth = 3; x.beginPath(); x.moveTo(36, 344); x.lineTo(300, 340); x.stroke();
    ink("#1e5a32", `22px ${HAND}`); x.lineWidth = 3; x.beginPath(); x.moveTo(560, 420); x.lineTo(556, 220); x.moveTo(600, 420); x.lineTo(604, 220); x.moveTo(470, 228); x.bezierCurveTo(480, 120, 680, 120, 690, 228); x.lineTo(470, 228); x.stroke(); x.beginPath(); x.moveTo(380, 430); x.lineTo(860, 430); x.stroke(); x.fillText("~40 m tall?!", 700, 180); x.beginPath(); x.moveTo(696, 186); x.lineTo(650, 200); x.stroke(); x.fillText("river", 760, 460); x.beginPath(); x.moveTo(400, 470); x.bezierCurveTo(520, 452, 650, 482, 880, 462); x.stroke();
    ink("#1d2a5c", `20px ${HAND}`); x.fillText("sample 18 moved overnight", 400, 60); x.fillText("(check the jar)", 430, 90); const m = plane(g.board.w, g.board.h, c, 0.3); m.position.set(...g.board.at); m.rotation.y = g.board.yaw; P.scene.add(m); }
  // a sign on the hatch, a label on the lever's box
  { const [c, x] = canvas(256, 200); x.fillStyle = "#c9a227"; x.fillRect(0, 0, 256, 200); x.fillStyle = "#151208"; for (let i = -8; i < 20; i++) { x.beginPath(); x.moveTo(i * 24, 0); x.lineTo(i * 24 + 12, 0); x.lineTo(i * 24 - 28, 34); x.lineTo(i * 24 - 40, 34); x.fill(); x.beginPath(); x.moveTo(i * 24, 166); x.lineTo(i * 24 + 12, 166); x.lineTo(i * 24 - 28, 200); x.lineTo(i * 24 - 40, 200); x.fill(); } x.font = `800 30px ${FONT}`; x.textAlign = "center"; x.fillText("RESTRICTED", 128, 80); x.font = `700 17px ${FONT}`; x.fillText("AUTHORIZED", 128, 112); x.fillText("PERSONNEL ONLY", 128, 136);
    const m = plane(0.42, 0.33, c, 0.6); m.position.set(LG.LEN - 0.046, 1.42, 0); m.rotation.y = -PI / 2; P.who.hatch.add(m); }
  { const [c, x] = canvas(256, 96); x.fillStyle = "#1a1708"; x.fillRect(0, 0, 256, 96); x.fillStyle = "#e3d9b0"; x.font = `800 30px ${FONT}`; x.textAlign = "center"; x.fillText("HATCH", 128, 42); x.font = `700 22px ${FONT}`; x.fillText("RELEASE", 128, 76); const m = plane(0.26, 0.1, c, 0.6); m.position.set(LG.LEVER.x, LG.LEVER.y - 0.21, -LG.W + 0.142); P.scene.add(m); }
  // the lamp over the hatch: red, then green
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 10), new THREE.MeshBasicMaterial({ color: 0xff0000 })); lamp.position.set(LG.LEN - 0.07, LG.HATCH.y1 + 0.27, 0); P.scene.add(lamp);
  P.reflect();
  // ---- the lever, the hatch, the elevator
  const LV = new THREE.Vector3(LG.LEVER.x, LG.LEVER.y, LG.LEVER.z), HG = new THREE.Vector3(LG.LEN, 0, LG.HATCH.z0 - 0.02), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  P.lever = { down: false, a: 0 }; P.hatch = { open: false, a: 0 }; P.lift = { ...g.lift, open: true, a: 0.96 };
  P.shut = (x) => (P.lift.a < 0.85 && x < 0.2 && x > P.lift.x1 - 0.2); P.inCar = () => P.me.x < P.lift.x1 - 0.1;
  P.atLever = () => P.me.x > 9.6 && P.facing(LG.LEVER.x, LG.LEVER.z, 1.4, 0.55); P.atHatch = () => P.facing(LG.LEN, 0, 1.7, 0.6);
  P.pull = (sound) => { P.lever.down = !P.lever.down; if (!P.lever.down) P.hatch.open = false; if (sound) sound.clunk(0.45); };
  P.door = (sound) => { if (!P.lever.down) { if (sound) sound.rattle(); return false; } P.hatch.open = !P.hatch.open; if (sound) sound.hatch(P.hatch.open); return true; };
  P.frame = (dt, k, camera, playing, sound) => { t += dt;
    // the failing tube: mostly on, now and then a stutter
    if ((flT -= dt) < 0) { if (burst > 0) { burst--; fl = Math.random() < 0.5 ? 0.15 + Math.random() * 0.3 : 1; flT = 0.03 + Math.random() * 0.09; if (sound && fl < 0.5) sound.tick(0.5); } else { fl = 1; flT = 1.5 + Math.random() * 5; burst = 3 + Math.floor(Math.random() * 8); } }
    P.U.uA.value.setScalar(1); P.U.uG1.value.set(0.9, 1, 0.85).multiplyScalar(fl); P.U.uG2.value.set(0.5, 1, 0.75).multiplyScalar(0.12 + 0.02 * Math.sin(t * 3)); P.who.tube.children[0].material.color.setScalar(0.08 + 0.92 * fl);
    const L = P.lever, Hh = P.hatch; L.a = clamp(L.a + (L.down ? dt : -dt) / 0.35, 0, 1); Hh.a += ((Hh.open ? 1 : 0) - Hh.a) * Math.min(1, dt * 1.6);
    { const o = P.who.lever; o.rotation.x = 2.4 * smooth(0, 1, L.a); o.position.copy(LV).sub(LV.clone().applyAxisAngle(X, o.rotation.x)); } { const o = P.who.hatch; o.rotation.y = 1.75 * Hh.a; o.position.copy(HG).sub(HG.clone().applyAxisAngle(Y, o.rotation.y)); }
    const on = L.a > 0.95, glow = 0.75 + 0.25 * Math.sin(t * (on ? 2 : 6)); lamp.material.color.setRGB(on ? 0.15 : 3 * glow, on ? 2.6 * glow : 0.1, on ? 0.5 : 0.05); P.U.uG3.value.set(on ? 0.1 : 1, on ? 1 : 0.06, on ? 0.25 : 0.03).multiplyScalar((on ? 0.3 : 0.6) * glow);
    P.lift.a = clamp(P.lift.a + (P.lift.open ? dt : -dt) / 1.5, 0, 1); for (const [n, q] of [["liftL", -1], ["liftR", 1]]) P.who[n].position.z = q * P.lift.D * 0.94 * smooth(0, 1, P.lift.a);
    if ((next -= dt) < 0) { next = 0.12; draw(); } P.move(dt, k, () => sound && sound.step(0.3)); P.look(dt, camera, false); if (sound) sound.frame(0.15, 0); };
  draw(); return P;
}
