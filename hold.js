/* Olympics Dash: the pause. Anybody in a cup, or in an event on its own, stops it for everybody, and anybody lets it go on. What is said here of a cup is true of such an event as well: the scoreboard gives it the same few figures (halt_ in Cup.js).
   A skip comes the same way: all have read the page before a sport, or skipped it, and the clock leaps ahead. It is a pause of no length with a fifth figure, the milliseconds of the leap (skip_ in Cup.js).
   A cup has a clock of its own: the time of day, less the time it has been paused. The scoreboard keeps the pauses (cupHold_ in Cup.js), and here the same few lines make the clock out of them. Whatever goes by that clock,
   which is everything in a cup, stands still by itself and goes on where it was. So a pause changes no place, no time and no point, and a phone that slept through it needs nothing but the list of pauses to be right again.
   A phone may hear late of a pause: it slept, or had no connection. Until then it runs on, just as if there were no pauses in the world, so a cup without one is never touched by any of this. Whatever it did after the beginning of that
   pause is not taken at the scoreboard (cupCap_, cupBlind_), which knows from v what the phone had heard; and when it hears, it takes that back itself (o.back).
   Hold.time(t) is that clock, and Hold.at(t) what it showed or will show at another time. Outside a cup there are no pauses, and it is the time of day.
   together.js says who is here and what may not be interrupted (Hold.open); the rest is below: the sign, the cover, and the one question that is always waiting at the scoreboard, "has anything changed?" */
(function () {
  'use strict';
  var KIT = window.__od.kit, el = KIT.el, NAP = 5000, o = null, cup = 0, v = 0, L = [], over = 0, held = false, seen = 0, last = 0, turn = 0, early = 0, tried = 0, ended = 0, asks = false;
  var BARS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg>', sign = el('button'), cover = el('div'), soon = el('p');
  sign.type = 'button'; sign.id = 'hold'; sign.hidden = true; sign.innerHTML = BARS; sign.setAttribute('aria-label', 'Pause for everybody');
  cover.id = 'held'; cover.hidden = true; cover.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="heldh"><h2 id="heldh" role="status"></h2><p></p><button type="button" class="primary">Carry on</button><button type="button" class="link optsign">' + Options.sign + '<span>Options</span></button><button type="button" class="link" id="heldroom">Exit to waiting room</button><button type="button" class="link">Exit to main</button></div>';
  soon.id = 'holdsoon'; soon.hidden = true; soon.setAttribute('role', 'status'); document.getElementById('sound').after(sign, soon, cover);
  var h2 = cover.querySelector('h2'), says = cover.querySelector('p'), go = cover.querySelector('.primary'), more = cover.querySelector('.optsign'), off = cover.querySelector('.link:last-child'), lobby = cover.querySelector('#heldroom'), to = '', self = function () { return o && o.self && o.self(); };        // self: One Player
         // to: which way out was asked for
   says.setAttribute('aria-live', 'polite');

  /* ---------- the clock ---------- */
  function map(t) { var lost = 0, i; for (i = 0; i < L.length && t >= L[i][0]; i++) lost += (L[i][1] ? Math.min(t, L[i][1]) : t) - L[i][0] - (L[i][4] || 0); return t - lost; }
  // A phone that has slept asks at once whether there was a pause meanwhile: the question it had waiting at the scoreboard may be long dead
  function time(t) { if (!cup) return t; var n = Date.now(), slept = seen && n - seen > NAP; seen = n; last = map(t); if (slept) ask(); return last; }
  function stops(t) { var h = L[L.length - 1]; return !!h && t >= h[0] && (!h[1] || t < h[1]); }
  function stopped() { return !!cup && !!o && stops(o.real()); }

  /* ---------- what the scoreboard says ---------- */
  // q: { at: which cup, can: whether everybody in it can be paused, v: how many changes, holds, opts: what is asked in it }. A late word about something older counts for nothing, nor does one about a cup that is over
  function hear(q) {
    if (!q || !q.holds || !q.can || q.at === ended) return; var was = v, h; if (q.at !== cup) { if (held) leave(); cup = q.at; was = 1e9; v = -1; over = -1; }
    if (q.v < v) return; v = q.v; L = q.holds; h = L[L.length - 1]; if (o) o.news(q);        // what is asked in it may have been changed in this pause (Options), and must be known before anything is taken back
    if (early && h && !h[1] && h[0] - o.real() > 2200) early = 0;        // it has to wait for somebody after all
    var to = Math.min.apply(null, L.filter(function (h) { return h[3] > was && !h[4]; }).map(function (h) { return map(h[0]); })); if (last > to) { last = to; o.back(to); }        // this phone has run on past the beginning of a pause it had not heard of: what it did there is taken back
  }
  function ask() {
    if (!cup || !o) return; var mine = ++turn, sent = Date.now(), had = v, at = cup; o.post({ room: 'still', id: o.me(), v: had }).then(function (d) {
      if (mine !== turn || at !== cup) return; if (!d.ok) { wait(3000); return; }        // the scoreboard could not say, and that is no news
      if (d.hold && d.hold.at === cup) { hear(d.hold); wait(v !== had || Date.now() - sent > 1000 ? 60 : 3000); } else wait(5000);        // asked again at once only if there was news, or if the question was held. Without a cup the room itself says what is on
    }, function () { if (mine === turn) wait(2000); });
  }
  function wait(ms) { var mine = ++turn; setTimeout(function next() { if (mine !== turn || !cup) return; if (o.told()) { setTimeout(next, 500); return; } ask(); }, ms); }        // told: an event's own call is waiting there already, and brings the same news
  function clear(at) { if (at) ended = at; cup = v = seen = last = tried = early = 0; L = []; over = 0;        // at: this cup is over, and nothing more is heard of it
    turn++; if (held) leave(); held = false; show(); }

  /* ---------- the two taps ---------- */
  function tap() {
    if (!cup || early || tried || stopped()) return; var now = time(o.real()), no = o.no(now), wait_ = no.some(function (n) { return now + 1600 >= n[0] && now + 1600 < n[1]; }); early = wait_ ? 0 : v + 1; tell({ room: 'pause' }); show();
  }
  function carry() { if (tried) return; tell({ room: 'carry' }); show(); }
  // said again until it is answered. The number that goes with it keeps it from counting twice
  function tell(body) {
    var n = 0, mine = tried = Date.now(), done = function () { if (tried === mine) tried = 0; }; body.id = o.me(); body.v = v; body.at = cup; (function say() {
      if (tried !== mine) return; if (++n > 6 || Date.now() - mine > 20000) { early = 0; done(); if (n > 6) KIT.toast('No connection. Try again.'); return; }        // a phone that was put down meanwhile does not say it now
      var t = setTimeout(say, 2500); if (body.room === 'pause') { body.no = o.no(time(o.real())).map(function (n) { return n.slice(0, 2); }); body.f = o.facts(); }
      o.post(Object.assign({}, body)).then(function (d) { clearTimeout(t); if (tried !== mine) return; if (!d.ok || d.again) { setTimeout(say, 700); return; }        // again: a replay was asked for that this phone had not heard of, so what it said of the jumps no longer holds
        done(); hear(d.cup || d.hold); if (body.room === 'pause' && !(L.length && !L[L.length - 1][1])) early = 0; if (o) show(); }, function () { clearTimeout(t); setTimeout(say, 500); });
    })();
  }
  more.onclick = function () { o.options(); };
  sign.onclick = tap; go.onclick = function () { if (asks) { asks = false; show(); } else carry(); };
  lobby.onclick = function () { asks = true; to = 'room'; show(); };
  off.onclick = function () { if (asks) { off.disabled = true; if (to === 'room') o.room(); else o.leave(); } else { asks = true; to = 'main'; show(); } };        // it asks first, as the X does. The others stay as they are

  /* ---------- the sign and the cover ---------- */
  function enter() { held = true; early = 0; o.stop(); if (window.__music) window.__music.hold(true); }
  function leave() { held = false; if (window.__music) window.__music.hold(false); }
  function put(e, on) { if (e.hidden === on) e.hidden = !on; }
  function text(e, s) { if (e.textContent !== s) e.textContent = s; }
  // what the pause is waiting for. Whoever is in the air themselves is not told: they have something else to look at
  function why(t, ms, mine) { var n = o.no(t).filter(function (n) { return n[0] < t + ms && n[1] > t && (mine || !n[3]); })[0]; return n ? n[2] : ''; }
  function show() {
    var on = !!cup && !!o && o.on(), t = on || held ? o.real() : 0, h = L[L.length - 1], still = !!cup && !!o && stops(t), up = still || !!early && on, left = still && h[1] ? h[1] - t : 0, home = on && o.home(), coming = on && h && !h[1] && t < h[0], w = !up && (coming && h[0] - t > 400 || tried && !early) && why(map(t), coming ? h[0] - t : 1600, tried || h[2] === o.me());
    put(sign, on && !up); if (on && home && sign.parentNode !== home.parentNode) home.before(sign); else if (!home && sign.parentNode !== cover.parentNode) cover.parentNode.insertBefore(sign, soon); sign.classList.toggle('on', !!coming || !!tried);
    put(soon, !!w); if (w) text(soon, w); if (up !== !cover.hidden) { put(cover, up); asks = off.disabled = false; if (o) o.cover(up); if (up) go.focus({ preventScroll: true }); else Options.close(); }
    if (!up) return; if (left) { asks = false; Options.close(); } put(more, !!o.asked() && !asks); more.style.visibility = left ? 'hidden' : ''; more.disabled = !still || !!tried;        // when it goes on, whoever is still choosing is done
    text(go, asks ? 'Stay' : 'Carry on'); text(off, asks ? 'Leave' : 'Exit to main'); off.style.visibility = lobby.style.visibility = left ? 'hidden' : ''; put(lobby, !asks); var by = h && !h[1] ? h[2] : early ? o.me() : h ? h[2] : ''; text(h2, left ? left > 3000 ? 'Ready' : String(Math.ceil(left / 1000)) : asks ? 'Leave the ' + o.what() + '?' : 'Paused'); h2.classList.toggle('ask', asks); h2.classList.toggle('n', left > 0 && left <= 3000);
    text(says, left ? 'Carrying on' : asks ? (to === 'room' ? self() ? 'To choose another game.' : 'To the waiting room.' : 'To the start screen.') + (o.alone() ? '' : ' The others can go on without you') : h && !h[1] && o.changed(map(h[0])) || (by === o.me() ? 'You' : o.name(by) || 'Somebody') + ' paused the ' + o.what()); go.style.visibility = left ? 'hidden' : ''; go.disabled = !asks && (!still || !!tried);
  }
  function step() {
    if (!o || !cup) return; time(o.real()); var t = o.real(), s = stops(t), done = L.filter(function (h) { return h[1] && !h[4] && h[1] <= t; }).length, h = L[L.length - 1];
    if (s && !held) enter(); var off_ = !s && held && h && !h[1]; if (!s && held) leave(); if (off_) o.go(); if (over < 0 || done < over) over = done; if (early && v >= early && !s && h && h[1] && t >= h[1]) early = 0; if (done > over) { over = done; o.go(); } show();        // done: also for a phone that has missed the whole of it; and fewer than before when a pause was taken up again before it was over. off_: somebody had just started a jump, and it waits for them after all (cupUp_). early: this phone's own pause, over before it has seen any of it
  }
  window.Hold = { bars: BARS,
    // o: post, me, real (the scoreboard's time of day), on (there is something to pause), no(now) (when it must not begin: [from, to, what is said meanwhile, it is this phone's own]), facts (what no() went by), told, name, what (a cup, a race or a game), alone, home (where the sign goes), news(q) (the scoreboard's word on this cup), asked (what is asked in it: the list, or null for a cup without Options), options (opens them), changed(t) (who changed them in the pause that began at t), stop, go, leave, cover, back(t) (what was done after t did not happen)
    open: function (x) { o = x; setInterval(step, 30); }, hear: function (q) { var was = cup; hear(q); if (cup && cup !== was) wait(60); }, time: time, at: map, stopped: stopped, clear: clear, show: function () { if (o) show(); },
    word: function () { return cup ? { at: cup, can: true, v: v, holds: L, opts: o.asked() || undefined } : null; },
    see: function () { return { cup: cup, v: v, holds: L, held: held, early: early, tried: !!tried }; } };
})();
