// How big the server is: a skyline out of its code. Every plugin is a tower, every block 100 lines, and what is no plugin is the ground.
// The list in the page has the numbers of the last snapshot. The service knows those of this minute; when they change, blocks fall.
// Nothing moves on its own but the crane, and that stands only where somebody wrote within the last quarter of an hour.
(function () {
  "use strict";
  var part = document.getElementById("size"), K = window.KRP;
  if (!part || !K || !window.IntersectionObserver || !Element.prototype.animate) return;
  var el = K.el, each = function (all, fn) { [].forEach.call(all, fn); }, calm = matchMedia("(prefers-reduced-motion: reduce)");
  var BLOCK = 100, SLIM = 5, CRANE = 12, NAME = 66, NOW = 900, OLD = 600;     // lines; how much higher than wide; blocks; pixels; seconds; seconds
  var PAINT = ["#e8353f", "#ffa23a", "#21a99d", "#ff5f7e", "#f7c73c", "#4568dd", "#efe2c8", "#8c52c9", "#d0632f"];

  function dice(a, b, c) {        // always the same for the same three numbers, from 0 to 1
    var h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 3, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function mix(one, other, much) {
    return "rgb(" + [1, 3, 5].map(function (at) {
      return Math.round(parseInt(one.substr(at, 2), 16) * (1 - much) + parseInt(other.substr(at, 2), 16) * much);
    }).join() + ")";
  }
  function count(n) { return n.toLocaleString("en-US"); }
  function text(node, says) { if (node && node.textContent !== says) node.textContent = says; }

  // ---- The towers, from the list. The highest stands right of the middle, the others get lower to both sides, not too neatly. -----------------------

  var towers = [], ground = null, byId = {}, list = part.querySelector("ol");
  function shape(one, lines) {    // how wide it is stays, as long as somebody looks
    one.lines = lines;
    one.w = Math.max(2, Math.round(Math.sqrt(lines / BLOCK / SLIM)));
    one.tall = lines / BLOCK / one.w;
  }
  function add(li) {
    var id = li.dataset.tower, seed = 0;
    for (var i = 0; i < id.length; i++) seed = seed * 31 + id.charCodeAt(i) | 0;
    var one = byId[id] = { id: id, li: li, seed: seed, name: li.querySelector("b").textContent, says: li.lastChild.nodeType === 3 ? li.lastChild.data.trim() : "",
      lit: li.hasAttribute("data-lit"), touched: 0 };
    shape(one, +li.dataset.lines);
    if (id === "ground") { ground = one; return one; }
    towers.push(one);
    return one;
  }
  each(list.children, add);
  var left = [], right = [];
  towers.map(function (one, i) { return { one: one, far: i + dice(one.seed, 1, 0) * 15 }; }).slice(1).sort(function (a, b) { return a.far - b.far; })
    .forEach(function (row, i) { if (i % 4 === 1) right.push(row.one); else left.unshift(row.one); });
  towers = left.concat(towers[0], right);

  // ---- The street. ------------------------------------------------------------------------------------------------------------------------------

  var street = part.querySelector("[data-size-street]"), town = el("div", { "class": "size-town" }), canvas = el("canvas", { role: "img", "aria-label": "A skyline at dusk. Every tower is a plugin, as big as its code is long. The numbers are in the list below." });
  var pen = canvas.getContext("2d"), pick = el("i", { "class": "size-pick" }), name = el("div", { "class": "size-name", "aria-hidden": "true" });
  var say = part.querySelector(".size-say"), u, dev, ratio, floor, wide, across, chosen = null, byHand = false, awake = false, live = false, lights = false;
  town.append(canvas, pick, name);
  street.append(town);
  function plan() {
    var room = street.clientWidth, high = window.innerHeight, x = 0, most = 0;
    towers.forEach(function (one) { x += one.w + 1; most = Math.max(most, top(one)); });
    across = x + 1;
    ratio = Math.min(2, window.devicePixelRatio || 1);
    var fits = room / across, best = high * .68 / most;
    var fit = fits >= 2.9 ? Math.max(2.9, Math.min(fits, best)) : Math.max(3.5, Math.min(5, best));       // on a phone it is wider than the screen and can be pushed
    dev = Math.max(2, Math.floor(fit * ratio));
    u = dev / ratio;
    wide = Math.max(room, across * u);
    floor = (most + CRANE + Math.ceil((NAME + 34) / u)) * dev;
    x = Math.floor((wide / u - across) / 2) + 1;
    towers.forEach(function (one) { one.x = x; x += one.w + 1; });
    var deep = Math.ceil(ground.lines / BLOCK / Math.floor(wide / u)) + 1;
    canvas.width = Math.round(wide * ratio);
    canvas.height = floor + (deep + 1) * dev;
    town.style.width = canvas.style.width = wide + "px";
    town.style.height = canvas.style.height = canvas.height / ratio + "px";
    town.style.setProperty("--u", u + "px");
    drawGround();
    towers.forEach(draw);
    place();
    if (crane.of) build(crane.of);
    choose(chosen || byId.framework || towers[0]);
  }
  // The words stand in the sky above the lower towers: each line goes as far down as what stands below it lets it.
  function place() {
    var free = say.offsetHeight - 10;
    street.style.marginTop = 0;
    each(say.querySelectorAll("h2, .drums, .size-lines > span, .size-facts, .size-say > p:not(.size-lines)"), function (node) {
      var range = document.createRange(), line, end = say.getBoundingClientRect().bottom;
      range.selectNodeContents(node);
      line = (node === reels ? node : range).getBoundingClientRect();
      towers.forEach(function (one) { if ((one.x - 4) * u < line.right || wide > street.clientWidth) free = Math.min(free, floor / ratio - (top(one) + CRANE) * u - NAME + end - line.bottom); });
    });
    street.style.marginTop = -Math.round(Math.max(0, free)) + "px";
    part.style.setProperty("--sky", floor / ratio + "px");
    part.style.setProperty("--down", town.getBoundingClientRect().top - part.getBoundingClientRect().top + floor / ratio + "px");
  }

  // The rows of a tower from the street up: how wide each is, and where it begins. Some get slimmer on the way.
  function row(one, r) {
    var kind = one.w < 5 ? 0 : Math.floor(dice(one.seed, 2, 0) * 3), less = 0;
    if (kind === 1 && r > one.tall * .55) less = 2;
    if (kind === 1 && one.w > 7 && r > one.tall * .92) less = 4;
    if (kind === 2 && r > one.tall * .74) less = 2;
    return { w: one.w - less, at: less / 2 };
  }
  function top(one) {
    for (var r = 0, blocks = one.lines / BLOCK; blocks > 0; r++) blocks -= row(one, r).w;
    return r;
  }
  function draw(one) {
    if (byId[one.id] !== one) return;         // gone since
    var base = PAINT[towers.indexOf(one) * 4 % PAINT.length], x0 = one.x * dev, blocks = one.lines / BLOCK, seam = dev > 4 ? 1 : 0, s = Math.round(dev * .8);
    var tone = [0, .05, .1, .15].map(function (much) { return mix(base, "#2b1640", .16 + much); });
    var bright = mix(base, "#ffe2a0", .34), shade = mix(base, "#170c2a", .66), roof = mix(base, "#ffe9b8", .5), dark = mix(base, "#170c2a", .74);
    one.paint = tone[0];
    pen.clearRect(x0, 0, (one.w + 1) * dev, floor);
    var style = one.w < 4 ? 0 : 1 + Math.floor(dice(one.seed, 3, 0) * 3);
    for (var r = 0; blocks > 0; r++) {
      var is = row(one, r), next = row(one, r + 1), full = Math.min(is.w, blocks), y = floor - (r + 1) * dev, x = x0 + is.at * dev;
      if (full === is.w) {                    // its side, away from the sun, and a roof where it ends or gets slimmer
        pen.fillStyle = shade;
        for (var k = 0; k < s; k++) pen.fillRect(x + is.w * dev + k, y - Math.round(k * .6), 1, dev);
        if (blocks - is.w < next.w || next.w < is.w) {
          pen.fillStyle = roof;
          for (k = 0; k < s; k++) pen.fillRect(x + k, y - Math.round(k * .6), is.w * dev, 1);
        }
      }
      for (var c = 0; c < full; c++) {
        var tall = Math.max(1, Math.round(dev * Math.min(1, full - c))), chance = dice(one.seed, r, c), across_ = c + is.at;
        pen.fillStyle = c === 0 ? bright : tone[Math.floor(chance * 4)];
        pen.fillRect(x + c * dev, y + dev - tall, dev, tall);
        if (tall < dev) continue;
        if (seam) { pen.fillStyle = "rgba(20,8,34,.2)"; pen.fillRect(x + c * dev, y + dev - 1, dev, 1); pen.fillRect(x + (c + 1) * dev - 1, y, 1, dev); }
        var door = r < 2 && across_ === Math.floor(one.w / 2) && one.w > 2 || one.w === 2 && r === 0 && c === 1;
        var pane = r > 2 && c > 0 && c < is.w - 1 && (style === 1 ? r % 2 && across_ % 2 : style === 2 ? r % 3 : across_ % 3 && r % 2) || one.w < 4 && r > 0 && r % 2 && c === one.w - 1 - (one.w > 2);
        if (!door && !pane) continue;
        pen.fillStyle = door || !(one.lit && lights && dice(one.seed + 5, r, c) < .58) ? dark : chance < .2 ? "#fff6d2" : chance < .6 ? "#ffdf7e" : "#ffc451";
        var rim = seam && !door ? Math.max(1, Math.round(dev * .14)) : 0;
        pen.fillRect(x + c * dev + rim, y + rim, dev - rim * 2, dev - rim * (door ? 0 : 2));
      }
      blocks -= is.w;
    }
  }
  function drawGround() {
    var many = Math.floor(canvas.width / dev), blocks = ground.lines / BLOCK, tones = ["#2c2140", "#32264a", "#281d3b", "#372a50"];
    pen.fillStyle = "#4b3a63"; pen.fillRect(0, floor, canvas.width, dev);
    pen.fillStyle = "#6d5788"; pen.fillRect(0, floor, canvas.width, Math.max(1, dev >> 2));
    for (var i = 0; i < blocks; i++) {
      var x = i % many, y = Math.floor(i / many), chance = dice(3, x, y);
      pen.fillStyle = chance > .985 ? PAINT[x % PAINT.length] : tones[Math.floor(chance * 4)];
      pen.fillRect(x * dev, floor + (y + 1) * dev, dev, dev);
      if (dev > 4) { pen.fillStyle = "rgba(0,0,0,.3)"; pen.fillRect(x * dev, floor + (y + 2) * dev - 1, dev, 1); pen.fillRect((x + 1) * dev - 1, floor + (y + 1) * dev, 1, dev); }
    }
  }

  // ---- The crane: on the tower somebody works on right now. Its load goes along the arm; it is put down when lines have come. ----------------------------

  var crane = { of: null, node: null, load: null };
  function build(one) {
    if (crane.node) crane.node.remove();
    crane.of = one;
    if (!one) return;
    var last = row(one, top(one) - 1), high = 8, back = 4, arm = 12, q = Math.round(dev * 1.35), step = q / ratio, box = el("div", { "class": "size-crane" }), sheet = el("canvas"), p = sheet.getContext("2d");
    sheet.width = (back + arm + 2) * q; sheet.height = (high + 1) * q;
    sheet.style.width = sheet.width / ratio + "px"; sheet.style.height = sheet.height / ratio + "px";
    var thin = Math.max(1, Math.round(q / 4.5)), mast = back * q, beam = 3 * q;
    function line(x, y, a, b) { p.beginPath(); p.moveTo(x, y); p.lineTo(a, b); p.stroke(); }
    [["#1b1022", thin + Math.max(2, Math.round(q / 4))], ["#ffcf3a", thin]].forEach(function (coat) {
      p.strokeStyle = coat[0]; p.lineWidth = coat[1]; p.lineCap = "square";
      line(mast, sheet.height, mast, beam); line(mast + q, sheet.height, mast + q, beam);
      for (var y = sheet.height, i = 0; y > beam + 1; y -= q, i++) line(mast + (i % 2) * q, y, mast + (1 - i % 2) * q, Math.max(beam, y - q));
      line(thin * 2, beam, sheet.width - thin * 2, beam); line(mast + q, beam - q, sheet.width - q * 2, beam - q);
      for (var x = mast + q, j = 0; x < sheet.width - q * 2; x += q, j++) line(x, beam - (j % 2) * q, x + q, beam - (1 - j % 2) * q);
      line(mast + q / 2, thin * 2, mast + q / 2, beam); line(mast + q / 2, thin * 2, thin * 3, beam); line(mast + q / 2, thin * 2, mast + 9 * q, beam - q);
    });
    p.fillStyle = "#1b1022"; p.fillRect(thin, beam, q * 2, q * 1.4);
    p.fillStyle = "#ffcf3a"; p.fillRect(mast - thin, beam, q + thin * 2, q * 1.5); p.fillStyle = "#1b1022"; p.fillRect(mast + q * .35, beam + thin * 2, q * .5, q * .6);
    // It stands at the edge the arm has more of the roof from.
    var foot = one.x + last.at + Math.max(0, Math.min(1, last.w - 2));
    box.style.left = foot * u - back * step + "px";
    box.style.top = floor / ratio - top(one) * u - (high + 1) * step + "px";
    crane.load = el("i", { "class": "size-load" });
    crane.load.style.cssText = "left:" + (back + 2.5) * step + "px;top:" + 3 * step + "px;height:" + 2.6 * step + "px;--way:" + (arm - 3) * step + "px;--c:" + one.paint;
    box.append(sheet, crane.load);
    town.append(box);
    crane.node = box;
  }

  // ---- One tower at a time: its name over it, and below what it does. -----------------------------------------------------------------------------------

  var head = el("h3"), says = el("p"), when = el("p", { "class": "note" });
  var plate = el("div", { "class": "size-plate" }, button("<", "The tower to the left", -1), el("div", {}, head, says, when), button(">", "The tower to the right", 1));
  var key = el("p", { "class": "note size-key" });
  street.after(plate, key);
  function button(sign, label, step) {
    var node = el("button", { type: "button", "class": "key", "aria-label": label, text: sign });
    node.addEventListener("click", function () {
      plate.setAttribute("aria-live", "polite");
      byHand = true;
      var all = towers.concat(ground), next = all[(all.indexOf(chosen) + step + all.length) % all.length];
      choose(next);
      if (next !== ground) street.scrollTo({ left: (next.x + next.w / 2) * u - street.clientWidth / 2, behavior: calm.matches ? "auto" : "smooth" });
    });
    return node;
  }
  function choose(one) {
    chosen = one;
    head.replaceChildren(one.name, el("span", { text: count(one.lines) + " lines" }));
    text(says, one.says);
    var ago = one.touched ? Date.now() / 1000 - one.touched : 0;
    text(when, !live || !one.touched ? "" : ago < NOW ? "Somebody is working on it right now." : "Last worked on " + K.ago(one.touched) + " ago.");
    name.hidden = one === ground;
    pick.style.cssText = one === ground ? "left:0;top:" + (floor / ratio + u) + "px;width:100%" : "left:" + one.x * u + "px;top:" + floor / ratio + "px;width:" + one.w * u + "px";
    if (one === ground) return;
    name.replaceChildren(one.name, el("b", { text: count(one.lines) }));
    var mid = (one.x + one.w / 2) * u, half = name.offsetWidth / 2 + 6, at = Math.min(wide - half, Math.max(half, mid));
    name.style.left = at + "px";
    name.style.top = floor / ratio - (top(one) + (crane.of === one ? CRANE : 0)) * u + "px";
    name.style.setProperty("--tip", mid - at + "px");
  }
  function under(event) {
    var box = canvas.getBoundingClientRect(), x = event.clientX - box.left, y = floor / ratio - (event.clientY - box.top), found = null, near = 24;
    if (y < 0) return ground;
    towers.forEach(function (one) {
      var off = Math.max(one.x * u - x, x - (one.x + one.w + 1) * u, 0);
      if (off < near && y < top(one) * u + 40) { near = off; found = one; }
    });
    return found;
  }
  function point(event) {
    var one = under(event);
    if (one && one !== chosen) { plate.removeAttribute("aria-live"); byHand = true; choose(one); }
  }
  canvas.addEventListener("pointermove", function (event) { if (event.pointerType === "mouse") point(event); });
  canvas.addEventListener("click", point);

  // ---- The big number. Every drum turns forward, as a pump's do. ----------------------------------------------------------------------------------------

  var big = part.querySelector('[data-size="lines"]'), said = el("span", { "class": "hide" }), reels = el("span", { "class": "drums", "aria-hidden": "true" }), drums = [];
  var total = +big.textContent.replace(/\D/g, "");
  big.replaceChildren(said, reels);
  function pump(many) {       // all at zero
    text(said, count(total));
    reels.replaceChildren();
    big.style.setProperty("--long", many + Math.floor((many - 1) / 3) * .55 + .4);
    for (drums = []; drums.length < many;) {
      var strip = el("span"), after = many - drums.length;
      for (var d = 0; d < 20; d++) strip.append(el("i", { text: d % 10 }));
      if (drums.length && after % 3 === 0) reels.append(",");
      reels.append(el("span", { "class": "drum" }, strip));
      strip.style.setProperty("--time", .75 + after * .09 + "s");
      drums.push({ strip: strip, at: 0 });
    }
  }
  function roll(n) {
    text(said, count(n));
    var digits = String(n);
    if (digits.length !== drums.length) pump(digits.length);
    drums.forEach(function (drum, i) {
      var to = +digits[i];
      if (to === drum.at) return;
      drum.strip.style.transition = "none";
      drum.strip.style.transform = "translateY(" + drum.at * -5 + "%)";
      drum.strip.getBoundingClientRect();
      drum.strip.style.transition = "";
      drum.strip.style.transform = "translateY(" + (to < drum.at ? to + 10 : to) * -5 + "%)";
      drum.at = to;
    });
  }

  // ---- What the service says. ---------------------------------------------------------------------------------------------------------------------------

  var last = null;
  function plus(x, y, grown) {
    var node = el("b", { "class": "size-plus" + (grown < 0 ? " less" : ""), "aria-hidden": "true", text: (grown > 0 ? "+" : "-") + count(Math.abs(grown)) });
    node.style.left = Math.max(50, Math.min(wide - 50, x)) + "px";
    node.style.top = y + "px";
    town.append(node);
    node.animate((calm.matches ? [] : [{ transform: "translateY(16px) scale(1.7)", opacity: 0 }]).concat({ transform: "none", opacity: 1, offset: calm.matches ? 0 : .09 },
      { transform: "none", opacity: 1, offset: .85 }, { opacity: 0 }), { duration: 5200, easing: "ease-out" }).onfinish = function () { node.remove(); };
  }
  // A block falls for every hundred lines, nine at the most, and one for less than that: it goes flat to what it really is.
  function grow(one, lines) {
    var grown = lines - one.lines, is = row(one, Math.max(0, top(one) - 1)), roof = floor / ratio - top(one) * u, size = Math.max(u * 2, 14), hook = crane.of === one;
    if (!grown) return;
    function set() {
      one.lines = lines;
      draw(one);
      if (crane.of === one) build(one);
      if (chosen === one) choose(one);
      plus((one.x + one.w / 2) * u, floor / ratio - (top(one) + (crane.of === one ? CRANE : 1)) * u - (chosen === one ? NAME - 4 : 6), grown);
    }
    if (grown < 0 || calm.matches || !awake) return set();
    var many = Math.min(9, Math.ceil(grown / BLOCK)), sky = Math.min(roof + 40, 420);
    if (hook) crane.load.classList.add("empty");
    for (var i = 0; i < many; i++) (function (i) {
      var brick = el("i", { "class": "size-brick" }), last = i === many - 1, high = hook && !i ? 7 * u : sky;       // the first one is the crane's
      brick.style.cssText = "left:" + ((one.x + is.at + dice(one.seed, grown, i) * (is.w - 1)) * u) + "px;top:" + (roof - size) + "px;width:" + size + "px;height:" + size + "px;--c:" + one.paint;
      town.append(brick);
      brick.animate([{ transform: "translateY(" + -high + "px)", opacity: 0, easing: "cubic-bezier(.55,0,1,.65)" }, { opacity: 1, offset: .02 }, { transform: "none", offset: .8, easing: "ease-out" }, { transform: "scale(1.5,.35)", offset: .92 }, { transform: "scale(1.15,.1)", opacity: .6 }],
        { duration: 380 + Math.sqrt(high) * 24, delay: i * 140, fill: "backwards" }).onfinish = function () {
        brick.remove();
        if (last) set();
      };
    })(i);
  }
  function whole(told) {          // what is broken isn't shown
    var sum = 0;
    return told.ok && told.at > 0 && told.lines < 1e8 && told.towers.every(function (one) { sum += one.lines; return one.id && one.lines >= 0 && one.lines < 2e6; }) && sum > 0 && sum <= told.lines;
  }
  function hear(told) {
    var here = Date.now() / 1000;
    if (whole(told)) { last = told; told.came = here; }
    else if (!last) return told.code === 404 && clearInterval(asking);
    told = last;                  // when nobody answers any more, the last answer gets older, and says so
    var off = told.came - told.age - told.at, fresh = here - told.at - off < OLD, first = !live, more = first, there = {}, midnight = Math.floor((told.at - 25200) / 86400) * 86400 + 25200;   // Arizona's
    live = true;
    ["plugins", "commands", "tests", "skins"].forEach(function (what) { if (told[what] !== null) text(part.querySelector('[data-size="' + what + '"]'), count(told[what])); });
    text(part.querySelector('[data-size="pages"]'), count(Math.ceil(told.lines / 50)));
    text(part.querySelector('[data-size="today"]'), told.today && fresh ? (told.today > 0 ? "+" : "-") + count(Math.abs(told.today)) + " today" : "");
    told.towers.forEach(function (one) {
      var mine = byId[one.id], was = mine && mine.lit;
      there[one.id] = true;
      if (!one.lines) return;
      if (!mine) {        // a plugin that is newer than the page
        var li = el("li", { "data-tower": one.id, "data-lines": one.lines }, el("b", { text: one.name }), " ", el("span"));
        ground.li.before(li);
        mine = add(li);
        more = true;
      }
      mine.touched = one.touched + off;
      mine.lit = one.touched >= midnight;
      if (first || !mine.x) shape(mine, one.lines); else grow(mine, one.lines);
      if (mine.x && was !== mine.lit) draw(mine);
      text(mine.li.querySelector("span"), count(one.lines) + " lines");
    });
    towers = towers.filter(function (one) {
      if (there[one.id]) return true;
      one.li.remove();            // it was joined into another plugin
      delete byId[one.id];
      if (chosen === one) chosen = null;
      if (crane.of === one) build(null);
      more = true;
    });
    var rest = told.lines - told.towers.reduce(function (sum, one) { return sum + (one.lines || 0); }, 0);
    if (!first && rest !== ground.lines && awake) plus(street.scrollLeft + street.clientWidth / 2, canvas.height / ratio, rest - ground.lines);
    ground.lines = rest;
    text(ground.li.querySelector("span"), count(rest) + " lines");
    var now = towers.filter(function (one) { return fresh && here - one.touched < NOW; }).sort(function (a, b) { return b.touched - a.touched || b.lines - a.lines; })[0] || null;
    if (more) plan();
    if (now !== crane.of) build(now);
    choose(!byHand && now || chosen);
    if (first) show();
    var lamp = el("i", { "class": "size-lamp" + (fresh ? " on" : ""), "aria-hidden": "true" });
    part.querySelector('[data-size="when"]').replaceChildren(lamp, fresh ? "Live: counted at " + K.clock(told.at + off) + ", and again every minute." : "Last counted " + K.ago(told.at + off) + " ago.");
    legend(now, fresh);
    total = told.lines;
    roll(total);
  }
  function legend(now, fresh) {
    text(key, "One block is 100 lines. " + (live && fresh ? "Where there is light, somebody worked today." : "Where there is light, somebody worked that day.") + (now ? " The crane stands where somebody works right now." : ""));
  }
  function ask() { if (awake && !document.hidden) K.ask("/api/size").then(hear); }
  var asking = setInterval(ask, 20000);

  // ---- It wakes when it is seen. ------------------------------------------------------------------------------------------------------------------------

  function show() { if (crane.of && street.scrollWidth > street.clientWidth) street.scrollLeft = (crane.of.x + crane.of.w / 2) * u - street.clientWidth / 2; }
  var shown = false;
  new IntersectionObserver(function (seen) {
    awake = seen[seen.length - 1].isIntersecting;
    part.classList.toggle("asleep", !awake);
    if (awake) ask();
    if (!awake || shown) return;
    shown = true;
    roll(total);
    lights = true;          // evening: the lights go on one house after the other
    towers.forEach(function (one) { if (calm.matches) draw(one); else setTimeout(function () { draw(one); }, 500 + dice(one.seed, 9, 9) * 1900); });
  }, { threshold: .08 }).observe(part);
  document.addEventListener("visibilitychange", ask);
  part.classList.add("up", "asleep");
  pump(String(total).length);
  var before = 0;
  function fit() { if (window.innerWidth !== before) { before = window.innerWidth; plan(); } }       // a phone's bar that comes and goes changes only the height
  fit();
  legend(null, false);
  street.scrollLeft = ((byId.framework || towers[0]).x + 8) * u - street.clientWidth / 2;
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) new ResizeObserver(place).observe(say);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(plan);
})();
