/* The picture window: one white frame, always the same size, for whatever a question is about. The frame knows nothing of lakes. What goes in it comes from a pack: the question says which kind of picture
   it needs (pic.kind) and the pack's own pictures hold the drawings. Picture.show(pic, pictures, alt) gives the element, or nothing.
   Two kinds need no code at all, only content:
     svg     { kind: 'svg', name }     pictures[name] is a drawing for a frame of 358 by 290
     image   { kind: 'image', file, w, h }   a painting or photograph in pics/. It is not put in the frame: it is shown whole, in its own shape, as large as there is room for. mix.js has it on the phone before it can be asked about, and gives it ready made (src)
   and three are drawn here from outlines, so that a hundred questions share a handful of shapes:
     lake    { kind: 'lake', lake, prov, pin or fill, spot }   one lake as a plain figure, its province small in the corner.   pictures: { lakes, prov }
     land    { kind: 'land', land, pin or dot, dots }     one country as a plain figure, with an orange pin, or an orange dot among quiet ones. Places are [x, y] in the frame.   pictures: { land }
     map     { kind: 'map', mark }     one lake known well: always whole and in the same place, with a circled close-up when the marked thing is small.   pictures: { at, lens, shore, land, features }
   Another kind is one more function in kinds; tools/mix.py reads their names from here. */
(function (root) {
  'use strict';
  var W = 358, H = 290, kinds = {};
  var INK = '#2f7396', HOT = '#f07f3c', DEEP = '#15304a';        // water, the thing being asked about, the little province

  function show(pic, pictures, alt, src) {
    if (pic.kind === 'image') { var p = document.createElement('div'), im = src && src.nodeType ? src : new Image(); p.className = 'pic art'; p.style.setProperty('--shape', pic.w / pic.h); im.width = pic.w; im.height = pic.h; im.decoding = 'sync'; im.draggable = false; im.alt = alt || 'The picture this question is about'; if (im !== src) im.src = src; p.append(im); return p; }
    var draw = kinds[pic.kind], inner = draw && draw(pic, pictures || {}); if (!inner) return null;
    var e = document.createElement('div'); e.className = 'pic'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', alt || 'The picture this question is about');
    e.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><rect width="' + W + '" height="' + H + '" fill="#fff"/>' + inner + '</svg>'; return e;
  }

  kinds.svg = function (pic, P) { return P[pic.name]; };
  kinds.image = function () { return ''; };        // drawn in show
  kinds.lake = function (pic, P) {
    var S = P.lakes[pic.lake], t = S.at, V = pic.prov && P.prov[pic.prov], k = pic.spot, fig = shape(S, pic.fill);
    return put(t[0], t[1], t[2], fig) +
      (k && k[2] * t[0] < 17 ? closer(fig, t[1] + k[0] * t[0], t[2] + k[1] * t[0], k[0], k[1], k[2], t[0], S.lens) : '') +
      (pic.pin ? pin(t[1] + pic.pin[0] * t[0], t[2] + pic.pin[1] * t[0]) : '') +
      (V ? '<g transform="translate(347 279)" fill="' + DEEP + '"' + (V.d.length > 1 ? ' stroke="#fff" stroke-width=".9"' : '') + '>' + V.d.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '</g>' : '');
  };
  kinds.map = function (pic, P) {
    var f = P.features.filter(function (x) { return x.name === pic.mark; })[0], a = P.at, X = a[1] + f.xy[0] * a[0], Y = a[2] + f.xy[1] * a[0], fig = shape(P, f.d);
    return put(a[0], a[1], a[2], fig) + (!f.d ? pin(X, Y) : f.size * a[0] < 17 ? closer(fig, X, Y, f.xy[0], f.xy[1], f.size, a[0], P.lens) : '');
  };
  kinds.land = function (pic, P) {
    function dot(p, r, fill, edge) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="' + fill + '" stroke="' + edge + '" stroke-width="2.2"/>'; }
    return put(.5, 0, 0, '<path d="' + P.land[pic.land] + '" fill="' + DEEP + '" fill-rule="evenodd"/>') +
      (pic.dots || []).map(function (p) { return dot(p, 5.6, '#fff', DEEP); }).join('') + (pic.dot ? dot(pic.dot, 7.5, HOT, '#fff') : '') + (pic.pin ? pin(pic.pin[0], pic.pin[1]) : '');
  };

  /* ---------- what the drawers share ---------- */
  function shape(S, fill) { return '<path d="' + S.shore + '" fill="' + INK + '"/><path d="' + S.land + '" fill="#fff"/>' + (fill ? '<path d="' + fill + '" fill="' + HOT + '"/>' : ''); }
  function put(s, x, y, inner) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + inner + '</g>'; }
  function pin(x, y) { return '<g transform="translate(' + x + ' ' + y + ')' + (y < 38 ? ' scale(1 -1)' : '') + '"><path d="M0 0C-3.4 -7.6 -11 -12.7 -11 -22A11 11 0 1 1 11 -22C11 -12.7 3.4 -7.6 0 0Z" fill="' + HOT + '" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><circle cy="-22" r="3.9" fill="#fff"/></g>'; }        // too near the top edge it hangs below its point
  // a circled close-up in the empty part of the window, joined to its place on the map
  function closer(figure, X, Y, fx, fy, size, s, c) {
    var R = c[2], z = Math.min(R * .62 / size, s * R / 9), r = R * s / z, dx = c[0] - X, dy = c[1] - Y, d = Math.hypot(dx, dy), th = Math.atan2(dy, dx), be = Math.acos((r - R) / d);
    var line = [be, -be].map(function (b) { var u = Math.cos(th + b), v = Math.sin(th + b); return '<path d="M' + (X + r * u) + ' ' + (Y + r * v) + 'L' + (c[0] + R * u) + ' ' + (c[1] + R * v) + '"/>'; }).join('');
    var ring = '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + R + '"';
    return '<g fill="none" stroke="' + HOT + '" stroke-width="1.5">' + line + '<circle cx="' + X + '" cy="' + Y + '" r="' + r + '"/></g><clipPath id="picz">' + ring + '/></clipPath>' + ring + ' fill="#fff"/><g clip-path="url(#picz)">' + put(z, c[0] - fx * z, c[1] - fy * z, figure) + '</g>' + ring + ' fill="none" stroke="' + HOT + '" stroke-width="1.8"/>';
  }
  root.Picture = { W: W, H: H, kinds: kinds, show: show };
})(window);
