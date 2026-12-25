// Outfit duel. Stránka je len obal: outfity, fotky aj hlasy dáva server outfit-api, a to len tomu, kto má prístup.
(()=>{
const API='https://svcukiznfrfmwahyvavf.supabase.co/functions/v1/outfit-api';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const HEX={biela:'#fff','krémová':'#f1e7d0','béžová':'#d5c3a1','hnedá':'#7a4e2d','čierna':'#1d1d1f','sivá':'#9a9c9f','modrá':'#7fb0dc','tmavomodrá':'#22304f','zelená':'#4b7350','červená':'#8b2036','ružová':'#f09ab4','žltá':'#f2c94c','fialová':'#a78bca','oranžová':'#ee8a3a'},FARBY=Object.keys(HEX);
const TEP=['25+ °C','15–25 °C','5–15 °C','do 5 °C'],PRI=['voľný čas','šport','turistika','večer','nočný život','pláž','plávky','dovolenka','práca','rande','svadba'];   // plávky sú len v Modeloch a ukážu sa, až keď v nich budú obrázky
const NA={'voľný čas':'na voľný čas','večer':'na večer von','nočný život':'do nočného života','šport':'na šport','turistika':'na turistiku','pláž':'na pláž','dovolenka':'na dovolenku','práca':'do práce','rande':'na rande','svadba':'na svadbu'};
// Blízke príležitosti sa smú stretnúť v každom piatom dueli. Teplota je vždy rovnaká, to isté stráži aj server.
const BLIZ=[['voľný čas','dovolenka','pláž'],['večer','rande','nočný život']],near=(a,b)=>a.t===b.t&&(a.p===b.p||BLIZ.some(g=>g.includes(a.p)&&g.includes(b.p)));
const MIX=5,MALO=15;   // každý piaty duel je z blízkych príležitostí; pod 15 duelov je málo hlasov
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
let me,O=[],byId={},P=[],PK={},mine=new Map(),elo={};
let kind=ls.get('druh','model')==='ludia'?'ludia':'model',L6=[],moje={},cr={bal:0,today:0},reqs=[],medzi=[];   // L6 = dvojice „len moje“, moje = {dvojica: výsledok}
// Po zverejnení novej verzie by otvorená stránka posielala serveru staré kusy, preto sa pri návrate na kartu obnoví. Rozpísané okno nezavrie.
const VER=document.querySelector('script[src^="app.js"]').src.split('v=')[1];
const nova=()=>fetch('./',{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{const v=t.match(/app\.js\?v=(\d+)/)?.[1];return !!v&&+v>+VER}).catch(()=>false);
document.addEventListener('visibilitychange',async()=>{if(!document.hidden&&!document.querySelector('dialog[open]')&&await nova()&&!document.querySelector('dialog[open]'))location.reload()});
const loaded=Date.now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-loaded>10*36e5)location.reload()});   // odkazy na fotky platia 12 hodín
// mine = moje hlasy {dvojica: výsledok, deň}
const mojHlas=(p,v)=>({res:v==='0'?.5:v===p.ids[0]?1:0,d:new Date().toDateString()});
let duels={};   // počet duelov každého outfitu od všetkých hlasujúcich
const count=(p,x)=>p.ids.forEach(i=>duels[i]=(duels[i]||0)+x);
function setElo(d){elo={};d.elo.forEach(e=>elo[e.item+e.who+e.scope]={r:+e.rating,n:e.n,w:e.w});duels={...d.duels}}
// Všetky povolené dvojice z outfitov, ktoré sú práve v súťaži
function dvojice(){
  P=[];const A=O.filter(o=>o.img&&(o.on||o.kind==='ludia'));L6=[];A.forEach((a,i)=>A.slice(i+1).forEach(b=>{if(a.sex!==b.sex||a.kind!==b.kind||!near(a,b))return;const ids=[a.id,b.id].sort(),same=a.p===b.p,lud=a.kind==='ludia';
   // o vlastných fotkách medzi ľuďmi nikto nerozhoduje sám, porovná si ich len pre seba v Moje
   if(lud&&a.p==='plávky')return;   // fotka samotných plaviek nikde nesúťaží
   if(lud&&a.own&&b.own){L6.push({key:ids.join('~'),ids,t:a.t});return}
   if(!a.on||!b.on||lud&&(a.own||b.own))return;
   P.push({key:ids.join('~'),ids,sex:a.sex,kind:a.kind,t:a.t,first:lud&&same&&a.by>=0&&a.by===b.by?a.p+'|'+a.t:null,   // outfity jedného človeka z rovnakej kategórie idú najprv medzi sebou
    g:same?a.p+'|'+a.t:null})}));
  PK=Object.fromEntries(P.map(p=>[p.key,p]));}
async function load(){
 $('gate').hidden=false;$('gmsg').textContent='Načítavam…';$('gbtn').hidden=true;
 try{if(!me)await dopln();const d=await api('state');me=d.me;
  // tie isté odkazy na fotky použijeme znova, aby ich prehliadač nesťahoval pri každej návšteve
  const c=ls.get('foto',null),old=c&&Date.now()-c.t<36e5?c.u:{},u={};d.items.forEach(o=>{for(const f of['img','photo'])if(o[f]){const k=o.id+f;o[f]=u[k]=old[k]||o[f]}});ls.set('foto',{t:Object.keys(old).length?c.t:Date.now(),u});
  O=d.items;byId=Object.fromEntries(O.map(o=>[o.id,o]));setElo(d);cr=d.credits;reqs=d.requests;medzi=d.medzi;showCr();
  dvojice();
  mine=new Map(d.votes.map(v=>[v.a+'~'+v.b,{res:+v.res,d:new Date(v.created_at).toDateString()}]));moje=Object.fromEntries((d.moje||[]).map(v=>[v.a+'~'+v.b,+v.res]));who=me.who||who;
  $('gate').hidden=true;$('web').hidden=false;$('t-moje').hidden=false;$('pristup').hidden=!me.admin;{const n=cakaju().filter(r=>!r.mine).length;$('t-moje').textContent=me.admin&&n?`Moje (${n})`:'Moje'}fillDuel();next();route()}
 catch(e){$('gbtn').hidden=false;
  $('gmsg').textContent=e.status!==401?'Aplikácia sa nenačítala. Skontroluj internet a skús to znova.':ls.get('kluc',null)?'Tento odkaz už neplatí. Vypýtaj si od Martina nový.':'Táto aplikácia zatiaľ nie je verejná. Dostane sa sem len Martin a ten, komu poslal odkaz.'}}
$('retry').addEventListener('click',load);
async function nacitajZnova(){const d=await api('state');O=d.items;byId=Object.fromEntries(O.map(o=>[o.id,o]));setElo(d);cr=d.credits;reqs=d.requests;showCr();dvojice();fillDuel();if(!cur)next();$('t-moje').textContent=me.admin&&cakaju().some(r=>!r.mine)?`Moje (${cakaju().filter(r=>!r.mine).length})`:'Moje';sat.moje()}
// Hlasy idú na server po jednom v poradí, takže Vrátiť hlas nikdy nepredbehne samotný hlas.
let queue=Promise.resolve(),waiting=0,zmazany=null;
// Neodoslané hlasy ostávajú v prehliadači. Kto kliká rýchlo a stránku zavrie, má ich doposlané pri ďalšom otvorení.
let rad=[];const ulozRad=()=>ls.set('rad',rad.length?rad:null);
async function dopln(){rad=ls.get('rad',[]);while(rad.length){try{await api(...rad[0])}catch(e){if(!e.status||e.status===401)throw e}rad.shift();ulozRad()}}
function send(action,p,w,res,priv){waiting++;const old=(priv?moje[p.key]:zmazany)??null;zmazany=null;if(priv){if(action==='vote')moje[p.key]=res;else delete moje[p.key]}
 const telo=[action,{who:w,a:p.ids[0],b:p.ids[1],res,priv}],go=()=>api(...telo);rad.push(telo);ulozRad();
 queue=queue.then(()=>go().then(r=>{if(r.credit){cr.bal+=r.credit;cr.today+=r.credit;showCr();if(strop()&&cr.today-r.credit<STROP)toast(STROPTXT)}if(action==='undo'&&!priv)refresh(true)}).catch(e=>{if(e.status&&e.status<500)throw e;return new Promise(r=>setTimeout(r,1500)).then(go)}))
  .catch(()=>{if(priv){if(action==='vote')delete moje[p.key];else moje[p.key]=old;renderMine()}else{count(p,action==='vote'?-1:1);action==='vote'?mine.delete(p.key):mine.set(p.key,old);if(view==='duel')info()}toast(action==='vote'?'Posledný hlas sa neuložil. Skontroluj internet.':'Hlas sa nepodarilo vrátiť. Skontroluj internet.')}).finally(()=>{waiting--;rad=rad.filter(x=>x!==telo);ulozRad()})}

/* ---------- duel ---------- */
let who=null,dset='a',dgrp='',cur=null,prev=null,cnt=0,pending=null,focusId=null,lock=0;
// kým nevieme, kto hlasuje, je voľba nad fotkami; potom ide pod ne, aby bol celý duel hneď vidno
const place=()=>{const c=$('who').parentNode;who?$('after').after(c):$('arena').before(c)};
const press=(id,v)=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.w===v));
const pool=()=>P.filter(p=>p.kind===kind&&(dset==='a'||p.sex===dset)&&(!dgrp||p.g===dgrp));
const left=()=>pool().filter(p=>!mine.has(p.key));
const gname=g=>{const[p,t]=g.split('|');return cap(p)+', '+t};
const pri=t=>'pri '+(/^do/.test(t)?'teplote '+t:t);
const ask=p=>{if(!p.g)return`Čo sa ti páči viac ${pri(p.t)}?`;const o=p.g.split('|')[0];return o==='plávky'?'Ktoré plávky sú lepšie?':`Čo je lepšie ${NA[o]||'na '+o} ${pri(p.t)}?`};
const srt=(a,b)=>{const[p,t]=a.split('|'),[q,u]=b.split('|');return PRI.indexOf(p)-PRI.indexOf(q)||TEP.indexOf(t)-TEP.indexOf(u)};
function fillDuel(){$('dset').value=dset;const G=[...new Set(P.filter(p=>p.kind===kind&&p.g&&(dset==='a'||p.sex===dset)).map(p=>p.g))].sort(srt);if(!G.includes(dgrp))dgrp='';
 $('dgrp').innerHTML='<option value="">Všetko</option>'+G.map(g=>`<option value="${esc(g)}">${esc(gname(g))}</option>`).join('');$('dgrp').value=dgrp;press('who',who);press('kind',kind);document.querySelectorAll('.lenmod').forEach(x=>x.hidden=kind!=='model');whoUi(!who);place()}
const whoUi=open=>{$('who').hidden=!open;$('ja').hidden=open;$('jakto').textContent=who==='z'?'žena':'muž'};
const pairHtml=(ids,mix)=>`<div class="pair ${byId[ids[0]].kind}">`+ids.map(i=>{const o=byId[i];return`<button class="pick" data-v="${i}"><img src="${esc(o.img)}" alt=""><span>${esc(o.n)}${mix?`<small>${esc(cap(o.p))}, ${esc(o.t)}</small>`:''}</span></button>`}).join('')+'<div class="vs" aria-hidden="true">vs</div><button class="btn eq" data-v="0">Rovnako</button></div>';
// Úvod pre nového človeka: prvý duel modelov je silný proti silnému, v ďalších štyroch je silný aspoň jeden a súper je z lepšej polovice.
// Mení len to, čo človek uvidí ako prvé. Poradie v rebríčku určujú výhradne hlasy.
const UVOD=5,VYRAZNE=['večer','nočný život','rande','svadba'];let plan=[];
// kým má outfit málo duelov, rozhoduje hodnotenie AI a výraznosť príležitosti, s každým duelom viac Elo
const sila=o=>{const e=elo[o.id+'a'+(me.admin?'all':'kat')]||{r:1000,n:0};return e.r-1000+((1.5-(o.r??1.5))*60+(VYRAZNE.includes(o.p)?40:0))*10/(10+e.n)};
function uvod(c){
 const n=[...mine.keys()].filter(k=>PK[k]?.kind==='model').length;if(kind!=='model'||n>=UVOD)return plan=[];
 const ma=new Set(c.map(p=>p.key));plan=plan.filter(p=>ma.has(p.key));if(plan.length)return plan;
 const silne=new Set(),dobre=new Set(),bol=new Set([...mine.keys()].flatMap(k=>k.split('~')));
 for(const s of['z','m']){const L=[...new Set(c.filter(p=>p.sex===s).flatMap(p=>p.ids))].sort((a,b)=>sila(byId[b])-sila(byId[a]));L.slice(0,Math.max(4,L.length/5)).forEach(i=>silne.add(i));L.slice(0,Math.max(4,L.length/2)).forEach(i=>dobre.add(i))}
 let l=prev?.p;
 for(let i=n;i<UVOD;i++){
  let v=c.filter(p=>p.g&&!p.ids.some(x=>bol.has(x))&&(i?p.ids.some(x=>silne.has(x))&&p.ids.every(x=>dobre.has(x)):p.ids.every(x=>silne.has(x))));
  // prednosť majú výrazné príležitosti, muži a ženy sa striedajú a kategória sa mení, aby úvod ukázal, čo všetko tu je
  for(const f of[p=>VYRAZNE.includes(byId[p.ids[0]].p),...l?[p=>p.sex!==l.sex,p=>p.g!==l.g]:[]]){const x=v.filter(f);if(x.length)v=x}
  if(!v.length)break;
  const g=[...new Set(v.map(p=>p.g))],k=g[Math.floor(Math.random()*g.length)];v=v.filter(p=>p.g===k);
  // silné outfity s málom duelov idú prvé, nech rýchlo nazbierajú skutočné hlasy; náhoda zaručí, že každý vidí iný úvod
  const m=p=>(duels[p.ids[0]]||0)+(duels[p.ids[1]]||0)+Math.random()*3;l=v.map(p=>[m(p),p]).sort((a,b)=>a[0]-b[0])[0][1];plan.push(l);l.ids.forEach(x=>bol.add(x))}
 return plan}
function next(){let c=left();
const uv=focusId?[]:uvod(c);
 if(uv.length)c=[uv[0]];
 else if(focusId){const f=c.filter(p=>p.ids.includes(focusId)),g=f.filter(p=>p.g);focusId=null;if(f.length)c=g.length?g:f}
 else if(c.some(p=>p.first))c=c.filter(p=>p.first);
 else{const mix=cnt%MIX===MIX-1,G=c.filter(p=>!p.g===mix);if(G.length)c=G;
  // päť duelov za sebou drží rovnakú kategóriu a pohlavie, potom ich vymení
  const l=prev?.p;if(l&&cnt%MIX){const S=c.filter(p=>p.sex===l.sex&&(mix?p.t===l.t:p.g===l.g));if(S.length)c=S}
  else if(l&&!dgrp){const S=c.filter(p=>p.g!==l.g&&(dset!=='a'||p.sex!==l.sex));if(S.length)c=S}}
 // prednosť majú outfity s najmenším počtom duelov, medzi rovnakými rozhodne náhoda
 const sc=p=>(duels[p.ids[0]]||0)+(duels[p.ids[1]]||0)+Math.random();
 cur=c.length?c.map(p=>[sc(p),p]).sort((a,b)=>a[0]-b[0])[0][1]:null;
 if(cur){const o=[...cur.ids];if(Math.random()<.5)o.reverse();cur={...cur,show:o}}
 renderDuel()}
const seen={},info=()=>{let n=0;const d=new Date().toDateString();mine.forEach(v=>n+=v.d===d);$('qinfo').textContent='Dnes '+plural(n,'duel','duely','duelov')};
function renderDuel(){const L=left();$('ask').hidden=!pending;
 $('dq').textContent=cur?ask(cur):pool().length?'Tu máš hotovo':'Duely';info();
 $('arena').innerHTML=cur?pairHtml(cur.show,!cur.g)
  :koniec();
 renderAfter();
 // ďalšie fotky sa načítajú vopred, aby výmena neblikla
 if(cur)(plan.length?plan:L.filter(p=>p.sex===cur.sex&&p.g===cur.g).slice(0,40)).flatMap(p=>p.ids).filter(i=>!seen[i]).slice(0,8).forEach(i=>{seen[i]=new Image();seen[i].src=byId[i].img})}
// Dvojice sa minuli: povie prečo a ponúkne výber, v ktorom ešte nejaké sú
function koniec(){const ma=(k,s)=>P.some(p=>p.kind===k&&(s==='a'||p.sex===s)&&!mine.has(p.key)),dva=k=>k==='model'?'Modely':'Ľudia',ine=kind==='model'?'ludia':'model',ponuka=[];
 if(dgrp&&ma(kind,dset))ponuka.push([kind,dset,'Pokračovať v inej kategórii']);
 if(dset!=='a'){const s=dset==='z'?'m':'z';if(ma(kind,s))ponuka.push([kind,s,s==='z'?'Pokračovať ženskými':'Pokračovať mužskými'])}
 if(ma(ine,'a'))ponuka.push([ine,'a','Prejsť na súťaž '+dva(ine)]);
 const lenMoje=kind==='ludia'&&!pool().length&&O.some(o=>o.own&&o.on&&o.kind==='ludia'),[h,t]=lenMoje?['Zatiaľ tu súťažia len tvoje fotky','O nich tu rozhodujú ostatní, aby si si nedvíhal vlastné skóre. Sám si ich porovnáš v časti Moje.']
  :!pool().length?['Tu zatiaľ nie je čo porovnávať','Keď pribudnú ďalšie outfity do rovnakého počasia, duely sa tu objavia samy.']
  :['Všetky dvojice v tomto výbere máš porovnané',`O každej dvojici sa hlasuje len raz, preto tu duely skončili. ${ponuka.length?'Inde ešte nejaké sú:':'Ďalšie pribudnú, keď pribudnú nové outfity.'}`];
 return`<div class="box koniec"><h2>${h}</h2><p>${t}</p><div class="row">${ponuka.map(([k,s,n],i)=>`<button class="btn${i?'':' pat'}" data-a="inam" data-k="${k}" data-s="${s}">${n}</button>`).join('')}${lenMoje?`<a class="btn${ponuka.length?'':' pat'}" href="#moje">Porovnať moje outfity</a>`:''}<button class="btn" data-a="rank">Pozrieť rebríček</button></div></div>`}
const aiHtml=o=>o.ai?`<dl><div><dt>Funguje</dt><dd>${esc(o.ai[0])}</dd></div><div><dt>Nefunguje</dt><dd>${esc(o.ai[1])}</dd></div><div><dt>Vymeň</dt><dd>${esc(o.ai[2])}</dd></div></dl>`:'';
const renderAfter=()=>$('after').innerHTML=prev?'<div class="row"><button class="link" data-a="undo">Vrátiť hlas</button></div>':'';
function vote(v){if(!cur||performance.now()<lock)return;
 if(!who){pending=v;$('ask').hidden=false;$('ask').scrollIntoView({block:'center'});$('who-z').focus({preventScroll:true});return}
 lock=performance.now()+350;   // dvojité ťuknutie nesmie zahlasovať aj v ďalšom dueli
 const kb=document.activeElement?.matches?.('.pick:focus-visible');
 pending=null;mine.set(cur.key,mojHlas(cur,v));count(cur,1);send('vote',cur,who,v==='0'?.5:v===cur.ids[0]?1:0);
 prev={p:cur,v,who};cnt++;next();if(!cur)scrollTo(0,0);if(kb)(document.querySelector('.pick')||document.querySelector('.koniec .btn'))?.focus({preventScroll:true})}
const reset=()=>{pending=null;cur=prev=null;cnt=0};
$('v-duel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(b.dataset.v)vote(b.dataset.v);
 if(a==='undo'){zmazany=mine.get(prev.p.key);mine.delete(prev.p.key);count(prev.p,-1);send('undo',prev.p,prev.who);cur=prev.p;prev=null;lock=0;cnt=Math.max(0,cnt-1);renderDuel()}
 if(a==='inam'){kind=b.dataset.k;ls.set('druh',kind);dset=b.dataset.s;dgrp='';reset();fillDuel();next();scrollTo(0,0)}
 if(a==='rank'){if(dset!=='a')F.sex=dset;if(dgrp)[F.p,F.t]=dgrp.split('|');location.hash='rebricek'}});
$('who').addEventListener('click',e=>{const w=e.target.dataset.w;if(!w)return;who=w;press('who',w);whoUi(false);place();queue=queue.then(()=>api('who',{who:w})).catch(()=>toast('Nastavenie sa neuložilo. Skontroluj internet.'));const v=pending;reset2();
 if(v!=null&&cur)vote(v);else if(!cur||mine.has(cur.key))next();else renderDuel()});
$('jazmen').addEventListener('click',()=>whoUi(true));
$('kind').addEventListener('click',e=>{const k=e.target.dataset.w;if(!k||k===kind)return;kind=k;ls.set('druh',k);dset='a';dgrp='';F={...F,t:'',p:'',s:'',k:{}};if(!base(F).length)F.sex=F.sex==='z'?'m':'z';reset();fillDuel();next();if(view==='rebricek')renderRank()});
const reset2=()=>{pending=null;prev=null;cnt=0};
$('dset').addEventListener('change',e=>{dset=e.target.value;dgrp='';reset();fillDuel();next()});
$('dgrp').addEventListener('change',e=>{dgrp=e.target.value;reset();next()});
addEventListener('keydown',e=>{if(view!=='duel'||$('dlg').open||/SELECT|INPUT/.test(e.target.tagName)||!cur)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();vote(cur.show[e.key==='ArrowLeft'?0:1])}});

/* ---------- rebríček s filtrami ---------- */
let F={sex:'z',who:'a',t:'',p:'',s:'',k:{}};   // k: {druh:[farby]}, [] = ľubovoľná farba
const hit=(o,k)=>Object.entries(k).every(([d,f])=>o.k.some(x=>x.d===d&&(!f.length||f.includes(x.f))));
const base=f=>O.filter(o=>o.img&&o.on&&o.kind===kind&&o.sex===f.sex&&(!f.t||o.t===f.t)&&(!f.p||o.p===f.p)&&(!f.s||o.s===f.s));
// Skóre v kategórii vidia všetci, celkové (bez vybranej príležitosti) len admin.
const E=(o,w=F.who,scope=kind==='model'&&(F.p||!me.admin)?'kat':'all')=>elo[o.id+w+scope]||{r:1000,n:0,w:0};
// Rebríček je vždy v jednej teplote, ostatní majú modely vždy aj v jednej príležitosti. Body z rôznych sa miešať nedajú.
function needP(){const T=O.filter(o=>o.img&&o.on&&o.kind===kind&&o.sex===F.sex).map(o=>o.t);if(!T.includes(F.t))F.t=TEP.find(t=>T.includes(t))||'';if(F.p&&!base({...F,s:''}).length)F.p='';
 if(me.admin||kind==='ludia'||F.p&&base({...F,s:''}).length)return;const c=O.filter(o=>o.img&&o.on&&o.kind===kind&&o.sex===F.sex&&o.t===F.t).map(o=>o.p);F.p=PRI.find(p=>c.includes(p))||c[0]||''}
function opts(id,key,order){const c={};base({...F,[key]:'',...(key==='t'?{p:'',s:''}:{})}).filter(o=>hit(o,F.k)).forEach(o=>c[o[key]]=(c[o[key]]||0)+1);if(F[key]&&!c[F[key]])c[F[key]]=0;
 const ks=Object.keys(c).sort((a,b)=>order?order.indexOf(a)-order.indexOf(b):a.localeCompare(b,'sk'));
 $(id).innerHTML=(key==='t'||key==='p'&&!me.admin&&kind==='model'?'':'<option value="">Všetky</option>')+ks.map(k=>`<option value="${esc(k)}">${esc(cap(k))} (${c[k]})</option>`).join('');$(id).value=F[key]}
function renderRank(){needP();press('fsex',F.sex);opts('ft','t',TEP);opts('fp','p',PRI);opts('fs','s');$('fwho').value=F.who;
 const B=base(F),druhy=[...new Set([...B.flatMap(o=>o.k.map(x=>x.d)),...Object.keys(F.k)])],cast=d=>O.flatMap(o=>o.k).find(k=>k.d===d).c;
 // počet pri každej voľbe ráta s ostatnými zapnutými filtrami
 const rows=druhy.map(d=>{const rest={...F.k};delete rest[d];const L=B.filter(o=>hit(o,rest));
  return{d,any:L.filter(o=>hit(o,{[d]:[]})).length,fs:FARBY.map(f=>[f,L.filter(o=>hit(o,{[d]:[f]})).length]).filter(([f,n])=>n||F.k[d]?.includes(f))}}).filter(r=>r.any||F.k[r.d]).sort((a,b)=>b.any-a.any);
 const ROW=r=>`<div class="kus"><button class="fch" data-d="${esc(r.d)}" aria-pressed="${!!F.k[r.d]&&!F.k[r.d].length}">${esc(r.d)} (${r.any})</button>${r.fs.map(([f,n])=>`<button class="fch" data-d="${esc(r.d)}" data-f="${esc(f)}" aria-pressed="${!!F.k[r.d]?.includes(f)}" aria-label="${esc(r.d)}, ${esc(f)}, ${n}"><i style="background:${HEX[f]}"></i>${esc(f)} (${n})</button>`).join('')}</div>`;
 $('kusy').innerHTML=[['vrch','Vrch'],['šaty','Šaty a overaly'],['spodok','Spodok'],['topánky','Topánky'],['ponožky','Ponožky'],['doplnok','Doplnky']].map(([c,n])=>{const R=rows.filter(r=>cast(r.d)===c);return R.length?`<h3>${n}</h3>`+R.map(ROW).join(''):''}).join('');
 const L=B.filter(o=>hit(o,F.k)).sort((a,b)=>!!E(b).n-!!E(a).n||E(b).r-E(a).r);
 $('fclear').hidden=!(F.p&&(me.admin||kind==='ludia')||F.s||Object.keys(F.k).length);
 $('rinfo').textContent=plural(L.length,'outfit','outfity','outfitov')+(kind==='ludia'?', Elo z duelov skutočných fotiek '+pri(F.t):F.p?', Elo len z duelov v tejto kategórii':', Elo zo všetkých duelov '+pri(F.t));
 $('grid').innerHTML=L.map((o,i)=>{const e=E(o);return`<button class="of" data-o="${o.id}">${e.n?`<b>${i+1}.</b>`:''}<img class="${o.kind}" src="${esc(o.img)}" alt="" loading="lazy"><h3>${esc(o.n)}</h3><small class="pt">${e.n?`Elo ${Math.round(e.r)}`:'Zatiaľ bez duelu'}</small><small>${e.n?plural(e.n,'duel','duely','duelov')+(e.n<MALO?', predbežné':''):'Elo začne na 1000'}</small><small>${esc(cap(o.p))}, ${esc(o.t)}${o.own?', tvoj':''}</small></button>`}).join('')||'<p style="grid-column:1/-1">Takú kombináciu zatiaľ nemáme. Uber jeden filter.</p>';
 const H=O.filter(o=>o.hid&&o.img&&o.kind===kind);$('skryte').hidden=!H.length;$('skrn').textContent=`Skryté outfity (${H.length}), vidíš ich len ty`;
 $('skrg').innerHTML=H.map(o=>`<button class="of" data-o="${o.id}"><img class="${o.kind}" src="${esc(o.img)}" alt="" loading="lazy"><h3>${esc(o.n)}</h3><small>${o.sex==='z'?'Ženské':'Mužské'}, ${esc(o.p)}, ${esc(o.t)}</small></button>`).join('')}
async function refresh(quiet){if(!quiet)await queue;try{const d=await api('elo');setElo(d);cr=d.credits;showCr();if(view==='rebricek')renderRank();if(view==='moje')renderMine()}catch{toast('Najnovšie body sa nenačítali.')}}
$('fsex').addEventListener('click',e=>{if(e.target.dataset.w){F={sex:e.target.dataset.w,who:F.who,t:F.t,p:F.p,s:'',k:{}};if(!base(F).length)F.p='';renderRank()}});
for(const[i,k]of[['ft','t'],['fp','p'],['fs','s'],['fwho','who']])$(i).addEventListener('change',e=>{F[k]=e.target.value;if(k==='t'&&F.s&&!base(F).length)F.s='';renderRank()});
$('fclear').addEventListener('click',()=>{F={...F,p:me.admin||kind==='ludia'?'':F.p,s:'',k:{}};renderRank()});
$('kusy').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const{d,f}=b.dataset,on=b.getAttribute('aria-pressed')==='true';
 if(!f){if(on)delete F.k[d];else F.k[d]=[]}else{const a=(F.k[d]||[]).filter(x=>x!==f);if(!on)a.push(f);if(a.length)F.k[d]=a;else delete F.k[d]}
 renderRank();[...$('kusy').querySelectorAll('button')].find(x=>x.dataset.d===d&&x.dataset.f===f)?.focus({preventScroll:true})});
for(const g of['grid','skrg'])$(g).addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(b)detail(b.dataset.o)});
const voted=id=>[...mine.keys()].some(k=>k.split('~').includes(id));
const line=(o,w,s,l)=>{const e=E(o,w,s);return`${l}: ${e.n?`Elo ${Math.round(e.r)}, výhry ${e.w} z ${e.n}`:'zatiaľ bez hlasov'}`};
function detail(id){const o=byId[id],sc=o.kind==='ludia'?'all':'kat';
 $('dlg').innerHTML=`<div class="det"><img src="${esc(o.img)}" alt="${esc(o.n)}"><div><h2 tabindex="-1" style="outline:0">${esc(o.n)}</h2><p class="mut">${esc(cap(o.p))}, ${esc(o.t)}, ${esc(o.s)}</p>
 <ul>${o.k.map(x=>`<li>${esc(x.n)}, ${esc(x.o)}${x.v&&!x.n.includes(x.v)?', '+esc(x.v):''}</li>`).join('')}</ul>
 <p>${line(o,'a',sc,'Všetci')}<br>${line(o,'z',sc,'Ženy')}<br>${line(o,'m',sc,'Muži')}${me.admin&&sc==='kat'?'<br>'+line(o,'a','all','Celkovo '+pri(o.t)):''}</p>
 ${!o.ai?'':voted(id)||o.own?'<div><h3>Hodnotenie AI</h3>'+aiHtml(o)+'</div>':'<p>Hodnotenie AI sa ukáže, keď o tomto outfite zahlasuješ. Inak by ti podsúvalo názor.</p>'}
 <div class="row">${left().some(p=>p.ids.includes(id))||P.some(p=>p.kind===o.kind&&p.ids.includes(id)&&!mine.has(p.key))?`<button class="btn pat" data-duel="${id}">Porovnať v dueli</button>`:''}${me.admin&&(o.on||o.hid)?`<button class="btn" data-skry="${id}">${o.hid?'Vrátiť do súťaže':'Skryť zo súťaže'}</button>`:''}<button class="btn" data-close>Zavrieť</button></div></div></div>`;$('dlg').showModal();$('dlg').querySelector('h2').focus();$('dlg').scrollTop=0}
const toDuel=id=>{dset=byId[id].sex;dgrp='';focusId=id;reset();fillDuel();next();location.hash='duel'};
$('dlg').addEventListener('click',e=>{const d=e.target.dataset;if(e.target===$('dlg')||'close'in d)$('dlg').close();if(d.duel){$('dlg').close();toDuel(d.duel)}});
// Skrytie: hlasy aj Elo ostanú, outfit len zmizne z duelov a rebríčka
$('dlg').addEventListener('click',async e=>{const id=e.target.dataset.skry;if(!id)return;const o=byId[id],h=!o.hid;e.target.disabled=true;
 try{await queue;await api('item_hide',{id,hidden:h});o.hid=h;o.on=!h;$('dlg').close();dvojice();fillDuel();if(prev?.p.ids.includes(id))prev=null;if(!cur||cur.ids.includes(id))next();else renderDuel();if(view==='rebricek')renderRank();toast(h?'Skryté. Nájdeš ho dole pod rebríčkom medzi skrytými.':'Vrátené do súťaže.')}
 catch(x){e.target.disabled=false;toast(x.status?x.message:'Zmena sa neuložila. Skontroluj internet.')}});

/* ---------- kredity: zostatok aj ceny počíta server, tu sa len ukazujú ---------- */
const CENA={ludia:20,model:100},kr=n=>plural(n,'kredit','kredity','kreditov');
const STROP=300,STROPTXT='Dnes si získal 300 kreditov, viac sa za deň nedá. Hlasuj pokojne ďalej, hlasy sa rátajú.',strop=()=>!me.admin&&cr.today>=STROP;
const showCr=()=>{$('cr').hidden=false;$('cr').textContent='🪙 Kredity '+cr.bal};
const krHtml=()=>`<h2>Máš ${kr(cr.bal)}</h2><p>Získavaš ich hlasovaním v dueloch. Môžeš za ne dať vlastný outfit ohodnotiť ostatným alebo si ho nechať obliecť na modela.</p>${strop()?`<p><b>${STROPTXT}</b></p>`:''}
 <div class="ceny"><div><h3>Ako ich získaš</h3><ul><li>Duel modelov <b>+1</b></li><li>Duel ľudí <b>+3</b></li><li>Duel ľudí, keď má fotka 10 až 19 duelov <b>+4</b></li><li>Duel ľudí, keď má fotka menej ako 10 duelov <b>+5</b></li></ul></div>
 <div><h3>Čo koľko stojí</h3><ul><li>Fotka do súťaže Ľudia <b>${CENA.ludia}</b></li><li>Obliecť modela do tvojho outfitu <b>${CENA.model}</b></li><li>Hotová fotka zo Šatníka <b>${me.admin?'zadarmo':100}</b></li></ul></div></div>
 <p class="mut">Hlas do sekundy po predošlom kredit nedá. Kredity nikdy nezlepšia skóre outfitu.</p>`;
$('cr').addEventListener('click',()=>{$('dlg').innerHTML=`<div class="kr">${krHtml()}<button class="btn pat" data-close>Zavrieť</button></div>`;$('dlg').showModal();$('dlg').scrollTop=0});
// Tlačidlo s cenou; keď kredity chýbajú, povie koľko
const kup=(what,o,text)=>{const c=CENA[what],m=c-cr.bal,q=sure===what+o.id;return m>0?`<button class="btn" disabled>${text}, ${kr(c)}</button><small>Chýba ti ${kr(m)}.</small>`:`<button class="btn pat" data-buy="${what}" data-id="${o.id}">${q?`Naozaj za ${kr(c)}?`:`${text}, ${kr(c)}`}</button>`};
const cakaju=()=>reqs.filter(r=>r.status==='caka'),caka=id=>cakaju().some(r=>r.item===id),zamietnute=id=>reqs.filter(r=>r.item===id&&r.mine).at(-1)?.status==='zamietnute';
const NIE='<small>Martin poslednú žiadosť zamietol, kredity máš späť.</small>';
const modelStav=m=>caka(m.id)?'<div class="st"><b>Modely: ⏳ čaká na vytvorenie</b><small>Zaplatené. Keď bude obrázok hotový, pôjde do súťaže sám.</small></div>':`<div class="st"><b>Modely: chýba verzia na modelovi</b>${kup('model',m,'Obliecť modela')}<small>Súťaž Modely je v cene. Hotová verzia v nej ostane natrvalo, bez tvojho mena.${me.admin?'':' Najviac jedna žiadosť za týždeň. Martin ju vytvorí v Gemini z tvojej fotky '+(m.p==='plávky'?'plaviek. Fotku s človekom odmietne.':'bez tváre.')}</small>${zamietnute(m.id)?NIE:''}</div>`;
// Najčastejší víťazi zo všetkých mojich verejných hlasov
function renderVkus(){const c={};
 mine.forEach((v,k)=>k.split('~').forEach((i,x)=>{const e=c[i]??=[0,0];e[1]++;e[0]+=v.res===(x?0:1)}));
 const top=s=>Object.entries(c).filter(([i,e])=>e[0]&&byId[i]?.img&&!byId[i].hid&&byId[i].sex===s).sort((a,b)=>b[1][0]-a[1][0]||a[1][1]-b[1][1]).slice(0,3);
 const h=[['z','Ženské'],['m','Mužské']].map(([s,h])=>{const T=top(s);return T.length?`<div><h3>${h}</h3><div class="top3">${T.map(([i,e])=>`<figure><img class="${byId[i].kind}" src="${esc(byId[i].img)}" alt="" loading="lazy"><figcaption>${esc(byId[i].n)}<small>${plural(e[0],'výhra','výhry','výhier')} z ${e[1]}</small></figcaption></figure>`).join('')}</div></div>`:''}).join('');$('vkus').hidden=!h;$('vkus').innerHTML='<h2>Tvoje obľúbené outfity</h2>'+h}
// Výsledok duelov medzi vlastnými outfitmi v rovnakej kategórii podľa ostatných
function renderMedzi(){const G={};O.filter(o=>o.own&&o.kind==='ludia'&&o.p!=='plávky').forEach(o=>(G[o.p+'|'+o.t]??=[]).push(o));
 const H=Object.entries(G).filter(([,l])=>l.length>1).sort((a,b)=>srt(a[0],b[0])).map(([g,l])=>{const V=medzi.filter(v=>l.some(o=>o.id===v.a)&&l.some(o=>o.id===v.b)),s=o=>V.reduce((x,v)=>x+(v.a===o.id?+v.res:v.b===o.id?1-v.res:0),0),L=l.map(o=>[o,s(o)]).sort((a,b)=>b[1]-a[1]);
  return`<h3>${esc(gname(g))}</h3>${V.length?`<ol>${L.map(([o,x])=>`<li><img class="ludia" src="${esc(o.img)}" alt=""><span>${esc(o.n)}<small>${String(x).replace('.',',')} b.</small></span></li>`).join('')}</ol><small>${plural(V.length,'hlas','hlasy','hlasov')}${V.length<5*l.length*(l.length-1)/2?', zatiaľ predbežné':''}</small>`:'<p class="mut">Zatiaľ nikto nehlasoval.</p>'}`}).join('');
 $('medzi').hidden=!H;$('medzi').innerHTML='<h2>Čo si mám obliecť podľa ostatných</h2><p class="mut">Ľudia najprv porovnajú tvoje outfity z rovnakej kategórie medzi sebou, až potom s ostatnými.</p>'+H}
let ziadH='';
function renderZiad(){const Z=me.admin?cakaju():[];$('ziad').hidden=!Z.length;const h='<h2>Čaká na teba</h2>'+Z.map(r=>{const l=r.what==='ludia',q=r.what==='satnik';return`<div class="fr"><span class="zi">${r.img?`<a href="${esc(r.img)}" target="_blank" rel="noopener"><img class="ludia" src="${esc(r.img)}" alt="Otvoriť celú fotku"></a>`:''}<span><b>${esc(r.name||r.item)}</b><small>${r.mine?'Tvoja žiadosť':'Od kamaráta'}. ${l?'Skontroluj, či nevidno tvár. Schválená fotka ide do súťaže Ľudia.':q?'Zo Šatníka. V Gemini prilož fotky modela, na koniec predlohu, a vlož prompt. Hotovú fotku uvidí najprv ten, kto si ju objednal.':(r.p==='plávky'?'Na fotke smú byť len samotné plávky. Ak je na nej človek, zamietni ju. ':'')+'Vytvor obrázok v Gemini a vlož ho sem, pôjde rovno do súťaže Modely.'}</small></span></span><span class="row">${q?`<button class="btn" data-pr="${r.id}">Skopírovať prompt</button><button class="btn" data-vz="${r.id}">Stiahnuť predlohu</button>`:''}${l?`<button class="btn pat" data-ano="${r.id}">Schváliť</button>`:`<label class="btn pat fil">Vložiť obrázok<input type="file" accept="image/*" data-req="${r.id}"></label>`}<button class="link" data-nie="${r.id}">${r.cost?'Zamietnuť a vrátiť kredity':'Zrušiť žiadosť'}</button></span></div>`}).join('');
 // prekreslenie pri otvorenom výbere súboru by vybraný obrázok zahodilo
 if(h!==ziadH)$('ziad').innerHTML=ziadH=h}
$('ziad').addEventListener('change',async e=>{const id=e.target.dataset.req,f=e.target.files?.[0];if(!id||!f)return;
 try{const b=await createImageBitmap(f),c=document.createElement('canvas'),W=606,H=1078,s=Math.max(W/b.width,H/b.height);c.width=W;c.height=H;c.getContext('2d').drawImage(b,(W-b.width*s)/2,(H-b.height*s)/2,b.width*s,b.height*s);
  await api('request_close',{id:+id,b64:c.toDataURL('image/jpeg',.86).split(',')[1]});const w=reqs.find(r=>r.id===+id)?.what;await load();toast(w==='satnik'?'Hotovo, fotku nájde v Šatníku ten, kto si ju objednal.':'Hotovo, outfit je v súťaži Modely.')}catch(x){toast(x.status?x.message:'Obrázok sa nepodarilo vložiť.')}});
$('ziad').addEventListener('click',async e=>{const d=e.target.dataset,id=d.nie;
 if(d.pr){const t=reqs.find(r=>r.id===+d.pr).prompt;try{await navigator.clipboard.writeText(t);toast('Prompt je skopírovaný.')}catch{$('dlg').innerHTML=`<div class="kr"><h2>Skopíruj si prompt</h2><textarea readonly rows="12" style="width:100%">${esc(t)}</textarea><button class="btn" data-close>Zavrieť</button></div>`;$('dlg').showModal();$('dlg').querySelector('textarea').select()}return}
 if(d.vz){const r=reqs.find(r=>r.id===+d.vz);sat.predloha(r.sel,'predloha-'+r.id).catch(()=>toast('Predloha sa nestiahla. Skontroluj internet.'));return}
 if(d.ano){e.target.disabled=true;try{await api('request_close',{id:+d.ano,ok:true});await load();toast('Schválené, fotka je v súťaži Ľudia.')}catch(x){toast(x.message);e.target.disabled=false}return}if(!id)return;if(sure!=='n'+id){sure='n'+id;e.target.textContent='Naozaj?';return}sure=null;try{await api('request_close',{id:+id});await load()}catch(x){toast(x.message)}});
$('mine').addEventListener('click',async e=>{const d=e.target.dataset;if(!d.buy)return;if(sure!==d.buy+d.id){sure=d.buy+d.id;renderMine();return}
 sure=null;e.target.disabled=true;try{await api('buy',{what:d.buy,id:d.id});await load();toast(d.buy==='model'?'Žiadosť je odoslaná.':me.admin?'Fotka je v súťaži Ľudia.':'Fotka čaká, kým ju Martin schváli.')}catch(x){toast(x.message);renderMine()}});
let lm=null,lmPrev=null,sure=null;
// Každá súťaž má vlastný stav. Fotka človeka sa dá stiahnuť, verzia na modelovi po odoslaní zostáva.
const stav=(o,sc)=>{const l=o.kind==='ludia',e=E(o,'a',sc),q=sure===o.id;if(o.hid)return`<div class="st"><b>${l?'Ľudia':'Modely'}: vyradené zo súťaže</b><small>${me.admin?'Vrátiť ho môžeš dole pod rebríčkom.':'Vyradil ho Martin.'}</small></div>`;if(l&&caka(o.id))return'<div class="st"><b>Ľudia: ⏳ čaká na schválenie</b><small>Zaplatené. Po schválení pôjde do súťaže sama.</small></div>';return`<div class="st"><b>${l?'Ľudia':'Modely'}: ${o.on?'✓ v súťaži':'nesúťaží'}</b>${o.on?`${e.n?`Elo ${Math.round(e.r)}, výhry ${e.w} z ${e.n}`:'Čaká na prvý hlas.'}${l?'':'<br><small>Zostáva v súťaži natrvalo.</small>'}`:l?'':'<small>Po odoslaní sa už stiahnuť nedá.</small>'}${o.on?(l?`<button class="link" data-on="0" data-id="${o.id}">${q?'Naozaj stiahnuť?':'Stiahnuť zo súťaže'}</button>`:''):l&&!o.paid?kup('ludia',o,'Do súťaže Ľudia')+(me.admin?'':'<small>Najprv ju schváli Martin.</small>')+(zamietnute(o.id)?NIE:''):`<button class="btn pat" data-on="1" data-id="${o.id}">${q?'Naozaj poslať natrvalo?':l?'Vrátiť do súťaže, zadarmo':'Poslať do súťaže Modely'}</button>`}</div>`};
for(const g of['mine','sgrid'])$(g).addEventListener('click',async e=>{const d=e.target.dataset,renderMine=g==='sgrid'?()=>sat.moje():kresliMoje;if(d.del){if(sure!=='x'+d.del){sure='x'+d.del;renderMine();return}sure=null;e.target.disabled=true;try{await queue;await api('photo_delete',{id:d.del});lm=lmPrev=null;reset();await load();toast('Fotka je zmazaná.')}catch(x){toast(x.status?x.message:'Fotka sa nezmazala. Skús to znova.');renderMine()}return}
 if(d.on==null)return;const o=byId[d.id],on=d.on==='1';
 if((!on||o.kind==='model')&&sure!==o.id){sure=o.id;renderMine();return}
 sure=null;e.target.disabled=true;try{await api('item_on',{id:o.id,on});await load()}catch(x){toast('Zmena sa neuložila. Skús to znova.');renderMine()}});
const kresliMoje=()=>renderMine();
function renderMine(){renderMedzi();renderVkus();renderZiad();$('krbox').innerHTML=krHtml()+(me.admin?'<div><button class="btn" data-plus="admin">Pridať si 100 kreditov na skúšku</button></div>':'');const B=O.filter(o=>o.own&&o.kind==='ludia');
 $('prazdno').hidden=!!B.length;$('uplavky').hidden=!O.some(o=>o.p==='plávky'&&o.kind==='model'&&o.on);$('mine').innerHTML=B.map(o=>{const m=byId[o.id.replace(/-foto$/,'')];return`<article class="my"><div><img class="ludia" src="${esc(o.img)}" alt="Fotka outfitu bez tváre"><small>Tvoja fotka</small>${m?.img?`<img src="${esc(m.img)}" alt="Outfit na modelovi"><small>Na modelovi</small>`:''}</div><div><h3>${esc(o.n)}</h3><p class="mut">${esc(cap(o.p))}, ${esc(o.t)}, ${esc(o.s)}</p>${o.p==='plávky'?'':stav(o,'all')}${m?.img?stav(m,'kat'):m?modelStav(m):''}${aiHtml(o)}<div class="st"><button class="link" data-del="${o.id}">${sure==='x'+o.id?'Naozaj zmazať? Nedá sa to vrátiť':'Zmazať fotku navždy'}</button>${sure==='x'+o.id?`<small>${m?.img?'Verzia na modelovi ostane v súťaži bez tvojho mena. ':''}Čakajúce žiadosti sa zrušia a kredity vrátia.</small>`:''}</div></div></article>`}).join('');
 // Len moje: každý s každým do rovnakej teploty a blízkej príležitosti, výsledok sa ráta tu a do rebríčka nejde
 const left=L6.filter(p=>!(p.key in moje)),done=L6.length-left.length;$('lm').hidden=!L6.length;$('lminfo').textContent=left.length?`Duel ${done+1} z ${L6.length}`:'';
 if(!lm||lm.key in moje){const n={};Object.keys(moje).forEach(k=>k.split('~').forEach(i=>n[i]=(n[i]||0)+1));const sc=p=>(n[p.ids[0]]||0)+(n[p.ids[1]]||0)+Math.random();
  const p=left.map(p=>[sc(p),p]).sort((a,b)=>a[0]-b[0])[0]?.[1];lm=p?{...p,show:Math.random()<.5?p.ids:[...p.ids].reverse()}:null}
 $('lmduel').innerHTML=(lm?pairHtml(lm.show,true):'')+(lmPrev?'<button class="link" data-back>Vrátiť posledný hlas</button>':'');
 const S=B.map(o=>{let s=0,n=0;for(const[k,r]of Object.entries(moje)){const x=k.split('~').indexOf(o.id);if(x>=0){n++;s+=x?1-r:r}}return{o,s,n}}).sort((a,b)=>b.s/(b.n||1)-a.s/(a.n||1)||b.n-a.n);
 $('lmrank').innerHTML=done?`<h3>${left.length?'Tvoje priebežné poradie':'Tvoje poradie'}</h3>${TEP.map(t=>[t,S.filter(x=>x.o.t===t&&L6.some(p=>p.ids.includes(x.o.id)))]).filter(x=>x[1].length).map(([t,S])=>`<h4>${esc(cap(pri(t)))}</h4><ol>${S.map(x=>`<li><img class="ludia" src="${esc(x.o.img)}" alt=""><span>${esc(x.o.n)}<small>${x.n?`${String(x.s).replace('.',',')} b. z ${x.n}`:'ešte bez duelu'}</small></span></li>`).join('')}</ol>`).join('')}<small>Výhra je bod, „Rovnako“ pol bodu.</small>`:''}
$('lm').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||performance.now()<lock)return;lock=performance.now()+350;
 if(b.dataset.v){const v=b.dataset.v;send('vote',lm,who||'m',v==='0'?.5:v===lm.ids[0]?1:0,true);lmPrev=lm;renderMine()}
 else if('back'in b.dataset){const p=lmPrev;lmPrev=null;send('undo',p,who||'m',0,true);lm=p;renderMine()}});
const day=t=>new Date(t).toLocaleDateString('sk');
async function friends(){try{const{friends:f}=await api('friend_list');
 $('flist').innerHTML=f.map(x=>`<div class="fr"><span>${esc(x.name)}<small>${kr(x.bal)}. ${x.last_seen?'Naposledy tu bol odkaz použitý '+day(x.last_seen):'Odkaz ešte nikto neotvoril'}</small></span><span class="row"><button class="link" data-plus="f:${esc(x.id)}">Pridať 100 kreditov</button><button class="link" data-id="${esc(x.id)}">Zrušiť prístup</button></span></div>`).join('')}catch{toast('Zoznam prístupov sa nenačítal.')}}
$('ff').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter||$('ff').querySelector('button');b.disabled=true;
 try{const{key}=await api('friend_create',{name:$('fn').value});$('furl').value=location.origin+location.pathname+'#k='+key;$('flink').hidden=false;$('fcopy').textContent='Skopírovať odkaz';$('fn').value='';friends()}catch(x){toast(x.message)}b.disabled=false});
$('fcopy').addEventListener('click',async()=>{$('furl').select();try{await navigator.clipboard.writeText($('furl').value);$('fcopy').textContent='Skopírované'}catch{toast('Označil som ho, skopíruj ho ručne.')}});
$('v-moje').addEventListener('click',async e=>{const v=e.target.dataset.plus;if(!v)return;e.target.disabled=true;try{await api('credit_add',{voter:v,n:100});await refresh();friends();toast('Pridané 100 kreditov.')}catch(x){toast(x.message)}renderMine()});
$('flist').addEventListener('click',async e=>{const id=e.target.dataset.id;if(!id)return;if(e.target.dataset.ok==null){e.target.dataset.ok='';e.target.textContent='Naozaj zrušiť?';return}
 try{await api('friend_remove',{id});$('flink').hidden=true;friends()}catch(x){toast(x.message)}});

/* ---------- prepínanie ---------- */
let view='duel';
function route(){if(!me)return;const h=location.hash.slice(1);view=['rebricek','satnik','moje'].includes(h)?h:'duel';
 for(const v of['duel','rebricek','satnik','moje'])$('v-'+v).hidden=v!==view;$('kind').hidden=view==='moje'||view==='satnik';
 document.querySelectorAll('#tabs a').forEach(a=>a.hash==='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(view==='rebricek'){renderRank();refresh()}if(view==='moje'){renderMine();refresh();if(me.admin)friends()}scrollTo(0,0);if(view==='satnik')sat.render()}
const nahraj=window.nahratie({api,cap,PRI:PRI.filter(p=>p!=='plávky'),TEP,STY:['ležérny','minimalistický','športový','streetwear','luxusný'],hotovo:async()=>{await load();toast('Uložené. Zatiaľ to vidíš len ty.')}});$('uopen').addEventListener('click',()=>nahraj());$('uplavky').addEventListener('click',()=>nahraj(true));
const sat=window.satnik({nova,api,ls,esc,cap,kr,toast,me:()=>me,items:()=>O,reqs:()=>reqs,stav:(o,sc)=>stav(o,sc),objednane:nacitajZnova,PRI:PRI.filter(p=>p!=='plávky'),TEP});
addEventListener('hashchange',route);load();
})();
