/* Olympic Dash, racing together: the view from directly above. Eight lanes of water, or of groomed snow, running up the phone.
   Near your boat the picture is true to scale; farther off, rivals, lines and the finish are drawn closer than they are (never out
   of order), so everybody stays in the picture. The metres beside each name are the true gap. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, RED = '#d6303a', CREAM = '#fff6ea', GOLD = '#f0bd4a', FONT = 'Jost, "Avenir Next", sans-serif';
  var LOOK = {
    summer: { deep: '#17525f', mid: '#236c76', shallow: '#6fb3a8', rim: '#e6c999', land: '#2c5a50', tree: ['#12343a', '#1d4a48', '#3b6e58'], leaf: ['#24564a', '#3d7a58', '#86a860'], panel: '#103b47', body: '#0c2530', glint: '#fce4b8', shade: '8,40,52', scale: 16,
      boats: ['#f2b84b', '#7fd8c6', '#fff1d6', '#c3a8ec', '#92c8f4', '#b5dc7c', '#f0a8c6', '#f4d98a'] },
    winter: { deep: '#f4f1f3', mid: '#e9edf5', shallow: '#dfe7f2', rim: '#cddaeb', land: '#eef0f6', tree: ['#1d3355', '#2b4a72', '#fbe6dc'], leaf: ['#1d3355', '#2b4a72', '#fbe6dc'], panel: '#dbe5f1', body: '#15243f', glint: '#ffffff', shade: '74,98,150', scale: 13,
      boats: ['#b8720f', '#12796f', '#23407c', '#7a4fb8', '#1f74b8', '#4b7f2a', '#b43f78', '#7d5a3c'] }
  };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mod(a, b) { return ((a % b) + b) % b; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function limb(x, a, wa, b, wb) {
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, an = Math.atan2(dy, dx), k = Math.asin(clamp((wa - wb) / d, -1, 1));
    x.beginPath(); x.arc(a[0], a[1], wa, an + Math.PI / 2 - k, an - Math.PI / 2 + k); x.arc(b[0], b[1], wb, an - Math.PI / 2 + k, an + Math.PI / 2 - k); x.closePath(); x.fill();
  }
  function tile(w, h, dpr, draw) { var c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); var x = c.getContext('2d'); x.scale(dpr, dpr); draw(x); c.w = w; c.h = h; return c; }
  // paint something so that it carries on across the top and bottom of a repeating tile
  function wrap(x, h, fn) { for (var o = -h; o <= h; o += h) { x.save(); x.translate(0, o); fn(); x.restore(); } }

  /* ---------- trees, rocks and shore things, from above ---------- */
  function star(x, cx, cy, r, n, inner, q) { x.beginPath(); for (var i = 0; i < n * 2; i++) { var a = i / n * Math.PI + q, d = i % 2 ? r * inner : r * (0.86 + 0.14 * Math.sin(i * 7 + q * 9)); x.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } x.closePath(); x.fill(); }
  function spruceTop(x, cx, cy, r, c, q, snow) {
    if (snow) c = ['#23406b', '#5a78a6', '#fbf3f0'];   // blue spruce, snow lying on the sunny side
    x.fillStyle = c[0]; star(x, cx, cy, r, 13, 0.70, q); x.fillStyle = c[1]; star(x, cx + r * 0.06, cy - r * 0.03, r * 0.70, 11, 0.66, q + 1); x.fillStyle = c[2]; star(x, cx + r * 0.12, cy - r * 0.06, r * 0.40, 9, 0.60, q + 2);
  }
  function roundTop(x, cx, cy, r, c, q) {
    [[0, 1, 0], [0.12, 0.74, 1], [0.24, 0.42, 2]].forEach(function (l) { x.fillStyle = c[l[2]]; for (var i = 0; i < 7; i++) { var a = i / 7 * TAU + q + l[2], d = r * l[1] * 0.52; x.beginPath(); x.arc(cx + r * l[0] + Math.cos(a) * d, cy - r * l[0] * 0.5 + Math.sin(a) * d, r * l[1] * 0.46, 0, TAU); x.fill(); } x.beginPath(); x.arc(cx + r * l[0], cy - r * l[0] * 0.5, r * l[1] * 0.6, 0, TAU); x.fill(); });
  }
  function canoe(x, cx, cy, s, an, c) {
    x.save(); x.translate(cx, cy); x.rotate(an); x.scale(s, s); x.fillStyle = rgba('#0c2530', 0.28); x.beginPath(); x.ellipse(-4, 3, 7, 27, 0, 0, TAU); x.fill();
    x.fillStyle = RED; x.beginPath(); x.moveTo(0, -27); x.quadraticCurveTo(10, -6, 7, 6); x.quadraticCurveTo(5, 20, 0, 27); x.quadraticCurveTo(-5, 20, -7, 6); x.quadraticCurveTo(-10, -6, 0, -27); x.fill();
    x.fillStyle = '#7c1b22'; x.beginPath(); x.moveTo(0, -21); x.quadraticCurveTo(6.6, -5, 4.6, 6); x.quadraticCurveTo(3, 16, 0, 21); x.quadraticCurveTo(-3, 16, -4.6, 6); x.quadraticCurveTo(-6.6, -5, 0, -21); x.fill();
    x.strokeStyle = '#e6c999'; x.lineWidth = 1.2; [-11, 0, 11].forEach(function (y) { x.beginPath(); x.moveTo(-4.6, y); x.lineTo(4.6, y); x.stroke(); });
    [[-9, CREAM, c], [10, '#e6c999', '#f2b84b']].forEach(function (p) { x.fillStyle = p[2]; x.beginPath(); x.ellipse(0, p[0], 5, 3, 0, 0, TAU); x.fill(); x.fillStyle = p[1]; x.beginPath(); x.arc(0, p[0] - 0.6, 2.4, 0, TAU); x.fill(); });
    x.strokeStyle = '#e6c999'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(2, -10); x.lineTo(13, -14); x.moveTo(-2, 9); x.lineTo(-13, 5); x.stroke(); x.fillStyle = '#e6c999'; x.beginPath(); x.ellipse(14, -14.5, 3.4, 1.5, -0.35, 0, TAU); x.ellipse(-14, 4.6, 3.4, 1.5, 0.35, 0, TAU); x.fill(); x.restore();
  }
  function loon(x, cx, cy, s, chick) {
    x.save(); x.translate(cx, cy); x.scale(s, s); x.strokeStyle = 'rgba(252,228,184,.35)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(-3, 6); x.lineTo(-8, 17); x.moveTo(3, 6); x.lineTo(8, 17); x.stroke();
    x.fillStyle = chick ? '#6d5a4a' : '#0c2530'; x.beginPath(); x.moveTo(0, -7); x.bezierCurveTo(6, -5, 5.5, 5, 0, 11); x.bezierCurveTo(-5.5, 5, -6, -5, 0, -7); x.fill(); x.beginPath(); x.ellipse(0, -9.5, 2.5, 3.4, 0, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-0.9, -12); x.lineTo(0, -17); x.lineTo(0.9, -12); x.fill();
    if (!chick) { x.fillStyle = '#fff3e2'; for (var i = 0; i < 4; i++) for (var s2 = -1; s2 <= 1; s2 += 2) x.fillRect(s2 * (1.4 + (i % 2)) - 0.5, -3 + i * 2.8, 1.1, 1.1); x.fillRect(-2.2, -7.4, 4.4, 0.9); } x.restore();
  }
  function dock(x, sx, y, len, side) {
    x.save(); x.translate(sx, y); x.scale(side, 1); x.fillStyle = rgba('#0c2530', 0.30); x.fillRect(-4, 5, len, 17); x.fillStyle = '#c69a68'; x.fillRect(-14, 0, len + 14, 16); x.fillStyle = '#dfba86'; for (var i = -14; i < len - 1; i += 4) x.fillRect(i, 0, 2.7, 16);
    x.fillStyle = '#7a5a3c'; [[len - 2, 1], [len - 2, 15], [len * 0.4, 15]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 1.7, 0, TAU); x.fill(); });
    if (len > 26) [[len - 15, RED], [len - 25, '#f2b84b']].forEach(function (p) { x.fillStyle = p[1]; x.fillRect(p[0], 4, 6, 7); x.fillStyle = rgba('#0c2530', 0.25); x.fillRect(p[0] + 1.6, 4, 1, 7); x.fillRect(p[0] + 3.8, 4, 1, 7); }); x.restore();
  }
  function cabin(x, cx, cy, s, win) {
    x.save(); x.translate(cx, cy); x.rotate(0.10); x.scale(s, s); x.fillStyle = win ? 'rgba(74,98,150,.34)' : 'rgba(8,40,40,.4)'; x.beginPath(); x.moveTo(-16, -12); x.lineTo(-36, 0); x.lineTo(-30, 24); x.lineTo(10, 20); x.fill();
    x.fillStyle = win ? '#c9d6ea' : '#8e3b36'; x.fillRect(-16, -14, 16, 30); x.fillStyle = win ? '#fdf3ec' : '#c2564a'; x.fillRect(0, -14, 15, 30); x.fillStyle = win ? '#8fa3c4' : '#6d2a28'; x.fillRect(-0.7, -14, 1.4, 30); x.fillStyle = '#4a3a34'; x.fillRect(5, -7, 5, 5); x.fillStyle = win ? '#ffd27a' : '#e6c999'; x.fillRect(15, 0, 2, 6); x.restore();
  }

  /* ---------- the athletes from above, heading up the screen ---------- */
  // S: length of the shell. u: place in the stroke, 0 to 1. The rower faces the stern, down the screen.
  function sculler(x, S, u, crab, c, own) {
    var drive = u < 0.42, k = drive ? smooth(u / 0.42) : 1 - smooth((u - 0.42) / 0.58), D = Math.PI / 180, th = lerp(56, -38, k) * D, pinX = 0.098 * S, Lo = 0.250 * S, Li = 0.112 * S, feather = drive ? 0 : Math.sin(clamp((u - 0.42) / 0.58, 0, 1) * Math.PI);
    var hipY = lerp(0.060, -0.045, smooth(k * 1.35)) * S, lean = lerp(0.052, -0.050, smooth(k * 1.2 - 0.12)) * S, shoY = hipY + lean, w = Math.max(2.8, 0.044 * S), out = [];
    x.fillStyle = 'rgba(6,30,40,.26)'; x.beginPath(); x.ellipse(-0.035 * S, 0.03 * S, w * 1.1, S * 0.49, 0, 0, TAU); x.fill();
    var oar = function (s) {
      var a = th; if (crab && s > 0) a = lerp(th, -64 * D, crab); if (crab && s < 0) a = lerp(th, 20 * D, crab);
      var px = s * pinX, bx = px + s * Lo * Math.cos(a), by = -Lo * Math.sin(a), hx = px - s * Li * Math.cos(a), hy = Li * Math.sin(a);
      if (feather > 0.1) { x.strokeStyle = 'rgba(6,30,40,.22)'; x.lineWidth = 0.022 * S; x.beginPath(); x.moveTo(px - 0.03 * S, 0.035 * S); x.lineTo(bx - 0.05 * S, by + 0.055 * S); x.stroke(); }
      x.strokeStyle = CREAM; x.lineWidth = Math.max(1, 0.013 * S); x.beginPath(); x.moveTo(hx, hy); x.lineTo(bx, by); x.stroke();
      x.save(); x.translate(bx, by); x.rotate(Math.atan2(by - 0, bx - px)); // a squared blade is an edge from above; feathered, it shows its face
      if (!feather) { x.fillStyle = 'rgba(255,250,235,.62)'; x.beginPath(); x.ellipse(-0.01 * S, s * 0.034 * S, 0.056 * S, 0.026 * S, 0, 0, TAU); x.fill(); }
      x.fillStyle = c.main; x.beginPath(); x.ellipse(0, 0, 0.066 * S, lerp(0.013, 0.031, feather) * S, 0, 0, TAU); x.fill(); x.restore();
      out.push([bx, by]); return [hx, hy];
    };
    x.strokeStyle = CREAM; x.lineWidth = Math.max(0.8, 0.011 * S); [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(s * w * 0.6, -0.055 * S); x.lineTo(s * pinX, 0); x.lineTo(s * w * 0.6, 0.055 * S); x.stroke(); });
    x.fillStyle = c.main; x.beginPath(); x.moveTo(0, -0.5 * S); x.bezierCurveTo(w * 0.75, -0.30 * S, w, -0.12 * S, w, 0); x.bezierCurveTo(w, 0.14 * S, w * 0.7, 0.32 * S, 0, 0.5 * S); x.bezierCurveTo(-w * 0.7, 0.32 * S, -w, 0.14 * S, -w, 0); x.bezierCurveTo(-w, -0.12 * S, -w * 0.75, -0.30 * S, 0, -0.5 * S); x.fill();
    x.fillStyle = own ? CREAM : 'rgba(255,255,255,.62)'; x.beginPath(); x.moveTo(0, -0.46 * S); x.lineTo(w * 0.40, -0.15 * S); x.lineTo(-w * 0.40, -0.15 * S); x.fill(); x.beginPath(); x.moveTo(0, 0.45 * S); x.lineTo(w * 0.38, 0.21 * S); x.lineTo(-w * 0.38, 0.21 * S); x.fill();
    x.fillStyle = c.body; x.beginPath(); x.ellipse(0, 0.035 * S, w * 0.70, 0.165 * S, 0, 0, TAU); x.fill();
    var hR = oar(1), hL = oar(-1), bend = 1 - smooth(k * 1.35), kneeY = lerp((hipY + 0.17 * S) / 2, hipY + 0.045 * S, bend * 0.6);
    x.fillStyle = c.legs; [-1, 1].forEach(function (s) { var kn = [s * lerp(0.020, 0.052, bend) * S, kneeY]; limb(x, [s * 0.024 * S, hipY], 0.030 * S, kn, 0.026 * S); limb(x, kn, 0.025 * S, [s * 0.018 * S, 0.180 * S], 0.017 * S); });
    x.fillStyle = c.main; limb(x, [0, hipY], 0.044 * S, [0, shoY], 0.054 * S);
    [[-1, hL], [1, hR]].forEach(function (a) { var sh = [a[0] * 0.062 * S, shoY], el = [(sh[0] + a[1][0]) / 2 + a[0] * 0.030 * S * k, (sh[1] + a[1][1]) / 2 - 0.012 * S * k]; limb(x, sh, 0.030 * S, el, 0.024 * S); limb(x, el, 0.023 * S, a[1], 0.018 * S); });
    x.beginPath(); x.ellipse(0, shoY, 0.088 * S, 0.043 * S, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(6,30,40,.20)'; x.beginPath(); x.ellipse(-0.018 * S, shoY + 0.010 * S, 0.046 * S, 0.034 * S, 0, 0, TAU); x.fill();
    var hy2 = shoY + 0.010 * S; x.fillStyle = CREAM; x.beginPath(); x.arc(0, hy2, 0.044 * S, 0, TAU); x.fill(); x.beginPath(); x.ellipse(0, hy2 + 0.036 * S, 0.026 * S, 0.018 * S, 0, 0, TAU); x.fill(); x.fillStyle = c.main; x.beginPath(); x.arc(0, hy2, 0.012 * S, 0, TAU); x.fill();
    x.fillStyle = own ? CREAM : c.main; x.beginPath(); x.arc(0, -0.5 * S, Math.max(1.3, 0.017 * S), 0, TAU); x.fill();
    return { blades: out, drive: drive };
  }
  // A skate skier. Each ski in turn takes the weight and runs out along its own line; the poles push with every step.
  function foot(u, s, L) { var q = mod(u + (s > 0 ? 0.5 : 0), 1), on = q < 0.60, g = on ? q / 0.60 : 1 - smooth((q - 0.60) / 0.40); return { on: on, g: g, q: q, x: s * lerp(0.05, 0.40, on ? g : smooth(g)) * L, y: on ? lerp(-0.10, 0.10, g) * L : lerp(-0.10, 0.10, g) * L, a: s * (on ? 0.27 : lerp(0.10, 0.34, g)) }; }
  function skier(x, L, u, crab, c, own) {
    var f = [foot(u, -1, L), foot(u, 1, L)], weight = Math.cos((u - 0.05) * TAU) * -1, bx = -weight * 0.10 * L * -1, push = mod(u * 2, 1), reach = push < 0.45 ? smooth(push / 0.45) : 1 - smooth((push - 0.45) / 0.55), lean = 0.10 * L * (1 - reach * 0.6);
    bx = (f[0].on && f[1].on ? (f[0].x * (1 - f[0].g) + f[1].x * (1 - f[1].g)) : f[0].on ? f[0].x : f[1].x) * 0.34;
    var hip = [bx * 0.8, 0.06 * L], sho = [bx * 1.1, -0.05 * L - lean]; if (crab) { sho[0] += Math.sin(crab * 9) * 0.10 * L * crab; sho[1] += 0.08 * L * crab; }
    x.fillStyle = 'rgba(74,98,150,.30)'; x.beginPath(); x.ellipse(bx - 0.34 * L, 0.13 * L, 0.36 * L, 0.10 * L, -0.36, 0, TAU); x.fill();
    f.forEach(function (p, i) {
      var s = i ? 1 : -1, a = p.a + (crab ? s * -0.5 * crab : 0); x.save(); x.translate(p.x, p.y); x.rotate(a);
      if (!p.on) { x.strokeStyle = 'rgba(74,98,150,.32)'; x.lineWidth = 0.05 * L; x.beginPath(); x.moveTo(-0.06 * L, 0.50 * L); x.lineTo(-0.06 * L, -0.42 * L); x.stroke(); }
      x.lineCap = 'round'; x.strokeStyle = own ? RED : c.body; x.lineWidth = 0.062 * L; x.beginPath(); x.moveTo(0, 0.46 * L); x.lineTo(0, -0.48 * L); x.stroke(); x.strokeStyle = CREAM; x.lineWidth = 0.022 * L; x.beginPath(); x.moveTo(0, -0.30 * L); x.lineTo(0, -0.46 * L); x.stroke(); x.fillStyle = c.body; x.beginPath(); x.ellipse(0, 0.02 * L, 0.050 * L, 0.090 * L, 0, 0, TAU); x.fill(); x.restore();
    });
    x.fillStyle = c.legs; f.forEach(function (p, i) { var s = i ? 1 : -1, kn = [(hip[0] + p.x) / 2 + s * 0.02 * L, (hip[1] + p.y) / 2 - 0.05 * L]; limb(x, [hip[0] + s * 0.045 * L, hip[1]], 0.066 * L, kn, 0.052 * L); limb(x, kn, 0.050 * L, [p.x, p.y + 0.02 * L], 0.036 * L); });
    var spread = crab ? 0.5 * crab : 0, hands = [-1, 1].map(function (s) { return [sho[0] + s * lerp(0.15, 0.23 + spread, reach) * L, sho[1] + lerp(-0.23, 0.24, reach) * L]; });
    x.strokeStyle = c.body; x.lineWidth = Math.max(0.9, 0.024 * L); hands.forEach(function (h, i) { var s = i ? 1 : -1, tip = [h[0] + s * lerp(0.05, 0.13 + spread, reach) * L, h[1] + lerp(0.30, 0.52, reach) * L]; x.beginPath(); x.moveTo(h[0], h[1]); x.lineTo(tip[0], tip[1]); x.stroke(); x.fillStyle = c.body; x.beginPath(); x.arc(tip[0], tip[1], 0.028 * L, 0, TAU); x.fill(); });
    x.fillStyle = c.main; limb(x, hip, 0.095 * L, sho, 0.115 * L); x.beginPath(); x.ellipse(sho[0], sho[1], 0.185 * L, 0.090 * L, bx / L * 0.8, 0, TAU); x.fill();
    hands.forEach(function (h, i) { var s = i ? 1 : -1, a = [sho[0] + s * 0.145 * L, sho[1]], e = [(a[0] + h[0]) / 2 + s * 0.045 * L, (a[1] + h[1]) / 2 + 0.02 * L]; x.fillStyle = c.main; limb(x, a, 0.062 * L, e, 0.050 * L); limb(x, e, 0.048 * L, h, 0.036 * L); x.fillStyle = c.body; x.beginPath(); x.arc(h[0], h[1], 0.040 * L, 0, TAU); x.fill(); });
    x.fillStyle = CREAM; x.save(); x.translate((hip[0] + sho[0]) / 2, (hip[1] + sho[1]) / 2 + 0.01 * L); x.fillRect(-0.060 * L, -0.045 * L, 0.120 * L, 0.090 * L); x.restore();
    var hy = sho[1] - 0.075 * L; x.fillStyle = c.body; x.beginPath(); x.ellipse(sho[0], hy - 0.012 * L, 0.082 * L, 0.090 * L, 0, 0, TAU); x.fill(); x.fillStyle = own ? RED : c.main; x.beginPath(); x.ellipse(sho[0], hy + 0.012 * L, 0.082 * L, 0.082 * L, 0, 0, TAU); x.fill(); x.fillStyle = CREAM; x.beginPath(); x.arc(sho[0], hy + 0.026 * L, 0.036 * L, 0, TAU); x.fill();
    return f;
  }

  /* ---------- the view ---------- */
  function Above(canvas, opts) { this.c = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.reduced = !!(opts && opts.reduced); this.cap = 2; this.mem = {}; this.t = 0; this.slow = 0.016; this.frames = 0; this.y1 = null; }
  var A = Above.prototype; Above.LOOK = LOOK;
  Above.skin = function (world) { return { ink: world === 'winter' ? 'dark' : 'light', panel: LOOK[world].panel, veil: 'rgba(8,24,40,.9)' }; };
  Above.vest = function (world, sky, lane, own) { return own ? RED : LOOK[world].boats[lane % 8]; };
  A.set = function (world, lanes) { lanes = clamp(lanes, 2, 8); if (this.world === world && this.n === lanes) return; if (this.world !== world) this.mem = {}; this.world = world; this.n = lanes; this.P = LOOK[world]; this.W = 0; this.resize(); };
  A.clear = function () { this.mem = {}; };
  A.resize = function () {
    var b = this.c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, this.cap); if (!b.width || !b.height || !this.world || (this.W === b.width && this.H === b.height && this.dpr === dpr)) return;
    this.W = b.width; this.H = b.height; this.dpr = dpr; this.c.width = Math.round(b.width * dpr); this.c.height = Math.round(b.height * dpr);
    this.lw = clamp((this.W - 44) / this.n, 34, 72); this.x0 = (this.W - this.lw * this.n) / 2; this.S = this.world === 'summer' ? Math.min(this.lw * 1.5, 98) : Math.min(this.lw * 1.02, 58); this.build();
  };
  A.build = function () {
    var self = this, P = this.P, W = this.W, x0 = this.x0, win = this.world === 'winter', cw = this.lw * this.n, TH = 1100, r = rng(win ? 41 : 23), i;
    this.ground = tile(W, TH, this.dpr, function (x) {
      var g = x.createLinearGradient(0, 0, W, 0), e = x0 / W;
      if (win) { g.addColorStop(0, P.land); g.addColorStop(1, P.land); } else { g.addColorStop(0, P.shallow); g.addColorStop(clamp(e, 0.02, 0.4), P.mid); g.addColorStop(clamp(e + 0.16, 0.1, 0.49), P.deep); g.addColorStop(clamp(1 - e - 0.16, 0.51, 0.9), P.deep); g.addColorStop(clamp(1 - e, 0.6, 0.98), P.mid); g.addColorStop(1, P.shallow); }
      x.fillStyle = g; x.fillRect(0, 0, W, TH);
      if (win) {
        for (i = 0; i < 22; i++) { var y = r() * TH, bx = r() * W, bw = lerp(60, 170, r()), sh = r() < 0.5; wrap(x, TH, function () { x.fillStyle = sh ? 'rgba(74,98,150,.05)' : 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(bx, y, bw, bw * 0.24, -0.25, 0, TAU); x.fill(); }); }
        x.fillStyle = '#f7f3f3'; x.fillRect(x0 - 5, 0, cw + 10, TH); x.fillStyle = 'rgba(74,98,150,.16)'; x.fillRect(x0 - 6, 0, 1.6, TH); x.fillRect(x0 + cw + 5, 0, 1.6, TH);
        for (i = x0 - 4; i < x0 + cw + 4; i += 3.2) { x.fillStyle = 'rgba(74,98,150,.095)'; x.fillRect(i, 0, 1.3, TH); }                      // corduroy left by the groomer
        for (i = 0; i < 5; i++) { x.fillStyle = 'rgba(74,98,150,.07)'; x.fillRect(x0 - 5, i * TH / 5 + 20, cw + 10, 2); }
        for (i = 0; i < 150; i++) { x.fillStyle = 'rgba(255,255,255,' + lerp(0.5, 1, r()) + ')'; x.fillRect(r() * W, r() * TH, 1.3, 1.3); }
      } else {
        for (i = 0; i < 30; i++) { y = r() * TH; bx = x0 + r() * cw; bw = lerp(40, 130, r()); sh = r() < 0.6; (function (y, bx, bw, sh) { wrap(x, TH, function () { var q = x.createRadialGradient(0, 0, 0, 0, 0, bw); q.addColorStop(0, sh ? 'rgba(8,44,56,.26)' : 'rgba(120,190,180,.13)'); q.addColorStop(1, 'rgba(8,44,56,0)'); x.save(); x.translate(bx, y); x.scale(1, 1.5); x.fillStyle = q; x.fillRect(-bw, -bw, bw * 2, bw * 2); x.restore(); }); })(y, bx, bw, sh); }
        x.lineCap = 'round'; for (i = 0; i < 190; i++) { y = r() * TH; bx = r() * W; bw = lerp(5, 20, r()); x.strokeStyle = rgba(P.glint, lerp(0.05, 0.22, r())); x.lineWidth = lerp(0.8, 1.5, r()); x.beginPath(); x.moveTo(bx - bw, y); x.quadraticCurveTo(bx, y - 3, bx + bw, y + 1); x.stroke(); }
      }
    });
    this.banks = tile(W, TH, this.dpr, function (x) { [-1, 1].forEach(function (s) { self.bank(x, s, TH, rng(win ? 7 + s : 90 + s)); }); });
    this.leaf = null;
  };
  // One side of the course. The low sun is on the right, so shadows lie to the left and a little down.
  A.bank = function (x, s, TH, r) {
    var P = this.P, W = this.W, w = this.x0, win = this.world === 'winter', X = function (d) { return s < 0 ? w - d : W - w + d; }, i, self = this;   // d: distance out from the lanes
    var edge = function (y) { var u = y / TH * TAU; return (win ? 8 : w > 44 ? w * 0.44 : 8) + Math.min(9, w * 0.14) * (Math.sin(u * 3 + s) + 0.6 * Math.sin(u * 7 + 2 * s)) * 0.6; };
    var strip = function (off, col) { x.fillStyle = col; x.beginPath(); x.moveTo(s < 0 ? -2 : W + 2, 0); for (var y = 0; y <= TH; y += 8) x.lineTo(X(edge(y) + off), y); x.lineTo(s < 0 ? -2 : W + 2, TH); x.closePath(); x.fill(); };
    if (!win) { strip(-6, 'rgba(150,205,185,.30)'); strip(0, P.rim); strip(4, '#8fa572'); strip(8, P.land); }
    if (win && s < 0 && w > 44) { // a frozen creek wandering beside the trail
      var creek = function (y) { return w * 0.60 + Math.min(18, w * 0.15) * Math.sin(y / TH * TAU * 2 + 1); }, cw = Math.min(26, w * 0.30), band = function (k, col) { x.strokeStyle = col; x.lineWidth = k; x.lineCap = 'butt'; x.beginPath(); for (var y = -10; y <= TH + 10; y += 10) x.lineTo(X(creek(y)), y); x.stroke(); };
      band(cw + 5, 'rgba(74,98,150,.28)'); band(cw, '#a9c9e2'); band(cw * 0.62, '#bcd8ea'); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 0.9; for (i = 0; i < 34; i++) { var y = r() * TH, cx = X(creek(y) + (r() - 0.5) * cw * 0.7); x.beginPath(); x.moveTo(cx, y); x.lineTo(cx + (r() - 0.5) * 12, y + 5 + r() * 9); x.lineTo(cx + (r() - 0.5) * 16, y + 14 + r() * 12); x.stroke(); }
    }
    var trees = [], count = Math.round(TH * w / (win ? 2300 : 640)) + (w < 40 ? 12 : 6); for (i = 0; i < count; i++) { var ty = r() * TH, td = edge(ty) + (win ? 8 : 9) + Math.pow(r(), 0.8) * Math.max(10, w - edge(ty)); if (win && s < 0 && w > 44 && Math.abs(td - w * 0.60) < w * 0.32) { td = r() < 0.5 ? 12 + r() * 4 : w * 0.98; } trees.push({ y: ty, d: td, r: lerp(win ? 9 : 8, win ? 17 : 16, r()) * (w < 30 ? 0.8 : 1), k: r(), q: r() * 6 }); }
    var spots = []; if (w > 44) spots = win ? (s > 0 ? [[300, 'cabin']] : [[820, 'cabin']]) : s > 0 ? [[260, 'dock'], [215, 'cabin'], [700, 'canoe']] : [[520, 'loon'], [930, 'dock']]; else if (!win) spots = s > 0 ? [[260, 'dock']] : [[700, 'dock']];
    trees = trees.filter(function (t) { return !spots.some(function (p) { return p[1] !== 'loon' && p[1] !== 'canoe' && Math.abs(p[0] - t.y) < 32; }); });
    var shade = tile(W, TH, this.dpr, function (k) { k.fillStyle = 'rgb(' + P.shade + ')'; trees.forEach(function (t) { wrap(k, TH, function () {
      var L = win ? t.r * 8 : t.r * 3.2, n = win ? 7 : 4, f, hw; k.save(); k.translate(X(t.d), t.y); k.rotate(Math.atan2(0.34, -1)); k.beginPath(); k.moveTo(0, -t.r * 0.9);
      for (i = 1; i <= n; i++) { f = i / n; hw = t.r * 0.95 * (1 - f); k.lineTo(L * f, -hw * 0.62 - 0.4); if (i < n) k.lineTo(L * (f - 0.05), -hw * 1.12); } for (i = n; i >= 1; i--) { f = i / n; hw = t.r * 0.95 * (1 - f); if (i < n) k.lineTo(L * (f - 0.05), hw * 1.12); k.lineTo(L * f, hw * 0.62 + 0.4); }
      k.lineTo(0, t.r * 0.9); k.closePath(); k.fill(); k.restore(); }); }); });
    x.globalAlpha = win ? 0.24 : 0.28; x.drawImage(shade, 0, 0, W, TH); x.globalAlpha = 1;
    spots.forEach(function (p) { var y = p[0]; if (p[1] === 'dock') dock(x, X(edge(y) + 8), y, Math.min(52, w * 0.36 + 10), -s); if (p[1] === 'cabin') cabin(x, X(w * 0.70), y, Math.min(1.1, w / 70), win); if (p[1] === 'canoe') canoe(x, X(edge(y) * 0.52), y, Math.min(0.9, w / 90), 0.10, '#92c8f4'); if (p[1] === 'loon') { loon(x, X(edge(y) * 0.55), y, 1.05); loon(x, X(edge(y) * 0.55 - 5), y + 27, 0.55, true); loon(x, X(edge(y) * 0.55 + 4), y + 35, 0.55, true); } });
    trees.sort(function (a, b) { return a.r - b.r; }).forEach(function (t) { wrap(x, TH, function () { if (win || t.k < 0.70) spruceTop(x, X(t.d), t.y, t.r, P.tree, t.q, win); else roundTop(x, X(t.d), t.y, t.r * 0.95, P.leaf, t.q); }); });
    if (!win) for (i = 0; i < 16; i++) { var ry = r() * TH, rd = edge(ry) + (r() - 0.6) * 6, rr = lerp(1.6, 4.4, r()); x.fillStyle = 'rgba(8,40,52,.3)'; x.beginPath(); x.ellipse(X(rd) - 1.5, ry + 1.5, rr * 1.2, rr, 0, 0, TAU); x.fill(); x.fillStyle = r() < 0.5 ? '#b9a78c' : '#d9cbb0'; x.beginPath(); x.ellipse(X(rd), ry, rr * 1.2, rr, 0, 0, TAU); x.fill(); }
  };

  // Where something `d` metres ahead (or behind) stands: true close by, gently drawn in farther off.
  A.lens = function (d) {
    var up = d > 0, a = Math.abs(d), room = up ? this.up : this.dn, s = this.P.scale, k = up ? this.ku : this.kd; if (!k) { var lo = 1, hi = 400; for (var i = 0; i < 30; i++) { k = (lo + hi) / 2; if (k * Math.log(1 + 260 * s / k) > room) hi = k; else lo = k; } if (up) this.ku = k; else this.kd = k; }
    var y = k * Math.log(1 + a * s / k); return up ? -y : y;
  };
  A.colours = function (b) { var P = this.P, win = this.world === 'winter', main = b.own ? RED : P.boats[b.lane % 8]; return { main: main, body: P.body, legs: win ? P.body : '#1a3a46' }; };

  /* state: { cam, metres, t, boats: [{ id, lane, name, d, v (0 to 1, share of record pace), own, slowed (0 to 1), away, note }], record, recordName, y0, y1, idle, lead } */
  A.frame = function (dt, st) {
    var x = this.x, W = this.W, H = this.H, P = this.P, win = this.world === 'winter', self = this, still = this.reduced; if (!W) return;
    if (this.frames++ > 40 && dt < 0.2) { this.slow = this.slow * 0.97 + dt * 0.03; if (this.frames % 90 === 0 && this.slow > 0.026 && this.cap > 1.25) { this.cap -= 0.5; this.slow = 0.016; this.resize(); } }
    dt = Math.min(dt, 0.05); this.t += dt; if (this.y1 === null || still) this.y1 = st.y1; this.y1 += (st.y1 - this.y1) * (1 - Math.exp(-dt * 6));
    var y0 = st.y0, y1 = this.y1, S = this.S, s = P.scale, tail = S / 2 + 33, vh = y1 - y0, cy = y0 + 16 + S / 2 + Math.max(0, vh - 16 - S - 33) * 0.56; this.up = Math.max(30, cy - y0 - S / 2 - 8); this.dn = Math.max(14, y1 - cy - tail); if (this.lu !== Math.round(this.up)) { this.lu = Math.round(this.up); this.ku = this.kd = 0; } this.cy = cy;
    var cam = st.cam, flow = still ? 0 : cam * s, Y = function (d) { return cy + self.lens(d - cam); }, X = function (l) { return self.x0 + self.lw * (l + 0.5); }, x0 = this.x0, cw = this.lw * this.n, i, px, y;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); var TH = this.ground.h; for (y = mod(flow, TH) - TH; y < H; y += TH) x.drawImage(this.ground, 0, y, W, TH);
    if (!win) this.light(x, flow);
    st.boats.forEach(function (b) { if (b.own) { x.fillStyle = win ? 'rgba(214,48,58,.075)' : 'rgba(252,228,184,.10)'; x.fillRect(x0 + self.lw * b.lane, 0, self.lw, H); } });
    this.markers(x, cam, flow, st, H);
    [250, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250, 2500, 2750].forEach(function (m) { if (m < st.metres && Math.abs(m - cam) < 160) self.across(x, Y(m) - S / 2, m, st); });
    if (Math.abs(st.metres - cam) < 420) this.line(x, Y(st.metres) - S / 2, win ? 'ARRIV\u00c9E  \u00b7  FINISH' : 'ARRIV\u00c9E  \u00b7  FINISH', true); if (cam < 30) this.line(x, cy - S / 2 - 2 + cam * s, 'D\u00c9PART  \u00b7  START', false);
    st.boats.forEach(function (b) { b.y = Y(b.d); b.x = X(b.lane); b.gone = b.y < y0 - S || b.y > H + S; self.trace(x, b, dt, s, win, st); });
    if (st.record !== null && st.record !== undefined) this.record(x, Y(Math.min(st.record, st.metres)) - S / 2, st, cam, y0, y1);
    if (!win && cam < 30) this.pontoon(x, cy + S / 2 + cam * s, st);
    st.boats.forEach(function (b) { if (b.gone) return; var m = self.mem[b.id], c = self.colours(b); x.save(); x.globalAlpha = b.away ? 0.42 : 1; x.translate(b.x, b.y); if (win) skier(x, S, m.u, b.slowed, c, b.own); else sculler(x, S, m.u, b.slowed, c, b.own); x.restore(); });
    for (y = mod(flow, TH) - TH; y < H; y += TH) x.drawImage(this.banks, 0, y, W, TH);
    if (win) this.snow(x, W, H, flow);
    // quiet ground under the words, top and bottom
    var g = x.createLinearGradient(0, 0, 0, y0 + 14); g.addColorStop(0, rgba(P.panel, 0.94)); g.addColorStop(0.74, rgba(P.panel, 0.84)); g.addColorStop(1, rgba(P.panel, 0)); x.fillStyle = g; x.fillRect(0, 0, W, y0 + 14);
    g = x.createLinearGradient(0, y1 - 30, 0, y1 + 4); g.addColorStop(0, rgba(P.panel, 0)); g.addColorStop(1, P.panel); x.fillStyle = g; x.fillRect(0, y1 - 30, W, 35); x.fillStyle = P.panel; x.fillRect(0, y1 + 4, W, H);
    this.labels(x, st, y0, y1, win); this.recordTag(x, st);
  };
  A.light = function (x, flow) { // slow bands of sky on the surface, moving less than the water does
    var W = this.W, H = this.H, t = this.reduced ? 0 : this.t; for (var i = 0; i < 5; i++) { var y = mod(i * 190 + flow * 0.45 + t * 5, 950) - 120; x.fillStyle = i % 2 ? 'rgba(252,228,184,.055)' : 'rgba(170,220,215,.07)'; x.beginPath(); x.ellipse(W * (0.3 + 0.4 * ((i * 37 % 10) / 10)), y, W * 0.62, 26 + i * 5, -0.22, 0, TAU); x.fill(); }
    x.fillStyle = this.P.glint; for (i = 0; i < 26; i++) { var f = Math.sin(t * (1.3 + (i % 5) * 0.4) + i * 2.1); if (f < 0.1) continue; x.globalAlpha = f * 0.42; x.beginPath(); x.ellipse(this.x0 + mod(i * 97.3, this.lw * this.n), mod(i * 61.7 + flow, H + 40) - 20, 4 + i % 5, 0.9, 0, 0, TAU); x.fill(); } x.globalAlpha = 1;
  };
  A.markers = function (x, cam, flow, st, H) {
    var win = this.world === 'winter', gap = win ? 66 : 40, s = this.P.scale, k0 = Math.floor((-flow) / gap) - 1;
    for (var l = 0; l <= this.n; l++) { var px = this.x0 + l * this.lw, side = l === 0 || l === this.n; for (var j = 0; j < H / gap + 3; j++) { var idx = k0 + j, y = idx * gap + flow, m = cam + (this.cy - y) / s; if (y < -10 || y > H) continue;
      if (win) { if (side) { x.fillStyle = 'rgba(74,98,150,.25)'; x.beginPath(); x.ellipse(px - 5, y + 2.5, 6, 1.6, -0.3, 0, TAU); x.fill(); x.fillStyle = mod(idx, 2) ? RED : '#2f6fb0'; x.beginPath(); x.arc(px, y, 2.9, 0, TAU); x.fill(); } else { x.strokeStyle = '#4a7a68'; x.lineWidth = 1.3; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, y + 4); x.lineTo(px, y - 4); x.moveTo(px - 3, y + 1.5); x.lineTo(px, y - 1.5); x.lineTo(px + 3, y + 1.5); x.stroke(); } }
      else { var red = m > st.metres - 250 || m < 100; x.fillStyle = 'rgba(8,40,52,.35)'; x.beginPath(); x.arc(px - 1.2, y + 1.4, 2.3, 0, TAU); x.fill(); x.fillStyle = red ? '#e2483f' : mod(idx, 5) === 0 ? GOLD : '#fff3e2'; x.beginPath(); x.arc(px, y, side ? 2.7 : 2.2, 0, TAU); x.fill(); } } }
  };
  A.across = function (x, y, m, st) { var win = this.world === 'winter', cw = this.lw * this.n; x.strokeStyle = win ? 'rgba(47,111,176,.55)' : 'rgba(255,243,226,.5)'; x.lineWidth = 1.6; x.setLineDash([2, 6]); x.beginPath(); x.moveTo(this.x0, y); x.lineTo(this.x0 + cw, y); x.stroke(); x.setLineDash([]); x.font = '600 13px ' + FONT; x.textAlign = 'left'; x.textBaseline = 'bottom'; var t = m.toLocaleString('en-CA') + ' m', px = this.clear4(st, y - 16, x.measureText(t).width + 8); if (!this.clash) this.say(x, t, px + 4, y - 2, win ? '#1f5c98' : '#fff3e2'); };
  A.line = function (x, y, text, fin) {
    var x0 = this.x0 - 4, w = this.lw * this.n + 8, n = Math.round(w / 9), q = w / n, i; if (y < -60 || y > this.H) return; x.fillStyle = 'rgba(' + this.P.shade + ',.25)'; x.fillRect(x0 - 5, y - 8, w, 22);
    x.fillStyle = RED; x.fillRect(x0, y - 11, w, 22); x.fillStyle = CREAM; if (fin) for (i = 0; i < n; i++) { x.fillRect(x0 + i * q, y - 11 + (i % 2 ? 0 : 3), q, 3); x.fillRect(x0 + i * q, y + 5 + (i % 2 ? 0 : 3), q, 3); } else { x.fillRect(x0, y - 11, w, 1.6); x.fillRect(x0, y + 9.4, w, 1.6); }
    x.font = '600 ' + (fin ? 10 : 12) + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; if (fin) { x.fillStyle = RED; x.fillRect(x0, y - 5, w, 10); x.fillStyle = CREAM; } x.fillText(text, x0 + w / 2, y + 0.6);
    if (fin) for (var s = -1; s <= 1; s += 2) for (i = 0; i < 16; i++) { var r = rng(i * 13 + (s > 0 ? 5 : 9)), px = s < 0 ? x0 - 5 - r() * Math.min(26, this.x0 - 4) : x0 + w + 5 + r() * Math.min(26, this.x0 - 4), py = y - 40 + i * 5 + (this.reduced ? 0 : Math.sin(this.t * 6 + i * 2) * 1.1); x.fillStyle = [RED, CREAM, GOLD, '#92c8f4', '#1d3355'][i % 5]; x.beginPath(); x.arc(px, py, 2.5, 0, TAU); x.fill(); }
  };
  A.pontoon = function (x, y, st) { var x0 = this.x0, w = this.lw * this.n; x.fillStyle = 'rgba(8,40,52,.35)'; x.fillRect(x0 - 6, y + 9, w, 13); x.fillStyle = '#c69a68'; x.fillRect(x0 - 2, y + 5, w + 4, 13); x.fillStyle = '#dfba86'; for (var i = 0; i < w; i += 5) x.fillRect(x0 + i, y + 5, 3.6, 13); };
  A.record = function (x, y, st, cam, y0, y1) {
    var x0 = this.x0 - 8, w = this.lw * this.n + 16, win = this.world === 'winter'; if (y < y0 - 30 || y > y1 + 10) return; var far = Math.round(st.record - cam), g = x.createLinearGradient(0, y, 0, y + 26); g.addColorStop(0, 'rgba(240,189,74,.42)'); g.addColorStop(1, 'rgba(240,189,74,0)'); x.fillStyle = g; x.fillRect(x0, y, w, 26); x.fillStyle = win ? '#c98a12' : GOLD; x.fillRect(x0, y - 1.5, w, 3);
    this.tag = [y, far, x0, w, win];
  };
  A.clear4 = function (st, y, tw) { // the lanes where a tag of this width sits clear of boats and names
    var x0 = this.x0 - 6, x1 = this.x0 + this.lw * this.n + 6, S = this.S, best = x1 - tw, bc = 1e9; for (var px = x1 - tw; px >= x0 - 0.5; px -= this.lw / 2) { var c = (x1 - tw - px) * 0.01; st.boats.forEach(function (b) { if (!b.gone && b.x + S * 0.34 > px && b.x - S * 0.34 < px + tw && b.y - S / 2 < y + 18 && b.y + S / 2 + 34 > y) c += b.own ? 3 : 1; }); if (c < bc - 0.2) { bc = c; best = px; } } this.clash = bc > 0.9; return best;
  };
  A.recordTag = function (x, st) {
    if (!this.tag) return; var y = this.tag[0], far = this.tag[1], win = this.tag[4]; this.tag = null;
    var txt = st.recordName + (st.record >= st.metres ? '' : '  ' + Math.abs(far) + ' m' + (far < 0 ? ' behind' : '')); x.font = '600 12px ' + FONT; var tw = x.measureText(txt).width + 14, bx = this.clear4(st, y, tw); if (this.tx === undefined || Math.abs(this.tx - bx) > this.lw * 3 || this.reduced) this.tx = bx; this.tx += (bx - this.tx) * 0.08; bx = this.tx; x.fillStyle = win ? '#8a5a04' : GOLD; x.beginPath(); x.moveTo(bx, y - 1); x.lineTo(bx + tw, y - 1); x.lineTo(bx + tw, y + 17); x.lineTo(bx, y + 17); x.closePath(); x.fill(); x.fillStyle = win ? '#fff' : '#2a1c02'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(txt, bx + tw - 7, y + 8.5);
  };
  // what each athlete leaves behind: puddles and a wake, or a herringbone of ski tracks
  A.trace = function (x, b, dt, s, win, st) {
    var m = this.mem[b.id] || (this.mem[b.id] = { u: (b.lane * 0.37) % 1, v: 0, marks: [], on: [null, null] }), S = this.S, still = this.reduced; m.v += ((st.idle ? 0 : b.v) - m.v) * (1 - Math.exp(-dt * 3)); var e = clamp((m.v - 0.45) / 0.55, 0, 1), moving = !still && !st.idle && !b.over;
    if (moving) m.u = mod(m.u + dt * (b.slowed > 0.3 ? 0.06 : win ? lerp(0.62, 1.12, e) : lerp(0.34, 0.66, e)), 1); else if (still || st.idle) m.u = win ? 0.2 : 0.02;
    var self = this, vis = b.y - this.S; if (still || st.idle) return;
    if (win) {
      [-1, 1].forEach(function (q, i) { var f = foot(m.u, q, S), now = [b.x + f.x, b.d - f.y / s]; if (f.on && !b.over && b.slowed < 0.3) { if (!m.on[i]) m.on[i] = { a: now, b: now }; m.on[i].b = now; } else if (m.on[i]) { m.marks.push(m.on[i]); m.on[i] = null; } });
      x.lineCap = 'round'; m.marks = m.marks.filter(function (k) { return b.y + (b.d - k.b[1]) * s < self.H; }).slice(-30); m.marks.concat(m.on.filter(Boolean)).forEach(function (k) {
        var ya = b.y + (b.d - k.a[1]) * s + S * 0.50, yb = b.y + (b.d - k.b[1]) * s + S * 0.42, xa = k.a[0], xb = k.b[0]; if (ya - yb < 4) return; var q = (xb - xa) / (ya - yb); xa -= q * S * 0.30; ya += S * 0.30;
        [[-1.3, 'rgba(74,98,150,.46)', 1.9], [0.7, 'rgba(255,255,255,.95)', 1.1]].forEach(function (l) { x.strokeStyle = l[1]; x.lineWidth = l[2]; x.beginPath(); x.moveTo(xa + l[0], ya); x.quadraticCurveTo((xa + xb) / 2 - q * 5 + l[0], (ya + yb) / 2, xb + l[0], yb); x.stroke(); });
        x.fillStyle = 'rgba(74,98,150,.55)'; x.beginPath(); x.arc(b.x - S * 0.46, ya - 4, 1.2, 0, TAU); x.arc(b.x + S * 0.46, ya - 4, 1.2, 0, TAU); x.fill(); });
      if (e > 0.12 && moving) for (var n = 0; n < 7; n++) { var ph = mod(m.u * 2 + n / 7, 1); x.fillStyle = 'rgba(255,255,255,' + (0.9 * (1 - ph) * e) + ')'; x.beginPath(); x.arc(b.x + (n % 2 ? 1 : -1) * (S * 0.2 + ph * S * 0.28 * e), b.y + S * 0.42 + ph * S * 0.7, 1 + ph * 3.4 * e, 0, TAU); x.fill(); }
      return;
    }
    var drive = m.u < 0.42; if (m.was && !drive && moving && b.slowed < 0.3) { var th = -38 * Math.PI / 180, bx = 0.098 * S + 0.25 * S * Math.cos(th), by = -0.25 * S * Math.sin(th); m.marks.push({ x: -bx, d: b.d - by / s, a: 0, e: e }, { x: bx, d: b.d - by / s, a: 0, e: e }); } m.was = drive;
    m.marks = m.marks.filter(function (k) { k.a += dt; return k.a < 4.5 && b.y + (b.d - k.d) * s < self.H; });
    m.marks.forEach(function (k) { var y = b.y + (b.d - k.d) * s, f = 1 - k.a / 4.5, r = S * (0.045 + 0.075 * Math.sqrt(k.a)); x.strokeStyle = 'rgba(255,250,235,' + 0.62 * f * lerp(0.6, 1, k.e) + ')'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(b.x + k.x, y, r, r * 0.8, 0, 0.4 + k.a, 5.2 + k.a); x.stroke(); x.fillStyle = 'rgba(8,40,52,' + 0.30 * f + ')'; x.beginPath(); x.ellipse(b.x + k.x, y, r * 0.55, r * 0.42, 0, 0, TAU); x.fill(); });
    if (b.gone || m.v < 0.05) return; var len = S * lerp(0.5, 2.4, e), stern = b.y + S * 0.47, g = x.createLinearGradient(0, stern, 0, stern + len); g.addColorStop(0, 'rgba(255,250,235,' + lerp(0.30, 0.72, e) + ')'); g.addColorStop(1, 'rgba(255,250,235,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(b.x - 1.6, stern); x.lineTo(b.x + 1.6, stern); x.lineTo(b.x + lerp(2, 5.5, e), stern + len); x.lineTo(b.x - lerp(2, 5.5, e), stern + len); x.fill();
    x.strokeStyle = 'rgba(255,250,235,' + lerp(0.12, 0.42, e) + ')'; x.lineWidth = lerp(0.9, 1.7, e); [-1, 1].forEach(function (q) { var wl = S * lerp(0.7, 1.35, e); x.beginPath(); x.moveTo(b.x + q * 1.5, b.y - S * 0.44); x.quadraticCurveTo(b.x + q * S * 0.09, b.y - S * 0.1, b.x + q * S * 0.23, b.y - S * 0.44 + wl); x.stroke(); });
  };
  A.snow = function (x, W, H, flow) { var t = this.reduced ? 2 : this.t; x.fillStyle = '#fff'; for (var i = 0; i < 34; i++) { var z = 0.6 + (i % 5) * 0.12; x.globalAlpha = 0.85; x.beginPath(); x.arc(mod(i * 73.7 + Math.sin(t * 0.6 + i) * 10 - t * 9 * z, W + 20) - 10, mod(i * 59.3 + flow * 1.12 * z + t * 16 * z, H + 20) - 10, 1.5 * z, 0, TAU); x.fill(); } x.globalAlpha = 1; };
  A.say = function (x, t, px, y, col) { var win = this.world === 'winter'; x.lineJoin = 'round'; x.lineWidth = 3.4; x.strokeStyle = win ? 'rgba(247,243,243,.92)' : 'rgba(10,42,52,.88)'; x.strokeText(t, px, y); x.fillStyle = col; x.fillText(t, px, y); };
  A.labels = function (x, st, y0, y1, win) {
    var self = this, S = this.S, big = this.lw > 60, ink = win ? '#15243f' : '#fff'; x.textAlign = 'center'; x.textBaseline = 'top';
    st.boats.forEach(function (b) {
      if (b.gone) return; var size = big ? 15 : 13, y = Math.min(b.y + S / 2 + (win ? 5 : 3), y1 - 31), nm = b.own ? 'You' : b.name, max = self.lw - (big ? 2 : 1); if (st.idle) { nm = b.name; y = self.cy + S / 2 + 22; if (win) y -= 10; }
      x.font = '600 ' + size + 'px ' + FONT; while (x.measureText(nm).width > max && size > 11) { size -= 0.5; x.font = '600 ' + size + 'px ' + FONT; } if (x.measureText(nm).width > max) { while (nm.length > 2 && x.measureText(nm + '\u2026').width > max) nm = nm.slice(0, -1); nm = nm.trim() + '\u2026'; }
      self.say(x, nm, b.x, y, b.own ? (win ? '#b51f2a' : '#ffd0cb') : ink); if (b.note) { x.font = '500 ' + (big ? 14 : 12.5) + 'px ' + FONT; self.say(x, b.note, b.x, y + (big ? 15 : 13), ink); }
    });
  };
  // the whole course at a glance, for the top of the screen
  A.course = function (st, cx, cy, w) {
    var x = this.x, win = this.world === 'winter', self = this, X = function (d) { return cx + w * clamp(d / st.metres, 0, 1); }; x.lineCap = 'round'; x.strokeStyle = win ? 'rgba(21,36,63,.28)' : 'rgba(255,255,255,.42)'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + w, cy); x.stroke();
    x.fillStyle = RED; x.fillRect(cx + w - 1, cy - 8, 3, 16); if (st.record !== null && st.record !== undefined) { x.fillStyle = win ? '#c98a12' : GOLD; x.fillRect(X(st.record) - 1.5, cy - 9, 3, 18); }
    st.boats.slice().sort(function (a, b) { return (a.own ? 1 : 0) - (b.own ? 1 : 0); }).forEach(function (b) { x.globalAlpha = b.away ? 0.4 : 1; x.fillStyle = win ? '#fff' : CREAM; x.beginPath(); x.arc(X(b.d), cy, b.own ? 8 : 6, 0, TAU); x.fill(); x.fillStyle = self.colours(b).main; x.beginPath(); x.arc(X(b.d), cy, b.own ? 5.8 : 4.5, 0, TAU); x.fill(); }); x.globalAlpha = 1;
  };
  window.Above = Above;
})();
