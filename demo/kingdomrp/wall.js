// The wall one may spray on. Bricks, paint and stencil are drawn in "grains": one grain is about two pixels of the screen, so the
// paint is as blocky as the city and the browser has little to do. What was sprayed is kept as a list of breaths of the can, on this
// device only (City.notes.wall), and sprayed again when one comes back. Needs city.js and tags.js (the can). Loaded when one gets near.
(function () {
  "use strict";
  var City = window.City, Spray = window.Spray, room = document.getElementById("wall");
  if (!City || !Spray || !room) return;

  var CANS = [["white", "#f4f1ea", "White"], ["red", "#e31b2b", "Red"], ["gold", "#ffb81c", "Gold"], ["black", "#100e14", "Black"]];
  // KRP with bridges, 1000 wide and 421 high: the letters of the logo, cut for cardboard.
  var KRP = "M321 421l-98-218 94-203-144 0-41 107 0-107-132 0 0 421 132 0 0-113 45 113zM651 237l-4-11-6-7-10-6-14-3 13-3 10-5 7-8 3-10 1-138-3-13-6-11-8-9-11-6-14-5-16-2-87 0 0 106 9 0-1 62-33 0 0-63 9 0 0-105-146 0 0 421 137 0 0-169 33 0 1 1 0 168 137 0zM830 263l102 0 26-2 14-5 11-6 8-9 6-11 3-20 0-157-3-20-10-16-9-7-13-6-15-3-95 0 0 105 8 0 0 57-1 1-32 0 0-59 8 0 0-104-145-1 0 421 137 0z";
  var had = City.notes.wall;
  if (!had || !Array.isArray(had.s)) had = null;

  room.innerHTML = '<div class="wrap"><h2 id="wall-h">Leave your name</h2><p class="lead">' + (had && had.s.length ? "Still there. Nobody cleans here but you." : "The Mayor put up a sign. The wall is yours all the same. What you spray stays on your device.") + '</p></div>' +
    '<div class="brick" tabindex="0" role="application" aria-label="A brick wall to spray on" aria-describedby="wall-keys"><canvas></canvas><canvas></canvas><i class="relief"></i><i class="wet"></i>' +
    '<p class="brick-tap" aria-hidden="true">Tap the wall to pick up the can</p><img class="hand" src="img/hand-white.webp" width="87" height="199" alt=""></div>' +
    '<div class="kerb"><fieldset class="cans"><legend class="hide">Colour</legend>' + CANS.map(function (c, i) {
      return '<label><input class="hide" type="radio" name="can" value="' + i + '"' + (i ? "" : " checked") + '><img src="img/can-' + c[0] + '.webp" width="87" height="199" alt=""><span class="hide">' + c[2] + "</span></label>";
    }).join("") + '</fieldset><fieldset class="caps"><legend class="hide">How thick</legend>' +
    '<label><input class="hide" type="radio" name="cap" value="17" checked><i></i><span>Thick</span></label><label><input class="hide" type="radio" name="cap" value="7"><i></i><span>Thin</span></label></fieldset>' +
    '<div class="wall-do"><button class="key" type="button" data-do="card">KRP stencil</button><button class="key" type="button" data-do="clean">Clean</button><button class="key key-hot" type="button" data-do="keep">Keep it</button>' +
    '<button class="key wall-down" type="button" data-do="down">Put the can down</button></div>' +
    '<p class="note" id="wall-keys">By keyboard: the arrows move the can, the space bar sprays, Enter puts a KRP there.</p></div>';

  var brick = room.querySelector(".brick"), layers = brick.querySelectorAll("canvas"), wet = brick.querySelector(".wet"), relief = brick.querySelector(".relief");
  var stone = layers[0].getContext("2d"), pen = layers[1].getContext("2d"), hand = brick.querySelector(".hand");
  var U = 3, BW = 17, BH = 6;            // a pixel of a brick is three grains; a brick with its joint is 17 by 6 of those
  var S = 1, W = 0, H = 0;               // pixels of the screen in a grain, and the wall in grains
  var can = 0, cap = 17, sign = null, signed = false;

  function hash(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }

  // ---- The bricks: one lamp above them, its light in flat steps, as on the posters at the top of the page. -----------------

  var TONES = [["#46303a", "#4d3339", "#40303c", "#523739"], ["#664245", "#6f4946", "#5f3e44", "#764f48"], ["#8a5a4c", "#946250", "#80524a", "#9c6954"], ["#aa735a", "#b47d61", "#a06a55", "#be8868"]];
  var JOINT = ["#281e28", "#392a30", "#4e3a39", "#684e46"];
  function rgb(s) { var n = parseInt(s.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  function bricks(cols, rows) {
    var small = document.createElement("canvas"), p = small.getContext("2d"), all = p.createImageData(cols, rows), tones = TONES.map(function (t) { return t.map(rgb); }), joint = JOINT.map(rgb);
    small.width = cols; small.height = rows;
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var row = Math.floor(y / BH), in_y = y % BH, along = x + (row % 2 ? 8 : 0), brk = Math.floor(along / BW), in_x = along % BW;
      var light = 3.5 - Math.hypot((x - cols * 0.66) / Math.max(90, cols * 0.42), (y + rows * 0.16) / (rows * 0.62)) * 2.1 + (hash(x, y) - 0.5) * 0.5;
      var l = Math.max(0, Math.min(3, Math.floor(light))), c = in_y === BH - 1 || in_x === BW - 1 ? joint[l] : tones[l][Math.floor(hash(brk, row) * 4)];
      var edge = in_y === BH - 1 || in_x === BW - 1 ? 0 : in_y === 0 ? 11 : in_y === BH - 2 ? -13 : hash(x * 3, y * 5) > 0.955 ? -20 : 0;
      all.data.set([c[0] + edge, c[1] + edge, c[2] + edge, 255], (y * cols + x) * 4);
    }
    p.putImageData(all, 0, 0);
    return small;
  }
  // The joints once more over the paint, on any canvas; a brick's pixel is `size` wide there.
  function joints(q, w, h, size) {
    for (var y = 0; y < h; y += BH * 2 * size) for (var x = 0; x < w; x += BW * size) q.drawImage(build.tile, x, y, BW * size, BH * 2 * size);
  }
  function build() {
    var ratio = window.devicePixelRatio || 1, wide = brick.clientWidth, high = brick.clientHeight;
    var s = Math.max(1, Math.round((window.innerWidth >= 900 ? 2 : 1.34) * ratio)) / ratio, w = Math.ceil(wide / s), h = Math.ceil(high / s);
    if (w === W && h === H) return false;
    S = s; W = w; H = h;
    [].forEach.call(layers, function (c) { c.width = W; c.height = H; c.style.width = W * S + "px"; c.style.height = H * S + "px"; });
    var cols = Math.ceil(W / U), rows = Math.ceil(H / U);
    stone.imageSmoothingEnabled = false;
    stone.drawImage(bricks(cols, rows), 0, 0, cols * U, rows * U);
    hang();
    // What stays of the bricks when there is paint on them: the joints and a little light on the upper edges.
    var tile = document.createElement("canvas"), q = tile.getContext("2d");
    tile.width = BW; tile.height = BH * 2;
    [0, 1].forEach(function (r) {
      q.fillStyle = "rgba(12,6,12,.36)"; q.fillRect(0, r * BH + BH - 1, BW, 1); q.fillRect(r ? BW - 1 - 8 : BW - 1, r * BH, 1, BH - 1);
      q.fillStyle = "rgba(12,6,12,.13)"; q.fillRect(0, r * BH + BH - 2, BW, 1);
      q.fillStyle = "rgba(255,255,255,.1)"; q.fillRect(0, r * BH, BW, 1);
    });
    build.tile = tile;
    relief.style.backgroundImage = "url(" + tile.toDataURL() + ")";
    relief.style.backgroundSize = BW * U * S + "px " + BH * 2 * U * S + "px";
    return true;
  }
  // The Mayor's sign. Whoever sprays on it gets a star for that.
  function hang() {
    var big = W > 500, w = big ? 178 : 124, h = big ? 50 : 38, x = big ? Math.round(W * 0.05) : 12, y = big ? 30 : 14;
    sign = [x, y, w, h];
    // It is tin: no joints of the bricks show through it.
    var l = (x - 1) * S + "px", t = (y - 1) * S + "px", rt = (x + w + 1) * S + "px", b = (y + h + 1) * S + "px";
    relief.style.clipPath = "polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0," + l + " " + t + "," + rt + " " + t + "," + rt + " " + b + "," + l + " " + b + "," + l + " " + t + ")";
    stone.fillStyle = "rgba(10,5,12,.5)"; stone.fillRect(x + 3, y + 4, w, h);
    stone.fillStyle = "#1a1418"; stone.fillRect(x - 1, y - 1, w + 2, h + 2);
    stone.fillStyle = "#ece6d8"; stone.fillRect(x, y, w, h);
    stone.fillStyle = "#c3202c"; stone.fillRect(x + 3, y + 3, w - 6, h - 6);
    stone.fillStyle = "#ece6d8"; stone.fillRect(x + 5, y + 5, w - 10, h - 10);
    stone.fillStyle = "#8b8478"; [[3, 3], [w - 6, 3], [3, h - 6], [w - 6, h - 6]].forEach(function (p) { stone.fillRect(x + p[0], y + p[1], 3, 3); });
    stone.textBaseline = "alphabetic";
    word("NO SPRAYING", big ? 16 : 11, 0.52, "#1a1418");
    word(big ? "By order of the Mayor" : "The Mayor", 8, 0.8, "#c3202c");
    function word(text, size, at, colour) {
      stone.fillStyle = colour; stone.font = size + "px " + City.face("blocks");
      stone.fillText(text, Math.round(x + (w - stone.measureText(text).width) / 2), Math.round(y + h * at));
    }
  }

  // ---- The paint. ---------------------------------------------------------------------------------------------------------

  var strokes = [], now = null, count = 0, damp = {}, drips = [], card = null;
  // One breath, and what comes of it. `old` is true while an earlier picture is sprayed again.
  function breath(x, y, colour, r, i, old) {
    var p = Spray.puff(CANS[colour][1], r, i), px = Math.round(x - p.width / 2), py = Math.round(y - p.width / 2);
    pen.drawImage(p, px, py);
    if (old) return;
    if (card) card.pen.drawImage(p, px - card.x, py - card.y);
    note(Math.round(x), Math.round(y));
    if (!signed && sign && x > sign[0] && x < sign[0] + sign[2] && y > sign[1] && y < sign[1] + sign[3]) { signed = true; City.heat(1); }
    // Too much in one place begins to run.
    var at = Math.floor(x / 9) + "," + Math.floor(y / 9);
    damp[at] = (damp[at] || 0) + 1;
    if (damp[at] > (r > 9 ? 24 : 18)) { damp[at] = -15; drip(x, y, r, colour); }
  }
  function drip(x, y, r, c) {
    var side = (Math.random() - 0.5) * 1.5;      // in the middle of a blot hangs more paint than at its side
    drips.push({ x: Math.round(x + side * r), y: Math.round(y + r * 0.3), end: Math.min(H, y + r * 0.8 + 6 + Math.pow(Math.random(), 1.7) * 95 * (1.1 - Math.abs(side))), wide: r > 9 ? (Math.abs(side) < 0.4 ? 4 : 3) : 2, c: c });
  }
  function run() {
    drips = drips.filter(function (d) {
      if (d.from === undefined) d.from = d.y;
      // It holds on to the joints between the bricks for a moment.
      var v = Math.max(0.14, Math.min(1.5, (d.end - d.y) * 0.055)) * (Math.floor(d.y / U) % BH === BH - 1 ? 0.35 : 1);
      drop(d.x, d.y, v + 1, d.wide, d.c);
      d.y += v;
      if (d.y < d.end - 1) return true;
      bead(d.x, d.y, d.wide, d.c);
      strokes.push({ k: "d" + d.c, x: d.x, y: Math.round(d.from), h: Math.round(d.y - d.from), w: d.wide });
      later();
      return false;
    });
  }
  function drop(x, y, h, w, c) {
    pen.fillStyle = CANS[c][1]; pen.fillRect(x, Math.floor(y), w, Math.ceil(h));
    if (card) { card.pen.fillStyle = CANS[c][1]; card.pen.fillRect(x - card.x, Math.floor(y) - card.y, w, Math.ceil(h)); }
  }

  function bead(x, y, w, c) { drop(x - 1, y - 4, 4, w + 2, c); drop(x, y, 1, w, c); }     // what is left hangs at the end as a drop

  // The list of breaths: where a stroke began, then two letters for every further step. A long evening is about 20 KB.
  function note(x, y) {
    var kind = "s" + can + (cap > 9 ? "f" : "t") + (card ? "k" : "");
    if (!now || now.k !== kind || Math.abs(x - now.lx) > 40 || Math.abs(y - now.ly) > 40) { now = { k: kind, x: x, y: y, s: "" }; strokes.push(now); }
    else now.s += String.fromCharCode(80 + x - now.lx, 80 + y - now.ly);
    now.lx = x; now.ly = y; count++;
    while (count > 15000 && strokes.length > 1) count -= (strokes.shift().s || "").length / 2 + 1;
  }
  var waiting = 0;
  function later() { clearTimeout(waiting); waiting = setTimeout(save, 400); }
  function save() {
    City.notes.wall = { w: W, h: H, s: strokes.map(function (s) { return s.s === undefined ? [s.k, s.x, s.y, s.h, s.w] : [s.k, s.x, s.y, s.s]; }) };
    City.save();
  }
  // Sprays the list once more: after coming back, after a change of the window, after "Bring it back".
  function again(kept) {
    var ox = Math.round((W - kept.w) / 2), oy = Math.round((H - kept.h) / 2);
    strokes = []; count = 0; now = null;
    pen.clearRect(0, 0, W, H);
    kept.s.forEach(function (s) {
      var c = +s[0][1], x = s[1] + ox, y = s[2] + oy;
      if (s[0][0] === "d") { drop(x, y, s[3], s[4], c); bead(x, y + s[3], s[4], c); strokes.push({ k: s[0], x: x, y: y, h: s[3], w: s[4] }); return; }
      if (s[0][0] === "m") { stamp(x, y, c, true); return; }
      var r = s[0][2] === "f" ? 17 : 7, keep = { k: s[0], x: x, y: y, s: s[3] || "" }, i = 0;
      strokes.push(keep); count += keep.s.length / 2 + 1;
      if (s[0][3]) { pen.save(); pen.clip(hole(place(kept.w, kept.h), ox, oy)); }
      for (;;) {
        breath(x, y, c, r, x * 7 + y * 13, true);
        if (i >= keep.s.length) break;
        x += keep.s.charCodeAt(i++) - 80; y += keep.s.charCodeAt(i++) - 80;
      }
      keep.lx = x; keep.ly = y;
      if (s[0][3]) pen.restore();
    });
  }

  // ---- The stencil: a piece of cardboard with three letters cut out of it. ---------------------------------------------------

  function place(w, h) {
    var wide = Math.round(Math.min(w * 0.66, h * 1.35, 330)), k = wide / 1000, edge = Math.round(wide * 0.09), high = Math.round(421 * k);
    return { k: k, edge: edge, w: wide + edge * 2, h: high + edge * 2, x: Math.round((w - wide) / 2 - edge), y: Math.round((h - high) / 2 - edge) };
  }
  function letters(x, y, k) { var p = new Path2D(); p.addPath(new Path2D(KRP), new DOMMatrix([k, 0, 0, k, x, y])); return p; }
  // Where paint gets through: beside the cardboard, and through the letters.
  function hole(c, ox, oy) {
    var p = new Path2D(), x = c.x + ox, y = c.y + oy;
    p.rect(-9999, -9999, 29999, 29999);
    p.moveTo(x, y); p.lineTo(x, y + c.h); p.lineTo(x + c.w, y + c.h); p.lineTo(x + c.w, y); p.closePath();
    p.addPath(letters(x + c.edge, y + c.edge, c.k));
    return p;
  }
  function put_card() {
    var c = place(W, H), el = document.createElement("canvas"), q = el.getContext("2d"), cut = letters(c.edge, c.edge, c.k);
    el.className = "card"; el.width = c.w; el.height = c.h;
    el.style.cssText = "left:" + c.x * S + "px;top:" + c.y * S + "px;width:" + c.w * S + "px;height:" + c.h * S + "px";
    q.fillStyle = "#c49a64"; q.fillRect(0, 0, c.w, c.h);
    for (var y = 0; y < c.h; y += U) for (var x = 0; x < c.w; x += U) { var n = hash(x, y + 9); if (n > 0.9 || n < 0.08) { q.fillStyle = n > 0.5 ? "#cfa670" : "#b68c57"; q.fillRect(x, y, U * (n > 0.95 ? 3 : 1), U); } }
    q.fillStyle = "#dcb681"; q.fillRect(0, 0, c.w, 2); q.fillStyle = "#94703f"; q.fillRect(0, c.h - 3, c.w, 3); q.fillRect(c.w - 2, 0, 2, c.h);
    q.strokeStyle = "#94703f"; q.lineWidth = 3; q.stroke(cut);
    q.globalCompositeOperation = "destination-out"; q.fill(cut);
    // The cardboard throws a little shadow into its own holes.
    q.globalCompositeOperation = "destination-over"; q.fillStyle = "rgba(8,4,10,.42)"; q.fill(cut);
    q.globalCompositeOperation = "destination-out"; q.fill(letters(c.edge + 3, c.edge + 4, c.k));
    q.globalCompositeOperation = "source-atop";
    brick.insertBefore(el, wet);
    card = { el: el, pen: q, x: c.x, y: c.y };
    pen.save(); pen.clip(hole(c, 0, 0));
    now = null;
    if (!City.calm) el.classList.add("on");
    City.sound("slam");
    label("card", "Take it off");
  }
  function drop_card() {
    var el = card.el;
    while (drips.length) run();   // what still runs, runs out behind the cardboard
    card = null; now = null;
    pen.restore();
    label("card", "KRP stencil");
    if (City.calm) { el.remove(); return; }
    City.sound("back");
    el.classList.remove("on"); el.classList.add("off");
    el.addEventListener("animationend", function () { el.remove(); City.sound("door"); });
  }
  // The small one for the keyboard: KRP at once, where the can is.
  function stamp(x, y, c, old) {
    var k = Math.min(0.17, W * 0.0004), w = 1000 * k, h = 421 * k;
    if (!old) { x = Math.round(Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x))); y = Math.round(Math.max(h / 2 + 6, Math.min(H - h / 2 - 6, y))); }
    pen.save(); pen.clip(letters(x - w / 2, y - h / 2, k));
    for (var b = 0, py = y - h / 2; py <= y + h / 2 + 4; py += 7) for (var px = x - w / 2; px <= x + w / 2 + 4; px += 7) pen.drawImage(Spray.puff(CANS[c][1], 17, b++), Math.round(px - 33), Math.round(py - 33));
    pen.restore();
    strokes.push({ k: "m" + c, x: x, y: y, h: 0, w: 0 }); now = null;
    if (!old) { City.sound("spray"); City.read("KRP, in " + CANS[c][2].toLowerCase() + "."); save(); }
  }

  // ---- The can in the hand. ----------------------------------------------------------------------------------------------------

  var aim = [0, 0], from = null, still = 0, idle = 0, left = [0, 0], down = null, air = null, ticking = false, awake = false, quick = 1;
  function spot(e) { var r = layers[1].getBoundingClientRect(); return [(e.clientX - r.left) / S, (e.clientY - r.top) / S]; }
  function show_hand() {
    var shake = down !== null && !City.calm ? (Math.random() - 0.5) * 1.4 : 0;
    hand.style.transform = "translate(" + (aim[0] * S + shake).toFixed(1) + "px," + (aim[1] * S + (down !== null ? 3 : 0)).toFixed(1) + "px) rotate(-13deg)";
  }
  function press(id) {
    if (down !== null) return;
    down = id; left = from = aim.slice(); now = null;
    used = Date.now();
    air = City.sound("spray", { hold: true, rate: cap > 9 ? 1 : 1.35 });
    brick.classList.add("busy");
    breath(aim[0], aim[1], can, cap, 0);
    if (!ticking) { ticking = true; City.frame(tick); }
  }
  function release() {
    if (down === null) return;
    down = null; used = Date.now();
    if (air) air.stop();
    brick.classList.remove("busy");
    show_hand(); later();
  }
  function tick(t) {
    if (down !== null) {
      var far = Math.hypot(aim[0] - from[0], aim[1] - from[1]), i = Math.floor(t);
      left = Spray.line(left, aim, cap * 0.26, function (x, y) { breath(x, y, can, cap, i++); });
      // The can doesn't wait: who stays in one place gets a blot that grows.
      still = far < 2 ? Math.min(cap * 0.5, still + 0.1) : 1;
      if (far >= 2) idle = 0; else if (++idle > 40 && idle % 13 === 0) drip(aim[0], aim[1], cap, can);
      if (far < cap * 0.5) breath(aim[0] + (Math.random() - 0.5) * 2 * still, aim[1] + (Math.random() - 0.5) * 2 * still, can, cap, i);
      quick += (Math.min(1, far / 26) - quick) * 0.2;
      if (air) air.rate((cap > 9 ? 0.92 : 1.28) + quick * 0.28);
      from = aim.slice();
      show_hand();
    }
    run();
    if (down !== null || drips.length) City.frame(tick); else ticking = false;
  }

  brick.addEventListener("pointerdown", function (e) {
    if (e.button || down !== null || !e.isPrimary) return;
    if (e.pointerType === "touch" && !awake) return;      // the first tap only picks the can up, so that a thumb can scroll past
    e.preventDefault();
    brick.focus({ preventScroll: true });
    try { brick.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ }
    aim = spot(e); hand_on(e.pointerType !== "touch"); press(e.pointerId);
  });
  brick.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch" ? down !== e.pointerId : !e.isPrimary) return;
    if (down === e.pointerId && e.getCoalescedEvents) {
      // A fast hand is seen in more places than the screen shows.
      var all = e.getCoalescedEvents(), n = 0;
      all.slice(0, -1).forEach(function (one) { left = Spray.line(left, spot(one), cap * 0.26, function (x, y) { breath(x, y, can, cap, n++); }); });
    }
    aim = spot(e);
    if (e.pointerType !== "touch") { hand_on(true); if (!ticking) show_hand(); }
  });
  brick.addEventListener("pointerup", function (e) { if (e.pointerType === "touch" && !awake) wake(true); if (down === e.pointerId) release(); });
  brick.addEventListener("pointercancel", function (e) { if (down === e.pointerId) release(); });
  brick.addEventListener("pointerleave", function (e) { if (down === null && e.pointerType !== "touch") hand_on(false); });
  brick.addEventListener("contextmenu", function (e) { if (awake || down !== null) e.preventDefault(); });
  function hand_on(yes) {
    if (yes && down === null && !brick.classList.contains("in-hand") && used) rested();
    brick.classList.toggle("in-hand", yes); room.classList.toggle("taken", yes); if (yes) show_hand();
  }
  function wake(yes) {
    if (awake === yes) return;
    awake = yes;
    room.classList.toggle("awake", yes);
    if (yes) rattle();
  }

  // Keyboard: the arrows carry the can, space presses it, Enter leaves a KRP.
  brick.addEventListener("focus", function () { if (!aim[0]) aim = [Math.round(W / 2), Math.round(H / 2)]; if (brick.matches(":focus-visible")) hand_on(true); });
  brick.addEventListener("blur", function () { release(); hand_on(false); });
  brick.addEventListener("keydown", function (e) {
    var way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (way) {
      var by = e.shiftKey ? 24 : 7;
      aim = [Math.max(0, Math.min(W, aim[0] + way[0] * by)), Math.max(0, Math.min(H, aim[1] + way[1] * by))];
      show_hand();
    } else if (e.key === " ") press("key");
    else if (e.key === "Enter") stamp(Math.round(aim[0]), Math.round(aim[1]), can);
    else return;
    e.preventDefault(); hand_on(true);
  });
  brick.addEventListener("keyup", function (e) { if (e.key === " ") release(); });

  // The ball in the can: when it is picked up, and when it has lain in the hand for a while.
  var used = 0;
  function rattle(long) { used = Date.now(); City.sound("can", { long: long }); }
  function rested() { if (Date.now() - used > 9000) rattle(0.55); }

  // ---- What stands on the pavement. ------------------------------------------------------------------------------------------------

  function button(what) { return room.querySelector('[data-do="' + what + '"]'); }
  function label(what, text) { button(what).textContent = text; }
  room.addEventListener("change", function (e) {
    if (e.target.name === "can") {
      can = +e.target.value; now = null;
      hand.src = "img/hand-" + CANS[can][0] + ".webp";
      if (matchMedia("(pointer: coarse)").matches) wake(true);
      rattle();
    }
    if (e.target.name === "cap") { cap = +e.target.value; now = null; City.sound("lock", { long: 0.07 }); }
  });
  var thrown = null, gone = 0;
  function clean() {
    if (thrown) {      // the same button, a moment later: it was a mistake
      var back = thrown;
      thrown = null; clearTimeout(gone); label("clean", "Clean");
      again(back); save(); City.sound("stamp");
      return;
    }
    if (card) drop_card();
    drips = [];
    if (!strokes.length) return;
    save(); thrown = City.notes.wall;
    strokes = []; count = 0; now = null; damp = {}; signed = false;
    delete City.notes.wall; City.save();
    label("clean", "Bring it back");
    clearTimeout(gone);
    gone = setTimeout(function () { thrown = null; label("clean", "Clean"); }, 7000);
    City.sound("splash");
    if (City.calm) { pen.clearRect(0, 0, W, H); return; }
    // Water comes down the wall in one go, ragged at its edge, takes the paint along and leaves the bricks dark for a while.
    var start = 0, mine = thrown, cols = [], step = U * 2;
    for (var x = 0; x < W; x += step) cols.push({ x: x, y: 0, late: 10 + hash(x, 3) * 30 + Math.sin(x * 0.043) * 12 + Math.sin(x * 0.017) * 16, head: 5 + Math.floor(hash(x, 8) * 14) });
    City.frame(function pour(t) {
      if (thrown !== mine) return;
      start = start || t;
      var part = Math.min(1, (t - start) / 620), y = Math.pow(part, 1.7) * (H + 90);
      cols.forEach(function (c) {
        var to = Math.floor(Math.max(0, Math.min(H, y - c.late)));
        if (!to) return;
        pen.clearRect(c.x, c.y, step, to - c.y + c.head + 60 * (1 - part) * hash(c.x, 5));
        pen.fillStyle = "rgba(6,5,14,.42)"; pen.fillRect(c.x, c.y, step, to - c.y);
        pen.fillStyle = "#7d97ad"; pen.fillRect(c.x, to, step, c.head); pen.fillStyle = "#d3e2ec"; pen.fillRect(c.x, to + c.head - 4, step, 4);
        c.y = to;
      });
      if (part < 1) { City.frame(pour); return; }
      pen.clearRect(0, 0, W, H);
      wet.classList.remove("dry"); void wet.offsetWidth; wet.classList.add("dry");
    });
  }
  // Bricks, paint and joints in one picture, k times as large as the grains.
  function picture(k) {
    var c = document.createElement("canvas"), q = c.getContext("2d");
    c.width = W * k; c.height = H * k;
    q.save(); q.imageSmoothingEnabled = false;
    [].forEach.call(layers, function (l) { q.drawImage(l, 0, 0, c.width, c.height); });
    q.beginPath(); q.rect(0, 0, c.width, c.height); q.rect((sign[0] - 1) * k, (sign[1] - 1) * k, (sign[2] + 2) * k, (sign[3] + 2) * k); q.clip("evenodd");
    joints(q, c.width, c.height, U * k);
    q.restore();
    return c;
  }
  // Only what was sprayed, as large as it fits, on bricks for any size: for the poster at the end of the page. `low` is kept free below.
  function view(w, h, low) {
    var data = pen.getImageData(0, 0, W, H).data, x0 = W, x1 = 0, y0 = H, y1 = 0, c = document.createElement("canvas"), q = c.getContext("2d");
    for (var y = 0; y < H; y++) for (var x = 0, n = 0; x < W; x++) {
      n = data[(y * W + x) * 4 + 3] ? n + 1 : 0;
      if (n > 2) { x0 = Math.min(x0, x - 2); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }     // three in a row: a lone grain doesn't count
    }
    var wide = Math.max(60, x1 - x0), high = Math.max(60, y1 - y0), size = Math.max(2, Math.min(9, Math.floor(Math.min(w * 0.86 / wide, (h - low) * 0.86 / high) * U))), k = size / U;
    c.width = w; c.height = h; q.imageSmoothingEnabled = false;
    var cols = Math.ceil(w / size), rows = Math.ceil(h / size);
    q.drawImage(bricks(cols, rows), 0, 0, cols * size, rows * size);
    q.drawImage(layers[1], Math.round(w / 2 - (x0 + x1) / 2 * k), Math.round((h - low) / 2 - (y0 + y1) / 2 * k), W * k, H * k);
    joints(q, w, h, size);
    return c;
  }
  function keep() {
    var c = picture(Math.max(2, Math.ceil(1080 / W))), q = c.getContext("2d"), logo = new Image(), b = button("keep");
    logo.onload = function () {
      var w = Math.round(Math.max(170, c.width * 0.15)), h = w * logo.naturalHeight / logo.naturalWidth;
      q.imageSmoothingEnabled = true; q.imageSmoothingQuality = "high";
      q.drawImage(logo, c.width - w - 22, c.height - h - 18, w, h);
      City.sound("stamp");
      Spray.keep(c, "krp-wall.png", b);
    };
    logo.src = "img/logo-560.webp";
  }
  room.addEventListener("click", function (e) {
    var b = e.target.closest("[data-do]");
    if (!b) return;
    if (b.dataset.do === "card") { if (card) drop_card(); else { put_card(); if (matchMedia("(pointer: coarse)").matches) wake(true); } }
    if (b.dataset.do === "clean") clean();
    if (b.dataset.do === "keep") keep();
    if (b.dataset.do === "down") wake(false);
  });

  // ---- Up it goes. ------------------------------------------------------------------------------------------------------------------

  function fit() {
    var kept = strokes.length ? (save(), City.notes.wall) : City.notes.wall;
    if (card) drop_card();
    if (build() && kept) again(kept);
  }
  build();
  if (had) try { again(had); } catch (e) { strokes = []; pen.clearRect(0, 0, W, H); }     // damaged: then the wall is clean
  if (document.fonts) document.fonts.load("16px " + City.face("blocks")).then(hang);
  var wait = 0;
  window.addEventListener("resize", function () { clearTimeout(wait); wait = setTimeout(fit, 200); });
  // Whoever scrolls on has put the can down.
  if ("IntersectionObserver" in window) new IntersectionObserver(function (seen) { if (!seen[seen.length - 1].isIntersecting) { release(); wake(false); } }).observe(brick);

  window.Wall = { view: view, sprayed: function () { return strokes.length > 0; } };
})();
