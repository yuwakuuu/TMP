// "Your day in the city": a poster of what one did on this page, made in the browser and kept nowhere. A panel for every kind of
// thing one did, four numbers, and a stamp with the verdict. Needs city.js and tags.js (saving a picture); asks wall.js for the
// painting. Loaded when one comes near the end of the page.
(function () {
  "use strict";
  var City = window.City, Spray = window.Spray, room = document.getElementById("today");
  if (!City || !Spray || !room) return;
  var W = 1080, H = 1350, EDGE = 26, ART = 760, BAND = [842, 1064], OWN = 1.9;

  // What stands on the panels. A picture is wide (1200 or 1600 by 1200, in two layers) or tall (600 by 1200); `top` is where it
  // is cut above, for each of the two.
  var DEEDS = [
    { id: "rob", word: "Got paid", top: [0.17, 0.25], did: function (d) { return d.made > 0 && !honest(d); } },
    { id: "run", word: "Ran", top: [0.13, 0.17], did: function (d) { return d.lost > 0 || City.stars > 0; } },
    { id: "drive", word: "Drove", top: [0.2, 0.3], did: function (d) { return some(d.own, ["cart", "horse", "sedan", "hauler", "gt", "mauler", "cruiser"]); } },
    { id: "own", word: "Moved in", top: [0.22, 0.24], did: function (d) { return some(d.own, ["room", "villa", "bank"]); } },
    { id: "fish", word: "Fished", top: [0.24, 0.26], did: function () { return caught() > 0; } },
    { id: "wall", word: "Sprayed", did: function () { return !!window.Wall && window.Wall.sprayed(); } }
  ];
  var NOTHING = { id: "fish", word: "Stood around", top: [0.24, 0.26] };
  function caught() { return (City.notes.fish || {}).n || 0; }                                    // fish.js counts them
  function honest(d) { return caught() > 0 && !d.lost && !City.stars; }
  function some(list, of) { return of.some(function (id) { return list.indexOf(id) > -1; }); }

  // The verdict: what the stamp says, and one sentence.
  function verdict(d) {
    var busy = d.made || d.lost || d.own.length || City.stars;
    if (City.stars) return ["Still wanted", "Stars on your head, and you stopped to look at a poster."];
    if (d.tags.length > 6) return ["Seen it all", "Seven crowns. You looked behind everything."];
    if (d.lost && d.own.length) return ["Got away", "Took it, ran, spent it. That is how it goes here."];
    if (d.lost) return ["Got away", "They looked for you everywhere. You were reading a website."];
    if (d.own.length) return ["Paid in full", "You bought something and paid for it. People will talk."];
    if (honest(d)) return ["No record", "Fish, mostly. The police have nothing on you."];
    if (d.made) return ["No record", "Money made and nobody after you. It won't last."];
    if (!busy && window.Wall && window.Wall.sprayed()) return ["Wasn't me", "You didn't touch the money. The wall is another matter."];
    return ["Tourist", "You did nothing. The police send their thanks."];
  }

  room.innerHTML = '<div class="wrap"><div class="today-say"><h2>Your day in the city</h2><p class="lead"></p>' +
    '<p class="buttons"><button class="key key-hot" type="button" data-do="keep">Keep the poster</button><button class="key" type="button" data-do="forget">Forget all this</button></p>' +
    '<p class="note">It is made on your device and stays there. "Forget all this" takes the money, the stars, what you bought, the fish, the crowns and the wall with it.</p></div>' +
    '<div class="poster" role="img"><canvas></canvas><canvas class="verdict"></canvas></div></div>';
  var lead = room.querySelector(".lead"), poster = room.querySelector(".poster"), sheets = poster.querySelectorAll("canvas"), page = sheets[0].getContext("2d"), ink = sheets[1].getContext("2d");
  [].forEach.call(sheets, function (c) { c.width = W; c.height = H; });

  function fetch_picture(src) {
    return new Promise(function (done) { var p = new Image(); p.onload = function () { done(p); }; p.onerror = function () { done(null); }; p.src = src; });
  }
  function font(job, size) { return (job === "loud" ? "900 " : job === "label" ? "600 " : "") + size + "px " + City.face(job); }
  // White letters with a hard black edge, as the names of places have it on the page.
  function cut_out(q, text, x, y, size, widest) {
    q.font = font("place", size);
    size = Math.min(size, size * widest / q.measureText(text).width); q.font = font("place", size);
    q.lineJoin = "round"; q.strokeStyle = "#000"; q.lineWidth = size * 0.13;
    q.strokeText(text, x, y); q.strokeText(text, x, y + size * 0.05);
    q.fillStyle = "#fff"; q.fillText(text, x, y);
  }

  function draw(d, said) {
    var deeds = DEEDS.filter(function (one) { return one.did(d); });
    if (!deeds.length) deeds = [NOTHING];
    // More than three, or two beside a painting, and nobody recognises anything any more. The money goes first: it is written below.
    var most = deeds[deeds.length - 1].id === "wall" ? 3 : 4;
    ["rob", "run", "drive"].forEach(function (id) { if (deeds.length > most) deeds = deeds.filter(function (one) { return one.id !== id; }); });
    var lonely = deeds.length === 1;
    var opens = document.querySelector("[data-opens]"), address = (window.SITE || {}).java;
    return Promise.all([
      Promise.all(deeds.map(function (one) {
        if (one.id === "wall") return null;
        return Promise.all((lonely ? ["open-" + one.id + "-back", "open-" + one.id] : ["panel-" + one.id]).map(function (n) { return fetch_picture("img/" + n + ".webp"); }));
      })),
      Promise.all(d.own.slice(-4).map(function (id) { return fetch_picture("img/item-" + id + ".webp"); })),
      fetch_picture("img/logo-560.webp"),
      document.fonts ? Promise.all([["loud", "0"], ["label", "0"], ["place", "My day"]].map(function (f) { return document.fonts.load(font(f[0], 40), f[1]).catch(function () {}); })) : null
    ]).then(function (got) {
      var q = page, x0 = EDGE, x1 = W - EDGE, wide = x1 - x0;
      q.setTransform(1, 0, 0, 1, 0, 0);
      q.fillStyle = "#f3efe6"; q.fillRect(0, 0, W, H);          // the paper
      q.save(); q.beginPath(); q.rect(x0, EDGE, wide, H - EDGE * 2); q.clip();
      q.fillStyle = "#000"; q.fillRect(0, 0, W, H);

      // The panels, as slanted as those at the top of the page. The painting gets more room: it is one's own.
      var lean = 92, gap = 14, sum = deeds.reduce(function (n, one) { return n + (one.id === "wall" ? OWN : 1); }, 0), left = x0 - lean / 2;
      deeds.forEach(function (one, i) {
        var w = (wide + lean) * (one.id === "wall" ? OWN : 1) / sum, first = !i, final = i === deeds.length - 1, y = EDGE, h = ART - EDGE;
        var a = first ? x0 - 200 : left + gap / 2, b = final ? x1 + 200 : left + w - gap / 2, half = lean / 2;
        q.save(); q.beginPath();
        q.moveTo(a + (first ? 0 : half), y); q.lineTo(b + (final ? 0 : half), y); q.lineTo(b - (final ? 0 : half), y + h); q.lineTo(a - (first ? 0 : half), y + h); q.closePath(); q.clip();
        var bx = Math.max(x0, left - half), bw = Math.min(x1, left + w + half) - bx;
        if (one.id === "wall") q.drawImage(window.Wall.view(Math.ceil(bw), h, 150), bx, y);
        else got[0][i].forEach(function (p) {
          if (!p) return;
          var k = Math.max(bw / p.naturalWidth, h / (p.naturalHeight * (1 - one.top[lonely ? 0 : 1])));
          q.drawImage(p, bx + (bw - p.naturalWidth * k) / 2, y - Math.min(p.naturalHeight * k - h, p.naturalHeight * k * one.top[lonely ? 0 : 1]), p.naturalWidth * k, p.naturalHeight * k);
        });
        q.restore();
        // The black plate with the word.
        q.font = font("loud", 31); q.textBaseline = "alphabetic";
        var word = one.word.toUpperCase(), tw = q.measureText(word).width, px = Math.round(Math.max(x0 + 26, (first ? x0 : left + half) + 26));
        q.fillStyle = "#000"; q.fillRect(px, y + 28, tw + 28, 56);
        q.fillStyle = "#fff"; q.fillText(word, px + 14, y + 67);
        left += w;
      });

      cut_out(q, "My day", 62, 712, 210, 560);
      cut_out(q, "in the city", 66, 822, 122, 560);

      // Four numbers on the colour of the lamps.
      q.fillStyle = "#ff9d2e"; q.fillRect(0, BAND[0], W, BAND[1] - BAND[0]);
      var numbers = [[City.dollars(d.made), "made"], [String(d.lost), d.lost === 1 ? "star lost" : "stars lost"], [String(d.own.length), d.own.length === 1 ? "thing bought" : "things bought"], [d.tags.length + "/7", "crowns"]];
      var at = [62, 474, 648, 872], room_for = [350, 146, 196, 160], tall = 118;
      q.fillStyle = "#16100a"; q.font = font("loud", 100);        // all four as large as the widest of them may be
      numbers.forEach(function (one, i) { tall = Math.min(tall, 100 * room_for[i] / q.measureText(one[0]).width); });
      numbers.forEach(function (one, i) {
        q.font = font("loud", tall); q.fillText(one[0], at[i] - 2, BAND[0] + 134);
        q.font = font("label", 29); q.fillText(one[1], at[i], BAND[0] + 184);
      });

      // Below: the sentence, what one bought, the logo and when it all begins.
      q.font = font("label", 30); q.fillStyle = "#f3efe6";
      var y = BAND[1] + 58, row = "", things = got[1].filter(Boolean);
      said[1].split(" ").forEach(function (word) {
        if (row && q.measureText(row + " " + word).width > 500) { q.fillText(row, 62, y); y += 43; row = word; } else row += (row ? " " : "") + word;
      });
      q.fillText(row, 62, y);
      things.forEach(function (p, i) { q.drawImage(p, 44 + i * 132, H - EDGE - 144, 144, 120); });
      if (got[2]) q.drawImage(got[2], W - EDGE - 36 - 360, BAND[1] + 14, 360, 360 * got[2].naturalHeight / got[2].naturalWidth);
      q.textAlign = "right"; q.font = font("label", 23); q.fillStyle = "#b9b3c4";
      q.fillText(address || (opens && opens.textContent && opens.offsetParent ? "Opens " + opens.textContent : ""), W - EDGE - 40, H - EDGE - 48);
      q.textAlign = "left"; q.font = font("label", 12); q.fillStyle = "#77727f";
      q.fillText("NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.", 62, H - EDGE - 11);
      q.restore();

      // The stamp has a layer of its own, because it comes down later. Its rubber is old: grains are missing.
      ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, W, H);
      ink.font = font("loud", 76);
      var text = said[0].toUpperCase(), tw = ink.measureText(text).width, k = Math.min(1, 372 / tw), w2 = tw / 2 + 30;
      ink.translate(808, 738); ink.rotate(-0.12); ink.scale(k, k);
      ink.fillStyle = "#df1c2b"; ink.fillRect(-w2, -70, w2 * 2, 140);
      ink.strokeStyle = "#f7ead9"; ink.lineWidth = 5; ink.strokeRect(-w2 + 11, -59, w2 * 2 - 22, 118);
      ink.fillStyle = "#f7ead9"; ink.fillText(text, -tw / 2, 27);
      ink.globalCompositeOperation = "destination-out";
      for (var n = 0; n < 420; n++) {     // most of what is missing is missing at the edge
        var side = Math.random() < 0.7, far = side ? 1 - Math.pow(Math.random(), 3) * 0.12 : Math.random(), up = Math.random() < 0.5, s = 4 + 4 * Math.floor(Math.random() * 2.2);
        var px = (up ? Math.random() * 2 - 1 : (Math.random() < 0.5 ? -far : far)) * w2, py = (up ? (Math.random() < 0.5 ? -far : far) : Math.random() * 2 - 1) * 70;
        ink.fillRect(Math.round(px / 4) * 4 - s / 2, Math.round(py / 4) * 4 - s / 2, s, side ? s : 4);
      }
      ink.globalCompositeOperation = "source-over";
    });
  }

  // ---- When one comes, and when something changed since. -----------------------------------------------------------------------------

  var shown = "", hung = false, near = false, busy = false;
  function look() {
    if (!near || busy) return;
    var d = City.day, said = verdict(d), sign = JSON.stringify([d, said, City.stars > 0, caught(), window.Wall && window.Wall.sprayed() && City.notes.wall]);
    if (sign === shown) return;
    busy = true;
    draw(d, said).then(function () {
      busy = false; shown = sign;
      lead.textContent = said[1];
      poster.setAttribute("aria-label", "A poster. My day in the city: " + City.dollars(d.made) + " made, " + d.lost + (d.lost === 1 ? " star" : " stars") + " lost, " + d.own.length + " bought, " + d.tags.length + " of 7 crowns found. The stamp on it says: " + said[0] + ".");
      hang();
    });
  }
  // It is slapped on the wall, and then the stamp comes down.
  function hang() {
    if (hung || !shown || !seen) return;
    hung = true;
    room.classList.add("hung");
    if (City.calm) return;
    // Nothing is heard: it hangs itself while somebody reads.
  }
  var seen = false;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (all) { near = all[all.length - 1].isIntersecting; look(); }, { rootMargin: "500px 0px" }).observe(room);
    new IntersectionObserver(function (all) { seen = all[all.length - 1].isIntersecting; look(); hang(); }, { threshold: 0.45 }).observe(poster);
  } else { near = seen = true; look(); }
  var soon = 0;
  ["cash", "stars", "tag", "own"].forEach(function (what) { City.on(what, function () { clearTimeout(soon); soon = setTimeout(look, 500); }); });

  var sure = 0;
  room.addEventListener("click", function (e) {
    var b = e.target.closest("[data-do]");
    if (!b) return;
    if (b.dataset.do === "keep") {
      var c = document.createElement("canvas"), q = c.getContext("2d");
      c.width = W; c.height = H;
      [].forEach.call(sheets, function (s) { q.drawImage(s, 0, 0); });
      City.sound("stamp");
      Spray.keep(c, "krp-my-day.png", b);
      return;
    }
    // Twice, because it can't be brought back.
    if (!sure) { b.textContent = "Really all of it?"; sure = setTimeout(function () { sure = 0; b.textContent = "Forget all this"; }, 4000); return; }
    City.forget();
    location.reload();
  });
})();
