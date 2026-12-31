/* Olympics Dash, the newest page. A phone can bring back an old copy of the page, also when somebody refreshes. So on opening, and whenever the phone comes back to the game, it asks which page is out now, and if that is a newer one it loads it by itself.
   Only on the start page and in the waiting room, never while anything is being played, typed or chosen; and only once for each page, so that it can never go round in circles. The number is the ?v= behind every file in index.html. */
(function () {
  'use strict';
  var KIT = window.__od.kit, mine = +(/[?]v=(\d+)/.exec(document.currentScript.src) || [])[1], last = 0, tried = '';
  function up(id) { var e = document.getElementById(id); return !!e && !e.hidden; }
  function idle() { var m = window.__tg.snap().mode, a = document.activeElement; return !document.hidden && !Options.see() && !(a && a.tagName === 'INPUT') && !up('board') && (m === 'lobby' || m === 'off' && (up('home') || up('gate'))); }
  function look() {
    var now = Date.now(), where = location.pathname + location.search; if (!mine || last && now - last < 20000) return; last = now;
    fetch(where, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var v = +(/fresh\.js[?]v=(\d+)/.exec(t) || [])[1]; try { tried = sessionStorage.getItem('od_fresh') || tried; } catch (e) { /* then only as long as this page lives */ }
      if (!(v > mine) || String(v) === tried || Date.now() - now > 6000 || !idle()) return;
      tried = String(v); try { sessionStorage.setItem('od_fresh', tried); } catch (e) { return; }
      if (window.__tg.snap().mode === 'lobby') KIT.store.set('room', { lobby: Date.now() }); location.reload();        // and straight back into the waiting room
    }).catch(function () { /* no connection: next time */ });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) look(); }); window.addEventListener('pageshow', function (e) { if (e.persisted) look(); }); look();
})();
