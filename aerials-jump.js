/* Olympics Dash, Aerials: the hill and the jump, as sums. Nothing is drawn here.
   A jump is worked out once from its plan; after that, everything (where the athlete is, how they are folded, the snow)
   is a plain function of the time since the start, so every phone that knows the plan and the landing shows the same jump.
   Metres and seconds. x runs down the hill to the right, y is up, z goes away from the viewer. The lip of the ramp is 0, 0. */
(function (root) {
  'use strict';
  var G = 9.81, D = Math.PI / 180, TAU = Math.PI * 2, B = 2.5;            // B: a body height, drawn a little larger than life so it reads on a phone
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- the hill: two paths, up to the lip and from the table down to the finish ---------- */
  var SHOW = 1.6, EASE = [0, 0.3, 0.75, 1.3], LATE = 0.34, SOON = 0.8, LIP = 72 * D, KR = 7, TABLE = -KR * (1 - Math.cos(LIP)), FALL = 37 * D, STOPX = 46.7, GATE = 4.2;
  /* How high: by the right answers and nothing else. LOW metres over the lip for none, and STEP more for each: eleven even steps, so that two jumps can be compared by eye.
     How it moves: one throw under one gravity, and a clock that gathers and gives. The clock goes by how far there is still to climb, by the same rule for everybody, so that the pace tells
     nothing early: the run is the same for all, so is the start of the climb (CLIMB, metres a second as shown), and only over the last metres (NEARLY) does it slow, more and more, until at the
     top they all but stop (HANG); then it gathers again, and is true (DROP) before anybody nears the snow, so the tap is as fair for one as for another. They go on turning evenly through all of it, so at the top they hang there and spin. */
  var LOW = 2.2, STEP = 0.9, CLIMB = 15.5, NEARLY = 5, HANG = 0.40, FALLS = 0.42, UNDER = 0.36, EASES = 0.16, SLOWEST_ = 0.26, SLOWER = 0.12, START = 3.4, GATHER = 8.2;
  /* And once more, where it matters. When the skis have come round under them, UNDER seconds over the snow, the clock slows, in EASES, to a share of true speed (least), and so they come down onto the snow: that is the wait to see if
     they stand. How slow is the jump's own number, between SLOWEST_ and SLOWER more, so that nobody can learn the beat by heart; it is the same on every phone. The tap is measured in the seconds as shown.
     s: seconds since the top, of all there are down to the snow */
  function fall(s, all, least) { return Math.min(lerp(HANG, 1, smooth(s / clamp(all - UNDER, 0.12, FALLS))), lerp(1, least, smooth((s - all + UNDER) / EASES))); }
  // live, the slow time goes on for a moment on the snow, LINGER seconds, and then gathers for GATHERS: the word of the tap finds them at full speed. slid: how much true time has gone by, g seconds as shown after the touch; back: and the other way
  var LINGER = 0.70, GATHERS = 0.80;
  function slid_(g, p) { var a = clamp(g - LINGER, 0, GATHERS) / GATHERS; return g <= 0 ? g : p * Math.min(g, LINGER) + GATHERS * (p * a + (1 - p) * (a * a * a - a * a * a * a / 2)) + Math.max(0, g - LINGER - GATHERS); }
  function rate(left) { var a = lerp(HANG, 1.6, smooth(left / NEARLY)), b = CLIMB / Math.sqrt(2 * G * Math.max(0.01, left)); return Math.pow(Math.pow(a, -4) + Math.pow(b, -4), -0.25); }        // left: metres still to climb
  function path(x, y, a, legs) {                     // legs: [length] straight on, or [radius, turn to this angle]
    var P = [{ s: 0, x: x, y: y, a: a }], s = 0, h = 0.05;
    legs.forEach(function (l) {
      var turn = l.length > 1, len = turn ? Math.abs(l[1] - a) * l[0] : l[0], n = Math.max(1, Math.round(len / h)), d = len / n, da = turn ? (l[1] - a) / n : 0;
      for (var i = 0; i < n; i++) { a += da / 2; x += Math.cos(a) * d; y += Math.sin(a) * d; a += da / 2; s += d; P.push({ s: s, x: x, y: y, a: a }); }
    }); return P;
  }
  function at(P, k, v) {                             // look along a path by distance ('s') or by position ('x')
    var lo = 0, hi = P.length - 1, m; if (v <= P[0][k]) return P[0]; if (v >= P[hi][k]) return P[hi];
    while (hi - lo > 1) { m = (lo + hi) >> 1; if (P[m][k] > v) hi = m; else lo = m; }
    var a = P[lo], b = P[hi], t = (v - a[k]) / (b[k] - a[k]); return { s: lerp(a.s, b.s, t), x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), a: lerp(a.a, b.a, t) };
  }
  var UP = path(0, 0, 0, [[5], [5, -30 * D], [14], [9, 0], [4.5], [KR, LIP]]), end = UP[UP.length - 1];
  (function () { var ex = end.x, ey = end.y; UP.forEach(function (p) { p.x -= ex; p.y -= ey; }); })();
  var DOWN = path(0.5, TABLE, 0, [[0.3], [3, -FALL], [21], [24, 0], [34]]), SLOPE = 5 + 5 * 30 * D + 14;      // where the run flattens out
  var hill = { up: UP, down: DOWN, lip: LIP, table: TABLE, fall: FALL, lipS: end.s, foot: end.s - KR * LIP, gate: GATE, stop: STOPX, on: function (x) { return at(DOWN, 'x', x); }, before: function (x) { return at(UP, 'x', x); }, along: function (s) { return at(UP, 's', s); } };

  /* ---------- the body: a small jointed figure in its own axes (f forward, u up through the head, r to the side) ----------
     hf, kf: how far hip and knee are bent; lean: how far the body leans forward of square to the skis; ab: legs apart;
     e, a, k: each arm swung forward, out to the side, elbow bent; hd: head forward. Degrees. 0 is the far side, 1 the near side. sk: how far the skis follow the shins (1) rather than staying square to the body (0); w: what each ski turns beyond that */
  var KEYS = ['hf0', 'hf1', 'kf0', 'kf1', 'lean', 'ab', 'e0', 'e1', 'a0', 'a1', 'k0', 'k1', 'hd', 'sk', 'w0', 'w1'];
  function P(hf, kf, lean, ab, e, a, k, hd, more) { var p = { hf0: hf, hf1: hf, kf0: kf, kf1: kf, lean: lean, ab: ab, e0: e, e1: e, a0: a, a1: a, k0: k, k1: k, hd: hd, sk: 0, w0: 0, w1: 0 }; for (var i in more) p[i] = more[i]; return p; }
  var POSE = {
    ready: P(26, 40, 12, 2, 32, 22, 40, 6), coil: P(78, 88, 44, 2, -24, 14, 34, -14), drive: P(62, 70, 58, 3, -62, 16, 26, -34, { e1: 96, k1: 58 }), gather: P(62, 78, 50, 3, 14, 14, 50, -26, { e1: 40, k1: 60 }), skate: P(60, 66, 56, 4, 98, 14, 56, -32, { e1: -64, k1: 24 }), tuck: P(106, 84, 56, 2, 74, 6, 74, -34), stand: P(52, 62, 22, 2, 52, 30, 30, -4), nerves: P(60, 74, 24, 2, 62, 58, 22, -2),
    tall: P(5, 8, 2, 1.5, 143, 5, 4, -4, { e0: 187, a0: 12, k0: 3 }), point: P(5, 8, 2, 1.5, 88, 5, 4, -2, { e0: 172, a0: 8, k0: 5 }), reach: P(-5, 3, 1, 1, 168, 8, 8, -14), reachShy: P(18, 22, 30, 2, 118, 34, 20, -6),
    lay: P(-20, 4, -4, 1, 128, 46, 3, -30), wrap: P(10, 14, 0, 0.5, 44, 4, 122, 6), show: P(-4, 2, 0, 2, 70, 80, 3, -8), knees: P(122, 128, 4, 3, 64, 10, 62, 16), pike: P(112, 5, 14, 1, 74, 6, 4, 22),
    cue0: P(2, 4, 0, 1, 172, 8, 4, 2, { e0: 26, a0: 30, k0: 84 }), cue1: P(2, 4, 0, 1, 26, 30, 84, 2, { e0: 172, a0: 8, k0: 4 }),        // one arm thrown down across the body, the other still high: that is what starts a twist
    open: P(6, 2, 4, 2, 128, 52, 6, 14), meet: P(24, 42, -8, 2.5, 70, 50, 16, 8),
    daffy: P(0, 0, 6, 2, 70, 74, 10, 4, { hf0: -46, kf0: 26, hf1: 62, kf1: 4 }), eagle: P(14, 2, 6, 46, 150, 52, 4, -6), scratch: P(-10, 104, -8, 4, 158, 30, 10, -14, { sk: 0.9 }), kosak: P(84, 4, 30, 46, 62, 4, 4, 10), tail: P(20, 112, 6, 3, -58, 14, 2, 8, { e0: 150, a0: 40, k0: 6, sk: 0.85 }), heli: P(4, 8, 0, 9, 60, 88, 4, 0),
    stuck: P(98, 106, 26, 6, 98, 12, 2, -14, { e1: -84 }), lift: P(30, 40, 6, 4, 150, 40, 4, 4, { hf1: 96, kf1: 18, e1: -70 }), sag: P(134, 116, 46, 12, 120, 40, 6, -20), dab: P(118, 112, 40, 8, 150, 30, 6, -6, { e1: -64, a1: 14, k1: 2 }),
    sink: P(98, 104, 34, 4, 62, 60, 22, -8), low: P(112, 108, 42, 7, 58, 46, 14, -16, { e1: -22, a0: 54 }), rise: P(38, 50, 14, 3, 48, 64, 14, -2), cheer: P(8, 14, 2, 3, 158, 24, 12, -10), shrug: P(16, 26, 4, 3, 24, 34, 78, 14),
    sit: P(88, 12, 88, 9, -26, 24, 6, 6), wave: P(88, 12, 88, 9, -26, 24, 6, -2, { e1: 160, a1: 18, k1: 18 }), ball: P(96, 92, 20, 14, 80, 62, 40, 24)
  };
  /* Losing it, and the hand in the snow: the same body, but every angle is given as it stands to the slope, which is how one balances. T: the trunk, forward of upright. Each leg: thigh, then shin, from straight down, forward plus.
     Arms the same way, from straight down. FWD: thrown forward. BACK: sitting back. Their first four are the same moment by moment for everybody who nearly loses it, whatever comes of it */
  function S(T, th0, sh0, th1, sh1, r0, r1, a0, a1, more) { var p = P(0, 0, T, 4, 0, 0, 4, clamp(-T * 0.5, -30, 34)); p.hf0 = th0 + T; p.kf0 = th0 - sh0; p.hf1 = th1 + T; p.kf1 = th1 - sh1; p.e0 = r0 + T; p.e1 = r1 + T; p.a0 = a0; p.a1 = a1; for (var i in more) p[i] = more[i]; return p; }
  var FWD = { bite: S(50, 72, -34, 34, -66, 74, -96, 26, 40), haul: S(6, 66, -26, 58, -30, -46, 118, 40, 30), nearly: S(4, 44, -18, 42, -18, 4, 74, 60, 58), gone: S(62, 40, -44, 8, -70, 112, 66, 30, 34, { k0: 20, k1: 26 }), hand: S(74, 78, -36, 72, -34, -128, 6, 26, 8, { hd: -34 }) },
    BACK = { bite: S(-20, 96, 2, 88, 10, 84, 58, 30, 44), haul: S(42, 82, -30, 76, -28, -60, 34, 40, 36), nearly: S(12, 54, -20, 50, -18, 2, 60, 60, 58), gone: S(-46, 116, 14, 108, 26, 96, 66, 34, 44), hand: S(-44, 118, 4, 112, 0, 112, -14, 34, 10, { hd: 26 }) };
  POSE.back = S(-84, 150, 96, 128, 84, 30, -20, 62, 70, { hd: 26 });
  function mix(a, b, t) { var o = {}, i, k; for (i = 0; i < KEYS.length; i++) { k = KEYS[i]; o[k] = a[k] + (b[k] - a[k]) * t; } return o; }
  function keys(list, t) {                           // list: [time, pose]; eases from one to the next
    if (t <= list[0][0]) return list[0][1];
    for (var i = 1; i < list.length; i++) if (t < list[i][0]) return mix(list[i - 1][1], list[i][1], smooth((t - list[i - 1][0]) / (list[i][0] - list[i - 1][0])));
    return list[list.length - 1][1];
  }
  var THIGH = 0.235, SHIN = 0.235, SOLE = 0.05, SPINE = 0.345, UPPER = 0.185, FORE = 0.175;
  function joints(p) {                               // every joint as [f, u, r], from the hips, in body heights
    var J = { hip: [0, 0, 0], sho: [0, SPINE, 0] }, i, s, h, c, q, e, a, l = p.lean * D, sum = [0, 0], M = 0, I = 0, parts, split = clamp(Math.abs(p.hf0 - p.hf1) / 60, 0, 1) * 0.8;
    for (i = 0; i < 2; i++) {
      s = i ? 1 : -1; h = p['hf' + i] * D; q = h - p['kf' + i] * D; c = p.ab * D;
      var kn = J['knee' + i] = [Math.sin(h) * Math.cos(c) * THIGH, -Math.cos(h) * Math.cos(c) * THIGH, s * (0.045 + Math.sin(c) * THIGH)];
      var an = J['ank' + i] = [kn[0] + Math.sin(q) * Math.cos(c) * SHIN, kn[1] - Math.cos(q) * Math.cos(c) * SHIN, kn[2] + s * Math.sin(c) * SHIN];
      var pitch = J['pitch' + i] = lerp(l, q, Math.max(split, p.sk)) + p['w' + i] * D;                 // the ski's own angle; it follows the shin when the legs are scissored
      J['sole' + i] = [an[0] + Math.sin(pitch) * SOLE, an[1] - Math.cos(pitch) * SOLE, an[2]];
      e = p['e' + i] * D; a = p['a' + i] * D; J['sh' + i] = [0, SPINE - 0.012, s * 0.088];
      var el = J['elb' + i] = [Math.sin(e) * Math.cos(a) * UPPER, SPINE - 0.012 - Math.cos(e) * Math.cos(a) * UPPER, s * (0.088 + Math.sin(a) * UPPER)];
      e += p['k' + i] * D; a *= 0.86; J['hand' + i] = [el[0] + Math.sin(e) * Math.cos(a) * FORE, el[1] - Math.cos(e) * Math.cos(a) * FORE, el[2] + s * Math.sin(a) * FORE - s * 0.0009 * p['k' + i] * Math.cos(a)];
    }
    h = p.hd * D; J.head = [Math.sin(h) * 0.155 + 0.02, SPINE + Math.cos(h) * 0.155, 0]; J.tip = h;
    parts = [[J.sho, 0.20], [J.hip, 0.23], [J.head, 0.08]];           // mass, and a ski's own resistance to turning
    for (i = 0; i < 2; i++) parts.push([J['knee' + i], 0.085], [J['ank' + i], 0.05], [J['sole' + i], 0.06, 0.085], [J['elb' + i], 0.03], [J['hand' + i], 0.02]);
    parts.forEach(function (m) { M += m[1]; sum[0] += m[0][0] * m[1]; sum[1] += m[0][1] * m[1]; }); J.com = [sum[0] / M, sum[1] / M, 0];
    parts.forEach(function (m) { var x = m[0][0] - J.com[0], y = m[0][1] - J.com[1]; I += m[1] * (x * x + y * y + (m[2] || 0)); }); J.I = I / M;
    J.sole = [(J.sole0[0] + J.sole1[0]) / 2, (J.sole0[1] + J.sole1[1]) / 2, 0]; return J;
  }
  // a leg from the hip to where its ankle has to be (f forward, u up, in body heights): how far the hip and the knee are bent, in degrees
  function leg(f, u, th, sh) { var d = clamp(Math.hypot(f, u), 0.05, (th + sh) * 0.9999), a = Math.acos(clamp((th * th + d * d - sh * sh) / (2 * th * d), -1, 1)), b = Math.acos(clamp((sh * sh + d * d - th * th) / (2 * sh * d), -1, 1)); return [(Math.atan2(f, -u) + a) / D, (a + b) / D]; }
  function turn(phi, v) { var c = Math.cos(phi), s = Math.sin(phi); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; }        // from the body's axes to the hill's, no twist

  /* ---------- the jumps ----------
     Every flip goes backwards, as it does in the sport. What changes is what happens in each one: L laid out, arms wide, quiet; T tucked; P piked;
     F a full twist, D two (a double full), R three (a triple full: with a full either side, the Hurricane). A straight jump has a hold instead. v: speed at the lip */
  var NAME = { L: 'lay', T: 'tuck', P: 'pike', F: 'full', D: 'double full', R: 'triple full' }, TWISTS = { F: 1, D: 2, R: 3 }, TRICKS = {};
  [['daffy', 'Daffy', 0], ['eagle', 'Spread eagle', 62], ['scratch', 'Backscratcher', 0], ['kosak', 'Kosak', 48], ['tail', 'Tail grab', -34]].forEach(function (h) { TRICKS[h[0]] = { say: h[1], flips: 0, hold: h[0], v: 9.4, face: h[2] }; });
  TRICKS.heli = { say: 'Helicopter', flips: 0, hold: 'heli', v: 10.4, turns: [[0.03, 0.74, 1]] };
  [[10.4, 'T'], [11.1, 'L'], [11.6, 'F TT'], [12.4, 'LT TL'], [12.9, 'LF FL TF'], [13.3, 'FF LD DL'], [13.8, 'FD DF LTF'], [14.3, 'LFF FTF LDL'], [14.9, 'FRF DFF LRF']].forEach(function (g) {
    g[1].split(' ').forEach(function (c) {
      var n = c.length, say = c.split('').map(function (l) { return NAME[l]; }).join(', '), turns = [];
      c.split('').forEach(function (l, i) {                       // a single full is a snap and then a pause; a double fills the whole flip; the first starts straight off the ramp
        if (!TWISTS[l]) return; var last = i === n - 1, w = l === 'F' ? last ? [0.02, 0.60] : i ? [0.14, 0.78] : [0.07, 0.70] : l === 'D' ? last ? [-0.10, 0.63] : [0.05, 0.97] : [-0.03, 1.0]; turns.push([(i + w[0]) / n, (i + w[1]) / n, TWISTS[l]]);
      });
      TRICKS['b' + c] = { say: n === 1 ? { T: 'Back tuck', P: 'Back pike', L: 'Back layout', F: 'Back full' }[c] : say.charAt(0).toUpperCase() + say.slice(1), flips: n, code: c, v: g[0], turns: turns };
    });
  });
  function openAt(k) { return k.flips ? 0.42 / (k.flips - 0.28) : 0.26; }       // the opening takes the last 150 degrees, however many turns came before
  function track(k) {
    var OPEN = openAt(k), n = k.flips, L = [], i;
    if (!n) { L.push([0, POSE.reach]); if (k.turns) L.push([0.05, POSE.cue0], [0.18, POSE[k.hold]], [0.60, POSE[k.hold]]); else L.push([0.28, POSE[k.hold]], [0.58, POSE[k.hold]]); }
    else {
      L.push([0, POSE.reach]);
      for (i = 0; i < n; i++) {
        var c = k.code[i], last = i === n - 1, w = null, s, a, b; k.turns.forEach(function (q) { if (Math.abs(q[0] * n - i) < 0.3) w = q; });
        if (w) { a = Math.max(w[0] + 0.03 / n, 0.06 / n); L.push([a, POSE['cue' + i % 2]], [a + 0.15 / n, POSE.wrap], [w[1] - 0.14 / n, POSE.wrap]); if (!last) L.push([w[1] + 0.01 / n, POSE.show]); }
        else {
          s = POSE[c === 'L' ? 'lay' : c === 'T' ? 'knees' : 'pike']; a = (i + (c === 'L' ? 0.16 : 0.26)) / n; b = last ? 1 - OPEN * 0.92 : (i + (c === 'L' ? 0.88 : 0.76)) / n; L.push([a, s], [Math.max(a + 0.02, b), s]);
          if (!last && c !== 'L') L.push([(i + 0.98) / n, POSE.show]);
        }
      }
    }
    L.push([1 - OPEN * 0.62, POSE.open], [1 - OPEN * 0.30, POSE.open], [1, POSE.meet]); return L.sort(function (a, b) { return a[0] - b[0]; });
  }
  function poseAt(k, p) { if (!k.track) k.track = track(k); return keys(k.track, p); }                       // p: share of the whole turn already made
  function ramp(t) { var e = 0.16, k = 1 / (1 - e); t = clamp(t, 0, 1); return t < e ? k * t * t / (2 * e) : t > 1 - e ? 1 - k * (1 - t) * (1 - t) / (2 * e) : k * (t - e / 2); }          // starts and stops softly, steady between
  function twistAt(k, p) { var w = k.face ? k.face / 360 * smooth(p / 0.26) * (1 - smooth((p - 0.56) / 0.26)) : 0; (k.turns || []).forEach(function (q) { w += q[2] * ramp((p - q[0]) / (q[1] - q[0])); }); return w * TAU; }
  // A body cannot twist in the air without leaning out of its flip, and the faster it twists the farther it leans. From this body's own resistance to
  // turning, skis on and arms in (about 6.7 to 1), that is some 17 degrees for a quick full, 22 for a double and 32 for a triple.
  function tiltAt(k, p) { var a = 0; (k.turns || []).forEach(function (q) { var len = (q[1] - q[0]) * Math.max(1, k.flips), lean = Math.asin(Math.min(0.62, q[2] / len / 5.7)) * (k.flips ? 1 : 0.4), u = (p - q[0]) / (q[1] - q[0]); a += lean * smooth(u / 0.20) * (1 - smooth((u - 0.80) / 0.22)); }); return a; }

  /* ---------- the landing ----------
     err: the tap, in seconds early (minus) or late (plus). Early sits back; late lands stiff and is thrown forward. The flight is the same for all, live and shown again: what differs begins on the snow. */
  var GRADES = [{ id: 'perfect', say: 'Perfect landing', in: 0.04 }, { id: 'clean', say: 'Clean landing', in: 0.065 }, { id: 'good', say: 'Good landing', in: 0.08 }, { id: 'deep', say: 'Held on to it', in: 0.095 }, { id: 'hand', say: 'Hand down', in: 0.11 }, { id: 'fall', say: 'Down in the powder', in: 1e9 }];
  /* How hard it is lies in these six numbers alone. Ian, 30 December: four in ten should fall. For a thumb that is 0.03 s late as a rule and strays by 0.15 s either way, 0.11 s of room gives a little more than that. Early and late count alike.
     A tap can still be made for LATE seconds after the snow, but one that late is a fall */
  function grade(err) { if (err === null || err === undefined || err > LATE) return 5; var a = Math.abs(err), i = 0; while (a > GRADES[i].in) i++; return i; }

  function Jump(plan) {
    var self = this, k = this.trick = Object.assign({}, typeof plan.trick === 'string' ? TRICKS[plan.trick] : plan.trick), right = this.right = plan.right === undefined ? usual(plan.trick) : plan.right, v = Math.sqrt(2 * G * (LOW + STEP * right)) / Math.sin(LIP), i, n, h = 1 / 240, s, w, t;
    k.track = null; this.plan = plan; this.wait = plan.wait === undefined ? 1.3 : plan.wait; this.seed = plan.seed || 1; this.err = null; this.told = false; this.quiet = false; this.shut = false; this.h = h; this.vLip = v;
    // the run: gathering pace all the way down, and up the ramp to the speed the climb begins with
    var S0 = GATE, S1 = SLOPE, S2 = hill.foot, leave = v * rate(LOW + STEP * right), full = Math.sqrt(START * START + 2 * GATHER * (S2 - S0));
    this.brakes = false; this.run = [{ t: 0, s: S0, v: 0 }]; s = S0; t = 0;
    while (s < hill.lipS) { if (s >= S1 && !this.t1) this.t1 = t; if (s >= S2 && !this.t2) this.t2 = t; w = s < S2 ? Math.sqrt(START * START + 2 * GATHER * (s - S0)) : lerp(full, leave, smooth((s - S2) / (hill.lipS - S2))); s += w * h; t += h; this.run.push({ t: t, s: s, v: w }); }
    this.runs = t;
    // the flight: one throw, one gravity
    var p0 = poseAt(k, 0), off = joints(p0), meet = joints(POSE.meet); this.phi0 = LIP - p0.lean * D; var f = turn(this.phi0, [off.com[0] - off.sole[0], off.com[1] - off.sole[1]]);
    this.c0 = [f[0] * B, f[1] * B]; this.v0 = [v * Math.cos(LIP), v * Math.sin(LIP)]; this.phiT = k.flips * TAU - FALL - POSE.meet.lean * D;
    var g = turn(this.phiT, [meet.sole[0] - meet.com[0], meet.sole[1] - meet.com[1]]), above = function (t) { var c = self.com(t); return c[1] + g[1] * B - at(DOWN, 'x', c[0] + g[0] * B).y; }, lo = this.v0[1] / G, hi = 8;
    for (i = 0; i < 50; i++) { t = (lo + hi) / 2; if (above(t) > 0) lo = t; else hi = t; }
    this.air = lo; this.apex = this.v0[1] / G; this.high = this.com(this.apex)[1];
    // the turning: momentum is kept, so the time spent on each part of the turn goes as the body's resistance there. Tucked is quick; opened out is slow.
    // The difference is drawn larger than life (SHOW), and most of all in the opening before the snow (EASE, for one, two and three turns), so that everybody can see it coming.
    n = 400; var tab = [0], In = [], tot = 0; for (i = 0; i <= n; i++) In.push(Math.pow(joints(poseAt(k, i / n)).I / 0.12, SHOW) * (1 + EASE[k.flips] * smooth((i / n - 1 + openAt(k)) / openAt(k) / 0.55))); for (i = 1; i <= n; i++) { tot += (In[i] + In[i - 1]) / 2; tab.push(tot); }
    this.turned = tab.map(function (q) { return q / tot * self.air; }); this.L = (this.phiT - this.phi0) * (tot / n) / this.air;
    // the time it is shown in (rate, above); and true from the snow on, where the tap is measured
    var T0 = this.wait + this.runs, f; this.least = SLOWEST_ + SLOWER * ((this.seed * 0.7548776662) % 1); this.clock = [0]; t = 0;
    while (t < T0 + this.air + 14) { f = t - T0; t += h * (f < 0 || f >= this.air ? 1 : f > this.apex ? fall(f - this.apex, this.air - this.apex, this.least) : rate(G * (f - this.apex) * (f - this.apex) / 2)); this.clock.push(t); }
    // after the snow: on down the slope, then a long brake to the same place for everybody
    var c = this.com(this.air), hit = this.hit = at(DOWN, 'x', c[0] + g[0] * B), vy = this.v0[1] - G * this.air, stopS = at(DOWN, 'x', STOPX).s, br = null;
    this.vDown = -vy; w = this.vOut = this.v0[0] * Math.cos(FALL) - vy * Math.sin(FALL); s = hit.s; t = 0; this.out = [{ t: 0, s: s, v: w }];
    while (t < 12 && w > 0) { var q = at(DOWN, 's', s); if (q.a < -0.30) w += G * Math.sin(-q.a) * 0.5 * h; else { if (br === null) br = w * w / 2 / Math.max(6, stopS - s); w = Math.max(0, w - br * h); } s += w * h; t += h; this.out.push({ t: t, s: s, v: w }); }
    this.rest = t; this.touch = this.show(T0 + this.air); this.lift = this.show(T0); this.calm = this.wait + this.t1; this.over = this.touch + this.rest + 1.8; this.snow = null;
  }
  function usual(code) { for (var i = 0; i < TIERS.length; i++) if (TIERS[i][1].indexOf(code) >= 0) return Math.min(10, i ? i + 1 : 0); return 6; }        // a jump named without a number of answers, on a drawing board or in a test: as high as such a jump usually goes
  var J = Jump.prototype;
  J.time = function (shown) { var i = clamp(shown / this.h, 0, this.clock.length - 1.001), j = Math.floor(i); return lerp(this.clock[j], this.clock[j + 1], i - j); };                 // time in the jump at this moment of the show
  J.show = function (t) { var lo = 0, hi = this.clock.length - 1, m; while (hi - lo > 1) { m = (lo + hi) >> 1; if (this.clock[m] > t) hi = m; else lo = m; } return (lo + (t - this.clock[lo]) / (this.clock[hi] - this.clock[lo])) * this.h; };
  J.film = function (t) { return this.show(t); };        // a film runs by the jump's own seconds. Where that is in the show
  J.com = function (t) { return [this.c0[0] + this.v0[0] * t, this.c0[1] + this.v0[1] * t - G * t * t / 2]; };
  J.land = function (err) { this.err = err; this.told = true; this.snow = null; return grade(err); };
  // a tap while they are still high in the air is nerves, not an answer, and costs nothing; and only the first answer counts
  J.tap = function (shown) { return this.told || shown < this.touch - SOON || shown > this.touch + LATE ? null : this.land(shown - this.touch); };
  J.grade = function () { return grade(this.told ? this.err : null); };
  /* Coming to the kicker they rise out of the crouch and stand there: straight and tall, both arms up, or one up and one pointing at what is coming. Nothing moves then until the ramp throws them, and the arms go up into the take-off.
     Which of the two, the jump's own number says, so it is the same on every phone and in every replay. The more turns, the likelier both; three turns, always. t: seconds of the run */
  J.stands = function () { return (this.seed * 0.6180339887) % 1 < [0.3, 0.4, 0.6, 2][this.trick.flips] ? POSE.tall : POSE.point; };
  J.running = function (t) {
    var top = this.stands(), rise = this.t1 - 0.46, off = [[this.runs - 0.24, top], [this.runs, poseAt(this.trick, 0)]], p = t < OVER_ ? away(t + GO * BEAT) : keys([[rise, POSE.tuck], [rise + 0.46, top]].concat(off), t);
    if (t > rise && t < rise + 0.6) { var q = keys([[rise + 0.08, POSE.tuck], [rise + 0.60, top]], t); p = mix(p, p, 0); ['e0', 'e1', 'a0', 'a1', 'k0', 'k1'].forEach(function (i) { p[i] = q[i]; }); }          // the legs first, the arms a little after
    return p;
  };
  function row(tab, t) { var i = clamp(t / (tab[1].t - tab[0].t), 0, tab.length - 1.001), j = Math.floor(i), a = tab[j], b = tab[j + 1]; return { s: lerp(a.s, b.s, i - j), v: lerp(a.v, b.v, i - j) }; }
  // standing on the snow at this place along a path. A ski that carries weight lies along the snow, however the body leans over it: the ankle gives, not the snow. down: how much each ski does so
  function stood(Q, s, pose, extra, plant, down) {
    var g = at(Q, 's', s), N = joints(pose), phi = g.a - pose.lean * D + (extra || 0), o;
    if (extra || down) { pose = mix(pose, pose, 0); pose.w0 += (g.a - phi - N.pitch0) / D * (down ? down[0] : 0.9); pose.w1 += (g.a - phi - N.pitch1) / D * (down ? down[1] : 0.9); N = joints(pose); }
    o = turn(phi, plant === 0 ? N.sole0 : N.sole); if (down) { var a = turn(phi - g.a, N.sole0)[1], b = turn(phi - g.a, N.sole1)[1], c = turn(phi - g.a, N.sole)[1] - Math.min(a, b); o = [o[0] + Math.sin(g.a) * c, o[1] - Math.cos(g.a) * c]; }          // the lower of the two is the one that touches
    return { x: g.x - o[0] * B, y: g.y - o[1] * B, phi: phi, psi: 0, tilt: 0, pose: pose, J: N, ground: g };
  }

  /* ---------- ready, and gone: one push, one skate ----------
     They stand a little behind the gate until they start. Then the near ski drives them off, the body low, and on the next beat the far one skates, and by the go (wait) they have the speed the hill takes over from: START.
     Two movements and no more, and the first answers the finger at once. T: seconds since the start, whatever comes before the go (GO beats). set: 0 to 1, the knees after the first of two taps, on their own phone only.
     air: seconds since the turn began, so that the breathing knows nothing of the start */
  var BEAT = 1 / 0.36 / 5, GO = 2, FIRST = 2.3, OFF_ = 0.34, SKATE = 0.36, OVER_ = 0.46;        // FIRST: the speed after the push. How long the push lasts, and the skate. OVER_: this long after the go both skis are together again, and they are in the crouch
  function out(u) { u = clamp(u, 0, 1); return 1 - (1 - u) * (1 - u); }          // at once, and then easing off: how a push goes
  function gone(T) { var U = function (u) { return u < 0 ? 0 : u < 1 ? u * u - u * u * u / 3 : u - 1 / 3; }; return FIRST * OFF_ * U(T / OFF_) + (START - FIRST) * SKATE * U((T - BEAT) / SKATE); }          // how far that has taken them
  function away(T) { return T < 0.30 ? mix(POSE.coil, POSE.drive, out(T / 0.30)) : keys([[0.30, POSE.drive], [BEAT, POSE.gather], [BEAT + 0.32, POSE.skate], [GO * BEAT, POSE.skate], [GO * BEAT + OVER_, POSE.tuck]], T); }
  // the skis, each on its own way. o: standing on both of them, in this pose. The one that pushes stays where it was in the snow, leaves it behind them, and swings through to the front. No leg is ever quite straight: the last of a push comes out of the ankle
  function strides(o, s, T) {
    if (T <= 0 || T >= GO * BEAT + OVER_) return o; var back = [BEAT + 0.31, 0.28], long = [0.50, 0.36], pose = mix(o.pose, o.pose, 0), at_ = [], up = [], i, g, d, q, w;
    at_[1] = T < back[1] ? -gone(T) : lerp(lerp(-gone(back[1]), 0.16, smooth((T - back[1]) / long[1])), 0, smooth((T - GO * BEAT) / OVER_)); at_[0] = lerp(lerp(lerp(0, 0.20, out(T / 0.30)), -0.53, smooth((T - BEAT + 0.06) / 0.40)), 0, smooth((T - back[0]) / long[0]));
    for (i = 0; i < 2; i++) { w = clamp((T - back[i]) / long[i], 0, 1); up[i] = Math.sin(Math.PI * Math.pow(w, 0.7)) * (1 - w * 0.4); g = at(UP, 's', s + at_[i]); d = turn(-o.phi, [(g.x - o.x) / B - Math.sin(g.a) * (SOLE + 0.095 * up[i]), (g.y - o.y) / B + Math.cos(g.a) * (SOLE + 0.095 * up[i])]); w = Math.hypot(d[0], d[1]) / (THIGH + SHIN); if (w > 0.94) { w = (0.94 + 0.05 * (1 - Math.exp((0.94 - w) / 0.05))) / w; d = [d[0] * w, d[1] * w]; } q = leg(d[0], d[1], THIGH, SHIN); pose['hf' + i] = q[0]; pose['kf' + i] = q[1]; at_[i] = g.a - 0.19 * up[i]; }
    q = joints(pose); for (i = 0; i < 2; i++) pose['w' + i] += (at_[i] - o.phi - q['pitch' + i]) / D; o.pose = pose; o.J = joints(pose); return o;
  }
  J.ready = function (shown) {
    var T = shown - this.wait + GO * BEAT, breath = this.breath === undefined ? shown : this.breath, set = T > 0 ? Math.max(this.set || 0, smooth(T / 0.14)) : this.set || 0, pose = mix(POSE.ready, POSE.stand, 0.18 * (Math.sin(breath * 2.6) * 0.5 + 0.5)), s = GATE - gone(GO * BEAT) + (T > 0 ? gone(T) : 0), o;
    if (set) pose = mix(pose, T > 0 ? away(T) : POSE.coil, set); o = strides(stood(UP, s, pose), s, T); o.phase = 'wait'; o.v = 0; return o;
  };
  // where everything is, `shown` seconds into the show
  J.at = function (shown) {
    var t = this.time(shown) - this.wait, k = this.trick, o, p, r;
    if (t < 0) o = this.ready(shown);
    else if (t < this.runs) {
      r = row(this.run, t); o = strides(stood(UP, r.s, this.running(t)), r.s, t + GO * BEAT); o.phase = 'run'; o.v = r.v;
    } else if (t < this.runs + this.air) {
      t -= this.runs; var T = this.turned, lo = 0, hi = T.length - 1, m, w = this.again ? t : clamp((shown - this.lift) / (this.touch - this.lift), 0, 1) * this.air; while (hi - lo > 1) { m = (lo + hi) >> 1; if (T[m] > w) hi = m; else lo = m; }        // the turning keeps its own even time: live, that of the show; in a film (again), the jump's own
      p = (lo + (w - T[lo]) / (T[hi] - T[lo])) / (T.length - 1);
      var pose = poseAt(k, p), c = this.com(t), N = joints(pose); o = { phi: lerp(this.phi0, this.phiT, p), psi: twistAt(k, p), tilt: tiltAt(k, p), pose: pose, J: N, phase: 'air', p: p, com: c, v: Math.hypot(this.v0[0], this.v0[1] - G * t) };
      var q = turn(o.phi, N.com); o.x = c[0] - q[0] * B; o.y = c[1] - q[1] * B;
    } else o = this.after(t - this.runs - this.air);
    o.t = t; return o;
  };
  // shut: it is being shown live and the landing is still to come, so nothing about it may be seen yet.
  J.after = function (t) { return this.meet(this.truth(t), t); };
  // The flight is worked out for the steep of the hill. Whoever lands above it, on the knoll, meets a flatter slope: they give way to it in a sixth of a second, live and shown again
  J.meet = function (o, t) {
    if (t >= 0.16) return o; var f = this.gap, k = 1 - smooth(t / 0.16), c, q, g; if (!f) { c = this.com(this.air); q = turn(this.phiT, joints(POSE.meet).com); g = stood(DOWN, this.hit.s, POSE.meet, 0); f = this.phiT - g.phi; f = this.gap = [c[0] - q[0] * B - g.x, c[1] - q[1] * B - g.y, f - TAU * Math.round(f / TAU)]; }
    o.x += f[0] * k; o.y += f[1] * k; o.phi += f[2] * k; return o;
  };
  /* ---------- the landing as it is shown live ----------
     The skis meet the snow on every phone at once, but word of the tap needs a moment to go round. Until it has, everybody sees the same thing, and it is a real one: they land low, deep in the
     knees, and slide on down the hill in their own powder, and nobody can say yet whether they will stand up. When the word is there that same crouch turns into whichever of the six it was,
     without a cut and without stopping. gone: seconds since the touch. out: since the word was here, or less than 0. held: how long they had been sliding then. */
  J.since = function (g) { return slid_(g, this.least); };        // the true seconds on the snow, g seconds as shown after the touch
  J.until = function (e) { if (e <= 0) return e; var a = 0, b = e + 2, m, i; for (i = 0; i < 24; i++) { m = (a + b) / 2; if (this.since(m) < e) a = m; else b = m; } return b; };
  J.drift = function (g) { var on = Math.max(7, this.vOut * 0.52), k = 0.6, t = this.since(g), p = (this.since(g + 0.005) - t) / 0.005; return { s: on * t + (this.vOut - on) * k * (1 - Math.exp(-t / k)), v: p * (on + (this.vOut - on) * Math.exp(-t / k)) }; };        // powder slows a crouched skier, but only so far
  function begun(out) { return out + 0.2 * (1 - smooth(out / 1.4)); }          // they are down in their knees already, so the landing takes up from there
  J.lead = function (out, held) {                     // how much farther down the hill the slide has carried them than the jump's own sums say; it is given back little by little on the way to the finish
    var d = this.drift(held), r = row(this.out, 0.2), T = this.rest, u = clamp(out / T, 0, 1), a = this.hit.s + d.s - r.s, b = (d.v - r.v) * T; return a * (1 - u) * (1 - u) * (1 + 2 * u) + b * u * (1 - u) * (1 - u);
  };
  J.way = function (gone, out, held) {                // where along the hill, and how fast
    if (out < 0) { var d = this.drift(gone); return { s: this.hit.s + d.s, v: d.v }; }
    var t = begun(out), r = row(this.out, t), u = this.grade() < 5 ? 0 : Math.max(0, out), s = (u ? this.slid(t, u) : r.s) + this.lead(out, held), e = 0.02; return { s: s, v: r.v * (u ? lerp(1, SHORT, smooth((u - OVER) / 1.7)) : 1) + (this.lead(out + e, held) - this.lead(out, held)) / e };
  };
  J.crouch = function (g) { var w = Math.sin(g * 5.1 + 0.4) * smooth(g / 0.5), q = 1 - 0.16 * smooth((g - 0.2) / 0.35) * (0.6 + 0.4 * Math.cos(g * 4.3)), p = mix(POSE.meet, POSE.low, Math.sin(clamp(g / 0.20, 0, 1) * Math.PI / 2) * q); p.a0 += 9 * w; p.a1 -= 9 * w; p.e0 += 10 * w; p.e1 += 14 * w; p.hd += 4 * w; return p; };
  J.live = function (gone, out, held) {
    var way = this.way(gone, out, held), o = stood(DOWN, way.s, this.crouch(this.since(gone)), 4.5 * D * Math.sin(gone * 3.7) * smooth(gone / 0.6)), q, k, t, g, u, d, c, S; o.phase = 'out'; o.v = way.v; o.s = way.s; if (out < 0) return this.meet(o, this.since(gone));
    t = begun(out); g = this.grade(); k = smooth(out / (g > 2 ? 0.14 : 0.30)); u = out; S = this.crouch(this.since(gone)); q = g === 5 ? this.fall(t, u, this.told && this.err !== null && this.err < 0, S) : g > 2 ? this.stumble(t, u, this.err, g, S) : this.truth(t);
    S = q.s === undefined ? row(this.out, t).s : q.s; g = at(DOWN, 's', way.s); d = q.ground; c = turn(g.a - d.a, [q.x - d.x, q.y - d.y]); q.x = g.x + c[0]; q.y = g.y + c[1]; q.phi += g.a - d.a; q.ground = g; if (q.ski) { q.ski = this.stray(t, u, this.lead(out, held)); q.left = this.left(this.way(held + out - u + OFF, out - u + OFF, held).s, u, this.told && this.err !== null && this.err < 0); }
    if (k < 1) q = blend(o, q, k); q.v = way.v; q.s = way.s; return q;
  };
  /* ---------- losing it ----------
     A fall has to come from something, and nobody should know at once that it is one. So whoever held on, put a hand down or fell begins alike: a ski bites and throws them (BACK: their weight goes behind them), they haul
     themselves up out of it, arms going the other way, and for a moment, ALMOST, it looks saved. Then it is, or it is not. u: seconds since it began; from: how they stood then */
  var ALMOST = 0.42, OVER = 0.60, OFF = 0.64, SHORT = 0.88;          // OFF: when the skis let go
  J.beat = function (s, u, back, from) {
    var K = back ? BACK : FWD, bite = smooth(u / 0.10) * (1 - smooth((u - 0.16) / 0.14)), again = back ? 0 : smooth((u - ALMOST) / 0.14), pose = keys([[0, from], [0.15, K.bite], [0.31, K.haul], [ALMOST, K.nearly], [OVER, K.gone]], u);
    return stood(DOWN, s, pose, 0, null, back ? [1 - 0.35 * bite, 1 - 0.6 * bite] : [1 - 0.2 * again, 1 - 0.55 * bite - 0.4 * again]);
  };
  J.stumble = function (t, u, err, g, from) { var k = smooth((u - ALMOST) / 0.2), b = this.beat(row(this.out, t).s, Math.min(u, ALMOST), err < 0, from); if (k <= 0) { b.phase = 'out'; b.grade = g; return b; } return blend(b, this.ride(t, err, g, begun(ALMOST) - 0.10), k); };          // it was saved, but only just
  J.truth = function (t) {
    var err = this.told ? this.err : null, g = grade(err); if (err !== null && err < 0) return g === 5 ? this.fall(t, t, true) : this.ride(t, err, g); if (g === 5 && this.told) return this.fall(t, t, false);
    var held = this.ride(t, Math.min(0.05 + t, LATE), 3);                  // no tap yet, but it may still come: stiff-legged, tipping further forward all the time
    if (g === 5) return t < LATE ? held : blend(held, this.fall(t, t, false), smooth((t - LATE) / 0.18));
    return t < err ? held : blend(held, this.ride(t, err, g), smooth((t - err) / (g === 4 ? 0.30 : 0.15)));
  };
  // Staying up. The five have to be told apart in half a second, from across a room:
  // perfect: deep and silent, then both arms go up at once. Clean: down and up, tall, the arms opening low. Good: a ski comes off the snow.
  // Held on to it: sitting back, the arms going round like a mill, one up while the other is down. Hand down: just that. full: how deep; hold: how long down there; up: how long to rise; tip: degrees off balance.
  var RIDE = [{ low: 'stuck', full: 1, hold: 0.16, up: 0.42, tip: 0 }, { low: 'sink', full: 0.78, hold: 0, up: 0.70, tip: 4 }, { low: 'sink', full: 0.62, hold: 0, up: 0.80, tip: 24 }, { low: 'sag', full: 1, hold: 0.60, up: 0.70, tip: 16 }, { low: 'dab', full: 1, hold: 0.62, up: 0.6, tip: 0 }];
  J.ride = function (T, err, g, late) {              // late: they had something to save first, and only then this
    var t = Math.max(0, T - (late || 0)), back = err < 0, side = back ? -1 : 1, q = RIDE[g], r = row(this.out, T), plant = null, a, h;
    var sink = t < 0.20 ? q.full * Math.sin(t / 0.20 * Math.PI / 2) : q.full * (1 - smooth((t - 0.20 - q.hold) / q.up)), pose = mix(mix(POSE.meet, POSE.rise, smooth(t / 0.7)), mix(POSE.sink, POSE[q.low], smooth(t / 0.16)), clamp(sink, 0, 1)), tip = -side * q.tip * D * smooth(t / 0.18) * (1 - smooth((t - 0.30 - q.hold) / 0.6));
    if (g === 0) { a = smooth((t - 0.24) / 0.30) * (1 - smooth((t - this.rest + 0.9) / 0.5)); pose = mix(pose, Object.assign({}, POSE.cheer, { e0: 146, e1: 214, a0: 16, a1: 16, k0: 4, k1: 4, hd: -10 }), a * (1 - 0.3 * clamp(sink, 0, 1))); }          // up tall at once, both arms wide: nobody has to ask
    if (g === 1) { a = smooth((t - 0.26) / 0.34) * (1 - smooth((t - this.rest + 0.9) / 0.5)); pose = mix(pose, Object.assign({}, POSE.cheer, { lean: 3, e0: 58, e1: -52, a0: 20, a1: 20, k0: 4, k1: 4, hd: -6 }), a * (1 - 0.3 * clamp(sink, 0, 1))); }
    if (g === 2) { h = smooth((t - 0.06) / 0.18) * (1 - smooth((t - 0.66) / 0.34)); pose = mix(pose, POSE.lift, h); tip += Math.sin(t * 9) * 7 * D * h; }
    if (g === 3 && t < 1.55) { h = smooth(t / 0.14) * (1 - smooth((t - 1.15) / 0.4)); a = 720 * smooth((t - 0.06) / 1.45); pose = mix(pose, Object.assign({}, pose, { lean: 4, hf0: 88, hf1: 80, kf0: 92, kf1: 88, hd: -22, e0: 150, e1: -30, k0: 2, k1: 2, a0: 26, a1: 26 }), h); pose.e0 += a; pose.e1 += a; tip += (back ? -14 : 10) * D * h * (0.6 + 0.4 * Math.sin(t * 11)); }      // twice round, and home
    if (g === 4) { h = smooth(t / 0.18) * (1 - smooth((t - 0.56) / 0.42)); pose = mix(pose, (back ? BACK : FWD).hand, h); }
    t = T; var turnIn = smooth((t - this.rest + 0.75) / 0.7), joy = smooth((t - this.rest + 0.25) / 0.45), edge = Math.sin(turnIn * Math.PI) * 14; pose = mix(pose, g > 2 ? POSE.shrug : POSE.cheer, joy);
    if (joy && g < 3) { var b = Math.sin((t - this.rest) * 9) * 7 * joy; pose.e0 += b; pose.e1 -= b; } pose.hf0 += edge; pose.hf1 += edge; pose.kf0 += edge * 1.4; pose.kf1 += edge * 1.4;
    var o = stood(DOWN, r.s, pose, tip * (1 - joy), null, g === 2 ? [1, 1 - h] : [1, 1]); if (g === 2 && h > 0) { a = turn(o.phi, o.J.sole0); o.x = lerp(o.x, o.ground.x - a[0] * B, h); o.y = lerp(o.y, o.ground.y - a[1] * B, h); }       // standing on the far ski
    o.psi = turnIn * 62 * D; o.phase = 'out'; o.v = r.v; o.grade = g; o.s = r.s; return o;
  };
  function blend(a, b, k) { if (k >= 1) return b; var o = Object.assign({}, b); o.x = lerp(a.x, b.x, k); o.y = lerp(a.y, b.y, k); o.phi = lerp(a.phi, b.phi, k); o.pose = mix(a.pose, b.pose, k); o.J = joints(o.pose); return o; }
  /* the fall. Forward: the ski bites a second time, and this time they go over it, once round over hand and shoulder in a cloud of powder. Back: the feet run away from under them, they sit down in the snow, go over on
     their back with their legs in the air, and rock up again. Either way they end sitting, sliding, and wave. One ski goes on without them, the other stays standing where they lost it.
     t: since the snow; u: since it began to go wrong; from: how they stood then, live */
  J.fall = function (t, u, back, from) {
    var s = this.slid(t, u), g = at(DOWN, 's', s), start = POSE.meet, w = clamp((u - OVER) / (back ? 0.78 : 0.74), 0, 1), K = back ? BACK : FWD, st = this.beat(s, Math.min(u, OVER), back, from || start), r = row(this.out, t), o; st.phase = 'out'; st.v = r.v; st.s = s; st.grade = 5; st.u = u; st.lost = false;
    if (u > OVER) {
      var sat = smooth((u - (back ? 1.10 : 1.12)) / 0.30), up = smooth((t - this.rest * 0.8) / 0.4), T0 = K.gone.lean, rock = 9 * Math.sin((u - 1.30) * 7) * Math.exp(-(u - 1.30) * 2.6) * smooth((u - 1.26) / 0.12), fl = Math.sin((u - OVER) * 15) * 30 * (1 - sat) * smooth((u - OVER) / 0.12), pose, phi, N, low = 9, h, z = smooth((u - OVER) / 0.14);
      if (back) { pose = mix(keys([[OVER, K.gone], [0.84, POSE.back], [1.02, POSE.back], [1.34, POSE.sit]], u), POSE.wave, up); phi = g.a - keyed([[OVER, T0], [0.82, -88], [1.00, -82], [1.34, 10]], u) * D; }
      else { pose = mix(keys([[OVER, K.gone], [0.78, POSE.ball], [1.10, POSE.ball], [1.36, POSE.sit]], u), POSE.wave, up); phi = g.a - lerp(T0, 368, 1 - Math.pow(1 - w, 1.22)) * D; }
      phi -= rock * D; pose.e0 += fl; pose.e1 -= fl; pose.hf0 += fl * 0.3; pose.kf1 += fl * 0.3; pose.a1 += Math.sin((t - this.rest) * 8) * 14 * up; N = joints(pose);
      [['sole0', 0.02], ['sole1', 0.02], ['knee0', 0.05], ['knee1', 0.05], ['hip', 0.095], ['sho', 0.10], ['head', 0.085], ['hand0', 0.03], ['hand1', 0.03]].forEach(function (n) { low = Math.min(low, turn(phi - g.a, N[n[0]])[1] - n[1]); });
      h = (-low + (back ? 0 : Math.sin(clamp((u - 0.74) / 0.34, 0, 1) * Math.PI) * 0.09)) * B;
      o = { x: lerp(st.x, g.x - Math.sin(g.a) * h, z), y: lerp(st.y, g.y + Math.cos(g.a) * h, z), phi: phi, psi: sat * 24 * D, tilt: 0, pose: pose, J: N, ground: g, phase: 'out', v: r.v, s: s, grade: 5, u: u, lost: u > OFF, ski: u > OFF ? this.stray(t, u) : null, left: u > OFF ? this.left(this.slid(t - u + OFF, OFF), u, back) : null }; st = o;
    }
    return st;
  };
  function keyed(L, t) { for (var i = 1; i < L.length; i++) if (t < L[i][0]) return lerp(L[i - 1][1], L[i][1], smooth((t - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))); return L[L.length - 1][1]; }
  J.trail = function (t) { var r = row(this.out, t), g = this.grade(), u = t; if (g === 5) { var s = this.slid(t, u); return { s: s, v: r.v * lerp(1, SHORT, smooth((u - OVER) / 1.7)) }; } return r; };
  J.slid = function (t, u) { return this.hit.s + (row(this.out, t).s - this.hit.s) * lerp(1, SHORT, smooth((u - OVER) / 1.7)); };        // whoever sits down stops a little sooner: in front of the judges, not past them
  // the other ski: gone over, it stands in the snow by its tip, and trembles; sat down, it lies where it was. s: where. n: from the snow up to its end, a: which way that points
  J.left = function (s, u, back) { var g = at(DOWN, 's', s + (back ? 0.2 : 0.5)), t = Math.max(0, u - OFF); return { x: g.x, y: g.y, a: g.a + (back ? 176 : lerp(20, 72, smooth(t / 0.12)) + 7 * Math.sin(t * 26) * Math.exp(-t * 4.5)) * D, n: back ? 0.94 : 0.60 }; };
  J.stray = function (T, u, on) { var t = Math.max(0, u - OFF), r = row(this.out, T), g = at(DOWN, 's', r.s + (on || 0) + 4.6 * (1 - Math.exp(-t))); return { x: g.x, y: g.y + Math.abs(Math.sin(t * 5.2)) * 1.5 * Math.exp(-t * 1.9), a: g.a + Math.sin(t * 9) * 0.9 * Math.exp(-t * 1.6) }; };

  /* ---------- snow: every flake is thrown once and then falls, so it too is only a sum ---------- */
  J.flakes = function () {
    if (this.snow) return this.snow; var r = rng(this.seed * 7919 + 13), L = this.snow = [], i, T0 = this.wait, t, q, p;
    var add = function (t0, x, y, vx, vy, life, size, soft, z) { L.push({ t0: t0, x: x, y: y, vx: vx, vy: vy, l: life, r: size, soft: soft, z: z }); };
    for (t = 0.5; t < this.runs; t += 0.022) { q = row(this.run, t); p = at(UP, 's', q.s); var d = q.v / 16, hard = this.brakes && t > this.t1 && t < this.t2 ? 2.4 : 1; if (r() < d * hard) add(T0 + t, p.x - 0.6, p.y + 0.05, q.v * Math.cos(p.a) * 0.45 + r() * 1.4, q.v * Math.sin(p.a) * 0.45 + r() * 1.7 * d * hard, 0.35 + r() * 0.4, 0.03 + r() * 0.06, false, (r() - 0.5) * 1.6); }
    [[0.02, 0.26, 0], [BEAT, 0.30, 1]].forEach(function (k) { for (i = 0; i < 16; i++) { q = r(); p = at(UP, 's', GATE - gone(GO * BEAT) + (k[2] ? gone(k[0] + q * k[1]) - 0.35 : 0)); add(T0 - GO * BEAT + k[0] + q * k[1], p.x - 0.1 - r() * 0.3, p.y + 0.04, -0.6 - r() * 2.2, 0.7 + r() * 1.5, 0.30 + r() * 0.30, 0.03 + r() * 0.05, false, (r() - 0.5) * 0.8); } });        // what the push and the skate throw back
    for (i = 0; i < 26; i++) add(T0 + this.runs + r() * 0.05, -0.2 - r() * 0.8, -0.1 - r() * 0.9, 1.5 + r() * 4, 3 + r() * 5.5, 0.5 + r() * 0.6, 0.03 + r() * 0.06, false, (r() - 0.5) * 2);
    return L;
  };

  /* ---------- the jumps by worth: from how many answers, nine for each ---------- */
  var TIERS = [[0, ['daffy', 'eagle', 'scratch', 'kosak', 'tail']], [18, ['heli', 'bT']], [27, ['bL']], [36, ['bF', 'bTT']], [45, ['bLT', 'bTL']], [54, ['bLF', 'bFL', 'bTF']], [63, ['bFF', 'bLD', 'bDL']], [72, ['bFD', 'bDF', 'bLTF']], [81, ['bLFF', 'bFTF', 'bLDL']], [90, ['bFRF', 'bDFF', 'bLRF']]];

  /* ---------- what mattered in this jump, best first: the one list all replays are chosen from ----------
     Each is a small film, and it is the jump that cuts it. It begins on the empty place, a breath before they come into it; it ends when what they were doing is over: they have gone out of the picture, or have come to
     rest in it. So from and to are not lengths but events, worked out from this jump, this landing and this camera. Never while somebody is half out of the picture, or still in the air.
     from, to: the jump's own true seconds, without the float at the top; rate: how many of them go by in a second of watching, the same from the first picture to the last (steady); hold: how much longer the last picture, where nothing happens any more, bears to be looked at; mid: the instant that says it (0 to 1), for
     whoever asked for less motion. land: it is about the landing and not the flight. spare: how much of the breath and the rest can be left out in a turn (0.6 s). live: much as it was seen live, so it waits for the standings. rare: at most once in a round. */
  var EYE = { front: [50, -4], low: [60, -19.6, -1.1], gate: [-33, 6], over: [12, 48] }, REACH = 1.45, TALL = 2.23, BEFORE = 0.55, AFTER = 0.42;        // where the cameras stand (aerials-views.js); from the middle of the body to the tip of a ski; the tallest screen, height to width; and the breath before and after, in seconds as watched
  function middle(o) { if (o.com) return o.com; var q = turn(o.phi, o.J.com); return [o.x + q[0] * B, o.y + q[1] * B]; }
  function when(j, t, end, is) { while (t < end && !is(middle(j.at(t)))) t += 0.02; return t; }          // the first moment at which this is so
  function moments(j) {
    var g = j.grade(), k = j.trick, L = [], a = j.lift, b = j.touch, turns = 0, T = k.turns || [], top = j.show(j.wait + j.runs + j.apex), hx = j.hit.x, stop = b + j.rest, add = function (what, view, weight, come, gone, hold, more) { L.push(steady({ what: what, view: view, weight: weight, clock: function (t) { return j.film(t); }, hold: hold, mid: 0.4 }, j.time(come), j.time(gone), more)); };
    T.forEach(function (q) { turns += q[2]; });
    var front = function (c) { var q = 50 / (50 - c[0]); return (c[1] - EYE.front[1]) * q + EYE.front[1] + REACH * q; }, over = function (c) { return (c[0] - EYE.over[0]) * 58 / (EYE.over[1] - c[1]) + EYE.over[0]; }, low = function (c) { return (c[1] - EYE.low[1]) * 44 / (EYE.low[0] - c[0]); };
    // in the air. Face on: over the edge, and down out of the picture. From the gate: up the ramp, and behind it. The long lens: in at the left, past the moon, and out at the right. From far off: until they stand
    add(T.length ? 'twist' : 'shape', 'front', T.length ? 1.2 + turns * 0.7 : 1.5, a - 0.10, when(j, top, b + 2, function (c) { return front(c) < TABLE - 1.7; }), 0.5, { mid: 0.5 });
    add('leave', 'gate', 2.1, a - 0.40, when(j, top, b + 2, function (c) { return c[1] + 1.1 < -c[0] * EYE.gate[1] / 33; }), 0.5);
    add('whole', 'far', 1.2 + Math.max(0, j.high - 6.5) * 0.45, a, b + 1.2, 0.3, { live: true });
    if (j.high > 6) { var x0 = j.com(j.time(top - 1.12) - j.wait - j.runs)[0], x1 = j.com(j.time(top + 1.52) - j.wait - j.runs)[0]; add('top', 'moon', 1.9 + Math.max(0, j.high - 5) * 0.12, when(j, a, top, function (c) { return c[0] > x0 - 2 * REACH; }), when(j, top, b + 1, function (c) { return c[0] > x1 + 2 * REACH; }), 0.6, { rare: true, mid: 0.5, x0: x0, x1: x1 }); }
    // on the snow. Straight overhead: the shadow comes in to meet them, and the line they leave, which says how it went, is still there when they are not. Low on the hill: down at us, to a stop, and the arms go up; or, after a fall, a wave
    var fell = g === 5, edge = hx - 3.4 + 12.5 * TALL + REACH, come = when(j, top, b, function (c) { return over(c) > hx - 3.4 - 2 * REACH; }), out = when(j, b, stop, function (c) { return over(c) > edge; }), near = when(j, top, b, function (c) { return low(c) < low([0, 0]) + 4.5 + REACH * 44 / 60; });
    if (out < stop - 0.1) add('line', 'over', fell ? 8.6 : [3.2, 2.6, 2.8, 3.8, 3.0][g], come, out, 1.0, { land: true, mid: fell ? 0.6 : 0.5 });
    add('comes', 'low', fell ? 9.2 : [2.8, 2.3, 2.6, 2.4, 2.0][g], near, stop + (fell ? 0.7 : 0.3), 0.6, { land: true, mid: fell ? 0.97 : 0.95, spare: fell ? 0.9 : 0.6 });
    if (g === 4) { var c1 = middle(j.at(b + 1.5))[0] + 3.8 + REACH; add('hand', 'snow', 6, b - 0.6, when(j, b + 1.5, stop, function (c) { return c[0] > c1; }), 0.3, { land: true, mid: 0.45 }); }          // close, and slower: down with them and along beside them, until they are up again and riding
    return L.sort(function (x, y) { return y.weight - x.weight; });
  }
  /* The speed of a film: one, from its first picture to its last. As slow as lets the whole movement be seen in LONG seconds with a breath before and after it, never slower than SLOWEST and never faster than it was;
     only a landing, whose run is long, may go by a tenth quicker (BRISK), so that all of it is seen. slow: how slow this one may go, if not SLOWEST.
     come, gone: when the movement begins and is over, in the jump's own seconds */
  var LONG = 4.6, SLOWEST = 0.75, BRISK = 1.1;
  function steady(m, come, gone, more) { var p = m.rate = clamp((gone - come) / (LONG - BEFORE - AFTER), more && more.slow || SLOWEST, more && more.land ? BRISK : 1); m.from = come - BEFORE * p; m.to = gone + AFTER * p; m.long = (m.to - m.from) / p; return Object.assign(m, more); }
  function settled(j) { return j.rest + 0.25; }        // seconds after the landing is shown when the run is over: round, still, in front of the judges, whatever the landing was. Until then nobody looks away
  function still(x, y, pose, psi) { var N = joints(pose), phi = -pose.lean * D, o = turn(phi, N.sole); return { x: x - o[0] * B, y: y - o[1] * B, phi: phi, psi: psi * D, tilt: 0, pose: pose, J: N, ground: at(DOWN, 'x', x), phase: 'out', v: 0, stands: true }; }       // somebody just standing there
  root.AerialJump = { leg: leg, BEATS: GO, steady: steady, EYE: EYE, settled: settled, wait: 1.7, ALMOST: ALMOST, OVER: OVER, TELL: 0.70, TIERS: TIERS, SOON: SOON, moments: moments, still: still, LATE: LATE, Jump: Jump, TRICKS: TRICKS, GRADES: GRADES, POSE: POSE, hill: hill, joints: joints, mix: mix, turn: turn, B: B, G: G, grade: grade };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.AerialJump;
