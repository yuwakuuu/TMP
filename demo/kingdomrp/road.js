// The road ahead: a street at night that runs through what comes next. What is out stands in the light, what is being built has a lamp and a
// barrier, what is planned lights up when the car comes by, and what is locked has its shutter down. One may rattle at it.
// City.load fetches this file and road.css when somebody comes near <section data-part="road">. The list in the page is what
// service/road.py wrote; /api/road says how it is now. Neither knows anything about what is locked but its hints.
(function () {
  "use strict";
  var City = window.City, KRP = window.KRP, home = document.querySelector('[data-part="road"]'), way = home && home.querySelector(".road-way"), here = document.currentScript.src.replace(/[^/]*$/, "");
  if (!City || !KRP || !way) return;
  var SAYS = { out: "Out", building: "Being built", planned: "Planned", locked: "Locked" };
  // What stands behind a shutter, as boxes in a field of 32 by 18: only the lowest third is ever seen.
  var SHADOWS = { a: [[3, 7, 26, 7], [6, 14, 5, 3], [21, 14, 5, 3]], b: [[14, 8, 4, 6], [14, 14, 1.6, 4], [16.4, 14, 1.6, 4]], c: [[9, 12, 14, 1], [8, 14, 15, 1], [9.5, 16, 14, 2]],
    d: [[3, 6, 3, 12], [9, 8, 3, 10], [14.5, 5, 3, 13], [20, 8, 3, 10], [26, 6, 3, 12]], e: [[4, 2, 5, 16], [23, 2, 5, 16], [12, 15, 8, 3]], f: [[2, 1, 27, 17]] };
  var LOCK = "M4 1h6v1h1v1h1v4h1v8H1V7h1V3h1V2h1zM5 3v4h4V3z";

  function el(tag, name, into, text) { var e = document.createElement(tag); if (name) e.className = name; if (text) e.textContent = text; if (into) into.appendChild(e); return e; }
  function svg(box, d, name) {
    var ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    s.setAttribute("viewBox", box); s.setAttribute("aria-hidden", "true"); s.setAttribute("shape-rendering", "crispEdges"); s.setAttribute("class", name); p.setAttribute("d", d); s.appendChild(p); return s;
  }

  // ---- The things beside the road. ---------------------------------------------------------------------------------------------------------

  var known = City.notes.road = City.notes.road || { seen: [] }, list = null, stops = [], drawn = "";

  function shutter(into, said) {
    var door = el("span", "rd-door", into);
    el("b", "rd-tag", door, said);
    door.appendChild(svg("0 0 14 16", LOCK, "rd-lock"));
    return door;
  }
  function shown(li, one) {
    var frame = el("div", "rd-frame", li), first = one.number !== null && known.seen.indexOf(one.number) >= 0;
    if (one.picture) { var img = el("img", "", frame); img.src = here + "img/" + one.picture; img.alt = ""; img.width = 800; img.height = 450; img.loading = "lazy"; img.decoding = "async"; }
    if (one.state === "building") el("i", "rd-work", frame);
    if (first) { shutter(frame, "").parentNode.classList.add("rd-sheet"); li.dataset.lifts = one.number; }
    words(li, one, one.title);
    if (one.line) el("p", "", li.lastChild, one.line);
    if (one.to) { var a = el("a", "", el("p", "rd-go", li.lastChild), one.says || "Have a look"); a.href = one.to; }
  }
  function words(li, one, title) {
    var say = el("div", "rd-say", li), is;
    el("h3", "", say, title);
    is = el("p", "rd-is", say); el("i", "", is); el("span", "", is, SAYS[one.state]);
    if (one.month) el("span", "rd-month", is, one.month === "?" ? "No month" : one.month);
  }
  function locked(li, one, nth) {
    var box = el("button", "rd-frame rd-box", li), room = el("span", "rd-room", box), again, more = null;
    box.type = "button"; box.setAttribute("data-quiet", "");
    room.appendChild(svg("0 0 32 18", (SHADOWS[one.shadow] || SHADOWS.f).map(function (r) { return "M" + r[0] + " " + r[1] + "h" + r[2] + "v" + r[3] + "h-" + r[2] + "z"; }).join(""), "rd-shadow"));
    shutter(box, one.tag || "");
    var name = one.tag || (one.number === null ? "Locked" : "No. " + one.number);
    if (!one.tag && one.number !== null) el("b", "rd-number", box.querySelector(".rd-door"), String(one.number)).setAttribute("aria-hidden", "true");
    box.setAttribute("aria-label", name + ", locked" + (one.month && one.month !== "?" ? ", " + one.month : "") + ". Rattle at it.");
    words(li, one, name);
    if (one.hint) el("p", "", li.lastChild, one.hint);
    box.addEventListener("click", function () {
      if (again) return;
      again = true; li.classList.add("rd-rattles");
      City.sound("lock", { rate: 0.9 }); City.sound("dice", { rate: 0.7, loud: 0.5, after: 0.07 });
      setTimeout(function () {
        li.classList.remove("rd-rattles"); li.classList.add("rd-lifts"); City.sound("door", { rate: 0.75, loud: 0.8 });
        if (one.hint2 && !more) { more = el("p", "rd-more", li.lastChild, one.hint2); City.read(one.hint2); }
      }, 330);
      setTimeout(function () { li.classList.remove("rd-lifts"); li.classList.add("rd-slams"); City.sound("slam", { rate: 1.1, loud: 0.9, after: 0.09 }); }, 2150);
      setTimeout(function () { li.classList.remove("rd-slams"); again = false; }, 2650);
    });
  }

  function draw(said) {
    var text = JSON.stringify(said);
    if (!said.length || text === drawn) return;
    drawn = text;
    list = document.createElement("ol"); list.className = "rd-list"; stops = [];
    said.forEach(function (one, i) {
      if (!SAYS[one.state]) return;
      var li = el("li", "rd-stop rd-" + one.state, list);
      li.style.gridRow = i + 1 + " / span 2";
      if (one.state === "locked") locked(li, one, i); else shown(li, one);
      // The month is painted on the road, where it begins.
      var short = /^(?:\d+ )?([A-Z][a-z]{2})[a-z]*$/.exec(one.month || ""), mark = one.month === "?" ? "?" : short && one.month !== "All year" ? short[1].toUpperCase() : "";
      stops.push({ li: li, one: one, mark: mark });
    });
    var before = "";
    stops.forEach(function (s) { if (s.mark && s.mark !== before) before = s.mark; else s.mark = ""; });
    way.replaceChildren(ground, list, car);
    home.classList.add("rd-on");
    lay();
    stops.forEach(function (s) { if (s.one.state === "locked" && s.one.number !== null || s.li.dataset.lifts) seen.observe(s.li); });
  }
  var seen = new IntersectionObserver(function (all) {
    all.forEach(function (e) {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      var s = stops.filter(function (s) { return s.li === e.target; })[0], n = s && s.one.number;
      if (!s) return;
      if (s.one.state === "locked") { if (known.seen.indexOf(n) < 0) { known.seen.push(n); City.save(); } }
      else { known.seen.splice(known.seen.indexOf(n), 1); City.save(); setTimeout(function () { s.li.classList.add("rd-lifted"); }, 500); }      // once, for whoever had seen it locked
    });
  }, { threshold: 0.6 });

  // ---- The ground: blocks of the city's own map by night, one dot a block. -------------------------------------------------------------------

  var ground = el("canvas", "rd-ground"), car = el("div", "rd-car"), B = 6, W = 0, H = 0, mid = 0, sway = 0, broad = 0, tall = 0, spots = [];
  ground.setAttribute("aria-hidden", "true"); car.setAttribute("aria-hidden", "true"); el("i", "", car); car.appendChild(paint());
  function bend(y) { return mid + sway * (Math.sin(y / 210) * 0.7 + Math.sin(y / 97 + 1.3) * 0.3); }

  function paint() {
    var c = document.createElement("canvas"), p = c.getContext("2d"); c.width = 12; c.height = 22;
    function r(colour, x, y, w, h) { p.fillStyle = colour; p.fillRect(x, y, w, h); }
    r("#0b0a0d", 0, 3, 12, 4); r("#0b0a0d", 0, 15, 12, 4); r("#d8232e", 1, 0, 10, 22); r("#ff4a50", 2, 1, 1, 20); r("#a3151f", 10, 1, 1, 20); r("#17161d", 2, 6, 8, 3); r("#e9323c", 2, 9, 8, 6); r("#17161d", 2, 15, 8, 2); r("#ff7a7a", 1, 0, 2, 1); r("#ff7a7a", 9, 0, 2, 1); r("#fff3c8", 1, 21, 3, 1); r("#fff3c8", 8, 21, 3, 1);
    return c;
  }

  function lay() {
    var box = way.getBoundingClientRect(), full = home.clientWidth, left = box.left - home.getBoundingClientRect().left, narrow = full < 900;
    if (!list || !box.height) return;
    B = narrow ? 4 : 6; W = Math.ceil(full / B); H = Math.ceil((way.offsetHeight + 160) / B); tall = way.offsetHeight;
    mid = narrow ? 14 : box.width / 2; sway = narrow ? 5 : Math.min(74, box.width * 0.05); broad = narrow ? 44 : 104;
    ground.width = W; ground.height = H; ground.style.width = W * B + "px"; ground.style.height = H * B + "px"; ground.style.left = -left + "px";
    var pen = ground.getContext("2d"), all = pen.createImageData(W, H), d = all.data, seed = 11, x, y, i;
    function luck() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
    function hash(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
    spots = stops.map(function (s) { var f = s.li.querySelector(".rd-frame"), r = f.getBoundingClientRect(), o = way.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, on: s.one.state, mark: s.mark, top: s.li.getBoundingClientRect().top - o.top }; });
    // Lamps: one over everything that is out, one with a warmer light where they build, and a row along the road that gets thinner the further it goes.
    var lamps = [];
    spots.forEach(function (s) { if (s.on === "out") lamps.push([s.x + s.w / 2, s.y + s.h * 0.6, s.w * 1.25, 1.9, 0]); if (s.on === "building") lamps.push([s.x + s.w / 2, s.y + s.h * 0.9, s.w * 0.95, 1.2, 1]); });
    for (y = 60, i = 0; y < tall; y += 260 + i * 34, i++) { var side = i % 2 ? 1 : -1, at = bend(y) + side * (broad / 2 + (narrow ? 6 : 20)); lamps.push([at, y, narrow ? 130 : 250, 1.7, 0, 1]); }
    lamps.forEach(function (l) { l[0] = (l[0] + left) / B; l[1] /= B; l[2] /= B; });
    var near = [], lots = [];
    for (y = 0; y < H; y++) {
      lots = spots.filter(function (s) { return y * B > s.y - 30 && y * B < s.y + s.h + 30; });
      if (y % 8 === 0) near = lamps.filter(function (l) { return Math.abs(l[1] - y) < l[2] + 8; });
      var centre = (bend(y * B) + left) / B, half = broad / 2 / B, ditch = narrow ? 1 : 2;
      for (x = 0; x < W; x++) {
        var off = Math.abs(x + 0.5 - centre), n = hash(x, y), r, g, b, grove = Math.sin(x / 9.1 + Math.sin(y / 13) * 2) + Math.sin(y / 11.3 + x / 23);
        if (off < half) { r = 62; g = 60; b = 72; n = 0.86 + n * 0.22; if (off > half - 1.2 && off < half - 0.2) { r = 150; g = 145; b = 138; } else if (off < 0.55 && y % 12 < 6) { r = 214; g = 200; b = 160; } }
        else if (off < half + ditch) { r = 128; g = 122; b = 132; n = 0.85 + n * 0.25; }
        else {
          r = 50; g = 74; b = 50; n = 0.72 + n * 0.5;
          if (grove > 1.32) { r = 30; g = 58; b = 40; n = 0.6 + hash(x >> 1, y >> 1) * 0.8; } else if (grove < -1.55) { r = 84; g = 74; b = 66; }
        }
        for (i = 0; i < lots.length; i++) {
          var s = lots[i], sx = (s.x + left) / B, sy = s.y / B, pad = narrow ? 1.5 : 3;
          if (y > sy - pad && y < sy + s.h / B + pad) {
            if (x > sx - pad && x < sx + s.w / B + pad) { r = 92; g = 88; b = 98; n = 0.86 + hash(x, y) * 0.24; if (x % 8 === 0 || y % 8 === 0) n *= 0.86; }
            // and a drive from the road to its door
            else if (off >= half && Math.abs(y - sy - s.h / B * 0.72) < (narrow ? 3 : 5) && (x > centre) === (sx + s.w / B / 2 > centre) && (x > centre ? x <= sx : x >= sx + s.w / B)) { r = 74; g = 71; b = 82; n = 0.86 + hash(x, y) * 0.22; }
          }
        }
        // The light of the night, and of the lamps in steps, as blocks take it.
        var lr = 0.36, lg = 0.37, lb = 0.55;
        for (i = 0; i < near.length; i++) {
          var l = near[i], q = 1 - Math.hypot(x - l[0], y - l[1]) / l[2];
          if (q > 0) { q = Math.ceil(q * 15) / 15; q = q * q * l[3]; lr += q * 1.02; lg += q * (l[4] ? 0.62 : 0.72); lb += q * (l[4] ? 0.22 : 0.34); }
        }
        i = (y * W + x) * 4; d[i] = r * n * lr; d[i + 1] = g * n * lg; d[i + 2] = b * n * lb; d[i + 3] = 255;
      }
    }
    pen.putImageData(all, 0, 0);
    // posts, with the light in their heads
    lamps.forEach(function (l) { if (!l[5]) return; var x = Math.round(l[0]), y = Math.round(l[1]); pen.fillStyle = "#0b0a0d"; pen.fillRect(x - 1, y - 1, 3, 3); pen.fillStyle = "#ffe9b0"; pen.fillRect(x, y, 1, 1); });
    [].forEach.call(way.querySelectorAll(".rd-paint"), function (e) { e.remove(); });
    spots.forEach(function (s) { if (!s.mark) return; var m = el("b", "rd-paint", way, s.mark); m.setAttribute("aria-hidden", "true"); m.setAttribute("data-words", "none"); var y = s.top + (narrow ? 20 : 10); m.style.transform = "translate(-50%, 0) translate(" + bend(y + 20) + "px," + y + "px) scaleY(1.7)"; });
    where = -1; roll();
  }

  // ---- The car goes along with the page. ---------------------------------------------------------------------------------------------------

  var where = -1, going = 0, last = 0;
  function goal() { var r = way.getBoundingClientRect(); return Math.max(20, Math.min(tall - 60, innerHeight * 0.52 - r.top)); }
  function roll() { if (!going && list) { last = performance.now(); going = City.frame(drive); } }
  function drive(t) {
    going = 0;
    var to = goal(), dt = Math.min(0.05, (t - last) / 1000); last = t;
    where = where < 0 || City.calm || Math.abs(to - where) > 2400 ? to : where + (to - where) * (1 - Math.exp(-dt * 7));
    var lean = -Math.atan2(bend(where + 8) - bend(where - 8), 16) * 180 / Math.PI;
    car.style.transform = "translate(" + bend(where).toFixed(1) + "px," + where.toFixed(1) + "px) rotate(" + lean.toFixed(1) + "deg)";
    stops.forEach(function (s, i) { var on = where > spots[i].y - 110; if (on !== s.on) { s.on = on; s.li.classList.toggle("rd-by", on); } });
    if (Math.abs(to - where) > 0.4) going = City.frame(drive);
  }
  window.addEventListener("scroll", roll, { passive: true });

  var wide = 0, later = 0;
  new ResizeObserver(function () { var now = way.clientWidth + "x" + way.offsetHeight; if (now === wide) return; wide = now; clearTimeout(later); later = setTimeout(lay, 120); }).observe(way);

  // The service first; without it the copy the site has.
  function ask() {
    KRP.ask("/api/road").then(function (said) {
      if (said.ok && Array.isArray(said.stops) && said.stops.length) return draw(said.stops);
      if (!list) fetch(here + "data/road.json").then(function (r) { return r.json(); }).then(function (said) { draw(said.stops); }).catch(function () { /* the plain list stays */ });
    });
  }
  ask();
  setInterval(function () { if (!document.hidden && list) ask(); }, 600000);
})();
