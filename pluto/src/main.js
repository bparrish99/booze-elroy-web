import * as THREE from "three";
import { makeLens } from "./lens.js";
import { Ground, BUTTE, L, near, mod, toButte, butteDist, butteTop, smooth, SUN_ELEV } from "./world.js";
import { makeTerrain, makeTextures } from "./terrain.js";
import { makeSky } from "./sky.js";
import { makeMoons } from "./moons.js";
import { makeButte } from "./butte.js";
import { Cave, MOUTH, anyCave } from "./cave.js";
import { makeCave, caveTexture } from "./cavemesh.js";
import { makeTrail } from "./trail.js";
import { Rover } from "./rover.js";
import { makeAudio } from "./audio.js";
import { makeMaze, makeDoor } from "./maze.js";
import { COMMON } from "./glsl.js";
import { makeBarDoor } from "./bardoor.js";
import { makeBar } from "./bar.js";
import { makeArcade } from "./arcade.js";
import { Walker } from "./walker.js";
import { makeBarSound } from "./barsound.js";
import { airUniforms } from "./globe.js";
import { makeVoyage } from "./voyage.js";

import { makeOther } from "./crossing.js";
import { pieces } from "./says.js";

// (from the museum: this page is in a frame over the beach's, loaded out of sight, THE ELROY PROJECT's hall first; asleep until you step through the portal: arrive())
const $ = (id) => document.getElementById(id), canvas = $("view"), cover = $("cover"), msg = $("msg"), frame = $("game"), q = new URLSearchParams(location.search); if (q.has("rock")) q.set("wall", q.get("rock") || 80); // (?rock: straight to the rock, no intro: the owner's shortcut)
const HOST = window !== window.top && parent.__shore ? parent.__shore : null; if (HOST) q.set("project", "1"); let asleep = !!HOST, awoke = 0;
const PLACES = ["rock", "inbar", "hangar", "station", "lab", "mushrooms", "base", "project", "garden", "city"]; try { const p = sessionStorage.getItem("booze-elroy-place"); sessionStorage.removeItem("booze-elroy-place"); if (PLACES.includes(p)) { q.set(p, "1"); if (p === "rock") q.set("wall", 80); } } catch { /* no storage */ } // (the game's "ghostpen" cheat: a menu of places to start, each as its own ?name; the owner, 2026-12-11)
const made = new Promise((ok) => { const w = new Worker(new URL("./gen.worker.js", import.meta.url), { type: "module" }); w.onmessage = (e) => { if (e.data.done) { ok(e.data.done); w.terminate(); }  }; w.postMessage(+q.get("cave") || anyCave()); w.onerror = (e) => { msg.textContent = "something broke: " + e.message; }; });
const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: "high-performance" }); renderer.toneMapping = THREE.NoToneMapping; renderer.localClippingEnabled = true;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.08, 14000);
const data = await made, ground = new Ground(data), cave = new Cave(data.cave, data.my), rover = new Rover(ground, data.padH, cave);
let out = q.has("surface") || q.has("wall"); // (been up to the surface yet?)
let byDoor = null; /* (the journey from Charon comes into the caves by way of the bar: the rover waits outside its door then, nose out, and R brings it back there: the owner, 2026-12-13) */
function home() { if (byDoor && !out) byDoor(); else if (out) rover.reset(MOUTH.x + 8, MOUTH.z, 0); else rover.reset(MOUTH.x + cave.start[0], MOUTH.z + cave.start[2], cave.yaw, data.my + cave.start[1]); }
home();
if (q.has("wall")) { const d = +q.get("wall") || 130; rover.reset(BUTTE.x + Math.cos(BUTTE.ang) * d, BUTTE.z + Math.sin(BUTTE.ang) * d, BUTTE.ang + Math.PI); }
function behind(m) { const d = -BUTTE.depth - m; rover.reset(BUTTE.x + Math.cos(BUTTE.ang) * d, BUTTE.z + Math.sin(BUTTE.ang) * d, BUTTE.ang); } // behind the rock, looking at the little cave
if (q.has("back") || q.has("maze")) { out = true; behind(+q.get("back") || 45); } // (?back: there; ?maze: straight into the maze) // (?wall: start in front of it)

// ---- what's drawn
const TN = 1024, track = new Uint8Array(TN * TN), trackTex = new THREE.DataTexture(track, TN, TN, THREE.RedFormat, THREE.UnsignedByteType); trackTex.wrapS = trackTex.wrapT = THREE.RepeatWrapping; trackTex.magFilter = THREE.LinearFilter; trackTex.minFilter = THREE.LinearMipmapLinearFilter; trackTex.generateMipmaps = true; trackTex.anisotropy = 8; trackTex.needsUpdate = true;
const cam = new THREE.Vector3(), { load: loadGlobe, ...airU } = airUniforms(), shared = { ...airU, ...makeTextures(data), uCam: { value: cam }, uLampP: { value: new THREE.Vector4() }, uLampD: { value: new THREE.Vector3(1, 0, 0) }, uRoverInv: { value: new THREE.Matrix4() }, uRover: { value: new THREE.Vector2() }, uTrack: { value: trackTex }, uGlow: { value: 0 }, uPx: { value: 1 }, uMouth: { value: new THREE.Vector3(MOUTH.x, data.my, MOUTH.z) }, uMouthRel: { value: new THREE.Vector3() }, uCave: { value: caveTexture(data.cave.f) }, uCaveTrack: { value: null }, uBar: { value: new THREE.Vector3(0, 1e4, 0) }, uHat: { value: new THREE.Vector4(1, 0, 0, 0) } };
Object.defineProperty(shared, "load", { value: loadGlobe, enumerable: false });
const caveTrack = new Uint8Array(TN * TN * 4), caveTrackTex = new THREE.DataTexture(caveTrack, TN, TN, THREE.RGBAFormat, THREE.UnsignedByteType); caveTrackTex.magFilter = THREE.LinearFilter; caveTrackTex.minFilter = THREE.LinearMipmapLinearFilter; caveTrackTex.generateMipmaps = true; caveTrackTex.anisotropy = 8; caveTrackTex.needsUpdate = true; shared.uCaveTrack.value = caveTrackTex;
const terrain = makeTerrain(shared, 256), butte = makeButte(shared, data.padH); butte.add(makeDoor(shared, COMMON, BUTTE.depth)); const barDoor = makeBarDoor(shared, cave, data.cave.door), caveMesh = makeCave(shared, data.walls), trail = makeTrail(shared, ground); const heavens = new THREE.Group().add(makeSky(shared), makeMoons(shared)); scene.add(heavens, terrain, butte, caveMesh, barDoor.mesh, trail.mesh, rover.mesh);
const walk = new Walker(ground, data.padH, cave, rover, barDoor); rover.door = barDoor; let foot = false; const body = () => (foot ? walk : rover); // (on foot, or in the rover)
if (q.has("bar") || q.has("inbar") || q.has("cellar")) { const d = barDoor.at, p = barDoor.spot(d.deep + Math.min(d.f, 3.4)); rover.reset(p[0], p[1], d.yaw + Math.PI, p[2] + 0.2); } // (?bar: in front of the bar's door)
if (!q.has("bar") && (HOST || ["garden", "city", "inbar", "cellar", "project", "base", "station", "hangar", "ship", "fly", "lab", "ramp", "cavern", "mushrooms", "grotto"].some((n) => q.has(n)))) { byDoor = () => { const d = barDoor.at, p = barDoor.spot(d.deep + Math.min(d.f, 3.4)); rover.reset(p[0], p[1], d.yaw, p[2] + 0.2); }; home(); }
const sun = new THREE.DirectionalLight(0xfff4e2, 5), fill = new THREE.HemisphereLight(0x52657f, 0x3c3e40, 0.3); sun.position.set(Math.cos(SUN_ELEV), Math.sin(SUN_ELEV), 0).multiplyScalar(100); scene.add(sun, fill); const hatLight = new THREE.SpotLight(0xffe6bd, 0, 40, 0.42, 0.8, 1.2); scene.add(hatLight, hatLight.target);
const { comp, pass, bloom, cap, last } = makeLens(renderer, scene, camera);
let scale = Math.min(devicePixelRatio, 1.5);
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(scale); renderer.setSize(w, h, false); comp.setPixelRatio(scale); comp.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); shared.uPx.value = Math.max(1, h * scale / 1080); }
addEventListener("resize", size); size();

// ---- the game on the wall: Booze Elroy itself, running in a little page hidden behind this one; its picture is the paint
const BARE = true; // for now (the owner, 2026-12-06): no title, menus or options on the rock: Enter shows a plain list of games (Pinback's Picks as they are now, unnamed: the game's own page for them, pared down), a game's end comes back to it, Esc there gives the rover back. false: the whole game, title screen first
let askTrip = ["garden", "city", "hangar", "ship", "fly", "station", "base", "lab", "ramp", "cavern", "mushrooms", "grotto", "project"].find((n) => q.has(n)), art = null, playing = false, heldGame = false, loops = 0;
const gw = () => frame.contentWindow, core = () => gw() && gw().__core, inGame = () => { const g = core().g; return g.scene && g.scene.name === "game" && !g.autoplay && !g.attract; };
function selfPlay() { const c = core(); c.g.autoplay = true; c.setScene("game"); }
function list() { const c = core(); c.setScene("picks"); const s = c.g.scene; if (s.pared) return; s.pared = true; const build = s.build; s.title = () => "select game mode"; s.build = function () { build.call(this); this.decor = this.decor.filter((d) => d.y < 22); }; s.build(); } // (just the names: no settings under them)
function wall() {
  const w = gw(); if (!w || !w.__R || !w.__core || !w.__core.g.scene) return;
  if (!art) { art = new THREE.CanvasTexture(w.__R.screen); art.minFilter = THREE.LinearMipmapLinearFilter; art.magFilter = THREE.LinearFilter; art.anisotropy = 8; butte.material.uniforms.uArt.value = art; butte.material.uniforms.uOn.value = 1; Object.defineProperty(w.navigator, "getGamepads", { value: gamePads, configurable: true }); if (w.__acc) w.__acc.loadPicks(); selfPlay(); w.__R.setAccount(() => null, false); // (no "login" on the rock: there's no server behind it here)
    w.addEventListener("keydown", (e) => { if (e.code === "KeyF" && !e.ctrlKey && !e.metaKey && !e.altKey && core().g.scene.name !== "nameEntry") { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) full(); return; } if (!playing) return; if (e.repeat && /^(Enter|Space|Escape)$/.test(e.code) && core().g.scene.name === "picks") { e.preventDefault(); e.stopImmediatePropagation(); return; } if (BARE && /^(KeyC|Bracket(Left|Right)|Minus|Equal)$/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (e.code === "Tab" || (e.code === "Escape" && core().g.scene.name === "attract")) { e.preventDefault(); e.stopImmediatePropagation(); leave(); } }, true); }
  if (BARE && playing && !cabin() && !/^(game|mina|picks)$/.test(w.__core.g.scene.name)) { if (w.__core.g.scene.name === "attract") leave(); else list(); } // (a game over, or left: the list again; the list left: the rover)
  const me = body(), b = toButte(me.x, me.z), d = Math.hypot(b.u, b.v); if (cabin()) return { d: 1e9, front: false }; if (playing || d < 900 || !(loops++ % 10)) art.needsUpdate = true;
  if (w.__wall) { // heard from far off: a murmur first, from its own direction, opening up as you come near
    const a = Math.atan2(near(BUTTE.z - me.z), near(BUTTE.x - me.x)) - me.yaw - (foot ? 0 : look.x), k = smooth(380, 40, d), front = b.v > 0 ? 1 : 0.45;
    if (playing) w.__wall.set(0.2 + 0.14 * k, 2600 + 2400 * k, Math.sin(a) * 0.5 * smooth(15, 80, d)); else if (started) w.__wall.set(front * 0.26 * k ** 2.2, 380 + 3000 * k ** 3, Math.sin(a) * 0.8 * smooth(15, 80, d));
  }
  return { d, front: b.v > 8 && b.v < 400 && Math.abs(b.u) < 40 + b.v * 1.2 };
}
function play() { if (cabin()) { if (!cab) return; if (trip && trip.at === "garden") document.documentElement.classList.add("nocursor"); playing = true; keys.clear(); barHint = false; cab.play(); if (locked()) document.exitPointerLock?.(); else if (!usePad) grab(); /* (the browser gives the mouse back on Esc, which it doesn't count as a keypress, only if it was we who last let it go: so it is taken for an instant and let go, and stopping by Esc looks round again at once; the owner, 2026-12-12) */ /* (the mouse let go: clicks on the list go through the glass) */ if (barSound && bar.on) barSound.duck(0.65); if (trip.at !== "garden") say(usePad ? "<kbd>View</kbd> stop playing" : "<kbd>E</kbd> stop playing", 2.5); /* (the garden's game starts seamlessly, no words: the owner) */ return; } playing = true; keys.clear(); if (heldGame) { if (core().g.paused) core().keypressed("p"); heldGame = false; } else { const g = core().g; g.autoplay = false; g.attract = false; if (BARE) list(); else core().setScene("attract"); } gw().focus(); frame.focus(); say(`<kbd>${usePad ? "Start" : "Tab"}</kbd> ${foot ? "stop playing" : trip.at === "fly" ? "back to the ship" : "back to the rover"}`, 6); }
function leave() { document.documentElement.classList.remove("nocursor"); if (cabin()) { playing = false; cab.leave(); if (barSound && bar.on) barSound.duck(1); canvas.focus(); grab(); say("", 0); return; } playing = false; if (inGame()) { if (!core().g.paused) core().keypressed("p"); heldGame = true; } else selfPlay(); canvas.focus(); told = false; }

// ---- controls
function full() { try { const d = window.top.document; /* (in a frame: the whole page) */ (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).catch(() => {}); } catch { /* ignore */ } }
document.addEventListener("fullscreenchange", () => { const kb = navigator.keyboard; try { if (document.fullscreenElement) kb.lock(["Escape"]).catch(() => {}); else kb.unlock(); } catch { /* ignore */ } }); // (Esc stays the game's, where the browser allows)
// the mouse on the rock: where its ray meets the paint, as a place in the game's own page
// the mouse is grabbed once you start (the owner: out of the way): moving it looks round. Esc lets it go, a click takes it back
const locked = () => document.pointerLockElement === canvas; document.addEventListener("pointerlockchange", () => { if (playing && cabin() && locked()) document.exitPointerLock(); }); /* (play(): only for an instant) */
function grab() { if (locked() || !canvas.requestPointerLock) return; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch { /* ignore */ } }
function onRock(e0) {
  const e = locked() ? { clientX: innerWidth / 2, clientY: innerHeight / 2 } : e0; // (grabbed: what you're looking straight at)
  if (!at || body().under || !art) return null; const inv = new THREE.Matrix4().copy(butte.matrix).invert(), o = new THREE.Vector3().applyMatrix4(inv), d = new THREE.Vector3(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0.5).unproject(camera).applyMatrix4(inv).sub(o), t = (1.2 - o.z) / d.z;
  if (o.z < 1.2 || t < 0) return null; const u = 0.5 - (o.x + d.x * t) / BUTTE.artW, v = 0.5 - (o.y + d.y * t - BUTTE.artY) / BUTTE.artH; return u > 0 && u < 1 && v > 0 && v < 1 ? { u, v } : null;
}
function onGlass(e) { // a machine's glass: where on its picture the mouse is (machine.js machineGlass's mapping, backwards)
  const shot = bar && bar.on ? bar.shot : trip.at === "station" ? trip.orbit && trip.orbit.machine && trip.orbit.machine.shot : trip.at === "base" ? trip.base && (trip.base.atBarCab() ? trip.base.machine2 : trip.base.machine)?.shot : trip.lab && trip.lab.machine && trip.lab.machine.shot; if (!shot) return null;
  const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); const h = rc.intersectObject(shot)[0]; if (!h || !h.uv) return null;
  const px = h.uv.x * 2 - 1, py = h.uv.y * 2 - 1, qx = px * (1 + 0.035 * py * py) * 1.02, qy = py * (1 + 0.035 * px * px) * 1.02, u = qx * 0.5 + 0.5, v = 0.5 - qy * 0.5; return u > 0 && u < 1 && v > 0 && v < 1 ? { u, v } : null;
}
function pokeCab(type, p, e) { if (!cab || !cab.ready) return; const w = cab.win(), c = w.document.getElementById("screen"); if (!c) return; const r = c.getBoundingClientRect(); c.dispatchEvent(new w.PointerEvent(type, { clientX: r.left + p.u * r.width, clientY: r.top + p.v * r.height, pointerId: 1, pointerType: "mouse", isPrimary: true, button: type === "pointermove" ? -1 : e.button || 0, buttons: e.buttons, bubbles: true, cancelable: true })); }
function poke(type, p, e) { const w = gw(), c = w.__R && w.document.getElementById("screen"); if (!c) return; const r = c.getBoundingClientRect(); c.dispatchEvent(new w.PointerEvent(type, { clientX: r.left + p.u * r.width, clientY: r.top + p.v * r.height, pointerId: 1, pointerType: "mouse", isPrimary: true, button: type === "pointermove" ? -1 : 0, buttons: e.buttons, bubbles: true, cancelable: true })); }
let pressed = null, moved = 0, told = false;
const keys = new Set(), look = { x: 0, y: 0, drag: false, t: 0 }; let inside = !q.has("outside"), lights = false, brake = false, lamp = 0, litAt = 0, started = false, zoom = 1, hintT = 0, audio = null;
function say(html, sec) { if (html) $("hint").innerHTML = pieces(html); $("hint").classList.toggle("on", !!html); hintT = sec; }
addEventListener("keydown", (e) => {
  usePad = false; if (!started) { if (e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Control|Alt|Meta|Shift|OS)/.test(e.code)) return; if (e.code === "KeyF" && !e.repeat) full(); if (e.code === "KeyL") start(); return; } if (playing && cabin() && (e.code === "Tab" || e.code === "Escape")) { e.preventDefault(); if (e.code === "Escape") leave(); return; } if (playing || e.ctrlKey || e.metaKey || e.altKey) return; if (maze && maze.on) { mazeKey(e); return; } if (bar && bar.on) { barKey(e); return; } if (trip.at) { tripKey(e); return; }
  if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); keys.add(e.code); if (e.repeat) return;
  const act = e.code === "Enter" || (e.code === "KeyE" && foot && !byRover()); if (e.code === "KeyE" && !atBar() && (!foot || byRover())) { hop(); return; } // (E: whatever there is to do here; in the rover, always getting out)
  if (e.code === "KeyF") full(); if (e.code === "KeyL") { if (foot) hat = !hat; else lights = !lights; } if (!foot && e.code === "KeyC") { inside = !inside; look.x = look.y = 0; } if (!foot && e.code === "KeyB") brake = !brake; if (!foot && /^(KeyW|KeyS|ArrowUp|ArrowDown)$/.test(e.code)) brake = false; // (driving off lets it go)
  if (e.code === "KeyR") { brake = foot = false; home(); chase = null; look.x = look.y = 0; say("", 0); } if ((act || e.code === "KeyE") && atBar()) { e.preventDefault(); if (!warping) intoBar(); } else if (act && at && at.front) { e.preventDefault(); play(); }
});
addEventListener("keyup", (e) => keys.delete(e.code)); addEventListener("blur", () => keys.clear());
canvas.addEventListener("pointerdown", (e) => { if (playing && cabin()) { const p = e.button === 0 && onGlass(e); if (p) pokeCab("pointerdown", p, e); cab.focus(); return; } moved = 0; if (!locked()) grab(); else if (trip.at && e.button === 0) trip.click(); if (trip.at) { look.drag = true; return; } const p = e.button === 0 && onRock(e); pressed = p || null; if (playing && p) { poke("pointerdown", p, e); return; } look.drag = true; if (!locked()) try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
canvas.addEventListener("mousedown", (e) => { if (playing) { e.preventDefault(); if (cabin()) cab.focus(); else gw().focus(); } }); // (looking round mid-game: the keys stay with the game)
canvas.addEventListener("pointermove", (e) => { moved += Math.abs(e.movementX) + Math.abs(e.movementY); if (playing && cabin() && !locked()) { const p = onGlass(e); pokeCab(p ? "pointermove" : "pointerleave", p || { u: -1, v: -1 }, e); return; } if (playing && !look.drag && !locked()) { const p = onRock(e); if (p) poke("pointermove", p, e); return; } if (!look.drag && !locked()) return; const s = locked() ? 0.0022 : 0.004; const mv = (v) => Math.max(-200, Math.min(200, v)) * s; look.x += mv(e.movementX); look.y = Math.max(-1.1, Math.min(1.1, look.y + mv(e.movementY))); look.t = 0; });
addEventListener("contextmenu", (e) => e.preventDefault()); // (no browser menu on a right-click: it looks round like the left)
canvas.addEventListener("pointerup", (e) => { if (playing && cabin()) { const p = onGlass(e); if (p) pokeCab("pointerup", p, e); return; } if (trip.at) { look.drag = false; pressed = null; return; } if (playing && pressed && !look.drag) poke("pointerup", onRock(e) || pressed, e); else if (!playing && pressed && moved < 5 && started && at && at.front) play(); look.drag = false; pressed = null; }); canvas.addEventListener("wheel", (e) => { zoom = Math.max(0.6, Math.min(4, zoom * Math.exp(e.deltaY * 0.001))); }, { passive: true });
// on foot (walker.js): E gets out of the rover and back in, anywhere
let hat = true, hatL = 0, footHint = ""; const atBar = () => { const b = foot && walk.under && barDoor.ahead(walk); return !!b && b[0] < 1.8 && Math.abs(b[1]) < 1.1 && Math.cos(walk.yaw - barDoor.at.yaw) < -0.3; }, byRover = () => Math.hypot(near(walk.x - rover.x), near(walk.z - rover.z)) < 3 && Math.abs(walk.y - rover.y) < 2.5;
function hop() {
  if (!started || playing || warping) return; if (foot) { if (!byRover()) return; foot = false; teach(); look.x = look.y = 0; chase = null; bob = rover.y; keys.clear(); footHint = ""; say("", 0); return; }
  if (!rover.grounded || Math.hypot(rover.vx, rover.vz) > 1) { say("stop first", 2); return; }
  const c = Math.cos(rover.yaw), s = Math.sin(rover.yaw); for (const [f, t] of [[0, -1.75], [0, 1.75], [1.95, 0], [-2.1, 0], [1.6, -1.6], [1.6, 1.6], [-1.8, -1.6], [-1.8, 1.6]]) { const x = rover.x + c * f - s * t, z = rover.z + s * f + c * t; if (rover.under ? !walk.room(x, rover.y + 0.1, z) : butteNear(x, z) || Math.abs(ground.height(x, z) - rover.y) > 1.4) continue; walk.put(x, z, rover.yaw + look.x, rover.under ? rover.y + 0.1 : undefined); foot = brake = true; look.x = look.y = 0; keys.clear(); hatL = 0; $("controls").classList.remove("on");
    say(usePad ? "left stick walk &emsp; <kbd>RB</kbd> run &emsp; <kbd>A</kbd> jump &emsp; <kbd>X</kbd> lamp &emsp; <kbd>View</kbd> back in" : "<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk &emsp; <kbd>Shift</kbd> run &emsp; <kbd>Space</kbd> jump &emsp; <kbd>L</kbd> lamp &emsp; <kbd>E</kbd> back in", 8); return; }
  say("no room to get out here", 2);
}
const butteNear = (x, z) => { const b = toButte(x, z); return butteDist(b.u, b.v) < 3 && rover.y < data.padH + butteTop(b.u, b.v) - 2; };
// a gamepad: driving, and handed on to the game while you play (except Start, which is how you leave it)
let usePad = false; const pad = { was: [], go: 0, turn: 0, side: 0, boost: 0, jet: 0, wait: false }, BLANK = { buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
const pads = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((p) => p && p.buttons.length > 9);
function gamePads() { if (maze && maze.on) { const want = maze.want(); return [{ buttons: BLANK.buttons.map((b, i) => (want !== null && i === [15, 13, 14, 12][want] ? { pressed: true, value: 1 } : b)), axes: BLANK.axes }]; } const p = pads()[0]; if (!playing || !p) return [BLANK]; if (pad.wait) return [BLANK]; return [{ buttons: p.buttons.map((b, i) => (i === 8 || i === 9 || (BARE && i === 1 && core().g.scene.name !== "picks") ? BLANK.buttons[0] : b)), axes: [...p.axes] }]; }
function pollPad(dt) {
  const p = pads()[0]; pad.roll = pad.go = pad.turn = pad.side = pad.boost = pad.jet = 0; if (!p) return; if (!started) msg.innerHTML = "<kbd>X</kbd> &nbsp;lights"; // (a gamepad in hand)
  const b = p.buttons.map((x) => x.pressed), hit = (i) => b[i] && !pad.was[i], dz = (v) => (Math.abs(v || 0) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85), any = b.some((x, i) => x && !pad.was[i]); if (any || p.axes.some((a) => Math.abs(a) > 0.5)) usePad = true;
  if (!b.some(Boolean)) pad.wait = false;
  if (!started) { if (hit(2)) { pad.wait = true; start(); } } else if (playing && cabin()) { if (hit(8)) leave(); } else if (hit(9)) { if (maze && maze.on) outOfMaze(); else if (playing) leave(); else if (bar && bar.on) { if (!bar.sit.s && bar.atMachine()) { pad.wait = true; play(); } } else if (!trip.at && at && at.front && !body().under) { pad.wait = true; play(); } }
  else if (maze && maze.on) { const sx = p.axes[0] || 0, sy = p.axes[1] || 0, d = b[14] || sx < -0.5 ? -1 : b[15] || sx > 0.5 ? 1 : b[13] || sy > 0.6 ? 2 : b[12] || sy < -0.6 ? 0 : null; if (d !== pad.steer) { if (d !== null) maze.steer(d); else if (pad.steer !== undefined) maze.release(); } pad.steer = d; if (hit(3)) { inside = !inside; look.x = look.y = 0; } }
  else if (bar && bar.on) { if (!playing && !pad.wait) { pad.go = b[12] ? 1 : b[13] ? -1 : -dz(p.axes[1]); pad.turn = b[14] ? -1 : b[15] ? 1 : dz(p.axes[0]); pad.boost = b[5] || b[10] || p.buttons[7].value > 0.4 ? 1 : 0; if (hit(0)) { if (!bar.sit.s && bar.atMachine()) pad.wait = true; barAct(); } } }
  else if (trip.at) { if (!playing && !pad.wait) { const v = (i) => (p.buttons[i] ? p.buttons[i].value : 0), w = trip.at === "hangar" || trip.at === "station" || trip.at === "lab" || trip.at === "garden" || trip.at === "city"; pad.turn = b[14] ? -1 : b[15] ? 1 : dz(p.axes[0]); if (w) { pad.go = b[12] ? 1 : b[13] ? -1 : -dz(p.axes[1]); pad.boost = b[5] || b[10] || v(7) > 0.4 ? 1 : 0; } else { pad.go = v(7) - v(6); if (Math.abs(pad.go) < 0.05) pad.go = 0; pad.roll = (b[5] ? 1 : 0) - (b[4] ? 1 : 0); if (trip.at === "fly" && trip.star.S.mode === "free") trip.steer(pad.turn * dt * 1.9, dz(p.axes[1]) * dt * 1.9); if (pad.go > 0.5 && !pad.went) trip.go(); pad.went = pad.go > 0.5; if (hit(3)) trip.flip(); if (hit(2)) trip.jet(); if (hit(1)) trip.brake(); } if (hit(0)) { if (trip.at === "station" && trip.orbit.atMachine()) pad.wait = true; trip.act(true); } } }
  else if (foot && !playing && !pad.wait) { pad.go = b[12] ? 1 : b[13] ? -1 : -dz(p.axes[1]); pad.side = b[14] ? -1 : b[15] ? 1 : dz(p.axes[0]); pad.boost = b[5] || b[10] || p.buttons[7].value > 0.4 ? 1 : 0; if (hit(0) && atBar()) { pad.wait = true; if (!warping) intoBar(); } else pad.jet = b[0] ? 1 : 0; if (hit(2)) hat = !hat; if (hit(8)) hop(); }
  else if (!playing && !pad.wait) {
    if (hit(8)) hop();
    const v = (i) => (p.buttons[i] ? p.buttons[i].value : 0), tr = v(7) - v(6), sx = dz(p.axes[0]); pad.go = Math.abs(tr) > 0.05 ? tr : b[12] ? 1 : b[13] ? -1 : 0; pad.turn = b[14] ? -1 : b[15] ? 1 : sx * Math.abs(sx) ** 0.4; pad.boost = b[5] ? 1 : 0; pad.jet = b[0] ? 1 : 0;
    if (hit(3)) { inside = !inside; look.x = look.y = 0; } if (hit(2)) lights = !lights; if (hit(1)) brake = !brake; if (pad.go && !pad.went) brake = false; pad.went = !!pad.go;
  }
  if (started && !pad.wait) { const lx = dz(p.axes[2]), ly = dz(p.axes[3]); if ((lx || ly) && trip.at === "fly") { const k = trip.star.looking || trip.star.S.mode !== "free" ? 1 : 5; trip.glance(lx * 2.4 * k * dt, ly * 1.6 * k * dt); } else if (lx || ly) { look.x += lx * 2.4 * dt; look.y = Math.max(-1.1, Math.min(1.1, look.y + ly * 1.6 * dt)); look.t = 0; } }
  pad.was = b;
}
const wake = () => { if (!started || asleep) return; if (audio && audio.ctx.state === "suspended") audio.ctx.resume(); for (const o of (gw().__wall || { outs: [] }).outs) if (o.ctx.state === "suspended") o.ctx.resume(); };
addEventListener("keydown", wake, true); addEventListener("pointerdown", wake, true); // (browsers keep the sound off until a key or click: a gamepad doesn't count)
let taught = false; function teach() { if (taught) return; taught = true; $("controls").classList.add("on"); setTimeout(() => $("controls").classList.remove("on"), 10000); } // (how the rover drives, the first time you sit in it)
function start() { if (started) return; started = true; cover.classList.add("gone"); lights = true; litAt = performance.now(); grab(); $("controls").classList.toggle("gp", usePad); setTimeout(() => { if (!trip.at && !(bar && bar.on) && !foot) teach(); }, 3000); audio = makeAudio(); canvas.focus(); for (const o of (gw().__wall || { outs: [] }).outs) o.ctx.resume(); }
msg.addEventListener("click", start); if (!HOST && (q.has("rock") || askTrip || q.has("back") || q.has("maze") || q.has("bar") || q.has("inbar") || q.has("cellar"))) start();

// ---- inside the rock (maze.js): a small cave at its back, and in there the game itself, all round you, the rover in Pac-Man's place
let maze = null, warping = 0, askMaze = q.has("maze"); const port = $("port"), arc = $("arc"), ax = arc.getContext("2d", { willReadFrequently: true }), warp = $("warp");
const FADE = 320; function swap(fn) { if (warping) return; warping = 1; warp.style.transition = `opacity ${FADE}ms`; warp.style.opacity = 1; setTimeout(() => { fn(); chase = null; look.x = look.y = 0; warp.style.opacity = 0; setTimeout(() => { warping = 0; warp.style.transition = "none"; }, FADE); }, FADE + 40); }
function intoMaze() { swap(() => { if (!maze) maze = makeMaze(core, gw().__R.screen); heldGame = false; keys.clear(); brake = false; maze.scene.add(rover.mesh); pass.scene = maze.scene; bloom.strength = 0.55; bloom.threshold = 0.8; cap.value = 4; gw().__wall.inside(true); gw().__wall.set(0.3, 5000, 0); maze.start(); arc.classList.add("on"); $("controls").classList.remove("on");
  say(usePad ? "<kbd>&#9664;</kbd><kbd>&#9654;</kbd> turn &emsp; <kbd>&#9660;</kbd> turn around &emsp; <kbd>Y</kbd> change view &emsp; <kbd>Start</kbd> leave" : "<kbd>A</kbd><kbd>D</kbd> turn &emsp; <kbd>S</kbd> turn around &emsp; <kbd>C</kbd> change view &emsp; wheel zoom &emsp; <kbd>P</kbd> pause &emsp; <kbd>R</kbd> restart &emsp; <kbd>Tab</kbd> leave", 9); }); }
function outOfMaze() { swap(() => { maze.on = false; port.style.opacity = 0; scene.add(rover.mesh); pass.scene = scene; bloom.strength = 0.32; bloom.threshold = 1; cap.value = 60000; gw().__wall.inside(false); gw().__wall.set(0, 400, 0); selfPlay(); arc.classList.remove("on"); keys.clear(); brake = false; behind(17); say("", 0); }); } // (back outside, facing it: drive in again for another)
const STEER = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1, KeyS: 2, ArrowDown: 2, KeyW: 0, ArrowUp: 0 }; let steering = [];
addEventListener("keyup", (e) => { if (!steering.includes(e.code)) return; const was = steering.at(-1) === e.code; steering = steering.filter((c) => c !== e.code); if (!maze || !maze.on || !was) return; const d = STEER[steering.at(-1)]; if (d === 1 || d === -1) maze.steer(d); else maze.release(); }); // (the last one pressed counts; let go of it and one still held does)
addEventListener("blur", () => { if (steering.length && maze) maze.release(); steering = []; });
function again() { const w = gw(), g = core().g; if (g.scene.name !== "game" || g.mode === "gameover") return; w.dispatchEvent(new w.KeyboardEvent("keydown", { code: "KeyR", key: "r", cancelable: true })); maze.fresh(); } // (R: the game's own restart, as on the rock)
function mazeKey(e) {
  if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; const d = STEER[e.code]; if (d !== undefined) { steering.push(e.code); maze.steer(d); }
  if (e.code === "KeyC") { inside = !inside; look.x = look.y = 0; } if (e.code === "KeyF") full(); if (e.code === "KeyP") core().keypressed("p"); if (e.code === "KeyR" && !warping) again(); if (e.code === "Tab" || e.code === "Escape") outOfMaze();
}
function mazeFrame(dt) {
  if (maze.over() && !warping) outOfMaze(); // (game over)
  const me = maze.me; look.t += dt; if (look.t > 0.8 && !look.drag) { look.x *= Math.exp(-dt * 4); if (inside) look.y *= Math.exp(-dt * 4); }
  maze.frame(dt, rover, camera.position); if (me.snap) { me.snap = false; chase = null; } const g = core().g, gone = me.gone;
  if (inside) { const yw = me.yaw + look.x, ph = -look.y * 0.8 + gone * 0.5, r = gone * 1.1; camera.position.set(me.x - Math.cos(me.yaw) * 0.15, 1.75 - gone * 1.35, me.z - Math.sin(me.yaw) * 0.15); camera.up.set(-Math.sin(yw) * Math.sin(r), Math.cos(r), Math.cos(yw) * Math.sin(r)); aim.set(Math.cos(ph) * Math.cos(yw), Math.sin(ph) - 0.015, Math.cos(ph) * Math.sin(yw)).add(camera.position); chase = null; }
  else { const a = me.yaw + look.x, D = 7.2 * zoom, e = Math.min(1.5, Math.max(0.05, 0.36 + look.y)); if (!chase) chase = { a, y: 0 }; chase.a += (mod(a - chase.a + Math.PI, 2 * Math.PI) - Math.PI) * Math.min(1, dt * (look.t < 0.2 ? 20 : 5.5)); camera.position.set(me.x - Math.cos(chase.a) * Math.cos(e) * D, 1 + Math.sin(e) * D, me.z - Math.sin(chase.a) * Math.cos(e) * D); camera.up.set(0, 1, 0); aim.set(me.x, 1.5, me.z); }
  camera.lookAt(aim); camera.updateMatrixWorld(); rover.mesh.visible = !inside; port.style.opacity = 0.92 * smooth(0, 1, me.port); if (!warping) warp.style.opacity = inside ? smooth(0.55, 1, gone) : 0;
  // the score, the lives and READY!: cut out of the game's own picture; its films (between boards) whole
  const s = gw().__R.screen, r = devicePixelRatio || 1, film = maze.film(), k = film ? innerHeight / 288 : Math.max(1, Math.round(innerHeight * r / 360)) / r, w = Math.ceil(innerWidth / k), h = film ? 288 : Math.ceil(innerHeight / k); // (a small picture, in the game's own pixels, blown up by the page)
  if (arc.width !== w || arc.height !== h || arc.k !== k) { arc.width = w; arc.height = h; arc.k = k; arc.style.width = w * k + "px"; arc.style.height = h * k + "px"; } ax.clearRect(0, 0, w, h);
  const x = Math.round((w - 224) / 2), cut = (sy, sh, y, sx = 0, sw = 224) => ax.drawImage(s, sx, sy, sw, sh, x + sx, Math.round(y), sw, sh);
  if (film) cut(0, 288, 0); else { cut(0, 16, 6); cut(272, 16, h - 20); if (g.mode === "playerUp") cut(112, 8, h * 0.3, 72, 80); if (/^(playerUp|ready|gameover)$/.test(g.mode)) cut(160, 8, h * 0.3 + 20, 72, 80); }
}

// ---- the bar (bar.js): through its door in the cave, on foot. The rover waits outside where you left it
let bar = null, cab = null, cabArt = null, barSound = null, barHint = false, askBar = q.has("inbar") || q.has("cellar"), askCellar = q.has("cellar"); /* (?cellar: straight in, down in the basement facing the elevator: the owner, 2026-12-09) */ const loaded = { bar: null };
const cabin = () => (bar && bar.on) || (trip && (trip.at === "station" || trip.at === "base" || (trip.at === "lab" && trip.lab && trip.lab.nearCab()) || (trip.at === "garden" && trip.garden && trip.garden.wantGame()) || (trip.at === "city" && trip.city && trip.city.nearCab()))); // (somewhere with a machine; the garden's while its illusion is locked)
let labCab = false, cityCab = false; /* (THE NINTH KEY's machine running: only while you're in the bar) */ // (the grotto's machine running: only while you're near it)
const getBar = () => (loaded.bar ||= makeBar(renderer, null)); // (made the first time, behind the dark between here and there: made as you came near, the hitch would give the door away)
function intoBar() { if (warping) return; warping = 1; warp.style.transition = `opacity ${FADE}ms`; warp.style.opacity = 1; setTimeout(async () => { try { bar = await getBar(); } catch (e) { console.error(e); loaded.bar = null; warp.style.opacity = 0; warping = 0; return; } // (it couldn't be fetched: still outside)
  openBar(); if (askCellar) { askCellar = false; const L = bar.lift; Object.assign(bar.me, { x: L.X + 1.7, z: L.Z, y: L.Y, yaw: Math.PI, pitch: 0 }); } warp.style.opacity = 0; setTimeout(() => { warping = 0; warp.style.transition = "none"; }, FADE); }, FADE + 40); }
const cabV = new THREE.Vector3(), cabDist = () => { const sh = bar && bar.on ? [bar.shot] : trip.at === "station" ? [trip.orbit?.machine?.shot] : trip.at === "base" ? [trip.base?.machine?.shot, trip.base?.machine2?.shot] : trip.at === "city" ? [trip.city?.machine?.shot] : [trip.lab?.machine?.shot]; let d = 1e9; for (const o of sh) if (o) d = Math.min(d, camera.position.distanceTo(o.getWorldPosition(cabV))); return d; }; // (how far you are from the machine whose game is on: it fades with distance)
const cabs = {}; /* (the machines' page) */ function newCab(n) { const c = cabs[n] = makeArcade({ classic: n === "garden", full, leave, playing: () => playing && cabin(), pads: () => { const p = pads()[0]; return !playing || cab !== c || !cabin() || !p || pad.wait ? [BLANK] : [{ buttons: p.buttons.map((b, i) => (i === 8 ? BLANK.buttons[0] : b)), axes: [...p.axes] }]; } }); return c; }
let rockHeld = false; function getCab(n = "machine") { if (cab && cab !== cabs[n]) { cab.run(false); cab.el.style.visibility = "hidden"; } cab = cabs[n] || newCab(n); if (!rockHeld) { rockHeld = true; const w = gw(), raf = w.requestAnimationFrame.bind(w); w.requestAnimationFrame = (f) => ((bar && bar.on) || trip.indoors ? (rockWait.push(f), 0) : raf(f)); } cab.run(true); cab.el.style.visibility = ""; } // (the rock's game stands still meanwhile)
const cabOff = () => { if (!cab) return; cab.run(false); cab.el.style.visibility = "hidden"; }, rockOn = () => { for (const f of rockWait.splice(0)) gw().requestAnimationFrame(f); };
function openBar(bell) { bar.enter(); getCab(); keys.clear(); brake = false; rover.vx = rover.vz = rover.vy = 0; look.x = look.y = 0; pass.scene = bar.scene; bloom.strength = 0.2; bloom.threshold = 1.2; bloom.radius = 0.6; cap.value = 6; camera.near = 0.04; camera.updateProjectionMatrix(); gw().__wall.set(0, 400, 0); if (audio) { barSound ||= makeBarSound(audio.ctx); barSound.start(bell); } $("controls").classList.remove("on"); barHint = false;
  say(usePad ? "left stick walk &emsp; right stick look &emsp; <kbd>RB</kbd> run" : "<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk &emsp; mouse look &emsp; <kbd>Shift</kbd> run", 7); }
const rockWait = []; function outOfBar() { swap(() => { barHint = false; say("", 0); puffs.visible = true; bar.on = false; cabOff(); rockOn(); const p = barDoor.spot(1.1); walk.put(p[0], p[1], barDoor.at.yaw, p[2] + 0.1); foot = brake = true; footHint = ""; camera.fov = 62; pass.scene = scene; bloom.strength = 0.32; bloom.threshold = 1; bloom.radius = 0.75; cap.value = 60000; camera.near = 0.08; camera.updateProjectionMatrix(); if (barSound) barSound.stop(); keys.clear(); say("", 0); }); }
function barKey(e) { if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); keys.add(e.code); if (e.repeat) return; if (e.code === "KeyF") full(); if ((e.code === "Enter" || e.code === "KeyE") && !warping) { e.preventDefault(); barAct(); } }
function barAct() { if (playing || trip.ride) return; if (bar.atButton()) trip.press(bar, bar.buttons && bar.buttons.aimed); else if (bar.sit.s) bar.getUp(); else if (bar.atMachine()) play(); else if (bar.atHatch()) bar.toggle(barSound); else if (bar.leaving()) { if (!warping) outOfBar(); } else if (bar.sitDown(barSound)) say(`<kbd>${usePad ? "A" : "E"}</kbd> get up`, 3); }
function cabPic(place) { const c = cab.screen(); if (c && (!cabArt || cabArt.image !== c)) { cabArt = new THREE.CanvasTexture(c); cabArt.minFilter = THREE.LinearMipmapLinearFilter; cabArt.anisotropy = 8; } if (cabArt && place.pic !== cabArt) { place.pic = cabArt; place.setGame(cabArt); } }
function barFrame(dt) {
  trip.riding(dt); if (!bar.on) return;
  const on = (...k) => (k.some((c) => keys.has(c)) ? 1 : 0), me = bar.me, still = playing || warping; if (Math.abs(look.x) > 0.004) look.moved = true; me.yaw += look.x; me.pitch = Math.max(-1.35, Math.min(1.35, me.pitch - look.y)); look.x = look.y = 0; if (!playing) me.yaw += (on("ArrowRight") - on("ArrowLeft")) * 2 * dt;
  { cabPic(bar); if (cabArt && ((me.z > 8 && me.y > -1) || playing)) cabArt.needsUpdate = true; } bar.frame(dt, still ? { go: 0, side: 0 } : { go: (on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown")) || pad.go, side: (on("KeyD") - on("KeyA")) || pad.turn, fast: on("ShiftLeft", "ShiftRight") || pad.boost }, camera, playing, barSound);
  cab.place(bar.glassAt(innerWidth, innerHeight), playing && cab.dialog(), cabDist());
  if (!still && bar.atDoor()) outOfBar(); if (bar.sit.yaw !== null && look.moved) bar.sit.yaw = null; look.moved = false; const aimed = trip.buttons(bar, bar.atButton()), near_ = !still && !trip.ride && !bar.sit.s && (bar.atButton() ? (aimed ? "press the button" : false) : bar.atMachine() ? "play" : bar.atHatch() ? (bar.hatch.open ? "close" : "open") : bar.leaving() ? "leave bar" : bar.atSeat() ? "sit" : false); if (near_ !== barHint) { barHint = near_; if (near_) say(`<kbd>${usePad ? "A" : "E"}</kbd> ${near_}`, 1e9); else if (!playing && !bar.sit.s) say("", 0); }
}
// ---- the elevator, the hangar, the starship, the station (voyage.js)
let shakeBy = 0, lean = 0, jolt = 0; const LOOKS = { hangar: [0.13, 1.1, 0.45, 5], seat: [0.13, 1.1, 0.45, 5], station: [0.22, 1.2, 0.6, 8], lab: [0.2, 1.1, 0.5, 6], cavern: [0.32, 0.9, 0.55, 6], base: [0.22, 1.2, 0.6, 8], grotto: [0.2, 1.2, 0.6, 6], /* (the grotto: the bar's, so the machine's glass doesn't blaze) */ fly: [0.35, 1, 0.75, 400], garden: [0.16, 1.15, 0.6, 8], city: [0.35, 1.0, 0.65, 10] };
const trip = makeVoyage({ renderer, camera, shared, sky: heavens, star: { scene, shared, ground, data, camera, cam, sun, fill, renderer }, say, pad: () => usePad, audio: () => audio, busy: () => !!warping, through, gently: () => asleep, playing: () => playing, play, swap,
  dark(v, ms) { warp.style.transition = `opacity ${ms}ms`; warp.style.opacity = v; }, shake(v) { shakeBy = v; }, lean(v) { lean = v; }, jolt(v) { jolt = Math.max(jolt, v); },
  look(n) { [bloom.strength, bloom.threshold, bloom.radius, cap.value] = LOOKS[n]; },
  stage(n, s, keep) { pass.scene = s; [bloom.strength, bloom.threshold, bloom.radius, cap.value] = LOOKS[n]; if (n !== "fly") { camera.near = 0.05; camera.far = 14000; camera.updateProjectionMatrix(); } if (!keep) keys.clear(); /* (keep: walked in, still walking) */ look.x = look.y = 0; shakeBy = 0; gw().__wall?.set(0, 400, 0); rover.mesh.visible = caveMesh.visible = barDoor.mesh.visible = trail.mesh.visible = puffs.visible = false; terrain.visible = butte.visible = true; shared.uHat.value.w = hatLight.intensity = 0; shared.uLampP.value.w = 0; $("controls").classList.remove("on"); if (n === "station" || n === "lab" || n === "base") { getCab(); labCab = n === "lab"; } if (n === "garden") { getCab("garden"); cabOff(); } /* (loaded on arrival, asleep till the illusion locks) */ /* (the grotto's machine loaded as you arrive, like the station's, right after your key press: loaded later, mid-walk, the browser kept its sound off) */ else cabOff(); if (n === "fly") rockOn(); },
  bar: { get: async () => (bar = await getBar()), it: () => bar, leave() { bar.on = false; if (barSound) barSound.stop(); }, enter() { openBar(false); } } });
function tripKey(e) { if (HOST && /^(Key[WASD]|Arrow.*)$/.test(e.code)) grab(); /* (walking takes the mouse, as on the beach) */ if (/^(Arrow|Space|Tab|Enter)/.test(e.code)) e.preventDefault(); keys.add(e.code); if (e.repeat) return; if (e.code === "KeyF") full(); if (e.code === "KeyC") trip.flip(); if ((e.code === "NumpadAdd" || e.code === "NumpadSubtract") && trip.at === "garden" && trip.garden && !trip.garden.locked()) { const r = trip.garden.daySpeed(e.code === "NumpadAdd" ? 1 : -1); say(r === 0 ? "time stands still" : `time x${r < 1 ? r.toFixed(2).replace(/0+$/, "") : r}`, 2); } /* (the garden's day, as the beach's: the owner) */ if (e.code === "KeyT" || e.code === "KeyJ") trip.jet(); if (e.code === "Enter" && rockSeen) { play(); return; } if (e.code === "KeyE" || e.code === "Enter") trip.act(); if (e.code === "Space") trip.hop(); if (e.code === "KeyW" || e.code === "ArrowUp") trip.go(); if (e.code === "KeyB") trip.brake(); }
function tripFrame(dt) {
  const on = (...k) => (k.some((c) => keys.has(c)) ? 1 : 0); if (!warping && !playing) trip.mouse(look.x, look.y); look.x = look.y = 0; const fly = trip.at === "fly" || trip.at === "seat", side = on("KeyD") - on("KeyA"), ar = on("ArrowRight") - on("ArrowLeft"); if (ar && !playing) { if (trip.at === "fly" && trip.star.S.mode === "free") trip.steer(ar * dt * 1.4, 0); else trip.mouse(ar * dt * 2, 0); }
  trip.frame(dt, { go: (on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown")) || pad.go, side: side || pad.turn, roll: side || pad.roll, fast: on("ShiftLeft", "ShiftRight") || pad.boost, jet: on("Space") || pad.jet });
  if (trip.at === "lab" && trip.lab) { const L = trip.lab, near = L.nearCab(); if (near !== labCab) { labCab = near; if (near) getCab(); else cabOff(); } if (near) { cabPic(L); if (cabArt) cabArt.needsUpdate = true; cab.place(L.glassAt(innerWidth, innerHeight), playing && cab.dialog(), cabDist()); } } else if (labCab && trip.at !== "station" && trip.at !== "base") { labCab = false; cabOff(); }
  if (trip.at === "city" && trip.city) { const L = trip.city, near = L.nearCab(); if (near !== cityCab) { cityCab = near; if (near) getCab(); else cabOff(); } if (near) { cabPic(L); if (cabArt) cabArt.needsUpdate = true; cab.place(L.glassAt(innerWidth, innerHeight), playing && cab.dialog(), cabDist()); } } else if (cityCab) { cityCab = false; if (trip.at !== "station" && trip.at !== "base" && trip.at !== "lab") cabOff(); } /* (THE NINTH KEY's machine, as the grotto's) */
  if (trip.at === "garden" && trip.garden) { const o = trip.garden; o.cabReady = !!(cabs.garden && cabs.garden.ready); o.gmode = o.cabReady ? cabs.garden.win().__core.g.mode : null; if (o.wantGame()) { if (cab !== cabs.garden || cab.el.style.visibility) getCab("garden"); cabPic(o); if (cabArt) cabArt.needsUpdate = true; cab.place(o.glassAt(innerWidth, innerHeight), playing && cab.dialog(), 0); } else if (cab === cabs.garden && !cab.el.style.visibility) cabOff(); }
  if (trip.at === "base") { const o = trip.base; cabPic(o); if (cabArt && (o.nearCab() || playing)) cabArt.needsUpdate = true; cab.place(o.glassAt(innerWidth, innerHeight), playing && cab.dialog(), cabDist()); }
  if (trip.at === "station") { const o = trip.orbit; cabPic(o); if (cabArt && (o.me.z > 6 || playing)) cabArt.needsUpdate = true; cab.place(o.glassAt(innerWidth, innerHeight), playing && cab.dialog(), cabDist()); }
  if (trip.at === "fly") { terrain.userData.place(cam.x, cam.z); terrain.visible = shared.uHigh.value < 7500; const bc = Math.cos(BUTTE.ang), bs = Math.sin(BUTTE.ang), bx = BUTTE.x - cam.x, bz = BUTTE.z - cam.z, d = Math.hypot(bx, bz); butte.visible = d < 6000 && terrain.visible; butte.matrixAutoUpdate = false; butte.matrix.set(-bs, 0, bc, bx, 0, 1, 0, data.padH - cam.y - d * d * shared.uBend.value, bc, 0, bs, bz, 0, 0, 0, 1); butte.matrixWorldNeedsUpdate = true; if (art && (d < 900 || playing)) art.needsUpdate = true; const k = smooth(380, 40, Math.hypot(d, cam.y - data.padH)); if (playing) gw().__wall?.set(0.2 + 0.14 * k, 2600 + 2400 * k, 0); else gw().__wall?.set(0.26 * k ** 2.2, 2600, 0);
    // playing the rock from the cockpit (the owner, 2026-12-09: "I was sad I wasn't able to play on the rock from the cockpit like I was from the rover"): in front of it, low enough to see it, Enter plays, as in the rover
    { const b = toButte(cam.x, cam.z), seen = b.v > 8 && b.v < 400 && Math.abs(b.u) < 40 + b.v * 1.2 && cam.y - data.padH < 300; if (seen && !rockSeen && !playing) say("<kbd>Enter</kbd> play", 3); rockSeen = seen; }
    if (BARE && playing && !/^(game|mina|picks)$/.test(gw().__core.g.scene.name)) { if (gw().__core.g.scene.name === "attract") leave(); else list(); } } else rockSeen = false; // (the rock, if you find it from up here: in its one true place) // (the rock, if you find it from up here: in its one true place)
}
function shiver(dt) { const fov = (trip.at === "seat" || (trip.at === "fly" && trip.inside) ? 68 : 62) + (trip.at === "fly" ? 7 * smooth(0, 1, lean) : 0); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } jolt *= Math.exp(-dt * 5); const s = shakeBy + jolt * 0.03 + (trip.at === "fly" ? 0.0011 * Math.sin(Math.PI * lean) : 0); if (s > 0.0001) { camera.rotateX((Math.random() - 0.5) * s); camera.rotateY((Math.random() - 0.5) * s); camera.updateMatrixWorld(); } }
const QUIET = { grounded: false, slip: 0, thrust: 0, hit: 0, speed: 0 };

// ---- wheel tracks: a map of the 128 m round the rover that rolls along with it, wiped ahead as it goes
const tp = (v) => Math.floor(mod(v, 128) / 128 * TN); let wiped = [tp(rover.x + 64), tp(rover.z + 64)], odo = 0, stride = 0, fresh = false, caveFresh = false;
function tracks() {
  const me = body(), n = [tp(me.x + 64), tp(me.z + 64)];
  for (let a = 0; a < 2; a++) { let d = mod(n[a] - wiped[a] + TN / 2, TN) - TN / 2; const s = Math.sign(d); for (; d; d -= s) { const c = mod(wiped[a] + (s > 0 ? 1 : 0), TN); for (let i = 0; i < TN; i++) track[a ? c * TN + i : i * TN + c] = 0; wiped[a] = mod(wiped[a] + s, TN); } }
  if (foot) { const k = Math.floor(walk.pace / 0.85); if (k !== stride && walk.grounded) { stride = k; if (audio) audio.step(Math.min(1, Math.hypot(walk.vx, walk.vz) / 5)); const c = Math.cos(walk.yaw), s = Math.sin(walk.yaw), o = k % 2 ? 0.13 : -0.13, x = walk.x - s * o, z = walk.z + c * o; // (footprints)
    if (walk.under) { const a = Math.floor((near(x - MOUTH.x) + 246) * 4), b = Math.floor((near(z - MOUTH.z) + 128) * 4); if (a >= 0 && b >= 0 && a < TN && b < TN) { const i = (b * TN + a) * 4; caveTrack[i] = Math.max(caveTrack[i], 150); caveFresh = true; } } else { for (const f of [-0.06, 0.07]) { const i = tp(z + s * f) * TN + tp(x + c * f); track[i] = Math.max(track[i], 215); } fresh = true; } } return; }
  if (!rover.grounded || Math.hypot(rover.vx, rover.vz) < 0.15) return;
  odo += 1; const c = Math.cos(rover.yaw), s = Math.sin(rover.yaw);
  if (rover.under) { // (the cave has its own map, kept for good: your tracks are your thread)
    for (const side of [-0.86, 0.86]) for (const w of [-0.1, 0.1]) { const x = Math.floor((near(rover.x - MOUTH.x) - c * 1.1 - s * (side + w) + 246) * 4), z = Math.floor((near(rover.z - MOUTH.z) - s * 1.1 + c * (side + w) + 128) * 4); if (x >= 0 && z >= 0 && x < TN && z < TN) caveTrack[(z * TN + x) * 4] = 220; } caveFresh = true; return;
  }
  for (const side of [-0.86, 0.86]) for (const f of [-1.1, -0.95]) for (const w of [-0.09, 0.03, 0.1]) { const x = tp(rover.x + c * f - s * (side + w)), z = tp(rover.z + s * f + c * (side + w)), o = z * TN + x; track[o] = Math.max(track[o], 200 + (odo % 3) * 25); }
  fresh = true;
}

// ---- the camera: from the mast, or following behind. Playing the wall never moves it: you play from where you sit (the author). `glide` only brightens the paint a little
let chase = null, glide = 0, at = null, bob = 0, rockSeen = false; const V = () => new THREE.Vector3(), eye = V(), aim = V(), m4 = new THREE.Matrix4(), roll = V();
function view(dt) {
  if (foot) { walk.yaw += look.x; walk.pitch -= look.y; look.x = look.y = 0; eye.set(walk.x, walk.eye(dt), walk.z); const p = Math.cos(walk.pitch); aim.set(p * Math.cos(walk.yaw), Math.sin(walk.pitch), p * Math.sin(walk.yaw)); hatL += ((hat ? 1 : 0) - hatL) * Math.min(1, dt * 6); shared.uHat.value.set(aim.x, aim.y, aim.z, hatL < 0.01 ? 0 : hatL); hatLight.intensity = 18 * hatL; hatLight.target.position.copy(aim); aim.add(eye); roll.set(0, 1, 0); chase = null; glide += ((playing ? 1 : 0) - glide) * Math.min(1, dt * 2.2); camera.up.copy(roll); cam.copy(eye); camera.position.set(0, 0, 0); camera.lookAt(aim.sub(eye)); camera.updateMatrixWorld(); return; }
  shared.uHat.value.w = hatLight.intensity = 0;
  if (!look.drag && !playing /* (nothing moves your view while you play: the owner, 2026-12-12) */ && Math.hypot(rover.vx, rover.vz) > 2) { look.t += dt; if (look.t > 1.2) { look.x *= Math.exp(-dt * 1.6); look.y *= Math.exp(-dt * 1.6); } }
  const B = rover.basis(m4).elements;
  if (inside) { const ph = -look.y * 0.8, yw = look.x, f = V().set(Math.cos(ph) * Math.cos(yw), Math.sin(ph) - 0.015, Math.cos(ph) * Math.sin(yw)).applyMatrix4(m4); bob += (rover.y - bob) * Math.min(1, dt * 14); if (Math.abs(bob - rover.y) > 0.3) bob = rover.y + Math.sign(bob - rover.y) * 0.3;
    eye.set(rover.x + B[4] * 1.75 - B[0] * 0.15, bob + B[5] * 1.75 - B[1] * 0.15, rover.z + B[6] * 1.75 - B[2] * 0.15); aim.copy(eye).add(f); roll.set(B[4], B[5] + 0.6, B[6]).normalize(); chase = null;
  } else {
    const a = rover.yaw + look.x, D = 7.2 * zoom, e = 0.24 + look.y; if (!chase) chase = { a, y: rover.y }; chase.a += (mod(a - chase.a + Math.PI, 2 * Math.PI) - Math.PI) * Math.min(1, dt * (look.drag ? 20 : 3)); chase.y += (rover.y - chase.y) * Math.min(1, dt * 7);
    eye.set(rover.x - Math.cos(chase.a) * Math.cos(e) * D, chase.y + 1.0 + Math.sin(e) * D, rover.z - Math.sin(chase.a) * Math.cos(e) * D); if (rover.under) { const o = [rover.x, rover.y + 1.5, rover.z], d = [eye.x - o[0], eye.y - o[1], eye.z - o[2]], l = Math.hypot(...d); let t = 0.3; while (t < l) { const h = -cave.sd(o[0] + d[0] / l * t, o[1] + d[1] / l * t, o[2] + d[2] / l * t) - 0.35; if (h < 0.03) break; t += h; } t = Math.min(t, l) / l; eye.set(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); } // (the camera stays out of the rock)
    else if (cave.sd(eye.x, eye.y, eye.z) > -0.3) eye.y = Math.max(eye.y, ground.height(eye.x, eye.z) + 0.6); aim.set(rover.x, chase.y + 1.5, rover.z); roll.set(0, 1, 0);
  }
  glide += ((playing ? 1 : 0) - glide) * Math.min(1, dt * 2.2); if (Math.abs(glide - (playing ? 1 : 0)) < 0.0005) glide = playing ? 1 : 0;
  camera.up.copy(roll);
  cam.copy(eye); camera.position.set(0, 0, 0); camera.lookAt(aim.sub(eye)); camera.updateMatrixWorld();
}

const jetGeo = new THREE.BufferGeometry(), PN = 400, pp = new Float32Array(PN * 3), pa = new Float32Array(PN), ps = Array.from({ length: PN }, () => ({ t: 0 })); jetGeo.setAttribute("position", new THREE.BufferAttribute(pp, 3)); jetGeo.setAttribute("a", new THREE.BufferAttribute(pa, 1));
const puffs = new THREE.Points(jetGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: shared, vertexShader: `attribute float a; out float vA; uniform float uPx; void main() { vA = a; vec4 p = viewMatrix * vec4(position, 1.0); gl_PointSize = min((30.0 + 130.0 * (1.0 - a)) * uPx / max(-p.z, 0.6) , 90.0); gl_Position = projectionMatrix * p; }`, fragmentShader: `precision highp float; in float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.5, 0.54, 0.6), max(1.0 - r, 0.0) * vA * vA * 0.28); }` })); puffs.frustumCulled = false; scene.add(puffs);
let pi = 0; function frost(dt) { // frost kicked up by the wheels and blown by the jets: it falls as slowly as everything here
  const v = Math.hypot(rover.vx, rover.vz), n = rover.thrust ? 3 : rover.grounded && (v > 5 || rover.slip > 2) ? (Math.random() < v / 16 ? 2 : 0) : 0, B = rover.basis(m4).elements;
  for (let i = 0; i < n; i++) { const f = rover.thrust ? (Math.random() - 0.5) * 1.6 : -1.2, r = (Math.random() < 0.5 ? -1 : 1) * (rover.thrust ? 0.4 : 0.86), p = ps[pi++ % PN]; Object.assign(p, { t: 1, x: rover.x + B[0] * f + B[8] * r, y: rover.y + (rover.thrust ? 0.5 : 0.15), z: rover.z + B[2] * f + B[10] * r, vx: rover.vx * 0.5 + (Math.random() - 0.5) * 1.6, vy: rover.thrust ? rover.vy - 5 : 0.5 + Math.random() * 0.9, vz: rover.vz * 0.5 + (Math.random() - 0.5) * 1.6 }); }
  ps.forEach((p, i) => { if (p.t > 0) { p.t -= dt * 0.55; p.vy -= 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } pa[i] = Math.max(0, p.t); pp[i * 3] = near(p.x - cam.x) || 0; pp[i * 3 + 1] = (p.y - cam.y) || 0; pp[i * 3 + 2] = near(p.z - cam.z) || 0; });
  jetGeo.attributes.position.needsUpdate = jetGeo.attributes.a.needsUpdate = true;
}

// the HUD: a compass along the top, the way you're looking (the sun is due east). Away while you play the rock
const cc = $("compass"), cx = cc.getContext("2d"); let cWas = null;
function compass() {
  const td = trip.driving && trip.base, driving = started && !playing && !(maze && maze.on) && !(bar && bar.on) && (!trip.at || !!td); cc.classList.toggle("on", driving); $("brake").classList.toggle("on", driving && (td ? td.brake : brake && !foot)); if (!started) return; // (the rover on Charon shows the same compass and brake as Pluto's: the owner)
  const h = mod((td ? td.rover.yaw + td.look2.x : foot ? walk.yaw : inside || !chase ? rover.yaw + look.x : chase.a) * 180 / Math.PI + 90, 360), r = devicePixelRatio || 1, k = h.toFixed(1) + r; if (k === cWas) return; cWas = k;
  if (cc.width !== Math.round(280 * r)) { cc.width = Math.round(280 * r); cc.height = Math.round(40 * r); } cx.setTransform(r, 0, 0, r, 0, 0); cx.clearRect(0, 0, 280, 40); cx.textAlign = "center"; cx.shadowColor = "#000"; cx.shadowBlur = 4 * r;
  for (let a = Math.ceil((h - 65) / 15) * 15; a < h + 65; a += 15) { const x = 140 + (a - h) * 2.1, d = mod(a, 360), n = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" }[d], big = d % 90 === 0; cx.globalAlpha = 1 - smooth(35, 65, Math.abs(a - h)); cx.fillStyle = big ? "#fff" : "#b9c4d0"; cx.fillRect(x - 0.5, 8, 1, n ? 8 : 5); if (n) { cx.font = `${big ? "600 13" : "11"}px ui-sans-serif,system-ui,sans-serif`; cx.fillText(n, x, 31); } }
  cx.globalAlpha = 1; cx.fillStyle = "#3dff6e"; cx.beginPath(); cx.moveTo(136, 0); cx.lineTo(144, 0); cx.lineTo(140, 6); cx.fill();
}
let sleepOk, sleepBad; const ready = new Promise((a, b) => { sleepOk = a; sleepBad = b; }); ready.catch(() => {}); if (!HOST) sleepOk();
// the portal: out of it, from the museum; and into it, back there
function arrive() { if (!started) start(); asleep = false; audio?.ctx.resume(); far?.hide?.(); getCab(); trip.arrive(); keys.clear(); prev = performance.now(); canvas.focus(); setTimeout(grab, 60); }
let far = null; function through() { const f = far ||= HOST ? { ready: Promise.resolve(), show: () => HOST.arrive() } : makeOther("beach.html", "__shore"); Promise.all([f.ready, new Promise((r) => setTimeout(r, 300))]).then(() => { if (locked()) document.exitPointerLock(); keys.clear(); cabOff(); say("", 0); asleep = true; awoke = 99; setTimeout(() => { if (asleep) audio?.ctx.suspend(); }, 500); f.show(); }).catch((e) => { console.error(e); far = null; trip.arrive(); }); }
let warming = false; const warmT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
let prev = performance.now(), drawn = 0, acc = 0, slow = 0, n = 0; const DT = 1 / 120;
function tick(now) {
  requestAnimationFrame(tick); const real = (now - prev) / 1000, dt = Math.min(0.05, real); prev = now; n++; if (resize) { resize = false; size(); }
  pollPad(dt);
  if (maze && maze.on) { mazeFrame(dt); compass(); if (hintT > 0 && (hintT -= dt) <= 0) say("", 0); if (audio) audio.frame(QUIET, -0.19); last.uniforms.uT.value = now / 1000; comp.render(dt); pace(real); return; }
  if (asleep) { if (!trip.at) { at = wall(); if (askTrip && art) { askTrip = null; trip.jump("project").catch(sleepBad); } return; } if (!awoke) { if (!warming) { warming = true; renderer.setRenderTarget(warmT); const p = renderer.compileAsync(pass.scene, camera); renderer.setRenderTarget(null); p.catch(() => {}).then(() => { awoke = 1; }); } return; } if (awoke++ > 12) { if (awoke === 14) { cab?.run(false); sleepOk(); } return; } } // (made ready out of sight, a few pictures nobody sees, then still)
  if (askTrip && art) { const w = askTrip; askTrip = null; trip.jump(w === "ship" ? "seat" : w).catch(console.error); }
  if (trip.at) { tripFrame(dt); shiver(dt); if (playing && trip.at === "station" && trip.orbit.me.zoom === 1 && now - drawn < 48) return; drawn = now; compass(); if (hintT > 0 && (hintT -= dt) <= 0) say("", 0); if (audio) audio.frame(trip.driving || QUIET, -0.19); last.uniforms.uT.value = now / 1000; comp.render(dt); pace(real); return; }
  if (bar && bar.on) { barFrame(dt); shiver(dt); if (playing && bar.me.zoom === 1 && now - drawn < 48) return; drawn = now; compass(); if (hintT > 0 && (hintT -= dt) <= 0) say("", 0); if (audio) audio.frame(QUIET, -0.19); last.uniforms.uT.value = now / 1000; comp.render(dt); pace(real); return; }
  lamp = lights ? smooth(0, 1.8, (now - litAt) / 1000) : 0; // (the first time they come up slowly from nothing; a sputter first read as a glitch)
  const on = (...k) => k.some((c) => keys.has(c)) ? 1 : 0, k = { go: on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown"), turn: on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft"), boost: on("ShiftLeft", "ShiftRight"), jet: on("Space") }; k.go = k.go || pad.go; k.turn = k.turn || pad.turn; k.boost = k.boost || pad.boost; k.jet = k.jet || pad.jet; k.brake = brake;
  acc += dt; while (acc >= DT) { acc -= DT; const j = rover.step(DT, started && !playing && !foot ? k : { go: 0, turn: 0, boost: 0, jet: 0, brake }); bob += 0 * j[0]; if (foot) walk.step(DT, playing || warping ? { go: 0, side: 0 } : { go: k.go, side: (on("KeyD") - on("KeyA")) || pad.side, fast: k.boost, jump: k.jet }); tracks(); } if (foot && !playing) walk.yaw += (on("ArrowRight") - on("ArrowLeft")) * 2 * dt;
  view(dt); rover.pose(cam); frost(dt); at = wall();
  if (started && !playing && !foot && at && !warping) { const b = toButte(rover.x, rover.z); if (askMaze || (!rover.under && Math.abs(b.u) < 3 && b.v > 7.5 - BUTTE.depth && b.v < 14 - BUTTE.depth && rover.y < data.padH + 10)) { askMaze = false; intoMaze(); } }
  barDoor.place(cam); barDoor.mesh.visible = !!body().under; if (askBar && art && !warping) { askBar = false; intoBar(); }
  if (foot && started && !warping) { const h = playing ? "" : atBar() ? "bar" : walk.grounded && byRover() && hintT <= 0 | footHint === "in" ? "in" : ""; if (h !== footHint) { footHint = h; if (h) say(h === "bar" ? `<kbd>${usePad ? "A" : "E"}</kbd> enter bar` : `<kbd>${usePad ? "View" : "E"}</kbd> get in`, 1e9); else if (!playing) say("", 0); } }
  terrain.userData.place(cam.x, cam.z); shared.uRover.value.set(body().x, body().z); shared.uRoverInv.value.copy(rover.mesh.matrix).invert();
  const e = rover.mesh.matrix.elements; shared.uLampP.value.set(e[12] + e[0] * 1.05 + e[4] * 0.9, e[13] + e[1] * 1.05 + e[5] * 0.9, e[14] + e[2] * 1.05 + e[6] * 0.9, lamp); shared.uLampD.value.set(e[0] - e[4] * 0.06, e[1] - e[5] * 0.06, e[2] - e[6] * 0.06); rover.lampMat.color.setRGB(...[6, 5, 3.4].map((v) => v * lamp + 0.05));
  rover.mesh.visible = !inside || foot; const me = body(), lit = smooth(0.4, -0.4, ground.shade(rover.x, rover.z, rover.y + 1 - ground.macro(rover.x, rover.z))); sun.intensity = 3.4 * lit; fill.intensity = 1.1;
  const mx = near(me.x - MOUTH.x), open = me.under ? smooth(-100, 0, mx) * smooth(-13, -7, me.y - data.my) : 1; // (the wind: only in the last passage, or it would give the way out away)
  if (me.under) { sun.intensity = 3.4 * smooth(-26, -8, mx); fill.intensity = 0.3 + 0.8 * open * open; } else if (!out && mx > 6) out = true;
  shared.uMouthRel.value.set(near(MOUTH.x - cam.x), data.my - cam.y, near(MOUTH.z - cam.z)); caveMesh.visible = Math.hypot(near(MOUTH.x - cam.x), near(MOUTH.z - cam.z)) < 900; terrain.visible = butte.visible = trail.mesh.visible = !(me.under && me.y < data.my - 12);
  if (trail.frame(now / 1000, cam, me) && audio) audio.eat();
  const bc = Math.cos(BUTTE.ang), bs = Math.sin(BUTTE.ang); butte.matrixAutoUpdate = false; butte.matrix.set(-bs, 0, bc, near(BUTTE.x - cam.x), 0, 1, 0, data.padH - cam.y, bc, 0, bs, near(BUTTE.z - cam.z), 0, 0, 0, 1); butte.matrixWorldNeedsUpdate = true;
  compass(); shared.uGlow.value = glide; if (fresh && !(n % 3)) { trackTex.needsUpdate = true; fresh = false; } if (caveFresh && !(n % 4)) { caveTrackTex.needsUpdate = true; caveFresh = false; }
  if (hintT > 0 && (hintT -= dt) <= 0) say("", 0);
  if (started && !playing && at && !me.under) { if (at.front && !told) { told = true; say(`<kbd>${usePad ? "Start" : foot ? "E" : "Enter"}</kbd> play`, 8); } else if (!at.front && told) { told = false; say("", 0); } } else if (playing) told = false;
  if (audio) { audio.frame(foot ? { ...QUIET, hit: walk.hit } : rover, open); walk.hit = 0; } last.uniforms.uT.value = now / 1000; comp.render(dt);
  pace(real);
}
let resize = false; function pace(real) { // a slower computer gets a softer picture rather than a jerky one
  if (started && real < 0.2) { slow += ((real > 0.024 ? 1 : 0) - slow) * 0.02; if (slow > 0.6 && scale > 0.6 && !q.has("full")) { scale *= 0.82; slow = 0; resize = true; } }
}
if (HOST) cover.style.display = "none"; else msg.innerHTML = "<kbd>L</kbd> &nbsp;lights"; cover.classList.add("ready"); requestAnimationFrame(tick);
window.__pluto = { ready, arrive, back: arrive, get far() { return far; }, trip, camera, get maze() { return maze; }, get bar() { return bar; }, barDoor, intoBar, outOfBar, walk, hop, get foot() { return foot; }, get cab() { return cab; }, frame1: () => comp.render(0.02), intoMaze, outOfMaze, toScreen(u, v) { const p = new THREE.Vector3((0.5 - u) * BUTTE.artW, BUTTE.artY + (0.5 - v) * BUTTE.artH, 1.2).applyMatrix4(butte.matrix).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }, rover, ground, cave, trail, play, leave, start, cam, keys, look, renderer, data, set: (o) => { if ("inside" in o) inside = o.inside; if ("lights" in o) lights = o.lights; }, state: () => ({ playing, at, glide, scale }) };
void L;
