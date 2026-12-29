/* The Trivia Cup's questions. A cup does not ask about one subject: it asks about all it can, in turn: the game's own subjects and every pack in mix.json. With up to five kinds, every five questions hold one of each, in an order that changes. With more, a sprint
   keeps to one order from its first question to its last, so that the five of a round are of five kinds and each kind still has an equal part. Never two of a kind in a row. The level stays each person's own. Single events know nothing of this file.
   The packs come in one file (tools/mix.py), with the pictures that some of their questions are about. No pack is named here: what is in the file is in the cups. A picture (picture.js) is shown above a question in
   a sprint, never in a chase, where such a question has other words (w) or is left out; a kind that has nothing but pictures has no turn there.
   Everything a sprint asks follows from the cup, its place in it, the level and the part of the lists that every phone has (pool, from Room.js): so all phones come to the same without a word between them. */
(function (root) {
  'use strict';
  var KIT = root.__od.kit, hash = AerialRules.hash, SHORT = [1, 2, 1, 2, 3], data = null, by = {}, busy = null;
  var SEEN = { seen: 'seenmix', get all() { return data ? data.questions : []; } };        // what this phone has been asked, for the lists of mix.json together

  function load() {
    if (data) return Promise.resolve(); if (busy) return busy;
    return busy = fetch('mix.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { if (d.version !== 2) throw 0; data = d; d.questions.forEach(function (q) { by[q.id] = q; }); var c = document.getElementById('credits'); if (c) c.textContent = d.packs.map(function (p) { return p.credit; }).filter(function (t, i, L) { return t && L.indexOf(t) === i; }).map(function (t) { return t + '. '; }).join(''); }).catch(function () { /* no connection, or a newer kind of file: a cup asks about the game's own subjects */ }).then(function () { busy = null; });
  }
  // for a phone that comes back into a cup: it waits for the questions, but not for ever
  function ready() { return Promise.race([load(), new Promise(function (f) { setTimeout(f, 5000); })]); }
  function kinds() { return KIT.subjects().concat(data ? data.packs.filter(function (p) { return !p.in; }).map(function (p) { return p.k; }) : []); }
  // whose turn a question is asked in: a pack can be part of one of the game's own subjects (tools/mix.py, "in")
  function turnOf(q) { var p = q.kind && data && data.packs.filter(function (x) { return x.k === q.kind; })[0]; return p && p.in || kindOf(q); }
  function count() { return data ? data.questions.length : 0; }
  function own(k) { return KIT.subject(k) || SEEN; }
  // the lists by kind, each only as far as everybody has it. A kind that somebody has nothing of is left out, for all
  function lists(pool) {
    var L = {}; kinds().forEach(function (k) {
      var s = own(k), at = s === SEEN ? 2 : s.at, n = pool ? pool[at] || 0 : 1e9, all = s.all.slice(0, n); L[k] = s === SEEN ? all.filter(function (q) { return q.kind === k; }) : all.concat(SEEN.all.slice(0, pool ? pool[2] || 0 : 1e9).filter(function (q) { return turnOf(q) === k; }));
    }); return L;
  }
  function kindOf(q) { return q.kind || KIT.subjects().filter(function (k) { return KIT.subject(k).all.indexOf(q) >= 0; })[0]; }
  // which kind question i is about, best first: its own turn, and then the others, should its list be used up
  function turn(seed, i, kinds) {
    var n = kinds.length, bag = function (b) { return kinds.slice().sort(function (x, y) { return hash(seed + 'bag' + b + x) - hash(seed + 'bag' + b + y); }); }, b = n > 5 ? 0 : Math.floor(i / n), now = bag(b), at = i % n;        // more kinds than a round has questions: the same order again, or a kind could come twice in a round
    if (b && n > 2 && now[0] === bag(b - 1)[n - 1]) now.unshift(now.splice(1, 1)[0]);
    return now.slice(at).concat(now.slice(0, at));
  }
  /* One question. o: lists, seed, i, lv (the level the race asks for), r (a number from 0 to 1, or nothing for a dice), had, topics, answers: what to keep away from; season; words: no pictures here;
     drawn: in a subject that has a pack in it, whether this one should have a picture;
     part: which eighth of each list has its turn. A group's cups go through the eighths one after the other, so an evening does not meet the same lake twice; old: what this phone has seen, where phones need not agree */
  function choose(o) {
    var order = turn(o.seed, o.i, Object.keys(o.lists).filter(function (k) { return o.lists[k].some(function (q) { return !o.words || !q.pic || q.w; }); })), best = null, mixed = {}; (data ? data.packs : []).forEach(function (p) { if (p.in) mixed[p.in] = true; });
    for (var n = 0; n < order.length && !best; n++) {
      var k = order[n], want = KIT.tune(o.lv, o.r, k), bc = Infinity; o.lists[k].forEach(function (q) {
        if (o.had[q.id] || o.words && q.pic && !q.w) return;
        var c = Math.abs(KIT.rank(q) - want) * 60 + (k === 'olympics' && q.season && q.season !== o.season ? 1500 : 0) + (o.drawn !== undefined && mixed[k] && o.drawn !== !!q.pic ? 900 : 0) + (o.topics[q.topic] ? 90 : 0) + (o.answers[q.a[0]] ? 70 : 0) + (Math.floor(hash('part' + q.id) * 8) === o.part % 8 ? 0 : 50) + (o.old ? (o.old[q.id] || 0) + 40 * Math.random() : hash(o.seed + q.id)); if (c < bc) { bc = c; best = q; }
      });
    }
    return best;
  }
  function part(cup, i) { return (cup.no || 0) * 5 + i; }
  /* Everything the sprints of a cup ask somebody on this phone's level: { place in the cup: [round: [question]] }. seasons: { sport: 'W' or 'S' }, and only sprints are in it. */
  function sheet(cup, pool, seasons) {
    var L = lists(pool), had = {}, out = {}; cup.seq.forEach(function (w, i) {
      if (!seasons[w]) return; out[i] = []; for (var r = 0; r < cup.sprint.rounds; r++) {
        var topics = {}, answers = {}, seed = 'cup' + cup.at + '|' + i, qs = []; for (var j = 0; j < cup.sprint.asked; j++) {
          var q = choose({ lists: L, seed: seed, i: r * cup.sprint.asked + j, lv: SHORT[j % SHORT.length], r: hash(seed + '|' + r + 'lv' + j), had: had, topics: topics, answers: answers, season: seasons[w], drawn: (r + i + (cup.no || 0)) % 2 === 0, part: part(cup, i) });
          if (q) { had[q.id] = topics[q.topic] = answers[q.a[0]] = 1; qs.push(q); }
        } out[i].push(qs);
      }
    }); return out;
  }
  // In place of a question that was open when the cup was paused: one like it that nobody can have thought about meanwhile. had: what is not to come
  function other(cup, pool, season, i, r, j, had) { var seed = 'cup' + cup.at + '|' + i; return choose({ lists: lists(pool), seed: seed + 'other', i: r * cup.sprint.asked + j, lv: SHORT[j % SHORT.length], r: hash(seed + '|' + r + 'lv' + j), had: had, topics: {}, answers: {}, season: season, part: part(cup, i) }); }
  // what this phone has been asked in the chases of the cup that began at this time, so that no chase of it repeats another
  function asked(at, clear) { var a = KIT.store.get('cupasked', null), had = {}; if (clear) KIT.store.set('cupasked', null); if (clear || !a || a.at !== at) return had; a.ids.forEach(function (id) { had[id] = 1; }); return had; }
  function remember(ids, at) { if (at) { var a = KIT.store.get('cupasked', null); KIT.store.set('cupasked', { at: at, ids: (a && a.at === at ? a.ids : []).concat(ids) }); } var g = {}; ids.forEach(function (id) { var q = find(id), s = own(kindOf(q)); (g[s.seen] = g[s.seen] || { s: s, ids: [] }).ids.push(id); }); Object.keys(g).forEach(function (k) { KIT.remember(g[k].ids, g[k].s); }); }
  function old() { var c = {}; KIT.subjects().map(KIT.subject).concat(SEEN).forEach(function (s) { Object.assign(c, KIT.stale(KIT.store.get(s.seen, []), s.all)); }); return c; }
  function find(id) { return by[id] || KIT.subjects().reduce(function (f, k) { return f || KIT.subject(k).all.filter(function (q) { return q.id === id; })[0]; }, null); }
  function drawing(q) { return q.pic && data ? Picture.show(q.pic, data.pictures[q.kind], q.alt) : null; }        // the picture a question is about, ready to be put above it
  root.Mix = { kinds: kinds, load: load, ready: ready, count: count, lists: lists, kindOf: kindOf, turnOf: turnOf, turn: turn, choose: choose, part: part, sheet: sheet, other: other, remember: remember, asked: asked, old: old, find: find, drawing: drawing };
  KIT.ready.then(load, load);
})(window);
