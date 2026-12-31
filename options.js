/* Olympics Dash, Options: which packs of questions are asked, and one level. One plain screen, opened from the start page, from the waiting room and from the pause of a cup, and always the same.
   A pack is one of the game's own answer cards. On paper it is in, in outline it is out; one tap changes it, and the last one stays in. The line under the title says what is chosen, and nothing else explains anything.
   The cards come from what the phone has: the game's own subjects and the packs in mix.json (tools/mix.py). A pack with too few questions has none, unless it is meant to be small (few). ORDER is only the order in which they stand; one that is not in it comes last.
   Fantasy mode is a switch, for a group only: it changes the van rides of a cup and nothing that is asked. It travels as one more key among the packs, FANTASY: the scoreboard keeps every key, and a page that does not know this one leaves it as it is and asks the same questions.
   This is a thin layer: it knows nothing of races. Options.open({ now: { p: packs, l: level }, group: it is everybody's level, paused: in the pause of a cup, done: function (p, l) }) shows it, and done is called once, when it closes, if anything was changed.
   Options.close() closes it the same way: when the others go on, what was tapped until then counts. */
(function () {
  'use strict';
  var KIT = window.__od.kit, el = KIT.el, ORDER = ['science', 'olympics', 'lakes', 'gohome', 'cachelake', 'northyork', 'algonquin', 'flags', 'raptors', 'nolan', 'art'], NUMBER = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
  var FANTASY = 'fantasy', o = null, on = [], lv = 2, from = null, timer = 0;        // on: what is chosen, also packs this phone has no card for (yet). They go back as they came
  var SIGN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 4v16M16.500 4v16"/><circle cx="7.500" cy="14.500" r="3.900"/><circle cx="16.500" cy="8.500" r="3.900"/></svg>';
  var box = el('section'); box.id = 'opts'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'optsh');
  box.innerHTML = '<div><header><h2 id="optsh" tabindex="-1">Options</h2><p id="optsline" role="status"></p></header><div class="mid"><div class="packs" role="group" aria-label="Question packs"></div><div class="lvls" role="group" aria-labelledby="optsl"><h3 id="optsl"></h3></div><button type="button" class="swit" role="switch" aria-checked="false"><span>Fantasy Mode</span><i aria-hidden="true"></i></button></div><footer><p>Changes count from the next questions on</p><button type="button" class="primary">Done</button></footer></div>';
  document.body.append(box); document.querySelectorAll('.optsign').forEach(function (b) { b.innerHTML = SIGN + b.innerHTML; });
  var line = box.querySelector('#optsline'), cards = box.querySelector('.packs'), levels = box.querySelector('.lvls'), when = box.querySelector('footer p'), go = box.querySelector('.primary'), swit = box.querySelector('.swit'); swit.onclick = function () { var i = on.indexOf(FANTASY); if (i >= 0) on.splice(i, 1); else on.push(FANTASY); draw(); };

  function all() {
    var L = KIT.subjects().map(KIT.subject).map(function (s) { return { k: s.k, name: s.name, n: s.all.length }; }).concat(Mix.packs()).filter(function (p) { return p.n >= KIT.ENOUGH || p.few; }), at = function (p) { var i = ORDER.indexOf(p.k); return i < 0 ? ORDER.length : i; };
    return L.map(function (p, i) { return [at(p), i, p]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
  }
  function known(p, L) { var in_ = L.filter(function (x) { return p.indexOf(x.k) >= 0; }).map(function (x) { return x.k; }); return in_.length ? in_ : ['olympics']; }        // none of them on this phone, or not yet: it is Olympics that is asked (mix.js)
  function name(k, L) { var f = L.filter(function (x) { return x.k === k; })[0]; return f ? f.short || f.name : 'Olympics'; }
  function count(k, L) { var f = L.filter(function (x) { return x.k === k; })[0]; return f && f.told ? ', ' + f.n + ' questions' : ''; }        // of a pack that is still being filled (glasses.js)
  function many(n) { return NUMBER[n] || String(n); }
  function here(L) { return on.filter(function (k) { return L.some(function (p) { return p.k === k; }); }); }
  function told(L) { var in_ = here(L), n = in_.length; return !Mix.count() ? 'Getting the other packs' : n === 1 ? name(in_[0], L) + ' only' + count(in_[0], L) : (n === L.length ? 'All ' + many(n).toLowerCase() : many(n) + ' packs') + ' in equal parts'; }
  // the same in a few words, for the start screen. A long name has no room there
  function said(p, l) { var L = all(), in_ = known(p, L), n = name(in_[0], L); return (in_.length > 1 ? many(in_.length) + ' packs' : n.length > 16 ? 'One pack' : n) + ', ' + KIT.LEVEL[l].toLowerCase(); }

  function draw(note) {
    var L = all(); clearTimeout(timer); swit.hidden = !o || !o.group; box.classList.toggle('tight', !swit.hidden && L.length > 10); swit.setAttribute('aria-checked', on.indexOf(FANTASY) >= 0); line.textContent = note || told(L); if (note) timer = setTimeout(function () { if (o) draw(); }, 2600);
    if (cards.dataset.k !== L.map(function (p) { return p.k; }).join()) { cards.dataset.k = L.map(function (p) { return p.k; }).join(); cards.textContent = ''; L.forEach(function (p) { var b = el('button', 'choice' + (p.name.length > 24 ? ' long' : ''), p.name); b.type = 'button'; b.dataset.pack = p.k; b.onclick = function () { tap(p.k); }; cards.append(b); }); }
    cards.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', on.indexOf(b.dataset.pack) >= 0); }); levels.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.level === lv); });
  }
  function tap(k) { var i = on.indexOf(k); if (i >= 0 && (Mix.count() ? here(all()) : on.filter(function (x) { return x !== FANTASY; })).length === 1) { draw('One pack always stays in'); return; } if (i >= 0) on.splice(i, 1); else on.push(k); draw(); }
  [1, 2, 3].forEach(function (n) { var b = el('button'); b.type = 'button'; b.dataset.level = n; b.append(el('i', 'lv lv' + n), el('span', '', KIT.LEVEL[n])); b.onclick = function () { lv = n; draw(); }; levels.append(b); });

  function take(now) { on = now.p.slice(); lv = now.l; if (Mix.count() && !here(all()).length) on = ['olympics'].concat(on.indexOf(FANTASY) >= 0 ? [FANTASY] : []); o.was = { p: on.slice(), l: lv }; }        // o.was: what this person began from
  function less(a, b) { return a.filter(function (k) { return b.indexOf(k) < 0; }); }
  function moved(p, l) { return l !== o.was.l || less(p, o.was.p).length > 0 || less(o.was.p, p).length > 0; }
  function open(x) {
    if (o) return; o = x; from = document.activeElement; take(o.now); box.querySelector('#optsl').textContent = o.group ? 'Level for everybody' : 'Level'; when.hidden = !o.paused; draw(); box.hidden = false; document.getElementById('stage').inert = true; box.querySelector('h2').focus({ preventScroll: true });
  }
  function close() {
    if (!o) return; var x = o, L = all().map(function (q) { return q.k; }), p = L.filter(function (k) { return on.indexOf(k) >= 0; }).concat(less(on, L)), new_ = moved(on, lv); o = null; clearTimeout(timer); box.hidden = true; document.getElementById('stage').inert = false; if (from && from.focus) from.focus({ preventScroll: true });
    if (new_) x.done(p, lv);
  }
  go.onclick = close; document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && o) { e.stopPropagation(); close(); } }, true);
  // hear: somebody else has changed it while it is open here. It is shown at once, and what this person has changed already is put on top of it: so both count
  // fresh: the file of packs has come, and with it the other cards
  window.Options = { fantasy: function (e) { return !!e && e.p.indexOf(FANTASY) >= 0; }, open: open, close: close, said: said, sign: SIGN, hear: function (now) { if (!o || !moved(now.p, now.l)) return; var was = o.was, put = less(on, was.p), off = less(was.p, on), l = lv !== was.l ? lv : 0; take(now); on = less(on, off); on = on.concat(less(put, on)); if (!on.some(function (k) { return k !== FANTASY; })) on = o.was.p.slice(); lv = l || lv; draw(); }, fresh: function () { if (o) draw(); }, see: function () { return o ? { p: on.slice(), l: lv, line: line.textContent } : null; } };
  KIT.redraw();
})();
