// THE MOTEL's wind: how hard it blows, 0 to 1, which the trees lean to and are heard by (the owner, 2026-12-29: "does the breeze vary enough so it won't just be a constant "rustle sound" all night?"; it
// went up and down on two sines, much the same every half minute). Now it goes from one spell to another, never evenly: near stillness, a light air, a breeze, a long swell, now and then a stiff gust;
// and over a good many minutes the whole night turns quieter or livelier. Nothing sudden: a gust takes seconds to come and longer to go.
const rr = (a, b) => a + (b - a) * Math.random(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/*            how hard (from, to), seconds, how likely on a quiet stretch, on a lively one */
const SPELLS = { hush: [0.01, 0.06, 110, 330, 0.5, 0.12] /* ("I need some quiet stretches sitting there, with varied breezes and gusts as appropriate") */, still: [0.04, 0.14, 18, 80, 2.8, 0.9], air: [0.18, 0.34, 22, 80, 4, 2.5], breeze: [0.4, 0.6, 22, 75, 1.6, 4], swell: [0.62, 0.8, 16, 40, 0.6, 2.6], gust: [0.86, 1, 9, 17, 0.12, 1.1] };
export function makeWind() {
  let kind = "breeze", aim = 0.5, left = rr(4, 20), mid = 0.5, v = rr(0.3, 0.6), up = 4, down = 8, mood = Math.random(), moodTo = Math.random(), moodLeft = rr(200, 900), t = rr(0, 900);
  const f = [0.07, 0.13, 0.24].map((w) => [w * rr(0.85, 1.15), rr(0, 6.3)]);
  let held = false;
  return { get v() { return v; }, /* as hard as it blows, and it stays; again, and the night has it back ("can you gimme a way to crank it to max wind for testing", the owner, 2026-12-29) */ hold(on = !held) { held = on; left = held ? 1e9 : 0; return held; }, get kind() { return kind; }, get held() { return held; },
    step(dt) { dt = Math.min(dt, 0.25); t += dt; if ((moodLeft -= dt) < 0) { moodLeft = rr(400, 1700); moodTo = Math.random(); } mood += (moodTo - mood) * (1 - Math.exp(-dt / 150));
      if ((left -= dt) < 0) { const L = Object.entries(SPELLS).filter(([k]) => k !== kind).map(([k, s]) => [k, s[4] + (s[5] - s[4]) * mood]); let n = Math.random() * L.reduce((a, b) => a + b[1], 0); for (const [k, w] of L) { kind = k; if ((n -= w) <= 0) break; } const s = SPELLS[kind]; aim = rr(s[0], s[1]); left = rr(s[2], s[3]); up = rr(3, 8); down = rr(6, 14); /* (an ebb and a flow, not a string of puffs: the owner, 2026-12-29) */ }
      if (held) aim = 1; const tau = held ? 1.5 : aim > mid ? up : down; mid += (aim - mid) * (1 - Math.exp(-dt / tau)); let q = 0; for (const [w, p] of f) q += Math.sin(t * w + p + 1.3 * Math.sin(t * w * 0.37)); /* (and never quite steady within a spell) */ v += (clamp(mid * (1 + 0.07 * q), 0, 1) - v) * (1 - Math.exp(-dt / 1.6)); return v; } };
}
