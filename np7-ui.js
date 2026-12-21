/* Olympien — contrôleur d'interface v2. Ne contient aucune donnée nutritionnelle :
   il s'appuie sur la logique existante (S, foods(), save(), parse(), analyze(), workout()…). */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const fmt=n=>Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g,' ');
const fmt1=n=>(Math.round(n*10)/10).toLocaleString('fr-FR');
const esc2=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const SETTINGS_KEY='np7SettingsV16';
const settings=Object.assign({theme:'system',lang:'fr',unit:'kg'},(()=>{try{return JSON.parse(localStorage.getItem(SETTINGS_KEY)||'{}')}catch(e){return{}}})());

/* ---------- thème ---------- */
const mq=window.matchMedia?matchMedia('(prefers-color-scheme: dark)'):null;
function applyTheme(){
  const t=settings.theme==='system'?(mq&&mq.matches?'dark':'light'):settings.theme;
  document.documentElement.dataset.theme=t;
  const m=$('meta[name=theme-color]');if(m)m.content=t==='dark'?'#0b1118':'#e6e7e3';
  $$('#themeOpts .opt').forEach(b=>b.classList.toggle('on',b.dataset.theme===settings.theme));
}
if(mq&&mq.addEventListener)mq.addEventListener('change',applyTheme);
applyTheme();

/* ---------- navigation ---------- */
const TAB_OF={home:'home',calories:'home',meals:'meals',sport:'sport'};
const BACK_OF={calories:'home',weight:'np7MoreView',account:'weight'};
function go(id){
  if(id==='ai')id='meals';
  if(id==='restaurants'){go('meals');mealTab('resto');return}
  const t=document.getElementById(id);if(!t||!t.classList.contains('view'))return;
  $$('.view').forEach(v=>v.classList.remove('active'));
  t.classList.add('active');
  const tab=TAB_OF[id]||'np7MoreView';
  $$('#tabbar button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  if(id!=='meals')stopScan();
  window.scrollTo({top:0});
  if(id==='calories')drawCalories();
  if(id==='weight')drawWeight();
  if(id==='reference')paintReference();
  if(id==='settings')paintOffline();
}
window.view=go;window.showView=go;
document.addEventListener('click',e=>{
  const g=e.target.closest('[data-go]');if(g){e.preventDefault();go(g.dataset.go);return}
  const t=e.target.closest('#tabbar [data-tab]');if(t){go(t.dataset.tab)}
});
function stopScan(){try{if(typeof stopBarcodeScanner==='function')stopBarcodeScanner()}catch(e){}}

/* ---------- accueil : anneau, macros, liste ---------- */
function paintHome(){
  const t=totals(),p=S.p,burn=sport(),net=t.k-burn,rest=p.k-net,C=2*Math.PI*50;
  const frac=Math.max(0,Math.min(1,net/(p.k||1)));
  $('#ringArc').setAttribute('stroke-dasharray',(C*frac).toFixed(1)+' '+C.toFixed(1));
  $('#ringArc').style.visibility=net>0?'visible':'hidden';
  $('#ring').classList.toggle('over',rest<0);
  $('#ringMain').textContent=fmt(Math.abs(rest));
  $('#ringLabel').textContent=rest<0?'kcal en trop':'kcal restantes';
  $('#ringGoal').textContent='/ '+fmt(p.k)+' kcal';
  const b=$('#ringBonus');b.textContent=burn>0?'+ '+fmt(burn)+' kcal gagnées grâce au sport':'';b.hidden=!(burn>0);
  $('#sumIn').textContent=fmt(t.k);$('#sumOut').textContent=fmt(burn);$('#sumNet').textContent=fmt(net);
  [['mp',t.pr,p.pr],['mc',t.ca,p.ca],['ml',t.f,p.f]].forEach(([k,v,z])=>{
    $('#'+k+'V').textContent=fmt(v)+' g';$('#'+k+'T').textContent='/ '+fmt(z)+' g';
    $('#'+k+'B').style.width=Math.min(100,v/(z||1)*100)+'%';
  });
}
const EMO=[[/poulet|dinde|viande|boeuf|bœuf|steak|porc|jambon/i,'🍗'],[/poisson|saumon|thon|cabillaud|crevette|sardine/i,'🐟'],[/riz|pate|pâte|quinoa|semoule|boulgour/i,'🍚'],[/oeuf|œuf|omelette/i,'🥚'],[/pain|baguette|sandwich|croissant|biscotte/i,'🥖'],[/salade|laitue|tomate|concombre|carotte|brocoli|courgette|legume|légume|haricot/i,'🥗'],[/pomme|poire|orange|banane|fruit|fraise|avocat|raisin/i,'🍎'],[/yaourt|skyr|fromage|lait|creme|crème/i,'🥛'],[/burger|big mac|whopper|frites|pizza|tacos|kebab/i,'🍔'],[/chocolat|gateau|gâteau|biscuit|glace|bonbon/i,'🍫']];
const emo=n=>(EMO.find(([r])=>r.test(n))||[0,'🍽️'])[1];
window.renderFoods=function(id){
  const e=document.getElementById(id);if(!e)return;
  let a=foods();const home=id==='homeFoods';
  const idx=a.map((x,i)=>i);const show=home?idx.slice(-3).reverse():idx.slice().reverse();
  e.innerHTML=a.length?show.map(i=>{const x=a[i];return `<div class="food"><div class="thumb" aria-hidden="true">${emo(x.name)}</div><div><b>${esc(x.name)}</b><div class="meta">${Math.round(x.k)} kcal · ${(+x.pr||0).toFixed(0)} g P · ${(+x.ca||0).toFixed(0)} g G · ${(+x.f||0).toFixed(0)} g L</div></div><button class="icon" type="button" aria-label="Supprimer ${esc2(x.name)}" onclick="del(${i})">✕</button></div>`}).join(''):'<div class="empty">Rien d’ajouté aujourd’hui. Décris ton premier repas !</div>';
};
window.renderWorks=function(){
  const nm=k=>{const s=(window.NP7_SPORTS||[]).find(x=>x.key===k);return s?s.name:null};
  const e=document.getElementById('works');
  e.innerHTML=S.wo.length?S.wo.slice(0,20).map((x,i)=>`<div class="food"><div class="thumb" aria-hidden="true">🏃</div><div><b>${esc(x.name||nm(x.type)||'Séance')}</b><div class="meta">${x.date} · ${x.min||'–'} min · ${Math.round(x.k)} kcal brûlées</div></div><button class="icon" type="button" aria-label="Supprimer la séance" onclick="S.wo.splice(${i},1);save()">✕</button></div>`).join(''):'<div class="empty">Aucune séance enregistrée.</div>';
};
window.renderWeights=function(){
  const e=document.getElementById('wh');
  e.innerHTML=S.wh.length?S.wh.slice(0,8).map(x=>`<div class="food"><div><b>${x.w} kg</b><div class="meta">${x.date}</div></div></div>`).join(''):'<div class="empty">Aucune pesée.</div>';
};
window.renderHist=function(){
  const ds=[...new Set([...Object.keys(S.d),...S.wo.map(x=>x.date),...S.wh.map(x=>x.date)])].sort().reverse().slice(0,14);
  $('#hist').innerHTML=ds.length?ds.map(d=>{const k=(S.d[d]||[]).reduce((a,x)=>a+(+x.k||0),0),s=S.wo.filter(x=>x.date===d).reduce((a,x)=>a+x.k,0),w=S.wh.find(x=>x.date===d);const dl=new Date(d+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});return `<div class="food"><div><b>${dl.charAt(0).toUpperCase()+dl.slice(1)}</b><div class="meta">${Math.round(k)} kcal mangées · ${Math.round(s)} kcal sport${w?' · '+w.w+' kg':''}</div></div></div>`}).join(''):'<div class="empty">Ton historique apparaîtra ici.</div>';
};

/* ---------- graphiques (SVG) ---------- */
function drawCalories(){
  const days=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push(d.toISOString().slice(0,10))}
  const inn=days.map(d=>(S.d[d]||[]).reduce((a,x)=>a+(+x.k||0),0));
  const out=days.map(d=>S.wo.filter(x=>x.date===d).reduce((a,x)=>a+(+x.k||0),0));
  const max=Math.max(S.p.k,...inn,...out,500)*1.1,H=150,W=340,bw=16,step=W/7;
  const y=v=>H-(v/max)*H+10;
  let g=`<line x1="0" x2="${W}" y1="${y(S.p.k)}" y2="${y(S.p.k)}" stroke="var(--muted)" stroke-dasharray="4 4" stroke-width="1.2"/>`;
  days.forEach((d,i)=>{const x=i*step+step/2,lab=new Date(d+'T12:00').toLocaleDateString('fr-FR',{weekday:'short'}).replace('.','');
    g+=`<rect x="${x-bw-1}" y="${y(inn[i])}" width="${bw}" height="${Math.max(0,H+10-y(inn[i]))}" rx="5" fill="var(--blue)"/><rect x="${x+1}" y="${y(out[i])}" width="${bw}" height="${Math.max(0,H+10-y(out[i]))}" rx="5" fill="var(--yellow)"/><text x="${x}" y="182" text-anchor="middle" font-size="11" fill="var(--muted)">${lab}</text>`});
  $('#calChart').innerHTML=g;
  const logged=inn.filter(v=>v>0);
  $('#calAvg').textContent=logged.length?`Moyenne sur les jours renseignés : ${fmt(logged.reduce((a,b)=>a+b,0)/logged.length)} kcal mangées · objectif ${fmt(S.p.k)} kcal.`:'Ajoute des repas pour voir ton évolution sur 7 jours.';
}
function drawWeight(){
  const pts=S.wh.slice(0,30).reverse();const el=$('#wChart');
  if(pts.length<2){el.innerHTML='<text x="170" y="64" text-anchor="middle" font-size="13" fill="var(--muted)">Ajoute au moins deux pesées pour voir la courbe.</text>';return}
  const ws=pts.map(p=>p.w),mn=Math.min(...ws)-1,mx=Math.max(...ws)+1,W=340,H=100;
  const xy=pts.map((p,i)=>[8+i*(W-16)/(pts.length-1),10+(1-(p.w-mn)/(mx-mn))*H]);
  el.innerHTML=`<polyline fill="none" stroke="var(--blue)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${xy.map(p=>p.join(',')).join(' ')}"/>`+xy.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--yellow)" stroke="var(--blue)" stroke-width="1.5"/>`).join('')+`<text x="8" y="118" font-size="11" fill="var(--muted)">${ws[0]} kg</text><text x="332" y="118" text-anchor="end" font-size="11" fill="var(--muted)">${ws[ws.length-1]} kg</text>`;
}
function paintReference(){$('#rfK').textContent=fmt(S.p.k);$('#rfP').textContent=fmt(S.p.pr);$('#rfC').textContent=fmt(S.p.ca);$('#rfF').textContent=fmt(S.p.f)}

/* ---------- eau (même stockage qu'avant : np7_water_tracker_v1) ---------- */
const WKEY='np7_water_tracker_v1',wday=()=>new Date().toLocaleDateString('sv-SE');
const wread=()=>{try{return JSON.parse(localStorage.getItem(WKEY)||'{}')}catch(e){return{}}};
function wget(){const x=wread(),d=wday();x[d]=x[d]||{taken:0,goal:2500,history:[]};x[d].taken=Math.max(0,+x[d].taken||0);x[d].goal=+x[d].goal||2500;x[d].history=Array.isArray(x[d].history)?x[d].history:[];return[x,x[d]]}
function paintWater(){
  const[,e]=wget(),pct=Math.min(100,Math.round(e.taken/e.goal*100));
  $('#np7BottleLitres').textContent=(e.taken/1000).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' L';
  $('#np7WaterGoal').textContent=e.goal+' ml';$('#np7WaterPercent').textContent=pct+' %';$('#np7WaterBar').style.width=pct+'%';
  const h=90*pct/100,l=$('#np7BottleLiquid');l.setAttribute('y',String(98-h));l.setAttribute('height',String(h));
}
function water(delta){
  const[x,e]=wget();
  if(delta<0&&e.taken<250)return;
  e.taken=Math.max(0,e.taken+delta);delta>0?e.history.push(delta):e.history.pop();
  try{localStorage.setItem(WKEY,JSON.stringify(x))}catch(err){}
  paintWater();const b=$('#waterCard .bottle');b.classList.remove('pop');void b.getBoundingClientRect();b.classList.add('pop');
}
$('#waterPlus').onclick=()=>water(250);$('#waterMinus').onclick=()=>water(-250);

/* ---------- salutation / avatar ---------- */
const PKEY='NP7_ACCOUNT_PROFILE';
function profile(){try{return JSON.parse(localStorage.getItem(PKEY)||'{}')}catch(e){return{}}}
function paintName(){
  const n=(profile().firstName||'').trim(),nm=n?n.charAt(0).toLocaleUpperCase('fr-FR')+n.slice(1):'';
  const g=$('#np7Greeting');if(g&&!/@/.test(g.textContent)&&nm)g.textContent='Bonjour '+nm;
  const ini=(nm||'N').charAt(0);$('#avatar').textContent=ini;$('#avatar2').textContent=ini;
  const fi=$('#firstName');if(fi&&document.activeElement!==fi)fi.value=nm;
}
$('#firstName').addEventListener('input',e=>{const p=profile();p.firstName=e.target.value.trim();try{localStorage.setItem(PKEY,JSON.stringify(p))}catch(err){}const g=$('#np7Greeting');g.textContent=p.firstName?'Bonjour '+p.firstName:'Bonjour';$('#avatar').textContent=$('#avatar2').textContent=(p.firstName||'N').charAt(0).toLocaleUpperCase('fr-FR')});

/* ---------- Repas : modes, suggestions, résultat ---------- */
const CHIPS=[['Poulet + riz','150 g de poulet et 150 g de riz'],['Pâtes bolognaise','200 g de pâtes et 150 g de boeuf'],['Sandwich','80 g de pain et 60 g de jambon et 20 g de fromage'],['Salade','150 g de salade et 100 g de poulet et 10 g d’huile d’olive'],['Omelette','3 oeufs'],['Smoothie','200 g de banane et 150 g de yaourt']];
$('#chips').innerHTML=CHIPS.map(c=>`<button class="chip" type="button" data-t="${esc2(c[1])}">${c[0]}</button>`).join('');
$('#chips').addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;const a=$('#aii');a.value=c.dataset.t;a.focus()});

/* ---------- Onglet Restaurant : carte des enseignes + plats perso ---------- */
const MYK='np7_resto_custom';
const myDishes=()=>{try{const a=JSON.parse(localStorage.getItem(MYK)||'[]');return Array.isArray(a)?a.slice(0,200):[]}catch(e){return[]}};
const saveMy=a=>{try{localStorage.setItem(MYK,JSON.stringify(a.slice(0,200)))}catch(e){}};
let menuChain='',menuView=[];
const menuDB=()=>{const a=window.RESTAURANTS_JSON;return Array.isArray(a)?a:[]};
function menuAll(){
  const db=menuDB().map(r=>({name:r.restaurant,aliases:r.aliases||[],products:(r.products||[]).map(p=>({...p,_r:r.restaurant}))}));
  const my=myDishes();
  if(my.length)db.unshift({name:'⭐ Mes plats',aliases:['mes plats','perso'],mine:true,products:my.map((d,i)=>({name:d.n,_r:d.r||'Mes plats',portion:'1 portion',kcal:d.k,protein:d.p,carbs:d.c,fat:d.f,source:'saisi par toi',_my:i}))});
  return db;
}
function paintMenu(){
  const chains=$('#menuChains'),list=$('#menuList');if(!chains||!list)return;
  const all=menuAll(),q=window.normalize($('#menuFilter').value||'');
  const shown=all.filter(r=>!q||window.normalize(r.name+' '+r.aliases.join(' ')).includes(q));
  chains.innerHTML=shown.map(r=>`<button type="button" class="chip${menuChain===r.name?' on':''}" data-ch="${esc2(r.name)}">${esc(r.name)}</button>`).join('')||'';
  let items=[],head='';
  const cur=all.find(r=>r.name===menuChain);
  if(cur){head=cur.name;items=cur.products.filter(p=>!q||window.normalize(p.name+' '+(p.aliases||[]).join(' ')).includes(q)||window.normalize(cur.name).includes(q))}
  else if(q){// une enseigne tapée (« g la dalle ») montre d'abord toute sa carte, puis les plats du même nom ailleurs
    shown.forEach(r=>items.push(...r.products));
    all.forEach(r=>{if(!shown.includes(r))r.products.forEach(p=>{if(window.normalize(p.name+' '+(p.aliases||[]).join(' ')).includes(q))items.push(p)})});items=items.slice(0,200);head='Résultats'}
  menuView=items;const hint=$('#menuHint');if(hint)hint.hidden=!!cur;
  if(!all.length){list.innerHTML='<div class="empty">Chargement de la base des restaurants…</div>';return}
  if(!cur&&!q){list.innerHTML='<div class="small">Touche une enseigne pour voir ses plats, ou tape le nom d’un plat (« big mac », « tacos »…).</div>';return}
  list.innerHTML=(head?`<div class="label" style="margin:4px 0 8px">${esc(head)} · ${items.length} plat${items.length>1?'s':''}</div>`:'')+(items.length?items.map((p,i)=>`<div class="food" style="align-items:center"><div style="flex:1;min-width:0"><b>${esc(p.name)}</b>${cur?'':` <span class="small">· ${esc(p._r)}</span>`}<div class="meta">${esc(p.portion||'1 portion')} · ${Math.round(+p.kcal||0)} kcal · ${Math.round(+p.protein||0)} g P · ${Math.round(+p.carbs||0)} g G · ${Math.round(+p.fat||0)} g L</div><div class="small" style="opacity:.75">${esc(p.source||'estimation')}</div></div><button class="btn primary" type="button" data-add="${i}" aria-label="Ajouter ${esc2(p.name)}">＋</button>${p._my!=null?`<button class="icon" type="button" data-rm="${p._my}" aria-label="Retirer de mes plats">✕</button>`:''}</div>`).join(''):'<div class="empty">Aucun plat trouvé. Tu peux l’ajouter à la main juste en dessous.</div>');
}
function addMenuItem(p){
  const q=1,n=p._r&&p._r!=='Mes plats'?p._r+' — '+p.name:p.name;
  foods().push({name:n,q,k:+p.kcal||0,pr:+p.protein||0,ca:+p.carbs||0,f:+p.fat||0,source:p.source||'estimation',resto:true});
  save();toast('Ajouté : '+p.name);
}
$('#menuFilter')&&$('#menuFilter').addEventListener('input',()=>{menuChain='';paintMenu()});
$('#menuChains')&&$('#menuChains').addEventListener('click',e=>{const b=e.target.closest('[data-ch]');if(!b)return;menuChain=menuChain===b.dataset.ch?'':b.dataset.ch;paintMenu();if(menuChain){const l=$('#menuList');if(l)l.scrollIntoView({behavior:'smooth',block:'start'})}});
$('#menuList')&&$('#menuList').addEventListener('click',e=>{
  const a=e.target.closest('[data-add]');if(a){const p=menuView[+a.dataset.add];if(p)addMenuItem(p);return}
  const r=e.target.closest('[data-rm]');if(r){const arr=myDishes();arr.splice(+r.dataset.rm,1);saveMy(arr);paintMenu()}
});
$('#mcAdd')&&($('#mcAdd').onclick=()=>{
  const n=($('#mcN').value||'').trim().slice(0,60),r=($('#mcR').value||'').trim().slice(0,40),num=id=>Math.max(0,Math.min(5000,+$(id).value||0));
  const k=num('#mcK'),p=num('#mcP'),c=num('#mcC'),f=num('#mcF');
  if(!n)return toast('Donne un nom au plat');
  const kcal=k||Math.round(p*4+c*4+f*9);
  if(!kcal)return toast('Indique au moins les kcal');
  const d={r,n,k:kcal,p,c,f},arr=myDishes();arr.unshift(d);saveMy(arr);
  addMenuItem({_r:r,name:n,kcal,protein:p,carbs:c,fat:f,source:'saisi par toi'});
  ['#mcR','#mcN','#mcK','#mcP','#mcC','#mcF'].forEach(i=>$(i).value='');
  $('#menuFilter').value='';menuChain='⭐ Mes plats';paintMenu();
});
paintMenu();
let menuTries=0;const menuTimer=setInterval(()=>{if(menuDB().length||++menuTries>20){clearInterval(menuTimer);paintMenu()}},500);

function mealTab(t){$$('#mealSeg button').forEach(b=>b.classList.toggle('on',b.dataset.ms===t));$('#mealMain').hidden=t!=='meal';$('#mealResto').hidden=t!=='resto';if(t==='resto'){stopScan();paintMenu()}}
$('#mealSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(b)mealTab(b.dataset.ms)});
function setMode(m){
  $$('.modes button').forEach(b=>b.classList.toggle('on',b.dataset.mode===(m==='voice'?'text':m)));
  $('#paneText').hidden=m==='photo';$('#panePhoto').hidden=m!=='photo';
}
$('.modes').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const m=b.dataset.mode;if(m==='voice'){setMode('text');openVoice('meal')}else setMode(m)});
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(!a)return;
  if(a.dataset.act==='describe'){go('meals');mealTab('meal');setMode('text');setTimeout(()=>$('#aii').focus(),50)}
  if(a.dataset.act==='photo'){go('meals');mealTab('meal');setMode('photo')}
  if(a.dataset.act==='resto'){go('meals');mealTab('resto')}});
$('#scanBtn').onclick=()=>openBarcodeScanner();
window.goAIWithNutrition=function(){go('meals');setMode('text');setTimeout(()=>$('#aii').focus(),50)};

/* résultat détaillé après analyse : poids modifiables ingrédient par ingrédient */
const DOTS=['#b23a3f','#d8b45c','#5a443b','#3e5468','#7b94a9','#a07a5f'];
function paintResult(){
  const res=$('#mealResult'),before=+res.dataset.before,count=+res.dataset.count;
  const added=foods().slice(before,before+count);
  if(!added.length){res.hidden=true;return}
  const base=JSON.parse(res.dataset.base||'[]'),est=JSON.parse(res.dataset.est||'[]'),miss=JSON.parse(res.dataset.miss||'[]'),raw=JSON.parse(res.dataset.raw||'[]');
  const T=added.reduce((a,x)=>({k:a.k+x.k,pr:a.pr+x.pr,ca:a.ca+x.ca,f:a.f+x.f}),{k:0,pr:0,ca:0,f:0});
  const h=+res.dataset.hour,slot=h<11?'Petit-déjeuner':h<15?'Déjeuner':h<18?'Collation':'Dîner';
  const title=added.map(x=>x.name.split(' — ').pop().replace(/ cuits?| cuite?s?/i,'')).slice(0,3).join(' · ');
  const note=(txt)=>`<div class="note" style="margin-top:10px"><svg class="i"><use href="#i-info"/></svg><div>${txt}</div></div>`;
  res.innerHTML=`<div class="row"><div><h3>${esc(title)}</h3><div class="small">${slot} · ${res.dataset.time}</div></div><span class="pill est">${res.dataset.ai==='local'?'IA locale':res.dataset.ai?'IA':'Estimation'}</span></div>
    <div class="kc">${fmt(T.k)} <span class="small">kcal</span></div>
    <div class="macros" style="margin:10px 0"><div class="mtile p"><div class="n">Protéines</div><div class="v">${fmt(T.pr)} g</div></div><div class="mtile c"><div class="n">Glucides</div><div class="v">${fmt(T.ca)} g</div></div><div class="mtile l"><div class="n">Lipides</div><div class="v">${fmt(T.f)} g</div></div></div>
    <div class="note"><svg class="i"><use href="#i-info"/></svg><div>${res.dataset.ai==='local'?'Phrase comprise par l’IA locale de ton appareil ; valeurs issues de la base nutritionnelle. Vérifie les poids.':res.dataset.ai?'Analysé par l’IA Olympien. Vérifie les poids, ce sont des estimations.':'Estimation basée sur une base de données nutritionnelle.'}<br>Fourchette possible : <b>${fmt(T.k*.85)} – ${fmt(T.k*1.15)} kcal</b></div></div>
    ${raw.length?note('Poids converti de cru en cuit pour : <b>'+esc2(raw.join(', '))+'</b>.'):''}
    ${est.length?note('Poids estimé (pièce, cuillère ou portion standard) pour : <b>'+esc2(est.join(', '))+'</b>. Corrige-le ci-dessous si besoin.'):''}
    ${miss.length?`<div class="note" style="margin-top:10px;background:var(--carb-bg)"><svg class="i"><use href="#i-info"/></svg><div>Non reconnu, donc non compté : <b>${esc2(miss.join(', '))}</b>. Essaie un autre nom, ou crée une « Recette maison » plus bas.</div></div>`:''}
    <div class="label" style="margin:14px 0 4px">Ingrédients détectés · touche le poids pour le corriger</div>
    ${added.map((x,i)=>`<div class="ing"><span class="d" style="background:${DOTS[i%DOTS.length]}"></span><span class="nm">${esc(x.name)}</span><span class="gedit"><input type="number" min="1" inputmode="numeric" value="${Math.round(x.q)}" data-i="${i}" aria-label="Grammes de ${esc2(x.name)}"><span>g</span></span><button class="icon" type="button" data-rm="${i}" aria-label="Retirer ${esc2(x.name)}">✕</button></div>
      <div class="sizes" data-i="${i}"><button type="button" data-f=".7">Petite</button><button type="button" data-f="1">Estimé</button><button type="button" data-f="1.4">Grosse</button></div>`).join('')}
    <div class="row wrap" style="margin-top:14px"><button class="btn block" type="button" id="editMeal">Tout annuler et reprendre le texte</button></div>
    <p class="small" style="margin:8px 0 0">Déjà ajouté à ta journée. Les changements de poids s’appliquent tout de suite.</p>`;
  res.hidden=false;
}
function setQty(i,q){
  const res=$('#mealResult'),x=foods()[+res.dataset.before+i];if(!x)return;
  q=Math.max(1,Math.round(+q||0));if(!(x.q>0)){return}
  const r=q/x.q;x.k*=r;x.pr*=r;x.ca*=r;x.f*=r;x.q=q;save();paintResult();
}

/* ---------- IA locale avancée : petit modèle sur l'appareil (WebLLM, WebGPU) ----------
   Le modèle ne fait que COMPRENDRE la phrase (aliments + poids). Les valeurs nutritionnelles viennent
   toujours de la base locale (Ciqual + liste d'Olympien), donc pas d'invention de calories. */
const LLM_MODEL='Qwen2.5-0.5B-Instruct-q4f16_1-MLC',LLM_LIB='./vendor/web-llm-0.2.89.js';
let llmEngine=null,llmLoading=null;
const llmEnabled=()=>{try{return localStorage.getItem('np7_llm')==='1'}catch(e){return false}};
const llmSet=v=>{try{localStorage.setItem('np7_llm',v?'1':'0')}catch(e){}};
function llmUI(msg,pct){
  const s=$('#llmStatus');if(!s)return;
  if(msg!=null)s.textContent=msg;
  const bar=$('#llmBar');if(bar){bar.hidden=pct==null;if(pct!=null)$('#llmFill').style.width=Math.round(pct*100)+'%'}
  $('#llmOn').hidden=llmEnabled();$('#llmOff').hidden=!llmEnabled();
}
async function llmLoad(){
  if(llmEngine)return llmEngine;
  if(llmLoading)return llmLoading;
  if(!navigator.gpu)throw new Error('webgpu');
  llmLoading=(async()=>{
    const wl=await import(LLM_LIB);
    llmEngine=await wl.CreateMLCEngine(LLM_MODEL,{initProgressCallback:r=>llmUI(r.text||'Chargement…',r.progress)});
    return llmEngine;
  })();
  try{return await llmLoading}finally{llmLoading=null}
}
async function llmMeal(text){
  const eng=await llmLoad();
  const r=await eng.chat.completions.create({
    temperature:0,max_tokens:260,response_format:{type:'json_object'},
    messages:[
      {role:'system',content:'Tu extrais les aliments d’un repas décrit en français. Réponds uniquement en JSON : {"items":[{"name":"nom simple de l’aliment ou du plat, en français, sans quantité","grams":nombre ou null}]}. "grams" est le poids en grammes seulement si l’utilisateur le donne ou le dit clairement, sinon null. Ne rajoute aucun aliment.'},
      {role:'user',content:'j’ai mangé 150 g de poulet avec du riz et une pomme'},
      {role:'assistant',content:'{"items":[{"name":"poulet","grams":150},{"name":"riz","grams":null},{"name":"pomme","grams":null}]}'},
      {role:'user',content:text}]
  });
  let o;try{o=JSON.parse(r.choices[0].message.content)}catch(e){return null}
  const items=(Array.isArray(o.items)?o.items:[]).slice(0,15).map(i=>({name:String(i.name||'').slice(0,60),grams:(+i.grams>0&&+i.grams<=3000)?Math.round(+i.grams):null})).filter(i=>i.name);
  return items.length?items:null;
}
/* transforme la liste du modèle en aliments via la base locale */
function llmToFoods(items){
  const before=foods().length,miss=[],estNames=[];
  items.forEach(i=>{
    const out=window.parse((i.grams?i.grams+' g de ':'')+i.name);
    if(!out.length){miss.push(i.name);return}
    (window.__np7Est||[]).forEach(n=>estNames.push(n));
    out.forEach(o=>foods().push({name:o.v[0],q:o.q,k:o.v[1]*o.q/100,pr:o.v[2]*o.q/100,ca:o.v[3]*o.q/100,f:o.v[4]*o.q/100}));
  });
  return{count:foods().length-before,before,miss,est:estNames};
}
$('#llmOn')&&($('#llmOn').onclick=async()=>{
  if(!navigator.gpu){llmUI('Ton appareil ou navigateur ne gère pas WebGPU : l’IA locale avancée n’est pas disponible. Le moteur local classique reste actif.');return}
  if(!confirm('Télécharger le petit modèle d’IA (environ 400 Mo) ? Fais-le de préférence en Wi-Fi.'))return;
  llmSet(true);llmUI('Téléchargement…',0);
  try{await llmLoad();llmUI('Prêt : l’IA locale comprend maintenant tes phrases, même hors ligne.',null)}
  catch(e){llmSet(false);llmUI('Échec du chargement ('+(e.message==='webgpu'?'WebGPU indisponible':'réseau ou mémoire insuffisante')+'). Le moteur local classique reste actif.',null)}
});
$('#llmOff')&&($('#llmOff').onclick=async()=>{
  llmSet(false);llmEngine=null;
  try{if(window.caches){for(const k of await caches.keys())if(/webllm/i.test(k))await caches.delete(k)}}catch(e){}
  llmUI('IA locale désactivée. Espace libéré.',null);
});
if($('#llmCard'))llmUI(llmEnabled()?'Activée. Elle se charge au premier repas analysé.':'',null);

const prevAnalyze=window.analyze;
/* ---------- IA générative (fonction serveur np7-meal-ai ; la clé API n'est jamais dans l'appli) ---------- */
const AI_MSG={login_required:'Connecte-toi (Plus › Mon compte) pour utiliser l’IA. Analyse locale utilisée.',user_limit:'Limite quotidienne de l’IA atteinte. Analyse locale utilisée.',global_limit:'L’IA est très sollicitée aujourd’hui. Analyse locale utilisée.'};
function aiConsent(){
  try{if(localStorage.getItem('np7_ai_consent')==='1')return true;if(localStorage.getItem('np7_ai_consent')==='0')return false}catch(e){}
  const ok=confirm('Analyse par IA générative\n\nPour comprendre ta phrase, le texte de ton repas est envoyé à notre serveur puis à Anthropic (fournisseur de l’IA). Aucun nom ni e-mail n’est transmis, et le texte n’est pas conservé par Olympien.\n\nAccepter ? Sinon, l’analyse reste 100 % locale sur ton appareil.');
  try{localStorage.setItem('np7_ai_consent',ok?'1':'0')}catch(e){}
  return ok;
}
async function aiMeal(text){
  const s=window.np7Supabase;
  if(!navigator.onLine)return{fail:'Hors ligne : analyse locale utilisée.'};
  if(!s||!s.client||!s.user){let seen=false;try{seen=sessionStorage.getItem('np7_ai_hint')==='1';sessionStorage.setItem('np7_ai_hint','1')}catch(e){}return{fail:seen?'':AI_MSG.login_required}}
  if(!aiConsent())return{fail:''};
  try{
    const r=await Promise.race([s.client.functions.invoke('np7-meal-ai',{body:{text}}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),20000))]);
    if(r.error){let code='';try{code=(await r.error.context.json()).error}catch(e){}return{fail:AI_MSG[code]||'IA indisponible : analyse locale utilisée.'}}
    const items=(r.data&&r.data.items)||[];
    return items.length?{items}:{fail:''};
  }catch(e){return{fail:'IA indisponible : analyse locale utilisée.'}}
}
window.analyze=async function(){
  const input=$('#aii'),text=input.value.trim();
  if(!text)return toast('Décris ton repas pour continuer');
  // plats de restaurants connus : base dédiée, plus précise que n'importe quelle IA
  try{if((window.np7DirectRestaurantLookup&&window.np7DirectRestaurantLookup(text).length)||(window.restaurantDBMatchesV13&&window.restaurantDBMatchesV13(text).length)){$('#mealResult').dataset.ai='';return localAnalyze()}}catch(e){}
  const btn=$('#analyzeBtn'),label=btn.textContent;btn.disabled=true;btn.textContent='Analyse en cours…';
  // 1) IA locale (gratuite, sur l'appareil)
  if(llmEnabled()&&navigator.gpu){
    try{
      const items=await llmMeal(text);
      if(items){
        const r=llmToFoods(items);
        if(r.count){
          btn.disabled=false;btn.textContent=label;$('#chat').innerHTML='';
          const res=$('#mealResult'),now=new Date(),added=foods().slice(r.before);
          Object.assign(res.dataset,{before:r.before,count:r.count,text,ai:'local',hour:now.getHours(),time:String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'),
            base:JSON.stringify(added.map(x=>x.q)),est:JSON.stringify(r.est),miss:JSON.stringify(r.miss),raw:'[]'});
          paintResult();res.scrollIntoView({behavior:'smooth',block:'nearest'});return;
        }
      }
    }catch(e){console.warn('IA locale',e)}
  }
  // 2) IA en ligne (si connecté et acceptée)
  let ai;try{ai=await aiMeal(text)}finally{btn.disabled=false;btn.textContent=label}
  if(ai.items){
    const before=foods().length;
    ai.items.forEach(i=>{const q=i.grams,r=q/100;foods().push({name:i.name,q,k:i.kcal_100g*r,pr:i.protein_100g*r,ca:i.carbs_100g*r,f:i.fat_100g*r,ai:true})});
    save();$('#chat').innerHTML='';
    const res=$('#mealResult'),now=new Date();
    Object.assign(res.dataset,{before,count:ai.items.length,text,ai:'1',hour:now.getHours(),time:String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'),
      base:JSON.stringify(ai.items.map(x=>x.grams)),est:JSON.stringify(ai.items.filter(x=>x.estimated).map(x=>x.name)),miss:'[]',raw:'[]'});
    paintResult();res.scrollIntoView({behavior:'smooth',block:'nearest'});
    return;
  }
  if(ai.fail)toast(ai.fail);
  $('#mealResult').dataset.ai='';
  return localAnalyze();
};
const localAnalyze=async function(){
  const input=$('#aii'),text=input.value.trim(),before=foods().length;
  const res=$('#mealResult');
  if(!text)return toast('Décris ton repas pour continuer');
  $('#chat').innerHTML='';
  try{if(typeof CIQUAL!=='undefined'&&!CIQUAL.length&&typeof loadCiqual==='function')await loadCiqual()}catch(e){}
  await prevAnalyze();
  const added=foods().slice(before);
  if(!added.length){res.hidden=true;return}
  $('#chat').innerHTML='';
  const now=new Date();
  Object.assign(res.dataset,{before,count:added.length,text,hour:now.getHours(),time:String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'),
    base:JSON.stringify(added.map(x=>x.q)),est:JSON.stringify(window.__np7Est||[]),miss:JSON.stringify(window.__np7Unmatched||[]),raw:JSON.stringify(window.__np7Raw||[])});
  paintResult();res.scrollIntoView({behavior:'smooth',block:'nearest'});
};
$('#analyzeBtn').onclick=()=>window.analyze();
$('#mealResult').addEventListener('click',e=>{
  const r=$('#mealResult');
  if(e.target.closest('#editMeal')){const b=+r.dataset.before,c=+r.dataset.count;foods().splice(b,c);save();$('#aii').value=r.dataset.text||'';r.hidden=true;$('#aii').focus();toast('Ajout annulé : corrige ton texte');return}
  const rm=e.target.closest('[data-rm]');
  if(rm){const i=+rm.dataset.rm,b=+r.dataset.before;foods().splice(b+i,1);const base=JSON.parse(r.dataset.base);base.splice(i,1);r.dataset.base=JSON.stringify(base);r.dataset.count=+r.dataset.count-1;save();paintResult();return}
  const sz=e.target.closest('.sizes button');
  if(sz){const i=+sz.parentElement.dataset.i,base=JSON.parse(r.dataset.base)[i];setQty(i,base*(+sz.dataset.f))}
});
$('#mealResult').addEventListener('change',e=>{const inp=e.target.closest('.gedit input');if(inp)setQty(+inp.dataset.i,inp.value)});
$('#aii').addEventListener('input',()=>{$('#mealResult').hidden=true});


/* ---------- repères de la main (adaptés au profil) ---------- */
const SK='fill="#F2CBA7" stroke="#B7845C" stroke-width="1.2"';
const HAND_CARDS=[
 {k:'palm',t:'Paume',s:'Viande ou poisson cuit',svg:`<g ${SK}><rect x="41" y="78" width="11" height="40" rx="5.5"/><rect x="54" y="70" width="11" height="48" rx="5.5"/><rect x="67" y="74" width="11" height="44" rx="5.5"/><rect x="80" y="84" width="11" height="34" rx="5.5"/><rect x="22" y="118" width="13" height="38" rx="6.5" transform="rotate(-35 28 137)"/><rect x="40" y="112" width="60" height="58" rx="10"/></g><rect x="36" y="108" width="68" height="66" rx="12" fill="none" stroke="#0F6E56" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M176 142C176 118 206 106 236 114C262 121 266 150 248 164C228 180 182 174 176 142Z" fill="#D8956B" stroke="#9C5B38" stroke-width="1.2"/><g stroke="#8A4B2B" stroke-width="1.5" stroke-linecap="round"><line x1="200" y1="124" x2="212" y2="146"/><line x1="216" y1="120" x2="228" y2="144"/><line x1="232" y1="124" x2="242" y2="142"/></g>`},
 {k:'fist',t:'Poing fermé',s:'Riz ou pâtes cuits',svg:`<g ${SK}><rect x="38" y="118" width="64" height="56" rx="16"/><rect x="46" y="150" width="44" height="15" rx="7.5"/></g><g stroke="#B7845C" stroke-width="1.2" stroke-linecap="round"><line x1="54" y1="126" x2="54" y2="146"/><line x1="70" y1="126" x2="70" y2="146"/><line x1="86" y1="126" x2="86" y2="146"/></g><path d="M172 140H262A45 40 0 0 1 172 140Z" fill="#DDE4EE" stroke="#7B8DA6" stroke-width="1.2"/><path d="M178 140C186 112 248 112 256 140Z" fill="#FBFBF6" stroke="#CFCFC4" stroke-width="1.2"/><g fill="#FFFFFF" stroke="#D6D6CC"><ellipse cx="200" cy="130" rx="4" ry="2"/><ellipse cx="215" cy="123" rx="4" ry="2"/><ellipse cx="231" cy="127" rx="4" ry="2"/><ellipse cx="222" cy="135" rx="4" ry="2"/><ellipse cx="241" cy="134" rx="4" ry="2"/></g>`},
 {k:'cup',t:'Main en coupe',s:'Noix ou céréales',svg:`<path d="M30 134C30 178 60 190 80 190C104 190 126 176 126 134Z" ${SK}/><g fill="#C48A4E" stroke="#8A5A2B"><ellipse cx="52" cy="132" rx="8" ry="5"/><ellipse cx="70" cy="124" rx="8" ry="5"/><ellipse cx="89" cy="127" rx="8" ry="5"/><ellipse cx="106" cy="133" rx="8" ry="5"/><ellipse cx="62" cy="140" rx="8" ry="5"/><ellipse cx="82" cy="138" rx="8" ry="5"/><ellipse cx="98" cy="142" rx="8" ry="5"/></g><path d="M30 134C30 178 60 190 80 190C104 190 126 176 126 134" fill="none" stroke="#B7845C" stroke-width="1.2"/><g fill="#C48A4E" stroke="#8A5A2B"><ellipse cx="190" cy="168" rx="8" ry="5"/><ellipse cx="206" cy="169" rx="8" ry="5"/><ellipse cx="222" cy="168" rx="8" ry="5"/><ellipse cx="238" cy="169" rx="8" ry="5"/><ellipse cx="254" cy="168" rx="8" ry="5"/><ellipse cx="198" cy="156" rx="8" ry="5"/><ellipse cx="214" cy="157" rx="8" ry="5"/><ellipse cx="230" cy="156" rx="8" ry="5"/><ellipse cx="246" cy="157" rx="8" ry="5"/><ellipse cx="206" cy="144" rx="8" ry="5"/><ellipse cx="222" cy="145" rx="8" ry="5"/><ellipse cx="238" cy="144" rx="8" ry="5"/></g>`},
 {k:'thumb',t:'Pouce',s:'Huile ou beurre',svg:`<g ${SK}><rect x="40" y="150" width="72" height="34" rx="12"/><rect x="58" y="88" width="36" height="86" rx="18"/></g><rect x="64" y="92" width="24" height="22" rx="8" fill="#F8E6D6" stroke="#B7845C"/><g stroke="#B7845C" stroke-width="1.2" stroke-linecap="round"><line x1="64" y1="138" x2="88" y2="138"/><line x1="66" y1="146" x2="86" y2="146"/></g><rect x="54" y="84" width="44" height="54" rx="14" fill="none" stroke="#0F6E56" stroke-width="1.5" stroke-dasharray="4 3"/><polygon points="166,132 180,122 230,122 216,132" fill="#FBEDA9" stroke="#C9A93A"/><polygon points="216,132 230,122 230,152 216,162" fill="#EBCB55" stroke="#C9A93A"/><rect x="166" y="132" width="50" height="30" rx="3" fill="#F7E08A" stroke="#C9A93A"/><path d="M254 136C254 136 242 152 242 160A12 12 0 0 0 266 160C266 152 254 136 254 136Z" fill="#E8B930" stroke="#B8891A"/>`}
];
function paintHandGuide(){
  const box=$('#handGuide');if(!box||typeof np7Hand!=='function')return;
  const H=np7Hand(),p=S.p||{},r5=v=>Math.round(v/5)*5;
  $('#handIntro').innerHTML=`Pour ton profil (<b>${p.h||170} cm</b>, ${p.sex==='female'?'femme':'homme'}), tes repères sont ${H.factor>1.03?'plus grands':H.factor<.97?'plus petits':'proches'} que ceux d’une personne de 170 cm (×${H.factor.toFixed(2).replace('.',',')}). Pour les affiner, pèse une fois ta vraie portion et saisis-la ci-dessous.`;
  const val={palm:`≈ ${r5(H.palm*.9)}–${r5(H.palm*1.1)} g`,fist:`≈ ${r5(H.fist*.9)}–${r5(H.fist*1.1)} g`,cup:`≈ ${H.cup} g`,thumb:`≈ ${Math.round(H.thumb*.85)}–${Math.round(H.thumb*1.15)} g`};
  box.innerHTML=HAND_CARDS.map(c=>`<div class="hcard"><svg class="draw" viewBox="18 64 262 130" role="img" aria-label="${c.t} : ${c.s}">${c.svg}</svg><b>${c.t}</b><span class="small">${c.s}</span><span class="val">${H[c.k+'Cal']?H[c.k]+' g (ma mesure)':val[c.k]}</span><div class="cal"><input type="number" min="1" inputmode="numeric" placeholder="Pesé : g" data-hand="${c.k}" aria-label="Poids réel de ma portion : ${c.t}"><button type="button" data-hsave="${c.k}">OK</button></div>${H[c.k+'Cal']?`<button class="reset" type="button" data-hreset="${c.k}">Revenir à l’estimation</button>`:''}</div>`).join('');
}
function handCal(){try{return JSON.parse(localStorage.getItem('np7_hand_v1')||'{}')}catch(e){return{}}}
$('#handGuide').addEventListener('click',e=>{
  const s=e.target.closest('[data-hsave]'),r=e.target.closest('[data-hreset]');
  if(s){const k=s.dataset.hsave,inp=$('#handGuide [data-hand="'+k+'"]'),v=+inp.value;if(!(v>0))return toast('Saisis le poids en grammes');const c=handCal();c[k]=v;try{localStorage.setItem('np7_hand_v1',JSON.stringify(c))}catch(err){}paintHandGuide();toast('Repère enregistré')}
  if(r){const c=handCal();delete c[r.dataset.hreset];try{localStorage.setItem('np7_hand_v1',JSON.stringify(c))}catch(err){}paintHandGuide()}
});

/* ---------- recette maison : calcule une portion à partir des ingrédients ---------- */
let recipeDraft=null;
const rKey=n=>np7Prep(n);
function paintRecipes(){
  const list=Object.entries(S.custom||{}).filter(([k,v])=>v&&v.recipe);
  $('#recipeList').innerHTML=list.length?'<div class="label" style="margin:14px 0 4px">Mes recettes enregistrées</div>'+list.map(([k,v])=>`<div class="food"><div class="thumb" aria-hidden="true">🍲</div><div><b>${esc(v.name)}</b><div class="meta">1 portion ≈ ${Math.round(v.u)} g · ${Math.round(v.k*v.u/100)} kcal</div></div><button class="icon" type="button" data-rdel="${esc2(k)}" aria-label="Supprimer la recette ${esc2(v.name)}">✕</button></div>`).join(''):'';
}
$('#recipeCalc').onclick=async()=>{
  const name=$('#rName').value.trim(),txt=$('#rIng').value.trim(),portions=Math.max(1,+$('#rPortions').value||1),cooked=+$('#rCooked').value||0,out=$('#recipeOut');
  if(!name||!txt){out.innerHTML='<div class="note"><svg class="i"><use href="#i-info"/></svg><div>Donne un nom et la liste des ingrédients.</div></div>';return}
  try{if(typeof CIQUAL!=='undefined'&&!CIQUAL.length&&typeof loadCiqual==='function')await loadCiqual()}catch(e){}
  const items=window.parse(txt),est=window.__np7Est||[],miss=window.__np7Unmatched||[],raw=window.__np7Raw||[];
  if(!items.length){out.innerHTML='<div class="note"><svg class="i"><use href="#i-info"/></svg><div>Aucun ingrédient reconnu. Écris par exemple : « 300 g de pâtes crues, 200 g de steak haché cru, 400 g de sauce tomate ».</div></div>';recipeDraft=null;return}
  const T=items.reduce((a,x)=>({k:a.k+x.v[1]*x.q/100,pr:a.pr+x.v[2]*x.q/100,ca:a.ca+x.v[3]*x.q/100,f:a.f+x.v[4]*x.q/100,w:a.w+x.q}),{k:0,pr:0,ca:0,f:0,w:0});
  const total=cooked>0?cooked:T.w,pw=total/portions;
  recipeDraft={name,k100:T.k/total*100,pr100:T.pr/total*100,ca100:T.ca/total*100,f100:T.f/total*100,u:pw,portions,T,total};
  out.innerHTML=`<div class="card flat" style="margin-top:12px;background:var(--surface-2)"><div class="label">1 portion sur ${portions} (≈ ${Math.round(pw)} g)</div><div class="kc" style="font-size:30px">${fmt(T.k/portions)} <span class="small">kcal</span></div>
    <div class="small">P ${fmt(T.pr/portions)} g · G ${fmt(T.ca/portions)} g · L ${fmt(T.f/portions)} g</div>
    ${raw.length?`<p class="small" style="margin:8px 0 0">Converti de cru en cuit : ${esc2(raw.join(', '))}.</p>`:''}
    ${est.length?`<p class="small" style="margin:8px 0 0">Poids estimé (cuillère, pièce ou portion standard) pour : <b>${esc2(est.join(', '))}</b>. Indique les grammes pour un calcul plus exact.</p>`:''}
    ${miss.length?`<p class="small" style="margin:8px 0 0;color:var(--danger)">Non reconnu : ${esc2(miss.join(', '))}.</p>`:''}
    ${cooked>0?'':'<p class="small" style="margin:8px 0 0">Astuce : pèse le plat cuit et indique-le pour un poids de portion plus juste.</p>'}
    <div class="row wrap" style="margin-top:12px"><button class="btn yellow" type="button" id="recipeSave">Enregistrer la recette</button><button class="btn" type="button" id="recipeAdd">Ajouter 1 portion maintenant</button></div></div>`;
};
$('#recipeOut').addEventListener('click',e=>{
  if(!recipeDraft)return;const d=recipeDraft;
  if(e.target.closest('#recipeSave')){S.custom[rKey(d.name)]={name:d.name,k:d.k100,pr:d.pr100,ca:d.ca100,f:d.f100,u:d.u,recipe:true};save();paintRecipes();toast('Recette enregistrée. Dis « 1 portion de '+d.name+' » pour l’ajouter.')}
  if(e.target.closest('#recipeAdd')){const p=d.T;foods().push({name:d.name+' (1 portion)',q:d.u,k:p.k/d.portions,pr:p.pr/d.portions,ca:p.ca/d.portions,f:p.f/d.portions});save();toast('Portion ajoutée à ta journée')}
});
$('#recipeList').addEventListener('click',e=>{const b=e.target.closest('[data-rdel]');if(!b)return;if(confirm('Supprimer cette recette ?')){delete S.custom[b.dataset.rdel];save();paintRecipes()}});

/* photo (aperçu seulement : l'analyse d'image arrive avec Premium) */
function preview(f){if(!f)return;const u=URL.createObjectURL(f);$('#photoDrop').innerHTML=`<img alt="Aperçu du repas" src="${u}"><p class="small" style="margin:8px 0 0">Analyse de la photo : bientôt disponible avec Premium. Décris le repas en texte pour l’ajouter dès maintenant.</p>`}
$('#photoFile').onchange=e=>preview(e.target.files[0]);$('#photoCam').onchange=e=>preview(e.target.files[0]);

/* ---------- voix ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null,vTarget='meal',vDone=false,vLast='';
function openVoice(target){
  vTarget=target||'meal';
  if(!SR){toast('La dictée n’est pas disponible sur ce navigateur (essaie Chrome ou Safari). Écris ton message à la place.');return}
  $('#voiceHint').innerHTML=vTarget==='sport'?'Dites par exemple :<br><b style="color:#fff">« j’ai couru quarante minutes »</b>':'Dites par exemple :<br><b style="color:#fff">« deux œufs, cent cinquante grammes de riz et du poulet »</b>';
  $('#voice').hidden=false;$('#voiceText').textContent='';startRec();
}
function finishVoice(t){
  if(vDone)return;vDone=true;t=(t||'').trim();closeVoice();if(!t)return;
  if(vTarget==='sport'){const a=$('#sportAi');a.value=t;if(typeof analyzeSportAI==='function')analyzeSportAI()}
  else{const a=$('#aii');a.value=a.value.trim()?a.value.trim()+' et '+t:t;go('meals');setMode('text');window.analyze()}
}
function startRec(){
  try{vDone=false;vLast='';rec=new SR();rec.lang='fr-FR';rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1;
    $('#voice').classList.add('live');$('#voiceTitle').textContent='Écoute en cours…';
    rec.onresult=e=>{let t='',fin=false;for(const r of e.results){t+=r[0].transcript;if(r.isFinal)fin=true}vLast=t;$('#voiceText').textContent=t;if(fin)finishVoice(t)};
    rec.onerror=ev=>{$('#voice').classList.remove('live');const m={'not-allowed':'Micro refusé : autorise-le dans le navigateur','service-not-allowed':'Micro refusé : autorise-le dans le navigateur','no-speech':'Je n’ai rien entendu, réessaie','network':'Connexion requise pour la dictée','audio-capture':'Aucun micro détecté'};$('#voiceTitle').textContent=m[ev.error]||'Je n’ai pas compris, réessaie'};
    rec.onend=()=>{$('#voice').classList.remove('live');if(!vDone&&vLast)finishVoice(vLast)};
    rec.start();
  }catch(e){toast('Impossible de démarrer la dictée')}
}
function closeVoice(){try{rec&&rec.stop()}catch(e){}$('#voice').classList.remove('live');$('#voice').hidden=true}
$('#voiceClose').onclick=()=>{vDone=true;closeVoice()};$('#micInline').onclick=()=>openVoice('meal');$('#micSport').onclick=()=>openVoice('sport');
$('#voiceMic').onclick=()=>{$('#voice').classList.contains('live')?(()=>{try{rec.stop()}catch(e){}})():startRec()};

/* ---------- Sport ---------- */
const SP=window.NP7_SPORTS||[];
const ICONS={muscu:'dumb',running:'run',cycling:'bike',swimming:'swim',football:'ball',basketball:'hoop',walking:'walk'};
const FEATURED=['muscu','running','cycling','swimming','football','basketball','walking'];
$('#st').innerHTML=SP.map(s=>`<option value="${s.key}">${s.name}</option>`).join('');
let showAll=false;
function spLabel(k){const s=SP.find(x=>x.key===k);return s?s.name:k}
function paintActs(){
  const st=$('#st'),cur=st.value,q=window.np7Prep?np7Prep($('#actSearch').value):'';
  const grid=$('#acts'),list=$('#allActs');
  grid.innerHTML=FEATURED.map(k=>`<button type="button" class="act${k===cur?' on':''}" data-k="${k}" aria-pressed="${k===cur}"><span class="c"><svg class="i"><use href="#i-${ICONS[k]}"/></svg></span>${spLabel(k).split(' ')[0]}</button>`).join('')+`<button type="button" class="act${showAll?' on':''}" data-k="__other"><span class="c"><svg class="i"><use href="#i-dots"/></svg></span>Autre</button>`;
  grid.hidden=!!q;
  const items=SP.filter(s=>!q||np7Prep(s.name).includes(q)||s.aliases.some(a=>a.includes(q))).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  list.hidden=!(q||showAll);
  list.innerHTML=items.length?items.map(s=>`<button type="button" class="chip${s.key===cur?' on':''}" data-k="${s.key}">${s.name}</button>`).join(''):'<p class="small" style="margin:0">Aucune activité trouvée. Utilise l’onglet « Manuel » pour saisir toi-même les calories.</p>';
  $('#selSport').innerHTML='Activité choisie : <b>'+spLabel(cur)+'</b>';
}
function pickSport(k){$('#st').value=k;showAll=false;$('#actSearch').value='';paintActs();estimate()}
$('#acts').addEventListener('click',e=>{const b=e.target.closest('.act');if(!b)return;const k=b.dataset.k;if(k==='__other'){showAll=!showAll;paintActs();return}pickSport(k)});
$('#allActs').addEventListener('click',e=>{const b=e.target.closest('.chip');if(b)pickSport(b.dataset.k)});
$('#actSearch').addEventListener('input',paintActs);
function estimate(){const met=(MET[$('#st').value]||5)*(+$('#si').value||1),min=+$('#sm').value||0;$('#metEst').textContent='≈ '+fmt(met*3.5*S.p.w/200*min)+' kcal brûlées'}
$('#si').addEventListener('change',estimate);$('#sm').addEventListener('input',estimate);
$('#smMinus').onclick=()=>{$('#sm').value=Math.max(5,(+$('#sm').value||0)-5);estimate()};
$('#smPlus').onclick=()=>{$('#sm').value=(+$('#sm').value||0)+5;estimate()};
function sportTab(m){$$('#sportSeg button').forEach(b=>b.classList.toggle('on',b.dataset.sp===m));$('#sportPick').hidden=m!=='pick';$('#sportManual').hidden=m!=='manual'}
$('#sportSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(b)sportTab(b.dataset.sp)});
$('#toManual').addEventListener('click',e=>{e.preventDefault();sportTab('manual')});
$('#mAdd').onclick=()=>{const name=$('#mName').value.trim()||'Séance',min=+$('#mMin').value||0,k=+$('#mKcal').value||0;if(k<=0)return toast('Indique les calories brûlées');S.wo.unshift({date:today(),type:'manual',name,min,k:Math.round(k),source:'manuel'});save();$('#mName').value=$('#mMin').value=$('#mKcal').value='';toast('Séance ajoutée')};
const prevWorkout=window.workout;window.workout=function(){const n=S.wo.length;prevWorkout();if(S.wo.length>n)go('home')};

/* ---------- Paramètres ---------- */
$('#themeOpts').addEventListener('click',e=>{const b=e.target.closest('.opt');if(!b)return;settings.theme=b.dataset.theme;try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings))}catch(err){}applyTheme()});
function paintOffline(){
  const on=!!(navigator.serviceWorker&&navigator.serviceWorker.controller);
  $('#offTitle').textContent=on?'Mode hors ligne activé':'Hors ligne : en cours d’activation';
  $('#np7CiqualCacheStatus').textContent=on?'L’application et la base Ciqual fonctionnent sans connexion.':'Recharge l’application une fois en ligne pour activer le mode hors ligne.';
}
$('#exportBtn').onclick=()=>{
  const data={app:'NP7',version:2,exported:new Date().toISOString(),state:S,water:wread(),profile:profile()};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));a.download='np7-sauvegarde-'+today()+'.json';a.click();
};
$('#importFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{const d=JSON.parse(await f.text());if(d.app!=='NP7'||!d.state||!d.state.p)throw 0;
    if(!confirm('Remplacer les données actuelles par cette sauvegarde ?'))return;
    localStorage.setItem('NP7V4',JSON.stringify(d.state));if(d.water)localStorage.setItem(WKEY,JSON.stringify(d.water));if(d.profile)localStorage.setItem(PKEY,JSON.stringify(d.profile));location.reload();
  }catch(err){toast('Fichier de sauvegarde non reconnu')}
};

/* ---------- première ouverture : accueil puis proposition de connexion ---------- */
const WKEY2='np7_welcomed';
const signedIn=()=>/Connecté/.test(($('#np7AccountEmail')||{}).textContent||'');
function closeWelcome(){try{localStorage.setItem(WKEY2,'1')}catch(e){}$('#welcome').hidden=true}
if(!localStorage.getItem(WKEY2)){$('#welcome').hidden=false}
$('#startBtn').onclick=()=>{
  const n=$('#welcomeName').value.trim();
  if(n){const p=profile();p.firstName=n;try{localStorage.setItem(PKEY,JSON.stringify(p))}catch(e){}$('#np7Greeting').textContent='Bonjour '+n;paintName()}
  if(signedIn()){closeWelcome();return}
  $('#obIntro').hidden=true;$('#obLogin').hidden=false;setTimeout(()=>$('#obEmail').focus(),50);
};
function obSend(fn){
  const e=$('#obEmail').value.trim(),p=$('#obPass').value;
  $('#accountEmail').value=e;$('#accountPassword').value=p;
  $('#obStatus').textContent='Un instant…';
  Promise.resolve(window[fn]&&window[fn]()).then(()=>{$('#obStatus').textContent=($('#accountStatus').textContent||'').trim();if(signedIn()){toast('Connecté. Tes données seront sauvegardées.');closeWelcome()}});
}
$('#obSignUp').onclick=()=>obSend('np7SignUp');$('#obSignIn').onclick=()=>obSend('np7SignIn');
$('#obSkip').onclick=e=>{e.preventDefault();closeWelcome();toast('Tu pourras te connecter plus tard : Plus › Mon profil › Compte')};
new MutationObserver(()=>{if(!$('#welcome').hidden&&!$('#obLogin').hidden&&signedIn())closeWelcome()}).observe($('#np7AccountEmail'),{childList:true,characterData:true,subtree:true});

/* ---------- liaison avec render() existant ---------- */
const prevRender=window.render;
window.render=function(){prevRender();paintHome();paintReference();paintHandGuide()};
window.addEventListener('np7:ready',()=>{});
paintHome();paintWater();paintName();paintActs();estimate();paintReference();paintRecipes();paintHandGuide();
window.render();
setTimeout(paintName,600);

/* ---------- liens profonds du manifeste (#meals, #sport, #scanner) ---------- */
function hash(){const h=location.hash.slice(1);if(!h)return;
  if(h==='scanner'){go('meals');setTimeout(()=>openBarcodeScanner(),200)}else if(document.getElementById(h))go(h)}
hash();window.addEventListener('hashchange',hash);

/* ---------- PWA ---------- */
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').then(()=>paintOffline()).catch(()=>{}));navigator.serviceWorker.addEventListener('controllerchange',paintOffline)}
})();
