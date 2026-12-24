// Nahratie vlastnej fotky. Tvár sa odstraňuje tu v prehliadači, na server ide až hotový výrez bez pôvodnej fotky a bez údajov o mieste.
window.nahratie=({api,hotovo,cap,PRI,TEP,STY})=>{
const $=i=>document.getElementById(i),W=600,H=1172,cv=$('ucv'),g=cv.getContext('2d');cv.width=W;cv.height=H;
let plavky=false,src,face,rez='hlava',s0,s,x,y,kryt,drag,potvrdene,cislo=0;   // x, y = ľavý horný roh výrezu v pôvodnej fotke, s = mierka
const opt=(id,l)=>$(id).innerHTML='<option value="">Vyber</option>'+l.map(v=>`<option value="${v}">${cap(v)}</option>`).join('');
opt('uocc',PRI);opt('utemp',TEP);opt('ustyle',STY);
const CLOVEK='Na fotke je asi človek. Odfoť len samotné plávky, položené alebo na vešiaku. Fotku s človekom Martin odmietne.';
const msg=t=>$('umsg').textContent=t;

let lib;   // hľadač tváre má vyše 1 MB, preto sa sťahuje až pri prvej fotke
const detektor=()=>lib??=new Promise((ok,no)=>{const e=document.createElement('script');e.src='vendor/face-api.js';e.onload=ok;e.onerror=no;document.head.append(e)})
 .then(()=>faceapi.nets.tinyFaceDetector.loadFromUri('vendor')).catch(e=>{lib=null;throw e});
async function tvare(c){await detektor();const r=await faceapi.detectAllFaces(c,new faceapi.TinyFaceDetectorOptions({inputSize:608,scoreThreshold:.4}));
 return r.map(d=>d.box).sort((a,b)=>b.width*b.height-a.width*a.height)}

function draw(){const l=-x*s,r=l+src.width*s;g.fillStyle='#0f1d42';g.fillRect(0,0,W,H);
 // úzka fotka: okraje sa vyplnia farbou jej krajného stĺpca
 if(l>0)g.drawImage(src,2,0,1,src.height,0,-y*s,l+1,src.height*s);if(r<W)g.drawImage(src,src.width-3,0,1,src.height,r-1,-y*s,W-r+1,src.height*s);
 g.drawImage(src,l,-y*s,src.width*s,src.height*s);
 if(rez==='ciapka'){const k=+$('ukryt').value,w=kryt.w*k*s,h=kryt.h*k*s;g.fillStyle='#3a3d44';g.beginPath();g.roundRect((kryt.x-x)*s-w/2,(kryt.y-y)*s-h/2,w,h,w*.34);g.fill()}
 potvrdene=false;$('usend').textContent='Uložiť medzi moje'}
function drz(){const vw=W/s,vh=H/s;x=vw>src.width?(src.width-vw)/2:Math.min(Math.max(x,0),src.width-vw);y=vh>src.height?(rez==='cele'?(src.height-vh)/2:y):Math.min(Math.max(y,0),src.height-vh)}
// Návrh výrezu: bez hlavy sa reže tesne pod bradou, so šiltovkou ostane celá hlava a tvár sa prekryje
function navrh(){if(rez==='cele'){s0=s=Math.min(W/src.width,H/src.height);x=y=0;$('uzoom').value=1;$('lkryt').hidden=true;drz();draw();return}
 const f=face||{x:src.width*.39,y:src.height*.07,width:src.width*.22,height:src.height*.1},top=rez==='hlava'?f.y+f.height*1.1:Math.max(0,f.y-f.height*1.1),fx=f.x+f.width/2;
 s0=s=H/(src.height-top);y=top;x=fx-W/s/2;kryt={x:fx,y:f.y+f.height*.46,w:f.width*.96,h:f.height*.98};$('uzoom').value=1;$('ukryt').value=1;$('lkryt').hidden=rez!=='ciapka';
 $('urez').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.w===rez));drz();draw()}

$('ufile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const moje=++cislo;msg('Pripravujem fotku…');$('uedit').hidden=true;
 const u=URL.createObjectURL(f);
 try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,2000/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=i.naturalWidth*k;c.height=i.naturalHeight*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);if(moje!==cislo)return;src=c}
 catch{msg('Túto fotku neviem otvoriť. Skús inú, najlepšie JPG.');return}finally{URL.revokeObjectURL(u)}
 msg(plavky?'Kontrolujem fotku…':'Hľadám tvár…');face=null;let t='Tvár som našiel. Skontroluj náhľad a prípadne ho posuň prstom.';
 try{face=(await tvare(src))[0]||null;if(!face)t='Tvár som nenašiel. Posuň fotku sám tak, aby tvár nebolo vidno.'}catch{t='Hľadanie tváre sa nenačítalo. Posuň fotku sám tak, aby tvár nebolo vidno.'}
 if(moje!==cislo||!$('up').open)return;
 if(plavky)t=face?CLOVEK:'Skontroluj náhľad. Má na ňom byť len samotný kus.';
 rez=plavky?'cele':'hlava';$('uedit').hidden=false;navrh();msg(t)});
$('urez').addEventListener('click',e=>{if(!e.target.dataset.w)return;rez=e.target.dataset.w;navrh();msg(rez==='ciapka'?'Kryt sa dá prstom posunúť. Musí zakryť celú tvár.':'Hlava je odrezaná pod bradou. Fotku môžeš posunúť.')});
// priblíženie drží hornú hranu, aby sa do výrezu nevrátila tvár
$('uzoom').addEventListener('input',e=>{const cx=x+W/s/2;s=s0*e.target.value;x=cx-W/s/2;drz();draw()});
$('ukryt').addEventListener('input',draw);
const posun=(dx,dy,k)=>{if(k){kryt.x+=dx;kryt.y+=dy}else{x-=dx;y-=dy;drz()}draw()};
cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect(),q=W/r.width,px=(e.clientX-r.left)*q/s+x,py=(e.clientY-r.top)*q/s+y,k=+$('ukryt').value*.6;
 drag={q,k:rez==='ciapka'&&Math.abs(px-kryt.x)<kryt.w*k&&Math.abs(py-kryt.y)<kryt.h*k,X:e.clientX,Y:e.clientY};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!drag)return;posun((e.clientX-drag.X)*drag.q/s,(e.clientY-drag.Y)*drag.q/s,drag.k);drag.X=e.clientX;drag.Y=e.clientY});
for(const t of['pointerup','pointercancel'])cv.addEventListener(t,()=>drag=null);
cv.addEventListener('keydown',e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();posun(d[0]*8/s,d[1]*8/s,rez==='ciapka')});

$('uform').addEventListener('submit',async e=>{e.preventDefault();const b=$('usend');if(b.disabled||$('uedit').hidden)return;b.disabled=true;
 try{if(!potvrdene){msg(plavky?'Kontrolujem fotku…':'Kontrolujem, či tvár nevidno…');let t;try{t=(await tvare(cv)).length}catch{t=-1}
   if(t){potvrdene=true;b.textContent=plavky?'Človek tam nie je, uložiť':'Tvár nevidno, uložiť';msg(plavky?(t>0?CLOVEK:'Automatická kontrola nefunguje. Pozri si náhľad ešte raz a potvrď, že na ňom nie je človek.'):t>0?'Pozor, na náhľade je asi stále tvár, tvoja alebo niekoho v pozadí. Uprav výrez. Ak tam žiadna nie je, ulož to.':'Automatická kontrola nefunguje. Pozri si náhľad ešte raz a potvrď, že tvár nevidno.');return}}
  msg('Ukladám…');
  await api('photo_add',{name:$('uname').value,sex:$('usex').value,occ:plavky?'plávky':$('uocc').value,temp:plavky?'25+ °C':$('utemp').value,style:$('ustyle').value,adult:$('uvek').checked,consent:$('usuhlas').checked,b64:cv.toDataURL('image/jpeg',.88).split(',')[1]});
  $('up').close();await hotovo()}
 catch(x){msg(x.status?x.message:'Fotka sa neuložila. Skontroluj internet a skús to znova.')}finally{b.disabled=false}});
// po zavretí nesmie pôvodná fotka ostať ani v pamäti stránky
$('up').addEventListener('close',()=>{cislo++;src=face=null;g.clearRect(0,0,W,H);cv.width=W;$('uform').reset();$('uedit').hidden=true;msg('')});
$('uzavri').addEventListener('click',()=>$('up').close());
// plávky: fotí sa len samotný kus bez človeka, kategória aj teplota sú dané
return(p=false)=>{plavky=p;document.querySelectorAll('#up [data-pre]').forEach(e=>{const n=e.dataset.pre!==(p?'plavky':'outfit');e.hidden=n;if(e.matches('select'))e.disabled=n;e.querySelectorAll('select,input').forEach(i=>i.disabled=n)});$('up').showModal();$('up').scrollTop=0}};
