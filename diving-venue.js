/* Olympics Dash, Diving: the picture. An open-air pool above a city, at the start screen's own sunrise. The city is any host's: nothing here names a country.
   Sky, sun, clouds, light and colours are art.js's; the movement comes from diving-dive.js. The pool, the tower, the stand and the city are drawn here by the same rules:
   flat shapes in two tones, lit from the right, paler the farther off, and much left empty.
   Two ideas. Still water: what stands or falls is drawn twice, and the diver and the diver's reflection meet at the surface.
   And one gesture in poured concrete, a pier that turns into a cantilever: on the left it carries the platforms, on the right the thin vaults over the seats. */
(function () {
  'use strict';
  var Q = Scene.kit, S = Scene.prototype, A = DiveJump, hash = Q.hash, rng = Q.rng, lerp = Q.lerp, clamp = Q.clamp, mod = Q.mod, rgba = Q.rgba, smooth = Q.smooth, tile = Q.tile, poly = Q.poly, limb = Q.limb, RED = Q.RED, CREAM = Q.CREAM, TAU = Math.PI * 2, B = A.B, TOP = A.TOP, FLOAT = '#fff3e2';
  var FAR = 9, WALL = 17, LIP = 0.32, EDGE = 0.585;   // metres to the far side of the pool, and to the wall behind the deck; the deck above the water; how far down the screen the water meets the diver
  var DAY = ['#c3e2d8', '#5cbcb8', '#2796a4', '#14728a', '#0e526c'], POOLS = { dusk: ['#ecbcae', '#8a8fb4', '#4b6b9b', '#2f4a80', '#1f2f60'] }, POOL = DAY, LAMPS = { sunrise: 0.045, dusk: 0.36, noon: 0 }, LAMP = 0.045;                      // the one new colour: a swimming pool's blue, taken from between the start screens' summer skies
  function bank(z) { return -0.6 - 1.6 * (FAR - z) / FAR; }                                 // the side of the pool runs off to the left, as it would for someone at the water's edge
  function mix(a, b, t) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), c = function (s) { return Math.round(lerp((p >> s) & 255, (q >> s) & 255, t)); }; return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); }
  function vgrad(x, y0, y1, stops) { var g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }

  function Venue(canvas, opts) {
    opts = opts || {}; this.c = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.cap = 2; this.reduced = !!opts.reduced; this.like = opts.like; this.world = 'summer'; this.seed = 7; this.cam = 0; this.t = 0; this.flakes = []; for (var i = 0; i < 16; i++) this.flakes.push([hash(i + 1), hash(i + 101), lerp(0.4, 1, hash(i + 201))]); this.light(opts.hour !== undefined ? opts.hour : opts.like ? opts.like.hour : 0); this.view(opts.angle === undefined ? 10 : opts.angle); this.resize();
  }
  var V = Venue.prototype;
  var DIVER = { sunrise: ['#143443', '#0b222d'], noon: ['#143a4d', '#0b2733'], dusk: ['#12304a', '#0b1f33'] };        // deep petroleum blue in every hour, a silhouette and nobody's skin (Ian, 30 December); and a deeper one for the reflection, so that the hands are never lost in the pool. Under the dusk sky the athlete is the rowers' dark
  V.wear = function () { POOL = POOLS[this.P.id] || DAY; LAMP = LAMPS[this.P.id]; };          // the pool and the windows of this hour, put on before anything is painted
  V.light = function (i) { var P = this.pal = Scene.SKIES.summer[mod(i || 0, 3)]; this.P = P; this.hour = mod(i || 0, 3); this.ink = P.id === 'noon' ? '#0a2238' : null; this.inkFrom = 78; this.wear(); this.diverIn = DIVER[P.id] || [P.figure, P.body]; this.wood = { face: mix(P.far[0], CREAM, 0.46), under: mix(P.near, P.far[0], 0.55), deck: mix(P.sky[3], CREAM, 0.45), end: mix(P.sky[3], CREAM, 0.75), back: mix(P.far[0], P.sky[2], 0.42), rail: mix(POOL[2], P.near, 0.45), far: mix(POOL[1], P.far[0], 0.5), tile: mix(mix(mix(P.sky[2], P.sky[3], 0.62), P.far[0], 0.16), CREAM, 0.30), cool: mix(mix(P.far[0], CREAM, 0.42), P.sky[3], 0.16), dim: mix(P.far[0], CREAM, 0.16), post: P.tree }; if (this.W) this.build(); };
  // looks: r and u are the screen's right and up, written in the venue's x, y, z; d points away from the viewer
  function side(deg) { var k = Math.sin(deg * Math.PI / 180); return { id: 'side' + deg, r: [1, 0, 0.32 * k], u: [0, 1, k], d: [0, 0, 1], k: k }; }
  function front(deg) { var k = Math.sin(deg * Math.PI / 180); return { id: 'front' + deg, r: [0, 0, 1], u: [-k, 1, 0], d: [-1, 0, 0], k: k }; }
  var ABOVE = { id: 'above', r: [1, 0, 0], u: [0, 0, 1], d: [0, -1, 0], k: 1, near: 38 };
  V.view = function (deg) { this.angle = deg; this.pr = this.home = side(deg); };
  V.resize = function () {
    var b = this.c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, this.cap); if (!b.width || !b.height || (this.W === b.width && this.H === b.height && this.dpr === dpr)) return;
    this.W = b.width; this.H = b.height; this.dpr = dpr; this.c.width = Math.round(b.width * dpr); this.c.height = Math.round(b.height * dpr); this.u = clamp(Math.min(this.W / 390, this.H / 700), 0.5, 1.8); this.PX = 22 * this.u; this.wide = this.W > this.H; this.build(); if (this.jump) this.film(this.jump);
  };
  V.build = function () {
    var like = this.like, self = this; if (like && like.tiles && like.dpr === this.dpr && like.PX === this.PX && like.hour === this.hour) { ['sun', 'tiles', 'towns', 'puff'].forEach(function (k) { self[k] = like[k]; }); return; }        // another picture of the same place, as large as this one: its paintings will do
    S.shining.call(this); this.tiles = {}; this.towns = null; this.puff = tile(64, 64, 1, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,238,.80)'); g.addColorStop(0.55, 'rgba(255,250,238,.36)'); g.addColorStop(1, 'rgba(255,250,238,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  };

  /* ---------- the camera: it stands still, and leans in a little. Each view is a place to stand and a slow breath ---------- */
  V.film = function (j) { this.jump = j; this.reel2 = null; this.held = null; };
  V.reveal = function () { this.reel2 = true; };
  /* Live, one camera and one shot. It holds the whole dive, quite still, until the hands are in; then it leans in slowly to the water, and stays there: for the crown, for the pause, for what the pool says to it, and for
     the diver coming up. It is the very picture the judges give their mark in (V.stage), so whatever is shown in between, everybody comes back to where they were. */
  V.follow = function (on) {
    var j = this.jump, a = this.VIEWS.live.eye(this), b = this.stage(), k = clamp((on.own - j.slow) / 2.5, 0, 1); if (this.reduced) k = on.out < 0 ? 0 : 1; k = ease(k); this.pr = this.home;
    var s = a.s * Math.pow(b.s / a.s, k), y = lerp(0.76, 0.5 + b.y * b.s / this.H, k); return { x: lerp(a.x, b.x, k), y: (y - 0.5) * this.H / s, s: s };
  };
  V.spot = function (x, y) { return this.at3(x, y, 0); };        // where a point of the dive is in the picture

  V.level = function (s, f) { return (f + (this.wide ? 0.11 : 0) - 0.5) * this.H / s; };      // the height to look at so that the water meets the diver a share f of the way down
  var OPEN = 0.72;                                   // the opening picture: as far left as holds the whole stair, with the diver still near the middle
  function ease(t) { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); }
  // the window of a replay, inside its paper edge (aerials.css, .mat) or above the standings (free: { top, w, h }): its size, how far it reaches above and below the middle of the screen, and how far its own middle lies to the left of it
  function pane(v) {
    var F = v.free, C = v.panes, a, b, css; if (F) return { w: F.w, h: F.h, up: v.H / 2 - F.top, down: F.top + F.h - v.H / 2, left: (v.W - F.w) / 2 }; if (C && C.W === v.W && C.H === v.H) return C;
    css = getComputedStyle(v.c); a = 10 + (parseFloat(css.getPropertyValue('--top')) || 0); b = 10 + (parseFloat(css.getPropertyValue('--bot')) || 0); return v.panes = { W: v.W, H: v.H, w: v.W - 20, h: v.H - a - b, up: v.H / 2 - a, down: v.H / 2 - b, left: 0 };
  }
  function close(v) { var b = v.wide ? 54 : 92; return { w: v.W - 28, h: v.H - b - (v.wide ? 46 : 52), down: v.H / 2 - b }; }          // live, there are words at the foot
  V.VIEWS = {
    // the picture everybody dives in: one place to stand, the same for every diver and from the first breath to the water, so that two heights can be compared by eye.
    // It holds the highest anybody can go (A.CEIL) under the two buttons, and the water just above the words, three quarters of the way down: everything between is for the dive
    live: { say: 'From the pool', look: function (v) { return v.home; }, eye: function (v) { var f = 0.76, s = (f * v.H - (v.wide ? 20 : 46)) / A.CEIL; return { x: v.wide ? 3.4 : Math.max(1.2, v.W / s / 2 - 6.6), y: (f - 0.5) * v.H / s, s: s }; } },
    still: { say: 'From the pool', look: function (v) { return v.home; }, eye: function (v, t, j) { if (v.reduced) { return { x: OPEN, y: v.level(v.PX, 0.592), s: v.PX }; } var a = j ? t - j.lift : -9, T = j ? j.air : 2, z = 1 + 0.16 * smooth((a + 0.4) / (T + 0.5)) + 0.04 * smooth((a - T - 0.2) / 3.4), s = v.PX * z, x = lerp(OPEN, 1.72, smooth((a + 0.3) / (T + 0.8))); return { x: x, y: v.level(s, lerp(EDGE, 0.60, smooth(a / T))), s: s }; } },
    // The replays are where the camera is free: five places to stand, always the same five, each for what it shows best. They are composed for the window in the replay's mat (pane), and for how high this dive goes.
    // far: how high, and the whole path.  high: the shape in the air, a tuck or a pike, against plain sky.  board: the push and the twist, because the shoulders turn towards you.
    // front: the opening, and one straight line down to its own reflection.  water: the hands going in, and the splash.  above: leaving the board, and what the water does afterwards.
    far: { say: 'From far off', look: function () { var q = side(10); q.id = 'side10'; q.wide = true; return q; }, eye: function (v, t, j) { var p = pane(v), top = (j ? j.high : TOP + 3) + 2.2, s = Math.min(v.PX * 0.52, p.h * 0.72 / top) * (1 + 0.04 * smooth((t - (j ? j.lift : 0)) / 6)); return { x: 3.2, y: top - p.up / s, s: s }; } },
    high: { say: 'Beside the platform', look: function (v) { return v.home; }, eye: function (v, t, j) { var p = pane(v), top = Math.max(TOP + 4.2, (j ? j.high : TOP) + 1.35), s = Math.min(p.w / 7.4, p.h / (top - TOP + 3.2)) * (1 + 0.03 * smooth((t - (j ? j.lift : 0) + 0.3) / 3)); return { x: v.wide ? 1.6 : 1.05, y: top - p.up / s, s: s }; } },
    board: { say: 'Face on to the board', look: function () { return front(10); }, eye: function (v, t, j) { var p = pane(v), top = Math.max(TOP + 4.2, (j ? j.high : TOP) + 1.35), s = Math.min(p.w / 7.4, p.h / (top - TOP + 4.6)) * (1 + 0.03 * smooth((t - (j ? j.lift : 0) + 0.3) / 3)); return { x: 0, y: top - p.up / s, s: s }; } },
    front: { say: 'The line down', look: function () { return front(10); }, eye: function (v, t, j) { var p = pane(v), s = Math.min(p.w / 9.6, p.h / 17.5) * (1 + 0.04 * smooth((t - (j ? j.aim : 0) + 0.8) / 2)); return { x: 0, y: -4.0 + p.down / s, s: s }; } },
    water: { say: 'At the water', look: function () { return side(5); }, eye: function (v, t, j, m) { var p = m ? pane(v) : close(v), s = Math.min(p.w / 6.2, p.h / 8.8) * (1 + 0.04 * smooth((t - (j ? j.touch : 0) + 0.6) / 4)); return { x: j ? j.x1 + (m ? 0.15 : v.wide ? 0.5 : 1.25) : 2.2, y: -3.9 + p.down / s, s: s }; } },      // live (no m), a step to the right of them, with the stand in the picture
    above: { say: 'Overhead', look: function () { return ABOVE; }, eye: function (v, t, j, m) { var p = pane(v), off = m && m.what === 'leave', s = Math.min(p.w / (off ? 9.5 : 12.5), p.h / (off ? 12 : 16)) * (1 + 0.05 * smooth((t - (m ? m.from : 0)) / 4)); return { x: off ? 1.1 : (j ? j.x1 : 2.3) - 0.2, y: ((p.down - p.up) / 2 + (v.free ? 0 : 0.055 * p.h)) / s, s: s }; } }          // a little low, so that the two buttons lie on bare stone and not on the judges
  };
  V.shot = function (t, name, none) { var q = this.VIEWS[name || 'live'], j = none ? null : this.jump; this.pr = q.look(this); return q.eye(this, this.reduced ? (j ? j.lift : 0) : t, j); };      // asked for less motion, the camera does not move at all
  V.at3 = function (x, y, z) { var p = this.pr, k = p.near ? 1 / (1 - y / p.near) : 1, e = this.eye; return [this.W / 2 + ((x * p.r[0] + y * p.r[1] + z * p.r[2]) - e.x) * e.s * k, this.H / 2 - ((x * p.u[0] + y * p.u[1] + z * p.u[2]) - e.y) * e.s * k]; };

  /* ---------- for the shared event: where to stand for a moment worth seeing again, and for the pool with nobody in it ---------- */
  V.plate = function (m, u) { var q = this.VIEWS[m.view], e; this.pr = q.look(this); e = q.eye(this, this.reduced ? m.from : lerp(m.from, m.to, u || 0), this.jump, m); return { view: m.view, x: e.x + pane(this).left / e.s, y: e.y, s: e.s }; };
  V.empty = function (what, u) { if (what === 'arrive') { var L = this.VIEWS.live.eye(this), w = this.PX * 0.62, q = ease(u); return { view: 'live', x: lerp(3.0, L.x, q), y: lerp(this.level(w, EDGE), L.y, q), s: w * Math.pow(L.s / w, q) }; } var far = this.PX * 0.62, s = this.PX * 1.02, k = what === 'arrive' ? ease(u) : what === 'end' ? 1 : 0; s = far * Math.pow(s / far, k); return { view: 'live', x: lerp(3.0 + (what === 'dawn' ? u * 0.4 : 0), OPEN, k), y: this.level(s, what === 'end' ? u || EDGE : EDGE), s: s }; };

  /* ---------- one frame ----------
     view: a name from VIEWS, or what plate and empty return. eye: a camera of your own; with true in its place, nobody is diving ---------- */
  // on: what a live landing adds, as in aerials-venue.js: { own, gone, out, felt }
  V.draw = function (t, who, view, eye, on) {
    this.wear();
    var x = this.x, W = this.W, H = this.H, none = eye === true, j = none ? null : this.jump, o; if (view && view.view) { if (view.s) eye = view; view = view.view; } if (eye === true) eye = null; who = who || { main: RED }; this.t = t; this.eye = this.shot(t, view, none); if (eye) this.eye = eye; if (on && j) { if (on.gone !== undefined && on.out >= 0 && this.held === null) this.held = on.gone > on.out ? on.gone - on.out : undefined; if (!eye || !eye.stage) this.eye = this.follow(on); }
    if (j) j.splashes(on ? on.out < 0 ? null : this.held === null ? undefined : this.held : undefined); var wet = on ? on.gone === undefined ? t : j.touch + on.gone : t;        // the water goes on through the wait, though the jump's own seconds stand still
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); o = j ? on && on.gone !== undefined ? j.live(on.gone, on.out) : j.at(t) : null; this.t = on ? on.air === undefined ? on.own : on.air : this.now || t; this.sea(wet);
    if (this.pr.near) { this.fromAbove(x, t, o, who); return o; } if (on) t = on.own;
    this.gy = this.at3(0, 0, 0)[1]; this.bz = Math.pow(this.eye.s / this.PX, 0.35) * lerp(1, this.u, 0.6); this.wallY = this.gy - (this.pr.k * (this.pr.id[0] === 'f' ? 12 : WALL) + LIP) * this.eye.s; this.hor = this.wallY - 1.1 * this.eye.s + 6;
    this.sky(x); if (this.heights && o && !view && !eye) { if (on) this.heights.come = Math.min(this.heights.come, 1 - smooth((on.own - j.slow) / 0.28)); window.Aerials.heights(this, x); } this.ground(x); if (this.guests && this.P.id !== 'noon') S.air.call(this, x, W, H, this.gy, this.t, this.P, false); this.stand(x, t); this.water(x); x.save(); this.inPool(x); this.shine(x, t); this.tower(x, true); if (o) this.diver(x, o, who, true); if (on && on.felt >= 0 && on.out < 0.5) this.felt(x, on.felt, on.out, who.main); this.rings(x, wet); x.restore(); this.coping(x);
    this.tower(x, false); if (!this.guests && this.P.id !== 'noon') S.air.call(this, x, W, H, this.gy, this.t, this.P, false); if (o) { this.splash(x, wet, true); this.diver(x, o, who, false); if (o.cap) this.lostCap(x, o, who); this.splash(x, wet, false); } return o;
  };
  V.sky = function (x) {
    var W = this.W, P = this.P, hor = this.hor, t = this.t; x.fillStyle = vgrad(x, 0, hor - 40, [[0, P.sky[0]], [0.42, P.sky[1]], [0.80, P.sky[2]], [1, P.sky[3]]]); x.fillRect(0, 0, W, hor + 40);
    var sx = this.sx = W * P.sunAt[0], sy = this.sy = hor * P.sunAt[1] - (this.eye.stage && P.id === 'noon' && this.H > W ? 16 : 0), g = Math.max(330, W * 0.5); x.drawImage(this.sun, sx - g / 2, sy - g / 2, g, g); x.fillStyle = P.sun; x.beginPath(); x.arc(sx, sy, 17, 0, TAU); x.fill(); S.clouds.call(this, x, W, hor, t);
    var C = this.city(); this.strip(x, C.hills, 500, -HIGH); this.strip(x, C.far, 500, -HIGH); this.strip(x, C.near, 500, -HIGH); this.strip(x, C.roofs, 500, -HIGH);
  };
  V.strip = function (x, T, off, y, flip) { var z = this.bz, w = T.w * z, x0 = -mod(off * z + (this.eye.x - 1) * this.eye.s * 0.05 - this.W / 2 * (z - 1), w); for (; x0 < this.W; x0 += w) x.drawImage(T, x0, (flip ? 0 : this.hor) + y * z, w, T.h * z); };
  /* ---------- the city: ordinary buildings where people live and work, seen across their roofs. Layers, each paler than the one before it, as the game's peaks are ----------
     Every building is a plain box with a side in the shade and a side in the sun, and the shadow of the one beside it across the bright side as a clean diagonal. That is all the beauty it needs.
     Written in screen pixels at an ordinary phone's size: u runs from the left edge of a phone (0 to 390), h up from the top of the wall. Behind the line of the fall (CALM) the drawing is low and quiet. */
  var HIGH = 330, WIDTH = 1700, CALM = [166, 258];
  function Pen(x, tones, ink, quiet) { this.x = x; this.tones = tones; this.ink = ink; this.quiet = quiet; }
  var N = Pen.prototype;
  N.shape = function (c, L) { this.x.fillStyle = c; poly(this.x, L.map(function (p) { return [500 + p[0], HIGH - p[1]]; })); };
  N.rect = function (c, u, w, h0, h1) { this.x.fillStyle = c; this.x.fillRect(500 + u, HIGH - h1, w, h1 - h0); };
  // what a face is made of. a: how strongly it is drawn
  N.face = function (kind, u, w, h, a, seed) {
    var i, k, c = 'rgba(' + this.ink + ',' + a + ')', n, d, top = h - 5; if (w < 5) return;
    if (kind === 'grid') { n = Math.max(1, Math.round(w / 6.6)); d = w / n; for (k = 0; top - k * 8.6 > 2; k++) for (i = 0; i < n; i++) this.rect(hash(seed + i * 13 + k * 29) < LAMP ? 'rgba(255,226,168,.75)' : c, u + (i + 0.29) * d, d * 0.42, top - k * 8.6 - 4, top - k * 8.6); }
    if (kind === 'bands') for (k = 0; top - k * 7.4 > 2; k++) this.rect(c, u + 1.8, w - 3.6, top - k * 7.4 - 2.9, top - k * 7.4);
    if (kind === 'fins') { n = Math.max(2, Math.round(w / 4.6)); d = w / n; for (i = 0; i < n; i++) this.rect(c, u + (i + 0.30) * d, d * 0.40, -20, top); }
    if (kind === 'gallery') { n = Math.max(2, Math.round((w - 6) / 7)); d = (w - 6) / n; for (k = 0; top - k * 9.4 > 2; k++) { this.rect(c, u + 3, w - 6, top - k * 9.4 - 4.6, top - k * 9.4); for (i = 0; i < n; i++) this.rect(c, u + 3 + (i + 0.36) * d, d * 0.26, top - k * 9.4 - 4.6, top - k * 9.4 - 1); } }
    if (kind === 'shaft') for (k = 0; top - k * 8.6 > 2; k++) this.rect(c, u + w * 0.42, Math.min(3, w * 0.2), top - k * 8.6 - 4, top - k * 8.6);
  };
  N.onRoof = function (what, u, w, h, C) {        // the small things people put on roofs
    var x = this.x, a;
    if (what === 'head') { a = Math.min(13, w * 0.36); this.rect(C[0], u + w * 0.18, a * 0.62, h, h + 6); this.rect(C[1], u + w * 0.18 + a * 0.62, a * 0.38, h, h + 6); }
    if (what === 'tank') { a = u + w * 0.52; [0.6, 3.6, 6.6].forEach(function (d) { this.rect(C[2], a + d, 0.8, h, h + 4.5); }, this); this.rect(C[0], a, 5, h + 4, h + 10.5); this.rect(C[1], a + 5, 3, h + 4, h + 10.5); this.rect(C[2], a - 0.5, 9, h + 10.3, h + 11.3); }
    if (what === 'mast') { this.rect(C[2], u + w * 0.34, 0.9, h, h + 13); this.rect(C[2], u + w * 0.34 + 3, 0.8, h, h + 8); this.onRoof('head', u + w * 0.3, w * 0.7, h, C); }
    if (what === 'flues') [0.22, 0.40, 0.72].forEach(function (k, i) { this.rect(C[i === 2 ? 1 : 0], u + w * k, 2.6, h, h + 4.5 + i); }, this);
    if (what === 'step') { this.rect(C[0], u + w * 0.14, w * 0.40, h, h + 8); this.rect(C[1], u + w * 0.54, w * 0.20, h, h + 8); }
  };
  // q: where, how wide, how tall, how much of it faces the sun, which colour, what its walls are made of, what is on the roof. next: the building beside it, whose shadow it wears
  N.block = function (q, next, seed) {
    var u = q[0], w = q[1], h = q[2], lit = w * q[3], C = this.tones[q[4]], kind = q[5], a = u + w - lit, k, calm = (u + w > CALM[0] && u < CALM[1] ? 0.55 : 1) * this.quiet, two = kind === 'balcony' ? 'grid' : kind;
    this.onRoof(q[6], u, w, h, C); this.rect(C[0], u, w - lit + 0.4, -20, h); this.rect(C[1], a, lit, -20, h);
    this.face(two === 'gallery' || two === 'blank' ? (hash(seed) < 0.5 ? 'shaft' : '') : two, a, lit, h, 0.20 * calm, seed + 7);
    if (next) { var hs = h * lerp(0.62, 0.86, hash(seed + 3)), low = hs - lit * 1.05; this.x.globalAlpha = 0.92; this.shape(C[3], [[a, -20], [u + w, -20], [u + w, hs], [a, Math.max(low, -20)]]); this.x.globalAlpha = 1; }
    this.face(two === 'blank' ? 'shaft' : two, u, w - lit, h, 0.17 * calm, seed);
    if (kind === 'balcony') for (k = 0; h - 9 - k * 8.6 > 4; k++) { this.rect('rgba(' + this.ink + ',' + 0.26 * calm + ')', u + w - 0.5, 2.8, h - 9 - k * 8.6, h - 5 - k * 8.6); this.rect(C[1], u + w - 0.5, 3.8, h - 11.6 - k * 8.6, h - 9 - k * 8.6); }
    this.rect(C[4], a, lit, h - 1.1, h);
  };
  N.blocks = function (L) { var self = this; L.forEach(function (q, i) { var b = L.filter(function (o) { return o !== q && o[0] >= q[0] + q[1] - 6 && o[0] < q[0] + q[1] + 9; })[0]; self.block(q, b ? b[2] : 0, Math.round(q[0] * 3 + 5000)); }); };
  // a low building near by, from a little above: its wall, its end in the sun, and a roof to walk about on
  N.low = function (q, seed) {
    var u = q[0], w = q[1], h = q[2], C = this.tones[q[3]], d = 11, r = 6.5, calm = u + w > CALM[0] && u < CALM[1] ? 0.55 : 1, m = u + w * (0.40 + 0.3 * hash(seed));
    this.shape(C[4], [[u, h], [u + w, h], [u + w + d, h + r], [u + d, h + r]]); this.x.globalAlpha = 0.45; this.shape(C[3], [[u, h], [m, h], [m + d - 12, h + r], [u + d, h + r]]); this.x.globalAlpha = 1; this.onRoof(q[5], u + 4, w, h + 2.6, C);
    this.rect(C[0], u, w, -20, h); this.shape(C[1], [[u + w, -20], [u + w + d, -20], [u + w + d, h + r], [u + w, h]]); this.face(q[4], u, w, h, 0.20 * calm, seed); this.rect(C[1], u, w, h - 0.9, h + 0.3);
  };
  N.hill = function (L) {
    var i, h, y = function (u) { var h = 0; L.forEach(function (q) { var d = Math.abs(u - q[0]) / q[1]; if (d < 1) h = Math.max(h, q[2] * (0.5 + 0.5 * Math.cos(d * Math.PI))); }); return h; }, P = [[-520, -20]], C = this.tones; for (i = -520; i <= 1220; i += 6) P.push([i, y(i)]); P.push([1220, -20]); this.shape(C[0], P);
    L.forEach(function (q) { var R = []; for (h = 0; h <= 24; h++) { var b = q[0] + q[1] * h / 24; R.push([b, Math.min(y(b), q[2] * (0.5 + 0.5 * Math.cos(h / 24 * Math.PI)))]); } R.push([q[0] + q[1] * 0.52, -20], [q[0] + q[1] * 0.20, q[2] * 0.42], [q[0] + q[1] * 0.16, q[2] * 0.72]); this.shape(C[1], R); }, this);
  };
  // street trees: round dark heads run together, with the light on the shoulders that face the sun
  N.trees = function (seed) {
    var x = this.x, C = this.tones, r = rng(seed), u = -510, L = [], self = this; while (u < 1210) { var big = 0.5 + 0.5 * Math.sin(u / 47 + 1.3) * Math.sin(u / 19), n = lerp(4, 15, big * big) + r() * 3, calm = u > CALM[0] - 8 && u < CALM[1] ? 0.72 : 1; L.push([u, (1 + big * big * 14) * calm, n * calm]); u += n * lerp(0.75, 1.35, r()); }
    x.fillStyle = C[1]; x.beginPath(); L.forEach(function (q) { x.moveTo(500 + q[0] + q[2], HIGH - q[1]); x.arc(500 + q[0], HIGH - q[1], q[2], 0, TAU); }); x.fill();
    x.fillStyle = C[0]; x.beginPath(); L.forEach(function (q) { x.moveTo(500 + q[0] + q[2], HIGH - q[1]); x.arc(500 + q[0] - 1.5, HIGH - q[1] + 2.1, q[2], 0, TAU); }); x.fill(); self.rect(C[0], -520, 1740, -20, 4);
  };
  // streets to either side of the phone's picture, for wider screens
  function street(u0, u1, lo, hi, seed) { var r = rng(seed), u = u0, L = [], K = ['grid', 'bands', 'blank', 'gallery', 'grid', 'balcony', 'fins', 'blank'], R = ['head', 'flues', 'tank', '', 'step', 'mast', 'flues', 'head']; while (u < u1) { var w = lerp(24, 46, r()), k = r(); L.push([u, w, lerp(lo, hi, k * k * (r() < 0.25 ? 1.35 : 0.9)), lerp(0.28, 0.52, r()), Math.floor(r() * 4), K[Math.floor(r() * 8)], R[Math.floor(r() * 8)]]); u += w + (r() < 0.35 ? lerp(4, 16, r()) : -2); } return L; }
  // colours: 0 coral, 1 dusty pink, 2 cream, 3 blue-grey
  var FAR_OFF = [[-60, 30, 74, 0.4, 3, '', 'head'], [-24, 24, 96, 0.4, 1, '', ''], [6, 34, 62, 0.4, 3, '', 'step'], [44, 22, 88, 0.4, 2, '', ''], [70, 30, 70, 0.4, 3, '', 'head'], [104, 26, 98, 0.4, 3, '', 'mast'], [134, 30, 66, 0.4, 1, '', ''], [168, 24, 52, 0.4, 3, '', ''], [196, 30, 62, 0.4, 2, '', 'step'], [230, 20, 76, 0.4, 3, '', ''], [252, 32, 58, 0.4, 1, '', ''], [288, 22, 104, 0.4, 3, '', 'head'], [314, 28, 72, 0.4, 2, '', ''], [346, 24, 84, 0.4, 3, '', 'step'], [374, 32, 60, 0.4, 1, '', ''], [410, 24, 92, 0.4, 3, '', ''], [438, 34, 66, 0.4, 2, '', '']];
  var MIDDLE = [[-66, 42, 72, 0.40, 0, 'bands', 'flues'], [-26, 34, 48, 0.34, 2, 'grid', 'head'], [10, 36, 92, 0.36, 3, 'grid', 'tank'], [46, 32, 58, 0.44, 1, 'blank', 'flues'], [82, 42, 116, 0.34, 1, 'gallery', 'step'], [122, 32, 74, 0.52, 2, 'balcony', 'head'], [158, 30, 44, 0.40, 3, 'blank', ''], [188, 40, 36, 0.34, 2, 'grid', 'flues'], [226, 32, 46, 0.42, 1, 'blank', ''], [257, 34, 82, 0.46, 0, 'bands', 'head'], [289, 32, 60, 0.38, 3, 'grid', 'head'], [324, 38, 80, 0.40, 2, 'balcony', 'flues'], [364, 34, 56, 0.48, 1, 'fins', 'head'], [396, 40, 84, 0.36, 3, 'gallery', 'flues'], [434, 32, 50, 0.42, 0, 'blank', '']];
  var ROOFS = [[-52, 44, 34, 3, 'grid', 'flues'], [2, 40, 28, 1, 'grid', 'head'], [56, 46, 38, 0, 'grid', 'tank'], [116, 38, 29, 2, 'bands', 'flues'], [166, 44, 20, 3, 'blank', ''], [222, 34, 24, 2, 'blank', 'flues'], [270, 46, 36, 1, 'grid', 'head'], [330, 40, 30, 3, 'bands', 'flues'], [384, 44, 38, 0, 'grid', 'tank']];
  V.city = function () {
    var P = this.P, d = this.dpr, dusk = P.id === 'dusk', self = this; if (this.towns) return this.towns;
    var wall = [[dusk ? '#a4566c' : '#c8644f', 0.28], ['#cd8587', 0.34], ['#efdcc4', 0.40], ['#7f99ab', 0.30]], glow = mix(P.far[1], P.sky[3], 0.35);
    var tones = function (pale) { return wall.map(function (q) { var shade = mix(mix(q[0], P.mid[0], q[1] + 0.12), P.far[0], 0.16), sun = mix(mix(q[0], CREAM, 0.30), glow, 0.46), h = function (c) { return mix(c, P.haze, pale); }; return [h(shade), h(sun), h(mix(shade, P.near, 0.35)), h(mix(shade, sun, 0.16)), h(mix(sun, CREAM, 0.45))]; }); };
    var layer = function (T, quiet, mist, draw) { return tile(WIDTH, HIGH + 14, d, function (x) { draw(new Pen(x, T, P.shadow, quiet)); if (mist) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = vgrad(x, HIGH - 110, HIGH, [[0, rgba(P.haze, 0)], [1, rgba(P.haze, mist)]]); x.fillRect(0, 0, WIDTH, HIGH + 14); } }); };
    return this.towns = {
      hills: layer([mix(P.far[0], P.haze, 0.52), mix(P.far[1], P.haze, 0.42)], 1, 0.7, function (p) { p.hill([[-330, 260, 92], [40, 250, 104], [420, 270, 84], [800, 280, 100], [1130, 220, 76]]); }),
      far: layer(tones(0.52), 0.6, 0.45, function (p) { p.blocks(street(-505, -64, 40, 100, 5).concat(FAR_OFF, street(474, 1210, 40, 104, 9))); }),
      near: layer(tones(0.10), 1, 0.30, function (p) { p.blocks(street(-505, -70, 34, 96, 12).concat(MIDDLE, street(468, 1210, 34, 98, 27))); }),
      roofs: layer(tones(0.02), 1, 0.10, function (p) { var r = rng(77), L = ROOFS.slice(), u; for (u = -500; u < -70; u += 58) L.push([u, 34 + r() * 16, 22 + r() * 15, Math.floor(r() * 4), 'grid', ['head', 'flues', 'tank', ''][Math.floor(r() * 4)]]); for (u = 444; u < 1180; u += 58) L.push([u, 34 + r() * 16, 22 + r() * 15, Math.floor(r() * 4), 'grid', ['head', 'flues', 'tank', ''][Math.floor(r() * 4)]]); L.forEach(function (q, i) { p.low(q, i * 17 + 3); }); }),
      trees: layer([P.near, mix(P.near, P.mid[1], 0.30)], 1, 0, function (p) { p.trees(41); })
    };
  };
  /* ---------- the ground: a line of trees, a low wall, a pale deck and the pool ---------- */
  V.ground = function (x) {
    var W = this.W, H = this.H, P = this.P, K = this.wood, s = this.eye.s, y = this.wallY, f = this.pr.id[0] === 'f', self = this, i, top = y - 1.1 * s; this.strip(x, this.city().trees, 500, -HIGH);

    x.fillStyle = K.back; x.fillRect(0, top, W, y - top + 1); x.fillStyle = K.end; x.fillRect(0, top - 0.11 * s, W, 0.15 * s);
    x.fillStyle = vgrad(x, y, y + (this.gy - y) * 2.6 + 30, [[0, K.tile], [1, mix(K.tile, P.far[1], 0.6)]]); x.fillRect(0, y, W, H - y); x.strokeStyle = rgba(P.near, 0.08); x.lineWidth = 1; x.beginPath();
    if (f) for (i = -5; i <= 5; i++) { var a = this.at3(-12, LIP, i * 2.4), b = this.at3(-2.2, LIP, i * 2.4); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } else for (i = -7; i < 8; i++) { var c = this.at3(i * 2.4 + 0.9, LIP, WALL), e = this.at3(i * 2.4 + bank(FAR), LIP, FAR), u = 6; x.moveTo(c[0], c[1]); x.lineTo(c[0] + (e[0] - c[0]) * u, c[1] + (e[1] - c[1]) * u); }
    [0.42, 1.1, 2.0].forEach(function (q) { var yy = y + (self.gy - y) * q; x.moveTo(0, yy); x.lineTo(W, yy); }); x.stroke();
    if (!f && this.pr.k > 0.01) this.shades(x, [[-5.2, -3.45, 0, TOP, 0], [OUT, OUT + 0.14, 0, TOP, 0.3], [OUT, IN, 4.7, 4.7, 0.5, 0.5], [-5.3, -1.15, MID, MID, 0, 1.2], [-5.3, 0, TOP, TOP, 0, 1.35]].concat(this.nobody ? [] : [[4.9, 8.3, 0, 0.9, 10.4], [7.52, 7.60, 0, 3.0, 10.4]]));
  };
  // the sun is low, beyond the city and to the right: a metre of height throws 0.8 to the left and 2.6 towards us. Everything on the deck keeps to that. Each: from x, to x, from height, to height, z, half its depth
  var SUN = [0.8, 2.6];
  V.shades = function (x, L) {
    var self = this, P = this.P; x.fillStyle = 'rgba(' + P.shadow + ',.20)'; x.beginPath(); L.forEach(function (q) {
      var d = q[5] || 0, at = function (a, y, z) { return self.at3(a - y * SUN[0], LIP, z - y * SUN[1]); }, R = d ? [at(q[0], q[2], q[4] + d), at(q[1], q[2], q[4] + d), at(q[1], q[2], q[4] - d), at(q[0], q[2], q[4] - d)] : [at(q[0], q[2], q[4]), at(q[1], q[2], q[4]), at(q[1], q[3], q[4]), at(q[0], q[3], q[4])];
      R.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); }); x.fill();
  };
  V.edge = function () {             // the corner of the pool, and how its side leaves the picture
    var W = this.W; if (this.pr.id[0] === 'f') { var y = this.at3(-2.2, 0, 0)[1]; return [[-9, y], [W + 9, y]]; } if (this.pr.k < 0.01) return [[-9, this.gy], [-9, this.gy], [W + 9, this.gy]]; var a = this.at3(bank(FAR), 0, FAR), b = this.at3(bank(-60), 0, -60); return [b, a, [W + 9, a[1]]];
  };
  V.inPool = function (x) { var E = this.edge(); x.beginPath(); x.moveTo(-9, this.H + 9); if (E[0][0] > -9) x.lineTo(-9, E[0][1]); E.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.lineTo(this.W + 9, this.H + 9); x.closePath(); x.clip(); };
  V.water = function (x) { var y = this.edge()[1][1], H = this.H, h = H - y; x.save(); this.inPool(x); x.fillStyle = vgrad(x, y, H, [[0, mix(POOL[0], this.P.sky[3], 0.42)], [clamp(24 / h, 0, 0.2), POOL[1]], [0.27, POOL[2]], [0.60, POOL[3]], [1, POOL[4]]]); x.fillRect(0, y, this.W, h); x.restore(); };
  V.shine = function (x, t) {        // what lies on the water: the stand and the trees upside down, the lines on the floor, the start screen's glints and small strokes
    var W = this.W, H = this.H, P = this.P, s = this.eye.s, f = this.pr.id[0] === 'f', y0 = this.edge()[1][1], i, y, u, w, px, gl = this.reduced ? 0 : this.t, j = this.jump, self = this;
    x.save(); x.beginPath(); x.rect(0, y0, W, 6 * s); x.clip(); if (f || this.pr.k < 0.01) { x.translate(0, y0); x.scale(1, -0.62); x.globalAlpha = 0.24; x.translate(0, -this.wallY); this.strip(x, this.city().trees, 500, -HIGH); } else { x.globalAlpha = 0.34; this.place(x, this.standTile(true)); } x.restore();
    x.lineWidth = Math.max(1.4, 0.16 * s); [0.12, 0.26, 0.46, 0.73].forEach(function (q, n) { var yy = y0 + q * (H - y0), d = -(yy - self.gy) / (Math.max(self.pr.k, 0.09) * s); x.strokeStyle = rgba(POOL[4], 0.26 - 0.03 * n); x.beginPath(); for (px = -8; px <= W + 8; px += 8) { var wx = self.eye.x + (px - W / 2) / s, sw = j ? self.swell(wx, d) : 0; x.lineTo(px, yy + Math.sin(px * 0.021 + gl * 0.5 + n * 2) * 1.3 + sw * 3.2 * Math.sin(px * 0.16 - gl * 3)); } x.stroke(); });
    x.fillStyle = P.sun; for (i = 0; i < 40; i++) { u = i / 40; var q = Math.sin(gl * (1.1 + hash(i) * 1.6) + i * 2.4); if (q < -0.3) continue; y = y0 + 5 + Math.pow(u, 1.25) * 126; w = (5 + hash(i + 9) * 17) * (0.6 + u); x.globalAlpha = (0.60 - u * 0.52) * (0.5 + 0.5 * q); x.beginPath(); x.ellipse(this.sx + (hash(i + 33) - 0.5) * (14 + u * 88), y, w, 0.9 + u * 0.7, 0, 0, TAU); x.fill(); } x.globalAlpha = 1;
    for (i = 0; i < 26; i++) { u = i / 26; y = y0 + 12 + Math.pow(u, 1.15) * (H - y0); px = mod(hash(i + 301) * (W + 160) - this.eye.x * s * lerp(0.2, 1, u), W + 160) - 80; w = lerp(12, 62, hash(i + 77)) * (0.6 + u); x.strokeStyle = rgba(P.sky[3], lerp(0.24, 0.05, u)); x.lineWidth = 1 + u * 0.6; x.beginPath(); x.moveTo(px - w / 2, y); x.quadraticCurveTo(px, y - 1.6 + Math.sin(gl + i) * 1.1, px + w / 2, y); x.stroke(); }
  };
  V.coping = function (x) {          // the white edge, and the shaded strip of pool wall under it
    var E = this.edge(), s = this.eye.s, h = LIP * s, i; x.lineJoin = 'miter'; x.fillStyle = mix(this.P.far[0], POOL[1], 0.45); x.beginPath(); E.forEach(function (p) { x.lineTo(p[0], p[1]); }); for (i = E.length - 1; i >= 0; i--) x.lineTo(E[i][0], E[i][1] - h); x.fill(); x.strokeStyle = this.wood.end; x.lineWidth = Math.max(2, 0.17 * s); x.beginPath(); E.forEach(function (p) { x.lineTo(p[0], p[1] - h); }); x.stroke();
  };

  /* ---------- the tower: poured in one piece. It rises, leans, and lets a platform go at each level, every one reaching a different distance ---------- */
  var MID = 6.8, LOW = 2.6, DECKS = [[-5.3, 0, TOP, 1.35], [-5.3, -1.15, MID, 1.2], [-4.6, -1.9, LOW, 1.4]], WELL = [-9.2, 3.4, -2.6, TOP + 5], THICK = 0.55, POLE = [-5.15, 1.05];
  // the stair behind it: straight flights and landings, and nothing to look at. Each flight: from x, from height, to x, to height, z
  var FOOT = -5.25, OUT = -7.6, IN = -6.98, STAIR = [[IN, LIP, FOOT, LOW, 0.85], [FOOT, LOW, IN, 4.7, 0.30], [IN, 4.7, FOOT, MID, 0.85], [FOOT, MID, IN, 8.87, 0.30], [IN, 8.87, FOOT, 10.93, 0.85], [FOOT, 10.93, IN, TOP, 0.30]];
  V.trunk = function (x, at, z, light) {    // the outline of the tower at a depth z; or only the light along the undersides, which is widest where the concrete is deepest
    var L = function (a, b) { var p = at(a, b, z); x.lineTo(p[0], p[1]); }, M = function (a, b) { var p = at(a, b, z); x.moveTo(p[0], p[1]); }, C = function (a, b, c, d, e, f) { var p = at(a, b, z), q = at(c, d, z), r = at(e, f, z); x.bezierCurveTo(p[0], p[1], q[0], q[1], r[0], r[1]); };
    var high = function () { C(-1.9, 12.6, -3.30, 11.7, -3.45, 8.9); C(-3.48, 8.2, -3.45, 7.5, -3.45, MID); }, mid = function () { C(-2.4, 6.42, -3.35, 5.8, -3.42, 4.4); C(-3.45, 3.7, -3.45, 3.1, -3.45, LOW); }, low = function () { C(-2.7, 2.30, -3.28, 1.9, -3.32, LIP); }; x.beginPath();
    if (light) { M(0, TOP - 0.2); high(); C(-4.50, 11.3, -3.2, 12.62, 0, TOP - 0.2); M(-1.15, MID - 0.2); mid(); C(-4.3, 5.4, -3.2, 6.42, -1.15, MID - 0.2); M(-1.9, LOW - 0.2); low(); L(-3.72, LIP); C(-3.68, 1.9, -3.1, 2.35, -1.9, LOW - 0.2); return; }
    M(-5.38, LIP); C(-5.14, 3.6, -5.02, 8.4, -5.0, TOP); L(0, TOP); L(0, TOP - 0.2); high(); L(-1.15, MID); L(-1.15, MID - 0.2); mid(); L(-1.9, LOW); L(-1.9, LOW - 0.2); low(); x.closePath();
  };
  V.stair = function (x, at, quad, line) {
    var K = this.wood, w = 0.24, landing = function (a, b, y) { quad([[a, y, -0.02], [b, y, -0.02], [b, y, 1.15], [a, y, 1.15]], K.deck); quad([[a, y - 0.16, -0.02], [b, y - 0.16, -0.02], [b, y, -0.02], [a, y, -0.02]], K.cool); quad([[b, y - 0.16, -0.02], [b, y, -0.02], [b, y, 1.15], [b, y - 0.16, 1.15]], K.end); };
    [1.1, 0.02].forEach(function (z) { line([OUT + 0.06, LIP, z], [OUT + 0.06, TOP, z], 0.10, K.dim); }); landing(OUT, IN, 4.7); landing(OUT, IN, 8.87); landing(FOOT - 0.1, -4.8, 10.93); landing(OUT, -5.2, TOP); landing(FOOT - 0.1, -4.8, LOW); landing(FOOT - 0.1, -4.8, MID); 
    STAIR.slice().sort(function (a, b) { return b[4] - a[4]; }).forEach(function (f) { var a = f[0], b = f[1], c = f[2], d = f[3], z = f[4], up = c > a; quad([[a, b, z - w], [a, b, z + w], [c, d, z + w], [c, d, z - w]], up ? K.dim : K.cool); quad([[a, b - 0.20, z - w], [c, d - 0.20, z - w], [c, d + 0.20, z - w], [a, b + 0.20, z - w]], mix(K.dim, K.cool, up ? 0.35 : 0.65)); }); if (this.pr.id[0] !== 'f') { [0.98, 0.52].forEach(function (h) { line([OUT, TOP + h, 0], [-5.3, TOP + h, 0], h > 0.6 ? 0.07 : 0.045, K.rail); }); line([OUT, TOP, 0], [OUT, TOP + 0.98, 0], 0.05, K.rail); }
  };
  V.paintTower = function (x, at, s, m) {            // at(x, y, z): where a point goes; m: the reflection, which sees the undersides
    var K = this.wood, pr = this.pr, fr = pr.id[0] === 'f', self = this, line = function (a, b, w, c) { var p = at(a[0], a[1], a[2]), q = at(b[0], b[1], b[2]); x.strokeStyle = c; x.lineWidth = Math.max(1, w * s); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); }, quad = function (a, c) { x.fillStyle = c; poly(x, a.map(function (p) { return at(p[0], p[1], p[2]); })); }; x.lineCap = 'round'; x.lineJoin = 'round';
    // rails: two thin lines and few posts. The front end of each drops to the platform in one curve
    var rail = function (a, b, y, z, c) { [0.98, 0.52].forEach(function (h, i) { var p = at(a, y + h, z), q = at(b - 0.45, y + h, z), e = at(b, y + h, z), g = at(b, y + (i ? 0.05 : 0.45), z), o = at(b, y, z); x.strokeStyle = c; x.lineWidth = Math.max(1, (i ? 0.045 : 0.07) * s); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); if (!i) { x.quadraticCurveTo(e[0], e[1], g[0], g[1]); x.lineTo(o[0], o[1]); } else x.lineTo(at(b - 0.04, y + h, z)[0], q[1]); x.stroke(); }); var n = Math.max(1, Math.round((b - a) / 1.25)); for (var i = 0; i < n; i++) { var px = a + (b - a) * i / n; line([px, y, z], [px, y + 0.98, z], 0.05, c); } };
    var cross = function (a, y, d, c) { line([a, y + 0.98, -d], [a, y + 0.98, d], 0.07, c); line([a, y + 0.52, -d], [a, y + 0.52, d], 0.045, c); [-1, 0, 1].forEach(function (k) { line([a, y, k * d], [a, y + 0.98, k * d], 0.05, c); }); };
    this.stair(x, at, quad, line); line([POLE[0], TOP, POLE[1]], [POLE[0], TOP + 3.6, POLE[1]], 0.08, K.post); if (fr) { // square on: the stair, a tall narrow blade before it, and three plates in front of that
      var blade = function (y0, y1, w0, w1, c) { quad([[-3.3, y0, -w0], [-3.3, y0, w0], [-3.3, y1, w1], [-3.3, y1, -w1]], c); }; blade(LIP, TOP - 0.3, 0.80, 0.62, K.face); blade(LIP, TOP - 0.3, 0.80, 0.62, K.face); quad([[-3.3, LIP, 0.40], [-3.3, LIP, 0.80], [-3.3, TOP - 0.3, 0.62], [-3.3, TOP - 0.3, 0.30]], K.end);
      [DECKS[2], DECKS[1], DECKS[0]].forEach(function (d) { var y = d[2], w = d[3], a = d[1], n = Math.max(d[0], -5); if (y > 3) cross(n, y, w - 0.07, K.far); quad([[a, y - 0.2, -w], [a, y - 0.2, w], [-3.3, y - (y > 9 ? 3.4 : y > 3 ? 2.2 : 1.5), 0.66], [-3.3, y - (y > 9 ? 3.4 : y > 3 ? 2.2 : 1.5), -0.66]], m ? K.under : K.back); if (!m) quad([[n, y, -w], [a, y, -w], [a, y, w], [n, y, w]], K.deck); quad([[a, y - 0.22, -w], [a, y, -w], [a, y, w], [a, y - 0.22, w]], K.end); if (y > 3) [-1, 1].forEach(function (k) { line([n, y + 0.98, k * (w - 0.07)], [a - 1.4, y + 0.98, k * (w - 0.07)], 0.07, K.rail); line([a - 1.4, y, k * (w - 0.07)], [a - 1.4, y + 0.98, k * (w - 0.07)], 0.06, K.rail); }); });
      return;
    }
    DECKS.forEach(function (d) { if (d[2] > 3) rail(d[0], d[1] - (d[2] === TOP ? 1.5 : 0.45), d[2], d[3] - 0.07, K.far); });
    if (m) DECKS.forEach(function (d) { quad([[d[0], d[2] - 0.22, -d[3]], [d[1], d[2] - 0.22, -d[3]], [d[1], d[2] - 0.22, d[3]], [d[0], d[2] - 0.22, d[3]]], K.under); });
    x.fillStyle = K.end; this.trunk(x, at, THICK); x.fill();                                    // the far side, which the sun catches along its edges
    if (!m && pr.k > 0.001) DECKS.forEach(function (d) { quad([[d[0], d[2], -d[3]], [d[1], d[2], -d[3]], [d[1], d[2], d[3]], [d[0], d[2], d[3]]], K.deck); });
    DECKS.forEach(function (d) { quad([[d[1], d[2] - 0.22, -d[3]], [d[1], d[2], -d[3]], [d[1], d[2], d[3]], [d[1], d[2] - 0.22, d[3]]], K.end); });
    x.fillStyle = K.cool; this.trunk(x, at, -1.0); x.fill(); DECKS.forEach(function (d) { quad([[d[0], d[2] - 0.22, -d[3]], [d[1], d[2] - 0.22, -d[3]], [d[1], d[2], -d[3]], [d[0], d[2], -d[3]]], K.cool); });
    x.fillStyle = K.end; this.trunk(x, at, -1.0, true); x.fill();       // two tones, like the hills: the side in the shade, and the sun along every underside
    x.strokeStyle = rgba(this.P.near, 0.13); x.lineWidth = Math.max(1, 0.03 * s); x.beginPath(); [[-5.2, 3.3, -3.85], [-5.02, 9.9, -4.0]].forEach(function (q) { var a = at(q[0], q[1], -1), b = at(q[2], q[1], -1); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); }); x.stroke();      // where one day's pour met the next
    DECKS.forEach(function (d) { if (d[2] > 3) rail(d[0], d[1] - (d[2] === TOP ? 1.5 : 0.45), d[2], -d[3] + 0.07, K.rail); });
  };
  V.pennant = function (x, a, b, s, t) {       // a long plain streamer, red like the umbrella: it says there is a little air this morning, and nothing else
    var i, n = 16, L = 2.6 * s, f = function (u, v) { return [a + u * L, b + (v * (1 - u * 0.86) + 0.12 * u + Math.sin(u * 5.0 - t * 2.1) * 0.13 * u) * s]; }; x.fillStyle = RED; x.beginPath(); for (i = 0; i <= n; i++) x.lineTo.apply(x, f(i / n, 0)); for (i = n; i >= 0; i--) x.lineTo.apply(x, f(i / n, 0.42)); x.fill();
  };
  V.towerTile = function (m) {       // painted once for each viewpoint, then moved about
    var key = this.pr.id + (m ? 'm' : ''), T = this.tiles[key], self = this, pr = this.pr, s = this.PX * 1.42, f = pr.id[0] === 'f'; if (T) return T; var a0 = f ? -3 : WELL[0], a1 = f ? 3 : WELL[1], b0 = m ? -WELL[3] : WELL[2], b1 = m ? -WELL[2] : WELL[3];
    T = this.tiles[key] = tile((a1 - a0) * s, (b1 - b0) * s, this.dpr, function (x) { self.paintTower(x, function (px, y, z) { if (m) y = -y; return [((px * pr.r[0] + z * pr.r[2]) - a0) * s, (b1 - (px * pr.u[0] + y + z * pr.u[2])) * s]; }, s, m); }); T.a = a0; T.b = b1; T.s = s; return T;
  };
  V.tower = function (x, m) {
    var T = this.towerTile(m), e = this.eye, k = e.s / T.s, px = this.W / 2 + (T.a - e.x) * e.s, py = this.H / 2 - (T.b - e.y) * e.s, w = T.w * k, h = T.h * k, j = this.jump, t = this.t, gy = this.gy, top = this.at3(POLE[0], TOP + 3.6, POLE[1]); if (px > this.W || px + w < 0) return;
    if (!m) { x.drawImage(T, px, py, w, h); if (top[0] > 0) this.pennant(x, top[0], top[1], e.s, this.reduced ? 0.6 : t); return; }
    x.save(); var near = j ? this.swell(-1, 0) : 0, st = 3, y0 = Math.floor(Math.max(py, gy - 0.6 * e.s)), y1 = Math.min(py + h, this.H); for (var y = y0; y < y1; y += st) { var d = (y - gy) / e.s, sw = j ? this.swell(-1.5, -d * 1.1) + 0.4 * near : 0, q = (this.reduced ? 0 : Math.sin(y * 0.21 + t * 1.5) * 0.5 + Math.sin(y * 0.083 - t * 0.9) * 0.7) * (0.5 + d * 0.10) + sw * (this.reduced ? 1.1 : 3.2) * Math.sin(y * 0.30 - t * 6); x.globalAlpha = 0.46 * clamp(1.12 - d / 12.5, 0, 1); x.drawImage(T, 0, (y - py) / k * this.dpr, T.width, st / k * this.dpr, px + q, y, w, st); } x.restore();
  };

  /* ---------- who is there: a low stand along the far side, three judges at a table, one umbrella. The people are a pattern before they are people, and the stair behind the dive is kept clear ---------- */
  var SKIN = ['#e2b394', '#9a6748', '#c98f6c'], TIERS = 5, BX = -1.5, BZ = 12.3, RUN = 0.95, RISE = 0.36, BAY = 2.7, BAYS = 6, PIER = 2.9, WIDE = 0.26, HALL = 2.35, RIB = 0.26;       // BAY: from one frame to the next; PIER: the first; HALL: how tall the gallery behind the seats is
  V.seat = function (row, n) { return [PIER + Math.floor(n / 4) * BAY + 0.58 + (n % 4) * 0.60, LIP + (row + 1) * RISE, BZ + (row + 0.55) * RUN]; };
  V.taken = function (row, n) { return n < BAYS * 4 && !(row < 3 && n > 1 && n < 9) && hash(row * 41 + n * 7 + 5) < 0.36; };
  function riser0(K, P) { return mix(K.cool, P.far[0], 0.22); }
  function rows(a) { return BX + a * (PIER - BX) / TIERS; }          // each row starts a little farther along than the one below it, so the end of the stand comes down to the deck in one line, and the city comes in behind the dive
  V.standTile = function (m) {
    var key = 'stand' + this.pr.id + (m ? 'm' : ''), T = this.tiles[key], self = this, pr = this.pr, s = this.PX * 1.5, P = this.P, K = this.wood; if (T) return T; var end = PIER + BAYS * BAY + WIDE, a0 = BX - 1, a1 = end + 2, zb = BZ + TIERS * RUN, yb = LIP + TIERS * RISE, ys = yb + HALL, b1 = pr.k * 18 + ys + 1.2, b0 = -0.6; if (m) { b1 = pr.k * 18 + 0.4; b0 = -(ys + 1.2); }
    T = this.tiles[key] = tile((a1 - a0) * s, (b1 - b0) * s, this.dpr, function (x) {
      var at = function (a, y, z) { return [(a + z * pr.r[2] - a0) * s, (b1 - ((m ? -y : y) + z * pr.u[2])) * s]; }, row, n, i, a, haze = mix(P.haze, P.far[0], 0.5), quad = function (L, c) { x.fillStyle = c; poly(x, L.map(function (p) { return at(p[0], p[1], p[2]); })); }, line = function (a, b, w, c) { var p = at(a[0], a[1], a[2]), q = at(b[0], b[1], b[2]); x.strokeStyle = c; x.lineWidth = Math.max(1, w * s); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); };
      var cloth = [P.near, '#6fa8b0', CREAM, '#7c2f45', P.mid[0], CREAM, P.near, '#6fa8b0'], hats = [CREAM, P.tree, CREAM, '#f2b84b'], riser = mix(K.cool, P.far[0], 0.22), chair = mix(POOL[2], riser0(K, P), 0.50), shadow = mix(K.tile, P.far[0], 0.42), zf = zb - 2.7, UP = 0.42, k = SUN[0] / SUN[1];
      // the vaults, from behind: thin shells, one to a bay, springing from pier to pier. The half that faces the sun is lit
      var arch = function (n, u, z) { return [PIER + WIDE / 2 + (n + u) * BAY, ys + UP * (1 - Math.pow(2 * u - 1, 2)), z]; }, half = function (n, u0, u1, c) { var L = []; for (i = 0; i <= 8; i++) L.push(arch(n, lerp(u0, u1, i / 8), zf)); for (i = 8; i >= 0; i--) L.push(arch(n, lerp(u0, u1, i / 8), zb + 0.3)); quad(L, c); };
      line([rows(TIERS), yb + 0.9, zb], [end, yb + 0.9, zb], 0.045, K.rail);
      for (n = 0; n <= BAYS; n++) { a = PIER + n * BAY; quad([[a, yb, zb - 0.1], [a + WIDE, yb, zb - 0.1], [a + WIDE, ys + 0.03, zb - 0.1], [a, ys + 0.03, zb - 0.1]], riser); quad([[a + WIDE, yb, zb - 0.1], [a + WIDE, yb, zb + 0.6], [a + WIDE, ys, zb + 0.6], [a + WIDE, ys, zb - 0.1]], K.end); }
      for (n = 0; n < BAYS; n++) { half(n, 0, 0.5, mix(K.cool, K.end, 0.42)); half(n, 0.5, 1, K.end); x.strokeStyle = mix(riser, P.far[0], 0.35); x.lineWidth = 0.10 * s; x.lineJoin = 'round'; x.beginPath(); for (i = 0; i <= 16; i++) { var q = arch(n, i / 16, zf), g = at(q[0], q[1] - 0.05, q[2]); x.lineTo(g[0], g[1]); } x.stroke(); }
      for (row = TIERS - 1; row >= 0; row--) {
        var y0 = LIP + row * RISE, z = BZ + row * RUN, y1 = y0 + RISE, x0 = rows(row), x1 = rows(row + 1); quad([[x0, y1, z], [end, y1, z], [end, y1, z + RUN], [x1, y1, z + RUN]], K.tile);
        for (n = 0; n <= BAYS; n++) { a = PIER + n * BAY; var b = a - (zb - z) * k - 0.1, c = a - (zb - z - RUN) * k - 0.1; quad([[Math.max(x0, b - 0.18), y1, z], [b + WIDE, y1, z], [c + WIDE, y1, z + RUN], [Math.max(x1, c - 0.18), y1, z + RUN]], shadow); }       // the piers' shadows come down the steps together
        if (!m) for (n = 0; n < BAYS * 4; n++) {
          var p = self.seat(row, n), e = at(p[0], p[1], p[2]); x.fillStyle = chair; x.beginPath(); x.roundRect(e[0] - 0.17 * s, e[1] - 0.25 * s, 0.34 * s, 0.25 * s, [0.09 * s, 0.09 * s, 0, 0]); x.fill(); if (self.nobody || !self.taken(row, n)) continue;
          var h0 = hash(row * 13 + n * 3 + 1), h = 0.60 + h0 * 0.10; x.fillStyle = mix(cloth[Math.floor(hash(row * 17 + n * 5) * cloth.length)], haze, 0.36); limb(x, [e[0], e[1] - 0.12 * s], 0.24 * s, [e[0], e[1] - (h - 0.12) * s], 0.17 * s); x.fillStyle = mix(SKIN[Math.floor(hash(row * 7 + n * 11) * 3)], haze, 0.24); x.beginPath(); x.ellipse(e[0], e[1] - (h + 0.18) * s, 0.125 * s, 0.15 * s, 0, 0, TAU); x.fill(); if (h0 < 0.6) { x.fillStyle = mix(hats[Math.floor(hash(n * 19 + row) * hats.length)], haze, 0.22); x.beginPath(); x.arc(e[0], e[1] - (h + 0.22) * s, 0.15 * s, Math.PI, 0); x.fill(); x.fillRect(e[0] - 0.22 * s, e[1] - (h + 0.24) * s, 0.44 * s, 0.045 * s); }
        }
        quad([[x0, y0, z], [end, y0, z], [end, y1, z], [x0, y1, z]], riser); line([x0, y1, z], [end, y1, z], 0.035, K.end);
      }
      // the ribs: the piers come down over the steps to the deck, so that each frame is one piece from the ground to the vault
      for (n = 0; n <= BAYS; n++) { a = PIER + n * BAY; quad([[a, LIP, BZ - 0.25], [a + WIDE, LIP, BZ - 0.25], [a + WIDE, LIP + RISE + RIB, BZ - 0.1], [a, LIP + RISE + RIB, BZ - 0.1]], K.cool); quad([[a, LIP + RISE + RIB, BZ - 0.1], [a + WIDE, LIP + RISE + RIB, BZ - 0.1], [a + WIDE, yb + RIB, zb - 0.1], [a, yb + RIB, zb - 0.1]], K.end); }
      quad([[rows(0) - 0.2, LIP, BZ - 0.1], [rows(0) + 0.1, LIP, BZ - 0.1], [PIER, yb, zb], [PIER, yb + 0.55, zb], [rows(0) - 0.2, LIP + 0.50, BZ - 0.1]], K.cool); line([rows(0) - 0.2, LIP + 0.50, BZ - 0.1], [PIER + 0.05, yb + 0.55, zb], 0.11, K.end);       // and the end of it, one line down to the deck
    }); T.a = a0; T.b = b1; T.s = s; return T;
  };
  V.place = function (x, T) { var e = this.eye, k = e.s / T.s; x.drawImage(T, this.W / 2 + (T.a - e.x) * e.s, this.H / 2 - (T.b - e.y) * e.s, T.w * k, T.h * k); };
  V.stand = function (x, t) {
    if (this.pr.id[0] === 'f') return; var s = this.eye.s, up = this.nobody ? 0 : this.cheering(t), n, row, self = this;
    if (this.pr.k > 0.01) { x.fillStyle = 'rgba(' + this.P.shadow + ',.20)'; for (n = 0; n <= BAYS; n++) { var a = PIER + n * BAY - 0.1 - TIERS * RUN * SUN[0] / SUN[1], g = (BZ - FAR) * SUN[0] / SUN[1]; poly(x, [[a, BZ], [a + WIDE, BZ], [a + WIDE - g, FAR], [a - 0.18 - g, FAR]].map(function (p) { return self.at3(p[0], LIP, p[1]); })); } } this.place(x, this.standTile());
    if (up > 0.02) { x.lineCap = x.lineJoin = 'round'; x.lineWidth = 0.075 * s; SKIN.forEach(function (c, k) { x.strokeStyle = mix(c, self.P.haze, 0.2); x.beginPath(); for (row = 0; row < TIERS; row++) for (n = 0; n < BAYS * 4; n++) { if (!self.taken(row, n) || hash(row * 31 + n) > 0.42 || Math.floor(hash(row * 7 + n * 11) * 3) !== k) continue; var p = self.seat(row, n), q = self.at3(p[0], p[1], p[2]), h = up * (0.75 + 0.25 * Math.sin(t * 6 + n + row)); if (q[0] > self.W + 9) continue; [-1, 1].forEach(function (d) { x.moveTo(q[0] + d * 0.12 * s, q[1] - 0.55 * s); x.lineTo(q[0] + d * (0.25 + 0.03 * h) * s, q[1] - (0.42 + 0.24 * h) * s); x.lineTo(q[0] + d * 0.20 * s, q[1] - (0.55 + 0.48 * h) * s); }); } x.stroke(); }); }
    this.judges(x);
  };
  V.judges = function (x) {
    if (this.pr.id === 'side5' || this.nobody) return; var s = this.eye.s, P = this.P, p = this.at3(4.55, LIP, 10.4), w = 3.4 * s, i, dark = P.tree; if (p[0] > this.W + 20) return; x.save(); x.translate(p[0], p[1]);
    var ux = 3.0 * s, uy = -2.75 * s, R = 1.05 * s; x.fillStyle = K0(this); x.fillRect(ux - 0.03 * s, uy, 0.06 * s, -uy); for (i = 0; i < 6; i++) { var a = -1 + i / 3, b = a + 1 / 3, X = function (v) { return ux + Math.sin(v * Math.PI / 2) * R; }; x.fillStyle = i % 2 ? CREAM : RED; x.beginPath(); x.moveTo(ux, uy - 0.42 * s); x.quadraticCurveTo(ux + Math.sin(a * Math.PI / 2) * R * 0.72, uy - 0.34 * s, X(a), uy); x.lineTo(X(b), uy); x.quadraticCurveTo(ux + Math.sin(b * Math.PI / 2) * R * 0.72, uy - 0.34 * s, ux, uy - 0.42 * s); x.fill(); }
    var M = this.marks; for (i = 0; i < 3; i++) { var px = (0.60 + i * 1.10) * s, q = (-0.80 + (M ? 0.05 * smooth((M.on - 0.1 - i * 0.12) / 0.4) * (1 - smooth((M.up + 0.1) / 0.3)) : 0)) * s; window.Venue.prototype.bust.call(this, x, px, q - 0.04 * s, 0.82 * s, { coat: CREAM, dark: P.far[0], skin: SKIN[i], hand: SKIN[i], bare: true, up: this.lift ? this.lift[i] : 0, to: i === 1 ? [0.50, 1.10] : [0.42 + (this.sway || 0) * (i ? -1 : 1), 1.28] }); x.fillStyle = SKIN[i]; x.beginPath(); x.ellipse(px, q - 0.74 * s, 0.14 * s, 0.165 * s, 0, 0, TAU); x.fill(); x.fillStyle = [dark, '#6fa8b0', '#f2b84b'][i]; x.beginPath(); x.arc(px, q - 0.79 * s, 0.165 * s, Math.PI, 0); x.fill(); x.fillRect(px - 0.28 * s, q - 0.81 * s, 0.56 * s, 0.055 * s); }
    x.fillStyle = dark; x.fillRect(0, -0.84 * s, w, 0.84 * s); x.fillStyle = CREAM; x.fillRect(-0.06 * s, -0.90 * s, w + 0.12 * s, 0.10 * s); x.fillStyle = RED; x.fillRect(0, -0.62 * s, w, 0.11 * s); x.restore();
  };
  function K0(v) { return v.wood.end; }
  V.cheering = function (t) { var j = this.jump; if (!j || j.shut || this.reduced) return 0; var u = t - j.touch, g = j.grade(); return j.told && g < 4 ? smooth((u - 0.2) / 0.35) * (1 - smooth((u - 2.6) / 1.2)) * lerp(1, 0.5, g / 3) : 0; };

  /* ---------- the water's answer ---------- */
  /* First the water heaves where the diver went in; then a few waves leave the place, spread, slow and lose height. A clean entry lifts the pool a little, two or three times, and evenly;
     a rough one sends more, higher and out of true, and leaves broken water behind it. The swimmer coming up makes a small disturbance of their own. It all follows from the entry's own splash: when it began, and its grade. */
  V.waves = function (j) {
    if (j.seaOf === j.sprayKey) return j.seaL; j.seaOf = j.sprayKey; var r = rng((j.seed || 1) * 5077 + 29), L = j.seaL = [], up, i, a, d, n;
    j.spray.forEach(function (c) {
      var g = c.g, flop = c.flat, half = flop ? 1.15 : 0.16, high = [0.90, 1.00, 1.14, 1.30, 1.50, 1.85][g], x = c.x, m = c.t0; if (flop && c.H < 1) return;
      L.push({ t0: m, x: x, z: 0, h: (c.first ? 1 : high) * 1.5, v: 0.9, r0: half * 0.8 + 0.10, l: 0.95, k: 1, main: true, heave: true }); if (c.first) { L.push({ t0: m + 0.10, x: x, z: 0, h: 0.95, v: 1.75, r0: half, l: 6, w: 0, k: 0.3 + r() * 1.1, main: true }); return; }
      n = [2, 2, 3, 4, 4, 5][g]; for (i = 0; i < n; i++) L.push({ t0: m + 0.10 + i * [0.62, 0.54, 0.48, 0.42, 0.38, 0.34][g], x: x, z: 0, h: high * Math.pow(0.80, i), v: [1.75, 1.8, 1.9, 2.0, 2.15, 2.4][g] * Math.pow(0.95, i), r0: half, l: 7, w: [0, 0, 0.014, 0.026, 0.040, 0.055][g] * (0.6 + r()), k: i * 1.85 + 0.3 + r() * 1.1, main: true });
      n = [0, 2, 5, 9, 14, 20][g]; for (i = 0; i < n; i++) { a = r() * TAU; d = Math.sqrt(r()) * (half + [0, 0.5, 0.8, 1.1, 1.5, 2.1][g]); L.push({ t0: m + 0.12 + r() * 0.35, x: x + Math.cos(a) * d, z: Math.sin(a) * d, vx: Math.cos(a) * 0.16, vz: Math.sin(a) * 0.16, h: 0.55 + r() * 0.65, l: [0, 1.1, 1.5, 2.0, 2.6, 3.3][g] * (0.6 + 0.4 * r()), k: r() * 6, broken: true }); }
      n = [0, 1, 3, 6, 9, 14][g]; for (i = 0; i < n; i++) { a = r() * TAU; d = half + (0.5 + r()) * [0, 0.4, 0.7, 1.1, 1.5, 2.3][g]; L.push({ t0: m + [0, 0.5, 0.7, 0.9, 1.2, 1.2][g] * (0.7 + 0.5 * r()), x: x + Math.cos(a) * d, z: Math.sin(a) * d, h: 0.30 + r() * 0.2, v: 0.62, r0: 0.05, l: 1.5, k: i }); }      // where the drops come down
    });
    if (j.told && j.sprayKey !== 'wait') { up = j.up_; for (i = 0; i < 3; i++) L.push({ t0: up + 2.12 + i * 0.70, x: j.up()[0], z: 0, h: 0.62 * Math.pow(0.84, i), v: 1.0, r0: 0.34, l: 3.6, k: i * 1.7 + 4, main: true }); }
    return L;
  };
  V.sea = function (t) {             // the waves alive at this moment: where each has got to, and how high it still is
    var now = this.live = [], j = this.jump, L = j ? this.waves(j) : [], i; for (i = 0; i < L.length; i++) { var q = L[i], u = t - q.t0; if (u <= 0 || u >= q.l || (this.reduced && (!q.main || q.heave))) continue; var h = q.h * smooth(u / 0.16) * Math.exp(-u / (0.40 * q.l)) * smooth((q.l - u) / (0.35 * q.l)) * (this.reduced ? 0.7 : 1); if (h > 0.03) now.push({ q: q, u: u, h: h, r: q.broken ? 0 : q.r0 + q.v * 2.9 * (1 - Math.exp(-u / 2.9)) }); }
  };
  V.swell = function (x, z) {        // how much the water is lifting here, for whatever is reflected in it
    var a = 0, L = this.live, i; for (i = 0; i < L.length; i++) { var w = L[i], q = w.q; if (!q.main) continue; var dx = x - q.x, dz = z - q.z, d = Math.sqrt(dx * dx + dz * dz) - w.r; if (d < 1.4 && d > -1.4) a += 0.62 * w.h * Math.exp(-d * d * 3); } return a;
  };
  /* A ripple has no line and no colour of its own: it is the same water, tilted. The face that leans toward us shows what lies deeper in the pool, the face behind the crest what lies further off and lighter.
     So each wave is two flat bands, one either side of its crest. Both are cut from the picture already on the water, moved a little (that bends the tower, the stand, the lanes and the diver where a wave
     crosses them), and then taken one step along the pool's own colours. Seen from the side a wave shows only where it leans to us or from us, so it is never a whole ring; from above, where it leans to the sun. */
  var ARC = []; (function () { for (var i = 0; i <= 20; i++) { var v = i / 20 * Math.PI; ARC.push([Math.cos(v), Math.sin(v), Math.pow(Math.sin(v), 1.5)]); } })();
  function shape(x, L) { x.beginPath(); for (var i = 0; i < L.length; i++) { var p = L[i], n = p.length; x.moveTo(p[0], p[1]); for (var k = 2; k < n; k += 2) x.lineTo(p[k], p[k + 1]); x.closePath(); } x.clip(); }
  V.rings = function (x, t) {
    var L = this.live; if (!L.length) return; var s = this.eye.s, top = !!this.pr.near, ky = Math.max(this.pr.k, 0.012), W = this.W, H = this.H, dx = top ? 0.55 : 0, dy = top ? -0.835 : -1, up = [], lo = [], X0 = 1e9, X1 = -1e9, Y0 = 1e9, Y1 = -1e9, T0 = s * (top ? 0.207 : 0.147), i, n, c, a, z;
    for (i = 0; i < L.length; i++) {
      var o = L[i], q = o.q, u = o.u, h = o.h, A = [], B = [], C = [], D = [];
      if (q.broken) { var b = this.at3(q.x + q.vx * u, 0, q.z + q.vz * u), w = s * 0.34 * h * (1 + 0.5 * u), e = top ? w * 0.30 : Math.max(w * ky * 0.8, 0.055 * s * h);
        for (n = 0; n <= 10; n++) { z = n / 5 - 1; c = 1 - z * z; a = b[1] + Math.sin(z * 2 + q.k + u) * e * 0.45; A.push(b[0] + z * w, a - c * e * 1.25); B.push(b[0] + z * w * 1.1, a + c * e * 0.75); C.push(b[0] + z * w, a); }
        for (n = 20; n >= 0; n -= 2) { A.push(C[n], C[n + 1]); B.push(C[n], C[n + 1]); } up.push(A); lo.push(B); X0 = Math.min(X0, b[0] - w * 1.1); X1 = Math.max(X1, b[0] + w * 1.1); Y0 = Math.min(Y0, b[1] - 2 * e); Y1 = Math.max(Y1, b[1] + 2 * e); continue; }
      var r = o.r * s, m = this.at3(q.x, 0, q.z), wob = q.w || 0, th = h * T0 * (1 + 0.22 * u) * (q.heave ? 1.5 : 1), st = r < 24 ? 2 : 1, less = q.main ? 0.55 : 0.2, high = r * (1 + wob * 1.6), pad = th * 2.2; if (th < less || m[0] + high < 0 || m[0] - high > W) continue;
      X0 = Math.min(X0, m[0] - high - pad); X1 = Math.max(X1, m[0] + high + pad); Y0 = Math.min(Y0, m[1] - high * ky - pad); Y1 = Math.max(Y1, m[1] + high * ky + pad);
      for (var half = -1; half < 2; half += 2) { A = []; B = []; C = []; for (n = 0; n <= 20; n += st) { var g = ARC[n], ca = -half * (g[0] * dy + g[1] * dx) , sa = half * (g[0] * dx - g[1] * dy), v = Math.atan2(sa, ca), f = r * (wob ? 1 + wob * (Math.sin(v * 3 + q.k) + 0.6 * Math.sin(v * 5 - q.k * 2 + u)) : 1), px = m[0] + ca * f, py = m[1] + sa * f * ky;      // the half of the wave beyond, then the half nearest us
          if (g[2] < 0.02) { A.push(px, py); B.push(px, py); C.push(px, py); continue; }
          z = th * g[2] * (half < 0 ? 0.80 : 1.20) * (q.main && !q.heave ? clamp(0.80 + 0.42 * Math.sin(v * 2 + q.k * 1.7 + u * 0.35) + 0.34 * Math.sin(v * 5 - q.k + u * 0.5), 0, 1.35) : 1) - less; if (z < 0) z = 0; A.push(px + dx * z, py + dy * z); B.push(px - dx * z * 1.25, py - dy * z * 1.25); C.push(px, py); }
        for (n = C.length - 2; n >= 0; n -= 2) { A.push(C[n], C[n + 1]); B.push(C[n], C[n + 1]); } up.push(A); lo.push(B); }
    }
    X0 = Math.max(0, Math.floor(X0)); Y0 = Math.max(0, Math.floor(Y0)); X1 = Math.min(W, Math.ceil(X1)); Y1 = Math.min(H, Math.ceil(Y1)); if (X1 <= X0 || Y1 <= Y0) return;
    var d = this.dpr, G = Math.ceil(0.36 * s), sx = Math.max(0, X0 - G), sy = Math.max(0, Y0 - G), sw = Math.min(W, X1 + G) - sx, sh = Math.min(H, Y1 + G) - sy, pane = this.pane || (this.pane = document.createElement('canvas')), cw = Math.ceil(W * d), ch = Math.ceil(H * d); if (pane.width !== cw || pane.height !== ch) { pane.width = cw; pane.height = ch; this.px = pane.getContext('2d', { alpha: false }); }
    this.px.drawImage(this.c, sx * d, sy * d, sw * d, sh * d, 0, 0, sw * d, sh * d);
    var y0 = top ? this.at3(0, 0, FAR)[1] : this.edge()[1][1], y1 = top ? this.at3(0, 0, -FAR)[1] : H, tone = top ? [[POOL[0], POOL[2]], [POOL[1], POOL[3]], [POOL[1], POOL[4]]] : [[mix(POOL[0], this.P.sky[3], 0.5), POOL[2]], [POOL[0], POOL[3]], [POOL[1], POOL[4]], [mix(POOL[1], POOL[2], 0.5), mix(POOL[4], '#0a3a50', 0.6)]];
    for (i = 0; i < 2; i++) { x.save(); shape(x, i ? lo : up); x.drawImage(pane, 0, 0, sw * d, sh * d, sx + (i ? -1 : 1) * Math.min(0.30 * s, 8), sy + (i ? -1 : 1) * Math.min(0.14 * s, 4), sw, sh); x.globalAlpha = i ? 0.52 : 0.48; x.fillStyle = vgrad(x, y0, y1, tone.map(function (q, k) { return [k / (tone.length - 1), q[i]]; })); x.fillRect(X0, Y0, X1 - X0, Y1 - Y0); x.restore(); }
  };
  /* ---------- the splash ----------
     Water thrown up is a sheet with a torn edge, and it falls again. It is the powder's cousin: cut out in three flat tones, pointed where it is thinnest, nothing soft and nothing fading; here the light is on
     its right. Two things happen. When the hands go in, a small crown stands up round the place, the same for everybody. A moment later the hole closes behind them, and the water answers: for a perfect entry
     a bead and a ring, for a poor one more and more of it; and for a flop the whole sheet at once. That second answer is where the landing is told. j.spray (diving-dive.js) says what is in the air and since when. */
  var FALLS = 7.4;
  // its three tones, dark to light, from the pool and the hour's own sky: this side of the crown; and the far side, which is seen from inside
  V.spray = function () { var P = this.P, w = this.wetIn, a; if (w && w.of === P) return w; a = [mix(mix(POOL[1], POOL[0], 0.42), P.ground[1], 0.18), 0, mix(P.sun, '#f1f8f2', 0.60)]; a[1] = mix(mix(POOL[0], P.ground[0], 0.10), a[2], 0.34); w = this.wetIn = [a, a.map(function (c) { return mix(c, POOL[1], 0.18); })]; w.of = P; return w; };
  V.splash = function (x, t, behind) {
    var L = this.jump.spray, self = this; if (!L) return;
    L.forEach(function (c) {
      var u = t - c.t0; if (u <= 0) return; if (self.reduced) u = Math.min(u, c.H > 0.9 ? 0.42 : 0.24);
      if (c.crown) { if (!self.pr.near) self.crown(x, c, u, behind); else if (!behind) self.crownTop(x, c, u); } if (c.jet && !behind) self.jet(x, c, u); self.drops(x, c, u, behind);
    });
  };
  function toss(H, u) { return Math.sqrt(2 * FALLS * Math.max(0, H)) * u - FALLS / 2 * u * u; }        // how high, u seconds after it was thrown to reach H
  V.crown = function (x, c, u, behind) {
    var n, N = c.n, F = [], self = this, top = 0, base = c.r * (0.55 + 0.45 * (1 - Math.exp(-u / 0.12))) + c.go * (1 - Math.exp(-1.5 * u)) / 1.5, i, k, a, s = this.eye.s;
    function fing(i) { i = mod(i, N); return F[i] || (F[i] = { a: (i + 0.5 + (hash(c.k + i * 3) - 0.5) * 0.55) / N * TAU, h: Math.max(0, toss(c.H * lerp(0.42, 1, Math.pow(hash(c.k + i * 3 + 1), 0.8)) * (c.flat ? 0.55 + 0.45 * Math.abs(Math.cos((i + 0.5) / N * TAU)) : 1), u - 0.035 * hash(c.k + i * 3 + 2))) }); }
    for (i = 0; i < N; i++) top = Math.max(top, fing(i).h); if (top < 0.03) return;
    var hang = Math.sqrt(2 * c.H / FALLS), past = clamp((u - hang * 0.55) / hang, 0, 1.4), thrown = c.lean * c.H * 1.15 * Math.min(1.9, u / hang);          // hang: seconds to the top. Outward they keep going, whatever the height does
    function at(a, h, out) { var q = base + out; return self.at3(c.x + Math.cos(a) * q * (c.flat ? 1.25 : 1), Math.max(0, h), c.z + Math.sin(a) * q * (c.flat ? 0.75 : 1)); }
    function P(f, p, side) {         // a point of one tongue: p 0 at its foot, 1 at its end; side -1 or 1. Past the top the end leans out over and comes down first
      var w = TAU / N, half = w * (0.46 * Math.pow(Math.max(0, 1 - p), 1.8) + lerp(0.085, 0.15, f.f) * (1 + 0.55 * p) * (1 - 0.65 * past * Math.exp(-Math.pow((p - 0.72) / 0.13, 2)))), h = Math.max(f.h * (p + past * 1.15 * p * (1 - p)), top * 0.30 * (1 - past / 1.4) * (1 - p)); var out = thrown * f.o * Math.pow(p, 1.5), foot = c.r * 0.9 + 0.12; half *= lerp(1, foot / (foot + out + (base - c.r)), smooth(p / 0.45)); return at(clamp(f.a + side * half, from, from + Math.PI), h, out);          // it goes out, it does not grow wider: a tongue stays as thick as it was thrown
    }
    // the torn edge, all the way along this half: up one side of each tongue, round its end, and down the other
    var from = behind ? 0 : Math.PI, L = [['m', at(from, 0, 0)]], WET = self.spray(), q0, q1;
    function on(p) { if (!q0) { q0 = p; L.push(['l', p]); return; } q1 = [(q0[0] + p[0]) / 2, (q0[1] + p[1]) / 2]; L.push(['q', q0, q1]); q0 = p; }
    for (n = behind ? 0 : Math.floor(N / 2); n < (behind ? Math.ceil(N / 2) : N); n++) { var f = fing(n); if (f.f === undefined) { f.f = hash(c.k + n * 3 + 9); f.o = lerp(0.65, 1.15, hash(c.k + n * 3 + 12)); } [0, 0.35, 0.62, 0.85].forEach(function (p) { on(P(f, p, -1)); }); on(P(f, 1.02, -1.5)); on(P(f, 1.10, 0)); on(P(f, 1.02, 1.5)); [0.85, 0.62, 0.35, 0].forEach(function (p) { on(P(f, p, 1)); }); }
    L.push(['q', q0, at(from + Math.PI, 0, 0)]); for (k = 1; k <= 8; k++) L.push(['l', at(from + Math.PI - k / 8 * Math.PI, 0, 0)]);
    var mid = this.at3(c.x, top * 0.24, c.z), tall = top * s;
    [[0, 0, 1], [0.05, 0.02, 0.84], [0.12, 0.05, 0.58]].forEach(function (o, i) {
      var X = function (p) { return mid[0] + (p[0] - mid[0]) * o[2] + o[0] * tall; }, Y = function (p) { return Math.min(p[1], mid[1] + (p[1] - mid[1]) * o[2] - o[1] * tall + (1 - o[2]) * tall * 0.10); };
      x.fillStyle = WET[behind ? 1 : 0][i]; x.beginPath(); L.forEach(function (q) { if (q[0] === 'm') x.moveTo(X(q[1]), Y(q[1])); else if (q[0] === 'l') x.lineTo(X(q[1]), Y(q[1])); else x.quadraticCurveTo(X(q[1]), Y(q[1]), X(q[2]), Y(q[2])); }); x.closePath(); x.fill();
    });
  };
  // the same crown from straight above: a ring of broken water that opens, with tongues of every length thrown out of it. At the top of their flight they let go of the ring, and each is a drop on its own
  V.crownTop = function (x, c, u) {
    var self = this, s = this.eye.s, WET = this.spray(), hang = Math.sqrt(2 * c.H / FALLS), age = u / hang, base = c.r * (0.6 + 0.4 * (1 - Math.exp(-u / 0.12))) + c.go * (1 - Math.exp(-1.5 * u)) / 1.5, N = Math.round(c.n * 2.1), i, k, wx = c.flat ? 1.25 : 1, wz = c.flat ? 0.78 : 1;
    var off = smooth((age - 0.9) / 0.7), left = 1 - smooth((age - 1.45) / 0.6), wide = Math.max(0, (0.13 + (c.flat ? 0.05 : 0.17) * c.r) * (1 - smooth((age - 0.9) / 0.9))); if (left <= 0 && wide < 0.02) return;
    function at(a, r) { return self.at3(c.x + Math.cos(a) * r * wx, 0.1, c.z + Math.sin(a) * r * wz); }
    function ring(r, seed, dx, dy) { for (var i = 0; i <= 96; i++) { var a = i / 96 * TAU, q = r + (0.10 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 5 + seed * 2.3) + 0.09 * Math.sin(a * 11 + seed * 1.7) + (c.flat ? 0.13 : 0.05) * Math.sin(a * 17 + seed) + (c.flat ? 0.10 * Math.sin(a * 29 + seed * 3.1) : 0)) * Math.min(0.5, r * 0.9), p = at(a, q); if (i) x.lineTo(p[0] + dx, p[1] + dy); else x.moveTo(p[0] + dx, p[1] + dy); } x.closePath(); }
    // one tongue: it comes towards us, so it is short; broad where it leaves the ring, a little bent, and drawn out to a point; and past the point go the drops it breaks into
    function tongue(i, thin, dx, dy) {
      var h = hash(c.k + i * 7 + 20), a = (i + 0.5 + (hash(c.k + i * 7 + 21) - 0.5) * 1.3) / N * TAU, bend = (hash(c.k + i * 7 + 23) - 0.5) * 0.30, far = (0.10 + 0.90 * Math.pow(h, 1.8)) * (c.lean * c.H * 1.25 + 0.10 + 0.25 * c.r) * Math.min(1.9, age * 1.25), reach = far * 0.62 * (1 - 0.55 * off), wd = (0.050 + 0.055 * c.r + 0.045 * hash(c.k + i * 7 + 22)) * thin * (1 - off), from = base * 0.90, n, q, p, r;
      if (wd > 0.008) { var A = at(a - wd / base, from), B = at(a + wd / base, from), M = at(a + bend * 0.35 - wd * 0.30 / base, from + reach * 0.45), O = at(a + bend * 0.35 + wd * 0.30 / base, from + reach * 0.45), T = at(a + bend, from + reach); x.moveTo(A[0] + dx, A[1] + dy); x.quadraticCurveTo(M[0] + dx, M[1] + dy, T[0] + dx, T[1] + dy); x.quadraticCurveTo(O[0] + dx, O[1] + dy, B[0] + dx, B[1] + dy); x.closePath(); }
      for (n = 0; n < 3; n++) { q = hash(c.k + i * 7 + 30 + n * 5); if (n > h * 3.2) break; r = lerp(0.050, 0.020, n / 2) * lerp(0.6, 1.25, q) * (0.75 + 0.35 * Math.min(1.4, c.H)) * thin * left * smooth((age - 0.12 - n * 0.10) / 0.25) * s; if (r < 0.45) continue; p = at(a + bend * (1.1 + 0.25 * n) + (q - 0.5) * 0.10, from + reach * 1.04 + far * (0.10 + 0.17 * n + 0.10 * q) * (0.5 + 0.9 * off)); x.moveTo(p[0] + dx + r, p[1] + dy); x.arc(p[0] + dx, p[1] + dy, r, 0, TAU); }
    }
    [[0, 1.12, -0.05, 0.07], [1, 1, 0, 0], [2, 0.42, 0.03, -0.035]].forEach(function (o) {
      var dx = o[2] * s, dy = o[3] * s; x.fillStyle = WET[0][o[0]];
      if (wide > 0.02) { x.beginPath(); ring(base + wide * 0.5 * o[1], c.k, dx, dy); ring(Math.max(0.02, base - wide * 0.5 * o[1]), c.k + 2, dx, dy); x.fill('evenodd'); }
      x.beginPath(); for (i = 0; i < N; i++) tongue(i, o[1], dx, dy); x.fill();
    });
  };
  V.jet = function (x, c, u) {         // the hole closing: one tongue of water straight up out of the middle, and a bead that leaves the end of it. It is never a post: it bends, and as it comes down it necks and lets go
    var self = this, WET = this.spray(), s = this.eye.s, h = toss(c.jet, u), w = c.w * (1 - 0.35 * smooth(u / 1.1)), hang = Math.sqrt(2 * c.jet / FALLS), past = smooth((u / hang - 0.62) / 0.8), ph = hash(c.k + 51) * TAU, side = hash(c.k + 50) < 0.5 ? -1 : 1, P = function (a, b) { return self.at3(c.x + a, b, c.z); };
    var bend = function (p) { return c.jet * (0.05 + 0.11 * past) * side * p * p + w * 0.22 * Math.sin(p * 7 + ph) * p; }, half = function (p) { return w * (0.72 * Math.pow(1 - p, 5) + 0.30 - 0.08 * p + 0.13 * past * p * Math.sin(p * 17 + ph) - 0.24 * past * Math.exp(-Math.pow((p - 0.74) / 0.075, 2))) * (p > 0.93 ? Math.sqrt(Math.max(0, 1 - Math.pow((p - 0.93) / 0.07, 2))) : 1); };
    if (h > 0.02) [[0, 1], [0.10, 0.68], [0.20, 0.32]].forEach(function (o, i) { var L = [], n, p, q; x.fillStyle = WET[0][i]; x.beginPath(); for (n = 0; n <= 16; n++) { p = n < 13 ? n / 13 * 0.93 : [0.93, 0.965, 0.99, 1][n - 13]; p *= i ? 0.985 : 1; q = Math.max(0, half(p)) * o[1]; L.push(P(bend(p) + w * o[0] + q, h * p)); q = P(bend(p) + w * o[0] - q, h * p); if (n) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); } for (n = 16; n >= 0; n--) x.lineTo(L[n][0], L[n][1]); x.closePath(); x.fill(); });
    var y = toss(c.jet * 1.28, u), p = P(bend(1.1), y), r = Math.max(0.8, c.w * 0.30 * s); if (y > Math.max(0, h)) { x.fillStyle = WET[0][2]; x.beginPath(); x.ellipse(p[0], p[1], r, r * 1.15, 0, 0, TAU); x.fill(); }
  };
  V.drops = function (x, c, u, behind) {        // they leave the points of the sheet and go their own way, a little higher and a little wider
    if (this.reduced) return; var WET = this.spray(), i, a, s = this.eye.s, H, q; x.fillStyle = WET[behind ? 1 : 0][2]; x.beginPath();
    for (i = 0; i < c.d; i++) { a = hash(c.k + i + 200) * TAU; if (Math.sin(a) > 0 !== behind) continue; q = u - 0.02 - 0.10 * hash(c.k + i + 300); if (q <= 0) continue; H = Math.max(c.H || 0, c.jet || 0) * lerp(0.35, 1.45, Math.pow(hash(c.k + i + 400), 1.3)); var y = toss(H, q); if (y <= 0) continue; var far = c.r * 0.9 + (c.go + c.lean * 1.7) * lerp(0.5, 1.5, hash(c.k + i + 500)) * q, p = this.at3(c.x + Math.cos(a) * far * (c.flat ? 1.25 : 1), y, c.z + Math.sin(a) * far * 0.8), r = Math.max(0.7, lerp(0.020, 0.062, Math.pow(hash(c.k + i + 600), 2)) * s * (0.8 + 0.2 * Math.min(2, c.H || 0))); x.moveTo(p[0] + r, p[1]); x.arc(p[0], p[1], r, 0, TAU); }
    x.fill();
  };
  // The tap, felt: on the diver's own phone, at once, wherever they are: their colour in the water below them. It says "felt", and is the same for all six
  V.felt = function (x, u, out, main) {
    var s = this.eye.s, at = this.at3(this.jump.x1, 0, 0), r = Math.max(34, (1.5 + 2.4 * (1 - Math.exp(-u / 0.32))) * s), lit = mix(main, '#fff3df', 0.80), k = (1 - Math.exp(-u / 0.05)) * (0.30 + 0.55 * Math.exp(-u / 0.45)) * (out < 0 ? 1 : 1 - smooth(out / 0.4)), g;
    x.save(); x.translate(at[0], at[1]); x.scale(1, Math.max(0.2, this.pr.k) * 1.3); g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgba('#fff3df', k)); g.addColorStop(0.35, rgba(lit, k * 0.9)); g.addColorStop(0.65, rgba(lit, k * 0.45)); g.addColorStop(1, rgba(lit, 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.restore();
  };
  V.lostCap = function (x, o, who) { var c = o.cap, p = this.at3(c[0], c[1], c[2]), r = 0.17 * this.eye.s; x.save(); x.translate(p[0], p[1]); x.rotate(-c[3]); x.fillStyle = CREAM; x.beginPath(); x.ellipse(0, 0, r, r * 0.95, 0, Math.PI, 0); x.fill(); x.fillStyle = who.main; x.fillRect(-r, -r * 0.22, r * 2, r * 0.24); x.restore(); };

  /* ---------- the diver: the sculler's dark figure and cream cap, in a plain suit of the player's colour ---------- */
  V.diver = function (x, o, who, m) {
    var s = this.eye.s, gy = m ? this.gy : this.at3(o.com ? o.com[0] : o.x, 0, 0)[1]; if (m && o.com && o.com[1] < -1.6) return; x.save(); x.beginPath(); if (m) x.rect(0, gy, this.W, this.H - gy); else x.rect(0, 0, this.W, gy + (o.floats || 0) * 0.10 * s); x.clip(); if (m) x.globalAlpha = 0.62; this.athlete(x, o, who, m); x.restore();
  };
  V.athlete = function (x, o, who, m) {
    var self = this, pr = this.pr, J = o.J, b = A.basis(o), body = this.diverIn[m ? 1 : 0], main = who.main, t = this.reduced ? 0 : this.t, sink = this.sunk, s = this.eye.s, R_ = B * s * (pr.near ? 1 / (1 - clamp(o.y, -6, 20) / pr.near) : 1);
    var deep = function (v) { return v[0] * pr.d[0] + v[1] * pr.d[1] + v[2] * pr.d[2]; };
    var pt = function (v) { var w = A.put(b, v), wy = o.y + w[1] * B, p = self.at3(o.x + w[0] * B, m ? -wy : wy, w[2] * B); if (m) p[0] += Math.sin(wy * 4.2 + t * 2.3) * 0.016 * s * clamp(wy, 0.3, 4); return [p[0], p[1], deep(w)]; };
    var face = -deep(b.f), col = function (c) { x.fillStyle = x.strokeStyle = self.rim || sink || c; }, parts = [], add = function (z, fn) { parts.push([z, fn]); }, mid = function (a, c, k) { return [lerp(a[0], c[0], k), lerp(a[1], c[1], k), lerp(a[2], c[2], k)]; };
    // the court's high-top: one plain cream shape, cut flat above the ankle, with a sole in their colour: a set with the headband and the belt (Ian, 30 December). The sole lies under the foot, flat or pointed
    var boot = function (kn, an, i) {
      var A_ = J['ank' + i], T_ = J['toe' + i], a = T_[0] - A_[0], c = T_[1] - A_[1], l = Math.hypot(a, c) || 1, on = function (v, f, n) { return pt([v[0] + (a * f + c * n) / l, v[1] + (c * f - a * n) / l, v[2]]); };
      var high = mid(an, kn, 0.30), tip = on(T_, 0.010, -0.002), heel = on(A_, -0.020, 0.036), ball = on(T_, 0.016, 0.028), far = Math.hypot(ball[0] - heel[0], ball[1] - heel[1]) / R_;
      col(CREAM); x.lineCap = 'butt'; x.lineWidth = 0.090 * R_; x.beginPath(); x.moveTo(high[0], high[1]); x.lineTo(an[0], an[1]); x.stroke(); limb(x, an, 0.045 * R_, tip, 0.033 * R_);
      if (self.rim || sink || far < 0.05) return; x.strokeStyle = main; x.lineCap = 'round'; x.lineWidth = 0.017 * R_; x.beginPath(); x.moveTo(heel[0], heel[1]); x.lineTo(ball[0], ball[1]); x.stroke();
    };
    [0, 1].forEach(function (i) {
      var k = i ? 1 : -1, hip = pt([0, -0.005, k * 0.040]), kn = pt(J['knee' + i]), an = pt(J['ank' + i]), to = pt(J['toe' + i]), sh = pt(J['sh' + i]), el = pt(J['elb' + i]), ha = pt(J['hand' + i]);
      add((kn[2] + an[2]) / 2, function () { col(body); limb(x, an, 0.034 * R_, to, 0.020 * R_); limb(x, kn, 0.052 * R_, an, 0.034 * R_); limb(x, hip, 0.076 * R_, kn, 0.054 * R_); if (who.sport) boot(kn, an, i); });
      add(Math.min((hip[2] * 2 + kn[2]) / 3 - 0.004, (kn[2] + an[2]) / 2 - 0.001), function () { col(main); var cut = who.sport ? 0.62 : 0.34; limb(x, hip, 0.081 * R_, mid(hip, kn, cut), (who.sport ? 0.076 : 0.072) * R_); });      // the leg of the suit; on the court (who.sport) it is a pair of shorts
      add((sh[2] + ha[2]) / 2 + (ha[2] < 0 ? -0.05 : 0.05), function () { col(body); limb(x, sh, 0.050 * R_, el, 0.038 * R_); limb(x, el, 0.037 * R_, ha, 0.027 * R_); x.beginPath(); x.arc(ha[0], ha[1], 0.033 * R_, 0, TAU); x.fill(); });
    });
    add(0, function () { // the trunk, in two pieces so that it can curl and arch. The suit is the same for everybody, up to the collar before and behind, with a cream belt at the waist (Ian, 30 December)
      var h0 = pt([0, 0, -0.036]), h1 = pt([0, 0, 0.036]), w0 = pt([0, J.mid[1], -0.036]), w1 = pt([0, J.mid[1], 0.036]), c0 = pt([J.sho[0], J.sho[1], -0.055]), c1 = pt([J.sho[0], J.sho[1], 0.055]), hull = function (a0, a1, r0, b0, b1, r1) { limb(x, a0, r0 * R_, b0, r1 * R_); limb(x, a1, r0 * R_, b1, r1 * R_); poly(x, [a0, a1, b1, b0]); };
      col(body); hull(h0, h1, 0.076, w0, w1, 0.068); hull(w0, w1, 0.068, c0, c1, 0.072); if (self.rim || sink) return; col(main); hull(h0, h1, 0.081, w0, w1, 0.073);
      hull(w0, w1, 0.073, mid(w0, c0, 0.80), mid(w1, c1, 0.80), 0.078); var dx = c0[0] - h0[0], dy = c0[1] - h0[1], l = Math.hypot(dx, dy) || 1, e = 0.074 * R_ + Math.hypot(w0[0] - w1[0], w0[1] - w1[1]) / 2; dx /= l; dy /= l; var bx = (w0[0] + w1[0]) / 2, by = (w0[1] + w1[1]) / 2;
      if (l > 0.12 * R_) { x.strokeStyle = CREAM; x.lineCap = 'butt'; x.lineWidth = 0.040 * R_; x.beginPath(); x.moveTo(bx - dy * e, by + dx * e); x.lineTo(bx + dy * e, by - dx * e); x.stroke(); }        // the belt. Not where he comes straight at us and the waist is behind the chest
    });
    if (o.tin && !m && !sink && face > 0.04) add(-0.03, function () { if (!self.rim) self.medal(x, o, face); });      // after the chest and before an arm that is in front of it
    var hd = pt(J.head), T = J.tip, top = pt([J.head[0] + Math.sin(T) * 0.1, J.head[1] + Math.cos(T) * 0.1, 0]), fc = pt([J.head[0] + Math.cos(T) * 0.040 - Math.sin(T) * 0.026, J.head[1] - Math.sin(T) * 0.040 - Math.cos(T) * 0.026, 0]), look = -(fc[2] - hd[2]) / 0.045;
    add(hd[2] * 0.5 - 0.013, function () { // head and cap: cream all over from behind, a dark face when it turns to us
      var nk = pt([J.sho[0], J.sho[1], 0]), R = 0.074 * R_, an = Math.hypot(top[1] - hd[1], top[0] - hd[0]) < 0.02 * R_ ? 0 : Math.atan2(top[1] - hd[1], top[0] - hd[0]) + Math.PI / 2; col(body); limb(x, nk, 0.040 * R_, hd, 0.040 * R_); x.save(); x.translate(hd[0], hd[1]); x.rotate(an); x.beginPath(); x.ellipse(0, 0, R * 0.93, R * 1.08, 0, 0, TAU); x.fill(); if (self.rim || sink || o.lost) { x.restore(); return; }
      if (who.sport) { x.clip(); x.fillStyle = CREAM; x.fillRect(-R * 2, -R * 0.62, R * 4, R * 0.44); x.restore(); return; }        // a headband, where a diver has a cap
      x.clip(); x.fillStyle = CREAM; x.fillRect(-R * 2, -R * 2, R * 4, R * 4); if (look > -0.45) { var c = Math.cos(an), e = Math.sin(an), vx = fc[0] - hd[0], vy = fc[1] - hd[1]; x.fillStyle = body; x.beginPath(); x.ellipse(vx * c + vy * e, vy * c - vx * e + R * 0.18, R * 0.80, R * 0.86, 0, 0, TAU); x.fill(); } x.restore();
    });
    parts.sort(function (p, q) { return q[0] - p[0]; }); if (!m && !sink) { x.save(); var g = Math.max(0.8, 0.016 * R_); x.translate(g, -g * 0.8); this.rim = this.P.sun; parts.forEach(function (p) { p[1](); }); this.rim = null; x.restore(); } parts.forEach(function (p) { p[1](); });      // the sun first, a hair up and to the right; then the diver over it
  };

  /* ---------- one dive as a column: nine moments of it, one under another, from the platform to the water. A still, for a result or a keepsake ---------- */
  V.column = function (t, who, n) {
    var j = this.jump, x = this.x, self = this, i, L = [], sum = 0, GAP = 0.34; n = n || 9; this.jump = null; this.draw(t, who, 'still', { x: 1.45, y: this.level(this.PX * 1.1, 0.60), s: this.PX * 1.1 }); this.jump = j; var s = this.eye.s;
    for (i = 0; i < n; i++) { var o = j.at(j.show(j.lift + lerp(0.02, j.air - 0.03, i / (n - 1)))), b = A.basis(o), lo = 9, hi = -9; ['head', 'hand0', 'hand1', 'elb0', 'elb1', 'toe0', 'toe1', 'knee0', 'knee1', 'hip'].forEach(function (k) { var y = A.put(b, o.J[k])[1] * B; lo = Math.min(lo, y); hi = Math.max(hi, y); }); L.push([o, lo - 0.12, hi + 0.12, hi - lo + 0.24]); sum += hi - lo + 0.24; }
    var top = TOP + 4.3, k = (top - 0.05) / (sum + GAP * (n - 1)), y = top; L.forEach(function (q, i) { var o = q[0], c = j.world(o, o.J.com)[0], u = i / (n - 1), wx = lerp(1.0, j.x1, smooth(u)) ; o.x += wx - c; var wy = y - q[2] * k; y -= (q[3] + GAP) * k; var p = self.at3(wx, wy, 0), d = o.y; o.y = wy; x.save(); x.translate(p[0], p[1]); x.scale(k, k); x.translate(-p[0], -p[1]); self.athlete(x, o, who); x.restore(); if (i === n - 1) { x.save(); self.inPool(x); x.globalAlpha = 0.62; var g = self.at3(wx, 0, 0); x.translate(g[0], g[1]); x.scale(k, k); x.translate(-g[0], -g[1]); o.y = wy / k; self.athlete(x, o, who, true); x.restore(); } });
  };

  /* ---------- straight down: the game's own view from above, where the rings are true circles ---------- */
  V.fromAbove = function (x, t, o, who) {
    var W = this.W, H = this.H, P = this.P, s = this.eye.s, self = this, i, k, y, u, w, an, r, px, gl = this.reduced ? 0 : this.t, K = this.wood, j = this.jump, at = function (a, b, c) { return self.at3(a, b, c); };
    var a = at(-2.2, 0, FAR), b = at(-2.2, 0, -FAR), shade = function (al) { x.fillStyle = 'rgba(' + P.shadow + ',' + al + ')'; DECKS.slice(0, 2).forEach(function (d) { poly(x, [[Math.max(d[0], -5), -d[3]], [d[1], -d[3]], [d[1], d[3]], [Math.max(d[0], -5), d[3]]].map(function (p) { return at(p[0] - 0.10 * d[2], 0, p[1] - 0.33 * d[2]); })); }); };
    x.fillStyle = K.tile; x.fillRect(0, 0, W, H); x.strokeStyle = rgba(P.near, 0.08); x.lineWidth = 1; x.beginPath(); for (i = -7; i < 8; i++) { px = at(i * 2.4 - 2.2, 0, 0)[0]; x.moveTo(px, 0); x.lineTo(px, H); y = at(0, 0, i * 2.4 + (i > 0 ? 1.8 : -1.8))[1]; x.moveTo(0, y); x.lineTo(W, y); } x.stroke(); shade(0.16);
    x.save(); x.beginPath(); x.rect(a[0], a[1], W - a[0] + 9, b[1] - a[1]); x.clip(); x.fillStyle = vgrad(x, a[1], b[1], [[0, mix(POOL[1], POOL[2], 0.6)], [0.45, POOL[2]], [1, POOL[3]]]); x.fillRect(0, a[1], W, b[1] - a[1]); x.lineWidth = 0.22 * s; for (k = -3; k < 4; k++) { x.strokeStyle = rgba(POOL[4], 0.22); x.beginPath(); for (px = a[0]; px < W + 9; px += 8) { var wx = this.eye.x + (px - W / 2) / s; x.lineTo(px, at(0, 0, k * 2.4)[1] + (j ? this.swell(wx, k * 2.4) * 2.4 * Math.sin(px * 0.2 - gl * 3) : 0) + Math.sin(px * 0.03 + gl * 0.6 + k) * 0.9); } x.stroke(); } shade(0.28); x.fillStyle = 'rgba(' + P.shadow + ',.26)'; x.fillRect(a[0], a[1], W, 0.35 * s);
    x.fillStyle = P.sun; for (i = 0; i < 24; i++) { var f = Math.sin(gl * (1.1 + hash(i) * 1.6) + i * 2.4); if (f < -0.3) continue; u = hash(i + 60) * 0.7; y = a[1] + 8 + u * (b[1] - a[1]); w = 5 + hash(i + 9) * 15; x.globalAlpha = Math.max(0, (0.40 - u * 0.5) * (0.5 + 0.5 * f)); x.beginPath(); x.ellipse(W * 0.86 + (hash(i + 33) - 0.5) * (50 + u * 130), y, w, 1.1, 0, 0, TAU); x.fill(); } x.globalAlpha = 1;
    for (i = 0; i < 16; i++) { y = a[1] + hash(i + 401) * (b[1] - a[1]); w = lerp(14, 60, hash(i + 77)); px = hash(i + 301) * W; x.strokeStyle = rgba(P.sky[3], 0.13); x.lineWidth = 1.2; x.beginPath(); x.moveTo(px - w / 2, y); x.quadraticCurveTo(px, y - 1.6 + Math.sin(gl + i) * 1.1, px + w / 2, y); x.stroke(); }
    this.rings(x, t); x.restore(); x.strokeStyle = K.end; x.lineWidth = 0.28 * s; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(W + 9, a[1]); x.lineTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(W + 9, b[1]); x.stroke();
    this.tableTop(x, s); var under = o && o.com && o.com[1] < 0 && !o.floats && !o.up;
    if (o) { if (under) { this.sunk = mix(this.diverIn[0], P.ground[2], clamp(0.35 - o.com[1] * 0.17, 0.3, 0.96)); this.athlete(x, o, who); this.sunk = null; } this.splash(x, t, true); if (o.cap) this.lostCap(x, o, who); }
    STAIR.forEach(function (f) { var a = at(f[0], f[1], f[4] + 0.24), b = at(f[2], f[3], f[4] - 0.24), n = Math.round(Math.abs(f[3] - f[1]) / 0.3), q; x.fillStyle = f[2] > f[0] ? K.end : K.cool; poly(x, [a, at(f[2], f[3], f[4] + 0.24), b, at(f[0], f[1], f[4] - 0.24)]); x.strokeStyle = rgba(P.near, 0.15); x.lineWidth = 1; x.beginPath(); for (q = 1; q < n; q++) { var c = at(lerp(f[0], f[2], q / n), lerp(f[1], f[3], q / n), f[4]); x.moveTo(c[0], c[1] - 0.24 * s); x.lineTo(c[0], c[1] + 0.24 * s); } x.stroke(); var g = at(OUT, f[3], 1.15), h = at(f[2], f[3], -0.02); if (f[2] < FOOT) { x.fillStyle = K.end; x.fillRect(g[0], g[1], h[0] - g[0], h[1] - g[1]); } });
    DECKS.slice().reverse().forEach(function (d) { var h = d[2], x0 = Math.max(d[0], -6), line = function (a, b) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }; x.fillStyle = h > 9 ? K.end : mix(K.deck, K.back, h > 3 ? 0.35 : 0.6); poly(x, [at(d[0], h, -d[3]), at(d[1], h, -d[3]), at(d[1], h, d[3]), at(d[0], h, d[3])]); if (h > 3) { x.strokeStyle = K.rail; x.lineWidth = Math.max(1.4, 0.08 * s); for (k = -1; k < 2; k += 2) line(at(d[0], h + 0.95, k * (d[3] - 0.08)), at(d[1] - (h > 9 ? 1.5 : 0.45), h + 0.95, k * (d[3] - 0.08))); } });
    if (o) { if (!under) this.athlete(x, o, who); this.splash(x, t, false); }
  };
  V.tableTop = function (x, s) {     // the judges, their umbrella and the first rows of the stand, from above
    var self = this, P = this.P, K = this.wood, i, row, n, px, y, c = this.at3(3.2, 0, 11.4), w = 3.4 * s; x.fillStyle = 'rgba(' + P.shadow + ',.16)'; x.fillRect(c[0] - 0.2 * s, c[1] + 0.5 * s, w, 0.8 * s); x.fillStyle = CREAM; x.fillRect(c[0], c[1], w, 0.72 * s);
    for (i = 0; i < 3; i++) { px = c[0] + (0.60 + i * 1.10) * s; y = c[1] - 0.34 * s; x.fillStyle = mix(CREAM, P.far[0], 0.25); x.beginPath(); x.ellipse(px, y, 0.36 * s, 0.22 * s, 0, 0, TAU); x.fill(); x.fillStyle = [P.tree, '#6fa8b0', '#f2b84b'][i]; x.beginPath(); x.arc(px, y, 0.24 * s, 0, TAU); x.fill(); }
    var u = this.at3(7.5, 0, 11.3); x.fillStyle = 'rgba(' + P.shadow + ',.16)'; x.beginPath(); x.arc(u[0] - 0.4 * s, u[1] + 1.3 * s, 1.05 * s, 0, TAU); x.fill(); for (i = 0; i < 8; i++) { x.fillStyle = i % 2 ? CREAM : RED; x.beginPath(); x.moveTo(u[0], u[1]); x.arc(u[0], u[1], 1.05 * s, i / 8 * TAU, (i + 1) / 8 * TAU); x.fill(); }
    var end = PIER + BAYS * BAY + WIDE, chair = mix(POOL[2], K.cool, 0.5); for (row = 0; row < TIERS; row++) { var a = this.at3(rows(row), 0, BZ + row * RUN + RUN); x.fillStyle = mix(K.cool, K.end, row % 2 ? 0.30 : 0.62); x.fillRect(a[0], a[1], (end - rows(row)) * s, RUN * s + 1); for (n = 0; n < BAYS * 4; n++) { var q = this.at3(this.seat(row, n)[0], 0, BZ + (row + 0.5) * RUN); if (!this.taken(row, n)) { x.fillStyle = chair; x.fillRect(q[0] - 0.17 * s, q[1] - 0.14 * s, 0.34 * s, 0.28 * s); continue; } x.fillStyle = mix([P.near, '#6fa8b0', '#7c2f45', P.mid[0], CREAM, P.far[0]][Math.floor(hash(row * 17 + n * 5) * 6)], P.haze, 0.25); x.beginPath(); x.ellipse(q[0], q[1], 0.30 * s, 0.19 * s, 0, 0, TAU); x.fill(); x.fillStyle = [CREAM, P.tree, CREAM, '#f2b84b'][Math.floor(hash(n * 19 + row) * 4)]; x.beginPath(); x.arc(q[0], q[1], 0.16 * s, 0, TAU); x.fill(); } }
    for (n = 0; n < BAYS; n++) [0, 0.5].forEach(function (h) { var a = self.at3(PIER + (n + h) * BAY, 4.6, BZ + TIERS * RUN), b = self.at3(PIER + (n + h + 0.5) * BAY, 4.6, BZ + TIERS * RUN - 2.7); x.fillStyle = h ? K.end : mix(K.cool, K.end, 0.42); x.fillRect(a[0], a[1], b[0] - a[0] + 0.5, b[1] - a[1]); });
  };
  window.DiveVenue = Venue; Venue.LOOKS = { side: side, front: front, above: ABOVE };
})();
