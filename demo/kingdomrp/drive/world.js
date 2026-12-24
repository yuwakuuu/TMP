// The city of the drive, as one sees it from above: its blocks, its lamps, the cars and whoever is out. One canvas, WebGL 2,
// no library. game.js says what is where; this file only draws. Lengths are blocks: x to the east, y up, z to the south,
// counted from the north-west corner of the city's data. The street lies at y 1.
//
//   KRP_DRIVE_WORLD(canvas, city, picture).then(function (world) { ... })
//   world.solid[i], .wall[i], .soft[i]   what stops a car, what hides one, where it is slow (i = x + z * world.w)
//   world.begin()                     then box(), mark(), car(), glow() for everything that moves
//   world.draw(view)                  and the picture is there
window.KRP_DRIVE_WORLD = function (canvas, city, picture) {
  "use strict";
  var W = city.w, H = city.h, SIDE = 32, ACROSS = Math.ceil(W / SIDE), DOWN = Math.ceil(H / SIDE);
  // How a material is painted, and what shape its block has. The same numbers as in make/city.py.
  var LEAF = 3, WATER = 5, GLOW = 6, SOIL = 7, FULL = 0, THIN = 1, LOW = 2, HIGH = 3, PLATE = 4, SMALL = 5;

  function bytes(text) {
    var raw = atob(text), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function unpack(text) {
    return new Response(new Blob([bytes(text)]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  }

  // ---- The programs. -------------------------------------------------------------------------------------------------

  var HEAD = "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n";
  // Everybody gets the same light: the night, the street lamps, one's own headlights, the police.
  var LIGHT = `
uniform sampler2D uLight; uniform sampler2D uReach; uniform vec2 uSize; uniform vec4 uHead; uniform vec4 uGlow[4]; uniform float uBeam;
vec3 shine(vec3 c, vec3 at, vec3 n, float side, out float shade) {
  vec4 l = texture(uLight, (floor(at.xz) + .5) / uSize);
  if (min(min(at.x, at.z), min(uSize.x - at.x, uSize.y - at.z)) < 0.) l = vec4(0.);   // no lamps in the woods
  shade = at.y < 1.8 ? max(l.g, l.b) : l.g;      // blue: something hangs over this ground
  float lamp = l.r * clamp(1.25 - abs(at.y - 3.) * .07, 0., 1.);
  vec3 o = c * side * mix(1., .56, shade) + c * lamp * vec3(1.6, 1.0, .42) + vec3(1., .55, .16) * lamp * .09;
  vec2 d = at.xz - uHead.xy; float far = length(d) + .001;
  float turn = atan(d.y, d.x) - atan(uHead.w, uHead.z); turn = atan(sin(turn), cos(turn));
  if (abs(turn) < .62 && uBeam > 0.) {
    float reach = texture(uReach, vec2(turn / 1.24 + .5, .5)).r * 40.;
    float beam = smoothstep(.62, .3, abs(turn)) * (1. - smoothstep(4., 31., far)) * smoothstep(1.2, 3.2, far) * step(far, reach + 1.1) * clamp(1.5 - at.y * .13, 0., 1.);
    beam *= n.y > .5 ? 1. : clamp(dot(n.xz, -d) / far * 1.6, 0., 1.);
    beam *= beam * uBeam;
    o += c * beam * vec3(1.15, 1.02, .74) + vec3(.07, .06, .038) * beam;
  }
  for (int i = 0; i < 4; i++) {
    float k = max(0., 1. - distance(at.xz, uGlow[i].xy) / 13.) * uGlow[i].z;
    if (k > 0.) { k *= k; o += (c * 1.6 + .1) * k * (uGlow[i].w > .5 ? vec3(.12, .3, 1.) : vec3(1., .1, .12)); }
  }
  return o;
}
float noise(vec3 p) {
  uvec3 q = uvec3(ivec3(p) + 8192);
  uint h = q.x * 374761393u + q.y * 668265263u + q.z * 1440662683u;
  h = (h ^ (h >> 13)) * 1274126177u;
  return float((h ^ (h >> 16)) & 1023u) / 1023.;
}
// In a hurry the city comes up out of the map in blocks, not in a mist.
void appear(float much) { if (much < 1. && noise(vec3(floor(gl_FragCoord.xy / 5.), 3.)) >= much) discard; }
`;
  var BLOCK_V = HEAD + `
layout(location = 0) in uvec4 a; uniform mat4 uSee; uniform float uRise; out vec3 vP; flat out uint vM; flat out uint vN;
void main() {
  vP = vec3(a.xyz) / 8.; vM = a.w & 255u; vN = a.w >> 8;
  float y = vP.y; if (y > 16.) y = 16. + (y - 16.) * .45;   // the tallest would reach the eye
  gl_Position = uSee * vec4(vP.x, 1. + (y - 1.) * uRise, vP.z, 1.);
}`;
  var BLOCK_F = HEAD + LIGHT + `
in vec3 vP; flat in uint vM; flat in uint vN; uniform sampler2D uMat; uniform float uShow, uTime; out vec4 o;
const vec3 N[5] = vec3[5](vec3(0, 1, 0), vec3(1, 0, 0), vec3(-1, 0, 0), vec3(0, 0, 1), vec3(0, 0, -1));
const float SIDE[5] = float[5](1., .5, .74, .6, .84);     // the moon stands in the north-west
void main() {
  appear(uShow);
  vec3 n = N[vN], q = vP - n * .01, cell = floor(q);
  vec2 uv = vN == 0u ? fract(q.xz) : vN < 3u ? vec2(fract(q.z), 1. - fract(q.y)) : vec2(fract(q.x), 1. - fract(q.y));
  vec2 t = floor(uv * 8.);
  float fine = clamp(1.7 - length(fwidth(q)) * 9., 0., 1.);    // far away the grain would only flicker
  float grain = (noise(floor(q * 8.)) - .5) * fine, spot = noise(cell);
  vec4 m = texelFetch(uMat, ivec2(int(vM), 0), 0); vec3 c = m.rgb; int kind = int(m.a * 255. + .5);
  float side = SIDE[vN], lit = 0.;
  // A crown opens over one's own car: nobody wants to drive under a tree by ear.
  if (kind == 3 && vP.y > 2.2 && noise(floor(q * 2.) + 5.) > smoothstep(1.8, 5.4, distance(vP.xz, uHead.xy))) discard;
  if (kind == 0) c *= 1. + grain * .16 + (spot - .5) * .05;
  else if (kind == 1) { float row = floor(t.y / 2.); bool gap = mod(t.y, 2.) > .5 && fine > .2 && mod(t.x + mod(row, 2.) * 2., 4.) < .5; c *= 1. + grain * .22 - (gap ? .2 : 0.) - (mod(t.y, 2.) > .5 ? .07 * fine : 0.); }
  else if (kind == 2) c *= 1. + grain * .14 - (mod(vN == 0u ? t.x : t.y, 4.) < .5 ? .2 * fine : 0.);
  else if (kind == 3) { c += vec3(.0035, .0059, .0043) * min(vP.y, 34.); c *= 1. + grain * .75 + (spot - .5) * .28; if (vN != 0u) c *= .92; }
  else if (kind == 4) {
    // Somebody is always still up.
    float who = noise(floor(vec3(cell.x / 3., cell.y / 4., cell.z / 3.)) + 77.);
    if (vN != 0u && who < .42) { lit = .55 + who; c = mix(vec3(1., .66, .3), vec3(1., .82, .52), noise(vec3(floor(cell.y / 4.), 5., 9.))); c *= 1. - .3 * uv.y * fine; }
    else c *= 1. + (t.x == 1. || t.x + t.y == 6. ? .5 : 0.) * fine;
  }
  else if (kind == 5) { float wave = noise(vec3(floor(q.xz * vec2(4., 8.)), floor(uTime * 2.5 + spot * 4.))); c *= .78 + .3 * step(.72, wave) + .12 * wave; }
  else if (kind == 6) lit = 1.;
  else if (kind == 7) { c *= 1. + grain * .5 + (spot - .5) * .14; if (noise(floor(q * 8.) + 31.) > .93) c *= 1. + .5 * fine; }
  else if (kind == 8) c *= 1. + grain * .17 + (spot - .5) * .035;
  else if (kind == 9) { c *= 1. + grain * .12 + (spot - .5) * .08; if (t.x < .5 || t.y < .5) c *= 1. - .17 * fine; }
  else if (kind == 10) c *= (.93 + grain * .3) * (noise(floor(q * 4.) + 9.) > .94 ? .6 : 1.);
  if (lit > 0.) { o = vec4(c * lit, 1.); return; }
  float shade; vec3 night = shine(c, vP + n * .55, n, side, shade);
  if (vN != 0u) night *= mix(.72, 1., clamp((vP.y - .9) / 1.6, 0., 1.));
  vec2 edge = min(vP.xz, uSize - vP.xz);                       // towards the woods it gets darker
  o = vec4(night * mix(.5, 1., clamp(min(edge.x, edge.y) / 34., 0., 1.)), 1.);
}`;
  // Round the city there are woods, by night and from above: crowns of blocks, one beside the other, darker the further out.
  var WOOD_V = HEAD + `
layout(location = 0) in vec2 a; uniform mat4 uSee; uniform vec4 uAt; out vec2 vP;
void main() { vP = uAt.xy + a * uAt.zw; gl_Position = uSee * vec4(vP.x, .96, vP.y, 1.); }`;
  var WOOD_F = HEAD + LIGHT + `
in vec2 vP; uniform float uShow; out vec4 o;
float crown(vec2 b) {
  float top = 0.;
  for (int i = 0; i < 9; i++) {
    vec2 c = floor(b / 8.) + vec2(float(i % 3) - 1., float(i / 3) - 1.);
    vec2 at = (c + .15 + .7 * vec2(noise(vec3(c, 1.)), noise(vec3(c, 2.)))) * 8.;
    top = max(top, 1. - distance(b + .5, at) / (2.9 + 2.2 * noise(vec3(c, 3.))));
  }
  return top;
}
void main() {
  appear(uShow);
  vec2 b = floor(vP); float spot = noise(vec3(b, 4.)), grain = noise(vec3(floor(vP * 8.), 5.)) - .5, top = crown(b) + (spot - .5) * .22, shade;
  vec3 c = vec3(.075, .115, .105) * (1. + grain * .3) * (crown(b - 2.) > .1 ? .6 : 1.);
  vec2 off = max(-vP, vP - uSize); float out_ = max(off.x, off.y);
  // They thin out towards the city, so that no edge shows.
  if (top > .06 + .45 * max(0., 1. - out_ / 7.)) c = vec3(.11, .25, .19) * (.45 + .95 * top) * (1. + grain * .6 + (spot - .5) * .3) * (crown(b - 1.) > crown(b) + .12 ? .72 : 1.);
  o = vec4(shine(c, vec3(vP.x, 1., vP.y), vec3(0., 1., 0.), 1., shade) * mix(.5, .12, clamp(out_ / 90., 0., 1.)), 1.);
}`;
  var THING_V = HEAD + `
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec3 aMid; layout(location = 3) in vec2 aT; layout(location = 4) in vec4 aC;
uniform mat4 uSee, uPut; uniform float uLine; out vec3 vP, vN; out vec2 vT; flat out vec4 vC;
void main() {
  vec4 p = uPut * vec4(aP + sign(aP - aMid) * uLine, 1.);
  vP = p.xyz; vN = mat3(uPut) * aN; vT = aT; vC = aC; gl_Position = uSee * p;
  if (uLine > 0.) gl_Position.z += .0009 * gl_Position.w;
}`;
  var THING_F = HEAD + LIGHT + `
in vec3 vP, vN; in vec2 vT; flat in vec4 vC; uniform sampler2D uSheet; uniform vec3 uPaint; uniform float uLine, uShow; uniform vec3 uLamps; out vec4 o;
void main() {
  appear(uShow);
  if (uLine > 0.) { o = vec4(.03, .025, .04, 1.); return; }
  vec3 c = vC.rgb; int kind = int(vC.a + .5); vec3 n = normalize(vN);
  if (vT.x >= 0.) c *= texture(uSheet, vT).rgb;
  if (kind == 1) c *= uPaint;
  if (kind == 2) c = mix(c * .22, vec3(.62, .74, .86), .22);
  if (kind == 3) { o = vec4(mix(vec3(.36, .05, .08), vec3(1., .2, .22), uLamps.x), 1.); return; }
  if (kind == 4) { o = vec4(mix(vec3(.06, .1, .36), vec3(.25, .5, 1.), uLamps.y), 1.); return; }
  if (kind == 5) { o = vec4(c * 1.08, 1.); return; }
  if (kind == 6) { o = vec4(c * mix(.62, 1.35, uLamps.z), 1.); return; }
  float side = n.y > .5 ? 1.02 : clamp(.62 + dot(n, vec3(-.2, .2, -.28)), .4, 1.), shade;
  o = vec4(shine(c * .8, vP, n, side, shade), 1.);
}`;
  var MARK_V = HEAD + `
layout(location = 0) in vec3 aP; layout(location = 1) in vec4 aC; layout(location = 2) in vec3 aS; uniform mat4 uSee; out vec4 vC; out vec3 vS;
void main() { vC = aC; vS = aS; gl_Position = uSee * vec4(aP, 1.); }`;
  // Marks lie on the ground: tyres, the lit way, light of lamps (its fourth number is 0, so it only adds).
  var MARK_F = HEAD + `
in vec4 vC; in vec3 vS; out vec4 o;
void main() {
  float k = 1.;
  if (vS.z > 1.5) k = pow(max(0., 1. - vS.y), 1.7) * max(0., 1. - vS.x * vS.x) * smoothstep(0., .1, vS.y);
  else if (vS.z > .5) { k = max(0., 1. - length(vS.xy)); k *= k; }
  o = vC * k;
}`;
  var MAP_V = HEAD + `
layout(location = 0) in vec2 a; uniform mat4 uSee; uniform vec4 uAt; out vec2 vT;
void main() { vT = a; gl_Position = uSee * vec4(uAt.x + a.x * uAt.z, .98, uAt.y + a.y * uAt.w, 1.); }`;
  var MAP_F = HEAD + `in vec2 vT; uniform sampler2D uPic; uniform float uDim; out vec4 o; void main() { o = vec4(texture(uPic, vT).rgb * uDim, 1.); }`;

  var gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
  if (!gl) return Promise.reject(new Error("no WebGL 2"));

  function program(v, f) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (one) {
      var s = gl.createShader(one[0]);
      gl.shaderSource(s, one[1]); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var name = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[name] = gl.getUniformLocation(p, name); }
    return { p: p, u: u };
  }
  function texture(unit, smooth) {
    var t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return t;
  }

  return Promise.all([unpack(city.blocks), unpack(city.faces), new Promise(function (done, fail) {
    var img = new Image(); img.onload = function () { done(img); }; img.onerror = fail; img.src = city.sheet;
  })]).then(function (got) {
    var raw = new Uint8Array(got[0]), faces = new Int16Array(got[1]), all = W * H, i, x, z;

    // ---- The blocks: how high each column is, how many of its blocks one can see, and which. -------------------------

    var high = raw.subarray(0, all), many = raw.subarray(all, all * 2), first = raw.subarray(all * 2, all * 3), rest = raw.subarray(all * 3);
    var from = new Uint32Array(all), sum = 0;
    for (i = 0; i < all; i++) { from[i] = sum; sum += many[i] - 1; }
    var form = new Uint8Array(256), kind = new Uint8Array(256), dye = new Uint8Array(256 * 4);
    city.mats.forEach(function (m, n) { kind[n] = m[3]; form[n] = m[4]; dye.set([m[0], m[1], m[2], m[3]], n * 4); });
    form[1] = FULL;
    // 0 is air, 1 is something nobody can see from outside, the others are in city.mats.
    function block(i, y) {
      var down = high[i] - y;
      return down < 0 ? 0 : down === 0 ? first[i] : down < many[i] ? rest[from[i] + down - 1] : 1;
    }
    var solid = new Uint8Array(all), wall = new Uint8Array(all), soft = new Uint8Array(all);
    for (i = 0; i < all; i++) {
      var one = block(i, 1), two = block(i, 2), three = block(i, 3);
      if (one || two) solid[i] = (one > 1 && form[one] === THIN) || (!one && form[two] === THIN) ? 2 : 1;
      else if (kind[block(i, 0)] === WATER) solid[i] = 3;
      else if (kind[block(i, 0)] === SOIL) soft[i] = 1;
      if (two && three && form[two] !== THIN && form[three] !== THIN && kind[two] !== LEAF) wall[i] = 1;
    }

    // ---- The light that stands still: lamps, and the shadows of houses. ------------------------------------------------

    // What lies under a crown or an eave isn't in the data: the ground from beside it goes on there.
    var under = new Uint8Array(all), away = new Uint8Array(all).fill(9);
    for (i = 0; i < all; i++) if (high[i] - many[i] < 0 && kind[block(i, 0)] !== GLOW) { away[i] = 0; under[i] = block(i, 0); }
    function goesOn(i, j) { if (away[j] + 1 < away[i]) { away[i] = away[j] + 1; under[i] = under[j]; } }
    for (z = 1; z < H; z++) for (x = 1; x < W; x++) { i = z * W + x; goesOn(i, i - 1); goesOn(i, i - W); }
    for (z = H - 2; z >= 0; z--) for (x = W - 2; x >= 0; x--) { i = z * W + x; goesOn(i, i + 1); goesOn(i, i + W); }

    var glow = new Float32Array(all), R = 9;
    for (i = 0; i < all; i++) {
      for (var k = 0; k < many[i]; k++) {
        var y0 = high[i] - k, m0 = block(i, y0);
        if (m0 < 2 || kind[m0] !== GLOW || y0 > 14) continue;
        var x0 = i % W, z0 = (i / W) | 0, much = form[m0] === SMALL ? 0.5 : 0.8;
        for (z = Math.max(0, z0 - R); z <= Math.min(H - 1, z0 + R); z++) for (x = Math.max(0, x0 - R); x <= Math.min(W - 1, x0 + R); x++) {
          var d = 1 - Math.hypot(x - x0, z - z0) / R;
          if (d > 0) { var at = z * W + x; glow[at] = Math.max(glow[at], d * d * (3 - 2 * d) * much) + d * d * 0.05 * much; }
        }
      }
    }
    var lamps = new Uint8Array(all * 4);
    for (z = 0; z < H; z++) for (x = 0; x < W; x++) {
      i = z * W + x;
      var dark = 0;
      for (var s = 1; s < 9 && !dark; s++) if (x >= s && z >= s && high[i - s * W - s] - high[i] > s * 1.1) dark = 255;
      lamps[i * 4] = Math.min(255, Math.round(Math.min(1, glow[i]) * 7) / 7 * 255); lamps[i * 4 + 1] = dark; lamps[i * 4 + 2] = high[i] > 1 && many[i] <= high[i] ? 255 : 0; lamps[i * 4 + 3] = 255;
    }

    var blocks = program(BLOCK_V, BLOCK_F), things = program(THING_V, THING_F), marks = program(MARK_V, MARK_F), map = program(MAP_V, MAP_F), woods = program(WOOD_V, WOOD_F);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    texture(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, dye);
    texture(1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, lamps);
    texture(2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, got[2]);
    var RAYS = 64, rays = new Uint8Array(RAYS);
    texture(3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, RAYS, 1, 0, gl.RED, gl.UNSIGNED_BYTE, rays);
    texture(4, true);
    // The map of the page lies underneath. Opened as a file from the disk the browser keeps it to itself: then without it.
    var hasMap = true;
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture); } catch (e) { hasMap = false; }

    // ---- From blocks to faces, a piece of 32 by 32 at a time, when it is wanted. -----------------------------------------

    var MOST = 60000, corners = new Uint16Array(MOST * 16), index = gl.createBuffer(), order = new Uint32Array(MOST * 6);
    for (i = 0; i < MOST; i++) order.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
    var pieces = new Array(ACROSS * DOWN), n = 0;

    // Four corners from two edges: p, p + u, p + v, p + u + v. In eighths of a block.
    function face(px, py, pz, ux, uy, uz, vx, vy, vz, what) {
      if (n >= MOST) return;
      var o = n * 16; n++;
      corners[o] = px; corners[o + 1] = py; corners[o + 2] = pz; corners[o + 3] = what;
      corners[o + 4] = px + ux; corners[o + 5] = py + uy; corners[o + 6] = pz + uz; corners[o + 7] = what;
      corners[o + 8] = px + vx; corners[o + 9] = py + vy; corners[o + 10] = pz + vz; corners[o + 11] = what;
      corners[o + 12] = px + ux + vx; corners[o + 13] = py + uy + vy; corners[o + 14] = pz + uz + vz; corners[o + 15] = what;
    }
    function boxed(x0, y0, z0, x1, y1, z1, m) {
      face(x0, y1, z0, 0, 0, z1 - z0, x1 - x0, 0, 0, m);
      face(x1, y1, z1, 0, 0, z0 - z1, 0, y0 - y1, 0, m | 256);
      face(x0, y1, z0, 0, 0, z1 - z0, 0, y0 - y1, 0, m | 512);
      face(x0, y1, z1, x1 - x0, 0, 0, 0, y0 - y1, 0, m | 768);
      face(x1, y1, z0, x0 - x1, 0, 0, 0, y0 - y1, 0, m | 1024);
    }
    function open(m) { return m === 0 || form[m] !== FULL; }
    function beside(x, z, y) { return x < 0 || z < 0 || x >= W || z >= H ? 1 : block(z * W + x, y); }
    function build(cx, cz) {
      n = 0;
      for (var z = cz * SIDE; z < Math.min(H, (cz + 1) * SIDE); z++) {
        var run = null;                                   // equal tops beside each other become one face
        for (var x = cx * SIDE; x <= Math.min(W, (cx + 1) * SIDE); x++) {
          var i = z * W + x, end = x === Math.min(W, (cx + 1) * SIDE), top = end ? 0 : first[i], hy = end ? 0 : high[i];
          var flat = !end && top > 1 && form[top] === FULL;
          if (run && !(flat && top === run.m && hy === run.y)) {
            face(run.x * 8, (run.y + 1) * 8, z * 8, 0, 0, 8, (x - run.x) * 8, 0, 0, run.m); run = null;
          }
          if (end) break;
          if (flat && !run) run = { x: x, y: hy, m: top };
          if (away[i] && away[i] < 9 && under[i] > 1) face(x * 8, 8, z * 8, 0, 0, 8, 8, 0, 0, under[i]);
          for (var k = 0; k < many[i]; k++) {
            var y = hy - k, m = k ? rest[from[i] + k - 1] : top;
            if (m < 2) continue;
            var X = x * 8, Y = y * 8, Z = z * 8, f = form[m];
            if (f === FULL) {
              if (k && open(block(i, y + 1))) face(X, Y + 8, Z, 0, 0, 8, 8, 0, 0, m);
            } else if (f === LOW) boxed(X, Y, Z, X + 8, Y + 4, Z + 8, m);
            else if (f === HIGH) boxed(X, Y + 4, Z, X + 8, Y + 8, Z + 8, m);
            else if (f === PLATE) boxed(X, Y, Z, X + 8, Y + 1, Z + 8, m);
            else if (f === SMALL) boxed(X + 2, Y, Z + 2, X + 6, Y + 5, Z + 6, m);
            else {                                        // fences, panes, posts: a post, and arms to what they touch
              var w = beside(x - 1, z, y), e = beside(x + 1, z, y), no = beside(x, z - 1, y), so = beside(x, z + 1, y);
              if (w || e) boxed(X + (w ? 0 : 3), Y, Z + 3, X + (e ? 8 : 5), Y + 8, Z + 5, m);
              if (no || so) boxed(X + 3, Y, Z + (no ? 0 : 3), X + 5, Y + 8, Z + (so ? 8 : 5), m);
              if (!w && !e && !no && !so) boxed(X + 3, Y, Z + 3, X + 5, Y + 8, Z + 5, m);
            }
          }
          for (var side = 0; side < 4; side++) {          // walls, floor to roof in one where they are alike
            var nx = x + (side === 0 ? 1 : side === 1 ? -1 : 0), nz = z + (side === 2 ? 1 : side === 3 ? -1 : 0), start = -1, was = 0;
            if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
            var ni = nz * W + nx;
            for (k = 0; k <= many[i]; k++) {
              y = hy - k;
              m = k === many[i] ? 0 : k ? rest[from[i] + k - 1] : top;
              if (m < 2 || form[m] !== FULL || !open(block(ni, y))) m = 0;
              if (m === was) continue;
              if (was) {
                var a = (start + 1) * 8, tall = (start - y) * 8, wx = x * 8, wz = z * 8;
                if (side === 0) face(wx + 8, a, wz + 8, 0, 0, -8, 0, -tall, 0, was | 256);
                else if (side === 1) face(wx, a, wz, 0, 0, 8, 0, -tall, 0, was | 512);
                else if (side === 2) face(wx, a, wz + 8, 8, 0, 0, 0, -tall, 0, was | 768);
                else face(wx + 8, a, wz, -8, 0, 0, 0, -tall, 0, was | 1024);
              }
              was = m; start = y;
            }
          }
        }
      }
      var vao = gl.createVertexArray(), data = gl.createBuffer();
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, data); gl.bufferData(gl.ARRAY_BUFFER, corners.subarray(0, n * 16), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 4, gl.UNSIGNED_SHORT, 8, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindVertexArray(null);
      return { vao: vao, faces: n };
    }

    // ---- The cars, as they are in the game. ---------------------------------------------------------------------------------

    var PART = 15, UNIT = 1.12 / 16 / 40, sw = got[2].width, sh = got[2].height;
    function shaped(data, usage) {
      var vao = gl.createVertexArray(), buffer = gl.createBuffer();
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9], [4, 4, 11]].forEach(function (a) {
        gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, PART * 4, a[2] * 4);
      });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindVertexArray(null);
      return { vao: vao, buffer: buffer };
    }
    var row = 0, total = faces.length / 26, garage = {};
    function get(col, r) { return faces[col * total + r]; }
    city.cars.forEach(function (c) {
      var data = new Float32Array(c.faces * 4 * PART);
      for (var f = 0; f < c.faces; f++, row++) {
        var s = [18, 19, 20, 21].map(function (q) { return get(q, row); }), plain = !s[2];
        for (var c4 = 0; c4 < 4; c4++) {
          var v = c4 === 1 ? 2 : c4 === 2 ? 1 : c4, right = v === 1 || v === 3, down = v > 1;
          data.set([get(v * 3, row) * UNIT, get(v * 3 + 1, row) * UNIT, get(v * 3 + 2, row) * UNIT, get(12, row) / 100, get(13, row) / 100, get(14, row) / 100,
            get(15, row) * UNIT, get(16, row) * UNIT, get(17, row) * UNIT, plain ? -1 : (s[0] + (right ? s[2] - 0.02 : 0.02)) / sw, plain ? -1 : (s[1] + (down ? s[3] - 0.02 : 0.02)) / sh,
            get(22, row) / 255, get(23, row) / 255, get(24, row) / 255, get(25, row)], (f * 4 + c4) * PART);
        }
      }
      var made = shaped(data, gl.STATIC_DRAW);
      garage[c.id] = { vao: made.vao, faces: c.faces, half: c.half, seat: c.seats[0], light: c.light, paint: c.paint };
    });

    // ---- What moves: small boxes and marks on the ground, new for every picture. ----------------------------------------------

    var loose = new Float32Array(2600 * 4 * PART), boxes = shaped(loose, gl.DYNAMIC_DRAW), boxed2 = 0;
    var ink = new Float32Array(3400 * 4 * 10), inks = 0, small = 0, markVao = gl.createVertexArray(), markData = gl.createBuffer();
    gl.bindVertexArray(markVao); gl.bindBuffer(gl.ARRAY_BUFFER, markData); gl.bufferData(gl.ARRAY_BUFFER, ink, gl.DYNAMIC_DRAW);
    [[0, 3, 0], [1, 4, 3], [2, 3, 7]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 40, a[2] * 4); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    var plane = gl.createVertexArray();
    gl.bindVertexArray(plane); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    var fleet = [], shining = new Float32Array(16), shone = 0;
    // The sides of a box: which corner first, along what, and the way they look.
    var SIDES = [[0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0], [1, 1, 1, 0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 1, 0, 0, 0, 1, 0, -1, 0, -1, 0, 0], [0, 1, 1, 1, 0, 0, 0, -1, 0, 0, 0, 1], [1, 1, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1], [0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -1, 0]];
    var world = {
      w: W, h: H, solid: solid, wall: wall, soft: soft, garage: garage,
      begin: function () { boxed2 = inks = small = shone = 0; fleet.length = 0; shining.fill(0); },
      // A box from corner a to corner b, put into the world by m (twelve numbers: three axes and a place). colour: 0 to 1.
      // `kind` as in the sheet of a car: 0 plain, 5 shines by itself.
      box: function (m, ax, ay, az, bx, by, bz, r, g, b, kind) {
        if (boxed2 + 6 > 2600) return;
        var sx = bx - ax, sy = by - ay, sz = bz - az, cx = (ax + bx) / 2, cy = (ay + by) / 2, cz = (az + bz) / 2;
        var mx = m[0] * cx + m[3] * cy + m[6] * cz + m[9], my = m[1] * cx + m[4] * cy + m[7] * cz + m[10], mz = m[2] * cx + m[5] * cy + m[8] * cz + m[11];
        for (var s = 0; s < 6; s++) {
          var q = SIDES[s], o = boxed2++ * 4 * PART;
          var nx = m[0] * q[9] + m[3] * q[10] + m[6] * q[11], ny = m[1] * q[9] + m[4] * q[10] + m[7] * q[11], nz = m[2] * q[9] + m[5] * q[10] + m[8] * q[11];
          for (var v = 0; v < 4; v++, o += PART) {
            var u = v & 1, w = v >> 1;
            var px = ax + sx * (q[0] + q[3] * u + q[6] * w), py = ay + sy * (q[1] + q[4] * u + q[7] * w), pz = az + sz * (q[2] + q[5] * u + q[8] * w);
            loose[o] = m[0] * px + m[3] * py + m[6] * pz + m[9]; loose[o + 1] = m[1] * px + m[4] * py + m[7] * pz + m[10]; loose[o + 2] = m[2] * px + m[5] * py + m[8] * pz + m[11];
            loose[o + 3] = nx; loose[o + 4] = ny; loose[o + 5] = nz; loose[o + 6] = mx; loose[o + 7] = my; loose[o + 8] = mz;
            loose[o + 9] = loose[o + 10] = -1; loose[o + 11] = r; loose[o + 12] = g; loose[o + 13] = b; loose[o + 14] = kind || 0;
          }
        }
      },
      // Four corners on the ground (x, z each), a colour with the light already counted in, and how it fades: 0 not, 1 to the
      // rim, 2 like a lamp from its first side to its last. Marks for the small map come after small().
      mark: function (x0, z0, x1, z1, x2, z2, x3, z3, r, g, b, a, fade, y) {
        if (inks + 1 > 3400) return;
        var o = inks++ * 40, p = [x0, z0, x1, z1, x2, z2, x3, z3];
        for (var v = 0; v < 4; v++, o += 10) {
          ink[o] = p[v * 2]; ink[o + 1] = y || 1.02; ink[o + 2] = p[v * 2 + 1]; ink[o + 3] = r; ink[o + 4] = g; ink[o + 5] = b; ink[o + 6] = a;
          ink[o + 7] = fade ? (v & 1) * 2 - 1 : 0; ink[o + 8] = fade === 2 ? v >> 1 : fade ? (v >> 1) * 2 - 1 : 0; ink[o + 9] = fade || 0;
        }
      },
      small: function () { small = inks; },
      // look: {id, paint: [r, g, b], red, blue, brake}; tilt and roll in radians
      car: function (look, x, y, z, turn, roll, pitch) { fleet.push([look, x, y, z, turn, roll || 0, pitch || 0]); },
      glow: function (x, z, much, blue) { if (shone < 4) { shining.set([x, z, much, blue ? 1 : 0], shone * 4); shone++; } },
      // One's own headlights end where the first wall is.
      beam: function (x, z, turn) {
        for (var i = 0; i < RAYS; i++) {
          var a = turn + ((i + 0.5) / RAYS - 0.5) * 1.24, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5, px = x, pz = z, far = 0;
          for (; far < 34; far += 0.5) { px += c; pz += s; if (wall[(pz | 0) * W + (px | 0)]) break; }
          rays[i] = Math.min(255, (far + 0.5) / 40 * 255);
        }
        gl.activeTexture(gl.TEXTURE3); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RAYS, 1, gl.RED, gl.UNSIGNED_BYTE, rays);
      },
      ready: function (rect) { return ask(rect, 1e9); },
      draw: draw,
      wait: function () { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); },
      lost: function () { return gl.isContextLost(); },
      count: function () { return { faces: drawn, pieces: held }; }
    };

    // Builds what is missing in a rectangle (x0, z0, x1, z1), nearest first, for at most `ms`. True when all of it is there.
    var held = 0, drawn = 0, turnNo = 0;
    function ask(r, ms) {
      var until = performance.now() + ms, mid = [(r[0] + r[2]) / 2 / SIDE, (r[1] + r[3]) / 2 / SIDE], miss = [];
      for (var cz = Math.max(0, Math.floor(r[1] / SIDE)); cz <= Math.min(DOWN - 1, Math.floor(r[3] / SIDE)); cz++) {
        for (var cx = Math.max(0, Math.floor(r[0] / SIDE)); cx <= Math.min(ACROSS - 1, Math.floor(r[2] / SIDE)); cx++) {
          if (!pieces[cz * ACROSS + cx]) miss.push([Math.hypot(cx + 0.5 - mid[0], cz + 0.5 - mid[1]), cx, cz]);
        }
      }
      miss.sort(function (a, b) { return a[0] - b[0]; });
      while (miss.length && performance.now() < until) { var m = miss.shift(); pieces[m[2] * ACROSS + m[1]] = build(m[1], m[2]); held++; }
      if (held > 190) tidy();
      return !miss.length;
    }
    function tidy() {
      pieces.forEach(function (p, i) { if (p && turnNo - (p.used || 0) > 600) { gl.deleteVertexArray(p.vao); pieces[i] = undefined; held--; } });
    }

    // ---- The picture. ------------------------------------------------------------------------------------------------------------

    var see = new Float32Array(16), put = new Float32Array(16), ONE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    // From (x, y, z + back) down to (x, 1, z). tx and ty: how much of the world one sees to each side, per block of distance.
    function look(x, y, z, back, tx, ty) {
      var len = Math.hypot(y - 1, back), fy = -(y - 1) / len, fz = -back / len;       // the way one looks
      var ux = 0, uy = -fz, uz = fy, near = 6, off = y * 2 + 300;                              // up on the screen is north
      var ex = x, ey = y, ez = z + back, a = -(off + near) / (off - near), b = -2 * off * near / (off - near);
      var r = [1, 0, 0, -ex], u = [ux, uy, uz, -(uy * ey + uz * ez)], f = [0, fy, fz, -(fy * ey + fz * ez)];
      for (var i = 0; i < 4; i++) { see[i * 4] = r[i] / tx; see[i * 4 + 1] = u[i] / ty; see[i * 4 + 2] = -a * f[i] + (i === 3 ? b : 0); see[i * 4 + 3] = f[i]; }
      return see;
    }
    function lights(u, v) {
      gl.uniform1i(u.uLight, 1); gl.uniform1i(u.uReach, 3); gl.uniform2f(u.uSize, W, H);
      gl.uniform4f(u.uHead, v.head[0], v.head[1], Math.cos(v.head[2]), Math.sin(v.head[2])); gl.uniform1f(u.uBeam, v.beam); gl.uniform4fv(u.uGlow, shining);
    }
    function ground(m, dim) {
      gl.useProgram(map.p); gl.uniformMatrix4fv(map.u.uSee, false, m); gl.uniform1i(map.u.uPic, 4); gl.uniform1f(map.u.uDim, dim);
      gl.uniform4f(map.u.uAt, -312 - city.x0, -462 - city.z0, 624, 791);              // where the page's map lies
      gl.bindVertexArray(plane); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function marked(m, a, b) {
      if (b <= a) return;
      gl.useProgram(marks.p); gl.uniformMatrix4fv(marks.u.uSee, false, m);
      gl.bindVertexArray(markVao); gl.drawElements(gl.TRIANGLES, (b - a) * 6, gl.UNSIGNED_INT, a * 24);
    }
    // view: {x, z, y, back, tx, ty, rise, show, head: [x, z, turn], beam, time, map: {x, y, size, span, at: [x, z]}, ms}
    // Smooth edges come from a sheet of our own. With the browser's (antialias: true) one picture in four came without the ground on
    // NVIDIA cards under Linux.
    var sheet = gl.createFramebuffer(), colours = gl.createRenderbuffer(), depths = gl.createRenderbuffer(), sheetW = 0, sheetH = 0;
    function sheeted(w, h) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheet);
      if (sheetW === w && sheetH === h) return;
      sheetW = w; sheetH = h;
      var fine = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
      [[colours, gl.RGBA8, gl.COLOR_ATTACHMENT0], [depths, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(function (b) {
        gl.bindRenderbuffer(gl.RENDERBUFFER, b[0]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, fine, b[1], w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, b[2], gl.RENDERBUFFER, b[0]);
      });
    }
    function draw(v) {
      var i, wide = gl.drawingBufferWidth, tall = gl.drawingBufferHeight, ratio = wide / canvas.clientWidth;
      turnNo++;
      sheeted(wide, tall);
      gl.viewport(0, 0, wide, tall);
      gl.clearColor(0.043, 0.039, 0.051, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var m = look(v.x, v.y, v.z, v.back, v.tx, v.ty), rx = v.tx * (v.y - 1) + 3, rz = v.ty * (v.y - 1) + 3 + v.back * 0.4;
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      var rect = [v.x - rx, v.z - rz, v.x + rx, v.z + rz];
      if (v.near) { rect[0] = Math.max(rect[0], v.near[0]); rect[1] = Math.max(rect[1], v.near[1]); rect[2] = Math.min(rect[2], v.near[2]); rect[3] = Math.min(rect[3], v.near[3]); }
      // The map lies under the city as long as a piece of it is missing: there is never a hole to look through.
      var whole = v.show > 0 && ask(rect, 6);
      if (hasMap && (v.show < 1 || v.near || !whole)) ground(m, 1);
      drawn = 0;
      if (v.show > 0 && (rect[0] < 0 || rect[1] < 0 || rect[2] > W || rect[3] > H)) {
        gl.useProgram(woods.p); lights(woods.u, v); gl.uniformMatrix4fv(woods.u.uSee, false, m); gl.uniform1f(woods.u.uShow, v.show);
        gl.bindVertexArray(plane);
        [[-160, -160, W + 320, 160], [-160, H, W + 320, 160], [-160, 0, 160, H], [W, 0, 160, H]].forEach(function (r) { gl.uniform4fv(woods.u.uAt, r); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
      }
      if (v.show > 0) {
        if (v.show >= 1) ask([rect[0] - 24, rect[1] - 24, rect[2] + 24, rect[3] + 24], 1.5);
        gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
        gl.useProgram(blocks.p); lights(blocks.u, v); gl.uniform1i(blocks.u.uMat, 0); gl.uniformMatrix4fv(blocks.u.uSee, false, m);
        gl.uniform1f(blocks.u.uRise, v.rise); gl.uniform1f(blocks.u.uShow, v.show); gl.uniform1f(blocks.u.uTime, v.time);
        for (var cz = Math.max(0, Math.floor(rect[1] / SIDE)); cz <= Math.min(DOWN - 1, Math.floor(rect[3] / SIDE)); cz++) {
          for (var cx = Math.max(0, Math.floor(rect[0] / SIDE)); cx <= Math.min(ACROSS - 1, Math.floor(rect[2] / SIDE)); cx++) {
            var p = pieces[cz * ACROSS + cx];
            if (!p || !p.faces) continue;
            p.used = turnNo; drawn += p.faces;
            gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.faces * 6, gl.UNSIGNED_INT, 0);
          }
        }
        // Marks first, so that cars and people stand on them.
        gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, markData); gl.bufferSubData(gl.ARRAY_BUFFER, 0, ink, 0, inks * 40);
        marked(m, 0, small || inks);
        gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);

        gl.useProgram(things.p); lights(things.u, v); gl.uniformMatrix4fv(things.u.uSee, false, m); gl.uniform1i(things.u.uSheet, 2); gl.uniform1f(things.u.uShow, v.show);
        for (i = 0; i < fleet.length; i++) {
          var c = fleet[i], g = garage[c[0].id], cs = Math.cos(c[4]), sn = Math.sin(c[4]), cr = Math.cos(c[5]), sr = Math.sin(c[5]), cp = Math.cos(c[6]), sp = Math.sin(c[6]);
          // A car looks along its own z; its left is x. Leaning first, then turned to where it goes.
          var ax = [sn, 0, -cs], az = [cs * cp, -sp, sn * cp], ay = [cs * sp, cp, sn * sp];
          put.set([ax[0] * cr + ay[0] * sr, ax[1] * cr + ay[1] * sr, ax[2] * cr + ay[2] * sr, 0, ay[0] * cr - ax[0] * sr, ay[1] * cr - ax[1] * sr, ay[2] * cr - ax[2] * sr, 0, az[0], az[1], az[2], 0, c[1], c[2], c[3], 1]);
          gl.uniformMatrix4fv(things.u.uPut, false, put); gl.uniform3fv(things.u.uPaint, c[0].paint); gl.uniform3f(things.u.uLamps, c[0].red || 0, c[0].blue || 0, c[0].brake || 0);
          gl.bindVertexArray(g.vao);
          gl.uniform1f(things.u.uLine, 0.085); gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, g.faces * 6, gl.UNSIGNED_INT, 0);
          gl.uniform1f(things.u.uLine, 0); gl.cullFace(gl.BACK); gl.drawElements(gl.TRIANGLES, g.faces * 6, gl.UNSIGNED_INT, 0);
        }
        if (boxed2) {
          gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, boxes.buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, loose, 0, boxed2 * 4 * PART);
          gl.uniformMatrix4fv(things.u.uPut, false, ONE); gl.bindVertexArray(boxes.vao);
          gl.uniform1f(things.u.uLine, 0.035); gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, boxed2 * 6, gl.UNSIGNED_INT, 0);
          gl.uniform1f(things.u.uLine, 0); gl.cullFace(gl.BACK); gl.drawElements(gl.TRIANGLES, boxed2 * 6, gl.UNSIGNED_INT, 0);
        }
      }
      if (v.map && v.show >= 1) {
        var q = v.map, px = Math.round(q.x * ratio), size = Math.round(q.size * ratio), py = tall - Math.round(q.y * ratio) - size, rim = Math.round(5 * ratio);
        gl.enable(gl.SCISSOR_TEST); gl.scissor(px - rim, py - rim, size + rim * 2, size + rim * 2); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.scissor(px, py, size, size); gl.viewport(px, py, size, size); gl.clearColor(0.02, 0.03, 0.04, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
        var half = q.span / 2, flat = new Float32Array([1 / half, 0, 0, 0, 0, 0, 0, 0, 0, -1 / half, 0, 0, -q.at[0] / half, q.at[1] / half, 0, 1]);
        if (hasMap) ground(flat, 1.25);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); marked(flat, small, inks);
        gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
      }
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sheet); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      gl.blitFramebuffer(0, 0, wide, tall, 0, 0, wide, tall, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    return world;
  });
};
