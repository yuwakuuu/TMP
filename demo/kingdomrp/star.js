// The star: gold blocks, 15 by 15, that turn like something one collects. The site's one sign for waiting, and good to hit.
//
//   KrpStar.show(place, {size, speed, count, lit, shape})   puts `count` stars (1) of `size` pixels (64) into `place`. speed: turns in
//                                                    four seconds (1). lit: how much of it shines from the start (1)
//                                                    shape: "head" is the villager of Gil+ instead of the star; he looks to and fro
//     gives back  hit(n)       jumps, spins once, throws a few blocks. Without a number all of them do
//                 burst(n)     falls to pieces for good, takes a second
//                 fill(k, n)   the blocks light up from below, 0 to 1: how far something has loaded
//                 turn(a, by)  turns on from this angle (radians; 0 looks at you), `by` radians a second faster at first
//                 stop()       takes the stars out again
//   KrpStar.calm()             true when less motion is wanted
//   KrpStar.wait(promise)      the star in the corner, when it takes longer than a quarter of a second
//
// All stars share one WebGL canvas and are copied from there. They sleep when nobody sees them. With "less motion" they stand
// still; without WebGL a picture of the star (img/star.webp) stands in.
window.KrpStar = (function () {
  "use strict";
  var ART = "0080 01c0 01c0 03e0 03e0 7fff 3ffe 1ffc 0ff8 0ff8 0ff8 1ffc 1f7c 1e3c 180c".split(" ").map(function (row) { return parseInt(row, 16); });
  var ROOM = 2.4;            // the canvas is that much larger than the star: room for what flies off
  var STILL = -0.55;         // how it stands when nothing may move
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var root = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, "") : "";
  var stars = [], running = false, last = 0;

  // ---- The blocks. ----------------------------------------------------------------------------------------------------

  // For each side of a block: where it looks, what is right and what is up on it.
  var SIDES = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]];
  function there(x, y) { return y >= 0 && x >= 0 && ART[y] >> (14 - x) & 1; }
  // Three blocks thick at the rim, four inside, so there is a step of half a block all round.
  function thick(x, y) { return !there(x, y) ? 0 : there(x - 1, y) && there(x + 1, y) && there(x, y - 1) && there(x, y + 1) ? 2 : 1.5; }

  // The villager of Gil+, seen from the front: b brow, w and e the eye, n nose. The nose stands out by two blocks and hangs below the chin.
  var FACE = "........ ........ ........ ........ ........ .bbbbbb. .we..ew. ...nn... ...nn... ...nn... ...nn...".split(" "), PART = { ".": 4, n: 4, b: 1, w: 2, e: 3 };
  function head(side) {
    var all = {}, list = [], big = 1.32, from = 0;
    function put(x, y, z, part) { all[x + "," + y + "," + z] = 1; list.push([x, y, z, part]); }
    for (var y = 0; y < 10; y++) for (var x = 0; x < 8; x++) for (var z = 0; z < 8; z++) if (!x || !y || !z || x === 7 || y === 9 || z === 7) put(x, y, z, z === 7 ? PART[FACE[y][x]] : 4);
    FACE.forEach(function (row, y) { [3, 4].forEach(function (x) { if (row[x] === "n") for (var z = y > 9 ? 7 : 8; z < 10; z++) put(x, y, z, 4); }); });
    return function (out, loose) {
      from = out.length;
      list.forEach(function (one) {
        var x = one[0], y = one[1], z = one[2], seed = Math.abs(Math.sin(x * 12.7 + y * 31.1 + z * 7.3) * 4375.8) % 0.99;
        SIDES.forEach(function (s, way) {
          function free(a, b, c) { a += x; b = y - b; c += z; return !(all[a + "," + b + "," + c] || (a >= 0 && a < 8 && b >= 0 && b < 10 && c >= 0 && c < 8)); }
          if (loose) return side(way, x - 3.5, 4.8 - y, z - 3.5, -0.5, 0.5, seed + 15 + 32 * one[3]);
          if (!free(s[0], s[1], s[2])) return;
          var rim = (free(-s[3], -s[4], -s[5]) ? 1 : 0) + (free(s[6], s[7], s[8]) ? 2 : 0) + (free(s[3], s[4], s[5]) ? 4 : 0) + (free(-s[6], -s[7], -s[8]) ? 8 : 0);
          side(way, x - 3.5, 4.8 - y, z - 3.5, -0.5, 0.5, seed + rim + 32 * one[3]);
        });
      });
      for (var i = from; i < out.length; i += 12) [0, 1, 2, 6, 7, 8].forEach(function (k) { out[i + k] *= big; });
    };
  }

  function blocks() {
    var out = [], whole, parts = {}, he;
    // seed: a number of its own for each block, below 1. On top of it: 1, 2, 4, 8 for a rim on the left, above, on the right,
    // below, and 16 for the small step, which gets no black line.
    function side(way, x, y, z, from, to, seed) {
      var s = SIDES[way], half = [0.5, 0.5, (to - from) / 2];
      [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1].forEach(function (u, i, all) {
        if (i % 2) return;
        var v = all[i + 1];
        for (var k = 0; k < 3; k++) out.push((k === 2 ? (from + to) / 2 : 0) + (s[k] + s[k + 3] * (2 * u - 1) + s[k + 6] * (2 * v - 1)) * half[k]);
        out.push(s[0], s[1], s[2], x, y, z, s[5] ? u * (to - from) : u, s[8] ? v * (to - from) : v, seed);
      });
    }
    function each(fn) { for (var y = 0; y < 15; y++) for (var x = 0; x < 15; x++) if (there(x, y)) fn(x, y, x - 7, 7 - y, Math.abs(Math.sin(x * 12.7 + y * 31.1) * 4375.8) % 0.99); }
    each(function (x, y, cx, cy, seed) {
      var h = thick(x, y);
      var rim = [[-1, 0], [0, -1], [1, 0], [0, 1]].map(function (to) { return thick(x + to[0], y + to[1]) < h ? 1 : 0; });
      side(4, cx, cy, 0, -h, h, seed + rim[0] + 2 * rim[1] + 4 * rim[2] + 8 * rim[3]);
      side(5, cx, cy, 0, -h, h, seed + rim[2] + 2 * rim[1] + 4 * rim[0] + 8 * rim[3]);
      [[1, 0], [-1, 0], [0, -1], [0, 1]].forEach(function (to, way) {
        var other = thick(x + to[0], y + to[1]);
        if (!other) for (var z = -h; z < h; z++) side(way, cx, cy, 0, z, z + 1, seed);
        else if (other < h) { side(way, cx, cy, 0, -h, -other, seed + 16); side(way, cx, cy, 0, other, h, seed + 16); }
      });
    });
    whole = out.length / 12;
    // The same star once more as loose blocks, for when it flies apart.
    each(function (x, y, cx, cy, seed) {
      [-0.8, 0.8].forEach(function (cz, i) { for (var way = 0; way < 6; way++) side(way, cx, cy, cz, -0.5, 0.5, (seed + i * 0.37) % 0.99 + 15); });
    });
    parts.star = [0, whole, whole, out.length / 12 - whole];
    he = head(side);
    [0, 1].forEach(function (loose) { var at = out.length / 12; he(out, loose); (parts.head = parts.head || []).push(at, out.length / 12 - at); });
    parts.data = new Float32Array(out);
    return parts;
  }

  // v: height it jumps, width of the black line, seconds since it broke (or -1), pixels on a block's edge.  f: share of blocks
  // that fly, how much is lit. One unit is one block; the eye is 46 of them away.
  var VERTEX = "attribute vec3 q,n,c,t;uniform mat3 m;uniform vec4 v;uniform vec2 f;varying vec3 T;varying vec2 V;" +
    "void main(){vec3 a=q+sign(q)*v.y,N=n,g=vec3(0);" +
    "if(v.z>=0.){float z=fract(t.z),r=z*6.28,e=v.z*(3.+z*9.),C=cos(e),S=sin(e),h=fract(z*17.3);mat3 w=mat3(C,S,0,-S,C,0,0,0,1)*mat3(1,0,0,0,C,S,0,-S,C);" +
    "a=w*a*(z<f.x?clamp((1.15-v.z)*4.,0.,1.):0.);N=w*N;" +
    "g=(m*c*1.5+vec3(cos(r)*7.,8.+h*13.,sin(r)*5.))*v.z;g.y-=34.*v.z*v.z;}" +
    "vec3 p=m*c+g;a=m*a;p.y+=v.x;if(v.z>=0.)a*=clamp((" + (7.5 * ROOM - 1).toFixed(1) + "-max(abs(p.x),abs(p.y))*46./(46.-p.z))*.3,0.,1.);p+=a;N=m*N;float d=dot(N,vec3(0,0,46)-p);" +
    "vec3 L=vec3(-.5,.62,.6),G=normalize(N+m*vec3(c.xy*.022,0));" +
    "V=vec2(.17+.7*max(dot(N,L),0.)+(c.y-c.x)*.009+.5*pow(max(dot(G,vec3(-.28,.35,.895)),0.),70.),(c.y+7.5)/15.);T=t;" +
    "gl_Position=(v.y>0.?d>0.||mod(t.z,32.)>=16.:d<=0.)?vec4(3,3,3,1):vec4(p.xy*46./" + (7.5 * ROOM).toFixed(2) + ",-p.z/60.*(46.-p.z),46.-p.z);}";
  // The light comes in six steps of gold (or of stone, where it isn't lit), one step for each pixel of a block.
  var PIXEL = "precision highp float;uniform vec4 v;uniform vec2 f;varying vec3 T;varying vec2 V;" +
    "vec3 h(float r,float g,float b){return vec3(r,g,b)/255.;}" +
    "void main(){if(v.y>0.){gl_FragColor=vec4(.03,.025,.04,1);return;}" +
    "vec2 q=floor(T.xy*v.w);float b=floor(T.z),k=floor(b/32.),l=V.x+(fract(T.z)-.5)*(k>.5?.05:.13)+(k>.5?.13:0.),r=fract(sin(dot(q+floor(fract(T.z)*97.),vec2(12.99,78.23)))*4375.85);" +
    "if(v.w>1.){float e=v.w-1.5;if((q.x<.5&&mod(b,2.)>.5)||(q.y>e&&mod(b,4.)>1.5))l+=.2;else if((q.x>e&&mod(b,8.)>3.5)||(q.y<.5&&mod(b,16.)>7.5))l-=.17;" +
    "else if(v.w>2.)l+=q.x>e||q.y<.5?-.05:r>.92?.12:0.;}" +
    "float u=V.y-f.y;if(u<0.&&u>-.075&&f.y<1.)l+=.4;l=floor(clamp(l,0.,.99)*6.);" +
    "vec3 g=l<1.?h(94.,42.,10.):l<2.?h(156.,82.,16.):l<3.?h(217.,132.,24.):l<4.?h(255.,182.,40.):l<5.?h(255.,214.,92.):h(255.,244.,190.);" +
    "vec3 s=l<1.?h(20.,19.,26.):l<2.?h(33.,31.,41.):l<3.?h(48.,45.,58.):l<4.?h(64.,60.,76.):l<5.?h(85.,81.,95.):h(110.,106.,122.);" +
    "if(k>.5&&k<3.5)g=k<1.5?mix(h(46.,22.,8.),h(112.,62.,18.),l/5.):k<2.5?mix(h(196.,150.,70.),h(255.,250.,226.),l/5.):mix(h(4.,66.,34.),h(70.,222.,120.),l/5.);" +
    "gl_FragColor=vec4(u<0.?g:s,1);}";

  // ---- The one canvas that draws them all. ------------------------------------------------------------------------------

  var gl = null, glass = null, at = {}, mesh = null, broken = false;
  function ready() {
    if (gl || broken) return !!gl;
    try {
      glass = document.createElement("canvas");
      gl = glass.getContext("webgl", { alpha: true, antialias: true });
      mesh = mesh || blocks();
      var kit = gl.createProgram();
      [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, PIXEL]].forEach(function (one) {
        var part = gl.createShader(one[0]);
        gl.shaderSource(part, one[1]); gl.compileShader(part); gl.attachShader(kit, part);
      });
      gl.linkProgram(kit);
      if (!gl.getProgramParameter(kit, gl.LINK_STATUS)) throw 0;
      gl.useProgram(kit);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
      ["q", "n", "c", "t"].forEach(function (name, i) {
        var where = gl.getAttribLocation(kit, name);
        gl.enableVertexAttribArray(where);
        gl.vertexAttribPointer(where, 3, gl.FLOAT, false, 48, i * 12);
      });
      ["m", "v", "f"].forEach(function (name) { at[name] = gl.getUniformLocation(kit, name); });
      gl.enable(gl.DEPTH_TEST);
      // A phone that was away for long may take the canvas back: the next picture makes a new one.
      glass.addEventListener("webglcontextlost", function () { gl = null; });
    } catch (e) { gl = null; broken = true; }
    return !!gl;
  }
  // They stand side by side on the glass, so that one picture of it is enough for all.
  function draw(all) {
    var x = 0, y = 0, row = 0, wide = 0;
    all.forEach(function (star) {
      var side = star.canvas.width;
      if (x && x + side > 4096) { x = 0; y += row; row = 0; }
      star.x = x; star.y = y;
      x += side; row = Math.max(row, side); wide = Math.max(wide, x);
    });
    if (glass.width < wide || glass.height < y + row) { glass.width = Math.max(glass.width, wide); glass.height = Math.max(glass.height, y + row); }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    all.forEach(paint);
    gl.finish();       // without it some graphics cards hand over half a picture
    all.forEach(function (star) {
      var side = star.canvas.width;
      star.pen.clearRect(0, 0, side, side);
      star.pen.drawImage(glass, star.x, glass.height - star.y - side, side, side, 0, 0, side, side);
    });
  }
  function paint(star) {
    var side = star.canvas.width, block = star.size * star.ratio / 15, lean = 0.17;
    var c = Math.cos(star.angle), s = Math.sin(star.angle), C = Math.cos(lean), S = Math.sin(lean);
    gl.viewport(star.x, star.y, side, side);
    gl.uniformMatrix3fv(at.m, false, [c, S * s, -C * s, 0, C, S, s, -S * c, C * c]);
    var line = Math.max(1.5, Math.min(5, star.size * 0.026)) * star.ratio / block, pixels = block > 25 ? 8 : block > 8.5 ? 4 : block > 5 ? 2 : 1;
    function run(from, many, broke, share) {
      [0, line].forEach(function (ink) {
        gl.uniform4f(at.v, star.high, ink, broke, pixels);
        gl.uniform2f(at.f, share, star.shown);
        gl.drawArrays(gl.TRIANGLES, from, many);
      });
    }
    var part = mesh[star.shape];
    if (!star.gone) run(part[0], part[1], -1, 1);
    star.breaks.forEach(function (one) { run(part[2], part[3], one.since, one.share); });
  }

  function step(star, gone) {
    // With weight: it is slower while it looks at you, and hurries through the thin side.
    if (star.shape === "head") {
      // The villager looks to and fro, because a head from behind says nothing. After a hit he goes once round and looks at you again.
      star.time = (star.time || 0) + gone * star.speed; star.round = (star.round || 0) + gone * star.spin;
      if (star.spin < 3) star.round += (Math.round(star.round / 6.2832) * 6.2832 - star.round) * (1 - Math.exp(-4 * gone));
      star.angle = -0.12 + Math.sin(star.time * 1.7 - 0.42) * 0.72 + star.round;
    } else star.angle += gone * (star.speed * (1.57 - 0.75 * Math.cos(2 * star.angle)) + star.spin);
    star.spin *= Math.exp(-2.6 * gone);
    if (star.high || star.up) {
      star.up -= 105 * gone; star.high += star.up * gone;
      if (star.high <= 0) { star.high = 0; star.up = star.up < -14 ? -star.up * 0.34 : 0; }
    }
    star.shown += (star.lit - star.shown) * (1 - Math.exp(-10 * gone));
    if (Math.abs(star.lit - star.shown) < 0.004) star.shown = star.lit;
    star.breaks = star.breaks.filter(function (one) { one.since += gone; return one.since < 1.2; });
  }
  function frame(now) {
    var gone = Math.min(0.05, (now - last) / 1000), busy = false;
    last = now;
    var all = stars.filter(function (star) {
      if (!star.seen || (star.gone && !star.breaks.length && !star.late)) return false;
      if (calm.matches) { star.angle = star.shape === "head" ? -0.42 : STILL; star.shown = star.lit; star.breaks = []; star.high = 0; } else { step(star, gone); busy = true; }
      star.late = false;
      return true;
    });
    if (all.length && ready()) draw(all);
    running = busy;
    if (busy) City.frame(frame);
  }
  function wake() { if (!running) { running = true; last = performance.now(); City.frame(frame); } }
  var watch = "IntersectionObserver" in window ? new IntersectionObserver(function (all) {
    all.forEach(function (one) { stars.forEach(function (star) { if (star.box === one.target) star.seen = one.isIntersecting; }); });
    wake();
  }, { rootMargin: "80px" }) : null;

  // ---- What the pages use. ------------------------------------------------------------------------------------------------

  function style(node, has) { Object.keys(has).forEach(function (key) { node.style[key] = has[key]; }); return node; }
  function show(place, how) {
    how = how || {};
    var size = how.size || 64, mine = [];
    if (typeof place === "string") place = document.querySelector(place);
    for (var i = 0; i < (how.count || 1); i++) {
      var box = style(document.createElement("span"), { display: "inline-block", position: "relative", width: size + "px", height: size + "px", verticalAlign: "middle" });
      box.setAttribute("aria-hidden", "true");
      var star = { box: box, size: size, shape: how.shape || "star", speed: how.speed === undefined ? 1 : how.speed, angle: (how.shape === "head" ? -0.42 : -0.5) - i * 0.45, spin: 0, high: 0, up: 0, lit: how.lit === undefined ? 1 : how.lit,
        breaks: [], gone: false, seen: !watch, late: true, ratio: Math.min(2, window.devicePixelRatio || 1) };
      star.shown = star.lit;
      if (ready()) {
        var over = size * (ROOM - 1) / -2 + "px";
        star.canvas = style(document.createElement("canvas"), { position: "absolute", left: over, top: over, width: size * ROOM + "px", height: size * ROOM + "px", maxWidth: "none", pointerEvents: "none" });
        star.canvas.width = star.canvas.height = Math.round(size * ROOM * star.ratio);
        star.pen = star.canvas.getContext("2d");
        box.append(star.canvas);
      } else {
        // Two pictures of it: the dark one below, the lit one cut off where the light ends.
        [0, 1].forEach(function (top) {
          var img = style(new Image(), { position: "absolute", inset: "0", width: "100%", height: "100%", filter: top ? "" : "grayscale(1) brightness(.4)" });
          img.alt = ""; img.src = root + (star.shape === "head" ? "img/gil-plus.webp" : "img/star.webp");
          box.append(img);
          star.still = img;
        });
      }
      place.append(box);
      stars.push(star); mine.push(star);
      still(star);
      if (watch) watch.observe(box);
    }
    wake();
    function each(n, fn) { mine.forEach(function (star, i) { if (n === undefined || n === i) { fn(star); star.late = true; still(star); } }); wake(); }
    return {
      hit: function (n) { each(n, function (star) { if (!star.gone && star.breaks.length < 4) { star.spin = 16; star.up = 30; star.breaks.push({ since: 0, share: 0.055 }); } }); },
      burst: function (n) { each(n, function (star) { if (!star.gone) { star.gone = true; star.breaks.push({ since: 0, share: 2 }); } }); },
      fill: function (k, n) { each(n, function (star) { star.lit = Math.max(0, Math.min(1, k)); }); },
      turn: function (angle, by) { each(undefined, function (star) { star.angle = angle; star.spin = by || 0; }); },
      stop: function () {
        mine.forEach(function (star) { if (watch) watch.unobserve(star.box); star.box.remove(); });
        stars = stars.filter(function (star) { return mine.indexOf(star) < 0; });
      }
    };
  }
  function still(star) { if (star.still) { star.still.style.clipPath = "inset(" + (1 - star.lit) * 100 + "% 0 0)"; if (star.gone) star.box.style.visibility = "hidden"; } }

  // ---- The corner. ----------------------------------------------------------------------------------------------------------

  var corner = null, one = null, waits = 0, leaving = 0;
  function come(angle) {
    clearTimeout(leaving);
    if (!corner) {
      corner = style(document.createElement("div"), { position: "fixed", right: "calc(1.1rem + env(safe-area-inset-right, 0px))", bottom: "calc(1.1rem + env(safe-area-inset-bottom, 0px))", zIndex: "80", pointerEvents: "none" });
      document.body.append(corner);
      one = show(corner, { size: 60, speed: 1.6 });
    }
    if (angle !== undefined) one.turn(angle, 3.4);
    if (corner.animate && !calm.matches && angle === undefined) corner.animate([{ transform: "translateY(130%)" }, { transform: "translateY(-14%)", offset: 0.7 }, { transform: "none" }], { duration: 240, easing: "ease-out" });
  }
  function go() {
    if (!corner) return;
    var was = corner, his = one;
    corner = one = null;
    if (was.animate && !calm.matches) was.animate([{ transform: "none" }, { transform: "translateY(-14%)", offset: 0.35 }, { transform: "translateY(150%)" }], { duration: 200, easing: "ease-in", fill: "forwards" });
    setTimeout(function () { his.stop(); was.remove(); }, 200);
  }
  function wait(promise) {
    var due = setTimeout(function () { due = 0; if (!waits++) come(); }, 250);
    function done() { if (due) clearTimeout(due); else if (!--waits) go(); }
    promise.then(done, done);
  }

  // From one page of ours to the next: whoever waits longer than a quarter of a second sees the star until the new page is there.
  function flag(yes) { try { if (yes) sessionStorage.setItem("krp-star", "1"); else { var was = sessionStorage.getItem("krp-star"); sessionStorage.removeItem("krp-star"); return was; } } catch (e) { /* then without */ } }
  window.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    if (a.origin !== location.origin || !/^http/.test(a.protocol) || (a.hash && a.pathname === location.pathname && a.search === location.search)) return;
    var left;
    // If the page never comes, the star doesn't wait forever.
    wait(new Promise(function (done) { left = done; setTimeout(done, 20000); setTimeout(function () { flag(true); }, 250); }));
    window.addEventListener("pageshow", function () { flag(); left(); }, { once: true });
  });
  // A page that was reloaded (or waited for) comes back with the star's last quarter turn: half a second, and nothing waits for it.
  var came = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0] || {}).type;
  if ((flag() || came === "reload") && !calm.matches) {
    come(-1.57);
    leaving = setTimeout(go, 300);
  }

  return { show: show, wait: wait, calm: function () { return calm.matches; } };
})();
