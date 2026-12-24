(function(){'use strict';
const HOUSE_DATA={"ink":"#1c120d","board":{"lit":"#f4ecdc","mid":"#e6dac4","shade":"#c9b99e","edge":"#fffaf0"},"outside":{"wall":"#f8dfb6","wall_light":"#fdebcc","wall_shade":"#ecc994","wall_deep":"#dfae62","roof":"#9a4527","roof_light":"#b85a35","roof_dark":"#722f19","timber":"#80472c","timber_dark":"#4f2a1c","panel":"#9a4527","panel_dark":"#86381f","door":"#8a4426","door_light":"#a35a36","sill":"#fff3da","glass":"#6fb4d8","glass_light":"#c1e7f6","glass_dark":"#3f86b3","lantern":"#ffc94d","plant":["#3f6b3a","#5f8f4e","#8cb873"],"rock":["#cbb08c","#ab8b65"],"ink":"#4a2318"},"stops":[{"id":"plan","photo":null,"pair":false,"more":[]},{"id":"porch","photo":"lantern","pair":false,"more":["solar","motion"],"lantern":{"sides":6,"iron":"#2c2e30","iron_light":"#495155","edge":"#a98f66","glass":"#d9d3bf","bulb":"#f4f6f2","light":"#ffd58a","glow":"#ffc25e","pool":"#ffe3ae"},"around":{"stucco":"#dccbb3","stucco_shade":"#b3a18a","iron_door":"#33373a"}},{"id":"living","photo":"oak1","pair":false,"more":["oak2","oakroom1","oakroom2"],"floor":{"planks":["#938875","#796d5c","#a39985","#695d4d","#8c806d","#72695e","#574b3d","#807461"],"grain":"#463a28","joint":"#2a231a","length":6.5,"plain":"#dccfb8"},"trim":"#f3f2ed"},{"id":"tv","photo":"tvmount","pair":false,"more":[],"mount":{"steel":"#232627","steel_light":"#4b5254","back":"#7d868e","frame":"#222222","screen":"#14171b"}},{"id":"kitchen","photo":"stove","pair":true,"more":["sink","hex1","hex2","hex3","white1","blacktile"],"first":{"wall":"#c4c4bd","patch":"#cac7b7"},"then":{"shape":"brick","size":[4,1],"offset":0.5,"rows":6,"tiles":["#3b3e40","#33393b","#414647","#2e3336","#3f4549"],"grout":"#8f9596","shine":"#bde1e9","light":"#ffc77d"},"other":{"hex":{"shape":"hexagon, flat side up","size":[1.15,1],"tiles":["#4a4138","#6d6152","#8f8473","#372b20","#5c5145"],"grout":"#cfc8b9","photos":["hex1","hex2","hex3"]},"long":{"shape":"long hexagon, point up","size":[1,1.6],"tiles":["#c3c6c6","#a6a9a8","#878a8a","#cfdbd8"],"rim":"#e8ebeb","grout":"#747676","photos":["white1"]}},"around":{"counter":"#9b8465","counter_dark":"#332414","counter_light":"#d8be99","cabinet":"#4a342a","steel":"#b4bbbc"}},{"id":"hall","photo":"hall1","pair":false,"hang":["hall1","hall2","hall3"],"more":["hall4"],"first":{"wall":"#d3c9ae","ceiling":"#cbc0a5"},"then":{"wall":"#95948a","wall_light":"#aaaba0","wall_shade":"#707067","ceiling":"#e9e9e5","trim":"#f3f3ef"}},{"id":"bed1","photo":"mustard1","pair":false,"hang":["mustard1","darkfan"],"more":["mustard2","ringfan","whitefan","steelfan"],"first":{"wall":"#e6dac4"},"then":{"wall":"#a47a2c","wall_light":"#bb923b","wall_shade":"#775515","trim":"#f3f2ec","ceiling":"#ece4d2"},"fan":{"blades":4,"blade":"#443428","blade_light":"#69513f","iron":"#17171a","cage":true,"bulb":"#ffe9bd"}},{"id":"bed2","photo":"green1","pair":false,"more":["green2"],"first":{"wall":"#e6dac4"},"then":{"wall":"#4e685b","wall_light":"#6a857a","wall_shade":"#2f3f37","trim":"#f1f2f0","door":"#edf0f1"}},{"id":"bed3","photo":"redfloor2","pair":false,"more":["redfloor1"],"floor":{"planks":["#8a592c","#a36b36","#704015","#91643f","#814f1a","#a06e3f","#784110","#83572a"],"grain":"#4a2409","joint":"#2b1507","length":9,"plain":"#dccfb8"},"trim":"#f3eee4"},{"id":"patio","photo":"red","pair":true,"more":["redwalk"],"first":{"base":"#959795","base_light":"#a5a7a4","stain":"#787774","old_coat":"#85595a","old_coat_pale":"#8f7e7d"},"then":{"coat":"#a84d44","coat_light":"#c9604f","coat_shade":"#73332b"},"around":{"beam":"#2a1f1a","stone":["#9a8a7e","#7e726b","#beaea6","#5f534c"]}},{"id":"stamped","photo":"stamp","pair":true,"more":["stamp2","stamp3"],"pattern":"flagstone","sides":[5,6],"first":{"coat":"#5d574a","coat_light":"#7d7f7b","haze":"#989c99","bare":"#c6b897","bare_pink":"#d4bba2","joint":"#48391d","old_red":"#8a4a3f"},"then":{"coat":"#bcb3a1","coat_light":"#cdc4b2","coat_shade":"#948a75","joint":"#918874","ridge":"#ecdec4"}},{"id":"yard","photo":"back","pair":true,"more":["front","tree"],"first":{"weeds":["#808964","#555d37","#848a57","#3d4524"],"weed_light":"#aeb37f","dry":["#cabc86","#a99a63","#8c8049"],"soil":"#b7a284"},"then":{"soil":"#ccb49e","soil_light":"#e0c4a9","soil_dark":"#a3876d","rake":"#b79a7f"},"around":{"bush":["#555b38","#82894b","#2f3a1e"],"wall":["#cabfa5","#d9b98a","#b98f63","#a8a08e","#c79a7a"],"mortar":"#9c958a","path":"#ead3b6"}},{"id":"trash","photo":"curb","pair":true,"more":["path"],"first":{"brush":["#8a7254","#c4ac8f","#5b4327","#917955"],"paper":["#efe6d8","#d8cbb4"],"soil":"#ab9277"},"then":{"soil":"#aa927e","soil_light":"#c8ae94","soil_dark":"#6b533c"},"around":{"sidewalk":"#b6b0a0","curb":"#b3ac9b","street":"#857d75"}},{"id":"whole","photo":null,"pair":false,"more":[]}],"photos":{"lantern":{"shape":1.3333,"px":[2300,1725]},"solar":{"shape":1.3333,"px":[1280,960]},"motion":{"shape":1.3333,"px":[1280,960]},"oak1":{"shape":1.4238,"px":[2300,1616]},"oak2":{"shape":1.2611,"px":[1280,1015]},"oakroom1":{"shape":1.1996,"px":[2300,1917]},"oakroom2":{"shape":1.1063,"px":[2138,1932]},"tvmount":{"shape":1.0071,"px":[1945,1932]},"stove":{"shape":1.3333,"px":[2400,1800],"rect":[0,0,1,1],"before":1.3333},"sink":{"shape":1.6842,"px":[2400,1425],"rect":[0,0,1,1],"before":1.6842},"hex1":{"shape":1.2598,"px":[1905,1512]},"hex2":{"shape":1.1743,"px":[1280,1090]},"hex3":{"shape":1.6667,"px":[1280,768]},"white1":{"shape":1.2476,"px":[1169,937]},"blacktile":{"shape":1.3333,"px":[1280,960]},"hall1":{"shape":0.6148,"px":[1414,2300]},"hall2":{"shape":0.75,"px":[1725,2300]},"hall3":{"shape":0.75,"px":[960,1280]},"hall4":{"shape":0.75,"px":[960,1280]},"mustard1":{"shape":1.4334,"px":[2300,1604]},"darkfan":{"shape":1.6264,"px":[2300,1414]},"mustard2":{"shape":1.4191,"px":[1280,902]},"ringfan":{"shape":1.3474,"px":[2266,1681]},"whitefan":{"shape":1.3333,"px":[2300,1725]},"steelfan":{"shape":2.0813,"px":[1280,615]},"green1":{"shape":1.3883,"px":[2300,1656]},"green2":{"shape":1.4035,"px":[1280,912]},"redfloor2":{"shape":0.75,"px":[1512,2016]},"redfloor1":{"shape":0.75,"px":[960,1280]},"red":{"shape":1.3333,"px":[2400,1800],"rect":[0.11,0.372,1,1],"before":1.8896},"redwalk":{"shape":0.75,"px":[1725,2300]},"stamp":{"shape":1.3333,"px":[2400,1800],"rect":[0,0.179,0.925,1],"before":1.5022},"stamp2":{"shape":1.1732,"px":[1280,1091]},"stamp3":{"shape":1.3333,"px":[1280,960]},"back":{"shape":1.3333,"px":[1440,1080],"rect":[0.005,0,0.945,0.686],"before":1.827},"front":{"shape":1.3026,"px":[2138,1642],"rect":[0,0.0118,1,1],"before":1.3182},"tree":{"shape":1.3333,"px":[1440,1080],"rect":[0.04,0.09,0.885,1],"before":1.2381},"curb":{"shape":0.75,"px":[1800,2400],"rect":[0.15,0.17,1,0.78],"before":1.0451},"path":{"shape":0.6833,"px":[984,1440],"rect":[0,0,1,1],"before":0.6833}}};
/* The model house: an architect's scale model in cream board and ink, drawn by a small renderer made for it. No library.
   1 unit is 1 metre. x goes right, y up, z towards the street. The camera always looks from the street side, so nothing ever spins. */
const D0=HOUSE_DATA,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,seg=(p,a,b)=>cl((p-a)/(b-a)),smooth=t=>t*t*(3-2*t),inOut=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,outC=t=>1-(1-t)**3,back=(t,c=1.7)=>1+(c+1)*(t-1)**3+c*(t-1)**2,TAU=Math.PI*2;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const stopData=id=>D0.stops.find(s=>s.id===id),WH=3,PAPER=-.14; /* wall height; the floors are at 0 and the paper lies a little lower */

/* 4x4 matrices for the camera and the light, written into arrays that are kept */
const mul4=(o,a,b)=>{for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
/* 3x4 matrices for placing things, row by row */
const place=(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1)=>{const a=Math.cos(ry),b=Math.sin(ry),c=Math.cos(rx),d=Math.sin(rx),e=Math.cos(rz),f=Math.sin(rz);
  /* turn about z, then x, then y */
  return[(a*e+b*d*f)*s,(-a*f+b*d*e)*s,b*c*s,x,c*f*s,c*e*s,-d*s,y,(-b*e+a*d*f)*s,(b*f+a*d*e)*s,a*c*s,z]};
const join=(a,b)=>{const o=[];for(let r=0;r<3;r++)for(let c=0;c<4;c++)o.push(a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+(c===3?a[r*4+3]:0));return o};
const move=(m,x,y,z)=>[m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];

/* soft noise that repeats, n layers of it, each twice as fine as the one before. Worked out a layer at a time over the whole sheet: asking dot by dot takes twenty times as long */
function clouds(N,gx,gy,n,R){
  const o=new Float32Array(N*N),I=new Int32Array(N),E=new Int32Array(N),F=new Float32Array(N);let w=.5,all=0;
  for(let k=0;k<n;k++,w*=.55){const nx=gx<<k,ny=gy<<k,v=new Float32Array(nx*ny);for(let i=0;i<v.length;i++)v[i]=R();all+=w;
    for(let x=0;x<N;x++){const X=x/N*nx;I[x]=X|0;E[x]=(I[x]+1)%nx;F[x]=smooth(X-I[x])}
    for(let y=0,c=0;y<N;y++){const Y=y/N*ny,j=Y|0,b=smooth(Y-j),r0=j*nx,r1=(j+1)%ny*nx;
      for(let x=0;x<N;x++,c++){const i=I[x],e=E[x],f=F[x],p=v[r0+i],q=v[r1+i],m=p+(v[r0+e]-p)*f;o[c]+=(m+(q+(v[r1+e]-q)*f-m)*b)*w}}}
  for(let i=0;i<o.length;i++)o[i]/=all;return o}

/* ---------- shaders ---------- */
/* Every corner carries how it moves: which progress it follows (t.z), when it starts (t.x) and how long it takes (t.y).
   So a thousand planks and tiles cost the script nothing. k.w is the kind of move. */
const MOVE=`attribute vec3 p,c;attribute vec4 e,n,k,f,t,h;
uniform vec4 Q[8],D[6],G[72];
float one(vec4 v,float i){return i<.5?v.x:i<1.5?v.y:i<2.5?v.z:v.w;}
float A;vec3 NN;
vec3 where(){float b=floor(t.z/4.+.01);A=clamp((one(Q[int(b)],t.z-b*4.)-t.x/255.)/max(t.y/255.,.004),0.,1.);
  vec3 q=p;NN=n.xyz;float m=f.w;
  if(m<.5||(m>3.5&&m<5.5)){}
  else if(m<1.5){float s=1.-A;s*=s*s;q=A<=0.?vec3(0.,-9.,0.):p+c*s;}                               /* slides in */
  else if(m<2.5){float s=A-1.;s=A<=0.?0.:1.+2.6*s*s*s+1.6*s*s;q=c+p*s;}                             /* pops */
  else if(m<3.5){float s=A-1.;s=A<=0.?0.:1.+2.2*s*s*s+1.2*s*s;q=c+vec3(p.x*min(1.,s*1.4),p.y*s,p.z*min(1.,s*1.4));} /* stands up */
  else if(m<6.5){float s=1.-A;q=c+p*s*(2.-s)*step(.01,s);}                                          /* shrinks away */
  else if(m<7.5){float s=A*(1.-A)*4.;q=p+vec3(0.,s*.05,0.);}                                        /* a nudge as the coat goes over it */
  if(f.x>.5){int g=int(f.x+.1)*3-3;vec4 a=G[g],b2=G[g+1],d=G[g+2],v=vec4(q,1.);q=vec3(dot(a,v),dot(b2,v),dot(d,v));NN=vec3(dot(a.xyz,NN),dot(b2.xyz,NN),dot(d.xyz,NN));}
  if(f.y>.5){float w=floor(f.y/4.+.01);q.y-=one(D[int(w)],f.y-w*4.);}
  return q;}`;
const VS_BODY=MOVE+`uniform mat4 VP;uniform vec3 hull;varying vec3 w,N;varying vec4 u,K,F;
void main(){vec3 q=where();w=q;u=e;N=NN;K=k;F=vec4(f.z,A,t.w/255.,f.w);gl_Position=VP*vec4(q,1.);
  if((f.w>1.5&&f.w<3.5&&A<=0.)||(f.w>5.5&&f.w<6.5&&A>=1.))gl_Position=vec4(0.,0.,-9.,1.);
  else if(hull.x>0.){vec3 d=h.xyz;if(f.x>.5){int g=int(f.x+.1)*3-3;d=vec3(dot(G[g].xyz,d),dot(G[g+1].xyz,d),dot(G[g+2].xyz,d));}
    vec4 v=VP*vec4(d,0.);vec2 s=v.xy/hull.yz;float l=length(s);if(l>1e-4)gl_Position.xy+=s/l*hull.x*hull.yz*gl_Position.w;
    /* and 4 cm further back, so thin things on a wall don't show a second line on it */
    gl_Position.z+=max(.0004*gl_Position.w,(gl_Position.w-gl_Position.z)*.04/gl_Position.w);}}`;
const VS_DARK=MOVE+`uniform mat4 VP;varying vec2 cu;varying float cm;void main(){vec3 q=where();cu=e.xy;cm=f.z;gl_Position=VP*vec4(q,1.);}`;
const FS_DARK=`uniform sampler2D card;varying vec2 cu;varying float cm;void main(){if(cm>10.5&&cm<11.5&&texture2D(card,cu).a<.5)discard;OUT=vec4(1.);}`;
/* light and shade, shared by the model and the paper it stands on */
const LIGHT=`uniform vec3 L;uniform float day,far0;uniform mat4 SM;uniform sampler2D near0;uniform vec4 lamp[4];
#ifdef SHADOWS
uniform sampler2DShadow dark;
float sun(vec3 q,vec3 n){vec4 s=SM*vec4(q+n*.035,1.);if(s.x<.01||s.x>.99||s.y<.01||s.y>.99||s.z>.999)return 1.;float r=far0,o=0.;
  o+=texture(dark,s.xyz+vec3(-r,-r,0.));o+=texture(dark,s.xyz+vec3(0.,-r,0.))*2.;o+=texture(dark,s.xyz+vec3(r,-r,0.));
  o+=texture(dark,s.xyz+vec3(-r,0.,0.))*2.;o+=texture(dark,s.xyz)*4.;o+=texture(dark,s.xyz+vec3(r,0.,0.))*2.;
  o+=texture(dark,s.xyz+vec3(-r,r,0.));o+=texture(dark,s.xyz+vec3(0.,r,0.))*2.;o+=texture(dark,s.xyz+vec3(r,r,0.));return o/16.;}
#else
float sun(vec3 q,vec3 n){return 1.;}
#endif
/* how closed-in a place is: walls and furniture leave soft marks on a small map seen from above */
vec3 room(vec2 q){return texture2D(near0,q/vec2(26.,40.)+vec2(.5,.45)).rgb;}
vec3 lamps(vec3 q,vec3 n){vec3 o=vec3(0.);for(int i=0;i<4;i++){vec3 d=lamp[i].xyz-q;float l=dot(d,d);o+=lamp[i].w*vec3(1.,.72,.34)*(.35+.65*max(dot(n,d/sqrt(l+.001)),0.))/(1.+l*3.2);}return o;}`;
/* Where the page puts its words the model goes back to being a drawing: blue paper, thin white lines. It changes over in printed dots. */
const DRAWN=`uniform vec4 zone;uniform vec2 aside;
float words0(){vec2 p=gl_FragCoord.xy;return max(max(smoothstep(zone.x,zone.y,p.y),1.-smoothstep(zone.z,zone.w,p.y)),1.-smoothstep(aside.x,aside.y,p.x));}
float dots(float b,float ink){if(b<=0.||b>=1.)return b;vec2 q=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy*6.2832/(ink*7.6);float v=.5+.25*(cos(q.x)+cos(q.y));return smoothstep(v-.1,v+.1,b*1.2-.1);}
float drawn(float ink){return dots(words0(),ink);}
float faint(float ink){vec2 p=gl_FragCoord.xy;return 1.-.5*clamp(max(max(p.y-zone.y,zone.z-p.y)/(ink*90.),(aside.x-p.x)/(ink*190.)),0.,1.);}
`; /* faint: the lines get lighter towards the words */
const FS_BODY=LIGHT+DRAWN+`uniform sampler2D grain,card;uniform float ink;uniform vec3 inkc;varying vec3 w,N;varying vec4 u,K,F;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){
  float m=floor(F.x+.5),kd=floor(F.w+.5),dz=floor(F.z*255.+.5);vec3 c=K.rgb;float a=K.a,A=F.y,own=0.;
#ifdef HULL
  OUT=mix(vec4(inkc,1.),vec4(.38*faint(ink)),drawn(ink));return;
#endif
  vec3 n=normalize(N);vec2 fw=fwidth(u.xy),q=mod(u.xy,100.);
  if(m>10.5&&m<11.5){vec4 s=texture2D(card,u.xy);if(s.a<.35)discard;c=s.rgb/s.a;own=1.-smoothstep(.2,.5,c.g);c*=K.rgb*1.06;a=0.;} /* a plant: its picture has its own ink */
  if(kd>3.5&&kd<4.5){ /* a film of paint, laid down behind the roller */
    float r=(hash(vec2(floor(q.x*26.),dz))-.5)*.05+sin(q.x*31.+F.z*40.)*.012;if(q.y>A*(u.w+.12)-.06+r)discard;a=0.;}
  vec2 d2=min(u.xy,u.zw-u.xy)/max(fw,vec2(1e-6));float d=min(d2.x,d2.y);vec2 px=u.zw/max(fw,vec2(1e-6));
  float line=(1.-smoothstep(ink-.55,ink+.55,d))*a*smoothstep(1.5,8.,min(px.x,px.y));
  vec3 ic=inkc;
  vec4 g=texture2D(grain,w.xz*.31+w.y*vec2(.17,.23));float glow=0.;
  if(m<.5){c*=.985+.03*g.r;}
  else if(m<1.5){ /* laminate: long streaks, a knot here and there */
    vec4 s=texture2D(grain,vec2(q.x*.21+F.z*7.,q.y*2.3+F.z*3.));vec4 s2=texture2D(grain,vec2(q.x*.9+F.z,q.y*7.));
    float v=(s.b-.5)*.62+(s2.b-.5)*.26;c*=1.+v*.62;c=mix(c,c*vec3(.55,.5,.46),smoothstep(.62,.82,s.b)*.45);ic=mix(inkc,c*.3,.45);line*=.92;}
  else if(m<2.5){vec4 s=texture2D(grain,(abs(n.x)>.5?w.zy:w.xy)*.55);c*=.95+.09*s.r;}                 /* stucco */
  else if(m<3.5){ /* roof tiles, row over row */
    float row=q.y/.34,i=floor(row),x=q.x/.46+mod(i,2.)*.5,j=floor(x),y=fract(row);vec2 fr=vec2(fwidth(q.x/.46),fwidth(row));float z=hash(vec2(i,j)+dz),fade=1.-smoothstep(.12,.42,fr.y);
    c*=mix(1.,.80+.27*z,fade);c*=mix(.94,.74+.33*smoothstep(0.,.5,y),fade);float l2=max(1.-smoothstep(ink*.8-.5,ink*.8+.6,min(y,1.-y)/fr.y),(1.-smoothstep(ink*.55-.5,ink*.55+.6,min(fract(x),1.-fract(x))/fr.x))*.75);line=max(line,l2*fade*.85);}
  else if(m<4.5){float x=q.x/.2,f1=fwidth(x);c*=.95+.1*hash(vec2(floor(x),dz));line=max(line,(1.-smoothstep(ink*.6-.5,ink*.6+.6,min(fract(x),1.-fract(x))/f1))*.7*(1.-smoothstep(.15,.4,f1)));} /* boards */
  else if(m<5.5){float s=fract((q.x*.9+q.y*.55)*.9);c=mix(c,vec3(.80,.93,.98),step(.55,s)*step(s,.78)*.75+step(.84,s)*step(s,.9)*.6);} /* glass */
  else if(m<6.5){c*=.97+.05*g.r+.02*(hash(vec2(dz,3.))-.5);float e2=(A*(u.w+.12)-.06-q.y);if(A<.999)c*=1.-.16*(1.-smoothstep(0.,.25,e2));} /* wall paint */
  else if(m<7.5){vec4 s=texture2D(grain,w.xz*.13);c*=.93+.12*s.r+.05*(g.r-.5);float e2=(A*(u.w+.12)-.06-q.y);if(A<.999)c*=1.-.2*(1.-smoothstep(0.,.3,e2));} /* the red coat */
  else if(m<8.5){ /* patio stone: worn and flaking, then one even coat */
    vec4 s=texture2D(grain,w.xz*.19+.3),s2=texture2D(grain,w.xz*.8);float bare=smoothstep(.50,.56,s.r*.75+s2.r*.25);vec3 old=mix(vec3(.40,.39,.37)+.16*(s2.r-.4),vec3(.70,.64,.52),bare);old=mix(old,vec3(.56,.27,.25),smoothstep(.62,.66,s.g*.6+s2.g*.4)*.6);
    c=mix(old,c*(.95+.09*g.r),smoothstep(0.,.6,A));ic=mix(inkc,c*.55,.35+.35*A);}
  else if(m<9.5){ /* the yard: scruffy soil, then raked */
    float e2=F.z;vec4 s=texture2D(grain,w.xz*.11),s2=texture2D(grain,w.xz*.9);float fr=A;float at=smoothstep(0.,.03,fr*1.1-(w.x-(-7.4))/14.8+.04*(s.r-.5));
    vec3 old=mix(vec3(.66,.57,.45),vec3(.50,.52,.33),smoothstep(.42,.62,s.r*.6+s2.r*.4)*.75);float rk=w.z*9.+sin(w.x*.9+s.r*3.)*2.6,f3=fwidth(rk);vec3 nw=c*(.95+.1*s2.r);nw*=1.-.125*(1.-smoothstep(.3,.7,abs(fract(rk)-.5)*2.))*(1.-smoothstep(.25,.6,f3));c=mix(old,nw,at);line*=.6;}
  else if(m<10.5){glow=A;c=mix(vec3(.85,.83,.75),c,A);}                                              /* lamp glass */
  else if(m<11.5){}
  else if(m<12.5){float s=fract((q.x*.5+q.y*.3)*.8);c=c+.06*step(.5,s)*step(s,.72);}                  /* screen */
  else if(m<14.5){vec4 s=texture2D(grain,w.xz*.9);c*=.94+.12*s.g;line*=.85;}                            /* concrete, asphalt */
  else if(m<15.5){vec4 s=texture2D(grain,w.xz*.17),s2=texture2D(grain,w.xz*.7+.4);c=mix(c*(.94+.14*s2.r),vec3(.50,.29,.29),smoothstep(.555,.60,s.g*.55+s2.r*.25+s.r*.2)*.85);c*=.93+.12*s.r;} /* the old patio */
  else line*=1.-.92*smoothstep(.014,.036,max(fw.x,fw.y)*ink/.75);                                     /* leaves: their ink thins out with the distance, or small plants turn into black blots */
  if(kd>4.5&&kd<5.5)c=mix(vec3(.957,.925,.863)*(.97+.05*g.r),c,smoothstep(0.,1.,A));                       /* colour arrives */
  /* light: warm from the left, soft where things meet */
  float nl=max(dot(n,L),0.),s0=nl>0.?sun(w,n):0.;vec3 r=room(w.xz+n.xz*.2);float side=1.-abs(n.y),shut=max(r.g-side*.42,0.)*1.2+r.r*(1.-smoothstep(0.,.9,w.y))*(.75-side*.45)*step(-.05,w.y);
  float ao=1.-.55*clamp(shut,0.,1.);ao*=1.-side*.2*exp(-max(w.y,0.)*5.);
  float lit=(.35+.16*n.y+.08*n.z+.78*nl*s0)*ao;
  vec3 tone=mix(vec3(.59,.555,.53),vec3(1.05,1.015,.965),clamp(lit,0.,1.06));
  tone*=mix(vec3(.50,.55,.72),vec3(1.),day);
  vec3 o=c*tone;o+=c*lamps(w,n);o=mix(o,c*1.12,glow*.95);
  o=mix(o,ic*mix(.8,1.,day),line*.93);
  float b=drawn(ink);OUT=mix(vec4(o,1.),vec4(max(line,own)*.3*faint(ink)),b);}`;
/* the paper: the page's own blue, with the plan on it, dissolving into the page further out */
const VS_PAPER=`attribute vec2 p;uniform mat4 VP;varying vec3 w;void main(){w=vec3(p.x,${PAPER.toFixed(2)},p.y);gl_Position=VP*vec4(w,1.);}`;
const FS_PAPER=LIGHT+DRAWN+`uniform float ink,solid;varying vec3 w;
float grid(vec2 q,float g,float wd){vec2 s=q/g,f=fwidth(s),d=min(fract(s),1.-fract(s))/max(f,vec2(1e-5));vec2 l=(1.-smoothstep(wd-.5,wd+.6,d))*(1.-smoothstep(.12,.45,f));return max(l.x,l.y);}
void main(){vec3 n=vec3(0.,1.,0.);float s=sun(w,n);vec3 r=room(w.xz);float d=length((w.xz-vec2(0.,1.))/vec2(1.,1.15)),a=(1.-smoothstep(15.,30.,d))*solid;
  vec3 c=vec3(.0863,.3137,.6314);float l=max(grid(w.xz,.5,ink*.35)*.13,grid(w.xz,2.5,ink*.5)*.30);
  /* under the words the paper is plain: what is only a drawing casts no shadow, and there is no dusk */
  float wd=words0();c=mix(c,vec3(1.),l*(1.-smoothstep(9.,24.,d)));float sh=((1.-s)*.42+(r.r*.25+r.b*.45))*(1.-wd);c*=mix(vec3(1.),vec3(.40,.46,.55),clamp(sh,0.,1.));c*=mix(vec3(.62,.66,.78),vec3(1.),max(day,wd));c+=lamps(w,n)*.18*(1.-wd);
  OUT=vec4(c*a,a);}`;
/* white plan lines and lettering lying on the paper */
const VS_LINE=`attribute vec3 p;attribute vec4 e;attribute vec4 t;uniform mat4 VP;uniform float draw;varying vec4 u;varying vec4 v;void main(){u=e;v=t;gl_Position=VP*vec4(p,1.);gl_Position.z-=.00006*gl_Position.w;}`;
const FS_LINE=DRAWN+`uniform sampler2D words;uniform float draw,ink,fade;varying vec4 u,v;
void main(){float a;if(v.w>.5){a=texture2D(words,u.xy).a*smoothstep(v.x,v.x+.12,draw);}
  else{if(u.x>(draw-v.x)/v.y*u.z)discard;float f=fwidth(u.y),h=max(v.z*.5/f,ink*.62);a=1.-smoothstep(h-.5,h+.6,abs(u.y)/f);}
  a*=fade*(1.-.68*words0())*faint(ink);if(a<.004)discard;OUT=vec4(a);}`;
/* soft marks where things stand, seen from above: r low things, g walls */
const VS_NEAR=`attribute vec2 p;attribute vec4 b;attribute vec4 i;uniform vec4 Q[8],D[6];varying vec2 q;varying vec2 z;varying vec3 o;
float one(vec4 v,float i){return i<.5?v.x:i<1.5?v.y:i<2.5?v.z:v.w;}
void main(){vec2 r=b.zw+.9;q=p*r;z=b.zw;float w=floor(i.x/4.+.01),up=1.;if(i.x>.5)up=1.-clamp(one(D[int(w)],i.x-w*4.)/${(WH-.1).toFixed(2)},0.,1.);float s=floor(i.y/4.+.01);up*=clamp(one(Q[int(s)],i.y-s*4.),0.,1.);
  o=i.z>1.5?vec3(0.,0.,up):i.z>.5?vec3(.35*up,up,0.):vec3(up,0.,0.);gl_Position=vec4((b.xy+q)/vec2(26.,40.)*2.+vec2(0.,-.1),0.,1.);}`;
const FS_NEAR=`varying vec2 q,z;varying vec3 o;void main(){vec2 d=max(abs(q)-z,0.);float l=length(d);OUT=vec4(o*exp(-l*l*14.-l*1.6)*.8,1.);}`;
/* his photo: a white frame with an ink edge, the before and the after with the edge between them passing over */
const VS_PHOTO=`attribute vec3 p;attribute vec3 c;uniform mat4 VP;uniform vec4 at0,size0;varying vec3 q;varying vec3 nn;void main(){q=p;nn=c;vec3 w=at0.xyz+vec3(p.x*size0.x,p.y*size0.y,p.z*size0.z);gl_Position=VP*vec4(w,1.);}`;
const FS_PHOTO=DRAWN+`uniform sampler2D A,B;uniform vec4 size0,ra,rb,has;uniform vec4 wipe;uniform float ink,sharp,show;uniform vec3 inkc;varying vec3 q,nn;
void main(){float gone=max(has.w>0.?drawn(ink)*has.w:0.,dots(1.-show,ink));if(gone>.98)discard;vec2 s=size0.xy,u=(q.xy+1.)*.5;if(nn.z<.5){float d=nn.y>.5?1.:nn.x<-.5?.86:.7;OUT=vec4(vec3(.93,.90,.84)*d,1.)*(1.-gone);return;}
  vec2 m=vec2(u.x,1.-u.y)*s*2.,f=fwidth(m),d=min(m,s*2.-m);float e=min(d.x/f.x,d.y/f.y),b=size0.w;
  vec2 t=(m-b)/(s*2.-2.*b),e2=min(d-b,vec2(9.))/f;float in0=min(e2.x,e2.y);
  vec3 c=vec3(.995,.99,.975);
  if(in0>-1.){vec2 ta=ra.xy+t*ra.zw,tb=rb.xy+t*rb.zw;vec3 blank=vec3(.86,.83,.77);
    vec3 a0=mix(blank,texture2D(A,ta,sharp).rgb,has.x),b0=mix(blank,texture2D(B,tb,sharp).rgb,has.y);
    vec2 ia=step(vec2(0.),ta)*step(ta,vec2(1.)),ib=step(vec2(0.),tb)*step(tb,vec2(1.));a0=mix(c,a0,ia.x*ia.y);b0=mix(c,b0,ib.x*ib.y);
    float k=smoothstep(-.6,.6,(wipe.x*(1.+2.*wipe.y)-wipe.y-t.x)/max(fwidth(t.x),1e-5));vec3 p=mix(a0,b0,k);
    float g=abs(wipe.x*(1.+2.*wipe.y)-wipe.y-t.x)*(s.x*2.-2.*b)/f.x;float on=step(.001,wipe.x)*step(wipe.x,.999);p=mix(p,inkc,on*(1.-smoothstep(ink*3.-.5,ink*3.+.6,g)));p=mix(p,vec3(1.),on*(1.-smoothstep(ink*1.6-.5,ink*1.6+.6,g)));
    c=mix(c,p,smoothstep(-.5,.5,in0));}
  c=mix(c,inkc,(1.-smoothstep(ink*1.15-.5,ink*1.15+.6,e)));c=mix(c,inkc,(1.-smoothstep(ink*.3,ink*.3+.9,abs(in0)))*.55);
  OUT=vec4(c,1.)*(1.-gone);}`;
/* ---------- the maker: boxes, posts and flat shapes, all written into one list of corners ---------- */
/* 60 bytes a corner: place, pivot, place on the face with the face's size (the ink edges come from these), then bytes for
   normal, colour and ink, group/wall/material/move, start/length/progress/dice, and the way the outline grows. */
function maker(){
  const STR=60;let room=70000,ab=new ArrayBuffer(room*STR),F=new Float32Array(ab),U=new Uint8Array(ab),S=new Int8Array(ab),n=0;
  const lists={solid:[],detail:[],leaf:[]},near=[],lines=[],lanes={};
  const pen={col:[246,238,223],ink:255,mat:0,move:0,grp:0,wall:0,from:0,len:255,prog:0,dice:0,to:'solid',c:null,X:null};
  const more=()=>{room=Math.round(room*1.5);const b=new ArrayBuffer(room*STR);new Uint8Array(b).set(U);ab=b;F=new Float32Array(ab);U=new Uint8Array(ab);S=new Int8Array(ab)};
  /* run f with some of the pen's settings changed */
  const use=(o,f)=>{const old=Object.assign({},pen);Object.assign(pen,o);const r=f();Object.assign(pen,old);return r};
  const at=(x,y,z,ry,f,rx=0,rz=0,s=1)=>{const m=place(x,y,z,ry,rx,rz,s);use({X:pen.X?join(pen.X,m):m},f)};
  const pivot=q=>pen.X?move(pen.X,...q):q;
  function v(p,uv,nx,hx){
    if(n>=room)more();const f=n*STR/4,b=n*STR,X=pen.X;let x=p[0],y=p[1],z=p[2],a=nx[0],e=nx[1],d=nx[2],h=hx[0],i=hx[1],j=hx[2];
    if(X){const q=move(X,x,y,z);x=q[0];y=q[1];z=q[2];const s=1/Math.hypot(X[0],X[4],X[8]),r=(A,B,C)=>[(X[0]*A+X[1]*B+X[2]*C)*s,(X[4]*A+X[5]*B+X[6]*C)*s,(X[8]*A+X[9]*B+X[10]*C)*s],N=r(a,e,d),H=r(h,i,j);a=N[0];e=N[1];d=N[2];h=H[0];i=H[1];j=H[2]}
    const c=pen.c,rel=c&&(pen.move===2||pen.move===3||pen.move===6);F[f]=rel?x-c[0]:x;F[f+1]=rel?y-c[1]:y;F[f+2]=rel?z-c[2]:z;F[f+3]=c?c[0]:0;F[f+4]=c?c[1]:0;F[f+5]=c?c[2]:0;F[f+6]=uv[0];F[f+7]=uv[1];F[f+8]=uv[2];F[f+9]=uv[3];
    S[b+40]=a*127;S[b+41]=e*127;S[b+42]=d*127;U[b+44]=pen.col[0];U[b+45]=pen.col[1];U[b+46]=pen.col[2];U[b+47]=pen.ink;U[b+48]=pen.grp;U[b+49]=pen.wall;U[b+50]=pen.mat;U[b+51]=pen.move;
    U[b+52]=Math.round(cl(pen.from,0,255));U[b+53]=Math.round(cl(pen.len,1,255));U[b+54]=pen.prog;U[b+55]=pen.dice;S[b+56]=h*100;S[b+57]=i*100;S[b+58]=j*100;return n++}
  /* four corners, counted the way a clock doesn't go, starting bottom left. no: edges without ink, 1 left 2 right 4 bottom 8 top */
  function quad(a,b,c,d,nx,w,h,no=0,H=[nx,nx,nx,nx],u0=0,v0=0){
    const L=no&1?100:0,B=no&4?100:0,wd=L+w+(no&2?100:0),ht=B+h+(no&8?100:0),l=lists[pen.to],i=n;
    v(a,[L,B,wd,ht],nx,H[0]);v(b,[L+w,B,wd,ht],nx,H[1]);v(c,[L+w,B+h,wd,ht],nx,H[2]);v(d,[L,B+h,wd,ht],nx,H[3]);l.push(i,i+1,i+2,i,i+2,i+3)}
  /* sides: which faces to make, f front b back r right l left t top u under */
  function box(x0,y0,z0,x1,y1,z1,sides='fbrlt',no={}){
    const w=x1-x0,h=y1-y0,d=z1-z0,C=(x,y,z)=>[x?1:-1,y?1:-1,z?1:-1];
    for(const s of sides){const q=no[s]||0;
      if(s==='f')quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],w,h,q,[C(0,0,1),C(1,0,1),C(1,1,1),C(0,1,1)]);
      else if(s==='b')quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],w,h,q,[C(1,0,0),C(0,0,0),C(0,1,0),C(1,1,0)]);
      else if(s==='r')quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],d,h,q,[C(1,0,1),C(1,0,0),C(1,1,0),C(1,1,1)]);
      else if(s==='l')quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],d,h,q,[C(0,0,0),C(0,0,1),C(0,1,1),C(0,1,0)]);
      else if(s==='t')quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],w,d,q,[C(0,1,1),C(1,1,1),C(1,1,0),C(0,1,0)]);
      else quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],w,d,q,[C(0,0,0),C(1,0,0),C(1,0,1),C(0,0,1)])}}
  /* a round post, or a cone, standing on y0 */
  function post(x,z,y0,y1,r0,r1=r0,k=14,cap=1){
    for(let i=0;i<k;i++){const a=i/k*TAU,b=(i+1)/k*TAU,p=(t,r,y)=>[x+Math.cos(t)*r,y,z+Math.sin(t)*r],N=t=>[Math.cos(t),0,Math.sin(t)],m=N((a+b)/2),w=2*Math.sin(Math.PI/k)*Math.max(r0,r1),l=lists[pen.to],j=n,uv=(s,y)=>[100+s*w,y*(y1-y0),200+w,y1-y0];
      v(p(b,r0,y0),uv(0,0),N(b),N(b));v(p(a,r0,y0),uv(1,0),N(a),N(a));v(p(a,r1,y1),uv(1,1),N(a),N(a));v(p(b,r1,y1),uv(0,1),N(b),N(b));l.push(j,j+1,j+2,j,j+2,j+3);
      if(cap&&r1>.002){const t=n,h=r1*Math.cos(Math.PI/k);v(p(b,r1,y1),[50,0,100,100],[0,1,0],N(b));v(p(a,r1,y1),[50,0,100,100],[0,1,0],N(a));v([x,y1,z],[50,h,100,100],[0,1,0],[0,1,0]);l.push(t,t+1,t+2)}}}
  /* something round with a belly, from its outline [height, radius] upwards: only its silhouette gets ink, and the rings asked for */
  function turned(x,z,o,k=14,rings=[]){
    const l=lists[pen.to],S=[];for(let j=1;j<o.length;j++){const h=o[j][0]-o[j-1][0],d=o[j-1][1]-o[j][1],s=Math.hypot(h,d)||1;S.push([h/s,d/s,s])}
    /* where two bands meet they share one direction, or the outline would tear there */
    const way=j=>{const a=S[Math.max(0,j-1)],b=S[Math.min(S.length-1,j)],u=a[0]+b[0],w=a[1]+b[1],m=Math.hypot(u,w)||1;return[u/m,w/m]};
    for(let j=1;j<o.length;j++){const[y0,r0]=o[j-1],[y1,r1]=o[j],s=S[j-1][2],B=rings.includes(j-1)?0:100,T=rings.includes(j)?0:100,ht=B+s+T,g0=way(j-1),g1=way(j);
      for(let i=0;i<k;i++){const a=i/k*TAU,b=(i+1)/k*TAU,c=(t,r,y,g,f)=>{const N=[Math.cos(t)*g[0],g[1],Math.sin(t)*g[0]];v([x+Math.cos(t)*r,y,z+Math.sin(t)*r],[150,f,300,ht],N,N)},n0=n;c(b,r0,y0,g0,B);c(a,r0,y0,g0,B);c(a,r1,y1,g1,B+s);c(b,r1,y1,g1,B+s);l.push(n0,n0+1,n0+2,n0,n0+2,n0+3)}}}
  /* any flat shape without dents, corners against the clock when seen from the front */
  function flat(ps,nx,two){
    const c=ps.reduce((a,q)=>[a[0]+q[0]/ps.length,a[1]+q[1]/ps.length,a[2]+q[2]/ps.length],[0,0,0]),l=lists[pen.to];
    ps.forEach((a,i)=>{const b=ps[(i+1)%ps.length],e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],m=Math.hypot(...e)||1,r=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],t=(r[0]*e[0]+r[1]*e[1]+r[2]*e[2])/m,d=Math.sqrt(Math.max(0,r[0]*r[0]+r[1]*r[1]+r[2]*r[2]-t*t)),j=n;
      v(a,[50,0,100,100],nx,nx);v(b,[50,0,100,100],nx,nx);v(c,[50,d,100,100],nx,nx);l.push(j,j+1,j+2);if(two)l.push(j,j+2,j+1)})}
  /* a mark on the soft shadow map. tall: 0 low things, 1 walls, 2 a base plate, which only darkens the paper */
  const stand=(x0,z0,x1,z1,tall=0,wall=pen.wall,prog=pen.prog)=>{const X=pen.X;let q=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];if(X)q=q.map(p=>{const m=move(X,p[0],0,p[1]);return[m[0],m[2]]});const a=Math.min(...q.map(p=>p[0])),b=Math.max(...q.map(p=>p[0])),c=Math.min(...q.map(p=>p[1])),d=Math.max(...q.map(p=>p[1]));near.push([(a+b)/2,(c+d)/2,(b-a)/2,(d-c)/2,wall,prog,tall])};
  /* a white line on the paper, drawn from its first point on, from moment t0 and taking t1 */
  const line=(ps,t0=0,t1=.3,wd=.022)=>{let s=0;const L=ps.reduce((a,q,i)=>i?a+Math.hypot(q[0]-ps[i-1][0],q[1]-ps[i-1][1]):0,0);for(let i=1;i<ps.length;i++){const[a,b]=ps[i-1],[c,d]=ps[i],l=Math.hypot(c-a,d-b)||1e-4,ux=(c-a)/l,uz=(d-b)/l,g=.07,e=i<ps.length-1?.004:.0;lines.push({q:[[a-uz*g,b+ux*g],[a+uz*g,b-ux*g],[c+ux*e+uz*g,d+uz*e-ux*g],[c+ux*e-uz*g,d+uz*e+ux*g]],u:[s,s,s+l,s+l],g,L,t0,t1,wd});s+=l}};
  return{pen,use,at,pivot,v,quad,box,post,turned,flat,stand,line,lists,near,lines,lanes,get n(){return n},bytes:()=>new Uint8Array(ab,0,n*STR),STR};
}
/* ---------- the house ---------- */
/* what each progress number stands for; the script fills them in once per frame (QV) and the corners read them */
const Q={one:0,living:1,trimA:2,sofa:3,tv:4,tiles:5,hall:6,hallTrim:7,bed1:8,fan:9,bedA:10,bed2:11,trimB:12,bed3:13,trimC:14,coat:15,stamp:16,yard:17,bush:18,porch:20,slab:21,garden:23,cook:24,patio:25,bedB:26,bedC:27,back:28,glow:29,sign:30,curb:31};
/* walls that can sink out of the way, by name */
const WL=['','SL','SM','SR','W1','W2','E1','E2','E3','NK','NB','N3','LK','LH','KH','KB','H1','H2','B3','HB','P12','P23','porch','ground'],wl=Object.fromEntries(WL.map((k,i)=>[k,i]));
const GR={roof:1,armA:2,armB:3,tv:4,fan:5,blades:6,roller:7,rake:8,truck:9,junk:10};
const CR=hex(D0.board.lit),CR2=hex('#f0e8d8'),OUTS=D0.outside,TIM=hex(OUTS.timber),STU=hex('#f3d6a4'),ROOF=hex(OUTS.roof).map((v,i)=>mix(v,hex(OUTS.roof_light)[i],.35)),PANEL=hex(OUTS.panel),SILL=hex(OUTS.sill),GLASS=hex('#9fd0e8'),PALE=hex('#d3dcd8');
const LANE=.62;
/* where each photo hangs: middle of the frame x y z, and the room it may take, across and up. A room with more than one photo may give each its own place */
const HANG={porch:[2.06,1.52,5.16,1.96,1.6],living:[-4.72,1.49,.275,3.3,2.32],tv:[-4.55,1.62,.275,1.95,1.95],kitchen:[-4.1,2.23,-4.885,1.86,1.4],hall:[-.25,1.56,-3.225,1.52,2.08],bed1:[[3.8,1.88,1.675,2.6,1.82],[3.8,1.74,1.675,2.32,1.64]],bed2:[3.82,1.72,-1.725,2.9,2.1],bed3:[3.76,1.6,-4.885,2.4,2.58],patio:[3.75,1.74,-9.72,4.1,3.08],stamped:[-3.85,1.74,-9.72,4.1,3.08],yard:[-1.6,2.34,-15.6,4.3,3.2],trash:[-1.5,2.02,10.6,2.4,3]};

function buildHouse(m,low){
  const{pen,use,at,quad,box,post,flat,stand,line}=m,R=rng(5),any=a=>a[R()*a.length|0],col=(c,f)=>use({col:Array.isArray(c)?c:hex(c)},f),pin=(x,y,z)=>m.pivot([x,y,z]);
  /* a triangle that may have ink on its first two sides */
  const tri=(a,b,c,ab=1,bc=1)=>{const s=(p,q)=>[q[0]-p[0],q[1]-p[1],q[2]-p[2]],x=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],l=p=>Math.hypot(...p)||1e-6,n=x(s(a,b),s(a,c)),A=l(n),N=n.map(t=>t/A),up=N[1]<-.05?N.map(t=>-t):N,h1=ab?A/l(s(a,b)):50,h2=bc?A/l(s(b,c)):50;corner([a,ab?0:50,h2],[b,ab?0:50,bc?0:50],[c,h1,bc?0:50],up)};
  function corner(a,b,c,N){const l=m.lists[pen.to],q=[a,b,c].map(t=>m.v(t[0],[t[1],t[2],100,100],N,N));l.push(q[0],q[1],q[2])}

  /* ---- walls ---- */
  const holes={};
  /* runs along x at z, or along z at x. o: openings [from, to, sill, head, kind]. out: which face is outside, f b or none */
  function wall(name,dir,a0,a1,c,th,o=[],out='',ends=''){
    holes[name]={dir,a0,a1,c,th,o};const L=a1-a0,go=f=>dir==='x'?at(a0,0,c,0,f):at(c,0,a0,-Math.PI/2,f);
    use({wall:wl[name],col:CR,mat:0},()=>go(()=>{
      const h=th/2,H=WH,q=o.map(k=>[k[0]-a0,k[1]-a0,k[2],k[3]]),X=[0,L,...q.flatMap(k=>[k[0],k[1]])].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-4),Yy=[0,H,...q.flatMap(k=>[k[2],k[3]])].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-4),open=(x,y)=>x<0||x>L?false:q.some(k=>x>k[0]&&x<k[1]&&y>k[2]&&y<k[3]);
      const face=side=>{const outer=out===side;use(outer?{col:STU,mat:2}:{},()=>{for(let i=0;i<X.length-1;i++)for(let j=0;j<Yy.length-1;j++){const x0=X[i],x1=X[i+1],y0=Yy[j],y1=Yy[j+1],mx=(x0+x1)/2,my=(y0+y1)/2;if(open(mx,my))continue;
        const l=i===0?ends.includes('0'):!open(X[i-1]/2+x0/2,my),r=i===X.length-2?ends.includes('1'):!open(X[i+2]/2+x1/2,my),b=j===0?false:!open(mx,Yy[j-1]/2+y0/2),t=j===Yy.length-2?false:!open(mx,Yy[j+2]/2+y1/2),F=(l?1:0)|(r?2:0)|(b?4:0)|(t?8:0),B=(r?1:0)|(l?2:0)|(b?4:0)|(t?8:0),z=side==='f'?h:-h,sx=x=>x<=0?-1:x>=L?1:0,sy=y=>y>=H?1:y<=0?-1:0,Z=side==='f'?1:-1;
        if(side==='f')quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[0,0,1],x1-x0,y1-y0,F,[[sx(x0),sy(y0),Z],[sx(x1),sy(y0),Z],[sx(x1),sy(y1),Z],[sx(x0),sy(y1),Z]]);
        else quad([x1,y0,z],[x0,y0,z],[x0,y1,z],[x1,y1,z],[0,0,-1],x1-x0,y1-y0,B,[[sx(x1),sy(y0),Z],[sx(x0),sy(y0),Z],[sx(x0),sy(y1),Z],[sx(x1),sy(y1),Z]])}})};
      face('f');face('b');
      quad([0,H,h],[L,H,h],[L,H,-h],[0,H,-h],[0,1,0],L,th,(ends.includes('0')?1:0)|(ends.includes('1')?2:0),[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]);
      box(0,0,-h,0,H,h,'l');box(L,0,-h,L,H,h,'r');
      q.forEach(k=>{quad([k[0],k[2],h],[k[0],k[2],-h],[k[0],k[3],-h],[k[0],k[3],h],[1,0,0],th,k[3]-k[2]);quad([k[1],k[2],-h],[k[1],k[2],h],[k[1],k[3],h],[k[1],k[3],-h],[-1,0,0],th,k[3]-k[2]);if(k[2]>0)quad([k[0],k[2],h],[k[1],k[2],h],[k[1],k[2],-h],[k[0],k[2],-h],[0,1,0],k[1]-k[0],th);quad([k[0],k[3],-h],[k[1],k[3],-h],[k[1],k[3],h],[k[0],k[3],h],[0,-1,0],k[1]-k[0],th)});
      stand(0,-h,L,h,1);
      o.forEach(k=>{const a=k[0]-a0,b=k[1]-a0;if(k[4]==='win')win(a,b,k[2],k[3],h,out);if(k[4]==='door')doorIn(a,b,k[3],h,k[5]||{});if(k[4]==='arch')casing(a,b,k[3],h,CR2,'fb')});
    }))}
  const casing=(a,b,y,h,c,sides,o={})=>use({col:c,...o},()=>{for(const s of sides){const z0=s==='f'?h:-h-.022,z1=s==='f'?h+.022:-h;box(a-.08,0,z0,a,y+.08,z1);box(b,0,z0,b+.08,y+.08,z1);box(a,y,z0,b,y+.08,z1)}});
  function win(a,b,y0,y1,h,out){const o=out==='f'?1:-1,fr=.07;
    for(const s of[1,-1]){const outer=s===o&&out,c=outer?TIM:CR2,z=s*h,d=s*.03,[p,q]=d>0?[z,z+d]:[z+d,z];
      use({col:c},()=>{box(a-fr,y0-fr,p,a,y1+fr,q);box(b,y0-fr,p,b+fr,y1+fr,q);box(a,y1,p,b,y1+fr,q);if(outer)use({col:SILL},()=>box(a-.16,y0-.13,Math.min(z,z+s*.1),b+.16,y0-.02,Math.max(z,z+s*.1)));else box(a-.1,y0-.06,Math.min(z,z+s*.06),b+.1,y0,Math.max(z,z+s*.06))});}
    /* timber and blue sky from outside, plain board and pale glass from inside: nothing in a room has colour but his work */
    for(const s of[1,-1]){const outer=s===o&&out,k=b-a>1.7?3:2,[p,q,F]=s>0?[0,.035,'f']:[-.035,0,'b'],no=s>0?{r:2,l:1}:{r:1,l:2};
      use({col:outer?TIM:CR2},()=>{for(let i=1;i<k;i++){const x=mix(a,b,i/k);box(x-.025,y0,p,x+.025,y1,q,F+'rl',no)}box(a,(y0+y1)/2-.02,p,b,(y0+y1)/2+.02,q,F+'t')});
      use({col:outer?GLASS:PALE,mat:5,ink:0,to:'detail'},()=>s>0?quad([a,y0,.012],[b,y0,.012],[b,y1,.012],[a,y1,.012],[0,0,1],b-a,y1-y0):quad([b,y0,-.012],[a,y0,-.012],[a,y1,-.012],[b,y1,-.012],[0,0,-1],b-a,y1-y0))}}
  /* a panel door in its casing. o: colour, and the progress it takes colour with */
  function doorIn(a,b,y,h,o){const c=o.col||CR2,mv=o.prog?{move:5,prog:o.prog,from:o.from||0,len:o.len||80}:{};casing(a,b,y,h,o.trim||c,'fb',mv);
    use({col:c,...mv},()=>{box(a+.01,.01,-.025,b-.01,y-.01,.025);if(!o.plain)for(const s of[1,-1]){const w=b-a-.3,z=s*.025,[p,q]=s>0?[z,z+.014]:[z-.014,z],cw=(w-.1)/2;for(const x of[a+.15,a+.15+cw+.1])for(const[u,v]of[[.2,.86],[1.0,1.62],[1.74,y-.17]])box(x,u,p,x+cw,v,q,s>0?'frltu':'brltu')}});
    use({col:o.knob||[150,140,122],ink:200,to:'detail',...mv},()=>{for(const s of[1,-1]){const x=o.left?a+.08:b-.08;at(x,1.0,s*.02,0,()=>{post(0,0,0,.012,.034,.034,12);post(0,0,.012,.05,.012,.012,8,0);post(0,0,.045,.08,.026,.03,12)},s*Math.PI/2)}})}

  const DW={col:hex('#f4f1e9')};
  wall('SL','x',-7.1,-1.15,5,.2,[[-5.35,-2.75,.95,2.2,'win']],'f','1');
  wall('SM','x',-1.15,.65,5,.2,[[-.72,.22,0,2.15,'']],'f','01');
  wall('SR','x',.65,7.1,5,.2,[[4.5,6.2,.95,2.2,'win']],'f','0');
  wall('NK','x',-7.1,-1.15,-5,.2,[[-2.86,-1.7,1.2,2.3,'win']],'b','1');
  wall('NB','x',-1.15,.65,-5,.2,[[-.55,.05,1.55,2.25,'win']],'b','01');
  wall('N3','x',.65,7.1,-5,.2,[[1.15,2.05,0,2.1,'door',{plain:0}],[5.45,6.55,.95,2.2,'win']],'b','0');
  wall('W1','z',.2,4.9,-7,.2,[[1.5,3.5,.95,2.2,'win']],'f','0');wall('W2','z',-4.9,.2,-7,.2,[[-2.9,-1.3,1.0,2.2,'win']],'f','1');
  wall('E1','z',1.6,4.9,7,.2,[[2.5,4.0,.95,2.2,'win']],'b','0');wall('E2','z',-1.8,1.6,7,.2,[[-.8,.7,.95,2.2,'win']],'b','01');wall('E3','z',-4.9,-1.8,7,.2,[[-4.1,-2.7,.95,2.2,'win']],'b','1');
  wall('LK','x',-6.9,-1.21,.2,.12);
  wall('LH','z',.2,4.9,-1.15,.12,[[1.7,4.1,0,2.4,'arch']],'','0');wall('KH','z',-3.3,.2,-1.15,.12,[[-1.95,-1.1,0,2.1,'door',{...DW,left:1}]],'','01');wall('KB','z',-4.9,-3.3,-1.15,.12,[],'','1');
  wall('H1','z',1.6,4.9,.65,.12,[[2.2,3.05,0,2.1,'door',DW]],'','0');wall('H2','z',-1.8,1.6,.65,.12,[[-.75,.1,0,2.1,'door',{...DW}]],'','01');wall('B3','z',-4.9,-1.8,.65,.12,[[-2.95,-2.1,0,2.1,'door',DW]],'','1');
  wall('HB','x',-1.09,.59,-3.3,.12);
  wall('P12','x',.71,6.9,1.6,.12);
  const GW=stopData('bed2').then,WD={col:hex(GW.door),trim:hex(GW.trim),prog:Q.trimB,from:150,len:90,knob:[176,150,84],plain:1};
  wall('P23','x',.71,6.9,-1.8,.12,[[1.25,2.1,0,2.1,'door',WD],[5.55,6.4,0,2.1,'door',{...WD,from:165}]]);

  /* ---- the board it stands on ---- */
  use({col:CR2,prog:Q.slab},()=>{pen.c=pin(0,PAPER,0);use({move:3},()=>{box(-7.24,PAPER,-5.24,7.24,0,5.24);use({col:hex('#e9dcc3')},()=>box(-7.4,PAPER,5.24,7.4,-.03,7.3))});pen.c=null;stand(-7.24,-5.24,7.24,7.3,2,0,Q.slab)});

  /* ---- floors: planks, each with its own moment ---- */
  function planks(x0,z0,x1,z1,along,wd,ln,F,prog,bright,calm){
    /* his colours, each pulled a little towards the middle so the floor reads as one floor */
    const raw=F.planks.map(hex),mid=[0,1,2].map(i=>raw.reduce((a,c)=>a+c[i],0)/raw.length),cols=raw.map(c=>c.map((v,i)=>mix(v,mid[i],calm))),W=x1-x0,D=z1-z0,rows=Math.round((along==='x'?D:W)/wd),w=(along==='x'?D:W)/rows,L=along==='x'?W:D;
    use({mat:1,move:1,prog,to:'detail'},()=>{for(let i=0;i<rows;i++){let s=-R()*ln*.8-.1,k=0;const list=[];while(s<L){const e=s+ln*(.86+R()*.28);list.push([Math.max(0,s),Math.min(L,e)]);s=e}
      list.forEach(([a,b],j)=>{if(b-a<.04)return;pen.from=(i+(j+.0)/list.length)/(rows+2.2)*255;pen.len=2.2/(rows+2.2)*255;pen.dice=R()*255;{const k=bright*(.97+R()*.08);pen.col=any(cols).map(v=>cl(v*k,0,255))}
        if(along==='x'){pen.c=[1.5,.28,0];const z=z0+i*w;box(x0+a,0,z,x0+b,.022,z+w,'ft')}
        else{pen.c=[0,.24,1.5];const x=x0+i*w;/* turned, so the grain runs along the plank */quad([x+w,.022,z1-a],[x+w,.022,z1-b],[x,.022,z1-b],[x,.022,z1-a],[0,1,0],b-a,w);quad([x,0,z1-a],[x+w,0,z1-a],[x+w,.022,z1-a],[x,.022,z1-a],[0,0,1],w,.022)}})}});pen.c=null}
  planks(-6.9,.26,-1.21,4.9,'x',.21,1.3,stopData('living').floor,Q.living,1.16,.35);
  planks(.71,-4.9,6.9,-1.86,'z',.17,1.25,stopData('bed3').floor,Q.bed3,.98,.3);
  /* white boards along the foot of the walls, slid in from the side. runs: [dir, from, to, at, which way it faces, holes] */
  function skirting(c,prog,runs,t0,t1){use({col:c,prog,to:'detail',move:1},()=>runs.forEach(([d,a,b,at0,s,o=[],wn],i)=>{const cut=[a,...o.flat(),b];pen.wall=wl[wn]||0;for(let k=0;k<cut.length;k+=2){const p=cut[k],q=cut[k+1];if(q-p<.03)continue;pen.from=t0+(t1-t0)*(i+k*.2)/runs.length;pen.len=(t1-t0)/runs.length*1.5;const e=[Math.min(at0,at0+s*.03),Math.max(at0,at0+s*.03)];if(d==='x'){pen.c=[2.6*(i%2?1:-1),0,s*.3];box(p,.0,e[0],q,.15,e[1],'fbrlt')}else{pen.c=[s*.3,0,2.4];box(e[0],.0,p,e[1],.15,q,'fbrlt')}}}));pen.c=null}
  const LT=hex(stopData('living').trim);
  skirting(LT,Q.trimA,[['x',-6.9,-1.21,.26,1,[],'LK'],['z',.29,4.9,-6.9,1,[],'W1'],['z',.29,4.9,-1.21,-1,[[1.62,4.18]],'LH']],0,230);
  skirting(hex(stopData('bed3').trim),Q.trimC,[['x',.71,6.9,-4.9,1,[[1.07,2.13]],'N3'],['z',-4.87,-1.86,.71,1,[[-3.03,-2.02]],'B3'],['z',-4.87,-1.86,6.9,-1,[],'E3']],0,230);
  skirting(hex(GW.trim),Q.trimB,[['x',.71,6.9,-1.74,1,[[1.17,2.18],[5.47,6.48]],'P23'],['z',-1.71,1.54,.71,1,[[-.83,.18]],'H2'],['z',-1.71,1.54,6.9,-1,[],'E2']],10,235);
  skirting(hex(stopData('hall').then.trim),Q.hallTrim,[['z',-3.21,.2,-1.09,1,[[-2.03,-1.02]],'KH'],['z',-3.21,-1.8,.59,-1,[[-3.03,-2.02]],'B3'],['z',-1.8,1.6,.59,-1,[[-.83,.18]],'H2'],['x',-1.06,.56,-3.24,1,[],'HB'],['z',.2,1.62,-1.09,1,[],'LH']],0,230);
  skirting(hex(stopData('bed1').then.trim),Q.bedA,[['x',.71,6.9,1.66,1,[],'P12'],['z',1.69,4.9,.71,1,[[2.12,3.13]],'H1'],['z',1.69,4.9,6.9,-1,[],'E1']],0,120);

  /* ---- paint: one lane after another, down, then up. The roller follows the same list. sides: walls at the edge of the picture, [wall, from, to], done alongside ---- */
  function paint(id,colr,runs,sides=[]){
    const list=[];
    const lay=(rs,t0,t1,roll)=>{let N=0,i=0;rs.forEach(r=>{r.n=Math.max(1,Math.round((r.b-r.a)/LANE));N+=r.n});rs.forEach(r=>{const w=(r.b-r.a)/r.n,y0=r.y0,y1=r.y1;pen.wall=wl[r.wall]||0;
      for(let k=0;k<r.n;k++,i++){const j=r.back?r.n-1-k:k,a=r.a+j*w,b=a+w,up=i%2===0,f=Math.round((t0+(t1-t0)*i/N)*252),l=Math.max(2,Math.round(255*(t1-t0)/N));pen.from=f;pen.len=l;pen.dice=(i*53)%255;
        /* cut the lane where there are doors and windows */
        const xs=[a,b,...r.holes.flatMap(h=>[h[0],h[1]]).filter(x=>x>a&&x<b)].sort((p,q)=>p-q);
        for(let q=0;q<xs.length-1;q++){const x0=xs[q],x1=xs[q+1],mx=(x0+x1)/2;let sp=[[y0,y1]];for(const h of r.holes)if(mx>h[0]&&mx<h[1])sp=sp.flatMap(([s,e])=>[[s,Math.min(e,h[2])],[Math.max(s,h[3]),e]].filter(([s,e])=>e-s>.01));
          for(const[s,e]of sp){const d=y=>up?y-y0:y1-y,P=r.at,o=(q?0:.012),o2=q===xs.length-2?.012:0;const pt=(x,y)=>P(x,y),U=[[x0-o,s],[x1+o2,s],[x1+o2,e],[x0-o,e]],n=m.n;U.forEach(([x,y])=>m.v(pt(cl(x,r.a,r.b),y),[100+x-a,d(y),300,y1-y0],r.n3,r.n3));const g=m.lists.detail;r.flip?g.push(n,n+2,n+1,n,n+3,n+2):g.push(n,n+1,n+2,n,n+2,n+3)}}
        if(roll)list.push({t0:f/255,t1:l/255,p:r.at((a+b)/2,0),up,y0,y1,w,n:r.n3,floor:0})}})};
    use({col:colr,mat:6,move:4,prog:Q[id],ink:0,to:'detail'},()=>{lay(runs,0,1,1);sides.forEach(([r,a,b])=>lay([r],a,b,0))});m.lanes[id]=list}
  const e=.006,WX=(z,s)=>(x,y)=>[x,y,z+s*e],WZ=(x,s)=>(z,y)=>[x+s*e,y,z],wins=(n,pad=.08)=>holes[n].o.map(k=>[k[0]-pad,k[1]+pad,k[2]?k[2]-pad:0,k[3]+pad]),run=(wn,dir,a,b,c,s,bk)=>({wall:wn,a,b,y0:.13,y1:WH-.02,at:dir==='x'?WX(c,s):WZ(c,s),n3:dir==='x'?[0,0,s]:[s,0,0],flip:dir==='x'?s<0:s>0,holes:wins(wn),back:bk});
  const HC=hex(stopData('hall').then.wall).map(v=>v*1.13),B1=hex(stopData('bed1').then.wall_light),B2=hex(GW.wall).map(v=>v*1.08);
  paint('hall',HC,[run('KH','z',-3.23,.2,-1.09,1,1),run('HB','x',-1.08,.58,-3.24,1),run('B3','z',-3.23,-1.8,.59,-1),run('H2','z',-1.8,1.6,.59,-1),run('H1','z',1.6,2.1,.59,-1)]);
  paint('bed1',B1,[run('P12','x',.72,6.89,1.66,1)],[[run('H1','z',1.67,4.88,.71,1,1),0,.3],[run('E1','z',1.67,4.88,6.9,-1),.72,1]]);
  paint('bed2',B2,[run('P23','x',.72,6.89,-1.74,1)],[[run('H2','z',-1.73,1.53,.71,1,1),0,.3],[run('E2','z',-1.73,1.53,6.9,-1),.72,1]]);

  /* the rollers, wet with their paint. They lie on the wall or the floor, handle down */
  const rollr=(g,c,w)=>use({grp:g},()=>{use({col:c},()=>at(-w/2,0,.055,0,()=>post(0,0,0,w,.055,.055,14),0,-Math.PI/2));use({col:[92,96,98]},()=>{box(w/2,-.012,.043,w/2+.05,.012,.067,'fbrltu');box(w/2+.03,-.2,.043,w/2+.055,.012,.067,'fbrltu');box(-.012,-.22,.043,w/2+.055,-.2,.067,'fbrltu')});use({col:hex('#c99a5e')},()=>at(0,-.2,.055,0,()=>post(0,0,-1.5,0,.017,.02,8),-.32))});
  rollr(GR.roller,HC,.56);rollr(20,B1,.56);rollr(21,B2,.56);rollr(22,hex(stopData('patio').then.coat_light).map((v,i)=>mix(v,hex(stopData('patio').then.coat)[i],.72)),.86);

  /* ---- furniture ---- */
  const legs=(w,d,h,t=.05)=>{for(const x of[-w/2,w/2-t])for(const z of[-d/2,d/2-t])box(x,0,z,x+t,h,z+t)},shade=(w,d,x=0,z=0)=>stand(x-w/2,z-d/2,x+w/2,z+d/2);
  /* a thing that stands up when its room is ready */
  const item=(prog,t0,x,z,ry,f)=>at(x,0,z,ry,()=>use({c:pin(0,0,0),move:3,prog,from:t0,len:90},f));
  const knob=(x,y,z,r=.022)=>use({to:'detail',col:[120,108,92],ink:150},()=>box(x-r,y-r,z,x+r,y+r,z+.03,'frltu'));
  const front=(x0,y0,x1,y1,z,k)=>{box(x0,y0,z,x1,y1,z+.018,'frltu');const g=.05;if(x1-x0>.22&&y1-y0>.2)use({to:'detail'},()=>box(x0+g,y0+g,z+.018,x1-g,y1-g,z+.026,'frltu'));if(k)knob(k>0?x1-.05:x0+.05,y1-.09>y0?y1-.09:(y0+y1)/2,z+.02)};
  function sofa(w=2.2){const d=.92;box(-w/2,.1,-d/2,w/2,.36,d/2);box(-w/2,.36,-d/2,w/2,.84,-d/2+.2);for(const s of[-1,1])box(s>0?w/2-.18:-w/2,.36,-d/2+.2,s>0?w/2:-w/2+.18,.62,d/2);const n=3,iw=(w-.36)/n;for(let i=0;i<n;i++){const x=-w/2+.18+i*iw;box(x+.008,.36,-d/2+.2,x+iw-.008,.5,d/2+.02);at(x+iw/2,.5,-d/2+.29,0,()=>box(-iw/2+.02,0,-.07,iw/2-.02,.4,.08),-.18)}shade(w,d)}
  function lampS(h=.5){post(0,0,0,.03,.09,.08,14);post(0,0,.03,h-.16,.014,.014,8,0);post(0,0,h-.2,h,.14,.09,16)}
  function pot(r=.16,h=.3){post(0,0,0,h,r*.78,r,16)}
  function agave(r=.5,c=[118,150,112],n=20,two=[92,122,92]){use({to:'leaf',mat:16},()=>{for(let k=0;k<3;k++){const q=Math.round(n*(k?1-k*.28:1)*.5),el=[.32,.72,1.12][k],L=r*[1,.92,.74][k];for(let i=0;i<q;i++){const a=i/q*TAU+k*.4+R()*.2,ce=Math.cos(el),se=Math.sin(el),w=r*.13,dx=Math.cos(a),dz=Math.sin(a),px=-dz,pz=dx,b=[dx*r*.06,.02,dz*r*.06],M=[dx*L*ce*.42,L*se*.42+.03,dz*L*ce*.42],T=[dx*L*ce,L*se*1.02,dz*L*ce];
    pen.col=(i%2?c:c.map(v=>v*1.1)).map(v=>cl(v,0,255));tri(b,[M[0]+px*w,M[1]+.015,M[2]+pz*w],T,1,1);pen.col=two;tri(b,[M[0]-px*w,M[1]+.015,M[2]-pz*w],T,1,1)}}})}
  function yucca(h=1.3,c=[112,142,98]){use({col:[158,122,84]},()=>post(0,0,0,h,.1,.07,10));at(0,h-.05,0,0,()=>use({to:'leaf',mat:16},()=>{for(let i=0;i<34;i++){const a=i*2.399,el=mix(-.5,1.45,i/33),L=.52,ce=Math.cos(el),se=Math.sin(el),dx=Math.cos(a),dz=Math.sin(a),w=.035,b=[0,0,0],M=[dx*L*ce*.45,L*se*.45,dz*L*ce*.45],T=[dx*L*ce,L*se,dz*L*ce];const kk=.86+R()*.3;pen.col=c.map(v=>v*kk);tri(b,[M[0]-dz*w,M[1],M[2]+dx*w],T,1,1);tri(b,[M[0]+dz*w,M[1],M[2]-dx*w],T,1,1)}}))}

  /* living room: empty while the floor goes in, then the furniture comes back */
  item(Q.sofa,40,-3.9,4.05,Math.PI,()=>sofa(2.3));
  item(Q.sofa,70,-3.8,2.75,0,()=>{box(-.6,.36,-.32,.6,.41,.32);legs(1.12,.56,.36);box(-.52,.16,-.24,.52,.18,.24);shade(1.2,.64);box(.12,.41,-.12,.42,.44,.1);box(.14,.44,-.1,.4,.465,.08)});
  item(Q.sofa,10,-3.8,2.75,0,()=>{box(-1.5,.022,-.95,1.5,.034,.95,'frlt');use({to:'detail',ink:150},()=>box(-1.38,.034,-.83,1.38,.036,.83,'t'))});
  const potted=(r,h,size)=>{pot(r,h);at(0,h-.02,0,0,()=>agave(size,[214,206,186],22,[196,186,164]))}; /* board, like the rest of the furniture */
  item(Q.sofa,90,-6.35,.85,0,()=>potted(.2,.36,.5));
  item(Q.sofa,100,-6.4,4.2,.6,()=>{box(-.4,.12,-.4,.4,.42,.42);box(-.4,.42,-.4,.4,.92,-.24);box(-.4,.42,-.24,-.26,.62,.42);box(.26,.42,-.24,.4,.62,.42);shade(.8,.8)});
  /* the low cabinet under the TV */
  item(Q.sofa,60,-2.62,.48,0,()=>{box(-.85,.08,-.2,.85,.46,.2);for(let i=0;i<3;i++)front(-.83+i*.56,.11,-.29+i*.56,.43,.2,i===1?-1:1);shade(1.7,.42)});

  /* the TV: plate, two arms, screen */
  const MT=stopData('tv').mount,ST=hex(MT.steel);
  at(-2.62,1.32,.26,0,()=>use({move:2,c:pin(0,0,0),prog:Q.tv,from:0,len:150,col:ST,wall:wl.LK},()=>{for(const y of[-.2,.16])box(-.27,y,0,.27,y+.045,.02);box(-.05,-.2,0,.05,.2,.03)}));
  const armC={col:hex(MT.steel_light)};
  use({grp:GR.armA,...armC},()=>{for(const y of[-.1,.06])box(0,y,-.02,.42,y+.045,.02);post(0,0,-.14,.15,.03,.03,10)});
  use({grp:GR.armB,...armC},()=>{for(const y of[-.1,.06])box(0,y+.005,-.02,.42,y+.04,.02);post(0,0,-.13,.14,.03,.03,10)});
  use({grp:GR.tv,...armC},()=>{for(const x of[-.2,.16])box(x,-.24,0,x+.04,.24,.03);box(-.2,-.05,-.03,.2,.05,.0);use({col:hex(MT.frame)},()=>{box(-.68,-.4,.03,.68,.4,.075);use({col:hex(MT.screen),mat:12,to:'detail'},()=>quad([-.655,-.375,.077],[.655,-.375,.077],[.655,.375,.077],[-.655,.375,.077],[0,0,1],1.31,.75))})});

  /* kitchen: a run of cabinets along the back, the stove under the photo */
  use({wall:wl.NK},()=>at(0,0,-4.9,0,()=>{const Z=.62;
    const base=(x0,x1,n)=>{box(x0,.1,0,x1,.88,Z-.03);box(x0,0,.0,x1,.1,Z-.1,'frl');const w=(x1-x0)/n;for(let i=0;i<n;i++){front(x0+i*w+.012,.7,x0+(i+1)*w-.012,.86,Z-.03,0);knob(x0+(i+.5)*w,.78,Z-.01);front(x0+i*w+.012,.13,x0+(i+1)*w-.012,.68,Z-.03,i%2?-1:1)}};
    const top=(x0,x1)=>use({col:hex('#efe3cc')},()=>box(x0,.88,0,x1,.93,Z+.02));
    const upper=(x0,x1,n,y0=1.56,y1=2.52)=>use({wall:wl.NK},()=>{box(x0,y0,0,x1,y1,.33,'fbrltu');const w=(x1-x0)/n;for(let i=0;i<n;i++)front(x0+i*w+.012,y0+.012,x0+(i+1)*w-.012,y1-.012,.33,0);box(x0-.03,y1,0,x1+.03,y1+.06,.37)});
    base(-5.98,-4.5,3);top(-6.0,-4.49);base(-3.7,-1.24,5);top(-3.71,-1.22);upper(-5.98,-5.14,2);
    /* fridge */at(-6.44,0,.36,0,()=>{box(-.44,.03,-.36,.44,1.82,.32);front(-.43,.05,-.005,1.8,.32);front(.005,.05,.43,1.8,.32);use({col:[170,160,142]},()=>{box(-.07,.85,.345,-.045,1.4,.375);box(.045,.85,.345,.07,1.4,.375)});shade(.9,.7)});
    /* stove */at(-4.1,0,.33,0,()=>{box(-.385,.02,-.33,.385,.9,.32);front(-.36,.2,.36,.68,.32);use({col:hex('#d8ccb4'),to:'detail'},()=>box(-.24,.3,.348,.24,.55,.352,'f'));box(-.3,.62,.35,.3,.645,.385);for(let i=0;i<5;i++)at(-.28+i*.14,.79,.32,0,()=>use({col:hex('#e2d6be')},()=>post(0,0,0,.035,.028,.024,10)),Math.PI/2);box(-.385,.9,-.33,.385,.925,.33);use({col:hex('#cbbea4'),to:'detail'},()=>{for(const x of[-.19,.19])for(const z of[-.15,.15]){post(x,z,.925,.94,.09,.09,12);for(const d of[-1,0,1]){box(x-.15+d*0,.945,z+d*.09-.008,x+.15,.96,z+d*.09+.008,'frlt')}}})});
    /* sink under the window */use({col:hex('#d9cdb6'),to:'detail'},()=>{box(-2.64,.932,.12,-1.94,.936,.52,'t');use({col:hex('#c4b79d')},()=>{box(-2.6,.937,.16,-2.31,.938,.48,'t');box(-2.27,.937,.16,-1.98,.938,.48,'t')})});use({col:hex('#bdb098')},()=>{post(-2.29,.08,.93,1.2,.018,.016,10);box(-2.302,1.18,.08,-2.278,1.205,.3)});
    stand(-6,0,-1.22,Z,0);
    /* on the counter */at(-5.5,.93,.25,0,()=>{for(let i=0;i<3;i++)post(i*.15,0,0,.2-i*.04,.055-i*.006,.055-i*.006,14)});at(-3.3,.93,.3,.2,()=>box(-.16,0,-.12,.16,.02,.12));at(-3.32,.95,.3,0,()=>pot(.07,.07))}));
  /* the tiles, row over row from the counter up */
  {const TL=stopData('kitchen').then,cs=TL.tiles.map(hex),tw=.3,th=.0745,y0=.955;use({mat:0,move:2,prog:Q.tiles,to:'detail',ink:255,wall:wl.NK},()=>{const rows=8,x0=-5.99,x1=-1.22;for(let j=0;j<rows;j++){let x=x0-(j%2?tw/2:0);while(x<x1){let a=Math.max(x0,x),b=Math.min(x1,x+tw);x+=tw;const y=y0+j*th,top=y+th;/* cut to fit beside the window */if(top>1.13){if(a<-2.95)b=Math.min(b,-2.95);else if(b>-1.61)a=Math.max(a,-1.61);else continue}if(b-a<.03)continue;
      const u=(a+b)/2;pen.from=(j/rows*.62+Math.abs(u+4.1)/3*.3+R()*.03)*255;pen.len=22;pen.dice=R()*255;pen.col=any(cs).map(v=>v*1.12);pen.c=[(a+b)/2,(y+top)/2,-4.89];box(a+.004,y+.004,-4.899,b-.004,top-.004,-4.884,'frlt')}}});pen.c=null}
  item(Q.cook,40,-4.0,-2.15,0,()=>{box(-1.05,.1,-.42,1.05,.88,.4);use({col:hex('#efe3cc')},()=>box(-1.12,.88,-.48,1.12,.93,.55));shade(2.2,1);at(-.5,.93,0,0,()=>{post(0,0,0,.09,.1,.19,18)});at(.45,.93,.05,.3,()=>{box(-.18,0,-.12,.18,.03,.12);box(-.16,.03,-.1,.15,.055,.1)});for(let i=0;i<4;i++)front(-1.04+i*.52,.13,-.54+i*.52,.85,.4,0)});
  for(let i=0;i<3;i++)item(Q.cook,60+i*20,-4.7+i*.7,-1.35,0,()=>{for(const[x,z]of[[-.12,-.12],[.12,-.12],[.12,.12],[-.12,.12]])box(x-.014,0,z-.014,x+.014,.62,z+.014);post(0,0,.62,.67,.17,.17,18);shade(.3,.3)});
  /* bathroom, plain board */
  use({wall:wl.NB},()=>at(0,0,-4.2,0,()=>{box(-1.08,0,-.7,-.3,.1,.05);box(-1.08,.1,-.7,-1.04,2,.05);use({col:hex('#e6e3da')},()=>box(-.33,.1,-.7,-.3,2,.05));at(.2,0,-.42,0,()=>{box(-.2,.36,-.2,.2,.78,-.04);post(0,.14,0,.38,.14,.2,16);post(0,.14,.38,.42,.21,.21,18)})}));

  /* first bedroom */
  const bed=(w=1.6,l=2.05,fold)=>{box(-w/2-.05,0,-l/2-.07,w/2+.05,.86,-l/2);for(let i=1;i<4;i++)use({to:'detail'},()=>box(-w/2-.05+i*(w+.1)/4-.008,.55,-l/2,-w/2-.05+i*(w+.1)/4+.008,.84,-l/2+.006,'f'));box(-w/2,.12,-l/2,w/2,.32,l/2);legs(w-.1,l-.1,.12,.07);box(-w/2+.02,.32,-l/2,w/2-.02,.52,l/2-.02);box(-w/2-.03,.3,-l/2+.62,w/2+.03,.56,l/2+.02);box(-w/2-.03,.56,-l/2+.62,w/2+.03,.585,-l/2+.86);
    for(const s of[-1,1]){at(s*w*.245,.53,-l/2+.17,0,()=>box(-w*.21,0,-.07,w*.21,.33,.07),-.5);at(s*w*.235,.53,-l/2+.34,0,()=>box(-w*.18,0,-.06,w*.18,.26,.06),-.62)}
    if(fold)use({col:hex('#e4d7bd')},()=>box(-w/2-.045,.56,l/2-.62,w/2+.045,.6,l/2-.18));stand(-w/2,-l/2,w/2,l/2)};
  const night=()=>{box(-.24,.08,-.2,.24,.52,.2);front(-.22,.3,.22,.5,.2,0);knob(0,.4,.21);front(-.22,.1,.22,.28,.2,0);knob(0,.19,.21);at(0,.52,-.02,0,()=>lampS(.39));shade(.5,.42)};
  item(Q.bedA,60,3.8,2.76,0,()=>bed(1.7,2.05,1));item(Q.bedA,110,2.58,1.94,0,night);item(Q.bedA,125,5.02,1.94,0,night);
  item(Q.bedA,140,6.55,4.1,-Math.PI/2,()=>{box(-.55,.06,-.26,.55,.82,.24);for(let i=0;i<2;i++)for(let j=0;j<3;j++){front(-.54+i*.545,.09+j*.24,-.01+i*.55,.31+j*.24,.24,0);knob(-.27+i*.54,.2+j*.24,.26)}shade(1.1,.5)});
  item(Q.bedA,20,3.8,3.0,0,()=>{box(-1.6,0,-.7,1.6,.012,1.25,'frlt')});
  /* a beam across the room for the fan */
  const FN=stopData('bed1').fan;use({wall:0,prog:Q.fan,move:3,from:0,len:40,c:pin(3.8,3.0,2.95)},()=>{box(.6,3.0,2.87,7.0,3.15,3.03,'fbrltu')});
  use({grp:GR.fan,col:hex(FN.iron)},()=>{post(0,0,.36,.45,.1,.075,16);post(0,0,.12,.37,.016,.016,8,0);post(0,0,-.02,.13,.13,.085,18);post(0,0,-.08,-.02,.09,.13,18);for(let i=0;i<8;i++){const a=i/8*TAU;at(0,0,0,a,()=>{box(.12,-.24,-.006,.132,-.08,.006,'fbrl')})}post(0,0,-.25,-.238,.132,.132,18);use({col:hex(FN.bulb),mat:10,prog:Q.fan,from:200,len:50},()=>{for(let i=0;i<4;i++){const a=i/4*TAU+.4;post(Math.cos(a)*.05,Math.sin(a)*.05,-.21,-.1,.02,.016,8)}})});
  use({grp:GR.blades,col:hex(FN.blade)},()=>{for(let i=0;i<FN.blades;i++)at(0,0,0,i/FN.blades*TAU,()=>{box(.1,-.005,-.03,.24,.008,.03,'fbrltu');at(.2,0,0,0,()=>box(0,0,-.07,.62,.014,.08,'fbrltu'),.16)})});

  /* second bedroom: kept to the sides, so the white boards show */
  item(Q.bedB,60,5.72,.2,-Math.PI/2,()=>bed(1.35,1.95,1));item(Q.bedB,110,1.02,.95,Math.PI/2,()=>{box(-.45,.06,-.26,.45,.92,.24);for(let j=0;j<4;j++){front(-.44,.09+j*.205,.44,.28+j*.205,.24,0);knob(-.2,.185+j*.205,.26);knob(.2,.185+j*.205,.26)}shade(.9,.5);at(.1,.92,0,0,()=>lampS(.44))});
  item(Q.bedB,30,3.6,.25,0,()=>box(-1.1,0,-.75,1.1,.012,.75,'frlt'));
  /* third bedroom */
  item(Q.bedC,60,6.45,-3.5,-Math.PI/2,()=>{box(-.6,0,-.3,.6,2.1,.27);front(-.585,.08,-.008,2.06,.27,0);front(.008,.08,.585,2.06,.27,0);use({col:[150,138,118]},()=>{box(-.06,.95,.29,-.04,1.2,.32);box(.04,.95,.29,.06,1.2,.32)});shade(1.2,.6)});

  /* ---- outside, front: what's on the cover ---- */
  const LN=stopData('porch').lantern,IR=hex(LN.iron);
  const wains=(w,x0,x1)=>use({wall:wl[w]},()=>{use({col:PANEL,mat:4},()=>box(x0,0,5.1,x1,.8,5.125,'frl',{f:0}));use({col:SILL},()=>box(x0,.8,5.1,x1,.87,5.16))});
  wains('SL',-7.1,-1.15);wains('SM',-1.15,-.82);wains('SM',.32,.65);wains('SR',.65,7.1);
  /* the front door */
  use({wall:wl.SM},()=>at(-.25,0,5,0,()=>{casing(-.47,.47,2.15,.1,TIM,'f');casing(-.47,.47,2.15,.1,CR2,'b');use({col:hex(OUTS.door)},()=>{box(-.45,.01,-.03,.45,2.13,.03);for(const s of[1,-1])for(const x of[-.36,.03])for(const[u,v]of[[.18,.78],[.92,1.5]])box(x,u,s>0?.03:-.045,x+.33,v,s>0?.045:-.03,s>0?'frltu':'brltu')});use({col:GLASS,mat:5},()=>{box(-.34,1.64,.03,.34,2.0,.04,'f');box(-.34,1.64,-.04,.34,2.0,-.03,'b')});use({col:TIM},()=>{box(-.47,0,.03,-.45,2.15,.1,'fr');box(.45,0,.03,.47,2.15,.1,'fl');box(-.47,2.13,.03,.47,2.15,.1,'fu')});use({col:[206,160,70],to:'detail'},()=>{at(.38,1.02,.03,0,()=>{post(0,0,0,.012,.036,.036,14);post(0,0,.012,.05,.013,.013,8,0);post(0,0,.045,.082,.027,.032,14)},Math.PI/2);at(.38,1.2,.03,0,()=>post(0,0,0,.018,.026,.026,12),Math.PI/2)});use({col:hex('#e9dcc3')},()=>box(-.62,-.03,.1,.62,.0,.62))}));
  /* the lanterns, black iron and glass */
  const lantern=(x,z,w)=>at(x,1.72,z,0,()=>use({wall:wl[w],move:5,prog:Q.porch,from:0,len:60,col:IR},()=>{box(-.07,-.06,0,.07,.24,.03);box(-.014,.2,.02,.014,.228,.2);box(-.014,.13,.172,.014,.2,.2);post(0,.18,.09,.14,.1,.03,8);post(0,.18,.05,.09,.125,.1,8);for(let i=0;i<4;i++){const a=i/4*TAU+.785;box(Math.cos(a)*.092-.01,-.22,.18+Math.sin(a)*.092-.01,Math.cos(a)*.092+.01,.06,.18+Math.sin(a)*.092+.01,'fbrl')}post(0,.18,-.26,-.22,.075,.1,8);use({col:hex(LN.light),mat:10,ink:0,prog:Q.glow,move:0,from:0,len:255},()=>post(0,.18,-.22,.05,.07,.082,8))}));
  lantern(-1.02,5.13,'SM');lantern(.55,5.13,'SM');
  /* porch posts on their stucco feet */
  use({wall:wl.porch},()=>{for(const x of[-6.95,-3.45,3.75,6.95]){at(x,0,6.85,0,()=>{use({col:STU,mat:2},()=>box(-.23,PAPER,-.23,.23,.78,.23));use({col:SILL},()=>box(-.27,.78,-.27,.27,.86,.27));use({col:TIM},()=>{box(-.09,.86,-.09,.09,2.36,.09);for(const s of[-1,1])at(s*.09,1.95,0,0,()=>box(-.045,0,-.045,.045,.52,.045),0,-s*.8)});stand(-.23,-.23,.23,.23,1)})}use({col:TIM},()=>box(-7.25,2.34,6.75,7.25,2.54,6.95,'fbrltu'))});

  /* ---- the roof, one piece, lifted off like a lid ---- */
  use({grp:GR.roof},()=>{
    /* a sloping slab. a b along the low edge, c d along the high one, anticlockwise from above */
    const slab=(a,b,c,d,t=.1)=>{const s=(p,q)=>[q[0]-p[0],q[1]-p[1],q[2]-p[2]],x=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],l=p=>Math.hypot(...p),u=s(a,b),v=s(a,d),n=x(u,v),L=l(n),N=n.map(q=>q/L),dn=p=>[p[0],p[1]-t,p[2]],w=l(u),h=l(v);
      pen.dice=R()*255;use({col:ROOF,mat:3},()=>quad(a,b,c,d,N,w,h,0,[a,b,c,d].map((p,i)=>[N[0],1,N[2]])));use({col:TIM,mat:0},()=>{const side=(p,q)=>{const e=s(p,q),m=l(e),k=x(e,[0,-1,0]).map(z=>-z/m);quad(dn(p),dn(q),q,p,k,m,t,0,[k,k,k,k])};side(a,b);side(b,c);side(d,a);side(c,d);quad(dn(b),dn(a),dn(d),dn(c),N.map(q=>-q),w,h,0)})};
    const zf=5.32,yf=3.28,yr=5.5;
    slab([-7.7,yf,zf],[7.7,yf,zf],[7.7,yr,0],[-7.7,yr,0]);slab([7.7,yf-.1,-zf-.4],[-7.7,yf-.1,-zf-.4],[-7.7,yr,0],[7.7,yr,0]);
    slab([-7.55,2.52,7.45],[7.55,2.52,7.45],[7.55,3.24,5.1],[-7.55,3.24,5.1]);
    use({col:STU,mat:2},()=>{for(const s of[-1,1]){const x=s*7.08,p=[[x,WH-.02,5.1],[x,WH-.02,-5.1],[x,yr-.12,0]];flat(s>0?p:p.reverse(),[s,0,0])}box(-7.1,WH-.02,5.0,7.1,yf-.08,5.1,'f');box(-7.1,WH-.02,-5.1,7.1,yf-.08,-5.0,'b')});
    /* the gables over the porch */
    const gable=(x,hw,y0,y1,yt,zF,zB,vent,ww)=>{const r=.32,k=(yt-y1)/hw,ye=y1-r*k;slab([x-hw-r,ye,zB],[x-hw-r,ye,zF+.34],[x,yt+.06,zF+.34],[x,yt+.06,zB]);slab([x+hw+r,ye,zF+.34],[x+hw+r,ye,zB],[x,yt+.06,zB],[x,yt+.06,zF+.34]);
      use({col:STU,mat:2},()=>{box(x-hw,y0,zB+.2,x+hw,y1,zF,'frl',{f:8});tri([x+hw,y1,zF],[x,yt,zF],[x-hw,y1,zF])});
      if(ww)at(x,(y0+y1)/2+.08,zF,0,()=>{const w=ww/2,h=.36;use({col:TIM},()=>{box(-w-.07,-h-.02,0,w+.07,h+.09,.03);box(-w-.1,h+.09,0,w+.1,h+.17,.07)});use({col:SILL},()=>box(-w-.14,-h-.12,0,w+.14,-h-.02,.1));use({col:GLASS,mat:5},()=>{const q=(ww-.08)/2;box(-w,-h+.04,.03,-w+q,h,.036,'f');box(w-q,-h+.04,.03,w,h,.036,'f')})});
      if(vent)for(const[a,b]of[[-.13,0],[.13,0],[0,.2]])at(x+a,y1+(yt-y1)*.36+b,zF,0,()=>use({col:PANEL},()=>post(0,0,0,.025,.075,.075,14)),Math.PI/2)};
    gable(-4.05,1.75,3.1,4.0,5.0,5.14,.6,1,1.9);gable(4.35,1.45,3.1,3.86,4.72,5.14,1.2,0,1.5);gable(.35,2.7,3.9,4.55,6.25,3.3,-2.6,1,1.5);
    use({col:STU,mat:2},()=>box(2.35,4.6,-.2,3.0,6.35,.4));use({col:PANEL},()=>box(2.27,6.35,-.28,3.08,6.47,.48));
    use({col:hex(OUTS.roof_dark)},()=>{box(-7.72,yr-.02,-.09,-2.2,yr+.07,.09,'fbrlt');box(2.9,yr-.02,-.09,7.72,yr+.07,.09,'fbrlt')});
  });

  outside(m,{R,any,col,pin,tri,item,agave,yucca,potted,shade,holes,low});
}
/* ---------- around the house: patios, yard, front, curb, and the lines of the plan ---------- */
const TRAIL={x:2.05,z:13,y:.62}; /* the trailer's bed, where the junk ends up */
const JUNK=[]; /* where each piece lies and where it goes, filled in below */
/* cells around scattered points: stones for the patio and the walls */
function stones(x0,y0,x1,y1,g,R,cut=.014,round=0){
  const nx=Math.ceil((x1-x0)/g),ny=Math.ceil((y1-y0)/g),P=[],o=[];for(let j=-1;j<=ny;j++)for(let i=-1;i<=nx;i++)P.push([x0+(i+.5+(R()-.5)*.82)*(x1-x0)/nx,y0+(j+.5+(R()-.5)*.82)*(y1-y0)/ny]);
  const half=(p,a,b,c)=>{const q=[];p.forEach((A,i)=>{const B=p[(i+1)%p.length],s=a*A[0]+b*A[1]-c,t=a*B[0]+b*B[1]-c;if(s<=0)q.push(A);if((s<0&&t>0)||(s>0&&t<0)){const k=s/(s-t);q.push([mix(A[0],B[0],k),mix(A[1],B[1],k)])}});return q};
  P.forEach((c,i)=>{let p=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];P.forEach((d,j)=>{if(i===j||!p.length)return;const a=d[0]-c[0],b=d[1]-c[1],l=Math.hypot(a,b);if(l>g*3)return;p=half(p,a/l,b/l,(a*(c[0]+d[0])/2+b*(c[1]+d[1])/2)/l-cut)});
    if(round)for(let k=0;k<7;k++){const t=(k+.5)/7*Math.PI/2,cx=x0+round,cy=y0+round;p=half(p,-Math.cos(t),-Math.sin(t),-(Math.cos(t)*cx+Math.sin(t)*cy)+round)}
    if(p.length>2){const s=p.filter((q,k)=>{const r=p[(k+1)%p.length];return Math.hypot(q[0]-r[0],q[1]-r[1])>.02});if(s.length>2)o.push(s)}});return o}

function outside(m,T){
  const{pen,use,at,quad,box,post,turned,flat,stand,line}=m,{R,any,col,pin,tri,item,agave,yucca,potted,shade,holes,low}=T,Y0=PAPER;
  const grow=(prog,t0,x,z,f,len=80)=>at(x,Y0,z,0,()=>use({c:pin(0,0,0),move:3,prog,from:t0,len},f));
  /* flat cut-outs with a drawing on them: how model makers do trees */
  const card=(w,h,t,c=[255,255,255])=>use({to:'leaf',mat:11,col:c,ink:0},()=>{{const a=-.12,x=Math.cos(a)*w/2,z=Math.sin(a)*w/2,n=m.n,N=[0,.75,.55],l=m.lists.leaf;m.v([-x,0,-z],[t[0],t[3],1,1],N,N);m.v([x,0,z],[t[2],t[3],1,1],N,N);m.v([x,h,z],[t[2],t[1],1,1],N,N);m.v([-x,h,-z],[t[0],t[1],1,1],N,N);l.push(n,n+1,n+2,n,n+2,n+3)}});
  const TREE=[0,0,.5,1],BUSH=[.5,0,1,.5];
  const wallOf=(x0,x1,h,z,c,g=.42,dir=1)=>{use({col:hex('#e3d6bd')},()=>{box(x0,Y0,z-.13,x1,Y0+h,z+.13);use({col:CR2},()=>box(x0-.04,Y0+h,z-.17,x1+.04,Y0+h+.07,z+.17))});use({to:'detail'},()=>stones(x0+.03,Y0+.02,x1-.03,Y0+h-.01,g,R,.016).forEach(p=>{{const k=.93+R()*.09;pen.col=(c?hex(any(c)):CR).map(v=>v*k)}flat(p.map(q=>[q[0],q[1],z+.136]),[0,0,1])}));stand(x0,z-.13,x1,z+.13,1)};

  /* ---- the red patio ---- */
  const RP=stopData('patio'),px0=.5,px1=7.35,pz0=-10.25,pz1=-5.24;
  use({prog:Q.back,move:3,from:0,len:120,c:pin(4,Y0,-8)},()=>{use({col:hex(RP.first.base),mat:15},()=>box(px0,Y0,pz0,px1,-.04,pz1))});
  stand(px0,pz0,px1,pz1,2,0,Q.back);
  {const lane=.98,at0=(x,y)=>[x,-.032,pz1-.03-y];const prog=Q.coat,list=[],n=7,w=(px1-px0-.06)/n,cc=hex(RP.then.coat_light).map((v,i)=>mix(v,hex(RP.then.coat)[i],.72));use({col:cc,mat:7,move:4,prog,ink:0,to:'detail'},()=>{for(let k=0;k<n;k++){const a=px0+.03+k*w,b=a+w,up=k%2===0,f=Math.round(k/n*252),l=Math.round(255/n);pen.from=f;pen.len=l;pen.dice=k*31;const H=pz1-pz0-.06,U=[[a-(k?.02:0),0],[b,0],[b,H],[a-(k?.02:0),H]],s=m.n;U.forEach(([x,y])=>m.v(at0(x,y),[100+x-a,up?y:H-y,300,H],[0,1,0],[0,1,0]));m.lists.detail.push(s,s+1,s+2,s,s+2,s+3);list.push({t0:f/255,t1:l/255,p:at0((a+b)/2,0),up,y0:0,y1:H,w,n:[0,1,0],floor:1})}});m.lanes.patio=list}
  /* the frame the photo hangs from */
  use({c:pin(3.75,Y0,-9.9),move:3,prog:Q.patio,from:0,len:90},()=>{for(const x of[1.55,5.95])box(x-.08,-.04,-9.98,x+.08,3.36,-9.82);box(1.2,3.36,-9.99,6.3,3.54,-9.81,'fbrltu');for(let i=0;i<11;i++)box(1.35+i*.48-.035,3.54,-10.45,1.35+i*.48+.035,3.66,-9.35,'fbrltu')});stand(1.47,-9.98,1.63,-9.82,1,0,Q.patio);stand(5.87,-9.98,6.03,-9.82,1,0,Q.patio);
  const chair=()=>{box(-.28,.2,-.26,.28,.42,.28);box(-.28,.42,-.3,.28,.86,-.2);for(const s of[-1,1])box(s*.28-.03,.2,-.28,s*.28+.03,.58,.26);shade(.56,.56)};
  const out=(t0,x,z,ry,f)=>at(x,-.04,z,ry,()=>use({c:pin(0,0,0),move:3,prog:Q.patio,from:t0,len:90},f));
  out(90,6.55,-7.0,-1.9,chair);out(110,6.6,-8.3,-1.3,chair);out(100,1.0,-9.55,0,()=>potted(.22,.42,.52));
  out(120,1.05,-6.9,Math.PI/2,()=>{box(-.42,.1,-.26,.42,.86,.26);box(-.42,.86,-.28,.42,1.12,.24);box(-.75,.8,-.2,-.42,.84,.2);box(.42,.8,-.2,.75,.84,.2);shade(1.3,.55)});

  /* ---- the stamped patio, stone by stone ---- */
  const SP=stopData('stamped'),sx0=-7.35,sx1=-.62;
  use({prog:Q.back,move:3,from:20,len:120,c:pin(-4,Y0,-8)},()=>use({col:hex('#8f897b'),mat:14},()=>{const p=[];const r=2.3;p.push([sx0-.06,Y0,pz1+.0]);p.push([sx1+.06,Y0,pz1]);p.push([sx1+.06,Y0,pz0-.06]);for(let i=0;i<=8;i++){const t=-Math.PI/2-i/8*Math.PI/2;p.push([sx0-.06+r+Math.cos(t)*r,Y0,pz0-.06+r+Math.sin(t)*r])}
    flat(p.map(q=>[q[0],-.062,q[2]]),[0,1,0]);p.forEach((q,i)=>{const n=p[(i+1)%p.length],l=Math.hypot(n[0]-q[0],n[2]-q[2]),N=[-(n[2]-q[2])/l,0,(n[0]-q[0])/l];quad([q[0],Y0,q[2]],[n[0],Y0,n[2]],[n[0],-.062,n[2]],[q[0],-.062,q[2]],[-N[0],0,-N[2]].map(v=>v),l,-.062-Y0,3)})}));
  stand(sx0+.5,pz0+.5,sx1,pz1,2,0,Q.back);
  use({mat:8,move:7,prog:Q.stamp,to:'detail',wall:wl.ground},()=>{const c0=hex(SP.then.coat),c1=hex(SP.then.coat_light);stones(sx0,pz0,sx1,pz1-.02,.74,R,.013,2.25).forEach(p=>{const cx=p.reduce((s,q)=>s+q[0],0)/p.length,cz=p.reduce((s,q)=>s+q[1],0)/p.length,k=R();pen.col=c0.map((v,i)=>mix(v,c1[i],k*.55));pen.from=cl(((cx-sx0)/(sx1-sx0)*.62+(cz-pz0)/(pz1-pz0)*.2+R()*.05)*255,0,225);pen.len=30;pen.dice=k*255;flat(p.map(q=>[q[0],-.05,q[1]]).reverse(),[0,1,0])})});
  use({c:pin(-3.85,Y0,-10.4),move:3,prog:Q.bush,from:0,len:120},()=>{for(const x of[-6.05,-1.65])box(x-.08,Y0,-9.98,x+.08,3.52,-9.82);box(-6.35,3.36,-9.97,-1.35,3.52,-9.83,'fbrltu')});stand(-6.13,-9.98,-5.97,-9.82,1,0,Q.bush);stand(-1.73,-9.98,-1.57,-9.82,1,0,Q.bush);
  out(60,-1.15,-9.5,0,()=>potted(.24,.4,.5));out(80,-6.7,-6.0,.9,chair);out(100,-6.6,-7.35,1.4,chair);

  /* ---- the back yard ---- */
  const YD=stopData('yard'),yz0=-16.6,yz1=-10.5;
  use({prog:Q.back,move:3,from:60,len:120,c:pin(0,Y0,-13)},()=>use({mat:9,col:hex(YD.then.soil),prog:Q.yard,move:0,from:0,len:255,wall:wl.ground},()=>box(-7.4,Y0-.02,yz0,7.4,Y0+.045,yz1)));
  use({c:pin(0,Y0,yz0),move:3,prog:Q.back,from:110,len:120},()=>wallOf(-7.6,7.6,1.45,yz0-.1,0,.5));
  /* weeds: blades in little tufts, gone as the rake passes */
  use({to:'leaf',mat:16,move:6,prog:Q.yard,ink:150,wall:wl.ground},()=>{const W=YD.first.weeds.concat(YD.first.dry).map(hex),W0=stopData('trash').first.brush.map(hex);
    const tuft=(x,z,h,t0,cs)=>{const n=4+(R()*3|0);pen.c=[x,Y0+.04,z];pen.from=cl(t0*255,0,236);pen.len=18;for(let i=0;i<n;i++){const a=R()*TAU,l=h*(.6+R()*.6),r=.05*h*2,lean=.12+R()*.4;{const k=.92+R()*.2;pen.col=any(cs).map(v=>v*k)}const dx=Math.cos(a),dz=Math.sin(a),b=[x+dx*.02,Y0+.04,z+dz*.02];tri([b[0]-dz*r,b[1],b[2]+dx*r],[b[0]+dx*l*lean,b[1]+l,b[2]+dz*l*lean],[b[0]+dz*r,b[1],b[2]-dx*r],1,1)}};
    for(let i=0;i<(low?150:260);i++){const x=mix(-7.2,7.2,R()),z=mix(yz0+.4,yz1-.15,R()),big=R()<.16;tuft(x,z,big?.55+R()*.35:.2+R()*.22,(x+7.4)/14.8*.86+R()*.05,W)}
    pen.prog=Q.curb;for(let i=0;i<(low?60:110);i++){const x=mix(-7.2,7.2,R()),z=mix(10.2,11.45,R());tuft(x,z,.16+R()*.34,(x+7.4)/14.8*.86+R()*.05,W0)}});pen.c=null;
  grow(Q.garden,60,-6.2,-14.9,()=>card(3.4,4.2,TREE));grow(Q.garden,90,6.0,-15.2,()=>card(3.0,3.7,TREE));grow(Q.garden,75,-4.3,-15.7,()=>card(1.7,1.25,BUSH));grow(Q.garden,95,3.9,-15.9,()=>card(1.9,1.35,BUSH));grow(Q.garden,105,7.0,-12.2,()=>card(1.5,1.1,BUSH));
  /* the photo's own stand, two timber legs in the ground */
  const stakes=(x,z,w,h,prog)=>{use({c:pin(x,Y0,z),move:3,prog,from:0,len:200},()=>{for(const s of[-1,1])box(x+s*w-.045,Y0,z-.1,x+s*w+.045,h,z-.02);});stand(x-w-.05,z-.1,x+w+.05,z-.02,0,0,prog)};
  stakes(HANG.yard[0],HANG.yard[2]-.02,1.55,2,Q.sign);stakes(HANG.trash[0],HANG.trash[2]-.02,.7,1.6,Q.sign);
  /* the rake: head, teeth and a long handle */
  use({grp:GR.rake},()=>{use({col:hex('#a23a2b')},()=>{box(-.55,.06,-.03,.55,.1,.03,'fbrltu');for(let i=0;i<14;i++)use({to:'detail'},()=>box(-.53+i*.0815-.009,-.03,-.012,-.53+i*.0815+.009,.06,.012,'fbrl'))});use({col:hex('#c99a5e')},()=>at(0,.08,0,0,()=>post(0,0,0,1.75,.022,.02,10),.62))});

  /* ---- the front: path, plants from the cover, sidewalk, curb ---- */
  grow(Q.garden,10,-.25,7.95,()=>{for(let i=0;i<2;i++)box(-.62,0,-.62+i*.64,.62,.05,-.02+i*.64)});
  use({c:pin(0,Y0,9.4),move:3,prog:Q.garden,from:20,len:90},()=>{use({col:hex('#e8dcc5'),mat:14},()=>{for(let i=0;i<10;i++)box(-7.4+i*1.48,Y0,8.75,-7.4+(i+1)*1.48,Y0+.06,9.95)});use({col:hex('#ddd0b8'),mat:14},()=>box(-7.4,Y0,11.55,7.4,Y0+.1,11.78))});
  use({mat:9,col:hex(stopData('trash').then.soil).map(v=>v*1.08),prog:Q.curb,from:0,len:255,ink:200,wall:wl.ground},()=>box(-7.4,Y0-.02,9.95,7.4,Y0+.035,11.55));
  stand(-7.4,8.75,7.4,11.78,2,0,Q.garden);stand(-7.4,yz0,7.4,yz1,2,0,Q.back);
  grow(Q.garden,30,-5.9,7.95,()=>agave(.72,[122,158,114],26,[94,126,90]));grow(Q.garden,60,-4.95,8.2,()=>agave(.42,[122,158,114],18,[94,126,90]));grow(Q.garden,40,6.4,7.9,()=>yucca(1.25));grow(Q.garden,80,5.3,8.1,()=>agave(.5,[122,158,114],20,[94,126,90]));
  const rock=(x,z,r)=>grow(Q.garden,100,x,z,()=>use({col:hex('#d9c6a4')},()=>{at(0,0,0,R()*3,()=>{post(0,0,0,r*.5,r,r*.62,7)})}));rock(-5.1,7.75,.2);rock(-6.75,8.2,.16);rock(5.95,8.3,.18);rock(3.2,8.1,.15);
  stand(-6.3,7.6,-5.5,8.3,0,0,Q.garden);stand(6.2,7.7,6.6,8.1,0,0,Q.garden);
  grow(Q.garden,120,-9.6,-7.4,()=>card(3.2,3.9,TREE));grow(Q.garden,110,9.7,-1.0,()=>card(3.0,3.6,TREE));grow(Q.garden,130,9.0,6.6,()=>card(1.6,1.2,BUSH));grow(Q.garden,125,-9.3,4.9,()=>card(1.8,1.3,BUSH));

  /* ---- trash day: what lies at the curb, and the trailer it goes off in ---- */
  const heap=[['chair',1.6,10.7],['box',1.0,10.4],['bag',.5,10.65],['brush',1.35,11.05],['tire',0,11.05],['box2',.7,11.1],['bag',-.3,10.4],['brush',.15,10.25],['bag',1.9,11.05],['box',2.1,10.4]];
  heap.forEach(([k,x,z],i)=>{const g=GR.junk+i;JUNK.push({g,x,y:Y0+.03,z,r:R()*6,tx:TRAIL.x-1.05+(i%4)*.68+(R()-.5)*.1,ty:TRAIL.y+Math.floor(i/4)*.3-(i>7?.05:0),tz:TRAIL.z-.36+((i*7)%3)*.34});use({grp:g},()=>{
    if(k==='bag')use({col:[70,75,77]},()=>{at(0,0,0,0,()=>turned(0,0,[[0,.19],[.05,.265],[.15,.3],[.25,.27],[.33,.17],[.375,.07],[.4,.045]],14,[0,6]),(R()-.5)*.2);at(.02,.39,0,R()*3,()=>{turned(0,0,[[0,.045],[.07,.1],[.085,.085]],5);},.3)});
    else if(k==='box'||k==='box2')use({col:hex('#c79d68')},()=>{const s=k==='box'?1:.8;box(-.27*s,0,-.21*s,.27*s,.36*s,.21*s,'fbrltu');use({col:hex('#e6cfa2'),to:'detail',ink:110},()=>box(-.03,0,-.212*s,.03,.363*s,.212*s,'ft'))});
    else if(k==='tire')use({col:[66,64,62]},()=>{at(0,.12,0,0,()=>post(0,0,-.1,.1,.31,.31,18));use({col:[140,130,112],to:'detail'},()=>post(0,0,.22,.224,.16,.16,16))});
    else if(k==='chair')use({col:hex('#a7794c')},()=>{for(const a of[-.2,.16])for(const b of[-.2,.16])box(a,0,b,a+.04,.42,b+.04,'fbrltu');box(-.22,.42,-.22,.22,.47,.22,'fbrltu');for(const a of[-.2,.16])box(a,.47,-.2,a+.04,.9,-.16,'fbrltu');box(-.2,.7,-.2,.2,.86,-.17,'fbrltu')});
    else use({to:'detail'},()=>{const c=stopData('trash').first.brush.map(hex);for(let j=0;j<11;j++){pen.col=any(c);at((R()-.5)*.16,.05+R()*.24,(R()-.5)*.16,R()*TAU,()=>box(-.42,-.018,-.018,.42,.018,.018,'fbrltu'),0,(R()-.5)*.5)}})})});
  use({grp:GR.truck},()=>{const wheel=(x,z,r=.3)=>at(x,r,z,0,()=>{use({col:[58,54,52]},()=>post(0,0,-.09,.09,r,r,20));use({col:hex('#e6dac4'),to:'detail'},()=>post(0,0,.09,.1,r*.55,r*.55,14))},Math.PI/2);
    /* trailer: steel frame, timber sides */
    use({col:[62,64,64]},()=>{box(-1.45,.46,-.72,1.45,.54,.72,'fbrltu');box(1.45,.46,-.05,2.25,.52,.05,'fbrltu')});use({col:hex('#c99a5e')},()=>{box(-1.45,.54,-.72,1.45,.6,.72);for(const z of[-.72,.68])for(let i=0;i<3;i++)box(-1.45,.66+i*.17,z,1.45,.79+i*.17,z+.04,'fbrltu');for(let i=0;i<3;i++)box(-1.45,.66+i*.17,-.68,-1.41,.79+i*.17,.68,'fbrltu');for(let i=0;i<3;i++)box(1.41,.66+i*.17,-.68,1.45,.79+i*.17,.68,'fbrltu')});use({col:[62,64,64]},()=>{for(const x of[-1.43,-.02,1.37])for(const z of[-.76,.72])box(x,.5,z,x+.06,1.2,z+.04,'fbrltu')});
    wheel(-.25,.86);wheel(-.25,-.86);use({col:[62,64,64]},()=>box(-.66,.66,.76,.16,.7,.98,'fbrltu'));
    /* pickup, plain board like the furniture */
    at(4.55,0,0,0,()=>{box(-2.3,.42,-.86,2.35,.86,.86,'fbrltu');box(-2.3,.86,-.86,-.55,1.12,.86);box(-.55,.86,-.82,1.05,1.62,.82);box(1.05,.86,-.84,2.35,1.08,.84);use({col:GLASS,mat:5},()=>{box(-.4,1.12,.82,.25,1.52,.826,'f');box(.35,1.12,.82,.95,1.52,.826,'f')});wheel(-1.45,.82,.36);wheel(1.55,.82,.36);wheel(-1.45,-.82,.36);wheel(1.55,-.82,.36);use({col:hex('#b9ae98')},()=>box(2.35,.45,-.86,2.45,.62,.86,'fbrltu'))})});

  /* ---- the plan on the paper ---- */
  const seg2=(a,b,t,d=.2,w)=>line([a,b],t,d,w),arc=(x,z,r,a,b,t)=>{const p=[];for(let i=0;i<=14;i++){const q=mix(a,b,i/14);p.push([x+Math.cos(q)*r,z+Math.sin(q)*r])}line(p,t,.2,.014)};
  let k=0;for(const n in holes){const h=holes[n],t=.02+(k++%22)/22*.3,H=h.th/2,cut=[h.a0,...h.o.filter(o=>o[4]!=='win').flatMap(o=>[o[0],o[1]]),h.a1],P=(s,o)=>h.dir==='x'?[s,h.c+o]:[h.c+o,s];
    for(let i=0;i<cut.length;i+=2)for(const o of[-H,H])seg2(P(cut[i],o),P(cut[i+1],o),t,.18,.03);
    h.o.forEach(o=>{if(o[4]==='win'){for(const e of[-H*.3,H*.3])seg2(P(o[0],e),P(o[1],e),t+.12,.12,.012);seg2(P(o[0],-H),P(o[0],H),t+.12,.05);seg2(P(o[1],-H),P(o[1],H),t+.12,.05)}else{seg2(P(o[0],-H),P(o[0],H),t+.1,.05);seg2(P(o[1],-H),P(o[1],H),t+.1,.05);if(o[4]!=='arch'){const r=o[1]-o[0],q=P(o[0],0);if(h.dir==='x'){seg2(q,[q[0],q[1]+r],t+.16,.08,.02);arc(q[0],q[1],r,Math.PI/2,0,t+.2)}else{seg2(q,[q[0]-r,q[1]],t+.16,.08,.02);arc(q[0],q[1],r,Math.PI,Math.PI/2,t+.2)}}}})}
  /* furniture on the plan, thin */
  const rect=(x0,z0,x1,z1,t,w=.013)=>line([[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]],t,.22,w);
  rect(-5.0,3.55,-2.8,4.5,.3);rect(-4.4,2.4,-3.2,3.05,.32);rect(-6.9,-4.9,-1.21,-4.27,.3);rect(-5.0,-2.6,-2.9,-1.7,.34);rect(2.95,1.75,4.65,3.8,.33);rect(4.9,-.5,6.85,.9,.36);
  /* patios, yard, porch */
  rect(px0,pz0,px1,pz1,.3,.02);rect(-7.4,5.24,7.4,7.3,.24,.02);rect(-7.4,yz0,7.4,yz1,.36,.02);{const p=[[sx0,pz1],[sx1,pz1],[sx1,pz0]];for(let i=0;i<=10;i++){const t=-Math.PI/2-i/10*Math.PI/2;p.push([sx0+2.3+Math.cos(t)*2.3,pz0+2.3+Math.sin(t)*2.3])}p.push([sx0,pz1]);line(p,.32,.24,.02)}
  /* the lines run on past the walls, with ticks where they cross: an architect's sheet, without made-up numbers */
  const dim=(a,b,t)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;seg2([a[0]-ux*.3,a[1]-uz*.3],[b[0]+ux*.3,b[1]+uz*.3],t,.24,.013);for(const q of[a,b]){seg2([q[0]-.14,q[1]+.14],[q[0]+.14,q[1]-.14],t+.2,.05,.028)}};
  const run=(xs,z,t,e)=>{for(let i=1;i<xs.length;i++)dim([xs[i-1],z],[xs[i],z],t);xs.forEach(x=>seg2([x,z-e*.35],[x,z+e*1.1],t+.1,.14,.01))},runZ=(zs,x,t,e)=>{for(let i=1;i<zs.length;i++)dim([x,zs[i-1]],[x,zs[i]],t);zs.forEach(z=>seg2([x-e*.35,z],[x+e*1.1,z],t+.1,.14,.01))};
  runZ([-5.1,.2,5.1],-8.1,.3,.7);runZ([-5.1,-1.8,1.6,5.1],8.15,.33,-.7);runZ([-16.6,-10.5,-5.1],-8.1,.38,.5);runZ([-16.6,-10.5,-5.1],8.15,.38,-.5);run([-7.4,-.25,7.4],8.52,.36,0);
  line([[-15,11.78],[15,11.78]],.4,.4,.03);line([[-15,15.4],[15,15.4]],.42,.4,.03);for(let i=0;i<12;i++)line([[-14+i*2.4,13.65],[-12.8+i*2.4,13.65]],.5+i*.02,.1,.03);line([[-15,9.95],[-7.4,9.95]],.44,.2,.016);line([[7.4,9.95],[15,9.95]],.44,.2,.016);line([[-15,8.75],[-7.4,8.75]],.44,.2,.016);line([[7.4,8.75],[15,8.75]],.44,.2,.016);
  /* a property line, dash and dot, as on any site plan */
  for(const x of[-11.2,11.2])for(let i=0;i<14;i++){const z=-17.8+i*1.9;line([[x,z],[x,z+1.2]],.5,.2,.014);line([[x,z+1.5],[x,z+1.58]],.5,.2,.02)}for(let i=0;i<12;i++){const x=-11.2+i*1.9;line([[x,-17.8],[x+1.2,-17.8]],.5,.2,.014);line([[x+1.5,-17.8],[x+1.58,-17.8]],.5,.2,.02)}
  /* trees seen from above, the way plans show them */
  for(const[x,z,r]of[[-9.6,-7.4,1.4],[9.7,-1.0,1.3],[-6.2,-14.9,1.3],[6.0,-15.2,1.2],[9.0,6.6,.7],[-9.3,4.9,.8]]){const p=[];for(let i=0;i<=26;i++){const a=i/26*TAU,q=r*(1+(i%2?.07:-.05));p.push([x+Math.cos(a)*q,z+Math.sin(a)*q])}line(p,.46,.3,.018);for(let i=0;i<7;i++){const a=i/7*TAU+.3;line([[x+Math.cos(a)*r*.2,z+Math.sin(a)*r*.2],[x+Math.cos(a)*r*.75,z+Math.sin(a)*r*.75]],.6,.12,.01)}}
}
/* names on the paper: [room, x, z, letter height, from when] */
const NAMES=[['living',-4,1.4,.5,.16],['kitchen',-4,-2.9,.5,.2],['bed1',3.8,2.7,.44,.22],['bed2',3.8,-.4,.44,.24],['bed3',3.8,-3.5,.44,.26],['patio',3.9,-7.6,.5,.3],['stamped',-4,-7.6,.5,.3],['yard',0,-13.4,.62,.34],
  ['porch',-2.7,7.92,.4,.3],['trash',-10.2,10.8,.5,.5],['yard',-10.3,-13.4,.5,.55],['living',-10.4,2.4,.46,.5],['kitchen',-10.4,-2.4,.46,.5],['bed1',10.1,3.3,.46,.5],['bed2',10.1,.6,.46,.52],['bed3',10.1,-3.4,.46,.54]];
/* trees and bushes, cut from card and inked: clumps of leaves with an edge of little bows, two flat tones, the line heavier underneath */
function cards(){
  const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.lineJoin=x.lineCap='round';x.strokeStyle=D0.ink;
  /* one bowed edge around an oval, always the same for the same seed. g: how large the bows are */
  const edge=(cx,cy,rx,ry,seed,g)=>{const r=rng(seed),A=[];let a=r()*.5;const a0=a,at=t=>[cx+Math.cos(t)*rx*(1+.07*Math.sin(t*3+seed)),cy+Math.sin(t)*ry*(1+.06*Math.sin(t*2+seed*2))];while(a<a0+TAU-g*.55){A.push(at(a));a+=g*(.55+r()*.95)}
    x.beginPath();x.moveTo(...A[0]);A.forEach((p,i)=>{const q=A[(i+1)%A.length],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,l=Math.hypot(q[0]-p[0],q[1]-p[1]),u=(mx-cx)/rx,v=(my-cy)/ry,m=Math.hypot(u,v)||1;x.quadraticCurveTo(mx+u/m*l*.62,my+v/m*l*.62,...q)});x.closePath()};
  const clump=(cx,cy,rx,ry,seed,g,lit='#f6eedd',dim='#dacbb1')=>{
    x.fillStyle=D0.ink;edge(cx+1.2,cy+2.4,rx+1,ry+1.6,seed,g);x.lineWidth=5.5;x.fill();x.stroke();edge(cx,cy,rx,ry,seed,g);x.fillStyle=dim;x.fill();x.save();x.clip();
    /* the light falls from the left. Where it ends the edge is inked here and there, as if with a brush */
    edge(cx-rx*.15,cy-ry*.26,rx*.98,ry*.86,seed+40,g*.9);x.fillStyle=lit;x.fill();x.setLineDash([rx*.42,rx*.62,rx*.24,rx*.5,rx*.13,rx*.7]);x.lineDashOffset=rx*(seed%5)*.3;x.lineWidth=2.6;x.stroke();x.setLineDash([]);x.restore()};
  /* a tree of the dry country: thin forked trunk, flat layers of leaves with sky between them */
  const limb=(p,w)=>{for(const[l,s]of[[7,D0.ink],[0,'#dccbab']]){x.strokeStyle=s;p.forEach(([a,b,q,k=1])=>{x.lineWidth=w*k+l;x.beginPath();x.moveTo(...a);x.quadraticCurveTo(...b,...q);x.stroke()})}x.strokeStyle=D0.ink};
  limb([[[246,512],[252,430],[214,364]],[[214,364],[178,306],[112,236],.7],[[222,378],[262,318],[262,150],.76],[[238,420],[312,366],[408,216],.66],[[300,366],[330,300],[336,170],.42]],18);
  clump(412,214,80,42,21,.4,'#efe5d1','#d2c3a8');clump(110,236,86,42,22,.38,'#efe5d1','#d2c3a8');clump(182,156,108,56,23,.33);clump(356,148,104,56,24,.34);clump(262,84,124,60,25,.3);
  /* a low bush */
  x.save();x.beginPath();x.rect(512,0,512,251);x.clip();clump(626,200,90,58,26,.36,'#efe5d1','#d2c3a8');clump(910,196,90,64,27,.36,'#efe5d1','#d2c3a8');clump(706,150,96,82,28,.32);clump(836,164,96,78,31,.31);clump(764,216,88,46,30,.34);x.restore();x.lineWidth=5;x.beginPath();x.moveTo(548,250);x.lineTo(990,250);x.stroke();
  return c}
/* the room names, set once per language */
function lettering(env){
  const c=document.createElement('canvas');c.width=1024;c.height=1024;const x=c.getContext('2d');x.fillStyle='#fff';x.textBaseline='middle';x.textAlign='center';const at={},ids=[...new Set(NAMES.map(n=>n[0]))];
  ids.forEach((id,i)=>{const k='house_r_'+id;let t=env.T(k);if(!t||t===k){const s=stopData(id);t=D0.words&&D0.words[k]?D0.words[k].en:s.title?s.title.en:id}let f=64;x.font=env.font(f);const w=x.measureText(t).width;if(w>470){f=64*470/w;x.font=env.font(f)}const X=i%2*512+256,Y=(i>>1)*90+45;x.fillText(t,X,Y);at[id]=[(X-250)/1024,(Y-42)/1024,(X+250)/1024,(Y+42)/1024]});
  return{c,at}}
/* ---------- the walk: where the camera stands at every stop, and what moves when ---------- */
const STOPS=D0.stops.map(s=>({id:s.id,photo:s.photo,pair:!!s.pair,more:s.more||[]})),NST=STOPS.length,ix=Object.fromEntries(STOPS.map((s,i)=>[s.id,i]));
const HUNG=D0.stops.map(s=>s.photo?(s.hang||[s.photo]):[]),DEG=Math.PI/180;
/* a: the work. what we look at, turn and tilt in degrees, metres across the screen on an upright phone and on a wide screen.
   b: the photo. turn and tilt, and how it sits in the free part of a phone: 0 at the top, 1 at the bottom.
   down: the walls that have to go for this view. up: the furniture that is there. sway: how far one may look around.
   whole: the house from outside, all of it. The words lie beside it, not on it */
const WALK={
  plan:{a:{p:[0,.9,.6],yaw:24,tilt:24},b:{p:[0,1.6,1.8],yaw:12,tilt:14},down:'',up:'cook bedA bedB bedC patio',roof:1,whole:1},
  porch:{a:{p:[1.5,1.42,5.1],yaw:7,tilt:5,w:[3.7,7.4]},b:{yaw:3,tilt:3,sit:.5},down:'',up:'cook bedA bedB bedC patio',roof:1,sway:.6},
  living:{a:{p:[-4.3,.62,2.5],yaw:9,tilt:27,w:[5.2,7.9]},b:{yaw:3,tilt:10,sit:.1},down:'SL SM SR porch',up:'cook bedA bedB bedC patio'},
  tv:{a:{p:[-3.6,1.3,.6],yaw:-15,tilt:8,w:[4.3,6.4]},b:{yaw:-3,tilt:5,sit:.4},down:'SL SM SR porch',up:'sofa cook bedA bedB bedC patio'},
  kitchen:{a:{p:[-4.05,1.62,-4.7],yaw:9,tilt:7,w:[2.9,6.0]},b:{yaw:3,tilt:5,sit:.15},down:'SL SM SR porch LK',up:'cook bedA bedB bedC patio'},
  hall:{a:{p:[-.25,1.42,-3.0],yaw:0,tilt:7,w:[3.2,5.4]},b:{yaw:1.5,tilt:3,sit:.5},down:'SL SM SR porch',up:'cook bedA bedB bedC patio',sway:.3},
  bed1:{a:{p:[3.8,1.72,2.0],yaw:-7,tilt:6,w:[4.3,6.9]},b:{yaw:-2.5,tilt:3,sit:1},down:'SL SM SR porch LH',up:'bedA bedB bedC patio'},
  bed2:{a:{p:[3.8,1.2,-1.4],yaw:8,tilt:11,w:[4.9,7.4]},b:{yaw:3,tilt:6,sit:.1},down:'SL SM SR porch LH P12 H1',up:'bedB bedC patio'},
  bed3:{a:{p:[3.8,.62,-3.35],yaw:-8,tilt:28,w:[4.8,7.6]},b:{yaw:-3,tilt:8,sit:.3},down:'SL SM SR porch LH P12 H1 P23 H2 E1 E2',up:'bedC patio'},
  patio:{a:{p:[3.8,.55,-8.1],yaw:8,tilt:22,w:[6.1,9.6]},b:{yaw:3,tilt:9,sit:.1},down:'SL SM SR porch LH P12 H1 P23 H2 E1 E2 E3 N3 NB B3 HB KB KH NK W2',up:'patio frame'},
  stamped:{a:{p:[-3.7,.5,-8.1],yaw:-8,tilt:24,w:[6.1,9.6]},b:{yaw:-3,tilt:9,sit:.1},down:'SL SM SR porch LH P12 H1 P23 H2 E1 E2 E3 N3 NB B3 HB KB KH NK W2 W1 LK',up:'patio frame'},
  yard:{a:{p:[-.9,.7,-14.4],yaw:7,tilt:18,w:[6.4,10.4]},b:{yaw:2.5,tilt:7,sit:.1},down:'SL SM SR porch LH P12 H1 P23 H2 E1 E2 E3 N3 NB B3 HB KB KH NK W2 W1 LK',up:'yard'},
  trash:{a:{p:[.35,1.0,11.4],yaw:-7,tilt:22,w:[5.6,9.4]},b:{yaw:3,tilt:5,sit:.4},down:'',up:'',roof:1},
  whole:{a:{p:[0,1.7,2.2],yaw:-18,tilt:13},b:{p:[0,1.7,2.2],yaw:-24,tilt:15},down:'',up:'patio',roof:1,whole:1}};
/* how high the crane goes on the way from one stop to the next: extra tilt, and how many times further back */
const CRANE=[[0,0],[17,.75],[0,.12],[13,.45],[16,.8],[18,.75],[14,.35],[8,.25],[8,.25],[4,.3],[4,.25],[20,1.9],[6,.25]];
/* how far a visitor may turn the view by dragging, 1 is 15 degrees: less in narrow rooms, and hardly at all on the way from one room to the next */
function swayAt(at){const n=cl(Math.floor(at),0,NST-1),f=at-n,a=WALK[STOPS[n].id].sway||1,b=WALK[STOPS[Math.min(n+1,NST-1)].id].sway||1;return f<.5?a*(1-smooth(seg(f,0,.4))):b*smooth(seg(f,.65,1))}
/* walls that duck for a moment while the camera swings over them */
const DUCK={4:['LH','KH'],5:['H1','H2','LH']};
const DOWN=STOPS.map(s=>{const a=new Uint8Array(WL.length);WALK[s.id].down.split(' ').forEach(k=>{if(k)a[wl[k]]=1});return a}),DUCKS=STOPS.map((s,n)=>{const a=new Uint8Array(WL.length);(DUCK[n]||[]).forEach(k=>{a[wl[k]]=1});return a}),UP=STOPS.map(s=>WALK[s.id].up.split(' '));

const shapeOf=key=>D0.photos[key].shape,FRAME=.034,NONE=[0,0,0,0],four=(o,a,b,c,d)=>{o[0]=a;o[1]=b;o[2]=c;o[3]=d};
/* when the photo in a frame makes way for the next one, for frames with one, two or three */
const TURN=[[],[.58],[.36,.76]],HANGS=STOPS.map((s,n)=>{const h=HANG[s.id];return HUNG[n].map((k,i)=>h[0].length?h[i]:h)});
const newShot=()=>({key0:null,key1:null,a0:0,a1:1,k:0,x:0,y:0,z:0,w:0,h:0,ra:new Float32Array(4),rb:new Float32Array(4)}),shot=newShot(),seen=newShot();
/* the frame at a stop: its photo or photos, how far the change from one to the next has come, and the frame's own size */
function hangAt(n,wk,o=shot){
  const list=HUNG[n];if(!list.length){o.key0=o.key1=null;return o}
  const H=HANGS[n][0];o.x=H[0];o.y=H[1];o.z=H[2];
  if(STOPS[n].pair){ /* the before knows where it lies in the after, so the two line up. The frame has the before's shape first, without its empty strip if it has one, and opens up to the after's */
    const key=list[0],m=D0.photos[key],R=m.rect,Z=m.hide||NONE,a=m.shape,W0=Math.min(H[3],H[4]*a),H0=W0/a,rw=R[2]-R[0],rh=R[3]-R[1],e=inOut(seg(wk,.7,.86)),x0=mix(R[0]+rw*Z[0],0,e),y0=mix(R[1]+rh*Z[1],0,e),w=mix(rw*(1-Z[0]-Z[2]),1,e),h=mix(rh*(1-Z[1]-Z[3]),1,e);
    o.key0=o.key1=key;o.a0=0;o.a1=1;o.k=smooth(seg(wk,.1,.7));o.w=w*W0;o.h=h*H0;o.x+=(x0+w/2-.5)*W0;o.y-=(y0+h/2-.5)*H0;four(o.rb,x0,y0,w,h);four(o.ra,(x0-R[0])/rw,(y0-R[1])/rh,w/rw,h/rh);return o}
  /* one or more photos, one after the other in the same place */
  const c=list.length-1,tm=TURN[c];let i=0;while(i<c&&wk>tm[i]+.1)i++;
  const q=i<c?seg(wk,tm[i],tm[i]+.1):0,j=Math.min(i+1,c),k0=list[i],k1=list[j],A=HANGS[n][i],B=HANGS[n][j],e=smooth(q),s0=shapeOf(k0),s1=shapeOf(k1),w0=Math.min(A[3],A[4]*s0),w1=Math.min(B[3],B[4]*s1),h0=w0/s0,h1=w1/s1;
  o.x=mix(A[0],B[0],e);o.y=mix(A[1],B[1],e);o.key0=k0;o.key1=k1;o.a0=o.a1=1;o.k=q;o.w=mix(w0,w1,e);o.h=mix(h0,h1,e);four(o.ra,.5-.5*o.w/w0,.5-.5*o.h/h0,o.w/w0,o.h/h0);four(o.rb,.5-.5*o.w/w1,.5-.5*o.h/h1,o.w/w1,o.h/h1);return o}

/* the part of the screen the words leave free. The page can say it itself (words), else these are good guesses */
const area={n:0,W:0,H:0,dp:1,x:0,y:0,bare:0,w:0,h:0,side:0,tall:1,words:null};
function free0(W,H){
  const a=area;if(a.W===W&&a.H===H)return a;a.n++;a.W=W;a.H=H;const f=a.words?a.words():null,t=f&&f.top,b=f&&f.bottom;a.tall=f?f.tall:W/H<.95?1:0;
  if(a.tall){a.x=0;a.y=t||Math.max(104,H*.17);a.bare=f&&f.bare||a.y;a.w=W;a.h=H-a.y-(b||Math.max(192,H*.287))}else{ /* side: where the words end on the right, as the style sheet sets them */
    a.side=Math.max(W*.3,W<800||H<=480?W*.31+26:Math.max(W*.25,250)+58);a.x=Math.max(W*.35,a.side+W*.03);a.y=a.bare=t||H*.085;a.w=W-a.x-24;a.h=H-a.y-(b||H*.055)}return a}
/* where the free part begins at a stop: a little higher in rooms that need no before/after marker */
const topAt=n=>STOPS[n].pair?area.y:area.bare;
const lens=(W,H)=>free0(W,H).tall?W*1.56:Math.min(H*1.36,W*.86);
/* a pose is 8 numbers: x y z of what we look at, turn, tilt, log of the distance, and where that point lands on the screen.
   spread: how far some points reach on the screen from a pose, as left, right, top, bottom */
const reach=new Float64Array(4),HOUSE=[-7.4,5.5,.6,7.4,5.5,.6],PIC=new Float64Array(12);for(const x of[-7.8,7.8])for(const z of[-6.2,8.2])HOUSE.push(x,0,z,x,2.9,z);
function spread(pts,o,f){
  const cy=Math.cos(o[3]),sy=Math.sin(o[3]),ct=Math.cos(o[4]),st=Math.sin(o[4]),d=Math.exp(o[5]);let a=1e9,b=-1e9,t=1e9,u=-1e9;
  for(let i=0;i<pts.length;i+=3){const x=pts[i]-o[0],y=pts[i+1]-o[1],z=pts[i+2]-o[2],q=x*sy+z*cy,s=f/(d-y*st-q*ct),X=(x*cy-z*sy)*s,Y=(q*st-y*ct)*s;if(X<a)a=X;if(X>b)b=X;if(Y<t)t=Y;if(Y>u)u=Y}
  reach[0]=a+o[6];reach[1]=b+o[6];reach[2]=t+o[7];reach[3]=u+o[7];return reach}
/* the corners of a photo's frame */
function rim(h){for(let i=0;i<4;i++){PIC[i*3]=h.x+(i&1?1:-1)*(h.w/2+FRAME);PIC[i*3+1]=h.y+(i&2?1:-1)*(h.h/2+FRAME);PIC[i*3+2]=h.z+.044}return PIC}
/* stand as far back as it takes for the points to fill no more than w by h of the screen */
function standBack(pts,o,f,w,h){o[5]=3.4;o[6]=o[7]=0;for(let k=0;k<9;k++){spread(pts,o,f);o[5]+=Math.log(Math.max((reach[1]-reach[0])/w,(reach[3]-reach[2])/h))}return spread(pts,o,f)}
/* the two ends of the camera's move at a stop, worked out once for each size of screen */
function shots(n,W,H){
  const S=WALK[STOPS[n].id],R=free0(W,H);if(S.n===R.n)return S;S.n=R.n;const f=lens(W,H),Y=topAt(n),RH=R.h+R.y-Y,A=S.A||(S.A=new Float64Array(8)),B=S.B||(S.B=new Float64Array(8)),p=S.b.p||hangAt(n,1,seen);
  /* upright screens have height to spare: look down more on the whole house, and it gets bigger */
  const more=S.whole&&R.tall?6:0;A[0]=S.a.p[0];A[1]=S.a.p[1];A[2]=S.a.p[2];A[3]=S.a.yaw*DEG;A[4]=(S.a.tilt+more)*DEG;B[3]=S.b.yaw*DEG;B[4]=(S.b.tilt+more)*DEG;
  if(S.whole){B[0]=p[0];B[1]=p[1];B[2]=p[2];for(const o of[A,B]){const e=standBack(HOUSE,o,f,R.w*.95,RH*.95);o[6]=R.x+(R.w-e[0]-e[1])/2;o[7]=Y+(RH-e[2]-e[3])/2}return S}
  A[5]=Math.log(f/(R.tall?W/S.a.w[0]:W*.9/S.a.w[1]));A[6]=R.x+R.w/2;A[7]=Y+RH/2+(R.tall?0:H*.02);
  /* the photo as large as it goes: nearly the whole width of a phone, just under half of a wide screen, and never larger than the sharpest copy we have */
  B[0]=p.x;B[1]=p.y;B[2]=p.z;const e=standBack(rim(p),B,f,Math.min(W*(R.tall?.935:.465),D0.photos[p.key1].px[0]/R.dp*(1+2*FRAME/p.w)),R.tall?RH-4:Math.min(H*.79,RH)),tall=(e[3]-e[2])/2;B[6]=(R.tall?W/2:R.x+R.w*.52)-(e[0]+e[1])/2;B[7]=R.tall?Y+2+(RH-4-e[3]+e[2])*S.b.sit-e[2]:cl(H*(.5-(.5-S.b.sit)*.17),Y+tall,Y+RH-tall)-(e[2]+e[3])/2;return S}
function poseAt(n,wk,W,H,out){
  const S=shots(n,W,H),k=S.whole?smooth(wk):inOut(seg(wk,.62,.97));for(let i=0;i<8;i++)out[i]=mix(S.A[i],S.B[i],k);
  /* a photo is always whole on the screen and clear of the title: while the camera moves in, the view gives way rather than cut it */
  if(!S.whole){const e=spread(rim(hangAt(n,wk,seen)),out,lens(W,H));out[6]+=Math.max(0,(area.tall?W*.02:area.side+W*.03)-e[0])-Math.max(0,e[1]-W*.98);out[7]+=Math.max(0,topAt(n)+(area.tall?2:0)-e[2])}return out}
const pA=new Float64Array(8),pB=new Float64Array(8);
function poseFor(at,work,W,H,out){
  const n=cl(Math.floor(at),0,NST-1),f=at-n;poseAt(n,work[n],W,H,pA);if(f<=0||n===NST-1){for(let i=0;i<8;i++)out[i]=pA[i];return out}
  poseAt(n+1,work[n+1],W,H,pB);const k=inOut(f)*.45+smooth(f)*.55,q=Math.sin(Math.PI*k),c=CRANE[n];for(let i=0;i<8;i++)out[i]=mix(pA[i],pB[i],k);out[4]+=c[0]*DEG*q*q;out[5]+=Math.log(1+c[1]*q*q);return out}

/* ---------- what everything is doing right now ---------- */
const QV=new Float32Array(32),DV=new Float32Array(24),GV=new Float32Array(288);
/* put a moving part somewhere, or out of sight. The same sums as place(), straight into the list the shader reads */
function put(g,x,y,z,ry=0,rx=0,rz=0,s=1){
  const o=(g-1)*12,a=Math.cos(ry),b=Math.sin(ry),c=Math.cos(rx),d=Math.sin(rx),e=Math.cos(rz),f=Math.sin(rz);GV[o]=(a*e+b*d*f)*s;GV[o+1]=(b*d*e-a*f)*s;GV[o+2]=b*c*s;GV[o+3]=x;GV[o+4]=c*f*s;GV[o+5]=c*e*s;GV[o+6]=-d*s;GV[o+7]=y;GV[o+8]=(a*d*f-b*e)*s;GV[o+9]=(b*f+a*d*e)*s;GV[o+10]=a*c*s;GV[o+11]=z}
const hide=g=>{const o=(g-1)*12;GV.fill(0,o,o+12);GV[o+7]=-60};
const world={spin:0,turned:0,roof:1,day:1,lamp:new Float32Array(16),moving:false,calm:false};
/* this frame: the stop we come from, the one we go to, how early things leave and how late they come */
const now={n:0,n1:0,early:0,late:0,at:0,up:1,work:null};
const job=id=>now.work[ix[id]],part=(id,a,b)=>seg(now.work[ix[id]],a,b),near1=(id,r=1)=>cl(1-Math.abs(now.at-ix[id])/r);
const show=k=>{const a=UP[now.n].indexOf(k)>=0,b=UP[now.n1].indexOf(k)>=0;return a&&b?1:a?1-now.early:b?now.late:0};
function setWorld(at,work,rise,dt,lanes){
  const n=cl(Math.floor(at),0,NST-1),n1=Math.min(NST-1,n+1),f=at-n,early=smooth(seg(f,0,.36)),late=smooth(seg(f,.56,.98)),L=world.lamp;now.n=n;now.n1=n1;now.early=early;now.late=late;now.at=at;now.up=rise;now.work=work;
  /* walls go down early and come up late, so the camera always has room */
  for(let i=1;i<WL.length;i++){const a=DOWN[n][i],b=DOWN[n1][i],up=((1-a)*(1-b)+(1-a)*b*(1-early)+a*(1-b)*late)*(DUCKS[n][i]?Math.max(1-early,late):1),r=smooth(seg(rise,.36+(i*7%12)/12*.2,.64+(i*7%12)/12*.2));DV[i]=(1-up*r)*(WH-.1)+(1-r)*.3}
  DV[wl.ground]=(1-smooth(seg(rise,.4,.78)))*1.3;
  const r1=seg(rise,.55,.95);
  QV[Q.one]=1;QV[Q.slab]=seg(rise,.24,.48);QV[Q.back]=seg(rise,.36,.82);QV[Q.garden]=seg(rise,.55,1);QV[Q.curb]=part('trash',.12,.72);
  QV[Q.living]=part('living',.02,.66);QV[Q.trimA]=part('living',.62,.82);QV[Q.sofa]=show('sofa')*r1;
  QV[Q.tv]=part('tv',.02,.14);QV[Q.tiles]=part('kitchen',.08,.74);QV[Q.cook]=show('cook')*r1;
  QV[Q.hall]=part('hall',.03,.72);QV[Q.hallTrim]=part('hall',.66,.86);
  QV[Q.bed1]=part('bed1',.02,.5);QV[Q.bedA]=show('bedA')*r1;QV[Q.bed2]=part('bed2',.02,.5);QV[Q.trimB]=part('bed2',.44,.76);QV[Q.bedB]=show('bedB')*r1;
  QV[Q.bed3]=part('bed3',.02,.68);QV[Q.trimC]=part('bed3',.62,.82);QV[Q.bedC]=show('bedC')*(at>7.5&&at<8.6?part('bed3',.66,.85):1)*r1;
  QV[Q.coat]=part('patio',.1,.72);QV[Q.patio]=show('patio')*r1;QV[Q.stamp]=part('stamped',.1,.72);
  /* a phone sees only the middle of the yard: the edge of the work is quick outside the picture and takes its time inside */
  const yd=part('yard',.1,.72);QV[Q.yard]=area.tall?yd<.1?yd*2:yd>.9?1-(1-yd)*3.4:mix(.2,.66,(yd-.1)/.8):yd;
  QV[Q.bush]=(1-seg(Math.abs(at-ix.stamped),.3,.55))*r1;QV[Q.sign]=Math.max(1-seg(Math.abs(at-ix.yard),.3,.5),1-seg(Math.abs(at-ix.trash),.3,.5))*r1;
  QV[Q.porch]=part('porch',.03,.3);const glow=part('porch',.3,.52);QV[Q.glow]=smooth(glow);
  /* evening comes while he puts up the lanterns, and again at the end */
  const dusk=smooth(part('porch',.1,.36))*smooth(near1('porch')),end=smooth(seg(at,NST-1.6,NST-1))*.55,lit=.95*glow*(.35+.65*Math.max(dusk,end));world.day=1-.5*Math.max(dusk,end*.7);
  L[0]=-1.02;L[1]=1.62;L[2]=5.42;L[3]=lit;L[4]=.55;L[5]=1.62;L[6]=5.42;L[7]=lit;
  L[8]=-4.1;L[9]=1.5;L[10]=-4.5;L[11]=.22*QV[Q.tiles]*near1('kitchen');L[12]=3.8;L[13]=2.7;L[14]=2.95;L[15]=.2*part('bed1',.7,.8)*near1('bed1');
  /* the roof: off like a lid, back at the end */
  const a=WALK[STOPS[n].id].roof?1:0,b=WALK[STOPS[n1].id].roof?1:0,z=(a&&b?1:a?1-smooth(seg(f,.02,.62)):b?smooth(seg(f,.3,.92)):0)*outC(seg(rise,.7,1));world.roof=z;
  z<=.001?hide(GR.roof):put(GR.roof,0,(1-z)*9,(1-z)*-1.5,0,(1-z)*-.12);
  /* the TV: the arm goes on its plate, the screen comes down onto it, and then it swings out. From then on it goes where its wall goes */
  const hung1=part('tv',.24,.44),low=DV[wl.LK];
  if(job('tv')<=.12||low>2.6){hide(GR.armA);hide(GR.armB);hide(GR.tv)}
  else{const g=back(part('tv',.12,.24),1.4),s=smooth(part('tv',.46,.78)),ph=mix(.1,1.02,s),X=-2.62,Y=1.32-low,Z=.3,ez=Z+.42*Math.sin(ph);
    put(GR.armA,X,Y,Z,-ph,0,0,g);put(GR.armB,X+.42*Math.cos(ph)*g,Y,Z+(ez-Z)*g,ph-Math.PI,0,0,g);hung1<=0?hide(GR.tv):put(GR.tv,X,Y+(1-back(hung1,.9))*2.4,ez+.42*Math.sin(ph)+.04,-.5*smooth(part('tv',.56,.84)),0,(1-hung1)*(1-hung1)*.12)}
  /* the ceiling fan drops into place and starts to turn. It winds down when nobody has touched anything for a while */
  const from6=at-ix.bed1,drop=from6<-.6?0:1-smooth(seg(from6,.05,.4)),fd=part('bed1',.5,.66)*drop*seg(rise,.75,1),fy=2.57+(1-back(fd,1.2))*2.6;QV[Q.fan]=(fd>0?1:Math.min(1,drop*part('bed1',.44,.54)))*r1;
  const rest=world.calm?7:45,sp=fd>=1?smooth(part('bed1',.66,.85))*(1-smooth(seg(world.turned,rest,rest+2.5))):0;world.turned=fd>=1?world.turned+dt:0;world.spin=(world.spin+dt*sp*4.6)%TAU;world.moving=sp>0&&drop>0;
  if(fd<=0){hide(GR.fan);hide(GR.blades)}else{put(GR.fan,3.8,fy,2.95);put(GR.blades,3.8,fy+.06,2.95,world.spin+job('bed1')*2)}
  /* the paint rollers follow their lanes */
  rollerAt(GR.roller,lanes.hall,QV[Q.hall],'hall');rollerAt(20,lanes.bed1,QV[Q.bed1],'bed1');rollerAt(21,lanes.bed2,QV[Q.bed2],'bed2');rollerAt(22,lanes.patio,QV[Q.coat],'patio');
  /* the rake walks across the yard with the edge of the work */
  const v=QV[Q.yard];v<=0||v>=1||rise<.95||Math.abs(at-ix.yard)>.6?hide(GR.rake):put(GR.rake,-7.5+16.28*v,PAPER+.06+Math.max(0,Math.cos(v*34))*.12,-13.2+Math.sin(v*34)*.9,-.25);
  /* the trailer comes, is loaded, and goes */
  const come=seg(at,ix.trash-.55,ix.trash-.08),go=part('trash',.68,.99),tx=mix(-17,0,outC(come))+go*go*17,gone=go>=1||rise<.9;come<=0||gone?hide(GR.truck):put(GR.truck,TRAIL.x+tx,PAPER+Math.sin(tx*3)*.006,TRAIL.z);
  for(let i=0;i<JUNK.length;i++){const j=JUNK[i];if(gone){hide(j.g);continue}const t=part('trash',.1+i*.046,.26+i*.046),e=smooth(t);put(j.g,mix(j.x,j.tx,e)+(t>=1?tx:0),mix(j.y,j.ty+PAPER,e)+Math.sin(Math.PI*t)*1.25,mix(j.z,j.tz,e),j.r+t*2.2,0,0,smooth(seg(rise,.9,1)))}
}
function rollerAt(g,list,v,id){
  if(!list||v<=0||v>=1||now.up<.95||Math.abs(now.at-ix[id])>.6)return hide(g);
  let i=0;while(i<list.length-1&&v>=list[i+1].t0)i++;const l=list[i],a=cl((v-l.t0)/l.t1),y=l.up?mix(l.y0,l.y1,a):mix(l.y1,l.y0,a),q=l.n;
  l.floor?put(g,l.p[0],l.p[1],l.p[2]-y,0,-Math.PI/2):put(g,l.p[0]+q[0]*.004,y,l.p[2]+q[2]*.004,q[2]>.5?0:q[0]>0?Math.PI/2:-Math.PI/2)}
/* ---------- drawing it ---------- */
/* no model rather than a broken one: an old phone that can't read the shaders gets null, and the page keeps the comic book */
window.TKHouse=(canvas,env)=>{try{return view(canvas,env)}catch(e){if(window.console)console.warn('model house:',e);return null}};
function view(canvas,env){
  const o={alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'};let two=true,gl=canvas.getContext('webgl2',o);if(!gl){two=false;gl=canvas.getContext('webgl',o)||canvas.getContext('experimental-webgl',o)}if(!gl)return null;
  if(!two&&(!gl.getExtension('OES_standard_derivatives')||!gl.getExtension('OES_element_index_uint')||gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)<100))return null;
  const low0=env.low(),SH=two&&!low0,phone=Math.min(innerWidth,innerHeight)<700;
  const vhead=two?'#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\n':'',fhead=two?'#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n#define varying in\n#define texture2D texture\nout vec4 OUT;\n':'#extension GL_OES_standard_derivatives:enable\nprecision highp float;\n#define OUT gl_FragColor\n';
  function program(vs,fs,at,defs=''){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vhead+vs],[gl.FRAGMENT_SHADER,fhead+defs+fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
    at.forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error(gl.getProgramInfoLog(p));const u={};for(let i=0,k=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<k;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return{p,u}}
  const AT=['p','c','e','n','k','f','t','h'],SD=SH?'#define SHADOWS\n':'';
  const body=program(VS_BODY,FS_BODY,AT,SD),hull=program(VS_BODY,FS_BODY,AT,'#define HULL\n'),paper=program(VS_PAPER,FS_PAPER,['p'],SD),dark=SH&&program(VS_DARK,FS_DARK,AT),line=program(VS_LINE,FS_LINE,['p','e','t']),nearP=program(VS_NEAR,FS_NEAR,['p','b','i']),photo=program(VS_PHOTO,FS_PHOTO,['p','c']);
  /* ---- the model, once ---- */
  const m=maker();buildHouse(m,low0);
  const buf=(data,kind=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();gl.bindBuffer(kind,b);gl.bufferData(kind,data,gl.STATIC_DRAW);return b};
  let vb,ib,lb,lib,nb,qb,pb,nLine=0,nNear=0,wordsTex=null,cardTex,grainTex,nearTex,nearFb,darkTex,darkFb;
  const NW=416,NH=640,SZ=phone?1024:2048,Ls=m.lists,SOLID=[0,Ls.solid.length],DETAIL=[SOLID[1],Ls.detail.length],LEAF=[SOLID[1]+DETAIL[1],Ls.leaf.length];
  function upload(){
    vb=buf(m.bytes());const all=new Uint32Array(LEAF[0]+LEAF[1]);all.set(Ls.solid);all.set(Ls.detail,DETAIL[0]);all.set(Ls.leaf,LEAF[0]);ib=buf(all,gl.ELEMENT_ARRAY_BUFFER);
    const q=[];m.near.forEach(([x,z,w,d,wall,prog,tall])=>{for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])q.push(a,b,x,z,w,d,wall,prog,tall,0)});nb=buf(new Float32Array(q));nNear=q.length/10;
    qb=buf(new Float32Array([-60,60,60,60,60,-60,-60,60,60,-60,-60,-60]));
    /* a flat box for the photo: front, and four sides */
    const f=[],face=(a,b,c,d,n)=>[a,b,c,a,c,d].forEach(v=>f.push(...v,...n));face([-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[0,0,1]);face([1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1],[1,0,0]);face([-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,0,0]);face([-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1],[0,1,0]);face([-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[0,-1,0]);pb=buf(new Float32Array(f));
    letters();
    /* a small sheet of cloudy grain that repeats: r clouds, g finer ones, b streaks, a dust */
    const N=256,g=new Uint8Array(N*N*4),R=rng(3),A=clouds(N,4,4,5,R),B=clouds(N,9,9,4,R),C=clouds(N,3,24,4,R);for(let i=0;i<N*N;i++){g[i*4]=cl((A[i]-.5)*1.7+.5)*255;g[i*4+1]=cl((B[i]-.5)*1.7+.5)*255;g[i*4+2]=cl((C[i]-.5)*1.9+.5)*255;g[i*4+3]=R()*255}
    grainTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,grainTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,g);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    cardTex=picture(cards(),1);
    nearTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,nearTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,NW,NH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);clamp(gl.LINEAR);nearFb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,nearFb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,nearTex,0);
    if(SH){darkTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,darkTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SZ,SZ,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);clamp(gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);darkFb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,darkFb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,darkTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);ready=true;stood=NaN}
  const clamp=f=>{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)};
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic'),sharp=aniso?Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):0;
  /* pictures go up with their first row at the top; mips keep them calm when small */
  function picture(src,pre){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!pre);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);const w=src.width,h=src.height,mip=two||(!(w&(w-1))&&!(h&(h-1)));clamp(mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(mip)gl.generateMipmap(gl.TEXTURE_2D);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,sharp);return t}
  function letters(){
    if(wordsTex)gl.deleteTexture(wordsTex);const l=lettering(env);wordsTex=picture(l.c,1);
    const v=[],i=[];let n=0;for(const s of m.lines){const a=s.q;for(let k=0;k<4;k++)v.push(a[k][0],PAPER+.004,a[k][1],s.u[k],k===0||k===3?s.g:-s.g,s.L,0,s.t0,s.t1,s.wd,0);i.push(n,n+1,n+2,n,n+2,n+3);n+=4}
    NAMES.forEach(([id,x,z,h,t])=>{const u=l.at[id],w=h*500/84*1.12,d=h*1.12;[[-1,1,0,3],[1,1,2,3],[1,-1,2,1],[-1,-1,0,1]].forEach(([a,b,p,q])=>v.push(x+a*w/2,PAPER+.004,z+b*d/2,u[p],u[q],0,0,t,0,0,1));i.push(n,n+1,n+2,n,n+2,n+3);n+=4});
    if(lb){gl.deleteBuffer(lb);gl.deleteBuffer(lib)}lb=buf(new Float32Array(v));lib=buf(new Uint32Array(i),gl.ELEMENT_ARRAY_BUFFER);nLine=i.length}

  /* ---- his photos: this room's and the next one's, let go when they're far behind ---- */
  const pics=new Map(),names=[new Map(),new Map()],nameOf=(key,a)=>{let s=names[a].get(key);if(!s){s=key+a;names[a].set(key,s)}return s};
  function getPic(key,after){
    const id=nameOf(key,after),src=env.photo(key,after);let o=pics.get(id);if(!src)return o||null;
    if(!o||o.src!==src){const t=picture(limit(src),0);if(o){gl.deleteTexture(o.t);o.t=t;o.src=src}else{o={t,src,key,fade:0};pics.set(id,o)}}return o}
  /* phones never need more than 1280 across */
  let shrink=null;function limit(src){const w=src.width||src.naturalWidth,h=src.height||src.naturalHeight,k=(phone?1280:2400)/Math.max(w,h*(phone?.8:1));if(k>=1)return src;if(!shrink)shrink=document.createElement('canvas');shrink.width=Math.round(w*k);shrink.height=Math.round(h*k);const c=shrink.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(src,0,0,shrink.width,shrink.height);return shrink}
  function tidy(at){pics.forEach((o,id)=>{let far=9;for(let i=0;i<NST;i++)if(HUNG[i].indexOf(o.key)>=0)far=Math.min(far,Math.abs(at-i));if(far>1.55){gl.deleteTexture(o.t);pics.delete(id)}})}

  /* the next room's photos go to the graphics card while this room's job is still going on, one a frame, so the walk over there stays smooth */
  const ALL=HUNG.map((l,i)=>l.flatMap(k=>STOPS[i].pair?[[k,0],[k,1]]:[[k,1]]));
  function ahead(n){if(n<NST)for(const[k,a]of ALL[n])if(!pics.has(nameOf(k,a))){getPic(k,a);return}}
  let W=1,H=1,DP=1,ready=false,tidied=-9,stood=NaN,risen=0;const cam=new Float64Array(8),VP=new Float32Array(16),P=new Float32Array(16),V=new Float32Array(16),SM=new Float32Array(16),SM1=new Float32Array(16),eye=[0,0,0],zone=new Float32Array(6);
  /* where the light comes from, and which way is right and up as the light sees it */
  const LD=(()=>{const v=[-.56,.80,.47],l=Math.hypot(...v);return v.map(a=>a/l)})(),LR=(()=>{const a=[LD[2],0,-LD[0]],l=Math.hypot(...a);return a.map(v=>v/l)})(),LU=[LD[1]*LR[2]-LD[2]*LR[1],LD[2]*LR[0]-LD[0]*LR[2],LD[0]*LR[1]-LD[1]*LR[0]];
  function size(w,h,dp){W=w;H=h;DP=area.dp=dp;area.W=0;area.words=env.free?()=>env.free():null;const a=Math.max(1,Math.round(w*dp)),b=Math.max(1,Math.round(h*dp));if(canvas.width!==a||canvas.height!==b){canvas.width=a;canvas.height=b}}
  const row=(m4,i,a,b,c,d)=>{m4[i]=a;m4[i+4]=b;m4[i+8]=c;m4[i+12]=d};
  function camera(at,work,look){
    poseFor(at,work,W,H,cam);const n=cl(Math.floor(at),0,NST-1),A=WALK[STOPS[n].id],B=WALK[STOPS[Math.min(n+1,NST-1)].id],s=swayAt(at),yaw=cam[3]-(look?look.x:0)*15*DEG*s,tilt=cl(cam[4]+(look?look.y:0)*8*DEG*s,.02,1.3),d=Math.exp(cam[5]),F=lens(W,H);
    const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt),ux=-sy*st,uz=-cy*st,bx=sy*ct,bz=cy*ct,ex=cam[0]+bx*d,ey=cam[1]+st*d,ez=cam[2]+bz*d;eye[0]=ex;eye[1]=ey;eye[2]=ez;
    /* right, up and towards us */
    row(V,0,cy,0,-sy,sy*ez-cy*ex);row(V,1,ux,ct,uz,-(ux*ex+ct*ey+uz*ez));row(V,2,bx,st,bz,-(bx*ex+st*ey+bz*ez));row(V,3,0,0,0,1);
    const N=Math.max(.25,d*.06),FR=Math.max(90,d*5);P.fill(0);P[0]=2*F/W;P[5]=2*F/H;P[8]=1-2*cam[6]/W;P[9]=2*cam[7]/H-1;P[10]=-(FR+N)/(FR-N);P[11]=-1;P[14]=-2*FR*N/(FR-N);mul4(VP,P,V);
    /* where the words lie, in dots counted from below and from the left */
    const R=free0(W,H),k=smooth(at-n),w=mix(A.whole?1:0,B.whole?1:0,k),y=mix(topAt(n),topAt(Math.min(n+1,NST-1)),k);if(R.tall){zone[0]=(H-y-24)*DP;zone[1]=(H-y+8)*DP;zone[2]=(H-R.y-R.h-8)*DP;zone[3]=(H-R.y-R.h+34)*DP;zone[4]=-9;zone[5]=-8}else{zone[0]=9e6;zone[1]=9.1e6;zone[2]=-9;zone[3]=-8;zone[4]=(R.side-w*.5*W)*DP;zone[5]=(R.side+(.115-w*.5)*W)*DP}return d}
  const px=[0,0];
  const toScreen=(x,y,z)=>{const w=VP[3]*x+VP[7]*y+VP[11]*z+VP[15];px[0]=((VP[0]*x+VP[4]*y+VP[8]*z+VP[12])/w*.5+.5)*W;px[1]=(.5-(VP[1]*x+VP[5]*y+VP[9]*z+VP[13])/w*.5)*H};
  function setLight(R){ /* the sun looks at the part of the model we're looking at, in steps of whole dots so the shadows don't crawl */
    const st=2*R/SZ,cx=cam[0],cz=cam[2],a=Math.round((LR[0]*cx+LR[2]*cz)/st)*st,b=Math.round((LU[0]*cx+LU[1]*.8+LU[2]*cz)/st)*st,Z=42;
    row(SM1,0,LR[0]/R,LR[1]/R,LR[2]/R,-a/R);row(SM1,1,LU[0]/R,LU[1]/R,LU[2]/R,-b/R);row(SM1,2,-LD[0]/Z,-LD[1]/Z,-LD[2]/Z,(LD[0]*cx+LD[2]*cz)/Z);row(SM1,3,0,0,0,1);for(let i=0;i<16;i++)SM[i]=SM1[i]*.5;SM[3]=SM[7]=SM[11]=0;SM[12]+=.5;SM[13]+=.5;SM[14]+=.5;SM[15]=1}
  const UB=gl.UNSIGNED_BYTE,FL=gl.FLOAT,BY=gl.BYTE,WIRE=[3,FL,0,0, 3,FL,0,12, 4,FL,0,24, 4,BY,1,40, 4,UB,1,44, 4,UB,0,48, 4,UB,0,52, 4,BY,1,56];
  const wire=()=>{gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);for(let i=0;i<8;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,WIRE[i*4],WIRE[i*4+1],WIRE[i*4+2]===1,m.STR,WIRE[i*4+3])}};
  const only=n=>{for(let i=0;i<8;i++)i<n?gl.enableVertexAttribArray(i):gl.disableVertexAttribArray(i)};
  const run=r=>gl.drawElements(gl.TRIANGLES,r[1],gl.UNSIGNED_INT,r[0]*4);
  /* now and then a computer's graphics card loses one drawing, and a whole wall or photo is gone for a moment. So there everything solid is asked for twice.
     What is there already is nearer or as near, so the second time costs next to nothing */
  const sure=go=>{go();if(!phone){gl.depthFunc(gl.LESS);go();gl.depthFunc(gl.LEQUAL)}};
  const moves=u=>{gl.uniform4fv(u.Q,QV);gl.uniform4fv(u.D,DV);if(u.G)gl.uniform4fv(u.G,GV)};
  const tex=(i,t,u)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);if(u)gl.uniform1i(u,i)};
  const lightUp=u=>{gl.uniform3fv(u.L,LD);gl.uniform1f(u.day,world.day);gl.uniform4fv(u.lamp,world.lamp);tex(1,nearTex,u.near0);if(SH){gl.uniformMatrix4fv(u.SM,false,SM);tex(2,darkTex,u.dark);gl.uniform1f(u.far0,1.35/SZ)}};
  const INK=new Float32Array(hex(D0.ink).map(v=>v/255)),box={x:0,y:0,w:0,h:0},corners=[0,0,0,0,0,0,0,0];let hung=0,melt=0;
  /* the wall each photo hangs on, so that it goes down with it */
  const ON=STOPS.map(s=>wl[{porch:'SR',living:'LK',tv:'LK',kitchen:'NK',hall:'HB',bed1:'P12',bed2:'P23',bed3:'N3'}[s.id]]||0);
  function draw(s){
    if(gl.isContextLost())return false;if(!ready)upload();
    const at=cl(s.at,0,NST-1),rise=s.rise==null?1:s.rise,dt=s.dt||.016,n0=Math.floor(at),f=at-n0,IN=n0===ix.living?.32:.5,/* the living room's two photos hang on the same wall, so the second one comes sooner */n=f<IN-.07?n0:n0+1;let more=false;world.calm=env.low();
    /* going back into the paper, the photos are let go as soon as they are out of sight: the comic needs the memory */
    const gone=rise<risen&&rise<.84;risen=rise;if(gone){pics.forEach(o=>gl.deleteTexture(o.t));pics.clear()}
    free0(W,H);setWorld(at,s.work,rise,dt,m.lanes);const d=camera(at,s.work,s.look);
    /* one photo at a time: the last one goes, in printed dots, before the next one is printed on its wall */
    const h=hangAt(n,s.work[n]);let A=null,B=null,up=0,fA=0,fB=0;
    if(h.key0&&!gone){up=(n===n0?1-seg(f,.04,Math.min(.3,IN-.08)):seg(f,IN,IN+.34))*seg(rise,.84,1);h.y-=DV[ON[n]];A=getPic(h.key0,h.a0);if(h.k>0||h.key1!==h.key0||h.a0!==h.a1)B=getPic(h.key1,h.a1);if(HUNG[n].length>2&&s.work[n]>.1)env.photo(HUNG[n][2],1);
      if(A){fA=fadeOf(A,dt);if(fA<1)more=true}if(B&&B!==A){fB=fadeOf(B,dt);if(fB<1)more=true}else fB=fA}
    /* on the move even the photo gives way to the words */
    const pass=n===n0?smooth(seg(f,.02,.1)):1-smooth(seg(f,.8,.97));
    if(Math.abs(at-tidied)>.5){tidied=at;tidy(at)}else if(!gone&&f<.02&&s.work[n]>.3)ahead(n+1);hung=up;
    const lw=.75*DP,R=cl(W/H<.95?d*.95:d*1.05,7,19);

    /* soft marks and shadows, unless everything stands where it stood */
    let sum=R*7.13+cam[0]*3.7+cam[2]*11.1+up*5.3+h.y*2.9+h.w;for(let i=0;i<32;i++)sum+=QV[i]*(i+1.37);for(let i=0;i<24;i++)sum+=DV[i]*(i*.73+41);for(let i=0;i<288;i++)sum+=GV[i]*(i*.31+.77);const still=sum===stood;stood=sum;
    if(!still){gl.bindFramebuffer(gl.FRAMEBUFFER,nearFb);gl.viewport(0,0,NW,NH);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);gl.useProgram(nearP.p);moves(nearP.u);only(3);gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.vertexAttribPointer(0,2,gl.FLOAT,false,40,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,40,8);gl.vertexAttribPointer(2,4,gl.FLOAT,false,40,24);gl.drawArrays(gl.TRIANGLES,0,nNear);gl.disable(gl.BLEND)}
    if(SH&&!still){setLight(R);gl.bindFramebuffer(gl.FRAMEBUFFER,darkFb);gl.viewport(0,0,SZ,SZ);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);gl.useProgram(dark.p);gl.uniformMatrix4fv(dark.u.VP,false,SM1);moves(dark.u);tex(3,cardTex,dark.u.card);wire();run(SOLID);run(LEAF);
      melt=0;if(up>0)drawPhoto(SM1,h,up,1,null,null,0,0,1);gl.disable(gl.POLYGON_OFFSET_FILL)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    /* while the house still lies under the paper, the paper has to hide it before it can be seen itself */
    if(rise<1){gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.ONE);sheet(lw,rise);gl.disable(gl.BLEND)}
    /* the model */
    model(body,0,lw);lightUp(body.u);tex(3,cardTex,body.u.card);tex(0,grainTex,body.u.grain);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);sure(()=>{run(SOLID);run(DETAIL)});gl.disable(gl.CULL_FACE);sure(()=>run(LEAF));
    melt=pass;if(up>0){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);drawPhoto(VP,h,grow(up),up,A,B,fA,fB,lw);gl.disable(gl.BLEND)}
    /* the outline: the same shapes a hair larger, inside out, in ink */
    model(hull,lw*1.6,lw);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);sure(()=>run(SOLID));gl.cullFace(gl.BACK);gl.disable(gl.CULL_FACE);
    /* the paper around it, and the plan on that */
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);sheet(lw,rise);
    gl.depthMask(false);gl.useProgram(line.p);gl.uniformMatrix4fv(line.u.VP,false,VP);gl.uniform1f(line.u.draw,rise>=1?9:rise*1.75);gl.uniform1f(line.u.ink,lw*1.1);gl.uniform1f(line.u.fade,mix(.62,.92,world.day));gl.uniform4f(line.u.zone,zone[0],zone[1],zone[2],zone[3]);gl.uniform2f(line.u.aside,zone[4],zone[5]);tex(3,wordsTex,line.u.words);only(3);gl.bindBuffer(gl.ARRAY_BUFFER,lb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,lib);gl.vertexAttribPointer(0,3,gl.FLOAT,false,44,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,44,12);gl.vertexAttribPointer(2,4,gl.FLOAT,false,44,28);gl.drawElements(gl.TRIANGLES,nLine,gl.UNSIGNED_INT,0);gl.depthMask(true);gl.disable(gl.BLEND);
    /* where the photo is on the screen */
    box.x=box.y=box.w=box.h=0;if(up>.3){const w=(h.w/2+FRAME)*grow(up),v=(h.h/2+FRAME)*grow(up);let a=1e9,b=1e9,c=-1e9,e=-1e9;for(let i=0;i<4;i++){toScreen(h.x+(i===1||i===2?w:-w),h.y+(i<2?v:-v),h.z+.05);corners[i*2]=px[0];corners[i*2+1]=px[1];a=Math.min(a,px[0]);b=Math.min(b,px[1]);c=Math.max(c,px[0]);e=Math.max(e,px[1])}box.x=a;box.y=b;box.w=c-a;box.h=e-b}
    return more||world.moving}
  function sheet(lw,rise){gl.useProgram(paper.p);gl.uniformMatrix4fv(paper.u.VP,false,VP);gl.uniform1f(paper.u.ink,lw*1.2);gl.uniform1f(paper.u.solid,smooth(cl(rise*3)));gl.uniform4f(paper.u.zone,zone[0],zone[1],zone[2],zone[3]);gl.uniform2f(paper.u.aside,zone[4],zone[5]);lightUp(paper.u);only(1);gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);sure(()=>gl.drawArrays(gl.TRIANGLES,0,6))}
  function model(g,grow,lw){const u=g.u;gl.useProgram(g.p);gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform3f(u.hull,grow,2/canvas.width,2/canvas.height);gl.uniform1f(u.ink,lw);gl.uniform3fv(u.inkc,INK);gl.uniform4f(u.zone,zone[0],zone[1],zone[2],zone[3]);gl.uniform2f(u.aside,zone[4],zone[5]);moves(u);wire()}
  const fadeOf=(o,dt)=>{if(o.fade<1)o.fade=Math.min(1,o.fade+dt/.35);return smooth(o.fade)};
  /* e: its size, show: how much of it is printed already */
  const grow=up=>.93+.07*outC(up);
  function drawPhoto(M,h,e,show,A,B,fA,fB,lw){
    const u=photo.u;gl.useProgram(photo.p);gl.uniform1f(u.show,show);gl.uniformMatrix4fv(u.VP,false,M);gl.uniform4f(u.at0,h.x,h.y,h.z+.022,0);gl.uniform4f(u.size0,(h.w/2+FRAME)*e,(h.h/2+FRAME)*e,.022,FRAME*e);gl.uniform4fv(u.ra,h.ra);gl.uniform4fv(u.rb,h.rb);gl.uniform4f(u.has,fA,fB,0,melt);gl.uniform4f(u.zone,zone[0],zone[1],zone[2],zone[3]);gl.uniform2f(u.aside,zone[4],zone[5]);gl.uniform4f(u.wipe,h.k,.02,0,0);gl.uniform1f(u.ink,lw);gl.uniform1f(u.sharp,-.6);gl.uniform3fv(u.inkc,INK);tex(4,A?A.t:grainTex,u.A);tex(5,B?B.t:grainTex,u.B);
    only(2);gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);sure(()=>gl.drawArrays(gl.TRIANGLES,0,30));gl.disable(gl.CULL_FACE)}
  /* rooms on the floor, for a tap on the model */
  const ROOMS=[['porch',-7.4,5.2,7.4,7.4],['living',-7,.2,-1.15,5.1],['kitchen',-7,-5.1,-1.15,.2],['hall',-1.15,-3.3,.65,5.1],['bed1',.65,1.6,7,5.1],['bed2',.65,-1.8,7,1.6],['bed3',.65,-5.1,7,-1.8],['patio',.4,-10.3,7.4,-5.1],['stamped',-7.4,-10.3,.4,-5.1],['yard',-7.6,-17,7.6,-10.3],['trash',-9,9.6,9,15.4]];
  function pick(x,y){
    if(hung>.9&&box.w){let inside=true;for(let i=0;i<4;i++){const j=(i+1)%4,ax=corners[i*2],ay=corners[i*2+1];if((corners[j*2]-ax)*(y-ay)-(corners[j*2+1]-ay)*(x-ax)<0)inside=false}if(inside)return{photo:true}}
    /* a ray from the eye through the finger to the floor */
    const F=lens(W,H),dx=(x-cam[6])/F,dy=(cam[7]-y)/F,qx=V[0]*dx+V[1]*dy-V[2],qy=V[4]*dx+V[5]*dy-V[6],qz=V[8]*dx+V[9]*dy-V[10];if(qy>=-.01)return null;const t=((world.roof>.5?1.4:0)-eye[1])/qy,X=eye[0]+qx*t,Z=eye[2]+qz*t,r=ROOMS.find(r=>X>=r[1]&&Z>=r[2]&&X<=r[3]&&Z<=r[4]);return r?{stop:ix[r[0]]}:null}
  function free(){pics.forEach(o=>gl.deleteTexture(o.t));pics.clear();shrink=null;if(!ready)return;[vb,ib,lb,lib,nb,qb,pb].forEach(b=>gl.deleteBuffer(b));[wordsTex,cardTex,grainTex,nearTex,darkTex].forEach(t=>t&&gl.deleteTexture(t));gl.deleteFramebuffer(nearFb);if(darkFb)gl.deleteFramebuffer(darkFb);wordsTex=lb=lib=null;ready=false;stood=NaN;canvas.width=canvas.height=1}
  return{stops:STOPS,size,draw,pick,photoBox:()=>({x:box.x,y:box.y,w:box.w,h:box.h}),language(){area.W=0;if(ready)letters()},free,info:()=>({corners:m.n,triangles:(LEAF[0]+LEAF[1])/3,lines:nLine/6,pics:pics.size,eye:eye.slice()})};
}
})();
