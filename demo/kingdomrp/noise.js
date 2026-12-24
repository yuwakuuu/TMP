// The noise of the city, for the radio's third station. Everything is made here, nothing is a recording: traffic far away, cars
// that go by, a bus that stops, crickets where there are gardens, water at the harbour, music behind the club's door. What one hears
// depends on where on the page one is. radio.js loads this file when somebody turns the dial that far.
window.Noise = function (ctx, out) {
  "use strict";
  var RATE = ctx.sampleRate;
  // How much of what, by the names of the places on the page. The last two are for everywhere else.
  var MIX = {
    "The Square": { bed: 0.6, fountain: 0.7, cars: 0.55, horn: 0.4 },
    "The bank": { bed: 1, cars: 1, bus: 1, horn: 1 },
    "Police": { bed: 0.8, cars: 0.8, siren: 1 },
    "Gilbert Estate": { bed: 0.3, crickets: 1.25, fountain: 0.5 },
    "Civic Street": { bed: 0.55, club: 1, cars: 0.6, horn: 0.7 },
    "The Mayor's gate": { bed: 0.4, crickets: 0.55, cars: 0.35 },
    "The harbour": { bed: 0.15, water: 1, bell: 1, crickets: 0.12 },
    "The wall": { bed: 0.5, crickets: 0.45, cars: 0.45, siren: 0.6 },
    "": { bed: 0.9, cars: 0.9, bus: 0.7, horn: 0.8, crickets: 0.12 }
  };

  function gain(v, to) { var g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function filter(type, hz, q, to) { var f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; if (to) f.connect(to); return f; }
  function side(v, to) { if (!ctx.createStereoPanner) return gain(1, to); var p = ctx.createStereoPanner(); p.pan.value = v; p.connect(to); return p; }
  function sheet(seconds, fill) {
    var b = ctx.createBuffer(2, Math.floor(RATE * seconds), RATE);
    fill(b.getChannelData(0), 0); fill(b.getChannelData(1), 1);
    return b;
  }
  function loop(buffer, to) { var s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.connect(to); s.start(0, Math.random() * buffer.duration * 0.9); return s; }
  // Slow breathing: nothing out there is steady.
  function sway(param, hz, by) { var o = ctx.createOscillator(); o.frequency.value = hz; o.connect(gain(by, param)); o.start(); return o; }

  var white = sheet(4, function (d) { for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  // Brown noise, joined to its own beginning so that the loop can't be heard.
  var brown = sheet(9, function (d) {
    var v = 0, n = d.length, seam = Math.floor(RATE / 2), all = new Float32Array(n + seam);
    for (var i = 0; i < all.length; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; all[i] = v * 3.4; }
    for (i = 0; i < n; i++) d[i] = i < seam ? all[i] * Math.sqrt(i / seam) + all[n + i] * Math.sqrt(1 - i / seam) : all[i];
  });
  // Three crickets who don't agree on the time.
  var chirps = sheet(7, function (d, right) {
    [[4180, 0.61, 0.9, 4], [4620, 0.47, 0.5, 3], [3890, 0.83, 0.7, 5]].forEach(function (c, who) {
      for (var at = who * 0.2 + right * 0.011; at < 6.6; at += c[1] * (0.96 + 0.08 * Math.sin(at * 5 + who))) {
        if (Math.sin(at * 1.7 + who * 2) < -0.72) continue;     // it thinks it over
        for (var k = 0; k < c[3]; k++) {
          var from = Math.floor((at + k * 0.031) * RATE), long = Math.floor(0.019 * RATE);
          for (var i = 0; i < long && from + i < d.length; i++) d[from + i] += Math.sin(i / RATE * 6.2832 * (c[0] - i / long * 160)) * Math.pow(Math.sin(Math.PI * i / long), 2) * c[2] * (right === who % 2 ? 1 : 0.45) * 0.3;
        }
      }
    });
  });
  // Two bars of something with a beat. Mostly one hears the wall it is behind.
  var beat = 60 / 118, song = sheet(beat * 8, function (d) {
    function add(at, long, fn) { var from = Math.floor(at * RATE), n = Math.floor(long * RATE); for (var i = 0; i < n; i++) d[(from + i) % d.length] += fn(i / RATE); }
    var bass = [49, 49, 58.3, 49, 43.7, 43.7, 65.4, 58.3];
    for (var b = 0; b < 8; b++) {
      add(b * beat, 0.34, function (t) { return Math.sin(6.2832 * (46 * t + 5.2 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 9) * 0.95; });
      [0.5, 0.75].forEach(function (off) { add((b + off) * beat, 0.2, function (t) { var p = bass[b] * t % 1; return (p * 2 - 1) * Math.exp(-t * 8) * 0.34; }); });
      add((b + 0.5) * beat, 0.07, function (t) { return (Math.random() * 2 - 1) * Math.exp(-t * 60) * 0.3; });
      if (b % 2) add(b * beat, 0.16, function (t) { return (Math.random() * 2 - 1) * Math.exp(-t * 24) * 0.4; });
      if (b % 4 === 2) [196, 233, 294].forEach(function (hz) { add((b + 0.25) * beat, 0.5, function (t) { return Math.sin(6.2832 * hz * t) * Math.exp(-t * 6) * 0.12; }); });
    }
  });

  var master = gain(0), hold = ctx.createDynamicsCompressor();
  hold.threshold.value = -16; hold.ratio.value = 4;
  // The deepest rumble only eats loudness: no phone and few loudspeakers can say it.
  master.connect(filter("highpass", 85, 0.5, hold)); hold.connect(out);
  // Streets answer: what is far away goes through this.
  var far = ctx.createConvolver();
  far.buffer = sheet(1.5, function (d) { var low = 0; for (var i = 0; i < d.length; i++) { low += ((Math.random() * 2 - 1) - low) * 0.16; d[i] = low * Math.pow(1 - i / d.length, 3.2) * (i < RATE * 0.02 ? i / RATE / 0.02 : 1); } });
  far.connect(gain(0.9, master));

  // What goes on all the time. Each has a tap that the place turns.
  var taps = {};
  function tap(name) { taps[name] = gain(0, master); return taps[name]; }
  var bed = gain(0.62, tap("bed"));
  loop(brown, filter("lowpass", 640, 0.3, bed)); sway(bed.gain, 0.071, 0.17); sway(bed.gain, 0.19, 0.08);
  loop(white, filter("bandpass", 640, 0.5, gain(0.075, bed)));
  var spring = gain(0.085, tap("fountain"));
  loop(white, filter("bandpass", 2300, 0.45, spring)); loop(white, filter("lowpass", 700, 0.3, gain(0.5, spring))); sway(spring.gain, 0.9, 0.012);
  loop(chirps, gain(0.3, tap("crickets")));
  // Water: two slow swells that never meet the same way.
  var sea = tap("water");
  [[0.13, 700, -0.5], [0.087, 1000, 0.5]].forEach(function (w) { var g = gain(0.34, side(w[2], sea)); loop(brown, filter("lowpass", w[1], 0.4, g)); sway(g.gain, w[0], 0.27); loop(white, filter("bandpass", w[1] * 1.3, 0.4, gain(0.085, g))); });
  var door = filter("lowpass", 280, 0.8, gain(0.5, tap("club")));
  loop(song, door);

  // What happens now and then: how many seconds lie between two of them, and what it is.
  var now_and_then = {
    // A car goes by: its tyres, a little of its engine, from one side to the other.
    cars: [3.4, function (t, loud) {
      var long = 3 + Math.random() * 1.6, dir = Math.random() < 0.5 ? 1 : -1, near = 0.35 + Math.random() * 0.65, pan = side(0, master), g = gain(0, pan), n = 24;
      var s = ctx.createBufferSource(), f = filter("bandpass", 900, 0.55, g), o = ctx.createOscillator(), low = filter("lowpass", 260, 0.7, gain(0.24, g));
      g.connect(gain(0.25, far));
      var shape = new Float32Array(n), move = new Float32Array(n);
      for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1, d = 1 / (1 + 9 * x * x) - 0.1; shape[i] = Math.max(0, d) * 0.3 * near * loud; move[i] = dir * Math.max(-0.9, Math.min(0.9, x * 1.6)); }
      g.gain.setValueCurveAtTime(shape, t, long);
      if (pan.pan) pan.pan.setValueCurveAtTime(move, t, long);
      f.frequency.setValueAtTime(1150, t); f.frequency.setTargetAtTime(780, t + long * 0.42, long * 0.09);
      o.type = "sawtooth"; var hz = 74 + Math.random() * 34; o.frequency.setValueAtTime(hz, t); o.frequency.setTargetAtTime(hz * 0.86, t + long * 0.42, long * 0.08);
      s.buffer = white; s.loop = true; s.connect(f); o.connect(low);
      s.start(t, Math.random() * 3); o.start(t); s.stop(t + long); o.stop(t + long);
    }],
    // A bus comes, sighs, stands there and leaves again.
    bus: [19, function (t, loud) {
      var pan = side(Math.random() * 1.2 - 0.6, master), g = gain(0, pan), low = filter("lowpass", 150, 1.4, g), long = 7.5;
      g.connect(gain(0.3, far));
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3 * loud, t + 2.2); g.gain.linearRampToValueAtTime(0.17 * loud, t + 2.8); g.gain.setValueAtTime(0.17 * loud, t + 4.6); g.gain.linearRampToValueAtTime(0.32 * loud, t + 5.4); g.gain.linearRampToValueAtTime(0.0001, t + long);
      [[1, 0.6], [2.02, 0.4], [3.01, 0.16]].forEach(function (p) {
        var o = ctx.createOscillator(); o.type = "sawtooth"; o.connect(gain(p[1], low));
        o.frequency.setValueAtTime(46 * p[0], t); o.frequency.linearRampToValueAtTime(27 * p[0], t + 2.6); o.frequency.setValueAtTime(27 * p[0], t + 4.6); o.frequency.linearRampToValueAtTime(52 * p[0], t + 6.2); o.frequency.linearRampToValueAtTime(41 * p[0], t + long);
        o.start(t); o.stop(t + long);
      });
      [[2.75, 0.55, 0.1], [4.35, 0.3, 0.06]].forEach(function (p) {
        var s = ctx.createBufferSource(), a = gain(0, pan), at = t + p[0]; s.buffer = white; s.loop = true;
        s.connect(filter("bandpass", 3600, 0.5, a)); a.connect(gain(0.6, far));
        a.gain.setValueAtTime(0.0001, at); a.gain.exponentialRampToValueAtTime(p[2] * loud, at + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, at + p[1]);
        s.start(at); s.stop(at + p[1] + 0.05);
      });
    }],
    // Somebody three streets away is in a hurry.
    horn: [16, function (t, loud) {
      var low = filter("lowpass", 900, 0.6, gain(0.05 * loud, side(Math.random() * 1.6 - 0.8, far))), hz = Math.random() < 0.5 ? 349 : 415, times = Math.random() < 0.4 ? [[0, 0.13], [0.21, 0.42]] : [[0, 0.34]];
      times.forEach(function (p) {
        var g = gain(0, low), at = t + p[0];
        g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(1, at + 0.015); g.gain.setValueAtTime(1, at + p[1]); g.gain.linearRampToValueAtTime(0.0001, at + p[1] + 0.05);
        [1, 1.26].forEach(function (k) { var o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz * k; o.connect(g); o.start(at); o.stop(at + p[1] + 0.08); });
      });
    }],
    siren: [21, function (t, loud) {
      var long = 9, pan = side(-0.7, far), g = gain(0, pan), o = ctx.createOscillator(), wail = ctx.createOscillator(), f = filter("lowpass", 1000, 0.7, g);
      if (pan.pan) pan.pan.linearRampToValueAtTime(0.7, t + long);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.075 * loud, t + long * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + long);
      o.type = "triangle"; o.frequency.value = 860; wail.type = "sine"; wail.frequency.value = 0.31; wail.connect(gain(270, o.frequency)); o.connect(f);
      o.start(t); wail.start(t); o.stop(t + long); wail.stop(t + long);
    }],
    // The buoy at the harbour's mouth.
    bell: [6.5, function (t, loud) {
      [[523, 1, 3.4], [1247, 0.5, 2.1], [1571, 0.32, 1.5], [2790, 0.14, 0.7]].forEach(function (p) {
        var o = ctx.createOscillator(), g = gain(0, far), v = 0.035 * loud * p[1] * (0.6 + Math.random() * 0.4); o.frequency.value = p[0]; o.connect(g);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]);
        o.start(t); o.stop(t + p[2] + 0.05);
      });
    }],
    // Somebody comes out of the club, and for a moment the music does as well.
    club: [11, function (t) {
      door.frequency.setTargetAtTime(2600, t, 0.09); door.frequency.setTargetAtTime(280, t + 1.3, 0.16);
    }]
  };

  var mix = MIX[""], next = {}, clock = 0;
  function at(name) {
    mix = MIX[name] || MIX[""];
    Object.keys(taps).forEach(function (k) { taps[k].gain.setTargetAtTime(mix[k] || 0, ctx.currentTime, 0.7); });
  }
  // Looks half a second ahead and puts in what is due.
  function tick(now) {
    Object.keys(now_and_then).forEach(function (k) {
      var one = now_and_then[k];
      if (!mix[k]) { delete next[k]; return; }
      if (next[k] === undefined) next[k] = now + 0.8 + Math.random() * one[0] * 0.6;
      if (next[k] > now + 0.6) return;
      one[1](Math.max(next[k], now + 0.02), mix[k]);
      next[k] += one[0] * (0.55 + Math.random() * 0.9);
    });
  }
  return {
    at: at, tick: tick,
    play: function (name) {
      at(name); next = {};
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.62, ctx.currentTime, 0.5);
      clearInterval(clock);
      clock = setInterval(function () { if (ctx.state === "running") tick(ctx.currentTime); }, 300);
    },
    stop: function () { clearInterval(clock); master.gain.setTargetAtTime(0, ctx.currentTime, 0.08); }
  };
};
