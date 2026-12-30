/* Olympics Dash, Basketball: the words, the sounds, and the line of nerves under a shot. The group's page and the practice page both use this.
   Nothing here decides anything: it reads the film (HoopShot.Turn) and says what is to be said and heard. */
(function () {
  'use strict';
  var NAMES = { foul: 'Foul Shots', three: 'Three-Pointers', dunk: 'Dunks' };
  var ASK = { foul: ['Tap when your arms are lined up.'], three: ['Tap to jump.', 'Tap at the top to shoot.'], dunk: ['Tap to run.', 'Tap to jump.', 'Tap at the very top.'] };
  // which tap is next: 0, 1, 2; or 9 when there is none
  function step(T, s) { var S = T.shot(s); return S.err !== null ? 9 : T.kind === 'dunk' ? S.ran === null ? 0 : S.at === null ? 1 : 2 : S.at === null ? 0 : 1; }
  // what stands under the picture. told: it says how it ended. Nothing is told before the ball is there, and then only after a breath. own: this phone shoots
  function words(T, s, t, heard, own) {
    var f = T.film(s, t, heard), S = T.shot(s), k = step(T, s);
    if (f.known) return { told: true, say: f.told < 0.22 ? '' : T.kind === 'dunk' && S.made ? S.trick.say : S.says() };
    return { told: false, say: own && k < 9 ? ASK[T.kind][k] : '' };
  }
  // points as they are written: tenths, and only where there are some
  function pts(v) { return v % 10 ? (v / 10).toFixed(1) : String(v / 10); }
  /* The foot of the picture: the words, the balls, and the line of the nerves. Give it an empty element once, and then set(T, s, t, heard, own) in every picture. It touches the page only when something has changed */
  function foot(el) {
    var old = '', said = null, n = 0, say, fill, balls; el.classList.add('foot'); el.innerHTML = '<p aria-live="polite"></p><span class="balls" role="img"></span><span class="line" role="img" aria-label="Nerves"><i></i></span>'; say = el.firstChild; balls = el.children[1]; fill = el.lastChild.firstChild;
    return { set: function (T, s, t, heard, own) {
      var v = T.nerve(s, t, heard), w = words(T, s, t, heard, own), told = w.told && w.say, now = T.L.map(function (q, i) { return i === s && told && T.off(i) && T.kind !== 'dunk' ? 'cost' : i < s || i === s && told ? q.whole && q.shot.made ? 'in' : 'off' : i === s ? 'now' : ''; }).join(',');
      el.classList.toggle('calm', v === null); el.classList.toggle('dark', T.kind === 'foul'); if (v !== null) fill.style.transform = 'scaleX(' + Math.max(0.004, Math.min(1, v)).toFixed(3) + ')'; if (w.say !== said) { said = w.say; say.textContent = said; say.className = w.told ? 'told' : ''; }
      if (n !== T.L.length) { n = T.L.length; balls.innerHTML = Array(n + 1).join('<i></i>'); old = ''; } if (now !== old) { old = now; now.split(',').forEach(function (c, i) { balls.children[i].className = c; balls.children[i].textContent = c === 'cost' ? '\u2212\u2009' + (T.off(i) / 10).toFixed(1) : ''; }); balls.setAttribute('aria-label', 'Ball ' + (s + 1) + ' of ' + n); }
    } };
  }
  /* The sum in the sky while the judges are there, as after a dive: the right answers, then what the miss cost; then the card is the answer. el: an empty element. set(V, T, u): u, seconds since the judges came */
  function tally(el) {
    var old = ''; el.className = 'tally'; el.innerHTML = '<p><strong></strong><span></span></p><p class="less"><strong></strong><span></span></p>';
    return { set: function (V, T, u) {
      var n = V.STEPS.filter(function (s) { return u >= s; }).length, cost = T.right * 10 - T.mark(), c = V.stage(), a = el.children[0], b = el.children[1], key = [n, cost, T.right, Math.round(c.left), Math.round(c.sky)].join('|'); el.hidden = !n; if (key === old) return; old = key;
      el.style.setProperty('--x', Math.round(c.left) + 'px'); el.style.setProperty('--y', Math.round(c.sky) + 'px'); el.classList.toggle('done', n > 2); a.children[0].textContent = T.right; a.children[1].textContent = T.right === 1 ? 'right answer' : 'right answers';
      b.className = (cost ? 'less' : 'less none') + (n > 1 && T.right ? ' in' : ''); b.children[0].textContent = cost ? '\u2212\u2009' + pts(cost) : 'clean dunk'; b.children[1].textContent = cost ? 'missed dunk' : '';
    } };
  }
  // what is to be heard between one picture and the next: a list of [what, how loud]
  function ear() {
    var old = null;
    return function (look) {
      var L = [], a = old, S = look.shot, f = look.f, g = a && a.f, q = look.q, p = a ? a.q : q; old = { f: f, q: q, told: look.told, by: look.body && look.body.bounce ? look.body.bounce.at[1] : null, dy: 0 }; if (!a || q < p) return L;
      if (old.by !== null && a.by !== null) { old.dy = old.by - a.by; if (a.dy < 0 && old.dy >= 0) L.push(['floor', 0.6]); }
      if (look.kind !== 'foul' && S.at !== null) { var up = S.at + (look.kind === 'three' ? 0.28 : 0.16), down = look.kind === 'three' ? up + 1.0 : null; if (p < up && q >= up) L.push(['shoe', 1]); if (down && p < down && q >= down) L.push(['shoe', 0.7]); }
      if (f !== null) { if (g === null && look.kind !== 'dunk') L.push(['hand', 1]); g = g === null ? -1 : g; S.path.forEach(function (s) { var e = s.t0 + s.T; if (g < e && f >= e && s.hit && f < S.lies) L.push([s.hit, s.hit === 'floor' ? Math.min(1, Math.abs(s.v[1] + s.a[1] * s.T) / 7) : 1]); }); if (look.kind === 'dunk' && g < 0 && S.made) L.push(['slam', 1]); }
      if (look.calls) look.calls.forEach(function (c, i) { if (p < c.at && q >= c.at) L.push(['call', i]); });
      if (a.told < 0.25 && look.told >= 0.25) L.push([S.made ? 'glad' : 'sorry', S.end === 'four' || look.kind === 'dunk' ? 1 : 0.6]); return L;
    };
  }
  function play(b, what, k) {
    var t = b.c.currentTime + 0.01, h = what === 'iron' ? 1 : 0.6;
    if (what === 'floor') { b.drum(t, 0.30 * k, 96); b.hiss(t, 0.05, 0.06 * k, 'lowpass', 900, 300, 0.5, 0.002); }
    if (what === 'shoe') { b.hiss(t, 0.09, 0.040 * k, 'bandpass', 2900, 3700, 0.4, 0.01); b.drum(t, 0.12 * k, 80); }
    if (what === 'hand') b.hiss(t, 0.14, 0.035, 'bandpass', 1500, 2600, 0.3, 0.02);
    if (what === 'net') { b.hiss(t, 0.24, 0.13, 'highpass', 3000, 5200, 0.5, 0.03); b.hiss(t + 0.07, 0.16, 0.05, 'bandpass', 1500, 900, 0.4, 0.02); }
    if (what === 'ring' || what === 'iron') { b.drum(t, 0.20 * h, 190); b.piano(55, t, 0.30, 0.050 * h, 0.1); b.piano(66, t, 0.22, 0.030 * h, 0.1); }
    if (what === 'glass') { b.drum(t, 0.22, 130); b.hiss(t, 0.10, 0.05, 'bandpass', 700, 500, 0.5, 0.004); }
    if (what === 'slam') { b.drum(t, 0.50, 110); b.piano(43, t, 0.7, 0.06, 0); b.hiss(t, 0.35, 0.10, 'bandpass', 900, 500, 0.6, 0.004); }
    if (what === 'call') { if (k === 1) b.drum(t, 0.16, 150); else b.hiss(t, k ? 0.16 : 0.06, k ? 0.035 : 0.045, 'bandpass', k ? 1700 : 2400, k ? 1100 : 2000, 0.2, 0.003); if (k === 2) b.drum(t, 0.22, 74); }        // very soft: a brush, a drum, a brush over a low drum
    if (what === 'card') b.piano([65, 69, 72][k], t, 0.5, 0.075, (k - 1) * 0.3); if (what === 'mark') b.strings([53, 60, 65, 69], t, 1.6, 0.020, 900);        // the judges: the same notes as after a dive
    if (what === 'glad') [560, 900, 1300].forEach(function (f, i) { b.hiss(t + i * 0.06, 1.9, 0.055 * k, 'bandpass', f, f * 1.12, 0.8, 0.30); });
    if (what === 'sorry') [480, 700].forEach(function (f, i) { b.hiss(t + i * 0.05, 1.1, 0.045 * k, 'bandpass', f, f * 0.7, 0.8, 0.10); });
  }
  window.Hoops = { NAMES: NAMES, pts: pts, ASK: ASK, words: words, foot: foot, tally: tally, ear: ear, play: play };
})();
