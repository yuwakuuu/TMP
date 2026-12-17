const drawer=$('drawer'), content=$('content'), cash=n=>'$'+(n/100).toFixed(2)
function openView(title,html){
 closeMenu()
 $('title').textContent=title
 content.innerHTML=html
 if(!drawer.open)drawer.showModal()
 drawer.scrollTop=0
 $('close').focus()
}
$('close').onclick=()=>drawer.close()
drawer.onclick=e=>{if(e.target===drawer && e.clientX<drawer.getBoundingClientRect().left)drawer.close()}
function list(target,match){
 target.innerHTML=gear.map((g,i)=>match(g)?`<button class=item data-item="${i}"><span><img src="p${[23,21,10,1][i]}.jpg" alt=""></span>${g.name}<small>${i===1?'From ':''}${cash(g.variants[0].price)}</small></button>`:'').join('')||'<p>No featured items match. Try the full store below.</p>'
}
list($('products'),()=>true)
$('filters').onclick=e=>{
 if(e.target.tagName!=='BUTTON')return
 for(const b of $('filters').children)b.setAttribute('aria-pressed',b===e.target)
 list($('products'),g=>['All',g.sport].includes(e.target.textContent))
}
$('search').onclick=()=>{
 openView('Find gear',`<form action="${base}search"><input type=search name=q placeholder="Search by product or sport" aria-label="Search products" required><button>Full store ↗</button></form><h3>Featured gear</h3><div id=results></div><a href="${base}collections/all">Browse the full store ↗</a>`)
 const q=content.querySelector('input')
 q.oninput=()=>list($('results'),g=>(g.name+' '+g.sport).toLowerCase().includes(q.value.toLowerCase().trim()))
 q.oninput();q.focus()
}
let bag={}
try{bag=JSON.parse(localStorage.getItem('mesaBag'))||{}}catch{}
const lines=()=>gear.flatMap(g=>g.variants.filter(v=>bag[v.id]>0).map(v=>({...v,name:g.name,qty:bag[v.id]})))
function badge(){
 $('bag').dataset.count=lines().reduce((sum,v)=>sum+v.qty,0)
 try{localStorage.setItem('mesaBag',JSON.stringify(bag))}catch{}
}
badge()
function detail(i){
 const g=gear[i]
 openView(g.sport+' gear',`<img id=detail alt=""><h3>${g.name}</h3><p id=cost></p><label>Choose an option<select id=variant>${g.variants.map(v=>'<option>'+v.label+'</option>').join('')}</select></label><button id=add class=btn>Add to bag</button><p><a id=live>View on Sports Exchange ↗</a></p>`)
 const current=()=>g.variants[$('variant').selectedIndex]
 $('variant').onchange=()=>{
 const v=current()
 $('detail').src=v.img;$('detail').alt=g.name+' '+v.label;$('cost').textContent=cash(v.price)
 $('live').href=base+'products/'+g.path+'?variant='+v.id
 }
 $('variant').onchange()
 $('add').onclick=()=>{const id=current().id;bag[id]=(bag[id]||0)+1;showBag()}
}
function showBag(){
 badge()
 const items=lines()
 openView('Your bag',items.length?items.map((v,i)=>`<article><img src="${v.img}" alt=""><div><strong>${v.name}</strong><p>${v.label}</p><button data-step=-1 data-line=${i} aria-label="Decrease quantity">−</button> ${v.qty} <button data-step=1 data-line=${i} aria-label="Increase quantity">+</button></div><strong>${cash(v.qty*v.price)}</strong></article>`).join('')+`<h3>Subtotal &nbsp; ${cash(items.reduce((sum,v)=>sum+v.price*v.qty,0))}</h3><p>Continue to the live Sports Exchange store to confirm prices and availability. This opens a new Shopify cart with these items.</p><a class=btn href="${base}cart/${items.map(v=>v.id+':'+v.qty).join(',')}?storefront=true">Continue to store</a>`:'<p>Your bag is empty.</p><button class=btn id=browse>Explore gear</button>')
 if(!items.length)$('browse').onclick=()=>{drawer.close();$('products').scrollIntoView({block:'center'})}
 content.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{bag[items[b.dataset.line].id]+=Number(b.dataset.step);showBag()})
}
$('bag').onclick=showBag
const services={
 trade:['Sell your gear','Describe the gear you want to bring in. The store makes its offer after an in-person inspection.',`<label>Equipment, brand and size<input required name="Equipment" placeholder="Riddell youth helmet, large"></label><label>Condition<select name="Condition"><option>Like new</option><option>Lightly used</option><option>Well used</option></select></label><label>Equipment photo (optional)<input type=file name="Photo" accept="image/*"></label><img id=sample hidden alt="Selected equipment">`],
 team:['Team quote','Tell us what the team needs so we can price the order together.',`<label>Team or school<input required name="Team"></label><label>Number of players<input required name="Players" type=number min=1></label><label>Gear and sizes<textarea name="Equipment" required placeholder="12 pairs of youth football pants, sizes S–L"></textarea></label>`],
 fit:['Football fitting','Free at our Mesa store. Choose a preferred day and time for a staff member to confirm.',`<label>Equipment<select name="Fitting"><option>Helmet</option><option>Shoulder pads</option><option>Helmet and pads</option></select></label><label>Preferred day<input type=date required id=day name="Day"></label><label>Preferred time<select name="Time"><option>Morning, 10 am – noon</option><option>Afternoon, noon – 4 pm</option></select></label>`]
}
function request(kind){
 const [title,desc,fields]=services[kind]
 openView(title,`<p>${desc}</p><small>Demo only. Use sample details. Nothing is sent or booked.</small><form id=request>${fields}<label>Your name<input required name="Name" autocomplete=off></label><label>Email<input type=email required name="Email" autocomplete=off></label><button class=btn>Review request</button></form><div hidden id=review><h3>Request preview</h3><div id=summary></div><p>To make a real inquiry, call <a href="tel:4808331166">480-833-1166</a>.</p><button class=btn id=edit>Edit details</button></div>`)
 const form=$('request')
 if($('day')){
 const day=$('day')
 day.min=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Phoenix'}).format(new Date())
 day.oninput=()=>day.setCustomValidity(day.valueAsDate?.getUTCDay()===0?'Closed Sundays. Choose Monday through Saturday.':'')
 }
 if($('sample'))form.elements.Photo.onchange=e=>{
 const f=e.target.files[0];$('sample').hidden=!f
 if(f)$('sample').src=URL.createObjectURL(f)
 }
 form.onsubmit=e=>{
 e.preventDefault();$('summary').replaceChildren()
 for(let [key,val] of new FormData(form)){
 if(typeof val!=='string')val=val.name
 if(!val)continue
 const p=document.createElement('p');p.textContent=key+' — '+val;$('summary').append(p)
 }
 form.hidden=true;$('review').hidden=false;drawer.scrollTop=0;$('edit').focus()
 }
 $('edit').onclick=()=>{form.hidden=false;$('review').hidden=true;form.elements[0].focus()}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-item],[data-service]')
 if(b)b.dataset.service?request(b.dataset.service):detail(+b.dataset.item)
})
$('cta').addEventListener('click',e=>{
 if(index===2){e.preventDefault();request('trade')}
})
drawer.addEventListener('close',()=>{
 if($('sample')?.src)URL.revokeObjectURL($('sample').src)
 content.replaceChildren()
})
