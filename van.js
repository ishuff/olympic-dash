/* The van, exactly from the side, as the rower is. Written in metres, y up, 0 the road; the roof is seen from a little above, as the pool's deck is.
   Its outline, windows and the ways of leaning out come from the other artist's van (journeyB); what moves is new: wheels, springs, the door, the wind.
     Van.draw(x, px, py, s, o)   s: pixels to a metre
       o.pal     a sky of the game (its colours); o.dark: the colour of the people in this venue
       o.people  1 to 8 of { main, cap, gone }   the first four each have a window to lean out of; five to eight sit behind them, a head higher, at the same windows
       o.t, o.roll (metres driven), o.speed (0..1), o.brake (-1..1), o.sink (metres), o.door (0..1), o.slip (metres the skis have slid), o.look (0 the road, 1 the venue), o.dog (true: at the first window, or in the doorway when the door is open), o.swing (what everybody inside does with the van: a function of the seconds one is behind the others, that gives sway, lean and breath, each about -1..1), o.lamp (0..1, the light inside), o.off (true: the red ski has left the roof) */
(function () {
  'use strict';
  var Q = Scene.kit, lerp = Q.lerp, clamp = Q.clamp, rgba = Q.rgba, limb = Q.limb, smooth = Q.smooth, TAU = Math.PI * 2, CREAM = Q.CREAM, RED = Q.RED, sin = Math.sin;
  function mix(a, b, t) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), c = function (s) { return Math.round(lerp((p >> s) & 255, (q >> s) & 255, clamp(t, 0, 1))); }; return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); }
  var BELT = 1.13, RISE = 0.30, OUT = (function () {
    var L = [], b = function (p, q, r, s) { for (var i = L.length ? 1 : 0; i <= 8; i++) { var t = i / 8, u = 1 - t; L.push([u * u * u * p[0] + 3 * u * u * t * q[0] + 3 * u * t * t * r[0] + t * t * t * s[0], u * u * u * p[1] + 3 * u * u * t * q[1] + 3 * u * t * t * r[1] + t * t * t * s[1]]); } };
    b([-2.42, 0.42], [-2.56, 0.44], [-2.60, 0.62], [-2.60, 0.86]); b([-2.60, 0.86], [-2.60, 1.05], [-2.58, 1.08], [-2.57, BELT]); b([-2.57, BELT], [-2.50, 1.86], [-2.42, 2.12], [-1.92, 2.14]); b([-1.92, 2.14], [-0.6, 2.20], [0.8, 2.20], [1.50, 2.14]); b([1.50, 2.14], [1.98, 2.10], [2.16, 1.78], [2.36, BELT]); b([2.36, BELT], [2.54, 1.10], [2.60, 0.98], [2.60, 0.80]); b([2.60, 0.80], [2.60, 0.56], [2.56, 0.43], [2.42, 0.42]); return L;
  })();
  var WIN = [[-2.24, 0.96], [-1.14, 0.96], [-0.04, 0.96], [1.06, 0.84]], SILL = 1.24, HEAD = 0.66, SEATS = [3, 1, 0, 2], ROW2 = [1, 0, 2, 3];
  function rr(x, a, y, w, h, r) { x.beginPath(); x.roundRect(a, y, w, h, r); }
  function pane(x, i, m) { var q = WIN[i], a = q[0] + m, b = q[0] + q[1] - m, y0 = SILL + m, y1 = SILL + HEAD - m, r = 0.15; if (i < 3) { rr(x, a, y0, b - a, y1 - y0, r); return; } x.beginPath(); x.moveTo(a + r, y0); x.lineTo(b + 0.12 - r, y0); x.quadraticCurveTo(b + 0.15, y0, b + 0.09, y0 + r); x.lineTo(b - 0.08, y1 - r); x.quadraticCurveTo(b - 0.14, y1, b - 0.14 - r, y1); x.lineTo(a + r, y1); x.quadraticCurveTo(a, y1, a, y1 - r); x.lineTo(a, y0 + r); x.quadraticCurveTo(a, y0, a + r, y0); x.closePath(); }
  function outline(x, up) { x.beginPath(); OUT.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1] + (up || 0)); else x.moveTo(p[0], p[1] + (up || 0)); }); x.closePath(); }

  function colours(P, lamp) { var B = '#3f7f8c'; return { side: mix(CREAM, P.far[0], 0.24), roof: mix(CREAM, P.sky[3], 0.14), rim: mix(CREAM, P.sun, 0.5), low: mix(B, P.near, 0.10), lowDark: mix(B, P.near, 0.62), lowSun: mix(B, P.far[1], 0.45), glass: mix(mix('#23424d', P.near, 0.4), '#f3c077', lamp || 0), shine: mix('#23424d', P.sky[1], 0.55), tyre: P.tree, trim: mix(CREAM, P.sky[3], 0.12), iron: P.near, oar: mix(P.far[1], '#8a5a3c', 0.35), inside: mix('#23424d', P.tree, 0.7) }; }

  /* How they ride: from the sill, in metres. Shoulder, head, then the near arm (elbow, hand) and the far one. Nobody waves. One lets an arm hang down outside, two have an arm along the sill, one the chin on a hand, one looks back the way they came. And the dog has the front corner of the first window */
  var POSES = [
    { sho: [0.02, 0.36], head: [0.10, 0.67], n: [[0.17, 0.05], [0.215, -0.23]], f: [[0.26, 0.10], [0.44, 0.04]], tilt: -0.06, lag: 0.95, hang: 1 },
    { sho: [0.00, 0.33], head: [0.16, 0.60], n: [[0.27, 0.05], [0.235, 0.415]], f: [[0.12, 0.06], [0.40, 0.045]], tilt: -0.16, lag: 0.62 },
    { sho: [0.02, 0.38], head: [-0.05, 0.69], n: [[-0.16, 0.07], [0.20, 0.045]], f: [[0.24, 0.10], [0.36, 0.04]], tilt: 0.04, lag: 0.34, back: 1 },
    { sho: [-0.06, 0.28], head: [0.03, 0.52], n: [[-0.14, 0.055], [0.24, 0.045]], f: [[0.14, 0.10], [0.30, 0.04]], tilt: -0.08, lag: 0 }];
  // the caps of the four sports: the rower's, the skier's, the jumper's, the diver's
  function cap(x, kind, r, coat) {
    if (kind === 0) { x.fillStyle = mix(coat, '#1f2a38', 0.42); x.beginPath(); x.arc(0, r * 0.20, r * 0.99, 0, Math.PI); x.lineTo(-r * 0.99, r * 0.10); x.lineTo(r * 1.68, r * 0.10); x.closePath(); x.fill(); return; }
    if (kind === 1) { x.fillStyle = coat; x.beginPath(); x.moveTo(r * 1.02, r * 0.18); x.bezierCurveTo(r * 0.98, r * 1.25, -r * 0.35, r * 1.62, -r * 0.95, r * 0.85); x.bezierCurveTo(-r * 1.15, r * 0.5, -r * 1.08, r * 0.1, -r * 1.02, -r * 0.08); x.closePath(); x.fill(); x.strokeStyle = x.fillStyle = CREAM; x.lineWidth = r * 0.34; x.lineCap = 'round'; x.beginPath(); x.moveTo(r * 0.98, r * 0.16); x.lineTo(-r, -r * 0.06); x.stroke(); x.beginPath(); x.arc(-r * 0.72, r * 1.42, r * 0.36, 0, TAU); x.fill(); return; }
    if (kind === 2) { x.fillStyle = coat; x.beginPath(); x.arc(-r * 0.05, r * 0.12, r * 1.18, 0.06, Math.PI * 1.20); x.quadraticCurveTo(-r * 0.2, -r * 0.5, r * 0.5, -r * 0.05); x.closePath(); x.fill(); return; }
    x.fillStyle = CREAM; x.beginPath(); x.arc(0, r * 0.10, r * 1.05, 0.10, Math.PI * 1.06); x.closePath(); x.fill();
  }
  function person(x, i, w, p, o) {
    // what lies on the sill stays there; the shoulders and the head go with the van, the head most
    var q = POSES[w], a0 = WIN[w][0] + WIN[w][1] * 0.42, m = o.swing(q.lag), k = o.look, P = function (v, free) { var f = free * clamp(v[1], 0, 1); return [a0 + v[0] + f * (0.048 * m.sway + 0.12 * m.lean), SILL + 0.02 + v[1] + free * (0.006 * m.breath - 0.03 * Math.max(0, m.lean) * v[1])]; };
    var chin = w === 1 ? 1 : 0, sho = P(q.sho, 1), hd = P([q.head[0] - 0.02 * k * (1 - chin), q.head[1] + 0.012 * k * (1 - chin)], 1), ne = P(q.n[0], 0), nh = q.hang ? [a0 + q.n[1][0] + 0.05 * m.sway + 0.10 * m.lean, SILL + 0.02 + q.n[1][1]] : P(q.n[1], chin), fe = P(q.f[0], 0), fh = P(q.f[1], 0), hip = P([-0.04, -0.12], 0), c = p.main, r = 0.150, face = q.back ? lerp(-1, 1, smooth((k - 0.15) / 0.7)) : 1; if (q.back) face = face < 0 ? Math.min(face, -0.35) : Math.max(face, 0.35);
    x.fillStyle = mix(c, o.dark, 0.34); limb(x, sho, 0.095, fe, 0.075); x.fillStyle = o.dark; limb(x, fe, 0.068, fh, 0.054);
    x.save(); x.beginPath(); x.rect(-4, SILL, 8, 3); x.clip(); x.fillStyle = c; limb(x, hip, 0.155, sho, 0.185); x.restore();
    x.fillStyle = o.dark; limb(x, [lerp(sho[0], hd[0], 0.3), lerp(sho[1], hd[1], 0.3)], 0.075, hd, 0.07); x.save(); x.translate(hd[0], hd[1]); x.rotate(q.tilt + 0.05 * m.sway + (0.20 - 0.14 * chin) * k); x.scale(face, 1); x.beginPath(); x.ellipse(0, 0, r * 0.92, r * 1.06, 0, 0, TAU); x.fill(); cap(x, p.cap, r, c); x.restore();
    x.fillStyle = mix(c, o.dark, 0.20); limb(x, sho, 0.112, ne, 0.088); x.fillStyle = c; limb(x, sho, 0.104, ne, 0.083); x.fillStyle = o.dark; limb(x, ne, 0.072, nh, 0.056); x.beginPath(); x.arc(nh[0], nh[1], 0.066, 0, TAU); x.fill();
  }
  function behind(x, i, w, p, o) { var m = o.swing(POSES[w].lag + 0.2), a = WIN[w][0] + WIN[w][1] * 0.86 + 0.018 * m.sway + 0.05 * m.lean, y = SILL + 0.40 + 0.005 * m.breath, r = 0.145; x.save(); pane(x, w, 0); x.clip(); x.fillStyle = mix(p.main, o.dark, 0.12); limb(x, [a, y - 0.52], 0.24, [a, y - 0.27], 0.17); x.restore(); x.fillStyle = o.dark; x.beginPath(); x.ellipse(a, y, r * 0.92, r * 1.06, 0, 0, TAU); x.fill(); x.save(); x.translate(a, y); x.rotate(0.2 * o.look); cap(x, p.cap, r, p.main); x.restore(); }
  function wheel(x, a, o, C) { x.fillStyle = C.tyre; x.beginPath(); x.arc(a, 0.37, 0.37, 0, TAU); x.fill(); x.fillStyle = C.side; x.beginPath(); x.arc(a, 0.37, 0.195, 0, TAU); x.fill(); x.fillStyle = C.lowDark; for (var i = 0; i < 5; i++) { var q = -o.roll / 0.37 + i * TAU / 5; x.beginPath(); x.arc(a + Math.cos(q) * 0.125, 0.37 + sin(q) * 0.125, 0.026, 0, TAU); x.fill(); } x.beginPath(); x.arc(a, 0.37, 0.045, 0, TAU); x.fill(); }
  function ski(x, y, c, a0, a1) { x.strokeStyle = c; x.lineWidth = 0.055; x.beginPath(); x.moveTo(a0, y); x.lineTo(a1 - 0.30, y); x.bezierCurveTo(a1 - 0.14, y, a1 - 0.05, y + 0.05, a1, y + 0.15); x.stroke(); }
  function rack(x, o, C) { var y = 2.34, g = o.slip || 0; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = C.iron; x.lineWidth = 0.05; [-1.55, 0.95].forEach(function (a) { x.beginPath(); x.moveTo(a, 2.16); x.lineTo(a, y + 0.38); x.stroke(); }); [[0.40, 0], [0.29, -0.55]].forEach(function (q) { x.strokeStyle = C.oar; x.lineWidth = 0.05; x.beginPath(); x.moveTo(-2.6 + q[1], y + q[0]); x.lineTo(1.3 + q[1], y + q[0]); x.stroke(); x.fillStyle = RED; x.beginPath(); x.ellipse(-2.82 + q[1], y + q[0], 0.31, 0.075, -0.06, 0, TAU); x.fill(); }); ski(x, y + 0.17, CREAM, -2.0 + g, 1.70 + g); if (!o.off) ski(x, y + 0.10, RED, -1.8 + g * 1.5, 1.95 + g * 1.5); ski(x, y + 0.03, '#f2b84b', -1.95 + g * 0.6, 0.95 + g * 0.6); }

  // the dog: dark, one red collar. pose: 'sit', 'stand', 'run'; q: where in its stride; feet at 0,0, looking right
  function dog(x, pose, q, dark, tail) {
    x.lineCap = 'round'; x.fillStyle = dark; var f = pose === 'run', leg = function (a, b, c, d) { limb(x, [a, b], 0.055, [c, d], 0.030); }, w = sin(tail) * 0.10;
    if (pose === 'sit') { limb(x, [-0.10, 0.12], 0.115, [0.05, 0.40], 0.095); leg(0.07, 0.36, 0.09, 0.02); leg(0.02, 0.34, 0.03, 0.02); limb(x, [-0.12, 0.05], 0.06, [0.02, 0.03], 0.035); limb(x, [-0.18, 0.05], 0.035, [-0.40, 0.10 + w], 0.015); limb(x, [0.05, 0.42], 0.07, [0.10, 0.56], 0.07); x.save(); x.translate(0.12, 0.60); x.rotate(0.30); }
    else { var s = sin(q), c = Math.cos(q), g = f ? 0.17 : 0.02; limb(x, [-0.24, 0.36], 0.085, [0.16, 0.38], 0.105); leg(-0.24, 0.32, -0.26 + g * s, 0.02 + (f ? 0.05 * Math.max(0, c) : 0)); leg(-0.19, 0.32, -0.20 + g * sin(q + 0.8), 0.02 + (f ? 0.05 * Math.max(0, Math.cos(q + 0.8)) : 0)); leg(0.17, 0.33, 0.18 - g * s, 0.02 + (f ? 0.05 * Math.max(0, -c) : 0)); leg(0.13, 0.33, 0.13 - g * sin(q + 0.8), 0.02 + (f ? 0.05 * Math.max(0, -Math.cos(q + 0.8)) : 0)); limb(x, [-0.30, 0.40], 0.035, [-0.46, 0.55 + w], 0.015); limb(x, [0.18, 0.42], 0.075, [0.28, 0.54], 0.07); x.save(); x.translate(0.31, 0.58); }
    x.beginPath(); x.ellipse(0, 0, 0.095, 0.085, 0, 0, TAU); x.fill(); limb(x, [0.04, -0.01], 0.055, [0.17, -0.03], 0.032); limb(x, [-0.05, 0.05], 0.045, [-0.10, -0.09], 0.030); x.restore(); x.strokeStyle = RED; x.lineWidth = 0.045; x.beginPath(); if (pose === 'sit') { x.moveTo(0.02, 0.50); x.lineTo(0.14, 0.47); } else { x.moveTo(0.17, 0.52); x.lineTo(0.27, 0.45); } x.stroke();
  }

  function draw(x, px, py, s, o) {
    var P = o.pal, C = colours(P, o.lamp), i, D = clamp(o.door || 0, 0, 1), who = o.people, n = who.length; x.save(); x.translate(px, py); x.scale(s, -s);
    // the low sun stands behind it and to the right: a metre of height throws 0.8 to the left and 2.6 towards us, as on the deck of the pool
    x.fillStyle = 'rgba(' + P.shadow + ',.22)'; x.beginPath(); x.moveTo(2.52, 0.04); x.lineTo(-2.5, 0.04); x.lineTo(-4.05, -0.62); x.quadraticCurveTo(-4.35, -0.80, -3.8, -0.80); x.lineTo(0.3, -0.80); x.quadraticCurveTo(0.8, -0.80, 1.1, -0.66); x.closePath(); x.fill(); x.fillStyle = 'rgba(' + P.shadow + ',.34)'; rr(x, -2.5, -0.05, 5.0, 0.20, 0.09); x.fill();
    var body = function (f) { x.save(); x.translate(0, -(o.sink || 0)); x.translate(0, 0.5); x.rotate(-(o.dip || 0)); x.translate(0, -0.5); f(); x.restore(); };
    body(function () {
      x.fillStyle = C.lowDark; x.fillRect(-2.4, 0.34, 4.8, 0.3);
      // the roof, from a little above, then the side
      outline(x, RISE); x.save(); x.clip(); x.fillStyle = C.roof; x.fillRect(-3, 1.6, 6, 2); x.fillStyle = C.shine; x.beginPath(); x.moveTo(1.94, 2.02 + RISE); x.lineTo(2.30, BELT + 0.12); x.lineTo(2.8, BELT); x.lineTo(2.8, 2.5); x.fill(); x.restore();
      x.fillStyle = C.lowSun; x.beginPath(); x.moveTo(2.36, BELT); x.bezierCurveTo(2.56, 1.14 + 0.1, 2.66, 1.10, 2.66, 0.9); x.lineTo(2.62, 0.55); x.lineTo(2.3, 0.5); x.fill();
      outline(x); x.save(); x.clip(); x.fillStyle = C.side; x.fillRect(-3, BELT, 6, 2); x.fillStyle = C.low; x.fillRect(-3, 0, 6, BELT); x.fillStyle = C.lowDark; x.fillRect(-3, 0.3, 6, 0.20); x.fillStyle = C.trim; x.fillRect(-3, BELT - 0.035, 6, 0.07); [-1.52, 1.62].forEach(function (a) { x.fillStyle = C.lowDark; x.beginPath(); x.arc(a, 0.37, 0.50, 0, TAU); x.fill(); }); x.restore();
      for (i = 0; i < 4; i++) { x.fillStyle = C.trim; pane(x, i, -0.045); x.fill(); x.fillStyle = C.glass; pane(x, i, 0); x.fill(); x.save(); pane(x, i, 0); x.clip(); x.fillStyle = rgba(P.sky[1], 0.30); x.beginPath(); var a = WIN[i][0]; x.moveTo(a + 0.42, SILL); x.lineTo(a + 0.64, SILL); x.lineTo(a + 1.00, SILL + HEAD); x.lineTo(a + 0.78, SILL + HEAD); x.fill(); x.restore(); }
      x.strokeStyle = rgba(P.near, 0.40); x.lineWidth = 0.022; x.beginPath(); x.moveTo(-0.09, 0.50); x.lineTo(-0.09, 1.10); x.moveTo(-1.02, 0.56); x.lineTo(-1.02, 1.10); x.stroke();
      // the front door: hinged at the front, it opens towards us, so it is seen narrower and a little lower
      if (D > 0.01) { x.fillStyle = C.inside; x.beginPath(); x.moveTo(1.0, 0.52); x.lineTo(1.0, 2.02); x.lineTo(1.72, 2.02); x.bezierCurveTo(1.98, 1.96, 2.04, 1.6, 2.2, BELT); x.lineTo(2.12, 0.86); x.lineTo(1.9, 0.86); x.arc(1.62, 0.37, 0.56, 1.05, 2.5); x.lineTo(1.16, 0.52); x.closePath(); x.fill(); if (o.dog) { x.save(); x.translate(1.36, 0.62); dog(x, 'sit', 0, o.dark, o.t * 14); x.restore(); } }
      x.strokeStyle = x.fillStyle = C.trim; rr(x, -2.68, 0.46, 0.34, 0.15, 0.04); x.fill(); rr(x, 2.36, 0.46, 0.34, 0.15, 0.04); x.fill(); x.fillStyle = P.sun; x.beginPath(); x.ellipse(2.56, 0.90, 0.055, 0.14, 0, 0, TAU); x.fill(); x.fillStyle = RED; rr(x, -2.60, 0.80, 0.07, 0.20, 0.03); x.fill();
      // the sun along the brow
      x.strokeStyle = C.rim; x.lineWidth = 0.05; x.lineCap = 'round'; x.beginPath(); for (i = 19; i <= 33; i++) x.lineTo(OUT[i][0], OUT[i][1] + RISE); x.stroke(); rack(x, o, C);
      for (i = 4; i < Math.min(n, 8); i++) behind(x, i, ROW2[i - 4], who[i], o);
      if (!D) { x.strokeStyle = rgba(P.near, 0.40); x.lineWidth = 0.022; x.beginPath(); x.moveTo(1.00, 0.56); x.lineTo(1.00, 1.10); x.stroke(); x.fillStyle = C.trim; rr(x, 1.10, 0.96, 0.22, 0.045, 0.02); x.fill(); }
      else { var k = Math.cos(D * 1.35), low = -0.17 * sin(D * 1.35) * 1.1; x.save(); x.translate(2.12, low * 0.5); x.transform(k, -low * 0.9, 0, 1, 0, 0); x.translate(-2.12, 0); x.fillStyle = C.low; x.beginPath(); x.moveTo(1.0, 0.52); x.lineTo(1.0, BELT); x.lineTo(2.2, BELT); x.lineTo(2.12, 0.86); x.lineTo(1.9, 0.86); x.lineTo(1.3, 0.52); x.fill(); x.fillStyle = C.side; x.beginPath(); x.moveTo(1.0, BELT); x.lineTo(1.0, 2.02); x.lineTo(1.72, 2.02); x.bezierCurveTo(1.98, 1.96, 2.04, 1.6, 2.2, BELT); x.fill(); x.fillStyle = C.glass; pane(x, 3, 0); x.fill(); x.fillStyle = C.trim; x.fillRect(1.0, BELT - 0.035, 1.18, 0.07); x.restore(); }
      for (i = 0; i < Math.min(n, 4); i++) if (!who[i].gone) person(x, i, SEATS[i], who[i], o);
      if (o.dog && !D) { var m = o.swing(0.15); x.save(); x.beginPath(); x.rect(1.0, SILL, 2, 2); x.clip(); x.translate(1.60 + 0.012 * m.sway + 0.03 * m.lean, SILL - 0.20 + 0.006 * m.breath); x.scale(1.06, 1.06); dog(x, 'sit', 0, o.dark, 0); x.restore(); }
    });
    wheel(x, -1.52, o, C); wheel(x, 1.62, o, C); x.restore();
  }
  window.Van = { draw: draw, dog: function (x, px, py, s, pose, q, dark, tail) { x.save(); x.translate(px, py); x.scale(s, -s); dog(x, pose, q, dark, tail || 0); x.restore(); }, mix: mix,
    // the same van as a sign, for the line at the foot. k: its length in pixels
    sign: function (x, px, py, k, c) { x.save(); x.translate(px, py); x.scale(k / 5.2, -k / 5.2); x.strokeStyle = RED; x.lineWidth = 0.34; x.lineCap = 'round'; x.beginPath(); x.moveTo(-2.7, 2.72); x.lineTo(1.6, 2.72); x.stroke(); x.fillStyle = CREAM; outline(x, 0.15); x.fill(); x.save(); outline(x, 0.15); x.clip(); x.fillStyle = '#3f8f9c'; x.fillRect(-3, 0, 6, 1.12); x.restore(); x.fillStyle = c; WIN.forEach(function (q) { rr(x, q[0] + 0.02, 1.40, 0.82, 0.58, 0.1); x.fill(); }); [-1.5, 1.6].forEach(function (a) { x.fillStyle = c; x.beginPath(); x.arc(a, 0.42, 0.52, 0, TAU); x.fill(); x.fillStyle = CREAM; x.beginPath(); x.arc(a, 0.42, 0.18, 0, TAU); x.fill(); }); x.restore(); } };
})();
