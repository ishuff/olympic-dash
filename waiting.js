/* Olympics Dash, waiting for an event: everybody at the edge of the pool, at the top of the hill beside the gate, or on the near side of the basketball court, the moment before.
   The three places are the events' own pictures (diving-venue.js, aerials-venue.js, hoops-venue.js), used as they are; only the people, their names and where we stand are added here, on a canvas of its own
   over the one the races use, so the other four sports are not touched.
     Waiting.frame(world, dt, st)   draws if world is one of the three and says so; otherwise steps aside. st: { boats: [{ id, lane, name, own, main }], y0, y1 }, as the races have it
     Waiting.skin(world)            the colours of the words and buttons below
     Waiting.rest()                 gives the memory back
     Waiting.x0, lw, head, foot, bar   where the people are, their names go and the start bar lies, as in above.js */
(function () {
  'use strict';
  var Q = Scene.kit, lerp = Q.lerp, clamp = Q.clamp, smooth = Q.smooth, rgba = Q.rgba, hash = Q.hash, limb = Q.limb, TAU = Math.PI * 2, D = Math.PI / 180;
  // top: the deeper sky behind the heading. One for each hour, in the order of the skies
  var SKIN = { diving: [{ ink: 'light', panel: '#0e4a60', veil: 'rgba(8,40,54,.74)', top: '#2a527a' }, { ink: 'light', panel: '#22336a', veil: 'rgba(18,24,58,.74)', top: '#2a2458' }, { ink: 'light', panel: '#0e4a60', veil: 'rgba(8,40,54,.74)', top: '#1f5a88' }],
    aerials: [{ ink: 'light', panel: '#182350', veil: 'rgba(15,23,56,.74)', top: '#1a2657' }, { ink: 'light', panel: '#23536f', veil: 'rgba(16,48,70,.74)', top: '#23608f' }, { ink: 'light', panel: '#0d1c3c', veil: 'rgba(7,16,38,.74)', top: '#091431' }] };
  SKIN.basketball = [{ ink: 'light', panel: '#26404f', veil: 'rgba(20,38,50,.78)', top: '#2a527a' }, { ink: 'light', panel: '#252e5e', veil: 'rgba(18,24,58,.78)', top: '#2a2458' }, { ink: 'light', panel: '#26404f', veil: 'rgba(20,38,50,.78)', top: '#1f5a88' }];
  var W_ = { x0: 0, lw: 72, cy: 0, S: 60 }, c = null, v = null, at = '', sky = 0, folk = [], cam = null, t = 0, slow = 0.016, n = 0, cap = 2, sheet = null, glass = null, H0 = 0, still = false;

  /* ---------- the two places ---------- */
  var BIG = { diving: DiveJump.B / 2.05, aerials: AerialJump.B / 2.05, basketball: DiveJump.B / 2.05 }, Z = 9.46, LIP = 0.32, STEP = { diving: [0.86 * BIG.diving, 1.42 * BIG.diving], aerials: [1.0 * BIG.aerials, 1.5 * BIG.aerials], basketball: [0.94 * BIG.basketball, 1.5 * BIG.basketball] }, TALL = { diving: 2.28 * BIG.diving, aerials: 2.60 * BIG.aerials, basketball: 2.28 * BIG.basketball };       // metres: how far back from us the divers stand; the deck above the water; from one person to the next, at least and at most; how tall they are drawn, cap and all
  // (BIG: the events draw their athletes a little larger than life, and may change by how much; everything about the people here goes by that)
  var NEAR = 7.30, BRINK = 8.1, LEAN = 0.21, SLIDE = 0.104, CORNER = 1.66;        // the court (hoops-venue.js), in metres from the ring: how far on our side they stand, and where the floor ends; how much lower and further right the picture has something for every metre it is nearer; where the floor ends behind the basket
  var GATE, TOPY, HEAD = { '#e8623f': '#cfe3f7' };
  function ground(x) { return TOPY + Math.max(0, -34.8 - x) * 1.5 / 25.2; }         // the top of the run-up is level, and rises a very little behind
  function open(world, hour) {
    if (at === world && sky === hour) return; rest(); at = world; W_.hour = sky = hour; cam = null; folk = []; if (!c) { c = document.createElement('canvas'); c.id = 'waits'; c.setAttribute('aria-hidden', 'true'); var a = document.getElementById('above'); a.parentNode.insertBefore(c, a.nextSibling); } c.hidden = false; c.style.display = 'block';
    if (world === 'diving') {
      v = new DiveVenue(c, { reduced: still, hour: sky }); v.cap = cap; v.cheering = function () { return 0; }; v.judges = pool; v.shine = function (x, t) { DiveVenue.prototype.shine.call(this, x, t); mirror(this, x); }; v.coping = wall;
      var shades = v.shades; v.shades = function (x, L) { shades.call(this, x, L.filter(function (q) { return q[4] !== 10.4; })); };       // the judges have not come out yet, nor has their table
    } else if (world === 'basketball') { v = new HoopVenue(c, { reduced: still, hour: sky }); v.cap = cap; v.CAMS = Object.assign({}, v.CAMS, { wait: court }); }
    else { var g = AerialJump.hill.along(AerialJump.hill.gate); GATE = g.x; TOPY = g.y; v = new Venue(c, { reduced: still, hour: sky }); v.cap = cap; v.front = function () {}; v.woodsBehind = trees; v.hut = shelter; v.snowFront = brow; v.guests = hill; v.moon = 12; }
    H0 = v.H;
  }
  function rest() { v = null; at = ''; folk = []; sheet = glass = null; if (c) { c.width = c.height = 1; c.style.display = 'none'; } }
  W_.rest = rest; W_.venue = function (world, hour) { return v && at === world && sky === hour ? v : null; };          // the place as it is painted now, for the event that opens over it
  W_.skin = function (world, hour) { return SKIN[world] ? SKIN[world][(hour || 0) % 3] : null; };

  /* ---------- who is here ---------- */
  function gather(st, dt) {        // somebody new appears in a breath, and the others make room
    var first = !folk.length; folk.forEach(function (p) { p.here = false; });
    st.boats.forEach(function (b, i) { var p = folk.filter(function (q) { return q.id === b.id; })[0]; if (!p) folk.push(p = { id: b.id, a: first || still ? 1 : 0, i: i, since: t }); p.here = true; p.want = i; p.name = b.name; p.own = b.own; p.main = b.main; p.trim = HEAD[b.main]; });
    folk = folk.filter(function (p) { return p.here || p.a > 0.02 && !still; }); folk.forEach(function (p) { p.a = still ? 1 : clamp(p.a + dt * (p.here ? 0.9 : -1.6), 0, 1); p.i = still || first ? p.want : p.i + (p.want - p.i) * (1 - Math.exp(-dt * 3)); });
  }
  function place(p) { return cam.xa + p.i * cam.d; }

  /* ---------- where we stand ---------- */
  // the people are always whole, between the header (or their tags) and their names; when there are few of them we see more of the place they are in
  // LOBBY: they stand on the start bar. At the pool it is the wall under the edge; on the hill, the board that holds the snow at the top of the run
  function stand(st, dt) {
    var W = v.W, N = Math.max(1, st.boats.length), hoop = at === 'basketball', dive = at === 'diving', G = STEP[at], T = TALL[at], top = st.y0 + 10, room = Math.min(W, 760) - 112, high = st.y1 - st.y0, line = st.y1 - Above.LOW(high) - Above.HIGH, drop = dive ? LIP + (Z - 9) * v.home.k : hoop ? LEAN * (BRINK - NEAR) + 0.07 : 0.12, want, k, d, far, s;
    s = Math.min(W / 8.8 / BIG[at], room / Math.max((N - 1) * G[0], 0.1), 72 / BIG[at]); if (!dive && !hoop) T += ground(GATE - 0.5 - (N - 1) * clamp(room / Math.max(N - 1, 1) / s, G[0], G[1])) - TOPY; s = Math.max(12, Math.min(s, (line - top) / (T + drop)));
    d = N < 2 ? G[1] : clamp(room / (N - 1) / s, G[0], Math.max(G[1], 33 / s)); far = (N - 1) * d; var q = clamp(far * s / room, 0, 1);
    want = dive ? { xa: Math.max(1.35, 0.35 + far / 2) - far / 2, mid: lerp(0.68, 0.5, q) } : hoop ? { xa: 0, mid: W > 700 ? 0.5 : lerp(0.40, 0.5, q) } : { xa: GATE - 0.5 - far, mid: 0 }; if (dive && W > 700) want.mid = 0.5; want.s = s; want.y = line - drop * s; want.d = d; want.x = want.xa + far / 2; if (!dive && !hoop) want.mid = (Math.max(Math.min(0.80 * W, 0.5 * W + 330), 56 + (far + 0.5) * s) - (0.5 + far / 2) * s) / W;
    if (!cam || still || cam.W !== W) cam = want; else { k = 1 - Math.exp(-dt * 2.6); ['x', 'mid', 's', 'y', 'xa', 'd'].forEach(function (f) { cam[f] += (want[f] - cam[f]) * k; }); } cam.W = W;
    s = cam.s; W_.lw = cam.d * s; W_.x0 = W * cam.mid - (cam.x - cam.xa) * s - W_.lw / 2; W_.head = cam.y - T * s; W_.bar = [0, cam.y + drop * s, dive || hoop ? W : W * cam.mid + (0.5 + (cam.xa + (N - 1) * cam.d - cam.x)) * s, Above.HIGH]; W_.foot = W_.bar[1] + Above.HIGH + 8; W_.state = st.bar;
  }

  /* ---------- at the pool ---------- */
  function wall(x) {                 // the words stand in what is seen of it, right of the corner
    var B = W_.bar; x.save(); this.inPool(x); if (W_.state) { Above.bar(x, B, W_.state, '#14313a'); x.fillStyle = 'rgba(10,40,52,.35)'; x.fillRect(0, B[1] + B[3], B[2], 4); var E = this.edge(); B[0] = clamp(lerp(E[1][0], E[0][0], (B[1] + B[3] / 2 - E[1][1]) / Math.max(1, E[0][1] - E[1][1])), 0, B[2] / 2); B[2] -= B[0]; } x.restore(); DiveVenue.prototype.coping.call(this, x); }
  function breath(p, slow) { return still ? 0 : Math.sin(t * (slow || 1.25) + hash(p.id.length + p.want * 7) * 6); }
  function now(p, every, long) { if (still) return 0; var u = (t + p.want * every / 8 * 3 % every) % every; return smooth(u / (long * 0.4)) * (1 - smooth((u - long * 0.6) / (long * 0.4))); }        // now and then, and not all at once
  function diver(p) {
    var A = DiveJump, P = A.POSE, k = now(p, 15, 4.4), b = breath(p), pose = A.mix(P.stand, P.breath, 0.10 + 0.05 * b + 0.75 * k), N, x = place(p), side = clamp((cam.x - x) * 5, -13, 13);
    pose.toe = 0; pose.a0 = Math.max(pose.a0, 11 + b * 0.8); pose.a1 = Math.max(pose.a1, 11 + b * 0.8); pose.k0 = pose.k1 = 9; pose.ab = 3.2; pose.hd = -3 + 11 * now(p, 23, 5); N = A.joints(pose);
    return { x: x + Z * v.pr.r[2], y: LIP + Z * v.pr.u[2] - Math.min(N.toe0[1], N.toe1[1], N.ank0[1], N.ank1[1]) * A.B + 0.05, z: Z, phi: 0, psi: (90 - side) * D, tilt: 0, pose: pose, J: N, phase: 'wait' };
  }
  function pool(x) { var s = v.eye.s; folk.forEach(function (p) { var q = v.at3(place(p), LIP, Z); x.fillStyle = 'rgba(' + v.P.shadow + ',' + 0.24 * p.a + ')'; Q.poly(x, [[q[0] - 0.14 * s, q[1]], [q[0] + 0.14 * s, q[1]], [q[0] - 0.75 * s, q[1] - 0.17 * s], [q[0] - 1.0 * s, q[1] - 0.17 * s]]); }); folk.forEach(function (p) { veil(x, p, function (y) { v.athlete(y, diver(p), p); }); }); }       // the low sun is behind them, on the right
  // the row of them again in the still water: drawn whole on a sheet of its own first, then laid on in narrow bands that sway a little, more the deeper they lie
  function mirror(v, x) {
    var d = v.dpr, W = v.W, y0 = v.edge()[1][1] + Above.HIGH, s = v.eye.s, h = Math.min(v.H - y0, 2.5 * s), w = Math.ceil(W * d), g = Math.ceil(h * d), q, i, u; if (h < 4 || !folk.length) return; glass = glass || document.createElement('canvas');
    if (glass.width !== w || glass.height < g) { glass.width = w; glass.height = g; glass.left = 0; }
    if (glass.y0 !== y0 || !(glass.left-- > 0)) { glass.y0 = y0; glass.left = 2; q = glass.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, glass.height); q.setTransform(d, 0, 0, d, 0, -y0 * d); folk.forEach(function (p) { var o = diver(p); q.save(); q.globalAlpha = p.a; q.translate(0, -2 * o.z * v.pr.u[2] * s); v.athlete(q, o, p, true); q.restore(); }); }
    x.save(); for (i = 0; i < g; i += 3) { u = i / g; x.globalAlpha = 0.66 * (1 - 0.55 * u); x.drawImage(glass, 0, i, w, Math.min(3, g - i), Math.sin(i / d * 0.19 - (still ? 0 : t) * 1.5) * (0.3 + 1.6 * u) * s / 46, y0 + i / d, w / d, Math.min(3, g - i) / d); } x.restore();
  }

  /* ---------- on the court ----------
     Seen as in the three-pointers, from the side: they stand on our side of it, before the basket, the stand and the city. The start bar is the face of the floor, under its near edge, and the corner of the floor lies in the corner of the picture */
  function court(v) { var s = cam.s, W = v.W; return { par: true, r: [SLIDE, 0, 1], u: [-LEAN, 1, 0], d: [-1, 0, 0], s: s, cx: W - (SLIDE * BRINK + CORNER) * s + 5, gy: cam.y - LEAN * NEAR * s, low: [0.35, 0.95], seats: clamp(0.36 * s, 12 * v.u, 21 * v.u), sun: [0.30, 0.69] }; }
  function across(p) { var s = cam.s, W = v.W; return (W * cam.mid + (place(p) - cam.x) * s - v.C.cx) / s - SLIDE * NEAR; }        // where they stand along the court: under their names
  function player(p) {              // every other one has a ball, held at the side, where it can be told from any suit
    var P = HoopShot.POSE, k = now(p, 15, 4.4), b = breath(p), has = p.want % 2 === 0, pose = HoopShot.mixed(P.easy, P.dip, 0.05 + 0.03 * b), z = across(p), side = clamp((cam.x - place(p)) * 5, -13, 13), o;
    pose.hd = -2 + 9 * now(p, 23, 5); if (has) { pose.a1 = 27 + b; pose.k1 = 30; pose.e1 = 10; } else { pose.a0 += 4 * k; pose.a1 += 4 * k; } o = { x: NEAR, z: z, y: HoopShot.legs(pose), turn: side, phi: 0, psi: 0, pose: pose, hand: has ? 0 : null }; return o;
  }
  function courtside(x) {
    v.stand_('wait'); v.reader = false; v.place_(x, still ? 0 : t); x.fillStyle = SKIN.basketball[sky].panel; x.fillRect(0, W_.bar[1], v.W, v.H - W_.bar[1] + 1); if (W_.state) { x.fillStyle = 'rgba(16,26,44,.30)'; x.fillRect(0, W_.bar[1] + W_.bar[3], W_.bar[2], 5); Above.bar(x, W_.bar, W_.state, '#1c2c3a'); }
    var L = folk.map(function (p) { return { p: p, o: player(p) }; }); v.onFloor(x, function (y) { L.forEach(function (q) { v.player(y, q.o, { main: q.p.main, sport: true }); if (q.o.hand !== null) v.ball(y, v.inHand(q.o), 0); }); }); v.hoop(x, {});
    L.forEach(function (q) { veil(x, q.p, function (y) { v.player(y, q.o, { main: q.p.main, sport: true }); if (q.o.hand !== null) v.ball(y, v.inHand(q.o), 0); }); });
  }

  /* ---------- at the top of the hill ---------- */
  function trees(x) {               // the wood stands back here, so that the valley and the mountains are open
    var s = v.cam.s; [[-14.6, 7.2, 1], [-12.9, 5.4, 3], [-11.4, 8.0, 0], [-9.9, 6.0, 2], [-8.2, 4.4, 4], [5.6, 4.6, 1], [8.4, 6.0, 3]].forEach(function (f) { var T = v.trees[f[2]], h = f[1] * s, q = h / T.h, wx = GATE + f[0], X = v.X(wx, 12); x.drawImage(T, X - T.w * q / 2, v.Y(wx > GATE ? AerialJump.hill.before(wx).y : ground(wx), 12) - h + 0.35 * s, T.w * q, T.h * q); });
  }
  function brow(x) { var z = -6.5; x.fillStyle = Venue.P.lit2; Q.poly(x, [[v.X(-60, z), v.Y(TOPY + 1.5, z)], [v.X(-34.8, z), v.Y(TOPY, z)], [v.X(-34.8, z), v.Y(TOPY, z) + 2], [v.X(-60, z), v.Y(TOPY, z) + 2]]); Venue.prototype.snowFront.call(this, x); }        // the event never looks this far left, where the near edge of the snow is level and the snow is not
  function shelter(x) { var y = v.Y(TOPY, 5), s = v.cam.s; x.save(); x.translate(Math.min(0, v.W * 0.08 - v.X(GATE - 3.6, 5)), y); x.scale(1, 0.86); x.translate(0, -y); Venue.prototype.hut.call(v, x); x.restore(); }          // a little lower than it is, and to the left, so that the mountain stands clear
  function skier(p) {
    var A = AerialJump, air = breath(p, 1.1), k = now(p, 19, 4), x = place(p), pose = A.mix(A.POSE.shrug, A.POSE.shrug, 0); pose.hf0 = 3; pose.hf1 = 3; pose.kf0 = pose.kf1 = 5; pose.lean = 0; pose.ab = 4;
    pose.e0 = 4; pose.a0 = 17 + air; pose.k0 = 14; pose.e1 = 26; pose.a1 = 44 + air * 0.6; pose.k1 = 58; pose.hd = -2 + 8 * now(p, 29, 5); var o = A.still(x, ground(x), pose, 84 - 24 * k); o.lost = true; return o;
  }
  function board(x) {               // snow leans over it here and there, and its far end is the gate, where the hill goes down
    var B = W_.bar, r = B[2], y = B[1], b = y + B[3], k; if (!W_.state) return; x.fillStyle = 'rgba(' + Venue.P.shadow + ',.34)'; Q.poly(x, [[r, y + 6], [r + 34, b + 2], [r, b + 2]]); Above.bar(x, [-9, y, r + 9, B[3]], W_.state, '#17173a');
    x.fillStyle = Venue.P.lit; x.beginPath(); x.moveTo(-9, y - 7); x.lineTo(r + 3, y - 7); x.quadraticCurveTo(r + 6, y + 3, r - 8, y + 4); [[0.80, 1], [0.62, 8], [0.40, 1], [0.20, 6], [-0.1, 2]].forEach(function (q) { k = r * q[0]; x.quadraticCurveTo(k + r * 0.10, y + q[1], k, y + (q[1] > 4 ? 4 : 2)); }); x.lineTo(-9, y - 7); x.fill();
  }
  function hill(x) {
    board(x);
    var s = v.cam.s * BIG.aerials; folk.forEach(function (p) { var wx = place(p), X = v.X(wx, 0), Y = v.Y(ground(wx), 0); x.fillStyle = 'rgba(' + Venue.P.shadow + ',' + 0.30 * p.a + ')'; x.beginPath(); x.ellipse(X + 0.34 * s * Venue.P.sunX, Y + 0.05 * s, 0.62 * s, 0.10 * s, 0, 0, TAU); x.fill(); });
    folk.forEach(function (p) { veil(x, p, function (y) { var o = skier(p); skis(y, p, s); v.athlete(y, o, p); }); steam(x, p, s); });
  }
  function skis(x, p, s) {          // stood in the snow beside them, bases to us
    var wx = place(p) + 0.43 * BIG.aerials, X = v.X(wx, 0), Y = v.Y(ground(wx), 0) + 0.02 * s, k; [[-0.075, -0.035], [0.06, 0.03]].forEach(function (q, i) {
      var a = X + q[0] * s, b = X + q[1] * s, h = 1.72 * s, w = 0.052 * s; for (k = 0; k < 2; k++) { x.strokeStyle = k ? i ? '#ffc861' : '#eeb04e' : Venue.P.body; x.lineWidth = k ? 2 * w * 0.70 : 2 * w; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, Y); x.lineTo(b, Y - h); x.quadraticCurveTo(b + (i ? 0.01 : -0.01) * s, Y - h - 0.10 * s, b + (i ? 0.07 : -0.07) * s, Y - h - 0.14 * s); x.stroke(); }
    });
    x.fillStyle = Venue.P.lit; x.beginPath(); x.ellipse(X, Y + 0.02 * s, 0.17 * s, 0.05 * s, 0, 0, TAU); x.fill();
  }
  function steam(x, p, s) { if (still) return; var e = 4.6, u = ((t + hash(p.want + 40) * e) % e) / 1.9; if (u > 1) return; var X = v.X(place(p), 0), Y = v.Y(ground(place(p)), 0) - 1.60 * s, r = lerp(0.09, 0.34, u) * s; x.globalAlpha = 0.42 * p.a * Math.sin(Math.PI * Math.sqrt(u)); x.drawImage(v.puff, X + lerp(0.05, 0.42, u) * s - r, Y - 0.10 * u * s - r, r * 2, r * 2); x.globalAlpha = 1; }

  /* ---------- both ---------- */
  function veil(x, p, draw) {       // somebody arriving is drawn whole on a sheet first, so that no limb shows through another
    if (p.a > 0.98) { draw(x); return; } var d = v.dpr; sheet = sheet || document.createElement('canvas'); if (sheet.width !== c.width || sheet.height !== Math.ceil(v.H * d)) { sheet.width = c.width; sheet.height = Math.ceil(v.H * d); }
    var q = sheet.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, sheet.width, sheet.height); q.setTransform(d, 0, 0, d, 0, 0); draw(q); x.save(); x.globalAlpha = smooth(p.a); x.drawImage(sheet, 0, 0, sheet.width / d, sheet.height / d); x.restore();
  }
  W_.frame = function (world, dt, st) {
    if (!SKIN[world]) { if (v) rest(); return false; } still = !!st.still; open(world, (st.sky || 0) % 3); var x, b, g, k, look = SKIN[world][sky], P = look.panel;
    b = c.getBoundingClientRect(); if (b.width !== v.W || b.height !== H0) { v.W = 0; v.resize(); H0 = v.H; cam = null; } if (!v.W) return true;
    if (n++ > 40 && dt < 0.2) { slow = slow * 0.97 + dt * 0.03; if (n % 90 === 0 && slow > 0.026 && cap > 1.25) { cap = v.cap -= 0.5; slow = 0.016; v.W = 0; v.H = H0; v.resize(); H0 = v.H; } }
    dt = Math.min(dt, 0.05); if (!still) t += dt; v.H = st.y1; gather(st, dt); stand(st, dt);
    x = v.x;          // the picture ends where the words begin
    if (world === 'diving') { k = v.home.k; var e = { view: 'live', s: cam.s }; e.x = cam.x + Z * 0.32 * k + (0.5 - cam.mid) * v.W / cam.s; e.y = LIP + Z * k + (cam.y - v.H / 2) / cam.s; v.draw(t, null, e, true); }
    else if (world === 'basketball') { v.begin(); courtside(x); }
    else v.draw(t, null, { x: cam.x + (0.5 - cam.mid) * v.W / cam.s, y: TOPY + (cam.y - v.H / 2) / cam.s, s: cam.s }, true);
    k = look.top; g = x.createLinearGradient(0, 0, 0, st.y0 + 56); g.addColorStop(0, rgba(k, 0.94)); g.addColorStop(0.45, rgba(k, 0.84)); g.addColorStop(1, rgba(k, 0)); x.fillStyle = g; x.fillRect(0, 0, v.W, st.y0 + 56);        // deeper at the top, for the heading and the two buttons
    k = W_.bar[1] + W_.bar[3] + (world === 'diving' ? 4 : 0); g = x.createLinearGradient(0, k, 0, k + 172); b = world === 'diving' ? 0.72 : sky === 1 ? 0.80 : 0.42; g.addColorStop(0, rgba(P, world === 'diving' ? b : 0)); g.addColorStop(0.05, rgba(P, b)); g.addColorStop(0.76, rgba(P, b)); g.addColorStop(1, rgba(P, 0)); x.save(); if (world === 'diving') v.inPool(x); x.fillStyle = g; x.fillRect(0, k, v.W, 172); x.restore();        // the shade under the bar, where the names, and for a moment the key to the signs, are read
    k = world === 'diving' ? 58 : 40; g = x.createLinearGradient(0, st.y1 - k, 0, st.y1); g.addColorStop(0, rgba(P, 0)); g.addColorStop(1, P); x.fillStyle = g; x.fillRect(0, st.y1 - k, v.W, k + 1); x.fillStyle = P; x.fillRect(0, st.y1, v.W, H0 - st.y1 + 1); return true;
  };
  window.Waiting = W_;
})();
