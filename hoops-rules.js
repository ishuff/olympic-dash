/* Olympics Dash, Basketball: the rules. No drawing here, only what follows from the facts everybody agrees on, as in aerials-rules.js, which this answers like: begin, where, round, order, table, deal, result, gallery.
   A turn is one to three shots, as many as they had right (HoopShot.shots), and a shot one to three taps. The scoreboard says how many everybody had right in the same word that starts the show, so all know how long each turn may be. A shot is hoops-shot.js's own (HoopShot): when a tap is due, whether it goes in, and when everybody sees it.
   The facts (ev), beside those of Aerials (right, go, next):
     shot[round][person][shot] = { taps, at }     the whole word of a shot: when its taps came, in seconds since it began, null for one that never came. at: when the scoreboard heard it
     part[round][person][shot] = [taps so far]    the first taps of one that is not over
     gone[round][person] = [shot, at]             their phone had gone silent by then
   When the next shot begins follows from when the last tap of this one was. So word of a shot has to be in time: no later than LATE after its last tap. Word that comes later still counts for the points, and a tap that
   was made is never lost; but by then the others have waited for that shot as long as it can last at all, and the turn keeps to that. at is the scoreboard's, so every phone judges alike. */
(function (root) {
  'use strict';
  var A = root.AerialRules, H = root.HoopShot, hash = A.hash, ASKED = 5, SECS = 45, ROUNDS = 3, NEED = { foul: 1, three: 2, dunk: 3 };
  var LATE = H.FATE - 0.5;             // the rest is for the answer to come back down, so that nobody has gone past the moment before word of it can be there
  var UNSAID = H.FATE - 0.15;          // on the shooter's own phone: no answer from the scoreboard by then, so the ball hangs on. Nothing is promised that might be taken back
  var EXTRA = 0.6, AWAY = 3.5, ROOM = 4.2;        // EXTRA: after the moment of a shot nobody has heard of. AWAY: the turn of somebody who is not there. ROOM: the longest replay
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function kind(r) { return H.KINDS[r % 3]; }
  function asks(r) { return H.ASKS[kind(r)]; }        // how many questions there are before a round
  function begin(o) {
    var ev = A.begin(Object.assign({}, o, { asked: o.asked || ASKED, rounds: o.rounds || ROUNDS })), i; ev.secs = o.secs || SECS; ['shot', 'part', 'gone'].forEach(function (k) { ev[k] = []; for (i = 0; i < ev.rounds; i++) ev[k].push({}); }); return ev;
  }
  function deal(bank, seed, used, kit, season) { return A.deal(bank, seed, used, kit, season, asks(+String(seed).split('|').pop() || 0)); }

  /* ---------- the points, in tenths: one for each right answer. A ball that misses takes a half off them, a missed dunk a whole one; one that goes in adds nothing, and there is never less than none. A ball that nobody threw is a miss. After a dunk three judges show what it cost, as in Diving ---------- */
  function mark(kind, right, made) { return Math.max(0, right * 10 - H.miss(kind) * (H.shots(kind, right) - made)); }
  function cards(kind, right, made) { return kind !== 'dunk' ? null : mark(kind, right, made) < right * 10 ? [4, 3, 3] : [0, 0, 0]; }        // tenths, one judge each. With nothing right there is nothing to take from
  function slotOf(ev, r, p) { return round(ev, r).slots.filter(function (q) { return q.p.id === p.id; })[0]; }
  function made(q, s) { var x = q.shots[s], w = x && x.known && q.jump.result(s); return w ? w.made : x && (x.gone || x.over) ? false : null; }        // null: nobody can say yet
  // by: only what the scoreboard had heard by then
  function result(ev, r, p, by) {
    var q = slotOf(ev, r, p), W = ev.shot[r][p.id] || {}, L = q.shots.map(function (x, s) { return x.known && !(by && ev.shared && !(W[s].at <= by)) ? q.jump.result(s).made : false; }), n = L.filter(Boolean).length, m = mark(kind(r), q.right, n); return { right: q.right, shots: L, made: n, missed: q.n - n, more: m - q.right * 10, mark: m, off: cards(kind(r), q.right, n) };
  }

  /* ---------- the running order and the standings, as in Aerials ---------- */
  function draw(ev, p) { return hash(ev.seed + 'draw' + p.id); }
  function ids(ev) { return ev.people.map(function (p) { return p.id; }); }
  function table(ev, r, jumped, only, by) {
    var L = ev.people.map(function (p) { var o = { p: p, marks: [], total: 0, jumped: jumped.indexOf(p.id) >= 0 }, i; for (i = 0; i < r; i++) o.marks.push(result(ev, i, p, by).mark); if (o.jumped) o.marks.push(result(ev, r, p, by).mark); o.marks.forEach(function (m) { o.total += m; }); return o; }).filter(function (o) { return only ? o.jumped : o.marks.length; });
    L.sort(function (a, b) { return b.total - a.total || draw(ev, a.p) - draw(ev, b.p); }); L.forEach(function (o) { o.place = 1 + L.filter(function (q) { return q.total > o.total; }).length; o.tied = L.some(function (q) { return q !== o && q.total === o.total; }); }); return L;
  }
  // The order of a round stands from the moment it begins: a word about an earlier one that comes after that still counts in the standings, but moves nobody
  function order(ev, r) { return r ? table(ev, r - 1, ids(ev), false, ev.go[r]).reverse().map(function (o) { return o.p; }) : ev.people.slice().sort(function (a, b) { return draw(ev, a) - draw(ev, b); }); }

  /* Who has the biggest dunk of the round, and says so on the way up: the most right answers in that round, and of several the one who dunks last. Exactly one, whoever is there or not. It goes by the order and the right answers alone, and both stand when the round begins */
  function loudest(L, right) { var best = null; L.forEach(function (p) { if (!best || (right[p.id] || 0) >= (right[best.id] || 0)) best = p; }); return best; }
  function loud(ev, r) { return kind(r) === 'dunk' && ev.go[r] ? loudest(order(ev, r), ev.right[r]).id : null; }

  /* ---------- one turn ---------- */
  // The latest that the last tap of shot s can come: every tap at the last moment it is still taken. Found by asking the shot itself
  function latest(plan, s) {
    var T = new H.Turn(plan), need = NEED[plan.kind], taps = [], i, t = 0, last, step = 0.02; for (i = 0; i < need; i++) { last = null; for (var n = 0; n < 1500; n++) { if (T.next(s, t) === i) last = t; else if (last !== null) break; t = Math.round((t + step) * 1000) / 1000; } if (last === null) break; taps.push(last); if (i < need - 1) T.tap(s, taps.slice()); }
    return Math.max(T.due(s), taps[taps.length - 1] || 0) + step;
  }
  // the shots as they are known now. A turn is told only what is new; if something it was told has changed (this phone's own word, which never arrived), it is made anew
  function tell(q, plan, S, P) {
    var s, w, k, had = q.said; for (s = 0; had && s < q.n; s++) { w = S[s] ? S[s].taps : P[s] || []; if (had[s].some(function (v, i) { return v !== w[i]; })) had = null; }
    if (!had) { q.jump = new H.Turn(plan); q.said = had = []; for (s = 0; s < q.n; s++) had.push([]); }
    for (s = 0; s < q.n; s++) { w = S[s] ? S[s].taps : P[s] || []; if (w.length > had[s].length) { q.jump.tap(s, w); had[s] = w.slice(); } }
  }
  function untouched(e) { return !!e && !e.lost && e.taps[0] === null; }
  // The dunk is the one round with judges. How long they are seen, and when each part of the sum comes, is theirs to say (hoops-party.js)
  function pace(n, r) { var k = clamp((n - 3) / 5, 0, 1), P = A.pace(n, 0, r), J = root.HoopVenue && root.HoopVenue.prototype || {}; return kind(r) === 'dunk' ? { ready: P.ready, gather: P.gather, mark: (J.JUDGED || 3.6) + 0.6, steps: J.STEPS || [0.35, 1.05, 1.80], table: P.table } : { ready: P.ready, gather: P.gather, mark: r ? 3.0 - 0.4 * k : 3.8 - 0.7 * k, steps: r ? [0.10, 0.55, 1.05] : [0.20, 0.90, 1.60], table: P.table }; }
  function round(ev, r) {
    var key = '', i; for (i = 0; i <= r; i++) key += JSON.stringify([ev.go[i], ev.right[i], ev.shot[i], ev.part[i], ev.gone[i]]); var old = (ev.shows = ev.shows || [])[r]; if (old && old.key === key) return old;
    var n = ev.people.length, K = kind(r), N, P = pace(n, r), t = P.gather, S = ev.shows[r] = { key: key, kind: K, pace: P, order: order(ev, r), slots: [], encore: [] }, go = ev.go[r], used = [], big = K === 'dunk' ? loudest(S.order, ev.right[r]) : null;
    S.order.forEach(function (p, i) {
      var had = old && old.slots.filter(function (q) { return q.p.id === p.id; })[0], right = ev.right[r][p.id] || 0, W = ev.shot[r][p.id] || {}, G = ev.gone[r][p.id], plan = { kind: K, right: right, shots: N = H.shots(K, right), seed: Math.floor(hash(ev.seed + r + p.id) * 1e6), shout: p === big };
      if (had && (had.right !== right || had.shout !== (p === big))) had = null; var q = { p: p, i: i, r: r, shout: p === big, n: N, turn: t, from: t, right: right, shots: [], again: null, jump: had && had.jump, said: had && had.said, last_: had ? had.last_ : [] }, b = 0, s, e, x, fair, T; tell(q, plan, W, ev.part[r][p.id] || {}); T = q.jump;
      for (s = 0; s < N; s++) {
        x = { s: s, from: b, known: !!W[s], late: false, gone: false }; q.shots.push(x); if (q.cut) { x.gone = true; x.from = null; continue; }
        if (s > 1 && untouched(W[s - 1]) && untouched(W[s - 2])) { x.gone = q.cut = true; x.from = null; continue; }        // twice in a row nobody touched the phone: the third is not waited for
        e = W[s]; x.last = q.last_[s] || (q.last_[s] = latest(plan, s)); x.due = T.due(s); fair = !!e && !e.lost && (e.at === undefined || e.at <= go + (t + b + x.due + LATE) * 1000);
        if (G && G[0] <= s && !(fair && (e.at === undefined || e.at < G[1]))) { x.gone = q.cut = true; x.fate = null; x.long = G[1] <= go + (t + b) * 1000 ? AWAY : (G[1] - go) / 1000 - t - b + 1; b += x.long; continue; }        // and whatever was still to come of their turn falls away
        if (fair) { x.fate = T.fate(s); x.long = T.long(s); } else { x.late = !!e; x.over = !e; x.fate = x.last + H.FATE; x.long = x.fate + EXTRA; } b += x.long;
      }
      // seen again: one moment of the turn, the best, and not twice in a row from the same place. Only what came in time, so that a late word never moves what follows
      var m = moments(q).filter(function (m) { return q.shots[m.s].fate && !q.shots[m.s].late && m.long <= ROOM; }).map(function (m) { return { m: m, v: m.weight * (m.view === used[0] ? 0.6 : 1) }; }).sort(function (a, b) { return b.v - a.v; })[0]; m = m && m.m; if (m) used = [m.view];
      q.card = m ? [m] : null; q.cardAt = b; q.markAt = b + (m ? m.long : 0); q.long = q.markAt + P.mark; q.rest = q.long; S.slots.push(q); t += q.long;
    });
    S.tableAt = t; S.long = t + 2 * P.table; return S;
  }
  // what is worth seeing again. Somebody who never tapped has nothing of the kind
  function moments(q) { return q.jump.moments().filter(function (m) { var x = q.shots[m.s], w = q.said[m.s]; return x.known && typeof w[0] === 'number'; }); }
  /* Inside a shot: the seconds its picture goes by. Mostly they are the shot's own. But if word of it was late, the turn has waited as long as it could last, and its moment comes only then: the shooter, who saw the ball leave, sees it hang on */
  function local(q, x, t, own) { if (!x.late) return t; var due = q.jump.due(x.s), hang = due + H.FATE - 0.12, back = t - (x.last - due); return own ? t < hang ? t : Math.max(hang, back) : back; }
  function where(ev, now) {
    var t0 = ev.startAt, r, P = pace(ev.people.length), t = (now - t0) / 1000; if (t < P.ready) return { phase: 'ready', r: 0, t: t, left: P.ready - t }; t0 += P.ready * 1000;
    for (r = 0; r < ev.rounds; r++) {
      if (!ev.go[r] || now < ev.go[r]) return { phase: 'sprint', r: r, t: (now - t0) / 1000, t0: t0 };
      var S = round(ev, r), k = S.slots.length - 1; t = (now - ev.go[r]) / 1000; if (t < S.pace.gather) return { phase: 'gather', r: r, t: t, u: t / S.pace.gather, show: S };
      if (t < S.tableAt) { while (S.slots[k].turn > t) k--; return Object.assign({ phase: 'jump', r: r, slot: S.slots[k], show: S }, scene(S.slots[k], t - S.slots[k].from, S.pace)); }
      if (r === ev.rounds - 1) return { phase: 'medals', r: r, t: t - S.tableAt, show: S };
      t0 = ev.next[r] ? Math.max(ev.next[r], ev.go[r] + S.long * 1000) : Infinity; if (now < t0) return { phase: 'table', r: r, t: t - S.tableAt, show: S, open: t - S.tableAt >= S.pace.table, left: t0 < Infinity ? (t0 - now) / 1000 : null };
    }
  }
  // part: shot, film or mark. s, t: which shot, and how many seconds into it. own: seconds since the turn began. replay, u: the film. mark, step: as in Aerials
  function scene(q, own, P) {
    var o = { own: own, stood: own, mark: -1, step: 0, replay: null, asked: false }, k = 0; while (q.shots[k + 1] && q.shots[k + 1].from !== null && q.shots[k + 1].from <= own) k++; o.s = k; o.t = own - q.shots[k].from;
    if (own < q.cardAt) o.part = 'shot'; else if (own < q.markAt) { o.part = 'film'; o.replay = { m: q.card[0], i: 0, u: clamp((own - q.cardAt) / q.card[0].long, 0, 1) }; } else { o.part = 'mark'; o.mark = own - q.markAt; o.step = P.steps.filter(function (s) { return o.mark >= s; }).length; } return o;
  }

  /* ---------- seen again: on one phone alone (full, cut), and by everybody under the standings (gallery) ---------- */
  function run(L) { var t = 0; L = L.map(function (m) { m = Object.assign({}, m, { at: t }); t += m.long; return m; }); L.long = t; return L; }
  function full(T) { return run(T.moments().filter(function (m) { return m.long <= ROOM; }).slice(0, 2).sort(function (a, b) { return a.s - b.s; })); }
  function cut(L, t) { if (!L.length || t < 0 || t >= L.long) return null; var i = L.length - 1; while (L[i].at > t) i--; return { m: L[i], i: i, u: (t - L[i].at) / L[i].long }; }
  // everybody once before anybody comes back, the best of the round first
  function gallery(ev, r, S, t) {
    if (!S.reel) { var by = S.slots.map(function (q) { return { q: q, L: moments(q).filter(function (m) { return m.long <= ROOM; }), v: result(ev, r, q.p).mark }; }).filter(function (o) { return o.L.length; }).sort(function (a, b) { return b.v - a.v || a.q.i - b.q.i; }), at = 0, k, o; S.reel = []; for (k = 0; k < 3; k++) by.forEach(function (o) { var m = o.L[(k + 1) % o.L.length]; if (k && o.L.length <= k) return; S.reel.push({ slot: o.q, m: m, at: at, long: m.long }); at += m.long + 0.35; }); S.reel.long = at; }
    if (!S.reel.length) return { slot: null, m: null, i: 0, u: 0 }; var n = Math.floor(t / S.reel.long), i = S.reel.length - 1, c; t -= n * S.reel.long; while (S.reel[i].at > t) i--; c = S.reel[i]; return { slot: c.slot, m: c.m, i: n * S.reel.length + i, u: clamp((t - c.at) / c.long, 0, 1) };
  }

  /* ---------- what a phone waits for, and what it has heard (aerials-room.js) ---------- */
  // the next word to ask for: { w, till }. Nothing: only a sign of life now and then, and more often when this phone's own turn is on or next
  function waits(ev, w, now, me) {
    if (!w.show) return null; var go = ev.go[w.r], i, s, q, x, up, last, P, on = w.slot ? w.slot.i : -1, mine = [on, on + 1].some(function (i) { var q = w.show.slots[i]; return q && q.p.id === me; });
    for (i = 0; i < w.show.slots.length; i++) { q = w.show.slots[i]; if (q.p.id === me || q.cut) continue; for (s = 0; s < q.n; s++) {
      x = q.shots[s]; if (x.known) continue; up = go + (q.turn + x.from) * 1000; last = up + (x.last + LATE) * 1000; if (now <= up - 1700 || now >= last - 300) continue;
      P = (ev.part[w.r][q.p.id] || {})[s] || []; return w.show.kind === 'dunk' && !P.length ? { w: ['part', q.p.id, s, 1], till: last }        /* the run. The jump is not waited for on its own: the answer to that would be under way just when the last tap comes, and that is the word that has to be quick */
        : { w: ['shot', q.p.id, s], till: last };
    } }
    return mine ? { beat: 5000 } : null;
  }
  /* When a pause of the cup must not begin: [from, to, by the event's clock, whose shot], from the first tap of a shot until everybody has seen how it ends. Before that tap they only stand there, and can stand a while longer. Should somebody have
     tapped whom this phone has not heard of yet, nothing is lost: the shot goes by the cup's clock, and hangs where it is until that goes on */
  function busy(ev, w) {
    var L = []; if (w && w.show && w.phase === 'jump') w.show.slots.forEach(function (q) { q.shots.forEach(function (x, s) {
      var e = (ev.shot[w.r][q.p.id] || {})[s], T = e ? e.taps : (ev.part[w.r][q.p.id] || {})[s], up = ev.go[w.r] + (q.turn + (x.from || 0)) * 1000; if (x.from === null || x.gone || !T || typeof T[0] !== 'number') return; L.push([up + T[0] * 1000, up + ((x.known && x.fate || q.jump.due(s) + H.FATE) + 0.3) * 1000, q.p.id]);
    }); }); return L;
  }
  // This phone ran on past t, where a pause had begun: whatever it did after that did not happen. Taps from before it stand, and those the scoreboard has are not touched
  function undo(ev, me, t) {
    for (var r = 0; r < ev.rounds; r++) { if (!ev.go[r]) continue; var q = slotOf(ev, r, { id: me }), S = ev.shot[r][me] || {}, P = ev.part[r][me] || {}, back = [], s; if (!q) continue;
      for (s = 0; s < q.n; s++) (function (s) { var up = ev.go[r] + (q.turn + (q.shots[s].from || 0)) * 1000, e = S[s], T = e ? e.taps : P[s], keep; if (!T || e && e.at !== undefined) return; keep = T.filter(function (v) { return typeof v === 'number' && up + v * 1000 <= t; }); if (keep.length < T.length && (keep.length < T.filter(function (v) { return typeof v === 'number'; }).length || up + q.jump.due(s) * 1000 > t)) back.push([s, keep]); })(s);
      back.forEach(function (b) { delete S[b[0]]; if (b[1].length) { P[b[0]] = b[1]; ev.part[r][me] = P; } else delete P[b[0]]; }); }
  }
  // d: the scoreboard's answer. now: the event's clock. Gives this phone's own shots that the scoreboard does not have: [[round, [shot, taps]], ...]
  function heard(ev, d, me, now) {
    var owed = []; d.shot.forEach(function (R, k) { Object.keys(R).forEach(function (id) { var P = R[id], had = ev.shot[k][id] = ev.shot[k][id] || {}; Object.keys(P).forEach(function (s) { var x = had[s]; if (x && x.at === P[s][1]) return; had[s] = { taps: P[s][0], at: P[s][1], heard: x && x.own ? null : now - P[s][1] > 3000 ? P[s][1] : now }; }); }); });
    (d.part || []).forEach(function (R, k) { Object.keys(R).forEach(function (id) { if (id === me && ev.part[k][me]) { Object.keys(R[id]).forEach(function (s) { var x = ev.part[k][me]; if (!x[s] || x[s].length < R[id][s][0].length) x[s] = R[id][s][0]; }); return; } var P = ev.part[k][id] = ev.part[k][id] || {}, M = ev.felt = ev.felt || {}; Object.keys(R[id]).forEach(function (s) { P[s] = R[id][s][0]; var n = k + id + s; if (M[n] === undefined) M[n] = now - R[id][s][1] > 3000 ? R[id][s][1] : now; }); }); });
    (d.gone || []).forEach(function (R, k) { Object.keys(R).forEach(function (id) { ev.gone[k][id] = R[id]; }); });
    ev.shot.forEach(function (R, k) { var L = R[me]; if (L) Object.keys(L).forEach(function (s) { if (L[s].at === undefined) owed.push([k, [+s, L[s].taps]]); }); }); return owed;
  }

  var R = Object.assign({}, A, { ASKED: ASKED, SECS: SECS, ROUNDS: ROUNDS, LATE_: LATE, UNSAID: UNSAID, NEED: NEED, kind: kind, asks: asks, ALL: 11, mark: mark, cards: cards, deal: deal, begin: begin, result: result, made: made, table: table, ids: ids, order: order, loud: loud, full: full, cut: cut, gallery: gallery, moments: moments, pace: pace, round: round, where: where, local: local, waits: waits, heard: heard, busy: busy, undo: undo, tier: undefined, trick: undefined, highest: undefined, verdict: undefined, For: undefined });
  root.HoopRules = R;
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.HoopRules;
