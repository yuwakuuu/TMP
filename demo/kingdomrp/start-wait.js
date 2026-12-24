// What the old television shows while nobody has pressed anything (start.js loads this and calls it): the city's channels, one after the other with a
// burst of static between them, the words "Press anything to start" on the glass, and the light all of that throws into the room.
//
//   KrpWait(tv, how)         null if the graphics card can't, else. tv: from start-tv.js. how: touch, map (its address), and the room (see "The room")
//     .step(s, mouse)        one picture, s seconds after the last one; mouse: [x, y] from -1 to 1, or null. .room(s, mouse): only the room
//     .snap(ms, line)        the press: the picture falls together to a bright line and, without `line`, to a dot
//     .leave(go)             the room comes to rest; go(element, frames, how long) hands a movement to the start's own clock
//     .only(names)           for a film: these channels, in this order
//
// All of it is built of the same blocks as the console (start-tv.js) and drawn as small as that, 480 by 360. Nothing here may flash more than three
// times a second.
window.KrpWait = function (tv, how) {
  "use strict";
  var gl = tv.gl, more = gl.getExtension("ANGLE_instanced_arrays");
  if (!more) return null;
  var WIDE = 480, HIGH = 360, TAU = Math.PI * 2;
  var GOLD = [1, .74, .2], DEEP = [.72, .42, .08], RED = [.88, .07, .11], WHITE = [.93, .94, .98], INK = [.05, .05, .09], BLUE = [.16, .34, 1];

  function clamp(v, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, v)); }
  function soft(a, b, v) { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function odd(n) { var v = Math.sin(n * 91.7 + 3.1) * 4375.8; return v - Math.floor(v); }      // a number between 0 and 1 that is always the same for n
  function any(n) { return Math.floor(Math.random() * n); }

  // ---- Blocks. Each is one line in a list: where, half its size, how it is turned, its colour, how much it glows by itself. ----------------------------

  var MOST = 1000, SIZE = 13, list = new Float32Array(MOST * SIZE), count = 0;
  function block(x, y, z, w, h, d, paint, glow, rx, ry, rz) {
    if (count === MOST) return;
    var i = count++ * SIZE;
    list[i] = x; list[i + 1] = y; list[i + 2] = z; list[i + 3] = w; list[i + 4] = h; list[i + 5] = d;
    list[i + 6] = rx || 0; list[i + 7] = ry || 0; list[i + 8] = rz || 0;
    list[i + 9] = paint[0]; list[i + 10] = paint[1]; list[i + 11] = paint[2]; list[i + 12] = glow || 0;
  }
  var DITHER = "float d=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*2.,4.)/4.;gl_FragColor=vec4(floor(max(c,0.)*31.+d)/31.,1);}";      // as few colours as a console had then
  // Turned round z, then x, then y. l and m: two lamps, where they are and their colour; the third number of g is how far they reach.
  var BLOCK = "attribute vec3 q,n;attribute vec2 e;attribute vec3 c,h,a;attribute vec4 k;uniform mat4 v;uniform vec3 l[2],m[2],g;varying vec3 C;varying vec2 E,F;" +
    "mat2 t(float w){float o=cos(w),s=sin(w);return mat2(o,s,-s,o);}" +
    "vec3 r(vec3 p){p.xy=t(a.z)*p.xy;p.yz=t(a.x)*p.yz;p.xz=t(-a.y)*p.xz;return p;}" +
    "void main(){vec3 N=r(n),P=c+r(q*h),K=k.rgb;" +
    "float d=max(dot(N,normalize(vec3(-.45,.7,.62))),0.),s=pow(max(dot(N,normalize(vec3(-.3,.42,.86))),0.),24.);" +
    "C=K*(g.x+.86*d)+vec3(.20,.10,.42)*max(-N.y*.6+.25,0.)*.4+vec3(1.,.86,.6)*s*g.y;" +
    "for(int i=0;i<2;i++){vec3 D=l[i]-P;float w=length(D);C+=(K+.12)*m[i]*max(dot(N,D/w),0.)*max(0.,1.-w/g.z);}" +
    "C=mix(C,K*1.12,k.a);F=abs(n.z)>.5?h.xy:abs(n.x)>.5?h.zy:h.xz;E=e*F;gl_Position=v*vec4(P,1.);}";
  var BLOCK_IN = "precision mediump float;varying vec3 C;varying vec2 E,F;void main(){vec2 a=F-abs(E);float w=min(min(F.x,F.y)*.22,1.6);" +
    "vec3 c=C*(min(a.x,a.y)<w?(E.x+E.y>0.?1.16:.66):1.);" + DITHER;
  // Behind everything: from one colour above to another below, and something that shines at g.
  var FLAT = "attribute vec2 q;varying vec2 V;void main(){V=q;gl_Position=vec4(q,0,1);}";
  var BACK = "precision mediump float;varying vec2 V;uniform vec3 a,b,c0,g;void main(){vec2 p=(V-g.xy)*vec2(1.33,1);vec3 c=mix(b,a,V.y*.5+.5)+c0*exp(-dot(p,p)*g.z);" + DITHER;
  // A picture or a line of words.
  var CARD = "attribute vec3 q;attribute vec2 t;uniform mat4 v;varying vec2 T;void main(){T=t;gl_Position=v*vec4(q,1);}";
  var CARD_IN = "precision mediump float;varying vec2 T;uniform sampler2D x;uniform vec4 k;void main(){gl_FragColor=texture2D(x,T)*vec4(k.rgb*k.a,k.a);}";
  // The city from above, at night: the site's own map, lit by what drives over it.
  var MAP_IN = "precision highp float;varying vec2 T;uniform sampler2D x;uniform vec2 z;uniform vec3 l[2],m[2];uniform vec4 h[3];" +
    "void main(){vec2 P=T*z;vec3 t=texture2D(x,T).rgb,c=t*t*vec3(.62,.66,.95)+t*vec3(.12,.13,.22);" +
    "for(int i=0;i<2;i++){vec2 D=P-l[i].xy;c+=(t*1.35+.04)*m[i]*exp(-dot(D,D)*l[i].z);}" +
    "for(int i=0;i<3;i++){vec2 D=P-h[i].xy;float w=length(D)+.01;c+=(t*1.15+.06)*vec3(1.,.86,.55)*smoothstep(.80,.97,dot(D/w,h[i].zw))*exp(-w*.05);}" + DITHER;

  function program(vertex, pixel, takes, names) {
    var one = tv.program(vertex, pixel, takes);
    one.is = {};
    names.forEach(function (n) { one.is[n] = one.at(n); });
    return one;
  }
  var blocks = program(BLOCK, BLOCK_IN, [["q", 3], ["n", 3], ["e", 2], ["c", 3], ["h", 3], ["a", 3], ["k", 4]], ["v", "l", "m", "g"]);
  var back = program(FLAT, BACK, [["q", 2]], ["a", "b", "c0", "g"]);
  var card = program(CARD, CARD_IN, [["q", 3], ["t", 2]], ["v", "k"]), map = program(CARD, MAP_IN, [["q", 3], ["t", 2]], ["v", "z", "l", "m", "h"]);
  var cube = tv.filled([].concat.apply([], tv.sides.map(function (s) {
    return [].concat.apply([], [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].map(function (e) {
      return [s[0] + s[3] * e[0] + s[6] * e[1], s[1] + s[4] * e[0] + s[7] * e[1], s[2] + s[5] * e[0] + s[8] * e[1], s[0], s[1], s[2], e[0], e[1]];
    }));
  })));
  var lines = gl.createBuffer(), sheet = gl.createBuffer(), corners = new Float32Array(30);
  gl.bindBuffer(gl.ARRAY_BUFFER, lines); gl.bufferData(gl.ARRAY_BUFFER, list.byteLength, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, sheet); gl.bufferData(gl.ARRAY_BUFFER, 120, gl.DYNAMIC_DRAW);

  // The eye. FRONT: straight ahead, and at depth 0 one is one point of the small picture, counted from its middle. look: from here to there.
  var FAR = 700, FRONT = (function () { var n = 180, f = 1900, a = (f + n) / (f - n), b = 2 * f * n / (f - n); return new Float32Array([2 / WIDE, 0, 0, 0, 0, 2 / HIGH, 0, 0, 0, 0, -a / FAR, -1 / FAR, 0, 0, a - b / FAR, 1]); })();
  var LOOK = new Float32Array(16);
  function look(ex, ey, ez, x, y, z, wide) {
    var fx = x - ex, fy = y - ey, fz = z - ez, l = Math.sqrt(fx * fx + fy * fy + fz * fz), n = 10, f = 900, a = -(f + n) / (f - n), b = -2 * f * n / (f - n);
    fx /= l; fy /= l; fz /= l;
    var sx = -fz, sz = fx, s = Math.sqrt(sx * sx + sz * sz); sx /= s; sz /= s;
    var ux = -sz * fy, uy = sz * fx - sx * fz, uz = sx * fy, p = 1 / wide, r = p * WIDE / HIGH, m = LOOK;
    m[0] = sx * p; m[4] = 0; m[8] = sz * p; m[12] = -(sx * ex + sz * ez) * p;
    m[1] = ux * r; m[5] = uy * r; m[9] = uz * r; m[13] = -(ux * ex + uy * ey + uz * ez) * r;
    m[2] = -fx * a; m[6] = -fy * a; m[10] = -fz * a; m[14] = (fx * ex + fy * ey + fz * ez) * a + b;
    m[3] = fx; m[7] = fy; m[11] = fz; m[15] = -(fx * ex + fy * ey + fz * ez);
    return m;
  }

  var lampAt = new Float32Array(6), lampIs = new Float32Array(6), DARK = new Float32Array(6);
  // light: how bright it is without a lamp, how much it shines, how far the two lamps reach.
  function build(eye, light, lamps) {
    if (!count) return;
    blocks.use(cube, 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, lines);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, list.subarray(0, count * SIZE));
    [3, 3, 3, 4].reduce(function (off, n, i) {
      gl.enableVertexAttribArray(i + 3); gl.vertexAttribPointer(i + 3, n, gl.FLOAT, false, SIZE * 4, off * 4); more.vertexAttribDivisorANGLE(i + 3, 1);
      return off + n;
    }, 0);
    gl.uniformMatrix4fv(blocks.is.v, false, eye);
    gl.uniform3fv(blocks.is.l, lampAt); gl.uniform3fv(blocks.is.m, lamps ? lampIs : DARK); gl.uniform3fv(blocks.is.g, light);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    more.drawArraysInstancedANGLE(gl.TRIANGLES, 0, 36, count);
    gl.disable(gl.DEPTH_TEST);
    for (var i = 3; i < 7; i++) more.vertexAttribDivisorANGLE(i, 0);
    count = 0;
  }
  function behind(a, b, shine, x, y, tight) {
    back.use(tv.page);
    gl.uniform3fv(back.is.a, a); gl.uniform3fv(back.is.b, b); gl.uniform3fv(back.is.c0, shine || [0, 0, 0]); gl.uniform3f(back.is.g, x || 0, y || 0, tight || 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function four(p) {      // two triangles out of four corners, each x y z u v
    for (var i = 0; i < 6; i++) for (var k = 0, from = [0, 1, 2, 0, 2, 3][i] * 5; k < 5; k++) corners[i * 5 + k] = p[from + k];
    gl.bindBuffer(gl.ARRAY_BUFFER, sheet);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, corners);
  }
  // A picture, its middle at x y; part: which piece of it (left, top, right, bottom, from 0 to 1). It lies on top of what is there already.
  var WHOLE = [0, 0, 1, 1], PLAIN = [1, 1, 1, 1];
  function lay(pic, x, y, w, h, tint, part, z) {
    var a = part || WHOLE; z = z || 0;
    four([x - w / 2, y - h / 2, z, a[0], a[3], x + w / 2, y - h / 2, z, a[2], a[3], x + w / 2, y + h / 2, z, a[2], a[1], x - w / 2, y + h / 2, z, a[0], a[1]]);
    card.use(sheet);
    gl.bindTexture(gl.TEXTURE_2D, pic.tex);
    gl.uniformMatrix4fv(card.is.v, false, FRONT); gl.uniform4fv(card.is.k, tint || PLAIN);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disable(gl.BLEND);
  }

  // ---- Words and pictures, drawn once and kept. ----------------------------------------------------------------------------------------------------------

  var css = getComputedStyle(document.documentElement), LOUD = css.getPropertyValue("--loud"), LABEL = css.getPropertyValue("--label"), kept = {};
  function onto(source, old, near) {
    var tex = old || gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
    return tex;
  }
  // One place keeps one line of words; other words there take the room of the old ones.
  function say(place, text, size, paint, font) {
    var had = kept[place];
    if (had && had.text === text) return had;
    var c = had ? had.c : document.createElement("canvas"), x = c.getContext("2d"), as = "900 " + size + "px " + (font || LOUD);
    x.font = as;
    c.width = Math.min(4096, Math.ceil(x.measureText(text).width) + 8); c.height = Math.ceil(size * 1.5);
    x.font = as; x.textBaseline = "middle"; x.fillStyle = paint;
    x.fillText(text, 4, c.height * .52);
    return (kept[place] = { text: text, c: c, w: c.width, h: c.height, tex: onto(c, had && had.tex) });
  }
  // A small picture out of rows of letters, one point a block.
  function drawn(name, rows, paint) {
    if (kept[name]) return kept[name];
    var c = document.createElement("canvas"), x = c.getContext("2d");
    rows = rows.split(" "); c.width = rows[0].length; c.height = rows.length;
    rows.forEach(function (row, y) { row.split("").forEach(function (k, i) { if (paint[k]) { x.fillStyle = paint[k]; x.fillRect(i, y, 1, 1); } }); });
    return (kept[name] = { w: c.width, h: c.height, tex: onto(c, null, true) });
  }
  // Rows of letters as blocks: each run of one letter is one long block.
  function runs(rows, single) {
    var all = [];
    rows = rows.split(" ");
    rows.forEach(function (row, y) {
      for (var a = 0, b; a < row.length; a = b) {
        for (b = a + 1; !single && b < row.length && row[b] === row[a]; b++);
        if (row[a] !== ".") all.push([(a + b - row.length) / 2, (rows.length - 1) / 2 - y, (b - a) / 2, row[a]]);
      }
    });
    return all;
  }

  // Gold blocks that burst out of a corner and fall: once in a while somebody has to win.
  function shower(x, y, way, s, n) {
    if (s < 0 || s > 2.4) return;
    for (var i = 0; i < n; i++) {
      var a = odd(i + 40), b = odd(i + 90), c = odd(i + 160), r = 3 + 3.6 * odd(i + 230), gone = 1 - soft(1.3, 2.2, s + a * .3);
      block(x + way * (40 + 250 * a) * s, y + (40 + 230 * b * (y > 0 ? .35 : 1.5)) * s - 235 * s * s, 40 + 120 * (c - .4) * s, r * gone, r * gone, r * gone, i % 4 ? GOLD : WHITE, .35, s * (5 + 9 * a), s * (4 + 8 * b), 0);
    }
  }

  // ---- The channels. long: seconds. begin: called when it comes on. draw(u): its picture u seconds later. light: what it throws into the room: plain, ------
  // gold, red, blue. here: whether it can be shown at all.

  var light = [0, 0, 0, 0], channels = {};
  function shine(a, b, c, d) { light[0] = a; light[1] = b; light[2] = c; light[3] = d; }

  // 1: the K with its star, that drifts from edge to edge and takes another colour each time. Everybody waits for the corner.
  channels.k = (function () {
    var K = runs(tv.drawn[0].rows, true), S = runs(tv.drawn[2].rows, true), UNIT = 7.6, X = 158, Y = 112, SPEED = [116, 88];
    var PAINTS = [[WHITE, [.5, 0, 0, .1]], [RED, [.1, 0, .85, 0]], [[.12, .42, 1], [.18, 0, 0, .85]], [[.13, .74, .33], [.32, .12, 0, .1]], [[.62, .22, .95], [.2, 0, .3, .55]], [[1, .42, .08], [.12, .65, .35, 0]]];
    var sx, sy, from, corner, luck = 2;
    return {
      long: 6.4,
      begin: function () {
        corner = ++luck % 3 === 0 ? 2.9 + Math.random() * .9 : 0;
        from = any(6);
        sx = corner ? any(2) - corner * SPEED[0] / X / 2 : Math.random() * 2;      // in crossings of the glass: at a whole number it is at an edge
        sy = corner ? 1 - corner * SPEED[1] / Y / 2 : Math.random() * 2;
      },
      draw: function (u) {
        var fx = sx + u * SPEED[0] / X / 2, fy = sy + u * SPEED[1] / Y / 2, mx = mod(fx, 2), my = mod(fy, 2);
        var x = X * (mx < 1 ? mx * 2 - 1 : 3 - mx * 2), y = Y * (my < 1 ? my * 2 - 1 : 3 - my * 2);
        var ax = (fx - Math.floor(fx)) * X * 2 / SPEED[0], ay = (fy - Math.floor(fy)) * Y * 2 / SPEED[1], hit = Math.exp(-Math.min(ax, ay) * 7);
        var paint = PAINTS[mod(from + Math.floor(fx + 1e-6) + Math.floor(fy + 1e-6) - (corner && u >= corner ? 1 : 0), 6)], turn = .42 * Math.sin(u * 1.1 + from) + hit * .25 * (mx < 1 ? 1 : -1), c = Math.cos(turn), s = Math.sin(turn);
        behind([.012, .01, .035], [.004, .004, .012], paint[0].map(function (v) { return v * (.16 + .14 * hit); }), x / 240, y / 180, 3.2);
        function put(all, dx, dy, dz, size, color) {
          all.forEach(function (b) {
            var px = (b[0] * size + dx) * UNIT, py = (b[1] * size + dy) * UNIT, pz = dz * UNIT, dark = .72 + .28 * soft(-8, 6, b[1]);
            block(x + px * c + pz * s, y + py, pz * c - px * s, size * UNIT / 2, size * UNIT / 2, UNIT * .8, color(b[3]).map(function (v) { return v * dark; }), hit * .5, 0, turn, 0);
          });
        }
        put(K, -1.2, .6, 0, 1, function () { return paint[0]; });
        put(S, 5, -3.6, 2.6, .66, function (k) { return k === "a" ? GOLD : DEEP; });
        if (corner) { var left = mod(Math.round(sx + corner * SPEED[0] / X / 2), 2) < 1; shower(left ? -205 : 205, 150, left ? 1 : -1, u - corner, 46); }
        build(FRONT, [.34, .3, 1]);
        shine(paint[1][0], paint[1][1] + (corner && u > corner ? .7 * Math.exp(corner - u) : 0), paint[1][2], paint[1][3]);
      }
    };
  })();

  // 2: the city from above, one small car and two police cars. It always just gets away: at the last corner the two go straight on.
  channels.city = (function () {
    // Along the streets of img/map.webp, in its points. The last corner is the one the police miss; they go on to `miss`.
    var WAYS = [
      { car: [[104, 402], [252, 402], [252, 525], [372, 525], [372, 402], [250, 402]], miss: [372, 326] },
      { car: [[312, 176], [312, 323], [468, 323], [468, 402], [330, 402]], miss: [468, 520] },
      { car: [[104, 657], [252, 657], [252, 525], [372, 525], [372, 402], [556, 402]], miss: [372, 326] },
      { car: [[590, 323], [372, 323], [372, 525], [252, 525], [252, 640]], miss: [104, 525] }
    ];
    // A street as points one apart, with round corners: x, y, and which way it goes.
    function road(points) {
      var all = [], ends = [], R = 11;
      points.forEach(function (p, i) {
        var a = points[i - 1], b = points[i + 1];
        function to(q, far) { var l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) / l * far, p[1] + (q[1] - p[1]) / l * far]; }
        if (!a || !b) return ends.push([p, p, p]);
        ends.push([to(a, R), p, to(b, R)]);
      });
      ends.forEach(function (e, i) {
        for (var k = 0; k <= 16 && i; k++) { var u = k / 16, v = 1 - u; if (e[0] !== e[1]) all.push([v * v * e[0][0] + 2 * u * v * e[1][0] + u * u * e[2][0], v * v * e[0][1] + 2 * u * v * e[1][1] + u * u * e[2][1]]); }
        var n = ends[i + 1];
        if (n) for (var l = Math.ceil(Math.hypot(n[0][0] - e[2][0], n[0][1] - e[2][1])), j = 0; j <= l; j++) all.push([e[2][0] + (n[0][0] - e[2][0]) * j / l, e[2][1] + (n[0][1] - e[2][1]) * j / l]);
      });
      var far = [0];
      for (var i = 1; i < all.length; i++) far.push(far[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
      function at(s) {
        var i = 1;
        while (i < far.length - 1 && far[i] < s) i++;
        while (i < far.length - 1 && far[i] === far[i - 1]) i++;
        var u = (s - far[i - 1]) / (far[i] - far[i - 1] || 1), a = all[i - 1], b = all[i];
        return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])];
      }
      return { at: at, long: far[far.length - 1] };
    }
    var pic = null, SPEED = 68, LAST = 4.7, way = -1, route, flee, chase, off, size, STAR = "..w.. ..w.. wwwww .www. .w.w.";
    if (how.map) {
      var im = new Image();
      im.onload = function () { if (gl.isContextLost()) return; size = [im.naturalWidth, im.naturalHeight]; pic = { tex: onto(im, null, true) }; };
      im.src = how.map;
    }
    function car(x, y, a, body, roof) {
      var c = Math.cos(a), s = Math.sin(a);
      function part(fx, up, fz, w, h, d, paint, glow) { block(x + fx * c - fz * s, up, y + fx * s + fz * c, w, h, d, paint, glow, 0, -a, 0); }
      part(0, 1.5, 0, 4.7, .95, 2.15, body);
      part(-.5, 3, 0, 2.3, .7, 1.75, [.05, .07, .12]);
      part(-.5, 3.85, 0, 1.7, .2, 1.6, roof || body);
      part(4.6, 1.6, 1.35, .3, .4, .5, [1, .95, .75], 1); part(4.6, 1.6, -1.35, .3, .4, .5, [1, .95, .75], 1);
      part(-4.6, 1.6, 1.35, .3, .4, .55, [1, .1, .08], 1); part(-4.6, 1.6, -1.35, .3, .4, .55, [1, .1, .08], 1);
      return part;
    }
    var beams = new Float32Array(12);
    return {
      long: 6.8,
      here: function () { return !!pic; },
      picture: function () { return pic; },
      begin: function () {
        way = way < 0 ? any(WAYS.length) : (way + 1 + any(WAYS.length - 1)) % WAYS.length;
        route = WAYS[way]; flee = road(route.car); chase = road(route.car.slice(0, -2).concat([route.miss]));
        var p = route.car, corner = road(p.slice(0, -1)).long - 9;      // how far it is to the last corner
        off = corner - SPEED * LAST;
      },
      draw: function (u) {
        var s = off + SPEED * u + 5 * Math.sin(u * 1.7), me = flee.at(Math.min(s, flee.long)), ahead = flee.at(Math.min(s + 7, flee.long)), a = flee.at(Math.min(s - 16, flee.long)), b = flee.at(Math.min(s + 20, flee.long));
        var cx = (me[0] * 2 + a[0] + b[0]) / 4, cy = (me[1] * 2 + a[1] + b[1]) / 4, eye = look(cx - 12 + 8 * Math.sin(u * .4), 128, cy + 66, cx, 0, cy + 5, .40);
        var side = [2.8, -2.4], x = me[0] - Math.sin(me[2]) * 1.6 * Math.sin(u * 2.3), y = me[1] + Math.cos(me[2]) * 1.6 * Math.sin(u * 2.3);
        car(x, y, ahead[2], [1, .7, .1], [1, .8, .25]);
        beams[0] = x + Math.cos(ahead[2]) * 4; beams[1] = y + Math.sin(ahead[2]) * 4; beams[2] = Math.cos(ahead[2]); beams[3] = Math.sin(ahead[2]);
        [0, 1].forEach(function (i) {
          // Nearly there, then a corner costs them a little again. After the last one they brake, and one of them turns right round.
          var gap = (i ? 34 : 18) + (i ? 5 : 3.4) * Math.sin(u * (1.3 + i * .4) + i * 2), g = s - gap, end = off + SPEED * LAST + 9, over = g - end;
          if (over > 0) g = end + 46 * (1 - Math.exp(-over / 34)) - i * 6;
          var p = chase.at(Math.min(g, chase.long)), q = chase.at(Math.min(g + 6, chase.long)), spin = over > 0 ? soft(8, 70, over) * (i ? -.5 : 1.5) : 0, w = side[i] * (over > 0 ? 1 + soft(0, 50, over) : Math.cos(u * 1.9 + i));
          var px = p[0] - Math.sin(p[2]) * w, py = p[1] + Math.cos(p[2]) * w, at = q[2] + spin, blink = Math.sin(u * TAU * 1.15), part = car(px, py, at, [.1, .12, .22], [.85, .88, .95]);
          var red = soft(-.25, .35, blink), blue = soft(-.25, .35, -blink);
          part(-.4, 4.4, .85, .5, .45, .75, [.35 + .65 * red, .08, .06], .3 + .7 * red); part(-.4, 4.4, -.85, .5, .45, .75, [.08, .18, .35 + .65 * blue], .3 + .7 * blue);
          var lamp = i ? [.04 * blue, .20 * blue, 1.5 * blue] : [1.5 * red, .05 * red, .07 * red];      // the one is red to the houses, the other blue
          for (var k = 0; k < 3; k++) { lampIs[i * 3 + k] = lamp[k]; lampAt[i * 3 + k] = [px, 7, py][k]; }
          beams[4 + i * 4] = px + Math.cos(at) * 4; beams[5 + i * 4] = py + Math.sin(at) * 4; beams[6 + i * 4] = Math.cos(at); beams[7 + i * 4] = Math.sin(at);
        });
        // Dust where the tyres slide.
        for (var i = 0; i < 26; i++) {
          var old = (i + mod(u * 22, 1)) / 22, t = u - old, d = flee.at(Math.min(off + SPEED * t + 5 * Math.sin(t * 1.7) - 4, flee.long)), e = flee.at(Math.min(off + SPEED * t + 5 * Math.sin(t * 1.7) + 6, flee.long)), slide = Math.abs(Math.sin((e[2] - d[2]) / 1)), r = slide * (1 - old / 1.2) * (.7 + 1.7 * old);
          if (t > 0 && r > .1) block(d[0] + 3 * (odd(i + Math.floor(u * 22)) - .5), .6 + old * 4, d[1] + 3 * (odd(i * 3 + Math.floor(u * 22)) - .5), r, r, r, [.42, .42, .52], 0, 0, old * 2, 0);
        }
        // The ground first, then what drives on it.
        behind([.01, .015, .03], [.01, .015, .03]);
        four([0, 0, size[1], 0, 1, size[0], 0, size[1], 1, 1, size[0], 0, 0, 1, 0, 0, 0, 0, 0, 0]);
        map.use(sheet);
        gl.bindTexture(gl.TEXTURE_2D, pic.tex);
        gl.uniformMatrix4fv(map.is.v, false, eye); gl.uniform2fv(map.is.z, size); gl.uniform4fv(map.is.h, beams); gl.uniform3fv(map.is.m, lampIs);
        gl.uniform3fv(map.is.l, [lampAt[0], lampAt[2], .0016, lampAt[3], lampAt[5], .0016]);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        build(eye, [.42, .25, 34], true);
        // As long as they are behind it there are stars, and they go out one by one.
        for (i = 0; i < 3; i++) { var on = u < LAST + .75 + i * .32; lay(drawn("star", STAR, { w: "#fff" }), 128 + i * 27, 137, 20, 20, on ? [1, .76, .22, 1] : [.3, .3, .42, .75]); }
        var near = 1 - .75 * soft(LAST + .3, LAST + 1.5, u);
        shine(.2, .05, .85 * lampIs[0] / 1.5 * near, .12 + .8 * lampIs[5] / 1.5 * near);
      }
    };
  })();

  // 3: how long until the next thing begins, or how many are in the city. A figure that changes tumbles over.
  channels.count = (function () {
    var FIGURES = { 0: "www w.w w.w w.w www", 1: ".w. ww. .w. .w. www", 2: "www ..w www w.. www", 3: "www ..w www ..w www", 4: "w.w w.w www ..w ..w", 5: "www w.. www ..w www", 6: "www w.. www w.w www", 7: "www ..w ..w .w. .w.", 8: "www w.w www w.w www", 9: "www w.w www ..w www", O: "www w.w w.w w.w www", P: "www w.w www w.. w..", E: "www w.. www w.. www", N: "ww. w.w w.w w.w w.w", ":": ". w . w .", ",": ". . . w w" };
    var places = [], people = null, said = null, above, asked = false;
    function two(n) { return (n < 10 ? "0" : "") + n; }
    // [the line above, the figures]
    function tells() {
      var site = window.SITE || {}, now = Date.now(), day = window.KRP && KRP.phase ? KRP.phase() : "";
      if (!day) return null;
      if (!asked) { asked = true; KRP.onStatus(function (s) { people = s && s.state === "open" && typeof s.players === "number" ? s.players : null; }); KRP.redraw(); }
      if (day === "first" || day === "open") return people === null ? null : people ? [people === 1 ? "in the city right now, alone" : "in the city right now", people.toLocaleString("en-US")] : ["The city is", "OPEN"];
      var left = Math.floor((Date.parse(day === "before" && Date.parse(site.beta) > now ? site.beta : site.opens) - now) / 1000), days = Math.floor(left / 86400);
      if (!(left >= 0) || days > 99) return null;
      return [(day === "before" && Date.parse(site.beta) > now ? "The beta begins in" : "The city opens in") + (days ? " " + days + (days === 1 ? " day" : " days") : ""), two(Math.floor(left / 3600) % 24) + ":" + two(Math.floor(left / 60) % 60) + ":" + two(left % 60)];
    }
    function on(figure, i) { return figure !== undefined && FIGURES[figure].replace(/ /g, "")[i] === "w"; }
    return {
      long: 6.2,
      here: function () { return !!tells(); },
      begin: function () { places = []; },
      draw: function (u) {
        said = tells() || said;
        var text = said[1], cells = text.split("").map(function (c) { return FIGURES[c].split(" ")[0].length; }), all = cells.reduce(function (a, b) { return a + b + 1; }, -1), S = Math.min(27, 408 / all), left = -all / 2, winter = [11, 0].indexOf(new Date().getMonth()) > -1;
        behind([.03, .035, .13], [.012, .012, .04], [.10, .10, .30], 0, .16, 1.5);
        // What falls behind it: snow in winter, else gold dust that rises.
        for (var i = 0; i < 80; i++) {
          var deep = -430 + 560 * odd(i + 7), r = 1.4 + 2.6 * odd(i + 300), v = (24 + 26 * odd(i + 120)) * (winter ? 1 : -.5), y = 260 - mod(odd(i + 60) * 520 + u * v, 520);
          block((odd(i + 20) - .5) * 760 + 16 * Math.sin(u * .8 + i), y, deep, r, r, r, winter ? [.72, .78, .95] : GOLD, .4, u * (odd(i) - .5) * 2, u * (odd(i + 3) - .3) * 2, 0);
        }
        var sway = .16 * Math.sin(u * .55 - .4), c = Math.cos(sway), s = Math.sin(sway);
        text.split("").forEach(function (figure, k) {
          var p = places[k], wide = cells[k];
          if (!p) p = places[k] = { now: undefined, was: undefined, at: k * .07 };
          if (p.now !== figure && u >= p.at) { p.was = p.now; p.now = figure; p.at = u; }
          for (var i = 0; i < wide * 5; i++) {
            var col = i % wide, row = Math.floor(i / wide), x = (left + col + .5) * S, y = (2 - row) * S, z = 0, a = on(p.was, i), b = on(p.now, i), size = S * .47, turn = 0;
            if (!a && !b) continue;
            var t = u - p.at - (p.was === undefined ? 0 : .035 * (col + (4 - row))), glow = 0;
            if (p.was === undefined) { var f = clamp((t - .05 * (4 - row)) / .42); y += 330 * (1 - f * f); turn = (1 - f) * 3; if (f === 1) glow = .5 * Math.exp((.42 + .05 * (4 - row) - t) * 9); }
            else if (a && b) { f = soft(0, .42, t); turn = -f * TAU / 4; z = 15 * Math.sin(f * Math.PI); }
            else if (b) { f = clamp(t / .4); size *= Math.min(1, f * 3); y += 46 * (1 - f * f); z = 30 * (1 - f); turn = (1 - f) * 4; glow = t > .4 ? .5 * Math.exp((.4 - t) * 9) : 0; }
            else { f = clamp(t / .5); if (f === 1) continue; y -= 95 * f * f; z = 42 * f; turn = f * 4; size *= 1 - f * f; }
            y += 24;
            block(x * c + z * s, y, z * c - x * s, size, size, size * 1.1, figure === ":" ? GOLD : k > text.length - 3 && text.length > 5 ? RED : WHITE, glow, turn, sway, 0);
          }
          left += wide + 1;
        });
        build(FRONT, [.36, .28, 1]);
        above = say("count", said[0].toUpperCase(), 27, "#ffc63f");
        lay(above, 0, 24 + S * 2.5 + 32, above.w, above.h);
        shine(.52, .04, .03, .3);
      }
    };
  })();

  // 4: a machine in the casino. Crown, crown ... star.
  channels.slots = (function () {
    var SIGNS = {
      crown: [runs(tv.drawn[1].rows), 5.4, { a: GOLD, r: RED, b: [.2, .4, .95], c: DEEP }],
      star: [runs(tv.drawn[2].rows), 4.7, { a: [.92, .12, .14], b: [.66, .05, .09] }],
      k: [runs(tv.drawn[0].rows), 3.9, { w: [.10, .10, .17] }],
      cash: [runs("ggggggggg gGGGGGGGg gGGwwwGGg gGGwwwGGg gGGGGGGGg ggggggggg"), 5.4, { g: [.06, .36, .16], G: [.16, .62, .29], w: WHITE }],
      gem: [runs("..bbbbb.. .bBBbbbb. bBBbbbbbb .bbbbbbb. ..bbbbb.. ...bbb... ....b...."), 5.2, { b: [.13, .36, .95], B: [.5, .72, 1] }]
    };
    var REELS = [["cash", "crown", "gem", "k", "star", "cash", "gem", "crown", "k", "star"], ["star", "k", "crown", "cash", "gem", "star", "crown", "k", "cash", "gem"], ["gem", "crown", "star", "cash", "k", "gem", "crown", "star", "k", "cash"]];
    var STOPS = [1.35, 2.5, 5.05], FAST = 9, R = 92, UP = 30, PITCH = TAU / 10, ends, win = false;
    // Where a reel is, in signs. The first two stop with a knock. The third gets slower and slower, stays on the crown for a moment, and tips over.
    function where(i, u) {
      var left = STOPS[i] - u;
      if (left <= 0) return ends[i] + (win && i === 2 ? 0 : .17 * Math.exp(left * 9) * Math.sin(-left * 24));
      if (i < 2) return ends[i] - left * FAST;
      if (win) return ends[2] - 5.2 * (left > 1.5 ? 1 + (left - 1.5) * 1.73 : Math.pow(left / 1.5, 2.6));
      // Backwards from the end: a short tip over, a crawl past the crown, and before that ever faster.
      if (left < .14) return ends[2] - .55 * soft(0, .14, left);
      if (left < .9) return ends[2] - .55 - .62 * (left - .14);
      left -= .9;
      return ends[2] - 1.0212 - (left < 2 ? .62 * left + 2.05 * left * left : 9.44 + 8.8 * (left - 2));
    }
    return {
      long: 7.4,
      begin: function () {
        win = !win && Math.random() < .09;      // it does happen
        ends = [31, 32, win ? 31 : 32];
      },
      draw: function (u) {
        var over = u - STOPS[2], sad = win ? 0 : soft(.15, .9, over);
        behind([.10, .015, .03], [.03, .005, .015], [.26, .10, .03], 0, .15, 1.1);
        for (var i = 0; i < 3; i++) {
          var p = where(i, u), x = (i - 1) * 124, first = Math.ceil(p - 2.3);
          for (var j = first; j < p + 2.3; j++) {
            var a = (j - p) * PITCH, c = Math.cos(a), s = Math.sin(a), sign = SIGNS[REELS[i][mod(j, 10)]], held = u > STOPS[i] && Math.abs(j - p) < .5 && (sad < .5 || i < 2) ? .22 + .22 * Math.sin((u - STOPS[i]) * 9) * Math.exp(STOPS[i] - u) : 0;
            block(x, UP + R * s, R * c - R - 4, 56, R * Math.tan(PITCH / 2) * .985, 3, [.90 - .15 * sad, .86 - .15 * sad, .76 - .14 * sad], 0, -a, 0, 0);
            sign[0].forEach(function (b) {
              var y = b[1] * sign[1], z = 3.5;
              block(x + b[0] * sign[1], UP + R * s + y * c + z * s, R * c - R - 4 - y * s + z * c, b[2] * sign[1], sign[1] / 2, 2.6, sign[2][b[3]], held, -a, 0, 0);
            });
          }
        }
        // The case round the reels, and the lamps that run along it as long as there is hope.
        var CASE = [.62, .04, .07];
        block(0, UP + 100, 6, 208, 23, 16, CASE); block(0, UP - 97, 6, 208, 17, 16, CASE);
        block(-203, UP, 6, 16, 80, 16, CASE); block(203, UP, 6, 16, 80, 16, CASE);
        block(-62, UP, -2, 5, 80, 8, DEEP); block(62, UP, -2, 5, 80, 8, DEEP);
        [-1, 1].forEach(function (d) { for (var k = 0; k < 4; k++) block(d * (190 - k * 4.2), UP, 25, 2.2, 9 - k * 2.5, 3, GOLD, .5); });
        for (i = 0; i < 30; i++) {
          var top = i < 15, lx = (top ? i - 7 : 22 - i) * 27.6, step = mod(i - Math.floor(u * (win && over > 0 ? 7 : 5)), 3) === 0, lit = step ? 1 : .16;
          if (over > 0 && !win) lit *= 1 - soft(0, .1, over - i * .028);
          block(lx, top ? UP + 119 : UP - 111, 22, 4.2, 4.2, 3, [.28 + .72 * lit, .16 + .62 * lit, .06 + .24 * lit], lit);
        }
        if (win) { shower(-120, -60, 1, over - .1, 60); shower(120, -60, -1, over - .25, 60); }
        build(FRONT, [.36, .16, 1]);
        var words = over > .45 ? (win ? "Well. Look at that." : "Almost.") : "Good luck.", sign_ = say("sign", words.toUpperCase(), 27, "#ffd76a");
        lay(sign_, 0, (UP + 99) * 1.02, sign_.w, sign_.h, [1, 1, 1, over > 0 && over < .45 ? 0 : 1]);
        shine(.16 - .06 * sad, .74 - .48 * sad, .24 - .08 * sad, 0);
      }
    };
  })();

  // 5: the news. Every word of it is true, more or less.
  channels.news = (function () {
    var NEWS = ["The bank is open to everybody. Some bring a drill.", "Police dog loses the scent at the water. The dog blames the water.", "The Mayor is a player. So is everybody who voted for them.", "A stranger sells the moon by the block. The moon was not asked.", "The pigeons have a lawyer now.", "The riot golem had no comment."];
    var strip = null, gone = 0, start = 0, SKIN = [.93, .70, .52], SUIT = [.10, .13, .30], HAIR = [.20, .11, .07], next = 0;
    return {
      long: 7.2,
      begin: function () {
        if (!strip) { next = any(NEWS.length); strip = say("news", NEWS.map(function (n, i) { return NEWS[(i + next) % NEWS.length].toUpperCase(); }).join("     +++     ") + "     +++     ", 25, "#fff", LABEL); }
        start = gone;
      },
      draw: function (u) {
        behind([.03, .05, .16], [.02, .03, .10], [.12, .16, .42], -.3, .3, 1.2);
        gone = start + u * 96;
        // The studio: the city on a screen behind the desk, two lamps, and the desk.
        var show = channels.city.picture();
        block(112, 58, -60, 92, 60, 5, [.07, .08, .14]);
        block(112, 58, -53, 84, 52, 3, [.05, .09, .24], .6);
        // Whoever reads the news. The head turns to the paper and back, the eyes shut now and then, one brow goes up after a good one.
        var X = -62, Y = 8, paper = soft(2.1, 2.5, u) - soft(3.7, 4.1, u), nod = .10 * paper + .02 * Math.sin(u * 5.3) * (1 - paper), turn = -.20 + .10 * Math.sin(u * .9) + .16 * paper, talk = (1 - paper) * soft(.2, .5, u) * (.5 + .5 * Math.sin(u * 17)) * (.4 + .6 * Math.abs(Math.sin(u * 2.7)));
        var shut = [1.35, 3.95, 5.6].some(function (t) { return u > t && u < t + .13; }) ? .12 : 1, brow = soft(4.9, 5.05, u) - soft(6.1, 6.3, u), HX = X, HY = Y + 84;
        var cy = Math.cos(turn), sy = Math.sin(turn), cx = Math.cos(nod), sx = Math.sin(nod);
        function face(x, y, z, w, h, d, paint, glow) {      // on the head, that turns round its neck
          y += 30; var y2 = y * cx - z * sx, z2 = y * sx + z * cx;
          block(HX + x * cy + z2 * sy, HY - 30 + y2, z2 * cy - x * sy, w, h, d, paint, glow, nod, turn, 0);
        }
        face(0, 0, 0, 30, 30, 30, SKIN);
        face(0, 25, -1, 32, 9, 32, HAIR); face(0, 6, -17, 32, 25, 16, HAIR); face(-31, 14, 6, 2, 8, 16, HAIR); face(31, 14, 6, 2, 8, 16, HAIR);
        [-1, 1].forEach(function (d) {
          face(d * 13, 2, 30, 7, 5 * shut, 1.4, WHITE, .3); face(d * 10.5, 2 - 2.5 * paper, 31, 4, 5 * shut, 1.4, [.12, .26, .62], .2);
          face(d * 13, 12 + (d > 0 ? 6 * brow : 0), 31, 8, 2, 1.4, HAIR);
        });
        face(0, -6, 31, 4, 4, 2.4, [.86, .61, .44]);
        face(0, -17, 30.6, 9, 1.6 + 4 * talk, 1.2, [.45, .13, .13]);
        block(X, Y + 22, -4, 32, 40, 16, SUIT); block(X, Y + 34, 12, 11, 24, 1.6, WHITE); block(X, Y + 28, 14, 4, 20, 1.6, RED); block(X, Y + 46, 14.5, 5.5, 4, 2, RED);
        // The paper: knocked on the desk three times, then it is as untidy as before.
        var tap = paper * Math.abs(Math.sin(clamp(u - 2.45, 0, 1.2) * TAU * 1.25)), py = Y - 8 + 11 * tap + 5 * paper, tilt = -1.15 + .95 * paper;
        [-1, 1].forEach(function (d) {
          block(X + d * 41, Y + 24 + 3 * tap, 6, 10, 27, 12, SUIT, 0, -.5, 0, d * .06);
          block(X + d * (33 - 4 * paper), py + 4, 40, 9, 9, 22, SUIT, 0, 0, d * .28, 0); block(X + d * (28 - 4 * paper), py + 4, 62, 8.5, 8.5, 7, SKIN, 0, 0, d * .28, 0);
        });
        for (var i = 0; i < 4; i++) block(X + (i - 1.5) * 2.2 * (1 - paper), py + 8 - i * .4, 62 + i * 1.7 - 4, 22, 15, .8, [.90 - i * .03, .90 - i * .03, .92], .1, tilt, 0, (i - 1.5) * .06 * (1 - paper));
        block(0, -92, 52, 260, 76, 30, [.12, .10, .20]); block(0, -14, 54, 262, 4, 35, [.36, .22, .14]);
        block(-168, -3, 62, 9, 9, 9, RED); block(-156, -3, 62, 4, 5, 2.5, RED);      // a mug
        build(FRONT, [.40, .2, 1]);
        if (show) lay(show, 112, 58, 168, 104, [.85, .95, 1.35, 1], [.16 + .012 * u, .42, .56 + .012 * u, .616], -49);
        var name = say("name", "KRP NEWS", 30, "#fff");
        plate(104 - name.w / 2 - 10, 137, name.w + 20, 36, [.80, .05, .09, 1], true); lay(name, 104, 137, name.w, name.h);
        // The line below runs on where it was the last time.
        plate(-240, -148, 480, 34, [.80, .05, .09, 1], true); plate(-240, -129.5, 480, 3, [1, .78, .28, 1], true);
        for (var x = -240 - mod(gone, strip.w - 8); x < 240; x += strip.w - 8) lay(strip, x + strip.w / 2, -149, strip.w, strip.h);
        shine(.46, .04, .10, .42);
      }
    };
  })();
  // A plain field of colour; left: x is its left edge.
  function plate(x, y, w, h, paint, left) { lay(drawn("dot", "w", { w: "#fff" }), left ? x + w / 2 : x, y, w, h, paint); }

  // ---- The words on the glass, and the number of the channel for a moment. They lie on the picture and on the static, so one can always read them. -----------

  var glass = document.createElement("canvas"), ink = glass.getContext("2d"), over = null, WORDS = how.touch ? "Tap to start" : "Press anything to start";
  glass.width = 960; glass.height = 720;
  function letters(number) {      // red: the letters, green: the black round them, blue: the number
    ink.globalCompositeOperation = "source-over"; ink.fillStyle = "#000"; ink.fillRect(0, 0, 960, 720);
    ink.globalCompositeOperation = "lighter"; ink.textAlign = "center"; ink.textBaseline = "middle"; ink.lineJoin = "round";
    var size = how.touch ? 104 : 80;
    ink.font = "900 100px " + LOUD;
    size = Math.min(size, 960 * .86 / (ink.measureText(WORDS.toUpperCase()).width / 100 + .03 * WORDS.length));      // start.js reckons the same for its button
    ink.font = "900 " + size + "px " + LOUD;
    try { ink.letterSpacing = size * .03 + "px"; } catch (e) { /* a little closer, then */ }
    ink.strokeStyle = "#0f0"; ink.lineWidth = size * .24; ink.strokeText(WORDS.toUpperCase(), 480, 560); ink.strokeText(WORDS.toUpperCase(), 480, 566);
    ink.fillStyle = "#f00"; ink.fillText(WORDS.toUpperCase(), 480, 560);
    if (number) { ink.fillStyle = "#00f"; ink.font = "600 78px " + LABEL; ink.textAlign = "left"; ink.fillText(number, 112, 106); }
    over = onto(glass, over);
  }

  // ---- What comes when. -----------------------------------------------------------------------------------------------------------------------------------

  var ORDER = ["k", "city", "count", "slots", "news"], bag = [], fixed = null, now = null, name = "", since = 0, total = 0, STATIC = .34, mix = [0, 0, 0, 0], words = 0;
  function next() {
    var last = name, can = function (n) { return channels[n] && (!channels[n].here || channels[n].here()); };
    if (fixed && fixed.length) name = fixed.shift();
    else {
      bag = bag.filter(can);
      if (!bag.length) {
        bag = ORDER.filter(can);
        for (var i = bag.length - 1; i > 0; i--) { var j = any(i + 1), was = bag[i]; bag[i] = bag[j]; bag[j] = was; }
        if (bag[0] === last && bag.length > 1) bag.push(bag.shift());
      }
      name = bag.shift();
    }
    now = channels[name]; since = 0;
    now.begin();
    letters(String(ORDER.indexOf(name) + 1));
  }

  function screen(s) {
    total += s; since += s;
    if (total > .45 && (!now || since >= now.long + STATIC)) next();
    var noise = 1, roll = 0;
    if (now) {
      // The old picture tears for a moment, static, and the new one falls into place.
      var end = now.long - since;
      noise = end < 0 ? soft(-.02, -.14, end) : 1 - soft(.05, .42, since);
      roll = end < 0 ? .16 * soft(0, -.2, end) : since < .75 ? .5 * Math.exp(-since * 7) * Math.cos(since * 13) * (1 - soft(.45, .75, since)) : 0;
      tv.into(); now.draw(Math.min(since, now.long));
      number = 1 - soft(1.5, 1.9, since);
    }
    words = soft(.1, .7, total); bright += (1 - bright) * (1 - Math.exp(-s * 2));
    paint(noise, 1.08, 1.08, roll);
    for (var i = 0; i < 4; i++) mix[i] += ((now ? light[i] * (1 - .5 * noise) + (i ? 0 : .22 * noise) : i ? 0 : .3) - mix[i]) * (1 - Math.exp(-s * (i > 1 ? 14 : 8)));
  }
  var number = 0, bright = 1;
  function paint(noise, w, h, roll) {
    if (!over) letters("");
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, over); gl.activeTexture(gl.TEXTURE0);
    tv.glass(total % 60, noise, w, h, Math.floor(total * 30) % 97 / 97, [roll, words * bright * (.80 + .20 * Math.cos(total * TAU / 2.8)), number * words, 0]);
  }

  // ---- The room. how.sway: everything in it, moves at most how.play points. how.room: its dark picture, the tube, how wide it is. how.glow: the same picture lit
  // by the television. how.live: an empty layer above both, for what is added here. how.deep: the wall and the table are cut out of the two
  // pictures, lie on them again and shift a little against the television. After the press all of it is back where it was, and goes. ------------------------

  var room = null, soon = 0;
  function furnish() {
    var R = how.room, far, near, shineOn, tint = [], dust = [], sweep, beam = {}, x = 0, y = 0, seen = 0, alive = 0, wait = 7 + Math.random() * 6, event = null, was = "", TALL = how.tall, W = R.wide, last = {};
    function sheet_(w, h, into, cls) { var c = document.createElement("canvas"); c.width = w; c.height = h; if (cls) c.className = cls; if (into) into.appendChild(c); return c; }
    function div(cls, into) { var d = document.createElement("div"); d.className = cls; into.appendChild(d); return d; }
    // Fields with a soft edge, taken away or left alone. Drawn as the shadow of something far outside, because Safari knows no blur.
    function feather(x, fields, blur) {
      x.save(); x.shadowColor = "#000"; x.shadowBlur = blur; x.shadowOffsetX = 9000; x.beginPath();
      fields.forEach(function (f) { x.rect(f[0] - 9000, f[1], f[2] - f[0], f[3] - f[1]); });
      x.fill(); x.restore();
    }
    // A piece of the room: its two pictures, only where `fields` are (or are not), from `top` to `bottom`.
    function piece(cls, top, bottom, fields, not) {
      var el = div(cls, how.live), w = R.dark.width, all = [R.dark, how.glow].map(function (from, i) {
        var c = sheet_(w, bottom - top, el, i ? "st-light" : ""), p = c.getContext("2d");
        p.drawImage(from, 0, -top);
        p.translate(0, -top);
        p.globalCompositeOperation = not ? "destination-out" : "destination-in"; feather(p, fields, 18);
        return c;
      });
      all.forEach(function (c) { c.style.cssText = "top:" + top / R.dark.height * 100 + "%;height:" + (bottom - top) / R.dark.height * 100 + "%"; });
      return { el: el, light: all[1] };
    }
    // The light again in one colour, a third as large: strong where it is bright, nothing where it is dark.
    function tinted() {
      var w = Math.round(R.dark.width / 3), h = Math.round(R.dark.height / 3), c = sheet_(w, h), p = c.getContext("2d", { willReadFrequently: true });
      // From a tiny one, so that only the light is left and no drawing; the hole in it stays sharp.
      var tiny = sheet_(Math.round(w / 14), Math.round(h / 14)), from;
      tiny.getContext("2d").drawImage(how.glow, 0, 0, tiny.width, tiny.height);
      p.imageSmoothingQuality = "high"; p.drawImage(tiny, 0, 0, w, h);
      p.globalCompositeOperation = "destination-in"; p.drawImage(how.glow, 0, 0, w, h);
      from = p.getImageData(0, 0, w, h).data;
      [[255, 156, 46], [255, 34, 30], [40, 84, 255]].forEach(function (rgb) {
        var t = sheet_(w, h, how.live, "st-tint"), q = t.getContext("2d"), to = q.createImageData(w, h), d = to.data;
        for (var i = 0; i < d.length; i += 4) {
          var v = Math.max(from[i], from[i + 1], from[i + 2]);
          d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = Math.min(190, 14 + v * .9) * from[i + 3] / 255;
        }
        q.putImageData(to, 0, 0);
        tint.push(t);
      });
    }
    function motes() {
      for (var k = 0; k < 2; k++) {
        var c = sheet_(480, 400, how.live, "st-dust"), p = c.getContext("2d");
        for (var i = 0; i < 20; i++) {
          var mx = 20 + 440 * odd(i + k * 50), my = 20 + 360 * odd(i + 11 + k * 50), r = .6 + .9 * odd(i + 23), g = p.createRadialGradient(mx, my, 0, mx, my, r * 1.8);
          g.addColorStop(0, "rgba(214,222,255," + (.15 + .5 * odd(i + 5) * odd(i + 71)) + ")"); g.addColorStop(1, "rgba(214,222,255,0)");
          p.fillStyle = g; p.fillRect(mx - 4, my - 4, 8, 8);
        }
        dust.push(c);
      }
    }
    // Light that falls through the blinds: slanted stripes that fade out to all sides.
    function stripes(rgb) {
      var c = sheet_(320, 240, sweep), p = c.getContext("2d"), g = p.createRadialGradient(160, 120, 10, 160, 120, 118);
      p.translate(160, 120); p.rotate(.30); p.translate(-160, -120);
      p.shadowColor = "rgb(" + rgb + ")"; p.shadowBlur = 9; p.shadowOffsetX = 2000; p.fillStyle = "#000";
      for (var i = -1; i < 9; i++) p.fillRect(-2060, i * 32, 440, 15);
      p.setTransform(1, 0, 0, 1, 0, 0); p.shadowColor = "transparent";
      g.addColorStop(0, "#000"); g.addColorStop(.35, "rgba(0,0,0,.75)"); g.addColorStop(1, "rgba(0,0,0,0)");
      p.globalCompositeOperation = "destination-in"; p.fillStyle = g; p.fillRect(0, 0, 320, 240);
      return c;
    }
    // One thing after the other, each in a turn of the machine of its own.
    var jobs = [motes, tinted, function () {
      if (!how.deep) return;
      far = piece("st-far", 0, 800, [[572, 196, 1348, 900], [900, 150, 1020, 230], [0, 782, 1920, 900]], true);
      near = piece("st-near", 630, 960, [[-60, 800, 594, 1100], [1328, 800, 1980, 1100], [-60, 866, 1980, 1100], [96, 648, 190, 860], [246, 768, 600, 880], [1336, 742, 1760, 880]]);
      how.live.insertBefore(near.el, tint[0]); how.live.insertBefore(far.el, near.el);
    }, function () {
      sweep = div("st-sweep", how.live);
      if (near) how.live.insertBefore(sweep, near.el); else how.live.insertBefore(sweep, how.live.firstChild);
      sweep.style.clipPath = "polygon(" + (TALL ? "0 0,100% 0,100% 64%,95.6% 64%,95.6% 29%,92% 26.6%,8% 26.6%,4.4% 29%,4.4% 64%,0 64%" : "0 0,100% 0,100% 72%,69.3% 72%,69.3% 23.5%,67% 19.2%,33% 19.2%,30.9% 23.5%,30.9% 73.5%,0 73.5%") + ")";
      beam.car = stripes("255,226,178"); beam.red = stripes("255,46,40"); beam.blue = stripes("62,96,255");
    }, function () {
      // What the glass itself reflects: the window behind whoever sits here.
      shineOn = sheet_(240, 180, R.tube, "st-shine");
      var p = shineOn.getContext("2d"), g = p.createLinearGradient(0, 0, 240, 150);
      g.addColorStop(0, "rgba(205,215,255,.11)"); g.addColorStop(.5, "rgba(205,215,255,.05)"); g.addColorStop(1, "rgba(205,215,255,0)");
      p.transform(1, -.10, -.18, 1, 34, 20);
      feather(p, [0, 1, 2, 3, 4, 5, 6, 7, 8].reduce(function (all, i) { return all.concat([[8, i * 13, 80, i * 13 + 8], [92, i * 13, 164, i * 13 + 8]]); }, []), 4);
      p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = "source-in"; p.fillStyle = g; p.fillRect(0, 0, 240, 180);
    }];
    function set(el, what, value) { var key = el.className + what; if (last[key] !== value) { last[key] = value; el.style[what] = value; } }
    function put(el, dx, dy) { set(el, "transform", "translate3d(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px,0)"); }
    function step(s, mouse) {
      if (jobs.length && total > .2) try { jobs.shift()(); } catch (e) { if (window.console) console.error(e); }
      seen += s;
      // It follows the mouse as something heavy would, and drifts a little by itself.
      alive += ((mouse ? 1 : 0) - alive) * (1 - Math.exp(-s * 1.5));
      var drift = 1 - .72 * alive, tx = (mouse ? mouse[0] : 0) * -.85 + drift * (.62 * Math.sin(seen * .47) + .2 * Math.sin(seen * 1.13)), ty = (mouse ? mouse[1] : 0) * -.8 + drift * (.5 * Math.sin(seen * .36 + 1) + .2 * Math.sin(seen * .9));
      x += (tx - x) * (1 - Math.exp(-s * 3.2)); y += (ty - y) * (1 - Math.exp(-s * 3.2));
      var a = how.play, b = a * .45;
      put(how.sway, x * a, y * b);
      if (far) { put(far.el, -x * a * .62, -y * b * .6); put(near.el, x * a * .75, y * b * .8); }
      if (shineOn) put(shineOn, -x * W * .02 + W * .012 * Math.sin(seen * .21), -y * W * .008);
      set(how.glow, "opacity", clamp(mix[0]).toFixed(3));
      if (near) near.light.style.opacity = far.light.style.opacity = how.glow.style.opacity;
      tint.forEach(function (t, i) { var v = clamp(mix[i + 1] * .66).toFixed(3); if (t.had !== v) { t.had = v; t.style.opacity = v; } });
      dust.forEach(function (d, i) {
        d.style.transform = "translate3d(" + ((i ? -1 : 1) * W * .02 * Math.sin(seen * .11 + i) + x * a * (i ? 1.2 : -.4)).toFixed(2) + "px," + (W * .016 * Math.sin(seen * .083 + i * 2)).toFixed(2) + "px,0)";
        d.style.opacity = (.10 + .5 * clamp(mix[0] + mix[1] * .8 + mix[2] * .4 + mix[3] * .5)).toFixed(2);
      });
      how.lamp.style.opacity = (.72 + .28 * Math.sin(seen * 1.5)).toFixed(2);
      // Now and then something passes outside. Never two at once.
      if (!sweep || jobs.length) return;
      if (soon) { wait = Math.min(wait, soon); soon = 0; }
      if (!event && (wait -= s) < 0) event = { at: 0, police: Math.random() < .35, way: Math.random() < .5 ? 1 : -1 };
      if (!event) return;
      event.at += s;
      var long = event.police ? 5.2 : 3.4, u = event.at / long, rise = Math.pow(Math.sin(Math.PI * clamp(u)), 1.5);
      if (event.police) {
        var blink = Math.sin(event.at * TAU * .85);
        ["red", "blue"].forEach(function (k, i) { beam[k].style.transform = "translate3d(" + W * (.02 + .05 * u * event.way) + "px,0,0)"; beam[k].style.opacity = (.34 * rise * soft(-.4, .6, i ? -blink : blink)).toFixed(3); });
      } else {
        var along = event.way > 0 ? soft(-.2, 1.2, u) : 1 - soft(-.2, 1.2, u);
        beam.car.style.transform = "translate3d(" + W * (-.38 + 1.02 * along) + "px," + W * .03 * along + "px,0) skewX(" + (-16 + 32 * along) + "deg)";
        beam.car.style.opacity = (.30 * rise).toFixed(3);
      }
      if (u >= 1) { ["car", "red", "blue"].forEach(function (k) { beam[k].style.opacity = 0; }); event = null; wait = 11 + Math.random() * 15; }
    }
    function leave(go) {
      // Back to where the two pictures have it. Then the pieces on top are the same as what is under them, and go.
      [how.sway, far && far.el, near && near.el].forEach(function (el) { if (el) go(el, [{ transform: el.style.transform || "none" }, { transform: "none" }], 420); });
      go(how.live, [{ opacity: 1, visibility: "visible" }, { opacity: 1, visibility: "visible", offset: .999 }, { opacity: 0, visibility: "hidden" }], 430);
      tint.concat(dust, [beam.car, beam.red, beam.blue]).forEach(function (t) { if (t) { if (Number(t.style.opacity)) go(t, [{ opacity: t.style.opacity }, { opacity: 0 }], 130); else t.style.opacity = 0; } });
    }
    return { step: step, leave: leave, pieces: function () { return [far, near].filter(Boolean).map(function (p) { return p.light; }); } };
  }
  function live(s, mouse) {
    if (!room && how.room.dark.good && how.glow.good) room = furnish();
    if (room) room.step(s, mouse);
  }

  return {
    step: function (s, mouse) { screen(s); live(s, mouse); },
    room: live,
    // Heavy and quick: most of it is gone within a tenth of a second.
    snap: function (ms, line) {
      if (now) { tv.into(); now.draw(Math.min(since, now.long)); }
      words = 0; number = 0; total += .016;
      var high = Math.max(.007, 1.08 * Math.pow(1 - clamp(ms / 85), 2.2)), wide = line ? 1.08 : ms < 85 ? 1.08 : 1.08 * Math.pow(1 - clamp((ms - 85) / 95), 1.7) + .012;
      paint(.25, ms > 205 && !line ? 0 : wide, high, 0);
    },
    // A finger lies on the glass: the words light up at once, although it only counts when it is lifted.
    touch: function () { bright = 1.4; },
    leave: function (go) { if (room) room.leave(go); },
    glows: function () { return room ? room.pieces() : []; },
    only: function (names) { fixed = names; soon = 4.5; },
    get name() { return name; }
  };
};
