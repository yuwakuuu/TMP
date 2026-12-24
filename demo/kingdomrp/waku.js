// Waku in the corner: the figure, his chat and how he finds an answer. What he knows is in waku.json, how he looks in waku.css and
// img/waku-skin.png. One line in a page brings him; he comes when everything else is there. Without JavaScript he isn't there.
(function () {
  "use strict";
  var KRP = window.KRP, site = window.SITE || {}, me = document.currentScript;
  if (!KRP || !me || !window.fetch || !window.requestAnimationFrame) return;
  var here = me.src.replace(/[^/]*$/, ""), el = KRP.el, root = document.documentElement;
  var page = location.pathname.split("/").pop() || "index.html";
  if (page.indexOf(".") < 0) page += ".html";
  var less = window.matchMedia("(prefers-reduced-motion: reduce)");
  function calm() { return less.matches; }

  // What this visit remembers (until the tab is closed), and one thing that stays: that his bubble isn't wanted.
  var kept = { log: [], asked: [], open: false, lead: null, waved: false, bubble: false, told: false };
  try { Object.assign(kept, JSON.parse(sessionStorage.getItem("krp-waku")) || {}); } catch (e) { /* then he forgets */ }
  function keep() { try { sessionStorage.setItem("krp-waku", JSON.stringify(kept)); } catch (e) { /* the same */ } }
  function quiet(yes) {
    try { if (yes) localStorage.setItem("krp-waku-quiet", "1"); return localStorage.getItem("krp-waku-quiet") === "1"; } catch (e) { return false; }
  }

  // ---- His body: twelve boxes with his skin on them, and a black shell around each for the outline. -----------------------------

  // where it turns [x, y, z], the box around that point [x, y, z, wide, high, deep], and where it lies on the skin, inner and outer layer
  var PARTS = [
    { at: [0, 24, 0], box: [-4, 0, -4, 8, 8, 8], skin: [0, 0], over: [32, 0], fat: 0.5 },
    { at: [0, 0, 0], box: [-4, 12, -2, 8, 12, 4], skin: [16, 16], over: [16, 32], fat: 0.25 },
    { at: [-5, 22, 0], box: [-2, -10, -2, 3, 12, 4], skin: [40, 16], over: [40, 32], fat: 0.25 },
    { at: [5, 22, 0], box: [-1, -10, -2, 3, 12, 4], skin: [32, 48], over: [48, 48], fat: 0.25 },
    { at: [-2, 12, 0], box: [-2, -12, -2, 4, 12, 4], skin: [0, 16], over: [0, 32], fat: 0.25 },
    { at: [2, 12, 0], box: [-2, -12, -2, 4, 12, 4], skin: [16, 48], over: [0, 48], fat: 0.25 }
  ];
  function faces(box, u, v, fat, out) {
    var w = box[3], h = box[4], d = box[5];
    // normal, the four corners seen from outside (top left, top right, bottom right, bottom left) as signs, and [u, v, wide, high]
    [[[0, 0, 1], [-1, 1, 1], [1, 1, 1], [1, -1, 1], [-1, -1, 1], [u + d, v + d, w, h]],
      [[0, 0, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, -1], [1, -1, -1], [u + d + w + d, v + d, w, h]],
      [[-1, 0, 0], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1], [-1, -1, -1], [u, v + d, d, h]],
      [[1, 0, 0], [1, 1, 1], [1, 1, -1], [1, -1, -1], [1, -1, 1], [u + d + w, v + d, d, h]],
      [[0, 1, 0], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1], [u + d, v, w, d]],
      [[0, -1, 0], [-1, -1, 1], [1, -1, 1], [1, -1, -1], [-1, -1, -1], [u + d + w, v, w, d]]
    ].forEach(function (f) {
      var t = f[5], uv = [[t[0], t[1]], [t[0] + t[2], t[1]], [t[0] + t[2], t[1] + t[3]], [t[0], t[1] + t[3]]];
      [0, 3, 2, 0, 2, 1].forEach(function (i) {
        var c = f[i + 1];
        for (var a = 0; a < 3; a++) out.push(box[a] + box[a + 3] * (c[a] + 1) / 2 + c[a] * fat);
        out.push(c[0], c[1], c[2], f[0][0], f[0][1], f[0][2], uv[i][0] / 64, uv[i][1] / 64);
      });
    });
  }

  var SEES = "attribute vec3 p,c,n;attribute vec2 t;uniform mat4 m;uniform vec4 v;uniform float g;varying vec2 q;varying vec3 l;" +
    "void main(){vec4 a=m*vec4(p+c*g,1.);float w=1.-a.z/110.;q=t;" +
    // flat light as on the posters: a warm lamp from the right, purple shade on the left
    "vec3 o=normalize(mat3(m)*n);l=o.y>.6?vec3(1.12):o.x>.55?vec3(1.04,.8,.62):o.x<-.55?vec3(.7,.58,.76):o.z<-.2||o.y<-.6?vec3(.5,.42,.58):vec3(1.);" +
    "gl_Position=vec4(a.x*v.z+v.x*w,a.y*v.w+v.y*w,-a.z*.01*w,w);}";
  var PAINTS = "precision mediump float;uniform sampler2D s;uniform float k;varying vec2 q;varying vec3 l;" +
    "void main(){if(k>.5){gl_FragColor=vec4(.02,.016,.027,1.);return;}vec4 a=texture2D(s,q);if(a.a<.5)discard;gl_FragColor=vec4(a.rgb*l,1.);}";

  function Pen(canvas, skin) {
    var gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    var program = gl.createProgram();
    [[gl.VERTEX_SHADER, SEES], [gl.FRAGMENT_SHADER, PAINTS]].forEach(function (one) {
      var shader = gl.createShader(one[0]);
      gl.shaderSource(shader, one[1]); gl.compileShader(shader); gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    var all = [];
    PARTS.forEach(function (part) { faces(part.box, part.skin[0], part.skin[1], 0, all); faces(part.box, part.over[0], part.over[1], part.fat, all); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), gl.STATIC_DRAW);
    [["p", 3, 0], ["c", 3, 12], ["n", 3, 24], ["t", 2, 36]].forEach(function (a) {
      var at = gl.getAttribLocation(program, a[0]);
      gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, a[1], gl.FLOAT, false, 44, a[2]);
    });
    var to = {};
    ["m", "v", "g", "k"].forEach(function (name) { to[name] = gl.getUniformLocation(program, name); });

    // His faces: eyes in the middle, to one side, to the other, shut, and the mouth open.
    var faceOf = {};
    function face(name, dots) {
      var sheet = document.createElement("canvas"), dot = sheet.getContext("2d");
      sheet.width = sheet.height = 64;
      dot.drawImage(skin, 0, 0);
      dots.forEach(function (d) { dot.fillStyle = d[2]; dot.fillRect(d[0], d[1], 1, 1); });
      faceOf[name] = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, faceOf[name]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    var white = "#efeded", dark = "#261e17", lid = "#d9b0a1", said = "#6d2320";
    var left = [[9, 12, dark], [10, 12, white], [13, 12, dark], [14, 12, white]], right = [[9, 12, white], [10, 12, dark], [13, 12, white], [14, 12, dark]];
    var shut = [[9, 12, lid], [10, 12, lid], [13, 12, lid], [14, 12, lid]], open = [[11, 14, said], [12, 14, said], [11, 15, "#da665e"], [12, 15, "#da665e"]];
    face("mid", []); face("left", left); face("right", right); face("shut", shut);
    face("mid+", open); face("left+", left.concat(open)); face("right+", right.concat(open)); face("shut+", shut.concat(open));
    gl.enable(gl.DEPTH_TEST);

    // unit: how many points one of his pixels is. feet: how far above the lower edge of the canvas he stands.
    return function draw(wide, high, unit, feet, looks, pose, dense) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(to.v, 0, -1 + 2 * feet / high, 2 * unit / wide, 2 * unit / high);
      gl.bindTexture(gl.TEXTURE_2D, faceOf[looks]);
      var body = turn(turn(move(0, pose.up, 0), 1, pose.turn), 2, pose.lean);
      body = times(body, [1 / Math.sqrt(pose.tall), 0, 0, 0, 0, pose.tall, 0, 0, 0, 0, 1 / Math.sqrt(pose.tall), 0, 0, 0, 0, 1]);
      var bends = [[pose.nod, pose.face - pose.turn, pose.tilt], [0, 0, 0], [pose.rx, 0, pose.rz], [pose.lx, 0, pose.lz], [pose.legs, 0, -2], [pose.legs, 0, 2]];
      var each = PARTS.map(function (part, i) {
        var m = times(body, move(part.at[0], part.at[1], part.at[2]));
        return turn(turn(turn(m, 2, bends[i][2]), 1, bends[i][1]), 0, bends[i][0]);
      });
      [1, 0].forEach(function (shell) {
        gl.uniform1f(to.k, shell);
        each.forEach(function (m, i) {
          if (i === 2 && at === "side") return;       // the arm on this side would be the first thing to lie on a button
          gl.uniformMatrix4fv(to.m, false, m);
          gl.enable(gl.CULL_FACE);
          if (shell) {
            gl.cullFace(gl.FRONT);
            gl.uniform1f(to.g, PARTS[i].fat + Math.max(2.1, 0.36 * unit) / unit);
            gl.drawArrays(gl.TRIANGLES, i * 72, 36);
          } else {
            gl.cullFace(gl.BACK);
            gl.uniform1f(to.g, 0);
            gl.drawArrays(gl.TRIANGLES, i * 72, 36);
            gl.disable(gl.CULL_FACE);
            gl.drawArrays(gl.TRIANGLES, i * 72 + 36, 36);
          }
        });
      });
    };
  }
  function move(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
  function times(a, b) {
    var r = [];
    for (var c = 0; c < 4; c++) for (var i = 0; i < 4; i++) r.push(a[i] * b[c * 4] + a[4 + i] * b[c * 4 + 1] + a[8 + i] * b[c * 4 + 2] + a[12 + i] * b[c * 4 + 3]);
    return r;
  }
  function turn(m, axis, by) {
    var s = Math.sin(by * Math.PI / 180), c = Math.cos(by * Math.PI / 180);
    return times(m, axis === 0 ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1] : axis === 1 ? [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  // ---- How he moves. -----------------------------------------------------------------------------------------------------------

  var body, key, plate, bubble, win, list, quick, field, ear, aiLine, veil, draw = null;
  var WIDE = 250, HIGH = 330, FEET = 30;            // the canvas, in points
  var at = "away", mood = "", moodAt = 0, moodFor = 0, nodding = 0, speaking = false, mouth = false, shut = 0, glance = 0;
  var eye = null, stir = 0, going = 0, before = 0, nextBlink = 0;
  var now = { x: 0, y: 200, unit: 4 }, want = { x: 0, y: 200, unit: 4 };
  var pose = { up: 0, tall: 1, turn: -18, lean: 0, nod: 0, face: 0, tilt: 0, rx: 0, rz: -6, lx: 0, lz: 6, legs: 0 };

  function small() { return window.innerWidth < 700; }
  function low() { return window.innerHeight < 500; }
  function act(what, seconds) {
    mood = calm() ? "" : what; moodAt = performance.now(); moodFor = seconds * 1000;
    wake();
  }
  // Where every joint should be now.
  function wished(t) {
    var s = (t - moodAt) / 1000, beat = Math.sin(t / 620), w = {
      up: 0, tall: 1 + 0.007 * beat, turn: at === "open" ? -24 : -16, lean: 0, nod: 0, face: -14, tilt: 0, rx: 0, rz: -5 - beat, lx: 0, lz: 5 + beat, legs: 0
    };
    if (eye) { w.face = Math.max(-62, Math.min(48, eye.x)); w.nod = Math.max(-26, Math.min(28, eye.y)); }
    if (at === "side") { w.lean = 8; w.turn = 4; w.face = Math.min(w.face, 0); }
    if (at === "open" && small()) { w.legs = -72; w.rx = -14; w.lx = -14; }
    if (speaking && !mood) {
      w.rx = -34 + 26 * Math.sin(t / 260); w.lx = -20 + 20 * Math.sin(t / 340 + 1); w.rz = -12; w.lz = 10;
      w.nod += 4 * Math.sin(t / 190); w.tilt = 3 * Math.sin(t / 700);
    }
    if (nodding > t) w.nod += 9 + 9 * Math.sin(t / 75);
    if (mood === "wave") { w.rz = -152 + 20 * Math.sin(s * 13); w.tilt = 6; }
    if (mood === "think") { w.rz = -171 + 5 * Math.sin(s * 26); w.rx = -14; w.tilt = 9; w.nod = -14; w.face = 16; }
    if (mood === "jump") {
      var j = Math.min(1, s / 0.46);
      w.up = 26 * j * (1 - j); w.rz = -70; w.lz = 70; w.tall = j < 1 ? 1.06 : 0.86;
    }
    if (mood === "point") { w.rz = -96 + 4 * Math.sin(s * 8); w.face = -48; w.turn = -30; }
    if (mood === "shrug") { w.rx = w.lx = -38; w.rz = -42; w.lz = 42; w.tilt = 11; w.up = 0.5; }
    if (mood === "hands") { w.rz = -166; w.lz = 166; w.nod = -6; }
    if (mood === "shake") { w.face = 24 * Math.sin(s * 11); }
    if (mood === "nod") { w.nod = 8 + 12 * Math.sin(s * 13); }
    if (mood === "dance") {
      w.turn = 30 * Math.sin(s * 6.5); w.up = 1.6 * Math.abs(Math.sin(s * 6.5)); w.rz = -90 - 70 * Math.sin(s * 6.5); w.lz = 90 - 70 * Math.sin(s * 6.5); w.tilt = 10 * Math.sin(s * 6.5);
    }
    return w;
  }
  function step(t, dt) {
    if (mood && t - moodAt > moodFor) mood = "";
    if (t > nextBlink) { shut = t + 130; nextBlink = t + 2600 + Math.random() * 3800; glance = !eye && Math.random() < 0.4 ? (Math.random() < 0.5 ? -1 : 1) : 0; }
    var w = wished(t), quick = 1 - Math.exp(-dt * 15), slow = 1 - Math.exp(-dt * 11), k;
    for (k in w) pose[k] += (w[k] - pose[k]) * (calm() ? 1 : k === "up" ? 1 - Math.exp(-dt * 40) : quick);
    for (k in now) now[k] += (want[k] - now[k]) * (calm() ? 1 : slow);
  }
  function paint(t) {
    var looks = shut > t && !calm() ? "shut" : eye ? (eye.x < -34 ? "left" : eye.x > 26 ? "right" : "mid") : glance < 0 ? "left" : glance > 0 ? "right" : "mid";
    body.style.transform = "translate(" + now.x.toFixed(1) + "px," + now.y.toFixed(1) + "px)";
    draw(WIDE, HIGH, now.unit, FEET, looks + (mouth ? "+" : ""), pose);
  }
  function frame(t) {
    going = 0;
    var dt = before ? Math.min(0.05, (t - before) / 1000) : 0.016;
    before = t;
    step(t, dt);
    paint(t);
    var there = Math.abs(want.x - now.x) + Math.abs(want.y - now.y) < 0.5;
    if (calm() || document.hidden || (at === "away" && there)) { before = 0; return; }
    // Nobody has done anything for a while: he stands still and costs nothing. Now and then he blinks.
    if (there && !mood && !speaking && t - stir > 15000) {
      before = 0;
      if (shut > t) setTimeout(run, 140);
      else setTimeout(function () { if (!going) { nextBlink = 0; run(); } }, 3000 + Math.random() * 4000);
      return;
    }
    run();
  }
  function run() { if (draw && !going && !document.hidden) going = City.frame(frame); }
  function wake() { stir = performance.now(); run(); }

  // ---- Where he stands: beside the text, never on it. ------------------------------------------------------------------------------

  function ours(node) { return node === body || node === veil || body.parentNode.contains(node) || win.contains(node); }
  // Is there a button or a word in this part of the window?
  function taken(left, top, right, bottom, buttonsOnly) {
    var seen = [], area = (right - left) * (bottom - top);
    for (var x = left + 3; x < right; x += 20) for (var y = top + 3; y < bottom; y += 15) {
      var one = document.elementsFromPoint(x, y).filter(function (n) { return !ours(n); })[0];
      if (!one || seen.indexOf(one) > -1) continue;
      seen.push(one);
      var button = one.closest("a, button, input, select, textarea, summary, label, video, svg[role], .map-view, [role=button]");
      if (button) {
        var r = button.getBoundingClientRect();
        if (r.height < 140 || r.width * r.height < 9 * area) return true;     // a whole poster that is a link may lose a corner
      }
      if (buttonsOnly) continue;
      for (var n = one.firstChild; n; n = n.nextSibling) {
        if (n.nodeType !== 3 || !n.data.trim()) continue;
        var range = document.createRange();
        range.selectNodeContents(n);
        var hit = Array.prototype.some.call(range.getClientRects(), function (q) { return q.right > left && q.left < right && q.bottom > top && q.top < bottom; });
        if (hit) return true;
      }
    }
    return false;
  }
  // The strip that says "Example" lies at the bottom of a small window.
  function strip() { return site.demo && window.innerWidth < 900 ? 28 : 0; }
  function sizes() { return small() || low() ? { high: 96, unit: 3.95, half: 36, edge: 8 } : { high: 150, unit: 6.3, half: 56, edge: 14 }; }
  // How much of the window's lower edge the keyboard has taken.
  function beneath() {
    var v = window.visualViewport;
    return Math.max(strip(), v ? Math.round(window.innerHeight - v.height - v.offsetTop) : 0);
  }
  function stand(where) {
    at = where;
    var s = sizes(), foot = strip();
    body.parentNode.dataset.at = where;
    plate.style.bottom = foot + "px";
    var under = beneath();
    if (where === "open") {
      if (small()) {
        want.unit = 4.3;
        want.x = WIDE / 2 - 128; want.y = FEET + 12 * want.unit - 4 - win.offsetHeight - under;
      } else {
        want.unit = low() ? 5 : 7.4;
        want.x = WIDE / 2 - (low() ? 58 : 78); want.y = FEET - 12;
      }
    } else {
      want.unit = s.unit;
      want.y = FEET + 33.6 * s.unit - s.high - foot;
      want.x = WIDE / 2 - s.edge - s.half;
      if (where === "side") { want.x = WIDE / 2 + 11.2 * s.unit - gap; want.y += 0.1 * s.high; }      // he leans in, his head first
      if (where === "away") { want.x = WIDE / 2 + 14 * s.unit; }
    }
    // The part of him that can be pressed.
    var press = where === "side" ? { w: gap >= 44 || !taken(window.innerWidth - 44, window.innerHeight - s.high - foot, window.innerWidth - gap, window.innerHeight - foot, true) ? 44 : gap, h: s.high * 0.7 } : { w: 2 * s.half + s.edge, h: s.high };
    if (where === "open") press = { w: small() ? 90 : low() ? 100 : 140, h: small() ? 92 : 34 * want.unit };
    key.style.width = press.w + "px"; key.style.height = press.h + "px";
    key.style.bottom = (where === "open" && small() ? win.offsetHeight + under : foot) + "px";
    key.style.right = where === "open" && small() ? "84px" : "0";
    if (where === "up") greet();
    wake();
    if (calm()) { before = 0; run(); }
  }
  var gap = 20, settling = 0, again = 0, lastTop = 0, lastAt = 0;
  // Text that comes in letter by letter isn't there yet when he looks for a place: he looks once more.
  function settle() { choose(); clearTimeout(again); again = setTimeout(function () { if (at === "up" || at === "side") choose(); }, 1500); }
  function choose() {
    if (!draw) return;
    if (at === "open") return stand("open");
    if (kept.gone) return stand("away");
    var s = sizes(), w = window.innerWidth, h = window.innerHeight, foot = strip();
    var busy = document.querySelector("dialog[open]:not(.waku-win)");
    if (!busy && !taken(w - s.edge - 2 * s.half, h - s.high - foot, w, h - foot)) return stand("up");
    for (var g = small() ? 24 : 38; g >= 12; g -= 4) {
      gap = g;
      if (!taken(w - g, h - s.high - foot, w, h - foot)) return stand("side");
    }
    stand("away");
  }
  function scrolled() {
    var t = performance.now(), top = window.scrollY, fast = (top - lastTop) / Math.max(8, t - lastAt);
    lastTop = top; lastAt = t;
    if (at !== "open" && at !== "away" && (small() || low()) && fast > 0.5) stand("away");
    if (at !== "open" && !bubble.hidden && Math.abs(top - bubbleTop) > 80) hush();
    clearTimeout(settling);
    // Out of sight on a phone, he only comes back when somebody has stopped to read: not between two swipes.
    settling = setTimeout(settle, at === "away" && (small() || low()) ? 1800 : 170);
    if (at !== "away") wake();
  }
  function look(event) {
    var s = sizes(), x = window.innerWidth + want.x - WIDE / 2, y = window.innerHeight + want.y - FEET - 27 * want.unit;
    var dx = event.clientX - x, dy = event.clientY - y;
    eye = { x: Math.atan2(dx, 330) * 57, y: Math.atan2(dy, 420) * 57, s: s };
    wake();
  }

  // ---- His bubble, once a visit. ------------------------------------------------------------------------------------------------------

  var bubbleTop = 0, greeting = 0, came = 0;
  function hush(forGood) { bubble.hidden = true; if (forGood) quiet(true); }
  // When somebody has been here for a while and he stands there in full: a wave, and the bubble if there is room for it.
  function greet() {
    clearTimeout(greeting);
    if (kept.waved && (kept.bubble || quiet())) return;
    greeting = setTimeout(function () {
      if (at !== "up" || document.hidden) return;
      if (!kept.waved) { kept.waved = true; keep(); act("wave", 1.7); }
      if (kept.bubble || quiet()) return;
      bubble.hidden = false;
      bubble.style.marginBottom = strip() + "px";
      var r = bubble.getBoundingClientRect();
      if (r.left < 0 || taken(r.left, r.top, r.right, r.bottom)) { bubble.hidden = true; return; }
      kept.bubble = true; keep();
      bubbleTop = window.scrollY;
      setTimeout(hush, 12000);
    }, Math.max(1200, came + 8000 - performance.now()));
  }

  // ---- Finding an answer: small mistakes, other words, and a bit of German and Spanish. ------------------------------------------------

  function plain(text) {
    return String(text).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/gilb\s*\+|gilb plus/g, "gilbplus")
      .replace(/['’`]/g, "").replace(/(.)\1{2,}/g, "$1$1").replace(/[^a-z0-9$]+/g, " ").trim();
  }
  function trim(word) {
    if (word.length > 5 && /ing$/.test(word)) return word.slice(0, -3).replace(/(.)\1$/, "$1");
    if (word.length > 3 && /[^s]s$/.test(word)) return word.slice(0, -1);
    return word;
  }
  // A finger that slipped to the next key, or one vowel for another. "stone" isn't a mistyped "store".
  var KEYS = "qwertyuiop asdfghjkl  zxcvbnm";
  function slip(a, b) {
    var x = KEYS.indexOf(a), y = KEYS.indexOf(b);
    return "aeiou".indexOf(a) > -1 && "aeiou".indexOf(b) > -1 || Math.abs(x % 11 - y % 11) < 2 && Math.abs(Math.floor(x / 11) - Math.floor(y / 11)) < 2;
  }
  // How many letters are wrong, left out, too many or swapped. Stops counting above two.
  function off(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    var older = [], old = [], row = [], i, j;
    for (j = 0; j <= b.length; j++) old[j] = j;
    for (i = 1; i <= a.length; i++) {
      row = [i];
      for (j = 1; j <= b.length; j++) {
        row[j] = Math.min(old[j] + 1, row[j - 1] + 1, old[j - 1] + (a[i - 1] === b[j - 1] ? 0 : slip(a[i - 1], b[j - 1]) ? 1 : 2));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], older[j - 2] + 1);
      }
      older = old; old = row;
    }
    return row[b.length];
  }
  function Mind(know) {
    var same = {}, idle = {}, vocabulary = {}, often = {}, all = [], talk = [], tongues = { German: {}, Spanish: {} };
    know.filler.split(" ").forEach(function (w) { idle[w] = 1; });
    know.de.split(" ").forEach(function (w) { tongues.German[w] = 1; });
    know.es.split(" ").forEach(function (w) { tongues.Spanish[w] = 1; });
    Object.keys(know.words).forEach(function (one) { same[one] = one; same[trim(one)] = one; know.words[one].split(" ").forEach(function (w) { same[w] = one; same[trim(w)] = same[trim(w)] || one; }); });
    function word(w) { return same[w] || same[trim(w)] || trim(w); }
    function useful(text, german) {
      // "die" is a small word in German and a big one in English
      var words = (german ? plain(text) : plain(text).replace(/\bdie\b/g, "death")).split(" ").filter(Boolean), kept = words.filter(function (w) { return !idle[w]; });
      return (kept.length ? kept : words).map(word).filter(function (w, i, a) { return a.indexOf(w) === i; });
    }
    know.doors.forEach(function (door) {
      door.of.forEach(function (one, i) {
        var ways = [one.q].concat(one.ask).map(function (way) { return useful(way); }), mine = {};
        ways.forEach(function (way) { way.forEach(function (w) { mine[w] = 1; }); });
        Object.keys(mine).forEach(function (w) { often[w] = (often[w] || 0) + 1; });
        all.push({ e: one, ways: ways, raw: [one.q].concat(one.ask).map(function (way) { return plain(way).split(" "); }), door: door, n: i });
      });
    });
    know.talk.forEach(function (one) { talk.push({ t: one, ways: one.ask.map(plain) }); });
    var care = know.care.ask.map(plain);
    Object.keys(often).concat(Object.keys(same), Object.keys(idle)).forEach(function (w) { vocabulary[w] = 1; });
    talk.map(function (one) { return one.ways; }).concat([care]).forEach(function (ways) { ways.join(" ").split(" ").forEach(function (w) { vocabulary[w] = 1; }); });
    var words = Object.keys(vocabulary);
    function weight(w) { return often[w] ? Math.log(1 + all.length / often[w]) : 2; }
    // A word nobody knows is taken for the nearest one that somebody does.
    function mend(w) {
      if (w.length < 4 || vocabulary[w] || vocabulary[trim(w)] || /\d/.test(w)) return w;
      var most = w.length < 7 ? 1 : 2, found = w, best = most + 1;
      words.forEach(function (v) {
        if (v.length < 4 || (v[0] !== w[0] && v[1] !== w[1])) return;
        if (w.length === 4 && v.length === 4 && w.split("").sort().join("") !== v.split("").sort().join("")) return;     // "wood" isn't "good"
        var d = off(w, v) + (v[0] === w[0] ? 0 : 0.5);
        if (d >= 2 && Math.abs(w.length - v.length) > 1) return;      // "princess" isn't "prices"
        if (d < best) { best = d; found = v; }
      });
      return found;
    }
    function find(text) {
      var typed = plain(text).split(" ").filter(Boolean), clean = typed.map(mend).join(" ");
      var tongue = ["German", "Spanish"].filter(function (name) {
        var n = typed.filter(function (w) { return tongues[name][w]; }).length;
        return n > 1 || (n === 1 && typed.length < 4);
      })[0] || "";
      // Somebody who isn't well comes before everything else, and it stays in the browser.
      if ([typed.join(" "), clean].some(function (words) { return care.some(function (way) { return (" " + words + " ").indexOf(" " + way + " ") > -1; }); })) return { sure: 1, care: know.care, near: [], tongue: "" };
      var command = /^\s*\/([a-z]+)/i.exec(text);
      if (command) {
        var rule = new RegExp("(^|\\s)/" + command[1].toLowerCase() + "\\b");
        var says = all.filter(function (one) { return rule.test(typeof one.e.a === "string" ? one.e.a : Object.keys(one.e.a).map(function (k) { return one.e.a[k]; }).join(" ")); })[0];
        if (says) return { sure: 1, e: says.e, near: [says.e], tongue: "" };
        var fun = talk.filter(function (one) { return one.ways.indexOf(command[1].toLowerCase()) > -1; })[0];
        return { sure: 1, talk: fun ? fun.t : know.slash, near: [], tongue: "" };
      }
      var chat = null;
      talk.forEach(function (one) {
        one.ways.forEach(function (way) {
          var close = way === clean ? 2 : 0;
          if (!close && way.length > 5 && (" " + clean + " ").indexOf(" " + way + " ") > -1) close = way.length / clean.length;
          if (close > 0.45 && (!chat || close > chat.close)) chat = { close: close, t: one.t };
        });
      });
      var asked = useful(clean, tongue === "German"), spoken = clean.split(" "), whole = asked.reduce(function (n, w) { return n + weight(w); }, 0);
      var found = all.map(function (one) {
        var best = 0;
        one.ways.forEach(function (way, i) {
          var hit = 0, size = 0, raw = one.raw[i];
          way.forEach(function (w) { size += weight(w); if (asked.indexOf(w) > -1) hit += weight(w); });
          best = Math.max(best, hit / (0.5 * size + 0.5 * whole) + (hit === size && size ? 0.04 : 0) +
            // between two that fit alike, the small words count, too
            (hit ? 0.12 * raw.filter(function (w) { return spoken.indexOf(w) > -1; }).length / Math.max(raw.length, spoken.length) : 0));
        });
        return { e: one.e, sure: best };
      }).sort(function (a, b) { return b.sure - a.sure; });
      function best(least, n) { return found.filter(function (one) { return one.sure > least; }).slice(0, n).map(function (one) { return one.e; }); }
      var top = found[0], near = best(0.18, 3);
      if (chat && (chat.close === 2 || chat.close > top.sure)) return { sure: 1, talk: chat.t, near: near, tongue: tongue };
      return { sure: top.sure, e: top.sure >= 0.64 ? top.e : null, near: near, notes: best(0.08, 8), tongue: tongue };
    }
    function after(e) {
      var mine = all.filter(function (one) { return one.e === e; })[0], of = mine ? mine.door.of : [];
      return of.slice(mine ? mine.n + 1 : 0).concat(of.slice(0, mine ? mine.n : 0));
    }
    function byId(id) { return (all.filter(function (one) { return one.e.id === id; })[0] || {}).e; }
    return { find: find, after: after, byId: byId };
  }

  // ---- What the city says right now. -----------------------------------------------------------------------------------------------------

  var lights = "";
  KRP.onStatus(function (status, said) { lights = said.says; });
  function link(name) { var v = String(site[name] || "").trim(); return /^https:\/\/[^\s"<>]+$/.test(v) ? v : ""; }
  function left(until) {
    var minutes = Math.max(1, Math.round((until - Date.now()) / 60000)), days = Math.floor(minutes / 1440), hours = Math.floor(minutes % 1440 / 60);
    if (days) return KRP.many(days, "day") + (hours ? " and " + KRP.many(hours, "hour") : "");
    return hours ? KRP.many(hours, "hour") + (minutes % 60 ? " and " + KRP.many(minutes % 60, "minute") : "") : KRP.many(minutes, "minute");
  }
  function when(time) {
    return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date(time)) + " at " +
      new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(time));
  }
  function status(fn) { return KRP.ask("/api/status").then(function (s) { return fn(s.ok && s.state ? s : {}); }); }
  function board(id) { return KRP.ask("/api/boards").then(function (b) { return ((b.boards || []).filter(function (one) { return one.id === id; })[0] || {}).rows || []; }); }
  var SILENT = "No word from the city right now. Ask me again in a minute.";
  var live = {
    address: function () {
      var java = String(site.java || "").trim(), bedrock = String(site.bedrock || "").trim(), port = String(site.bedrockPort || "").trim();
      if (!java && !bedrock) return "The address appears on this site before we open.";
      return (java ? "\nJava: " + java : "") + (bedrock ? "\nBedrock: " + bedrock + (port ? ", port " + port : "") : "");
    },
    bedrock: function () {
      var bedrock = String(site.bedrock || "").trim(), port = String(site.bedrockPort || "").trim();
      return bedrock ? "The address is " + bedrock + (port ? ", port " + port : "") + "." : "The address appears on this site before we open.";
    },
    opens: function () {
      var phase = KRP.phase(), opens = Date.parse(site.opens || ""), beta = Date.parse(site.beta || "");
      if (!opens) return "Soon. The day will stand on the start page.";
      if (phase === "first" || phase === "open") return "It is open. You need to be on the list, and that is free.";
      return "In " + left(opens) + ", " + (site.opensSays || "at the hour on the start page") + ". Where you are that is " + when(opens) + ". " +
        (phase === "beta" ? "Members are in already." : beta ? "Members are in from " + when(beta) + "." : "");
    },
    city: function () { return status(function (s) { KRP.redraw(); return (s.state ? lights : KRP.phase() === "before" ? "It isn't open yet. " + live.opens() : SILENT) + (s.state === "open" && s.smooth ? " It runs " + s.smooth + "." : ""); }); },
    who: function () {
      return status(function (s) {
        if (typeof s.players !== "number") return KRP.phase() === "before" ? "Nobody yet. The city isn't open." : SILENT;
        return (s.players ? KRP.many(s.players, "person is", "people are") + " in the city" : "Nobody. You would have the whole city to yourself") + (s.seats ? ", and there is room for " + s.seats + " in all" : "") + "." +
          (s.waiting ? " " + KRP.many(s.waiting, "waits", "wait") + " on the roof." : "");
      });
    },
    now: function () {
      return status(function (s) {
        if (!s.state || s.state === "asleep") return KRP.phase() === "before" ? "Nothing yet. The city isn't open." : SILENT;
        var on = (s.now || []).slice(0, 3).map(function (one) { return one.name + (one.ends && one.ends * 1000 - Date.now() < 86400000 ? ", until " + KRP.clock(one.ends) : ""); });
        return on.length ? "Right now: " + on.join(". Also ") + "." : "Nothing big right now. A new event has its chance every half hour.";
      });
    },
    top: function () {
      return Promise.all([board("krp_net_worth"), board("krp_level")]).then(function (both) {
        var rich = both[0][0], high = both[1][0];
        if (!rich && !high) return "Nobody has made it onto the boards yet. There is room at the top.";
        return (rich ? "The richest is " + rich.name + ", with " + rich.value + ". The police have seen the list, too. " : "") + (high ? "The highest level is " + high.name + "'s: " + high.value.replace(/^Level /, "") + "." : "");
      });
    },
    // The launch offer and a code for a few days, if site.js has them. Otherwise nothing, and he says that he knows of none.
    sale: function () {
      var h = site.holiday || {}, now = Date.now(), from = Date.parse(h.codeFrom || h.from || ""), until = Date.parse(h.until || ""), offer = live.offer();
      var code = h.code && h.percent > 0 && now >= Date.parse(h.from || "") && now < until;
      return (offer ? "Yes. " + offer : "") + (code ? (offer ? " And the code " : "Yes. The code ") + h.code + " takes " + h.percent + "% off, " + (now < from ? "from " + when(from) : "until " + when(until)) + " your time." : "");
    },
    offer: function () {
      var o = site.offer || {}, now = Date.now();
      return now >= Date.parse(o.from || "") && now < Date.parse(o.until || "") ? "The launch offer runs until " + when(Date.parse(o.until)) + " your time: half the price and twice the coins, with Gil+ for the first month. The store shows what counts." : "";
    },
    discord: function () { return link("discord") ? "Here is the way." : "The link comes here before we open."; }
  };
  function told(e) {
    var a = e.a;
    if (typeof a !== "string") a = a[Object.keys(a).filter(function (days) { return days.split(" ").indexOf(KRP.phase()) > -1; })[0]] || "";
    if (!e.live) return Promise.resolve(a);
    return Promise.resolve(live[e.live]()).then(function (more) {
      // The address goes first: whoever asks for it may have a keyboard over half of the window.
      return more.charAt(0) === "\n" ? more.trim() + "\n" + a : (a + " " + more).trim();
    });
  }

  // ---- He leads. ----------------------------------------------------------------------------------------------------------------------------

  var pages = {};
  // "jobs" is a part of a page, "jobs~the bank" the piece of it with that heading.
  function there(place) {
    var node = document.getElementById(place.split("~")[0]), word = place.split("~")[1];
    if (!node || !node.getClientRects().length) return null;
    var head = word && Array.prototype.filter.call(node.querySelectorAll("h3, summary"), function (one) { return one.textContent.toLowerCase().indexOf(word.toLowerCase()) > -1 && one.getClientRects().length; })[0];
    return head ? head.closest("li, article, details, .door") || head.parentNode : node;
  }
  // The first of these places that exists: pages and doors come and go.
  function place(places) {
    return (places || []).reduce(function (found, where) {
      return found.then(function (had) {
        if (had) return had;
        var file = where.split("#")[0], id = where.split("#")[1] || "";
        if (file === page) return !id || there(id) ? { file: file, id: id } : null;
        pages[file] = pages[file] || fetch(here + file, { credentials: "same-origin" }).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; });
        return pages[file].then(function (text) { return text && (!id || text.indexOf('id="' + id.split("~")[0] + '"') > -1) ? { file: file, id: id } : null; });
      });
    }, Promise.resolve(null));
  }
  function light(id) {
    var node = id ? there(id) : document.querySelector("main"), end;
    if (!node) return;
    var door = node.closest("details");
    if (door) door.open = true;
    if (/^H[1-6]$/.test(node.tagName)) node = node.closest("section, article, li") || node;
    // A heading in the middle of a text: with everything that is said under it.
    end = node;
    if (/^H[1-6]$/.test(node.tagName)) while (end.nextElementSibling && !/^H[1-3]$/.test(end.nextElementSibling.tagName)) end = end.nextElementSibling;
    function area() {
      var a = node.getBoundingClientRect(), z = end.getBoundingClientRect(), room = end === node ? 0 : 16;
      return { left: a.left - room, right: a.right + room, top: a.top - room, height: z.bottom - a.top + 2 * room };
    }
    var r = area();
    node.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: r.height > window.innerHeight * 0.7 ? "start" : "center" });
    act("point", 3.2);
    var last = null, same = 0;
    (function wait(tries) {
      var top = node.getBoundingClientRect().top;
      same = last !== null && Math.abs(top - last) < 1 ? same + 1 : 0;
      last = top;
      if (same < 3 && tries) return void setTimeout(function () { wait(tries - 1); }, 60);
      r = area();
      var frame = el("div", { "class": "waku-light", "aria-hidden": "true" }), edge = Math.max(0, r.left);
      frame.style.cssText = "left:" + (edge + window.scrollX) + "px;top:" + (r.top + window.scrollY) + "px;width:" + (Math.min(root.clientWidth, r.right) - edge) + "px;height:" + r.height + "px";
      document.body.append(frame);
      setTimeout(function () { frame.remove(); }, 2700);
      if (!node.hasAttribute("tabindex")) node.setAttribute("tabindex", "-1");
      node.classList.add("waku-shown");
      node.focus({ preventScroll: true });
    })(50);
  }
  function lead(to) {
    if (to.file !== page) {
      kept.lead = to.id || "top of the page"; keep();
      location.href = here + to.file + (to.id ? "#" + to.id.split("~")[0] : "");
      return;
    }
    shutWindow(true);           // it would lie on what he shows; what was said is still there when it opens again
    var id = to.id.split("~")[0];
    if (id && location.hash !== "#" + id) location.hash = id;       // the pages' own scripts open a door by its address
    light(to.id);
  }

  // ---- The window. ----------------------------------------------------------------------------------------------------------------------------

  var mind = null, ai = { on: false }, saying = 0, last = null, done = null;
  function loud() { try { return window.City && window.City.loud && window.City.audio ? window.City.audio() : null; } catch (e) { return null; } }
  function tick() {
    var a = loud();
    if (!a) return;
    try {
      var o = a.ctx.createOscillator(), g = a.ctx.createGain(), t = a.ctx.currentTime;
      o.type = "square"; o.frequency.value = 300 + Math.random() * 90;
      g.gain.setValueAtTime(0.018, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      o.connect(g); g.connect(a.out); o.start(t); o.stop(t + 0.04);
    } catch (e) { /* no sound, then */ }
  }
  function line(text, mine) {
    var p = el("p", { text: text }), item = el("li", { "class": mine ? "mine" : "" }, el("span", { "class": "hide", text: mine ? "You: " : "Waku: " }), p);
    list.append(item);
    while (list.children.length > 30) list.firstChild.remove();
    down();
    return p;
  }
  function note(text, mine) { kept.log.push([mine ? 1 : 0, text]); kept.log = kept.log.slice(-16); keep(); }
  // Letter by letter to look at, once and whole to listen to.
  function say(text, silent) {
    if (done) done();
    note(text, false);
    var p = line(text, false), start = performance.now(), shown = -1, turnOf = ++saying;
    if (!silent) { ear.textContent = ""; setTimeout(function () { ear.textContent = text; }, 50); setTimeout(function () { if (turnOf === saying) ear.textContent = ""; }, 6000); }
    if (calm()) return;
    var on = el("span"), rest = el("span", { "class": "unsaid", "aria-hidden": "true", text: text });
    p.replaceChildren(on, rest);
    speaking = true;
    done = function () { done = null; speaking = mouth = false; p.textContent = text; wake(); };
    (function type() {
      if (turnOf !== saying || !done) return;
      var n = Math.floor((performance.now() - start) / 1000 * 62);
      if (n >= text.length) return done();
      if (n !== shown) {
        if (n % 3 === 0 && /\w/.test(text[n])) tick();
        shown = n; mouth = n % 7 < 4 && /\w/.test(text[n]);
        on.textContent = text.slice(0, n); rest.textContent = text.slice(n);
        stir = performance.now(); run();
      }
      City.frame(type);
    })();
  }
  // To the end of what was said, but never past the first line of the newest.
  function down() {
    var newest = list.lastElementChild;
    list.scrollTop = newest && newest.offsetHeight > list.clientHeight - 12 ? newest.offsetTop - list.offsetTop - 6 : list.scrollHeight;
  }
  // At most four buttons: where it leads first, then what one might ask next.
  function offer(questions, first) {
    quick.replaceChildren();
    quick.scrollLeft = 0;
    (first || []).concat(questions.map(function (e) { return { text: e.q, fn: function () { ask(e.q, e); } }; })).slice(0, 4).forEach(function (one, i) {
      var button = one.href ? el("a", { "class": "key" + (one.hot ? " key-hot" : ""), href: one.href, rel: "noopener", text: one.text }) : el("button", { type: "button", "class": "key" + (one.hot ? " key-hot" : ""), text: one.text });
      if (one.fn) button.addEventListener("click", one.fn);
      button.style.animationDelay = i * 50 + "ms";
      quick.append(button);
    });
    down();
  }
  function pick(ids) { return ids.map(function (id) { return mind.byId(id); }).filter(Boolean); }
  function starters() {
    var phase = KRP.phase();
    return pick(phase === "before" || phase === "beta" ? ["opens", "tester", "join", "what"] : ["join", "what", "first", "cost"]);
  }
  function more(e, n) {
    return mind.after(e).filter(function (one) { return kept.asked.indexOf(one.id) < 0; }).slice(0, n);
  }
  function answer(e, hello) {
    kept.asked.push(e.id); kept.asked = kept.asked.slice(-40);
    last = e;
    return Promise.all([told(e), place(e.go)]).then(function (got) {
      if (last !== e) return;
      var first = [], discord = link("discord");
      if (got[1]) first.push({ text: got[1].file === "store.html" && page !== "store.html" ? "To the store" : "Take me there", hot: true, fn: function () { lead(got[1]); } });
      if (e.live === "discord" && discord) first.unshift({ text: "Discord", href: discord });
      mood = "";
      say((hello || "") + got[0]);
      offer(more(e, 4 - first.length), first);
    });
  }
  function lost(text, found) {
    act("shrug", 1.5);
    var discord = link("discord");
    say("That one I don't know. " + (found.near.length ? "Did you mean one of these?" : "Try one of these.") + (discord ? " Or ask on our Discord, somebody there does." : ""));
    offer(found.near.length ? found.near : starters().slice(0, 3), discord ? [{ text: "Discord", href: discord }] : []);
    if (discord) quick.append(quick.firstChild);        // the questions first
    if (ai.there) KRP.ask("/api/waku", { missed: text.slice(0, 200) });
  }
  function ask(text, known) {
    text = String(text).trim().slice(0, 400);
    if (!text) return;
    if (done) done();
    quick.replaceChildren();
    line(text, true);
    note(text, true);
    var found = known ? { sure: 1, e: known, near: [], tongue: "" } : mind.find(text), began = performance.now();
    act("think", 11);
    last = found;
    function pause(fn) { setTimeout(function () { if (last === found) fn(); }, calm() ? 0 : Math.max(0, (known ? 350 : 620) - (performance.now() - began))); }
    if (found.care) {
      return pause(function () {
        mood = "";
        say(found.care.say);
        offer([], [{ text: found.care.link[0], href: found.care.link[1], hot: true }]);
      });
    }
    if (found.talk) {
      return pause(function () {
        var now = found.talk.live && live[found.talk.live](), says = now ? [now] : ai.on && found.talk.ai || found.talk.say, n = kept.jokes = (kept.jokes || 0) + 1;
        mood = "";
        if (found.talk.leave) kept.gone = true;         // for this visit; say() keeps it
        act(found.talk.do, found.talk.do === "dance" ? 4 : 1.6);
        say((found.tongue ? "Sorry, I only do English. " : "") + says[n % says.length]);
        offer(found.near.length > 1 && says.length < 2 ? found.near : starters());
      });
    }
    var hello = found.tongue ? "My " + found.tongue + " is for ordering coffee, so in English: " : "";
    function prepared() { pause(function () { if (found.e) answer(found.e, hello); else lost(text, found); }); }
    if (!ai.on || found.sure >= 0.85) return prepared();
    // Nothing that fits well: the service asks the AI, with the nearest answers as all it may use. Whatever goes wrong, he knows what he knows.
    var before = kept.turns || [];
    var late = new Promise(function (over) { setTimeout(function () { over({ ok: false }); }, 10500); });
    Promise.race([late, KRP.ask("/api/waku", { ask: text, day: KRP.phase(), near: found.notes.map(function (e) { return e.id; }), before: before })]).then(function (got) {
      if (last !== found) return;
      if (!got.ok || !got.say) return prepared();
      kept.turns = before.concat([{ q: text, a: got.say, mark: got.mark }]).slice(-3);
      mood = "";
      say(String(got.say));
      offer(found.near);
    });
  }

  function layout() {
    if (at !== "open") return;
    var v = window.visualViewport, height = v ? v.height : window.innerHeight, under = beneath();
    win.style.bottom = win.style.height = "";
    if (small()) {
      // A sheet over the lower two thirds. With the keyboard out it takes what is left, and he goes when there is no room for his head.
      var tight = height < 400;
      win.style.bottom = under + "px";
      win.style.height = Math.round(Math.min(window.innerHeight * 0.66, height - (tight ? 6 : 108))) + "px";
      body.parentNode.classList.toggle("tight", tight);
    } else {
      body.parentNode.classList.remove("tight");
      if (under) { win.style.bottom = under + 8 + "px"; win.style.height = Math.min(560, height - (v && v.height < window.innerHeight ? 16 : under + 16)) + "px"; }
    }
    down();
    stand("open");
  }
  function others(off) {
    // On a phone the sheet is all there is: what lies behind it can't be reached until it is gone.
    Array.prototype.forEach.call(document.body.children, function (node) {
      if (node === body.parentNode || node === win || node === veil || node.tagName === "SCRIPT") return;
      if (off) { if (!node.inert) { node.inert = true; node.dataset.wakuInert = ""; } } else if ("wakuInert" in node.dataset) { node.inert = false; delete node.dataset.wakuInert; }
    });
  }
  function know() {
    if (mind) return Promise.resolve(true);
    return Promise.all([
      fetch(here + "waku.json").then(function (r) { return r.json(); }),
      KRP.ask("/api/waku")
    ]).then(function (got) {
      mind = Mind(got[0]);
      ai = { there: got[1].ok, on: got[1].ok && got[1].ai === true };
      return true;
    }).catch(function () { return false; });
  }
  function openWindow(question, resumed) {
    hush(); quiet(true);
    if (at === "open") { if (question) ask(question); return; }
    know().then(function (ok) {
      if (at === "open") return;
      if (win.show) win.show(); else win.setAttribute("open", "");
      at = "open";
      key.setAttribute("aria-expanded", "true");
      key.setAttribute("aria-label", "Close the chat with Waku");
      kept.open = true; kept.gone = false; keep();
      veil.hidden = !small();
      if (small()) { others(true); win.setAttribute("aria-modal", "true"); }
      layout();
      if (!resumed) act("jump", 0.62);
      aiLine.hidden = !ai.on;
      if (!list.children.length) kept.log.forEach(function (one) { line(one[1], one[0]); });
      if (!ok) { say("I left my notes somewhere. Try again in a minute."); return; }
      if (!resumed) { if (matchMedia("(pointer: fine)").matches) field.focus({ preventScroll: true }); else win.querySelector("h2").focus({ preventScroll: true }); }
      if (question) return ask(question);
      if (!kept.log.length) say(KRP.phase() === "before" ? "I'm Waku. The city isn't open yet, so I have time. What do you want to know?" : "I'm Waku. I know my way around here. What do you want to know?");
      if (!quick.children.length) {
        var then = kept.asked.length ? more(mind.byId(kept.asked[kept.asked.length - 1]), 4) : [];
        offer(then.length > 1 ? then : starters());
      }
    });
  }
  function shutWindow(leading) {
    if (at !== "open") return;
    if (done) done();
    last = null;
    if (win.close) win.close(); else win.removeAttribute("open");
    win.removeAttribute("aria-modal");
    veil.hidden = true;
    others(false);
    body.parentNode.classList.remove("tight");
    at = "away";
    key.setAttribute("aria-expanded", "false");
    key.setAttribute("aria-label", "Ask Waku");
    kept.open = false; keep();
    if (!leading) key.focus({ preventScroll: true });
    mood = "";
    settle();
  }

  // ---- He comes. ----------------------------------------------------------------------------------------------------------------------------------

  function build(skin) {
    var canvas = el("canvas", { "class": "waku-body", "aria-hidden": "true" }), dense = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = WIDE * dense; canvas.height = HIGH * dense;
    canvas.style.width = WIDE + "px"; canvas.style.height = HIGH + "px";
    draw = Pen(canvas, skin);
    if (!draw) return;
    canvas.addEventListener("webglcontextlost", function () { draw = null; box.remove(); });
    body = canvas;
    key = el("button", { type: "button", "class": "waku-key", "aria-haspopup": "dialog", "aria-expanded": "false", "aria-label": "Ask Waku" });
    plate = el("span", { "class": "waku-plate", "aria-hidden": "true", text: "Waku" });
    var talk = el("button", { type: "button", "class": "waku-says", text: page === "store.html" ? "Something unclear? Ask me." : "Lost? Ask me." });
    var gone = el("button", { type: "button", "class": "waku-gone", "aria-label": "Don't show this again" });
    bubble = el("div", { "class": "waku-bubble", hidden: "" }, talk, gone);
    var box = el("aside", { "class": "waku", "aria-label": "Waku, who answers questions", "data-at": "away" }, canvas, plate, key, bubble);

    win = el("dialog", { "class": "waku-win", "aria-labelledby": "waku-h" });
    aiLine = el("p", { "class": "waku-ai", hidden: "", text: "An AI answers here. It can be wrong." });
    var close = el("button", { type: "button", "class": "key", text: "Close" });
    list = el("ol", { "class": "waku-log", tabindex: "0", "aria-label": "What was said" });
    quick = el("div", { "class": "waku-quick buttons" });
    field = el("input", { id: "waku-ask", type: "text", maxlength: "400", autocomplete: "off", enterkeyhint: "send", placeholder: "Ask me anything" });
    var form = el("form", { "class": "waku-form" }, el("label", { "class": "hide", "for": "waku-ask", text: "Your question to Waku" }), field, el("button", { "class": "key key-hot", text: "Ask" }));
    ear = el("p", { "class": "hide", role: "status" });
    win.append(el("div", { "class": "waku-top" }, el("h2", { id: "waku-h", tabindex: "-1", text: "Waku" }), aiLine, close), list, quick, form, ear);
    veil = el("div", { "class": "waku-veil", hidden: "" });
    document.body.append(veil, win, box);
    root.classList.add("waku-here");

    key.addEventListener("click", function () {
      if (at === "open") return shutWindow();
      openWindow();
    });
    key.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { know(); if (at !== "open" && !mood) act("nod", 0.5); } });
    key.addEventListener("focus", function () { if ((at === "side" || at === "away") && key.matches(":focus-visible")) stand("up"); });
    key.addEventListener("blur", function () { if (at === "up") settle(); });
    talk.addEventListener("click", function () { openWindow(); });
    gone.addEventListener("click", function () { hush(true); key.focus({ preventScroll: true }); });
    close.addEventListener("click", function () { shutWindow(); });
    veil.addEventListener("click", function () { shutWindow(); });
    list.addEventListener("click", function () { if (done) done(); });
    field.addEventListener("input", function () { nodding = performance.now() + 700; wake(); });
    form.addEventListener("submit", function (e) { e.preventDefault(); var text = field.value; if (!text.trim() || !mind) return; field.value = ""; ask(text); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && at === "open" && !document.querySelector("dialog[open]:not(.waku-win)")) { e.preventDefault(); shutWindow(); }
      else wake();
    });
    document.addEventListener("pointermove", look, { passive: true });
    document.addEventListener("pointerdown", look, { passive: true });
    window.addEventListener("scroll", scrolled, { passive: true });
    // The page can change under him without being scrolled: a door opens, a dialog comes.
    document.addEventListener("click", function () { if (at !== "open") { clearTimeout(settling); settling = setTimeout(settle, 350); } });
    new MutationObserver(function () { if (at !== "open") settle(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
    function resized() { if (at === "open") { veil.hidden = !small(); if (!small()) others(false); layout(); } else { clearTimeout(settling); settling = setTimeout(settle, 150); } }
    window.addEventListener("resize", resized);
    if (window.visualViewport) { window.visualViewport.addEventListener("resize", resized); window.visualViewport.addEventListener("scroll", function () { if (at === "open") layout(); }); }
    document.addEventListener("visibilitychange", function () { before = 0; if (!document.hidden) wake(); });
    less.addEventListener("change", wake);

    var s = sizes();
    now = { x: WIDE / 2 - s.edge - s.half, y: FEET + 34 * s.unit, unit: s.unit };
    lastTop = window.scrollY; came = performance.now();
    // He was leading somebody here.
    var to = kept.lead, was = kept.open;
    kept.lead = null; keep();
    if (was && !to && window.innerWidth >= 1100) openWindow("", true); else { kept.open = false; keep(); settle(); }
    if (to) setTimeout(function () { light(to === "top of the page" ? "" : to); }, 250);
    window.Waku = { open: openWindow, find: function (text) { return know().then(function () { return mind.find(text); }); } };
  }

  function come() {
    // The privacy page has a sentence about the AI that only counts while it is on.
    var clause = document.querySelector("[data-waku-ai]");
    if (clause) KRP.ask("/api/waku").then(function (got) { clause.hidden = !(got.ok && got.ai === true); });
    var skin = new Image(), css = el("link", { rel: "stylesheet", href: here + "waku.css" }), wait = 2;
    function one() { if (--wait === 0) build(skin); }
    skin.onload = css.onload = one;
    document.head.append(css);
    skin.src = here + "img/waku-skin.png";
  }
  function soon() { if (window.requestIdleCallback) window.requestIdleCallback(come, { timeout: 2500 }); else setTimeout(come, 400); }
  if (document.readyState === "complete") soon(); else window.addEventListener("load", soon);
})();
