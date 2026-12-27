/* Olympic Dash, biathlon: the shooting range. Read the flag, count the stakes, set two dials; then two taps a shot. The first stops the
   sight going left and right, the second stops it going up and down and fires. A racing heart swings the sight faster; it settles while you wait.
   Where the shot lands is where the sight was, moved by whatever the dials got wrong. together.js is told only the time and how far off it was. */
(function () {
  'use strict';
  var Q = Scene.kit, lerp = Q.lerp, clamp = Q.clamp, smooth = Q.smooth, RED = Q.RED, CREAM = Q.CREAM, FONT = Q.FONT, TAU = Math.PI * 2;
  var FAR = [30, 40, 50, 60, 70], SWING = 2.1;        // metres on the distance dial; how far the sight swings, where 1 is the edge of the target
  var DRIFT = 0.5, DROP = 0.6;                        // how far one click of wind, or 10 metres, moves a shot
  var CALM = [2.9, 1.65], SETTLE = 13;                // seconds for one swing there and back: heart calm, heart racing; seconds to settle most of the way

  // The same for everyone in a race: how far the targets are, and the wind for each of the five shots. At the second stop the wind changes once.
  function field(seed, stop) {
    var r = Q.rng(seed % 1000003 + 11), all = [], n, i; for (n = 0; n <= stop; n++) {
      var pool = FAR.filter(function (d) { return d !== 50 && !(n && d === all[n - 1].far); }), far = pool[Math.floor(r() * pool.length)], w = (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * (n ? 4 : 3))), turn = n ? 2 + Math.floor(r() * 2) : 9, by = (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 2)), after = Math.abs(w + by) > 4 ? w - by : w + by, wind = [];
      for (i = 0; i < 5; i++) wind.push(i < turn ? w : after); all.push({ far: far, wind: wind });
    } return all[stop];
  }

  function Range(canvas, opts) { this.c = canvas; this.x = canvas.getContext('2d'); this.reduced = !!opts.reduced; this.fire = opts.fire; this.now = opts.now; this.on = false; this.t = 0; }
  var R = Range.prototype;
  // at: when you arrived, race ms. fit: how fast you came in, as a share of record pace. shots: those already fired, after a reload
  R.start = function (o) {
    this.stop = o.stop; this.P = o.P; this.f = field(o.seed, o.stop); this.at = o.at; this.shots = o.shots.slice(); this.last = o.shots.length ? o.shots[o.shots.length - 1].t : 0; this.race = clamp(0.55 + 0.4 * o.fit, 0.55, 1);
    this.dial = o.dial || { wind: 0, far: 50 }; this.hits = []; this.phase = 'aim'; this.q = 0.13; this.lock = { x: 0, y: 0 }; this.till = 0; this.kick = 0; this.slide = 1; this.flap = 0; this.lean = this.f.wind[0]; this.words = o.stop ? 'The wind may change here. Watch the flag.' : 'Match the wind to the flag. Count the stakes: one every 10 m.'; this.on = true;
  };
  R.heart = function () { return this.race * Math.exp(-Math.max(0, this.now() - this.at) / 1000 / SETTLE); };
  R.wind = function () { return this.f.wind[Math.min(4, this.shots.length - (this.phase === 'shot' ? 1 : 0))]; };
  R.turn = function (which, by) { if (!this.on || this.now() - this.at < 350) return; var d = this.dial; if (which === 'wind') d.wind = clamp(d.wind + by, -4, 4); else d.far = clamp(d.far + by * 10, 30, 70); };
  R.ready = function () { return this.on && this.shots.length < 5 && this.phase !== 'shot' && this.now() - this.at > 500; };
  R.press = function () {
    if (!this.ready()) return; var s = this.swing();
    if (this.phase === 'aim') { this.lock.x = s; this.phase = 'level'; this.q = this.lock.x > 0 ? 0.30 : 0.70; this.since = 0; return; }
    if (this.since < 0.18) return;                    // a double tap is not two decisions
    var d = this.dial, w = this.wind(), dx = DRIFT * (w - d.wind), dy = DROP * (this.f.far - d.far) / 10, hx = this.lock.x + dx, hy = s + dy, off = Math.sqrt(hx * hx + hy * hy);
    var t = Math.max(this.now(), this.shots.length ? this.last + Pace.NEXT : this.at + Pace.FIRST), k = Pace.code(t, off), shot = Pace.shot(k); this.lock.y = s; this.last = shot.t; this.shots.push(shot); this.mark = { x: hx, y: hy, hit: shot.hit, close: shot.close, dx: dx, dy: dy }; this.phase = 'shot'; this.till = 1.05; this.kick = 1;
    var side = hx > 0.35 ? 'right' : hx < -0.35 ? 'left' : '', up = hy > 0.35 ? 'low' : hy < -0.35 ? 'high' : '', miss = 'Missed, ' + (up && side ? up + ' and ' + side : up || (side ? 'to the ' + side : 'just'));
    this.words = shot.hit ? (shot.close > 0.6 ? 'Dead centre.' : 'Hit.') : miss + '.'; var ax = Math.abs(dx), ay = Math.abs(dy); if (Math.max(ax, ay) > 0.55 || (!shot.hit && Math.max(ax, ay) > 0.45)) this.words += ax >= ay ? ' The wind took it ' + (dx > 0 ? 'right' : 'left') + '.' : dy > 0 ? ' Dropped: the target is farther.' : ' Flew high: the target is nearer.';
    this.fire(k);
  };
  R.swing = function () { return SWING * Math.sin(this.q * TAU); };
  R.frame = function (dt) {                           // dt in race seconds
    if (!this.on) return; this.t += dt; this.since = (this.since || 0) + dt; var h = this.heart(); if (this.phase !== 'shot') this.q = (this.q + dt / (lerp(CALM[0], CALM[1], h) * (this.stop ? 0.9 : 1))) % 1;
    if (this.phase === 'shot') { this.till -= dt; if (this.till <= 0 && this.shots.length < 5) { this.phase = 'aim'; this.q = this.shots.length % 2 ? 0.63 : 0.13; this.slide = 0; this.mark = null; if (this.f.wind[this.shots.length] !== this.f.wind[this.shots.length - 1]) this.words = 'The wind is changing.'; } }
    this.slide = Math.min(1, this.slide + dt * 4); this.kick *= Math.exp(-dt * 7); this.lean += (this.wind() - this.lean) * (1 - Math.exp(-dt * 2.2)); this.flap += dt * (1.5 + Math.abs(this.lean) * 2.6); this.draw(h);
  };
  R.draw = function (h) {
    var b = this.c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), W = b.width, H = b.height, x = this.x, P = this.P, self = this, still = this.reduced; if (!W || !H) return;
    if (this.c.width !== Math.round(W * dpr) || this.c.height !== Math.round(H * dpr) || this.key !== P.id) { this.c.width = Math.round(W * dpr); this.c.height = Math.round(H * dpr); this.key = P.id; this.back = Q.tile(W, H, dpr, function (y) { self.land(y, W, H); }); }
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.drawImage(this.back, 0, 0, W, H); this.lane(x, W, H); this.flag(x, W, H);
    if (!still) { x.fillStyle = 'rgb(' + P.flake + ')'; for (var i = 0; i < 26; i++) { var z = 0.6 + (i % 4) * 0.2, px = Q.mod(i * 71.3 + this.blow(z), W + 20) - 10, py = Q.mod(i * 37.7 + this.t * 17 * z, H + 10) - 5; x.globalAlpha = 0.75; x.beginPath(); x.ellipse(px, py, 1.3 * z + Math.abs(this.lean) * 0.7, 1.2 * z, 0, 0, TAU); x.fill(); } x.globalAlpha = 1; }
    this.sight(x, W, H, h);
  };
  R.blow = function (z) { this.gone = (this.gone || 0) + 0; var d = this.t - (this.tb || this.t); this.tb = this.t; this.gone += d * this.lean * 26; return this.gone * z; };
  // the start screen's mountains and spruces, and the snow of the range
  R.land = function (x, W, H) {
    var P = this.P, hz = H * 0.36, g = x.createLinearGradient(0, 0, 0, hz + 6), r = Q.rng(19), i; [0, 0.4, 0.75, 1].forEach(function (s, k) { g.addColorStop(s, P.sky[k]); }); x.fillStyle = g; x.fillRect(0, 0, W, hz + 8);
    x.save(); x.beginPath(); x.rect(0, 0, W, hz + 4); x.clip(); Q.range(x, Q.rng(5), W, 5, hz + 6, H * 0.12, H * 0.30, P.mid[0], P.mid[1], P.haze); x.restore();
    g = x.createLinearGradient(0, hz, 0, H); P.ground.forEach(function (c, k) { g.addColorStop([0, 0.3, 0.72, 1][k], c); }); x.fillStyle = g; x.beginPath(); x.moveTo(0, hz + 3); for (i = 0; i <= W; i += 12) x.lineTo(i, hz + 2 * Math.sin(i / 37)); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    x.fillStyle = x.strokeStyle = P.tree; for (i = 0; i < 15; i++) { var t = (i + r() * 0.8) / 15, hh = H * lerp(0.10, 0.24, r()); Q.spruce(x, t * W, hz + 5 + r() * 4, hh, hh * 0.42, Q.rng(i * 7 + 3)); }
  };
  // The lane on the right runs to the targets, a red-topped stake every 10 metres, one side then the other, and the targets themselves at the end.
  R.lane = function (x, W, H) {
    var P = this.P, y0 = H - 3, y1 = H * 0.36 + 11, cx = W * 0.865, D = this.f.far, at = function (z) { var u = z / (z + 60) / (70 / 130), k = 1 - 0.60 * u; return { y: lerp(y0, y1, u), k: k, w: W * 0.115 * k }; }, z, a = at(0), b = at(D);
    x.fillStyle = 'rgba(' + P.shadow + ',.16)'; Q.poly(x, [[cx - a.w, a.y], [cx + a.w, a.y], [cx + b.w, b.y], [cx - b.w, b.y]]);
    for (z = D; z >= 10; z -= 10) { var p = at(z), s = z / 10 % 2 ? 1 : -1, px = cx + s * p.w, hh = H * 0.155 * p.k; if (z === D) this.board(x, cx, p.y, p.w * 1.55, p.k, H); x.strokeStyle = 'rgba(' + P.shadow + ',.4)'; x.lineWidth = 1.6 * p.k; x.beginPath(); x.moveTo(px, p.y); x.lineTo(px - hh * 0.8, p.y + hh * 0.22); x.stroke(); x.strokeStyle = P.body; x.lineWidth = 3.4 * p.k; x.lineCap = 'butt'; x.beginPath(); x.moveTo(px, p.y); x.lineTo(px, p.y - hh); x.stroke(); x.strokeStyle = RED; x.lineWidth = 5.4 * p.k; x.beginPath(); x.moveTo(px, p.y - hh * 0.55); x.lineTo(px, p.y - hh); x.stroke(); if (z === 10) { x.font = '600 11.5px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.lineWidth = 3; x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,255,255,.85)'; px = Math.min(px, W - 17); x.strokeText('10 m', px, p.y - hh - 1); x.fillStyle = '#15243f'; x.fillText('10 m', px, p.y - hh - 1); } }
  };
  R.board = function (x, cx, y, w, k, H) { var h = Math.max(7, w * 0.30), i, shots = this.shots; x.fillStyle = this.P.body; x.fillRect(cx - w / 2, y - h - H * 0.02, w, h); x.fillRect(cx - w / 2 + 1, y - H * 0.02, 1.4, H * 0.02); x.fillRect(cx + w / 2 - 2.4, y - H * 0.02, 1.4, H * 0.02); for (i = 0; i < 5; i++) { x.beginPath(); x.arc(cx + (i - 2) * w * 0.185, y - h / 2 - H * 0.02, Math.max(1.5, w * 0.062), 0, TAU); x.fillStyle = shots[i] && shots[i].hit ? '#fff' : 'rgba(255,255,255,.32)'; x.fill(); } };
  // a strip of red cloth: hanging in still air, straight out in a strong wind, always pointing the way the wind blows
  R.flag = function (x, W, H) {
    var P = this.P, px = W * 0.135, y0 = H * 0.90, y1 = H * 0.13, L = Math.min(W * 0.125, H * 0.27), a = Math.abs(this.lean), s = this.lean < 0 ? -1 : 1, down = lerp(1.42, 0.02, clamp(a / 4, 0, 1)), i, N = 9, top = [], bot = [], wide = H * 0.062;
    x.strokeStyle = 'rgba(' + P.shadow + ',.4)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(px, y0); x.lineTo(px - H * 0.36, y0 + H * 0.08); x.stroke(); x.strokeStyle = P.body; x.lineWidth = 3; x.beginPath(); x.moveTo(px, y0); x.lineTo(px, y1 - 3); x.stroke();
    for (i = 0; i <= N; i++) { var u = i / N, wave = (this.reduced ? 0 : Math.sin(this.flap * 2.2 - u * 5) * u * lerp(0.05, 0.13, a / 4)) * L, ang = down, dx = Math.cos(ang) * L * u, dy = Math.sin(ang) * L * u; top.push([px + s * (dx + Math.sin(ang) * wave), y1 + dy + Math.cos(ang) * wave]); bot.push([px + s * (dx + Math.sin(ang) * wave - Math.sin(ang) * wide * (1 - u * 0.25)), y1 + dy + Math.cos(ang) * wave + Math.cos(ang) * wide * (1 - u * 0.25)]); }
    x.fillStyle = RED; x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1; x.beginPath(); top.concat(bot.reverse()).forEach(function (p, j) { if (j) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.fill(); x.stroke(); x.fillStyle = this.P.body; x.beginPath(); x.arc(px, y1 - 4, 2.8, 0, TAU); x.fill();
  };
  // looking through the ring of the sight at one black target
  R.sight = function (x, W, H, h) {
    var P = this.P, r = Math.min(H * 0.475, W * 0.24), cx = W / 2, cy = H / 2, u = r / 2.45, beat = this.reduced ? 0 : Math.pow(Math.max(0, Math.sin(this.t * lerp(1.2, 2.8, h) * Math.PI)), 6) * h * 1.6, sh = this.reduced ? 0 : this.kick * 7, m = this.mark, s = this.swing(), aim = this.phase === 'aim', X = aim ? s : this.lock.x, Y = aim ? 0 : this.phase === 'level' ? s : this.lock.y;
    x.save(); x.translate(cx, cy - sh); x.fillStyle = 'rgba(' + P.shadow + ',.35)'; x.beginPath(); x.arc(2, 5, r + 3, 0, TAU); x.fill(); x.save(); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.clip(); x.fillStyle = '#f4f7fa'; x.fillRect(-r, -r, 2 * r, 2 * r); x.fillStyle = 'rgba(' + P.shadow + ',.10)'; x.fillRect(-r, u * 1.45, 2 * r, r);
    var slide = (1 - smooth(this.slide)) * r * 2.2, down = m && m.hit && this.till < 0.93; x.save(); x.translate(slide, 0); x.beginPath(); x.arc(0, 0, u, 0, TAU); x.fillStyle = down ? '#fff' : '#101826'; x.fill(); x.lineWidth = 2; x.strokeStyle = down ? '#101826' : 'rgba(16,24,38,.4)'; x.stroke(); x.beginPath(); x.arc(0, 0, u * 0.4, 0, TAU); x.lineWidth = 1.3; x.strokeStyle = down ? 'rgba(16,24,38,.35)' : 'rgba(255,255,255,.55)'; x.stroke(); x.restore();
    if (m) { var mx = clamp(m.x, -2.3, 2.3) * u, my = clamp(m.y, -2.3, 2.3) * u; if (Math.abs(m.dx) + Math.abs(m.dy) > 0.3) { x.setLineDash([3, 4]); x.lineWidth = 2; x.strokeStyle = '#f0bd4a'; x.beginPath(); x.moveTo(X * u, Y * u); x.lineTo(mx, my); x.stroke(); x.setLineDash([]); } x.beginPath(); x.arc(mx, my, 6, 0, TAU); x.fillStyle = m.hit ? '#efb93f' : RED; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); }
    [[5, 'rgba(255,255,255,.9)'], [2.4, RED]].forEach(function (k) { x.lineWidth = k[0]; x.strokeStyle = k[1]; x.globalAlpha = m ? 0.35 : 1; x.beginPath(); x.moveTo(X * u, -r); x.lineTo(X * u, r); if (!aim) { x.moveTo(-r, Y * u); x.lineTo(r, Y * u); } x.stroke(); }); x.globalAlpha = 1; if (this.kick > 0.5) { x.fillStyle = 'rgba(255,255,255,' + (this.kick - 0.5) + ')'; x.fillRect(-r, -r, 2 * r, 2 * r); } x.restore();
    x.lineWidth = 7 + beat; x.strokeStyle = P.body; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); x.lineWidth = 1.4; x.strokeStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(0, 0, r + 4.5 + beat / 2, 0, TAU); x.stroke(); x.restore();
  };
  Range.field = field; window.Range2 = Range;
})();
