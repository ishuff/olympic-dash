/* The journey between two sports: one side view, unbroken, from the last sport's land to the next one's, and the arrival. Drawn on the game's own canvas; no image files.
     var r = new Ride(canvas, { from: 'diving', to: 'aerials', people: [{ main: '#e8623f' }, ...], sports: ['summer', 'diving', 'aerials', 'winter'], next: 2, hours: [2, 0], reduced: false });
     r.draw(t)      t: seconds since it began. The picture depends on t and on nothing else: stop giving it new seconds and it stands; go on and it goes on.
     { later: true } in the options: it is not made at once but in pieces. r.more() in every frame makes the next few (some thousandths of a second) and answers true when all is there; r.ready says the same.
                    r.finish(): time is up, make what is still missing now. Only the warming is left out. The pictures are the same whichever way it was made
     r.v.gy         for rowing and skiing: where the water or the snow is, in pixels from the top
     r.v.seed       for rowing and skiing: the cast of the land the ride has taken. The game may take any other: the plain colour lies between
     r.plain        for rowing, skiing and biathlon: the game's plain colour at this place and hour, in which the ride ends. For the pool and the hill: nothing
     { second: [{ main }, ...], say: ['Second Bus', 'Yeahhh'], hold: Ride.SAY.hold } in the options (Fantasy mode, together.js): a second van drives behind the first, with these people in it, and both are drawn smaller so that both are seen.
                    In the postcard, after the title, the second van says the two things, at the beats in SAY, in letters that then dive out of the picture. Without second there is one van, and nothing in the picture is different from before
     r.leave(t)     somebody tapped, anywhere on the picture and at any moment: from t on it goes the way the ride itself ends, into the game's first picture (the pool, the hill) or into the plain colour. It answers true the first time, and tells the outside once: o.left(t, ends)
     r.t            the second of the last picture. The game's own clock goes on from it (it is t, except with reduced motion)
     r.ends         when it is over, in the same seconds; after leave it is sooner. r.stop: the van stands. r.step: the cut begins.
   The score, in heartbeats (half a stroke of the first page's oars, Scene.STROKE / 2 = 1.39 s):
     from 0 the ride: one place left, one thing close by, one place reached; the light changes evenly. It lasts r.beats heartbeats; in the last one and a half the van slows
     then the wheels stand. In the half beat before, the title and the white edge come in together, and the line goes: the picture is a postcard
     for HOLD beats the postcard stands, and we move in, so slowly that it is felt more than seen. The edge does not move
     then the change. The pool and the hill: a soft cut, a third of a second: the edge, the road, the van and the title go together, and the game's own first picture, which has stood behind them, is alone and full
       The courses (rowing, skiing, biathlon): the game's first picture is another view of the place, and two views are never laid over each other. So the whole postcard goes into the game's plain colour, as the game itself changes from one picture to another; the ride ends when it is full, and the game lifts it
     reduced: no ride at all. The arrival, standing still, as the postcard, as long as it stands in the ride.
   What goes by is not drawn again here: the lake is Scene's (art.js), the pool and the city are DiveVenue's (diving-venue.js), the hill is Venue's (aerials-venue.js), the court is HoopVenue's (hoops-venue.js). New are only what is near: the verge, the road, the van, the houses, the bridge, and the line.
   D is the way still to go and s the way gone, in pixels of the road. The land we come to stands where it will stand at the end, plus D times its own pace. So the last picture is certain, whatever happens before it.
   The hour: h goes from 0, the last sport's, to 1, the next one's, while we drive. Sky, water and ground mix the two; what was painted once is painted in both and laid over itself. */
(function () {
  'use strict';
  var Q = Scene.kit, S = Scene.prototype, DV = DiveVenue.prototype, AV = Venue.prototype, lerp = Q.lerp, clamp = Q.clamp, mod = Q.mod, hash = Q.hash, rng = Q.rng, rgba = Q.rgba, limb = Q.limb, smooth = Q.smooth, tile = Q.tile, poly = Q.poly, mix = Van.mix, CREAM = Q.CREAM, RED = Q.RED, TAU = Math.PI * 2, H1 = Scene.STROKE / 2;
  /* The venues. name: the title. land: whose land it stands in, if it has none of its own. season: toques for the winter, ball caps for every other. cap: the first van's. load: what lies on the roof, a name from Vans.LOADS; without it, or with a name nobody knows, the rack stays empty */
  var VENUE = {
    summer: { name: 'ROWING', season: 'summer', cap: 0, load: 'oars' },
    winter: { name: 'SKIING', season: 'winter', cap: 1, load: 'skis' },
    biathlon: { name: 'BIATHLON', season: 'winter', cap: 1, land: 'winter', load: 'skis' },
    aerials: { name: 'AERIALS', season: 'winter', cap: 2, load: 'skis' },
    diving: { name: 'DIVING', season: 'summer', cap: 3 },
    basketball: { name: 'BASKETBALL', season: 'summer', cap: 0 }
  };
  function land_(to) { return (VENUE[to] || {}).land || to; }
  function name_(to) { return (VENUE[to] || {}).name || String(to).toUpperCase(); }
  var EDGE = 0.585, SLANT = 1.34, HIGH = 330, CROP = 470, OUT = 0.34, PLACE = { high: 0.296, middle: 0.535 }, BACK = 0.965, NEAR = 0.040, WORD = 0.016;
  // DARK: the game's plain colour, how long it takes to come down (its #fade in style.css), and with reduced motion. IN: how many metres the camera goes forward at a course, so that the road there grows as it does at the pool. REST: how much of the postcard's time the slow move takes there; then all is still
  var DARK = { go: 0.28, calm: 0.20 }, IN = 300 / 34 * (1 - 1 / (1 + NEAR)), REST = 0.75;
  /* THE TWO SETTINGS. Everything else follows from them.
     PACE: how fast the road goes by, in pixels a second on a phone 390 wide. The calm of the first page: there the water beside the boat passes at 27, and a road as near to us as this one would at about 36. One step slower than 88 is 67.
     HOLD: for how many heartbeats the postcard stands. */
  var PACE = 88, HOLD = 4;
  // SAY: when the second van says each of the two, and when the letters begin to dive, in heartbeats after the title is there; and for how long the postcard stands then. LONG: a van from end to end; GAP: between the two, in metres
  var LEG = 62;
  var SAY = { at: [0.75, 2], dive: 3.25, hold: 5 }, LONG = 5.9, GAP = 1.5;
  // reach: about how much road a ride needs, in the same pixels; from that and the pace come its heartbeats, always whole ones. way: how much of it goes by after the last seam between two lands has reached the left edge
  // light: the hour has come after this part of the ride (to the snow a little before we stop, so that the bridge has the dusk). beats: a ride within one land, only the last of the road
  var PLAN = { 'summer diving': { reach: 519, way: 98 }, 'diving aerials': { reach: 642, way: 96, light: 0.84 } }, ALONE = { beats: 3, way: 0 }, BRAKE = 1.5, MAT = 10, PAPER = '#fbf7ef', LAKE = 0.55;
  // which hour of the summer goes with an hour of the hill, for what stands between the two
  var SUMMER = { sunrise: 0, noon: 2, dusk: 1, evening: 1, morning: 2, aurora: 1, alpenglow: 0 };
  function ease(t) { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); }
  // the way of a boat in one stroke, 0 to 1: two fifths push, three fifths glide
  function boat(c) { c = clamp(c, 0, 1); if (c < 0.4) { var u = c / 0.4; return 0.8 * (u * u * u - u * u * u * u / 2); } u = 1 - (c - 0.4) / 0.6; return 1 - 0.6 * u * u; }
  function vgrad(x, y0, y1, L) { var g = x.createLinearGradient(0, y0, 0, y1); L.forEach(function (q) { g.addColorStop(q[0], q[1]); }); return g; }
  function trio(a, b, t) { a = a.split(','); b = b.split(','); return a.map(function (v, i) { return Math.round(lerp(+v, +b[i], t)); }).join(','); }
  function many(a, b, t) { return a.map(function (c, i) { return mix(c, b[i], t); }); }

  // one manner of speaking for the colours of all the worlds
  function plain(P) { var A = P.sky.length > 4; return { id: P.id, sky: A ? [P.sky[0], P.sky[1], P.sky[3], P.sky[4]] : P.sky, far: P.far, mid: P.mid, hill: P.hill, near: P.near, haze: P.haze, tree: P.tree, snowOn: P.snowOn, sun: P.sun && P.sun.charAt ? P.sun : P.moon || '#fffbe8', ground: P.ground || [P.lit2, P.cut[1], P.cut[2], P.cut[4]], shadow: P.shadow, body: P.body, figure: P.figure, flake: P.flake, glow: P.glow, sunAt: P.sunAt || [0.6, 0.7], lamp: P.id === 'evening' || P.id === 'dusk' || P.night ? 1 : 0 }; }
  function between(A, B, t) { if (A === B || t <= 0) return A; if (t >= 1) return B; var e = { id: t < 0.5 ? A.id : B.id, lamp: lerp(A.lamp, B.lamp, t), sunAt: [lerp(A.sunAt[0], B.sunAt[0], t), lerp(A.sunAt[1], B.sunAt[1], t)] }; ['sky', 'far', 'mid', 'ground'].forEach(function (k) { e[k] = many(A[k], B[k], t); }); ['hill', 'near', 'haze', 'tree', 'snowOn', 'sun', 'body', 'figure'].forEach(function (k) { e[k] = mix(A[k], B[k], t); }); ['shadow', 'flake', 'glow'].forEach(function (k) { e[k] = trio(A[k], B[k], t); }); return e; }
  // two paintings of one thing at two hours, and the one between them
  function Two(A, B) { this.A = A; this.B = B; this.at = -1; if (B) { this.c = document.createElement('canvas'); this.c.width = A.width; this.c.height = A.height; for (var n in A) if (Object.prototype.hasOwnProperty.call(A, n)) this.c[n] = A[n]; } }
  Two.prototype.get = function (q) { q = Math.round(q * 96) / 96; if (!this.B || q <= 0) return this.A; if (q >= 1) return this.B; if (q === this.at) return this.c;          /* in 96 steps, so that a second always gives the same picture */ var x = this.c.getContext('2d'); this.at = q; x.globalCompositeOperation = 'copy'; x.globalAlpha = 1; x.drawImage(this.A, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = q; x.drawImage(this.B, 0, 0); return this.c; };
  function crop(T, from, w) { return tile(w, T.h, T.width / T.w, function (x) { x.drawImage(T, -from, 0, T.w, T.h); }); }

  var GROUND = { summer: [0.60, 0.60, 0.60], winter: [0.62, 0.62, 0.62], biathlon: [0.62, 0.62, 0.62] };          // for each hour, so that no sun touches the title
  function scale(W, H) { return clamp(Math.min(W / 390, H / 700), 0.5, 1.8); }
  // the foot of the title, the same for all the sports: in the open sky, and on a short screen higher, so that it stays clear of the flag on the diving tower (which is 16.7 m above the water, 13.64 pixels a metre at this distance)
  function foot(W, H) { var k = scale(W, H); return Math.min(H * PLACE.high, H * (EDGE + (W > H ? 0.11 : 0)) - (16.7 * 13.64 + 9) * k); }
  // where the water or the snow is, for the lake and the track: the peaks stay below the title, and the boat and the skis above the roof of the van
  function ground(world, hour, W, H) { return Math.min(Math.max(H * GROUND[land_(world)][mod(hour || 0, 3)], foot(W, H) + (land_(world) === 'winter' ? 214 : 228)), H - 236 * scale(W, H)); }
  // Which way the land is cast. It was chosen so that the geese of the game stay away from the title; since the plain colour lies between the ride and the game nothing depends on it any more, but these mountains are known by now
  function away(seed, W) { for (var n = seed || 7, i = 0, a; i < 200; i++, n++) { a = mod(n * 131, W + 600); if (a > W + 170 && a + 15 * 13 < W + 670) return n; } return seed || 7; }
  // The land of the rowing, the skiing and the biathlon: the game's own scene with a course set back in it (courses.js). It is drawn in one way only, from the road; the game's own nearer view is the game's to draw
  function Land(canvas, world, o) { var S0 = this.scene = new Scene(canvas, { reduced: o.reduced }); this.seed = away(o.seed, S0.W); S0.setWorld(land_(world), o.hour, this.seed); this.range = world === 'biathlon';
     this.c = canvas; this.x = S0.x; this.W = S0.W; this.H = S0.H; this.dpr = S0.dpr; this.P = S0.pal; this.snow = land_(world) !== 'summer'; this.gy = ground(world, o.hour, this.W, this.H); this.hor = this.snow ? this.gy + 6 : this.gy - 46; }
  Land.prototype.wear = function () { return this.P; };
  Land.prototype.empty = function () { return { x: 0, y: 0, s: 1 }; };
  // t: seconds; eye.D: how far there is still to go; eye.near: how many metres we have gone forward; eye.stroke: where the boats and the skis are
  Land.prototype.draw = function (t, who, eye) {
    var S0 = this.scene, D = eye.D || 0; S0.x = this.x; S0.t = this.now === undefined ? t : this.now; S0.cam = -D * LAKE; S0.phase = 0; S0.parts = []; S0.trail = []; S0.dipAt = null; S0.vel = 0; S0.setGround(this.gy, true);
    Course.draw(S0, { W: this.W, H: this.H, k: this.k, hor: this.hor, road: this.road, t: S0.t, D: D, near: eye.near || 0, stroke: eye.stroke || 0, range: this.range });
  };
  Ride.Land = Land;
  // The court of the basketball, by its own hand (hoops-venue.js), seen as in the three-pointers: from the side, with the basket on the right. The road runs along its near line. The stand and the city pass at their own pace, because its camera does that by itself.
  // cut: the ride is over, and what shows through is the first picture of the game, which stands behind the foul line
  var COURT = 0.62;
  function Court(canvas, o) { var g = this.g = new HoopVenue(canvas, o); this.c = canvas; this.x = g.x; this.W = g.W; this.H = g.H; this.dpr = g.dpr; this.P = g.P; this.hor = g.H * 0.56; this.cut = false; }
  Court.prototype.wear = function () { this.g.wear(); return this.P; };
  Court.prototype.empty = function () { return { x: 0, y: 0, s: 1, still: true }; };
  Court.prototype.draw = function (t, who, eye) {
    var g = this.g, x, none = function () { }; if (this.cut) { g.empty(t, 'foul'); return; } x = g.begin(); g.stand_('three'); g.C.cx += (eye.D || 0) * COURT - (this.W < this.H ? 0.10 * this.W : 0); g.reader = false; g.place_(x, t); g.onFloor(x, none); g.hoop(x, {});
  };
  function Ride(canvas, o) {
    var self = this, plan = PLAN[o.from + ' ' + o.to], pace = o.pace || PACE, v, k; if (!plan) { plan = ALONE; o = Object.assign({}, o, { from: 'none' }); }          /* a journey nobody has drawn yet: only the last of the road, in the land we come to */ this.o = o; this.from = o.from; this.to = o.to; this.venue = VENUE[o.to] || {}; 
    v = this.v = o.to === 'aerials' ? new Venue(canvas, { hour: o.hours[1], reduced: o.reduced }) : o.to === 'diving' ? new DiveVenue(canvas, { hour: o.hours[1], reduced: o.reduced }) : o.to === 'basketball' ? new Court(canvas, { hour: o.hours[1], reduced: o.reduced }) : new Land(canvas, o.to, { hour: o.hours[1], reduced: o.reduced, seed: o.seed }); this.snowy = o.to === 'aerials' || !!v.snow; this.x = v.x; this.W = v.W; this.H = v.H; this.d = v.dpr; k = this.k = scale(this.W, this.H);
    this.road = this.H - 106 * k; this.lip = this.H - 147 * k; this.foot = this.H - (this.W < this.H && this.W < 500 ? 76 : 64) * k;          /* on a phone the white edge is wider below */ this.cx = this.W * (o.to === 'aerials' && this.W > this.H ? 0.27 : 0.475) + (v.scene && v.snow ? stand_(o).van * k : 0);          /* on a wide screen the jump stands in the middle: the van stops before it */
     v.k = k; v.road = this.road; this.van = o.van || window.Vans && Vans.E || Van; this.s = (this.van.size || 42) * k; this.duo = o.second && o.second.length ? 1 : 0;
    if (this.duo) { var room = this.W - 2 * (MAT + 13 * k), both = 2 * LONG + GAP; this.s = Math.min(this.s, room / both); this.apart = (LONG + GAP) * this.s; var mid = clamp(this.cx, this.W / 2 - room / 2 + both * this.s / 2, this.W / 2 + room / 2 - both * this.s / 2); this.cx = mid + this.apart / 2; }          // cx stays the first van's
    this.safe = o.safe || [0, 0]; this.light = plan.light || 1; this.brake = BRAKE * H1; this.beats = plan === ALONE && o.beats || plan.beats || Math.round((plan.reach / pace + this.brake / 2) / H1); this.stop = this.beats * H1; this.slow = this.stop - this.brake; this.step = this.stop + (o.hold || HOLD) * H1; this.out = v.scene ? (o.reduced ? DARK.calm : DARK.go) : OUT; this.plain = v.scene ? v.P.near : null; this.ends = this.ends0 = this.step + this.out; if (o.reduced) this.ends = (o.hold || HOLD) * H1 + this.out;
    this.speed = pace * k * Math.round(4 * Math.sqrt(Math.max(1, this.W / (390 * k)))) / 4;          /* in quarters, so that the wheels keep the tempo on every screen */ this.all = this.speed * (this.stop - this.brake / 2); this.trunk = (this.W - this.all) / k + plan.way;          // on a wide screen a little quicker, but not as much as it is wider: there the ride begins nearer to its end
    this.hits = this.drum(); this.eye1 = v.empty('dawn', 0); this.eye0 = this.eyeAt(0);
    this.people = o.people.map(function (p, i) { return { main: p.main, cap: i ? [3, 1, 0, 2][i % 4] : self.venue.cap || 0, gone: false }; });
    this.others = (o.second || []).map(function (p, i) { return { main: p.main, cap: [3, 1, 0, 2][i % 4], gone: false }; });
    // the two hours
    this.B = plain(v.wear() || (o.to === 'aerials' ? Venue.P : v.P)); this.b2 = SUMMER[this.B.id]; this.a2 = o.from === 'none' ? this.b2 : o.hours[0]; this.A = o.from === 'none' ? this.B : plain(Scene.SKIES.summer[this.a2]); this.BS = plain(Scene.SKIES.summer[this.b2]);
    this.dark = [new_(this.a2), o.to === 'aerials' ? '#0f1738' : v.snow ? mix(this.B.figure, this.B.body, 0.4) : new_(this.b2)];
    // somebody to stand about: the game's own athlete, asked for by a venue that is not in the picture
    this.body = Object.create(DV); this.body.c = canvas; this.body.x = this.x; this.body.W = this.W; this.body.H = this.H; this.body.dpr = this.d; this.body.P = Scene.SKIES.summer[this.b2]; this.body.diverIn = [this.dark[1], this.dark[1]]; this.body.view(10); this.body.reduced = true;
    this.near = []; this.verges = []; this.jobs = []; this.shown = []; this.ready = false; this['from_' + o.from](); (this['to_' + o.to] || this['to_' + land_(o.to)]).call(this);
    this.orbs = []; this.job(function () { this.spy(this.eye1); }); this.job(function () { this.spy(this.eye0); this.hor = v.hor || this.H * 0.52; if (o.from === 'diving') this.hor = this.a.hor; });
    this.job(function () { this.glows = [this.A, this.B].map(function (P) { return tile(420, 420, 1, function (x) { var g = x.createRadialGradient(210, 210, 0, 210, 210, 210); [[0, .95], [0.12, .55], [0.42, .18], [1, 0]].forEach(function (q) { g.addColorStop(q[0], 'rgba(' + P.glow + ',' + q[1] + ')'); }); x.fillStyle = g; x.fillRect(0, 0, 420, 420); }); }); });
    this.job(this.words); if (this.duo) this.job(this.lettering); if (v.scene && v.snow) this.job(this.plant); this.rehearse(); this.job(function () { this.draw(0); }); if (!o.later) while (!this.more(1e9)) { /* all of it now */ }
  }
  // how long a ride will take, in seconds, before it is made: for whoever has to know when to begin
  Ride.time = function (from, to, o) {
    o = o || {}; var plan = PLAN[from + ' ' + to], hold = (o.hold || HOLD) * H1, show = to === 'aerials' || to === 'diving' || to === 'basketball', out = show ? OUT : o.reduced ? DARK.calm : DARK.go;
    return (o.reduced ? 0 : (plan ? plan.beats || Math.round((plan.reach / (o.pace || PACE) + BRAKE * H1 / 2) / H1) : o.beats || ALONE.beats) * H1) + hold + out;
  };
  function new_(i) { return { 0: '#463447', 1: '#4e2344', 2: '#463447' }[i]; }          // the dark the divers are drawn in, at each hour
  var R = Ride.prototype;
  // The list of what is still to be made, in order. extra: only so that the ride begins without a stumble; the picture does not need it
  R.job = function (f, extra) { this.jobs.push({ f: f, extra: !!extra }); };
  // Between two pieces somebody else may have painted a hill or a pool of another hour, and those share their colours: so ours are put on again before each piece
  R.more = function (ms) { var a = performance.now(), q; while (this.jobs.length) { q = this.jobs.shift(); if (this.v.wear) this.v.wear(); q.f.call(this); if (!q.extra && this.jobs.length) this.warm(); if (performance.now() - a >= (ms === undefined ? 4 : ms)) break; } return this.ready = !this.jobs.length; };
  R.finish = function () { this.jobs = this.jobs.filter(function (q) { return !q.extra; }); while (!this.more(1e9)) { /* the rest */ } };
  // where the game's own scene puts its sun or its moon: we listen while it draws, once from where the postcard begins and once from the game's own place
  R.spy = function (e) { var x = this.x, L = this.orbs, d = this.d, col = this.B.sun.toLowerCase(), arc = CanvasRenderingContext2D.prototype.arc; x.arc = function (a, b, r) { if (r >= 11 && r <= 24 && String(x.fillStyle).toLowerCase() === col) { var m = x.getTransform(); L.push([(m.a * a + m.e) / d, (m.d * b + m.f) / d, r]); } arc.apply(x, arguments); }; this.blind(this.v, 0, e); delete x.arc; };
  // the title gives way to the sun, by as little as it can, up or down: never into the buttons, the flag or the peaks. z: its size; w, w2: how wide are the word and the line above it
  R.clear = function (y, z, w, w2) {
    var W = this.W, H = this.H, k = this.k, L = this.orbs, snow = this.v.scene && this.v.snow, top = this.safe[0] + 44, low = this.to === 'diving' ? H * (EDGE + (W > H ? 0.11 : 0)) - (16.7 * 13.64 + 9) * k : this.v.gy ? this.v.gy - 228 : H * 0.36, i, n, free = function (y) { return L.every(function (o) { return [[w, y - 0.72 * z, y], [w2, y - 1.17 * z, y - 0.96 * z]].every(function (b) { var u = Math.max(0, Math.abs(o[0] - W / 2) - b[0] / 2), v = Math.max(0, b[1] - o[1], o[1] - b[2]), air = o[2] + (snow ? 15 : 6) * k; return u * u + v * v >= air * air; }); }); };
    for (i = 0; i < H * 0.1; i++) for (n = 1; n >= -1; n -= 2) { var q = y + n * i; if ((i === 0 || (q <= low && q - 1.17 * z >= top)) && free(q)) return q; } return y;
  };
  // it slows in one long ease that begins softly and ends softly, on the beat
  // A browser only notes down what is painted into a tile, and does the work when the tile is first shown: that would be in the middle of the ride. So after each piece whatever is new is shown once, small, on a sheet nobody sees,
  // one tile to a piece; and what is mixed of two hours is mixed once
  R.warm = function () {
    var seen = [], L = [], self = this, add = function (o) { if (self.shown.indexOf(o) >= 0) return; self.shown.push(o); L.push({ f: function () { if (o instanceof Two) o.get(0.5); this.show(o.c || o); }, extra: true }); };
    var walk = function (o, deep) { if (!o || typeof o !== 'object' || seen.indexOf(o) >= 0) return; seen.push(o); if (o instanceof HTMLCanvasElement) { if (o !== self.v.c && o.width) add(o); return; } if (deep > 4 || o.nodeType !== undefined || o === self.x || o === self.o || o === self.jobs || o === self.shown) return; if (Array.isArray(o) && typeof o[0] === 'number') return; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && k !== 'like' && !(o instanceof Two && k === 'c')) walk(o[k], deep + 1); if (o instanceof Two && o.B) add(o); };
    walk(this, 0); this.jobs = L.concat(this.jobs);
  };
  // one sheet nobody sees. Reading a point of it back is what makes the browser do the work now
  R.show = function (T) { var y = this.sheet; if (!y) { var c = document.createElement('canvas'); c.width = c.height = 16; y = this.sheet = c.getContext('2d', { willReadFrequently: false }); } y.drawImage(T, 0, 0, 16, 16); y.getImageData(0, 0, 1, 1); };
  // And a few moments of the ride are drawn once on the same kind of sheet, for the shapes that are drawn anew in every frame
  R.rehearse = function () {
    var self = this, S = this.stop; if (!this.o.reduced) [[0.3, 48], [0.55, 8], [0.72, 4], [0.9, 2], [1 + 0.7 * H1 / S, 2], [1 + 1.5 * H1 / S, 1]].forEach(function (q) { for (var i = 0; i < q[1]; i++) self.job(self.band.bind(self, q[0] * S, i / q[1], (i + 1) / q[1]), true); });
    this.job(function () { self.stage = null; if (self.v.scene) return; self.held = self.aside(function (x) { self.moment(self.step); self.v.draw(self.t, null, self.eye, true); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 9999, 9999); x.setTransform(self.d, 0, 0, self.d, 0, 0); self.over(x, self.t); }); });
  };
  // one moment, through a window from a to b of the height. The first shape of each kind costs the browser some hundredths of a second, and a whole picture of them a quarter of a second: so they come a few at a time.
  // The sheet is without transparency, as the picture itself is: to the browser those are two kinds, and what is learned on the one is not known on the other
  R.band = function (t, a, b) { var self = this, H = this.H, c = this.stage; if (!c) { c = this.stage = document.createElement('canvas'); c.width = this.v.c.width; c.height = this.v.c.height; c.getContext('2d', { alpha: false, willReadFrequently: false }).setTransform(this.d, 0, 0, this.d, 0, 0); } this.aside(function (x) { x.save(); x.beginPath(); x.rect(0, Math.round(a * H), self.W, Math.round(b * H) - Math.round(a * H)); x.clip(); self.draw(t); x.restore(); }, this.stage); };
  // a picture of which only the reckoning is wanted
  R.blind = function (v, t, eye) { var x = v.x; x.save(); x.beginPath(); x.rect(0, 0, 0, 0); x.clip(); v.draw(t, null, eye, true); x.restore(); };
  R.aside = function (f, on) { var c = on || document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: false }), who = [this, this.v, this.a, this.lake, this.body].filter(Boolean), own = who.map(function (o) { return o.x; }); if (!on) { c.width = this.v.c.width; c.height = this.v.c.height; } x.setTransform(this.d, 0, 0, this.d, 0, 0); who.forEach(function (o) { o.x = x; }); f(x); x.getImageData(0, 0, 1, 1); who.forEach(function (o, i) { o.x = own[i]; }); return c; };
  R.left = function (t) { var b = this.brake, a = this.slow, w = (t - a) / b; return t < a ? this.speed * (a - t + b / 2) : t < this.stop ? this.speed * b * (0.5 - w + w * w * w - w * w * w * w / 2) : 0; };
  R.pace = function (t) { return t < this.slow ? 1 : t >= this.stop ? 0 : 1 - smooth((t - this.slow) / this.brake); };
  // the springs, from the moment the wheels stand: down, and up again, on the half beats, and out. 
  R.settle = function (t) { var u = (t - this.stop) / H1; return u <= 0 || u > 2 ? 0 : Math.exp(-3.4 * u) * Math.sin(TAU * u); };
  // the one motion in the van: a slow rocking, one sway to a stroke. lag: how much later it reaches somebody. When the van has stopped it is still
  R.sway = function (t, lag) { return this.pace(t) * Math.sin(TAU * (t - (lag || 0)) / Scene.STROKE); };
  R.lean = function (t) { var w = clamp((t - this.slow) / this.brake, 0, 1); return 2.2 * w * (1 - w) + 0.9 * this.settle(t); };
  /* The bumps in the road, as a drummer with a loose hand would put them. A heartbeat has eight sixteenths, two and two of them long and short (SWING). A hit is [sixteenth, how strong: 0 a ghost, 1 a hit, thousandths of a second off the grid]:
     what falls on an "and" comes a touch early, what falls on an "a" or an "e" a touch late, always the same. One line for each heartbeat; each line comes once in a ride, in an order that follows from the ride's own names and seed: so it is the same on every phone.
     The front wheel plays it, and the rear wheel answers when it gets there: at this pace one heartbeat later and a hair behind. One hit in every ride is a real one. None in the last second before the van stands */
  var SWING = 0.56, BUMP = [0.5, 1.1, 2.2], PHRASE = [[[3, 1, 26]], [[6, 1, -24]], [[2, 0, -22], [7, 1, 31]], [[7, 0, 36]], [[3, 0, 30], [6, 1, -28]], [[2, 1, -20]], [[5, 1, 34]], [[1, 0, 24], [6, 0, -30]]];
  R.drum = function () {
    var self = this, base = this.van.base, q = H1 / 8, L = [], n, j, f, r, best, words = [this.from, this.to, this.o.next, this.o.seed || 0].join(' '), h = 7; if (!base || this.o.reduced || this.o.bump === 0) return L; for (n = 0; n < words.length; n++) h = (h * 31 + words.charCodeAt(n)) % 99991; f = rng(h + 1); r = (base[0] - base[1] < 0 ? base[1] - base[0] : base[0] - base[1]) * this.s;
    var when = function (D) { var a = -9, b = self.stop, i, m; for (i = 0; i < 40; i++) { m = (a + b) / 2; if (self.left(m) > D) a = m; else b = m; } return a; };
    for (n = 0; n < 60 && !best; n++) { var bag = PHRASE.map(function (p) { return [f(), p]; }).sort(function (a, b) { return a[0] - b[0]; }), T = []; L = [];
      for (j = -1; j < this.beats; j++) bag[(j + 1) % bag.length][1].forEach(function (p) { var t = j * H1 + (p[0] % 2 ? p[0] - 1 + 2 * SWING : p[0]) * q + p[2] / 1000, D = self.left(t), e; if (D <= r) return; e = when(D - r); if (e > self.stop - 1 || e < 0) return; L.push({ front: t, rear: e, a: p[1] }); if (t > 0) T.push(t); T.push(e); });
      T.sort(function (a, b) { return a - b; }); best = L.some(function (p) { return p.a && p.front > 0.15; }) && T.every(function (t, i) { return !i || t - T[i - 1] > 0.13; }); }          // never two at once, and both wheels of the real one are seen
    var mid = null; L.forEach(function (p) { if (p.a && p.front > 0.15 && (!mid || Math.abs(p.front - self.stop * 0.36) < Math.abs(mid.front - self.stop * 0.36))) mid = p; }); if (mid) mid.a = 2;
    L.forEach(function (p) { p.px = BUMP[p.a] * (self.o.bump || 1) * self.k / self.s; }); return L;
  };
  // the wheel goes up and down with the bump itself, highest on the hit. The body has a soft spring: it follows, goes a little under, and is quiet
  function over_(u) { return u <= -0.05 || u >= 0.09 ? 0 : u < 0 ? 0.5 + 0.5 * Math.cos(Math.PI * u / 0.05) : 0.5 + 0.5 * Math.cos(Math.PI * u / 0.09); }
  function spring(u) { u += 0.05; return u <= 0 || u > 0.95 ? 0 : 1.42 * Math.exp(-u / 0.17) * Math.sin(TAU * 2.1 * u); }
  R.bumps = function (t, after) {
    var L = this.hits, base = this.van.base, stop = this.stop; if (after) { t -= after; L = L.filter(function (p) { return p.rear + after < stop - 1; }); } if (!L.length) return null; var sum = function (f, n, t) { return L.reduce(function (s, p) { return s + p.px * f(t - p[n]); }, 0); }, F = Math.max(base[0], base[1]), B = Math.min(base[0], base[1]);
    return { wheel: function (a) { return sum(over_, a === F ? 'front' : 'rear', t); }, body: function (a, lag) { var u = t - lag, f = 0.8 * sum(spring, 'front', u), b = 0.8 * sum(spring, 'rear', u); return b + (f - b) * (a - B) / (F - B); } };          // in metres, at the place a of the van; lag: how much later it gets there
  };
  // the slow move in, 0 to 1: it grows out of the van's stop, then goes on evenly, and is still going when the cut comes. It is where the game has its camera on the very last frame of the cut
  // At a course it comes to a stand before that, as softly as it began, and the picture rests as it was composed
  R.push = function (t) { if (this.o.reduced) return 1; var c, a = 0.30; if (this.v.scene) { c = clamp((t - this.stop) / ((this.step - this.stop) * REST), 0, 1); return (c < a ? c * c / (2 * a) : c > 1 - a ? 1 - a - (1 - c) * (1 - c) / (2 * a) : c - a / 2) / (1 - a); }
    c = clamp((t - this.stop) / (this.ends0 - this.stop), 0, 1); return (c < a ? c * c / (2 * a) : c - a / 2) / (1 - a / 2); };
  R.eyeAt = function (p) { var e = this.eye1, s = e.s * lerp(BACK, 1, p); if (p >= 1 || e.still) return e; return { view: 'live', x: e.x, y: this.to === 'diving' ? this.v.level(s, EDGE) : e.y + 0.20 * this.H * (1 / s - 1 / e.s), s: s }; };
  // where something stands that comes in at the right edge when s has been gone, at its own pace
  R.at = function (s, pace) { return this.W - (this.all - this.D - s * this.k) * pace; };

  /* ---------- the lake, behind us ---------- */
  R.from_summer = function () {
    var self = this, a, b; this.job(function () { a = this.lake = new Scene(this.v.c); a.setWorld('summer', this.a2, 7); a.reduced = this.o.reduced; }); if (this.b2 !== this.a2) this.job(function () { b = new Scene(this.v.c); b.setWorld('summer', this.b2, 7); });
    this.job(function () { this.two = {}; ['far', 'mid', 'hill', 'near'].forEach(function (n) { self.two[n] = new Two(a.L[n], b && b.L[n]); }); this.isles = a.isles.map(function (T, i) { return new Two(T, b && b.isles[i]); }); });
    // one wood of old pines, close to the road. Behind the trunk of its tallest the lake ends, and the next land begins
    var L = [[34, 250, 1], [98, 420, 0], [176, 560, 0]], k = this.k, wood = function (P) { return pines(self, 274, 590, P, L, 0); }; this.job(function () { this.near.push({ s: -this.trunk - 176, pace: 1, y: this.lip + 17 * k, T: new Two(wood(this.A), b && wood(this.BS)) }); });
    this.verges.push({ s: -9999, kind: 'grass' }, { s: -this.trunk + 30, kind: 'stone' });
  };
  function tr(self) { return self.all - self.D; }
  R.back_summer = function (x) { var k = this.k, W = this.W, h = this.hor, s = tr(this), q = this.h, T = this.two; strip(x, T.far.get(q), 1024 * k + s * 0.05, h - 252 * k, W, k); strip(x, T.mid.get(q), 1318 * k + s * 0.07, h - 198 * k, W, k); strip(x, T.hill.get(q), 18 * k + s * 0.11, h - 84 * k, W, k); };
  function strip(x, T, off, y, W, k) { for (var s = -mod(off, T.w * k); s < W; s += T.w * k) x.drawImage(T, s, y, T.w * k, T.h * k); }
  // the water, by the first page's own hand; its lanes are left out, and its loon is not
  R.ground_summer = function (x) {
    var L = this.lake, h = this.hor, k = this.k, q = this.h, n, s = tr(this), P = between(this.A, this.BS, q);
    for (n in this.two) L.L[n] = this.two[n].get(q); L.isles = this.isles.map(function (T) { return T.get(q); }); L.lake(x, this.W, this.H, P, 9000, h, 60 * k + s * LAKE, this.t); L.loon(x, this.W, P, this.lip - 112 * k, (2040 - (44 * k - s * 0.22)) / 0.8, this.t);
  };

  /* ---------- the lake and the track: arriving ---------- */
  R.from_none = function () { this.trunk = 1e5; this.s1 = this.wipe = -1e5; this.verges.push({ s: -9999, kind: this.snowy ? 'snow' : this.o.to === 'summer' ? 'grass' : 'stone' }); };
  R.to_summer = function () { };
  // where the camera of the courses stands. IN metres forward make the road, 8.8 metres away, as much larger as the pool's road becomes
  R.apart_ = function () { return this.apart || 0; };
  R.land = function () { return { D: Math.max(0, this.D), near: IN * this.p, stroke: (this.t - this.stop) / Scene.STROKE }; };
  // the snow at the road has the colours of the snow in the picture; the bank in front is in the shade, so that the line can be read on it
  R.to_winter = R.to_biathlon = function () { var P = this.v.P, g = P.ground, deep = P.night ? mix(P.near, P.tree, 0.4) : mix(P.near, P.hill, 0.25); this.P = { lit: g[0], lit2: g[0], cut: [g[1], g[1], mix(g[2], P.far[0], 0.25), g[3], g[3]], foot: [mix(deep, g[3], 0.30), mix(deep, g[3], 0.10), mix(deep, P.tree, 0.35)], near: P.near, hill: P.hill, haze: P.haze, flake: P.flake }; };

  /* ---------- the pool and the city: arriving ---------- */
  R.to_diving = function () {
    var v = this.v, w; this.wood1 = v.wood; this.P1 = v.P; this.job(function () { v.city(); }); if (this.b2 === this.a2) { this.w0 = 0; return; }          // w0: the same pool at the hour we come from; it lends its colours and what is painted once
    w = this.w0 = Object.create(v); this.job(function () { w.tiles = {}; w.towns = null; w.light(this.a2); w.city(); this.T0 = w.tiles; this.P0 = w.P; }); this.job(function () { this.dress(0.5); this.dress(1); });
  };
  R.to_basketball = function () { this.job(function () { this.blind(this.v, 0, { D: this.all }); }); this.job(function () { this.v.cut = true; this.blind(this.v, 0, {}); this.v.cut = false; }); };          // the stand is painted once from the road, and once as the game begins
  R.show_basketball = function () { this.v.draw(this.t, null, { D: this.D }); };
  var TOWN = { hills: 0.06, far: 0.09, near: 0.115, roofs: 0.14, trees: 0.17 }, POOL = 0.40;
  R.dress = function (h) {          // the pool puts on the hour between; h: 1, its own
    var v = this.v, n, self = this; if (!this.w0) return; v.P = this.P1; v.wood = this.wood1; if (this.T1) v.tiles = this.T1; if (h >= 1) return;
    if (!this.T1) { this.T1 = v.tiles; var P = v.P; v.standTile(); v.standTile(true); v.P = this.P0; v.wood = this.w0.wood; v.tiles = this.T0; v.standTile(); v.standTile(true); v.P = P; v.wood = this.wood1; v.tiles = this.T1; this.Tq = {}; for (n in this.T1) if (this.T0[n] && this.T1[n] instanceof HTMLCanvasElement) this.Tq[n] = new Two(this.T0[n], this.T1[n]); }
    var e = between(this.P0, this.P1, h); v.P = Object.assign({}, this.P1, e, { id: this.P1.id }); v.wood = {}; for (n in this.wood1) v.wood[n] = mix(this.w0.wood[n], this.wood1[n], h); v.tiles = Object.assign({}, this.T1); for (n in this.Tq) v.tiles[n] = this.Tq[n].get(h);
  };
  R.show_diving = function (eye) {
    var self = this, v = this.v, x = this.x, k = this.k, D = this.D, W = this.W, H = this.H, C = v.city(), C0 = this.w0 && this.w0.city(), px = W - this.trunk * k - tr(this), e2 = { view: 'live', x: eye.x - D * POOL / eye.s, y: eye.y, s: eye.s }; this.base = this.hor; this.dress(this.h);
    v.strip = function (x, T, off, y, flip) {
      var z = this.bz, w = T.w * z, n = ['hills', 'far', 'near', 'roofs', 'trees'].filter(function (n) { return C[n] === T; })[0], x0 = -mod(off * z + (self.eye0.x - 1) * this.eye.s * 0.05 - this.W / 2 * (z - 1) - D * TOWN[n], w), top = (flip ? 0 : this.hor) + y * z;
      for (; x0 < W; x0 += w) { if (x0 + w < px) continue; if (C0) x.drawImage(C0[n], x0, top, w, T.h * z); x.save(); if (C0) x.globalAlpha *= self.h; x.drawImage(T, x0, top, w, T.h * z); x.restore(); }
    };
    v.sky = function (x) {
      this.sx = self.sunX = W * lerp(self.A.sunAt[0], self.B.sunAt[0], self.h); this.sy = this.hor * lerp(self.A.sunAt[1], self.B.sunAt[1], self.h); self.sky(x);
      if (px > 0) { x.save(); x.beginPath(); x.rect(-9, -9, Math.min(px, W + 9) + 9, H + 18); x.clip(); self['back_' + self.from](x); self['ground_' + self.from](x); x.restore(); }          // this side of the tallest trunk: where we come from
      x.save(); x.beginPath(); x.rect(px, -9, W + 9 - px, H + 18); x.clip(); [C.hills, C.far, C.near, C.roofs].forEach(function (T) { v.strip(x, T, 500, -HIGH); });
    };
    v.edge = function () { var E = DV.edge.call(this), a = E[1], b = E[0], z = 4; return [[a[0] + (b[0] - a[0]) * z, a[1] + (b[1] - a[1]) * z], a, E[2]]; };
    v.draw(this.t, null, e2, true); ['sky', 'edge', 'strip'].forEach(function (n) { delete v[n]; }); x.restore(); x.setTransform(this.d, 0, 0, this.d, 0, 0); this.dress(1);
  };
  /* ---------- the pool and the city: behind us. The last houses, and the bridge ---------- */
  var AWAY = { hills: 0.06, far: 0.09, near: 0.115, roofs: 0.14, trees: 0.17 }, PAST = 0.40, ROW = 640, LOW = 0.632;
  // a pool that can wear any hour between its own (h 0) and another's (h 1)
  function Dress(v, hour) {
    var w = this.w = Object.create(v), n; v.wear(); v.standTile(); v.standTile(true); this.v = v; this.P = v.P; this.wood = v.wood; this.T = v.tiles; w.tiles = {}; w.towns = null; w.light(hour); w.city(); w.standTile(); w.standTile(true); v.wear();
    this.Tq = {}; for (n in w.tiles) if (this.T[n] && this.T[n] instanceof HTMLCanvasElement) this.Tq[n] = new Two(this.T[n], w.tiles[n]);
  }
  Dress.prototype.on = function (h) { var v = this.v, n; v.P = this.P; v.wood = this.wood; v.tiles = this.T; if (h <= 0) return; v.P = Object.assign({}, this.P, between(this.P, this.w.P, h), { id: this.P.id }); v.wood = {}; for (n in this.wood) v.wood[n] = mix(this.wood[n], this.w.wood[n], h); v.tiles = Object.assign({}, this.T); for (n in this.Tq) v.tiles[n] = this.Tq[n].get(h); };
  R.from_diving = function () {
    var self = this, a, C, E, k = this.k; this.job(function () { a = this.a = new DiveVenue(this.v.c, { hour: this.a2, reduced: this.o.reduced }); }); this.job(function () { a.wear(); C = a.city(); }); this.job(function () { this.eyeA = a.empty('dawn', 0); this.eyeA = { view: 'live', x: this.eyeA.x, s: this.eyeA.s * BACK }; this.eyeA.y = a.level(this.eyeA.s, EDGE); this.blind(a, 0, this.eyeA); });
    if (this.b2 !== this.a2) this.job(function () { this.robe = new Dress(a, this.b2); E = this.robe.w.towns; });
    this.town = {}; ['hills', 'far', 'near', 'roofs', 'trees'].forEach(function (n) { self.job(function () { var z = a.bz, u = self.cut0 = 500 + ((self.eyeA.x - 1) * self.eyeA.s * 0.05 - self.W / 2 * (z - 1)) / z - 4, w = Math.min(C[n].w - u, (self.W + 150 * k + self.all * AWAY[n]) / z + 12); self.town[n] = new Two(crop(C[n], u, w), E && crop(E[n], u, w)); }); });          // only as much of the city as will be seen
    // where things stand, from the right edge of the first picture: the poplars at the end of the pool, the bridge from there to the pines
    var s2 = -this.trunk, s1 = this.s1 = s2 - 348, w = s2 - s1 - 96, tone = function (f, q) { return f(self, between(self.A, self.BS, q), w); };
    this.verges.push({ s: -9999, kind: 'stone' }, { s: s1 + 8, kind: 'bridge' }, { s: s2 + 6, kind: 'snow' });
    this.job(function () { this.near.push({ s: s1 + 14, pace: 1, y: this.lip + 6 * k, T: new Two(tone(arch, 0), tone(arch, 1)) }); }); this.job(function () { this.near.push({ s: s1 - 66, pace: 1, y: this.lip + 17 * k, T: new Two(tone(poplars, 0), tone(poplars, 1)) }); });
  };
  // from: how far the strip is moved to the left; base: where its houses stand
  R.townstrip = function (x, n, base, from, up) { var T = this.town[n].get(this.h), a = this.a, z = a.bz, x0 = -(500 * z + (this.eyeA.x - 1) * this.eyeA.s * 0.05 - this.W / 2 * (z - 1)) - tr(this) * AWAY[n] - from * this.k + this.cut0 * z; x.drawImage(T, x0, (up ? 0 : base) - HIGH * z, T.w * z, T.h * z); };
  R.pool_behind = function (x) {
    var self = this, a = this.a, h = this.hor, e2 = { view: 'live', x: this.eyeA.x + tr(this) * PAST / this.eyeA.s, y: this.eyeA.y, s: this.eyeA.s }; ['hills', 'far', 'near', 'roofs', 'trees'].forEach(function (n) { self.townstrip(x, n, h, 0); });
    a.sky = function () { this.sx = self.sunX; this.sy = self.sunY; }; a.strip = function () { }; if (this.robe) this.robe.on(this.h); a.wear(); a.draw(this.t, null, e2, true); if (this.robe) this.robe.on(0); delete a.sky; delete a.strip; this.v.wear();
  };
  // the river: the same water as the lake's, and the city standing in it upside down
  R.river = function (x) {
    var self = this, k = this.k, W = this.W, H = this.H, s = tr(this), P = between(this.A, this.BS, this.h), base = H * LOW, top = base - 2, dim = 1 - smooth(this.h * 1.25), i, CITY = 150, L = ['far', 'near', 'roofs', 'trees']; L.forEach(function (n) { self.townstrip(x, n, base, CITY); });
    x.fillStyle = vgrad(x, top, H, [[0, P.ground[0]], [clamp(42 / (H - top), 0, 0.19), P.ground[1]], [clamp(84 / (H - top), 0.2, 0.6), P.ground[2]], [1, P.ground[3]]]); x.fillRect(-9, top, W + 18, H - top);
    x.save(); x.beginPath(); x.rect(-9, top, W + 18, 120 * k); x.clip(); x.translate(0, top); x.scale(1, -0.62); x.globalAlpha = 0.34; L.slice(1).forEach(function (n) { self.townstrip(x, n, 0, CITY, true); }); x.restore();
    x.fillStyle = vgrad(x, top, top + 5, [[0, rgba(P.sky[3], 0.75)], [1, rgba(P.sky[3], 0)]]); x.fillRect(-9, top, W + 18, 5);
    var sx = this.sunX, t = this.t; x.fillStyle = P.sun; for (i = 0; i < 40; i++) { var u = i / 40, f = Math.sin(t * (1.1 + hash(i) * 1.6) + i * 2.4); if (f < -0.3) continue; var y = top + 4 + Math.pow(u, 1.25) * 150 * k, w = (5 + hash(i + 9) * 17) * (0.6 + u) * k; x.globalAlpha = dim * (0.62 - u * 0.52) * (0.5 + 0.5 * f); x.beginPath(); x.ellipse(sx + (hash(i + 33) - 0.5) * (14 + u * 100) * k, y, w, 0.9 + u * 0.7, 0, 0, TAU); x.fill(); } x.globalAlpha = 1;
    x.strokeStyle = rgba(P.sky[2], 0.16); x.lineWidth = 1.2 * k; x.beginPath(); for (i = 0; i < 16; i++) { var v = hash(i + 80), yy = top + (60 + 190 * v) * k, p = mod(hash(i + 60) * (W + 200 * k) - s * lerp(0.24, 0.5, v), W + 200 * k) - 100 * k, l = (14 + 40 * hash(i + 90)) * (0.5 + v) * k; x.moveTo(p - l, yy); x.quadraticCurveTo(p, yy + 2 * k, p + l, yy); } x.stroke();
  };
  // two poplars, as they stand at the ends of bridges
  function poplars(o, P) { var k = o.k, w = 132, h = 432; return tile(w * k, h * k, o.d, function (x) { x.scale(k, k); [[92, 330, 25, mix(P.tree, P.near, 0.55), 5], [62, 424, 33, P.tree, 2]].forEach(function (q) { var r = rng(q[4] * 41 + 3), i, n = 22, L = [], R = [], cx = q[0], H = q[1], B = h - 22; x.fillStyle = q[3]; x.fillRect(cx - 4, B - 10, 8, 34); for (i = 0; i <= n; i++) { var u = i / n, half = q[2] * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 0.75); L.push([cx - half * (0.90 + 0.16 * r()), B - u * (H - 24) - 5 * r()]); R.push([cx + half * (0.90 + 0.16 * r()), B - u * (H - 24) - 5 * r()]); } x.beginPath(); x.moveTo(cx, B + 4); var go = function (Q) { for (var j = 1; j < Q.length; j++) { var a = Q[j - 1], b = Q[j]; x.quadraticCurveTo(a[0], (a[1] + b[1]) / 2, b[0], b[1]); } }; x.lineTo(L[0][0], L[0][1]); go(L); x.lineTo(R[n][0], R[n][1]); R.reverse(); go(R); x.closePath(); x.fill(); });
    x.fillStyle = P.tree; x.beginPath(); x.moveTo(0, h); for (var i = 0; i <= 11; i++) x.quadraticCurveTo(i * 12 - 7, h - 18 - 10 * hash(i + 3) - 12 * Math.sin(i / 11 * Math.PI), i * 12, h - 6 - 16 * Math.sin(i / 11 * Math.PI)); x.lineTo(w, h); x.fill(); }); }
  // three houses at the edge of the city, close by. The windows of a few are lit already, there is washing between two of them, and somebody's cat sits on a sill
  function lamps(o) {          // the two that light up while we pass: cut out of a painting in which they burn. [left, top, width, height, on which stretch of the way]
    var T = houses(o, between(o.A, o.BS, 0.62), true), k = o.k; return [[277, 285, 32, 52, 560], [537, 257, 34, 54, 760]].map(function (q) { return { x: q[0] * k, y: q[1] * k, s: q[4], c: tile(q[2] * k, q[3] * k, o.d, function (x) { x.drawImage(T, -q[0] * k, -q[1] * k, T.w, T.h); }) }; });
  }
  function houses(o, P, burn) {
    var k = o.k; return tile(ROW * k, 470 * k, o.d, function (x) {
      x.scale(k, k); x.translate(0, 50); var B = 414, glow = mix(P.far[1], P.sky[3], 0.35), ink = P.shadow, wall = function (c, d) { var shade = mix(mix(c, P.mid[0], d), P.far[0], 0.08), sun = mix(mix(c, CREAM, 0.26), glow, 0.34); return { shade: shade, sun: sun, dark: mix(shade, P.near, 0.45), edge: mix(sun, CREAM, 0.5), frame: mix(mix(CREAM, P.far[0], 0.22), sun, 0.2) }; }, glass = mix('#23424d', P.near, 0.4), sky = mix(glass, P.sky[1], 0.45), rect = function (c, a, y, w, h) { x.fillStyle = c; x.fillRect(a, y, w, h); }, i, j;
      var win = function (C, a, y, w, h, kind, on) { rect(C.frame, a - 3, y - 3, w + 6, h + 6); rect(on ? '#f3c077' : glass, a, y, w, h); if (!on) { x.fillStyle = sky; poly(x, [[a + w * 0.45, y], [a + w * 0.80, y], [a + w * 0.35, y + h], [a, y + h], [a, y + h * 0.9]]); } rect(C.frame, a + w / 2 - 1, y, 2, h); rect(C.frame, a, y + h * 0.36, w, 1.6); rect(C.edge, a - 6, y + h + 3, w + 12, 3); rect('rgba(' + ink + ',.18)', a - 6, y + h + 6, w + 12, 3); if (kind) { [a - 5 - w * 0.42, a + w + 5].forEach(function (b) { rect(kind, b, y - 3, w * 0.42, h + 6); for (var q = 0; q < 6; q++) rect('rgba(' + ink + ',.20)', b + 2, y + 2 + q * h / 6, w * 0.42 - 4, 2); }); } };
      // the wall far in between, in its own shade, and the lines across
      var G = wall('#7f99ab', 0.42); rect(G.shade, 372, 20, 74, 410); rect(G.dark, 372, 16, 74, 5); [[384, 62], [420, 62], [384, 138], [420, 138], [384, 290], [420, 290]].forEach(function (q) { rect(G.dark, q[0], q[1], 13, 26); });
      // first: coral, three floors
      var C = wall('#c8644f', 0.24); rect(C.shade, 0, 32, 196, 390); rect(C.sun, 150, 32, 46, 390); rect(C.edge, -4, 26, 204, 7); rect(C.dark, -4, 33, 200, 3); rect(C.edge, 0, 90, 196, 2.5); rect(C.shade, 26, -2, 20, 30); rect(C.sun, 46, -2, 10, 30); rect(C.dark, 23, -5, 36, 4); [36, 102, 163].forEach(function (a, n) { win(C, a, 54, n === 2 ? 16 : 28, 20); });
      [[26, 118], [92, 118], [26, 212], [92, 212]].forEach(function (q, n) { win(C, q[0] + 10, q[1], 28, 48, mix('#3f7f8c', P.near, 0.25), false); }); win(C, 163, 118, 16, 48); win(C, 163, 212, 16, 48);
      rect(C.dark, 20, 318, 116, 104); rect(mix(glass, P.sky[1], 0.22), 26, 326, 104, 66); rect(C.dark, 76, 326, 3, 66); x.fillStyle = mix(C.dark, P.near, 0.3); [[38, 392, 16], [62, 392, 22], [100, 392, 13]].forEach(function (q) { x.beginPath(); x.ellipse(q[0], q[1], q[2] * 0.5, q[2], 0, Math.PI, 0); x.fill(); }); for (i = 0; i < 8; i++) { x.fillStyle = i % 2 ? mix(RED, P.near, 0.12) : C.frame; poly(x, [[20 + i * 14.5, 310], [34.5 + i * 14.5, 310], [33 + i * 15.2, 336], [16 + i * 15.2, 336]]); x.beginPath(); x.arc(24.5 + i * 15.2, 336, 7.6, 0, Math.PI); x.fill(); }
      rect(C.dark, 160, 326, 26, 96); rect(mix('#3f7f8c', P.near, 0.30), 163, 330, 20, 92);
      // second: cream, a floor higher, with a flat roof and somebody's plants on it
      C = wall('#efdcc4', 0.34); rect(C.shade, 196, 40, 176, 382); rect(C.sun, 326, 40, 46, 382); x.fillStyle = C.dark; x.globalAlpha = 0.55; poly(x, [[196, 150], [222, 180], [222, 422], [196, 422]]); x.globalAlpha = 1; rect(C.edge, 192, 34, 184, 7); rect(C.dark, 192, 41, 180, 3);
      x.fillStyle = mix(P.near, P.mid[1], 0.12); [[214, 34, 9], [226, 30, 12], [240, 34, 8], [300, 34, 7], [311, 34, 11]].forEach(function (q) { x.beginPath(); x.arc(q[0], q[1], q[2], Math.PI, 0); x.fill(); }); rect(mix(C.sun, '#c8644f', 0.6), 208, 26 + 6, 40, 8);
      for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) win(C, 232 + j * 48, 66 + i * 86, 26, 46, i === 1 ? '' : mix('#7f99ab', P.near, 0.15), burn && i === 2 && j === 1); for (i = 0; i < 3; i++) win(C, 341, 66 + i * 86, 15, 46);
      // the balcony on the second floor
      rect(C.edge, 224, 204, 94, 4); rect('rgba(' + ink + ',.22)', 224, 208, 94, 8); x.strokeStyle = mix(P.near, P.far[0], 0.2); x.lineWidth = 1.6; x.beginPath(); for (i = 0; i <= 13; i++) { x.moveTo(226 + i * 7, 180); x.lineTo(226 + i * 7, 204); } x.moveTo(224, 180); x.lineTo(318, 180); x.stroke(); rect(C.dark, 238, 330, 40, 92); rect(mix('#c8644f', P.near, 0.25), 242, 334, 32, 88); rect(mix(glass, '#eebb74', 0.42), 247, 340, 22, 18); win(C, 294, 336, 20, 40);
      // the cat
      x.fillStyle = P.tree; x.beginPath(); x.ellipse(290, 283, 7, 8.5, 0.15, 0, TAU); x.fill(); x.beginPath(); x.arc(295, 272, 4.8, 0, TAU); x.fill(); poly(x, [[291, 270], [291.6, 264], [295, 268]]); poly(x, [[295.5, 268], [299, 264.4], [299.6, 270]]); x.strokeStyle = P.tree; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(284, 288); x.quadraticCurveTo(280, 296, 284, 303); x.stroke();
      // third: blue-grey, two floors, with a pitched roof
      C = wall('#8ea6b4', 0.26); rect(C.shade, 446, 178, 190, 244); rect(C.sun, 590, 178, 46, 244); x.fillStyle = C.dark; x.globalAlpha = 0.5; poly(x, [[446, 236], [486, 280], [486, 422], [446, 422]]); x.globalAlpha = 1; var F = wall('#b9604c', 0.34); x.fillStyle = F.shade; poly(x, [[438, 180], [470, 122], [612, 122], [642, 180]]); x.fillStyle = F.sun; poly(x, [[588, 122], [612, 122], [642, 180], [604, 180]]); rect(F.dark, 438, 178, 204, 4); rect(F.edge, 470, 120, 142, 3); rect(C.shade, 498, 96, 18, 40); rect(C.sun, 516, 96, 9, 40); rect(C.dark, 495, 93, 33, 4);
      [[470, 210], [532, 210], [470, 306]].forEach(function (q, n) { win(C, q[0] + 8, q[1], 28, 48, mix('#efdcc4', P.near, 0.18), burn && n === 1); }); win(C, 604, 210, 16, 48); rect(C.dark, 540, 312, 38, 110); rect(mix('#c08a3c', P.near, 0.25), 544, 316, 30, 106); win(C, 604, 306, 16, 48);
      // the washing, over the lane
      x.strokeStyle = mix(P.near, P.far[0], 0.3); x.lineWidth = 1.4; [[232, 14], [312, 12]].forEach(function (q, n) { x.beginPath(); x.moveTo(372, q[0]); x.quadraticCurveTo(409, q[0] + q[1] * 2, 446, q[0]); x.stroke(); }); var shirt = function (a, y, c) { x.fillStyle = c; poly(x, [[a, y], [a + 15, y + 1], [a + 20, y + 8], [a + 15, y + 11], [a + 14, y + 25], [a + 2, y + 25], [a + 1, y + 11], [a - 4, y + 7]]); };
      shirt(384, 239, '#e8623f'); shirt(411, 242, '#fff6ea'); x.fillStyle = '#6fd0c0'; poly(x, [[381, 318], [407, 324], [406, 350], [380, 344]]); x.fillStyle = '#f2b84b'; poly(x, [[414, 324], [434, 319], [435, 340], [415, 345]]);
      // the pavement's shadow
      rect('rgba(' + ink + ',.16)', 0, 408, ROW, 14);
    });
  }
  // one arch of steel, right behind the road, and what it carries the road by
  function arch(o, P, w) { var k = o.k, UP = 164, F = 34; return tile(w * k, 236 * k, o.d, function (x) { x.scale(k, k); var c = mix('#c8644f', P.near, 0.42), lit = mix('#e8866a', P.sky[3], 0.30), B = 230, i, n = 9, y = function (u, h) { var q = (u - w / 2) / (w / 2 - F / 2); return B - h * (1 - q * q); }; x.strokeStyle = c; x.lineWidth = 2.2; x.beginPath(); for (i = 1; i < n; i++) { var u = F / 2 + i * (w - F) / n; x.moveTo(u, y(u, UP)); x.lineTo(u, B); } x.stroke(); var band = function (h0, h1, col) { x.fillStyle = col; x.beginPath(); for (i = 0; i <= 60; i++) { var u = F / 2 + i * (w - F) / 60; x.lineTo(u, y(u, h0)); } for (i = 60; i >= 0; i--) { u = F / 2 + i * (w - F) / 60; x.lineTo(u, y(u, h1) + 3); } x.fill(); }; band(UP + 12, UP, c); band(UP + 12, UP + 9, lit);
    // its two feet, of stone
    [0, w - F].forEach(function (q) { x.fillStyle = mix(mix('#c9b6a4', P.far[0], 0.35), P.near, 0.18); x.fillRect(q, B - 36, F, 60); x.fillStyle = mix('#e8cdb4', P.sky[3], 0.35); x.fillRect(q + F - 10, B - 36, 10, 60); x.fillRect(q - 2, B - 40, F + 4, 5); });
    // a heron on the far one, quite still
    var hx = w - F + 13, hy = B - 40, grey = mix(mix('#8fa6b5', P.near, 0.28), P.far[0], 0.2), ink = P.tree; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = ink; x.lineWidth = 1.3; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx + 0.5, hy - 17); x.moveTo(hx + 3, hy - 17); x.lineTo(hx + 1.5, hy - 9); x.lineTo(hx + 4, hy - 6); x.stroke();
    x.fillStyle = grey; x.beginPath(); x.moveTo(hx - 13, hy - 14); x.bezierCurveTo(hx - 9, hy - 27, hx + 1, hy - 31, hx + 8, hy - 27); x.bezierCurveTo(hx + 9, hy - 19, hx + 1, hy - 14, hx - 13, hy - 14); x.fill(); x.fillStyle = ink; x.beginPath(); x.moveTo(hx - 15, hy - 12); x.quadraticCurveTo(hx - 6, hy - 20, hx + 1, hy - 19); x.quadraticCurveTo(hx - 5, hy - 14, hx - 15, hy - 12); x.fill();
    x.strokeStyle = mix(CREAM, grey, 0.35); x.lineWidth = 3; x.beginPath(); x.moveTo(hx + 6, hy - 25); x.bezierCurveTo(hx + 13, hy - 31, hx + 2, hy - 35, hx + 7, hy - 42); x.stroke(); x.fillStyle = mix(CREAM, grey, 0.35); x.beginPath(); x.ellipse(hx + 9, hy - 43, 4, 2.6, 0.12, 0, TAU); x.fill(); x.strokeStyle = ink; x.lineWidth = 1.5; x.beginPath(); x.moveTo(hx + 8, hy - 44.4); x.quadraticCurveTo(hx + 2, hy - 45, hx - 2, hy - 42); x.stroke(); x.fillStyle = '#e0a24a'; poly(x, [[hx + 12, hy - 44], [hx + 23, hy - 42], [hx + 12, hy - 41.4]]); }); }
  function snowtree(P, x, px, y, h, seed, snow) { var w = h * lerp(0.36, 0.44, hash(seed + 60)), q = rng(seed * 77 + 9), n = Math.round(clamp(h / 15, 9, 24)), i, s; x.save(); x.fillStyle = P.tree; Q.spruce(x, px, y, h, w, rng(seed * 31 + 3)); if (snow) { x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round'; for (i = 1; i <= n; i++) for (s = -1; s <= 1; s += 2) { if (q() > snow) continue; var t = i / n, hw = w * Math.pow(t, 0.88) / 2, yy = y - h + h * 0.95 * t, lit = s < 0; x.strokeStyle = rgba(lit ? P.lit2 : P.litBack, lit ? 0.92 : 0.40); x.lineWidth = lerp(1.6, 4.4, t) * (lit ? 1 : 0.7) * Math.min(1.5, h / 190); x.beginPath(); x.moveTo(px + s * hw * 0.14, yy - h * 0.030 + q() * 2); x.quadraticCurveTo(px + s * hw * 0.6, yy - h * 0.024, px + s * hw * 0.96, yy + h * 0.008); x.stroke(); } } x.restore(); }
  function pines(o, w, h, P, L, snow) { var k = o.k, i; return tile(w * k, h * k, o.d, function (x) { x.scale(k, k); if (snow) L.forEach(function (q, j) { snowtree(P, x, q[0], h - 4, q[1], j + 2, q[2]); }); else { var r = rng(12); L.forEach(function (q, j) { x.fillStyle = q[2] ? mix(P.tree, P.near, 0.55) : P.tree; Q.spruce(x, q[0], h, q[1], q[1] * (0.34 + 0.05 * r()), rng(j * 7 + 2)); }); x.fillStyle = P.tree; x.beginPath(); x.moveTo(0, h); for (i = 0; i <= 26; i++) x.quadraticCurveTo(i * w / 26 - 10, h - 20 - 12 * hash(i + 3) - 26 * Math.sin(i / 26 * Math.PI), i * w / 26, h - 10 - 26 * Math.sin(i / 26 * Math.PI)); x.lineTo(w, h); x.fill(); } }); }

  /* ---------- the hill, the range and the lights: arriving ---------- */
  var RANGE = [['far', 0.030, 250, 40, 0, 0.06], ['mid', 0.055, 186, 330, 6, 0.08], ['hill', 0.095, 120, 60, 10, 0.13], ['vale', 0.16, 104, 60, 26, 0.20]], HILL = 0.40;
  R.to_aerials = function () {
    this.v.wear(); var P = this.P = Venue.P, k = this.k;
    var haze = between(this.A, this.B, 0.55).sky[3], v = this.v; this.pale = {}; this.job(function () { ['far', 'mid'].forEach(function (n) { var T = v.L[n]; this.pale[n] = tile(T.w, T.h, T.width / T.w, function (x) { x.drawImage(T, 0, 0, T.w, T.h); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.58; x.fillStyle = haze; x.fillRect(0, 0, T.w, T.h); }); }, this); }); if (this.from === 'diving') { this.wipe = -this.trunk; var A = this.A, L = [[126, 214, 0.5], [82, 384, 0.62]], day = { tree: mix(A.tree, P.tree, 0.30), lit2: mix('#ffffff', A.sky[2], 0.42), litBack: A.sky[1] }; this.job(function () { this.near.push({ s: this.wipe - 82, pace: 1, y: this.lip + 17 * k, T: new Two(pines(this, 178, 400, day, L, 1), pines(this, 178, 400, P, L, 1)) }); }); }
    // the snow of the hill is forty shapes, and new ones in every frame in which the land moves: a browser stumbles over that. While we drive it only slides, so it is painted once, a little wider than the picture, and slid
    var self = this, pad = this.pad = this.W / 2 - 2; this.job(function () { this.slabs = [['snowTop'], ['ramp', 'snowFront']].map(function (L) { return tile(self.W + pad, self.H, self.d, function (x) { var was = v.cam; x.translate(pad, 0); v.cam = self.eye0; L.forEach(function (n) { v[n](x); }); v.cam = was; }); }); });
  };
  R.layers = function (x, names, pale) {          // the four far layers of the hill, each at its own pace; at the end where the game has them
    var v = this.v, W = this.W, H = this.H, c = this.eyeN, px = v.PX, P = this.P, D = this.D, z = Math.pow(c.s / px, 0.22) * lerp(1, v.u, 0.6);
    RANGE.forEach(function (l) { if (names.indexOf(l[0]) < 0) return;
      var T = (pale || v.L)[l[0]], y = H * 0.70 + (c.y - 4.4) * px * l[1] + l[4], off = c.x * px * l[1] + l[3], w = T.w * z, sx; for (sx = -mod(off * z - (W / 2) * (z - 1) - D * l[5], w); sx < W; sx += w) x.drawImage(T, sx, y - l[2] * z, w, T.h * z);
      if (l[0] === 'vale') { x.fillStyle = mix(mix(P.near, P.hill, 0.45), P.haze, 0.34); x.fillRect(-9, y + (T.h - l[2]) * z - 3, W + 18, H); }
    });
  };
  R.show_aerials = function (eye) {
    var self = this, v = this.v, x = this.x, k = this.k, D = this.D, W = this.W, H = this.H, P = this.P, e2 = { x: eye.x - D * HILL / eye.s, y: eye.y, s: eye.s }, s = tr(this) / k, wx = this.at(this.wipe, 1), px = this.at(this.s1, 1), part = function (x, a, b, f) { a = Math.max(-9, a); b = Math.min(W + 9, b); if (b <= a) return; x.save(); x.beginPath(); x.rect(a, -9, b - a, H + 18); x.clip(); f(); x.restore(); }; this.eyeN = eye;
    v.sky = function (x) {
      this.hz = H * 0.70 + (eye.y - 4.4) * this.PX * 0.03; self.sky(x);
      part(x, px, W + 9, function () { ['far', 'mid'].forEach(function (n) { var a = self.from === 'none' ? 1 : smooth((s - 150) / 420); if (a < 1) self.layers(x, [n], self.pale); if (a > 0) { x.save(); x.globalAlpha = a; self.layers(x, [n]); x.restore(); } }); });          // the range: from the poplars on it stands there, pale at first
      part(x, px, wx, function () { self.river(x); }); part(x, -9, px, function () { self.pool_behind(x); });
      x.save(); x.beginPath(); x.rect(wx, -9, W + 9 - wx, H + 18); x.clip(); this.cam = e2; };          // beyond the trunk of the tallest pine: the hill
    v.distance = function (x) { self.layers(x, ['hill', 'vale']); };
    if (wx > W) ['distance', 'woodsBehind', 'snowTop', 'snowFront', 'front', 'ramp', 'lights', 'stand', 'judges'].forEach(function (n) { v[n] = function () { }; });          // the hill is still behind the pines
    else { var slab = function (T) { return function (x) { x.drawImage(T, D * HILL - self.pad, 0, T.w, T.h); }; }; v.snowTop = slab(this.slabs[0]); v.ramp = function () { }; v.snowFront = slab(this.slabs[1]); }
    v.snowAir = function () { }; v.reduced = this.o.reduced; v.draw(this.t, null, e2, true);
    ['sky', 'distance', 'woodsBehind', 'snowTop', 'snowFront', 'front', 'ramp', 'lights', 'stand', 'judges', 'snowAir'].forEach(function (n) { delete v[n]; });
    x.restore(); x.setTransform(this.d, 0, 0, this.d, 0, 0); this.flakes(x, e2);
  };
  R.flakes = function (x, c) { var s = tr(this) / this.k, P = this.P, on = smooth((s - 170) / 420), v = this.v, W = this.W, H = this.H, t = v.reduced ? 3 : v.t, i, n = P.air || v.air.length; if (!on) return; x.fillStyle = 'rgb(' + P.flake + ')'; for (i = 0; i < n; i++) { var f = v.air[i], z = f[2], a = clamp(on * 1.6 - 0.6 * i / n, 0, 1); if (!a) continue; x.globalAlpha = 0.66 * z * a; x.beginPath(); x.arc(mod(f[0] * (W + 40) - c.x * v.PX * 0.30 * z + Math.sin(t * 0.7 + i) * 9, W + 40) - 20, mod(f[1] * H + t * 24 * z + c.y * v.PX * 0.30 * z, H), 1.6 * z, 0, TAU); x.fill(); } x.globalAlpha = 1; };

  /* ---------- one sky for the whole way ---------- */
  R.sky = function (x) {
    var W = this.W, H = this.H, h = this.h, A = this.A, B = this.B, v = this.v, t = this.t, hor = this.hor, self = this, wet = this.to === 'diving' || this.to === 'summer', a0 = Scene.SKIES.summer[this.a2], b0 = Scene.SKIES.summer[this.b2];
    var one = function (P, alpha) { if (alpha <= 0) return; x.globalAlpha = alpha; x.fillStyle = vgrad(x, 0, hor - 40, [[0, P.sky[0]], [0.42, P.sky[1]], [0.80, P.sky[2]], [1, P.sky[3]]]); x.fillRect(0, 0, W, H); S.clouds.call({ pal: P, reduced: false, cam: 0 }, x, W, hor, t); x.globalAlpha = 1; };
    var pa = [W * a0.sunAt[0], hor * a0.sunAt[1]], pb, up = 1, sun = 1; if (h >= 1 && !wet) { v.cam = this.eyeN; AV.sky.call(v, x); this.sunX = -999; this.sunY = 0; return; }          /* the hour has come: only the game's own sky */ if (h < 1) one(A, 1);
    if (wet) { pb = [W * b0.sunAt[0], hor * b0.sunAt[1]]; one(this.B, h); }
    else if (h > 0) { var orb = v.orb; v.orb = function () { }; x.globalAlpha = h; v.cam = this.eyeN; AV.sky.call(v, x); v.orb = orb; x.globalAlpha = 1; if (Venue.P.sun) { AV.sky.length; pb = [W * Venue.P.sun[0] - this.eyeN.x * 0.3, Math.max(120, v.hz * Venue.P.sun[1] + (this.eyeN.y - 4) * 1.2)]; } else { pb = [W * 0.56, H * 0.74]; sun = 0; } }
    // the sun goes from its place in the one sky to its place in the other; or it goes down, and there is a moon
    var q = sun ? h : ease(h / 0.92), sx = this.sunX = lerp(pa[0], pb ? pb[0] : pa[0], q), sy = this.sunY = lerp(pa[1], pb ? pb[1] : pa[1], sun ? q : Math.pow(q, 1.25)), g = Math.max(330, W * 0.5); x.globalAlpha = 1 - h; if (h < 1) x.drawImage(this.glows[0], sx - g / 2, sy - g / 2, g, g); if (sun && h > 0) { x.globalAlpha = h; x.drawImage(this.glows[1], sx - g / 2, sy - g / 2, g, g); } x.globalAlpha = 1;
    x.fillStyle = sun ? mix(A.sun, this.B.sun, h) : mix(A.sun, '#ffd9a0', h); x.beginPath(); x.arc(sx, sy, 17, 0, TAU); x.fill();
    if (!sun) { x.globalAlpha = smooth((h - 0.62) / 0.38); if (x.globalAlpha > 0) { v.cam = this.eyeN; AV.orb.call(v, x); } x.globalAlpha = 1; }
  };

  /* ---------- one frame ---------- */
  R.leave = function (t) {
    if (this.off !== undefined || t >= this.ends - this.out) return false;
    if (!this.v.scene) { this.draw(t); if (t >= this.stop) { var self = this; this.p0 = this.p; this.last = this.aside(function (x) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 9999, 9999); x.setTransform(self.d, 0, 0, self.d, 0, 0); self.over(x, t); }); } else { this.p0 = -1; var c = this.last = document.createElement('canvas'); c.width = this.v.c.width; c.height = this.v.c.height; c.getContext('2d').drawImage(this.v.c, 0, 0); } }
    this.off = t; this.ends = t + this.out; if (this.o.left) this.o.left(t, this.ends); return true;
  };
  R.moment = function (t) { this.t = t; this.D = this.left(t); this.h = this.from === 'none' ? 1 : clamp(t / (this.stop * this.light), 0, 1); this.N = between(this.A, this.B, this.h); this.v.now = t; this.p = this.push(t); this.eye = this.v.scene ? this.land() : this.eyeAt(this.p); };
  R.closer = function (x, z) { var y = this.v.scene ? this.hor - 6 * this.k : this.to === 'aerials' ? this.H * 0.56 : this.hor; x.translate(this.W / 2, y); x.scale(z, z); x.translate(-this.W / 2, -y); };
  // how far the plain colour has come down: the game's own curve, the one browsers call 'ease'
  function cover(c) { if (c <= 0) return 0; if (c >= 1 - 1e-6) return 1; for (var u = c, i = 0; i < 8; i++) u -= (0.75 * u * (1 - u) + u * u * u - c) / (0.75 - 1.5 * u + 3 * u * u); return 0.3 * u * (1 - u) * (1 - u) + 3 * u * u * (1 - u) + u * u * u; }
  // The courses. One picture, the postcard, goes on living while the plain colour comes down over all of it, the white edge too; then there is only the plain colour. It begins at the end of the pause, or at a tap, whenever that is. Nothing else is ever drawn here
  R.course = function (w) {
    var x = this.x, t = this.o.reduced ? this.step - 0.001 : w, a = cover((w - (this.off !== undefined ? this.off : this.o.reduced ? this.ends - this.out : this.step)) / this.out);
    if (a < 1) { this.moment(t); this.v.draw(t, null, this.eye, true); x.setTransform(this.d, 0, 0, this.d, 0, 0); this.over(x, t); this.line(x, t, 1 - this.card(t)); this.title(x, t, 1); this.mat(x, t, 1); } else { this.t = t; x.setTransform(this.d, 0, 0, this.d, 0, 0); }
    if (a > 0) { x.globalAlpha = a; x.fillStyle = this.plain; x.fillRect(0, 0, this.W, this.H); x.globalAlpha = 1; }
  };
  R.draw = function (t) {
    var x = this.x, v = this.v, q, off = this.off, w = t; this.w = w; if (this.o.reduced) t = this.step + Math.max(-0.001, t - this.ends + OUT);          // w: the second we were given. Without motion the picture's own second stands still until the cut, and goes on from there: r.t
    x.lineCap = 'butt'; x.lineJoin = 'miter'; x.globalAlpha = 1;          // nothing is left over from the frame before
    if (v.scene) { this.course(w); return; } if (v.g) v.cut = t >= this.step || off !== undefined && w >= off;
    if (off !== undefined && w >= off) {          // somebody tapped
      q = 1 - smooth((w - off) / OUT);
      if (this.p0 >= 0 && q > 0) {          // from the postcard: the place comes the rest of the way at once, so that it is never seen twice, while what is before it goes
        this.moment(t); this.p = this.o.reduced ? 1 : lerp(1, this.p0, q); this.eye = this.eyeAt(this.p); v.draw(t, null, this.eye, true); x.setTransform(this.d, 0, 0, this.d, 0, 0); x.save(); x.globalAlpha = q; this.closer(x, (1 + NEAR * this.p) / (1 + NEAR * this.p0)); x.drawImage(this.last, 0, 0, this.W, this.H); x.restore(); this.title(x, this.stop, q); this.mat(x, this.stop, q); return;
      }
      v.now = this.t = t; if (v.wear) v.wear(); v.draw(t, null, this.eye1, true); if (q > 0) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = q; x.drawImage(this.last, 0, 0); x.globalAlpha = 1; x.setTransform(this.d, 0, 0, this.d, 0, 0); } return;
    }
    this.moment(t); if (this.D <= 0) v.draw(t, null, this.eye, true); else (this['show_' + this.to] || this['show_' + land_(this.to)]).call(this, this.eye);          // when it has arrived this is the game's scene, and nothing else
    x.setTransform(this.d, 0, 0, this.d, 0, 0); if (t < this.step) { this.over(x, t); this.line(x, t, 1 - this.card(t)); this.title(x, t, 1); this.mat(x, t, 1); return; }
    // the cut: what is before the game's picture goes, all together, and is still coming nearer while it goes
    q = 1 - smooth((t - this.step) / OUT); if (q <= 0) return; x.save(); x.globalAlpha = q; this.closer(x, (1 + NEAR * this.p) / (1 + NEAR * this.push(this.step))); x.drawImage(this.held, 0, 0, this.W, this.H); x.restore(); this.title(x, t, q); this.mat(x, t, q);
  };
  // what is before the game's scene
  R.over = function (x, t) {
    var self = this, D = this.D, v = this.v, eye = this.eye; if (D > 0) this.near.forEach(function (n) { if (n.pace < 1) self.put(n); });
    // somebody stands on the high board, quite still, before anything
    if (this.to === 'diving') { x.save(); if (D > 0) { x.beginPath(); x.rect(Math.max(-9, this.at(-this.trunk, 1)), 0, this.W * 2, this.H); x.clip(); } v.eye = { view: 'live', x: eye.x - D * POOL / eye.s, y: eye.y, s: eye.s }; v.athlete(x, Object.assign(Dance.stand(BODY.still, -0.75, DiveJump.TOP, 0, DiveJump.B), { lost: false }), { main: RED }, false); x.restore(); }
    if (this.stand) this.firs(x); x.save(); if (this.p > 0 && (v.scene || !this.o.reduced)) this.closer(x, 1 + NEAR * this.p); this.verge(x); if (D > 0) this.near.forEach(function (n) { if (n.pace >= 1) self.put(n); }); this.kerb(x); this.shades(x); this.travellers(x, t); this.front(x); x.restore();
  };
  R.put = function (n) { var px = this.at(n.s, n.pace), T = n.T.get ? n.T.get(this.h) : n.T, x = this.x, y = n.y - T.h, s = tr(this) / this.k; if (px >= this.W || px <= -T.w) return; x.drawImage(T, px, y, T.w, T.h); if (n.lit) n.lit.forEach(function (q) { var a = smooth((s - q.s) / 60); if (a > 0) { x.save(); x.globalAlpha = a; x.drawImage(q.c, px + q.x, y + q.y, q.c.w, q.c.h); x.restore(); } }); };

  /* ---------- the trees at the road, on the snow ---------- */
  /* At the pool the diving tower is the upright that answers the van. On the snow everything lies flat, so a tall fir stands at the far side of the road. It comes in with the road and is in its place when the wheels stand.
     van: how far to the right of its usual place the van stops, to leave room. at: where a trunk is when all has come to rest, from the middle of the picture. Both in pixels of a phone 390 wide.
     high: metres. slim: how wide for its height. cast: which one. lean: a little out of the plumb. far: metres from us, if it does not stand at the road (8.8) but out on the field.
     The first is the one that is used; the others were tried */
  var STAND = [{ van: 0, firs: [] },
    { van: 24, firs: [{ at: -142, high: 12.7, slim: 0.225, cast: 9, lean: -0.012 }, { at: 128, far: 20, high: 4.0, slim: 0.40, cast: 3, lean: 0.015 }] },
    { van: -6, firs: [{ at: 152, high: 13.4, slim: 0.235, cast: 4, lean: 0.010 }, { at: -146, far: 21, high: 4.0, slim: 0.40, cast: 12, lean: -0.020 }] },
    { van: 34, firs: [{ at: -122, high: 13.0, slim: 0.225, cast: 7, lean: 0.010 }, { at: -166, high: 8.2, slim: 0.27, cast: 2, lean: -0.016 }] }
  ], FIRST = 1;
  function stand_(o) { return STAND[o.trees === undefined || o.trees === null ? FIRST : o.trees] || STAND[0]; }
  // the game's own fir, by its own rule (spruce and its snow in art.js), but seen from so much nearer: more boughs and finer ones, a middle tone where the light falls, and the snow lies in tapering pads. tone, snow: left out for the shade
  function fir(x, cx, y, h, w, cast, color, tone, snow) {
    var n = clamp(Math.round(h / 13.5), 7, 26), r = rng(cast * 31 + 3), q = rng(cast * 77 + 9), g = h * 0.935 / n, foot = Math.max(1, w * 0.042), i, s, half = [[], []];
    for (i = 1; i <= n; i++) for (s = 0; s < 2; s++) half[s].push(w / 2 * Math.pow(i / n, 0.88) * lerp(0.80, 1.10, r()) * (n > 9 && r() < 0.10 ? 0.72 : 1));
    var Y = function (i) { return y - h + g * i; }, side = function (s) { var L = []; for (var i = 1; i <= n; i++) { var a = half[s > 0 ? 1 : 0][i - 1]; L.push([cx + s * a, Y(i) + g * 0.22], [cx + s * a * lerp(0.54, 0.68, r()), Y(i) - g * 0.06]); } return L; };
    var A = side(1), B = side(-1).reverse(); x.fillStyle = color; x.beginPath(); x.moveTo(cx, y - h); A.forEach(function (p) { x.lineTo(p[0], p[1]); });
    [[foot, y - h * 0.07], [foot, y + 2], [-foot, y + 2], [-foot, y - h * 0.07]].forEach(function (p) { x.lineTo(cx + p[0], p[1]); }); B.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.closePath(); x.fill(); if (!snow) return;
    // a pad on a bough: from a to b of its length, d thick in the middle, and how far below the bough above it lies
    var pad = function (i, s, a, b, d, low, c) { var l = half[s > 0 ? 1 : 0][i - 1], y0 = Y(i) - g * (1 - low), x0 = cx + s * l * a, x1 = cx + s * l * b, y1 = y0 + g * (0.95 - low) * 1.12, mx = (x0 + x1) / 2; x.fillStyle = c; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(mx + s * l * 0.06, y0 + (y1 - y0) * 0.30, x1, y1); x.quadraticCurveTo(mx, y0 + (y1 - y0) * 0.62 + d, x0, y0); x.fill(); };
    x.save(); x.globalCompositeOperation = 'source-atop';
    for (i = 2; i <= n; i++) { var u = i / n; pad(i, 1, -0.10, 1.0, g * 0.95, 0.30, tone); if (q() < 0.55) pad(i, -1, 0.25, 0.92, g * 0.45, 0.42, rgba(tone, 0.7)); }
    for (i = 1; i <= n; i++) { u = i / n; var a = lerp(0.12, 0.42, q()), b = lerp(0.70, 0.90, q()), d = lerp(0.24, 0.46, q()) * lerp(0.8, 1.05, u), c = q(); if (c > 0.16) pad(i, 1, a, b, g * d, 0.36, rgba(snow, 0.95)); if (c < 0.62) pad(i, -1, a + 0.22, b, g * d * 0.7, 0.42, rgba(snow, 0.30)); }
    x.restore();
  }
  // each one is painted once, as large as it will be at the end. Its top stays clear of the title: on a short screen the trees are shorter
  R.plant = function () {
    var self = this, k = this.k, hz = this.hor - 6 * k, rise = this.road - hz, Z0 = 300 / 34, P = this.v.P, d = this.d, y0 = this.lip + 11 * k, tone = mix(P.tree, P.near, P.night ? 0.55 : 0.62);
    this.stand = stand_(this.o).firs.map(function (q) {
      var Z = q.far || Z0 * rise / (y0 - hz), z = Z / (Z - IN), base = hz + rise * Z0 / Z * z, h = Math.min(q.high * 300 * k / Z * z, q.far ? base - self.hor - 13 * k : base - self.wordB - 62 * k), w = h * q.slim, wide = w * 1.3 + 16;
      var make = function (color, tone, snow) { return tile(wide, h + 12, d, function (x) { x.translate(wide / 2, h + 6); x.transform(1, 0, -q.lean, 1, 0, 0); fir(x, 0, 0, h, w, q.cast, color, tone, snow); }); };
      return { Z: Z, pace: q.far ? Z0 / Z : 1, x: q.at * k / z, y: (base - hz) / z, end: z, T: make(P.tree, tone, P.snowOn), S: make('rgb(' + P.shadow + ')') };
    }).sort(function (a, b) { return b.Z - a.Z; });
  };
  // where the foot of one is now, and how large it is
  R.spot = function (q) { var z = q.Z / (q.Z - IN * this.p); return [this.W / 2 + q.x * z + this.D * q.pace, this.hor - 6 * this.k + q.y * z, z / q.end]; };
  function set_(x, T, p) { x.drawImage(T, p[0] - T.w * p[2] / 2, p[1] - (T.h - 6) * p[2], T.w * p[2], T.h * p[2]); }
  function lay(x, T, p) { x.save(); x.translate(p[0], p[1]); x.transform(1, 0.05, 1.4, -0.34, 0, 0); set_(x, T, [0, 0, p[2]]); x.restore(); }          // the shade falls as in the game: to the left and towards us
  R.firs = function (x) { var self = this, night = this.v.P.night; this.stand.forEach(function (q) { var p = self.spot(q); if (p[0] - q.T.h * 0.3 > self.W || p[0] + q.T.w < 0) return; if (q.pace < 1) { x.globalAlpha = night ? 0.24 : 0.17; lay(x, q.S, p); x.globalAlpha = 1; } set_(x, q.T, p); }); };
  // the shade of those at the road lies over the bank and the road, and under the van
  R.shades = function (x) { var self = this, k = this.k; if (!this.stand) return; x.save(); x.beginPath(); x.rect(-9, this.lip - 5 * k, this.W + 18, this.foot - this.lip + 9 * k); x.clip(); x.globalAlpha = this.v.P.night ? 0.20 : 0.14; this.stand.forEach(function (q) { if (q.pace === 1) lay(x, q.S, [self.W / 2 + q.x + self.D, self.hor - 6 * k + q.y - 8 * k, 1 / q.end]); }); x.restore(); };

  /* ---------- the edge of the land, the road, and what stands along it ---------- */
  function wave(u, k) { return (2.5 * Math.sin(u / 61) + 1.6 * Math.sin(u / 23 + 1)) * k; }
  R.verge = function (x) {
    var self = this, W = this.W, k = this.k, N = this.N, y = this.lip, r = this.road, A = this.A, BS = this.BS, P = this.P, stone = mix(mix(mix(N.sky[2], N.sky[3], 0.62), N.far[0], 0.16), CREAM, 0.30), end = mix(N.sky[3], CREAM, 0.75), grass = mix(N.near, N.mid[1], 0.16), i, u;
    this.stone = stone; this.end = end; this.tar = mix(mix(stone, N.far[0], 0.46), N.near, lerp(0.12, 0.34, N.lamp * (this.snowy ? this.h : 0)));
    this.verges.forEach(function (q, n) { var a = Math.max(-9, self.at(q.s, 1)), nx = self.verges[n + 1], b = nx ? Math.min(W + 9, self.at(nx.s, 1)) : W + 9, D = self.D; if (b <= a) return; x.save(); x.beginPath(); x.rect(a, 0, b - a, self.H); x.clip();
      if (q.kind === 'grass') { x.fillStyle = grass; x.beginPath(); x.moveTo(a - 9, r); for (u = a - 9; u <= b + 9; u += 6) x.lineTo(u, y + wave(u - D, k)); x.lineTo(b + 9, r); x.fill(); x.strokeStyle = mix(N.mid[1], N.sky[3], 0.25); x.lineWidth = 1.6 * k; x.beginPath(); for (u = a - 9; u <= b + 9; u += 6) x.lineTo(u, y + wave(u - D, k)); x.stroke(); }
      if (q.kind === 'stone') { x.fillStyle = stone; x.fillRect(a, y, b - a, r - y); x.fillStyle = end; x.fillRect(a, y - 1.5 * k, b - a, 3.6 * k); x.strokeStyle = rgba(N.near, 0.10); x.lineWidth = 1; x.beginPath(); for (u = mod(D, 150 * k) - 150 * k; u < W + 60; u += 150 * k) { x.moveTo(u + 6 * k, y + 2 * k); x.lineTo(u - 14 * k, y + 17 * k); } x.stroke(); }
      if (q.kind === 'bridge') { x.fillStyle = mix(mix('#c8644f', N.near, 0.5), N.tree, 0.25); x.fillRect(a, y + 2 * k, b - a, r - y); x.fillStyle = mix('#e8866a', N.sky[3], 0.30); x.fillRect(a, y + 1 * k, b - a, 2.4 * k); }
      if (q.kind === 'snow') self.snowbank(x, a, b);
      x.restore(); });
  };
  // the snow the plough has left between the hill and the road
  R.snowbank = function (x, a, b) { var k = this.k, P = this.P, y = this.lip, D = this.D, s0 = this.at(this.verges[this.verges.length - 1].s, 1), f = function (u) { return y + 12 * k - (17 * k + 0.5 * wave(u - D, k)) * smooth((u - s0) / (100 * k)) + 2.4 * k * Math.sin((u - D) / 37); }, u; x.fillStyle = vgrad(x, y - 8 * k, y + 20 * k, [[0, mix(P.cut[1], P.cut[0], 0.35)], [1, P.cut[2]]]); x.beginPath(); x.moveTo(a - 6, y + 40 * k); for (u = a - 6; u <= b + 6; u += 6) x.lineTo(u, f(u)); x.lineTo(b + 6, y + 40 * k); x.fill(); x.strokeStyle = P.lit2; x.lineWidth = 2 * k; x.beginPath(); for (u = a - 6; u <= b + 6; u += 6) x.lineTo(u, f(u)); x.stroke(); };
  R.kerb = function (x) {
    var self = this, W = this.W, k = this.k, N = this.N, y1 = this.lip + 17 * k, tar = this.tar; x.fillStyle = vgrad(x, y1, this.foot + 24 * k, [[0, tar], [1, mix(tar, N.near, 0.22)]]); x.fillRect(-9, y1, W + 18, this.H - y1);
    this.verges.forEach(function (q, n) { var a = Math.max(-9, self.at(q.s, 1)), nx = self.verges[n + 1], b = nx ? Math.min(W + 9, self.at(nx.s, 1)) : W + 9; if (b <= a) return; x.fillStyle = q.kind === 'stone' ? self.end : q.kind === 'snow' ? self.P.lit2 : mix(tar, CREAM, 0.42); x.fillRect(a, y1 - 2 * k, b - a, 2.2 * k); }); x.fillStyle = 'rgba(' + N.shadow + ',.16)'; x.fillRect(-9, y1 + 0.2 * k, W + 18, 3.6 * k);
    // the light of the van's own lamps: brightest at the lamp, short, and without an edge
    if (N.lamp > 0.02) {
      if (!this.beam) this.beam = tile(240, 120, 1, function (x) { var cone = function (tilt, flat, a, len) { x.save(); x.translate(8, 24); x.rotate(tilt); x.scale(1, flat); var g = x.createRadialGradient(0, 0, 0, len * 0.46, 0, len * 0.54); g.addColorStop(0, 'rgba(255,228,176,' + a + ')'); g.addColorStop(0.35, 'rgba(255,226,170,' + a * 0.42 + ')'); g.addColorStop(0.7, 'rgba(255,226,170,' + a * 0.10 + ')'); g.addColorStop(1, 'rgba(255,226,170,0)'); x.fillStyle = g; x.beginPath(); x.arc(len * 0.46, 0, len * 0.54, 0, TAU); x.fill(); x.restore(); }; cone(0.24, 0.30, 0.62, 150); cone(0.36, 0.16, 0.50, 120); });
      var z = this.s / 42, at = this.van.beam || [2.52, 0.90]; x.save(); x.globalAlpha = smooth(N.lamp * 1.3 - 0.2); for (var i = 0; i <= this.duo; i++) x.drawImage(this.beam, this.cx - i * this.apart_() + at[0] * this.s - 8 * z, this.road - at[1] * this.s - 24 * z, 240 * z, 120 * z); x.restore();
    }
  };
  // the foot of the picture, nearer than the road: a dark bank with grasses, the girder of the bridge, a bank of snow. The line lies on it
  R.front = function (x) {
    var self = this, W = this.W, H = this.H, k = this.k, N = this.N, y0 = this.foot, s = tr(this), P = this.P, wet = mix(mix(N.ground[3], N.tree, 0.35), N.near, 0.05), u, V = this.verges, near = function (q) { return W - (s - (q.s - 60) * k) * 1.35; };
    V.forEach(function (q, n) { if (n && q.kind !== 'snow' && q.kind !== 'bridge') return; var nx = V.filter(function (e, m) { return m > n && (e.kind === 'snow' || e.kind === 'bridge'); })[0], a = Math.max(-9, near(q)), b = nx ? Math.min(W + 9, near(nx)) : W + 9; if (b <= a) return; x.save(); x.beginPath(); x.rect(a, 0, b - a, H + 9); x.clip();
      var f = function (u) { var w = (u + s * 1.35) / k; return y0 + (22 - 22 + 5 * Math.sin(w / 1560 * TAU * 3) + 3 * Math.sin(w / 1560 * TAU * 7 + 1)) * k; };
      if (q.kind === 'bridge') { x.fillStyle = wet; x.fillRect(a, y0 - 6 * k, b - a, H); x.fillStyle = mix(wet, '#c8644f', 0.55); x.fillRect(a, y0 - 7 * k, b - a, 3 * k); }
      else { var day = mix(N.near, N.sky[1], 0.30), C = q.kind === 'snow' && (P.foot || [P.cut[2], P.cut[3], P.cut[4]]).map(function (c, i) { return n ? mix(mix(day, i ? N.near : N.sky[2], i ? 0.25 * i : 0.25), c, smooth(self.h * 1.15)) : c; }), g = C ? vgrad(x, y0 - 6 * k, H, [[0, C[0]], [0.30, C[1]], [1, C[2]]]) : wet; if (q.kind !== 'snow') { x.strokeStyle = x.fillStyle = wet; x.lineCap = 'round'; [150, 660, 1230].forEach(function (c, m) { var r = rng(31 + m), px = mod((c * k - s * 1.35), 1560 * k) - 60 * k; for (var i = 0; i < 9; i++) { var uu = px + (r() - 0.5) * 36 * k, h = (7 + r() * r() * 25) * k, e = (0.10 + 0.40 * r()) * h * (r() < 0.25 ? -1 : 1), fy = f(uu); x.lineWidth = (1.2 + r() * 0.9) * k; x.beginPath(); x.moveTo(uu, fy + 6); x.quadraticCurveTo(uu, fy - h * 0.7, uu + e, fy - h); x.stroke(); if (h > 19 * k) { x.beginPath(); x.ellipse(uu + e, fy - h - 2, 1.7 * k, 4.6 * k, e / h, 0, TAU); x.fill(); } } }); }
        x.fillStyle = g; x.beginPath(); x.moveTo(a - 6, H + 9); for (u = a - 6; u <= b + 6; u += 6) x.lineTo(u, f(u)); x.lineTo(b + 6, H + 9); x.fill(); x.strokeStyle = q.kind === 'snow' ? rgba(P.lit2, 0.55) : mix(N.near, N.mid[1], 0.30); x.lineWidth = 1.8 * k; x.beginPath(); for (u = a - 6; u <= b + 6; u += 6) x.lineTo(u, f(u) + 0.6); x.stroke(); }
      if (n && q.kind) { u = near(q); if (u > -40 && u < W + 40) { x.fillStyle = mix(wet, N.sky[2], 0.07); x.fillRect(u, y0 - 11 * k, 20 * k, H); x.fillStyle = mix(wet, N.sky[3], 0.30); x.fillRect(u, y0 - 12 * k, 20 * k, 2.4 * k); } }
      x.restore(); });
  };

  /* ---------- the van and everybody in it ---------- */
  function pose(o) { var e = {}, B = { torso: [0.02, 0, 0], head: [0, 0, 0], sh0: [0, 0, 0.14], el0: [-0.18, 0, 0], sh1: [0, 0, -0.14], el1: [-0.18, 0, 0], hip0: [0, 0, 0.05], kn0: [0, 0, 0], hip1: [0, 0, -0.05], kn1: [0, 0, 0], lift: 0, spin: 0 }, n; for (n in B) e[n] = o[n] || B[n]; return e; }
  var BODY = { still: pose({}), up: pose({ torso: [-0.05, 0, 0], head: [-0.26, 0, 0], hip1: [0.02, 0, -0.10] }) };
  function walk(q) { var s = Math.sin(q), c = Math.cos(q); return pose({ torso: [0.10, 0, 0], head: [-0.06, 0, 0], sh0: [0.55 * s, 0, 0.10], el0: [-0.45, 0, 0], sh1: [-0.55 * s, 0, -0.10], el1: [-0.45, 0, 0], hip0: [-0.50 * s, 0, 0.03], kn0: [0.12 + 0.62 * Math.max(0, c), 0, 0], hip1: [0.50 * s, 0, -0.03], kn1: [0.12 + 0.62 * Math.max(0, -c), 0, 0] }); }
  R.travellers = function (x, t) {
    var self = this, D = this.D, N = this.N, s = this.s, k = this.k, b = (t - this.stop) / H1, sp = this.pace(t), br = this.lean(t), dark = mix(this.dark[0], this.dark[1], this.h), ev = this.o.event || 'still', dog = this.to === 'diving' && this.people.length < 8, door = ev === 'out' ? smooth(b / 0.42) : 0, out = clamp((b - 0.34) / 0.64, 0, 1), quiet = this.van.base ? 0.6 : 1;
    this.people[0].gone = door > 0.5; this.body.diverIn = [dark, dark];
    var van = function (px, people, late, after) { self.van.draw(x, px, self.road, s, { to: self.to, land: land_(self.to), load: self.venue.load, season: self.venue.season, bump: self.bumps(t, after), pal: N, lamp: N.lamp, dark: dark, people: people, t: t, roll: (self.all - D) / s, speed: sp, brake: br, sink: 0.007 * quiet * self.sway(t, late + 0.35), dip: 0.024 * br + 0.0045 * quiet * self.sway(t, late), swing: function (lag) { return { sway: self.sway(t, late + lag), lean: self.lean(t - 0.45 * lag), breath: Math.sin(TAU * (t - 1.7 * lag) / Scene.STROKE) }; }, door: late ? 0 : door, slip: (self.to === 'aerials' ? 0.08 : 0.30) * smooth((b + 0.25) / 0.5), look: smooth((b - 0.1) / 0.8), dog: dog && !late }); };
    if (this.duo) van(this.cx - this.apart, this.others, 0.42, this.apart / this.speed); van(this.cx, this.people, 0, 0);
    // event: 'out'. One gets out and stands by the door, within a beat. Left out: it hurries the pause. Everybody stays, leans forward once with the van, and looks up
    if (door > 0.5) { var g = smooth(out), px = this.cx + lerp(1.52, 2.96, g) * s, drop = lerp(0.40, 0, smooth(out / 0.45)), p = Dance.mix(walk(1.2 + out * 5.0), BODY.still, smooth((out - 0.55) / 0.45)), turn = smooth((out - 0.45) / 0.55); this.shade(x, px, this.road + 7 * k, 1.75 * s); this.figure(x, px, this.road + 7 * k - drop * s, p, lerp(0, -118, turn), this.people[0].main); }
  };
  R.shade = function (x, px, y, h, w) { w = w || 0.13 * h; x.fillStyle = 'rgba(' + this.N.shadow + ',.22)'; poly(x, [[px + w, y], [px - w, y], [px - w - h * 0.75, y + h * 0.30], [px + w - h * 0.75, y + h * 0.33]]); };
  // the game's own athlete, as large as the van asks for
  R.figure = function (x, px, y, p, facing, main) { var v = this.body, z = this.s * 0.80; x.save(); x.translate(px - this.W / 2, y - this.H / 2); v.pr = v.home; v.eye = { x: 0, y: 0, s: z }; v.athlete(x, Object.assign(Dance.stand(p, 0, 0, facing, DiveJump.B), { lost: false }), { main: main }, false); x.restore(); };

  /* ---------- the name of the place, as the first page has its own; and the line ---------- */
  // The whole word at once, in one place: it comes while the van comes to rest, is full when the wheels stand, and goes with the cut. The names of all the sports have one size and one place, between the sun and the flag.
  // It is painted once, with its shadow, a little larger than it will ever be shown, so that it stays sharp while we move in.
  R.words = function () {
    var o = this.o, x = this.x, W = this.W, H = this.H, j, F = 'Jost, "Avenir Next", "Segoe UI", sans-serif', set = function (x, s, f, z, space, gap) { x.font = f + ' ' + z + 'px ' + F; var a = 0, L = []; for (j = 0; j < s.length; j++) { L.push([s[j], a]); a += x.measureText(s[j]).width + space + (s[j] === ' ' ? gap || 0 : 0); } return { L: L, w: a - space }; };
    var widest = Math.max.apply(null, ['summer', 'winter', 'aerials', 'diving'].map(function (n) { return set(x, VENUE[n].name, 400, 100, 13).w; })), z = Math.min(100 * Math.min(W * 0.78, 560) / widest, H * (W > H ? 0.16 : 0.087)) * Math.min(1, 1.08 * widest / set(x, name_(o.to), 400, 100, 13).w), y = o.place === 'middle' ? H * PLACE.middle : foot(W, H), d = this.d * (1 + WORD);
    if (o.place !== 'middle') y = this.clear(y, z, set(x, name_(o.to), 400, z, z * 0.13).w, set(x, 'SPORT 4 OF 4', 500, z * 0.29, z * 0.075, z * 0.03).w); this.word = tile(W, z * 2.6, d, function (x) { x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(15,28,60,.42)'; x.shadowBlur = 18 * d; x.shadowOffsetY = 2 * d; var line = function (s, f, z, space, gap, y) { var m = set(x, s, f, z, space, gap), a = (W - m.w) / 2; m.L.forEach(function (q) { x.fillText(q[0], a + q[1], y); }); }; line(name_(o.to), 400, z, z * 0.13, 0, z * 1.9); line('SPORT ' + (o.next + 1) + ' OF ' + o.sports.length, 500, z * 0.29, z * 0.075, z * 0.03, z * 0.94); }); this.wordB = y; this.wordY = y - z * 1.9; this.wordC = y - z * 0.36;
  };
  // The arrival becomes a postcard: the white edge of the replays comes in from the four sides while the word comes up; one gesture, one curve, half a heartbeat, and both are there on the beat on which the wheels stand
  R.card = function (t) { return smooth((t - this.stop + H1 / 2) / (H1 / 2)); };
  // Its corners stand clear of the round corners of a phone's glass (up to 62 pixels), also when nobody has told us of the notch: 52 at the two short sides, as the replays have it. Larger screens have no such corners
  R.mat = function (x, t, on) {
    var a = this.card(t), W = this.W, H = this.H, phone = Math.min(W, H) < 500, up = phone && H > W, flat = phone && W > H, s = this.safe, rim = function (n) { return up ? Math.max(MAT + n, 52) : flat ? Math.max(MAT + n, 14) : MAT + n; }, w = (flat ? Math.max(MAT, 52) : MAT) * a, u = rim(s[0]) * a, d = rim(s[1]) * a; if (a <= 0 || on <= 0) return; x.save(); x.globalAlpha = on; x.fillStyle = PAPER; x.beginPath(); x.rect(0, 0, W, H); x.rect(w, u, W - 2 * w, H - u - d); x.fill('evenodd'); x.restore(); };
  /* The second van speaks, in the postcard, when the title has been read. It is lettering, in the title's own typeface and with its shadow, smaller and uneven: the letters come out of the van's window one after another and stand over the road; they are still for a moment; and then each of them
     crouches, springs and dives out of the picture, like the divers of the game, in the order in which they are read. The last one thinks about it a little longer.
     All of it is reckoned from the second we were given. Where motion is reduced the words are simply there, one and then the other; a tap stops their clock */
  var DIVES = [180, 540, -180, 540, 180, -540];        // how far each turns: always head first at the end
  R.lettering = function () {
    var o = this.o, W = this.W, H = this.H, d = this.d, x = this.x, Z = Math.min(this.word.h / 2.6, 96) * (W > H ? 0.80 : 1), F = 'Jost, "Avenir Next", "Segoe UI", sans-serif', self = this, rows, low = this.road - 3.30 * this.s, n = 0, snow = o.to === 'winter' || o.to === 'biathlon'; if (!this.duo || !o.say) return;
    rows = o.say.map(function (say, r) { var z = Z * (r ? 1.06 : 0.70), tail = r ? (say.match(/(.)\1+$/) || [''])[0].length : 0, at = 0, L = say.split('').map(function (c, i) { var late = tail ? Math.max(0, i - (say.length - tail)) : 0, big = z * (1 + 0.17 * late) * (r ? 1 : 1 + 0.05 * Math.sin(i * 2.3)); x.font = '400 ' + big + 'px ' + F; var w = x.measureText(c).width, q = { c: c, z: big, w: w, x: at + w / 2, lean: ((i * 7 + r * 3) % 5 - 2) * 0.022, up: ((i * 5 + r) % 3 - 1) * 0.030 * z, late: late, row: r, i: i }; at += w + 0.045 * z; return q; }); return { L: L, w: at, z: z }; });
    this.say = []; rows.forEach(function (R_, r) {
      var y = low - (r ? 0 : rows[1] ? 1.02 * rows[1].z : 0), left = clamp(W / 2 - R_.w / 2 + (r ? 0.10 : -0.10) * R_.z, MAT + 8, W - MAT - 8 - R_.w); R_.L.forEach(function (q) { if (q.c === ' ') return;
        q.T = tile(q.w + q.z * 0.9, q.z * 1.9, d, function (g) { g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.font = '400 ' + q.z + 'px ' + F; g.fillStyle = '#fff'; g.shadowColor = snow ? 'rgba(24,44,88,.85)' : 'rgba(15,28,60,.55)'; g.shadowOffsetY = 2 * d; for (var k = snow ? 3 : 1; k > 0; k--) { g.shadowBlur = (snow ? [5, 12, 20][k - 1] : 14) * d; g.fillText(q.c, q.w / 2 + q.z * 0.45, q.z * 1.30); } });        // over snow the shade is laid three times, or white would be lost on white
        q.px = left + q.x; q.py = y - q.up - 0.35 * q.z; q.turn = DIVES[n % DIVES.length]; q.n = n++; self.say.push(q); }); });
  };
  R.speak = function (x, on) {
    var o = this.o, self = this, w = this.off !== undefined ? Math.min(this.off, this.w) : this.w, b = (w - (o.reduced ? 0 : this.stop)), H = this.H, s = this.s, ox = this.cx - this.apart_() + 1.30 * s, oy = this.road - 1.62 * s, all; if (!this.say || on <= 0 || b <= SAY.at[0] * H1) return; all = this.say.length;
    this.say.forEach(function (q) {
      var v = b - SAY.at[q.row] * H1 - 0.045 * q.i - 0.12 * q.late, a, e, px = q.px, py = q.py, turn = q.lean, sx = 1, sy = 1, u, h, f; if (o.reduced) { if (b < SAY.at[q.row] * H1) return; v = 9; } else if (v <= 0) return;
      e = clamp(v / 0.30, 0, 1); a = 1 - Math.pow(1 - e, 3); if (e < 1) { px = lerp(ox, q.px, a); py = lerp(oy, q.py, a) - Math.sin(Math.PI * a) * 0.35 * q.z; sx = sy = lerp(0.25, 1, a) * (1 + 0.10 * Math.sin(Math.PI * e)); turn += (1 - a) * -0.5; }
      u = o.reduced ? 0 : b - SAY.dive * H1 - 0.065 * q.n - (q.n === all - 1 ? 0.38 : 0);
      if (u > 0) {        // down on its knees, up on its toes, over, and away
        f = clamp(u / 0.13, 0, 1); h = 0.55 * q.z; if (f < 1) { sy = 1 - 0.20 * Math.sin(Math.PI / 2 * f); sx = 1 + 0.10 * f; py += 0.10 * q.z * f; }
        else { u -= 0.13; f = clamp(u / 0.20, 0, 1); py += u < 0.20 ? 0.10 * q.z * (1 - f) - h * (1 - (1 - f) * (1 - f)) : -h + (H - q.py + h + 1.2 * q.z) * Math.pow((u - 0.20) / 0.58, 2); if (py > H + q.z) return; sy = lerp(0.8, 1.06, f); sx = lerp(1.1, 0.97, f); f = clamp(u / 0.66, 0, 1); turn = lerp(q.lean, q.turn * Math.PI / 180, f * f * (3 - 2 * f)); px += (q.turn < 0 ? -0.35 : 0.45) * q.z * clamp(u / 0.78, 0, 1); }
      }
      x.save(); x.globalAlpha = on * Math.min(1, e * 3); x.translate(px, py); x.rotate(turn); x.scale(sx, sy); x.drawImage(q.T, -q.T.w / 2, -q.z * 0.95, q.T.w, q.T.h); x.restore();
    });
  };
  R.title = function (x, t, on) { this.speak(x, on); var a = on * this.card(t), z = 1 + WORD * (this.o.reduced ? 0 : this.p), T = this.word; if (a <= 0) return; x.save(); x.globalAlpha = a; x.translate(this.W / 2, this.wordC); x.scale(z, z); x.drawImage(T, -this.W / 2, this.wordY - this.wordC, this.W, T.h); x.restore(); };
  R.line = function (x, t, on) {
    var W = this.W, k = this.k, o = this.o, i; if (on <= 0) return; x.save(); x.globalAlpha = on;
    // the line: a dot for each sport of this cup, whichever they are. What has been travelled is full. It lays itself out: the stops share the width between them, never nearer to each other than LEG; a route too long for the screen goes by with the van, which then stays in the middle
    var ink = mix(mix(this.N.ground[3], this.N.tree, 0.35), this.P && this.P.foot ? this.P.foot[1] : '#101b44', this.snowy ? this.h : 0); x.globalAlpha = on; var N = o.sports.length, a0 = 40 * k, a1 = W - 40 * k, leg = N > 1 ? Math.max(LEG * k, (a1 - a0) / (N - 1)) : 0, long = leg * (N - 1), gone = clamp((this.all - this.D) / this.all, 0, 1), slip = N > 1 ? clamp(leg * (Math.max(0, o.next - 1) + (o.next > 0 ? gone : 0)) - (a1 - a0) / 2, 0, Math.max(0, long - (a1 - a0))) : 0, X = function (j) { return N > 1 ? a0 + j * leg - slip : W / 2; }, Y = function (px) { var w = (px - a0) / (a1 - a0); return this.H - 0.4 * this.safe[1] - (25 + 5 * Math.sin(w * 6.6 + 0.5) + 3 * Math.sin(w * 13 + 2)) * k; }.bind(this), way = function (a, b) { x.beginPath(); for (var q = 0; q <= 40; q++) x.lineTo(lerp(a, b, q / 40), Y(lerp(a, b, q / 40))); x.stroke(); };
    var from = X(Math.max(0, o.next - 1)), to = X(o.next), at = lerp(from, to, clamp((this.all - this.D) / this.all, 0, 1)), here = smooth((t - this.stop) / (0.5 * H1)); x.lineCap = 'round'; x.strokeStyle = 'rgba(255,246,234,.34)'; x.lineWidth = 2 * k; way(Math.max(-9, X(0)), Math.min(W + 9, X(N - 1))); x.strokeStyle = CREAM; x.lineWidth = 3 * k; way(Math.max(-9, X(0)), at);
    for (i = 0; i < N; i++) { var done = i < o.next || (i === o.next && here > 0), px = X(i); if (px < -20 || px > W + 20) continue; var r = (i === o.next ? 5.2 + 1.2 * here + 1.6 * Math.sin(Math.PI * here) : 4.6) * k; x.beginPath(); x.arc(px, Y(px), r, 0, TAU); x.fillStyle = done ? CREAM : ink; x.fill(); x.strokeStyle = done || i === o.next ? CREAM : 'rgba(255,246,234,.60)'; x.lineWidth = 2 * k; x.stroke(); }
    var sl = Math.atan2(Y(at + 3) - Y(at - 3), 6); x.save(); x.translate(at, Y(at) - 3 * k - here * 4 * k); x.rotate(sl * (1 - here)); this.van.sign(x, 0, 0, 25 * k, ink); if (this.duo) this.van.sign(x, -31 * k, 0, 25 * k, ink); x.restore(); x.restore();
  };
  window.Ride = Ride; Ride.VENUE = VENUE; Ride.PACE = PACE; Ride.HOLD = HOLD; Ride.SAY = SAY; Ride.ground = ground;
})();
