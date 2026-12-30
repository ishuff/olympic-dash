/* Olympics Dash, Basketball: the event on one phone, as far as it is not the same as in Aerials (aerials.js). The court behind the event (Stage), and one person's turn over it (show): their shots, the taps, the film and the sum.
   HoopRules says what is on, HoopShot what a shot does, HoopVenue draws it, and Hoops (hoops.js) has the words, the sounds and the line of the nerves. The card for aerials.js is at the end. */
(function () {
  'use strict';
  var R = HoopRules, Shot = HoopShot, own_ = Object.prototype.hasOwnProperty;

  /* ---------- the court, spoken to in the way aerials.js speaks to a hill ---------- */
  function Stage(canvas, opts) { this.c = canvas; this.host = canvas.parentNode; this.v = new HoopVenue(canvas, { hour: opts.hour, reduced: opts.reduced }); this.reduced = opts.reduced; this.hour = opts.hour; this.party = null; this.list = null; this.room = 1; this.high = ''; this.resize(); }
  var G = Stage.prototype;
  // While the standings are up the court is what is seen beside or above them, and is drawn for that size
  G.resize = function () {
    var b = this.host.getBoundingClientRect(), sheet = this.host.querySelector('.sheet'), up = sheet && !sheet.hidden, side = b.width > b.height && b.height <= 500; this.W = b.width; this.H = b.height;
    if (this.party) { up = false; this.room = !sheet || sheet.hidden || side ? 1 : Math.max(0.3, (b.height - sheet.offsetHeight) / b.height); }        // the medals are drawn for the whole picture, and are told how much of it is free
    var high = up && !side ? Math.max(120, Math.round(b.height - sheet.offsetHeight + 1)) + 'px' : '', wide = up && side ? Math.round(b.width - sheet.offsetWidth) + 'px' : ''; if (high + '|' + wide !== this.high) { this.high = high + '|' + wide; this.c.style.height = high; this.c.style.width = wide; } this.v.size(); this.dpr = this.v.dpr || 2;
  };
  G.empty = function () { return { empty: true }; };
  G.podium = function (list) { this.list = list; this.party = list ? 0.001 : null; this.clear(); };
  G.clear = function () { if (this.v.of && own_.call(HoopVenue.prototype, 'podium')) this.v.podium(null); };        // whoever draws something else takes the medals away first
  G.draw = function (t) { if (this.party && this.list && own_.call(HoopVenue.prototype, 'podium')) this.v.podium(this.list, this.party, this.room); else { this.clear(); this.v.empty(t, this.kind); } };
  G.film = G.reveal = function () { };

  /* ---------- one turn ----------
     x: what aerials.js lends: the event, the words' place, the sound, the way from one picture to the next */
  function show(x) {
    var ev = x.ev, me = x.me, V = x.V, el = x.el, fired = {}, on = '', ear = null, box = el('div'), foot = Hoops.foot(box), sum_ = el('div', 'sum'), sumOf = '', table = el('div'), tally = Hoops.tally(table); box.hidden = sum_.hidden = table.hidden = true; x.root.insertBefore(table, x.words); x.root.insertBefore(box, x.words); x.root.insertBefore(sum_, x.words); V.v.foot = parseFloat(getComputedStyle(box).paddingBottom) - 9 || 0;
    function put(e, on) { if (e.hidden === on) e.hidden = !on; }
    function need(q) { return R.NEED[q.jump.kind]; }
    function part(r, s) { var P = ev.part[r][me] = ev.part[r][me] || {}; return P[s] || []; }
    function word(r, s, taps) { (ev.shot[r][me] = ev.shot[r][me] || {})[s] = { taps: taps, own: true, heard: null }; x.send('shot', r, [s, taps]); }
    // A finger came down: w, what was on at that moment. Their own shot takes every tap for as long as it lasts; one that comes when none is due is nothing at all
    function tap(w) {
      if (!w || w.phase !== 'jump' || w.part !== 'shot' || w.slot.p.id !== me) return false; var q = w.slot, s = w.s, X = q.shots[s], t = Math.round(w.t * 1000) / 1000, P, n; if (X.known || X.gone) return true;
      P = part(w.r, s); n = q.jump.next(s, t); if (n === null || n !== P.length || P.length && t < P[P.length - 1] + 0.04) return true;
      P = P.concat(t); if (navigator.vibrate) navigator.vibrate(12); if (P.length === need(q)) word(w.r, s, P); else { ev.part[w.r][me][s] = P; if (q.jump.kind === 'dunk' && P.length === 1) x.send('shot', w.r, [s, P]); } return true;
    }
    // What was not tapped is said too, as soon as it is too late, so that nobody waits for it. And a word that nobody has confirmed by the time the ball is at the ring: it hangs there until somebody does
    function idle() {
      for (var r = 0; r < ev.rounds; r++) { if (!ev.go[r]) return; var q = R.round(ev, r).slots.filter(function (q) { return q.p.id === me; })[0], s, X, at, e; if (!q) return;
        for (s = 0; s < q.n; s++) { X = q.shots[s]; if (X.gone) break; at = ev.go[r] + (q.turn + X.from + q.jump.due(s)) * 1000; e = (ev.shot[r][me] || {})[s];
          if (!e) { if (x.now() <= at + 150) break; var T = part(r, s).slice(); while (T.length < need(q)) T.push(null); word(r, s, T); return; }
          if (x.shared() && e.at === undefined && !e.lost && x.now() > at + R.UNSAID * 1000) { e.lost = true; return; } } }
    }
    function cue(k, t, at, what, arg) { if (t >= at && !fired[k]) { fired[k] = 1; if (t < at + 0.35) x.sound.play(what, arg); } }
    function noise(L) { L.forEach(function (n) { x.sound.play('hoop', n); }); }
    function heard(w, q, s) { var e = (ev.shot[w.r][q.p.id] || {})[s], h = e ? e.heard : ev.felt && ev.felt[w.r + q.p.id + s]; if (q.p.id === me && (!e || e.own || e.heard === null)) return null; return h === undefined || h === null ? undefined : (h - ev.go[w.r]) / 1000 - q.turn - q.shots[s].from; }        // when this phone got the word of it, in the shot's own seconds
    // one picture of shot s. loud: with its words and sounds
    function draw(w, q, s, loud) {
      var X = q.shots[s], own = q.p.id === me, h = heard(w, q, s), t = R.local(q, X, w.own - X.from, own); if (X.late && h) h -= w.own - X.from - t; if (X.gone && !X.known) t = Math.min(t, 0.5);
      V.v.draw(q.jump, s, t, h, x.suit(q.p), { own: own, name: q.p.n }); if (!loud) return; noise(ear(q.jump.at(s, t, h))); foot.set(q.jump, s, t, h, own);
    }
    // After a dunk: the judges, in the hall's own picture, and the sum beside them (hoops-party.js, Hoops.tally). A dunk nobody has heard of is a miss, like one that was never begun
    function judged(q) { if (q.shots[0].known) return q.jump; if (!q.none) { q.none = new Shot.Turn({ kind: 'dunk', right: q.right, shots: 1, seed: 1 }); q.none.tap(0, [null, null, null]); } return q.none; }
    function judges(w, q) {
      var T = judged(q), u = w.mark, at = V.v.STEPS, say = u > at[2] + 0.45 && x.place(q, w); V.clear(); V.v.judge(T, u, x.suit(q.p)); tally.set(V.v, T, u); [0, 1, 2].forEach(function (i) { if (i !== 1 || q.right) cue('k' + i, u, at[i], 'hoop', ['card', i]); }); if (T.shot(0).made && q.right) cue('kk', u, at[2] + 0.1, 'hoop', ['mark', 1]);
      if (say) x.say('told' + w.r + q.i + say, function (e) { e.classList.add('told'); e.appendChild(el('p', 'big', say)); }); else x.say('');
    }
    function turn(w) {
      var stage = w.part === 'mark' && w.slot.jump.kind === 'dunk' && !!V.v.judge, q = w.slot, mine = q.p.id === me, key = w.r + '|' + q.i, s = w.s, X = q.shots[s]; V.kind = q.jump.kind; if (on !== key + s + w.part) { on = key + s + w.part; fired = {}; ear = Hoops.ear(); }
      x.on(key + (w.part === 'film' ? 'film' : stage ? 'judges' : '')); if (!stage) { x.say(''); put(table, false); } x.root.classList.toggle('bye', !x.reduced && w.part === 'mark' && w.own > q.long - 0.4); x.head(w.part === 'film' ? '' : (mine ? 'Your turn' : q.p.n) + (X && X.gone && !mine ? ' is away' : '')); put(box, w.part === 'shot'); put(sum_, w.part === 'mark' && !stage); x.paper(w.part === 'film');
      if (w.part === 'film') { film(q, { m: w.replay.m, u: w.replay.u }); if (!x.reduced) noise(ear(q.jump.again(w.replay.m, w.replay.u)).filter(function (n) { return n[0] !== 'glad' && n[0] !== 'sorry'; })); } else if (stage) judges(w, q); else if (w.part === 'mark') sum(w, q); else draw(w, q, s, true);
    }
    // The sum, in front of everybody: what they got right, what the misses took, and what it comes to. Then where that leaves them
    function sum(w, q) {
      var res = R.result(ev, w.r, q.p), n = w.step, last = -1, dunk = q.jump.kind === 'dunk', key = w.r + '|' + q.i + '|' + res.mark + '|' + res.more + '|' + res.made; q.shots.forEach(function (X, s) { if (X.from !== null && X.known) last = s; }); if (last >= 0) draw(w, q, last); else V.v.empty(w.own, q.jump.kind);
      if (sumOf !== key) {
        sumOf = key; sum_.textContent = ''; var a = el('p'), b = el('p', 'more'), c = el('p'); a.append(el('strong', '', String(q.right)), el('span', '', 'right')); if (!res.more) b.append(el('strong', 'word', res.missed ? 'Missed' : dunk || q.n === 1 ? 'In' : 'All in')); else b.append(el('strong', '', '\u2212\u2009' + x.short(-res.more)), el('span', '', dunk || q.n === 1 ? 'missed' : ['', 'one', 'two', 'three'][res.missed] + ' missed'));
        c.append(el('strong', '', x.short(res.mark)), el('span', '', res.mark === 10 ? 'point' : 'points')); sum_.append(a, b, c, el('div', 'stands', ' '));
      }
      [].forEach.call(sum_.children, function (p, i) { p.classList.toggle('in', n > Math.min(i, 2)); }); var say = n > 2 && x.place(q, w) || ' '; if (sum_.lastChild.textContent !== say) sum_.lastChild.textContent = say; [0, 1, 2].forEach(function (i) { cue('k' + i, w.mark, w.show.pace.steps[i], 'card', i); }); if (res.made === q.n) cue('kk', w.mark, w.show.pace.steps[2] + 0.1, 'mark');
    }
    function film(q, c) { V.clear(); if (!q || !c.m) { V.v.empty(x.now() / 1000 % 1000); return; } V.v.replay(q.jump, c.m, x.reduced ? 0.6 : c.u, x.suit(q.p)); }
    return { tap: tap, idle: idle, undo: function (t) { R.undo(ev, me, t); }, turn: turn, film: film, rest: function (w) { if (w.phase === 'jump') return; put(box, false); put(sum_, false); put(table, false); V.kind = R.kind(w.r); } };
  }

  /* ---------- the card ---------- */
  Aerials.SPORTS.basketball = { name: 'Basketball', look: 'hoops', rules: R, room: window.AerialRoom ? AerialRoom.For(R) : null, jump: Shot, venue: Stage, show: show, sounds: { hoop: function (b, t, n) { Hoops.play(b, n[0], n[1]); } }, everyone: true, rounds: Shot.KINDS.map(function (k) { return Hoops.NAMES[k]; }),
    say: function () { return ''; }, begin: 'Three questions', more: 'Each one right is a ball to shoot, and a miss costs half a point.', last: 'The leader shoots last.', final: 'One dunk each. A miss costs a whole point. The leader goes last.', tap: '', yours: 'Your shot', again: 'Tap a mark to watch it again.' };
})();
