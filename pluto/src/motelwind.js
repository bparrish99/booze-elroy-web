// THE MOTEL's wind: how hard it blows, 0 to 1, which way, and how far it has blown; the trees lean to it, the litter goes with it, and it's heard by it (the owner, 2026-12-29: "does the breeze vary enough
// so it won't just be a constant "rustle sound" all night?" ... "I need some quiet stretches sitting there, with varied breezes and gusts as appropriate").
// It went from one named spell to the next, still, breeze, gust, each for its own while, and you could feel the switches: "pretty "computery" and spastic. 30 seconds of gust, 2 minutes of quiet ... you can sense
// the pattern. Wind shifts should be more gradual and spread out" (the owner, 2026-12-30). So there are no spells now: a slow tide that takes many minutes to rise or sink, a smaller one wandering over it,
// and single gusts on top, dealt one by one, that belong to it: hardly a breath in a calm, more and bigger when it's already blowing, each slow to come and slower to go.
const rr = (a, b) => a + (b - a) * Math.random(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
/* a line wandering smoothly from one dealt value to another, each leg as long as it's dealt */
const tide = (deal, t0, t1) => { let a = deal(), b = deal(), T = rr(t0, t1), t = rr(0, T); return (dt) => { if ((t += dt) >= T) { t = 0; T = rr(t0, t1); a = b; b = deal(); } return a + (b - a) * ease(t / T); }; };
const LEVEL = () => { const q = Math.random(); return q < 0.34 ? rr(0.02, 0.12) : q < 0.72 ? rr(0.16, 0.4) : q < 0.94 ? rr(0.4, 0.64) : rr(0.64, 0.8); };
export function makeWind() {
  const slow = tide(LEVEL, 260, 900), mid = tide(() => rr(-1, 1), 45, 210), veer = tide(() => rr(-1, 1), 150, 700), gusts = [];
  let base = 0.3, v = -1, held = false, gap = rr(5, 60), t = rr(0, 900), ph = rr(0, 900), ang = 0.64, back = 0; const f = [0.09, 0.17, 0.31].map((w) => [w * rr(0.85, 1.15), rr(0, 6.3)]);
  return { get v() { return Math.max(0, v); }, get base() { return base; }, get held() { return held; }, /* which way it blows (from behind the motel, over the lot, to the road), and how far the gusts have run through the trees */ get ang() { return ang; }, get ph() { return ph; },
    /* as hard as it blows, and it stays; again, and the night has it back ("can you gimme a way to crank it to max wind for testing", the owner, 2026-12-29) */ hold(on = !held) { held = on; back = 25; return held; },
    step(dt) { dt = Math.min(dt, 0.25); t += dt; const s = slow(dt); base = clamp(s + 0.22 * mid(dt) * (0.25 + s), 0.01, 0.9);
      if ((gap -= dt) < 0) { gap = 6 + -Math.log(1 - Math.random()) * 48 / (0.45 + 1.6 * base); gusts.push({ t: 0, up: rr(6, 17), stay: rr(0, 8), down: rr(16, 50), k: (0.12 + 0.5 * Math.random() ** 1.5) * (0.12 + 1.05 * base) }); }
      let g = 0; for (let i = gusts.length - 1; i >= 0; i--) { const q = gusts[i]; q.t += dt; if (q.t > q.up + q.stay + q.down) { gusts.splice(i, 1); continue; } g += q.k * (q.t < q.up ? ease(q.t / q.up) : 1 - ease(clamp((q.t - q.up - q.stay) / q.down, 0, 1))); }
      let q = 0; for (const [w, p] of f) q += Math.sin(t * w + p + 1.3 * Math.sin(t * w * 0.37)); /* (never quite steady) */ const sum = (base + g) * (1 + 0.05 * q), aim = held ? 1 : sum < 0.75 ? sum : 0.75 + 0.25 * (1 - Math.exp(-(sum - 0.75) / 0.25)); /* (the hardest is only neared, never run into) */
      if (v < 0) v = aim; back = Math.max(0, back - dt); v += (aim - v) * (1 - Math.exp(-dt / (held ? 1.5 : back > 0 ? 6 : 1.8))); ph += dt * (0.14 + 0.62 * v); ang = 0.64 + 0.5 * veer(dt) + 0.1 * Math.sin(t * 0.23 + f[0][1]) * v; return v; } };
}
