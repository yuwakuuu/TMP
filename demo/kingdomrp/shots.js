// A click is a shot: it is heard, and it leaves a hole in what it hit. Comes with the first sign of life; every page works without
// it, and nothing here delays or changes what a press does.
(function () {
  "use strict";
  var City = window.City, body = document.body, page = document.documentElement;
  if (!City || document.getElementById("privacy")) return;
  // Never shot at: what one types or chooses in, the last step to Tebex, and the parts where a press does something of its own.
  // Another part of that kind puts data-unarmed on itself.
  var NOT = "[data-unarmed], input, textarea, select, label, [contenteditable], [role=slider], [role=application], .radio-knob, .radio-band, " +
    ".order, .crown, .play, .vault, .pier, .brick, .kerb, .drive, #start, .st-stage";
  var MOST = 14, LAST = 20000, N = 11;
  // Eleven by eleven blocks: # the hole, o its wall, + the rim, - what broke off (and the rim's dark side), ' a crack.
  var GLASS = { "+": "#fff", "-": "#b2cdde", "'": "#ebf5fcd8", o: "#262e3e", is: [
    "'....'......'...'.......-.'...-''...++##-.....+####+......#####+....+####o+...'.+###+...'...+-.'.........'.'........'..'.",
    ".......'....'.....'.....'...-......-+##++......####o+''..+#####...''+o###+......+##+.-....'..+...'..'...'..........'.....",
    "..'..........'.....'.....'...-......-+##+....-+####o...'..#####+....+#####-''...+o##+......-++..'....'......'..'.......'.",
    "...'..........'....''.....-.-'.....++##++...''.####o+....+#####.....+#####+.....+##+.-'....-+.....'..'..'..........''...."] };
  var METAL = { "+": "#eceaf2", "-": "#9692a4", o: "#262230", is: [
    "...............+........+.#o.+......o###+....+o#####.....######o+....#####+....+o###o.......+#.+........+................",
    ".................+......+.o#+.......o###o+....o#####....+######+....o####o......+###.+....+.+o.........+.................",
    "..............+...+......+o#o......o####o....+.#####+.....######+...+#####......o###o......+.+o.+.......+................",
    "................+.......++.#o.+.....####o.....o#####+...+o####o......#####+....+o###..+.....o+........+.................."] };
  var STONE = { "+": "#c9c3cc", "-": "#867f8f", "'": "#867f8f", o: "#3a3442", is: [
    ".....-.......--.---.....-+o##+-...--o####+--..+####o+-...+o###++-..--+##++-..-.--++--......--.--.-.....-..-..'..........'",
    "......-.....-...---.....--+o#+-.....+###o+--..-+####+-..--o###++....-++#o+--....--++-...'.--.---....'.....-..............",
    "...-..........--..--....-+o#+-....-+o###+-..--+####++-...-+###o+-...--+o++-.....-+--..'...--...-..'..-...................",
    ".-...........--..-.......-+##+-....-+###o+-..-+o####+-.--++###o+--..-+o#++-.....-+--......-.--..-...'...-.....'.........."] };

  function any(from, to) { return from + Math.random() * (to - from); }
  function make(tag, name, into) {
    var el = document.createElement(tag);
    if (name) el.className = name;
    if (into) into.appendChild(el); else el.setAttribute("aria-hidden", "true");
    return el;
  }

  // ---- The hole. ---------------------------------------------------------------------------------------------------------

  var holes = [], going = [], nth = Math.random() * 16 | 0;
  // `cut`: how many blocks of it are missing left, top, right and bottom, because what was hit ends there.
  function draw(c, kind, cut) {
    var pen = c.getContext("2d"), is = kind.is[nth % 4], turn = nth >> 2;
    nth = (nth + 5) % 16;                    // all sixteen before the first comes again
    c.width = N + 1 - cut[0] - cut[2]; c.height = N + 1 - cut[1] - cut[3];
    pen.translate(-cut[0], -cut[1]);
    function each(shift, color) {
      for (var i = 0; i < N * N; i++) {
        var x = i % N, y = i / N | 0, t = turn, was;
        while (t--) { was = x; x = N - 1 - y; y = was; }
        if (is[i] === ".") continue;
        pen.fillStyle = color(is[i], x + y);
        pen.clearRect(x + shift, y + shift, 1, 1); pen.fillRect(x + shift, y + shift, 1, 1);
      }
    }
    each(1, function () { return "#00000078"; });
    each(0, function (b, far) { return b === "#" ? "#07050b" : kind[b === "+" && far < N - 1 ? "-" : b]; });
    pen.setTransform(1, 0, 0, 1, 0, 0);
  }
  // It falls to pieces, block by block.
  function crumble(one) {
    var pen = one.el.getContext("2d"), left = City.calm ? 0 : 5;
    clearTimeout(one.timer);
    holes.splice(holes.indexOf(one), 1); going.push(one);
    (function some() {
      if (!left--) { going = going.filter(function (o) { return o !== one; }); one.el.remove(); if (!holes.length) watch.disconnect(); return; }
      for (var i = 0; i < 144; i++) if (Math.random() * (left + 1) < 1) pen.clearRect(i % 12, i / 12 | 0, 1, 1);
      setTimeout(some, 50);
    })();
  }
  // Never the first or the last one in there: the page's own rules go by that. A key that says something new keeps its hole.
  function put(one) { one.host.insertBefore(one.el, one.host.childNodes.length > 1 ? one.host.lastChild : null); }
  var watch = new MutationObserver(function () { holes.forEach(function (one) { if (!one.el.isConnected && one.host.isConnected) put(one); }); });

  var FLAT = /^(IMG|VIDEO|CANVAS|svg)$/, BARE = /^(PICTURE|UL|OL|DL|DETAILS|TABLE|TBODY|TR|MAIN|HTML)$/;
  function hole(e) {
    var x = e.clientX, y = e.clientY, at = e.target.closest("svg") || e.target, r = at.getBoundingClientRect();
    if (at.nodeName === "DIALOG" && (x < r.left || x > r.right || y < r.top || y > r.bottom)) at = body;      // past the phone, into the page
    // What was hit: the uppermost thing with a ground of its own. The hole ends where that ends. What it hangs on: that, or the
    // text itself, so it goes where they go.
    var key = at.closest("button, summary, .key, .plate, .hud a"), host = at, look;
    var what = at !== body && document.elementsFromPoint(x, y).filter(function (n) {
      return n === body || !(n.offsetWidth < 40 || n.offsetHeight < 24) && (FLAT.test(n.nodeName) || (look = getComputedStyle(n)).backgroundImage !== "none" || !/, 0\)$/.test(look.backgroundColor));
    })[0] || body;
    while (host !== body && (FLAT.test(host.nodeName) || BARE.test(host.nodeName) || /^(inline|contents)$/.test(getComputedStyle(host).display))) host = host.parentElement || body;
    var flat = FLAT.test(what.nodeName), kind = flat ? GLASS : key ? METAL : STONE;
    var words = !flat && (key || parseFloat(getComputedStyle(at).fontSize) < 40 && [].some.call(at.childNodes, function (n) { return n.nodeType === 3 && n.data.trim(); }));
    // Smaller on words, so they can still be read.
    var block = !words && innerWidth > 899 ? 3 : 2, half = N * block / 2, wide = (N + 1) * block, one = { el: make("canvas", "hole"), host: host }, css = one.el.style, cut = [0, 0, 0, 0];
    css.width = css.height = wide + "px";
    if (host !== body) host.setAttribute("data-hit", "");
    put(one);
    function lies(l, t) { css.left = l + "px"; css.top = t + "px"; return one.el.getBoundingClientRect(); }
    r = lies(0, 0);
    var k = r.width / wide, a, b, ax, ay = 0, bx, by, l = Math.round(x - half * k), t = Math.round(y - half * k);
    if (Math.abs(k - 1) > 0.002) {        // lifted, or it hangs askew: two steps say how
      a = lies(100, 0); b = lies(0, 100);
      ax = (a.left - r.left) / 100; ay = (a.top - r.top) / 100; bx = (b.left - r.left) / 100; by = (b.top - r.top) / 100;
    }
    if (Math.abs(ay) > 0.002) {
      var dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, all = ax * by - ay * bx || 1;
      lies((dx * by - dy * bx) / all + block / 2, (dy * ax - dx * ay) / all + block / 2);
    } else {                              // on whole pixels, and no block of it past the edge: a page or a phone would grow by it
      var end = what === body ? { left: 0, top: -scrollY, right: page.clientWidth, bottom: page.scrollHeight - scrollY } : what.getBoundingClientRect();
      cut = [end.left - l, end.top - t, l + r.width - end.right, t + r.height - end.bottom].map(function (n) { return Math.max(0, Math.ceil(n / k / block - 0.01)); });
      css.width = wide - (cut[0] + cut[2]) * block + "px"; css.height = wide - (cut[1] + cut[3]) * block + "px";
      lies((l - r.left) / k + cut[0] * block, (t - r.top) / k + cut[1] * block);
    }
    draw(one.el, kind, cut);
    holes.push(one);
    watch.observe(host, { childList: true });
    if (holes.length > MOST) crumble(holes[0]);
    while (holes.length + going.length > MOST) going.shift().el.remove();
    one.timer = setTimeout(crumble, LAST, one);
    if (!City.calm) burst(x, y, kind, at.closest("dialog") || body, [key, what, host].filter(function (n) { return n && n !== body && n.offsetWidth * n.offsetHeight < innerWidth * innerHeight / 3; })[0]);
    return key;
  }

  // ---- The flash, the splinters, the kick. ---------------------------------------------------------------------------------

  var sky = make("div", "shots"), sets = [], set = 0;
  function burst(x, y, kind, into, thing) {
    if (sky.parentNode !== into) into.appendChild(sky);
    var one = sets[set] = sets[set] || [0, 1, 2, 3, 4, 5].map(function (i) { return make(i ? "i" : "b", "", sky); });
    set = (set + 1) % 4;
    one.forEach(function (bit, i) {
      if (!i) return bit.animate([{ opacity: 1, transform: "translate(" + x + "px," + y + "px)" }, { opacity: 1, transform: "translate(" + x + "px," + y + "px) scale(.4)" }], { duration: 150, easing: "steps(3)" });
      var vx = any(-190, 190), vy = any(-300, -40), frames = [];
      bit.style.background = i > 3 && kind === METAL ? "#ffd34d" : kind[i % 2 ? "+" : "-"];
      for (var s = 0; s < 0.4; s += 0.06) frames.push({ opacity: 1, transform: "translate(" + Math.round(x + vx * s) + "px," + Math.round(y + vy * s + 900 * s * s) + "px)" });
      bit.animate(frames, any(260, 360));
    });
    var typing = document.activeElement;
    if (thing && !(typing && typing.matches("input, textarea") && thing.contains(typing))) thing.animate([{ transform: "translate(" + (nth % 2 ? 2 : -2) + "px,2px)" }, { transform: "none" }], { duration: 50, composite: "add" });
  }

  // ---- What one hears, and who hears it. -------------------------------------------------------------------------------------

  var heard = [], shots = [], stars = document.querySelector("[data-stars]") && !body.matches(".shop, .mine, .getin");   // none where one fills in a form
  function shoot(e) {
    var soft = hole(e), now = performance.now();
    if (heard.length > 2) heard.shift().stop();
    heard.forEach(function (old) { old.loud(0.35); });        // three at once are no louder than one
    heard.push(City.sound("shot", { loud: soft ? 0.7 : 1, rate: any(0.98, 1.02) }));
    shots = shots.filter(function (t) { return now - t < 6000; });
    shots.push(now);
    if (!stars || City.stars > 2 || shots.length < (City.stars ? 5 : 6)) return;
    shots = [];
    City.heat(City.stars + 1);
    if (City.once("shots")) setTimeout(City.say, 700, "Somebody called it in.", "Stop shooting and they go home.");
  }

  // A key goes off as it goes down, everything else when it is let go in the same place: until then it may be a drag, a scroll or a text
  // that is being marked. The keyboard never shoots.
  var from = null;
  window.addEventListener("pointerdown", function (e) {
    from = null;
    if (!e.isPrimary || e.button || e.ctrlKey || e.shiftKey || !e.target.closest || e.target.closest(NOT) || e.clientX >= page.clientWidth) return;
    if (e.pointerType === "mouse" && e.target.closest("a, button, summary")) shoot(e); else from = e;
  }, true);
  window.addEventListener("pointerup", function (e) {
    var was = from;
    from = null;
    if (was && Math.hypot(e.clientX - was.clientX, e.clientY - was.clientY) < 8 && (was.pointerType === "mouse" || e.timeStamp - was.timeStamp < 500)) shoot(was);
  }, true);
  window.addEventListener("pointercancel", function () { from = null; }, true);
  // On a phone the first tap is what fetches this file. It isn't lost.
  var tap = City.tap;
  if (tap && performance.now() - tap.timeStamp < 900 && !tap.target.closest(NOT)) shoot(tap);
})();
