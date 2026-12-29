/* Olympics Dash: how somebody dances on the podium.
   Only the movement is here: which way every limb points at a moment of the music. The figure that moves is the game's own (aerials-venue.js draws it).
   The moves are those of the dance floor in Citynami. There each limb is turned about three axes: x bends it forward (minus) and back, z lifts it sideways. Here the same turns are worked out as joints.
     Dance.pose(kind, b, k)   b: beats since the music began. k: how much of it, 0..1; past a half they leave the ground, past two thirds they turn once round every other bar
     Dance.stand(pose, x, y, facing)   a person in that pose with their feet at x, y, as Venue.athlete wants them. facing: degrees, 90 is square to us */
(function () {
  'use strict';
  var Q = Scene.kit, A = AerialJump, lerp = Q.lerp, clamp = Q.clamp, B = A.B, sin = Math.sin, cos = Math.cos, PI = Math.PI, KINDS = 5, THIGH = 0.235, SHIN = 0.235, SOLE = 0.05, SPINE = 0.345, UPPER = 0.185, FORE = 0.175;
  function ease(t) { return t * t * (3 - 2 * t); }
  function mix(a, b, t) { var o = {}; Object.keys(a).forEach(function (k) { o[k] = Array.isArray(a[k]) ? a[k].map(function (v, i) { return lerp(v, b[k][i], t); }) : lerp(a[k], b[k], t); }); return o; }
  function body(torso, head, sh, el, sh2, el2, hip, kn, hip2, kn2) { return { torso: torso, head: head, sh0: sh, el0: el, sh1: sh2, el1: el2, hip0: hip, kn0: kn, hip1: hip2, kn1: kn2, lift: 0, spin: 0 }; }          // 0 their left, 1 their right
  var STAND = body([0.02, 0, 0], [0, 0, 0], [0, 0, 0.35], [-0.35, 0, 0], [0, 0, -0.35], [-0.35, 0, 0], [0, 0, 0.09], [0, 0, 0], [0, 0, -0.09], [0, 0, 0]),
    CHEER = body([-0.06, 0, 0], [-0.16, 0, 0], [0, 0, 2.62], [0, 0, 0.18], [0, 0, -2.62], [0, 0, -0.18], [0, 0, 0.12], [0, 0, 0], [0, 0, -0.12], [0, 0, 0]);
  // two moves for each dancer, and they go from one to the other every couple of bars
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
  function pose(kind, b, k) {
    var s = sin(PI * b), a = Math.abs(s), m = MOVES[((kind % KINDS) + KINDS) % KINDS](b, s, a, sin(2 * PI * b), 0.6 + 0.7 * k), o = mix(m[0], m[1], ease(clamp(0.5 - 0.8 * cos(PI * b / 8), 0, 1)));
    o.lift = k > 0.5 ? 0.11 * a * (k - 0.5) * 2 : 0; o.spin = k > 0.66 && Math.floor(b / 4) % 4 === 3 ? ease(clamp((b % 4 - 0.5) / 3, 0, 1)) * 2 * PI : 0; return o;          // lift: in body heights
  }
  // turned about x, y and z, in that order from the outside in: [x to their left, y up, z forward]
  function turn(r, v) {
    var c = cos(r[2]), s = sin(r[2]), x = v[0] * c - v[1] * s, y = v[0] * s + v[1] * c, z = v[2], t; c = cos(r[1]); s = sin(r[1]); t = x * c + z * s; z = z * c - x * s; x = t; c = cos(r[0]); s = sin(r[0]); return [x, y * c - z * s, y * s + z * c];
  }
  function plus(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; } function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function stand(p, x, y, facing) {
    var X = turn(p.torso, [1, 0, 0]), Y = turn(p.torso, [0, 1, 0]), Z = turn(p.torso, [0, 0, 1]), J = { hip: [0, 0, 0], sho: [0, SPINE, 0] }, own = function (v) { return [v[2], v[1], -v[0]]; }, rel = function (v) { return [dot(v, Z), dot(v, Y), -dot(v, X)]; }, low = 9, mid = 0, fore = 0, i;          // the joints are told from the trunk: [forward, up, to their right]
    for (i = 0; i < 2; i++) {
      var k = i ? -1 : 1, sh = [k * 0.088, SPINE - 0.012, 0], el = plus(sh, turn(p['sh' + i], [0, -UPPER, 0])), ha = plus(el, turn(p['sh' + i], turn(p['el' + i], [0, -FORE, 0]))), hip = [k * 0.045, 0, 0], kn = plus(hip, turn(p['hip' + i], [0, -THIGH, 0])), an = plus(kn, turn(p['hip' + i], turn(p['kn' + i], [0, -SHIN, 0]))), so = plus(an, [0, -SOLE, 0]);
      J['sh' + i] = own(sh); J['elb' + i] = own(el); J['hand' + i] = own(ha); J['knee' + i] = rel(kn); J['ank' + i] = rel(an); J['sole' + i] = rel(so); J['pitch' + i] = Math.atan2(Y[2], Z[2]); low = Math.min(low, so[1]); mid += so[0] / 2; fore += so[2] / 2;
    }
    var h = p.head[0], tip = turn([0, 0, p.head[2]], [0, 0.155, 0]); J.head = [sin(h) * 0.155 + 0.02, SPINE + tip[1] * cos(h), -tip[0]]; J.tip = h; J.sole = [0, low, 0]; J.mid = [0, SPINE / 2, 0];
    // the trunk as the three turns the venue knows: phi in the picture, tilt toward us, psi about its own length
    var q = facing * PI / 180 + p.spin, out = function (v) { return [v[2] * cos(q) + v[0] * sin(q), v[1], -v[2] * sin(q) + v[0] * cos(q)]; }, u = out(Y), f = out(Z), tilt = Math.asin(clamp(u[2], -1, 1)), phi = Math.atan2(-u[0], u[1]), f0 = [cos(phi), sin(phi), 0], n = [-sin(phi) * sin(tilt), cos(phi) * sin(tilt), -cos(tilt)];
    return { x: x - (mid * sin(q) + fore * cos(q)) * B, y: y + (p.lift - low) * B, phi: phi, psi: Math.atan2(dot(f, n), dot(f, f0)), tilt: tilt, pose: A.POSE.cheer, J: J, phase: 'out', v: 0, stands: true, lost: true };
  }
  window.Dance = { pose: pose, stand: stand, mix: mix, STAND: STAND, CHEER: CHEER, KINDS: KINDS };
})();
