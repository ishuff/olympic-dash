/* Olympics Dash, racing together: one waiting room, one start, everybody on the same water. A right answer is one push; then you glide.
   A phone sends only the times of its answers; each phone works out every boat from them (pace.js) and draws it from above (above.js). */
(function () {
  'use strict';
  /* A light tailwind for whoever is behind. Two helps: the further behind the leader you are, in metres, the easier your next question; and the
     further you are behind the record line, the stronger your pushes (tow in pace.js). Set this one word to false and both are off. */
  var CATCH_UP = true;
  if (!CATCH_UP) Pace.F.tow = 0;
  var TAILWIND = { summer: [50, 130], winter: [75, 195], biathlon: [75, 195] };      // metres behind the leader: one level easier past the first, two past the second

  var RULES = 'r3';                                              // the way this version moves: every phone in a race must have the same. Change it when pace.js changes
  var LIMIT = 13 * 60000,                                        // when a race ends for everyone. The scoreboard says (Room.js); this is for one that does not
    AWAY = 60000, GLIDE = 9, HOLD = { right: 800, wrong: 2300 };
  var KIT = window.__od.kit, $ = function (id) { return document.getElementById(id); }, el = KIT.el, store = KIT.store, nth = KIT.nth, local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), arg = function (k) { return local ? new URLSearchParams(location.search).get(k) : null; };
  var ROOM = arg('room') || KIT.board;                          // the waiting room lives at the same address as the standings
  var K = +arg('speed') || 1, T0 = +arg('t0') || Date.now();    // for tests on this machine only: a clock that runs K times faster
  var clock = function () { return T0 + (Date.now() - T0) * K; }, after = function (ms, fn) { return setTimeout(fn, ms / K); };
  var WORDS = { summer: { rec: 'Olympic best', off: 'off the Olympic best', slip: 'Caught a crab' }, winter: { rec: 'Gold-medal pace', off: 'off gold-medal pace', slip: 'Stumbled' } }, SLOW = 'Half your speed gone';

  WORDS.biathlon = WORDS.shoot = WORDS.aerials = WORDS.winter; WORDS.diving = WORDS.basketball = WORDS.summer; var TAG = RULES + 't41', air = null, duel = function () { return !!race && race.world === 'shoot'; }, look = function (w) { return w === 'biathlon' || w === 'shoot' || w === 'aerials' ? 'winter' : w === 'diving' || w === 'basketball' ? 'summer' : w; };        // biathlon is raced on the winter course

  // the events that are not races: when their questions are from, and where people are while one is on
  var SHOWS = { aerials: { season: 'W', at: 'hill' }, diving: { season: 'S', at: 'pool' }, basketball: { season: 'S', at: 'court' } };
  // the seven events: the name over the picture, and how long it is
  var EVENT = { summer: ['Rowing', '2,000 m'], winter: ['Skiing', '3,000 m'], biathlon: ['Biathlon', '3,000 m, two stops to shoot'], shoot: ['Target Practice', 'First to 20 targets'], aerials: ['Aerials', 'Three jumps each'], diving: ['Diving', 'Three dives each'], basketball: ['Basketball', 'Foul shots, threes and a dunk'] };
  /* A cup (cup.js, and Cup.js at the scoreboard) is a list of these in a row. cup: { id: the room's number for what comes next, d: what the scoreboard said of it, at: when its picture came, end: the podium, past: a podium this phone has left }.
     The moment between two sports is the next sport's own start: for a chase the race itself, before the gun; for a sprint the waiting place ('cup' as mode). plan: the cup that is chosen in the waiting room, '' for an event */
  var cup = {}, plan = '', soon = function () { return mode === 'cup' || !!race && !!race.cup && mode === 'race' && T() < 0; };
  var root = $('tg'), view = null, range = null, me = store.get('id', ''), mode = 'off', world = 'summer', sky = 0, room = [], race = null, off = null, rtt = 1e9, lost = 0, queue = [], busy = false, timer = 0, overAt = 0, calm = 0, cam = 0, last = 0, drawn = 0, ask = null, bank = [], lock = null, crew = [], same = false, LEVEL = KIT.LEVEL, still = false, chosen = false, alone = false, anew = false;        // alone: One Player, in a room of their own at the scoreboard (SOLO in Code.js). anew: they have just chosen what to play, and whatever is still on there is over.   still: nobody here has chosen an event yet
  // A new version gives this phone a new id; but in the middle of a race it keeps the old one to the finish, or it would lose its lane
  var gone = '', limit = function () { return race && (race.shut || race.limit) || LIMIT; };        // shut: in a cup, when the first is home the others have a minute
  function badge() { if (/^[a-z0-9]{8,16}$/.test(me) && !me.indexOf(TAG)) return; gone = me; me = TAG + (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 9); while (me.length < 12) me += '7'; store.set('id', me); }
  // how far a race that was kept has got by its own clock, when it was paused on the way
  function ran(r) { var t = clock() + r.off, lost = 0; (r.hold && r.hold.holds || []).forEach(function (h) { if (t >= h[0]) lost += (h[1] ? Math.min(t, h[1]) : t) - h[0] - (h[4] || 0); }); return t - lost - r.startAt; }
  function underWay(r) { return !!r && !!Pace.WORLDS[r.world] && !me.indexOf(RULES) && clock() + r.off - r.startAt < 3 * 36e5 && (r.cup || ran(r) < (r.limit || LIMIT)) && (r.at || 0) < (r.limit || LIMIT) && r.lanes.some(function (l) { return l.id === me; }); }
  if (!underWay((store.get('room', null) || {}).race)) badge();
  var real = function () { return clock() + (race && race.off !== undefined ? race.off : off || 0); };          // the scoreboard's time of day
  var now = function () { return Hold.time(real()); };          // the room's own time: the same, but it stands still while the event or the cup is paused (hold.js)
  var T = function () { return race ? now() - race.startAt : 0; };
  var time = function (ms) { var t = Math.floor(ms / 100); return Math.floor(t / 600) + ':' + ('0' + Math.floor(t / 10) % 60).slice(-2) + '.' + t % 10; };
  var metres = function (d) { return Math.floor(d).toLocaleString('en-CA') + '\u00a0m'; };
  function keep() { var k = mode === 'off' ? null : mode === 'air' ? { air: clock(), held: Hold.see().held } : mode === 'cup' || mode === 'podium' ? { cup: clock(), held: Hold.see().held } : race ? { race: { id: race.id, at: Math.round(T()), back: race.back, world: race.world, startAt: race.startAt, limit: race.limit, off: race.off, lanes: race.lanes, ev: race.ev, sh: race.sh, dial: race.dial, done: race.done, same: race.same, opt: race.opt, pool: race.pool, used: race.used, q: ask ? ask.q.id : null, cut: race.cut, cup: race.cup, hold: Hold.word(), shut: race.shut } } : { lobby: clock() }; if (k && alone) { k.alone = 1; k.w = world; k.k = plan; } store.set('room', k); }

  /* ---------- talking to the room: one request at a time ---------- */
  function post(body) {
    if (body.room === 'join' || body.room === 'count') body = Object.assign({ t: Howto.known() }, body); var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 12000), t1 = clock(); if (KIT.group()) body = Object.assign({}, body, { g: KIT.group() }); if (alone) body = Object.assign({ solo: 1 }, body); var opt = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }; if (ctl) opt.signal = ctl.signal;
    return fetch(ROOM, opt).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      clearTimeout(t); if (!d || (d.ok && !d.phase)) throw 0; var t2 = clock();
      if (d.now && t2 - t1 < rtt) { rtt = t2 - t1; off = d.now - (t1 + t2) / 2; if (race && T() < 0) { race.off = off; keep(); } }   // the quickest reply tells the time best
      return d;
    }).catch(function (e) { clearTimeout(t); throw e; });
  }
  function act(body) { queue.push(body); pull(); }
  function want() {
    if (mode === 'lobby') anew = false; if (queue.length) return queue.shift();
    if (mode === 'lobby' && want.told === KIT.counts().join() || mode === 'cup' || mode === 'podium' && !cup.out || mode === 'air' && air && air.out) return { room: 'row', id: me, race: 0, ev: [], done: 0 };
    if (mode === 'joining' && !packed()) { timer = after(200, pull); return null; }
    if (mode === 'joining' || mode === 'full' || mode === 'podium' || mode === 'lobby' && want.told !== KIT.counts().join()) { want.told = KIT.counts().join(); return Object.assign({ room: 'join', id: me, name: KIT.player(), world: world, o: 1, lv: old(KIT.asked()), c: KIT.asked().k, l: KIT.asked().lv, q: KIT.counts() }, alone ? { own: KIT.own(), k: plan, anew: anew ? 1 : undefined } : null); }        // o: this page knows Options. And once more when more questions have come, for everybody to know that this phone has them
    if (mode === 'wait') return { room: 'look', id: me };
    if ((mode === 'race' || mode === 'done') && !race.cut) return report();
    return null;
  }
  // A phone comes in once it has all the questions, so that everybody in the waiting room can be asked from every pack at once. After twenty seconds it comes in with what it has
  function packed() { var n = KIT.counts(); if (n[0] && n[1] && n[2]) { packed.t = 0; return true; } packed.t = packed.t || performance.now(); return performance.now() - packed.t > 20000; }
  function report() { var b = { room: 'row', id: me, race: race.id, ev: race.ev, sh: race.sh, done: race.done }; if (Hold.see().cup) b.v = Hold.see().v; if (race.cup) { b.m = Math.floor(Math.min(race.metres, metresOf(race.me))); if (T() > limit()) b.end = limit(); return b; } if (race.over && !race.told && race.boats.length > 1) { var f = short().map(function (s) { return [s.id, Math.floor(metresOf(s))]; }); if (f.length) b.far = f; } return b; }
  // A finish is owed to the standings until the scoreboard has repeated it. No connection at the line, a page closed too soon: it is sent on the next chance
  function owe() { if (!race.cup && race.boats.length > 1 && !duel()) store.set('owed', { id: me, at: race.startAt, done: race.done, g: KIT.group() }); }
  function pay() { var o = store.get('owed', null); if (!o || pay.busy || o.g !== KIT.group()) return; pay.busy = true; post({ room: 'late', id: o.id, at: o.at, done: o.done }).then(function (d) { pay.busy = false; if (d.told || d.now - o.at > 864e5) store.set('owed', null); }, function () { pay.busy = false; }); }        // not told: kept, and offered again on the next entering, for a day
  // The others have gone on without this phone: ask how they did, or they would stand for ever where it last saw them
  function settle() { var r = race; if (r.cup || r.boats.length < 2 || duel()) return; post({ room: 'late', id: me, at: r.startAt, done: r.done || 0 }).then(function (d) {
    (d.f || []).forEach(function (x) { var b = r.boats.filter(function (o) { return o.id === x[0] && !o.own; })[0]; if (!b) return; b.away = false; b.left = !x[2] && !x[3]; if (x[2]) { b.F = x[2]; b.in = true; } else b.far = x[3]; }); if (race === r) paint(); }, function () { after(4000, function () { if (race === r) settle(); }); }); }
  function pull() {
    if (busy) return; clearTimeout(timer); var body = want(); if (!body) return; busy = true; var was = mode, who = me;
    post(body).then(function (d) { lost = 0; if (mode !== 'off' && who === me) take(d, body); }, function () { lost++; if (/^(start|cup|plan|world|same)$/.test(body.room)) queue.unshift(body); if (mode !== 'off') paint(); })
      .then(function () { busy = false; if (mode === 'off' && !queue.length) return; timer = after((queue.length || mode === 'joining' && body.room !== 'join') && !lost ? 0 : lost ? 2500 : mode !== was ? 200 : past.wait ? (past.wait = false, 500) : Hold.stopped() ? 20000 : mode === 'race' && T() < 0 && !race.cup || mode === 'lobby' && still ? 1100 : mode === 'race' || mode === 'done' || mode === 'cup' || mode === 'wait' ? 3000 : mode === 'full' ? 4000 : 2000, pull); });
  }
  function take(d, body) {
    if (mode === 'air' && !(air && air.out) || body.room === 'leave') return;
    if (!d.ok) {
      if (d.error === 'room') { close(); KIT.lost(); return; }
      if (d.error === 'full') { mode = 'full'; paint(); } else if (d.error === 'name') { close(); KIT.toast('That name did not work. Try another.'); }
      else if (/^(start|cup|plan|world|same)$/.test(body.room)) after(700, function () { if (mode === 'lobby' || mode === 'podium') act(body); }); return;
    }
    if (d.players.some(function (p) { return p.id === me; }) && !(body.room === 'row' && body.race && !race)) crewed(d); if (cupped(d)) return; if (!race || !race.cup) { var on_ = d.phase === 'race' && !d.wait && !d.out; if (race) { if (on_ && d.id === race.id) Hold.hear(d.hold); } else if (Hold.see().cup && !(on_ && d.hold)) Hold.clear(); cup.d = null; }        // no cup is on: its clock and all that was said of it end here. A race on its own keeps its clock until it is left (again, close)
    if (mode === 'race' || mode === 'done') { if (d.phase === 'race' && d.id === race.id && !d.out) news(d); else if (!race.cut) { race.cut = true; if (Hold.stopped()) { again(); return; } keep(); settle(); if (race.done) pay(); } if (d.told) race.told = true; paint(); return; }
    if (body.room === 'row' && body.race) return;                                             // a late reply about the race just left
    if (d.phase === 'race' && past.id === d.id && clock() - past.at < 9000) { past.wait = true; return; }        // this phone has seen the end of that event and has said so, and the word is still on its way: not in again
    if (d.phase === 'race' && !d.wait && !d.out && d.players.some(function (p) { return p.id === me; })) { land(); if (mode === 'podium') open(); begin(d); return; }
    if (will && (will.body === body || d.phase === 'race')) will = null; world = will ? will.world : d.world; same = !!d.same; sky = (d.phase === 'race' ? d.id : d.id + 1) % 3;                        // the same sky on every phone, from the waiting room to the finish
    if (d.wait) { mode = 'wait'; overAt = 0; }
    if (mode === 'wait') {                                                                    // give the finishers a moment with their podium, then go in
      room = d.players; var over = d.phase === 'lobby' || d.players.every(function (p) { return p.done || d.now - p.seen > AWAY; }) || d.now > d.startAt + (SHOWS[d.world] ? 40 * 60000 : d.limit || LIMIT);
      cup.d = d.cup ? d : null; if (d.cup) over = d.phase === 'lobby'; if (!over) overAt = 0;        // a cup is over with its podium, not with a sport
      else if (!overAt) overAt = clock(); if (over && (d.phase === 'lobby' || clock() - overAt > 6000)) mode = 'joining'; paint(); return;
    }
    if (d.out) { mode = 'joining'; return; }
    mode = 'lobby'; room = d.players; keep(); var was = still; plan = will ? will.plan : d.plan || ''; still = !!d.pick && !chosen; if (was && !still) fold(paint); else paint();
  }

  /* ---------- what everybody is asked: the packs and the one level that the group has chosen in Options. The scoreboard keeps them, anybody may change them, and the last choice counts (Room.js).
     group: that choice, as this phone knows it: { p, l, v: how many changes, by, id: the room's number }. Nothing, as long as somebody here has a page from before Options (57). Then all is as those pages have it: a subject (c) and a level (l) for each person, which a phone
     here takes from its own Options when it comes in, and which somebody with an older page may still change. Pages before 46 know one number for both, lv: 0 for Olympics, 1 to 3 for the levels of science ---------- */
  var group = null;
  function man(id) { return crew.filter(function (p) { return p.id === id; })[0]; }
  function old(a) { return a.k === 'science' ? a.lv : 0; }
  function mark(id) { var m = /^r(\d)t(\d\d)/.exec(id); return m ? +(m[1] + m[2]) : 0; }        // which page a phone has open
  function asks(id) { var p = man(id); return !p ? KIT.asked() : p.c ? { k: p.c, lv: p.l } : { k: p.lv ? 'science' : 'olympics', lv: p.lv || 2 }; }
  function mixed() { return crew.some(function (p) { return asks(p.id).k !== asks(me).k || asks(p.id).lv !== asks(me).lv; }); }
  function crewed(d) { Glasses.room(d.gl);
    var was = crew.filter(function (p) { return p.id === me; })[0], mine; crew = d.players; mine = man(me); if (was && (was.l || was.lv) !== (mine.l || mine.lv) && mine.by !== me && man(mine.by)) tip(man(mine.by).n + ' set you to ' + LEVEL[asks(me).lv].toLowerCase());
    if (d.phase === 'lobby') agreed(d);
  }
  function agreed(d, mine) {        // mine: the answer to this phone's own change. Until it is there, what was said before counts for nothing
    var g = d.opt; if (setOptions.on && !mine || g && group && d.id === group.id && g.v < group.v) return;
    if (g && group && g.v > group.v && g.by !== me && man(g.by)) tip(man(g.by).n + ' changed the questions'); group = g ? { p: g.p, l: g.l, v: g.v, by: g.by, id: d.id } : null; KIT.coats(g && g.p); if (g) Options.hear(g);
  }
  // Said until it is answered. Said twice it counts once, and only this phone's last choice is said on
  function setOptions(p, l) {
    var mine = setOptions.n = (setOptions.n || 0) + 1, n = 0; setOptions.on = true; if (alone) KIT.setOwn(p, l); if (group && mode === 'lobby') { group = Object.assign({}, group, { p: p, l: l }); KIT.coats(p); }
    (function say() { post({ room: 'options', id: me, p: p, l: l }).then(function (d) {
      if (mine !== setOptions.n || mode === 'off') return; if (!d.ok) throw 0; setOptions.on = false; if (d.cup) Hold.hear(d.cup); else if (d.phase === 'lobby' && !d.out) agreed(d, true); if (d.late) KIT.toast('That counts from the next race or cup on.'); if (d.no) KIT.toast('Somebody has an older page. The questions stay as they were.'); paint();
    }).catch(function () { if (mine !== setOptions.n) return; if (++n < 8 && mode !== 'off') { after(700, say); return; } setOptions.on = false; if (mode !== 'off') KIT.toast('No connection. The questions stay as they were.'); }); })();
  }
  function openOptions() { var L = theCup() && optsOf(theCup()), now_ = L ? L[L.length - 1] : group; if (now_) Options.open({ now: now_, group: true, paused: !!L, done: setOptions }); }

  /* In a cup it can be changed while that is paused. list: every choice there has been in this cup, from where on each counts (cupAsk_ in Cup.js): in a sprint from a round, in a chase from a moment. It comes whole with every word of the pause (hold.js), so whoever slept or comes late has it too */
  var list = { at: 0, L: null };
  function theCup() { return race ? race.cup : cup.d && cup.d.cup; }
  function optsOf(q) { return q && list.at === q.at ? list.L : null; }
  function learn(q) { if (!q.opts || list.at === q.at && JSON.stringify(q.opts) === JSON.stringify(list.L)) return; list = { at: q.at, L: q.opts }; if (race && race.cup) race.kept = kept(race.cup, race.pool); KIT.coats(q.opts[q.opts.length - 1].p); Options.hear(q.opts[q.opts.length - 1]); }
  // The file of packs came only after this phone was in. In the waiting room it says so by itself (want); in a cup it is said here, and the next sport asks from the packs again (cupLeg_ in Cup.js)
  KIT.ready.then(Mix.load, Mix.load).then(have).then(function () { Mix.more = have; }); function have() { if (!Mix.count() || mode === 'off') return; if (race && race.cup) race.kept = kept(race.cup, race.pool); var n = 0; (function say() { post({ room: 'count', id: me, q: KIT.counts() }).then(function (d) { if (!d.ok || d.out) throw 0; }).catch(function () { if (++n < 12 && mode !== 'off') after(2500, say); }); })(); }
  // what is in force: in round r of sport i, and in a race at this moment
  function inRound(L) { return L && function (i, r) { return L.filter(function (e) { return e.i < i || e.i === i && e.r <= r; }).pop(); }; }
  function inForce() { if (!race) return null; var L = optsOf(race.cup), t = now(); return race.cup ? L && (L.filter(function (e) { return e.t <= t; }).pop() || L[0]) : race.opt; }
  function seen() { var p = at_(); return p.show && Waiting.skin(p.world, p.sky) ? Waiting : view; }       // whichever picture is on the screen: Aerials, Diving and Basketball have a waiting place of their own (waiting.js)
  function tip(s, ms) { tip.say = s; tip.till = performance.now() + (ms || 4200); }
  function told() { return performance.now() < (tip.till || 0) ? tip.say : ''; }

  /* ---------- the start line. The red bar in the picture is the button that starts the race (the picture draws it: above.js, waiting.js), and behind it is everybody who is here, each with a name ---------- */
  var NAME = [11, 14]; function lanes(st) {
    var v = seen(), box = $('tgwho'), go = $('tgstart'), who = st.boats, on = mode === 'lobby' && !still || mode === 'cup' || mode === 'race' && T() < 0, B = v.bar;
    box.hidden = !on; go.hidden = mode !== 'lobby' || still || !B; var line = mode === 'lobby' && told() || lanes.line; if ($('tgline').textContent !== line) $('tgline').textContent = line; if (!on) lanes.key = ''; if (!on || !v.lw) return;
    var key = who.map(function (b) { return b.id + b.name; }).join(); if (lanes.key !== key) {
      lanes.key = key; box.textContent = ''; who.forEach(function (b) { var e = el('div'), li = el('li'); e.append(el('span', '', b.id === me ? 'You' : b.name)); li.append(e); box.append(li); });
      box.className = ''; box.style.removeProperty('--name'); lanes.wide = Math.max.apply(null, [].map.call(box.querySelectorAll('span'), function (s) { return s.offsetWidth; })); var x = lanes.x = lanes.x || el('canvas').getContext('2d'); x.font = '500 ' + NAME[1] + 'px ' + getComputedStyle(box).fontFamily; lanes.word = Math.max.apply(null, [].concat.apply([], who.map(function (b) { return (b.id === me ? 'You' : b.name).split(' '); })).map(function (w) { return x.measureText(w).width; }));
    }
    var pos = [v.x0, v.lw, v.head, v.foot, size.y1].concat(B || []).map(Math.round).join() + key; if (lanes.pos === pos) return; lanes.pos = pos;
    // All the names stand on one line, each under its own person, and all in one size: as large as the longest allows, between NAME[0] and NAME[1]. When it does not fit even so, first names and second names go under each other, for whoever has two, as large as the longest word allows; a word that is too long at 9.5 is cut
    var fit = v.lw - 4, f = Math.max(NAME[0], Math.min(NAME[1], Math.floor(2 * NAME[1] * fit / lanes.wide) / 2)), two = lanes.wide * f / NAME[1] > fit + 0.5; if (two) f = Math.max(9.5, Math.min(NAME[1], Math.floor(2 * NAME[1] * fit / lanes.word) / 2)); box.style.setProperty('--name', f + 'px'); box.classList.toggle('two', two);
    [].forEach.call(box.children, function (li, i) { li.style.left = v.x0 + v.lw * i + 'px'; li.style.top = v.head + 'px'; li.style.width = v.lw + 'px'; li.firstChild.style.paddingTop = v.foot - v.head + 'px'; });
    if (B && !go.held) go.style.cssText = 'left:' + B[0] + 'px;top:' + B[1] + 'px;width:' + B[2] + 'px;height:' + B[3] + 'px';
  }
  /* Whoever opens an empty waiting room meets the seven events and the three cups spread out like a contact sheet, over open water. The first choice, whoever makes it, folds the sheet into the row on every phone.
     Somebody who comes later, or back from a race, finds the event chosen and only the row */
  function fold(change) {
    var svg = [].map.call($('tgevents').querySelectorAll('button'), function (b) { return b.firstChild; }), from = svg.map(function (s) { return s.getBoundingClientRect(); }); change(); if (KIT.reduced) return;
    svg.forEach(function (s, i) { var a = from[i], b = s.getBoundingClientRect(), f = s.cloneNode(true); f.setAttribute('class', 'ev flying'); f.style.cssText = 'left:' + b.left + 'px;top:' + b.top + 'px;width:' + b.width + 'px;height:' + b.height + 'px'; root.append(f); s.style.visibility = 'hidden';
      f.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ')' }, { transform: 'none', opacity: getComputedStyle(s.parentNode).opacity }], { duration: 560, easing: 'cubic-bezier(.4,0,.1,1)' }).onfinish = function () { f.remove(); s.style.visibility = ''; }; });
  }
  function show(smooth) { var box = $('tgevents'), b = box.querySelector('[aria-pressed=true]'); if (b && !still) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: smooth && !KIT.reduced ? 'smooth' : 'auto' }); }        // the chosen one is always in sight
  /* ---------- a cup ---------- */
  // Everything the scoreboard says passes here. True: it was about the cup, and there is nothing more to do with it
  function cupped(d) {
    var q = d.cup, here = d.players.some(function (p) { return p.id === me; });
    if (d.stale) { var s = d.stale.map(function (n) { return n === KIT.player() ? 'you' : n; }), say = 'For a cup, ' + s.join(' and ') + (s.length > 1 || s[0] === 'you' ? ' need' : ' needs') + ' to refresh the page.'; if (cup.end) cup.end.note(say); else KIT.toast(say); $('tgstart').disabled = chosen = false; return mode === 'podium'; }
    if (mode === 'podium') { cup.out = !here && !d.wait; if (!q && d.phase === 'lobby') return true; if (d.wait || !here) return true; }        // the podium stays for as long as somebody wants to look at it
    if (!q || !here || d.wait || d.out) {
      if (race && race.cup || mode === 'cup' || mode === 'air') { if (cup.gone) return true; cup.gone = true; KIT.fade(function () { land(); Hold.clear(); race = null; ask = null; room = []; mode = 'joining'; open(); keep(); paint(); pull(); }, joining); return true; }        // it has gone on without this phone, or it is over: in again by the door
      return false;
    }
    cup.gone = false; if (q.over && (cup.past === d.id || !q.who.some(function (id) { return id === me; }))) return false;        // back in the waiting room, or somebody who was not in this cup
    if (mode !== 'podium') Hold.hear(q); if (list.at !== q.at) learn(q);
    if (race && race.cup && race.id === d.id) { race.cup = q; race.shut = q.shut; return false; } if (cup.id === d.id) { cup.d = d; if (mode === 'cup') room = d.players; return true; } cup.id = d.id; cup.d = d; if (air) air.out = true;
    if (mode === 'joining') { turn(d); return true; } var over_ = function () { if (cup.id === d.id && mode !== 'off') KIT.fade(function () { if (cup.id === d.id && mode !== 'off') turn(cup.d); }); }; if (mode === 'wait' || mode === 'lobby') over_(); else when(q.show - 290 * K, over_); return true;
  }
  // at a moment by the cup's clock, and not while it is paused
  function when(at, fn) { after(0, function look() { var w = at - now(); if (w <= 0 && !Hold.stopped()) fn(); else after(Math.max(20, Math.min(200, w)), look); }); }
  // The picture changes: to the start of the next sport, or to the podium
  function turn(d) {
    var q = d.cup; land(); cup.at = q.show; cup.said = false; ask = null; race = null; room = d.players; world = d.world; sky = Cup.hour(world, q.i, q.seq.length); still = false; open(); view.clear(); $('tgcall').classList.remove('go');
    if (q.over) { Hold.clear(q.at); mode = 'podium'; root.classList.remove('between', 'named'); cup.out = false; $('tgquit').hidden = true; cup.end = Cup.podium({ root: root, cup: q, me: me, menu: quit, self: alone, start: function (k) { act({ room: 'cup', id: me, k: k }); }, out: alone ? backOut : function () { KIT.fade(function () { land(); cup.past = d.id; room = []; mode = 'joining'; open(); keep(); paint(); pull(); }, joining); } }); keep(); paint(); pull(); return; }
    if (SHOWS[world]) { mode = 'cup'; keep(); } else begin(d); journey(d); board(d); paint(); pull();
  }
  /* A sprint asks everybody the same, so it cannot know what each of them had in a chase. But in a cup its questions are settled by the cup and its place in it: every phone can tell from the beginning what is still to come,
     and leaves that out of its chases */
  function seeds(q, i) { return 'cup' + q.at + '|' + i; }
  function sheet(q, pool) { return Mix.sheet(q, pool, { aerials: SHOWS.aerials.season, diving: SHOWS.diving.season, basketball: SHOWS.basketball.season }, inRound(optsOf(q))); }
  function kept(q, pool) { var out = {}, S = sheet(q, pool); Object.keys(S).forEach(function (i) { S[i].forEach(function (qs) { qs.forEach(function (x) { out[x.id] = 1; }); }); }); return out; }
  // the points so far, under the next start
  function board(d) { var q = d.cup, at = d.from.map(function (p) { return p.id; }), t = Cup.table(q, me, function (id) { var i = at.indexOf(id), e = i < 0 ? el('i', 'dot out') : dot(i, id === me); return e; }, q.n), box = $('tgcup'); box.textContent = ''; box.append(t); box.hidden = false; cup.ends = t.ends * 1000; var s = new Aerials.Sound(KIT); if (t.ends) s.wake(); t.play(Math.max(0, (now() - q.show) / 1000), s, function () { setTimeout(function () { s.rest(); }, 3000); }, function () { return (now() - q.show) / 1000; }); }
  /* ---------- the van, from one sport to the next (ride.js). The points are told where the last sport was; then the van drives, and stands before the next one, whose name is on the picture; and there the next start is.
     The ride goes by the cup's clock and is reckoned back from the start, so everybody is on the road at the same moment, and a pause holds the van too. cup.trip: { at: when it sets off, from, sky: the last sport and its hour, ride, on: it is what is seen, over: the change has begun, word: the event that waits for it }.
     No room for a ride (a scoreboard from before, a phone that comes late or slept through the points): then the moment is as it always was, the points under the next start.
     LINE: how long the start line is read before the gun. DOOR: how long before a sprint begins its place is there. TOLD: the points are all in, with eight people. EARLY: how long before it sets off the ride is made, in small pieces under the points */
  var LINE = 4400, DOOR = 600, TOLD = 7500, EARLY = 5000, ROAD = 5;        // ROAD: heartbeats on the road to a sprint where no whole journey is drawn: it needs no time at a start line
  function at_() { var j = cup.trip; return j ? { world: j.from, sky: j.sky, show: !!SHOWS[j.from] } : { world: world, sky: sky, show: !!SHOWS[world] && !race }; }        // the place that is seen
  // Fantasy mode (options.js): two vans. In the first are those who stand on the podium as the points are now, in the second everybody else, who say something in the postcard. With nobody left over there is one van, and the ride is what it always was.
  // It is what the options say for the first round of the sport they are driving to
  function buses(q) { var L = optsOf(q), e = L && inRound(L)(q.i, 0), T = q.table, up = {}, n = 0; if (!Options.fantasy(e) || T.length < 4) return null; T.forEach(function (y) { if (y[3] <= 3) { up[y[0]] = true; n++; } }); if (n === T.length) { up = {}; T.slice(0, 3).forEach(function (y) { up[y[0]] = true; }); } return up; }
  function journey(d) {
    var q = d.cup, from = q.seq[q.i - 1], show = !!SHOWS[world], at, up; if (!q.i || !window.Ride) return; up = buses(q); at = d.startAt - (d.tips || 0) - (show ? DOOR : LINE) - Ride.time(from, world, { beats: show ? ROAD : 0, reduced: KIT.reduced, hold: up ? Ride.SAY.hold : 0 }) * 1000;
    if (at >= q.show + TOLD && now() < at - 1200) cup.trip = { at: at, up: up, from: from, sky: Cup.hour(from, q.i - 1, q.seq.length) };
  }
  function pack(j) {        // the ride is made, on a canvas that is not seen yet
    var q = cup.d.cup, coat = function (p) { return { main: Aerials.COLOURS[Math.max(0, q.who.indexOf(p.id)) % Aerials.COLOURS.length] }; }, in_ = function (yes) { return cup.d.from.filter(function (p) { return !!j.up[p.id] === yes; }).map(coat); }, box = $('tgride'), c = el('canvas'), b = el('button'), s = el('i'), css; box.textContent = ''; c.setAttribute('aria-hidden', 'true'); b.type = 'button'; b.setAttribute('aria-label', 'Go to ' + Cup.NAME[world]); b.onclick = function () { if (j.on && !j.over) j.ride.leave(Math.max(0, (now() - j.at) / 1000)); };
    s.style.cssText = 'position:absolute;visibility:hidden;padding:var(--top) 0 var(--bot)'; box.append(c, b, s); box.hidden = false; css = getComputedStyle(s); j.W = innerWidth; j.H = innerHeight;
    j.ride = new Ride(c, { from: j.from, to: world, hours: [j.sky, sky], sports: q.seq, next: q.i, reduced: KIT.reduced, later: true, beats: SHOWS[world] ? ROAD : 0, safe: [parseFloat(css.paddingTop) || 0, parseFloat(css.paddingBottom) || 0], people: j.up ? in_(true) : cup.d.from.map(coat), second: j.up ? in_(false) : null, say: ['Second Bus', 'Yeahhh'], hold: j.up ? Ride.SAY.hold : 0 });
  }
  // One frame of it. True: the van is what is seen, and nothing is drawn beneath
  function riding() {
    var j = cup.trip, d = cup.d, t = (now() - j.at) / 1000, r; if (!j.on && t > 1.5) { walk(); return false; } if (j.over) return true;
    if (!j.ride) { if (t * 1000 > -EARLY && now() > cup.at + cup.ends || t > -0.3) pack(j); } else if (!j.ride.ready) j.ride.more();
    if (t > -0.3 && !j.dip) { j.dip = true; $('fade').style.background = Scene.SKIES[look(j.from)][j.sky].near; KIT.fade(function () { if (cup.trip !== j || !j.ride) return; j.ride.ready || j.ride.finish(); j.on = true; root.dataset.ride = 'on'; Waiting.rest(); j.ride.draw(Math.max(0, (now() - j.at) / 1000)); }); }
    if (!j.on) return false; r = j.ride; t = Math.max(0, t); r.draw(t); var card = r.off === undefined && (KIT.reduced || t > r.stop - 0.6) && t < r.ends - 0.2 ? 'card' : 'on'; if (root.dataset.ride !== card) root.dataset.ride = card;        // the signs are dark on the white edge
    if (SHOWS[world]) { if (!air && (t >= r.stop || r.off !== undefined || KIT.reduced)) fly(d); if (t >= r.ends && j.word) { j.over = true; j.word(); } return true; }        // the last picture is the event's own first one, and it lives until the event is there
    if (t >= r.ends) { j.over = true; $('fade').style.background = r.plain; KIT.fade(function () { if (cup.trip === j) walk(); }, null, true); } return true;
  }
  function parked() { cup.trip = null; delete root.dataset.ride; $('tgride').hidden = true; $('tgride').textContent = ''; }        // the van is gone
  function walk() { var w = cup.trip.word; parked(); cup.said = true; view.clear(); board(cup.d); paint(); if (w) w(); }        // to the start line, with or without a ride
  function turned() { var j = cup.trip; if (!j.ride || j.over || j.W === innerWidth && j.H === innerHeight) return; if (j.on) walk(); else { j.ride = null; $('tgride').hidden = true; } }        // a ride is made for one size of the screen

  // will: what this phone has just chosen, until the scoreboard has answered that. An answer already on its way was given before, and would bring the event of a moment ago back into the picture
  var will = null, past = {}; function choose(body, w, k) { will = { body: body, world: w, plan: k }; act(body); }
  function pickEvent(w) { var go = function () { chosen = true; still = false; plan = ''; world = w; paint(); }; if (still) fold(go); else if (world === w && !plan) return; else go(); choose({ room: 'world', id: me, world: w }, w, ''); }
  function pickCup(k) { var go = function () { chosen = true; still = false; plan = k; world = 'winter'; paint(); }; if (still) fold(go); else if (plan === k) return; else go(); choose({ room: 'plan', id: me, k: k }, 'winter', k); }        // its sports are drawn when it starts: until then everybody stands on the snow
  function why(s) { clearTimeout(why.t); $('tgwhy').textContent = s; if (s) why.t = setTimeout(function () { why(''); }, 12000); }
  var WHY = ['Each phone gets its own questions. Your neighbour will probably see different ones.', 'Everybody gets the same questions, in the same order. The answers sit in different places, so look at your own phone.'];

  /* ---------- in and out ---------- */
  function behind_(v) { $('title').inert = $('panel').inert = v; }        // the start screen lies behind: nothing there is read out or reached with a key
  // On the way in this phone knows only what was on the last time. The plain colour stays until it has heard
  function joining() { return mode === 'joining'; }
  function open() { root.hidden = false; $('pick').hidden = true; $('stage').classList.remove('picking'); $('tgcall').classList.remove('go'); $('tgcall').textContent = ''; will = null; behind_(true); window.__od.away = true; if (!view) view = new Above($('above'), { reduced: KIT.reduced }); last = performance.now(); awake(); if (!open.on) { open.on = true; requestAnimationFrame(loop); } }
  /* One Player (since page 68): the same sheet of sports and cups as for a group, with Daily Dash at its head, and it is there at once: only what is chosen on it goes to the scoreboard. From there on it is a group of one, in a room of its own */
  function sheetOne() { if (!KIT.takeName()) return; $('name').blur(); KIT.fetch(); KIT.drawPlayer(); $('pick').hidden = false; $('stage').classList.add('picking'); behind_(true); $('pickh').focus({ preventScroll: true }); }
  function unpick() { $('pick').hidden = true; $('stage').classList.remove('picking'); behind_(false); $('alone').focus({ preventScroll: true }); }
  function solo(w, k) { alone = anew = true; plan = k || ''; world = k ? 'winter' : w; still = false; chosen = true; enter(); }
  function backOut() { leave.pick = alone; leave(); }        // to what else there is to play: One Player's sheet, or the start screen
  function enter() { if (!KIT.takeName()) return; KIT.fetch(); badge(); pay(); $('name').blur(); KIT.fade(function () { KIT.drawPlayer(); race = null; ask = null; room = []; mode = 'joining'; lost = 0; open(); paint(); Glasses.ready().then(pull); }, joining); }
  function close() { land(); Hold.clear(); cup = {}; plan = ''; mode = 'off'; race = null; ask = null; queue = []; crew = []; group = null; setOptions.n = (setOptions.n || 0) + 1; setOptions.on = false; Options.close(); $('tgwho').hidden = $('tgstart').hidden = $('tgopts').hidden = true; still = chosen = alone = anew = false; keep(); root.hidden = true; behind_(false); $('tgquit').hidden = true; window.__od.away = false; KIT.redraw(); if (lock) { try { lock.release(); } catch (e) { /* already gone */ } lock = null; } }
  function leave() { var cut = race && race.cut, own = alone, to = leave.pick; leave.pick = false; if (race && race.done) pay(); KIT.fade(function () { close(); if (!cut) act(own ? { room: 'leave', id: me, solo: 1 } : { room: 'leave', id: me }); if (own && to) sheetOne(); }); }
  /* Out of whatever is on, and into the waiting room: from the menu, in the middle of an event or a cup. The scoreboard would take somebody it knows straight back in, so this phone comes to the door under a new name of its own, and signs the
     old one out. What is on goes on without it, and it waits for the next one */
  function toRoom() {
    if (alone) { backOut(); return; }
    if (cup.end) { cup.end.out(); return; } if (mode === 'done' && !race.cup || mode === 'air' && air && air.out && !theCup()) { again(); return; } var last = race && race.over && !race.told && !race.cut ? report() : null; if (race && race.done) pay();
    KIT.fade(function () { var old = me; close(); me = ''; badge(); gone = old; if (last) queue.push(last); queue.push({ room: 'leave', id: old }); mode = 'joining'; room = []; lost = 0; open(); view.clear(); paint(); pull(); }, joining);
  }
  function again() { if (race && race.over && !race.told && !race.cut) queue.push(report()); if (race && race.done) pay(); KIT.fade(function () { land(); Hold.clear(); open(); var old = me; badge(); if (old !== me) queue.push({ room: 'leave', id: old }); race = null; ask = null; room = []; crew = []; group = null; mode = 'joining'; view.clear(); keep(); paint(); pull(); }, joining); }
  function awake() { if (navigator.wakeLock && navigator.wakeLock.request && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(function (l) { lock = l; }, function () { /* the phone said no */ }); }

  /* ---------- Aerials and Diving: another kind of event, all in its own files (aerials*.js, diving*.js). It keeps its own time and makes its own calls until it is over ---------- */
  // Outside a cup the screen goes to the game's plain colour and stays so until the event is there, however slow the connection: under the waiting picture lies the river from above, and it must not show through
  var BLANK = 300; function fly(d) {
    var q = d.cup, S = q && q.sprint, one = !q && d.opt, sheets = {}, spared = [], lift, left = false; race = null; Options.close(); if (!q) KIT.coats(d.opt && d.opt.p);
    // The questions of a round, as things stand. On its own the event is a cup of one, with one choice from beginning to end; without Options it finds its questions itself, as it always did
    var mine_ = asks(me).lv, kit_ = Object.assign({}, KIT, { tune: function (lv, r, k) { return KIT.tune(lv, r, k, mine_); } }, q || one ? { remember: Mix.remember } : null), round = q || one ? function (r) {
      var k = Mix.count() + '|' + Glasses.count() + JSON.stringify(q && optsOf(q)); if (!sheets.S || sheets.k !== k) sheets = { k: k, S: q ? sheet(q, d.pool)[q.i] : Mix.sheet({ at: d.startAt, no: d.id, seq: [d.world], sprint: { rounds: AerialRules.ROUNDS, asked: Aerials.SPORTS[d.world].rules.ASKED } }, d.pool, { aerials: SHOWS.aerials.season, diving: SHOWS.diving.season, basketball: SHOWS.basketball.season }, function () { return one; })[0] }, Mix.first([].concat.apply([], sheets.S)); var ask = Aerials.SPORTS[d.world].rules.asks; return ask ? sheets.S[r].slice(0, ask(r)) : sheets.S[r]; } : null; ask = null; if (!q) { mode = 'air'; keep(); lift = KIT.dark(); after(4000, function () { if (mode === 'air' && air && !air.event) $('fade').classList.add('held'); }); after(BLANK * K, function () { if (mode === 'air') paint(); }); } var blank = performance.now() + BLANK, end = q ? function () { if (air) { air.out = true; pull(); } } : function () { if (left) return; left = true; past = { id: d.id, at: clock() }; if (air && air.room.last_) air.room.last_(); again(); }, n = d.pool ? d.pool[KIT.at()] : 0, all = KIT.bank(), Wire = Aerials.SPORTS[d.world].room || AerialRoom;
    if (round) round(0);        // so that its paintings are fetched first, while everybody is still on the way there
    var pause = !!q || !!d.hold, spare = round && function (r, j, was) { var c = q || { at: d.startAt, no: d.id, sprint: { asked: Aerials.SPORTS[d.world].rules.ASKED } }, had = q ? Object.assign(kept(q, d.pool), Mix.asked(q.at)) : {}, A = q ? inRound(optsOf(q)) : null; [].concat.apply([], sheets.S).concat(spared).forEach(function (y) { had[y.id] = 1; }); var x = Mix.other(c, d.pool, SHOWS[d.world].season, q ? q.i : 0, r, j, had, q ? A && A(q.i, r) : one, was); if (!x || !Mix.has(x)) return was; spared.push(x); Mix.remember([x.id], q && q.at); return x; };
    air = { from: d.from, room: new Wire({ url: ROOM, group: KIT.group(), solo: alone, me: me, id: d.id, startAt: d.startAt, people: d.from, seed: q ? seeds(q, q.i) : '', rounds: S && (S.each && S.each[d.world] || S.rounds), asked: S && S.asked, secs: S && S.secs, more: round && function (r) { return Glasses.more(round(r)); }, hold: pause ? Hold : null, hidden: function () { return document.visibilityState === 'hidden'; }, out: end, ready: function (w) {
      var trip = cup.trip, like, zero, here = air, self = this; if (trip && trip.on && !trip.over) { trip.word = function () { if (air === here) self.ready(w); }; return; } if (trip && trip.ride) { like = trip.ride.v; zero = performance.now() / 1000 - trip.ride.t; }        // the van is still on its way: the event opens in the picture in which the ride ends
      if (!q && performance.now() < blank) { var mine = air, o = this; after((blank - performance.now() + 5) * K, function () { if (air === mine) o.ready(w); }); return; }
      if (q) { mode = 'air'; keep(); paint(); }        // until then the picture of the moment stays, and the event comes up over it
      air.event = Aerials.open({ sport: d.world, root: root, kit: kit_, deal: round, still: pause ? Hold.stopped : null, pause: pause, skip: function (r) { skipped(d.id, r); }, other: q ? function (r, j) { var had = Object.assign(kept(q, d.pool), Mix.asked(q.at)), A = inRound(optsOf(q)), x = Mix.other(q, d.pool, SHOWS[d.world].season, q.i, r, j, had, A && A(q.i, r), (round(r) || [])[j]); if (x) Mix.remember([x.id], q.at); return x; } : spare && function (r, j) { return spare(r, j, (round(r) || [])[j]); }, spare: spare, bank: n ? all.slice(0, n) : all, season: SHOWS[d.world].season, cup: !!q, hour: q ? sky : undefined, like: like, zero: zero, ev: w.ev, me: me, now: function () { return w.now(); }, send: function (k, r, v, rest) { w.send(k, r, v, rest); }, done: end, next: alone ? 'Play again' : 'Back to the waiting room', leave: quit, tips: d.tips && !Howto.knows(d.world), cupTip: q && cupTip(q) }); if (pause && Hold.see().held) air.event.held(true); if (!q) KIT.drawn(lift); if (trip) parked(); } }) };
  }
  // an event on its own that can be paused, at this moment: until it is over, or this phone has crossed the line
  function mayHold() { var w; return !theCup() && !!Hold.see().cup && (mode === 'race' && !!race && !race.cut || mode === 'air' && !!air && !!air.event && !air.out && !!(w = air.event.where()) && w.phase !== 'medals'); }
  function wayOut() { var c = theCup(), b = $('tgx'), k = c && mode !== 'podium' || mayHold() ? 'x' : 'bars'; if (b.dataset.sign === k) return; b.dataset.sign = k; b.classList.toggle('bars', k === 'bars'); b.innerHTML = k === 'x' ? '&times;' : Hold.bars; b.setAttribute('aria-label', k === 'x' ? 'Leave' : 'Menu'); }        // where it can be paused, the pause has a sign of its own (hold.js), beside the cross; anywhere else this is it: the way out
  function quit() { var c = mode === 'air' || mode === 'cup' || mode === 'podium' ? cup.d && cup.d.cup : race && race.cup, box = $('tgquit'), t = c ? 'Leave the cup?' : mode === 'air' ? 'Leave the game?' : 'Leave the race?'; box.querySelector('p').textContent = t; box.firstChild.setAttribute('aria-label', t); $('tgstay').textContent = c || mode === 'done' ? 'Stay' : mode === 'air' ? 'Keep playing' : 'Keep racing'; box.hidden = false; }
  function land() { Howto.clear(); if (cup.trip) parked(); if (cup.end) { cup.end.close(); cup.end = null; } if (!air) return; air.room.close(); if (air.event) air.event.close(); air = null; Hold.show(); }        // the pause sign was in the event's header, and comes back out at once

  /* ---------- the race ---------- */
  function begin(d) {
    if (!d.cup) { if (d.hold) Hold.hear(d.hold); else Hold.clear(); }
    if (SHOWS[d.world]) return fly(d);
    Options.close(); race = { id: d.id, world: d.world, startAt: d.startAt, limit: d.limit || LIMIT, tips: d.tips || 0, cup: d.cup, shut: d.cup && d.cup.shut, same: !!d.same, opt: d.cup ? null : d.opt || null, pool: d.pool || null, off: off, lanes: (d.cup ? d.from : d.players).map(function (p) { return { id: p.id, n: p.n }; }), ev: [], sh: [], done: 0, used: [], cut: false }; setup(); question.first = false; mode = 'race'; tip.till = 0; news(d); keep(); paint();
  }
  function setup() { window.__od.tab = 'together';
    if (!race.sh) race.sh = []; if (range) range.on = false; world = race.world; sky = race.cup ? Cup.hour(world, race.cup.i, race.cup.seq.length) : race.id % 3; race.course = race.cup ? Cup.course(world) : world; race.metres = Pace.WORLDS[race.course].metres; race.V = race.metres / Pace.WORLDS[race.course].limit;
    race.boats = race.lanes.map(function (l, i) { return fresh({ id: l.id, name: l.n, lane: i, own: l.id === me, ev: l.id === me ? race.ev : [], sh: l.id === me ? race.sh : [], shown: 0, err: 0, left: false, away: false }); });
    race.me = race.boats.filter(function (b) { return b.own; })[0]; race.kept = race.cup ? kept(race.cup, race.pool) : {}; if (!race.cup) KIT.coats(race.opt && race.opt.p); view.clear(); cam = 0;
  }
  function fresh(b) { b.plan = Pace.plan(race.course, b.ev, b.sh); b.F = Pace.finish(b.plan); return b; }
  function pos(b, t) { if (t < b.F) return Pace.at(b.plan, t); var v = Pace.speed(b.plan, b.F); return race.metres + GLIDE * (1 - Math.exp(-(t - b.F) * v / GLIDE)); }        // past the line, let it run
  function over(b, t) { return t >= b.F && (duel() || b.F <= limit()); }        // home, and in time
  function until(b, t) { return over(b, t) ? Math.min(t, limit()) : Math.min(t, race.over || limit()); }        // the race stands still for whoever is out there when it ends
  function metresOf(b) { return b.far || Pace.at(b.plan, until(b, T())); }
  function short() { var t = T(); return race.boats.filter(function (b) { return !b.left && (b.own ? !race.done : !b.in && !over(b, t)); }).sort(function (a, b) { return metresOf(b) - metresOf(a); }); }        // they raced and did not get home: the furthest first
  function news(d) {
    var t = T(); race.boats.forEach(function (b) {
      var p = d.players.filter(function (q) { return q.id === b.id; })[0]; if (!p) { if (!b.own) b.left = true; return; } b.left = false; b.away = !b.own && !p.done && d.now - p.seen > AWAY && t > 0; if (p.done) { b.in = true; if (b.own && p.done === race.done) store.set('owed', null); }
      var ev = Array.isArray(p.ev) ? p.ev.map(Number).filter(isFinite) : []; var sh = Array.isArray(p.sh) ? p.sh.map(Number).filter(isFinite) : []; if (b.own ? ev.length <= race.ev.length && sh.length <= race.sh.length : ev.join() === b.ev.join() && sh.join() === b.sh.join()) return;
      if (b.own && (ev.length < race.ev.length || sh.length < race.sh.length)) return; var had = b.plan.seg.length - 1; b.ev = ev; b.sh = sh; if (b.own) { race.ev = ev; race.sh = sh; } fresh(b); b.heard = t; b.big = b.plan.seg.slice(had + 1).some(function (g) { return g.push === 2; }); b.err = b.own ? 0 : b.shown - pos(b, t);        // a late word eases the boat to its true place
    });
  }
  function score(b, t) { return duel() ? t >= b.F ? time(b.F) : Pace.at(b.plan, t) + ' of 20' : null; }
  function closed(t) { return duel() ? t >= Math.min.apply(null, race.boats.map(function (b) { return b.F; })) + 900 : over(race.me, t); }        // the shoot-out ends for everyone when one of them has twenty
  function finished(b, t) { return !!(duel() || b.in || (b.own ? race.done : over(b, t) && t > b.F + 9000)); }
  function order(t) { // everyone still in the race, first to last
    return race.boats.filter(function (b) { return b.own || (!b.left && (!b.away || over(b, t))); }).sort(function (a, b) { var x = over(a, t), y = over(b, t); return x && y ? a.F - b.F : x ? -1 : y ? 1 : b.shown - a.shown || a.sh.length - b.sh.length; });
  }
  function behind() { var top = 0; race.boats.forEach(function (b) { if (!b.own && !b.left && !b.away) top = Math.max(top, Math.min(race.metres, b.shown)); }); return Math.max(0, top - race.me.shown); }

  function nextLevel(i, run, gap, w) { return Pace.level(i, run, gap, CATCH_UP ? TAILWIND[w || world].map(function (m) { return race && race.cup ? m / 2 : m; }) : null); }        // on half a course half the way behind is as far
  /* The same questions for everyone: no dice and nothing about this phone or how its race is going, only the race, the place in the list and the level. So
     everybody on one level meets the same questions in the same order (the answers still sit in different places). A quarter of the questions is favoured
     in turn, so that one race does not repeat the one before. Phones may hold different versions of the collection, so a race keeps to the part they
     all had when it started (race.pool, from Room.js). That works because questions are only ever added at the end; publish.py checks it. */
  function common() { var all = KIT.bank(), n = race.pool ? race.pool[KIT.at()] : 0; return n ? all.slice(0, n) : all; }
  function hash(s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
  /* Where the packs are known, and in every cup, the questions come from them in turn (mix.js), and the levels go as they do in any chase. tries: how often this has come to the end of everything. First what was asked may come again, and only then what the sprints of the cup still have before them */
  function pickMix(tries) {
    var A = inForce(), i = race.used.length - (race.back || 0), run = race.me.plan.seg[race.me.plan.seg.length - 1].run, same = race.same, gap = same ? 0 : behind(), lv = same ? Pace.level(i, 0, 0, null) : nextLevel(i, run, gap), seed = race.id + '|' + race.startAt + '|', c = race.cup, had = Object.assign({}, race.kept, same || !c ? null : Mix.asked(c.at)), topics = {}, answers = {};
    race.used.forEach(function (id) { had[id] = 1; }); race.used.slice(-14).forEach(function (id) { var q = Mix.find(id); if (q) topics[q.topic] = answers[q.a[0]] = 1; });
    var best = Mix.choose({ lists: Mix.lists(race.pool, A && A.p), level: A ? A.l : asks(me).lv, small: !!A, seed: seed, i: i, lv: lv, r: same ? hash(seed + i) : undefined, had: had, topics: topics, answers: answers, season: look(race.world) === 'winter' ? 'W' : 'S', part: c ? Mix.part(c, c.i) : race.id, old: same ? null : Mix.old(), words: true });
    if (!best) { race.used = []; race.back = 0; if (c) Mix.asked(c.at, true); if (tries) race.kept = {}; return pickMix((tries || 0) + 1); } Mix.remember([best.id], c && c.at); race.used.push(best.id); return { q: best, wind: !same && lv < Pace.level(i, run, 0, null), hard: !same && run >= Pace.RUN && best.level === 3, lv: lv, gap: gap };
  }
  function pickSame() {
    bank = common(); var i = race.used.length, seed = race.id + '|' + race.startAt + '|', lv = Pace.level(i, 0, 0, null), want = KIT.tune(lv, hash(seed + i), undefined, asks(me).lv), se = look(race.world) === 'winter' ? 'W' : 'S', by = {}, topics = {}, answers = {}, best = null, bc = Infinity;
    bank.forEach(function (q) { by[q.id] = q; }); race.used.slice(-14).forEach(function (id) { if (by[id]) { topics[by[id].topic] = 1; answers[by[id].a[0]] = 1; } });
    bank.forEach(function (q) { if (race.used.indexOf(q.id) >= 0 || race.kept[q.id]) return; var c = Math.abs(KIT.rank(q) - want) * 60 + (q.season !== se ? 1500 : 0) + (topics[q.topic] ? 90 : 0) + (answers[q.a[0]] ? 70 : 0) + (Math.floor(hash('quarter' + q.id) * 4) === race.id % 4 ? 0 : 50) + hash(seed + q.id); if (c < bc) { bc = c; best = q; } });
    if (!best) { race.used = []; return pickSame(); }
    KIT.remember([best.id]); race.used.push(best.id); return { q: best, wind: false, hard: false, lv: lv, gap: 0 };
  }
  function pick() {
    if (race.cup || race.opt) return pickMix(); if (race.same) return pickSame(); bank = KIT.bank(); var gap = behind(), i = race.used.length, run = race.me.plan.seg[race.me.plan.seg.length - 1].run, lv = nextLevel(i, run, gap), se = look(race.world) === 'winter' ? 'W' : 'S', old = KIT.stale(KIT.seen()), topics = {}, answers = {}, by = {}, want = KIT.tune(lv, undefined, undefined, asks(me).lv), best = null, bc = Infinity;
    bank.forEach(function (q) { by[q.id] = q; }); race.used.slice(-14).forEach(function (id) { if (by[id]) { topics[by[id].topic] = 1; answers[by[id].a[0]] = 1; } });
    KIT.shuffle(bank.slice()).forEach(function (q) { if (race.used.indexOf(q.id) >= 0 || race.kept[q.id]) return; var c = Math.abs(KIT.rank(q) - want) * 60 + (q.season !== se ? 1500 : 0) + (topics[q.topic] ? 90 : 0) + (answers[q.a[0]] ? 70 : 0) + (old[q.id] || 0); if (c < bc) { bc = c; best = q; } });
    if (!best) { race.used = []; return pick(); }                                             // every question asked: begin again
    KIT.remember([best.id]); race.used.push(best.id);
    return { q: best, wind: lv < Pace.level(i, run, 0, null), hard: run >= Pace.RUN && best.level === 3, lv: lv, gap: gap };
  }
  function question(back) {
    if (mode !== 'race' || race.done || !bank.length || duel() || Hold.see().held) return; ask = back || pick(); var q = ask.q, box = $('tgchoices'), opts = KIT.deal(q);
    var words = q.w || q.q, flag = KIT.flag($('tgflag'), q); $('tgq').textContent = words; $('tgtopic').textContent = window.Titles ? Titles.of(q) : ''; $('tgq').className = words.length > 84 ? 'long' : ''; $('tgwind').hidden = !ask.wind; $('tghard').hidden = !ask.hard || ask.wind; box.textContent = ''; box.className = flag || opts.every(function (o) { return o.t.length <= 13; }) ? 'two' : ''; Glasses.fit($('tgq'), q, box);
    opts.forEach(function (o) { var b = el('button', 'choice', o.t); b.type = 'button'; b.onclick = function () { answer(o.ok, b); }; o.b = b; box.append(b); }); ask.opts = opts; ask.open = true; keep(); paint(); $('tgq').focus({ preventScroll: true });
  }
  function answer(ok, b) {
    var t = Math.round(T()); if (!ask || !ask.open || Hold.stopped() || t < 0 || t >= race.me.F || Pace.spot(race.me.plan, t).stand) return; ask.open = false; if (race.ev.length) t = Math.max(t, Math.abs(race.ev[race.ev.length - 1]) + 500); t = Math.max(500, t);
    ask.opts.forEach(function (o) { o.b.classList.add(o.ok ? 'right' : o.b === b ? 'wrong' : 'dim'); o.b.disabled = true; }); race.ev = race.ev.concat(ok ? t : -t); race.me.ev = race.ev; fresh(race.me); if (ask.q.pic && ask.q.pic.kind === 'image') $('tgq').textContent = ask.q.fact; Glasses.tell($('tgq'), ask.q); ask = null; keep(); pull();
    var g = race.me.plan.seg[race.me.plan.seg.length - 1]; if (g.push === 2) say('Surge', g.run === 3 ? 'Three in a row' : g.run + ' in a row'); else if (!ok) say(WORDS[race.world].slip, SLOW); var r = race; after(ok ? HOLD.right : HOLD.wrong, function () { if (race === r && mode === 'race' && !ask) question(); });
  }
  /* ---------- it is paused, or goes on (hold.js) ---------- */
  // What was open is taken back when it goes on, for another like it: a pause is no time to think. Whoever had just answered waits as long as they would have; and that long after their last answer, too, if they had run a little ahead of the others when the word came
  function onward() {
    if (air && air.event) air.event.held(false); if (mode !== 'race') return; if (T() < 0) { question.first = false; if (ask) race.back = (race.back || 0) + 1; ask = null; paint(); return; } if (range && range.on) return;
    var r = race, e = race.ev[race.ev.length - 1], w = e ? Math.abs(e) + (e > 0 ? HOLD.right : HOLD.wrong) - T() : 0; if (ask && ask.open) race.back = (race.back || 0) + 1; ask = null; if (w <= 0) question(); else { $('tgask').classList.add('none'); when(now() + w, function () { $('tgask').classList.remove('none'); if (race === r && mode === 'race' && !ask) question(); }); } pull();
  }
  // This phone had not heard of a pause, and ran on past its beginning, at t by the cup's clock. Nothing it did there happened for anybody else: answers, shots, the finish. It stands where it was at t
  function back_(at) {
    queue = queue.filter(function (b) { return b.room !== 'row'; }); if (cup.d && cup.d.players && at < cup.d.startAt && (air && !(cup.trip && cup.trip.on) || race && race.cup && question.first)) { turn(cup.d); return; }        // it had begun the next sport, and nobody else has
    if (air && air.event) air.event.undo(at); if (!race) return;
    var t = at - race.startAt, n = race.ev.length, end = mode === 'done' && (race.out || race.done > t); race.ev = race.ev.filter(function (v) { return Math.abs(v) <= t; }); race.sh = race.sh.filter(function (v) { return Pace.shot(v).t <= t; });
    race.back = (race.back || 0) + n - race.ev.length + (ask ? 1 : 0); ask = null; race.me.ev = race.ev; race.me.sh = race.sh; fresh(race.me); race.boats.forEach(function (b) { b.shown = b.err = 0; }); if (range) range.on = false; if (t < limit() - 60000) race.last = false; if (race.over > t) race.over = 0;
    if (end) { if (!race.cup) store.set('owed', null); mode = 'race'; race.done = 0; race.out = false; race.me.in = false; results.k = ''; } keep(); paint(); pull();
  }
  // When a pause must not begin: [from, to, what is said while it waits, it is this phone's own]. Not in the last three seconds before a start, and not while somebody jumps: from their first step until they stand
  function busy_(t) {
    var L = [], add = function (at, before) { if (at) L.push([at - before, at + 300, 'Pausing after the start']); }, e = air && air.event, w, ev; if (race) add(race.startAt, 3500); if (!e) return L; w = e.where(); ev = e.ev; add(ev.startAt + AerialRules.pace(1).ready * 1000, 3500); ev.next.forEach(function (n) { add(n, 3500); });
    var own = Aerials.SPORTS[world] && Aerials.SPORTS[world].rules.busy; if (own) { own(ev, w).forEach(function (n) { L.push([n[0], n[1], 'Pausing after this ' + (w.show.kind === 'dunk' ? 'dunk' : 'shot'), n[2] === me]); }); return L; }
    if (w && w.show) w.show.slots.forEach(function (s) { var g = ev.go[w.r] + s.from * 1000; L.push([g, ev.go[w.r] + (s.from + s.rest) * 1000, 'Pausing after this ' + (world === 'diving' ? 'dive' : 'jump'), s.p.id === me]); }); return L;
  }
  Hold.open({ self: function () { return alone; }, news: learn, asked: function () { return optsOf(theCup()); }, what: function () { return theCup() ? 'cup' : race ? 'race' : 'game'; }, alone: function () { var c = theCup(); return (c ? c.who : race ? race.lanes : air && air.from || []).length < 2; }, options: openOptions, room: toRoom, changed: function (t) { var L = optsOf(theCup()), e = L && L.length > 1 && L[L.length - 1], c = theCup(), x = e && c.table.filter(function (p) { return p[0] === e.by; })[0]; return e && Math.abs(e.t - t) < 5 ? (e.by === me ? 'You' : x && x[1] || 'Somebody') + ' changed the questions' : ''; },
    post: function (b) { return post(b); }, me: function () { return me; }, real: real, no: busy_, facts: function () { var e = air && air.event, w = e && e.where(); return w ? [w.r, Object.keys(e.ev.again[w.r]).length] : undefined; }, name: function (id) { var c = theCup(), y = !c && (race ? race.lanes : air && air.from || []).filter(function (p) { return p.id === id; })[0]; if (y) return y.n; var x = c && c.table.filter(function (p) { return p[0] === id; })[0]; return x && x[1]; },
    on: function () { var c = theCup(); if (!c) return $('tgquit').hidden && mayHold(); return !!c && !!c.can && !(cup.d && cup.d.cup.over) && (mode === 'race' || mode === 'done' || mode === 'cup' || mode === 'air') && $('tgquit').hidden; },
    told: function () { return !!(air && air.room.holding); }, home: function () { return air && air.event && root.querySelector('.aerials .snd'); },
    stop: function () { if (air && air.event) air.event.held(true); keep(); }, go: function () { onward(); }, leave: leave, back: back_, cover: function (v) { root.inert = v; if (v) root.dataset.held = 1; else delete root.dataset.held; } });
  /* ---------- the shooting range ---------- */
  function shoot(at, t) {
    var P = Scene.SKIES.winter[sky], s = race.me.plan.stops[at.stop]; if (!range) range = new Range2($('rgview'), { reduced: KIT.reduced, now: T, fire: fired, sound: function (k) { if (window.__music && window.__music.play) window.__music.play(k); } });
    if (range.on && range.stop === at.stop) return; if (!race.dial || race.dial.stop !== at.stop) race.dial = { stop: at.stop, wind: 0, far: 50, step: 0 };
    range.start({ stop: at.stop, P: P, seed: Math.floor(race.startAt / 1000), at: s.t * 1000, fit: duel() ? 0.8 : Pace.speed(race.me.plan, s.t * 1000 - 5) * 1000 / race.me.plan.V, shots: s.shots, dial: race.dial }); keep(); paint(); size();
  }
  function fired(code) {
    race.sh = race.sh.concat(code); race.me.sh = race.sh; fresh(race.me); keep(); pull(); }
  function away(s) { say(s.miss ? s.miss + (s.miss > 1 ? ' penalty loops' : ' penalty loop') : s.near > 0.6 ? 'Flying start' : 'All five', s.miss ? 'A long streak wins it back' : s.near >= 0.4 ? 'Close shots, fast exit' : 'No penalty loops'); }
  function dials() {
    var d = range.dial, txt = d.wind ? (d.wind < 0 ? '\u2190 ' : '') + Math.abs(d.wind) + (d.wind > 0 ? ' \u2192' : '') : 'None', put = function (id, v) { var e = $(id); if (e.textContent !== v) e.textContent = v; }, ph = range.phase, n = range.shots.length, five = $('rgfive');
    put('rgwind', txt); put('rgfar', d.far + '\u00a0m'); $('rgwk').style.transform = 'rotate(' + d.wind * 30 + 'deg)'; $('rgfk').style.transform = 'rotate(' + (d.far - 50) * 4 + 'deg)'; put('rgsay', range.words); put('rgheart', String(Math.round(84 + 96 * range.heart()))); put('rgstop', range.stop % 2 ? 'Standing' : 'Lying down');
    put('rgfire', ph === 'wind' ? 'Set the wind' : ph === 'far' ? 'Set the distance' : ph === 'aim' ? 'Fire' : ph === 'shot' ? 'Reloading' : duel() ? 'Next five' : 'Skis on'); $('rgfire').className = 'primary ' + ph; $('rgw').hidden = d.step !== 0; $('rgd').hidden = d.step !== 1; $('rgaim').hidden = d.step < 2;
    var br = $('rgbreath'); put('rgbt', range.breath === 'held' ? 'Holding' : range.breath === 'spent' ? 'Breathing' : 'Hold breath'); br.className = range.breath; $('rgair').style.transform = 'scaleX(' + range.air.toFixed(3) + ')'; var key = range.shots.map(function (s) { return s.hit ? 1 : 0; }).join(''); if (five.dataset.k !== key) { five.dataset.k = key; five.textContent = ''; for (var i = 0; i < 5; i++) five.append(el('i', range.shots[i] ? range.shots[i].hit ? 'hit' : 'miss' : '')); five.setAttribute('aria-label', key.replace(/0/g, '').length + ' hit of ' + key.length); }
  }
  function finish() {
    var top = order(T())[0]; race.done = isFinite(race.me.F) ? race.me.F : Math.max(1, Math.round(T())); race.me.in = true; owe(); if (race.cut) pay(); ask = null; mode = 'done'; calm = performance.now() + 1000; keep(); queue.push(report()); pull(); paint(); if (duel()) say(top.own ? 'All twenty' : top.name + ' wins', score(race.me, T())); else say(race.boats.length > 1 ? nth(order(T()).indexOf(race.me) + 1) : 'Finished', time(race.done));
  }
  function timeUp() { ask = null; mode = 'done'; calm = performance.now() + 1000; race.out = true; keep(); paint(); }

  /* ---------- words on the screen ---------- */
  function say(big, small) { if (view) view.hush = view.t + 1.8; var c = $('tgcall'); c.textContent = big; if (small) c.append(el('small', '', small)); c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }
  function dot(lane, own) { var i = el('i', 'dot'); var p = at_(); i.style.background = p.show ? Aerials.COLOURS[lane] : Above.vest(p.world, p.sky, lane, own); return i; }
  function sign(lv) { return el('i', 'lv lv' + lv); }       // the signs of a Canadian ski hill: green circle, blue square, black diamond
  function rec() { return race.cup ? { rec: 'Gold-medal pace', off: 'off gold-medal pace' } : WORDS[race.world]; }        // nobody holds a record over half a course
  // While somebody chooses an event the ground is the plain night of Options and of the pause (options.css), at every hour and season
  function dress() { var p = at_(), s = still && !race && !cup.trip ? { ink: 'light', panel: 'var(--night)', sky: 'var(--night)', veil: 'rgba(24, 40, 66, .9)' } : (cup.trip ? p.show : !race && !still) && Waiting.skin(p.world, p.sky) || Above.skin(look(p.world), p.sky); root.className = s.ink + (soon() ? cup.said ? ' between named' : ' between' : ''); root.style.setProperty('--panel', s.panel); if (s.sky) root.style.setProperty('--sky', s.sky); root.style.setProperty('--veil', s.veil); }
  function paint() {
    if (mode === 'off') return; wayOut(); $('tgopts').hidden = true; if (mode === 'air' || mode === 'podium') { $('tglobby').hidden = $('tgwait').hidden = $('tgcup').hidden = true; if (cup.d) $('tgout').hidden = $('tghead').hidden = $('tgwho').hidden = true; return; } var next = soon(); dress(); $('tgcup').hidden = !next; var lobby = mode === 'lobby' || mode === 'joining' && !race, t = T();
    $('tglobby').hidden = !lobby; $('tgwait').hidden = mode !== 'wait' && mode !== 'full'; var gun = mode === 'race' && !!range && range.on; $('tgrange').hidden = !gun; $('tgask').hidden = mode !== 'race' || gun || next; $('tgdone').hidden = mode !== 'done'; $('tghud').hidden = next || mode !== 'race' && mode !== 'done'; $('tghead').hidden = !$('tghud').hidden; $('tgout').hidden = mode !== 'race' && mode !== 'done' && mode !== 'cup';
    var in_ = false, n = $('tgnote'); $('finding').textContent = alone ? lost > 1 ? 'No connection. Trying again.' : 'Getting ready\u2026' : lost > 1 ? 'No connection to the waiting room. Trying again.' : 'Finding the waiting room…'; $('tgroom').textContent = $('heldroom').textContent = alone ? 'Choose another game' : 'Exit to waiting room'; n.hidden = lost < 2; if (lost > 1) n.textContent = race ? 'No connection. Keep going: the others are shown as last heard.' : 'No connection to the waiting room. Trying again.'; else if (race && race.cut && mode === 'race') { n.hidden = false; n.textContent = 'The others have gone on. Your finish still counts.'; }
    if (lobby) {
      var here = room.filter(function (p) { return p.id !== gone && now() - p.seen < 21000; }), newest = Math.max.apply(null, here.map(function (p) { return mark(p.id); })), late = here.filter(function (p) { return mark(p.id) < newest; }).map(function (p) { return p.id === me ? 'you' : p.n; }), in_ = room.some(function (p) { return p.id === me; }); $('tgcount').textContent = !in_ ? 'Finding the waiting room\u2026' : still || room.length === 1 && !plan ? '' : room.length + ' of 8 at the start';        // when the line under the title says it, it is not said twice
     
      root.querySelectorAll('[data-world]').forEach(function (b) { b.setAttribute('aria-pressed', !still && !plan && b.dataset.world === world); b.disabled = !in_ || !!SHOWS[b.dataset.world] && !!late.length || b.dataset.world === 'shoot' && room.some(function (p) { return mark(p.id) < 320; }); }); root.querySelectorAll('[data-cup]').forEach(function (b) { b.setAttribute('aria-pressed', !still && b.dataset.cup === plan); b.disabled = !in_ || !!late.length; }); var old = room.filter(function (p) { return p.id.indexOf(RULES); }).map(function (p) { return p.n; }); if (old.length && lost < 2) { n.hidden = false; n.textContent = old.join(' and ') + (old.length > 1 ? ' need' : ' needs') + ' to refresh the page to get the new race.'; } else if (late.length && lost < 2) { n.hidden = false; n.textContent = 'For aerials, diving, basketball and the cups, ' + late.join(' and ') + (late.length > 1 || late[0] === 'you' ? ' need' : ' needs') + ' to refresh the page.'; } else if (in_ && lost < 2 && !group) { var no = here.filter(function (p) { return !p.o && p.id !== me; }).map(function (p) { return p.n; }); if (no.length) { n.hidden = false; n.textContent = 'For Options, ' + no.join(' and ') + (no.length > 1 ? ' need' : ' needs') + ' to refresh the page.'; } }
      // somebody's phone has not got the packs that were chosen. Said only when it lasts, for everybody's takes a moment
      var few = group && group.p.some(function (k) { return !KIT.subject(k); }) ? here.filter(function (p) { return p.few; }).sort(function (a, b) { return (b.id === me) - (a.id === me); }).map(function (p) { return p.id === me ? 'Your phone' : p.n; }) : []; paint.few = few.length ? paint.few || now() : 0; if (few.length && n.hidden && now() - paint.few > 4000) { n.hidden = false; n.textContent = few.join(' and ') + (few.length > 1 ? ' are' : ' is') + ' still getting the question packs.'; }
      var early = room.filter(function (p) { return p.lv === undefined; }).map(function (p) { return p.n; }), races = world !== 'shoot' && !SHOWS[world], go = $('tgstart'), first = room.length === 1 ? 'You are the first one here' : room.length + ' of 8 at the start'; $('tgopts').hidden = !in_ || !group || world === 'shoot' && !still && !plan;        // Target Practice asks nothing
      $('tglobby').className = !in_ ? 'finding' : still ? 'sheet' : ''; $('tgsame').hidden = !in_ || still || alone || !races || !!early.length; $('tgsame').textContent = 'Same questions: ' + (same ? 'on' : 'off');
      if (!in_ || still) show.at = ''; else if (show.at !== (plan || world)) { show(show.at); show.at = plan || world; }        // whoever chose it
      lanes.line = !in_ ? '' : plan && !still ? Cup.LEVELS[plan][1] : still || room.length === 1 && !alone ? first : EVENT[world][1];
      go.disabled = !in_ || old.length > 0; go.className = room.length < 2 && !alone ? 'early' : ''; go.textContent = room.length < 2 && !alone ? 'Start alone, for practice' : 'Start';        // Ian, 31 December: one word, for a race, an event or a cup
    } else $('tgcount').textContent = lanes.line = '';
    $('tgname').textContent = lobby && !in_ ? '' : lobby && still ? 'Choose an Event' : lobby && plan ? Cup.LEVELS[plan][0] : EVENT[world][0];
    if (next) { var W = Cup.words(world, (race ? race.cup : cup.d.cup).sprint); $('tgname').textContent = W.name; lanes.line = W.type + '\n' + W.twist; }
    if (mode === 'wait') { var left = room.filter(function (p) { return !p.done; }).length; $('tgwaith').textContent = SHOWS[world] ? EVENT[world][0] + ' is under way' : 'A race is under way'; $('tgwaitp').textContent = (room.length ? room.map(function (p) { return p.n; }).join(', ').replace(/, ([^,]*)$/, ' and $1') + (room.length > 1 ? ' are' : ' is') + ' out ' + (world === 'diving' ? 'at' : 'on') + ' the ' + (world === 'summer' ? 'water' : world === 'shoot' ? 'range' : SHOWS[world] ? SHOWS[world].at : 'trail') + (left < room.length && left ? ', with ' + left + ' still to finish' : '') + '. ' : '') + 'Stay on this page and you will be let in when it ends.'; if (cup.d) { var C = cup.d.cup; $('tgwaith').textContent = 'The ' + C.n + ' is under way'; $('tgwaitp').textContent = EVENT[world][0] + ' is on, sport ' + (C.i + 1) + ' of ' + C.seq.length + '. ' + (C.who.indexOf(me) >= 0 ? 'Stay on this page: you are in again at the next one.' : 'Stay on this page and you will be let in when the cup ends.'); } }
    if (mode === 'full') { $('tgwaith').textContent = 'All eight lanes are taken'; $('tgwaitp').textContent = 'Stay on this page: you will be let in as soon as a lane opens.'; }
    if (mode === 'done') results(t); size();
  }
  function results(t) {
    var list = order(t), at = list.indexOf(race.me), rest = list.filter(function (b) { return !finished(b, t); }), all = !rest.length || t > limit() || race.cut, solo = race.boats.length === 1, out = [], many = list.length, right = duel() ? Pace.at(race.me.plan, 1e12) : race.ev.filter(function (v) { return v > 0; }).length, md = $('tgmedal'), kind = race.out || solo ? null : ['gold', 'silver', 'bronze'][at];
    if (all && !race.over) { race.over = Math.min(t, limit()); pull(); } else if (!all) race.over = race.told = 0;
    if (all && !duel()) { out = short(); list = list.filter(function (b) { return out.indexOf(b) < 0; }); many = list.length + out.length; }        // the steps and the places are for those who came home
    $('tgdone').className = race.cup ? 'incup' : ''; var key = [race.id, at, all, out.map(function (b) { return b.id; }).join(), list.map(function (b) { return b.id + finished(b, t) + (finished(b, t) ? 0 : Math.floor(b.shown / 10)) + score(b, t); }).join(), race.out].join('|'); if (results.k === key) return; results.k = key;
    md.className = 'medal ' + (kind || 'none'); md.textContent = ''; if (kind) md.append(KIT.leaf()); else md.textContent = race.out || solo ? right : nth(at + 1); $('tgtime').textContent = duel() ? score(race.me, t) : race.out ? metres(metresOf(race.me)) : time(race.done);
    $('tgsum').textContent = (race.out ? 'Time ran out ' + metres(race.metres - Math.floor(metresOf(race.me))) + ' from the line. ' : solo ? '' : nth(at + 1) + ' of ' + many + (all ? '. ' : ' so far. ')) + right + ' of ' + race.ev.length + ' right' + (race.world === 'biathlon' ? ', ' + race.sh.filter(function (x) { return Pace.shot(x).hit; }).length + ' of ' + 5 * race.me.plan.stops.length + ' targets' : '') + (race.out ? '.' : ', ' + time(race.done - Pace.WORLDS[race.course].limit * 1000) + ' ' + rec().off + '.');
    if (duel()) $('tgsum').textContent = (solo ? '' : nth(at + 1) + ' of ' + list.length + '. ') + right + ' hits from ' + race.sh.length + ' shots.';
    var pod = $('tgpod'), ol = $('tgrows'); pod.textContent = ''; ol.textContent = ''; pod.hidden = !all || !list.length || many < 2 || !!race.cup; var on = pod.hidden ? 0 : 3;
    if (on) [1, 0, 2].forEach(function (i) { var b = list[i], d = el('div', 'step p' + (i + 1) + (b ? '' : ' empty') + (b && b.own ? ' mine' : '')); d.append(el('div', 'pn', b ? b.name : ''), el('div', 'ps', b ? score(b, t) || (over(b, t) ? time(b.F) : metres(b.shown)) : ''), el('div', 'bl ' + (b ? ['gold', 'silver', 'bronze'][i] : ''), i + 1)); pod.append(d); });
    if (!solo) list.slice(on).forEach(function (b, i) { var li = el('li', b.own ? 'mine' : ''), f = finished(b, t); li.append(el('span', '', i + on + 1), dot(b.lane, b.own), el('span', 'nm', b.name), el('span', 'tm' + (f ? '' : ' still'), score(b, t) || (f ? time(b.F) : metres(b.shown)))); ol.append(li); });
    if (!solo) out.forEach(function (b) { var li = el('li', b.own ? 'mine' : ''); li.append(el('span'), dot(b.lane, b.own), el('span', 'nm', b.name), el('span', 'tm still', metres(metresOf(b)))); ol.append(li); });
    ol.hidden = !ol.children.length; var go = $('tgagain'); go.disabled = !all; go.textContent = all ? alone ? 'Race again' : 'Race together again' : 'Waiting for ' + (rest.length === 1 ? rest[0].name : rest.length + ' others');
  }
  function size() { var p = $('tgpanel').getBoundingClientRect(), lob = $('tghud').hidden, h = $(lob ? 'tghead' : 'tghud').getBoundingClientRect(); size.y0 = Math.round(h.bottom + (lob ? 6 : 24)); size.y1 = Math.round(p.top); size.line = h.bottom + 9; }

  /* ---------- every frame ---------- */
  function loop(ms) {
    if (Hold.stopped() && mode !== 'off' && mode !== 'air' && (loop.rest = (loop.rest || 0) + 1) > 3) { last = ms; requestAnimationFrame(loop); return; } if (!Hold.stopped()) loop.rest = 0; if (mode === 'off' || mode === 'air' || mode === 'podium') { open.on = false; if (mode === 'air') after((cup.d ? 900 : BLANK) * K, function () { if (!open.on) Waiting.rest(); }); else Waiting.rest(); return; } requestAnimationFrame(loop); var dt = Math.min(0.25, Math.max(0, (ms - last) / 1000)), t = T(), m = race && race.me, st; last = ms;
    if (cup.trip && riding()) return; if (soon() && !cup.said && !cup.trip && (now() - cup.at > cup.ends + 150 || !(race ? race.cup : cup.d.cup).legs.length)) { cup.said = true; paint(); }        // first the points, then the name of what comes
    if (mode === 'cup' && !air && now() > cup.d.startAt - (cup.d.tips || 0) - 1200) fly(cup.d);
    if (race) {
      race.boats.forEach(function (b) { var d = b.far || pos(b, until(b, t)); b.err *= Math.exp(-dt * K / 0.7); b.shown = b.own || duel() ? d : Math.max(b.shown, d + (Math.abs(b.err) < 0.05 ? 0 : b.err)); });
      if (mode === 'race') { if (t >= 0 && !question.first && bank.length) { question.first = true; if (t < 2000) say('Go', ''); question(); } var at = Pace.spot(m.plan, t); if (closed(t)) finish(); else if (t > limit()) timeUp(); else if (t > limit() - 60000 && !race.last) { race.last = true; say('One minute left', ''); }
        if (mode === 'race' && at.stand) { shoot(at, t); range.frame(dt * K); dials(); } else if (range && range.on) { range.on = false; if (mode === 'race' && !duel()) { calm = performance.now() + 350; away(m.plan.stops[range.stop]); if (ask && ask.open) question(ask); } paint(); size(); } }
      if (mode === 'done' && ms - (loop.p || 0) > 500) { loop.p = ms; paint(); }
    }
    count(race ? t : 1e9); if (KIT.reduced && loop.st) lanes(loop.st); if (KIT.reduced && ms - drawn < 1000 && loop.m === mode + world + !!cup.trip) return; drawn = ms; loop.m = mode + world + !!cup.trip;
    if (cup.trip) {        // the points are told where the last sport was: a chase at its finish, a sprint at its own waiting place
      var P0 = at_(), W1 = Pace.WORLDS[P0.show ? look(P0.world) : Cup.course(P0.world)]; cam = P0.show ? 0 : W1.metres; st = { cam: cam, gates: W1.gates, metres: W1.metres, idle: true, record: null, boats: cup.d.from.map(function (p, i) { return { id: p.id, lane: i, name: p.n, own: p.id === me, main: P0.show ? Aerials.COLOURS[i] : null, d: cam, v: 0, slowed: 0, note: '', since: 1e9, push: 0, run: 0, right: 0 }; }) };
    } else if (race) {
      var watch = null; if (mode === 'done') order(t).forEach(function (b) { if (!watch && !over(b, t)) watch = b; }); var aim = mode === 'race' || race.out || t < m.F + 5000 ? m.shown : watch ? watch.shown : race.metres + GLIDE; if (mode === 'race' || KIT.reduced) cam = aim; else cam += (aim - cam) * (1 - Math.exp(-dt * K * 1.5));
      var place = order(t), my = Math.min(race.metres, m.shown); st = { cam: cam, metres: race.metres, idle: t < 0, gates: Pace.WORLDS[race.course].gates, record: t > 0 ? Math.min(race.metres, Pace.line(race.course, t)) : null, recordName: rec().rec, boats: race.boats.filter(function (b) { return !b.left; }).map(function (b) {
        var in_ = over(b, t), v = in_ ? Pace.speed(b.plan, b.F) * Math.exp(-(t - b.F) * Pace.speed(b.plan, b.F) / GLIDE) : Pace.speed(b.plan, t), now_ = Pace.state(b.plan, t), since = b.own || !b.heard ? now_.since : Math.min(now_.since, Math.max(0, (t - b.heard) / 1000)), push = !b.own && b.big && now_.push > 0 ? 2 : now_.push, wrong = push < 0 && since < 1.5 ? 1 - since / 1.5 : 0, sp = Pace.spot(b.plan, until(b, t)), stop = b.plan.stops[sp.stop], shot = sp.stand && sp.shots ? stop.shots[sp.shots - 1] : null; if (sp.stand) { push = 0; since = 99; } else if (sp.loops && push === 2) push = 1;        // a rival's push is seen when it is heard of
        var gap = Math.round(Math.min(race.metres, b.shown) - my), note = t < 0 ? '' : in_ ? time(b.F) : b.away ? 'away' : mode === 'done' ? metres(b.shown) : b.own ? Math.round(v * 3600) + '\u00a0km/h' : gap ? (gap > 0 ? '+' : '\u2212') + Math.abs(gap) + '\u00a0m' : 'level'; if (t > 0 && !in_ && !b.away && mode !== 'done') { if (sp.stand) note = 'shooting'; else if (sp.loops) note = 'loop ' + Math.min(sp.loops, Math.floor(sp.loop) + 1) + ' of ' + sp.loops; }
        return { id: b.id, lane: b.lane, name: b.name, own: b.own, d: b.shown, v: v * 1000 / race.V, slowed: in_ ? 0 : Math.min(1, wrong * 1.6), away: b.away, over: in_ && t > b.F + 3500, note: note, since: since, push: t < 0 ? 0 : push, run: now_.run, right: now_.right, aiming: !!sp.stand && !in_, flash: shot ? (t - shot.t) / 1000 : 9, loop: in_ ? 0 : sp.loop, loops: in_ ? 0 : sp.loops, range: b.plan.stops.map(function (s) { return s.shots.filter(function (q) { return q.t <= t; }).map(function (q) { return q.hit; }); }) }; }) };
      $('tgplace').textContent = t < 0 ? 'Ready' : race.out ? 'Time\'s up' : race.boats.length > 1 ? nth(place.indexOf(m) + 1) + ' of ' + place.length : alone ? '' : 'Practice'; $('tgclock').textContent = time(Math.max(0, race.done || Math.min(t, limit()))); var me_ = Pace.spot(m.plan, Math.max(0, Math.min(t, limit()))); $('tgm').textContent = t > 0 && mode === 'race' && me_.loops ? 'Loop ' + Math.min(me_.loops, Math.floor(me_.loop) + 1) + ' of ' + me_.loops : duel() ? m.shown + ' of 20' : metres(my);
    } else if (world === 'shoot' && !still) { cam = 1000; st = { cam: 1000, gates: [1000], metres: 3000, idle: true, record: null, boats: mode === 'lobby' ? room.map(function (p, i) { return { id: p.id, lane: i, name: p.n, own: p.id === me, d: 1000, v: 0, slowed: 0, note: '', since: 1e9, push: 0, run: 0, right: 0 }; }) : [] };
    } else { var W0 = Pace.WORLDS[look(world)]; cam = still ? 625 : 0; st = { cam: cam, open: still, gates: W0.gates, metres: W0.metres, idle: true, record: null, boats: mode === 'cup' || mode === 'lobby' && !still ? (mode === 'cup' ? cup.d.from : room).map(function (p, i) { return { id: p.id, lane: i, name: p.n, own: p.id === me, main: SHOWS[world] ? Aerials.COLOURS[i] : null, d: 0, v: 0, slowed: 0, note: '', since: 1e9, push: 0, run: 0, right: 0 }; }) : [] }; }
    var tally = null; if (duel()) {        // everyone stays at the range; the strip at the top counts targets
      tally = { metres: 20, record: null, boats: st.boats.map(function (b) { return Object.assign({}, b, { d: Math.min(20, b.d) }); }) }; st.cam = 1000; st.metres = 3000; st.gates = [1000]; st.record = null;
      st.boats.forEach(function (b) { var f = race.boats.filter(function (o) { return o.id === b.id; })[0], sp = Pace.spot(f.plan, t); b.note = t < 0 ? '' : b.away ? 'away' : sp.d + ' of 20'; b.right = b.d; b.d = 1000; b.over = false; b.aiming = true; b.range = [f.plan.stops[sp.stop].shots.filter(function (q) { return q.t <= t; }).map(function (q) { return q.hit; })]; });
    }
    st.y0 = size.y0; st.y1 = size.y1; var p1 = at_(); st.still = KIT.reduced; st.sky = p1.sky; if ((mode === 'lobby' || mode === 'joining') && !still) st.bar = $('tgstart').className || 'go'; if (Waiting.frame(cup.trip ? p1.show ? p1.world : '' : race || still ? '' : world, dt, st)) { loop.st = st; lanes(st); return; }        // st.bar: the start bar is a button, red once two are here
    view.set(look(p1.world), cup.trip ? st.boats.length : race ? race.lanes.length : Math.max(4, Math.min(8, Math.ceil(room.length / 2) * 2)), p1.sky); view.resize(); if (size.H !== view.H || size.W !== view.W) { size.H = view.H; size.W = view.W; size(); } st.y0 = size.y0; st.y1 = size.y1; view.frame(dt, st); loop.st = st; lanes(st); if (race && !cup.trip) view.course(tally || st, 24, size.line, view.W - 48);
  }
  // The page before a chase (howto.js): over the start line, once this phone has seen where it is. What is on is decided when the race begins
  var tipPage = null; function cupTip(q) { return { name: Cup.LEVELS[q.k][0], i: q.i, n: q.seq.length }; }
  function brief(t) {
    var r = race, on = r && mode === 'race' && t < 0 && r.brief && (!r.cup || cup.said && !cup.trip) && performance.now() - r.met > 900 / K; if (r && r.brief === undefined) { r.brief = !!r.tips && !Howto.knows(r.world); r.met = performance.now(); } if (!tipPage) { if (!on) return; tipPage = new Howto.Slot(root); tipPage.skip = function (k) { skipped(+k.slice(1), 0); }; }
    tipPage.show(on ? 'r' + r.id : '', -t / 1000, function () { return Howto.page(r.world, { cup: r.cup && cupTip(r.cup) }); }, r && r.world);
  }
  // The page before a sport is done with on this phone: the scoreboard starts it when nobody is reading any more. Where nothing can be paused, nothing can be skipped for all either
  function skipped(id, r) { var n = 0; if (!Hold.see().cup) return; (function say() { post({ room: 'skip', id: me, race: id, r: r }).then(function (d) { if (!d.ok) throw 0; if (Hold.see().cup) Hold.hear(d.cup || d.hold); }).catch(function () { if (++n < 4 && mode !== 'off') after(700, say); }); })(); }
  Howto.told = function () { if (mode !== 'off') post({ room: 'count', id: me, q: KIT.counts() }).catch(function () { /* it is said again with the next entering */ }); };
  function count(t) { brief(t); var c = $('tgcountdown'), s = Math.ceil(-t / 1000), txt = t >= 0 || s > 3 ? '' : String(s), g = $('tgready'), ready = t < 0; if (c.textContent !== txt) { c.textContent = txt; c.classList.remove('go'); void c.offsetWidth; if (txt) c.classList.add('go'); } if (g.hidden === ready) { g.hidden = !ready; $('tgbody').hidden = ready; } if (ready) { g.querySelector('b').textContent = 'Starts in ' + s; $('tghow').textContent = world === 'shoot' ? 'Set the wind, set the distance, then five shots. Then five more in a new wind. First to 20 targets wins.' : world === 'biathlon' ? 'Ski by answering, as before. Twice you stop to shoot: set the wind, set the distance, then five shots. Close shots send you off faster, and every miss is a 50 m penalty loop.' : 'A right answer is one push, then you glide. Three in a row is a surge.'; if (race.same && world !== 'shoot') $('tghow').textContent += !inForce() && mixed() ? ' Same questions at each level.' : ' Everyone gets the same questions.'; if (told()) $('tghow').textContent = told(); } }

  /* ---------- wiring ---------- */
  root.addEventListener('click', function (e) { if (performance.now() < calm && !e.target.closest('#tgout, #tgquit')) { e.stopPropagation(); e.preventDefault(); } }, true);
  $('together').onclick = enter; $('alone').onclick = sheetOne; $('pickback').onclick = unpick; $('tgstart').onclick = function () { $('tgstart').disabled = true; act({ room: 'start', id: me }); };
  // The bar moves with its picture, when somebody has just chosen another event or has come in. Under a finger it stands still until the finger is up, or the tap would land on the picture behind it
  $('tgstart').addEventListener('pointerdown', function () { this.held = true; }); ['pointerup', 'pointercancel'].forEach(function (k) { addEventListener(k, function () { var b = $('tgstart'); if (b.held) after(80, function () { b.held = false; lanes.pos = ''; }); }); });
  // Both sheets: the sports two by two, and the cups under them. Where the sports do not all fit they are swiped, and the sign says that there are more, below or above. In the row at the foot of a waiting room the same buttons stand side by side
  [$('tgevents'), $('picks')].forEach(function (box) {
    var s = el('div', 'sports'), more = el('div', 'more'), c = el('div', 'cups'); more.setAttribute('aria-hidden', 'true'); more.innerHTML = '<svg viewBox="0 0 16 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2l6 6 6-6"/></svg><span>More sports</span>'; box.append(s, more, c); box.sports = s; box.cups = c;
    function look_() { var over = s.scrollHeight - s.clientHeight, at = s.scrollTop; if (getComputedStyle(s).display !== 'grid') over = 0; box.classList.toggle('long', over > 6); box.classList.toggle('below', over > 6 && at < over - 6); box.classList.toggle('over', over > 6 && at > 6); }
    s.addEventListener('scroll', look_, { passive: true }); addEventListener('resize', look_); if (window.ResizeObserver) new ResizeObserver(look_).observe(s);
    more.onclick = function () { var down = box.classList.contains('below'); s.scrollTo({ top: down ? s.scrollTop + s.clientHeight * 0.8 : 0, behavior: KIT.reduced ? 'auto' : 'smooth' }); };
  });
  Object.keys(EVENT).forEach(function (w) {
    [$('tgevents'), $('picks')].forEach(function (box) { var b = el('button'); b.type = 'button'; b.dataset.world = w; b.innerHTML = '<svg class="ev" viewBox="0 0 44 26" aria-hidden="true"><use href="#e-' + w + '"/></svg>'; b.append(el('span', '', EVENT[w][0])); box.sports.append(b); b.onclick = box.id === 'picks' ? function () { solo(w); } : function () { pickEvent(w); }; });
  });
  [$('tgevents'), $('picks')].forEach(function (box) { box.cups.append(el('h3', '', 'Cup Circuits')); Object.keys(Cup.LEVELS).forEach(function (k, i) {
    var b = el('button'); b.type = 'button'; b.dataset.cup = k; b.innerHTML = '<svg class="ev" viewBox="0 0 44 26" aria-hidden="true"><use href="#e-cup" transform="translate(22 26) scale(' + [0.62, 0.81, 1][i] + ')"/></svg>'; b.setAttribute('aria-label', Cup.LEVELS[k][0]); b.append(el('span', '', Cup.LEVELS[k][0].replace(' Cup', ''))); box.cups.append(b); b.onclick = box.id === 'picks' ? function () { solo('', k); } : function () { pickCup(k); };
  }); });
  $('tgopts').onclick = openOptions; $('findback').onclick = $('tgback').onclick = backOut;
  $('tgsame').onclick = function () { same = !same; why(WHY[+same]); paint(); act({ room: 'same', id: me, same: same }); };
  root.querySelectorAll('[data-leave]').forEach(function (b) { b.onclick = leave; }); $('tgagain').onclick = again; $('tgx').onclick = quit; $('tgstay').onclick = function () { $('tgquit').hidden = true; }; $('tgroom').onclick = function () { $('tgquit').hidden = true; toRoom(); };
  root.querySelectorAll('[data-dial]').forEach(function (b) { b.onclick = function () { if (!range || !range.on) return; range.turn(b.dataset.dial, +b.dataset.by); dials(); keep(); }; });
  [['rgfire', 'press'], ['rgbreath', 'inhale'], ['rgsights', 'back']].forEach(function (k) { var go = function () { if (range && range.on && performance.now() >= calm) { range[k[1]](); dials(); keep(); } }; $(k[0]).addEventListener('pointerdown', function (e) { e.preventDefault(); go(); }); $(k[0]).addEventListener('click', function (e) { if (!e.detail) go(); }); });
  $('rgview').addEventListener('pointerdown', function (e) { if (range && range.on && range.dial.step > 1 && performance.now() >= calm) { e.preventDefault(); range.press(); dials(); } });       // on the way down, not the way up: a shot should go when the finger lands
  document.addEventListener('keydown', function (e) { if (mode === 'race' && ask && ask.open && /^[1-4]$/.test(e.key)) ask.opts[e.key - 1].b.click(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && mode !== 'off') { awake(); pull(); } }); window.addEventListener('online', function () { if (mode !== 'off') pull(); else pay(); }); window.addEventListener('resize', function () { if (cup.trip) turned(); if (mode !== 'off') { paint(); size(); } });
  if (window.ResizeObserver) new ResizeObserver(function () { if (mode !== 'off') size(); }).observe($('tgpanel'));

  KIT.ready.then(function () { var w = store.get('room', null); return w && (w.cup || w.air || w.race && (w.race.cup || w.race.opt)) ? Mix.ready().then(function () { return Mix.whole(w.race && w.race.opt && w.race.opt.p); }) : null; }).then(function () { pay(); if (gone && KIT.player()) post({ room: 'leave', id: gone }).then(null, function () { /* it is dropped by itself after twenty seconds */ });        // a new version gives this phone a new id: sign its old self out, so that nobody is asked to refresh who just has
    bank = KIT.bank(); var was = store.get('room', null);          // came back after a reload or a phone call: straight into the same lane
    if (!was || mode !== 'off' || !KIT.player()) return; if (was.alone) { alone = true; world = was.w || world; plan = was.k || ''; }
    if ((was.cup || was.race && was.race.cup && !underWay(was.race) && was.race.startAt) && clock() - (was.cup || was.race.startAt) < (was.held ? 180 : 40) * 60000) { KIT.fade(function () { mode = 'joining'; open(); paint(); pull(); }, joining, true); return; }        // a cup: the room knows which sport it has got to
    if (was.air && clock() - was.air < (was.held ? 180 : 40) * 60000) { KIT.fade(function () { mode = 'joining'; open(); paint(); pull(); }, joining, true); return; }        // the room knows where the event has got to
    if (underWay(was.race)) {
      open(); race = was.race; if (race.hold || race.cup) Hold.hear(race.hold || race.cup); setup(); mode = race.done ? 'done' : 'race'; if (race.done) race.me.in = true; if (race.cut) settle(); question.first = T() >= 0; var q = race.cup || race.opt ? Mix.find(was.race.q) : bank.filter(function (x) { return x.id === was.race.q; })[0];
      if (race.cup) { cup.id = race.id; cup.at = race.cup.show; cup.said = true; cup.d = { id: race.id, cup: race.cup, from: race.lanes }; if (T() < 0) board(cup.d); }
      if (mode === 'race' && T() >= 0) question(q ? { q: q, wind: false } : null); paint(); pull();
    } else if (was.lobby && clock() - was.lobby < 60000) KIT.fade(function () { mode = 'joining'; open(); paint(); pull(); }, joining, true); else { alone = false; plan = ''; store.set('room', null); }
  }, function () { /* the solo game says so when a race is started */ });

  // for music.js: which season, how much of the band, and the last answer
  function beat() { if (mode === 'off' || mode === 'air' || mode === 'podium') return null; var n = race ? race.ev.length + race.sh.length : 0, gun = race && race.sh.length && (!race.ev.length || Pace.shot(race.sh[race.sh.length - 1]).t > Math.abs(race.ev[race.ev.length - 1])) ? Pace.shot(race.sh[race.sh.length - 1]) : null, g = race ? race.me.plan.seg[race.me.plan.seg.length - 1] : null; return { start: mode === 'race' && T() < 4000 ? { id: race.id, s: -T() / 1000 / K } : null, world: look(world), e: mode !== 'race' || T() < 0 ? 0 : g.run > 2 ? 3 : g.run > 1 ? 2 : 1, n: n, kind: gun ? gun.hit ? 4 : 5 : n ? g.push : 0 }; }
  window.__od.leaveRoom = function () { if (mode !== 'off') close(); };
  window.__tg = { beat: beat, air: function () { return air; }, catchUp: function (v) { if (v !== undefined && local) CATCH_UP = v; return CATCH_UP; }, level: nextLevel, view: function () { return view; }, ask: function () { return ask; }, range: function () { return range; }, fire: function (c) { if (local) fired(c); },        // for testing
    levels: function () { return crew.map(function (p) { return { id: p.id, n: p.n, lv: asks(p.id).lv, k: asks(p.id).k, by: p.by, v: p.v }; }); }, force: inForce, sheet: function () { return sheet(theCup(), race ? race.pool : cup.d.pool); }, list: function () { var u = race.used, out = []; race.used = []; for (var i = 0; i < 30; i++) out.push(pick().q.id); race.used = u; return out; },
    trip: function () { return cup.trip; }, snap: function () { return { plan: plan, opt: group, opts: theCup() ? optsOf(theCup()) : race && race.opt, trip: cup.trip ? cup.trip.on ? cup.trip.ride.t : -1 : null, cup: cup.d ? cup.d.cup : null, gone: !!cup.out, mode: mode, same: race ? race.same : same, me: me, t: T(), world: world, sky: sky, room: room.length, startAt: race && race.startAt, now: now(), off: off, lane: race && race.me.lane, ev: race && race.ev, sh: race && race.sh, gun: !!(range && range.on), spot: race && Pace.spot(race.me.plan, T()), done: race && race.done, F: race && race.me.F, boats: race && race.boats.map(function (b) { return { id: b.id, n: b.name, lane: b.lane, d: b.shown, ev: b.ev.length, sh: b.sh.length, run: b.plan.seg[b.plan.seg.length - 1].run, F: b.F, fin: finished(b, T()), away: b.away, left: b.left }; }) }; } };
})();
