// "Take the car": the map of the page comes closer until one sits in it. This file only knows the button, the frame around
// the picture and one's hands; the city, the drawing and the rules (drive/) are fetched when somebody presses.
(function () {
  "use strict";
  var view = document.querySelector("[data-map]"), src = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, "") : "";
  if (!view || !window.WebGL2RenderingContext || !window.DecompressionStream) return;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)"), City = window.City, touch = window.matchMedia("(pointer: coarse)");

  function make(tag, name, into, text) {
    var el = document.createElement(tag);
    if (name) el.className = name;
    if (tag === "button") el.type = "button";
    if (text) el.textContent = text;
    if (into) into.appendChild(el);
    return el;
  }
  var take = make("button", "key key-hot drive-take", view, "Take the car"), game = null, room = null, busy = false;
  take.setAttribute("aria-label", "Take the car: a short drive through the city. The places are also in the list.");

  // ---- What it needs, one after the other. ---------------------------------------------------------------------------

  function fetched(name) {
    return new Promise(function (done, fail) {
      var js = make("script");
      js.src = src + "drive/" + name + ".js"; js.onload = done; js.onerror = fail;
      document.head.appendChild(js);
    });
  }
  function picture() {
    var img = view.querySelector("img");
    return img.decode ? img.decode().then(function () { return img; }, function () { return img; }) : Promise.resolve(img);
  }

  // ---- The frame: what stands over the picture. -----------------------------------------------------------------------------

  function build() {
    var el = make("div", "drive", document.body), canvas = make("canvas", "", el);
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "A drive through the city"); el.tabIndex = -1; el.hidden = true;
    canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "The city from above at night, with your car in the middle.");
    var top = make("div", "drive-top", el), out = make("button", "key", top, "Get out"), task = make("p", "drive-task", top);
    var words = make("span", "", task), clock = make("b", "", task), bar = make("i", "", task);
    var speed = make("p", "drive-speed", el), hint = make("p", "drive-hint", el), card = make("div", "drive-card", el);
    var stick = make("div", "drive-stick", el), knob = make("i", "", stick), keys = make("div", "drive-keys", el);
    var slide = make("button", "key", keys, "Slide"), horn = make("button", "key", keys, "Horn"), shutter = make("div", "drive-shutter", el);
    make("i", "", shutter); make("i", "", shutter);
    [speed, task, stick, shutter].forEach(function (e) { e.setAttribute("aria-hidden", "true"); });
    slide.setAttribute("data-quiet", ""); horn.setAttribute("data-quiet", "");
    card.setAttribute("role", "status"); card.hidden = stick.hidden = true;
    return { el: el, canvas: canvas, out: out, task: task, words: words, clock: clock, bar: bar, speed: speed, hint: hint, card: card, stick: stick, knob: knob, slide: slide, horn: horn, shutter: shutter };
  }
  var hud = {
    task: function (text, time, part) {
      room.words.textContent = text; room.clock.textContent = time || ""; room.task.hidden = !text;
      room.bar.style.transform = "scaleX(" + (part === undefined ? 0 : Math.max(0, Math.min(1, part))).toFixed(3) + ")";
    },
    speed: function (n) { if (n !== hud.was) { hud.was = n; room.speed.textContent = n + " MPH"; } },
    card: function (c) {
      var had = room.card.contains(document.activeElement);
      room.card.textContent = ""; room.card.hidden = !c;
      if (had) room.el.focus({ preventScroll: true });
      if (!c) return;
      room.hint.classList.remove("on");
      var p = make("p", "", room.card), go;
      make("b", "", p, c.big); make("span", "", p, c.small);
      go = make(c.href ? "a" : "button", "key", room.card, c.go);
      if (c.href) go.href = c.href;
      go.addEventListener("click", function (e) {
        if (c.then) { c.then(); room.el.focus({ preventScroll: true }); return; }
        e.preventDefault(); leave(c.href);
      });
    },
    shutter: function (on) { room.shutter.classList.toggle("on", on); },
    // Where the small map is, in points from the top left, and how many blocks it shows.
    small: function () {
      var w = window.innerWidth, h = room.canvas.clientHeight;
      return w >= 900 && h > 560 ? { x: 25, y: h - 199, size: 174, span: 190 } : { x: 17, y: h < 480 ? 76 : 132, size: 96, span: 150 };
    }
  };

  // Where the eye must be for the city to lie exactly on the map of the page (640 blocks a side, from x -320, z -311).
  function eye() {
    var r = view.getBoundingClientRect(), s = r.width / 640;
    return game.eye(s, (room.canvas.clientWidth / 2 - r.left) / s - 320, (room.canvas.clientHeight / 2 - r.top) / s - 311);
  }
  function framed() {
    var r = view.getBoundingClientRect(), c = room.el;
    return "inset(" + Math.max(0, r.top) + "px " + Math.max(0, c.clientWidth - r.right) + "px " + Math.max(0, c.clientHeight - r.bottom) + "px " + Math.max(0, r.left) + "px)";
  }
  function others(still) {
    [].forEach.call(document.querySelectorAll("main, .hero, footer, .skip"), function (el) { el.inert = still; });
    document.body.classList.toggle("driving", still);
  }

  function open() {
    if (busy || (room && !room.el.hidden)) return;
    busy = true;
    take.textContent = "Half a megabyte of city";
    take.classList.add("wait");
    if (City && !game) City.need("game");
    (game ? Promise.resolve() : Promise.all([fetched("city"), fetched("world"), fetched("game"), picture()]).then(function (all) {
      room = room || build();
      return window.KRP_DRIVE_WORLD(room.canvas, window.KRP_DRIVE_CITY, all[3]).then(function (world) {
        window.KRP_DRIVE_CITY.blocks = window.KRP_DRIVE_CITY.faces = "";
        game = window.KRP_DRIVE_GAME(world, window.KRP_DRIVE_CITY, { canvas: room.canvas, City: City || quiet(), hud: hud, places: places(), calm: function () { return calm.matches; }, car: mine, leave: function () { leave(); } });
        hands();
      });
    })).then(function () {
      busy = false; take.textContent = "Take the car"; take.classList.remove("wait");
      var el = room.el;
      hud.card(null); hud.task("", "");
      room.hint.textContent = touch.matches ? "Put a thumb down and pull it where you want to go." : "Arrow keys or W A S D. Space slides, H is the horn, Esc gets you out.";
      el.style.visibility = "hidden"; el.hidden = false; el.classList.remove("in");
      el.style.clipPath = calm.matches ? "" : framed();
      game.open(eye());
      others(true);
      el.style.visibility = "";
      game.go();
      void el.offsetWidth;
      el.classList.add("in"); el.style.clipPath = "inset(0px 0px 0px 0px)";
      el.focus({ preventScroll: true });
      room.hint.classList.add("on"); setTimeout(function () { room.hint.classList.remove("on"); }, 7500);
    }).catch(function () {
      // No graphics, or no line: the map and the list are still there.
      busy = false; game = null; others(false);
      if (room) room.el.hidden = true;
      take.textContent = "It won't start here"; take.classList.remove("wait"); take.disabled = true;
    });
  }
  function leave(to) {
    if (!room || room.el.hidden || busy) return;
    busy = true;
    var part = to && document.querySelector(to);
    others(false);
    if (part) part.scrollIntoView({ behavior: "instant" });
    var over = part || calm.matches, el = room.el;
    el.classList.remove("in"); hud.card(null); hud.shutter(false);
    [].forEach.call(document.querySelectorAll(".where.on, .said.on"), function (e) { e.style.transition = "none"; e.classList.remove("on"); setTimeout(function () { e.style.transition = ""; }, 60); });
    function gone() {
      el.hidden = true; busy = false;
      window.dispatchEvent(new Event("resize"));          // page.js draws the map again
      var next = part && part.querySelector("h2");
      if (next) { next.tabIndex = -1; next.focus({ preventScroll: true }); } else take.focus({ preventScroll: true });
    }
    if (over) { game.halt(); gone(); return; }
    el.style.clipPath = framed();
    game.shut(eye(), gone);
  }

  // The list of the page, and which part of it each place belongs to.
  function places() {
    var part = { "-79,3": "city.html#tills", "37,-67": "#wanted", "-95,-68": "city.html#night", "-183,-70": "city.html#night", "68,-19": "city.html#ko", "-36,-66": "city.html#power", "-14,77": "city.html#tills", "107,-70": "city.html#home", "-254,-222": "city.html#own" };
    return [].map.call(document.querySelectorAll(".places [data-place]"), function (li) {
      var at = li.dataset.place.split(",").map(Number), to = part[li.dataset.place];
      return { x: at[0], z: at[1], name: li.querySelector("b").textContent, line: li.querySelector("span").textContent, href: to || "#map" };
    });
  }
  // Whoever bought a car on the page drives it; everybody else takes the red one.
  function mine() {
    var own = City && City.own ? City.own : function () { return false; };
    return own("mauler") ? { id: "stroud_mauler", paint: "sunset" } : { id: "gilbert_gt", paint: "red" };
  }
  // Without city.js the drive still drives, it only keeps no score.
  function quiet() {
    var none = function () {}, still = { stop: none, rate: none, loud: none };
    return { cash: 0, stars: 0, loud: false, earn: none, spend: none, heat: none, lose: none, say: none, place: none, on: none, save: none, sound: function () { return still; } };
  }

  // ---- Hands. ----------------------------------------------------------------------------------------------------------------------

  function hands() {
    var el = room.el, finger = null, from = null, known = false, SPAN = 58;
    room.out.addEventListener("click", function () { leave(); });
    room.horn.addEventListener("click", function () { game.horn(); });
    room.horn.addEventListener("pointerdown", function () { game.horn(); });
    [["pointerdown", true], ["pointerup", false], ["pointercancel", false], ["pointerleave", false]].forEach(function (one) { room.slide.addEventListener(one[0], function () { game.slide(one[1]); }); });
    window.addEventListener("keydown", function (e) {
      if (el.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); leave(); return; }
      if (game.key(e, true)) {
        e.preventDefault();
        // Whoever drives on after a key in the corner has let go of it: Space slides again, and doesn't press that key once more.
        if (document.activeElement !== el) el.focus({ preventScroll: true });
        if (!known) { known = true; setTimeout(function () { room.hint.classList.remove("on"); }, 1500); }
      }
      if (/^(Page|Home|End)/.test(e.key)) e.preventDefault();
      // Round and round within the drive; the corner with the switch for the sound belongs to it.
      if (e.key === "Tab") {
        var all = [].filter.call(document.querySelectorAll(".drive button, .drive a, .hud button"), function (b) { return b.offsetParent && getComputedStyle(b).visibility !== "hidden"; }), at = all.indexOf(document.activeElement);
        e.preventDefault();
        all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus({ preventScroll: true });
      }
    });
    window.addEventListener("keyup", function (e) { if (!el.hidden) game.key(e, false); });
    window.addEventListener("blur", function () { game.thumb(null); ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].forEach(function (c) { game.key({ code: c }, false); }); });
    document.addEventListener("visibilitychange", function () { if (!el.hidden) { if (document.hidden) game.halt(); else game.go(); } });
    el.addEventListener("wheel", function (e) { e.preventDefault(); }, { passive: false });
    el.addEventListener("touchstart", function (e) { if (e.target === room.canvas) e.preventDefault(); }, { passive: false });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    // A thumb goes down anywhere and pulls; a mouse button held down steers to where the pointer is.
    room.canvas.addEventListener("pointerdown", function (e) {
      if (finger !== null || (e.pointerType === "mouse" && e.button)) return;
      finger = e.pointerId; from = { x: e.clientX, y: e.clientY, mouse: e.pointerType === "mouse" };
      room.canvas.setPointerCapture(finger);
      room.hint.classList.remove("on");
      if (!from.mouse) { room.stick.hidden = false; room.stick.style.transform = "translate(" + from.x + "px," + from.y + "px)"; room.knob.style.transform = ""; }
      pull(e);
    });
    function pull(e) {
      if (e.pointerId !== finger) return;
      var c = from.mouse ? game.onScreen() : from, dx = e.clientX - c.x, dy = e.clientY - c.y, d = Math.hypot(dx, dy);
      if (from.mouse) { game.thumb(d < 14 ? null : Math.atan2(dy, dx), Math.min(1, d / 260)); return; }
      var k = Math.min(1, d / SPAN);
      room.knob.style.transform = "translate(" + dx / (d || 1) * k * SPAN + "px," + dy / (d || 1) * k * SPAN + "px)";
      // Pulled further than the stick is long, its foot comes along: the thumb never runs out of glass.
      if (d > SPAN * 1.5) { from.x += dx / d * (d - SPAN * 1.5); from.y += dy / d * (d - SPAN * 1.5); room.stick.style.transform = "translate(" + from.x + "px," + from.y + "px)"; }
      game.thumb(d < 9 ? null : Math.atan2(dy, dx), Math.max(0, (d - 9) / (SPAN - 9)) > 1 ? 1 : Math.max(0.15, (d - 9) / (SPAN - 9)));
    }
    room.canvas.addEventListener("pointermove", pull);
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (what) {
      room.canvas.addEventListener(what, function (e) { if (e.pointerId !== finger) return; finger = null; game.thumb(null); room.stick.hidden = true; });
    });
  }

  take.addEventListener("click", open);
})();
