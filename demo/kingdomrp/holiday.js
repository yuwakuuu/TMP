// The greeting of Christmas week and its code: a card below the opening of the start page, one slim line in the store. "holiday"
// in site.js holds its words and its days; outside of them nothing of it is in the page. Closed is closed, for good, on this device.
(function () {
  "use strict";
  var has = (window.SITE || {}).holiday || {}, KRP = window.KRP, el = KRP.el, KEY = "krp-holiday";
  var from = Date.parse(has.from || ""), until = Date.parse(has.until || ""), codeFrom = Date.parse(has.codeFrom || "") || from;
  var code = /^[\w-]{2,40}$/.test(has.code || "") && has.percent > 0 ? has.code : "";
  var shop = document.body.classList.contains("shop"), card = null;

  function within(a, b) { return Date.now() >= a && Date.now() < b; }
  function closed() { try { return localStorage.getItem(KEY) === has.until; } catch (e) { return false; } }
  function close() {
    try { localStorage.setItem(KEY, has.until); } catch (e) { /* then it is gone until the page is opened again */ }
    var next = card.nextElementSibling;
    card.remove();
    card = null;
    next.tabIndex = -1;                 // whoever closed it with a key goes on from here, not from the top
    next.focus({ preventScroll: true });
  }
  function arizona(at, how) { return new Intl.DateTimeFormat("en-GB", Object.assign({ timeZone: "America/Phoenix" }, how)).format(new Date(at)); }
  function day(at) { return arizona(at, { day: "numeric", month: "long" }); }
  function hour(at) {
    var said = arizona(at, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    return said === "12:00" ? "noon" : said;
  }

  // What the code gives, and when: only what is so. The price itself always comes from Tebex.
  function words() {
    var last = "the end of " + day(until - 1), open = within(codeFrom, until), off = el("b", { text: has.percent + "% off" });
    var when = open ? "until " + last + " in Arizona" : "from " + day(codeFrom) + ", " + hour(codeFrom) + " in Arizona, to " + last;
    if (shop) return [el("p", {}, off, " " + when + ", on top of the launch offer. On Gil+ it counts for the first month." + (open && window.SITE.tebex ? " Your order takes the code by itself." : ""))];
    return [el("p", {}, off, " in ", el("a", { href: "store.html", text: "the store" }), ", " + when + "."), el("p", { text: "It comes on top of the launch offer. On Gil+ it counts for the first month." })];
  }
  function draw() {
    if (card) { card.remove(); card = null; }
    if (!has.says || !within(from, until) || closed()) return;
    var shut = el("button", { "class": "key holiday-close", type: "button", "aria-label": "Close the greeting", text: "X" });
    shut.addEventListener("click", close);
    var paper = el("div", { "class": "holiday-card" + (code ? "" : " holiday-bare") }, el("h2", { id: "holiday-h", text: has.says }), shut);
    if (code) {
      var text = el("span", { "class": "plate-text", id: "holiday-code", text: code });
      var press = el("button", { "class": "key", type: "button", "aria-describedby": "holiday-code", text: "Copy" }), heard = el("span", { "class": "hide", role: "status" });
      press.addEventListener("click", function () {
        window.copyText(code, press, text, function (ok) { heard.textContent = ok ? code + " is copied." : code + " is marked, ready to copy."; });
      });
      paper.append(
        el("div", { "class": "plate filled" }, el("span", { "class": "plate-name", text: "Code" }), text, press, heard),
        el.apply(null, ["div", { "class": "holiday-says" }].concat(words())));
    }
    card = el("section", { "class": "holiday", "aria-labelledby": "holiday-h" }, el("div", { "class": "wrap" }, paper));
    if (shop) document.querySelector(".shop-top").after(card); else document.querySelector("main").prepend(card);
  }
  // The page changes by itself when one of the three moments comes.
  function next() {
    draw();
    var left = [from, codeFrom, until].filter(function (at) { return at > Date.now(); }).sort()[0] - Date.now();
    if (left < 20 * 86400000) setTimeout(next, left + 50);
  }
  // For the store's order: the code while it counts, or "". Whoever closed the greeting still gets it.
  window.Holiday = { code: function () { return code && within(codeFrom, until) ? code : ""; }, percent: has.percent };
  next();
})();
