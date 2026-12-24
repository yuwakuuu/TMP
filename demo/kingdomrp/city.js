// The city keeps score. Money, stars, what one bought, the tags one found, and the sounds: every other part of the page
// talks to this file and to nothing else. All of it stays on this device (localStorage, "krp-city"); nothing is sent.
//
//   City.cash, City.stars            now; read only
//   City.earn(amount, why)           money in. `why` is one or two words for the corner: "the till"
//   City.spend(amount, what, id)     money out; false if there isn't enough. With an id, City.own(id) is true from then on
//   City.heat(n)                     at least n stars (0 to 5). Said again it keeps them warm: they cool down on their own
//   City.hide(yes)                   out of sight: the stars blink and go out one by one. hide(false): they see you again
//   City.lose(big, small)            all stars go, and the words are said ("They lost you."). lose("") says nothing
//   City.say(big, small)             one line in the middle, stamped in, gone after two seconds. The newest wins
//   City.place(name)                 the name of a place at the bottom right. Sections with data-spot-name do it alone
//   City.read(text)                  a sentence for screen readers only
//   City.sound(name, how)            one of sounds/ (the list is in README.md); returns {stop(), rate(n), loud(n)}. how: hold (goes on
//                                    until stop()), rate, loud (0 to 1), long and after (seconds). Silent while the switch is off
//   City.loud, City.listen(yes)      the switch in the head. City.audio() is {ctx, out} while it is on, else null
//   data-sound="name"                on anything one can press: what it says instead of the click. data-quiet: nothing
//   City.on(what, fn)                cash stars place tag loud own, and show: a thing of one's own was tapped in the phone
//   City.own(id), City.tag(id), City.tags, City.once(id)
//   City.day                         {made, spent, lost, own, tags}: what one did here
//   City.notes, City.save()          a drawer for the other parts: put something in, then save()
//   City.calm                        less motion wanted
//   City.held(key, down, up, playing) down() when the key is pressed and held, up() when it is let go; also by keyboard. A thumb
//                                    may scroll past it, except where playing() is true
//   City.frame(fn)                   the one beat of the page: like requestAnimationFrame, but everything that moves shares it. City.frame.stop(id)
//   City.deep(el, wake)              for what draws in 3D: gives back a function that says whether it may draw now. One at a time beside Waku, the one
//                                    one sees most of; who has to wait hears wake() when it is his turn
//   City.load(name, then)            fetches name.css and name.js once. <section data-part="name"> does it when it comes near.
//                                    The crowns, the radio and the shots (tags.js, radio.js, shots.js) come with the first sign of life
//   City.need(part)                  the sounds of a part will be heard soon (PARTS in sound.js); load() says so by itself.
//                                    "start", said before the first press, lays its first two ready: they are wanted right then. After them
//                                    come those one names, as long as the start waits (start.js)
//   City.forget()                    everything back to nothing
window.City = (function () {
  "use strict";
  var KEY = "krp-city", less = window.matchMedia("(prefers-reduced-motion: reduce)");
  var here = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, "") : "";

  // ---- What is kept. ------------------------------------------------------------------------------------------------

  function fresh() { return { cash: 0, made: 0, spent: 0, lost: 0, own: [], tags: [], once: {}, notes: {}, quiet: false }; }
  var my = fresh(), stars = 0;
  try {
    var had = JSON.parse(localStorage.getItem(KEY)) || {};
    Object.keys(my).forEach(function (k) {
      var same = typeof had[k] === typeof my[k] && had[k] !== null && Array.isArray(had[k]) === Array.isArray(my[k]);
      if (same && (typeof had[k] !== "number" || (isFinite(had[k]) && had[k] >= 0))) my[k] = had[k];
    });
  } catch (e) { /* no memory: the page works, it only forgets */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(my)); } catch (e) { /* the same */ } }

  var ears = {};
  function on(what, fn) { (ears[what] = ears[what] || []).push(fn); }
  function tell(what, value) { (ears[what] || []).forEach(function (fn) { fn(value); }); }
  function has(list, id) { return list.indexOf(id) > -1; }

  // ---- One beat for all, and one scene in 3D at a time (Waku in his corner is the second). ----------------------------

  var beats = [], beat = 0, count = 0;
  function frame(fn) { beats.push({ fn: fn, id: ++count }); if (!beat) beat = requestAnimationFrame(play); return count; }
  function play(t) {
    var now = beats; beats = []; beat = 0;
    now.forEach(function (one) { if (one.fn) try { one.fn(t); } catch (e) { setTimeout(function () { throw e; }); } });      // one that breaks doesn't stop the others
  }
  frame.stop = function (id) { beats.forEach(function (one) { if (one.id === id) one.fn = null; }); };
  var stages = [], watch = "IntersectionObserver" in window && new IntersectionObserver(function (all) {
    var was = stages.map(may);
    all.forEach(function (one) { stages.forEach(function (s) { if (s.el === one.target) s.seen = one.isIntersecting ? one.intersectionRect.width * one.intersectionRect.height + 1 : 0; }); });
    stages.forEach(function (s, i) { if (!was[i] && may(s) && s.wake) s.wake(); });
  }, { rootMargin: "40px 0px", threshold: [0, .25, .5, .75, 1] });
  function may(s) { return s.seen > 0 && stages.filter(function (o) { return o !== s && (o.seen > s.seen || o.seen === s.seen && stages.indexOf(o) < stages.indexOf(s)); }).length < 1; }
  function deep(el, wake) { var s = { el: el, wake: wake, seen: 1 }; stages.push(s); if (watch) watch.observe(el); return function () { return may(s); }; }

  function make(tag, name, into) {
    var el = document.createElement(tag);
    if (name) el.className = name;
    if (into) into.appendChild(el);
    return el;
  }
  // The typeface of a job, for what is drawn on a canvas: "loud", "label", "text", "place", "blocks" (the variables in site.css).
  function face(job) { return getComputedStyle(document.documentElement).getPropertyValue("--" + job).trim() || "sans-serif"; }
  function dollars(n) { return "$" + Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ","); }
  // Starts a CSS animation again from its beginning. With `long` it is over after so many milliseconds, also where nothing moves.
  function again(el, name, long) {
    el.classList.remove(name); void el.offsetWidth; el.classList.add(name);
    clearTimeout(el.over);
    if (long) el.over = setTimeout(function () { el.classList.remove(name); }, long);
  }

  var body = document.body;
  var ear = make("div", "hide", body);
  ear.setAttribute("role", "status");
  function read(text) { ear.textContent = ""; setTimeout(function () { ear.textContent = text; }, 60); }

  // ---- The corner: money that rolls like a counter with weight. -----------------------------------------------------

  var head = document.querySelector(".hud"), corner = document.querySelector(".hud-score"), purse = document.querySelector("[data-money]");
  var lamps = [].slice.call(document.querySelectorAll("[data-stars] i"));
  var wheels = [], rolling = 0, why = null;
  if (corner) why = make("span", "hud-why", corner);

  // The counter has as many wheels as the larger of the two numbers has digits. wheels[0] is the last digit.
  function build(size) {
    purse.textContent = "$";
    wheels = [];
    for (var i = size - 1; i >= 0; i--) {
      var col = make("span", "wheel", purse), strip = make("span", "", col);
      for (var d = 0; d < 11; d++) make("i", "", strip).textContent = d % 10;
      wheels[i] = { strip: strip, at: 0 };
      if (i && i % 3 === 0) purse.append(",");
    }
  }
  function turn(wheel, at) {
    wheel.at = at;
    wheel.strip.style.transform = "translateY(" + -(((at % 10) + 10) % 10) * 1.4 + "em)";
  }
  function digit(n, i) { return Math.floor(n / Math.pow(10, i)) % 10; }
  function roll(was, now) {
    if (!purse) return;
    var size = Math.max(String(was).length, String(now).length), up = now > was, start = performance.now(), mine = ++rolling;
    build(calm() ? String(now).length : size);
    if (calm() || was === now) { wheels.forEach(function (w, i) { turn(w, digit(now, i)); }); return; }
    purse.classList.toggle("down", !up);
    var plan = wheels.map(function (w, i) {
      var a = digit(was, i), b = digit(now, i), way = up ? (b - a + 10) % 10 : -((a - b + 10) % 10);
      // The small wheels go round more often; the big ones are heavy, start later and stop last.
      var rounds = way || Math.floor(was / Math.pow(10, i + 1)) !== Math.floor(now / Math.pow(10, i + 1)) ? Math.max(0, 3 - i) : 0;
      turn(w, a);
      return { from: a, by: way + rounds * (up ? 10 : -10), wait: i * 55, long: 520 + i * 90 };
    });
    (function step(t) {
      if (mine !== rolling) return;
      var busy = false;
      plan.forEach(function (p, i) {
        var k = Math.max(0, Math.min(1, (t - start - p.wait) / p.long));
        if (k < 1) busy = true;
        // Runs a little past its number and falls back into place.
        var past = Math.sin(k * Math.PI) * k * k * (1 - k) * 4.5;
        turn(wheels[i], p.from + (p.by ? p.by * (1 - Math.pow(1 - k, 4)) + (p.by > 0 ? past : -past) : 0));
      });
      if (busy) frame(step);
      else { purse.classList.remove("down"); if (String(now).length < size) roll(now, now); }
    })(start);
  }
  function lit() { if (corner) again(corner, "now", 4200); }
  function note(text, out) {
    lit();
    if (!why) return;
    why.textContent = text;
    why.classList.toggle("out", !!out);
    again(why, "on", 2300);
  }

  function earn(amount, reason) {
    amount = Math.max(0, Math.round(amount) || 0);
    var was = my.cash;
    my.cash += amount; my.made += amount;
    save(); roll(was, my.cash); sound("cash");
    note("+" + dollars(amount) + (reason ? " " + reason : ""));
    read(dollars(amount) + (reason ? " from " + reason : "") + ". You have " + dollars(my.cash) + ".");
    tell("cash", my.cash);
  }
  function spend(amount, what, id) {
    amount = Math.max(0, Math.round(amount) || 0);
    if (amount > my.cash) return false;
    var was = my.cash;
    my.cash -= amount; my.spent += amount;
    if (id && !has(my.own, id)) my.own.push(id);
    save(); roll(was, my.cash); sound("cash");
    note("-" + dollars(amount) + (what ? " " + what : ""), true);
    read((what ? what + ", " : "") + dollars(amount) + " paid. You have " + dollars(my.cash) + ".");
    tell("cash", my.cash);
    if (id) tell("own", id);
    return true;
  }

  // ---- The stars: they slam in, cool down on their own, and go out one by one. ---------------------------------------

  var COOL = 45, hidden = false, left = COOL, leaving = 0, light = null;
  function paint() {
    lamps.forEach(function (lamp, i) { lamp.classList.toggle("on", i < stars); });
    if (corner) corner.classList.toggle("unseen", stars > 0 && (hidden || left <= 4));
  }
  function heat(n) {
    n = Math.max(0, Math.min(5, Math.round(n) || 0));
    if (n === 0) return drop(stars);
    left = COOL; leaving++;
    if (n <= stars) { paint(); return; }
    var was = stars;
    stars = n; hidden = false;
    if (n > (my.notes.bestHeat || 0)) { my.notes.bestHeat = n; save(); }
    paint(); lit();
    lamps.slice(was, n).forEach(function (lamp, i) {
      lamp.style.animationDelay = i * 0.17 + "s";
      again(lamp, "slam");
      setTimeout(function () { sound("star"); if (corner && !calm()) again(corner, "hit"); }, calm() ? 0 : 110 + i * 170);
    });
    // The radio knows it before they do; at five one hears them come.
    sound(n > 4 ? "siren" : "squelch", { after: 0.3 + (n - was) * 0.17, loud: n > 4 ? 0.6 : 0.5 });
    if (!calm()) lap();
    read(n === 1 ? "One star. The police are looking for you." : n + " stars. The police are looking for you.");
    tell("stars", stars);
  }
  // Red and blue run once along the edges of the screen, half the way round each.
  function lap() {
    if (!light) {
      light = make("div", "lap", body);
      light.setAttribute("aria-hidden", "true");
      ["top", "right", "bottom", "left"].forEach(function (side) { make("i", side, light); });
      light.lastChild.addEventListener("animationend", function () { light.classList.remove("on"); });
    }
    again(light, "on");
  }
  // `alone`: nobody did anything, a star only went cold. Then nothing is heard, somebody may be reading.
  function drop(n, alone) {
    if (!stars || !n) return;
    n = Math.min(n, stars);
    lamps.slice(stars - n, stars).forEach(function (lamp) { lamp.style.animationDelay = ""; again(lamp, "gone"); });
    stars -= n; my.lost += n; left = COOL;
    save(); paint();
    if (!alone) sound("back");
    if (!stars) hidden = false;
    tell("stars", stars);
  }
  function free(big, small, alone) { if (big !== "") say(big || "They lost you.", small, alone); }
  function lose(big, small) {
    if (!stars) return;
    var mine = ++leaving;
    hidden = true; paint();
    (function next() {
      if (mine !== leaving) return;
      drop(1);
      if (stars) setTimeout(next, calm() ? 0 : 190); else free(big, small);
    })();
  }
  function hide(yes) {
    if (!stars || hidden === !!yes) return;
    hidden = !!yes; left = hidden ? 1 : COOL; leaving++;
    paint();
  }
  // One clock for the stars. It only runs while there are any and somebody is looking.
  setInterval(function () {
    if (!stars || document.hidden) return;
    left -= 0.25;
    if (left > 0) { if (!hidden && left <= 4) paint(); return; }
    var was = hidden;
    drop(1, true);
    if (stars) { hidden = was; left = was ? 1 : COOL; paint(); } else free("They lost you.", "", true);
  }, 250);

  // ---- One line in the middle, and the names of places. ---------------------------------------------------------------

  var word = null, sign = null, at = "";
  function say(big, small, alone) {
    if (!word) {
      word = make("p", "said", body);
      word.setAttribute("aria-hidden", "true");
      make("b", "", word); make("span", "", word);
    }
    word.firstChild.textContent = big;
    word.lastChild.textContent = small || "";
    again(word, "on", small ? 2600 : 2100);
    if (!alone) sound("stamp");
    read(big + (small ? " " + small : ""));
  }
  function place(name) {
    if (!name || name === at) return;
    at = name;
    if (!sign) { sign = make("p", "where", body); sign.setAttribute("aria-hidden", "true"); }
    sign.textContent = name;
    again(sign, "on", 2600);
    tell("place", name);
  }

  // ---- Sounds. sound.js plays them; it comes with the first press, and the files behind it. ----------------------------

  var ctx = null, out = null, band = null, early = [];
  function nothing() { }
  // Request media volume when the visitor chooses sound. Some mobile browsers
  // otherwise treat Web Audio as an alert and silence it with the ringer.
  function mediaMode(on) {
    try {
      if (navigator.audioSession) navigator.audioSession.type = on ? "playback" : "auto";
    } catch (e) { /* the browser controls its own audio route */ }
  }
  function audio() {
    if (my.quiet) return null;
    if (!ctx) {
      var Kind = window.AudioContext || window.webkitAudioContext, hand = navigator.userActivation;
      if (!Kind || (hand && !hand.hasBeenActive)) return null;
      ctx = new Kind({ latencyHint: "interactive" });
      out = ctx.createGain();
      load("sound", function () {
        if (!window.City.band) return;
        band = window.City.band(ctx, out, here);
        early.splice(0).forEach(function (one) { band.need(one[0], one[1]); });
      });
    }
    if (ctx.state !== "running") ctx.resume().catch(nothing);
    return { ctx: ctx, out: out };
  }
  // What was asked for before its file was here is still played if that takes no longer than somebody would expect.
  function sound(name, how) {
    how = Object.assign({}, how);
    var one = null, over = false, asked = Date.now();
    // Before the first touch nothing is lined up: it would all come out at once later.
    if (!audio() || document.hidden || (ctx.state !== "running" && !(navigator.userActivation || { isActive: true }).isActive)) over = true;
    var limit = how.hold || how.confirm ? 4000 : /^(press|back|point)$/.test(name) ? 300 : 700;
    function go() {
      if (!over && !my.quiet && !document.hidden && Date.now() - asked < limit) one = band.play(name, how);
    }
    if (!over) { if (band) band.need(name, go); else early.push([name, go]); }
    return {
      stop: function () { over = true; if (one) one.stop(); },
      rate: function (n) { how.rate = n; if (one) one.rate(n); },
      loud: function (n) { how.loud = n; if (one) one.loud(n); }
    };
  }

  // The one switch: on until somebody doesn't want it, and remembered. It stands in the head, beside the menu; a page without a head has it in its foot.
  var knob = null, shelf = head || document.querySelector(".foot nav");
  function listen(yes) {
    my.quiet = !yes;
    save();
    mediaMode(yes);
    if (yes) audio(); else if (ctx) ctx.suspend();
    if (knob) knob.setAttribute("aria-checked", String(!my.quiet));
    tell("loud", !my.quiet);
  }
  if (shelf) {
    knob = make("button", head ? "hud-sound" : "loud key");
    knob.type = "button";
    knob.setAttribute("role", "switch");
    knob.setAttribute("aria-checked", String(!my.quiet));
    knob.setAttribute("data-quiet", "");
    knob.setAttribute("aria-label", "Sound");
    if (!head) knob.append("Sound");
    var confirmation;
    knob.addEventListener("click", function () {
      if (confirmation) confirmation.stop();
      listen(my.quiet);
      if (!my.quiet) confirmation = sound("level", { confirm: true });
    });
    var beside = head && (head.querySelector(".hud-phone") || head.querySelector(".hud-nav"));
    if (beside) beside.after(knob); else shelf.appendChild(knob);
  }
  // Browsers only let a sound out after a touch; phones go quiet again when the page was away.
  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(function (what) { window.addEventListener(what, audio, true); });
  document.addEventListener("visibilitychange", function () { if (ctx) { if (document.hidden) ctx.suspend(); else if (!my.quiet) ctx.resume(); } });

  // Everything that can be pressed says so, and what closes something says that.
  function says(one) {
    if (!one || one.disabled || one.closest("[data-quiet]")) return "";
    var own = one.closest("[data-sound]");
    return own ? own.dataset.sound : one.matches("summary") && one.parentNode.open ? "back" : "press";
  }
  function pressed(e) {
    var name = says(e.target.closest && e.target.closest("a, button, summary, label, .key"));
    if (name) sound(name);
  }
  // A mouse is heard as it goes down; a finger when it goes up, because until then it may be scrolling; a key when it does something.
  // (A label passes its click on to what it names: that second one, right after a hand, isn't heard.)
  var by = "", down = 0, over = null;
  document.addEventListener("pointerdown", function (e) { by = e.pointerType; down = Date.now(); if (by !== "touch" && !e.button) pressed(e); });
  document.addEventListener("click", function (e) { if (e.isTrusted && (e.detail ? by === "touch" : Date.now() - down > 900)) pressed(e); });
  // A menu ticks very softly under the mouse and the keyboard: never before the first press, and nowhere else. Only a hand
  // counts, not a page that moves away or appears under it or puts the focus somewhere itself.
  var spot = "", tabbed = 0;
  function pointed(e) {
    var one = e.target.closest && e.target.closest(".hud a, .hud button, .phone a, .phone button, .phone label, .panels a, .sheet .key, .foot nav a, [role=tab]");
    if (one === over || (e.pointerType === "touch")) return;
    over = one;
    var at = e.clientX + "," + e.clientY, moved = e.type === "focusin" ? Date.now() - tabbed < 120 : spot && at !== spot;
    spot = at;
    if (moved && one && ctx && ctx.state === "running" && says(one)) sound("point");
  }
  document.addEventListener("pointerover", pointed);
  document.addEventListener("pointermove", function (e) { spot = e.clientX + "," + e.clientY; }, { passive: true });
  document.addEventListener("keydown", function (e) { if (/^(Tab|Arrow)/.test(e.key)) tabbed = Date.now(); }, true);
  document.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) pointed(e); });
  // page.js says when an address was copied: the plate gets a stamp.
  document.addEventListener("copied", function (e) {
    var plate = e.target.closest(".plate"), ink = plate.querySelector(".ink") || make("span", "ink", plate);
    ink.textContent = "Copied";
    ink.setAttribute("aria-hidden", "true");
    again(ink, "on", 2500);
    sound("stamp");
  });

  // ---- A key that is pressed and held: by finger, mouse, Space or Enter. Off is aria-disabled. ----------------------------
  // These keys are as wide as a phone, so a thumb that only comes past must be able to scroll: it has taken hold when it has
  // rested for a moment, and from then on the page stays still. Where playing() is true it counts at once.

  function held(key, down, up, playing) {
    var holding = false, byHand = 0, soon = 0;
    function isOff() { return key.getAttribute("aria-disabled") === "true"; }
    function start() { soon = 0; if (holding || isOff()) return; holding = true; key.classList.add("held"); down(); }
    function stop() { clearTimeout(soon); soon = 0; key.classList.remove("held"); if (!holding) return; holding = false; up(); }
    key.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      byHand = Date.now();
      try { key.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ }
      if (e.pointerType !== "touch" || (playing && playing())) { start(); return; }
      if (!isOff()) { key.classList.add("held"); soon = setTimeout(start, 140); }
    });
    key.addEventListener("touchmove", function (e) { if (holding && e.cancelable) e.preventDefault(); }, { passive: false });
    ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach(function (what) {
      key.addEventListener(what, function () {
        if (what !== "blur") byHand = Date.now();
        if (what === "pointerup" && soon) { clearTimeout(soon); start(); }       // a short tap is a hold, only a short one
        stop();
      });
    });
    key.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); byHand = Date.now(); if (!e.repeat) start(); } });
    key.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") { byHand = Date.now(); stop(); } });
    key.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    // Somebody whose helper can only click: one click takes hold, the next lets go.
    key.addEventListener("click", function () { if (Date.now() - byHand < 900) return; if (holding) stop(); else start(); });
  }

  // ---- What one bought here lies in the phone, under "Yours". ------------------------------------------------------------

  var apps = document.querySelector(".phone .apps"), mine = null;
  // A thing's id is the name of its picture, img/item-<id>.webp. The showroom has the same ones.
  var THINGS = { room: "A room", cart: "Lemonade cart", horse: "A horse", sedan: "Weston Sedan", hauler: "Weston Hauler", gt: "Gilbert GT", mauler: "Stroud Mauler", villa: "A villa", bank: "The bank" };
  function keep(id) {
    if (!THINGS[id] || !apps) return;
    if (!mine) {
      mine = make("ul", "apps yours-row");
      apps.after(Object.assign(make("p", "yours"), { textContent: "Yours" }), mine);
    }
    var a = make("a", "", make("li", "", mine)), img = make("img", "", a);
    a.href = "city.html#show";
    img.src = here + "img/item-" + id + ".webp"; img.alt = ""; img.width = 360; img.height = 300;
    a.append(THINGS[id]);
    a.addEventListener("click", function () { my.notes.show = id; save(); tell("show", id); });
  }
  my.own.forEach(keep);
  on("own", keep);

  // ---- The other parts come when one gets near them. ---------------------------------------------------------------------

  var fetched = {}, parts = [], bound = null, holds = window.CSS && CSS.supports && CSS.supports("overflow-anchor", "auto");
  function need(part, names) {
    parts.push(part); tell("part", part);
    // The start begins with the very first press and is heard at once: what plays, and its first two sounds, lie ready before it.
    if (part !== "start" || ctx || my.quiet || (navigator.connection || {}).saveData) return;
    var kind = new Audio().canPlayType('audio/ogg; codecs="opus"') ? ".ogg" : ".m4a";
    function ahead(file) { return fetch(here + file, { priority: "low" }).then(function (r) { return r.arrayBuffer(); }).catch(function () { /* then they come with the press */ }); }
    // While it still waits, the others come after them, one by one.
    Promise.all(["sound.js", "sounds/tv-on" + kind, "sounds/console" + kind].map(ahead)).then(function more() {
      if (names && names.length && !ctx && document.getElementById("start")) return ahead("sounds/" + names.shift() + kind).then(more);
    });
  }
  // The look first, then what it does: nothing jumps about unstyled.
  function load(name, then) {
    if (fetched[name]) return;
    fetched[name] = true;
    if (name !== "sound") need(name);
    var home = document.querySelector('[data-part="' + name + '"]');
    function code() {
      var js = make("script"), tall = home ? home.offsetHeight : 0;
      js.src = here + name + ".js";
      js.onerror = then;
      js.onload = function () {
        if (then) then();
        var more = home ? home.offsetHeight - tall : 0;
        if (!more) return;
        // A part grows when it wakes up. Whoever is on the way to a place further down still arrives there, and whoever
        // reads below it stays on their line (Safari doesn't hold the page still by itself).
        if (bound) bound.scrollIntoView(bound === asked ? { behavior: "instant" } : undefined);
        else if (!holds && home.getBoundingClientRect().top + tall < innerHeight / 2) window.scrollBy({ top: more, behavior: "instant" });
      };
      document.head.appendChild(js);
    }
    if (name === "sound") return code();
    var look = make("link");
    look.rel = "stylesheet"; look.href = here + name + ".css";
    look.onload = look.onerror = code;
    document.head.appendChild(look);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'), to = a && document.getElementById(a.hash.slice(1));
    if (!to || e.defaultPrevented) return;
    bound = to;
    setTimeout(function () { if (bound === to) bound = null; }, 3000);
  });
  ["wheel", "touchstart", "keydown"].forEach(function (what) { window.addEventListener(what, function () { bound = null; }, { passive: true }); });
  // Whoever comes from another page with a place in the address: the browser goes there before the rooms above it are kept free.
  var asked = location.hash.length > 1 && document.getElementById(location.hash.slice(1)), how = performance.getEntriesByType("navigation")[0];
  if (asked && (!how || how.type === "navigate")) {
    bound = asked;
    window.addEventListener("load", function () { if (bound === asked) asked.scrollIntoView({ behavior: "instant" }); });
    setTimeout(function () { if (bound === asked) bound = null; }, 4000);
  }
  // Nobody needs the crowns or the radio before they have touched something; the parts wait for the crowns, because they share the can.
  var tap = null, woken = 0, waiting = [];      // 1: the crowns are on their way. 2: they are here, or won't come
  function wake(then) {
    if (document.getElementById("start")) return void setTimeout(wake, 400, then);      // while the page starts (start.js) nothing else is fetched or built
    if (typeof then === "function") waiting.push(then);
    if (!woken) {
      woken = window.Spray ? 2 : 1;
      if (woken === 1) load("tags", function () { woken = 2; wake(); });
      load("shots");
      if (apps) load("radio");
    }
    if (woken === 2) waiting.splice(0).forEach(function (fn) { fn(); });
  }
  ["pointermove", "pointerdown", "keydown", "scroll"].forEach(function (what) { window.addEventListener(what, wake, { once: true, passive: true }); });
  window.addEventListener("pointerup", function (e) { if (e.pointerType === "touch") tap = e; }, { once: true, capture: true });     // shots.js wasn't here yet
  if (my.tags.length > 6 || window.scrollY || document.querySelector("[data-challenges]")) wake();
  if ("IntersectionObserver" in window) {
    var near = new IntersectionObserver(function (all) {
      all.forEach(function (one) { if (one.isIntersecting) { near.unobserve(one.target); wake(function () { load(one.target.dataset.part); }); } });
    }, { rootMargin: "1100px 0px" });
    [].forEach.call(document.querySelectorAll("[data-part]"), function (el) { near.observe(el); });
    var street = new IntersectionObserver(function (all) {
      all.forEach(function (one) { if (one.isIntersecting) place(one.target.dataset.spotName); });
    }, { rootMargin: "-49% 0px -49% 0px" });
    [].forEach.call(document.querySelectorAll("[data-spot-name]"), function (el) { street.observe(el); });
  }

  function calm() { return less.matches; }
  roll(my.cash, my.cash);
  paint();

  return {
    get cash() { return my.cash; }, get stars() { return stars; }, get loud() { return !my.quiet; }, get calm() { return calm(); },
    get tags() { return my.tags.slice(); }, get notes() { return my.notes; }, get tap() { return tap; },
    get day() { return { made: my.made, spent: my.spent, lost: my.lost, own: my.own.slice(), tags: my.tags.slice() }; },
    frame: frame, deep: deep,
    earn: earn, spend: spend, heat: heat, hide: hide, lose: lose, say: say, place: place, read: read,
    sound: sound, need: need, parts: parts, listen: listen, audio: audio, on: on, load: load, held: held, save: save, dollars: dollars, face: face,
    own: function (id) { return has(my.own, id); },
    tag: function (id) {
      if (has(my.tags, id)) return false;
      my.tags.push(id); save(); sound("spray"); tell("tag", id);
      return true;
    },
    once: function (id) {
      if (my.once[id]) return false;
      my.once[id] = 1; save();
      return true;
    },
    forget: function () { var quiet = my.quiet; my = fresh(); my.quiet = quiet; stars = 0; hidden = false; save(); paint(); roll(0, 0); tell("cash", 0); tell("stars", 0); }
  };
})();
