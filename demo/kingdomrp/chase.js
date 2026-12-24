// The chase on 404.html. A robber runs, the city's police run after him, and the numbers 4 0 4 stand in the way. It plays itself
// until somebody presses, taps or hits the space bar: from then on that makes him jump.
//
// Everything is measured in units: a person is 30 high, 16 are one block of the game. x goes to the right, y up from the street.
// The figures are on one sheet (img/chase.webp), drawn by img/make/chase.py, which also writes the table AT.
(function () {
  "use strict";
  var stage = document.querySelector("[data-chase]");
  if (!stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;      // they keep the still

  // Where each picture is on the sheet: left, top, width, height, the point under its feet (x, y), pixels for one unit.
  var AT = {
    house3: [0, 0, 175, 506, 88, 503, 2.6], house0: [180, 0, 258, 340, 128, 337, 2.6], palm: [445, 0, 170, 271, 62, 267, 4],
    ra1: [620, 0, 162, 256, 62, 255, 7], lamp: [790, 0, 86, 251, 11, 247, 4], cs: [885, 0, 142, 244, 51, 236, 7],
    r0: [1035, 0, 193, 243, 122, 235, 7], r4: [1235, 0, 193, 243, 122, 235, 7], c0: [1435, 0, 141, 242, 32, 234, 7],
    c4: [1585, 0, 141, 242, 32, 234, 7], ru: [1735, 0, 228, 240, 169, 218, 7], c5: [0, 515, 151, 238, 51, 231, 7],
    c7: [160, 515, 151, 238, 51, 222, 7], p0: [320, 515, 537, 238, 269, 205, 7], p1: [865, 515, 537, 238, 269, 205, 7],
    rt1: [1410, 515, 197, 236, 88, 223, 7], c1: [1615, 515, 170, 233, 64, 230, 7], c3: [1790, 515, 170, 233, 64, 221, 7],
    r7: [0, 760, 207, 232, 114, 217, 7], house2: [215, 760, 225, 231, 98, 229, 2.6], r5: [445, 760, 224, 229, 131, 224, 7],
    c6: [675, 760, 160, 228, 62, 223, 7], r3: [840, 760, 184, 226, 112, 216, 7], ra0: [1030, 760, 223, 226, 139, 241, 7],
    r1: [1260, 760, 201, 224, 129, 223, 7], c2: [1470, 760, 177, 223, 75, 222, 7], g0: [1655, 760, 183, 222, 52, 218, 5],
    g2: [1845, 760, 183, 222, 52, 218, 5], g3: [0, 1000, 196, 222, 51, 212, 5], g1: [205, 1000, 184, 217, 72, 212, 5],
    house1: [395, 1000, 296, 214, 148, 209, 2.6], r6: [700, 1000, 220, 211, 121, 209, 7],
    r2: [925, 1000, 197, 206, 119, 208, 7], rt0: [1130, 1000, 247, 201, 132, 197, 7], d2: [1385, 1000, 200, 186, 92, 193, 7],
    ds: [1590, 1000, 164, 182, 94, 175, 7], d3: [1760, 1000, 200, 180, 94, 176, 7],
    house4: [0, 1230, 227, 177, 114, 175, 2.6], d0: [235, 1230, 189, 173, 53, 175, 7], d1: [430, 1230, 196, 167, 72, 193, 7],
    d4: [635, 1230, 212, 166, 93, 161, 7], d5: [855, 1230, 203, 164, 69, 158, 7], h0: [1065, 1230, 313, 151, 167, 86, 5],
    h1: [1385, 1230, 326, 151, 167, 86, 5], h2: [1720, 1230, 305, 151, 167, 86, 5], rs: [0, 1415, 314, 146, 260, 161, 7],
    cb: [320, 1415, 200, 138, 177, 196, 7], bin: [525, 1415, 124, 133, 66, 122, 7],
    barrier: [655, 1415, 164, 120, 78, 113, 7], crate: [825, 1415, 125, 107, 62, 94, 7], q1: [955, 1415, 93, 102, 46, 78, 7],
    cone: [1055, 1415, 89, 94, 44, 84, 7], b0: [1150, 1415, 79, 72, 33, 66, 7], b1: [1235, 1415, 79, 72, 33, 66, 7],
    q0: [1320, 1415, 79, 72, 39, 63, 7], spikes: [1405, 1415, 204, 58, 102, 47, 7], cap: [1615, 1415, 113, 56, 55, 43, 7],
    n2: [1735, 1415, 51, 48, 25, 52, 7], n0: [1795, 1415, 61, 36, 30, 46, 7], n1: [1865, 1415, 30, 31, 15, 43, 7]
  };
  var canvas = document.createElement("canvas"), pen = canvas.getContext("2d", { alpha: false }), sheet = new Image();
  var INK = "#0a080e", MAY = Math.random;
  var wide = 0, high = 0, ratio = 1, k = 1, view = 0, ground = 0, tall = false, part = 1;      // the screen: k pixels are one unit

  function between(a, b) { return a + MAY() * (b - a); }
  function pick(list) { return list[Math.floor(MAY() * list.length)]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sheetOf(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

  // ---- The scenery. ---------------------------------------------------------------------------------------------------

  var sky = null, rows = [], signs = {};
  // So many pixels are one unit: a phone shows 175 of them side by side, a big screen 330.
  function zoom(w, h) { return Math.min(w / clamp(w / h * 190, 175, 330), h * 0.175 / 30); }
  function size() {
    var w = stage.clientWidth, h = stage.clientHeight;
    if (!w || (w === wide && h === high && canvas.width === Math.round(w * ratio))) return;
    wide = w; high = h; tall = w < h * 0.8;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    k = zoom(w, h);
    view = w / k;
    base = Math.min(150, view * 0.62);         // he may be as fast as somebody can see ahead
    ground = Math.round(h * (tall ? 0.79 : 0.8));
    scenery();
  }
  function scenery() {
    // The evening in flat bands, with a square sun.
    var land = ground - 10 * k, tones = ["#0d0a1f", "#150f2e", "#21143f", "#331a52", "#4f2263", "#7a2c6b", "#b03a68", "#e0555f", "#ff7f52", "#ffae5a"], y = 0;
    sky = sheetOf(wide, land);
    var p = sky.getContext("2d");
    tones.forEach(function (tone, i) { p.fillStyle = tone; p.fillRect(0, Math.round(y), wide, land); y += land * (tall ? 0.72 : 0.66) * (0.2 - i * 0.0222); });
    p.fillStyle = "#cdb8ff";
    for (var i = 0; i < 46; i++) p.fillRect(Math.round(MAY() * wide), Math.round(Math.pow(MAY(), 1.4) * land * 0.5), 2, 2);
    var r = (tall ? 4.4 : 5.6) * k, sx = wide * (tall ? 0.62 : 0.76), sy = land * (tall ? 0.52 : 0.4);
    p.fillStyle = "#ffe7a6";
    [[2, 0, 6, 10], [1, 1, 8, 8], [0, 2, 10, 6]].forEach(function (b) { p.fillRect(Math.round(sx + b[0] * r), Math.round(sy + b[1] * r), Math.ceil(b[2] * r), Math.ceil(b[3] * r)); });
    // Two rows of far towers. Each is one tile that repeats.
    rows = [["#8c2f63", "#ffb45a", 0.06, 60], ["#4a2159", "#ff9d5a", 0.16, 44]].map(function (row, n) {
      var tile = sheetOf(300 * k, 110 * k), t = tile.getContext("2d"), at = 0;
      while (at < 296) {
        var w = Math.min(between(14, 30), 300 - at), h = between(0.35, 1) * row[3] + (MAY() < 0.2 ? 22 : 0);
        t.fillStyle = row[0]; t.fillRect(at * k, (110 - h) * k, w * k + 1, h * k);
        if (MAY() < 0.35) t.fillRect((at + w / 2) * k, (103 - h) * k, k, 8 * k);
        t.fillStyle = row[1];
        for (var a = 3; a < w - 3; a += 4) for (var b = 4; b < h - 3; b += 5) if (MAY() < 0.16 + n * 0.1) t.fillRect((at + a) * k, (110 - h + b) * k, 1.6 * k, 2 * k);
        at += w;
      }
      return { tile: tile, slow: row[2] };
    });
    signs = { 4: numbers("##....##|##....##|##....##|##....##|##....##|##....##|########|########|......##|......##|......##"),
              0: numbers(".########.|##########|###....###|##......##|##......##|##......##|##......##|##......##|###....###|##########|.########.") };
  }

  // A number is put together from single blocks with a bulb in each. Three pictures of it, in which the light runs on.
  var STEP = 7.65, RISE = 7.9, SAG = 0.37;
  function cells(sign) {
    var all = [];
    sign.split("|").forEach(function (row, j, list) { row.split("").forEach(function (c, i) { if (c === "#") all.push([i, list.length - 1 - j]); }); });
    return all.sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
  }
  function numbers(sign) {
    var all = cells(sign), w = sign.indexOf("|"), h = sign.split("|").length, edge = 5 * k, line = Math.max(1.5, 0.75 * k) * ratio;
    var made = [0, 1, 2].map(function (light) {
      var plain = sheetOf((w * STEP * k + edge * 2) * ratio, (h * RISE * k + edge * 2 + 4 * k) * ratio), p = plain.getContext("2d"), z = k * ratio;
      all.forEach(function (c) {
        var t = AT[(c[0] + c[1] + light) % 3 ? "b1" : "b0"], u = z / t[6];
        p.drawImage(sheet, t[0] * part, t[1] * part, t[2] * part, t[3] * part, (c[0] + 0.5) * STEP * z + edge * ratio - t[4] * u, plain.height - edge * ratio - (c[1] * RISE + (w - c[0]) * SAG) * z - t[5] * u, t[2] * u, t[3] * u);
      });
      var out = sheetOf(plain.width, plain.height), q = out.getContext("2d");
      for (var a = 0; a < 12; a++) q.drawImage(plain, Math.cos(a * 0.5236) * line, Math.sin(a * 0.5236) * line);
      q.globalCompositeOperation = "source-in"; q.fillStyle = INK; q.fillRect(0, 0, out.width, out.height);
      q.globalCompositeOperation = "source-over"; q.drawImage(plain, 0, 0);
      return out;
    });
    return { light: made, cells: all, wide: w * STEP, edge: edge, high: h * RISE };
  }

  // ---- What there is. ------------------------------------------------------------------------------------------------------

  var OB = { barrier: [11, 12], bin: [5.5, 14], spikes: [13, 4], crate: [6.5, 11], cone: [4, 10] };       // half as wide, how high
  var UP = 174, FALL = 560, planted = 0;
  var me, cam, clock = 0, base = 0, playing = false, stars = 4, since = 0, from = 0, best = 0, shaken = 0, shake = 0, sit = 0.56, stop = 0, rounds = 0;
  var after = [], things = [], loose = [], paper = [], dust = [], homes = [], posts = [], piece = null, nextThing = 0, nextPiece = 0, nextHome = 0, nextPost = 0, copter = null, beam = 0, caught = 0;

  // Who comes at how many stars is the same as in the city: officers, a dog, a helicopter, the riot golem.
  function chaser(kind, gap, from) { return { kind: kind, gap: gap * (tall ? 0.82 : 1), stars: from, x: me.x - gap - 60, y: 0, run: MAY() * 60, off: 0, lane: 0 }; }
  function begin(x, seat) {
    me = { x: x, y: 0, up: 0, mode: "run", run: 0, since: 0, speed: base, hold: false, wish: -1, turn: 0 };
    if (cam === undefined) cam = x - view * seat;
    after = [chaser("golem", 70, 5), chaser("cop", 85, 2), chaser("cop", 51, 1), chaser("dog", 30, 3), chaser("car", 152, 1)];
    after.forEach(function (one, i) { one.lane = [0, -1.5, -3, -5, -9][i]; if (cam !== undefined && playing) one.x = cam - 60 - i * 20; });
    shaken = 0; caught = 0; beam = x;
  }
  function start() {
    begin(0, sit);
    nextHome = cam * 0.5 - 60; nextPost = cam - 40; nextThing = 1e9; nextPiece = me.x + view * 0.44 + 24; stars = 4;
  }
  // Where on the screen he runs. The more there are after him, the further right, so that all of them can be seen.
  function seat() { return caught ? (tall ? 0.5 : 0.33) : playing ? 0.28 + (stars - 1) * 0.032 : 0.56; }

  function knock(thing, speed) {
    loose.push({ pic: thing.kind, x: thing.x, y: 2, vx: speed * between(0.7, 1.15), vy: between(90, 170), a: 0, va: between(4, 11), mid: OB[thing.kind][1] / 2, flat: OB[thing.kind][0] > 10 });
    thing.gone = true;
  }
  function cash(n, x, y, push) {
    for (var i = 0; i < n && paper.length < 70; i++) paper.push({ pic: "n" + Math.floor(MAY() * 3), x: x + between(-4, 4), y: y + between(-3, 5), vx: between(-20, 40) + push, vy: between(10, 75), a: MAY() * 6, w: MAY() * 6, t: 0 });
  }
  function puff(n, x, y) { for (var i = 0; i < n && dust.length < 60; i++) dust.push({ x: x + between(-4, 4), y: y + between(0, 2), vx: between(-30, 20), vy: between(6, 34), s: between(1.2, 3.2), t: 0 }); }

  // ---- The three numbers. One round with them: under the first, round in the second, and the car goes through the third. ---------

  function setPiece(x) {
    var gap = tall ? 26 : 36, a = { sign: 4, x: x }, b = { sign: 0, x: x + signs[4].wide + gap }, c = { sign: 4, x: b.x + signs[0].wide + gap };
    piece = { all: [a, b, c], first: a, ring: b, last: c, end: c.x + signs[4].wide, laps: MAY() < 0.35 ? 2 : 1, bonk: MAY() < 0.75, did: {} };
    b.mid = b.x + signs[0].wide / 2;
  }
  function crash(sign, speed) {
    sign.gone = true;
    signs[4].cells.forEach(function (c, i) {
      var low = 1 - c[1] / 11;
      loose.push({ pic: i % 3 ? "q0" : "q1", x: sign.x + (c[0] + 0.5) * STEP, y: c[1] * RISE, vx: speed * between(-0.15, 0.95), vy: between(0, 130) + low * 95, a: 0, va: between(-9, 9), mid: 4, lane: between(-13, 7) });
    });
    puff(16, sign.x + 40, 4);
    shake = 1; stop = 0.07; noise("crash");
  }

  // ---- One step of the clock. ---------------------------------------------------------------------------------------------------

  function jump() {
    if (me.mode !== "run" || me.y > 0) return false;
    me.up = UP; me.y = 0.01; me.wish = -1;
    puff(5, me.x - 3, 0); noise("jump");
    return true;
  }
  function step(gone) {
    clock += gone;
    wail();
    if (playing && !caught) {
      since += gone;
      var now = Math.min(5, 1 + Math.floor(since / 10));
      if (now > stars) { stars = now; noise("star"); board(); }
    }
    var speed = base * (playing ? Math.min(1.45, 1 + since * 0.0065) : 1), was = me.x;
    if (caught) held(gone); else robber(gone, speed);
    me.speed += ((me.x - was) / gone - me.speed) * Math.min(1, gone * 9);
    shaken = Math.max(0, shaken - gone); shake = Math.max(0, shake - gone * 2.6);

    sit += (seat() - sit) * (1 - Math.exp(-2.2 * gone));
    var aim = me.x - view * sit + me.speed / 5;
    if (me.mode === "loop") aim = piece.ring.mid - view * (sit + 0.04);
    if (playing && !caught) aim = Math.max(aim, cam);
    cam += (aim - cam) * (1 - Math.exp(-5 * gone));

    after.forEach(function (one) { follow(one, gone); });
    fly(gone);
    ahead(speed);
    if (!playing && !caught) think();
  }

  function robber(gone, speed) {
    var p = piece;
    me.since += gone;
    if (me.mode === "loop") return loop(gone, speed);
    if (me.mode === "trip") { speed *= 0.62; if (me.since > 0.5) me.mode = "run"; }
    if (me.mode === "slide") {
      speed *= 1.12;
      if (MAY() < 0.6) puff(1, me.x + 6, 0);
      if (me.x > p.first.x + signs[4].wide + 6) { me.mode = "run"; me.since = 0; }
    }
    me.x += speed * gone; me.run += speed * gone;
    if (me.y > 0 || me.up > 0) {
      me.up -= FALL * (me.hold && me.up > 0 ? 0.72 : 1) * gone;
      me.y += me.up * gone;
      if (me.y <= 0) { me.y = 0; me.up = 0; puff(3, me.x, 0); if (clock - me.wish < 0.13 && me.wish >= 0) { jump(); } }
    }
    if (MAY() < gone * 2.2) cash(1, me.x - 14, me.y + 24, speed * 0.4);
    if (p && !p.first.gone) {
      if (!p.did.slide && me.x > p.first.x - 24 && me.y < 6) { p.did.slide = true; me.mode = "slide"; me.since = 0; me.y = 0; me.up = 0; noise("slide"); }
      // The step into the 0 is two blocks high.
      if (!p.did.hop && me.x > p.ring.x - 22) { p.did.hop = true; me.up = 178; me.y = 0.01; }
      if (!p.did.loop && me.x > p.ring.mid - 14) { p.did.loop = true; me.mode = "loop"; me.turn = -2.05; me.since = 0; }
      if (!p.did.car && me.x > p.last.x + signs[4].wide * 0.55) p.did.car = true;
    }
    if (me.mode === "run" && !shield()) things.forEach(function (one) {
      if (one.gone || Math.abs(one.x - me.x) > OB[one.kind][0] + 2.5 || me.y > OB[one.kind][1] - 2.5) return;
      hit(one, speed);
    });
  }
  function shield() { return clock < (me.safe || 0); }
  function hit(one, speed) {
    knock(one, speed); cash(9, me.x, 26, speed * 0.5);
    shake = 0.6; stop = 0.05; noise("hit");
    // The second time within six seconds they have him.
    if (playing && shaken > 0) return lift();
    shaken = 6; me.safe = clock + 1.1; me.mode = "trip"; me.since = 0; me.y = 0; me.up = 0;
  }
  // Round the inside of the 0, feet on the wall.
  function loop(gone, speed) {
    var a = 21.5, b = 26.5, middle = 2 * RISE + 27.5, t = me.turn, fast = Math.min(speed * 1.25, 175);
    t += fast * gone / Math.sqrt(Math.pow(a * Math.sin(t), 2) + Math.pow(b * Math.cos(t), 2));
    me.turn = t; me.run += fast * gone;
    me.x = piece.ring.mid + a * Math.cos(t); me.y = middle + b * Math.sin(t);
    if (MAY() < gone * 9) cash(1, piece.ring.mid, middle, 0);
    if (t > -Math.PI / 2 + 0.5 + Math.PI * 2 * piece.laps) { me.mode = "run"; me.up = 60; me.since = 0; me.safe = clock + 0.7; }
  }

  function follow(one, gone) {
    var on = !caught && stars >= one.stars || caught && (one.stars === 1 || one.kind === "dog"), kind = one.kind, p = piece;
    var tight = shaken > 0 ? 0.52 + 0.48 * Math.pow(1 - shaken / 6, 2) : 1, gap = one.gap * tight;
    if (one.down) {                                   // he forgot to duck
      one.down += gone; one.x += (one.down < 0.35 ? -70 : 0) * gone; one.y = Math.max(0, 14 * Math.sin(Math.min(1, one.down / 0.35) * 3.14));
      if (one.x < cam - 34) { one.down = 0; one.x = cam - 60; }
      return;
    }
    if (kind === "car" && p && p.did.car && !p.last.gone) gap = 46;
    if (caught) gap = { dog: 63, cop: 40, car: caught > 3.1 ? -900 : caught > 0.8 ? -2 : 150 }[kind] || 400;
    if (!on) gap = view + 90;
    var lead = me.mode === "loop" ? piece.ring.mid : me.x, far = lead - gap - one.x;
    var pace = me.speed * (me.mode === "loop" ? 0 : 1) + clamp(far * (kind === "car" ? 2.6 : 1.9), -120, kind === "car" ? 210 : 130);
    if (caught && Math.abs(far) < 1) pace = 0;
    one.x += pace * gone; one.pace = pace;
    one.run += Math.max(0, pace) * gone;
    // They jump over what lies in the way. The car doesn't.
    one.y = 0;
    things.forEach(function (thing) {
      if (thing.gone) return;
      var d = thing.x - one.x;
      if (kind === "car" || kind === "golem") { if (d < (kind === "car" ? 32 : 12) && d > -10) { knock(thing, Math.max(90, pace) * 1.1); noise("hit"); } }
      else if (Math.abs(d) < 30) one.y = Math.max(one.y, (OB[thing.kind][1] + 9) * (1 - d * d / 900));
    });
    if (p && !p.did.bonk && p.bonk && kind === "cop" && one.stars === 1 && on && one.x > p.first.x + 4 && one.x < p.first.x + 30) {
      p.did.bonk = true; one.down = 0.01; p.first.hit = 1; shake = Math.max(shake, 0.35); noise("hit");
      loose.push({ pic: "cap", x: one.x, y: 34, vx: 46, vy: 130, a: 0, va: 7, mid: 3, flat: true });
    }
    if (kind === "car") {
      if (p && p.did.car && !p.last.gone && one.x + 33 > p.last.x + 8) { crash(p.last, base); one.jolt = 1; }
      one.jolt = Math.max(0, (one.jolt || 0) - gone * 1.7);
      if (one.jolt > 0.4) one.x -= 60 * gone;
    }
  }

  // What is flat doesn't stay standing on its edge.
  function fly(gone) {
    loose.forEach(function (one) {
      if (one.still) return;
      one.vy -= 420 * gone; one.x += one.vx * gone; one.y += one.vy * gone; one.a += one.va * gone;
      if (one.y <= 0) {
        one.y = 0;
        if (one.vy < -40) { one.vy *= -0.38; one.vx *= 0.45; one.va *= 0.5; }
        else { one.vy = 0; one.vx *= Math.exp(-7 * gone); one.va = 0; one.a -= Math.sin(one.a * (one.flat ? 2 : 4)) * 0.12; if (Math.abs(one.vx) < 2) one.still = true; }
      }
    });
    paper.forEach(function (one) {
      one.t += gone; one.vy = Math.max(-16, one.vy - 150 * gone); one.vx *= Math.exp(-1.7 * gone);
      if (one.y > 0) { one.x += (one.vx + Math.sin(one.t * 5 + one.w) * 14) * gone; one.y += one.vy * gone; one.a = Math.sin(one.t * 4 + one.w) * 0.8; } else one.y = 0;
    });
    dust.forEach(function (one) { one.t += gone; one.x += one.vx * gone; one.y += one.vy * gone; one.vy -= 60 * gone; });
    function near(one) { return one.x > cam - 60; }
    loose = loose.filter(near); paper = paper.filter(near); dust = dust.filter(function (one) { return one.t < 0.45; }); things = things.filter(near); posts = posts.filter(near);
    homes = homes.filter(function (one) { return one.x > cam * 0.5 - 90; });
    if (piece && cam > piece.end + 10) piece = null;
    if (piece) piece.all.forEach(function (one) { one.hit = Math.max(0, (one.hit || 0) - gone * 2.4); });
    if (copter) {
      var on = stars >= 4 && !caught, to = on ? cam + view * (tall ? 0.44 : 0.7) + Math.sin(clock * 0.7) * 14 : cam - 160;
      copter.x += me.speed * gone * (me.mode === "loop" ? 0 : 1) + (to - copter.x) * 1.6 * gone;
      if (!on && copter.x < cam - 70) copter = null;
    } else if (stars >= 4 && !caught) copter = { x: cam - 60 };
    beam += (me.x - beam) * Math.min(1, gone * 7);
  }

  // What comes from the right: houses, lamps and palms, the numbers, and things to jump over.
  function ahead(speed) {
    var edge = cam + view + 60, size = tall ? 0.8 : 0.66;
    while (nextHome < cam * 0.5 + view + 70) {
      var near = homes.slice(-3).map(function (one) { return one.kind; }), kind = pick([0, 1, 2, 3, 4].filter(function (n) { return near.indexOf(n) < 0; }));
      var half = AT["house" + kind][2] / 5.2 * size;
      homes.push({ kind: kind, x: nextHome + half }); nextHome += half * 2 + pick([1, 3, 12]);
    }
    while (nextPost < edge) { posts.push({ pic: planted++ % 3 === 1 ? "palm" : "lamp", x: nextPost }); nextPost += between(52, 84); }
    if (caught) return;
    if (!piece && nextPiece < edge) {
      setPiece(Math.max(nextPiece, edge - 50));
      nextThing = piece.end + speed * 1.9;        // behind the rubble, so that everything can be seen
      nextPiece = piece.end + speed * between(15, 23);
    }
    if (nextThing < edge) {
      if (nextThing > nextPiece - 90) { nextThing = 1e9; return; }
      var kinds = ["barrier", "bin", "spikes", "crate", "cone"], one = pick(kinds);
      things.push({ kind: one, x: nextThing });
      if ((one === "cone" || one === "bin") && MAY() < 0.45 && since > 12) things.push({ kind: "cone", x: nextThing + 13 });
      nextThing += speed * (Math.max(0.95, 1.6 - since * 0.012) + MAY() * 0.95);
    }
  }
  // Nobody plays: he looks after himself.
  function think() {
    if (me.mode !== "run" || me.y > 0) return;
    things.some(function (one) {
      var d = one.x - me.x;
      if (one.gone || d < 0) return false;
      if (!one.at) one.at = between(0.27, 0.33);
      if (d < me.speed * one.at) { me.hold = MAY() < 0.5; jump(); }
      return true;
    });
  }

  // ---- Playing. --------------------------------------------------------------------------------------------------------------------

  var card = stage.querySelector("[data-lift]"), panel = document.createElement("div"), idle = 0, told = -1, ran = 0;
  function board() {
    panel.hidden = !playing;
    [].forEach.call(panel.querySelectorAll("i"), function (star, i) { star.classList.toggle("on", i < stars); });
  }
  function tell(n) { if (n !== told) { told = n; panel.lastChild.textContent = n + (n === 1 ? " block" : " blocks"); } }
  function blocks() { ran = Math.max(ran, Math.floor((me.x - from) / 16)); return ran; }     // in the 0 he also runs back
  function press() {
    idle = 0;
    if (caught) { if (caught > 1.3) again(); return; }
    if (!playing) { playing = true; since = 0; from = me.x; ran = 0; stars = 1; board(); }
    me.hold = true;
    if (!jump()) me.wish = clock;
  }
  function release() { if (me) me.hold = false; }
  function again() {
    card.hidden = true;
    playing = true; since = 0; stars = 1;
    things = []; piece = null;
    begin(cam - 14, 0);
    from = me.x; ran = 0; nextThing = cam + view * 1.5; nextPiece = me.x + base * 14;
    board();
  }
  function lift() {
    caught = 0.01; me.mode = "held"; me.up = 0; rounds++;
    tell(blocks());
    if (ran > best) { best = ran; keep(); }
    card.querySelector("[data-ran]").textContent = ran + (ran === 1 ? " block" : " blocks") + (rounds > 1 || best > ran ? ", and " + best + " is your best." : " on foot.");
    noise("caught");
  }
  // The dog sits, the car stops in front of him, and drives off with one more.
  function held(gone) {
    var was = caught;
    caught += gone; idle += gone;
    if (me.y > 0) me.y = Math.max(0, me.y - 120 * gone);
    me.x += Math.max(0, 60 - caught * 200) * gone;
    if (was < 1 && caught >= 1) card.hidden = false;
    if (was < 2.6 && caught >= 2.6) { me.away = true; noise("door"); }
    if (idle > 14) { again(); playing = false; stars = 4 + rounds % 2; nextPiece = me.x + view * 1.3; nextThing = 1e9; board(); }
  }
  // The best distance stays on this device, in the drawer where the rest of the site keeps such things.
  function drawer() { try { return JSON.parse(localStorage.getItem("krp-city")) || {}; } catch (e) { return {}; } }
  function keep() { try { var all = drawer(); all.notes = Object.assign({}, all.notes, { ran: best }); localStorage.setItem("krp-city", JSON.stringify(all)); } catch (e) { /* then it is forgotten */ } }
  best = Number((drawer().notes || {}).ran) || 0;

  // ---- Drawing. ---------------------------------------------------------------------------------------------------------------------

  function put(name, x, y, turn, about) {
    var t = AT[name], z = k / t[6], sx = (x - cam) * k, sy = ground - y * k;
    if (sx + t[2] * z < -20 || sx - t[2] * z > wide + 20) return;
    if (!turn) { pen.drawImage(sheet, t[0] * part, t[1] * part, t[2] * part, t[3] * part, sx - t[4] * z, sy - t[5] * z, t[2] * z, t[3] * z); return; }
    var mid = (about || 0) * k;
    pen.save(); pen.translate(sx, sy - mid); pen.rotate(turn);
    pen.drawImage(sheet, t[0] * part, t[1] * part, t[2] * part, t[3] * part, -t[4] * z, mid - t[5] * z, t[2] * z, t[3] * z);
    pen.restore();
  }
  function box(colour, x, y, w, h) { pen.fillStyle = colour; pen.fillRect(x, y, w, h); }
  function shade(x, half, y) {
    pen.fillStyle = "rgba(10,6,20,.42)"; pen.beginPath();
    pen.ellipse((x - cam) * k, ground - (y || 0) * k + k * 0.6, half * k, half * 0.2 * k, 0, 0, 6.3); pen.fill();
  }
  function number(one, light, x0, x1, y0) {           // or only a part of it: columns x0 to x1, from y0 up
    if (one.gone) return;
    var s = signs[one.sign], pic = s.light[light], w = pic.width / ratio, h = pic.height / ratio, sx = (one.x - cam) * k - s.edge + Math.sin(clock * 60) * (one.hit || 0) * k, sy = ground - 5 * k + s.edge - h;
    if (sx > wide || sx + w < 0) return;
    if (x0 === undefined) { pen.drawImage(pic, sx, sy, w, h); return; }
    var a = x0 ? x0 * STEP * k + s.edge : 0, b = x1 * STEP * k + s.edge, c = h - s.edge - y0 * RISE * k;
    pen.drawImage(pic, a * ratio, 0, (b - a) * ratio, c * ratio, sx + a, sy, b - a, c);
  }
  function paint() {
    var land = ground - 10 * k, light = Math.floor(clock * 3) % 3, blue = Math.floor(clock * 2.3) % 2, p = piece;
    var sx = shake ? Math.sin(clock * 71) * shake * 1.3 * k : 0, sy = shake ? Math.cos(clock * 57) * shake * 0.9 * k : 0;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.drawImage(sky, 0, 0);
    pen.setTransform(ratio, 0, 0, ratio, sx * ratio, sy * ratio);
    rows.forEach(function (row) {
      var w = 300 * k, x = -((cam * row.slow * k) % w);
      if (x > 0) x -= w;
      for (; x < wide; x += w) pen.drawImage(row.tile, x, land - 108 * k);
    });
    var size = tall ? 0.8 : 0.66;
    homes.forEach(function (one) {
      var t = AT["house" + one.kind], z = k / t[6] * size, x = (one.x - cam * 0.5) * k;
      pen.drawImage(sheet, t[0] * part, t[1] * part, t[2] * part, t[3] * part, x - t[4] * z, land - t[5] * z + 2, t[2] * z, t[3] * z);
    });
    // Pavement, kerb, road.
    box("#6f5886", -20, land, wide + 40, 7 * k); box("#5b4672", -20, land + 4.4 * k, wide + 40, 1.4 * k); box(INK, -20, land - 0.6 * k, wide + 40, 0.9 * k); box(INK, -20, land + 5.8 * k, wide + 40, 1.1 * k);
    box("#3d2e50", -20, land + 6.9 * k, wide + 40, high); box("#33264a", -20, ground + 6 * k, wide + 40, high); box("#291e3c", -20, ground + 17 * k, wide + 40, high);
    for (var d = Math.floor(cam / 34) * 34; d < cam + view; d += 34) box("#e9c083", (d - cam) * k, ground + 11 * k, 17 * k, 1.7 * k);
    var slab = Math.floor(cam / 20) * 20;
    for (; slab < cam + view; slab += 20) box("#5b4672", (slab - cam) * k, land + 0.3 * k, 0.7 * k, 4.4 * k);

    posts.forEach(function (one) {
      if (one.pic === "lamp") { pen.fillStyle = "rgba(255,226,150,.11)"; pen.beginPath(); var x = (one.x + 13.5 - cam) * k, t = ground - 62 * k; pen.moveTo(x - 4 * k, t); pen.lineTo(x + 4 * k, t); pen.lineTo(x + 22 * k, ground + 3 * k); pen.lineTo(x - 22 * k, ground + 3 * k); pen.fill(); }
      put(one.pic, one.x, 7);
    });
    if (p) p.all.forEach(function (one) { if (!one.gone) { shade(one.x + signs[one.sign].wide / 2, signs[one.sign].wide * 0.56, 4); number(one, light); } });

    if (copter) {
      // The beam ends in a light spot on the street.
      var hx = (copter.x + 8 - cam) * k, hy = Math.max(ground - 150 * k, high * (tall ? 0.36 : 0.13)) + Math.sin(clock * 1.7) * 2 * k, bx = (beam - cam) * k;
      copter.high = (ground - hy) / k;
      pen.fillStyle = "rgba(255,247,214,.15)"; pen.beginPath(); pen.moveTo(hx - 2 * k, hy + 12 * k); pen.lineTo(hx + 3 * k, hy + 12 * k); pen.lineTo(bx + 25 * k, ground + k); pen.lineTo(bx - 25 * k, ground + k); pen.fill();
      pen.fillStyle = "rgba(255,247,214,.26)"; pen.beginPath(); pen.ellipse(bx, ground + k, 25 * k, 5 * k, 0, 0, 6.3); pen.fill();
    }
    things.forEach(function (one) { if (!one.gone) { shade(one.x, OB[one.kind][0] * 1.15, 0); put(one.kind, one.x, 0); } });
    paper.forEach(function (one) { if (one.y <= 0) put(one.pic, one.x, -3); });
    function lies(one) { put(one.pic, one.x, one.y - 4 + (one.lane || 0), one.a || 0.001, one.mid); }
    loose.forEach(function (one) { if (one.lane > -2 && one.y < 3) lies(one); });

    after.forEach(function (one) { if (one.kind !== "car") officer(one); });
    man(p, light);
    after.forEach(function (one) { if (one.kind === "car") cruiser(one, blue); });
    dust.forEach(function (one) { pen.globalAlpha = 0.6 * (1 - one.t / 0.45); box("#b9a3cc", (one.x - one.s / 2 - cam) * k, ground - (one.y + one.s) * k, one.s * k, one.s * k); });
    pen.globalAlpha = 1;
    loose.forEach(function (one) { if (!(one.lane > -2 && one.y < 3)) lies(one); });
    paper.forEach(function (one) { if (one.y > 0) put(one.pic, one.x, one.y, one.a || 0.001, 3); });
    if (copter) put("h" + Math.floor(clock * 24) % 3, copter.x, copter.high, Math.sin(clock * 1.1) * 0.05);
  }
  function officer(one) {
    var y = one.y + one.lane, going = one.pace > 14;
    if (one.x < cam - 50) return;
    shade(one.x, one.kind === "dog" ? 13 : 10, one.lane);
    if (one.down) put("cb", one.x, y);
    else if (one.kind === "dog") put(going ? "d" + Math.floor(one.run / 9) % 6 : "ds", one.x, y);
    else if (one.kind === "golem") put("g" + Math.floor(one.run / 17) % 4, one.x, y);
    else put(going ? "c" + Math.floor(one.run / 7.6) % 8 : "cs", one.x, y);
  }
  function cruiser(one, blue) {
    if (one.x < cam - 60 || one.x > cam + view + 60) return;
    pen.globalAlpha = 0.2; pen.fillStyle = blue ? "#2f6bff" : "#ff2f3a"; pen.beginPath(); pen.ellipse((one.x - cam) * k, ground + 8 * k, 62 * k, 9 * k, 0, 0, 6.3); pen.fill(); pen.globalAlpha = 1;
    shade(one.x, 36, one.lane);
    put("p" + blue, one.x, one.lane + Math.abs(Math.sin(one.run / 9)) * 0.5, -(one.jolt || 0) * 0.13 || 0.001);
  }
  function man(p, light) {
    if (me.away) return;
    var pic, y = me.y;
    if (me.mode === "loop") { put("r" + Math.floor(me.run / 7) % 8, me.x, y, Math.atan2(-Math.cos(me.turn) * 26.5, -Math.sin(me.turn) * 21.5) || 0.001, 0); return; }
    shade(me.x, Math.max(5, 11 - y * 0.12), 0);
    if (me.mode === "held") pic = "ru";
    else if (me.mode === "slide") pic = "rs";
    else if (me.mode === "trip") pic = me.since < 0.25 ? "rt0" : "rt1";
    else if (y > 0) pic = me.up > -30 ? "ra0" : "ra1";
    else pic = "r" + Math.floor(me.run / 7) % 8;
    put(pic, me.x, y);
    // What he goes behind: the bar of the 4, and the left side of the 0.
    if (p && me.mode === "slide") number(p.first, light, 0, 8, 3);
    if (p && !p.did.loop && me.x > p.ring.x - 30) number(p.ring, light, 0, 2, 2);
  }

  // ---- Sound: the city's own (City.sound). While the chase plays itself nobody hears it; it begins with whoever takes over. ---------------

  var HEARD = { jump: ["door", 0.35], slide: ["skid", 0.7, 0.5], hit: ["punch", 0.9], crash: ["crash", 1], star: ["star", 1], caught: ["chirp", 1], door: ["door", 1] }, wailAt = 0;
  function noise(name) {
    var one = HEARD[name];
    if (window.City && one && (playing || caught)) window.City.sound(one[0], { loud: one[1], long: one[2] });
  }
  // The more stars, the more often and the nearer.
  function wail() {
    if (!window.City || !playing || caught || clock < wailAt) return;
    window.City.sound("siren", { loud: 0.1 + stars * 0.1 });
    wailAt = clock + 2.2 + (5 - stars) * 0.9;
  }

  // ---- The clock. ---------------------------------------------------------------------------------------------------------------------------

  var last = 0, seen = true, going = false, slow = 0, count = 0;
  function frame(now) {
    if (!seen || document.hidden) { going = false; return; }
    var gone = Math.min(0.05, (now - last) / 1000), real = now - last;
    last = now;
    size();
    if (stop > 0) stop -= gone;
    else for (var left = gone; left > 0.0005; left -= 0.0125) step(Math.min(left, 0.0125));
    paint();
    if (playing && !caught) tell(blocks());
    // A device that can't keep up gets fewer pixels, not fewer pictures.
    if (real < 200) { slow = slow * 0.97 + real * 0.03; if (++count > 90 && slow > 21 && ratio > 1) { ratio = Math.max(1, ratio * 0.72); count = 0; slow = 0; } }
    City.frame(frame);
  }
  function wake() { if (!going && me) { going = true; last = performance.now(); City.frame(frame); } }

  function ready() {
    ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.setAttribute("aria-hidden", "true");
    size(); start();
    for (var i = 0; i < 30; i++) step(0.0125);
    paint();
    stage.insertBefore(canvas, stage.querySelector(".lost-say"));
    stage.classList.add("on");
    panel.className = "run"; panel.setAttribute("aria-hidden", "true"); panel.hidden = true;
    panel.innerHTML = '<span class="stars"><i></i><i></i><i></i><i></i><i></i></span><b></b>';
    stage.append(panel);

    stage.addEventListener("pointerdown", function (e) { if (e.button === 0 && !e.target.closest("a, button")) press(); });
    // Whoever still taps for a jump when the card comes up doesn't want to leave.
    card.addEventListener("click", function (e) { if (caught < 1.7) e.preventDefault(); });
    ["pointerup", "pointercancel"].forEach(function (what) { window.addEventListener(what, release); });
    window.addEventListener("keydown", function (e) {
      if ([" ", "ArrowUp", "w", "W"].indexOf(e.key) < 0 || e.ctrlKey || e.metaKey || e.altKey || window.scrollY > 60 || e.target.closest("button")) return;
      e.preventDefault();
      if (!e.repeat) press();
    });
    window.addEventListener("keyup", release);
    document.addEventListener("visibilitychange", function () { me.safe = clock + 1.2; wake(); });       // whoever comes back needs a moment
    if ("IntersectionObserver" in window) new IntersectionObserver(function (all) { seen = all[all.length - 1].isIntersecting; wake(); }).observe(canvas);
    wake();
  }
  // For the tests: what is in his way, in seconds, and how it stands.
  window.KrpChase = { look: function () {
    var next = things.filter(function (one) { return !one.gone && one.x > me.x - 4; })[0];
    return { playing: playing, caught: caught, blocks: blocks(), best: best, stars: stars, since: since, mode: me.mode, y: me.y, next: next ? (next.x - me.x) / base : null, numbers: !!piece, ratio: ratio, ms: slow };
  } };
  function fetchSheet() {
    part = zoom(stage.clientWidth, stage.clientHeight) * Math.min(2, window.devicePixelRatio || 1) > 5 ? 1 : 0.6;
    sheet.onload = ready;
    sheet.src = "img/" + (part === 1 ? "chase" : "chase-small") + ".webp";
  }
  // The words and the still come first.
  if (document.readyState === "complete") fetchSheet(); else window.addEventListener("load", fetchSheet);
})();
