/* Olympics Dash, Aerials: the other places to stand, for the replays. The live camera stays in aerials-venue.js, a side elevation. From here the same hill, the same
   skier and the same snow are seen from another side: a camera as an architect sets one up, with a level horizon, upright verticals and a shifted lens. It stands still, or glides level.
     front   down the hill, face on: the ramp behind, up into the stars, and down toward us
     low     the same, down at the snow: they land and come at us
     gate    from the start: the hill drops away to the ramp, and they go up it and over the edge, against the valley
     over    straight overhead: the shadow draws in to meet the skis, and then the line they leave
     moon    a long lens from the side: the hang at the top, in front of the moon
   In aerials-venue.js: far, the whole flight, and snow, close beside the landing.
   A plate here is { view, x, y, s }: the point in the middle of the picture, and pixels to a metre, both where the subject is. So it can be scaled and moved like any other plate. */
(function () {
  'use strict';
  var Q = Scene.kit, A = AerialJump, hill = A.hill, V = Venue.prototype, P = Venue.P, B = A.B, hash = Q.hash, lerp = Q.lerp, clamp = Q.clamp, smooth = Q.smooth, rgba = Q.rgba, poly = Q.poly, limb = Q.limb, tile = Q.tile, TAU = Math.PI * 2, NEAR = -6.5, FAR = 11, TABLE = hill.table, FOOT = -6.657;
  // Colours: the hill's own palette (Venue.P), read again for every picture, since the hour of the day may change. What the palette does not name yet has its evening value here.
  var HERE = { moon: '#ffeed2', mark: '47,111,176', line: '#2f6fb0', edge: '#fffaf0', brow: '#fff6e6', lamp: '#fff4d6', lampOn: 1, cream: Q.CREAM, folkShade: 'rgba(12,20,60,.30)', hats: ['#e8623f', Q.CREAM, '#e0a75a', '#74b3b8', '#7d9fd6'],
    cast: '#7d7fae', track: '#b3b3d6', furrow: '#8285b8', crown: ['#7c80b4', '#a9a5c8'], disc: 'rgba(255,232,214,.15)', halo: '255,226,190' };
  function hour() { P = Object.assign({}, HERE, Venue.P); }
  function mix(a, b, t) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), c = function (s) { return Math.round(lerp((p >> s) & 255, (q >> s) & 255, t)); }; return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); }
  function vgrad(x, y0, y1, stops) { var g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function unit(a) { var n = Math.sqrt(dot(a, a)); return [a[0] / n, a[1] / n, a[2] / n]; }
  function ground(x) { return x < FOOT ? hill.before(x).y : x < 0.5 ? TABLE : hill.on(x).y; }        // the snow itself, without the ramp
  function down(s) { var D = hill.down, lo = 0, hi = D.length - 1, m, t; if (s >= D[hi].s) return D[hi].x; while (hi - lo > 1) { m = (lo + hi) >> 1; if (D[m].s > s) hi = m; else lo = m; } t = (s - D[lo].s) / (D[hi].s - D[lo].s); return lerp(D[lo].x, D[hi].x, t); }

  /* ---------- the cameras ----------
     r, u, d: to the right, up, and away from us, in the hill's own axes (x down the hill, y up, z to the far side). Right is always u x d, so the hill is turned and never mirrored.
     eye: where it stands. at: how far off the subject is, where s counts. */
  var LOOK = {
    front: { u: [0, 1, 0], d: [-1, 0, 0], eye: [50, -4, 0], at: 50 },
    low: { u: [0, 1, 0], d: [-1, 0, 0], eye: [54, -19.6, -1.6], at: 38 },
    gate: { u: [0, 1, 0], d: [1, 0, 0], eye: [-33, 6, 0], at: 33 },
    over: { u: [-1, 0, 0], d: [0, -1, 0], eye: [12, 48, 0], at: 58 }
  };
  Object.keys(LOOK).forEach(function (k) { var L = LOOK[k]; L.r = cross(L.u, L.d); L.name = k; });
  var LIGHT = unit([0.14, -1, -0.30]);              // the floodlights stand along the far side, so shadows fall toward the near one, and a little down the hill

  // a point of the hill in the picture: [across, down, pixels to a metre there]
  V.pin = function (x, y, z) { var L = this.lens, c = this.cam, e = L.eye, v = [x - e[0], y - e[1], z - e[2]], k = c.s * L.at / Math.max(1.5, dot(v, L.d)); return [this.W / 2 + dot(v, L.r) * k - (c.x - dot(e, L.r)) * c.s, this.H / 2 - dot(v, L.u) * k + (c.y - dot(e, L.u)) * c.s, k]; };
  // what V.athlete asks for when it is seen from here (this.turned): the body's own three directions as this camera sees them, and where the hips are
  V.face = function (u, f, r, o) { var F = this.turned, m = function (v) { return [dot(v, F.r), dot(v, F.u), dot(v, F.d)]; }, h = F.hips || F.pin(o.x, o.y, 0); return [m(u), m(f), m(r), h[0], h[1]]; };
  function middle(o) { if (o.com) return [o.com[0], o.com[1]]; var q = A.turn(o.phi, o.J.com); return [o.x + q[0] * B, o.y + q[1] * B]; }
  function how(j) { return j.quiet && !j.told ? 1 : j.grade(); }          // no word from their phone: the plain clean landing that everybody saw
  function bare(o) { return o.ski ? Object.assign({}, o, { ski: null }) : o; }
  V.skier = function (x, o, who) {
    var self = this, L = this.lens, c = middle(o), e = L.eye, d = unit([c[0] - e[0], c[1] - e[1], -e[2]]), r = unit(cross(L.u, d)), cam = this.cam, h = this.pin(o.x, o.y, 0), k = this.pin(c[0], c[1], 0)[2];
    this.turned = { r: r, u: cross(d, r), d: d, hips: h }; this.sunX = (L.name === 'gate' ? 1 : -1) * (P.sunX || 1); this.cam = { x: 0, y: 0, s: k }; this.athlete(x, bare(o), who); self.cam = cam; this.turned = null; this.sunX = 1;
  };
  // the skier's own shadow, turning over as they turn over. It lies off to the side by as much as they are high, and comes in to meet the skis
  V.cast = function (x, o) {
    var L = this.lens, c = middle(o), s = 0, i, gx, up = c[1] - ground(c[0]); for (i = 0; i < 12; i++) { gx = c[0] + LIGHT[0] * s; s = (c[1] - ground(gx)) / -LIGHT[1]; } if (gx < 0.6 && o.phase === 'air') return;
    var a = hill.on(gx).a, n = [-Math.sin(a), Math.cos(a), 0], nl = dot(n, LIGHT), flat = function (v) { var q = dot(LIGHT, v) / nl; return [v[0] - n[0] * q, v[1] - n[1] * q, v[2] - n[2] * q]; }, cam = this.cam, p = this.pin(gx, ground(gx), LIGHT[2] * s), q = A.turn(o.phi, o.J.com), k = p[2], R = flat(L.r), U = flat(L.u), was = this.flat;
    this.turned = { r: R, u: U, d: L.d, hips: [p[0] - (q[0] * R[0] + q[1] * R[1]) * B * k, p[1] + (q[0] * U[0] + q[1] * U[1]) * B * k] }; this.cam = { x: 0, y: 0, s: k }; this.flat = mix(P.lit, P.cast, lerp(0.92, 0.34, smooth((up - 1) / 13))); this.athlete(x, bare(o), { main: P.cast }); this.flat = was; this.cam = cam; this.turned = null;
  };
  // the snow of the run and the ramp, each flake where it really is; and the powder of the landing, by its own brush (V.powder)
  V.flurry = function (x, t) {
    var L = this.jump.flakes(), T = this.jump.time(t), i, f; if (this.reduced) return; x.fillStyle = 'rgb(' + P.flake + ')';
    for (i = 0; i < L.length; i++) { f = L[i]; var q = T - f.t0; if (q < 0 || q > f.l) continue; var e = (1 - Math.exp(-1.5 * q)) / 1.5, p = this.pin(f.x + f.vx * e, f.y + f.vy * e - 3.6 * q * q, f.z * (1 + 1.6 * e)); x.globalAlpha = clamp((1 - q / f.l) * 1.6, 0, 1) * 0.92; x.beginPath(); x.arc(p[0], p[1], Math.max(0.6, f.r * p[2]), 0, TAU); x.fill(); } x.globalAlpha = 1;
  };

  /* ---------- what they leave on the snow ----------
     Two clean lines for a landing that was held; a ski in the air leaves only one, sitting back drags them apart, a hand draws a third, and a tumble a hollow and one broad furrow. */
  V.tracks = function (x, t) {
    var j = this.jump, self = this, g = how(j), n, i, L = [], T = Math.min(t, j.touch + j.rest) - j.touch; if (T <= 0) return; n = Math.min(90, Math.ceil(T / 0.04)); for (i = 0; i <= n; i++) L.push([down(j.trail(T * i / n).s), T * i / n]);
    var line = function (z, wide, col, from, to) { var on = false; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = col; x.beginPath(); L.forEach(function (q) { if (q[1] < (from || 0) || q[1] > (to === undefined ? 99 : to)) return; var p = self.pin(q[0], ground(q[0]) + 0.02, typeof z === 'function' ? z(q[1]) : z); if (on) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); on = true; x.lineWidth = Math.max(1, wide * p[2]); }); if (on) x.stroke(); }, blue = P.track, deep = P.furrow;
    x.save(); if (this.lens.name !== 'over') { x.beginPath(); x.rect(0, this.pin(0.6, ground(0.6), 0)[1], this.W, this.H * 2); x.clip(); }          // nothing on the snow shows above its edge
    if (g === 5) { var gone = A.OVER, hx = down(j.trail(gone + 0.06).s).x + 0.4, h = self.pin(hx, ground(hx), 0), snake = function (u) { return Math.sin((u - gone) * 5) * 0.28 * Math.exp(-(u - gone)); }; [-1, 1].forEach(function (k) { line(function (u) { return k * (0.17 + 0.16 * smooth(u / 0.12) * (1 - smooth((u - 0.2) / 0.16)) + 0.2 * smooth((u - 0.42) / 0.18)); }, 0.10, deep, 0, gone + 0.05); }); x.fillStyle = blue; if (T > gone && this.lens.name === 'over') { x.beginPath(); x.ellipse(h[0], h[1], 0.95 * h[2], 1.35 * h[2], 0, 0, TAU); x.fill(); } line(snake, 0.95, blue, gone); line(function (u) { return snake(u) - 0.22; }, 0.34, deep, gone); x.restore(); return; }
    var apart = function (u) { return 0.17 + (g === 3 ? 0.30 * smooth(u / 0.25) * (1 - smooth((u - 1.1) / 0.5)) : g === 4 ? 0.12 : 0); }, sway = function (u) { return g === 3 ? 0.22 * Math.sin(u * 8) * Math.exp(-u) : 0; };
    [-1, 1].forEach(function (k) { var z = function (u) { return sway(u) + k * apart(u); }; if (g === 2 && k < 0) { line(z, 0.10, deep, 0, 0.12); line(z, 0.10, deep, 0.95); } else line(z, 0.10, deep); }); if (g === 4) line(-0.95, 0.20, blue, 0.05, 0.85); x.restore();
  };
  V.landing = function (x, t, o, who) { var self = this, at = function (a, b, c) { return self.pin(a, b, c); }, snow = this.thrown(t); this.tracks(x, t); this.cast(x, o); this.flurry(x, t); this.powder(x, snow, true, at); if (o.ski) this.loose(x, o); this.skier(x, o, who); this.powder(x, snow, false, at); };
  V.loose = function (x, o) { var c = Math.cos(o.ski.a), s = Math.sin(o.ski.a), a = this.pin(o.ski.x - 0.42 * B * c, o.ski.y - 0.42 * B * s, 0.5), b = this.pin(o.ski.x + 0.54 * B * c, o.ski.y + 0.54 * B * s, 0.8); x.fillStyle = P.body; limb(x, a, 0.030 * B * a[2], b, 0.026 * B * b[2]); if (o.left) { var q = o.left, e = this.pin(q.x, q.y, 0.25), f = this.pin(q.x + Math.cos(q.a) * q.n * B, q.y + Math.sin(q.a) * q.n * B, 0.25); limb(x, e, 0.026 * B * e[2], f, 0.028 * B * f[2]); } };

  /* ---------- straight overhead ---------- */
  var SPRUCE = null; function crowns(d) {          // three spruces from above: four tiers of branches, the light on their right
    var key = d + P.id + P.tree; if (SPRUCE && SPRUCE.key === key) return SPRUCE; SPRUCE = [0, 1, 2].map(function (n) { return tile(120, 120, d, function (x) { [1, 0.76, 0.52, 0.28].forEach(function (k, i) { var N = 11 - i, a, r, m, star = function (dx, dy, c) { x.fillStyle = c; x.beginPath(); for (m = 0; m < N * 2; m++) { a = m / N * Math.PI + n + i * 0.7; r = (m % 2 ? 0.66 : 1 - 0.16 * hash(m + n * 31 + i * 7)) * 52 * k; x[m ? 'lineTo' : 'moveTo'](60 + Math.cos(a) * r + dx, 60 + Math.sin(a) * r + dy); } x.closePath(); x.fill(); }; star(1.4, -1.4, P.crown[i ? 1 : 0]); star(-1.4, 1.4, mix(P.tree, P.hill, i * 0.13)); }); }); }); SPRUCE.key = key; return SPRUCE;
  }
  function strip(self, x, z0, z1, a, b, style) { var n = [], f = [], v; for (v = a; ; v = Math.min(b, v + 0.8)) { n.push(self.pin(v, ground(v), z0)); f.push(self.pin(v, ground(v), z1)); if (v >= b) break; } x.fillStyle = style; poly(x, n.concat(f.reverse())); }
  function hollow(self, x, a, b, dark) { var y0 = self.pin(a, ground(a), 0)[1], y1 = self.pin(b, ground(b), 0)[1]; if (Math.abs(y1 - y0) < 1) return; strip(self, x, NEAR, FAR, a, b, vgrad(x, y0, y1, [[0, 'rgba(' + P.shadow + ',0)'], [0.5, 'rgba(' + P.shadow + ',' + dark + ')'], [1, 'rgba(' + P.shadow + ',0)']])); }        // the shade that gives the snow its form
  function lines(self, x, wide) { x.lineCap = 'butt'; x.strokeStyle = 'rgba(' + P.mark + ',.42)'; for (var v = 3.5; v < 21; v += 3) { var p = self.pin(v, ground(v), NEAR + 2), e = self.pin(v, ground(v), FAR - 3); x.lineWidth = Math.max(1, wide * p[2]); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(e[0], e[1]); x.stroke(); } }
  V.above = function (x, t, o, who) {
    var self = this, W = this.W, H = this.H, a = -26, b = 62, i, p, v; x.fillStyle = P.cut[3]; x.fillRect(0, 0, W, H);
    // the near side falls away from the light in bands, as it does in the side view; on the far side is the wood
    for (i = 0; i < 9; i++) strip(this, x, lerp(-15, NEAR - 0.7, i / 8), NEAR + 1, a, b, mix(P.cut[3], P.cut[1], Math.pow(i / 8, 1.6))); strip(this, x, FAR - 1, FAR + 2, a, b, P.cut[2]); strip(this, x, NEAR, FAR, a, b, P.lit2); strip(this, x, NEAR + 1.6, FAR - 2.2, a, b, P.lit); hollow(this, x, 0.5, 4.5, 0.13); hollow(this, x, 17, 31, 0.12); lines(this, x, 0.08);
    // the ramp: its shadow, then its running surface, brighter as it steepens to the lip
    var top = function (v) { return hill.before(Math.min(0, v)).y; }; x.fillStyle = 'rgba(' + P.shadow + ',.20)'; poly(x, [this.pin(-5, TABLE, -2.5), this.pin(-1.5, TABLE, -3.3), this.pin(1.2, ground(1.2), -4.0), this.pin(1.2, ground(1.2), 1.0), this.pin(0.4, TABLE, 2.5)]);
    var ramp = function () { for (i = 0; i < 14; i++) { v = lerp(FOOT, 0, i / 14); var w = lerp(FOOT, 0, (i + 1) / 14); x.fillStyle = mix(P.cut[0], P.edge, Math.pow((i + 0.5) / 14, 0.8)); p = [self.pin(v, top(v), -2.5), self.pin(v, top(v), 2.5), self.pin(w, top(w), 2.5), self.pin(w, top(w), -2.5)]; p[2][1] += 0.7; p[3][1] += 0.7; poly(x, p); }
      x.strokeStyle = P.line; [0, -0.55].forEach(function (v) { var l = self.pin(v, top(v), -2.5), r = self.pin(v, top(v), 2.5); x.lineWidth = Math.max(1.4, 0.11 * l[2]); x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(r[0], r[1]); x.stroke(); }); };
    ramp();
    // trees and people along the edge
    for (i = 0; i < 46; i++) { v = -24 + i * 1.85 + hash(i + 5100) * 1.2; var near = i % 3 !== 1, z = near ? NEAR - 4.2 - Math.pow(hash(i + 5200), 1.4) * 9 : FAR + 2.6 + hash(i + 5200) * 7, r = lerp(1.0, 1.9, hash(i + 5300)); p = this.pin(v, ground(v) + (near ? -2.5 : 2), z); if (p[0] < -90 || p[0] > W + 90 || p[1] < -90 || p[1] > H + 90) continue; r *= p[2];
      x.save(); x.translate(p[0], p[1]); x.rotate(-1.92); x.drawImage(this.treeShade[i % 5], -r * 0.95, -r * 3.6, r * 1.9, r * 3.7); x.restore(); x.drawImage(crowns(this.dpr)[i % 3], p[0] - r, p[1] - r, r * 2, r * 2); }
    var joy = this.cheering(); [[9, 2], [13.4, 3], [19.5, 2], [25, 4], [33, 3]].forEach(function (g, k) { for (var n = 0; n < g[1]; n++) { var h = hash(k * 11 + n + 5400), q = self.pin(g[0] + n * 0.95, ground(g[0]) - 0.6, NEAR - 1.1 - h * 1.1), c = q[2], up = joy && h > 0.3 ? joy : 0; if (q[1] < -40 || q[1] > H + 40) continue; x.fillStyle = P.folkShade; poly(x, [[q[0] - 0.1 * c, q[1] - 0.24 * c], [q[0] - 1.5 * c, q[1] + 0.35 * c], [q[0] - 1.35 * c, q[1] + 0.7 * c], [q[0] + 0.1 * c, q[1] + 0.26 * c]]); x.fillStyle = P.body; if (up) [-1, 1].forEach(function (s) { limb(x, [q[0] + 0.1 * c, q[1] + s * 0.36 * c], 0.09 * c, [q[0] + (0.2 + 0.4 * up) * c, q[1] + s * 0.42 * c], 0.07 * c); }); x.beginPath(); x.ellipse(q[0], q[1], 0.24 * c, 0.42 * c, 0, 0, TAU); x.fill(); x.fillStyle = mix(P.hats[(k * 2 + n) % 5], P.body, 0.22); x.beginPath(); x.arc(q[0] + 0.03 * c, q[1], 0.20 * c, 0, TAU); x.fill(); x.fillStyle = P.cream; x.beginPath(); x.arc(q[0] + 0.03 * c, q[1], 0.07 * c, 0, TAU); x.fill(); } });
    this.landing(x, t, o, who);
  };

  // the sky as it is from here: without the small moon of the side view, and with the sun of the day only where it really stands. at: how far across, if it is in the picture
  V.open = function (x, at) { var H = Venue.P, sun = H.sun; if (sun) H.sun = at ? [at, sun[1], sun[2]] : null; this.moon = -999; this.sky(x); this.moon = 0; if (sun) H.sun = sun; };
  // the valley and its mountains, as a backdrop: hz, where its woods meet the sky; k, how large
  V.vista = function (x, cam, hz, k) { var W = this.W, c = this.cam; this.cam = cam; x.save(); x.translate(W / 2, hz); x.scale(k, k); if (k < 1) { this.W = W / k; } x.translate(-this.W / 2, -this.H * 0.70 - 24); this.distance(x); x.restore(); this.W = W; this.cam = c; };

  /* ---------- face on, from down the hill ---------- */
  V.fromBelow = function (x, t, o, who) {
    var self = this, W = this.W, H = this.H, c = this.cam, i, v, p, z, stop = this.lens.eye[0] - 1.6, lip = this.pin(0, TABLE, 0), k0 = lip[2], L = [], F = []; this.cam = { x: 3, y: 6, s: this.PX }; this.open(x); this.cam = c;
    // the mountain above: a peak against the last light, and the wood coming down to the table
    x.save(); z = k0 / 21; x.drawImage(this.L.far, W / 2 - 236 * z, lip[1] - 236 * z, this.L.far.w * z, this.L.far.h * z); x.restore();
    var ridge = function (px, q) { return lip[1] - q * k0 * (2.6 + 0.9 * Math.sin(px / W * 5 + q * 2) + 0.45 * Math.sin(px / W * 13 + 1 + q)); };
    [[1.7, mix(P.near, P.hill, 0.75), 0.62], [1.0, P.near, 1]].forEach(function (q, n) { for (i = 0; i < 26; i++) { var px = (i + hash(i + 6100 + n * 50)) / 26 * W, T = self.plain[i % 5], h = lerp(2.2, 4.6, hash(i + 6200 + n * 50)) * k0 * q[2]; if (n && Math.abs(px - W / 2) < 3.6 * k0) continue; x.drawImage(T, px - T.w * h / T.h / 2, ridge(px, q[0]) - h * 0.94, T.w * h / T.h, h); } x.fillStyle = q[1]; x.beginPath(); x.moveTo(-2, H); for (i = -2; i <= W + 6; i += 6) x.lineTo(i, ridge(i, q[0])); x.lineTo(W + 6, H); x.fill(); });
    // the hill coming down to us, the near side falling away into the blue, the far side into the wood
    for (v = 0.5; v <= stop; v += 0.75) { L.push(self.pin(v, ground(v), NEAR)); F.push(self.pin(v, ground(v), FAR)); } x.fillStyle = vgrad(x, lip[1], H, [[0, P.cut[2]], [0.35, P.cut[3]], [1, P.cut[4]]]); poly(x, [[-5, lip[1] + 0.4 * k0]].concat(L, [[L[L.length - 1][0], H + 9], [-5, H + 9]])); x.fillStyle = vgrad(x, lip[1], H, [[0, P.near], [1, P.cut[4]]]); poly(x, F.concat([[W + 5, H + 9], [W + 5, lip[1] - 0.5 * k0]]));
    strip(this, x, NEAR, FAR, 0.5, stop, P.lit2); strip(this, x, NEAR + 1.6, FAR - 2.2, 0.5, stop, P.lit); hollow(this, x, 0.5, 4, 0.16); hollow(this, x, 18, 32, 0.13); lines(this, x, 0.05); x.strokeStyle = P.brow; x.lineJoin = 'round'; x.lineWidth = Math.max(1, 0.05 * k0); x.beginPath(); L.forEach(function (q, i) { x[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); x.stroke();
    var up = o.phase === 'run' || o.phase === 'wait' || o.com && o.com[0] < 0.2; if (up) this.skier(x, o, who); this.lamp(x, -9.5); this.wall(x); if (up) this.flurry(x, t); this.lamp(x, 29.5);
    for (i = 0; i < 22; i++) { v = lerp(2, stop - 9.4, i / 21); var near = hash(i + 6500) < 0.5; z = near ? NEAR - 3 - hash(i + 6600) * 7 : FAR + 3 + hash(i + 6600) * 8; p = this.pin(v, ground(v) - (near ? 2.4 : -0.5), z); var T = this.trees[i % 5], h = lerp(4.6, 7.4, hash(i + 6700)) * p[2]; if (p[0] < -120 || p[0] > W + 120 || p[2] > 5 * k0) continue; x.save(); if (!near) { x.translate(p[0] * 2, 0); x.scale(-1, 1); } x.drawImage(T, p[0] - T.w * h / T.h / 2, p[1] - h, T.w * h / T.h, h); x.restore(); }
    if (!up) this.landing(x, t, o, who); this.cam = { x: 0, y: 0, s: this.PX }; this.snowAir(x, t); this.cam = c;
  };
  V.wall = function (x) {          // the ramp from below: the high cut end, and the lip with its blue line
    var a = this.pin(0, 0, -2.5), b = this.pin(0, 0, 2.5), c = this.pin(0.42, TABLE, 2.5), d = this.pin(0.42, TABLE, -2.5), s = a[2], y; x.fillStyle = 'rgba(' + P.shadow + ',.30)'; poly(x, [d, c, this.pin(3.2, ground(3.2), 1), this.pin(3.2, ground(3.2), -4.2)]);
    x.fillStyle = vgrad(x, a[1], c[1], [[0, P.cut[0]], [0.5, P.cut[1]], [1, mix(P.cut[1], P.cut[2], 0.5)]]); poly(x, [a, b, c, d]); x.strokeStyle = 'rgba(' + P.shadow + ',.18)'; x.lineWidth = 1; x.beginPath(); for (y = 0.55; y < -TABLE; y += 0.55) { var q = y / -TABLE, l = lerp(a[1], c[1], q); x.moveTo(lerp(a[0], d[0], q), l); x.lineTo(lerp(b[0], c[0], q), l); } x.stroke();
    x.fillStyle = P.edge; x.fillRect(a[0] - 0.05 * s, a[1] - 0.16 * s, b[0] - a[0] + 0.1 * s, 0.18 * s); x.fillStyle = P.line; x.fillRect(a[0] - 0.05 * s, a[1] + 0.02 * s, b[0] - a[0] + 0.1 * s, 0.12 * s);
  };
  V.lamp = function (x, at) {
    var z = FAR + 2.5, g = this.pin(at, ground(at), z), T = this.pin(at, ground(at) + 12, z), s = g[2], w = 0.95 * s, px = g[0], y0 = g[1], y1 = T[1]; if (px < -90 || px > this.W + 90) return; x.strokeStyle = P.tree; x.lineCap = 'butt'; x.lineWidth = Math.max(1.3, 0.13 * s); x.beginPath(); x.moveTo(px - 0.22 * s, y0 + 4); x.lineTo(px - 0.10 * s, y1); x.moveTo(px + 0.22 * s, y0 + 4); x.lineTo(px + 0.10 * s, y1); x.stroke();
    x.fillStyle = P.tree; x.fillRect(px - w, y1 - 0.75 * s, w * 2, 0.8 * s); x.fillStyle = P.lamp; for (var r = 0; r < 2; r++) for (var c = 0; c < 4; c++) { x.beginPath(); x.arc(px - w + (c + 0.5) * w / 2, y1 - 0.55 * s + r * 0.37 * s, 0.145 * s, 0, TAU); x.fill(); } if (!P.lampOn) return; x.save(); x.globalAlpha = Math.min(1, P.lampOn); x.globalCompositeOperation = 'lighter'; var k = 7.5 * s; x.drawImage(this.lampGlow, px - k / 2, y1 - 0.4 * s - k / 2, k, k); x.restore();
  };

  /* ---------- from the start gate, looking out over the valley ---------- */
  V.overEdge = function (x, t, o, who) {
    var self = this, W = this.W, H = this.H, c = this.cam, i, v, w, p, edge = this.pin(0.5, TABLE, 0), k0 = edge[2], gone = o.phase === 'air' && o.com[0] > 0 || o.phase === 'out', from = this.lens.eye[0] + 1.6, hz = this.H / 2 + (c.y - this.lens.eye[1]) * c.s;
    this.cam = { x: 47, y: 6, s: this.PX }; this.open(x, 0.2); this.vista(x, { x: 47, y: 6, s: this.PX }, lerp(hz, edge[1], 0.42), k0 / 25); this.cam = c; if (gone) { this.flurry(x, t); this.skier(x, o, who); }
    // the run, falling away from our feet to the flat, and the edge; beyond that there is only air. Trees stand along it, the lamps on our left
    var Nn = [], Fr = []; for (v = from; v <= 0.5; v += 0.5) { Nn.push(this.pin(v, ground(v), NEAR)); Fr.push(this.pin(v, ground(v), FAR)); }
    x.fillStyle = vgrad(x, edge[1], H, [[0, P.near], [1, P.cut[4]]]); poly(x, [[-5, H + 9], [-5, edge[1] - 0.4 * k0]].concat(Fr.slice().reverse(), [[Fr[0][0], H + 9]])); x.fillStyle = vgrad(x, edge[1], H, [[0, P.cut[2]], [1, P.cut[3]]]); poly(x, [[W + 5, H + 9], [W + 5, edge[1] + 0.6 * k0]].concat(Nn.slice().reverse(), [[Nn[0][0], H + 9]]));
    strip(this, x, NEAR, FAR, from, 0.5, P.lit2); strip(this, x, NEAR + 1.6, FAR - 2.2, from, 0.5, P.lit); hollow(this, x, -21, -11, 0.17); hollow(this, x, from, -23, 0.10);
    [[-2, FAR + 5.5, 2, 6], [-4, NEAR - 3.4, 1, 6.4], [-8, FAR + 3, 0, 7], [-10, NEAR - 3.0, 3, 6.0], [-13, FAR + 4, 3, 6.4], [-15, NEAR - 4.6, 4, 6.8]].forEach(function (f) { var T = self.trees[f[2]], q = self.pin(f[0], ground(f[0]) - 0.6, f[1]), h = f[3] * q[2]; x.drawImage(T, q[0] - T.w * h / T.h / 2, q[1] - h, T.w * h / T.h, h); }); this.lamp(x, -9.5);
    // the ramp from behind: a tongue of snow that curls up to the lip, lightest where it stands steepest and takes the light
    x.fillStyle = 'rgba(' + P.shadow + ',.24)'; poly(x, [this.pin(FOOT, TABLE, -2.5), this.pin(0, TABLE, -2.5), this.pin(0.5, TABLE, -4.1), this.pin(-3, TABLE, -3.2)]); for (i = 0; i < 20; i++) { var q = (i + 0.5) / 20; v = lerp(FOOT, 0, i / 20); w = lerp(FOOT, 0, (i + 1) / 20); p = [this.pin(v, hill.before(v).y, 2.5), this.pin(v, hill.before(v).y, -2.5), this.pin(w, hill.before(w).y, -2.5), this.pin(w, hill.before(w).y, 2.5)]; p[2][1] -= 0.8; p[3][1] -= 0.8; x.fillStyle = q < 0.35 ? mix(P.lit, P.cut[0], smooth(q / 0.35) * 0.7) : mix(mix(P.lit, P.cut[0], 0.7), P.edge, smooth((q - 0.35) / 0.6)); poly(x, p); }
    x.strokeStyle = P.line; [0, -0.42].forEach(function (v) { var y = hill.before(v).y, l = self.pin(v, y, 2.5), r = self.pin(v, y, -2.5); x.lineWidth = Math.max(1.4, 0.11 * l[2]); x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(r[0], r[1]); x.stroke(); });
    x.strokeStyle = rgba(P.furrow, 0.55); x.lineCap = 'round'; [-0.17, 0.17].forEach(function (z) { var end = gone ? 0 : Math.min(0, o.ground ? o.ground.x : o.x), on = false; x.beginPath(); for (v = self.lens.eye[0] + 5; v < end + 0.5; v += 0.5) { p = self.pin(Math.min(v, end), hill.before(Math.min(v, end)).y, z); x.lineWidth = Math.max(1, 0.05 * p[2]); x[on ? 'lineTo' : 'moveTo'](p[0], p[1]); on = true; } x.stroke(); });
    if (!gone) { this.skier(x, o, who); this.flurry(x, t); } this.cam = { x: 0, y: 0, s: this.PX }; this.snowAir(x, t); this.cam = c;
  };

  /* ---------- the long lens: only sky, the peaks far below, and the moon grown large behind the top of the flight ---------- */
  V.moonlit = function (x, t, o, who, c) {
    var W = this.W, H = this.H, R = c.moon * c.s, mx = W / 2 + (c.mx - c.x) * c.s, my = H / 2 - (c.my - c.y) * c.s, z = 1.7 * c.s / 55, lean = -0.42; this.cam = { x: 8, y: 6, s: this.PX }; this.open(x);
    var g = x.createRadialGradient(mx, my, R * 0.8, mx, my, R * 2.3); g.addColorStop(0, 'rgba(' + P.halo + ',.26)'); g.addColorStop(1, 'rgba(' + P.halo + ',0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (P.sun) { x.fillStyle = P.moon; x.beginPath(); x.arc(mx, my, R, 0, TAU); x.fill(); } else { x.save(); x.translate(mx, my); x.rotate(lean); x.fillStyle = P.disc; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.fillStyle = P.moon; x.beginPath(); x.arc(0, 0, R, -Math.PI / 2, Math.PI / 2); x.ellipse(0, 0, R * 0.62, R, 0, Math.PI / 2, -Math.PI / 2, true); x.fill(); x.restore(); }          // by day it is the sun that stands behind them
    this.vista(x, { x: 8, y: 6, s: this.PX }, H * (W < 300 ? 1.10 : 1) + 26 * z, z); this.cam = c; var was = this.angle; this.view(6); this.athlete(x, o, who); this.view(was); this.cam = { x: 0, y: 0, s: this.PX }; this.snowAir(x, t); this.cam = c;
  };

  /* ---------- the plates ----------
     Each is fitted to the way the skier goes through that moment, inside the part of the picture that is seen: inside the paper edge, or above the standings. */
  var BODY = 1.45;          // from the middle of the body to the tip of a ski, in metres
  V.pane = function () {     // that window: how wide, how high, and how far its middle lies above and to the left of the middle of the picture. this.free: { top, w, h }, what the standings leave of it
    var W = this.W, H = this.H, C = this.panes, F = this.free; if (F) return { w: F.w, h: F.h, up: H / 2 - F.top - F.h / 2, left: (W - F.w) / 2 }; if (C && C.W === W && C.H === H) return C;
    var css = getComputedStyle(this.c), a = 10 + (parseFloat(css.getPropertyValue('--top')) || 0), b = 10 + (parseFloat(css.getPropertyValue('--bot')) || 0); return this.panes = { W: W, H: H, w: W - 20, h: H - a - b, up: (b - a) / 2, left: 0 };
  };
  // where a point of the hill comes in a picture that nobody has cut yet: across and up, in metres where the subject is, and how much larger than there
  function on(L, x, y, z) { var v = [x - L.eye[0], y - L.eye[1], z - L.eye[2]], q = L.at / Math.max(1.5, dot(v, L.d)); return [dot(v, L.r) * q + dot(L.eye, L.r), dot(v, L.u) * q + dot(L.eye, L.u), q]; }
  function path(j, m, L) { var T = [], i, c, p; for (i = 0; i <= 30; i++) { c = middle(j.at(lerp(m.from, m.to, i / 30))); p = L ? on(L, c[0], c[1], 0) : [c[0], c[1], 1]; T.push({ u: i / 30, x: p[0], y: p[1], top: p[1] + BODY * p[2], foot: p[1] - BODY * p[2], r: BODY * p[2], at: c[0] }); } return T; }
  function most(T, k, from, to) { var v = -1e9; T.forEach(function (q) { if (q.u >= (from || 0) && q.u <= (to === undefined ? 1 : to)) v = Math.max(v, q[k]); }); return v; }
  function least(T, k, from, to) { var v = 1e9; T.forEach(function (q) { if (q.u >= (from || 0) && q.u <= (to === undefined ? 1 : to)) v = Math.min(v, q[k]); }); return v; }
  // still: from y0 to y1, and at least so many metres wide. keep: which end holds when the width decides
  function still(pane, x, y0, y1, wide, keep) { var s = Math.min(pane.h / (y1 - y0), pane.w / wide), half = pane.h / 2 / s; return { x: x, y: keep === 'top' ? y1 - half : keep === 'foot' ? y0 + half : (y0 + y1) / 2, s: s }; }

  var PLACES = {
    front: function (m, w) { var T = path(this.jump, m, LOOK.front), y1 = most(T, 'top'), y0 = TABLE - 1.7; return still(w, 0, y0, y1 + 0.12 * (y1 - y0), 9.5, 'foot'); },
    low: function (m, w) { var T = path(this.jump, m, LOOK.low), gone = this.jump.grade() < 5 || this.jump.quiet, y0 = (gone ? on(LOOK.low, down(this.jump.trail(2.3).s), ground(down(this.jump.trail(2.3).s)), 0)[1] : least(T, 'foot')) - 0.6, lip = on(LOOK.low, 0, 0, 0)[1]; return still(w, -0.4, y0, lip + 4.5, 10, 'foot'); },          // who stayed on their feet goes on past us; who did not comes to rest in the picture
    gate: function (m, w) { var T = path(this.jump, m, LOOK.gate); return still(w, 0, -7.2, Math.max(12.4, most(T, 'top') + 0.4), 9.6, 'top'); },
    over: function (m, w) { var j = this.jump; return still(w, -1.4, -j.hit.x - 14, -j.hit.x + 3.4, 12.5, 'top'); },        // with room below the landing for the lines to stay when the skier has gone
    moon: function (m, w) { var j = this.jump, T = path(j, m), a = least(T, 'x', 0.2, 0.8) - BODY, b = most(T, 'x', 0.2, 0.8) + BODY, c = (a + b) / 2, y = most(T, 'y'), s = Math.min(w.w / Math.max(b - a, 6.8), w.h / 9.4); return { x: c, y: y + 2.2 - w.h * 0.30 / s, s: s, moon: 1.95, mx: c + 0.25, my: y - 0.1 }; },          // nobody in it at first, nor at the end
    far: function (m, w) { var h = this.jump.hit, up = this.jump.high - h.y, s = Math.min(w.w * 0.88 / (h.x + 4), w.h * 0.46 / up); return { angle: 10, x: h.x / 2 + 0.8, y: h.y + 0.14 * w.h / s, s: s }; },          // the entire flight in one still picture, very small under a great sky
    snow: function (m, w) { var T = path(this.jump, m), s = Math.min(w.w / 7.6, w.h / 7.5), way = T.map(function (q, i) { var n = 0, a = 0, b = 0; for (var d = -5; d <= 5; d++) { var e = T[clamp(i + d, 0, 30)], g = 6 - Math.abs(d); a += e.x * g; b += e.y * g; n += g; } return [a / n + 0.4, b / n + 0.4]; }); return { angle: 14, x: 0, y: 0, s: s, way: way }; }          // close, and beside them all the way
  };
  var draw = V.draw, DRAW = { front: 'fromBelow', low: 'fromBelow', gate: 'overEdge', over: 'above' };
  V.plate = function (m, u) {
    var w = this.pane(), j = this.jump, key = [m.what, m.view, m.from, m.to, how(j), w.w, w.h].join(), c = this.set, x, y, i; if (!c || c.key !== key || c.j !== j) { c = this.set = PLACES[m.view].call(this, m, w); c.key = key; c.j = j; }
    x = c.x; y = c.y; if (c.way) { i = Math.min(29.99, (u || 0) * 30); x = lerp(c.way[i | 0][0], c.way[(i | 0) + 1][0], i % 1); y = lerp(c.way[i | 0][1], c.way[(i | 0) + 1][1], i % 1); }
    return { view: m.view, angle: c.angle, x: x + w.left / c.s, y: y - w.up / c.s, s: c.s, moon: c.moon, mx: c.mx, my: c.my };
  };
  V.draw = function (t, who, cam, empty, on) {
    if (!cam || !cam.view || cam.angle !== undefined || !this.jump) return draw.call(this, t, who, cam, empty, on); if (this.wear) this.wear(); hour(); var x = this.x, o = this.jump.at(t); who = who || { main: Q.RED }; this.none = false; this.jt = this.t = t; this.cam = cam; x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); x.globalAlpha = 1; this.lens = LOOK[cam.view];
    if (cam.view === 'moon') this.moonlit(x, t, o, who, cam); else this[DRAW[cam.view]](x, t, o, who); return o;
  };
  Venue.LOOK = LOOK;
})();
