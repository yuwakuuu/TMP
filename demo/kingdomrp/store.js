// The store's page. It lists what we sell, asks for the name, and hands over to Tebex, who takes the payment.
// It talks to Tebex's Headless API (docs.tebex.io/developers/headless-api) with the store's public token out of site.js.
(function () {
  "use strict";
  var site = window.SITE || {}, KRP = window.KRP, goods = site.goods || {};
  var token = /^[\w-]{4,80}$/.test(site.tebex || "") ? site.tebex : "";
  var api = site.tebexApi || "https://headless.tebex.io/api";
  var order = document.querySelector("[data-order]"), form = order.querySelector("form");
  var now = null, player = null;       // what is being bought, and for whom
  var pay = order.querySelector("[data-order-pay]"), PAY = pay.textContent, ready = "";      // ready: a basket that Tebex left without the code
  function code() { return window.Holiday ? window.Holiday.code() : ""; }

  function find(name) { return order.querySelector("[data-order-" + name + "]"); }
  function money(n, currency) {
    try { return new Intl.NumberFormat("en-US", { style: "currency", currency: currency, trailingZeroDisplay: "stripIfInteger" }).format(n); }
    catch (e) { return n + " " + currency; }
  }
  function same(name) { return String(name).toLowerCase().replace(/[\s,.]/g, ""); }

  // The villager of Gil+ turns beside the name. Whoever hits him sees why he is worth something.
  var gil = document.querySelector("[data-gil]");
  if (gil && window.KrpStar) {
    var he = window.KrpStar.show(gil, { shape: "head", size: Math.round(Math.max(118, Math.min(190, window.innerWidth / 9.5))), speed: 0.55 });
    gil.addEventListener("click", function () { he.hit(); });
  }

  // Preview the case before launch. Only a released edition participates in checkout.
  var best = site.ultimate || {};
  if (best.price) {
    var contents = Array.isArray(best.inside) ? best.inside : [];
    var released = best.ready === true && !best.proposal && contents.length > 0;
    var details = document.querySelector("[data-edition-details]");
    document.getElementById("ultimate").hidden = false;
    document.querySelector('[data-price="ultimate"]').textContent = best.price;
    if (released || best.proposal) {
      if (best.proposal) details.append(KRP.el("p", { text: "Proposed contents" }));
      var list = KRP.el("ul");
      contents.forEach(function (line) { list.append(KRP.el("li", { text: line })); });
      details.append(list);
    } else {
      details.append(KRP.el("p", { text: "We’ll announce what’s inside before orders open." }));
    }
    if (released) goods.ultimate = { name: "KingdomRP Legacy", price: best.price };
    if (location.hash === "#ultimate") document.getElementById("ultimate").scrollIntoView();
  }

  // ---- What there is, and what it costs. ---------------------------------------------------------------------------------

  function each(fn) { Object.keys(goods).forEach(function (id) { fn(id, goods[id]); }); }
  // Beside a new price or number stands the usual one, crossed out. Without one there is nothing beside it.
  function put(node, now, usual) {
    var old = node.previousElementSibling;
    if (old && old.classList.contains("was")) old.remove();
    if (node.textContent !== now) node.textContent = now;
    if (usual && usual !== now) node.before(KRP.el("s", { "class": "was" }, KRP.el("span", { "class": "hide", text: "Usually " }), usual, KRP.el("span", { "class": "hide", text: ". Now " })), " ");
  }
  // The launch offer as far as it counts for one of the goods: as long as Tebex hasn't answered, what site.js says; after that, only when
  // Tebex itself takes something off.
  var offer = null;
  function off(id) { var one = goods[id]; return offer && offer.goods[id] && (!one.ident || one.was) ? offer.goods[id] : null; }
  function prices() {
    offer = KRP.offer();
    var some = false, until = offer && new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "America/Phoenix" }).format(new Date(offer.until));
    each(function (id, one) {
      var less = off(id), usual = one.usual || (one.usual = one.price), now = one.ident ? one.price : less && less.price || usual;
      some = some || !!less;
      one.now = now; one.then = less || one.was ? one.was || usual : "";
      KRP.each('[data-price="' + id + '"]', function (node) { put(node, now, one.then); });
      KRP.each('[data-coins="' + id + '"]', function (node) {
        var said = node.dataset.usual || (node.dataset.usual = node.textContent), more = less && less.coins;
        if (more && !/coins/.test(said)) more = more.replace(" coins", "");
        put(node, more || said, more ? said : "");
      });
      KRP.each('[data-offer-on="' + id + '"]', function (node) { node.hidden = !less; });
      KRP.each('[data-offer-not="' + id + '"]', function (node) { node.hidden = !!less; });
      KRP.each("[data-offer-then]", function (node) { if (id === "gil-plus" && less) node.textContent = "After that " + one.then + " a month."; });
      KRP.each('[data-buy="' + id + '"]', function (button) { button.hidden = !one.ident; });
      KRP.each('[data-soon="' + id + '"]', function (node) {
        node.hidden = !!one.ident;
        node.textContent = KRP.phase() === "before" ? "From Christmas Day" : "Not on sale yet";
      });
    });
    var hand = site.songsAndBuilds || {}, less = offer && offer.songsAndBuilds || {}, count = less.first;
    KRP.each("[data-hand]", function (node) { var id = node.dataset.hand; if (hand[id]) put(node, less[id] || hand[id], less[id] ? hand[id] : ""); });
    KRP.each("[data-offer-hand]", function (node) { node.hidden = !less.song; node.textContent = "Launch offer until " + until + (count ? ". For buildings it counts for the first " + count + " orders." : "."); });
    KRP.each("[data-offer]", function (node) { node.hidden = !some; });
    KRP.each("[data-offer-says]", function (node) { if (some) node.textContent = "Through " + until + " at noon in Arizona, get double coins on discounted packs and the first month of Gil+."; });
    clearInterval(ticking);
    if (some) { ticking = setInterval(tick, 1000); tick(); }
  }
  // How long it still runs. It ends once and doesn't start again.
  var ticking = 0;
  function tick() {
    var left = Math.ceil((offer.until - Date.now()) / 1000), days = Math.floor(left / 86400), two = function (n) { return (n < 10 ? "0" : "") + n; };
    if (left <= 0) return prices();
    KRP.each("[data-offer-clock]", function (node) { node.textContent = (days ? days + "d " : "") + [two(Math.floor(left / 3600) % 24), two(Math.floor(left / 60) % 60), two(left % 60)].join(":"); });
  }
  var when = document.querySelector("[data-store-when]");
  function closed(text) {
    if (text) when.textContent = text;
    else if (KRP.phase() !== "before") when.textContent = "The store isn't open yet. It won't be long.";
    when.hidden = false;
  }

  function tebex(path, send) {
    var how = { headers: { Accept: "application/json" }, credentials: "omit" };
    if (send) { how.method = "POST"; how.headers["Content-Type"] = "application/json"; how.body = JSON.stringify(send); }
    var said = fetch(api + path, how).then(function (answer) {
      return answer.json().then(function (said) {
        if (!answer.ok || said.success === false) throw new Error(said.detail || said.title || said.message || "");
        return said.data;
      });
    });
    if (window.KrpStar) KrpStar.wait(said);
    return said;
  }
  function open() {
    tebex("/accounts/" + token + "/categories?includePackages=1").then(function (groups) {
      var all = [].concat.apply([], groups.map(function (group) { return group.packages || []; }));
      var found = 0;
      each(function (id, one) {
        // Only what we name in site.js: an older package that is still at Tebex never shows up here.
        var there = all.filter(function (pack) { return one.id ? String(pack.id) === String(one.id) || pack.ident === one.id : same(pack.name) === same(one.name); })[0];
        if (!there) return;
        one.ident = String(there.ident || there.id);
        one.price = money(there.total_price, there.currency);
        one.was = there.discount > 0 ? money(+there.total_price + +there.discount, there.currency) : "";
        one.monthly = there.type === "subscription";
        found++;
      });
      prices();
      if (found) when.hidden = true; else closed("Nothing is on sale right now.");
    }).catch(function () {
      closed("The store can't be reached right now. Try again in a minute.");
      if (/^https:\/\//.test(site.store || "")) when.append(" Or use ", KRP.el("a", { href: site.store, rel: "noopener", text: "Tebex's own page of it" }), ".");
    });
  }

  // ---- The order: a name, a look at it, and off to Tebex. One thing at a time. ---------------------------------------------

  function step(name) {
    KRP.each("[data-step]", function (node) { node.hidden = node.dataset.step !== name; });
    wrong("");
    ready = "";
    pay.textContent = PAY;
    var gift = find("code");
    gift.hidden = !code();
    if (code()) gift.textContent = "The code " + code() + " goes in by itself: " + window.Holiday.percent + "% off" + (now.monthly ? " the first month" : "") + ". Tebex shows the price with it before you pay.";
    // The last step puts nobody on its button: a double click on "that is me" would pay unread.
    var first = order.querySelector('[data-step="' + name + '"]' + { name: " [name=player]", check: " button", pay: "" }[name]);
    if (first) first.focus();
  }
  function wrong(text) { find("wrong").textContent = text; if (text) find("wrong").scrollIntoView({ block: "nearest" }); }
  function edition() { return form.elements.edition.value; }

  KRP.each("[data-buy]", function (button) {
    button.addEventListener("click", function () {
      if (!goods[button.dataset.buy] || !goods[button.dataset.buy].ident) return;
      now = goods[button.dataset.buy];
      // An old browser without <dialog>: send them to Tebex's own page if we have it, rather than throw on showModal.
      if (!order.showModal) { if (/^https:\/\//.test(site.store || "")) location.assign(site.store); return; }
      find("name").textContent = now.name;
      var less = off(button.dataset.buy);
      find("price").textContent = now.now + (now.monthly ? (less ? " the first month" : " a month") : "");
      find("offer").hidden = !less;
      if (less) find("offer").textContent = "Launch offer: " + (less.coins || "") + (now.monthly ? " in the first month. After that " + now.then + " a month." : " instead of " + now.name + ".");
      KRP.each("[data-order-renews]", function (node) { node.hidden = !now.monthly; });
      order.showModal();
      step("name");
    });
  });
  function hear(name) { if (window.City) window.City.sound(name); }
  KRP.each("[data-buy]", function (button) { button.dataset.sound = "till"; });
  KRP.each("[data-order-close], [data-order-no]", function (button) { button.dataset.sound = "back"; });
  find("close").addEventListener("click", function () { order.close(); });
  order.addEventListener("cancel", function () { hear("back"); });
  order.addEventListener("click", function (e) { if (e.target === order) { hear("back"); order.close(); } });
  KRP.each("[data-order-no]", function (button) { button.addEventListener("click", function () { step("name"); }); });

  var hint = find("hint").textContent;
  KRP.each("[name=edition]", function (radio) {
    radio.addEventListener("change", function () {
      find("hint").textContent = edition() === "java" ? hint : "Your gamertag. On our server Bedrock names have a dot in front: we add it.";
      wrong("");
    });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (form.querySelector('[data-step="name"]').hidden) return;
    var typed = form.elements.player.value.trim();
    if (edition() === "bedrock") {
      // As the server writes it: a dot in front, no spaces, sixteen characters with the dot.
      var tag = ("." + typed.replace(/^\./, "").replace(/\s+/g, "_")).slice(0, 16);
      if (!/^\.[^\s<>"]{1,15}$/.test(tag)) return wrong("Type your gamertag.");
      return check(tag, null, "On our server you are " + tag + ". Bedrock heads can't be looked up from here, so read the name once more.");
    }
    if (!/^\w{3,16}$/.test(typed)) return wrong("A Java name has 3 to 16 letters, numbers or _. Playing on a phone or tablet? Then pick Bedrock.");
    var button = form.querySelector("[type=submit]");
    button.disabled = true;
    KRP.ask("/api/who?name=" + encodeURIComponent(typed)).then(function (who) {
      button.disabled = false;
      if (who.ok && who.there === false) return wrong("There is no Java player with that name. Look at the spelling, or pick Bedrock.");
      if (who.ok && who.there) return check(who.name, who.head, "Is this you?");
      check(typed, null, "The name can't be looked up right now, so read it once more. Is this you?");
    });
  });
  function check(name, head, says) {
    player = name;
    KRP.each("[data-order-player]", function (node) { node.textContent = name; });
    find("face").replaceChildren(KRP.person(head, true));
    find("says").textContent = says;
    step("check");
  }
  find("yes").addEventListener("click", function () { step("pay"); });

  // Only Tebex's own address may follow, whatever the answer says.
  function theirs(address) {
    try {
      var to = new URL(address, location.href);
      if (to.protocol === "https:" && /(^|\.)tebex\.io$/.test(to.hostname)) return to.href;
      if (site.demo && to.origin === location.origin) return to.href;
    } catch (e) { /* not an address */ }
    return "";
  }
  function stopped(says, button) {
    pay.disabled = false;
    pay.textContent = button || PAY;
    wrong(says + " Nothing was paid.");
  }
  function reason(e, silent) { return e.message && !/fetch|JSON/i.test(e.message) ? "Tebex says: " + e.message : silent; }
  pay.addEventListener("click", function () {
    if (ready) return location.assign(ready);
    var here = location.origin + location.pathname, shop = "/accounts/" + token + "/baskets", basket = "";
    pay.disabled = true;
    pay.textContent = "Asking Tebex";
    wrong("");
    tebex(shop, { username: player, complete_url: here + "?order=done", cancel_url: here + "?order=left", complete_auto_redirect: true })
      .then(function (made) {
        basket = encodeURIComponent(made.ident);
        return tebex("/baskets/" + basket + "/packages", { package_id: now.ident, quantity: 1 });
      })
      .then(function (filled) {
        var to = theirs(filled.links && filled.links.checkout), gift = code();
        if (!to) throw new Error("");
        if (!gift) return location.assign(to);
        // Nobody is sent on to the full price without a word: if the code isn't taken, the next press goes on without it.
        return tebex(shop + "/" + basket + "/coupons", { coupon_code: gift }).then(function () { location.assign(to); }, function (e) {
          stopped("The code " + gift + " wasn't taken. " + reason(e, "Tebex didn't answer.") + " Go on without it, or type it in the coupon field on Tebex's page.", "Go on without the code");
          ready = to;
        });
      })
      .catch(function (e) { stopped(reason(e, "Tebex didn't answer.")); });
  });
  // Coming back with the browser's own button finds the page as it was left.
  window.addEventListener("pageshow", function (e) { if (e.persisted) { pay.disabled = false; order.close(); } });

  // ---- And the rest. ---------------------------------------------------------------------------------------------------------

  var back = new URLSearchParams(location.search).get("order");
  KRP.each("[data-back]", function (node) { node.hidden = node.dataset.back !== back; });
  if (back) history.replaceState(null, "", location.pathname);
  var mail = site.mail || "";
  if (/^[^\s@<>"]+@[^\s@<>"]+$/.test(mail)) KRP.each("[data-ask-mail]", function (a) { a.href = "mailto:" + mail; a.hidden = false; });
  // Whoever is signed in needn't type their name.
  KRP.ask("/api/me").then(function (me) {
    if (!me.player || form.elements.player.value) return;
    form.elements.player.value = me.player.name;
    form.elements.edition.value = me.player.bedrock ? "bedrock" : "java";
  });
  prices();
  if (token) open(); else closed("Checkout is off for this preview.");
})();
