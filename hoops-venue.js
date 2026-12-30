/* Olympics Dash, Basketball: the picture. A court in the open air beside the diving pool, in the same evening: the sky, the low sun and the city are diving-venue.js's (this venue is one of those), and the athlete is its diver, unchanged. The shot comes from hoops-shot.js.
   What the pictures keep to: one athlete, small, the darkest thing there is, with nothing but sky behind them when it matters; one piece of sculpture, the pale arm that holds the board, cut by the edge of the picture; a plain dry floor that asks for no attention;
   one level band of people in the shade, and the city above it in three depths, open where the sun stands; one diagonal across all that is level; one dry joke, and only one; and a camera that does no more than breathe.
   In metres: x to the right as the shooter sees it, y up, z away from the shooter. The middle of the ring is 0, 3.05, 0. */
(function () {
  'use strict';
  var Q = Scene.kit, H_ = HoopShot, J = DiveJump, Dive = DiveVenue.prototype, hash = Q.hash, lerp = Q.lerp, clamp = Q.clamp, mod = Q.mod, rgba = Q.rgba, smooth = Q.smooth, limb = Q.limb, poly = Q.poly, tile = Q.tile, RED = Q.RED, CREAM = Q.CREAM, TAU = Math.PI * 2, D = Math.PI / 180, RING = H_.RING, BALL = H_.BALL, BOARD = H_.BOARD, BASE = H_.BASE, LINE = H_.LINE, B = J.B, NEAR = 0.3;
  function mix(a, b, t) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), c = function (s) { return Math.round(lerp((p >> s) & 255, (q >> s) & 255, t)); }; return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); }
  function vgrad(x, y0, y1, stops) { var g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function v3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function bez(L, t) { var w = 1 - t; return [0, 1].map(function (i) { return w * w * w * L[0][i] + 3 * w * w * t * L[1][i] + 3 * w * t * t * L[2][i] + t * t * t * L[3][i]; }); }
  // the floor, from far off to near by, by day and at dusk: asphalt, or the pool's own deck. One word changes it
  var COURT = 'asphalt', FLOORS = { asphalt: [['#97a09f', '#7a888d', '#586971', '#3c4c57'], ['#a597a8', '#7d7a98', '#525880', '#2e3761']], deck: [['#ecd3ab', '#e2c69d', '#d3b48b', '#bf9f7b'], ['#dcb0a8', '#c0929f', '#93718f', '#66547d']] };
  var WIDE = 7.62, HALF = -12.72, LANE = 2.44, ARC = 7.24, SIDE = 8.1, END = 1.66;        // half the width of the court, its middle line, half the lane, the arc; and where the floor ends, at the sides and behind the basket

  function Venue(canvas, opts) { this.name = 'foul'; DiveVenue.call(this, canvas, opts); }
  var V = Venue.prototype = Object.create(Dive); V.constructor = Venue; V.size = V.resize;
  V.light = function (i) { Dive.light.call(this, i); this.floor = FLOORS[COURT][this.P.id === 'dusk' ? 1 : 0]; };

  /* ---------- the camera ----------
     Two kinds. From behind (foul): it looks level along the court from e, with a long lens f; cx, hy: where the point straight ahead of it lies. From the side (three, dunk): a parallel view, a little from above, always shooting to the right, in which nothing changes its size:
     s pixels to the metre, the ring stands over cx, gy is the floor under it. In all: low: how far a metre of height throws its shadow, to the right and towards us; seats: pixels to the metre in the stand; sun: where it stands, across the picture and down to the roofs */
  function behind(v, far, y, px, feet, cx) { var s = px * v.u; return { e: [0, y, LINE - far], r: [1, 0, 0], u: [0, 1, 0], d: [0, 0, 1], f: s * far, cx: v.W * cx, hy: v.H * feet - y * s, low: [0.55, 1.9], tip: 0.26, seats: 26 * v.u, sun: [0.17, 0.70] }; }
  function aside(v, s, cx, gy, seats, sun) { gy = Math.min(gy, (v.H - (v.foot || 0) - 56 - s * v.u * 1.66) / v.H); return { par: true, r: [0.104, 0, 1], u: [-0.21, 1, 0], d: [-1, 0, 0], s: s * v.u, cx: v.W * cx, gy: v.H * gy, low: [0.35, 0.95], seats: seats * v.u, sun: sun }; }
  V.CAMS = {
    foul: function (v) { return behind(v, 14, 2.5, 120, 0.905, 0.53); },         // a still back, and one thing about to happen: the ball hangs under the ring like a plumb
    near: function (v) { return behind(v, 5.5, 1.9, 205, 1.15, 0.53); },        // the same, closer: from the knees up
    three: function (v) { return aside(v, 57, 0.785, 0.795, 19, [0.44, 0.69]); },
    dunk: function (v) { return aside(v, 70, 0.62, 0.776, 22, [0.27, 0.69]); },
    wide: function (v) { return aside(v, 30, 0.74, 0.80, 13, [0.30, 0.70]); },  // a replay: the whole of it, very small
    above: function (v) { return { down: true, e: [0, 12, -0.9], r: [1, 0, 0], u: [0, 0, 1], d: [0, -1, 0], f: 560 * v.u, cx: v.W / 2, hy: v.H * 0.47, low: [0.5, 0.9] }; },
    over: function (v) { return Object.assign(v.CAMS.above(v), { f: 760 * v.u, hy: v.H * 0.40 }); }        // the same for a dunk, closer: the whole flight from the line to the ring
  };
  V.stand_ = function (name) { this.name = name; this.C = this.CAMS[name](this); this.C.rest = this.C.cx; return this.C; };
  // cast: only the shadow of it, on the floor. A point as the camera has it: across, up, what to divide by, and how far off it is
  V.to = function (p) {
    var C = this.C, y = p[1], X = p[0], Z = p[2], a, b, c, r = C.r, u = C.u, d = C.d; if (this.cast) { if (C.par) { Z += C.low[0] * y; X += C.low[1] * y; } else { X += C.low[0] * y; Z -= C.low[1] * y; } y = 0; }
    if (C.par) return [X * r[0] + Z * r[2], X * u[0] + y, 1000, 40 - X]; a = X - C.e[0]; b = y - C.e[1]; c = Z - C.e[2]; X = a * d[0] + b * d[1] + c * d[2]; return [a * r[0] + b * r[1] + c * r[2], a * u[0] + b * u[1] + c * u[2], X, X];
  };
  V.pix = function (q) { var C = this.C, k = C.par ? C.s : C.f / Math.max(0.05, q[2]); return [C.cx + q[0] * k, (C.par ? C.gy : C.hy) - q[1] * k, k, q[3]]; };
  V.at = function (p) { return this.pix(this.to(p)); };        // across, down, how many pixels a metre is there, and how far off
  V.trace = function (x, L) {                        // a flat shape, cut off where it passes behind the camera
    var q = L.map(this.to, this), out = [], i, a, b, t; for (i = 0; i < q.length; i++) { a = q[i]; b = q[(i + 1) % q.length]; if (a[2] >= NEAR) out.push(a); if (a[2] >= NEAR !== b[2] >= NEAR) { t = (NEAR - a[2]) / (b[2] - a[2]); out.push(v3(a, b, t).concat(NEAR)); } }
    for (i = 0; i < out.length; i++) { a = this.pix(out[i]); if (i) x.lineTo(a[0], a[1]); else x.moveTo(a[0], a[1]); } if (out.length) x.closePath(); return out.length > 2;
  };
  V.face = function (x, L, c) { x.fillStyle = this.flat || c; x.beginPath(); if (this.trace(x, L)) x.fill(); };
  V.line = function (x, L, w, c) { var i, p, q; x.strokeStyle = this.flat || c; x.lineCap = 'round'; for (i = 1; i < L.length; i++) { p = this.at(L[i - 1]); q = this.at(L[i]); if (p[3] < NEAR || q[3] < NEAR) continue; x.lineWidth = Math.max(0.8, w * (p[2] + q[2]) / 2); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); } };
  // something drawn whole on a sheet of its own and laid over the picture as one thin tone: a shadow
  V.sheet = function (x, alpha, fn) { var c = this.sheet_ || (this.sheet_ = document.createElement('canvas')), y = c.getContext('2d'), W = Math.ceil(this.W), H = Math.ceil(this.H); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } else y.clearRect(0, 0, W, H); fn(y); x.globalAlpha = alpha; x.drawImage(c, 0, 0); x.globalAlpha = 1; };

  /* ---------- the stand: open terraces, all the way round, with nothing over them. The people are the pool's, drawn and coloured as the pool draws its own; but the sun is behind them here, so they sit in the shade, and only the top rows have the light on their shoulders ---------- */
  var ROWS = 5, STEP = 0.52, TREAD = 0.15, UNIT = 5.7, UNITS = 9, LONG = UNIT * UNITS, FOOT = 0.42, TOP = FOOT + ROWS * STEP, OVER = 1.5, SKIN = ['#e2b394', '#9a6748', '#c98f6c'];
  V.sat = function (row, n) { return [Math.floor(n / 8) * UNIT + 1.02 + (n % 8) * 0.58, FOOT + row * STEP + 0.60 * STEP]; };        // a seat: along the stand, and up the picture
  V.taken = function (row, n) { return hash(row * 41 + n * 7 + 5) < 0.62; };
  // h: how tall they sit. dim: how much of the shade they are in. hands: where the two hands are
  V.sitter = function (x, e, s, cloth, skin, hat, h, dim, hands) {
    var P = this.P, haze = mix(P.haze, P.far[0], 0.5), c = function (a, k) { return mix(mix(a, haze, k), P.near, dim); }; x.fillStyle = c(cloth, 0.36); limb(x, [e[0], e[1] - 0.12 * s], 0.24 * s, [e[0], e[1] - (h - 0.12) * s], 0.17 * s); x.fillStyle = c(skin, 0.24); x.beginPath(); x.ellipse(e[0], e[1] - (h + 0.18) * s, 0.125 * s, 0.15 * s, 0, 0, TAU); x.fill();
    if (hat) { x.fillStyle = c(hat, 0.22); x.beginPath(); x.arc(e[0], e[1] - (h + 0.22) * s, 0.15 * s, Math.PI, 0); x.fill(); x.fillRect(e[0] - 0.22 * s, e[1] - (h + 0.24) * s, 0.44 * s, 0.045 * s); }
    if (hands) { x.lineCap = x.lineJoin = 'round'; x.lineWidth = 0.075 * s; x.strokeStyle = c(skin, 0.2); x.beginPath(); hands.forEach(function (q, i) { var d = i ? 1 : -1; x.moveTo(e[0] + d * 0.12 * s, e[1] - 0.55 * s); x.lineTo(e[0] + d * 0.26 * s, e[1] - (q[1] > 0.8 ? 0.70 : 0.34) * s); x.lineTo(e[0] + q[0] * s, e[1] - q[1] * s); }); x.stroke(); }
  };
  // one long stretch of it, painted once; the end of it meets its own beginning. free: seats that are kept empty
  V.bank = function (s, id, free) {
    var key = 'bank' + id, T = this.tiles[key], P = this.P, K = this.wood, self = this, night = P.id === 'dusk'; if (T && T.s === s) return T;
    T = this.tiles[key] = tile(LONG * s, (TOP + OVER) * s, this.dpr, function (x) {
      var y = function (h) { return (TOP + OVER - h) * s; }, W = LONG * s, shade = function (c, k) { return mix(c, P.near, k); }, riser = night ? mix(K.cool, P.far[0], 0.5) : mix('#5f8f9a', P.far[0], 0.25), row, n, i, cloth = [P.near, '#6fa8b0', CREAM, '#7c2f45', P.mid[0], CREAM, P.near, '#6fa8b0'], hats = [CREAM, P.tree, CREAM, '#f2b84b'];
      for (row = ROWS - 1; row >= 0; row--) {
        var y1 = y(FOOT + (row + 1) * STEP), dim = lerp(0.24, 0.04, row / (ROWS - 1)) + (night ? 0.06 : 0), lit = row === ROWS - 1; x.fillStyle = shade(riser, dim); x.fillRect(0, y1, W, STEP * s + 1); x.fillStyle = shade(mix(K.tile, riser, 0.62), dim); x.fillRect(0, y1, W, TREAD * 0.55 * s);
        for (i = 0; i < UNITS; i++) { x.fillStyle = shade(mix(K.tile, riser, 0.72), dim); x.fillRect((i * UNIT + 0.16) * s, y1, 0.50 * s, STEP * s + 1); x.fillStyle = shade(riser, dim + 0.05); x.fillRect((i * UNIT + 0.16) * s, y1 + STEP * s * 0.52, 0.50 * s, STEP * s * 0.48); }        // the stairs between the blocks
        if (lit) { x.fillStyle = K.end; x.fillRect(0, y1 - 0.09 * s, W, 0.15 * s); }
        for (n = 0; n < UNITS * 8; n++) {
          var p = self.sat(row, n), e = [p[0] * s, y(p[1])]; x.fillStyle = shade(mix(riser, P.near, 0.22), dim * 0.8); x.beginPath(); x.roundRect(e[0] - 0.17 * s, e[1] - 0.25 * s, 0.34 * s, 0.25 * s, [0.09 * s, 0.09 * s, 0, 0]); x.fill(); if (self.nobody || !self.taken(row, n) || (free && free(row, n))) continue;
          var h0 = hash(row * 13 + n * 3 + 1), h = 0.60 + h0 * 0.10, hat = h0 < 0.6 ? hats[Math.floor(hash(n * 19 + row) * hats.length)] : null; e[0] += (hash(n * 5 + row * 23) - 0.5) * 0.12 * s; if (row > 2) { x.fillStyle = rgba(P.sun, lit ? 0.95 : 0.40); x.beginPath(); x.ellipse(e[0] - 0.045 * s, e[1] - (h + 0.21) * s, 0.135 * s, 0.17 * s, 0, 0, TAU); x.fill(); limb(x, [e[0] - 0.045 * s, e[1] - 0.30 * s], 0.17 * s, [e[0] - 0.045 * s, e[1] - (h - 0.10) * s], 0.17 * s); }
          self.sitter(x, e, s, cloth[Math.floor(hash(row * 17 + n * 5) * cloth.length)], SKIN[Math.floor(hash(row * 7 + n * 11) * 3)], hat, h, dim);
        }
      }
      x.fillStyle = P.tree; x.fillRect(0, y(FOOT), W, FOOT * s + 1); x.fillStyle = RED; x.fillRect(0, y(FOOT - 0.12), W, 0.09 * s); x.fillStyle = mix(K.end, P.far[0], 0.10); x.fillRect(0, y(FOOT + 0.04), W, 0.05 * s);        // the board along its foot is the judges' table of the pool, very long
    }); T.s = s; return T;
  };
  V.lay = function (x, T, px, y) { x.drawImage(T, Math.round(px * this.dpr) / this.dpr - 0.5, y - T.h, T.w + 1, T.h); };        // a stretch of it beginning at px, with its foot at y
  /* sky, sun and city, all of them the pool's. y: where the city stands. The city was drawn with a low quiet place in it, behind the line of the fall: here that is where the sun stands. Three depths: the farther ones are larger, paler, and move less */
  V.outside = function (x, y) { var P = this.P, at = P.sunAt; P.sunAt = this.C.sun; this.hor = y; this.eye = { x: 1, y: 0, s: 22 }; this.pr = this.home; this.bz = 1.0 * this.u; this.sky(x); this.strip(x, this.city().trees, 500, -330); P.sunAt = at; };
  V.strip = function (x, T, off, y) { var C = this.city(), k = T === C.hills ? [1.3, 0.05] : T === C.far ? [1.42, 0.10] : T === C.near ? [1.12, 0.20] : T === C.roofs ? [1.0, 0.30] : [0.80, 0.34], z = this.bz * k[0] * (this.C.city || 1), w = T.w * z, x0 = this.W * this.C.sun[0] - (off + 212) * z + (this.pan || 0) * k[1]; x0 = mod(x0, w) - w; for (; x0 < this.W; x0 += w) x.drawImage(T, x0, this.hor + y * z, w + 0.5, T.h * z); };
  // the corner of the floor: along the far side, down the diagonal behind the basket, and back along the near side
  V.edge = function () { var C = this.C, W = this.W, H = this.H, a, b; if (!C.par) { C.y0 = this.at([0, 0, END])[1]; return [[-9, C.y0], [W + 9, C.y0], [W + 9, H + 9], [-9, H + 9]]; } a = this.at([-SIDE, 0, END]); b = this.at([SIDE, 0, END]); C.y0 = a[1]; return [[-9, a[1]], [a[0], a[1]], [b[0], b[1]], [-9, b[1]]]; };
  // from the side: one long level band beyond the far line, and one red streamer on it
  V.farSide = function (x) {
    var C = this.C, W = this.W, s = C.seats, y = this.edge()[1][1] - 1.5 * this.u, pan = this.pan = (C.cx - C.rest) * s / C.s, T = this.bank(s, this.name, function (row, n) { return row === 3 && n > 24 && n < 29; }), L = LONG * s, x0 = mod(W * 0.02 + pan, L) - L, i, a; this.outside(x, y - (TOP - 0.7) * s);
    for (i = x0; i < W; i += L) { a = i + 0.4 * UNIT * s; x.fillStyle = this.P.tree; if (a > -80 && a < W + 9) { x.fillRect(a, y - (TOP + 2.0) * s, Math.max(1.2, 0.07 * s), 2.0 * s); this.pennant(x, a, y - (TOP + 2.0) * s, s * 0.95, this.reduced ? 0.6 : this.t); } this.lay(x, T, i, y); if (this.reader) this.paper(x, i, y, s); }
  };
  // from behind: the band passes behind the hoop, and turns towards us at both corners
  V.farEnd = function (x) {
    var C = this.C, W = this.W, H = this.H, u = this.u, s = C.seats, m = C.cx, y = this.edge()[1][1] - 9 * u, big = s * 1.4, T = this.bank(big, 'end', function (row, n) { return row === 4 && n > 39 && n < 46; }), self = this, R = this.tiles.round, turn = 150 * u, key = this.name + W + '.' + H; this.pan = 0; this.outside(x, y - (TOP - 0.7) * s);
    if (!R || R.asked !== key) { R = this.tiles.round = tile(W, H, this.dpr, function (g) { var k = T.width / T.w, step = 1 / self.dpr, i, d, z, along, src; for (i = 0; i < W; i += step) { d = Math.abs(i - m); z = d < turn ? 1 : 1 + (d / turn - 1) * 0.9; along = d < turn ? i - m : (i < m ? -1 : 1) * (turn + 2.0 * (d - turn) / z); src = mod(along * 1.4 + 4.62 * UNIT * big, LONG * big); z /= 1.4; g.drawImage(T, src * k, 0, Math.max(1, step * 1.4 * k), T.height, i, y - T.h * z + (z * 1.4 - 1) * 26 * u, step + 0.4, T.h * z); } }); R.asked = key; }
    x.drawImage(R, 0, 0, W, H); this.scarf(x, m - 4.62 * UNIT * s, y, s);
  };
  V.chair = function (row, n, px, y, s) { var p = this.sat(row, n); return [px + p[0] * s, y - p[1] * s]; };
  // the joke of the foul shot: a very long scarf, held by two people over all the empty seats between them. It sways while somebody aims, and is still when the ball has gone
  V.scarf = function (x, px, y, s) {
    var m = this.mood || { beat: 0.6, sway: 1 }, a = this.chair(4, 40, px, y, s), b = this.chair(4, 45, px, y, s), w = (this.reduced ? 0 : Math.sin(m.beat * 2.1)) * 0.14 * m.sway, up = [1.14 + w, 1.14 - w], P = this.P, c1 = mix('#8c3048', P.far[0], 0.10), c2 = mix(CREAM, P.far[0], 0.10), i, n = 26, top = [], low = [], t, h;
    this.sitter(x, a, s, CREAM, SKIN[0], P.tree, 0.65, 0.04, [[-0.12, up[0]], [0.12, up[0]]]); this.sitter(x, b, s, '#6fa8b0', SKIN[1], CREAM, 0.65, 0.04, [[-0.12, up[1]], [0.12, up[1]]]); var p0 = [a[0] - 0.24 * s, a[1] - up[0] * s], p1 = [b[0] + 0.24 * s, b[1] - up[1] * s];
    for (i = 0; i <= n; i++) { t = i / n; h = lerp(p0[1], p1[1], t) + 4 * t * (1 - t) * 0.22 * s + (this.reduced ? 0 : Math.sin(t * 8 - m.beat * 3) * 0.02 * s * m.sway); top.push([lerp(p0[0], p1[0], t), h - 0.05 * s]); low.push([lerp(p0[0], p1[0], t), h + 0.20 * s]); }
    x.fillStyle = c1; poly(x, top.concat(low.slice().reverse())); [p0, p1].forEach(function (p, i) { x.fillRect(p[0] - (i ? 0 : 0.16 * s), p[1] - 0.05 * s, 0.16 * s, 0.66 * s); }); x.strokeStyle = c2; x.lineWidth = 0.07 * s; x.lineCap = 'butt'; x.beginPath(); for (i = 0; i <= n; i++) x.lineTo(top[i][0], (top[i][1] + low[i][1]) / 2); x.stroke();
  };
  // the joke of the dunk: one of them reads the paper, all the way through it
  V.paper = function (x, px, y, s) { var e = this.chair(3, 26, px, y, s), P = this.P, q = mix(CREAM, P.far[0], 0.05); if (e[0] < -s || e[0] > this.W + s) return; this.sitter(x, e, s, '#7c2f45', SKIN[0], CREAM, 0.65, 0.04, [[-0.34, 0.44], [0.34, 0.44]]); x.save(); x.translate(e[0], e[1] - 0.40 * s); x.scale(s * 1.15, s * 1.15); x.fillStyle = q; x.beginPath(); x.moveTo(-0.40, -0.26); x.lineTo(0, -0.19); x.lineTo(0.40, -0.26); x.lineTo(0.40, 0.22); x.lineTo(0, 0.28); x.lineTo(-0.40, 0.22); x.fill(); x.strokeStyle = mix(q, P.near, 0.45); x.lineWidth = 0.045; x.beginPath(); [-0.09, 0.02, 0.12].forEach(function (h) { x.moveTo(-0.32, h - 0.02); x.lineTo(-0.07, h); x.moveTo(0.07, h); x.lineTo(0.32, h - 0.02); }); x.stroke(); x.restore(); };

  /* ---------- the floor: dry and plain, with a few thin lines, the shade of the stand along its far side, and one patch of the low sun ---------- */
  V.court = function (x) {
    var self = this, P = this.P, F = this.floor, K = this.wood, C = this.C, W = this.W, H = this.H, u = this.u, E = this.edge(), y0 = C.down ? 0 : C.y0, y1 = C.par ? E[2][1] : H, a, b, i, L, ring = function (cx, cz, r, a0, a1, n) { var L = [], i; for (i = 0; i <= n; i++) { var a = lerp(a0, a1, i / n); L.push([cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r]); } return L; }, path = function () { x.beginPath(); E.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); };
    if (C.down) { x.fillStyle = K.tile; x.fillRect(0, 0, W, H); a = this.at([-SIDE, 0, END]); b = this.at([SIDE, 0, HALF * 2]); x.fillStyle = mix(F[1], F[2], 0.35); x.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
    else {
      x.fillStyle = vgrad(x, y0 - 12 * u, H, [[0, mix(K.tile, CREAM, 0.12)], [1, mix(K.tile, P.far[1], 0.5)]]); x.fillRect(0, y0 - (C.par ? 1.5 : 9) * u, W, H - y0 + 20 * u); if (C.par) { x.strokeStyle = rgba(P.near, 0.08); x.lineWidth = 1; x.beginPath(); for (i = -6; i < 9; i++) { a = this.at([i * 1.7, 0, END]); b = this.at([i * 1.7, 0, 9]); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } x.stroke(); }
      x.save(); path(); x.clip(); x.fillStyle = vgrad(x, y0, y1, [[0, F[0]], [0.16, F[1]], [0.55, F[2]], [1, F[3]]]); x.fillRect(0, y0, W, y1 - y0 + 9); a = (y1 - y0) * 0.24; x.fillStyle = vgrad(x, y0, y0 + a, [[0, rgba(P.near, 0.42)], [1, rgba(P.near, 0)]]); x.fillRect(0, y0, W, a);
      a = this.sx; x.fillStyle = vgrad(x, y0, y1, [[0, 'rgba(255,226,166,' + (P.id === 'dusk' ? 0.26 : 0.36) + ')'], [1, 'rgba(255,226,166,.02)']]); poly(x, [[a - 46 * u, y0], [a + 36 * u, y0], [a + 150 * u, y1], [a - 170 * u, y1]]); x.restore();
    }
    x.save(); if (!C.down) { path(); x.clip(); } var ink = rgba(CREAM, 0.80), cut = function (L) { var out = [], i, k; for (i = 1; i < L.length; i++) for (k = 0; k < 12; k++) out.push(v3(L[i - 1], L[i], k / 12)); out.push(L[L.length - 1]); return out; }, line = function (L) { x.strokeStyle = ink; x.lineCap = 'butt'; x.lineJoin = 'round'; var on = false; x.beginPath(); L.forEach(function (p) { var q = self.at(p); if (q[3] < NEAR) { on = false; return; } if (on) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); on = true; }); x.lineWidth = Math.max(1.1, 1.8 * u); x.stroke(); };
    [1, 0].forEach(function (k) { var f = function (L) { return k ? L : L.map(function (p) { return [p[0], 0, HALF * 2 - p[2]]; }); }; line(f(cut([[-LANE, 0, BASE], [-LANE, 0, LINE], [LANE, 0, LINE], [LANE, 0, BASE]]))); line(f(ring(0, LINE, 1.83, C.par || C.down ? 0 : Math.PI, TAU, 48))); a = Math.asin(6.70 / ARC); L = ring(0, 0, ARC, -Math.PI / 2 - a, -Math.PI / 2 + a, 60); line(f(cut([[-6.70, 0, BASE], L[0]]).concat(L, cut([L[60], [6.70, 0, BASE]])))); });
    line(cut([[-WIDE, 0, HALF * 2], [-WIDE, 0, BASE]])); line(cut([[WIDE, 0, BASE], [WIDE, 0, HALF * 2]])); line(cut([[-WIDE, 0, HALF], [WIDE, 0, HALF]])); line(ring(0, HALF, 1.83, 0, TAU, 48)); if (C.down) line([[-WIDE, 0, BASE], [WIDE, 0, BASE]]); x.restore();
    if (C.down) return; x.lineJoin = 'miter'; if (C.par) { x.strokeStyle = rgba(mix(K.tile, P.near, 0.6), 0.6); x.lineWidth = 2 * u; x.beginPath(); x.moveTo(E[1][0] + 4 * u, E[1][1]); x.lineTo(E[2][0] + 4 * u, E[2][1]); x.stroke(); } x.strokeStyle = K.end; x.lineWidth = Math.max(2, (C.par ? 4.4 : 3.4) * u); x.beginPath(); if (C.par) { x.moveTo(E[1][0], E[1][1]); x.lineTo(E[2][0], E[2][1]); x.lineTo(-9, E[3][1]); } else { x.moveTo(E[0][0], E[0][1]); x.lineTo(E[1][0], E[1][1]); } x.stroke(); if (C.par) { x.lineWidth = 2.2 * u; x.beginPath(); x.moveTo(-9, y0); x.lineTo(E[1][0] + 1.5 * u, y0); x.stroke(); }      // its edge: one line of light stone, and the diagonal is the strongest line there is
  };
  // everything behind the players. t: for the clouds
  V.place_ = function (x, t) { this.wear(); this.t = this.reduced ? 0 : t || 0; this.flat = this.sunk = null; this.cast = false; if (!this.C.down) { if (this.C.par) this.farSide(x); else this.farEnd(x); } this.court(x); };
  /* ---------- the basket: the diving tower's own gesture, once more. One great piece of pale concrete that rises from the ground, leans over the court, and holds a sheet of glass at its tip; and the low sun all along the inside of its curve ---------- */
  function curve(a, b, c, d, n) { var L = [], i; for (i = 0; i <= n; i++) L.push(bez([a, b, c, d], i / n)); return L; }
  var UNDER = curve([0.44, 2.98], [1.36, 2.80], [1.80, 1.55], [1.76, 0], 22), BACK = [[4.6, 0], [4.6, 4.42], [0.44, 3.78]], MW = 0.16;        // MW: half its thickness. A great curve from the side, a slim blade from the front

  V.mast = function (x) {
    var self = this, K = this.wood, C = this.C, P = this.P, i, side = function (k, L, c) { self.face(x, L.map(function (p) { return [k * MW, p[1], p[0]]; }), c); }, strip = function (L, c) { for (i = 1; i < L.length; i++) self.face(x, [[-MW, L[i - 1][1], L[i - 1][0]], [MW, L[i - 1][1], L[i - 1][0]], [MW, L[i][1], L[i][0]], [-MW, L[i][1], L[i][0]]], typeof c === 'string' ? c : c(i / L.length)); }, g, a, b;
    if (C.down) return this.face(x, [[-MW, 3.78, 0.44], [MW, 3.78, 0.44], [MW, 4.2, 4.6], [-MW, 4.2, 4.6]], K.end);
    if (this.cast) { side(-1, UNDER.concat(BACK), K.cool); side(1, UNDER.concat(BACK), K.cool); this.face(x, UNDER.map(function (p) { return [-MW, p[1], p[0]]; }).concat(UNDER.slice().reverse().map(function (p) { return [MW, p[1], p[0]]; })), K.cool); strip(BACK, K.cool); strip([UNDER[0], BACK[2]], K.cool); return; }
    if (C.par) { strip(BACK.slice(1), mix(K.end, K.cool, 0.35)); this.face(x, UNDER.map(function (p) { return [-MW, p[1], p[0]]; }).concat(UNDER.slice().reverse().map(function (p) { return [MW, p[1], p[0]]; })), K.end); strip([UNDER[0], BACK[2]], K.end); a = this.at([MW, 0, 0.44])[0]; b = Math.max(a + 40, this.W); g = x.createLinearGradient(a, 0, b, 0); g.addColorStop(0, mix(K.cool, CREAM, 0.10)); g.addColorStop(1, mix(K.cool, P.far[0], 0.42)); side(1, UNDER.concat(BACK), g); this.line(x, [[MW, 0.02, 2.16], [MW, 4.0, 2.16]], 0.02, rgba(P.near, 0.16)); return; }
    this.face(x, UNDER.map(function (p) { return [-MW, p[1], p[0]]; }).concat(UNDER.slice().reverse().map(function (p) { return [MW, p[1], p[0]]; })), vgrad(x, this.at([0, 3, 0.44])[1], this.at([0, 0, 1.76])[1], [[0, mix(K.cool, P.far[0], 0.34)], [0.45, mix(K.cool, P.far[0], 0.06)], [1, mix(K.cool, P.far[0], 0.22)]])); strip([UNDER[0], BACK[2]], mix(K.cool, P.far[0], 0.12)); this.face(x, UNDER.map(function (p) { return [-MW, p[1], p[0]]; }).concat(UNDER.slice().reverse().map(function (p) { return [-MW + 0.07, p[1], p[0]]; })), K.end); this.face(x, [[-MW, 3.70, 0.44], [MW, 3.70, 0.44], [MW, 3.78, 0.44], [-MW, 3.78, 0.44]], K.end);
  };
  V.board = function (x) {
    var self = this, h = BOARD.w / 2, z = BOARD.z, q = function (a, b, y0, y1) { return [[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]]; }, w = 0.045, rect = function (a, b, y0, y1, t, c) { self.face(x, q(a, b, y0, y0 + t), c); self.face(x, q(a, b, y1 - t, y1), c); self.face(x, q(a, a + t, y0, y1), c); self.face(x, q(b - t, b, y0, y1), c); }; if (this.C.down) return this.line(x, [[-h, BOARD.hi, z], [h, BOARD.hi, z]], 0.06, CREAM);
    this.face(x, q(-h, h, BOARD.lo, BOARD.hi), rgba(mix(this.P.near, this.P.far[0], 0.3), 0.26)); rect(-0.30, 0.30, 3.05, 3.50, 0.030, CREAM); rect(-h, h, BOARD.lo, BOARD.hi, w, CREAM); if (this.C.par) this.face(x, [[h, BOARD.lo, z], [h, BOARD.hi, z], [h, BOARD.hi, z + 0.07], [h, BOARD.lo, z + 0.07]], this.wood.cool);
  };
  // the ring and the net, in two halves, so that the ball can pass between them. o: { dip: how far the iron is bent, kick: how the net is thrown, ball: where the ball is }
  V.ring = function (x, near, o) {
    var self = this, C = this.C, i, k, N = 48, pt = function (a, r, y) { return [Math.cos(a) * r, y - (o.dip || 0) * (0.4 - 0.6 * Math.sin(a)) + (self.cast ? 0 : C.tip || 0) * Math.sin(a) * r, Math.sin(a) * r]; }, isNear = function (a) { return C.down ? true : Math.cos(a) * C.d[0] + Math.sin(a) * C.d[2] < 0; }, M = 9, LV = [[0, 1], [0.12, 0.80], [0.235, 0.66], [0.34, 0.56], [H_.NET, 0.52]], b = o.ball, kick = o.kick || 0;
    function knot(a, l) { var r = LV[l][1] * RING.r, y = RING.y - LV[l][0]; if (b) { var d = Math.abs(b[1] - y); if (d < 0.17 && Math.hypot(b[0], b[2]) < 0.2) r = Math.max(r, BALL * 1.05 * Math.sqrt(Math.max(0, 1 - d * d / 0.034))); } y += kick * l * l * 0.020; r += Math.abs(kick) * l * 0.012; return pt(a, r, y); }
    x.lineJoin = 'round'; if (!C.down || !near) { var th = Math.max(0.9, 0.012 * this.at([0, 3, 0])[2]); x.strokeStyle = this.flat ? this.flat : near ? CREAM : mix(CREAM, this.wood.cool, 0.45); x.lineWidth = th; x.beginPath(); for (i = 0; i < M; i++) for (k = 0; k < 4; k++) [-1, 1].forEach(function (s) { var a = (i + (k % 2) / 2) / M * TAU, c = a + s * TAU / M / 2; if (isNear((a + c) / 2) !== near && !C.down) return; var p = self.at(knot(a, k)), q = self.at(knot(c, k + 1)); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); }); x.stroke(); }
    if (!near) { this.face(x, [[-0.09, RING.y - 0.02, RING.r], [0.09, RING.y - 0.02, RING.r], [0.11, RING.y + 0.03, BOARD.z], [-0.11, RING.y + 0.03, BOARD.z]], mix(RED, '#7c2f45', 0.45)); this.face(x, [[-0.11, RING.y - 0.10, BOARD.z], [0.11, RING.y - 0.10, BOARD.z], [0.11, RING.y + 0.05, BOARD.z], [-0.11, RING.y + 0.05, BOARD.z]], RED); }
    x.lineCap = 'butt'; [[0.045, near ? '#a8242c' : '#7c2f45', -0.012], [0.026, near ? RED : mix(RED, '#7c2f45', 0.35), 0.004]].forEach(function (w) { x.strokeStyle = self.flat || w[1]; x.lineWidth = Math.max(1.6, w[0] * self.at([0, RING.y, 0])[2]); x.beginPath(); var on = false; for (i = 0; i <= N; i++) { var a = i / N * TAU; if (isNear(a + 0.0001) !== near && !C.down) { on = false; continue; } var p = self.at(pt(a, RING.r, RING.y + w[2])); if (on) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); on = true; } x.stroke(); });
  };
  // the ball: a plain warm disc, and one seam
  V.ball = function (x, p, spin) {
    var e = this.at(p), r = Math.max(2.6, BALL * 1.12 * e[2]); if (e[3] < NEAR) return; if (this.flat) { x.fillStyle = this.flat; x.beginPath(); x.ellipse(e[0], e[1], r, r * (this.cast && !this.C.down ? 0.36 : 1), 0, 0, TAU); x.fill(); return; } x.fillStyle = this.P.sun; x.beginPath(); x.arc(e[0] - r * 0.13, e[1] - r * 0.10, r, 0, TAU); x.fill(); x.fillStyle = '#d9703a'; x.beginPath(); x.arc(e[0], e[1], r, 0, TAU); x.fill();
    if (r > 4) { x.save(); x.beginPath(); x.arc(e[0], e[1], r, 0, TAU); x.clip(); x.translate(e[0], e[1]); x.rotate(0.5 + (spin || 0) * 0.35); x.strokeStyle = rgba(this.diverIn[0], 0.8); x.lineWidth = Math.max(0.8, r * 0.08); x.beginPath(); x.ellipse(0, 0, r * 0.34, r, 0, 0, TAU); x.stroke(); x.restore(); }
  };

  /* ---------- the athlete: the diver, whole and unchanged (diving-venue.js draws them). All that happens here is that they are put on this floor, turned to where they face, and seen by this camera.
     o: { x, y, z: the hips; turn: which way they face; phi, psi; pose, or J: the joints } ---------- */
  V.at3 = function (a, b, c) { var o = this.on_; if (!o) return Dive.at3.call(this, a, b, c); a = this.at([o.x + a * o.ca - c * o.sa, b, o.z + a * o.sa + c * o.ca]); a[0] = this.W - a[0]; return a; };
  V.player = function (x, o, who) {
    var a = (o.turn || 0) * D, c = Math.cos(a), s = Math.sin(a), d = this.C.d, eye = this.eye, pr = this.pr; this.on_ = { x: o.x, z: o.z, ca: c, sa: s }; this.eye = { x: 0, y: 0, s: this.at([o.x, this.cast ? 0 : o.y, o.z])[2] }; this.pr = { d: [d[0] * c + d[2] * s, d[1], -d[0] * s + d[2] * c] };
    x.save(); x.translate(this.W, 0); x.scale(-1, 1);        // the pool has its sun at the right, and the light on that shoulder; here it is at the left, so the diver is drawn in a mirror, and comes out the right way round
    Dive.athlete.call(this, x, { x: 0, y: o.y, phi: o.phi || 0, psi: o.psi || 0, tilt: 0, J: o.J || J.joints(o.pose), tin: o.tin, since: 9 }, who); x.restore(); this.on_ = null; this.eye = eye; this.pr = pr;
  };

  /* ---------- the foul shot: the same body, standing, with the arms brought to where the shot says the ball is ---------- */
  var UP = 0.36, FORE = 0.37;
  function elbow(s, w, bend) { var d = [w[0] - s[0], w[1] - s[1], w[2] - s[2]], l = Math.min(UP + FORE - 0.002, Math.hypot(d[0], d[1], d[2])), a = (UP * UP - FORE * FORE + l * l) / 2 / l, h = Math.sqrt(Math.max(0, UP * UP - a * a)), k = d.map(function (v) { return v / l; }), t = bend[0] * k[0] + bend[1] * k[1] + bend[2] * k[2], n = bend.map(function (v, i) { return v - k[i] * t; }), m = Math.hypot(n[0], n[1], n[2]) || 1; return [0, 1, 2].map(function (i) { return s[i] + k[i] * a + n[i] / m * h; }); }
  // o: from Shot.arms. made: null while nobody knows. told: seconds since then. rise: 0 to 1, bringing the next ball up
  V.pose = function (o, held, made, told, rise) {
    var after = o.gone >= 0 ? smooth(o.gone / 0.30) : 0, sorry = made === false ? smooth((told - 0.42) / 0.35) : 0, down = made ? smooth((told - 0.95) / 0.35) : 0, bent = H_.mixed(H_.POSE.easy, H_.POSE.dip, o.low * 0.35), hips = H_.legs(bent) + 0.05 * o.up, cx = -0.17 + o.x * 0.012, Jn = J.joints(bent), b = held.slice(), y = hips + 0.67, R, L, w, l, head; b[1] -= (1 - rise) * 0.70;
    // they stand as people do who are waiting: the weight on the right leg, the left knee soft and turned out, the feet apart; the back leans a little, and the shoulders tip against the hips
    [0, 1].forEach(function (i) { var s = i ? 1 : -1; ['knee', 'ank', 'toe'].forEach(function (k, n) { Jn[k + i][2] += s * (i ? [0.012, 0.036, 0.058] : [0.050, 0.062, 0.100])[n] + 0.010; Jn[k + i][1] += (i ? [-0.004, 0, 0] : [0.018, 0.010, 0.006])[n]; }); });
    R = [cx + 0.132, y - 0.020 + 0.07 * o.up, LINE + 0.05]; L = [cx - 0.166, y + 0.020 + 0.01 * o.up, LINE + 0.05]; Jn.sho = [0.05 / B, Jn.sho[1], -0.017 / B]; Jn.mid = [0.02 / B, Jn.mid[1], -0.014 / B]; head = [cx - 0.022 + 0.01 * o.x, hips + 0.89 - 0.03 * sorry, LINE + 0.08 + 0.05 * sorry]; w = [b[0] + 0.045, b[1] - 0.105, b[2] - 0.035]; l = [b[0] - 0.105, b[1] - 0.045, b[2] - 0.01];
    if (after) { w = v3(w, [held[0] + 0.05, held[1] - 0.06, held[2]], after); l = v3(l, [held[0] - 0.34, held[1] - 0.24, held[2]], after); } if (sorry) { w = v3(w, [head[0] + 0.12, head[1] + 0.06, LINE], sorry); l = v3(l, [head[0] - 0.12, head[1] + 0.06, LINE], sorry); } if (down) { w = v3(w, [cx + 0.27, hips - 0.02, LINE + 0.05], down); l = v3(l, [cx - 0.27, hips - 0.02, LINE + 0.05], down); }
    var er = elbow(R, w, [0.25 + 0.9 * sorry, -1, 0.15]), el = elbow(L, l, [-0.8, -0.8, 0.1]), put = function (p) { return [(p[2] - LINE) / B, (p[1] - hips) / B, (p[0] - cx) / B]; }; Jn.sh1 = put(R); Jn.sh0 = put(L); Jn.elb1 = put(er); Jn.elb0 = put(el); Jn.hand1 = put(w); Jn.hand0 = put(l); Jn.head = put(head); return { x: cx, y: hips, z: LINE - 0.30, turn: 90, J: Jn, ball: b };        // behind the line, as the rule has it
  };

  /* ---------- the picture ----------
     V.draw(T, s, t, heard, suit, o)   shot s of the turn T (hoops-shot.js), t seconds into it. V.replay(T, m, u, suit): a moment again, from its own place. V.empty(t): the court, before and between turns */
  V.begin = function () { this.resize(); this.x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); return this.x; };
  // the camera breathes: a little nearer while they wait, and out again as soon as the ball (or, in a dunk, the runner) is on its way
  V.breath = function (T, s, t, heard) { var q = T.L[s], S = q.shot, go = T.kind === 'dunk' ? S.ran === null ? 1e9 : Math.max(S.ran, heard || 0) : q.whole ? Math.max(T.due(s), heard || 0) : 1e9, k = 1 + 0.05 * smooth(t / 5.5) * (1 - smooth((t - go) / 1.3)), at = T.kind === 'foul' ? [0.53, 0.60] : [0.30, 0.95]; if (this.reduced || k < 1.0005) return; this.x.translate(this.W * at[0] * (1 - k), this.H * at[1] * (1 - k)); this.x.scale(k, k); };
  V.draw = function (T, s, t, heard, suit, o) { this.begin(); this.breath(T, s, t, heard); this.scene(T.at(s, t, heard), o && o.view || T.kind, t, suit, { rise: clamp(t / 0.45, 0, 1) }); };
  V.replay = function (T, m, u, suit) { this.begin(); this.scene(T.again(m, u), this.CAMS[m.view] ? m.view : T.kind, u * m.long, suit, { film: true, rise: 1 }); };
  V.empty = function (t, view) { var x = this.begin(), none = function () {}; this.stand_(view || 'three'); this.reader = view === 'dunk'; this.place_(x, t); this.onFloor(x, none); this.hoop(x, {}); };
  V.hoop = function (x, R, inNet, ball, spin) { this.mast(x); this.board(x); this.ring(x, false, R); if (inNet) this.ball(x, ball, spin); this.ring(x, true, R); };
  // one shadow of each on the floor. cast: draws the players and the ball for it
  V.onFloor = function (x, cast) {
    var self = this, C = this.C; x.save(); x.beginPath(); x.rect(0, C.down ? 0 : C.y0, this.W, this.H); x.clip(); this.cast = true; this.flat = this.sunk = this.diverIn[0]; this.sheet(x, 0.34, function (y) { if (!C.down) { self.mast(y); } cast(y); }); this.cast = false; this.flat = this.sunk = null; x.restore();
  };
  // the picture glides along with whoever runs, and stands still before they are there; and it goes up a little with whoever flies very high
  V.sweep = function (z, y) { var C = this.C, W = this.W, a = W * 0.34 - (z + 0.4) * C.s, end = C.rest, soft = 0.6 * C.s; if (this.name !== 'dunk') return; C.cx = end + soft * Math.log(1 + Math.exp((a - end) / soft)); y = Math.max(0, this.H * 0.14 - this.at([0, y + 1.25, z])[1]); C.gy += y * y / (y + 40); };
  function hand(o, i, out) { var b = J.basis({ phi: o.phi, psi: o.psi, tilt: 0 }), N = J.joints(o.pose), h = N['hand' + i], e = N['elb' + i], w = J.put(b, [0, 1, 2].map(function (k) { return h[k] + (h[k] - e[k]) * out; })), a = o.turn * D; return [o.x + (w[0] * Math.cos(a) - w[2] * Math.sin(a)) * B, o.y + w[1] * B, o.z + (w[0] * Math.sin(a) + w[2] * Math.cos(a)) * B]; }
  V.inHand = function (o) { var p = v3(hand(o, 1, 0.38), hand(o, 0, 0.38), o.hand), k = o.bounce && o.bounce.k; return k ? v3(p, o.bounce.at, k) : p; };        // where the hands have the ball: in one of them, or between the two
  /* The call: one line in the open sky, in the game's own letters. The whole of its width is kept from the start, so nothing moves aside when the next piece comes. Each piece drops a few pixels into its place and stays a little askew; there it hangs until the picture goes. The ball and the player pass in front of it */
  var FALLS = [[7, -1.6, 0.09], [5, 1.3, 0.07], [9, -0.9, 0.12]];        // how far it drops, how it leans, how long it takes to land
  V.call = function (x, L, q, body, film) {
    var self = this, u = this.u, W = this.W, size, w, all, px, y; if (!L || q < L[0].at || this.C.down) return; x.save(); x.textBaseline = 'alphabetic'; x.fillStyle = CREAM; size = 38 * u; x.font = '600 ' + size + 'px Jost, sans-serif'; w = L.map(function (p) { return x.measureText(p.say).width; }); all = w[0] + w[1] + w[2]; if (all > W - 32) { size *= (W - 32) / all; x.font = '600 ' + size + 'px Jost, sans-serif'; w = w.map(function (v) { return v * (W - 32) / all; }); all = W - 32; }
    px = (W - all) * 0.42; y = Math.max(this.H * 0.128, (this.brow || 0) + 76 * u) + (film ? this.H * 0.17 : 0);
    L.forEach(function (p, i) { var F = FALLS[i], t = q - p.at, k = self.reduced ? 1 : clamp(t / F[2], 0, 1), a = clamp(t / 0.05, 0, 1); if (t >= 0) { k = 1 - (1 - k) * (1 - k); x.save(); x.globalAlpha = a; x.translate(px + w[i] / 2, y - [0, 2.5, 4][i] * u - F[0] * u * (1 - k)); if (!self.reduced) x.rotate(F[1] * D * (2.2 - 1.2 * k)); x.fillText(p.say, -w[i] / 2, 0); x.restore(); } px += w[i]; }); x.restore();
  };
  // look: from Turn.at. view: from where. t: for the clouds
  V.scene = function (look, view, t, suit, o) {
    var x = this.x, C = this.stand_(view), S = look.shot, who = { main: suit && suit.main || RED, sport: true }, kind = look.kind, b = look.ball, f = look.f, body = look.body, dip = 0, kick = 0, told = look.told, made = look.made, self = this, held = null, u, R, inNet, spin = b ? -f * 9 : 0;
    if (kind === 'foul') { body = this.pose(look.arms, look.held, made, told, 1 - (1 - o.rise) * (1 - o.rise)); held = body.ball; } else held = this.inHand(body); this.sweep(body.z, body.y); this.reader = kind === 'dunk';
    if (b) { S.hits.forEach(function (h) { var u = f - h; if (u > 0 && u < 0.7) dip += (S.made ? 0.010 : 0.022) * Math.exp(-u * 7) * Math.cos(u * 46); }); if (S.netAt !== undefined && f > S.netAt + 0.05) { u = f - S.netAt - 0.05; kick = Math.exp(-u * 5) * Math.sin(u * 17) * (S.end === 'swish' ? 1.5 : 0.8); } }
    if (kind === 'dunk' && made && body.free) dip += 0.05 * smooth(f / 0.08) * (1 - smooth((f - 0.62) / 0.12)) + (f > 0.68 ? 0.03 * Math.exp(-(f - 0.68) * 6) * Math.cos((f - 0.68) * 40) : 0);
    if (!o.film) { var d = this.was === undefined ? 0 : t - this.was; if (d < 0 || d > 0.2) d = 0.016; this.was = t; this.beat = (this.beat || 0) + d; this.mood = { beat: this.beat, sway: b ? 1 - smooth(f / 0.35) : S.at === null ? 1 : 1 - smooth((look.q - S.at) / 0.8) }; }
    if (b && kind === 'three') { u = smooth(f / 0.16); if (u < 1) b = v3(this.inHand({ x: body.x, y: S.hips(S.go), z: body.z, turn: body.turn, phi: 0, psi: 0, hand: 0, pose: body.pose }), b, u); } if (!b && kind === 'dunk' && !body.bounce) { u = smooth((look.q - S.go + 0.07) / 0.07); if (u > 0) held = v3(held, S.path[0].p, u); }
    this.place_(x, t); this.call(x, look.calls, look.q, body, o.film); inNet = b && S.made && f >= S.netAt - 0.01; R = { dip: dip, kick: kick, ball: inNet && b[1] > RING.y - H_.NET - 0.1 ? b : null }; var ball = b || held, both = function (y) { self.player(y, body, who); if (ball) self.ball(y, ball, spin); }; this.onFloor(x, both);
    var far = this.at([0, RING.y, 0])[3], deep = this.at([body.x, body.y, body.z])[3], off = this.at(ball)[3], past = b && !inNet && off > far + 0.12;
    if (past) this.ball(x, b, spin); this.hoop(x, R, inNet, b, spin); if (!inNet && !past && off > deep) this.ball(x, ball, spin); this.player(x, body, who); if (!inNet && !past && off <= deep) this.ball(x, ball, spin);
  };
  window.HoopVenue = Venue;
})();
