/* Olympic Dash, racing together: how fast a boat goes. No screen, no network: a position is worked out from answer times alone,
   so every phone that knows the same answers puts every boat in the same place.
   Speed after n right answers is V * (1 - A * R^n), where V is the pace of the record. It climbs with every right answer and
   never reaches V, so nobody can finish inside the record. A wrong answer costs a few slow seconds, never the speed gained. */
(function (root) {
  'use strict';
  var A = 0.50, R = 0.84;            // how far below the record you start, and how much of that gap each right answer leaves
  var CRAB = 3000, SLOW = 0.30;      // a wrong answer: this many milliseconds at this fraction of your speed
  var WORLDS = {
    summer: { metres: 2000, limit: 395.77 },   // 6:35.77, Oliver Zeidler, Olympic best, men's single sculls, Paris 2024 semifinal
    winter: { metres: 3000, limit: 370.86 }    // 6:10.86, Johannes Klaebo's 10 km freestyle gold-medal pace, Milano Cortina 2026 (20:36.2)
  };
  // ev: milliseconds since the start, positive for a right answer, negative for a wrong one. Returns stretches [time, metres, metres per ms].
  function plan(world, ev) {
    var w = WORLDS[world], V = w.metres / w.limit / 1000, n = 0, slow = 0, t = 0, d = 0, out = [];
    function run(to) {
      while (t < to) { var s = t < slow, e = s ? Math.min(slow, to) : to, v = V * (1 - A * Math.pow(R, n)) * (s ? SLOW : 1); out.push([t, d, v]); if (e === Infinity) return; d += v * (e - t); t = e; }
    }
    ev.forEach(function (x) { run(Math.abs(x)); if (x > 0) n++; else slow = Math.abs(x) + CRAB; });
    run(Infinity);
    return { world: world, seg: out, right: n, metres: w.metres, V: V };
  }
  function stretch(p, t) { var i = p.seg.length - 1; while (i > 0 && p.seg[i][0] > t) i--; return p.seg[i]; }
  function at(p, t) { if (t <= 0) return 0; var s = stretch(p, t); return s[1] + s[2] * (t - s[0]); }
  function speed(p, t) { return t < 0 ? 0 : stretch(p, t)[2]; }                // metres per ms
  function finish(p) {                                                        // whole ms, rounded up: never a hair inside the truth
    for (var i = p.seg.length - 1; i >= 0; i--) if (p.seg[i][1] < p.metres) return Math.ceil(p.seg[i][0] + (p.metres - p.seg[i][1]) / p.seg[i][2]);
    return 0;
  }
  // Which level the next question should be: the climb everyone follows, easier as you fall `behind` (metres). No gaps given, no help.
  var CLIMB = [1, 1, 1, 1, 1, 2, 1, 2, 1, 2, 2, 1, 2, 2, 3, 2, 1, 2, 3, 2], ON = [2, 3, 2, 2, 3];
  function level(i, behind, gaps) { var l = i < CLIMB.length ? CLIMB[i] : ON[(i - CLIMB.length) % ON.length]; return Math.max(1, l - (gaps ? gaps.filter(function (g) { return behind > g; }).length : 0)); }
  var Pace = { WORLDS: WORLDS, CRAB: CRAB, A: A, R: R, plan: plan, at: at, speed: speed, finish: finish, level: level };
  if (typeof module !== 'undefined' && module.exports) module.exports = Pace; else root.Pace = Pace;
})(this);
