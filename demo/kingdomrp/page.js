// What the pages do. Nothing here needs changing when an address does: that is site.js.
(function () {
  "use strict";
  var site = window.SITE || {};
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.documentElement.classList.add("js");

  function each(selector, fn) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), fn);
  }
  function value(name) {
    var v = site[name];
    return v === undefined || v === null ? "" : String(v).trim();
  }

  // Links: only a real https link or a mail address ever becomes one.
  function link(name) {
    var v = value(name);
    if (name === "mail") return /^[^\s@<>"]+@[^\s@<>"]+$/.test(v) ? "mailto:" + v : "";
    return /^https:\/\/[^\s"<>]+$/.test(v) ? v : "";
  }

  each("[data-link]", function (el) {
    var to = link(el.dataset.link);
    if (!to) return;
    el.href = to;
    if (el.dataset.link === "mail") el.textContent = value("mail");
  });

  // data-if="discord mail": shown when at least one of them is set. data-unless is the other way round.
  function any(names) {
    return names.split(" ").some(function (name) { return link(name) !== ""; });
  }
  each("[data-if]", function (el) { el.hidden = !any(el.dataset.if); });
  each("[data-unless]", function (el) { el.hidden = any(el.dataset.unless); });

  // The number plates with the addresses. Empty: the plate keeps the sentence it has in the HTML.
  each("[data-plate]", function (el) {
    var v = value(el.dataset.plate);
    if (!v) return;
    el.hidden = false;
    // A long address may break after a dot, not in the middle of a word.
    var text = el.querySelector(".plate-text");
    text.textContent = "";
    v.split(".").forEach(function (part, i) { if (i) text.append(".", document.createElement("wbr")); text.append(part); });
    el.classList.add("filled");
    var button = el.querySelector("button");
    button.hidden = false;
    button.addEventListener("click", function () { copy(v, button, text); });
  });

  window.copyText = copy;               // the greeting (holiday.js) copies its code the same way
  function copy(text, button, shown, then) {
    function done(ok) {
      if (then) then(ok);
      // A browser that won't let us copy at least gets the address marked, ready for Ctrl+C.
      if (!ok) window.getSelection().selectAllChildren(shown);
      else button.dispatchEvent(new CustomEvent("copied", { bubbles: true }));
      button.textContent = ok ? "Copied" : "Marked";
      setTimeout(function () { button.textContent = "Copy"; }, 2500);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(oldCopy(text)); });
    } else {
      done(oldCopy(text));
    }
  }
  // For pages opened from a folder or without https, where the clipboard is out of reach.
  function oldCopy(text) {
    var box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.appendChild(box);
    var had = document.activeElement;
    box.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    box.remove();
    if (had && had.focus) had.focus();
    return ok;
  }

  // The countdown: large on the start page, small in the head of every page. Gone once the hour is there.
  var opening = document.getElementById("opening"), brief = document.querySelector("[data-clock]");
  var opens = Date.parse(value("opens"));
  if (opens > Date.now() && (opening || brief)) {
    var when = new Date(opens), parts = {}, clock = 0;
    if (opening) {
      var day = { weekday: "long", day: "numeric", month: "long" };
      var hour = { hour: "numeric", minute: "2-digit", hour12: true };
      var told = function (zone, year) {
        var d = Object.assign({ timeZone: zone }, day, year ? { year: "numeric" } : {});
        var h = Object.assign({ timeZone: zone }, hour);
        var time = new Intl.DateTimeFormat("en-US", h).format(when).replace(":00", "").toLowerCase();
        return new Intl.DateTimeFormat("en-GB", d).format(when).replace(",", "") + ", " + time;
      };
      opening.querySelector("[data-opens]").textContent = value("opensSays") || told("America/Phoenix", true) + " in Arizona";
      var here = Intl.DateTimeFormat().resolvedOptions().timeZone;
      var mine = opening.querySelector("[data-opens-here]");
      if (here && told(here) !== told("America/Phoenix")) mine.textContent = "Where you are: " + told(here) + ".";
      else mine.hidden = true;
      each("#opening [data-left]", function (el) { parts[el.dataset.left] = el; });
      opening.hidden = false;
    }
    if (brief) {
      var whole = Math.floor((opens - Date.now()) / 86400000);
      brief.setAttribute("aria-label", "The city opens in " + (whole > 1 ? whole + " days" : whole ? "a day" : "less than a day") + ". How to get in");
      brief.hidden = false;
    }
    var put = function (node, text) { if (node.textContent !== text) node.textContent = text; };
    var tick = function () {
      var left = Math.ceil((opens - Date.now()) / 1000), days = Math.floor(left / 86400);
      if (left <= 0) {
        if (opening) opening.hidden = true;
        if (brief) brief.hidden = true;
        clearInterval(clock);
        return;
      }
      var rest = [two(Math.floor(left / 3600) % 24), two(Math.floor(left / 60) % 60), two(left % 60)];
      if (brief) put(brief, (days ? days + "d " : "") + rest.join(":"));
      if (!opening) return;
      put(parts.days, String(days));
      put(parts.unit, days === 1 ? "day" : "days");
      put(parts.hours, rest[0]); put(parts.minutes, rest[1]); put(parts.seconds, rest[2]);
    };
    var two = function (n) { return n < 10 ? "0" + n : String(n); };
    clock = setInterval(tick, 1000);
    tick();
  }

  // ---- What changes as one reads on: the bar on phones, the police cards, the small map. The score is city.js. ------

  var home = document.body.classList.contains("home"), heat = [].slice.call(document.querySelectorAll(".heat > li")), sam = document.getElementById("sam");
  function read() {
    due = false;
    document.body.classList.toggle("moving", window.scrollY > (home ? window.innerHeight * 0.55 : 8));
    var high = window.innerHeight, row = heat.length && heat[0].getBoundingClientRect().top === heat[heat.length - 1].getBoundingClientRect().top;
    // Side by side the police step into the light one after the other while they come up, below each other each in its turn.
    heat.forEach(function (li, i) {
      if (li.getBoundingClientRect().top < high * (row ? 0.86 - i * 0.09 : 0.78)) li.classList.remove("dark");
    });
    if (radar) whereAmI();
    // Project Sam is no part of the game: the money and the stars step aside there.
    var quiet = sam && sam.getBoundingClientRect();
    document.body.classList.toggle("quiet", !!quiet && quiet.top < window.innerHeight * 0.6 && quiet.bottom > window.innerHeight * 0.2);
  }
  var due = false;
  function soon() { if (!due) { due = true; City.frame(read); } }

  // ---- The city: its streets as they are in the game (blocks, x east and z south). --------------------------------

  var streets = [
    [-295, -290, 295, -290], [-295, -139, 295, -139], [-220, -60, 253, -60], [-220, 63, 253, 63], [-220, 195, 67, 195], [-220, 302, 67, 302],
    [-213, -146, -213, 309], [-60, -146, -60, 309], [0, -297, 0, -53], [60, -146, 60, 309], [156, -146, 156, 73], [246, -146, 246, 73]
  ];
  function flat(s) { return s[1] === s[3]; }
  // The nearest point of any street: where a place's door is, near enough.
  function kerb(p) {
    var best = null, far = Infinity;
    streets.forEach(function (s) {
      var q = [Math.max(s[0], Math.min(s[2], p[0])), Math.max(s[1], Math.min(s[3], p[1]))];
      var d = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
      if (d < far) { far = d; best = q; }
    });
    return best;
  }
  // Every crossing, plus the points asked for, joined along the streets.
  function network(extra) {
    var nodes = [], next = [];
    function node(p) {
      for (var i = 0; i < nodes.length; i++) if (nodes[i][0] === p[0] && nodes[i][1] === p[1]) return i;
      nodes.push(p); next.push([]);
      return nodes.length - 1;
    }
    streets.forEach(function (s) {
      var on = [];
      streets.forEach(function (o) {
        if (flat(s) === flat(o)) return;
        var p = flat(s) ? [o[0], s[1]] : [s[0], o[1]];
        var other = flat(s) ? [o[1], o[3], p[1]] : [o[0], o[2], p[0]];
        var mine = flat(s) ? [s[0], s[2], p[0]] : [s[1], s[3], p[1]];
        if (other[2] >= other[0] && other[2] <= other[1] && mine[2] >= mine[0] && mine[2] <= mine[1]) on.push(p);
      });
      extra.forEach(function (p) {
        if (p[0] >= s[0] && p[0] <= s[2] && p[1] >= s[1] && p[1] <= s[3]) on.push(p);
      });
      on.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      for (var i = 1; i < on.length; i++) {
        var a = node(on[i - 1]), b = node(on[i]);
        if (a !== b) { next[a].push(b); next[b].push(a); }
      }
    });
    return { nodes: nodes, next: next, find: node };
  }
  function apart(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); }
  function way(a, b) {
    a = kerb(a); b = kerb(b);
    var net = network([a, b]), start = net.find(a), end = net.find(b);
    var cost = net.nodes.map(function () { return Infinity; }), back = [], open = [start];
    cost[start] = 0;
    while (open.length) {
      open.sort(function (p, q) { return cost[q] - cost[p]; });
      var at = open.pop();
      if (at === end) break;
      net.next[at].forEach(function (to) {
        var c = cost[at] + apart(net.nodes[at], net.nodes[to]);
        if (c < cost[to]) { cost[to] = c; back[to] = at; open.push(to); }
      });
    }
    var line = [b];
    for (var i = end; i !== start && back[i] !== undefined; i = back[i]) line.unshift(net.nodes[back[i]]);
    return line;
  }
  function long(line) {
    var sum = 0;
    for (var i = 1; i < line.length; i++) sum += apart(line[i - 1], line[i]);
    return sum;
  }
  // The point `far` blocks along a line, and which way it goes there.
  function along(line, far) {
    for (var i = 1; i < line.length; i++) {
      var d = apart(line[i - 1], line[i]);
      if (far <= d && d > 0) {
        var k = far / d, a = line[i - 1], b = line[i];
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])];
      }
      far -= d;
    }
    var end = line[line.length - 1];
    return [end[0], end[1], 0];
  }

  // Somebody is always out: seven cars, two of them the police.
  var town = network([]);
  var cars = [3, 9, 14, 20, 24, 6, 17].map(function (n, i) {
    var at = n % town.nodes.length;
    return { at: at, to: town.next[at][i % town.next[at].length], gone: i * 9, fast: i > 4 ? 26 : 13 + i * 2, police: i > 4 };
  });
  function drive(car, seconds) {
    var a = town.nodes[car.at], b = town.nodes[car.to], d = apart(a, b);
    car.gone += car.fast * seconds;
    if (car.gone >= d) {
      var on = town.next[car.to].filter(function (n) { return n !== car.at; });
      car.gone = 0;
      car.turn = (car.turn || 0) + 1;
      var to = on.length ? on[(car.turn * 7 + car.to) % on.length] : car.at;
      car.at = car.to; car.to = to;
      return drive(car, 0);
    }
    return [a[0] + (b[0] - a[0]) * car.gone / d, a[1] + (b[1] - a[1]) * car.gone / d];
  }

  var css = getComputedStyle(document.documentElement);
  function colour(name) { return css.getPropertyValue("--" + name).trim(); }
  // `put` turns blocks into pixels, `dot` is how many pixels a car is.
  function paint(pen, put, dot, line, me, now) {
    if (line && line.length > 1) {
      [[dot * 1.15, "#000"], [dot * 0.65, colour("lamp")]].forEach(function (one) {
        pen.beginPath();
        line.forEach(function (p, i) { var q = put(p); if (i) pen.lineTo(q[0], q[1]); else pen.moveTo(q[0], q[1]); });
        pen.lineWidth = one[0]; pen.strokeStyle = one[1]; pen.lineJoin = "miter"; pen.lineCap = "square"; pen.stroke();
      });
    }
    cars.forEach(function (car) {
      var q = put(car.spot || town.nodes[car.at]), s = dot * (car.police ? 1.1 : 0.85);
      pen.fillStyle = "#000"; pen.fillRect(q[0] - s / 2 - 2, q[1] - s / 2 - 2, s + 4, s + 4);
      pen.fillStyle = car.police ? (Math.floor(now / 260) % 2 ? colour("red") : colour("blue")) : "#fff";
      pen.fillRect(q[0] - s / 2, q[1] - s / 2, s, s);
    });
    if (me) {
      var m = put(me), r = dot * 1.25;
      pen.save(); pen.translate(m[0], m[1]); pen.rotate(me[2] || 0);
      pen.beginPath(); pen.moveTo(r, 0); pen.lineTo(-r * 0.8, r * 0.85); pen.lineTo(-r * 0.35, 0); pen.lineTo(-r * 0.8, -r * 0.85); pen.closePath();
      pen.lineWidth = dot * 0.6; pen.strokeStyle = "#000"; pen.stroke(); pen.fillStyle = "#fff"; pen.fill(); pen.restore();
    }
  }

  // The big map.
  var view = document.querySelector("[data-map]"), big = null, trip = null, picture = null;
  if (view) {
    picture = view.querySelector("img");
    big = document.createElement("canvas");
    view.appendChild(big);
    var bank = [-79, 3];
    var name = document.querySelector("[data-map-name]"), far = document.querySelector("[data-map-far]");
    each(".places li", function (li) {
      var at = li.dataset.place.split(",").map(Number);
      var button = document.createElement("button");
      button.type = "button";
      while (li.firstChild) button.appendChild(li.firstChild);
      li.appendChild(button);
      li.className = "live";
      function pick() {
        each(".places button", function (b) { b.setAttribute("aria-pressed", String(b === button)); });
        var home = at[0] === bank[0] && at[1] === bank[1];
        var line = way(home ? [0, 0] : bank, at);
        trip = { line: line, long: long(line), since: performance.now() };
        name.textContent = button.querySelector("b").textContent;
        far.textContent = trip.long + " blocks from " + (home ? "the Square" : "the bank");
        if (calm.matches) frame(performance.now());
      }
      button.addEventListener("click", pick);
      if (li.hasAttribute("data-first")) pick();
    });
  }
  function drawBig(now) {
    var ratio = Math.min(2, window.devicePixelRatio || 1), side = Math.round(view.clientWidth * ratio);
    if (!side) return;
    if (big.width !== side) big.width = big.height = side;
    var pen = big.getContext("2d"), k = side / 640;
    pen.clearRect(0, 0, side, side);
    var me = null, line = trip && trip.line;
    if (trip) {
      var gone = (now - trip.since) / 1000 * 95, loop = trip.long + 140;
      me = along(line, calm.matches ? trip.long : Math.min(trip.long, gone % loop));
    }
    paint(pen, function (p) { return [(p[0] + 320) * k, (p[1] + 311) * k]; }, Math.max(8 * ratio, side / 85), line, me, now);
  }

  // The small one in the corner goes where the page goes, and stands still once it is there. Only on wide screens, where there is
  // room, and not at the harbour, which is outside the city.
  var radar = document.querySelector("[data-radar]"), small = radar && radar.querySelector("canvas"), here = null, move = null;
  var spots = [].slice.call(document.querySelectorAll("[data-spot-name]"));
  var sheet = new Image();
  if (radar) radar.hidden = false;
  function whereAmI() {
    var high = window.innerHeight, now = null;
    spots.forEach(function (el) { if (el.getBoundingClientRect().top < high * 0.6) now = el; });
    var onMap = view && view.getBoundingClientRect().top < high * 0.8 && view.getBoundingClientRect().bottom > high * 0.1;
    var end = document.querySelector(".questions");
    radar.classList.toggle("on", !!now && !!now.dataset.spot && !onMap && window.scrollY > high * 0.6 && !(end && end.getBoundingClientRect().top < high * 0.8));
    if (radar.classList.contains("on") && window.innerWidth > 1399 && !sheet.src) sheet.src = "img/map.webp";
    wake();
    if (!now || !now.dataset.spot || now === here) return;
    var to = now.dataset.spot.split(",").map(Number), was = here ? here.dataset.spot.split(",").map(Number) : [0, 63];
    here = now;
    var line = way(was, to);
    move = { line: line, long: long(line), since: performance.now() };
  }
  function drawSmall(now) {
    if (!move || !sheet.complete || !sheet.naturalWidth) return;
    var pen = small.getContext("2d"), w = small.width, k = 1.75;
    var me = along(move.line, calm.matches ? move.long : Math.min(move.long, (now - move.since) / 1000 * Math.max(120, move.long / 2.4)));
    pen.imageSmoothingEnabled = false;
    pen.fillStyle = "#05070a"; pen.fillRect(0, 0, w, w);
    pen.drawImage(sheet, w / 2 - (me[0] + 312) * k, w / 2 - (me[1] + 462) * k, 624 * k, 791 * k);
    paint(pen, function (p) { return [w / 2 + (p[0] - me[0]) * k, w / 2 + (p[1] - me[1]) * k]; }, 15, move.line, me, now);
  }

  var last = 0, running = false;
  function seen(el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; }
  function frame(now) {
    var bigOn = big && seen(view), smallOn = radar && radar.classList.contains("on") && radar.offsetWidth > 0;
    var going = smallOn && move && now - move.since < 4000;
    running = !calm.matches && !document.hidden && !document.body.classList.contains("driving") && (bigOn || going);
    // Thirty pictures a second are plenty for squares.
    if (now - last >= 32 || calm.matches) {
      var gone = Math.min(0.1, (now - last) / 1000);
      last = now;
      cars.forEach(function (car) { car.spot = drive(car, calm.matches ? 0 : gone); });
      if (bigOn) drawBig(now);
      if (smallOn) drawSmall(now);
    }
    if (running) City.frame(frame);
  }
  function wake() { if (!running) { running = true; City.frame(frame); } }
  if (big || radar) {
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    document.addEventListener("visibilitychange", wake);
    sheet.addEventListener("load", wake);
    wake();
  }
  if (heat.length) heat.forEach(function (li) { li.classList.add("dark"); });
  window.addEventListener("scroll", soon, { passive: true });
  window.addEventListener("resize", soon);
  read();

  // What used to stand on the start page lies on pages of its own now. Old links still arrive.
  var MOVED = { jobs: "tills", own: "own", show: "show", night: "night", rule: "power", fishing: "fishing", pier: "pier", first: "first", wall: "wall", today: "today", ko: "ko", passer: "street", street: "street", map: "map", size: "updates.html#size", code: "join.html#sent" };
  function moved(name) {
    var to = MOVED[name] || (/^way-[a-z]+$/.test(name) ? "careers.html#" + name : "");
    return to && to.indexOf(".html") < 0 ? "city.html#" + to : to;
  }

  // A link to a question opens it.
  function answer() {
    var asked = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (!asked && home && moved(location.hash.slice(1))) { location.replace(moved(location.hash.slice(1))); return; }
    if (asked && asked.tagName === "DETAILS") { asked.open = true; asked.scrollIntoView(); }
  }
  window.addEventListener("hashchange", answer);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && a.hash === location.hash) answer();   // the same link a second time changes nothing in the address
  });
  answer();
})();
