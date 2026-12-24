// A player's own page: the code from the game, and after that a phone with what the game knows about them.
(function () {
  "use strict";
  var KRP = window.KRP, el = KRP.el, site = window.SITE || {};
  var outside = document.querySelector("[data-out]"), inside = document.querySelector("[data-in]");
  var form = document.querySelector(".code-form"), field = form.elements.code, wrong = document.getElementById("code-wrong");
  var TEBEX = "https://checkout.tebex.io/payment-history/login";

  function dollars(n) { return "$" + Number(n || 0).toLocaleString("en-US"); }
  function price(one) {
    if (one.cents === null || one.cents === undefined || !one.currency) return "";
    try { return new Intl.NumberFormat("en-US", { style: "currency", currency: one.currency }).format(one.cents / 100); } catch (e) { return one.cents / 100 + " " + one.currency; }
  }
  function app(name, main, more, cls) {
    return el("section", { "class": "app " + (cls || "") }, el("h2", { text: name }), main ? el("p", { "class": "big", text: main }) : null, more ? el("p", { text: more }) : null);
  }
  function none(list) { return !Array.isArray(list) || !list.length; }

  function member(me) {
    var until = me.membership && me.membership.until * 1000 > Date.now() ? me.membership : null;
    var box = app("Membership", until ? until.name : "None", until ? "Paid until " + KRP.day(until.until) + "." : "Nothing is missing without one. It's looks and a bit of comfort.", "app-member");
    if (until) {
      box.append(el("p", { "class": "note", text: "It renews by itself every month, unless you have ended it at Tebex." }),
        el("p", { "class": "buttons" }, el("a", { "class": "key", href: TEBEX, rel: "noopener", text: "Manage or end it" })));
      if (/^https:\/\//.test(site.discord || "")) {
        box.append(el("h3", { text: "Your role on Discord" }), el("p", null, "Come to ", el("a", { href: site.discord, rel: "noopener", text: "our Discord" }), ", type ",
          el("kbd", { text: "/link" }), " there, then ", el("kbd", { text: "/refresh" }), ". Tebex's bot looks up your membership and gives you the role."));
      }
    } else box.append(el("p", { "class": "buttons" }, el("a", { "class": "key", href: "store.html", text: "To the store" })));
    return box;
  }
  function bought(me) {
    var box = app("What you bought");
    if (none(me.purchases)) box.append(el("p", { text: "Nothing so far. The city works without it." }));
    else {
      box.append(el("ul", { "class": "receipts" }));
      me.purchases.forEach(function (one) {
        box.lastChild.append(el("li", { "class": one.state === "delivered" ? "" : "off" }, el("b", { text: one.what }), el("span", { "class": "sum", text: price(one) }),
          el("span", { "class": "note", text: KRP.day(Date.parse(one.day + "T12:00") / 1000) + (one.order ? ", order ending in " + one.order : "") }), el("span", { "class": "state", text: one.state })));
      });
      box.append(el("p", { "class": "note" }, "Receipts, and everything about paying: ", el("a", { href: TEBEX, rel: "noopener", text: "your page at Tebex" }), "."));
    }
    return box;
  }
  function looks(me) {
    if (!Array.isArray(me.looks)) return null;
    var box = app("Your looks", null, me.looks.length ? null : "An empty wardrobe. Very honest.");
    if (me.looks.length) {
      box.append(el("ul", { "class": "slots owned" }));
      me.looks.forEach(function (one) { box.lastChild.append(el("li", null, el("b", { text: one.name }), el("span", { text: one.kind }))); });
    }
    return box;
  }
  function record(me) {
    if (none(me.sections)) return null;
    var box = app("Your record", null, null, "app-record");
    box.append(el("div", { "class": "sections" }));
    me.sections.forEach(function (part) {
      var list = el("ul");
      (part.lines || []).forEach(function (line) { list.append(el("li", { text: line })); });
      box.lastChild.append(el("div", null, el("h3", { text: part.title }), list));
    });
    return box;
  }
  function settings(me) {
    var box = app("Settings", null, null, "app-settings");
    var here = el("button", { "class": "key", type: "button", text: "Sign out" }), all = el("button", { "class": "key", type: "button", text: "Sign out everywhere" });
    here.addEventListener("click", function () { leave(false); });
    all.addEventListener("click", function () { leave(true); });
    if (me.on_boards !== null && me.on_boards !== undefined) {
      box.append(el("p", null, me.on_boards ? "You can be on the boards of this site. If you don't want that, type " : "You are on none of this site's boards. If you want to be, type ",
        el("kbd", { text: me.on_boards ? "/website hide" : "/website show" }), " in the game."));
    }
    box.append(el("p", { "class": "buttons" }, here, all),
      el("h3", { text: "Forget me" }),
      el("p", null, "Type ", el("kbd", { text: "/website forget" }), " in the game. This page is deleted and every sign-in ends. It has to be there, because nothing on this site can reach into the game. Your things in the city stay."));
    return box;
  }

  function show(me) {
    var money = me.money || {}, family = me.family;
    var facts = [["Cash", dollars(money.cash), "cash"], ["Bank", dollars(money.bank), "cash"], ["Coins", Number(money.coins || 0).toLocaleString("en-US"), "gold"]];
    var phone = el("section", { "class": "handset", "aria-label": "You" },
      el("div", { "class": "handset-top" }, el("span", { text: "KRP" }), el("span", { text: "as of " + (Date.now() / 1000 - me.at < 72000 ? KRP.clock(me.at) : KRP.day(me.at)) })),
      el("div", { "class": "me" }, KRP.person(me.head, true),
        el("div", null, el("h1", { tabindex: "-1", text: me.name }), me.rank ? el("span", { "class": "tag", text: me.rank }) : null,
          el("p", { "class": "level" }, "Level ", el("b", { text: me.level }), me.prestige ? ", prestige " + me.prestige : ""),
          el("p", { "class": "note", text: (me.hours ? Math.round(me.hours) + " hours, " : "") + "here since " + KRP.day(me.since) }))),
      el("dl", { "class": "wallet" }));
    facts.forEach(function (fact) { phone.lastChild.append(el("div", null, el("dt", { text: fact[0] }), el("dd", { "class": fact[2], text: fact[1] }))); });
    var small = el("div", { "class": "tiles" });
    if (Array.isArray(me.homes)) small.append(app("Home", me.homes[0] || "None yet", me.homes.length > 1 ? "and " + me.homes.slice(1).join(", ") : me.homes.length ? "" : "A room is $150 a week."));
    if (!none(me.businesses)) small.append(app("Business", me.businesses[0], me.businesses.length > 1 ? "and " + me.businesses.slice(1).join(", ") : ""));
    if (family) small.append(app("Family", family.name + (family.tag ? " [" + family.tag + "]" : ""), family.role));
    if (me.tester) small.append(app("Tester", "No. " + me.tester, ""));
    if (me.reports !== undefined && me.reports !== null) small.append(app("Bug reports", String(me.reports), "approved" + (!me.tester && me.reports < 10 ? ". Ten make you a tester." : "")));
    phone.append(small);
    inside.replaceChildren(el("div", { "class": "desk" }, phone, el("div", { "class": "open-apps" }, member(me), bought(me), looks(me), record(me), settings(me))));
    outside.hidden = true;
    inside.hidden = false;
  }
  function out(says) {
    inside.hidden = true;
    inside.replaceChildren();
    outside.hidden = false;
    wrong.textContent = says || "";
  }
  function leave(everywhere) {
    KRP.ask("/api/logout", { everywhere: everywhere }).then(function (said) {
      if (!said.ok) return KRP.each(".app-settings", function (box) { box.append(el("p", { role: "alert", text: said.say || "That didn't work. Try again in a minute." })); });
      out();
      field.focus();
    });
  }
  var signed = false, was = "";
  function look(entered) {
    return KRP.ask("/api/me").then(function (me) {
      if (me.player) {
        var text = JSON.stringify(me.player);
        if (text !== was || inside.hidden) show(me.player);     // nothing new: leave whoever reads alone
        was = text;
        if (entered) { inside.querySelector("h1").focus(); if (window.City) window.City.say("Welcome home."); }
        signed = true;
      } else if (me.ok && signed) { signed = false; out("You are signed out."); }
      else if (me.code === 503) out(me.say);
      else if (me.code === 0 || me.code === 404) out("The city sleeps, so nobody can sign in right now.");
    });
  }

  // The game shows the code as BCDF GHJK, so that is how it looks here while one types.
  field.addEventListener("input", function () {
    var plain = field.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8);
    var end = field.selectionStart === field.value.length;
    var text = plain.length > 4 ? plain.slice(0, 4) + " " + plain.slice(4) : plain;
    if (end && field.value !== text) field.value = text;
    wrong.textContent = "";
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var plain = field.value.toUpperCase().replace(/[^A-Z]/g, ""), button = form.querySelector("button");
    if (plain.length !== 8) { wrong.textContent = "The code has eight letters."; field.focus(); return; }
    button.disabled = true;
    button.textContent = "Checking";
    KRP.ask("/api/login", { code: plain }).then(function (said) {
      button.disabled = false;
      button.textContent = "Let me in";
      if (said.ok) { field.value = ""; if (window.City) window.City.sound("lock"); look(true); return; }
      wrong.textContent = said.say || "The city sleeps, so nobody can sign in right now.";
      field.select();
    });
  });
  look();
  setInterval(function () { if (signed && !document.hidden) look(); }, 60000);
})();
