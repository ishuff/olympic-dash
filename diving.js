/* Olympics Dash, Diving: the event in a dozen facts. The event itself is Aerials' own (aerials.js, aerials-rules.js, aerials-room.js), run with another sport:
   this is the card that says what is different. The dive is diving-dive.js, the pool diving-venue.js, the podium and the judges' cards diving-party.js. */
(function () {
  'use strict';
  var D = DiveJump, rules = AerialRules.For(D);
  /* The sounds, by the game's own band. A pool holds its breath: feet on the platform, air, water. b: the band, t: when, k: how long, or which entry (0 to 5) */
  var SOUNDS = {
    step: function (b, t) { b.drum(t + 0.16, 0.05, 92); b.hiss(t + 0.15, 0.10, 0.016, 'lowpass', 900, 400, 0.4, 0.01); },                          // a bare foot on the platform
    hush: function (b, t) { b.hiss(t, 3.0, 0.016, 'lowpass', 520, 340, 0.5, 1.2); },                  // water moving against the side
    push: function (b, t, k) {                                                                         // the weight going down, and leaving. An armstand only lets go
      if (k > 3) { b.hiss(t + k - 0.5, 0.5, 0.020, 'bandpass', 900, 500, 0.3, 0.3); return; }
      b.drum(t + k - 0.34, 0.07, 66); b.hiss(t + k - 0.10, 0.12, 0.030, 'bandpass', 1500, 900, 0.15, 0.01);
    },
    air: function (b, t, k) { b.hiss(t + 0.1, k - 0.1, 0.034, 'bandpass', 420, 1050, 0.6, k * 0.75); },       // the air, a little louder as they fall
    snow: function (b, t) { b.hiss(t, 1.1, 0.12, 'lowpass', 2400, 420, 0.5, 0.012); b.drum(t, 0.14, 62); },        // the water closing over them, the same for all; what it really was comes with the second view
    felt: function (b, t) { b.drum(t, 0.12, 88); b.hiss(t, 0.4, 0.04, 'lowpass', 1300, 380, 0.4, 0.01); },
    out: function (b, t, k) { t += D.DROP + 0.12;                                                                         // the water. A clean one is a tear in silk, then nothing. A flop is one good slap
      if (k === 5) { t += D.SLAP - D.DROP - 0.12; b.hiss(t, 0.16, 0.30, 'highpass', 1500, 700, 0.5, 0.002); b.drum(t, 0.42, 132); b.hiss(t + 0.04, 1.5, 0.15, 'lowpass', 2600, 380, 0.5, 0.03); b.hiss(t + 0.6, 1.2, 0.05, 'bandpass', 2600, 1300, 0.4, 0.2); return; }
      b.hiss(t, [0.24, 0.30, 0.45, 0.7, 1.0][k], [0.10, 0.10, 0.12, 0.14, 0.17][k], 'bandpass', [3800, 3300, 2700, 2100, 1700][k], [900, 800, 700, 560, 460][k], 0.3, 0.004);
      b.drum(t + 0.02, [0.10, 0.12, 0.16, 0.20, 0.26][k], [58, 60, 64, 70, 76][k]); b.hiss(t + 0.2, 1.5, 0.030 + 0.012 * k, 'lowpass', 900, 260, 0.6, 0.25);
    }
  };
  // The landing is one shot (see V.follow in diving-venue.js): the water goes up the same for every dive, and becomes what the entry was when word of the tap has come
  Aerials.SPORTS.diving = {
    name: 'Diving', look: 'diving', rules: rules, room: window.AerialRoom ? AerialRoom.For(rules) : null, jump: D, venue: DiveVenue, sounds: SOUNDS, everyone: true,        // everyone: at the medals the rest of the group is there too, sitting on the edge of the pool
   
    say: function (j, g) { return g === 5 ? j.says() : D.GRADES[g].say; },
    more: 'The more you get right, the higher you dive.', last: 'The leader dives last.', tap: 'Tap when your hands point to the water.', yours: 'Your dive', again: 'Tap a mark to watch that dive again.', cost: 'entry'
  };
})();
