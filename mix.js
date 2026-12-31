/* Which questions are asked: from the packs that are chosen in Options (options.js), in turn. A pack is one of the game's own subjects or a kind in mix.json. With up to five, every five questions hold one of each, in an order that changes. With more, a sprint
   keeps to one order from its first question to its last, so that the five of a round are of five kinds and each kind still has an equal part. Never two of a kind in a row. Everything that asks questions comes here: a race alone, a race together, a sprint and a cup.
   Where somebody in the group has a page from before Options (page 57), nobody says which packs (packs, level and ask are not given): then a cup asks about everything, at each person's own level, exactly as those pages do.
   The packs come in one file (tools/mix.py), with the pictures that some of their questions are about. No pack is named here: what is in the file is in the cups. A picture (picture.js) is shown above a question in
   a sprint. In a race there is no room for that: there such a question has other words (w) or is left out, unless the pictures of its pack can be read small (small, tools/mix.py), as a flag can.
   Everything a sprint asks follows from the cup, its place in it, the level and the part of the lists that every phone has (pool, from Room.js): so all phones come to the same without a word between them. */
(function (root) {
  'use strict';
  var KIT = root.__od.kit, hash = AerialRules.hash, SHORT = [1, 2, 1, 2, 3], LONG = [1, 1, 2, 1, 2, 2, 3, 2, 2, 3], data = null, by = {}, busy = null;
  var SEEN = { seen: 'seenmix', get all() { return data ? data.questions : []; } };        // what this phone has been asked, for the lists of mix.json together

  // Asked for again until it is there: without it a phone knows only the game's own subjects, and in a group nobody can be asked from a pack that somebody has not got
  function load() {
    if (data) return Promise.resolve(); if (busy) return busy;
    return busy = new Promise(function (done) { (function go(n) { get().then(null, function (e) { return e === 'newer'; }).then(function (enough) { if (data || enough) { busy = null; done(); } else setTimeout(go, Math.min(30000, 2000 * n), n + 1); }); })(1); });
  }
  function get() {
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 45000), stop = function () { clearTimeout(t); };
    return fetch('mix.json', ctl ? { cache: 'no-cache', signal: ctl.signal } : { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { if (d.version !== 2) throw 'newer'; data = d; d.questions.forEach(function (q) { by[q.id] = q; }); var c = document.getElementById('credits'); if (c) c.textContent = d.packs.map(function (p) { return p.credit; }).filter(function (t, i, L) { return t && L.indexOf(t) === i; }).map(function (t) { return t + '. '; }).join(''); KIT.redraw(); if (root.Options) Options.fresh(); }).then(stop, function (e) { stop(); throw e; });        // newer: a newer kind of file than this page knows. Then a cup asks about the game's own subjects
  }
  /* The paintings are files, and a file can be slow. So each is fetched beforehand, unpacked and kept (src): in any order, but first those that are about to be asked (first), which a phone knows some seconds or minutes ahead. They hold nothing else back: a phone has
     a pack as soon as it has the questions (count), and what is chosen in Options is what is asked. Should a painting still not be here when its turn comes, this phone alone gets another question from the same packs (held), and its points count the same.
     Until page 65 a phone counted its questions only as far as its pictures had come, and packs that stood after the paintings waited for eight megabytes. Beside such a page the group still keeps to what that page says it has.
     A painting that has once been fetched is taken from the phone (force-cache): a changed picture needs a new file name. Four at a time, after the questions; a failure is tried again */
  var src = {}, todo = [], fetching = null, some, enough = new Promise(function (f) { some = f; }), SOME = 15, more = null;
  function has(q) { return !q.pic || q.pic.kind !== 'image' || !!src[q.pic.file]; }
  function unpacked(b) { return new Promise(function (yes, no) { var im = new Image(); im.onload = function () { im.decode ? im.decode().then(function () { yes(im); }, no) : yes(im); }; im.onerror = no; im.src = URL.createObjectURL(b); }); }        // the picture itself, ready to be put on the page: with only its address it would come a moment after its question
  function pictures() {
    return fetching = fetching || load().then(function () {
      todo = todo.concat(KIT.shuffle((data ? data.questions : []).filter(function (q) { return !has(q) && todo.indexOf(q.pic.file) < 0; }).map(function (q) { return q.pic.file; })));
      function one(n) {
        var f = todo.shift(); if (!f) return Promise.resolve(); if (src[f]) return one(1); var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 30000), o = { cache: n > 1 ? 'reload' : 'force-cache' }; if (ctl) o.signal = ctl.signal;
        return fetch('pics/' + f, o).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(unpacked).then(function (im) { src[f] = im; if (some && Object.keys(src).length >= SOME) { some(); some = null; } return 0; }, function () { todo.push(f); return new Promise(function (go) { setTimeout(go, Math.min(20000, 1500 * n), n + 1); }); }).then(function (n) { clearTimeout(t); return one(n || 1); });
      }
      more = function () { one(1); one(1); };        // the first time some are wanted now, two more fetch beside the four, which may still be busy with others
      return Promise.all([one(1), one(1), one(1), one(1)]);
    });
  }
  // these questions are about to be asked: their paintings go to the front of the line, in this order
  function first(qs) { var L = qs.filter(function (q) { return !has(q); }).map(function (q) { return q.pic.file; }); if (!L.length) return; todo = L.concat(todo.filter(function (f) { return L.indexOf(f) < 0; })); if (more) { more(); more = null; } }
  // for a phone that comes back into a cup: it waits for the questions, but not for ever
  function ready() { return within(load(), 5000); }
  function within(p, ms) { return Promise.race([p, new Promise(function (f) { setTimeout(f, ms); })]); }
  // for somebody who plays alone, where the paintings are among these packs: the first few of them, for a race to be made from. A phone on a slow line goes on without them
  function whole(packs) { var lack = !!packs && !!data && data.questions.some(function (q) { return packs.indexOf(q.kind) >= 0 && !has(q); }); if (lack) pictures(); return Promise.all([Glasses.ready(packs), lack ? within(enough, 9000) : 0]); }
  function kinds() { return KIT.subjects().concat(data ? data.packs.filter(function (p) { return !p.in; }).map(function (p) { return p.k; }) : [], Glasses.count() ? ['glasses'] : []); }        // Listening Glasses keeps its list itself (glasses.js)
  // whose turn a question is asked in: a pack can be part of one of the game's own subjects (tools/mix.py, "in")
  function turnOf(q) { var p = q.kind && data && data.packs.filter(function (x) { return x.k === q.kind; })[0]; return p && p.in || kindOf(q); }
  function isPainting(q) { return !!q.pic && q.pic.kind === 'image'; }
  function count() { return data ? data.questions.length : 0; }        // how much of the list this phone can be asked from, from its beginning
  // the same lists without the paintings that are not here yet. Nothing but those is chosen, and none has come: then they stay in, and the picture appears as it arrives. Never another pack than was chosen
  function held(L) { var out = {}, some = false; Object.keys(L).forEach(function (k) { out[k] = L[k].filter(has); some = some || out[k].length > 0; }); return some ? out : L; }
  function own(k) { return KIT.subject(k) || (k === 'glasses' ? Glasses.own : SEEN); }
  // the packs that can have a card in Options, beside the game's own subjects
  function packs() { return (data ? data.packs : []).filter(function (p) { return !p.in; }).map(function (p) { return { k: p.k, name: p.name, short: p.short, few: p.few, n: data.questions.filter(function (q) { return q.kind === p.k; }).length }; }).concat(Glasses.card()); }
  // the lists by kind, each only as far as everybody has it. A kind that somebody has nothing of is left out, for all. packs: only these. When nobody can be asked from any of them, it is Olympics, which every phone has
  function lists(pool, packs) {
    var L = {}, some = false; kinds().forEach(function (k) {
      if (packs && packs.indexOf(k) < 0) return; if (k === 'glasses') { L[k] = Glasses.list(pool, packs); some = some || L[k].length > 0; return; } var s = own(k), at = s === SEEN ? 2 : s.at, n = pool ? pool[at] || 0 : 1e9, all = s.all.slice(0, n); L[k] = s === SEEN ? all.filter(function (q) { return q.kind === k; }) : all.concat(SEEN.all.slice(0, pool ? pool[2] || 0 : 1e9).filter(function (q) { return turnOf(q) === k; })); some = some || L[k].length > 0;
    }); return some || !packs || packs.join() === 'olympics' ? pool ? L : held(L) : lists(pool, ['olympics']);
  }
  // a painting in a race: is it shown beside the answers, or above them?
  function beside(q) { return q.pic.w < q.pic.h * 1.12 || matchMedia('(orientation: landscape) and (max-height: 500px)').matches; }
  function crop(q) { if (isPainting(q)) return true; var p = q.pic && !q.w && data && data.packs.filter(function (x) { return x.k === q.kind; })[0]; return p && p.small; }
  // can it be asked in a race? small: also with a small picture beside it, which pages before 57 cannot
  function fits(q, small) { return !q.pic || !!q.w || small && !!crop(q); }
  function stamp(q) { var c = crop(q), e = c && drawing(q); if (e && c !== true) e.firstChild.setAttribute('viewBox', c.join(' ')); return e || null; }        // that small picture
  function kindOf(q) { return q.kind || KIT.subjects().filter(function (k) { return KIT.subject(k).all.indexOf(q) >= 0; })[0]; }
  // which kind question i is about, best first: its own turn, and then the others, should its list be used up. Here, and only here, is said how large a part each kind has: now all have the same. Should they differ one day, a kind stands in the bag more than once
  // packs: they were chosen in Options. Then two take turns strictly; pages before 57 let one of two come twice in a row now and then, and a page beside them has to do the same
  function turn(seed, i, kinds, packs) {
    var n = kinds.length, bag = function (b) { return kinds.slice().sort(function (x, y) { return hash(seed + 'bag' + b + x) - hash(seed + 'bag' + b + y); }); }, b = n > 5 || packs && n === 2 ? 0 : Math.floor(i / n), now = bag(b), at = i % n;        // more kinds than a round has questions: the same order again, or a kind could come twice in a round
    if (b && n > 2 && now[0] === bag(b - 1)[n - 1]) now.unshift(now.splice(1, 1)[0]);
    return now.slice(at).concat(now.slice(0, at));
  }
  /* One question. o: lists, seed, i, lv (the level the race asks for), r (a number from 0 to 1, or nothing for a dice), had, topics, answers: what to keep away from; season; words: no pictures here;
     packs in force: level (one for everybody; without it each phone's own) and small (a small picture can stand beside the question);
     drawn: in a subject that has a pack in it, whether this one should have a picture;
     part: which eighth of each list has its turn. A group's cups go through the eighths one after the other, so an evening does not meet the same lake twice; old: what this phone has seen, where phones need not agree */
  // soon: a question its pack wants met early. It is the first race's fourth, or the next one's after that, but never beside one of its own topic; once this phone has seen it, it is a question like any other. apart (above): how hard two of one topic in a race are kept from one another
  function soon(q, i, old, topics) { return !q.soon || old[q.id] ? 0 : i >= q.soon && !topics[q.topic] ? -5000 : 5000; }
  // last: a question that closes its pack. Where that pack is asked alone, it waits until all the others have been asked; among other packs it is like any other
  function closes(q, L, had) { return !!q.last && L.some(function (x) { return !x.last && !had[x.id]; }); }
  function choose(o) {
    var order = turn(o.seed, o.i, Object.keys(o.lists).filter(function (k) { return o.lists[k].some(function (q) { return !o.words || fits(q, o.small); }); }), !!o.level), best = null, mixed = {}; (data ? data.packs : []).forEach(function (p) { if (p.in) mixed[p.in] = true; });
    for (var n = 0; n < order.length && !best; n++) {
      var k = order[n], want = KIT.tune(o.lv, o.r, k, o.level), bc = Infinity; o.lists[k].forEach(function (q) {
        if (o.had[q.id] || o.words && !fits(q, o.small)) return;
        var c = Math.abs(KIT.rank(q) - want) * 60 + (k === 'olympics' && q.season && q.season !== o.season ? 1500 : 0) + (o.drawn !== undefined && mixed[k] && o.drawn !== !!q.pic ? 900 : 0) + (o.topics[q.topic] ? q.apart || 90 : 0) + (o.old ? soon(q, o.i, o.old, o.topics) : 0) + (order.length === 1 && closes(q, o.lists[k], o.had) ? 5000 : 0) + (o.answers[q.a[0]] ? 70 : 0) + (Math.floor(hash('part' + q.id) * 8) === o.part % 8 ? 0 : 50) + (o.old ? (o.old[q.id] || 0) + 40 * Math.random() : hash(o.seed + q.id)); if (c < bc) { bc = c; best = q; }
      });
    }
    if (best && !o.sheet && !has(best)) { var h = held(o.lists); if (h !== o.lists) { o = Object.assign({}, o, { lists: h, sheet: true }); return choose(o) || best; } }        // sheet: what is worked out for all phones alike says the painting, whoever has it
    return best;
  }
  function part(cup, i) { return (cup.no || 0) * 5 + i; }
  /* Everything the sprints of a cup ask: { place in the cup: [round: [question]] }. seasons: { sport: 'W' or 'S' }, and only sprints are in it. ask(i, r): the packs and the level that are in force in round r of sport i. They can change in a pause, so it is worked out round by round:
     a change leaves every round before it as it was, for everybody. Without it, all there is, at this phone's own level. A sprint on its own is a cup of one (together.js), with ten questions in a round. */
  function sheet(cup, pool, seasons, ask) {
    var L = ask ? null : lists(pool), had = {}, out = {}, by = cup.sprint.asked > SHORT.length ? LONG : SHORT; cup.seq.forEach(function (w, i) {
      if (!seasons[w]) return; out[i] = []; for (var r = 0, n = cup.sprint.each && cup.sprint.each[w] || cup.sprint.rounds; r < n; r++) {        // each: a sport whose rounds are its own number
        
        var topics = {}, answers = {}, seed = 'cup' + cup.at + '|' + i, qs = [], A = ask && ask(i, r), maps = 0; if (A) L = lists(pool, A.p); for (var j = 0; j < cup.sprint.asked; j++) {
          var want = { lists: L, sheet: true, seed: seed, i: r * cup.sprint.asked + j, lv: by[j % by.length], r: hash(seed + '|' + r + 'lv' + j), level: A && A.l, had: had, topics: topics, answers: answers, season: seasons[w], drawn: (r + i + (cup.no || 0)) % 2 === 0 && !(A && maps), part: part(cup, i) };
          var q = choose(want) || (want.had = had = {}, choose(want));        // a small pack can come to its end within a sprint: then it begins again
          if (q) { had[q.id] = topics[q.topic] = answers[q.a[0]] = 1; qs.push(q); if (q.pic && turnOf(q) !== q.kind) maps++; }        // maps: a round of nothing but Olympics has one city on a map at most, and not five
        } out[i].push(qs);
      }
    }); return out;
  }
  // In place of a question that was open when the cup was paused: one like it that nobody can have thought about meanwhile. had: what is not to come
  function other(cup, pool, season, i, r, j, had, A, was) { var seed = 'cup' + cup.at + '|' + i; return choose({ lists: Glasses.like(lists(pool, A && A.p), was, had), level: A && A.l, seed: seed + 'other', i: r * cup.sprint.asked + j, lv: SHORT[j % SHORT.length], r: hash(seed + '|' + r + 'lv' + j), had: had, topics: {}, answers: {}, season: season, part: part(cup, i) }); }
  // what this phone has been asked in the chases of the cup that began at this time, so that no chase of it repeats another
  function asked(at, clear) { var a = KIT.store.get('cupasked', null), had = {}; if (clear) KIT.store.set('cupasked', null); if (clear || !a || a.at !== at) return had; a.ids.forEach(function (id) { had[id] = 1; }); return had; }
  function remember(ids, at) { if (at) { var a = KIT.store.get('cupasked', null); KIT.store.set('cupasked', { at: at, ids: (a && a.at === at ? a.ids : []).concat(ids) }); } var g = {}; ids.forEach(function (id) { var q = find(id), s = own(kindOf(q)); (g[s.seen] = g[s.seen] || { s: s, ids: [] }).ids.push(id); }); Object.keys(g).forEach(function (k) { KIT.remember(g[k].ids, g[k].s); }); }
  function old() { var c = {}; KIT.subjects().map(KIT.subject).concat(SEEN, Glasses.own).forEach(function (s) { Object.assign(c, KIT.stale(KIT.store.get(s.seen, []), s.all)); }); return c; }
  function find(id) { return by[id] || Glasses.find(id) || KIT.subjects().reduce(function (f, k) { return f || KIT.subject(k).all.filter(function (q) { return q.id === id; })[0]; }, null); }
  function drawing(q) { return q.pic && data ? Picture.show(q.pic, data.pictures[q.kind], q.alt, q.pic.file && (src[q.pic.file] || 'pics/' + q.pic.file)) : null; }        // the picture a question is about, ready to be put above it
  root.Mix = { kinds: kinds, packs: packs, fits: fits, soon: soon, stamp: stamp, load: load, ready: ready, pictures: pictures, first: first, held: held, whole: whole, has: has, beside: beside, count: count, lists: lists, kindOf: kindOf, turnOf: turnOf, turn: turn, choose: choose, part: part, sheet: sheet, other: other, remember: remember, asked: asked, old: old, find: find, drawing: drawing };
  KIT.ready.then(load, load).then(pictures);
})(window);
