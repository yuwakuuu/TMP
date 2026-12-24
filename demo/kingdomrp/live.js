// What the city says about itself: the light in the head of every page, what depends on the day, and tools for the other pages.
// Without the service (service/serve.py) nothing answers, and every page still works.
(function () {
  "use strict";
  var site = window.SITE || {};
  var HOUR = 3600000;

  // Every text goes in as text, never as HTML: players write the names of their homes and families themselves.
  function el(tag, has) {
    var node = document.createElement(tag);
    Object.keys(has || {}).forEach(function (key) {
      if (key === "class") node.className = has[key];
      else if (key === "text") node.textContent = has[key];
      else if (has[key] !== null && has[key] !== undefined) node.setAttribute(key, has[key]);
    });
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) node.append(arguments[i]);
    return node;
  }
  function each(selector, fn) { Array.prototype.forEach.call(document.querySelectorAll(selector), fn); }

  // Asks our own service. Always ends in {ok, code, ...what it said}, whatever goes wrong.
  function ask(path, send) {
    if (send) return Promise.resolve({ok:false, code:403});
    const result = {"/api/status":{state:null}, "/api/waku":{ai:false}, "/api/feed":{wall:[],posts:[],skip:0,all:0,years:[]}, "/api/boards":{boards:[]}, "/api/champions":{at:null,champions:[]}}[path.split("?")[0]];
    return Promise.resolve(result ? Object.assign({ok:true,code:200},result) : {ok:false,code:0});
  }


  // ---- The day it is: "before" the beta, in the "beta", the "first" day, "open". -----------------------------------------

  var beta = Date.parse(site.beta || ""), opens = Date.parse(site.opens || "");
  function phase() {
    var now = Date.now();
    if (now < opens) return beta && now >= beta ? "beta" : "before";
    return opens && now < opens + 24 * HOUR ? "first" : "open";
  }
  function dress() { each("[data-day]", function (node) { node.hidden = node.dataset.day.split(" ").indexOf(phase()) < 0; }); }
  // When the next one of these moments comes, the page changes by itself.
  function next() {
    dress();
    var left = [beta, opens, opens + 24 * HOUR].filter(function (at) { return at > Date.now(); }).sort()[0] - Date.now();
    if (left < 24 * HOUR * 20) setTimeout(function () { next(); light(); }, left + 50);
  }

  // The launch offer of site.js, only while it runs: {until, goods, songsAndBuilds} or null.
  function offer() {
    var o = site.offer, now = Date.now();
    return o && now >= Date.parse(o.from || "") && now < Date.parse(o.until || "") ? { until: Date.parse(o.until), goods: o.goods || {}, songsAndBuilds: o.songsAndBuilds || {} } : null;
  }
  // The one line about it on the start page. It goes by itself when the offer ends.
  function offered() {
    var one = offer(), to = Date.parse(site.offer && site.offer.from || "") - Date.now(), left = one ? one.until - Date.now() : to;
    edition(one);
    each("[data-offer-line]", function (a) {
      a.hidden = !one;
      var gil = one && one.goods["gil-plus"];
      if (one) a.textContent = "Launch offer until " + new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" }).format(new Date(one.until)) + ": " + (gil ? "Gil+ for " + gil.price + " the first month, " : "") + "coins twice over.";
    });
    if (left > 0 && left < 24 * HOUR * 20) setTimeout(offered, left + 60);
  }

  function clock(seconds, more) {
    return new Intl.DateTimeFormat("en-US", Object.assign({ hour: "numeric", minute: "2-digit" }, more)).format(new Date(seconds * 1000));
  }
  function day(seconds) { return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(seconds * 1000)); }
  function ago(seconds) {
    var minutes = Math.max(0, Math.round(Date.now() / 60000 - seconds / 60));
    if (minutes < 60) return minutes + (minutes === 1 ? " minute" : " minutes");
    if (minutes < 60 * 48) return Math.round(minutes / 60) + (minutes < 90 ? " hour" : " hours");
    return Math.round(minutes / 1440) + " days";
  }
  // "9 pm", "Friday, 5 pm", "Friday 15 January, 5 pm": no more than one needs, in the visitor's own time.
  function when(seconds) {
    var at = new Date(seconds * 1000), days = Math.round((new Date(seconds * 1000).setHours(0, 0, 0, 0) - new Date(Date.now()).setHours(0, 0, 0, 0)) / (24 * HOUR));
    var hour = clock(seconds, { hour12: true }).replace(":00", "").replace(/\s/g, " ").toLowerCase().replace(/^12 pm$/, "noon");
    if (!days) return hour;
    return new Intl.DateTimeFormat("en-GB", days < 7 ? { weekday: "long" } : { weekday: "long", day: "numeric", month: "long" }).format(at).replace(",", "") + ", " + hour;
  }
  // The end of something: midnight belongs to the evening before it.
  function until(seconds) {
    var said = when(seconds);
    return /(^|, )12 am$/.test(said) ? when(seconds - 60).replace("11:59 pm", "midnight") : said;
  }
  function many(n, one, more) { return n.toLocaleString("en-US") + " " + (n === 1 ? one : more || one + "s"); }

  // ---- The light. --------------------------------------------------------------------------------------------------------

  // Who may walk in. is: "house" (an open house, until ...), "everybody" or "whitelist" (next: when an open house begins). null: the game
  // doesn't say, and then no page claims anything. The times come from the game, so an open house ends here in the second it ends there.
  function gate(status) {
    var door = status && status.door, now = Date.now() / 1000;
    if (!door) return null;
    if (door.open_until > now) return status.state === "open" || status.state === "beta" ? { is: "house", until: door.open_until } : null;
    if (door.mode === "everybody") return status.state === "open" ? { is: "everybody" } : null;
    return door.mode === "whitelist" ? { is: "whitelist", next: door.next_open > now ? door.next_open : null } : null;
  }

  // lamp: on, wait or off. short: beside the lamp. says: the sentence on the status page and by the way in.
  function reads(status) {
    var state = status && status.state, now = phase(), closed = now === "before" || now === "beta";
    var inside = status && status.players, up = status && status.waiting;
    var door = gate(status), house = door && door.is === "house";
    var roof = up ? " " + many(up, "waits", "wait") + " on the roof." : "";
    if (state === "open" || house) return { lamp: "on", short: house ? "Open house" : inside + " in the city", says: (inside ? many(inside, "person is", "people are") + " in the city." : "The city is open, and empty. Pick a side of the street.") + roof };
    if (state === "beta") return { lamp: "on", short: inside + " testing", says: (inside ? many(inside, "tester is", "testers are") + " in the city." : "The beta is on. Nobody is in just now.") + roof };
    if (state === "waiting") return { lamp: "wait", short: "On the roof", says: "The roof above the city is open, the city isn't yet." + roof };
    if (state === "starting") return { lamp: "wait", short: "Waking up", says: "The city is waking up. Give it a minute." };
    if (state === "maintenance") return { lamp: "wait", short: "Under repair", says: "We are fixing something. The city is back when it's done." };
    if (now === "before") return { lamp: "off", short: "Not open yet", says: "Nobody is in yet." };
    if (state === "asleep") return { lamp: "off", short: "Asleep", says: closed ? "The city sleeps right now." : "The city sleeps. It has been quiet for " + ago(status.at) + "." };
    return { lamp: "off", short: "Status", says: "No word from the city right now." };
  }
  var progress = site.launch;
  function launchGrid(update) {
    if (update && (!progress || update.at >= progress.at)) progress = update;
    if (!progress) return;
    each("[data-launch]", function (node) {
      var n = progress.percent, stamp = new Date(progress.at * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Phoenix" });
      if (node.dataset.launch === n + stamp) return;
      node.dataset.launch = n + stamp;
      var cells = node.querySelector(".launch-cells");
      if (!cells) {
        cells = el("span", { "class": "launch-cells", "aria-hidden": "true" });
        for (var i = 0; i < 100; i++) cells.appendChild(el("i"));
        node.append(el("span", { text: "Launch progress" }), el("small"), el("b"), cells);
      }
      node.querySelector("small").textContent = "As of " + stamp;
      node.querySelector("b").textContent = n + "%";
      Array.from(cells.children).forEach(function (cell, i) { cell.classList.toggle("filled", i < n); });
    });
  }
  var last = null, listeners = [];
  function light(status) {
    launchGrid(status && status.launch);
    var was = last && last.state;
    if (status !== undefined) last = status;
    if (was && was !== "open" && last && last.state === "open" && window.City) window.City.say("The city is open.", "Somebody just unlocked it.");
    var said = reads(last), door = gate(last), word = door ? (door.is === "everybody" ? "open" : "whitelist") : site.door === "open" ? "open" : "whitelist";
    each(".lamp", function (node) { node.dataset.lamp = said.lamp; });
    each("[data-light-short]", function (node) { node.textContent = said.short; });
    each("[data-light-says]", function (node) { node.textContent = said.says; });
    each("[data-door]", function (node) { node.hidden = node.dataset.door !== word; });
    listeners.forEach(function (fn) { fn(last, said); });
  }
  function look() {
    if (!document.hidden) ask("/api/status").then(function (said) { light(said.ok ? said : null); });
  }

  // ---- Heads and whole people, drawn from their skin. ----------------------------------------------------------------------

  // where on the skin [x, y, wide, high] and where on the picture [x, y]; the second row lies on top of the first
  var BODY = [[8, 8, 8, 8, 4, 0, 40, 8], [20, 20, 8, 12, 4, 8, 20, 36], [44, 20, 4, 12, 0, 8, 44, 36], [36, 52, 4, 12, 12, 8, 52, 52], [4, 20, 4, 12, 4, 20, 4, 36], [20, 52, 4, 12, 8, 20, 4, 52]];
  function plain(pen, whole) {        // no skin known: somebody in grey
    pen.fillStyle = "#8f8b99"; pen.fillRect(whole ? 4 : 0, 0, 8, 8);
    pen.fillStyle = "#6d6979"; pen.fillRect(whole ? 4 : 0, 0, 8, 2);
    pen.fillStyle = "#211f29"; pen.fillRect(whole ? 5 : 1, 4, 2, 1); pen.fillRect(whole ? 9 : 5, 4, 2, 1);
    if (!whole) return;
    pen.fillStyle = "#57536a"; pen.fillRect(0, 8, 16, 12); pen.fillStyle = "#4a4657"; pen.fillRect(4, 8, 8, 12);
    pen.fillStyle = "#3a3746"; pen.fillRect(4, 20, 8, 12); pen.fillStyle = "#2c2a36"; pen.fillRect(8, 20, 1, 12);
  }
  function person(texture, whole) {
    var canvas = el("canvas", { "class": whole ? "body" : "face", width: whole ? 16 : 8, height: whole ? 32 : 8, "aria-hidden": "true" });
    var pen = canvas.getContext("2d");
    plain(pen, whole);
    if (!texture) return canvas;
    var skin = new Image();
    skin.onload = function () {
      var old = skin.naturalHeight === 32;
      pen.clearRect(0, 0, 16, 32);
      pen.imageSmoothingEnabled = false;
      if (!whole) {
        pen.drawImage(skin, 8, 8, 8, 8, 0, 0, 8, 8);
        pen.drawImage(skin, 40, 8, 8, 8, 0, 0, 8, 8);
        return;
      }
      BODY.forEach(function (part, i) {
        var from = part;
        if (old && i === 3) from = BODY[2];       // old skins have one arm and one leg for both sides
        if (old && i === 5) from = BODY[4];
        pen.drawImage(skin, from[0], from[1], part[2], part[3], part[4], part[5], part[2], part[3]);
        if (!old || i === 0) pen.drawImage(skin, part[6], part[7], part[2], part[3], part[4], part[5], part[2], part[3]);
      });
    };
    skin.src = "/head/" + texture + ".png";
    return canvas;
  }

  window.KRP = { el: el, each: each, ask: ask, phase: phase, clock: clock, day: day, ago: ago, when: when, until: until, gate: gate, many: many, person: person, offer: offer,
    onStatus: function (fn) { listeners.push(fn); }, redraw: function () { light(); } };

  // The homepage and the preview card share the same launch window.
  function edition(one) {
    var best = site.ultimate, promo = site.offer && site.offer.goods && site.offer.goods.ultimate;
    if (!best) return;
    var price = one && one.goods.ultimate || best;
    each('[data-ultimate="price"]', function (node) { node.textContent = price.price; });
    each('[data-ultimate="coins"]', function (node) { node.textContent = price.coins; });
    each('[data-ultimate="soon"]', function (node) { node.hidden = best.ready === true && best.inside.length > 0; });
    each('[data-ultimate="offer"]', function (node) {
      node.hidden = !promo || Date.now() >= Date.parse(site.offer.until);
      if (node.hidden) return;
      var date = function (when) { return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "America/Phoenix" }).format(new Date(when)); };
      node.textContent = "Launch offer · " + promo.price + " with " + promo.coins + " from noon " + date(site.offer.from) +
        " to noon " + date(site.offer.until) + " Arizona time." + (best.ready ? "" : " Applies only if orders open during that window.");
    });
  }

  if (site.demo) {
    document.body.append(el("p", { "class": "example", text: "Example: a made-up city, " + ({ before: "the day before the beta", beta: "in the beta", first: "on the first night", open: "open", house: "on an open house evening", everybody: "open to everybody", asleep: "asleep", turn: "a minute before the next season" }[site.demo]) + ". Nobody in it is real." }));
  }
  next();
  offered();
  light();
  look();
  setInterval(look, 30000);
  document.addEventListener("visibilitychange", look);
})();
