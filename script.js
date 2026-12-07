const LEATHERS=["Full Grain Cow Leather","Top Grain Cow Leather","Genuine Cow Leather","Sheep Leather (Lambskin)","Goat Leather","Buffalo Leather","Crocodile Leather","Python Snake Leather","Ostrich Leather","Pigskin Leather","Deer Leather","Camel Leather","Suede Leather","Nubuck Leather","PU Leather","Vegan Leather"];
const sel=new Set(),data={};
const $=id=>document.getElementById(id);
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(v);return isFinite(n)?n:null};
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const fn=n=>r2(n).toLocaleString('en-US',{maximumFractionDigits:2});
const money=n=>{const c=$('cur').value;return (c.length>1?c+' ':c)+fn(n)};
const title=s=>s.toLowerCase().replace(/(^|[\s-])\S/g,m=>m.toUpperCase());

function chips(){
  $('chips').innerHTML=LEATHERS.map((n,i)=>`<button type="button" class="chip" data-i="${i}" aria-pressed="${sel.has(n)}">${esc(n)}</button>`).join('');
}
$('chips').onclick=e=>{
  const b=e.target.closest('.chip');if(!b)return;
  const n=LEATHERS[b.dataset.i];
  sel.has(n)?sel.delete(n):sel.add(n);
  chips();rows();
};
$('all').onclick=()=>{LEATHERS.forEach(n=>sel.add(n));chips();rows()};
$('none').onclick=()=>{sel.clear();chips();rows()};
function addCustom(){
  const v=$('custom').value.trim().replace(/\s+/g,' ');
  if(!v)return;
  const t=title(v),name=/leather|skin|hide/i.test(t)?t:t+' Leather';
  if(!LEATHERS.some(x=>x.toLowerCase()===name.toLowerCase()))LEATHERS.push(name);
  sel.add(LEATHERS.find(x=>x.toLowerCase()===name.toLowerCase()));
  $('custom').value='';chips();rows();
}
$('addc').onclick=addCustom;
$('custom').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addCustom()}};

function price(n){
  const d=data[n]||{},c=num(d.cost),p=num(d.profit);
  if(c===null||p===null||c<=0||p<0)return null;
  return r2(c+p);
}
function showPrice(n,el){const p=price(n);el.textContent=p===null?'Enter cost and profit':money(p)}
function rows(){
  const list=LEATHERS.filter(n=>sel.has(n));
  if(!list.length){$('rows').innerHTML='<p class="hint">Select at least one leather above.</p>';return}
  $('rows').innerHTML=list.map((n,i)=>{
    const d=data[n]||{};
    return `<div class="row"><b>${esc(n)}</b><div class="grid">
<div><label>Real cost</label><input type="number" min="0" step="any" inputmode="decimal" data-n="${i}" data-f="cost" value="${d.cost??''}"></div>
<div><label>Profit to add</label><input type="number" min="0" step="any" inputmode="decimal" data-n="${i}" data-f="profit" value="${d.profit??''}"></div>
<div><label>Price with profit</label><div class="out" data-o="${i}"></div></div></div></div>`;
  }).join('');
  $('rows').querySelectorAll('[data-o]').forEach(el=>showPrice(list[el.dataset.o],el));
  $('rows').dataset.list=JSON.stringify(list);
}
$('rows').oninput=e=>{
  const t=e.target;if(!t.dataset.f)return;
  const list=JSON.parse($('rows').dataset.list),n=list[t.dataset.n];
  (data[n]=data[n]||{})[t.dataset.f]=t.value;
  showPrice(n,$('rows').querySelector(`[data-o="${t.dataset.n}"]`));
};
$('cur').onchange=rows;
$('applyp').onclick=()=>{
  const v=$('allp').value;if(num(v)===null)return;
  sel.forEach(n=>(data[n]=data[n]||{}).profit=v);rows();
};
$('adv').oninput=()=>{const a=num($('adv').value);$('bal').value=a!==null&&a>=0&&a<=100?String(r2(100-a)):'—'};

function parseQty(s){
  s=s.trim();if(!s)return{err:'Enter the quantity, for example: 50 black and 50 brown.'};
  const parts=s.split(/,|&|\+|;|\n|\band\b/i).map(x=>x.trim()).filter(Boolean).flatMap(p=>/^\d/.test(p)?p.split(/\s+(?=\d)/):(p.match(/[^\d]*\d+(?:\s*(?:pcs|pieces|piece|pc)\b)?/gi)||[p]).map(x=>x.trim())),items=[];
  for(const p of parts){
    let m=p.match(/^(\d+)\s*(?:pcs|pieces|piece|pc)?\s*(.*)$/i),q,c;
    if(m){q=+m[1];c=m[2]}else{m=p.match(/^(.*?)[\s:\-]*(\d+)\s*(?:pcs|pieces|piece|pc)?$/i);if(!m)return{err:`Could not read "${p}". Use the form: 50 black, 50 brown.`};q=+m[2];c=m[1]}
    c=c.replace(/^(of|in)\s+/i,'').trim();
    if(q<=0)return{err:`Quantity in "${p}" must be above zero.`};
    items.push({q,c:title(c)});
  }
  return{items,total:items.reduce((a,b)=>a+b.q,0)};
}
const qtxt=it=>it.map(x=>x.c?`${x.q} ${x.c}`:`${x.q}`).join(', ');
$('qty').oninput=()=>{
  const h=$('qhint'),r=parseQty($('qty').value);
  if($('qty').value.trim()===''){h.className='hint';h.textContent='Write it naturally: 50 black, 50 brown. A plain number like 100 also works.'}
  else if(r.err){h.className='hint';h.style.color='var(--bad)';h.textContent=r.err}
  else{h.style.color='';h.className='hint ok';h.textContent=`Total: ${r.total} pieces (${qtxt(r.items)})`}
};
const dur=d=>`${d} day${d===1?'':'s'}${d>=7&&d%7===0?` (${d/7} week${d/7===1?'':'s'})`:''}`;

function build(){
  const errs=[],name=$('product').value.trim(),list=LEATHERS.filter(n=>sel.has(n));
  if(!name)errs.push('Enter the product name.');
  if(!list.length)errs.push('Select at least one leather.');
  list.forEach(n=>{
    const d=data[n]||{},c=num(d.cost),p=num(d.profit);
    if(c===null||c<=0)errs.push(`${n}: enter a real cost above zero.`);
    if(p===null||p<0)errs.push(`${n}: enter the profit (0 or more).`);
  });
  const q=parseQty($('qty').value);if(q.err)errs.push(q.err);
  const sd=num($('sd').value),pd=num($('pd').value);
  if(sd===null||sd<1||sd%1)errs.push('Enter sample production time as whole days.');
  if(pd===null||pd<1||pd%1)errs.push('Enter production time for the quantity as whole days.');
  const adv=num($('adv').value);
  if(adv===null||adv<0||adv>100)errs.push('Advance must be between 0 and 100.');
  const moqRaw=$('moq').value.trim(),moq=num(moqRaw);
  if(moqRaw&&(moq===null||moq<1||moq%1))errs.push('MOQ must be a whole number of pieces.');
  if(errs.length)return{errs};

  const T=q.total,bal=r2(100-adv),brand=$('brand').value.trim(),client=$('client').value.trim();
  const L=list.map(n=>{
    const c=num(data[n].cost),pr=price(n),tot=r2(pr*T),cost=r2(c*T);
    return{n,c,pr,tot,cost,profit:r2(tot-cost),pp:r2(pr-c),margin:(pr-c)/pr*100,adv:r2(tot*adv/100),bal:r2(tot-r2(tot*adv/100))};
  });
  const rest=LEATHERS.filter(n=>!sel.has(n));

  const c=[];
  c.push(client?`Hello ${client},`:'Hello,','',`Thank you for your interest in our ${name}. Here is our calculation for ${T} pieces (${qtxt(q.items)}).`,'','PRICE PER PIECE');
  L.forEach(x=>c.push(`- ${x.n}: ${money(x.pr)}`));
  c.push('','TOTAL PRICE FOR '+T+' PIECES');
  L.forEach(x=>c.push(`- ${x.n}: ${money(x.tot)}`));
  c.push('','PRODUCTION TIME',`- Sample piece: ${dur(sd)}`,`- Quantity of ${T} pieces: ${dur(pd)}`,'');
  if(rest.length)c.push(`Also available: we can manufacture this product in ${rest.join(', ')} and other leathers on demand.`,'');
  else c.push('Other leathers are also available on demand.','');
  if(moq)c.push(`MOQ: ${moq} pieces`,'');
  c.push(`Payment terms: ${fn(adv)}% advance and ${fn(bal)}% after order completion.`,'',`These are our best prices for ${T} pieces.`,'It is our pleasure to work with you.');
  if(brand)c.push('',`Best regards,`,brand);

  const t=[];
  t.push(`TEAM BRIEF: ${name}`,`Date: ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}`);
  if(client)t.push(`Client: ${client}`);
  t.push(`Order: ${T} pieces (${qtxt(q.items)})`,'');
  L.forEach(x=>{
    t.push(x.n,
    `  Real cost: ${money(x.c)} per piece`,
    `  Profit: ${money(x.pp)} per piece (${fn(x.margin)}% margin on selling price)`,
    `  Selling price: ${money(x.pr)} per piece`,
    `  Total cost: ${money(x.cost)} | Total sale: ${money(x.tot)} | Total profit: ${money(x.profit)}`,'');
  });
  t.push('TIMELINE',`- Sample: ${dur(sd)}`,`- Production (${T} pcs): ${dur(pd)}`,'');
  const nt=$('notes').value.trim();if(nt)t.push('','NOTES',nt);
  return{m1:c.join('\n'),m2:t.join('\n')};
}
function fit(el){el.style.height='auto';el.style.height=Math.max(300,el.scrollHeight+4)+'px'}
$('go').onclick=()=>{
  const r=build(),e=$('err');
  if(r.errs){
    e.innerHTML='<b>Fix these before generating:</b><ul>'+r.errs.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>';
    e.style.display='block';$('res').style.display='none';e.scrollIntoView({behavior:'smooth',block:'start'});return;
  }
  e.style.display='none';$('res').style.display='block';
  $('m1').value=r.m1;$('m2').value=r.m2;fit($('m1'));fit($('m2'));
  $('res').scrollIntoView({behavior:'smooth',block:'start'});
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-copy]');if(!b)return;
  const ta=$(b.dataset.copy),done=()=>{const o=b.textContent;b.textContent='Copied';setTimeout(()=>b.textContent=o,1500)};
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(ta.value).then(done,()=>{ta.select();document.execCommand('copy');done()});
  else{ta.select();document.execCommand('copy');done()}
});
$('wa').onclick=()=>window.open('https://wa.me/?text='+encodeURIComponent($('m1').value),'_blank','noopener');
chips();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
