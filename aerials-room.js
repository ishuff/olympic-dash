/* Olympics Dash, Aerials: several phones, one event. The scoreboard (Air.js) keeps the facts; this fetches and tells them, and keeps this phone on the scoreboard's
   time. It knows nothing of pictures or marks: AerialRules says what is on, and Aerials shows it.

   The time. Every answer says when the question reached the scoreboard (in) and when the answer left it (now). The question cannot have arrived before it was sent,
   nor the answer have left after it was received, so each one gives an earliest and a latest for the difference between the two clocks. All of them together
   leave a narrow gap, and the middle of it is taken. A held answer is as good as a quick one. Once the show is on, a better figure is eased in, never jumped to.

   The calls. While somebody stands ready a phone asks one question that is held until they start. While somebody is jumping it asks one that is held until the landing is known, then one that is held until a replay can no longer be asked for.
   While the standings are up it asks for the start of the next round, held in the same way. */
(function (root) {
  'use strict';
  function Room(R) {                                  // R: the rules of the sport
  var BEAT = 15000, HERE = 11000, HOLD = 12000, HEDGE = 1500, SOON = 600, LATE = 2500;        // LATE: a start that needs longer than this to reach the scoreboard is not taken (AIR_LATE in Air.js), so for as long after the last moment word of one may still come
  // o: { url, group, me, id, startAt, people, seed, fetch, clock, hidden, ready, out }   more(r): seconds that round r has beyond secs, the same on every phone (glasses.js).   In a cup also hold: { time, stopped, hear } (hold.js). The cup's clock stands still while it is paused, and then nothing is asked here
  function Wire(o) {
    this.o = o; this.lo = -Infinity; this.hi = Infinity; this.off = null; this.last = 0; this.calls = []; this.holding = false; this.told = {}; this.mine = {}; this.first = 0; this.ended = false; this.off_ = false; this.beat = 0; this.failed = 0;
    this.ev = R.begin({ id: o.id, seed: o.seed || o.id + '|' + o.startAt, startAt: o.startAt, people: o.people, rounds: o.rounds || R.ROUNDS, asked: o.asked, secs: o.secs, shared: true, me: o.me }); this.ev.wait = null; this.ev.more = o.more;
    var self = this; this.timer = setInterval(function () { self.step(); }, 200); this.bye = function () { self.leaving(); }; if (root.document) { root.document.addEventListener('visibilitychange', this.bye); root.addEventListener('pagehide', this.bye); } this.step();
  }
  var W = Wire.prototype;
  W.clock = function () { return this.o.clock ? this.o.clock() : Date.now(); };
  W.aim = function () { return this.lo > -Infinity && this.hi < Infinity ? (this.lo + this.hi) / 2 : 0; };
  W.now = function () { var c = this.clock(), a = this.aim(), d; if (this.off === null || !this.ev.go[0] || Math.abs(a - this.off) > 1500) this.off = a; else { d = Math.max(0, c - this.last) * 0.04; this.off += Math.max(-d, Math.min(d, a - this.off)); } this.last = c; return this.o.hold ? this.o.hold.time(c + this.off) : c + this.off; };
  W.close = function () { this.off_ = true; clearInterval(this.timer); if (root.document) { root.document.removeEventListener('visibilitychange', this.bye); root.removeEventListener('pagehide', this.bye); } };
  // the phone is being put away in the middle of the questions: what they have right so far goes at once, in case it does not come back in time
  W.leaving = function () {
    if (this.off_ || root.document.visibilityState !== 'hidden' || !this.first) return; var w = R.where(this.ev, this.now(), null), m = w && w.phase === 'sprint' && this.mine[w.r]; if (!m || this.sent === w.r + '|' + m[0]) return; this.sent = w.r + '|' + m[0];
    var b = { room: 'air', id: this.o.me, race: this.o.id, r: w.r, right: m[0], all: m[1] }; if (this.o.hold) b.v = this.o.hold.see().v; if (this.o.group) b.g = this.o.group; if (this.o.solo) b.solo = 1; try { (this.o.fetch || root.fetch.bind(root))(this.o.url, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) }).catch(function () { /* the last regular report stands */ }); } catch (e) { /* as above */ }
  };

  W.post = function (body, wait) {
    var self = this, o = this.o, ctl = root.AbortController ? new AbortController() : null, t1 = this.clock(), t = setTimeout(function () { if (ctl) ctl.abort(); }, (wait || 0) + 9000); body = Object.assign({ room: 'air', id: o.me, race: o.id }, o.hold ? { v: o.hold.see().v } : null, body);        // v: the last this phone has heard of pauses
    if (o.group) body.g = o.group; if (o.solo) body.solo = 1;        // solo: a room of one's own (One Player)
    this.beat = t1; this.calls.push(body.w ? 'hold ' + body.w[0] : body.tap !== undefined ? 'tap' : body.start !== undefined ? 'start' : body.ask ? 'ask' : body.sum ? 'end' : body.right !== undefined ? 'so far' : 'look'); var opt = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }; if (body.tap !== undefined || body.start !== undefined || body.shot !== undefined) opt.keepalive = true; if (ctl) opt.signal = ctl.signal;
    return (o.fetch || root.fetch.bind(root))(o.url, opt).then(function (r) { if (!r.ok) throw new Error('reply'); return r.json(); }).then(function (d) {
      clearTimeout(t); if (!d.ok || !d.now) throw new Error(d.error || 'reply'); var t2 = self.clock(), lo = d.now - t2, hi = d.in - t1; self.lo = Math.max(self.lo, lo); self.hi = Math.min(self.hi, hi); if (self.lo > self.hi) { self.lo = lo; self.hi = hi; }        // one of the clocks was moved: begin again from this one
      self.failed = 0; if (!self.off_) self.take(d); return d;
    }).catch(function (e) { clearTimeout(t); self.failed++; throw e; });
  };
  W.take = function (d) {
    var ev = this.ev; if (d.out) { this.close(); if (this.o.out) this.o.out(d); return; } if (this.o.hold && d.hold) this.o.hold.hear(d.hold); ev.veil = d.veil; ev.wait = d.wait; ev.deaf = !d.start; var came = this.o.hold ? this.o.hold.at(d.in) : d.in;        // when this was asked, by the event's own clock
    d.go.forEach(function (g, k) { if (d.next && d.next[k]) ev.next[k] = d.next[k]; ev.go[k] = g[0]; ev.right[k] = g[1]; Object.keys(d.tap[k]).forEach(function (id) { ev.tap[k][id] = d.tap[k][id][0]; ev.at[k][id] = d.tap[k][id][1]; }); Object.keys(d.ask[k]).forEach(function (id) { ev.again[k][id] = d.ask[k][id]; }); });
    if (R.heard && d.shot) R.heard(ev, d, this.o.me, this.now()).forEach(function (x) { var n = x[0] + '|' + x[1][0]; if (!this.said_ || !this.said_[n]) this.tell({ r: x[0], shot: x[1] }); }, this);        // a sport with facts of its own (Basketball): it takes them in, and says what the scoreboard still has not got from this phone
    var me = this.o.me; ev.start.forEach(function (T, k) { var L = d.start && d.start[k] || {}, own = T[me]; if (own !== undefined && L[me] === undefined && came > own + LATE) delete T[me]; Object.keys(L).forEach(function (id) { T[id] = L[id]; }); });        // their own start, which the scoreboard does not have, and never will: it came too late, and they go when everybody sees them go
    if (!this.telling) ev.tap.forEach(function (T, k) { if (T[me] !== undefined && ev.at[k][me] === undefined) this.tell({ r: k, tap: T[me] }); }, this);        // the scoreboard answers again, and does not have their landing: once more
    if (!this.first++ && this.o.ready) this.o.ready(this);
  };
  // Their own start, from before a pause that this phone had not heard of: the scoreboard took nothing from it, and told it of the pause. It is still true (or undo in aerials.js would have taken it back), so it is said again at once, now that both know
  W.unheard = function (body) { var h = this.o.hold, v = h && h.see().v, e = body.shot && R.heard && (this.ev.shot[body.r][this.o.me] || {})[body.shot[0]]; if (e) return !!h && v > body.v && e.at === undefined && JSON.stringify(e.taps) === JSON.stringify(body.shot[1]); return body.start !== undefined && !!h && v > body.v && this.ev.start[body.r][this.o.me] === body.start; };
  // something that must arrive: said again if no answer comes soon, without waiting for the first to fail. Every copy says what this phone knew of pauses when it happened, not what it has heard since
  W.tell = function (body) { var self = this, done = false, n = 0, tap = body.tap !== undefined, shot = body.shot && R.heard && body.r + '|' + body.shot[0]; if (shot) { this.said_ = this.said_ || {}; this.said_[shot] = 1; } if (this.o.hold) body.v = this.o.hold.see().v; if (tap) this.telling = true; (function go() { if (done || self.off_ || n >= 6) { if (tap) self.telling = false; if (shot) delete self.said_[shot]; return; } n++; self.post(body).then(function () { done = true; if (self.unheard(body)) self.tell(body); }, function () { /* the next copy is on its way */ }); setTimeout(go, n === 1 && (tap || body.ask || body.start !== undefined || body.shot) ? SOON : HEDGE * (n < 3 ? 1 : 2)); })(); };        // a start has only as long as the two steps, a landing as the snow hides it, and a request for a replay only until the turn is over, so their second copy goes at once
  W.hold = function (body, till) { var self = this, t = this.now(); this.holding = true; this.post(Object.assign(body, { till: Math.round(till) }), Math.max(0, till - t)).then(function () { self.holding = false; self.step(); }, function () { setTimeout(function () { self.holding = false; }, 600); }); };

  // what this phone's person did
  W.send = function (kind, r, v, rest) { if (kind === 'sofar') this.mine[r] = [v, 0]; if (kind === 'right') { this.mine[r] = [v, 1]; this.step(); } if (kind === 'start') this.tell({ r: r, start: v, rest: rest }); if (kind === 'tap') this.tell({ r: r, tap: v }); if (kind === 'again') this.tell({ r: r, ask: v }); if (kind === 'next') this.tell({ r: r, next: 1 }); if (kind === 'shot') this.tell({ r: r, shot: v }); };

  // the end, said until it has arrived, also by a phone that has already left the podium: until then the scoreboard takes the event to be on, and would send whoever comes back into the waiting room to it again
  W.over = function (r) { var self = this, ev = this.ev; if (this.ended || this.busy) return; this.busy = true; this.post({ r: r, sum: R.table(ev, r, R.ids(ev)).map(function (x) { return [x.p.id, x.total]; }) }).then(function () { self.ended = true; self.close(); }, function () { setTimeout(function () { self.busy = false; if (self.off_ && self.failed < 6) self.over(r); }, 1500); }); };
  W.last_ = function () { var w = R.where(this.ev, this.now(), null); if (w && w.phase === 'medals') this.over(w.r); };

  W.step = function () {
    if (this.off_) return; if (this.o.hidden && this.o.hidden()) { this.slept = true; return; } if (this.slept) { this.slept = false; this.post({ r: 0 }).catch(function () { /* the next call will tell */ }); } var self = this, ev = this.ev, me = this.o.me, c = this.clock();
    if (this.first < 3 && this.calls.length < 3) { if (!this.calls.length || this.first >= this.calls.length || c - this.beat > 2500) this.post({ r: 0 }).catch(function () { /* again soon */ }); return; } if (!this.first) { if (c - this.beat > 2500) this.post({ r: 0 }).catch(function () { }); return; }
    var t = this.now(), w = R.where(ev, t, null), r, k; if (!w || this.holding) return; if (this.o.hold && this.o.hold.stopped()) { var v = this.o.hold.see().v, news = this.saw !== v; this.saw = v; if (news || c - this.beat > 60000) this.post({ r: w.r }).catch(function () { /* again in a minute */ }); return; } r = w.r;        // paused: a word when it begins and when it is about to go on, for somebody may have started just before it; and one now and then, so that the scoreboard knows somebody is still about
    if (w.phase === 'sprint') {
      var m = this.mine[r] || [0, 0], secs = (ev.secs || R.SECS) + (ev.more ? ev.more(r) : 0), cap = Math.round(w.t0 + secs * 1000); if (m[1] || w.t > secs + 0.4) { this.hold({ r: r, right: m[0], all: 1, w: ['go'], cap: cap }, t + HOLD); return; }
      if (c - this.beat > BEAT) this.post({ r: r, right: m[0] }).catch(function () { self.beat -= BEAT - 2000; }); return;
    }
    if (w.phase === 'medals') { this.over(r); return; }
    if (w.phase === 'table') { if (this.shown !== r) { this.shown = r; this.post({ r: r }).catch(function () { /* the held call will tell */ }); } if (!ev.next[r]) this.hold({ r: r, w: ['next'] }, t + HOLD); return; }        // until somebody starts the next round
    if (w.phase !== 'gather' && w.phase !== 'jump') return;
    if (R.waits) { k = R.waits(ev, w, t, me); if (k && k.w) this.hold({ r: r, w: k.w }, k.till); else if (c - this.beat > (k ? k.beat : HERE)) this.post({ r: r }).catch(function () { self.beat -= HERE - 1000; }); return; }        // a sport that knows itself what it waits for
    for (k = 0; k < w.show.slots.length; k++) {
      var q = w.show.slots[k], id = q.p.id, T = ev.go[r] + q.from * 1000, snow = T + q.aim * 1000, judged = T + q.markAt * 1000, end = T + q.askBy * 1000, up = ev.go[r] + q.turn * 1000, last = up + w.show.pace.idle * 1000 + LATE;
      if (id !== me && !ev.deaf && ev.start[r][id] === undefined && t > up - 1700 && t < last - 300) { this.hold({ r: r, w: ['start', id] }, last); return; }        // from when nobody can ask to see the jump before again
      if (id !== me && ev.at[r][id] === undefined && t > snow - 1500 && t < judged - 300) { this.hold({ r: r, w: ['tap', id] }, judged); return; }        // no replay can be asked for before the judges are there, so until then the only news is the landing
      if (ev.again[r][id] === undefined && t > snow - 600 && t < end - 300) { this.hold({ r: r, w: ['ask', id] }, end); return; }
    }
    if (ev.tap[r][me] === undefined && c - this.beat > HERE) this.post({ r: r }).catch(function () { self.beat -= HERE - 1000; });        // nothing to ask, and their own jump still to come: still here. After 25 s without a word (AIR_GONE) the scoreboard takes a phone for gone, and its jump for a fall
  };
  return Wire; }
  root.AerialRoom = Room(root.AerialRules); root.AerialRoom.For = Room;
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.AerialRoom;
