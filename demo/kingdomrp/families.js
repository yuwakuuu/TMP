// Run this city: the board of districts one plays on (index.html), and what it gets one, the four things and the ladder of levels (city.html).
// Every number comes from data/turfs.json, which make/turfs.py takes out of the game's settings. Without that file or without
// scripts the section is a map with names and everything lies open.
(function () {
  "use strict";
  var part = document.querySelector('[data-part="families"]'), board = part && part.querySelector("[data-fam-board]");
  if (!part || part.dataset.on) return;
  part.dataset.on = "yes";
  var less = window.matchMedia("(prefers-reduced-motion: reduce)");

  function make(tag, name, into, text) {
    var el = document.createElement(tag);
    if (name) el.className = name;
    if (text !== undefined) el.textContent = text;
    if (into) into.append(el);
    return el;
  }
  function find(what) { return part.querySelector("[data-fam-" + what + "]"); }
  function dollars(n) { return "$" + Math.floor(n).toLocaleString("en-US"); }
  function sound(name, how) { if (window.City && window.City.sound) window.City.sound(name, how); }
  function again(el, name) { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); }
  function few(n) { return ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][n] || String(n); }

  function big(n) { return few(n).replace(/^./, function (c) { return c.toUpperCase(); }); }

  fetch("data/turfs.json").then(function (r) { return r.json(); }).then(function (data) { if (board) play(data); if (find("four")) four(data); if (find("climb")) climb(data); }).catch(function () { /* the map with names stays */ });

  // ---- The game. A second is an hour, and three seconds on a point are its three minutes. ---------------------------------------

  function play(data) {
    var N = data.numbers, DAY = 24, FRIDAY = 0, SUNDAY = 2 * DAY;
    var LEVEL = [3, 10, 18], CLAIM = N["influence.claim-seconds"] / 60, HOURS = ["Friday", "Saturday", "Sunday", "Monday"];
    // The other two are made up for this page.
    var CREW = { you: { tag: "YOU", name: "Your family" }, vlv: { tag: "VLV", name: "Velvet Row" }, qll: { tag: "QLL", name: "The Quills" } };
    var FIRST = { nightlife: "vlv", maple_heights: "vlv", the_yards: "qll", eastside: "qll" };
    function max() { return data.levels[LEVEL[act] - 1][3]; }
    function clockOf(text) { return Number(text.split(":")[0]); }
    var WAR = clockOf(N["war.windows"][0].split(" ")[1]), EARLY = clockOf(N["war.windows"][1].split(" ")[1]), SITS = SUNDAY + clockOf(N["commission.time"]);

    var lands = {}, act, clock, going, bank, theirs, war, hold, plan, over, told, byKeys = false, seen = false, turn = 0, then = 0;

    // ---- What stands on the board

    board.classList.add("live");
    find("how").remove();
    find("short").hidden = false;
    var ring = document.createElementNS("http://www.w3.org/2000/svg", "svg"), end = find("end"), score = find("score");
    ring.setAttribute("viewBox", "0 0 40 40"); ring.setAttribute("aria-hidden", "true"); ring.setAttribute("class", "fam-ring");
    ring.innerHTML = '<circle cx="20" cy="20" r="16"/><circle cx="20" cy="20" r="16"/><circle cx="20" cy="20" r="16" pathLength="100"/>';
    var arc = ring.lastChild;
    var top = make("div", "fam-top", board), money = make("p", "money fam-money", top, "$0"), when = make("p", "fam-clock", top), line = make("p", "fam-line", top);
    var stamp = make("p", "fam-stamp", board), bits = make("div", "fam-bits", board);
    line.setAttribute("role", "status"); stamp.setAttribute("aria-hidden", "true");
    money.setAttribute("aria-label", "In your family's bank");
    board.append(ring);
    var under = make("p", "fam-under", null, "in your family's bank"); money.after(under);

    data.districts.forEach(function (d) {
      var li = board.querySelector('[data-land="' + d.id + '"]'), key = make("button", "up");
      key.type = "button"; key.setAttribute("data-quiet", "");
      key.append(make("i", "tide"), li.querySelector("b"), make("span", "mark"), make("i", "pin"), make("i", "pay", null, "+" + dollars(d.income)));
      if (d.id !== "downtown") { var known = make("i", "known", key); [0, 1, 2, 3].forEach(function () { make("i", "", known); }); }
      li.querySelector(".up").replaceWith(key);
      var css = getComputedStyle(li), x = Number(css.getPropertyValue("--x")), z = Number(css.getPropertyValue("--z")), w = Number(css.getPropertyValue("--w")), deep = Number(css.getPropertyValue("--d"));
      // Two points lie outside the picture; then the ring stands at its edge.
      var px = Math.max(x + 14, Math.min(x + w - 14, d.point[0])), pz = d.point[1];
      key.style.setProperty("--at-x", (px - x) / w * 100 + "%"); key.style.setProperty("--at-z", (pz - z) / deep * 100 + "%");
      lands[d.id] = { id: d.id, name: d.name, pays: d.income, li: li, key: key, tide: key.querySelector(".tide"), mark: key.querySelector(".mark"), at: [px, pz] };
      hands(lands[d.id]);
    });
    var rows = {};
    ["you", "vlv", "qll"].forEach(function (who) {
      var li = make("li", "", score); li.dataset.by = who;
      make("b", "", li, CREW[who].tag); make("span", "", li, CREW[who].name);
      rows[who] = make("i", "", li); rows[who].setAttribute("role", "img");
    });
    score.hidden = false;

    // ---- Small things that happen

    function say(text) { if (line.textContent === text) return; line.textContent = text; again(line, "new"); }
    function shout(text, who) { stamp.textContent = text; stamp.dataset.by = who || "you"; again(stamp, "on"); }
    function shake() { if (!less.matches) again(board, "hit"); }
    function held(who) { return Object.keys(lands).filter(function (id) { return lands[id].by === who; }); }
    function mine() { return held("you").length; }
    function burst(land) {
      if (less.matches) return;
      var box = board.getBoundingClientRect(), on = land.key.getBoundingClientRect(), x = on.left - box.left + on.width / 2, y = on.top - box.top + on.height / 2;
      for (var i = 0; i < 14; i++) {
        var bit = make("i", "", bits), a = i / 14 * Math.PI * 2, far = 0.75 + (i * 7 % 5) / 8, size = 5 + i * 5 % 9;
        bit.dataset.by = land.by;
        bit.style.width = bit.style.height = size + "px";
        var fly = bit.animate([{ transform: "translate(" + x + "px," + y + "px)" }, { transform: "translate(" + (x + Math.cos(a) * on.width * far) + "px," + (y + Math.sin(a) * on.height * far - 24) + "px)", offset: 0.6 },
          { transform: "translate(" + (x + Math.cos(a) * on.width * far * 1.15) + "px," + (y + Math.sin(a) * on.height * far + 26) + "px) scale(0)" }], { duration: 620, easing: "cubic-bezier(.1,.8,.4,1)" });
        fly.onfinish = bit.remove.bind(bit);
      }
    }
    function gone(land, text) {
      var el = make("b", "fam-gone", board, text);
      el.style.left = (land.at[0] + 312) / 624 * 100 + "%"; el.style.top = land.key.getBoundingClientRect().top - board.getBoundingClientRect().top + land.key.offsetHeight * 0.1 + "px";
      setTimeout(function () { el.remove(); }, 1900);
    }
    function heat(land, n) {
      land.heat = Math.max(0, Math.min(100, n));
      var step = Math.round(land.heat / 4) * 4;
      if (step !== land.shown) land.li.style.setProperty("--heat", land.shown = step);
    }
    function label(land) {
      land.key.setAttribute("aria-label", land.name + ", " + (land.id === "downtown" ? "belongs to whoever runs the city" : !land.by ? "free. Hold to take it" : land.by === "you" ? "yours" : "held by " + CREW[land.by].name));
    }
    function counts() {
      Object.keys(rows).forEach(function (who) {
        var n = held(who).length, row = rows[who];
        row.setAttribute("aria-label", n + (n === 1 ? " district" : " districts"));
        row.replaceChildren();
        for (var i = 0; i < Math.max(n, who === "you" ? max() : 0); i++) make("i", i < n ? "full" : "", row);
      });
    }
    function want(ids) { Object.keys(lands).forEach(function (id) { lands[id].li.classList.toggle("want", ids.indexOf(id) > -1); }); }
    function give(land, who) {
      if (who) land.li.dataset.by = who; else delete land.li.dataset.by;
      land.by = who; land.mark.textContent = who ? CREW[who].tag : "";
      land.tide.style.transform = ""; land.li.classList.remove("want", "called");
      label(land); counts();
    }
    function take(land, who) {
      give(land, who); heat(land, land.heat + N["turf.heat.per-capture"]);
      again(land.li, "slam"); shake(); burst(land); sound("stamp"); sound("slam", { after: 0.05 });
    }

    // ---- The course of it. `plan` has what happens at which hour.

    function at(hour, fn) { plan.push([hour, fn]); }
    function days(hour) { return HOURS[Math.floor(hour / DAY)] + " " + Math.floor(hour % DAY) + ":00"; }
    function fresh() {
      act = 0; clock = FRIDAY + 12; going = false; over = false; bank = 0; theirs = { vlv: 90000, qll: 60000 }; war = hold = null; plan = []; told = {};
      Object.keys(lands).forEach(function (id) {
        var land = lands[id];
        land.known = id === "clubs" || id === "main_street" ? 4 : 0; land.shut = 0; land.heat = 0; land.war = null;
        land.li.classList.remove("shut"); heat(land, 0); know(land);
        give(land, FIRST[id] || null);
      });
      stamp.classList.remove("on"); part.classList.remove("fam-won", "fam-lost"); end.hidden = true; show();
      want(["clubs"]);
      say("The Clubs belong to nobody. Press the point and hold it.");
    }
    function grow(to, text) {
      act = to; counts(); shout("Level " + LEVEL[to]); sound("level"); say(text);
      want(free().slice(0, 2).map(function (l) { return l.id; }));
    }
    function free() { return Object.keys(lands).map(function (id) { return lands[id]; }).filter(function (l) { return !l.by && l.id !== "downtown"; }).sort(function (a, b) { return b.known - a.known; }); }
    function first(land) {
      going = true;
      say("Yours. " + (land.name.indexOf("The ") ? land.name + " pays" : land.name + " pay") + " your family " + dollars(land.pays) + " an hour. A second here is an hour there.");
      at(clock + 4, function () { say("A family of level " + LEVEL[0] + " can hold " + few(max()) + ". Yours grows."); });
      at(clock + 6.5, function () {
        clock = FRIDAY + 8;
        grow(1, "Weeks later there are more of you. Now you can hold " + few(data.levels[LEVEL[1] - 1][3]) + ". Take two more.");
        at(FRIDAY + 17.5, function () { call(lands.clubs.by === "you" ? lands.clubs : lands[held("you")[0]], "qll", WAR); });
      });
    }
    function later() {
      clock = DAY + 14; act = 2;
      grow(2, "Months later. " + big(max()) + " districts now. On Sunday at " + N["commission.time"] + " the best week wins the city.");
      at(DAY + 18, function () { attack("vlv", DAY + WAR); });
      at(DAY + 23, function () { grab("vlv"); });
      at(SUNDAY + 5, function () { grab("qll"); });
      at(SUNDAY + 3.5, function () {
        var own = held("you");
        if (own.length === max()) say(big(own.length) + " districts: " + dollars(own.reduce(function (sum, id) { return sum + lands[id].pays; }, 0)) + " an hour, as long as one of you is in the game.");
      });
      at(SUNDAY + 8.5, function () { attack("qll", SUNDAY + EARLY); });
      at(SUNDAY + 18, function () { say("Three hours left. Who holds the most?"); });
      at(SITS, finish);
    }
    // Somebody else helps themselves to what nobody holds.
    function grab(who) {
      var land = free().reverse().filter(function (l) { return !hold || hold.land !== l; })[0];
      if (!land) return;
      take(land, who);
      say(CREW[who].name + " took " + land.name + ". What nobody holds, somebody takes.");
    }
    function attack(who, hour) {
      var own = held("you").map(function (id) { return lands[id]; }).filter(function (l) { return !l.war; }).sort(function (a, b) { return b.pays - a.pays || a.heat - b.heat; });
      var land = who === "vlv" && own.length > 1 ? own[1] : own[0];
      if (land) call(land, who, hour);
    }
    // War is declared: everybody can see on whom and for when.
    function call(land, who, hour) {
      if (!land) return later();
      land.war = { by: who, hour: hour, from: land.by }; land.li.classList.add("called"); land.li.dataset.next = who;
      land.mark.textContent = CREW[who].tag + " " + Math.floor(hour % DAY) + ":00";
      sound("bell");
      say(who === "you" ? "War is declared, for " + days(hour) + ". They know it too." : CREW[who].name + " want " + land.name + ". They declared war, for " + Math.floor(hour % DAY) + ":00.");
      at(hour, function () { begin(land); });
    }
    function begin(land) {
      var w = land.war;
      if (!w || land.by !== w.from) { if (w) { land.war = null; land.li.classList.remove("called"); } return; }
      if (war) { war.next = war.next || []; war.next.push(land); return; }
      if (hold) drop();
      war = { land: land, by: w.by, mine: w.by === "you", far: 0, stood: 0, left: 9 };
      land.li.classList.add("war"); want([land.id]);
      shout("War", w.by); sound("siren", { long: 1.4, loud: 0.5 });
      say(war.mine ? "It is " + Math.floor(clock % DAY) + ":00. Hold their point and push them off it." : "It is " + Math.floor(clock % DAY) + ":00. Hold your point. Whoever stands there longer has it.");
      if (land.finger) down(land); else if (byKeys && board.contains(document.activeElement)) land.key.focus();
    }
    function settle(won) {
      var w = war, land = w.land, first_ = !told.war;
      war = null; told.war = true; land.war = null; land.li.classList.remove("war", "called", "want"); land.tide.style.transform = "";
      if (hold && hold.land === land) drop();
      if (w.mine) {
        if (won) {
          var loot = Math.min(N["war.rewards.spoils-max"], theirs[land.by] * N["war.rewards.spoils-fraction"]), was = land.by;
          theirs[was] -= loot; bank += loot; take(land, "you"); shout("Yours"); sound("cash", { after: 0.3 });
          say(land.name + " changed hands, and a tenth of their bank came along: " + dollars(loot) + ".");
        } else { give(land, land.by); shout("They held", land.by); sound("back"); say("They stood there longer. " + land.name + " stays theirs."); }
      } else if (won) {
        give(land, "you"); again(land.li, "slam"); shake(); burst(land); shout("Held"); sound("stamp");
        say("You stood there longer. It stays yours.");
      } else {
        var lost = Math.min(N["war.rewards.spoils-max"], bank * N["war.rewards.spoils-fraction"]);
        bank -= lost; theirs[w.by] += lost; take(land, w.by); shout("Lost", w.by); gone(land, "-" + dollars(lost)); sound("back", { after: 0.2 });
        say(CREW[w.by].name + " have " + land.name + " now, and a tenth of your bank went along.");
      }
      if (land.by === "you" && (first_ || land.heat + 30 >= N["turf.heat.crackdown-at"])) at(clock + 1.6, function () { raid(land); });
      else heat(land, land.heat + 30);
      if (act === 1) at(clock + (land.by === "you" ? 6 : 4), later);
      (w.next || []).forEach(function (l) { at(clock + 1.5, function () { begin(l); }); });
    }
    // The top of the heat: tape across the street, and nothing comes in.
    function raid(land) {
      if (land.by !== "you") return;
      var hours = N["turf.heat.crackdown-minutes"] / 60, fine = Math.min(N["turf.heat.crackdown-fine-max"], bank * N["turf.heat.crackdown-fine-fraction"]);
      heat(land, 100); land.shut = hours; bank -= fine; land.li.classList.add("shut");
      sound("squelch"); gone(land, "-" + dollars(fine));
      say("That was loud. The police shut " + land.name + " for " + few(hours) + " hours: nothing comes in.");
    }
    function finish() {
      if (war) { at(clock + 0.1, finish); return; }
      over = true; going = false; drop(); want([]);
      var top_ = ["you", "vlv", "qll"].sort(function (a, b) { return held(b).length - held(a).length || (b === "you" ? bank : theirs[b]) - (a === "you" ? bank : theirs[a]); })[0], won = top_ === "you", city = lands.downtown;
      city.by = null; city.li.dataset.by = "gold"; city.mark.textContent = CREW[top_].tag;
      city.key.setAttribute("aria-label", "Downtown, " + CREW[top_].name);
      again(city.li, "slam"); shake(); burst(city); part.classList.add(won ? "fam-won" : "fam-lost");
      shout(won ? "Your city" : CREW[top_].name, won ? "gold" : top_); sound("gold"); sound("crowd", { after: 0.5, loud: 0.5 });
      if (won) { bank += N["commission.tribute.per-day"]; gone(city, "+" + dollars(N["commission.tribute.per-day"])); }
      say(won ? "You held the most. Downtown is yours, your tag turns gold, and the city pays you " + dollars(N["commission.tribute.per-day"]) + " a day."
        : CREW[top_].name + " had the best week, so they run the city. Next Sunday it can be you.");
      end.hidden = false; show();
    }

    // ---- What a finger does

    function no(land, text) { again(land.li, "no"); sound("back"); say(text); }
    // What holding this one does now. Nothing, if there is a reason; then it is said.
    function may(land) {
      if (over) return null;
      if (war && war.land === land) return "war";
      if (war) return no(land, "Not now. They are at " + war.land.name + ".");
      if (land.id === "downtown") return no(land, "Nobody can take Downtown. It goes to the family with the best week.");
      if (land.by === "you") return no(land, land.war ? "It is yours until " + Math.floor(land.war.hour % DAY) + ":00. Be on the point then." : "Already yours. It pays by itself.");
      if (mine() >= max()) return no(land, "A family of level " + LEVEL[act] + " can hold " + few(max()) + ", no more.");
      if (!land.by) return land.known < 4 ? "known" : "claim";
      if (LEVEL[act] < N["unlocks.wars"]) return no(land, CREW[land.by].name + " hold that one. War starts at level " + N["unlocks.wars"] + ". Take a free one.");
      if (land.war) return no(land, "The war is at " + Math.floor(land.war.hour % DAY) + ":00.");
      if (!hour()) return no(land, "Too late for another war this week.");
      if (bank < N["war.declarations.cost"]) return no(land, "To declare war costs " + dollars(N["war.declarations.cost"]) + ". Your bank has " + dollars(bank) + ".");
      return "declare";
    }
    // The next time there is war.
    function hour() { return [WAR, DAY + EARLY, DAY + WAR, SUNDAY + EARLY, SUNDAY + WAR].filter(function (h) { return h > clock + 1; })[0]; }
    function know(land) { [].forEach.call(land.key.querySelectorAll(".known i"), function (i, n) { i.classList.toggle("on", n < Math.floor(land.known)); }); land.li.classList.toggle("strange", land.known < 4); }
    function down(land) {
      var what = may(land);
      if (!what) return;
      hold = { land: land, what: what, far: 0, since: performance.now() };
      ring.style.left = (land.at[0] + 312) / 624 * 100 + "%";
      ring.style.top = land.key.getBoundingClientRect().top - board.getBoundingClientRect().top + land.key.offsetHeight * parseFloat(land.key.style.getPropertyValue("--at-z")) / 100 + "px";
      ring.dataset.by = "you"; ring.classList.add("on"); land.li.classList.add("held"); sound("press");
      if (what === "known") { bump(land); say("Nobody knows you here yet. Be around, do business: that is influence."); }
      else if (what === "claim" && !told.claim) { told.claim = true; say("Three minutes in the game, three seconds here. Don't let go."); }
      wake();
    }
    function bump(land) { land.known = Math.min(4, Math.floor(land.known) + 1); know(land); sound("point"); }
    function drop() {
      if (!hold) return;
      var h = hold; hold = null;
      ring.classList.remove("on"); h.land.li.classList.remove("held");
      if (h.what !== "war") h.land.tide.style.transform = "";
      if (h.what === "claim" && !h.done) say("Too early. Stay on the point until the ring is full.");
    }
    function hands(land) {
      var key = land.key, by = 0;
      function stop() { by = Date.now(); land.finger = false; if (hold && hold.land === land) drop(); }
      key.addEventListener("pointerdown", function (e) { if (e.button) return; by = Date.now(); try { key.setPointerCapture(e.pointerId); } catch (x) { /* let go already */ } byKeys = false; land.finger = true; down(land); });
      ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach(function (what) { key.addEventListener(what, stop); });
      key.addEventListener("keydown", function (e) { if (e.key !== " " && e.key !== "Enter") return; e.preventDefault(); by = Date.now(); if (e.repeat) return; byKeys = land.finger = true; down(land); });
      key.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); stop(); } });
      key.addEventListener("contextmenu", function (e) { e.preventDefault(); });
      // Whose helper can only click: one click takes hold, and it holds by itself until it is done.
      key.addEventListener("click", function () { if (Date.now() - by > 700 && !hold) down(land); });
    }
    // A finger that holds a point doesn't push the page; one that swipes over the board does.
    board.addEventListener("touchmove", function (e) { if (hold && performance.now() - hold.since > 140 && e.cancelable) e.preventDefault(); }, { passive: false });

    // ---- Time

    var shownBank = "", shownWhen = "";
    function show() {
      var b = dollars(bank), w = days(Math.min(clock, SITS));
      if (b !== shownBank) money.textContent = shownBank = b;
      if (w !== shownWhen) when.textContent = shownWhen = w;
    }
    function far(p) { arc.style.strokeDashoffset = 100 - Math.min(1, p) * 100; }
    function step(dt) {
      if (hold) {
        var land = hold.land;
        if (hold.what === "known") {
          hold.far += dt / 0.38;
          if (hold.far >= 1) { hold.far = 0; bump(land); if (land.known >= 4) { hold.what = "claim"; say("Now they know you. Stay on the point."); } }
          far(0);
        } else if (hold.what === "claim" || hold.what === "declare") {
          hold.far += dt / (hold.what === "claim" ? CLAIM : 0.9); far(hold.far);
          if (hold.what === "claim") land.tide.style.transform = "scaleX(" + Math.min(1, hold.far) + ")";
          if (hold.far >= 1) {
            hold.done = true;
            var what = hold.what; drop();
            if (what === "declare") { bank -= N["war.declarations.cost"]; gone(land, "-" + dollars(N["war.declarations.cost"])); call(land, "you", hour()); }
            else {
              take(land, "you"); shout("Yours");
              if (!going) first(land);
              else say(mine() < max() ? land.name + " is yours. " + big(max() - mine()) + " more." : land.name + " is yours. That is all a family of level " + LEVEL[act] + " can hold.");
              want(mine() < max() ? free().slice(0, max() - mine()).map(function (l) { return l.id; }) : []);
            }
          }
        }
      }
      if (war) {
        var on = hold && hold.what === "war", w = war;
        w.left -= dt;
        if (w.mine) { w.far = Math.max(0, w.far + (on ? dt / 2.8 : -dt / 4)); w.stood = w.far; }
        else { w.stood = Math.max(0, w.stood + (on ? dt / 2.8 : -dt / 8)); w.far = Math.max(0, w.far + (on ? -dt / 2.6 : dt / 4.6)); }
        w.land.tide.style.transform = "scaleX(" + Math.min(1, w.far) + ")"; far(w.stood);
        heat(w.land, w.land.heat + dt * 12);
        if (w.mine ? w.far >= 1 : w.stood >= 1) settle(true);
        else if (w.mine ? w.left <= 0 : w.far >= 1) settle(false);
        return;                                   // the clock stands still while they fight
      }
      if (!going) return;
      clock += dt;
      Object.keys(lands).forEach(function (id) {
        var land = lands[id];
        if (land.shut > 0) { land.shut -= dt; if (land.shut <= 0) { land.li.classList.remove("shut"); heat(land, 40); } }
        else if (land.by === "you") bank += land.pays * dt;
        else if (land.by) theirs[land.by] += land.pays * dt;
        if (land.heat && !land.shut) heat(land, land.heat - N["turf.heat.decay-per-hour"] * dt);
        if (land.heat < 0) land.heat = 0;
      });
      if (act === 2 && !told.rich && bank >= N["war.declarations.cost"] && mine() < max() && !hold && clock > SUNDAY + 1 && clock < SUNDAY + 8) { told.rich = true; say("Your bank has " + dollars(N["war.declarations.cost"]) + ". That pays for a war: hold one of theirs."); }
      var due = plan.filter(function (p) { return p[0] <= clock; });
      plan = plan.filter(function (p) { return due.indexOf(p) < 0; });
      due.forEach(function (p) { p[1](); });
    }
    function run(now) {
      turn = 0;
      var dt = then ? Math.min(0.1, (now - then) / 1000) : 0;
      then = now;
      step(dt); show();
      board.classList.toggle("runs", going && !war);
      if (seen && !document.hidden && (going || hold || war)) turn = City.frame(run); else then = 0;
    }
    function wake() { if (!turn && seen && !document.hidden) { then = 0; turn = City.frame(run); } }
    new IntersectionObserver(function (e) {
      seen = e[e.length - 1].isIntersecting;
      document.body.classList.toggle("fam-near", seen); board.classList.toggle("seen", seen);
      if (seen) wake(); else drop();
    }, { threshold: 0.25 }).observe(board);
    document.addEventListener("visibilitychange", function () { drop(); wake(); });

    var more = make("button", "key", end, "Play it again");
    more.type = "button";
    more.addEventListener("click", function () { fresh(); lands.clubs.key.focus({ preventScroll: true }); });
    fresh();
  }

  // ---- Who has the city right now, if the game says so. Never anything else. ----------------------------------------------------

  if (board) Promise.resolve({ok:false}).then(function (r) { return r.ok ? r.json() : null; }).then(function (told) {
    var all = told && told.districts || [], king = all.filter(function (d) { return d.id === "downtown" && d.family; })[0], has = {};
    if (!all.length) return;
    var p = find("now");
    all.forEach(function (d) { if (d.family && d.id !== "downtown") has[d.family] = (has[d.family] || 0) + 1; });
    var first = king ? king.family : Object.keys(has).sort(function (a, b) { return has[b] - has[a]; })[0];
    if (!first) return;
    make("b", "", p, first);
    p.prepend("In the real city, right now: ");
    p.append(king ? " run it" : " hold the most", has[first] ? (king ? ", with " : ": ") + few(has[first]) + (has[first] === 1 ? " district." : " districts.") : ".");
    p.hidden = false;
  }).catch(function () { /* then nobody is named */ });

  // ---- The four things: one open at a time, and three of them do something. -----------------------------------------------------

  function four(data) {
    var list = find("four"), all = [].slice.call(list.children);
    function open(li) { all.forEach(function (l) { l.classList.toggle("open", l === li); l.querySelector("h4 button").setAttribute("aria-expanded", String(l === li)); }); }
    all.forEach(function (li) {
      var h = li.querySelector("h4"), key = make("button");
      key.type = "button"; key.setAttribute("data-sound", "door");
      key.append.apply(key, [].slice.call(h.childNodes)); h.append(key);
      key.addEventListener("click", function () { open(li.classList.contains("open") && !window.matchMedia("(min-width: 900px)").matches ? null : li); });
    });
    list.classList.add("live");
    open(all[0]);

    // Main Street: press a shop and it pays.
    var sum = find("sum"), most = data.numbers["extortion.district-control.majority-fraction"], bonus = data.numbers["extortion.district-control.payout-bonus"];
    var shops = [].map.call(find("shops").children, function (li, i) {
      var key = make("button", "", null, data.shops[i][0]);
      key.type = "button"; key.setAttribute("aria-pressed", "false"); key.setAttribute("data-sound", "till");
      make("i", "", key); li.replaceChildren(key);
      key.addEventListener("click", function () { key.setAttribute("aria-pressed", String(key.getAttribute("aria-pressed") !== "true")); total(); });
      return key;
    });
    function total() {
      var pay = shops.filter(function (k) { return k.getAttribute("aria-pressed") === "true"; }), many = pay.length / shops.length >= most, all = 0;
      shops.forEach(function (k, i) {
        var on = pay.indexOf(k) > -1, n = data.shops[i][1] * (many ? 1 + bonus : 1);
        k.lastChild.textContent = on ? dollars(Math.round(n)) : "Lean on it";
        if (on) all += Math.round(n);
      });
      sum.classList.toggle("most", many);
      sum.replaceChildren(make("b", "money", null, dollars(all)), " an hour, dirty money. ", make("span", "", null, many ? "Most of the street is yours, so each pays a quarter more." : pay.length ? "Get most of the street, and each pays a quarter more." : ""));
    }
    total();

    // The table: whoever one touches says who they are.
    var chairs = find("chairs"), seats = [].slice.call(chairs.children), says = make("p", "four-says");
    says.setAttribute("role", "status");
    seats.forEach(function (li, i) {
      var key = make("button", "", null, li.querySelector("b").textContent), text = li.querySelector("span").textContent;
      key.type = "button"; key.setAttribute("data-sound", "press");
      li.replaceChildren(key);
      key.addEventListener("click", function () { seats.forEach(function (s) { s.firstChild.setAttribute("aria-pressed", String(s === li)); }); says.textContent = text; });
      if (!i) key.click();
    });
    chairs.classList.add("live"); chairs.after(says);
  }

  // ---- The fifty levels: they fill while one scrolls past, and can be pushed by hand. ------------------------------------------

  function climb(data) {
    var box = find("climb"), list = box.querySelector("ol"), names = Object.keys(data.titles).map(Number), now = 0, byHand = false, due = false;
    var stage = make("div", "climb-now"), level = make("p", "climb-level", stage), people = make("div", "climb-people", stage), ground = make("div", "climb-ground", stage), safe = make("p", "climb-bank", stage), bar = make("input", "climb-bar");
    var last = data.levels[data.levels.length - 1];
    bar.type = "range"; bar.min = 1; bar.max = data.levels.length; bar.setAttribute("aria-label", "Family level"); bar.setAttribute("data-quiet", "");
    for (var i = 0; i < last[1]; i++) make("i", "", people);
    for (i = 0; i < last[3]; i++) make("i", "", ground);
    people.style.setProperty("--all", last[1]); ground.style.setProperty("--all", last[3]);
    make("span", "", people); make("span", "", ground);
    var vault = make("b", "money", safe), named = make("b", "", level); make("i", "", level); make("span", "", safe).textContent = "fits in the bank";
    list.replaceWith(stage, bar);
    box.classList.add("live");
    function to(n) {
      if (n === now) return;
      now = n;
      var row = data.levels[n - 1], title = names.filter(function (l) { return l <= n; }).pop();
      named.textContent = "Level " + n; level.lastChild.textContent = data.titles[title];
      [].forEach.call(people.children, function (el, i) { el.classList.toggle("on", i < row[1]); });
      [].forEach.call(ground.children, function (el, i) { el.classList.toggle("on", i < row[3]); });
      people.lastChild.textContent = row[1] + " people"; ground.lastChild.textContent = row[3] ? row[3] + (row[3] === 1 ? " district" : " districts") : "no district yet";
      vault.textContent = dollars(row[2]);
      bar.value = n; bar.style.setProperty("--p", (n - 1) / (data.levels.length - 1) * 100 + "%");
      bar.setAttribute("aria-valuetext", "Level " + n + ", " + data.titles[title] + ": " + people.lastChild.textContent + ", " + ground.lastChild.textContent + ", " + vault.textContent);
    }
    function read() {
      due = false;
      var r = box.getBoundingClientRect(), p = (innerHeight * 0.92 - r.top) / (innerHeight * 0.55);
      if (!byHand && r.bottom > 0 && p > 0) to(Math.max(1, Math.min(data.levels.length, Math.round(1 + p * (data.levels.length - 1)))));
    }
    bar.addEventListener("input", function () { byHand = true; to(Number(bar.value)); });
    window.addEventListener("scroll", function () { if (!due) { due = true; City.frame(read); } }, { passive: true });
    to(1); read();
  }
})();
