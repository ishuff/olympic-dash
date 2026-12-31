/* Olympics Dash, Aerials: the picture. One evening on the same mountains, drawn with the brushes of art.js; the movement comes from aerials-jump.js.
   The hill is a true side elevation. Things farther from us are slid up and to the left by the same small amount for every metre
   (VIEW, the sine of the angle we stand off the elevation), like an architect's shallow oblique. At 0 it is a pure elevation. */
(function () {
  'use strict';
  var Q = Scene.kit, A = AerialJump, hill = A.hill, hash = Q.hash, rng = Q.rng, lerp = Q.lerp, clamp = Q.clamp, mod = Q.mod, rgba = Q.rgba, smooth = Q.smooth, tile = Q.tile, poly = Q.poly, limb = Q.limb, RED = Q.RED, CREAM = Q.CREAM, TAU = Math.PI * 2, B = A.B;
  var P = { id: 'evening', sky: ['#1d2a5e', '#4a5593', '#b07c97', '#f3b795', '#ffd9a8'], glow: '255,206,150', far: ['#6d74a8', '#f0b9a6'], mid: ['#48528c', '#c490a0'], hill: '#384279', near: '#222c5c', haze: '#c795a0', tree: '#111a40', snowOn: '#f0d4cc',
    lit: '#fff3df', lit2: '#fbe0cc', cut: ['#d9c3d3', '#a3a3cd', '#5f6cab', '#2b3873', '#182350'], shadow: '52,56,120', body: '#0f1738', figure: '#17364f', flake: '255,246,232',
    snowNear: ['#c9bcd8', '#ecd8dc', '#fff6e6'], snowFar: ['#a9a4d0', '#d6c7da', '#fbe9d6'],          // thrown snow: three tones, dark to light, on this side and beyond the athlete
    window: '#ffd27a',
    sunX: 1, moon: '#ffeed2', stars: 1, lampOn: 1, warm: ['rgba(255,190,120,.26)', 'rgba(255,196,120,0)'], spark: '#fff1cf', litBack: '#8f97c6', treeShade: 'rgba(12,20,60,.26)', folkShade: 'rgba(12,20,60,.34)',
    lampGlow: ['rgba(255,240,205,.95)', 'rgba(255,232,186,.55)', 'rgba(255,222,170,.16)', 'rgba(255,214,160,0)'], lamp: '#fff4d6', beam: ['rgba(255,226,178,.075)', 'rgba(255,226,178,0)'], hutWindow: '#ffd9a0',
    mark: '47,111,176', line: '#2f6fb0', panel: ['#2f5aa6', '#e9dcd8', '#2a4a93'], blue: '#2a4a93', table: '#23306a', suit: ['#23306a', '#7c2f45', '#23306a'], lip: '#fff8ea', edge: '#fffaf0', brow: '#fff6e6', step: '#fffaf0',
    coral: '#e8623f', gold: '#f2b84b', teal: '#58b7b0', cream: '#fff6ea', skin: '#e2b394', coats: ['#6f3557', '#3d4a86', '#5363a0', '#a98a97', '#2c356b', '#85445f', '#6670a6', '#b79fab'], hats: ['#e8623f', '#fff6ea', '#e0a75a', '#74b3b8', '#7d9fd6', '#b7445a'],
    snowNear: ['#c9bcd8', '#ecd8dc', '#fff6e6'], snowFar: ['#a9a4d0', '#d6c7da', '#fbe9d6'], grain: '#fff6e6', rim: '#ffdcae', base: '#ffc861' };
  // The hours, in the order of the winter start screens: this evening, a clear cold morning, a night with the northern lights. Everybody in an event has the same one (its number goes by the race's, as in the other sports).
  // Not a filter: the sun stands on the other side and turns the shadows, lamps and windows are lit only when it is dark, and the snow is the colour of its sky. The athletes' eight colours are the same at every hour.
  var HOURS = [P,
    { id: 'morning', sky: ['#3a86bd', '#6fb2d6', '#a9d3e4', '#dbecea', '#fdeecf'], glow: '255,248,222', far: ['#a6c3d7', '#fff3e0'], mid: ['#7fa5c4', '#fffaf1'], hill: '#5b88a6', near: '#33607d', haze: '#d9e8ea', tree: '#1c4058', snowOn: '#ffffff',
      lit: '#ffffff', lit2: '#f1f7fb', cut: ['#eaf3f9', '#d3e4f0', '#b0cee2', '#7fabca', '#4e84aa'], shadow: '62,112,160', body: '#12293f', figure: '#1f4159', flake: '255,255,255', window: '#4a7089',
      sunX: -1, sun: [0.76, 0.27, 17], moon: '#fffbe8', stars: 0, lampOn: 0, warm: ['rgba(255,255,255,0)', 'rgba(255,255,255,0)'], spark: '#ffffff', litBack: '#6d9ab6', treeShade: 'rgba(44,104,158,.30)', folkShade: 'rgba(28,78,124,.34)',
      lampGlow: ['rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)'], lamp: '#dfeaf1', beam: ['rgba(255,255,255,0)', 'rgba(255,255,255,0)'], hutWindow: '#4a7089',
      mark: '47,111,176', line: '#2f6fb0', panel: ['#2f5aa6', '#f4f1ea', '#2a4a93'], blue: '#2a4a93', table: '#23467a', suit: ['#23467a', '#93394f', '#23467a'], lip: '#ffffff', edge: '#ffffff', brow: '#ffffff', step: '#ffffff',
      coral: '#e8623f', gold: '#f2b84b', teal: '#4fb0ab', cream: '#fff8ee', skin: '#e9bd9e', coats: ['#a04c68', '#3f62a0', '#5c84b6', '#cdb6ae', '#2f4f88', '#b4586a', '#7893c0', '#d9ccc4'], hats: ['#e8623f', '#fff8ee', '#e6ad5c', '#63aab2', '#6f97d6', '#c2475f'],
      snowNear: ['#94b6d0', '#c9dce9', '#ffffff'], snowFar: ['#86abc8', '#b9d1e2', '#eef6fa'], grain: '#ffffff', rim: '#fff3cf', base: '#ffc861',
      ink: '#0a2238', air: 14, edge2: '#1d3a5c', cast: '#7f9fbd', track: '#a9c6da', furrow: '#8db0ca', crown: ['#6f9cba', '#c4dae6'], disc: 'rgba(255,255,255,.18)', halo: '255,248,222' },
    { id: 'aurora', night: true, sky: ['#0a1330', '#10234a', '#184262', '#3a7686', '#6fa9a8'], glow: '150,220,205', far: ['#2f5073', '#7fb0bd'], mid: ['#213f66', '#6a9db4'], hill: '#183358', near: '#0f2446', haze: '#3f7486', tree: '#081730', snowOn: '#9cc4d2',
      lit: '#eaf4f2', lit2: '#c3dbe2', cut: ['#a5c5d4', '#6e97b6', '#345782', '#1a3259', '#0d1c3c'], shadow: '14,40,84', body: '#07142b', figure: '#081a27', flake: '225,240,250', window: '#ffd27a',
      sunX: 1, moon: '#eaf6ee', stars: 1.4, lampOn: 1, warm: ['rgba(255,190,120,.36)', 'rgba(255,196,120,0)'], spark: '#f4fbea', litBack: '#4f7693', treeShade: 'rgba(6,20,52,.34)', folkShade: 'rgba(6,20,52,.42)',
      lampGlow: ['rgba(240,252,246,.95)', 'rgba(214,240,236,.55)', 'rgba(170,216,220,.17)', 'rgba(150,205,215,0)'], lamp: '#f6fdf4', beam: ['rgba(196,232,232,.10)', 'rgba(196,232,232,0)'], hutWindow: '#ffd9a0',
      mark: '47,111,176', line: '#2f6fb0', panel: ['#2a5597', '#d3e2e4', '#234180'], blue: '#234180', table: '#1b2b5a', suit: ['#1b2b5a', '#6b2d44', '#1b2b5a'], lip: '#f6fbf8', edge: '#fbfefb', brow: '#f2f9f6', step: '#f2f8f6',
      coral: '#e8623f', gold: '#f2b84b', teal: '#58b7b0', cream: '#f7f6ec', skin: '#d6ab93', coats: ['#5b3052', '#2f4078', '#46588f', '#8c8096', '#22305f', '#6f3b58', '#566395', '#98909f'], hats: ['#d95d40', '#f0f1e8', '#d29d56', '#68a8ae', '#6f91c6', '#a63f55'],
      snowNear: ['#7d9fbe', '#b9d2de', '#f0f8f5'], snowFar: ['#6282a7', '#9abaca', '#d9eaea'], grain: '#f3fbf7', rim: '#dff3ee', base: '#ffc861',
      cast: '#55739b', track: '#8fb2c6', furrow: '#5f86a8', crown: ['#4f7596', '#8fb4c4'], disc: 'rgba(214,240,236,.15)', halo: '190,230,230' }];
  function mix(a, b, t) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), c = function (s) { return Math.round(lerp((p >> s) & 255, (q >> s) & 255, t)); }; return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); }
  function vgrad(x, y0, y1, stops) { var g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }

  // the hill's own line, without the ramp: every 70 cm along the ground
  var LINE = []; hill.up.forEach(function (p, i) { if (p.s < hill.foot && i % 14 === 0) LINE.push([p.x, p.y]); }); hill.down.forEach(function (p, i) { if (i % 14 === 0) LINE.push([p.x, p.y]); }); LINE.unshift([-60, LINE[0][1] + 1.5]); LINE.push([95, LINE[LINE.length - 1][1] + 1]);
  var RAMP = []; hill.up.forEach(function (p, i) { if (p.s >= hill.foot && (i % 6 === 0)) RAMP.push([p.x, p.y]); }); RAMP.push([0, 0]);
  function groundY(x) { for (var i = 1; i < LINE.length; i++) if (LINE[i][0] >= x) { var a = LINE[i - 1], b = LINE[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return LINE[LINE.length - 1][1]; }

  function Venue(canvas, opts) { opts = opts || {}; this.c = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.cap = 2; this.reduced = !!opts.reduced; this.like = opts.like; this.light(opts.hour !== undefined ? opts.hour : opts.like ? opts.like.hour : 0); this.view(opts.angle === undefined ? 10 : opts.angle); this.resize(); }
  var V = Venue.prototype; Venue.P = P; Venue.HOURS = HOURS;
  V.light = function (i) { this.hour = mod(i || 0, HOURS.length); this.wear(); this.L = null; if (this.W) this.build(); };          // which hour it is here: 0, 1 or 2
  V.wear = function () { P = Venue.P = HOURS[this.hour]; this.ink = P.ink; this.inkFrom = 55; };          // two pictures of different hours may take turns, so each puts on its own before it paints
  V.view = function (deg) { var k = Math.sin(deg * Math.PI / 180); this.kx = -0.55 * k; this.ky = 0.95 * k; this.angle = deg; };
  V.resize = function () {
    var b = this.c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, this.cap); if (!b.width || !b.height || (this.W === b.width && this.H === b.height && this.dpr === dpr)) return;
    this.W = b.width; this.H = b.height; this.dpr = dpr; this.c.width = Math.round(b.width * dpr); this.c.height = Math.round(b.height * dpr); this.u = clamp(Math.min(this.W / 390, this.H / 700), 0.78, 1.8); this.PX = 24 * this.u; this.build(); if (this.jump) this.film(this.jump);
  };

  /* ---------- painted once: the distance ---------- */
  function rolls(r, amp) { var a = r() * TAU, b = r() * TAU, c = r() * TAU; return function (px) { return amp * (0.55 * Math.sin(px / 210 + a) + 0.3 * Math.sin(px / 83 + b) + 0.15 * Math.sin(px / 34 + c)); }; }
  function fillUnder(x, w, h, f, color) { x.fillStyle = color; x.beginPath(); x.moveTo(-2, h); for (var i = -2; i <= w + 6; i += 6) x.lineTo(i, f(i)); x.lineTo(w + 6, h); x.closePath(); x.fill(); }
  function woods(x, r, w, f, color, n, h0, h1, gap) { x.fillStyle = color; for (var i = 0; i < n; i++) { var px = r() * w, d = 0.5 + 0.5 * Math.sin(px / 120 + gap), h = lerp(h0, h1, r() * 0.6 + d * 0.4), s = Math.floor(r() * 1e9); if (r() > 0.3 + d * 0.8) continue; Q.spruce(x, px, f(px) + 3, h, h * 0.40, rng(s)); } }
  function mist(x, w, h, y0, y1, color, a) { x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = vgrad(x, y0, y1, [[0, rgba(color, 0)], [1, rgba(color, a)]]); x.fillRect(0, 0, w, h); x.restore(); }
  function house(x, px, y, w, h, lit, r) {           // the cabin of the start screen, smaller and in company
    x.fillStyle = P.tree; x.fillRect(px, y - h, w, h + 2); poly(x, [[px - 2, y - h + 1], [px + w * 0.24, y - h - w * 0.42], [px + w * 0.76, y - h - w * 0.42], [px + w + 2, y - h + 1]]);
    x.fillStyle = P.snowOn; poly(x, [[px - 3, y - h + 1], [px + w * 0.24, y - h - w * 0.50], [px + w * 0.76, y - h - w * 0.50], [px + w + 3, y - h + 1], [px + w, y - h - 0.5], [px + w * 0.72, y - h - w * 0.34], [px + w * 0.28, y - h - w * 0.34], [px, y - h - 0.5]]);
    x.fillStyle = P.window; for (var i = 0; i < lit; i++) if (r() < 0.8) x.fillRect(px + 2.5 + i * (w - 4) / lit, y - h * 0.66, 2.4, 2.8);
  }
  V.build = function () {
    this.wear(); var like = this.like, self_ = this; if (like && like.L && like.dpr === this.dpr && like.hour === this.hour) { ['L', 'glow', 'lampGlow', 'puff', 'trees', 'treeShade', 'plain', 'stars', 'air'].forEach(function (k) { self_[k] = like[k]; }); return; }        // a second, smaller picture of the same place needs no paintings of its own
    var d = this.dpr, r = rng(411), self = this, FW = 1500;
    this.L = {};
    this.L.far = tile(FW, 250, d, function (x) { Q.range(x, r, FW, 7, 252, 90, 214, P.far[0], P.far[1], P.haze); });
    this.L.mid = tile(FW, 190, d, function (x) { Q.range(x, r, FW, 9, 192, 50, 150, P.mid[0], P.mid[1], P.haze); });
    this.L.hill = tile(FW, 170, d, function (x) {     // the ski hill across the valley, its runs lit for the evening
      var f0 = rolls(r, 24), f = function (p) { return 46 + f0(p); }; fillUnder(x, FW, 170, f, P.hill); woods(x, r, FW, f, P.hill, 420, 8, 19, 1);
      [[250, 1], [330, -1], [560, 1], [980, -1], [1070, 1]].forEach(function (run, k) {
        var px = run[0], L = [], R = [], i, y, w; for (i = 0; i <= 14; i++) { y = f(px) + 3 + i * 7.6; w = 2 + i * 0.55; var cx = px + Math.sin(i * 0.42 + k * 1.7) * (5 + i * 1.1) * run[1] + run[1] * i * 2.2; L.push([cx - w, y]); R.push([cx + w, y]); }
        x.fillStyle = vgrad(x, f(px), f(px) + 110, [[0, rgba(P.lit, 0.72)], [0.6, rgba(P.lit2, 0.42)], [1, rgba(P.lit2, 0)]]); poly(x, L.concat(R.reverse()));
        x.fillStyle = P.spark; for (i = 1; i < 13; i += 2) { x.beginPath(); x.arc(L[i][0] - 2, L[i][1], 1.1, 0, TAU); x.fill(); }
      });
      mist(x, FW, 170, 60, 160, P.haze, 0.62);
    });
    this.L.vale = tile(FW, 200, d, function (x) {     // the near side of the valley, and the village
      var f0 = rolls(r, 13), f = function (p) { return 74 + f0(p) + 10 * Math.exp(-Math.pow((p - 470) / 120, 2)); }; fillUnder(x, FW, 200, f, mix(P.near, P.hill, 0.45)); woods(x, r, FW, f, mix(P.near, P.hill, 0.45), 210, 18, 44, 2.2);
      var q = rng(88), v = 452, base = function (p) { return f(p) + 20; };
      var g = x.createRadialGradient(v, base(v) - 4, 4, v, base(v) - 4, 105); g.addColorStop(0, P.warm[0]); g.addColorStop(1, P.warm[1]); x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(v - 120, 0, 240, 200); x.restore();
      [[-78, 15, 8, 2], [-56, 19, 10, 3], [-30, 15, 9, 2], [-3, 22, 12, 3], [40, 17, 9, 2], [62, 14, 8, 2]].forEach(function (h) { house(x, v + h[0], base(v + h[0]) - 4 + q() * 3, h[1], h[2], h[3], q); });
      x.fillStyle = P.tree; x.fillRect(v + 25, base(v) - 24, 8, 24); poly(x, [[v + 23, base(v) - 23], [v + 29, base(v) - 45], [v + 35, base(v) - 23]]); x.fillStyle = P.window; x.fillRect(v + 27.6, base(v) - 18, 2.8, 5);
      [[-66, 17, 10, 2], [-42, 21, 11, 3], [-14, 18, 10, 2], [10, 15, 9, 2], [34, 23, 12, 3], [66, 18, 10, 2]].forEach(function (h) { house(x, v + h[0], base(v + h[0]) + 13 + q() * 3, h[1], h[2], h[3], q); });
      x.fillStyle = P.tree; [-92, -84, -20, 6, 60, 88, 96, 106].forEach(function (o, i) { Q.spruce(x, v + o, base(v + o) + 17 + (i % 3) * 2, 20 + (i % 4) * 6, 10 + (i % 4) * 2, rng(i + 3)); });
      mist(x, FW, 200, 104, 196, P.haze, 0.34);
    });
    this.glow = tile(420, 420, 1, function (x) { var g = x.createRadialGradient(210, 210, 0, 210, 210, 210); g.addColorStop(0, 'rgba(' + P.glow + ',.80)'); g.addColorStop(0.3, 'rgba(' + P.glow + ',.34)'); g.addColorStop(1, 'rgba(' + P.glow + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 420, 420); });
    this.lampGlow = tile(200, 200, 1, function (x) { var g = x.createRadialGradient(100, 100, 0, 100, 100, 100); [0, 0.10, 0.4, 1].forEach(function (at, i) { g.addColorStop(at, P.lampGlow[i]); }); x.fillStyle = g; x.fillRect(0, 0, 200, 200); });
    this.puff = tile(64, 64, 1, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(' + P.flake + ',.85)'); g.addColorStop(0.55, 'rgba(' + P.flake + ',.42)'); g.addColorStop(1, 'rgba(' + P.flake + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    this.trees = [0, 1, 2, 3, 4].map(function (i) {   // the start screen's spruces, with the floodlight on their left
      var h = 150, w = h * lerp(0.36, 0.46, hash(i + 60)); return tile(w + 16, h + 8, d, function (x) {
        x.fillStyle = P.tree; Q.spruce(x, w / 2 + 8, h + 3, h, w, rng(i * 31 + 3)); x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round'; var q = rng(i * 77 + 9), n = Math.round(h / 8);
        for (var k = 1; k <= n; k++) for (var s = -1; s <= 1; s += 2) { var t = k / n, hw = w * Math.pow(t, 0.88) / 2, yy = 3 + h * 0.95 * t, mx = w / 2 + 8; x.strokeStyle = rgba(s * P.sunX < 0 ? P.lit2 : P.litBack, s * P.sunX < 0 ? 0.92 : 0.40); x.lineWidth = lerp(1.6, 4.2, t) * (s * P.sunX < 0 ? 1 : 0.7); x.beginPath(); x.moveTo(mx + s * hw * 0.14, yy - h * 0.055 + q() * 2); x.quadraticCurveTo(mx + s * hw * 0.6, yy - h * 0.04, mx + s * hw * 1.02, yy + h * 0.008); x.stroke(); }
      });
    });
    this.treeShade = [0, 1, 2, 3, 4].map(function (i) { return tile(100, 206, 1, function (x) { x.fillStyle = P.treeShade; Q.spruce(x, 50, 203, 200, 80, rng(i * 31 + 3)); }); });
    this.plain = [0, 1, 2, 3, 4].map(function (i) { return tile(76, 158, d, function (x) { x.fillStyle = P.near; Q.spruce(x, 38, 153, 150, 60, rng(i * 17 + 5)); }); });
    this.stars = []; for (var i = 0; i < 46; i++) this.stars.push([hash(i + 500), Math.pow(hash(i + 700), 1.3), hash(i + 900)]);
    this.air = []; for (i = 0; i < 54; i++) this.air.push([hash(i + 1), hash(i + 101), lerp(0.4, 1, hash(i + 201))]);
  };

  /* ---------- the camera: worked out for the whole jump beforehand, so it can look ahead ---------- */
  // It goes with them down the run and comes to rest, before they leave the ramp, in one wide picture that holds the lip, the highest flight and the longest one (V.frame), the same for everybody.
  V.frame = function () { var W = this.W, H = this.H, wide = W > H, top = wide ? 34 : 60, low = wide ? 24 : 142, s = Math.min(W / 23.2, (H - top - low) / 30.6); return { x: W / s > 34 ? 6 : W / s / 2 - 2.0, y: 13.2 - (H / 2 - top - (H - top - low - 30.6 * s) * 0.5) / s, s: s }; };
  V.film = function (j) { this.jump = j; this.reel = this.track(j); this.reel2 = null; this.held = null; };
  // The word is here. There is no second camera and no cut: the same one goes on
  V.reveal = function () { this.reel2 = true; };
  /* Live, one camera and one shot. It stands quite still from the ramp to the snow, so that heights can be compared; then it goes with them, down the hill beside them,
     nearer, a little ahead. It follows a mean of where they are over a quarter of a second, so the blow of the landing is in their knees and not in the picture. */
  V.follow = function (on) {
    var j = this.jump, own = on.own, c = this.shot(own), k = clamp((own - j.touch) / LEAVE, 0, 1), i, q, p = [0, 0], g = own - j.touch, w, late = g - (on.out < 0 ? 0 : on.out), W = this.W, H = this.H, px = this.PX, self = this; if (k <= 0) return c; k = k * k * k * (k * (k * 6 - 15) + 10);
    var foot = hill_(j.hit.s), off = j.com(j.time(j.touch) - j.wait - j.runs); off = [off[0] - foot.x, off[1] - foot.y];          // one point of them, before the touch and after it
    var where = function (e) { if (e < 0) { q = j.com(j.time(j.touch + e) - j.wait - j.runs); return q; } var o = on.out < 0 ? -1 : e - late, h = hill_(j.way(e, o, self.held).s), z = Math.exp(-e / 0.6); return [h.x + off[0] * z, h.y + lerp(1.0, off[1], z)]; };
    var x0 = 0, y0 = 0; for (i = -4; i <= 4; i++) { q = where(g + i * 0.035); w = (5 - Math.abs(i)) / 25; p[0] += q[0] * w; p[1] += q[1] * w; if (k < 1) { q = where(i * 0.035); x0 += q[0] * w; y0 += q[1] * w; } }          // x0, y0: where they were at the touch
    var an = hill_(j.hit.s).a || 0, lag = j.vOut * j.least * 0.10 * (1 - Math.exp(-g / 0.10)) * c.s, fx = 0.5 + ((x0 - c.x) * c.s + lag * Math.cos(an)) / W, fy = 0.5 - ((y0 - c.y) * c.s + lag * Math.sin(an)) / H;          // where in the picture they are: at first the camera only takes up their speed, in a tenth of a second or so
    var s = c.s * Math.pow(px * NEXT.z / c.s, k), in_ = smooth(g / 0.85); fx = lerp(fx, NEXT.x, in_); fy = lerp(fy, NEXT.y, in_);          // and then it comes round to its own place beside them
    // Where they are going the judges are waiting, and there the picture for the mark is made already (V.stage). The camera reaches that place before they do, and they come to a stop in it: nothing is left to happen, and only then does anybody look away
    var r = Math.max(0, on.out), T = j.rest, u = clamp((r - 0.25) / (T - 0.45), 0, 1), home = u * u * u * (u * (u * 6 - 15) + 10), e = this.stage(), z = Math.pow(e.s / s, home), x = p[0] + (0.5 - fx) * W / s, y = p[1] + (fy - 0.5) * H / s; x = lerp(x, e.x, home); y = lerp(y, e.y, home); s *= z;
    var f = 0.5 + (p[0] - x) * s / W, least = 0.26; if (f < least) x -= (least - 0.08 * (1 - Math.exp((f - least) / 0.08)) - f) * W / s;          // but it never runs away from somebody who comes down there slowly, sitting in the snow
    return { x: x, y: y, s: s };
  };
  function hill_(s) { return near(hill.down, s); }
  function soft(v) { return v > 1.5 ? v : v < -1.5 ? 0 : (v + 1.5) * (v + 1.5) / 6; }          // v, but never less than nothing, and with no corner in it
  V.track = function (j) {            // down the run and up the ramp: one glide, slow to begin and slow to end, and then it stands
    var h = 1 / 60, n = Math.ceil((j.lift + 0.2) / h), T = [], H = this.H, W = this.W, F = this.frame(), z = this.PX * 1.18, i, t, o, p, k, u, x, y, s, K = [], far;
    for (i = 0; i <= n; i++) {
      t = Math.min(i * h, j.lift); o = j.at(Math.max(t, j.wait));        // until the go it stands still, and they step up to the gate
      p = o.com ? [o.com[0], o.com[1]] : [o.ground.x, o.ground.y + 1.1]; k = clamp((i * h - j.wait + 0.35) / (j.lift - j.wait + 0.25), 0, 1); k = k * k * k * (k * (k * 6 - 15) + 10);
      x = p[0] + (0.5 - 0.34) * W / z; y = p[1] + (0.47 - 0.5) * H / z; s = z * Math.pow(F.s / z, k); u = p[0] + (0.5 - 0.12) * W / s; x = lerp(x, F.x, k); T.push([Math.min(F.x, u - soft(u - x)), lerp(y, F.y, k), s]); K.push(k);        // never so far ahead that they are left behind
    }
    o = j.at(j.touch - 0.02); far = (o.com ? o.com[0] : o.ground.x) + 2.5 + 0.03 * W / F.s - (T[n][0] + W / F.s / 2); if (far > 0) T.forEach(function (q, i) { q[0] += far * K[i]; });          // the longest jumps: the still view stands a little further down the hill from the beginning, so that the skis never leave the picture. Its height and size stay the same for everybody
    for (var pass = 0; pass < 2; pass++) { var U = T.map(function (q, i) { var o = [0, 0, 0], n = 0; for (var d = -7; d <= 7; d++) { var e = T[clamp(i + d, 0, T.length - 1)], g = 8 - Math.abs(d); o[0] += e[0] * g; o[1] += e[1] * g; o[2] += e[2] * g; n += g; } return [o[0] / n, o[1] / n, o[2] / n]; }); T = U; }
    return T;
  };
  var NEXT = { x: 0.52, y: 0.585, z: 1.62 }, LEAVE = 1.25;          // beside them on the snow: where in the picture they are, and how near it is; and how long the camera takes to join them
  var MID = [43.5, hill.on(43.5).y + 2.7];          // the judges and the medals

  // the mark: the three judges, the athlete in front of them or beside them, and a great deal of sky for the sum. sky: down to where it is free; left: where the table begins; both in pixels
  V.stage = function () {
    var W = this.W, H = this.H, wide = W > H, s = Math.min(W / 9.6, H / 12.4), z = FAR - 1.5, c = 43.2 + this.kx * z, k = wide ? 0.5 : 0.385, f = wide ? 0.80 : 0.645, y = hill.on(43).y;
    return { x: c + (0.5 - k) * W / s, y: y + (f - 0.5) * H / s, s: s, stage: true, left: k * W - 2.75 * s, sky: f * H - (this.ky * z + 4.75) * s };
  };
  V.spot = function (x, y) { return [this.X(x, 0), this.Y(y, 0)]; };          // where a point of the flight is in the picture
  // the venue with nobody in the air. what: 'dawn' (while the questions are on: the mountains, hardly moving), 'arrive' (0 to 1: from the sky down to the gate), 'end' (the finish)
  V.empty = function (what, u) {
    var g = hill.along(hill.gate), px = this.PX, H = this.H, top = { x: g.x + (0.5 - 0.34) * this.W / (px * 1.18), y: g.y + 1.1 + (0.47 - 0.5) * H / (px * 1.18), s: px * 1.18 };
    if (what === 'end') return { x: MID[0], y: MID[1] - 2.7 - (0.5 - (u || 0.44)) * H / px / 1.18, s: px * 1.18 };       // u: how far down the picture the snow is
     if (what === 'dawn') return { x: 2 + u, y: 6.5, s: px * 0.62 };
    var k = u * u * u * (u * (u * 6 - 15) + 10), a = { x: 16, y: 9.5, s: px * 0.66 }; return { x: lerp(a.x, top.x, k), y: lerp(a.y, top.y, k), s: a.s * Math.pow(top.s / a.s, k) };
  };
  function near(G, s) { var lo = 0, hi = G.length - 1, m; if (s >= G[hi].s) return G[hi]; while (hi - lo > 1) { m = (lo + hi) >> 1; if (G[m].s > s) hi = m; else lo = m; } var t = (s - G[lo].s) / (G[hi].s - G[lo].s); return { x: lerp(G[lo].x, G[hi].x, t), y: lerp(G[lo].y, G[hi].y, t) }; }
  V.shot = function (t) { var R = this.reel, i = clamp(t * 60, 0, R.length - 1.001), j = Math.floor(i), a = R[j], b = R[j + 1]; return { x: lerp(a[0], b[0], i - j), y: lerp(a[1], b[1], i - j), s: lerp(a[2], b[2], i - j) }; };
  V.X = function (x, z) { return this.W / 2 + (x + this.kx * z - this.cam.x) * this.cam.s; };
  V.Y = function (y, z) { return this.H / 2 - (y + this.ky * z - this.cam.y) * this.cam.s; };

  /* ---------- one frame ---------- */
  // on: what a live landing adds. { own: seconds since they started, which go on while the jump's own stand still; air: since the turn began, for whatever moves by itself; gone: since the touch, or undefined; out: since they came out, or -1; felt: since the tap, or -1 }
  // who: { main: the athlete's colour }. cam: a camera of your own; with an angle of its own, if it has one. empty: nobody on the hill
  V.draw = function (t, who, cam, empty, on) {
    this.wear(); var x = this.x, W = this.W, H = this.H, j = empty ? null : this.jump, self = this, was = this.angle; this.none = !!empty; if (on && j && on.gone !== undefined && on.out >= 0 && this.held === null) this.held = on.gone - on.out; this.cam = cam || (on ? this.follow(on) : this.shot(t)); this.jt = t; this.t = on ? on.air === undefined ? on.own : on.air : this.now || t; if (cam && cam.angle !== undefined) this.view(cam.angle);
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.sky(x); this.distance(x); this.woodsBehind(x); if (this.heights && !empty && !cam) { if (on) this.heights.come = Math.min(this.heights.come, 1 - smooth((on.own - j.touch) / 0.28)); window.Aerials.heights(this, x); } this.lights(x, false); this.stand(x); this.snowTop(x); this.judges(x);
    var gone = on ? on.gone : undefined, o = j ? gone !== undefined ? j.live(gone, on.out, this.held) : j.at(t) : null; if (o && cam && cam.stage && o.x > 46.7) { var to = hill.on(46.7); o.y += to.y - o.ground.y; o.x = 46.7; o.ground = to; }        // whoever rode out past the table has come back to it for the mark
    var snow = o && this.thrown(t, gone, on && on.out); if (o) this.shade(x, o); this.ramp(x, o);
    if (o) { this.flakes(x, t, true); this.powder(x, snow, true); if (o.ski) this.stray(x, o); if (on && on.felt >= 0 && on.out < 0.5) this.felt(x, o, on, (who || {}).main || RED); this.athlete(x, o, who || { main: RED }); this.flakes(x, t, false); this.powder(x, snow, false); }
    this.snowFront(x); this.lights(x, true); if (this.guests) this.guests(x); this.front(x, this.t); this.snowAir(x, this.t); if (this.angle !== was) this.view(was); return o;
  };
  V.sky = function (x) {
    var W = this.W, H = this.H, c = this.cam, i, hz = this.hz = H * 0.70 + (c.y - 4.4) * this.PX * 0.03; x.fillStyle = vgrad(x, 0, hz, [[0, P.sky[0]], [0.34, P.sky[1]], [0.66, P.sky[2]], [0.86, P.sky[3]], [1, P.sky[4]]]); x.fillRect(0, 0, W, H);
    for (i = 0; i < this.stars.length; i++) { var s = this.stars[i], z = s[2] > 0.8 ? 1.8 : 1.1; x.fillStyle = 'rgba(240,240,255,' + (0.20 + 0.5 * s[2]) * (1 - s[1]) * P.stars + ')'; x.fillRect(s[0] * W, s[1] * hz * 0.5, z, z); }
    if (P.night) this.northern(x, hz);
    var g = Math.max(560, W), D = P.sun; if (D) { g *= 0.62; var dx = this.sunX = c.stage ? W - (W < 360 ? 29 : 38) : W * D[0] - c.x * 0.3, dy = this.sunY = Math.max(c.stage ? 96 : 120, hz * D[1] + (c.y - 4) * 1.2); x.drawImage(this.glow, dx - g / 2, dy - g / 2, g, g); } else x.drawImage(this.glow, W * 0.70 - g / 2 - c.x * 0.4, hz - g * 0.56, g, g);
    this.orb(x);
    x.fillStyle = rgba(P.sky[4], 0.30); for (i = 0; i < 6; i++) { var w = lerp(70, 160, hash(i + 71)), px = mod(hash(i + 31) * (W + 340) + (this.reduced ? 0 : this.t * (2 + i * 0.5)) - c.x * 0.8, W + 340) - 170, y = hz * lerp(0.40, 0.76, hash(i + 51)); x.beginPath(); x.ellipse(px, y, w, 2.4, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(px + w * 0.35, y + 6, w * 0.6, 1.8, 0, 0, TAU); x.fill(); }
  };
  V.northern = function (x, hz) {
    var W = this.W, step = 9, n = Math.ceil(W / step) + 3, k = 0.5, h = Math.ceil(hz * k), c = this.curtain = this.curtain || document.createElement('canvas'), q = c.getContext('2d'), t = this.reduced ? 4 : this.t || 0, i; if (c.width !== n || c.height !== h) { c.width = n; c.height = h; }
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, n, h); q.setTransform(1, 0, 0, k, 0, 0); q.globalCompositeOperation = 'lighter';
    [[0.34, 92, '80,230,170', 0.26, 0], [0.24, 74, '90,200,215', 0.16, 2.1], [0.42, 60, '150,120,220', 0.11, 4]].forEach(function (a) { for (i = 0; i < n; i++) {
      var px = (i - 1) * step, y = hz * a[0] + Math.sin(px / 88 + a[4] + t * 0.13) * 20 + Math.sin(px / 37 + t * 0.21 + a[4]) * 7, up = a[1] * (0.65 + 0.35 * Math.sin(px / 51 + t * 0.3 + a[4])), al = a[3] * (0.55 + 0.45 * Math.sin(px / 67 - t * 0.17 + a[4]));
      q.fillStyle = vgrad(q, y - up, y + 14, [[0, 'rgba(' + a[2] + ',0)'], [0.8, 'rgba(' + a[2] + ',' + al + ')'], [1, 'rgba(' + a[2] + ',0)']]); q.fillRect(i, y - up, 1, up + 14);
    } });
    x.save(); x.globalCompositeOperation = 'lighter'; x.imageSmoothingQuality = 'high'; x.drawImage(c, -1.5 * step, 0, n * step, h / k); x.restore();
  };
  V.distance = function (x) {
    var W = this.W, H = this.H, c = this.cam, px = this.PX, z = Math.pow(c.s / px, 0.22) * lerp(1, this.u, 0.6), self = this;
    [['far', 0.030, 250, 40, 0], ['mid', 0.055, 186, 330, 6], ['hill', 0.095, 120, 60, 10], ['vale', 0.16, 104, 60, 26]].forEach(function (l) {
      var T = self.L[l[0]], y = H * 0.70 + (c.y - 4.4) * px * l[1] + l[4], off = c.x * px * l[1] + l[3], w = T.w * z, sx; for (sx = -mod(off * z - (W / 2) * (z - 1), w); sx < W; sx += w) x.drawImage(T, sx, y - l[2] * z, w, T.h * z);
      if (l[0] === 'vale') { x.fillStyle = mix(mix(P.near, P.hill, 0.45), P.haze, 0.34); x.fillRect(0, y + (T.h - l[2]) * z - 3, W, H); }
    });
  };
  // the forest that comes down the mountain beside the hill
  V.woodsBehind = function (x) {
    var self = this, W = this.W, k = 0.86, c = this.cam, s = c.s, X = function (v) { return W / 2 + (v - c.x) * s * k + self.kx * 16 * s; }, Y = function (v) { return self.H / 2 - (v - c.y) * s * k - self.ky * 16 * s; };
    var line = function (v) { return groundY(v) * 0.94 + 0.4 - 0.7 * smooth((v + 12) / 14) + 0.55 * Math.sin(v / 5.1) + 0.3 * Math.sin(v / 2.3); }, a = c.x - W / s / k * 0.62 - 6, b = c.x + W / s / k * 0.62 + 10, v, col = P.near;
    x.fillStyle = vgrad(x, Y(line(c.x)) - 60, Y(line(c.x)) + 260, [[0, mix(P.near, P.haze, 0.10)], [1, P.near]]); x.beginPath(); x.moveTo(X(a), this.H + 5); for (v = a; v <= b; v += 1) x.lineTo(X(v), Y(line(v))); x.lineTo(X(b), this.H + 5); x.fill();
    for (var i = Math.floor(a / 1.15); i < b / 1.15; i++) { var r = hash(i + 4000); v = (i + r) * 1.15; var open = smooth((v + 9) / 5); if (r < 0.16 + open * (v > 28 ? 0.62 : 0.42)) continue; var h = lerp(2.6, 6.6, hash(i + 4100)) * lerp(1, 0.52, open), T = this.trees[Math.floor(hash(i + 4200) * 4.99)], q = h * s * k / T.h; if (hash(i + 4300) < 0.45) { x.drawImage(T, X(v) - T.w * q / 2, Y(line(v)) - T.h * q + 4, T.w * q, T.h * q); } else { T = this.plain[Math.floor(hash(i + 4200) * 4.99)]; q = h * s * k / T.h; x.drawImage(T, X(v) - T.w * q / 2, Y(line(v)) - T.h * q + 4, T.w * q, T.h * q); } }
  };
  V.band = function (x, z0, z1, from, to, style, lift) {        // a strip of the hill's surface between two depths
    var i, p, n = [], f = [], a = this.cam.x - this.W / this.cam.s, b = this.cam.x + this.W / this.cam.s; lift = lift || 0;
    for (i = 0; i < LINE.length; i++) { p = LINE[i]; if (p[0] < from || p[0] > to || p[0] < a - 40 || p[0] > b + 40) continue; n.push([this.X(p[0], z0), this.Y(p[1] + lift, z0)]); f.push([this.X(p[0], z1), this.Y(p[1] + lift, z1)]); } if (n.length < 2) return; x.fillStyle = style; poly(x, n.concat(f.reverse()));
  };
  var NEAR = -6.5, FAR = 11;
  V.snowTop = function (x) {
    var self = this, s = this.cam.s, i, v, W = this.W, yc = this.Y(groundY(this.cam.x), 0);
    this.band(x, NEAR - 0.5, FAR, -60, 95, P.lit2); this.band(x, NEAR + 2.5, FAR - 3.5, -60, 95, P.lit);
    if (this.ky) { // the shade that gives the snow its form: the brow of the hill, the hollow at its foot
      x.save(); [[-19, -13.5, 0.16], [0.6, 3.4, 0.10], [20, 37, 0.13]].forEach(function (q) { var g = x.createLinearGradient(self.X(q[0], 0), 0, self.X(q[1], 0), 0); g.addColorStop(0, 'rgba(' + P.shadow + ',0)'); g.addColorStop(0.5, 'rgba(' + P.shadow + ',' + q[2] + ')'); g.addColorStop(1, 'rgba(' + P.shadow + ',0)'); self.band(x, NEAR, FAR, q[0], q[1], g); }); x.restore();
    }
    // blue lines across the landing, as they paint them so the athletes can judge the snow
    x.lineCap = 'butt'; x.strokeStyle = 'rgba(' + P.mark + ',.42)'; x.lineWidth = Math.max(1, 0.06 * s); for (v = 3.5; v < 21; v += 3) { x.beginPath(); x.moveTo(this.X(v, NEAR + 2), this.Y(groundY(v), NEAR + 2)); x.lineTo(this.X(v, FAR - 3), this.Y(groundY(v), FAR - 3)); x.stroke(); if (!this.ky) { x.fillStyle = 'rgba(' + P.mark + ',.55)'; x.fillRect(this.X(v, 0) - 1.5, this.Y(groundY(v), 0), 3, 3); } }
    // panels along the far edge of the finish, and the gate at the top
    for (v = 33; v < 80; v += 2.6) this.panel(x, v, FAR + 0.4, 2.5, 0.72, Math.round((v - 33) / 2.6)); this.hut(x);
  };
  V.panel = function (x, v, z, w, h, i) { var a = this.X(v, z), b = this.X(v + w, z), ya = this.Y(groundY(v), z), yb = this.Y(groundY(v + w), z), k = h * this.cam.s; if (b < -20 || a > this.W + 20) return; x.fillStyle = P.panel[mod(i, 3)]; poly(x, [[a, ya - k], [b, yb - k], [b, yb], [a, ya]]); if (mod(i, 3) === 1) { flight(x, (a + b) / 2, (ya + yb) / 2 - k / 2, k * 0.62, P.panel[2], P.coral); } };
  // Nothing here names a place: any mountain town could be the host. A plain pennant moves in the wind, and the event's one mark is a flight: up, over and down, and somebody at the top of it.
  function flight(x, px, py, k, line, dot) { x.strokeStyle = line; x.lineWidth = Math.max(0.8, 0.15 * k); x.lineCap = 'round'; x.beginPath(); x.moveTo(px - 0.95 * k, py + 0.42 * k); x.quadraticCurveTo(px - 0.1 * k, py - 0.85 * k, px + 1.05 * k, py + 0.42 * k); x.stroke(); x.fillStyle = dot; x.beginPath(); x.arc(px, py - 0.44 * k, Math.max(0.9, 0.23 * k), 0, TAU); x.fill(); }
  function pennant(x, px, y, w, h, t, i) { var n = 12, k, C = [[P.gold, P.coral], [P.teal, P.gold], [P.coral, P.gold]][mod(i || 0, 3)], at = function (u, v) { return [px + u * w, y + h * (0.5 + (v - 0.5) * (1 - 0.94 * u)) + Math.sin(u * 4 - t * 4) * h * 0.10 * u]; }; for (k = 0; k < n; k++) { var a = k / n, b = Math.min(1, (k + 1.1) / n); x.fillStyle = a < 0.30 ? C[1] : C[0]; poly(x, [at(a, 0), at(b, 0), at(b, 1), at(a, 1)]); } }
  V.hut = function (x) {          // where they wait: a small shelter behind, a start wand, and a pennant
    var g = hill.along(hill.gate), z = 5, s = this.cam.s, a = this.X(g.x - 3.6, z), y = this.Y(g.y, z), w = 3.3 * s, h = 2.5 * s; if (a > this.W + 80 || a + w < -80) return;
    x.fillStyle = P.tree; x.fillRect(a, y - h, w, h); x.fillStyle = P.hutWindow; x.fillRect(a + w * 0.60, y - h * 0.78, w * 0.26, h * 0.40); x.fillRect(a + w * 0.16, y - h * 0.78, w * 0.26, h * 0.40); x.fillStyle = P.lit2; poly(x, [[a - 0.3 * s, y - h], [a + 0.1 * s, y - h - 0.55 * s], [a + w + 0.1 * s, y - h - 0.35 * s], [a + w + 0.4 * s, y - h + 0.05 * s]]);
    x.strokeStyle = P.tree; x.lineWidth = Math.max(1.5, 0.08 * s); x.beginPath(); x.moveTo(a + w + 0.3 * s, y); x.lineTo(a + w + 0.3 * s, y - 4.6 * s); x.stroke(); pennant(x, a + w + 0.3 * s, y - 4.6 * s, 2.0 * s, 0.95 * s, this.reduced ? 0.6 : this.t, 0);
  };
  V.ramp = function (x) {
    var self = this, z0 = -2.5, z1 = 2.5, n, f, foot = RAMP[0], s = this.cam.s, base = this.Y(hill.table, z0); if (this.X(0.6, z0) < -20 || this.X(foot[0], z0) > this.W + 20) return;
    n = RAMP.map(function (p) { return [self.X(p[0], z0), self.Y(p[1], z0)]; }); f = RAMP.map(function (p) { return [self.X(p[0], z1), self.Y(p[1], z1)]; });
    var sh = [[self.X(0.5, z0), self.Y(hill.table, z0)], [self.X(0.5, z1), self.Y(hill.table, z1)], [self.X(3.4, z1 - 2), self.Y(groundY(3.4), z1 - 2)], [self.X(3.4, z0 - 2.5), self.Y(groundY(3.4), z0 - 2.5)]]; x.fillStyle = 'rgba(' + P.shadow + ',.30)'; poly(x, sh);      // its shadow on the table
    x.fillStyle = vgrad(x, this.Y(0, z1), base, [[0, P.lip], [0.55, P.lit], [1, P.lit2]]); poly(x, n.concat(f.slice().reverse()));                      // the running surface
    var side = n.concat([[this.X(0.16, z0), this.Y(-0.5, z0)], [this.X(0.42, z0), base]]); x.fillStyle = vgrad(x, this.Y(0, z0), base, [[0, P.cut[0]], [0.5, P.cut[1]], [1, mix(P.cut[1], P.cut[2], 0.5)]]); poly(x, side);                 // its cut side
    x.save(); x.beginPath(); side.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.clip(); x.strokeStyle = 'rgba(' + P.shadow + ',.16)'; x.lineWidth = 1; for (var y = hill.table + 0.55; y < 0; y += 0.55) { x.beginPath(); x.moveTo(this.X(-7, z0), this.Y(y, z0)); x.lineTo(this.X(1, z0), this.Y(y, z0)); x.stroke(); } x.restore();        // the courses it was cut in
    x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = P.edge; x.lineWidth = Math.max(1.2, 0.07 * s); x.beginPath(); n.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke();
    x.strokeStyle = P.line; x.lineWidth = Math.max(1.6, 0.10 * s); [1, 0.90].forEach(function (k) { var q = RAMP[Math.round((RAMP.length - 1) * k)]; x.beginPath(); x.moveTo(self.X(q[0], z0), self.Y(q[1], z0)); x.lineTo(self.X(q[0], z1) + (self.ky ? 0 : 0.1), self.Y(q[1], z1)); x.stroke(); }); x.fillStyle = P.line; x.beginPath(); x.arc(this.X(0, z0), this.Y(0, z0), Math.max(1.3, 0.07 * s), 0, TAU); x.fill();
  };
  V.snowFront = function (x) {   // the near side of the hill falls away from the lights into the blue
    var i, n = 40, W = this.W, H = this.H, pts = [], self = this, s = this.cam.s, a = this.cam.x - W / s, b = this.cam.x + W / s, z = NEAR; LINE.forEach(function (p, i) { if (p[0] > a && (LINE[Math.max(0, i - 1)][0] < b)) pts.push([self.X(p[0], z), self.Y(p[1], z)]); }); pts.unshift([Math.min(-5, pts[0][0] - 1), pts[0][1] + (LINE[0][0] > a ? 0 : 0)]);
    var stops = [[0, P.cut[0]], [0.10, P.cut[1]], [0.32, P.cut[2]], [0.68, P.cut[3]], [1, P.cut[4]]], deep = 11.5 * this.PX, at = function (t) { for (var i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return P.cut[4]; };
    var row = function (t) { var d = Math.pow(t, 1.5) * deep; return pts.map(function (p) { return [p[0], p[1] + d + Math.sin(p[0] / 97 + self.cam.x * s / 97 + t * 5) * d * 0.05]; }); }, top = row(0), low;
    for (i = 0; i < n; i++) { low = row((i + 1) / n); x.fillStyle = at(i / n); x.beginPath(); top.forEach(function (p, k) { if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); for (var k = low.length - 1; k >= 0; k--) x.lineTo(low[k][0], low[k][1] + 1.2); x.closePath(); x.fill(); top = low; }      // each band only once: painting them over one another costs a phone its smoothness
    x.fillStyle = at(1); x.beginPath(); x.moveTo(top[0][0], H + 9); top.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.lineTo(top[top.length - 1][0], H + 9); x.closePath(); x.fill();
    x.strokeStyle = P.brow; x.lineWidth = Math.max(1, 0.06 * s); x.lineJoin = 'round'; x.beginPath(); pts.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke();
  };

  /* ---------- the people and their lights ---------- */
  var TOWERS = [[-21, 15], [-9.5, 17], [29.5, 17], [63, 16]];
  V.lights = function (x, over) {
    var self = this, s = this.cam.s, z = FAR + 2.5; TOWERS.forEach(function (T) {
      var px = self.X(T[0], z), y0 = self.Y(groundY(T[0]), z), y1 = y0 - T[1] * s * 0.72, w = 0.95 * s; if (px < -260 || px > self.W + 260) return;
      if (!over) {
        x.strokeStyle = P.tree; x.lineCap = 'butt'; x.lineWidth = Math.max(1.3, 0.13 * s); x.beginPath(); x.moveTo(px - 0.22 * s, y0 + 4); x.lineTo(px - 0.10 * s, y1); x.moveTo(px + 0.22 * s, y0 + 4); x.lineTo(px + 0.10 * s, y1); x.stroke(); x.lineWidth = 1; x.beginPath(); for (var i = 0; i < 9; i++) { var a = lerp(y0, y1, i / 9), b = lerp(y0, y1, (i + 1) / 9), q = lerp(0.22, 0.10, i / 9) * s; x.moveTo(px + (i % 2 ? q : -q), a); x.lineTo(px + (i % 2 ? -q : q), b); } x.stroke();
        x.fillStyle = P.tree; x.fillRect(px - w, y1 - 0.75 * s, w * 2, 0.80 * s); x.fillStyle = P.lamp; for (var r = 0; r < 2; r++) for (var c = 0; c < 4; c++) { x.beginPath(); x.arc(px - w + (c + 0.5) * w / 2, y1 - 0.55 * s + r * 0.37 * s, 0.145 * s, 0, TAU); x.fill(); }
        if (P.lampOn) { x.save(); x.globalCompositeOperation = 'lighter'; var g = 7.5 * s; x.drawImage(self.lampGlow, px - g / 2, y1 - 0.4 * s - g / 2, g, g); x.restore(); }
      } else if (P.lampOn) {       // the beam itself, only just there in the cold air
        x.save(); x.globalCompositeOperation = 'lighter'; var h = T[1] * s * 0.72; x.fillStyle = vgrad(x, y1, y1 + h, [[0, P.beam[0]], [1, P.beam[1]]]); [1, 0.62].forEach(function (k) { poly(x, [[px - w * 0.8 * k, y1 - 0.2 * s], [px + w * 0.8 * k, y1 - 0.2 * s], [px + h * 0.42 * k, y1 + h], [px - h * 0.50 * k, y1 + h]]); }); x.restore();
      }
    });
  };
  function fan(x, px, y, s, i, up) { // one of the crowd: shoulders, a head, a toque
    x.fillStyle = P.coats[mod(i * 7 + 3, 8)]; x.beginPath(); x.moveTo(px - 0.25 * s, y); x.quadraticCurveTo(px - 0.27 * s, y - 0.31 * s, px - 0.09 * s, y - 0.37 * s); x.lineTo(px + 0.09 * s, y - 0.37 * s); x.quadraticCurveTo(px + 0.27 * s, y - 0.31 * s, px + 0.25 * s, y); x.fill(); if (up) [-1, 1].forEach(function (k) { var e = [px + k * 0.33 * s, y - lerp(0.10, 0.50, up) * s]; limb(x, [px + k * 0.18 * s, y - 0.27 * s], 0.070 * s, e, 0.055 * s); limb(x, e, 0.055 * s, [px + k * 0.29 * s, y - lerp(0.10, 0.84, up) * s], 0.045 * s); });
    x.fillStyle = P.skin; limb(x, [px, y - 0.34 * s], 0.055 * s, [px, y - 0.48 * s], 0.055 * s); x.beginPath(); x.arc(px, y - 0.54 * s, 0.150 * s, 0, TAU); x.fill(); x.fillStyle = P.hats[mod(i * 5 + (i >> 2), 6)]; x.beginPath(); x.arc(px, y - 0.58 * s, 0.17 * s, Math.PI, 0); x.fill();
  }
  V.cheering = function () { var j = this.jump; if (this.party) return this.reduced || this.hushed ? 0 : 0.8; if (!j || this.none || this.reduced) return 0; var g = j.grade(), t = this.jt - j.touch - (g === 3 ? 0.70 : 0.35);          /* nobody cheers a stumble before it is saved */ return j.told && g < 4 ? smooth(t / 0.25) * (1 - smooth((t - 3.2) / 1.2)) * lerp(1, 0.45, g / 3) : 0; };
  V.stand = function (x) {        // two small stands, with the mountains left open between them
    var self = this, s = this.cam.s, rows = 4, joy = this.cheering(), gy = hill.on(50).y; [[32, 39.4], [52.5, 61]].forEach(function (S, k) {
      var x0 = S[0], x1 = S[1], y0 = hill.on(k ? 50 : 36).y, seats = Math.floor((x1 - x0 - 1.3) / 0.78) + 1, r, i;       // the end seats leave room for an arm in the air
      if (self.X(x0, FAR) > self.W + 60 || self.X(x1, FAR) < -60) return;
      for (r = rows - 1; r >= 0; r--) {
        var z = FAR + 2 + r * 1.3, y = y0 + 0.7 + r * 0.74, a = self.X(x0, z), b = self.X(x1, z), top = self.Y(y, z), low = self.Y(gy - 2, z); if (r === rows - 1) { x.fillStyle = P.tree; x.fillRect(a, top - 1.05 * s, b - a, low - top + 1.05 * s); for (i = 0; i < 3; i++) pennant(x, a + (b - a) * (0.12 + i * 0.36), top - 2.5 * s, 1.35 * s, 0.66 * s, self.reduced ? 0.6 : self.t + i, i + k), x.fillRect(a + (b - a) * (0.12 + i * 0.36) - 0.04 * s, top - 2.5 * s, 0.08 * s, 1.6 * s), x.fillStyle = P.tree; }
        for (i = 0; i < seats; i++) { var h = hash(i * 13 + r * 101 + k * 977), px = self.X(x0 + 0.65 + i * (x1 - x0 - 1.3) / (seats - 1) + (h - 0.5) * 0.25, z); if (h < 0.16 || px < -12 || px > self.W + 12) continue; var jump = joy && h > 0.45 ? joy * Math.abs(Math.sin(self.t * (5 + h * 3) + h * 20)) : 0; fan(x, px, top - jump * 0.14 * s, s * 0.90, i + r * 5, jump > 0.2 && h > 0.62 ? jump : 0); }
        x.fillStyle = mix(P.near, P.tree, 0.4); x.fillRect(a, top, b - a, low - top); x.fillStyle = rgba(P.lit2, 0.34); x.fillRect(a, top, b - a, Math.max(1, 0.05 * s));
      }
    });
  };
  // three of them, at a table beside the finish. this.marks: { say: the mark, as written, on: seconds since they have been in the picture, up: seconds since the card began to rise, or less than 0, glad: a perfect landing }.
  // They look down and think; then the one in the middle lifts the card. For a perfect landing the other two put their arms up.
  // the sun or the moon by itself
  V.orb = function (x) { var c = this.cam, my = Math.max(80, this.H * 0.135 + (c.y - 4) * 1.2) + (this.moon || 0), mx = c.stage ? this.W - 38 : this.W * 0.82 - c.x * 0.3; x.fillStyle = P.moon; x.beginPath(); if (P.sun) x.arc(this.sunX, this.sunY, P.sun[2], 0, TAU); else { x.arc(mx, my, 11, -1.9, 1.9); x.arc(mx - 6, my, 10.6, 1.38, -1.38, true); } x.fill(); };
  // While the sum stands in the sky, the sky behind it is a deeper one, thinning out down to the table: quiet ground for the words. It has no edge, and the judges are drawn after it, in full light
  V.deepen = function (x, c, to, end) { var g = x.createLinearGradient(0, 0, 0, end), k = Math.min(0.86, (to + (this.W > this.H ? 104 : 0)) / end);        /* on its side the sum stands beside the card, so lower */ g.addColorStop(0, rgba(c, 0.90)); g.addColorStop(k, rgba(c, 0.86)); g.addColorStop(k + (1 - k) * 0.45, rgba(c, 0.40)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(0, 0, this.W, end); };
  /* Somebody at a table, from the table's edge up, built as the athletes are: sloping shoulders, a neck, sleeves that narrow to the wrist, an elbow. The arms lie folded on the table until they go up.
     px, q: the middle, at the edge of the table; s: a metre. up: 0 folded, 1 the hands at [out, high] in metres. skin, coat, hand; bare: short sleeves. The head is drawn by whoever knows its hat */
  V.bust = function (x, px, q, s, o) {
    var at = function (a, b) { return [px + a * s, q - b * s]; }, up = o.up || 0, H = o.to || [0.42, 1.22], line = function (L) { x.beginPath(); L.forEach(function (p, i) { p = at(p[0], p[1]); if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); };
    x.fillStyle = mix(o.coat, o.dark, 0.14); line([[-0.20, -0.2], [-0.225, 0.34]]); x.quadraticCurveTo(px - 0.235 * s, q - 0.515 * s, px - 0.085 * s, q - 0.575 * s); x.lineTo(px + 0.085 * s, q - 0.575 * s); x.quadraticCurveTo(px + 0.235 * s, q - 0.515 * s, px + 0.225 * s, q - 0.34 * s); x.lineTo(px + 0.20 * s, q + 0.2 * s); x.closePath(); x.fill();
    x.fillStyle = mix(o.skin, o.dark, 0.16); limb(x, at(0, 0.54), 0.060 * s, at(0, 0.80), 0.060 * s); x.fillStyle = o.coat; limb(x, at(-0.055, 0.575), 0.042 * s, at(0.055, 0.575), 0.042 * s);
    [-1, 1].forEach(function (k) {
      var sh = at(k * 0.205, 0.455 + 0.03 * up), el = at(k * lerp(0.305, 0.455, up), lerp(0.10, 0.79, up)), ha = at(k * lerp(0.07, H[0], up), lerp(0.045, H[1], up)), cuff = [lerp(el[0], ha[0], 0.80), lerp(el[1], ha[1], 0.80)];
      x.fillStyle = o.coat; limb(x, sh, 0.078 * s, el, 0.058 * s); x.fillStyle = o.bare ? o.skin : o.coat; limb(x, el, (o.bare ? 0.046 : 0.058) * s, cuff, 0.042 * s); x.fillStyle = o.hand; limb(x, cuff, 0.044 * s, ha, 0.056 * s);
    });
  };
  V.judges = function (x) {
    if (this.cam.stage) { this.deepen(x, P.sun ? '#175380' : P.sky[0], this.cam.sky, this.cam.sky + 4.7 * this.cam.s); this.orb(x); }
    var s = this.cam.s, z = FAR - 1.5, x0 = 40.6, y = hill.on(43).y, a = this.X(x0, z), yy = this.Y(y, z), i, w = 5.2 * s, M = this.marks; if (a > this.W + 40 || a + w < -40) return;
    x.fillStyle = 'rgba(' + P.shadow + ',.28)'; poly(x, [[a, yy], [a + w, yy], [a + w + 0.9 * s * P.sunX, yy + 0.35 * s], [a + 0.9 * s * P.sunX, yy + 0.35 * s]]); x.fillStyle = P.tree; x.fillRect(a - 0.1 * s, yy - 4.3 * s, 0.14 * s, 4.3 * s); x.fillRect(a + w - 0.04 * s, yy - 4.3 * s, 0.14 * s, 4.3 * s);
    x.fillStyle = P.lit; poly(x, [[a - 0.45 * s, yy - 4.25 * s], [a + 0.1 * s, yy - 4.75 * s], [a + w - 0.1 * s, yy - 4.75 * s], [a + w + 0.45 * s, yy - 4.25 * s]]); x.fillStyle = P.cut[1]; x.fillRect(a - 0.45 * s, yy - 4.27 * s, w + 0.9 * s, 0.14 * s);
    for (i = 0; i < 3 && !this.party; i++) {       // for the medals they have gone to congratulate somebody
      var up = M && (i === 1 || M.glad) ? smooth((M.up - (i === 1 ? 0 : 0.35 + i * 0.06)) / 0.42) : 0, look = M ? smooth((M.on - 0.1 - i * 0.12) / 0.4) * (1 - smooth((M.up + 0.1) / 0.3)) : 0, px = a + (0.95 + i * 1.65) * s, q = yy - 1.05 * s, hy = 0.93 - 0.06 * look; this.bust(x, px, q, s, { coat: P.suit[i], dark: P.body, skin: P.skin, hand: [P.coral, P.teal, P.gold][i], up: up, to: i === 1 ? [0.44, 1.26] : [0.40, 1.30] });
      x.fillStyle = P.skin; x.beginPath(); x.ellipse(px, q - hy * s, 0.17 * s, 0.20 * s, 0, 0, TAU); x.fill(); x.fillStyle = [P.coral, P.teal, P.gold][i]; x.beginPath(); x.arc(px, q - (hy + 0.05) * s, 0.205 * s, Math.PI, 0); x.fill(); x.fillStyle = i === 1 ? P.gold : P.cream; x.beginPath(); x.arc(px, q - (hy + 0.29) * s, 0.075 * s, 0, TAU); x.fill();
    }
    if (M && M.up > 0 && !this.party) {        // the card: large, and in front of everything there
      up = smooth(M.up / 0.42); px = a + 2.6 * s; q = yy - 1.05 * s; var cw = 3.1 * s, ch = 2.0 * s, cy = q - lerp(-1.0, 2.30, up) * s; x.save(); x.beginPath(); x.rect(px - cw, q - 8 * s, cw * 2, 8 * s); x.clip(); x.fillStyle = P.cream; x.fillRect(px - cw / 2, cy - ch / 2, cw, ch); x.strokeStyle = P.blue; x.lineWidth = Math.max(1, 0.055 * s); x.strokeRect(px - cw / 2 + 0.12 * s, cy - ch / 2 + 0.12 * s, cw - 0.24 * s, ch - 0.24 * s);
      x.fillStyle = '#15243f'; x.font = '600 ' + (1.62 * s).toFixed(1) + 'px Jost, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(M.say, px, cy + 0.11 * s); x.restore();
    }
    x.fillStyle = P.table; x.fillRect(a, yy - 1.05 * s, w, 1.05 * s); x.fillStyle = P.coral; x.fillRect(a, yy - 0.93 * s, w, 0.10 * s); x.fillStyle = P.cream; x.fillRect(a, yy - 1.05 * s, w, 0.12 * s); flight(x, a + w / 2, yy - 0.42 * s, 0.36 * s, P.cream, P.gold);
  };
  // the medals: up to three steps (or more people on one, if they tied) in front of the judges' table. list: [{ main, trim, place, n }], everybody who was in it; n: their turn in the row beside the steps, which says nothing of the result.
  // What each of them does and when is in dance.js. party: seconds from the winner's landing where list.gold is 0 (a cup); otherwise from the beginning, and the winner lands a stroke and a little later
  V.podium = function (list) {
    var self = this, TALL = { 1: 1.25, 2: 0.85, 3: 0.55 }, TIN = { 1: '#efb93f', 2: '#b4c0cb', 3: '#c07a45' }; this.party = !!list; if (!list) { this.guests = null; return; }
    var tune = list.length ? parseInt(list[0].main.slice(1), 16) % 3 : 0, turns = [[1, 0, 4, 2, 3], [0, 3, 2, 1, 4], [3, 1, 4, 0, 2]][tune], gold = list.gold === undefined ? Scene.STROKE + 0.3 : list.gold, st = {}, l = 0, r = 0;
    var row = list.slice().sort(function (a, b) { return (a.n || 0) - (b.n || 0); }), left = Math.ceil(row.length / 2);
    [1, 2, 3].forEach(function (pl) { var who = list.filter(function (p) { return p.place === pl; }), w = 2.5 + Math.max(0, who.length - 1) * 0.6; st[pl] = { who: who, w: w, x: pl === 1 ? 0 : (pl === 2 ? -1 : 1) * ((st[1].w + w) / 2 + 0.2) }; if (who.length) { l = Math.min(l, st[pl].x - w / 2); r = Math.max(r, st[pl].x + w / 2); } });
    var beside = function (p) { var i = row.indexOf(p), west = i < left, k = west ? left - 1 - i : i - left, m = west ? left : row.length - left, mid = self.cam.x - MID[0], half = self.W / 2 / self.cam.s, room = west ? mid * -1 + half + l - 0.90 : mid + half - r - 1.00, gap = m < 2 ? 0 : clamp(room / (m - 1), 0.45, 0.95); return [MID[0] + (west ? l - 0.45 - k * gap : r + 0.55 + k * gap), west]; };          // as far apart as the screen allows
    this.guests = function (x) {
      var s = self.cam.s, g = hill.on(MID[0]).y, lane = g - (self.Y(g, -1.7) - self.Y(g, 0)) / s, people; [2, 3, 1].forEach(function (pl) { var S = st[pl], cx = MID[0] + S.x, h = TALL[pl], w = S.w; if (!S.who.length) return;
        var a = self.X(cx - w / 2, -1.2), b = self.X(cx + w / 2, -1.2), y = self.Y(g, -1.2), up = h * s, dx = self.X(0, 1.6) - self.X(0, 0), dy = self.Y(0, 1.6) - self.Y(0, 0); x.fillStyle = 'rgba(' + P.shadow + ',.30)'; poly(x, [[a, y], [b, y], [b + s * P.sunX, y + 0.4 * s], [a + s * P.sunX, y + 0.4 * s]]);
        x.fillStyle = P.step; poly(x, [[a, y - up], [b, y - up], [b + dx, y - up + dy], [a + dx, y - up + dy]]); x.fillStyle = pl === 1 ? P.coral : P.blue; x.fillRect(a, y - up, b - a, up); x.fillStyle = P.cream; x.font = '600 ' + (Math.min(0.8, h * 0.72) * s).toFixed(1) + 'px Jost, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(pl, (a + b) / 2, y - up / 2 + 0.03 * s);
      });
      people = list.map(function (p, i) {
        var S = p.place < 4 && st[p.place], k = S ? S.who.indexOf(p) : 0, from = beside(p), t = (self.party === true ? 0 : self.party) - gold;
        var o = Dance.medal({ t: t, place: p.place, kind: turns[i % 5] + (i > 4 ? 1 : 0), still: self.reduced, from: [from[0], lane, from[1] ? 62 : 104], to: S && [MID[0] + S.x + (k - (S.who.length - 1) / 2) * 1.25, g + TALL[p.place], p.place === 1 ? 72 : p.place === 2 ? 80 : 68] }), up = S && t / Dance.HEART >= { 1: 0, 2: -0.5, 3: -1 }[p.place];
        return { o: o, who: S && up ? Object.assign({ tin: TIN[p.place] }, p) : p, up: up, flies: o.y > lane + 0.5 };
      }).sort(function (a, b) { return a.up === b.up ? 0 : a.up ? -1 : 1; });
      people.forEach(function (p) { if (!p.up) { x.fillStyle = 'rgba(' + P.shadow + ',.28)'; x.beginPath(); x.ellipse(self.X(p.o.x, 0) + 0.2 * s * P.sunX, self.Y(lane, 0) + 0.02 * s, 0.62 * s, 0.13 * s, 0, 0, TAU); x.fill(); } self.athlete(x, p.o, p.who); });
    };
  };
  V.front = function (x, t) {     // the nearest things of all: trees, and the backs of a few people who found a good place to watch
    var self = this, s = this.cam.s, z = -15, j = this.jump, joy = this.cheering(), k = 1.08, X = function (v) { return self.W / 2 + (v - self.cam.x) * s * k; }, base = function (v, d) { return self.Y(groundY(v) - d, NEAR); };
    [[-37, 6.5, 0, 6.4], [-31.5, 8, 3, 7.4], [-24, 8.5, 1, 6.6], [-20.5, 9.6, 2, 7.2], [-9, 8.6, 4, 5.4], [3.2, 9.5, 0, 6.6], [6.4, 11, 2, 7.8], [22, 10.6, 3, 6.6], [35, 9.6, 1, 6.2], [59, 7.4, 4, 6], [63, 8.4, 0, 7]].forEach(function (f) { var T2, q2, T = self.trees[f[2]], h = f[3] * s, q = h / T.h, px = X(f[0]); if (px < -160 || px > self.W + 90) return; var by = base(f[0], f[1]); x.save(); x.translate(px, by); x.transform(1, 0, -0.95 * P.sunX, -0.80, 0, 0); T2 = self.treeShade[f[2]]; q2 = h / 200; x.drawImage(T2, -T2.w * q2 / 2, -203 * q2, T2.w * q2, T2.h * q2); x.restore(); x.drawImage(T, px - T.w * q / 2, by - h + 4, T.w * q, T.h * q); });
    var GROUPS = [[11.5, 5.6, 2], [18, 6.6, 3], [27.5, 5.8, 4], [38.5, 6.4, 3], [50, 5.7, 2], [56, 6.6, 3]], i, n = 0;
    GROUPS.forEach(function (g) { for (i = 0; i < g[2]; i++, n++) {
      var v = g[0] + i * 0.95 + hash(n + 70) * 0.35, small = hash(n + 74) < 0.3 ? 0.70 : 1, q = 1.02 * s * small, px = X(v), y = base(v, g[1] + hash(n + 72) * 0.5) + 1.7 * s; if (px < -40 || px > self.W + 40) continue; var up = joy && hash(n + 73) > 0.35 ? joy * (0.75 + 0.25 * Math.sin(t * 7 + n)) : 0, hop = up * Math.abs(Math.sin(t * 6 + n)) * 0.10 * q;
      x.fillStyle = P.folkShade; poly(x, [[px - 0.24 * q, y], [px + 0.24 * q, y], [px + (P.sunX > 0 ? 1.45 : -1.0) * q, y + 1.25 * q], [px + (P.sunX > 0 ? 1.0 : -1.45) * q, y + 1.3 * q]]); y -= hop;
      x.fillStyle = x.strokeStyle = P.body; x.lineCap = 'round'; limb(x, [px - 0.12 * q, y - 0.70 * q], 0.13 * q, [px - 0.14 * q, y - 0.05 * q], 0.095 * q); limb(x, [px + 0.12 * q, y - 0.70 * q], 0.13 * q, [px + 0.15 * q, y - 0.05 * q], 0.095 * q); limb(x, [px, y - 0.80 * q], 0.27 * q, [px, y - 1.28 * q], 0.215 * q);
      x.lineWidth = 0.15 * q; [-1, 1].forEach(function (k) { x.beginPath(); x.moveTo(px + k * 0.20 * q, y - 1.33 * q); x.lineTo(px + k * lerp(0.36, 0.40, up) * q, y - lerp(1.02, 1.62, up) * q); x.lineTo(px + k * lerp(0.30, 0.34, up) * q, y - lerp(0.76, 1.98, up) * q); x.stroke(); });
      x.beginPath(); x.arc(px, y - 1.68 * q, 0.175 * q, 0, TAU); x.fill(); x.fillStyle = mix(P.hats[n % 6], P.body, 0.30); x.beginPath(); x.arc(px, y - 1.72 * q, 0.19 * q, Math.PI, 0); x.fill(); x.fillStyle = mix(P.cream, P.body, 0.20); x.fillRect(px - 0.19 * q, y - 1.74 * q, 0.38 * q, 0.06 * q); x.beginPath(); x.arc(px, y - 1.95 * q, 0.07 * q, 0, TAU); x.fill();
      if (n % 6 === 3) { x.strokeStyle = P.body; x.lineWidth = 0.05 * q; x.beginPath(); x.moveTo(px + 0.32 * q, y - 0.8 * q); x.lineTo(px + 0.42 * q, y - 2.7 * q); x.stroke(); pennant(x, px + 0.42 * q, y - 2.7 * q, 1.1 * q, 0.55 * q, self.reduced ? 0.6 : t + n, n); }
    } });
  };
  V.flakes = function (x, t, behind) {
    var L = this.jump.flakes(), T = this.jump.time(t), i, f, s = this.cam.s; if (this.reduced) return; x.fillStyle = 'rgb(' + P.flake + ')';
    for (i = 0; i < L.length; i++) { f = L[i]; var q = T - f.t0; if (q < 0 || q > f.l || f.z > 0 !== behind) continue; var k = 1.5, e = (1 - Math.exp(-k * q)) / k, vx = f.x + f.vx * e, vy = f.y + f.vy * e - 3.6 * q * q, u = q / f.l, px = this.X(vx, f.z), py = this.Y(vy, f.z);
      x.globalAlpha = clamp((1 - u) * 1.6, 0, 1) * 0.92; x.beginPath(); x.arc(px, py, Math.max(0.6, f.r * s), 0, TAU); x.fill(); } x.globalAlpha = 1;
  };
  /* ---------- the powder ----------
     Snow thrown by skis, and it is its grains: some hundreds of them, each on its own path. They leave the skis fast; the air stops the small ones almost at once, and they hang, drift and sift down, while the
     clods fall back like stones. Where they are thickest there is a cloud; at its edge there are single grains with the hill to be seen between them. Nothing leans with the slope: only speed, air and weight
     make the shape. It is the cousin of the splash in the pool, which is built the same way.
     How much there is follows the skis: a burst at the touch, a stream while they slide low, after that whatever the landing was; and where somebody goes down, another burst.
     t: the jump's own seconds; gone, out: a live landing (see draw). Returns this moment's grains, [0] beyond the athlete and [1] on this side, each [x, y, z, radius, tone], in metres of the world: x along the
     hill, y up, z away from the first camera. So they hold from any side: see powder, below */
  var EACH = 0.02, MANY = 17, LAST = 1.5, AFTER = [0.26, 0.36, 0.52, 1.0, 0.85, 1.0], breath = null, LUCK = null, HILL = null,
    LIFE = [0.55 * 1.5, 0.80 * 1.5, 1.5], DRAG = [1.5, 4.2, 6.5], FALL = [0, 2.1, 0.75], UP = [3.9, 9.0, 15.5], ASIDE = [1.6, 4.2, 6.5];          // clods, grains, dust
  function chance(n, c) { n = Math.imul(n ^ Math.imul(c + 1, 0x9E3779B1), 0x85EBCA6B); n ^= n >>> 13; n = Math.imul(n, 0xC2B2AE35); n ^= n >>> 16; return (n >>> 0) / 4294967296; }          // the same for the same grain, and nothing to do with its neighbour's
  function luck() { var N = 9000, t = new Float32Array(N * 9), i; for (i = 0; i < N * 9; i++) t[i] = chance(i / 9 | 0, i % 9 + 1); return t; }          // nine numbers for each grain, worked out once
  function floorAt(x) { if (!HILL) { HILL = new Float32Array(1200); for (var i = 0; i < 1200; i++) HILL[i] = groundY(i / 10 - 20); } var u = clamp((x + 20) * 10, 0, 1198), k = u | 0; return HILL[k] + (HILL[k + 1] - HILL[k]) * (u - k); }
  V.thrown = function (t, gone, out) {
    var j = this.jump, live = gone !== undefined, g = live ? j.since(gone) : j.time(t) - j.wait - j.runs - j.air, S = [[], []], H = [[], []], told_ = live && out >= 0 ? this.held : 0, held = j.since(told_), late = live && out >= 0 ? gone - out : 0, told = !live || out >= 0, grade = told ? j.grade() : 1, i, k, B2; if (g <= 0) return null; LUCK = LUCK || luck();
    if (this.reduced && live) g = Math.min(g, 0.5);
    var fell = grade === 5, end = j.rest, since = held, down = since + 0.68, unsure = told && grade > 2;
    function where(e) { var q = told ? e - held : -1; if (!live) return j.trail(e); e = j.until(e); return j.way(e, told ? Math.max(e >= told_ ? 0 : -1, e - late) : -1, told_); }
    // one grain. e: when it was thrown; w: from where, and how fast the skis were; hard: how hard; n: its own number
    function grain(e, w, hard, n) {
      var T = LUCK, o = n * 9, a = g - e, r1 = T[o], r2 = T[o + 1], r3 = T[o + 2], r4 = T[o + 3], kind = r1 < 0.30 ? 0 : r1 < 0.76 ? 1 : 2, life = LIFE[kind] * (0.55 + 0.45 * r2); if (a > life || kind === 2 && r4 > 0.72) return;          // 0 clods, 1 grains, 2 dust
      var side = r4 < 0.42 ? 1 : 0, d = DRAG[kind] * (0.8 + 0.45 * r3), heavy = kind ? FALL[kind] : 9.8 / d, x0 = w.x, y0 = w.y, k = (1 - Math.exp(-d * a)) / d, f = T[o + 4], up = T[o + 5], r5 = T[o + 6], big = side ? 1.2 : 1;
      var vy = UP[kind] * (0.10 + 0.90 * up) * hard * (side ? 0.62 : 1), vx = w.v * lerp(0.05, 0.62, f) + lerp(-1.6, 1.2, r3) * hard, vz = (side ? -1 : 1) * ASIDE[kind] * (0.1 + r2) * hard;
      var x = x0 - lerp(0.05, 0.85, r3) * 0.8 + vx * k + 0.35 * a + (kind ? 0.10 * a * Math.sin(a * 2.3 + r1 * 40) : 0), y = y0 + 0.05 + (vy + heavy) * k - heavy * a, floor = floorAt(x); if (y < floor + 0.02) return;
      var r = (kind === 0 ? 0.075 + 0.125 * r3 * r3 : kind === 1 ? 0.028 + 0.050 * r3 * r3 : 0.017 + 0.021 * r3) * big; if (kind === 0) r *= (0.34 + 0.66 * Math.exp(-a / 0.20)) * Math.min(1, 0.35 + 0.75 * hard); r *= Math.min(1, 0.4 + a / 0.05) * (1 - smooth((a / life - 0.72) / 0.28)); if (r < 0.004) return;
      var lit = r5 * 0.72 + 0.50 * Math.min(1, (y - floor) / 1.2) - (kind === 0 ? 0.06 : 0); S[side].push([x, y, (side ? -0.12 : 0.12) + vz * k, r, lit < 0.32 ? 0 : lit < 0.54 ? 1 : 2, n]);
    }
    // and between them the finest dust, too small to see one by one: a thin breath of it that opens and is gone
    function dust(e, w, hard, n) {
      var a = g - e, r1 = chance(n, 11), r2 = chance(n, 12), r3 = chance(n, 13), life = 1.15 * lerp(0.6, 1, r1), u = a / life, side = r3 < 0.35 ? 1 : 0; if (a < 0 || u > 1 || hard < 0.2) return; var k = (1 - Math.exp(-5 * a)) / 5;
      H[side].push([w.x + w.v * lerp(0.1, 0.45, r2) * k - 0.4, w.y + 0.15 + lerp(0.8, 9.0, r1 * r2) * hard * (side ? 0.6 : 1) * k - 0.16 * a * a, (side ? -1 : 1) * (0.2 + 2.5 * r3 * k), (0.26 + 0.95 * (1 - Math.exp(-a / 0.35))) * lerp(0.7, 1.1, r2) * hard, 0.60 * Math.min(1, a / 0.06) * Math.pow(1 - u, 1.3) * (side ? 0.7 : 1)]);
    }
    // where the skis were, e seconds after the touch: worked out once for each moment of a landing, and kept
    var key = [live, told, held, grade, j.told && j.err].join(), kept = this.kept; if (!kept || kept.j !== j || kept.key !== key) kept = this.kept = { j: j, key: key, at: new Map() };
    function from(e) { var o = kept.at.get(e); if (o) return o; var w = where(e), p = near(hill.down, w.s); o = { x: p.x, y: p.y, v: w.v }; kept.at.set(e, o); return o; }
    var left = live ? this.cam.x - this.W / this.cam.s / 2 - 5 : -1e9;          // live, what was thrown well outside the picture is not worked out
    for (i = Math.max(0, Math.ceil((g - LAST) / EACH)); i * EACH <= g; i++) {
      var e = i * EACH, q = told ? e - held : -1, w = from(e); if (w.x < left) continue; var much = q < 0 ? 0.84 + 0.14 * Math.sin(e * 6.3 + 1) : lerp(live ? 0.84 : 0.66, unsure ? 1 : AFTER[grade], smooth(q / 0.35)); if (unsure && q > A.ALMOST) much = lerp(much, AFTER[grade], smooth((q - A.ALMOST) / 0.3)); if (fell && q > A.OVER) much *= 0.75 + 0.35 * Math.sin((q - A.OVER) * 9 + 0.8) * (1 - smooth((q - 1.3) / 0.5));          /* whoever nearly loses it throws up the same snow, until it is settled */
      var brake = q > 0 ? smooth((q - end + 1.0) / 0.5) * (1 - smooth((q - end + 0.12) / 0.2)) : 0, hard = Math.pow(clamp(w.v / 12, 0, 1.15), 0.7); much = much * smooth((w.v - 2.6) / 6.5) + brake * 0.04 * smooth(w.v / 3); B2 = MANY * much;
      for (k = 0; k < MANY; k++) { var o = (i % 420 * MANY + k) * 9; if (LUCK[o + 7] * MANY < B2) grain(e - EACH * LUCK[o + 8], w, hard * lerp(0.45, 1.05, Math.min(1, much)), i % 420 * MANY + k); }
      if (i % 2 === 0) dust(e, w, hard * Math.sqrt(much), i);
    }
    function burst(at, n, hard, seed) { if (g >= at && from(at).x < left) return; if (g < at || g > at + LAST + 0.1) return; var w = from(at); for (var i = 0; i < n; i++) grain(at + 0.09 * chance(seed + i, 8), w, hard * lerp(0.7, 1.15, chance(seed + i, 9)), seed + i); for (i = 0; i < 9; i++) dust(at + 0.01 * i, w, hard * 1.25, seed + i); }
    burst(0, 240, clamp(0.80 + j.vDown / 70, 0.9, 1.15), 7200); if (unsure) burst(since + 0.10, 70, 0.72, 8200); if (fell) { burst(down, 220, 1.12, 7600); burst(down + 0.40, 110, 0.85, 8000); }          // the ski that bites; and where they go down
    return { S: S, H: H, live: live };
  };
  /* snow: from thrown. behind: true, what lies beyond the athlete; false, what is on this side; 'all', both. at(x, y, z): where a point of the world is in the picture, and how many pixels a metre is there,
     [px, py, scale]; left out, it is this venue's own view from the side. Three flat tones of the hour's palette (P.snowNear, P.snowFar), each drawn in one go; the darkest carries the shape; the few large ones have a lit side */
  V.powder = function (x, snow, behind, at) {
    if (!snow) return; if (behind === 'all') { this.powder(x, snow, true, at); this.powder(x, snow, false, at); return; } var L = snow.S[behind ? 0 : 1], M = snow.H[behind ? 0 : 1], C = behind && !at ? P.snowFar : P.snowNear, self = this, n, i, q, p, r, big = []; if (!L.length && !M.length) return;
    var given = at; at = at || function (a, b, c) { return [self.X(a, c), self.Y(b, c), self.cam.s]; };
    var haze = mix(P.snowNear[0], P.snowNear[1], 0.7); if (!breath || breath.of !== haze) { breath = document.createElement('canvas'); breath.of = haze; breath.width = breath.height = 64; var y = breath.getContext('2d'), g = y.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 0.95], [0.35, 0.66], [0.7, 0.20], [1, 0]].forEach(function (v) { g.addColorStop(v[0], rgba(haze, v[1])); }); y.fillStyle = g; y.fillRect(0, 0, 64, 64); }
    for (i = 0; i < M.length; i++) { q = M[i]; p = at(q[0], q[1], q[2]); r = q[3] * p[2]; x.globalAlpha = q[4]; x.drawImage(breath, p[0] - r, p[1] - r, r * 2, r * 2); } x.globalAlpha = 1;
    // this venue's own view is worked out in place, and nothing outside the picture is drawn
    var W = this.W, H = this.H, cs = this.cam.s, cx = W / 2 - this.cam.x * cs, cy = H / 2 + this.cam.y * cs, kx = this.kx, ky = this.ky, sun = P.sunX || 1, X, Y;
    if (!snow.live) { this.crumbs(x, L, C, at); return; }
    for (n = 0; n < 3; n++) {
      x.fillStyle = C[n]; x.beginPath();
      for (i = 0; i < L.length; i++) {
        q = L[i]; if (q[4] !== n) continue; if (!given) { X = cx + (q[0] + kx * q[2]) * cs; Y = cy - (q[1] + ky * q[2]) * cs; r = q[3] * cs; } else { p = at(q[0], q[1], q[2]); X = p[0]; Y = p[1]; r = q[3] * p[2]; } if (r > 7) r = 7 + (r - 7) * 0.25; if (X < -6 || X > W + 6 || Y < -6 || Y > H + 6) continue;
        if (r < 1.25) { r = Math.max(0.5, r * 0.9); x.rect(X - r, Y - r, r * 2, r * 2); continue; } x.moveTo(X + r, Y); x.arc(X, Y, r, 0, TAU); if (r > 2.8 && n < 2) big.push(X - r * 0.20 * sun, Y - r * 0.24, r * 0.74, n);
      }
      x.fill();
    }
    for (n = 0; n < 2; n++) { x.fillStyle = C[n + 1]; x.beginPath(); for (i = 0; i < big.length; i += 4) if (big[i + 3] === n) { x.moveTo(big[i] + big[i + 2], big[i + 1]); x.arc(big[i], big[i + 1], big[i + 2], 0, TAU); } x.fill(); }
  };
  /* The same snow in a replay, where the camera may stand close. Nearness shows more and finer snow, never bigger grains: what would be larger on the screen than a crumb is drawn as the crumbs it is made of,
     cornered and uneven, darker underneath and lighter on top, with finer dust round them. No rim and no round shade. A crumb's place in its lump goes by the grain's own number, so nothing flickers */
  V.crumbs = function (x, L, C, at) {
    var W = this.W, H = this.H, cap = Math.max(1, this.PX * 0.088), T = [[], [], []], F = [[], [], []], i, k, m, q, p, R, id, a, d, e, z, n, open;
    for (i = 0; i < L.length; i++) {
      q = L[i]; p = at(q[0], q[1], q[2]); R = q[3] * p[2]; if (p[0] < -20 || p[0] > W + 20 || p[1] < -20 || p[1] > H + 20) continue; id = q[5];
      if (R <= cap) { T[q[4]].push(p[0], p[1], Math.max(0.5, R), id); continue; }
      z = R / cap; open = Math.min(1, (z - 1) * 2.5); m = Math.min(15, Math.round(1.4 + 3.2 * (z - 1) + 1.2 * (z - 1) * (z - 1)));
      if (id % 3 === 0 && !this.reduced) { d = Math.min(R * 4.2, this.PX * 1.3); x.globalAlpha = 0.34 * open; x.drawImage(breath, p[0] - d, p[1] - d, d * 2, d * 2); x.globalAlpha = 1; }
      for (k = 0; k < m; k++) { a = chance(id * 31 + k, 21) * TAU; d = Math.sqrt(chance(id * 31 + k, 22)) * R * 1.35 * open; e = Math.sin(a) * d; n = q[4] + (e > R * 0.80 ? -1 : e < -R * 0.15 ? 1 : 0); T[n < 0 ? 0 : n > 2 ? 2 : n].push(p[0] + Math.cos(a) * d * 1.15, p[1] + e, cap * lerp(0.38, 1, Math.pow(chance(id * 31 + k, 23), 1.5)), id + k * 7); }
      m = Math.min(12, Math.round(3 * z)); for (k = 0; k < m; k++) { a = chance(id * 37 + k, 24) * TAU; d = R * lerp(0.9, 3.4, chance(id * 37 + k, 25)); F[(id + k) % 5 ? 1 + (id + k) % 2 : 0].push(p[0] + Math.cos(a) * d * 1.2, p[1] + Math.sin(a) * d, lerp(0.35, 0.8, chance(id * 37 + k, 26)) * Math.min(1.4, cap * 0.7)); }
    }
    for (n = 0; n < 3; n++) {
      x.fillStyle = C[n]; x.beginPath(); for (i = 0; i < F[n].length; i += 3) { d = F[n][i + 2]; x.rect(F[n][i] - d, F[n][i + 1] - d, d * 2, d * 2); }
      for (i = 0; i < T[n].length; i += 4) {
        p = T[n]; d = p[i + 2]; if (d < 0.8) { x.rect(p[i] - d, p[i + 1] - d, d * 2, d * 2); continue; }
        a = p[i + 3] % 17 / 17 * TAU; m = 5 + p[i + 3] % 2; for (k = 0; k < m; k++) { e = d * (0.80 + 0.45 * ((p[i + 3] * 7 + k * 5) % 11) / 11); z = a + k / m * TAU; if (k) x.lineTo(p[i] + Math.cos(z) * e, p[i + 1] + Math.sin(z) * e); else x.moveTo(p[i] + Math.cos(z) * e, p[i + 1] + Math.sin(z) * e); } x.closePath();
      }
      x.fill();
    }
  };
  V.stray = function (x, o) {          // the ski that goes on without them
    var S = B * this.cam.s; x.save(); x.translate(this.X(o.ski.x, -0.6), this.Y(o.ski.y, -0.6)); x.rotate(-o.ski.a); x.strokeStyle = P.body; x.lineCap = 'round'; x.lineWidth = 0.045 * S; x.beginPath(); x.moveTo(-0.42 * S, -1); x.lineTo(0.42 * S, -1); x.quadraticCurveTo(0.5 * S, -1, 0.54 * S, -0.07 * S); x.stroke(); x.restore();
    if (o.left) { var q = o.left, X = this.X(q.x, 0.25), Y = this.Y(q.y, 0.25); x.strokeStyle = P.body; x.lineCap = 'round'; x.lineWidth = 0.045 * S; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(q.a) * q.n * S, Y - Math.sin(q.a) * q.n * S); x.stroke(); }          // and the one that stays
  };
  // The tap, felt: on the jumper's own phone, at once, wherever they are. Their colour warms the snow from inside and a handful of lit flakes goes up. It says "felt", and is the same for all six
  V.felt = function (x, o, on, main) {
    var u = on.felt, s = this.cam.s, sole = A.turn(o.phi, o.J.sole), air = on.gone === undefined, px = this.X(o.x + sole[0] * B, 0), py = this.Y(o.y + sole[1] * B, 0), i, end = on.out < 0 ? 1 : 1 - smooth(on.out / 0.4), k = 1 - Math.exp(-u / 0.10), R = (1.1 + 1.9 * (1 - Math.exp(-u / 0.32))) * s, a = k * (0.26 + 0.42 * Math.exp(-u / 0.45)) * end * (air ? 0.7 : 1);
    var g = x.createRadialGradient(px, py - 0.5 * s, 0, px, py - 0.5 * s, R); g.addColorStop(0, rgba(main, a)); g.addColorStop(0.45, rgba(main, a * 0.55)); g.addColorStop(1, rgba(main, 0)); x.fillStyle = g; x.beginPath(); x.arc(px, py - 0.5 * s, R, 0, TAU); x.fill(); if (this.reduced) return;
    for (i = 0; i < 26; i++) { var life = lerp(0.55, 1.05, hash(i + 8100)); if (u > life) continue; var d = lerp(-1.15, 1.15, hash(i + 8200)), v = lerp(3.4, 7.4, hash(i + 8300)), e = (1 - Math.exp(-2.6 * u)) / 2.6; x.globalAlpha = clamp((1 - u / life) * 1.7, 0, 1) * end; x.fillStyle = i % 5 < 3 ? main : P.lit; x.beginPath(); x.arc(px + Math.sin(d) * v * e * s, py - (Math.cos(d) * v * e - 2.4 * u * u) * s, Math.max(1.1, lerp(0.05, 0.105, hash(i + 8400)) * s), 0, TAU); x.fill(); } x.globalAlpha = 1;
  };
  V.snowAir = function (x, t) { if (this.reduced) t = 3; var W = this.W, H = this.H, c = this.cam; x.fillStyle = 'rgb(' + P.flake + ')'; for (var i = 0, many = P.air || this.air.length; i < many; i++) { var f = this.air[i], z = f[2]; x.globalAlpha = 0.66 * z; x.beginPath(); x.arc(mod(f[0] * (W + 40) - c.x * this.PX * 0.30 * z + Math.sin(t * 0.7 + i) * 9, W + 40) - 20, mod(f[1] * H + t * 24 * z + c.y * this.PX * 0.30 * z, H), 1.6 * z, 0, TAU); x.fill(); } x.globalAlpha = 1; };

  /* ---------- the athlete: the start screen's skier, given a body that can turn over and round ---------- */
  V.shade = function (x, o) {      // the shadow on the snow: it comes up to meet the skis, and that is how you know when
    var s = this.cam.s, gx = o.com ? o.com[0] : o.x, up = o.com ? o.com[1] - (gx < 0.3 ? 0 : groundY(gx)) : 1, k = clamp(1 - (up - 1) / 13, 0.12, 1), g; if (o.phase === 'air' && gx < 0.6) return;
    if (o.phase === 'air') { gx += 0.05 * up * P.sunX; g = { x: gx, y: groundY(gx), a: hill.on(gx).a }; } else g = o.ground; x.save(); x.translate(this.X(g.x, -0.35), this.Y(g.y, -0.35)); x.rotate(-g.a); x.fillStyle = 'rgba(' + P.shadow + ',' + 0.46 * k * k + ')'; x.beginPath(); x.ellipse(0, 0, lerp(1.9, 1.05, k) * s, lerp(0.16, 0.13, k) * s + this.ky * 0.9 * s, 0, 0, TAU); x.fill(); x.restore();
  };
  var BIB = '#fff6e4'; function bib(c) { var v = parseInt(c.slice(1), 16); return (v >> 16) + (v >> 8 & 255) + (v & 255) > 690 ? '#3a6fb8' : BIB; }          // an athlete in cream wears a blue one
  V.athlete = function (x, o, who) {
    var self = this, S = B * this.cam.s, J = o.J, cf = Math.cos(o.phi), sf = Math.sin(o.phi), ct = Math.cos(o.tilt), st = Math.sin(o.tilt), cp = Math.cos(o.psi), sp = Math.sin(o.psi), body = P.figure, main = who.main, C = this.cam;
    var u = [-sf * ct, cf * ct, st], f0 = [cf, sf, 0], n = [-sf * st, cf * st, -ct], f = [f0[0] * cp + n[0] * sp, f0[1] * cp + n[1] * sp, n[2] * sp], r = [n[0] * cp - f0[0] * sp, n[1] * cp - f0[1] * sp, n[2] * cp];
    if (o.phase === 'out' && o.ground && o.psi && !o.stands) { var ax = [-Math.sin(o.ground.a), Math.cos(o.ground.a)], about = function (v) { var d = (v[0] * ax[0] + v[1] * ax[1]) * (1 - cp); return [v[0] * cp + ax[1] * v[2] * sp + ax[0] * d, v[1] * cp - ax[0] * v[2] * sp + ax[1] * d, v[2] * cp + (ax[0] * v[1] - ax[1] * v[0]) * sp]; }; u = about(u); f = about(f0); r = about(n); }          // on the snow they turn upon the snow, not about their own leaning back: the skis stay down
    // in the air the figure alone is seen from a little more above than the hill is, so that skis pointing at us are still skis; on the snow the two agree
    var more = o.phase === 'air' ? smooth(o.p / 0.10) * (1 - smooth((o.p - 0.74) / 0.2)) : 0, kx = lerp(this.kx, -0.26, more), ky = lerp(this.ky, 0.36, more), hx = this.X(o.x, 0), hy = this.Y(o.y, 0), pt = function (v) { var a = v[0] * f[0] + v[1] * u[0] + v[2] * r[0], b = v[0] * f[1] + v[1] * u[1] + v[2] * r[1], c = v[0] * f[2] + v[1] * u[2] + v[2] * r[2]; return [hx + (a + kx * c) * S, hy - (b + ky * c) * S, c]; };
    if (this.turned) { var T = this.face(u, f, r, o); u = T[0]; f = T[1]; r = T[2]; hx = T[3]; hy = T[4]; kx = ky = 0; }        // seen from another side (aerials-views.js)
    var parts = [], add = function (z, fn) { parts.push([z, fn]); }, mid = function (a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }, col = function (c) { x.fillStyle = x.strokeStyle = self.rim || self.flat || c; }, wide = Math.abs(sp);
    [0, 1].forEach(function (i) {
      var s = i ? 1 : -1, hip = pt([0, 0, s * 0.045]), kn = pt(J['knee' + i]), an = pt(J['ank' + i]), so = J['sole' + i], pc = Math.cos(J['pitch' + i]), ps = Math.sin(J['pitch' + i]), top = mid(hip, kn, 0.2), sh = pt(J['sh' + i]), el = pt(J['elb' + i]), ha = pt(J['hand' + i]);
      var ski = function (d, h, w) { return pt([so[0] + pc * d - ps * h, so[1] + ps * d + pc * h, so[2] + w]); }, zs = (kn[2] + an[2]) / 2;
      if (!o.lost) add(zs + 0.004, function () { // a ski: dark on top, bright underneath, so it flashes as it goes over
        var up = -ps * f[2] + pc * u[2], W = 0.030, L = [[-0.42, 0], [0.38, 0], [0.47, 0.018], [0.535, 0.066]], a = L.map(function (q) { return ski(q[0], q[1], -W); }), b = L.map(function (q) { return ski(q[0], q[1], W); }); col(up > 0.10 ? P.base : P.body); x.lineWidth = 0.026 * S; x.lineJoin = 'round'; x.beginPath(); a.concat(b.reverse()).forEach(function (q, i) { if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill(); x.stroke();
      });
      add(zs, function () { col(body); limb(x, an, 0.050 * S, ski(0.055, 0.014, 0), 0.040 * S); limb(x, an, 0.050 * S, ski(-0.03, 0.014, 0), 0.036 * S); limb(x, kn, 0.066 * S, an, 0.048 * S); limb(x, top, 0.077 * S, kn, 0.068 * S); if (o.stands && !self.rim && !self.flat) {          // on the podium the stripe lies on the seam, so that it stays where it is when they turn
          var seam = 1 - smooth((r[2] * s - 0.15) / 0.45), K = J['knee' + i], N = J['ank' + i]; if (seam > 0.02) { x.strokeStyle = main; x.lineWidth = 0.026 * S * seam; x.lineCap = x.lineJoin = 'round'; x.beginPath(); [[K[0] * 0.2, K[1] * 0.2, s * 0.082 + K[2] * 0.2], [K[0], K[1], K[2] + s * 0.040], [N[0], N[1], N[2] + s * 0.026]].forEach(function (q, n) { q = pt(q); if (n) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.stroke(); }
        } else if (!self.rim && !self.flat && r[2] * s < -0.25) { x.strokeStyle = main; x.lineWidth = 0.030 * S; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(top[0], top[1]); x.lineTo(kn[0], kn[1]); x.lineTo(an[0], an[1]); x.stroke(); } });
      add((sh[2] + ha[2]) / 2 + (ha[2] < 0 ? -0.05 : 0.05), function () { col(who.coat ? '#fdfefe' : main); limb(x, sh, 0.056 * S, el, 0.047 * S); limb(x, el, 0.047 * S, ha, 0.038 * S); col(body); limb(x, mid(el, ha, 0.86), 0.041 * S, mid(el, ha, 1.12), 0.043 * S); });
    });
    add(0, function () { // hips and jacket: two ribs of it, so it broadens when the chest turns to us
      var a = pt([0, 0, -0.035]), b = pt([0, 0, 0.035]), c = pt([0.005, J.sho[1], -0.062]), d = pt([0.005, J.sho[1], 0.062]); col(body); limb(x, a, 0.088 * S, mid(a, c, 0.5), 0.085 * S); limb(x, b, 0.088 * S, mid(b, d, 0.5), 0.085 * S); col(who.coat ? main : mix(main, body, 0.13)); var e = mid(a, c, 0.26), g = mid(b, d, 0.26), h = mid(a, c, 0.94), i = mid(b, d, 0.94); limb(x, e, 0.090 * S, h, 0.094 * S); limb(x, g, 0.090 * S, i, 0.094 * S); poly(x, [e, g, i, h]);
      if (self.rim || self.flat) return; var chest = f[2] < 0, k = Math.abs(f[2]), q = chest ? 0.078 : -0.078, F = function (list) { return list.map(function (v) { return pt([q * (v[2] || 1), v[1], v[0]]); }); };
      // a light bib in front, a dark back with a bright yoke: whichever side is toward us, turning from edge on (nothing) to square (all of it)
      if (k > 0.10) { x.lineJoin = 'round'; x.lineWidth = 0.030 * S; if (chest) { col(who.trim || bib(main)); x.beginPath(); F([[-0.078, 0.31], [0.078, 0.31], [0.085, 0.09], [-0.085, 0.09]]).forEach(function (p, n) { if (n) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.fill(); x.stroke(); if (who.tin) { var m = F([[0, 0.135]])[0], neck = F([[0, 0.30]])[0], lean = Math.atan2(neck[0] - m[0], m[1] - neck[1]), thin = Math.max(0.16, Math.sqrt(k)); x.strokeStyle = P.blue; x.lineWidth = 0.026 * S; x.lineCap = 'butt'; x.beginPath(); F([[-0.050, 0.325], [0, 0.175], [0.050, 0.325]]).forEach(function (p, n) { if (n) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke(); x.fillStyle = who.tin; x.beginPath(); x.ellipse(m[0], m[1], 0.074 * S * thin, 0.074 * S, lean, 0, TAU); x.fill(); x.strokeStyle = 'rgba(60,36,4,.35)'; x.lineWidth = Math.max(0.7, 0.012 * S); x.beginPath(); x.ellipse(m[0], m[1], 0.052 * S * thin, 0.052 * S, lean, 0, TAU); x.stroke(); } else { col(main); poly(x, F([[-0.045, 0.235], [0.045, 0.235], [0.045, 0.165], [-0.045, 0.165]])); } }
        else { col(body); x.beginPath(); F([[-0.088, 0.215], [0.088, 0.215], [0.082, 0.06], [-0.082, 0.06]]).forEach(function (p, n) { if (n) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.fill(); x.stroke(); } }
    });
    var hd = pt(J.head), top = pt([J.head[0] + Math.sin(J.tip), J.head[1] + Math.cos(J.tip), 0]), face = pt([J.head[0] + Math.cos(J.tip), J.head[1] - Math.sin(J.tip), 0]);
    add(-0.012 * (u[2] < 0 ? 1 : 1) + (hd[2] - 0) * 0.5, function () { // head, toque and pompom
      var nk = pt([0.004, J.sho[1] + 0.050, 0]), R = 0.084 * S, an = Math.atan2(top[1] - hd[1], top[0] - hd[0]) + Math.PI / 2, c = clamp(((face[0] - hd[0]) * Math.cos(an) + (face[1] - hd[1]) * Math.sin(an)) / S, -1, 1); col(body); limb(x, nk, 0.036 * S, hd, 0.042 * S); x.save(); x.translate(hd[0], hd[1]); x.rotate(an); x.beginPath(); x.ellipse(0, 0, R * 0.94, R * 1.06, 0, 0, TAU); x.fill();
      col(main); x.beginPath(); x.moveTo(R * 1.02, -R * 0.13 * c - R * 0.05); x.bezierCurveTo(R * 1.02, -R * (1.35 - 0.1 * c), R * (0.45 - 0.70 * c), -R * 1.62, -R * 0.30 * c, -R * 1.52); x.bezierCurveTo(-R * (0.45 + 0.70 * c), -R * 1.62, -R * 1.02, -R * (1.35 + 0.1 * c), -R * 1.02, R * 0.13 * c - R * 0.05); x.closePath(); x.fill();
      col(who.trim || CREAM); x.lineWidth = R * 0.34; x.lineCap = 'round'; x.beginPath(); x.moveTo(R * 0.98, -R * 0.12 * c - R * 0.04); x.lineTo(-R * 0.98, R * 0.12 * c - R * 0.04); x.stroke(); x.beginPath(); x.arc(-R * 0.66 * c, -R * (1.62 - 0.14 * Math.abs(c)), R * 0.38, 0, TAU); x.fill(); x.restore();
    });
    parts.sort(function (a, b) { return b[0] - a[0]; });
    // the floodlight first: the whole figure a hair up and to the left, in the light's own colour; then the athlete over it
    x.save(); x.translate(-Math.max(0.8, 0.020 * S) * (this.turned ? this.sunX : 1) * P.sunX, -Math.max(0.8, 0.018 * S)); this.rim = this.flat || P.rim; parts.forEach(function (p) { p[1](); }); this.rim = null; x.restore(); if (P.edge2 && !this.flat) { x.save(); x.translate(Math.max(0.9, 0.022 * S) * (this.turned ? this.sunX : 1) * P.sunX, Math.max(0.8, 0.018 * S)); this.rim = P.edge2; parts.forEach(function (p) { p[1](); }); this.rim = null; x.restore(); } parts.forEach(function (p) { p[1](); });
  };
  window.Venue = Venue;
})();
