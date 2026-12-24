// The jobs' cards are jobs. What they pay and how many stars they bring stands on the card; each pays once an hour.
// Everything can be left at any time, and nothing here has to be won to read on.
(function () {
  "use strict";
  var City = window.City, cards = [].slice.call(document.querySelectorAll(".job"));
  if (!City || cards.length < 5) return;
  var HOUR = 3600000;

  function el(tag, name, into, text) {
    var e = document.createElement(tag);
    if (name) e.className = name;
    if (text) e.textContent = text;
    if (into) into.appendChild(e);
    return e;
  }
  function some(from, to, step) { return Math.round((from + Math.random() * (to - from)) / step) * step; }
  function clock(ms) { return ms > 90000 ? Math.ceil(ms / 60000) + " min" : Math.ceil(ms / 1000) + " s"; }

  // A stage on a card: a picture of frames side by side, one line of text, a bar, and below it the key one presses.
  function stage(n, picture, frames, word) {
    var card = cards[n], play = el("div", "play"), box = el("div", "play-view", play), it = { card: card, box: box };
    var old = card.querySelector("img");
    if (picture) { it.pic = el("div", "play-pic", box); it.pic.style.backgroundImage = "url(img/play-" + picture + ".webp)"; it.pic.style.backgroundSize = frames * 100 + "% 100%"; }
    it.says = el("p", "play-says", box);
    it.bar = el("div", "play-bar", box);
    it.key = el("button", "key key-hot play-key", play, word);
    it.key.type = "button";
    var h = card.querySelector("h3"); h.id = "job-" + n;
    it.key.setAttribute("aria-describedby", h.id);
    it.frame = function (f) { it.pic.style.backgroundPosition = frames > 1 ? f * 100 / (frames - 1) + "% 0" : "0 0"; };
    it.part = function (k) { it.bar.style.setProperty("--k", Math.round(Math.max(0, Math.min(1, k)) * 20) / 20); };
    it.say = function (text) { it.says.textContent = text || ""; };
    old.replaceWith(play);
    if (!picture) { box.prepend(old); old.classList.add("play-thing"); }
    card.classList.add("plays");
    return it;
  }
  // Off, but still there for whoever stands on it with the keyboard.
  function off(key, yes) { key.setAttribute("aria-disabled", String(yes)); }
  function isOff(key) { return key.getAttribute("aria-disabled") === "true"; }
  // Empty for a while: the key says how long, and wakes up by itself.
  function rests(id, it, word, emptied, fresh) {
    var timer = 0;
    function look() {
      clearTimeout(timer);
      var left = (City.notes[id] || 0) - Date.now();
      off(it.key, left > 0);
      if (left > 0) { it.key.textContent = "Back in " + clock(left); emptied(); timer = setTimeout(look, left > 90000 ? 20000 : 1000); }
      else { if (it.key.textContent !== word) { it.key.textContent = word; fresh(); } }
    }
    look();
    return {
      busy: function () { return isOff(it.key); },
      rest: function (ms) { City.notes[id] = Date.now() + ms; City.save(); look(); }
    };
  }
  // Calls fn with the seconds since the start, once for every picture, until it says false.
  function run(fn) {
    var t0 = performance.now(), on = true;
    City.frame(function go(t) { if (on && fn(Math.max(0, t - t0) / 1000) !== false) City.frame(go); });
    return function () { on = false; };
  }
  function shake(node, by) { node.style.transform = City.calm || !by ? "" : "translate(" + (Math.random() - 0.5) * by + "px," + (Math.random() - 0.5) * by + "px)"; }
  function knock(node, how, long) { if (!City.calm) node.animate(how, { duration: long, easing: "ease-out" }); }
  function crime(stars, after) { setTimeout(function () { City.heat(stars); }, after); }

  // ---- 1. The till. Hold on until the drawer jumps out. ----------------------------------------------------------------

  (function () {
    var it = stage(0, "till", 4, "Hold it up"), over = null, ticks = null, sure = 3.2;
    var till = rests("till", it, "Hold it up", function () { it.frame(3); it.part(0); }, function () { it.frame(0); it.say(""); });
    if (!till.busy()) it.frame(0);
    City.held(it.key, function () {
      var line = "";
      City.sound("pump", { loud: 0.8 });
      ticks = City.sound("reel", { hold: true, rate: 0.35 });
      over = run(function (t) {
        var k = t / sure, now = k < 0.3 ? "Eyes on the till." : k < 0.62 ? "He is counting slowly on purpose." : "Nearly.";
        it.part(k); shake(it.pic, k * 5);
        if (now !== line) it.say(line = now);
        ticks.rate(0.35 + k * 0.9);
        if (k > 0.9) it.frame(1);
        if (k < 1) return;
        done();
        return false;
      });
    }, function () {
      if (!over) return;
      over(); over = null; ticks.stop();
      it.pic.style.transform = ""; it.part(0);
      it.say("You looked away. It's empty now.");
      City.sound("door"); it.frame(3); till.rest(30000);
      knock(it.pic, [{ transform: "translateY(4px)" }, { transform: "none" }], 120);
    });
    function done() {
      over = null; ticks.stop();
      var got = some(2500, 6000, 10);
      it.pic.style.transform = ""; it.part(0); it.frame(2);
      it.say(City.dollars(got) + ", all of it dirty.");
      City.sound("till"); City.earn(got, "the till");
      knock(it.pic, [{ transform: "translate(-7px, 13px) scale(1.05)" }, { transform: "translate(2px, -4px) scale(.99)" }, { transform: "none" }], 260);
      crime(2, 850);
      setTimeout(function () { City.say("Till emptied.", "Now be somewhere else."); }, 1350);
      off(it.key, true);
      setTimeout(function () { till.rest(HOUR); }, 1300);
    }
  })();

  // ---- 2. The cash machine. It has to give way before somebody comes. ----------------------------------------------------

  (function () {
    var word = "Hit it", it = stage(1, "atm", 4, word), force = 0, end = null, horn = null, last = 0, alarm = false, from = 0;
    var box = rests("atm", it, word, function () { it.frame(3); it.part(0); }, function () { it.frame(0); it.say(""); });
    if (!box.busy()) it.frame(0);
    function over(why) {
      if (end) end();
      if (horn) horn.stop();
      end = horn = null; alarm = false; force = 0;
      it.card.classList.remove("alarm"); it.part(0);
      if (why) { it.say(why); box.rest(30000); it.frame(1); }
    }
    function hit() {
      if (isOff(it.key)) return;
      if (!end) {
        from = performance.now(); last = 0;
        end = run(function (t) {
          force = Math.max(0, force - (t - last) * 0.16); last = t;
          it.part(force);
          if (!alarm && t > 3) { alarm = true; it.card.classList.add("alarm"); it.say("That was the alarm. Hurry."); horn = City.sound("alarm", { hold: true, loud: 0.8 }); crime(2, 0); }
          if (t > 10) { over("They are quicker than you."); return false; }
        });
        it.say("It doesn't want to.");
      }
      force += 0.085;
      City.sound("punch", { rate: 0.9 + force * 0.25 });
      it.frame(force > 0.66 ? 2 : force > 0.3 ? 1 : 0);
      knock(it.pic, [{ transform: "translateX(" + (Math.random() > 0.5 ? 7 : -7) + "px) rotate(" + (Math.random() - 0.5) * 2.4 + "deg)" }, { transform: "none" }], 90);
      if (force < 1) return;
      // The quicker, the more of it is still there.
      var got = Math.round((30000 - Math.min(1, (performance.now() - from) / 9000) * 18000 - Math.random() * 1800) / 20) * 20, quiet = !alarm;
      over("");
      it.frame(3); it.say(City.dollars(got) + ". It said thank you.");
      City.sound("crash", { loud: 0.7 }); City.earn(got, "the cash machine");
      knock(it.pic, [{ transform: "translateY(12px) scale(1.04)" }, { transform: "translateY(-3px)" }, { transform: "none" }], 240);
      if (quiet) crime(2, 750);
      off(it.key, true);
      setTimeout(function () { box.rest(HOUR); }, 1400);
    }
    var hand = 0;
    // With a thumb the first blow is a whole tap: whoever only scrolls past hasn't robbed anything.
    it.key.addEventListener("pointerdown", function (e) { if (!e.button && (end || e.pointerType !== "touch")) { hand = Date.now(); hit(); } });
    it.key.addEventListener("click", function () { if (Date.now() - hand > 700) hit(); });
    it.key.setAttribute("data-quiet", "");
  })();

  // ---- 3. The bank: a code of four numbers, a minute, and a door. ---------------------------------------------------------

  (function () {
    var word = "Crack the keypad", card = cards[2], key = el("button", "key key-hot", card.querySelector("div"), word), it = { key: key };
    key.type = "button";
    var bank = rests("bank", it, word, function () {}, function () {}), box = null, all = {};
    if (!window.HTMLDialogElement) { key.remove(); return; }

    function build() {
      box = el("dialog", "vault", document.body);
      box.setAttribute("aria-label", "The keypad of the vault");
      var door = el("div", "vault-in", box);
      door.setAttribute("aria-hidden", "true");
      all.photo = el("img", "vault-photo", door); all.photo.src = "img/shot-bank-vault-1920.webp"; all.photo.alt = "";
      all.slab = el("div", "vault-slab", door); all.wheel = el("i", "vault-wheel", all.slab);
      var pad = all.pad = el("div", "pad", box);
      el("p", "pad-tells", pad, "Four different numbers. Full: right place. Frame: in the code, but elsewhere.");
      all.time = el("div", "play-bar", pad);
      all.rows = el("ol", "pad-rows", pad);
      all.says = el("p", "pad-says", pad);
      all.says.setAttribute("role", "status");
      var keys = el("div", "pad-keys", pad);
      [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (n) { var b = el("button", "key", keys, String(n)); b.type = "button"; b.addEventListener("click", function () { type(n); }); });
      var back = el("button", "key", keys, "Undo"); back.type = "button"; back.dataset.sound = "back"; back.addEventListener("click", undo);
      all.walk = el("button", "key pad-walk", keys, "Walk away"); all.walk.type = "button"; all.walk.dataset.sound = "back"; all.walk.addEventListener("click", function () { box.close(); });
      all.end = el("div", "vault-end", box);
      all.sum = el("p", "", all.end); all.run = el("button", "key key-hot", all.end, "Run"); all.run.type = "button";
      all.run.addEventListener("click", function () { box.close(); });
      box.addEventListener("keydown", function (e) {
        if (/^[1-9]$/.test(e.key)) { City.sound("press"); type(Number(e.key)); }
        if (e.key === "Backspace") { e.preventDefault(); City.sound("back"); undo(); }
      });
      box.addEventListener("close", closed);
    }

    var code, tries, now, loud, stop, busy, sum, siren;
    function start() {
      if (bank.busy()) return;
      if (!box) build();
      var nine = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      code = []; while (code.length < 4) code.push(nine.splice(Math.floor(Math.random() * nine.length), 1)[0]);
      tries = 0; now = []; loud = busy = false; sum = 0;
      box.className = "vault"; all.rows.textContent = ""; all.pad.inert = false; all.end.inert = true;
      for (var i = 0; i < 6; i++) { var row = el("li", i > 3 ? "late" : "", all.rows); for (var j = 0; j < 4; j++) el("i", "", row); }
      all.says.textContent = "After the fourth try the alarm goes.";
      [all.slab, all.wheel].forEach(function (n) { n.getAnimations().forEach(function (a) { a.cancel(); }); });
      box.showModal();
      all.time.style.setProperty("--k", 1);
      stop = run(function (t) {
        if (busy && sum) return false;
        all.time.style.setProperty("--k", Math.ceil((60 - t) / 3) / 20);
        if (t > 40 && !loud) ring();
        if (t > 60) { lost("Too slow."); return false; }
      });
    }
    function ring() { loud = true; box.classList.add("alarm"); siren = City.sound("alarm", { hold: true, loud: 0.7 }); }
    function show() { [].forEach.call(all.rows.children[tries].children, function (cell, i) { cell.textContent = now[i] || ""; }); }
    function undo() { if (!busy && now.length) { now.pop(); show(); } }
    function type(n) {
      if (busy || now.length > 3) return;
      now.push(n); show();
      if (now.length === 4) check();
    }
    function check() {
      busy = true;
      var row = all.rows.children[tries], left = code.slice(), marks = now.map(function (n, i) { if (n === code[i]) { left[i] = 0; return "right"; } return ""; });
      now.forEach(function (n, i) { var at = left.indexOf(n); if (!marks[i] && at > -1) { left[at] = 0; marks[i] = "near"; } });
      var right = marks.filter(function (m) { return m === "right"; }).length, near = marks.filter(function (m) { return m === "near"; }).length;
      marks.forEach(function (m, i) { setTimeout(function () { row.children[i].className = m || "no"; City.sound(m === "right" ? "lock" : "point", { long: 0.12, loud: m === "right" ? 0.8 : 1 }); }, City.calm ? 0 : 90 + i * 115); });
      setTimeout(function () {
        if (right === 4) return won();
        all.says.textContent = right + " in the right place, " + near + " elsewhere.";
        tries++; now = [];
        if (tries === 4 && !loud) { ring(); all.says.textContent += " And that is the alarm."; }
        if (tries === 6) return lost("Locked.");
        busy = false;
      }, City.calm ? 60 : 640);
    }
    function lost(why) {
      stop(); busy = true; sum = -1;
      box.classList.add("shut"); City.sound("slam");
      all.says.textContent = why + " The code was " + code.join(" ") + ".";
      all.walk.focus({ preventScroll: true });
    }
    function won() {
      stop();
      sum = some(420000, 940000, 1000);
      if (siren) siren.stop();
      all.pad.inert = true; all.end.inert = false;
      box.classList.add("open");
      all.sum.textContent = City.dollars(sum) + ", in bags.";
      City.sound("lock");
      var calm = City.calm, wheel = City.sound("reel", { hold: true, rate: 0.7 });
      all.wheel.animate([{ transform: "rotate(0)" }, { transform: "rotate(560deg)" }, { transform: "rotate(540deg)" }], { duration: calm ? 0 : 950, delay: calm ? 0 : 200, easing: "cubic-bezier(.5,0,.25,1)", fill: "forwards" }).onfinish = function () {
        wheel.stop(); City.sound("slam");
        all.slab.animate([{ transform: "none" }, { transform: "rotateY(-4deg)", offset: 0.12, easing: "cubic-bezier(.6,0,.2,1)" }, { transform: "rotateY(-101deg)" }], { duration: calm ? 0 : 1150, fill: "forwards" }).onfinish = function () {
          City.sound("door"); box.classList.add("there"); all.run.focus({ preventScroll: true });
        };
      };
    }
    function closed() {
      stop();
      if (siren) siren.stop();
      siren = null;
      if (!sum && !tries) return;           // looked at it and left: no crime yet
      if (sum > 0) {
        var took = sum;
        City.earn(sum, "the bank");
        crime(loud ? 5 : 4, 900);
        setTimeout(function () { City.say("Be somewhere else.", City.dollars(took) + " of it is yours now."); }, 1700);
        bank.rest(HOUR);
      } else { crime(loud ? 5 : 4, 200); bank.rest(60000); }
      sum = 0;
    }
    key.addEventListener("click", start);
  })();

  // ---- 4. The police. Lights out, and hold your breath. ----------------------------------------------------------------------

  (function () {
    var it = stage(3, "", 0, "Hide"), was = 0;
    var eyes = el("span", "eyes", it.box); el("i", "", eyes); el("i", "", eyes);
    function look() {
      it.card.classList.toggle("hunted", City.stars > 0);
      if (!City.stars && it.box.classList.contains("dark")) { it.box.classList.remove("dark"); it.say("Gone. Walk, don't run."); }
      else if (City.stars && !it.box.classList.contains("dark")) it.say("They are looking for you.");
      else if (!City.stars && !was) it.say("");
      was = City.stars;
    }
    City.held(it.key, function () {
      if (!City.stars) { it.say("Nobody is looking for you. Enjoy it."); return; }
      it.box.classList.add("dark"); it.say(""); City.sound("door"); City.sound("siren", { after: 0.5, loud: 0.8 }); City.hide(true);
    }, function () {
      if (!it.box.classList.contains("dark")) return;
      it.box.classList.remove("dark"); City.hide(false); City.sound("chirp");
      it.say("They saw your shoe.");
    });
    City.on("stars", look); look();
  })();

  // ---- 5. The parcel. It has weight, and it says fragile. ----------------------------------------------------------------------

  (function () {
    var card = cards[4], old = card.querySelector("img"), box = el("div", "play-view way"), says, thing, end, bar;
    el("span", "way-line", box);
    end = el("img", "way-door", box); end.src = "img/item-room.webp"; end.alt = "";
    thing = el("button", "way-thing", box); thing.type = "button"; thing.setAttribute("data-quiet", "");
    says = el("p", "play-says", box, "Drag it to the door. Gently.");
    var play = el("div", "play"); old.replaceWith(play); play.appendChild(box); thing.appendChild(old); old.loading = "eager";
    card.classList.add("plays");
    thing.setAttribute("role", "slider"); thing.setAttribute("aria-label", "The parcel: arrow keys carry it to the door");
    thing.setAttribute("aria-valuemin", 0); thing.setAttribute("aria-valuemax", 100);
    // at: where it is, 0 to 1. to: where the hand is. It hangs behind, and leans.
    var at = 0, to = 0, speed = 0, tilt = 0, going = null, hand = null, since = 0, rest = City.notes.parcel || 0;
    function wide() { return box.clientWidth - thing.offsetWidth - end.offsetWidth * 0.55; }
    function place() {
      thing.style.transform = "translateX(" + at * wide() + "px) rotate(" + tilt + "deg)";
      thing.setAttribute("aria-valuenow", Math.round(at * 100));
    }
    function go() {
      if (going) return;
      var last = 0;
      going = run(function (t) {
        var d = Math.min(0.05, t - last); last = t;
        speed += ((to - at) * 95 - speed * 15) * d;
        at = Math.max(0, Math.min(1, at + speed * d));
        tilt += (speed * 17 - tilt) * Math.min(1, d * 14);
        place();
        if (hand !== null && speed > 1.55) return fall();
        if (at > 0.985 && to > 0.9) return there();
        if (hand === null && Math.abs(speed) < 0.004 && Math.abs(to - at) < 0.002) { going = null; return false; }
      });
    }
    function fall() {
      going = null; hand = null; to = 0; speed = 0;
      City.sound("punch"); says.textContent = "It says fragile. On all six sides.";
      var from = at; at = 0; tilt = 0;
      if (City.calm) { place(); return false; }
      var px = from * wide();
      thing.animate([{ transform: "translateX(" + px + "px) rotate(9deg)" }, { transform: "translate(" + (px + 26) + "px, 34px) rotate(74deg)", offset: 0.22, easing: "cubic-bezier(.3,0,.2,1)" }, { transform: "translate(" + (px + 34) + "px, 30px) rotate(90deg)", offset: 0.34 }, { transform: "translate(" + (px + 34) + "px, 30px) rotate(90deg)", offset: 0.6, easing: "cubic-bezier(.5,0,.2,1)" }, { transform: "none" }], 1050).onfinish = place;
      return false;
    }
    function there() {
      going = null; hand = null; at = to = 0; tilt = 0;
      var long = (performance.now() - since) / 1000, late = long > 9, got = Date.now() < rest ? 0 : late ? some(108, 170, 1) : some(300 - long * 18, 380 - long * 8, 1);
      City.sound("door");
      box.classList.add("in");
      if (got) { City.earn(got, "a parcel"); City.notes.parcel = rest = Date.now() + HOUR; City.save(); }
      says.textContent = got ? City.dollars(got) + (late ? ". Late, so half." : ". They said thank you.") : "Thank you. The next one that pays comes in " + clock(rest - Date.now()) + ".";
      setTimeout(function () { box.classList.remove("in"); place(); if (!City.calm) thing.animate([{ transform: "translateY(-120px)" }, { transform: "translateY(5px)", offset: 0.8 }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.6,0,.9,.6)" }); }, 1300);
      return false;
    }
    function begin() { if (at < 0.02) { since = performance.now(); says.textContent = "Somebody is waiting for this."; } }
    thing.addEventListener("pointerdown", function (e) {
      if (e.button || box.classList.contains("in")) return;
      begin(); City.sound("press");
      hand = e.clientX - at * wide(); thing.setPointerCapture(e.pointerId);
    });
    thing.addEventListener("pointermove", function (e) { if (hand === null) return; to = Math.max(0, Math.min(1, (e.clientX - hand) / wide())); go(); });
    ["pointerup", "pointercancel"].forEach(function (what) { thing.addEventListener(what, function () { hand = null; if (at < 0.985) { to = at; go(); } }); });
    thing.addEventListener("keydown", function (e) {
      var by = { ArrowRight: 0.09, ArrowUp: 0.09, ArrowLeft: -0.09, ArrowDown: -0.09 }[e.key];
      if (!by) return;
      e.preventDefault();
      if (box.classList.contains("in")) return;
      begin();
      to = Math.max(0, Math.min(1, to + by));
      if (City.calm) { at = to; place(); if (at > 0.985) there(); } else go();
    });
    thing.addEventListener("dragstart", function (e) { e.preventDefault(); });
  })();
})();
