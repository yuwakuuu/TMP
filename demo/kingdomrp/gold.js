// LEGACY in 24 karat: a solid block of gold that turns in the dark. One may take hold of it.
// No library: the outline comes from img/legacy-3d.bin (made by img/make/legacy_3d.py), the cut, the polish and the room
// it mirrors are worked out on the graphics card. Without WebGL 2 the still picture stays where it is.
(function () {
  "use strict";
  var stage = document.querySelector("[data-gold]");
  if (!stage) return;
  // A still that doesn't come leaves no empty frame. When the shape doesn't come either there is nothing to show at all.
  var still = stage.querySelector("img"), broken = false, bare = false;
  function lost() { broken = true; still.style.visibility = "hidden"; if (bare) stage.parentNode.hidden = true; }
  function flat() { bare = true; if (broken) stage.parentNode.hidden = true; }
  still.addEventListener("error", lost);
  if (still.complete && still.currentSrc && !still.naturalWidth) lost();
  if (!window.WebGL2RenderingContext || !("IntersectionObserver" in window)) return flat();

  var less = window.matchMedia("(prefers-reduced-motion: reduce)");
  function calm() { return less.matches || !!(window.City && window.City.calm); }

  // ---- What it is made of ------------------------------------------------------------------------------------------------

  var HALF = 78, BEVEL = 58;            // half the block's thickness without the cut; how wide the cut is (as in the maker)
  var MIDDLE = 305, FLOOR = -640;       // the height it turns around; the floor, seen from there
  var WIDE = 2845, HIGH = 1700;         // what always has to fit; the still picture has the same shape
  var EYE = [0, 430, 5000], LOOK = -160;
  var START = -0.4, TURN = 0.44;        // the angle of the still picture; how fast it turns, in radians a second
  var RIM = 96;                         // how far around the letters distances are known

  var HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n";
  // A picture that fills whatever is drawn into.
  var FULL = HEAD + "out vec2 v;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;v=q;gl_Position=vec4(q*2.-1.,0,1);}";

  // How far every spot is from the edge, and which way the edge lies: one box around every piece of the outline, the nearest wins.
  var EDGE_V = HEAD + "layout(location=0) in vec4 s;uniform vec4 box;out vec2 p;flat out vec4 e;const float R=" + RIM + ".;" +
    "void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);p=mix(min(s.xy,s.zw)-R,max(s.xy,s.zw)+R,q);e=s;gl_Position=vec4((p-box.xy)*box.zw*2.-1.,0,1);}";
  var EDGE_F = HEAD + "in vec2 p;flat in vec4 e;uniform float side;out vec4 o;void main(){" +
    "vec2 a=e.zw-e.xy,q=p-e.xy;float f=clamp(dot(q,a)/dot(a,a),0.,1.);vec2 d=q-a*f;float l=length(d);if(l>" + RIM + ".)discard;" +
    "vec2 n=l>.05?d/l*-side:normalize(vec2(a.y,-a.x));" +
    // The slope of the cut: steep at the edge, easing into a low roof.
    "float t=l/" + BEVEL + ".,s=side<0.?1.217:t<1.?.62+.597*cos(t*1.5708):.1;" +
    "o=vec4(n*s,l*side,1);gl_FragDepth=l/" + RIM + ".;}";
  var MASK_V = HEAD + "layout(location=0) in vec4 s;uniform vec4 box;void main(){gl_Position=vec4((s.xy-box.xy)*box.zw*2.-1.,0,1);}";
  var MASK_F = HEAD + "out vec4 o;void main(){o=vec4(0);}";

  var BLUR = HEAD + "in vec2 v;uniform sampler2D A;uniform vec2 way;uniform float wide;out vec4 o;void main(){vec4 c=vec4(0);float w=0.;" +
    "for(int i=-7;i<8;i++){float f=float(i),g=exp(-f*f/(2.*wide*wide));c+=texture(A,v+way*f)*g;w+=g;}o=c/w;}";

  var GOLD_V = HEAD + "layout(location=0) in vec4 s;uniform mat3 M;uniform mat4 V;uniform float flip;out vec3 p,w;flat out float k;" +
    "void main(){p=s.xyz;k=s.w;w=M*(p-vec3(0," + MIDDLE + ",0));vec3 q=w;if(flip>0.)q.y=2.*" + FLOOR + ".-q.y;gl_Position=V*vec4(q,1);}";
  var GOLD_F = HEAD + "in vec3 p,w;flat in float k;out vec4 o;uniform sampler2D N;uniform mat3 M;uniform vec3 eye,hit;uniform vec4 box;" +
    "uniform float t,flip,flash;uniform int low;const float T=" + HALF + ".;const vec3 AU=vec3(1.,.745,.235);const float NEAR=.00034;" +

    // The room: a dark floor, a warm line where it ends, soft boxes above and beside, two lamps that wander.
    "float up(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}" +
    "float card(vec2 q,vec2 h,float b){b=min(b,.7);q=abs(q);return up(h.x+b,h.x-b,q.x)*up(h.y+b,h.y-b,q.y);}" +
    "vec3 room(vec3 r,float b){float y=r.y,m,x,u;vec2 q;" +
    "vec3 c=mix(vec3(.012,.004,.001),vec3(.13,.045,.008),up(-.9,-.2,y));" +
    "c+=vec3(1.7,1.05,.42)*up(-.36-b,-.17,y)*up(.0+b,-.10-b,y)*(.62-.45*r.x);" +
    "c+=vec3(.50,.29,.10)*up(.08,.75,y)*(.65+.55*sin(r.x*5.+r.z*3.));" +
    // Above: a wide soft box and two tubes beside it.
    "u=max(y,.02);m=b*1.6/u;q=r.xz/u-vec2(-.35,.36);c+=vec3(6.2,5.7,4.8)*up(0.,.2,y)*max(0.,.8-.35*q.x)*" +
    "(card(q,vec2(1.05,.26),m)+.8*card(q-vec2(0,-.52),vec2(1.3,.07),m)+.5*card(q-vec2(0,.50),vec2(1.3,.04),m));" +
    "x=max(abs(r.x),.02);m=b*1.5/x;q=vec2(r.z,y)/x;" +
    "if(r.x<0.){q-=vec2(.55,.35);c+=vec3(5.6,4.9,3.9)*card(q,vec2(.15,.85),m)*max(0.,.7+.5*q.y)+vec3(2.2,1.5,.7)*card(q-vec2(.42,0),vec2(.04,.85),m);}" +
    "else{q-=vec2(.42,.30);c+=vec3(3.4,2.5,1.4)*card(q,vec2(.06,.75),m)+vec3(.80,.40,.09)*card(q-vec2(-.8,-.1),vec2(.35,.5),m);}" +
    "u=max(r.z,.02);if(r.z>0.)c+=vec3(1.2,.86,.44)*card(r.xy/u-vec2(-.1,.42),vec2(.8,.15),b*1.5/u);" +
    "vec3 a=normalize(vec3(sin(t*.61)*1.1,.5+.2*sin(t*.37),.8)),e=normalize(vec3(cos(t*.43)*1.3,.15,.7));" +
    "c+=vec3(11.,10.,8.)*(1.+flash*2.)*up(.990-b*.35,.997,dot(r,a))+vec3(4.4,3.2,1.5)*(1.+flash*3.)*up(.985-b*.4,.996,dot(r,e));" +
    "return c;}" +

    "void main(){" +
    "vec4 s=texture(N,(p.xy-box.xy)*box.zw);vec2 g=s.xy;" +
    // Poured by hand: not quite flat. And when it is struck, waves run over it.
    "g+=.017*vec2(sin(p.x*.021+p.y*.013+p.z*.02)+sin(p.y*.034-1.),sin(p.y*.019-p.x*.016+2.)+sin(p.x*.031+p.z*.03));" +
    "if(hit.z<3.){vec2 d=p.xy-hit.xy;float l=length(d)+1.;g+=d/l*.22*exp(-hit.z*2.4-l*.0006)*sin(l*.045-hit.z*46.)*smoothstep(0.,120.,hit.z*7000.-l);}" +
    // The edge between the side and the cut is rounded by the light alone.
    "vec3 n;float z=k==0.?sign(p.z):k;vec3 f=normalize(vec3(g,z)),h=normalize(vec3(g,k==0.?0.:z*.0001)+1e-5);" +
    "if(k==0.)n=normalize(mix(f+h,h*1.2,smoothstep(0.,7.,T-abs(p.z))));else n=normalize(mix(f+h,f*1.2,smoothstep(0.,6.,s.z)));" +
    "vec3 v=normalize(w-(flip>0.?vec3(eye.x,2.*" + FLOOR + ".-eye.y,eye.z):eye)),W=M*n;float c=min(dot(-v,W),1.);if(c<.02){W=normalize(W-v*(.02-c));c=.02;}" +
    "vec3 r=reflect(v,W);float b=.035+min(.25,length(fwidth(r))*.5);if(low>0)b+=.08;" +
    "vec3 F=AU+(1.-AU)*pow(1.-c,5.);" +
    "vec3 C=room(normalize(r+w*NEAR),b)*F;" +
    // The light behind it catches the edges.
    "C+=vec3(1.,.70,.30)*pow(1.-c,4.)*.22;" +
    "if(flip>0.){float y=w.y-(" + FLOOR + ".);o=vec4((1.-exp(-C*.9))*exp(-y*.0021)*step(0.,y),1);return;}" +
    "if(low>0){o=vec4(max(C-1.6,0.)*.12,1);return;}" +
    "C=1.-exp(-C*1.05-C*C*.2);C=pow(C,vec3(1./2.2));C=mix(C,C*C*(3.-2.*C),.38);" +
    "float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));o=vec4(C+(d-.5)/255.,1);}";

  // Behind it: the light around it, the polished floor. After it: what shines so much that it spills over.
  var BACK = HEAD + "in vec2 v;uniform sampler2D A,B,C,D;uniform vec2 size;uniform vec3 eye;uniform vec4 cam;uniform float over,flash;out vec4 o;void main(){" +
    "vec4 a=texture(A,v),c=texture(C,v);vec3 L;if(over>0.){L=texture(D,v).rgb+1.-exp(-a.rgb*1.1-c.rgb*.9);o=vec4(L+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.00583715,.06711056))))-.5)/255.,1);return;}" +
    "vec2 q=(v*2.-1.)*size;vec3 r=vec3(q.x,q.y*cam.y+cam.x,q.y*cam.x-cam.y);" +
    "L=vec3(1.,.56,.11)*(pow(a.a,2.)*.75+pow(c.a,1.9)*(.17+flash*.25));" +
    "if(r.y<0.){vec3 p=eye+r*((" + FLOOR + ".-eye.y)/r.y);float g=exp(-p.x*p.x/1.3e6-p.z*p.z/9e5);" +
    "L+=vec3(.016,.009,.004)*g+texture(B,v).rgb*vec3(.50,.36,.19);}" +
    "L*=smoothstep(1.,.72,abs(v.x*2.-1.)*size.x/max(size.x,.31))*smoothstep(0.,.26,v.y)*smoothstep(1.,.90,v.y);" +
    "L=pow(1.-exp(-L),vec3(1./2.2));float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));o=vec4(L+(d-.5)/255.,1);}";

  // A glint: four thin rays and a soft heart.
  var STAR_V = HEAD + "uniform vec4 at;uniform float turn;out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float c=cos(turn),s=sin(turn);" +
    "gl_Position=vec4(at.xy+mat2(c,s,-s,c)*q*at.zw,0,1);}";
  var STAR_F = HEAD + "in vec2 q;uniform float much;out vec4 o;float ray(float a,float b){a=max(1.-abs(a),0.);b/=.010+.03*a;return a*a*exp(-b*b);}" +
    "void main(){float r=length(q),s=ray(q.x,q.y)+ray(q.y,q.x)+exp(-r*r/.006)+.22*exp(-r*r/.07);o=vec4(vec3(1.,.93,.74)*s*clamp((1.-r)*4.,0.,1.)*much,1);}";

  // ---- Setting it up -----------------------------------------------------------------------------------------------------------

  var label = stage.getAttribute("aria-label");
  var canvas = null, gl = null, P = {}, G = {}, X = {}, ready = false, shown = false, seen = false, bin = null;

  function unpack(buffer) {
    var head = new Uint16Array(buffer, 0, 5), at = 10, points = head[0], edge = head[1];
    function take(Kind, n) { var a = new Kind(buffer, at, n); at += a.byteLength; return a; }
    var loops = take(Uint16Array, head[2]), tips = take(Uint16Array, head[4]);
    var dx = take(Int16Array, points), dy = take(Int16Array, points), up = take(Uint8Array, points);
    at += at % 2;
    var flow = take(Uint16Array, head[3] * 3), i, x = 0, y = 0, xy = [], ink = [], lines = [], faces = [], top = 0;
    for (i = 0; i < points; i++) xy.push([(x += dx[i]) / 4, (y += dy[i]) / 4]);
    // Front, back, then the sides: x, y, z and which of them it is.
    [1, -1].forEach(function (k) { for (i = 0; i < points; i++) ink.push(xy[i][0], xy[i][1], k * (HALF + up[i] / 2), k); });
    var one = [];
    for (i = 0; i < flow.length; i++) {
      var d = flow[i] > 32767 ? flow[i] - 65536 : flow[i], n = top - d + 1;
      if (n > top) top = n;
      one.push(n);
    }
    faces = one.slice();
    for (i = 0; i < one.length; i += 3) faces.push(one[i] + points, one[i + 2] + points, one[i + 1] + points);
    var from = 0, base = points * 2;
    for (i = 0; i < edge; i++) ink.push(xy[i][0], xy[i][1], HALF, 0, xy[i][0], xy[i][1], -HALF, 0);
    [].forEach.call(loops, function (many) {
      for (i = 0; i < many; i++) {
        var a = from + i, b = from + (i + 1) % many, u = base + a * 2, w = base + b * 2;
        lines.push(xy[a][0], xy[a][1], xy[b][0], xy[b][1]);
        faces.push(u, u + 1, w, w, u + 1, w + 1);
      }
      from += many;
    });
    var l = 1e9, b = 1e9, r = -1e9, t = -1e9;
    xy.forEach(function (p) { l = Math.min(l, p[0]); r = Math.max(r, p[0]); b = Math.min(b, p[1]); t = Math.max(t, p[1]); });
    return { ink: new Float32Array(ink), faces: new Uint16Array(faces), front: one.length, lines: new Float32Array(lines),
             tips: [].map.call(tips, function (i) { return xy[i]; }), box: [l - RIM, b - RIM, r - l + 2 * RIM, t - b + 2 * RIM] };
  }

  function program(name, vertex, fragment) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(function (one) {
      var s = gl.createShader(one[0]);
      gl.shaderSource(s, one[1]); gl.compileShader(s); gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    P[name] = { it: p, of: {} };
  }
  function use(name, values) {
    var p = P[name];
    gl.useProgram(p.it);
    for (var key in values) {
      var v = values[key], where = key in p.of ? p.of[key] : (p.of[key] = gl.getUniformLocation(p.it, key));
      if (typeof v === "number") gl.uniform1f(where, v);
      else if (v.whole !== undefined) gl.uniform1i(where, v.whole);
      else if (v.length === 16) gl.uniformMatrix4fv(where, false, v);
      else if (v.length === 9) gl.uniformMatrix3fv(where, false, v);
      else gl["uniform" + v.length + "fv"](where, v);
    }
  }
  function whole(n) { return { whole: n }; }

  // Something to draw into: a picture, and depth where it is needed.
  function sheet(w, h, fine, deep) {
    var s = { w: w, h: h, tex: gl.createTexture(), fbo: gl.createFramebuffer() };
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.texStorage2D(gl.TEXTURE_2D, deep === "mip" ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, fine ? gl.RGBA16F : gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, deep === "mip" ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.tex, 0);
    if (deep) {
      s.deep = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, s.deep);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, s.deep);
    }
    return s;
  }
  // The same with smooth edges: drawn in four parts a pixel, then melted into a sheet one can read. (Leaving that to the canvas
  // lost a whole piece of the picture now and then on some graphics cards.)
  function smooth(w, h) {
    var s = { w: w, h: h, fbo: gl.createFramebuffer(), ink: gl.createRenderbuffer(), deep: gl.createRenderbuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo);
    [[s.ink, gl.RGBA8, gl.COLOR_ATTACHMENT0], [s.deep, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(function (one) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, one[0]);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), one[1], w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, one[2], gl.RENDERBUFFER, one[0]);
    });
    return s;
  }
  function melt(from, to) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fbo);
    gl.blitFramebuffer(0, 0, from.w, from.h, 0, 0, to.w, to.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
  }
  function drop(s) { if (s) { gl.deleteTexture(s.tex); gl.deleteFramebuffer(s.fbo); if (s.deep) gl.deleteRenderbuffer(s.deep); if (s.ink) gl.deleteRenderbuffer(s.ink); } }
  function onto(s) { gl.bindFramebuffer(gl.FRAMEBUFFER, s ? s.fbo : null); gl.viewport(0, 0, s ? s.w : canvas.width, s ? s.h : canvas.height); }
  function show(unit, s) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, s.tex); return whole(unit); }
  function full() { gl.bindVertexArray(G.none); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function blur(from, to, x, y, wide) { onto(to); use("blur", { A: show(1, from), way: [x / from.w, y / from.h], wide: wide }); full(); }

  function begin() {
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
    if (!gl) return flat();
    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ready = shown = false; stage.classList.remove("live"); });
    canvas.addEventListener("webglcontextrestored", build);
    gl.flush();
    setTimeout(build, 150);           // asked for anything at once, the graphics card would keep the whole page waiting
  }
  function build() {
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return;
    P = {}; X = {};
    program("edge", EDGE_V, EDGE_F); program("mask", MASK_V, MASK_F); program("blur", FULL, BLUR);
    program("gold", GOLD_V, GOLD_F); program("back", FULL, BACK); program("star", STAR_V, STAR_F);
    // Where the browser can, it translates them beside the page; the page doesn't wait for it, and doesn't ask too early.
    var beside = gl.getExtension("KHR_parallel_shader_compile");
    gl.flush();
    setTimeout(function wait() {
      if (gl.isContextLost()) return;
      if (beside && Object.keys(P).some(function (n) { return !gl.getProgramParameter(P[n].it, beside.COMPLETION_STATUS_KHR); })) return void setTimeout(wait, 60);
      for (var n in P) if (!gl.getProgramParameter(P[n].it, gl.LINK_STATUS)) return;
      cast();
    }, 300);
  }

  // Once: the distances and slopes that all the polish comes from.
  function cast() {
    var shape = unpack(bin), w = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)), h = Math.round(w * shape.box[3] / shape.box[2]);
    G = { none: gl.createVertexArray(), body: gl.createVertexArray(), lines: gl.createVertexArray(), many: shape.faces.length, tips: shape.tips };
    function fill(vao, data, step) {
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(0, step);
    }
    fill(G.lines, shape.lines, 1);
    fill(G.body, shape.ink, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, shape.faces, gl.STATIC_DRAW);
    G.box = [shape.box[0], shape.box[1], 1 / shape.box[2], 1 / shape.box[3]];

    var raw = sheet(w, h, true, true), half = sheet(w, h, true), done = sheet(w, h, true, "mip");
    onto(raw);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return;
    gl.clearColor(0, 0, -RIM, 0); gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.colorMask(false, false, false, false);
    gl.stencilFunc(gl.ALWAYS, 1, 1); gl.stencilOp(gl.REPLACE, gl.REPLACE, gl.REPLACE);
    gl.bindVertexArray(G.body);
    use("mask", { box: G.box });
    gl.drawElements(gl.TRIANGLES, shape.front, gl.UNSIGNED_SHORT, 0);
    gl.colorMask(true, true, true, true); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
    gl.bindVertexArray(G.lines);
    [1, -1].forEach(function (side) {
      gl.stencilFunc(gl.EQUAL, side > 0 ? 1 : 0, 1);
      use("edge", { box: G.box, side: side });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shape.lines.length / 4);
    });
    gl.disable(gl.STENCIL_TEST); gl.disable(gl.DEPTH_TEST);
    var soft = 4.2 * w * G.box[2];
    blur(raw, half, 1, 0, soft); blur(half, done, 0, 1, soft);
    show(0, done); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 3);
    drop(raw); drop(half); G.map = done;
    ready = true; size(); wake();
  }

  // ---- How big, how fine -----------------------------------------------------------------------------------------------------------

  var FINE = [1, 0.8, 0.64, 0.5], fine = 0, cam = null;
  function size() {
    if (!ready) return;
    var w = stage.clientWidth, h = stage.clientHeight, dense = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2);
    if (!w || !h) return;
    dense = Math.min(dense, Math.sqrt(2.6e6 / (w * h))) * FINE[fine];
    var cw = Math.round(w * dense), ch = Math.round(h * dense);
    if (canvas.width === cw && canvas.height === ch && X.a) return;
    canvas.width = cw; canvas.height = ch;
    ["a", "b", "c", "d", "e", "f", "m", "n"].forEach(function (n) { drop(X[n]); });
    var lw = Math.max(16, Math.round(cw / 3)), lh = Math.max(16, Math.round(ch / 3)), sw = Math.max(8, lw >> 2), sh = Math.max(8, lh >> 2);
    X = { a: sheet(lw, lh, true, true), b: sheet(lw, lh, true), c: sheet(lw, lh, true, true), d: sheet(lw, lh, true), e: sheet(sw, sh, true), f: sheet(sw, sh, true),
          m: smooth(cw, ch), n: sheet(cw, ch) };

    // The eye looks a little down. Everything that has to fit does, whatever the shape of the place.
    var dy = EYE[1] - LOOK, long = Math.hypot(dy, EYE[2]), s = dy / long, c = EYE[2] / long;
    var per = Math.max(WIDE / w, HIGH / h), tx = per * w / 2 / long, ty = per * h / 2 / long, n = 1500, f = 9000;
    var A = (f + n) / (n - f), B = 2 * f * n / (n - f);
    // columns of projection times view
    cam = { size: [tx, ty], cam: [-s, c, 0, 0], V: [1 / tx, 0, 0, 0, 0, c / ty, A * s, -s, 0, -s / ty, A * c, -c, 0, 0, 0, 0] };
    cam.V[13] = -(EYE[1] * c - EYE[2] * s) / ty;
    var back = EYE[1] * s + EYE[2] * c;
    cam.V[14] = -A * back + B; cam.V[15] = back;
    again = true;
  }

  // ---- How it moves ------------------------------------------------------------------------------------------------------------------

  var yaw = START, tilt = 0, speed = 0, lean = 0, clock = 0, held = null, struck = 99, spot = [0, 0], again = true;
  var glint = { at: 0, age: 9, wait: 1.2, turn: 0, big: 1 }, last = 0, running = false;

  function matrix() {
    var shiver = struck < 1.5 && !calm() ? Math.exp(-struck * 5) * Math.sin(struck * 74) * 0.010 : 0;
    var c = Math.cos(yaw + shiver), s = Math.sin(yaw + shiver), a = Math.cos(tilt + shiver * 0.6), b = Math.sin(tilt + shiver * 0.6);
    return [c, b * s, -a * s, 0, a, b, s, -b * c, a * c];
  }
  // Where a spot of the metal is on the picture, -1 to 1.
  function onScreen(M, x, y, z) {
    var p = [x, y - MIDDLE, z], V = cam.V, w = [0, 1, 2].map(function (i) { return M[i] * p[0] + M[i + 3] * p[1] + M[i + 6] * p[2]; });
    var q = [0, 1, 3].map(function (i) { return V[i] * w[0] + V[i + 4] * w[1] + V[i + 8] * w[2] + V[i + 12]; });
    return [q[0] / q[2], q[1] / q[2]];
  }

  function body(low, flip, values) {
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.frontFace(flip ? gl.CW : gl.CCW);
    values.low = whole(low); values.flip = flip;
    gl.bindVertexArray(G.body);
    use("gold", values);
    gl.drawElements(gl.TRIANGLES, G.many, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  }
  function draw() {
    var M = matrix(), flash = Math.exp(-struck * 2.6);
    var gold = { N: show(0, G.map), M: M, V: cam.V, eye: EYE, box: G.box, t: clock, hit: [spot[0], spot[1], struck], flash: flash };
    gl.clearColor(0, 0, 0, 0); gl.disable(gl.BLEND);
    onto(X.a); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); body(1, 0, gold);
    onto(X.c); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); body(1, 1, gold);
    // Rough light for the glow far around, finer light for the rim close to it, and a floor that isn't quite a mirror.
    blur(X.a, X.e, 2, 0, 2.6); blur(X.e, X.f, 0, 1, 3); blur(X.f, X.e, 1, 0, 3);
    var k = Math.max(0.5, X.a.h / 210);
    blur(X.a, X.b, k, 0, 1.7); blur(X.b, X.a, 0, k, 1.7);
    blur(X.c, X.d, k, 0, 1.6); blur(X.d, X.c, 0, k, 2.6);

    onto(X.m); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var back = { A: show(1, X.a), B: show(2, X.c), C: show(3, X.e), D: show(4, X.d), size: cam.size, cam: cam.cam, eye: EYE, over: 0, flash: flash };
    use("back", back); full();
    body(0, 0, gold);
    melt(X.m, X.n);
    onto(null);
    back.D = show(4, X.n); back.over = 1; use("back", back); full();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    if (glint.age < 0.9) {
      var front = Math.cos(yaw) > 0 ? 1 : -1, tip = G.tips[glint.at], at = onScreen(M, tip[0], tip[1], front * HALF);
      var much = Math.pow(Math.sin(Math.min(1, glint.age / 0.9) * Math.PI), 1.5), big = glint.big * (0.10 + 0.09 * much) * Math.min(1.5, canvas.width / canvas.height / 1.6);
      use("star", { at: [at[0], at[1], big * canvas.height / canvas.width, big], turn: glint.turn + glint.age * 0.35, much: much });
      gl.bindVertexArray(G.none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  function step(now) {
    running = false;
    if (!ready || !seen || document.hidden) { last = 0; return; }
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0, quiet = calm(), ms = last ? now - last : 0;
    last = now;
    if (ms && shown && !quiet) steady(Math.min(ms, 300));
    clock += quiet ? 0 : dt; struck += dt; glint.age += dt;

    // It lingers while one can read it and hurries a little past its back.
    var own = quiet ? 0 : TURN * (1 - 0.42 * Math.cos(yaw));
    if (held && held.moved) { speed += (held.fast - speed) * Math.min(1, dt * 18); held.fast *= Math.exp(-dt * 12); }
    else {
      speed += (own - speed) * (1 - Math.exp(-dt * (Math.abs(speed - own) > 1.2 ? 0.9 : 1.5) * (quiet ? 4 : 1)));
      yaw += speed * dt;
      lean *= Math.exp(-dt * 2.2);
    }
    // Seen from the side it is as deep as it is long: there it leans less, or an end would leave the picture.
    tilt += ((quiet ? 0 : 0.035 * Math.sin(clock * 0.5)) + lean * (0.25 + 0.75 * Math.pow(Math.cos(yaw), 2)) - tilt) * Math.min(1, dt * 9);

    if (!quiet && (glint.wait -= dt) < 0 && Math.abs(Math.cos(yaw)) > 0.5) catchLight(0.8 + Math.random() * 0.5, Math.floor(Math.random() * G.tips.length));
    if (!ready) return;
    draw();
    if (!shown) {
      shown = true;
      stage.appendChild(canvas); stage.tabIndex = 0;
      stage.setAttribute("aria-label", label + " The arrow keys turn it.");
      void canvas.offsetWidth;
      stage.classList.add("live");
    }
    // Standing still, it costs nothing.
    if (!quiet || held || Math.abs(speed) > 0.004 || Math.abs(lean) > 0.002 || struck < 3 || glint.age < 1 || again) { again = false; wake(); } else last = 0;
  }
  var may = City.deep(stage, wake);
  function wake() { if (!running && ready && seen && may()) { running = true; City.frame(step); } }
  function catchLight(big, which) { glint = { at: which, age: 0, wait: 2 + Math.random() * 2.6, turn: Math.random() * 0.5 - 0.1, big: big }; }

  // Too slow: fewer pixels. If that changes nothing it isn't the pixels (a phone that saves power), and they come back.
  // Far too slow: the still picture is nicer than something that jerks. One hiccup doesn't count.
  var took = [], spent = -700, before = 0, settled = false;      // the first moments belong to the page that is still loading
  function steady(ms) {
    if (settled || (spent += ms) < 0) return;
    took.push(ms);
    if (took.length < 45 && spent < 1200) return;
    var usual = took.sort(function (a, b) { return a - b; })[Math.floor(took.length * 0.6)];
    took = []; spent = 0;
    if (usual < 19.5) return;
    if (fine > 1 && usual > 45) { settled = true; rest(); }
    else if (fine === 2 && usual > before * 0.88) { settled = true; fine = 0; size(); }
    else if (fine < FINE.length - 1) { if (!fine) before = usual; fine++; size(); }
  }
  function rest() {
    ready = shown = false;
    stage.classList.remove("live", "held");
    stage.tabIndex = -1; stage.setAttribute("aria-label", label);
    var end = gl.getExtension("WEBGL_lose_context");
    if (end) setTimeout(function () { end.loseContext(); }, 800);
  }

  // ---- Taking hold of it ----------------------------------------------------------------------------------------------------------------

  function strike(x, y) {
    spot = [x, y]; struck = 0;
    var near = 0, d = 1e9;
    G.tips.forEach(function (p, i) { var l = Math.hypot(p[0] - x, p[1] - y); if (l < d) { d = l; near = i; } });
    catchLight(1.9, near);
    glint.age = 0.24;
    ring();
    again = true; wake();
  }
  // Struck metal: tones that don't belong together, the high ones gone first. Only when sound is wanted.
  function ring() {
    var city = window.City, on = city && city.loud && city.audio && city.audio();
    if (!on) return;
    var ctx = on.ctx, now = ctx.currentTime, base = 392 * (0.97 + Math.random() * 0.06), sum = ctx.createGain();
    sum.gain.value = 0.16; sum.connect(on.out);
    [[1, 1, 3.4], [1.004, 0.7, 3.1], [2.74, 0.8, 2.2], [2.752, 0.4, 2], [5.37, 0.5, 1.1], [8.9, 0.32, 0.5], [13.2, 0.2, 0.2]].forEach(function (p) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = base * p[0];
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(p[1], now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0005, now + p[2]);
      o.connect(g); g.connect(sum); o.start(now); o.stop(now + p[2]);
    });
  }
  // Which spot of the metal lies under the finger, near enough: on the plane through its middle.
  function under(e) {
    var r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2;
    var c = Math.cos(yaw), wide = Math.abs(c) < 0.25 ? 0.25 * (c < 0 ? -1 : 1) : c, long = Math.hypot(EYE[1] - LOOK, EYE[2]);
    return [Math.max(-1300, Math.min(1300, x * cam.size[0] * long / wide)), Math.max(-300, Math.min(900, y * cam.size[1] * long + LOOK + MIDDLE))];
  }

  stage.addEventListener("pointerdown", function (e) {
    if (!shown || held || e.button) return;
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, fast: 0, at: e.timeStamp, from: e.timeStamp, moved: false, way: 0, mouse: e.pointerType === "mouse" };
    try { stage.setPointerCapture(e.pointerId); } catch (x) { /* it works without */ }
    wake();
  });
  stage.addEventListener("pointermove", function (e) {
    if (!held || e.pointerId !== held.id) return;
    var dx = e.clientX - held.x, dy = e.clientY - held.y, dt = Math.max(4, e.timeStamp - held.at) / 1000;
    held.way += Math.abs(dx) + Math.abs(dy);
    if (!held.moved && held.way < 6) return;
    if (!held.moved) { held.moved = true; stage.classList.add("held"); }
    var by = dx / Math.min(900, Math.max(300, stage.clientWidth)) * 4;
    yaw += by;
    held.fast += (Math.max(-9, Math.min(9, by / dt)) - held.fast) * 0.5;
    if (held.mouse) lean = Math.max(-0.42, Math.min(0.42, lean + dy * 0.003));
    held.x = e.clientX; held.y = e.clientY; held.at = e.timeStamp;
    wake();
  });
  function let_go(e) {
    if (!held || e.pointerId !== held.id) return;
    var was = held;
    held = null;
    stage.classList.remove("held");
    if (was.moved) speed = calm() ? 0 : was.fast;
    else if (e.type === "pointerup" && e.timeStamp - was.from < 600) { var p = under(e); strike(p[0], p[1]); }
    wake();
  }
  stage.addEventListener("pointerup", let_go);
  stage.addEventListener("pointercancel", let_go);
  stage.addEventListener("keydown", function (e) {
    if (!shown || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      var way = e.key === "ArrowLeft" ? -1 : 1;
      if (calm()) { yaw += way * 0.2; again = true; } else speed = Math.max(-5, Math.min(5, speed + way * 1.3));
    } else if ((e.key === "Enter" || e.key === " ") && !e.repeat) strike(0, 300);
    else return;
    e.preventDefault();
    wake();
  });

  // ---- Only when somebody is near -----------------------------------------------------------------------------------------------------------

  new IntersectionObserver(function (all) { seen = all[all.length - 1].isIntersecting; if (seen) { again = true; wake(); } }, { rootMargin: "40px 0px" }).observe(stage);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); });
  if (window.ResizeObserver) new ResizeObserver(function () { size(); wake(); }).observe(stage);
  less.addEventListener("change", wake);
  var near = new IntersectionObserver(function (all) {
    if (!all.some(function (one) { return one.isIntersecting; })) return;
    near.disconnect();
    if (document.readyState === "complete") ask(); else window.addEventListener("load", ask);     // the opening comes first
  }, { rootMargin: "800px 0px" });
  function ask() {
    fetch(stage.dataset.gold).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { bin = b; begin(); }).catch(flat);
  }
  near.observe(stage);
})();
