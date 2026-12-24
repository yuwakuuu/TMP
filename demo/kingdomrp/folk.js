// The people of the street, built out of boxes the way our posters are: three flat tones and black lines, drawn in the browser.
// That way somebody can turn the head to whoever looks, and the light on them is that of the hour. street.js uses it.
//
//   Folk.ready(fn)                    when the sheet with their clothes is here
//   var p = Folk.make("ed")           somebody from CAST, or "dog", "cat", "hand" (the visitor's), "thing" (what pose.hold says)
//   p.draw(pose, scale, light)        draws them anew if anything changed: pose see below, scale in dots for one unit
//   Folk.begin(ms)                    a new picture begins: all draw() together may take so long, and at least one is drawn.
//                                     Whoever had to wait says so in p.late, and is shown as they were a moment ago
//   p.put(ctx, x, y)                  puts them onto a canvas, their feet at x, y
//   Folk.light(sun, shade)            the light: two colours of three numbers each, 1 is as bright as the cloth
//
// One unit is a sixteenth of a block; a person is 30 of them high. The camera looks down by LEAN degrees, from far away: the
// pictures of the street (img/make/street.py) are drawn with the same one.
window.Folk = (function () {
  "use strict";
  var LEAN = 16, RAD = Math.PI / 180, C = Math.cos(LEAN * RAD), S = Math.sin(LEAN * RAD);
  var here = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, "") : "";
  var INK = "#0b0a0d";

  // ---- Three by four matrices, row by row. ------------------------------------------------------------------------------

  function at(x, y, z) { return [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]; }
  function mul(m, n) {
    var o = [];
    for (var r = 0; r < 12; r += 4) {
      for (var c = 0; c < 4; c++) o[r + c] = m[r] * n[c] + m[r + 1] * n[4 + c] + m[r + 2] * n[8 + c] + (c === 3 ? m[r + 3] : 0);
    }
    return o;
  }
  function turn(axis, deg) {
    var c = Math.cos(deg * RAD), s = Math.sin(deg * RAD);
    return axis === "x" ? [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0] : axis === "y" ? [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0] : [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0];
  }
  function chain() { var m = arguments[0]; for (var i = 1; i < arguments.length; i++) m = mul(m, arguments[i]); return m; }
  function size(k) { return [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0]; }

  // ---- The clothes. ------------------------------------------------------------------------------------------------------

  var CAST = "ed zeke edna cordelia pip olive officer guest1 guest2 drunk stranger marigold dustin conrad walt cora tiny guest3 officer2".split(" "), GILBERTIANS = 11, LATER = 18;   // from, and up to
  // x, y on the tile, then width, height, depth. `over` is the second layer of a skin: hair, collars, sleeves.
  var HUMAN = { head: [0, 0, 8, 8, 8], body: [16, 16, 8, 12, 4], rarm: [40, 16, 4, 12, 4], larm: [32, 48, 4, 12, 4], rleg: [0, 16, 4, 12, 4], lleg: [16, 48, 4, 12, 4] };
  var OVER = { head: [32, 0, 8, 8, 8], body: [16, 32, 8, 12, 4], rarm: [40, 32, 4, 12, 4], larm: [48, 48, 4, 12, 4], rleg: [0, 32, 4, 12, 4], lleg: [0, 48, 4, 12, 4] };
  var LOCAL = { head: [0, 0, 8, 10, 8], nose: [32, 0, 2, 4, 2], robe: [0, 18, 8, 18, 6], arm: [32, 18, 4, 8, 4], hand: [32, 30, 8, 4, 4], leg: [0, 42, 4, 12, 4] };

  var sheet = new Image(), waiting = [], cloth = {}, count = 0;
  sheet.onload = function () { waiting.splice(0).forEach(function (fn) { fn(); }); };
  sheet.src = here + "img/street-people.webp";
  function ready(fn) { if (sheet.complete && sheet.naturalWidth) fn(); else waiting.push(fn); }

  function paper(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function css(t) { return "rgb(" + t.map(function (v) { return Math.round(Math.min(1, v) * 255); }).join() + ")"; }
  // Somebody's clothes in one tone of light. Kept until too many have piled up.
  function dye(tile, tone, id) {
    var key = tile + "|" + id, c = cloth[key];
    if (c) return c;
    if (++count > 420) { cloth = {}; count = 1; }
    c = cloth[key] = paper(64, 64);
    var g = c.getContext("2d"), sx = tile % 8 * 64, sy = (tile >> 3) * 64, more = Math.max.apply(null, tone) - 1;
    g.imageSmoothingEnabled = false;
    g.drawImage(sheet, sx, sy, 64, 64, 0, 0, 64, 64);
    g.globalCompositeOperation = "multiply"; g.fillStyle = css(tone); g.fillRect(0, 0, 64, 64);
    if (more > 0.01) { g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(0.4, more); g.drawImage(sheet, sx, sy, 64, 64, 0, 0, 64, 64); g.globalAlpha = 1; }
    g.globalCompositeOperation = "destination-in"; g.drawImage(sheet, sx, sy, 64, 64, 0, 0, 64, 64);
    return c;
  }

  // The five tones of a light: in the shade, and four steps towards the sun. Lx, Ly, Lz is where the sun is.
  var Lx = -0.388, Ly = 0.721, Lz = 0.573;
  function light(sun, shade) {
    var tones = [shade], id = [];
    for (var i = 0; i < 4; i++) tones.push(sun.map(function (v) { return Math.round((0.62 + 0.5 * i / 3) * v * 24) / 24; }));
    tones.forEach(function (t) { id.push(t.map(function (v) { return Math.round(v * 24).toString(36); }).join("")); });
    return { tones: tones, ids: id, key: id[0] + id[4] };
  }
  function toneOf(x, y, z) { var l = x * Lx + y * Ly + z * Lz; return l < 0.04 ? 0 : 1 + Math.min(3, Math.round(l * 3)); }
  var mixed = {};
  function paint(hex, tone, id) {
    var key = hex + id, c = mixed[key];
    if (!c) { var n = parseInt(hex, 16); c = mixed[key] = css([(n >> 16) / 255 * tone[0], (n >> 8 & 255) / 255 * tone[1], (n & 255) / 255 * tone[2]]); }
    return c;
  }

  // ---- A pile of boxes. Each: {m, a, b, uv or col, part}. `uv` is a place on the tile, `col` one colour or {top, front, ...}. ----

  // The six sides: which way they look, where they begin, along what they run, and which piece of the unfolded box they wear.
  var SIDES = [
    { n: "front", d: [0, 0, 1], o: [0, 1, 1], u: 0, us: 1, v: 1, vs: -1, t: function (x, y, w, h, d) { return [x + d, y + d, w, h]; } },
    { n: "back", d: [0, 0, -1], o: [1, 1, 0], u: 0, us: -1, v: 1, vs: -1, t: function (x, y, w, h, d) { return [x + d + w + d, y + d, w, h]; } },
    { n: "right", d: [-1, 0, 0], o: [0, 1, 0], u: 2, us: 1, v: 1, vs: -1, t: function (x, y, w, h, d) { return [x, y + d, d, h]; } },
    { n: "left", d: [1, 0, 0], o: [1, 1, 1], u: 2, us: -1, v: 1, vs: -1, t: function (x, y, w, h, d) { return [x + d + w, y + d, d, h]; } },
    { n: "top", d: [0, 1, 0], o: [0, 1, 0], u: 0, us: 1, v: 2, vs: 1, t: function (x, y, w, h, d) { return [x + d, y, w, d]; } },
    { n: "bottom", d: [0, -1, 0], o: [0, 0, 1], u: 0, us: 1, v: 2, vs: -1, t: function (x, y, w, h, d) { return [x + d + w, y, w, d]; } }
  ];

  function Pile(tile) { this.tile = tile; this.boxes = []; }
  Pile.prototype.box = function (m, a, b, look, far) {
    this.boxes.push({ m: m, a: a, b: b, uv: Array.isArray(look) ? look : null, col: Array.isArray(look) ? null : look, over: false, far: far || 0 });
  };
  Pile.prototype.skin = function (m, a, b, uv, over, grow) {
    this.box(m, a, b, uv);
    if (over) { var g = grow; this.boxes.push({ m: m, a: [a[0] - g, a[1] - g, a[2] - g], b: [b[0] + g, b[1] + g, b[2] + g], uv: over, over: true, far: 0 }); }
  };

  // Which sides of a box one sees, as four corners on the paper each.
  function sides(box) {
    var m = box.m, out = [], a = box.a, b = box.b, w = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    for (var i = 0; i < 6; i++) {
      var s = SIDES[i], d = s.d, nx = m[0] * d[0] + m[1] * d[1] + m[2] * d[2], ny = m[4] * d[0] + m[5] * d[1] + m[6] * d[2], nz = m[8] * d[0] + m[9] * d[1] + m[10] * d[2];
      if (ny * S + nz * C <= 0.004) continue;
      var long = Math.sqrt(nx * nx + ny * ny + nz * nz), o = [s.o[0] ? b[0] : a[0], s.o[1] ? b[1] : a[1], s.o[2] ? b[2] : a[2]];
      var X = m[0] * o[0] + m[1] * o[1] + m[2] * o[2] + m[3], Y = m[4] * o[0] + m[5] * o[1] + m[6] * o[2] + m[7], Z = m[8] * o[0] + m[9] * o[1] + m[10] * o[2] + m[11];
      var ul = w[s.u] * s.us, vl = w[s.v] * s.vs;
      out.push({ s: s, tone: toneOf(nx / long, ny / long, nz / long), x: X, y: Z * S - Y * C,
        ux: m[s.u] * ul, uy: (m[8 + s.u] * S - m[4 + s.u] * C) * ul, vx: m[s.v] * vl, vy: (m[8 + s.v] * S - m[4 + s.v] * C) * vl });
    }
    return out;
  }
  function outline(g, list) {
    g.beginPath();
    list.forEach(function (q) {
      g.moveTo(q.x, q.y); g.lineTo(q.x + q.ux, q.y + q.uy); g.lineTo(q.x + q.ux + q.vx, q.y + q.uy + q.vy); g.lineTo(q.x + q.vx, q.y + q.vy); g.closePath();
    });
  }

  Pile.prototype.draw = function (to, k, lit) {
    var tile = this.tile, all = this.boxes, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, edge = 1.1;
    all.forEach(function (b) {
      b.see = sides(b);
      var cx = (b.a[0] + b.b[0]) / 2, cy = (b.a[1] + b.b[1]) / 2, cz = (b.a[2] + b.b[2]) / 2, m = b.m;
      b.near = (m[4] * cx + m[5] * cy + m[6] * cz + m[7]) * S + (m[8] * cx + m[9] * cy + m[10] * cz + m[11]) * C + b.far + (b.over ? 0.01 : 0);
      b.see.forEach(function (q) {
        [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (c) {
          var x = q.x + q.ux * c[0] + q.vx * c[1], y = q.y + q.uy * c[0] + q.vy * c[1];
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        });
      });
    });
    all.sort(function (p, q) { return p.near - q.near; });
    var w = Math.ceil((x1 - x0 + edge * 2) * k) + 2, h = Math.ceil((y1 - y0 + edge * 2) * k) + 2;
    to.c = paper(w, h);
    var g = to.c.getContext("2d"), ox = Math.round((edge - x0) * k) + 1, oy = Math.round((edge - y0) * k) + 1;
    g.imageSmoothingEnabled = false; g.lineJoin = "round"; g.strokeStyle = INK; g.fillStyle = INK;
    to.w = w; to.h = h; to.ox = ox; to.oy = oy;
    function space(dx, dy) { g.setTransform(k, 0, 0, k, ox + dx * k, oy + dy * k); }
    // The heavy line round everything, a little heavier at the lower right.
    space(0.12, 0.14); g.lineWidth = 1.3;
    all.forEach(function (b) { if (!b.over) { outline(g, b.see); g.stroke(); g.fill(); } });
    all.forEach(function (b) {
      space(0, 0);
      if (!b.over) { outline(g, b.see); g.lineWidth = 0.62; g.strokeStyle = INK; g.globalAlpha = 1; g.stroke(); }
      b.see.forEach(function (q) {
        var tone = lit.tones[q.tone], id = lit.ids[q.tone];
        if (b.uv) {
          var t = q.s.t.apply(null, b.uv), img = dye(tile, tone, id);
          g.setTransform(q.ux / t[2] * k, q.uy / t[2] * k, q.vx / t[3] * k, q.vy / t[3] * k, ox + q.x * k, oy + q.y * k);
          g.drawImage(img, t[0], t[1], t[2], t[3], 0, 0, t[2], t[3]);
        } else {
          var col = typeof b.col === "string" ? b.col : b.col[q.s.n] || b.col.all;
          outline(g, [q]); g.fillStyle = b.col.glow ? "#" + col : paint(col, tone, id); g.fill();
        }
      });
      if (!b.over) { space(0, 0); outline(g, b.see); g.lineWidth = 0.22; g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; }
    });
  };

  // ---- Things in the hand and on the head. h is a place that stands upright; the thing grows out of it. ------------------------

  var THINGS = {
    coffee: function (p, h) { p.box(h, [-1.2, -1.4, -1.2], [1.2, 2, 1.2], "f3efe6"); p.box(h, [-1.35, -0.6, -1.35], [1.35, 0.9, 1.35], "8d5a30", 0.02); p.box(h, [-1.3, 2, -1.3], [1.3, 2.6, 1.3], "2b2130", 0.02); },
    phone: function (p, h) { p.box(h, [-1, -1, -0.4], [1, 2.8, 0.4], { all: "17151d", front: "9fe3ff", glow: 0 }, 0.4); },
    umbrella: function (p, h, c) {
      p.box(h, [-0.35, -3, -0.35], [0.35, 17, 0.35], "2b2130");
      p.box(h, [-10, 15.4, -10], [10, 16.8, 10], c, 1); p.box(h, [-7.4, 16.8, -7.4], [7.4, 18.2, 7.4], c, 2); p.box(h, [-3.6, 18.2, -3.6], [3.6, 19.4, 3.6], c, 3); p.box(h, [-0.5, 19.4, -0.5], [0.5, 21, 0.5], "2b2130", 4);
    },
    broom: function (p, h) { p.box(h, [-0.4, -13, -0.4], [0.4, 9, 0.4], "8d5a30", 0.3); p.box(h, [-2.6, -17, -1.2], [2.6, -13, 1.2], "d9a83a", 0.3); },
    news: function (p, h) { p.box(h, [-2.4, -1, -0.5], [2.4, 5, 0.5], { all: "d6d0c4", front: "f3efe6" }, 0.4); p.box(h, [-1.8, 3.2, 0.5], [1.8, 4.2, 0.6], "35323c", 0.5); p.box(h, [-1.8, 0.4, 0.5], [0, 2.4, 0.6], "8f8a97", 0.5); },
    flowers: function (p, h) { p.box(h, [-0.9, -2, -0.9], [0.9, 2, 0.9], "3f8a4a", 0.2); [[-1.8, "ff5a7a"], [0, "ffd257"], [1.8, "f6f2ea"]].forEach(function (f, i) { p.box(h, [f[0] - 1, 2 + i % 2, -1], [f[0] + 1, 4 + i % 2, 1], f[1], 0.3 + i / 10); }); },
    pad: function (p, h) { p.box(h, [-2, -1.6, -0.3], [2, 3.2, 0.3], { all: "8d5a30", front: "f3efe6" }, 0.4); },
    parcel: function (p, h) { p.box(h, [-3.6, -2.6, -3], [3.6, 3.4, 3], "b9743c", 0.6); p.box(h, [-0.8, -2.7, -3.1], [0.8, 3.5, 3.1], "e8c48a", 0.7); },
    spoon: function (p, h) { p.box(h, [-0.45, -2.4, -0.3], [0.45, 1.6, 0.3], "dfe6ee", 0.5); p.box(h, [-1.3, 1.6, -0.4], [1.3, 4.4, 0.4], { all: "dfe6ee", front: "f6fafd" }, 0.5); },
    crossbow: function (p, h) {
      p.box(h, [-0.9, -0.9, -12], [0.9, 0.9, 5], { all: "8d5a30", top: "a56c3a" }, 0.6); p.box(h, [-6.5, -0.6, -11], [6.5, 0.6, -9.6], { all: "6b4527", top: "8d5a30" }, 0.7);
      p.box(h, [-8, -0.6, -9.8], [-6.2, 0.6, -7], "6b4527", 0.7); p.box(h, [6.2, -0.6, -9.8], [8, 0.6, -7], "6b4527", 0.7); p.box(h, [-7, 0, -7.2], [7, 0.3, -6.8], "e8e2d6", 1); p.box(h, [-0.35, 0.9, -13.4], [0.35, 1.5, -3], "d6d0c4", 1.1);
    }
  };
  // Hats sit on the head: h is its middle, w half its width, y its top.
  var HATS = {
    straw: function (p, h, w, y) { p.box(h, [-w - 3, y - 2.4, -w - 3], [w + 3, y - 1.4, w + 3], "e9c86a", 0.4); p.box(h, [-w - 0.5, y - 1.4, -w - 0.5], [w + 0.5, y + 2.4, w + 0.5], { all: "dcb95a", top: "f0d684" }, 0.8); p.box(h, [-w - 0.7, y - 1.4, -w - 0.7], [w + 0.7, y - 0.4, w + 0.7], "ff5a7a", 0.9); },
    cap: function (p, h, w, y, c) { p.box(h, [-w - 0.5, y - 2, -w - 0.5], [w + 0.5, y + 1.2, w + 0.5], c, 0.4); p.box(h, [-w - 0.2, y - 2, w], [w + 0.2, y - 1.2, w + 3], c, 0.6); },
    foil: function (p, h, w, y) { p.box(h, [-w - 0.5, y - 2.6, -w - 0.5], [w + 0.5, y + 0.6, w + 0.5], { all: "b9c4d2", top: "e6edf5" }, 0.4); p.box(h, [-2.6, y + 0.6, -2.6], [2.6, y + 2.8, 2.6], "c9d3df", 0.6); p.box(h, [-0.7, y + 2.8, -0.7], [0.7, y + 5, 0.7], "dde5ee", 0.8); },
    bob: function (p, h, w, y) { p.box(h, [-w - 0.4, y - 1, -w - 0.4], [w + 0.4, y + 1, w + 0.4], "2a1a14", 0.4); p.box(h, [-2, y - 1, -w - 3], [2, y + 2.6, -w], "2a1a14", 0.5); }
  };
  var LOOKS = {
    marigold: { hat: "straw", rain: "ff5a7a" }, dustin: { hat: "cap", dye: "3b5468" }, conrad: { hat: "foil" }, walt: { hat: "cap", dye: "6b4a2f", rain: "3b5468" },
    cora: { hat: "bob", rain: "ffd257" }, tiny: { big: 1.16 }, ed: { rain: "ff9d2e" }, olive: { rain: "2f6bff" }, guest2: { rain: "a3263a" }, guest1: { rain: "1fb5a8" }
  };

  // ---- How somebody stands. ------------------------------------------------------------------------------------------------
  //
  // pose: {yaw, look (head to the side), nod (head down), do, step (0 to 1 round the walk), t (0 to 1 or a slow breath), hold}
  // `do` is what the body is at: stand walk run up phone fight cheer lie sit sweep give drunk.

  function swing(step) { return Math.sin(step * Math.PI * 2); }
  // The place where a thing stands in a hand: the arm's turn undone, so that a cup stays upright.
  function grip(m, up, x, y) { return chain(m, at(x, y, 0), turn("x", -up)); }

  function human(p, who, o, root) {
    var w = o.do, s = swing(o.step || 0), t = o.t || 0, walk = w === "walk" || w === "drunk" ? 1 : w === "run" ? 1.7 : 0;
    var r = { x: -s * 30 * walk, z: -3 }, l = { x: s * 30 * walk, z: 3 }, rl = s * 32 * Math.min(1.35, walk), ll = -rl, bend = w === "run" ? 10 : 0, lean = 0, hop = walk ? Math.abs(Math.cos((o.step || 0) * Math.PI * 2)) * 0.5 * walk : 0;
    var hold = o.hold;
    if (!walk && w === "stand") { r.z -= t; l.z += t; }
    if (hold === "umbrella" || hold === "coffee" || hold === "news" || hold === "pad" || hold === "spoon" || hold === "flowers") r = { x: hold === "umbrella" ? -62 : -48 - t * 2, z: 4 };
    if (hold === "coffee" && o.sip) r = { x: -98, z: 14 };
    if (hold === "parcel") { r = { x: -58, z: 0 }; l = { x: -58, z: 0 }; }
    if (hold === "broom") { r = { x: -34 + s * 8, z: 8 }; l = { x: -46 + s * 8, z: -14 }; }
    if (w === "phone") { l = { x: -128, z: -12 }; }
    if (w === "up") { r = { x: -168, z: -14 - t * 3 }; l = { x: -168, z: 14 + t * 3 }; }
    if (w === "cheer") { r = { x: -160 + s * 14, z: -10 }; hop = Math.abs(s) * 1.6; }
    if (w === "fight") { r = { x: t > 0.5 ? -92 : -58, z: 14, y: 0 }; l = { x: t > 0.5 ? -50 : -76, z: -14 }; bend = t > 0.5 ? 12 : 2; rl = -14; ll = 16; }
    if (w === "give") { r = { x: -72, z: 4 }; }
    if (w === "drunk") { lean = swing((o.step || 0) / 2) * 7; r.z -= 14; l.z += 14; }
    if (w === "sit") { rl = ll = -82; bend = 0; }
    if (w === "lie") { r = { x: -10, z: -48 }; l = { x: 14, z: 30 }; rl = 6; ll = -12; }
    var hip = chain(root, at(0, (w === "sit" ? 11 : 12) + hop, 0), turn("x", bend), turn("z", lean));
    var head = chain(hip, at(0, 12, 0), turn("y", o.look || 0), turn("x", (o.nod || 0) - bend * 0.7), turn("z", o.tilt || 0));
    var R = chain(hip, at(-5, 10, 0), turn("y", r.y || 0), turn("z", r.z), turn("x", r.x)), L = chain(hip, at(5, 10, 0), turn("z", l.z), turn("x", l.x));
    p.skin(hip, [-4, 0, -2], [4, 12, 2], HUMAN.body, OVER.body, 0.27);
    p.skin(head, [-4, 0, -4], [4, 8, 4], HUMAN.head, OVER.head, 0.5);
    p.skin(R, [-3, -10, -2], [1, 2, 2], HUMAN.rarm, OVER.rarm, 0.27);
    p.skin(L, [-1, -10, -2], [3, 2, 2], HUMAN.larm, OVER.larm, 0.27);
    p.skin(chain(root, at(-2, 12 + (w === "sit" ? -1 : hop * 0.6), 0), turn("z", w === "sit" ? -5 : 0), turn("x", rl)), [-2, -12, -2], [2, 0, 2], HUMAN.rleg, OVER.rleg, 0.27);
    p.skin(chain(root, at(2, 12 + (w === "sit" ? -1 : hop * 0.6), 0), turn("z", w === "sit" ? 5 : 0), turn("x", ll)), [-2, -12, -2], [2, 0, 2], HUMAN.lleg, OVER.lleg, 0.27);
    if (hold) THINGS[hold](p, grip(R, r.x, hold === "parcel" ? 4 : -1, hold === "broom" ? -9 : -9.4), who.rain || "3b3746");
    if (w === "phone") THINGS.phone(p, grip(L, -118, 0.2, -9.6), "");
  }

  function gilbertian(p, who, o, root) {
    var w = o.do, s = swing(o.step || 0), t = o.t || 0, walk = w === "walk" || w === "drunk" ? 1 : w === "run" ? 1.6 : 0;
    var rl = s * 26 * Math.min(1.4, walk), ll = -rl, bend = w === "run" ? 9 : 0, lean = 0, arms = -43, hop = walk ? Math.abs(Math.cos((o.step || 0) * Math.PI * 2)) * 0.5 * walk : 0, hold = o.hold;
    if (w === "up") arms = -118 - t * 5;
    if (w === "phone") arms = -78;
    if (w === "give") arms = -66;
    if (w === "cheer") { hop = Math.abs(s) * 2.4; arms = -80; }
    if (w === "fight") { bend = t > 0.5 ? 20 : -4; arms = t > 0.5 ? -82 : -52; rl = -12; ll = 14; }
    if (w === "drunk") lean = swing((o.step || 0) / 2) * 8;
    if (w === "sit") rl = ll = -82;
    if (hold === "broom") arms = -52 + s * 5;
    var hip = chain(root, at(0, (w === "sit" ? 11 : 12) + hop, 0), turn("x", bend), turn("z", lean));
    var head = chain(hip, at(0, 12, 0), turn("y", o.look || 0), turn("x", (o.nod || 0) - bend * 0.7), turn("z", o.tilt || 0)), A = chain(hip, at(0, 9.5, 1), turn("x", arms));
    var hem = w === "sit" ? -1 : -5;
    p.skin(chain(root, at(-2, 12 + (w === "sit" ? -1 : hop * 0.6), 0), turn("x", rl)), [-2, -12, -2], [2, 0, 2], LOCAL.leg);
    p.skin(chain(root, at(2, 12 + (w === "sit" ? -1 : hop * 0.6), 0), turn("x", ll)), [-2, -12, -2], [2, 0, 2], LOCAL.leg);
    p.skin(hip, [-4.3, hem, -3.2], [4.3, 12, 3.2], LOCAL.robe);
    p.skin(head, [-4, 0, -4], [4, 10, 4], LOCAL.head);
    p.box(head, [-1, 1, 4], [1, 5, 6], LOCAL.nose, 0.6);
    p.box(A, [-8, -7, -2], [-4, 1, 2], LOCAL.arm, 0.3); p.box(A, [4, -7, -2], [8, 1, 2], LOCAL.arm, 0.3); p.box(A, [-4, -7, -2], [4, -3, 2], LOCAL.hand, 0.4);
    if (who.hat) HATS[who.hat](p, head, 4, 10, who.dye);
    if (hold) THINGS[hold](p, grip(A, arms, hold === "umbrella" ? -5.5 : hold === "broom" ? 3 : 0, -6), who.rain || "3b3746");
    if (w === "phone") THINGS.phone(p, grip(A, arms, 0, -8.4), "");
  }

  // Four legs, a body, a head that looks somewhere, a tail.
  function animal(p, o, root, d) {
    var s = swing(o.step || 0) * (o.do === "walk" ? 26 : o.do === "run" ? 40 : 0), sit = o.do === "sit", y = d.leg;
    var body = chain(root, at(0, y, 0), turn("x", sit ? -28 : 0));
    p.box(body, [-d.w, sit ? -1 : 0, -d.long], [d.w, d.h, d.long], { all: d.fur, front: d.chest, bottom: d.chest });
    [[-1, 1, 1], [1, 1, -1], [-1, -1, -1], [1, -1, 1]].forEach(function (f) { p.box(chain(root, at(f[0] * (d.w - 0.8), y + 0.6, f[1] * (d.long - 1.2)), turn("x", s * f[2])), [-0.9, -y - 0.6, -0.9], [0.9, 0, 0.9], d.fur); });
    var h = chain(root, at(0, y + d.h + (sit ? 2.4 : 0.4), d.long + (sit ? -1.4 : 0.6)), turn("y", o.look || 0), turn("x", o.nod || 0)), w = d.head;
    p.box(h, [-w, -1.6, -1.6], [w, w * 1.6, w], d.fur, 0.5);
    p.box(h, [-w * 0.5, -1.4, w], [w * 0.5, w * 0.4, w + d.nose], d.chest, 0.8); p.box(h, [-0.5, 0.2, w + d.nose], [0.5, 0.9, w + d.nose + 0.2], "17151d", 1);
    [-1, 1].forEach(function (f) {
      p.box(h, [f * w * 0.62 - 0.45, w * 0.55, w], [f * w * 0.62 + 0.45, w * 0.55 + 0.9, w + 0.15], d.eye, 1);
      if (d.flop) p.box(h, [f * w - 0.6, -0.6, -1], [f * w + 0.6, w * 1.6, 1], d.ear, 0.7); else p.box(h, [f * w * 0.66 - 0.55, w * 1.6, -0.3], [f * w * 0.66 + 0.55, w * 1.6 + 1.7, 0.3], d.ear, 0.7);
    });
    p.box(chain(root, at(0, y + d.h - 0.6, -d.long + 0.4), turn("x", d.tail), turn("z", (o.t || 0) * 26 - 13)), [-0.5, 0, -0.5], [0.5, d.flop ? 5 : 8, 0.5], d.ear);
  }
  var DOG = { leg: 4, w: 2.4, h: 4.6, long: 5, head: 2.5, nose: 2, fur: "a8743f", chest: "f0dcb8", ear: "6b4527", eye: "17151d", flop: true, tail: -34 };
  var CAT = { leg: 3.4, w: 1.6, h: 3.2, long: 4.2, head: 2, nose: 0.7, fur: "4a4557", chest: "f3efe6", ear: "35313f", eye: "9be36a", flop: false, tail: -14 };

  // The visitor's own hand, seen from behind it, at the lower right.
  function hand(p, o) {
    var root = chain(at(0, 0, 0), turn("y", 16), turn("x", -52)), up = chain(at(0, 0, 0), turn("y", -12));
    p.box(root, [-2.4, -16, -2.4], [2.4, -3, 2.4], "3b3746"); p.box(root, [-2.7, -4.6, -2.7], [2.7, -2.4, 2.7], "2a2733", 0.2); p.box(root, [-2, -2.4, -2], [2, 2.4, 2], "c99a76", 0.4);
    var h = chain(up, at(0.4, 3.4, 2.6));
    if (o.hold === "coffee") THINGS.coffee(p, chain(h, size(1.25)));
    if (o.hold === "spoon") THINGS.spoon(p, h);
    if (o.hold === "crossbow") THINGS.crossbow(p, chain(up, at(-1, 3.6, 1), turn("y", 24), turn("x", 10)));
  }

  // ---- Somebody. -----------------------------------------------------------------------------------------------------------

  // What was drawn once is kept: somebody who walks repeats the same twelve pictures. The oldest go when it is too much.
  var shelf = new Map(), full = 0, MOST = 9e6, ends = Infinity, drawn = 0;
  function begin(ms) { ends = performance.now() + ms; drawn = 0; }
  function keep(key, to) {
    shelf.set(key, to); full += to.w * to.h;
    var oldest = shelf.keys();
    while (full > MOST && shelf.size > 1) { var k = oldest.next().value, t = shelf.get(k); full -= t.w * t.h; shelf.delete(k); }
  }

  function Body(name) {
    this.name = name; this.tile = CAST.indexOf(name); this.gilb = this.tile >= GILBERTIANS && this.tile < LATER; this.look = LOOKS[name] || {}; this.key = ""; this.to = {}; this.late = 0;
  }
  Body.prototype.draw = function (o, k, lit) {
    // Rounded, so that what is kept is what one sees: three degrees, twelve steps, four breaths.
    var q = Object.assign({}, o);
    ["yaw", "look", "nod", "tilt"].forEach(function (n) { q[n] = Math.round((o[n] || 0) / 3) * 3; });
    q.step = Math.round((o.step || 0) * 12) % 12 / 12; q.t = Math.round((o.t || 0) * 4) / 4;
    var key = [this.name, q.do, q.yaw, q.look, q.nod, q.tilt, q.step.toFixed(2), q.t, o.hold || "", o.sip ? 1 : 0, k.toFixed(2), lit.key].join();
    if (key === this.key) { this.late = 0; return false; }
    var had = shelf.get(key);
    if (had) { shelf.delete(key); shelf.set(key, had); this.to = had; this.key = key; this.late = 0; return true; }
    if (this.to.c && drawn && performance.now() > ends) { this.late++; return false; }
    this.key = key; this.late = 0; this.to = {}; drawn++;
    var p = new Pile(this.tile), lie = o.do === "lie", root = chain(at(0, lie ? 2.4 : 0, 0), turn("y", o.yaw || 0), lie ? turn("x", -86) : turn("x", 0), size(0.94 * (this.look.big || 1)));
    if (this.name === "dog") animal(p, q, root, DOG);
    else if (this.name === "cat") animal(p, q, root, CAT);
    else if (this.name === "hand") hand(p, q);
    else if (this.name === "thing") THINGS[q.hold](p, chain(at(0, 3, 0), turn("y", q.yaw || 0), turn("x", q.nod || 0), turn("z", q.tilt || 0)));
    else (this.gilb ? gilbertian : human)(p, this.look, q, root);
    p.draw(this.to, k, lit);
    keep(key, this.to);
    return true;
  };
  Body.prototype.put = function (ctx, x, y) {
    var t = this.to;
    if (t.c) ctx.drawImage(t.c, 0, 0, t.w, t.h, Math.round(x - t.ox), Math.round(y - t.oy), t.w, t.h);
  };

  return { ready: ready, begin: begin, make: function (name) { return new Body(name); }, light: light, lean: { c: C, s: S }, cast: CAST };
})();
