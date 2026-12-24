// The street answers. A piece of Civic Street with people on it who have a day, get to know you, see what you do and call the
// police about it. Money, stars and sounds go through city.js, the figures come from folk.js, every word they say from
// street-lines.js, which a program picked out of the game's own files (img/make/street_lines.py). What the visitor did here is
// kept in City.notes.street, on their device.
//
// The rules are the game's (docs/WITNESSES.md, docs/WORLDS.md there). Five things are different, so that a visit of two
// minutes is enough: the street is squeezed together (SQUEEZE), honor counts from WARM instead of 25, the first time somebody
// sees a crime they always call, whoever was held up tells nobody, and a hold-up is news with one star instead of two.
(function () {
  "use strict";
  var City = window.City, root = document.querySelector('[data-part="street"]');
  if (!City || !root || root.classList.contains("st-on")) return;
  var here = document.currentScript.src.replace(/[^/]*$/, ""), need = 2;
  function fetched() { if (--need === 0) window.Folk.ready(start); }
  function script(name, there) {
    if (there) return fetched();
    var js = document.createElement("script");
    js.src = here + name; js.onload = fetched;
    document.head.appendChild(js);
  }
  script("street-lines.js", window.StreetLines);
  script("folk.js", window.Folk);

  function start() {
    var L = window.StreetLines, Folk = window.Folk, S = Folk.lean.s, C = Folk.lean.c;

    // ---- What is where. One unit is a sixteenth of a block; img/make/street.py draws the same places. ------------------------

    var WIDE = 340, HIGH = 84, FOOT = 58;                  // the street, and how far below its upper edge the houses stand
    var DOORS = { house: [22, 15, 29, 6, 37], shop: [158, 151, 165, 0, 23.6], club: [287, 277, 297, 0, 32.4] };   // middle, from, to, sill, top
    var ROOF = [100, 114, 128, 142, 156], GLASS = [106, 120, 134], BENCH = 214, LINE = [309, 321, 333], POST = 84;
    var LAMPS = [[84, 0], [120, 0], [158, 0], [244, 0], [287, 1]];
    var SQUEEZE = 3, WARM = 4;

    var PARTS = [["morning", 5], ["work", 8.5], ["lunch", 11.5], ["afternoon", 14], ["evening", 17], ["night", 19.5]];
    var NAMES = { morning: "Morning", work: "Work", lunch: "Lunch", afternoon: "Afternoon", evening: "Evening", night: "Night" };
    // Who is out at which hour. All of them have their work and their habits from the game's people.yml.
    var OUT = {
      morning: ["marigold", "ed", "cora", "walt", "pip", "edna", "dustin"],
      work: ["marigold", "ed", "dustin", "pip", "olive", "conrad", "stranger"],
      lunch: ["marigold", "ed", "cordelia", "olive", "zeke", "conrad", "stranger"],
      afternoon: ["marigold", "ed", "cordelia", "walt", "zeke", "edna", "stranger"],
      evening: ["ed", "cordelia", "walt", "conrad", "edna", "tiny", "guest1"],
      night: ["tiny", "guest1", "guest2", "guest3", "conrad", "drunk", "officer", "officer2"]
    };
    var OTHERS = {
      officer: { name: "An officer", job: "on patrol", temper: "police", human: true }, officer2: { name: "An officer", job: "on the night patrol", temper: "police", human: true }, drunk: { name: "Somebody", job: "on the way home, more or less", temper: "drunk", human: true },
      stranger: { name: "A stranger", job: "with a question mark over the head", temper: "friendly", human: true },
      guest1: { name: "Somebody", job: "in the queue", temper: "friendly", human: true, umbrella: true }, guest2: { name: "Somebody", job: "in the queue", temper: "chatty", human: true, umbrella: true },
      guest3: { name: "Somebody", job: "in the queue", temper: "chatty", human: false }, cat: { name: "A cat", job: "", temper: "cat" }
    };
    function who(id) { return L.who[id] || OTHERS[id]; }
    function cop(p) { return p.id === "officer" || p.id === "officer2"; }
    function first(id) { return L.who[id] ? L.who[id].name.split(" ")[0] : "Somebody"; }

    // ---- What is kept. -------------------------------------------------------------------------------------------------------

    var was = City.notes.street || {}, my = City.notes.street = {
      name: typeof was.name === "string" ? was.name.slice(0, 16) : "", honor: Math.max(-100, Math.min(100, Math.round(was.honor) || 0)),
      talks: was.talks && typeof was.talks === "object" ? was.talks : {}, seen: Array.isArray(was.seen) ? was.seen : [], errand: was.errand === 2 ? 2 : 0,
      called: !!was.called, deed: was.deed && typeof was.deed === "object" ? was.deed : null
    };

    // ---- The stage. ------------------------------------------------------------------------------------------------------------

    function el(tag, name, into, text) {
      var e = document.createElement(tag);
      if (name) e.className = name;
      if (text) e.textContent = text;
      if (into) into.appendChild(e);
      return e;
    }
    function key(into, text, fn, name) {
      var b = el("button", "key" + (name ? " " + name : ""), into, text);
      b.type = "button";
      b.addEventListener("click", function () { touched(); fn(b); });
      return b;
    }
    var stage = root.querySelector(".st-stage"), hands = root.querySelector(".st-hands"), calm = City.calm;
    root.classList.add("st-on");
    var more = [].map.call(hands.querySelectorAll("[data-more]"), function (b) { return { id: b.dataset.more, by: parseInt(b.textContent.replace(/\D/g, ""), 10) || 0 }; });
    stage.textContent = ""; hands.textContent = "";
    stage.setAttribute("role", "group"); stage.setAttribute("aria-label", "A street in Gilbertia. Its people are the buttons in here.");
    var world = el("div", "st-world", stage), sky = el("div", "st-sky", world), far = el("div", "st-far", sky), sun = el("i", "st-sun", sky), day = el("img", "st-day", world), dark = el("img", "st-night", world), tint = el("div", "st-tint", world);
    day.src = here + "img/street-day.webp"; dark.src = here + "img/street-night.webp";
    [day, dark].forEach(function (i) { i.alt = ""; i.draggable = false; i.decoding = "async"; });
    var paper = el("canvas", "st-paper", stage), g = paper.getContext("2d");
    var folk = el("div", "st-folk", stage), words = el("div", "st-words", stage);
    words.setAttribute("aria-hidden", "true");
    var wool = el("div", "st-wool", stage), own = el("canvas", "st-own", stage);
    wool.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="st-knit" width="2.4" height="3.2" patternUnits="userSpaceOnUse"><path fill="#1b1922" d="M0 0h3v4H0z"/><path fill="#282531" d="M0 0h1v1.6H0zM1.2 1.6h1v1.6h-1z"/></pattern></defs><path fill="url(#st-knit)" fill-rule="evenodd" d="M0 0H100V100H0ZM2 22Q2 8 14 7Q50 3 86 7Q98 8 98 22V80Q98 92 86 93Q50 97 14 93Q2 92 2 80Z"/></svg>';
    var corner = el("div", "st-corner", stage), tell = el("p", "st-tell", stage), done = el("a", "st-done", stage);
    el("p", "", corner, "Round the corner. They look where they last saw you.");
    key(corner, "Back to the street", function () { away(false); });
    tell.setAttribute("aria-hidden", "true"); done.hidden = true; corner.hidden = true;
    var plate = el("div", "st-plate", stage); plate.hidden = true; plate.setAttribute("role", "group");
    var left = key(stage, "", function () { pan(-0.7); }, "st-go st-left"), right = key(stage, "", function () { pan(0.7); }, "st-go st-right");
    left.setAttribute("aria-label", "Look up the street"); right.setAttribute("aria-label", "Look down the street");

    // What one holds, the mask, the weather, the clock.
    var hold = "", mask = false, rain = false, hour = 8.5, runs = false;
    var set = el("div", "st-set", hands), grips = {};
    set.setAttribute("role", "group"); set.setAttribute("aria-label", "What you hold and wear");
    function icon(b, what, turn) {
      var c = el("canvas", "", b), n = 3, d = Folk.make("thing");
      b.prepend(c);
      c.width = 34 * n; c.height = 34 * n;
      d.draw({ do: "stand", hold: what, yaw: turn[0], nod: turn[1], tilt: turn[2] || 0 }, turn[3] * n, Folk.light([1.1, 1.05, 1], [0.6, 0.55, 0.7]));
      d.put(c.getContext("2d"), turn[4] * n, turn[5] * n);
    }
    [["", "Nothing"], ["coffee", "Coffee", [-20, 0, 0, 5.2, 17, 36]], ["crossbow", "Crossbow", [-130, 38, 0, 1.75, 14, 23]]].forEach(function (one) {
      var b = key(set, one[1], function () { take(hold === one[0] ? "" : one[0]); });
      if (one[2]) icon(b, one[0], one[2]);
      b.setAttribute("aria-pressed", String(one[0] === "")); grips[one[0]] = b;
    });
    var hood = key(set, "Mask", function () { mask = !mask; hood.setAttribute("aria-pressed", String(mask)); stage.classList.toggle("st-masked", mask); seenAs(mask ? "mask" : ""); City.read(mask ? "Mask on. You are a stranger to everybody." : "Mask off."); });
    hood.setAttribute("aria-pressed", "false");
    var skies = el("div", "st-skies", hands), wet = key(skies, "Rain", function () { weather(!rain); });
    wet.setAttribute("aria-pressed", "false");
    var when = el("label", "st-when", skies), whenText = el("span", "", when), slider = el("input", "", when);
    slider.type = "range"; slider.min = 5; slider.max = 28.5; slider.step = 0.5; slider.value = hour; slider.setAttribute("aria-label", "The time of day");
    slider.addEventListener("input", function () { touched(); run(false); setHour(+slider.value); });   // run() ends a glide, too
    var going = key(skies, "Let it run", function () { run(!runs); });
    going.setAttribute("aria-pressed", "false");
    var fame = el("p", "st-honor", stage);

    // ---- The night: more cash, more XP, more police. The numbers stand in the page, under the scene. ----------------------------

    var PIXELS = {
      cash: ["ddddddddddddd", "dggggggggggGd", "dggggdddggggd", "dgggdwwwdgggd", "dgggdwwwdgggd", "dgggdwwwdgggd", "dggggdddggggd", "dGggggggggggd", "ddddddddddddd"],
      xp: [".....y.....", ".....y.....", "....yYy....", "....yYy....", "yyyyYYYyyyy", ".yyYYYYYyy.", "..yyYYYyy..", "..yyYYYyy..", ".yyyy.yyyy.", ".yyy...yyy.", ".y.......y."],
      police: [".bb..b..bb.", "bbbbbbbbbbb", "bbbbbwbbbbb", "bbbbbwbbbbb", "bbwwwwwwwbb", "bbbwwwwwbbb", ".bbbwwwbbb.", ".bbwwbwwbb.", "..bwbbbwb..", "..bbbbbbb..", "...bbbbb...", ".....b....."]
    }, INK = { d: "#1f7a3a", g: "#6fe06a", G: "#c9ffc2", w: "#f3efe6", y: "#ffb52e", Y: "#ffe07a", b: "#4d8dff" }, WORD = { cash: "cash", xp: "XP", police: "police" };
    function pixels(id, into) {
      var rows = PIXELS[id], c = el("canvas", "", into), pen = c.getContext("2d");
      c.width = rows[0].length; c.height = rows.length;
      rows.forEach(function (r, y) { r.split("").forEach(function (ch, x) { if (INK[ch]) { pen.fillStyle = INK[ch]; pen.fillRect(x, y, 1, 1); } }); });
    }
    function extra(id) { var m = more.filter(function (o) { return o.id === id; })[0]; return m ? m.by : 0; }
    // The sign that comes when it turns night. It waits until nobody is talking to the visitor, and while it hangs nobody else talks.
    var STAYS = 4.6, sign = el("div", "st-sign", stage), signAt = -1, due = false;
    sign.setAttribute("aria-hidden", "true");
    el("b", "st-sign-head", sign, "Night");
    more.forEach(function (m) { m.box = el("span", "", sign); pixels(m.id, m.box); m.num = el("b", "", m.box, "+0%"); el("small", "", m.box, WORD[m.id]); });
    [["shop", 106, 10, 52, 11], ["club", 253, 4.6, 69, 13.4]].forEach(function (n) { var i = el("i", "st-neon", world); i.style.cssText = "left:" + n[1] / WIDE * 100 + "%;top:" + n[2] / HIGH * 100 + "%;width:" + n[3] / WIDE * 100 + "%;height:" + n[4] / HIGH * 100 + "%"; });
    function nightfall() {
      if (due) {
        if (plateOf || hiding || people.some(function (p) { return p.bubble && p.bubble.classList.contains("you"); })) return;
        due = false; signAt = clock; boxes = null;
        people.forEach(hush); sign.classList.add("on"); stage.classList.add("st-dusk"); City.sound("stamp");
        City.read("Night falls. " + more.map(function (m) { return m.by + " percent more " + WORD[m.id]; }).join(", ") + ".");
      }
      if (signAt < 0) return;
      var t = clock - signAt;
      more.forEach(function (m, i) {
        var f = calm ? 1 : Math.max(0, Math.min(1, (t - 0.3 - i * 0.45) / 0.4)), text = "+" + Math.round(m.by * f) + "%";
        if (m.num.textContent !== text) m.num.textContent = text;
        m.box.classList.toggle("on", f > 0);
      });
      if (t > STAYS) signOff(true);
    }
    function signOff(read) {
      due = false;
      if (signAt < 0) return;
      signAt = -1; boxes = null; sign.classList.remove("on"); stage.classList.remove("st-dusk");
      if (!calm) chip.animate([{ transform: "none" }, { transform: "translateY(-7px)" }, { transform: "none" }], { duration: 260, easing: "ease-out" });
      if (read) { if (changed.day > 1) seen("day"); seenAs("night"); }
    }
    // The same three beside the clock, lit for as long as it is night. Pressed, they say it in whole sentences.
    var chip = key(hands, "", function () { explain(means.hidden); }, "st-more"), chipWhen = el("span", "", chip), chipRow = el("span", "st-more-row", chip), means = el("div", "st-means", hands);
    more.forEach(function (m) { var s = el("span", "", chipRow); pixels(m.id, s); s.append("+" + m.by + "% " + WORD[m.id]); });
    chip.hidden = !more.length; means.hidden = true; means.id = "st-means"; chip.setAttribute("aria-controls", "st-means"); chip.setAttribute("aria-expanded", "false");
    var meant = el("p", "", means), turn = key(means, "", function () {
      glide(nowPart === "night" ? 32.5 : 20.5);
      stage.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
    });
    whenText.addEventListener("click", function (e) { e.preventDefault(); touched(); explain(means.hidden); });
    function explain(yes) { means.hidden = !yes; chip.setAttribute("aria-expanded", String(yes)); }
    function paintNight() {
      var yes = nowPart === "night";
      chip.classList.toggle("lit", yes); chipWhen.textContent = yes ? "Night" : "After dark";
      meant.textContent = (yes ? "It is night: crime pays " : "After dark crime pays ") + extra("cash") + "% more cash and " + extra("xp") + "% more criminal XP. But there are about " + extra("police")
        + "% more officers on the street, and more trouble as well. At dawn the night patrols go home.";
      turn.textContent = yes ? "Make it day" : "Make it night";
    }
    // From here to there in a second or two, without everybody coming and going for each hour in between.
    var glideTo = null;
    function glide(to) { run(false); if (calm) setHour(to % 24); else glideTo = to; }
    function gliding(dt) {
      hour = Math.min(glideTo, hour + dt * 7);
      if (hour >= 28.9) { hour -= 24; glideTo -= 24; }
      if (hour >= glideTo) { var to = glideTo; glideTo = null; return setHour(to); }
      dial(Math.max(5, Math.round(hour * 2) / 2)); shine();
    }

    // ---- Time, light and weather. ----------------------------------------------------------------------------------------------

    function part(h) { var n = "night"; PARTS.forEach(function (p) { if (h >= p[1]) n = p[0]; }); return n; }
    function clockText(h) { h = h % 24; return Math.floor(h) + ":" + (h % 1 ? "30" : "00"); }
    // Hour, sun on the people, shade on the people, how much of the night picture, warmth over everything, sky above and below.
    var SKY = [
      [5, [0.66, 0.58, 0.76], [0.4, 0.37, 0.6], 0.8, 0.1, [38, 46, 96], [222, 132, 104]], [6.5, [1.06, 0.9, 0.78], [0.5, 0.42, 0.62], 0.1, 0.16, [98, 156, 214], [255, 205, 150]],
      [8.5, [1.12, 1.03, 0.96], [0.5, 0.42, 0.64], 0, 0, [74, 163, 224], [205, 231, 243]], [15, [1.12, 1.03, 0.94], [0.5, 0.42, 0.64], 0, 0, [74, 160, 222], [214, 232, 236]],
      [17, [1.14, 0.9, 0.68], [0.5, 0.39, 0.58], 0.02, 0.14, [88, 136, 206], [255, 190, 116]], [18.5, [1.02, 0.7, 0.6], [0.44, 0.33, 0.56], 0.42, 0.2, [72, 56, 134], [255, 122, 74]],
      [20, [0.6, 0.57, 0.86], [0.38, 0.36, 0.6], 1, 0, [13, 16, 46], [60, 44, 92]], [27, [0.58, 0.56, 0.86], [0.37, 0.35, 0.6], 1, 0, [11, 14, 42], [48, 40, 88]],
      [29, [0.66, 0.58, 0.76], [0.4, 0.37, 0.6], 0.8, 0.1, [38, 46, 96], [222, 132, 104]]
    ];
    function mix(a, b, f) { return Array.isArray(a) ? a.map(function (v, i) { return v + (b[i] - v) * f; }) : a + (b - a) * f; }
    var lit = [], night = 0;
    function shine() {
      var i = 0;
      while (i < SKY.length - 2 && hour >= SKY[i + 1][0]) i++;
      var a = SKY[i], b = SKY[i + 1], f = Math.max(0, Math.min(1, (hour - a[0]) / (b[0] - a[0]))), now = a.map(function (v, n) { return mix(v, b[n], f); });
      var grey = rain ? 0.55 : 0, dim = rain ? 0.86 : 1;
      night = now[3];
      var sunny = now[1].map(function (v) { return v * dim; }), shade = now[2].map(function (v) { return v * (rain ? 1.04 : 1); });
      if (rain) sunny = mix(sunny, [0.8, 0.82, 0.92].map(function (v) { return v * (1 - night * 0.35); }), 0.5);
      // Under a lamp at night: two steps of warm light, and two of the club's pink.
      lit = [0, 1, 2].map(function (n) {
        return [[0.5, 0.33, 0.1], [0.5, 0.12, 0.3]].map(function (c) { return Folk.light(sunny.map(function (v, j) { return v + c[j] * n * 0.5 * night; }), shade.map(function (v, j) { return v + c[j] * n * 0.24 * night; })); });
      });
      function rgb(v, to) { v = mix(v, to, grey); return "rgb(" + v.map(Math.round).join() + ")"; }
      var cloud = night > 0.5 ? [38, 38, 58] : [142, 150, 166];
      sky.style.background = "linear-gradient(" + rgb(now[5], cloud) + "," + rgb(now[6], cloud) + " 62%)";
      dark.style.opacity = night.toFixed(3); dark.style.visibility = night < 0.01 ? "hidden" : ""; day.style.visibility = night > 0.99 ? "hidden" : "";
      // Laid over the houses like a coloured glass: the black lines stay black.
      tint.hidden = !rain && now[4] < 0.01;
      tint.style.background = "rgb(" + mix([255, 255, 255], rain ? [186, 190, 214] : [255, 150, 96], rain ? 1 - night * 0.5 : now[4] * 2.6).map(Math.round).join() + ")";
      far.style.opacity = (0.35 + night * 0.5).toFixed(2);
      far.classList.toggle("lit", night > 0.4);
      var up = night > 0.6, at = up ? (hour - 19) / 10 : (hour - 5) / 14;
      sun.className = "st-sun" + (up ? " moon" : ""); sun.style.transform = "translate(" + (198 + at * 44) * k + "px," + (6 + Math.pow(at * 2 - 1, 2) * 16) * k + "px)";
      sun.hidden = rain;
    }
    function lightAt(x) {
      if (night < 0.25) return lit[0][0];
      var best = 0, pink = 0;
      LAMPS.forEach(function (l) { var n = Math.abs(x - l[0]), s = n < 13 ? 2 : n < 27 ? 1 : 0; if (s > best) { best = s; pink = l[1]; } });
      return lit[best][pink];
    }
    var nowPart = "";
    function dial(h) { var text = NAMES[part(h)] + ", " + clockText(h); whenText.textContent = text; slider.value = h; slider.setAttribute("aria-valuetext", text); }
    function setHour(h) {
      hour = h; dial(h); shine();
      var p = part(h), was = nowPart;
      if (p === was) return;
      nowPart = p; paintNight();
      if (!ready) return;
      changed.day++;
      if (calm) people.slice().forEach(function (q) { if (!q.calling) drop(q); });
      cast();
      if (p === "night") { due = true; return; }
      if (changed.day > 1) seen("day");
      if (was === "night") { signOff(false); if (h < 12) notice("Dawn over Gilbertia.", "The night patrols go home."); else notice("Daylight again.", "The night patrols are home."); }
    }
    function run(yes) { runs = yes && true; glideTo = null; going.setAttribute("aria-pressed", String(runs)); }
    function weather(yes) { rain = yes; wet.setAttribute("aria-pressed", String(yes)); shine(); City.read(yes ? "It rains." : "The rain is over."); cast(true); if (yes) seenAs("wet"); }

    // ---- The view: how large, and which piece of the street. --------------------------------------------------------------------

    var W = 0, H = 0, k = 5, dots = 1, fine = 2, cam = 40, camTo = 40, ready = false;
    function span() { return W / k; }
    function hem(x) { return Math.max(0, Math.min(Math.max(0, WIDE - span()), x)); }
    function measure() {
      W = stage.clientWidth; H = stage.clientHeight;
      if (!W || !H) return;
      // The whole street and nothing beside it: on a very wide screen it is drawn larger, and its feet stay at the bottom.
      k = Math.max(H / HIGH, W / WIDE); dots = Math.min(fine, window.devicePixelRatio || 1);
      paper.width = Math.round(W * dots); paper.height = Math.round(H * dots);
      world.style.width = WIDE * k + "px"; world.style.height = HIGH * k + "px"; world.style.top = H - HIGH * k + "px";
      cam = hem(cam); camTo = hem(camTo);
      var one = span() < WIDE - 2; left.hidden = right.hidden = !one;
      drawOwn(); shine(); dirty = true; boxes = null;
    }
    function pan(by) { camTo = hem(camTo + by * span()); if (calm) { cam = camTo; dirty = true; } }
    function show(x) { if (x < cam + 14 || x > cam + span() - 14) { camTo = hem(x - span() / 2); if (calm) cam = camTo; } }
    function inView(x, more) { return x > cam - (more || 0) && x < cam + span() + (more || 0); }
    function top() { return H - HIGH * k; }

    // The visitor's own hand, at the lower right.
    var mine = Folk.make("hand");
    function drawOwn() {
      var s = Math.min(k, 6.4) * 1.5 * dots, w = 46, h = 34;
      own.width = w * s; own.height = h * s; own.style.width = w * s / dots + "px"; own.style.height = h * s / dots + "px";
      own.hidden = !hold;
      if (!hold) return;
      mine.draw({ do: "stand", hold: hold }, s, lightAt(cam + span() / 2));
      mine.put(own.getContext("2d"), 24 * s, 25 * s);
    }
    function take(what) {
      if (hold === "spoon" && what !== "spoon" && my.errand === 1) lay();   // it isn't lost: it lies where it was
      hold = what;
      Object.keys(grips).forEach(function (n) { grips[n].setAttribute("aria-pressed", String(n === (hold === "spoon" ? "" : hold))); });
      drawOwn();
      stage.classList.toggle("st-armed", hold === "crossbow");
      if (!calm && hold) own.animate([{ transform: "translateY(70%)" }, { transform: "translateY(-4%)" }, { transform: "none" }], { duration: 260, easing: "ease-out" });
      if (hold === "crossbow") seenAs("weapon");
      if (plateOf && plateOf.kind === "crime") shut();
    }

    // ---- Somebody. ----------------------------------------------------------------------------------------------------------------

    var people = [], clock = 0, later = [], serial = 0, dirty = true;
    function after(sec, fn) { later.push({ at: clock + sec, fn: fn }); }
    function some(a, b) { return a + Math.random() * (b - a); }
    function one(list) { return list[Math.floor(Math.random() * list.length)]; }
    function find(id) { return people.filter(function (p) { return p.id === id && !p.leaves; })[0]; }

    function add(id, x, z) {
      var w = who(id), p = {
        id: id, who: w, body: Folk.make(id), x: x, z: z, yaw: 0, to: 0, head: 0, look: 0, lookTo: 0, nod: 0, nodTo: 0, step: 0, beat: some(0, 6), pose: "stand", hold: "", side: 0,
        plan: [], act: null, talked: -99, last: "", leaves: false, sits: false, n: serial++, near: 0
      };
      var b = p.button = el("button", "st-one", folk);
      b.type = "button"; b.dataset.quiet = "";
      p.tag = el("span", "st-tag", b, w.name); p.mark = el("span", "st-mark", b);
      b.setAttribute("aria-label", w.job ? w.name + ", " + w.job : w.name);
      b.addEventListener("click", function (e) { if (dragged && e.detail) return; touched(); press(p); });
      b.addEventListener("focus", function () { if (b.matches(":focus-visible")) { p.watched = true; show(p.x); } });
      b.addEventListener("blur", function () { p.watched = false; });
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") p.watched = true; });
      b.addEventListener("pointerleave", function () { if (document.activeElement !== b) p.watched = false; });
      if (id === "walt") p.pet = { id: "dog", body: Folk.make("dog"), x: x - 12, z: z + 3, yaw: 60, step: 0, beat: 0 };
      people.push(p);
      return p;
    }
    function drop(p) {
      if (document.activeElement === p.button) stage.querySelector(".st-one:not([hidden])") && focusNear(p);
      p.button.remove(); if (p.bubble) hush(p);
      people.splice(people.indexOf(p), 1); dirty = true;
    }
    function focusNear(p) {
      var best = null;
      people.forEach(function (q) { if (q !== p && (!best || Math.abs(q.x - p.x) < Math.abs(best.x - p.x))) best = q; });
      if (best) best.button.focus({ preventScroll: true });
    }

    // Things to do, one after the other: walk somewhere, stay a while, or a word in between.
    function go(p, x, z, fast) { p.plan.push({ x: x, z: z, fast: fast }); return p; }
    function stay(p, sec, how) { p.plan.push({ stay: sec, how: how || {} }); return p; }
    function then(p, fn) { p.plan.push({ fn: fn }); return p; }
    function drawnYaw(dx, dz) { return Math.atan2(dx, dz + Math.abs(dx) * 0.53) * 57.3; }
    function headed(dx, dz) { return Math.atan2(dx, dz) * 57.3; }
    function face(p, x, z) { p.to = drawnYaw(x - p.x, z - p.z); p.head = headed(x - p.x, z - p.z); p.lookTo = 0; }
    function toYou(p) { p.to = Math.max(-30, Math.min(30, p.to)); p.lookTo = -p.to; p.nodTo = 0; p.head = 0; }
    // Out of sight, by whatever is nearest: the edge of what one sees, or a door.
    function edge(p, sideOf) { var r = sideOf === undefined ? p.x > cam + span() / 2 : sideOf; return r ? cam + span() + 16 : cam - 16; }
    function leave(p, fast) {
      if (p.leaves) return;
      p.leaves = true; p.plan = []; p.sits = false; p.pose = "stand";
      if (!inView(p.x, 14)) return drop(p);
      var door = Object.keys(DOORS).filter(function (d) { return Math.abs(DOORS[d][0] - p.x) < 46 && inView(DOORS[d][0]) && (d !== "club" || nowPart === "night"); })[0];
      if (door && !fast && p.id !== "walt") enter(p, door); else go(p, edge(p), p.z, fast);
      then(p, function () { drop(p); });
    }
    var opened = {};
    // A door is heard when the visitor is doing something here, not while the street only goes on.
    function creak() { if (idle < 3) City.sound("door", { rate: 1.2 }); }
    function enter(p, door) {
      go(p, DOORS[door][0], 7); then(p, function () { opened[door] = clock + 0.9; p.to = 180; p.fade = 1; creak(); }); stay(p, 0.45, { yaw: 180, fades: true });
    }

    // ---- What they say: over their heads, three at a time, as in the game. ---------------------------------------------------------

    function can(line) { return (my.name && !mask) || line.indexOf("{player}") < 0; }
    function fill(line, p, more) {
      var w = p.who, said = { name: w.name, first: w.name.split(" ")[0], job: w.job, player: my.name, where: "Civic Street" };
      return line.replace(/\{(\w+)\}/g, function (all, n) { return more && more[n] !== undefined ? more[n] : said[n] !== undefined ? said[n] : ""; });
    }
    // Nobody says what somebody said a minute ago: of what is left one, else what is longest ago. Those who only talk to
    // themselves (`idly`) rather say nothing.
    var said = {};
    function ago(l) { return said[l] === undefined ? 999 : clock - said[l]; }
    function pick(list, p, idly) {
      var ok = list.filter(can), fresh = ok.filter(function (l) { return ago(l) > 60; });
      var line = fresh.length ? one(fresh) : idly ? "" : ok.sort(function (a, b) { return ago(b) - ago(a); })[0] || "";
      if (line) said[line] = clock;
      return line;
    }
    // Rather something else than what somebody has just said.
    function orElse(list, other, p) { return pick(list, p, true) || pick(other, p); }
    function known(p) { return orElse(L.known, p.who.own || L.small, p); }
    // The same for a talk between two: its first line stands for it.
    function talkOf(list) {
      var fresh = list.filter(function (t) { return ago(t[0]) > 90; }), t = fresh.length ? one(fresh) : list.slice().sort(function (a, b) { return ago(b[0]) - ago(a[0]); })[0];
      t.forEach(function (l) { said[l] = clock; });
      return t;
    }
    // What somebody at work calls out, not all the time.
    function calls(p) { if (clock - (p.called === undefined ? -99 : p.called) > 24) { p.called = clock; say(p, pick(p.who.calls, p, true)); } }
    function hush(p) { if (p.bubble) { p.bubble.remove(); p.bubble = null; } }
    function say(p, line, how) {
      if (!line) return 0;
      how = how || {};
      var text = fill(line, p, how.fill), others = people.filter(function (q) { return q.bubble && q !== p; });
      if (!how.you && (!inView(p.x) || others.length > 2 || due || signAt >= 0)) return 0;
      if (others.length > 2) hush(others.sort(function (a, b) { return a.until - b.until; })[0]);
      hush(p);
      var b = p.bubble = el("p", "st-word" + (how.loud ? " loud" : "") + (how.you ? " you" : ""), words);
      if (how.you) el("b", "", b, p.who.name);
      b.append(text);
      p.wide = b.offsetWidth; p.high = b.offsetHeight; p.born = clock;
      p.until = clock + Math.max(how.you ? 3.4 : 2.1, 1.1 + text.length * 0.058);
      if (how.you) City.read(p.who.name + ": " + text);
      dirty = true;
      return p.until - clock;
    }

    // One line about what just happened, at the top, and the card below that explains it.
    var tellGone = 0, doneGone = 0, boxes = null;
    function notice(big, small) {
      tell.textContent = ""; el("b", "", tell, big); if (small) tell.append(" " + small);
      tell.classList.remove("on"); void tell.offsetWidth; tell.classList.add("on");
      boxes = null; tellGone = clock + 3 + (big + (small || "")).length * 0.045;
      City.read(big + (small ? " " + small : ""));
    }
    function seen(id) {
      var card = root.querySelector("#st-" + id);
      if (!card || card.classList.contains("now")) return;
      [].forEach.call(root.querySelectorAll(".st-cards .now"), function (c) { c.classList.remove("now"); });
      card.classList.add("lit", "now");
      if (my.seen.indexOf(id) < 0) { my.seen.push(id); City.save(); }
      done.href = "#st-" + id; done.textContent = ""; el("span", "", done, "You just did this"); done.append(card.querySelector("h4").textContent);
      done.hidden = false; doneGone = clock + 8; boxes = null;
    }
    my.seen.forEach(function (id) { var c = root.querySelector("#st-" + String(id).replace(/\W/g, "")); if (c) c.classList.add("lit"); });
    function honor(n) {
      my.honor = Math.max(-100, Math.min(100, my.honor + n)); City.save(); fameText();
      if (!calm && n) fame.animate([{ transform: "translateY(" + (n > 0 ? 4 : -4) + "px)" }, { transform: "none" }], { duration: 160 });
    }
    function fameText() { boxes = null; fame.textContent = ""; fame.append("Honor "); el("b", my.honor < 0 ? "bad" : "", fame, (my.honor > 0 ? "+" : "") + my.honor); }

    // ---- The plate at the bottom: what one can answer. --------------------------------------------------------------------------------

    var plateOf = null;
    function shut() {
      if (!plateOf) return;
      var p = plateOf.p, inside = plate.contains(document.activeElement);
      plateOf = null; plate.hidden = true; plate.textContent = "";
      stage.classList.remove("st-asks"); boxes = null;
      if (p && people.indexOf(p) > -1) { if (inside) p.button.focus({ preventScroll: true }); }
      else if (inside) { var any = folk.querySelector(".st-one"); if (any) any.focus({ preventScroll: true }); }
    }
    // choices: [words, what it does, what it takes]. It closes by itself when nobody answers.
    function ask(p, title, choices, how) {
      how = how || {}; if (signAt >= 0) signOff(false);
      var byKey = plate.contains(document.activeElement) || (document.activeElement && document.activeElement.classList.contains("st-one") && document.activeElement.matches(":focus-visible"));
      shut();
      plateOf = { p: p, kind: how.kind || "talk", ends: how.stays ? 1e9 : clock + 14 };
      plate.hidden = false; plate.setAttribute("aria-label", title); stage.classList.add("st-asks"); boxes = null;
      el("p", "", plate, title);
      var row = el("div", "st-keys", plate);
      if (how.before) how.before(row);
      choices.forEach(function (c) {
        var b = key(row, c[0], function () { if (c[3] !== "stay") shut(); c[1](); });
        if (c[2]) el("small", "", b, c[2]);
      });
      if (byKey) { var to = plate.querySelector("input, button"); if (to) to.focus({ preventScroll: true }); hands.scrollIntoView({ block: "nearest" }); }
    }

    // ---- Talking. ------------------------------------------------------------------------------------------------------------------

    function visible(p, wide) { return inView(p.x, wide) && !p.leaves; }
    function lineFor(p) {
      var n = my.talks[p.id] || 0, w = p.who, dice = Math.random(), stars = City.stars;
      if (stars >= 3 && dice < 0.75) return pick(L.hunted, p);
      if (stars && dice < 0.6) return pick(L.wanted, p);
      if (hold === "crossbow" && dice < 0.6) return pick(L.weapon, p);
      if (mask && dice < 0.55) return pick(L.sees.mask, p);
      if (hold === "coffee" && dice < 0.35) return pick(L.coffee, p);
      dice = Math.random();
      if (!mask && my.honor >= WARM && dice < 0.22) return pick(L.warm, p);
      if (!mask && my.honor <= -WARM && dice < 0.5) return pick(L.cold, p);
      if (!mask && n >= 10 && dice < 0.45) return pick(L.friend, p);
      if (!mask && n >= 3 && dice < 0.45) return known(p);
      if (rain && dice < 0.62) return pick(L.rain, p);
      if (dice < 0.4) return pick(L.hour[nowPart].concat(night < 0.5 ? L.clear : []), p);
      return pick(w.own || L.small, p);
    }
    function hears(p, line, how) { toYou(p); return say(p, line, Object.assign({ you: true }, how)); }
    // Whoever is talked to stops for a while. Those who sit stay seated.
    function stops(p, sec) { p.plan = []; stay(p, sec || 6, { you: true, pose: p.sits ? "sit" : "stand" }); }

    function press(p) {
      p.button.classList.remove("st-new");
      if (p.id === "cat") { p.plan = []; p.pose = "sit"; stay(p, 2.6, { you: true, pose: "sit" }); leaveCat(p); City.read("The cat looks at you, and then at something better."); return; }
      if (p.calling) return callPlate(p);
      if (p.act) return actPlate(p);
      if (p.leaves && p.scared) return;
      if (cop(p)) return officer(p);
      stops(p); show(p.x); City.sound("press");
      if (hold === "crossbow") return threat(p);
      if (p.id === "stranger" && my.errand !== 2) return errand(p);
      if (p.id === "drunk") return hears(p, pick(L.hiccup.concat(L.bin), p));
      if (/^guest/.test(p.id)) return hears(p, pick(rain ? L.rain : L.small.concat(L.rumor, L.hour.night), p));
      talk(p);
    }

    function talk(p) {
      var quick = clock - p.talked < 12, n = my.talks[p.id] || 0;
      p.talked = clock;
      if (mask) { if (quick) return menu(p); if (changed.masked++) seen("mask"); return hears(p, lineFor(p)); }
      my.talks[p.id] = ++n; City.save();
      if (n === 1) return hears(p, orElse(L.first, L.sees.new.concat(L.greet[nowPart]), p));
      if (n === 2) return question(p, quick);
      if (n === 3) { seen("know"); return meets(p); }
      if (n === 10) { seen("know"); hears(p, pick(L.friend, p)); return after(2.6, function () { gift(p); }); }
      if (quick) return menu(p);
      hears(p, lineFor(p));
    }
    // The third time they want to know who you are. The game knows your name; a page has to ask.
    function meets(p) {
      if (my.name) return hears(p, pick(L.known.filter(function (l) { return l.indexOf("{player}") > -1; }), p));
      hears(p, "New face. I'm {first}, {job}. And you are...");
      var field;
      function told() {
        var name = field.value.replace(/[^\p{L}\p{N} ._'-]/gu, "").trim().slice(0, 16);
        if (!name) return hears(p, known(p));
        my.name = name; City.save();
        hears(p, name + ". I'll forget that by dinner.");
        after(1.6, function () { notice(first(p.id) + " knows your name now.", "It stays on this device."); });
      }
      ask(p, "What do they call you?", [["Say it", told], ["Rather not", function () { hears(p, known(p)); }]], { stays: true, before: function (box) {
        field = el("input", "st-name", box); field.type = "text"; field.maxLength = 16; field.autocomplete = "off"; field.setAttribute("aria-label", "Your name"); field.enterKeyHint = "done";
        field.addEventListener("input", touched);
        field.addEventListener("keydown", function (e) { if (e.key === "Enter") { shut(); told(); } });
      } });
    }
    function gift(p) {
      if (people.indexOf(p) < 0) return;
      p.plan = []; stay(p, 5, { you: true, pose: p.sits ? "sit" : "give" });
      hears(p, pick(L.gift, p), { fill: { what: p.who.gift } }); City.sound("cash");
      notice("A present from a friend: " + p.who.gift + ".", "In the game you may keep it.");
    }
    // They ask, you answer. A kind word is worth two points of honor, a rude one costs three.
    function question(p, quick) {
      var a = talkOf(L.asks);
      hears(p, a[0]);
      ask(p, (quick ? "You again? " : "") + first(p.id) + " asks you something.", [
        [a[1], function () { hears(p, a[3]); honor(2); changed.kind = 1; seen("mask"); after(1.4, function () { notice("Honor +2.", "Decent answers get around."); }); }],
        [a[2], function () { hears(p, a[4]); honor(-3); seen("mask"); after(1.4, function () { notice("Honor \u22123.", "Rude answers, too."); }); }]
      ]);
    }
    function menu(p) {
      if (!plateOf && Math.random() < 0.5) hears(p, pick(L.again, p)); else toYou(p);
      ask(p, mask ? "To them you are a stranger." : "To " + first(p.id) + " you are " + (my.talks[p.id] >= 10 ? "a friend." : my.talks[p.id] >= 3 ? "somebody they know." : "a new face."), [
        ["How are you?", function () { stops(p); hears(p, pick(p.who.how, p)); }],
        ["What's new in town?", function () { stops(p); news(p); }],
        ["Know a joke?", function () { stops(p); hears(p, pick(L.jokes, p)); }],
        ["Anything I should know?", function () { stops(p); hears(p, pick(L.tips, p)); }],
        ["See you around.", function () { hears(p, pick(L.bye, p)); after(1.8, function () { if (!plateOf) p.plan = []; }); }]
      ]);
    }

    // ---- The news: what the visitor really did, here or at the jobs further up on the page. ---------------------------------------------

    function deed() {
      if (my.deed && L.deeds[my.deed.what]) return my.deed;
      var n = City.notes;
      return n.vault ? { what: "bank-vault-cracked" } : n.atm > Date.now() ? { what: "atm-robbery" } : n.till > Date.now() ? { what: "store-robbery" } : null;
    }
    function news(p) {
      var d = deed();
      if (!d) return hears(p, pick(L.news.quiet, p));
      hears(p, pick(d.named && !mask ? L.news.named : L.news.nobody, p), { fill: { what: L.deeds[d.what] } });
      seen("news");
    }
    function headline() {
      var e = find("ed"), d = deed();
      if (!e || !d || e.act || !visible(e, 10)) return;
      say(e, L.news.head[d.masked ? 0 : 1], { loud: true, fill: { what: L.deeds[d.what] } });
      seen("news");
    }

    // ---- A stranger with one small thing. Made for this page; the thirteen of the game stay in the game. ---------------------------------

    var spoon = null;
    function errand(p) {
      if (hold === "spoon") {
        my.errand = 2; take(""); City.save(); p.mark.textContent = ""; p.button.classList.remove("st-asking");
        hears(p, "That's the one. It fits my mouth and nobody else's. Here, for your trouble.");
        after(1.2, function () { City.earn(85, "an errand"); honor(1); seen("stranger"); });
        return;
      }
      if (my.errand === 1) return hears(p, pick(["It's round at one end. That's how you know it's a spoon.", "Near the club. I danced there. It was a slow one.", "Soup with a fork is just sad. Hurry."], p));
      hears(p, "You there. I've lost my spoon. My good spoon. I had it by the bin, and then I had soup.");
      ask(p, "A stranger wants something.", [
        ["Sure", function () { my.errand = 1; hears(p, "Try the pavement near the club. I danced there."); lay(); }],
        ["Not now", function () { hears(p, "The soup is getting cold. Take your time."); }]
      ]);
    }
    function lay() {
      if (spoon) return;
      spoon = { x: 262, z: 36, body: Folk.make("thing") };
      var b = spoon.button = el("button", "st-one st-thing", folk);
      b.type = "button"; b.dataset.quiet = ""; b.setAttribute("aria-label", "A spoon on the pavement");
      b.addEventListener("focus", function () { if (b.matches(":focus-visible")) show(spoon.x); });
      b.addEventListener("click", function (e) {
        if (dragged && e.detail) return;
        touched(); b.remove(); spoon = null; dirty = true; take("spoon"); City.sound("stamp"); notice("One good spoon.", "Bring it back.");
        var s = find("stranger"); if (s) s.button.focus({ preventScroll: true });
      });
      place(b, spoon.x, spoon.z, 9, 8);
    }

    // ---- Who sees what. The game's rule, with the street squeezed together. ----------------------------------------------------------------

    function sees(p, x, z) {
      if (p.leaves || p.id === "cat" || p.pose === "lie" || (p.id === "zeke" && p.nod > 20)) return false;
      var dx = x - p.x, dz = z - p.z, far = Math.sqrt(dx * dx + dz * dz) / 16 * SQUEEZE, light = night < 0.5 ? 15 : lightAt(x) === lit[0][0] ? 4 : 11;
      if (far <= 3) return true;
      if (far > 24 * (0.42 + 0.58 * light / 15)) return false;
      var off = Math.abs(headed(dx, dz) - p.head) % 360;
      return Math.min(off, 360 - off) <= 75 || far <= 9;
    }
    var WILLING = { snob: 1.25, proud: 1.25, nervous: 1.25, gossip: 1.1, friendly: 1.1, drunk: 0.5, conspiracy: 0.15 };
    function tough(p) { return p.who.temper === "proud" || p.who.temper === "grumpy"; }
    function watchers(p) { return people.filter(function (q) { return q !== p && sees(q, p.x, p.z + 8); }); }

    var robbed = {};                                       // until when they stay away; their pockets stay empty
    function threat(p) {
      var n = watchers(p).length;
      hears(p, pick(L.weapon, p)); p.pose = "up"; p.plan = []; stay(p, 14, { you: true, pose: "up" });
      ask(p, n ? (n === 1 ? "One more would see it." : n + " others would see it.") : "Nobody else is looking.", [
        ["Hold them up", function () { robs(p); }, "in game: crouch, right-click"], ["Only joking", function () { take(""); stops(p, 4); hears(p, pick(L.scared, p)); }]
      ], { kind: "crime" });
    }
    function robs(p) {
      if (robbed[p.id]) { p.plan = []; stay(p, 3, { pose: "up", you: true }); hears(p, "Take it! It's mostly receipts!"); return after(1.2, function () { notice("Nothing left.", "The same one has nothing for an hour."); }); }
      var saw = watchers(p), police = saw.filter(cop)[0];
      robbed[p.id] = clock + 25; if (p.act) endAct("down");
      p.plan = []; stay(p, 2.3, { pose: "up", you: true });
      then(p, function () { p.scared = true; leave(p, true); });
      hears(p, pick(L.give, p));
      honor(mask ? -1 : -2);
      // At night the wallet counts twice: what they had, and the night's share on top.
      var take_ = Math.round(some(50, 200) / 5) * 5, dark_ = nowPart === "night" ? Math.round(take_ * extra("cash") / 100) : 0;
      after(1.1, function () { City.earn(take_, "a hold-up"); });
      if (dark_) after(2, function () { City.earn(dark_, "the night's share"); });
      saw.forEach(function (q) { if (q !== police && !q.act) { q.plan = []; stay(q, 3, { at: p, back: true }); } });
      if (police) {
        police.plan = []; say(police, "Hey! Stop right there!", { loud: true, you: true });
        after(1.1, function () { City.heat(2); my.deed = { what: "villager-robbery", named: true }; City.save(); seen("eyes"); chase(police, p.x); });
        return;
      }
      if (!saw.length) return after(2.4, function () { notice("Behind their back.", "Nobody else looked. In the game the one you robbed may still tell."); seen("eyes"); });
      var best = saw.slice().sort(function (a, b) { return (WILLING[b.who.temper] || 1) - (WILLING[a.who.temper] || 1); })[0];
      var chance = 0.75 * Math.min(1.6, 0.85 + 0.15 * saw.length) * (WILLING[best.who.temper] || 1) * (mask ? 0.7 : 1);
      var calls = Math.random() < chance || (!my.called && best.who.temper !== "conspiracy");
      saw.forEach(function (q, i) {
        if (q === best && calls || q.act) return;
        after(0.5 + i * 0.5, function () {
          if (people.indexOf(q) < 0) return;
          if (q.who.temper === "conspiracy") return say(q, pick(L.nobody, q));
          if (tough(q) || Math.random() < 0.4) say(q, pick(L.shouts, q), { loud: true });
          else { say(q, pick(L.hides, q)); q.plan = []; if (!fixed(q)) leave(q, true); }
        });
      });
      if (calls) after(1.3, function () { if (people.indexOf(best) > -1) call(best); });
      else after(2.6, function () { notice("Somebody saw it and says nothing.", "Not everybody calls the police."); seen("eyes"); });
    }

    // ---- The call: six seconds, and what one can do about it. ----------------------------------------------------------------------------------

    function call(p) {
      my.called = true; City.save();
      p.calling = { left: 6 }; p.plan = []; p.leaves = false; stay(p, 1e6, { pose: "phone", you: true });
      p.button.classList.add("st-calls");
      p.mark.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16"/><circle class="k" cx="20" cy="20" r="16" pathLength="100"/><path d="M15 11h10v18H15z"/></svg>';
      show(p.x); hears(p, pick(mask ? L.masked : L.call, p)); callPlate(p); seen("eyes");
    }
    function callPlate(p) {
      ask(p, first(p.id) + " saw you and is calling the police.", [
        ["Take the phone", function () { take(""); hangUp(p); hears(p, pick(L.taken, p)); City.sound("punch"); runsOff(p); after(1.2, function () { notice("No phone, no call."); }); }, "in game: empty hand"],
        ["Pay $150", function () { pays(p); }, "$150 a star"],
        ["Scare them", function () { scares(p); }, "in game: crouch, weapon"],
        ["Run", function () { away(true); }]
      ], { kind: "call", stays: true });
    }
    function hangUp(p) { p.calling = null; p.mark.textContent = ""; p.button.classList.remove("st-calls"); p.plan = []; if (plateOf && plateOf.kind === "call") shut(); }
    function runsOff(p) { stay(p, 1.6, { you: true }); if (!fixed(p)) then(p, function () { leave(p, true); }); }
    function pays(p) {
      if (p.who.temper === "proud") { hears(p, pick(L.unsold, p)); p.proud = true; return callPlate(p); }
      if (!City.spend(150, "a blind eye")) { notice("You have " + City.dollars(City.cash) + ".", "They want $150."); return callPlate(p); }
      hangUp(p); stay(p, 3, { you: true }); hears(p, pick(L.paid, p));
    }
    function scares(p) {
      take("crossbow");
      if (Math.random() < (tough(p) ? 0.6 : 0.95)) { hangUp(p); hears(p, pick(L.scared, p)); runsOff(p); return after(1.2, function () { notice("They keep it to themselves."); }); }
      hears(p, pick(L.unafraid, p)); callPlate(p);
    }
    function through(p) {
      hangUp(p); stay(p, 2.4, { you: true }); hears(p, pick(L.called, p)); runsOff(p);
      my.deed = { what: "villager-robbery", named: !mask, masked: mask }; City.save();
      if (mask) after(0.7, function () { notice("They saw a mask.", "The police look for somebody without a name."); seen("mask"); });
      else { City.heat(1); if (hiding) City.hide(true); }
      after(2.2, headline);
      after(3, function () { if (City.stars || mask) chase(nearestCop(p.x), p.x); });
    }

    // An officer comes and looks where they last saw you.
    function nearestCop(x) { return people.filter(function (p) { return cop(p) && !p.leaves; }).sort(function (a, b) { return Math.abs(a.x - x) - Math.abs(b.x - x); })[0]; }
    function chase(p, x) {
      if (!p) p = add("officer", cam - 16, 34);
      p.plan = []; p.act = null; x = Math.max(cam + 16, Math.min(cam + span() - 16, x));
      go(p, x, 36, true); stay(p, 2, { looks: true });
      then(p, function () {
        if (City.stars && !hiding) { say(p, "Hey! Stop right there!", { loud: true, you: true }); City.heat(2); toYou(p); ask(p, "He has seen you.", [["Run", function () { away(true); }]], { kind: "call", stays: true }); }
      });
      stay(p, 5, { looks: true });
    }
    var hiding = false;
    function away(yes) {
      hiding = yes; corner.hidden = !yes; stage.classList.toggle("st-away", yes);
      if (yes) { shut(); City.sound("door"); if (City.stars) City.hide(true); corner.querySelector("button").focus({ preventScroll: true }); }
      else { City.hide(false); if (corner.contains(document.activeElement)) { var any = folk.querySelector(".st-one"); if (any) any.focus({ preventScroll: true }); } }
    }
    City.on("stars", function (n) { if (!n && hiding) after(1.4, function () { if (hiding && !City.stars) away(false); }); if (n) seenAs(n > 2 ? "hunted" : "wanted"); });

    function officer(p) {
      p.plan = []; stay(p, 4, { you: true });
      if (City.stars) { say(p, "Hey! Stop right there!", { loud: true, you: true }); City.heat(2); return ask(p, "That was the wrong person to ask.", [["Run", function () { away(true); }]], { kind: "call", stays: true }); }
      hears(p, hold === "crossbow" ? L.police[5] : pick(L.police.slice(0, 5), p));
    }

    // What they make of you without being asked. Once, a moment after something about you changed.
    var changed = { day: 0, masked: 0, look: -99 };
    function seenAs(what) {
      if (!what) return;
      after(1.1, function () {
        if (clock - changed.look < 6) return;
        if ((what === "mask" && !mask) || (what === "weapon" && hold !== "crossbow") || (/ed$/.test(what) && !City.stars) || (what === "wet" && !rain)) return;
        var p = one(people.filter(function (q) { return visible(q, -6) && !q.act && !q.calling && !q.plate && q.id !== "cat" && !cop(q) && !(plateOf && plateOf.p === q); }));
        if (!p) return;
        changed.look = clock;
        p.plan = []; stay(p, 3, { you: true, pose: p.sits ? "sit" : "stand" });
        toYou(p); say(p, pick(L.sees[what] || L.greet[nowPart], p));
        if (what === "mask") seen("mask");
      });
    }

    // ---- Scenes that begin by themselves. ---------------------------------------------------------------------------------------------------

    var act = null, idle = 0, rest = 0, lastAct = "", steps = 0;
    function free(p) { return visible(p, 4) && !p.act && !p.calling && !fixed(p) && !p.sits && !cop(p) && p.id !== "cat" && p.id !== "drunk" && !/^guest/.test(p.id) && !(plateOf && plateOf.p === p) && !p.watched; }
    function nextAct() {
      if (act || calm || plateOf || hiding || rain) return;
      if ((nowPart === "night" || nowPart === "evening") && lastAct !== "lamp" && (find("drunk") || nowPart === "evening") && inView(POST, -8)) return lamp();
      if (lastAct !== "cat" && steps) { lastAct = "cat"; rest = clock + 12; return cat(); }
      brawl();
    }
    function cat() {
      if (find("cat")) return;
      var way = Math.random() < 0.5, p = add("cat", way ? cam - 10 : cam + span() + 10, 40);
      go(p, cam + span() * some(0.35, 0.65), 40); stay(p, 2.4, { pose: "sit", you: true }); leaveCat(p, way);
    }
    function leaveCat(p, way) { var r = way === undefined ? p.x > cam + span() / 2 : way; go(p, r ? cam + span() + 14 : cam - 14, 40, true); then(p, function () { drop(p); }); }

    function brawl() {
      var two = people.filter(free).sort(function (a, b) { return Math.abs(a.x - cam - span() / 2) - Math.abs(b.x - cam - span() / 2); });
      while (two.length < 2) { var id = ["guest3", "guest1", "guest2"].filter(function (n) { return !find(n); })[two.length]; if (!id) return; two.push(add(id, two.length ? cam - 14 : cam + span() + 14, 34)); }
      var a = two[0], b = two.filter(function (p) { return p !== a && p.who.human !== a.who.human; })[0] || two[1], ringed = !steps || Math.random() < 0.6, x = clearing([-8, 8].concat(ringed ? RING.map(function (r) { return r[0]; }) : []));
      if (a.x > b.x) { var c = a; a = b; b = c; }
      lastAct = "brawl"; steps++;
      act = { kind: "brawl", two: [a, b], ring: [], from: clock, x: x, ringed: ringed, lines: talkOf(ringed ? L.scene.brawl : L.scene.parking), next: 1e9, at: 0, fight: 0, hits: 0 };
      two = [[a, -8], [b, 8]];
      two.forEach(function (q) { var p = q[0]; p.act = act; p.plan = []; go(p, x + q[1], 35, Math.abs(p.x - x) > 60); then(p, function () { act.here = (act.here || 0) + 1; if (act.here === 2) act.next = clock + 0.3; }); stay(p, 90, { at: p === a ? b : a }); });
    }
    var RING = [[-24, 24], [24, 25], [-36, 31], [36, 32]];
    // The place in view where the fewest of those who stay put would be hidden.
    function clearing(spots) {
      var stay_ = people.filter(function (q) { return !q.leaves && (fixed(q) || q.sits || /^guest|officer|drunk/.test(q.id)); }).map(goal), best = 0, least = 1e9, mid = cam + span() / 2;
      for (var x = Math.max(44, cam + 28); x <= Math.min(WIDE - 44, cam + span() - 28) || best === 0; x += 3) {
        var bad = Math.abs(x - mid) / span() * 6;
        spots.forEach(function (s, i) { stay_.forEach(function (q) { bad += Math.max(0, 13 - Math.abs(x + s - q)) * (i < 2 ? 3 : 1); }); });
        if (bad < least) { least = bad; best = x; }
      }
      return best;
    }
    function gather() {
      var spots = RING, who = people.filter(free).slice(0, 4);
      if (who.length < 2) ["guest2", "guest3", "guest1"].forEach(function (id, i) { if (who.length < 2 + (span() > 120) && !find(id)) who.push(add(id, i % 2 ? cam - 14 : cam + span() + 14, 30)); });
      who.sort(function (a, b) { return a.x - b.x; });
      spots = spots.filter(function (s) { return inView(act.x + s[0], -5) && !people.some(function (q) { return !q.act && !free(q) && Math.abs(goal(q) - act.x - s[0]) < 10; }); }).slice(0, who.length).sort(function (a, b) { return a[0] - b[0]; });
      who.slice(0, spots.length).forEach(function (p, i) { p.act = act; act.ring.push(p); p.plan = []; go(p, act.x + spots[i][0], spots[i][1], true); stay(p, 60, { at: { x: act.x, z: 35 }, pose: "cheer" }); });
    }
    function lamp() {
      var p = find("drunk") || add("drunk", cam - 14, 30);
      lastAct = "lamp"; steps++;
      act = { kind: "lamp", two: [p], ring: [], from: clock, x: POST, lines: talkOf(L.scene.lamp), next: 1e9, at: 0, fight: 0, hits: 0 };
      p.act = act; p.plan = [];
      go(p, POST + 10, 12); then(p, function () { if (act) act.next = clock + 0.4; }); stay(p, 90, { at: { x: POST, z: 6 } });
    }
    function playAct() {
      var a = act, one_ = a.two[0], two = a.two[1];
      if (!a.two.every(function (p) { return people.indexOf(p) > -1; })) return endAct("down");
      if (clock - a.from > 45) return endAct("down");
      if (clock < a.next) return;
      if (a.at < a.lines.length) {
        var p = a.kind === "lamp" ? one_ : a.two[a.at % 2];
        say(p, a.lines[a.at], { loud: a.at > 1 }); a.at++; a.next = clock + 2;
        if (a.at === 2 && a.ringed) gather();
        if (a.at === a.lines.length) a.fight = clock + 2;
        return;
      }
      if (clock < a.fight) return;
      a.hits++; a.next = clock + 0.42;
      var hits = a.two[a.hits % a.two.length], other = a.two[(a.hits + 1) % a.two.length];
      a.two.forEach(function (q) { q.pose = "fight"; q.plan = []; stay(q, 9, { at: a.kind === "lamp" ? { x: POST, z: 6 } : q === one_ ? two : one_, pose: "fight" }); q.punch = q === hits ? 1 : 0; });
      if (a.hits % 2) { City.sound("punch", { rate: some(0.85, 1.2) }); if (a.kind === "brawl") other.shove = other === one_ ? -3 : 3; }
      if (a.hits % 7 === 3) say(hits, pick(a.kind === "lamp" ? L.act.lamp : a.hits % 2 ? L.act.hit : L.act.miss, hits, true));
      else if (a.hits % 5 === 2 && a.ring.length) { var c = one(a.ring); say(c, pick(L.act.cheer, c, true), { fill: { name: called(a.two) } }); }
      if (a.hits === 9 && a.kind === "brawl" && (steps < 2 || Math.random() < 0.35)) comes();
      if (a.hits > (a.cop ? 30 : a.kind === "lamp" ? 12 : 19)) endAct("down");
    }
    // Whoever of them has a name is cheered on by it.
    function called(two) { var named = two.filter(function (p) { return L.who[p.id]; }); return named.length ? first(one(named).id) : "Lefty"; }
    function comes() {
      if (!act || act.cop) return;
      var p = nearestCop(act.x) || add("officer", act.x > cam + span() / 2 ? cam - 14 : cam + span() + 14, 40);
      act.cop = p; p.plan = []; p.act = act;
      go(p, act.x + (p.x < act.x ? -17 : 17), 41, true); then(p, function () { if (act) endAct("police"); }); stay(p, 3, {});
    }
    function endAct(how) {
      var a = act, all;
      if (!a) return;
      act = null; rest = clock + 14; idle = 0;
      all = a.two.concat(a.ring, a.cop || []).filter(function (p) { return people.indexOf(p) > -1; });
      all.forEach(function (p) { p.act = null; p.plan = []; p.punch = 0; p.pose = "stand"; });
      if (plateOf && plateOf.kind === "act") shut();
      var x = a.two[0], y = a.two[1] || a.two[0];
      if (how === "police") { if (a.cop) { say(a.cop, pick(L.act.police, a.cop), { loud: true }); stay(a.cop, 3, { at: x }); } a.two.forEach(function (p) { stay(p, 3, { at: a.cop }); }); after(1.6, function () { say(x, pick(L.act.broken_up, x)); }); }
      else if (how === "stepped") a.two.forEach(function (p) { stay(p, 3.5, { you: true }); });
      else if (how === "water") stay(x, 4, { you: true, hold: "coffee" });
      else {
        stay(y, 3.5, { pose: "lie" }); stay(y, 1.6, {}); City.sound("slam", { rate: 1.3 });
        if (a.two[1]) { stay(x, 4, { pose: "cheer" }); say(x, pick(L.act.win, x)); }
        after(3.7, function () { if (people.indexOf(y) > -1) say(y, pick(a.kind === "lamp" ? L.act.lamp_lost : L.act.up, y)); });
      }
      a.ring.forEach(function (p, i) { stay(p, 1.5 + i * 0.7, { at: x }); });
    }
    function actPlate(p) {
      var a = act;
      if (!a) return;
      seen("scene");
      var list = [
        ["Step in", function () { if (act !== a) return; var q = a.two[0]; endAct("stepped"); hears(q, pick(L.act.stepped_in, q)); if (changed.stepped !== 3) { changed.stepped = (changed.stepped || 0) + 1; honor(1); after(1.4, function () { notice("Honor +1.", "Three times a day, in the game."); }); } }],
        ["Cheer", function () { if (act !== a) return; var c = a.ring[0] || a.two[0]; say(c, pick(L.act.cheer, c), { fill: { name: called(a.two) } }); a.ring.forEach(function (q) { q.pose = "cheer"; }); }, "it won't help"],
        ["Call the police", function () { if (act === a) { if (a.kind === "lamp") { a.cop = null; } comes(); } }],
        ["Just watch", function () {}]
      ];
      if (a.kind === "lamp") list[1] = ["Buy him a water", function () { if (act !== a) return; if (!City.spend(5, "a water")) return notice("A water is $5.", "You have " + City.dollars(City.cash) + "."); var q = a.two[0]; endAct("water"); hears(q, pick(L.act.water, q)); honor(1); }, "$5"];
      ask(p, a.kind === "lamp" ? "He is losing to a lamp post." : called(a.two) === "Lefty" ? "Two people disagree." : called(a.two) + " and somebody else disagree.", list, { kind: "act" });
    }

    // ---- What everybody does when nobody asks. --------------------------------------------------------------------------------------------------

    function fixed(p) { return p.id === "marigold" || p.id === "ed" || p.id === "tiny" || p.id === "stranger" || cop(p) && !!City.stars; }
    // Somewhere on the pavement, more often where somebody looks.
    // Of a few places the first where nobody stands or is going to: nobody hides anybody for long.
    function spot(p) {
      var best = 0, most = -1;
      for (var i = 0; i < 14 && most < 15; i++) {
        var x = Math.random() < 0.75 ? Math.max(10, Math.min(WIDE - 10, cam + some(-0.05, 1.05) * span())) : some(10, WIDE - 10), free_ = room(x, p);
        if (free_ > most) { most = free_; best = x; }
      }
      return best;
    }
    function goal(q) { for (var i = q.plan.length - 1; i >= 0; i--) if (q.plan[i].x !== undefined) return q.plan[i].x; return q.x; }
    function room(x, p) { return people.reduce(function (d, q) { return q === p || q.leaves ? d : Math.min(d, Math.abs(goal(q) - x)); }, 99); }
    function post(p, x, z, yaw, sec, how) { if (Math.abs(p.x - x) + Math.abs(p.z - z) > 3) go(p, x, z); stay(p, sec, Object.assign({ yaw: yaw }, how)); }
    var ownWay = {
      marigold: function (p) { post(p, 77, 17, one([-14, 10, 26]), some(5, 9), { hold: "flowers", looks: true }); if (Math.random() < 0.45) then(p, function () { calls(p); }); },
      ed: function (p) { post(p, 190, 16, one([-24, 0, 18]), some(5, 9), { hold: "news", looks: true }); if (Math.random() < 0.45) then(p, function () { calls(p); }); },
      dustin: function (p) { go(p, spot(p), some(26, 42)); stay(p, some(3.5, 6), { pose: "sweep", hold: "broom", yaw: one([-30, 34]) }); },
      edna: function (p) { if (Math.random() < 0.5) glass(p); else { go(p, spot(p), some(20, 32)); stay(p, some(3, 5), { hold: "pad", looks: true }); } },
      cordelia: function (p) { if (Math.random() < 0.65) glass(p); else { go(p, spot(p), some(22, 30)); stay(p, some(2, 4), { looks: true }); } },
      pip: function (p) {
        if (p.hold === "parcel" || !p.met) { p.met = 1; p.hold = "parcel"; var d = one(["house", "shop"]); go(p, DOORS[d][0], 14); then(p, function () { opened[d] = clock + 1.6; creak(); }); stay(p, 1.4, { yaw: 180, pose: "give" }); then(p, function () { p.hold = ""; }); stay(p, 0.8, { yaw: 20 }); }
        else { go(p, edge(p, Math.random() < 0.5), some(28, 40), true); then(p, function () { p.hold = "parcel"; }); stay(p, some(1, 4)); }
      },
      olive: function (p) { go(p, spot(p), 42); stay(p, some(3, 5), { hold: "pad", yaw: one([-40, 0, 40]), nod: 20 }); },
      zeke: function (p) { post(p, 236, 22, -12, some(8, 14), { nod: 34, naps: true }); },
      conrad: function (p) { if (rain || nowPart === "night") { go(p, spot(p), some(18, 30)); stay(p, some(3, 6), { looks: true }); } else { if (!p.sits) { go(p, BENCH, 17); then(p, function () { p.sits = true; p.z = 9; dirty = true; }); } stay(p, some(6, 10), { pose: "sit", yaw: some(-14, 14), looks: true }); } },
      walt: function (p) { go(p, spot(p), some(28, 40)); stay(p, some(2, 5), { looks: true }); },
      cora: function (p) { go(p, edge(p, p.x < cam + span() / 2), some(34, 42), true); stay(p, some(1, 3), {}); },
      tiny: function (p) { post(p, 270, 17, one([10, 34]), some(6, 10), { looks: true }); if (Math.random() < 0.3) then(p, function () { calls(p); }); },
      drunk: function (p) { go(p, spot(p), some(20, 38)); stay(p, some(1.5, 3), { sways: true }); if (Math.random() < 0.6) then(p, function () { say(p, pick(Math.random() < 0.6 ? L.hiccup : L.bin, p, true)); }); },
      officer: function (p) { go(p, spot(p), some(34, 42)); stay(p, some(2, 4), { looks: true }); if (Math.random() < 0.25) then(p, function () { say(p, pick(L.police.slice(0, 5), p, true)); }); },
      // The second one of the night keeps to the half of the view where the first one isn't.
      officer2: function (p) { var o = find("officer"), left_ = o && goal(o) > cam + span() / 2; go(p, Math.max(10, Math.min(WIDE - 10, cam + span() * (left_ ? some(0.08, 0.4) : some(0.6, 0.92)))), some(34, 42)); stay(p, some(3, 6), { looks: true }); },
      stranger: function (p) { post(p, 8, 26, 26, some(4, 7), { looks: true }); },
      cat: function (p) { leaveCat(p); }
    };
    ["guest1", "guest2", "guest3"].forEach(function (id) { ownWay[id] = function (p) {
      if (OUT[nowPart].indexOf(id) < 0) return leave(p);
      var at = people.filter(function (q) { return /^guest/.test(q.id) && !q.leaves && q.n < p.n; }).length;
      // Nobody moves up before the place in front is empty.
      var x = LINE.slice(at).filter(function (l) { return people.every(function (q) { return q === p || Math.abs(q.x - l) > 8 && (q.leaves || Math.abs(goal(q) - l) > 8); }); })[0];
      post(p, x || p.x, 27, -46, some(3, 6), { looks: true });
    }; });
    function glass(p) { var x = one(GLASS.filter(function (g) { return room(g, p) > 11; })); if (!x) { go(p, spot(p), some(22, 34)); return stay(p, some(2, 4), { looks: true }); } go(p, x, 13); stay(p, some(4, 7), { yaw: 180 + some(-16, 16), nod: 8 }); }

    function think(p) {
      // Whoever was stopped on the way out goes on leaving.
      if (p.leaves) { p.leaves = false; return leave(p, p.scared); }
      if (calm) return stay(p, 1e6, { still: true, pose: p.id === "conrad" && !rain && nowPart !== "night" ? "sit" : "stand" });
      if (rain && !umbrella(p) && p.id !== "tiny" && !cop(p)) {
        var dry = ROOF.filter(function (x) { return !people.some(function (q) { return q !== p && q.roof === x; }); });
        if (p.roof === undefined && dry.length) p.roof = dry.sort(function (a, b) { return Math.abs(a - p.x) - Math.abs(b - p.x); })[0];
        // Back under it, too, when a scene has called them away.
        if (p.roof !== undefined) { if (Math.abs(p.roof - p.x) + Math.abs(p.z - 13) > 3) go(p, p.roof, 13, true); stay(p, some(3, 6), { looks: true }); if (Math.random() < 0.3) then(p, function () { say(p, pick(L.rain, p, true)); }); return; }
        return leave(p, true);
      }
      p.roof = undefined;
      ownWay[p.id](p);
    }
    function umbrella(p) { return !!p.who.umbrella; }

    var HOME = { marigold: [77, 17], ed: [190, 16], tiny: [270, 17], zeke: [236, 22], conrad: [BENCH, 9], stranger: [8, 26], guest1: [LINE[0], 27], guest2: [LINE[1], 27], guest3: [LINE[2], 27] };
    // Who belongs onto the street now. Whoever doesn't, leaves; whoever does, comes from where nobody looks.
    function cast(weatherOnly) {
      var want = OUT[nowPart].filter(function (id) { return id !== "stranger" || my.errand !== 2; });
      if (my.errand === 1 && want.indexOf("stranger") < 0) want.push("stranger");
      if (rain) want = want.filter(function (id, i) { var w = who(id); return w.umbrella || /tiny|officer|drunk/.test(id) || (id === "stranger" ? my.errand === 1 : i % 2 === 0); });
      people.slice().forEach(function (p) {
        if (p.leaves || p.id === "cat" || p.act || p.calling) return;
        if (want.indexOf(p.id) < 0) { if (plateOf && plateOf.p === p) shut(); if (calm) drop(p); else leave(p); }
        else if (weatherOnly) { p.plan = []; p.sits = false; p.pose = "stand"; if (!rain && p.roof !== undefined) p.roof = undefined; }
      });
      var n = 0;
      want.forEach(function (id) {
        if (find(id)) return;
        var back = people.filter(function (p) { return p.id === id && !p.scared && p.fade === undefined; })[0];
        if (back) { back.leaves = false; back.plan = []; return; }
        if (robbed[id] > clock) return;
        var home = id === "conrad" && (rain || nowPart === "night") ? [128, 20] : HOME[id] || [spot(), some(22, 40)];
        // At the start, with less motion, and wherever nobody looks they are simply there.
        if (!ready || calm || !inView(home[0], 14)) { var p = add(id, home[0], home[1]); if (id === "conrad" && !rain && nowPart !== "night") p.sits = true; if (calm && !HOME[id]) spread(p); }
        else { n++; var r = home[0] > cam + span() / 2; after(n * 0.5, function () { if ((OUT[nowPart].indexOf(id) > -1 || id === "stranger" && my.errand === 1) && !find(id)) add(id, r ? cam + span() + 14 : cam - 14, some(24, 38)); }); }
      });
      dirty = true;
    }
    // Nobody walks: then nobody stands in front of somebody else either.
    function spread(p) { for (var i = 0; i < 12 && people.some(function (q) { return q !== p && Math.abs(q.x - p.x) < 15; }); i++) p.x = 14 + (p.x + 23) % (WIDE - 28); }

    // The doorman decides. In the game every 35 to 75 seconds, here a little sooner.
    var door = 9;
    function doorman() {
      var t = find("tiny"), q = people.filter(function (p) { return /^guest/.test(p.id) && !p.act && !p.leaves; }).sort(function (a, b) { return a.n - b.n; })[0];
      if (clock < door || !t || !q || nowPart !== "night" || Math.abs(q.x - LINE[0]) > 3 || q.plan[0] && q.plan[0].how && q.plan[0].how.you) return;
      door = clock + some(12, 20);
      var yes = Math.random() < 0.6;
      say(t, pick(yes ? L.queue.in : L.queue.no, t)); face(t, q.x, q.z);
      if (yes) { q.plan = []; stay(q, 1); then(q, function () { q.leaves = true; }); enter(q, "club"); then(q, function () { drop(q); }); }
      else after(1.4, function () { if (people.indexOf(q) > -1 && !q.act) { q.n = serial++; q.plan = []; } });
    }

    // Two who are near each other talk; two who meet say hello.
    var chat = 6, met = {};
    function smallTalk() {
      if (clock < chat || act || plateOf) return;
      var near = people.filter(function (p) { return visible(p) && !p.act && !p.calling && !p.bubble && !p.leaves && !cop(p) && p.id !== "cat" && !p.watched && p.plan[0] && p.plan[0].stay && !p.plan[0].how.you; });
      chat = clock + 2;
      for (var i = 0; i < near.length; i++) for (var j = i + 1; j < near.length; j++) {
        if (Math.abs(near[i].x - near[j].x) > 34 || Math.abs(near[i].z - near[j].z) > 22) continue;
        chat = clock + some(13, 20);
        return converse(near[i], near[j], talkOf((rain ? L.chat.rain : L.chat[nowPart]).concat(L.any, L.pass)));
      }
    }
    function converse(a, b, lines) {
      var long = lines.length * 2.1;
      [[a, b], [b, a]].forEach(function (q) { q[0].plan = []; stay(q[0], long + 0.6, { at: q[1], pose: q[0].sits ? "sit" : "stand" }); });
      lines.forEach(function (l, i) { after(i * 2.1 + 0.2, function () { var p = i % 2 ? b : a; if (people.indexOf(a) > -1 && people.indexOf(b) > -1 && !a.act && !b.act && !p.leaves && !(plateOf && (plateOf.p === a || plateOf.p === b))) say(p, l); }); });
    }

    // ---- Every picture. ---------------------------------------------------------------------------------------------------------------------------

    function towards(v, to, by) { return Math.abs(to - v) <= by ? to : v + (to > v ? by : -by); }
    function move(p, dt) {
      var now = p.plan[0], walked = 0;
      p.beat += dt;
      if (p.watched && now && now.x !== undefined && !p.act && !p.leaves && !p.calling && p.waits !== 0) {
        // Under the pointer or the keyboard's frame they wait, but not for ever.
        p.waits = (p.waits === undefined ? 7 : p.waits) - dt; if (p.waits < 0) p.waits = 0;
        toYou(p); p.pose = "stand"; now = null;
      } else if (!p.watched) p.waits = undefined;
      if (now) {
        if (now.fn) { p.plan.shift(); now.fn(p); return; }
        if (now.x !== undefined) {
          var dx = now.x - p.x, dz = now.z - p.z, d = Math.sqrt(dx * dx + dz * dz), fast = now.fast ? 38 : p.id === "drunk" ? (p.act ? 17 : 9) : p.id === "cat" ? 17 : p.id === "cora" ? 30 : 13, go_ = fast * dt;
          if (calm) { p.x = now.x; p.z = now.z; d = 0; }
          if (d <= go_ + 0.1) { p.x = now.x; p.z = now.z; p.side = 0; p.plan.shift(); p.pose = "stand"; p.lookTo = 0; return; }
          if (p.sits) { p.sits = false; p.z = 17; }
          // Round whoever is in the way, on the side where the pavement has room.
          var way = dx > 0 ? 1 : -1, in_ = 0, slow = 1;
          if (d > 14) people.forEach(function (q) { var a = (q.x - p.x) * way; if (q !== p && a > -3 && a < 24 && Math.abs(q.z - p.z) < 9) in_ = q.z < 22 ? 1 : q.z > 35 || q.z > p.z || q.z === p.z && q.n > p.n ? -1 : 1; });
          // Two who go the same way don't walk as one: whoever is behind lets the other go ahead.
          people.forEach(function (q) { var a = (q.x - p.x) * way, n = q.plan[0]; if (q !== p && n && n.x !== undefined && (n.x - q.x) * way > 0 && Math.abs(q.z - p.z) < 16 && (a > 0.5 || a > -0.5 && q.n < p.n) && a < 11) slow = 0.55; });
          go_ *= slow;
          p.side = towards(p.side, in_ * (now.fast ? 22 : 11), dt * 50);
          p.x += dx / d * go_; p.z = Math.max(Math.min(p.z, now.z, 14), Math.min(43, p.z + dz / d * go_ + p.side * dt)); walked = go_;
          p.head = headed(dx, dz); p.to = drawnYaw(dx, dz); p.lookTo = 0; p.nodTo = 0;
          p.pose = p.id === "drunk" ? "drunk" : now.fast || p.id === "cora" ? "run" : "walk";
          p.step = (p.step + go_ / (now.fast || p.id === "cora" ? 40 : 25)) % 1;
        } else {
          var h = now.how;
          if (!now.on) {
            now.on = true;
            p.pose = h.pose || "stand";
            if (h.hold !== undefined) p.hold = h.hold;
            if (h.yaw !== undefined) { p.to = h.yaw; p.head = h.yaw; p.lookTo = 0; }
            if (h.at) { face(p, h.at.x, h.at.z); if (h.back) { p.lookTo = 0; } }
            if (h.still) { p.to = some(-24, 24); p.head = p.to; }
            p.nodTo = h.nod || 0;
          }
          if (h.you) toYou(p); else if (h.at) face(p, h.at.x, h.at.z);
          if (h.fades) p.fade = Math.max(0, p.fade - dt * 3);
          if (h.looks && !p.watched && Math.floor(p.beat / 2.6) !== p.glance) { p.glance = Math.floor(p.beat / 2.6); p.lookTo = one([-34, 0, 0, 26, 40]); }
          if (h.pose === "sweep" || h.pose === "cheer" || h.sways) p.step = (p.step + dt * (h.sways ? 0.35 : 0.9)) % 1;
          if (p.watched && !h.at) { p.lookTo = Math.max(-72, Math.min(72, -p.to)); if (!h.naps) p.nodTo = 0; }
          // Something starts right where they stand: they step aside.
          if (!p.act && !p.watched && !p.sits && !h.you && !fixed(p) && people.some(function (q) { return q.act && q.plan[0] && q.plan[0].stay && Math.abs(q.x - p.x) < 8 && Math.abs(q.z - p.z) < 7; })) now.stay = 0;
          if ((now.stay -= dt) <= 0) { p.plan.shift(); if (!p.plan.length) p.nodTo = 0; }
        }
      } else if (!p.watched || p.waits === 0 || !p.plan.length) think(p);
      if (p.shove) p.shove = towards(p.shove, 0, 11 * dt);
      var spin = calm ? 999 : 460 * dt;
      p.yaw = towards(p.yaw, p.to, Math.max(spin * 0.2, Math.abs(p.to - p.yaw) * Math.min(1, dt * 11)));
      p.look = towards(p.look, Math.max(-75, Math.min(75, p.lookTo)), calm ? 999 : 300 * dt);
      p.nod = towards(p.nod, p.nodTo, calm ? 999 : 120 * dt);
      if (p.pet) heel(p, dt, walked);
    }
    function heel(p, dt) {
      var d = p.pet, to = p.x - (p.to >= 0 ? 13 : -13), dx = to - d.x, dz = p.z + 4 - d.z, far = Math.sqrt(dx * dx + dz * dz), by = Math.min(far, (far > 20 ? 34 : 14) * dt);
      if (calm) { d.x = to; d.z = p.z + 4; far = 0; }
      d.beat += dt;
      if (far > 1.5) { d.x += dx / far * by; d.z += dz / far * by; d.yaw = towards(d.yaw, drawnYaw(dx, dz), 400 * dt); d.step = (d.step + by / 12) % 1; d.pose = "walk"; } else { d.pose = "sit"; d.yaw = towards(d.yaw, p.to >= 0 ? 40 : -40, 200 * dt); }
    }
    function poseOf(p) {
      var o = { do: p.pose, yaw: p.yaw, look: p.look, nod: p.nod, step: p.step, t: calm ? 0 : 0.5 + 0.5 * Math.sin(p.beat * 1.7), hold: p.hold };
      if (p.pose === "fight") o.t = p.punch ? 1 : 0;
      if (p.pose === "sweep") o.do = "stand";
      if (p.pose === "sit" || p.pose === "lie" || p.pose === "fight" || p.pose === "cheer" || p.pose === "up" || p.pose === "phone") o.hold = "";
      else if (rain && umbrella(p) && p.hold !== "parcel") o.hold = "umbrella";
      if (p.pose === "phone" && rain && umbrella(p)) o.hold = "umbrella";
      if (p.fade !== undefined && p.fade < 0.02) o.gone = true;
      return o;
    }
    function shadow(x, z, w, h) {
      var X = (x - cam) * k, Y = top() + (FOOT + z * S) * k;
      g.beginPath(); g.moveTo(X - w * k, Y + 0.9 * k); g.lineTo(X + w * k, Y + 0.9 * k); g.lineTo(X + (w + h * 0.5) * k, Y - (0.7 + h * 0.22) * k); g.lineTo(X + (h * 0.5 - w) * k, Y - (0.7 + h * 0.22) * k); g.fill();
    }
    // Only what is new is told to the browser.
    function put(e, what, value) { var was = e.was || (e.was = {}); if (was[what] !== value) { was[what] = value; e.style[what] = value; } }
    function place(b, x, z, w, h) {
      var bw = Math.max(44, w * k), bh = Math.max(44, h * k), X = x * k - bw / 2, Y = top() + (FOOT + z * S) * k - bh + 2 * k;
      put(b, "width", Math.round(bw) + "px"); put(b, "height", Math.round(bh) + "px"); put(b, "zIndex", String(Math.round(z)));
      put(b, "transform", "translate(" + X.toFixed(1) + "px," + Y.toFixed(1) + "px)");
    }
    var drops = [];
    function pour(dt) {
      var n = Math.round(W / 13);
      while (drops.length < n) drops.push({ x: Math.random() * W * 1.2, y: Math.random() * H, v: some(620, 860) });
      drops.length = n;
      g.strokeStyle = night > 0.5 ? "rgba(170,190,255,.42)" : "rgba(235,242,255,.6)"; g.lineWidth = 1.6; g.beginPath();
      drops.forEach(function (d) {
        if (!calm) { d.y += d.v * dt; d.x -= d.v * dt * 0.2; }
        if (d.y > H * (0.72 + (d.v % 7) / 25)) { g.moveTo(d.x - 4, d.y); g.lineTo(d.x + 4, d.y); d.y = -20; d.x = Math.random() * W * 1.2; return; }
        g.moveTo(d.x, d.y); g.lineTo(d.x - 3.4, d.y + 17);
      });
      g.stroke();
    }

    function draw(dt) {
      g.setTransform(dots, 0, 0, dots, 0, 0); g.clearRect(0, 0, W, H);
      Object.keys(opened).forEach(function (d) {
        var o = DOORS[d]; if (opened[d] < clock) return;
        var shutting = Math.min(1, (opened[d] - clock) / 0.3), x = (o[1] - cam) * k, w = (o[2] - o[1]) * k * shutting, y = top() + (FOOT - o[4] * C) * k, h = (o[4] - o[3]) * C * k;
        g.fillStyle = night > 0.5 ? (d === "club" ? "#ff5a9a" : "#ffc45a") : "#1a1722"; g.fillRect(x, y, w, h); g.strokeStyle = "#0b0a0d"; g.lineWidth = 0.7 * k; g.strokeRect(x, y, w, h);
      });
      var all = people.slice();
      people.forEach(function (p) { if (p.pet) all.push(p.pet); });
      if (spoon) all.push(spoon);
      all.sort(function (a, b) { return a.z - b.z; });
      g.fillStyle = night > 0.5 ? "rgba(6,5,20,.42)" : "rgba(40,24,70,.34)";
      all.forEach(function (p) { if (inView(p.x, 14) && !p.sits && p.fade === undefined) shadow(p.x, p.z, p.id === "cat" ? 3 : p.id === "dog" ? 4 : p.body.name === "thing" ? 1.4 : p.pose === "lie" ? 13 : 5, p.id === "cat" || p.id === "dog" ? 3 : p.body.name === "thing" ? 1 : p.pose === "lie" ? 2 : 9); });
      g.setTransform(1, 0, 0, 1, 0, 0);
      var scale = k * dots;
      Folk.begin(2.5);
      all.filter(function (p) { p.pic = inView(p.x, 20); return p.pic; }).sort(function (a, b) { return b.body.late - a.body.late; }).forEach(function (p) {
        var pose = p.body.name === "thing" ? { do: "stand", hold: "spoon", yaw: 30, nod: 0, tilt: -62 } : p.id === "dog" ? { do: p.pose, yaw: p.yaw, step: p.step, t: Math.abs(p.beat % 0.8 - 0.4) * 2.5 } : poseOf(p);
        if (pose.gone) p.pic = false; else p.body.draw(pose, scale, lightAt(p.x));
      });
      all.forEach(function (p) {
        if (!p.pic) return;
        if (p.fade !== undefined) g.globalAlpha = p.fade;
        p.body.put(g, (p.x + (p.shove || 0) - cam) * scale, top() * dots + (FOOT + p.z * S) * scale);
        g.globalAlpha = 1;
      });
      if (rain) { g.setTransform(dots, 0, 0, dots, 0, 0); pour(dt); }
      put(world, "transform", "translate3d(" + (-cam * k).toFixed(1) + "px,0,0)"); put(folk, "transform", world.style.transform);
      // What is far away moves less.
      put(far, "transform", "translate3d(" + ((172 + cam * 0.14) * k).toFixed(1) + "px,0,0)");
    }
    // The notes at the upper edge: left, top, right, bottom.
    function edges() {
      return boxes = [done, fame, tell, sign].filter(function (e) { return !e.hidden && (e !== sign || signAt >= 0) && (e !== tell || tellGone && stage.classList.contains("st-asks")); }).map(function (e) {
        var x = e.offsetLeft - (e === tell ? e.offsetWidth / 2 : 0); return [x - 8, e.offsetTop - 8, x + e.offsetWidth + 8, e.offsetTop + e.offsetHeight + 8];
      });
    }
    function tallness(p) { return p.pose === "lie" ? 12 : p.id === "tiny" ? 41 : p.who.human ? 32 : 37; }
    function bubbles() {
      var taken = [], notes = boxes || edges(), heads = people.filter(function (q) { return q.id !== "cat" && q.pose !== "lie" && q.fade === undefined && inView(q.x, 4); }).map(function (q) {
        return [(q.x - cam - 4.5) * k, top() + (FOOT + q.z * S - (tallness(q) - (q.sits ? 9 : 0)) * C) * k, (q.x - cam + 4.5) * k];
      });
      people.filter(function (p) { return p.bubble; }).sort(function (a, b) { return b.born - a.born; }).forEach(function (p) {
        if (clock > p.until || p.fade === 0) return hush(p);
        var x = (p.x - cam) * k, y = top() + (FOOT + p.z * S - tallness(p) * C) * k - p.high - (p.calling ? 74 : p.button.classList.contains("st-asking") ? 44 : hold === "crossbow" ? 30 : 14);
        var X = Math.max(8, Math.min(W - p.wide - 8, x - p.wide / 2)), own_ = y;
        // Not over the face of whoever stands behind them, as long as there is room above.
        heads.forEach(function () { heads.forEach(function (h) { if (X < h[2] && X + p.wide > h[0] && y < h[1] + 8 * k && y + p.high + 6 > h[1] && h[1] - p.high - 12 > 6) y = h[1] - p.high - 12; }); });
        if (x < -10 || x > W + 10) { p.bubble.style.visibility = "hidden"; return; }
        taken.forEach(function (t) { if (X < t[0] + t[2] + 6 && X + p.wide + 6 > t[0] && y < t[1] + t[3] + 12 && y + p.high + 12 > t[1]) y = t[1] - p.high - 14; });
        if (y < 6) { if (taken.some(function (t) { return X < t[0] + t[2] && X + p.wide > t[0] && 6 + p.high > t[1]; })) { p.bubble.style.visibility = "hidden"; return; } y = 6; }
        // Beside the notes, or below them.
        notes.forEach(function (n) {
          if (X >= n[2] || X + p.wide <= n[0] || y >= n[3] || y + p.high <= n[1]) return;
          var side = n[0] < W / 3 ? n[2] : n[0] - p.wide;
          if (side >= 8 && side + p.wide <= W - 8 && Math.abs(side + p.wide / 2 - x) < p.wide / 2 + 20) X = side; else y = n[3];
        });
        if (taken.some(function (t) { return X < t[0] + t[2] && X + p.wide > t[0] && y < t[1] + t[3] && y + p.high > t[1]; })) { p.bubble.style.visibility = "hidden"; return; }
        taken.push([X, y, p.wide, p.high]);
        p.bubble.style.visibility = "";
        p.bubble.style.transform = "translate(" + X.toFixed(1) + "px," + y.toFixed(1) + "px)";
        p.bubble.style.setProperty("--drop", Math.max(0, own_ - y).toFixed(0) + "px");
        p.bubble.style.setProperty("--tail", Math.max(10, Math.min(p.wide - 18, x - X - 5)).toFixed(0) + "px");
      });
    }

    var before = 0, beating = false, pace = 0.016, looked = 0, refill = 9;
    function tick(t) {
      if (!beating) return;
      City.frame(tick);
      var took = Math.max(0, (t - before) / 1000), dt = Math.min(0.05, took); before = t;
      if (!dt) return;
      // A device that can't keep up gets coarser dots, not fewer pictures.
      pace += (Math.min(0.2, took) - pace) * 0.02;
      if (pace > 0.023 && dots > 1 && clock > 3) { fine = Math.max(1, dots - 0.5); pace = 0.016; measure(); }
      clock += dt; idle += dt;
      nightfall();
      if (glideTo !== null) gliding(dt);
      else if (runs) { var h = hour + dt * 0.45; if (h >= 28.9) h = 5; hour = h; if (Math.abs(h - shown) > 0.24) { shown = h; setHourText(h); } }
      if (Math.abs(camTo - cam) > 0.05) { cam += (camTo - cam) * Math.min(1, dt * 7); shine2(); } else cam = camTo;
      var due = later.filter(function (l) { return l.at <= clock; });
      if (due.length) { later = later.filter(function (l) { return l.at > clock; }); due.forEach(function (l) { l.fn(); }); }
      people.slice().forEach(function (p) { if (people.indexOf(p) > -1) move(p, dt); });
      if (act) playAct(); else if (idle > 10 && clock > rest) nextAct();
      doorman(); smallTalk();
      if (clock > refill) { refill = clock + 9; cast(); }
      people.forEach(function (p) {
        if (!p.calling) return;
        p.calling.left -= dt;
        var ring = p.mark.querySelector(".k"); if (ring) ring.style.strokeDashoffset = (100 - Math.max(0, p.calling.left) / 6 * 100).toFixed(1);
        if (p.calling.left <= 0) through(p);
      });
      if (plateOf && clock > plateOf.ends) shut();
      if (plateOf && plateOf.p && plateOf.kind === "talk" && plateOf.p.plan[0] && plateOf.p.plan[0].stay !== undefined) plateOf.p.plan[0].stay = Math.max(plateOf.p.plan[0].stay, 1.5);
      if (tellGone && clock > tellGone) { tellGone = 0; boxes = null; tell.classList.remove("on"); }
      if (doneGone && clock > doneGone && document.activeElement !== done) { doneGone = 0; boxes = null; done.hidden = true; }
      draw(dt); bubbles();
      people.forEach(function (p) {
        var off = !inView(p.x, 60) && document.activeElement !== p.button || p.fade !== undefined;
        if (p.button.hidden !== off) p.button.hidden = off;
        if (!off) place(p.button, p.x, p.z, p.pose === "lie" ? 26 : p.id === "cat" ? 12 : 15, p.pose === "lie" ? 12 : p.id === "cat" ? 12 : p.id === "tiny" ? 41 : p.who.human ? 32 : 37);
      });
      if (clock - looked > 0.2) {
        looked = clock;
        var target = plateOf && plateOf.kind === "crime" ? plateOf.p : null, x = target ? target.x : cam + span() / 2, z = target ? target.z + 8 : 44;
        people.forEach(function (p) { p.button.classList.toggle("st-sees", hold === "crossbow" && p !== target && sees(p, x, z)); });
        var s = find("stranger"); if (s) { var asking = my.errand !== 2; s.button.classList.toggle("st-asking", asking); if (!s.calling) s.mark.textContent = asking ? "?" : ""; }
        left.classList.toggle("off", camTo <= 0.5); right.classList.toggle("off", camTo >= WIDE - span() - 0.5);
      }
    }
    var shown = 0, lightAge = 0;
    function setHourText(h) { setHour(h); dial(Math.floor(h * 2) / 2); }
    function shine2() { if (clock - lightAge > 0.2) { lightAge = clock; shine(); drawOwn(); } }

    // ---- Hands: dragging the street along, and falling asleep when nobody looks. --------------------------------------------------------------------

    function touched() { idle = 0; if (plateOf) plateOf.ends = Math.max(plateOf.ends, clock + 14); }
    var drag = null, dragged = false;
    stage.addEventListener("pointerdown", function (e) { if (e.button || plate.contains(e.target)) return; touched(); dragged = false; drag = { x: e.clientX, cam: camTo, id: e.pointerId, v: 0 }; });
    window.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var by = e.clientX - drag.x;
      if (!dragged && Math.abs(by) < 9) return;
      dragged = true; stage.classList.add("st-drags");
      camTo = hem(drag.cam - by / k); cam += (camTo - cam) * 0.6;
    });
    ["pointerup", "pointercancel"].forEach(function (n) { window.addEventListener(n, function () { drag = null; stage.classList.remove("st-drags"); setTimeout(function () { dragged = false; }, 0); }); });
    root.addEventListener("keydown", function (e) { touched(); if (e.key === "Escape" && plateOf) { shut(); } });

    var near = false;
    function wake() {
      var yes = near && !document.hidden;
      if (yes === beating) return;
      beating = yes;
      if (yes) { before = performance.now(); City.frame(tick); }
    }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (all) {
      var now = all[all.length - 1]; near = now.isIntersecting; wake();
      if (now.intersectionRatio < 0.6 || changed.hello) return;
      changed.hello = 1; seenAs(my.honor >= WARM && my.name ? "good" : my.honor <= -WARM ? "bad" : my.seen.length ? "greet" : "new");
    }, { threshold: [0, 0.6] }).observe(stage); else near = true;
    document.addEventListener("visibilitychange", wake);
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(stage); else window.addEventListener("resize", measure);
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", function () { calm = City.calm; people.slice().forEach(function (p) { p.plan = []; }); });

    measure();
    cam = camTo = hem(span() > 150 ? 62 : 52);
    setHour(hour); fameText(); cast(); ready = true;
    wake();
    root.classList.add("st-ready");
    // For whoever looks after this page: window.Street in the console shows what is going on.
    window.Street = { people: people, get act() { return act; }, hour: setHour, rain: weather, scene: function (n) { lastAct = n === "lamp" ? "brawl" : "lamp"; if (n === "cat") cat(); else if (n === "lamp") lamp(); else brawl(); }, look: function (x) { camTo = cam = hem(x); }, get state() { return { hour: hour, cam: cam, k: k, awake: beating, clock: clock }; } };
  }
})();
