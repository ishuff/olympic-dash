/* Olympics Dash, Diving: the tower and the dive, as sums. Nothing is drawn here.
   The summer companion of aerials-jump.js, and it answers to the same calls: a dive is worked out once from its plan (which dive, a seed),
   and with the tap that is all a phone needs to show the same dive as every other phone.
   Metres and seconds. x runs out over the water to the right, y is up, z goes away from the viewer. The edge of the platform is 0, 10; the water is y = 0. */
(function (root) {
  'use strict';
  var G = 9.81, D = Math.PI / 180, TAU = Math.PI * 2, B = 2.05, TOP = 13;      // B: a body height, as in Aerials, a little larger than life so it reads on a phone
  /* The tap. Out of the spin the hands let go and the arms swing round towards the water. When they point straight down at it, that is the moment (aim): the tap
     is what closes that line, and the water says how well: see one dive, below. Every dive comes to it alike: the arms are out for the last SWING seconds and sweep at WMEET, and the water is
     LINE seconds further on. So it is the same thing to see, and as hard, whether there were three somersaults before it or none. */
  var LATE = 0.34, SOON = 0.66, LINE = 0.80, SWING = 0.28, WMEET = 190 * D, SHORT = 15 * D, STILL = 80 * D, WORD = 1.5, DROP = 0.40, SLAP = 0.47, CLOSES = 0.14, LATER = 0.10;      // whoever is not told in time sees them go in still SHORT of their line and turning at STILL a second. WORD: how long word needs to go round (the event's veil). DROP: from then to the water. SLAP: from then until a flop lies on it
  /* How high they go says how many they had right, and nothing else does: LEAST metres above the take-off for none, and STEP more for each, up to ten. One gravity for
     all. The clock is what floats, by one rule for everybody: it slows with the climb itself, from NEAR metres a second upwards, to a share SLOW of true speed at the
     top. So the last metres of any climb look the same, second for second, whoever it is and wherever the top will be: that is the wait to see if they reach the line.
     Then they hang, and the fall gathers pace over FALL seconds. The clock is true again TRUE seconds before the moment, so the tap is as hard for everybody. */
  var LEAST = 0.45, STEP = 0.55, SLOW = 0.32, NEAR = 10.0, FALL = 0.52, TRUE = 0.70;
  function rise(right) { return LEAST + STEP * clamp(right, 0, 10); }
  function lasts(vy) { return (vy + Math.sqrt(vy * vy + 2 * G * (TOP - 0.9))) / G; }        // about how long a throw keeps them in the air
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- the body: the Aerials figure without skis. Two things are added: a back that can bend (bow) and feet that can point (toe) ----------
     hf, kf: hip and knee bent; ab: legs apart; e, a, k: arm swung forward and up, out to the side, elbow bent; hd: head forward;
     bow: the upper back curled forward (minus is arched); toe: 0 flat, 1 pointed. Degrees. 0 is the far side, 1 the near side when facing right. */
  var KEYS = ['hf0', 'hf1', 'kf0', 'kf1', 'ab', 'e0', 'e1', 'a0', 'a1', 'k0', 'k1', 'hd', 'bow', 'toe'];
  function P(hf, kf, ab, e, a, k, hd, bow, toe, more) { var p = { hf0: hf, hf1: hf, kf0: kf, kf1: kf, ab: ab, e0: e, e1: e, a0: a, a1: a, k0: k, k1: k, hd: hd, bow: bow, toe: toe }; for (var i in more) p[i] = more[i]; return p; }
  var POSE = {
    stand: P(0, 0, 1, 5, 9, 6, 2, -5, 0), breath: P(0, 0, 1, 14, 12, 8, -8, -10, 0.05), wide: P(0, 0, 1, 60, 74, 4, -4, -8, 0.10), up: P(0, 0, 1, 170, 14, 2, -4, -7, 0.30),
    crouch: P(76, 96, 1, -34, 12, 10, 6, 14, 0.10), spring: P(2, 0, 0.5, 168, 10, 2, -2, -6, 0.86),
    swan: P(-6, 0, 0.5, 124, 40, 3, -18, -17, 1, { e1: 78 }), backSwan: P(-7, 0, 0.5, 160, 40, 3, -20, -17, 1, { e1: 122 }),
    tuck: P(136, 142, 1.5, 21, 3, 84, 30, 40, 1), pike: P(141, 0, 0.5, 84, 4, 92, 22, 30, 1), toes: P(118, 0, 0.5, 122, 3, 4, 10, 24, 1),
    wrap: P(-3, 0, 0.3, 118, 4, 118, 4, -3, 1, { e0: 34, k0: 112 }), kick: P(26, 6, 0.6, 142, 30, 10, 6, 4, 1), line: P(-1, 0, 0.3, 179, -11, 0, 4, -3, 1),
    fold: P(126, 0, 0.5, 178, -2, 0, 24, 14, 0.55), hand: P(-1, 0, 0.3, 178, -1, 0, -16, -4, 1), push: P(6, 0, 0.3, 160, 6, 16, 6, 4, 1),
    nearly: P(9, 15, 1.6, 176, -8, 2, 2, -5, 0.94, { hf0: 13, kf0: 22 }),        // the line, not closed yet
    undone: P(30, 34, 3, 166, 4, 6, -4, 2, 0.8, { hf0: 38, kf0: 46 }),        // not closed at all yet: from here they can still do either
    crumple: P(98, 112, 10, 96, 44, 48, 26, 30, 0.4, { hf0: 76, kf0: 88, e0: 136, a0: 58 }),        // the line gives way
    loose: P(10, 14, 5, 160, 20, 14, -6, -8, 0.6), sprawl: P(22, 34, 13, 128, 48, 22, -20, -12, 0.3, { hf0: 2, kf1: 58, e0: 96 }), flop: P(-8, 20, 26, 128, 62, 14, -44, -20, 0.2, { kf0: 34 }), back: P(24, 26, 24, 74, 72, 16, 26, 8, 0.1),
    reach: P(48, 4, 0.5, 118, 2, 3, 4, 8, 1), over: P(34, 10, 0.6, 205, 3, 3, -30, -26, 1), dip: P(-3, 0, 0.5, 122, 2, 3, -4, -4, 1), arch: P(-6, 2, 0.5, 205, 3, 3, -30, -26, 1),
    tread: P(30, 40, 10, 66, 58, 22, -4, 0, 0.6), wave: P(30, 40, 10, 66, 58, 22, -8, 0, 0.6, { e1: 168, a1: 20, k1: 16 }), joy: P(26, 36, 10, 160, 26, 14, -12, -4, 0.6)
  };
  function mix(a, b, t) { var o = {}, i, k; for (i = 0; i < KEYS.length; i++) { k = KEYS[i]; o[k] = a[k] + (b[k] - a[k]) * t; } return o; }
  function keys(list, t) { if (t <= list[0][0]) return list[0][1]; for (var i = 1; i < list.length; i++) if (t < list[i][0]) return mix(list[i - 1][1], list[i][1], smooth((t - list[i - 1][0]) / (list[i][0] - list[i - 1][0]))); return list[list.length - 1][1]; }
  var THIGH = 0.245, SHIN = 0.24, FOOT = 0.085, WAIST = 0.165, CHEST = 0.175, UPPER = 0.175, FORE = 0.185;
  function joints(p) {                               // every joint as [f, u, r], from the hips, in body heights
    var b = p.bow * D, cb = Math.cos(b), sb = Math.sin(b), up = function (f, u, r) { return [f * cb + u * sb, WAIST - f * sb + u * cb, r]; };   // from the chest's axes to the hips'
    var J = { hip: [0, 0, 0], mid: [0, WAIST, 0], sho: up(0, CHEST, 0), bow: b }, i, s, h, c, q, e, a, sum = [0, 0, 0], M = 0, I = 0, parts;
    for (i = 0; i < 2; i++) {
      s = i ? 1 : -1; h = p['hf' + i] * D; q = h - p['kf' + i] * D; c = p.ab * D;
      var kn = J['knee' + i] = [Math.sin(h) * Math.cos(c) * THIGH, -Math.cos(h) * Math.cos(c) * THIGH, s * (0.038 + Math.sin(c) * THIGH)];
      var an = J['ank' + i] = [kn[0] + Math.sin(q) * Math.cos(c) * SHIN, kn[1] - Math.cos(q) * Math.cos(c) * SHIN, kn[2] + s * Math.sin(c) * SHIN - s * 0.012];
      var t = q + (1 - p.toe) * 92 * D; J['toe' + i] = [an[0] + Math.sin(t) * FOOT, an[1] - Math.cos(t) * FOOT, an[2]];
      e = p['e' + i] * D; a = p['a' + i] * D; J['sh' + i] = up(0, CHEST - 0.010, s * 0.080); var ex = Math.sin(e) * Math.cos(a) * UPPER, ey = CHEST - 0.010 - Math.cos(e) * Math.cos(a) * UPPER, er = s * (0.080 + Math.sin(a) * UPPER);
      J['elb' + i] = up(ex, ey, er); e += p['k' + i] * D; a *= 0.86; J['hand' + i] = up(ex + Math.sin(e) * Math.cos(a) * FORE, ey - Math.cos(e) * Math.cos(a) * FORE, er + s * Math.sin(a) * FORE - s * 0.0009 * p['k' + i] * Math.cos(a));
    }
    h = p.hd * D; J.head = up(Math.sin(h) * 0.145 + 0.012, CHEST + Math.cos(h) * 0.145, 0); J.tip = h + b;
    parts = [[J.sho, 0.20], [J.mid, 0.12], [J.hip, 0.16], [J.head, 0.08]]; for (i = 0; i < 2; i++) parts.push([J['knee' + i], 0.105], [J['ank' + i], 0.055], [J['toe' + i], 0.015], [J['elb' + i], 0.03], [J['hand' + i], 0.02]);
    parts.forEach(function (m) { M += m[1]; sum[0] += m[0][0] * m[1]; sum[1] += m[0][1] * m[1]; }); J.com = [sum[0] / M, sum[1] / M, 0];
    parts.forEach(function (m) { var x = m[0][0] - J.com[0], y = m[0][1] - J.com[1]; I += m[1] * (x * x + y * y); }); J.I = I / M;
    J.toe = [(J.toe0[0] + J.toe1[0]) / 2, (J.toe0[1] + J.toe1[1]) / 2, 0]; J.hand = [(J.hand0[0] + J.hand1[0]) / 2, (J.hand0[1] + J.hand1[1]) / 2, 0]; return J;
  }
  // the body's three axes in the world: phi turns it over, psi turns it round, tilt lays it to one side. The picture uses this too.
  function basis(o) {
    var cf = Math.cos(o.phi), sf = Math.sin(o.phi), ct = Math.cos(o.tilt || 0), st = Math.sin(o.tilt || 0), cp = Math.cos(o.psi), sp = Math.sin(o.psi), n = [-sf * st, cf * st, -ct];
    return { u: [-sf * ct, cf * ct, st], f: [cf * cp + n[0] * sp, sf * cp + n[1] * sp, n[2] * sp], r: [n[0] * cp - cf * sp, n[1] * cp - sf * sp, n[2] * cp] };
  }
  function put(b, v) { return [v[0] * b.f[0] + v[1] * b.u[0] + v[2] * b.r[0], v[0] * b.f[1] + v[1] * b.u[1] + v[2] * b.r[1], v[0] * b.f[2] + v[1] * b.u[2] + v[2] * b.r[2]]; }

  /* ---------- the dives ----------
     The number says it all, as it does at the pool: the group, the half somersaults, then the half twists; the letter is the position.
     half: half somersaults; twist: half twists; way: -1 turns out over the water, +1 back towards the tower; from: which way they face at the start.
     keys: the shape of the flight, [seconds after take-off, or before the moment (aim) when negative, pose]; spin: when the twist runs.
     The last pose is the arms out for the water: in front of them when they turn forwards (reach, dip), over their head when they turn backwards (over, arch). */
  var TRICKS = {
    '101A': { say: 'Forward dive, straight', half: 1, way: -1, from: 'water', vy: 3.0, vx: 1.15, shy: true, keys: [[0.34, 'swan'], [-0.53, 'swan'], [-0.29, 'dip']] },
    '201A': { say: 'Back dive, straight', half: 1, way: -1, from: 'tower', vy: 3.1, vx: 1.10, shy: true, keys: [[0.36, 'backSwan'], [-0.53, 'backSwan'], [-0.29, 'arch']] },
    '103B': { say: 'Forward one and a half, pike', half: 3, way: -1, from: 'water', vy: 3.6, vx: 1.10, keys: [[0.12, 'spring'], [0.38, 'toes'], [-0.55, 'toes'], [-0.29, 'reach']] },
    '5132D': { say: 'Forward one and a half, one twist', half: 3, twist: 2, way: -1, from: 'water', vy: 4.0, vx: 1.10, spin: [0.32, -0.51], keys: [[0.08, 'spring'], [0.24, 'pike'], [0.32, 'pike'], [0.48, 'wrap'], [-0.65, 'wrap'], [-0.49, 'toes'], [-0.29, 'reach']] },
    '305C': { say: 'Reverse two and a half, tuck', half: 5, way: 1, from: 'water', vy: 4.2, vx: 1.35, keys: [[0.10, 'spring'], [0.32, 'tuck'], [-0.56, 'tuck'], [-0.33, 'over']] },
    '405C': { say: 'Inward two and a half, tuck', half: 5, way: 1, from: 'tower', vy: 4.2, vx: 1.35, keys: [[0.07, 'spring'], [0.26, 'tuck'], [-0.56, 'tuck'], [-0.33, 'reach']] },
    '614B': { say: 'Armstand forward double, pike', half: 4, way: -1, from: 'hands', keys: [[0.08, 'push'], [0.28, 'pike'], [-0.49, 'pike'], [-0.27, 'reach']] },
    '407C': { say: 'Inward three and a half, tuck', half: 7, way: 1, from: 'tower', vy: 4.4, vx: 1.35, keys: [[0.07, 'spring'], [0.24, 'tuck'], [-0.56, 'tuck'], [-0.33, 'reach']] },
    '5255B': { say: 'Back two and a half, two and a half twists', half: 5, twist: 5, way: -1, from: 'tower', vy: 4.5, vx: 1.25, spin: [0.06, -0.67], keys: [[0.05, 'spring'], [0.16, 'wrap'], [-0.79, 'wrap'], [-0.63, 'pike'], [-0.51, 'pike'], [-0.27, 'reach']] }
  };
  /* ---------- the entry ----------
     err: the tap, in seconds before (minus) or after (plus) the moment the arms point at the water. It opens them out of the spin into one long line. Too soon and the
     turn runs out before they are upright; too late and it has already carried them past. With no tap they never open at all. */
  var GRADES = [{ id: 'perfect', say: 'Perfect entry', in: 0.035 }, { id: 'clean', say: 'Clean entry', in: 0.055 }, { id: 'good', say: 'Good entry', in: 0.07 }, { id: 'deep', say: 'A little splash', in: 0.08 }, { id: 'hand', say: 'A big splash', in: 0.09 }, { id: 'fall', say: 'A glorious flop', in: 1e9 }];
  function grade(err) { if (err === null || err === undefined || err > LATE) return 5; var a = even(err), i = 0; while (a > GRADES[i].in) i++; return i; }
  function even(err) { return Math.abs(err); }         // How hard it is lies in the numbers above, as in aerials-jump.js: four in ten should flop. Here the moment goes by at true speed, a thumb strays by some 0.115 s, and so there is a little less room

  function Dive(plan) {
    var self = this, k = this.trick = Object.assign({}, typeof plan.trick === 'string' ? TRICKS[plan.trick] : plan.trick), i, t, arm = k.from === 'hands';
    if (plan.right !== undefined && !arm) { t = Math.sqrt(2 * G * rise(plan.right)); k.vx *= lasts(k.vy) / lasts(t); k.vy = t; }        // higher, and down into the water at the same place
    this.quiet = this.shut = false; this.plan = plan; this.veil = LATE + (plan.veil || WORD);        // counted from when the tap can no longer be made: only then can a phone say that nobody tapped, and that word needs its time to go round as much as any other
    this.code = typeof plan.trick === 'string' ? plan.trick : ''; this.wait = plan.wait === undefined ? 1.3 : plan.wait; this.seed = plan.seed || 1; this.err = null; this.told = false; this.arm = arm; this.psi0 = k.from === 'tower' ? Math.PI : 0;
    // the start: a breath, the arms, and a push that ends at exactly the speed the flight begins with
    var A = joints(POSE.crouch), Z = joints(POSE.spring); this.h1 = Math.hypot(Z.com[0] - Z.toe[0], Z.com[1] - Z.toe[1]) * B;
    if (arm) { this.tip = 0.34; this.hs = Math.hypot(joints(POSE.hand).com[0] - joints(POSE.hand).hand[0], joints(POSE.hand).com[1] - joints(POSE.hand).hand[1]) * B; this.runs = 3.7; this.v0 = [1.30, 0.25]; }
    else { this.h0 = Math.hypot(A.com[0] - A.toe[0], A.com[1] - A.toe[1]) * B; this.tp = 2 * (this.h1 - this.h0) / k.vy; this.runs = 1.28 + this.tp; this.v0 = [k.vx, k.vy]; }
    var s = this.start(this.runs), c = this.world(s, s.J.com); this.c0 = [c[0], c[1]]; this.phi0 = s.phi; this.pose0 = s.pose;
    // the flight: one throw, one gravity, until the hands arrive
    var L = joints(POSE.line), reach = (L.hand[1] - L.com[1] + 0.03) * B, b = this.v0[1], h = this.c0[1] - reach; this.air = (b + Math.sqrt(b * b + 2 * G * h)) / G; this.apex = Math.max(0, b / G); this.high = this.com(this.apex)[1]; this.reach = reach;
    this.vDown = G * this.air - b; this.dive = Math.atan2(this.v0[0], this.vDown);                                  // they go in along their own path, a few degrees off the plumb line
    this.phiT = (arm ? -Math.PI : 0) + k.way * k.half * Math.PI + this.dive;
    var at = this.airAim = this.air - LINE, when = function (q) { return q < 0 ? at + q : q; }; this.track = [[0, this.pose0]].concat(k.keys.map(function (q) { return [when(q[0]), POSE[q[1]]]; })); if (k.spin) this.spin = k.spin.map(when);
    // the moment: the arms point straight down when the body is still this far from upright
    var M = joints(this.track[this.track.length - 1][1]), arm_ = Math.atan2(M.hand[0] - M.sho[0], M.hand[1] - M.sho[1]); this.rest_ = Math.abs(arm_) + this.dive * k.way;
    // the turning: a small body turns quickly and a long one slowly; and as they open, every dive slows, or a straight one comes over, to the one speed WMEET at which it meets the moment
    var n = this.n = 480, end = this.steady = at - SWING, total = Math.abs(this.phiT - this.phi0) - this.rest_ - WMEET * SWING, W = [], Q = [], w = 0, q = 0, h = end / n; 
    for (i = 0; i <= n; i++) { t = i * h; Q.push(smooth((t - end + 0.34) / 0.34)); W.push(joints(POSE.line).I / joints(keys(this.track, t)).I * smooth(0.3 + t / 0.2) * (1 - Q[i])); if (i) { w += (W[i] + W[i - 1]) / 2 * h; q += (Q[i] + Q[i - 1]) / 2 * h; } }
    var A_ = (total - WMEET * q) / w; t = 0; this.turned = [0]; for (i = 1; i <= n; i++) { t += (A_ * (W[i] + W[i - 1]) + WMEET * (Q[i] + Q[i - 1])) / 2 * h; this.turned.push(t); }
    // the clock: how much of the show has gone by at each moment of the flight. In at once, a long float over the top, and out of it by the time the arms come round
    var e = this.free = Math.max(0.3, at - TRUE), down = Math.max(0.12, Math.min(FALL, e - this.apex)), was = 1, now, w; this.clock = [0];
    for (i = 1; i <= 240; i++) { t = i / 240 * e; w = arm ? 0 : t < this.apex ? (1 - smooth(G * (this.apex - t) / NEAR)) * smooth(t / 0.22) : 1 - smooth((t - this.apex) / down); now = 1 / (1 - (1 - SLOW) * w); this.clock.push(this.clock[i - 1] + (was + now) / 2 * e / 240); was = now; } this.float_ = this.clock[240] - e;
    this.lift = this.wait + this.runs; this.aim = this.lift + this.airAim + this.float_; this.x1 = this.com(this.air)[0];
    // the second float: the tap can no longer be made, and word of it is on its way. The clock slows, the same for everybody, and runs again from the moment everybody knows (tells). They have DROP seconds left to the water, and in those it is seen how it ends
    this.slow = this.aim + LATE; this.tells = this.aim + this.veil; this.touch = this.tells + DROP; k = this.veil - LATE; t = gone(k + DROP, k, 0); this.pace_ = Math.max(0.04, (LINE - LATE - t) / (k + DROP - t));
    this.span = [this.airAim + LATE, this.time(this.tells) - this.lift]; this.rest = 3.4; this.over = this.touch + this.rest + 1.8; this.wet = null; for (t = DROP; this.com(this.time(this.tells + t) - this.lift)[1] > LIES && t < 1; t += 0.002); this.slap = t;
  }
  var J = Dive.prototype;
  // how much of the flight has gone by, u seconds into the second float, when it slows to a share p of true speed: IN seconds to get there, then p until `wait`, and OUT seconds back to the full
  var IN = 0.22, OUT = 0.50, LIES = 0.20;
  function eased(v) { v = clamp(v, 0, 1); return v * v * v - v * v * v * v / 2; }        // the sum of smooth, from 0 to v
  function gone(u, wait, p) { var a = Math.min(u, IN), c = Math.max(0, u - wait), d = Math.max(0, c - OUT); return p * u + (1 - p) * (a - IN * eased(a / IN) + OUT * eased(Math.min(c, OUT) / OUT) + d); }
  // from the show's seconds to the dive's own, and back. They differ only in the air, before the arms come round
  J.time = function (shown) { var s = shown - this.lift, C = this.clock, lo = 0, hi = C.length - 1, m; if (s <= 0) return shown; if (shown > this.slow) return this.lift + this.airAim + LATE + gone(shown - this.slow, this.veil - LATE, this.pace_); if (s >= C[hi]) return shown - this.float_; while (hi - lo > 1) { m = (lo + hi) >> 1; if (C[m] > s) hi = m; else lo = m; } return this.lift + (lo + (s - C[lo]) / (C[hi] - C[lo])) * this.free / (C.length - 1); };
  J.show = function (t) { var s = t - this.lift, C = this.clock, i; if (s <= 0) return t; if (s > this.airAim + LATE) { for (var lo = this.slow, hi = this.touch + 8, m; hi - lo > 1e-5;) { m = (lo + hi) / 2; if (this.time(m) < t) lo = m; else hi = m; } return hi; } if (s >= this.free) return t + this.float_; i = Math.min(C.length - 2, Math.floor(s / this.free * (C.length - 1))); return this.lift + lerp(C[i], C[i + 1], s / this.free * (C.length - 1) - i); };
  // A film runs by the dive's own true seconds: neither float is in it, and once they are on the water the two clocks go alike. t: where that is in the show; own: and back
  J.wets = function () { return this.grade() === 5 ? this.tells + this.slap : this.touch; };
  J.film = function (t) { var w = this.wets(), T = this.time(w); return t < T ? this.show(t) : w + t - T; };
  J.own = function (shown) { var w = this.wets(); return shown < w ? this.time(shown) : this.time(w) + shown - w; };
  // how far the last movement has got, out seconds after everybody knows: live by the show, in a film (again) by the fall itself. all: when it is done
  J.gets = function (out, all) { if (!this.again || out >= all) return out; var a = this.time(this.tells); return all * (this.time(this.tells + out) - a) / (this.time(this.tells + all) - a); };
  J.com = function (t) { return [this.c0[0] + this.v0[0] * t, this.c0[1] + this.v0[1] * t - G * t * t / 2]; };
  J.land = function (err) { this.err = err; this.told = true; this.wet = null; return grade(err); };
  J.tap = function (shown) { return this.told || shown < this.aim - SOON || shown > this.aim + LATE ? null : this.land(shown - this.aim); };
  J.grade = function () { return grade(this.told ? this.err : null); };
  J.flat = function () { return !this.told || this.err === null || this.err > 0 ? 'over' : 'short'; };          // the two kinds of flop: they never closed the line, or closed it far too soon
  J.says = function () { var g = this.grade(); return g < 5 ? GRADES[g].say : (this.flat() === 'over') === (this.belly() > 0) ? 'Flat on the back' : 'Belly flop'; };
  J.belly = function () { var k = this.trick, f = (k.from === 'tower' ? -1 : 1) * (k.twist && k.twist % 2 ? -1 : 1) * -k.way; return f > 0 ? 1 : -1; };        // +1: turning forwards as they arrive, so stopping short is a belly flop
  J.world = function (o, v) { var q = put(basis(o), v); return [o.x + q[0] * B, o.y + q[1] * B, q[2] * B]; };
  // balanced on the toes (or the hands) at the edge, leaning out over the water by `out`
  J.stood = function (pose, out, on) {
    var N = joints(pose), p = N[on || 'toe'], s = this.psi0 ? -1 : 1, be = Math.atan2(s * (N.com[0] - p[0]), N.com[1] - p[1]), phi = be - out; if (on === 'hand') while (phi > -0.35 * Math.PI) phi -= TAU;
    var o = { phi: phi, psi: this.psi0, tilt: 0, pose: pose, J: N, x: 0, y: 0 }, q = this.world(o, p); o.x = (on === 'hand' ? -0.16 : -0.05) - q[0]; o.y = TOP + 0.03 - q[1]; return o;
  };
  J.start = function (t) {                           // t: since the start of the start
    var o, r = this.runs, self = this;
    if (this.arm) {                                  // the legs float up, a long still moment, and then they let themselves fall
      var tau = r - t; o = this.stood(keys([[0, POSE.fold], [1.45, POSE.hand], [r - 0.12, POSE.hand], [r, mix(POSE.hand, POSE.push, 0.35)]], t), this.tip * Math.exp(-2.75 * tau) + 0.012 * Math.sin(t * 2.3) * smooth(t - 1) * smooth(tau - 0.6), 'hand'); o.phase = 'run'; return o;
    }
    var out = function (tau) { var T = 0.34, a = self.trick.vx / self.h1; return a * Math.pow(Math.max(0, T - tau), 2) / 2 / T; }(r - t), push = t - (r - this.tp), pose;
    if (push < 0) pose = keys([[0, POSE.breath], [0.36, POSE.wide], [0.72, POSE.up], [0.88, POSE.up], [r - this.tp, POSE.crouch]], t);
    else { var h = this.h1 - this.trick.vy * (r - t) + this.trick.vy / this.tp * (r - t) * (r - t) / 2, lo = 0, hi = 1, m, N; for (var i = 0; i < 14; i++) { m = (lo + hi) / 2; N = joints(mix(POSE.crouch, POSE.spring, m)); if (Math.hypot(N.com[0] - N.toe[0], N.com[1] - N.toe[1]) * B < h) lo = m; else hi = m; } pose = mix(POSE.crouch, POSE.spring, m); }
    o = this.stood(pose, out); o.phase = 'run'; return o;
  };
  // the turning, up to the moment when the arms point at the water
  J.turnAt = function (t) { var i = clamp(t / this.steady, 0, 1) * this.n, j = Math.min(this.n - 1, Math.floor(i)); return this.phi0 + this.trick.way * (t >= this.steady ? this.turned[this.n] + WMEET * (t - this.steady) : lerp(this.turned[j], this.turned[j + 1], i - j)); };
  function ramp(t) { var e = 0.22, k = 1 / (1 - e); t = clamp(t, 0, 1); return t < e ? k * t * t / (2 * e) : t > 1 - e ? 1 - k * (1 - t) * (1 - t) / (2 * e) : k * (t - e / 2); }

  /* ---------- ready, and step, step, go ----------
     As on the snow (aerials-jump.js: ready, set, air). Forward dives: a step up to the edge, and the other foot beside it. Whoever has their back to the water takes the same two backwards, and shorter, until their heels are over it. An armstand has no feet to step with: it breathes twice */
  // the first step answers the finger, the second comes on the next beat; and then they stand at the edge, quite still, until the go. That is where word of the start has time to go round
  var BEAT = 1 / 0.36 / 5, BEATS = 4, GLIDE = 0.42; function step(T) { return clamp(T / GLIDE, 0, 1); }
  J.ready = function (shown) {
    var t = shown - this.wait, near = smooth((t + 0.5) / 0.5), breath = this.breath === undefined ? shown : this.breath, set = Math.max(this.set || 0, smooth(shown / 0.2)), T = t + BEATS * BEAT, u = [step(T), step(T - BEAT)], w = [smooth(u[0]), smooth(u[1])], half = (w[0] + w[1]) / 2, far = this.psi0 ? 0.42 : 0.74, i, o, pose, hip, an, off, q, dip = 0, push = 0, b;
    if (this.arm) { o = this.stood(mix(POSE.fold, POSE.hand, 0.04 * (Math.sin(u[0] * Math.PI) + Math.sin(u[1] * Math.PI))), 0, 'hand'); o.phase = 'wait'; o.t = t; return o; }
    pose = mix(POSE.stand, POSE.breath, lerp(0.35 + 0.35 * Math.sin(breath * 1.7), 1, near)); if (set) pose = mix(pose, POSE.crouch, 0.24 * set * (1 - w[0])); o = this.stood(pose, 0); o.phase = 'wait'; o.t = t; hip = [o.x - far * (1 - half), o.y];
    if (half > 0 && half < 1) {
      b = basis(o); for (i = 0; i < 2; i++) { an = this.world(o, o.J['ank' + i]); q = Math.hypot(an[0] - o.x, an[1] - o.y); off = Math.abs(far * (w[i] - half) + an[0] - o.x); dip = Math.max(dip, Math.sqrt(Math.max(0, q * q - (an[0] - o.x) * (an[0] - o.x))) - Math.sqrt(Math.max(0, q * q - off * off))); push += Math.sin(u[i] * Math.PI) * (i ? -1 : 1); } hip[1] -= dip; pose = mix(pose, pose, 0);
      for (i = 0; i < 2; i++) { an = this.world(o, o.J['ank' + i]); off = [(an[0] - far * (1 - w[i]) - hip[0]) / B, (an[1] + 0.11 * Math.sin(u[i] * Math.PI) - hip[1]) / B]; q = AerialJump.leg(off[0] * b.f[0] + off[1] * b.f[1], off[0] * b.u[0] + off[1] * b.u[1], THIGH, SHIN); pose['hf' + i] = q[0]; pose['kf' + i] = q[1]; }
      q = this.psi0 ? 15 : 26; pose.e0 -= q * push; pose.e1 += q * push; o.pose = pose; o.J = joints(pose);
    }
    o.x = hip[0]; o.y = hip[1]; return o;
  };
  // where everything is, `shown` seconds into the show
  J.at = function (shown) {
    var t = shown - this.wait, o, k = this.trick, g = this.grade();
    if (t < 0) return this.ready(shown);
    if (t < this.runs) { o = this.start(t); o.t = t; return o; }
    t = this.time(shown) - this.lift; if (!this.shut && shown > this.tells) o = this.ends(shown - this.tells); else o = shown < this.touch ? this.fly(t) : this.after(shown - this.touch, -1); o.t = t; if (o.grade === undefined) o.grade = g; return o;
  };
  J.hang = function (c, phi, psi, tilt, pose) { var N = joints(pose), o = { x: 0, y: 0, phi: phi, psi: psi, tilt: tilt || 0, pose: pose, J: N }, q = this.world(o, N.com); o.x = c[0] - q[0]; o.y = c[1] - q[1]; o.com = [c[0], c[1]]; return o; };
  /* ---------- one dive ----------
     What everybody watches is what is shown again, to the last joint. Word of a tap needs a moment to go round, so for that long the dive cannot know how it will end: it is the same for all six entries, and it looks it.
     That moment is spent in the air. The arms are on the water, the legs still hang behind them, and the clock floats, as it does over the top. Then everybody knows, the clock runs again, and in the last metres the body
     does what it will do: the legs come up and the line closes, as well as the tap was good; or it gives way, folds, turns on over and lies down flat. One movement, and the water only answers it.
     A phone that still has no word then can promise nothing. There they go in as they are, the water closes, and it keeps its answer until the word comes. */
  J.flight = function (t) {
    var k = this.trick, pose = keys(this.track, t), phi = this.turnAt(t), psi = this.psi0, tilt = 0, S = this.spin, ta = this.airAim, T = this.air - ta;
    if (S) { psi += ramp((t - S[0]) / (S[1] - S[0])) * k.twist * Math.PI; tilt = 9 * D * smooth((t - S[0]) / 0.2) * smooth((S[1] - t) / 0.2); }
    if (t > ta) {        // a long body turns slowly: from the speed it had to the one it still has at the touch. The arms stay on the water; the legs come up only halfway, and wait
      var u = clamp((t - ta) / T, 0, 1), from = this.turnAt(ta), to = this.phiT - k.way * SHORT, q = smooth(u / 0.5), was = pose, r = smooth((u - 0.76) / 0.24); phi = ease(from, to, k.way * WMEET * T, k.way * STILL * T, u); pose = mix(mix(was, POSE.undone, q), POSE.nearly, r);
      u = clamp((t - this.span[0]) / (this.span[1] - this.span[0]), 0, 1); r = Math.sin(u * TAU) * Math.sin(u * Math.PI); pose.hf0 += 15 * r; pose.hf1 -= 13 * r; pose.kf0 += 10 * r; pose.kf1 -= 8 * r;        // and while they wait the legs feel for the line
    }
    return { c: this.com(t), phi: phi, psi: psi, tilt: tilt, pose: pose };
  };
  function ease(a, b, va, vb, u) { var w = 1 - u; return a * w * w * (1 + 2 * u) + b * u * u * (3 - 2 * u) + va * u * w * w - vb * u * u * w; }        // from a to b, setting out at va and arriving at vb
  J.fly = function (t) { var q = this.flight(t), o = this.hang(q.c, q.phi, q.psi, q.tilt, q.pose); o.phase = 'air'; o.p = t / this.air; o.v = Math.hypot(this.v0[0], this.v0[1] - G * t); return o; };
  // Going in, the same for all: t seconds since the hands arrived. The turn runs on under water, and nobody sees where it ends
  J.under = function (t) { var k = this.trick; return { c: [this.x1 + this.v0[0] * 0.3 * (1 - Math.exp(-t * 3)), this.reach - this.vDown / 2.6 * (1 - Math.exp(-2.6 * t))], phi: this.phiT + k.way * (STILL * 0.45 * (1 - Math.exp(-t / 0.45)) - SHORT), psi: this.psi0 + (k.twist || 0) * Math.PI, tilt: 0, pose: POSE.nearly }; };
  // How it ends, seen in the air: out seconds after everybody knows
  J.ends = function (out) {
    var g = this.grade(), k = this.trick, a = this.flight(this.time(this.tells) - this.lift), t = this.time(this.tells + out) - this.lift, over = this.flat() === 'over', wet = out - DROP, w, q, o, u, off, pose, end; if (g === 5) return this.flop(out, a);
    if (out > 2.05) return this.float(out, g);
    // the line closes: all the way, or short of it, or a little beyond, as the tap was early or late. What is not closed shows in the knees, too
    w = smooth(this.gets(out, DROP) / (DROP * 0.92)); off = [0, 3, 7, 13, 21][g] * (this.err > 0 ? 1 : -1); end = this.phiT + k.way * off * D; pose = mix(a.pose, mix(POSE.line, POSE.undone, [0, 0.06, 0.16, 0.36, 0.66][g]), w); q = this.flight(Math.min(t, this.air));
    if (wet > 0) { u = this.under(Math.min(wet, 1.9)); q = u; } o = this.hang(q.c, lerp(a.phi, end, w), q.psi, wet > 0 ? 0 : q.tilt, pose); o.phase = wet > 0 ? 'out' : 'air'; o.grade = g; o.p = 1; return o;
  };
  // It never closes: the body gives way, and a small body turns quickly, so it carries them on over (or, opened far too soon, lets them drop back the way they came), and down flat. a: how they were when it was known; none: this phone heard too late, they are under already, and the slap itself brings them back
  J.flop = function (out, a) {
    var k = this.trick, over = this.flat() === 'over', end = this.phiT + k.way * (over ? 92 : -91) * D, slap = a ? this.slap : LATER, w = clamp((a ? this.gets(out, slap) : out) / slap, 0, 1), t = out - slap, v = smooth((out - 1.35) / 0.95), star = this.belly() > 0 === !over ? POSE.flop : POSE.back, c, y, o, pose, f = this.float(out, 5), psi = this.psi0 + (k.twist || 0) * Math.PI;
    if (v >= 1) o = f;
    else if (!a && t < 0) { c = this.under(Math.min(1.9, 0.6 + out)); o = this.hang(c.c, c.phi, c.psi, 0, c.pose); }
    else {
      if (t < 0) { c = this.com(this.time(this.tells + out) - this.lift); y = c[1]; } else { c = [this.x1, 0]; y = LIES * Math.exp(-t * 6) + Math.exp(-t * 1.8) * Math.sin(t * 7) * -0.16; }
      pose = a ? mix(mix(a.pose, POSE.crumple, smooth(w / 0.55)), star, smooth((w - 0.45) / 0.55)) : star; o = this.hang([c[0] + 0.35 * (1 - Math.exp(-Math.max(0, t) * 3)), y], a ? lerp(a.phi, end, Math.pow(w, 1.35)) : end, psi, 0, pose); o.floats = t > 0 ? 1 : 0;
      // they never go under: from flat on the water they let the legs sink and are upright, there where they lie
      if (v > 0) { o = this.hang([lerp(o.com[0], f.com[0], v), lerp(o.com[1], f.com[1], v)], lerp(end, Math.round(end / TAU) * TAU, v), lerp(psi, f.psi + Math.round((psi - f.psi) / TAU) * TAU, v), 0, mix(pose, f.pose, v)); o.floats = 1 - v; o.up = v > 0.5; }
    }
    if (v < 1) o.phase = t < 0 && a ? 'air' : 'out'; o.grade = 5; o.lost = t > 0; if (o.lost) o.cap = [this.x1 + 0.75 + 0.55 * (1 - Math.exp(-t * 1.6)), Math.max(0, 1.25 * Math.sin(clamp(t / 0.62, 0, 1) * Math.PI)), -0.9 * (1 - Math.exp(-t * 2)), TAU * smooth(t / 0.72)]; return o;
  };
  // On a phone that had no word in time. t: seconds since the touch; out: since the word came, or less than 0
  J.after = function (t, out) {
    var g = this.grade(), q, o; if (out >= 0 && g === 5) return this.flop(out, null); if (out > 2.05) return this.float(out, g);
    q = this.under(Math.min(t, 1.9)); o = this.hang(q.c, q.phi, q.psi, q.tilt, q.pose); o.phase = 'out'; if (out >= 0) o.grade = g; return o;
  };
  // gone: seconds since the touch. out: since the word was here, or less than 0
  J.live = function (gone, out) { var o = out > gone ? this.ends(out) : this.after(gone, out); o.t = this.air + gone; return o; };
  J.float = function (t, g) {                        // back up into the morning: head and shoulders, and a wave
    var u = t - (g === 5 ? 2.0 : 2.05), r = g === 5 ? 1 : smooth(u / 0.55), hi = smooth((u - 0.45) / 0.5), pose = mix(POSE.tread, g < 2 ? POSE.joy : POSE.wave, hi), w = Math.sin(u * 5.2) * 13 * hi * (1 - 0.6 * smooth((u - 2.4) / 1)); pose.a1 += w; if (g < 2) pose.a0 -= w; pose.hf0 += Math.sin(u * 4) * 12; pose.hf1 -= Math.sin(u * 4) * 12;
    var o = this.hang([this.up()[0], lerp(-1.75, -0.40, r) + 0.045 * Math.sin(u * 2.1) * r], 0, (g === 5 ? 62 : 48) * D, 0, pose); o.phase = 'out'; o.up = true; o.grade = g; o.lost = g === 5; return o;
  };
  J.up = function () { return [this.x1 + 0.65, 0]; };   // where they come up

  /* ---------- the water: what goes up, and when ----------
     First a small crown where the hands go in. Then, as the hole closes behind them, CLOSES later, the water's answer to the entry, bigger the rougher it was. Whoever lands flat gets one great sheet, and no crown before it.
     On a phone that had no word in time the crown is the same for all six, and the answer waits: held, seconds after the touch.
     Each: t0 when (seconds of the show, the wait included), x, z where; H how high the sheet goes, r how wide it starts, go how fast it widens, lean how far it leans out, n points along its edge;
     jet, w: the tongue in the middle, how high and how thick; d: drops; k: its own chance; g: which grade it belongs to. */
  var ANSWER = [{ H: 0, r: 0.10, go: 0.2, lean: 0.2, n: 7, jet: 0.34, w: 0.07, d: 2 }, { H: 0.28, r: 0.16, go: 0.35, lean: 0.35, n: 7, jet: 0.62, w: 0.10, d: 6 }, { H: 0.62, r: 0.24, go: 0.5, lean: 0.40, n: 9, jet: 1.05, w: 0.14, d: 14 },
    { H: 1.05, r: 0.36, go: 0.7, lean: 0.42, n: 11, jet: 1.65, w: 0.20, d: 30 }, { H: 1.55, r: 0.55, go: 0.95, lean: 0.46, n: 13, jet: 2.2, w: 0.28, d: 54 }, { H: 1.30, r: 1.05, go: 1.7, lean: 0.95, n: 15, jet: 0, w: 0, d: 90, flat: true }];
  J.splashes = function (held) {        // held: null while nobody may know yet; undefined if it was known in the air; or how long this phone waited after the touch
    var g = this.grade(), key = held === null ? 'wait' : [held === undefined ? 'air' : held, g].join(), L, T = this.touch, x = this.x1 + 0.04, seed = this.seed * 131, flop = g === 5 && held !== null;
    if (this.sprayKey === key) return this.spray; this.sprayKey = key; L = this.spray = []; this.up_ = held > 0 ? T + held : this.tells;
    function add(t0, g, more) { var a = Object.assign({ t0: t0, x: x, z: 0, k: seed + L.length * 700, g: g }, ANSWER[g], more); a.crown = a.H > 0.05; L.push(a); }
    if (!flop || held > 0) add(T, 1, { H: 0.62, r: 0.17, go: 0.62, lean: 0.55, n: 8, jet: 0, w: 0, d: 9, first: true }); if (held === null) return L; if (!flop) { add(held > 0 ? T + held : T + CLOSES, g); return L; }
    T = held > 0 ? T + held : this.tells + this.slap; add(T, 5, { x: x + 0.10 }); add(T + 0.05, 5, { x: x + 0.10, H: 0.55, r: 1.5, go: 2.6, lean: 1.5, n: 17, d: 20 }); return L;
  };
  function ringAt(q, u) { return (q.r0 || 0) + q.c * u * (1 - 0.018 * u); }
  function fade(q, u) { return u < 0 || u > q.l ? 0 : smooth(u / 0.18) * Math.pow(1 - u / q.l, 1.25); }
  /* ---------- for the shared event: the dives by worth, 0 to 90, and what is worth seeing again, best first ----------
     A moment: from, to: the dive's own true seconds, without its floats; rate: how many of them go by in a second of watching, the same from the first picture to the last (steady, aerials-jump.js); mid: the instant that must not be lost if it is trimmed (0 to 1); view: the place to stand (DiveVenue.VIEWS); say: its few words. */
  var TIERS = [[0, ['101A', '201A']], [30, ['103B']], [47, ['5132D']], [56, ['305C', '405C']], [74, ['407C']], [90, ['5255B']]];
  function moments(j) {
    var g = j.grade(), k = j.trick, a = j.lift, b = j.touch, L = [], n = k.half / 2, flop = g === 5, TALL = 2.23;
    var r = rng(j.seed * 53 + 11), ease = r(), some = function () { return r() * 0.9; };      // an ordinary dive has nothing that must be shown, so the choice is left a little to chance: the same chance on every phone
    function from() { var a = arguments; return a[Math.floor(rng(j.seed * 31 + L.length * 7 + 5)() * a.length)]; }       // where two places show a moment equally well, the dive itself decides, so every phone sees the same
    function when(t, end, is) { while (t < end && !is(j.com(t - a)[1])) t += 0.02; return t; }
    // Each a small film, cut by the dive itself, as on the snow (aerials-jump.js): from a breath before they do anything, until it is done and they are out of the picture, or the water has given them back.
    // come, gone: when it begins and when it is over; hold: how much longer the last picture bears to be looked at; land: it is about the entry; live: much as it was seen live, so it waits for the standings
    function add(what, view, weight, come, gone, hold, more) { L.push(AerialJump.steady({ what: what, view: view, weight: weight, clock: function (t) { return j.film(t); }, hold: hold, mid: 0.4 }, come, gone, more)); }
    var wet = j.own(j.wets()), known = wet - 0.4; b = j.own(b);
    var top = a + j.apex, above = Math.max(TOP + 4.2, j.high + 1.35), out = function (more) { var foot = above - Math.max(7.4 * TALL, above - TOP + more) - 1.0; return when(top, b, function (y) { return y < foot; }); };        // when the last of them has left the picture beside the platform, on the tallest screen
    if (j.spin) { var v = from('board', 'board', 'high'); add('twist', v, 1.6 + k.twist * 0.5 + some(), a - 0.25, out(v === 'high' ? 3.2 : 4.6), 0.4); } else { v = from('high', 'high', 'board'); add('shape', v, 1.6 + n * 0.3 + some(), a - 0.25, out(v === 'high' ? 3.2 : 4.6), 0.4); }
    add('leave', 'above', 2.3 + some(), a - 0.1, b + 1.6, 0.6, { live: true });
    // the line down, and the ring; over before anybody comes up again
    add('open', 'front', [ease < 0.65 ? 3.7 : 3.3, 2.2 + some(), 2.2 + some(), 2.4, 2.4, 1][g], when(top, j.own(j.aim), function (y) { return y < TOP - 0.9; }), b + 1.15, 0.35, { land: true, slow: 0.6 });        // it is short, and the finest thing to see slowly
    add('whole', 'far', 1.7, a, b + 1.6, 0.4, { live: true }); add(flop ? 'flop' : 'water', 'water', flop ? 8 : [3.4, 1.6, 1.5, 3.2, 4][g], known - 0.3, known + 2.9, 0.6, { live: true, land: true, mid: 0.25 });
    // from overhead: the slap, the ring, the swimmer, and the cap beside them; or only rings, and somebody coming up in the middle of them
    if (flop) add('flat', 'above', 9, known - 0.1, known + 2.75, 0.8, { land: true, mid: 0.42 }); else add('rings', 'above', [ease < 0.65 ? 2.8 : 3.7, 2.2 + some(), 2.2 + some(), 3.1, 4.8][g], known - 0.1, known + 2.7, 0.8, { land: true, mid: 0.42 });
    return L.sort(function (x, y) { return y.weight - x.weight; });
  }
  function settled() { return 3.05; }        // seconds after the water has answered when it is over: they are up, they have their breath back, and one arm is in the air. The same for every entry
  root.DiveJump = { BEATS: BEATS, TELL: 0.50, TIERS: TIERS, rise: rise, CEIL: TOP + 1.25 + rise(10) + 0.95, settled: settled, wait: 2.3, SOON: SOON, LINE: LINE, DROP: DROP, SLAP: SLAP, even: even, moments: moments, LATE: LATE, Jump: Dive, TRICKS: TRICKS, GRADES: GRADES, POSE: POSE, joints: joints, mix: mix, basis: basis, put: put, B: B, G: G, TOP: TOP, grade: grade, ringAt: ringAt, fade: fade };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.DiveJump;
