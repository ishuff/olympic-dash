/* Olympics Dash, Diving: the event in a dozen facts. The event itself is Aerials' own (aerials.js, aerials-rules.js, aerials-room.js), run with another sport:
   this is the card that says what is different. The dive is diving-dive.js, the pool diving-venue.js, the podium and the judges' cards diving-party.js. */
(function () {
  'use strict';
  var D = DiveJump, rules = AerialRules.For(D);
  /* The sounds, by the game's own band. A pool holds its breath: feet on the platform, air, water. b: the band, t: when, k: how long, or which entry (0 to 5) */
  var SOUNDS = {
    hush: function (b, t) { b.hiss(t, 3.0, 0.016, 'lowpass', 520, 340, 0.5, 1.2); },                  // water moving against the side
    push: function (b, t, k) {                                                                         // the weight going down, and leaving. An armstand only lets go
      if (k > 3) { b.hiss(t + k - 0.5, 0.5, 0.020, 'bandpass', 900, 500, 0.3, 0.3); return; }
      b.drum(t + k - 0.34, 0.07, 66); b.hiss(t + k - 0.10, 0.12, 0.030, 'bandpass', 1500, 900, 0.15, 0.01);
    },
    air: function (b, t, k) { b.hiss(t + 0.1, k - 0.1, 0.034, 'bandpass', 420, 1050, 0.6, k * 0.75); },       // the air, a little louder as they fall
    snow: function (b, t) { b.hiss(t, 1.1, 0.12, 'lowpass', 2400, 420, 0.5, 0.012); b.drum(t, 0.14, 62); },        // the water closing over them, the same for all; what it really was comes with the second view
    felt: function (b, t) { b.drum(t, 0.12, 88); b.hiss(t, 0.4, 0.04, 'lowpass', 1300, 380, 0.4, 0.01); },
    out: function (b, t, k) { t += 0.35;                                                                         // the water. A clean one is a tear in silk, then nothing. A flop is one good slap
      if (k === 5) { t += D.FLAT; b.hiss(t, 0.16, 0.30, 'highpass', 1500, 700, 0.5, 0.002); b.drum(t, 0.42, 132); b.hiss(t + 0.04, 1.5, 0.15, 'lowpass', 2600, 380, 0.5, 0.03); b.hiss(t + 0.6, 1.2, 0.05, 'bandpass', 2600, 1300, 0.4, 0.2); return; }
      b.hiss(t, [0.24, 0.30, 0.45, 0.7, 1.0][k], [0.10, 0.10, 0.12, 0.14, 0.17][k], 'bandpass', [3800, 3300, 2700, 2100, 1700][k], [900, 800, 700, 560, 460][k], 0.3, 0.004);
      b.drum(t + 0.02, [0.10, 0.12, 0.16, 0.20, 0.26][k], [58, 60, 64, 70, 76][k]); b.hiss(t + 0.2, 1.5, 0.030 + 0.012 * k, 'lowpass', 900, 260, 0.6, 0.25);
    }
  };
  /* The landing in two moments, as on the snow (aerials-rules.js). The hands meet the water on every phone at once and spray goes up, the same for every dive. When word of the tap has had time
     to go round, one cut to the view at the water, a breath earlier, and there the entry is. on: { gone: since the touch; out: since the cut, or -1; felt: since the tap on this phone, or -1 } */
  function hide(V, on, j, main) {
    if (on.out >= 0) return; var x = V.x, s = V.eye.s, at = V.at3(j.x1, 0, 0), v = on.gone, i, k, g, u = on.felt, r;
    if (u >= 0) { r = (0.9 + 2.2 * (1 - Math.exp(-u / 0.32))) * s; k = (1 - Math.exp(-u / 0.1)) * (0.28 + 0.4 * Math.exp(-u / 0.45)); x.save(); x.translate(at[0], at[1]); x.scale(1, 0.42); g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, Scene.kit.rgba('#fff3df', k)); g.addColorStop(0.28, Scene.kit.rgba(main, k)); g.addColorStop(0.6, Scene.kit.rgba(main, k * 0.45)); g.addColorStop(1, Scene.kit.rgba(main, 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.restore(); }        // the tap, answered at once: their colour in the water below them
    if (v === undefined) return; if (V.reduced) v = Math.max(v, 1); var hash = Scene.kit.hash, puffs = V.sprays = V.sprays || ['#ffffff', '#e6f4f3', '#a9d6da'].map(function (c) { return Scene.kit.tile(96, 96, 1, function (y) { var q = y.createRadialGradient(48, 48, 0, 48, 48, 48); q.addColorStop(0, Scene.kit.rgba(c, 1)); q.addColorStop(0.68, Scene.kit.rgba(c, 0.92)); q.addColorStop(0.86, Scene.kit.rgba(c, 0.4)); q.addColorStop(1, Scene.kit.rgba(c, 0)); y.fillStyle = q; y.fillRect(0, 0, 96, 96); }); });
    for (i = 0; i < 26; i++) for (k = 2; k >= 0; k--) {
      var q = 1 - (i + hash(i + 610) * 0.9) / 26, h = hash(i + 640) * 2 - 1, up = 1 - Math.exp(-Math.max(0, v - 0.01 - q * 0.05) / 0.10), R = (0.34 + 0.24 * hash(i + 670)) * (1.15 - 0.35 * q) * s * [0.74, 0.96, 1.08][k] * (0.4 + 0.6 * up) * (1 + 0.10 * v); if (up <= 0) continue;
      var px = at[0] + (h * (1.05 - 0.45 * q) + [-0.10, 0, 0.06][k]) * s * (0.5 + 0.5 * up), py = at[1] - (2.5 * Math.pow(q, 1.1) * up - 0.10 * v + 0.03 * Math.sin(v * 2 + i) + [0.10, 0, -0.06][k]) * s; x.globalAlpha = Math.min(1, up * 1.8); x.drawImage(puffs[k], px - R, py - R, R * 2, R * 2);
    }
    x.globalAlpha = 1; if (V.reduced) return; x.fillStyle = '#fffaf0'; for (i = 0; i < 34; i++) { var life = 0.6 + hash(i + 700) * 0.7, a = v - hash(i + 730) * 0.3; if (a < 0 || a > life) continue; x.globalAlpha = Math.min(1, (1 - a / life) * 1.6) * 0.9; x.beginPath(); x.arc(at[0] + (hash(i + 760) * 2 - 1) * (0.6 + 1.6 * a) * s, at[1] - (0.4 + (2.6 + 3.4 * hash(i + 790)) * a - 4.4 * a * a) * s, Math.max(0.8, 0.035 * s * (0.6 + hash(i + 820))), 0, 7); x.fill(); } x.globalAlpha = 1;
  }
  Aerials.SPORTS.diving = {
    name: 'Diving', look: 'diving', rules: rules, room: window.AerialRoom ? AerialRoom.For(rules) : null, jump: D, venue: DiveVenue, sounds: SOUNDS, everyone: true,        // everyone: at the medals the rest of the group is there too, sitting on the edge of the pool
   
    second: 'water', back: 0.35, hide: hide, say: function (j, g) { return g === 5 ? j.says() : D.GRADES[g].say; },
    more: 'The more you get right, the higher you dive.', last: 'The leader dives last.', tap: 'Tap when your hands point to the water.', yours: 'Your dive', again: 'Tap a mark to watch that dive again.'
  };
})();
