// Text that moves. One tool for every page: nobody else moves letters. It loads before the first of them is painted and finds the text by
// itself, also what a script writes later. How a text comes goes by what it is:
//   title   letter by letter, hard; the last one shakes the line     place   sprayed on           label   block letters turn into the word
//   read    line by line from behind an edge                          number  rolls to its value   quote   word by word        small   in one piece
// To choose another way than the one it finds: data-words="quote" on the element or around it. data-words="none" is for what has a movement
// of its own. README.md, "Text that moves", has the rest; words.css has the looks.
//
// What holds here: the text on the page stays as it was written. While it moves its pieces stand in for it, each exactly where it was, and
// then the text itself is put back. No layout moves. Nothing far below is ever hidden, so a jump, a fast hand, a search or a reader that
// speaks finds all of it. With less motion asked for, or in translation, it does nothing at all.
(function () {
  "use strict";
  var root = document.documentElement, still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");
  var able = !!(window.IntersectionObserver && window.MutationObserver && window.WeakMap && root.animate && window.CSS && CSS.supports("clip-path", "inset(0)"));
  function calm() { return !able || still && still.matches || /\btranslated-/.test(root.className); }

  var INLINE = /^(A|ABBR|B|BDI|BDO|CITE|CODE|DATA|DEL|DFN|EM|I|INS|KBD|LABEL|MARK|Q|S|SAMP|SMALL|SPAN|STRONG|SUB|SUP|TIME|U|VAR|OUTPUT)$/;
  // Timers repaint every second. Rolling the numbers draws the previous digits over the next tick.
  var NEVER = "[data-clock], [role=timer], [data-offer-clock], script, style, noscript, template, option, textarea, title, .hide, .example, [contenteditable], [data-words=none]";
  // These bring their words themselves: the start-up, the counter, the stamp in the middle of the screen, the games, Waku's answers.
  var OWN = "#start, [data-money], .said, .hud-why, .ink, .drive, .chase, .run, .st-stage, .waku-plate, .waku-log, .poster canvas, .st-again";
  var NUMBER = /^[^\dA-Za-z]{0,3}\d[\d.,:\s]*(?:[%+x]|k|M|d|h|m|s)?(?:\s\d\d[\d:]*)?[^\dA-Za-z]?$/;
  var BLOCKS = "0123456789#%&XHN8";
  var known = new WeakMap(), said = new WeakMap(), often = new WeakMap(), playing = new Map(), broken = false;
  var wake = new Set(), asked = 0, early = true, fast = -1e6, lastY = 0, lastT = 0, jump = -1e6, held = new Set();

  // ---- Which element a text belongs to, and what that is ------------------------------------------------------------------------------

  function never(node) { var e = node.nodeType === 1 ? node : node.parentElement; return !e || !!e.closest(NEVER); }
  // By the name of the tag first: that costs nothing. What really stands on a line of its own is looked up when it comes near.
  function rough(text) { var e = text.parentElement; while (e && INLINE.test(e.tagName) && e.parentElement && e.parentElement !== document.body) e = e.parentElement; return e; }
  function texts(from, fn) {
    if (from.nodeType === 3) { if (/\S/.test(from.data)) fn(from, 0); return; }
    if (from.nodeType !== 1) return;
    var walk = document.createTreeWalker(from, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT), n, breaks = 0;
    while ((n = walk.nextNode())) if (n.nodeType === 3) { if (/\S/.test(n.data)) fn(n, breaks); } else if (n.tagName === "BR") breaks++;
  }
  // {element: [its texts]} for everything within a rough one
  function fine(from) {
    var all = new Map();
    texts(from, function (text, breaks) {
      if (never(text)) return;
      var e = text.parentElement, d;
      if (e.closest("svg")) e = e.closest("svg");
      else while (e !== document.body && ((d = getComputedStyle(e).display) === "inline" || d === "contents")) e = e.parentElement;
      if (!all.has(e)) all.set(e, []);
      all.get(e).push({ node: text, breaks: breaks });
    });
    return all;
  }
  function kind(e, words) {
    var told = e.closest("[data-words]");
    if (told) return told.dataset.words;
    if (e.closest(OWN)) return "own";
    if (e.tagName === "svg" || e.closest("[role=status], [role=alert], [role=log], [aria-live]")) return "small";
    if (e.matches(".where, .map-frame figcaption b")) return "place";
    if (e.matches("h1, h2, .slogan, h3.big, .panels b")) return "title";
    if (e.matches("h3, h4, [role=heading]")) return "head";
    var short = words.length;
    if (short < 18 && NUMBER.test(words.trim())) return "number";
    if (e.closest("blockquote, q, .sub, .lives-line, .waku-bubble, .waku-hello") && !e.closest("button")) return "quote";
    if (e.closest(".note, .legal, td, .by, details > p, small, .plate-name, figcaption, footer")) return short < 34 && e.closest("a, button") ? "label" : "small";
    if (short < 34 && e.closest("a, button, summary, th, dt, label, legend, nav, .tag, .key, .soon, kbd, .date, .tabs, .shop-when, .command")) return "label";
    if (short < 22 && !e.matches("p, li, dd")) return "label";
    return "read";
  }

  // ---- When it plays -----------------------------------------------------------------------------------------------------------------

  // Near: about to come into view. In: the first line of it is there.
  var near = able && new IntersectionObserver(function (all) {
    all.forEach(function (one) {
      var e = one.target, k = known.get(e);
      if (!k || k.done) { near.unobserve(e); return; }
      if (one.isIntersecting) meet(e, one.boundingClientRect); else if (k.wait) show(e);
    });
  }, { rootMargin: "240px 0px" });
  var into = able && new IntersectionObserver(function (all) {
    all.forEach(function (one) { if (one.isIntersecting) { into.unobserve(one.target); go(one.target); } });
  }, { rootMargin: "0px 0px -24px 0px" });

  function hurry() { return performance.now() - jump < 1300 || performance.now() - fast < 160; }
  window.addEventListener("scroll", function () {
    var t = performance.now(), y = window.scrollY, dt = t - lastT;
    if (dt > 0 && dt < 200 && Math.abs(y - lastY) / dt > 4.5) fast = t;         // more than four screens a second: nobody reads that
    else if (dt >= 200 && Math.abs(y - lastY) > window.innerHeight * .8) fast = t;
    lastT = t; lastY = y;
  }, { passive: true });
  window.addEventListener("hashchange", function () { jump = performance.now(); });
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href*="#"]'); if (a && a.pathname === location.pathname) jump = performance.now(); }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Home" || e.key === "End") jump = performance.now(); }, true);
  if (location.hash.length > 1) jump = performance.now() + 400;

  // Comes near, or was seen for the first time: hold it back until it is in, or start at once when it already is.
  function meet(e, box) {
    var k = known.get(e), h = window.innerHeight;
    if (k.done || playing.has(e) || !box || !box.width || !box.height) return;
    if (calm()) return finish(e);
    var inside = box.top < h - 24 && box.bottom > 0;
    if (inside) { if (hurry()) finish(e); else go(e); return; }
    if (hurry()) { into.observe(e); return; }  // still on the way: it is there in full, and moves only if somebody stops before it
    if (!k.wait) { k.wait = true; e.classList.add("w-wait"); }
    into.observe(e);
  }
  function show(e) { var k = known.get(e); if (k) k.wait = false; e.classList.remove("w-wait"); into.unobserve(e); }
  function finish(e, played) { var k = known.get(e); show(e); near.unobserve(e); if (k) { k.done = true; if (!k.played && !played) k.passed = true; k.played = k.played || !!played; } }
  function go(e) {
    if (root.classList.contains("start")) { var k = known.get(e); if (k && !k.wait) { k.wait = true; e.classList.add("w-wait"); } held.add(e); return; }
    wake.add(e);
    if (!asked) asked = requestAnimationFrame(flush);
  }
  var fonts = !document.fonts || document.fonts.status === "loaded" && document.readyState !== "loading", since = performance.now();
  function flush() {
    asked = 0;
    // The first ones wait a moment for our letters: every other would change its width on the way.
    if (!fonts && document.fonts.status !== "loaded" && performance.now() - since < 450) {
      wake.forEach(function (e) { var k = known.get(e); if (k && !k.wait) { k.wait = true; e.classList.add("w-wait"); } });
      asked = requestAnimationFrame(flush); return;
    }
    fonts = true;
    var all = Array.from(wake), plans = []; wake.clear();
    // First everything is measured, then everything is written. The other way round the page would be laid out once for each.
    all.forEach(function (e) {
      if (!e.isConnected) return;
      if (calm()) return finish(e);
      if (hurry() && !early) return finish(e);
      fine(e).forEach(function (list, host) { if (!playing.has(host)) { var plan = measure(host, list); if (plan) plans.push(plan); } });
    });
    all.forEach(function (e) { finish(e, true); });
    plans.forEach(perform);
    own();
  }

  // ---- Taking a text apart -----------------------------------------------------------------------------------------------------------

  var range = able && document.createRange();
  function rects(node, from, to) { range.setStart(node, from); range.setEnd(node, to); return range.getClientRects(); }

  function measure(host, list, was, how) {
    var words = list.map(function (one) { return one.node.data; }).join(""), what = how || kind(host, words.replace(/\s+/g, " ").trim());
    if (what === "own" || what === "none") return null;
    var style = getComputedStyle(host), around = host.parentElement ? getComputedStyle(host.parentElement).display : "block";
    if (style.visibility === "hidden" || style.display === "none") return null;
    var plan = { host: host, what: what, pieces: [], letters: 0, lines: 0, was: was, free: style.translate === "none" || !style.translate };
    // What is cut off after some lines, keeps its own line breaks or stands upright can't be taken apart: it comes in one piece.
    if (what === "small" || /box/.test(style.display) && !/flex/.test(style.display) || /pre/.test(style.whiteSpace) || style.writingMode !== "horizontal-tb" || words.length > 1400) { plan.what = "small"; return plan; }
    var single = what === "title" || what === "head" || what === "place" || what === "number" || what === "hop";
    if (single && words.replace(/\s/g, "").length > 70) { single = false; what = plan.what = "quote"; }
    var last = null, ok = true, line = 0;
    list.forEach(function (one) {
      if (!ok) return;
      var data = one.node.data, find = /\S+/g, m, group = null, piece = { node: one.node, parts: [] };
      while ((m = find.exec(data))) {
        var box = rects(one.node, m.index, m.index + m[0].length);
        if (!box.length || !box[0].width) { ok = box.length > 0 ; if (!ok) return; continue; }
        if (box.length > 1 && box[1].left < box[0].left - 1) { ok = false; return; }
        var left = box[0].left, fresh = !last || one.breaks !== last.breaks || left < last.left - 1;
        if (fresh && last) line++;
        var forced = fresh && last && one.breaks === last.breaks;           // the browser broke the line here: so do we
        if (single) {
          var chars = [], at = m.index, own = Array.from(m[0]);
          own.forEach(function (c) { var r = rects(one.node, at, at + c.length)[0]; chars.push({ c: c, left: r ? r.left : left, right: r ? r.right : left }); at += c.length; });
          for (var i = 0; i < chars.length; i++) chars[i].wide = (i + 1 < chars.length ? chars[i + 1].left : chars[i].right) - chars[i].left;
          piece.parts.push({ from: m.index, to: find.lastIndex, line: line, br: forced, chars: chars }); plan.letters += chars.length;
        } else if (what === "quote" || fresh || !group) {
          group = { from: m.index, to: find.lastIndex, line: line, br: forced }; piece.parts.push(group);
        } else group.to = find.lastIndex;
        last = { left: left, breaks: one.breaks };
      }
      if (piece.parts.length) plan.pieces.push(piece);
    });
    if (!ok || !plan.pieces.length) { plan.what = "small"; return plan; }
    plan.lines = line + 1;
    if (/flex|grid|inline|table/.test(around) || /inline|table/.test(style.display) || /absolute|fixed/.test(style.position) || style.float !== "none") plan.lock = style.width;
    return plan;
  }

  function make(name) { return document.createElement(name); }
  var LOOK = { read: "w-read", title: "w-title w-hard", head: "w-title", place: "w-place", label: "w-label", number: "w-number", quote: "w-quote", hop: "w-hop" };

  function perform(plan) {
    var host = plan.host, long = 0, count = 0, what = plan.what;
    if (!host.isConnected || playing.has(host)) return;      // one text can lie in two elements that came into view together
    show(host);
    if (what === "small") {
      host.animate(plan.free ? [{ opacity: 0, translate: "0 .5rem" }, { opacity: 1, translate: "0 0" }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.8,.3,1)" });
      note(host, true); return;
    }
    var parts = plan.pieces.reduce(function (n, p) { return n + p.parts.length; }, 0);
    var step = what === "read" ? Math.min(40, 360 / plan.lines) : what === "quote" ? Math.min(55, 520 / parts)
      : what === "title" ? Math.min(42, 560 / plan.letters) : what === "head" ? Math.min(22, 300 / plan.letters) : what === "place" ? Math.min(45, 480 / plan.letters) : what === "number" ? 26 : 0;
    var end = plan.letters * step + 120, undo = [], locked = null;
    var old = what === "number" && typeof plan.was === "string" ? plan.was : null, whole = plan.pieces.map(function (p) { return p.node.data; }).join("").trim(), seen = 0;
    plan.pieces.forEach(function (piece) {
      var t = make("w-t"), data = piece.node.data, at = 0;
      piece.parts.forEach(function (part) {
        var gap = data.slice(at, part.from), s = make("w-s"), text = data.slice(part.from, part.to);
        if (gap) t.append(gap);
        if (part.br) t.append(make("br"));
        if (part.chars) {
          part.chars.forEach(function (one) {
            var c = make("w-c"), wait = count++ * step;
            c.style.width = one.wide.toFixed(3) + "px";
            if (what === "number") {
              var before = old === null ? null : old.charAt(old.length - (whole.length - seen)), digit = /\d/.test(one.c);
              seen++;
              if (digit && before !== one.c) {
                var g = make("w-g"), to = +one.c, from = before !== null && /\d/.test(before) ? +before : (to + 7) % 10, row = [];
                for (var n = from; n !== to; n = (n + 1) % 10) row.push(n);
                g.textContent = one.c; g.setAttribute("data-r", row.join("\n")); g.style.setProperty("--w-n", row.length); g.style.animationDelay = (old === null ? wait : 0) + "ms";
                c.append(g); long = Math.max(long, 420 + wait);
              } else c.textContent = one.c;
            } else if (what === "place") {
              var dry = make("w-g"); dry.textContent = one.c; dry.style.animationDelay = wait + 70 + "ms"; c.style.setProperty("--w-d", wait + "ms"); c.append(dry); long = Math.max(long, wait + 300);
            } else {
              if (what === "hop") wait = Math.abs(one.left - plan.x) / 900 * 420;
              c.textContent = one.c; c.style.animationDelay = wait.toFixed(0) + "ms"; long = Math.max(long, wait + (what === "hop" ? 300 : 150));
            }
            s.append(c);
          });
          if (what === "title") { s.style.animationDelay = end + "ms"; long = Math.max(long, end + 170); }
          if (what === "number" && whole.charAt(seen) === " ") seen++;
        } else if (what === "label") {
          var g2 = make("w-g"), e2 = make("w-e"), n2 = Math.max(3, Math.min(12, text.length)), run = "";
          for (var j = 0; j < 3; j++) run += BLOCKS.charAt(Math.random() * BLOCKS.length | 0);
          e2.textContent = text; g2.append(e2); s.append(g2);
          s.setAttribute("data-b", run); s.style.setProperty("--w-n", n2); s.style.setProperty("--w-long", 90 + n2 * 20 + "ms"); long = Math.max(long, 90 + n2 * 20);
        } else if (what === "quote") { s.textContent = text; s.style.animationDelay = (count++ * step).toFixed(0) + "ms"; long = Math.max(long, count * step + 160); }
        else { var g3 = make("w-g"); g3.textContent = text; g3.style.animationDelay = (part.line * step).toFixed(0) + "ms"; s.append(g3); long = Math.max(long, part.line * step + 320); }
        t.append(s); at = part.to;
      });
      if (at < data.length) t.append(data.slice(at));
      undo.push([t, piece.node]);
    });
    if (plan.lock) { locked = [host.style.width, host.style.boxSizing]; host.style.width = plan.lock; host.style.boxSizing = "border-box"; }
    var named = (what === "title" || what === "head" || what === "label") && host.matches("h1, h2, h3, h4, a, button, summary") && !host.hasAttribute("aria-label");
    if (named) host.setAttribute("aria-label", host.textContent.replace(/\s+/g, " ").trim());
    undo.forEach(function (pair) { pair[1].replaceWith(pair[0]); });
    LOOK[what].split(" ").forEach(function (c) { host.classList.add(c); });
    var one = { plan: plan, undo: undo, locked: locked, named: named, over: performance.now() + long + 30 };
    playing.set(host, one);
    note(host, true);
    setTimeout(sweep, long + 32);
  }
  function note(host, played) { var k = known.get(host); if (!k) known.set(host, k = {}); k.done = true; k.played = k.played || played; }

  // The text itself comes back. When a script has written something new meanwhile, that stays.
  function put(host) {
    var one = playing.get(host); if (!one) return;
    playing.delete(host);
    one.undo.forEach(function (pair) { if (pair[0].parentNode) pair[0].replaceWith(pair[1]); });
    LOOK[one.plan.what].split(" ").forEach(function (c) { host.classList.remove(c); });
    if (!host.getAttribute("class")) host.removeAttribute("class");
    if (one.locked) { host.style.width = one.locked[0]; host.style.boxSizing = one.locked[1]; if (!host.getAttribute("style")) host.removeAttribute("style"); }
    if (one.named) host.removeAttribute("aria-label");
  }
  function sweep() {
    var t = performance.now();
    playing.forEach(function (one, host) { if (one.over <= t) put(host); });
    own();
  }
  function all() { playing.forEach(function (one, host) { put(host); }); own(); }

  // ---- What the page writes, now and later -------------------------------------------------------------------------------------------

  var watch = able && new MutationObserver(function (records) { try { news(records); } catch (e) { give(e); } });
  // Our own changes aren't news. Records of others are always delivered before one of our turns begins.
  function own() { if (watch) watch.takeRecords(); }

  var fresh = new Set(), reading = 0;
  // What the start-up says stands there at once: everything else waits for it to end (go).
  function add(e) { if (e && !never(e) && !e.closest("#start")) { if (!known.has(e)) known.set(e, {}); fresh.add(e); if (!reading) reading = requestAnimationFrame(sort); } }
  function sort() {
    reading = 0;
    var list = Array.from(fresh); fresh.clear();
    if (calm()) return;
    var boxes = list.map(function (e) { return e.isConnected ? e.getBoundingClientRect() : null; }), h = window.innerHeight;
    list.forEach(function (e, i) {
      var box = boxes[i], k = known.get(e); if (!box || k.done) return;
      if (box.width && box.top < h + 240 && box.bottom > -240) meet(e, box);
      if (!k.done && !wake.has(e)) near.observe(e);
    });
    own();
  }
  function news(records) {
    if (broken) return;
    var gone = new Map();
    records.forEach(function (r) {
      var at = r.target;
      if (r.type === "attributes") {
        if (r.attributeName === "hidden" ? !at.hidden : at.open) texts(at, function (t) { var e = rough(t), k = known.get(e); if (!k || !k.done) add(e); });
        return;
      }
      if (never(at)) return;
      if (r.type === "characterData") { changed(at, r.oldValue); return; }
      if (r.removedNodes.length) gone.set(at, (gone.get(at) || "") + Array.prototype.map.call(r.removedNodes, function (n) { return n.nodeType === 8 ? "" : n.textContent; }).join(""));
      if (!r.addedNodes.length) return;
      var before = gone.get(at), now = Array.prototype.map.call(r.addedNodes, function (n) { return n.textContent; }).join("");
      Array.prototype.forEach.call(r.addedNodes, function (n) {
        if (n.nodeType === 3) { if (/\S/.test(n.data)) { if (before !== undefined) changed(n, before); else { var e = rough(n), k = known.get(e); if (!k || !k.done) add(e); } } return; }
        texts(n, function (t) { var e = rough(t); if (before === now && before) { known.set(e, { done: true, played: true }); } else if (!known.has(e) || !known.get(e).done) add(e); });
      });
    });
  }
  // A text that was there already says something else now: it plays again, a number from where it stood. What changes all the time is left alone.
  function changed(text, was) {
    var e = rough(text), k = e && known.get(e);
    if (!e) return;
    if (!k || !k.done) return add(e);
    var own_ = text.parentElement, t = performance.now(), times = (often.get(own_) || []).filter(function (x) { return t - x < 1000; });
    times.push(t); often.set(own_, times);
    if (times.length > 3 || calm()) return;
    if (!said.has(own_)) said.set(own_, was);
    requestAnimationFrame(function () {
      var before = said.get(own_); if (before === undefined || !own_.isConnected) return;
      said.delete(own_);
      var box = own_.getBoundingClientRect(); if (!box.width || box.bottom < 0 || box.top > window.innerHeight) return;
      var host = own_, d; while (host !== e && ((d = getComputedStyle(host).display) === "inline" || d === "contents")) host = host.parentElement;
      put(host); put(own_);
      if (own_.textContent.trim() === before.trim()) return;
      var list = fine(host).get(host); if (!list) return;
      // A number in the middle of a sentence rolls by itself; the sentence around it stands still.
      if (own_ !== host && NUMBER.test(own_.textContent.trim())) { list = list.filter(function (one) { return own_.contains(one.node); }); host = own_; }
      var plan = measure(host, list, before.trim()); if (plan) perform(plan);
      own();
    });
  }

  // ---- The hand: labels run again, a title hops ---------------------------------------------------------------------------------------

  var over = null, hopped = new WeakMap();
  function again(e) {
    if (calm() || broken || !e.target.closest) return;
    var key = e.target.closest("a, button, summary, .key, label");
    if (e.type === "pointerover" && key && key === over) return;
    over = key;
    var plans = [];
    if (key) {
      if (never(key) || key.closest(OWN)) return;
      fine(key).forEach(function (list, host) {
        if (playing.has(host) || known.get(host) && !known.get(host).done || !(host === key || key.contains(host))) return;
        var words = list.map(function (one) { return one.node.data; }).join("").trim();
        if (kind(host, words) === "label") { var plan = measure(host, list, null, "label"); if (plan) plans.push(plan); }
      });
    } else {
      var title = e.target.closest("h1, h2, h3.big");
      if (!title || never(title) || title.closest(OWN) || playing.has(title) || hopped.get(title) > performance.now() - 1200) return;
      var known1 = known.get(title); if (known1 && !known1.done) return;
      hopped.set(title, performance.now());
      fine(title).forEach(function (list, host) { if (host !== title) return; var plan = measure(host, list, null, "hop"); if (plan && plan.what === "hop") { plan.x = e.clientX; plans.push(plan); } });
    }
    plans.forEach(perform); own();
  }
  function safe(fn) { return function (e) { try { fn(e); } catch (x) { give(x); } }; }

  // ---- Start, stop and proof ----------------------------------------------------------------------------------------------------------

  // Should anything here ever go wrong: all of the text is there, and nothing moves.
  function give(e) {
    broken = true; able = false; all(); near.disconnect(); into.disconnect(); watch.disconnect();
    document.querySelectorAll(".w-wait").forEach(function (one) { one.classList.remove("w-wait"); });
    if (window.console && e) console.error(e);
  }
  if (able && !calm()) {
    watch.observe(root, { childList: true, characterData: true, characterDataOldValue: true, subtree: true, attributes: true, attributeFilter: ["hidden", "open"] });
    if (root.classList.contains("start")) new MutationObserver(function (r, me) { if (!root.classList.contains("start")) { me.disconnect(); early = true; held.forEach(go); held.clear(); setTimeout(function () { early = false; }, 900); } }).observe(root, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("pointerover", safe(function (e) { if (e.pointerType === "mouse") again(e); }), { passive: true });
    document.addEventListener("pointerdown", safe(function (e) { over = null; again(e); }), { passive: true });
    document.addEventListener("focusin", safe(function (e) { if (e.target.matches && e.target.matches(":focus-visible")) again(e); }));
    window.addEventListener("load", function () { setTimeout(function () { early = false; }, 1200); });
    var wide = window.innerWidth;
    window.addEventListener("resize", function () { if (window.innerWidth !== wide) { wide = window.innerWidth; all(); } });
    window.addEventListener("beforeprint", function () { all(); document.querySelectorAll(".w-wait").forEach(show); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) all(); });
    if (still && still.addEventListener) still.addEventListener("change", function () { if (still.matches) give(); });
  }

  // Every text one can see now that this file doesn't know or hasn't moved yet; "(passed)": finished at once, because somebody jumped there. tools/words-check.js goes through all pages with it: it must stay empty.
  function check() {
    var left = [], h = window.innerHeight;
    document.querySelectorAll("w-t").forEach(function (t) { var e = t; while (e && !playing.has(e)) e = e.parentElement; if (!e) left.push("w-t: " + t.textContent.trim().slice(0, 60) + " (stuck)"); });
    texts(document.body, function (t) {
      if (t.parentElement.closest("w-t") || never(t)) return;
      var e = t.parentElement, box = rects(t, 0, t.data.length)[0];
      if (!box || !box.width || box.bottom < 0 || box.top > h - 48 || box.right < 0 || box.left > window.innerWidth || !e.checkVisibility || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return;
      var r = rough(t), k = known.get(r); if (k && k.played) return;
      var way = null; fine(r).forEach(function (list, host) { list.forEach(function (one) { if (one.node === t) way = kind(host, t.data); }); var f = known.get(host); if (f && f.played && host.contains(t)) way = "own"; });
      if (way === "own" || way === "none") return;
      left.push((e.id ? "#" + e.id : e.tagName.toLowerCase() + (e.className && e.className.split ? "." + e.className.split(" ")[0] : "")) + ": " + t.data.trim().slice(0, 60) + (k && k.passed ? " (passed)" : k && k.wait ? " (waits)" : ""));
    });
    return left;
  }
  window.Words = { check: check, finish: all, kind: function (e) { return kind(e, e.textContent.trim()); }, play: function (e) { if (calm()) return; known.set(e, { done: true }); fine(e).forEach(function (list, host) { put(host); var p = measure(host, list); if (p) perform(p); }); own(); } };
})();
