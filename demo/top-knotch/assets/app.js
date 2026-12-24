(function(){'use strict';
/* Small helpers shared by every scene. */
if(!Array.prototype.flatMap)Object.defineProperty(Array.prototype,'flatMap',{value:function(f){return[].concat.apply([],this.map(f))}});
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v, mix=(a,b,t)=>a+(b-a)*t, seg=(p,a,b)=>cl((p-a)/(b-a));
const smooth=t=>t*t*(3-2*t), outC=t=>1-(1-t)**3, inC=t=>t*t*t, inOut=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
const back=(t,c=1.7)=>1+(c+1)*(t-1)**3+c*(t-1)**2;
const TAU=Math.PI*2;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C={ink:'#000',paper:'#fff',amber:'#ffb000',orange:'#ff8f0a',red:'#e0301e',denim:'#17407f',night:'#0b1e46',tint:'#ffd66b',sky:'#1650a1',bp:'#1650a1',bpd:'#0d3877',deep:'#092b5e',navy:'#04142f'};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const poly=(c,p,close=1)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));if(close)c.closePath()};
const P2=s=>new Path2D(s);
const pts=a=>'M'+a.map(q=>q.join(' ')).join('L')+'Z';
/* how long a path is, so it can be drawn on like a pen stroke */
const _len=new Map(),_el=document.createElementNS('http://www.w3.org/2000/svg','path');
const plen=s=>{if(!_len.has(s)){_el.setAttribute('d',s);_len.set(s,_el.getTotalLength())}return _len.get(s)};
const pen=(c,s,t)=>{if(t<=0)return;const n=plen(s);c.setLineDash(t>=1?[]:[n*t,n]);c.stroke(P2(s));c.setLineDash([])};
/* halftone dots: size(x,y) returns 0..1 */
function dots(c,x0,y0,x1,y1,g,size,ang=.26){
  c.beginPath();const ca=Math.cos(ang),sa=Math.sin(ang),cx=(x0+x1)/2,cy=(y0+y1)/2,R=Math.hypot(x1-x0,y1-y0)/2+g;
  for(let v=-R;v<R;v+=g)for(let u=-R;u<R;u+=g){const x=cx+u*ca-v*sa,y=cy+u*sa+v*ca;
    if(x<x0-g||x>x1+g||y<y0-g||y>y1+g)continue;const r=size(x,y)*g*.72;if(r>.35){c.moveTo(x+r,y);c.arc(x,y,r,0,TAU)}}
  c.fill();
}
/* blueprint paper: fine squares, a stronger line every fifth */
function paper(c,x,y,w,h,g,ox=0,oy=0,a=1,fill=C.bp){
  if(fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.strokeStyle='#fff';
  for(const big of[0,1]){c.globalAlpha=(big?.26:.1)*a;c.lineWidth=big?1.15:.8;c.beginPath();const s=big?g*5:g;for(let u=x+((ox-x)%s+s)%s;u<x+w;u+=s){c.moveTo(u,y);c.lineTo(u,y+h)}for(let v=y+((oy-y)%s+s)%s;v<y+h;v+=s){c.moveTo(x,v);c.lineTo(x+w,v)}c.stroke()}c.restore();
}
/* Photos load only when a scene is about to need them, and are let go again afterwards. */
const PH=window.TK.photos, BASE=window.TK.base||'';
const bmp=new Map();let kick=()=>{};
/* how hard to push this device: sharp photos, canvas density, extras. Lowered on the fly if frames run slow. */
/* Apple devices don't say how much memory they have and may under-report their processor, so they're judged by age: iOS 16 or older is usually an older phone */
const QUAL=(()=>{const n=navigator,u=n.userAgent,m=n.deviceMemory||8,ap=/iP(hone|od|ad)|Mac OS X/.test(u),ios=/iP(hone|od|ad)/.test(u)?+(/ OS (\d+)_/.exec(u)||[0,99])[1]:99,c=ap?4:n.hardwareConcurrency||4,save=n.connection&&(n.connection.saveData||/2g|3g/.test(n.connection.effectiveType||'')),low=m<=2||c<=2,mid=(m<=4&&c<=6&&!!n.deviceMemory)||ios<17;return{mid,dpr:low?1.25:mid?2:3,hd:!low&&!mid&&!save&&devicePixelRatio*Math.max(innerHeight,innerWidth)>1100,bits:low?.4:mid?.7:1,low}})();
const photoUrl=(slug,hd)=>(window.TK_DATA&&window.TK_DATA[slug])||BASE+'assets/'+(hd?'hd/':'photos/')+slug+'.webp';
/* decode away from the thread that draws, so a photo arriving never drops a frame */
const fetchBmp=(url,ok,bad,soon)=>{if(!window.fetch||!window.createImageBitmap){viaImg(url,ok,bad,soon);return}fetch(url,soon?{priority:'low'}:{}).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>createImageBitmap(b)).then(ok,()=>viaImg(url,ok,bad,soon))};
/* the older way; a browser too old for WebP gets the JPEG copy */
const viaImg=(url,ok,bad,soon)=>{const im=new Image();if(soon)im.fetchPriority='low';im.onload=()=>(window.createImageBitmap?createImageBitmap(im).catch(()=>im):Promise.resolve(im)).then(ok);im.onerror=()=>{const j=url.replace(/(photos|hd)\/([^/]+)\.webp$/,'jpg/$2.jpg');if(j!==url)viaImg(j,ok,bad);else bad()};im.src=url};
/* give a picture's memory back now: iPhones keep it until much later otherwise, and reload the page when they run out */
const drop=im=>{if(!im)return;if(im.close)im.close();else if(im.getContext)im.width=im.height=0};
/* one light sheet with every photo at 96px lands first, so on a slow line a scene starts soft and sharpens, never empty */
const SMALL=96,COLS=9,smallAt=new Map();let smallIm=null;
{let i=0;for(const k in PH.pairs)for(const s of['-before','-after'])smallAt.set(PH.pairs[k].slug+s,i++);for(const k in PH.singles){smallAt.set(PH.singles[k].slug,i++);if(PH.singles[k].plan)smallAt.set(PH.singles[k].slug+'-plan',i++)}}
function startSmall(o){const i=smallAt.get(o.slug);if(!smallIm||o.ok||i==null)return;const a=canvas(SMALL*2,SMALL*2),b=canvas(SMALL*4,SMALL*4),up=(c,...q)=>{const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(...q)};
  up(a,smallIm,i%COLS*SMALL,(i/COLS|0)*SMALL,SMALL,SMALL,0,0,SMALL*2,SMALL*2);up(b,a,0,0,SMALL*4,SMALL*4);drop(a);o.im=b;o.w=o.h=SMALL*4;o.ok=o.lo=1}
if(/\blive\b/.test(document.documentElement.className))fetchBmp(photoUrl('_small'),b=>{smallIm=b;bmp.forEach(startSmall);kick()},()=>{});
/* then the normal version, then the sharp one when a scene asks for it and the device can take it */
const tries={};
/* while the comic's pages fly past, the soft versions will do; the real photos load once the reader slows down */
let flying=false;
function want(slug,hd,soon){
  let o=bmp.get(slug);
  if(!o){o={ok:0,lo:0,slug,im:null,go:0};bmp.set(slug,o);startSmall(o)}
  if(!o.go){if(!flying){o.go=1;fetchBmp(photoUrl(slug),b=>{if(o.hd===2||bmp.get(slug)!==o)return drop(b);const old=o.im;o.im=b;o.w=b.width;o.h=b.height;o.ok=1;o.lo=0;drop(old);tidyPhotos();kick()},()=>{o.err=1;kick();if((tries[slug]=(tries[slug]||0)+1)<5)setTimeout(()=>{if(bmp.get(slug)===o)bmp.delete(slug);kick()},3000)},soon)}}
  else if(hd&&o.ok&&!o.lo&&!o.hd&&QUAL.hd&&!window.TK_DATA){o.hd=1;fetchBmp(photoUrl(slug,1),b=>{if(bmp.get(slug)!==o)return drop(b);const old=o.im;o.im=b;o.w=b.width;o.h=b.height;o.hd=2;drop(old);tidyPhotos();kick()},()=>{o.hd=3})}
  o.used=performance.now();return o;
}
/* the ones not looked at for longest go first, until the rest fits in QUAL.hold bytes; what's on screen always stays */
const weigh=o=>o.im?o.w*o.h*4:0;
function tidyPhotos(){let sum=0;bmp.forEach(o=>{sum+=weigh(o)});if(!(sum>QUAL.hold))return;const now=performance.now(),old=[...bmp.values()].filter(o=>o.ok&&(!o.lo||!o.go)&&now-o.used>900).sort((a,b)=>a.used-b.used);for(const o of old){if(sum<=QUAL.hold)break;sum-=weigh(o);drop(o.im);o.ok=0;bmp.delete(o.slug)}}
/* state: 0 before, 1 finished, 2 blueprint drawing */
const slugOf=(key,state)=>PH.pairs[key]?PH.pairs[key].slug+(state?'-after':'-before'):PH.singles[key].slug+(state===2?'-plan':'');
const meta=key=>PH.pairs[key]||PH.singles[key];
/* The part of a picture (0..1) that fills a box of the given shape, looking at fx,fy. */
function viewFor(key,a,fx,fy,zoom=1,b=[0,0,1,1]){const m=meta(key),r=a/(m.w/m.h),bw=b[2]-b[0],bh=b[3]-b[1];let h=Math.min(bh,bw/r),w=h*r;w/=zoom;h/=zoom;const x=cl(fx-w/2,b[0],b[2]-w),y=cl(fy-h/2,b[1],b[3]-h);return[x,y,x+w,y+h]}
const mixV=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
/* Draw that part into a box. A before picture knows where it sits inside its after picture, so the two line up. */
function put(c,key,state,view,R,hd){
  const o=want(slugOf(key,state),hd&&meta(key).hd&&state!==2);if(!o.ok)return false;const s=PH.pairs[key]&&!state?PH.pairs[key].rect:[0,0,1,1],sx=R.w/(view[2]-view[0]),sy=R.h/(view[3]-view[1]);
  /* cut the source to what shows, phones dislike huge off-screen draws */
  const x0=Math.max(view[0],s[0]),y0=Math.max(view[1],s[1]),x1=Math.min(view[2],s[2]),y1=Math.min(view[3],s[3]);if(x1<=x0||y1<=y0)return true;
  const kx=o.w/(s[2]-s[0]),ky=o.h/(s[3]-s[1]);c.drawImage(o.im,(x0-s[0])*kx,(y0-s[1])*ky,(x1-x0)*kx,(y1-y0)*ky,R.x+(x0-view[0])*sx,R.y+(y0-view[1])*sy,(x1-x0)*sx,(y1-y0)*sy);return true;
}
/* The cover. One drawing, used three ways: the intro inks it, the first screen shows it, the last screen redraws it. */

/* ---------- masthead letters, 100 x 120 units, the O holds a little house ---------- */
const GLYPH={
T:[[[0,0],[100,0],[100,36],[69,36],[69,120],[31,120],[31,36],[0,36]]],
O:[[[22,0],[78,0],[100,22],[100,98],[78,120],[22,120],[0,98],[0,22]],[[50,28],[32,48],[32,86],[68,86],[68,48]]],
P:[[[0,0],[74,0],[98,22],[98,58],[74,80],[38,80],[38,120],[0,120]],[[38,30],[38,50],[60,50],[60,30]]],
K:[[[0,0],[38,0],[38,44],[60,0],[104,0],[72,58],[106,120],[62,120],[38,74],[38,120],[0,120]]],
N:[[[0,0],[36,0],[64,58],[64,0],[100,0],[100,120],[66,120],[36,60],[36,120],[0,120]]],
C:[[[22,0],[78,0],[100,22],[100,46],[63,46],[63,36],[37,36],[37,84],[63,84],[63,74],[100,74],[100,98],[78,120],[22,120],[0,98],[0,22]]],
H:[[[0,0],[37,0],[37,42],[63,42],[63,0],[100,0],[100,120],[63,120],[63,78],[37,78],[37,120],[0,120]]]};
const GW={T:100,O:100,P:98,K:104,N:100,C:100,H:100};
const glyph=ch=>GLYPH[ch].map(pts).join('');
function word(s,gap=9){let x=0;const o=[];for(const ch of s){if(ch===' '){x+=44;continue}o.push({ch,x,d:glyph(ch)});x+=GW[ch]+gap}return{l:o,w:x-gap}}

/* ---------- the hero, 1000 units tall, feet on y=1000 ---------- */
const F={
 hat:'M-68 84C-72 32-38 2 4 0C48 0 76 32 74 84Z',
 brim:'M-104 94C-92 80-72 73-60 73L74 73L84 90L78 99L-62 101L-100 106Z',
 face:'M-54 98L-57 116L-68 131L-57 137L-55 150L-47 170L-30 187L-4 191L26 179L48 151L55 98Z',
 neck:pts([[-28,178],[-36,216],[46,216],[42,158]]),
 torso:pts([[-32,196],[-66,206],[-130,226],[-170,246],[-162,328],[-168,352],[-150,412],[-118,472],[-102,512],[102,512],[118,472],[152,412],[170,350],[164,328],[174,242],[134,222],[66,204],[38,194]]),
 bib:pts([[-64,302],[62,302],[74,420],[92,520],[-92,520],[-76,420]]),
 strapL:pts([[-66,304],[-88,214],[-62,204],[-38,304]]), strapR:pts([[36,304],[64,203],[92,212],[64,304]]),
 pocket:pts([[-34,338],[32,338],[30,392],[-2,404],[-34,392]]),
 pencil:pts([[8,300],[18,296],[24,338],[12,338]]),
 legL:pts([[-106,532],[-138,612],[-148,690],[-133,762],[-152,816],[-148,872],[-138,922],[-72,930],[-70,872],[-62,816],[-56,764],[-38,690],[-4,606],[0,532]]),
 legR:pts([[0,532],[-4,606],[40,690],[68,764],[80,816],[90,872],[94,930],[160,922],[172,868],[174,812],[154,760],[162,690],[148,612],[108,532]]),
 bootL:pts([[-142,912],[-72,922],[-70,962],[-66,1000],[-216,1000],[-214,974],[-182,950],[-146,938]]),
 bootR:pts([[92,922],[164,912],[168,938],[204,950],[238,974],[240,1000],[90,1000],[90,962]]),
 belt:pts([[-106,502],[106,502],[110,546],[-110,546]]),
 buckle:pts([[-24,497],[24,497],[24,551],[-24,551]]),
 pouchL:pts([[-146,532],[-84,530],[-80,612],[-92,628],[-138,626],[-150,606]]),
 pouchR:pts([[88,530],[150,534],[156,606],[142,626],[98,628],[84,612]]),
 toolA:pts([[-132,478],[-116,478],[-114,532],[-134,532]]), toolB:pts([[112,470],[128,468],[132,532],[114,532]]),
 armR1:pts([[134,222],[180,236],[214,268],[230,320],[262,370],[290,418],[282,450],[244,444],[206,404],[176,362],[162,322]]),
 sleeveR:pts([[134,222],[180,236],[214,268],[230,320],[242,344],[178,372],[162,322]]),
 armR2:pts([[290,418],[284,452],[238,490],[172,530],[146,522],[142,486],[196,442],[238,404]]),
 gloveR:pts([[190,470],[140,474],[112,498],[114,540],[150,556],[196,516]]),
 up:pts([[-14,-40],[-42,-18],[-52,34],[-48,84],[-38,124],[-36,172],[32,172],[28,124],[30,70],[26,10],[16,-34]]),
 sleeve:pts([[-14,-40],[-42,-18],[-52,34],[-51,82],[31,88],[30,70],[26,10],[16,-34]]),
 fore:pts([[-36,-16],[-48,44],[-42,100],[-26,164],[24,164],[36,100],[38,44],[32,-16]]),
 glove:pts([[-36,146],[32,146],[30,180],[40,212],[32,250],[-4,264],[-36,250],[-46,212],[-38,180]]),
 handle:pts([[-12,-52],[12,-52],[14,40],[11,300],[-11,300],[-14,40]]),
 grip:pts([[-14,-56],[14,-56],[16,86],[-16,86]]),
 head:'M-34 264L32 264L40 276C92 272 142 296 168 350C140 330 104 326 62 336L52 368L-50 368L-58 344L-78 338L-78 364L-132 364L-132 272L-78 272L-78 292L-56 288Z',
};
/* light comes from behind and to the left: bright edge, a band of colour, then black */
function shade(c,d,base,pal,k=1,dx=10,dy=6){
  const p=P2(d);c.save();c.fillStyle=pal.rim;c.fill(p);c.clip(p);
  c.translate(dx*k,dy*k);c.fillStyle=base;c.fill(p);
  if(pal.core){c.translate(pal.band*k,8*k);c.fillStyle=pal.core;c.fill(p)}
  c.restore();if(pal.line){c.lineWidth=pal.lw;c.strokeStyle=pal.line;c.lineJoin='round';c.stroke(p)}
}
const COL={rim:'#ffe2a0',core:'#000',band:24,line:'#000',lw:5,hat:C.amber,shirt:'#e8edf6',skin:'#c07c48',jean:'#3b71c6',glove:C.orange,boot:'#8a5325',belt:'#a5662c',gold:C.amber,wood:'#d9a35c',steel:'#c8d2e2',cape:C.red,cape2:'#8e1409'};
/* the same figure as a drawing: white line on blueprint blue */
const INK=(b=>({rim:b,core:'#0f4189',band:30,line:'#fff',lw:4.5,hat:b,shirt:b,skin:b,jean:b,glove:b,boot:b,belt:b,gold:b,wood:b,steel:b,cape:b,cape2:'#12478f'}))(C.bp);
/* where the elbow goes for a given hand position */
function elbow(sx,sy,hx,hy,a,b){const d=Math.min(Math.hypot(hx-sx,hy-sy),a+b-.01),g=Math.atan2(hy-sy,hx-sx),k=Math.acos(cl((a*a+d*d-b*b)/(2*a*d),-1,1));return[sx+a*Math.cos(g+k),sy+a*Math.sin(g+k)]}
const limb=(c,x,y,x2,y2,f)=>{c.save();c.translate(x,y);c.rotate(Math.atan2(y2-y,x2-x)-Math.PI/2);f();c.restore()};
/* the cape, blown to the right; t moves the folds, up lifts it */
function capePts(t,up=0){
  const w=(i,a)=>Math.sin(t*1.7-i*.9)*a, top=[[-122,220],[-60,196],[64,194],[136,216]];
  const edge=[[236,268],[338,300],[452,318],[566,352],[688,356]].map((q,i)=>[q[0]+w(i,8+i*4),q[1]+w(i,6+i*7)-up*i*26]);
  const hem=[[640,430],[664,520],[556,540],[548,648],[430,640],[402,760],[286,732],[236,842],[128,790],[30,850],[-60,760]].map((q,i)=>[q[0]+w(5-i*.5,16-i),q[1]+w(5-i*.5,20-i*1.4)-up*(150-i*12)]);
  return{top,edge,hem};
}
function cape(c,t,up,pal){
  const{top,edge,hem}=capePts(t,up),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const out=new Path2D();out.moveTo(...top[0]);top.slice(1).forEach(q=>out.lineTo(...q));
  let pr=top[3];edge.forEach((q,i)=>{const n=edge[i+1];out.quadraticCurveTo(q[0],q[1],...(n?mid(q,n):q))});
  hem.forEach((q,i)=>{const a=i?hem[i-1]:edge[4],m=mid(a,q);out.quadraticCurveTo(m[0]-34,m[1]-26,q[0],q[1])});
  out.lineTo(-96,480);out.closePath();
  c.save();c.fillStyle=pal.cape;c.fill(out);c.clip(out);
  /* folds: long black wedges running from the shoulders to the hem */
  c.fillStyle=pal.core;const o=[70,214];
  for(let i=0;i<hem.length-1;i+=2){const a=hem[i],b=hem[i+1],m=mid(a,b);c.beginPath();c.moveTo(o[0]+i*-9,o[1]+i*10);c.quadraticCurveTo(mix(o[0],a[0],.6),mix(o[1],a[1],.5)-24,a[0]+6,a[1]+30);c.lineTo(m[0]+4,m[1]+40);c.quadraticCurveTo(mix(o[0],b[0],.6),mix(o[1],b[1],.62),o[0]+i*-9,o[1]+i*10);c.fill()}
  c.fillStyle=pal.cape2;for(let i=1;i<hem.length-1;i+=2){const a=hem[i],b=hem[i+1],m=mid(a,b);c.beginPath();c.moveTo(o[0]+20-i*8,o[1]+26+i*8);c.lineTo(a[0]+4,a[1]+26);c.lineTo(mix(a[0],m[0],.45),mix(a[1],m[1],.45)+20);c.fill()}
  c.restore();c.lineWidth=pal.lw;c.strokeStyle=pal.line;c.lineJoin='round';c.stroke(out);
  if(pal===COL){c.save();c.clip(out);c.lineWidth=9;c.strokeStyle='#ff9a6b';c.beginPath();c.moveTo(...top[3]);let q0=top[3];edge.forEach((q,i)=>{const n=edge[i+1];c.quadraticCurveTo(q[0],q[1],...(n?mid(q,n):q))});c.stroke();c.restore()}
}
/* lift 0 = hammer planted on the ridge, 1 = raised */
function heroBody(c,pal){
  const s=(d,k,o)=>shade(c,F[d],pal[k],{...pal,...o});
  s('armR1','skin');s('sleeveR','shirt');
  s('neck','skin',{band:14});
  s('torso','shirt',{band:34});
  s('legL','jean',{band:44});s('legR','jean',{band:30});
  s('bootL','boot');s('bootR','boot',{band:18});
  s('strapL','jean',{band:18});s('strapR','jean',{band:12});s('bib','jean',{band:58});
  s('pencil','gold',{band:60});c.lineWidth=pal.lw;c.strokeStyle=pal===COL?'#7fa6e6':'#fff';c.stroke(P2(F.pocket));
  s('toolA','red'in pal?'red':'gold',{band:60});s('toolB','wood',{band:60});
  s('belt','belt',{band:70});s('pouchL','belt',{band:26});s('pouchR','belt',{band:14});
  s('buckle','gold',{band:400});
  s('armR2','skin',{band:18});s('gloveR','glove',{band:26});
  c.save();c.translate(0,196);c.scale(1.2,1.2);c.translate(0,-196);s('face','skin',{band:20});s('hat','hat',{band:58});s('brim','hat',{band:96});
  c.lineWidth=pal.lw;c.strokeStyle=pal.line;c.stroke(P2('M-22 6C-30 30-32 54-32 74M22 4C32 28 36 52 36 74'));c.restore();
}
function heroArm(c,lift,pal){
  const s=(d,k,o)=>shade(c,F[d],pal[k],{...pal,...o});
  const sx=-168,sy=264,hx=-214-lift*58,hy=632-lift*300,e=elbow(sx,sy,hx,hy,166,214);
  limb(c,sx,sy,e[0],e[1],()=>{s('up','skin',{band:22});s('sleeve','shirt',{band:26})});
  c.save();c.translate(hx,hy);c.rotate(lift*.16);s('handle','wood',{band:8});s('grip','cape2',{band:12});s('head','steel',{band:120});c.restore();
  limb(c,e[0],e[1],hx,hy,()=>{s('fore','skin',{band:22});s('glove','glove',{band:32})});
}
function hero(c,{t=0,lift=0,pal=COL,up=0}={}){cape(c,t,up,pal);heroBody(c,pal);heroArm(c,lift,pal)}
/* every outline of the figure in drawing order, for the pen */
const penList=(()=>{const o=[],b=d=>o.push([F[d]]);['legL','legR','bootL','bootR','torso','bib','strapL','strapR','belt','pouchL','pouchR','buckle','pocket','sleeveR','armR1','armR2','gloveR'].forEach(b);for(const d of['face','hat','brim'])o.push([F[d],'h']);for(const d of['handle','head'])o.push([F[d],'w']);for(const d of['up','sleeve'])o.push([F[d],'u']);for(const d of['fore','glove'])o.push([F[d],'f']);
  o.push(['M136 216C320 290 520 340 688 356L640 430L664 520L556 540L548 648L430 640L402 760L286 732L236 842L128 790']);return o})();
function heroPen(c,t,lift){
  const sx=-168,sy=264,hx=-214-lift*58,hy=632-lift*300,e=elbow(sx,sy,hx,hy,166,214),n=penList.length;c.lineJoin=c.lineCap='round';
  penList.forEach(([d,g],i)=>{const q=seg(t,i/n*.62,i/n*.62+.38);if(q<=0)return;c.save();
    if(g==='h'){c.translate(0,196);c.scale(1.2,1.2);c.translate(0,-196)}else if(g==='w'){c.translate(hx,hy);c.rotate(lift*.16)}
    else if(g==='u'){c.translate(sx,sy);c.rotate(Math.atan2(e[1]-sy,e[0]-sx)-Math.PI/2)}else if(g==='f'){c.translate(e[0],e[1]);c.rotate(Math.atan2(hy-e[1],hx-e[0])-Math.PI/2)}
    pen(c,d,q);c.restore()});
}
const HAMMER_X=-214; /* where the head lands, in hero units */

/* ---------- the scene behind him ---------- */
const RIDGE1=[[0,.64],[.05,.56],[.1,.6],[.17,.40],[.21,.45],[.27,.24],[.31,.33],[.35,.29],[.41,.46],[.47,.41],[.53,.55],[.6,.50],[.68,.66],[.76,.61],[.86,.74],[.94,.70],[1,.78]];
const RIDGE2=[[0,.86],[.07,.72],[.13,.78],[.2,.62],[.26,.70],[.34,.74],[.44,.84],[.55,.80],[.64,.72],[.72,.60],[.77,.66],[.83,.48],[.88,.57],[.93,.50],[1,.62]];
function layout(W,H,SH){
  const port=W/SH<.95, k=port?Math.min(W/390,SH/600):Math.min(W/1440,SH/860);
  if(port){
    const z=(W-32)/word('KNOTCH').w, my=Math.max(54,SH*.078), mh=120*z*2+9*k;
    const foot=SH-Math.min(212*Math.max(.94,k),SH*.34), top=my+mh-30*k, hh=Math.max(foot-top,150);
    return{port,k,W,H,SH,foot,hs:hh/1000,hx:W*.47,sun:[W*.47+hh*.1,foot-hh*.52,hh*.6],mast:[{s:'TOP',x:16,y:my,z},{s:'KNOTCH',x:16,y:my+120*z+9*k,z}],
      strip:[W-16-150*k,my+mh+9*k,150*k,27*k],mt:[foot-hh*.62,foot+20]};
  }
  const w=word('TOP KNOTCH').w, z=Math.min((W-96)/w,SH*.2/120), my=Math.max(64,SH*.085), foot=SH*.70, top=my+120*z*.6, hh=foot-top, mx=(W-w*z)/2;
  return{port,k,W,H,SH,foot,hs:hh/1000,hx:W*.665,sun:[W*.665+hh*.1,foot-hh*.52,hh*.6],mast:[{s:'TOP',x:mx,y:my,z},{s:'KNOTCH',x:mx+(word('TOP').w+53)*z,y:my,z}],
    strip:[mx,my+120*z+30*k,268*k,48*k],mt:[foot-hh*.66,foot+20]};
}
/* the same cover on a printed page, 1000 x 1500 */
function pageLayout(){
  const W=1000,H=1500,k=2.5,z=(W-96)/word('KNOTCH').w,my=66,mh=120*z*2+24,foot=1268,hh=foot-(my+mh-66);
  return{port:true,page:true,k,W,H,SH:H,foot,hs:hh/1000,hx:462,sun:[462+hh*.1,foot-hh*.52,hh*.6],mast:[{s:'TOP',x:46,y:my,z},{s:'KNOTCH',x:46,y:my+120*z+24,z}],strip:[W-46-370,my+mh+26,370,66],mt:[foot-hh*.62,foot+40]};
}
const gridOf=L=>(L.port?19.5:25)*L.k;
function hatch(c,p,gap,al){ /* drafting hatch on the shaded side of a slope */
  c.save();poly(c,p);c.clip();const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),h=y1-y0;c.globalAlpha=al;c.beginPath();for(let x=x0-h;x<x1+h;x+=gap){c.moveTo(x,y1);c.lineTo(x+h*.75,y0)}c.stroke();c.restore()}
function draft(c,L){ /* the scene as an architect's drawing */
  const{W,H,k}=L,col=false,[sx,sy,sr]=L.sun,g=L.port?7*k:9*k,[m0,m1]=L.mt;
  paper(c,0,0,W,H,gridOf(L),L.hx,L.foot);
  if(col){ /* the sun, with print dots toward the bottom */
    c.beginPath();c.arc(sx,sy,sr,0,TAU);c.fillStyle=C.amber;c.fill();c.save();c.clip();c.fillStyle=C.tint;dots(c,sx-sr,sy-sr,sx+sr,sy+sr,g*1.05,(x,y)=>cl(.95-Math.hypot(x-sx+sr*.25,y-sy+sr*.42)/(sr*1.02)));c.fillStyle=C.orange;dots(c,sx-sr,sy-sr,sx+sr,sy+sr,g*1.05,(x,y)=>cl((y-sy+sr*.1)/(sr*1.05)));c.restore()}
  c.strokeStyle='#fff';c.lineWidth=(col?2.6:2)*k;c.beginPath();c.arc(sx,sy,sr,0,TAU);c.stroke();
  c.lineWidth=1*k;c.globalAlpha=.6;c.setLineDash([14*k,5*k,3*k,5*k]);c.beginPath();c.arc(sx,sy,sr*1.09,0,TAU);c.moveTo(sx-sr*1.3,sy);c.lineTo(sx-sr*1.02,sy);c.moveTo(sx+sr*1.02,sy);c.lineTo(sx+sr*1.3,sy);c.moveTo(sx,sy-sr*1.02);c.lineTo(sx,sy-sr*1.25);c.stroke();c.setLineDash([]);c.globalAlpha=1;
  /* two ridges of the Franklin Mountains, drawn as an elevation */
  const mh=m1-m0,sxm=L.port?1.9:1,off=L.port?-.34:0,line=(R,a,b)=>R.map(q=>[(q[0]*sxm+off)*W,m0+a+q[1]*mh*b]);
  const m=(R,a,b,fill,seed)=>{const p=line(R,a,b);c.beginPath();c.moveTo(-9,m1+99);p.forEach(q=>c.lineTo(...q));c.lineTo(W+9,m1+99);c.closePath();c.fillStyle=fill;c.fill();c.lineWidth=2*k;c.strokeStyle='#fff';c.lineJoin='round';c.stroke();
    c.save();c.clip();const r=rng(seed);c.lineWidth=1*k;p.forEach((q,i)=>{const n=p[i+1],b0=p[i-1];if(!n||(b0&&b0[1]<q[1]))return;const w=n[0]-q[0],d=mh*(.34+r()*.3);hatch(c,[q,[n[0],n[1]],[n[0]+w*.5,n[1]+d*.5],[q[0]+w*(1.1+r()*.4),q[1]+d*1.1],[q[0]+w*.55,q[1]+d*.72],[q[0]+w*.62,q[1]+d*.4],[q[0]+w*.1,q[1]+d*.46]],6*k,.5)});c.restore()};
  m(RIDGE1,0,.92,col?'#134791':C.bp,7);m(RIDGE2,mh*.12,.95,col?C.bpd:C.bp,21);
  /* the star on the mountain, made of lamps like the real one */
  {const x=(L.port?.115:.135)*W,y=m0+mh*(L.port?.60:.74),r=(L.port?17:25)*k;const v=[...Array(10)].map((_,i)=>{const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.42:r;return[x+Math.cos(a)*q,y+Math.sin(a)*q]});
   c.fillStyle=col?C.tint:'#fff';v.forEach((a,i)=>{const b=v[(i+1)%10];for(let j=0;j<3;j++){c.beginPath();c.arc(mix(a[0],b[0],j/3),mix(a[1],b[1],j/3),(L.port?1.4:1.9)*k,0,TAU);c.fill()}})}
  /* rooftops of the city */
  {const r=rng(5),base=L.foot+30*k;let x=-20*k;c.lineWidth=1.4*k;c.strokeStyle='#fff';while(x<W+20*k){const w=(26+r()*34)*k,h=(20+r()*30)*k,y=base-h-14*k;c.fillStyle=col?C.deep:C.bp;c.beginPath();c.moveTo(x,base);c.lineTo(x,y);if(r()>.42){c.lineTo(x+w/2,y-(9+r()*8)*k);c.lineTo(x+w,y)}else c.lineTo(x+w,y);c.lineTo(x+w,base);c.fill();c.stroke();
    if(r()>.35){const n=1+(r()>.5);for(let i=0;i<n;i++){const u=x+w*(.24+i*.32);if(col){c.fillStyle=C.amber;c.fillRect(u,y+5*k,4.4*k,6*k)}else c.strokeRect(u,y+5*k,4*k,5.5*k)}}x+=w+(r()*7-2)*k}}
}
function draftRoof(c,L){
  const{W,H,k,foot}=L,col=false;
  c.fillStyle=col?C.deep:C.bp;c.fillRect(-9,foot,W+18,H-foot+9);
  c.save();c.beginPath();c.rect(0,foot,W,H-foot);c.clip();
  /* shingles: rows get taller toward us, and fade out under the words */
  const r=rng(11);let y=foot+15*k,h=13*k,row=0;c.strokeStyle='#fff';
  while(y<H&&row<10){const a=1-row/10.5;c.globalAlpha=a*.5;c.lineWidth=1.2*k;c.beginPath();c.moveTo(0,y+h);c.lineTo(W,y+h);
    const w=h*2.3;for(let x=-w+(row%2)*w/2;x<W+w;x+=w){const j=(r()-.5)*w*.16,vx=(x-L.hx)*.1*(row+1)/9;c.moveTo(x+j+vx*.6,y);c.lineTo(x+j+vx,y+h-1)}c.stroke();y+=h;h*=1.2;row++}
  c.globalAlpha=1;c.restore();
  c.fillStyle=col?C.deep:C.bp;c.fillRect(-9,foot-2*k,W+18,16*k);c.fillStyle=col?C.amber:'#fff';c.fillRect(-9,foot-.4*k,W+18,2.6*k);
  c.fillStyle='rgba(255,255,255,.6)';for(let x=(L.hx%(34*k))-34*k;x<W;x+=34*k)c.fillRect(x,foot+4*k,1.3*k,9*k);
}
function backdrop(c,L,mode){ /* 'ink' is the drawing, 'col' is the finished comic: an El Paso sunset in print dots */
  if(mode!=='col')return draft(c,L);
  const{W,H,k,foot}=L,[sx,sy,sr]=L.sun,g=(L.port?7:9)*k,[m0,m1]=L.mt;
  c.fillStyle=C.amber;c.fillRect(0,0,W,H);
  c.fillStyle=C.orange;dots(c,0,0,W,foot,g,(x,y)=>cl(1.2-y/(foot*.74)));
  c.fillStyle='#f0541e';dots(c,0,0,W,foot*.6,g,(x,y)=>cl(.86-y/(foot*.42)));
  c.beginPath();c.arc(sx,sy,sr,0,TAU);c.fillStyle='#fff3cd';c.fill();c.save();c.clip();
  c.fillStyle=C.tint;dots(c,sx-sr,sy-sr,sx+sr,sy+sr,g*1.05,(x,y)=>cl((y-sy+sr*.62)/(sr*1.25)));c.fillStyle=C.amber;dots(c,sx-sr,sy,sx+sr,sy+sr,g*1.05,(x,y)=>cl((y-sy-sr*.12)/(sr*1.1)));c.restore();
  c.lineWidth=3*k;c.strokeStyle=C.navy;c.beginPath();c.arc(sx,sy,sr,0,TAU);c.stroke();
  /* two ridges of the Franklin Mountains */
  const mh=m1-m0,sxm=L.port?1.9:1,off=L.port?-.34:0,line=(R,a,b)=>R.map(q=>[(q[0]*sxm+off)*W,m0+a+q[1]*mh*b]);
  const m=(R,a,b,fill,sh,seed)=>{const p=line(R,a,b);c.beginPath();c.moveTo(-9,m1+99);p.forEach(q=>c.lineTo(...q));c.lineTo(W+9,m1+99);c.closePath();c.fillStyle=fill;c.fill();c.lineWidth=2.6*k;c.strokeStyle=C.navy;c.lineJoin='round';c.stroke();
    c.save();c.clip();c.fillStyle=sh;const r=rng(seed);p.forEach((q,i)=>{const n=p[i+1],b0=p[i-1];if(!n||(b0&&b0[1]<q[1]))return;const w=n[0]-q[0],d=mh*(.34+r()*.3);poly(c,[q,n,[n[0]+w*.5,n[1]+d*.5],[q[0]+w*(1.1+r()*.4),q[1]+d*1.1],[q[0]+w*.55,q[1]+d*.72],[q[0]+w*.62,q[1]+d*.4],[q[0]+w*.1,q[1]+d*.46]]);c.fill()});c.restore()};
  m(RIDGE1,0,.92,'#2a5fb4',C.denim,7);m(RIDGE2,mh*.12,.95,'#12336b',C.night,21);
  /* the star on the mountain, made of lamps like the real one */
  {const x=(L.port?.115:.135)*W,y=m0+mh*(L.port?.60:.74),r=(L.port?17:25)*k,v=[...Array(10)].map((_,i)=>{const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.42:r;return[x+Math.cos(a)*q,y+Math.sin(a)*q]});
   const gl=c.createRadialGradient(x,y,0,x,y,r*2.4);gl.addColorStop(0,'rgba(255,214,107,.45)');gl.addColorStop(1,'rgba(255,214,107,0)');c.fillStyle=gl;c.fillRect(x-r*3,y-r*3,r*6,r*6);
   c.fillStyle='#fff2cf';v.forEach((a,i)=>{const b=v[(i+1)%10];for(let j=0;j<3;j++){c.beginPath();c.arc(mix(a[0],b[0],j/3),mix(a[1],b[1],j/3),(L.port?1.4:1.9)*k,0,TAU);c.fill()}})}
  /* rooftops of the city */
  {const r=rng(5),base=foot+30*k;let x=-20*k;while(x<W+20*k){const w=(26+r()*34)*k,h=(20+r()*30)*k,y=base-h-14*k;c.fillStyle=C.navy;c.beginPath();c.moveTo(x,base);c.lineTo(x,y);if(r()>.42){c.lineTo(x+w/2,y-(9+r()*8)*k);c.lineTo(x+w,y)}else c.lineTo(x+w,y);c.lineTo(x+w,base);c.fill();
    if(r()>.35){c.fillStyle=C.amber;const n=1+(r()>.5);for(let i=0;i<n;i++)c.fillRect(x+w*(.24+i*.32),y+5*k,4.4*k,6*k)}x+=w+(r()*7-2)*k}}
}
function roof(c,L,mode){
  if(mode!=='col')return draftRoof(c,L);
  const{W,H,k,foot}=L,ln='#2d4c86';c.fillStyle=C.navy;c.fillRect(-9,foot,W+18,H-foot+9);
  c.save();c.beginPath();c.rect(0,foot,W,H-foot);c.clip();
  /* shingles: rows get taller toward us, and fade out under the words */
  const r=rng(11);let y=foot+15*k,h=13*k,row=0;
  while(y<H&&row<10){const a=1-row/9.5;c.strokeStyle=ln;c.globalAlpha=a*.95;c.lineWidth=1.3*k;c.beginPath();c.moveTo(0,y+h);c.lineTo(W,y+h);
    const w=h*2.3;for(let x=-w+(row%2)*w/2;x<W+w;x+=w){const j=(r()-.5)*w*.16,vx=(x-L.hx)*.1*(row+1)/9;c.moveTo(x+j+vx*.6,y);c.lineTo(x+j+vx,y+h-1)}c.stroke();
    if(row<5){c.fillStyle=C.denim;c.globalAlpha=a*.5;for(let x=-w+(row%2)*w/2;x<W+w;x+=w)if(r()<.16)c.fillRect(x+2*k,y+2*k,w-5*k,h-3*k)}y+=h;h*=1.2;row++}
  c.globalAlpha=1;c.restore();
  c.fillStyle=C.navy;c.fillRect(-9,foot-2*k,W+18,16*k);c.fillStyle=C.amber;c.fillRect(-9,foot-.4*k,W+18,2.6*k);c.fillStyle=ln;for(let x=0;x<W;x+=34*k)c.fillRect(x,foot+4*k,1.3*k,9*k);
}
/* masthead: white faces, black block shadow. land 0..1 drops the letters in one by one */
const letters=L=>L._lt||(L._lt=L.mast.flatMap(m=>word(m.s).l.map(g=>({ch:g.ch,d:g.d,x:m.x+(g.x+GW[g.ch]/2)*m.z,y:m.y+60*m.z,z:m.z}))));
const spr={};
function sprite(ch,q){ /* one letter as two pictures: its shadow and its face */
  q=Math.min(4,Math.ceil(q*2)/2);const key=ch+q;if(spr[key])return spr[key];const w=(GW[ch]+44)*q,h=168*q,mk=f=>{const a=canvas(w,h),c=a.getContext('2d');c.scale(q,q);c.translate(16,16);f(c,P2(glyph(ch)));return a};
  const sh=mk((c,p)=>{c.fillStyle=c.strokeStyle=C.navy;c.lineJoin='miter';c.miterLimit=3;c.lineWidth=17;for(let d=0;d<=13;d+=.5){c.save();c.translate(d*.72,d);c.stroke(p);c.fill(p);c.restore()}});
  const f=m=>mk((c,p)=>{c.fillStyle='#fff';c.fill(p,'evenodd');if(m){c.clip(p,'evenodd');c.fillStyle=C.amber;dots(c,-4,52,108,124,8.5,(x,y)=>cl((y-60)/74))}});
  return spr[key]={sh,col:f(1),ink:f(0),w:GW[ch]+44,h:168};
}
function masthead(c,L,land=1,mode='col',lt=letters(L),D=2){
  const n=lt.length;for(const part of['sh',mode])lt.forEach((g,i)=>{const q=cl(land*(1+n*.12)-i*.12);if(q<=0)return;const s=g.z*mix(1.8,1,back(q,2.2)),a=sprite(g.ch,g.z*D);c.globalAlpha=cl(q*4);c.drawImage(a[part],g.x-(GW[g.ch]/2+16)*s,g.y-76*s,a.w*s,a.h*s)});c.globalAlpha=1;
}
const FONT=(px)=>`${px}px "Protest Strike","Arial Black",Impact,sans-serif`;
function strip(c,r,a,mode='col'){
  if(a<=0)return;const[x,y,w,h]=r;c.save();c.beginPath();c.rect(x-9,y-9,(w+18)*outC(cl(a)),h+18);c.clip();
  c.fillStyle=C.navy;c.fillRect(x+h*.09,y+h*.09,w,h);c.fillStyle=mode==='col'?C.red:C.bpd;c.fillRect(x,y,w,h);
  c.fillStyle='#fff';c.font=FONT(h*.8);c.textBaseline='middle';c.textAlign='left';const m=c.measureText('Remodeling').width,s=(w-h*.5)/m;c.translate(x+h*.25,y+h*.54);c.scale(s,Math.min(s,1.12));c.fillText('Remodeling',0,0);c.restore();
}
/* blue pencil under-drawing, the way comic pages start */
function pencilPaths(L){
  if(L._pp)return L._pp;const{W,H,foot,hs,hx,k}=L,[sx,sy,sr]=L.sun,X=x=>hx+x*hs,Y=y=>foot-1000*hs+y*hs,o=[];
  const ell=(x,y,a,b,r=0)=>`M${x-a*Math.cos(r)} ${y-a*Math.sin(r)}A${a} ${b} ${r*57.3} 1 1 ${x+a*Math.cos(r)} ${y+a*Math.sin(r)}A${a} ${b} ${r*57.3} 1 1 ${x-a*Math.cos(r)} ${y-a*Math.sin(r)}`;
  o.push(ell(sx,sy,sr,sr),ell(sx+3*k,sy-2*k,sr*1.012,sr*.99));
  o.push(`M0 ${foot}L${W} ${foot}`,`M0 ${foot+1.5*k}L${W} ${foot-1*k}`);
  for(let i=-3;i<=3;i++)o.push(`M${hx+i*W*.05} ${foot}L${hx+i*W*.34} ${H}`);
  L.mast.forEach(m=>{const w=word(m.s).w*m.z;o.push(`M${m.x-14} ${m.y}L${m.x+w+14} ${m.y}`,`M${m.x-14} ${m.y+120*m.z}L${m.x+w+14} ${m.y+120*m.z}`);word(m.s).l.forEach(g=>o.push(`M${m.x+g.x*m.z} ${m.y-8}L${m.x+g.x*m.z} ${m.y+120*m.z+8}`,`M${m.x+(g.x+GW[g.ch])*m.z} ${m.y-6}L${m.x+(g.x+GW[g.ch])*m.z} ${m.y+120*m.z+6}`))});
  o.push(`M${X(-6)} ${Y(-60)}C${X(24)} ${Y(300)} ${X(-22)} ${Y(560)} ${X(6)} ${Y(1000)}`);
  o.push(ell(X(0),Y(95),66*hs,96*hs),ell(X(0),Y(330),150*hs,132*hs),ell(X(0),Y(545),108*hs,62*hs));
  o.push(`M${X(-190)} ${Y(250)}L${X(190)} ${Y(250)}`,`M${X(-60)} ${Y(560)}L${X(-104)} ${Y(760)}L${X(-112)} ${Y(960)}`,`M${X(60)} ${Y(560)}L${X(110)} ${Y(760)}L${X(130)} ${Y(960)}`);
  o.push(ell(X(-104),Y(760),36*hs,36*hs),ell(X(110),Y(760),36*hs,36*hs),`M${X(172)} ${Y(256)}L${X(266)} ${Y(424)}L${X(140)} ${Y(512)}`,`M${X(-168)} ${Y(262)}L${X(-300)} ${Y(330)}L${X(-262)} ${Y(340)}`);
  o.push(`M${X(120)} ${Y(214)}C${X(320)} ${Y(240)} ${X(560)} ${Y(300)} ${X(700)} ${Y(350)}C${X(600)} ${Y(560)} ${X(300)} ${Y(800)} ${X(-40)} ${Y(840)}`);
  const[m0,m1]=L.mt,mh=m1-m0;o.push('M'+RIDGE1.map(q=>`${(q[0]*(L.port?1.9:1)-(L.port?.34:0))*W} ${m0+q[1]*mh*.92}`).join('L'),'M'+RIDGE2.map(q=>`${(q[0]*(L.port?1.9:1)-(L.port?.34:0))*W} ${m0+mh*.12+q[1]*mh*.95}`).join('L'));
  return L._pp=o;
}
/* everything together. s: {pencil,ink,color,mast,lift,t} all 0..1 */
const coverCache={},unlay=k=>{const a=coverCache[k];if(a&&a.getContext)a.width=a.height=0;delete coverCache[k]};
function coverLayers(L,D){
  const key=[L.W,L.H,L.SH,D].join();if(coverCache.key!==key){for(const k in coverCache)unlay(k);coverCache.key=key}return coverCache;
}
const lay=(L,D,name,f,w=L.W,h=L.H)=>{const K=coverLayers(L,D);if(!K[name]){const a=canvas(w*D,h*D),c=a.getContext('2d');c.scale(D,D);f(c);K[name]=a}return K[name]};
const backOf=(L,D,m)=>lay(L,D,m,c=>backdrop(c,L,m)), roofOf=(L,D,m)=>lay(L,D,m+'R',c=>roof(c,L,m));
/* the still part of the hero as a picture, 640 x 1080 hero units around him */
const bodyOf=(L,D,m)=>lay(L,D,m+'B',c=>{c.scale(L.hs,L.hs);c.translate(320,60);heroBody(c,m==='col'?COL:INK)},640*L.hs,1080*L.hs);
function placeHero(c,L,D,o,hx=L.hx,foot=L.foot,hs=L.hs){const pal=o.mode==='ink'?INK:COL;c.save();c.translate(hx,foot-1000*hs);c.scale(hs,hs);cape(c,o.t||0,o.up||0,pal);c.drawImage(bodyOf(L,D,o.mode||'col'),-320,-60,640,1080);heroArm(c,o.lift||0,pal);c.restore()}
function drawCover(c,L,D,s){
  const{W,H,k}=L,t=s.t||0,lift=s.lift||0,mast=s.mast||0;
  const scene=(x,mode)=>{x.drawImage(backOf(L,D,mode),0,0,W,H);if(mast>0){masthead(x,L,mast,mode,letters(L),D);strip(x,L.strip,seg(mast,.8,1),mode)}
    placeHero(x,L,D,{t,lift,mode,up:s.up||0});x.drawImage(roofOf(L,D,mode),0,0,W,H)};
  const ix=L.hx+HAMMER_X*L.hs,iy=L.foot;
  if(s.color<1){
    const f=smooth(cl(s.ink||0));
    if(f<1){ /* paper, construction lines, then the pen */
      const q=outC(cl(s.pencil*2.2));paper(c,0,0,W,H,gridOf(L),L.hx,L.foot,q);
      const P=pencilPaths(L);c.strokeStyle='#fff';c.lineCap='round';P.forEach((d,i)=>{const a=i/P.length*.5;c.globalAlpha=i%3?.5:.8;c.lineWidth=(i%3?1:1.5)*k;pen(c,d,outC(seg(s.pencil,a,a+.5)))});c.globalAlpha=1;
      c.save();c.translate(L.hx,L.foot-1000*L.hs);c.scale(L.hs,L.hs);c.strokeStyle='#fff';c.lineWidth=1.9*k/L.hs;heroPen(c,s.pen||0,lift);c.restore();
    }
    if(f>0){c.globalAlpha=f;if(f<1){const K=coverLayers(L,D),n='mixer';if(!K[n])K[n]=canvas(W*D,H*D);const x=K[n].getContext('2d');x.setTransform(D,0,0,D,0,0);scene(x,'ink');c.drawImage(K[n],0,0,W,H)}else scene(c,'ink');c.globalAlpha=1}
  }
  if(s.color>=1)scene(c,'col');
  else if(s.color>0){ /* colour spreads from the hammer in print dots */
    const R=Math.hypot(Math.max(ix,W-ix),Math.max(iy,H-iy)),g=(L.port?17:24)*k,f=s.color*(R+g*9),K=coverLayers(L,D),sz=(n)=>{if(!K[n]||K[n].width!==Math.round(W*D)||K[n].height!==Math.round(H*D))K[n]=canvas(W*D,H*D);const x=K[n].getContext('2d');x.setTransform(D,0,0,D,0,0);x.globalCompositeOperation='source-over';return x};
    const x=sz('tmp'),y=sz('tmp2');x.clearRect(0,0,W,H);x.fillStyle='#000';
    if(f>g*9){x.beginPath();x.arc(ix,iy,f-g*9,0,TAU);x.fill()}
    dots(x,0,0,W,H,g,(px,py)=>{const d=Math.hypot(px-ix,py-iy);return d<f-g*9?0:cl((f-d)/(g*9))*1.05});
    scene(y,'col');x.globalCompositeOperation='source-in';x.setTransform(1,0,0,1,0,0);x.drawImage(K.tmp2,0,0);c.drawImage(K.tmp,0,0,W,H);
  }
  if(s.hit>0&&s.hit<1){ /* impact lines at the hammer */
    const r=rng(9),e=outC(s.hit);c.save();c.translate(ix,iy);c.lineWidth=2*k;c.strokeStyle=C.navy;c.fillStyle='#fff';for(let i=0;i<17;i++){const a=-Math.PI*(i+.5)/17+(r()-.5)*.12,l=(60+r()*120)*k*(L.port?.8:1.3),w=.03+r()*.03,q0=mix(.12,.95,e)*l,q1=mix(.4,1.25,e)*l;c.beginPath();c.moveTo(Math.cos(a)*q1,Math.sin(a)*q1);c.lineTo(Math.cos(a-w)*q0,Math.sin(a-w)*q0);c.lineTo(Math.cos(a+w)*q0,Math.sin(a+w)*q0);c.closePath();c.stroke();c.fill()}c.restore()}
}

/* the front of the printed comic, as an image */
let pageL=null,pageParts={};
const pageLine=(c,line)=>{c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';let f=92;c.font=FONT(f);const w=c.measureText(line).width;if(w>880)c.font=FONT(f*880/w);c.fillText(line,500,1400)};
function buildPage(px,line){ /* backdrop and roof apart, so the hero can stand between them while the cover shrinks to a page */
  pageL=pageL||pageLayout();const mk=f=>{const a=canvas(px,px*1.5),c=a.getContext('2d');c.scale(px/1000,px/1000);f(c);return a};
  pageParts={line,back:mk(c=>backdrop(c,pageL,'col')),roof:mk(c=>{roof(c,pageL,'col');pageLine(c,line)})};
}
function coverPage(px,line){
  if(pageParts.line!==line)buildPage(px,line);const a=canvas(px,px*1.5),c=a.getContext('2d');c.scale(px/1000,px/1000);
  c.drawImage(pageParts.back,0,0,1000,1500);masthead(c,pageL,1,'col',letters(pageL),px/1000);strip(c,pageL.strip,1);c.save();c.translate(pageL.hx,pageL.foot-1000*pageL.hs);c.scale(pageL.hs,pageL.hs);hero(c,{t:.6});c.restore();c.drawImage(pageParts.roof,0,0,1000,1500);
  c.lineWidth=12;c.strokeStyle='#fff';c.strokeRect(6,6,988,1488);return a;
}
/* the full-screen cover (m=0) shrinking into the printed page at box R (m=1) */
function drawMorph(c,A,D,m,R,s){
  const B=pageL,z=R.w/1000,e=m,hs=A.hs*Math.pow(B.hs*z/A.hs,e),hx=mix(A.hx,R.x+B.hx*z,e),ft=mix(A.foot,R.y+B.foot*z,e),b=[mix(0,R.x,e),mix(0,R.y,e),mix(A.W,R.w,e),mix(A.H,R.h,e)];
  c.save();c.beginPath();c.rect(...b);c.clip();
  const over=(img,L,w,h,al)=>{const q=hs/L.hs;c.globalAlpha=al;c.drawImage(img,hx-L.hx*q,ft-L.foot*q,w*q,h*q);c.globalAlpha=1},f=smooth(seg(e,.4,.92));
  c.fillStyle=C.amber;c.fillRect(...b);over(backOf(A,D,'col'),A,A.W,A.H,1);if(f>0)over(pageParts.back,B,1000,1500,f);
  const la=letters(A),lb=letters(B),le=smooth(seg(e,.02,.86));masthead(c,A,1,'col',la.map((g,i)=>{const h=lb[i],q=cl(le*1.24-i*.03);return{ch:g.ch,x:mix(g.x,R.x+h.x*z,q),y:mix(g.y,R.y+h.y*z,q)-Math.sin(q*Math.PI)*18*(i%2),z:mix(g.z,h.z*z,q)}}),D);
  strip(c,A.strip.map((v,i)=>mix(v,[R.x+B.strip[0]*z,R.y+B.strip[1]*z,B.strip[2]*z,B.strip[3]*z][i],le)),1);
  placeHero(c,A,D,{t:mix(s.t,.6,smooth(seg(e,.5,1))),lift:0},hx,ft,hs);
  c.fillStyle=C.navy;c.fillRect(b[0],ft,b[2],b[3]);over(roofOf(A,D,'col'),A,A.W,A.H,1);if(f>0)over(pageParts.roof,B,1000,1500,f);
  c.restore();const lw=12*z*smooth(seg(e,.3,1));if(lw>.2){c.lineWidth=lw;c.strokeStyle='#fff';c.strokeRect(b[0]+lw/2,b[1]+lw/2,b[2]-lw,b[3]-lw)}
}
/* What is printed on each double page of the comic. Drawn at 1440 x 1080, the shape of a 4:3 photo. */
const SPREADS=[
 {id:'title'},
 ...['red','stamp','stove','sink','back','curb','front','tree'].flatMap(k=>[{id:k,pair:k,st:0},{id:k,pair:k,st:1}]),
 {id:'g_floor',L:[[.46,['oak1']],[.54,['redfloor1','redfloor2'],[.5]]],R:[[.56,['darkfloor2','darkfloor1'],[.42]],[.44,['oak2']]]},
 {id:'g_rooms',L:[[.5,['mustard1']],[.5,['mustard2']]],R:[[.5,['green1']],[.5,['green2']]]},
 {id:'g_hall',L:[[.58,['hall0','hall1'],[.52]],[.42,['grey1']]],R:[[.58,['hall2','hall3'],[.5]],[.42,['grey2','grey3'],[.5]]]},
 {id:'g_ext',L:[[1,['redwalk']]],R:[[.5,['stamp2']],[.5,['stamp3']]]},
 {id:'g_trim',L:[[1,['oakroom1']]],R:[[1,['oakroom2']]]},
 {id:'g_kitchen',L:[[.38,['hex1']],[.35,['hex2']],[.27,['hex3']]],R:[[.56,['white1','white2'],[.5]],[.44,['blacktile']]]},
 {id:'g_light',L:[[.6,['lantern']],[.4,['solar','motion','sconce'],[.34,.68]]],R:[[.36,['darkfan']],[.34,['ringfan','whitefan'],[.5]],[.30,['steelfan','tvmount'],[.6]]]},
 {id:'g_yard',L:[[1,['yard2']]],R:[[1,['yard3']]]},
 {id:'next',L:[],R:[[1,['oak1']]]},
];
const MG=26,GUT=14; /* page margin and gap between panels */
/* turn rows into four-sided panels with slightly slanted upright gaps */
function panels(rows,px){
  const out=[],X0=px?720+GUT/2:MG,X1=px?1440-MG:720-GUT/2,H=1080-MG*2;let y=MG;
  rows.forEach(([h,keys,cuts=[]],ri)=>{const y0=y,y1=y+H*h-(ri<rows.length-1?GUT:0);const xs=[0,...cuts,1];
    keys.forEach((k,i)=>{const sl=q=>q===0||q===1?0:16*(ri%2?-1:1),a=mix(X0,X1,xs[i])+(i?GUT/2:0),b=mix(X0,X1,xs[i+1])-(i<keys.length-1?GUT/2:0),s0=sl(xs[i]),s1=sl(xs[i+1]);
      out.push({k,q:[[a+s0,y0],[b+s1,y0],[b-s1,y1],[a-s0,y1]],box:{x:Math.min(a+s0,a-s0),y:y0,w:Math.max(b+s1,b-s1)-Math.min(a+s0,a-s0),h:y1-y0}})});y+=H*h});
  return out;
}
const spreadPanels=s=>s._p||(s._p=[...panels(s.L,0),...panels(s.R,1)]);
const spreadPhotos=s=>s.pair?(s.pair==='curb'?[['curb',s.st],['path',s.st]]:[[s.pair,s.st]]):s.L&&s.id!=='next'?spreadPanels(s).map(p=>[p.k,s.plan===p.k?2:1]):[];
/* how ready a double page is: 1 for each photo we only have small, 2 for each real one */
const level=(k,d)=>{let n=0;for(const[a,b]of spreadPhotos(SPREADS[k])){const o=want(slugOf(a,b),0,d);n+=o.ok?o.lo?1:2:0}return n};
function tag(c,x,y,txt,after,right){c.font=FONT(58);c.textAlign='left';c.textBaseline='middle';const w=c.measureText(txt).width+44,h=82;if(right)x-=w;c.fillStyle='#000';c.fillRect(x-6,y-6,w+12,h+12);c.fillStyle=after?C.amber:'#fff';c.fillRect(x,y,w,h);c.fillStyle='#000';c.fillText(txt,x+22,y+h*.54)}
function wrap(c,txt,x,y,w,lh){let l='';for(const t of txt.split(' ')){const n=l?l+' '+t:t;if(c.measureText(n).width>w&&l){c.fillText(l,x,y);y+=lh;l=t}else l=n}c.fillText(l,x,y);return y+lh}
function drawSpread(c,s){
  const line=(q)=>{poly(c,q);c.lineWidth=7;c.strokeStyle='#000';c.lineJoin='miter';c.stroke()};
  c.fillStyle='#fff';c.fillRect(0,0,1440,1080);
  if(s.id==='title'){
    paper(c,0,0,720,1080,27,58,230);
    c.fillStyle='#fff';c.textAlign='left';c.textBaseline='alphabetic';let f=150;c.font=FONT(f);const n=['Luis R.','Contreras','Jr.'];const w=Math.max(...n.map(t=>c.measureText(t).width));f=Math.min(150,150*600/w);c.font=FONT(f);n.forEach((t,i)=>c.fillText(t,58,230+i*f*.98));
    c.fillStyle=C.amber;c.font=FONT(50);wrap(c,T('book_role'),58,230+3*f,600,58);
    /* what he does, in the order he gave it */
    const L=T('sv').concat(T('sv_more')),x=778,ww=598;f=60;let rows;do{c.font=FONT(f);rows=L.map(t=>{const o=[''];t.split(' ').forEach(q=>{const n=o[o.length-1],m=n?n+' '+q:q;if(n&&c.measureText(m).width>ww)o.push(q);else o[o.length-1]=m});return o});f-=2}while(rows.reduce((a,o)=>a+o.length*f*1.02+30,0)>1000);
    const tall=rows.reduce((a,o)=>a+o.length*f*1.02+30,0);let y=(1080-tall)/2;c.textBaseline='alphabetic';rows.forEach((o,i)=>{if(i){c.fillStyle='#9db9e2';c.fillRect(x,y-1.5,ww,3)}c.fillStyle=C.navy;o.forEach((t,j)=>c.fillText(t,x,y+15+f*.86+j*f*1.02));y+=o.length*f*1.02+30});
    return;
  }
  if(s.id==='next'){ /* the page that opens up into the first job */
    paper(c,0,0,1440,1080,27,58,230);c.fillStyle='#fff';c.textAlign='left';c.textBaseline='alphabetic';c.font=FONT(116);const y=wrap(c,T('next_t'),58,300,600,120);c.fillStyle=C.amber;c.font=FONT(52);wrap(c,T('next_p'),58,y-20,590,62);
    const q=spreadPanels(s)[0],b=q.box,z=spanOf(viewFor('oak1',W/H,...oakLook()),FULL()),a=spanOf(viewFor('oak1',b.w/b.h,...oakLook()),b);oakPlan(c,a,b,(PORT?19:26)*a.w/z.w,4);line(q.q);return;
  }
  if(s.pair){
    const st=s.st,k=s.pair,box=(R,view)=>{c.save();c.beginPath();c.rect(R.x,R.y,R.w,R.h);c.clip();paper(c,R.x,R.y,R.w,R.h,27,R.x,R.y);put(c,R.key||k,st,view,R);c.restore();line([[R.x,R.y],[R.x+R.w,R.y],[R.x+R.w,R.y+R.h],[R.x,R.y+R.h]])};
    const full={x:MG,y:MG,w:1440-MG*2,h:1080-MG*2},rc=PH.pairs[k].rect;
    if(k==='curb'){for(const[key,x]of[['curb',MG],['path',720+GUT/2]]){const R={x,y:MG,w:720-MG-GUT/2,h:full.h,key},b=PH.pairs[key].rect;box(R,viewFor(key,R.w/R.h,key==='curb'?.47:.55,.5,1,b))}}
    else if(k==='sink'||k==='back'){const h=k==='sink'?862:808,R={...full,h},b=k==='sink'?[0,0,1,1]:rc;box(R,viewFor(k,R.w/R.h,.5,.5,1,b));paper(c,MG,MG+h+GUT,full.w,full.h-h-GUT,27,MG,MG+h+GUT);c.fillStyle='#fff';c.font=FONT(92);c.textBaseline='middle';c.textAlign='left';c.fillText(T('s_'+k),MG+44,MG+h+GUT+(full.h-h-GUT)*.53)}
    else if(k==='red'){const v=viewFor(k,full.w/full.h,.5,.5);box(full,v);if(!st){c.fillStyle='#fff';c.font=FONT(150);c.textBaseline='middle';c.textAlign='right';c.fillText(T('s_red'),1440-MG-60,226)}}
    else box(full,viewFor(k,full.w/full.h,.5,.5,1,k==='stove'||k==='front'?[0,rc[1],1,1]:rc));
    tag(c,MG+24,MG+24,T(st?'after':'before'),st);
    if(k==='curb')tag(c,1440-MG-24,MG+24,T(st?'after':'before'),st,1);
    return;
  }
  for(const p of spreadPanels(s)){const m=meta(p.k);c.save();poly(c,p.q);c.clip();paper(c,p.box.x,p.box.y,p.box.w,p.box.h,27,p.box.x,p.box.y);put(c,p.k,s.plan===p.k?2:1,viewFor(p.k,p.box.w/p.box.h,m.focus[0],m.focus[1]),p.box);c.restore();line(p.q)}
}
/* The comic, in 3D. A small page-turning renderer written for this page: no library.
   One page is 1 wide and 1.5 tall, the spine is on x=0, z points at the reader. */
function makeBook(cv){
  const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});if(!gl)return null;
  const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,'#version 300 es\n'+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
    gl.bindAttribLocation(p,0,'p');gl.bindAttribLocation(p,1,'n');gl.bindAttribLocation(p,2,'t');gl.linkProgram(p);const u={};for(let i=0,k=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<k;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
  /* rank: how many sheets this one lies on, right and left of the spine. It settles which one is in front where two almost touch */
  const VS=`in vec3 p;in vec3 n;in vec2 t;uniform mat4 M,P;uniform vec2 rank;out vec3 vn,vw;out vec2 vt;void main(){vec4 w=M*vec4(p,1.);vw=w.xyz;vn=mat3(M)*n;vt=t;gl_Position=P*w;gl_Position.z-=mix(rank.y,rank.x,smoothstep(-.03,.03,p.x))*.0004*gl_Position.w;}`;
  const A=prog(VS,`precision highp float;uniform sampler2D A,B;uniform vec4 ua,ub,sd;uniform float mode,gut,lines,eye,crisp;in vec3 vn,vw;in vec2 vt;out vec4 o;
  const vec3 L=vec3(-.3,.42,.857);
  void main(){vec3 n=normalize(vn);vec3 V=normalize(vec3(0.,0.,eye)-vw);
   if(mode>1.5){o=vec4(.03,.03,.04,1.);return;}
   if(mode>.5){float s=.5+.5*sin(vt.y*lines*6.2832);o=vec4(vec3(.95,.93,.89)*mix(.66,1.,s)*(.7+.3*max(dot(n,V),0.)),1.);return;}
   /* which side we see comes from the sheet itself, not from the rounded normal: at the fold those two disagree */
   bool f=gl_FrontFacing;if(!f)n=-n;
   vec3 c=f?texture(A,ua.xy+vt*ua.zw,crisp).rgb:texture(B,ub.xy+vec2(1.-vt.x,vt.y)*ub.zw,crisp).rgb;
   /* soft light from the upper left, a satin sheen that slides over the paper as it bends */
   float d=dot(n,L)/.857,w=max((d+.22)/1.22,0.);c*=.34+.66*min(w,1.08);
   float a=max(dot(n,normalize(vec3(-.46,.16,1.)+V)),0.),b=max(dot(n,normalize(vec3(.6,.1,1.)+V)),0.),bent=1.-abs(n.z);
   c+=(pow(a,60.)*.10+pow(b,60.)*.07+pow(a,9.)*.05)*smoothstep(.0,.35,bent);
   c*=1.-gut*(.5*exp(-vt.x*11.)+.5*exp(-vt.x*46.));
   c*=1.-sd.z*(1.-smoothstep(sd.x-sd.y*.6,sd.x+sd.y,vt.x));
   o=vec4(c,1.);}`);
  /* the shadow on the table: a wide soft one and a tight one where the book touches */
  const G=prog(VS,`precision highp float;uniform vec4 box;uniform float soft,str;in vec2 vt;in vec3 vn,vw;out vec4 o;float e(float a,float s){return .5+.5*a/sqrt(a*a+s*s);}
   float sh(vec2 q,vec2 h,float s){return(e(q.x+h.x,s)-e(q.x-h.x,s))*(e(q.y+h.y,s)-e(q.y-h.y,s));}
   void main(){vec2 q=vt-box.xy;float k=str*(.5*sh(q,box.zw,soft)+.34*sh(q,box.zw,soft*.2));k*=1.-smoothstep(1.5,1.85,abs(vt.x));o=vec4(vec3(.012,.05,.13)*k,k);}`);
  const NU=60,NV=12,VN=(NU+1)*(NV+1),buf=new Float32Array(VN*8),idx=new Uint16Array(NU*NV*6),U=new Float32Array(NU+1),E=new Float32Array(NU+1);let q=0;
  for(let i=0;i<=NU;i++){const s=i/NU;U[i]=s*(.4+.6*s);E[i]=1-Math.exp(-U[i]*24)} /* finer near the spine, where the paper bends most */
  for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=j*(NU+1)+i,b=a+1,c=a+NU+1,d=c+1;idx.set([a,b,d,a,d,c],q);q+=6}
  const mk=()=>{const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);[[0,3,0],[1,3,12],[2,2,24]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,32,o)});return{v,b}};
  const sheet=mk(),ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);const loose=mk();gl.bindVertexArray(null);
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic'),sharp=aniso?Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):0; /* asked once: asking stalls the graphics card */
  const texFor=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(Math.max(w,h)))+1,gl.RGBA8,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,sharp);return t};
  const fill=(t,x,y,src)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,src)};
  const newTex=src=>{const t=texFor(src.width,src.height);fill(t,0,0,src);gl.generateMipmap(gl.TEXTURE_2D);return t};
  const blank=(()=>{const c=canvas(4,4),x=c.getContext('2d');x.fillStyle='#f4f1ea';x.fillRect(0,0,4,4);return newTex(c)})();
  /* Pages are printed on a canvas and handed to the graphics card a strip at a time, a little each frame, so no page turn ever stutters.
     Textures are reused, never thrown away, while the comic is near. */
  const phone=innerWidth<800,TW=QUAL.low?1024:phone?(QUAL.mid?1280:1536):devicePixelRatio>1.3?2560:1536,TH=TW*.75,ROWS=8,SH=TH/ROWS,ROOM8=phone?7:8,N=SPREADS.length,tex=new Map(),spare=[];let work=null,band=null,job=null,coverTex=null;
  function setCover(line){if(coverTex)gl.deleteTexture(coverTex);const q=coverPage(phone?1000:1300,line);coverTex=newTex(q);drop(q)}
  function dropPages(){tex.forEach(t=>{t.n=-1});if(job){spare.push(job.t);job=null}} /* print them again, one at a time */
  const get=k=>{const t=tex.get(k);if(t)t.used=performance.now();return t?t.t:blank};
  function start(k,n){
    if(!work){work=canvas(TW,TH);band=canvas(TW,SH)}const c=work.getContext('2d');c.setTransform(TW/1440,0,0,TW/1440,0,0);c.imageSmoothingQuality='high';drawSpread(c,SPREADS[k]);
    let t=spare.pop();if(!t&&tex.size>=ROOM8){let o=null,ok;tex.forEach((v,i)=>{if(Math.abs(i-k)>2&&(!o||v.used<o.used)){o=v;ok=i}});if(o){t=o.t;tex.delete(ok)}}
    job={k,n,t:t||texFor(TW,TH),row:0}}
  function strips(m){const c=band.getContext('2d');for(;m>0&&job.row<ROWS;m--,job.row++){c.drawImage(work,0,-job.row*SH);fill(job.t,0,TH-(job.row+1)*SH,band)}
    if(job.row<ROWS)return;gl.bindTexture(gl.TEXTURE_2D,job.t);gl.generateMipmap(gl.TEXTURE_2D);const old=tex.get(job.k),now=performance.now();if(old)spare.push(old.t);tex.set(job.k,{t:job.t,n:job.n,at:now,used:now});job=null}
  function prepare(cur,busy){ /* returns true while there is still something to get ready */
    if(job){if(Math.abs(job.k-cur)>4){spare.push(job.t);job=null}else{strips(!tex.has(job.k)&&job.k-cur>=0&&job.k-cur<2?ROWS:busy?1:3);return true}}
    const now=performance.now();let later=false;
    for(const d of[0,1,-1,2,3,-2]){const k=cur+d;if(k<0||k>=N)continue;const q=spreadPhotos(SPREADS[k]).length,t=tex.get(k);if(t&&t.n>=q*2)continue;const n=level(k,d);
      if(t){if(t.n>=n)continue;if(busy||(t.n>=0&&n<q*2&&now-t.at<400)){later=true;continue}}else if(d>1&&n<q)continue;
      start(k,n);if(!t&&(d===0||d===1))strips(ROWS);return true}
    return later}
  const T0=.045,DT=T0/N,bump=(u,open)=>.011*open*Math.sin(Math.PI*Math.min(1,u*1.45)),prof=(u,T,open)=>mix(T,T*(1-Math.exp(-u*24)),open)+bump(u,open);
  const X=new Float32Array(VN),Z=new Float32Array(VN);let tip=[0,0];
  /* A sheet part-way through its turn: the free edge leads, the spine follows, the lower corner a little ahead.
     It always rides on top of whatever lies under it, the right-hand stack or the left-hand one, and lets go of that shape as it rises.
     nR, nL: how many sheets thick it lies above the pages on each side. Every sheet uses the same bend, so no two can cross. */
  function shape(a,lam,TR,TL,open,nR,nL,skew){const hz=TR*(1-open);let o=0;
    for(let j=0;j<=NV;j++){const v=j/NV,av=cl(a+skew*(.5-v)*4*a*(1-a));let x=0,h=0,p0=0;
      for(let i=0;i<=NU;i++,o++){const u=U[i],t=cl(av*(1+lam)-lam*(1-u)),ph=Math.PI*t*t*(3-2*t);if(i){const m=(ph+p0)/2,du=u-U[i-1];x+=Math.cos(m)*du;h+=Math.sin(m)*du}p0=ph;
        const T=x>=0?TR:TL,ax=Math.abs(x),k=h>1?0:Math.exp(-h/.15);X[o]=x;Z[o]=hz+h+(k?k*(prof(ax,T,open)-T*(1-open)+(x>=0?nR:nL)*DT*E[i]):0)}
      if(j===0)tip=[X[NU],Z[NU]]}
    o=0;const R=NU+1;for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const c=j*R+i,l=i?c-1:c,r=i<NU?c+1:c,d=j?c-R:c,e=j<NV?c+R:c,ax=X[r]-X[l],az=Z[r]-Z[l],bx=X[e]-X[d],by=1.5*((j<NV?1:0)+(j?1:0))/NV,bz=Z[e]-Z[d];
      const nx=-az*by,ny=az*bx-ax*bz,nz=ax*by,m=Math.hypot(nx,ny,nz)||1;buf[o++]=X[c];buf[o++]=j/NV*1.5-.75;buf[o++]=Z[c];buf[o++]=nx/m;buf[o++]=ny/m;buf[o++]=nz/m;buf[o++]=U[i];buf[o++]=j/NV}}
  const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
  const rot=(ax,a)=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array(ax===0?[1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]:ax===1?[c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]:[c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1])};
  const mov=(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);
  let W=1,H=1,D=1;
  function size(w,h,d){if(w===W&&h===H&&d===D)return;W=w;H=h;D=d;cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
  /* v: {px pixels per page width, x,y centre on screen, rx,ry,rz tilt, cx book point at the centre, float}   turns: list of 0..1, one per sheet   bend: how far the free edge runs ahead */
  const EYE=4.4;
  function draw(v,turns,bend=.34){
    gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(v.alpha===0)return;
    const n=EYE-2.6,f=EYE+2.6,ax=2*v.px/W*EYE,ay=2*v.px/H*EYE,ox=2*v.x/W-1,oy=1-2*v.y/H,za=(f+n)/(f-n),zb=-2*f*n/(f-n);
    const P=new Float32Array([ax,0,0,0, 0,ay,0,0, -ox,-oy,-za,-1, ox*EYE,oy*EYE,za*EYE+zb,EYE]);
    const M=mul(mul(mul(rot(2,v.rz||0),rot(0,v.rx||0)),rot(1,v.ry||0)),mov(-v.cx,0,-T0/2));
    let done=0;while(done<turns.length&&turns[done]>=1)done++;let up=done;while(up<turns.length&&turns[up]>0)up++;
    const total=turns.length,TL=T0*done/total,TR=T0*(total-up)/total,open=smooth(turns[0]||0);
    gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(G.p);gl.uniformMatrix4fv(G.u.P,false,P);const fl=v.float||0;
    gl.uniformMatrix4fv(G.u.M,false,mul(M,mov(0,0,-.03-fl)));gl.uniform2f(G.u.rank,0,0);const x0=mix(0,-1,open),wd=(1-x0)/2;gl.uniform4f(G.u.box,x0+wd+.012+fl*.22,-.03-fl*.34,wd-.012,.73);gl.uniform1f(G.u.soft,.1+fl*.7);gl.uniform1f(G.u.str,v.shadow==null?1:v.shadow);
    gl.bindVertexArray(loose.v);gl.bindBuffer(gl.ARRAY_BUFFER,loose.b);const gq=[];for(const[x,y]of[[-1.9,-1.7],[1.9,-1.7],[1.9,1.5],[-1.9,-1.7],[1.9,1.5],[-1.9,1.5]])gq.push(x,y,0,0,0,1,x,y);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(gq),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,6);
    gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.useProgram(A.p);gl.uniformMatrix4fv(A.u.P,false,P);gl.uniformMatrix4fv(A.u.M,false,M);gl.uniform1f(A.u.eye,EYE);gl.uniform1f(A.u.crisp,-.7);gl.uniform1i(A.u.A,0);gl.uniform1i(A.u.B,1);gl.uniform4f(A.u.sd,-1,.1,0,0);gl.uniform2f(A.u.rank,0,0);
    /* covers under the pages, and the edges of the paper block */
    const tri=[],quad=(a,b,c,d,nx,ny)=>{for(const q of[a,b,c,a,c,d])tri.push(q[0],q[1],q[2],nx,ny,.15,0,q[3])};
    const plate=s=>{const w=1.008,h=.757;for(const[x,y]of[[0,-h],[w,-h],[w,h],[0,-h],[w,h],[0,h]])tri.push(x*s,y,-.004,0,0,1,0,0)};
    plate(1);if(done>0)plate(-1);const plates=tri.length/8;
    const side=(s,T)=>{if(T<=.0005)return;const zz=u=>prof(u,T,open),e=zz(1);quad([s,-.75,0,0],[s,.75,0,0],[s,.75,e,1],[s,-.75,e,1],s,0);const K=16;for(const y of[-.75,.75])for(let i=0;i<K;i++){const a=(i/K)**1.7,b=((i+1)/K)**1.7;quad([a*s,y,0,0],[b*s,y,0,0],[b*s,y,zz(b),1],[a*s,y,zz(a),1],0,Math.sign(y))}if(open<1&&s>0)quad([0,-.75,0,0],[0,.75,0,0],[0,.75,zz(0),1],[0,-.75,zz(0),1],-1,0)};
    side(1,TR);const rEnd=tri.length/8;side(-1,TL);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(tri),gl.DYNAMIC_DRAW);gl.uniform1f(A.u.mode,2);gl.drawArrays(gl.TRIANGLES,0,plates);gl.uniform1f(A.u.mode,1);gl.uniform1f(A.u.lines,Math.max(3,Math.round(TR*v.px/3.4)));gl.drawArrays(gl.TRIANGLES,plates,rEnd-plates);gl.uniform1f(A.u.lines,Math.max(3,Math.round(TL*v.px/3.4)));gl.drawArrays(gl.TRIANGLES,rEnd,tri.length/8-rEnd);
    gl.uniform1f(A.u.mode,0);gl.bindVertexArray(sheet.v);gl.bindBuffer(gl.ARRAY_BUFFER,sheet.b);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    const bind=(a,b,ua,ub)=>{gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,b);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,a);gl.uniform4f(A.u.ua,...ua);gl.uniform4f(A.u.ub,...ub)};
    const LH=[0,0,.5,1],RH=[.5,0,.5,1],ONE=[0,0,1,1],go=()=>{gl.bufferData(gl.ARRAY_BUFFER,buf,gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0)};
    const front=j=>j===0?[coverTex||blank,ONE]:[get(j-1),RH],backOf=j=>[get(j),LH];
    /* sheets in the air: work out their shapes first so they can shade the pages below. The cover is board: it hardly bends */
    const air=[];for(let j=done;j<up;j++)air.push([j,turns[j],j===0?.1:bend]);
    const sh=(a,lam)=>{shape(a,lam,TR,TL,open,1,1,.1);return tip.slice()};
    /* right-hand page */
    if(up<total||turns[total-1]>0){let sd=[-1,.1,0];if(air.length){const[,a,l]=air[air.length-1],t=sh(a,l);sd=[t[0]+t[1]*.1,.06+t[1]*.5,.46*(1-.6*cl(t[1]))*smooth(cl(a*7))]}
      const F0=up<total?front(up):[get(total-1),RH];shape(0,.3,TR,TL,open,0,0,0);gl.uniform1f(A.u.gut,.42*open);gl.uniform4f(A.u.sd,...sd,0);bind(F0[0],blank,F0[1],ONE);go()}
    /* left-hand page */
    if(done>0){let sd=[-1,.1,0];if(air.length){const[,a,l]=air[0],t=sh(a,l);sd=[-t[0]+t[1]*.02,.05+t[1]*.42,.4*(1-.55*cl(t[1]))*smooth(cl((1-a)*7))]}
      const B0=backOf(done-1);shape(1,.3,TR,TL,open,0,0,0);gl.uniform1f(A.u.gut,.42);gl.uniform4f(A.u.sd,...sd,0);bind(blank,B0[0],ONE,B0[1]);go()}
    gl.uniform4f(A.u.sd,-1,.1,0,0);
    air.forEach(([j,a,lam])=>{const nR=up-j,nL=j-done+1;shape(a,lam,TR,TL,open,nR,nL,j===0?.03:.1);gl.uniform2f(A.u.rank,nR,nL);gl.uniform1f(A.u.gut,j===0?0:.42);const f0=front(j),b0=backOf(j);bind(f0[0],b0[0],f0[1],b0[1]);go()});
    gl.bindVertexArray(null);
  }
  /* where a point of the open spread lands on screen when the book faces us flat */
  const flat=(v,x,y)=>[v.x+(x-v.cx)*v.px,v.y-y*v.px];
  const freePages=()=>{tex.forEach(t=>gl.deleteTexture(t.t));tex.clear();spare.splice(0).forEach(t=>gl.deleteTexture(t));if(job){gl.deleteTexture(job.t);job=null}if(work){drop(work);drop(band);work=band=null}};
  return{size,draw,prepare,setCover,dropPages,freePages,flat,has:k=>tex.has(k),N,gl,shape:(...q)=>{shape(...q);return{X,Z,U,NU,NV}}};
}
/* Traced from his photos: where each tile and each plank really sits, in thousandths of the picture.
   A row is [top line, bottom line, [[joint x at the top, joint x at the bottom], ...]]. */
const TILE=(()=>{
 const a=[[33,262],[230,256],[500,250],[545,224],[1000,205]],b=[[33,320.5],[141,315],[283,311],[453,307],[653,301],[896,294],[1000,291]],c=[[40,373],[371,372],[548,373],[768,373],[1000,377]],d=[[50,425],[293,434],[458,438],[651,442],[887,449],[1000,454]],e=[[56,476],[224,485],[376,494],[549,503],[759,517],[1000,534]],f=[[62,524],[159,531],[226,540],[299,547],[458,558],[647,577],[876,597],[1000,609]],g=[[229,594],[376,606],[549,626],[647,636]],Z=[1000,1000];
 const A=[[0,315],[174,291],[200,289.5],[467,289],[468,272],[480,272]],B=[[0,327],[79,324.5],[266,321],[379,316],[480,314]],C1=[[0,378],[84,375],[208,370.6],[324,366.6],[480,360]],D1=[[0,426],[87,421.5],[210,416],[326,412.7],[487,405],[501,424],[785,408],[798,389],[878,385],[947,381.6],[1000,378]],E1=[[0,476],[29,474],[155,466],[271,460.5],[384,453.5],[460,448.5],[543,446],[657,438.7],[737,435.4],[829,428],[919,423],[963,420],[1000,418]],F1=[[0,521],[96,514.5],[216,505.7],[330,499],[460,490],[555,485.6],[655,479.7],[748,472.5],[829,465.6],[916,460],[1000,454.5]],A2=[[811,264.4],[829,263.8],[845,266],[893,275.5],[1000,274.7]],B2=[[807,304],[885,301.8],[933,300],[1000,297.8]],C2=[[798,347],[882,344],[929,342],[971,340],[1000,338.8]],O=[0,0],K=[480,480];
 return{
 stove:[[a,b,[[36,43],[139,141],[282,285],[451,453],[653,653],[900,896],Z]],[b,c,[[43,46],[78,82],[211,214],[366,370],[548,549],[769,766],Z]],[c,d,[[46,52],[150,153],[289,293],[457,458],[652,651],[891,887],Z]],[d,e,[[52,59],[88,91],[220,224],[373,376],[548,549],[761,759],Z]],[e,f,[[59,66],[157,160],[296,299],[458,459],[647,647],[878,874],Z]],[f,g,[[229,231],[378,379],[549,549],[647,647]]]],
 sink:[[A,B,[O,[77,79.5],[200.5,203],[321,322.6],[434,435],K]],[B,C1,[O,[15.5,20],[143,147],[265,268],[380.5,382],K]],[C1,D1,[O,[84,88],[208,210.5],[324,327],[436,438],K]],[D1,E1,[O,[25.5,30],[151,155],[269,271.6],[383,385],[491,491.6],[593,593],[691,691],[785.6,785.6],[878,876.5],[966,963],Z]],[E1,F1,[O,[92.6,96],[213.7,216],[326,330],[438,439],[543,542],[641,640],[737.5,737],[829,828],[919,916],Z]],[A2,B2,[[813,811],[845,843],[935,933],Z]],[B2,C2,[[811,807],[885,882],[974,971],Z]],[C2,D1,[[807,798],[838,836],[928.6,926],Z]]]};
})();
const OAK=(()=>{const L=[[[0,0],[1700,0]],[[0,67],[625,27],[1000,2],[1040,0],[1700,0]],[[0,95],[305,75],[777,43],[1180,14],[1380,0],[1700,0]],[[0,126],[537,87],[985,55],[1360,25],[1700,0]],[[0,160],[398,128],[886,90],[1293,58],[1700,28]],[[0,197],[335,167],[855,122],[1283,86],[1700,52]],[[0,234],[547,184],[1047,138],[1462,98],[1700,76]],[[0,277],[443,235],[982,180],[1427,135],[1700,107]],[[0,325],[208,303],[825,238],[1315,184],[1700,142]],[[0,376],[206,353],[748,290],[1275,230],[1700,181]],[[0,439],[338,395],[978,312],[1487,248],[1700,221]],[[0,499],[650,410],[1250,328],[1700,268]],[[0,573],[750,460],[1360,368],[1700,318]],[[0,656],[540,568],[1238,452],[1700,376]],[[0,750],[557,648],[888,588],[1538,468],[1700,438]],[[0,860],[468,765],[925,668],[1272,602],[1700,515]],[[0,985],[175,945],[480,875],[1125,730],[1335,685],[1700,605]],[[0,1131],[165,1090],[1020,875],[1187,833],[1700,705]],[[0,1194],[365,1194],[1080,1002],[1355,925],[1700,830]],[[0,1194],[1000,1194],[1445,1060],[1700,985]],[[0,1194],[1700,1194]]];
 const J=[[],[[625,636]],[[305,306],[777,795],[1180,1198]],[[537,545],[985,1007],[1360,1393]],[[398,400],[886,908],[1293,1325]],[[335,338],[855,876],[1283,1317]],[[547,557],[1047,1075],[1462,1503]],[[443,447],[982,1010],[1427,1468]],[[208,206],[825,848],[1315,1355]],[[748,770],[1275,1318]],[[338,340],[978,1013],[1487,1540]],[[650,668],[1250,1298]],[[750,777],[1360,1415]],[[540,557],[1238,1290]],[[888,925],[1538,1610]],[[468,480],[1272,1335]],[[175,165],[1125,1187]],[[1020,1080]],[[1355,1445]],[[1382,1452]]];
 const k=q=>[q[0]/1.7,q[1]/1.194],M=L.map(l=>l.map(k));return J.map((j,i)=>[M[i],M[i+1],[[0,0],...j.map(q=>[q[0]/1.7,q[1]/1.7]),[1000,1000]]])})();
const OAK_WALL=[[[0,0],[91.2,0],[0,603]],[[929,0],[1000,63],[1000,0]]];
/* turn rows into closed shapes */
const yAt=(l,x)=>{if(x<=l[0][0])return l[0][1];for(let i=1;i<l.length;i++)if(x<=l[i][0]){const a=l[i-1],b=l[i];return b[0]===a[0]?b[1]:mix(a[1],b[1],(x-a[0])/(b[0]-a[0]))}return l[l.length-1][1]};
const along=(l,a,b)=>[[a,yAt(l,a)],...l.filter(q=>q[0]>a+.5&&q[0]<b-.5),[b,yAt(l,b)]];
function cells(rows){const o=[];rows.forEach(([t,b,j],r)=>{for(let i=0;i<j.length-1;i++){const p=[...along(t,j[i][0],j[i+1][0]),...along(b,j[i][1],j[i+1][1]).reverse()],n=p.length,cx=p.reduce((s,q)=>s+q[0],0)/n,cy=p.reduce((s,q)=>s+q[1],0)/n,m=(j[i][1]+j[i+1][1])/2;
  o.push({p,cx,cy,r,i,n:j.length-1,v:0,dir:[60,yAt(b,m+30)-yAt(b,m-30)]})}});return o}
/* stone shapes for the stamped patio: smaller far away, bigger up close */
function stones(){const r=rng(17),P=[];let y=196,h=34;while(y<1080){for(let x=-60+r()*40;x<1060;x+=h*1.55)P.push([x+(r()-.5)*h*.9,y+(r()-.5)*h*.6]);y+=h;h*=1.17}
  return P.map((a,i)=>{const y0=Math.max(176,a[1]-260);let q=[[a[0]-260,y0],[a[0]+260,y0],[a[0]+260,a[1]+260],[a[0]-260,a[1]+260]];for(let j=0;j<P.length&&q.length;j++){const b=P[j];if(j===i||Math.abs(b[0]-a[0])>330||Math.abs(b[1]-a[1])>260)continue;const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,nx=b[0]-a[0],ny=b[1]-a[1],f=p=>(p[0]-mx)*nx+(p[1]-my)*ny,o=[];
      q.forEach((p,k)=>{const n=q[(k+1)%q.length],d0=f(p),d1=f(n);if(d0<=0)o.push(p);if(d0<0!==d1<0){const t=d0/(d0-d1);o.push([mix(p[0],n[0],t),mix(p[1],n[1],t)])}});q=o}
    return{p:q,cx:a[0],cy:a[1],v:0,j:r()}}).filter(s=>s.p.length>2)}

/* the oak floor as a drawing: the last panel of the comic, and the first thing the floor room shows, so one can become the other */
const oakLook=()=>PORT?[.36,.5]:[.5,.62];let _oak=null;
function oakPlan(c,P,R,g,lw,L=_oak||(_oak=cells(OAK))){paper(c,R.x,R.y,R.w,R.h,g,P.x,P.y);c.save();c.beginPath();c.rect(R.x,R.y,R.w,R.h);c.clip();c.strokeStyle='#fff';c.lineWidth=lw;c.globalAlpha=.75;c.beginPath();L.forEach(s=>{if(s.v>=1)return;s.p.forEach((q,i)=>{const x=P.x+q[0]/1000*P.w,y=P.y+q[1]/1000*P.h;i?c.lineTo(x,y):c.moveTo(x,y)});c.closePath()});c.stroke();c.restore()}
/* The rooms. Each one shows a job being done, and the scroll does the work. */
let W=0,H=0,SH=0,DP=1,PORT=true; /* set by the engine */
const box=(x,y,w,h)=>({x,y,w,h}), lr=(a,b,t)=>box(mix(a.x,b.x,t),mix(a.y,b.y,t),mix(a.w,b.w,t),mix(a.h,b.h,t));
const FULL=()=>box(0,0,W,H);
/* where the whole picture lands when its part v fills box R */
const spanOf=(v,R)=>{const w=R.w/(v[2]-v[0]),h=R.h/(v[3]-v[1]);return box(R.x-v[0]*w,R.y-v[1]*h,w,h)};
/* draw a picture whose full size is box P, but only the part inside R */
function pic(c,key,state,P,R,hd=1){
  const o=want(slugOf(key,state),hd&&meta(key).hd&&state!==2);if(!o.ok)return false;const s=PH.pairs[key]&&!state?PH.pairs[key].rect:[0,0,1,1],X=P.x+s[0]*P.w,Y=P.y+s[1]*P.h,Q=(s[2]-s[0])*P.w,Z=(s[3]-s[1])*P.h;
  const x0=Math.max(R.x,X),y0=Math.max(R.y,Y),x1=Math.min(R.x+R.w,X+Q),y1=Math.min(R.y+R.h,Y+Z);if(x1<=x0||y1<=y0)return true;const kx=o.w/Q,ky=o.h/Z;c.drawImage(o.im,(x0-X)*kx,(y0-Y)*ky,(x1-x0)*kx,(y1-y0)*ky,x0,y0,x1-x0,y1-y0);return true}
const clipTo=(c,R,f)=>{c.save();c.beginPath();c.rect(R.x,R.y,R.w,R.h);c.clip();f();c.restore()};
/* time-driven switch: runs 0..1 after its moment passes, and back if you scroll up */
function flip(r,name,on,dt,secs=.5){const m=r.m,v=m[name]||0,n=cl(v+(on?dt:-dt)/secs);if(n!==v)r.busy=1;if(on&&v===0)r.hit=name;return m[name]=n}
/* a framed picture on the blueprint, with dimension lines like an architect's sheet */
function frame(c,R,q=1){if(q<=0)return;c.save();c.globalAlpha=q;c.strokeStyle='#fff';c.lineWidth=PORT?3:4;c.strokeRect(R.x,R.y,R.w,R.h);c.lineWidth=1.3;const o=PORT?13:20,t=5,e=outC(cl(q)),mx=R.x+R.w/2,my=R.y+R.h/2;c.beginPath();
  const hx=R.w/2*e,hy=R.h/2*e;c.moveTo(mx-hx,R.y-o);c.lineTo(mx+hx,R.y-o);c.moveTo(R.x+R.w+o,my-hy);c.lineTo(R.x+R.w+o,my+hy);if(q>.9)for(const x of[R.x,R.x+R.w]){c.moveTo(x-t,R.y-o+t);c.lineTo(x+t,R.y-o-t);c.moveTo(x,R.y-o+t+2);c.lineTo(x,R.y-4)}
  if(q>.9)for(const y of[R.y,R.y+R.h]){c.moveTo(R.x+R.w+o-t,y+t);c.lineTo(R.x+R.w+o+t,y-t);c.moveTo(R.x+R.w+4,y);c.lineTo(R.x+R.w+o+t,y)}c.stroke();c.restore()}
const roomLeft=()=>SH-(SH*.1+28)-166;
const mainBox=a=>{if(PORT){const h=Math.min((W-44)/a,roomLeft()*.58);return box(16,SH*.1+28,h*a,h)}const h=Math.min(H*.72,W*.6/a),w=h*a;return box(W-w-64,(H-h)/2+8,w,h)};
const insetBox=(a,M)=>{if(PORT){const h=Math.min(roomLeft()-M.h-16,(W-44)/a),w=h*a;return box(16,M.y+M.h+16,w,h)}const w=Math.min(M.x-48-64,W*.26),h=w/a;return box(48,M.y,w,h)};
function label(c,x,y,t,after){c.font=FONT(PORT?17:23);c.textAlign='left';c.textBaseline='middle';const w=c.measureText(t).width+(PORT?18:26),h=PORT?29:40;c.fillStyle=after?C.amber:'#fff';c.fillRect(x,y,w,h);c.fillStyle=C.navy;c.fillText(t,x+(PORT?9:13),y+h*.54)}
/* print-dot circle growing from a point, revealing whatever draw() paints */
function dotReveal(c,cx,cy,t,draw){
  if(t<=0)return;const e=smooth(t),far=Math.hypot(Math.max(cx,W-cx),Math.max(cy,H-cy)),g=PORT?18:26,f=e*(far+g*8);
  if(t>=1){draw(c);return}if(QUAL.low){c.save();c.beginPath();c.arc(cx,cy,f,0,TAU);c.clip();draw(c);c.restore();return}
  const a=scratch(),x=a.getContext('2d');x.setTransform(DP,0,0,DP,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,W,H);draw(x);x.globalCompositeOperation='destination-in';x.fillStyle='#000';
  x.beginPath();const ca=Math.cos(.26),sa=Math.sin(.26),R=Math.hypot(W,H)/2+g,in0=f-g*8;if(in0>0){x.moveTo(cx+in0+g,cy);x.arc(cx,cy,in0+g*.6,0,TAU)}
  for(let v=-R;v<R;v+=g)for(let u=-R;u<R;u+=g){const px=W/2+u*ca-v*sa,py=H/2+u*sa+v*ca;if(px<-g||px>W+g||py<-g||py>H+g)continue;const d=Math.hypot(px-cx,py-cy);if(d<in0||d>f)continue;const q=cl((f-d)/(g*8))*g*.76;x.moveTo(px+q,py);x.arc(px,py,q,0,TAU)}
  x.fill();x.globalCompositeOperation='source-over';c.drawImage(a,0,0,W,H)}
let _scr=null;const scratch=()=>{const w=Math.round(W*DP),h=Math.round(H*DP);if(!_scr||_scr.width!==w||_scr.height!==h){drop(_scr);_scr=canvas(w,h)}return _scr};
/* slide from one full picture to the next, like panels on a strip */
function push(c,t,a,b,vert){const e=inOut(cl(t)),g=PORT?12:20;if(e<=0)return a(c);if(e>=1)return b(c);c.save();if(vert){c.translate(0,-e*(H+g));a(c);c.translate(0,H+g);clipTo(c,FULL(),()=>b(c))}else{c.translate(-e*(W+g),0);clipTo(c,FULL(),()=>a(c));c.translate(W+g,0);clipTo(c,FULL(),()=>b(c))}c.restore()}

/* a before and after job. q runs 0..1: work, finish, step back and look at it framed */
function job(c,r,o){
  const m=meta(o.key),as=m.w/m.h,B=m.rect,A=FULL(),pull=inOut(seg(o.q,.68,.88)),w=seg(o.q,.03,.6),fx=mix(o.pan[0],o.pan[1],smooth(seg(o.q,.03,.62)));
  const v0=viewFor(o.key,W/H,fx,o.fy||.5,PORT?1:1.04,B),P0=spanOf(v0,A),M=mainBox(as),P=lr(P0,M,pull),R=lr(A,M,pull),done=flip(r,o.key+'D',o.q>.63,r.dt,.55);
  clipTo(c,R,()=>{
    if(!o.ghost&&done<1)pic(c,o.key,0,P,R);
    if(done<1)o.work(c,P,R,w,v0);
    if(done>0){c.globalAlpha=smooth(done);pic(c,o.key,1,P,R);c.globalAlpha=1;if(done<1&&o.glow){c.fillStyle=`rgba(255,214,107,${.42*Math.sin(done*Math.PI)})`;c.fillRect(R.x,R.y,R.w,R.h)}}
  });
  frame(c,R,seg(pull,.6,1));
  const q=back(seg(o.q,.84,.95),1.1);if(q>0){const bA=(m.w*(B[2]-B[0]))/(m.h*(B[3]-B[1])),I=insetBox(bA,M);if(I.h>50){c.save();c.globalAlpha=cl(q*2);c.translate((1-q)*-60,0);const vb=spanOf(B,I);clipTo(c,I,()=>pic(c,o.key,0,vb,I,0));c.strokeStyle='#fff';c.lineWidth=PORT?3:4;c.strokeRect(I.x,I.y,I.w,I.h);label(c,I.x,I.y,T('before'));c.restore();label(c,M.x,M.y,T('after'),1)}}
  return{v0,P,R}}
/* pieces that pop into place once the work reaches them */
function popIn(c,r,list,P,R,key,hit,state=1){
  const pt=q=>[P.x+q[0]/1000*P.w,P.y+q[1]/1000*P.h],done=new Path2D();let any=0;const mov=[];
  for(const s of list){const on=hit(s),v=s.v;s.v=cl(v+(on?r.dt:-r.dt*1.6)/.26);if(s.v!==v)r.busy=1;if(v===0&&s.v>0)r.ticks++;if(s.v<=0)continue;if(s.v>=1){const a=s.p.map(pt);done.moveTo(...a[0]);a.slice(1).forEach(q=>done.lineTo(...q));done.closePath();any=1}else mov.push(s)}
  if(any){c.save();c.clip(done);pic(c,key,state,P,R);c.restore()}
  for(const s of mov){const a=s.p.map(pt),x=P.x+s.cx/1000*P.w,y=P.y+s.cy/1000*P.h,e=back(s.v,2.4),k=mix(1.5,1,e);c.save();c.globalAlpha=cl(s.v*3);c.translate(x,y-(1-s.v)*16);c.scale(k,k);c.translate(-x,-y);poly(c,a);c.save();c.clip();pic(c,key,state,P,R);c.fillStyle=`rgba(255,255,255,${.55*(1-s.v)})`;c.fillRect(R.x,R.y,R.w,R.h);c.restore();c.lineWidth=2;c.strokeStyle='#fff';c.stroke();c.restore()}
}

const ROOM={
/* ---- lights: the drawing we just stepped into gets switched on ---- */
lights:{need:['lantern','darkfan','ringfan','whitefan','steelfan','solar','motion','sconce'],draw(c,r,p){
  const A=FULL(),m=meta('lantern'),fx=mix(m.focus[0],.34,smooth(seg(p,.12,.29))),v=viewFor('lantern',W/H,fx,.5),P=spanOf(v,A),on=flip(r,'lamp',p>.045,r.dt,.95),bx=P.x+.692*P.w,by=P.y+.5*P.h;
  const PB=PORT?box(16,SH*.125+8,W-32,Math.min(W*1.16,SH*.56)):box(W*.37,H*.1,W*.58,H*.8);
  const k=seg(p,.27,.33),F=lr(A,PB,inOut(k));
  const lamp=x=>{if(on<1)pic(x,'lantern',2,P,A);dotReveal(x,bx,by,on,y=>{pic(y,'lantern',1,P,A)});
    if(on>0){const f=on<.5?(Math.sin(on*60)>-.2?1:.35):1,g=x.createRadialGradient(bx,by,0,bx,by,Math.max(W,H)*.42),a=(.62*(1-on)+.2)*f;g.addColorStop(0,`rgba(255,226,150,${a})`);g.addColorStop(1,'rgba(255,214,107,0)');x.fillStyle=g;x.fillRect(0,0,W,H)}};
  if(p<.27){lamp(c);return}
  /* fans: each sweep of the blades wipes in the next one */
  const fans=['darkfan','ringfan','whitefan','steelfan'],q=seg(p,.31,.72)*4,i=Math.min(3,Math.floor(q)),f=i>=3&&q>=4?1:q-i,view=key=>{const M=meta(key);return spanOf(viewFor(key,F.w/F.h,M.focus[0],M.focus[1]),F)},hub=key=>{const s=view(key),M=meta(key);return[s.x+M.focus[0]*s.w,s.y+M.focus[1]*s.h]};
  const grid=seg(p,.75,.80);
  if(grid<1){c.save();if(grid>0)c.globalAlpha=1-grid;
    const sw=smooth(seg(f,.12,.72)),old=i===0?null:fans[i-1],nu=fans[i],h1=hub(nu),h0=i?hub(old):h1,cx=mix(h0[0],h1[0],sw),cy=mix(h0[1],h1[1],sw),turn=(i+sw)*TAU/5*2;
    clipTo(c,F,()=>{if(old)pic(c,old,1,view(old),F);else{if(k<1||sw<1){const vl=viewFor('lantern',F.w/F.h,.34,.5),PL=spanOf(vl,F);pic(c,'lantern',1,PL,F)}}
      if(sw>0){c.save();if(sw<1){const RR=Math.hypot(W,H);c.beginPath();for(let b=0;b<5;b++){const a=b*TAU/5+turn;c.moveTo(cx,cy);c.arc(cx,cy,RR,a-sw*TAU/5,a);c.closePath()}c.clip()}pic(c,nu,1,view(nu),F);c.restore()}});
    if(sw>0&&sw<1){const L=Math.hypot(F.w,F.h)*.62,a0=Math.sin(sw*Math.PI);c.save();c.globalAlpha=cl(a0*2.4)*(grid?1-grid:1);c.translate(cx,cy);c.rotate(turn);for(let b=0;b<5;b++){c.rotate(TAU/5);c.beginPath();c.moveTo(L*.12,-9);c.lineTo(L*.26,-L*.055);c.lineTo(L*.96,-L*.075);c.quadraticCurveTo(L*1.02,0,L*.96,L*.03);c.lineTo(L*.26,L*.02);c.lineTo(L*.12,9);c.closePath();c.fillStyle='rgba(13,56,119,.93)';c.fill();c.lineWidth=2.5;c.strokeStyle='#fff';c.stroke();c.beginPath();c.moveTo(L*.28,-L*.02);c.lineTo(L*.93,-L*.03);c.lineWidth=1;c.stroke()}c.beginPath();c.arc(0,0,L*.13,0,TAU);c.fillStyle=C.bpd;c.fill();c.lineWidth=2.5;c.stroke();c.beginPath();c.arc(0,0,L*.06,0,TAU);c.stroke();c.restore()}
    frame(c,F,k*(1-grid));c.restore()}
  /* three small jobs, each with its own switch */
  if(p>.72){const G=PORT?10:16,ch=(PB.h-G)/2;['solar','motion','sconce'].forEach((key,j)=>{const s=flip(r,'s'+j,p>.735+j*.035,r.dt,.42);if(s<=0)return;const cw=j<2?(PB.w-G)/2:PB.w,e=back(s,1.5),B=box(PB.x+(j%2)*(cw+G),PB.y+(j>1)*(ch+G),cw,ch),M=meta(key),lit=flip(r,'l'+j,p>.8+j*.055,r.dt,.5),V=spanOf(viewFor(key,cw/ch,M.focus[0],M.focus[1]),B);c.save();c.translate(B.x+cw/2,B.y+ch/2);c.scale(e,e);c.translate(-B.x-cw/2,-B.y-ch/2);clipTo(c,B,()=>{pic(c,key,1,V,B);if(lit<1){c.fillStyle=`rgba(9,43,94,${.8*(1-(lit<.4?(Math.sin(lit*70)>0?.7:0):smooth(seg(lit,.4,1))))})`;c.fillRect(B.x,B.y,cw,ch)}});c.lineWidth=PORT?3:4;c.strokeStyle='#fff';c.strokeRect(B.x,B.y,cw,ch);c.restore()})}
}},
/* ---- paint: a drawn room, rolled into the real one ---- */
paint:{need:['mustard1','green1','hall0','hall1','hall2'],draw(c,r,p){
  const A=FULL(),n=PORT?3:5,at=(key,z=1)=>{const m=meta(key);return spanOf(viewFor(key,W/H,m.focus[0],m.focus[1],z),A)};
  const roll=(key,under,q,col,dark,flipd)=>{ /* lanes, one after another, down then up */
    const P=at(key);under(c);const lw=W/n,x=q*n;for(let j=0;j<n;j++){const f=cl(x-j);if(f<=0)continue;const J=flipd?n-1-j:j,down=(j%2===0)!==!!flipd,e=smooth(f),y=down?-60+e*(H+120):H+60-e*(H+120),x0=J*lw,xl=J?x0-10:-9,xr=J<n-1?x0+lw+10:W+9,rag=s=>Math.sin(s*.55+J*7)*2.6+Math.sin(s*1.9+J)*1.8;
      c.save();c.beginPath();const S=44,y0=down?-9:H+9;for(let s=0;s<=S;s++)c.lineTo(xl+rag(s),mix(y0,y,s/S));for(let s=S;s>=0;s--)c.lineTo(xr+rag(s+60),mix(y0,y,s/S));c.closePath();c.clip();pic(c,key,1,P,A);
      if(f<1){const L=H*.42,g=c.createLinearGradient(0,y,0,down?y-L:y+L);g.addColorStop(0,col);g.addColorStop(.35,col);g.addColorStop(1,dark);c.fillStyle=g;c.fillRect(xl-8,down?y-L:y,xr-xl+16,L)}c.restore();
      if(f<1){r.noise=1;roller(c,x0+lw/2,y,lw*1.02,col,y)}}};
  const strip3=(c2)=>{ /* the hallway, in the order it happened */
    const q=seg(p,.7,.97),ks=['hall0','hall1','hall2'];if(PORT){const x=q<.5?inOut(seg(q,.06,.42)):1+inOut(seg(q,.54,.92)),g=10;ks.forEach((key,i)=>{const B=box((i-x)*(W+g),0,W,H),m=meta(key);if(B.x>W||B.x<-W)return;clipTo(c2,B,()=>pic(c2,key,1,spanOf(viewFor(key,W/H,m.focus[0]+(i-x)*.06,m.focus[1]),B),B));c2.fillStyle='#fff';c2.fillRect(B.x-g,0,g,H)})}
    else{const g=22,h=H*.76,w=Math.min(h*.72,(W-96-g*2)/3),x0=(W-w*3-g*2)/2;ks.forEach((key,i)=>{const e=i?back(seg(q,-.04+i*.3,.16+i*.3),1.1):1;if(e<=0)return;const B=box(x0+i*(w+g),H*.1+(1-e)*H,w,h),m=meta(key);clipTo(c2,B,()=>pic(c2,key,1,spanOf(viewFor(key,w/h,m.focus[0],m.focus[1]),B),B));frame(c2,B,cl(e))})}};
  if(p<.4)roll('mustard1',x=>pic(x,'mustard1',2,at('mustard1'),A),seg(p,.03,.33),'#a9690c','rgba(169,105,12,0)');
  else if(p<.62)roll('green1',x=>pic(x,'mustard1',1,at('mustard1'),A),seg(p,.4,.6),'#23463a','rgba(35,70,58,0)',1);
  else push(c,seg(p,.64,.7),x=>pic(x,'green1',1,at('green1'),A),x=>{x.clearRect(0,0,W,H);strip3(x)},1);
}},
/* ---- kitchen: every tile goes up where it sits in the photo ---- */
kitchen:{need:['sink','stove','hex1','hex2'],draw(c,r,p){
  const wall=(key,q,pan)=>x=>{const L=r.m['c'+key]||(r.m['c'+key]=cells(TILE[key]));const mx=Math.max(...L.map(s=>s.r));job(x,r,{key,q,pan,glow:1,work(c2,P,R,w,v0){
      const edge=PORT?mix(-40,(v0[0]+(v0[2]-v0[0])*mix(.55,1.35,w))*1000,seg(w,0,.12)):mix(-60,1250,w);popIn(c2,r,L,P,R,key,s=>edge>s.cx+(mx-s.r)*22+((s.i*37+s.r*61)%50))}})};
  if(p<.47)wall('sink',seg(p,0,.45),[.1,.9])(c);
  else if(p<.9)push(c,seg(p,.47,.52),wall('sink',1,[.1,.9]),wall('stove',seg(p,.51,.88),[.16,.8]));
  else{ /* honeycomb turn into the hex tile kitchen */
    const t=seg(p,.9,.985);wall('stove',1,[.16,.8])(c);const m=meta('hex1'),P=spanOf(viewFor('hex1',W/H,mix(.42,.6,seg(p,.9,1)),m.focus[1]),FULL()),s=PORT?44:64,dx=s*Math.sqrt(3),R=FULL();c.save();c.beginPath();const rim=new Path2D();
    for(let j=-1,y=0;y<H+s*2;y+=s*1.5,j++)for(let x=(j&1?dx/2:0)-dx;x<W+dx;x+=dx){const q=cl(t*2.3-(x/W*.6+(1-y/H)*.7));if(q<=0)continue;const z=s*back(q,1.4)*1.03;for(let a=0;a<6;a++){const X=x+Math.cos(a*TAU/6+TAU/12)*z,Y=y+Math.sin(a*TAU/6+TAU/12)*z;a?c.lineTo(X,Y):c.moveTo(X,Y);if(q<1){a?rim.lineTo(X,Y):rim.moveTo(X,Y)}}c.closePath();if(q<1)rim.closePath()}
    c.clip();pic(c,'hex1',1,P,R);c.restore();c.lineWidth=2.5;c.strokeStyle='#fff';c.stroke(rim)}
}},
/* ---- floors: planks slide home one at a time ---- */
floors:{need:['oak1','redfloor2','darkfloor1'],draw(c,r,p){
  const A=FULL(),L=r.m.oak||(r.m.oak=cells(OAK)),fx=PORT?mix(.36,.6,smooth(seg(p,.02,.5))):.5,P=spanOf(viewFor('oak1',W/H,fx,oakLook()[1]),A),pt=q=>[P.x+q[0]/1000*P.w,P.y+q[1]/1000*P.h];
  const oak=x=>{
    const w=seg(p,.03,.5),tot=20;if(w<1||L.some(s=>s.v<1))oakPlan(x,P,A,PORT?19:26,1.2,L);
    const done=new Path2D(),mov=[];let any=0;L.forEach(s=>{const v=s.v,on=w*(tot+1.4)>s.r+s.i/s.n*1.1;s.v=cl(v+(on?r.dt:-r.dt*1.6)/.42);if(s.v!==v)r.busy=1;if(v<.8&&s.v>=.8)r.ticks+=2;if(s.v<=0)return;if(s.v>=1){s.p.forEach((q,i)=>{const a=pt(q);i?done.lineTo(...a):done.moveTo(...a)});done.closePath();any=1}else mov.push(s)});
    if(any){x.save();x.clip(done);pic(x,'oak1',1,P,A);x.restore()}
    mov.forEach(s=>{const e=back(s.v,1.25),l=Math.hypot(s.dir[0]*P.w,s.dir[1]*P.h),d=(1-e)*W*(PORT?1.15:.7);x.save();x.translate(s.dir[0]*P.w/l*d,s.dir[1]*P.h/l*d-(1-e)*10);poly(x,s.p.map(pt));x.save();x.clip();const back0=box(-W*2,-H,W*5,H*3);pic(x,'oak1',1,P,back0);x.restore();x.lineWidth=2;x.strokeStyle='#fff';x.stroke();x.restore()});
    x.save();x.beginPath();OAK_WALL.forEach(w2=>{w2.forEach((q,i)=>{const a=pt(q);i?x.lineTo(...a):x.moveTo(...a)});x.closePath()});x.globalAlpha=smooth(seg(w,0,.07));x.clip();pic(x,'oak1',1,P,A);x.restore();
  };
  const red=x=>{const m=meta('redfloor2'),P2=spanOf(viewFor('redfloor2',W/H,.5,.62),A),q=seg(p,.6,.78),n=PORT?8:12,vx=P2.x+.86*P2.w,vy=P2.y-1.1*P2.h,yb=P2.y+P2.h,top=P2.y+.262*P2.h;pic(x,'redfloor2',2,P2,A);
    if(q>0){x.save();x.globalAlpha=smooth(cl(q*5));clipTo(x,box(0,0,W,Math.max(0,top)),()=>pic(x,'redfloor2',1,P2,A));x.restore()}
    for(let i=0;i<n;i++){const f=cl(q*(n+3)/3.4-i/3.4*1.0),e=outC(f);if(f<=0)continue;const X=j=>mix(-W*1.4,W*1.02,j/n),lx=(j,y)=>vx+(X(j)-vx)*(y-vy)/(yb-vy),y0=mix(H*1.05,top,e);x.save();poly(x,[[lx(i,y0)-.6,y0],[lx(i+1,y0)+.6,y0],[lx(i+1,H+20)+.6,H+20],[lx(i,H+20)-.6,H+20]]);x.save();x.clip();pic(x,'redfloor2',1,P2,A);x.restore();if(f<1){x.lineWidth=2;x.strokeStyle='#fff';x.stroke()}x.restore()}
    if(q>=1)pic(x,'redfloor2',1,P2,A)};
  const last=x=>{const m=meta('darkfloor1'),t=flip(r,'room',p>.865,r.dt,1),P3=spanOf(viewFor('darkfloor1',W/H,mix(.4,.52,seg(p,.8,1)),m.focus[1]),A);if(t<1)pic(x,'darkfloor1',2,P3,A);dotReveal(x,W*.5,H,t,y=>pic(y,'darkfloor1',1,P3,A))};
  if(p<.54)oak(c);else if(p<.8)push(c,seg(p,.54,.6),oak,red);else push(c,seg(p,.8,.86),red,last);
}},
/* ---- patios: a new coat, poured, then stone by stone ---- */
patios:{need:['red','stamp','redwalk'],draw(c,r,p){
  const pour=q=>x=>job(x,r,{key:'red',q,pan:[.3,.72],fy:.7,work(c2,P,R,w){if(w<=0)return;const n=26,f=i=>{const u=i/n;return 372+mix(-90,800,smooth(w))+Math.sin(u*9+1)*34+Math.sin(u*21+w*7)*16+Math.sin(u*4.2+w*5)*52},a=[];for(let i=0;i<=n;i++)a.push([P.x+i/n*P.w,P.y+f(i)/1000*P.h]);
      const line=()=>{c2.moveTo(...a[0]);for(let i=1;i<a.length;i++){const o=a[i-1],b=a[i];c2.quadraticCurveTo(o[0],o[1],(o[0]+b[0])/2,(o[1]+b[1])/2)}c2.lineTo(...a[n])};
      c2.save();c2.beginPath();line();c2.lineTo(P.x+P.w,-99);c2.lineTo(P.x,-99);c2.closePath();c2.clip();pic(c2,'red',1,P,R);c2.lineJoin='round';c2.beginPath();line();c2.lineWidth=PORT?34:46;c2.strokeStyle='rgba(120,14,8,.5)';c2.stroke();c2.beginPath();line();c2.lineWidth=PORT?16:22;c2.strokeStyle='#c8331f';c2.stroke();c2.restore();
      c2.save();c2.translate(0,PORT?-7:-10);c2.beginPath();line();c2.lineWidth=PORT?3:4;c2.strokeStyle='rgba(255,255,255,.85)';c2.stroke();c2.restore();if(w<1)r.noise=1}});
  const stone=q=>x=>{const L=r.m.st||(r.m.st=stones());job(x,r,{key:'stamp',q,pan:[.2,.72],fy:.55,work(c2,P,R,w,v0){const u=PORT?(v0[0]+(v0[2]-v0[0])*mix(-.2,1.5,w))*1000:mix(-120,1300,w);popIn(c2,r,L,P,R,'stamp',s=>u>s.cx+s.j*110+(1000-s.cy)*.07)}})};
  const walk=x=>{const m=meta('redwalk'),t=seg(p,.88,.99),P=spanOf(viewFor('redwalk',W/H,.5,mix(.35,.6,t),1.02),FULL()),A=FULL(),n=9;pic(x,'redwalk',2,P,A);for(let i=0;i<n;i++){const f=outC(cl(t*2.2-(n-1-i)*.13));if(f<=0)continue;const h=H/n;clipTo(x,box(i%2?W*(1-f):0,i*h-.5,W*f,h+1),()=>pic(x,'redwalk',1,P,A))}};
  if(p<.43)pour(seg(p,0,.41))(c);else if(p<.84)push(c,seg(p,.43,.485),pour(1),stone(seg(p,.475,.82)));else push(c,seg(p,.84,.895),stone(1),walk);
}},
/* ---- yards: strip raked, path cleared ---- */
yards:{need:['curb','path'],draw(c,r,p){
  const blow=(key,q,pan)=>x=>job(x,r,{key,q,pan,ghost:1,work(c2,P,R,w){sweep(c2,r,key,P,R,w*1.75-.25,1);if(w>0&&w<1)r.noise=1}});
  const rake=q=>x=>job(x,r,{key:'curb',q,pan:[.5,.44],fy:.45,work(c2,P,R,w){const y=mix(-70,H+130,smooth(w)),n=PORT?15:26,tw=W/n;c2.save();c2.beginPath();c2.moveTo(0,-9);c2.lineTo(W,-9);for(let i=n;i>0;i--){c2.lineTo(i*tw,y-26);c2.lineTo((i-.5)*tw,y)}c2.lineTo(0,y-26);c2.closePath();c2.clip();pic(c2,'curb',1,P,R);c2.restore();if(w>0&&w<1){r.noise=1;raker(c2,W*.5+Math.sin(w*16)*W*.03,y,W*1.04,n)}}});
  if(p<.5)rake(seg(p,0,.49))(c);else push(c,seg(p,.5,.57),rake(1),blow('path',seg(p,.56,1),[.55,.55]));
}}};

/* the before picture leaves in leaf-shaped pieces as lead passes over it; the after is underneath */
function sweep(c2,r,key,P,R,lead,vert,patch){if(lead<=-.6){pic(c2,key,0,P,R);patch&&patch();return}pic(c2,key,1,P,R);
  const nx=PORT?11:24,ny=PORT?22:15,cw=W/nx,ch=H/ny,st=new Path2D(),fly=[],rn=rng(41);
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=rn(),b=rn(),d=rn(),u=(i+.5)/nx,v=(j+.5)/ny,pos=vert===1?1-v:vert?u+v*.05:u*.8+v*.2,t=(lead-pos-a*.18)/.36;if(t<=-.55)st.rect(i*cw-.5,j*ch-.5,cw+1,ch+1);else if(t<=0){const q=mix(.62,.9,-t/.55);st.moveTo((i+.5+q)*cw,(j+.5)*ch);st.ellipse((i+.5)*cw,(j+.5)*ch,cw*q,ch*q,(b-.5)*.9,0,TAU)}else if(t<1&&(QUAL.bits===1||a<QUAL.bits))fly.push([i,j,t,a,b,d])}
      c2.save();c2.clip(st);pic(c2,key,0,P,R);patch&&patch();c2.restore();
      for(const[i,j,t,a,b,d]of fly){const e=t*t,X=(i+.5)*cw+(vert===1?(b-.5)*W*.5*e:e*W*(.5+a*.6)),Y=(j+.5)*ch-e*H*(vert===1?.55+a*.3:.12+b*.34)+Math.sin(t*7+a*6)*14*t,z=1-t*.55;c2.save();c2.translate(X,Y);c2.rotate((a-.4)*5*t);c2.scale(z,z*(1-.6*Math.abs(Math.sin(t*8+b*6))));c2.globalAlpha=1-seg(t,.7,1);c2.beginPath();c2.moveTo(-cw*.62,0);c2.quadraticCurveTo(0,-ch*(.5+d*.3),cw*.62,0);c2.quadraticCurveTo(0,ch*(.5+d*.3),-cw*.62,0);c2.clip();c2.translate(-(i+.5)*cw,-(j+.5)*ch);pic(c2,key,0,P,box(i*cw-cw*.2,j*ch-ch*.4,cw*1.4,ch*1.8));c2.restore()}}

/* ---- tools ---- */
function roller(c,x,y,w,col,spin){const h=Math.max(44,w*.3);c.save();c.translate(x,y);c.lineJoin='round';
  c.strokeStyle='#dfe7f3';c.lineCap='round';const rod=()=>{c.beginPath();c.moveTo(w*.5,0);c.lineTo(w*.56,0);c.lineTo(w*.56,h*.95);c.lineTo(w*.06,h*1.45);c.lineTo(w*.06,h*2.1)};c.lineWidth=13;c.strokeStyle=C.navy;rod();c.stroke();c.lineWidth=7;c.strokeStyle='#dfe7f3';rod();c.stroke();
  c.fillStyle=C.amber;c.strokeStyle=C.navy;c.lineWidth=4;c.beginPath();c.rect(-w*.005,h*2,w*.13,h*2.4);c.fill();c.stroke();
  c.beginPath();c.rect(-w/2,-h/2,w,h);c.fillStyle=col;c.fill();c.save();c.clip();const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,'rgba(0,0,0,.42)');g.addColorStop(.3,'rgba(255,255,255,.28)');g.addColorStop(.55,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.5)');c.fillStyle=g;c.fillRect(-w/2,-h/2,w,h);
  c.fillStyle='rgba(255,255,255,.2)';const rn=rng(6);for(let i=0;i<60;i++){const u=(rn()-.5)*w,a=((rn()*TAU+spin/h*2)%TAU+TAU)%TAU;if(a<Math.PI)c.fillRect(u,-Math.cos(a)*h/2,5,2.4*Math.sin(a)+.4)}c.restore();c.stroke();
  c.fillStyle='#dfe7f3';for(const s of[-1,1]){c.beginPath();c.rect(s*w/2-(s>0?0:7),-h*.36,7,h*.72);c.fill();c.stroke()}c.restore()}
function raker(c,x,y,w,n){c.save();c.translate(x,y);c.lineJoin='round';c.strokeStyle=C.navy;c.fillStyle='#c8d2e2';c.lineWidth=2.5;for(let i=0;i<n;i++){const u=(i+.5)/n*w-w/2;c.beginPath();c.moveTo(u-5,-54);c.lineTo(u+5,-54);c.lineTo(u+2,2);c.lineTo(u-2,2);c.closePath();c.fill();c.stroke()}c.lineWidth=4;c.beginPath();c.rect(-w/2,-74,w,22);c.fillStyle=C.red;c.fill();c.stroke();c.beginPath();c.moveTo(-15,-74);c.lineTo(-11,-H*.9);c.lineTo(11,-H*.9);c.lineTo(15,-74);c.closePath();c.fillStyle='#d9a35c';c.fill();c.stroke();c.restore()}
/* Three more of his services, each done with the real photo: baseboards, a TV mount, and hauling the junk away. */
/* Traced in thousandths of the picture. a is the end that meets the corner, b the end it slides in from. */
const TRIM={
 oakroom1:[{a:[648,588],b:[418,1000],p:[[646,582],[578,701],[521,800],[465,900],[407,1000],[428,1000],[482,900],[537,800],[591,701],[650,594]]},
  {a:[648,588],b:[1000,594],p:[[646,581.8],[720,582.9],[800,583.9],[880,584.8],[1000,586.8],[1000,600.9],[880,598.9],[800,597],[720,595.1],[650,594]]}],
 oakroom2:[{a:[240,807],b:[0,889],p:[[0,877.5],[60,858.3],[120,837.5],[180,817.6],[240,797.6],[240,816.8],[180,837.5],[120,858.3],[60,879.9],[0,900.3]]},
  {a:[657,664],b:[500,717],p:[[500,709],[540,695.8],[580,682.8],[620,670.7],[657,658.3],[658.5,670.2],[620,682.8],[580,696.6],[540,710.5],[500,724.7]]},
  {a:[657,664],b:[1000,748],p:[[657,658.3],[740,676.8],[820,695.8],[900,715.6],[1000,739.4],[1000,755.9],[900,730.3],[820,710.5],[740,689.7],[658.5,670.2]]}]};
const FAR=()=>box(-W*3,-H*3,W*7,H*7), onPic=P=>q=>[P.x+q[0]/1000*P.w,P.y+q[1]/1000*P.h];
/* short ticks where a nail goes in */
function nails(c,A,B,k,n){c.strokeStyle='#fff';c.lineCap='round';for(let j=0;j<n;j++){const t=cl(k*1.7-j*.7/n);if(t<=0||t>=1)continue;const x=mix(A[0],B[0],(j+.6)/(n+.2)),y=mix(A[1],B[1],(j+.6)/(n+.2));c.globalAlpha=1-t*t;c.lineWidth=PORT?2.4:3.2;c.beginPath();for(let i=0;i<7;i++){const a=i*TAU/7-.4,u=5+t*(PORT?13:20),z=u+(PORT?8:13)*(1-t*.6);c.moveTo(x+Math.cos(a)*u,y+Math.sin(a)*u);c.lineTo(x+Math.cos(a)*z,y+Math.sin(a)*z)}c.stroke()}c.globalAlpha=1;c.lineCap='butt'}
function boards(c,r,key,P,q){
  const L=TRIM[key],pt=onPic(P);pic(c,key,1,P,FULL());
  L.forEach((s,i)=>{const v=flip(r,key+i,q>(i+.1)/L.length,r.dt,.5),k=flip(r,key+'k'+i,v>=1,r.dt,.6),a=s.p.map(pt),A=pt(s.a),B=pt(s.b);
    if(v<1){c.save();poly(c,a);c.clip();paper(c,0,0,W,H,PORT?19:26,P.x,P.y);c.restore();poly(c,a);c.lineWidth=PORT?1.6:2;c.strokeStyle='#fff';c.stroke()}
    if(v>0&&v<1){const e=back(v,1),d=(1-e)*1.12;c.save();c.translate((B[0]-A[0])*d,(B[1]-A[1])*d-(1-cl(e))*22);poly(c,a);c.save();c.clip();pic(c,key,1,P,FAR());c.restore();c.lineWidth=PORT?2.5:3.5;c.strokeStyle='#fff';c.stroke();c.restore()}
    if(k>0&&k<1)nails(c,A,B,k,PORT?4:6)})}
ROOM.trim={need:['oakroom1','oakroom2'],draw(c,r,p){const A=FULL();
  const one=x=>boards(x,r,'oakroom1',spanOf(viewFor('oakroom1',W/H,PORT?mix(.5,.66,smooth(seg(p,.12,.42))):.6,.66,PORT?1.1:1),A),seg(p,.08,.4));
  const two=x=>boards(x,r,'oakroom2',spanOf(viewFor('oakroom2',W/H,PORT?mix(.2,.72,smooth(seg(p,.6,.94))):.5,.76),A),seg(p,.55,.94));
  push(c,seg(p,.46,.54),one,two)}};

/* the TV mount: wall plate, arm, television */
const MOUNT=(()=>{const g=[
  [[[35,468],[215,491],[420,535],[680,588],[676,606],[500,612],[355,590],[180,556],[62,534],[37,533]],[[30,962],[170,945],[350,918],[460,905],[560,900],[690,898],[698,938],[610,948],[460,970],[330,992],[215,1014],[45,1029],[28,1025]],[[178,554],[215,563],[206,600],[204,942],[172,948],[180,700]],[[355,586],[468,606],[468,690],[466,825],[466,907],[352,922]],[[572,606],[597,606],[597,902],[572,902]]],
  [[[385,640],[430,612],[500,608],[640,598],[676,605],[678,632],[729,634],[729,690],[640,688],[470,686],[386,684]],[[384,826],[480,828],[612,828],[640,822],[729,822],[729,882],[712,898],[690,882],[665,900],[655,922],[640,900],[610,896],[386,898]],[[638,670],[664,670],[664,830],[638,830]],[[696,688],[717,688],[717,824],[696,824]],[[662,716],[800,714],[830,710],[922,718],[914,788],[830,792],[775,792],[662,786]]],
  [[[1234,0],[1300,0],[1300,150],[1072,1291],[888,1291],[908,1165],[912,1100],[926,912],[894,908],[922,730],[966,548],[996,552],[1062,364],[1080,366],[1075,420],[1130,230],[1170,130]]]];
 const area=p=>p.reduce((s,q,i)=>{const n=p[(i+1)%p.length];return s+q[0]*n[1]-n[0]*q[1]},0);
 return g.map(s=>s.map(p=>{const o=p.map(q=>[q[0]/1.3,q[1]/1.291]);return area(o)<0?o.reverse():o}))})();
ROOM.tv={need:['tvmount'],draw(c,r,p){
  const A=FULL(),P=spanOf(viewFor('tvmount',W/H,PORT?mix(.2,.76,smooth(seg(p,.2,.66))):.5,PORT?.52:.56,1.02),A),pt=onPic(P),all=flip(r,'all',p>.76,r.dt,.8);
  const path=g=>{const o=new Path2D();g.forEach(s=>{s.map(pt).forEach((q,i)=>i?o.lineTo(...q):o.moveTo(...q));o.closePath()});return o};
  if(all<1){paper(c,0,0,W,H,PORT?19:26,P.x,P.y);c.strokeStyle='#fff';c.lineWidth=PORT?1.7:2.2;c.lineJoin='round';MOUNT.forEach(g=>c.stroke(path(g)));
    MOUNT.forEach((g,i)=>{const v=flip(r,'m'+i,p>[.1,.33,.54][i],r.dt,.45);if(v<=0)return;const e=back(v,1.3),o=path(g);c.save();c.translate([-.75,-.05,1][i]*W*(1-e),[0,-.5,0][i]*H*(1-e));c.save();c.clip(o);pic(c,'tvmount',1,P,FAR());c.restore();c.lineWidth=PORT?2.5:3.5;c.stroke(o);c.restore()});
    const k=flip(r,'mk',(r.m.m0||0)>=1,r.dt,.6);if(k>0&&k<1){const a=pt([36,380]),b=pt([36,785]);for(const q of[a,b])nails(c,[q[0]+6,q[1]],[q[0]+26,q[1]],k,1)}}
  if(all>0){const q=pt([560,560]);dotReveal(c,q[0],q[1],all,y=>pic(y,'tvmount',1,P,A))}}};

/* junk in the front yard, traced on the before photo */
const JUNK=[[[580,95],[765,108],[765,262],[683,268],[680,225],[655,208],[585,215]],[[295,133],[340,100],[395,95],[462,108],[462,125],[478,150],[522,148],[524,158],[497,186],[470,172],[420,172],[375,170],[340,140]],[[1178,152],[1255,150],[1310,165],[1335,155],[1385,138],[1410,142],[1405,155],[1350,172],[1312,195],[1250,215],[1230,235],[1205,228],[1175,205],[1168,170]],[[930,125],[985,120],[1000,140],[985,155],[945,152]],[[905,335],[960,320],[1005,310],[1050,330],[1075,350],[1040,385],[990,410],[920,410],[900,370]],[[1178,235],[1222,245],[1215,285],[1195,290]],[[358,180],[395,178],[400,215],[370,222]],[[515,410],[548,405],[550,440],[520,442]],[[105,225],[130,200],[180,192],[215,220],[218,240],[120,262]]]
 /* from: where to look for the weeds that go in its place */
 .map((p,i)=>{const o=p.map(q=>[180+q[0]*.3125,11.8+(380+q[1]*.41166)*.9882]),x=o.map(q=>q[0]),y=o.map(q=>q[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);return{p:o,from:[[0,-72],[50,-60],[0,-72],[0,-48],[65,0],[45,0],[0,48],[36,0],[-50,0]][i],cx:(x0+x1)/2,cy:(y0+y1)/2,w:x1-x0,h:y1-y0,i}});
ROOM.trash={need:['front'],draw(c,r,p){
  job(c,r,{key:'front',q:p,pan:PORT?[.46,.46]:[.5,.5],fy:.5,ghost:1,work(c2,P,R,w){
    const k=PORT?W/480:Math.min(1.7,W/900),LEN=304*k,yG=PORT?SH-184:H-92,X0=PORT?W*.5-LEN*.5:W*.46-LEN*.5,X=w<.4?mix(-LEN-50,X0,outC(seg(w,0,.17))):mix(X0,W+70,inC(seg(w,.68,1))),go=(X-X0)/(W+70-X0),pt=onPic(P),land=JUNK.length;
    sweep(c2,r,'front',P,R,w>.68?mix(X0/W-.1,1.56,cl(go)):-1,2,()=>JUNK.forEach((s,j)=>{if(w<=.19+j*.043)return;c2.save();poly(c2,s.p.map(pt));c2.clip();pic(c2,'front',0,box(P.x-s.from[0]/1000*P.w,P.y-s.from[1]/1000*P.h,P.w,P.h),FAR());c2.restore()}));
    const load=[];let bump=0;
    JUNK.forEach((s,j)=>{const t=seg(w,.19+j*.043,.19+j*.043+.13);if(t<=0){return}const a=s.p.map(pt);
      const f=flip(r,'j'+j,t>=1,r.dt,.25);bump+=Math.sin(f*Math.PI);
      const A=pt([s.cx,s.cy]),slot=[24+(j*37)%128,-(j<4?92:j<7?108:122)-(j%2)*7],size=Math.max(s.w/1000*P.w,s.h/1000*P.h),z=mix(1,Math.min(1.25,(j<3?54:36)*k/size),smooth(t))+(t<1?.55*Math.sin(Math.PI*t):0),e=t<1?smooth(t):1,B=[X+slot[0]*k,yG+slot[1]*k],x=mix(A[0],B[0],e),y=mix(A[1],B[1],e*e)-Math.sin(Math.PI*t)*(PORT?SH*.13:H*.2),turn=((j*53%10)/10-.5)*2.4*e;
      load.push(()=>{c2.save();c2.translate(x,y);c2.rotate(turn);c2.scale(z,z);c2.translate(-A[0],-A[1]);poly(c2,a);c2.save();c2.clip();pic(c2,'front',0,P,FAR());c2.restore();c2.lineWidth=(t<1?3:2)/z;c2.lineJoin='round';c2.strokeStyle=t<1?'#fff':C.navy;c2.stroke();c2.restore()})});
    if(w>.68&&w<1)r.noise=1;if(w>0&&w<1)truck(c2,X,yG+Math.min(1,bump)*3*k,k,X/k/25,()=>{const air=[];load.forEach((f,j)=>{const t=seg(w,.19+j*.043,.19+j*.043+.13);if(t>=1)f();else air.push(f)});return()=>air.forEach(f=>f())})}})}};
/* his truck, side on. x is the tailgate, y the ground. load() draws what is in the bed and gives back what is still in the air */
function truck(c,x,y,k,spin,load){
  c.save();c.translate(x,y);c.scale(k,k);c.lineJoin='round';
  const cab=P2('M168-46V-128Q168-134 174-134H214Q220-134 224-129L250-94L288-88Q298-86 298-76V-46Z'),bed=P2('M4-120H164V-46H4Z'),wheels=[62,236],fs=(p,f,l=4)=>{c.fillStyle=f;c.fill(p);if(l){c.lineWidth=l;c.strokeStyle=C.navy;c.stroke(p)}},rc=(a,b,w,h,f,l=3.4)=>{c.beginPath();c.rect(a,b,w,h);c.fillStyle=f;c.fill();if(l){c.lineWidth=l;c.strokeStyle=C.navy;c.stroke()}};
  c.strokeStyle='#fff';c.lineWidth=13;c.stroke(cab);c.stroke(bed);wheels.forEach(q=>{c.beginPath();c.arc(q,-25,25,0,TAU);c.stroke()});
  rc(6,-118,156,72,'#5f3c14');c.save();c.setTransform(DP,0,0,DP,0,0);const rest=load();c.restore();
  rc(2,-102,162,15,'#d9a35c');rc(2,-84,162,15,'#d9a35c');rc(2,-66,162,17,'#d9a35c');[8,58,108,152].forEach(q=>rc(q,-122,9,76,'#b9803c'));
  rc(2,-48,292,13,C.navy,0);fs(cab,C.red);c.fillStyle='#b3170d';c.fillRect(170,-62,126,15);fs(P2('M180-122H211L233-94H180Z'),'#cfe0f7',3.4);c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(188,-101);c.lineTo(199,-116);c.moveTo(198,-101);c.lineTo(209,-116);c.stroke();
  c.strokeStyle=C.navy;c.lineWidth=2.4;c.beginPath();c.moveTo(177,-88);c.lineTo(177,-50);c.moveTo(222,-88);c.lineTo(222,-50);c.moveTo(205,-79);c.lineTo(217,-79);c.stroke();rc(287,-79,10,13,C.amber,2.6);rc(284,-50,20,11,'#c8d2e2',3);
  wheels.forEach(q=>{c.beginPath();c.arc(q,-27,32,Math.PI,0);c.fillStyle=C.navy;c.fill();c.beginPath();c.arc(q,-25,25,0,TAU);c.fill();c.beginPath();c.arc(q,-25,13,0,TAU);c.fillStyle='#c8d2e2';c.fill();c.strokeStyle=C.navy;c.lineWidth=2.6;for(let i=0;i<5;i++){const a=spin+i*TAU/5;c.beginPath();c.moveTo(q+Math.cos(a)*4,-25+Math.sin(a)*4);c.lineTo(q+Math.cos(a)*11,-25+Math.sin(a)*11);c.stroke()}});
  c.restore();rest()}
/* Between rooms: the house cut open, the way an architect draws a section. White line on blueprint paper. */
const BAND={
 attic(c,w,h){const b=h*.74,s=h*1.5;c.lineWidth=2.4;c.beginPath();c.moveTo(0,b);c.lineTo(w,b);c.moveTo(0,b+h*.05);c.lineTo(w,b+h*.05);c.stroke();
  for(let x=-s*.4;x<w+s;x+=s){const a=[x,b],m=[x+s/2,h*.1],z=[x+s,b],t=(p,q,u)=>[mix(p[0],q[0],u),mix(p[1],q[1],u)];c.lineWidth=5;c.beginPath();[a,m,z].forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke();c.lineWidth=2;c.beginPath();[t(a,m,.5),[x+s*.33,b],m,[x+s*.67,b],t(z,m,.5)].forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke();c.fillStyle='#fff';for(const q of[t(a,m,.5),m,t(z,m,.5),[x+s*.33,b],[x+s*.67,b]]){c.beginPath();c.arc(q[0],q[1],4,0,TAU);c.fill()}}
  c.lineWidth=1.4;c.beginPath();const r=h*.052;for(let x=0;x<w;x+=r*1.1){c.moveTo(x+r,b-r);c.arc(x,b-r,r,0,TAU)}c.stroke();
  c.lineWidth=1.2;const rn=rng(3);for(let i=0;i<w/5;i++)c.fillRect(rn()*w,b+h*.06+rn()*h*.05,1.6,1.6);c.beginPath();c.moveTo(0,b+h*.12);c.lineTo(w,b+h*.12);c.stroke()},
 joists(c,w,h){const y0=h*.2,y1=h*.8,s=h*.62;c.lineWidth=2.4;for(const y of[y0-h*.075,y0,y1,y1+h*.05]){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
  c.lineWidth=1.3;c.beginPath();for(let x=0;x<w;x+=h*.34){c.moveTo(x,y0-h*.075);c.lineTo(x,y0)}c.stroke();
  for(let x=s*.3;x<w+s;x+=s){const q=h*.1;c.lineWidth=3.4;c.strokeRect(x,y0,q,y1-y0);c.lineWidth=1.3;c.beginPath();c.moveTo(x,y0);c.lineTo(x+q,y1);c.moveTo(x+q,y0);c.lineTo(x,y1);c.stroke();c.lineWidth=2;c.beginPath();c.moveTo(x+q,y0+h*.05);c.lineTo(x+s,y1-h*.05);c.moveTo(x+q,y1-h*.05);c.lineTo(x+s,y0+h*.05);c.stroke()}
  c.lineWidth=2.4;const y=mix(y0,y1,.5);c.fillStyle=C.bp;c.fillRect(0,y-h*.028,w,h*.056);c.beginPath();c.moveTo(0,y-h*.028);c.lineTo(w,y-h*.028);c.moveTo(0,y+h*.028);c.lineTo(w,y+h*.028);c.stroke();c.setLineDash([22,7,5,7]);c.lineWidth=1;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();c.setLineDash([])},
 tile(c,w,h){const L=[.16,.33,.42,.6,.8];c.lineWidth=2.6;c.beginPath();for(const y of L){c.moveTo(0,y*h);c.lineTo(w,y*h)}c.stroke();const s=h*.62;c.lineWidth=2.6;c.beginPath();for(let x=s*.4;x<w;x+=s){c.moveTo(x-3,h*L[0]);c.lineTo(x-3,h*L[1]);c.moveTo(x+3,h*L[0]);c.lineTo(x+3,h*L[1])}c.stroke();
  c.save();c.beginPath();c.rect(0,h*L[0],w,h*(L[1]-L[0]));c.clip();c.lineWidth=1;c.beginPath();for(let x=-h;x<w+h;x+=11){c.moveTo(x,h*L[1]);c.lineTo(x+h*.17,h*L[0])}c.stroke();c.restore();const r=rng(8);c.fillStyle='#fff';for(let i=0;i<w/2.6;i++)c.fillRect(r()*w,h*(L[1]+.01+r()*.07),1.7,1.7);
  for(let x=-h;x<w;x+=h*1.9){c.lineWidth=1.2;for(let j=0;j<4;j++){c.beginPath();for(let u=0;u<=20;u++){const X=x+u*h*.095,Y=h*(L[2]+.03+j*.04)+Math.sin(u*.5+j*.7+x)*h*.011;u?c.lineTo(X,Y):c.moveTo(X,Y)}c.stroke()}}
  c.lineWidth=1.2;c.beginPath();for(let x=0;x<w;x+=17){c.moveTo(x,h*L[4]);c.lineTo(x+h*.12,h*L[3])}c.stroke()},
 slab(c,w,h){const a=h*.24,b=h*.58,r=rng(12);c.lineWidth=3;c.beginPath();c.moveTo(0,a);c.lineTo(w,a);c.moveTo(0,b);c.lineTo(w,b);c.stroke();c.fillStyle='#fff';c.lineWidth=1.3;
  for(let i=0;i<w*h/2600;i++){const x=r()*w,y=mix(a+9,b-9,r()),s=4+r()*7,t=r()*TAU;if(i%3){c.fillRect(x,y,1.8,1.8);continue}c.beginPath();for(let k=0;k<3;k++){const u=t+k*TAU/3;k?c.lineTo(x+Math.cos(u)*s,y+Math.sin(u)*s):c.moveTo(x+Math.cos(u)*s,y+Math.sin(u)*s)}c.closePath();c.stroke()}
  c.lineWidth=2.4;const y=mix(a,b,.62);c.beginPath();c.moveTo(0,y-7);c.lineTo(w,y-7);c.moveTo(0,y+7);c.lineTo(w,y+7);c.stroke();for(let x=h*.3;x<w;x+=h*.55){c.beginPath();c.arc(x,y-16,8.5,0,TAU);c.fill()}
  c.lineWidth=1.6;for(let x=0;x<w;){const s=10+r()*13;for(let j=0;j<2;j++){c.beginPath();c.ellipse(x+s+j*s*.8,b+12+j*19+r()*4,s,s*.62,r()*.6-.3,0,TAU);c.stroke()}x+=s*2}earth(c,w,h*.82,h*.17)},
 soil(c,w,h){const g=h*.3,r=rng(4);c.lineWidth=3;c.beginPath();c.moveTo(0,g);for(let x=0;x<=w;x+=30)c.lineTo(x,g+Math.sin(x*.013)*7);c.stroke();c.lineWidth=1.7;c.beginPath();for(let x=4;x<w;x+=7+r()*9){const y=g+Math.sin(x*.013)*7,l=9+r()*17,d=(r()-.5)*11;c.moveTo(x,y);c.quadraticCurveTo(x+d*.2,y-l*.6,x+d,y-l)}c.stroke();
  for(let i=0,x=w*.16;x<w;x+=Math.max(210,w*.3),i++){const y=g+4;c.lineWidth=2.4;const root=(x,y,a,l,n)=>{if(n<0)return;const X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l;c.lineWidth=.8+n*.75;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mix(x,X,.5)+6*(r()-.5),mix(y,Y,.5)+7*(r()-.5),X,Y);c.stroke();root(X,Y,a+.25+r()*.4,l*.74,n-1);root(X,Y,a-.25-r()*.4,l*.74,n-1)};root(x,y,Math.PI/2,h*.16,4)}
  earth(c,w,h*.42,h*.5,.6);c.fillStyle=C.bp;c.fillRect(0,h*.8,w,h*.09);c.lineWidth=2.4;c.beginPath();c.moveTo(0,h*.8);c.lineTo(w,h*.8);c.moveTo(0,h*.89);c.lineTo(w,h*.89);c.stroke();c.setLineDash([22,7,5,7]);c.lineWidth=1;c.beginPath();c.moveTo(0,h*.845);c.lineTo(w,h*.845);c.stroke();c.setLineDash([])}};
Object.assign(BAND,{
 wall(c,w,h){const t=h*.1,b=h*.84,s=h*.4,q=h*.052,L=(...a)=>{c.beginPath();for(let i=0;i<a.length;i+=4){c.moveTo(a[i],a[i+1]);c.lineTo(a[i+2],a[i+3])}c.stroke()};c.lineWidth=2.4;L(0,t,w,t,0,t+q,w,t+q,0,t+q*2,w,t+q*2,0,b-q,w,b-q,0,b,w,b);
  for(let x=s*.35,i=0;x<w+s;x+=s,i++){c.lineWidth=2.6;c.strokeRect(x,t+q*2,q,b-t-q*3);c.lineWidth=1.2;for(const y of[t+q*2.5,b-q*1.6])for(const u of[.3,.7]){c.beginPath();c.arc(x+q*u,y,2.4,0,TAU);c.stroke()}
   const m=mix(t,b,i%2?.44:.52);c.lineWidth=2;c.strokeRect(x+q,m,s-q,q*.9);c.lineWidth=1.1;L(x+q,m,x+s,m+q*.9,x+q,m+q*.9,x+s,m);
   if(i%3===1){const X=x+q+3,Y=b-h*.3;c.lineWidth=2.2;c.strokeRect(X,Y,h*.075,h*.115);c.lineWidth=1.5;c.beginPath();c.moveTo(X+h*.037,Y);c.bezierCurveTo(X+h*.03,Y-h*.16,X+h*.16,Y-h*.1,X+h*.13,t+q*2);c.stroke()}}
  /* the baseboard goes over all of it */
  const y=b-h*.12;c.fillStyle=C.bp;c.fillRect(0,y,w,b-y+q*.4);c.lineWidth=3;L(0,y,w,y,0,b+q*.4,w,b+q*.4);c.lineWidth=1.5;L(0,y+h*.018,w,y+h*.018,0,y+h*.032,w,y+h*.032);c.lineWidth=2;c.beginPath();for(let x=h*.9;x<w;x+=h*2.3){c.moveTo(x,y);c.lineTo(x+h*.05,b+q*.4)}c.stroke();
  c.lineWidth=1.2;c.beginPath();for(let x=0;x<w;x+=17){c.moveTo(x,h*.95);c.lineTo(x+h*.07,b+q*.4)}c.stroke()},
 house(c,w,h){const g=h*.84,U=h*2.9,n=Math.max(1,Math.round(w/U)),off=(w-n*U)/2+h*.3,r=rng(9),R=(x,y,a,b,l=2)=>{c.lineWidth=l;c.strokeRect(x,y,a,b)};c.lineWidth=3;c.beginPath();c.moveTo(0,g);c.lineTo(w,g);c.stroke();
  for(let i=-1;i<=n;i++){const X=off+i*U,bw=h*1.5,wh=h*.35,ex=h*.075,top=g-wh,rt=top-h*.29;
   c.lineWidth=3.4;poly(c,[[X-ex,top],[X+bw*.2,rt],[X+bw*.8,rt],[X+bw+ex,top]]);c.stroke();c.lineWidth=1;c.beginPath();for(let j=1;j<7;j++){const t=j/7;c.moveTo(mix(X+bw*.2,X-ex,t),mix(rt,top,t));c.lineTo(mix(X+bw*.8,X+bw+ex,t),mix(rt,top,t))}c.stroke();
   R(X+bw*.42,rt-h*.1,h*.19,h*.1,2.2);c.lineWidth=1.1;c.beginPath();for(let j=1;j<5;j++){c.moveTo(X+bw*.42+6,rt-h*.1+j*h*.02);c.lineTo(X+bw*.42+h*.19-6,rt-h*.1+j*h*.02)}c.stroke();
   R(X,top,bw,wh,2.6);R(X+bw*.43,g-h*.26,h*.135,h*.26);R(X+bw*.43+h*.022,g-h*.235,h*.09,h*.085,1.2);R(X+bw*.43+h*.022,g-h*.125,h*.09,h*.095,1.2);c.beginPath();c.arc(X+bw*.43+h*.118,g-h*.125,3,0,TAU);c.fill();
   for(const[u,ww]of[[.09,.3],[.68,.34]]){const x=X+bw*u,y=g-h*.26,a=h*ww,b=h*.145;R(x,y,a,b);R(x+4,y+4,a/2-6,b-8,1.1);R(x+a/2+2,y+4,a/2-6,b-8,1.1);R(x-5,y+b,a+10,6,1.6)}
   c.lineWidth=2;c.beginPath();c.moveTo(X+bw*.4,g-h*.2);c.lineTo(X+bw*.4,g-h*.235);c.arc(X+bw*.4,g-h*.2,5,-Math.PI/2,Math.PI*1.5);c.stroke();R(X+bw*.4,g-7,h*.22,7,1.8);
   /* rock wall and a tree in the gap */
   const a=X+bw+ex+6,z=X+U-ex-6;c.save();c.beginPath();c.rect(a,g-h*.15,z-a,h*.15);c.clip();c.lineWidth=1.5;for(let y=g-h*.13,j=0;y<g+9;y+=h*.056,j++)for(let x=a-9+(j%2)*13;x<z+20;){const q=h*(.034+r()*.022);c.beginPath();c.ellipse(x+q,y+r()*5,q,h*.026,(r()-.5)*.5,0,TAU);c.stroke();x+=q*2+1.5}c.restore();R(a,g-h*.155,z-a,h*.155,2.4);
   const tx=mix(a,z,.55),ty=g-h*.155;c.lineWidth=2.6;c.beginPath();c.moveTo(tx-5,ty);c.quadraticCurveTo(tx-1,ty-h*.12,tx-12,ty-h*.24);c.moveTo(tx+6,ty);c.quadraticCurveTo(tx+5,ty-h*.12,tx+15,ty-h*.25);c.stroke();c.lineWidth=1.7;for(let k=0;k<11;k++){const an=k*TAU/11,q=h*(.075+r()*.03);c.beginPath();c.arc(tx+Math.cos(an)*h*.15,ty-h*.33+Math.sin(an)*h*.11,q,an-1.5,an+1.5);c.stroke()}}
  c.lineWidth=1.3;c.beginPath();const y=h*.93;c.moveTo(0,y);c.lineTo(w,y);for(let i=-1;i<=n;i++)for(const x of[off+i*U,off+i*U+h*1.5]){c.moveTo(x-6,y+6);c.lineTo(x+6,y-6);c.moveTo(x,g+8);c.lineTo(x,y+8)}c.stroke()}});
function earth(c,w,y,h,den=1){const r=rng(31);c.lineWidth=1.2;c.beginPath();for(let j=0;j<h/24;j++)for(let x=(j%2)*26;x<w;x+=54/den){if(r()<.25)continue;const X=x+r()*12,Y=y+j*24+r()*6;for(let k=0;k<3;k++){c.moveTo(X+k*6,Y+15);c.lineTo(X+k*6+13,Y)}}c.stroke()}
/* each band is drawn once, then a pen plotter reveals it as it scrolls by */
function drawBand(b,t){
  const c=b.c,w=b.w,h=b.h;if(!b.img){b.img=canvas(w*DP,h*DP);const x=b.img.getContext('2d');x.setTransform(DP,0,0,DP,0,0);x.strokeStyle=x.fillStyle='#fff';x.lineJoin='round';BAND[b.key](x,w,h)}
  c.setTransform(DP,0,0,DP,0,0);c.clearRect(0,0,w,h);const e=t*w;if(e>1)c.drawImage(b.img,0,0,Math.max(1,Math.round(e*DP)),b.img.height,0,0,Math.round(e*DP)/DP,h);
  if(t>0&&t<1){c.fillStyle='rgba(255,255,255,.9)';c.fillRect(e-1.5,0,3,h);const y=h*(.5+.4*Math.sin(t*34));c.fillStyle=C.amber;c.strokeStyle=C.navy;c.lineWidth=3;c.beginPath();c.rect(e-13,y-19,26,38);c.fill();c.stroke()}
}
/* The same comic for phones too old for the 3D one: flat pages that fold over. Same controls, same pages. */
function makeFlat(cv){
  const c=cv.getContext('2d'),N=SPREADS.length,TW=innerWidth<800?1080:1440,pages=new Map();let W=1,H=1,D=1,cover=null;
  const get=k=>{const p=pages.get(k);if(p)p.used=performance.now();return p&&p.a};
  const face=(j,right)=>right?(j===0?[cover,0,1]:[get(j-1),.5,.5]):[get(j),0,.5];
  const page=(f,x,y,w,h)=>{const[a,u,q]=f;if(a)c.drawImage(a,a.width*u,0,a.width*q,a.height,x,y,w,h);else{c.fillStyle='#f3f1ea';c.fillRect(x,y,w,h)}};
  return{N,flat2d:1,has:k=>pages.has(k),setCover(line){cover=coverPage(800,line)},dropPages(){pages.forEach(p=>{p.n=-1})},freePages(){pages.forEach(p=>drop(p.a));pages.clear()},
    size(w,h,d){if(w===W&&h===H&&d===D)return;W=w;H=h;D=d;cv.width=Math.round(w*d);cv.height=Math.round(h*d)},
    prepare(cur,busy){const now=performance.now();let later=false;for(const d of[0,1,-1,2,-2]){const k=cur+d;if(k<0||k>=N)continue;const q=spreadPhotos(SPREADS[k]).length,t=pages.get(k);if(t&&t.n>=q*2)continue;const n=level(k,d);if(t){if(t.n>=n)continue;if(busy||(t.n>=0&&n<q*2&&now-t.at<400)){later=true;continue}}else if(d>1&&n<q)continue;
      let a=t?t.a:null;if(!a&&pages.size>5){let o=null,ok;pages.forEach((p,i)=>{if(Math.abs(i-cur)>2&&(!o||p.used<o.used)){o=p;ok=i}});if(o){a=o.a;pages.delete(ok)}}a=a||canvas(TW,TW*.75);const x=a.getContext('2d');x.setTransform(TW/1440,0,0,TW/1440,0,0);drawSpread(x,SPREADS[k]);pages.set(k,{a,n,at:now,used:now});return true}return later},
    draw(v,turns){c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);if(v.alpha===0)return;const px=v.px,h=px*1.5,y=v.y-h/2,x=v.x-v.cx*px;let done=0;while(done<N&&turns[done]>=1)done++;let up=done;while(up<N&&turns[up]>0)up++;
      const a0=turns[0]||0,L=x-(done||a0>.5?px*(done?1:-Math.cos(a0*Math.PI)):0);c.fillStyle='rgba(4,20,47,'+.5*(v.shadow==null?1:v.shadow)+')';c.fillRect(L+px*.02,y+px*.05,x+px-L,h);
      if(up<N)page(face(up,1),x,y,px,h);else if(done<N||N===done)page([get(N-1),.5,.5],x,y,px,h);if(done>0)page(face(done-1,0),x-px,y,px,h);
      for(let j=up-1;j>=done;j--){const k=Math.cos(turns[j]*Math.PI);if(k<0)continue;fold(j,k)}for(let j=done;j<up;j++){const k=Math.cos(turns[j]*Math.PI);if(k<0)fold(j,k)}
      function fold(j,k){const w=Math.abs(k)*px,sk=(1-Math.abs(k))*h*.045;c.save();c.transform(1,k>0?-sk/Math.max(w,1):sk/Math.max(w,1),0,1,x,0);if(k>0)page(face(j,1),0,y,w,h);else page(face(j,0),-w,y,w,h);c.fillStyle='rgba(4,20,47,'+.42*(1-Math.abs(k))+')';c.fillRect(k>0?0:-w,y,w,h);c.restore()}
      if(done||a0>.02){const g=c.createLinearGradient(x-px*.09,0,x+px*.09,0);g.addColorStop(0,'rgba(4,20,47,0)');g.addColorStop(.5,'rgba(4,20,47,.45)');g.addColorStop(1,'rgba(4,20,47,0)');c.fillStyle=g;c.fillRect(x-(done?px*.09:0),y,px*(done?.18:.09),h)}},
    flat:(v,x,y)=>[v.x+(x-v.cx)*v.px,v.y-y*v.px]};
}
/* ---------- words, in both languages ---------- */
const root=document.documentElement,I18N=window.TK.i18n;let lang=root.lang||'en';
const T=k=>I18N[lang][k]==null?k:I18N[lang][k];
const LIVE=/\blive\b/.test(root.className);
const wide=()=>!PORT;

/* ---------- sound: off until asked for, made on the spot, no files ---------- */
const snd=(()=>{let ac=null,on=false,nb,rg,last=0;
  const start=()=>{const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;if(!ac){ac=new A();nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource(),f=ac.createBiquadFilter();rg=ac.createGain();rg.gain.value=0;s.buffer=nb;s.loop=true;f.type='bandpass';f.frequency.value=900;f.Q.value=.6;s.connect(f);f.connect(rg);rg.connect(ac.destination);s.start()}ac.resume();return true};
  const burst=(f0,f1,len,vol,q=1)=>{const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(f);f.connect(g);g.connect(ac.destination);s.start(t,Math.random()*.6,len+.02)};
  const tone=(f0,f1,len,vol)=>{const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+len+.02)};
  return{get on(){return on},toggle(){on=!on;if(on&&!start())on=false;if(!on&&rg)rg.gain.value=0;return on},
    page(){if(on)burst(1900,520,.2,.16,.8)},tick(){if(!on||ac.currentTime-last<.034)return;last=ac.currentTime;tone(1500+Math.random()*500,420,.035,.07);burst(3200,1500,.03,.06,2)},thud(){if(on){tone(150,42,.26,.42);burst(420,120,.14,.22)}},click(){if(on)burst(2600,2400,.02,.14,3)},rub(v){if(on)rg.gain.setTargetAtTime(v?.05:0,ac.currentTime,.06)}}})();

/* ---------- the page and its places ---------- */
let Y=0,MAXY=1,raf=0,lastT=0,running=false,dirty=true,lastMove=0,vy=0,A=null,book=null,introAt=0,slow=0,endKey=0,late=31,pace=16,trial=null,tidied=0;
const rooms=[],bands=[],byId={},plv=$('#plv'),psv=$('#psv'),sheet=$('.sheet');
const ask=()=>{if(!raf&&LIVE)raf=requestAnimationFrame(beat)};kick=()=>{dirty=true;ask()};
const place=()=>{const y=window.pageYOffset;for(const r of rooms.concat(bands)){const b=r.el.getBoundingClientRect();r.top=b.top+y;r.h=b.height;r.w=b.width}MAXY=root.scrollHeight-window.innerHeight};
function fit(cv,w=W,h=H){const a=Math.round(w*DP),b=Math.round(h*DP);if(cv.width!==a||cv.height!==b){cv.width=a;cv.height=b;return true}return false}
/* iPhones before iOS 15.4 have no word for the screen's height with Safari's bars showing, so it's measured, once per width */
const noBars=!(window.CSS&&CSS.supports&&CSS.supports('height','100svh'));let barsAt=0;
function bars(){if(!noBars||barsAt===root.clientWidth)return;barsAt=root.clientWidth;const h=plv.offsetHeight,v=Math.min(h,window.innerHeight);root.style.setProperty('--sv',v+'px');root.style.setProperty('--bar',h-v+'px')}
const density=()=>{DP=Math.max(1,Math.min(window.devicePixelRatio||1,QUAL.dpr,Math.sqrt(QUAL.px/(W*H))))};
function measure(){
  bars();
  const w=root.clientWidth,h=plv.offsetHeight||innerHeight,s=psv.offsetHeight||innerHeight;
  if(w!==W||h!==H||s!==SH){W=w;H=h;SH=Math.min(s,h);PORT=W/SH<.95;density();A=layout(W,H,SH);redraw();rooms.forEach(r=>{r.lp=-9})}
  place();dirty=true;ask();
}
function photosFor(id){(ROOM[id].need||[]).forEach(k=>{if(PH.pairs[k])want(slugOf(k,0),0,1);else if(meta(k).plan)want(slugOf(k,2),0,1);want(slugOf(k,1),0,1)})}

const redraw=()=>{dirty=true;bands.forEach(b=>{drop(b.img);b.img=null})};
/* one heartbeat for everything that moves; it stops when nothing does */
function beat(t){
  raf=0;const gap=t-lastT,dt=running?cl(gap/1000,.001,.1):.016;lastT=t;
  /* frames running late: draw fewer pixels first, then skip the extras */
  if(running&&gap<1000){pace+=(Math.min(gap,120)-pace)*.07;if(gap>late)slow+=gap>70?3:1;else if(slow>0)slow-=.5}
  /* a phone on low power shows every page at 30 frames a second, however light it is. If fewer pixels didn't help, that's why, so they're given back */
  if(trial&&running&&++trial.n>50){if(trial.pace<42&&pace>trial.pace*.87){late=44;QUAL.dpr=trial.dpr;QUAL.bits=trial.bits;QUAL.hd=trial.hd;density();redraw()}trial=null;slow=0}
  if(slow>26&&!introAt&&!trial){slow=0;if(DP>1){if(late<40)trial={n:0,pace,dpr:QUAL.dpr,bits:QUAL.bits,hd:QUAL.hd};QUAL.dpr=DP=Math.max(1,DP*.78);QUAL.bits*=.7;QUAL.hd=false;redraw()}else if(!QUAL.low){QUAL.low=true;QUAL.bits=.4}}
  const y0=Y;Y=window.pageYOffset;vy+=((Y-y0)/dt/H-vy)*.25;let more=false;
  if(sheet)sheet.style.transform='translate3d(0,'+(-(Y*.32)%720)+'px,0)';
  const d=dirty;dirty=false;
  for(const r of rooms){
    const near=Y>r.top-H*2.4&&Y<r.top+r.h+H*1.4,on=Y>r.top-H&&Y<r.top+r.h;
    if(near&&!r.near&&ROOM[r.id])photosFor(r.id);if(on&&!r.on&&r.id!=='book'){const n=rooms[rooms.indexOf(r)+1];if(n&&ROOM[n.id]&&!QUAL.low)setTimeout(()=>photosFor(n.id),350)}if(!near&&r.near){if(r.cv){r.cv.width=r.cv.height=1;r.lp=-9}else if(r.id==='book'&&book&&W<800)book.freePages()}r.near=near;
    if(!on){if(r.on){r.on=false;r.off&&r.off()}continue}
    const raw=(Y-r.top)/Math.max(1,r.h-H);if(!r.on){r.on=true;r.p=raw;r.lp=-9}
    const e=raw-r.p;if(Math.abs(e)*(r.h-H)>.4){r.p+=e*(1-Math.exp(-dt*15));more=true}else r.p=raw;
    if(r.step(r.p,dt,d,raw))more=true;
  }
  for(const b of bands){const on=Y>b.top-H&&Y<b.top+b.h;if(!on){if(b.cv.width>1&&Math.abs(Y-b.top)>H*3){b.cv.width=b.cv.height=1;drop(b.img);b.img=null}continue}
    const v=seg((Y+H-b.top)/(H+b.h),.12,.72);if(fit(b.cv,b.w,b.h)||d||b.v!==v||!b.img){b.v=v;drawBand(b,v)}}
  dockAndTop();if(d||t-tidied>400){tidied=t;tidyPhotos()}
  if(Math.abs(vy)>.01)more=true;else vy=0;
  running=more||dirty;if(running)ask();
}

/* a room: pinned picture, scroll does the work */
function addRoom(el){
  const r={id:el.id,el,cv:$('canvas.art',el),m:{},p:0,lp:-9,busy:0,caps:$$('.cap',el).map(n=>{const a=n.getAttribute('data-at').split(' ').map(Number);return{n,a:a[0],b:a[1],on:false}})};
  r.c=r.cv.getContext('2d');rooms.push(r);byId[r.id]=r;
  r.step=(p,dt,d,raw)=>{
    const P=cl(p),fresh=fit(r.cv),before=raw*(r.h-H);
    r.caps.forEach(k=>{const on=(k.a<0?before>-H*.5:p>=k.a)&&(p<k.b)&&before<r.h-H*.55;if(on!==k.on){k.on=on;k.n.classList.toggle('on',on)}});
    if(!fresh&&!d&&P===r.lp&&!r.busy)return false;
    r.lp=P;r.busy=r.ticks=r.noise=0;r.hit=null;r.dt=dt;const c=r.c;c.setTransform(DP,0,0,DP,0,0);c.globalAlpha=1;c.clearRect(0,0,W,H);ROOM[r.id].draw(c,r,P);
    if(snd.on){if(r.ticks)snd.tick();if(r.hit)snd.click();snd.rub(r.noise&&Math.abs(vy)>.03)}
    return !!r.busy};
  r.off=()=>{snd.rub(0);r.caps.forEach(k=>{k.on=false;k.n.classList.remove('on')})};
}

/* ---------- the comic ---------- */
const NS=SPREADS.length,S0=1.2,ST=.36,END=S0+ST*(NS-1),HAND=END+.85,turns=new Float64Array(NS),vel=new Float64Array(NS),aim=new Float64Array(NS);
let glc=$('#book canvas.gl'),art=$('#book canvas.art'),ac=art&&art.getContext('2d'),shown=-1,drag=null;const tilt={x:0,y:0,tx:0,ty:0};
const hud=$('.hud'),coverText=$('.cover-text'),firstEl=$('#floors');
const coverState={pencil:1,pen:1,ink:1,color:1,mast:1,lift:0,hit:0,t:0,up:0};
function pose(s){
  const ph=PORT?Math.min(SH*.62,W*1.17):SH*.76,pc=ph/1.5,po=PORT?W*.488:Math.min(W*.355,SH*.78/1.5),o=smooth(seg(s,.86,1.18)),show=smooth(seg(s,.55,.74))*(1-smooth(seg(s,.88,1.18))),read=smooth(seg(s,.95,1.2))*(1-smooth(seg(s,END+.02,END+.16)));
  return{px:mix(pc*(1-.12*show),po,o),cx:.5*(1-o),x:mix(W/2,PORT?W/2:W*.625,o),y:mix(SH*.47,PORT?SH*.55-46:SH*.51,o),rx:-.5*show-(PORT?.15:.22)*read+tilt.y,ry:.62*show+tilt.x,rz:-.09*show,float:.3*show,shadow:smooth(seg(s,.55,.72))*(1-seg(s,END+.2,END+.5)),alpha:1};
}
const coverBox=v=>{const q=v.px*4.4/(4.4-.0225);return box(v.x-q/2,v.y-q*.75,q,q*1.5)};
/* off screen the comic lets its drawing surface go */
const restBook=()=>{if(book&&book.on){book.size(1,1,1);book.on=0}};
let lost=0;
function getBook(){if(book)return book;try{book=lost>2?null:makeBook(glc)}catch(e){book=null}if(!book){const n=glc.cloneNode(false);glc.parentNode.replaceChild(n,glc);glc=n;book=makeFlat(glc)}
  /* iPhones take the 3D drawing away while you're in another app: build it again when you're back, and go flat only if that keeps happening */
  glc.addEventListener('webglcontextlost',e=>{e.preventDefault();if(e.target!==glc)return;lost++;const n=glc.cloneNode(false);glc.parentNode.replaceChild(n,glc);glc=n;book=null;kick()});grab(glc);book.setCover(T('cover_line'));return book}
/* build the comic and print its first pages while the cover is on screen, so the first scroll is already smooth */
function warm(){const go=()=>{if(!book&&!introAt){getBook();ask()}};if(!book)window.requestIdleCallback?requestIdleCallback(go,{timeout:1200}):setTimeout(go,300)}
/* Where the scroll says the reader is, counted in pages: 3.4 means the fourth sheet is 40% turned. Between two turns a page lies still for a moment. */
const pageAt=s=>{if(s<S0)return smooth(seg(s,.86,1.18));const q=cl((s-S0)/ST,0,NS-1),k=Math.floor(q),f=seg(q-k,.12,.88);return 1+k+mix(f,smooth(f),.5)};
/* A finger that stops keeps the page where it is. Once it lets go, the page falls the way it was going.
   When the scroll starts again the page picks up from where it lies and catches up with the finger bit by bit, so it never jumps back. */
let at=0,goal=0,off=0,way=1,touching=false,bend=.34;
function follow(s){
  const p=pageAt(s),d=p-at;at=p;
  if(Math.abs(d)>1.5){off=0;goal=p}
  else if(d){way=d>0?1:-1;off*=Math.exp(-Math.abs(d)/.35);const g=p+off;goal=way>0?Math.max(goal,g):Math.min(goal,g);if(Math.abs(goal-p)>1)goal=p+cl(goal-p,-1,1);off=goal-p}
  else if(!touching&&!drag&&p>1&&performance.now()-lastMove>150){const k=Math.floor(p);goal=k+(p-k>(way>0?.36:.64)?1:0);off=goal-p}
  return goal}
/* pages ride on little springs, so a fast flick riffles several at once */
function turnPages(s,dt){
  const g=follow(s);let moving=!touching&&g!==Math.round(g)&&g>1,air=0,fast=0;for(let j=0;j<NS;j++)aim[j]=cl(g-j);
  if(drag&&drag.on){const j=drag.j;if(j>0&&j<NS){for(let i=0;i<NS;i++)aim[i]=i<j?1:0;aim[j]=drag.a}}
  const n=Math.max(1,Math.ceil(dt/.009)),h=dt/n;
  for(let j=0;j<NS;j++){const k=j?250:520,z=j?31:44;for(let i=0;i<n;i++){vel[j]+=((aim[j]-turns[j])*k-vel[j]*z)*h;turns[j]+=vel[j]*h}
    if(j&&turns[j]>turns[j-1])turns[j]=turns[j-1];if(Math.abs(aim[j]-turns[j])<.0008&&Math.abs(vel[j])<.02){turns[j]=aim[j];vel[j]=0}else moving=true;turns[j]=cl(turns[j]);if(j)fast=Math.max(fast,Math.abs(vel[j]));if(turns[j]>0&&turns[j]<1)air=Math.max(air,Math.sin(turns[j]*Math.PI)*(j?1:0))}
  /* the quicker the turn, the more the paper bends, but never in a jolt */
  bend+=(.34+.26*smooth(cl(fast/9))-bend)*(1-Math.exp(-dt*7));
  return[moving,air];
}
const curSpread=()=>{let k=-1;for(let j=0;j<NS;j++)if(turns[j]>.5)k=j;return k};
function setHud(k){
  if(k===shown)return;if(shown>=0&&k>=0)snd.page();shown=k;const s=SPREADS[Math.max(0,k)],st=s.pair?String(s.st):'';
  $('.hud-n').textContent=T('s_'+s.id);$('.hud-c').textContent=T('c_'+s.id+st);hud.setAttribute('data-st',st);$('.closer').disabled=!s.pair&&!/^g_/.test(s.id);
  $$('.hud [data-turn]').forEach(b=>{b.disabled=+b.getAttribute('data-turn')<0?k<=0:false});
}
const goSpread=(k,soft=true)=>{const y=byId.book.top+(S0+cl(k,0,NS-1)*ST)*H;if(k>=NS)return scrollTo2(byId.floors.top+byId.floors.h*.03,false);scrollTo2(y,soft)};
const scrollTo2=(y,soft)=>{try{window.scrollTo({top:y,left:0,behavior:soft?'smooth':'auto'})}catch(e){window.scrollTo(0,y)}};
/* the last panel of the comic opens up and becomes the next room */
function dive(v,s){
  const p=spreadPanels(SPREADS[NS-1])[0],b=p.box,v0=viewFor('oak1',b.w/b.h,...oakLook()),a=spanOf(v0,b),z=spanOf(viewFor('oak1',W/H,...oakLook()),FULL()),e=inOut(seg(s,END+.12,HAND-.03));if(e<=0)return null;
  const u=(v0[0]+v0[2])/2,w=(v0[1]+v0[3])/2,X=a.x+u*a.w,Yc=a.y+w*a.h,p1=z.w/a.w*720,px=v.px*Math.pow(p1/v.px,e),q0=[v.x+((X-720)/720-v.cx)*v.px,v.y-(540-Yc)/720*v.px],q1=[z.x+u*z.w,z.y+w*z.h];
  v.x=mix(q0[0],q1[0],e)-((X-720)/720-v.cx)*px;v.y=mix(q0[1],q1[1],e)+(540-Yc)/720*px;v.px=px;const f=(x,y)=>[v.x+((x-720)/720-v.cx)*px,v.y-(540-y)/720*px],o=f(a.x,a.y);
  return{e,al:smooth(seg(e,.12,.42)),g:(PORT?19:26)*a.w*px/720/z.w,lw:mix(4*px/720,1.2,e),P:box(o[0],o[1],a.w*px/720,a.h*px/720),q:p.q.map(g=>f(g[0],g[1]))};
}
function bookStep(p,dt,d,raw){
  const r=byId.book,s=p*(r.h-H)/H;let more=false;const c=ac;
  const ct=1-seg(s,.02,.13);coverText.style.opacity=introAt?'':ct;coverText.style.visibility=ct<=0?'hidden':'';
  const reading=s>1.04&&s<END+.1;hud.style.opacity=reading?1:0;hud.style.visibility=reading?'visible':'hidden';
  firstEl.classList.toggle('wait',s<HAND-.012);
  if(s<.56){ /* the cover, full screen, then shrinking onto the paper */
    fit(art);c.setTransform(DP,0,0,DP,0,0);const m=inOut(seg(s,.015,.55));coverState.up=mix(coverState.up,cl(Math.abs(vy)*.5),.12);
    if(introAt)more=introStep(c);else{const still=m===0;c.clearRect(0,0,W,H);if(still)drawCover(c,A,DP,coverState);else{if(!pageParts.back)buildPage(PORT?900:1100,T('cover_line'));drawMorph(c,A,DP,m,coverBox(pose(.55)),coverState)}
      if(!QUAL.low||coverState.up>.02){coverState.t+=dt*(.75+coverState.up*2);more=true}}
    restBook();for(let j=0;j<NS;j++)turns[j]=vel[j]=0;at=goal=off=0;if(s>.02||!introAt)getReady(0);if(book&&!introAt&&s<.02&&performance.now()-warm.t>220){warm.t=performance.now();if(book.prepare(0,false))more=true}r.art=1;setHud(-1);return more;
  }
  const B=getBook();B.size(W,H,Math.min(DP,QUAL.low?1.25:3));B.on=1;
  const[mv,air]=turnPages(s,dt);if(mv)more=true;const v=pose(s);v.px*=1-.035*air;
  tilt.x+=(tilt.tx-tilt.x)*Math.min(1,dt*7);tilt.y+=(tilt.ty-tilt.y)*Math.min(1,dt*7);if(Math.abs(tilt.tx-tilt.x)+Math.abs(tilt.ty-tilt.y)>.0008)more=true;
  const k=curSpread();if(k>=0)setHud(k);flying=air>.02&&Math.abs(vy)>1.1;if(B.prepare(Math.max(0,k),air>.02))more=true;flying=false;
  if(s>HAND+.012){v.alpha=0;B.draw(v,turns,bend);if(r.art){r.art=0;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,art.width,art.height)}return more}
  const g=dive(v,s);B.draw(v,turns,bend);
  if(g||r.art){fit(art);c.setTransform(DP,0,0,DP,0,0);c.clearRect(0,0,W,H);r.art=0;if(g){r.art=1;c.save();c.globalAlpha=g.al;poly(c,g.q);c.clip();oakPlan(c,g.P,FULL(),g.g,g.lw);c.restore()}}
  return more;
}
const getReady=k=>{for(let i=k;i<k+3;i++)spreadPhotos(SPREADS[i]).forEach(([a,b])=>want(slugOf(a,b),0,i>k))};
/* swipe sideways, tap a side, or use the arrow keys */
function grab(el){
  el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button)return;const s=(window.pageYOffset-byId.book.top)/H;if(s<S0-.05||s>END+.06)return;drag={x:e.clientX,y:e.clientY,k:curSpread(),on:false,j:0,a:0,id:e.pointerId}});
  el.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.on){if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy)*1.2)return;drag.on=true;drag.f=dx<0;drag.j=drag.f?drag.k+1:drag.k;try{el.setPointerCapture(e.pointerId)}catch(_){}}const w=(PORT?W*.62:W*.3),q=cl((drag.f?-dx:dx)/w);drag.v=q-(drag.q||0);drag.q=q;drag.a=drag.f?q:1-q;ask()});
  const end=e=>{if(!drag)return;const g=drag;drag=null;if(g.on){const go=g.q>.32||g.v>.035,k=go?(g.f?g.k+1:g.k-1):g.k;lastMove=0;goSpread(Math.max(0,k),false)}else if(e.type==='pointerup'&&Math.abs(e.clientX-g.x)<8&&Math.abs(e.clientY-g.y)<8){const cx=PORT?W/2:W*.625;if(Math.abs(e.clientX-cx)<(PORT?W/2:W*.36))goSpread(Math.max(0,g.k+(e.clientX>cx?1:-1)))}ask()};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
}

/* ---------- the opening: blueprint, ink, hammer, colour ---------- */
function introStep(c){
  const t=(performance.now()-introAt)/1000,s=coverState;if(t>=3.45){endIntro();return true}
  s.pencil=seg(t,0,.95);s.pen=seg(t,.3,1.35);s.ink=seg(t,1.2,1.55);s.lift=t<1.62?1+.12*smooth(seg(t,1.3,1.62)):1.12*(1-inC(seg(t,1.62,1.78)));s.hit=seg(t,1.78,2.35);s.color=smooth(seg(t,1.78,2.7));s.mast=seg(t,2.3,3.1);s.t=t*1.1;s.up=.75*seg(t,1.7,1.9)*(1-smooth(seg(t,2,3.1)));
  if(t>1.78&&!introStep.hit){introStep.hit=1;snd.thud()}
  const q=t>1.78?Math.exp(-(t-1.78)*11):0;c.setTransform(DP,0,0,DP,0,0);c.clearRect(0,0,W,H);c.save();if(q>.02)c.translate(Math.sin(t*95)*5*q,Math.abs(Math.cos(t*80))*9*q);drawCover(c,A,DP,s);c.restore();
  if(t>2.95)root.classList.add('ready');return true;
}
function endIntro(){if(!introAt)return;introAt=0;Object.assign(coverState,{pencil:1,pen:1,ink:1,color:1,mast:1,lift:0,hit:0,up:0});root.classList.remove('intro','ready');try{sessionStorage.tkSeen=1}catch(e){}['ink','inkR','inkB','tmp','tmp2','mixer'].forEach(unlay);place();kick();setTimeout(warm,250)}
warm.t=0;
function startIntro(){introStep.hit=0;introAt=performance.now()||1;root.classList.add('intro');window.scrollTo(0,0);kick()}

/* ---------- 75 stars ---------- */
const starPath=(c,x,y,r)=>{c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath()};
ROOM.reviews={need:[],draw(c,r,p){
  const top=$('.rev-t').offsetTop+$('.rev-t').offsetHeight,bot=$('.rev-b').offsetTop,cols=PORT?10:15,rows=PORT?8:5,bw=PORT?W-32:W-96,s=Math.min(bw/cols,(bot-top-(PORT?26:46))/rows),x0=PORT?16:48,y0=top+((bot-top)-s*rows)/2,v=r.m.v||(r.m.v=new Float32Array(75)),q=seg(p,.02,.82)*76;
  c.lineJoin='round';c.strokeStyle='#fff';for(let i=0;i<75;i++){const x=x0+s*(PORT?i%10+.5:(i/5|0)+.5),y=y0+s*(PORT?(i/10|0)+.5:i%5+.5),a=v[i];v[i]=cl(a+(q>i+.5?r.dt:-r.dt*2)/.3);if(v[i]!==a)r.busy=1;if(!a&&v[i])r.ticks++;c.lineWidth=PORT?1.3:2;starPath(c,x,y,s*.4);c.stroke();if(v[i]>0){const e=back(v[i],3);starPath(c,x,y,s*.44*e);c.fillStyle=C.amber;c.fill();c.lineWidth=PORT?1.8:3;c.strokeStyle=C.navy;c.stroke();c.strokeStyle='#fff'}}
}};

/* ---------- and round again: the comic closes, comes up to meet you, and you're back at the cover ---------- */
let again=null,home=null;
function setAgain(){
  const el=$('#again');if(!el)return;const st=$('.stage',el),mine=$('#book .stage'),txt=$('.again-t'),ct=coverText.cloneNode(true);ct.classList.add('ghost');ct.setAttribute('aria-hidden','true');$$('a',ct).forEach(a=>a.tabIndex=-1);$('.pin',el).appendChild(ct);
  const r={id:'again',el,p:0,lp:-9};rooms.push(r);byId.again=r;home=()=>{if(art.parentNode!==mine){mine.appendChild(glc);mine.appendChild(art);byId.book.lp=-9;byId.book.art=1;kick()}}; /* art=1: the cover is still on it, wipe it first */
  r.step=(p,dt,d,raw)=>{if(art.parentNode!==st){st.appendChild(glc);st.appendChild(art)}const s=cl(p),c=ac,q=pose(.55),B=getBook(),m=1-inOut(seg(s,.34,.97));
    for(let j=0;j<NS;j++)turns[j]=vel[j]=0;fit(art);c.setTransform(DP,0,0,DP,0,0);c.clearRect(0,0,W,H);if(!pageParts.back)buildPage(PORT?900:1100,T('cover_line'));
    txt.style.opacity=1-seg(s,.1,.24);const g=seg(s,.93,.99);ct.style.opacity=g;let more=false;
    if(m<1){B.size(1,1,1);drawMorph(c,A,DP,m,coverBox(q),coverState);coverState.t+=dt*.75;more=true}
    else{const a=1-smooth(seg(s,.03,.34)),k=1-smooth(cl((raw*(r.h-H)+H)/H));B.size(W,H,Math.min(DP,2.5));B.on=1;const v={...q,y:q.y+(PORT?SH*.1:0)*a,ry:-.8*a-k*.8,rx:-.4*a,rz:.13*a,float:.45*a,shadow:a>0?1:0,px:q.px*(1-(PORT?.34:.2)*a)};B.draw(v,turns,bend)}
    if(Y>=MAXY-1.5&&s>.985&&performance.now()-endKey>1500){home();window.scrollTo(0,0);byId.book.on=false}
    return more};
  r.off=()=>{home();restBook()};
}

/* ---------- header, phone buttons ---------- */
const dock=$('.dock');let topState='';
function dockAndTop(){
  const b=byId.book,s=(Y-b.top)/H,e=$('#estimate'),near=e.getBoundingClientRect().top<H*.6,end=byId.again&&Y>byId.again.top-H*1.6,at=s<.2||(byId.again&&Y>byId.again.top+byId.again.h*.55),k=(at?'c':'')+(s>.2&&!near&&!end&&!introAt?'d':'');
  if(k===topState)return;topState=k;root.classList.toggle('at-cover',at);dock.classList.toggle('on',/d/.test(k));
}
/* ---------- the text message ---------- */
const NUM='+19152139196',picks=$$('.picks input'),fName=$('#f-name'),fNote=$('#f-note'),msg=$('#msg'),send=$('#send'),copied=$('#copied');
const smsLink=t=>'sms:'+NUM+'?&body='+encodeURIComponent(t);
const low=t=>/^[A-Z]{2}/.test(t)?t:t[0].toLowerCase()+t.slice(1); /* TV stays TV */
const listed=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+(lang==='es'?/^h?i/i.test(a[a.length-1])?' e ':' y ':' and ')+a[a.length-1];
function writeMsg(){
  const n=fName.value.trim(),s=picks.filter(i=>i.checked).map(i=>low(T('pk')[+i.value])),x=fNote.value.trim();picks.forEach(i=>i.parentNode.classList.toggle('on',i.checked));
  const t=[n?T('msg_name').replace('{n}',n):T('msg_hi'),s.length?T('msg_need').replace('{s}',listed(s)):T('msg_blank')];if(x)t.push(/[.!?]$/.test(x)?x:x+'.');if(s.length)t.push(T('msg_end'));
  msg.textContent=t.join(' ');send.href=smsLink(msg.textContent);copied.textContent='';
}
picks.forEach(i=>i.addEventListener('change',()=>{writeMsg();const s=$('.say');s.classList.remove('pop');void s.offsetWidth;s.classList.add('pop');snd.click()}));[fName,fNote].forEach(f=>f.addEventListener('input',writeMsg));
$('#copy').addEventListener('click',()=>{const t=msg.textContent,ok=()=>{copied.textContent=T('est_copied')},no=()=>{const r=document.createRange();r.selectNodeContents(msg);const s=getSelection();s.removeAllRanges();s.addRange(r);let w=false;try{w=document.execCommand('copy')}catch(e){}copied.textContent=T(w?'est_copied':'est_nocopy')};
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(ok,no);else no()});

/* ---------- menu ---------- */
const menu=$('#menu'),menuB=$('.menu-b');
const setMenu=o=>{menu.hidden=!o;menuB.setAttribute('aria-expanded',String(o))};
menuB.addEventListener('click',e=>{e.stopPropagation();setMenu(menu.hidden)});
document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setMenu(false);menuB.focus()}});
$('.snd').addEventListener('click',e=>{snd.toggle();e.currentTarget.setAttribute('aria-pressed',String(snd.on));e.currentTarget.setAttribute('data-i',snd.on?'sound_on':'sound_off');e.currentTarget.textContent=T(snd.on?'sound_on':'sound_off')});
/* links to a room land a little way in, where the work has started */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;setMenu(false);if(!LIVE)return;const id=a.getAttribute('href').slice(1),r=byId[id];
  if(id==='book-open'){e.preventDefault();lastMove=performance.now();goSpread(1,false);return}if(id==='book'){e.preventDefault();window.scrollTo(0,0);return}
  if(r){e.preventDefault();place();window.scrollTo(0,r.top+(r.h-H)*(id==='reviews'?.86:.075));return}
  const n=document.getElementById(id);if(n){e.preventDefault();window.scrollTo(0,n.getBoundingClientRect().top+window.pageYOffset);if(id==='estimate'){n.tabIndex=-1;n.focus({preventScroll:true})}}});

/* ---------- Spanish and English, swapped in place ---------- */
function setLang(l){
  lang=l;root.lang=l;document.title=T('title');$$('[data-i]').forEach(n=>{n.textContent=T(n.getAttribute('data-i'))});
  $$('[data-ia]').forEach(n=>{const a=n.getAttribute('data-ia').split(':');n.setAttribute(a[0],T(a[1]))});
  $$('.picks label').forEach((n,i)=>{$('span',n).textContent=T('pk')[i]});$$('[data-list]').forEach(u=>{T('sv').concat(T('sv_more')).forEach((t,i)=>{u.children[i].textContent=t})});$$('[data-sms]').forEach(a=>{a.href=smsLink(T('msg_hi')+' '+T('msg_blank'))});
  const o=$('.lang');o.lang=o.hreflang=l==='en'?'es':'en';writeMsg();const k=shown;shown=-9;if(LIVE){setHud(k);pageParts={};if(book){book.dropPages();book.setCover(T('cover_line'))}kick()}
}
$('.lang').addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();setLang(lang==='en'?'es':'en');try{localStorage.tkLang=lang}catch(_){}});

/* ---------- look closer: before and after under one slider ---------- */
const look=$('#look'),pics=$('.look-pics');if(!look.showModal){look.showModal=()=>{look.setAttribute('open','');$('button',look).focus()};look.close=()=>{look.removeAttribute('open');look.dispatchEvent(new Event('close'))}}
const wipe=n=>{while(n.firstChild)n.removeChild(n.firstChild)};
function openLook(k){
  const s=SPREADS[Math.max(0,k)];if(!s.pair&&!/^g_/.test(s.id))return;wipe(pics);pics.classList.toggle('many',!s.pair||s.pair==='curb');pics.scrollTop=0;
  if(s.pair)(s.pair==='curb'?['curb','path']:[s.pair]).forEach(key=>pics.appendChild(compare(key)));
  else spreadPanels(s).forEach(p=>{const i=new Image();i.alt=T('c_'+s.id);const m=meta(p.k),u=slugOf(p.k,1);i.width=m.w;i.height=m.h;i.onerror=()=>{i.onerror=null;i.src=BASE+'assets/jpg/'+u+'.jpg'};i.src=photoUrl(u,QUAL.hd&&m.hd&&!window.TK_DATA);pics.appendChild(i)});
  $('.look-c').textContent=s.pair?T('look_slide'):T('c_'+s.id);look.showModal();root.classList.add('looking');
}
function compare(key){
  const m=PH.pairs[key],b=m.rect,ar=(m.w*(b[2]-b[0]))/(m.h*(b[3]-b[1])),d=document.createElement('div');d.className='cmp';d.style.setProperty('--ar',ar.toFixed(4));d.style.setProperty('--x',50);
  const cv=canvas(10,10),i=document.createElement('input'),bar=document.createElement('i');i.type='range';i.min=0;i.max=100;i.step=.5;i.value=50;i.setAttribute('aria-label',T('look_slide'));const l0=document.createElement('b'),l1=document.createElement('b');l0.className='l0';l1.className='l1';l0.textContent=T('before');l1.textContent=T('after');[cv,i,bar,l0,l1].forEach(n=>d.appendChild(n));
  const paint=()=>{const w=Math.round(Math.min(2000,d.clientWidth*Math.min(window.devicePixelRatio||1,2.5)));if(!w)return;const h=Math.round(w/ar);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}const c=cv.getContext('2d'),x=i.value/100*w,R={x:0,y:0,w,h};c.clearRect(0,0,w,h);const a=put(c,key,1,b,R,1);c.save();c.beginPath();c.rect(0,0,x,h);c.clip();const z=put(c,key,0,b,R,1);c.restore();d.style.setProperty('--x',i.value);if((!a||!z||[0,1].some(s=>want(slugOf(key,s)).lo))&&d.parentNode&&look.open!==false)setTimeout(paint,120)};
  i.addEventListener('input',paint);d.paint=paint;requestAnimationFrame(paint);[400,1200,2600].forEach(t=>setTimeout(paint,t));return d;
}
$('.look-bar button').addEventListener('click',()=>look.close());look.addEventListener('close',()=>{root.classList.remove('looking');wipe(pics)});look.addEventListener('click',e=>{if(e.target===pics)look.close()});

/* the lettering font comes in without holding the page up */
function withFont(f){const l=$('#gf'),go=()=>{if(document.fonts&&document.fonts.load)document.fonts.load('40px "Protest Strike"').then(a=>{if(a.length)f()},()=>{})};if(!l||l.media==='all')go();else l.addEventListener('load',()=>setTimeout(go,0))}

/* ---------- go ---------- */
writeMsg();
if(LIVE){
  $('#book').style.setProperty('--len',HAND.toFixed(3)); /* as long as its pages need */
  $$('main .room').forEach(el=>{
    if(el.id==='book'){const r={id:'book',el,p:0,lp:-9,step:bookStep,off(){snd.rub(0);restBook();art.width=art.height=1;this.art=0;firstEl.classList.remove('wait')}}; /* also when a menu link skips the hand-over to the floors */rooms.push(r);byId.book=r;ROOM.book={need:[]}}else addRoom(el)});
  $$('.band').forEach(el=>{const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');el.insertBefore(cv,el.firstChild);bands.push({el,key:el.getAttribute('data-band'),cv,c:cv.getContext('2d'),v:-1})});
  setAgain();QUAL.px=QUAL.low?1.3e6:innerWidth<800?3.3e6:5.2e6;QUAL.hold=(QUAL.low?40:QUAL.mid?60:innerWidth<800?90:340)*1048576;measure();
  addEventListener('scroll',()=>{lastMove=performance.now();ask();clearTimeout(settle.t);settle.t=setTimeout(settle,170)},{passive:true});
  addEventListener('touchstart',()=>{touching=true},{passive:true});['touchend','touchcancel'].forEach(n=>addEventListener(n,e=>{touching=!!(e.touches&&e.touches.length);lastMove=performance.now();ask();clearTimeout(settle.t);settle.t=setTimeout(settle,170)},{passive:true}));
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(measure,60)});addEventListener('orientationchange',()=>setTimeout(measure,250));addEventListener('load',()=>{place();ask()});
  if(matchMedia('(hover:hover) and (pointer:fine)').matches)addEventListener('pointermove',e=>{tilt.tx=(e.clientX/W-.5)*.16;tilt.ty=(e.clientY/H-.5)*.1;ask()},{passive:true});
  $$('.hud [data-turn]').forEach(b=>b.addEventListener('click',()=>goSpread(Math.max(0,curSpread())+ +b.getAttribute('data-turn'))));$('.closer').addEventListener('click',()=>openLook(curSpread()));
  addEventListener('keydown',e=>{if(e.key==='End'||e.key==='PageDown')endKey=performance.now();if(introAt){endIntro();return}if(look.open||/INPUT|TEXTAREA/.test(e.target.tagName))return;const s=(window.pageYOffset-byId.book.top)/H;if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&s>.5&&s<END+.1){e.preventDefault();goSpread(Math.max(0,curSpread()+(e.key==='ArrowRight'?1:-1)))}});
  $('.skip-i').addEventListener('click',endIntro);['wheel','touchmove'].forEach(n=>addEventListener(n,()=>{if(introAt&&performance.now()-introAt>500)endIntro()},{passive:true}));
  $('.replay').addEventListener('click',()=>{home&&home();startIntro()});
  /* the lettering font is part of the drawing, so redraw once it lands */
  withFont(()=>{pageParts={};['tmp','tmp2'].forEach(unlay);if(book){book.dropPages();book.setCover(T('cover_line'))}kick()});
  if(/\bintro\b/.test(root.className))startIntro();else{ask();setTimeout(warm,500)}
  addEventListener('pageshow',()=>{measure()});
}else{ /* still page: the finished cover, then the photos */
  const cv=$('#book canvas.art'),draw=()=>{W=root.clientWidth;H=SH=psv.offsetHeight||innerHeight;PORT=W/SH<.95;DP=Math.min(window.devicePixelRatio||1,2);A=layout(W,H,SH);cv.width=W*DP;cv.height=H*DP;const c=cv.getContext('2d');c.scale(DP,DP);drawCover(c,A,DP,{color:1,mast:1,lift:0,t:.6,up:0})};
  try{bars();draw();withFont(draw);let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(draw,120)})}catch(e){}
}
function settle(){ask()}
/* a phone set to Spanish starts in Spanish; whatever they pick last is remembered */
(()=>{let l='';try{l=localStorage.tkLang}catch(e){}if(!l&&/^es\b/i.test(navigator.language||''))l='es';if(l==='es'&&lang==='en')setLang('es')})();
})();
