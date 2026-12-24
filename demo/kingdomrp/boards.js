// The Hall of Fame: one board at a time, the first three as statues.
(function () {
  "use strict";
  var KRP = window.KRP, el = KRP.el;
  var tabs = document.querySelector("[data-tabs]"), stage = document.querySelector("[data-board]"), empty = document.querySelector("[data-empty]");
  var boards = [], shown = "";

  function crest(name) {      // a family has no skin, it has letters
    var tag = /\[([^\]]+)\]/.exec(name);
    return el("span", { "class": "crest", "aria-hidden": "true", text: (tag ? tag[1] : name).slice(0, 4) });
  }
  // A long name on a plinth breaks where a word in it begins, not in the middle of one.
  function who(name) {
    var b = el("b", { "class": "who-name" });
    name.replace(/([a-z0-9_])(?=[A-Z])|(_)(?=[a-z0-9])/g, "$1$2\n").split("\n").forEach(function (part, i) { if (i) b.append(el("wbr")); b.append(part); });
    return b;
  }
  function statue(row, families) {
    return el("li", { "class": "statue place-" + row.place },
      families ? crest(row.name) : KRP.person(row.head, true),
      el("div", { "class": "plinth-" + row.place },
        el("span", { "class": "place", text: row.place }),
        who(families ? row.name.replace(/ \[[^\]]+\]$/, "") : row.name),
        row.tag ? el("span", { "class": "tag", text: row.tag }) : null,
        el("span", { "class": "value", text: row.value })));
  }
  function line(row, families) {
    return el("li", null,
      el("span", { "class": "place", text: row.place }),
      families ? el("span") : KRP.person(row.head, false),
      el("b", { "class": "who-name", text: row.name }, row.tag ? el("span", { "class": "tag", text: row.tag }) : null),
      el("span", { "class": "value", text: row.value }));
  }
  function show(id, focus) {
    var board = boards.filter(function (one) { return one.id === id; })[0] || boards[0];
    if (!board) return;
    shown = board.id;
    [].forEach.call(tabs.children, function (tab) {
      var on = tab.dataset.id === shown;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on) {
        // Moves the strip sideways only, never the page.
        tabs.scrollTo({ left: tab.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2 });
        if (focus) tab.focus();
      }
    });
    stage.setAttribute("aria-labelledby", "tab-" + shown);
    if (board.arena) return stage.replaceChildren(el("div", { "class": "wrap stage-say" }, el("h2", { text: board.title }), el("p", { text: "Every title, who holds it, and how to take it." })), KRP.arena.wall());
    var families = board.of === "families", rows = board.rows || [];
    var first = el("ol", { "class": "statues", "aria-label": "The first three" }), rest = el("ol", { "class": "rest wrap", start: 4, "aria-label": "Fourth to tenth place" });
    rows.forEach(function (row) { (row.place <= 3 ? first : rest).append(row.place <= 3 ? statue(row, families) : line(row, families)); });
    stage.replaceChildren(
      el("div", { "class": "wrap stage-say" }, el("h2", { text: board.title }), board.how ? el("p", { text: board.how }) : null),
      rows.length ? first : el("p", { "class": "wrap stage-empty", text: "Nobody is on this one yet. That could be you." }));
    if (rest.children.length) stage.append(rest);
  }
  // A new board: one level further up. The one before it stops.
  var up = null;
  function rise() { if (up) up.stop(); up = window.City ? window.City.sound("level", { loud: 0.7, after: 0.06 }) : null; }
  function build() {
    tabs.replaceChildren.apply(tabs, boards.map(function (board) {
      var tab = el("button", { type: "button", role: "tab", id: "tab-" + board.id, "data-id": board.id, "aria-controls": "board", text: board.title });
      tab.addEventListener("click", function () { rise(); show(board.id); history.replaceState(null, "", "#" + board.id); });
      return tab;
    }));
    tabs.hidden = false;
  }
  tabs.addEventListener("keydown", function (e) {
    var step = { ArrowRight: 1, ArrowLeft: -1 }[e.key], at = boards.map(function (one) { return one.id; }).indexOf(shown);
    var to = e.key === "Home" ? 0 : e.key === "End" ? boards.length - 1 : step ? (at + step + boards.length) % boards.length : -1;
    if (to < 0) return;
    e.preventDefault();
    rise(); show(boards[to].id, true);
  });
  window.addEventListener("hashchange", function () { show(location.hash.slice(1)); });

  var was = "";
  function look() {
    if (document.hidden) return;
    // The Arena is the first board; it is there as soon as the city says who holds what (arena.js).
    Promise.all([KRP.ask("/api/boards"), KRP.arena.ask()]).then(function (both) {
      var said = both[0], arena = both[1], list = (arena ? [{ id: "arena", title: "The Arena", arena: true }] : []).concat(said.ok ? said.boards : []);
      if (!list.length || !said.ok && boards.length) {
        if (!boards.length && KRP.phase() === "before") empty.textContent = "Nobody is up here yet. Yours could be the first name.";
        return;
      }
      var text = arena + JSON.stringify(list);
      if (said.at) document.querySelector("[data-board-age]").textContent = "Counted " + KRP.ago(said.at) + " ago.";
      if (text === was) return;       // nothing new: leave whoever reads alone
      was = text;
      boards = list;
      build();
      show(shown || location.hash.slice(1));
    });
  }
  look();
  setInterval(look, 120000);
})();
