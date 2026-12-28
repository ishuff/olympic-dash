/* Olympics Dash, Diving: the judges' cards and the medals.
   The event uses the same names as on the snow:
     V.marks   { say: the mark as written, on: seconds the judges have been in the picture, up: seconds since the card began to rise, or less than 0, glad: a perfect entry }, or null.
     V.stage() the picture for it: the three judges, the diver in the water in front of them, and room above for the sum.
     V.podium(list, t)   list: [{ main, trim, place }]. Places 1 to 3 stand on the steps, several on one if they tied. Anybody after that sits on the edge of the pool with
               their feet in the water, so the whole group can be passed. Sets V.party and V.guests. V.podium(null) clears them.
     V.party   seconds since the medals began, set by the event on every frame.
     V.guests  what is drawn for them, or null. A replay takes marks, party and guests away while it plays and puts them back.
     V.empty('end', u)   with the medals on: u is how far down the screen the standings leave room for the ground. The picture stands a little higher than that, to keep some water in it.
   The steps are the tower's poured concrete, one low piece at the water's edge, and the people on them are drawn twice, as everything here is: once standing, once in the still water. */
(function () {
  'use strict';
  var V = DiveVenue.prototype, A = DiveJump, Q = Scene.kit, lerp = Q.lerp, clamp = Q.clamp, smooth = Q.smooth, poly = Q.poly, CREAM = Q.CREAM, TAU = Math.PI * 2, D = Math.PI / 180, LIP = 0.32, B = A.B;
  var DEEP = '#0e526c', INK = '#15243f', TIN = { 1: ['#efb93f', '#ffe3a0'], 2: ['#b4c0cb', '#eef3f6'], 3: ['#c07a45', '#eab98c'] };
  var TALL = { 1: 0.92, 2: 0.60, 3: 0.38 }, ZF = 9.42, DEPTH = 1.25, ZS = 9.02, APART = 0.98, SEAT = 0.92;      // the steps, how deep they are, and where people sit; how far apart people stand and sit
  var judges = V.judges, shine = V.shine, coping = V.coping, shades = V.shades, draw = V.draw, empty = V.empty, cheering = V.cheering;
  function mix(a, b, t) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), c = function (s) { return Math.round(lerp((p >> s) & 255, (q >> s) & 255, t)); }; return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); }
  function there(v) { return v.pr.id[0] === 's' && v.pr.k > 0.1 && !v.nobody; }        // only where the far side of the pool is in the picture

  /* ---------- the card ----------
     One for the three of them. The one in the middle lifts it from behind the table; for a perfect entry the other two put their arms up. */
  function card(v, x, m) {             // m: in the water, where it is only a pale shape
    var M = v.marks, s = v.eye.s, i, k, up = v.reduced ? M.up >= 0 ? 1 : 0 : smooth(M.up / 0.5), joy = M.glad ? v.reduced ? up : smooth((M.up - 0.35) / 0.45) : 0, p = v.at3(4.55, m ? -LIP : LIP, 10.4), px = 1.70 * s, w = 2.7 * s, h = 1.75 * s, y = lerp(-0.1, -2.62, up) * s, bend = function (k) { return v.reduced ? 0 : Math.sin(k * 0.8 + v.t * 1.6) * 0.03 * s; };
    x.save(); x.translate(p[0], p[1]); x.lineCap = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = CREAM;
    if (m) { x.globalAlpha = 0.20 * (v.reduced ? 1 : smooth(M.on)); x.fillStyle = v.P.tree; x.fillRect(0, 0, 3.4 * s, 0.84 * s); if (up) { x.globalAlpha = 0.30 * up; x.fillStyle = CREAM; x.beginPath(); for (k = 0; k <= 14; k++) x.lineTo(px + w / 2 + bend(k), -y - h / 2 + h * k / 14); for (k = 14; k >= 0; k--) x.lineTo(px - w / 2 + bend(k), -y - h / 2 + h * k / 14); x.fill(); } x.restore(); return; }
    x.beginPath(); x.rect(-2 * s, -9 * s, 9 * s, 8.1 * s); x.clip();        // everything comes up from behind the table
    if (joy) for (i = 0; i < 3; i += 2) { var q = (0.60 + i * 1.10) * s, wave = v.reduced ? 0 : Math.sin(v.t * 6 + i) * 0.04 * joy; x.lineWidth = 0.14 * s; [-1, 1].forEach(function (k) { var hx = q + k * (0.42 + wave) * s, hy = lerp(-1.0, -2.16, joy) * s; x.beginPath(); x.moveTo(q + k * 0.19 * s, -1.08 * s); x.quadraticCurveTo(q + k * 0.46 * s, lerp(-1.0, -1.45, joy) * s, hx, hy); x.stroke(); x.fillStyle = HAND[i]; x.beginPath(); x.arc(hx, hy, 0.085 * s, 0, TAU); x.fill(); }); }
    if (up) {
      x.lineWidth = 0.13 * s; [-1, 1].forEach(function (k) { x.beginPath(); x.moveTo(px + k * 0.19 * s, -1.08 * s); x.quadraticCurveTo(px + k * 0.44 * s, lerp(-1.0, -1.35, up) * s, px + k * 0.55 * s, y + h / 2); x.stroke(); });
      x.fillStyle = '#fffdf9'; x.fillRect(px - w / 2, y - h / 2, w, h); x.fillStyle = mix('#fffdf9', v.P.far[0], 0.32); x.fillRect(px - w / 2, y + h / 2 - 0.05 * s, w, 0.05 * s);
      x.fillStyle = INK; x.font = '600 ' + (1.42 * s).toFixed(1) + 'px Jost, sans-serif'; x.fillText(M.say, px, y + 0.09 * s); x.fillStyle = HAND[1]; [-1, 1].forEach(function (k) { x.beginPath(); x.ellipse(px + k * 0.55 * s, y + h / 2 - 0.02 * s, 0.085 * s, 0.07 * s, 0, 0, TAU); x.fill(); });
    } x.restore();
  }
  var EVENING = { sunrise: '#1d3f63', noon: '#154a75' };       // the deeper sky behind the sum (V.deepen, from the snow), and the city and the crowd stand in it too; the judges do not
  var HAND = ['#e2b394', '#9a6748', '#c98f6c'];
  // the picture for the mark. left: where the sum begins (upright, over the city, clear of the card), sky: down to where it has room, both in pixels
  V.stage = function () {
    var W = this.W, H = this.H, tall = H > W, s = Math.min(W / 9.0, H / 10.5), y = 0.92 + (tall ? 0.10 : 0.16) * H / s, k = this.home, x = (tall ? 8.75 : 6.3 + 0.5 * W / s) - W / s / 2, a = 4.55 + 10.4 * k.r[2], up = LIP + 10.4 * k.u[2];
    return { view: 'live', stage: true, x: x, y: y, s: s, left: tall ? 0.10 * W : W / 2 + (a - x) * s, sky: H / 2 - (up + 3.55 - y) * s };
  };
  // while the guests are there the top of the sky is a little deeper, so that the two buttons can be seen when a pale vault or platform stands behind them
  V.draw = function (t, who, view, eye, on) {
    var o = draw.call(this, t, who, view, eye, on), x = this.x, deep = 92, g; if (this.guests && there(this)) { g = x.createLinearGradient(0, 0, 0, deep); g.addColorStop(0, Q.rgba(this.P.sky[0], 0.86)); g.addColorStop(0.5, Q.rgba(this.P.sky[0], 0.56)); g.addColorStop(1, Q.rgba(this.P.sky[0], 0)); x.fillStyle = g; x.fillRect(0, 0, this.W, deep); }
    return o;
  };

  /* ---------- the medals ---------- */
  // who stands where. Second on the left, then first, then third; the others along the edge, to either side in turn
  function plan(list) {
    var L = { st: [], sit: [], x0: 0, x1: 0 }, w = 0, rest = list.filter(function (p) { return p.place > 3; }), left = Math.floor(rest.length / 2), right = rest.length - left, mid = 0, at;
    [2, 1, 3].forEach(function (pl) { var who = list.filter(function (p) { return p.place === pl; }), a = 1.75 + (who.length - 1) * APART; if (!who.length) return; L.st.push({ pl: pl, who: who, a: w, b: w + a, h: TALL[pl] }); if (pl === 1) mid = w + a / 2; w += a; });
    L.x0 = -0.75 - left * SEAT; L.x1 = w + 0.75 + right * SEAT; at = Math.max(2.35 - mid, -1.35 - L.x0);
    L.st.forEach(function (q) { q.a += at; q.b += at; }); rest.forEach(function (p, i) { var k = i >> 1, r = i % 2 === 0; L.sit.push({ p: p, r: r, x: r ? at + w + 1.05 + k * SEAT : at - 1.05 - k * SEAT }); }); L.x0 += at; L.x1 += at; L.mid = mid + at; return L;
  }
  V.podium = function (list) {
    var self = this, L; this.party = !!list; this.guests = null; if (!list) return; L = plan(list); this.guests = function (x) { steps(self, x, L); }; this.guests.plan = L;
  };
  V.empty = function (what, u) {
    var L = this.guests && this.guests.plan; if (what !== 'end' || !this.party || !L) return empty.call(this, what, u);
    var wide = this.W > this.H, room = this.W * (wide ? 0.58 : 1), span = L.x1 - L.x0 + 0.7, s = Math.min(this.PX * (wide ? 3 : 2.2), room / Math.max(span, 7.0), this.H * u * (wide ? 0.98 : 0.80) / 3.7), k = this.home.k, half = room / s / 2, c = span > 2 * half ? (L.x0 + L.x1) / 2 : clamp(L.mid, L.x1 + 0.35 - half, L.x0 - 0.35 + half);
    return { view: 'live', x: c + ZF * 0.32 * k + (wide ? 0.21 * this.W / s : 0), y: LIP + ZF * k + (u * (wide ? 0.98 : 0.80) - 0.5) * this.H / s, s: s };
  };
  V.cheering = function (t) { if (!this.party) return cheering.call(this, t); var p = now(this); return this.reduced ? 0 : 0.8 * smooth((p - 0.7) / 0.8) * (1 - smooth((p - 4.2) / 2.6)); };      // the stand is glad for a while, and then it is a quiet evening again

  function now(v) { return v.party === true ? 0 : v.party; }
  function rise(t, a, b, c, d) { return smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c))); }
  // where a person is, for the diver's own drawing, which knows nothing of depth: moved along and up by what the depth is worth in the picture
  function body(v, wx, wy, z, pose, deg) { var N = A.joints(pose), foot = pose.hf0 < 40 ? -Math.min(N.toe0[1], N.toe1[1], N.ank0[1], N.ank1[1]) * B + 0.05 : 0.13; return { x: wx + z * v.pr.r[2], y: wy + z * v.pr.u[2] + foot, z: z, phi: 0, psi: deg * D, tilt: 0, pose: pose, J: N, phase: 'wait' }; }
  function person(v, L, q, i) {         // on the steps: at rest, and quietly pleased about it
    var t = v.reduced ? 3 : now(v), P = A.POSE, pose = A.mix(P.stand, P.stand, 0), wx = (q.a + q.b) / 2 + (i - (q.who.length - 1) / 2) * APART, breath = v.reduced ? 0 : Math.sin(t * 1.5 + wx * 2), side = wx < L.mid - 0.2 ? 1 : wx > L.mid + 0.2 ? -1 : 0, k, hand, late = i * 0.25 + (q.pl === 3 ? 0.5 : 0);
    pose.a0 = pose.a1 = 13 + breath * 0.8; pose.k0 = pose.k1 = 12; pose.ab = 3; pose.bow = -5 - breath; pose.hd = -2;
    if (q.pl === 1) { k = rise(t, 0.9 + late, 2.1 + late, 5.0, 6.8); hand = i % 2 ? 0 : 1; pose['e' + hand] = lerp(5, 158, k); pose['a' + hand] = lerp(13, 24, k); pose['k' + hand] = 12 + (v.reduced ? 0 : Math.sin(t * 2.6) * 7 * k); pose.hd = lerp(-2, -10, k); }
    else { k = rise(t, 1.5 + late, 2.5 + late, 5.6, 7.0); hand = side > 0 ? 0 : 1; pose['e' + hand] = lerp(5, 30, k); pose['a' + hand] = lerp(13, 3, k); pose['k' + hand] = lerp(12, 116, k); pose.hd = lerp(-2, 20, k); }      // a hand to the medal, and a look at it
    return body(v, wx, LIP + q.h, ZF + DEPTH * 0.5, pose, 90 - (side ? side * 16 : 6));
  }
  function medal(v, x, o, pl, i) {
    var s = v.eye.s, b = A.basis(o), J = o.J, at = function (f, u, r) { var w = A.put(b, [f, u, r]); return v.at3(o.x + w[0] * B, o.y + w[1] * B, w[2] * B); }, sh = J.sho, c = at(0.085, lerp(J.mid[1], sh[1], 0.34), 0), a = at(sh[0] + 0.045, sh[1] + 0.036, -0.045), d = at(sh[0] + 0.045, sh[1] + 0.036, 0.045), r = 0.135 * s, t = v.reduced ? 9 : now(v), g = rise(t, 1.1 + i * 0.35, 1.5 + i * 0.35, 1.6 + i * 0.35, 2.4 + i * 0.35);
    x.strokeStyle = DEEP; x.lineWidth = 0.055 * s; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(c[0], c[1] - r * 0.7); x.lineTo(d[0], d[1]); x.stroke();
    x.fillStyle = TIN[pl][0]; x.beginPath(); x.arc(c[0], c[1], r, 0, TAU); x.fill(); x.fillStyle = TIN[pl][1]; x.beginPath(); x.arc(c[0], c[1], r, -1.9, 0.75); x.quadraticCurveTo(c[0] + r * 0.45, c[1] - r * 0.45, c[0] + Math.cos(-1.9) * r, c[1] + Math.sin(-1.9) * r); x.fill();
    if (g > 0.01) { var R = r * 2.6 * g, k, e; x.fillStyle = 'rgba(255,248,226,' + (0.9 * g).toFixed(3) + ')'; x.beginPath(); for (k = 0; k < 8; k++) { e = k % 2 ? 0.16 : 1; x.lineTo(c[0] + r * 0.4 + Math.sin(k * TAU / 8) * R * e, c[1] - r * 0.4 - Math.cos(k * TAU / 8) * R * e); } x.fill(); }      // the low sun finds each of them once
  }
  function block(v, x, L, m) {          // one piece of concrete. The ends come up from the deck in a curve, as the tower's pier does
    var S = L.st, K = v.wood, P = v.P, at = function (a, h, z) { return v.at3(a, m ? -LIP - h : LIP + h, z); }, a = S[0], b = S[S.length - 1], R = 0.62, i, p, c;
    if (!m) {
      v.shades(x, S.map(function (q) { return [q.a, q.b, 0, q.h, ZF]; })); S.forEach(function (q) { x.fillStyle = K.end; poly(x, [at(q.a, q.h, ZF), at(q.b, q.h, ZF), at(q.b, q.h, ZF + DEPTH), at(q.a, q.h, ZF + DEPTH)]); });
      for (i = 1; i < S.length; i++) if (S[i].h > S[i - 1].h) { x.fillStyle = mix(K.end, P.far[0], 0.34); poly(x, [at(S[i].a, S[i - 1].h, ZF), at(S[i].a, S[i].h, ZF), at(S[i].a, S[i].h, ZF + DEPTH), at(S[i].a, S[i - 1].h, ZF + DEPTH)]); }
    }
    x.fillStyle = m ? K.under : mix(K.cool, P.far[0], 0.52); x.beginPath(); p = at(a.a - R, 0, ZF); x.moveTo(p[0], p[1]); c = at(a.a, 0, ZF); p = at(a.a, a.h, ZF); x.quadraticCurveTo(c[0], c[1], p[0], p[1]); S.forEach(function (q) { p = at(q.a, q.h, ZF); x.lineTo(p[0], p[1]); p = at(q.b, q.h, ZF); x.lineTo(p[0], p[1]); }); c = at(b.b, 0, ZF); p = at(b.b + R, 0, ZF); x.quadraticCurveTo(c[0], c[1], p[0], p[1]); x.closePath(); x.fill(); if (m) return;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = mix(K.end, P.far[0], 0.05); S.forEach(function (q) { p = at((q.a + q.b) / 2, q.h / 2, ZF); x.font = '600 ' + (Math.min(0.62, q.h * 0.86) * v.eye.s).toFixed(1) + 'px Jost, sans-serif'; x.fillText(q.pl, p[0], p[1] + 0.03 * v.eye.s); });
  }
  function steps(v, x, L) { if (!L.st.length) return; block(v, x, L); var n = 0; L.st.forEach(function (q) { q.who.forEach(function (p, i) { var o = person(v, L, q, i); v.athlete(x, o, p); medal(v, x, o, q.pl, n++); }); }); }
  function mirrored(v, x, o, who) { x.save(); x.translate(0, -2 * o.z * v.pr.u[2] * v.eye.s); v.athlete(x, o, who, true); x.restore(); }

  // the rest of the group, on the edge with their feet in the water
  function sitter(v, q, i) {
    var t = v.reduced ? 9 : now(v), P = A.POSE, pose = A.mix(P.stand, P.stand, 0), k = rise(t, 1.0 + i * 0.13, 1.6 + i * 0.13, 4.2 + i * 0.2, 5.0 + i * 0.2), clap = v.reduced ? 0 : 0.5 + 0.5 * Math.sin(t * 9 + i * 1.7), sway = v.reduced ? 0 : Math.sin(t * 0.9 + i * 2);
    pose.hf0 = 80; pose.hf1 = 84; pose.kf0 = 78 + sway * 6; pose.kf1 = 88 - sway * 6; pose.ab = 5; pose.toe = 0.7; pose.bow = 6; pose.hd = -6; pose.e0 = pose.e1 = lerp(-6, 42, k); pose.a0 = pose.a1 = lerp(24, lerp(2, 14, clap), k); pose.k0 = pose.k1 = lerp(4, 74, k); return body(v, q.x, LIP, ZS, pose, q.r ? 118 : 62);
  }
  V.judges = function (x) { if (this.guests) { if (there(this)) this.guests(x); return; } if (this.eye.stage) { Venue.prototype.deepen.call(this, x, EVENING[this.P.id] || this.P.sky[0], this.eye.sky, this.gy - LIP * this.eye.s); if (this.P.id === 'noon' && this.H > this.W) { x.fillStyle = this.P.sun; x.beginPath(); x.arc(this.sx, this.sy, 17, 0, TAU); x.fill(); } } judges.call(this, x); if (this.marks && there(this)) card(this, x); };      // for the medals the judges have left their table, and it has been carried off
  V.shades = function (x, L) { shades.call(this, x, this.guests ? L.filter(function (q) { return q[4] !== 10.4; }) : L); };
  V.shine = function (x, t) {
    shine.call(this, x, t); var self = this, L = this.guests && this.guests.plan; if (!there(this)) return; if (!L) { if (this.marks) card(this, x, true); return; }
    // drawn whole on a sheet of its own first, so that no limb shows through another, then laid on the water in narrow bands that sway a little, more the deeper they lie
    var d = this.dpr, W = this.W, y0 = this.edge()[1][1], h = Math.min(this.H - y0, 3.4 * this.eye.s), C = this.sheet || (this.sheet = document.createElement('canvas')), q, i, n, b, w = Math.ceil(W * d), g = Math.ceil(h * d), t2 = this.reduced ? 0 : now(this); if (h < 4) return;
    if (C.width !== w || C.height < g) { C.width = w; C.height = g; C.of = null; }
    if (C.of !== L || C.y0 !== y0 || --C.left < 0) {       // the people move slowly, so every third frame is enough; the water's own movement is in the bands, and those are laid on every frame
      C.of = L; C.y0 = y0; C.left = 2; q = C.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, C.height); q.setTransform(d, 0, 0, d, 0, -y0 * d);
      if (L.st.length) { q.globalAlpha = 0.50; block(this, q, L, true); q.globalAlpha = 1; } L.st.forEach(function (e) { e.who.forEach(function (p, i) { mirrored(self, q, person(self, L, e, i), p); }); }); L.sit.forEach(function (e, i) { mirrored(self, q, sitter(self, e, i), e.p); });
    }
    x.save(); x.globalAlpha = 0.66; b = 3; for (i = 0; i < g; i += b) { n = i / g; x.drawImage(C, 0, i, w, Math.min(b, g - i), Math.sin(i / d * 0.19 - t2 * 1.7) * (0.3 + 1.5 * n) * this.eye.s / 46, y0 + i / d, w / d, Math.min(b, g - i) / d); } x.restore();
  };
  V.coping = function (x) {
    coping.call(this, x); var self = this, L = this.guests && this.guests.plan, s = this.eye.s; if (!L || !there(this)) return;
    L.sit.forEach(function (q, i) { var o = sitter(self, q, i), p = self.at3(q.x, 0, ZS - 0.45); x.save(); x.beginPath(); x.rect(0, 0, self.W, p[1]); x.clip(); self.athlete(x, o, q.p); x.restore(); x.fillStyle = 'rgba(255,243,226,.34)'; x.beginPath(); x.ellipse(p[0] + (q.r ? -0.1 : 0.1) * s, p[1] + 0.02 * s, 0.34 * s, 0.045 * s, 0, 0, TAU); x.fill(); });
  };
})();
