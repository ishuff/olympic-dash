/* Olympic Dash, racing together: one waiting room, one start, everybody on the same water. A right answer is one push; then you glide.
   A phone sends only the times of its answers; each phone works out every boat from them (pace.js) and draws it from above (above.js). */
(function () {
  'use strict';
  /* A light tailwind for whoever is behind. Two helps: the further behind the leader you are, in metres, the easier your next question; and the
     further you are behind the record line, the stronger your pushes (tow in pace.js). Set this one word to false and both are off. */
  var CATCH_UP = true;
  if (!CATCH_UP) Pace.F.tow = 0;
  var TAILWIND = { summer: [50, 130], winter: [75, 195] };      // metres behind the leader: one level easier past the first, two past the second

  var RULES = 'r2';                                              // the way this version moves: every phone in a race must have the same. Change it when pace.js changes
  var LIMIT = 13 * 60000, AWAY = 60000, GLIDE = 9, HOLD = { right: 800, wrong: 2300 };
  var KIT = window.__od.kit, $ = function (id) { return document.getElementById(id); }, el = KIT.el, store = KIT.store, nth = KIT.nth, local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), arg = function (k) { return local ? new URLSearchParams(location.search).get(k) : null; };
  var ROOM = arg('room') || KIT.board;                          // the waiting room lives at the same address as the standings
  var K = +arg('speed') || 1, T0 = +arg('t0') || Date.now();    // for tests on this machine only: a clock that runs K times faster
  var clock = function () { return T0 + (Date.now() - T0) * K; }, after = function (ms, fn) { return setTimeout(fn, ms / K); };
  var WORDS = { summer: { rec: 'Olympic best', off: 'off the Olympic best', slip: 'Caught a crab' }, winter: { rec: 'Gold-medal pace', off: 'off gold-medal pace', slip: 'Stumbled' } }, SLOW = 'Half your speed gone';

  var root = $('tg'), view = null, me = store.get('id', ''), mode = 'off', world = 'summer', sky = 0, room = [], race = null, off = null, rtt = 1e9, lost = 0, queue = [], busy = false, timer = 0, overAt = 0, calm = 0, cam = 0, last = 0, drawn = 0, ask = null, bank = [], lock = null;
  if (!/^[a-z0-9]{8,16}$/.test(me) || me.indexOf(RULES)) { me = RULES + (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 10); while (me.length < 12) me += '7'; store.set('id', me); }
  var now = function () { return clock() + (race && race.off !== undefined ? race.off : off || 0); };          // the room's own time
  var T = function () { return race ? now() - race.startAt : 0; };
  var time = function (ms) { var t = Math.floor(ms / 100); return Math.floor(t / 600) + ':' + ('0' + Math.floor(t / 10) % 60).slice(-2) + '.' + t % 10; };
  var metres = function (d) { return Math.floor(d).toLocaleString('en-CA') + '\u00a0m'; };
  function keep() { store.set('room', mode === 'off' ? null : race ? { race: { id: race.id, world: race.world, startAt: race.startAt, off: race.off, lanes: race.lanes, ev: race.ev, done: race.done, used: race.used, q: ask ? ask.q.id : null, cut: race.cut } } : { lobby: clock() }); }

  /* ---------- talking to the room: one request at a time ---------- */
  function post(body) {
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 12000), t1 = clock(), opt = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }; if (ctl) opt.signal = ctl.signal;
    return fetch(ROOM, opt).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      clearTimeout(t); if (!d || (d.ok && !d.phase)) throw 0; var t2 = clock();
      if (d.now && t2 - t1 < rtt) { rtt = t2 - t1; off = d.now - (t1 + t2) / 2; if (race && T() < 0) { race.off = off; keep(); } }   // the quickest reply tells the time best
      return d;
    }).catch(function (e) { clearTimeout(t); throw e; });
  }
  function act(body) { queue.push(body); pull(); }
  function want() {
    if (queue.length) return queue.shift();
    if (mode === 'lobby') return { room: 'row', id: me, race: 0, ev: [], done: 0 };
    if (mode === 'joining' || mode === 'full') return { room: 'join', id: me, name: KIT.player(), world: world };
    if (mode === 'wait') return { room: 'look' };
    if ((mode === 'race' || mode === 'done') && !race.cut) return { room: 'row', id: me, race: race.id, ev: race.ev, done: race.done };
    return null;
  }
  function pull() {
    if (busy) return; clearTimeout(timer); var body = want(); if (!body) return; busy = true; var was = mode;
    post(body).then(function (d) { lost = 0; if (mode !== 'off') take(d, body); }, function () { lost++; if (body.room === 'start' || body.room === 'world') queue.unshift(body); if (mode !== 'off') paint(); })
      .then(function () { busy = false; if (mode === 'off' && !queue.length) return; timer = after(queue.length && !lost ? 0 : lost ? 2500 : mode !== was ? 200 : mode === 'race' || mode === 'done' || mode === 'wait' ? 3000 : mode === 'full' ? 4000 : 2000, pull); });
  }
  function take(d, body) {
    if (!d.ok) {
      if (d.error === 'full') { mode = 'full'; paint(); } else if (d.error === 'name') { close(); KIT.toast('That name did not work. Try another.'); }
      else if (body.room === 'start' || body.room === 'world') after(700, function () { if (mode === 'lobby') act(body); }); return;
    }
    if (mode === 'race' || mode === 'done') { if (d.phase === 'race' && d.id === race.id && !d.out) news(d); else if (!race.cut) { race.cut = true; keep(); } paint(); return; }
    if (d.phase === 'race' && !d.wait && !d.out && d.players.some(function (p) { return p.id === me; })) { begin(d); return; }
    world = d.world; sky = (d.phase === 'race' ? d.id : d.id + 1) % 3;                        // the same sky on every phone, from the waiting room to the finish
    if (d.wait) { mode = 'wait'; overAt = 0; }
    if (mode === 'wait') {                                                                    // give the finishers a moment with their podium, then go in
      room = d.players; var over = d.phase === 'lobby' || d.players.every(function (p) { return p.done || d.now - p.seen > AWAY; }) || d.now > d.startAt + LIMIT;
      if (!over) overAt = 0; else if (!overAt) overAt = clock(); if (over && (d.phase === 'lobby' || clock() - overAt > 6000)) mode = 'joining'; paint(); return;
    }
    if (d.out) { mode = 'joining'; return; }
    mode = 'lobby'; room = d.players; keep(); paint();
  }

  /* ---------- in and out ---------- */
  function open() { root.hidden = false; window.__od.away = true; if (!view) view = new Above($('above'), { reduced: KIT.reduced }); last = performance.now(); awake(); if (!open.on) { open.on = true; requestAnimationFrame(loop); } }
  function enter() { if (!KIT.takeName()) return; $('name').blur(); KIT.fade(function () { KIT.drawPlayer(); race = null; ask = null; room = []; mode = 'joining'; lost = 0; open(); paint(); pull(); }); }
  function close() { mode = 'off'; race = null; ask = null; queue = []; keep(); root.hidden = true; $('tgquit').hidden = true; window.__od.away = false; if (lock) { try { lock.release(); } catch (e) { /* already gone */ } lock = null; } }
  function leave() { var cut = race && race.cut; KIT.fade(function () { close(); if (!cut) act({ room: 'leave', id: me }); }); }
  function again() { KIT.fade(function () { race = null; ask = null; room = []; mode = 'joining'; view.clear(); keep(); paint(); pull(); }); }
  function awake() { if (navigator.wakeLock && navigator.wakeLock.request && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(function (l) { lock = l; }, function () { /* the phone said no */ }); }

  /* ---------- the race ---------- */
  function begin(d) {
    race = { id: d.id, world: d.world, startAt: d.startAt, off: off, lanes: d.players.map(function (p) { return { id: p.id, n: p.n }; }), ev: [], done: 0, used: [], cut: false }; setup(); question.first = false; mode = 'race'; news(d); keep(); paint();
  }
  function setup() {
    world = race.world; sky = race.id % 3; race.metres = Pace.WORLDS[world].metres; race.V = race.metres / Pace.WORLDS[world].limit;
    race.boats = race.lanes.map(function (l, i) { return fresh({ id: l.id, name: l.n, lane: i, own: l.id === me, ev: l.id === me ? race.ev : [], shown: 0, err: 0, left: false, away: false }); });
    race.me = race.boats.filter(function (b) { return b.own; })[0]; view.clear(); cam = 0;
  }
  function fresh(b) { b.plan = Pace.plan(race.world, b.ev); b.F = Pace.finish(b.plan); return b; }
  function pos(b, t) { if (t < b.F) return Pace.at(b.plan, t); var v = Pace.speed(b.plan, b.F); return race.metres + GLIDE * (1 - Math.exp(-(t - b.F) * v / GLIDE)); }        // past the line, let it run
  function news(d) {
    var t = T(); race.boats.forEach(function (b) {
      var p = d.players.filter(function (q) { return q.id === b.id; })[0]; if (!p) { if (!b.own) b.left = true; return; } b.left = false; b.away = !b.own && !p.done && d.now - p.seen > AWAY && t > 0; if (p.done) b.in = true;
      var ev = Array.isArray(p.ev) ? p.ev.map(Number).filter(isFinite) : []; if (b.own ? ev.length <= race.ev.length : ev.join() === b.ev.join()) return;
      var had = b.ev.length; b.ev = ev; if (b.own) race.ev = ev; fresh(b); b.heard = t; b.big = b.plan.seg.slice(had + 1).some(function (g) { return g.push === 2; }); b.err = b.own ? 0 : b.shown - pos(b, t);        // a late word eases the boat to its true place
    });
  }
  function finished(b, t) { return !!(b.in || (b.own ? race.done : t > b.F + 9000)); }
  function order(t) { // everyone still in the race, first to last
    return race.boats.filter(function (b) { return b.own || (!b.left && !b.away); }).sort(function (a, b) { var x = t >= a.F, y = t >= b.F; return x && y ? a.F - b.F : x ? -1 : y ? 1 : b.shown - a.shown; });
  }
  function behind() { var top = 0; race.boats.forEach(function (b) { if (!b.own && !b.left && !b.away) top = Math.max(top, Math.min(race.metres, b.shown)); }); return Math.max(0, top - race.me.shown); }

  function nextLevel(i, run, gap, w) { return Pace.level(i, run, gap, CATCH_UP ? TAILWIND[w || world] : null); }
  function pick() {
    var gap = behind(), i = race.used.length, run = race.me.plan.seg[race.me.plan.seg.length - 1].run, lv = nextLevel(i, run, gap), se = race.world === 'winter' ? 'W' : 'S', seen = store.get('seen', []), age = {}, topics = {}, answers = {}, by = {}, best = null, bc = Infinity; seen.forEach(function (id, n) { age[id] = n + 1; });
    bank.forEach(function (q) { by[q.id] = q; }); race.used.slice(-14).forEach(function (id) { if (by[id]) { topics[by[id].topic] = 1; answers[by[id].a[0]] = 1; } });
    KIT.shuffle(bank.slice()).forEach(function (q) { if (race.used.indexOf(q.id) >= 0) return; var c = Math.abs(q.level - lv) * 60 + (q.season !== se ? 1500 : 0) + (topics[q.topic] ? 90 : 0) + (answers[q.a[0]] ? 70 : 0) + (age[q.id] ? 30 + 130 * age[q.id] / seen.length : 0); if (c < bc) { bc = c; best = q; } });
    if (!best) { race.used = []; return pick(); }                                             // every question asked: begin again
    store.set('seen', seen.filter(function (id) { return id !== best.id; }).concat(best.id).slice(-Math.max(28, Math.floor(bank.length * 0.7)))); race.used.push(best.id);
    return { q: best, wind: lv < Pace.level(i, run, 0, null), hard: run >= Pace.RUN && best.level === 3, lv: lv, gap: gap };
  }
  function question(back) {
    if (mode !== 'race' || race.done || !bank.length) return; ask = back || pick(); var q = ask.q, box = $('tgchoices'), opts = KIT.shuffle(q.a.map(function (t, i) { return { t: t, ok: i === 0 }; })); if (opts.every(function (o) { return /^\d+$/.test(o.t); })) opts.sort(function (a, b) { return a.t - b.t; });
    $('tgq').textContent = q.q; $('tgq').className = q.q.length > 84 ? 'long' : ''; $('tgwind').hidden = !ask.wind; $('tghard').hidden = !ask.hard || ask.wind; box.textContent = ''; box.className = opts.every(function (o) { return o.t.length <= 13; }) ? 'two' : '';
    opts.forEach(function (o) { var b = el('button', 'choice', o.t); b.type = 'button'; b.onclick = function () { answer(o.ok, b); }; o.b = b; box.append(b); }); ask.opts = opts; ask.open = true; keep(); paint(); $('tgq').focus({ preventScroll: true });
  }
  function answer(ok, b) {
    var t = Math.round(T()); if (!ask || !ask.open || t < 0 || t >= race.me.F) return; ask.open = false; if (race.ev.length) t = Math.max(t, Math.abs(race.ev[race.ev.length - 1]) + 500); t = Math.max(500, t);
    ask.opts.forEach(function (o) { o.b.classList.add(o.ok ? 'right' : o.b === b ? 'wrong' : 'dim'); o.b.disabled = true; }); race.ev = race.ev.concat(ok ? t : -t); race.me.ev = race.ev; fresh(race.me); ask = null; keep(); pull();
    var g = race.me.plan.seg[race.me.plan.seg.length - 1]; if (g.push === 2) say('Surge', g.run === 3 ? 'Three in a row' : g.run + ' in a row'); else if (!ok) say(WORDS[race.world].slip, SLOW); var r = race; after(ok ? HOLD.right : HOLD.wrong, function () { if (race === r && mode === 'race') question(); });
  }
  function finish() {
    race.done = race.me.F; race.me.in = true; ask = null; mode = 'done'; calm = performance.now() + 1000; keep(); queue.push({ room: 'row', id: me, race: race.id, ev: race.ev, done: race.done }); pull(); paint(); say(race.boats.length > 1 ? nth(order(T()).indexOf(race.me) + 1) : 'Finished', time(race.done));
  }
  function timeUp() { ask = null; mode = 'done'; calm = performance.now() + 1000; race.out = true; keep(); paint(); }

  /* ---------- words on the screen ---------- */
  function say(big, small) { if (view) view.hush = view.t + 1.8; var c = $('tgcall'); c.textContent = big; if (small) c.append(el('small', '', small)); c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }
  function dot(lane, own) { var i = el('i', 'dot'); i.style.background = Above.vest(world, sky, lane, own); return i; }
  function dress() { var s = Above.skin(world, sky); root.className = s.ink; root.style.setProperty('--panel', s.panel); root.style.setProperty('--veil', s.veil); }
  function paint() {
    if (mode === 'off') return; dress(); var lobby = mode === 'lobby' || mode === 'joining' && !race, t = T();
    $('tglobby').hidden = !lobby; $('tgwait').hidden = mode !== 'wait' && mode !== 'full'; $('tgask').hidden = mode !== 'race'; $('tgdone').hidden = mode !== 'done'; $('tghud').hidden = mode !== 'race' && mode !== 'done'; $('tghead').hidden = !$('tghud').hidden;
    var n = $('tgnote'); n.hidden = lost < 2; if (lost > 1) n.textContent = race ? 'No connection. Keep going: the others are shown as last heard.' : 'No connection to the waiting room. Trying again.';
    if (lobby) {
      var in_ = room.some(function (p) { return p.id === me; }), list = $('tgwho'); $('tgcount').textContent = !in_ ? 'Finding the waiting room\u2026' : room.length === 1 ? 'You are the first one here' : room.length + ' at the start'; list.textContent = '';
      room.forEach(function (p, i) { var c = el('li', p.id === me ? 'mine' : ''); c.append(dot(i, p.id === me), el('span', '', p.n)); list.append(c); }); if (in_ && room.length < 8) list.append(el('li', 'open', room.length === 1 ? 'Waiting for the others\u2026' : 'Room for ' + (8 - room.length) + ' more'));
      root.querySelectorAll('[data-world]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.world === world); b.disabled = !in_; }); var old = room.filter(function (p) { return p.id.indexOf(RULES); }).map(function (p) { return p.n; }); if (old.length && lost < 2) { n.hidden = false; n.textContent = old.join(' and ') + (old.length > 1 ? ' need' : ' needs') + ' to refresh the page to get the new race.'; }
      $('tgstart').disabled = !in_ || old.length > 0; $('tgstart').textContent = room.length > 1 ? 'Start the race' : 'Start alone, for practice';
    } else $('tgcount').textContent = '';
    if (mode === 'wait') { var left = room.filter(function (p) { return !p.done; }).length; $('tgwaith').textContent = 'A race is under way'; $('tgwaitp').textContent = (room.length ? room.map(function (p) { return p.n; }).join(', ').replace(/, ([^,]*)$/, ' and $1') + (room.length > 1 ? ' are' : ' is') + ' out on the ' + (world === 'winter' ? 'trail' : 'water') + (left < room.length && left ? ', with ' + left + ' still to finish' : '') + '. ' : '') + 'Stay on this page and you will be let in when it ends.'; }
    if (mode === 'full') { $('tgwaith').textContent = 'All eight lanes are taken'; $('tgwaitp').textContent = 'Stay on this page: you will be let in as soon as a lane opens.'; }
    if (mode === 'done') results(t); size();
  }
  function results(t) {
    var list = order(t), at = list.indexOf(race.me), rest = list.filter(function (b) { return !finished(b, t); }), all = !rest.length || t > LIMIT || race.cut, solo = race.boats.length === 1, right = race.ev.filter(function (v) { return v > 0; }).length, md = $('tgmedal'), kind = race.out || solo ? null : ['gold', 'silver', 'bronze'][at];
    var key = [race.id, at, all, list.map(function (b) { return b.id + finished(b, t) + (finished(b, t) ? 0 : Math.floor(b.shown / 10)); }).join(), race.out].join('|'); if (results.k === key) return; results.k = key;
    md.className = 'medal ' + (kind || 'none'); md.textContent = ''; if (kind) md.append(KIT.leaf()); else md.textContent = race.out || solo ? right : nth(at + 1); $('tgtime').textContent = race.out ? metres(race.me.shown) : time(race.done);
    $('tgsum').textContent = (race.out ? 'Time ran out. ' : solo ? '' : nth(at + 1) + ' of ' + list.length + (all ? '. ' : ' so far. ')) + right + ' of ' + race.ev.length + ' right' + (race.out ? '.' : ', ' + time(race.done - Pace.WORLDS[race.world].limit * 1000) + ' ' + WORDS[race.world].off + '.');
    var pod = $('tgpod'), ol = $('tgrows'); pod.textContent = ''; ol.textContent = ''; pod.hidden = !all || list.length < 2; var on = pod.hidden ? 0 : 3;
    if (on) [1, 0, 2].forEach(function (i) { var b = list[i], d = el('div', 'step p' + (i + 1) + (b ? '' : ' empty') + (b && b.own ? ' mine' : '')); d.append(el('div', 'pn', b ? b.name : ''), el('div', 'ps', b ? (t >= b.F ? time(b.F) : metres(b.shown)) : ''), el('div', 'bl ' + (b ? ['gold', 'silver', 'bronze'][i] : ''), i + 1)); pod.append(d); });
    if (!solo) list.slice(on).forEach(function (b, i) { var li = el('li', b.own ? 'mine' : ''), f = finished(b, t); li.append(el('span', '', i + on + 1), dot(b.lane, b.own), el('span', 'nm', b.name), el('span', 'tm' + (f ? '' : ' still'), f ? time(b.F) : metres(b.shown))); ol.append(li); });
    ol.hidden = !ol.children.length; var go = $('tgagain'); go.disabled = !all; go.textContent = all ? 'Race together again' : 'Waiting for ' + (rest.length === 1 ? rest[0].name : rest.length + ' others');
  }
  function size() { var p = $('tgpanel').getBoundingClientRect(), lob = $('tghud').hidden, h = $(lob ? 'tghead' : 'tghud').getBoundingClientRect(); size.y0 = Math.round(h.bottom + (lob ? 6 : 24)); size.y1 = Math.round(p.top); size.line = h.bottom + 9; }

  /* ---------- every frame ---------- */
  function loop(ms) {
    if (mode === 'off') { open.on = false; return; } requestAnimationFrame(loop); var dt = Math.min(0.25, Math.max(0, (ms - last) / 1000)), t = T(), m = race && race.me, st; last = ms;
    if (race) {
      race.boats.forEach(function (b) { var d = pos(b, Math.min(t, LIMIT)); b.err *= Math.exp(-dt * K / 0.7); b.shown = b.own ? d : Math.max(b.shown, d + (Math.abs(b.err) < 0.05 ? 0 : b.err)); });
      if (mode === 'race') { if (t >= 0 && !question.first && bank.length) { question.first = true; if (t < 2000) say('Go', ''); question(); } if (t >= m.F) finish(); else if (t > LIMIT) timeUp(); }
      if (mode === 'done' && ms - (loop.p || 0) > 500) { loop.p = ms; paint(); }
    }
    count(race ? t : 1e9); if (KIT.reduced && ms - drawn < 1000 && loop.m === mode) return; drawn = ms; loop.m = mode;
    if (race) {
      var watch = null; if (mode === 'done') order(t).forEach(function (b) { if (!watch && t < b.F) watch = b; }); var aim = mode === 'race' || race.out || t < m.F + 5000 ? m.shown : watch ? watch.shown : race.metres + GLIDE; if (mode === 'race' || KIT.reduced) cam = aim; else cam += (aim - cam) * (1 - Math.exp(-dt * K * 1.5));
      var place = order(t), my = Math.min(race.metres, m.shown); st = { cam: cam, metres: race.metres, idle: t < 0, record: t > 0 ? Math.min(race.metres, race.V * t / 1000) : null, recordName: WORDS[race.world].rec, boats: race.boats.filter(function (b) { return !b.left; }).map(function (b) {
        var over = t >= b.F, v = over ? Pace.speed(b.plan, b.F) * Math.exp(-(t - b.F) * Pace.speed(b.plan, b.F) / GLIDE) : Pace.speed(b.plan, t), now_ = Pace.state(b.plan, t), since = b.own || !b.heard ? now_.since : Math.min(now_.since, Math.max(0, (t - b.heard) / 1000)), push = !b.own && b.big && now_.push > 0 ? 2 : now_.push, wrong = push < 0 && since < 1.5 ? 1 - since / 1.5 : 0;        // a rival's push is seen when it is heard of
        var gap = Math.round(Math.min(race.metres, b.shown) - my), note = t < 0 ? '' : over ? time(b.F) : b.away ? 'away' : mode === 'done' ? metres(b.shown) : b.own ? Math.round(v * 3600) + '\u00a0km/h' : gap ? (gap > 0 ? '+' : '\u2212') + Math.abs(gap) + '\u00a0m' : 'level';
        return { id: b.id, lane: b.lane, name: b.name, own: b.own, d: b.shown, v: v * 1000 / race.V, slowed: over ? 0 : Math.min(1, wrong * 1.6), away: b.away, over: over && t > b.F + 3500, note: note, since: since, push: t < 0 ? 0 : push, run: now_.run, right: now_.right }; }) };
      $('tgplace').textContent = t < 0 ? 'Ready' : race.boats.length > 1 ? nth(place.indexOf(m) + 1) + ' of ' + place.length : 'Practice'; $('tgclock').textContent = time(Math.max(0, race.done || Math.min(t, LIMIT))); $('tgm').textContent = metres(my);
    } else { cam = 0; st = { cam: 0, metres: Pace.WORLDS[world].metres, idle: true, record: null, boats: mode === 'lobby' ? room.map(function (p, i) { return { id: p.id, lane: i, name: p.n, own: p.id === me, d: 0, v: 0, slowed: 0, note: '', since: 1e9, push: 0, run: 0, right: 0 }; }) : [] }; }
    view.set(world, race ? race.lanes.length : Math.max(4, Math.min(8, Math.ceil(room.length / 2) * 2)), sky); view.resize(); if (size.H !== view.H || size.W !== view.W) { size.H = view.H; size.W = view.W; size(); } st.y0 = size.y0; st.y1 = size.y1; view.frame(dt, st); if (race) view.course(st, 24, size.line, view.W - 48);
  }
  function count(t) { var c = $('tgcountdown'), s = Math.ceil(-t / 1000), txt = t >= 0 || s > 3 ? '' : String(s), g = $('tgready'), ready = t < 0; if (c.textContent !== txt) { c.textContent = txt; c.classList.remove('go'); void c.offsetWidth; if (txt) c.classList.add('go'); } if (g.hidden === ready) { g.hidden = !ready; $('tgbody').hidden = ready; } if (ready) g.querySelector('b').textContent = 'Starts in ' + s; }

  /* ---------- wiring ---------- */
  root.addEventListener('click', function (e) { if (performance.now() < calm) { e.stopPropagation(); e.preventDefault(); } }, true);
  $('together').onclick = enter; $('tgstart').onclick = function () { $('tgstart').disabled = true; act({ room: 'start', id: me }); };
  root.querySelectorAll('[data-world]').forEach(function (b) { b.onclick = function () { if (world === b.dataset.world) return; world = b.dataset.world; paint(); act({ room: 'world', id: me, world: world }); }; });
  root.querySelectorAll('[data-leave]').forEach(function (b) { b.onclick = leave; }); $('tgagain').onclick = again; $('tgx').onclick = function () { if (mode === 'done') leave(); else $('tgquit').hidden = false; }; $('tgstay').onclick = function () { $('tgquit').hidden = true; };
  document.addEventListener('keydown', function (e) { if (mode === 'race' && ask && ask.open && /^[1-4]$/.test(e.key)) ask.opts[e.key - 1].b.click(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && mode !== 'off') { awake(); pull(); } }); window.addEventListener('online', function () { if (mode !== 'off') pull(); }); window.addEventListener('resize', function () { if (mode !== 'off') size(); });
  if (window.ResizeObserver) new ResizeObserver(function () { if (mode !== 'off') size(); }).observe($('tgpanel'));

  KIT.ready.then(function () { bank = KIT.bank(); var was = store.get('room', null);          // came back after a reload or a phone call: straight into the same lane
    if (!was || mode !== 'off' || !KIT.player()) return;
    if (was.race && Pace.WORLDS[was.race.world] && clock() + was.race.off - was.race.startAt < LIMIT && was.race.lanes.some(function (l) { return l.id === me; })) {
      open(); race = was.race; setup(); mode = race.done ? 'done' : 'race'; if (race.done) race.me.in = true; question.first = T() >= 0; var q = bank.filter(function (x) { return x.id === was.race.q; })[0];
      if (mode === 'race' && T() >= 0) question(q ? { q: q, wind: false } : null); paint(); pull();
    } else if (was.lobby && clock() - was.lobby < 60000) { mode = 'joining'; open(); paint(); pull(); } else store.set('room', null);
  }, function () { /* the solo game says so when a race is started */ });

  // for music.js: which season, how much of the band, and the last answer
  function beat() { if (mode === 'off') return null; var n = race ? race.ev.length : 0, g = race ? race.me.plan.seg[race.me.plan.seg.length - 1] : null; return { world: world, e: mode !== 'race' || T() < 0 ? 0 : g.run > 2 ? 3 : g.run > 1 ? 2 : 1, n: n, kind: n ? g.push : 0 }; }
  window.__tg = { beat: beat, catchUp: function (v) { if (v !== undefined && local) CATCH_UP = v; return CATCH_UP; }, level: nextLevel, view: function () { return view; }, ask: function () { return ask; },        // for testing
    snap: function () { return { mode: mode, me: me, t: T(), world: world, sky: sky, room: room.length, startAt: race && race.startAt, now: now(), off: off, lane: race && race.me.lane, ev: race && race.ev, done: race && race.done, F: race && race.me.F, boats: race && race.boats.map(function (b) { return { id: b.id, n: b.name, lane: b.lane, d: b.shown, ev: b.ev.length, run: b.plan.seg[b.plan.seg.length - 1].run, F: b.F, fin: finished(b, T()), away: b.away, left: b.left }; }) }; } };
})();
