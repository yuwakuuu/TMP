// The page starts like a game of 2004: an old television in a dark room shows the city's channels (start-wait.js) for as long as it takes until somebody
// presses something. Then a console wakes up in it (start-tv.js), and from there it is one movement without a stop: through the glass, past four
// pictures of the city, to the logo, and the panels of the page slide over it like doors. It stands in the <head> so that nothing of the page shows
// before it. Once per visit; whoever was here within a month sees the television, too, but after the press only a flick and the logo. Never with
// "less motion", with a link to a place on the page, or in a tab nobody looks at. It never starts by itself. "Skip", Escape and the wheel go
// straight to the page at any time, and once it runs any key or tap does.
//
// So that nothing hitches: every picture is a canvas that is filled long before it is seen, every movement is worked out ahead and handed to
// the browser whole (transform and opacity only), and all of it is shown once behind the room. While something moves, nothing is measured, read or built.
(function () {
  "use strict";
  var KEY = "krp-start", MONTH = 30 * 86400000;
  var root = document.documentElement, dir = document.currentScript.src.replace(/[^/]*$/, "") + "img/start/";
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // One clock, in milliseconds, from the switch on. The console comes out of the static and has the clock until FIRST; then one goes into the glass
  // (DIVE) and stays with the first picture (STAY), and every BEAT the camera swings on to the next, which takes it SWING. The last swing brings
  // the logo. LEAVE after that the doors come, one after the other within APART, each for DOOR, and when they stand the page takes over (FADE).
  // SNAP: how long the channel takes to fall together. WAIT: how long a picture that isn't here yet may keep us. ALL: whatever happens, that long after
  // the press it is over (start.css has the same for the case that this script dies). On a later visit all runs at twice the speed: IN into the glass, FLICK.
  var SNAP = 230, CONSOLE = 800, FIRST = 3050, DIVE = 600, STAY = 2150, BEAT = 1950, SWING = 660, LEAVE = 2320, APART = 270, DOOR = 660, FADE = 190, WAIT = 700, ALL = 17000, IN = 700, FLICK = 420;
  var LAZY = 60000;      // so long the glass gets thirty pictures a second, then fifteen, until somebody moves
  var SCENES = [["rob", "Rob the bank."], ["run", "Lose the police.", 1], ["own", "Buy the villa."], ["mayor", "Or make it honest.", 1]];
  var DARK = .7, WIDER = 1.12;      // how dark the night behind the logo is; how much wider than the screen a picture is, so that no edge shows
  // The two pictures of the room (img/make/tv.py prints this): size, where the glass is (left, top, right, bottom), where the red lamp is.
  var ROOMS = { wide: [1920, 1080, .34323, .24722, .65677, .66296, .54457, .74679], tall: [900, 1950, .12333, .3, .87667, .56, .60719, .6122] };
  var PIECES = ["kingdom", "rp", "legacy", "crown", "light"];

  function which() {
    var net = navigator.connection, able = root.animate && window.CSS && CSS.supports("translate", "0 0");
    if (!able || calm.matches || document.visibilityState !== "visible" || (net && net.saveData) || /^#(?!top$)./.test(location.hash)) return "";
    try {
      if (sessionStorage.getItem(KEY)) return "";
      sessionStorage.setItem(KEY, "1");
      var last = Number(localStorage.getItem(KEY));
      localStorage.setItem(KEY, String(Date.now()));
      return last && Date.now() - last < MONTH ? "short" : "full";
    } catch (e) { return ""; }      // no memory: it would come every time
  }

  // What one hears with each picture, how loud, and how long after it has come.
  var SOUNDS = { rob: [["shot"], ["boom", .8], ["cash", .5, 820]], run: [["siren", .6]], own: [["door", .8], ["lock", .5, 420], ["star", .3, 900]], mayor: [["stamp", .5], ["crowd", .8]] };
  var HUM = .22;
  // What lives in each picture. Where, from 0 to 1 of the whole picture: the helicopter, that swings round itself and its light with it, and the key.
  var HELI = { wide: [.69, .16], tall: [.35, .145], flat: [.70, .16] }, GLINT = { wide: [.868, .60], tall: [.80, .425], flat: [.835, .60] }, ASIDE = { wide: -5, tall: 0, flat: -4 };      // and so far the key's owner stands aside, or a screen cuts it off

  function face(job) { return getComputedStyle(document.documentElement).getPropertyValue("--" + job).trim() || "sans-serif"; }
  function make(tag, name, into) {
    var el = document.createElement(tag);
    if (name) el.className = name;
    if (into) into.appendChild(el);
    return el;
  }

  // ---- How things move. Every curve starts and ends without a jerk. ------------------------------------------------------------------------------

  function within(v) { return Math.max(0, Math.min(1, v)); }
  // The camera's swing, 0 to 1: off quickly, and a long soft landing.
  function swing(x) { x = 1 - Math.pow(1 - within(x), 1.6); return x * x * x * (x * (6 * x - 15) + 10); }
  // Something heavy that arrives and gives a little, 0 to 1, in seconds.
  function heavy(s) { return s <= 0 ? 0 : 1 - Math.exp(-11 * s) * (Math.cos(7 * s) + 11 / 7 * Math.sin(7 * s)); }

  function odd(n) { var v = Math.sin(n * 91.7 + 3.1) * 4375.8; return v - Math.floor(v); }      // between 0 and 1, always the same for n
  // Drawn as the pictures are, with a black edge: a banknote, and what one throws for a new Mayor.
  function note(p) {
    p.fillStyle = "#0b0a0d"; p.fillRect(0, 0, 96, 58);
    p.fillStyle = "#2f9e3f"; p.fillRect(5, 5, 86, 48); p.fillStyle = "#8fe07a"; p.fillRect(12, 11, 72, 36); p.fillStyle = "#1f7a33"; p.fillRect(18, 16, 60, 26);
    p.fillStyle = "#e8f6a0"; p.fillRect(38, 18, 20, 22); p.fillStyle = "#1f7a33"; p.fillRect(44, 24, 8, 10);
  }
  note.high = 58;
  function paper(color) { return function (p) { p.fillStyle = "#0b0a0d"; p.fillRect(0, 0, 96, 96); p.fillStyle = color; p.fillRect(11, 11, 74, 74); }; }
  var NOTES = [note], PAPERS = ["#ff2a2e", "#fff3d6", "#3f6fb0", "#ffe34a", "#1d2a5c"].map(paper);

  var stop = null, lost = 0;      // stop: ends the one that runs. lost: how often the graphics card has forgotten everything

  function play(full, again) {
    if (stop) stop();
    var box = make("div"), view, cam, world, reel, city, night, logo, hit, line, track, part = {}, scenes = [];
    var anims = [], cues = [], said = [], clock, rate = full ? 1 : 2.1, over = false, held = false, planned = false, ready = false, late = 0;
    var high = window.innerHeight, wide = window.innerWidth;
    var form = high > wide ? "tall" : high <= 500 ? "flat" : "wide";
    // When the camera leaves each picture; the last one is LOGO. With fewer pictures (a slow line) it all comes earlier: plan() says so.
    var turns = [], LOGO = FIRST + STAY + 3 * BEAT, TEAR, LAST, ZERO = full ? 0 : LOGO - FLICK - IN, blind = full ? FIRST - 150 : LOGO - 215;

    // ---- The clock. Every movement hangs on it, so that a busy page can't bring them apart. ---------------------------------------

    function now() { return clock.currentTime || 0; }
    function go(el, frames, at, long, how, after) {
      var a = el.animate(frames, { delay: at, duration: long, easing: how || "linear", fill: after || "both" });
      a.playbackRate = rate;
      if (held || clock.startTime === null) { if (held) a.pause(); a.currentTime = now(); }
      else a.startTime = clock.startTime;
      anims.push(a);
      return a;
    }
    // The same for a movement that is worked out: `where` says what it looks like at each moment, sixty times a second.
    // each: what only drifts needs fewer.
    function run(el, at, long, where, after, each) {
      for (var n = Math.max(2, Math.ceil(long / (each || 16.6))), i = 0, frames = []; i <= n; i++) frames.push(where(at + long * i / n));
      return go(el, frames, at, long, "", after);
    }
    function show(el, at, long) { return go(el, [{ opacity: 1 }, { opacity: 1 }], at, long, "", "none"); }
    function jump(t) { anims.forEach(function (a) { a.currentTime = t; }); }
    function hold(yes) {
      var t = now(), zero = document.timeline.currentTime;
      held = yes;
      anims.forEach(function (a) { if (yes) a.pause(); else a.play(); if (yes || zero === null) a.currentTime = t; else a.startTime = zero - t / rate; });
    }
    function cue(at, fn) { cues.push([at, fn]); cues.sort(function (a, b) { return a[0] - b[0]; }); }
    function due() { while (!over && cues.length && cues[0][0] <= now()) cues.shift()[1](); }
    // From the press on. First the channel falls together, whatever else is still on its way; then the console, or on a later visit the line that fills the screen.
    function screen() {
      var t = now(), ms = box.filmed ? t - ZERO : performance.now() - since;
      if (!tv || t > (full ? FIRST + 180 : LOGO - FLICK + 60)) return;
      if (!full) return wait ? wait.snap(ms, true) : tv.draw(.1, -1);
      if (wait && ms < SNAP) return wait.snap(ms);
      if (wait && t < 500) t = 20 + Math.max(0, t - SNAP) * 480 / (500 - SNAP);
      tv.draw(t / 1000, (now() - CONSOLE) / 1000, held && !box.filmed);
    }
    var frame = 0, later = 0;
    function tick() {
      if (over || (!on && document.hidden)) return;      // roll() goes on when somebody looks again
      if (!box.filmed) { if (!on) idle(); else { if (!held) due(); if (!over) screen(); } }
      if (!on && active + LAZY < performance.now()) later = setTimeout(roll, 50); else frame = requestAnimationFrame(tick);
    }
    function roll() { clearTimeout(later); cancelAnimationFrame(frame); if (!document.hidden) frame = requestAnimationFrame(tick); }

    // ---- The waiting: the glass thirty times a second, the room with it, and more often only while the mouse moves. ----------------------------------

    var wait = null, active = performance.now(), painted = 0, moved = 0, mouse = null;
    function idle() {
      var t = performance.now(), s = Math.min(.1, (t - painted) / 1000), pads = [];
      try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { /* not allowed here */ }
      if ([].some.call(pads, function (p) { return p && p.buttons.some(function (b) { return b.pressed; }); })) return begin();
      if (!wait) return;
      try {
        if (s >= .03) { painted = t; wait.step(s); box.classList.add("shown"); }
        if (s >= .03 || t - active < 900) { wait.room(Math.min(.1, (t - moved) / 1000), mouse); moved = t; }
      } catch (e) { wait = tv = null; box.classList.remove("shown"); if (window.console) console.error(e); }      // then the words stand on dark glass
    }
    function follow(e) {
      if (on || e.pointerType !== "mouse") return;
      mouse = e.type === "pointermove" ? [e.clientX / wide * 2 - 1, e.clientY / high * 2 - 1] : null;
      if (active + LAZY < performance.now()) roll();
      active = performance.now();
    }
    // Everything anew: the window has another size now, or the graphics card has forgotten everything.
    var fresh = 0;
    function renew() { clearTimeout(fresh); fresh = setTimeout(function () { if (!on && !over) start(full, again); }, 250); }
    // For img/make/film.js: s seconds more of the waiting. names: which channels, in which order. False as long as it isn't ready.
    box.wait = function (s, names) {
      if (!wait || on) return false;
      if (!box.filmed) { box.filmed = true; box.classList.add("shown"); if (names) wait.only(names); }
      wait.step(s); wait.room(s, null);
      return true;
    };
    // For img/make/film.js: the picture as it is at this moment, and what was heard until then. False once it is over.
    box.film = function (t) {
      if (over) return false;
      box.filmed = true; box.style.animation = "none";
      if (!held) hold(true);
      jump(t); due();
      if (!over) screen();
      return said;
    };

    // ---- Loading. Whatever is seen later is unpacked and painted now, one thing between two pictures of the television. ------------------------------

    var jobs = [], gone = window.AbortController ? new AbortController() : null;
    function next() {
      requestAnimationFrame(function () { setTimeout(function () {
        try { jobs[0](); } finally { jobs.shift(); if (jobs.length) next(); }
      }, 0); });
    }
    function turn(fn) { return new Promise(function (yes) { jobs.push(function () { if (!over) yes(fn()); }); if (jobs.length === 1) next(); }); }
    function old(url) { var im = new Image(); im.fetchPriority = "high"; im.src = url; return im.decode().then(function () { return im; }); }
    // Unpacked beside the page where the browser can; the room is an ordinary picture, because the page has asked for it like that already.
    function fetched(url) {
      if (!window.createImageBitmap || !window.fetch) return old(url);
      return fetch(url, { priority: "high", signal: gone ? gone.signal : undefined }).then(function (r) { if (!r.ok) throw r.status; return r.blob(); })
        .then(function (b) { return createImageBitmap(b); }).catch(function (e) { if (over || typeof e === "number") throw e; return old(url); });
    }
    // how: "room" the page has asked for it already; "solid" nothing shines through it; "cut" a figure, of which only the part is kept where something is.
    function picture(name, into, cls, how) {
      var c = make("canvas", cls, into), url = dir + name + ".webp";
      c.there = (how === "room" ? old(url) : fetched(url)).then(function (im) {
        function paint() {
          var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, b = how === "cut" ? filled(im, w, h) : [0, 0, w, h];
          c.full = [w, h]; c.box = b;
          c.width = b[2] - b[0]; c.height = b[3] - b[1];
          c.getContext("2d", { alpha: how !== "solid" }).drawImage(im, -b[0], -b[1]);
          if (im.close) im.close();
          return (c.good = true);
        }
        return how === "room" ? paint() : turn(paint);
      }).catch(function () { return false; });
      c.there.then(function () { c.done = true; });
      return c;
    }
    function filled(im, w, h) {
      var n = 64, small = document.createElement("canvas"), x = small.getContext("2d", { willReadFrequently: true }), l = n, t = n, r = 0, b = 0;
      small.width = small.height = n;
      x.drawImage(im, 0, 0, n, n);
      x.getImageData(0, 0, n, n).data.forEach(function (v, i) { if (i % 4 === 3 && v) { i = i >> 2; l = Math.min(l, i % n); r = Math.max(r, i % n); t = Math.min(t, i / n | 0); b = Math.max(b, i / n | 0); } });
      return [Math.max(0, l - 1) * w / n, Math.max(0, t - 1) * h / n, Math.min(n, r + 2) * w / n, Math.min(n, b + 2) * h / n].map(Math.round);
    }
    // Hangs it into a frame of this size as if the whole picture filled it, a little more of what is too much going below. It grows and turns round
    // the middle of the frame, or round that point of it.
    function seat(c, w, h, x, y) {
      var fit = Math.max(w / c.full[0], h / c.full[1]), left = (w - c.full[0] * fit) * .5 + c.box[0] * fit, top = (h - c.full[1] * fit) * .4 + c.box[1] * fit;
      c.at = [left / w, top / h, c.width * fit / w, c.height * fit / h];
      c.style.cssText = "left:" + left + "px;top:" + top + "px;width:" + c.width * fit + "px;height:" + c.height * fit + "px;transform-origin:" + (w * (x || .5) - left) + "px " + (h * (y || .5) - top) + "px";
    }
    function all(list) { return Promise.all(list.map(function (c) { return c.there; })).then(function (good) { return good.every(Boolean); }); }
    function load(i) {
      if (over) return;
      if (i >= SCENES.length) return;
      var name = SCENES[i][0], el = make("div", "st-scene", reel), s = scenes[i] = { name: name, words: SCENES[i][1], right: SCENES[i][2], el: el, layers: {} };
      s.layers.back = picture(name + "-back-" + form, el, "", "solid");
      if (name === "run") s.layers.heli = picture(name + "-heli-" + form, el, "", "cut");
      s.layers.man = picture(name + "-man-" + form, el, "", "cut");
      s.there = all(Object.keys(s.layers).map(function (k) { return s.layers[k]; })).then(function (good) { s.done = true; return (s.good = good); });
      return s.layers.back.there.then(function () { return Promise.all([s.there, i ? 0 : logoLoad(), load(i + 1)]); });      // the next one starts when this one is half here
    }
    var asked = null;
    function logoLoad() {
      if (asked) return asked;
      var size = logo.offsetWidth * Math.min(2, window.devicePixelRatio || 1) > 820 ? 1200 : 700;
      city.sun = picture("city-" + form, city, "", "solid");
      PIECES.forEach(function (n) { part[n] = picture("logo-" + n + "-" + (n === "light" ? 700 : size), hit, "st-" + n, "cut"); });
      // The glint: a slanted window that runs over a brighter print of the gold. Both move, the gold in it stands still.
      part.glint = make("div", "st-glint", hit);
      part.gold = make("canvas", "", make("span", "", part.glint));
      part.legacy.there.then(function (good) {
        if (!good || over) return;
        var c = part.gold, x = c.getContext("2d");
        c.width = part.legacy.full[0]; c.height = part.legacy.full[1];
        x.drawImage(part.legacy, part.legacy.box[0], part.legacy.box[1]);
        x.globalCompositeOperation = "color-dodge"; x.fillStyle = "#777266"; x.fillRect(0, 0, c.width, c.height);      // the gold brighter, the black stays black
        x.globalCompositeOperation = "destination-in"; x.drawImage(part.legacy, part.legacy.box[0], part.legacy.box[1]);
      });
      return (asked = all(PIECES.map(function (n) { return part[n]; }).concat(city.sun)).then(function (good) { ready = good; if (planned) crest(); }));
    }

    // Everything is shown once where nobody sees it, behind the dark room: so the graphics card has it long before it moves. As soon as it is there while the
    // television waits, and once more after the press.
    var free = -1, shown = [], showing = false;
    function pose(one) { var f = { opacity: 1, transform: one[1] || "none" }; return [f, f]; }
    function parade() {
      if (showing || on || over || !shown.length) return;
      var list = shown.filter(function (l) { return !l.seen; })[0];
      if (!list) return;
      list.seen = showing = true;
      [[world]].concat(list).forEach(function (one) { one[0].animate(pose(one), 130); });
      setTimeout(function () { showing = false; parade(); }, 160);
    }
    function rehearse(list) {
      if (!on) { shown.push(list); return parade(); }
      var at = Math.max(now() - 1, free), long = (full ? 130 : 60) * rate;
      if (at + long > blind) return;
      free = at + long;
      [[world]].concat(list).forEach(function (one) { go(one[0], pose(one), at, long, "", "none"); });
    }

    // ---- The way of the camera, as soon as it is certain which pictures there are. --------------------------------------------------------------------

    function plan() {
      if (planned || over) return;
      planned = true;
      var list = full ? scenes.filter(function (s) { return s && s.good; }) : [];
      while (late > BEAT / 2 && list.length > 1) { list.pop(); late -= BEAT; }      // what the line has cost comes off again
      scenes.forEach(function (s) { if (s && list.indexOf(s) < 0) s.el.remove(); });
      list.forEach(function (s, k) { turns.push(FIRST + STAY + k * BEAT); });
      if (full) LOGO = turns.length ? turns[turns.length - 1] : FIRST + 100;
      TEAR = LOGO + (full ? LEAVE : 1820); LAST = TEAR + APART + DOOR + FADE;

      var step = Math.ceil(wide * WIDER), n = list.length, from = turns[0], long = LOGO + SWING - from;
      function left(k, t) { return k < 0 ? 1 : k >= n ? 0 : swing((t - turns[k]) / SWING); }      // how far the camera is past picture k
      reel.style.left = (wide - step) / 2 + "px";
      list.forEach(function (s) { Object.keys(s.layers).forEach(function (l) { seat(s.layers[l], step, high); }); });
      if (city.sun.good) seat(city.sun, step, high);
      list.map(function (s) { return s.el; }).concat(city).forEach(function (el, k) { el.style.left = k * step + "px"; el.style.width = step + "px"; });
      if (n) {
        run(reel, from, long, function (t) { for (var k = 0, x = 0; k < n; k++) x += left(k, t); return { transform: "translate3d(" + -x * step + "px,0,0)" }; });
        // While it swings, everything is drawn out sideways, as in a film: each picture once more, no wider than a finger, and pulled over the screen.
        var W = 22, Q = 540, blur = make("canvas", "st-blur", reel), half = document.createElement("canvas"), a = half.getContext("2d"), b = blur.getContext("2d");
        blur.width = W * (n + 1); half.width = blur.width * 6; blur.height = half.height = Q;
        blur.style.width = step * (n + 1) + "px";
        a.imageSmoothingQuality = b.imageSmoothingQuality = "high";
        list.map(function (s) { return [s.layers.back, s.layers.heli, s.layers.man]; }).concat([[city.sun]]).forEach(function (cs, k) {
          var w = W * 6;
          a.save(); a.beginPath(); a.rect(k * w, 0, w, Q); a.clip();
          cs.forEach(function (c) { if (c && c.good) a.drawImage(c, (k + c.at[0]) * w, c.at[1] * Q, c.at[2] * w, c.at[3] * Q); });
          a.restore();
        });
        b.drawImage(half, 0, 0, blur.width, Q);
        run(blur, from - 50, long, function (t) {
          return { opacity: turns.reduce(function (v, at) { return Math.max(v, within((t - at - 30) / 130) * within((at + 510 - t) / 250)); }, 0) };
        });
      }

      // Whatever the letters are and however long the words: they fit.
      list.forEach(function (s) { s.say = make("p", "st-say" + (s.right ? " right" : "")); s.say.textContent = s.words; world.insertBefore(s.say, night); });
      var most = wide * .9 - 8, large = list.map(function (s) { return [s.say.offsetWidth, parseFloat(getComputedStyle(s.say).fontSize)]; });
      large.forEach(function (l, k) { if (l[0] > most) list[k].say.style.fontSize = l[1] * most / l[0] + "px"; });

      list.forEach(function (s, k) {
        var at = k ? turns[k - 1] : FIRST, out = turns[k] + SWING;
        // It never stands still: from the moment it comes until it is gone everything drifts on, what is near more than what is far.
        // lean: how far it sways, in degrees. aside: how far beside its place it stands.
        function drift(far, more, big, lean, aside) {
          function place(t) { var u = (t - at) / (out - at); return [((aside || 0) + far * (1 - 2 * u) + more * (1 - left(k - 1, t) - left(k, t))) * step / 100, big[0] + (big[1] - big[0]) * u]; }
          function look(t) { var p = place(t); return { transform: "translate3d(" + p[0] + "px,0,0) scale(" + p[1] + ")" + (lean ? " rotate(" + lean * Math.sin((t - at) / 520 + 2.2) + "deg)" : "") }; }
          look.place = place;
          return look;
        }
        var figure = drift(2.6, 8, [1.02, 1.085], .45, s.name === "own" ? ASIDE[form] : 0), long = out - at, spot;
        run(s.layers.back, at, long, drift(1.3, 0, [1.03, 1.09]));
        run(s.layers.man, at, long, figure);
        if (s.layers.heli) { spot = HELI[form]; seat(s.layers.heli, step, high, spot[0], spot[1]); run(s.layers.heli, at, long, drift(7, 5, [1.12, 1.12], 6.5)); }
        if (s.name === "rob") fall(s, at, long, NOTES, 10, .115);
        if (s.name === "mayor") fall(s, at, long, PAPERS, 18, .042);
        if (s.name === "own") { spot = GLINT[form]; glint(s, at, long, figure, spot[0] * step, spot[1] * high); }
        // The words come a little later than their picture and leave a little before it. The first ones wait until one is through the glass.
        if (k) run(s.say, at, out - at, function (t) {
          return { transform: "translate3d(" + (34 * (1 - swing((t - at - 50) / (SWING + 40))) - 50 * left(k, t)) + "vw,0,0)", opacity: within((t - at - 130) / 150) * within((turns[k] + 150 - t) / 120) };
        });
        else run(s.say, at + 400, out - at - 400, function (t) {
          var u = within((t - at - 400) / 260);
          return { transform: "translate3d(" + (-3 * Math.pow(1 - u, 3) - 50 * left(k, t)) + "vw,0,0)", opacity: within(u * 2) * within((turns[k] + 150 - t) / 120) };
        });
        if (!k) shake(at + 420, 5);
        // The camera is heard on its way, and then what is in the picture.
        SOUNDS[s.name].forEach(function (one) { cue((k ? at + 300 : at + 400) + (one[2] || 0), function () { sound(one[0], one[1]); }); });
        cue(turns[k] + 20, function () { sound("air", .5); });
      });
      // Far below the four pictures an engine is running, so that it is never quite silent between them.
      if (n) (function (hum) {
        cue(FIRST + 250, function () { hum = sound("engine", HUM, { hold: true, rate: .5, until: LOGO }); });
        [[700, .7], [450, .4], [200, .15], [0, 0]].forEach(function (one) { cue(LOGO - one[0], function () { if (hum) { if (one[1]) hum.loud(HUM * one[1]); else hum.stop(); } }); });
      })(null);
      run(city.sun, LOGO, LAST - LOGO, function (t) { return { transform: "scale(" + (1.13 - .1 * (t - LOGO) / (LAST - LOGO)) + ")" }; });
      if (n) {
        go(track, [0, 1, 1, 0].map(function (v, i) { return { opacity: v, offset: [0, .08, .95, 1][i] }; }), FIRST + 450, LOGO + 150 - FIRST - 450);
        go(track.firstChild, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], FIRST + 450, LOGO - FIRST - 450);
      }
      if (pane) go(pane, [{ opacity: 1 }, { opacity: 0 }], LOGO + 60, 200, "ease-in-out", "forwards");
      go(night.nextSibling, [{ opacity: 0 }, { opacity: 1 }], TEAR + 200, APART + DOOR - 300, "ease-in");      // the doors shut the light out
      go(world, [{ opacity: 1 }, { opacity: 0 }], LAST - FADE - 80, FADE, "ease-in-out", "forwards");
      go(keys, [{ opacity: 1 }, { opacity: 0 }], TEAR - 60, 200, "", "forwards");
      cue(LOGO, function () { if (!ready) end("late"); });
      cue(TEAR - 200, settle);
      cue(TEAR - 40, function () { sound("air"); box.classList.add("open"); });
      cue(TEAR + APART + DOOR * .55, function () { sound("lock", .6); });
      cue(LAST, finish);
      if (ready) crest(); else gates();
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", gates);
      for (var k = n - 1; k >= 0; k--) rehearse([[reel, "translate3d(" + -k * step + "px,0,0)"], [list[k].layers.man]].concat(blur ? [[blur, ""]] : []));
    }
    // What falls in a picture: some of it behind the figure, some before it, turning over as paper does. big: how large, in heights of the screen.
    function fall(s, at, long, kinds, n, big) {
      for (var i = 0; i < n; i++) (function (i) {
        var kind = kinds[i % kinds.length], c = make("canvas", "st-fall"), near = i % 3 === 0, size = big * high * (near ? 1.3 : .7 + .4 * odd(i + 9)), w = parseFloat(s.el.style.width);
        c.width = 96; c.height = kind.high || 96;
        kind(c.getContext("2d"));
        c.style.cssText = "left:" + w * ((i + .15 + .7 * odd(i + 1)) / n * .96) + "px;top:0;width:" + size + "px";
        s.el.insertBefore(c, near ? null : s.layers.man);
        var from = -.55 + 1.15 * odd(i * 3 + 2), speed = (near ? .36 : .22) + .10 * odd(i + 4), a = odd(i + 6) * 6, turn = 90 + 150 * odd(i + 7);
        run(c, at, long, function (t) {
          var u = (t - at) / 1000, sway = Math.sin(u * 2.1 + a);
          return { transform: "translate3d(" + sway * size * .8 + "px," + (from + speed * u) * high + "px,0) rotate3d(" + (.4 + .5 * odd(i + 12)) + ",1,.35," + (a * 60 + turn * u) + "deg)" };
        }, "", 50);
      })(i);
    }
    // The key catches the light, twice.
    function glint(s, at, long, figure, x, y) {
      var c = make("canvas", "st-fall", s.el), size = high * .26, p = c.getContext("2d");
      c.width = c.height = 160;
      p.translate(80, 80);
      [[78, 5], [40, 4]].forEach(function (one, k) {
        p.save(); if (k) p.rotate(Math.PI / 4);
        for (var q = 0; q < 4; q++) { p.rotate(Math.PI / 2); var g = p.createLinearGradient(0, 0, one[0], 0); g.addColorStop(0, "#fffbe6"); g.addColorStop(1, "#ffe27a00"); p.fillStyle = g; p.beginPath(); p.moveTo(0, -one[1]); p.lineTo(one[0], 0); p.lineTo(0, one[1]); p.fill(); }
        p.restore();
      });
      c.style.cssText = "left:" + (x - size / 2) + "px;top:" + (y - size / 2) + "px;width:" + size + "px";
      var w = parseFloat(s.el.style.width);
      run(c, at, long, function (t) {
        var u = [1050, 1850].reduce(function (v, one) { return Math.max(v, Math.sin(Math.PI * within((t - at - one) / 480))); }, 0), f = figure.place(t);
        return { opacity: within(u * 3), transform: "translate3d(" + (f[0] + (x - w / 2) * (f[1] - 1)) + "px," + (y - high / 2) * (f[1] - 1) + "px,0) rotate(" + (t - at) * .05 + "deg) scale(" + (.15 + .85 * u) + ")" };
      });
    }
    // A blow that dies away. There are two of them in all.
    function shake(at, far) {
      run(cam, at, 460, function (t) {
        var s = (t - at) / 1000, d = far * Math.pow(1 - within(s / .46), 2);
        return { transform: "translate3d(" + d * Math.sin(s * 47) + "px," + d * .8 * Math.sin(s * 39) + "px,0)" };
      }, "none");
    }

    // ---- The logo: it is standing in the street the camera swings to. ---------------------------------------------------------------------------------

    function crest() {
      if (!ready || over || part.on) return;
      part.on = true;
      logo.style.visibility = "visible";
      var t = LOGO, HIT = t + 900, size = getComputedStyle(logo), W = parseFloat(size.width), H = parseFloat(size.height), up = high * .5 + H * 1.3;
      PIECES.forEach(function (n) { if (n === "crown") seat(part[n], W, H, .095, .17); else seat(part[n], W, H); });      // the crown hangs on the K by its corner
      if (now() > t + 100) return;
      function come(el, at, far) { run(el, at, 760, function (m) { return { transform: "translate3d(" + far * W * (1 - heavy((m - at) / 1000)) + "px,0,0)" }; }); }
      come(part.kingdom, t + 110, 1.3);
      come(part.rp, t + 290, .8);
      // Legacy falls, faster and faster, and the whole logo takes the blow and comes back.
      run(part.legacy, HIT - 280, 280, function (m) { var u = 1 - Math.pow(within((m - HIT + 280) / 280), 2.3); return { transform: "translate3d(0," + -up * u + "px,0) scale(" + (1 + .35 * u) + ")" }; });
      run(hit, LOGO, LAST - LOGO, function (m) {
        // Until the doors come it draws nearer, so slowly that one only feels it; on the way to its place that is taken back.
        var s = (m - HIT) / 1000, blow = s > 0 ? .034 * H * Math.exp(-7 * s) * Math.sin(12 * s) * within((.7 - s) * 5) : 0;
        return { transform: "translate3d(0," + blow + "px,0) scale(" + (1 + .035 * within((m - t - 200) / (TEAR - t - 200)) * (1 - swing((m - TEAR + 60) / 800))) + ")" };
      });
      shake(HIT, 6);
      // The crown falls onto the K after it, swings on its corner and hangs.
      run(part.crown, HIT - 40, 1100, function (m) {
        var fall = 1 - Math.pow(within((m - HIT + 40) / 220), 2.2), s = Math.max(0, m - HIT - 180) / 1000;
        return { transform: "translate3d(0," + -up * fall + "px,0) rotate(" + (17 * Math.exp(-3.6 * s) * Math.cos(11 * s) * within((.88 - s) * 3) + 22 * fall) + "deg)" };
      });
      // Night falls, and as evenly as it does the light round the letters comes up. Then the gold gets its glint.
      go(night, [{ opacity: 0 }, { opacity: DARK }], HIT + 60, 620, "cubic-bezier(.4,0,.4,1)");
      go(part.light, [{ opacity: 0 }, { opacity: 1 }], HIT + 60, 620, "cubic-bezier(.4,0,.4,1)");
      go(part.glint, [{ opacity: 1, transform: "translate3d(330%,0,0) skewX(-18deg)" }, { opacity: 1, transform: "translate3d(790%,0,0) skewX(-18deg)" }], HIT + 400, 480, "ease-in-out", "none");
      go(part.gold.parentNode, [{ transform: "skewX(18deg) translate3d(-330%,0,0)" }, { transform: "skewX(18deg) translate3d(-790%,0,0)" }], HIT + 400, 480, "ease-in-out", "none");
      cue(t + 380, function () { sound("slam", .8); });
      cue(t + 560, function () { sound("stamp", .7); });
      cue(HIT, function () { sound("boom", .8); sound("gold"); });
      say([t + 430, t + 600, HIT + 40]);
      rehearse([[reel, "translate3d(" + -turns.length * Math.ceil(wide * WIDER) + "px,0,0)"]].concat(PIECES.map(function (n) { return [part[n]]; }), [[night]]));
      gates();
    }
    // The page's own line comes with it, a sentence a piece: white with Kingdom, red with RP, gold with Legacy.
    function say(at) {
      var real = document.querySelector(".hero .slogan");
      if (!real) return;
      line = make("p", "st-line");
      [].map.call(real.childNodes, function (n) { return n.textContent.trim(); }).filter(Boolean).forEach(function (words, i) {
        var el = make("span", "", line);
        el.textContent = words;
        line.appendChild(document.createTextNode(" "));
        go(el, [{ opacity: 0, transform: "translate3d(0,70%,0)" }, { opacity: 1, offset: .5 }, { opacity: 1, transform: "none" }], at[Math.min(i, 2)], 320, "cubic-bezier(.2,.7,.2,1)");
      });
      cam.appendChild(line);
    }

    // ---- The doors: the page's own panels, painted ahead. They slide over the street from the side the camera has been going to all along. When they
    // stand, the page lies under them, finished, and exactly the same. Should the page still move while it loads, they are painted again. ------------------

    var gate = null, observer = null, locked = false, stood = "";
    function gates() {
      if (!planned || locked || over || !document.querySelector(".hero .logo")) return;
      if (!observer && window.ResizeObserver) {
        observer = new ResizeObserver(gates);
        [".panels", ".logo", ".slogan"].forEach(function (one) { var el = document.querySelector(".hero " + one); if (el) observer.observe(el); });
      }
      var hero = document.querySelector(".hero"), top = hero.getBoundingClientRect(), cut = parseFloat(getComputedStyle(hero).getPropertyValue("--cut")) * wide / 100;
      var panels = [].map.call(hero.querySelectorAll(".panels li"), function (li) {
        var b = li.querySelector("b"), im = li.querySelector("img"), look = getComputedStyle(b), p = { at: li.getBoundingClientRect(), im: im, pic: im.getBoundingClientRect(), by: getComputedStyle(im).objectPosition.split(" ").map(parseFloat), b: b, word: b.getBoundingClientRect(), look: {}, bg: getComputedStyle(li).backgroundColor };
        ["font", "letterSpacing", "textTransform", "color", "backgroundColor", "padding"].forEach(function (k) { p.look[k] = look[k]; });
        return p;
      }).filter(function (p) { return p.at.right > 0 && p.at.left < wide; });
      if (window.scrollY > 4 || top.top < -4 || !panels.length) return;
      var plinth = hero.querySelector(".plinth").getBoundingClientRect(), real = hero.querySelector(".logo").getBoundingClientRect(), slogan = document.createRange(), words;
      slogan.selectNodeContents(hero.querySelector(".slogan")); words = slogan.getBoundingClientRect();
      var stands = [plinth, real, words].concat(panels.map(function (p) { return p.at; }), panels.map(function (p) { return p.word; })).map(function (r) { return [r.left, r.top, r.width, r.height].map(Math.round); }).join() + !!line;
      if (stands === stood) return;
      stood = stands;
      if (gate) gate.forEach(function (one) { if (one.cancel) { one.cancel(); anims.splice(anims.indexOf(one), 1); } else one.remove(); });
      var mine = gate = [], apart = Math.min(110, APART / Math.max(1, panels.length - 1)), sharp = Math.min(2, window.devicePixelRatio || 1);
      // The black below the panels rises with them.
      if (plinth.top < high) {
        var floor = make("div", "st-floor", world);
        floor.style.top = plinth.top + "px";
        mine.push(floor, go(floor, [{ transform: "translate3d(0," + (high - plinth.top + 40) + "px,0)" }, { transform: "none" }], TEAR + 40, DOOR, "cubic-bezier(.22,.8,.2,1)"));
      }
      var doors = panels.map(function (p, i) {
        var el = make("div", "st-door", world), c = make("canvas", "", el), b = make("b", "", el), r = p.at, w = r.width, h = r.height, x = c.getContext("2d");
        el.style.cssText = "left:" + r.left + "px;top:" + r.top + "px;width:" + w + "px;height:" + h + "px";
        b.textContent = p.b.textContent;
        Object.keys(p.look).forEach(function (k) { b.style[k] = p.look[k]; });
        b.style.left = p.word.left - r.left + "px"; b.style.top = p.word.top - r.top + "px";
        c.width = Math.round(w * sharp); c.height = Math.round(h * sharp);
        x.scale(c.width / w, c.height / h);
        x.beginPath(); x.moveTo(cut, 0); x.lineTo(w, 0); x.lineTo(w - cut, h); x.lineTo(0, h); x.closePath(); x.clip();
        x.fillStyle = p.bg; x.fillRect(0, 0, w, h);
        (p.im.decode ? p.im.decode() : Promise.resolve()).then(function () { return turn(function () {
          var fit = Math.max(p.pic.width / p.im.naturalWidth, p.pic.height / p.im.naturalHeight), iw = p.im.naturalWidth * fit, ih = p.im.naturalHeight * fit;
          var left = p.pic.left - r.left + (p.pic.width - iw) * p.by[0] / 100, up = p.pic.top - r.top + (p.pic.height - ih) * p.by[1] / 100;
          x.imageSmoothingQuality = "high";
          x.drawImage(p.im, left, up, iw, ih);
          // On the page the outer two pictures end where the screen ends. On the way there one sees more of them: what the page cuts off, and then its mirror image.
          x.save(); x.translate(left, up); x.scale(-1, 1);
          if (left > 0) x.drawImage(p.im, 0, 0, iw, ih);
          if (left + iw < w) x.drawImage(p.im, -2 * iw, 0, iw, ih);
          x.restore();
        }); }).catch(function () { /* the page has none either */ });
        mine.push(el, go(el, [{ transform: "translate3d(" + (wide + cut) + "px,0,0)" }, { transform: "none" }], TEAR + i * apart, DOOR, "cubic-bezier(.22,.8,.2,1)"));
        return [el];
      });
      // The logo goes to its place on the page, and its line with it. Where the page needs two lines for that, it just goes.
      function fly(el, to, middle) {
        var is = getComputedStyle(el), w = parseFloat(is.width), h = parseFloat(is.height), k = to.width / w, y = parseFloat(is.top) + parseFloat(is.marginTop);
        mine.push(go(el, [{ transform: "none" }, { transform: "translate3d(" + (to.left - (wide - w) / 2) + "px," + (to.top + (middle ? (to.height - h * k) / 2 : 0) - y + (el === logo ? h / 2 : 0)) + "px,0) scale(" + k + ")" }], TEAR - 60, DOOR + 120, "cubic-bezier(.6,0,.2,1)"));
      }
      fly(logo, real);
      if (line) {
        if (words.height / words.width > parseFloat(getComputedStyle(line).height) / parseFloat(getComputedStyle(line).width) * 1.4) mine.push(go(line, [{ opacity: 1 }, { opacity: 0 }], TEAR - 60, 240, "ease-in-out", "forwards"));
        else fly(line, words, true);
      }
      rehearse(doors);
    }
    // From here on nothing is changed any more. If the page isn't there yet or somebody is further down on it, the picture simply gives way to it.
    function settle() {
      locked = true;
      if (observer) observer.disconnect();
      var real = document.querySelector(".hero .logo");
      if (!gate || window.scrollY > 4) return jump(LAST - FADE - 100);
      // The page's own logo is there first, then ours goes: together they would both be half gone for a moment.
      if (real.complete) [logo, line].forEach(function (el) { if (el) go(el, [{ opacity: 1 }, { opacity: 0 }], LAST - 80, 80, "", "forwards"); });
    }

    // ---- The end, whichever way it comes. ---------------------------------------------------------------------------------------------------

    function finish() {
      var real = document.querySelector(".hero .logo");
      // On a slow line the page's own logo may still be on its way: ours stands in its place until it is there.
      if (real && !real.complete && ready && full) {
        root.classList.replace("start", "started");
        box.classList.add("logo-only");
        cues = [];
        real.addEventListener("load", function () { end(); });
        real.addEventListener("error", function () { end(); });
        return;
      }
      end();
    }
    function end(by) {
      if (over) return;
      over = true; stop = null;
      clearTimeout(limit); clearTimeout(fresh); clearTimeout(later); cancelAnimationFrame(frame);
      if (tv) tv.stop();
      if (observer) observer.disconnect();
      ["pointermove", "pointerout"].forEach(function (e) { window.removeEventListener(e, follow); });
      EVENTS.forEach(function (e) { window.removeEventListener(e, leave, true); });
      document.removeEventListener("visibilitychange", leave);
      var inside = box.contains(document.activeElement);
      root.classList.remove("start");
      root.classList.add("started");
      hush();
      if (gone) gone.abort();      // what nobody will see leaves the line to the page
      function off() {
        box.remove();
        anims.forEach(function (a) { a.cancel(); });
        [].forEach.call(box.querySelectorAll("canvas"), function (c) { c.width = 0; });      // a phone wants the room back at once
      }
      // Whoever ends it early sees it go softly as well. A tap that ends it must not press what lies underneath.
      if (by) {
        anims.forEach(function (a) { a.pause(); });
        box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease-out", fill: "forwards" });
        if (by === "pointerdown") box.addEventListener("click", function () { setTimeout(off, 0); }); else box.classList.add("shut");
        setTimeout(off, by === "pointerdown" ? 450 : 190);
      } else off();
      if (inside) { document.body.tabIndex = -1; document.body.focus({ preventScroll: true }); document.body.removeAttribute("tabindex"); }
    }
    var EVENTS = ["pointerdown", "pointercancel", "keydown", "wheel", "resize", "hashchange", "focusin", "pagehide"];
    // What starts it is a click, a tap or a key; what ends it is that, too, once it runs, and at any time Escape, the wheel, a swipe and "Skip".
    // While it waits nothing else does anything: a tab nobody looks at only stops the pictures, and another size of the window builds it anew.
    function leave(e) {
      if (e.type === "visibilitychange") {
        if (document.hidden) { if (on) end(); }
        else { painted = moved = active = performance.now(); roll(); }
        return;
      }
      var at = e.target && e.target.closest ? e.target : null, button = at && box.contains(at) && at.tagName === "BUTTON" && at !== press && /^( |Enter)$/.test(e.key);
      if (e.type === "keydown") {
        if (/^(Tab|Shift|Control|Alt|AltGraph|Meta|OS|CapsLock|NumLock|ContextMenu|Unidentified|Dead|F\d+|Audio.*|Media.*|Browser.*|Launch.*|Brightness.*|Print.*)$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) { if (e.key === "Tab") box.classList.add("tabbed"); return; }
        if (button) { if (!on || at !== skip) return; }
        else if (!on && e.key !== "Escape") { e.preventDefault(); if (!e.repeat) begin(); return; }
        else if (e.repeat && performance.now() - since < 1200) return;      // the key that started it is still down
      }
      // The second half of a double click ends nothing.
      if (e.type === "pointerdown" && ((at && at === loud) || !on || performance.now() - since < 350)) { if (!on && wait && !keys.contains(at)) wait.touch(); return; }
      if (e.type === "pointercancel" && on) return;
      if (e.type === "focusin" && (!at || box.contains(at))) return;
      if (e.type === "resize") {
        if (window.innerWidth === wide && Math.abs(window.innerHeight - high) < 120) return;      // a phone's address bar
        if (!on) return renew();
      }
      end(e.type);
    }

    // ---- Sound: the press that switches the television on allows it. With city.js on the page it is the page's own switch, and its sounds. --------------

    // hears: whether this start is to be heard, which is what the button says. Not whether the page could be: any touch at all allows that.
    var own = null, hears = false, heard = [], missed = document.readyState === "loading" ? [] : null;
    function ears() {
      if (!hears) return null;
      return window.City && City.audio ? City.audio() : own;
    }
    function tell() { loud.textContent = hears ? "Sound off" : "Sound on"; }
    // yes: somebody wants it. Without it: the press allows it, unless the page's switch is off.
    function listen(yes) {
      if (window.City && City.listen) { if (yes || City.loud) City.listen(true); }
      else if (!own) {
        var Kind = window.AudioContext || window.webkitAudioContext;
        if (!Kind) return;
        own = { ctx: new Kind() };
        own.out = own.ctx.createDynamicsCompressor();
        var quieter = own.ctx.createGain();
        quieter.gain.value = .7;
        own.out.connect(quieter).connect(own.ctx.destination);
      }
      hears = true;
      hears = !!ears();
      tell();
    }
    function knob() {
      if (hears) {
        still();
        if (window.City && City.listen) City.listen(false);
        else if (own) { own.ctx.close(); own = null; }
        hears = false;
        tell();
      } else { listen(true); sound("stamp", .5); }
    }
    // The press may come before the page has read city.js: what was to be heard a moment ago is heard now, unless the page's switch is off.
    function wired() {
      var lost = missed || [];
      missed = null;
      if (over || !window.City || !City.need) return;
      // The press is heard at once, and while somebody waits the others come, too, in the order they are needed.
      City.need("start", (full ? SCENES.map(function (s) { return s[0]; }) : []).reduce(function (all, n) { return all.concat(SOUNDS[n].map(function (one) { return one[0]; })); }, []).concat("engine", "air", "slam", "stamp", "boom", "gold", "lock"));
      if (hears && !ears()) { hears = false; tell(); }
      lost.forEach(function (one) { if (now() - one[0] < 500) sound(one[1], one[2]); });
    }
    // The city's own sounds, by name (City.sound). Only on a page without them a few are made on the spot, see NOISES.
    // how: what City.sound takes besides, for one that goes on.
    function sound(name, much, how) {
      said.push([now(), name, much || 1].concat(how || []));
      var e = ears(), one = null;
      if (!e || box.filmed) return one;
      try {
        if (window.City && City.sound) heard.push(one = City.sound(name, Object.assign({ loud: much || 1 }, how)));
        else if (NOISES[name]) NOISES[name](tools(e.ctx, e.out, much || 1));
        else if (missed) missed.push([now(), name, much]);
      } catch (x) { /* silent, then */ }
      return one;
    }
    function still() { heard.splice(0).forEach(function (one) { if (one && one.stop) one.stop(); }); }
    function hush() { still(); hears = false; if (own) { var c = own.ctx; setTimeout(function () { c.close(); }, 1600); } }

    // ---- The television. The room moves, the picture in the glass moves with it, and at the end the glass is the window. ---------------------------------

    var room, dark, pane, tv = null, lit, warm = false, on = false, shed;
    function script(name) {
      var code = document.createElement("script"), read = new Promise(function (yes) { code.onload = code.onerror = yes; });
      code.src = dir.replace("img/start/", "") + name;
      code.fetchPriority = "high";
      document.head.appendChild(code);
      return read;
    }
    // How large the words on the glass may be, as a share of its width.
    function share(words) {
      var x = document.createElement("canvas").getContext("2d");
      x.font = "900 100px " + face("loud");
      return Math.min(coarse ? .108 : .083, .86 / (x.measureText(words).width / 100 + .03 * words.length));
    }
    function furnish() {
      // A little larger than the screen, because it moves.
      var R = ROOMS[form === "tall" ? "tall" : "wide"], k = Math.max(wide / R[0], high / R[1]) * 1.016, w = R[0] * k, h = R[1] * k, gw = (R[4] - R[2]) * w, gh = (R[5] - R[3]) * h, gx = (R[4] + R[2]) / 2 * w, gy = (R[5] + R[3]) / 2 * h;
      var left = (wide - w) / 2, top = Math.max(high - h, Math.min(0, high * (form === "tall" ? .42 : .45) - gy)), way = { x: wide / 2 - left - gx, y: high / 2 - top - gy };
      // First of all what draws the picture, or a slow line brings it last.
      var read = window.KrpTv ? Promise.resolve() : script("start-tv.js"), more = window.KrpWait ? Promise.resolve() : script("start-wait.js");
      room = make("div", "st-room", stage);
      room.style.cssText = "left:" + left + "px;top:" + top + "px;width:" + w + "px;height:" + h + "px;transform-origin:" + gx + "px " + gy + "px";
      var sway = make("div", "st-sway", room), tube = make("div", "st-tube", sway), canvas = make("canvas", "", tube), by = make("p", "", tube), sharp = Math.min(2, window.devicePixelRatio || 1) * 1.2;
      tube.style.cssText = "left:" + (gx - gw / 2 - 2) + "px;top:" + (gy - gh / 2 - 2) + "px;width:" + (gw + 4) + "px;height:" + (gh + 4) + "px;font-size:" + Math.max(12, gw * .032) + "px";
      canvas.width = Math.min(1100, Math.round(gw * sharp)); canvas.height = Math.round(canvas.width * gh / gw);
      by.textContent = "A TMP production";
      dark = picture("tv-room-" + (form === "tall" ? "tall" : "wide"), sway, "", "room");
      var glow = picture("tv-glow-" + (form === "tall" ? "tall" : "wide"), sway, "st-glow"), live = make("div", "st-live", sway);
      var lamp = make("i", "st-lamp", sway);
      // The button lies on the glass. Its words are seen until the glass shows them itself.
      press.style.cssText = "left:" + (left + gx - gw / 2) + "px;top:" + (top + gy - gh / 2) + "px;width:" + gw + "px;height:" + gh + "px;font-size:" + gw * share(press.textContent.toUpperCase()) + "px";
      lamp.style.cssText = "left:" + R[6] * w + "px;top:" + R[7] * h + "px;font-size:" + w * (form === "tall" ? .0135 : .0056) + "px";
      dark.there.then(function (good) { if (good) box.classList.add("lit"); });
      lit = Promise.all([dark.there, read.then(function () {
        if (over) return;
        tv = window.KrpTv && KrpTv(canvas);
        if (tv) tv.draw(0, -1);      // once now: the graphics card reads its programs before it counts
        warm = true;
        canvas.addEventListener("webglcontextlost", function () { if (!on && !over && lost++ < 3) renew(); });
      })]);
      // The channels, as soon as all of it is here. Whoever presses before that sees the television switched on.
      var letters = document.fonts ? Promise.race([Promise.all([document.fonts.load("900 40px " + face("loud"), "PRESS"), document.fonts.load("600 40px " + face("label"), "KRP")]), new Promise(function (yes) { setTimeout(yes, 2500); })]).catch(function () {}) : 0;
      Promise.all([lit, more, letters]).then(function () {
        if (on || over || !tv || !dark.good || !window.KrpWait) return;
        wait = KrpWait(tv, { touch: coarse, map: dir.replace("start/", "") + "map.webp", room: { dark: dark, tube: tube, wide: w }, glow: glow, live: live, sway: sway, lamp: lamp, tall: form === "tall", deep: form === "wide" && !coarse,
          play: Math.min(9, w * .007) });
        active = moved = painted = performance.now();
      }).catch(function (e) { if (window.console) console.error(e); });
      if (!full) return short();
      // The camera: it leans in from the first second on, slowly, and goes faster and faster until it is through. One curve, no corner in it.
      var Z = Math.max(wide / gw, high / gh) * 1.03, PART = .2, END = FIRST + DIVE, slope = 1.6 * PART / FIRST * DIVE, steps = [], zoom = [], follow = [], a0;
      function near(t) {
        if (t <= FIRST) return PART * Math.pow(t / FIRST, 1.6);
        var x = (t - FIRST) / DIVE, y = x * x;
        return PART * (2 * y * x - 3 * y + 1) + slope * (y * x - 2 * y + x) + (3 * y - 2 * y * x);
      }
      for (var i = 0; i <= 24; i++) steps.push(FIRST * i / 24);
      for (i = 1; i <= 40; i++) steps.push(FIRST + DIVE * i / 40);
      a0 = Math.min(1, Math.max(gw / wide, gh / high) * 1.04 * Math.pow(Z, PART));
      steps.forEach(function (t) {
        var c = Math.min(1, t / FIRST), middle = c * c * (3 - 2 * c), x = Math.max(0, (t - FIRST) / DIVE);
        zoom.push({ offset: t / END, transform: "translate3d(" + way.x * middle + "px," + way.y * middle + "px,0) scale(" + Math.pow(Z, near(t)) + ")" });
        follow.push({ offset: t / END, transform: "scale(" + (1 - (1 - a0) * Math.pow(1 - x, 3)) + ")" });
      });
      go(room, zoom, 0, END);
      go(view, follow, 0, END);
      show(room, -9999, 9999 + END);
      // The first picture comes up out of the dark of the glass, and the room gets its light with it.
      go(tube, [{ opacity: 1 }, { opacity: 0 }], FIRST - 70, 240, "ease-in-out");
      go(by, [0, 1, 1, 0].map(function (v, n) { return { opacity: v, offset: [0, .12, .88, 1][n] }; }), CONSOLE + 500, FIRST - CONSOLE - 700, "", "none");
      // What the picture throws into the room: a line, static that never rests, dark fog, the star that hits, the first scene.
      var LIGHT = [[360, .78], [440, .68], [520, .8], [610, .7], [700, .74], [900, .42], [1300, .36], [2200, .5], [2300, .5], [2330, .85], [2700, .55], [2950, .2], [FIRST - 50, .16], [FIRST + 190, .85], [END, .9]];
      shed = function () { dim([[0, Number(glow.style.opacity)], [45, .9], [95, .8], [200, .04], [270, .1]].concat(LIGHT), END); };
      // The glass in front of the pictures: lines, darker towards the rim. It goes when the camera swings to the logo.
      pane = make("div", "st-pane");
      make("i", "", pane); make("b", "", pane);
      stage.insertBefore(pane, room);
      go(pane, [{ opacity: 0 }, { opacity: 1 }], FIRST - 150, 1, "", "both");
      go(pane.lastChild, [{ opacity: 0 }, { opacity: 1 }], END - 260, 260);

      // The light and the lamp from the press on.
      function dim(light, long) {
        [glow].concat(wait ? wait.glows() : []).forEach(function (el) { go(el, light.map(function (l) { return { offset: l[0] / long, opacity: l[1] }; }), ZERO, long); });
        go(lamp, [{ opacity: 1 }, { opacity: 0 }], ZERO, 200);
      }
      // On a later visit: straight into the glass, and what is left of the channel, a line, is the line that opens to the city.
      function short() {
        var deep = Math.max(wide / gw, high / gh) * 1.03;
        run(room, ZERO, IN, function (t) {
          var x = within((t - ZERO) / IN), c = x * x * (3 - 2 * x);
          return { transform: "translate3d(" + way.x * c + "px," + way.y * c + "px,0) scale(" + Math.pow(deep, Math.pow(x, 2.4)) + ")" };
        });
        show(room, ZERO - 9999, 9999 + IN + 20);
        show(tube, ZERO - 9999, 9999 + IN + 20);
        shed = function () { dim([[0, Number(glow.style.opacity)], [120, .9], [IN, .7]], IN); };
      }
    }
    var since = 0;
    function begin() {
      if (on || over) return;
      on = true;
      since = performance.now();
      listen();
      sound("tv-on");
      var had = press.contains(document.activeElement);
      press.remove();
      if (had) skip.focus({ focusVisible: false });
      box.classList.add("on");
      box.classList.remove("waits", "shown");
      limit = setTimeout(function () { if (!box.filmed) end("late"); }, full ? ALL : 6000);
      shed();
      if (wait) wait.leave(function (el, frames, long) { go(el, frames, ZERO, long * rate, "cubic-bezier(.2,.6,.3,1)"); });
      shown.splice(0).forEach(rehearse);
      screen();
      roll();
      // A press that comes before the room is here waits for it, but not long. Without the room, or if the glass can't show anything, it goes
      // straight to the pictures.
      var done = false;
      function light() {
        if (done || over) return;
        done = true;
        if (!dark.good) room.style.display = "none";
        if (!full) return hold(false);
        if (dark.good && tv) cue(CONSOLE, function () { sound("console"); }); else { late -= FIRST; jump(FIRST - (dark.good ? 260 : 60)); }
        if (!(dark.done && warm)) late += performance.now() - since;
        hold(false);
      }
      if (dark.done && (warm || !dark.good)) return light();
      lit.then(light);
      setTimeout(light, WAIT);
    }

    // ---- Putting it up. ---------------------------------------------------------------------------------------------------------------------

    box.id = "start";
    var stage = make("div", "", box), keys = make("p", "st-keys", box), skip = make("button", "st-skip", keys), loud, press = make("button", "st-press"), coarse = window.matchMedia("(hover: none)").matches;
    stage.setAttribute("aria-hidden", "true");
    loud = make("button", "", keys);
    skip.type = loud.type = "button";
    skip.textContent = "Skip"; loud.textContent = "Sound on";
    skip.addEventListener("click", function () { end("skip"); });
    loud.addEventListener("click", knob);
    keys.insertBefore(loud, skip);
    view = make("div", "st-view", stage);
    cam = make("div", "st-cam", view);
    world = make("div", "st-world", cam);
    reel = make("div", "st-reel", world); city = make("div", "st-scene", reel);
    night = make("div", "st-night", world); make("div", "st-night black", world);
    logo = make("div", "st-logo", cam); hit = make("div", "st-hit", logo);
    track = make("div", "st-bar", stage); make("i", "", track);
    root.classList.remove("started");
    root.classList.add("start");
    root.insertBefore(box, document.body);

    clock = box.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 600000 });
    clock.playbackRate = rate;
    clock.currentTime = ZERO;
    anims.push(clock);
    var limit = 0;
    EVENTS.forEach(function (e) { window.addEventListener(e, leave, { capture: true, passive: e !== "keydown" }); });
    document.addEventListener("visibilitychange", leave);
    stop = end;

    go(world, [{ opacity: 0 }, { opacity: 0 }], blind - 1, 1, "", "backwards");      // while the television has the word, the city costs nothing
    // It waits. The button has the focus, so that a keyboard and a reader for the blind have something to press; what goes on is told once.
    hold(true);
    box.classList.add("waits");
    press.type = "button";
    press.setAttribute("aria-label", "Start");
    press.setAttribute("aria-describedby", "start-says");
    press.setAttribute("data-quiet", "");
    make("span", "", press).textContent = coarse ? "Tap to start" : "Press anything to start";
    var says = make("p", "hide", box);
    says.id = "start-says";
    says.textContent = "An old television shows the city's channels and waits for you. Press any key to start the intro, or skip it.";
    box.insertBefore(press, keys);
    // The mouse button counts as soon as it goes down; a finger only when it goes up again, or one could not swipe.
    box.addEventListener("mousedown", function (e) { if (!e.button && !keys.contains(e.target)) begin(); });
    box.addEventListener("click", function (e) { if (!keys.contains(e.target)) begin(); });
    ["pointermove", "pointerout"].forEach(function (e) { window.addEventListener(e, follow, { passive: true }); });
    var page = new Promise(function (yes) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", yes); else yes(); });
    furnish();
    page.then(wired);
    press.focus({ preventScroll: true });
    // The words want their letters. Then everything is laid out as soon as it is all here, and with what there is when the time comes.
    var letters = document.fonts ? Promise.race([document.fonts.load("900 40px " + face("loud"), "Rob the bank"), new Promise(function (yes) { setTimeout(yes, 1500); })]).catch(function () {}) : 0;
    (full ? load(0) : logoLoad()).then(function () { return letters; }).then(function () { return page; }).then(function () { return turn(plan); });
    // If not everything is here when it is wanted it may keep us waiting for a moment, once. Then it goes on with what there is.
    cue(full ? FIRST - 40 : LOGO - FLICK + 10, function () {
      if (planned) return;
      var from = performance.now();
      hold(true);
      (function look() {
        if (over) return;
        var long = performance.now() - from;
        if (!planned && long < WAIT) return void requestAnimationFrame(look);
        if (!planned && !full) return end("late");
        if (full) late += long;
        plan();
        hold(false);
      })();
    });
    if (!full) {
      // Only the flick of the television: the line, and it opens to the city.
      var flick = make("div", "st-flick", view), shut = [make("i", "", flick), make("i", "", flick)], ray = make("b", "", flick);
      shut.forEach(function (i) { go(i, [{ transform: "none" }, { transform: "scaleY(0)" }], LOGO - 210, 330, "cubic-bezier(.6,0,.2,1)"); });
      go(ray, [{ opacity: 1 }, { opacity: 0 }], LOGO - 210, 160, "", "forwards");
    }
    roll();
  }

  // ---- The hits, made on the spot when the city's own sounds aren't on the page: a drum far down, a door, a piece of metal. -------------------------

  function tools(ctx, to, much) {
    var t = ctx.currentTime + .005, out = ctx.createGain();
    out.gain.value = much; out.connect(to);
    function fade(loudness, at, long) {
      var g = ctx.createGain();
      g.gain.setValueAtTime(loudness, t + at);
      g.gain.exponentialRampToValueAtTime(.0001, t + at + long);
      g.connect(out);
      return g;
    }
    return {
      drum: function (from, to, long, loudness, at) {
        var o = ctx.createOscillator();
        o.frequency.setValueAtTime(from, t + (at || 0)); o.frequency.exponentialRampToValueAtTime(to, t + (at || 0) + long * .6);
        o.connect(fade(loudness, at || 0, long)); o.start(t + (at || 0)); o.stop(t + (at || 0) + long);
      },
      dust: function (kind, hz, to, long, loudness, at) {
        var n = Math.ceil(ctx.sampleRate * long), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
        for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        s.buffer = b; f.type = kind; f.Q.value = .9;
        f.frequency.setValueAtTime(hz, t + (at || 0)); f.frequency.exponentialRampToValueAtTime(to, t + (at || 0) + long);
        s.connect(f); f.connect(fade(loudness, at || 0, long)); s.start(t + (at || 0));
      },
      ring: function (all, long, loudness, at) {
        all.forEach(function (hz, i) {
          var o = ctx.createOscillator();
          o.frequency.value = hz; o.connect(fade(loudness / (i + 1.5), at || 0, long / (1 + i * .45))); o.start(t + (at || 0)); o.stop(t + (at || 0) + long);
        });
      }
    };
  }
  var NOISES = {
    boom: function (m) { m.drum(105, 31, .95, 1.1); m.drum(210, 60, .16, .6); m.dust("lowpass", 700, 90, .5, .9); },
    stamp: function (m) { m.drum(92, 38, .42, .9); m.dust("lowpass", 1500, 200, .16, .6); m.dust("highpass", 2600, 3400, .03, .25); },
    slam: function (m) { m.drum(130, 40, .36, 1); m.dust("lowpass", 1900, 160, .2, 1); m.dust("bandpass", 2300, 900, .05, .6); },
    gold: function (m) { m.ring([416, 1093, 1764, 2641, 3718, 5230], 1.7, .22); m.dust("highpass", 4200, 6400, .06, .35); },
    air: function (m) { m.dust("bandpass", 260, 1700, .42, .5); },
    lock: function (m) { m.drum(120, 46, .15, .55); m.dust("lowpass", 1100, 220, .07, .45); }
  };

  function start(full, again) {
    try { play(full, again); } catch (e) {
      root.classList.remove("start");
      var left = document.getElementById("start");
      if (left) left.remove();
      stop = null;
      if (window.console) console.error(e);
    }
  }

  var kind = which();
  if (kind) start(kind === "full");

  document.addEventListener("DOMContentLoaded", function () {
    var foot = document.querySelector(".foot .by");
    if (!foot || !root.animate) return;
    var again = make("button", "st-again", foot);
    again.type = "button";
    again.textContent = "Watch the start again";
    again.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "instant" });
      document.querySelector(".panels").scrollLeft = 0;
      start(true, true);      // it takes the focus, so that Enter doesn't press this link again
    });
  });
})();
