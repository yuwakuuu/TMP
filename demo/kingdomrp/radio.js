// The radio: off, "The opening" (the owner's own song, cut for the film one sees on arriving) and the noise of the city, made
// in the browser (noise.js). In the phone there is a dial to turn, in the corner a small one to press. Nothing is loaded before somebody
// turns it on, and it never starts by itself. Needs city.js: its switch for the sound is the only one, off is off for the radio, too.
(function () {
  "use strict";
  var City = window.City, head = document.querySelector(".hud"), corner = document.createElement("span"), room = document.querySelector(".phone-radio");
  if (!City || !head || !room) return;
  // The small dial is only in the head while something plays: to turn it on one takes the one in the phone.
  corner.className = "hud-dial"; corner.hidden = true;
  (head.querySelector(".hud-sound") || head.querySelector(".hud-nav")).after(corner);

  var STATIONS = ["Off", "The opening", "City noise"], STEP = 62;   // degrees from one station to the next
  var on = 0, where = "", noise = null, song = null, tuning = 0;
  City.on("place", function (name) { where = name; if (noise) noise.at(name); if (on === 2) say(); });

  // ---- What one sees: twice the same knob, drawn once. -----------------------------------------------------------------

  var KNOB = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><path class="k0" d="M-20-48h40l28 28v40l-28 28h-40l-28-28v-40z"/><g>' +
    '<path class="k1" d="M-17-42h34l25 25v34l-25 25h-34l-25-25v-34z"/><path class="k2" d="M-13-32h26l19 19v26l-19 19h-26l-19-19v-26z"/>' +
    '<path class="k3" d="M-42-6h10v12h-10zM32-6h10v12h-10zM-6 32h12v10h-12zM-35-28l7-7 7 7-7 7zM35-28l-7-7-7 7 7 7zM-35 28l7 7 7-7-7-7zM35 28l-7 7-7-7 7-7z"/>' +
    '<path class="k4" d="M-5-43h10v30h-10z"/></g></svg>';
  var small = document.createElement("button");
  small.type = "button"; small.className = "hud-radio"; small.setAttribute("data-quiet", "");
  small.innerHTML = KNOB + '<span aria-hidden="true"></span>';
  corner.appendChild(small);

  var set = document.createElement("fieldset");
  set.className = "radio"; set.setAttribute("data-quiet", "");
  set.innerHTML = '<legend class="hide">Radio</legend><span class="radio-knob">' + KNOB + '</span><div class="radio-face"><p class="radio-says" role="status"></p><div class="radio-band"><i></i>' +
    STATIONS.map(function (name, i) { return '<label><input class="hide" type="radio" name="station" value="' + i + '"' + (i ? "" : " checked") + '><span>' + name + "</span></label>"; }).join("") + "</div></div>";
  room.appendChild(set);
  var knob = set.querySelector(".radio-knob"), needle = set.querySelector("i"), says = set.querySelector(".radio-says");
  var inputs = [].slice.call(set.querySelectorAll("input")), turned = [small.querySelector("g"), knob.querySelector("g")];

  function say(text) {
    says.textContent = text || (on === 0 ? "Radio" : on === 1 ? "The song from the film" : where || "All over the city");
    small.lastChild.textContent = STATIONS[on];
    small.setAttribute("aria-label", "Radio: " + STATIONS[on] + ". Press for the next station.");
    [small, set].forEach(function (el) { el.classList.toggle("lit", on > 0); });
    corner.hidden = !on;
  }

  // ---- The dial. It has weight: it runs on, and it falls into the next station like a heavy switch. ----------------------

  var angle = -STEP, speed = 0, goal = 0, hand = null, moving = false, before = 0;
  function near(a) { return Math.max(0, Math.min(2, Math.round(a / STEP) + 1)); }
  function show() {
    turned.forEach(function (g) { g.setAttribute("transform", "rotate(" + angle.toFixed(1) + ")"); });
    needle.style.transform = "translateX(" + ((angle / STEP + 1) * 100).toFixed(1) + "%)";
  }
  function run() { if (!moving) { moving = true; before = performance.now(); City.frame(step); } }
  function step(now) {
    var t = Math.min(0.032, (now - before) / 1000), was = near(angle), to = (goal - 1) * STEP;
    before = now;
    if (hand) {
      // While one turns, each station holds on for a while and then lets go.
      var n = near(hand.raw), off = (hand.raw - (n - 1) * STEP) / (STEP / 2);
      to = (n - 1) * STEP + (n === 0 && off < 0 || n === 2 && off > 0 ? off * 7 : Math.sign(off) * Math.pow(Math.abs(off), 2.4) * STEP / 2);
      speed = (to - angle) * 22;
      angle += speed * t;
    } else {
      speed += ((to - angle) * 420 - speed * 19) * t;
      angle += speed * t;
    }
    if (near(angle) !== was) { City.sound("press"); hiss(0.12); }
    show();
    if (hand || Math.abs(speed) > 2 || Math.abs(to - angle) > 0.2) { City.frame(step); return; }
    angle = to; speed = 0; moving = false;
    show();
  }
  function go(n) {
    goal = n;
    if (City.calm) { angle = (n - 1) * STEP; show(); } else run();
    tune(n);
  }
  small.addEventListener("click", function () { go((on + 1) % 3); });
  inputs.forEach(function (input, i) { input.addEventListener("change", function () { go(i); }); });

  function around(e) { var r = knob.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; }
  knob.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    hand = { raw: angle, at: around(e), far: 0 };
    try { knob.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ }
    knob.classList.add("held");
    run();
  });
  knob.addEventListener("pointermove", function (e) {
    if (!hand) return;
    var now = around(e), by = ((now - hand.at + 540) % 360) - 180;
    hand.at = now; hand.far += Math.abs(by);
    hand.raw = Math.max(-STEP * 1.5, Math.min(STEP * 1.5, hand.raw + by));
    run();
  });
  function let_go() {
    if (!hand) return;
    var n = hand.far < 6 ? (on + 1) % 3 : near(hand.raw);   // hardly moved: a press, so the next one
    hand = null;
    knob.classList.remove("held");
    if (n !== on) go(n); else { goal = n; run(); }
  }
  knob.addEventListener("pointerup", let_go);
  knob.addEventListener("pointercancel", let_go);

  // ---- What one hears. --------------------------------------------------------------------------------------------------

  // Between two stations there is nothing but air.
  function hiss(long) { City.sound("squelch", { long: long, loud: 0.6 }); }
  function hush() {
    if (song) song.pause();
    if (noise) noise.stop();
  }
  function tune(n) {
    var mine = ++tuning;
    on = n; City.tuned = n > 0;
    inputs[n].checked = true;
    hush();
    say();
    if (!n) return;
    if (!City.loud) City.listen(true);   // whoever turns the radio on has asked for sound
    hiss(0.34);
    if (n === 1) {
      if (!song) {
        song = new Audio();
        song.src = "clips/opening." + (song.canPlayType('audio/mp4; codecs="mp4a.40.2"') ? "mp4" : "ogg");
        song.loop = true;
        song.addEventListener("playing", function () { if (on === 1) say(); });
        song.addEventListener("waiting", function () { if (on === 1) say("Tuning in ..."); });
      }
      if (song.readyState < 3) say("Tuning in ...");
      song.play().catch(function () { if (mine === tuning) say("No signal. Turn it again."); });
      return;
    }
    say("Tuning in ...");
    // Making the noise ready takes a tenth of a second: not while the dial still moves.
    var rest = new Promise(function (done) { setTimeout(done, 420); });
    if (window.Noise) { rest.then(listen); return; }
    var code = document.createElement("script");
    code.src = "noise.js";
    code.onload = function () { rest.then(listen); };
    code.onerror = function () { code.remove(); if (on === 2) say("No signal. Turn it again."); };
    document.head.appendChild(code);
  }
  function listen() {
    if (on !== 2) return;
    var a = City.audio();
    if (!a) { say("No signal. Turn it again."); return; }
    noise = noise || window.Noise(a.ctx, a.ctx.destination);
    noise.play(where);
    say();
  }
  City.on("loud", function (yes) { if (!yes && on) go(0); });
  // Like the rest of the sounds it is quiet while nobody looks at the page.
  document.addEventListener("visibilitychange", function () {
    if (on !== 1 || !song) return;
    if (document.hidden) song.pause(); else song.play().catch(function () { go(0); });
  });

  show(); say();
})();
