// The game in its case, new from the factory, and KingdomRP Legacy beside it. One may turn both.
// City.load fetches this file when somebody comes near <section data-part="case">. No library: the shapes are built here, plastic,
// film, foil and the shelf are worked out on the graphics card. One hidden canvas draws both and each stand gets its copy, so the
// page needs one context and not two. Without WebGL 2, with "less motion" or after a lost context the stills stay where they are.
//
// Everything is in centimetres: x to the right, y up from the shelf, z towards the one who looks.
(function () {
  "use strict";
  var City = window.City, places = [].slice.call(document.querySelectorAll("[data-case]"));
  if (!City || !places.length || !window.WebGL2RenderingContext || City.calm) return;

  var W = 6.91, H = 19.4, D = 0.7;                 // half the width, the height, half the depth of the case where the paper lies
  var LIP = 0.05, RIM = 0.2, PAPER = 6.69;         // how far the rim stands over the paper, how wide it is, where the paper ends on the open side
  var ROUND = 0.5, SPINE = 0.2;                    // the two corners on the open side; the bend at the spine
  var BW = 7.15, BH = 19.5, BD = 0.96, UP = 5.9;   // the slip box, and how far the case is pulled out of it
  var FRONT = 0.42, BACK = Math.PI - 0.42;         // how it stands when nobody turns it
  var FAR = 78, WIDE = 17.6, FOOT = 2.2;           // the eye; what always has to fit, and how much shelf one sees in front
  var PITCH = 0.125;

  // ---- The shapes. ------------------------------------------------------------------------------------------------------

  // Half the outline as seen from above, from the middle of the spine along the front to the middle of the open side:
  // x, z, where it looks, o: on the open side of the paper.
  function half(w, d, bend, edge, end) {
    var p = [], i, side = end < w ? 1 : 0;
    function put(x, z, a, o, g) { p.push({ x: x, z: z, nx: -Math.cos(a * Math.PI / 2), nz: Math.sin(a * Math.PI / 2), o: o, gx: g ? 0 : -Math.cos(a * Math.PI / 2), gz: g ? 1 : Math.sin(a * Math.PI / 2), step: !!g }); }
    put(-w, 0, 0, 0);
    for (i = 0; i <= 6; i++) put(-w + bend - Math.cos(i / 12 * Math.PI) * bend, d - bend + Math.sin(i / 12 * Math.PI) * bend, i / 6, 0);
    var flat = [0, 1, 2, 3, 4, 5].map(function (n) { return w - ROUND + (ROUND - edge) * n / 6; });
    flat.forEach(function (x) { if (x < end) put(x, d, 1, 0); });
    if (side) { put(end, d, 1, 0); put(end, d, 0, 0, 1); put(end, d, 0, 1, 1); put(end, d, 1, 1); }      // here the rim begins: a small step
    flat.forEach(function (x) { if (x >= end) put(x, d, 1, 1); });
    for (i = 6; i >= 0; i--) put(w - edge + Math.cos(i / 12 * Math.PI) * edge, d - edge + Math.sin(i / 12 * Math.PI) * edge, 1 + (6 - i) / 6, side);
    put(w, 0, 2, side);
    return p;
  }
  function around(h) {
    return h.slice().reverse().map(function (q) { return { x: q.x, z: -q.z, nx: q.nx, nz: -q.nz, gx: q.gx, gz: -q.gz, o: q.o }; }).concat(h.slice(1));
  }
  function Mesh() { this.v = []; this.i = []; this.parts = {}; }
  // material, and how the two corners on the open side are rounded (0: not at all)
  Mesh.prototype.dot = function (x, y, z, nx, ny, nz, u, v, mat, bend, top) {
    if (bend) {
      var a = x - (W + LIP - ROUND), b = Math.abs(y - top / 2) - (top / 2 - ROUND);
      if (a > 0 && b > 0) {
        var l = Math.hypot(a, b), k = Math.max(a, b) / l, s = y > top / 2 ? 1 : -1, m = Math.hypot(nx, ny);
        x += a * (k - 1); y += s * b * (k - 1);
        if (Math.abs(nz) < 0.9) { nx = a / l * m; ny = s * b / l * m; }
      }
    }
    this.v.push(x, y, z, nx, ny, nz, u, v, mat);
    return this.v.length / 9 - 1;
  };
  // rows: y, how far out, the slope (-1 looks down, 1 up), 1 where the rim is
  Mesh.prototype.tube = function (ring, rows, mat, bend, top, uv) {
    var self = this, was = null;
    ring.forEach(function (q) {
      var col = rows.map(function (r) {
        var out = Math.max(r[3], q.o) * LIP + r[1], c = Math.sqrt(1 - r[2] * r[2]), at = uv ? uv(q, r[0]) : [0, 0];
        return self.dot(q.x + q.gx * out, r[0], q.z + q.gz * out, q.nx * c, r[2], q.nz * c, at[0], at[1], mat, bend, top);
      });
      if (was) for (var j = 0; j + 1 < rows.length; j++) self.i.push(was[j], col[j], col[j + 1], was[j], col[j + 1], was[j + 1]);
      was = col;
    });
  };
  Mesh.prototype.lid = function (h, y, out, up, mat, bend, top) {
    var self = this, was = null;
    h.forEach(function (q) {
      if (q.step) return;
      var x = q.x + q.gx * out, z = q.z + q.gz * out, a = self.dot(x, y, z, 0, up, 0, 0, 0, mat, bend, top), b = self.dot(x, y, -z, 0, up, 0, 0, 0, mat, bend, top);
      if (was) { if (up > 0) self.i.push(was[0], a, b, was[0], b, was[1]); else self.i.push(was[0], b, a, was[0], was[1], b); }
      was = [a, b];
    });
  };
  Mesh.prototype.quad = function (x, y, z, w, h, back, mat) {
    var s = back ? -1 : 1, n = this.v.length / 9, self = this;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { self.dot(x + c[0] * w / 2 * s, y + c[1] * h / 2, z, 0, 0, s, (c[0] + 1) / 2, (c[1] + 1) / 2, mat); });
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  Mesh.prototype.part = function (name, from) { this.parts[name] = [from, this.i.length - from]; return this.i.length; };

  // Rows of a side with rounded edges above and below. rim: 1 all the way, or 0 with a rim at both ends.
  function side(top, soft, out, rim) {
    var rows = [], i, t, end = rim ? 1 : 0, full = [0.2, 0.4, 0.6, 0.8, 1].map(function (k) { return ROUND * k; }).filter(function (y) { return y > (rim ? soft : RIM); });
    for (i = 0; i <= 3; i++) { t = i * Math.PI / 6; rows.push([soft * (1 - Math.cos(t)), out - soft * (1 - Math.sin(t)), -Math.cos(t), 1]); }
    function plain(y, k) { rows.push([y, out, 0, k]); }
    if (!end) { plain(RIM, 1); rows.push([RIM, out, 1, 1], [RIM, out, 1, 0]); plain(RIM, 0); }
    full.forEach(function (y) { plain(y, end); });
    full.reverse().forEach(function (y) { plain(top - y, end); });
    if (!end) { plain(top - RIM, 0); rows.push([top - RIM, out, -1, 0], [top - RIM, out, -1, 1]); plain(top - RIM, 1); }
    for (i = 3; i >= 0; i--) { t = i * Math.PI / 6; rows.push([top - soft * (1 - Math.cos(t)), out - soft * (1 - Math.sin(t)), Math.cos(t), 1]); }
    return rows;
  }

  function shapes() {
    var m = new Mesh(), at = 0, h = half(W, D, SPINE, 0.12, PAPER), ring = around(h), film = 0.035;
    m.tube(ring, side(H, 0.06, 0, 0), 0, 1, H); m.lid(h, H, LIP - 0.06, 1, 0, 1, H); m.lid(h, 0, LIP - 0.06, -1, 0, 1, H);
    at = m.part("body", at);
    // The paper goes round the spine in one piece: back, spine, front.
    var ph = h.filter(function (q) { return !q.o && !q.step; }), S = 86 / 840 * (W + PAPER);
    m.tube(around(ph), [[RIM, 0.004, 0, 0], [H - RIM, 0.004, 0, 0]], 1, 0, H, function (q, y) {
      var bend = Math.max(0, SPINE - (q.x + W)), long = 2 * (W + PAPER) + S, u;
      // round the bend: half of it belongs to the spine, half to the front
      var turn = Math.atan2(Math.abs(q.z) - (D - SPINE), SPINE - (q.x + W)) / (Math.PI / 2);
      if (Math.abs(q.z) < D - SPINE + 1e-6) u = q.z / D * S / 2;
      else if (bend > 0) u = (S / 2 + (turn - 0.5) * 2 * SPINE) * (q.z > 0 ? 1 : -1);
      else u = (S / 2 + q.x + W) * (q.z > 0 ? 1 : -1);
      return [0.5 + u / long, (y - RIM) / (H - 2 * RIM)];
    });
    at = m.part("paper", at);
    m.tube(around(half(W, D, SPINE, 0.12, W)), side(H + 2 * film, 0.09, film, 1).map(function (r) { return [r[0] - film, r[1], r[2], 1]; }), 4, 1, H);
    m.lid(half(W, D, SPINE, 0.12, W), H + film, film + LIP - 0.09, 1, 4, 1, H);
    at = m.part("film", at);

    // The slip box: a sleeve of thick card, open above.
    var b = half(BW, BD, 0.05, 0.05, BW), inner = half(BW - 0.13, BD - 0.13, 0.03, 0.03, BW);
    var run = 0, last = null, us = around(b).map(function (q) { if (last) run += Math.hypot(q.x - last.x, q.z - last.z); last = q; return run; });
    var br = around(b).map(function (q, i) { q.u = us[i] / run; return q; });
    m.tube(br, [[0, -LIP, 0, 1], [BH, -LIP, 0, 1]], 2, 0, BH, function (q, y) { return [q.u, y / BH]; });
    var brim = [b, inner].map(function (list) { return around(list); });
    brim[0].forEach(function (q, i) {
      var o = brim[1][i], n = m.dot(q.x, BH, q.z, 0, 1, 0, 0, 0, 3);
      m.dot(o.x, BH, o.z, 0, 1, 0, 0, 0, 3);
      if (i) m.i.push(n - 2, n, n + 1, n - 2, n + 1, n - 1);
    });
    m.tube(brim[1].slice().reverse().map(function (q) { return { x: q.x, z: q.z, nx: -q.nx, nz: -q.nz, gx: 0, gz: 0, o: 0 }; }), [[BH - 5, 0, 0, 0], [BH, 0, 0, 0]], 5, 0, BH);
    at = m.part("slip", at);
    m.tube(around(half(BW + 0.03, BD + 0.03, 0.07, 0.07, BW + 0.03)), [[0, -LIP - 0.03, -0.7, 1], [0.03, -LIP, 0, 1], [BH - 0.02, -LIP, 0, 1], [BH + 0.02, -LIP - 0.02, 0.7, 1]], 4, 0, BH);
    at = m.part("wrap", at);

    m.quad(4.95, 2.25, D + LIP + film + 0.03, 3.5, 3.5, 0, 6); m.quad(-3.8, 1.9, -D - LIP - film - 0.02, 5.2, 1.535, 1, 7);
    at = m.part("stickers", at);
    m.quad(4.9, 2.35, BD + 0.075, 3.5, 3.5, 0, 6); m.quad(-3.55, 1.85, -BD - 0.075, 5.7, 1.68, 1, 7);
    at = m.part("seals", at);
    return m;
  }

  // ---- What it is made of. ----------------------------------------------------------------------------------------------

  var HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n";
  var FULL = HEAD + "out vec2 v;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;v=q;gl_Position=vec4(q*2.-1.,0,1);}";
  var UP_ = "float up(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}";

  // Once: how the film is creased. Every fold runs from a corner or an edge into the face and gets wider and flatter on its way.
  // Red and green are the slope, blue is how much the film is drawn together there.
  var FOLDS = HEAD + "in vec2 v;out vec4 o;float h(float n){return fract(sin(n*91.345+4.7)*47453.5453);}" +
    "void main(){vec2 p=v*vec2(14.,19.6),g=vec2(0);float z=0.;" +
    "for(int i=0;i<120;i++){float f=float(i),a,l,k;vec2 c;" +
    "if(i<64){vec2 s=vec2(i&1,(i>>1)&1);a=mix(.05,1.52,h(f));vec2 d=vec2(cos(a),sin(a))*(1.-2.*s);c=s*vec2(14.,19.6)+vec2(-d.y,d.x)*(h(f+.3)-.5)*.5;a=atan(d.y,d.x);l=.7+4.6*h(f+.6)*h(f+.6);k=.16+.50*h(f+.9)*h(f+.9);}" +
    "else if(i<104){float s=h(f)<.5?0.:1.,e=h(f+.2);bool w=i<92;c=w?vec2(e*14.,s*19.6):vec2(s*14.,e*19.6);a=(w?(s<.5?1.571:-1.571):(s<.5?0.:3.1416))+(h(f+.4)-.5)*.9;l=.35+1.1*h(f+.6);k=.12+.34*h(f+.8);}" +
    "else{c=vec2(h(f),h(f+.2))*vec2(14.,19.6);a=6.283*h(f+.4);l=2.+3.*h(f+.6);k=.10;}" +
    "vec2 d=vec2(cos(a),sin(a)),q=p-c,n=vec2(-d.y,d.x);float t=dot(q,d),b=.28*sin(t*(.6+h(f+.1))+f)*t*.12,s=dot(q,n)-b,w=.026+.013*max(t,0.)*h(f+.5);" +
    "float e=smoothstep(-.15,.25,t)*exp(-max(t,0.)/l)*k,x=s/w,y=exp(-x*x);g+=n*(-2.*x*y)*e*(h(f+.7)<.5?-1.:1.);z+=y*e;}" +
    "o=vec4(g*.5+.5,z,1);}";

  // The room it stands in: two tall soft boxes, a lamp above, a long window behind. It turns a little with the pointer.
  // az is the way round, el the way up; b says how blurred it is seen.
  var ROOM = UP_ + "uniform vec2 light;float card(float a,float b,float w,float h,float s){return up(w+s,w-s,abs(a))*up(h+s,h-s,abs(b));}" +
    "float turn(float a){return mod(a+3.14159,6.28318)-3.14159;}" +
    "vec3 room(vec3 r,float b){float a=atan(r.x,r.z)+light.x,e=asin(clamp(r.y,-1.,1.))+light.y;b=max(b,.012);float d=min(b,.5);" +
    "vec3 c=vec3(.010,.010,.012)+vec3(.05,.05,.055)*up(-.1,.9,e);" +
    "c+=vec3(9.,8.6,8.)*card(turn(a-1.17),e-.10,.17,.62,d)*(.17/(.17+d*.55));" +
    "c+=vec3(1.9,1.8,1.7)*card(turn(a-1.52),e-.05,.035,.70,d)*(.05/(.05+d*.5));" +
    "c+=vec3(8.,7.5,6.6)*card(turn(a+1.24),e-.16,.13,.55,d)*(.13/(.13+d*.55));" +
    "c+=vec3(5.,5.2,5.8)*card(turn(a+2.80),e-.10,.13,.60,d)*(.13/(.13+d*.55));" +
    "c+=vec3(4.,4.1,4.5)*card(turn(a-2.60),e-.10,.12,.60,d)*(.12/(.12+d*.55));" +
    "c+=vec3(2.4,2.3,2.1)*card(turn(a-3.1416),e-.24,.75,.10,d);" +
    "c+=vec3(3.6,3.4,3.1)*up(1.12-d*.6,1.30,e);return c;}";
  var LAST = "vec3 film(vec3 c){c=1.-exp(-c*1.25);return pow(c,vec3(1./2.2));}vec3 raw(vec3 c){return pow(c,vec3(2.2));}";

  var BODY_V = HEAD + "layout(location=0) in vec3 s;layout(location=1) in vec3 n;layout(location=2) in vec3 t;uniform mat3 M;uniform mat4 V;uniform float lift;" +
    "out vec3 p,w,N;out vec2 u;flat out int k;void main(){p=s;w=M*(s+vec3(0,lift,0));N=n;u=t.xy;k=int(t.z+.5);gl_Position=V*vec4(w,1);}";
  var BODY_F = HEAD + ROOM + LAST + "in vec3 p,w,N;in vec2 u;flat in int k;out vec4 o;uniform sampler2D ART,SLIP,CREW,FOLD,SEAL;uniform mat3 M;uniform vec3 eye;uniform float kind,tall,back;" +
    "float hash(vec2 q){return fract(sin(dot(q,vec2(12.99,78.23)))*43758.55);}" +
    "const vec3 AU=vec3(1.,.57,.145);" +
    "void main(){vec3 v=normalize(w-eye),n=normalize(N),X=abs(n.z)>.6?vec3(sign(n.z),0,0):vec3(0,0,-sign(n.x));" +
    "vec3 L=normalize(vec3(-.30+light.x*.4,.42,.86));" +

    // Black plastic with the finest grain, the seam between the halves and the notch for the thumb.
    "if(k==0){vec3 q=n;float seam=0.,h=p.y-" + (H / 2) + ";" +
    "if(abs(n.z)<.5&&(p.x>" + (W - 0.3) + "||abs(n.y)>.5&&p.x>" + (0.9 - W) + ")){float a=abs(p.z),notch=n.x>.5?up(1.25,1.0,length(vec2(h,p.z*2.2))):0.;seam=up(.045,.015,a);q.z+=sign(p.z)*(up(.11,.045,a)*.8+notch*p.z*1.1);seam=max(seam,notch*.35);}" +
    "q+=(vec3(hash(floor(p.xy*34.)),hash(floor(p.yz*34.+7.)),hash(floor(p.zx*34.+3.)))-.5)*.05;q=normalize(M*normalize(q));" +
    "float c=max(dot(-v,q),0.),F=.045+.6*pow(1.-c,5.);vec3 r=reflect(v,q);vec3 C=vec3(.007,.007,.008)*(1.+2.*max(dot(q,L),0.))+room(r,.20)*F*.85;o=vec4(film(C*(1.-seam*.92)),1);return;}" +

    // The paper under its clear pocket: the art, the bend beside the spine, the welded edges of the pocket, a soft shine over all of it.
    "if(k==1){vec3 a=raw(texture(ART,u).rgb);float x=p.x+" + W + ",y=p.y,f=abs(n.z);vec3 q=n;q.y+=.010*sin(p.x*.9+1.)+.006*sin(p.y*1.7+p.x);" +
    "float g=x-.92;q+=X*f*sign(n.z)*(g*exp(-g*g*90.)*3.4);" +
    "vec3 W_=normalize(M*n),R=normalize(M*normalize(q));float c=max(dot(-v,R),0.),F=.035+.9*pow(1.-c,5.);" +
    "float l=.36+.74*max(dot(W_,L),0.);l*=1.-.28*f*exp(-g*g*150.);" +
    "float e=min(y-" + RIM + "," + (H - RIM) + "-y),z=f>.5?" + PAPER + "-p.x:9.;l*=.45+.55*up(0.,.11,min(e,z));" +
    "float weld=max(up(.035,.0,abs(e-.30)),up(.03,.0,abs(z-.17)))*.10;" +
    "o=vec4(film(a*l*1.12+room(reflect(v,R),.16)*F*.55+weld*l),1);return;}" +

    // Matte black card with the crowd of the opening printed dark on dark, and gold pressed into it.
    "if(k==2){vec4 s=texture(SLIP,u);vec2 t=1.5/vec2(textureSize(SLIP,0));float gx=texture(SLIP,u+vec2(t.x,0)).g-texture(SLIP,u-vec2(t.x,0)).g,gy=texture(SLIP,u+vec2(0,t.y)).g-texture(SLIP,u-vec2(0,t.y)).g;" +
    "vec3 W_=normalize(M*n);float l=.35+.75*max(dot(W_,L),0.);vec3 C=vec3(.0046,.0042,.0050)*l;C+=C*(hash(floor(p.xy*30.+p.z*30.))-.5)*.35;" +
    "if(n.z>.9){vec2 q=vec2(p.x/" + (2 * BW) + "+.5,p.y/" + BH + ");vec3 a=raw(texture(CREW,q).rgb);float m=dot(a,vec3(.35,.5,.25)),x=max(a.r,max(a.g,a.b));" +
    "float cut=up(.0,.05,q.x-.045)*up(.0,.05,.955-q.x)*up(.0,.03,q.y-.03)*up(0.,.03,.97-q.y);C+=(AU*m*.075+a*.012)*l*cut*(1.-.62*s.b);" +
    "vec3 r=reflect(v,W_);C+=room(r,.28)*(.02+.10*x)*.16*cut;}" +
    "float c=max(dot(-v,W_),0.);C+=room(reflect(v,W_),.42)*(.012+.5*pow(1.-c,5.))*.5;" +
    "if(s.r>.004){vec3 q=normalize(M*normalize(n-(X*gx+vec3(0,1,0)*gy)*1.25+(vec3(hash(floor(p.xy*22.)))-.5)*.018));vec3 r=reflect(v,q);" +
    "vec3 G=AU*(.07+.95*pow(up(-.62,.62,r.y+r.x*.35),1.6)+.16*max(dot(q,L),0.))*(.55+.45*l)+mix(AU,vec3(1),.25)*room(r,.10)*.50;C=mix(C,G,s.r);}" +
    "o=vec4(film(C),1);return;}" +
    // The gilded edge of the card, and the dark inside of the box.
    "if(k==3){vec3 q=normalize(M*n);vec3 r=reflect(v,q);o=vec4(film(AU*(.34+room(r,.2)*.5)),1);return;}" +
    "if(k==5){o=vec4(film(vec3(.006)*up(14.,19.5,p.y)),1);return;}" +

    // The film. It is only there where it throws light: tight and smooth on the faces, creased from the corners, folded and welded
    // above and below, with a seam down the back and the thread one tears it open with.
    "if(k==4){float T=tall,x=p.x,y=p.y,f=abs(n.z);vec2 g=vec2(0);vec4 a=vec4(0);float thick=0.,line=0.;" +
    "if(abs(n.y)<.75){vec2 q=f>.6?vec2(n.z>0.?x/14.4+.5:.5-x/14.4,y/T):vec2(p.z*.05+(n.x>0.?.985:.02),y/T);" +
    "vec3 c=texture(FOLD,q).rgb;g=(c.rg*2.-1.)*vec2(1.,1.);thick=c.b;" +
    // pulled tight, it still waves a little
    "g+=vec2(.016*sin(x*.8+y*.35+n.z)+.010*sin(x*2.3-y*.9+2.),.012*sin(y*.6+x*.5)+.007*sin(y*2.7+x*1.3));" +
    "g+=.10*vec2(sin(y*5.+x*3.),sin(x*7.-y*2.))*max(up(1.4,0.,y),up(T-1.2,T,y))*.5;" +
    "if(n.z<-.6){float s=x-.55,e=abs(s)-.42;float in_=up(.02,-.02,e);g.x+=(up(.05,.0,abs(e))*sign(s)*.35)*.8;g.y+=in_*(.09*sin(y*9.+sin(y*2.3)*2.)+.05*sin(y*23.));thick+=in_*.10+up(.03,.0,abs(e))*.35;}" +
    "float s=y-(T-1.55+.02*sin(x*.7));a=vec4(vec3(.86,.55,.10),1.)*up(.095,.065,abs(s))*.80;g.y+=up(.16,.05,abs(abs(s)-.10))*sign(s)*.25;" +
    "if(n.x>.6&&T<" + (H + 0.05) + "){float e=length(vec2(p.z,(y-(T-1.55))*1.6));thick+=up(.03,0.,abs(e-.34))*.3;}}" +
    "else{float z=p.z,r=abs(z),e=" + (W + 0.05) + "-abs(x),d=e-(" + D + "-r)*1.25;float ear=up(.03,-.03,d-.2);" +
    "g.x+=ear*sign(x)*.16;g.y+=(1.-ear)*(z>0.12?.13:-.10)*1.;line=max(up(.05,.0,abs(d-.2)),up(.045,.0,abs(z-.12))*(1.-ear));" +
    "g+=(1.-ear)*vec2(.16*sin(x*11.+sin(x*3.)*2.),.10*sin(x*7.))*up(.40,.0,abs(z-.12));thick=line*.5+.04;}" +
    "vec3 Y=abs(n.y)<.75?vec3(0,1,0):vec3(0,0,1),Z=abs(n.y)<.75?X:vec3(1,0,0);vec3 q=normalize(M*normalize(n-Z*g.x-Y*g.y));" +
    "vec3 r=reflect(v,q);float c=max(dot(-v,q),0.),F=.075+.9*pow(1.-c,5.);vec3 C=room(r,.045)*F*(.13+.87*up(.02,.30,thick));C+=room(r,.30)*thick*.045;" +
    // what is far below white is only veil: it is taken out
    "C=max(C-.012,0.);C=C*1.15;float b=min(length(C),1.);o=vec4(film(C)*step(.0005,b)+a.rgb*a.a*(.35+.65*max(dot(normalize(M*n),L),0.)),a.a*.85+thick*.03);return;}" +

    // The stickers, on top of the film: printed paper with a shine of its own, and gold where it is gold.
    "vec4 s=texture(SEAL,k==6?vec2(u.x*.5,u.y):vec2(.5+u.x*.5,u.y*.295));if(s.a<.004)discard;vec3 q=n;vec2 e=u*2.-1.;float rr=length(e);" +
    "q.xy+=k==6?e*rr*.05+.018*vec2(sin(p.y*2.1),sin(p.x*1.7)):vec2(.008*sin(p.x*2.));q=normalize(M*normalize(q));vec3 r=reflect(v,q);" +
    "float c=max(dot(-v,q),0.),l=.42+.70*max(dot(normalize(M*n),L),0.);vec3 a=raw(s.rgb/max(s.a,.01));float gold=k==6?up(.10,.22,a.r-a.b)*up(.18,.32,a.g)*up(.35,.2,a.b):0.;" +
    "vec3 C=mix(a*l*1.05,AU*(.24+.5*up(-.5,.6,r.y+r.x*.4)+room(r,.12)*.5),gold)+room(r,.055)*(.045+.9*pow(1.-c,5.))*step(.5,s.a);" +
    "o=vec4(film(C)*s.a*step(.02,s.a),s.a);}";

  // The shelf: dark lacquer. What stands on it mirrors in it, softer the higher it is, and keeps the light away close by.
  var SHELF = HEAD + ROOM + LAST + "in vec2 v;out vec4 o;uniform vec2 size;uniform vec3 eye,cam;uniform mat3 M;uniform sampler2D ART,SLIP;uniform float kind;uniform vec3 body;" +
    "vec3 face(vec3 p,vec3 n,float b){vec2 q;if(kind<.5){if(abs(n.y)>.5||n.x>.5)return vec3(.012);float S=" + (86 / 840 * (W + PAPER)).toFixed(4) + ",L=" + (2 * (W + PAPER) + 86 / 840 * (W + PAPER)).toFixed(4) + ";" +
    "float u=n.x<-.5?p.z:(S*.5+p.x+" + W + ")*sign(n.z);q=vec2(.5+u/L,p.y/" + H + ");return raw(textureLod(ART,q,b).rgb);}" +
    "if(abs(n.y)>.5)return vec3(0);float R=" + (4 * (BW + BD)).toFixed(3) + ",u=n.z<-.5?" + (BD + BW).toFixed(3) + "-p.x:n.x<-.5?" + (BD + 2 * BW).toFixed(3) + "+" + BD + "+p.z:n.z>.5?" + (3 * BD + 2 * BW + BW).toFixed(3) + "+p.x:0.;" +
    "return vec3(.012)+vec3(1.,.72,.3)*textureLod(SLIP,vec2(u/R,p.y/" + BH + "),b).r*.55;}" +
    "void main(){vec2 q=v*2.-1.;vec3 d=normalize(vec3(q.x*size.x,q.y*size.y*cam.y-cam.x,-q.y*size.y*cam.x-cam.y)),C=vec3(0);" +
    "if(d.y<0.){vec3 p=eye-d*(eye.y/d.y);mat3 I=transpose(M);vec3 a=I*p,r=I*vec3(d.x,-d.y,d.z);" +
    "vec2 e=abs(a.xz)-body.xz;float s=length(max(e,0.))+min(max(e.x,e.y),0.);" +
    "float pool=exp(-p.x*p.x/34.-(p.z-2.)*(p.z-2.)/120.);C=vec3(.050,.044,.042)*pool*(1.-.93*exp(-max(s,0.)*.75))*(1.-.4*exp(-max(s,0.)*.16));" +
    "vec3 A=(vec3(-body.x,0,-body.z)-a)/r,B=(vec3(body.x,body.y,body.z)-a)/r,lo=min(A,B),hi=max(A,B);float t=max(max(lo.x,lo.y),lo.z),f=min(min(hi.x,hi.y),hi.z);" +
    "if(t>0.&&t<f){vec3 h=a+r*t,n=t==lo.x?vec3(-sign(r.x),0,0):t==lo.z?vec3(0,0,-sign(r.z)):vec3(0,-1,0);float rough=.12+h.y*.10;float ed=min(body.y-h.y,abs(n.x)>.5?body.z-abs(h.z):body.x-abs(h.x));" +
    "float l=.36+.74*max(dot(M*n,normalize(vec3(-.30,.42,.86))),0.);C+=face(h,n,log2(1.+rough*26.))*l*exp(-h.y*.26)*.34*up(-rough*.2,rough*1.5,ed);}" +
    "}C*=up(1.,.80,abs(q.x))*up(-1.,-.72,q.y);o=vec4(pow(1.-exp(-C*1.25),vec3(1./2.2)),1);o.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.*step(.002,o.r);}";
  var COPY = HEAD + "in vec2 v;uniform sampler2D A;uniform vec2 part;out vec4 o;void main(){o=vec4(texture(A,v*part).rgb,1);}";

  // ---- Pictures: the paper, the pressed gold, the stickers. ----------------------------------------------------------------

  var here = document.currentScript.src.replace(/[^/]*$/, "");
  function picture(name) {
    return new Promise(function (yes, no) { var i = new Image(); i.onload = function () { yes(i); }; i.onerror = no; i.src = here + "img/" + name + ".webp"; });
  }
  function paper(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d"); }
  function insert(back, spine, front, logos) {
    var pen = paper(1766, 1174);
    pen.drawImage(back, 0, 0, 840, 1174); pen.drawImage(spine, 840, 0, 86, 1174); pen.drawImage(front, 926, 0, 840, 1174);
    // Use the intro's three base layers on the front and spine of the free case.
    function title(x, y, width) {
      logos.forEach(function (layer) { pen.drawImage(layer, x, y, width, width * layer.height / layer.width); });
    }
    pen.fillStyle = "#07070a";
    pen.fillRect(840, 150, 86, 455);
    pen.save(); pen.translate(926, 214); pen.rotate(Math.PI / 2);
    title(0, 0, 320); pen.restore();
    pen.shadowColor = "#000"; pen.shadowBlur = 16;
    title(956, 480, 780);
    return pen.canvas;
  }
  // The four sides of the slip box, unrolled. Red: gold. Green: how high it stands. Blue: here the printed crowd steps back.
  function pressed(foil) {
    var K = 62, w = Math.round(4 * (BW + BD) * K), h = Math.round(BH * K), pen = paper(w, h), front = (3 * BD + 2 * BW) * K, wide = 2 * BW * K, GOLD = "rgb(255,150,0)";
    pen.fillStyle = "#000"; pen.fillRect(0, 0, w, h);
    pen.globalCompositeOperation = "lighter";
    var dim = pen.createRadialGradient(front + wide / 2, h * 0.47, 60, front + wide / 2, h * 0.47, wide * 0.62);
    dim.addColorStop(0, "rgb(0,0,255)"); dim.addColorStop(1, "#000"); pen.fillStyle = dim; pen.fillRect(front, 0, wide, h);
    function word(x, y, s) { pen.drawImage(foil, 0, 0, 1024, 640, x - s / 2, y - s * 0.3125, s, s * 0.625); }
    function crown(x, y, s) { pen.drawImage(foil, 0, 640, 324, 256, x - s / 2, y - s * 0.395, s, s * 0.79); }
    function say(text, x, y, size, space) { pen.font = "900 " + size + "px " + City.face("loud"); pen.textAlign = "center"; pen.textBaseline = "middle"; if ("letterSpacing" in pen) pen.letterSpacing = space + "px"; pen.fillStyle = GOLD; pen.fillText(text, x + space / 2, y); }
    function frame(x, w, gap, line) { pen.strokeStyle = GOLD; pen.lineWidth = line; pen.strokeRect(x + gap, gap, w - 2 * gap, h - 2 * gap); }
    // front
    frame(front, wide, 3, 7); frame(front, wide, 24, 2.5);
    crown(front + wide / 2, h * 0.23, 194); word(front + wide / 2, h * 0.52, wide * 0.86);
    say("KINGDOMRP", front + wide / 2, h * 0.355, 65, 5);
    // spine and open side
    [2 * BW + BD, 0].forEach(function (x, i) {
      x *= K; var deep = 2 * BD * K;
      if (!i) { frame(x, deep, 3, 6); pen.save(); pen.translate(x + deep / 2, h * 0.27); pen.rotate(Math.PI / 2); say("KINGDOMRP", 120, 3, 55, 4); word(448, 0, 176); pen.restore(); crown(x + deep / 2, h * 0.115, 78); }
    });
    [0, 4 * BW + 3 * BD].forEach(function (x) { pen.strokeStyle = GOLD; pen.lineWidth = 6; pen.strokeRect(x * K + (x ? 3 : -9), 3, BD * K + 6, h - 6); });
    // back
    var back = BD * K;
    frame(back, wide, 3, 7); frame(back, wide, 24, 2.5);
    crown(back + wide / 2, h * 0.36, 330); say("YOUR KINGDOM.", back + wide / 2, h * 0.54, 62, 3); say("YOUR STORY.", back + wide / 2, h * 0.60, 62, 3); say("YOUR CHOICE.", back + wide / 2, h * 0.66, 62, 3);
    return pen.canvas;
  }
  // Our own seal, and the label for the back.
  function seals(crown) {
    var pen = paper(2048, 1024), m = 512, i, a;
    function text(t, x, y, size, c, job, weight, side) { pen.font = (weight || 900) + " " + size + "px " + City.face(job || "loud"); pen.textAlign = side || "center"; pen.textBaseline = "alphabetic"; pen.fillStyle = c; pen.fillText(t, x, y); }
    function fit(t, y, wide, size, c) { pen.font = "900 " + size + "px " + City.face("loud"); size *= wide / pen.measureText(t).width; text(t, m, y, size, c); }
    function round(x, y, w, h, r) { pen.beginPath(); pen.moveTo(x + r, y); pen.arcTo(x + w, y, x + w, y + h, r); pen.arcTo(x + w, y + h, x, y + h, r); pen.arcTo(x, y + h, x, y, r); pen.arcTo(x, y, x + w, y, r); pen.closePath(); }
    // White paper with round corners, a black frame, and our M: upright, in our letters, and it wears the crown.
    pen.save(); pen.shadowColor = "rgba(0,0,0,.75)"; pen.shadowBlur = 24; pen.shadowOffsetX = 8; pen.shadowOffsetY = 13; round(126, 24, 772, 964, 62); pen.fillStyle = "#f4f1ea"; pen.fill(); pen.restore();
    pen.fillStyle = "#0b0a0d"; pen.fillRect(168, 68, 688, 876);
    pen.fillStyle = "#f4f1ea"; pen.fillRect(180, 80, 664, 852); pen.fillStyle = "#0b0a0d"; pen.fillRect(190, 90, 644, 832);
    fit("MATURE", 206, 580, 130, "#f7f4ee");
    pen.fillStyle = "#f4f1ea"; pen.fillRect(216, 240, 592, 520);
    fit("M", 736, 520, 440, "#0b0a0d");
    pen.save(); pen.translate(322, 330); pen.rotate(-.2); pen.drawImage(crown, -118, -118 * crown.height / crown.width, 236, 236 * crown.height / crown.width); pen.restore();
    pen.fillStyle = "#c4141f"; pen.fillRect(190, 786, 644, 136);
    fit("KINGDOMRP", 888, 580, 90, "#f7f4ee");
    // The label lies in the right half, at the foot of the sheet: 1024 by 302.
    pen.save(); pen.translate(1024, 722);
    pen.fillStyle = "#ffc23d"; pen.fillRect(8, 8, 1008, 286);
    pen.fillStyle = "#0b0a0d"; pen.fillRect(8, 8, 172, 286); pen.fillStyle = "#f4f1ea"; pen.fillRect(20, 66, 148, 172); text("M", 94, 212, 150, "#0b0a0d"); text("MATURE", 94, 52, 36, "#f7f4ee"); text("KRP", 94, 278, 36, "#f7f4ee");
    text("Robbery.", 206, 66, 50, "#120d08", "text", 700, "left"); text("Betting with game money.", 206, 124, 50, "#120d08", "text", 700, "left"); text("Bad driving.", 206, 182, 50, "#120d08", "text", 700, "left");
    text("Our own sticker, not an official rating.", 206, 258, 29, "#120d08", "text", 400, "left");
    // The bars are made up: nothing at a till knows them.
    pen.fillStyle = "#fff"; pen.fillRect(838, 24, 160, 254); pen.fillStyle = "#0b0a0d";
    for (i = 0, a = 38; a < 262; i++) { var b = 3 + (i * 7 + i * i * 3) % 9; pen.fillRect(852, a, 104, b); a += b + 3 + (i * 5 + 2) % 7; }
    pen.translate(964, 150); pen.rotate(Math.PI / 2); text("KRP 01 01 2027", 0, -2, 27, "#0b0a0d", "label", 600);
    pen.restore();
    return pen.canvas;
  }

  // ---- Setting it up. --------------------------------------------------------------------------------------------------------

  var canvas = document.createElement("canvas"), gl = null, P = {}, G = {}, X = {}, mesh = null, art = null, ready = false, gone = false;
  function whole(n) { return { whole: n }; }
  function program(name, vertex, fragment) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(function (one) { var s = gl.createShader(one[0]); gl.shaderSource(s, one[1]); gl.compileShader(s); gl.attachShader(p, s); });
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
  function sheet(unit, from, w, h, alpha) {
    var t = gl.createTexture(), sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    if (from) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!alpha);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, from);
    } else gl.texStorage2D(gl.TEXTURE_2D, w > 700 && h > 1000 && unit === 4 ? 6 : 1, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit < 6 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (unit < 6 && sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    if (from) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }
  function target(tex) { var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (tex) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return f; }

  function build() {
    P = {}; X = {};
    program("folds", FULL, FOLDS); program("body", BODY_V, BODY_F); program("shelf", FULL, SHELF); program("copy", FULL, COPY);
    var beside = gl.getExtension("KHR_parallel_shader_compile");
    gl.flush();
    setTimeout(function wait() {
      if (gl.isContextLost()) return;
      if (beside && Object.keys(P).some(function (n) { return !gl.getProgramParameter(P[n].it, beside.COMPLETION_STATUS_KHR); })) return void setTimeout(wait, 60);
      for (var n in P) if (!gl.getProgramParameter(P[n].it, gl.LINK_STATUS)) { if (window.SITE && SITE.demo) console.warn("case.js", n, [].map.call(gl.getAttachedShaders(P[n].it), function (s) { return gl.getShaderInfoLog(s); }).join("\n")); return; }
      fill();
    }, 60);
  }
  function fill() {
    G = { none: gl.createVertexArray(), all: gl.createVertexArray() };
    gl.bindVertexArray(G.all);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.v), gl.STATIC_DRAW);
    [0, 1, 2].forEach(function (n) { gl.enableVertexAttribArray(n); gl.vertexAttribPointer(n, 3, gl.FLOAT, false, 36, n * 12); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(mesh.i), gl.STATIC_DRAW);
    gl.bindVertexArray(G.none);
    // Drawn anew each time: when the graphics card has lost everything, it has lost what was drawn on these too.
    sheet(0, insert(art[0], art[1], art[2], art.slice(7))); sheet(1, pressed(art[3])); sheet(2, art[4]); sheet(3, seals(art[5]), 0, 0, true);
    var t = sheet(4, null, 896, 1254);
    target(t); gl.viewport(0, 0, 896, 1254); use("folds", {}); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE4); gl.generateMipmap(gl.TEXTURE_2D);
    ready = true; size(); stands.forEach(function (s) { s.stale = true; }); wake();
  }

  // ---- How big, how fine. ------------------------------------------------------------------------------------------------------

  var FINE = [1, 0.78, 0.6], fine = 0;
  function size() {
    if (!ready) return;
    var w = 0, h = 0, dense = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2) * FINE[fine];
    stands.forEach(function (s) { w = Math.max(w, s.stage.clientWidth); h = Math.max(h, s.stage.clientHeight); });
    if (!w || !h) return;
    dense = Math.min(dense, Math.sqrt(2.2e6 / (w * h)));
    stands.forEach(function (s) {
      var a = Math.round(s.stage.clientWidth * dense), b = Math.round(s.stage.clientHeight * dense);
      if (s.w !== a || s.h !== b) { s.copy.canvas.width = s.w = a; s.copy.canvas.height = s.h = b; s.stale = true; }
    });
    w = Math.round(w * dense); h = Math.round(h * dense);
    if (X.w === w && X.h === h) return;
    if (X.fbo) { gl.deleteFramebuffer(X.fbo); gl.deleteRenderbuffer(X.ink); gl.deleteRenderbuffer(X.deep); gl.deleteFramebuffer(X.flat); gl.deleteTexture(X.tex); }
    canvas.width = w; canvas.height = h;
    X = { w: w, h: h, ink: gl.createRenderbuffer(), deep: gl.createRenderbuffer() };
    X.tex = sheet(6, null, w, h); X.flat = target(X.tex); X.fbo = target();
    [[X.ink, gl.RGBA8, gl.COLOR_ATTACHMENT0], [X.deep, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(function (one) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, one[0]);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), one[1], w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, one[2], gl.RENDERBUFFER, one[0]);
    });
  }

  // ---- One picture. ----------------------------------------------------------------------------------------------------------------

  function draw(s) {
    var c = Math.cos(s.yaw), n = Math.sin(s.yaw), M = [c, 0, -n, 0, 1, 0, n, 0, c], a = Math.cos(s.pitch), b = Math.sin(s.pitch);
    var per = WIDE / s.w, tx = per * s.w / 2 / FAR, ty = per * s.h / 2 / FAR, mid = per * s.h / 2 - FOOT, near = 50, far = 120;
    var eye = [0, mid + FAR * b, FAR * a], A = (far + near) / (near - far), B = 2 * far * near / (near - far);
    // columns of projection times view
    var V = [1 / tx, 0, 0, 0, 0, a / ty, A * b, -b, 0, -b / ty, A * a, -a, 0, 0, 0, 0], k = eye[1] * b + eye[2] * a;
    V[13] = -(eye[1] * a - eye[2] * b) / ty; V[14] = -A * k + B; V[15] = k;
    var more = s.big, all = { ART: whole(0), SLIP: whole(1), CREW: whole(2), SEAL: whole(3), FOLD: whole(4), M: M, V: V, eye: eye, light: s.light, kind: more ? 1 : 0, tall: H, lift: more ? UP : 0.04 };
    function part(name) { var p = mesh.parts[name]; gl.drawElements(gl.TRIANGLES, p[1], gl.UNSIGNED_SHORT, p[0] * 2); }

    gl.bindFramebuffer(gl.FRAMEBUFFER, X.fbo); gl.viewport(0, 0, s.w, s.h);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(G.none);
    use("shelf", { ART: whole(0), SLIP: whole(1), size: [tx, ty], eye: eye, cam: [b, a, 0], M: M, light: s.light, kind: more ? 1 : 0, body: more ? [BW, BH, BD] : [W, H, D] });
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.bindVertexArray(G.all);
    use("body", all);
    part("body"); part("paper");
    if (more) { use("body", { lift: 0.02 }); part("slip"); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    use("body", { lift: more ? UP : 0.04 }); part("film");
    if (more) { use("body", { lift: 0.02, tall: BH }); part("wrap"); }
    part(more ? "seals" : "stickers");
    gl.depthMask(true);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, X.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, X.flat);
    gl.blitFramebuffer(0, 0, s.w, s.h, 0, 0, s.w, s.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, X.tex); gl.bindVertexArray(G.none);
    use("copy", { A: whole(6), part: [s.w / X.w, s.h / X.h] }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    s.copy.drawImage(canvas, 0, X.h - s.h, s.w, s.h, 0, 0, s.w, s.h);
    s.stale = false;
    if (!s.live) { s.live = true; s.stage.classList.add("live"); }
  }

  // ---- How it moves. ---------------------------------------------------------------------------------------------------------------

  // Where the lamps are: they follow the pointer, the way a phone is held, and the scrolling, all of it only a little.
  var aim = [0, 0], held = [0, 0], running = false, last = 0;

  function Stand(place, big) {
    var s = this, still = place.querySelector("img"), stage = place.querySelector(".case-stage");
    s.place = place; s.stage = stage; s.big = big; s.yaw = FRONT; s.speed = 0; s.pitch = PITCH; s.lean = PITCH; s.light = [0, 0]; s.way = null; s.hand = null; s.seen = false; s.first = true; s.stale = true;
    s.copy = paper(8, 8); s.copy.canvas.setAttribute("aria-hidden", "true");
    s.name = still.alt;
    stage.append(s.copy.canvas);
  }
  // From here to there in so many seconds, slow at both ends.
  Stand.prototype.go = function (to, long) { this.way = { from: this.yaw, to: to, t: 0, long: long }; this.speed = 0; wake(); };
  Stand.prototype.side = function () { return Math.cos((this.way ? this.way.to : this.yaw) - FRONT) > 0 ? 0 : 1; };
  Stand.prototype.over = function (way) {
    var to = this.side() ? FRONT : BACK, now = this.yaw, two = 2 * Math.PI;
    to += Math.round((now - to) / two) * two;
    if (way && (to - now) * way < 0) to += way * two;
    this.first = false; this.go(to, 0.7 + Math.min(1, Math.abs(to - now) / Math.PI) * 0.6); this.tell(to);
  };
  Stand.prototype.tell = function () {
    var back = !!this.side(), hint = this.hint;
    if (hint && hint.dataset.back !== String(back)) { hint.dataset.back = back; hint.textContent = back ? "See the front" : "Turn it over"; }
  };
  Stand.prototype.step = function (dt) {
    var s = this, was = s.yaw + s.pitch * 9 + s.light[0] + s.light[1] * 3, f = 1 - Math.exp(-dt * 6);
    if (s.way) {
      var w = s.way, k = Math.min(1, (w.t += dt) / w.long);
      s.yaw = w.from + (w.to - w.from) * (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2);
      if (k === 1) { s.way = null; s.tell(); }
    } else if (!s.hand) { s.yaw += s.speed * dt; s.speed *= Math.exp(-dt * 2.4); if (Math.abs(s.speed) < 0.02) { if (s.speed) s.tell(); s.speed = 0; } }
    s.pitch += (s.lean - s.pitch) * f;
    var r = s.stage.getBoundingClientRect(), up = Math.max(-1, Math.min(1, (r.top + r.height / 2) / innerHeight * 2 - 1));
    s.light[0] += (aim[0] * 0.17 + held[0] + up * 0.10 - s.light[0]) * f; s.light[1] += (aim[1] * 0.10 + held[1] - s.light[1]) * f;
    return Math.abs(s.yaw + s.pitch * 9 + s.light[0] + s.light[1] * 3 - was) > 0.00025 || !!s.way || s.stale;
  };

  function beat(now) {
    running = false;
    if (!ready || document.hidden) { last = 0; return; }
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016, ms = last ? now - last : 0, on = false;
    last = now;
    stands.forEach(function (s) { if (s.seen && s.step(dt)) { on = true; draw(s); } });
    if (ms && on) steady(Math.min(ms, 300));
    if (on && ready) wake(); else last = 0;      // standing still, it costs nothing
  }
  var section = places[0].closest("section"), may = City.deep(section, wake);
  function wake() { if (!running && ready && may() && stands.some(function (s) { return s.seen; })) { running = true; City.frame(beat); } }

  // Too slow: fewer pixels. Far too slow even so: the stills are nicer than something that jerks.
  var took = [], spent = -500;
  function steady(ms) {
    if ((spent += ms) < 0) return;
    took.push(ms);
    if (took.length < 45) return;
    var usual = took.sort(function (a, b) { return a - b; })[27];
    took = []; spent = 0;
    if (usual < 21) return;
    if (fine < FINE.length - 1) { fine++; size(); } else if (usual > 60) stop();
  }
  function stop() {
    ready = false; gone = true;
    stands.forEach(function (s) { s.live = false; s.stage.classList.remove("live", "held"); s.stage.removeAttribute("role"); s.stage.tabIndex = -1; if (s.hint) s.hint.hidden = true; });
    var end = gl && gl.getExtension("WEBGL_lose_context");
    if (end) setTimeout(function () { end.loseContext(); }, 800);
  }

  // ---- Taking hold of it. -------------------------------------------------------------------------------------------------------------

  function listen(s) {
    var stage = s.stage;
    // At the edge of a phone's screen a press brings it in first.
    function aside() {
      var row = s.place.parentNode, r = s.place.getBoundingClientRect();
      if (row.scrollWidth <= row.clientWidth + 2 || r.left > -r.width * 0.25 && r.right < innerWidth + r.width * 0.25) return false;
      s.place.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      return true;
    }
    stage.addEventListener("pointerdown", function (e) {
      if (!s.live || s.hand || e.button) return;
      s.hand = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, from: e.timeStamp, way: 0, fast: 0, moved: false, mouse: e.pointerType === "mouse" };
    });
    stage.addEventListener("pointermove", function (e) {
      var h = s.hand;
      if (!h || h.id !== e.pointerId) return;
      var dx = e.clientX - h.x, dy = e.clientY - h.y, dt = Math.max(4, e.timeStamp - h.at) / 1000;
      h.way += Math.abs(dx) + Math.abs(dy);
      if (!h.moved && h.way < 7) return;
      if (!h.moved) { h.moved = true; s.first = false; s.way = null; s.speed = 0; stage.classList.add("held"); try { stage.setPointerCapture(e.pointerId); } catch (x) { /* it works without */ } }
      var by = dx / Math.max(220, stage.clientWidth) * 3.6;
      s.yaw += by; h.fast += (Math.max(-9, Math.min(9, by / dt)) - h.fast) * 0.5;
      if (h.mouse) s.lean = Math.max(0.03, Math.min(0.42, s.lean + dy * 0.0025));
      h.x = e.clientX; h.y = e.clientY; h.at = e.timeStamp;
      wake();
    });
    function off(e) {
      var h = s.hand;
      if (!h || h.id !== e.pointerId) return;
      s.hand = null; stage.classList.remove("held");
      if (h.moved) { s.speed = e.timeStamp - h.at > 90 ? 0 : h.fast; s.lean = PITCH; s.tell(); }
      else if (e.type === "pointerup" && e.timeStamp - h.from < 700 && !aside()) s.over();
      wake();
    }
    stage.addEventListener("pointerup", off); stage.addEventListener("pointercancel", off);
    stage.addEventListener("keydown", function (e) {
      if (!s.live || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { s.first = false; s.way = null; s.speed = Math.max(-5, Math.min(5, s.speed + (e.key === "ArrowLeft" ? -1.4 : 1.4))); }
      else if ((e.key === "Enter" || e.key === " ") && !e.repeat) s.over();
      else return;
      e.preventDefault(); wake();
    });
    s.hint.addEventListener("click", function () { if (!aside()) s.over(); });
  }

  // ---- Only when somebody is near. -------------------------------------------------------------------------------------------------------

  var stands = places.map(function (place, i) { return new Stand(place, place.dataset.case === "ultimate"); });
  function open() {
    var watch = new IntersectionObserver(function (all) {
      all.forEach(function (one) {
        var s = stands.filter(function (o) { return o.stage === one.target; })[0];
        s.seen = one.isIntersecting; s.stale = s.stale || s.seen;
        // The first time it goes round once by itself, slowly, and stops at its front.
        if (one.intersectionRatio > 0.65 && s.first) { s.first = false; setTimeout(function () { if (!s.way && !s.hand && !s.speed && !gone) s.go(s.yaw - 2 * Math.PI, 6); }, s.big ? 1500 : 500); }
      });
      wake();
    }, { rootMargin: "60px", threshold: [0, 0.7] });
    stands.forEach(function (s) {
      s.hint = document.createElement("button"); s.hint.type = "button"; s.hint.className = "case-hint"; s.hint.textContent = "Turn it over"; s.hint.dataset.back = "false";
      s.stage.after(s.hint);
      s.stage.tabIndex = 0; s.stage.setAttribute("role", "group"); s.stage.setAttribute("aria-label", s.name + " The arrow keys turn it.");
      listen(s); watch.observe(s.stage);
    });
    window.addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse") return; aim = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; wake(); }, { passive: true });
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("deviceorientation", function (e) { if (e.gamma === null) return; held = [Math.max(-30, Math.min(30, e.gamma)) / 30 * 0.4, Math.max(-25, Math.min(25, (e.beta || 45) - 45)) / 25 * 0.15]; wake(); });
    if (window.ResizeObserver) new ResizeObserver(function () { size(); wake(); }).observe(places[0]);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); });
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", function (e) { if (e.matches && !gone) stop(); });
  }

  gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  if (!gl) return;
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ready = false; stands.forEach(function (s) { s.live = false; s.stage.classList.remove("live"); }); });
  canvas.addEventListener("webglcontextrestored", function () { if (!gone) build(); });
  var faces = document.fonts ? Promise.all(["900 60px " + City.face("loud"), "700 40px " + City.face("text"), "400 40px " + City.face("text"), "600 30px " + City.face("label")].map(function (f) { return document.fonts.load(f, "M"); })).catch(function () { }) : null;
  Promise.all([picture("box-back"), picture("box-spine"), picture("box-front"), picture("case-foil"), picture("pack-legacy-tall"), picture("mark-crown"), faces, picture("start/logo-kingdom-700"), picture("start/logo-rp-700"), picture("start/logo-crown-700")]).then(function (got) {
    art = got;
    mesh = shapes();
    open(); build();
  }).catch(function () { /* the stills stay */ });
  // For the one who takes the stills and the film (img/make/case_still.js; only in the example city).
  if (window.SITE && SITE.demo) window.KrpCase = { stands: stands, set: function (i, yaw, light) { var s = stands[i]; s.first = false; s.way = null; s.speed = 0; s.yaw = yaw; if (light) { aim = light; s.light = [light[0] * 0.17, light[1] * 0.10]; } s.stale = true; wake(); } };
})();
