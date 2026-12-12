// THE MAZE, brought to life (mazehallgeo.js: its shapes, mazetexts.js: its words): the placards and the lobby's panels drawn on canvases, walking, footsteps.
import * as THREE from "three";
import { makePlace, breath } from "./place.js";
import * as MG from "./mazehallgeo.js";
import { HALL, DOORS } from "./greathallgeo.js";
import { STATIONS } from "./mazetexts.js";
import { makeShow } from "./hallshow.js";
import { machineArt, machineGlass } from "./machine.js";
import SPR from "../../assets/sprites/spr16.png?inline";
import BANNER from "../../assets/images/banner.png?inline";
import MBAKE from "./deep/mazehall-bake.bin?url";
import DATA from "../../assets/data.json" with { type: "json" };
const PI = Math.PI, SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif", SERIF = "Georgia,'Times New Roman',serif";
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }, tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// a museum placard: dark, a thin rule, the station's number, the title in capitals, the text in a serif
function placard(st, n, w = 1024, h = 731, big = false) { const [c, x] = canvas(w, h), m = w * 0.075; x.fillStyle = "#16171a"; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(255,255,255,0.18)"; x.lineWidth = 2; x.strokeRect(m * 0.45, m * 0.45, w - m * 0.9, h - m * 0.9);
  const s = w / 1024; x.fillStyle = "#e9c32a"; x.font = `700 ${22 * s}px ${SANS}`; x.fillText(n === null ? "PAC-MAN MUSEUM" : `THE MAZE  ·  ${String(n).padStart(2, "0")}`, m, m + 22 * s);
  x.fillStyle = "#f2efe8"; x.font = `800 ${(big ? 96 : 58) * s}px ${SANS}`; let y = m + (big ? 140 : 100) * s; x.fillText(st.title, m, y); y += 26 * s; x.fillStyle = "#e9c32a"; x.fillRect(m, y, 90 * s, 5 * s); y += (big ? 70 : 58) * s;
  const fs = (big ? 34 : 31) * s, lh = fs * 1.42; x.font = `${fs}px ${SERIF}`; x.fillStyle = "#d9d5cc";
  for (const para of st.text.split("\n")) { let line = ""; for (const word of para.split(" ")) { const t = line ? line + " " + word : word; if (x.measureText(t).width > w - 2 * m) { x.fillText(line, m, y); y += lh; line = word; } else line = t; } x.fillText(line, m, y); y += lh * 1.35; }
  return c; }
// the plan of the maze, drawn from the same data (the walls as the arcade's outlines are: the edges of the open half-tiles), the route, "you are here"
function plan(K) { const S = 26, w = 28 * S + 160, h = 31 * S + 260, [c, x] = canvas(w, h), ox = 80, oy = 170; x.fillStyle = "#101113"; x.fillRect(0, 0, w, h); x.fillStyle = "#f2efe8"; x.font = `800 54px ${SANS}`; x.textAlign = "center"; x.fillText("THE MAZE", w / 2, 78); x.font = `26px ${SERIF}`; x.fillStyle = "#bdb8ae"; x.fillText("28 x 31 tiles  ·  one tile = 1.1 m", w / 2, 122);
  const k = S / MG.T; x.strokeStyle = "#3b4cff"; x.lineWidth = 3; x.beginPath(); for (let v = 0; v < MG.NY; v++) for (let u = MG.GX; u < MG.NX; u++) { const X = (u - MG.GX) * MG.h, Z = (v - MG.GY) * MG.h, a = MG.openAt(X + 0.01, Z + 0.01), r = MG.openAt(X + MG.h + 0.01, Z + 0.01), d = MG.openAt(X + 0.01, Z + MG.h + 0.01); if (X < 0) continue; if (!!a !== !!r) { x.moveTo(ox + (X + MG.h) * k, oy + Z * k); x.lineTo(ox + (X + MG.h) * k, oy + (Z + MG.h) * k); } if (!!a !== !!d) { x.moveTo(ox + X * k, oy + (Z + MG.h) * k); x.lineTo(ox + (X + MG.h) * k, oy + (Z + MG.h) * k); } } x.stroke();
  x.fillStyle = "#f0b8a8"; const M = DATA.mazes.pac.map; for (let j = 0; j < 31; j++) for (let i = 0; i < 28; i++) { const ch = M[j][i]; if (ch === "." || ch === "`") { x.beginPath(); x.arc(ox + (i + 0.5) * S, oy + (j + 0.5) * S, ch === "." ? 2.5 : 8, 0, 7); x.fill(); } }
  x.strokeStyle = "rgba(233,195,42,0.55)"; x.lineWidth = 2; x.setLineDash([6, 6]); x.beginPath(); for (const [px, pz] of K.line) if (px > 0) x.lineTo(ox + px * k, oy + pz * k); x.stroke(); x.setLineDash([]);
  const yy = oy + 14.5 * S; x.fillStyle = "#e9c32a"; x.beginPath(); x.moveTo(ox - 8, yy); x.lineTo(ox - 40, yy - 18); x.lineTo(ox - 40, yy + 18); x.fill(); x.textAlign = "left"; x.font = `700 24px ${SANS}`; x.fillText("YOU", 6, yy - 30); x.fillText("ARE", 6, yy + 46); x.fillText("HERE", 6, yy + 72);
  x.textAlign = "center"; x.font = `24px ${SERIF}`; x.fillStyle = "#bdb8ae"; x.fillText("The dotted line: every corridor, then back out through the tunnel.", w / 2, h - 40); return c; }
function sign(lines, w, h) { const [c, x] = canvas(w, h); x.fillStyle = "#0d0e10"; x.fillRect(0, 0, w, h); x.textAlign = "center"; x.textBaseline = "middle"; for (const [t, size, col, y] of lines) { x.fillStyle = col; x.font = `800 ${size}px ${SANS}`; x.fillText(t, w / 2, y * h); } return c; }
export async function makeMazeHall(renderer) {
  const picture = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; }), [img, banner] = await Promise.all([picture(SPR), picture(BANNER)]), [mc, cc, jc] = machineArt(img, banner);
  const L = MG.LOBBY, P = await makePlace(renderer, { gently: true, build: MG.build, bake: MBAKE, maps: { marquee: tex(mc), cab: tex(cc), panel: tex(jc) }, probes: { maze: [14 * MG.T, 1.6, 11.5 * MG.T], lobby: [(L.x0 + L.x1) / 2, 1.6, (L.z0 + L.z1) / 2], hall: [HALL.xc + 5, 2.2, HALL.zc] }, haze: [0.003, 0.003, 0.004], thick: 0.006 }), g = P.geo;
  const hang = (c, w, h, x, y, z, yaw, k = 0.78) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), color: new THREE.Color(k, k, k) })); m.position.set(x, y, z); m.rotation.y = yaw; P.scene.add(m); return m; };
  let nth = 0; for (const p of g.placards) { if (++nth % 4 === 0) await breath(); const st = STATIONS[p.s]; if (!st) continue; hang(placard(st, p.s), 0.92, 0.657, p.x + p.n[0] * 0.032, 1.5, p.z + p.n[1] * 0.032, Math.atan2(p.n[0], p.n[1])); }
  // the lobby: the welcome and the plan on the wall at your right as you come in (south), the farewell on the north wall by the way out, the signs either side of the tunnel
  hang(placard(STATIONS[0], null, 1400, 1000, true), 2.1, 1.5, L.x0 + 2.0, 1.75, L.z1 - 0.03, PI, 0.8); hang(plan(g), 1.55, 1.55 * (31 * 26 + 260) / (28 * 26 + 160), -2.25, 1.85, L.z1 - 0.03, PI, 0.8);
  hang(placard(STATIONS.at(-1), null), 1.4, 1.0, (L.x0 + L.x1) / 2, 1.6, L.z0 + 0.03, 0, 0.8);
  hang(sign([["THE MAZE", 150, "#f2efe8", 0.42], ["ENTER  ▸", 64, "#e9c32a", 0.8]], 1024, 512), 1.7, 0.85, -0.03, 2.35, (g.title.z2 + g.title.z3) / 2, -PI / 2, 0.85);
  hang(sign([["◂  EXIT", 80, "#f2efe8", 0.5]], 1024, 256), 1.3, 0.325, -0.03, 2.55, (g.title.z0 + g.title.z1) / 2, -PI / 2, 0.85);
  hang(sign([["THE GREAT HALL", 60, "#f2efe8", 0.42], ["▸", 70, "#e9c32a", 0.8]], 1024, 384), 1.3, 0.49, L.x0 + 0.03, 2.2, (MG.GATE.z1 + L.z1) / 2, PI / 2, 0.8); // (in the lobby, beside the passage)
  // the great hall: THE MAZE over the passage, carved letters on its frieze, the statue's bronze plaque, PAC-MAN MUSEUM over the doors as you leave
  const carved = (lines, w, h) => { const [c, x] = canvas(w, h); x.textAlign = "center"; x.textBaseline = "middle"; for (const [t, size, y, sp] of lines) { x.font = `600 ${size}px ${SERIF}`; x.letterSpacing = `${sp || 0}px`; x.fillStyle = "rgba(255,250,240,0.35)"; x.fillText(t, w / 2 + 3, y * h + 3); x.fillStyle = "rgba(48,42,36,0.85)"; x.fillText(t, w / 2, y * h); } return c; }, cut = (c, w, h, x, y, z, yaw) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, color: new THREE.Color(0.8, 0.78, 0.75) })); m.position.set(x, y, z); m.rotation.y = yaw; P.scene.add(m); }; // (letters cut in the stone: only the letters drawn, the stone behind them is the wall's own)
  cut(carved([["THE MAZE", 150, 0.55, 30]], 1400, 300), 3.4, 0.73, g.mazeSign.x, g.mazeSign.y, g.mazeSign.z, -PI / 2);
  cut(carved([["PAC-MAN  ·  NAMCO  ·  MAY 1980", 110, 0.55, 18]], 3000, 180), 14, 0.84, HALL.x1 - 0.07, g.frieze.y + 0.03, HALL.zc, -PI / 2);
  cut(carved([["PAC-MAN MUSEUM", 120, 0.55, 26]], 2400, 180), 9, 0.68, HALL.x0 + 0.07, g.frieze.y + 0.03, HALL.zc, PI / 2);
  { const [c, x] = canvas(1200, 520); const gr = x.createLinearGradient(0, 0, 0, 520); gr.addColorStop(0, "#8a6534"); gr.addColorStop(1, "#5d4120"); x.fillStyle = gr; x.fillRect(0, 0, 1200, 520); x.strokeStyle = "#c9a062"; x.lineWidth = 10; x.strokeRect(20, 20, 1160, 480); x.textAlign = "center"; x.fillStyle = "#e6c487"; x.font = `700 120px ${SERIF}`; x.letterSpacing = "16px"; x.fillText("THE CHASE", 600, 200); x.font = `italic 46px ${SERIF}`; x.letterSpacing = "2px"; x.fillText("Blinky, Pac-Man and a dot", 600, 300); x.font = `40px ${SERIF}`; x.fillText("Bronze", 600, 380);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.455), new THREE.MeshBasicMaterial({ map: tex(c), color: new THREE.Color(0.75, 0.72, 0.68) })); m.position.set(g.plaque.x, g.plaque.y, g.plaque.z); m.rotation.y = -PI / 2; P.scene.add(m); }
  await breath(); await makeShow(P, banner); P.machine = machineGlass(g.screen, null); P.scene.add(P.machine.shot); P.cab = g.cab; P.atMachine = () => Math.abs(P.me.x - g.cab.x) < 0.9 && P.facing(g.cab.x, g.cab.z + 0.5, 1.9, 0.6); P.nearCab = () => Math.hypot(P.me.x - g.cab.x, P.me.z - g.cab.z) < 24; /* (the BOOZE ELROY machine, display 2) */ // (the displays round the hall)
  // its materials got ready before they're needed, off to the side (compiled on first sight, the page froze for two seconds as you walked up to the museum)
  const ready = async () => { const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); const q = renderer.compileAsync(P.scene, new THREE.PerspectiveCamera()); renderer.setRenderTarget(old); await q; rt.dispose(); };
  await ready(); await P.reflectSlowly(); await ready();
  P.start = (where) => { const at = new URLSearchParams(location.search).get("at"); if (at && where !== "door") { const [x, z, yaw] = at.split(",").map(Number); P.enter(x, z, yaw || 0); } else if (where === "door" || where === "hall") P.enter(HALL.x0 + 1.6, HALL.zc, 0); else P.enter(L.x0 + 1.2, (L.z0 + L.z1) / 2 + 0.6, 0); }; // (?hall, or in through the front doors: just inside them, facing the statue)
  P.atDoors = () => P.me.x < HALL.x0 + 1.9 && DOORS.some((d) => Math.abs(P.me.z - d.z) < d.w / 2 + 0.4) && Math.cos(P.me.yaw - PI) > 0.4; // (facing the front doors, close: E goes out) // (&at=x,z,yaw: anywhere, for close-ups) // (?mazehall: in the lobby, facing the tunnel)
  P.leaving = () => P.me.x < HALL.x0 + 0.36 && DOORS.some((d) => Math.abs(P.me.z - d.z) < d.w / 2) && Math.cos(P.me.yaw - PI) > 0.5; // (walked right up against one of the front doors: out you go)
  P.frame = (dt, k, camera, playing, sound) => { P.move(dt, k, () => sound && sound.step(0.32)); P.look(dt, camera, playing); if (sound) sound.frame(0.15, 0); };
  return P;
}
