/* Olympics Dash, Listening Glasses: a passage of a song as plain prose, four titles, and afterwards the title and the artist. A pack like the others (mix.js), but for this: its passages are not in the page. glasses.json has only titles, artists and levels.
   The passages come from the scoreboard (Glasses.js there), and only to a phone whose group may have them. Any other phone is told of an empty list, and never sees the category.

   The scoreboard's list is only ever added to at its end: [id, passage] where one first came, [id, 0] from where on it is not asked any more, [id, 1] from where on it is again. So its first so many entries say the same on every phone, and a group keeps to
   as many as everybody in it has (the fourth number of pool, Room.js). A corrected passage comes in the place of the old one and changes nothing in what is asked.

   A passage takes longer to read than a question, so it has more time: MORE seconds each, whatever its length, so that all phones reckon the same, also where one has a corrected passage and another has not yet. Alone the first MORE seconds cost nothing.
   A round of a sprint has one clock, and is that much longer for each passage on its sheet (more). A chase has no clock on a question, and stays as it is: there everybody has a passage in the same turns. */
(function (root) {
  'use strict';
  var KIT = root.__od.kit, store = KIT.store, K = 'glasses', NAME = 'Listening Glasses', MORE = 10, LEAST = 5, ENOUGH = 20, EVERY = 240000;        // LEAST: with fewer than these the category is not there. ENOUGH: from here on it is also in where nobody has chosen any packs
  var has = { g: '', v: -1, L: [], F: {} }, by = {}, all = 0, room = 0, frames = null, busy = null, at = 0, failed = 0, settled = false;        // has: as it is kept on this phone: whose, which version, the list, and what the page knows of its songs. room: how much of the list everybody here has, from the scoreboard

  // as much of the list as this phone can ask from: up to the first passage whose titles it does not know (yet)
  function reach() { var i = has.L.findIndex(function (e) { return typeof e[1] === 'string' && !has.F[e[0]]; }); return i < 0 ? has.L.length : i; }
  function set(g, v, L, F) {
    has = { g: g, v: v, L: L, F: F }; store.set(K, g ? has : null); all = reach();
    L.forEach(function (e) { var f = F[e[0]]; if (f && typeof e[1] === 'string') by[e[0]] = Object.assign(by[e[0]] || {}, { id: e[0], kind: K, title: NAME, level: f.level, topic: 'lg ' + f.by, apart: 600, q: e[1], a: f.a, tell: f.a[0] + ', ' + f.by, fact: '' }); });        // apart: two songs of one artist hardly ever meet in a race
    KIT.redraw(); if (root.Options) Options.fresh(); if (root.Mix && Mix.more) Mix.more();
  }
  // what can be asked, when everybody has the first n entries
  function upto(n) { var on = {}, ids = []; has.L.slice(0, Math.min(n, all)).forEach(function (e) { if (typeof e[1] === 'string') ids.push(e[0]); on[e[0]] = e[1] !== 0; }); return ids.filter(function (id) { return on[id]; }).map(function (id) { return by[id]; }); }
  function list(pool, packs) { var L = upto(pool ? pool[3] || 0 : 1e9); return L.length >= (packs ? LEAST : ENOUGH) ? L : []; }
  function card() { var n = upto(root.__od.away ? room : 1e9).length; return n < LEAST ? [] : [{ k: K, name: NAME, few: true, told: true, n: n }]; }

  /* ---------- from the scoreboard ---------- */
  function say(body) {
    var ctl = root.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 20000), o = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }; if (ctl) o.signal = ctl.signal;
    return fetch(KIT.board, o).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { clearTimeout(t); return d; }, function (e) { clearTimeout(t); throw e; });
  }
  function songs(L) {        // the titles, only for a phone that has passages, and again when there is a passage of a song they do not know
    if (frames && L.every(function (e) { return frames[e[0]]; })) return Promise.resolve(frames);
    return fetch('glasses.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { if (d.version !== 1) return {}; frames = {}; d.questions.forEach(function (q) { frames[q.id] = q; }); return frames; });
  }
  function look() {
    var g = KIT.group(); if (busy) return busy; if (!g) return Promise.resolve(); at = Date.now(); if (has.g !== g) set('', -1, [], {});
    return busy = say({ g: g, glasses: has.v }).then(function (d) {
      if (!d || d.error === 'try again') throw 0; if (!d.ok || d.same || !Array.isArray(d.L) || KIT.group() !== g) return;        // not ok: a scoreboard that knows nothing of this, or no such group
      if (!d.L.length) { store.set(K, { g: g, v: 0, L: [], F: {} }); if (!root.__od.away) set(g, 0, [], {}); return; }        // not (any more) for this group. What a race or a cup is under way with stays to its end; on the phone nothing is kept
      return songs(d.L).then(function (F) { set(g, d.v, d.L, F); });
    }).then(function () { failed = 0; }, function () { failed++; at = Date.now() - EVERY + Math.min(120000, 4000 * failed); }).then(function () { busy = null; settled = true; });
  }
  setInterval(function () { if (!document.hidden && Date.now() - at >= EVERY) look(); }, 3000);
  // what was kept is there at once, also for a phone that is loaded again in the middle of a cup
  var was = store.get(K, null); if (was && was.g && was.g === KIT.group() && Array.isArray(was.L) && was.F) { set(was.g, was.v, was.L, was.F); settled = true; } else if (was) store.set(K, null);
  KIT.ready.then(look, look);
  function ready(packs) { return settled || packs && packs.indexOf(K) < 0 ? Promise.resolve() : Promise.race([busy || look(), new Promise(function (f) { setTimeout(f, packs ? 5000 : 2000); })]); }

  /* ---------- on the screen ---------- */
  function is(q) { return !!q && q.kind === K; }
  // h: where the question stands, box: its answers. The longer, the smaller, as with other long questions (glasses.css)
  function fit(h, q, box) { var n = is(q) ? q.q.length : 0; h.style.minHeight = ''; h.classList.remove('told'); h.classList.toggle('song', n > 0); h.classList.toggle('full', n > 130); h.classList.toggle('most', n > 185); box.classList.toggle('songs', n > 0); }
  // the answer, where the passage stood. The passage keeps its room, so that nothing moves
  function tell(h, q) { if (!is(q)) return; h.style.minHeight = h.offsetHeight + 'px'; h.textContent = q.tell; h.classList.add('told'); }

  root.Glasses = {
    count: function () { return all; }, list: list, card: card, ready: ready, look: look, find: function (id) { return by[id] || null; }, room: function (n) { room = n || 0; },
    own: { seen: 'seenglasses', at: 3, get all() { return upto(1e9); } },
    extra: function (q) { return is(q) ? MORE : 0; }, more: function (qs) { return MORE * (qs || []).filter(is).length; },
    // in place of a question that was open when the cup was paused (Mix.other): a passage for a passage, and none for another question, because the round's clock is already set
    like: function (L, was, had) { var P = L[K] || [], rest = Object.keys(L).filter(function (k) { return k !== K && L[k].length; }), o = {}; if (!was || !P.length) return L; if (is(was)) { if (!P.some(function (q) { return !had[q.id]; })) return L; o[K] = P; return o; } if (!rest.length) return L; rest.forEach(function (k) { o[k] = L[k]; }); return o; },
    fit: fit, tell: tell
  };
})(window);
