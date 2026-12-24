// The wall of seven panels: the one under the pointer pushes the others aside, a press opens it over the whole wall.
// Each picture has two layers for that, the street and the figure, fetched when a hand comes near. The middle of the wide
// layers is exactly the picture that is on the page anyway, so nobody sees the change.
(function () {
  "use strict";
  var City = window.City, wall = document.querySelector(".panels");
  if (!City || !wall || !wall.animate) return;
  var hero = wall.parentNode, all = [].slice.call(wall.children), narrow = window.matchMedia("(max-width: 899px)");
  // What an open panel says, where it leads, and how it is hung: which height of the street shows, where the figure stands.
  var said = [
    ["rob", "Rob", "A till wants twelve seconds and strong nerves. The bank wants a crew, a drill and somebody who thinks about the way out.", "How a robber starts", 0.52, 0.66],
    ["run", "Run", "The more stars, the worse the company: officers, a dog, a helicopter, a riot golem. Get out of sight and stay there.", "See who comes", 0.1, 0.7],
    ["drive", "Drive", "The first car is a sensible sedan for $25,000. The last one does 129 miles an hour and doesn't like corners.", "Take one for a drive", 0.3, 0.5, 1600],
    ["own", "Own", "You start with a rented room at $150 a week. After that come the villa, the business and, if you must, the bank.", "How an owner starts", 0.44, 0.72],
    ["fight", "Fight", "The Fight League goes from Amateur to World. And in the Colosseum nobody dies, they lie down.", "How a fighter starts", 0.2, 0.68],
    ["bet", "Bet", "The games write the house's edge on the screen. It is game money, and nobody can buy any.", "Civic Street after dark", 0.14, 0.7],
    ["fish", "Or work", "A field, a mine, a pier with an old legend in the water, a taxi, a shop of your own. It takes longer, and the money is clean.", "How a worker starts", 0.3, 0.7]
  ];

  // What one hears of it as it opens: name, loudness, after how many seconds.
  var HEARD = {
    rob: [["shot", 1, 0]], run: [["chirp", 1, 0]], drive: [["skid", 1, 0, 0.75]], own: [["lock", 1, 0], ["door", 1, 0.42]],
    fight: [["bell", 1, 0], ["crowd", 0.8, 0.12]], bet: [["dice", 1, 0]], fish: [["splash", 1, 0]]
  };
  function hear(i, late) { HEARD[said[i][0]].forEach(function (one) { City.sound(one[0], { loud: one[1], after: one[2] + (late || 0), long: one[3] }); }); }

  function el(tag, name, into, text) {
    var e = document.createElement(tag);
    if (name) e.className = name;
    if (text) e.textContent = text;
    if (into) into.appendChild(e);
    return e;
  }

  // ---- The two layers. ------------------------------------------------------------------------------------------------

  var layers = [];
  function fetchLayers(i) {
    if (layers[i]) return layers[i];
    var back = new Image(), fig = new Image(), one = layers[i] = { back: back, fig: fig, ready: false, wide: said[i][6] || 1200 };
    [back, fig].forEach(function (p) { p.alt = ""; p.draggable = false; });
    back.src = "img/open-" + said[i][0] + "-back.webp"; fig.src = "img/open-" + said[i][0] + ".webp";
    one.wait = Promise.all([back.decode(), fig.decode()]).then(function () { one.ready = true; });
    one.wait.catch(function () { layers[i] = null; });
    return one;
  }
  // Where the picture of a closed panel lies, seen from the panel: left, top and how large 600 x 1200 comes out.
  function lies(i) {
    var img = all[i].querySelector("a > img"), w = img.offsetWidth, h = img.offsetHeight, at = getComputedStyle(img).objectPosition.split(" ");
    var k = Math.max(w / 600, h / 1200), wide = said[i][6] || 1200;
    return { k: k, x: img.offsetLeft + (w - 600 * k) * parseFloat(at[0]) / 100 - (wide - 600) / 2 * k, y: (h - 1200 * k) * parseFloat(at[1]) / 100, wide: wide };
  }
  function put(p, at) { p.style.cssText = "left:" + at.x + "px;top:" + at.y + "px;width:" + at.wide * at.k + "px;height:" + 1200 * at.k + "px"; }

  // ---- A hand over the wall. ---------------------------------------------------------------------------------------------

  var up = -1, looks = { x: 0, y: 0 }, now = { x: 0, y: 0 }, moving = false;
  function deepen(i) {
    var one = fetchLayers(i), a = all[i].firstElementChild;
    one.wait.then(function () {
      if (!one.box) {
        one.box = el("span", "deep");
        one.box.append(one.back, one.fig);
        a.insertBefore(one.box, a.querySelector("b"));
      }
      one.where = lies(i); put(one.back, one.where); put(one.fig, one.where);
    }, function () {});
  }
  function lift(i) {
    if (i === up) return;
    up = i;
    all.forEach(function (li, n) {
      var far = Math.abs(n - i), away = i < 0 || far === 0 ? 0 : [0, 27, 18, 12, 8, 5, 3][far] * (n < i ? -1 : 1);
      li.classList.toggle("up", n === i);
      li.style.setProperty("--push", away + "px");
      li.style.transitionDelay = i < 0 ? "0s" : far * 0.022 + "s";
    });
    if (i > -1) deepen(i); else { looks.x = looks.y = 0; follow(); }
  }
  // The figure leans after the hand, the street the other way: heavy, so it arrives late.
  function follow() { if (!moving && !City.calm) { moving = true; City.frame(lean); } }
  function lean() {
    now.x += (looks.x - now.x) * 0.1; now.y += (looks.y - now.y) * 0.1;
    var one = layers[up > -1 ? up : last];
    if (one && one.box && !open) {
      one.fig.style.transform = "translate(" + now.x * 11 + "px," + now.y * 6 + "px) scale(" + (1 + 0.035 * near()) + ")";
      one.back.style.transform = "translate(" + now.x * -8 + "px," + now.y * -4 + "px)";
    }
    moving = Math.abs(looks.x - now.x) + Math.abs(looks.y - now.y) + Math.abs((up > -1 ? 1 : 0) - lifted) > 0.004;
    if (moving) City.frame(lean);
  }
  var lifted = 0, last = 0;
  function near() { lifted += ((up > -1 ? 1 : 0) - lifted) * 0.14; return lifted; }
  wall.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch" || open) return;
    var li = e.target.closest("li"), i = all.indexOf(li);
    if (i < 0) return;
    if (i !== up && layers[last] && last !== i && layers[last].box) { layers[last].fig.style.transform = layers[last].back.style.transform = ""; lifted = 0; now.x = now.y = 0; }
    last = i;
    lift(i);
    var r = li.getBoundingClientRect();
    looks.x = ((e.clientX - r.left) / r.width - 0.5) * 2; looks.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    follow();
  });
  wall.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") lift(-1); });
  wall.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) { last = all.indexOf(e.target.closest("li")); lift(last); } });
  wall.addEventListener("focusout", function () { lift(-1); });
  // A thumb: the panel gives a little at once, and its layers start on their way.
  wall.addEventListener("pointerdown", function (e) {
    var i = all.indexOf(e.target.closest("li"));
    if (i > -1) { fetchLayers(i); if (e.pointerType === "touch") all[i].classList.add("held"); }
  });
  ["pointerup", "pointercancel"].forEach(function (what) {
    window.addEventListener(what, function () { all.forEach(function (li) { li.classList.remove("held"); }); });
  });
  window.addEventListener("resize", function () { layers.forEach(function (one, i) { if (one && one.box) deepen(i); }); if (open) hang(open); });

  // ---- Open. ---------------------------------------------------------------------------------------------------------------

  var open = null, busy = false;
  var HEAVY = "cubic-bezier(.46,.02,.12,1)";
  // The stage is the wall; on a phone the whole screen, because there the text needs the room.
  function stage() { return { w: hero.clientWidth, h: narrow.matches ? Math.min(hero.clientHeight, window.innerHeight) : wall.offsetHeight }; }
  function corners(i) {
    var r = all[i].getBoundingClientRect(), h = hero.getBoundingClientRect(), cut = parseFloat(getComputedStyle(all[i]).getPropertyValue("--cut")) * window.innerWidth / 100;
    var x = r.left - h.left, y = r.top - h.top;
    return [[x + cut, y], [x + r.width, y], [x + r.width - cut, y + r.height], [x, y + r.height]];
  }
  function shape(points) { return "polygon(" + points.map(function (p) { return p[0] + "px " + p[1] + "px"; }).join(",") + ")"; }
  function full(s) { return [[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]]; }
  function grown(points, by) { return points.map(function (p, i) { return [p[0] + (i === 0 || i === 3 ? -by : by), p[1]]; }); }

  // Where street and figure hang when the panel is open.
  function hang(one) {
    var s = stage(), it = said[one.i], small = narrow.matches, k = Math.max(s.w / one.wide, s.h / 1200 * (small ? 0.72 : 1));
    one.stage = s;
    one.sheet.style.height = s.h + "px";
    one.backAt = { k: k, wide: one.wide, x: (s.w - one.wide * k) / 2, y: (s.h * (small ? 0.72 : 1) - 1200 * k) * (small ? 0.4 : it[4]) };
    var f = small ? Math.min(s.h * 0.68 * 1.24 / 1200, s.w * 1.62 / 1200) : s.h * (one.wide > 1200 ? 1.2 : 1.3) / 1200, foot = small ? s.h * 0.72 : s.h;
    one.figAt = { k: f, wide: one.wide, x: small ? s.w / 2 - (one.wide > 1200 ? 640 : 600) * f : s.w * it[5] - 600 * f, y: foot - 1200 * f };
    put(one.back, one.backAt); put(one.fig, one.figAt);
  }
  // Where they are while it is closed, seen from the stage: measured if they are there, else worked out.
  function hangs(i, which) {
    var h = hero.getBoundingClientRect(), one = layers[i], r = one && one.box ? one[which].getBoundingClientRect() : all[i].getBoundingClientRect(), at = lies(i);
    if (one && one.box) return { k: r.width / one.wide, wide: one.wide, x: r.left - h.left, y: r.top - h.top };
    return { k: at.k, wide: at.wide, x: r.left - h.left + at.x, y: r.top - h.top + at.y };
  }
  function from(at, to) { return "translate(" + (at.x - to.x) + "px," + (at.y - to.y) + "px) scale(" + at.k / to.k + ")"; }
  function build(i) {
    var it = said[i], sheet = el("div", "sheet"), inner = el("div", "sheet-in", sheet), flat = all[i].querySelector("a > img"), one = { i: i, sheet: sheet, inner: inner, wide: it[6] || 1200 };
    var got = fetchLayers(i);
    one.back = el("img", "street", inner); one.fig = el("img", "figure", inner);
    [one.back, one.fig].forEach(function (p) { p.alt = ""; p.draggable = false; });
    if (got.ready) { one.back.src = got.back.src; one.fig.src = got.fig.src; }
    else {
      // Not here yet: the panel's own picture holds the place.
      one.back.src = flat.currentSrc || flat.src; one.back.classList.add("flat");
      got.wait.then(function () { one.back.classList.remove("flat"); one.back.src = got.back.src; one.fig.src = got.fig.src; one.fig.animate([{ opacity: 0 }, { opacity: 1 }], 140); }, function () {});
    }
    var say = one.say = el("div", "sheet-say", inner), h = el("h2", "", say, it[1]);
    h.tabIndex = -1; h.id = "sheet-" + it[0];
    sheet.setAttribute("role", "region"); sheet.setAttribute("aria-labelledby", h.id);
    el("p", "", say, it[2]);
    var row = el("p", "buttons", say), go = el("a", "key key-hot", row, it[3]);
    go.href = all[i].firstElementChild.getAttribute("href");
    go.addEventListener("click", function () { setTimeout(function () { gone(one); }, City.calm ? 0 : 900); });
    [["‹", "The panel before", -1], ["›", "The next panel", 1]].forEach(function (b) {
      var k = el("button", "key sheet-step", row, b[0]); k.type = "button"; k.setAttribute("aria-label", b[1]);
      k.addEventListener("click", function () { step(b[2], k); });
    });
    var shut = el("button", "key", row, "Close"); shut.type = "button"; shut.dataset.sound = "back";
    shut.addEventListener("click", close);
    return one;
  }
  function cover(yes) {
    wall.inert = yes;
    [].forEach.call(hero.children, function (c) { if (c !== wall && !c.classList.contains("sheet")) c.inert = yes && narrow.matches; });
    hero.classList.toggle("opened", yes);
  }
  function show(i) {
    if (open || busy) return;
    busy = true;
    var one = build(i), c = corners(i), back = hangs(i, "back"), fig = hangs(i, "fig");
    hero.insertBefore(one.sheet, wall.nextSibling);
    hang(one); cover(true); open = one;
    if (narrow.matches && window.scrollY > 0) window.scrollTo({ top: 0, behavior: City.calm ? "instant" : "smooth" });
    // Behind the open one the wall goes back to rest.
    lift(-1); lifted = now.x = now.y = 0;
    if (layers[i] && layers[i].box) layers[i].fig.style.transform = layers[i].back.style.transform = "";
    var h = one.say.firstChild;
    function there() { busy = false; h.focus({ preventScroll: true }); }
    one.sheet.classList.add("say-on");
    hear(i);
    if (City.calm) return there();
    var how = { duration: 460, easing: HEAVY, fill: "backwards" };
    one.sheet.animate([{ clipPath: shape(grown(c, 14)) }, { clipPath: shape(grown(full(one.stage), 14)) }], how);
    one.inner.animate([{ clipPath: shape(c) }, { clipPath: shape(full(one.stage)) }], how);
    one.back.animate([{ transform: from(back, one.backAt) }, { transform: "none" }], how);
    one.fig.animate([{ transform: from(fig, one.figAt) }, { transform: "scale(1.035)", offset: 0.86, easing: "ease-out" }, { transform: "none" }], { duration: 540, easing: HEAVY, fill: "backwards" }).onfinish = there;
  }
  // The next one comes in like a blade, slanted as the panels are, and shoves the old one along.
  function step(by, button) {
    if (!open || busy) return;
    busy = true;
    var old = open, i = (old.i + by + all.length) % all.length, one = build(i), s;
    old.sheet.after(one.sheet);
    hang(one); s = one.stage; open = one;
    one.sheet.classList.add("say-on");
    var label = button && button.getAttribute("aria-label"), same = label && [].filter.call(one.say.querySelectorAll("button"), function (b) { return b.getAttribute("aria-label") === label; })[0];
    (same || one.say.firstChild).focus({ preventScroll: true });
    if (!same) City.read(""); else City.read(said[i][1] + ". " + said[i][2]);
    hear(i, City.calm ? 0 : 0.2);
    if (City.calm) { old.sheet.remove(); busy = false; return; }
    City.sound("slam", { loud: 0.6 });
    var cut = s.w * 0.12, how = { duration: 420, easing: HEAVY, fill: "backwards" };
    function edge(ahead) {
      return by > 0 ? [[s.w + cut - ahead, 0], [s.w + cut, 0], [s.w + cut, s.h], [s.w - ahead, s.h]] : [[-cut, 0], [ahead, 0], [-cut + ahead, s.h], [-cut, s.h]];
    }
    one.sheet.animate([{ clipPath: shape(edge(16)) }, { clipPath: shape(grown(full(s), 16)) }], how);
    one.inner.animate([{ clipPath: shape(edge(0)) }, { clipPath: shape(full(s)) }], how);
    one.fig.animate([{ transform: "translateX(" + by * s.w * 0.34 + "px)" }, { transform: "translateX(" + by * -12 + "px)", offset: 0.88, easing: "ease-out" }, { transform: "none" }], { duration: 520, easing: HEAVY, fill: "backwards" });
    old.inner.animate([{ transform: "none" }, { transform: "translateX(" + by * s.w * -0.16 + "px)" }], how).onfinish = function () { old.sheet.remove(); busy = false; };
  }
  function gone(one) {
    one.sheet.remove();
    if (open === one) { open = null; cover(false); }
    lift(-1);
  }
  function close() {
    if (!open || busy) return;
    var one = open, i = one.i, li = all[i];
    lift(-1);
    if (wall.scrollWidth > wall.clientWidth) wall.scrollTo({ left: li.offsetLeft - (wall.clientWidth - li.offsetWidth) / 2, behavior: "instant" });
    function back() { gone(one); busy = false; li.firstElementChild.focus({ preventScroll: true }); if (!li.firstElementChild.matches(":focus-visible")) lift(-1); }
    if (City.calm) return back();
    busy = true;
    var c = corners(i), closed = hangs(i, "back");
    var how = { duration: 330, easing: "cubic-bezier(.7,0,.9,.5)", fill: "forwards" };
    one.sheet.classList.remove("say-on");
    one.sheet.animate([{ clipPath: shape(grown(full(one.stage), 14)) }, { clipPath: shape(grown(c, 14)) }], how);
    one.inner.animate([{ clipPath: shape(full(one.stage)) }, { clipPath: shape(c) }], how);
    one.back.animate([{ transform: "none" }, { transform: from(closed, one.backAt) }], how);
    one.fig.animate([{ transform: "none" }, { transform: from(closed, one.figAt) }], how).onfinish = function () {
      City.sound("slam");
      back();
      // It falls into its place, and the wall feels it.
      all.forEach(function (other, n) {
        var far = Math.abs(n - i), side = n < i ? -1 : 1, d = far ? 11 / far * side : 0;
        other.animate([{ transform: "none" }, { transform: far ? "translateX(" + d + "px)" : "scale(.975)", easing: "ease-out" }, { transform: far ? "translateX(" + d * -0.3 + "px)" : "scale(1.006)" }, { transform: "none" }], { duration: 240, delay: far * 16 });
      });
    };
  }

  wall.addEventListener("click", function (e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    var i = all.indexOf(e.target.closest("li"));
    if (i < 0) return;
    e.preventDefault();
    // A moment for the layers on a good line; without them it opens all the same.
    var got = fetchLayers(i), went = false;
    function go() { if (!went) { went = true; show(i); } }
    if (got.ready) return go();
    got.wait.then(go, go); setTimeout(go, 260);
  });
  document.addEventListener("keydown", function (e) {
    if (!open || !open.sheet.contains(document.activeElement)) return;
    if (e.key === "Escape") { e.preventDefault(); City.sound("back"); close(); }
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); }
  });

  // A swipe on the open panel: the figure comes along with the finger.
  var hold = null;
  hero.addEventListener("pointerdown", function (e) { if (open && !busy && !e.target.closest("a, button") && open.sheet.contains(e.target)) hold = { x: e.clientX, id: e.pointerId, t: e.timeStamp }; });
  window.addEventListener("pointermove", function (e) {
    if (!hold || !open || e.pointerId !== hold.id) return;
    hold.by = e.clientX - hold.x;
    open.fig.style.transform = "translateX(" + hold.by * 0.55 + "px)"; open.back.style.transform = "translateX(" + hold.by * 0.12 + "px)";
  });
  function drop(e) {
    if (!hold || e.pointerId !== hold.id) return;
    var by = hold.by || 0, fast = Math.abs(by) / Math.max(1, e.timeStamp - hold.t), one = open;
    hold = null;
    if (!one) return;
    if (e.type === "pointerup" && (Math.abs(by) > 90 || (Math.abs(by) > 24 && fast > 0.45))) return step(by < 0 ? 1 : -1);
    [one.fig, one.back].forEach(function (p) {
      if (by && !City.calm) p.animate([{ transform: p.style.transform }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.3,1.4,.5,1)" });
      p.style.transform = "";
    });
  }
  window.addEventListener("pointerup", drop); window.addEventListener("pointercancel", drop);
})();
