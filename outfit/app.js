// Outfit duel. Stránka je len obal: outfity, fotky aj hlasy dáva server outfit-api, a to len tomu, kto má prístup.
(()=>{
const API='https://svcukiznfrfmwahyvavf.supabase.co/functions/v1/outfit-api';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const HEX={biela:'#fff','krémová':'#f1e7d0','béžová':'#d5c3a1','hnedá':'#7a4e2d','čierna':'#1d1d1f','sivá':'#9a9c9f','modrá':'#7fb0dc','tmavomodrá':'#22304f','zelená':'#4b7350','červená':'#8b2036','ružová':'#f09ab4','žltá':'#f2c94c','fialová':'#a78bca'},FARBY=Object.keys(HEX);
const TEP=['25+ °C','15–25 °C','5–15 °C','Do 5 °C'],PRI=['voľný čas','šport','turistika','večer','pláž','dovolenka','práca','rande','svadba'];
const NA={'voľný čas':'na voľný čas','večer':'na večer von','šport':'na šport','turistika':'na turistiku','pláž':'na pláž','dovolenka':'na dovolenku','práca':'do práce','rande':'na rande','svadba':'na svadbu'};
const KOLO=10,MIX=5,MALO=15;   // duelov v kole; každý piaty je zmiešaný; pod 15 duelov je málo hlasov
const plural=(n,a,b,c)=>n+' '+(n===1?a:n>1&&n<5?b:c),cap=s=>s[0].toUpperCase()+s.slice(1);
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('outfit-'+k))??d}catch{return d}},set(k,v){try{v==null?localStorage.removeItem('outfit-'+k):localStorage.setItem('outfit-'+k,JSON.stringify(v))}catch{}}};
let tt;const toast=t=>{$('toast').textContent=t;clearTimeout(tt);tt=setTimeout(()=>$('toast').textContent='',6000)};

/* ---------- prístup a server ---------- */
const linkKey=location.hash.match(/^#k=([a-f0-9]{40})$/)?.[1];
if(linkKey){ls.set('kluc',linkKey);history.replaceState(null,'',location.pathname)}   // kľúč nesmie ostať v adrese
const session=()=>{try{return JSON.parse(localStorage.getItem('mlive_me'))?.session}catch{}};
async function api(action,body={}){
 const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,action,session:session(),...(body.key?{}:{key:ls.get('kluc',undefined)})})});
 const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.error||'Server neodpovedá.'),{status:r.status});return d}
let me,O=[],byId={},P=[],PK={},mine={z:new Set(),m:new Set()},elo={},aiStat={};
const loaded=Date.now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-loaded>10*36e5)location.reload()});   // odkazy na fotky platia 12 hodín
let duels={};   // počet duelov každého outfitu od všetkých hlasujúcich
const count=(p,x)=>p.ids.forEach(i=>duels[i]=(duels[i]||0)+x);
function setElo(d){elo={};d.elo.forEach(e=>elo[e.item+e.who+e.scope]={r:+e.rating,n:e.n,w:e.w});duels={...d.duels};aiStat=Object.fromEntries(d.ai.map(x=>[x.who,x]))}
async function load(){
 $('gate').hidden=false;$('gmsg').textContent='Načítavam…';$('gbtn').hidden=true;
 try{const d=await api('state');me=d.me;
  // tie isté odkazy na fotky použijeme znova, aby ich prehliadač nesťahoval pri každej návšteve
  const c=ls.get('foto',null),old=c&&Date.now()-c.t<36e5?c.u:{},u={};d.items.forEach(o=>{for(const f of['img','photo'])if(o[f]){const k=o.id+f;o[f]=u[k]=old[k]||o[f]}});ls.set('foto',{t:Object.keys(old).length?c.t:Date.now(),u});
  O=d.items;byId=Object.fromEntries(O.map(o=>[o.id,o]));setElo(d);
  P=[];const A=O.filter(o=>o.img);A.forEach((a,i)=>A.slice(i+1).forEach(b=>{if(a.sex!==b.sex)return;const ids=[a.id,b.id].sort(),same=a.p===b.p&&a.t===b.t;
   P.push({key:ids.join('~'),ids,sex:a.sex,g:same?a.p+'|'+a.t:null,tip:same&&a.r!=null&&b.r!=null&&a.r!==b.r?(a.r<b.r?a.id:b.id):null})}));
  PK=Object.fromEntries(P.map(p=>[p.key,p]));
  mine={z:new Set(),m:new Set()};d.votes.forEach(v=>mine[v.who].add(v.a+'~'+v.b));
  $('gate').hidden=true;$('web').hidden=false;$('t-moje').hidden=!me.admin;fillDuel();next();route()}
 catch(e){$('gbtn').hidden=false;
  $('gmsg').textContent=e.status!==401?'Aplikácia sa nenačítala. Skontroluj internet a skús to znova.':ls.get('kluc',null)?'Tento odkaz už neplatí. Vypýtaj si od Martina nový.':'Táto aplikácia zatiaľ nie je verejná. Dostane sa sem len Martin a ten, komu poslal odkaz.'}}
$('retry').addEventListener('click',load);
// Hlasy idú na server po jednom v poradí, takže Vrátiť hlas nikdy nepredbehne samotný hlas.
let queue=Promise.resolve(),waiting=0;
function send(action,p,w,res){waiting++;
 const go=()=>api(action,{who:w,a:p.ids[0],b:p.ids[1],res});
 queue=queue.then(()=>go().catch(e=>{if(e.status&&e.status<500)throw e;return new Promise(r=>setTimeout(r,1500)).then(go)}))
  .catch(()=>{count(p,action==='vote'?-1:1);action==='vote'?mine[w].delete(p.key):mine[w].add(p.key);toast(action==='vote'?'Posledný hlas sa neuložil. Skontroluj internet.':'Hlas sa nepodarilo vrátiť. Skontroluj internet.')}).finally(()=>waiting--)}
addEventListener('beforeunload',e=>{if(waiting)e.preventDefault()});

/* ---------- duel ---------- */
let who=ls.get('kto',null),dset='a',dgrp='',cur=null,prev=null,cnt=0,kolo=[],pending=null,focusId=null,lock=0;
// kým nevieme, kto hlasuje, je voľba nad fotkami; potom ide pod ne, aby bol celý duel hneď vidno
const place=()=>{const c=$('who').parentNode;who?$('after').after(c):$('arena').before(c)};
const press=(id,v)=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.w===v));
const pool=()=>P.filter(p=>(dset==='a'||p.sex===dset)&&(!dgrp||p.g===dgrp));
const left=()=>pool().filter(p=>!who||!mine[who].has(p.key));
const gname=g=>{const[p,t]=g.split('|');return cap(p)+', '+t};
const ask=p=>{if(!p.g)return'Čo sa ti páči viac?';const[o,t]=p.g.split('|');return`Čo je lepšie ${NA[o]||'na '+o} pri ${t[0]==='D'?'teplote do'+t.slice(2):t}?`};
const srt=(a,b)=>{const[p,t]=a.split('|'),[q,u]=b.split('|');return PRI.indexOf(p)-PRI.indexOf(q)||TEP.indexOf(t)-TEP.indexOf(u)};
function fillDuel(){$('dset').value=dset;const G=[...new Set(P.filter(p=>p.g&&(dset==='a'||p.sex===dset)).map(p=>p.g))].sort(srt);if(!G.includes(dgrp))dgrp='';
 $('dgrp').innerHTML='<option value="">Všetko</option>'+G.map(g=>`<option value="${esc(g)}">${esc(gname(g))}</option>`).join('');$('dgrp').value=dgrp;press('who',who);place()}
function next(){let c=kolo.length<KOLO?left():[];
 if(focusId){const f=c.filter(p=>p.ids.includes(focusId)),g=f.filter(p=>p.g);focusId=null;if(f.length)c=g.length?g:f}
 else{const mix=cnt%MIX===MIX-1,G=c.filter(p=>!p.g===mix);if(G.length)c=G;
  // päť duelov za sebou drží rovnakú kategóriu a pohlavie, potom ich vymení
  const l=prev?.p;if(l&&cnt%MIX){const S=c.filter(p=>p.sex===l.sex&&(mix||p.g===l.g));if(S.length)c=S}
  else if(l&&!dgrp){const S=c.filter(p=>p.g!==l.g&&(dset!=='a'||p.sex!==l.sex));if(S.length)c=S}}
 // prednosť majú outfity s najmenším počtom duelov, medzi rovnakými rozhodne náhoda
 const sc=p=>(duels[p.ids[0]]||0)+(duels[p.ids[1]]||0)+Math.random();
 cur=c.length?c.map(p=>[sc(p),p]).sort((a,b)=>a[0]-b[0])[0][1]:null;
 if(cur){const o=[...cur.ids];if(Math.random()<.5)o.reverse();cur={...cur,show:o}}
 renderDuel()}
const seen={};
function renderDuel(){const L=left();$('ask').hidden=!pending;
 $('dq').textContent=cur?ask(cur):kolo.length?'Kolo je za tebou':'Ktorý outfit je lepší?';
 $('qinfo').textContent=cur?`Duel ${kolo.length+1} z ${Math.min(KOLO,kolo.length+L.length)}`:'';
 $('arena').innerHTML=cur?'<div class="pair">'+cur.show.map(i=>{const o=byId[i];return`<button class="pick" data-v="${i}"><img src="${esc(o.img)}" alt=""><span>${esc(o.n)}${cur.g?'':`<small>${esc(cap(o.p))}, ${esc(o.t)}</small>`}</span></button>`}).join('')+'<div class="vs" aria-hidden="true">vs</div></div><div class="row"><button class="btn" data-v="0">Rovnako</button></div>'
  :kolo.length?summary(L.length):`<div class="box"><h2>${pool().length?'Hotovo, tu už máš za sebou všetky duely':'Tu zatiaľ nie je čo porovnávať'}</h2><p>Vyber hore inú kategóriu alebo si pozri rebríček.</p><div><button class="btn pat" data-a="rank">Pozrieť rebríček</button></div></div>`;
 renderAfter();
 // ďalšie fotky sa načítajú vopred, aby výmena neblikla
 if(cur)L.filter(p=>p.sex===cur.sex&&p.g===cur.g).slice(0,40).flatMap(p=>p.ids).filter(i=>!seen[i]).slice(0,8).forEach(i=>{seen[i]=new Image();seen[i].src=byId[i].img})}
function summary(rest){const v=kolo.filter(([k,w])=>w!=='0'&&PK[k].tip),ok=v.filter(([k,w])=>PK[k].tip===w).length,c={};kolo.forEach(([,w])=>{if(w!=='0')c[w]=(c[w]||0)+1});
 const top=Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,3),re=kolo.filter(([,w])=>w==='0').length;
 return`<div class="box kolo"><div><h2>${v.length?`AI ťa uhádla v ${ok} z ${v.length}`:'Kolo bez tipov AI'}</h2>
 <p class="mut">${v.length?(ok/v.length>=.7?'Máte podobný vkus.':ok/v.length<=.4?'Tvoj vkus AI neodhadla.':'Niekedy sa zhodnete, niekedy nie.')+' Zmiešané duely a remízy sa do toho nerátajú.':'AI tipuje len duely v rovnakej kategórii.'}${re?` Remízy: ${re}.`:''}</p></div>
 <div class="row">${rest?'<button class="btn pat" id="more10" data-a="round">Ďalšie kolo</button>':'<p>Toto boli všetky duely v tomto výbere.</p>'}<button class="btn" data-a="rank">Pozrieť rebríček</button></div>
 ${top.length?`<div><h3>Tvoji víťazi kola</h3><div class="top3">${top.map(([i,n])=>`<figure><img src="${esc(byId[i].img)}" alt=""><figcaption>${esc(byId[i].n)}<small>${plural(n,'výhra','výhry','výhier')}</small></figcaption></figure>`).join('')}</div></div>`:''}</div>`}
const aiHtml=o=>o.ai?`<dl><div><dt>Funguje</dt><dd>${esc(o.ai[0])}</dd></div><div><dt>Nefunguje</dt><dd>${esc(o.ai[1])}</dd></div><div><dt>Vymeň</dt><dd>${esc(o.ai[2])}</dd></div></dl>`:'';
function renderAfter(){if(!prev){$('after').innerHTML='';return}
 const{p,v}=prev,t=p.tip&&byId[p.tip].n;
 $('after').innerHTML=`<div class="box res"><div class="strip"><p>${!t?'Minulý duel bol zmiešaný, AI pri ňom netipuje.':`Minulý duel, <b>${v==='0'?'ty rovnako, AI by vybrala':v===p.tip?'AI súhlasí':'AI by vybrala'}:</b> ${esc(t)}`}</p><button class="link" data-a="undo">Vrátiť hlas</button></div>
 <details><summary>Čo na ne hovorí AI</summary><div class="two">${p.show.map(i=>`<div><h3>${esc(byId[i].n)}</h3>${aiHtml(byId[i])}</div>`).join('')}</div></details></div>`}
function vote(v){if(!cur||performance.now()<lock)return;
 if(!who){pending=v;$('ask').hidden=false;$('ask').scrollIntoView({block:'center'});$('who-z').focus({preventScroll:true});return}
 lock=performance.now()+350;   // dvojité ťuknutie nesmie zahlasovať aj v ďalšom dueli
 const kb=document.activeElement?.matches?.('.pick:focus-visible');
 pending=null;mine[who].add(cur.key);count(cur,1);send('vote',cur,who,v==='0'?.5:v===cur.ids[0]?1:0);
 prev={p:cur,v,who};cnt++;kolo.push([cur.key,v]);next();if(!cur)scrollTo(0,0);if(kb)(document.querySelector('.pick')||$('more10'))?.focus({preventScroll:true})}
const reset=()=>{pending=null;cur=prev=null;cnt=0;kolo=[]};
$('v-duel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(b.dataset.v)vote(b.dataset.v);
 if(a==='undo'){mine[prev.who].delete(prev.p.key);count(prev.p,-1);send('undo',prev.p,prev.who);cur=prev.p;prev=null;lock=0;kolo.pop();cnt=Math.max(0,cnt-1);renderDuel()}
 if(a==='round'){kolo=[];next();scrollTo(0,0)}
 if(a==='rank'){if(dset!=='a')F.sex=dset;if(dgrp)[F.p,F.t]=dgrp.split('|');location.hash='rebricek'}});
$('who').addEventListener('click',e=>{const w=e.target.dataset.w;if(!w)return;who=w;ls.set('kto',w);press('who',w);place();const v=pending;reset2();
 if(v!=null&&cur&&!mine[w].has(cur.key))vote(v);else if(!cur||mine[w].has(cur.key))next();else renderDuel()});
const reset2=()=>{pending=null;prev=null;kolo=[];cnt=0};
$('dset').addEventListener('change',e=>{dset=e.target.value;dgrp='';reset();fillDuel();next()});
$('dgrp').addEventListener('change',e=>{dgrp=e.target.value;reset();next()});
addEventListener('keydown',e=>{if(view!=='duel'||$('dlg').open||/SELECT|INPUT/.test(e.target.tagName)||!cur)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();vote(cur.show[e.key==='ArrowLeft'?0:1])}});

/* ---------- rebríček s filtrami ---------- */
let F={sex:'z',who:'a',t:'',p:'',s:'',k:{}};   // k: {druh:[farby]}, [] = ľubovoľná farba
const hit=(o,k)=>Object.entries(k).every(([d,f])=>o.k.some(x=>x.d===d&&(!f.length||f.includes(x.f))));
const base=f=>O.filter(o=>o.img&&o.sex===f.sex&&(!f.t||o.t===f.t)&&(!f.p||o.p===f.p)&&(!f.s||o.s===f.s));
// Skóre v kategórii vidia všetci, celkové (bez vybranej príležitosti) len admin.
const E=(o,w=F.who,scope=F.p||!me.admin?'kat':'all')=>elo[o.id+w+scope]||{r:1000,n:0,w:0};
// ostatní porovnávajú vždy v jednej príležitosti, body z rôznych sa miešať nedajú
function needP(){if(me.admin||F.p&&base({...F,t:'',s:''}).length)return;const c=O.filter(o=>o.img&&o.sex===F.sex).map(o=>o.p);F.p=PRI.find(p=>c.includes(p))||c[0]||''}
function opts(id,key,order){const c={};base({...F,[key]:''}).filter(o=>hit(o,F.k)).forEach(o=>c[o[key]]=(c[o[key]]||0)+1);if(F[key]&&!c[F[key]])c[F[key]]=0;
 const ks=Object.keys(c).sort((a,b)=>order?order.indexOf(a)-order.indexOf(b):a.localeCompare(b,'sk'));
 $(id).innerHTML=(key==='p'&&!me.admin?'':'<option value="">Všetky</option>')+ks.map(k=>`<option value="${esc(k)}">${esc(cap(k))} (${c[k]})</option>`).join('');$(id).value=F[key]}
function renderRank(){needP();press('fsex',F.sex);opts('ft','t',TEP);opts('fp','p',PRI);opts('fs','s');$('fwho').value=F.who;
 const B=base(F),druhy=[...new Set([...B.flatMap(o=>o.k.map(x=>x.d)),...Object.keys(F.k)])],cast=d=>O.flatMap(o=>o.k).find(k=>k.d===d).c;
 // počet pri každej voľbe ráta s ostatnými zapnutými filtrami
 const rows=druhy.map(d=>{const rest={...F.k};delete rest[d];const L=B.filter(o=>hit(o,rest));
  return{d,any:L.filter(o=>hit(o,{[d]:[]})).length,fs:FARBY.map(f=>[f,L.filter(o=>hit(o,{[d]:[f]})).length]).filter(([f,n])=>n||F.k[d]?.includes(f))}}).filter(r=>r.any||F.k[r.d]).sort((a,b)=>b.any-a.any);
 const ROW=r=>`<div class="kus"><button class="fch" data-d="${esc(r.d)}" aria-pressed="${!!F.k[r.d]&&!F.k[r.d].length}">${esc(r.d)} (${r.any})</button>${r.fs.map(([f,n])=>`<button class="fch" data-d="${esc(r.d)}" data-f="${esc(f)}" aria-pressed="${!!F.k[r.d]?.includes(f)}" aria-label="${esc(r.d)}, ${esc(f)}, ${n}"><i style="background:${HEX[f]}"></i>${esc(f)} (${n})</button>`).join('')}</div>`;
 $('kusy').innerHTML=[['vrch','Vrch'],['šaty','Šaty a overaly'],['spodok','Spodok'],['topánky','Topánky'],['ponožky','Ponožky'],['doplnok','Doplnky']].map(([c,n])=>{const R=rows.filter(r=>cast(r.d)===c);return R.length?`<h3>${n}</h3>`+R.map(ROW).join(''):''}).join('');
 const L=B.filter(o=>hit(o,F.k)).sort((a,b)=>!!E(b).n-!!E(a).n||E(b).r-E(a).r);
 $('fclear').hidden=!(F.t||F.p&&me.admin||F.s||Object.keys(F.k).length);
 $('rinfo').textContent=plural(L.length,'outfit','outfity','outfitov')+(F.p?', body len z duelov v tejto kategórii':', body zo všetkých duelov');
 $('grid').innerHTML=L.map((o,i)=>{const e=E(o);return`<button class="of" data-o="${o.id}">${e.n?`<b>${i+1}.</b>`:''}<img src="${esc(o.img)}" alt="" loading="lazy"><h3>${esc(o.n)}</h3><small class="pt">${e.n?`${Math.round(e.r)} bodov`:'zatiaľ bez hlasov'}${e.n&&e.n<MALO?', zatiaľ málo hlasov':''}</small><small>${esc(cap(o.p))}, ${esc(o.t)}${o.own?', Martinov':''}</small></button>`}).join('')||'<p style="grid-column:1/-1">Takú kombináciu zatiaľ nemáme. Uber jeden filter.</p>';
 const ws=F.who==='a'?['z','m']:[F.who],n=ws.reduce((s,w)=>s+(aiStat[w]?.n||0),0),ok=ws.reduce((s,w)=>s+(aiStat[w]?.ok||0),0);
 $('aivs').innerHTML=n?`<p><strong>${ok} z ${n}</strong></p><p>Toľkokrát ${{a:'ľudia',z:'ženy',m:'muži'}[F.who]} vybrali rovnako ako AI.${n<30?' Zatiaľ je to primálo hlasov, môže to byť náhoda.':''}</p>`:'<p>AI má na každý duel v rovnakej kategórii vopred uložený tip. Skóre sa ukáže po prvom hlase.</p>'}
async function refresh(){await queue;try{setElo(await api('elo'));if(view==='rebricek')renderRank();if(view==='moje')renderMine()}catch{toast('Najnovšie body sa nenačítali.')}}
$('fsex').addEventListener('click',e=>{if(e.target.dataset.w){F={sex:e.target.dataset.w,who:F.who,t:'',p:F.p,s:'',k:{}};if(!base(F).length)F.p='';renderRank()}});
for(const[i,k]of[['ft','t'],['fp','p'],['fs','s'],['fwho','who']])$(i).addEventListener('change',e=>{F[k]=e.target.value;renderRank()});
$('fclear').addEventListener('click',()=>{F={...F,t:'',p:me.admin?'':F.p,s:'',k:{}};renderRank()});
$('kusy').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const{d,f}=b.dataset,on=b.getAttribute('aria-pressed')==='true';
 if(!f){if(on)delete F.k[d];else F.k[d]=[]}else{const a=(F.k[d]||[]).filter(x=>x!==f);if(!on)a.push(f);if(a.length)F.k[d]=a;else delete F.k[d]}
 renderRank();[...$('kusy').querySelectorAll('button')].find(x=>x.dataset.d===d&&x.dataset.f===f)?.focus({preventScroll:true})});
$('grid').addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(b)detail(b.dataset.o)});
const voted=id=>['z','m'].some(w=>[...mine[w]].some(k=>k.split('~').includes(id)));
const line=(o,w,s,l)=>{const e=E(o,w,s);return`${l}: ${e.n?`${Math.round(e.r)} bodov, výhry ${e.w} z ${e.n}`:'zatiaľ bez hlasov'}`};
function detail(id){const o=byId[id];
 $('dlg').innerHTML=`<div class="det"><img src="${esc(o.img)}" alt="${esc(o.n)}"><div><h2 tabindex="-1" style="outline:0">${esc(o.n)}</h2><p class="mut">${esc(cap(o.p))}, ${esc(o.t)}, ${esc(o.s)}</p>
 <ul>${o.k.map(x=>`<li>${esc(x.n)}, ${esc(x.o)}${x.v&&!x.n.includes(x.v)?', '+esc(x.v):''}</li>`).join('')}</ul>
 <p>${line(o,'a','kat','Všetci')}<br>${line(o,'z','kat','Ženy')}<br>${line(o,'m','kat','Muži')}${me.admin?'<br>'+line(o,'a','all','Celkovo aj so zmiešanými'):''}</p>
 ${voted(id)?'<div><h3>Hodnotenie AI</h3>'+aiHtml(o)+'</div>':'<p>Hodnotenie AI sa ukáže, keď o tomto outfite zahlasuješ. Inak by ti podsúvalo názor.</p>'}
 <div class="row"><button class="btn pat" data-duel="${id}">Poslať do duelu</button><button class="btn" data-close>Zavrieť</button></div></div></div>`;$('dlg').showModal();$('dlg').querySelector('h2').focus();$('dlg').scrollTop=0}
const toDuel=id=>{dset=byId[id].sex;dgrp='';focusId=id;reset();fillDuel();next();location.hash='duel'};
$('dlg').addEventListener('click',e=>{const d=e.target.dataset;if(e.target===$('dlg')||'close'in d)$('dlg').close();if(d.duel){$('dlg').close();toDuel(d.duel)}});

/* ---------- moje (len admin) ---------- */
function renderMine(){$('mine').innerHTML=O.filter(o=>o.own).map(o=>`<article class="my"><div>${o.img?`<img src="${esc(o.img)}" alt="Outfit na modelovi"><small>Na modelovi</small>`:''}${o.photo?`<img src="${esc(o.photo)}" alt="Fotka outfitu bez hlavy"><small>Tvoja fotka</small>`:''}</div><div><h3>${esc(o.n)}</h3><p class="mut">${esc(cap(o.p))}, ${esc(o.t)}, ${esc(o.s)}</p><p>${o.img?line(o,'a','all','Ľudia'):'Do duelov pôjde, keď bude oblečený na modelovi.'}</p>${aiHtml(o)}${o.img?`<button class="link" data-duel="${o.id}">Poslať do duelu</button>`:''}</div></article>`).join('')}
$('mine').addEventListener('click',e=>{if(e.target.dataset.duel)toDuel(e.target.dataset.duel)});
const day=t=>new Date(t).toLocaleDateString('sk');
async function friends(){try{const{friends:f}=await api('friend_list');
 $('flist').innerHTML=f.map(x=>`<div class="fr"><span>${esc(x.name)}<small>${x.last_seen?'Naposledy tu bol odkaz použitý '+day(x.last_seen):'Odkaz ešte nikto neotvoril'}</small></span><button class="link" data-id="${esc(x.id)}">Zrušiť prístup</button></div>`).join('')}catch{toast('Zoznam prístupov sa nenačítal.')}}
$('ff').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter||$('ff').querySelector('button');b.disabled=true;
 try{const{key}=await api('friend_create',{name:$('fn').value});$('furl').value=location.origin+location.pathname+'#k='+key;$('flink').hidden=false;$('fcopy').textContent='Skopírovať odkaz';$('fn').value='';friends()}catch(x){toast(x.message)}b.disabled=false});
$('fcopy').addEventListener('click',async()=>{$('furl').select();try{await navigator.clipboard.writeText($('furl').value);$('fcopy').textContent='Skopírované'}catch{toast('Označil som ho, skopíruj ho ručne.')}});
$('flist').addEventListener('click',async e=>{const id=e.target.dataset.id;if(!id)return;if(e.target.dataset.ok==null){e.target.dataset.ok='';e.target.textContent='Naozaj zrušiť?';return}
 try{await api('friend_remove',{id});$('flink').hidden=true;friends()}catch(x){toast(x.message)}});

/* ---------- prepínanie ---------- */
let view='duel';
function route(){if(!me)return;const h=location.hash.slice(1);view=h==='rebricek'||h==='moje'&&me.admin?h:'duel';
 for(const v of['duel','rebricek','moje'])$('v-'+v).hidden=v!==view;
 document.querySelectorAll('#tabs a').forEach(a=>a.hash==='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(view==='rebricek'){renderRank();refresh()}if(view==='moje'){renderMine();refresh();friends()}scrollTo(0,0)}
addEventListener('hashchange',route);load();
})();
