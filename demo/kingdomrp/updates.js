// The update packs: on updates.html the poster, what is in it, how far each thing is, the shelf and the small repairs; on the start page a strip.
// packs.js has the packs as they were when this site was last told. What the service says at /api/updates is newer, and only that is called live.
(function () {
  "use strict";
  var KRP = window.KRP, el = KRP.el, told = window.UPDATES, live = null, shown = null, home = null, ticking = 0;
  var main = document.querySelector("[data-packs]"), strip = document.querySelector("[data-next-pack]");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var DAY = 86400, FRESH = 1800;            // so many seconds after the last count "live" isn't true any more
  if (!told || !(main || strip)) return;

  function now() { return Date.now() / 1000; }
  function out(pack) { return pack.out || pack.opens !== null && pack.opens <= now(); }    // the service knows it, too: clocks at home can be slow
  function find(id) { return told.packs.filter(function (pack) { return pack.id === id; })[0]; }
  // The poster: what came out in the last three days, else what comes next, else the newest there is.
  function first() {
    var gone = told.packs.filter(out), newest = gone[gone.length - 1], next = told.packs.filter(function (pack) { return !out(pack); })[0];
    return newest && now() - newest.opens < 3 * DAY ? newest : next || newest;
  }
  function asked() { return find((/[?&]pack=([a-z0-9-]+)/.exec(location.search) || [])[1]); }
  function file(name, end) { return "img/" + String(name).replace(/\.webp$/, end); }

  // ---- Hours and days ------------------------------------------------------------------------------------------------------

  function when(seconds, zone) {
    var at = new Date(seconds * 1000), clock = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" }).format(at).replace(":00", "").toLowerCase();
    return new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "long", day: "numeric", month: "long" }).format(at).replace(",", "") + ", " + ({ "12 am": "midnight", "12 pm": "noon" }[clock.replace(/\s/, " ")] || clock);
  }
  function left(seconds) {              // in words, for where no clock runs
    var hours = Math.max(1, Math.ceil((seconds - now()) / 3600));
    return hours > 48 ? Math.floor(hours / 24) + " days" : KRP.many(hours, "hour");
  }
  function two(n) { return n < 10 ? "0" + n : String(n); }
  function countdown(pack) {
    var parts = {}, box = el("div", { "class": "clock", role: "timer" });
    [["days", " days"], ["hours", " hours"], ["minutes", " min"], ["seconds", " sec"]].forEach(function (part) { box.append(el("span", null, parts[part[0]] = el("b"), part[1])); });
    function tick() {
      var rest = Math.ceil(pack.opens - now());
      if (rest <= 0) { clearInterval(ticking); return draw(); }       // its hour has come, and the page says so by itself
      parts.days.textContent = Math.floor(rest / DAY);
      parts.days.nextSibling.data = rest < 2 * DAY && rest >= DAY ? " day" : " days";
      parts.hours.textContent = two(Math.floor(rest / 3600) % 24);
      parts.minutes.textContent = two(Math.floor(rest / 60) % 60);
      parts.seconds.textContent = two(rest % 60);
    }
    clearInterval(ticking);
    ticking = setInterval(tick, 1000);
    tick();
    return box;
  }

  // ---- The poster ----------------------------------------------------------------------------------------------------------

  function name(pack) {                 // finished artwork; where there is none, the name in the site's own letters
    var art = el("img", { loading: strip ? "lazy" : null, src: file(pack.cover, "-name.webp"), alt: pack.name });
    art.onerror = function () { art.replaceWith(el("span", { text: pack.name })); };
    return art;
  }
  function cover(pack, more) {
    return el("picture", null, el("source", { media: "(max-aspect-ratio: 4/5)", srcset: file(pack.cover, "-tall.webp") }),
      el("img", Object.assign({ loading: null, src: file(pack.cover, "-1280.webp"), srcset: file(pack.cover, "-1280.webp") + " 1280w, " + file(pack.cover, ".webp") + " 1920w", sizes: "100vw", width: 1920, height: 1080, alt: "" }, more)));
  }
  function film(pack) {
    var zone = Intl.DateTimeFormat().resolvedOptions().timeZone, there = pack.opens && when(pack.opens, "America/Phoenix"), here = pack.opens && when(pack.opens);
    var copy = el("button", { "class": "key", type: "button", text: "Copy the link" });
    copy.onclick = function () {
      navigator.clipboard.writeText(location.origin + location.pathname + "?pack=" + pack.id + "#" + pack.id).then(function () { copy.textContent = "Copied"; }, function () { copy.textContent = "That didn't work"; });
      setTimeout(function () { copy.textContent = "Copy the link"; }, 1800);
    };
    return el("section", { "class": "film", "aria-labelledby": "now" },
      el("div", { "class": "film-cover" }, cover(pack, { fetchpriority: "high" })),
      el("h1", { "class": "film-name", id: "now", tabindex: "-1" }, name(pack)),
      el("div", { "class": "plinth" },
        el("div", { "class": "plinth-say" }, el("p", { "class": "film-line", text: pack.line })),
        el("div", { "class": "plinth-go" },
          out(pack) ? el("p", { "class": "film-out", text: "Out now" }) : pack.opens ? countdown(pack) : el("p", { "class": "film-out", text: "In the works" }),
          el("p", { "class": "opening-line" }, pack.opens ? (out(pack) ? "Since " : "Opens ") : "The hour stands here when it is sure.", pack.opens ? el("strong", { text: there + " in Arizona" }) : null,
            pack.opens && zone && here !== there ? ". Where you are: " + here + "." : pack.opens ? "." : null),
          el("p", { "class": "buttons" }, el("a", { "class": "key key-hot", href: "index.html#join", text: "How to join" }), navigator.clipboard ? copy : null))));
  }

  // ---- What is in it: pictures that make room for the one somebody wants to see --------------------------------------------------

  function reel(pack) {
    var list = el("ul", { "class": "reel" });
    pack.things.forEach(function (thing, i) {
      var open = i === 0, button = el("button", { type: "button", "aria-expanded": open, "aria-controls": "thing-" + thing.id },
        el("img", { src: "img/" + thing.picture, width: 720, height: 576, alt: "", loading: i ? "lazy" : null }), el("b", { text: thing.title }));
      var item = el("li", { "class": open ? "open" : "" }, button, el("div", { id: "thing-" + thing.id }, el("p", { text: thing.text }), thing.type ? el("p", { "class": "reel-type" }, "Type ", el("kbd", { text: thing.type })) : null));
      button.onclick = function () {
        var same = item.classList.contains("open");
        [].forEach.call(list.children, function (other) {
          var yes = other === item && !(same && stacked.matches);     // side by side one is always open, on a phone it closes again
          other.classList.toggle("open", yes);
          other.firstChild.setAttribute("aria-expanded", yes);
        });
      };
      list.append(item);
    });
    return el("section", { "class": "inside", "aria-label": "What is in it" }, list);
  }
  var stacked = window.matchMedia("(max-width: 899px)");

  // ---- In the works: a street of houses, one for each thing. So many blocks are set as it is far. -----------------------------------

  var SHAPES = [[6, 9], [5, 12], [8, 7], [5, 10], [7, 8], [6, 11]], houses = {};
  var WORDS = { planned: "Planned", "being built": "Being built", "being tested": "Being tested", ready: "Ready" };

  function house(thing, i) {
    var wide = SHAPES[i % 6][0], high = SHAPES[i % 6][1], blocks = [], block, n;
    var walls = el("div", { "class": "walls", "aria-hidden": "true" });
    walls.style.setProperty("--wide", wide);
    walls.style.setProperty("--high", high);
    for (n = 0; n < wide * high; n++) {     // from the ground up
      var x = n % wide, y = Math.floor(n / wide);
      block = el("i", { "class": x % 2 && y % 2 && x < wide - 1 ? ((x * 3 + y * 5 + i) % 4 ? "pane lit" : "pane") : "" });
      block.style.gridArea = (high - y) + " / " + (x + 1);
      blocks.push(block);
    }
    walls.append.apply(walls, blocks);
    var one = { set: 0, seen: false, blocks: blocks, thing: thing, state: el("b"), last: el("span"), item: null };
    one.item = el("li", null, el("div", { "class": "plot" }, walls, el("div", { "class": "crane", "aria-hidden": "true" }, el("i"))), el("h3", { text: thing.title }), one.state, one.last);
    says(one);
    return one;
  }
  function says(one) { one.item.dataset.state = one.thing.state; one.state.textContent = WORDS[one.thing.state] || ""; }
  function many(one) {                  // begun is at least one block, and the last one is only set when it is ready
    var all = one.blocks.length;
    return one.thing.state === "ready" ? all : one.thing.state === "planned" ? 0 : Math.max(1, Math.min(all - 1, Math.round(one.thing.share * all)));
  }
  function build(one, slowly) {
    var goal = many(one), from = one.set;
    one.blocks.forEach(function (block, n) {
      var there = block.classList.contains("set");
      if (n < goal && !there) {
        block.classList.toggle("falls", !calm.matches);
        block.style.animationDelay = (slowly ? (n - from) * 170 : (n - from) * 900 / goal) + "ms";
        block.classList.add("set");
      } else if (n >= goal && there) block.classList.remove("set", "falls");
    });
    one.set = goal;
    one.seen = true;
  }
  function ages() {
    Object.keys(houses).forEach(function (id) {
      var one = houses[id], last = one.thing.touched;
      one.last.textContent = last ? "Last worked on " + (now() - last < 90 ? "just now" : KRP.ago(last) + " ago") : one.thing.state === "ready" ? "" : "Nobody has started yet";
      one.item.classList.toggle("busy", live && one.thing.state !== "ready" && now() - last < 7200);
    });
    var hour = document.querySelector("[data-works-when]");
    if (hour) {
      hour.textContent = live ? "Live. Counted " + (now() - told.at < 90 ? "just now" : KRP.ago(told.at) + " ago") + "." : "As it stood on " + KRP.day(told.at) + ", " + KRP.clock(told.at) + ".";
      hour.classList.toggle("on", !!live);
    }
  }
  function percent(pack) { return Math.round(pack.share * 100) + "%"; }
  function works(pack) {
    var mine = houses = {};               // the page may be drawn anew before these are up
    var street = el("ol", { "class": "plots" });
    pack.things.forEach(function (thing, i) { houses[thing.id] = house(thing, i); street.append(houses[thing.id].item); });
    street.style.setProperty("--plots", pack.things.length);
    var part = el("section", { "class": "works", id: "works", "aria-labelledby": "works-h" }, el("div", { "class": "wrap" },
      el("div", { "class": "works-top" }, el("h2", { id: "works-h", text: "In the works" }), el("p", { "class": "works-share" }, el("b", { text: percent(pack), "data-share": "" }), " of " + pack.name + " stands"),
        el("p", { "class": "works-when", "data-works-when": "" })), street), el("p", { "class": "hide", role: "status", "data-works-news": "" }));
    function up() { Object.keys(mine).forEach(function (id, i) { setTimeout(function () { build(mine[id]); }, calm.matches ? 0 : i * 90); }); }
    if (!window.IntersectionObserver || calm.matches) up();
    else new IntersectionObserver(function (seen, watch) {
      if (!seen[seen.length - 1].isIntersecting) return;
      watch.disconnect();
      up();
    }, { threshold: .25 }).observe(street);
    return part;
  }

  // ---- What else, the shelf and the repairs ----------------------------------------------------------------------------------------

  function lists(pack) {
    var some = [["Also new", pack["new"]], ["Better now", pack.better], ["Repaired", pack.repaired]].filter(function (one) { return one[1].length; });
    return some.length ? el("section", { "class": "also" }, some.reduce(function (wrap, one) {
      wrap.append(el("div", { "class": one[1].length > 6 ? "also-long" : "" }, el("h2", { text: one[0] }), one[1].reduce(function (list, line) { list.append(el("li", { text: line })); return list; }, el("ul"))));
      return wrap;
    }, el("div", { "class": "wrap" }))) : null;
  }
  function shelf(pack) {
    var list = el("ol", { "class": "shelf" });
    told.packs.slice().reverse().forEach(function (one) {
      list.append(el("li", null, el("a", { href: "#" + one.id, "aria-current": one === pack ? "true" : null }, el("img", { src: file(one.cover, "-case.webp"), width: 360, height: 480, alt: one.name, loading: "lazy" }),
        el("span", { text: one === pack ? "On the poster" : out(one) ? "Out now" : one.opens ? "In " + left(one.opens) : "In the works" }))));
    });
    list.append(el("li", { "class": "shelf-free" }, el("p", { text: "Room for the next one" })));
    return el("section", { "class": "shelves", "aria-labelledby": "shelf-h" }, el("div", { "class": "wrap" }, el("div", null, el("h2", { id: "shelf-h", text: "The shelf" }),
      el("p", { "class": "lead", text: "New things come in packs, all at once. Pull one out." })), list));
  }
  function repairs() {
    var days = [];
    (told.repairs || []).forEach(function (one) {
      if (!days.length || days[days.length - 1].day !== one.day) days.push({ day: one.day, list: el("ul") });
      days[days.length - 1].list.append(el("li", { text: one.text }));
    });
    return days.length ? el("section", { "class": "fixes", "aria-labelledby": "fixes-h" }, el("div", { "class": "wrap" }, el("div", null, el("h2", { id: "fixes-h", text: "Small repairs" }), el("p", { text: "These don't wait for a pack." })),
      days.slice(0, 14).reduce(function (all, one) { all.append(el("dt", { text: KRP.day(Date.parse(one.day + "T12:00:00") / 1000) }), el("dd", null, one.list)); return all; }, el("dl")))) : null;
  }

  // ---- All of it --------------------------------------------------------------------------------------------------------------------

  function rest(pack) { return JSON.stringify([pack && pack.id, told.repairs, told.packs.map(function (one) { return [out(one), one.name, one.line, one.opens, one.cover, one["new"], one.better, one.repaired, one.things.map(function (thing) { return [thing.id, thing.title, thing.text, thing.type, thing.picture]; })]; })]); }
  var drawn = "";

  function draw() {
    if (strip) sew();
    if (!main) return;
    var pack = find(location.hash.slice(1)) || shown && find(shown) || asked() || first(), next = pack && !out(pack) ? pack : told.packs.filter(function (one) { return !out(one); })[0];
    if (!pack || drawn === rest(pack)) return news(next);
    drawn = rest(pack);
    shown = pack.id;
    clearInterval(ticking);
    document.title = pack.name + ": updates of KingdomRP Legacy";
    main.replaceChildren.apply(main, [film(pack), reel(pack), next ? works(next) : null, lists(pack), shelf(pack), repairs()].filter(Boolean));
    ages();
  }
  // The same pack, further on: only the houses change, block by block, and somebody who can't see them is told.
  function news(pack) {
    if (!pack) return;
    var said = [];
    pack.things.forEach(function (thing) {
      var one = houses[thing.id];
      if (!one) return;
      var before = one.thing;
      one.thing = thing;
      if (before.state !== thing.state) said.push(thing.title + ": " + WORDS[thing.state].toLowerCase() + ".");
      says(one);
      if (one.seen) build(one, true);       // a street nobody has looked at yet builds itself when somebody does
    });
    document.querySelector("[data-share]").textContent = percent(pack);
    if (said.length) document.querySelector("[data-works-news]").textContent = said.join(" ");
    ages();
  }
  function sew() {                      // the start page: what it is and how long
    var pack = first();
    strip.hidden = !pack;
    if (!pack) return;
    strip.querySelector("[data-pack-when]").textContent = out(pack) ? "Out now" : pack.opens ? "In " + left(pack.opens) : percent(pack) + " of it stands";
    strip.querySelector("[data-pack-line]").textContent = pack.line;
    if (strip.dataset.nextPack === pack.id) return;
    strip.dataset.nextPack = pack.id;
    strip.querySelector("[data-pack-name]").replaceChildren(name(pack));
    strip.querySelector("[data-pack-cover]").replaceChildren(cover(pack, { loading: "lazy", sizes: "(min-width: 900px) 66vw, 100vw" }));
    strip.querySelector("a").href = "updates.html#" + pack.id;
  }

  function look() {
    if (document.hidden) return;
    KRP.ask("/api/updates").then(function (said) {
      if (said.ok && said.at && Array.isArray(said.packs) && said.packs.length) { told = said; live = said.age < FRESH; }
      else live = false;                // what we know stays, but it isn't live
      draw();
      ages();
    });
  }
  // Another pack off the shelf: its cover comes forward and becomes the poster, where the browser can do that.
  window.addEventListener("hashchange", function () {
    var id = location.hash.slice(1), pack = id ? find(id) : find(home);
    if (!main || !pack || pack.id === shown) return;
    var from = main.querySelector('.shelf a[href="#' + pack.id + '"] img'), poster = main.querySelector(".film-cover");
    function change() { shown = pack.id; draw(); window.scrollTo({ top: 0, behavior: "instant" }); document.getElementById("now").focus({ preventScroll: true }); }
    if (!document.startViewTransition || calm.matches || !from) return change();
    poster.style.viewTransitionName = "none";
    from.style.viewTransitionName = "cover";
    document.startViewTransition(change);
  });
  draw();
  home = shown;                         // where "back" leads
  look();
  setInterval(look, 60000);
  document.addEventListener("visibilitychange", look);
})();
