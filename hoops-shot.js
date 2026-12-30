/* Olympics Dash, Basketball: the shot, as sums. Nothing is drawn here, so it also runs in Node.
   As with a dive, a shot is worked out once from its plan (which kind, how many right, a seed) and from two taps, and then every phone can play the same shot.
   Metres and seconds. The middle of the ring is 0, 3.05, 0. x runs to the right as the shooter sees it, y is up, z goes away from the shooter, towards the seats behind the basket. */
(function (root) {
  'use strict';
  var G = 9.81, D = Math.PI / 180, TAU = Math.PI * 2;
  var RING = { y: 3.05, r: 0.2286 }, BALL = 0.121, BOARD = { z: 0.38, w: 1.83, lo: 2.90, hi: 3.97 }, BASE = 1.60, LINE = -4.19, NET = 0.43;
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function hash(s) { var h = 2166136261, i; s = String(s); for (i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; }

  /* ---------- how hard it is ----------
     The same for everybody, whatever they answered: right answers earn balls (shots), and in a dunk height and a better move, never a better chance.
     Both errors are counted in one measure: 1 is the edge of a shot that still goes in, in any direction. */
  /* Set so that an ordinary person makes three in four, in each of the three. Ordinary is a supposition, not a measurement: a tap lands 15 ms late on average and scatters by 65 ms (tests/hoops/odds.cjs prints what that comes to) */
  var EASE = {
    sway: 7.0,                   // how far the arms swing, to either side, when the nerves are at their worst
    calm: 0.60,                  // and what is left of that at the calmest
    breath: 4.6,                 // seconds from one calm moment to the next
    lap: 2.1,                    // seconds for once there and back
    three: 0.080,                // how many seconds before or after the top of the jump the second tap may come, with middling nerves
    dunk: 0.077
  };
  var SOONEST = 0.35;                                // the first tap counts from here
  var DIP = 0.34, REACH = 0.96, SOON = 0.44, LATE = 0.30;      // after the first tap: knees down, then up; REACH: full extension. SOON, LATE: when the last tap counts, before and after the right moment
  var FATE = 2.8, BEFORE = 0.26, CRAWL = 0.34;       // FATE: from the last tap until every phone shows how it ends. The ball is BEFORE seconds short of the ring until then, and has crawled through its last CRAWL seconds
  function WAIT(kind, s) { return s ? 4 : 7; }       // whoever has not begun by then shoots as they stand, and misses

  /* The arms swing as the sight of the rifle does (range.js): two slow waves that never quite repeat, and a small shiver on top, which is what nerves look like. A sum of t alone: every phone sees the same arms.
     x: to the side, in the measure above. y: up and down, for the eye only. roll: the ball leaning over the hand */
  function nerve(p, t) { return lerp(1, EASE.calm, 0.5 + 0.5 * Math.sin(p.n0 + t * TAU / EASE.breath)); }      // how large the swing is now, 1 at the worst: it comes and goes like a breath, and the line on the screen shows this number and no other
  function sway(p, t) {
    var a = p.a * nerve(p, t), w = p.p0 + t * TAU / p.lap, q = nerve(p, t); return { x: a * (0.80 * Math.sin(w) + 0.20 * Math.sin(2.7 * w + 1)) + q * 0.10 * Math.sin(t * 17 + p.p0) * Math.sin(t * 5.3), y: a * 0.32 * (0.8 * Math.sin(1.43 * w + 2) + 0.2 * Math.sin(3.1 * w)) + q * 0.10 * Math.sin(t * 14.3 + 1), roll: 0.8 * Math.cos(w) + 0.2 * Math.cos(2.7 * w + 1) };
  }

  /* ---------- how it ends ----------
     The two taps say whether it goes in. The seed only says how that looks: a clean one is always clean, a poor one touches the side it was poor on, and a few are rare.
     Each ending is a list of places the ball touches: where, and how high it hops from there (up). in: down through the net. floor: where it comes down. tau: how long it needs to the first, if gravity alone would not take it there. */
  var TOPR = RING.y + BALL, INR = RING.y + 0.085;
  var ENDS = {
    swish: function () { return [{ in: true }]; },
    back: function (x) { return [{ at: [x * 0.05, INR, 0.125], up: 0.09, hit: 'ring' }, { in: true }]; },
    glass: function (x) { return [{ at: [x * 0.06, 3.30, BOARD.z - BALL], tau: 0.28, up: 0.01, hit: 'glass' }, { in: true }]; },
    front: function (x) { return [{ at: [x * 0.06, TOPR, -RING.r], up: 0.34, hit: 'ring' }, { at: [x * 0.03, INR, 0.12], up: 0.05, hit: 'ring' }, { in: true }]; },
    side: function (x) { var s = x < 0 ? -1 : 1; return [{ at: [s * RING.r, TOPR, -0.02], up: 0.30, hit: 'ring' }, { at: [-s * 0.12, INR, 0.02], up: 0.05, hit: 'ring' }, { in: true }]; },
    four: function (x) { var s = x < 0 ? -1 : 1; return [{ at: [s * 0.12, TOPR, -0.195], up: 0.92, hit: 'ring' }, { at: [s * 0.14, TOPR, -0.18], up: 0.30, hit: 'ring' }, { at: [-s * 0.19, TOPR, 0.125], up: 0.17, hit: 'ring' }, { at: [-s * 0.13, INR, 0.02], up: 0.09, hit: 'ring' }, { in: true }]; },
    short: function (x) { return [{ at: [x * 0.05, TOPR, -RING.r - 0.015], up: 0.40, hit: 'iron' }, { floor: [x * 0.5, -2.5] }]; },
    long: function (x, h) { var s = h < 0.5 ? -1 : 1; return [{ at: [x * 0.05, TOPR, RING.r], up: 0.78, hit: 'iron' }, { floor: [s * 1.25, -1.3] }]; },
    board: function (x, h) { var s = h < 0.5 ? -1 : 1; return [{ at: [x * 0.09, 3.36, BOARD.z - BALL], tau: 0.27, up: 0.05, hit: 'glass' }, { at: [x * 0.06, TOPR, -RING.r], up: 0.26, hit: 'iron' }, { floor: [s * 0.55, -2.3] }]; },
    wide: function (x) { var s = x < 0 ? -1 : 1; return [{ at: [s * (RING.r + 0.015), TOPR, -0.03], up: 0.46, hit: 'iron' }, { floor: [s * 1.9, -0.5] }]; },
    out: function (x, h) { var s = x < 0 ? -1 : 1; return [{ at: [s * 0.18, TOPR, -0.14], up: 0.32, hit: 'ring' }, { at: [-s * 0.20, TOPR, 0.09], up: 0.24, hit: 'ring' }, { floor: [-s * 1.3, h < 0.5 ? 0.6 : -0.9] }]; },
    air: function (x) { return [{ floor: [x * 0.16, -1.25] }]; },
    // a dunk: the ball is already at the ring
    slam: function () { return [{ in: true, tau: 0.05 }]; },
    rattle: function () { return [{ at: [0.05, TOPR, -RING.r], tau: 0.05, up: 0.34, hit: 'iron' }, { at: [-0.04, INR, 0.12], up: 0.05, hit: 'ring' }, { in: true }]; },
    iron: function (x, h) { var s = h < 0.5 ? -1 : 1; return [{ at: [0.02, TOPR, RING.r], tau: 0.06, up: 1.9, hit: 'iron' }, { floor: [s * 1.5, -4.2] }]; },
    stuffed: function (x, h) { var s = h < 0.5 ? -1 : 1; return [{ at: [0.03, TOPR - 0.03, -RING.r - 0.03], tau: 0.06, up: 0.55, hit: 'iron' }, { floor: [s * 0.9, -3.0] }]; },
    sky: function (x, h) { var s = h < 0.5 ? -1 : 1; return [{ at: [0.02, TOPR, RING.r], tau: 0.06, up: 3.4, hit: 'iron' }, { floor: [s * 0.4, -1.10] }]; }        // it comes down by their feet
  };
  var IN = { swish: 1, back: 1, glass: 1, front: 1, side: 1, four: 1, slam: 1, rattle: 1 }, WAY = { swish: 'swish', slam: 'swish', four: 'four', air: 'air', back: 'bounce', glass: 'bounce', front: 'bounce', side: 'bounce', rattle: 'bounce' };
  var SAYS = { swish: 'Swish', back: 'In', glass: 'Off the glass, and in', front: 'It drops', side: 'It drops', four: 'Four bounces, and in', short: 'Short', long: 'Long', board: 'Off the glass, and out', wide: 'Off the rim', out: 'In, and out', air: 'Air ball', slam: 'In', rattle: 'It drops', iron: 'Off the back of the ring', stuffed: 'Stopped by the ring', sky: 'Straight up, and over backwards' };
  // x: how far to the side, z: how far too long (or, less than 0, too short)
  function ending(x, z, seed, kind) {
    var off = Math.hypot(x, z), h = hash(seed + 'look'), k = hash(seed + 'rare'), deep = Math.abs(z) >= Math.abs(x);
    if (kind === 'dunk') return off <= 1 ? off > 0.72 && h < 0.6 ? 'rattle' : 'slam' : off > 1.5 && k < 1 / 8 ? 'sky' : z > 0 ? 'iron' : 'stuffed';
    if (kind === 'three') { if (off <= 1 && off > 0.5 && k > 0.7) return 'side'; if (off > 1.2 && off < 2 && k > 0.8) return 'wide'; }
    if (off <= 1) { if (kind === 'three' && k < 1 / 30) return 'four'; if (off < 0.45 || off < 0.62 && h < 0.5) return 'swish'; return deep ? z > 0 ? h < 0.35 ? 'glass' : 'back' : 'front' : 'side'; }
    if (off > 1.6 && k < 1 / 14 && z < 0.3) return 'air'; if (off < 1.2 && h < 0.6) return 'out'; return deep ? z > 0 ? h < 0.35 ? 'board' : 'long' : 'short' : 'wide';
  }

  /* ---------- one shot ----------
     plan: { kind, right, seed, wait, nth }. Its facts: when the tap came that starts it (aim), and, but for a foul shot, how far from the right moment the last one was (loose). Without them it still goes on, and misses.
     A foul shot has one tap: where the arms are pointing then is all that counts. They stretch by themselves, and how long or short the ball is follows from the seed, for the eye only.
     All its times are true ones, as if nothing were ever slowed: the film (Turn.film) says how fast they are shown. go: the ball leaves the hand. meet: it is at the ring, or just short of it, and nobody has been told anything yet */
  function Shot(plan) {
    var k = this.k = clamp((plan.right || 0) / 5, 0, 1), w; this.plan = plan; this.kind = plan.kind || 'foul'; this.seed = plan.seed || 1; this.last = plan.wait || 7;
    this.sw = { a: EASE.sway, lap: EASE.lap, p0: hash(this.seed + 'arms') * TAU, n0: hash(this.seed + 'nerve') * TAU }; this.at = this.err = this.ran = null; this.aimed = this.tapped = false; this.path = null;
    this.reach = this.kind === 'three' ? SQUAT + LEAP : REACH; this.from = this.kind === 'three' ? -7.60 : LINE;
    if (this.kind === 'dunk') { this.up = lerp(0.62, 1.02, k); this.down = lerp(0.40, 0.70, k); this.rise = lerp(1.35, 4.05, k); this.reach = GATHER + this.up; w = TRICKS[clamp(plan.right || 0, 0, 5)]; this.trick = w[Math.floor(hash(this.seed + 'move') * w.length)]; }
  }
  var S = Shot.prototype;
  S.sways = function (t) { return sway(this.sw, t); };
  S.nerve = function (t) { return nerve(this.sw, t); };
  // the tap that starts it. t: seconds since they stood ready. none: nobody tapped
  S.aim = function (t, none) {
    if (this.at !== null || t < SOONEST) return false; if (this.kind === 'dunk') { if (this.ran === null) return false; var a = this.window(); if (t < a[0]) return false; t = Math.min(t, a[1]); } else t = Math.min(t, this.last);
    this.at = t; this.aimed = !none; this.side = this.kind !== 'foul' ? 0 : this.aimed ? this.sways(t).x : 1.7 * (hash(this.seed) < 0.5 ? -1 : 1); this.full = t + this.reach; this.wide = this.kind === 'three' ? EASE.three * lerp(1.25, 0.75, (this.nerve(t) - EASE.calm) / (1 - EASE.calm)) : EASE.dunk; if (this.kind === 'foul') this.loose(0, none); return true;
  };
  // the last one. err: seconds before (less than 0) or after the right moment. Too soon goes long, too late falls short
  S.loose = function (err, none) {
    if (this.at === null || this.err !== null || err < -SOON - 1e-9 || err > LATE + 1e-9) return false; this.err = err; this.tapped = !none; this.deep = none ? -1.8 : this.kind === 'foul' ? this.falls() : -err / this.wide; this.go = this.kind === 'dunk' ? this.full + this.down : this.full + err;
    this.made = this.aimed && this.tapped && Math.hypot(this.side, this.deep) <= 1; this.end = ending(this.side, this.deep, this.seed, this.kind); if (!this.made && IN[this.end]) this.end = this.kind === 'dunk' ? 'stuffed' : 'short'; if (this.kind === 'dunk' && !this.made) { var h = hash(this.seed + 'flip'); this.fall = h < 0.40 ? 'back' : h < 0.85 ? 'belly' : 'hang'; this.flip = this.fall === 'back'; this.end = this.flip ? 'sky' : this.fall === 'hang' || this.end === 'sky' ? 'iron' : this.end; }        // fall: how a missed dunk ends for the body
     this.fly(); this.meet = this.kind === 'dunk' ? this.go - SLAM : this.go + this.near; return true;
  };
  S.falls = function () { var x = Math.abs(this.side), h = hash(this.seed + 'deep') * 2 - 1; return x <= 1 ? h * 0.95 * Math.sqrt(1 - x * x) : h * 1.5; };        // never enough to change what the aim has decided
  S.says = function () { return SAYS[this.end]; };

  /* The arms, t seconds in. x: to the side. up: 0 with the ball at the forehead, 1 at full extension; it is highest at one moment, and sinks again by itself. low: how far down in the knees. y, roll: the shiver.
     When the ball has gone (gone, seconds) the arm stays up and the hand hangs from it, until everybody knows (told) */
  function lift(u) { return u < DIP ? 0 : (1 - Math.cos(Math.PI * Math.min(1.6, (u - DIP) / (REACH - DIP)))) / 2; }
  // was: where the arms were when the word came, on another phone; they come over from there while the knees go down
  S.arms = function (t, was) {
    var a = this.at, w = this.sways(a === null ? t : Math.min(t, a)), o = { x: w.x, y: w.y, roll: w.roll, up: 0, low: 0, gone: -1 }, u, still; if (a === null) return o; u = t - a; still = smooth(u / 0.25); if (was) { o.x = lerp(was.x, o.x, smooth(u / 0.6)); o.y = was.y; o.roll = was.roll; } o.y *= 1 - still; o.roll *= 1 - still;
    o.up = lift(u); o.low = u < DIP ? smooth(u / DIP) : 1 - o.up; if (this.err !== null && t > this.go) { o.gone = t - this.go; o.up = lerp(lift(REACH + this.err), 1, smooth(o.gone / 0.16)); o.low = 0; } return o;
  };
  var SIDE = 0.038;                                  // how far the ball is to the side for each unit of the measure, in metres at the hands
  S.held = function (o) { return [o.x * SIDE * lerp(1, 0.8, o.up), 2.27 - 0.075 * o.low + 0.20 * o.up + o.y * 0.012, LINE + 0.34 + 0.04 * Math.sin(o.up * Math.PI)]; };        // where the hands hold the ball

  /* The flight: one throw to a place just over the ring, the same for every shot but for how far it leans to the side; from there it goes on to the ending. Seconds of flight, all true. A list of pieces, each one a throw of its own */
  function arc(p, q, apex) { var a = Math.max(apex, p[1] + 0.001, q[1] + 0.001), up = Math.sqrt(2 * (a - p[1]) / G), dn = Math.sqrt(2 * (a - q[1]) / G), T = up + dn; return { T: T, p: p, v: [(q[0] - p[0]) / T, G * up, (q[2] - p[2]) / T], a: [0, -G, 0] }; }
  function spot(s, t) { return [0, 1, 2].map(function (i) { return s.p[i] + s.v[i] * t + s.a[i] * t * t / 2; }); }
  function speed(s, t) { return [0, 1, 2].map(function (i) { return s.v[i] + s.a[i] * t; }); }
  S.fly = function () {
    var self = this, three = this.kind === 'three', p = three ? [0, this.hips(this.go) + 1.30, this.from + 0.20] : this.kind === 'dunk' ? [0, RING.y + 0.24, -0.10] : this.held(this.arms(this.go)), lean = clamp(this.side, -1.5, 1.5) * 0.06, d = -p[2], an = 53 * D, vz = Math.sqrt(G * d * d / 2 / (d * Math.tan(an) - (RING.y - p[1]))), T = d / vz, L = this.path = [], t = 0, at, v, q, e, i;
    function add(s, hit) { s.t0 = t; s.hit = hit; L.push(s); t += s.T; }
    this.near = this.kind === 'dunk' ? 0 : T - BEFORE; add(this.near ? { T: this.near, p: p, v: [(lean - p[0]) / T, vz * Math.tan(an), vz], a: [0, -G, 0] } : { T: 0, p: p, v: [0, -3, 1], a: [0, 0, 0] }); at = spot(L[0], t); v = speed(L[0], t); var Q = ENDS[this.end](this.side, hash(this.seed + 'turn')); this.hits = [];        // when it touches the ring or the glass
    if (three) Q.forEach(function (c) { if (c.hit === 'glass') c.at = [(-0.20 + c.at[2]) * R2, c.at[1], (c.at[2] + 0.20) * R2]; });
    Q.forEach(function (c, i) {
      var to = c.at || (c.in ? [0, RING.y, 0] : [c.floor[0], BALL, c.floor[1]]), hit = c.hit || (c.in ? 'net' : 'floor'), was;
      if (i) { was = Q[i - 1].at; add(arc(was, to, Math.max(was[1], to[1]) + Q[i - 1].up), hit); }
      else { var tau = c.tau || (v[1] + Math.sqrt(v[1] * v[1] + 2 * G * (at[1] - to[1]))) / G; add({ T: tau, p: at, v: v, a: [0, 1, 2].map(function (k) { return k === 1 && !c.tau ? -G : 2 * (to[k] - at[k] - v[k] * tau) / tau / tau; }) }, hit); }
      if (c.at) self.hits.push(t); if (c.in) { self.netAt = t; q = L[L.length - 1]; e = speed(q, q.T); add({ T: NET / 2.7, p: to, v: [clamp(e[0], -0.25, 0.25), -2.7, clamp(e[2], -0.25, 0.25)], a: [0, 0, 0] }); q = spot(L[L.length - 1], NET / 2.7); add({ T: (-2.7 + Math.sqrt(2.7 * 2.7 + 2 * G * (q[1] - BALL))) / G, p: q, v: [0.05, -2.7, 0.10], a: [0, -G, 0] }, 'floor'); }
    });
    q = L[L.length - 1]; e = speed(q, q.T); at = spot(q, q.T);        // and then it bounces away over the floor, lower each time
    (this.flip ? [0.34, 0.05] : [0.95, 0.52, 0.26, 0.11, 0.04, 0.01]).forEach(function (h, i) { var T2 = 2 * Math.sqrt(2 * h / G), k = Math.pow(0.86, i) * 0.75, s = { T: T2, p: [at[0], BALL, at[2]], v: [clamp(e[0], -1.6, 1.6) * k, G * T2 / 2, clamp(e[2], -1.6, 1.6) * k], a: [0, -G, 0] }; add(s, 'floor'); at = spot(s, T2); }); this.lies = t;
    if (three) L.forEach(function (s) { ['p', 'v', 'a'].forEach(function (k) { var q = s[k]; s[k] = [(q[0] - q[2]) * R2, q[1], (q[0] + q[2]) * R2]; }); });        // and turned to where the shooter stands
  };
  S.ball = function (f) { var L = this.path, i = L.length - 1; if (f >= this.lies) return spot(L[i], L[i].T); while (i && L[i].t0 > f) i--; return spot(L[i], f - L[i].t0); };

  /* ---------- the body, in the two rounds where we see all of it ----------
     Where the hips are, which way they face (turn), how far the body has turned over (phi) and round (psi), and its shape (pose, in the diver's own angles: diving-dive.js).
     hand: who has the ball: 0 the right, 1 the left, 0.5 both. told: seconds since everybody knows, or less than 0 */
  var R2 = Math.SQRT1_2, SQUAT = 0.28, LEAP = 0.50, GATHER = 0.16, STAND = 1.0, HOP = 0.50, START = -12.3, PACE = 5.6, PULL = 0.35, FIRST = -7.6, LATEST = -2.3, HANG = 0.62, SLAM = 0.17;        // SLAM: how long before the ring the slow time ends: the arm comes down at full speed
  var KEYS = ['hf0', 'kf0', 'hf1', 'kf1', 'ab', 'e0', 'a0', 'k0', 'e1', 'a1', 'k1', 'bow', 'hd', 'toe'];
  function P(hf0, kf0, hf1, kf1, e0, k0, e1, k1, bow, toe, o) { var p = { hf0: hf0, kf0: kf0, hf1: hf1, kf1: kf1, ab: 4, e0: e0, a0: 8, k0: k0, e1: e1, a1: 5, k1: k1, bow: bow, hd: 0, toe: toe }, k; for (k in o) p[k] = o[k]; return p; }
  var POSE = {
    ready: P(20, 32, 14, 30, 34, 84, 34, 84, 8, 0), dip: P(60, 92, 54, 90, 92, 70, 92, 70, 20, 0.2), cock: P(4, 18, -2, 14, 122, 52, 128, 58, -2, 0.95), shoot: P(4, 26, -4, 20, 138, 34, 158, 14, -4, 0.95, { hd: -8 }), held: P(6, 10, 0, 8, 120, 40, 156, 14, 0, 0.05),
    easy: P(6, 10, 0, 8, 8, 14, 8, 14, 2, 0), head: P(10, 18, 4, 14, 146, 104, 146, 104, 6, 0, { a0: 34, a1: 34, hd: 12 }), land: P(48, 74, 42, 72, 50, 30, 50, 30, 18, 0.1), proud: P(6, 10, 0, 8, 14, 20, 168, 8, -6, 0),
    gather: P(66, 86, -14, 34, 60, 60, 62, 60, 14, 0.6), spring: P(62, 88, -8, 18, 118, 30, 124, 30, 4, 0.95), high: P(40, 78, 10, 62, 164, 34, 166, 34, -8, 0.95), slam2: P(30, 56, 10, 48, 132, 8, 132, 8, 14, 0.9),
    cocked: P(74, 104, 18, 88, 96, 18, 212, 52, -12, 0.95, { a0: 30, hd: 4 }), slam: P(40, 70, 12, 60, 60, 24, 132, 8, 14, 0.9, { a0: 36 }), hang: P(16, 34, 6, 30, 70, 40, 172, 6, 2, 0.9, { a0: 20 }), hang2: P(16, 34, 6, 30, 172, 6, 172, 6, 2, 0.9),
    mill0: P(70, 96, 10, 70, 90, 20, 40, 10, 6, 0.95, { a0: 34 }), mill1: P(72, 100, 6, 84, 100, 18, -96, 0, 4, 0.95, { a0: 34 }), mill2: P(60, 92, 10, 80, 90, 20, -170, 0, -8, 0.95, { a0: 34 }), millS: P(40, 70, 12, 60, 60, 24, -228, 8, 14, 0.9, { a0: 36 }), millH: P(16, 34, 6, 30, 70, 40, -188, 6, 2, 0.9, { a0: 20 }),
    under0: P(104, 70, 6, 60, 70, 30, 46, 16, 22, 0.95), under1: P(108, 66, 0, 70, 44, 34, 30, 18, 26, 0.95, { a0: 2 }), under2: P(70, 90, 10, 80, 196, 40, 60, 20, -8, 0.95, { a1: 30 }), slamL: P(40, 70, 12, 60, 132, 8, 60, 24, 14, 0.9, { a1: 36 }), hangL: P(16, 34, 6, 30, 172, 6, 70, 40, 2, 0.9, { a1: 20 }),
    // the ones that are held in the air: they are taken up at once, and then nothing moves
    behind: P(36, 96, 22, 104, 192, 62, 196, 62, -14, 1), back: P(30, 74, 4, 70, 96, 10, 262, 10, -6, 1, { a0: 14, hd: 6 }), sail: P(-52, 52, 82, 10, 84, 8, 176, 18, -8, 1, { a0: 10, a1: 2, hd: 6 }), hands: P(6, 10, 0, 8, 52, 84, 52, 84, 8, 0, { hd: 30 }),
    fling: P(78, 26, -34, 58, 172, 12, 84, 10, -20, 0.6, { a0: 40, a1: 60, hd: -14 }), fling2: P(-30, 62, 84, 22, 70, 14, 186, 12, -16, 0.6, { a0: 62, a1: 38, hd: -14 }), fallen: P(88, 26, 70, 48, -34, 6, -30, 8, -10, 0.1, { a0: 26, a1: 26, hd: -26 }),
    // flat on the floor: on the back and on the front, as they come down; the same with everything thrown up by the blow; and with the head lifted, to see where the ball went
    supine: P(12, 8, 0, 4, 128, 10, 160, 12, 0, 0.12, { ab: 24, a0: 58, a1: 50, hd: -6 }), supine2: P(52, 30, 34, 22, 84, 24, 112, 22, 10, 0.1, { ab: 24, a0: 56, a1: 52, hd: 16 }), supine3: P(34, 62, 2, 4, -14, 8, -12, 10, 20, 0.12, { ab: 16, a0: 56, a1: 58, hd: 36 }),
    prone: P(-2, 4, 0, 6, 178, 6, 166, 10, -4, 0.92, { ab: 22, a0: 40, a1: 50, hd: -14 }), prone2: P(-22, 36, -14, 58, 208, 6, 202, 10, -20, 0.8, { ab: 24, a0: 44, a1: 50, hd: -30 }), prone3: P(0, 6, 2, 74, 101, 64, 104, 62, -25, 0.9, { ab: 14, a0: 14, a1: 16, hd: -30 }),
    ball: P(126, 146, 120, 148, 44, 92, 44, 92, 48, 0.95, { hd: 26 }), sit: P(84, 60, 78, 66, -30, 10, -30, 10, -14, 0.1, { a0: 20, a1: 20, hd: 10 }), sulk: P(84, 60, 78, 66, 60, 90, 60, 90, 6, 0.1, { hd: 16 })
  };
  /* The dunks, one or two for each number of right answers; the seed picks. keys: the shape, from take-off (-1) by the top (0) to the ring (1). Each has one great shape, taken up at once and then held quite still while they sail; it opens only at the very end.
     over, round: how many times they turn over and round, and between which moments. The higher ones are not possible, and that is what is good about them */
  function still(k, from, out) { return [[-1, 'spring'], [from || -0.66, k], [0.66, k], [0.84, out || 'high'], [1, 'slam2']]; }
  var ONE = [[-1, 0.5], [-0.8, 0]], BOTH = [[-1, 0.5]];
  var TRICKS = [
    [{ say: 'Two Hands', hand: BOTH, keys: [[-1, 'spring'], [-0.4, 'high'], [0.66, 'high'], [1, 'slam2']], hang: 'hang2' }],
    [{ say: 'High, Two Hands', hand: BOTH, keys: [[-1, 'spring'], [-0.6, 'high'], [0.66, 'high'], [1, 'slam2']], hang: 'hang2' }],
    [{ say: 'Tomahawk', hand: ONE, keys: [[-1, 'spring'], [-0.62, 'back'], [0.62, 'back'], [1, 'slam']], hang: 'hang' }, { say: 'Windmill', hand: ONE, keys: [[-1, 'spring'], [-0.55, 'mill0'], [-0.05, 'mill1'], [0.60, 'mill2'], [1, 'millS']], hang: 'millH' }],
    [{ say: 'Behind the Head', hand: BOTH, keys: still('behind'), hang: 'hang2' }, { say: 'All the Way Round', hand: ONE, round: [1, -0.95, 0.55], keys: [[-1, 'spring'], [-0.6, 'cocked'], [0.62, 'cocked'], [1, 'slam']], hang: 'hang' }],
    [{ say: 'The Sail', hand: ONE, keys: [[-1, 'spring'], [-0.64, 'sail'], [0.70, 'sail'], [1, 'slam']], hang: 'hang' }, { say: 'Between the Legs', hand: [[-1, 0.5], [-0.7, 0], [-0.12, 0], [0.06, 1]], keys: [[-1, 'spring'], [-0.45, 'under0'], [-0.03, 'under1'], [0.55, 'under2'], [1, 'slamL']], hang: 'hangL' }],
    [{ say: 'The Cannonball', hand: BOTH, keys: still('ball', -0.70), hang: 'hang2' }, { say: 'Double Somersault', hand: BOTH, over: [2, -0.92, 0.66], keys: still('ball', -0.70), hang: 'hang2' }]
  ];
  function mixed(a, b, t) { var o = {}, i, k; for (i = 0; i < KEYS.length; i++) { k = KEYS[i]; o[k] = lerp(a[k], b[k], t); } return o; }
  function along(list, p, read, blend) { if (p <= list[0][0]) return read(list[0][1]); for (var i = 1; i < list.length; i++) if (p < list[i][0]) return blend(read(list[i - 1][1]), read(list[i][1]), smooth((p - list[i - 1][0]) / (list[i][0] - list[i - 1][0]))); return read(list[list.length - 1][1]); }
  function named(k) { return POSE[k]; }
  function same(v) { return v; }
  function legs(p) { var f = function (h, k) { return 0.245 * Math.cos(h * D) + 0.24 * Math.cos((h - k) * D); }; return 2.05 * Math.max(f(p.hf0, p.kf0), f(p.hf1, p.kf1)) + 0.065 + p.toe * 0.10; }        // how high the hips are when the feet are on the floor
  function idle(t) { return mixed(POSE.ready, POSE.dip, 0.10 + 0.05 * Math.sin(t * 2.6)); }

  // a jump shot
  S.hips = function (t) { var v = this.at === null ? -1 : (t - this.at - SQUAT) / LEAP; return v < 0 ? STAND : v < 1 ? lerp(0.78, STAND + HOP, 1 - (1 - v) * (1 - v)) : v < 2 ? STAND + HOP * (1 - (v - 1) * (v - 1)) : STAND; };
  S.jumper = function (t, told) {
    var u = this.at === null ? -1 : t - this.at, v = (u - SQUAT) / LEAP, o = { x: 7.60 * R2, z: -7.60 * R2, turn: 135, phi: 0, psi: 0, hand: 0 }, gone = this.err !== null && t > this.go ? t - this.go : -1, p, e;
    if (u < 0) p = idle(t); else if (v < 0) p = mixed(idle(this.at), POSE.dip, smooth(u / SQUAT)); else { p = mixed(POSE.dip, POSE.cock, smooth(v / 0.62)); if (gone >= 0) p = mixed(p, POSE.shoot, smooth(gone / 0.11)); }
    if (v >= 1.7) { e = gone >= 0 ? POSE.held : POSE.cock; p = v < 2 ? mixed(p, mixed(POSE.land, e, 0.6), smooth((v - 1.7) / 0.3)) : mixed(mixed(POSE.land, e, 0.6), e, smooth((v - 2) / 0.7)); p.e1 = gone >= 0 ? 157 : p.e1; p.k1 = gone >= 0 ? 14 : p.k1; }
    if (told > 0) p = this.made ? mixed(p, POSE.easy, smooth((told - 1.0) / 0.4)) : mixed(p, POSE.head, smooth((told - 0.42) / 0.35));
    o.pose = p; o.y = v >= 0 && v < 2 ? this.hips(t) : lerp(STAND, legs(p), v < 0 ? 1 : smooth((v - 2) / 0.4)); o.gone = gone; return o;
  };

  // a dunk. The first tap: they run
  function runs(m) { return START + PACE * (m - PULL * (1 - Math.exp(-m / PULL))); }
  function when(z) { var a = 0, b = 6, i, c; for (i = 0; i < 40; i++) { c = (a + b) / 2; if (runs(c) < z) a = c; else b = c; } return a; }
  var EARLY = when(FIRST), LASTLY = when(LATEST);
  S.run = function (t) { if (this.kind !== 'dunk' || this.ran !== null || t < SOONEST) return false; this.ran = Math.min(t, this.last); return true; };
  S.window = function () { return [this.ran + EARLY, this.ran + LASTLY]; };        // when the tap for the jump counts: from the three-point line in; under the basket they jump by themselves
  S.dunker = function (m, told) {
    var o = { x: 0, turn: 90, phi: 0, psi: 0, hand: 0.5 }, z, th, s, c, p, k, T = this.trick, up = this.at === null ? 1e9 : this.at + GATHER, pose;
    if (this.ran === null || m < this.ran) { o.pose = idle(m); o.y = legs(o.pose); o.z = START; return o; }
    if (m < up) {
      z = runs(m - this.ran); th = (z - START) * TAU / 2.9; s = Math.sin(th); c = Math.cos(th); k = smooth((m - this.ran) / 0.35);
      pose = P(14 + 40 * s, 40 + 34 * c, 14 - 40 * s, 40 - 34 * c, 6 - 44 * s, 78, 34, 38 + 14 * Math.cos(2 * th), 13, 0.55); pose = mixed(idle(this.ran), pose, k); o.y = lerp(legs(idle(this.ran)), 0.97 + 0.045 * Math.abs(c), k); o.z = z; o.pose = pose; o.hand = 0.5 * (1 - k);
      if (m > this.at && this.at !== null) { p = smooth((m - this.at) / GATHER); o.pose = mixed(pose, POSE.gather, p); o.y = lerp(o.y, 0.86, p); o.hand = 0.5 * p; }
      o.bounce = { k: k * (this.at === null ? 1 : 1 - smooth((m - this.at) / (GATHER * 0.8))), at: [0.30, 0.13 + 0.80 * Math.abs(Math.sin(th / 2 + 0.9)), z + 0.42] }; return o;
    }
    var zj = runs(up - this.ran), air = this.up + this.down, u = m - up, zr = -0.56, yr = 1.93; p = u < this.up ? u / this.up - 1 : (u - this.up) / this.down;
    if (p <= 1) {
      o.z = lerp(zj, zr, u / air); k = Math.pow(Math.abs(p), p < 0 ? 2.2 : 2.5); o.y = lerp(1 + this.rise, p < 0 ? 0.86 : yr, k); o.pose = along(T.keys, p, named, mixed); o.hand = along(T.hand, p, same, lerp); if (p < -0.85) o.pose = mixed(POSE.gather, o.pose, smooth((p + 1) / 0.15));
      if (T.over) o.phi = -T.over[0] * TAU * smooth((p - T.over[1]) / (T.over[2] - T.over[1])); if (T.round) o.psi = T.round[0] * TAU * smooth((p - T.round[1]) / (T.round[2] - T.round[1])); return o;
    }
    // after the ring. In: they hang on it, and let go. Not in: they fall flat, as from a bad dive. Over backwards, all arms and legs, and down on the back; or sent back by the ring, tipping forward, and down on the front. Once in a while they are only left hanging there
    var n = u - air, end = named(T.keys[T.keys.length - 1][1]), hangs = this.made || this.fall === 'hang', hung = this.made ? HANG : hangs ? HANG * 1.9 : 0, f, d; o.hand = along(T.hand, 1, same, lerp); o.z = zr; o.y = yr; o.pose = end; o.free = true;
    if (this.flip || this.fall === 'belly') {
      var back = this.flip, v = back ? FLUNG : SENT, flat = back ? POSE.supine : POSE.prone, end_ = back ? TAU + Math.PI / 2 : -Math.PI / 2, hop; d = (v + Math.sqrt(v * v + 2 * G * (yr - FLAT))) / G; f = Math.min(1, n / d); hop = n - d; n = Math.min(n, d); o.y = yr + v * n - G * n * n / 2; o.z = zr - (back ? 2.35 : 1.45) * f;
      o.phi = back ? end_ * (1 - Math.pow(1 - f, 1.25)) : end_ * f * f + 0.55 * Math.sin(Math.PI * f) * (1 - f); o.pose = mixed(end, mixed(POSE.fling, POSE.fling2, 0.5 - 0.5 * Math.cos(f * (back ? 13 : 9))), smooth(f / 0.14)); if (f > 0.62) o.pose = mixed(o.pose, flat, smooth((f - 0.62) / 0.34));
      if (hop > 0) { k = Math.abs(Math.sin(hop * 10)) * Math.exp(-hop * 5.5); o.y = FLAT + 0.26 * k; o.phi = end_; o.pose = mixed(mixed(flat, back ? POSE.supine2 : POSE.prone2, Math.min(1, 2.1 * k)), back ? POSE.supine3 : POSE.prone3, smooth((hop - 0.75) / 0.45)); } return o;
    }
    if (hangs) { f = smooth(n / 0.16); o.pose = mixed(end, POSE[T.hang], f); o.y = lerp(yr, 1.66, f); o.z = zr + 0.34 * f; o.phi = (this.made ? 0.34 : 0.22) * Math.sin(Math.min(n, hung) * 6.2) * Math.exp(-n * 1.1); if (!this.made) { o.pose.hd = lerp(o.pose.hd, -26, smooth((n - 0.2) / 0.3)); } if (n <= hung) return o; zr = o.z; yr = 1.66; end = o.pose; }
    n -= hung; d = Math.sqrt(2 * (yr - 0.9) / G); f = Math.min(1, n / d); o.y = yr - (yr - 0.86) * f * f; o.z = zr - 0.25 * f; o.phi *= 1 - f; o.pose = mixed(end, POSE.land, smooth(n / d));
    if (n > d) { n -= d; o.pose = mixed(POSE.land, this.made ? POSE.proud : hangs ? POSE.head : POSE.hands, smooth((n - 0.05) / 0.40)); o.y = lerp(0.86, legs(o.pose), smooth(n / 0.2)); }
    return o;
  };
  var FLUNG = 3.4, SENT = 1.7, FLAT = 0.17;          // how fast upwards they are thrown, over backwards and only back; and how high the hips are when they lie on the floor

  /* ---------- the turn: a person's shots one after another, and the film of each ----------
     What travels is only when the taps came (taps, seconds since that shot began): foul [aim], three [jump, shoot], dunk [run, jump, top]; null for one that never came.
     Whoever taps sees the film at true speed until the last tap; after it the ball slows, and hovers. Another phone keeps the shooter as they were until the word comes, and then plays the same film quicker, with a shorter hover. Both have it at the ring FATE seconds after the last tap */
  function Turn(o) { var i; this.shout = !!o.shout; this.kind = o.kind; this.right = o.right; this.shots = o.shots = o.shots || shots(o.kind, o.right); this.seed = o.seed; this.need = o.kind === 'dunk' ? 3 : o.kind === 'three' ? 2 : 1; this.L = []; for (i = 0; i < o.shots; i++) this.L.push({ shot: new Shot({ kind: o.kind, right: o.right, seed: o.seed + '.' + i, nth: i, wait: WAIT(o.kind, i) }), taps: [], whole: false, late: null }); }
  var T = Turn.prototype;
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  T.shot = function (s) { return this.L[s].shot; };
  T.tap = function (s, taps) {
    var q = this.L[s], S = q.shot, d = this.kind === 'dunk', i, v, end; if (!q || q.whole || !taps) return; end = taps.length >= this.need || taps.some(function (v) { return !isNum(v); });
    for (i = 0; i < this.need; i++) {
      v = i < taps.length && isNum(taps[i]) ? taps[i] : null; if (v === null && !end) return; if (q.taps.length > i) continue;
      if (d && i === 0) { if (v === null || !S.run(v)) { q.due = this.due(s); S.run(S.last); S.aim(1e9, true); S.loose(LATE, true); q.none = true; break; } }
      else if (this.need === 1) { if (v === null || !S.aim(v)) { q.due = this.due(s); S.aim(1e9, true); break; } q.due = S.at; }
      else if (i === this.need - 2) { if (v === null || !S.aim(v)) { q.due = this.due(s); S.aim(1e9, true); S.loose(LATE, true); break; } }
      else { if (v === null || !S.loose(v - S.full)) { q.due = this.due(s); S.loose(LATE, true); break; } q.due = v; }
      q.taps.push(v);
    }
    if (S.err !== null) q.whole = true;
  };
  T.next = function (s, t) { var S = this.L[s].shot, w; if (this.L[s].whole || t < SOONEST) return null; if (this.kind === 'dunk') { if (S.ran === null) return t <= S.last ? 0 : null; if (S.at === null) { w = S.window(); return t >= w[0] && t <= w[1] ? 1 : null; } } else if (S.at === null) return t <= S.last ? 0 : null; return t >= S.full - SOON && t <= S.full + LATE ? this.need - 1 : null; };
  T.due = function (s) { var q = this.L[s], S = q.shot; return q.due !== undefined ? q.due : S.at !== null ? S.full + LATE : this.kind === 'dunk' && S.ran !== null ? S.window()[1] : S.last; };
  T.fate = function (s) { return this.due(s) + FATE; };
  T.long = function (s) { var S = this.L[s].shot; return this.fate(s) + (S.end === 'four' ? 3.2 : S.flip ? 3.5 : S.fall === 'belly' ? 3.2 : this.kind === 'dunk' ? S.made ? 1.9 : 2.5 : 1.3); };
  T.result = function (s) { var q = this.L[s], S = q.shot; return q.whole ? { made: S.made, way: WAY[S.end] || 'brick', say: S.says(), end: S.end } : null; };
  // The points are the right answers. A ball that misses takes half a point off them, a missed dunk a whole one; a basket adds nothing, and it never goes below nothing. All in tenths
  function miss(kind) { return kind === 'dunk' ? 10 : 5; }
  T.misses = function (s) { var end = s === undefined ? this.L.length : s; return this.L.filter(function (q, i) { return i < end && q.whole && !q.shot.made; }).length; };
  T.mark = function () { return Math.max(0, this.right * 10 - miss(this.kind) * this.misses()); };
  T.off = function (s) { var q = this.L[s]; return q.whole && !q.shot.made ? Math.min(miss(this.kind), Math.max(0, this.right * 10 - miss(this.kind) * this.misses(s))) : 0; };        // what shot s took off
  T.cards = function () { return this.right * 10 - this.mark() ? [4, 3, 3] : [0, 0, 0]; };        // a dunk: what each of the three judges takes off
  // the nerve line, 0 to 1: how large the swing truly is at t. It lies down when the shot is on its way. A dunk has none: null
  T.nerve = function (s, t, heard) { var S = this.L[s].shot, f, a; if (this.kind === 'dunk') return null; f = this.film(s, t, heard); a = S.at === null || f.idle !== undefined ? 1e9 : S.at; t = f.idle !== undefined ? f.idle : f.q; return S.nerve(Math.min(t, a)) * (1 - smooth((t - a) / 0.5)); };

  function eased(v) { v = clamp(v, 0, 1); return v * v * v - v * v * v * v / 2; }
  // how far the film is, u seconds after it began: at speed one for a while, then slower and slower, and at a crawl until d, where it has got to w
  function slow(u, d, w, last) { var free = Math.max(0, w - last), slows = Math.min(0.36, Math.max(1e-3, w - free) * 0.9, (d - free) * 0.6), p, a; if (u <= free) return u; p = Math.max(0, (w - free - slows / 2) / (d - free - slows / 2)); a = Math.min(u, d) - free; return free + p * a + (1 - p) * (Math.min(a, slows) - slows * eased(a / slows)); }
  /* the film of shot s at t: { q: its own true time, told: seconds since everybody knows, or less than 0, was: the arms when the word came, known: may the picture say how it ends }
     heard: when this phone got the word; nothing, or no later than the tap: it is their own phone */
  T.film = function (s, t, heard) {
    var e = this.L[s], S = e.shot, n = e.taps.length, last = n ? e.taps[n - 1] : 0, own, o = { q: t, told: -1, known: false, was: null }, from, q0, A, W, R, end, c;
    if (!e.whole) { if (this.kind === 'dunk' && S.ran !== null) { own = !isNum(heard) || heard <= last + 0.06; if (!own) { if (e.ran === undefined) e.ran = heard; o.q = S.ran + this.far(t - e.ran); } } return o; }
    own = !isNum(heard) || heard <= e.due + 0.06; from = own ? e.due : Math.max(heard, e.due);
    if (own) { if (t <= from) return o; q0 = e.none ? S.ran : from; }
    else { o.was = this.kind === 'foul' ? S.sways(from) : null; if (t <= from) { if (this.kind === 'dunk') { o.q = e.ran === undefined ? S.ran - 1e-6 : S.ran + this.far(t - e.ran); } else { o.q = Math.min(t, S.at); o.idle = t; } return o; } q0 = this.kind !== 'dunk' ? S.at : e.ran === undefined ? S.ran : S.ran + this.far(from - e.ran); }
    end = Math.max(e.due + FATE, from + 0.9); A = end - from; W = S.meet - q0; R = Math.max(1, (W - CRAWL) / (A - 0.40)); if (t < end) { o.q = q0 + slow((t - from) * R, A * R, W, CRAWL); return o; }
    c = t - end; o.told = c; o.known = true; o.q = S.meet + 0.15 * c + 0.85 * (0.30 * eased(c / 0.30) + Math.max(0, c - 0.30)); return o;
  };
  T.far = function (u) { var m = EARLY - 0.05; return u <= 0 ? 0 : m * (1 - Math.exp(-u / m)); };        // somebody else's run-up, before their jump is known here: it never quite gets there
  /* What the player calls out on the way up. The group gives it to one dunk in each round (shout: true). It keeps the game's own tempo, and never sits on the beat: swung eighths, each piece dragged behind by its own amount, the last one laid back most.
     at: seconds after the first beat. The first beat is the take-off, or sooner when the jump is low; all of it has landed a quarter of a second before the top, and no beat falls on the top itself, so that nobody can tap by it */
  var BEAT = 1 / 0.36 / 5, SHOUT = [{ say: 'snap-', at: 0.020 }, { say: 'grap-', at: BEAT * 0.66 + 0.045 }, { say: 'olicious!', at: BEAT + 0.092 }], LANDS = 0.12, HUSH = 0.25;
  // for the shot s: when each piece comes, on the film's own clock; null when nobody calls, or the jump is not known yet
  T.calls = function (s) { var S = this.L[s].shot, all = SHOUT[2].at + LANDS, a, k; if (!this.shout || this.kind !== 'dunk' || S.at === null) return null; a = clamp(S.reach - HUSH - all, 0, GATHER); k = Math.min(1, (S.reach - HUSH - LANDS - a) / SHOUT[2].at); return SHOUT.map(function (p) { return { say: p.say, at: S.at + a + p.at * k }; }); };
  // all the picture needs
  T.at = function (s, t, heard) { return this.see(s, this.film(s, t, heard), t); };
  T.see = function (s, f, t) {
    var S = this.L[s].shot, o = { kind: this.kind, s: s, shot: S, q: f.q, told: f.told, known: f.known, made: f.known ? S.made : null, ball: null, f: null, calls: this.calls(s) }, blind = f.idle !== undefined; if (S.err !== null && f.q >= S.go && !blind) { o.f = f.q - S.go; o.ball = S.ball(o.f); }
    if (this.kind === 'foul') { o.arms = blind ? new Shot(S.plan).arms(f.idle) : S.arms(f.q, f.was); o.held = S.held(o.arms); } else if (this.kind === 'three') o.body = blind ? new Shot(S.plan).jumper(f.idle, -1) : S.jumper(f.q, f.told); else o.body = S.dunker(f.q, f.told); return o;
  };
  // what is worth seeing again, best first: from, to: the film's own time; long: how many seconds it is shown
  var WORTH = { four: 100, sky: 98, air: 90, stuffed: 84, out: 70, iron: 66, slam: 64, rattle: 62, board: 58, front: 50, side: 48, glass: 46, long: 40, wide: 38, short: 34, back: 28, swish: 24 };
  T.moments = function () {
    var self = this; return this.L.map(function (q, s) { var S = q.shot, d = self.kind === 'dunk', end, from; if (!q.whole) return null; end = S.go + (S.flip ? Math.max(2.5, S.lies + (self.shout ? 0.2 : 0.5)) : S.fall === 'belly' ? 2.35 : S.netAt !== undefined ? S.netAt + (d ? 0.70 : 0.42) : S.hits.length ? S.hits[S.hits.length - 1] + (d ? 1.15 : 0.50) : S.near + 0.55); from = self.shout && d ? S.at + 0.05 : S.flip || S.fall === 'belly' ? S.go - 0.6 : d ? S.full - S.up * 0.8 : S.meet - 0.30;
      return { what: S.end, view: d ? 'wide' : S.end === 'air' || S.end === 'short' ? 'wide' : 'above', s: s, from: from, to: end, long: clamp((end - from) / (S.flip ? 1 : S.fall === 'belly' ? 0.85 : S.end === 'four' ? 0.75 : d ? 0.62 : 0.5), 1.6, 4), weight: WORTH[S.end] + (d && S.made ? S.k * 20 : 0) - s * 0.01 }; }).filter(Boolean).reduce(function (L, m) { L.push(m); if (self.kind === 'dunk') L.push(Object.assign({}, m, { view: 'over', weight: m.weight * (self.shout ? 0.5 : 0.98) })); return L; }, []).sort(function (a, b) { return b.weight - a.weight; });        // a dunk is there twice: from the side, and from straight above the ring, where the whole flight is one line. The one with the call is seen from the side first: from above there is no sky to write it in
  };
  T.again = function (m, u) { var S = this.L[m.s].shot, q = lerp(m.from, m.to, clamp(u, 0, 1)); return this.see(m.s, { q: q, told: q - S.meet, known: q >= S.meet }, q); };

  var ASKS = { foul: 3, three: 3, dunk: 5 };          // how many questions come before each
  function shots(kind, right) { return kind === 'dunk' ? 1 : clamp(right || 0, 1, 3); }        // the balls: one for each right answer, at least one and at most three; one dunk for everybody

  root.HoopShot = { SHOUT: SHOUT, LANDS: LANDS, HUSH: HUSH, KINDS: ['foul', 'three', 'dunk'], FATE: FATE, WAIT: WAIT, ASKS: ASKS, shots: shots, miss: miss, Turn: Turn, Shot: Shot, EASE: EASE, ENDS: ENDS, SAYS: SAYS, TRICKS: TRICKS, POSE: POSE, ending: ending, RING: RING, BALL: BALL, BOARD: BOARD, BASE: BASE, LINE: LINE, NET: NET, START: START, SOON: SOON, LATE: LATE, legs: legs, mixed: mixed, hash: hash };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.HoopShot;
