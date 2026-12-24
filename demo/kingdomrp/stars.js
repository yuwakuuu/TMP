// The stars of the start page: five in the headline of the police, and four on the way down that one picks up.
(function () {
  "use strict";
  var City = window.City, small = window.innerWidth < 900;
  function button(name, label) {
    var node = document.createElement("button");
    node.type = "button";
    node.className = name;
    node.setAttribute("aria-label", label);
    return node;
  }

  // ---- Five stars. Pressing one hits it, lights the ones before it, and marks who they send. ---------------------------------

  var cards = [].slice.call(document.querySelectorAll("#wanted .heat > li")), head = document.getElementById("wanted-h");
  if (head && cards.length) {
    var row = document.createElement("div");
    row.className = "five";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "How many stars do you have?");
    head.before(row);
    head.closest("section").classList.add("found-in");
    var five = cards.map(function (card, i) {
      var node = button("", card.querySelector("b").textContent.replace(".", ""));
      node.setAttribute("aria-pressed", "false");
      row.append(node);
      node.addEventListener("click", function () { choose(i); });
      var star = KrpStar.show(node, { size: small ? Math.min(54, Math.floor(window.innerWidth / 7.4)) : 96, speed: 0.7 });
      star.turn(-0.7 - i * 0.35);
      return { node: node, star: star };
    });
    var choose = function (n) {
      five.forEach(function (one, i) {
        one.node.setAttribute("aria-pressed", String(i === n));
        one.star.fill(i > n ? 0 : 1);
        cards[i].classList.toggle("called", i === n);
        if (i <= n) cards[i].classList.remove("dark");
      });
      five[n].star.hit();
      if (window.City) City.heat(n + 1);
      // On a phone the cards are below each other: the one that was called comes into sight after the hit.
      if (small) setTimeout(function () { cards[n].scrollIntoView({ block: "nearest", behavior: KrpStar.calm() ? "auto" : "smooth" }); }, 520);
    };
  }

  // ---- Four on the way down. They come back after an hour. --------------------------------------------------------------------

  var worth = 250;
  ["join", "box", "fam", "questions"].forEach(function (id, i) {
    var title = document.getElementById(id + "-h"), notes = window.City && City.notes, had = notes && notes.stars || {};
    if (!title || Date.now() - (had[id] || 0) < 3600000) return;
    var node = button("found", "A star. Pick it up."), star = KrpStar.show(node, { size: small ? 56 : 88 }), taken = false;
    node.style.animationDelay = -i * 0.7 + "s";
    title.parentNode.classList.add("has-found");
    title.closest("section").classList.add("found-in");
    title.after(node);
    function take() {
      if (taken) return;
      taken = true;
      star.burst();
      if (document.activeElement === node) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
      if (window.City) {
        if (notes) { notes.stars = had; had[id] = Date.now(); City.save(); }
        City.sound("star");
        City.earn(worth, "a star");
      } else document.dispatchEvent(new CustomEvent("found", { detail: worth }));
      setTimeout(function () { star.stop(); node.remove(); }, 1300);
    }
    node.addEventListener("click", take);
    // As in a game: going through it is enough. A finger has to mean it.
    node.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") take(); });
  });

  // ---- And who is on the way: the police cards know the stars one really has. ---------------------------------------------------

  var list = document.querySelector(".heat"), wanted = document.getElementById("wanted");
  if (!City || !list) return;
  var line = document.createElement("p"), words = ["no", "one star", "two stars", "three stars", "four stars", "five stars"];
  line.className = "heat-now";
  list.before(line);
  function look() {
    var n = City.stars;
    [].forEach.call(list.children, function (li, i) { li.classList.toggle("coming", i < n); });
    wanted.classList.toggle("hot", n > 0);
    line.textContent = n ? "You have " + words[n] + " right now." : "Right now nobody is looking for you.";
  }
  City.on("stars", look); look();
})();
