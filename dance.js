/* Olympics Dash: how somebody dances on the podium.
   Only the movement is here: which way every limb points at a moment of the music. The figure that moves is the game's own (aerials-venue.js draws it).
   The moves are those of the dance floor in Citynami. There each limb is turned about three axes: x bends it forward (minus) and back, z lifts it sideways. Here the same turns are worked out as joints.
     Dance.pose(kind, b, k)   b: heartbeats since the music began; they are lowest on the beat. k: how much of it, 0..1; past a half they leave the ground
     Dance.medal(o)   one person's way through a podium, from the clock alone. A heartbeat is half a stroke of the oars. They wait beside the steps; third, second and winner set off half a beat after one another,
                      run and bound up, and the winner lands on the beat (o.t = 0). Then they dance, each in their own way, and the winner leaps and turns in the air as well (SHOW). Whoever has no step stays beside it and bobs to the beat
     Dance.stand(pose, x, y, facing)   a person in that pose with their feet at x, y, as Venue.athlete wants them. facing: degrees, 90 is square to us; big: a body height, where it is not the skiers' */
(function () {
  'use strict';
  var Q = Scene.kit, A = AerialJump, lerp = Q.lerp, clamp = Q.clamp, B = A.B, sin = Math.sin, cos = Math.cos, PI = Math.PI, KINDS = 5, THIGH = 0.235, SHIN = 0.235, SOLE = 0.05, SPINE = 0.345, UPPER = 0.185, FORE = 0.175;
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { var o = {}; Object.keys(a).forEach(function (k) { o[k] = Array.isArray(a[k]) ? a[k].map(function (v, i) { return lerp(v, b[k][i], t); }) : lerp(a[k], b[k], t); }); return o; }
  function body(torso, head, sh, el, sh2, el2, hip, kn, hip2, kn2) { return { torso: torso, head: head, sh0: sh, el0: el, sh1: sh2, el1: el2, hip0: hip, kn0: kn, hip1: hip2, kn1: kn2, lift: 0, spin: 0 }; }          // 0 their left, 1 their right
  var STAND = body([0.02, 0, 0], [0, 0, 0], [0, 0, 0.35], [-0.35, 0, 0], [0, 0, -0.35], [-0.35, 0, 0], [0, 0, 0.09], [0, 0, 0], [0, 0, -0.09], [0, 0, 0]),
    CHEER = body([-0.06, 0, 0], [-0.16, 0, 0], [0, 0, 2.62], [0, 0, 0.18], [0, 0, -2.62], [0, 0, -0.18], [0, 0, 0.12], [0, 0, 0], [0, 0, -0.12], [0, 0, 0]);
  var LOW = body([0.30, 0, 0], [-0.22, 0, 0], [0.35, 0, 0.45], [-1.1, 0, 0], [0.35, 0, -0.45], [-1.1, 0, 0], [-0.72, 0, 0.12], [1.25, 0, 0], [-0.72, 0, -0.12], [1.25, 0, 0]),
    LEAP = body([0.05, 0, 0], [-0.2, 0, 0], [-0.3, 0, 2.3], [-0.2, 0, 0], [-0.3, 0, -2.3], [-0.2, 0, 0], [-1.05, 0, 0.12], [1.35, 0, 0], [-0.25, 0, -0.12], [0.95, 0, 0]);
  // two moves for each dancer; which of them is theirs, and in what rhythm, is in MAIN and RATE
  var MOVES = [
    function (b, s, a, s2, E) { var h = Math.abs(s2), f = 4 * PI * b; return [       // a sway with the fists up; a hop, shaking them
      body([0.06, 0.14 * s * E, 0.20 * s * E], [0.14 * a - 0.04, 0.15 * s, -0.12 * s], [-0.75 + 0.3 * s * E, 0, 0.45], [-2.0 + 0.2 * s, 0, 0], [-0.75 - 0.3 * s * E, 0, -0.45], [-2.0 - 0.2 * s, 0, 0], [-0.1, 0, 0.1], [0.2 + 0.15 * a, 0, 0], [-0.1, 0, -0.1], [0.2 + 0.15 * a, 0, 0]),
      body([0.15, 0.1 * s, 0.08 * s2], [0.1 + 0.08 * s2, 0.1 * sin(f), 0], [-2.25, 0, 0.42 + 0.16 * sin(f)], [-0.95, 0, 0], [-2.25, 0, -0.42 - 0.16 * sin(f + 1)], [-0.95, 0, 0], [-0.25 * (1 - h), 0, 0.1], [0.5 * (1 - h), 0, 0], [-0.25 * (1 - h), 0, -0.1], [0.5 * (1 - h), 0, 0])]; },
    function (b, s, a, s2, E) { var l = sin(PI * b / 2), u = Math.max(0, s), d = Math.max(0, -s); return [       // a happy bounce; low, the arms out wide in a slow see-saw that runs down them like a wave
      body([0.12, 0.25 * s * E, 0.1 * s * E], [0.1 * a - 0.04, -0.2 * s * E, 0.1 * s], [-0.95 - 0.35 * s * E, 0, 0.35], [-1.5, 0, 0], [-0.95 + 0.35 * s * E, 0, -0.35], [-1.5, 0, 0], [-0.15 - 0.2 * u, 0, 0.08], [0.25 + 0.35 * u, 0, 0], [-0.15 - 0.2 * d, 0, -0.08], [0.25 + 0.35 * d, 0, 0]),
      body([0.22, 0.3 * l * E, 0.24 * s * E], [0.1 + 0.08 * s2, 0.25 * l, 0.2 * s * E], [-0.15 * s, 0, 1.42 + 0.32 * s * E], [0, 0, 0.35 * sin(PI * b + 1.2)], [0.15 * s, 0, -1.42 + 0.32 * s * E], [0, 0, 0.35 * sin(PI * b + 2.2)], [-0.75, 0, 0.32], [1.15 + 0.15 * a, 0, 0], [-0.75, 0, -0.32], [1.15 + 0.15 * a, 0, 0])]; },
    function (b, s, a, s2, E) { var r = sin(PI * b + 1.6), l = sin(PI * b / 2), u = Math.max(0, s), d = Math.max(0, -s); return [       // a lazy shuffle from the shoulders; snake arms
      body([0.05, 0.16 * s * E, 0.07 * s], [0.06 * a, 0.18 * s, 0.1 * s], [-0.35 + 0.28 * s * E, 0, 0.28 + 0.12 * s2 * E], [-1.25 - 0.25 * s, 0, 0], [-0.35 + 0.28 * r * E, 0, -0.28 - 0.12 * s2 * E], [-1.25 - 0.25 * r, 0, 0], [-0.1 - 0.12 * u, 0, 0.08], [0.2 + 0.2 * u, 0, 0], [-0.1 - 0.12 * d, 0, -0.08], [0.2 + 0.2 * d, 0, 0]),
      body([0.08, 0.22 * l * E, 0.1 * s], [0.08, -0.2 * l, 0], [-0.2 * s, 0, 1.15 + 0.3 * s * E], [-0.95 - 0.45 * sin(PI * b + 1.2), 0, 0], [0.2 * s, 0, -1.15 + 0.3 * s * E], [-0.95 - 0.45 * sin(PI * b + 2.4), 0, 0], [-0.3, 0, 0.18], [0.55 + 0.1 * a, 0, 0], [-0.3, 0, -0.18], [0.55 + 0.1 * a, 0, 0])]; },
    function (b, s, a, s2, E) { var u = Math.max(0, s), d = Math.max(0, -s); return [       // singing into a fist, the other arm to the crowd; a shimmy with the hands on the hips
      body([0.04, 0.12 * s * E, 0.12 * s * E], [-0.12 - 0.05 * a, 0.1 * s, 0.08 * s], [-1.5, 0, 0.35], [-2.2, 0, 0], [-1.2 + 0.35 * s2 * E, 0, -0.9 - 0.25 * a * E], [-0.25, 0, 0], [-0.08, 0, 0.06 + 0.12 * s * E], [0.15 + 0.25 * d, 0, 0], [-0.08, 0, -0.06 + 0.12 * s * E], [0.15 + 0.25 * u, 0, 0]),
      body([0.06, 0.2 * s * E, 0.16 * s2 * E], [0.05, 0.45 * sin(PI * b + 0.6) * E, 0.25 * s], [-0.2, 0, 0.55], [-1.7, 0, 0], [-0.2, 0, -0.55], [-1.7, 0, 0], [-0.12, 0, 0.1 + 0.15 * s * E], [0.25 + 0.2 * a, 0, 0], [-0.12, 0, -0.1 + 0.15 * s * E], [0.25 + 0.2 * a, 0, 0])]; },
    function (b, s, a, s2, E) { var c = sin(4 * PI * b), h = Math.abs(s2), u = Math.max(0, s), d = Math.max(0, -s); return [       // one hand to the ear, the other on a record; a great laugh with the elbows going
      body([0.1, 0.12 * s * E, 0.05 * s], [0.16 * a - 0.02, 0.12 * s, -0.12], [-0.55, 0, 1.85], [-2.3, 0, 0], [-1.05 + 0.22 * c * E, 0.25 * c, -0.35], [-1.1, 0, 0], [-0.12 - 0.15 * u, 0, 0.1], [0.22 + 0.3 * u, 0, 0], [-0.12 - 0.15 * d, 0, -0.1], [0.22 + 0.3 * d, 0, 0]),
      body([-0.12 + 0.06 * s2, 0.1 * s, 0], [-0.38 + 0.12 * Math.abs(sin(3 * PI * b)), 0.15 * s, 0], [-0.2, 0, 0.75 + 0.45 * h * E], [-0.9, 0, 0], [-0.2, 0, -0.75 - 0.45 * h * E], [-0.9, 0, 0], [-0.15, 0, 0.12], [0.3 + 0.1 * a, 0, 0], [-0.15, 0, -0.12], [0.3 + 0.1 * a, 0, 0])]; }
  ];
  // Each has one move that is theirs, and does the other only now and then; and a rhythm of their own on the same beat. MAIN: which of the two is theirs. RATE: 1 moves on every beat, 0.5 takes two beats for it, slow and wide, 2 is quick and small
  var MAIN = [1, 1, 0, 0, 0], RATE = [1, 0.5, 2, 1, 1], WIDE = [1, 1.25, 1, 1.1, 1.05];
  function pose(kind, b, k) {
    kind = ((kind % KINDS) + KINDS) % KINDS; var q = b * RATE[kind] + 0.5, s = sin(PI * q), m = MOVES[kind](q, s, Math.abs(s), sin(2 * PI * q), (0.6 + 0.7 * k) * WIDE[kind]), o = mix(m[MAIN[kind]], m[1 - MAIN[kind]], ease(clamp(-1.6 * cos(PI * b / 8) - 0.9, 0, 1)));
    o.lift = k > 0.5 && RATE[kind] === 1 ? hop(b) * 0.13 * (k - 0.5) * 2 : 0; return o;          // lift: in body heights
  }
  // one beat of jumping: lowest on the beat, a quick spring, in the air, and down again to be low on the next. How high (0..1), and how deep in the knees (0..1)
  function hop(b) { var f = (b % 1 + 1) % 1, u = (f - 0.16) / 0.46; return u > 0 && u < 1 ? 4 * u * (1 - u) : 0; }
  function deep(b) { var f = (b % 1 + 1) % 1; return f < 0.16 ? 1 - f / 0.16 : f > 0.62 ? ease((f - 0.62) / 0.38) : 0; }
  function joy(b, high) { var o = mix(CHEER, LOW, deep(b) * 0.75); o.lift = high * hop(b); return o; }
  // One music, and everybody in their own way. The leaps are the winner's alone: eight beats, over and over, with leaps in them; 0 is a beat of dancing. A leap: how high (in body heights), how many turns in the air, and which of the
  // dancer's own two shapes it has up there (a turn is made tall). TO: the way they turn. LATE: where in their dance they begin, so that no two lean together
  var STAR = body([0, 0, 0], [-0.2, 0, 0], [0, 0, 2.05], [0, 0, 0.1], [0, 0, -2.05], [0, 0, -0.1], [-0.05, 0, 0.72], [0.05, 0, 0], [-0.05, 0, -0.72], [0.05, 0, 0]),
    TUCK = body([0.1, 0, 0], [-0.2, 0, 0], [0, 0, 2.7], [0, 0, 0.1], [0, 0, -2.7], [0, 0, -0.1], [-1.5, 0, 0.16], [1.9, 0, 0], [-1.5, 0, -0.16], [1.9, 0, 0]),
    TALL = body([0, 0, 0], [-0.1, 0, 0], [0, 0, 2.85], [0, 0, 0.12], [0, 0, -2.85], [0, 0, -0.12], [-0.05, 0, 0.03], [0.1, 0, 0], [0.1, 0, -0.03], [0.5, 0, 0]),
    FIST = body([0, 0.1, 0.14], [-0.15, 0, 0.1], [0, 0, 2.9], [0, 0, 0], [-0.3, 0, -0.35], [-1.7, 0, 0], [-0.9, 0, 0.1], [1.5, 0, 0], [0.1, 0, -0.12], [0.25, 0, 0]),
    SIDE = body([0, 0, -0.22], [-0.1, 0, 0.12], [0, 0, 1.5], [0, 0, 0.5], [0, 0, -2.6], [0, 0, 0.2], [-0.3, 0, 0.85], [0.9, 0, 0], [0, 0, -0.25], [0.1, 0, 0]),
    OWN = [[STAR, TUCK], [FIST, STAR], [SIDE, FIST], [TUCK, SIDE], [STAR, FIST]], TO = [1, -1, 1, -1, -1], LATE = [0, 3, 10, 5, 7],
    SHOW = [[0.34, 0, 0], [0.44, 1], 0, 0, 0, [0.38, 0, 1], 0, [0.47, 2]];
  function leap(b, L, kind) {          // low on the beat, up, and low again on the next; the higher, the longer in the air
    var f = (b % 1 + 1) % 1, w = 0.40 + 0.40 * L[0], u = clamp((f - 0.16) / w, 0, 1), air = f > 0.16 && u < 1, p = mix(CHEER, LOW, f < 0.16 ? 1 - f / 0.16 : air ? 0 : ease((f - 0.16 - w) / (0.84 - w)));
    if (air) { p = mix(p, L[1] ? TALL : OWN[kind][L[2]], ease(u / 0.3) * (1 - ease((u - 0.72) / 0.28))); p.lift = L[0] * 4 * u * (1 - u); p.spin = L[1] * TO[kind] * 2 * PI * ease(u); } return p;
  }
  function show(place, kind, b) {
    kind = kind % KINDS; if (place > 1) return mix(LOW, pose(kind, b + LATE[kind], place === 2 ? 0.7 : 0.65), ease(b / 0.6));
    var from = Math.floor(b), to = from + 1, L = SHOW[from % 8]; if (L) return leap(b, L, kind); while (!SHOW[(from - 1) % 8]) from--; while (!SHOW[to % 8]) to++;
    return to - from < 2 ? joy(b, 0.1) : mix(LOW, pose(kind, b + LATE[kind], 0.9), ease((b - from) / 0.6) * (1 - ease((b - to + 0.45) / 0.45)));          // one beat between two leaps is too short to dance in
  }
  function bob(b, a) {          // beside the steps: soft knees, lowest on the beat, and a little sway
    var d = 0.5 + 0.5 * cos(2 * PI * b), s = sin(PI * b + a); return body([0.04 + 0.05 * d, 0.07 * s, 0.05 * s], [0.02 + 0.09 * d, 0.1 * s, 0.04 * s], [-0.18 - 0.14 * d, 0, 0.26 + 0.05 * d], [-0.75 - 0.2 * d, 0, 0], [-0.18 - 0.14 * d, 0, -0.26 - 0.05 * d], [-0.75 - 0.2 * d, 0, 0], [-0.08 - 0.26 * d, 0, 0.1], [0.16 + 0.5 * d, 0, 0], [-0.08 - 0.26 * d, 0, -0.1], [0.16 + 0.5 * d, 0, 0]);
  }
  function run(p) { var s = sin(p), c = cos(p), l = Math.max(0, c), r = Math.max(0, -c); return body([0.22, 0, 0], [-0.1, 0, 0], [0.75 * s, 0, 0.25], [-1.6, 0, 0], [-0.75 * s, 0, -0.25], [-1.6, 0, 0], [-0.35 - 0.65 * s, 0, 0.05], [0.35 + 0.95 * l, 0, 0], [-0.35 + 0.65 * s, 0, -0.05], [0.35 + 0.95 * r, 0, 0]); }
  var HEART = Scene.STROKE / 2, OFF = { 1: -1, 2: -1.5, 3: -2 };
  // o: t seconds from the winner's landing, place, kind (their dance), from and to [x, y, facing], big (a body height), still (no movement wanted)
  function medal(o) {
    var b = o.t / HEART, on = o.place < 4 && o.to, off = on ? OFF[o.place] : 0, u = on ? b - off : -1, a = o.from, z = o.to || a, wait, p, x, y, q, k;
    if (o.still) return on && b >= 0 ? stand(CHEER, z[0], z[1], z[2], o.big) : stand(STAND, a[0], a[1], a[2], o.big);
    wait = bob(b, a[0]); if (!on) return stand(wait, a[0], a[1], a[2], o.big);
    if (u <= 0) return stand(mix(wait, LOW, ease((u + 0.25) / 0.25) * 0.5), a[0], a[1], a[2], o.big);
    if (u < 1) {          // two strides, a dip, and up. They look where they run, and turn to us in the air
      var dx = z[0] - a[0], far = Math.min(1, Math.abs(dx) / 1.2), side = dx > 0 ? 30 : 150, g = clamp(u / 0.60, 0, 1), f = clamp((u - 0.60) / 0.40, 0, 1), near = a[0] + dx * 0.80; k = ease(u / 0.10) * far;
      p = mix(LOW, run(g * PI * 4), k * (1 - ease((u - 0.44) / 0.14))); p = mix(p, LEAP, ease(f / 0.4)); p = mix(p, CHEER, ease((f - 0.45) / 0.35)); p = mix(p, LOW, ease((f - 0.75) / 0.25) * 0.75);
      x = f ? lerp(near, z[0], f) : lerp(a[0], near, g * (0.35 + 0.65 * g)); y = f ? lerp(a[1], z[1], f) + 4 * f * (1 - f) * 0.36 * (o.big || B) : a[1]; p.lift = f ? 0 : 0.07 * Math.abs(sin(g * PI * 4)) * k;
      q = lerp(lerp(a[2], side, k), z[2], ease((u - 0.52) / 0.40)); return stand(p, x, y, q, o.big);
    }
    return stand(b >= 0 ? show(o.place, o.kind, b) : o.place === 2 ? mix(LOW, CHEER, sin(PI * clamp(-2 * b, 0, 1))) : joy(b, 0.12), z[0], z[1], z[2], o.big);
  }
  // turned about x, y and z, in that order from the outside in: [x to their left, y up, z forward]
  function turn(r, v) {
    var c = cos(r[2]), s = sin(r[2]), x = v[0] * c - v[1] * s, y = v[0] * s + v[1] * c, z = v[2], t; c = cos(r[1]); s = sin(r[1]); t = x * c + z * s; z = z * c - x * s; x = t; c = cos(r[0]); s = sin(r[0]); return [x, y * c - z * s, y * s + z * c];
  }
  function plus(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; } function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function stand(p, x, y, facing, big) {
    var X = turn(p.torso, [1, 0, 0]), Y = turn(p.torso, [0, 1, 0]), Z = turn(p.torso, [0, 0, 1]), J = { hip: [0, 0, 0], sho: [0, SPINE, 0] }, own = function (v) { return [v[2], v[1], -v[0]]; }, rel = function (v) { return [dot(v, Z), dot(v, Y), -dot(v, X)]; }, low = 9, mid = 0, fore = 0, i; big = big || B;          // the joints are told from the trunk: [forward, up, to their right]
    for (i = 0; i < 2; i++) {
      var k = i ? -1 : 1, sh = [k * 0.088, SPINE - 0.012, 0], el = plus(sh, turn(p['sh' + i], [0, -UPPER, 0])), ha = plus(el, turn(p['sh' + i], turn(p['el' + i], [0, -FORE, 0]))), hip = [k * 0.045, 0, 0], kn = plus(hip, turn(p['hip' + i], [0, -THIGH, 0])), an = plus(kn, turn(p['hip' + i], turn(p['kn' + i], [0, -SHIN, 0]))), so = plus(an, [0, -SOLE, 0]);
      J['sh' + i] = own(sh); J['elb' + i] = own(el); J['hand' + i] = own(ha); J['knee' + i] = rel(kn); J['ank' + i] = rel(an); J['sole' + i] = rel(so); J['toe' + i] = rel(plus(an, [k * 0.02, -0.03, 0.08])); J['pitch' + i] = Math.atan2(Y[2], Z[2]); low = Math.min(low, so[1]); mid += so[0] / 2; fore += so[2] / 2;
    }
    var h = p.head[0], tip = turn([0, 0, p.head[2]], [0, 0.155, 0]); J.head = [sin(h) * 0.155 + 0.02, SPINE + tip[1] * cos(h), -tip[0]]; J.tip = h; J.sole = [0, low, 0]; J.mid = [0, SPINE / 2, 0];
    // the trunk as the three turns the venue knows: phi in the picture, tilt toward us, psi about its own length
    var q = facing * PI / 180 + p.spin, out = function (v) { return [v[2] * cos(q) + v[0] * sin(q), v[1], -v[2] * sin(q) + v[0] * cos(q)]; }, u = out(Y), f = out(Z), tilt = Math.asin(clamp(u[2], -1, 1)), phi = Math.atan2(-u[0], u[1]), f0 = [cos(phi), sin(phi), 0], n = [-sin(phi) * sin(tilt), cos(phi) * sin(tilt), -cos(tilt)];
    return { x: x - (mid * sin(q) + fore * cos(q)) * big, y: y + (p.lift - low) * big, phi: phi, psi: Math.atan2(dot(f, n), dot(f, f0)), tilt: tilt, pose: A.POSE.cheer, J: J, phase: 'out', v: 0, stands: true, lost: true };
  }
  window.Dance = { HEART: HEART, medal: medal, pose: pose, stand: stand, mix: mix, STAND: STAND, CHEER: CHEER, KINDS: KINDS };
})();
