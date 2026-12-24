// Šatník: skutočné kusy vystrihnuté z fotiek modela. Všetky vrstvy majú rovnaké plátno, preto sa len kladú na seba.
// Ponuku, odkazy na vrstvy aj cenu dáva server.
window.satnik=({api,ls,esc,cap,kr,toast,me,items,reqs,stav,objednane,PRI,TEP})=>{
const $=i=>document.getElementById(i),CASTI=[['v','Vršok'],['s','Spodok'],['t','Topánky'],['c','Čiapka']],VRSTVY=['t','s','v','c'];   // poradie kladenia
const SKUP=[['voľný čas','dovolenka','pláž','šport','turistika'],['večer','rande','nočný život','práca','svadba']],pribuzne=(a,b)=>a===b||SKUP.some(g=>g.includes(a)&&g.includes(b));
let B={},bg={},sel={},cast='v',filt={},istota=false,pracuje=false,nacitane=null,sex='m';   // filt: {časť: {kind, color}}
const kusy=(c,x=sex)=>Object.values(B).filter(k=>k.part===c&&k.sex===x),nah=L=>L[Math.floor(Math.random()*L.length)];

/* ---------- čo sa s čím dá spojiť; to isté stráži aj server ---------- */
const spodokOk=(v,s)=>!v.ok||v.ok.includes(s.id),topankyOk=(dole,t)=>!dole.bare||t.bare;
// Vršky sú v ponuke vždy všetky, spodok a topánky sa im prispôsobia
const ponuka=c=>{const v=B[sel.v],s=B[sel.s];return kusy(c).filter(k=>c==='s'?!v.full_body&&spodokOk(v,k):c==='t'?topankyOk(v.full_body?v:s,k):true)};
const blizky=(L,k)=>k&&[k=>x=>x.kind===k.kind&&x.color===k.color,k=>x=>x.color===k.color,k=>x=>x.kind===k.kind].map(f=>L.find(f(k))).find(Boolean)||L[0];
function dopln(stary={}){const v=B[sel.v];
 if(v.full_body)sel.s=null;else{const L=ponuka('s');if(!L.some(k=>k.id===sel.s))sel.s=blizky(L,B[sel.s||stary.s]).id}
 const T=ponuka('t');if(!T.some(k=>k.id===sel.t))sel.t=blizky(T,B[sel.t]).id}
function vezmi(id){const k=B[id],p=k.part;if(p==='c'&&sel.c===id)sel.c=null;else sel[p]=id;dopln(posl);if(sel.s)posl.s=sel.s;zmenene()}
let posl={};
function krok(p,o){const L=[...(p==='c'?[{id:null}]:[]),...vyber(p)];if(!L.length)return;const i=L.findIndex(k=>k.id===(sel[p]??null)),k=L[i<0?0:(i+o+L.length)%L.length];if(k.id)vezmi(k.id);else{sel.c=null;zmenene()}}
const vyber=c=>ponuka(c).filter(k=>(!filt[c]?.kind||k.kind===filt[c].kind)&&(!filt[c]?.color||k.color===filt[c].color));
// Náhodne drží počasie a podobnú príležitosť, aby nevznikol kabát s plážovými šľapkami
function nahodne(){const v=nah(kusy('v').filter(k=>k.id!==sel.v)),lad=L=>{const a=L.filter(k=>k.temp===v.temp&&pribuzne(k.occ,v.occ)),b=L.filter(k=>k.temp===v.temp),c=L.filter(k=>Math.abs(TEP.indexOf(k.temp)-TEP.indexOf(v.temp))<2);return nah([a,b,c,L].find(x=>x.length))};
 sel={v:v.id};sel.s=v.full_body?null:lad(ponuka('s')).id;sel.t=lad(ponuka('t')).id;const C=kusy('c').filter(k=>k.temp===v.temp&&pribuzne(k.occ,v.occ));if(C.length&&Math.random()<.4)sel.c=nah(C).id;zmenene()}

/* ---------- veľký model ---------- */
const nac={},obr=u=>nac[u]??=new Promise((ok,zle)=>{const i=new Image();i.onload=()=>(i.decode?.()??Promise.resolve()).then(()=>ok(i),()=>ok(i));i.onerror=()=>{delete nac[u];zle()};i.src=u});
const vrstvy=s=>VRSTVY.map(c=>B[s[c]]).filter(Boolean);
const poskladany=s=>vrstvy(s).length?`<div class="mdl"><img src="${esc(bg[s.sex])}" alt="">${vrstvy(s).map(k=>`<img src="${esc(k.img)}" alt="">`).join('')}</div>`:'';
let beh=0;
async function model(){const b=++beh,L=vrstvy(sel);$('spost').setAttribute('aria-label','Model má na sebe: '+L.map(k=>k.name).join('; '));
 try{await Promise.all([bg[sex],...L.map(k=>k.img)].map(obr))}catch{if(b===beh)toast('Obrázok kusu sa nenačítal. Skontroluj internet.');return}
 if(b!==beh)return;$('spz').src=bg[sex];for(const c of VRSTVY){const k=B[sel[c]],i=$('sp-'+c);i.hidden=!k;if(k)i.src=k.img}
 for(const[c]of CASTI){const V=vyber(c),i=V.findIndex(k=>k.id===sel[c]);for(const o of[1,-1]){const k=V[(i+o+V.length)%V.length];if(k)obr(k.img).catch(()=>{})}}}   // susedné kusy vopred
// Potiahnutie do strany vymení kus v mieste, kde sa prst dotkol
let tah=null;const st=$('spost');
const zona=y=>{const r=st.getBoundingClientRect(),q=(y-r.top)/r.height;return q<.18?'c':q<.52||B[sel.v].full_body&&q<.87?'v':q<.87?'s':'t'};
st.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;tah={x:e.clientX,y:e.clientY,c:zona(e.clientY)}});
st.addEventListener('pointerup',e=>{if(!tah)return;const dx=e.clientX-tah.x,dy=e.clientY-tah.y,c=tah.c;tah=null;if(Math.abs(dx)>35&&Math.abs(dx)>1.5*Math.abs(dy)){if(cast!==c){cast=c;}krok(c,dx<0?1:-1)}else if(Math.abs(dx)<8&&Math.abs(dy)<8){cast=c;kresli()}});
st.addEventListener('pointercancel',()=>tah=null);

/* ---------- ponuka ---------- */
function zmenene(){istota=false;ls.set('satnik2',{...sel,sex});kresli();model()}
const FAR={biela:'#fff','krémová':'#f1e7d0','béžová':'#d5c3a1','hnedá':'#7a4e2d','čierna':'#1d1d1f','sivá':'#9a9c9f','modrá':'#7fb0dc','tmavomodrá':'#22304f','zelená':'#4b7350','červená':'#8b2036','ružová':'#f09ab4','žltá':'#f2c94c'};
let podpis={};
function kresli(){
 $('scast').innerHTML=CASTI.map(([c,n])=>`<button type="button" class="fch" data-c="${c}" aria-pressed="${c===cast}">${n}</button>`).join('');
 for(const[c,n]of CASTI){const el=$('rad-'+c),P=ponuka(c),f=filt[c]||={},bez=c==='s'&&B[sel.v].full_body;el.classList.toggle('teraz',c===cast);
  if(f.kind&&!P.some(k=>k.kind===f.kind))f.kind='';if(f.color&&!P.some(k=>k.color===f.color&&(!f.kind||k.kind===f.kind)))f.color='';
  const V=vyber(c),k=B[sel[c]],pocet=(kl,h)=>P.filter(x=>x[kl]===h&&(kl==='kind'?!f.color||x.color===f.color:!f.kind||x.kind===f.kind)).length,moz=kl=>[...new Set(P.map(x=>x[kl]))].filter(h=>pocet(kl,h)||f[kl]===h).sort((a,b)=>a.localeCompare(b,'sk'));
  const pas=c==='s'&&!bez&&P.length<kusy('s').length/2,h=`<div class="hd"><h3>${n}</h3><p class="mut">${bez?'Šaty spodok nahrádzajú.':k?esc(k.name):'Bez čiapky'}</p></div>`+(bez?'':
   `<div class="ctl"><label><select data-k="kind" aria-label="Druh, ${n.toLowerCase()}"><option value="">Všetky druhy (${P.length})</option>${moz('kind').map(x=>`<option value="${esc(x)}"${f.kind===x?' selected':''}>${esc(cap(x))} (${pocet('kind',x)})</option>`).join('')}</select></label><div class="far" role="group" aria-label="Farba">${moz('color').map(x=>`<button type="button" class="fa" data-f="${esc(x)}" aria-pressed="${f.color===x}" aria-label="${esc(x)}" title="${esc(x)}" style="background:${FAR[x]||'linear-gradient(45deg,#e55,#5b5,#55e)'}"></button>`).join('')}</div></div>
   ${pas?'<p class="mut">Tento vršok je zastrčený, preto tu sú len spodky, na ktorých vidno pás.</p>':''}
   <div class="pas" data-pas>${c==='c'?`<button type="button" class="ks bez" data-bez aria-pressed="${!sel.c}">Bez čiapky</button>`:''}${V.map(x=>`<button type="button" class="ks" data-id="${x.id}" aria-pressed="${sel[c]===x.id}" aria-label="${esc(x.name)}" title="${esc(x.name)}"><img src="${esc(x.thumb)}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>`);
  // celý rad sa prekreslí, len keď sa zmenila ponuka; inak sa presunie len označenie a posun ostane
  const kluc=[sex,V.map(x=>x.id),P.length,f.kind,f.color,bez].join();
  if(podpis[c]!==kluc){const x=podpis[c]&&el.querySelector('[data-pas]')?.scrollLeft;el.innerHTML=h;podpis[c]=kluc;if(x)el.querySelector('[data-pas]')?.scrollTo(x,0)}
  else{el.querySelector('.hd p').textContent=bez?'Šaty spodok nahrádzajú.':k?k.name:'Bez čiapky';el.querySelectorAll('.ks').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.id??null)===(sel[c]??null)))}
  const a=el.querySelector('.ks[aria-pressed=true]'),p=a?.parentNode;if(a&&(a.offsetLeft<p.scrollLeft||a.offsetLeft+a.offsetWidth>p.scrollLeft+p.clientWidth))p.scrollLeft=a.offsetLeft-p.clientWidth/2+a.offsetWidth/2}
 cena()}
function cena(){const c=me().admin?0:100,b=$('sobj');b.disabled=pracuje;b.textContent=pracuje?'Moment…':istota?`Naozaj za ${kr(c)}?`:c?`Obliecť, ${kr(c)}`:'Obliecť, zadarmo'}
$('v-satnik').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.id&&b.classList.contains('ks'))vezmi(d.id);
 else if('bez'in d){sel.c=null;zmenene()}
 else if(d.krok){cast=d.krok;krok(d.krok,+d.o)}
 else if(d.c){cast=d.c;kresli();$('scast').querySelector(`[data-c="${d.c}"]`).focus({preventScroll:true})}
 else if(d.f){const c=b.closest('.rad').dataset.cast,f=filt[c];f.color=f.color===d.f?'':d.f;kresli();$('rad-'+c).querySelector(`[data-f="${d.f}"]`)?.focus({preventScroll:true})}
 else if(d.znova){const o=items().find(o=>o.id===d.znova).sel;if(VRSTVY.some(c=>o[c]&&!B[o[c]]))return toast('Niektorý z týchto kusov už v Šatníku nie je.');sex=o.sex;sel={v:o.v,s:o.s,t:o.t,c:o.c};zmenene();$('v-satnik').scrollIntoView()}
 else if(d.von){if(!('ok'in d)){d.ok='';b.textContent=d.pyt;return}b.disabled=true;api('dress_remove',{id:d.von}).then(objednane).then(()=>toast('Odstránené.')).catch(x=>{toast(x.status?x.message:'Nepodarilo sa. Skontroluj internet.');b.disabled=false})}});
$('v-satnik').addEventListener('change',e=>{const k=e.target.dataset.k;if(!k)return;const c=e.target.closest('.rad').dataset.cast;filt[c][k]=e.target.value;kresli();$('rad-'+c).querySelector('select').focus({preventScroll:true})});
$('snah').addEventListener('click',nahodne);
$('ssex').addEventListener('click',e=>{const w=e.target.dataset.w;if(w&&w!==sex){sex=w;filt={};sel={};nahodne();pohl()}});
const pohl=()=>{$('ssex').hidden=!['m','z'].every(x=>kusy('v',x).length);$('ssex').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.w===sex))};

/* ---------- objednanie hotovej fotky ---------- */
const DLG=$('dlg');
$('sobj').addEventListener('click',()=>{const v=B[sel.v],c=me().admin?0:100;
 DLG.innerHTML=`<div class="det obj">${poskladany({...sel,sex})}<div><h2 tabindex="-1" style="outline:0">Obliecť načisto</h2><p>Zo skladačky vznikne hotová fotka bez spojov. Vyrába sa ručne v Gemini, takže nepríde hneď. Uvidíš ju ako prvý a do súťaže Modely ju pošleš len ty.</p>
 <label>Príležitosť <select id="socc">${PRI.map(p=>`<option${p===v.occ?' selected':''}>${p}</option>`).join('')}</select></label><label>Teplota <select id="stemp">${TEP.map(p=>`<option${p===v.temp?' selected':''}>${p}</option>`).join('')}</select></label>
 <p class="mut">${c?'Ak sa fotka nepodarí, kredity dostaneš späť.':'Pre teba bez kreditov, kamarát zaplatí 100.'}</p><p id="sodp" role="status"></p><div class="row"><button class="btn pat" id="sano">${c?'Zistiť cenu a objednať':'Objednať zadarmo'}</button><button class="btn" data-close>Späť</button></div></div></div>`;
 DLG.showModal();DLG.scrollTop=0;DLG.querySelector('h2').focus();istota=false;
 $('sano').addEventListener('click',async e=>{const b=e.currentTarget,kupuje=istota||!c;b.disabled=true;$('sodp').textContent='';
  try{const r=await api('dress',{sel,occ:$('socc').value,temp:$('stemp').value,check:!kupuje});
   if(r.stav==='hotovo'){DLG.innerHTML=`<div class="det"><img src="${esc(r.img)}" alt="${esc(r.name)}"><div><h2>Túto kombináciu už máme</h2><p>Fotka je uložená, preto ťa nestojí žiadne kredity.</p><button class="btn pat" data-close>Zavrieť</button></div></div>`;DLG.scrollTop=0;return}
   if(r.stav==='caka'){$('sodp').textContent=r.moje?'Túto kombináciu už máš objednanú, nájdeš ju dole v Šatníku.':'Túto kombináciu už niekto objednal. Skús to neskôr, hotovú fotku uvidíš zadarmo.';b.hidden=true;return}
   if(r.stav==='novy'){istota=true;b.disabled=false;b.textContent=`Naozaj za ${kr(r.cena)}?`;return}
   DLG.close();await objednane();$('smoje').scrollIntoView({block:'start'});toast(me().admin?'Objednané. Prompt a predlohu nájdeš v časti Moje.':'Objednané. Keď bude fotka hotová, nájdeš ju tu.')}
  catch(x){b.disabled=false;istota=false;if(c)b.textContent='Zistiť cenu a objednať';$('sodp').textContent=x.status?x.message:'Nepodarilo sa. Skontroluj internet.'}})});
function moje(){const L=items().filter(o=>o.own&&o.sel).reverse(),R=reqs();$('smoje').hidden=!L.length;
 $('sgrid').innerHTML=L.map(o=>{const r=R.filter(r=>r.item===o.id&&(r.mine||me().admin)).at(-1),caka=r?.status==='caka';
  return`<article class="my"><div>${o.img?`<img src="${esc(o.img)}" alt="${esc(o.n)}">`:poskladany(o.sel)}</div><div><h3>${esc(o.n)}</h3><p class="mut">${esc(cap(o.p))}, ${esc(o.t)}</p>${o.img?stav(o,'kat'):caka?`<div class="st"><b>⏳ Čaká na fotku</b><small>${me().admin?'Prompt a predlohu máš v časti Moje.':'Martin ju vyrába ručne v Gemini.'}</small></div>`:`<div class="st"><b>Fotka sa nepodarila</b><small>${r?.cost?'Kredity máš späť. ':''}Skús niečo zmeniť a objednaj ju znova.</small></div>`}
  <div class="st"><button class="link" data-znova="${o.id}">Vyskúšať znova na modelovi</button><br><button class="link" data-von="${o.id}" data-pyt="${caka?'Naozaj zrušiť?':'Naozaj odstrániť?'}">${caka?r.cost?'Zrušiť a vrátiť kredity':'Zrušiť objednávku':'Odstrániť zo zoznamu'}</button></div></div></article>`}).join('')}

/* ---------- načítanie ---------- */
const nacitaj=()=>nacitane??=api('wardrobe').then(d=>{bg=d.bg;B=Object.fromEntries(d.kusy.map(k=>[k.id,k]));
 const u=ls.get('satnik2',null);sex=u&&bg[u.sex]?u.sex:'m';sel=u&&B[u.v]?.sex===sex?{v:u.v,s:B[u.s]?u.s:null,t:B[u.t]?u.t:null,c:B[u.c]?u.c:null}:{};
 if(!sel.v){const Z=k=>kusy('v').find(x=>x.id.includes(k));sel.v=(Z('15-25-rande-1')||kusy('v')[0]).id;sel.s=kusy('s').find(k=>k.id.includes('15-25-volny-cas-1'))?.id;sel.t=kusy('t').find(k=>k.id.includes('15-25-rande-1'))?.id}dopln()}).catch(e=>{nacitane=null;throw e});
// na telefóne je celý Šatník na jednu obrazovku, preto sa hlavička webu odsunie
const hore=()=>{if(innerWidth<821&&!$('v-satnik').hidden)$('tabs').scrollIntoView()};
async function render(){try{await nacitaj();$('snac').hidden=true;$('sobsah').hidden=false;pohl();kresli();model();moje();hore()}catch{$('snac').textContent='Šatník sa nenačítal. Skontroluj internet a otvor ho znova.'}}
// Poskladaný obrázok ako súbor, prikladá sa ku promptu v Gemini
async function predloha(s,nazov){await nacitaj();const c=document.createElement('canvas');c.width=1212;c.height=2160;const x=c.getContext('2d');
 for(const u of[bg[s.sex],...vrstvy(s).map(k=>k.img)]){const b=await createImageBitmap(await(await fetch(u)).blob());x.drawImage(b,0,0,1212,2160)}
 const a=document.createElement('a');a.href=c.toDataURL('image/jpeg',.92);a.download=nazov+'.jpg';a.click()}
return{render,moje:()=>nacitane&&moje(),predloha}};
