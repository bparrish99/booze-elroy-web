/* Booze Elroy - free-form mazes (web edition, the owner's idea, 2026-12-25): a maze that isn't made of tiles but of tracks,
   lines that curve and slant however they like, meeting at junctions. Everyone rides the tracks, a pixel a step, at the
   game's own speeds; core.js decides when a step is due and what happens on the way (dots, ghosts, the pen, the score).
   This file is the tracks: the drawings of the mazes (MAZES), the network made from one (build), a step along it for
   Pac-Man (stepPac) and for a ghost (stepGhost), the autoplayer's choice (autopilot), and the walls round the tracks
   (walls, for render.js). No DOM, no randomness of its own.

   Steering ("closest wins", the owner): the stick has four ways and the tracks don't, so at a junction he takes the track
   closest to the way it's held (within 60 degrees); between junctions a track carries him round its bends by itself. He turns
   round only on a NEW press against his way (a stick held through a U-bend ends up pointing backwards: that's not a U-turn).

   A maze's drawing: nodes { name: [x, y] } in maze pixels (a tile centre is 8t + 4), and paths, each from node to node by way
   of ["L", x, y] a line, ["A", cx, cy, rx, ry, from, to] an arc (degrees, 0 right, 90 down), ["C", x1, y1, x2, y2, x, y] a
   curve, ["W", x, x2] off the side of the screen at x and on again at x2 (a tunnel). digit: part of the picture; bare: no
   dots. A node where only two tracks meet is just a corner. Keep tracks 24 px apart, and a junction's ways well apart. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BoozeFreeform = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const PEN_MAP = Array.from({ length: 31 }, (_, y) => {
    const p = ["NJOPPQJR", "9      6", "9      6", "9      6", "S222222T"][y - 12];
    return p ? " ".repeat(10) + p + " ".repeat(10) : " ".repeat(28);
  });
  const SLANT = 212 - 44 * (30 / 72); // where the 7's slant crosses y = 194

  const MAZES = {
    // 2027: "20" over the pen, "27" under it
    2027: {
      looks: { background: "midnight", mazeColor: 102 }, // its own world, always (living.js midnight, render.js NEON): "no choice", the owner
      map: PEN_MAP, w: 28, h: 31, defaultColor: 1, maxColors: 27, fruitLoc: { x: 112, y: 140 }, fruitTriggers: [100, 45], sirenTriggers: [20, 40, 100, 150],
      houseCenter: { x: 14, y: 14 }, pacStart: { x: 14, y: 23.75 }, playerone: 14, ready: 20,
      punkyStart: { x: 14, y: 5 }, gunkyStart: { x: 14, y: 29 }, gronkyStart: { x: 5, y: 14 },
      scatterPositions: { blinky: { x: 25, y: -4 }, pinky: { x: 2, y: -4 }, inky: { x: 27, y: 30 }, clyde: { x: 0, y: 30 } },
      scatterTiles: [{ x: 25, y: -4 }, { x: 2, y: -4 }, { x: 27, y: 30 }, { x: 0, y: 30 }],
      freeform: {
        nodes: {
          a2: [80, 46], c2: [12, 92], mid: [112, 46], zw: [148, 46], ze: [212, 46], zs: [180, 80],
          r1: [76, 92], door: [112, 92], rl: [76, 116], rr: [148, 116], rb: [112, 140], rbr: [148, 140],
          l2: [46, 116], g1: [180, 116],
          t2: [46, 164], e2: [74, 194], m2: [112, 194], b2: [76, 236], home: [112, 236],
          s0: [148, 164], s1: [212, 164], s2: [SLANT, 194], foot: [168, 236],
        },
        door: "door", noUp: ["door", "m2"], // (ghosts out chasing don't turn up here: the arcade's two hiding places)
        energizers: [[46, 12], [180, 12], [12, 236], [212, 164]],
        paths: [
          // the first 2: over the top and out of the left side (to the 0's right), the swoop, the base
          { from: "a2", to: "ze", digit: true, by: [["A", 46, 46, 34, 34, 0, -180], ["W", -16, 240]] },
          { from: "a2", to: "c2", digit: true, by: [["C", 80, 68, 36, 70, 12, 92]] },
          { from: "c2", to: "r1", digit: true },
          // the 0
          { from: "zw", to: "ze", digit: true, by: [["A", 180, 46, 32, 34, 180, 360]] },
          { from: "ze", to: "zs", digit: true, by: [["A", 180, 46, 32, 34, 0, 90]] },
          { from: "zs", to: "zw", digit: true, by: [["A", 180, 46, 32, 34, 90, 180]] },
          // between them, and down to the pen's door
          { from: "a2", to: "mid" }, { from: "mid", to: "zw" }, { from: "mid", to: "door" },
          // round the pen
          { from: "r1", to: "door", bare: true }, { from: "door", to: "rr", bare: true, by: [["L", 148, 92]] },
          { from: "r1", to: "rl", bare: true }, { from: "rl", to: "rb", bare: true, by: [["L", 76, 140]] },
          { from: "rb", to: "rbr", bare: true }, { from: "rbr", to: "rr", bare: true },
          // the sides
          { from: "rl", to: "l2" }, { from: "l2", to: "c2", by: [["L", 12, 116]] }, { from: "l2", to: "t2" },
          { from: "rr", to: "g1" }, { from: "zs", to: "g1" }, { from: "g1", to: "s1", by: [["L", 212, 116]] },
          // the second 2
          { from: "t2", to: "e2", digit: true, by: [["A", 46, 194, 28, 30, -90, 0]] },
          { from: "t2", to: "s2", digit: true, by: [["A", 46, 194, 28, 30, -90, -180], ["W", -16, 240]] },
          { from: "e2", to: "b2", digit: true, by: [["C", 74, 214, 34, 216, 12, 236]] },
          { from: "e2", to: "m2" }, { from: "m2", to: "s2" }, { from: "rb", to: "m2" }, { from: "m2", to: "home" },
          { from: "b2", to: "home" }, { from: "home", to: "foot" },
          // the 7
          { from: "rbr", to: "s0" }, { from: "s0", to: "s1", digit: true }, { from: "s1", to: "s2", digit: true }, { from: "s2", to: "foot", digit: true },
        ],
      },
    },
  };

  // ------------------------------------------------------------------ the network
  const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const snap = (v) => Math.round(v * 1024) / 1024; // (the same numbers in every browser, whatever its sines: replays)
  const DOT_GAP = 8, LOOK = 10; // LOOK: how far along a track its way out of a junction is judged

  function build(maze) {
    const def = maze.freeform, names = Object.keys(def.nodes);
    const nodes = names.map((name) => ({ name, x: snap(def.nodes[name][0]), y: snap(def.nodes[name][1]), out: [] }));
    const at = (name) => { const i = names.indexOf(name); if (i < 0) throw new Error("no node " + name); return i; };
    const edges = def.paths.map((p, i) => {
      const a = at(p.from), b = at(p.to), segs = [];
      let x = nodes[a].x, y = nodes[a].y, len = 0, wraps = false;
      const line = (nx, ny) => {
        nx = snap(nx); ny = snap(ny);
        const l = Math.sqrt((nx - x) ** 2 + (ny - y) ** 2);
        if (l > 0) { segs.push({ x, y, ux: (nx - x) / l, uy: (ny - y) / l, s: len, len: l }); len += l; }
        x = nx; y = ny;
      };
      for (const [kind, ...v] of p.by || []) {
        if (kind === "L") line(v[0], v[1]);
        else if (kind === "A") {
          const [cx, cy, rx, ry, a0, a1] = v, n = Math.ceil(Math.abs(a1 - a0) / 180 * Math.PI * Math.max(rx, ry) / 2);
          for (let k = 0; k <= n; k++) { const t = (a0 + (a1 - a0) * k / n) * Math.PI / 180; line(cx + rx * Math.cos(t), cy + ry * Math.sin(t)); }
        } else if (kind === "C") {
          const x0 = x, y0 = y, n = 40;
          for (let k = 1; k <= n; k++) {
            const t = k / n, q = 1 - t;
            line(q * q * q * x0 + 3 * q * q * t * v[0] + 3 * q * t * t * v[2] + t * t * t * v[4], q * q * q * y0 + 3 * q * q * t * v[1] + 3 * q * t * t * v[3] + t * t * t * v[5]);
          }
        } else if (kind === "W") { line(v[0], y); x = v[1]; wraps = true; }
      }
      line(nodes[b].x, nodes[b].y);
      return { i, a, b, segs, len, digit: !!p.digit, bare: !!p.bare, wraps };
    });
    const net = { nodes, edges, door: at(def.door), noUp: new Set((def.noUp || []).map(at)) };
    // each node's ways out: the track, which way along it, and its direction there
    for (const e of edges) for (const d of [1, -1]) {
      const from = d > 0 ? e.a : e.b, n = nodes[from], q = pointAt(e, d > 0 ? Math.min(LOOK, e.len) : Math.max(0, e.len - LOOK));
      const l = Math.sqrt((q.x - n.x) ** 2 + (q.y - n.y) ** 2) || 1;
      n.out.push({ e: e.i, d, to: d > 0 ? e.b : e.a, vx: (q.x - n.x) / l, vy: (q.y - n.y) / l });
    }
    // the way home for eyes: every node's distance to the pen's door
    const dist = nodes.map(() => Infinity); dist[net.door] = 0;
    for (let pass = 0; pass < nodes.length; pass++) for (const e of edges) { dist[e.a] = Math.min(dist[e.a], dist[e.b] + e.len); dist[e.b] = Math.min(dist[e.b], dist[e.a] + e.len); }
    net.dist = dist;
    // the dots: one at every junction, the rest evenly along the tracks; none in the tunnels, on the bare tracks or where he starts
    const dots = [], start = { x: maze.pacStart.x * 8, y: maze.pacStart.y * 8 + 4 };
    const put = (x, y, e, s) => {
      x = Math.round(x); y = Math.round(y);
      if ((x - start.x) ** 2 + (y - start.y) ** 2 < 36 || dots.some((o) => (o.px - x) ** 2 + (o.py - y) ** 2 < 25)) return;
      dots.push({ px: x, py: y, x: (x - 4) / 8, y: (y - 4) / 8, e, s });
    };
    nodes.forEach((n) => { const w = n.out.find((o) => !edges[o.e].bare); if (w && !n.out.some((o) => edges[o.e].bare)) put(n.x, n.y, w.e, w.d > 0 ? 0 : edges[w.e].len); });
    for (const e of edges) {
      if (e.bare) continue;
      const n = Math.max(1, Math.round(e.len / DOT_GAP));
      for (let k = 1; k < n; k++) { const s = e.len * k / n, p = pointAt(e, s); if (!e.wraps || (p.x > 10 && p.x < 214)) put(p.x, p.y, e.i, s); }
    }
    // the four energizers take the place of the dots nearest their spots
    net.powers = (def.energizers || []).map(([x, y]) => {
      let best = 0;
      dots.forEach((o, i) => { if ((o.px - x) ** 2 + (o.py - y) ** 2 < (dots[best].px - x) ** 2 + (dots[best].py - y) ** 2) best = i; });
      return dots.splice(best, 1)[0];
    });
    net.dots = dots;
    return net;
  }

  function segAt(e, s) {
    let lo = 0, hi = e.segs.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (e.segs[m].s <= s) lo = m; else hi = m - 1; }
    return e.segs[lo];
  }
  function pointAt(e, s) { const g = segAt(e, s), t = Math.min(g.len, Math.max(0, s - g.s)); return { x: g.x + g.ux * t, y: g.y + g.uy * t, ux: g.ux, uy: g.uy }; }

  // the track (and the way along it) for someone standing at x, y facing `dir`
  function attach(net, x, y, dir) {
    const [wx, wy] = WAYS[dir] || WAYS[2];
    for (const n of net.nodes) {
      if ((n.x - x) ** 2 + (n.y - y) ** 2 > 1) continue;
      let best = n.out[0]; for (const o of n.out) if (o.vx * wx + o.vy * wy > best.vx * wx + best.vy * wy) best = o;
      return onto(net, best);
    }
    let r = null, bd = Infinity;
    for (const e of net.edges) for (const g of e.segs) {
      const t = Math.min(g.len, Math.max(0, (x - g.x) * g.ux + (y - g.y) * g.uy)), d = (g.x + g.ux * t - x) ** 2 + (g.y + g.uy * t - y) ** 2;
      if (d < bd) { bd = d; r = { e: e.i, s: g.s + t, d: g.ux * wx + g.uy * wy < 0 ? -1 : 1, ox: 0, oy: 0 }; }
    }
    return r;
  }
  const onto = (net, o, over) => ({ e: o.e, d: o.d, s: o.d > 0 ? (over || 0) : net.edges[o.e].len - (over || 0), ox: 0, oy: 0 });
  // take a way out of a junction (r keeps its other fields)
  function take(net, r, o, over) { r.came = r.e; r.e = o.e; r.d = o.d; r.s = o.d > 0 ? over : net.edges[o.e].len - over; }
  const dot = (o, w) => o.vx * w[0] + o.vy * w[1];
  // of a junction's ways, the one closest to w (above `least`), leaving out those `not` says
  function closest(node, w, least, not) {
    let best = null, bv = least;
    for (const o of node.out) { if (not(o)) continue; const v = dot(o, w); if (v > bv) { bv = v; best = o; } }
    return best;
  }

  const TURN = 0.45;            // the closest way must be within about 60 degrees of the stick
  const EARLY = 4, LATE = 3;    // the arcade's corner cutting: a turn takes from 4 px before a junction to 3 px past it
  const PLAN = 28;              // a slanting press this close to a junction is for the junction, not a U-turn

  /** one pixel's step for Pac-Man. want: 0-3 (right, down, left, up) or null. true if he moved */
  function stepPac(net, r, want) {
    const e = net.edges[r.e], here = pointAt(e, r.s), h = [here.ux * r.d, here.uy * r.d];
    const w = want === null ? null : WAYS[want], fresh = w && want !== r.held;
    r.held = want;
    const left = r.d > 0 ? e.len - r.s : r.s, since = e.len - left;
    const ahead = net.nodes[r.d > 0 ? e.b : e.a], behind = net.nodes[r.d > 0 ? e.a : e.b];
    const back = (o) => o.e === r.e && o.d === -r.d;
    if (r.pick) { // (the autoplayer: it says which way out, and when to turn round)
      if (r.pick.flip) { r.d = -r.d; r.pick = null; return move(net, r, () => null); }
      const o = r.pick.way; return move(net, r, (node) => node.out.find((q) => o && q.e === o.e && q.d === o.d) || node.out.find((q) => !(q.e === r.e && q.d === -r.d)));
    }
    if (w) {
      const along = w[0] * h[0] + w[1] * h[1];
      if (r.stopped ? along < -0.3 && !closest(ahead, w, TURN, back) : fresh && (along < -0.55 || (along < -0.15 && !(left < PLAN && closest(ahead, w, TURN, back))))) {
        r.d = -r.d; r.stopped = false;
        return move(net, r, () => null);
      }
      // a turn off his way: from a little before the junction (he cuts the corner) to a little past it
      const cut = (node, o) => { const p = pointAt(net.edges[r.e], r.s); take(net, r, o, 0); r.ox += p.x - node.x; r.oy += p.y - node.y; r.stopped = false; };
      if (left <= EARLY) {
        const o = closest(ahead, w, TURN, back);
        if (o && dot(o, h) < 0.7) cut(ahead, o); // (not one that's as good as straight on)
      } else if (since <= LATE && behind.out.length > 2) {
        const o = closest(behind, w, Math.max(TURN, along + 0.3), (q) => q.e === r.e || q.e === r.came);
        if (o) cut(behind, o);
      }
    }
    return move(net, r, (node, hd, isBack) => {
      const o = w && closest(node, w, TURN, isBack);
      if (o) return o;
      if (node.out.length === 2) return node.out.find((q) => !isBack(q)); // a corner carries him round
      return closest(node, hd, 0.6, isBack);                              // straight on, or he stops against the wall
    });
  }

  // a pixel along the track; at its end `choose(node, heading, isBack)` gives the way on (null: stop there)
  function move(net, r, choose) {
    let e = net.edges[r.e]; const s = r.s + r.d;
    if (s < 0 || s > e.len) {
      const over = s < 0 ? -s : s - e.len, node = net.nodes[r.d > 0 ? e.b : e.a], end = pointAt(e, r.d > 0 ? e.len : 0);
      const o = choose(node, [end.ux * r.d, end.uy * r.d], (q) => q.e === r.e && q.d === -r.d);
      if (!o) { const was = r.s; r.s = r.d > 0 ? e.len : 0; r.stopped = true; settle(r); return Math.abs(r.s - was) > 0.5; }
      take(net, r, o, over); e = net.edges[r.e];
    } else r.s = s;
    r.stopped = false;
    settle(r);
    return true;
  }
  function settle(r) { // the cut corner: what's left of it closes a pixel a step
    const l = Math.sqrt(r.ox * r.ox + r.oy * r.oy);
    if (l <= 1) { r.ox = 0; r.oy = 0; } else { r.ox -= r.ox / l; r.oy -= r.oy / l; }
  }

  /** one pixel's step for a ghost; mode: { dead, target: () => [x, y] in pixels, or random: () => 0-1, free: may turn up anywhere }.
   *  "home" when its eyes reach the pen's door */
  function stepGhost(net, r, mode) {
    let home = false;
    move(net, r, (node, hd, isBack) => {
      const i = net.nodes.indexOf(node);
      if (mode.dead) {
        if (i === net.door) { home = true; return null; }
        let best = null, bd = Infinity;
        for (const o of node.out) { const d = net.edges[o.e].len + net.dist[o.to]; if (d < bd) { bd = d; best = o; } }
        return best;
      }
      let ways = node.out.filter((o) => !isBack(o));
      if (ways.length === 1) return ways[0];
      if (mode.random) return ways[Math.min(ways.length - 1, Math.floor(mode.random() * ways.length))];
      if (!mode.free && net.noUp.has(i)) ways = ways.filter((o) => o.vy > -0.7);
      const [tx, ty] = mode.target();
      let best = ways[0], bd = Infinity;
      for (const o of ways) { const d = (node.x + o.vx * 8 - tx) ** 2 + (node.y + o.vy * 8 - ty) ** 2; if (d < bd) { bd = d; best = o; } }
      return best;
    });
    return home ? "home" : null;
  }

  /** where someone on the track is: x, y (the cut corner included) and heading; dir: the nearest of the four ways, holding on
   *  to the last one near a tie, so nobody's eyes flicker on a slant */
  function place(net, r, dir) {
    const p = pointAt(net.edges[r.e], r.s), hx = p.ux * r.d, hy = p.uy * r.d;
    let best = dir, bv = dir >= 0 ? hx * WAYS[dir][0] + hy * WAYS[dir][1] + 0.12 : -2;
    WAYS.forEach((w, i) => { const v = hx * w[0] + hy * w[1]; if (v > bv) { bv = v; best = i; } });
    return { x: p.x + r.ox, y: p.y + r.oy, hx, hy, dir: best };
  }
  /** in a tunnel (its ends off the picture's sides, where ghosts slow down) */
  const inTunnel = (net, r) => { const e = net.edges[r.e]; if (!e.wraps) return false; const x = pointAt(e, r.s).x; return x < 6 || x > 218; };

  /** the autoplayer (the title's demo): the way to the nearest food, ghosts on the way counted as a long way round */
  function autopilot(net, r, foods, threats) {
    const SCARE = 500, on = net.edges.map(() => []), bad = net.edges.map(() => []);
    for (const f of foods) on[f.e].push(f.s);
    for (const t of threats) bad[t.e].push(t.s);
    // along one track from s the way d: the first food, or the far end; ghosts met add SCARE
    const run = (ei, s, d) => {
      const e = net.edges[ei], end = d > 0 ? e.len : 0, cost = (to) => Math.abs(to - s) + SCARE * bad[ei].filter((b) => (b - s) * d > -6 && (to - b) * d > -20).length;
      let food = Infinity; for (const f of on[ei]) if ((f - s) * d > 2) food = Math.min(food, cost(f));
      return { food, end: cost(end), node: d > 0 ? e.b : e.a };
    };
    // every node's cost to food (the far ends' food settled by passes over the tracks)
    const best = net.nodes.map(() => Infinity), outs = net.nodes.map((n) => n.out.map((o) => run(o.e, o.d > 0 ? 0 : net.edges[o.e].len, o.d)));
    for (let again = true; again;) {
      again = false;
      outs.forEach((qs, i) => { for (const q of qs) { const v = Math.min(q.food, q.end + best[q.node]); if (v < best[i]) { best[i] = v; again = true; } } });
    }
    const way = (d) => {
      const q = run(r.e, r.s, d);
      if (q.food < q.end) return { cost: q.food, way: null };
      let c = Infinity, w = null;
      for (const o of net.nodes[q.node].out) {
        if (o.e === r.e && o.d === -d) continue;
        const k = run(o.e, o.d > 0 ? 0 : net.edges[o.e].len, o.d), v = Math.min(k.food, k.end + best[k.node]);
        if (v < c) { c = v; w = o; }
      }
      return { cost: q.end + c, way: w };
    };
    const on1 = way(r.d), off = way(-r.d);
    return off.cost + 40 < on1.cost ? { flip: true } : { way: on1.way };
  }

  // ------------------------------------------------------------------ the walls (render.js)
  // Every pixel by its distance to the nearest track: the corridor, then the wall's lines, as far from the middle of a
  // corridor as the arcade's. A block inside the maze has one line, the outside of the maze two, 3 px apart.
  // Returns { w, h, px }: 0 nothing, 1-4 the outer wall (inner line, two between, outer line), 5 a block's line, 6 and on
  // inside a block (deeper and deeper, to 9), 10 the floor of a digit
  function walls(net, maze) {
    const w = maze.w * 8, h = maze.h * 8, px = new Uint8Array(w * h), D = new Float32Array(w * h).fill(1e9), G = new Uint8Array(w * h);
    for (const e of net.edges) for (const g of e.segs) {
      const x1 = g.x + g.ux * g.len, y1 = g.y + g.uy * g.len, R = 14;
      for (let y = Math.max(0, Math.floor(Math.min(g.y, y1) - R)); y < Math.min(h, Math.max(g.y, y1) + R); y++) for (let x = Math.max(0, Math.floor(Math.min(g.x, x1) - R)); x < Math.min(w, Math.max(g.x, x1) + R); x++) {
        const cx = x + 0.5 - g.x, cy = y + 0.5 - g.y, t = Math.min(g.len, Math.max(0, cx * g.ux + cy * g.uy)), d = Math.sqrt((cx - g.ux * t) ** 2 + (cy - g.uy * t) ** 2), i = y * w + x;
        if (d < D[i]) D[i] = d;
        if (e.digit && d < 8) G[i] = 1;
      }
    }
    const hc = maze.houseCenter, pen = (x, y) => x >= (hc.x - 4) * 8 && x < (hc.x + 4) * 8 && y >= (hc.y - 2) * 8 && y < (hc.y + 3) * 8; // (the pen: the game's own tiles)
    const out = new Uint8Array(w * h), st = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x === 0 || y === 0 || x === w - 1 || y === h - 1) st.push(y * w + x);
    while (st.length) {
      const i = st.pop(); if (out[i] || D[i] < 8) continue;
      out[i] = 1; const x = i % w, y = (i - x) / w;
      if (x > 0) st.push(i - 1); if (x < w - 1) st.push(i + 1); if (y > 0) st.push(i - w); if (y < h - 1) st.push(i + w);
    }
    for (let i = 0; i < w * h; i++) {
      const d = D[i];
      if (pen(i % w, Math.floor(i / w))) continue;
      if (d < 8) px[i] = G[i] ? 10 : 0;
      else if (out[i]) px[i] = d < 12 ? 1 + Math.floor(d - 8) : 0;
      else px[i] = 5 + Math.min(4, Math.floor(d - 8));
    }
    return { w, h, px };
  }

  return { MAZES, build, attach, stepPac, stepGhost, place, inTunnel, autopilot, walls, pointAt };
});
