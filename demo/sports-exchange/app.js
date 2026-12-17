const base='https://sportsxchangeusa.com/', $=id=>document.getElementById(id)
const paths={pin:'M20 10Q20 15 12 22Q4 15 4 10A8 8 0 0 1 20 10 M15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0',phone:'M3 3h5l2 5-3 2q2 5 7 7l2-3 5 2v5Q5 23 3 3Z',search:'M18 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0M16 16l6 6',bag:'M4 7h16l1 15H3ZM8 9V6a4 4 0 1 1 8 0v3',user:'M17 7a5 5 0 1 1-10 0a5 5 0 1 1 10 0M3 22a9 7 0 0 1 18 0',menu:'M2 5h20M2 12h20M2 19h20',left:'M21 12H3m7-7-7 7 7 7',right:'M3 12h18m-7-7 7 7-7 7'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(x=>x.innerHTML=icon(x.dataset.i))
document.querySelectorAll('[data-path]').forEach(x=>x.href=base+x.dataset.path)
const sports=['Combat Sports','Football','Fitness','More Sports','Baseball & Softball','All gear'], slugs=['boxing-mma-muay-thai','football-american-football','exercise-fitness','soccer-golf-pickleball-volleyball-basketball-more','baseball-softball','all'], brands=['Battle','Champro','Hayabusa','RDX','Riddell','Ringside','Title','Venum'], brandPaths=['battle-football-products','champro-products','hayabusa-boxing-products','rdx-boxing-products','riddell','ringside-boxing-products','title-boxing-products','venum-boxing-products']
const collection=s=>base+'collections/'+s
$('tiles').innerHTML=[6,8,7,9].map((n,i)=>'<a href="'+collection(slugs[i])+'"><img src="'+n+'.webp" alt=""><span>'+sports[i]+icon('right')+'</span></a>').join('')
const panel=$('panel'), nav=document.querySelector('nav')
function closeMenu(){panel.hidden=true;nav.classList.remove('open');document.querySelectorAll('[aria-expanded]').forEach(b=>b.ariaExpanded='false')}
function show(btn,html){let open=btn.ariaExpanded==='true';closeMenu();if(open)return;btn.ariaExpanded='true';panel.hidden=false;panel.innerHTML=html}
document.querySelectorAll('[data-list]').forEach(b=>{b.ariaExpanded='false'; b.onclick=()=>{let s=b.dataset.list==='sports';show(b,(s?sports:brands).map((name,i)=>'<a href="'+collection((s?slugs:brandPaths)[i])+'">'+name+'</a>').join(''))}})
$('menu').onclick=()=>{let open=nav.classList.contains('open');closeMenu();nav.classList.toggle('open',!open);$('menu').ariaExpanded=String(!open)}
document.addEventListener('click',e=>{if(!e.target.closest('header')||e.target.closest('a'))closeMenu()})
document.onkeydown=e=>{if(e.key==='Escape')closeMenu()}
const slides=[['fight','Arizona’s #1 Fight Shop','Built for','the','fight.','Boxing, MMA & Muay Thai gear for training and competition.','Shop Fight Gear',collection(slugs[0])],['3','Free custom fittings in Mesa','Ready for','','kickoff.','Bring your player in for a free football fitting.','Shop Football',collection(slugs[1])],['4','Sell or trade in Mesa','Trade in.','Gear','up.','Give your used gear a second season at Sports Exchange.','Start a trade-in',base+'pages/exchange-sell-or-trade-used-gear']]
let index=0
function slide(n){index=(n+3)%3;const [image,label,a,b,c,d,action,url]=slides[index];$('photo').src=image+'.webp';$('tag').textContent=label;$('headline').innerHTML='<b>'+a+'</b><b>'+b+' <em>'+c+'</em></b>';$('desc').textContent=d;$('cta').textContent=action;$('cta').href=url;$('count').textContent='0'+(index+1);$('track').style.setProperty('--slide',index)}
$('next').onclick=()=>slide(index+1);$('prev').onclick=()=>slide(index-1)
document.addEventListener('animationend',e=>{if(e.animationName==='exit')e.target.classList.remove('active')})
$('replay').onclick=()=>{scrollTo(0,0);let intro=document.querySelector('.intro');intro.classList.add('active');intro.replaceWith(intro.cloneNode(true));slide(0);$('photo').replaceWith($('photo').cloneNode(true))}