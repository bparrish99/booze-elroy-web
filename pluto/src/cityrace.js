// THE CITY's race (the owner, 2026-12-19): "a hollow yellow circle drawn on the ground at the place Pac would start ... When you drive the car into that circle,
// you are given an option to start a race ... 'enter to race'. When the enter key is hit, a 'READY!' hud pops up, the jingle plays, and dots appear floating above the
// road in all of their appropriate places ... A timer then begins on the HUD. Driving into a dot clears it and plays the wakka sound. After clearing all of the dots in
// the city, the intermission jingle plays, the time is recorded, and checked against a local best-time, which is also shown." Then: power pellets shrunk, "When you
// eat one, the power pellet sound plays for a bit and the streets are lit blue"; Esc gives you resume / restart / quit; the tunnel is a fair shortcut; getting out
// calls the race off. The dots are the maze's own (one tile = 16 m: a dot 4 m across, as in the arcade; a power pellet 7, not its true 16), the game's own sounds.
import * as THREE from "three";
import openingU from "../../assets/sounds/opening.flac";
import wakka1U from "../../assets/sounds/wakka1.flac";
import wakka2U from "../../assets/sounds/wakka2.flac";
import interU from "../../assets/sounds/intermission1.flac";
import scaredU from "../../assets/sounds/scared.flac";
import text8U from "../../assets/sprites/text8.png";

const KEY = "pluto.city.bestRace", BLUE_FOR = 6, RING = 6.5, PEACH = [1.0, 0.72, 0.68]; /* (the arcade's dot color, #ffb8ae) */
const CHARS = "ABCDEFGHIJKLMNO PQRSTUVWXYZ!" + "Â©" + '##0123456789/-"?\\$%^&*()_'; /* (the game's text sheet, as render.js reads it) */
export const fmt = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? "0" : ""}${s.toFixed(2)}`; };

export function makeRace({ scene, GLSL, U, T, MAP, START }) {
  const dots = []; MAP.forEach((row, j) => [...row].forEach((c, i) => { if (c === "." || c === "`") dots.push({ x: (i + 0.5) * T, z: (j + 0.5) * T, big: c === "`", on: false }); }));
  // ---- the ring: Pac-Man's size at his start, as wide as the street lets it be (curb to curb is 15 m), a hollow line of his yellow on the wet road
  const ring = new THREE.Mesh(new THREE.RingGeometry(RING - 0.4, RING, 192, 2), new THREE.ShaderMaterial({ uniforms: { ...U, uA: { value: 1 }, uLit: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: "varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${GLSL}\nuniform float uA, uLit; varying vec3 vW; void main() { float wear = fbm(vW.xz * 1.7) * 0.75 + n2(vW.xz * 9.0) * 0.35, a = 0.88 - 0.5 * smoothstep(0.58, 0.78, wear) - 0.12 * n2(vW.xz * 30.0); /* (old street paint: worn through in patches, tire-polished, grit in it) */
      vec3 c = vec3(0.85, 0.68, 0.1) * (0.85 + 0.2 * n2(vW.xz * 22.0)) * (lightAt(vW.xz) * 0.14 + vec3(0.09)); float sh = 0.7 + 0.3 * sin(uT * 5.0 - atan(vW.z - ${START.z.toFixed(2)}, vW.x - ${START.x.toFixed(2)}) * 3.0); c = mix(c, vec3(1.0, 0.82, 0.12) * 1.8 * sh, uLit); a = mix(a, 1.0, uLit); gl_FragColor = vec4(fogged(c, vW), a * uA); }` /* (uLit: the car's in it: the whole ring shines, a shimmer running round (the owner)) */ })); /* (lit by the street, as the road is: no glow) */
  ring.rotation.x = -Math.PI / 2; ring.position.set(START.x, 0.03, START.z); ring.renderOrder = 2; scene.add(ring);
  // ---- the dots: lit balls of the arcade's peach, bobbing a little, fogged only half as much as the street (beacons down the blocks)
  const geo = new THREE.SphereGeometry(1, 24, 16), mat = new THREE.ShaderMaterial({ uniforms: { ...U, uC: { value: new THREE.Color(...PEACH) } },
    vertexShader: "varying vec3 vW, vN; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${GLSL}\nuniform vec3 uC; varying vec3 vW, vN; void main() { vec3 v = normalize(cameraPosition - vW); float f = max(0.0, dot(normalize(vN), v)); vec3 c = uC * (1.1 + 0.8 * f * f); gl_FragColor = vec4(mix(fogged(c, vW), c, 0.5), 1.0); }` });
  const inst = new THREE.InstancedMesh(geo, mat, dots.length); inst.frustumCulled = false; inst.visible = false; scene.add(inst);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3();
  const place = (t) => { dots.forEach((d, i) => { const r = d.big ? 2.2 : 0.7, blink = d.big && Math.floor(t / 0.2) % 2 === 1; const s = d.on && !blink ? r : 0; P.set(d.x, (d.big ? 2.65 : 1.3) + Math.sin(t * 1.7 + i * 0.7) * 0.1, d.z); /* (the owner, after a few tries: a dot 1.4 m across, 1.3 m up; a power pellet big, 4.4 m) */ Sc.set(s, s, s); inst.setMatrixAt(i, M4.compose(P, Q, Sc)); }); inst.instanceMatrix.needsUpdate = true; };
  // ---- the HUD: the game's own pixel letters, drawn big and crisp (the colon and point, which the sheet hasn't got, as two little squares)
  const font = new Image(); font.src = text8U; const hud = document.createElement("canvas"); hud.width = 224; hud.height = 40;
  Object.assign(hud.style, { position: "fixed", left: "50%", top: "18px", transform: "translateX(-50%)", width: "672px", height: "120px", imageRendering: "pixelated", pointerEvents: "none", zIndex: 30, display: "none" }); document.body.appendChild(hud);
  const mid = document.createElement("canvas"); mid.width = 120; mid.height = 10; Object.assign(mid.style, { position: "fixed", left: "50%", top: "42%", transform: "translate(-50%,-50%)", width: "720px", height: "60px", imageRendering: "pixelated", pointerEvents: "none", zIndex: 30, display: "none" }); document.body.appendChild(mid);
  const text = (x, s, px, py, o) => { const u = s.toUpperCase(); let cx = px; for (const ch of u) { if (ch === ":" || ch === ".") { x.fillStyle = ["#dedeff", "#ff0000", "#ffb8ff", "#00ffff", "#ffb852", "#ffb8ae", "#ffff00"][o]; if (ch === ":") { x.fillRect(cx + 3, py + 2, 2, 2); x.fillRect(cx + 3, py + 5, 2, 2); } else x.fillRect(cx + 3, py + 6, 2, 2); cx += 8; continue; }
      const j = CHARS.indexOf(ch); if (j >= 0 && ch !== " " && font.complete) { const g = o * 64 + j; x.drawImage(font, (g % 16) * 8, Math.floor(g / 16) * 8, 8, 8, cx, py, 8, 8); } cx += 8; } };
  // a yellow arrow under the HUD, pointing (as seen from the wheel) to the nearest dot left, when none is within three tiles (the owner, 2026-12-19)
  const arrow = document.createElement("canvas"); arrow.width = 16; arrow.height = 16; Object.assign(arrow.style, { position: "fixed", left: "50%", top: "150px", width: "64px", height: "64px", marginLeft: "-32px", imageRendering: "pixelated", pointerEvents: "none", zIndex: 30, display: "none", transition: "opacity 0.3s" }); document.body.appendChild(arrow);
  { const x = arrow.getContext("2d"); x.fillStyle = "#ffff00"; for (let r = 0; r < 7; r++) x.fillRect(8 - r - 1, 1 + r, 2 * r + 2, 1); x.fillRect(5, 8, 6, 7); } /* (the game's yellow, pixel by pixel) */
  const pointer = (S) => { let n = null, nd = 1e9; for (const d of dots) { if (!d.on) continue; const k = Math.hypot(d.x - S.x, d.z - S.z); if (k < nd) { nd = k; n = d; } } if (!n || nd < 3 * T) { arrow.style.display = "none"; return; } const dx = n.x - S.x, dz = n.z - S.z, cx = Math.cos(S.yaw), cz = Math.sin(S.yaw); arrow.style.display = "block"; arrow.style.transform = `rotate(${Math.atan2(-dx * cz + dz * cx, dx * cx + dz * cz)}rad)`; };
  const centered = (x, s, py, o, w) => text(x, s, Math.round((w - s.length * 8) / 2), py, o);
  let best = Number(localStorage.getItem(KEY)) || 0;
  const drawHud = () => { const x = hud.getContext("2d"); x.clearRect(0, 0, 224, 40); x.imageSmoothingEnabled = false; centered(x, `TIME ${fmt(R.time)}`, 4, 0, 224); centered(x, best ? `BEST ${fmt(best)}` : "BEST -:--.--", 16, 6, 224); centered(x, `DOTS ${String(R.left).padStart(3, " ")}`, 28, 5, 224); };
  const say = (s, o) => { mid.style.display = s ? "block" : "none"; if (!s) return; const x = mid.getContext("2d"); x.clearRect(0, 0, 120, 10); x.imageSmoothingEnabled = false; centered(x, s, 1, o, 120); };
  // ---- the sounds (the game's own): loaded once, played through the city's mix
  const B = {}; let ctx = null, out = null, scared = null;
  const prime = (a) => { if (ctx || !a) return; ctx = a.context; out = ctx.createGain(); out.gain.value = 0.7; out.connect(a); for (const [k, u] of [["opening", openingU], ["w1", wakka1U], ["w2", wakka2U], ["inter", interU], ["scared", scaredU]]) fetch(u).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => { B[k] = b; if (k === "opening" && R.st === "ready" && !R.sang) { R.sang = true; R.t = 0; R.jingle = b.duration; play("opening"); } }).catch(() => {}); }; /* (loaded on arrival; a jingle that comes late still plays, READY! waiting for it) */
  const play = (k, loop) => { if (!ctx || !B[k]) return null; const s = ctx.createBufferSource(); s.buffer = B[k]; s.loop = !!loop; s.connect(out); s.start(); return s; };
  const stopScared = () => { if (scared) { try { scared.stop(); } catch { /* gone */ } scared = null; } };
  // ---- the race
  const R = { st: "idle", t: 0, time: 0, left: 0, blue: 0, wak: 0, endT: 0, newBest: false };
  const setBlue = (v) => { U.uBlue.value = v; };
  const api = { R, ring, dots, prime, get best() { return best; },
    racing: () => R.st === "ready" || R.st === "run" || R.st === "pause",
    held: () => R.st === "ready" || R.st === "pause", /* (the car waits for the jingle, as Pac-Man does) */
    inRing: (S) => Math.hypot(S.x - START.x, S.z - START.z) < RING - 1.2,
    canStart: (S) => (R.st === "idle" || R.st === "done") && api.inRing(S) && Math.hypot(S.vx, S.vz) < 4,
    start(audioOut) { prime(audioOut); stopScared(); setBlue(0); dots.forEach((d) => (d.on = true)); Object.assign(R, { st: "ready", t: 0, time: 0, left: dots.length, blue: 0, wak: 0, newBest: false }); inst.visible = true; hud.style.display = "block"; say("READY!", 6); R.jingle = (B.opening && B.opening.duration) || 4.3; R.sang = !!B.opening; play("opening"); drawHud(); },
    pause() { if (R.st !== "run" && R.st !== "ready") return; R.was = R.st; R.st = "pause"; say("PAUSED", 0); if (scared) scared.playbackRate.value = 0.0001; },
    resume() { if (R.st !== "pause") return; R.st = R.was; say(R.st === "ready" ? "READY!" : "", 6); if (scared) scared.playbackRate.value = 1; },
    cancel() { if (R.st === "idle") return; R.st = "idle"; arrow.style.display = "none"; dots.forEach((d) => (d.on = false)); inst.visible = false; hud.style.display = "none"; say(""); stopScared(); setBlue(0); },
    frame(dt, S, t) { { const u = ring.material.uniforms.uLit, want = S.drive && api.inRing(S) && R.st !== "run" ? 1 : 0; u.value += (want - u.value) * Math.min(1, dt * 5); } 
      if (R.st === "idle") return; place(t);
      if (R.st === "pause") return;
      if (R.st === "ready") { R.t += dt; if (R.t >= R.jingle) { R.st = "run"; say(""); } return; }
      if (R.st === "done") { R.endT += dt; if (R.endT > 9) { hud.style.display = "none"; arrow.style.display = "none"; say(""); R.st = "idle"; inst.visible = false; } return; }
      R.time += dt; const cx = Math.cos(S.yaw), cz = Math.sin(S.yaw);
      for (const d of dots) { if (!d.on) continue; const dx = d.x - S.x, dz = d.z - S.z; if (Math.abs(dx) > 12 || Math.abs(dz) > 12) continue; const a = Math.max(-1.5, Math.min(1.5, dx * cx + dz * cz)), ex = dx - a * cx, ez = dz - a * cz; /* (from the dot to the car's long middle line) */
        if (Math.hypot(ex, ez) < (d.big ? 7 : 5.5)) { /* (way wider: the owner, 2026-12-19, "too finicky at the moment trying to nail each dot"; was 1.7 and 3.1; then 4.5 and 6, and a bit more on 2026-12-20, "so you can cut corners faster") */ d.on = false; R.left--; play((R.wak++ & 1) ? "w2" : "w1"); if (d.big) { R.blue = BLUE_FOR; stopScared(); scared = play("scared", true); } } }
      if (R.blue > 0) { R.blue -= dt; setBlue(R.blue <= 0 ? 0 : R.blue < 2 ? (Math.floor(R.blue / 0.2) % 2 ? 0.35 : 1) : Math.min(1, (BLUE_FOR - R.blue) * 6)); if (R.blue <= 0) stopScared(); } /* (blue, and flashing as it wears off, as the ghosts do) */
      pointer(S); if (!R.left) { R.st = "done"; arrow.style.display = "none"; R.endT = 0; stopScared(); setBlue(0); play("inter"); R.newBest = !best || R.time < best; if (R.newBest) { best = R.time; localStorage.setItem(KEY, String(best)); } say(R.newBest ? "NEW BEST!" : `TIME ${fmt(R.time)}`, R.newBest ? 6 : 0); }
      drawHud(); } };
  return api;
}
