// THE MAZE, brought to life (mazehallgeo.js: its shapes, mazetexts.js: its words): the placards and the lobby's panels drawn on canvases, walking, footsteps.
import * as THREE from "three";
import { makePlace, breath } from "./place.js";
import * as MG from "./mazehallgeo.js";
import { HALL, DOORS } from "./greathallgeo.js";
import { BACK, PORT } from "./backroomgeo.js";
import { surfMat, hexGeo } from "./vortex.js";
import { makePortalSound } from "./portalsound.js";
import { STATIONS } from "./mazetexts.js";
import { makeShow } from "./hallshow.js";
import { machineArt, machineGlass } from "./machine.js";
import SPR from "../../assets/sprites/spr16.png?inline";
import { makePics, drawPic } from "./mazepics.js";
import FONT from "../../assets/sprites/text8.png?inline";
import KILL from "./museum/board256.png?url";
import BANNER from "../../assets/images/banner.png?inline";
import MBAKE from "./deep/mazehall-bake.bin?url";
import DATA from "../../assets/data.json" with { type: "json" };
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif", SERIF = "Georgia,'Times New Roman',serif";
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }, tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// a museum placard: dark, a thin rule, the exhibit's name (no numbers: there's no order to see them in), the title in capitals, the text in a serif
function placard(st, n, w = 1024, h = 731, big = false) { const [c, x] = canvas(w, h), m = w * 0.075; x.fillStyle = "#16171a"; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(255,255,255,0.18)"; x.lineWidth = 2; x.strokeRect(m * 0.45, m * 0.45, w - m * 0.9, h - m * 0.9);
  const s = w / 1024; x.fillStyle = "#e9c32a"; x.font = `700 ${22 * s}px ${SANS}`; x.fillText(n === null ? "PAC-MAN MUSEUM" : "THE MAZE", m, m + 22 * s);
  x.fillStyle = "#f2efe8"; x.font = `800 ${(big ? 96 : 58) * s}px ${SANS}`; let y = m + (big ? 140 : 100) * s; x.fillText(st.title, m, y); y += 26 * s; x.fillStyle = "#e9c32a"; x.fillRect(m, y, 90 * s, 5 * s); y += (big ? 70 : 58) * s;
  const fs = (big ? 34 : 31) * s, lh = fs * 1.42; x.font = `${fs}px ${SERIF}`; x.fillStyle = "#d9d5cc";
  for (const para of st.text.split("\n")) { let line = ""; for (const word of para.split(" ")) { const t = line ? line + " " + word : word; if (x.measureText(t).width > w - 2 * m) { x.fillText(line, m, y); y += lh; line = word; } else line = t; } x.fillText(line, m, y); y += lh * 1.35; }
  return c; }
// a wider one, its picture in a thin frame beside the words, a line under it (mazepics.js; BOARD 256's is the real 256th board: src/museum/board256.png, the
// arcade program run to it, tools/arcade/killscreen.mjs)
function pictured(st, W, H, pic, cap, boxW, boxH) { const [c, x] = canvas(W, H), k = Math.min(boxW / pic.width, boxH / pic.height), w = pic.width * k, h = pic.height * k, X = W - 76 - boxW + (boxW - w) / 2, Y = (H - h - 42) / 2; x.fillStyle = "#16171a"; x.fillRect(0, 0, W, H); x.drawImage(placard(st, true, 1024, H), 60, 60, 940, H - 120, 60, 60, 940, H - 120); x.strokeStyle = "rgba(255,255,255,0.18)"; x.lineWidth = 2; x.strokeRect(34, 34, W - 68, H - 68);
  x.imageSmoothingQuality = "high"; x.fillStyle = "#000"; x.fillRect(X - 12, Y - 12, w + 24, h + 24); x.strokeStyle = "rgba(255,255,255,0.3)"; x.strokeRect(X - 12, Y - 12, w + 24, h + 24); x.drawImage(pic, X, Y, w, h); x.textAlign = "center"; x.fillStyle = "#bdb8ae"; x.font = `italic 24px ${SERIF}`; x.fillText(cap, X + w / 2, Y + h + 46, boxW + 24); return c; }
// the plan of the maze, drawn from the same data "you are here" (no route: the owner, 2026-12-12)
function plan(K) { const S = 26, w = 28 * S + 480, h = 31 * S + 260, [c, x] = canvas(w, h), ox = 240, oy = 170; x.fillStyle = "#101113"; x.fillRect(0, 0, w, h); x.fillStyle = "#f2efe8"; x.font = `800 54px ${SANS}`; x.textAlign = "center"; x.fillText("THE MAZE", w / 2, 78); x.font = `26px ${SERIF}`; x.fillStyle = "#bdb8ae"; x.fillText("the original of 1980, life-size", w / 2, 122);
  const k = S / MG.T; x.save(); x.beginPath(); x.rect(ox + 0.46 * k, 0, w, h); x.clip(); /* (not the lobby, part of the same outline) */ x.strokeStyle = "#3b4cff"; x.lineWidth = 3; x.lineJoin = "round"; const line = (F, d) => { x.beginPath(); for (const p of F) x.lineTo(ox + (p.x - p.n[0] * d) * k, oy + (p.z - p.n[1] * d) * k); x.closePath(); x.stroke(); }; for (const F of K.outlines) { line(F, 0); if (F.outer) line(F, 0.34); } x.restore(); /* (the walls' own outlines, corners rounded, the outside one double, as in the game: the owner, 2026-12-12) */
  x.strokeStyle = "#ffb8de"; x.lineWidth = 6; x.beginPath(); x.moveTo(ox + MG.DOOR.x0 * k, oy + (MG.DOOR.z + MG.h / 2) * k); x.lineTo(ox + MG.DOOR.x1 * k, oy + (MG.DOOR.z + MG.h / 2) * k); x.stroke(); // (the ghost pen's door)
  x.fillStyle = "#f0b8a8"; const M = DATA.mazes.pac.map; for (let j = 0; j < 31; j++) for (let i = 0; i < 28; i++) { const ch = M[j][i]; if (ch === "." || ch === ":" || ch === "`") { x.beginPath(); x.arc(ox + (i + 0.5) * S, oy + (j + 0.5) * S, ch === "`" ? 8 : 2.5, 0, 7); x.fill(); } }
  const yy = oy + 14.5 * S; x.fillStyle = "#e9c32a"; x.beginPath(); x.moveTo(ox - 8, yy); x.lineTo(ox - 40, yy - 18); x.lineTo(ox - 40, yy + 18); x.fill(); x.textAlign = "right"; x.font = `700 24px ${SANS}`; x.textBaseline = "middle"; x.fillText("YOU ARE HERE", ox - 50, yy + 1); x.textBaseline = "alphabetic"; /* (all on one line, left of the arrow: the owner, 2026-12-12) */
  x.textAlign = "center"; x.font = `700 34px ${SERIF}`; x.fillStyle = "#e9c32a"; x.fillText("Explore, learn... try not to get lost!", w / 2, h - 40); return c; }
function sign(lines, w, h) { const [c, x] = canvas(w, h); x.fillStyle = "#0d0e10"; x.fillRect(0, 0, w, h); x.textAlign = "center"; x.textBaseline = "middle"; for (const [t, size, col, y] of lines) { x.fillStyle = col; x.font = `800 ${size}px ${SANS}`; x.fillText(t, w / 2, y * h); } return c; }
export async function makeMazeHall(renderer) {
  const picture = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; }), [img, banner, kill, font] = await Promise.all([picture(SPR), picture(BANNER), picture(KILL), picture(FONT)]), pics = makePics(img, font), [mc, cc, jc] = machineArt(img, banner);
  const L = MG.LOBBY, P = await makePlace(renderer, { gently: true, build: MG.build, bake: MBAKE, maps: { marquee: tex(mc), cab: tex(cc), panel: tex(jc) }, probes: { maze: [14 * MG.T, 1.6, 11.5 * MG.T], lobby: [(L.x0 + L.x1) / 2, 1.6, (L.z0 + L.z1) / 2], hall: [HALL.xc + 5, 2.2, HALL.zc], back: [34.4, 1.6, BACK.zc] }, haze: [0.003, 0.003, 0.004], thick: 0.006 }), g = P.geo;
  const hang = (c, w, h, x, y, z, yaw, k = 0.78) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), color: new THREE.Color(k, k, k) })); m.position.set(x, y, z); m.rotation.y = yaw; P.scene.add(m); return m; };
  let nth = 0; for (const p of g.placards) { if (++nth % 4 === 0) await breath(); const st = STATIONS[p.s]; if (!st) continue; const pic = st.pic && drawPic(pics, st.pic), [big, bx] = canvas(896, 1088); bx.imageSmoothingEnabled = false; if (st.at === "board256") bx.drawImage(kill, 0, 0, 896, 1088);
    hang(st.at === "board256" ? pictured(st, 1680, 890, big, "The 256th board, as the arcade machine draws it", 560, 690) : pic ? pictured(st, 1513, 731, pic.c, pic.cap, 392, 500) : placard(st, true), p.w, p.hh, p.x + p.n[0] * 0.032, 1.5, p.z + p.n[1] * 0.032, Math.atan2(p.n[0], p.n[1])); }
  // the lobby: the welcome and the plan on the wall at your right as you come in (south), the farewell on the north wall by the way out, the signs either side of the tunnel
  hang(placard(STATIONS[0], null, 1400, 1000, true), 2.1, 1.5, L.x0 + 2.0, 1.75, L.z1 - 0.03, PI, 0.8); hang(plan(g), 2.1, 2.1 * (31 * 26 + 260) / (28 * 26 + 480), -2.2, 1.85, L.z1 - 0.03, PI, 0.8);
  hang(placard(STATIONS.at(-1), null), 1.4, 1.0, (L.x0 + L.x1) / 2, 1.6, L.z0 + 0.03, 0, 0.8);
  hang(sign([["THE MAZE", 150, "#f2efe8", 0.42], ["ENTER  ▸", 64, "#e9c32a", 0.8]], 1024, 512), 1.7, 0.85, -0.03, 2.35, (g.title.z2 + g.title.z3) / 2, -PI / 2, 0.85);
  // ---- the right tunnel's door, AUTHORIZED PERSONNEL ONLY, and the room behind it (backroomgeo.js), where the portal stands (the owner, 2026-12-13)
  const leaf = P.who.staff, onLeaf = (m) => leaf.add(m), SD = { k: 0, want: 0, idle: 0 }; P.staffDoor = SD;
  onLeaf(hang(sign([["AUTHORIZED", 104, "#f2efe8", 0.24], ["PERSONNEL", 104, "#f2efe8", 0.52], ["ONLY", 104, "#f2efe8", 0.8]], 768, 448), 0.56, 0.327, g.staff.x, g.staff.y, g.staff.z, -PI / 2, 0.8)); onLeaf(hang(sign([["PLEASE KEEP", 110, "#f2efe8", 0.32], ["THIS DOOR CLOSED", 84, "#f2efe8", 0.7]], 1024, 360), 0.5, 0.176, g.staff.hx + 0.004, 1.5, g.staff.z, PI / 2, 0.8));
  const light = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.008), new THREE.MeshBasicMaterial()); light.position.set(...g.reader); light.rotation.y = -PI / 2; P.scene.add(light);
  const swing = (k) => { const q = k * k * (3 - 2 * k) * PI / 2 * 0.97, c = Math.cos(q), s = Math.sin(q), { hx, hz } = g.staff; leaf.rotation.y = q; leaf.position.set(hx - (hx * c + hz * s), 0, hz - (hz * c - hx * s)); light.material.color.setRGB(...(SD.want ? [0.1, 2.2, 0.2] : [2.2, 0.12, 0.06])); }; swing(0);
  { const st = (t, W, H, col = "rgba(20,16,12,0.8)") => { const [c, x] = canvas(W, H); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = col; t.forEach(([w, size, y]) => { x.font = `800 ${size}px 'Arial Narrow',${SANS}`; x.fillText(w, W / 2, y * H, W * 0.94); }); return c; };
    const paint = (c, w, h, x, y, z, yaw) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, color: new THREE.Color(0.5, 0.48, 0.45) })); m.position.set(x, y, z); m.rotation.y = yaw; P.scene.add(m); }; // (stenciled on: only the letters drawn)
    for (const [i, c] of g.crates.entries()) paint(st(i === 0 ? [["THE ELROY", 88, 0.3], ["PROJECT", 88, 0.52], ["CHARON", 54, 0.78]] : i === 1 ? [["THE ELROY", 88, 0.36], ["PROJECT", 88, 0.62]] : [["THIS SIDE", 88, 0.36], ["UP", 110, 0.64]], 512, 512), c.s * 0.62, c.s * 0.62, c.x, c.y, c.z, 0);
    hang(sign([["THE ELROY PROJECT", 70, "#0d0e10", 0.36], ["DO NOT UNPLUG", 52, "#a01008", 0.72]], 768, 256), 0.4, 0.133, g.unit.x - 0.001, g.unit.y, g.unit.z, -PI / 2, 0.62); }
  const face = surfMat(0.34), disc = new THREE.Mesh(hexGeo(1), face); disc.material.side = THREE.DoubleSide; disc.scale.setScalar(PORT.r); disc.position.set(PORT.x, PORT.y, PORT.z); disc.rotation.y = PI / 2; disc.renderOrder = 2; P.scene.add(disc); face.uniforms.uOpen.value = 1;
  const byDoor = () => Math.hypot(P.me.x - g.staff.hx, P.me.z - BACK.zc) < 1.7; let snd = null, T = 0;
  P.shut = (x, z) => SD.k < 0.8 && x > g.staff.hx - 0.35 && x < BACK.x0 + 0.3 && Math.abs(z - BACK.zc) < 1; P.floor = (x, z) => (x > PORT.x0 - 0.1 && Math.abs(z - PORT.z) < PORT.half ? PORT.deck : 0);
  P.staffOpen = (sound) => { if (SD.want) return; SD.want = 1; SD.idle = 0; if (sound) sound.clunk(0.25); };
  P.inBack = () => P.on && P.me.x > g.staff.hx - 0.2; P.atPortal = () => P.me.x > PORT.x - 0.3 && Math.abs(P.me.z - PORT.z) < PORT.r && Math.cos(P.me.yaw) > 0; P.nearBack = () => Math.hypot(P.me.x - g.staff.hx, P.me.z - BACK.zc) < 9;
  function backFrame(dt, sound) { T += dt; face.uniforms.uT.value = T; const w = 0.93 + 0.05 * Math.sin(T * 1.7) + 0.04 * Math.sin(T * 4.3 + 1); P.U.uG1.value.setScalar(w); // (its light on the room, never quite still)
    SD.idle = byDoor() ? 0 : SD.idle + dt; if (SD.want && SD.k === 1 && SD.idle > 2.5) SD.want = 0; const was = SD.k; SD.k = clamp(SD.k + (SD.want ? dt / 1.1 : -dt / 2.2), 0, 1); if (SD.k !== was || !SD.said) { SD.said = true; swing(SD.k); if (SD.k === 0 && was > 0 && sound) sound.clunk(0.35); } // (the closer pulls it shut behind you)
    if (sound && !snd && P.nearBack()) snd = makePortalSound(sound.ctx); if (snd) { const inB = P.me.x > g.staff.hx, d = Math.hypot(P.me.x - PORT.x, P.me.z - PORT.z), n = P.on && P.nearBack() ? (inB ? 0.55 : 0.5 * SD.k + 0.05) * clamp(1.15 - d / 12, 0.15, 1) : 0; snd.frame({ near: n, muffled: inB ? 0 : 1 - 0.7 * SD.k, rumble: 0.25, roar: 0.6, sizzle: 0.25, whine: 0, wf: 200, klaxon: 0, beams: 0 }); } }
  P.hushBack = () => { if (snd) snd.frame({ near: 0, muffled: 1, rumble: 0, roar: 0, sizzle: 0, whine: 0, wf: 200, klaxon: 0, beams: 0 }); }; P.whoosh = () => snd && snd.whoosh();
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
  P.start = (where) => { if (where === "portal") { P.enter(PORT.x - 1.2, PORT.z, PI); P.me.y = PORT.deck; return; } /* (out of the portal, facing the door) */ const at = new URLSearchParams(location.search).get("at"); if (at && where !== "door") { const [x, z, yaw] = at.split(",").map(Number); P.enter(x, z, yaw || 0); } else if (where === "door" || where === "hall") P.enter(HALL.x0 + 1.6, HALL.zc, 0); else P.enter(L.x0 + 1.2, (L.z0 + L.z1) / 2 + 0.6, 0); }; // (?hall, or in through the front doors: just inside them, facing the statue)
  P.atDoors = () => P.me.x < HALL.x0 + 1.9 && DOORS.some((d) => Math.abs(P.me.z - d.z) < d.w / 2 + 0.4) && Math.cos(P.me.yaw - PI) > 0.4; // (facing the front doors, close: E goes out) // (&at=x,z,yaw: anywhere, for close-ups) // (?mazehall: in the lobby, facing the tunnel)
  P.atStaffDoor = () => P.facing(g.staff.x, g.staff.z, 1.5, 0.6); // (E opens it, from either side; it shuts by itself)
  P.leaving = () => P.me.x < HALL.x0 + 0.36 && DOORS.some((d) => Math.abs(P.me.z - d.z) < d.w / 2) && Math.cos(P.me.yaw - PI) > 0.5; // (walked right up against one of the front doors: out you go)
  P.frame = (dt, k, camera, playing, sound) => { P.move(dt, k, () => sound && sound.step(0.32)); P.look(dt, camera, playing); backFrame(dt, sound); if (sound) sound.frame(0.15, 0, true); };
  return P;
}
