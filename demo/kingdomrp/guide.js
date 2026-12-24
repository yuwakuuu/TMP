// The city guide. Which part is shown is decided by the address and guide.css; this says so to everybody else (the doors,
// the title), makes the strip of passes easy to push, takes the sheet off a season that has begun, and lets the brands call.
(function () {
  "use strict";
  var KRP = window.KRP, el = KRP.el;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var title = document.title;
  var doors = Array.prototype.slice.call(document.querySelectorAll(".street a"));

  // ---- The doors
  // The address can also be that of a thing behind a door: #fishing is behind #work.
  function part() {
    var to = location.hash.length > 1 && document.getElementById(location.hash.slice(1)), room = to && to.closest(".part");
    return doors.filter(function (a) { return room && a.hash === "#" + room.id; })[0];
  }
  function centre() {      // on a phone the strip of doors is wider than the screen
    var now = part(), strip = document.querySelector(".street");
    if (now) strip.scrollLeft += now.getBoundingClientRect().left - (strip.clientWidth - now.offsetWidth) / 2;
  }
  function open() {
    var now = part(), to = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    doors.forEach(function (a) { if (a === now) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    document.title = now ? document.querySelector(now.hash + " h2").textContent + ": KingdomRP Legacy" : title;
    centre();
    if (to && to.matches(".know > *")) fold(to, true);
  }

  // ---- What one looks up: on a phone each answer opens when its word is pressed
  function fold(one, on) { var b = one.querySelector("button"); one.classList.toggle("open", on); if (b) b.setAttribute("aria-expanded", on); }
  if (window.matchMedia("(max-width: 599px)").matches) document.querySelectorAll(".know").forEach(function (list) {
    list.classList.add("folds");
    list.querySelectorAll(":scope > div").forEach(function (one) {
      var dt = one.querySelector("dt"), b = el("button", { type: "button" }, el("span"));
      b.firstChild.append.apply(b.firstChild, Array.prototype.slice.call(dt.childNodes));
      dt.append(b);
      fold(one, false);
      b.addEventListener("click", function () { fold(one, !one.classList.contains("open")); });
    });
  });
  open();
  window.addEventListener("hashchange", open);
  window.addEventListener("load", centre);      // only now is the strip as wide as it will be

  // ---- The strip of passes
  var strip = document.querySelector("[data-passes]"), pick = document.querySelector("[data-pass-pick]");
  var LEVELS = [1, 5, 10, 20, 50, 100];
  var passes = [], tabs = [];
  function at(p) { return p.offsetLeft; }   // the strip is what they are placed in
  function line() {
    passes = Array.prototype.slice.call(strip.children);
    tabs = passes.map(function (p) {
      var b = el("button", { type: "button", text: p.querySelector("h3").textContent });
      b.style.setProperty("--p", p.style.getPropertyValue("--p"));
      b.addEventListener("click", function () { strip.scrollTo({ left: at(p), behavior: calm.matches ? "auto" : "smooth" }); });
      return b;
    });
    pick.replaceChildren.apply(pick, tabs);
    pick.hidden = tabs.length < 2;
    mark();
  }
  function mark() {
    var x = strip.scrollLeft + strip.clientWidth * .35, last = 0;
    passes.forEach(function (p, i) { if (at(p) <= x) last = i; });
    tabs.forEach(function (b, i) { b.setAttribute("aria-pressed", i === last); });
  }
  strip.addEventListener("scroll", mark, { passive: true });

  // A season that has begun: the service tells its pass now, the sheet comes off and it joins the strip.
  function words(parts) {
    var span = el("span");
    parts.forEach(function (part, i) { span.append(i % 2 ? el("b", { text: part }) : part); });
    return span;
  }
  function unveil(one) {
    var id = "pass-" + one.season, when = el("p", { "class": "when", text: "Season " + one.season + " " }), champ = el("p", { "class": "champ", text: "The champion's title: " });
    if (document.getElementById(id)) return;
    when.append(el("span", { text: one.when }));
    champ.append(el("b", { text: one.champion }));
    var head = el("tr", {}, el("td")), body = el("tbody");
    LEVELS.forEach(function (level) { head.append(el("th", { scope: "col", text: "Level " + level })); });
    one.rows.forEach(function (row) {
      var tr = el("tr", { "class": row[0] === "Supporters" ? "member" : row[0].toLowerCase() }, el("th", { scope: "row" }, el("span", { text: row[0] })));
      row[1].forEach(function (cell) {
        tr.append(cell ? el("td", {}, el("i", { "class": "i-" + cell[0], "aria-hidden": "true" }), el("b", { text: cell[1] }), words(cell[2]))
          : el("td", { "class": "none" }, el("span", { text: "Every fifth level" })));
      });
      body.append(tr);
    });
    var pass = el("article", { "class": "pass", "aria-labelledby": id },
      el("div", { "class": "pass-top" }, when, el("h3", { id: id, text: one.name }), el("p", { "class": "pass-line", text: one.line }), el("p", { text: one.opening }), champ),
      el("table", {}, el("caption", { "class": "hide", text: one.name + ": six of its 100 levels" }), el("thead", {}, head), body));
    pass.style.setProperty("--p", one.colours[0]);
    pass.style.setProperty("--q", one.colours[1]);
    strip.append(pass);
    var sheet = document.querySelector('.sheets [data-season="' + one.season + '"]');
    if (sheet) sheet.remove();
    document.querySelector("[data-sheets]").hidden = !document.querySelector(".sheets li");
  }
  line();
  KRP.ask("/api/passes").then(function (said) { (said.passes || []).forEach(unveil); line(); });

  // With a mouse one takes hold of it. A finger can do that anyway.
  strip.classList.add("grab");
  var from = null;
  strip.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse" || e.button || e.offsetY > strip.clientHeight) return;   // the scroll bar is below
    from = { x: e.clientX, left: strip.scrollLeft };
  });
  window.addEventListener("pointermove", function (e) {
    if (!from) return;
    if (Math.abs(e.clientX - from.x) > 4) strip.classList.add("pulled");
    if (strip.classList.contains("pulled")) strip.scrollLeft = from.left - (e.clientX - from.x);
  });
  ["pointerup", "pointercancel", "blur"].forEach(function (end) {
    window.addEventListener(end, function () { from = null; strip.classList.remove("pulled"); });
  });

  // ---- The brands, as in the server's sponsors/src/main/resources/brands.yml:
  // name, tag, followers, clean or dirty, what they say, what they want, days, on signing, for the work, when all is done, what you say
  var BRANDS = [
    ["The Long Noodle", "NOODLE", 0, "clean", "Do a day's work first. Then tell everybody where you ate.", "Do all your daily quests on 3 days", 4, 300, 1200, 800, "The Long Noodle. It's one noodle. It's very long."],
    ["Gil-Cola", "GIL-COLA", 0, "clean", "We need a winner. Or somebody who looks thirsty.", "Win 3 street races and win 3 league fights", 4, 300, 1200, 900, "Gil-Cola. The bubbles are mostly on purpose."],
    ["Swift Soles", "SWIFT SOLES", 0, "clean", "We saw you run. Nobody else did. That's what we pay for.", "Lose the police 3 times, with four stars or more", 5, 300, 1350, 900, "Swift Soles. For people who are just leaving."],
    ["Doug's Boots", "DOUG'S", 250, "clean", "Big feet wanted. One is enough.", "Bring in a legendary animal and do all your daily quests on 2 days", 7, 300, 1400, 700, "Doug's Boots. Sold singly since the blizzard."],
    ["Rhea's Rubber", "RHEA'S", 500, "dirty", "Win on my tyres. Leave some of them on the road.", "Win 6 street races", 4, 400, 1800, 800, "Rhea's Rubber. Every street remembers us."],
    ["Jitters Coffee", "JITTERS", 750, "clean", "You look busy. Would you like to look busier?", "Do all your daily quests on 4 days and come first in a server event", 6, 500, 2600, 1200, "Jitters Coffee. Sleep is for other cities."],
    ["Dom's Storage", "DOM'S", 1000, "dirty", "You have things. I have a lock. We never met.", "Pull off 3 heists", 5, 500, 2400, 1500, "Dom's Storage. Dom wasn't here, and neither were your things."],
    ["Knuckle & Sons", "KNUCKLE", 1500, "clean", "Gloves for the league. My sons tried them out on each other.", "Win 8 league fights", 5, 700, 2000, 1200, "Knuckle & Sons. Made by hand, for hands."],
    ["Weston Motors", "WESTON", 3000, "clean", "Wes Weston here. Win, smile, and lean on something shiny.", "Win 10 street races", 6, 900, 3000, 1000, "Weston Motors. Mostly straight ahead."],
    ["Trickz' Outfitters", "TRICKZ'", 4000, "clean", "If it has a name, bring it down. The coat's on me.", "Bring in 3 legendary animals", 7, 1200, 3300, 2500, "Trickz' Outfitters. The bear wore it first."],
    ["Loophole & Loophole", "LOOPHOLE", 6000, "dirty", "Get away first, call your lawyer second. That order.", "Lose the police 5 times, with four stars or more", 6, 1200, 3000, 2000, "Loophole & Loophole. You weren't there, and we can prove it."],
    ["The Night Club", "NIGHT CLUB", 8000, "clean", "We need somebody a whole room turns round for.", "Come first in a server event and win 5 league fights", 6, 1200, 3000, 2000, "The Night Club. Open until somebody complains."],
    ["Wampus Batteries", "WAMPUS", 12000, "clean", "They hold a charge. Stand back, and smile.", "Do all your daily quests on 3 days, win 5 street races and come first in a server event", 7, 1500, 4500, 3000, "Wampus Batteries. They keep going. So does the humming."],
    ["Angel's Imports", "ANGEL'S", 16000, "dirty", "You carry, I pay, nobody asks.", "Pull off 4 heists and lose the police 3 times, with four stars or more", 7, 2500, 6500, 3500, "Angel's Imports. It fell off a boat. Ask Andrew."],
    ["The Bank of Shane", "BANK OF SHANE", 25000, "clean", "I used to own this city. Make me look like I still do.", "Reach prestige in a job and come first in 2 server events", 14, 2500, 6000, 5000, "The Bank of Shane. Your money is safe with me. Very safe."],
    ["The Tourist Board", "GILBERTIA", 40000, "clean", "People need a reason to come here. You'll do.", "Win 5 street races, win 5 league fights, bring in a legendary animal and come first in a server event", 10, 3000, 5200, 4000, "Gilbertia. People come for a day and never leave."]
  ];
  var phone = document.querySelector("[data-offer]"), fans = document.getElementById("fans");
  function set(name, text) { phone.querySelector('[data-o="' + name + '"]').textContent = text; }
  function cash(n) { return "$" + n.toLocaleString("en-US"); }
  function call(i) {
    var b = BRANDS[i], followers = b[2].toLocaleString("en-US");
    set("when", "New offer"); set("tag", b[1]); set("name", b[0]); set("hello", "“" + b[4] + "”"); set("todo", b[5]); set("days", b[6]);
    set("sign", cash(b[7])); set("each", cash(b[8])); set("bonus", cash(b[9])); set("total", cash(b[7] + b[8] + b[9]));
    set("money", b[3] === "clean" ? "Clean money" : "Dirty cash");
    phone.classList.toggle("dirty", b[3] !== "clean");
    phone.classList.remove("signed");
    sign.disabled = false;
    fans.value = i;
    fans.setAttribute("aria-valuetext", followers + " followers, " + b[0] + " calls");
    document.querySelector("[data-fans-now]").textContent = followers;
  }
  var sign = phone.querySelector("[data-sign]");
  fans.max = BRANDS.length - 1;
  fans.addEventListener("input", function () { call(+fans.value); });
  phone.querySelector("[data-pass-on]").addEventListener("click", function () { call((+fans.value + 1) % BRANDS.length); });
  sign.addEventListener("click", function () {
    set("when", "Signed");
    set("hello", "Now say it: “" + BRANDS[+fans.value][10] + "”");
    phone.classList.add("signed");
    sign.disabled = true;
  });
  call(0);
  phone.querySelector("[data-offer-keys]").hidden = false;
  document.querySelector("[data-fans]").hidden = false;
})();
