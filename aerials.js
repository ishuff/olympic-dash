/* Olympics Dash, Aerials: the event on one phone. It holds no rules and no scenery: AerialRules says what is on at this moment, Venue draws it, and this
   puts the words and buttons over it and passes on the three things a person can do: answer, tap, and ask to see it again.
   Aerials.open({ root, kit, bank, season, ev, me, now, send, done, leave })   ev: from AerialRules.begin, shared by everybody.   now(): the shared time.   send(kind, round, value): tell the others.
   What a phone may show while there are still people to jump: how this athlete did, and the standings among those who have jumped. Never the best score, nor anything about somebody still to come. */
(function () {
  'use strict';
  var COLOURS = ['#e8623f', '#f2b84b', '#6fd0c0', '#b99aef', '#7dbdf2', '#a9d46c', '#f29dc0', '#cdb083'], TRIM = { '#e8623f': '#cfe3f7' };      // one each, in the order they joined, the same on every phone. The game's own, without the cream, which is lost on snow, and nobody in white and red
  var HOLD = { right: 650, wrong: 1500 }, WHAT = { leave: 'Off the ramp', fall: 'The way down', twist: 'The twists', shape: 'In the air', whole: 'The whole flight', snow: 'The snow', hand: 'The hand', tumble: 'The fall', sit: 'Quite all right' };
  /* The sport: its rules, its jump, its place, and its words. This is Aerials; another sport brings a card of its own (diving.js), and Aerials.open({ sport }) picks it.
     say: what a landing is called. sounds: its own in place of some of those below. A venue that has no second camera of its own (V.reveal) names a view for it here:
     second: that view; back: how long before the touch it takes up again; hide: what hides the first one, and answers the tap. */
  var SPORTS = { aerials: { name: 'Aerials', rules: AerialRules, jump: AerialJump, venue: Venue, say: function (j, g) { return AerialJump.GRADES[g].say; }, more: 'The more you get right, the better you jump.', last: 'The leader jumps last.', tap: 'Tap as your skis meet the snow.', yours: 'Your landing', again: 'Tap a mark to watch that jump again.' } };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function nth(n) { return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }
  function pts(v) { return (v / 10).toFixed(1); }
  function off(v) { return v ? '\u2212' + pts(v) : '0'; }
  function names(L) { return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1]; }

  /* ---------- sound: wind, skis, quiet, snow. Made with the game's own band; nothing plays while it is muted ---------- */
  function Sound(kit) { this.kit = kit; this.on = kit.store.get('sound', true) !== false; this.band = null; }
  Sound.prototype.wake = function () { if (!this.on || !window.__music) return; if (!this.band && window.__music.running && window.__music.running()) { this.lent = true; this.band = new window.__music.Band(window.__music.running()); this.band.out.gain.value = 0.8; } if (!this.band) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.band = new window.__music.Band(new C()); this.band.out.gain.value = 0.8; } if (this.band.c.state !== 'running') { var p = this.band.c.resume(); if (p) p.catch(function () { /* the next tap tries again */ }); } };
  Sound.prototype.set = function (on) { this.on = on; this.kit.store.set('sound', on); if (on) this.wake(); else if (this.band) this.band.c.suspend(); };
  Sound.prototype.play = function (what, k) {
    var b = this.band, t; if (!b || !this.on || b.c.state !== 'running') return; t = b.c.currentTime + 0.01;
    if (this.own && this.own[what]) { this.own[what](b, t, k); return; }
    if (what === 'hush') { b.hiss(t, 3.2, 0.020, 'bandpass', 420, 300, 0.5, 1.2); }                                                                      // a crowd holding its breath, far down the hill
    if (what === 'push') { b.hiss(t, 0.55, 0.06, 'bandpass', 2600, 1500, 0.2, 0.10); b.hiss(t + 0.45, k, 0.075, 'bandpass', 900, 2300, 0.15, k * 0.8); }              // skis on packed snow, faster and faster
    if (what === 'air') { b.hiss(t, 0.22, 0.05, 'highpass', 2200, 4200, 0.4, 0.01); b.hiss(t + 0.1, k, 0.030, 'bandpass', 520, 760, 0.7, k * 0.45); }              // and then almost nothing: the wind
    if (what === 'snow') { b.hiss(t, 1.3, 0.16, 'lowpass', 2600, 420, 0.5, 0.012); b.drum(t, 0.20, 70); b.hiss(t + 0.15, 1.8, 0.05, 'bandpass', 2300, 900, 0.3, 0.2); }
    if (what === 'felt') { b.drum(t, 0.16, 92); b.hiss(t, 0.5, 0.07, 'lowpass', 1500, 380, 0.4, 0.01); }                                                              // the snow taking their weight
    if (what === 'out') b.hiss(t, 1.5, 0.07, 'bandpass', 2300, 900, 0.3, 0.06);
    if (what === 'crowd') { [560, 900, 1300].forEach(function (f, i) { b.hiss(t + i * 0.07, 2.6, [0.085, 0.065, 0.05, 0.035, 0.028, 0.034][k], 'bandpass', f, f * (k > 3 ? 0.7 : 1.12), 0.8, k > 3 ? 0.10 : 0.45); }); if (k > 3) b.strings([53, 60], t, 1.2, 0.018, 700); }
    if (what === 'card') b.piano([65, 69, 72][k], t, 0.5, 0.075, (k - 1) * 0.3); if (what === 'mark') b.strings([53, 60, 65, 69], t, 1.6, 0.020, 900);
    if (what === 'tick') { var g = b.env(t, 0.006, 0.26, 0.16, 0.05); g.connect(b.out); [[1, 1], [2, 0.16], [3, 0.10]].forEach(function (p) { var o = b.c.createOscillator(), v = b.c.createGain(); v.gain.value = p[1]; o.frequency.value = 880 * p[0]; o.connect(v); v.connect(g); o.start(t); o.stop(t + 0.24); }); }        // the same short tone as the start
    if (what === 'count' && b.count) b.count(k);
    if (what === 'right') b.piano(77, t, 0.3, 0.05, 0.1); if (what === 'wrong') b.piano(53, t, 0.3, 0.05, -0.1);
    if (what === 'gather') { b.strings([46, 53, 58, 62], t, 3.4, 0.026, 800); [65, 70, 74, 77].forEach(function (n, i) { b.piano(n, t + 1.0 + i * 0.75, 1.2, 0.05, i * 0.2 - 0.3); }); }
    if (what === 'medals') { b.strings([46, 53, 58, 62, 65], t, 5, 0.030, 1100); [70, 74, 77, 82, 77, 82].forEach(function (n, i) { b.piano(n, t + 0.6 + i * 0.5, 1.4, 0.07, i * 0.12 - 0.3); }); }
  };

  function open(o) {
    var S = SPORTS[o.sport || 'aerials'], R = S.rules, A = S.jump;
    var ev = o.ev, kit = o.kit, me = o.me, sound = new Sound(kit), used = [], quiz = null, last = { key: '' }, own = null, alive = true, raf = 0, slotOn = null, fired = {}, laid = null, open_ = null, felt = null, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    sound.own = S.sounds; var hour = ((+ev.id || 0) % 3 + 3) % 3, root = el('section', (S.look ? 'aerials ' + S.look : 'aerials') + ' h' + hour);        /* the hour of the day goes by the race's own number, as in the other sports: the same on every phone, and as in the waiting room */ root.innerHTML = '<canvas></canvas><div class="mat" hidden><p><b></b><span></span></p></div><header><span class="rnd"></span><button class="snd"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4l5-4v13l-5-4H4z"/><path class="w" d="M16 9c1.6 1.8 1.6 4.2 0 6M18.6 6.6c3 3.2 3 7.6 0 10.8"/><path class="m" d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg></button><button class="out" aria-label="Leave">&times;</button></header><div class="tick" aria-hidden="true"></div><div class="tally" hidden aria-live="polite"><p class="n"><strong></strong><span>/10</span></p><p class="w"></p></div><figure class="print" hidden><canvas></canvas><figcaption></figcaption></figure><div class="words" aria-live="polite"></div><button class="again" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.4-5.3M5 4.5v4.2h4.2"/></svg>Replay</button><div class="ask" hidden></div><p class="reel" hidden></p><div class="sheet" hidden></div>';
    o.root.appendChild(root); var $ = function (s) { return root.querySelector(s); }, words = $('.words'), ask = $('.ask'), sheet = $('.sheet'), mat = $('.mat'), again = $('.again'), tock = $('.tick'), tally = $('.tally'), reel = $('.reel'), started = null, print = $('.print'), small = null, V = new S.venue($('canvas'), { reduced: reduced, angle: 10, hour: hour });
    var now = o.now || Date.now, beat = 0, stood = 0, skip = '', wanted = {}, shared = function () { return !!ev.shared; };
    function main(p) { return COLOURS[ev.people.map(function (q) { return q.id; }).indexOf(p.id) % COLOURS.length]; } function suit(p) { var c = main(p); return { main: c, trim: TRIM[c] }; } function name(p) { return p.id === me && p.n !== 'You' ? p.n + ' (you)' : p.n; }
    function dot(p) { var d = el('i', p.id === me ? 'dot own' : 'dot'); d.style.background = main(p); return d; }
    function say(key, build) { if (last.words === key) return; last.words = key; words.textContent = ''; words.className = 'words'; if (build) build(words); }
    function put(e, on) { if (e.hidden === on) e.hidden = !on; }

    /* ---------- the questions: the game's own, on the game's own answer buttons ---------- */
    function begin(r) {
      used = []; for (var k = 0, qs; k <= r; k++) { qs = R.deal(o.bank, ev.seed + '|' + k, used, kit, o.season); qs.forEach(function (q) { used.push(q.id); }); } var was = kit.store.get('aerials', null), hits = was && was.k === ev.seed + '|' + r ? was.hits : [];        // after a reload: on from the question they had reached
      quiz = { r: r, i: hits.length, right: hits.filter(Boolean).length, hits: hits, qs: qs, t0: performance.now(), over: false }; if (kit.remember) kit.remember(qs.map(function (q) { return q.id; })); if (o.send) o.send('sofar', r, quiz.right); next();
    }
    function next() {
      if (!quiz || quiz.over) return; if (quiz.i >= quiz.qs.length) return finish(); var q = quiz.qs[quiz.i], opts = kit.deal(q), at = quiz.i; ask.textContent = '';
      var top = el('div', 'prog'), h = el('h2', q.q.length > 84 ? 'long' : '', q.q), box = el('div', 'opts' + (opts.every(function (a) { return a.t.length <= 13; }) ? ' two' : '')); for (var i = 0; i < R.ASKED; i++) top.appendChild(el('i', i < quiz.hits.length ? quiz.hits[i] ? 'y' : 'n' : i === at ? 'on' : '')); var c = el('span', 'left'); top.appendChild(c); quiz.clock = c;
      opts.forEach(function (a) { var b = el('button', 'choice', a.t); b.onclick = function () {
        if (quiz.over || quiz.i !== at) return; quiz.i++; quiz.hits.push(a.ok); if (a.ok) quiz.right++; kit.store.set('aerials', { k: ev.seed + '|' + quiz.r, hits: quiz.hits }); if (o.send) o.send('sofar', quiz.r, quiz.right); sound.wake(); sound.play(a.ok ? 'right' : 'wrong'); [].forEach.call(box.children, function (x, k) { x.disabled = true; x.classList.add(opts[k].ok ? 'right' : x === b ? 'wrong' : 'dim'); }); top.children[at].className = a.ok ? 'y' : 'n'; setTimeout(next, a.ok ? HOLD.right : HOLD.wrong); }; box.appendChild(b); });
      ask.appendChild(top); ask.appendChild(h); ask.appendChild(box); put(ask, true); ask.classList.remove('in'); void ask.offsetWidth; ask.classList.add('in');
    }
    function finish() { if (quiz.over) return; quiz.over = true; if (!shared()) ev.right[quiz.r][me] = quiz.right; put(ask, false); if (o.send) o.send('right', quiz.r, quiz.right); }

    /* ---------- what a person can do while watching ---------- */
    function where() { return R.where(ev, now()); }
    root.addEventListener('pointerdown', function (e) {
      sound.wake(); if (e.target.closest('button, .sheet, .ask')) return; if (own) { own = null; return; } var w = where(); if (!w || w.phase !== 'jump' && w.phase !== 'again') return;
      if (w.asked || w.phase === 'again') { skip = w.phase + w.r + w.slot.i; return; }             // back to the scores, on this phone only: the others are still watching
      if (w.slot.p.id !== me || w.replay || ev.tap[w.r][me] !== undefined) return; var held = performance.now() - e.timeStamp, err = Math.round((w.own - (held > 0 && held < 4000 ? held / 1000 : 0) - w.slot.aim) * 1000) / 1000; if (err < -A.SOON || err > A.LATE) return;       // nerves, high in the air, cost nothing
      ev.tap[w.r][me] = err; if (o.send) o.send('tap', w.r, err); felt = { key: w.r + '|' + w.slot.i, at: w.own }; sound.play('felt'); if (navigator.vibrate) navigator.vibrate(12);        // answered at once, here only: felt, and not how well
    });
    // anyone may ask, once for each jump, and everybody sees it: at the end of the turn, or, asked for later than that, at the end of the round
    again.onclick = function () { var w = where(); if (!w || w.phase !== 'jump' || ev.again[w.r][w.slot.p.id] !== undefined || wanted[w.r + w.slot.p.id]) return; wanted[w.r + w.slot.p.id] = 1; if (shared()) o.send('again', w.r, w.slot.p.id); else ev.again[w.r][w.slot.p.id] = now(); };
    function watch(q) { if (!reduced) own = { q: q, L: R.full(q.jump), t0: performance.now() }; }              // on this phone alone
    function out() { close(); if (o.done) o.done(); } $('.out').onclick = o.leave || out; var snd = $('.snd'); function mute() { snd.classList.toggle('off', !sound.on); snd.setAttribute('aria-label', sound.on ? 'Turn the sound off' : 'Turn the sound on'); snd.setAttribute('aria-pressed', sound.on); } snd.onclick = function () { sound.set(!sound.on); mute(); }; mute(); sound.wake();        // the waiting room's sound is already allowed to play: borrow it, so that the first count is heard before anybody taps here

    /* ---------- the replay's own frame: a print in a mat, so nobody takes it for the real thing ---------- */
    function plate(q, c, note) { if (V.jump !== q.jump) V.jump = q.jump; var was = [V.party, V.guests, V.marks]; V.party = V.guests = V.marks = null; V.draw(c.t, suit(q.p), V.plate(c.m, c.u)); V.party = was[0]; V.guests = was[1]; V.marks = was[2]; put(mat, true); var k = q.p.id + c.m.what + note; if (last.mat !== k) { last.mat = k; mat.querySelector('b').textContent = c.m.say || WHAT[c.m.what]; mat.querySelector('span').textContent = note; } }

    // The same picture, made for the part of the screen the standings leave free. A plate is composed for the window in the mat (46 or 52 px from the top, 54 or 92 from the foot)
    function above(c) {
      var W = V.W, H = V.H, side = W > H && H <= 500, a = side ? 46 : 52, b = side ? 54 : 92, w = side ? W - sheet.offsetWidth : W, h = side ? H : H - sheet.offsetHeight, top = 44, f = Math.min(1, (h - top) / (H - a - b), w / (W - 28)), s = c.s * f, y = (a + H - b) / 2;
      return Object.assign({}, c, { s: s, x: c.x + (W - w) / 2 / s, y: c.y + (H / 2 - y) / c.s - (H / 2 - (top + h) / 2) / s });
    }

    /* ---------- the standings, on the game's paper ---------- */
    function won(L) { var T = L.filter(function (x) { return x.place === 1; }).sort(function (a, b) { return (b.p.id === me) - (a.p.id === me); }).map(function (x) { return x.p.n; }); return T.length > 1 ? names(T) + ' share first' : T[0] === 'You' ? 'You win' : T[0] + ' wins'; }
    function sharpest(r, full) { var n = function (p) { var t = 0; for (var i = full ? 0 : r; i <= r; i++) t += ev.right[i][p.id] || 0; return t; }, most = Math.max.apply(null, ev.people.map(n)), T = ev.people.filter(function (p) { return n(p) === most; }).map(function (p) { return p.n; }); return most ? 'Most right answers: ' + (T.length > 3 ? T.length + ' people' : names(T)) + ', ' + most + (full && ev.rounds > 1 ? ' of ' + R.ASKED * ev.rounds : '') + '.' : 'A hard round for everybody.'; }        // now that all have jumped, and not before
    function standings(r, full) {
      var L = R.table(ev, r, R.ids(ev)), h = el('h2', '', full ? won(L) : 'After round ' + (r + 1)), ol = el('ol'); sheet.textContent = ''; sheet.className = 'sheet' + (full ? ' final' : ''); sheet.appendChild(h);
      L.forEach(function (x) { var li = el('li', x.p.id === me ? 'mine' : ''), m = el('span', 'marks'); li.appendChild(el('b', '', x.place)); li.appendChild(dot(x.p)); li.appendChild(el('span', 'who', x.marks.length > 2 ? x.p.n : name(x.p))); x.marks.forEach(function (v, i) { var e = el(reduced ? 'span' : 'button', '', pts(v)); if (!reduced) { e.setAttribute('aria-label', 'Watch ' + x.p.n + ', round ' + (i + 1) + ' again'); e.onclick = function () { watch(R.round(ev, i).slots.filter(function (s) { return s.p.id === x.p.id; })[0]); }; } m.appendChild(e); }); li.appendChild(m); li.appendChild(el('strong', '', pts(x.total))); ol.appendChild(li); }); sheet.appendChild(ol);
      sheet.appendChild(el('p', '', sharpest(r, full) + (!reduced ? ' ' + S.again : ''))); if (full) { var b = el('button', 'primary', o.next || 'Done'); b.onclick = out; sheet.appendChild(b); } else { sheet.go = el('button', 'primary next', 'Start round ' + (r + 2)); sheet.go.onclick = function () { if (ev.next[r] || started === r) return; started = r; if (shared()) o.send('next', r); else ev.next[r] = now() + R.COUNT * 1000; }; sheet.appendChild(sheet.go); }
    }

    /* ---------- the clock in the sky: 3, 2, 1, go before each sprint, with the tones every race starts with; then the last ten seconds, silent down to five ---------- */
    function countIn(w) {
      var lead = w.phase === 'ready' ? w.left : w.phase === 'table' ? w.left : 0, on = w.phase === 'sprint' && quiz && quiz.r === w.r && !quiz.over, left = on ? R.SECS - w.t : 0, n = lead > 0 && lead <= 3 ? Math.ceil(lead) : on && w.t < 0.9 ? 'Go' : left > 0 && left <= 10 ? Math.ceil(left) : '';
      if (lead > 0.05 && lead <= 3.3 && !fired.count) { fired.count = 1; sound.play('count', lead); }
      if (tock.textContent === String(n)) return; tock.textContent = n; tock.classList.remove('go'); void tock.offsetWidth; if (n !== '') tock.classList.add('go'); if (left > 0 && left <= 5) sound.play('tick');
    }
    function cue(k, t, at, what, arg) { if (t >= at && !fired[k]) { fired[k] = 1; if (t < at + 0.35) sound.play(what, arg); } }

    // a phone that cannot keep up draws a little less finely, changing over only while nothing moves
    var beat = 0, slow = 0, seen = 0; function pace() { var n = performance.now(), g = n - beat; beat = n; if (g < 200) { seen++; if (g > 25) slow++; } }
    function ease() { if (seen > 200 && slow / seen > 0.2 && V.dpr > 1.5) V.cap = Math.max(1.5, V.dpr - 0.5); seen = slow = 0; }

    /* ---------- one frame ---------- */
    function frame() {
      if (!alive) return; raf = requestAnimationFrame(frame); var tick = performance.now(); if (tick - beat > 120) stood = tick + 120; beat = tick;        /* the page has stood still: a tap may be waiting that was made in time */ pace(); V.resize(); if (o.tick) o.tick(); var w = where(), t = performance.now() / 1000; if (!w) return; var key = w.phase + w.r + (w.slot ? w.slot.i : ''); if (key !== last.key) { last.key = key; fired = {}; last.words = null; root.dataset.phase = w.phase; $('.rnd').textContent = w.phase === 'medals' ? '' : ev.rounds > 1 ? 'Round ' + (w.r + 1) + ' of ' + ev.rounds : S.name; }
      if (own && (w.phase === 'table' ? w.left !== null : w.phase !== 'medals')) own = null;        // the next round has been called: back to the group
      if (own) { var c = R.cut(own.L, performance.now() / 1000 - own.t0 / 1000); if (c) { root.classList.add('alone'); plate(own.q, c, own.q.p.n + ' · tap to go back'); return; } own = null; } root.classList.remove('alone'); if (w.phase !== 'sprint') countIn(w);
      if (w.phase !== 'jump') { if (w.phase !== 'again') { put(mat, false); last.mat = null; } put(again, false); put(tally, false); put(print, false); V.heights = null; slotOn = null; } if (w.phase !== 'table') { put(reel, false); last.reel = null; root.classList.remove('stay', 'pale'); } if (w.phase !== 'table' && w.phase !== 'medals') { put(sheet, false); last.sheet = null; } if (w.phase !== 'medals' && V.party) V.podium(null); V.marks = null;
      if (w.phase !== 'sprint' && !ask.hidden) put(ask, false);

      if (w.phase === 'ready') { V.draw(t, null, V.empty('dawn', Math.max(0, w.t) * 0.12), true); say('ready', function (e) { e.appendChild(el('h1', '', 'Ten questions')); e.appendChild(el('p', '', 'Everybody answers at once. ' + S.more)); if (ev.people.length > 1) { var c = el('p', 'yours'); c.appendChild(dot({ id: me })); c.appendChild(document.createTextNode('This is your colour, on every phone.')); e.appendChild(c); } }); return; }
      if (w.phase === 'sprint') {
        if (!quiz || quiz.r !== w.r) begin(w.r); V.draw(t, null, V.empty('dawn', w.t * 0.12), true); countIn(w); var left = Math.max(0, R.SECS - w.t); if (left <= 0) finish(); if (quiz.clock) { var c2 = Math.ceil(left); if (quiz.shown !== c2) { quiz.shown = c2; quiz.clock.textContent = Math.floor(c2 / 60) + ':' + String(c2 % 60).padStart(2, '0'); } }
        if (quiz.over) { var wait = ev.people.filter(function (p) { return p.id !== me && (ev.wait ? ev.wait.indexOf(p.id) >= 0 : ev.right[w.r][p.id] === undefined); }); say('done' + wait.length, function (e) { e.appendChild(el('h1', '', quiz.right + ' right')); e.appendChild(el('p', '', wait.length ? 'Nobody else can see that yet. Still answering: ' + names(wait.map(function (p) { return p.n; })) + '.' : 'Everybody is done.')); }); } else say('none'); return;
      }
      if (w.phase === 'gather') {            // nobody knows how anybody did; the mountain comes into view, and the order is read out
        V.draw(t, null, V.empty('arrive', reduced ? 1 : Math.min(1, w.t / (w.show.pace.gather - 0.6))), true); cue('g', w.t, 0, 'gather'); var n = Math.floor((w.t - 1.2) / (3.4 / ev.people.length)) + 1; say('gather', function (e) { e.classList.add('list'); e.appendChild(el('p', '', w.r === ev.rounds - 1 && w.r ? 'Last round. ' + S.last : w.r ? S.last : 'In this order')); w.show.order.forEach(function (p) { var s = el('span', 'nm'); s.appendChild(dot(p)); s.appendChild(document.createTextNode(name(p))); e.appendChild(s); }); }); [].forEach.call(words.querySelectorAll('.nm'), function (s, i) { s.classList.toggle('in', i < n); }); return;
      }
      if (w.phase === 'jump') { turn(w, t); return; }
      if (w.phase === 'again') { say('encore'); if (w.replay && !reduced && skip !== 'again' + w.r + w.slot.i) plate(w.slot, w.replay, w.slot.p.n + ', asked for again'); else { put(mat, false); last.mat = null; V.party = null; V.draw(t, null, V.empty('end'), true); } return; }
      if (w.phase === 'table') {              // the round again, above the standings, until somebody starts the next one
        if (last.sheet !== w.r) { last.sheet = w.r; standings(w.r); root.classList.add('stay'); root.classList.toggle('many', ev.people.length > 6); put(sheet, true); say('table'); }
        root.style.setProperty('--free', (V.W > V.H && V.H <= 500 ? V.H : V.H - sheet.offsetHeight) + 'px');
        var g = R.gallery(ev, w.r, w.show, w.t), m = g.m, still = reduced ? m.mid : g.u; if (V.jump !== g.slot.jump) V.jump = g.slot.jump; V.draw(reduced ? m.from + (m.to - m.from) * still : g.t, suit(g.slot.p), above(V.plate(m, still)));
        if (last.reel !== g.i) { last.reel = g.i; root.classList.toggle('pale', m.view === 'over'); reel.textContent = ''; reel.appendChild(dot(g.slot.p)); reel.appendChild(el('b', '', g.slot.p.n)); reel.appendChild(el('span', '', m.say || WHAT[m.what])); } put(reel, true);
        var b = sheet.go, says = w.left !== null ? 'Round ' + (w.r + 2) + ' starts in ' + Math.max(1, Math.ceil(w.left)) : started === w.r ? 'Starting' : 'Start round ' + (w.r + 2), off = !w.open || started === w.r || w.left !== null;
        b.classList.toggle('up', w.open || w.left !== null); if (b.disabled !== off) b.disabled = off; if (b.textContent !== says) b.textContent = says; return;
      }
      if (w.phase === 'medals') { cue('m', w.t, 0, 'medals'); if (!V.party) V.podium(R.table(ev, w.r, R.ids(ev)).filter(function (x) { return S.everyone || x.place < 4; }).slice(0, S.everyone ? 8 : 5).map(function (x) { return Object.assign(suit(x.p), { place: x.place }); }), 0); V.party = w.t; V.draw(t, null, V.empty('end', V.W > V.H ? 0.62 : Math.min(0.46, (V.H - sheet.offsetHeight) / V.H * 0.86)), true); say('medals'); if (last.sheet !== 'end') { last.sheet = 'end'; standings(w.r, true); put(sheet, true); } }
    }

    /* ---------- one athlete's turn ---------- */
    // The highest so far in this round, as a dashed line across the sky, in the colour of whoever set it; and this one's own height, once they are over the top. Higher, and theirs becomes the line.
    function sky(q, w) {
      var j = q.jump, best = R.highest(w.show, q.i), top = j.show ? j.show(j.wait + j.runs + j.apex) : j.lift + j.apex, label = function (L) { return L.length > 2 ? L.length + ' people' : names(L.map(function (p) { return p.n; })); };
      return { best: best && { y: best.high, c: main(best.by[0]), n: label(best.by), all: label(best.by.concat(q.p)) }, own: { y: j.high, now: best && w.own < top ? j.com(Math.max(0, j.time(w.own) - j.wait - j.runs))[1] : j.high, x: j.com(j.apex)[0], c: main(q.p), n: q.p.n }, more: !best || q.right > best.right, same: !!best && q.right === best.right, come: (w.own - j.lift + 1.0) / 0.6, past: w.own - top };
    }
    // Beside the number a small print of the place: first the replay, then the three judges. It is a second, smaller picture of the same venue
    var beats = 0;
    function picture(q, w, g) {
      var P = w.show.pace, since = w.own - q.shown - P.coast, n = Math.max(0, Math.min(3, w.cards)), c = R.cards(q.right, g), taken = 0, i, k, all = c[0] + c[1] + c[2], shot, line; for (i = 0; i < n; i++) taken += c[i];
      put(tally, true); put(print, true); k = w.r + '|' + q.i + '|' + taken + '|' + n; if (last.tally !== k) { last.tally = k; tally.querySelector('strong').textContent = taken ? pts(q.right * 10 - taken) : q.right; tally.querySelector('.w').textContent = taken || n > 2 ? 'with the landing' : 'right answers'; }
      if (!small) small = new S.venue(print.querySelector('canvas'), { reduced: reduced, angle: 10, like: V }); small.resize(); if (!small.W || ++beats % 2) return;
      shot = !reduced && since < P.show ? R.cut(q.brief, Math.min(Math.max(0, since), q.brief.long - 0.001)) : null; if (small.jump !== q.jump) small.jump = q.jump;
      if (shot) { small.marks = null; small.draw(shot.t, suit(q.p), small.plate(shot.m, shot.u)); line = shot.m.say || WHAT[shot.m.what]; }
      else { small.marks = { v: c, say: off, up: w.up, gap: P.gap }; small.draw(performance.now() / 1000, null, small.bench(), true); line = n < 3 ? 'Judging the landing only' : S.say(q.jump, g) + (all ? ': ' + off(all) : ', nothing off'); }
      if (last.print !== line) { last.print = line; print.lastChild.textContent = line; }
    }

    // What is on the screen follows the event's clock but for one thing: if word of the landing is not here when the snow should clear, it holds a little longer on this phone, WAIT at most,
    // and what is left is then played a shade quicker until it has caught up. If there is still no word they ride out plainly.
    var WAIT = 0.6;
    function turn(w) {
      var q = w.slot, j = q.jump, mine = q.p.id === me, key = w.r + '|' + q.i, since = w.own - q.shown, news = j.quiet ? 'none' : 'e' + (j.told ? j.err : null), T, g, on, out;
      if (slotOn !== key || V.jump !== j && !w.replay && !V.reelOf) { ease(); slotOn = key; open_ = since > 0.25 ? 0 : null; V.film(j); V.reelOf = j; laid = null; j.heard = 0; } if (V.reelOf !== j) { V.film(j); V.reelOf = j; laid = null; }
      if (open_ === null && since >= 0 && (!j.quiet || since >= WAIT)) open_ = since; out = open_ === null ? -1 : Math.min(since, (since - open_) * 1.3); if (j.shut !== out < 0) { j.shut = out < 0; j.wet = null; } T = out < 0 ? S.second ? w.own : Math.min(w.t, j.touch) : Math.min(j.touch - (S.back || 0) + out, j.over + 5);
      if (out >= 0 && laid !== news) { if (laid === null || !S.second && !V.reel2) { if (V.reveal) V.reveal(!j.told && !j.quiet); } else { j.heard = Math.max(0, T - j.touch); V.landed(T); } laid = news; }
      if (mine && ev.tap[w.r][me] === undefined && w.own > q.aim + A.LATE && w.own < q.aim + 1.3 && performance.now() > stood) { ev.tap[w.r][me] = null; if (o.send) o.send('tap', w.r, null); }        // no tap: say so, so that nobody waits for it
      var ours, res = R.result(ev, w.r, q.p), left = w.asked && skip === 'jump' + w.r + q.i; ours = w.replay && w.asked && !reduced && !left && out >= 0; if (out >= 0 && w.own >= q.shown + w.show.pace.coast) picture(q, w, res.grade); else { put(tally, false); put(print, false); }
      if (ours) { if (j.heard) j.heard = 0; plate(q, w.replay, q.p.n + ' · tap to go back to the scores'); }
      else { put(mat, false); last.mat = null; on = { own: w.own, gone: w.own < j.touch ? undefined : w.own - j.touch, out: out, felt: mine && felt && felt.key === key ? w.own - felt.at : -1 }; V.heights = out < 0 ? sky(q, w) : null; if (S.second) { V.draw(T, suit(q.p), out >= 0 ? S.second : undefined); S.hide(V, on, j, main(q.p)); } else V.draw(T, suit(q.p), null, false, on); }
      g = res.grade; cue('h', w.own, 0, 'hush'); cue('p', w.own, j.wait, 'push', j.runs); cue('a', w.own, j.lift, 'air', j.touch - j.lift); cue('s', w.own, j.touch, 'snow'); cue('o', out, 0, 'out', g); cue('c', out, 0.35, 'crowd', g); [0, 1, 2].forEach(function (i) { cue('k' + i, w.own, q.cards + i * w.show.pace.gap, 'card', i); });
      var asked = ev.again[w.r][q.p.id] !== undefined || !!wanted[w.r + q.p.id], lastUp = q.i === w.show.slots.length - 1; put(again, !ours && !reduced && out > 0.5 && (asked ? !q.again || w.own < q.askAt : w.own < q.plain - (lastUp && shared() ? 1.7 : 0.1) && (w.own < q.askBy - 0.9 || w.show.encore.length < R.ENCORES))); var says = !asked ? 'Replay' : ev.again[w.r][q.p.id] !== undefined ? 'Replay to come' : 'Asking'; if (again.disabled !== asked) again.disabled = asked; if (again.lastChild.textContent !== says) again.lastChild.textContent = says;       // it can be asked for as soon as they are down; it plays when the marks have been seen
      if (w.told) say('told' + q.i + res.mark, function (e) {
        e.classList.add('score'); var a = el('div', 'one'), L = R.table(ev, w.r, w.show.order.slice(0, q.i + 1).map(function (p) { return p.id; }), true), my = L.filter(function (x) { return x.p.id === q.p.id; })[0], b = el('div', 'now'); a.appendChild(el('p', 'nm in', name(q.p))); a.appendChild(el('p', '', S.say(j, g)));
        var show = L.slice(0, 3); if (show.indexOf(my) < 0) show = L.slice(0, 2).concat(my); show.forEach(function (x) { var r = el('div', x === my ? 'row me' : 'row'); r.appendChild(el('b', '', x.place)); r.appendChild(dot(x.p)); r.appendChild(el('span', '', x.p.n)); r.appendChild(el('i', '', pts(x.total))); b.appendChild(r); }); e.appendChild(a); e.appendChild(b); });
      else if (out > (j.told && j.err < 0 ? 0.35 : A.LATE + 0.15)) say('land' + q.i + g, function (e) { e.appendChild(el('h1', '', q.p.n)); e.appendChild(el('p', 'big', S.say(j, g))); });
      else if (w.own > j.lift + 0.5) say('air' + q.i, function (e) { e.appendChild(el('h1', '', q.p.n)); e.appendChild(el('p', 'big', j.trick.say)); });
      else say('up' + q.i, function (e) { e.appendChild(el('h1', '', mine ? 'Your turn' : q.p.n)); e.appendChild(el('p', 'big', mine ? S.tap : w.r ? nth(R.table(ev, w.r - 1, R.ids(ev)).filter(function (x) { return x.p.id === q.p.id; })[0].place) + ' so far' : '')); });
    }
    function close() { if (!alive) return; alive = false; cancelAnimationFrame(raf); root.remove(); if (sound.band) { if (sound.lent) { sound.band.hush(); sound.band.out.disconnect(); } else sound.band.c.close(); } }
    frame(); return { close: close, where: where, ev: ev, quiz: function () { return quiz; }, watch: watch, venue: V };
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
  window.Aerials = { heights: heights, open: open, COLOURS: COLOURS, SPORTS: SPORTS };
})();
