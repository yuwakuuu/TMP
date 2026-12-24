// The Arena: who holds which title, as a wall of fight posters. The Hall of Fame hangs it up as its first board (boards.js), the start page shows three.
(function () {
  "use strict";
  var KRP = window.KRP, el = KRP.el;
  var LADDER = { "duels-1v1": "1v1", "duels-2v2": "2v2", "duels-3v3": "3v3", "duels-ffa": "Free for all", "duels-royale": "Royale" };
  var PRIZE = { "duels-1v1": "sword", wfc: "belt", "bounty-hunter": "badge", chicken: "egg", horse: "saddle", racer: "helmet", hunter: "antlers" };    // what stands there until somebody comes
  var FIRST = ["duels-1v1", "wfc", "chicken", "horse", "racer", "hunter"];        // the order on the start page
  var strip = document.querySelector("[data-arena]"), titles = [], ladder = "duels-1v1";

  // The drawing in the colour that comes nearest to the breed.
  function animal(id, breed) {
    var said = (breed || "").toLowerCase(), horse = id === "horse";
    var coat = /frost|white|freez|slush|snow|blizz|ghost(?! pepper)|gr[ae]y|creamy|zebra|scrap|metal|tin|steel/.test(said) ? "white"
      : /night|black|void|dark|galaxy|dumpster|pickpocket|alley|ghost pepper/.test(said) ? "black"
      : /gold|corn|barley|sequin|rhinestone|disco|saint|ember|rose/.test(said) ? "gold" : horse ? "brown" : "red";
    return picture("champ-" + (horse ? "horse-" : "bird-") + coat);
  }
  function picture(name) { return el("img", { "class": "champ", src: "img/" + name + ".webp", alt: "" }); }
  function add(tag, has, list) { return el.apply(null, [tag, has].concat(list)); }

  function record(row) {
    if (row.won === null) return "";
    return row.lost === null ? KRP.many(row.won, "win") : row.won + " won, " + row.lost + " lost";
  }
  function runner(title, row, i) {
    var worth = row.points !== null ? row.points.toLocaleString("en-US") : record(row);
    return el("li", null, el("i", { text: i + 2 }), KRP.person(row.head, false), el("b", { text: row.name }, row.of ? el("small", { text: "of " + row.of }) : null), el("span", { text: worth }));
  }
  function how(title) {
    var parts = /^(.*?):?\s*(\/\S.*)$/.exec(title.how || "");
    return title.how ? el("p", { "class": "take-it" }, el("b", { text: "How to take it: " }), parts ? parts[1] + "." : title.how, parts ? el("kbd", { text: parts[2] }) : null) : null;
  }
  // small: on the start page, without the two behind. ladders: the duels, in one wide poster with a switch.
  function poster(title, small, ladders) {
    var best = title.rows[0], beast = title.group === "animals";
    var ring = el("div", { "class": "ring" }, !best ? picture("prize-" + (PRIZE[title.id] || "sword")) : beast ? animal(title.id, best.breed) : KRP.person(best.head, true), best && beast ? KRP.person(best.head, false) : null);
    if (best && !beast) ring.firstChild.classList.add("champ");
    if (best && beast) ring.lastChild.classList.add("whose");
    var who = best ? el("p", { "class": "who" }, el("b", { text: best.name }), beast && best.of ? el("span", { text: [best.breed, "of " + best.of].filter(Boolean).join(", ") }) : null, best.tag ? el("span", { "class": "tag", text: best.tag }) : null)
      : el("p", { "class": "who" }, el("b", { text: "Nobody yet." }), el("span", { text: "It could be you." }));
    if (best) who.style.setProperty("--n", Math.max(5, best.name.length));
    var tape = best && [[best.rank, "Rank"], [best.points !== null && best.points.toLocaleString("en-US"), title.unit || "points"], [record(best) && (best.lost === null ? best.won : best.won + "\u2013" + best.lost), best.lost === null ? "won" : "won and lost"]]
      .filter(function (one) { return one[0]; }).map(function (one) { return el("div", null, el("dt", { text: one[1] }), el("dd", { text: one[0] })); });
    var say = [el("h3", { text: ladders && ladders.children.length > 1 ? "The Duels" : title.title }), ladders && ladders.children.length > 1 ? ladders : null, who,
      tape && tape.length ? add("dl", { "class": "tape" }, tape) : null,
      best && best.best ? el("p", { "class": "feat", text: best.best }) : null,
      !small && title.rows.length > 1 ? add("ol", { "class": "runners", start: 2, "aria-label": "Behind them" }, title.rows.slice(1).map(function (row, i) { return runner(title, row, i); })) : null,
      how(title)];
    if (!ladders) say.splice(2, 0, ring);
    return add("article", { "class": "poster " + (/^(animals|wheels|wild)$/.test(title.group) ? title.group : "fights") + (best ? "" : " nobody") + (ladders ? " main" : "") + (/^(duels|wfc)/.test(title.id) ? " roped" : ""), "aria-label": ladders ? "Duels" : null }, ladders ? [ring, add("div", { "class": "main-say" }, say)] : say);
  }
  function duels(list) {
    var one = list.filter(function (title) { return title.id === ladder; })[0] || list[0];
    var pick = add("div", { "class": "ladders", role: "group", "aria-label": "Which duel" }, list.map(function (title) {
      var button = el("button", { type: "button", "aria-pressed": String(title === one), text: LADDER[title.id] || title.title });
      button.addEventListener("click", function () {
        ladder = title.id;
        var old = button.closest(".poster"), fresh = duels(list);
        fresh.classList.add("still");
        old.replaceWith(fresh);
        fresh.querySelector('[aria-pressed="true"]').focus();
      });
      return button;
    }));
    return poster(one, false, pick);
  }

  KRP.arena = {
    // Is there a word from the city about its champions? Then boards.js puts the wall up as its first board.
    ask: function () {
      return KRP.ask("/api/champions").then(function (said) {
        titles = said.ok ? said.champions : [];
        return titles.length ? JSON.stringify(titles) : "";
      });
    },
    wall: function () {
      var fights = titles.filter(function (title) { return LADDER[title.id]; }), rest = titles.filter(function (title) { return !LADDER[title.id]; });
      return add("div", { "class": "arena wrap" }, (fights.length ? [duels(fights)] : []).concat(rest.map(function (title) { return poster(title); })));
    }
  };

  if (strip) KRP.arena.ask().then(function (said) {
    if (!said) return;
    var known = FIRST.map(function (id) { return titles.filter(function (title) { return title.id === id; })[0]; }).filter(Boolean);
    var held = known.filter(function (title) { return title.rows.length; });
    strip.querySelector("[data-three]").replaceChildren(add("div", { "class": "arena swipe" }, held.concat(known.filter(function (title) { return !title.rows.length; })).slice(0, 3).map(function (title) { return poster(title, true); })));
    strip.hidden = false;
  });
})();
