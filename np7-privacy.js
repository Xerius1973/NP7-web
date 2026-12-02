/* Olympien — sécurité et confidentialité : échappement HTML, consentement, export / import / effacement des données. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const CONSENT_V='2026-11';

/* ---------- échappement renforcé (remplace les versions d'origine) ---------- */
window.esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))};
// valeur placée dans une chaîne JavaScript d'un attribut onclick="…('…')"
window.escAttr=function(v){return String(v==null?'':v).replace(/[^\w.\-]/g,c=>{const n=c.charCodeAt(0);return n<256?'\\x'+n.toString(16).padStart(2,'0'):'\\u'+n.toString(16).padStart(4,'0')})};

/* ---------- validation d'une sauvegarde importée ---------- */
const num=(x,d=0)=>{x=+x;return isFinite(x)?x:d};
const str=s=>String(s==null?'':s).replace(/[<>]/g,'').slice(0,200);
const dateOk=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s));
function sanitizeState(o){
  if(!o||typeof o!=='object'||!o.p||typeof o.p!=='object')return null;
  const p=o.p;
  const out={p:{w:num(p.w,75),h:num(p.h,175),a:num(p.a,22),sex:p.sex==='female'?'female':'male',act:num(p.act,1.55),goal:['cut','maintain','bulk'].includes(p.goal)?p.goal:'maintain',k:num(p.k,2400),pr:num(p.pr,160),ca:num(p.ca,275),f:num(p.f,80)},d:{},wo:[],wh:[],custom:{}};
  Object.entries(o.d&&typeof o.d==='object'?o.d:{}).forEach(([dk,arr])=>{
    if(!dateOk(dk)||!Array.isArray(arr))return;
    out.d[dk]=arr.slice(0,500).map(x=>x||{}).map(x=>({name:str(x.name),q:num(x.q),k:num(x.k),pr:num(x.pr),ca:num(x.ca),f:num(x.f)}));
  });
  (Array.isArray(o.wo)?o.wo:[]).slice(0,5000).forEach(x=>{if(!x||typeof x!=='object'||!dateOk(x.date))return;const w={date:x.date,type:str(x.type),min:num(x.min),k:num(x.k)};if(x.name)w.name=str(x.name);if(x.source)w.source=str(x.source);if(x.intensity!=null)w.intensity=num(x.intensity);out.wo.push(w)});
  (Array.isArray(o.wh)?o.wh:[]).slice(0,5000).forEach(x=>{if(x&&dateOk(x.date)&&isFinite(+x.w))out.wh.push({date:x.date,w:+x.w})});
  Object.entries(o.custom&&typeof o.custom==='object'?o.custom:{}).slice(0,500).forEach(([k,v])=>{
    if(!v||typeof v!=='object')return;
    const c={name:str(v.name),k:num(v.k),pr:num(v.pr),ca:num(v.ca),f:num(v.f)};
    if(v.u)c.u=num(v.u);if(v.recipe)c.recipe=true;
    out.custom[str(k)]=c;
  });
  return out;
}
window.np7SanitizeState=sanitizeState;

/* ---------- consentement (données de santé enregistrées en ligne) ---------- */
const consentGiven=()=>{try{return localStorage.getItem('np7_consent_v1')===CONSENT_V}catch(e){return false}};
function paintConsent(){$$('.consentbox').forEach(el=>{el.hidden=consentGiven()})}
function activeBox(){const w=$('#welcome');return(w&&!w.hidden&&!$('#obLogin').hidden)?$('#obConsent'):$('#acConsent')}
async function recordConsent(){
  try{localStorage.setItem('np7_consent_v1',CONSENT_V)}catch(e){}
  paintConsent();
  const s=window.np7Supabase;if(!s||!s.client||!s.user)return;
  try{await s.client.from('np7_consents').upsert({user_id:s.user.id,version:CONSENT_V},{onConflict:'user_id,version',ignoreDuplicates:true})}catch(e){}
}
['np7SignUp','np7SignIn'].forEach(name=>{
  const orig=window[name];if(typeof orig!=='function')return;
  window[name]=async function(){
    const cb=activeBox();
    if(!consentGiven()&&!(cb&&cb.checked)){
      const msg='Pour continuer, coche la case : tu acceptes l’enregistrement en ligne de tes données de santé.';
      const st=$('#accountStatus');if(st)st.textContent=msg;
      const ob=$('#obStatus');if(ob)ob.textContent=msg;
      return;
    }
    await orig.apply(this,arguments);
    if(window.np7Supabase&&window.np7Supabase.user)recordConsent();
  };
});
paintConsent();

/* ---------- export, import, effacement ---------- */
const WKEY='np7_water_tracker_v1',PKEY='NP7_ACCOUNT_PROFILE';
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const toast2=m=>{if(typeof toast==='function')toast(m)};
function download(obj,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,1)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('#exportBtn').onclick=async()=>{
  const data={app:'NP7',version:2,exported:new Date().toISOString(),state:S,water:read(WKEY)||{},profile:read(PKEY)||{},hand:read('np7_hand_v1')||{}};
  const s=window.np7Supabase;
  if(s&&s.user&&s.client){
    try{const r=await s.client.functions.invoke('np7-account',{body:{action:'export'}});if(!r.error&&r.data)data.server=r.data;else data.serverNote='Export en ligne indisponible.'}catch(e){data.serverNote='Export en ligne indisponible.'}
  }
  download(data,'np7-mes-donnees-'+new Date().toISOString().slice(0,10)+'.json');
};
$('#importFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if(f.size>2*1024*1024)return toast2('Fichier trop volumineux (2 Mo maximum)');
  try{
    const d=JSON.parse(await f.text());
    if(d.app!=='NP7')throw 0;
    const st=sanitizeState(d.state);if(!st)throw 0;
    if(!confirm('Remplacer les données actuelles par cette sauvegarde ?'))return;
    localStorage.setItem('NP7V4',JSON.stringify(st));
    if(d.water&&typeof d.water==='object'){const w={};Object.entries(d.water).forEach(([k,v])=>{if(dateOk(k)&&v&&typeof v==='object')w[k]={taken:Math.max(0,num(v.taken)),goal:num(v.goal,2500)||2500,history:(Array.isArray(v.history)?v.history:[]).slice(0,200).map(x=>num(x))}});localStorage.setItem(WKEY,JSON.stringify(w))}
    if(d.profile&&typeof d.profile==='object')localStorage.setItem(PKEY,JSON.stringify({firstName:str(d.profile.firstName).slice(0,40)}));
    location.reload();
  }catch(err){toast2('Fichier de sauvegarde non reconnu')}
};
function wipeLocal(){
  Object.keys(localStorage).filter(k=>/^(np7|sb-)/i.test(k)).forEach(k=>localStorage.removeItem(k));
  try{sessionStorage.clear()}catch(e){}
}
$('#wipeBtn').onclick=()=>{
  if(!confirm('Effacer toutes les données Olympien de cet appareil (repas, sport, poids, préférences) ? Cette action est définitive. Tes données en ligne ne sont pas concernées.'))return;
  wipeLocal();location.reload();
};
$('#deleteAccBtn').onclick=async()=>{
  const s=window.np7Supabase;
  if(!s||!s.user||!s.client)return toast2('Connecte-toi pour supprimer ton compte');
  const typed=prompt('Cette action supprime définitivement ton compte et tes données en ligne.\n\nPour confirmer, tape SUPPRIMER :');
  if(typed!=='SUPPRIMER')return;
  const st=$('#deleteStatus');st.textContent='Suppression en cours…';
  try{
    const r=await s.client.functions.invoke('np7-account',{body:{action:'delete',confirm:'SUPPRIMER'}});
    if(r.error||!r.data||!r.data.deleted)throw new Error('fail');
    try{await s.client.auth.signOut()}catch(e){}
    wipeLocal();location.reload();
  }catch(err){st.textContent='La suppression en ligne n’a pas pu aboutir. Réessaie plus tard ou écris-nous : l’adresse de contact figure dans la politique de confidentialité.'}
};
const who=$('#np7AccountEmail');
function paintDelete(){const on=!!(window.np7Supabase&&window.np7Supabase.user);$('#deleteBlock').hidden=!on}
if(who)new MutationObserver(paintDelete).observe(who,{childList:true,characterData:true,subtree:true});
paintDelete();
})();
