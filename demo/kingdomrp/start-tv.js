// What the old television of the start shows (start.js loads this and draws it): it wakes up, there is static for a moment, and then
// a console of its time starts: fog, and gold and red blocks that find together to the K with the star.
//
//   KrpTv(canvas)            null without WebGL, else
//     .draw(t, u, lost)      the picture t seconds after the switch, u seconds into the console (below 0: static only). At 1.5 the star
//                            falls into its place, at 2.2 it is over. lost: static again, for as long as something isn't here yet
//     .stop()                gives the memory back
//     the rest               tools for start-wait.js, which shows the channels on the same glass
//
// Everything is drawn small (480 by 360) and then once more through the glass: curved, with its lines, a little soft.
window.KrpTv = function (canvas) {
  "use strict";
  var gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  var WIDE = 480, HIGH = 360, STAR = [1, .68, .16], RED = [.86, .06, .10];

  // ---- The blocks: the K, its crown, the star in front of it, and KRP below. --------------------------------------------------------

  var DRAWN = [
    // rows, one of its blocks in size, where its middle is (x, y, z), leaning, from when to when it lands
    { rows: "wwww....wwww wwww...wwww. wwww..wwww.. wwww.wwww... wwwwwwww.... wwwwwww..... wwwwwww..... wwwwwwww.... wwww.wwww... wwww.wwww... wwww..wwww.. wwww..wwww.. wwww...wwww. wwww...wwww.", size: 1, at: [-1.6, 1.6, 0], lean: 0, from: .55, to: 1.05 },
    { rows: "a...a...a a...a...a aa.aaa.aa aaaaaaaaa arbarbarb ccccccccc", size: .92, at: [-6.2, 10.6, .9], lean: .3, from: .98, to: 1.14 },
    { rows: ".....a..... .....a..... ....aab.... ....aab.... aaaaabbbbbb .aaaabbbbb. ..aaabbbb.. ..aaabbbb.. ..aab.abb.. .aab...abb. .a.......b.", size: .94, at: [4.6, -1.4, 2.4], lean: .12, from: 1.47, to: 1.5 },
    { rows: "ww..ww.rrrrr..rrrrr. ww.ww..rr..rr.rr..rr wwww...rr..rr.rr..rr www....rrrrr..rrrrr. wwww...rr.rr..rr.... ww.ww..rr..rr.rr.... ww..ww.rr..rr.rr....", size: .62, at: [0, -9.9, 0], lean: 0, from: 1.12, to: 1.34, row: true }
  ];
  var PAINT = { w: [.93, .94, .98], r: [.88, .07, .11], a: [1, .76, .25], b: [.82, .47, .08], c: [.52, .26, .05] };

  var data = [], count = 0;
  var SIDES = [[0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1]];
  // Each corner: where on the block, its side, the block's place, size, depth, leaning, colour, and its two numbers (seed, when it lands).
  function block(place, size, deep, lean, paint, seed, when) {
    SIDES.forEach(function (s) {
      [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (e) {
        for (var i = 0; i < 3; i++) data.push(s[i] + s[i + 3] * e[0] + s[i + 6] * e[1]);
        data.push(s[0], s[1], s[2], e[0], e[1], place[0], place[1], place[2], size, deep, lean, paint[0], paint[1], paint[2], seed, when);
        count++;
      });
    });
  }
  function odd(n) { var v = Math.sin(n * 91.7 + 3.1) * 4375.8; return v - Math.floor(v); }
  DRAWN.forEach(function (d, k) {
    var rows = d.rows.split(" "), w = rows[0].length, h = rows.length;
    rows.forEach(function (row, y) {
      row.split("").forEach(function (c, x) {
        if (c === ".") return;
        var px = (x - (w - 1) / 2) * d.size, py = ((h - 1) / 2 - y) * d.size, seed = odd(k * 400 + y * 31 + x), way = d.row ? x / w : seed;
        var paint = PAINT[c].map(function (v) { return v * (c === "w" || c === "r" ? 1.04 - .3 * y / h : 1); });
        block([d.at[0] + px * Math.cos(d.lean) - py * Math.sin(d.lean), d.at[1] + px * Math.sin(d.lean) + py * Math.cos(d.lean), d.at[2]], d.size / 2, d.size * (d.row ? .5 : .95), d.lean, paint, seed, d.from + (d.to - d.from) * way);
      });
    });
  });
  // And those that only drift by.
  for (var i = 0; i < 64; i++) block([0, 0, 0], .55 + odd(i + 900) * 1.15, 1, 0, i % 3 ? STAR : RED, odd(i + 700), -1);

  // ---- Drawing. ---------------------------------------------------------------------------------------------------------------------

  // One unit is one block; the eye is 46 of them away. u: seconds, spin, how far it flies at us.
  var BLOCK = "attribute vec3 q,n,c,s,k;attribute vec2 e,r;uniform vec3 u;varying vec3 C;varying vec2 E;" +
    "float h(float a){return fract(sin(r.x*a)*4375.8);}" +
    "mat2 t(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}" +
    "void main(){vec3 p=q*vec3(s.x,s.x,s.y),N=n,P,K=k;float a=h(517.)*6.283,f=0.,l=0.;" +
    "if(r.y<0.){" +                                                              // drifting by
      "float R=11.+h(77.)*24.,w=u.x*(.7+h(33.))+h(12.)*6.;p*=s.x;p.xy=t(w)*p.xy;N.xy=t(w)*N.xy;p.yz=t(w*.7)*p.yz;N.yz=t(w*.7)*N.yz;" +
      "P=vec3(cos(a)*R,sin(a)*R*.75,mod(h(5.)*100.+u.x*24.,100.)-66.)+p;}" +
    "else{float g=clamp((u.x-r.y+.95)/.95,0.,1.),i=g*g*g,o=1.-i,w=o*(5.+h(33.)*7.);" +             // finding its place, faster and faster
      "vec3 b=vec3(cos(a)*(20.+h(77.)*16.),sin(a)*(14.+h(77.)*10.),-34.+h(5.)*52.);b.xz=t(o*1.1)*b.xz;" +
      "p.xy=t(s.z+w)*p.xy;N.xy=t(s.z+w)*N.xy;p.yz=t(w*.6)*p.yz;N.yz=t(w*.6)*N.yz;" +
      "P=mix(b,c,i)+p;P.xz=t(u.y)*P.xz;N.xz=t(u.y)*N.xz;P.y-=.6;" +
      "l=step(r.y,u.x)*exp((r.y-u.x)*8.);K=mix(h(61.)<.62?vec3(1.,.68,.16):vec3(.86,.06,.1),k,step(r.y,u.x));}" +
    "P.z+=u.z*44.;float W=46.-P.z;" +
    "float d=max(dot(N,normalize(vec3(-.45,.7,.62))),0.),v=pow(max(dot(N,normalize(vec3(-.3,.42,.86))),0.),24.);" +
    "C=K*(.26+.86*d)+vec3(.20,.10,.42)*max(-N.y*.6+.25,0.)+vec3(1.,.86,.6)*v*.42+l*vec3(1.,.93,.75)*.8;C*=1.-.9*min(1.,u.z*2.);" +
    "f=clamp((W-44.)/62.,0.,.94);C=mix(C,vec3(.075,.04,.24),f);E=e;" +
    "gl_Position=vec4(P.x*2.44*.75,P.y*2.44,W*1.02-2.,W);}";
  var BLOCK_IN = "precision mediump float;varying vec3 C;varying vec2 E;void main(){vec2 a=abs(E);float m=max(a.x,a.y);" +
    "vec3 c=C*(m>.8?(E.x+E.y>0.?1.18:.62):1.);float d=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*2.,4.)/4.;gl_FragColor=vec4(floor(c*31.+d)/31.,1);}";       // as few colours as a console had then

  var FLAT = "attribute vec2 q;varying vec2 V;void main(){V=q;gl_Position=vec4(q,.9999,1);}";
  // Black at the edges, blue and violet where something shines behind it.
  var FOG = "precision highp float;varying vec2 V;uniform vec3 u;" +
    "float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.85);}" +
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}" +
    "float b(vec2 p){return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.3+3.)*.15+n(p*8.7)*.08;}" +
    "void main(){vec2 p=V*vec2(1.33,1);float t=u.x*.55,r=length(p-vec2(0,.05)),w=b(p*1.5+vec2(t*.5,-t)+b(p*2.+t)*1.3),s=smoothstep(0.,1.5,u.x);" +
    "vec3 c=mix(vec3(.012,.008,.045),vec3(.10,.05,.34),w*w*2.1);" +
    "c+=vec3(.20,.12,.62)*exp(-r*r*2.6)*(.22+.7*s)*(.45+w);c+=vec3(.75,.42,.2)*exp(-r*r*(7.-3.*s))*s*.26;" +
    "c*=1.15-.55*r;c*=1.-.8*u.z;float q=u.x-1.5;c+=step(0.,q)*exp(-q*5.)*exp(-r*1.6)*vec3(.40,.29,.26);" +
    "float d=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*2.,4.)/4.;gl_FragColor=vec4(floor(max(c,0.)*47.+d)/47.,1);}";
  // The glass. m: seconds since the switch, how much is static, how wide the picture is open, how high.  z: the canvas in points, a restless number.
  // w0: how far the picture has rolled up, how bright the words on it are, the channel's number (y0: red the words, green the black round them, blue the number).
  var TUBE = "precision highp float;varying vec2 V;uniform sampler2D x,y0;uniform vec4 m,w0;uniform vec3 z;" +
    "float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7+p.y);}" +
    "vec3 g(vec2 p){return texture2D(x,p*.5+.5).rgb;}" +
    "void main(){vec2 p=V*(1.+.045*dot(V.yx,V.yx)),o=max(m.zw,vec2(.0001));vec2 e=(1.-abs(p/o))*o*z.xy*.5;float in_=clamp(min(e.x,e.y),0.,1.);p/=o;vec2 P=p;" +
    "if(w0.x!=0.){p.y=mod(p.y+w0.x*2.+1.,2.)-1.;}" +
    "float lines=floor(z.y/3.),y=floor((p.y*.5+.5)*lines),j=(h(vec2(y,z.z))-.5)*.10*m.y*m.y+sin(p.y*5.+m.x*22.)*.03*m.y;p.x+=j;" +
    "vec2 q=vec2(1./480.,1./360.)*2.,s=vec2((.35+7.*m.y)/240.,0);" +
    "vec3 c=vec3(g(p+s).r,g(p).g,g(p-s).b);" +
    "vec3 l=(g(p+q*vec2(2.5,1))+g(p+q*vec2(-2.5,1.5))+g(p+q*vec2(1,-3))+g(p+q*vec2(-1.5,3.5))+g(p+q*vec2(5,-1))+g(p+q*vec2(-5,0)))/6.;c+=l*l*.75;" +
    "float n=h(vec2(floor((p.x*.5+.5)*230.+h(vec2(y,z.z+3.))*2.),y)+z.z*61.),bar=smoothstep(.35,0.,abs(fract(p.y*.5+m.x*1.35)-.5));" +
    "c=mix(c,vec3(.60,.64,.78)*(n*n*1.05+.05)*(.75+.45*bar),m.y);" +
    "if(w0.x!=0.)c*=smoothstep(0.,.05,1.-abs(p.y));" +
    "if(w0.y+w0.z>0.){vec3 s=texture2D(y0,vec2(P.x*.5+.5,.5-P.y*.5)).rgb;c=mix(c,vec3(s.r)*(.25+.85*w0.y),s.g*min(1.,w0.y*1.6));c=mix(c,vec3(.35,1.,.45),s.b*w0.z*.9);}" +
    "c*=.80+.20*sin((p.y*.5+.5)*lines*6.2832);c*=vec3(1.05,1.05,1.07);" +
    "float w=max(0.,1.-m.w*1.6);c=mix(c,vec3(1.,1.,1.25)*1.3,w);" +                                   // while it is a line it is white
    "c*=1.-.42*pow(dot(V,V)*.5,1.6);gl_FragColor=vec4(c*in_,1);}";

  function program(vertex, pixel, names) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, pixel]].forEach(function (s) { var one = gl.createShader(s[0]); gl.shaderSource(one, s[1]); gl.compileShader(one); gl.attachShader(p, one); });
    names.forEach(function (n, i) { gl.bindAttribLocation(p, i, n[0]); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("start-tv: " + gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(function (s) { return gl.getShaderInfoLog(s) || ""; }).join(""));
    return {
      at: function (name) { return gl.getUniformLocation(p, name); },
      // only: how many of its numbers are in this buffer, if not all.
      use: function (buffer, only) {
        gl.useProgram(p);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        var step = names.slice(0, only).reduce(function (sum, n) { return sum + n[1]; }, 0) * 4;
        for (var i = 0, off = 0; i < 7; i++) {
          if (i >= (only || names.length)) { gl.disableVertexAttribArray(i); continue; }
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, names[i][1], gl.FLOAT, false, step, off);
          off += names[i][1] * 4;
        }
      }
    };
  }
  function filled(list) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW); return b; }

  try {
    var blocks = program(BLOCK, BLOCK_IN, [["q", 3], ["n", 3], ["e", 2], ["c", 3], ["s", 3], ["k", 3], ["r", 2]]), fog = program(FLAT, FOG, [["q", 2]]), tube = program(FLAT, TUBE, [["q", 2]]);
  } catch (e) { if (window.console) console.error(e); return null; }
  var all = filled(data), page = filled([-1, -1, 3, -1, -1, 3]), at = { block: blocks.at("u"), fog: fog.at("u"), m: tube.at("m"), z: tube.at("z"), w: tube.at("w0") };
  var small = gl.createFramebuffer(), picture = gl.createTexture(), depth = gl.createRenderbuffer();
  gl.bindTexture(gl.TEXTURE_2D, picture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, WIDE, HIGH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, WIDE, HIGH);
  gl.bindFramebuffer(gl.FRAMEBUFFER, small);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  gl.enable(gl.CULL_FACE);
  tube.use(page);
  gl.uniform1i(tube.at("y0"), 1);

  function soft(a, b, v) { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }
  function draw(t, u, lost) {
    var end = Math.max(0, u - 1.88) / .32, seen = Math.max(0, u);
    // It leans in, comes to rest, and at the end the disc has it: it spins up, flies at us and goes dark. (White at the end was one flash
    // too many: no part of the picture may flash more than three times a second.)
    var how = [seen, -.75 + .62 * soft(.2, 1.5, u) + .05 * Math.sin(seen * 1.4) + end * end * 6.4, Math.pow(Math.min(1, end), 3)];
    into();
    gl.enable(gl.DEPTH_TEST);
    blocks.use(all); gl.uniform3fv(at.block, how); gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.depthFunc(gl.LEQUAL);
    fog.use(page); gl.uniform3fv(at.fog, how); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.DEPTH_TEST);
    var high = .008 + .992 * (1 - Math.pow(1 - Math.max(0, Math.min(1, (t - .16) / .2)), 3));
    glass(t, t < .5 || lost ? 1 : 1 - soft(.5, .95, t), 1.08 * soft(.02, .15, t), 1.08 * high, Math.floor((lost ? performance.now() / 1000 : t) * 30) % 97 / 97, PLAIN);
  }
  // First whatever is on, small; then once more through the glass.
  var PLAIN = [0, 0, 0, 0];
  function into() { gl.bindFramebuffer(gl.FRAMEBUFFER, small); gl.viewport(0, 0, WIDE, HIGH); gl.clear(gl.DEPTH_BUFFER_BIT); }
  function glass(t, noise, wide, high, restless, words) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, picture);
    tube.use(page);
    gl.uniform4f(at.m, t, noise, wide, high);
    gl.uniform3f(at.z, canvas.width, canvas.height, restless);
    gl.uniform4fv(at.w, words);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { draw: draw, into: into, glass: glass, gl: gl, program: program, filled: filled, page: page, sides: SIDES, drawn: DRAWN, stop: function () { var end = gl.getExtension("WEBGL_lose_context"); if (end) end.loseContext(); } };
};
