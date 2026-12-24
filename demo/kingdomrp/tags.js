// Seven crowns sprayed on places where nobody looks, and the can that sprays them. The big wall (wall.js) uses the same can.
// Needs city.js. Runs on the start page, on the rules and on the page for wrong addresses.
//
//   Spray.puff(colour, r, i)         one breath of paint as a small canvas, in grains. `i` picks one of six, so it can be sprayed again
//   Spray.line(from, to, step, put)  calls put(x, y) for every breath on the way; gives back what is left over
//   Spray.keep(canvas, name, button) the picture for whoever pressed the button: shared on a phone, saved on a computer
window.Spray = (function () {
  "use strict";
  var made = {};
  // The can breathes square grains: thick in the middle, thin at the edge, and a few that go astray.
  function puff(colour, r, i) {
    var key = colour + r;
    if (!made[key]) made[key] = [0, 1, 2, 3, 4, 5].map(function () {
      var side = Math.ceil(r * 1.9) * 2 + 1, c = document.createElement("canvas"), n = parseInt(colour.slice(1), 16);
      c.width = c.height = side;
      var pen = c.getContext("2d"), all = pen.createImageData(side, side), mid = (side - 1) / 2;
      for (var p = 0; p < side * side; p++) {
        var d = Math.hypot(p % side - mid, Math.floor(p / side) - mid) / r;
        var thick = d < 0.5 ? 0.55 : d < 1 ? 0.55 * Math.pow(1 - (d - 0.5) * 2, 1.6) + 0.015 : d < 1.9 ? 0.012 * (1.9 - d) : 0;
        if (Math.random() < thick) all.data.set([n >> 16, n >> 8 & 255, n & 255, 255], p * 4);
      }
      pen.putImageData(all, 0, 0);
      return c;
    });
    return made[key][Math.abs(Math.round(i || 0)) % 6];
  }
  function line(a, b, step, put) {
    var far = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(far / step);
    for (var i = 1; i <= n; i++) put(a[0] + (b[0] - a[0]) * i * step / far, a[1] + (b[1] - a[1]) * i * step / far);
    return n ? [a[0] + (b[0] - a[0]) * n * step / far, a[1] + (b[1] - a[1]) * n * step / far] : a;
  }
  function keep(canvas, name, button) {
    canvas.toBlob(function (blob) {
      if (!blob) return;
      var file = window.File && new File([blob], name, { type: "image/png" });
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).catch(function () { /* closed again: also an answer */ });
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 20000);
      var said = button.textContent;
      button.textContent = "Saved";
      setTimeout(function () { button.textContent = said; }, 2000);
    }, "image/png");
  }
  return { puff: puff, line: line, keep: keep };
})();

(function () {
  "use strict";
  var City = window.City;
  if (!City) return;

  function find(selector) { return document.querySelector(selector); }
  function question(word) {
    return [].filter.call(document.querySelectorAll("details"), function (d) { return d.firstElementChild.textContent.indexOf(word) > -1; })[0];
  }
  // Where they are: the thing they are sprayed on, how far across and down, how wide, their tilt, the colour of the old paint.
  // `small` is the place on phones, where it isn't the same. `tip` is what the phone says while one still looks, `said` what comes up when one has found it.
  var PLACES = [
    { id: "hat", on: function () { return find(".panels li:last-child"); }, x: 47, y: 30, small: [46, 31], wide: 48, turn: -9, old: "#8a4a10", tip: "The fisherman hasn\'t noticed yet.", said: "He held still. That is half of fishing." },
    { id: "woods", on: function () { return find(".map-view"); }, x: 9, y: 63, wide: 60, turn: 6, old: "#9fb7a4", tip: "On the map, where no street goes.", said: "In the woods. Somebody walked." },
    { id: "vault", on: function () { return find('[aria-label="From the bank"] figure:last-child'); }, x: 74, y: 24, wide: 74, turn: -5, old: "#f4e3b0", tip: "Where the bank keeps the money.", said: "They had time for that, too." },
    { id: "criminal", on: function () { return question("criminal"); }, x: 93, y: 72, wide: 50, turn: 9, old: "#8e8a9c", tip: "One of the questions has it.", said: "An honest person did this." },
    { id: "phone", on: function () { return find(".phone-more"); }, x: 92, y: 48, wide: 46, turn: -12, old: "#5d586c", tip: "You are holding it.", said: "Scratched into the case." },
    { id: "rules", on: function () { return find(".laws") && find(".laws").lastElementChild; }, x: 94, y: 76, wide: 54, turn: 7, old: "#8e8a9c", tip: "At the end of the rules. Nobody gets that far.", said: "You read that far. That makes one." },
    { id: "lost", on: function () { return find(".lost"); }, x: 82, y: 17, wide: 76, turn: -6, old: "#8d94b8", tip: "At an address that doesn't exist.", said: "Here all along." }
  ];
  var GOLD = "#ffb81c", GRAINS = 56;
  // A crown in two pulls: down and up over the three points, and a stroke below it.
  var CROWN = [[[9, 42], [5, 18], [17, 29], [27, 8], [37, 28], [51, 15], [46, 41], [8, 43]], [[13, 49], [44, 48]]];

  // Sprays it at once, or bit by bit. `wear` leaves gaps, as old paint does.
  function crown(canvas, colour, wear, slowly, done) {
    var pen = canvas.getContext("2d"), breaths = [], n = 0;
    CROWN.forEach(function (pull) {
      var from = pull[0];
      pull.slice(1).forEach(function (to) { from = window.Spray.line(from, to, 0.8, function (x, y) { breaths.push([x, y]); }); });
    });
    function one(p, i) {
      if (wear && (i * 7 % 11 < 6)) return;
      var s = window.Spray.puff(colour, wear ? 3 : 4, i);
      pen.drawImage(s, Math.round(p[0] - s.width / 2), Math.round(p[1] - s.width / 2));
    }
    if (!slowly) { breaths.forEach(one); if (done) done(); return; }
    var start = 0;
    City.frame(function step(now) {
      start = start || now;
      var upto = Math.min(breaths.length, Math.ceil((now - start) / 620 * breaths.length));
      for (; n < upto; n++) one(breaths[n], n);
      if (n < breaths.length) City.frame(step); else drip(pen, done);
    });
  }
  // One corner had too much of it.
  function drip(pen, done) {
    var y = 44, end = 55;
    pen.fillStyle = GOLD;
    (function run() {
      pen.fillRect(33, Math.floor(y), 2, 2);
      y += Math.max(0.12, (end - y) * 0.09);
      if (y < end - 1) City.frame(run); else done();
    })();
  }

  function has(id) { return City.tags.indexOf(id) > -1; }
  function count() { return PLACES.filter(function (p) { return has(p.id); }).length; }

  PLACES.forEach(function (place) {
    var on = place.on();
    if (!on) return;
    var button = document.createElement("button"), canvas = document.createElement("canvas");
    button.type = "button"; button.className = "crown"; button.setAttribute("data-quiet", "");
    var at = place.small && matchMedia("(max-width: 899px)").matches ? place.small : [place.x, place.y];
    button.style.cssText = "left:" + at[0] + "%;top:" + at[1] + "%;--wide:" + place.wide + "px;--turn:" + place.turn + "deg";
    canvas.width = canvas.height = GRAINS;
    button.appendChild(canvas);
    function name() { button.setAttribute("aria-label", has(place.id) ? "A crown in fresh gold. You found this one." : "An old sprayed crown, hard to see. Press it."); }
    name();
    crown(canvas, has(place.id) ? GOLD : place.old, !has(place.id));
    if (has(place.id)) button.classList.add("found");
    button.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      if (has(place.id)) return;
      City.tag(place.id);   // the can's sound comes with it
      button.classList.add("found");
      name();
      crown(canvas, GOLD, false, !City.calm, function () {
        var n = count();
        if (n < PLACES.length) City.say("Crown " + n + " of " + PLACES.length, place.said);
        else City.say("All seven.", "The logo is gold from now on. The rest is in your phone.");
        City.earn(1000, "under the crown");
        show(); gold(true);
        if (n < PLACES.length && on.closest("dialog")) hint.textContent = place.said;      // the line in the middle is behind the phone
      });
    });
    on.classList.add("sprayed");
    on.appendChild(button);
  });

  // All seven: the logo is gold for good, whatever it looks like today. A filter turns its light into gold (tags.css).
  function gold(now) {
    if (count() < PLACES.length) return;
    if (!document.getElementById("gold")) {
      var holder = document.createElement("div");
      holder.innerHTML = '<svg width="0" height="0" class="hide" aria-hidden="true"><filter id="gold" color-interpolation-filters="sRGB">' +
        '<feColorMatrix values=".5 .45 .25 0 0 .5 .45 .25 0 0 .5 .45 .25 0 0 0 0 0 1 0"/><feComponentTransfer>' +
        '<feFuncR type="table" tableValues=".03 .5 .82 .97 1 1"/><feFuncG type="table" tableValues=".02 .25 .5 .7 .82 .95"/><feFuncB type="table" tableValues=".03 .02 .05 .13 .32 .7"/>' +
        "</feComponentTransfer></filter></svg>";
      document.body.appendChild(holder.firstChild);
    }
    document.documentElement.classList.add("crowned");
    if (now) document.documentElement.classList.add("crowned-now");
  }
  gold();

  // ---- In the phone: seven places for seven crowns. A press on an empty one says where to look. ------------------------

  var more = find(".phone-more"), row = null, hint = null, papers = null;
  if (more) {
    var box = document.createElement("div");
    box.className = "crowns";
    box.innerHTML = '<p class="crowns-top"><b>Crowns</b> <span></span></p><ul class="crowns-row"></ul><p class="crowns-tip" role="status"></p>';
    find(".phone-crowns").appendChild(box);
    row = box.querySelector("ul"); hint = box.lastElementChild;
    PLACES.forEach(function (place, i) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.dataset.n = i + 1;
      b.addEventListener("click", function () { hint.textContent = has(place.id) ? place.said : place.tip; });
      li.appendChild(b); row.appendChild(li);
    });
    show();
  }
  function show() {
    if (!row) return;
    [].forEach.call(row.querySelectorAll("button"), function (b, i) {
      b.classList.toggle("on", has(PLACES[i].id));
      b.setAttribute("aria-label", "Crown " + (i + 1) + (has(PLACES[i].id) ? ", found" : ", not found yet. Where?"));
    });
    row.parentNode.querySelector("span").textContent = count() + " of " + PLACES.length;
    if (count() < PLACES.length) { if (!hint.textContent) hint.textContent = "Sprayed where nobody looks. Press one and it says where."; return; }
    if (papers) return;
    papers = document.createElement("div");
    papers.className = "papers";
    papers.innerHTML = "<p>All seven. These are yours:</p><ul>" + [["all", "The wall", "rob"], ["drive", "The drive", "drive"], ["fish", "The pier", "fish"]].map(function (p) {
      return '<li><img src="img/panel-' + p[2] + '-380.webp" width="380" height="760" loading="lazy" alt=""><b>' + p[1] + '</b>' +
        [["phone", "Phone"], ["desk", "Computer"]].map(function (k) {
          return '<a href="img/wallpaper-' + p[0] + "-" + k[0] + '.jpg" download="krp-' + p[0] + "-" + k[0] + '.jpg" aria-label="' + p[1] + ", wallpaper for a " + k[1].toLowerCase() + '">' + k[1] + "</a>";
        }).join("") + "</li>";
    }).join("") + "</ul>";
    row.parentNode.appendChild(papers);
    hint.textContent = "";
  }
  City.on("tag", show);

  // Use the same seven places as the hunt. A duplicate tag or an unrelated item never counts.
  var deal = (window.SITE || {}).challenge, panel = find("[data-challenges]");
  if (!deal) return;
  var link = document.createElement("a");
  link.className = "challenge-link";
  link.href = new URL("store.html#challenges", document.currentScript.src).href;
  if (more) box.appendChild(link);
  function challenges() {
    var crowns = count(), best = City.notes.bestHeat || 0, made = City.day.made;
    var earned = crowns === PLACES.length || best === 5 || made >= deal.goal;
    link.textContent = earned ? "10% reward unlocked ›" : "Earn 10% off in the store ›";
    if (!panel) return;
    panel.hidden = false;
    panel.querySelector("[data-crowns]").textContent = crowns + "/" + PLACES.length;
    panel.querySelector("[data-best]").textContent = best + "/5";
    panel.querySelector("[data-earned]").textContent = City.dollars(made);
    panel.classList.toggle("earned", earned);
    var msg = panel.querySelector("[data-prize]");
    if (!earned) msg.textContent = "Progress stays in this browser. Spending your cash won’t set you back.";
    else if (deal.preview) msg.textContent = "Unlocked · DEMO10 · Preview only";
    else if (!deal.code) msg.textContent = "Unlocked. Your code will appear here when rewards open.";
    else if (window.KRP.offer() || (window.Holiday && Holiday.code())) msg.textContent = "Unlocked. Use your reward after the current offer ends.";
    else msg.textContent = "Unlocked · " + deal.code + " · Enter at checkout";
  }
  challenges();
  ["tag", "stars", "cash"].forEach(function (event) { City.on(event, challenges); });
  window.addEventListener("pageshow", function (event) { if (panel && event.persisted) location.reload(); });
})();
