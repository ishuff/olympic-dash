/* What a newcomer needs before a sport begins: one page, with a promise, three tips, and how it is won. Ian, 28 and 30 December 2026.
   The words are all here, and nowhere else. Howto.page(world, o) gives the page as an element. o: { asked, rounds, r: which round (Basketball has a page for each), cup: { name, i, n } }.
   Howto.Slot(root) keeps one page over a screen: show(key, seconds left, make) in every picture. It rises from the foot of the screen when there is time to read it, and goes back down at the count of three, or before that with Skip or a swipe. It is up for FULL seconds, never longer: where there is more time, the place is seen first.
   skip(key): somebody has skipped it on this phone, and the scoreboard should hear of it. When all have, nobody waits any longer (skip_ in Cup.js) */
(function () {
  'use strict';
  var N = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'], CHASE = 'Every right answer moves you ahead.', WON = 'First across the line wins.', GONE = 3.25, WORTH = 2, FULL = 15;
  function each(o, one, many) { var n = o.rounds || 3; return (n === 1 ? 'One ' + one : N[n] + ' ' + many) + ' each. Highest total wins.'; }
  function sprint(o) { return N[o.asked || 5] + ' quick questions. Every right answer is a point.'; }
  var BALLS = 'Three quick questions. Every right answer is a point and a shot.', HALF = 'Every miss costs half a point.';
  var HOOPS = [
    { type: 'Foul Shots', head: ['Know more.', 'Shoot more.'], steps: [BALLS, 'Tap when your arms are lined up.', HALF], end: 'Round 1 of 3. Highest total wins.' },
    { type: 'Three-Pointers', head: ['Step back.', 'Let it fly.'], steps: [BALLS, 'Tap to jump. Tap again at the top to shoot.', HALF], end: 'Round 2 of 3. Highest total wins.' },
    { type: 'Dunks', head: ['One dunk.', 'Make it big.'], steps: ['Five quick questions. The more you get right, the bigger your dunk.', 'Tap to run. Tap to jump. Tap at the very top.', 'Miss it and you lose a whole point.'], end: 'Last round. Highest total wins.' }
  ];
  var SAY = {
    summer: function () { return { name: 'Rowing', type: 'Trivia Chase', head: ['Know more.', 'Row faster.'], steps: [CHASE, 'Three in a row is a burst of speed.', 'Get one wrong and you slow down.'], end: WON }; },
    winter: function () { return { name: 'Skiing', type: 'Trivia Chase', head: ['Know more.', 'Ski faster.'], steps: [CHASE, 'Three in a row is a burst of speed.', 'Get one wrong and you slow down.'], end: WON }; },
    biathlon: function () { return { name: 'Biathlon', type: 'Trivia Chase', head: ['Ski fast.', 'Shoot straight.'], steps: [CHASE, 'Twice, you stop to take five shots. Set the wind and the distance first.', 'Every miss adds 50 m to your race.'], end: WON }; },
    shoot: function () { return { name: 'Target practice', type: 'Skill Round', head: ['No questions.', 'Just aim.'], steps: ['Set the wind and the distance.', 'Hold your breath to steady your aim. Fire.', 'Five shots, then the wind changes.'], end: 'First to hit 20 targets wins.' }; },
    aerials: function (o) { return { name: 'Aerials', type: 'Trivia Sprint', head: ['Know more.', 'Fly higher.'], steps: [sprint(o), 'More points, higher jump.', 'Tap just as your skis touch the snow. A bad landing costs up to 0.9 points.'], end: each(o, 'jump', 'jumps') }; },
    diving: function (o) { return { name: 'Diving', type: 'Trivia Sprint', head: ['Know more.', 'Dive higher.'], steps: [sprint(o), 'More points, higher dive.', 'Tap when your hands point to the water. A splash costs up to 0.9 points.'], end: each(o, 'dive', 'dives') }; },
    basketball: function (o) { return Object.assign({ name: 'Basketball' }, HOOPS[o.r || 0]); }
  };
  function el(t, c, s) { var e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; }
  function page(w, o) {
    if (!SAY[w]) return null; o = o || {}; var s = SAY[w](o), c = el('div', 'howto'), top = el('div', 'top'), mid = el('div', 'tips'), h = el('h2'), ol = el('ol'), q = o.cup; c.setAttribute('role', 'note');
    top.innerHTML = '<svg class="ev" viewBox="0 0 44 26" aria-hidden="true"><use href="#e-' + w + '"/></svg>'; top.append(el('p', 'type', s.name + ' \u00b7 ' + s.type)); s.head.forEach(function (x) { h.append(el('span', '', x + ' ')); }); top.append(h); s.steps.forEach(function (x) { ol.append(el('li', '', x)); }); mid.append(ol, el('p', 'end', s.end));
    if (q && !o.r) mid.append(el('p', 'cup', q.name + ', sport ' + (q.i + 1) + ' of ' + q.n + '. ' + (q.i ? 'Most cup points wins.' : 'Finish high for more cup points.'))); var foot = el('div', 'foot_'), b = el('button', '', 'Skip'); b.type = 'button'; foot.append(el('p', 'left'), b); c.append(el('i', 'grip'), top, mid, foot); return c;
  }
  // which sports this phone has explained already: each is explained once, and whoever knows them is not asked to wait (the scoreboard is told, Room.js)
  var KIT = window.__od && window.__od.kit, store = KIT && KIT.store;
  function known() { var L = store && store.get('tips', ''); return typeof L === 'string' ? L : ''; }
  function knows(w) { return known().split(',').indexOf(w) >= 0; }
  function learn(w) { if (!w || knows(w)) return; if (store) store.set('tips', (known() ? known() + ',' : '') + w); if (Howto.told) Howto.told(); }
  function Slot(root) { this.root = root; this.key = ''; this.e = null; this.skip = null; }
  // key: which page, or '' for none. left: seconds until the start. make: gives the page. w: the sport that is known once this page has been up
  Slot.prototype.show = function (key, left, make, w) {
    var self = this, e, s, p, away = function () { if (self.e !== e) return; self.off(); if (self.skip) self.skip(key); };
    if (key && key !== this.key && left > FULL) { if (this.key) { this.off(); this.key = ''; } return; }
    if (key !== this.key) { this.off(); if (key && left <= GONE + WORTH) return; this.key = key; if (!key || !(e = make())) return; this.e = e; up = this; this.w = w; e.querySelector('button').onclick = away; swipe(e, away); this.root.append(e); void e.offsetHeight; e.classList.add('up'); this.root.classList.add('briefed'); document.body.classList.add('briefed'); }
    if (!this.e) return; if (left <= GONE) return this.off(); s = 'Starts in ' + Math.ceil(left); p = this.e.querySelector('.left'); if (p.textContent !== s) p.textContent = s;
  };
  // Whoever leaves a game while its page is up leaves the page too. It is not counted as read, and it comes again
  var up = null; function clear() { var s = up; up = null; if (s && s.e) { s.off(true); s.key = ''; } }
  Slot.prototype.off = function (unread) { var e = this.e; this.e = null; if (!e) return; e.style.transform = e.style.transition = ''; e.classList.remove('up'); e.classList.add('gone'); this.root.classList.remove('briefed'); document.body.classList.remove('briefed'); setTimeout(function () { e.remove(); }, 640); if (!unread) learn(this.w); };
  // a finger takes it back down, as it came
  function swipe(e, away) {
    var y0 = null, t0, d = 0; e.addEventListener('pointerdown', function (v) { v.stopPropagation(); if (v.target.tagName === 'BUTTON') return; y0 = v.clientY; t0 = v.timeStamp; d = 0; try { e.setPointerCapture(v.pointerId); } catch (x) { /* a finger that is already gone */ } });
    e.addEventListener('pointermove', function (v) { if (y0 === null) return; d = Math.max(0, v.clientY - y0); e.style.transition = 'none'; e.style.transform = 'translateY(' + d + 'px)'; });
    ['pointerup', 'pointercancel'].forEach(function (k) { e.addEventListener(k, function (v) { v.stopPropagation(); if (y0 === null) return; var fast = d > 24 && d / Math.max(1, v.timeStamp - t0) > 0.45; y0 = null; e.style.transition = e.style.transform = ''; if (d > e.offsetHeight * 0.22 || fast) away(); }); }); e.addEventListener('click', function (v) { v.stopPropagation(); });
  }
  var Howto = window.Howto = { page: page, Slot: Slot, known: known, knows: knows, learn: learn, clear: clear, told: null };
})();
