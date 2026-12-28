/* Olympics Dash, Aerials: the rules. No drawing, no phone and no snow here, only what follows from the facts everybody agrees on.
   The facts (ev): who is in it, when it began, and for each round how many each got right (right), when the show may begin (go), when each tapped (tap),
   and whether somebody asked to see a jump again (again). When several phones play together each fact also carries the moment the scoreboard heard it (at, again),
   and whether it came in time is judged by that, so that every phone judges alike. Everything else, on every phone, is worked out from those: the marks,
   the order, which jump, and what should be on the screen at this moment. What is only skiing comes from SPORT: its jumps by worth, its grades, its moments. */
(function (root) {
  'use strict';
  function Rules(SPORT) { var root = {};            // one set of rules, made for a sport: the marks, the order and the programme are the same for all of them
  var ASKED = 10, SECS = 90, ROUNDS = 3;
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(s) { var h = 2166136261, i; s = String(s); for (i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; }

  /* ---------- the marks, in tenths, so that nothing is ever rounded ----------
     The mark is the right answers, out of ten, less what the judges take off for the landing. Nothing for a perfect one; at the worst nine tenths, so in a round no landing ever makes up for
     a right answer. That is the whole sum, and it is done in front of everybody: 9, and 0.3 off, is 8.7. How the others did, and how fast you answer, count for nothing.
     Three judges take it off between them. OFF: what each takes, for each landing. */
  var EACH = 10, OFF = [[0, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 2], [2, 3, 2], [3, 3, 3]];
  function cards(right, grade) { return right ? OFF[grade] : OFF[0]; }                 // with nothing right there is nothing to take from
  function mark(right, grade) { var c = cards(right, grade); return EACH * right - c[0] - c[1] - c[2]; }

  // Which jump: by the right answers alone, nine for each. The last line is only for ten out of ten. How high it goes is the sport's own, and by the same number (plan.right)
  function tier(right) { var T = SPORT.TIERS, i = T.length - 1; while (T[i][0] > 9 * right) i--; return i; }
  // people who do equally well are given different jumps of the same worth for as long as there are some, and a different one again next round
  function trick(ev, r, p) { var of = function (q) { return tier(ev.right[r][q.id] || 0); }, mine = of(p), same = ev.people.filter(function (q) { return of(q) === mine; }), L = SPORT.TIERS[mine][1]; return L[(Math.floor(hash(ev.seed + 'line' + mine) * L.length) + r + same.indexOf(p)) % L.length]; }

  /* ---------- the questions: ten each round, the same for everybody on the same level ----------
     kit: rank and tune, from the game. used: ids already asked in this event. */
  var CLIMB = [1, 1, 2, 1, 2, 2, 3, 2, 2, 3];
  function deal(bank, seed, used, kit, season) {
    var topics = {}, answers = {}, had = {}; used.forEach(function (id) { had[id] = 1; });
    return CLIMB.map(function (lv, i) {
      var want = kit.tune(lv, hash(seed + 'lv' + i)), best = null, bc = Infinity, quarter = Math.floor(hash(seed + 'q') * 4);
      bank.forEach(function (q) { if (had[q.id]) return; var c = Math.abs(kit.rank(q) - want) * 60 + (season && q.season !== season ? 1500 : 0) + (topics[q.topic] ? 90 : 0) + (answers[q.a[0]] ? 70 : 0) + (Math.floor(hash('quarter' + q.id) * 4) === quarter ? 0 : 50) + hash(seed + q.id); if (c < bc) { bc = c; best = q; } });
      if (!best) return null; had[best.id] = topics[best.topic] = answers[best.a[0]] = 1; return best;
    }).filter(Boolean);
  }

  /* ---------- the running order and the standings ---------- */
  // the highest so far in this round, before turn i: whose, and how high. Everybody who shares it is named
  function highest(S, i) { var L = S.slots.slice(0, i), top = Math.max.apply(null, L.map(function (q) { return q.right; })); L = L.filter(function (q) { return q.right === top; }); return L.length ? { right: top, high: L[0].jump.high, by: L.map(function (q) { return q.p; }) } : null; }
  function result(ev, r, p) { var n = ev.right[r][p.id] || 0, g = SPORT.grade(verdict(ev, r, p)); return { right: n, grade: g, off: cards(n, g), mark: mark(n, g), trick: trick(ev, r, p) }; }
  // How the landing counts. Whoever does not tap falls: always, alone and between phones. While word is still on its way nothing is said and nothing decided is shown (jump.quiet; see turn, in
  // aerials.js), and if none has come when the postcard is due, that is no tap either. What the scoreboard has written down always counts, however late it comes, so a tap that was made is never lost.
  function verdict(ev, r, p) { var e = ev.tap[r][p.id]; return e === undefined ? null : e; }
  // the totals after some of the jumps of round r (jumped: their ids; only: leave out the others). Equal totals share a place; nothing breaks a tie.
  function table(ev, r, jumped, only) {
    var L = ev.people.map(function (p) { var o = { p: p, marks: [], total: 0, jumped: jumped.indexOf(p.id) >= 0 }, i; for (i = 0; i < r; i++) o.marks.push(result(ev, i, p).mark); if (o.jumped) o.marks.push(result(ev, r, p).mark); o.marks.forEach(function (m) { o.total += m; }); return o; }).filter(function (o) { return only ? o.jumped : o.marks.length; });
    L.sort(function (a, b) { return b.total - a.total || draw(ev, a.p) - draw(ev, b.p); }); L.forEach(function (o) { o.place = 1 + L.filter(function (q) { return q.total > o.total; }).length; o.tied = L.some(function (q) { return q !== o && q.total === o.total; }); }); return L;
  }
  function draw(ev, p) { return hash(ev.seed + 'draw' + p.id); }
  function ids(ev) { return ev.people.map(function (p) { return p.id; }); }
  // the first round by a draw; after that the leader goes last
  function order(ev, r) { return r ? table(ev, r - 1, ids(ev)).reverse().map(function (o) { return o.p; }) : ev.people.slice().sort(function (a, b) { return draw(ev, a) - draw(ev, b); }); }

  /* ---------- seeing it again ----------
     The sport says what is worth seeing again in a jump, best first. Each is a small film of its own, with a beginning, a middle and an end, and is never cut short: an empty sky, somebody
     crossing it, and the sky again. After the landing everybody sees one of them, the whole picture wide (the postcard). Asked for, there are two, in the order they happened. */
  /* Where the camera stands. The live jump has one place, the same for all. The replays are free, within a small family: every moment comes with the name of its angle (view), and an angle that
     was used in the last two replays counts for less than half. The same angle never comes twice in a row.
     What is left to chance the event's own seed decides, so every phone chooses the same. */
  function best(L, used, seed) { return L.map(function (m, i) { return { m: m, v: m.weight * (used.indexOf(m.view) >= 0 ? 0.45 : 1) * (0.88 + 0.24 * hash(seed + m.what + i)) }; }).sort(function (a, b) { return b.v - a.v; })[0].m; }
  // rare: a picture to be come upon, not expected (the moon). At most once in a round, and only for somebody who went high
  function postcard(j, most, used, seed) {
    var L = SPORT.moments(j).filter(function (m) { return !m.live && (m.long < most * 1.25 || m.weight > 5) && m.view !== used[0] && !(m.rare && used.indexOf(m.view) >= 0); }), m = Object.assign({}, best(L, used.slice(0, 2), seed));
    if (m.long > most) { m.rate *= m.long / most; m.long = most; } return run([m]);           // a little quicker, if there is less time, but whole
  }
  function full(j) { var L = SPORT.moments(j).filter(function (m) { return !m.live; }), a = L[0], b = L.filter(function (m) { return m.view !== a.view && !!m.land !== !!a.land; })[0]; L = [a].concat(b || []);        // the best, and with it one of the other kind: the flight and the landing
    var t = 0, k; L.forEach(function (m) { t += m.long; }); k = Math.max(1, t / 9); L.forEach(function (m) { m.rate *= k; m.long /= k; }); return run(L.sort(function (a, b) { return a.from - b.from; })); }
  /* While the standings are up: the round again, one jump after another, for as long as anybody watches. Everybody gets a turn before anybody comes back, the best of the round first, and
     whoever comes back is seen from another place. Every phone plays the same one at the same moment. */
  var REST = 0.35;
  function gallery(ev, r, S, t) {
    var G = S.reel || (S.reel = { L: [], end: 0, had: {}, used: S.slots.slice(-2).reverse().map(function (q) { return q.card[0].view; }) }), n = S.slots.length, i, c; if (!G.L.length) S.slots.forEach(function (q) { G.had[q.p.id] = { what: [q.card[0].what], view: q.card[0].view }; });        // first what nobody has seen yet
    while (G.end <= t && G.L.length < 4000) {
      var pass = Math.floor(G.L.length / n), last = G.L.length ? G.L[G.L.length - 1].slot : null; i = G.L.length % n;
      if (!i) { G.line = S.slots.slice().sort(function (a, b) { return pass ? hash(ev.seed + r + '~' + pass + a.p.id) - hash(ev.seed + r + '~' + pass + b.p.id) : result(ev, r, b.p).mark - result(ev, r, a.p).mark || a.i - b.i; }); if (n > 1 && G.line[0] === last) G.line.push(G.line.shift()); }
      var q = G.line[i], had = G.had[q.p.id] = G.had[q.p.id] || { what: [], view: '' }, all = SPORT.moments(q.jump), left = all.filter(function (m) { return had.what.indexOf(m.what) < 0; }); if (!left.length) { had.what = []; left = all; }
      var other = left.filter(function (m) { return m.view !== had.view; }); if (!other.length) other = all.filter(function (m) { return m.view !== had.view; }); if (other.length) left = other;
      other = left.filter(function (m) { return m.view !== G.used[0]; }); if (!other.length) other = all.filter(function (m) { return m.view !== G.used[0] && m.view !== had.view; }); if (other.length) left = other;        // and never two in a row from one place
      other = left.filter(function (m) { return !m.rare || G.used.indexOf(m.view) < 0; }); if (other.length) left = other;
      var m = Object.assign({}, best(left, G.used.slice(0, 2), ev.seed + r + q.p.id + pass)); had.what.push(m.what); had.view = m.view; G.used = [m.view].concat(G.used).slice(0, 9);
      G.L.push({ slot: q, m: m, at: G.end, long: m.long }); G.end += m.long + REST;
    }
    for (i = G.L.length - 1; i > 0 && G.L[i].at > t;) i--; c = G.L[i]; var u = clamp((t - c.at) / c.long, 0, 1); return { slot: c.slot, m: c.m, i: i, u: u, t: c.m.from + (c.m.to - c.m.from) * u };
  }
  if (SPORT.pace) { var ours = pace; pace = function (n, lead, r) { return SPORT.pace(ours(n, lead, r), n); }; }        // a sport may need pauses of its own (pace, below)
  function run(L) { var t = 0; L.forEach(function (m) { m.at = t; t += m.long; }); L.long = t; return L; }
  function cut(L, t) { if (!L.length || t < 0 || t >= L.long) return null; var i = L.length - 1; while (L[i].at > t) i--; return { m: L[i], i: i, t: L[i].from + (t - L[i].at) * L[i].rate, u: (t - L[i].at) / L[i].long }; }

  /* ---------- the programme: what is on, and since when. Seconds ----------
     More people, a quicker pace: the pauses give way, never the jump itself. No landing changes how long anything takes; only asking for a replay does.
     hush: poised, before the push. after: from the reveal to the mark. First they ride out, or tumble, live; then the postcard, for as long as it needs. A short one leaves more of the live
     picture, a long one less (live, at least), so the two together never tell how it went. Who sets the highest mark so far, who does very well and who closes the round is given a longer look (more):
     that follows from the right answers and the order alone. mark: the judges. steps: when the right answers stand in the sky, when what the landing cost comes
     beside them, and when the card goes up. The first round takes its time over it; after that everybody knows how it goes.
     A landing is two moments. The touch: the skis meet the snow, on every phone at once, and a cloud goes up. The reveal: VEIL seconds later, one cut to a camera lower on the hill, and they
     come out of it. The tap goes round to the other phones behind the snow. Nobody is ahead of anybody, and nothing before the cut says how it went. For that long the jump's own clock
     stands still, so whatever is measured in the jump's own seconds (the replays, the snow, the landing itself) knows nothing of the wait.
     The same for everybody and for every jump, practice included. VEIL is one number, and the scoreboard sends it.
     A sport says in jump.aim when the tap is due, if that is not the touch itself. What passes between the two is part of the pause: the clock stands still only for the rest of it, if any. */
  var VEIL = 1.5, LIVE = 1.7, MORE = 0.8, ASKBY = 1.3, ENCORES = 3;        // a replay fits in the turn if it was asked for this long before the end of it; and how many may wait for the end of the round
  function pace(n, veil, r) { var k = clamp((n - 4) / 4, 0, 1); return { ready: 3.6, gather: r ? lerp(5, 4.6, k) : lerp(7, 6, k), hush: lerp(1.15, 0.9, k), veil: veil || VEIL, live: LIVE, after: lerp(5.4, 5.1, k), more: MORE, mark: r ? lerp(2.8, 2.6, k) : lerp(3.5, 3.2, k), steps: r ? [0.25, 0.70, 1.20] : [0.35, 1.05, 1.80], table: lerp(5.5, 6.5, k) }; }
  function round(ev, r) {                              // laid out once the round's answers are in, and again whenever a landing or a request arrives
    var key = '', i; for (i = 0; i <= r; i++) key += JSON.stringify([ev.go[i], ev.right[i], ev.tap[i], ev.again[i]]); var old = (ev.shows = ev.shows || [])[r]; if (old && old.key === key) return old;
    var n = ev.people.length, P = pace(n, ev.veil, r), t = P.gather, S = ev.shows[r] = { key: key, pace: P, order: order(ev, r), slots: [], encore: [] }, late = [];
    var top = -1, used = r ? round(ev, r - 1).slots.slice(-2).reverse().map(function (q) { return q.card[0].view; }) : [];
    S.order.forEach(function (p, i) {
      var had = old && old.slots.filter(function (q) { return q.p.id === p.id; })[0], what = trick(ev, r, p), right = ev.right[r][p.id] || 0, j = had && had.trick === what && had.right === right ? had.jump : new SPORT.Jump({ trick: what, right: right, seed: Math.floor(hash(ev.seed + r + p.id) * 1e6), wait: P.hush });
      var e = ev.tap[r][p.id], ask = ev.again[r][p.id], q = { p: p, i: i, from: t, jump: j, trick: what, right: right, again: null };
      j.quiet = !!ev.shared && e === undefined; if (typeof e === 'number') { if (!(j.told && j.err === e)) j.land(e); } else if (j.told) { j.told = false; j.err = null; j.snow = null; }
      q.after = P.after + (right >= 9 || i && right > top || i === n - 1 ? P.more : 0); top = Math.max(top, right); q.card = postcard(j, q.after - P.live, used, ev.seed + r + p.id); used = [q.card[0].view].concat(used);
      q.aim = j.aim === undefined ? j.touch : j.aim; q.veil = Math.max(0, P.veil - (j.touch - q.aim)); q.shown = j.touch + q.veil; q.markAt = q.shown + q.after; q.cardAt = q.markAt - q.card.long; q.plain = q.long = q.markAt + P.mark; q.askBy = ev.shared ? q.plain - (i < n - 1 ? ASKBY : 0.8) : q.plain - 0.05;
      if (ask !== undefined) { if (ask <= ev.go[r] + (t + q.askBy) * 1000) { q.again = full(j); q.askAt = q.plain; q.over = q.askAt + q.again.long; q.long = q.over + 0.4; } else late.push([ask, q]); } S.slots.push(q); t += q.long;
    });
    var z = S.slots[n - 1], shut = ev.go[r] + (z.from + z.askBy) * 1000; late = late.filter(function (L) { return !ev.shared || L[0] <= shut; });        // the phones listen for requests until this moment. One that comes later counts for nobody: the standings are up, and must not be moved
    late.sort(function (a, b) { return a[0] - b[0]; }).slice(0, ENCORES).forEach(function (L) { var reel = full(L[1].jump); S.encore.push({ slot: L[1], reel: reel, from: t }); t += reel.long + 0.5; });      // asked for too late for its own turn: shown at the end of the round, before the standings
    S.tableAt = t; S.long = t + 2 * P.table; return S;        // the standings: a first look (P.table), then the button. They stay until somebody asks for the next round, and never less than two of those, however quick the first tap: somebody may still be reading
  }
  function where(ev, now) {
    var t0 = ev.startAt, r, P = pace(ev.people.length), t = (now - t0) / 1000; if (t < P.ready) return { phase: 'ready', r: 0, t: t, left: P.ready - t }; t0 += P.ready * 1000;
    for (r = 0; r < ev.rounds; r++) {
      if (!ev.go[r] || now < ev.go[r]) return { phase: 'sprint', r: r, t: (now - t0) / 1000, t0: t0 };
      var S = round(ev, r), k, q; t = (now - ev.go[r]) / 1000;
      if (t < S.pace.gather) return { phase: 'gather', r: r, t: t, u: t / S.pace.gather, show: S };
      k = S.slots.length - 1; q = S.slots[k]; if (t < q.from + q.long) { while (S.slots[k].from > t) k--; return Object.assign({ phase: 'jump', r: r, slot: S.slots[k], show: S }, scene(S.slots[k], t - S.slots[k].from, S.pace)); }
      if (t < S.tableAt) { k = S.encore.length - 1; while (S.encore[k].from > t) k--; q = S.encore[k]; return { phase: 'again', r: r, t: t - q.from, slot: q.slot, show: S, i: k, replay: cut(q.reel, Math.min(t - q.from, q.reel.long - 0.001)) }; }
      if (r === ev.rounds - 1) return { phase: 'medals', r: r, t: t - S.tableAt, show: S };
      t0 = ev.next[r] ? Math.max(ev.next[r], ev.go[r] + S.long * 1000) : Infinity;        // everybody's next questions start at this one moment
      if (now < t0) return { phase: 'table', r: r, t: t - S.tableAt, show: S, open: t - S.tableAt >= S.pace.table, left: t0 < Infinity ? (t0 - now) / 1000 : null };
    }
  }
  // inside one athlete's turn: live, or a replay, or the judges. t: the jump's own seconds; own: seconds since the turn began; veil: how long the snow has been hiding them
  // mark: seconds since the judges came into the picture, or -1. step: how much of the sum is there (0 to 3). card: seconds since the card began to go up, less than 0 before that
  function scene(q, t, P) {
    var c = cut(q.card, t - q.cardAt), T = q.jump.touch, m = t - q.markAt, o = { t: t < T ? t : Math.max(T, t - q.veil), own: t, veil: t < T || t >= q.shown ? 0 : t - T, mark: m < 0 ? -1 : m, step: P.steps.filter(function (s) { return m >= s; }).length, card: m - P.steps[2], replay: c, asked: false };
    if (q.again && t >= q.askAt && t < q.over && (c = cut(q.again, t - q.askAt))) { o.replay = c; o.asked = true; } return o;
  }
  function begin(o) { var n = o.rounds || ROUNDS, i, ev = { id: o.id, seed: String(o.seed), startAt: o.startAt, rounds: n, people: o.people, shared: !!o.shared, me: o.me, go: [], next: [] }; ['right', 'tap', 'at', 'again'].forEach(function (k) { ev[k] = []; for (i = 0; i < n; i++) ev[k].push({}); }); return ev; }
  root.AerialRules = { ASKED: ASKED, SECS: SECS, ROUNDS: ROUNDS, OFF: OFF, mark: mark, cards: cards, tier: tier, highest: highest, trick: trick, deal: deal, begin: begin, result: result, table: table, ids: ids, order: order, full: full, gallery: gallery, COUNT: 4, cut: cut, pace: pace, round: round, where: where, hash: hash, verdict: verdict, VEIL: VEIL, ENCORES: ENCORES };
  return root.AerialRules; }
  root.AerialRules = Rules(root.AerialJump); root.AerialRules.For = Rules;
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.AerialRules;
