// The showroom: what stands in the bag can be put on a plate, turned by hand, heard, and bought with what one made on the
// page. The views are drawn beforehand, thirty all round in one picture (img/turn-<id>.webp), and fetched when looked at.
(function () {
  "use strict";
  var City = window.City, room = document.querySelector(".show"), slots = [].slice.call(document.querySelectorAll(".slots li"));
  if (!City || !room || !slots.length) return;

  // id: price, views all round?, the line, the facts [name, value, blocks of 20], horn's pitch, how far it reaches from the middle
  var THINGS = {
    room: { price: 150, key: "Rent it", line: "A bed, a door and a neighbour who hears everything.", facts: [["Due", "Every week"]] },
    cart: { price: 2500, turns: 1, line: "Everybody starts with lemonade.", facts: [["Per customer", "$34"]], wide: 30 },
    horse: { price: 20000, turns: 1, line: "Goes everywhere, also where no road does.", facts: [["Seats", "1"], ["Fuel", "Grass"]], wide: 30, long: 23, side: 8 },
    sedan: { price: 25000, turns: 1, line: "The car to start with. Nobody looks twice.", facts: [["Top speed", "90 MPH", 14], ["Seats", "4"]], horn: 1 },
    hauler: { price: 60000, turns: 1, line: "A pickup that takes a beating.", facts: [["Top speed", "83 MPH", 13], ["Seats", "4"]], horn: 0.72 },
    gt: { price: 250000, turns: 1, line: "Open, fast, fragile.", facts: [["Top speed", "113 MPH", 17], ["Seats", "2"]], horn: 1.26 },
    mauler: { price: 400000, turns: 1, line: "The fastest, and the hardest to steer.", facts: [["Top speed", "129 MPH", 20], ["Seats", "4"]], horn: 0.84 },
    villa: { price: 12000000, line: "A gate, a pool, and people who want to see the inside.", facts: [] },
    bank: { price: 1000000000, line: "Every robbery after this one is an inside job.", facts: [] }
  };
  function el(tag, name, into, text) {
    var e = document.createElement(tag);
    if (name) e.className = name;
    if (text) e.textContent = text;
    if (into) into.appendChild(e);
    return e;
  }
  var order = [];
  slots.forEach(function (li) {
    var img = li.querySelector("img"), id = (/item-(\w+)\./.exec(img.getAttribute("src")) || [])[1], thing = THINGS[id];
    if (!thing) return;
    var b = el("button");
    b.type = "button";
    while (li.firstChild) b.appendChild(li.firstChild);
    li.appendChild(b); li.classList.add("thing");
    thing.id = id; thing.slot = li; thing.small = img; thing.name = b.querySelector("b").textContent; thing.costs = b.querySelector("span"); thing.asks = thing.costs.textContent;
    b.addEventListener("click", function () { choose(id); });
    order.push(id);
  });

  // ---- What stands there. ------------------------------------------------------------------------------------------------

  var floor = el("div", "show-floor", room), sheet = el("canvas", "", floor), hint = el("p", "show-hint", floor, "Turn it round.");
  var card = el("div", "show-card", room), name = el("h3", "", card), price = el("p", "show-price", card), ink = el("span", "show-ink", card, "Yours"), line = el("p", "show-line", card), facts = el("dl", "show-facts", card);
  var says = el("p", "show-says", card), keys = el("p", "show-keys", card), buy = el("button", "key key-hot", keys), horn = el("button", "key", keys, "Horn");
  buy.type = horn.type = "button"; horn.setAttribute("data-quiet", ""); says.setAttribute("role", "status"); ink.setAttribute("aria-hidden", "true"); hint.setAttribute("aria-hidden", "true");
  floor.setAttribute("role", "slider"); floor.setAttribute("aria-valuemin", "0"); floor.setAttribute("aria-valuemax", "359");

  var W = 640, H = 400, FW = 512, FH = 304, VIEWS = 30, REST = 40;
  var g = sheet.getContext("2d");
  // The sheet has exactly as many dots as it covers on the screen; the thing stands in the middle of it, 640 by 400.
  function measure() {
    var dots = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(floor.clientWidth * dots), h = Math.round(floor.clientHeight * dots), k = h / H;
    if (!w || sheet.width === w && sheet.height === h) return;
    sheet.width = w; sheet.height = h;
    g.setTransform(k, 0, 0, k, (w - W * k) / 2, 0);
    if (stands) wake();
  }
  var now = null, angle = REST, speed = 0, goal = null, drop = 0, dip = 0, touched = false, awake = false, last = 0;

  // Two sheets at most are kept unpacked, 19 MB each. They are cut into their thirty views at once: some browsers copy the
  // whole sheet for every single view that is drawn from it.
  var open = [];
  function shut(cuts) { cuts.forEach(function (c) { c.close(); }); }
  function fetchSheet(id) {
    var had = open.filter(function (o) { return o.id === id; })[0];
    if (had) { open.splice(open.indexOf(had), 1); open.push(had); return; }
    var one = { id: id, cuts: null }, img = new Image();
    function lost() { var i = open.indexOf(one); if (i > -1) open.splice(i, 1); }
    open.push(one);
    while (open.length > 2) { var old = open.shift(); old.gone = true; if (old.cuts) shut(old.cuts); }
    img.onload = function () {
      if (one.gone) return;
      createImageBitmap(img).then(function (all) {
        var cuts = [];
        for (var i = 0; i < VIEWS; i++) cuts.push(createImageBitmap(all, i % 6 * FW, Math.floor(i / 6) * FH, FW, FH));
        return Promise.all(cuts).then(function (cuts) { all.close(); if (one.gone) return shut(cuts); one.cuts = cuts; wake(); });
      }).catch(lost);
    };
    img.onerror = lost;
    img.src = "img/turn-" + id + ".webp";
  }
  function views(id) { var o = open.filter(function (x) { return x.id === id; })[0]; return o && o.cuts; }

  // The camera the views were drawn with, so that the plate lies under the wheels: x to the right, z towards us.
  function spot(x, y, z) {
    var f = now.turns && now.wide ? 698 : 598, eye = now.wide ? 47 : 42, down = eye - y, away = 118 - z;
    var deep = down * 0.254 + away * 0.967, up = away * 0.254 - down * 0.967;
    return [W / 2 + f * x / deep, 180 - f * up / deep];
  }
  function shape(points, fill) {
    g.beginPath();
    points.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
    g.closePath(); g.fillStyle = fill; g.fill();
  }
  function draw() {
    // Everything turns in the same thirty steps as the views do, or the wheels would slide on the plate.
    var view = ((Math.round(angle / 360 * VIEWS) % VIEWS) + VIEWS) % VIEWS, a = view * Math.PI * 2 / VIEWS, cuts = now.turns && views(now.id);
    var r = now.wide || (now.turns ? 53 : 44), n = 20, i, ring = [], under = [], sink = dip * 2.2;
    // Between two views there is nothing new to draw.
    var same = [now.id, view, sink.toFixed(1), drop.toFixed(3), !!cuts, now.small.complete, sheet.width].join();
    if (same === drawn) return;
    drawn = same;
    g.clearRect(-W, 0, 3 * W, H);
    for (i = 0; i < n; i++) {
      var w = a + (i + 0.5) * Math.PI * 2 / n;
      ring.push(spot(Math.sin(w) * r, -sink, Math.cos(w) * r)); under.push(spot(Math.sin(w) * r, -5, Math.cos(w) * r));
    }
    g.lineJoin = "round"; g.lineWidth = 3; g.strokeStyle = "#000";
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n;
      if (ring[i][1] + ring[j][1] < 2 * spot(0, 0, 0)[1]) continue;
      shape([ring[i], ring[j], under[j], under[i]], i % 2 ? "#ff9d2e" : "#4a4657"); g.stroke();
    }
    shape(ring, "#4a4657"); g.stroke();
    var inner = ring.map(function (p) { var c = spot(0, -sink, 0); return [c[0] + (p[0] - c[0]) * 0.9, c[1] + (p[1] - c[1]) * 0.9]; });
    shape(inner, "#35313f");
    // The shadow it stands on, from bumper to bumper.
    var L = now.long || (now.wide ? 15 : now.turns ? 44 : 24), S = now.side || (now.turns && !now.wide ? 20 : L), s = Math.sin(a), c = Math.cos(a), tight = 1 - drop * 0.35;
    shape([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (k) { var x = k[0] * S * tight, z = k[1] * L * tight; return spot(x * c + z * s, -sink, -x * s + z * c); }), "rgba(0,0,0,.5)");
    var y = -drop * 150 + sink * 4.5;
    if (cuts) g.drawImage(cuts[view], (W - FW) / 2, 28 + y);
    else if (now.small.complete && now.small.naturalWidth) {
      var big = now.turns ? 1 : 1.12;
      g.drawImage(now.small, W / 2 - 180 * big, (now.turns ? 188 : 166) - 150 * big + y, 360 * big, 300 * big);
    }
  }
  var drawn = "", fall = 0, RUN = 0.62, LAST = 26;
  // The push that brings it `by` degrees on, until it is too slow to go any further.
  function kick(by) { return by / RUN + (by < 0 ? -LAST : LAST); }
  function wake() { if (!awake) { awake = true; last = 0; City.frame(tick); } }
  function tick(t) {
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016, busy = false;
    last = t;
    if (drop > 0) {
      fall += dt * 5.2; drop = Math.max(0, drop - fall * dt * 2.2); busy = true;
      if (!drop) { dip = 1; if (!alone) City.sound(now.turns && !now.wide ? "slam" : "door"); }
    } else if (dip > 0.02) { dip *= Math.exp(-dt * 11); busy = true; } else dip = 0;
    if (goal !== null) {              // in the hand: it follows, heavily
      var was = angle;
      angle += (goal - angle) * (1 - Math.exp(-dt * 13));
      speed = speed * 0.7 + (angle - was) / dt * 0.3; busy = busy || Math.abs(goal - angle) > 0.3;
      if (!busy) speed = 0;
    } else if (Math.abs(speed) > LAST) { // let go: it runs out, and doesn't creep at the end
      angle += speed * dt; speed *= Math.exp(-dt / RUN); busy = true;
    } else speed = 0;
    draw();
    if (busy) City.frame(tick); else { awake = false; tellSide(); }
  }
  // Pushed so that it comes to rest `by` degrees further on.
  function push(by) { if (City.calm) { angle += by; wake(); tellSide(); return; } speed = kick(by); wake(); }
  function tellSide() {
    var d = Math.round(((angle % 360) + 360) % 360), sides = ["the front", "the front, turned right", "one side", "the back, turned right", "the back", "the back, turned left", "the other side", "the front, turned left"];
    floor.setAttribute("aria-valuenow", d % 360); floor.setAttribute("aria-valuetext", sides[Math.round(d / 45) % 8]);
  }

  // ---- Which one. --------------------------------------------------------------------------------------------------------

  function short() {
    var by = now.price - City.cash;
    says.textContent = City.dollars(by) + " short. ";
    var help = by <= 6000 ? "Try a till" : by <= 30000 ? "Try a cash machine" : by <= 940000 ? "There is a bank" : "";
    if (help) { var a = el("a", "", says, help); a.href = "#tills"; says.append("."); } else says.append("That's a lot of lemonade.");
  }
  var paying = false, stands = false, alone = false;
  function look() {
    order.forEach(function (id) {
      var t = THINGS[id], mine = City.own(id);
      t.slot.classList.toggle("mine", mine); t.costs.textContent = mine ? "Yours" : t.asks;
      t.slot.classList.toggle("up", t === now); t.slot.firstChild.setAttribute("aria-pressed", String(t === now));
    });
    var got = City.own(now.id);
    buy.textContent = got ? "In your phone" : now.key || "Buy it"; buy.setAttribute("aria-disabled", String(got)); ink.classList.toggle("on", got && !paying);
  }
  function choose(id) {
    if (stands && now.id === id) return;
    now = THINGS[id];
    tell();
    alone = false;
    stand();
  }
  function tell() {
    name.textContent = now.name; price.textContent = now.asks; line.textContent = now.line; says.textContent = ""; ink.classList.remove("hit");
    facts.textContent = "";
    now.facts.forEach(function (f) {
      var row = el("div", "", facts); el("dt", "", row, f[0]); el("dd", "", row, f[1]);
      if (f[2]) { var bar = el("i", "", row); bar.style.setProperty("--k", f[2]); bar.setAttribute("aria-hidden", "true"); }
    });
    horn.hidden = !now.horn; hint.hidden = !now.turns || touched;
    floor.classList.toggle("still", !now.turns);
    floor.setAttribute("aria-label", "Turn the " + now.name.replace(/^A /, ""));
    if (now.turns) floor.tabIndex = 0; else floor.removeAttribute("tabindex");
    look();
    tellSide();
  }
  // It is let down onto the plate and turns to where it looks best.
  function stand() {
    measure();
    var strip = now.slot.parentNode;
    if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: now.slot.offsetLeft - (strip.clientWidth - now.slot.offsetWidth) / 2, behavior: stands && !City.calm ? "smooth" : "auto" });
    stands = true;
    if (now.turns) fetchSheet(now.id);
    goal = null; speed = 0; angle = REST; drop = 0; dip = 0; fall = 0;
    if (!City.calm) { drop = 1; if (now.turns) { angle = REST - 96; speed = kick(96); } }
    if (!now.small.complete) now.small.addEventListener("load", wake, { once: true });
    wake();
  }

  // ---- By hand. ----------------------------------------------------------------------------------------------------------

  var from = 0, at = 0, finger = null;
  floor.addEventListener("pointerdown", function (e) {
    if (e.button || !now.turns || finger !== null) return;
    finger = e.pointerId; from = e.clientX; at = angle; goal = angle; speed = 0;
    floor.classList.add("held");
    try { floor.setPointerCapture(finger); } catch (x) { /* gone already */ }
  });
  floor.addEventListener("pointermove", function (e) {
    if (e.pointerId !== finger) return;
    goal = at + (e.clientX - from) / floor.clientWidth * 250;
    if (Math.abs(goal - at) > 6 && !touched) { touched = true; hint.hidden = true; }
    wake();
  });
  function let_go(e) { if (e.pointerId !== finger) return; finger = null; goal = null; floor.classList.remove("held"); speed = City.calm ? 0 : Math.max(-900, Math.min(900, speed)); wake(); }
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (what) { floor.addEventListener(what, let_go); });
  floor.addEventListener("dragstart", function (e) { e.preventDefault(); });
  floor.addEventListener("keydown", function (e) {
    var way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!way || !now.turns) return;
    e.preventDefault(); touched = true; hint.hidden = true; push(way * 24);
  });

  // ---- The horn, and the money. ------------------------------------------------------------------------------------------

  function shudder(node, by) { if (!City.calm) node.animate([{ transform: "translateX(" + -by + "px)" }, { transform: "translateX(" + by * 0.8 + "px)" }, { transform: "translateX(" + -by * 0.3 + "px)" }, { transform: "none" }], { duration: 180, easing: "ease-out" }); }
  var honk = null, honked = 0;
  function blow(e) {
    if (honk || (e && e.button)) return;
    honked = Date.now();
    honk = City.sound("horn", { hold: true, rate: now.horn });
    dip = City.calm ? 0 : 0.45; wake();
    if (!City.loud) says.textContent = "It honks. The sound is off, its switch is at the top.";
  }
  function hush() { if (honk) { var h = honk; honk = null; setTimeout(h.stop, 160); } }
  horn.addEventListener("pointerdown", blow);
  horn.addEventListener("click", function () { if (Date.now() - honked > 900) { blow(); setTimeout(hush, 300); } });
  horn.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) blow(); });
  ["pointerup", "pointercancel", "pointerleave", "keyup", "blur"].forEach(function (what) { horn.addEventListener(what, hush); });

  buy.addEventListener("click", function () {
    if (City.own(now.id)) return;
    paying = true;
    var paid = City.spend(now.price, now.name.replace(/^(A|The) /, function (w) { return w.toLowerCase(); }), now.id);
    paying = false;
    if (!paid) { short(); City.sound("back"); shudder(buy, 6); return; }
    says.textContent = now.id === "room" ? "Yours for a week." : "It's in your phone.";
    if (now.id === "villa") City.say("Welcome home.");
    if (!now.turns) City.sound("lock", { after: 0.75 });
    var bought = now;
    setTimeout(function () { if (now !== bought) return; ink.classList.add("on", "hit"); City.sound("stamp"); if (!City.calm) shudder(card, 4); }, City.calm ? 0 : 420);
    setTimeout(function () { if (now !== bought || !now.turns) return; if (now.horn) { City.sound("engine", { rate: 1.6 }); City.sound("skid", { loud: 0.5, long: 0.4 }); } if (!City.calm) push(360); }, 700);
  });
  City.on("own", function () { look(); });
  City.on("cash", function () { if (says.firstElementChild) says.textContent = ""; });
  City.on("show", function (id) { choose(id); });

  window.addEventListener("resize", measure);

  // The card is written at once; the thing itself comes when somebody can see it.
  now = THINGS[City.notes.show] || THINGS.gt;
  tell();
  new IntersectionObserver(function (all, self) {
    if (!all.some(function (one) { return one.isIntersecting; })) return;
    self.disconnect();
    if (!stands) { alone = true; stand(); }      // nobody asked for the first one: it falls without a sound
  }, { threshold: 0.35 }).observe(room);
})();
