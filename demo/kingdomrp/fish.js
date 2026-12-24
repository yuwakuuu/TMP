// The pier: hold to swing back and let go to cast, wait for the bite, then reel against the pull. Ten seconds and a fish.
// The fish of the quays, their weights and what they are worth are those of the game (docs/FISHING.md of the server).
(function () {
  "use strict";
  var City = window.City, pier = document.querySelector(".pier");
  if (!City || !pier) return;

  // name, how often, from and to kg, dollars a kg, how hard it pulls, its colour (none: as drawn)
  var KINDS = [
    ["Herring", 30, 0.1, 0.6, 99, 0.7, "#8fb0c8"], ["Mackerel", 28, 0.3, 1.6, 40, 1, "#2f9a78"], ["Plaice", 14, 0.5, 4, 45, 0.9, "#a9713c"],
    ["Harbour Mullet", 14, 0.8, 5, 33, 0.95, "#8a93a6"], ["Sea Bream", 9, 1, 6, 65, 1.1, "#e0586a"], ["Bluefish", 5, 3, 14, 66, 1.3, "#3a6fd0"]
  ];
  var OLD = ["Old Gilbuck", 0, 18, 32, 72, 1.35, ""], PHASES = ["He goes down to count his money.", "He runs for the open sea. Rich people do.", "He offers you half. Pull."];

  function el(tag, name, into, text) {
    var e = document.createElement(tag);
    if (name) e.className = name;
    if (text) e.textContent = text;
    if (into) into.appendChild(e);
    return e;
  }
  var sheet = el("canvas", "", pier), g = sheet.getContext("2d"), best = el("p", "pier-best", pier), plate = el("div", "pier-catch", pier), what = el("b", "", plate), worth = el("span", "", plate), big = el("canvas", "pier-fish", pier);
  var hand = el("div", "pier-hand", pier), says = el("p", "pier-says", hand, "Hold, and let go."), bar = el("div", "pier-pull", hand), key = el("button", "key key-hot pier-key", hand, "Cast");
  key.type = "button"; key.setAttribute("data-quiet", "");
  says.setAttribute("role", "status");
  [sheet, big, bar].forEach(function (n) { n.setAttribute("aria-hidden", "true"); });
  big.width = 360; big.height = 300;
  var fish = new Image(); fish.src = "img/item-fish.webp";
  var kept = City.notes.fish = Object.assign({ n: 0, trail: 0, kg: 0 }, City.notes.fish);
  function tally() { best.textContent = kept.n ? kept.n + " landed, best " + kilo(kept.kg) : ""; }
  function kilo(n) { return n.toFixed(n < 10 ? 2 : 1) + " kg"; }
  tally();

  // One drawing of a fish, in the colour of its kind.
  function paint(to, colour) {
    var c = to.getContext("2d");
    c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, 360, 300); c.drawImage(fish, 0, 0, 360, 300);
    if (!colour) return;
    c.globalCompositeOperation = "color"; c.fillStyle = colour; c.fillRect(0, 0, 360, 300);
    c.globalCompositeOperation = "destination-in"; c.drawImage(fish, 0, 0, 360, 300);
  }

  // ---- The state of things. ------------------------------------------------------------------------------------------------

  var W = 0, H = 0, sky = 0, size = 1, mode = "idle", since = 0, on = false, seen = false;
  var back = 0, whip = 0, reach = 0.7, pull = 0, bend = 0, wind = 0, far = 1, side = 0, aim = 0, runs = 0, next = 0, slack = 0, one = null, phase = 0, dip = 0, bite = 0, reel = null, air = null, drops = [], rings = [];
  function say(text) { if (says.textContent !== text) says.textContent = text; }
  function label(text, cold) { if (key.textContent !== text) key.textContent = text; key.classList.toggle("cold", !!cold); }
  function to(next, text, word, cold) { mode = next; since = 0; pier.classList.toggle("fights", next === "fight"); say(text); label(word, cold); }

  function measure() {
    var dots = Math.min(window.devicePixelRatio || 1, 2);
    W = pier.clientWidth; H = pier.clientHeight; sky = parseFloat(getComputedStyle(pier).backgroundSize.split(" ")[1]) || H * 0.5;
    if (W > 1400) dots = Math.min(dots, 1.5);
    sheet.width = Math.round(W * dots); sheet.height = Math.round(H * dots);
    g.setTransform(dots, 0, 0, dots, 0, 0);
    size = Math.max(0.62, Math.min(1.15, W / 1300));
    draw(0);
  }
  function floatAt() { var p = 0.1 + 0.5 * (1 - far); return { x: W * (0.44 + side * 0.17 - (1 - far) * 0.02), y: sky + (H - sky) * p, s: size * (0.62 + 0.75 * (1 - far)) }; }
  function tipAt() {
    var a = -2 + back * 0.75 - whip * 0.5, small = W < 700, long = small ? W * 0.82 : H * 0.82, x = W * (small ? 1.01 : 0.9), y = H + (small ? -72 : 30), f = floatAt();
    var t = { bx: x, by: y, cx: x + Math.cos(a) * long * 0.62, cy: y + Math.sin(a) * long * 0.62, x: x + Math.cos(a) * long, y: y + Math.sin(a) * long };
    if (mode !== "idle" && mode !== "swing") { var k = bend * 0.34; t.x += (f.x - t.x) * k; t.y += (f.y - t.y) * k; }
    return t;
  }

  // ---- What one sees. --------------------------------------------------------------------------------------------------------

  var tones = ["#2fb8b0", "#0d6a73", "#2fb8b0", "#0d6a73", "#ffd9a0"];
  function water(t) {
    var deep = H - sky, step = Math.floor(t * 9) / 9;
    for (var r = 0; r < 11; r++) {
      var k = (r + 0.6) / 11, y = sky + 6 + deep * Math.pow(k, 1.45), long = (26 + 120 * k) * size, gap = long * 2.7, h = Math.max(2, Math.round((1 + 7 * k) * size)), run = step * (7 + 26 * k) * (r % 2 ? 1 : -1) + r * 61;
      g.fillStyle = tones[r % 5];
      for (var x = (run % gap + gap) % gap - gap; x < W; x += gap) { g.fillRect(Math.round(x), Math.round(y), Math.round(long), h); if (r % 3 === 1) g.fillRect(Math.round(x + long * 0.6), Math.round(y + h), Math.round(long * 0.7), h); }
    }
  }
  function block(x, y, w, h, fill) { g.fillStyle = "#000"; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = fill; g.fillRect(x, y, w, h); }
  function splash(at, n) {
    rings.push({ x: at.x, y: at.y, s: at.s, t: 0 });
    if (City.calm) return;
    for (var i = 0; i < n; i++) drops.push({ x: at.x, y: at.y, vx: (Math.random() - 0.5) * 260 * at.s, vy: -(150 + Math.random() * 230) * at.s, s: (4 + Math.random() * 7) * at.s, to: at.y + 4 });
  }
  function rod(t) {
    var n = 15, pts = [], i;
    for (i = 0; i <= n; i++) { var k = i / n, q = 1 - k; pts.push([q * q * t.bx + 2 * q * k * t.cx + k * k * t.x, q * q * t.by + 2 * q * k * t.cy + k * k * t.y]); }
    function piece(i, more) {
      var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (15 - i * 0.82) * size + more, v = w - 0.82 * size;
      dx /= l; dy /= l;
      g.beginPath(); g.moveTo(a[0] - dy * w - dx * more, a[1] + dx * w - dy * more); g.lineTo(a[0] + dy * w - dx * more, a[1] - dx * w - dy * more);
      g.lineTo(b[0] + dy * v + dx * more, b[1] - dx * v + dy * more); g.lineTo(b[0] - dy * v + dx * more, b[1] + dx * v + dy * more); g.closePath(); g.fill();
    }
    g.fillStyle = "#000"; for (i = 0; i < n; i++) piece(i, 4);
    for (i = 0; i < n; i++) { g.fillStyle = i < 4 ? (i % 2 ? "#2b2833" : "#3a3746") : i % 4 === 0 ? "#ff9d2e" : i % 2 ? "#8a5a34" : "#6b4526"; piece(i, 0); }
    // The reel hangs below the grip and turns when one does.
    var at = pts[4], R = 30 * size, c = [at[0] - R * 0.95, at[1] + R * 0.55];
    [[R + 4, "#000"], [R, "#4a4657"], [R * 0.62, "#75717f"]].forEach(function (o) {
      g.beginPath(); for (i = 0; i < 8; i++) { var w = Math.PI / 8 + i * Math.PI / 4; g.lineTo(c[0] + Math.cos(w) * o[0], c[1] + Math.sin(w) * o[0]); } g.closePath(); g.fillStyle = o[1]; g.fill();
    });
    var hx = c[0] + Math.cos(wind) * R * 1.25, hy = c[1] + Math.sin(wind) * R * 1.25;
    g.lineCap = "square"; g.strokeStyle = "#000"; g.lineWidth = 13 * size; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(hx, hy); g.stroke();
    g.strokeStyle = "#c4c1cb"; g.lineWidth = 6 * size; g.stroke();
    var kn = 15 * size; block(hx - kn / 2, hy - kn / 2, kn, kn, "#d81f3a");
  }
  function draw(dt) {
    if (!W) return;
    g.clearRect(0, 0, W, H);
    // The water starts at the edge of the quay over there.
    water(performance.now() / 1000);
    var f = floatAt(), t = tipAt();
    rings = rings.filter(function (r) { r.t += dt; if (r.t > 0.9) return false; g.strokeStyle = "#fff0c4"; g.globalAlpha = 1 - r.t / 0.9; g.lineWidth = 4 * r.s; g.beginPath(); g.ellipse(r.x, r.y, (14 + r.t * 90) * r.s, (5 + r.t * 30) * r.s, 0, 0, 7); g.stroke(); g.globalAlpha = 1; return true; });
    var lure = { x: f.x, y: f.y }, wet = mode === "wait" || mode === "bite" || mode === "fight";
    if (mode === "throw") { var k = Math.min(1, since / 0.62); lure = { x: t.x + (f.x - t.x) * k, y: t.y + (f.y - t.y) * k - Math.sin(k * Math.PI) * H * 0.16 }; }
    if (mode === "fight" && !air) {   // its shadow, and the way it goes
      g.fillStyle = "rgba(2,38,46,.72)"; g.beginPath(); g.ellipse(f.x + side * 6, f.y + 15 * f.s, 48 * f.s * (one[2] > 10 ? 1.7 : 1), 13 * f.s * (one[2] > 10 ? 1.5 : 1), (aim - side) * 0.5, 0, 7); g.fill();
    }
    if (air) {
      var a = air.t / 0.85, s = f.s * (one[2] > 10 ? 0.62 : 0.4), dir = air.dir;
      lure = { x: f.x, y: f.y - Math.sin(a * Math.PI) * 150 * f.s };
      g.save(); g.translate(lure.x, lure.y); g.scale(dir, 1); g.rotate((a - 0.5) * 2); g.drawImage(big, -180 * s, -150 * s, 360 * s, 300 * s); g.restore();
    } else if (wet) {
      var b = 13 * f.s, sunk = mode === "wait" ? dip : mode === "bite" ? 1 : 0.55, y = f.y - 2 * b + sunk * 2.1 * b + Math.sin(performance.now() / 330) * 2;
      g.save(); g.beginPath(); g.rect(0, 0, W, f.y + 3); g.clip();
      block(f.x - b / 2, y, b, b, "#d81f3a"); block(f.x - b / 2, y + b, b, b, "#f4f2f8"); g.restore();
      g.fillStyle = "#fff0c4"; g.fillRect(f.x - b * 1.3, f.y + 2, b * 2.6, 3); lure.y = y;
    } else if (mode === "throw") block(lure.x - 6, lure.y - 6, 12, 12, "#d81f3a");
    // The line: loose it hangs, tight it is straight and turns red.
    if (mode === "throw" || wet) {
      var hang = mode === "fight" ? Math.max(0, 1 - pull * 1.8) * 70 : mode === "throw" ? 10 : 46;
      g.strokeStyle = mode === "fight" && pull > 0.76 ? "#ff3b4e" : "#0b0a0d"; g.lineWidth = mode === "fight" && pull > 0.76 ? 3 : 2;
      g.beginPath(); g.moveTo(t.x, t.y); g.quadraticCurveTo((t.x + lure.x) / 2, (t.y + lure.y) / 2 + hang * size, lure.x, lure.y); g.stroke();
    } else { g.strokeStyle = "#0b0a0d"; g.lineWidth = 2; g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(t.x + 2, t.y + 60 * size); g.stroke(); block(t.x - 5, t.y + 60 * size, 13 * size, 13 * size, "#d81f3a"); }
    drops = drops.filter(function (d) { d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > d.to) return false; g.fillStyle = "#fff0c4"; g.fillRect(d.x, d.y, d.s, d.s); return true; });
    rod(t);
  }

  // ---- What happens. ---------------------------------------------------------------------------------------------------------

  function leap() { if (City.calm) { splash(floatAt(), 0); City.sound("splash"); return; } air = { t: 0, dir: aim > side ? 1 : -1 }; splash(floatAt(), 9); City.sound("splash"); }
  function quiet() { if (reel) { reel.stop(); reel = null; } }
  function gone(text) { quiet(); air = null; runs = 0; to("idle", text, "Cast again"); bend = 0; back = 0.12; }
  function hook() {
    var legend = kept.trail >= 4, k = 0, pick = Math.random() * 100 * (1.15 - reach * 0.35);
    // The further one casts, the rarer they get: the list is read from its end.
    for (k = KINDS.length - 1; k > 0 && (pick -= KINDS[k][1]) > 0; k--) { /* next */ }
    one = legend ? OLD : KINDS[k];
    paint(big, one[6]);
    pull = 0.3; slack = 0; phase = 0; runs = 0; next = legend ? 0.9 : 0.9 + Math.random() * 0.7; aim = Math.random() > 0.5 ? 1 : -1;
    to("fight", legend ? PHASES[0] : "Got one. Reel.", "Reel");
    leap();
  }
  function land() {
    quiet(); air = null;
    var kg = one[2] + (one[3] - one[2]) * Math.pow(Math.random(), 1.5), pays = Math.max(5, Math.round(kg * one[4] * 0.525));
    what.textContent = one[0]; worth.textContent = one === OLD ? kilo(kg) + ". The purse is worth nothing. He is not. Marla pays " + City.dollars(pays) + "." : kilo(kg) + ". Marla pays " + City.dollars(pays) + ".";
    kept.n++; kept.trail = one === OLD ? 0 : kept.trail + 1;
    if (kg > kept.kg) kept.kg = Math.round(kg * 100) / 100;
    tally();
    pier.classList.add("landed");
    City.sound("splash"); setTimeout(function () { City.sound("slam"); City.earn(pays, "Marla"); }, City.calm ? 0 : 190);
    to("idle", kept.trail === 4 ? "Something large was watching." : "Honest work.", "Cast again");
    bend = 0; back = 0.2; far = 1;
  }

  City.held(key, function () {
    on = true;
    if (mode === "idle") { pier.classList.remove("landed"); one = null; to("swing", "Further back.", "Let go"); back = 0; reach = 0; wake(); }
    else if (mode === "wait") { gone("You pulled. Nothing had bitten."); City.sound("splash"); splash(floatAt(), 4); }
    else if (mode === "bite") hook();
  }, function () {
    on = false;
    if (mode !== "swing") return;
    reach = Math.max(0.25, reach); far = 0.35 + reach * 0.65; side = (Math.random() - 0.5) * 0.7; aim = side; whip = 1; back = 0;
    to("throw", "", "Wait", true); City.sound("spray", { rate: 0.6, loud: 0.7, long: 0.3 });
  }, function () { return mode !== "idle"; });

  function step(dt) {
    since += dt;
    whip *= Math.exp(-dt * 5);
    if (mode !== "swing") back *= Math.exp(-dt * 7);
    bend += ((mode === "fight" ? 0.18 + pull * 0.82 : mode === "bite" ? 0.35 : 0) - bend) * (1 - Math.exp(-dt * 12));
    if (mode === "swing") { reach = Math.min(1, since / 0.85); back = Math.sin(reach * Math.PI / 2); if (reach === 1) say("Now let go."); }
    if (mode === "throw" && since > 0.62) { City.sound("splash"); splash(floatAt(), 5); bite = 1.3 + Math.random() * 2.1; to("wait", "Wait for it.", "Wait", true); }
    if (mode === "wait") {
      // It has a look first: the float twitches.
      var left = bite - since, was = dip;
      dip = left < 0.95 && left > 0.72 || left < 0.45 && left > 0.3 ? 0.4 : 0;
      if (dip && !was) { rings.push(Object.assign(floatAt(), { t: 0.4 })); City.sound("splash", { rate: 1.6, loud: 0.25 }); }
      if (left <= 0) { dip = 0; to("bite", "Now.", "Pull"); City.sound("splash"); splash(floatAt(), 6); }
    }
    if (mode === "bite" && since > 1.15) gone("It ate the worm and left.");
    if (mode === "fight") fight(dt);
  }
  function fight(dt) {
    var hard = one[5], running = runs > 0;
    if (air) { air.t += dt; if (air.t >= 0.85) { air = null; splash(floatAt(), 8); City.sound("splash"); } }
    if (running) { runs -= dt; if (runs <= 0) { next = 0.95 + Math.random() * 0.9 / hard; aim = -aim * (0.5 + Math.random() * 0.5); } }
    else { next -= dt; if (next <= 0 && far > 0.12) { runs = 0.75 + Math.random() * 0.35 * hard; aim = (aim > 0 ? -1 : 1) * (0.7 + Math.random() * 0.3); running = true; if (Math.random() < 0.55) leap(); else splash(floatAt(), 4); } }
    side += (aim - side) * (1 - Math.exp(-dt * (running ? 2.6 : 0.8)));
    if (on) { pull += (running ? 1.15 * hard : 0.24 * hard) * dt; far -= (running ? 0.03 : 0.27 / (0.7 + 0.3 * hard)) * dt; wind += dt * (running ? 3 : 11); }
    else { pull += ((running ? 0.34 : 0.04) - pull) * (1 - Math.exp(-dt * 4.2)); if (running) far = Math.min(1, far + 0.13 * hard * dt); }
    slack = !on && !running && pull < 0.1 ? slack + dt : 0;
    var part = far > 0.66 ? 0 : far > 0.33 ? 1 : 2;
    if (one === OLD && part > phase) { phase = part; next = 0; if (part === 1) runs = 1.2; }
    if (on && !reel) reel = City.sound("reel", { hold: true });
    if (!on) quiet();
    if (reel) reel.rate(running ? 0.5 : 1.1 + pull);
    var k = Math.min(20, Math.ceil(pull * 20)) / 20;
    bar.style.setProperty("--k", k); bar.classList.toggle("high", k > 0.5); bar.classList.toggle("last", k > 0.76);
    label(running ? "Let it run" : "Reel", running);
    say(running ? (one === OLD ? PHASES[phase] : "It runs. Let go.") : pull > 0.76 ? "The line!" : one === OLD ? PHASES[phase] : on ? "Coming." : "Hold to reel.");
    if (pull >= 1) { City.sound("punch"); splash(floatAt(), 6); return gone("The line broke. It keeps the hook."); }
    if (slack > 2.2) return gone("Too gentle. It said goodbye.");
    if (far <= 0) land();
  }

  // Sixty pictures a second while one fishes, nine while nobody does (the water), none when nobody looks.
  var awake = false, last = 0, nap = 0;
  function wake() { clearTimeout(nap); if (!awake && seen) { awake = true; last = 0; City.frame(tick); } }
  function tick(t) {
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t; awake = false;
    step(dt); draw(dt);
    if (!seen) { quiet(); if (mode !== "idle") gone("The pier is free."); return; }
    if (mode !== "idle" || drops.length || rings.length || back > 0.01 || whip > 0.01 || bend > 0.01) { awake = true; City.frame(tick); }
    else if (!City.calm) nap = setTimeout(wake, 111);
  }
  new IntersectionObserver(function (all) { seen = all[all.length - 1].isIntersecting; if (seen) { if (!W) measure(); wake(); } else clearTimeout(nap); }).observe(pier);
  var again = 0;
  window.addEventListener("resize", function () { clearTimeout(again); again = setTimeout(function () { if (pier.clientWidth !== W || pier.clientHeight !== H) { measure(); wake(); } }, 120); });
})();
