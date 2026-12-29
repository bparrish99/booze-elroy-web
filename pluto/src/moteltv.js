// THE MOTEL's television (the owner, 2026-12-29: "a 32" tube TV", on and off, its channels: static; a "retro 80s/90s weather/current-events channel with cheesy music and graphics"; Booze Elroy, the full
// panel, with the main game's "old TV" look). Every channel comes through the same bad antenna: the game's own C-key TV look (src/render.js rfTV), done over for this glass.
// Its picture is laid over the dark glass as light, so the room still shows in it; what's on lights the room (its share of the bake).
import * as THREE from "three";
import { makeWeather } from "./motelweather.js";
import { makeSoccer } from "./ghostmatch.js";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CH = [2, 3, 6, 11], GAMEW = 0.7778; /* 2 nothing but static, 3 Booze Elroy (where a game always was), 6 the weather, 11 the match */
const FRAG = `precision highp float; varying vec2 vUv; uniform sampler2D tex, osd; uniform float time, mode, open, wide, snow, showing, aspect;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wideOf(){ return ${GAMEW} / aspect; }
vec3 pic(vec2 uv){ if (mode > 1.5) uv = (uv - 0.5) * 1.07 / vec2(wideOf(), 1.0) + 0.5; /* (pulled in a little: the frame covered its first and last lines) */ if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(0.0); return texture2D(tex, uv).rgb; }
const mat3 YIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312), RGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
void main(){ vec2 uv = vUv, q = uv * 2.0 - 1.0; q += q.yx * q.yx * q * vec2(0.03, 0.04); vec2 e = 1.0 - smoothstep(vec2(0.985), vec2(1.0), abs(q)); float edge = e.x * e.y; uv = q * 0.5 + 0.5;
  /* coming on, the picture opens from a bright line; going off, it falls to one, then a dot */
  uv.y = (uv.y - 0.5) / max(open, 0.004) + 0.5; uv.x = (uv.x - 0.5) / max(wide, 0.01) + 0.5; edge *= step(abs(uv.y - 0.5), 0.5) * step(abs(uv.x - 0.5), 0.5); float line = floor(uv.y * 240.0);
  uv.x += sin(uv.y * 37.0 + time * 2.3) * 0.001; float band = fract(time * 0.06 + 0.04 * sin(time * 0.7) + 0.03 * sin(time * 0.23 + 1.0)) * 1.3 - 0.15, bw = 0.014 + 0.008 * sin(time * 1.3) * sin(time * 0.41), inBand = 1.0 - smoothstep(0.0, bw, abs(uv.y - band)); uv.x += inBand * (0.005 + 0.007 * hash(vec2(line, floor(time * 30.0))));
  float slot = floor(time / 3.1), st = time - slot * 3.1, k = (st - hash(vec2(slot, 6.1))) / (0.16 + 0.2 * hash(vec2(slot, 2.7))), pull = step(0.62, hash(vec2(slot, 4.2))) * step(0.0, k) * step(k, 1.0), dy = (uv.y - hash(vec2(slot, 8.3))) / 0.04; uv.x += pull * 0.012 * exp(-dy * dy) * (hash(vec2(floor(time * 16.0), slot)) - 0.3);
  float roll = snow * 0.5; vec3 c = vec3(0.0); if (mode > 0.5) { vec2 u = vec2(uv.x + snow * 0.05 * (hash(vec2(line, floor(time * 24.0))) - 0.5), fract(uv.y + roll)); float px = 1.0 / 320.0;
    vec3 a = YIQ * pic(u); vec2 ch = vec2(0.0); for (int i = 0; i < 5; i++) ch += (YIQ * pic(u + vec2((float(i) - 3.2) * px * 1.5, 0.0))).yz * 0.2; /* brightness sharp, color smeared to the right */ float gh = (YIQ * pic(u - vec2(0.022, 0.0))).x; a.x = a.x * 0.93 + 0.07 * gh; c = RGB * vec3(a.x, ch * 1.08);
    c += 0.016 * sin(uv.x * 420.0 + uv.y * 190.0 + time * 9.0); }
  float n = hash(vec2(floor(uv.x * 260.0), line) + floor(time * 24.0) * vec2(17.3, 9.1)), sn = pow(n, 1.5) * (0.62 + 0.14 * sin(uv.y * 7.0 - time * 5.0) + 0.1 * sin(uv.y * 2.3 + time * 1.7)); c = mix(c, vec3(0.92, 0.97, 1.05) * sn, mode < 0.5 ? 1.0 : clamp(snow, 0.0, 1.0)); c += (n - 0.5) * 0.045 + inBand * 0.1 * hash(vec2(floor(uv.x * 90.0), line + floor(time * 30.0)));
  vec2 ou = (uv - vec2(0.76, 0.78)) / vec2(0.18, 0.15); if (showing > 0.0 && ou.x > 0.0 && ou.x < 1.0 && ou.y > 0.0 && ou.y < 1.0) c = mix(c, vec3(0.2, 1.0, 0.3), texture2D(osd, ou).r * showing);
  float fw = fwidth(uv.y * 240.0), v = fract(uv.y * 240.0) - 0.5; c *= mix(0.72 + 0.4 * exp(-v * v * 9.0), 0.94, smoothstep(0.3, 0.9, fw)); /* its lines, only from close enough to see them apart */
  c *= 1.0 - 0.3 * pow(length(q * vec2(0.8, 0.74)), 2.6); c += vec3(0.5, 0.55, 0.6) * (1.0 - open) * step(0.01, open); c = max(c, 0.0);
  gl_FragColor = vec4(pow(c, vec3(2.2)) * 0.98 * edge * step(0.002, open), 1.0); }`;
export function makeTV(glass, { w, h }) {
  const weather = makeWeather(), wt = new THREE.CanvasTexture(weather.canvas); wt.minFilter = THREE.LinearMipmapLinearFilter; wt.anisotropy = 8;
  const soccer = makeSoccer(), st = new THREE.CanvasTexture(soccer.canvas); st.minFilter = THREE.LinearMipmapLinearFilter; st.anisotropy = 8;
  const oc = Object.assign(document.createElement("canvas"), { width: 128, height: 80 }), ox = oc.getContext("2d"), ot = new THREE.CanvasTexture(oc), osd = (s) => { ox.fillStyle = "#000"; ox.fillRect(0, 0, 128, 80); ox.fillStyle = "#fff"; ox.font = "bold 74px 'Courier New', monospace"; ox.textAlign = "right"; ox.fillText(s, 122, 62); ot.needsUpdate = true; };
  const u = { tex: { value: wt }, osd: { value: ot }, time: { value: 0 }, mode: { value: 1 }, open: { value: 0 }, wide: { value: 1 }, snow: { value: 0 }, showing: { value: 0 }, aspect: { value: w / h } };
  { const m = glass.material, was = m.onBeforeCompile; m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.0;"); }; m.customProgramCacheKey = () => "moteltv glass"; } /* (the lamps along the porch glinted in it, straight through the wall) */
  const mesh = new THREE.Mesh(glass.geometry, new THREE.ShaderMaterial({ uniforms: u, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: FRAG, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mesh.position.copy(glass.position); mesh.position.x -= 0.0012; mesh.renderOrder = 1; glass.parent.add(mesh);
  const sc = Object.assign(document.createElement("canvas"), { width: 4, height: 4 }), sx = sc.getContext("2d", { willReadFrequently: true }), lit = new THREE.Color(0, 0, 0), want = new THREE.Color(); let on = false, i = 2, warm = 0, snow = 0, seen = 0, draw = 0, look = 0, quietT = 0, game = null;
  const lin = (v) => (v / 255) ** 2.2, sample = (c) => { sx.fillStyle = "#000"; sx.fillRect(0, 0, 4, 4); sx.drawImage(c, 0, 0, 4, 4); const d = sx.getImageData(0, 0, 4, 4).data; let r = 0, g = 0, b = 0; for (let k = 0; k < 64; k += 4) { r += lin(d[k]); g += lin(d[k + 1]); b += lin(d[k + 2]); } want.setRGB(r / 16, g / 16, b / 16); };
  const tuned = () => { osd(String(CH[i])); seen = 2.6; snow = 1; quietT = 0; };
  const api = { mesh, light: lit, pic: null, setGame(t) { game = t; }, /* (main.js cabPic) */ get on() { return on; }, get ch() { return CH[i]; }, get game() { return on && CH[i] === 3; }, get snow() { return snow; }, get warm() { return warm; }, get rest() { return quietT > 7; },
    power() { on = !on; if (on) tuned(); quietT = 0; }, next() { if (!on) return; i = (i + 1) % CH.length; tuned(); }, stir() { quietT = 0; }, reset() { on = false; i = 2; warm = 0; lit.setRGB(0, 0, 0); weather.fresh(); soccer.fresh(); }, get cheer() { return soccer.cheer; }, get press() { return soccer.press; },
    /* where the mouse is on the game's picture, from a place on the glass */ onGame(p) { const x = (p.x - 0.5) * 1.07 * (w / h) / GAMEW + 0.5, y = (p.y - 0.5) * 1.07 + 0.5; return x < 0 || x > 1 || y < 0 || y > 1 ? null : { u: x, v: 1 - y }; },
    // (near: could you see it at all; sec, words: the motel's clock)
    frame(dt, t, near, sec, words) { warm = clamp(warm + (on ? dt / 0.9 : -dt / 0.4), 0, 1); mesh.visible = warm > 0; quietT += dt; if (!warm) { lit.setRGB(0, 0, 0); return; } const c = CH[i];
      u.time.value = t % 1000; u.open.value = on ? clamp((warm - 0.35) / 0.4, 0.006 * (warm > 0.2), 1) : clamp((warm - 0.55) / 0.45, 0.006, 1); u.wide.value = on ? 1 : clamp(warm / 0.55, 0.01, 1); snow = Math.max(0, snow - dt / 0.45); u.snow.value = c === 3 && !game ? 1 : snow > 0.5 ? 1 : snow * 2; seen = Math.max(0, seen - dt); u.showing.value = Math.min(1, seen * 3); u.mode.value = c === 2 ? 0 : c === 3 ? 2 : 1; u.tex.value = c === 3 && game ? game : c === 11 ? st : wt;
      if (c === 6 && (draw += dt) > 1 / 30) { if (near) { weather.draw(draw, sec, words); wt.needsUpdate = true; } draw = 0; }
      if (c === 11 && (draw += dt) > 1 / 30) { if (near) { soccer.draw(Math.min(draw, 0.1)); st.needsUpdate = true; } draw = 0; }
      if ((look -= dt) < 0) { look = 0.12; if (c === 2 || u.snow.value > 0.4) { const v = 0.16 + 0.05 * Math.random(); want.setRGB(v * 0.92, v * 0.97, v * 1.05); } else if (c === 6) sample(weather.canvas); else if (c === 11) sample(soccer.canvas); else if (game) { sample(game.image); want.multiplyScalar(0.6); } } lit.lerp(want, Math.min(1, dt * 9)); } };
  osd("6"); return api;
}
