/* Olympics Dash, Aerials: the event on one phone. It holds no rules and no scenery: AerialRules says what is on at this moment, Venue draws it, and this
   puts the words and buttons over it and passes on the three things a person can do: answer, tap, and ask to see it again.
   Aerials.open({ root, kit, bank, season, ev, me, now, send, done, leave })   ev: from AerialRules.begin, shared by everybody.   now(): the shared time.   send(kind, round, value): tell the others.
   What a phone may show while there are still people to jump: how this athlete did, and the standings among those who have jumped. Never the best score, nor anything about somebody still to come. */
(function () {
  'use strict';
  var COLOURS = ['#e8623f', '#f2b84b', '#6fd0c0', '#b99aef', '#7dbdf2', '#a9d46c', '#f29dc0', '#cdb083'], TRIM = { '#e8623f': '#cfe3f7' };      // one each, in the order they joined, the same on every phone. The game's own, without the cream, which is lost on snow, and nobody in white and red
  var HOLD = { right: 650, wrong: 1500 };
  /* The sport: its rules, its jump, its place, and its words. This is Aerials; another sport brings a card of its own (diving.js), and Aerials.open({ sport }) picks it.
     say: what a landing is called. sounds: its own in place of some of those below. A venue that has no second camera of its own (V.reveal) names a view for it here:
     second: that view; back: how long before the touch it takes up again; hide: what hides the first one, and answers the tap. */
  var SPORTS = { aerials: { name: 'Aerials', rules: AerialRules, jump: AerialJump, venue: Venue, say: function (j, g) { return AerialJump.GRADES[g].say; }, more: 'The more you get right, the better you jump.', last: 'The leader jumps last.', tap: 'Tap as your skis meet the snow.', yours: 'Your landing', again: 'Tap a mark to watch that jump again.' } };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function nth(n) { return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }
  function pts(v) { return (v / 10).toFixed(1); }
  function short(v) { return v % 10 ? pts(v) : String(v / 10); }          // as anybody would write it: 9, and 8.7
  function names(L) { return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1]; }

  /* ---------- sound: wind, skis, quiet, snow. Made with the game's own band; nothing plays while it is muted ---------- */
  function Sound(kit) { this.kit = kit; this.on = kit.store.get('sound', true) !== false; this.band = null; }
  Sound.prototype.wake = function () { if (!this.on || !window.__music) return; this.band = this.band || window.__music.lend(); if (!this.band) return; /* nobody has touched the page yet */ if (this.band.c.state !== 'running') { var p = this.band.c.resume(); if (p) p.catch(function () { /* the next tap tries again */ }); } };
  Sound.prototype.rest = function () { if (this.band) window.__music.back(this.band); this.band = null; this.on = false; };          // over: the band goes back (music.js)
  Sound.prototype.set = function (on) { this.on = on; this.kit.store.set('sound', on); if (on) { window.__music.open(); this.wake(); } else if (this.band) this.band.c.suspend(); };
  Sound.prototype.play = function (what, k) {
    if (!this.band) this.wake(); var b = this.band, t; if (!b || !this.on || b.c.state !== 'running') return; t = b.c.currentTime + 0.01;
    if (this.own && this.own[what]) { this.own[what](b, t, k); return; }
    if (what === 'step') { b.hiss(t, 0.34, 0.075, 'bandpass', 1100, 2400, 0.4, 0.02); b.drum(t, 0.07, 74); }                                             // a ski biting, and sliding away
    if (what === 'hush') { b.hiss(t, 3.2, 0.020, 'bandpass', 420, 300, 0.5, 1.2); }                                                                      // a crowd holding its breath, far down the hill
    if (what === 'push') { b.hiss(t, 0.55, 0.06, 'bandpass', 2600, 1500, 0.2, 0.10); b.hiss(t + 0.45, k, 0.075, 'bandpass', 900, 2300, 0.15, k * 0.8); }              // skis on packed snow, faster and faster
    if (what === 'air') { b.hiss(t, 0.22, 0.05, 'highpass', 2200, 4200, 0.4, 0.01); b.hiss(t + 0.1, k, 0.030, 'bandpass', 520, 760, 0.7, k * 0.45); }              // and then almost nothing: the wind
    if (what === 'snow') { b.hiss(t, 1.3, 0.16, 'lowpass', 2600, 420, 0.5, 0.012); b.drum(t, 0.20, 70); b.hiss(t + 0.15, 1.8, 0.05, 'bandpass', 2300, 900, 0.3, 0.2); }
    if (what === 'felt') { b.drum(t, 0.16, 92); b.hiss(t, 0.5, 0.07, 'lowpass', 1500, 380, 0.4, 0.01); }                                                              // the snow taking their weight
    if (what === 'out') b.hiss(t, 1.5, 0.07, 'bandpass', 2300, 900, 0.3, 0.06);
    if (what === 'crowd') { [560, 900, 1300].forEach(function (f, i) { b.hiss(t + i * 0.07, 2.6, [0.085, 0.065, 0.05, 0.035, 0.028, 0.034][k], 'bandpass', f, f * (k > 3 ? 0.7 : 1.12), 0.8, k > 3 ? 0.10 : 0.45); }); if (k > 3) b.strings([53, 60], t, 1.2, 0.018, 700); }
    if (what === 'card') b.piano([65, 69, 72][k], t, 0.5, 0.075, (k - 1) * 0.3); if (what === 'mark') b.strings([53, 60, 65, 69], t, 1.6, 0.020, 900);        // under the card, for a perfect landing
    if (what === 'tick') { var g = b.env(t, 0.006, 0.26, 0.16, 0.05); g.connect(b.out); [[1, 1], [2, 0.16], [3, 0.10]].forEach(function (p) { var o = b.c.createOscillator(), v = b.c.createGain(); v.gain.value = p[1]; o.frequency.value = 880 * p[0]; o.connect(v); v.connect(g); o.start(t); o.stop(t + 0.24); }); }        // the same short tone as the start
    if (what === 'count' && b.count) b.count(k);
    if (what === 'point') b.piano([58, 60, 62, 65, 67, 70, 72, 74][k] || 74, t, 0.35, 0.045, k * 0.06 - 0.2); if (what === 'swap') b.hiss(t, 0.8, 0.022, 'bandpass', 700, 1700, 0.5, 0.35); if (what === 'lead') { b.hiss(t, 0.9, 0.03, 'bandpass', 700, 2100, 0.5, 0.4); b.strings([53, 58, 62, 65], t, 1.7, 0.022, 900); }        // the standings of a cup
    if (what === 'right') b.piano(77, t, 0.3, 0.05, 0.1); if (what === 'wrong') b.piano(53, t, 0.3, 0.05, -0.1);
    if (what === 'gather') { b.strings([46, 53, 58, 62], t, 3.4, 0.026, 800); [65, 70, 74, 77].forEach(function (n, i) { b.piano(n, t + 1.0 + i * 0.75, 1.2, 0.05, i * 0.2 - 0.3); }); }
    if (what === 'medals') { b.strings([46, 53, 58, 62, 65], t, 5, 0.030, 1100); [70, 74, 77, 82, 77, 82].forEach(function (n, i) { b.piano(n, t + 0.6 + i * 0.5, 1.4, 0.07, i * 0.12 - 0.3); }); }
  };

  function open(o) {
    var S = SPORTS[o.sport || 'aerials'], R = S.rules, A = S.jump;
    var ev = o.ev, kit = o.kit, me = o.me, sound = new Sound(kit), used = [], quiz = null, last = { key: '' }, own = null, alive = true, raf = 0, slotOn = null, fired = {}, laid = null, open_ = null, felt = null, ready = null, shift = null, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    sound.own = S.sounds; var secs = function (r) { return (ev.secs || R.SECS) + (ev.more ? ev.more(r) : 0); }, hour = o.hour !== undefined ? o.hour : ((+ev.id || 0) % 3 + 3) % 3, root = el('section', (S.look ? 'aerials ' + S.look : 'aerials') + ' h' + hour);        /* the hour of the day goes by the race's own number, as in the other sports: the same on every phone, and as in the waiting room */ root.innerHTML = '<canvas></canvas><canvas class="last" hidden></canvas><div class="mat" hidden></div><header><span class="rnd"></span><button class="snd"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z" fill="currentColor"/><path class="w" d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.8a7.4 7.4 0 0 1 0 10.4"/><path class="m" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button><button class="out" aria-label="Leave">&times;</button></header><div class="tick" aria-hidden="true"></div><div class="tally" hidden aria-live="polite"><p><strong></strong><span></span></p><p><strong></strong><span></span></p></div><div class="words" aria-live="polite"></div><button class="again" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.4-5.3M5 4.5v4.2h4.2"/></svg>Replay</button><div class="ask" hidden></div><p class="reel" hidden></p><div class="sheet" hidden></div>';
    if (o.cup) root.classList.add(o.like ? 'landed' : 'incup'); var zero = o.zero || 0;        /* like: the place as the van came to it (ride.js), and zero: when its clock began, so that the picture goes on without a change */ o.root.appendChild(root); var $ = function (s) { return root.querySelector(s); }, words = $('.words'), ask = $('.ask'), sheet = $('.sheet'), mat = $('.mat'), again = $('.again'), tock = $('.tick'), tally = $('.tally'), reel = $('.reel'), started = null, before = $('.last'), V = new S.venue($('canvas'), { reduced: reduced, angle: 10, hour: hour, like: o.like || window.Waiting && Waiting.venue(o.sport || 'aerials', hour) });
    var now = o.now || Date.now, beat = 0, stood = 0, skip = '', wanted = {}, shared = function () { return !!ev.shared; };
    function main(p) { return COLOURS[ev.people.map(function (q) { return q.id; }).indexOf(p.id) % COLOURS.length]; } function suit(p) { var c = main(p); return { main: c, trim: TRIM[c] }; } function name(p) { return p.id === me && p.n !== 'You' ? p.n + ' (you)' : p.n; }
    var H = S.show ? S.show({ ev: ev, me: me, V: V, R: R, root: root, words: words, sound: sound, reduced: reduced, now: function () { return now(); }, send: function (k, r, v) { if (o.send) o.send(k, r, v); }, shared: shared, say: say, head: function (s) { head(s); }, on: function (k) { on(k); }, paper: paper, main: main, suit: suit, dot: dot, el: el, nth: nth, short: short, place: place, title: function () { return title; } }) : null;        // a sport whose turn is not one jump (Basketball) draws it itself, and takes its own taps
    function dot(p) { var d = el('i', p.id === me ? 'dot own' : 'dot'); d.style.background = main(p); return d; }
    function say(key, build) { if (last.words === key) return; last.words = key; words.textContent = ''; words.className = 'words'; if (build) build(words); }
    function put(e, on) { if (e.hidden === on) e.hidden = !on; }
    function paper(on) { if (on) { mat.classList.remove('gone'); put(mat, true); } else if (!mat.hidden) { if (reduced) put(mat, false); else mat.classList.add('gone'); } }        // the edge of a replay goes as it came, together with the picture in it
    mat.addEventListener('animationend', function () { if (mat.classList.contains('gone')) { mat.classList.remove('gone'); mat.hidden = true; } });

    /* ---------- the questions: the game's own, on the game's own answer buttons ---------- */
    function begin(r) {
      used = []; for (var k = 0, qs; k <= r; k++) { qs = o.deal ? o.deal(k) : R.deal(o.bank, ev.seed + '|' + k, used, kit, o.season, ev.asked); qs.forEach(function (q) { used.push(q.id); }); } var was = kit.store.get('aerials', null), hits = was && was.k === ev.seed + '|' + r ? was.hits : [];        // after a reload: on from the question they had reached
      quiz = { r: r, i: hits.length, right: hits.filter(Boolean).length, hits: hits, qs: qs, at: hits.map(function () { return 0; }), t0: performance.now(), over: false }; if (kit.remember) kit.remember(qs.map(function (q) { return q.id; })); if (o.send) o.send('sofar', r, quiz.right); next();
    }
    function next() {
      if (!quiz || quiz.over) return; if (quiz.i >= quiz.qs.length) return finish(); quiz.open = quiz.i; var q = quiz.qs[quiz.i]; if (o.spare && !Mix.has(q)) { quiz.qs = quiz.qs.slice(); q = quiz.qs[quiz.i] = o.spare(quiz.r, quiz.i, q); } var opts = kit.deal(q), at = quiz.i; ask.textContent = '';
      var top = el('div', 'prog'), h = el('h2', q.q.length > 84 ? 'long' : '', q.q), pic = o.deal && Mix.drawing(q), box = el('div', 'opts' + (pic || opts.every(function (a) { return a.t.length <= 13; }) ? ' two' : '')); for (var i = 0; i < (R.asks ? R.asks(quiz.r) : ev.asked); i++) top.appendChild(el('i', i < quiz.hits.length ? quiz.hits[i] ? 'y' : 'n' : i === at ? 'on' : '')); var c = el('span', 'left'); top.appendChild(c); quiz.clock = c;
      opts.forEach(function (a) { var b = el('button', 'choice', a.t); b.onclick = function () {
        if (quiz.over || quiz.i !== at || still()) return; quiz.i++; quiz.hits.push(a.ok); quiz.at.push(now()); if (a.ok) quiz.right++; kit.store.set('aerials', { k: ev.seed + '|' + quiz.r, hits: quiz.hits }); if (o.send) o.send('sofar', quiz.r, quiz.right); sound.wake(); sound.play(a.ok ? 'right' : 'wrong'); if (pic && q.pic.kind === 'image') h.textContent = q.fact; Glasses.tell(h, q); [].forEach.call(box.children, function (x, k) { x.disabled = true; x.classList.add(opts[k].ok ? 'right' : x === b ? 'wrong' : 'dim'); }); top.children[at].className = a.ok ? 'y' : 'n'; var then = now() + (a.ok ? HOLD.right : HOLD.wrong), mine = quiz, n = quiz.undone; (function due() { var w = then - now(); if (!alive || quiz !== mine || quiz.undone !== n) return; if (w <= 0 && !still()) next(); else setTimeout(due, Math.max(20, Math.min(200, w))); })(); }; box.appendChild(b); });
      ask.appendChild(top); if (pic) ask.appendChild(pic); ask.classList.toggle('seen', !!pic); var said = el('div', 'quest'); said.appendChild(el('p', 'topic', window.Titles ? Titles.of(q) : '')); said.appendChild(h); Glasses.fit(h, q, box); ask.appendChild(said); ask.appendChild(box); put(ask, true); ask.classList.remove('in'); void ask.offsetWidth; ask.classList.add('in');
    }
    function finish() { if (quiz.over) return; quiz.over = true; if (!shared()) ev.right[quiz.r][me] = quiz.right; put(ask, false); if (o.send) o.send('right', quiz.r, quiz.right); }

    /* ---------- what a person can do while watching ---------- */
    function where() { return R.where(ev, now()); }
    root.addEventListener('pointerdown', function (e) {
      if (still()) return; sound.wake(); var bar = e.target.closest('header button'), held = performance.now() - e.timeStamp; if (!(held > 0 && held < 30000)) held = 0; if (bar) return;        /* the signs at the top are always what they say, in the middle of a turn too */ if (e.target.closest('button, .sheet, .ask')) return; var made = now() - held, then = R.where(ev, made); if (tapped(then) || starting(then, made)) return; if (own) { own = null; return; } var w = where(); if (!w || w.phase !== 'jump' && w.phase !== 'again') return;
      if (w.asked || w.phase === 'again') { skip = w.phase + w.r + w.slot.i; return; }             // back to the scores, on this phone only: the others are still watching
    });
    // w: what was on when the finger came down. A page that stood still hears of it later, perhaps when the turn is over: it counts as made then
    function tapped(w) {
      if (H) return H.tap(w);
      if (!w || w.phase !== 'jump' || w.slot.p.id !== me || w.replay || ev.tap[w.r][me] !== undefined) return false; var err = Math.round((w.own - w.slot.aim) * 1000) / 1000; if (err < -A.SOON || err > A.LATE) return false;       // nerves, high in the air, cost nothing
      ev.tap[w.r][me] = err; if (o.send) o.send('tap', w.r, err); felt = { key: w.r + '|' + w.slot.i, at: w.own }; sound.play('felt'); if (navigator.vibrate) navigator.vibrate(12); return true;        // answered at once, here only: felt, and not how well
    }
    // Their own turn, and they start it: two taps, anywhere, the second no later than R.PAIR after the first. Each is answered at once, here only. What counts is when the finger came down, so that the go is as far from it on every phone.
    // Two fingers coming down together are one tap. One tap too many is nothing at all: they are on their way, and a landing is not due for a long time
    function starting(w, made) {
      if (!w || w.phase !== 'jump' || w.slot.p.id !== me || w.own >= 0 || ev.deaf || ev.start[w.r][me] !== undefined) return false; var key = w.r + '|' + w.slot.i, first = ready && ready.key === key && made - ready.made <= AerialRules.PAIR * 1000 ? ready : null, one = AerialRules.TAPS === 1;
      if (first && made - first.made < 40 || one && w.stood < 0.35) return true;          // with one tap: not the one that was meant for the picture before
      sound.play('felt'); if (navigator.vibrate) navigator.vibrate(12); if (!first) ready = { key: key, made: made, at: performance.now() }; if (!first && !one) return true;
      ev.start[w.r][me] = Math.round(made); if (o.send) o.send('start', w.r, ev.start[w.r][me], Math.round(w.slot.rest * 1000)); return true;
    }
    // how far they are in their knees after the first tap: at once, until the second is too late, and then slowly back
    function set(key) { if (!ready || ready.key !== key) return 0; var t = (performance.now() - ready.at) / 1000, e = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }; return ev.start[key.split('|')[0]][me] !== undefined ? 1 : e(t / 0.14) * (1 - e((t - AerialRules.PAIR) / 0.45)); }
    // no tap: say so, so that nobody waits for it, as soon as this page has run for a moment, however late that is and whatever is on by then
    function untapped() {
      if (performance.now() <= stood) return; if (H) { H.idle(); return; } for (var r = 0; r < ev.rounds; r++) { if (!ev.go[r] || ev.tap[r][me] !== undefined) continue; var q = R.round(ev, r).slots.filter(function (s) { return s.p.id === me; })[0]; if (q && now() > ev.go[r] + (q.from + q.aim + A.LATE) * 1000) { ev.tap[r][me] = null; if (o.send) o.send('tap', r, null); } }
    }
    // anyone may ask, once for each jump, and everybody sees it: at the end of the turn, or, asked for later than that, at the end of the round
    again.onclick = function () { var w = where(); if (!w || w.phase !== 'jump' || ev.again[w.r][w.slot.p.id] !== undefined || wanted[w.r + w.slot.p.id]) return; var asked_ = w.r + w.slot.p.id; wanted[asked_] = 1; setTimeout(function () { delete wanted[asked_]; }, 6000); if (shared()) o.send('again', w.r, w.slot.p.id); else ev.again[w.r][w.slot.p.id] = now(); };
    function watch(q) { if (!reduced) own = { q: q, L: R.full(q.jump, q.card && q.card[0].view), t0: performance.now() }; }              // on this phone alone
    function out() { if (o.done) o.done(); else close(); }        /* whoever opened it closes it, when the next picture is ready to take its place */  $('.out').onclick = o.leave || out; if (o.leave && !o.cup && !o.pause && window.Hold) { $('.out').innerHTML = Hold.bars; $('.out').classList.add('bars'); $('.out').setAttribute('aria-label', 'Menu'); } var snd = $('.snd'); function mute() { snd.classList.toggle('off', !sound.on); snd.setAttribute('aria-label', sound.on ? 'Turn the sound off' : 'Turn the sound on'); snd.setAttribute('aria-pressed', sound.on); } snd.onclick = function () { sound.set(!sound.on); mute(); }; mute(); sound.wake();        // the waiting room's sound is already allowed to play: borrow it, so that the first count is heard before anybody taps here

    /* ---------- from one picture to the next ----------
       There is one way, everywhere: the picture before stays, and thins out over the one that follows. Nothing slides, nothing cuts. It is the last frame, copied once, and belongs to no clock. */
    function on(k) { if (last.on === k) return; if (last.on && !reduced && V.c.width) { before.width = V.c.width; before.height = V.c.height; if (H) before.style.height = V.c.style.height; before.getContext('2d').drawImage(V.c, 0, 0); before.hidden = false; before.classList.remove('go'); void before.offsetWidth; before.classList.add('go'); } last.on = k; }
    before.addEventListener('animationend', function () { before.hidden = true; });

    /* ---------- a replay: a postcard. The whole picture, and only a thin edge of paper, so nobody takes it for the real thing ---------- */
    // Asked for less motion it is a photograph: the one moment of it (m.mid)
    function film(q, c) { if (H) { H.film(q, c); return; } var m = c.m, u = reduced ? m.mid : c.u; if (V.jump !== q.jump) V.jump = q.jump; V.heights = V.marks = null; root.classList.toggle('pale', m.view === 'over' || m.view === 'above'); var s = reduced ? m.from + (m.to - m.from) * u : c.now; var j = q.jump, shut = j.shut; j.again = true; j.shut = false; V.now = s; V.draw(m.clock(s), suit(q.p), V.plate(m, u)); j.again = false; j.shut = shut; V.now = null; }        // again: by the jump's own seconds. now: so that clouds, flags and water, too, keep one speed
    function plate(q, c) { var was = [V.party, V.guests, V.free]; V.party = V.guests = V.free = null; film(q, c); V.party = was[0]; V.guests = was[1]; V.free = was[2]; paper(true); }
    var title = ''; function head(s) { if (last.head !== s) { last.head = s; $('.rnd').textContent = s; } }

    /* ---------- the standings, on the game's paper ---------- */
    function won(L) { var T = L.filter(function (x) { return x.place === 1; }).sort(function (a, b) { return (b.p.id === me) - (a.p.id === me); }).map(function (x) { return x.p.n; }); return T.length > 1 ? names(T) + ' share first' : T[0] === 'You' ? 'You win' : T[0] + ' wins'; }
    function sharpest(r, full) { var n = function (p) { var t = 0; for (var i = full ? 0 : r; i <= r; i++) t += ev.right[i][p.id] || 0; return t; }, most = Math.max.apply(null, ev.people.map(n)), T = ev.people.filter(function (p) { return n(p) === most; }).map(function (p) { return p.n; }); return most ? 'Most right answers: ' + (T.length > 3 ? T.length + ' people' : names(T)) + ', ' + most + (full && ev.rounds > 1 ? ' of ' + (R.ALL || ev.asked * ev.rounds) : '') + '.' : 'A hard round for everybody.'; }        // now that all have jumped, and not before
    function standings(r, full) {
      var L = R.table(ev, r, R.ids(ev)), h = el('h2', '', full ? won(L) : 'After round ' + (r + 1)), ol = el('ol'); sheet.textContent = ''; sheet.className = 'sheet' + (full ? ' final' : ''); sheet.appendChild(h);
      // from the last place up to the first, a breath apart. After one round the mark is the total, and is written once
      L.forEach(function (x, at) { var li = el('li', x.p.id === me ? 'mine' : ''), m = el('span', 'marks'); li.style.animationDelay = (0.45 + (L.length - 1 - at) * Math.min(0.22, 1.2 / L.length)).toFixed(2) + 's'; li.appendChild(el('b', '', x.place)); li.appendChild(dot(x.p)); li.appendChild(el('span', 'who', x.marks.length > 2 ? x.p.n : name(x.p))); x.marks.forEach(function (v, i) { var e = el(reduced ? 'span' : 'button', '', pts(v)); if (!reduced) { e.setAttribute('aria-label', 'Watch ' + x.p.n + ', round ' + (i + 1) + ' again'); e.onclick = function () { watch(R.round(ev, i).slots.filter(function (s) { return s.p.id === x.p.id; })[0]); }; } m.appendChild(e); }); if (r) { li.appendChild(m); li.appendChild(el('strong', '', pts(x.total))); } else { li.appendChild(el('span')); m.className = 'marks only'; li.appendChild(m); } ol.appendChild(li); }); sheet.appendChild(ol);
      var note = (full ? sharpest(r, full) : '') + (!reduced && (full || !r) ? ' ' + S.again : ''); if (note) sheet.appendChild(el('p', '', note)); if (full) { var b = el('button', 'primary', o.next || 'Done'); b.onclick = out; sheet.appendChild(b); } else { sheet.go = el('button', 'primary next', 'Start round ' + (r + 2)); sheet.go.onclick = function () { if (ev.next[r] || started === r) return; started = r; setTimeout(function () { if (alive && started === r && !ev.next[r]) started = null; }, 6000); if (shared()) o.send('next', r); else ev.next[r] = now() + R.COUNT * 1000; }; sheet.appendChild(sheet.go); }
    }

    /* ---------- the clock in the sky: 3, 2, 1, go before each sprint, with the tones every race starts with; then the last ten seconds, silent down to five ---------- */
    function countIn(w) {
      var lead = w.phase === 'ready' ? w.left : w.phase === 'table' ? w.left : 0, on = w.phase === 'sprint' && quiz && quiz.r === w.r && !quiz.over, left = on ? secs(w.r) - w.t : 0, n = lead > 0 && lead <= 3 ? Math.ceil(lead) : on && w.t < 0.9 ? 'Go' : left > 0 && left <= 10 ? Math.ceil(left) : '';
      if (lead > 0.05 && lead <= 3.3 && !fired.count) { fired.count = 1; sound.play('count', lead); }
      if (tock.textContent === String(n)) return; tock.textContent = n; tock.classList.remove('go'); void tock.offsetWidth; if (n !== '') tock.classList.add('go'); if (left > 0 && left <= 5) sound.play('tick');
    }
    function cue(k, t, at, what, arg) { if (t >= at && !fired[k]) { fired[k] = 1; if (t < at + 0.35) sound.play(what, arg); } }

    // a phone that cannot keep up draws a little less finely, changing over only while nothing moves
    var beat = 0, slow = 0, seen = 0; function pace() { var n = performance.now(), g = n - beat; beat = n; if (g < 200) { seen++; if (g > 25) slow++; } }
    function ease() { if (seen > 200 && slow / seen > 0.2 && V.dpr > 1.5) V.cap = Math.max(1.5, V.dpr - 0.5); seen = slow = 0; }

    /* ---------- one frame ---------- */
    function frame() {
      if (!alive) return; raf = requestAnimationFrame(frame); if (!still()) rest = 0; else if (rest++ > 2) return; var tick = performance.now(); if (tick - beat > 120) stood = tick + 120; beat = tick;        /* the page has stood still: a tap may be waiting that was made in time */ pace(); V.resize(); if (o.tick) o.tick(); untapped(); var w = where(), t = performance.now() / 1000 - zero; if (!w) return; var key = w.phase + w.r + (w.slot ? w.slot.i : ''); if (key !== last.key) { last.key = key; fired = {}; last.words = null; root.dataset.phase = w.phase; } title = w.phase === 'medals' ? '' : S.rounds ? S.rounds[w.r] : ev.rounds > 1 ? 'Round ' + (w.r + 1) + ' of ' + ev.rounds : S.name;
      if (own && (w.phase === 'table' ? w.left !== null : w.phase !== 'medals')) own = null;        // the next round has been called: back to the group
      if (own) { var c = R.cut(own.L, performance.now() / 1000 - own.t0 / 1000); if (c) { on('own' + own.t0 + c.i); root.classList.add('alone'); head('Tap to go back'); plate(own.q, c); return; } own = null; } root.classList.remove('alone'); if (w.phase === 'medals' && o.cup && tail) { if (tail.off) on('tail'); } else if (w.phase !== 'jump' && w.phase !== 'again') { head(title); on(w.phase === 'table' ? 'table' : w.phase + w.r); } if (w.phase !== 'sprint') countIn(w);
      if (w.phase !== 'jump') { root.classList.remove('bye'); if (w.phase !== 'again') paper(false); put(again, false); put(tally, false); V.heights = null; slotOn = null; } if (w.phase !== 'table') { put(reel, false); last.reel = null; V.free = null; root.classList.remove('stay', 'pale'); } if (w.phase !== 'table' && w.phase !== 'medals') { put(sheet, false); last.sheet = null; } if (w.phase !== 'medals' && V.party) V.podium(null); V.marks = null;
      if (w.phase !== 'sprint' && !ask.hidden) put(ask, false);

      if (o.tips) { var due = w.phase === 'ready' ? 0 : H && w.phase === 'table' && w.left !== null && w.r < ev.rounds - 1 ? w.r + 1 : -1; if (!page) { page = new Howto.Slot(root); page.met = t; page.skip = function (k) { if (o.skip) o.skip(+k.slice(1)); }; }        // the page before a sport (howto.js): once, and in Basketball once before each round, which are three games
        page.show(due < 0 || !due && t - page.met < 0.9 ? '' : 't' + due, w.left, function () { return Howto.page(o.sport || 'aerials', { asked: ev.asked, rounds: ev.rounds, r: due, cup: o.cupTip }); }, !H || due === ev.rounds - 1 ? o.sport || 'aerials' : ''); }
      if (H) H.rest(w); if (w.phase === 'ready') { V.draw(t, null, V.empty('dawn', Math.max(0, w.t) * 0.12), true); say('ready', function (e) { e.appendChild(el('h1', '', S.begin || (ev.asked === 5 ? 'Five questions' : 'Ten questions'))); e.appendChild(el('p', '', 'Everybody answers at once. ' + S.more)); if (ev.people.length > 1) { var c = el('p', 'yours'); c.appendChild(dot({ id: me })); c.appendChild(document.createTextNode('This is your colour, on every phone.')); e.appendChild(c); } }); return; }
      if (w.phase === 'sprint') {
        if (!quiz || quiz.r !== w.r) begin(w.r); V.draw(t, null, V.empty('dawn', w.t * 0.12), true); countIn(w); var left = Math.max(0, secs(w.r) - w.t); if (left <= 0) finish(); if (quiz.clock) { var c2 = Math.ceil(left); if (quiz.shown !== c2) { quiz.shown = c2; quiz.clock.textContent = Math.floor(c2 / 60) + ':' + String(c2 % 60).padStart(2, '0'); } }
        if (quiz.over) { var wait = ev.people.filter(function (p) { return p.id !== me && (ev.wait ? ev.wait.indexOf(p.id) >= 0 : ev.right[w.r][p.id] === undefined); }); say('done' + wait.length, function (e) { e.appendChild(el('h1', '', quiz.right + ' right')); e.appendChild(el('p', '', wait.length ? 'Nobody else can see that yet. Still answering: ' + names(wait.map(function (p) { return p.n; })) + '.' : 'Everybody is done.')); }); } else say('none'); return;
      }
      if (w.phase === 'gather') {            // nobody knows how anybody did; the mountain comes into view, and the order is read out
        V.draw(t, null, V.empty('arrive', reduced ? 1 : Math.min(1, w.t / (w.show.pace.gather - 0.6))), true); cue('g', w.t, 0, 'gather'); var n = Math.floor((w.t - 0.8) / ((w.show.pace.gather - 3.4) / ev.people.length)) + 1; say('gather', function (e) { e.classList.add('list'); e.appendChild(el('p', '', w.r === ev.rounds - 1 && w.r ? S.final || 'Last round. ' + S.last : w.r ? S.last : 'In this order')); w.show.order.forEach(function (p) { var s = el('span', 'nm'); s.appendChild(dot(p)); s.appendChild(document.createTextNode(name(p))); e.appendChild(s); }); }); [].forEach.call(words.querySelectorAll('.nm'), function (s, i) { s.classList.toggle('in', i < n); }); return;
      }
      if (w.phase === 'jump') { if (H) H.turn(w); else turn(w, t); return; }
      if (w.phase === 'again') { if (tail) tail.off = true; say('encore'); if (w.replay && skip !== 'again' + w.r + w.slot.i) { on('again' + w.i + w.replay.i); head(w.slot.p.n + ', asked for again'); plate(w.slot, w.replay); } else { on('wait'); head(title); paper(false); V.party = null; V.draw(t, null, V.empty('end'), true); } return; }
      if (w.phase === 'table') {              // the round again, above the standings, until somebody starts the next one
        if (last.sheet !== w.r) { last.sheet = w.r; standings(w.r); root.classList.add('stay'); root.classList.toggle('many', ev.people.length > 6); put(sheet, true); say('table'); }
        root.style.setProperty('--free', (V.W > V.H && V.H <= 500 ? V.H : V.H - sheet.offsetHeight) + 'px');
        var g = R.gallery(ev, w.r, w.show, w.t), side = V.W > V.H && V.H <= 500, w0 = side ? V.W - sheet.offsetWidth : V.W, h0 = side ? V.H : V.H - sheet.offsetHeight; if (!V.free || V.free.w !== w0 || V.free.h !== h0 - 44) V.free = { top: 44, w: w0, h: h0 - 44 }; if (last.reel !== g.i) on('table' + g.i); film(g.slot, g);
        if (last.reel !== g.i) { last.reel = g.i; reel.textContent = ''; if (g.slot) { reel.appendChild(dot(g.slot.p)); reel.appendChild(el('b', '', g.slot.p.n)); } } put(reel, true);
        var b = sheet.go, says = w.left !== null ? 'Round ' + (w.r + 2) + ' starts in ' + Math.max(1, Math.ceil(w.left)) : started === w.r ? 'Starting' : 'Start round ' + (w.r + 2), off = !w.open || started === w.r || w.left !== null;
        b.classList.toggle('up', w.open || w.left !== null); if (b.disabled !== off) b.disabled = off; if (b.textContent !== says) b.textContent = says; return;
      }
      if (w.phase === 'medals' && o.cup) { put(sheet, false); say('over'); V.party = null; if (tail) { rests(t); return; } V.draw(t, null, V.empty('end'), true); return; }        // in a cup the podium comes at the end of it, and what this sport was worth is said by the cup
      if (w.phase === 'medals') { cue('m', w.t, 0, 'medals'); if (!V.party) V.podium(R.table(ev, w.r, R.ids(ev)).slice(0, 8).map(function (x) { return Object.assign(suit(x.p), { place: x.place }); }), 0); V.party = w.t; V.draw(t, null, V.empty('end', V.W > V.H ? 0.62 : Math.min(0.46, (V.H - sheet.offsetHeight) / V.H * 0.86)), true); say('medals'); if (last.sheet !== 'end') { last.sheet = 'end'; standings(w.r, true); put(sheet, true); } }
    }

    /* ---------- one athlete's turn ---------- */
    // The highest so far in this round, as a dashed line across the sky, in the colour of whoever set it; and this one's own height, once they are over the top. Higher, and theirs becomes the line.
    function sky(q, w) {
      var j = q.jump, best = R.highest(w.show, q.i), top = j.show ? j.show(j.wait + j.runs + j.apex) : j.lift + j.apex, label = function (L) { return L.length > 2 ? L.length + ' people' : names(L.map(function (p) { return p.n; })); };
      return { best: best && { y: best.high, c: main(best.by[0]), n: label(best.by), all: label(best.by.concat(q.p)) }, own: { y: j.high, now: best && w.own < top ? j.com(Math.max(0, j.time(w.own) - j.wait - j.runs))[1] : j.high, x: j.com(j.apex)[0], c: main(q.p), n: q.p.n }, more: !best || q.right > best.right, same: !!best && q.right === best.right, come: (w.own - j.lift + 1.0) / 0.6, past: w.own - top };
    }
    // In a cup, once the last mark has been read, the picture stays where it is, breathing, until the next sport: not one more place, with nobody in it, for the two or three seconds in between
    var page = null, tail = null; function rests(t) { var a = tail.at, d = t - tail.t; V.heights = null; V.marks = Object.assign({}, tail.marks, { up: -9 }); V.draw(Math.max(tail.T, Math.min(tail.T + d, tail.over)), tail.suit, tail.c, null, Object.assign({}, a, { own: a.own + d, air: a.air + d, gone: a.gone === undefined ? undefined : a.gone + d, out: a.out + d })); }
    // The mark. The judges and the athlete in one quiet picture, and the sum in the sky above them: 9, less 0.3 for the landing, and the card goes up with 8.7 on it. The card is the answer.
    // The first round says what the two numbers are. A perfect landing takes nothing, and says so in words: there are no noughts to be read
    function mark(q, w, res, T, at) {
      var c = V.stage(), n = w.step, cost = q.right * 10 - res.mark, a = tally.children[0], b = tally.children[1], key = w.r + '|' + q.i + '|' + n + '|' + res.mark; V.marks = { say: short(res.mark), on: w.mark, up: reduced ? (w.card >= 0 ? 9 : -9) : Math.min(w.card, at.end - w.own - 0.04), glad: res.grade === 0 && q.right > 0 }; V.heights = null; V.draw(T, suit(q.p), c, null, at); tail = { t: performance.now() / 1000 - zero, T: T, over: (res.j || q.jump).over + 5, suit: suit(q.p), c: c, at: at, marks: V.marks };
      put(tally, n > 0); if (last.tally === key) return; last.tally = key; tally.style.setProperty('--x', Math.round(c.left) + 'px'); tally.style.setProperty('--y', Math.round(c.sky) + 'px'); tally.classList.toggle('done', n > 2);
      a.children[0].textContent = q.right; tally.classList.toggle('ten', q.right > 9); a.children[1].textContent = w.r ? '' : q.right === 1 ? 'right answer' : 'right answers'; b.className = (cost ? 'less' : 'less none') + (n > 1 && q.right > 0 ? ' in' : ''); b.children[0].textContent = cost ? '\u2212\u2009' + pts(cost) : S.say(res.j || q.jump, 0).toLowerCase(); b.children[1].textContent = w.r || !cost ? '' : S.cost || 'landing';
    }
    // where that leaves them, among those who have jumped, and by how much. Whoever goes first has nobody to be compared with, and is not
    function place(q, w) {
      var L = R.table(ev, w.r, w.show.order.slice(0, q.i + 1).map(function (p) { return p.id; }), true), x = L.filter(function (y) { return y.p.id === q.p.id; })[0], over = q.i === w.show.slots.length - 1, end = over && w.r === ev.rounds - 1, best = L.filter(function (y) { return y !== x; }), by;
      if (!best.length) return ''; by = short(Math.abs(x.total - best[0].total)); best = names(best.filter(function (y) { return y.total === best[0].total; }).map(function (y) { return y.p.n; }));
      return x.place > 1 ? nth(x.place) + ', ' + by + ' behind ' + best : x.tied ? 'Level with ' + best : (end ? 'Wins by ' : 'Takes the lead by ') + by;
    }

    // What is on the screen follows the event's clock but for one thing: if word of the landing is not here when the snow should clear, this phone goes on showing what everybody saw, which promises nothing,
    // and what is left is then played a shade quicker, so that they come to rest here when they do for everybody else. With no word for too long (q.give) it is a fall. Should a tap turn up after that, the picture dissolves into what it was.
    var anew = 0, late;
    // Word of a start takes a while, and until it is here a phone shows them standing. Then it shows what came after a little faster until it has caught up: by the go if that can be done without a rush (word within about 1.4 s), and before the take-off in any case. A start that turns out to be later than what was shown (it never
    // reached the scoreboard) dissolves into the truth, and so does one with no time left to catch up in. Gives how far this phone is behind, in seconds
    function behind(q, w, key) {
      var j = q.jump, s = shift, e; if (!s || s.key !== key) { shift = { key: key, from: q.from, lag: 0, now: 0 }; return 0; }
      if (s.from !== q.from) { var showed = w.stood + q.turn - s.from - s.now, lag = w.own - Math.max(0, showed), calm = j.calm || j.wait, by = calm - w.own > 0.55 * lag ? calm : j.lift - 0.3; s.from = q.from; s.lag = 0; if (lag > 0.06 && by - w.own > 0.25 && !reduced) { s.lag = lag; s.at = w.own; s.long = Math.min(by - w.own, Math.max(0.3, lag * 1.5)); } else if (Math.abs(lag) > 0.06 && (w.own > 0 || showed > 0)) anew++; }
      if (!s.lag) return s.now = 0; e = Math.min(1, (w.own - s.at) / s.long); if (e >= 1) { s.lag = 0; return s.now = 0; } return s.now = s.lag * (1 - e * e * (3 - 2 * e));
    }
    function turn(w) {
      var q = w.slot, j = q.jump, mine = q.p.id === me, key = w.r + '|' + q.i, less = behind(q, w, key), since = w.own - q.shown, told = j.tells === undefined ? j.touch : j.tells, news = j.quiet ? 'none' : 'e' + (j.told ? j.err : null), T, g, out;
      if (slotOn !== key || V.jump !== j && !w.replay && !V.reelOf) { ease(); slotOn = key; open_ = since > 0.25 && !j.quiet ? 0 : null; V.film(j); V.reelOf = j; laid = null; } if (V.reelOf !== j) { V.film(j); V.reelOf = j; laid = null; }
      if (open_ === null && since >= 0) { if (j.quiet) late = key; if ((!j.quiet || w.own >= q.give) && (late !== key || w.own > j.touch + 0.3)) open_ = since; } var all = q.rest - q.shown; out = open_ === null ? -1 : Math.min(since, (since - open_) * Math.min(1.7, all / Math.max(0.1, all - open_))); if (j.shut !== out < 0) { j.shut = out < 0; j.wet = null; } j.breath = w.stood; j.set = mine ? set(key) : 0; T = out < 0 ? Math.min(w.t - less, j.touch) : Math.min(told + out, j.over + 5);
      if (out >= 0 && laid !== news) { if (laid !== null && !(laid === 'none' && !j.told)) { anew++; V.film(j); } V.reveal(); laid = news; }
      // live; the postcard; the judges. And, asked for, two more
      var ours, res = R.result(ev, w.r, q.p), left = w.asked && skip === 'jump' + w.r + q.i, stage = w.mark >= 0 && out >= 0, at = { own: w.own - less, air: w.stood, gone: w.own < j.touch ? undefined : w.own - j.touch, out: out, felt: mine && felt && felt.key === key ? w.own - felt.at : -1, end: left ? q.long : q.plain }; ours = w.replay && !left && out >= 0; on(key + '~' + anew + (ours ? 'film' + w.asked + w.replay.i : stage ? 'mark' : 'live')); head(!ours ? title : w.asked ? 'Tap to go back' : '');
      root.classList.toggle('bye', !reduced && stage && !ours && w.own > at.end - 0.4);          // the card goes down, the words go with it, and then it is somebody else's turn
      if (!ours) { paper(false); root.classList.remove('pale'); } if (!stage || ours) { V.marks = null; if (!stage) put(tally, false); }
      if (ours) plate(q, w.replay); else if (stage) mark(q, w, res, T, at);
      else { V.heights = out < 0 ? sky(q, w) : null; V.draw(T, suit(q.p), null, false, at); }
      g = res.grade; var tell = A.TELL;          // when the words and the crowd may say how it went: the body first, and at one moment for all six grades, early and late alike
      cue('h', w.stood, 0, 'hush'); cue('s1', w.own - less, 0, 'step'); cue('s2', w.own - less, R.BEAT, 'step'); cue('p', w.own - less, j.wait, 'push', j.lift - w.own); cue('a', w.own, j.lift, 'air', j.touch - j.lift); if (!(out > 0 && g === 5 && j.tells !== undefined)) cue('s', w.own, j.touch, 'snow'); cue('o', out, 0, 'out', g); cue('c', out, tell, 'crowd', g); [0, 1, 2].forEach(function (i) { if (i !== 1 || q.right) cue('k' + i, w.mark, w.show.pace.steps[i], 'card', i); }); if (!g && q.right) cue('kk', w.card, 0.1, 'mark');
      var asked = ev.again[w.r][q.p.id] !== undefined || !!wanted[w.r + q.p.id], lastUp = q.i === w.show.slots.length - 1; put(again, !ours && !reduced && stage && (asked ? !q.again || w.own < q.askAt : w.own < q.plain - (lastUp && shared() ? 1.7 : 0.1) && (w.own < q.askBy - 0.9 || w.show.encore.length < R.ENCORES))); var says = !asked ? 'Replay' : ev.again[w.r][q.p.id] !== undefined ? 'Replay to come' : 'Asking'; if (again.disabled !== asked) again.disabled = asked; if (again.lastChild.textContent !== says) again.lastChild.textContent = says;       // it can be asked for once the judges are there; it plays when the mark has been seen
      if (stage && w.card > 0.45 && place(q, w)) say('told' + q.i + res.mark, function (e) { e.classList.add('told'); e.appendChild(el('h1', '', q.p.n)); e.appendChild(el('p', 'big', place(q, w))); });
      else if (out > tell) { var dumb = stage && !g && q.right > 0; say('land' + q.i + g + dumb, function (e) { if (stage) e.classList.add('told'); e.appendChild(el('h1', '', q.p.n)); e.appendChild(el('p', 'big', dumb ? '' : S.say(j, g))); }); }          // a perfect landing the sky says itself
      else if (w.own > j.lift + 0.5) say('air' + q.i, function (e) { e.appendChild(el('h1', '', q.p.n)); e.appendChild(el('p', 'big', j.trick.say)); });
      else say('up' + q.i, function (e) { e.appendChild(el('h1', '', mine ? 'Your turn' : q.p.n)); e.appendChild(el('p', 'big', mine ? '' : w.r ? nth(R.table(ev, w.r - 1, R.ids(ev)).filter(function (x) { return x.p.id === q.p.id; })[0].place) + ' so far' : '')); });
      if (last.words === 'up' + q.i && mine) { var line = w.own < 0 && !ev.deaf ? AerialRules.TAPS === 1 ? 'Tap to go.' : 'Tap twice to go.' : S.tap, big = words.querySelector('.big'); if (big && big.textContent !== line) { if (!big.style.minHeight) { big.textContent = S.tap; big.style.minHeight = big.offsetHeight + 'px'; } big.textContent = line; big.style.animation = 'none'; void big.offsetWidth; big.style.animation = ''; } }          // one thing to do at a time: how to start, and once they have, how to land. The longer line has its room from the beginning, so that nothing moves
    }
    /* ---------- it is paused (hold.js): the last picture stays and nothing moves ----------
       v: it stands still, or goes on. A question that was open is taken back, and another comes in its place (o.other): a pause is no time to think */
    // what this phone did after t did not happen: a pause had begun there, and it had not heard (back_ in together.js). Questions that were answered are not asked again
    function undo(t) {
      for (var r = 0, q; r < ev.rounds; r++) { var x = ev.tap[r][me]; if (x === undefined || ev.at[r][me] !== undefined || !ev.go[r]) continue; q = R.round(ev, r).slots.filter(function (s) { return s.p.id === me; })[0]; if (q && ev.go[r] + (q.from + q.aim + (x === null ? A.LATE : x)) * 1000 > t) { delete ev.tap[r][me]; felt = null; } }
      if (H && H.undo) H.undo(t); for (r = 0; r < ev.rounds; r++) if (ev.start[r][me] > t) delete ev.start[r][me]; ready = null;        // nor did a start of their own, or the first of its two taps: they stand there as before, and start when it goes on
      var w = where(); if (quiz && w && w.r < quiz.r) { quiz = null; kit.store.set('aerials', null); put(ask, false); return; }        // it had begun a round that nobody else has: that round begins anew when its time comes, and asks what is in force then
      if (!quiz || w_sprint() !== quiz.r) return; var n = quiz.at.filter(function (x) { return x <= t; }).length, was = quiz.hits.length, k; if (n === was && !quiz.over && quiz.open < n) return;
      for (k = n + 1; k <= Math.min(quiz.open, quiz.qs.length - 1); k++) quiz.qs[k] = o.other && o.other(quiz.r, k) || quiz.qs[k];
      quiz.at.length = n; quiz.hits = quiz.hits.slice(0, n); quiz.i = n; quiz.right = quiz.hits.filter(Boolean).length; quiz.undone = (quiz.undone || 0) + 1; if (n < quiz.qs.length) { quiz.over = false; quiz.open = quiz.back = n; } kit.store.set('aerials', { k: ev.seed + '|' + quiz.r, hits: quiz.hits }); if (o.send) o.send(quiz.over ? 'right' : 'sofar', quiz.r, quiz.right);
    }
    function w_sprint() { var w = where(); return w && w.phase === 'sprint' ? w.r : -1; }        // the questions that are on by the clock as it is now
    function still() { return !!o.still && o.still(); } var rest = 0;
    function held(v) {
      var b = sound.band, no = function () { /* closed meanwhile */ }; if (b && alive) { b.out.gain.setTargetAtTime(v ? 0 : 0.8, b.c.currentTime, 0.1); if (!v && sound.on) b.c.resume().catch(no); }
      if (v) { if (quiz && !quiz.over && quiz.open === quiz.i) quiz.back = quiz.i; return; } if (b) b.hush(); fired.count = 0; ready = null;        // a first tap from before the pause is forgotten
      if (quiz && !quiz.over && quiz.back === quiz.i) { quiz.qs[quiz.i] = o.other && o.other(quiz.r, quiz.i) || quiz.qs[quiz.i]; next(); } if (quiz) quiz.back = -1;
    }
    function close() { if (!alive) return; alive = false; cancelAnimationFrame(raf); root.remove(); sound.rest(); }
    frame(); return { held: held, undo: undo, close: close, where: where, ev: ev, quiz: function () { return quiz; }, watch: watch, venue: V };
  }
  /* ---------- how high ----------
     Painted in the sky, behind everything that moves, by a call from the venue's own draw. V.heights: from sky(), above. V.spot(x, y): where a point of the flight is in the picture. */
  function heights(V, x) {
    var h = V.heights, W = V.W, k = Math.max(0, Math.min(1, h.come)), u = Math.max(0, h.past), grow = 1 - Math.exp(-u / 0.28), size = Math.max(13, Math.min(17, W / 27)), from = Math.max(0, V.spot(0.4, 0)[0]), own = V.spot(h.own.x, h.own.y), ink = '#fff';        /* by day the line is dark, unless it stands so high that the sky is deep there. That is settled once for each jump, when the line comes */
    if (h.best && V.ink) { if (V.inked !== V.jump) { V.inked = V.jump; V.dark = V.spot(0, h.best.y)[1] > V.inkFrom; } if (V.dark) ink = V.ink; } else if (V.ink) ink = V.ink;
    function line(y, c, n, a, x0, x1) {
      if (a <= 0.01) return; var d = 9, g = 15, i; y = Math.round(y) + 0.5; x.globalAlpha = a; x.lineCap = 'butt'; function dashes(y, c, w) { x.beginPath(); for (i = Math.floor(x0 / g) * g; i < x1; i += g) if (i >= x0 - 0.1) { x.moveTo(i, y); x.lineTo(Math.min(x1, i + d), y); } x.strokeStyle = c; x.lineWidth = w; x.stroke(); } if (V.ink && c !== ink) dashes(y + 2, V.ink, 2); dashes(y, c, V.ink && c !== ink ? 3 : 2);
      if (n) { x.font = '500 ' + size + 'px Jost, sans-serif'; x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.strokeStyle = ink !== '#fff' ? 'rgba(255,255,255,.30)' : 'rgba(24,35,80,.55)'; x.lineWidth = 3; var e = y - 6 - size < 50 ? W - 104 : W - 14; x.strokeText(n, e, y - 6); x.fillStyle = ink; x.fillText(n, e, y - 6);        /* the moon, too, may stand behind it; and a line as high as the two buttons has its name beside them */ } x.globalAlpha = 1;
    }
    // Going through the line, they take it up with them: it leaves the old mark, turns to their colour, and stays where they stopped. The old one stays behind, faint
    var over = h.best && h.more ? Math.max(0, Math.min(1, (h.own.now - h.best.y) / 0.45)) : 0; if (h.best && h.past > 0 && h.more) over = 1;
    x.save(); if (h.best) line(V.spot(0, h.best.y)[1], ink, over > 0.6 && Math.abs(V.spot(0, h.own.now)[1] - V.spot(0, h.best.y)[1]) < 21 ? '' : h.same && u > 0.25 ? h.best.all : h.best.n, 0.92 * k * (1 - 0.70 * over), from, W);
    if (over) line(V.spot(0, h.own.now)[1], h.own.c, u > 0.2 ? h.own.n : '', 0.95 * over, from, W);
    else if (u > 0 && h.more) line(own[1], h.own.c, u > 0.35 ? h.own.n : '', 0.95 * grow, own[0] + (from - own[0]) * grow, own[0] + (W - own[0]) * grow);
    else if (u > 0) { x.globalAlpha = grow; x.strokeStyle = h.own.c; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(own[0] - 15 * grow, own[1]); x.lineTo(own[0] + 15 * grow, own[1]); x.stroke(); }
    x.restore();
  }
  window.Aerials = { heights: heights, open: open, Sound: Sound, COLOURS: COLOURS, SPORTS: SPORTS };
})();
