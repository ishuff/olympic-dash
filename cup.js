/* Olympics Dash, the Trivia Cup: what is seen of it. Several sports in a row, points by place, one podium at the end. Which sports, and who has how many points, comes from the scoreboard (Cup.js); when to show
   what is in together.js. Here are only the table of points, the words between two sports, the hour of the day, and the podium.
   There is one table for the whole of it: a drawing over a column for each sport, a line for each person. It stands under the start of the next sport, and at the end on paper under the podium. */
(function () {
  'use strict';
  var KIT = window.__od.kit, el = KIT.el;
  /* One day, one cup. How far into the day a sport lies (0 the first, 1 the last), and which of the game's three skies that is: on the water sunrise, noon and dusk; on the snow the first light, the morning, the evening
     and the northern lights. The podium is always under those */
  function hour(world, i, n) { var d = n > 1 ? i / (n - 1) : 0, wet = world === 'summer' || world === 'diving' || world === 'basketball'; return wet ? d < 0.25 ? 0 : d < 0.55 ? 2 : 1 : d < 0.2 ? 0 : d < 0.55 ? 1 : d < 0.9 ? 0 : 2; }
  // a chase in a cup is half as long: its own line in pace.js
  function course(world) { return world + 'Half'; }
  // The name, the type, and the one thing to know. s: what a sprint is in a cup (asked, rounds)
  var NAME = { summer: 'Rowing', winter: 'Skiing', biathlon: 'Biathlon', aerials: 'Aerials', diving: 'Diving', basketball: 'Basketball' }, COUNT = ['', 'one', 'two', 'three', 'four', 'five'];
  function words(world, s) {
    var P = Pace.WORLDS[course(world)], n = COUNT[s.rounds], m = P && P.metres.toLocaleString('en-CA') + '\u00a0m';
    return { name: NAME[world], type: P ? 'Trivia Chase, ' + m : world === 'basketball' ? 'Trivia Sprint, three rounds' : 'Trivia Sprint, ' + n + (world === 'diving' ? ' dive' : ' jump') + (s.rounds > 1 ? 's' : '') + ' each',
      twist: world === 'biathlon' ? 'One stop. A miss adds 50\u00a0m.' : world === 'aerials' ? 'Tap as your skis touch snow.' : world === 'diving' ? 'Tap when your hands point down.' : world === 'basketball' ? 'Right answers are balls to shoot.' : 'Right answers move you ahead.' };
  }
  // the levels, for whoever chooses one. The scoreboard has the numbers (CUPS in Cup.js), and a test holds the two together
  var LEVELS = { quick: ['Quick Cup', 'Two chases and a sprint'], classic: ['Classic Cup', 'Two chases and two sprints'], grand: ['Grand Cup', 'Three chases and two sprints'] };
  function drawing(w) { var e = el('span', 'ev-'); e.innerHTML = '<svg class="ev" viewBox="0 0 44 26" aria-hidden="true"><use href="#e-' + w + '"/></svg>'; e.append(el('span', 'said', NAME[w])); return e; }

  /* ---------- the table ----------
     q: the cup, as the scoreboard tells it. dot(id): somebody's colour. The lines lie in the new order from the beginning, and are first moved to where they were; so whatever happens, what is left is right.
     What there is to see is told in the order that keeps it open longest. The points of the last sport come in from the last place up, each at once into its sum. Now everybody can see who will pass whom, and for a moment
     nothing happens. Then every line that has to move lifts at the same moment, they all cross, and they are set down together. The line under each name is as long as its points, in that person's colour: the cup itself is a race.
     Everything follows from the clock alone (at), so a phone that comes late, or stood still, shows what the others show. box.ends: when it is over, in seconds. */
  // Counted like music, on the beat of the oars on the title screen: a stroke is five beats, two of pull and three of glide. Everything here begins on a beat, or on the half beat, and lasts whole beats; only the lengths differ
  var STROKE = Scene.STROKE, BEAT = STROKE / 5, FIRST = 2 * BEAT, COUNT_UP = 2 * BEAT, HOLD = BEAT, LIFT = BEAT, CROSS = 2 * BEAT;
  function ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  function table(q, me, dot, title) {
    var box = el('div', q.legs.length ? 'cup' : 'cup opening'), head = el('div', 'cuph'), ol = el('ol'), last = q.legs.length - 1, was = {}, rows = [], n = q.table.length;
    box.style.setProperty('--n', q.seq.length); head.append(el('b', '', title)); q.seq.forEach(function (w, i) { var d = drawing(w); d.className = i === q.i && !q.over ? 'on' : ''; head.append(d); }); head.append(el('span')); box.append(head, ol);
    q.table.forEach(function (o) { was[o[0]] = o[2]; if (last >= 0) q.legs[last].r.forEach(function (x) { if (x[0] === o[0]) was[o[0]] -= x[2]; }); });
    var before = q.table.map(function (o, i) { return { id: o[0], p: was[o[0]], i: last ? i : q.who.indexOf(o[0]) }; }).sort(function (a, b) { return b.p - a.p || a.i - b.i; }).map(function (o) { return o.id; }), top = Math.max(1, q.table.length ? q.table[0][2] : 1);        // before the first sport, as they came
    q.table.forEach(function (o, i) {
      var d = dot(o[0]), li = el('li', o[0] === me ? 'mine' : ''), sum = el('strong'), at = el('span', 'at'), R = { li: li, sum: sum, at: at, from: was[o[0]], to: o[2], place: o[3], old: last > 0 ? 1 + q.table.filter(function (y) { return was[y[0]] > was[o[0]]; }).length : '', i: i, old_i: before.indexOf(o[0]), now: null, go: 0 };
      li.style.setProperty('--own', d.style.background || 'transparent'); li.append(at, d, el('span', 'nm', o[1])); q.seq.forEach(function (w, k) { var x = q.legs[k] && q.legs[k].r.filter(function (y) { return y[0] === o[0]; })[0], e = el('span', 'pt', x ? x[2] : q.legs[k] ? '\u2013' : ''); if (k === last) R.now = e; li.append(e); }); li.append(sum); ol.append(li); rows.push(R);
    });
    // when each thing happens: how it stood, the points, a beat of stillness, and the shuffle (up for a beat, across for two, down for one)
    var step = n > 4 ? BEAT / 2 : BEAT, moves = rows.filter(function (R) { return R.old_i !== R.i; }), t = Math.ceil((FIRST + (n - 1) * step + COUNT_UP) / BEAT - 0.01) * BEAT, go = 0, cues = [];
    rows.forEach(function (R) { R.in = FIRST + (n - 1 - R.old_i) * step; cues.push([R.in, 'point', n - 1 - R.old_i]); });
    if (moves.length) { go = t + HOLD; t = go + 2 * LIFT + CROSS; moves.forEach(function (R) { R.go = go; }); cues.push([go, rows[0].go && last > 0 ? 'lead' : 'swap', 0]); } box.ends = last < 0 ? 0 : t;
    function at(t) {
      var h = rows.length ? rows[0].li.offsetHeight : 0; rows.forEach(function (R) {
        var c = ease((t - R.in) / COUNT_UP), v = R.from + (R.to - R.from) * c, u = R.go ? ease((t - R.go - LIFT) / CROSS) : 1, up = R.go ? ease((t - R.go) / LIFT) * (1 - ease((t - R.go - LIFT - CROSS) / LIFT)) : 0, d = R.old_i - R.i, pop = ease((t - R.in) / BEAT), s = R.li.style;
        R.sum.textContent = last || t >= R.in ? Math.round(v) : ''; s.setProperty('--b', v / top); R.at.textContent = t >= (R.go ? R.go + LIFT + CROSS / 2 : box.ends - 0.1) ? R.place : R.old; if (R.now) { R.now.style.opacity = pop < 1 ? pop : ''; R.now.style.transform = pop < 1 ? 'scale(' + (1.35 - 0.35 * pop) + ')' : ''; }
        s.transform = up || u < 1 ? 'translate(' + (d > 0 ? 6 : -6) * Math.sin(Math.PI * u) * up + 'px,' + (d * h * (1 - u) - 3 * up) + 'px) scale(' + (1 + 0.025 * up) + ')' : ''; s.setProperty('--up', up); s.zIndex = R.go && t >= R.go && t < box.ends ? (d > 0 ? 20 : 10) - R.i : '';        // who rises passes over who falls
      });
    }
    function done() { if (last >= 0) at(1e9); else rows.forEach(function (R) { R.sum.textContent = R.at.textContent = ''; }); }
    // late: how many seconds of it have passed already. sound: where the notes go. then: when it stands still. clock: seconds by a clock of the caller's own, which may be paused
    box.play = function (late, sound, then, clock) {
      then = then || function () {}; if (last < 0 || KIT.reduced || late > box.ends) { done(); then(); return; } var t0 = performance.now() - late * 1000; cues = cues.filter(function (c) { return c[0] >= late; }).sort(function (a, b) { return a[0] - b[0]; }); at(late);
      (function frame() { if (!box.isConnected) return; var t = clock ? clock() : (performance.now() - t0) / 1000; at(t); while (cues.length && cues[0][0] <= t) { var c = cues.shift(); if (sound) sound.play(c[1], c[2]); } if (t < box.ends) requestAnimationFrame(frame); else { done(); then(); } })();
    };
    done(); return box;
  }

  /* ---------- the podium ----------
     On the hill, at night, under the northern lights: Aerials' own picture and steps. Everybody waits beside the steps until the last points are in and the lines have changed places; then third, second and the winner run and bound up (dance.js), and only with the winner the words. The colours are the ones everybody has in Aerials and Diving, by the order in which they came into the cup */
  function podium(o) {
    var q = o.cup, root = el('section', 'aerials h2 cupend'), c = el('canvas'), sheet = el('div', 'sheet final'), alive = true, t0 = performance.now(), place = {}, TRIM = { '#e8623f': '#cfe3f7' }, A = Aerials.COLOURS; q.table.forEach(function (x) { place[x[0]] = x[3]; });
    var own = {}; q.who.forEach(function (id, i) { own[id] = A[i % A.length]; }); function dot(id) { var d = el('i', id === o.me ? 'dot own' : 'dot'); d.style.background = own[id]; return d; }
    var first = q.table.filter(function (x) { return x[3] === 1; }), names = first.map(function (x) { return x[1]; }), you = first.length === 1 && first[0][0] === o.me;
    var says = you ? 'You win the ' + q.n : first.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] + ' share the ' + q.n : names[0] + ' wins the ' + q.n, h2 = el('h2', '', 'Final Results'); sheet.append(h2);
    if (q.tie) sheet.append(el('p', 'tie', 'Level on points. ' + (you ? 'You' : names[0]) + (q.tie === 'firsts' ? ' won more sports.' : ' did better in the last sport.')));
    var T = table(q, o.me, dot, ''); if (q.table.length > 5) T.classList.add('many'); sheet.append(T); var go = el('button', 'primary', q.next ? 'On to the ' + q.next.n : q.n + ' again'), foot = el('div', 'foot two'), out = el('button', 'link', o.self ? 'Another game' : 'Waiting room'), again = q.next && el('button', 'link', q.n + ' again'); if (again) foot.append(again); else foot.classList.remove('two'); foot.append(out); sheet.append(go, foot);
    [go, again, out].forEach(function (b) { if (b) b.type = 'button'; }); function start(k, b) { b.onclick = function () { [go, again].forEach(function (x) { if (x) x.disabled = true; }); b.textContent = 'Starting'; o.start(k); }; } start(q.next ? q.next.k : q.k, go); if (again) start(q.k, again); out.onclick = o.out;
    var bar = el('header'), x = el('button', 'out bars'); x.type = 'button'; x.innerHTML = Hold.bars; x.setAttribute('aria-label', 'Menu'); x.onclick = o.menu; bar.append(el('span', 'rnd'), x); root.append(c, bar, sheet); sheet.classList.add('still'); o.root.append(root); var V = new Venue(c, { reduced: KIT.reduced, angle: 10, hour: 2 }); var all = q.table.map(function (x) { return { main: own[x[0]], trim: TRIM[own[x[0]]], place: x[3], n: q.who.indexOf(x[0]) }; }); all.gold = 0; V.podium(all); V.hushed = true;
    // gold: when the winner lands on the top step, a heartbeat counted from the beginning of all this: the waiting, the bounding up and the dancing are one rhythm
    var sound = new Aerials.Sound(KIT), HEART = Dance.HEART, gold = KIT.reduced ? 0.1 : Math.ceil((T.ends + 1.5 * HEART) / HEART - 0.01) * HEART, told = false; sound.wake(); T.play(0, sound);
    function tell() { told = true; V.hushed = false; h2.textContent = says; sheet.classList.remove('still'); sheet.classList.add('told'); sound.play('medals'); }
    (function frame() { if (!alive) return; requestAnimationFrame(frame); V.resize(); var t = (performance.now() - t0) / 1000; if (t >= gold && !told) tell(); V.party = t - gold || 0.001; V.draw(t, null, V.empty('end', V.W > V.H ? 0.62 : Math.min(0.46, (V.H - sheet.offsetHeight) / V.H * 0.86)), true); })();
    return { out: o.out, note: function (s) { go.disabled = false; go.textContent = q.next ? 'On to the ' + q.next.n : q.n + ' again'; if (again) { again.disabled = false; again.textContent = q.n + ' again'; } var p = sheet.querySelector('.note') || el('p', 'note'); p.textContent = s; sheet.insertBefore(p, go); }, close: function () { alive = false; root.remove(); sound.rest(); } };
  }
  window.Cup = { hour: hour, course: course, words: words, table: table, podium: podium, NAME: NAME, LEVELS: LEVELS };
})();
