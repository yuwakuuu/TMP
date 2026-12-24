// The feed: what the owner posted, as flyers on a wall and prints on a rail. Also the strip with the last three on the start page.
(function () {
  "use strict";

  // == one post ==
  // The preview on the owner's page takes the lines up to ":one post" as they are, so they need nothing but a document.
  // Every text goes in as text, never as HTML, and only https:// becomes a link.
  var MONTHS = "January February March April May June July August September October November December".split(" ");
  function make(tag, name) {
    var node = document.createElement(tag);
    if (name) node.className = name;
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) node.append(arguments[i]);
    return node;
  }
  function onDay(day) {             // "2026-12-23", or only a month, or only a year
    var part = day.split("-");
    return (part[2] ? +part[2] + " " : "") + (part[1] ? MONTHS[part[1] - 1] + " " : "") + part[0];
  }
  function tilt(id) {               // no two hang alike, and each always the same way: its last eight letters say which, whatever the title is
    for (var n = 0, i = Math.max(0, id.length - 8); i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) % 997;
    return n % 6;
  }
  function wordsOf(text) {
    var p = make("p", "print-words");
    text.split(/(https:\/\/[^\s<>"']*[^\s<>"'.,;:!?)])/).forEach(function (part, i) {
      if (i % 2 === 0) return p.append(part);
      var a = make("a", "", part.replace(/^https:\/\/(www\.)?/, ""));
      a.href = part; a.target = "_blank"; a.rel = "noopener nofollow";
      p.append(a);
    });
    return p;
  }
  function shot(post, i, wide) {    // a picture: a link to the large one, which opens here if it can
    var one = post.pictures[i], img = make("img"), a = make("a", "shot", img), small = i > 0;
    a.href = one.src + "-large.webp";
    a.dataset.shot = i;
    img.width = one[small ? "small" : "large"][0]; img.height = one[small ? "small" : "large"][1];
    img.loading = "lazy"; img.decoding = "async";
    img.alt = one.alt || post.title;
    if (!small) { img.sizes = wide; img.srcset = one.src + "-small.webp " + one.small[0] + "w, " + one.src + "-large.webp " + one.large[0] + "w"; }
    img.src = one.src + "-small.webp";
    if (one.large[1] > one.large[0]) a.classList.add("tall");
    return a;
  }
  function shots(post, wide) {
    var box = make("div", "shots");
    post.pictures.forEach(function (_, i) { box.append(shot(post, i, wide)); });
    return box;
  }
  function said(post, level) {
    var day = make("a", "", onDay(post.day)), over = make("p", "print-day", day), kind = post.hangs ? "Coming up" : { event: "Event", flyer: "Hung on the wall" }[post.kind];
    day.href = "feed.html#" + post.id;
    if (kind) over.append(make("b", "", kind));
    return make("div", "print-say", over, make(level, "print-title", post.title), post.words && wordsOf(post.words));
  }
  function print(post, level) {     // a photo or an event is a print, a milestone is a sign on the rail
    var sign = post.kind === "milestone", node = make("article", (sign ? "sign" : "print") + " tilt-" + tilt(post.id));
    if (post.pictures.length) node.append(shots(post, "(max-width: 599px) calc(100vw - 86px), 620px"));
    else node.classList.add("bare");
    node[sign ? "prepend" : "append"](said(post, level));
    return node;
  }
  function flyer(post, level) {     // on the wall: its own picture, or a poster made of its words
    var node = make("article", "flyer tilt-" + tilt(post.id)), part = post.day.split("-"), day = make("a", "flyer-day");
    if (part[2]) day.append(make("b", "", String(+part[2])), " ");
    day.append(part[1] ? MONTHS[part[1] - 1].slice(0, part[2] ? 3 : 12) : part[0]);
    day.href = "feed.html#" + post.id;
    day.setAttribute("aria-label", onDay(post.day));
    if (post.pictures.length) node.append(shots(post, "(max-width: 899px) 76vw, 460px"));
    else node.classList.add("bare");
    if (post.pictures.length && post.pictures[0].large[0] > post.pictures[0].large[1]) node.classList.add("flat");
    node.append(make("div", "slip", day, make(level, "print-title", post.title), post.words && wordsOf(post.words)));
    return node;
  }
  // == :one post ==

  var KRP = window.KRP, calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  function find(name) { return document.querySelector("[data-" + name + "]"); }

  // ---- The start page: the last three. ----------------------------------------------------------------------------------

  var strip = find("lately");
  if (strip) {
    KRP.ask("/api/feed?last=1").then(function (told) {
      if (!told.ok || !told.posts.length) return;
      strip.querySelector("ol").append.apply(strip.querySelector("ol"), told.posts.map(function (post) {
        var one = print(Object.assign({}, post, { kind: post.kind === "milestone" ? "photo" : post.kind, pictures: post.pictures.slice(0, 1) }), "h3");
        // One link for the whole print: it leads to the post, where everything else is.
        one.querySelectorAll("img").forEach(function (img) { img.sizes = "(max-width: 899px) 72vw, 30vw"; });
        one.querySelectorAll(".shot").forEach(function (a) { a.firstChild.className = a.classList.contains("tall") ? "tall" : ""; a.replaceWith(a.firstChild); });
        one.querySelectorAll(".print-words a").forEach(function (a) { a.replaceWith(a.textContent); });
        return make("li", "", one);
      }));
      strip.hidden = false;
    });
  }

  // ---- The page. ---------------------------------------------------------------------------------------------------------

  var rail = find("rail");
  if (!rail) return;
  var years = find("years"), more = find("more"), says = find("feed-says"), flyers = find("flyers");
  var posts = [], there = {}, all = 0, next = 0, known = [], busy = null;

  function sign(year) {             // the year's part of the rail, made when its first post comes
    var id = year ? "y" + year : "pinned", part = document.getElementById(id);
    if (part) return part;
    var name = make("h2", "year", year || "Pinned");
    part = make("section", "", name);
    part.id = id;
    name.tabIndex = -1;
    rail.append(part);
    return part;
  }
  function hang(post) {
    if (there[post.id]) return;     // something was posted meanwhile, and everything moved on by one
    var part = sign(post.pinned ? "" : post.day.slice(0, 4)), month = post.pinned ? "" : post.day.slice(5, 7) || "00", list = part.lastElementChild;
    if (part.dataset.month !== month) {
      part.dataset.month = month;
      if (month) part.append(make("h3", "month", month === "00" ? "Some day that year" : MONTHS[month - 1]));
      list = make("ol", "prints");
      part.append(list);
    }
    var item = make("li", post.kind === "milestone" ? "on-rail" : "", print(post, "h4"));
    item.id = post.id;
    list.append(item);
    // The prints hang left and right in turn. The odd one before a sign, or before the next month, hangs across the rail.
    var row = [], end = function () { row.forEach(function (one, i) { one.classList.toggle("right", i % 2 === 1); one.classList.toggle("across", i === row.length - 1 && i % 2 === 0); }); row = []; };
    [].forEach.call(list.children, function (one) { if (one.classList.contains("on-rail")) end(); else row.push(one); });
    end();
    there[post.id] = item;
    posts.push(post);
  }

  function take(told) {
    all = told.all; known = told.years;
    if (told.skip === 0 && !flyers.children.length && told.wall.length) {
      told.wall.forEach(function (post) {
        var item = make("li", "", flyer(post, "h3"));
        item.id = post.id;
        there[post.id] = item;
        posts.push(post);
        flyers.append(item);
      });
      find("wall").hidden = false;
    }
    told.posts.forEach(hang);
    next = told.skip + told.posts.length;
    more.hidden = next >= all;
    says.textContent = "";
    find("first").hidden = !!(all || flyers.children.length);
    rail.hidden = !all;
    if (known.length > 1 && years.children.length !== known.length) {
      years.replaceChildren.apply(years, known.map(function (year) { var a = make("a", "", year[0]); a.href = "#y" + year[0]; return a; }));
      years.hidden = false;
      seen.disconnect();
    }
    [].forEach.call(rail.children, function (part) { seen.observe(part); });
  }
  // Asks for twenty more, one request after the other. `until` says when there are enough of them.
  function load(until) {
    return busy = (busy || Promise.resolve()).then(function step() {
      if (next && (next >= all || until && until())) return;
      return KRP.ask("/api/feed?skip=" + next).then(function (told) {
        if (!told.ok) { says.textContent = "The pictures didn't come. Try again in a minute."; more.hidden = false; more.textContent = "Try again"; return; }
        more.textContent = "Further back";
        take(told);
        if (until && !until() && told.posts.length) return step();
      });
    });
  }

  // ---- Years, and the address of a post. -----------------------------------------------------------------------------------

  var seen = new IntersectionObserver(function (list) {       // which year one is in
    list.forEach(function (one) { if (one.isIntersecting) [].forEach.call(years.children, function (a) { if (a.hash === "#" + one.target.id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); });
  }, { rootMargin: "-45% 0px -54% 0px" });

  function show(node, focus) {
    node.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "start" });
    (focus || node).focus({ preventScroll: true });
  }
  function go() {                   // to what the address names, wherever it hangs
    var id = location.hash.slice(1), year = /^y(\d{4})$/.exec(id);
    if (!/^[a-z0-9-]{4,60}$/.test(id) || id === "feed") return;
    if (year) {
      var at = known.filter(function (one) { return one[0] === year[1]; })[0];
      if (at) load(function () { return next > at[1]; }).then(function () { var part = document.getElementById(id); if (part) show(part, part.firstElementChild); });
      return;
    }
    (there[id] ? Promise.resolve({}) : KRP.ask("/api/feed?post=" + id)).then(function (told) {
      if (told.ok && told.posts.some(function (one) { return one.id === id; })) return load(function () { return there[id]; });
    }).then(function () {
      var item = there[id];
      if (!item) return;
      [].forEach.call(document.querySelectorAll(".is-it"), function (one) { one.classList.remove("is-it"); });
      item.classList.add("is-it");
      show(item, item.querySelector(".print-day a, .flyer-day"));
    });
  }
  window.addEventListener("hashchange", function () { if (!(big && big.open) && Date.now() - left > 300) go(); });      // not while a picture closes
  document.addEventListener("click", function (e) {          // the same address again leads there again
    var a = e.target.closest && e.target.closest("a[href*='#']");
    if (a && a.pathname === location.pathname && a.hash === location.hash) go();
  });
  more.addEventListener("click", function () {
    var had = posts.length;
    load().then(function () { var first = posts[had] && there[posts[had].id]; if (first) first.querySelector("a").focus({ preventScroll: true }); });
  });

  // ---- A picture, large: swipe, arrows, Escape. The way back of the browser closes it too. -----------------------------------

  var big = null, stage, under, count, now = { post: null, i: 0 }, opener = null, left = 0;
  function build() {
    stage = make("div", "big-stage"); under = make("div", "big-say"); count = make("span", "big-count");
    var back = make("button", "key big-back", make("span", "hide", "The one before")), on = make("button", "key big-on", make("span", "hide", "The next one")), shut = make("button", "key big-shut", "Close");
    [back, on, shut].forEach(function (one) { one.type = "button"; });
    big = make("dialog", "big", stage, back, on, make("div", "big-foot", under, count, shut));
    big.setAttribute("aria-label", "A picture, large");
    under.setAttribute("aria-live", "polite");
    document.body.append(big);
    back.addEventListener("click", function () { step(-1); });
    on.addEventListener("click", function () { step(1); });
    shut.addEventListener("click", function () { big.close(); });
    big.addEventListener("close", closed);
    big.addEventListener("keydown", function (e) {
      var way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (way) { e.preventDefault(); step(way); }
    });
    // The picture follows the finger; far enough, and the next one comes.
    var from = null;
    stage.addEventListener("pointerdown", function (e) { if (e.isPrimary) from = { x: e.clientX, id: e.pointerId }; else from = null; });
    stage.addEventListener("pointermove", function (e) {
      if (!from || e.pointerId !== from.id || e.pointerType === "mouse") return;
      stage.firstChild.style.transform = "translateX(" + (e.clientX - from.x) + "px)";
    });
    ["pointerup", "pointercancel"].forEach(function (name) {
      stage.addEventListener(name, function (e) {
        if (!from || e.pointerId !== from.id) return;
        var way = e.clientX - from.x;
        from = null;
        stage.firstChild.style.transform = "";
        if (name === "pointerup" && Math.abs(way) > 55) step(way < 0 ? 1 : -1);
        else if (name === "pointerup" && e.target === stage) big.close();
      });
    });
  }
  function every() {                // all pictures that hang here, in the order one sees them
    var list = [];
    posts.forEach(function (post) { post.pictures.forEach(function (_, i) { list.push({ post: post, i: i }); }); });
    return list;
  }
  function place() { return every().findIndex(function (one) { return one.post === now.post && one.i === now.i; }); }
  function paint(way) {
    var post = now.post, one = post.pictures[now.i], img = make("img", way && !calm.matches ? (way > 0 ? "from-right" : "from-left") : "");
    img.width = one.large[0]; img.height = one.large[1]; img.alt = one.alt || post.title; img.draggable = false;
    img.src = one.src + "-large.webp";
    stage.replaceChildren(img);
    under.replaceChildren(make("b", "", post.title), make("span", "", onDay(post.day)));
    count.textContent = post.pictures.length > 1 ? now.i + 1 + " of " + post.pictures.length : "";
    var list = every(), at = place();
    big.querySelector(".big-back").disabled = at === 0;
    big.querySelector(".big-on").disabled = at === list.length - 1 && next >= all;
    [at + 1, at - 1].forEach(function (n) { if (list[n]) new Image().src = list[n].post.pictures[list[n].i].src + "-large.webp"; });
  }
  function step(way) {
    var list = every(), to = list[place() + way];
    if (!to) {
      if (way > 0 && next < all) { var had = list.length; load(function () { return every().length > had; }).then(function () { if (every().length > had) step(way); else paint(0); }); }
      return;
    }
    now = to;
    history.replaceState({ big: true }, "", "#" + now.post.id);
    paint(way);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".shot[data-shot]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (!window.HTMLDialogElement) return;                    // an old phone: the link itself opens the large picture
    var id = a.closest("li[id]").id;
    e.preventDefault();
    if (!big) build();
    opener = a;
    now = { post: posts.filter(function (one) { return one.id === id; })[0], i: +a.dataset.shot };
    history.pushState({ big: true }, "", "#" + id);
    paint(0);
    big.showModal();
  });
  window.addEventListener("popstate", function () { if (big && big.open) big.close(); });
  function closed() {
    left = Date.now();
    if (history.state && history.state.big) history.back();
    var item = there[now.post.id], a = item && item.querySelector('[data-shot="' + now.i + '"]');
    if (a && a !== opener) item.scrollIntoView({ block: "nearest" });       // they leafed on: back to where that one hangs
    (a || opener).focus({ preventScroll: true });
  }

  load().then(go);
})();
