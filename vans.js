/* Other vehicles for the ride. E, F and G are the old touring bus made calm, between the first van (van.js) and these; A to D are the round before it, drawn by the laws of the rower: a long low line, few planes, one red, light on one edge, true proportions; no outlines, no faces.
   Each can stand where Van stands (van.js):  new Ride(canvas, { ..., van: Vans.A })
     draw(x, px, py, s, o)   as Van.draw; of o it uses pal, lamp, dark, people (C, E, F and G show them), t, roll (metres driven), sink, dip, swing, and to (where they are going: that decides the load on the roof)
     sign(x, px, py, k, c)   the same vehicle for the line at the foot, k pixels long
     size                    pixels to a metre on a phone 390 wide. The same for all four, so that they can be compared
     beam                    where its lamp is, in metres
   Everything is in metres, y up, 0 the road. */
(function () {
  'use strict';
  var Q = Scene.kit, lerp = Q.lerp, clamp = Q.clamp, smooth = Q.smooth, rgba = Q.rgba, limb = Q.limb, mix = Van.mix, TAU = Math.PI * 2, CREAM = Q.CREAM, RED = Q.RED, SIZE = 34;

  // a closed shape from corners [x, y, how round]
  function sub(x, L) { var n = L.length, a = L[n - 1], b = L[0]; x.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (var i = 0; i < n; i++) { var p = L[i], q = L[(i + 1) % n]; if (p[2]) x.arcTo(p[0], p[1], q[0], q[1], p[2]); else x.lineTo(p[0], p[1]); } x.closePath(); }
  function shape(x, L) { x.beginPath(); sub(x, L); }
  function fill(x, L, c) { shape(x, L); x.fillStyle = c; x.fill(); }
  function rect(x, a, y, w, h, c) { x.fillStyle = c; x.fillRect(a, y, w, h); }
  function line(x, L, w, c) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'butt'; x.lineJoin = 'round'; x.beginPath(); L.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke(); }
  function inside(x, path, f) { x.save(); if (typeof path === 'function') path(x); else shape(x, path); x.clip(); f(); x.restore(); }

  // a colour in the light of the hour, and the same in its shade
  function hour(c, o) { return mix(mix(c, o.pal.sky[3], 0.10), mix(o.pal.far[1], o.pal.far[0], 0.45), 0.52 * (o.lamp || 0)); }
  function shade(c, o, q) { return mix(c, mix(o.pal.near, o.pal.far[0], 0.25), q); }
  function ink(o) { return mix(o.pal.tree, o.pal.near, 0.35); }

  /* The glass is one block of colour, and nobody is seen behind it. The sky of the hour lies on its upper part. The land we pass goes over it as two or three pale soft shapes, slowly, at the pace of the land. With the lamps on it is a warm even light */
  var LANDS = [[0.2, 3.9, 0.26], [4.6, 2.9, 0.44], [7.4, 4.4, 0.12]], PERIOD = 11.6;
  function glass(x, o, y0, y1) {
    var P = o.pal, n = o.lamp || 0, base = mix(mix('#1b3340', P.near, 0.45), '#efbd78', n * 0.92), g = x.createLinearGradient(0, y1, 0, y0), pale = mix(P.sky[2], CREAM, 0.35), u = (o.roll * 0.30) % PERIOD, i;
    rect(x, -5, y0 - 1, 10, y1 - y0 + 2, base); g.addColorStop(0, rgba(P.sky[1], lerp(0.50, 0.10, n))); g.addColorStop(1, rgba(P.sky[1], 0)); x.fillStyle = g; x.fillRect(-5, y0 - 1, 10, y1 - y0 + 2);
    x.fillStyle = rgba(pale, lerp(0.17, 0.11, n)); for (i = -1; i <= 1; i++) LANDS.forEach(function (L) { var a = L[0] - 4.6 - u + i * PERIOD, h = (y1 - y0) * (0.42 + L[2]); if (a > 4 || a + L[1] < -4) return; x.beginPath(); x.moveTo(a, y0 - 0.02); x.bezierCurveTo(a + L[1] * 0.26, y0, a + L[1] * 0.34, y0 + h, a + L[1] * 0.52, y0 + h); x.bezierCurveTo(a + L[1] * 0.68, y0 + h, a + L[1] * 0.74, y0, a + L[1], y0 - 0.02); x.fill(); });
  }

  // small, and half in the shadow of the body. The plate in the middle has a lighter half, so that one can see it turn
  function wheel(x, a, r, o, C) {
    var q = -o.roll / r; x.fillStyle = C.ink; x.beginPath(); x.arc(a, r, r, 0, TAU); x.fill();
    x.fillStyle = C.hub; x.beginPath(); x.arc(a, r, r * 0.50, 0, TAU); x.fill(); x.fillStyle = C.hub2; x.beginPath(); x.arc(a, r, r * 0.50, q, q + Math.PI); x.fill();
    x.fillStyle = rgba(C.ink, 0.55); x.fillRect(a - r, r * 1.02, r * 2, r);
  }
  // a..b: from where to where, h: how high. The sun stands behind and to the right
  function shadow(x, o, a, b, h) { var P = o.pal; x.fillStyle = 'rgba(' + P.shadow + ',.17)'; Q.poly(x, [[b - 0.05, 0.05], [a, 0.05], [a - 0.55 * h, -0.27 * h], [b - 0.55 * h - 0.3, -0.27 * h]]); x.fillStyle = 'rgba(' + P.shadow + ',.40)'; x.fillRect(a + 0.08, -0.03, b - a - 0.16, 0.13); }
  function body(x, o, f) { x.save(); x.translate(0, 0.5 - (o.sink || 0)); x.rotate(-(o.dip || 0) * 0.7); x.translate(0, -0.5); f(); x.restore(); }

  /* The load is what the next sport needs. y: the roof; a..b: from where to where it is flat. To the pool: nothing at all */
  function feet(x, y, a, b, C) { if (!C.rack) [a, b].forEach(function (q) { rect(x, q - 0.03, y - 0.05, 0.06, 0.10, C.ink); }); }
  function load(x, o, y, a, b, C, boat) {
    var m = (a + b) / 2;
    if (o.to === 'summer') {
      feet(x, y, lerp(a, b, 0.14), lerp(a, b, 0.86), C);
      if (boat) {          // the boat itself, upside down as it is carried, eight metres and as thin as on the water
        x.fillStyle = C.boat; x.beginPath(); x.moveTo(m - 4.15, y + 0.13); x.quadraticCurveTo(m - 1.8, y + 0.30, m, y + 0.31); x.quadraticCurveTo(m + 1.9, y + 0.30, m + 4.05, y + 0.13); x.quadraticCurveTo(m + 1.9, y + 0.08, m, y + 0.08); x.quadraticCurveTo(m - 1.8, y + 0.08, m - 4.15, y + 0.13); x.fill();
        x.fillStyle = RED; x.beginPath(); x.arc(m + 4.08, y + 0.13, 0.065, 0, TAU); x.fill(); return;
      }
      [[0.065, 0], [0.125, -0.34]].forEach(function (q) { line(x, [[m - 1.75 + q[1], y + q[0]], [m + 2.0 + q[1], y + q[0]]], 0.036, C.oar); x.fillStyle = C.red; x.beginPath(); x.ellipse(m - 2.0 + q[1], y + q[0], 0.30, 0.038, 0, 0, TAU); x.fill(); });
    } else if (o.to !== 'diving') {
      // two and two, one behind the other: two metres long, as thin as they are
      [m - 1.10, m + 1.10].forEach(function (a) { feet(x, y, a - 0.5, a + 0.5, C); [[0.055, 0, C.ink], [0.105, 0.09, C.pale], [0.155, 0.0, C.red]].forEach(function (q) { x.strokeStyle = q[2]; x.lineWidth = 0.030; x.lineCap = 'butt'; x.beginPath(); x.moveTo(a - 1.0 + q[1], y + q[0]); x.lineTo(a + 0.78 + q[1], y + q[0]); x.quadraticCurveTo(a + 0.92 + q[1], y + q[0], a + 1.0 + q[1], y + q[0] + 0.07); x.stroke(); }); });
    }
  }
  function common(o) { var P = o.pal, I = ink(o); return { ink: I, hub: mix(I, P.far[0], 0.30), hub2: mix(I, P.far[0], 0.52), oar: hour(mix('#e9d3ae', CREAM, 0.3), o), pale: hour(CREAM, o), red: hour(RED, o), boat: hour(CREAM, o) }; }
  function frame(x, px, py, s, f) { x.save(); x.translate(px, py); x.scale(s, -s); f(); x.restore(); }
  function arches(x, L, r, C) { L.forEach(function (a) { x.fillStyle = C.ink; x.beginPath(); x.arc(a, r, r + 0.05, 0, TAU); x.fill(); }); }
  // the vehicle as a sign: its silhouette, its glass, two wheels
  function sign(out, cut, wheels, colour) { return function (x, px, py, k, c) { frame(x, px, py, k / 6, function () { x.translate(0, 0.1); if (typeof out === 'function') out(x); else shape(x, out); x.fillStyle = colour; x.fill(); inside(x, out, function () { fill(x, cut, c); }); wheels.forEach(function (w) { x.fillStyle = c; x.beginPath(); x.arc(w, 0.34, 0.46, 0, TAU); x.fill(); x.fillStyle = colour; x.beginPath(); x.arc(w, 0.34, 0.18, 0, TAU); x.fill(); }); }); }; }

  // the lit windscreen: the same glass, turned towards the sky
  function screen(x, o, L) { x.fillStyle = rgba(mix(o.pal.sky[2], CREAM, 0.3), lerp(0.40, 0.18, o.lamp || 0)); Q.poly(x, L); }
  // the land's own dark, as the boat has it
  function dark(o, q) { return mix(o.pal.tree, o.pal.near, q); }

  /* ---------- A. The long line: a low coach of the late sixties, seven metres and a half. Two planes of colour, one band of dark glass from the nose to the tail, one thin red line. The body comes down over the wheels, so that only their lower half is seen ---------- */
  var LA = [[-3.74, 0.36, 0.05], [-3.80, 0.98, 0.20], [-3.56, 1.74, 0.11], [2.34, 1.78, 0.42], [3.14, 0.99, 0.30], [3.74, 0.86, 0.12], [3.78, 0.36, 0.05]], GA = [[-5, 1.00], [-5, 1.55], [5, 1.55], [5, 1.00]], WA = [-2.36, 2.44];
  function A(x, px, py, s, o) {
    var C = common(o), top = hour('#fdf8ee', o), low = shade(top, o, 0.30); frame(x, px, py, s, function () {
      shadow(x, o, -3.6, 3.6, 1.9); WA.forEach(function (a) { wheel(x, a, 0.33, o, C); }); body(x, o, function () {
        fill(x, LA, top); inside(x, LA, function () {
          rect(x, -5, 0, 10, 0.90, low); rect(x, -5, 0.90, 10, 0.045, C.red);
          inside(x, GA, function () { glass(x, o, 1.00, 1.55); screen(x, o, [[2.16, 1.7], [2.72, 0.9], [5, 0.9], [5, 1.7]]); });
        }); load(x, o, 1.76, -3.2, 2.1, C);
      });
    });
  }

  /* ---------- B. The poster plane: a silhouette, a light plane, a shadow plane, the glass one cut. Every line has one of three directions ---------- */
  var LB = [[-2.98, 0.30], [-2.62, 1.96], [1.42, 1.96], [2.62, 0.98], [2.98, 0.98], [3.06, 0.30]], GB = [[-2.46, 1.16], [-2.33, 1.72], [1.28, 1.72], [1.965, 1.16]], WB = [-1.92, 1.94];
  function B(x, px, py, s, o) {
    var C = common(o), P = o.pal, side = mix(dark(o, 0.55), P.far[0], 0.22), low = dark(o, 0.10), lit = hour(mix(P.sky[3], CREAM, 0.6), o); frame(x, px, py, s, function () {
      shadow(x, o, -2.95, 2.95, 1.96); body(x, o, function () {
        fill(x, LB, side); inside(x, LB, function () {
          x.fillStyle = lit; Q.poly(x, [[-4, 1.84], [1.37, 1.84], [2.42, 0.98], [3.0, 0.98], [3.0, 0.90], [4, 0.90], [4, 3], [-4, 3]]); x.fillStyle = low; Q.poly(x, [[-4, 0], [-4, 0.98], [-1.0, 0.98], [2.4, 0.52], [4, 0.52], [4, 0]]);
        }); inside(x, GB, function () { glass(x, o, 1.16, 1.72); }); fill(x, [[-2.94, 0.84], [-2.90, 1.02], [-2.78, 1.02], [-2.82, 0.84]], C.red);
        load(x, o, 1.96, -2.6, 1.4, C);
      }); C.ink = low; WB.forEach(function (a) { wheel(x, a, 0.33, o, C); });
    });
  }

  /* ---------- C. The quiet passengers: a small coach with one long window. The people sit behind it one after another, calm dark profiles that all look ahead; only the cap is in their colour ---------- */
  var LC = [[-3.22, 0.33, 0.08], [-3.30, 1.20, 0.30], [-3.14, 2.24, 0.20], [2.42, 2.30, 0.46], [3.10, 1.22, 0.24], [3.32, 1.02, 0.12], [3.34, 0.33, 0.08]], GC = [[-3.12, 1.20, 0.06], [-3.02, 2.02, 0.08], [2.36, 2.06, 0.20], [2.90, 1.20, 0.06]], WC = [-2.08, 2.20];
  function profile(x, a, c, dk, o, i) {
    var w = o.swing(0.25 + 0.12 * i), m = 0.010 * w.sway + 0.05 * Math.max(0, w.lean), h = [a + 0.06 + m, 1.70], r = 0.118;
    x.fillStyle = dk; x.beginPath(); x.moveTo(a - 0.24, 1.0); x.bezierCurveTo(a - 0.24, 1.34, a - 0.19 + m * 0.6, 1.47, a - 0.045 + m, 1.50); x.lineTo(h[0] - 0.045, h[1]); x.lineTo(h[0] + 0.055, h[1] - 0.06); x.lineTo(a + 0.07 + m, 1.49); x.bezierCurveTo(a + 0.15 + m * 0.6, 1.44, a + 0.19, 1.30, a + 0.20, 1.0); x.fill();
    x.save(); x.translate(h[0], h[1]); x.beginPath(); x.ellipse(0, 0, r * 0.88, r * 1.10, -0.1, 0, TAU); x.fill(); x.beginPath(); x.moveTo(r * 0.74, r * 0.30); x.lineTo(r * 1.08, -r * 0.18); x.lineTo(r * 0.70, -r * 0.30); x.lineTo(r * 0.62, -r * 0.90); x.lineTo(0, -r * 0.8); x.fill();
    x.fillStyle = c; x.beginPath(); x.moveTo(r * 0.95, r * 0.36); x.bezierCurveTo(r * 0.92, r * 1.02, r * 0.3, r * 1.28, -r * 0.1, r * 1.26); x.bezierCurveTo(-r * 0.75, r * 1.22, -r * 1.08, r * 0.6, -r * 0.94, r * 0.10); x.closePath(); x.fill(); x.restore();
  }
  function C4(x, px, py, s, o) {
    var C = common(o), P = o.pal, n = o.lamp || 0, side = dark(o, 0.55), roof = hour('#fdf8ee', o), air = mix(mix(P.sky[2], P.far[0], 0.30), '#f0c283', n * 0.95), who = o.people, dk = dark(o, 0.15), i, g; frame(x, px, py, s, function () {
      shadow(x, o, -3.2, 3.2, 2.2); body(x, o, function () {
        fill(x, LC, side); inside(x, LC, function () { rect(x, -5, 2.14, 10, 1, roof); rect(x, -5, 0, 10, 0.62, dark(o, 0.2)); rect(x, -5, 1.075, 10, 0.032, roof); arches(x, WC, 0.33, C); });
        inside(x, GC, function () {
          rect(x, -5, 1, 10, 1.3, air); g = x.createLinearGradient(0, 2.06, 0, 1.2); g.addColorStop(0, rgba(P.sky[1], lerp(0.40, 0, n))); g.addColorStop(1, rgba(P.sky[1], 0)); x.fillStyle = g; x.fillRect(-5, 1, 10, 1.3);
          for (i = Math.min(8, who.length) - 1; i >= 0; i--) profile(x, 1.94 - 0.68 * i, mix(hour(who[i].main, { pal: P, lamp: n * 0.3 }), side, 0.12), dk, o, i);
          [-2.42, -1.06, 0.30, 1.66].forEach(function (a) { rect(x, a - 0.02, 1, 0.04, 1.3, side); });
        }); load(x, o, 2.27, -2.9, 2.2, C, true);
      }); WC.forEach(function (a) { wheel(x, a, 0.33, o, C); });
    });
  }

  /* ---------- D. The long estate: dark and low as the boat, with a hairline of light along the roof, and four windows in a row, for eight. What teams really drove. To the lake it carries the boat itself ---------- */
  function outD(x) { x.beginPath(); x.moveTo(-3.46, 0.30); x.lineTo(2.84, 0.30); x.quadraticCurveTo(3.02, 0.34, 3.00, 0.56); x.quadraticCurveTo(2.96, 0.76, 2.62, 0.85); x.quadraticCurveTo(2.06, 0.97, 1.50, 1.02); x.lineTo(0.80, 1.52); x.quadraticCurveTo(0.66, 1.61, 0.40, 1.615); x.quadraticCurveTo(-1.30, 1.65, -2.86, 1.55); x.quadraticCurveTo(-3.00, 1.54, -3.08, 1.43); x.lineTo(-3.48, 0.96); x.quadraticCurveTo(-3.60, 0.82, -3.58, 0.62); x.lineTo(-3.54, 0.36); x.quadraticCurveTo(-3.53, 0.30, -3.46, 0.30); x.closePath(); }
  var GD = [[-3.22, 1.03, 0.03], [-2.89, 1.445, 0.05], [-1.30, 1.525, 0], [0.42, 1.505, 0.03], [0.68, 1.465, 0.05], [1.30, 1.03, 0.03]], WD = [-2.52, 1.98];
  function D(x, px, py, s, o) {
    var C = common(o), P = o.pal, side = mix(dark(o, 0.65), P.far[0], 0.16), up = mix(side, P.sky[2], 0.16), low = dark(o, 0.45), lit = hour(CREAM, o); frame(x, px, py, s, function () {
      shadow(x, o, -3.5, 2.95, 1.6); wheel(x, WD[0], 0.31, o, C); body(x, o, function () {
        outD(x); x.fillStyle = side; x.fill(); inside(x, outD, function () {
          rect(x, -5, 0.90, 10, 1, up); x.fillStyle = lit; Q.poly(x, [[-4, 1.535], [-1.3, 1.565], [0.42, 1.548], [0.80, 1.49], [1.0, 1.9], [-4, 1.9]]); rect(x, -5, 0, 10, 0.56, low); rect(x, -5, 0.895, 10, 0.028, lit);
          line(x, [[-3.06, 1.49], [-2.86, 1.552], [-2.1, 1.603], [-1.0, 1.627], [0.40, 1.615], [0.74, 1.572], [1.52, 1.012], [2.16, 0.942], [2.66, 0.84]], 0.055, lit);
          arches(x, [WD[1]], 0.31, C); rect(x, -3.7, 0.64, 0.17, 0.16, C.red);
        }); inside(x, GD, function () { glass(x, o, 1.03, 1.52); screen(x, o, [[0.56, 1.6], [1.12, 0.95], [2, 0.95], [2, 1.6]]); [[-2.16, -2.08], [-1.17, -1.13], [-0.20, -0.20], [1.08, 0.50]].forEach(function (q) { line(x, [[q[0], 0.98], [q[1], 1.6]], 0.042, up); }); });
        load(x, o, 1.62, -2.7, 0.5, C, true);
      }); wheel(x, WD[1], 0.31, o, C);
    });
  }

  /* ---------- E, F, G. The old touring bus: cream over teal, rounded, upright, with windows of its own for everybody. It comes from the first van (van.js), a little longer and lower for its wheels, and calm:
     all sit inside, look ahead and sway together, slowly. E: with its small old things (rack, bumpers, hub caps, window frames). F: the same bus in fewer, larger planes. G: E with one touch of travelling ---------- */
  function outE(x) {
    x.beginPath(); x.moveTo(-2.78, 0.40); x.bezierCurveTo(-2.90, 0.41, -2.95, 0.58, -2.95, 0.80); x.bezierCurveTo(-2.95, 1.00, -2.94, 1.06, -2.93, 1.14); x.bezierCurveTo(-2.89, 1.78, -2.84, 2.20, -2.30, 2.25); x.bezierCurveTo(-1.0, 2.33, 0.9, 2.33, 1.96, 2.25);
    x.bezierCurveTo(2.50, 2.21, 2.64, 1.86, 2.76, 1.14); x.bezierCurveTo(2.90, 1.10, 2.97, 0.98, 2.97, 0.80); x.bezierCurveTo(2.97, 0.58, 2.93, 0.41, 2.80, 0.40); x.closePath();
  }
  var RW = 88 * Scene.STROKE / 4 / (TAU * SIZE);          // at the ride's pace (88 pixels a second) one turn of the wheel is half a heartbeat, 0.69 s, and it rolls true
  var EW = [[-2.62, 1.12], [-1.34, 1.12], [-0.06, 1.12], [1.22, 1.06]], E0 = 1.27, E1 = 1.90, WE = [-1.78, 1.86], SEATE = [1.91, 1.47, 0.76, 0.24, -0.52, -1.04, -1.80, -2.32], RIDERS = ['peak', 'hair', 'knit', 'hair', 'peak', 'knit', 'hair', 'peak'];
  // one window, m smaller all round. The foremost follows the slope of the screen
  function paneE(x, i, m) {
    var a = EW[i][0] + m, b = EW[i][0] + EW[i][1] - m, y0 = E0 + m, y1 = E1 - m, r = 0.13 - m * 0.4; if (i < 3) { x.moveTo(a + r, y0); x.arcTo(b, y0, b, y1, r); x.arcTo(b, y1, a, y1, r); x.arcTo(a, y1, a, y0, r); x.arcTo(a, y0, b, y0, r); x.closePath(); return; }
    x.moveTo(a + r, y0); x.arcTo(b + 0.12, y0, b - 0.05, y1, r); x.arcTo(b - 0.05, y1, a, y1, r); x.arcTo(a, y1, a, y0, r); x.arcTo(a, y0, b, y0, r); x.closePath();
  }
  function panes(x, m) { x.beginPath(); for (var i = 0; i < 4; i++) paneE(x, i, m); }
  // grown up, small in the window, air above. The coat is in their colour; the head is dark and has no face, the peak of a cap says where it looks
  function rider(x, a, kind, coat, dk, o, i, flat, hat) {
    var w = o.swing(0.20 + 0.03 * i), m = 0.016 * w.sway + 0.05 * Math.max(0, w.lean), r = 0.112, hx = a + 0.035 + m * 1.5, hy = 1.665;
    x.fillStyle = dk; limb(x, [a + 0.005 + m, 1.47], 0.058, [hx - 0.012, hy - 0.02], 0.056); 
    x.fillStyle = flat ? dk : coat; x.beginPath(); x.moveTo(a - 0.215, 1.0); x.lineTo(a - 0.215, 1.30); x.bezierCurveTo(a - 0.205 + m * 0.6, 1.46, a - 0.13 + m, 1.515, a - 0.01 + m, 1.52); x.bezierCurveTo(a + 0.10 + m, 1.51, a + 0.165 + m * 0.6, 1.43, a + 0.185, 1.28); x.lineTo(a + 0.185, 1.0); x.fill();
    x.fillStyle = dk; x.save(); x.translate(hx, hy); x.rotate(-0.04); x.beginPath(); x.ellipse(0, 0, r * 0.90, r * 1.08, -0.08, 0, TAU); x.fill();
    x.beginPath(); x.moveTo(r * 0.74, r * 0.30); x.lineTo(r * 1.07, -r * 0.20); x.lineTo(r * 0.72, -r * 0.34); x.lineTo(r * 0.62, -r * 0.92); x.lineTo(0, -r * 0.8); x.fill();
    if (hat) hat(r); else if (kind === 'hair') { x.beginPath(); x.moveTo(r * 0.80, r * 0.42); x.bezierCurveTo(r * 0.7, r * 1.22, -r * 0.5, r * 1.36, -r * 0.98, r * 0.62); x.bezierCurveTo(-r * 1.30, r * 0.05, -r * 1.12, -r * 0.75, -r * 0.62, -r * 1.05); x.lineTo(0, 0); x.fill(); }
    else { x.fillStyle = coat; x.beginPath(); x.moveTo(r * 0.94, r * 0.28); x.bezierCurveTo(r * 0.90, r * 1.00, r * 0.3, r * 1.24, -r * 0.1, r * 1.22); x.bezierCurveTo(-r * 0.8, r * 1.18, -r * 1.05, r * 0.6, -r * 0.94, r * 0.10); if (kind === 'peak') { x.lineTo(r * 1.50, r * 0.20); x.lineTo(r * 1.44, r * 0.38); } x.closePath(); x.fill(); }
    x.restore();
  }
  /* What they wear in E: toques on the way to a winter sport, ball caps on the way to every other. [how high, how far it is tilted, a pompom] for each seat, always the same seat and the same colour.
     The toque is the one the game's own skier wears (art.js): the crown leans back, the band is turned up. x stands in the middle of the head, y up, r is the head. up, up2: how much the hat and the pompom are behind the head on a bump, in metres */
  var HATS = [[1.02, 0.02, 0], [0.97, -0.05, 1], [0.94, 0.07, 0], [1.08, -0.02, 0], [0.95, 0.06, 1], [1.10, -0.06, 0], [0.95, 0.03, 0], [1.04, -0.05, 0]];
  function toque(x, r, H, coat, band, up, up2) {
    x.save(); x.translate(0, up); x.rotate(H[1]);
    if (H[2]) { x.fillStyle = band; x.beginPath(); x.arc(-r * 0.34, r * (1.42 * H[0] + 0.17) + up2, r * 0.32, 0, TAU); x.fill(); }
    x.fillStyle = coat; x.beginPath(); x.moveTo(r * 1.02, r * 0.10); x.bezierCurveTo(r * 1.10, r * 0.98 * H[0], r * 0.52, r * 1.42 * H[0], -r * 0.16, r * 1.42 * H[0]); x.bezierCurveTo(-r * 0.86, r * 1.42 * H[0], -r * 1.24, r * 0.86, -r * 1.06, -r * 0.16); x.closePath(); x.fill();
    x.strokeStyle = band; x.lineWidth = r * 0.46; x.lineCap = 'round'; x.beginPath(); x.moveTo(r * 0.88, r * 0.20); x.quadraticCurveTo(-r * 0.1, r * 0.13, -r * 0.92, -r * 0.08); x.stroke(); x.restore();
  }
  function ballcap(x, r, H, coat, peak, up) {
    x.save(); x.translate(0, up); x.rotate(H[1] * 0.7); x.fillStyle = coat; x.beginPath(); x.moveTo(r * 0.98, r * 0.24); x.bezierCurveTo(r * 0.94, r * 1.02 * H[0], r * 0.3, r * 1.28 * H[0], -r * 0.1, r * 1.25 * H[0]); x.bezierCurveTo(-r * 0.8, r * 1.20 * H[0], -r * 1.06, r * 0.6, -r * 0.96, r * 0.06); x.closePath(); x.fill();
    x.fillStyle = peak; x.beginPath(); x.moveTo(r * 0.30, r * 0.44); x.quadraticCurveTo(r * 1.20, r * 0.56, r * 1.86, r * 0.20); x.quadraticCurveTo(r * 1.80, r * 0.06, r * 1.55, r * 0.10); x.lineTo(r * 0.30, r * 0.14); x.closePath(); x.fill(); x.restore();
  }
  // a pale cap on every wheel, with a ring; two short slots turn with it. The upper part of the tyre is in the shade of the body
  function wheelE(x, a, o, C, plain, own) {
    var r = own || 0.335, q = -o.roll / r; if (own) { wheelT(x, a, o, C, r, q); return; } x.fillStyle = C.tyre; x.beginPath(); x.arc(a, r, r, 0, TAU); x.fill(); x.fillStyle = C.side; x.beginPath(); x.arc(a, r, r * 0.55, 0, TAU); x.fill();
    if (plain) { x.fillStyle = C.cap; x.beginPath(); x.arc(a, r, r * 0.55, q, q + Math.PI); x.fill(); } else { x.strokeStyle = C.cap; x.lineWidth = 0.034; x.lineCap = 'butt'; [0, Math.PI].forEach(function (u) { x.beginPath(); x.arc(a, r, r * 0.37, q + u - 0.75, q + u + 0.75); x.stroke(); }); }
    x.fillStyle = rgba(C.tyre, 0.22); x.beginPath(); x.arc(a, r, r * 0.55, 0.12, Math.PI - 0.12); x.closePath(); x.fill();
  }
  /* ---------- What lies on the rack of E. A load has a name, and the venue says which (ride.js, VENUE). No name, or one that is not here: the rack is empty, and that is a whole van too.
     Tied on by hand this morning: nothing is parallel, and one sees a little of the top of things, which from the side one could not. A few pixels, on purpose.
     x: the brush, in metres, already riding with the body. T: the tools; every thing has a place on the rack (a, y), an angle in degrees and a length ---------- */
  var RACK = 2.403;
  function tools(x, o, C) {
    var red = mix(C.red, RED, 0.55), sun = mix(hour('#f2b84b', o), '#f2b84b', 0.6), n = 0, at = function (a, y, deg, f) { var B = o.bump, l = 0.055 + 0.022 * n++, u = B ? B.body(a, l) - B.body(a, 0) : 0, w = B ? ((B.body(-3, l) - B.body(-3, 0)) - (B.body(2, l) - B.body(2, 0))) * 0.30 : 0; x.save(); x.translate(a, y + 0.35 * u); x.rotate(deg * Math.PI / 180 - w); f(); x.restore(); };          // tied on, but each thing answers a bump a hair later than the body, and its loose ends a little more
    return { red: red, yellow: sun, cream: C.pale, wood: C.oar, ink: C.iron, y: RACK,
      // the blade is turned to us, as it never lies: its whole face, with the fold down the middle. dir -1: the blade is behind
      oar: function (a, y, deg, len, dir) { at(a, y, deg, function () { x.scale(dir || -1, 1);
        x.strokeStyle = C.oar; x.lineCap = 'round'; x.lineWidth = 0.056; x.beginPath(); x.moveTo(-len * 0.46, 0); x.lineTo(len * 0.44, 0); x.stroke(); x.strokeStyle = mix(C.oar, C.ink, 0.62); x.lineWidth = 0.062; x.beginPath(); x.moveTo(-len * 0.46, 0); x.lineTo(-len * 0.46 + 0.24, 0); x.stroke();
        x.translate(len * 0.42, 0); x.fillStyle = red; x.beginPath(); x.moveTo(0, 0.022); x.bezierCurveTo(0.16, 0.05, 0.22, 0.105, 0.36, 0.105); x.lineTo(0.60, 0.092); x.quadraticCurveTo(0.665, 0.085, 0.66, 0.02); x.lineTo(0.645, -0.055); x.quadraticCurveTo(0.63, -0.095, 0.57, -0.092); x.bezierCurveTo(0.36, -0.085, 0.20, -0.05, 0, -0.022); x.fill();
        x.fillStyle = mix(red, C.ink, 0.24); x.beginPath(); x.moveTo(0, 0); x.lineTo(0.652, -0.012); x.lineTo(0.645, -0.055); x.quadraticCurveTo(0.63, -0.095, 0.57, -0.092); x.bezierCurveTo(0.36, -0.085, 0.20, -0.05, 0, -0.022); x.fill(); }); },
      // two and two: the far one looks out above the near one. Of each one sees the edge and a little of the flat
      skis: function (a, y, deg, len, c, dir) { at(a, y, deg, function () { x.scale(dir || 1, 1); x.lineCap = 'butt'; x.lineJoin = 'round';
        [[0.10, 0.052, mix(c, C.ink, 0.30)], [0, 0, c]].forEach(function (q) { var l = -len / 2 + q[0], r = len / 2 + q[0], h = q[1], way = function (d) { x.beginPath(); x.moveTo(l, h + d); x.quadraticCurveTo((l + r) / 2 - 0.1, h + d + 0.035, r - 0.40, h + d); x.bezierCurveTo(r - 0.20, h + d - 0.005, r - 0.08, h + d + 0.055, r, h + d + 0.17); }; x.strokeStyle = q[2]; x.lineWidth = 0.058; way(0); x.stroke(); if (!q[1]) { x.strokeStyle = mix(c, C.ink, 0.38); x.lineWidth = 0.018; way(-0.021); x.stroke(); } });
        x.fillStyle = C.ink; x.fillRect(-0.16, 0.036, 0.24, 0.045); }); },
      // a strap round everything, down to the rack, with its loose end
      strap: function (a, h, lean) { x.strokeStyle = C.iron; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 0.042; x.beginPath(); x.moveTo(a, RACK - 0.02); x.lineTo(a + (lean || 0), RACK + h); x.stroke(); } };
  }
  var LOADS = {
    oars: function (x, T) { T.oar(-0.92, T.y + 0.150, -2.7, 4.0); T.oar(-0.56, T.y + 0.060, -0.5, 4.0); T.strap(-1.45, 0.25, 0.02); T.strap(0.75, 0.15, -0.02); },
    skis: function (x, T) { T.skis(-0.25, T.y + 0.045, 0.4, 3.1, T.yellow); T.skis(0.0, T.y + 0.150, -1.3, 3.3, T.red); T.skis(-0.45, T.y + 0.245, 1.4, 3.2, T.cream); T.strap(-1.30, 0.33, 0.03); T.strap(0.80, 0.34, -0.02); }
  };

  // The wheel that keeps time. Two soft slots go round with the cap: at 30 pictures a second they move 17 degrees from one to the next and are 180 apart, so they never seem to go back. The shade above and the light below stay where they are
  function wheelT(x, a, o, C, r, q) {
    var z = r * 0.62; x.save(); x.translate(a, r + (o.bump ? o.bump.wheel(a) : 0)); x.fillStyle = C.tyre; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.fillStyle = C.side; x.beginPath(); x.arc(0, 0, z, 0, TAU); x.fill();
    x.strokeStyle = mix(C.side, C.lowDark, 0.62); x.lineWidth = 0.056; x.lineCap = 'round'; [0.6, 0.6 + Math.PI].forEach(function (u) { x.beginPath(); x.arc(0, 0, z * 0.60, q + u - 0.62, q + u + 0.62); x.stroke(); });
    x.fillStyle = rgba(C.tyre, 0.20); x.beginPath(); x.arc(0, 0, z, 0.12, Math.PI - 0.12); x.closePath(); x.fill(); x.restore();
  }
  function wear(x, i, coat, dk, o, C) { return function (r) {
    var B = o.bump, l = 0.040 + 0.004 * i, late = function (a, b) { return B ? Math.max(-0.028, Math.min(0.028, 0.6 * (B.body(SEATE[i], a) - B.body(SEATE[i], b)))) : 0; };
    if (o.season === 'winter') toque(x, r, HATS[i], coat, mix(coat, CREAM, 0.66), late(l + 0.03, l), late(l + 0.06, l + 0.03)); else ballcap(x, r, HATS[i], coat, mix(coat, dk, 0.34), late(l + 0.02, l));
  }; }
  function bus(kind) { return function (x, px, py, s, o) {
    var P = o.pal, n = o.lamp || 0, C = common(o), plain = kind === 'F', dim = function (c) { return mix(c, P.near, 0.10 * n); }, teal = '#3f7f8c', i; C.tyre = mix(P.tree, P.near, 0.2);
    C.roof = mix(mix(CREAM, P.sky[3], 0.12), P.far[1], 0.30 * n); C.side = plain ? C.roof : mix(mix(CREAM, P.far[0], 0.20), P.far[1], 0.28 * n); C.rack = !plain; C.low = dim(mix(teal, P.near, 0.10)); C.lowDark = mix(teal, P.near, 0.58); C.cap = mix(C.side, C.lowDark, 0.30); C.iron = mix(mix(P.near, P.tree, 0.3), C.side, (o.land || o.to) === 'summer' ? 0.45 : 0);
    var air = mix(mix(P.sky[2], P.far[0], 0.35), '#f2c484', n * 0.95), dk = o.dark, who = o.people, top = plain ? 2.29 : 2.385;
    frame(x, px, py, s, function () {
      shadow(x, o, -2.85, 2.85, 2.2); body(x, o, function () {
        if (o.bump && kind === 'E') { x.translate(0, o.bump.body(0, 0)); x.transform(1, o.bump.body(1, 0) - o.bump.body(0, 0), 0, 1, 0, 0); }
        if (!plain) rect(x, -2.7, 0.33, 5.4, 0.25, C.lowDark); inside(x, outE, function () {
          rect(x, -4, 1.13, 8, 2, C.side); x.fillStyle = C.roof; x.beginPath(); x.moveTo(-4, 2.04); x.lineTo(4, 2.04); x.lineTo(4, 3); x.lineTo(-4, 3); x.fill(); rect(x, -4, 0, 8, 1.13, C.low); rect(x, -4, 0, 8, plain ? 0.60 : 0.53, C.lowDark); if (!plain) rect(x, -4, 1.105, 8, 0.06, C.roof);
          // the screen, seen from the side: a narrow piece of sky
          x.fillStyle = mix(air, P.sky[1], 0.35 * (1 - n)); x.beginPath(); x.moveTo(2.39, 2.04); x.lineTo(2.635, 1.24); x.lineTo(3.2, 1.24); x.lineTo(3.2, 2.04); x.fill();
          if (!plain) WE.forEach(function (a) { x.fillStyle = C.lowDark; x.beginPath(); x.arc(a, 0.335, kind === 'E' ? 0.405 : 0.435, 0, TAU); x.fill(); });
          if (!plain) { x.strokeStyle = rgba(P.near, 0.30); x.lineWidth = 0.022; x.beginPath(); [1.12, -0.10].forEach(function (a) { x.moveTo(a, 0.55); x.lineTo(a, 1.09); }); x.stroke(); rect(x, 1.24, 0.93, 0.20, 0.04, C.roof); }
          rect(x, -3.0, 0.76, 0.115, 0.19, C.red);
        });
        if (!plain) { panes(x, -0.04); x.fillStyle = C.roof; x.fill(); }
        inside(x, function (x) { panes(x, 0); }, function () {
          rect(x, -4, 1, 8, 1.2, air); var g = x.createLinearGradient(0, E1, 0, E0); g.addColorStop(0, rgba(P.sky[1], lerp(0.42, 0, n))); g.addColorStop(1, rgba(P.sky[1], 0)); x.fillStyle = g; x.fillRect(-4, 1, 8, 1.2);
          for (i = Math.min(8, who.length) - 1; i >= 0; i--) { x.save(); if (o.bump && kind === 'E') x.translate(0, 0.9 * (o.bump.body(SEATE[i], 0.040 + 0.004 * i) - o.bump.body(SEATE[i], 0))); rider(x, SEATE[i], plain ? 'knit' : RIDERS[i], mix(who[i].main, dk, 0.10 + 0.08 * n), dk, o, i, plain, kind === 'E' && wear(x, i, mix(who[i].main, dk, 0.10 + 0.08 * n), dk, o, C)); x.restore(); } if (kind === 'G' && who.length < 7) labels(x, dim);
        });
        // the small old things
        x.fillStyle = dim(mix(P.sun, CREAM, 0.4)); x.beginPath(); x.ellipse(2.925, 0.86, 0.062, 0.125, 0, 0, TAU); x.fill();
        if (!plain) { x.fillStyle = C.roof; x.beginPath(); x.roundRect(-3.04, 0.455, 0.36, 0.105, 0.04); x.roundRect(2.70, 0.455, 0.36, 0.105, 0.04); x.fill(); x.strokeStyle = C.iron; x.lineWidth = 0.036; x.lineCap = 'round'; x.beginPath(); [-2.0, -0.9, 0.2, 1.3].forEach(function (a) { x.moveTo(a, 2.25); x.lineTo(a, 2.385); }); x.moveTo(-2.2, 2.385); x.lineTo(1.5, 2.385); x.stroke(); }
        if (kind !== 'E') load(x, o, o.to === 'summer' && !plain ? top - 0.06 : top, -2.4, 1.9, C, true); else if (o.load && Object.prototype.hasOwnProperty.call(LOADS, o.load)) { x.save(); LOADS[o.load](x, tools(x, o, C)); x.restore(); }
      }); WE.forEach(function (a) { wheelE(x, a, o, C, plain, kind === 'E' && RW); });
    });
  }; }
  // where they have been: three small labels in the low corner of the last window, on the glass
  function labels(x, dim) {
    x.save(); x.translate(-2.45, 1.40); x.fillStyle = dim(CREAM); x.beginPath(); x.arc(0, 0, 0.082, 0, TAU); x.fill(); x.fillStyle = dim('#3f7f8c'); x.beginPath(); x.arc(0, 0, 0.044, 0, TAU); x.fill();
    x.translate(0.20, -0.005); x.rotate(-0.10); rect(x, -0.09, -0.07, 0.19, 0.14, dim(CREAM)); rect(x, -0.09, -0.07, 0.19, 0.07, dim(RED)); x.rotate(0.18); x.translate(0.20, 0.0); rect(x, -0.055, -0.075, 0.11, 0.15, dim('#f2b84b')); x.restore();
  }
  function busSign(x, px, py, k, c) { frame(x, px, py, k / 6, function () { x.translate(0, 0.1); outE(x); x.fillStyle = CREAM; x.fill(); inside(x, outE, function () { rect(x, -4, 0, 8, 1.13, '#3f8f9c'); }); x.fillStyle = c; panes(x, 0.02); x.fill(); WE.forEach(function (w) { x.fillStyle = c; x.beginPath(); x.arc(w, 0.36, 0.48, 0, TAU); x.fill(); x.fillStyle = CREAM; x.beginPath(); x.arc(w, 0.36, 0.18, 0, TAU); x.fill(); }); }); }

  window.Vans = {
    O: Van,          // the first one, by name
    LOADS: LOADS,
    A: { draw: A, sign: sign(LA, GA, WA, CREAM), size: SIZE, beam: [3.64, 0.78] },
    B: { draw: B, sign: sign(LB, GB, WB, CREAM), size: SIZE, beam: [2.98, 0.78] },
    C: { draw: C4, sign: sign(LC, GC, WC, CREAM), size: SIZE, beam: [3.28, 0.84] },
    D: { draw: D, sign: sign(outD, GD, WD, CREAM), size: SIZE, beam: [2.92, 0.62] },
    E: { draw: bus('E'), sign: busSign, size: SIZE, beam: [2.96, 0.86], base: WE },
    F: { draw: bus('F'), sign: busSign, size: SIZE, beam: [2.96, 0.86] },
    G: { draw: bus('G'), sign: busSign, size: SIZE, beam: [2.96, 0.86] }
  };
})();
