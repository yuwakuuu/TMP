// Take it or earn it: which side is lit, one open card on the stage, the steps of each career to press, and the two enterprises
// that run by themselves in the end.
// The page works without it: then every card opens where it stands, with its way up as a list.
(function () {
  "use strict";
  var part = document.querySelector("#lives"), grid = part && part.querySelector("[data-lives]");      // the twelve on careers.html, the two enterprises on the start page
  if (!part) return;
  var wide = window.matchMedia("(min-width: 1000px)"), all = [].slice.call(part.querySelectorAll(".lives-card"));
  var picks = {}, last = {};
  function sideOf(way) { return way.closest(".lives-street") ? "street" : "straight"; }

  function light(side) {
    part.dataset.side = side;
    Object.keys(picks).forEach(function (k) { picks[k].setAttribute("aria-pressed", String(k === side)); });
  }
  function open(way) {
    all.forEach(function (w) { if (w !== way) w.open = false; });
    way.open = true;
    last[sideOf(way)] = way;
    light(sideOf(way));
  }

  // The two keys at the top of the lists
  [].forEach.call(part.querySelectorAll("[data-pick]"), function (h) {
    var side = h.dataset.pick, key = document.createElement("button");
    key.type = "button"; key.textContent = h.textContent; key.setAttribute("data-sound", side === "street" ? "siren" : "till");
    key.addEventListener("click", function () {
      if (wide.matches) open(last[side] || all.filter(function (w) { return sideOf(w) === side; })[0]);
      else light(side);
    });
    h.replaceChildren(key);
    picks[side] = key;
  });

  // The way up: each stop becomes a step
  [].forEach.call(part.querySelectorAll(".lives-rail"), function (rail) {
    var stops = [].slice.call(rail.children), star = document.createElement("li");
    function go(to) {
      rail.style.setProperty("--at", to);
      stops.forEach(function (li, i) {
        li.classList.toggle("on", i === to);
        li.firstChild.setAttribute("aria-expanded", String(i === to));
        li.firstChild.classList.toggle("below", i < to);
      });
      if (rail.onstep) rail.onstep(to);
    }
    rail.go = go;
    stops.forEach(function (li, i) {
      var key = document.createElement("button"), says = document.createElement("div"), name = document.createElement("span"), mark = document.createElement("span");
      name.className = "hide"; name.textContent = li.querySelector("b").textContent;
      mark.textContent = li.dataset.n; mark.setAttribute("aria-hidden", "true");
      says.append.apply(says, [].slice.call(li.children));
      key.type = "button"; key.append(name, mark); key.setAttribute("data-sound", i ? "level" : "press");
      key.style.setProperty("--i", i);
      key.addEventListener("click", function () { go(i); });
      li.replaceChildren(key, says);
    });
    star.className = "lives-star"; star.setAttribute("aria-hidden", "true");
    rail.append(star);
    rail.classList.add("lives-stairs");
    rail.style.setProperty("--n", stops.length);
    go(0);
    rail.addEventListener("keydown", function (e) {
      var by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], at = stops.indexOf(document.activeElement.parentNode), to = stops[at + by];
      if (!by || at < 0) return;
      e.preventDefault();
      if (to) { to.firstChild.focus(); to.firstChild.click(); }
    });
  });

  // The two enterprises. With one's own hands every press pays; from the first people on the money comes by itself, an hour of the game
  // in a second, until they need somebody to look in. Only counts while one looks.
  var firms = [].map.call(part.querySelectorAll("[data-firm]"), function (firm) {
    var rail = firm.querySelector(".lives-rail"), steps = [].slice.call(rail.querySelectorAll("li[data-n]")), at = 0, money = 0, left = 0, shown = "";
    var till = document.createElement("div"), sum = document.createElement("p"), says = document.createElement("p"), clock = document.createElement("i"), keys = document.createElement("p"), hand = document.createElement("button"), next = document.createElement("button");
    till.className = "lives-till"; sum.className = "money"; says.className = "lives-says"; keys.className = "buttons";
    says.setAttribute("role", "status"); clock.setAttribute("aria-hidden", "true");
    hand.type = next.type = "button"; hand.className = "key"; next.className = "key key-hot";
    keys.append(hand, next); till.append(sum, says, clock, keys);
    firm.insertBefore(till, rail);
    function num(key) { return Number(steps[at].dataset[key] || 0); }
    function money_(v) { return "$" + Math.floor(v).toLocaleString("en-US"); }
    function show() {
      var text = money_(money), full = num("lasts");
      if (text !== shown) sum.textContent = shown = text;
      clock.style.transform = "scaleX(" + (full ? left / full : 0) + ")";
    }
    function tell(text) { if (says.textContent !== text) says.textContent = text; }
    function line() {
      if (!num("brings")) return tell("Nothing comes in while you stand still.");
      tell(left > 0 ? "About " + money_(num("brings")) + " a day. A second here is an hour there." : steps[at].dataset.dry);
    }
    rail.onstep = function (to) {
      at = to; left = num("lasts");
      hand.textContent = steps[at].dataset.deed;
      hand.setAttribute("data-sound", steps[at].dataset.deedSound);
      next.textContent = steps[at + 1] ? steps[at + 1].dataset.climb : "Start again";
      next.setAttribute("data-sound", steps[at + 1] ? "level" : "back");
      firm.classList.toggle("runs", num("brings") > 0);
      line(); show();
    };
    hand.addEventListener("click", function () { if (num("brings")) left = num("lasts"); else money += num("pays"); line(); show(); });
    next.addEventListener("click", function () { if (!steps[at + 1]) money = 0; rail.go(steps[at + 1] ? at + 1 : 0); });
    rail.onstep(0);
    return function (hours) {
      if (!num("brings") || left <= 0) return;
      money += Math.min(left, hours) * num("brings") / 24; left = Math.max(0, left - hours);
      if (!left) line();
      show();
    };
  });
  var slow = window.matchMedia("(prefers-reduced-motion: reduce)"), turn = 0, then = 0, floor = part.querySelector(".lives-firms");
  function run(now) {
    if (now - then >= (slow.matches ? 1000 : 60)) {
      var hours = Math.min(1, (now - then) / 1000);
      if (then) firms.forEach(function (f) { f(hours); });
      then = now;
    }
    turn = City.frame(run);
  }
  if (floor) new IntersectionObserver(function (e) {
    City.frame.stop(turn); then = 0;
    if (e[0].isIntersecting) turn = City.frame(run);
  }).observe(floor);

  // The patrol light only turns while somebody looks
  new IntersectionObserver(function (e) { part.classList.toggle("lit", e[0].isIntersecting); }).observe(part);
  if (!grid) return;

  // One card at a time. On the stage there is always one; in the list the open one closes again, and stays where it was pressed.
  all.forEach(function (way) {
    way.firstElementChild.addEventListener("click", function (e) {
      e.preventDefault();
      if (way.open) { if (!wide.matches) way.open = false; return; }
      var was = this.getBoundingClientRect().top;
      open(way);
      if (!wide.matches) window.scrollBy({ top: this.getBoundingClientRect().top - was, behavior: "instant" });
    });
  });

  // The stage is as tall as the longest card, so nothing below it moves when another one opens.
  function measure() {
    if (!wide.matches) return;
    var now = all.filter(function (w) { return w.open; })[0], tall = 0;
    grid.style.setProperty("--tall", "0px");
    all.forEach(function (w) { w.removeAttribute("name"); w.open = true; });
    all.forEach(function (w) { tall = Math.max(tall, w.querySelector(".lives-say").offsetHeight + w.querySelector(".lives-rail").offsetHeight + 40); });
    all.forEach(function (w) { w.open = w === now; });
    grid.style.setProperty("--tall", Math.ceil(tall) + "px");
  }
  function fit() { if (wide.matches && !all.some(function (w) { return w.open; })) open(last[part.dataset.side] || all[part.dataset.side === "street" ? 0 : 6]); measure(); }

  // A link to a card opens it: #fish, #way-deal
  function called() {
    var to = location.hash.length > 1 && document.getElementById(location.hash.slice(1)), way = to && part.contains(to) && (to.closest(".lives-card") || to.querySelector(".lives-card"));
    if (!way || to === part) return;
    open(way);
    (wide.matches ? grid : way).scrollIntoView();
  }

  grid.classList.add("lives-on");
  light("street");
  fit();
  called();
  wide.addEventListener("change", fit);
  window.addEventListener("hashchange", called);
  window.addEventListener("load", called);      // the browser goes to the name in the list on its own; the stage is what one wants
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) called(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  var before = 0;
  window.addEventListener("resize", function () { if (innerWidth !== before) { before = innerWidth; measure(); } });
})();
