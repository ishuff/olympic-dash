/* Olympics Dash, Basketball: the judges after a dunk, and the medals. Both are Diving's own, called and not copied (diving-party.js): the three at their table with the one card, the steps, the dances. Only the ground is this court, and the light comes from the left.
     V.judge(T, u, suit)      the picture for the mark. u: seconds since the judges came. The sum in the sky goes with it (Hoops.tally); V.stage() says where that has room.
     V.podium(list, t, room)  the medals, the whole picture, for every frame. list: [{ main, trim, place }], up to eight; t: seconds since they began; room: how much of the screen the standings leave free from the top, 0 to 1. V.podium(null) clears them. */
(function () {
  'use strict';
  var V = HoopVenue.prototype, Dive = DiveVenue.prototype, H_ = HoopShot, A = DiveJump, Q = Scene.kit, lerp = Q.lerp, clamp = Q.clamp, smooth = Q.smooth, poly = Q.poly, D = Math.PI / 180, LIP = 0.32, ZF = 9.42, SEAT = 0.24, STEPS = [0.35, 1.05, 1.80];        // STEPS: when the right answers stand in the sky, when the cost comes, when the card goes up: as after a dive

  // a quiet stretch of the court, with the basket out of the picture. far: where its far side lies, down the screen; s: pixels to the metre
  function court(v, s, far, seats, sun) { return function () { return { par: true, r: [0.104, 0, 1], u: [-0.21, 1, 0], d: [-1, 0, 0], s: s, cx: v.W * 0.5 + s * 11.5, gy: far + s * 1.70, low: [0.35, 0.95], seats: seats, sun: sun }; }; }
  function scene(v, x, make, t) { v.CAMS = Object.create(V.CAMS); v.CAMS.calm = make; v.stand_('calm'); v.reader = false; v.place_(x, t); }
  // Diving's view, moved so that a point of its own lies where we want it
  function look(v, s, p, to) { v.pr = v.home; v.eye = { x: 0, y: 0, s: s }; var q = Dive.at3.call(v, p[0], p[1], p[2]); v.eye.x = (q[0] - to[0]) / s; v.eye.y = (to[1] - q[1]) / s; }

  /* ---------- the mark ---------- */
  V.stage = function () { var W = this.W, H = this.H, tall = H > W, s = Math.min(W / 9, H / 10.5), y = H * (tall ? 0.70 : 0.84); return { s: s, x: (tall ? W * 0.965 : W * 0.5 + 6 * s) - 4.1 * s, y: y, left: tall ? 0.10 * W : W / 2 - 2.4 * s, sky: y - 3.75 * s }; };
  V.judge = function (T, u, suit) {
    if (this.guests) this.podium(null); var x = this.begin(), S = T.shot(0), P = this.P, c = this.stage(), s = c.s * 1.12, off = T.cards()[0] > 0, up = u - STEPS[2], self = this, o, a, w, ball, who = { main: suit && suit.main || '#d6303a', sport: true };
    scene(this, x, court(this, s, c.y - 1.05 * s, 24 * this.u, [0.34, 0.69]), u);
    // the athlete, where the dunk left them: pleased, or with their hands, or still sitting on the floor
    a = this.C; w = (c.y + 0.10 * s - a.gy) / 0.21 / s; o = { x: w, z: (this.W * (this.H > this.W ? 0.21 : 0.30) - a.cx) / s - 0.104 * w, turn: 90, phi: 0, psi: 0, hand: 0, pose: S.made ? H_.POSE.proud : S.flip ? H_.POSE.fallen : S.end === 'iron' ? H_.POSE.head : H_.POSE.hands }; o.y = S.flip ? SEAT : H_.legs(o.pose); if (S.flip) o.phi = 0.18; ball = [w + 0.5, H_.BALL, o.z + (S.flip ? 0.05 : -0.62)];
    this.marks = { say: Hoops.pts(T.mark()), on: u, up: this.reduced ? up >= 0 ? 9 : -9 : up, glad: S.made && T.right > 0 }; look(this, c.s, [4.55, LIP, 10.4], [c.x, c.y]); this.eye.stage = true; this.eye.sky = c.sky; this.gy = c.y + LIP * c.s; this.t = u;
    x.fillStyle = 'rgba(' + P.shadow + ',.24)'; poly(x, [[c.x, c.y], [c.x + 3.4 * c.s, c.y], [c.x + 3.9 * c.s, c.y + 0.62 * c.s], [c.x + 0.5 * c.s, c.y + 0.62 * c.s]]); Dive.judges.call(this, x); this.marks = null; this.eye.stage = false;
    this.onFloor(x, function (y) { self.player(y, o, who); self.ball(y, ball, 0); }); this.player(x, o, who); this.ball(x, ball, 0);
  };

  /* ---------- the medals ---------- */
  V.podium = function (list, t, room) {
    var x, L, W = this.W, H = this.H, wide, span, s, k, half, c, base, self = this; if (!list) { this.guests = this.of = null; this.party = false; return; }
    if (this.of !== list) { this.of = list; Dive.podium.call(this, list.map(function (p) { return Object.assign({}, p, { sport: true }); })); } x = this.begin(); W = this.W; H = this.H; L = this.guests.plan; this.party = t || 0; room = room || 1; wide = W > H;
    span = L.x1 - L.x0 + 0.7; s = Math.min(this.PX * (wide ? 3 : 2.2), W * (wide ? 0.58 : 1) / Math.max(span, 7), H * room * (wide ? 0.98 : 0.80) / 3.7); k = this.home.k; half = W * (wide ? 0.58 : 1) / s / 2; c = span > 2 * half ? (L.x0 + L.x1) / 2 : clamp(L.mid, L.x1 + 0.35 - half, L.x0 - 0.35 + half); base = H * room * (wide ? 0.90 : 0.82);
    scene(this, x, court(this, s, base - 1.15 * s, 24 * this.u * clamp(room * 1.35, 0.62, 1), [0.20, 0.69]), t); this.pr = this.home; this.eye = { x: c + ZF * 0.32 * k + (wide ? 0.21 * W / s : 0), y: LIP + ZF * k + (base / H - 0.5) * H / s, s: s }; this.t = t;
    // the others stand on the court to either side, and clap
    L.sit.forEach(function (q, i) { self.athlete(x, beside(self, q, i), q.p); }); this.guests(x);
  };
  function beside(v, q, i) {
    var t = v.party, P = A.POSE, o = A.mix(P.stand, P.stand, 0), up = v.reduced ? 1 : smooth((t - 1 - i * 0.13) / 0.6) * (1 - smooth((t - 6.2 - i * 0.2) / 0.8)), clap = v.reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 9 + i * 1.7), z = ZF - 0.1, N, foot, b = A.B;
    o.e0 = o.e1 = lerp(4, 44, up); o.a0 = o.a1 = lerp(10, lerp(2, 14, clap), up); o.k0 = o.k1 = lerp(8, 74, up); o.hd = -4; N = A.joints(o); foot = -Math.min(N.toe0[1], N.toe1[1], N.ank0[1], N.ank1[1]) * b + 0.05; shade(v, v.x, q.x, z); return { x: q.x + z * v.pr.r[2], y: LIP + z * v.pr.u[2] + foot, z: z, phi: 0, psi: (q.r ? 118 : 62) * D, tilt: 0, pose: o, J: N, phase: 'wait' };
  }
  function shade(v, x, px, z) { var p = v.at3(px, LIP, z), s = v.eye.s; x.fillStyle = 'rgba(' + v.P.shadow + ',.24)'; x.beginPath(); x.ellipse(p[0] + 0.34 * s, p[1] + 0.03 * s, 0.52 * s, 0.075 * s, 0.05, 0, Math.PI * 2); x.fill(); }
  // The pool has its sun at the right, and here it is at the left. So the shadows of the steps fall the other way, and the people on them are drawn in a mirror inside a mirror: everything where it was, and only the light on the other shoulder
  V.shades = function (x, L) { var v = this; x.fillStyle = 'rgba(' + this.P.shadow + ',.24)'; x.beginPath(); L.forEach(function (q) { var at = function (a, y) { return v.at3(a + y * 1.15, LIP, q[4] - y * 0.30); }; [at(q[0], q[2]), at(q[1], q[2]), at(q[1], q[3]), at(q[0], q[3])].forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); }); x.fill(); };
  V.athlete = function (x, o, who) { x.save(); x.translate(this.W, 0); x.scale(-1, 1); this.other = true; Dive.athlete.call(this, x, o, who); this.other = false; x.restore(); };
  var at3 = V.at3; V.at3 = function (a, b, c) { var p = at3.call(this, a, b, c); if (this.other && !this.on_) p[0] = this.W - p[0]; return p; };
  V.STEPS = STEPS; V.JUDGED = 3.6;        // how long the picture for the mark stands
})();
