/* Olympics Dash, Diving: the tower and the dive, as sums. Nothing is drawn here.
   The summer companion of aerials-jump.js, and it answers to the same calls: a dive is worked out once from its plan (which dive, a seed),
   and with the tap that is all a phone needs to show the same dive as every other phone.
   Metres and seconds. x runs out over the water to the right, y is up, z goes away from the viewer. The edge of the platform is 0, 10; the water is y = 0. */
(function (root) {
  'use strict';
  var G = 9.81, D = Math.PI / 180, TAU = Math.PI * 2, B = 2.05, TOP = 13;      // B: a body height, as in Aerials, a little larger than life so it reads on a phone
  /* The tap. Out of the spin the hands let go and the arms swing round towards the water. When they point straight down at it, that is the moment (aim): the tap
     sends the legs up into line behind them. Every dive comes to it alike: the arms are out for the last SWING seconds and sweep at WMEET, and the water is
     LINE seconds further on. So it is the same thing to see, and as hard, whether there were three somersaults before it or none. */
  var LATE = 0.34, SOON = 0.66, QUIET = 0.1, LINE = 0.62, SWING = 0.28, WMEET = 190 * D, OVER = 76 * D, FLAT = 0.10;      // with no line: how far past upright they are at the first touch, and how soon after it they lie on the water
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
  var GRADES = [{ id: 'perfect', say: 'Perfect entry', in: 0.085 }, { id: 'clean', say: 'Clean entry', in: 0.16 }, { id: 'good', say: 'Good entry', in: 0.26 }, { id: 'deep', say: 'A little splash', in: 0.38 }, { id: 'hand', say: 'A big splash', in: 0.56 }, { id: 'fall', say: 'A glorious flop', in: 1e9 }];
  function grade(err) { if (err === null || err === undefined || err > LATE) return 5; var a = even(err), i = 0; while (a > GRADES[i].in) i++; return i; }
  function even(err) { return err > 0.085 ? 0.085 + (err - 0.085) * 0.475 / (LATE - 0.085) : Math.abs(err); }         // late has less room than early, so it counts for more
  function off(err) { return 68 * D * Math.max(0, even(err) - 0.055); }                 // how far from upright the body goes in

  function Dive(plan) {
    var self = this, k = this.trick = Object.assign({}, typeof plan.trick === 'string' ? TRICKS[plan.trick] : plan.trick), i, t, arm = k.from === 'hands';
    if (plan.right !== undefined && !arm) { t = Math.sqrt(2 * G * rise(plan.right)); k.vx *= lasts(k.vy) / lasts(t); k.vy = t; }        // higher, and down into the water at the same place
    this.quiet = this.shut = false; this.heard = 0; this.plan = plan; this.code = typeof plan.trick === 'string' ? plan.trick : ''; this.wait = plan.wait === undefined ? 1.3 : plan.wait; this.seed = plan.seed || 1; this.err = null; this.told = false; this.arm = arm; this.psi0 = k.from === 'tower' ? Math.PI : 0;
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
    this.lift = this.wait + this.runs; this.touch = this.lift + this.air + this.float_; this.rest = 3.4; this.over = this.touch + this.rest + 1.8; this.aim = this.lift + this.airAim + this.float_; this.wet = null; this.x1 = this.com(this.air)[0];
  }
  var J = Dive.prototype;
  // from the show's seconds to the dive's own, and back. They differ only in the air, before the arms come round
  J.time = function (shown) { var s = shown - this.lift, C = this.clock, lo = 0, hi = C.length - 1, m; if (s <= 0) return shown; if (s >= C[hi]) return shown - this.float_; while (hi - lo > 1) { m = (lo + hi) >> 1; if (C[m] > s) hi = m; else lo = m; } return this.lift + (lo + (s - C[lo]) / (C[hi] - C[lo])) * this.free / (C.length - 1); };
  J.show = function (t) { var s = t - this.lift, C = this.clock, i; if (s <= 0) return t; if (s >= this.free) return t + this.float_; i = Math.min(C.length - 2, Math.floor(s / this.free * (C.length - 1))); return this.lift + lerp(C[i], C[i + 1], s / this.free * (C.length - 1) - i); };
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
  // the turning if nobody taps: up to the moment as planned, and on at the same speed; and when it is too late to open, over onto their back or their front
  J.turnAt = function (t) {
    var k = this.trick, e = this.steady, i, j; if (t >= e) { var gone = this.airAim + LATE, T = this.air - gone, u = clamp((t - gone) / T, 0, 1); return this.phi0 + k.way * (this.turned[this.n] + WMEET * (t - e) + (OVER + this.rest_ - WMEET * LINE) * u * u); }
    i = clamp(t / e, 0, 1) * this.n; j = Math.min(this.n - 1, Math.floor(i)); return this.phi0 + k.way * lerp(this.turned[j], this.turned[j + 1], i - j);
  };
  function ramp(t) { var e = 0.22, k = 1 / (1 - e); t = clamp(t, 0, 1); return t < e ? k * t * t / (2 * e) : t > 1 - e ? 1 - k * (1 - t) * (1 - t) / (2 * e) : k * (t - e / 2); }

  // where everything is, `shown` seconds into the show
  J.at = function (shown) {
    var t = shown - this.wait, o, k = this.trick, g = this.grade();
    if (t < 0) { o = this.arm ? this.stood(POSE.fold, 0, 'hand') : this.stood(mix(POSE.stand, POSE.breath, 0.35 + 0.35 * Math.sin(shown * 1.7) + 0.3 * smooth((t + 0.5) / 0.5)), 0); o.phase = 'wait'; o.t = t; return o; }
    if (t < this.runs) { o = this.start(t); o.t = t; return o; }
    t = this.time(shown) - this.lift; if (t < this.air) o = this.fly(t); else o = this.after(t - this.air); o.t = t; if (!o.grade) o.grade = g; return o;
  };
  J.hang = function (c, phi, psi, tilt, pose) { var N = joints(pose), o = { x: 0, y: 0, phi: phi, psi: psi, tilt: tilt || 0, pose: pose, J: N }, q = this.world(o, N.com); o.x = c[0] - q[0]; o.y = c[1] - q[1]; o.com = [c[0], c[1]]; return o; };
  // the same dive with and without the news of the tap. quiet: it is somebody else's, and no word has come; they open cleanly and plainly, which nearly any entry can still
  // turn into. heard: when word did come, in seconds after the hands met the water (0: in time, as it nearly always is). shut: do not show yet how it went
  J.body = function (t) {
    var self = this, of = function (e) { return t < self.air ? self.fall(t, e) : self.wash(t - self.air, e); }, e = this.told ? this.err : null, h = this.heard, u, a, b, i;
    if (this.shut || !this.told && this.quiet) return of(QUIET); if (!this.told || !h) return of(e); u = smooth((t - this.air - h) / 0.35); if (u >= 1) return of(e); a = of(QUIET); if (u <= 0) return a;
    b = of(e); a.c = a.c.map(function (v, i) { return lerp(v, b.c[i], u); }); a.phi = lerp(a.phi, b.phi, u); a.pose = mix(a.pose, b.pose, u); a.floats = b.floats && u > 0.5; return a;
  };
  // in the air. err: the tap; null: none
  J.fall = function (t, err) {
    var k = this.trick, pose = keys(this.track, t), phi = this.turnAt(t), psi = this.psi0, tilt = 0, S = this.spin, ta = err === null ? 1e9 : this.airAim + err;
    if (S) { psi += ramp((t - S[0]) / (S[1] - S[0])) * k.twist * Math.PI; tilt = 9 * D * smooth((t - S[0]) / 0.2) * smooth((S[1] - t) / 0.2); }
    if (t > ta) { // opening: a long body turns slowly, so what is left of the turn runs out by itself, from the speed it had. The arms stay on the water while the legs come up behind them
      var g = grade(err), from = this.turnAt(ta), to = this.phiT + k.way * (err < 0 ? -1 : 1) * (g === 5 ? 86 * D : off(err)), left = (to - from) * k.way, w = (this.turnAt(ta + 1e-3) - this.turnAt(ta - 1e-3)) / 2e-3 * k.way, T = this.air - ta, u = (t - ta) / T, s = w * T / left, f = s > 1 ? Math.pow(1 - u, s) : 1 - u * s - (1 - s) * u * u;
      phi = to - k.way * left * f; var q = smooth((t - ta) / 0.24), was = pose, arm; pose = keys(this.track, Math.min(t, ta + 0.1)); arm = Math.abs(err) < 0.2 ? Math.max(1 - f, smooth((t - ta) / T)) : q; pose = mix(pose, this.shape(g, err), q); if (arm !== q) { var A = keys(this.track, ta), Z = this.shape(g, err); ['e', 'a', 'k'].forEach(function (n) { [0, 1].forEach(function (i) { pose[n + i] = lerp(A[n + i], Z[n + i], arm); }); }); }
    }
    else if (t > this.airAim + LATE) pose = mix(pose, this.shape(5, 1), smooth((t - this.airAim - LATE) / (this.air - this.airAim - LATE)));      // too late now: arms and legs go looking for something to hold
    return { c: this.com(t), phi: phi, psi: psi, tilt: tilt, pose: pose };
  };
  J.fly = function (t) { var q = this.body(t), o = this.hang(q.c, q.phi, q.psi, q.tilt, q.pose); o.phase = 'air'; o.p = t / this.air; o.v = Math.hypot(this.v0[0], this.v0[1] - G * t); return o; };
  J.shape = function (g, err) { return g === 5 ? this.belly() > 0 === (err < 0) ? POSE.flop : POSE.back : g < 2 ? POSE.line : g === 2 ? mix(POSE.line, POSE.loose, 0.45) : g === 3 ? POSE.loose : POSE.sprawl; };
  // going in. t: since the hands arrived
  J.wash = function (t, e) {
    var g = grade(e), k = this.trick, late = e === null || e > 0, psi = this.psi0 + (k.twist || 0) * Math.PI, vx = this.v0[0];
    if (g < 5) return { c: [this.x1 + vx * 0.3 * (1 - Math.exp(-t * 3)), this.reach - this.vDown / 2.6 * (1 - Math.exp(-2.6 * t)), 0], phi: this.phiT + k.way * (late ? 1 : -1) * off(e) * (1 + 0.35 * smooth(t / 0.2)), psi: psi, tilt: 0, pose: this.shape(g, e) };
    var T0 = FLAT, y = Math.max(0.02, this.reach - this.vDown * t), dn = smooth((t - 1.15) / 0.75), up = smooth((t - 2.0) / 0.6), at = this.turnAt(this.air);
    var phi = late ? lerp(at, this.phiT + k.way * 92 * D, clamp(t / FLAT, 0, 1)) : this.phiT - k.way * lerp(86, 91, clamp(t / FLAT, 0, 1)) * D, bob = t > T0 ? Math.exp(-(t - T0) * 1.8) * Math.sin((t - T0) * 7) * -0.16 : 0;
    if (t > 0.3) y = lerp(y, 0.0, smooth((t - 0.3) / 0.2)); var star = this.shape(5, late ? 1 : -1);
    return t < 1.2 ? { c: [this.x1 + vx * Math.min(t, 0.3), y + bob, 0], phi: phi, psi: psi, tilt: 0, pose: star, floats: t > T0 } : { c: [this.x1 + 0.35, y + bob - 1.25 * dn * (1 - up), 0], phi: phi, psi: psi, tilt: 0, pose: star, floats: up === 0 && dn < 0.4 };
  };
  // The live entry: they go in as everybody saw, and stay under until the water has answered. A flop, and only a flop, the water throws back up at once, flat as a plate
  J.live = function (gone, out) {
    var self = this, h = this.heard, g = this.told || !this.quiet ? this.grade() : 1, t = out < 0 ? -1 : g === 5 && h > 0.1 ? out - h : out, o, f = FLAT + 0.02;
    function under() { var was = self.shut, o; self.shut = true; o = self.at(self.touch + Math.min(gone, 1.9)); self.shut = was; o.cap = null; return o; }        // the cap stays out of it until then: it would tell
    if (t < 0 || g < 5 && out < 2.05) return under(); this.heard = 0; o = this.at(this.touch + (g < 5 ? out : lerp(t + f, out, smooth((t - 1.2) / 0.6)))); this.heard = h;
    if (g === 5 && t < 0.2) { t = 0.95 * (1 - smooth(t / 0.18)); o.y -= t; o.com = [o.com[0], o.com[1] - t]; o.cap = null; } return o;
  };
  J.after = function (t) {
    var g = this.grade(), flop = g === 5 && !(this.quiet && !this.told), q, o, T0 = FLAT; if (this.quiet && !this.told) g = grade(QUIET);
    if (t > (flop ? 2.0 : 2.05)) o = this.float(t, g); else { q = this.body(this.air + t); o = this.hang(q.c, q.phi, q.psi, q.tilt, q.pose); o.phase = 'out'; o.floats = flop && !!q.floats; o.grade = g; }
    if (flop) { o.lost = t > T0; if (o.lost) o.cap = [this.x1 + 0.75 + 0.55 * (1 - Math.exp(-(t - T0) * 1.6)), Math.max(0, 1.25 * Math.sin(clamp((t - T0) / 0.62, 0, 1) * Math.PI)), -0.9 * (1 - Math.exp(-(t - T0) * 2)), TAU * smooth((t - T0) / 0.72)]; } return o;
  };
  J.float = function (t, g) {                        // back up into the morning: head and shoulders, and a wave
    var u = t - (g === 5 ? 2.0 : 2.05), r = smooth(u / 0.55), hi = smooth((u - 0.45) / 0.5), pose = mix(POSE.tread, g < 2 ? POSE.joy : POSE.wave, hi), w = Math.sin(u * 5.2) * 13 * hi * (1 - 0.6 * smooth((u - 2.4) / 1)); pose.a1 += w; if (g < 2) pose.a0 -= w; pose.hf0 += Math.sin(u * 4) * 12; pose.hf1 -= Math.sin(u * 4) * 12;
    var o = this.hang([this.up()[0], lerp(-1.75, -0.40, r) + 0.045 * Math.sin(u * 2.1) * r], 0, (g === 5 ? 62 : 48) * D, 0, pose); o.phase = 'out'; o.up = true; o.grade = g; o.lost = g === 5; return o;
  };
  J.up = function () { return [this.x1 + 0.65, 0]; };   // where they come up

  /* ---------- the water: what goes up, and when ----------
     First a small crown where the hands go in. Then, as the hole closes behind them, the water's answer, and that is what the grades are told by. Live, the crown is the same for all six, and the answer waits until
     word of the tap has gone round: held, seconds after the touch. Seen again, the two follow one another as they do in a pool, and a flop has no crown at all, only the slap.
     Each: t0 when (seconds of the show, the wait included), x, z where; H how high the sheet goes, r how wide it starts, go how fast it widens, lean how far it leans out, n points along its edge;
     jet, w: the tongue in the middle, how high and how thick; d: drops; k: its own chance; g: which grade it belongs to. */
  var ANSWER = [{ H: 0, r: 0.10, go: 0.2, lean: 0.2, n: 7, jet: 0.34, w: 0.07, d: 2 }, { H: 0.28, r: 0.16, go: 0.35, lean: 0.35, n: 7, jet: 0.62, w: 0.10, d: 6 }, { H: 0.62, r: 0.24, go: 0.5, lean: 0.40, n: 9, jet: 1.05, w: 0.14, d: 14 },
    { H: 1.05, r: 0.36, go: 0.7, lean: 0.42, n: 11, jet: 1.65, w: 0.20, d: 30 }, { H: 1.55, r: 0.55, go: 0.95, lean: 0.46, n: 13, jet: 2.2, w: 0.28, d: 54 }, { H: 1.30, r: 1.05, go: 1.7, lean: 0.95, n: 15, jet: 0, w: 0, d: 90, flat: true }], CLOSES = 0.27;
  J.splashes = function (held) {        // held: undefined for a jump seen again; less than 0 while everybody waits
    var g = this.told || !this.quiet ? this.grade() : 1, key = held === undefined ? 'again' + g : held < 0 ? 'wait' : [held, g, this.heard].join(), L, T = this.touch, x = this.x1 + 0.04, seed = this.seed * 131;
    if (this.sprayKey === key) return this.spray; this.sprayKey = key; L = this.spray = [];
    function add(t0, g, more) { var a = Object.assign({ t0: t0, x: x, z: 0, k: seed + L.length * 700, g: g }, ANSWER[g], more); a.crown = a.H > 0.05; L.push(a); }
    function flop(t) { add(t, 5, { x: x + 0.25 }); add(t + 0.05, 5, { x: x + 0.25, H: 0.55, r: 1.5, go: 2.6, lean: 1.5, n: 17, d: 20 }); }
    var small = { H: 0.62, r: 0.17, go: 0.62, lean: 0.55, n: 8, jet: 0, w: 0, d: 9, first: true };
    if (held === undefined) { if (g < 5) { small.H *= [0.72, 0.86, 1, 1.3, 1.6][g]; small.r *= [0.9, 1, 1.1, 1.4, 1.8][g]; add(T, g, small); add(T + CLOSES, g); } else flop(T + FLAT); return L; }
    add(T, 1, small); if (held < 0) return L; var late = this.heard > 0.1 ? this.heard : 0; if (late) add(T + held, 1); if (late && g < 2) return L; if (g === 5) flop(T + held + late); else add(T + held + late, g); return L;
  };
  function ringAt(q, u) { return (q.r0 || 0) + q.c * u * (1 - 0.018 * u); }
  function fade(q, u) { return u < 0 || u > q.l ? 0 : smooth(u / 0.18) * Math.pow(1 - u / q.l, 1.25); }
  /* ---------- for the shared event: the dives by worth, 0 to 90, and what is worth seeing again, best first ----------
     A moment: from, to: seconds of the show; rate: how fast it is played; mid: the instant that must not be lost if it is trimmed (0 to 1); view: the place to stand (DiveVenue.VIEWS); say: its few words. */
  var TIERS = [[0, ['101A', '201A']], [30, ['103B']], [47, ['5132D']], [56, ['305C', '405C']], [74, ['407C']], [90, ['5255B']]];
  function moments(j) {
    var g = j.grade(), k = j.trick, a = j.lift, b = j.touch, T = b - a, S = j.spin && j.spin.map(function (q) { return j.show(a + q) - a; }), L = [], n = k.half / 2, flop = g === 5;
    var r = rng(j.seed * 53 + 11), ease = r(), some = function () { return r() * 0.9; };      // an ordinary dive has nothing that must be shown, so the choice is left a little to chance: the same chance on every phone
    function from() { var a = arguments; return a[Math.floor(rng(j.seed * 31 + L.length * 7 + 5)() * a.length)]; }       // where two places show a moment equally well, the dive itself decides, so every phone sees the same
    if (S) L.push({ what: 'twist', view: from('board', 'board', 'high'), say: 'The twists', from: a + S[0] - 0.15, to: a + S[1] + 0.12, rate: 0.85, mid: 0.5, weight: 1.4 + k.twist * 0.5 + some() });
    else L.push({ what: 'shape', view: from('high', 'high', 'board'), say: 'In the air', from: a + 0.05, to: a + T * 0.62, rate: 0.9, mid: 0.5, weight: 1.2 + n * 0.3 + some() });
    L.push({ what: 'leave', view: from('above', 'board'), say: 'Off the board', from: a - 0.55, to: j.show(a + j.apex) + 0.35, rate: 0.85, mid: 0.4, weight: 1.6 + some() });
    var enters = j.show(a + j.apex); while (enters < j.aim && j.com(j.time(enters) - a)[1] > TOP - 0.9) enters += 0.02;      // when they come into that picture
    L.push({ what: 'open', view: 'front', say: 'The line down', from: enters, to: b + 0.45, rate: 0.7, mid: 0.55, weight: [ease < 0.65 ? 3.7 : 3.3, 1.7 + some(), 1.7 + some(), 2.4, 2.4, 1][g] });
    L.push({ what: 'whole', view: 'far', say: 'The whole dive', from: a - 0.35, to: b + 0.7, rate: 0.95, mid: 0.6, weight: 1.7 });
    if (flop) L.push({ what: 'flop', view: 'water', say: 'The arrival', from: b - 0.36, to: b + 1.5, rate: 0.75, mid: 0.42, weight: 9 }, { what: 'flat', view: 'above', say: 'From overhead', from: b - 0.4, to: b + 1.7, rate: 0.8, mid: 0.35, weight: 8.5 }, { what: 'hat', view: 'above', say: 'The cap', from: b + j.rest * 0.62, to: b + j.rest * 0.62 + 2.1, rate: 0.9, mid: 0.5, weight: 2 });
    else L.push({ what: 'water', view: 'water', say: 'The water', from: b - 0.32, to: b + 0.95, rate: 0.75, mid: 0.4, weight: [3.4, 1.6, 1.5, 3.2, 5][g] }, { what: 'rings', view: 'above', say: 'The rings', from: b - 0.30, to: b + 2.0, rate: 0.95, mid: 0.4, weight: [ease < 0.65 ? 2.6 : 3.7, 1.4 + some(), 1.2 + some(), 1.1, 1][g] }, { what: 'splash', view: 'above', say: 'The splash', from: b - 0.35, to: b + 1.4, rate: 0.8, mid: 0.35, weight: [0, 0, 0, 3.1, 4.8][g] });
    L.forEach(function (m) { m.long = (m.to - m.from) / m.rate; }); return L.sort(function (x, y) { return y.weight - x.weight; });
  }
  // the pauses of the programme that are the pool's own: a diver is under for two seconds and more, and nobody should miss them coming up: the number waits a breath, and then they come up beside it
  function pace(P) { P.coast = 1.1; return P; }
  root.DiveJump = { TIERS: TIERS, seen: 'water', rise: rise, CEIL: TOP + 1.25 + rise(10) + 0.95, pace: pace, SOON: SOON, QUIET: QUIET, LINE: LINE, FLAT: FLAT, even: even, moments: moments, LATE: LATE, Jump: Dive, TRICKS: TRICKS, GRADES: GRADES, POSE: POSE, joints: joints, mix: mix, basis: basis, put: put, B: B, G: G, TOP: TOP, grade: grade, ringAt: ringAt, fade: fade };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.DiveJump;
