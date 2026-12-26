/* Olympic Dash, racing together: how a boat or a skier moves. No screen, no network: a position is worked out from answer times alone,
   so every phone that knows the same answers puts everybody in the same place.
   A right answer is one push. Between pushes you glide, slowing all the time until you are nearly standing still. The third right answer
   in a row is a surge. A wrong answer takes half the speed you have left and ends the run.
   No push may carry anyone past the line that moves at record pace, so nobody can finish inside the record. */
(function (root) {
  'use strict';
  var F = {                            // speeds are shares of record pace
    push: 0.75, top: 1.55,             // a right answer takes you this much of the way to this speed
    surge: 3.00,                       // the third in a row takes you straight to at least this speed
    tow: 1.00,                         // the help for whoever is behind: this much more speed in a push when a quarter of the course behind the record, never more than 1.8 times it. 0 for none
    glide: 6,                          // seconds for a glide to lose about two thirds of its speed
    creep: 0.20,                       // the slowest you ever go
    start: 0.70,                       // everybody's first push, at the gun
    slip: 0.50                         // what a wrong answer leaves of your speed
  };
  var RUN = 3;
  var WORLDS = {
    summer: { metres: 2000, limit: 395.77 },   // 6:35.77, Oliver Zeidler, Olympic best, men's single sculls, Paris 2024 semifinal
    winter: { metres: 3000, limit: 370.86 }    // 6:10.86, Johannes Klaebo's 10 km freestyle gold-medal pace, Milano Cortina 2026 (20:36.2)
  };
  // one glide starts at time t (seconds) and place d (metres) with speed v (metres a second), and never goes slower than c
  function far(g, s) { return g.d + g.c * s + (g.v - g.c) * F.glide * (1 - Math.exp(-s / F.glide)); }
  function fast(g, s) { return g.c + (g.v - g.c) * Math.exp(-s / F.glide); }
  // the quickest start of a glide that never reaches the record line, however long it lasts
  function held(t, d, v, c, V) {
    if (v <= V) return v; var room = V * t - d;
    function over(u) { return (u - V) * F.glide - (V - c) * F.glide * Math.log((u - c) / (V - c)) > room; }
    if (!over(v)) return v; var lo = V, hi = v; for (var i = 0; i < 24; i++) { var m = (lo + hi) / 2; if (over(m)) hi = m; else lo = m; } return lo;
  }
  function begin(world) { var w = WORLDS[world], V = w.metres / w.limit * 0.998, c = F.creep * V; return { world: world, seg: [{ t: 0, d: 0, v: F.start * V, c: c, push: 0, run: 0, right: 0 }], metres: w.metres, V: V }; }
  function add(p, x) {                 // x: milliseconds since the start, positive for a right answer, negative for a wrong one
    var g = p.seg[p.seg.length - 1], V = p.V, t = Math.abs(x) / 1000, s = Math.max(0, t - g.t), d = far(g, s), v = fast(g, s), run = x > 0 ? g.run + 1 : 0, big = run > 0 && run % RUN === 0, tow = F.tow * Math.min(1.8, Math.max(0, V * t - d) / (0.25 * p.metres));
    if (x > 0) { v += Math.max(0, (F.top + tow) * V - v) * F.push; if (big) v = Math.max(v, (F.surge + tow) * V); v = held(t, d, v, g.c, V); } else v = Math.max(g.c, v * F.slip);
    p.seg.push({ t: t, d: d, v: v, c: g.c, push: x > 0 ? (big ? 2 : 1) : -1, run: run, right: g.right + (x > 0 ? 1 : 0) }); return p;
  }
  function plan(world, ev) { return ev.reduce(add, begin(world)); }
  function glide(p, ms) { var i = p.seg.length - 1; while (i > 0 && p.seg[i].t * 1000 > ms) i--; return p.seg[i]; }
  function at(p, ms) { if (ms <= 0) return 0; var g = glide(p, ms); return far(g, ms / 1000 - g.t); }
  function speed(p, ms) { if (ms < 0) return 0; var g = glide(p, ms); return fast(g, ms / 1000 - g.t) / 1000; }        // metres per ms
  function state(p, ms) { var g = glide(p, Math.max(0, ms)); return { since: Math.max(0, ms / 1000 - g.t), push: g.push, run: g.run, right: g.right }; }        // push: 1 a stroke, 2 a surge, -1 a slip, 0 the start
  function finish(p) {                 // whole ms, rounded up: never a hair inside the truth
    for (var i = p.seg.length - 1; i >= 0; i--) if (p.seg[i].d < p.metres) {
      var g = p.seg[i], lo = 0, hi = (p.metres - g.d) / g.c; for (var k = 0; k < 40; k++) { var m = (lo + hi) / 2; if (far(g, m) < p.metres) lo = m; else hi = m; } return Math.ceil((g.t + hi) * 1000);
    }
    return 0;
  }
  // Which level the next question should be. An easy climb to begin with; after three right in a row, two hard ones in the next three;
  // after six, nothing but hard ones until the run ends. Whoever is `behind` (metres) gets it easier. No gaps given, no help.
  var CLIMB = [1, 1, 1, 2, 1, 2, 1, 2, 2], HARD = [3, 2, 3];
  function level(i, run, behind, gaps) { var l = run >= 2 * RUN ? 3 : run >= RUN ? HARD[run - RUN] : i < CLIMB.length ? CLIMB[i] : i % 3 ? 2 : 1; return Math.max(1, l - (gaps ? gaps.filter(function (g) { return behind > g; }).length : 0)); }
  var Pace = { WORLDS: WORLDS, F: F, RUN: RUN, begin: begin, add: add, plan: plan, at: at, speed: speed, state: state, finish: finish, level: level };
  if (typeof module !== 'undefined' && module.exports) module.exports = Pace; else root.Pace = Pace;
})(this);
