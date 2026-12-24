// The way in: the plate that says who may walk in right now, the flag on the first screen, and the door one can knock on.
// What the game says about the door comes from live.js (KRP.gate). When it says nothing, nothing is claimed here.
(function () {
  "use strict";
  var KRP = window.KRP, el = KRP.el, ticking = 0, door = null;
  var knock = document.querySelector("[data-knock]");

  // ---- The plate. ----------------------------------------------------------------------------------------------------------

  var PARTS = [["days", 86400, 1e9], ["hours", 3600, 24], ["min", 60, 60], ["sec", 1, 60]];
  function countdown(until) {
    var digits = {}, clock = el("div", { "class": "clock", role: "timer" });
    PARTS.forEach(function (part) {
      digits[part[0]] = el("b");
      clock.append(el("span", null, digits[part[0]], " " + part[0]));
    });
    function tick() {
      var left = Math.ceil(until - Date.now() / 1000);
      if (left <= 0) return KRP.redraw();           // over: the page goes back to the list by itself
      PARTS.forEach(function (part) {
        var n = Math.floor(left / part[1]) % part[2];
        digits[part[0]].textContent = n < 10 && part[0] !== "days" ? "0" + n : n;
      });
      digits.days.parentNode.hidden = left < 86400;
      digits.days.nextSibling.textContent = left < 172800 ? " day" : " days";
    }
    ticking = setInterval(tick, 1000);
    tick();
    return clock;
  }

  function starts(seconds) { var said = KRP.when(seconds); return said.indexOf(",") < 0 ? "today, " + said : said; }

  function plate(node) {
    var house = door.is === "house", free = door.is === "everybody";
    node.className = "gate gate-" + door.is;
    node.replaceChildren(el("p", { "class": "gate-word", text: house ? "Open house" : free ? "Open" : "Whitelisted" }),
      el("p", { "class": "gate-says", text: house ? "until " + KRP.until(door.until) + ", no application today" : free ? "for everybody, without an application" : door.next ? "Next open house" : "Apply first, it's free." }));
    if (house) node.append(countdown(door.until));
    if (door.next) node.lastChild.append(el("b", { text: starts(door.next) }), el("span", { text: "your time" }));
  }

  var drawn = "";
  KRP.onStatus(function (status) {
    door = KRP.gate(status);
    var house = !!door && door.is === "house", now = JSON.stringify(door) + (door && KRP.when(door.until || door.next || 0));
    if (now === drawn) return;                      // the news comes every half minute, the plate only changes when the door does
    drawn = now;
    clearInterval(ticking);
    KRP.each("[data-gate]", function (node) { node.hidden = !door; if (door) plate(node); });
    KRP.each("[data-house]", function (node) {
      node.hidden = !house;
      if (house && node.dataset.house === "says") node.textContent = "Open house until " + KRP.until(door.until) + ", no application today";
    });
    KRP.each("[data-next-house]", function (node) {
      node.hidden = !house && !(door && door.next);
      if (!node.hidden) node.textContent = house ? "It is on right now, until " + KRP.until(door.until) + "." : "The next one: " + starts(door.next) + ", your time.";
    });
    if (knock) opens(!!door && door.is !== "whitelist");
  });

  // ---- The door. Somebody stands behind it. ----------------------------------------------------------------------------------

  if (!knock) return;
  var says = knock.querySelector(".knock-says"), slot = knock.querySelector(".knock-slot"), frame = knock.querySelector(".knock-frame");
  var button = el("button", { type: "button", "class": "key", text: "Knock" }), times = 0, shut = 0, open = false;
  says.before(button);

  function lines() {
    return ["Who is it?", "Are you on the list?", "Not yet? Two lines about who you want to be, and somebody reads them.", "Put your money away. The list is free."]
      .concat(door && door.next ? "Psst: " + starts(door.next) + ", I leave the door open. You didn't hear that from me." : [], "Wait on the roof if you like. Nice view, and nobody asks questions.", "Your knuckles must hurt by now.");
  }
  function answer() {
    if (open) { location.hash = "address"; return; }
    var all = lines();
    says.textContent = all[times++ % all.length];
    knock.classList.remove("knocked");
    void knock.offsetWidth;                         // so that a second knock shakes it again
    knock.classList.add("knocked", "looks");
    clearTimeout(shut);
    shut = setTimeout(function () { knock.classList.remove("looks"); }, 5000);
  }
  function opens(now) {
    if (now === open) return;
    open = now;
    times = 0;
    knock.classList.toggle("open", open);
    knock.classList.remove("looks", "knocked");
    button.textContent = open ? "Come in" : "Knock";
    says.textContent = open ? "It's open. Mind the step." : "";
  }
  button.addEventListener("click", answer);
  frame.addEventListener("click", answer);          // the mouse may use the door itself, the keyboard has the button
  window.addEventListener("pointermove", function (e) {
    if (!knock.classList.contains("looks")) return;
    var box = slot.getBoundingClientRect(), x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2, far = Math.hypot(x, y) || 1;
    slot.style.setProperty("--x", (x / far).toFixed(2));
    slot.style.setProperty("--y", (y / far).toFixed(2));
  }, { passive: true });

  // Other people's first line, one after the other. All of them are made up.
  var ink = document.querySelector("[data-ink]"), who = 0;
  var PEOPLE = [ink.textContent, "I want to run for Mayor and fix the roads. Mostly the one to my villa.", "Somebody who fishes and sees everything.",
    "Getaway driver. I stop at red lights, nobody expects that.", "Farmer by day. By night I also farm, but other people's safes."];
  var other = el("button", { type: "button", "class": "key", text: "Another one" });
  other.addEventListener("click", function () { ink.textContent = PEOPLE[++who % PEOPLE.length]; });
  ink.after(other);
})();
