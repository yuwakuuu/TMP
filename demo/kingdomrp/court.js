// The court: a shot one can take before the game has the courts for it. Press and he goes up, press again and he lets go.
// City.load fetches this file and court.css when somebody comes near <section data-part="court">.
//
// The flight is reckoned, not filmed: gravity, a rim of four bars, a board, the ground, the fence. What a press decides is only how far off
// the ball leaves the hand. In the green it leaves exactly right, so it always goes in; how a miss ends, the rim decides, and now and then
// it lets one through. SPOTS and off() are what to turn if it should be easier or harder. README.md, "The court", tells how it was tuned.
(function () {
  "use strict";
  var City = window.City, home = document.querySelector('[data-part="court"]'), here = document.currentScript.src.replace(/[^/]*$/, "");
  if (!City || !home) return;

  // ---- The numbers. One unit is a block. The hoop stands over 0, 0; the court lies towards +z. ---------------------------------------------

  var G = 15, R = 0.24, RIM = 3.3, IN = 0.48, TUBE = 0.035, BOARD = -0.7, FAR = 11.5, BACK = -3.9, FRONT = 13;
  // Where one stands (degrees round the hoop, blocks from it), how long until the top of the jump, and half of the green, in seconds.
  var SPOTS = [[-60, 5.1, 0.70, 0.075], [-31, 5.9, 0.69, 0.066], [0, 6.7, 0.67, 0.058], [31, 7.4, 0.65, 0.051], [60, 8.1, 0.62, 0.045]];
  var LAPS = 5, FULL = 1.24, JUMP = 0.55;                                                // laps that get harder; the meter ends a quarter after the green
  function spot(n) {
    var one = SPOTS[n % 5], lap = Math.min(LAPS, Math.floor(n / 5)), a = one[0] * Math.PI / 180;
    return { x: Math.sin(a) * one[1], z: Math.cos(a) * one[1], a: a, far: one[1], top: one[2] - lap * 0.02, green: one[3] * (1 - lap * 0.11) };
  }

  function ballAt(x, y, z) { return { x: x, y: y, z: z, vx: 0, vy: 0, vz: 0, spin: 0, angle: 0, turn: 0, made: false, hits: 0, ground: 0, flat: 0 }; }

  // How far beside the middle of the hoop a release goes: along the way it flies, and across it. `late` in seconds from the top of the jump.
  function off(late, green, luck) {
    var x = Math.abs(late) - green;
    if (x <= 0) return { along: (luck() - 0.5) * 0.07, across: (luck() - 0.5) * 0.07, green: true };
    var along = Math.min(3.2, 0.36 + 3.6 * x);
    // To the side as well, never quite straight: a late one would else fall in off the board each time.
    return { along: late < 0 ? -along : along + 0.1, across: (luck() < 0.5 ? -1 : 1) * (0.14 + luck() * 0.14 + (0.8 + luck()) * x), green: false };
  }
  // Out of the hand so that it comes down over a point at the height of the rim.
  function send(b, late, green, luck) {
    var o = off(late, green, luck), far = Math.hypot(b.x, b.z) || 1, ux = -b.x / far, uz = -b.z / far;
    var tx = ux * o.along - uz * o.across, tz = uz * o.along + ux * o.across, dx = tx - b.x, dz = tz - b.z, d = Math.max(0.6, Math.hypot(dx, dz)), h = RIM - b.y;
    var lift = Math.tan((57 - far * 0.75) * Math.PI / 180), t = Math.sqrt(2 * (d * lift - h) / G);
    b.vx = dx / t; b.vz = dz / t; b.vy = d * lift / t; b.spin = -9; b.turn = Math.atan2(-dx, -dz);
    return o.green;
  }

  // One small step in time. `on` hears what it touched: rim, board, ground, fence, net.
  function bounce(b, nx, ny, nz, deep, give, grip, on, what) {
    b.x += nx * deep; b.y += ny * deep; b.z += nz * deep;
    var v = b.vx * nx + b.vy * ny + b.vz * nz;
    if (v >= 0) return;
    var tx = b.vx - v * nx, ty = b.vy - v * ny, tz = b.vz - v * nz;
    b.vx = tx * grip - v * give * nx; b.vy = ty * grip - v * give * ny; b.vz = tz * grip - v * give * nz;
    if (what !== "ground") b.spin *= -0.6;
    if (on && v < -0.5) on(what, -v);
  }
  function bar(b, ax, az, bx, bz, on) {
    var dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.z - az) * dz) / (dx * dx + dz * dz)));
    var x = b.x - ax - dx * k, y = b.y - RIM, z = b.z - az - dz * k, d = Math.hypot(x, y, z);
    if (d < R + TUBE && d > 1e-6) { b.hits++; bounce(b, x / d, y / d, z / d, R + TUBE - d, 0.52, 0.94, on, "rim"); }
  }
  function step(b, dt, on) {
    var was = b.y;
    b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.angle += b.spin * dt;
    if (Math.abs(b.y - RIM) < 0.4 && Math.abs(b.x) < 1 && b.z > -1.1 && b.z < 1) {
      bar(b, -IN, IN, IN, IN, on); bar(b, -IN, -IN, IN, -IN, on); bar(b, -IN, -IN, -IN, IN, on); bar(b, IN, -IN, IN, IN, on); bar(b, 0, -IN, 0, BOARD, on);
    }
    // the board: a flat box
    var px = Math.max(-0.95, Math.min(0.95, b.x)), py = Math.max(3.12, Math.min(4.42, b.y)), pz = Math.max(BOARD - 0.1, Math.min(BOARD, b.z));
    var x = b.x - px, y = b.y - py, z = b.z - pz, d = Math.hypot(x, y, z);
    if (d < R && d > 1e-6) { b.hits++; bounce(b, x / d, y / d, z / d, R - d, 0.6, 0.96, on, "board"); }
    // through the hoop, and the net takes hold of it
    if (!b.made && was >= RIM && b.y < RIM && b.vy < 0 && Math.abs(b.x) < IN && Math.abs(b.z) < IN) { b.made = true; if (on) on("net", -b.vy); }
    if (b.made && b.y > RIM - 1 && b.y < RIM) {
      var hold = Math.exp(-9 * dt), wide = 0.2;
      b.vx *= hold; b.vz *= hold; if (b.vy < -4.2) b.vy += (-4.2 - b.vy) * (1 - Math.exp(-14 * dt));
      if (Math.abs(b.x) > wide) { b.x += (Math.sign(b.x) * wide - b.x) * (1 - hold); } if (Math.abs(b.z) > wide) { b.z += (Math.sign(b.z) * wide - b.z) * (1 - hold); }
    }
    if (b.y < R) { var hard = -b.vy; b.ground++; b.flat = Math.min(1, hard / 9); bounce(b, 0, 1, 0, R - b.y, 0.7, 0.86, on, "ground"); b.spin = -Math.hypot(b.vx, b.vz) / R; b.turn = Math.atan2(-b.vx, -b.vz); if (Math.abs(b.vy) < 0.6) b.vy = 0; }
    if (b.x > FAR - R) bounce(b, -1, 0, 0, b.x - FAR + R, 0.35, 0.8, on, "fence"); else if (b.x < R - FAR) bounce(b, 1, 0, 0, R - FAR - b.x, 0.35, 0.8, on, "fence");
    if (b.z < BACK + R && b.y < 5) bounce(b, 0, 0, 1, BACK + R - b.z, 0.35, 0.8, on, "fence"); else if (b.z > FRONT) bounce(b, 0, 0, -1, b.z - FRONT, 0.35, 0.8, on, "fence");
    b.flat *= Math.exp(-13 * dt);
  }

  // For the tests, and for whoever wants to turn the numbers without a picture.
  window.Court = { spot: spot, ball: ballAt, send: send, step: step, FULL: FULL, now: function () { return { mode: mode, top: at.top, green: at.green, run: run }; } };

  // ---- The page. ---------------------------------------------------------------------------------------------------------------------------

  function el(tag, name, into, text) { var e = document.createElement(tag); if (name) e.className = name; if (text) e.textContent = text; if (into) into.appendChild(e); return e; }
  var stage = home.querySelector(".court-stage"), canvas = el("canvas", "", stage);
  var gl = canvas.getContext("webgl", { alpha: false, antialias: true, stencil: true, powerPreference: "high-performance" });
  if (!gl) { canvas.remove(); home.classList.add("court-still"); return; }
  home.classList.add("court-on");
  [].forEach.call(home.querySelectorAll("[data-court-on]"), function (e) { e.hidden = false; });
  var key = el("button", "court-key", stage), count = el("p", "court-count", stage), number = el("b", "", count), row = el("span", "", count), word = el("b", "court-word", stage), line = el("p", "sub court-line", stage);
  key.type = "button"; key.setAttribute("data-quiet", ""); key.setAttribute("aria-label", "Shoot. Press once to go up, press again to let go.");
  canvas.setAttribute("aria-hidden", "true"); word.setAttribute("aria-hidden", "true"); count.setAttribute("data-words", "none"); word.setAttribute("data-words", "none"); line.setAttribute("data-words", "quote");
  var kept = City.notes.court = Object.assign({ best: 0, shots: 0, made: 0 }, City.notes.court);
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function say(text) { if (line.textContent !== text) line.textContent = text; line.hidden = !text; }
  function tally(pop) {
    number.textContent = run || kept.best || ""; row.textContent = run ? "in a row" : kept.best ? "is your best" : "";
    count.classList.toggle("c-hot", run > 2); count.classList.toggle("c-fire", run > 4); count.classList.toggle("c-old", !run);
    if (pop && !City.calm && count.animate) number.animate([{ transform: "scale(1.7)" }, { transform: "scale(.94)", offset: 0.55 }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.8,.3,1)" });
  }

  // Dry, one at a time, and never the same twice running.
  var LINES = {
    air: ["Nothing but air.", "The fence had it covered.", "Somebody across the street says thanks.", "That one is still in the city. Somewhere."],
    rim: ["The rim says no.", "Close. It counts as a no.", "In and out, like a bank job.", "The rim remembers."],
    board: ["The board is for looking at.", "Loud. Not good, but loud.", "They heard that at the station."],
    lucky: ["The rim let you off.", "It counts. Nobody saw how.", "Take it."],
    asleep: ["You have to let go of it."]
  }, told = {};
  function draw(kind) { var all = LINES[kind], n = Math.floor(Math.random() * all.length); if (n === told[kind]) n = (n + 1) % all.length; told[kind] = n; return all[n]; }

  // ---- What is happening. ------------------------------------------------------------------------------------------------------------------

  // ready: ball in his hands, he bounces it. up: the meter runs. air: the ball is on its way. home: it comes back to him.
  var mode = "ready", now = 0, began = 0, let_go = 0, run = 0, nth = 0, at = spot(0), man = { x: at.x, z: at.z, a: at.a }, from = null, moved = 1, green = false, late = 0, over = 0, since = 0;
  var ball = ballAt(0, 1, 0), rest = 0, flash = 0, slow = 1, slowFor = 0, shake = 0, hurry = false, way = null, look = 0, sad = 0, glad = 0, played = false, best = kept.best, judged = false, asleep = false, trail = [], bits = [];

  function press(when) {
    if (!played) { played = true; home.classList.add("court-played"); }
    if (mode === "ready") {
      mode = "up"; began = when; word.className = "court-word"; judged = false; asleep = false; look = 0; sad = glad = 0; if (kept.shots) say("");
      wake();
    } else if (mode === "up") release((when - began) / 1000);
    else hurry = true;
  }
  function release(held) {
    var p = pose(held);
    mode = "air"; let_go = held; over = since = 0; hurry = false;
    ball = ballAt(p.ball[0], p.ball[1], p.ball[2]);
    late = held - at.top; green = send(ball, late, at.green, Math.random);
    kept.shots++; trail = []; hitBoard = false;
    City.sound("point", { rate: 0.8 });
    if (green) { flash = Math.max(flash, 0.35); City.sound("bell", { rate: Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(9, run)] / 12) * 0.62, loud: 0.3 }); }
    mark(green ? "Green" : asleep ? "Too late" : late < 0 ? (late < -0.22 ? "Way early" : "Early") : late > 0.2 ? "Way late" : "Late", green);
  }
  function mark(text, good) { word.textContent = text; word.className = "court-word c-on" + (good ? " c-good" : ""); }

  function touched(what, hard) {
    if (what === "ground") { if (hard > 1.2) City.sound("punch", { rate: 1.25, loud: Math.min(0.5, hard * 0.055) }); return; }
    if (what === "rim") { City.sound("lock", { rate: 0.72, loud: Math.min(0.9, 0.2 + hard * 0.09) }); shaken = Math.min(1, shaken + hard * 0.08); whip(hard * 0.25); }
    if (what === "board") { hitBoard = true; City.sound("stamp", { rate: 0.62, loud: Math.min(0.9, hard * 0.1) }); shaken = Math.min(1, shaken + hard * 0.1); }
    if (what === "fence") { City.sound("dice", { rate: 0.8, loud: Math.min(0.7, hard * 0.09) }); rattled = 1; }
    if (what === "net") made();
  }
  function made() {
    judged = true; run++; kept.made++; nth++;
    var record = run > kept.best;
    City.sound("air", { rate: 1.75, loud: 1 }); City.sound("boom", { rate: green ? 0.92 : 1.15, loud: green ? 0.55 + Math.min(0.35, run * 0.05) : 0.3 });
    flash = green ? 1 : 0.4; shake = green ? 0.6 + Math.min(1, run * 0.12) : 0.2;
    if (!City.calm && run > 2) { slow = 0.32; slowFor = 0.13; }
    if (run === 3) City.sound("gold", { loud: 0.5, after: 0.08 });
    if (run === 5 || run > 5 && run % 5 === 0) City.sound("crowd", { loud: 0.8, after: 0.1 });
    if (record) { kept.best = run; if (run > best && best > 2 && run === best + 1) City.sound("level", { loud: 0.7, after: 0.25 }); shirt(); }
    City.save(); tally(true); glad = 1;
    say(!green ? draw("lucky") : run === 1 && nth === 1 && kept.made < 3 ? "Good. It gets further from here." : run === 3 ? "It starts to glow." : run === 5 ? "Now it burns." : run === 5 * LAPS + 5 ? "They have started to watch." : "");
    City.read((green ? "Green. " : "In. ") + run + " in a row.");
    for (var i = 0, many = City.calm ? 0 : green ? 14 + Math.min(20, run * 2) : 0; i < many; i++) { var a = Math.random() * 6.28, s = 0.6 + Math.random() * 1.8; bits.push({ x: 0, y: RIM - 0.5, z: 0, vx: Math.cos(a) * s, vy: 0.5 + Math.random() * 1.5, vz: Math.sin(a) * s, for: 0.5 + Math.random() * 0.4, age: 0, size: 0.035 + Math.random() * 0.04, kind: 1 }); }
    walk();
  }
  function missed() {
    judged = true; sad = 1;
    var lost = run, kind = asleep ? "asleep" : ball.hits ? hitBoard ? "board" : "rim" : "air";
    say(lost > 2 ? lost + " in a row, and then that. " + City.dollars(lost * 50) + " for the show." : draw(kind));
    if (lost > 2) City.earn(lost * 50, "the court");
    City.read((asleep ? "Too late" : late < 0 ? "Too early" : "Too late") + ". Missed." + (lost ? " " + lost + " in a row until then." : ""));
    run = 0; best = kept.best; nth = 0; City.save(); tally();
    walk();
  }
  function walk() { from = { x: man.x, z: man.z, a: man.a }; at = spot(nth); moved = Math.hypot(at.x - man.x, at.z - man.z) < 0.05 ? 1 : 0; }

  var shaken = 0, rattled = 0, hitBoard = false;

  // The ball's way home: one long pass off the ground into his hands.
  function comeHome() {
    var p = [at.x + Math.sin(at.a) * -0.5, 1.15, at.z + Math.cos(at.a) * -0.5], d = Math.hypot(p[0] - ball.x, p[2] - ball.z), t = 0.42 + d * 0.045;
    way = { t: t, to: p }; mode = "home"; rest = 0;
    ball.vx = (p[0] - ball.x) / t; ball.vz = (p[2] - ball.z) / t; ball.vy = (p[1] - ball.y + G * t * t / 2) / t; ball.turn = Math.atan2(-ball.vx, -ball.vz); ball.spin = 6;
  }

  function tick(dt) {
    var fast = hurry && (mode === "home" || mode === "air" && judged) ? 1.9 : 1, t = dt * fast;
    if (slowFor > 0) { slowFor -= dt; t *= slow; }
    now += t;
    flash *= Math.exp(-5 * dt); shake *= Math.exp(-9 * dt); shaken *= Math.exp(-4 * dt); rattled *= Math.exp(-5 * dt);
    if (moved < 1) {
      moved = Math.min(1, moved + t / (City.calm ? 0.01 : 0.62));
      var k = moved * moved * (3 - 2 * moved), a = from.a + (at.a - from.a) * k, r0 = Math.hypot(from.x, from.z), r = r0 + (at.far - r0) * k;
      man.x = Math.sin(a) * r; man.z = Math.cos(a) * r; man.a = a;
    }
    if (mode === "air") {
      over += t;
      for (var left = t; left > 1e-5; left -= 1 / 240) step(ball, Math.min(left, 1 / 240), touched);
      if (!judged && (ball.ground || ball.y < RIM - 0.7 && ball.vy < 0 && !ball.made && over > 0.3 && (ball.hits || Math.hypot(ball.x, ball.z) < 2.4))) { missed(); }
      if (judged) since += t;
      // One bounce he may watch, then it is on its way back: nobody wants to wait for the next try.
      if (judged && (ball.ground && ball.vy >= 0 && (ball.made || since > 0.35) || since > 1)) comeHome();
    } else if (mode === "home") {
      rest += t;
      var s = Math.min(t, Math.max(0, way.t - rest + t));
      ball.vy -= G * s / 2; ball.x += ball.vx * s; ball.y += ball.vy * s; ball.z += ball.vz * s; ball.vy -= G * s / 2; ball.angle += ball.spin * s;
      if (rest >= way.t && moved === 1) { mode = "ready"; rest = 0; hurry = false; City.sound("press", { rate: 0.6, loud: 0.5 }); word.className = "court-word"; bouncing = -0.35; }
      else if (rest >= way.t) { ball.x = way.to[0]; ball.y = way.to[1]; ball.z = way.to[2]; ball.vy = ball.vx = ball.vz = 0; }
    } else if (mode === "ready") { rest += t; bouncing += t; }
    if (mode === "air" && run > 2 - (green ? 1 : 0)) { trail.push([ball.x, ball.y, ball.z]); if (trail.length > 16) trail.shift(); } else if (trail.length) trail.shift();
    burn(t); net(t);
  }
  var bouncing = 0;

  // ---- Where his limbs are. Sizes in blocks: a player is 1.8 high. -------------------------------------------------------------------------

  var U = 0.9375 / 16, HIP = 12 * U, NECK = 24 * U;
  function mix(a, b, k) { return a + (b - a) * k; }
  function ease(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }
  // held: seconds since he went up; null when he isn't.
  function pose(held) {
    var p = { up: 0, tall: 1, arms: [0.35, 0.2], legs: [0, 0], head: 0, lean: 0, spread: [0, 0], turn: 0, ball: null };
    var S = Math.sin(man.a), C = Math.cos(man.a);
    function place(right, up, ahead) { return [man.x + C * right - S * ahead, up + p.up, man.z - S * right - C * ahead]; }
    if (held !== null) {
      var bend = at.top * 0.3, k = (held - bend) / (at.top - bend), raise = ease(held / (at.top * 0.62));
      p.up = held > bend ? Math.max(0, JUMP * (1 - (k - 1) * (k - 1))) : 0;
      p.tall = held < bend ? 1 - 0.11 * Math.sin(Math.min(1, held / bend) * Math.PI * 0.8) : 1 + 0.06 * Math.max(0, 1 - Math.abs(k - 0.25) * 2.4);
      var arm = mix(0.75, 2.75, raise);
      p.arms = [arm, arm - 0.08]; p.spread = [-0.2, 0.26]; p.head = -0.1 - 0.18 * raise;
      p.legs = p.up > 0 ? [-0.12, 0.2 * Math.min(1, p.up * 3)] : [0, 0]; p.lean = held < bend ? 0.1 : -0.04;
      p.ball = place(0.05, (NECK - 0.1) * p.tall - Math.cos(arm) * 0.72, Math.sin(arm) * 0.72 + 0.12);
    }
    return p;
  }
  function body() {
    var p, t, k;
    if (mode === "up") return pose((clock - began) / 1000);
    if (mode === "air" || mode === "home") {
      // He comes down again and keeps the hand up until the ball has made up its mind.
      p = pose(null); t = let_go + over; var bend = at0.top * 0.3, q = (t - bend) / (at0.top - bend);
      if (mode === "air" && !judged || moved < 0.02) { p.up = let_go > bend ? Math.max(0, JUMP * (1 - (q - 1) * (q - 1))) : 0; }
      k = p.up > 0 ? 1 : Math.max(0, 1 - (over - 0.5) * 0.6);
      var held = judged ? 0 : 1; hand += ((held ? 2.8 : glad ? 2.95 : 0.12) - hand) * 0.18; other += ((p.up > 0 ? 2 : 0.2) - other) * 0.16;
      p.arms = [hand, other]; p.spread = [-0.12, 0.1]; p.head = judged && sad ? 0.55 : -0.25; p.legs = p.up > 0 ? [-0.1, 0.14] : [0, 0];
      if (judged && sad) p.lean = 0.12;
      // From the fifth on he knows, and turns round to the visitor before it is in.
      away += ((mode === "air" && green && run > 3 && !judged && over > 0.12 ? 1 : 0) - away) * 0.17;
      if (away > 0.01) { p.turn = -2.75 * away; p.arms = [mix(p.arms[0], 0.5, away), mix(p.arms[1], 0.5, away)]; p.spread = [mix(p.spread[0], 0.45, away), mix(p.spread[1], 0.45, away)]; p.head = mix(p.head, 0.12, away); }
    } else {
      p = pose(null); hand = 0.6; other = 0.2;
      // the bounce: down and up again on his right, the hand goes with it
      var beat = 0.62, b = bouncing < 0 ? 0 : (bouncing % beat) / beat, high = City.calm ? 1 : 1 - Math.sin(b * Math.PI), y = R + 0.72 * (City.calm || bouncing < 0 ? 1 : Math.pow(Math.abs(2 * b - 1), 1.4));
      p.arms = [mix(0.35, 0.85, high), 0.35]; p.spread = [0.1, 0.1]; p.lean = 0.13; p.head = -0.05; p.tall = 0.985 + 0.012 * high;
      var S = Math.sin(man.a), C = Math.cos(man.a), r = 0.47, f = 0.52;
      p.ball = [man.x + C * r - S * f, y, man.z - S * r - C * f]; p.flat = !City.calm && bouncing > 0 && Math.abs(b - 0.5) < 0.06 ? 0.5 : 0;
      if (bouncing < 0) { k = ease(-bouncing / 0.35); p.ball = [mix(p.ball[0], ball.x, k), mix(p.ball[1], ball.y, k), mix(p.ball[2], ball.z, k)]; p.arms = [mix(p.arms[0], 1.3, k), mix(0.35, 1.3, k)]; }
    }
    if (moved < 1 && (mode !== "air" || judged)) { var w = Math.sin(moved * Math.PI * 5) * 0.9 * Math.min(1, 6 * (1 - moved)); p.legs = [w, -w]; p.arms = [glad ? 2.7 : -w * 0.8, w * 0.8]; p.up = Math.abs(Math.sin(moved * Math.PI * 5)) * 0.06; p.turn = Math.sin(moved * Math.PI) * 1.1 * Math.sign(at.a - from.a || 1); p.lean = 0.12; }
    return p;
  }
  var hand = 0.6, other = 0.2, away = 0, at0 = at, clock = 0;

  // ---- The net: threads with weight, hung on the rim. --------------------------------------------------------------------------------------

  var ROUND = 12, DOWN = 5, knots = [];
  (function () {
    for (var j = 0; j <= DOWN; j++) for (var i = 0; i < ROUND; i++) {
      var a = (i + (j % 2) / 2) / ROUND * 4, side = Math.floor(a) % 4, u = (a % 1) * 2 - 1, w = IN * (1 - 0.42 * Math.pow(j / DOWN, 0.8));
      var x = side === 0 ? u : side === 1 ? 1 : side === 2 ? -u : -1, z = side === 0 ? 1 : side === 1 ? -u : side === 2 ? -1 : u;
      knots.push({ x: x * w, y: RIM - j * 0.155, z: z * w, ox: x * w, oy: RIM - j * 0.155, oz: z * w, hx: x * w, hy: RIM - j * 0.155, hz: z * w });
    }
  })();
  function threads(fn) { for (var j = 0; j < DOWN; j++) for (var i = 0; i < ROUND; i++) { var a = j * ROUND + i, s = j % 2 ? i + 1 : i - 1; fn(knots[a], knots[(j + 1) * ROUND + i]); fn(knots[a], knots[(j + 1) * ROUND + (s + ROUND) % ROUND]); } }
  function whip(v) { knots.forEach(function (n, i) { if (i >= ROUND) { n.ox += (Math.random() - 0.5) * v * 0.012; n.oz += (Math.random() - 0.5) * v * 0.012; } }); }
  var spare = 0, still = 0;
  function net(dt) {
    var inside = ball.y < RIM + 0.4 && ball.y > RIM - 1.3 && Math.abs(ball.x) < 1.1 && Math.abs(ball.z) < 1.1 && mode === "air";
    if (inside || shaken > 0.05) still = 1.6;
    if ((still -= dt) < 0) return;
    for (spare = Math.min(0.05, spare + dt); spare > 0; spare -= 1 / 120) {
      for (var i = ROUND; i < knots.length; i++) {
        var n = knots[i], vx = (n.x - n.ox) * 0.965, vy = (n.y - n.oy) * 0.965, vz = (n.z - n.oz) * 0.965;
        n.ox = n.x; n.oy = n.y; n.oz = n.z;
        // back to where it hangs, softly, and quicker the further it was pulled
        n.x += vx + (n.hx - n.x) * 0.045; n.y += vy + (n.hy - n.y) * 0.05; n.z += vz + (n.hz - n.z) * 0.045;
        if (inside) {
          var x = n.x - ball.x, y = n.y - ball.y, z = n.z - ball.z, d = Math.hypot(x, y, z), far = R + 0.06;
          if (d < far) { var out = Math.hypot(x, z) || 1; n.x += x / out * (far - d); n.z += z / out * (far - d); n.y += ball.vy / 120 * 0.62; }
        }
      }
    }
  }

  // ---- Sparks and fire. --------------------------------------------------------------------------------------------------------------------

  var owed = 0;
  function burn(dt) {
    for (var i = bits.length; i--;) { var b = bits[i]; b.age += dt; if (b.age > b.for) { bits.splice(i, 1); continue; } b.vy += (b.kind ? -5 : 2.2) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (!b.kind) { b.vx *= 1 - 2 * dt; b.vz *= 1 - 2 * dt; } }
    if (run < 5 || City.calm) return;
    var c = held;
    for (owed += dt * 95; owed > 1; owed--) bits.push({ x: c[0] + (Math.random() - 0.5) * 0.36, y: c[1] + (Math.random() - 0.35) * 0.3, z: c[2] + (Math.random() - 0.5) * 0.36, vx: (Math.random() - 0.5) * 0.5, vy: 0.5 + Math.random() * 0.8, vz: (Math.random() - 0.5) * 0.5, for: 0.28 + Math.random() * 0.34, age: 0, size: 0.07 + Math.random() * 0.07, kind: 0 });
  }
  var held = [0, 0, 0];

  // ---- Drawing: matrices, column by column. ------------------------------------------------------------------------------------------------

  function mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
  function move(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  function size(x, y, z) { return new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]); }
  function rx(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function ry(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function rz(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  function chain() { var m = arguments[0]; for (var i = 1; i < arguments.length; i++) m = mul(m, arguments[i]); return m; }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  var LIT_V = "attribute vec3 p,n,c;attribute vec2 t;uniform mat4 V,M;varying vec3 w,m,k;varying vec2 u;void main(){vec4 q=M*vec4(p,1.);w=q.xyz/q.w;m=mat3(M)*n;k=c;u=t;gl_Position=V*q;}";
  // Two floodlights one sees and one behind one's back, the last light of the evening from behind the hoop, and the ball when it burns. S: only a shadow. P: a picture as it is.
  var LIT_F = "precision mediump float;varying highp vec3 w;varying vec3 m,k;varying vec2 u;uniform sampler2D T;uniform highp vec3 A,B,F;uniform float L,S,P,E,H,X;" +
    "vec3 lamp(vec3 n,highp vec3 a,float g){highp vec3 d=a-w;highp float l=length(d);return vec3(1.,.9,.74)*max(0.,dot(n,d/l))*g*110./(l*l+16.);}" +
    "void main(){if(S>0.){gl_FragColor=vec4(.02,.012,.04,1.)*S;return;}vec4 b=texture2D(T,u);b.rgb*=k;if(P>0.){gl_FragColor=vec4(b.rgb*P,1.);return;}if(b.a<.02)discard;" +
    "vec3 c=b.rgb*b.rgb,n=normalize(m);vec3 l=mix(vec3(.20,.115,.17),vec3(.145,.13,.27),n.y*.5+.5)+vec3(.42,.17,.09)*max(0.,-n.z*.7+n.y*.12)+vec3(.13,.11,.2)*max(0.,n.z)+lamp(n,A,L)+lamp(n,B,L)+lamp(n,vec3(7.,8.,17.),L*.85);" +
    "highp vec3 f=F-w;l+=vec3(2.6,1.,.25)*H*(.35+.65*max(0.,dot(n,normalize(f))))/(1.+dot(f,f)*1.4);c=c*l*1.45+b.rgb*b.rgb*E;" +
    "float a=smoothstep(12.,34.,length(w.xz-vec2(0.,4.)));c=mix(c,vec3(.02,.013,.03),a);c=c*(1.+c*.16)/(1.+c*.62);gl_FragColor=vec4(sqrt(c)*b.a,b.a)*X;}";
  var DOT_V = "attribute vec3 p;attribute vec2 t;attribute vec4 c;uniform mat4 V;varying vec2 u;varying vec4 k;void main(){u=t;k=c;gl_Position=V*vec4(p,1.);}";
  var DOT_F = "precision mediump float;varying vec2 u;varying vec4 k;void main(){float d=max(0.,1.-length(u));gl_FragColor=k*d*d;}";

  function program(v, f) {
    var g = gl.createProgram(), o = { it: g, at: {}, un: {} };
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (one) { var s = gl.createShader(one[0]); gl.shaderSource(s, one[1]); gl.compileShader(s); gl.attachShader(g, s); });
    gl.linkProgram(g);
    if (!gl.getProgramParameter(g, gl.LINK_STATUS)) return null;
    for (var i = 0; i < gl.getProgramParameter(g, gl.ACTIVE_ATTRIBUTES); i++) { var a = gl.getActiveAttrib(g, i); o.at[a.name] = gl.getAttribLocation(g, a.name); }
    for (i = 0; i < gl.getProgramParameter(g, gl.ACTIVE_UNIFORMS); i++) { var n = gl.getActiveUniform(g, i); o.un[n.name] = gl.getUniformLocation(g, n.name); }
    return o;
  }

  // ---- What things are made of. Pixels, sixteen to a block. --------------------------------------------------------------------------------

  function sheet(w, h, fn) { var c = document.createElement("canvas"); c.width = w; c.height = h; var p = c.getContext("2d"); fn(p); return c; }
  var seed = 7; function luck() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function grown(c, k) { return sheet(c.width * k, c.height * k, function (p) { p.imageSmoothingEnabled = false; p.drawImage(c, 0, 0, c.width * k, c.height * k); }); }

  // The ground: 16 x 16 blocks, the hoop over 128, 64 of it. Asphalt, two paints, and what years of shoes left of them.
  function ground() {
    return sheet(256, 256, function (p) {
      var data, i, x, y;
      p.fillStyle = "#4a4656"; p.fillRect(0, 0, 256, 256);
      function to(bx, bz) { return [128 + bx * 16, 64 + bz * 16]; }
      p.fillStyle = "#3f4f86"; disc(6.35, true);                                       // inside the arc
      p.fillStyle = "#c8323a"; p.fillRect(128 - 30, 64 - 19, 60, 19 + 74);             // the key
      p.fillStyle = "#f3ead8"; ring(6.35);
      p.fillRect(128 - 32, 64 - 19, 2, 95); p.fillRect(128 + 30, 64 - 19, 2, 95); p.fillRect(128 - 32, 64 + 74, 64, 2);
      p.fillRect(0, 64 - 21, 256, 2);
      circle(0, 74 / 16, 1.9);
      function disc(r) { for (y = -19; y < 160; y++) { var half = Math.floor(Math.sqrt(Math.max(0, r * r * 256 - Math.max(0, y) * Math.max(0, y)))); if (y / 16 < r) p.fillRect(128 - half, 64 + y, half * 2, 1); } }
      function dots(cx, cz, r, from, to_) { for (var a = from; a < to_; a += 0.004) { var q = to(cx + Math.sin(a) * r, cz + Math.cos(a) * r); p.fillRect(Math.floor(q[0] - 1), Math.floor(q[1] - 1), 2, 2); } }
      function ring(r) { dots(0, 0, r, -Math.PI / 2, Math.PI / 2); p.fillRect(128 - r * 16 - 1, 45, 2, 20); p.fillRect(128 + r * 16 - 1, 45, 2, 20); }
      function circle(cx, cz, r) { dots(cx, cz, r, -Math.PI / 2, Math.PI / 2); }
      data = p.getImageData(0, 0, 256, 256);
      for (i = 0; i < data.data.length; i += 4) {
        x = (i / 4) % 256; y = Math.floor(i / 1024);
        var worn = luck() < 0.045 ? 0.72 : 1, n = (0.9 + luck() * 0.17) * worn * ((x >> 6) + (y >> 6) & 1 ? 0.985 : 1.015);
        if (x % 64 === 0 || y % 64 === 0) n *= 0.86;
        for (var c = 0; c < 3; c++) data.data[i + c] = Math.min(255, data.data[i + c] * n);
      }
      p.putImageData(data, 0, 0);
    });
  }
  // Chain links as the game would have them, posts not included.
  function links() { return sheet(64, 64, function (p) { for (var y = 0; y < 64; y++) for (var x = 0; x < 64; x++) { var a = (x + y) % 16, b = (x - y + 64) % 16; if (a < 2 || b < 2) { p.fillStyle = a < 1 || b < 1 ? "rgba(196,192,214,.75)" : "rgba(120,116,142,.75)"; p.fillRect(x, y, 1, 1); } } }); }
  function leather() { return sheet(16, 16, function (p) {
    for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { var n = 0.93 + luck() * 0.12; p.fillStyle = "rgb(" + [236 * n, 116 * n, 34 * n].map(Math.floor) + ")"; p.fillRect(x, y, 1, 1); }
    p.fillStyle = "#1a0f0c"; p.fillRect(7, 0, 2, 16); p.fillRect(0, 7, 16, 2);
    [0, 1, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 1, 0].forEach(function (x, y) { p.fillRect(x, y, 1, 1); p.fillRect(15 - x, y, 1, 1); });
  }); }
  function boardFace() { return sheet(32, 22, function (p) {
    p.fillStyle = "#f4eee0"; p.fillRect(0, 0, 32, 22); p.fillStyle = "#d8323a"; p.fillRect(0, 0, 32, 2); p.fillRect(0, 20, 32, 2); p.fillRect(0, 0, 2, 22); p.fillRect(30, 0, 2, 22);
    p.fillRect(10, 9, 12, 1); p.fillRect(10, 18, 12, 1); p.fillRect(10, 9, 1, 10); p.fillRect(21, 9, 1, 10);
  }); }
  // His clothes, laid out as a player's skin is. The number on the back is the visitor's best.
  var CUT = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };
  function clothes() { return sheet(64, 64, function (p) {
    function r(c, x, y, w, h) { p.fillStyle = c; p.fillRect(x, y, w, h); }
    var SKIN = "#9c6844", DARK = "#87583a", HAIR = "#1d1412", RED = "#cf2b34", DEEP = "#a81f29", WHITE = "#f3ead8", GOLD = "#ffc23d";
    // head: 0,0 8x8x8
    r(SKIN, 0, 0, 32, 16); r(HAIR, 8, 0, 8, 8); r(HAIR, 0, 8, 32, 3); r(HAIR, 24, 8, 8, 6); r(HAIR, 0, 8, 8, 5); r(HAIR, 16, 8, 8, 5); r(GOLD, 0, 11, 32, 1); r("#e0a52b", 0, 12, 32, 1); r(SKIN, 0, 13, 4, 3); r(SKIN, 20, 13, 4, 3);
    r("#f7f3ea", 9, 13, 1, 1); r("#2a1a14", 10, 13, 1, 1); r("#2a1a14", 13, 13, 1, 1); r("#f7f3ea", 14, 13, 1, 1); r("#6f452c", 11, 14, 2, 1); r("#33241c", 26, 8, 2, 1); r("#33241c", 29, 10, 2, 1);
    // body: 16,16 8x12x4
    r(RED, 16, 16, 24, 16); r(DEEP, 16, 20, 1, 9); r(DEEP, 31, 20, 1, 9); r(WHITE, 18, 20, 1, 10); r(WHITE, 29, 20, 1, 10); r(SKIN, 22, 16, 4, 4); r(SKIN, 34, 20, 4, 1); r(SKIN, 22, 20, 4, 2); r(WHITE, 16, 29, 24, 1); r(DEEP, 16, 30, 24, 2);
    var text = String(Math.min(99, kept.best)), w = text.length * 4 - 1, x = 32 + Math.round((8 - w) / 2);
    text.split("").forEach(function (d) { CUT[d].forEach(function (bits, y) { for (var i = 0; i < 3; i++) if (bits & 4 >> i) r(WHITE, x + i, 22 + y, 1, 1); }); x += 4; });
    // arms: right 40,16 and left 32,48, 4x12x4
    [[40, 16], [32, 48]].forEach(function (a) { r(SKIN, a[0], a[1], 16, 16); r(DARK, a[0], a[1] + 4, 2, 12); r(RED, a[0], a[1] + 4, 16, 1); r(RED, a[0] + 4, a[1], 4, 4); r(WHITE, a[0], a[1] + 13, 16, 1); });
    // legs: right 0,16 and left 16,48
    [[0, 16], [16, 48]].forEach(function (a) { r(SKIN, a[0], a[1], 16, 16); r(DEEP, a[0], a[1], 16, 10); r(RED, a[0], a[1] + 4, 16, 5); r(WHITE, a[0], a[1] + 9, 16, 1); r(WHITE, a[0] + 1, a[1] + 4, 1, 6); r(WHITE, a[0] + 9, a[1] + 4, 1, 6); r(WHITE, a[0], a[1] + 12, 16, 2); r("#f7f3ea", a[0], a[1] + 14, 16, 1); r(GOLD, a[0], a[1] + 15, 16, 1); r("#26222c", a[0] + 8, a[1], 4, 4); });
  }); }

  // ---- Shapes. -----------------------------------------------------------------------------------------------------------------------------

  var FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  // A box from a to b into the list. uv: one rectangle for all sides, or six in the order of FACES.
  function box(list, a, b, uv, c) {
    c = c || [1, 1, 1];
    FACES.forEach(function (n, f) {
      var q = uv[0].length ? uv[f] : uv, axis = n[0] ? 0 : n[1] ? 1 : 2, front = n[axis] > 0, corners;
      // as seen from outside: left top, left bottom, right bottom, right top
      if (axis === 0) { var x = front ? b[0] : a[0], z0 = front ? b[2] : a[2], z1 = front ? a[2] : b[2]; corners = [[x, b[1], z0], [x, a[1], z0], [x, a[1], z1], [x, b[1], z1]]; }
      else if (axis === 1) { var y = front ? b[1] : a[1], s = front ? a[2] : b[2], t = front ? b[2] : a[2]; corners = [[a[0], y, s], [a[0], y, t], [b[0], y, t], [b[0], y, s]]; }
      else { var z = front ? b[2] : a[2], x0 = front ? a[0] : b[0], x1 = front ? b[0] : a[0]; corners = [[x0, b[1], z], [x0, a[1], z], [x1, a[1], z], [x1, b[1], z]]; }
      quad(list, corners, n, q, c);
    });
  }
  function quad(list, k, n, q, c) { var u = [[q[0], q[1]], [q[0], q[3]], [q[2], q[3]], [q[2], q[1]]]; [0, 1, 2, 0, 2, 3].forEach(function (i) { list.push(k[i][0], k[i][1], k[i][2], n[0], n[1], n[2], c[0], c[1], c[2], u[i][0], u[i][1]); }); }
  var FLAT = [0.5, 0.5, 0.5, 0.5];
  // A limb from the skin: x, y on the sheet, its size in pixels, and where it hangs on him.
  function limb(x, y, w, h, d, a) {
    function r(px, py, pw, ph, turned) { var e = 0.02; return turned ? [(px + pw - e) / 64, (py + e) / 64, (px + e) / 64, (py + ph - e) / 64] : [(px + e) / 64, (py + e) / 64, (px + pw - e) / 64, (py + ph - e) / 64]; }
    var list = [], uv = [r(x, y + d, d, h), r(x + d + w, y + d, d, h), r(x + d, y, w, d, 0), r(x + d + w, y, w, d), r(x + 2 * d + w, y + d, w, h), r(x + d, y + d, w, h)];
    box(list, [a[0] * U, a[1] * U, a[2] * U], [(a[0] + w) * U, (a[1] + h) * U, (a[2] + d) * U], uv);
    return shape(list);
  }
  function shape(list) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW); return { b: b, n: list.length / 11 }; }
  function picture(c, soft, repeat) {
    var t = gl.createTexture(), two = !(c.width & c.width - 1) && !(c.height & c.height - 1), how = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE, wide = gl.getExtension("EXT_texture_filter_anisotropic");
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, how); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, how); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, soft ? gl.LINEAR : gl.NEAREST);
    if (two) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, two ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (two && wide) gl.texParameterf(gl.TEXTURE_2D, wide.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }

  var LAMPS = [[-8.6, 8.6, -5], [8.6, 8.6, -5]], lit, dots, T, Z, many, city = new Image(), arrived = false;
  function shirt() { if (T) { gl.deleteTexture(T.skin); T.skin = picture(clothes()); } }
  function build() {
    lit = program(LIT_V, LIT_F); dots = program(DOT_V, DOT_F);
    if (!lit || !dots) return false;
    T = { ground: picture(grown(ground(), 4), true), fence: picture(grown(links(), 2), true, true), ball: picture(grown(leather(), 8), true), board: picture(grown(boardFace(), 8), true), skin: picture(clothes()), white: picture(sheet(1, 1, function (p) { p.fillStyle = "#fff"; p.fillRect(0, 0, 1, 1); })), city: T && T.city };
    many = gl.createBuffer();
    var g = [], out = [], fence = [], iron = [], hoop = [], face = [], sky = [], lamps = [], i, x;
    quad(g, [[-8, 0, -4], [-8, 0, 12], [8, 0, 12], [8, 0, -4]], [0, 1, 0], [0, 0, 1, 1], [1, 1, 1]);
    // the rest of the lot, a corner of the same asphalt again and again
    [[-40, -40, 40, -4], [-40, -4, -8, 40], [8, -4, 40, 40], [-8, 12, 8, 40]].forEach(function (r) { quad(out, [[r[0], 0, r[1]], [r[0], 0, r[3]], [r[2], 0, r[3]], [r[2], 0, r[1]]], [0, 1, 0], [0.012, 0.93, 0.013, 0.931], [0.86, 0.86, 0.9]); });
    // fence: behind the hoop and down both sides
    var F = 4.4;
    quad(fence, [[-FAR, F, BACK], [-FAR, 0, BACK], [FAR, 0, BACK], [FAR, F, BACK]], [0, 0, 1], [0, 0, FAR * 2 / 2, F / 2], [1, 1, 1]);
    quad(fence, [[-FAR, F, FRONT], [-FAR, 0, FRONT], [-FAR, 0, BACK], [-FAR, F, BACK]], [1, 0, 0], [0, 0, (FRONT - BACK) / 2, F / 2], [1, 1, 1]);
    quad(fence, [[FAR, F, BACK], [FAR, 0, BACK], [FAR, 0, FRONT], [FAR, F, FRONT]], [-1, 0, 0], [0, 0, (FRONT - BACK) / 2, F / 2], [1, 1, 1]);
    var steel = [0.42, 0.41, 0.5], dark = [0.24, 0.23, 0.3];
    for (i = 0; i <= 6; i++) { x = -FAR + i * FAR / 3; box(iron, [x - 0.06, 0, BACK - 0.06], [x + 0.06, F + 0.08, BACK + 0.06], FLAT, steel); }
    for (i = 1; i <= 4; i++) { x = BACK + i * 4.2; [-1, 1].forEach(function (s) { box(iron, [s * FAR - 0.06, 0, x - 0.06], [s * FAR + 0.06, F + 0.08, x + 0.06], FLAT, steel); }); }
    [0.06, F].forEach(function (y) { box(iron, [-FAR, y, BACK - 0.05], [FAR, y + 0.1, BACK + 0.05], FLAT, steel); [-1, 1].forEach(function (s) { box(iron, [s * FAR - 0.05, y, BACK], [s * FAR + 0.05, y + 0.1, FRONT], FLAT, steel); }); });
    // the two masts and their heads: four lamps each, turned to the court
    LAMPS.forEach(function (l) { box(iron, [l[0] - 0.14, 0, l[2] - 0.14], [l[0] + 0.14, l[1], l[2] + 0.14], FLAT, dark); box(iron, [l[0] - 1.15, l[1] - 0.62, l[2] - 0.12], [l[0] + 1.15, l[1] + 0.62, l[2] + 0.08], FLAT, dark);
      [-1, 0, 1].forEach(function (c) { [-1, 1].forEach(function (r) { box(lamps, [l[0] + c * 0.72 - 0.29, l[1] + r * 0.29 - 0.23, l[2] + 0.08], [l[0] + c * 0.72 + 0.29, l[1] + r * 0.29 + 0.23, l[2] + 0.16], FLAT, [1, 0.94, 0.82]); }); }); });
    // the hoop: a post, an arm, a board and four bars
    var red = [1, 0.27, 0.1], q = TUBE * 1.5;
    box(iron, [-0.13, 0, -2.6], [0.13, 3.9, -2.34], FLAT, dark); box(iron, [-0.09, 3.62, -2.4], [0.09, 3.8, BOARD - 0.1], FLAT, dark); box(iron, [-0.3, 0, -2.8], [0.3, 0.3, -2.14], FLAT, dark);
    box(face, [-0.95, 3.12, BOARD - 0.1], [0.95, 4.42, BOARD], [FLAT, FLAT, FLAT, FLAT, [0, 0, 1, 1], FLAT]);
    box(hoop, [-IN - q, RIM - q, IN - q], [IN + q, RIM + q, IN + q], FLAT, red); box(hoop, [-IN - q, RIM - q, -IN - q], [IN + q, RIM + q, -IN + q], FLAT, red); box(hoop, [-IN - q, RIM - q, -IN], [-IN + q, RIM + q, IN], FLAT, red); box(hoop, [IN - q, RIM - q, -IN], [IN + q, RIM + q, IN], FLAT, red);
    box(hoop, [-0.2, RIM - q * 1.6, BOARD], [0.2, RIM + q, -IN], FLAT, red);
    // the city stands on a wide ring round it all: 276 degrees of it, and night above
    for (i = 0; i < 50; i++) {
      var a = (i / 50 - 0.5) * 4.82, b = ((i + 1) / 50 - 0.5) * 4.82, r = 60, low = -4.4, high = 36.2;
      quad(sky, [[Math.sin(a) * r, high, -Math.cos(a) * r], [Math.sin(a) * r, low, -Math.cos(a) * r], [Math.sin(b) * r, low, -Math.cos(b) * r], [Math.sin(b) * r, high, -Math.cos(b) * r]], [0, 0, 1], [i / 50, 0.003, (i + 1) / 50, 1], [1, 1, 1]);
      quad(sky, [[Math.sin(a) * r, 200, -Math.cos(a) * r], [Math.sin(a) * r, high, -Math.cos(a) * r], [Math.sin(b) * r, high, -Math.cos(b) * r], [Math.sin(b) * r, 200, -Math.cos(b) * r]], [0, 0, 1], [i / 50, 0.003, (i + 1) / 50, 0.004], [1, 1, 1]);
    }
    var ball = []; box(ball, [-0.5, -0.5, -0.5], [0.5, 0.5, 0.5], [0, 0, 1, 1]);
    Z = { ground: shape(g), out: shape(out), fence: shape(fence), iron: shape(iron), lamps: shape(lamps), hoop: shape(hoop), face: shape(face), sky: shape(sky), ball: shape(ball),
      head: limb(0, 0, 8, 8, 8, [-4, 0, -4]), body: limb(16, 16, 8, 12, 4, [-4, 0, -2]), right: limb(40, 16, 4, 12, 4, [0, -10, -2]), left: limb(32, 48, 4, 12, 4, [-4, -10, -2]), rleg: limb(0, 16, 4, 12, 4, [0, -12, -2]), lleg: limb(16, 48, 4, 12, 4, [-4, -12, -2]) };
    return true;
  }
  city.onload = function () { if (T) { T.city = picture(city, true); arrived = true; if (!going) frame(performance.now()); } };

  // ---- The picture. ------------------------------------------------------------------------------------------------------------------------

  var W = 0, H = 0, ratio = 1, eye = [0, 2, 10], aim = [0, 2, 0], cam = null, near = 1, V;
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight; ratio = Math.min(window.devicePixelRatio || 1, 2); if (W * ratio > 2200) ratio = 2200 / W;
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function watch(dt) {
    var tall = W / H < 0.95, S = Math.sin(man.a), C = Math.cos(man.a), back = tall ? 5.4 : 5.3, side = tall ? 1.05 : 1.75, high = tall ? 2.7 : 2.55;
    var e = [man.x + S * back + C * side, high, man.z + C * back - S * side], k = 0.42, t = [man.x * (1 - k), tall ? 2.05 : 1.76, man.z * (1 - k)];
    var follow = mode === "air" && !judged ? Math.min(1, over * 1.6) : 0, y = follow * Math.max(0, held[1] - 3) * 0.2;
    if (!cam) cam = { e: e, t: t, y: 0, z: 0 };
    var soft = City.calm ? 1 : 1 - Math.exp(-dt * 6.5), i;
    for (i = 0; i < 3; i++) { cam.e[i] += (e[i] - cam.e[i]) * soft; cam.t[i] += (t[i] - cam.t[i]) * soft; }
    cam.y += (y - cam.y) * soft; cam.z += ((follow ? 1 : 0) - cam.z) * (1 - Math.exp(-dt * 2.4));
    var j = City.calm ? 0 : shake * 0.035, n = now * 60;
    eye = [cam.e[0] + Math.sin(n) * j, cam.e[1] + Math.sin(n * 1.3 + 1) * j, cam.e[2]]; aim = [cam.t[0], cam.t[1] + cam.y, cam.t[2]];
    var f = norm([aim[0] - eye[0], aim[1] - eye[1], aim[2] - eye[2]]), s = norm(cross(f, [0, 1, 0])), u = cross(s, f);
    var view = new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, eye), -dot(u, eye), dot(f, eye), 1]);
    var open = (tall ? 50 : 44) - cam.z * 2.5, q = 1 / Math.tan(open * Math.PI / 360), zn = 0.3, zf = 260, shift = W >= 1100 ? 0.3 : 0, sink = tall ? 0 : 0.02;
    var proj = new Float32Array([q * H / W, 0, 0, 0, 0, q, 0, 0, -shift, -sink, (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]);
    V = mul(proj, view); right = s; upward = u;
  }
  var right = [1, 0, 0], upward = [0, 1, 0];
  function project(x, y, z) { var w = V[3] * x + V[7] * y + V[11] * z + V[15]; return [(V[0] * x + V[4] * y + V[8] * z + V[12]) / w, (V[1] * x + V[5] * y + V[9] * z + V[13]) / w]; }

  var bound = null, painted = null;
  function put(z, t, m, more) {
    if (bound !== z.b) { gl.bindBuffer(gl.ARRAY_BUFFER, z.b); gl.vertexAttribPointer(lit.at.p, 3, gl.FLOAT, false, 44, 0); gl.vertexAttribPointer(lit.at.n, 3, gl.FLOAT, false, 44, 12); gl.vertexAttribPointer(lit.at.c, 3, gl.FLOAT, false, 44, 24); gl.vertexAttribPointer(lit.at.t, 2, gl.FLOAT, false, 44, 36); bound = z.b; }
    if (painted !== t) { gl.bindTexture(gl.TEXTURE_2D, t); painted = t; }
    gl.uniformMatrix4fv(lit.un.M, false, m);
    if (more !== undefined) gl.uniform1f(lit.un.E, more);
    gl.drawArrays(gl.TRIANGLES, 0, z.n);
    if (more !== undefined) gl.uniform1f(lit.un.E, 0);
  }
  var ONE = move(0, 0, 0), MIRROR = size(1, -1, 1);
  function things(p, by) {
    var root = chain(by, move(man.x, p.up, man.z), ry(man.a + p.turn), size(1 / Math.sqrt(p.tall), p.tall, 1 / Math.sqrt(p.tall))), waist = chain(root, move(0, HIP, 0), rx(-p.lean));
    put(Z.rleg, T.skin, chain(root, move(0, HIP, 0), rx(p.legs[0]))); put(Z.lleg, T.skin, chain(root, move(0, HIP, 0), rx(p.legs[1])));
    put(Z.body, T.skin, waist);
    put(Z.head, T.skin, chain(waist, move(0, HIP, 0), rx(-p.head), size(1.06, 1.06, 1.06)));
    put(Z.right, T.skin, chain(waist, move(4 * U, 10 * U, 0), rz(p.spread[0]), rx(p.arms[0]))); put(Z.left, T.skin, chain(waist, move(-4 * U, 10 * U, 0), rz(-p.spread[1]), rx(p.arms[1])));
    var f = 1 - p.squash * 0.28, w = 1 + p.squash * 0.14, hot = run > 4 ? 0.9 : run > 2 ? 0.45 : 0.03;
    put(Z.ball, T.ball, chain(by, move(held[0], held[1] - (1 - f) * R, held[2]), size(w, f, w), ry(p.way), rx(p.angle), size(R * 1.86, R * 1.86, R * 1.86)), hot);
  }
  function fixed(by) {
    var rock = shaken > 0.01 ? chain(by, move(0, 3.6, -2.4), rx(Math.sin(now * 55) * shaken * 0.03), move(0, -3.6, 2.4)) : by;
    put(Z.iron, T.white, by); put(Z.lamps, T.white, by, 2.6); put(Z.face, T.board, rock, 0.1); put(Z.hoop, T.white, rock, 0.18);
  }
  var list = [];
  function sprite(x, y, z, r, c, soft) { corner(x, y, z, right, upward, r, r, c, soft); }
  function corner(x, y, z, a, b, ra, rb, c, soft) {
    var k = soft ? 1 : 0; [[-1, 1], [-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (q) { list.push(x + a[0] * q[0] * ra + b[0] * q[1] * rb, y + a[1] * q[0] * ra + b[1] * q[1] * rb, z + a[2] * q[0] * ra + b[2] * q[1] * rb, q[0] * k, q[1] * k, c[0], c[1], c[2], c[3]); });
  }
  function thread(a, b, wide, c) {
    var d = [b.x - a.x, b.y - a.y, b.z - a.z], s = norm(cross(d, [eye[0] - a.x, eye[1] - a.y, eye[2] - a.z])), x = s[0] * wide, y = s[1] * wide, z = s[2] * wide;
    [[a, -1], [b, -1], [b, 1], [a, -1], [b, 1], [a, 1]].forEach(function (q) { list.push(q[0].x + x * q[1], q[0].y + y * q[1], q[0].z + z * q[1], 0, 0, c[0], c[1], c[2], c[3]); });
  }
  function pour(m) {
    if (!list.length) return;
    gl.useProgram(dots.it); gl.bindBuffer(gl.ARRAY_BUFFER, many); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STREAM_DRAW); bound = null;
    gl.vertexAttribPointer(dots.at.p, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(dots.at.t, 2, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(dots.at.c, 4, gl.FLOAT, false, 36, 20);
    gl.uniformMatrix4fv(dots.un.V, false, m); gl.drawArrays(gl.TRIANGLES, 0, list.length / 9); list.length = 0;
  }
  function attributes(p) { for (var i = 0; i < 4; i++) gl.disableVertexAttribArray(i); for (var n in p.at) gl.enableVertexAttribArray(p.at[n]); }

  function paint(dt) {
    var p = body(), u;
    if (p.ball) held = p.ball; else held = [ball.x, ball.y, ball.z];
    p.squash = p.flat || (mode === "air" ? ball.flat : 0); p.angle = mode === "ready" ? now * -2 % 6.283 : mode === "up" ? -0.2 : ball.angle; p.way = mode === "air" || mode === "home" ? ball.turn : man.a;
    watch(dt);
    gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0.05, 0.045, 0.08, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    bound = painted = null; attributes(lit); gl.useProgram(lit.it); u = lit.un;
    gl.uniformMatrix4fv(u.V, false, V); gl.uniform1i(u.T, 0); gl.uniform1f(u.S, 0); gl.uniform1f(u.E, 0); gl.uniform1f(u.X, 1);
    gl.uniform3fv(u.A, LAMPS[0]); gl.uniform3fv(u.B, LAMPS[1]); gl.uniform1f(u.L, 1 + flash * 0.75);
    gl.uniform3fv(u.F, held); gl.uniform1f(u.H, run > 4 ? 1.1 + 0.25 * Math.sin(now * 31) : run > 2 ? 0.3 : 0);
    var sky = 0.62 + flash * 0.14;
    // what the wet ground gives back, upside down
    gl.uniform1f(u.P, sky * 0.9); if (T.city) put(Z.sky, T.city, mul(MIRROR, move(eye[0], 0, eye[2]))); gl.uniform1f(u.P, 0);
    fixed(MIRROR); things(p, MIRROR);
    gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.uniform1f(u.P, sky); if (T.city) put(Z.sky, T.city, move(eye[0], 0, eye[2])); gl.uniform1f(u.P, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    gl.uniform1f(u.X, 0.84); put(Z.out, T.ground, ONE); put(Z.ground, T.ground, ONE); gl.uniform1f(u.X, 1);
    // two lamps, two shadows
    gl.enable(gl.STENCIL_TEST); gl.depthMask(false);
    LAMPS.forEach(function (l, i) {
      gl.stencilFunc(gl.NOTEQUAL, i + 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.uniform1f(u.S, 0.4);
      var m = new Float32Array([l[1], 0, 0, 0, -l[0], 0.012, -l[2], -1, 0, 0, l[1], 0, 0, 0.012 * l[1], 0, l[1]]);
      m[5] = -0.012; things(p, m); put(Z.face, T.white, m); put(Z.hoop, T.white, m);
    });
    gl.uniform1f(u.S, 0); gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.DEPTH_TEST); marks(); attributes(dots); pour(V); attributes(lit); gl.useProgram(lit.it); painted = null; gl.enable(gl.DEPTH_TEST);
    put(Z.fence, T.fence, rattled > 0.02 ? move(0, 0, Math.sin(now * 70) * rattled * 0.05) : ONE);
    gl.depthMask(true); fixed(ONE); things(p, ONE);
    // threads, light and fire
    var pale = [0.93, 0.89, 0.82, 1], hot = run > 4; threads(function (a, b) { thread(a, b, 0.014, pale); });
    attributes(dots); pour(V); gl.depthMask(false);
    LAMPS.forEach(function (l) { var g = 0.5 + flash * 0.4; sprite(l[0], l[1], l[2] + 0.2, 4.6, [g * 0.62, g * 0.5, g * 0.36, 0], 1); sprite(l[0], l[1], l[2] + 0.2, 1.7, [g, g * 0.9, g * 0.7, 0], 1); });
    if (flash > 0.02) sprite(0, RIM - 0.3, 0, 2.2 + flash, [flash * 0.5, flash * 0.42, flash * 0.24, 0], 1);
    if (run > 2) { var s = hot ? 1.5 : 1.05, k = hot ? 0.75 : 0.42; sprite(held[0], held[1], held[2], s, [k, k * 0.42, k * 0.1, 0], 1); }
    trail.forEach(function (t, i) { var k = i / trail.length; sprite(t[0], t[1], t[2], R * (0.5 + k * 0.7), hot ? [k * 0.4, k * 0.14, k * 0.02, 0] : [k * 0.3, k * 0.2, k * 0.05, 0], 1); });
    bits.forEach(function (b) { var k = b.age / b.for, z = b.size * (1 - k * 0.6), f = 1 - k * k; sprite(b.x, b.y, b.z, z, b.kind ? [f, f * 0.86, f * 0.5, f * 0.3] : [f, f * (0.72 - k * 0.6), f * (0.22 - k * 0.2), f * 0.25], 0); });
    pour(V); gl.disable(gl.DEPTH_TEST); meter(); pour(FLATTEN); gl.depthMask(true);
  }
  // Five marks on the ground: where one has been, where one stands, what is left.
  function marks() {
    for (var i = 0; i < 5; i++) {
      var s = spot(i), here = i === nth % 5, been = i < nth % 5, c = here ? [0.95, 0.72, 0.22, 0.9] : been ? [0.7, 0.5, 0.14, 0.75] : [0.42, 0.4, 0.44, 0.5], r = here ? 0.42 : 0.24, a = [Math.cos(s.a), 0, -Math.sin(s.a)], b = [Math.sin(s.a), 0, Math.cos(s.a)];
      if (here) { [[-1, 0], [1, 0]].forEach(function (q) { corner(s.x + a[0] * q[0] * r, 0.014, s.z + a[2] * q[0] * r, a, b, 0.045, r + 0.045, c); corner(s.x + b[0] * q[0] * r, 0.014, s.z + b[2] * q[0] * r, b, a, 0.045, r - 0.045, c); }); }
      else corner(s.x, 0.014, s.z, a, b, r, r, c);
    }
  }
  var FLATTEN = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), shown = 0, bad = 0;
  // The meter stands beside him. It shows the moment at which this picture will be seen, not the one at which it was drawn.
  function meter() {
    var run_ = mode === "up", after = mode === "air" && over < 0.95;
    if (!run_ && !after) { word.style.opacity = ""; return; }
    var long = at0.top * FULL, held_ = run_ ? (clock - began) / 1000 + beatOf * 1.4 : let_go, k = Math.min(1, held_ / long), a = project(man.x + right[0] * 0.78, 1.0, man.z + right[2] * 0.78);
    var tall = Math.max(150, Math.min(260, H * 0.27)) * 2 / H, px = 2 / W, py = 2 / H, wide = Math.max(9, Math.min(13, W * 0.009)) * px, x = a[0], y = a[1], b = 4;
    var out = after ? Math.max(0, 1 - Math.max(0, over - 0.55) / 0.4) : Math.min(1, held_ / 0.07), pop = after && green ? 1 + 0.35 * Math.max(0, 1 - over / 0.16) : 1;
    function bar_(y0, y1, c, w) { corner((x), y + (y0 + y1) / 2 * tall, 0, [1, 0, 0], [0, 1, 0], (w || wide) * pop, (y1 - y0) / 2 * tall, [c[0] * out, c[1] * out, c[2] * out, (c[3] === undefined ? 1 : c[3]) * out]); }
    var edge = b * py / tall;
    bar_(-edge, 1 + edge, [0, 0, 0], wide + b * px); bar_(0, 1, [0.13, 0.12, 0.16]);
    var g0 = (at0.top - at0.green) / long, g1 = (at0.top + at0.green) / long, lime = [0.435, 0.878, 0.415];
    bar_(g0, g1, after && !green ? [0.2, 0.42, 0.2] : lime);
    var c = after ? green ? lime : [1, 0.185, 0.227] : [0.953, 0.937, 0.902];
    if (after && green) bar_(0, 1, lime);
    else { bar_(0, Math.min(k, g0), c); if (k > g1) bar_(g1, k, c); }
    bar_(k - 1.5 * py / tall, k + 1.5 * py / tall, after && green ? [1, 1, 1] : [1, 1, 1], wide + b * px * (after ? 2.4 : 1));
    // the word stands beside the line, in the page's own letters
    if (after) word.style.transform = "translate(" + Math.round((x + 1) / 2 * W + wide * W / 2 + 18) + "px," + Math.round((1 - y - k * tall) / 2 * H) + "px) translateY(-50%)";
    word.style.opacity = after ? out : 0;
  }

  // ---- It runs only while it is seen. ------------------------------------------------------------------------------------------------------

  var going = 0, seen = false, last = 0, beatOf = 1 / 60, may = City.deep(stage, wake);
  function frame(t) {
    going = 0;
    if (!T || gl.isContextLost()) return;
    if (W !== stage.clientWidth || H !== stage.clientHeight) measure();
    var dt = Math.min(0.05, Math.max(0, (t - (last || t)) / 1000)); last = t; clock = t;
    if (dt > 0.004 && dt < 0.034) beatOf += (dt - beatOf) * 0.05;
    if (mode === "up") {
      at0 = at;
      if ((t - began) / 1000 > at.top * FULL) { asleep = true; release(at.top * FULL); }
    }
    tick(dt); paint(dt);
    if (seen && !document.hidden && (!City.calm || mode !== "ready" || moved < 1 || flash > 0.02) && may()) going = City.frame(frame); else last = 0;
  }
  function wake() { if (!going && T && seen) going = City.frame(frame); }

  // The moment of a press is the finger's own, not that of the picture that shows it.
  function moment(e) { var t = performance.now(); return e.timeStamp && Math.abs(t - e.timeStamp) < 400 ? e.timeStamp : t; }
  key.addEventListener("pointerdown", function (e) {
    if (e.button || !e.isPrimary) return;
    press(moment(e));
  });
  // Somebody only wanted to scroll past: he straightens up again, and nothing has happened.
  key.addEventListener("pointercancel", function () { if (mode === "up") { mode = "ready"; bouncing = -0.05; rest = 0; ball.x = held[0]; ball.y = held[1]; ball.z = held[2]; } });
  key.addEventListener("keydown", function (e) { if (e.key !== " " && e.key !== "Enter") return; e.preventDefault(); if (!e.repeat) press(moment(e)); });
  key.addEventListener("keyup", function (e) { if (e.key === " ") e.preventDefault(); });
  key.addEventListener("click", function (e) { if (!e.detail && !e.pointerType) press(performance.now()); });       // a reader that presses for somebody
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); T = null; });
  canvas.addEventListener("webglcontextrestored", function () { if (build()) { T.city = picture(city, true); measure(); wake(); } });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && seen) wake(); });

  if (!build()) { home.classList.remove("court-on"); home.classList.add("court-still"); return; }
  city.src = here + "img/court-city.webp";
  say(kept.shots ? "" : fine ? "Press, and press again in the green. Space works too." : "Tap, and tap again in the green."); tally(); measure();
  new IntersectionObserver(function (all) { seen = all[all.length - 1].isIntersecting; if (seen) wake(); else if (mode === "up") mode = "ready"; }).observe(stage);
})();
