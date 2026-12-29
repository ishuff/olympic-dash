/* The courses, set back: what one sees of the rowing and the skiing when one has just arrived by road. The game's own land (sky, mountains, wood, water, snow: Scene, art.js) at its own hour,
   and in it a whole course with small people, far enough away.
     Course.draw(scene, { W, H, k, hor, road, t, D, near, stroke, range })     scene: the game's, its world set, its ground set
       hor: where the land meets the water or the snow; road: where the wheels stand; t: seconds; D: how much road there is still to go, in pixels; near: how many metres the camera has gone forward; range: also a shooting range
   ONE camera for all of it. Its height is not chosen but follows from the road: there a metre is S pixels, as for the van. So nothing out there can be too large or too small for the van, and
   what passes while we drive passes at its own right pace. And when we move closer it is the camera that moves: the mountains stand, the course grows a little, the road the most. Everything of the course is in metres on that ground: X to the right, Z away from us, Y up. */
(function () {
  'use strict';
  var Q = Scene.kit, lerp = Q.lerp, clamp = Q.clamp, mod = Q.mod, rgba = Q.rgba, smooth = Q.smooth, hash = Q.hash, mix = Van.mix, TAU = Math.PI * 2, CREAM = Q.CREAM, RED = Q.RED, S = 34, F = 300, PACE = 0.55;
  function vgrad(x, y0, y1, L) { var g = x.createLinearGradient(0, y0, 0, y1); L.forEach(function (q) { g.addColorStop(q[0], q[1]); }); return g; }
  function strip(x, T, off, y, W) { for (var s = -mod(off, T.w); s < W; s += T.w) x.drawImage(T, s, y, T.w, T.h); }

  // the camera. at(X, Y, Z) is a point of the picture, per(Z) the pixels of a metre out there
  function Eye(o) { this.k = o.k; this.hz = o.hor - 6 * o.k; this.f = F * o.k; this.h = (o.road - this.hz) / (S * o.k); this.cx = o.W / 2; this.go = (o.D || 0) / (S * o.k); this.near = o.near || 0; }
  Eye.prototype.at = function (X, Y, Z) { Z -= this.near; return [this.cx + this.f * (X + this.go) / Z, this.hz + this.f * (this.h - Y) / Z]; };
  Eye.prototype.per = function (Z) { return this.f / (Z - this.near); };
  function path(x, L) { x.beginPath(); L.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); }
  function stroke(x, L, w, c) { path(x, L); x.strokeStyle = c; x.lineWidth = w; x.stroke(); }
  function area(x, L, c) { path(x, L); x.closePath(); x.fillStyle = c; x.fill(); }

  /* ---------- the land of the game, without what is near in it ---------- */
  function land(R, x, o, cam) {
    var W = o.W, P = R.pal, hor = o.hor, t = o.t, win = R.world === 'winter', sx = W * P.sunAt[0], sy = hor * P.sunAt[1], g = Math.max(330, W * 0.5);
    x.setTransform(R.dpr, 0, 0, R.dpr, 0, 0); x.fillStyle = vgrad(x, 0, hor - 40, [[0, P.sky[0]], [0.42, P.sky[1]], [0.80, P.sky[2]], [1, P.sky[3]]]); x.fillRect(0, 0, W, hor + 40);
    if (P.night) R.night(x, W, hor, t);
    x.drawImage(R.sun, sx - g / 2, sy - g / 2, g, g); x.fillStyle = P.sun; x.beginPath(); if (P.night) { x.arc(sx, sy, 12, -1.9, 1.9); x.arc(sx - 6.5, sy, 11.6, 1.38, -1.38, true); } else x.arc(sx, sy, 17, 0, TAU); x.fill();
    R.clouds(x, W, hor, t); strip(x, R.L.far, cam * 0.035, hor - 252, W); strip(x, R.L.mid, cam * 0.075 + 300, hor - 198, W); strip(x, R.L.hill, cam * 0.15, hor - (win ? 116 : 84), W);
  }

  /* ---------- the regatta course ---------- */
  // The lanes come out of the distance on the left and pass us towards the right. ACROSS: where each line of buoys crosses the middle of the picture, in metres from us
  var ACROSS = [34, 47, 60, 73, 86, 99], DIR = [0.848, -0.530];
  var BOATS = [{ lane: 0, at: -6, c: RED, lag: 0 }, { lane: 1, at: -24, c: CREAM, lag: 0.12 }, { lane: 3, at: -2, c: CREAM, lag: 0.30 }];
  function lane(z0, a) { return [a * DIR[0], z0 + a * DIR[1]]; }
  function buoys(x, E, o, P) {
    ACROSS.forEach(function (z0, j) { for (var n = -40; n < 30; n++) { var p = lane(z0, n * 6 + j * 2.3), Z = p[1], q, r; if (Z < 9 || Z > 150) continue; q = E.at(p[0], 0, Z); if (q[0] < -4 || q[0] > o.W + 4) continue; r = clamp(0.21 * E.per(Z), 0.6 * o.k, 2.6 * o.k); q[1] += r * 0.25 * Math.sin(o.t * 1.4 + n);
      x.globalAlpha = clamp(1.45 - Z / 105, 0, 1); x.fillStyle = mod(n + j * 3, 10) === 0 ? RED : '#fff3e2'; x.beginPath(); x.arc(q[0], q[1], r, Math.PI, 0); x.fill(); if (r > 1) { x.globalAlpha *= 0.28; x.fillRect(q[0] - r, q[1] + r * 0.4, r * 2, r * 0.5); } } }); x.globalAlpha = 1;
  }
  // one sculler, all of it on the camera's ground. u: 0 at the catch, 1 at the end of the pull
  function sculler(x, E, o, P, B) {
    var c = mod(o.stroke + B.lag, 1), drive = c < 0.4, u = drive ? smooth(c / 0.4) : 1 - smooth((c - 0.4) / 0.6), n = Math.floor(o.stroke + B.lag), a = B.at + 4.6 * (n + glide(c)), z0 = (ACROSS[B.lane] + ACROSS[B.lane + 1]) / 2, b = lane(z0, a), Z = b[1], m = E.per(Z);
    var at = function (along, up, side) { return E.at(b[0] + along * DIR[0] + (side || 0) * DIR[1], up, b[1] + along * DIR[1] - (side || 0) * DIR[0]); }, dark = P.figure, hull = P.body, w = function (v) { return Math.max(v * m, 0.7 * o.k); };
    if (at(-9, 0)[0] > o.W || at(9, 0)[0] < 0) return; x.lineCap = 'round';
    // its image in the water, and the two lines it leaves
    x.globalAlpha = 0.26; area(x, [at(-4.2, 0), at(-1.5, -0.5), at(1.5, -0.5), at(4.2, 0)], hull); x.fillStyle = hull; Q.limb(x, at(-0.2, -0.4), 0.17 * m, at(0, -1.25), 0.14 * m);
    [0.5, -0.5].forEach(function (s) { x.globalAlpha = 0.34; stroke(x, [at(-4.4, 0, 0.2 * s), at(-11, 0, 2.2 * s)], Math.max(0.05 * m, 0.6), P.sky[3]); }); x.globalAlpha = 1;
    var hip = lerp(-0.62, 0.10, smooth(u * 1.4)), lean = lerp(-0.34, 0.26, smooth(u * 1.25 - 0.18)), sho = [hip + lean, 0.93], hand = [sho[0] - lerp(0.58, 0.20, smooth(u * 1.9 - 0.85)), 0.62], sweep = lerp(1.35, -1.15, u), up = drive ? 0.02 : 0.32 * Math.sin(Math.PI * (c - 0.4) / 0.6) + 0.05;
    var oar = function (s) { var e = at(sweep, up, 2.75 * s), i = at(sweep * 0.80, up + 0.03, 2.30 * s); stroke(x, [at(hand[0], hand[1], 0.12 * s), at(-0.05, 0.42, 0.8 * s), e], w(0.055), hull); stroke(x, [i, e], w(0.16), RED); };
    oar(1);
    var L = [], j; for (j = 0; j <= 12; j++) L.push(at(lerp(-4.1, 4.1, j / 12), 0.24 * Math.sin(Math.PI * clamp(j / 12, 0.04, 0.96)) + 0.05)); for (j = 12; j >= 0; j--) L.push(at(lerp(-4.1, 4.1, j / 12), -0.03)); area(x, L, hull);
    stroke(x, [at(-3.6, 0.17), at(0, 0.27), at(3.8, 0.15)], w(0.05) * 0.8, CREAM);
    x.fillStyle = dark; var K = at((hip - 1.0) / 2 - 0.10, 0.62 + 0.16 * (1 - u)), Hp = at(hip, 0.34), Sh = at(sho[0], sho[1]); Q.limb(x, Hp, 0.13 * m, K, 0.10 * m); Q.limb(x, K, 0.10 * m, at(-1.15, 0.30), 0.07 * m); Q.limb(x, Hp, 0.15 * m, Sh, 0.17 * m);
    x.fillStyle = B.c; Q.limb(x, [lerp(Hp[0], Sh[0], 0.3), lerp(Hp[1], Sh[1], 0.3)], 0.155 * m, Sh, 0.175 * m); x.fillStyle = dark; stroke(x, [Sh, at(hand[0], hand[1])], w(0.11), dark);
    var hd = at(sho[0] - 0.05, 1.27); x.fillStyle = dark; x.beginPath(); x.arc(hd[0], hd[1], 0.15 * m, 0, TAU); x.fill(); x.fillStyle = CREAM; x.beginPath(); x.arc(hd[0], hd[1] - 0.02 * m, 0.155 * m, Math.PI, 0); x.fill(); oar(-1);
  }
  function glide(c) { if (c < 0.4) { var u = c / 0.4; return 0.8 * (u * u * u - u * u * u * u / 2); } u = 1 - (c - 0.4) / 0.6; return 1 - 0.6 * u * u; }
  // the finish: a low jetty and a small house on posts, with a window all round
  function tower(x, E, o, P, X, Z) {
    var at = function (a, u) { return E.at(X + a, u, Z); }, box = function (a, b, u, v, c) { var p = at(a, v), q = at(b, u); x.fillStyle = c; x.fillRect(p[0], p[1], q[0] - p[0], q[1] - p[1]); }, lit = mix(CREAM, P.sky[3], 0.35), dim = mix(P.far[0], P.near, 0.25), post = mix(P.near, P.tree, 0.4), i;
    x.globalAlpha = 0.22; box(-2.6, 2.6, -8.6, -4.2, lit); x.globalAlpha = 1;
    for (i = -11; i <= 11; i += 3.6) box(i - 0.16, i + 0.16, -0.4, 0.9, post); box(-12, 12, 0.8, 1.15, lit); for (i = -2; i <= 2; i += 2) box(i - 0.18, i + 0.18, 1.1, 4.3, post);
    box(-2.6, 2.6, 4.2, 8.4, lit); box(-2.6, -0.9, 4.2, 8.4, dim); box(-2.6, 2.6, 5.7, 7.1, mix(P.near, '#efbd78', P.id === 'noon' ? 0 : 0.35)); box(-3.2, 3.2, 8.4, 8.9, lit); box(1.7, 1.85, 8.9, 13, post); area(x, [at(1.85, 13), at(5.4, 12.6 + 0.2 * Math.sin(o.t * 1.6)), at(1.85, 11)], RED);
  }
  function lake(R, x, o, cam) {
    var P = R.pal, E = new Eye(o); R.lake(x, o.W, o.H, P, 9000, o.hor, cam, o.t); tower(x, E, o, P, -52, 150); buoys(x, E, o, P);
    BOATS.slice().sort(function (a, b) { return b.lane - a.lane; }).forEach(function (B) { sculler(x, E, o, P, B); });
  }

  /* ---------- the snow and the loipe ---------- */
  // It comes out of the wood, turns twice on the field and passes us to the right. In metres; the runners go from the first point to the last
  var LOIPE = curve([[-96, 170], [-52, 150], [0, 128], [34, 108], [47, 88], [36, 70], [10, 59], [-13, 50], [-19.5, 40], [-15, 31], [-3, 27], [10, 26.5], [26, 28], [60, 30], [170, 36]]), HERE = LOIPE.filter(function (p) { return p[0] <= 60 || p[1] > 40; }).pop()[2];
  function curve(L) { var o = [], len = 0, i, j; for (i = 0; i < L.length - 1; i++) { var p = L[Math.max(0, i - 1)], a = L[i], b = L[i + 1], q = L[Math.min(L.length - 1, i + 2)]; for (j = 0; j < 24; j++) { var t = j / 24, f = function (n) { return 0.5 * (2 * a[n] + (b[n] - p[n]) * t + (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n]) * t * t + (3 * a[n] - p[n] - 3 * b[n] + q[n]) * t * t * t); }, X = f(0), Z = f(1), e = o[o.length - 1]; if (e) len += Math.hypot(X - e[0], Z - e[1]); o.push([X, Z, len]); } } return o; }
  function along(s) { var L = LOIPE, a = 0, b = L.length - 1; s = clamp(s, 0, L[b][2]); while (b - a > 1) { var m = (a + b) >> 1; if (L[m][2] <= s) a = m; else b = m; } var p = L[a], q = L[b], u = (s - p[2]) / (q[2] - p[2] || 1), d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { X: lerp(p[0], q[0], u), Z: lerp(p[1], q[1], u), d: [(q[0] - p[0]) / d, (q[1] - p[1]) / d] }; }
  // s: metres before the point HERE, some way to the right of us, when we stop
  var RUNNERS = [{ s: 72, c: RED, lag: 0 }, { s: 77.5, c: CREAM, lag: 0.42 }, { s: 112, c: CREAM, lag: 0.15 }, { s: 143, c: CREAM, lag: 0.7 }, { s: 150, c: RED, lag: 0.3 }, { s: 214, c: CREAM, lag: 0.5 }];
  function runner(x, E, o, P, B) {
    var q = along(HERE - B.s + 5 * o.stroke), m = E.per(q.Z), at = function (a, u, side) { return E.at(q.X + a * q.d[0] - (side || 0) * q.d[1], u, q.Z + a * q.d[1] + (side || 0) * q.d[0]); }, w = Math.sin(TAU * (o.stroke * 1.5 + B.lag)), dark = P.figure, line = Math.max(0.05 * m, 0.55 * o.k);
    x.lineCap = 'round'; x.globalAlpha = P.night ? 0.34 : 0.22; var f = at(0, 0), sh = [f[0] - 1.5 * m, f[1] + 0.42 * m]; x.fillStyle = 'rgb(' + P.shadow + ')'; Q.limb(x, f, 0.10 * m, sh, 0.16 * m); x.globalAlpha = 1;
    var foot = function (a) { stroke(x, [at(a - 0.85, 0.03), at(a + 0.95, 0.03), at(a + 1.08, 0.12)], line, P.body); }, hip = at(-0.02, 0.92), sho = at(0.30, 1.40), leg = function (a) { var kn = at(0.20 + 0.45 * a, 0.50), ft = at(a, 0.08); x.fillStyle = dark; Q.limb(x, hip, 0.12 * m, kn, 0.085 * m); Q.limb(x, kn, 0.085 * m, ft, 0.06 * m); }, arm = function (a, side) { var h = at(0.42 + 0.50 * a, 1.02 + 0.16 * a, side); stroke(x, [sho, h], Math.max(0.11 * m, 0.7), dark); stroke(x, [h, at(-0.42 + 0.62 * a, 0, side)], line * 0.8, P.body); };
    foot(-0.42 * w); arm(-w, 0.1); leg(-0.42 * w); foot(0.42 * w); leg(0.42 * w); x.fillStyle = dark; Q.limb(x, hip, 0.14 * m, sho, 0.17 * m); x.fillStyle = B.c; Q.limb(x, [lerp(hip[0], sho[0], 0.32), lerp(hip[1], sho[1], 0.32)], 0.15 * m, sho, 0.18 * m);
    arm(w, -0.1); var h = at(0.40, 1.68); x.fillStyle = dark; x.beginPath(); x.arc(h[0], h[1], 0.135 * m, 0, TAU); x.fill(); x.fillStyle = B.c; x.beginPath(); x.arc(h[0], h[1] - 0.02 * m, 0.145 * m, Math.PI, 0); x.fill();
  }
  function side(E, off) { return LOIPE.map(function (p, i) { var q = LOIPE[Math.min(i + 1, LOIPE.length - 1)], r = LOIPE[Math.max(0, i - 1)], d = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1; return E.at(p[0] - off * (q[1] - r[1]) / d, 0, p[1] + off * (q[0] - r[0]) / d); }); }
  // a few firs, alone and in twos, far out on the field; the same ones that stand in the game
  var FIRS = [[-62, 118, 2, 11], [-55, 124, 0, 8], [70, 128, 1, 12], [79, 122, 3, 9], [18, 150, 4, 10], [-23, 88, 1, 8.5], [-28, 92, 4, 6], [74, 78, 2, 9], [-92, 96, 3, 11], [120, 110, 0, 11], [-130, 120, 1, 12], [150, 100, 2, 10], [-46, 58, 0, 8]];
  function snow(R, x, o, cam) {
    var P = R.pal, E = new Eye(o), W = o.W, H = o.H, k = o.k, hor = o.hor, i, px, top = hor - 8 * k, f = function (sx) { var w = sx + cam * 0.4; return hor + (2.5 * Math.sin(w / 150 + 2) + 1.4 * Math.sin(w / 61)) * k; }, dusk = P.night;
    x.save(); px = 150 / (150 - E.near); x.translate(E.cx, E.hz); x.scale(px, px); x.translate(-E.cx, -E.hz); strip(x, R.L.near, cam * 0.30, hor - 128, W); x.restore();          /* the wood, 150 metres away */ x.fillStyle = vgrad(x, top, H, [[0, mix(P.back[0], P.ground[0], 0.4)], [0.10, P.ground[0]], [dusk ? 0.34 : 0.45, P.ground[1]], [dusk ? 0.66 : 0.8, P.ground[2]], [1, P.ground[2]]]); x.beginPath(); x.moveTo(0, H); for (px = 0; px <= W + 8; px += 8) x.lineTo(px, f(px)); x.lineTo(W + 8, H); x.fill();
    // the field is not a table: a few long low rolls, each a soft shade
    [[-34, 66, 46, 3.2], [44, 41, 30, 1.7], [-16, 20.5, 17, 1.3], [17, 17.2, 13, 1.0]].forEach(function (q) { var a = E.at(q[0], 0, q[1]), m = E.per(q[1]), y1 = E.at(0, 0, q[1] - q[3])[1], l = q[2] * m; x.fillStyle = 'rgba(' + P.shadow + ',' + (dusk ? 0.13 : 0.07) + ')'; x.beginPath(); x.moveTo(a[0] - l, a[1]); x.bezierCurveTo(a[0] - l * 0.4, a[1] - (y1 - a[1]) * 0.5, a[0] + l * 0.3, a[1] - (y1 - a[1]) * 0.5, a[0] + l, a[1]); x.bezierCurveTo(a[0] + l * 0.4, y1, a[0] - l * 0.3, y1 + (y1 - a[1]) * 0.6, a[0] - l, a[1]); x.fill(); });
    var firs = FIRS.slice().sort(function (a, b) { return b[1] - a[1]; }), fir = function (q) { var T = R.trees[q[2]], T2 = R.treeShade[q[2]], p = E.at(q[0], 0, q[1]), z = q[3] * E.per(q[1]) / (T.h - 8); if (p[0] < -60 || p[0] > W + 60) return; x.save(); x.translate(p[0], p[1]); x.transform(1, 0.05, 1.4, -0.34, 0, 0); x.globalAlpha = dusk ? 0.24 : 0.17; x.drawImage(T2, -T.w * z / 2, -T.h * z + 3 * z, T.w * z, T.h * z); x.restore(); x.globalAlpha = 1; x.drawImage(T, p[0] - T.w * z / 2, p[1] - T.h * z + 4 * z, T.w * z, T.h * z); };
    firs.forEach(function (q) { if (q[1] > 60) fir(q); });
    // the prepared snow: a band a little lighter, and the two fine tracks in it
    var a = side(E, 1.9), b = side(E, -1.9); area(x, a.concat(b.reverse()), rgba(mix(P.ground[0], '#ffffff', dusk ? 0 : 0.5), dusk ? 0.30 : 0.62)); [0.32, -0.32].forEach(function (off) { var L = side(E, off), j; x.lineCap = 'butt'; for (j = 0; j < L.length - 1; j += 3) stroke(x, L.slice(j, j + 4), clamp(0.10 * E.per(LOIPE[j][1]), 0.45, 1.6) * k, 'rgba(' + P.shadow + ',' + (dusk ? 0.75 : 0.42) + ')'); });
    // small flags on both sides
    var things = [], len = LOIPE[LOIPE.length - 1][2]; for (i = 0; i * 19 < len; i++) (function (q, i) { [2.6, -2.6].forEach(function (s, n) { if ((i + n) % 2) return; var X = q.X - s * q.d[1], Z = q.Z + s * q.d[0]; if (X < -18 && Z < 50) return;          /* not where the tall fir would half hide it */ things.push([Z, function () { var m = E.per(Z), p = E.at(X, 0, Z), u = 1.45 * m, c = n ? RED : '#2f6fb0'; if (p[0] < -9 || p[0] > W + 9) return; stroke(x, [p, [p[0], p[1] - u]], Math.max(0.05 * m, 0.55), P.body); area(x, [[p[0], p[1] - u], [p[0] + 0.55 * m, p[1] - u * 0.86 + 0.06 * m * Math.sin(o.t * 1.7 + i)], [p[0], p[1] - u * 0.70]], c); }]); }); })(along(i * 19 + 9), i);
    if (o.range) things.push([84, function () { range(x, E, o, P); }]);
    RUNNERS.forEach(function (B) { var q = along(HERE - B.s + 5 * o.stroke); if (!dusk && B.c === CREAM) B = Object.assign({}, B, { c: '#2f6fb0' }); things.push([q.Z, function () { runner(x, E, o, P, B); }]); }); firs.forEach(function (q) { if (q[1] <= 60) things.push([q[1], function () { fir(q); }]); });
    things.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (q) { q[1](); }); x.globalAlpha = 1;
  }
  // biathlon: five white boards on a low bank of snow, and three who lie and stand before them
  function range(x, E, o, P) {
    var Z = 92, at = function (a, u, z) { return E.at(a - 6, u, z || Z); }, i, j; area(x, [at(-17, 0), at(-15, 2.6), at(15, 2.6), at(17, 0)], mix(P.ground[1], P.ground[2], 0.5)); stroke(x, [at(-15, 2.6), at(15, 2.6)], 1, P.ground[0]);
    for (i = -2; i <= 2; i++) { var a = at(i * 5.6 - 1.9, 2.0), b = at(i * 5.6 + 1.9, 0.8), m = E.per(Z); x.fillStyle = '#fffaf2'; x.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); x.fillStyle = P.body; for (j = -2; j <= 2; j++) { var c = at(i * 5.6 + j * 0.68, 1.4); x.beginPath(); x.arc(c[0], c[1], Math.max(0.24 * m, 0.6), 0, TAU); x.fill(); } }
  }

  window.Course = { Eye: Eye, draw: function (R, o) {
    var x = R.x, cam = -(o.D || 0) * PACE, win = R.world === 'winter'; x.save(); land(R, x, o, cam); if (win) snow(R, x, o, cam); else lake(R, x, o, cam); x.lineCap = 'butt'; R.air(x, o.W, o.H, o.hor, o.t, R.pal, win); x.restore();
  } };
})();
