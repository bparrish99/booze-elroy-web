/* global document, Image */
// The title's banner with Pluto for the O in ELROY (the author, 2026-12-11: shown with the Pluto background, the door to booze-elroy.com/pluto):
// the planet from the map the ship flies round (pluto/src/deep/globe.webp, NASA New Horizons, public domain), its heart toward you, whole (the author), clear of the
// martini. Writes assets/images/banner_pluto.png (node tools/pluto-banner.mjs [scale: also a big preview at that path])
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
const at = (p) => new URL("../" + p, import.meta.url), b64 = (p) => readFileSync(at(p)).toString("base64");
const b = await chromium.launch(), p = await b.newPage();
const out = await p.evaluate(async ([ban, map]) => {
  const load = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; }, cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })]; };
  const bi = await load("data:image/png;base64," + ban), mi = await load("data:image/webp;base64," + map), [c, x] = cv(bi.width, bi.height), [, m] = cv(mi.width, mi.height);
  x.drawImage(bi, 0, 0); m.drawImage(mi, 0, 0); const D = x.getImageData(0, 0, c.width, c.height), d = D.data, M = m.getImageData(0, 0, mi.width, mi.height).data, W = mi.width, H = mi.height;
  const CX = 161, CY = 26, R = 8.1, OUT = R + 1.1, lat0 = 14 * Math.PI / 180, lon0 = 8 * Math.PI / 180, S = 8;
  const glass = (u, v) => (v < 22 ? u >= 163 + Math.max(0, v - 13) : u >= 170), own = (u, v) => v >= 15 && v <= 34 && u >= (v >= 19 && v <= 26 ? 152 : 153) && !glass(u, v); // (the martini; the O's own pixels, clear of the R)
  const put = (u, v, q) => { const i = (v * c.width + u) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; };
  for (let v = 15; v <= 34; v++) for (let u = 152; u < 173; u++) if (own(u, v)) put(u, v, [255, 128, 0]);
  const sample = (px, py) => { const z = Math.sqrt(Math.max(0, 1 - px * px - py * py)), sla = py * Math.cos(lat0) + z * Math.sin(lat0), cz = z * Math.cos(lat0) - py * Math.sin(lat0), la = Math.max(-0.62, Math.asin(sla)), lo = Math.atan2(px, cz) + lon0; // (the far south was in the dark when it was photographed: the last of what was seen, carried on)
    const mx = Math.floor(((lo / (2 * Math.PI) + 0.5) % 1) * W), my = Math.min(H - 1, Math.floor((0.5 - la / Math.PI) * H)), i = (my * W + mx) * 4, sh = 0.66 + 0.44 * Math.max(0, -0.3 * px + 0.3 * py + 0.9 * z); return [0, 1, 2].map((k) => (M[i + k] / 255) ** 2.2 * sh); };
  for (let v = 12; v <= 37; v++) for (let u = 148; u <= 174; u++) { const r = Math.hypot(u + 0.5 - CX, v + 0.5 - CY); if (r > OUT || glass(u, v)) continue; if (r > R) { put(u, v, [0, 0, 0]); continue; }
    const s = [0, 0, 0]; let n = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const px = (u + (i + 0.5) / S - CX) / (R + 0.3), py = -(v + (j + 0.5) / S - CY) / (R + 0.3); if (px * px + py * py > 1) continue; sample(px, py).forEach((q, k) => { s[k] += q; }); n++; }
    put(u, v, s.map((q) => Math.round(255 * Math.min(1, Math.max(0, ((q / n) ** (1 / 2.2) - 0.42) * 1.5 + 0.5))))); }
  x.putImageData(D, 0, 0); const [c2, y] = cv(199 * 7, 48 * 7); y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, 199 * 7, 48 * 7); return [c, c2].map((q) => q.toDataURL("image/png").split(",")[1]);
}, [b64("assets/images/banner.png"), b64("pluto/src/deep/globe.webp")]);
writeFileSync(at("assets/images/banner_pluto.png"), Buffer.from(out[0], "base64")); if (process.argv[2]) writeFileSync(process.argv[2], Buffer.from(out[1], "base64")); await b.close();
