{
const $=s=>document.querySelector(s);
const LS={get(k,d){try{const v=localStorage.getItem('sq_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('sq_'+k,JSON.stringify(v));return true}catch(e){return false}}};
const use=()=>Promise.resolve(null);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
const TIERS=[
 {min:90,name:'Purple sector',col:'#b14bff'},
 {min:70,name:'Green sector',col:'#2fd35a'},
 {min:45,name:'Yellow sector',col:'#ffd23f'},
 {min:25,name:'Lock-up',col:'#ff8a3d'},
 {min:0,name:'Spin!',col:'#ff3b3b'}];
const tierOf=s=>TIERS.find(t=>s>=t.min);
const BASE=81.0,SWING=1.0;
const RIVALS=[['R. Vance','#3fa7ff',80.104],['K. Moreau','#ff8a3d',80.287],['T. Okafor','#2fd35a',80.395],['L. Brandt','#c8c8d0',80.561],['S. Ito','#ff5fa2',80.748],['M. Castell','#ffd23f',80.903],['J. Lindqvist','#7a5cff',81.122],['A. Petrov','#00d1c1',81.390],['D. Silva','#b0703a',81.766]];
const PALETTE=['#ff3b3b','#3fa7ff','#2fd35a','#ffd23f','#ff8a3d','#b14bff','#ff5fa2','#00d1c1'];
const safeCol=c=>PALETTE.includes(c)?c:'#c8c8d0';
const fmt=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+s.toFixed(3).padStart(6,'0')};
const sgn=d=>(d>0?'+':d<0?'−':'±')+Math.abs(d).toFixed(3);
const secDelta=(score,n)=>(50-score)/50*SWING/n;
const clampInt=(v,a,b,d)=>{v=Math.round(+v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d};
const DIFF=[null,
 ['Intro','Basic definitions and facts stated directly in the notes.','Level 1 (intro): ask about basic definitions, terms and facts stated directly and plainly in the notes. Multiple-choice distractors should be clearly wrong to anyone who read the notes.'],
 ['Easy','Straightforward recall with a little explanation.','Level 2 (easy): straightforward recall plus simple "what does X do" explanations. Distractors are plausible but distinguishable with basic knowledge.'],
 ['Standard','Typical exam level: understanding, not just memory.','Level 3 (standard): typical exam questions testing understanding of how and why, not only memory. Distractors reflect common misconceptions.'],
 ['Hard','Applying ideas, multi-step reasoning, comparisons.','Level 4 (hard): application to new situations, multi-step reasoning, comparing or contrasting concepts, cause and effect chains. Distractors are close and require careful reasoning to rule out.'],
 ['Expert','Synthesis across topics, edge cases, subtle traps.','Level 5 (expert): synthesis across different sections of the notes, edge cases, exceptions, and subtle distinctions. Distractors are very close, each tempting for a specific subtle misunderstanding. Still answerable from the notes.']];

/* ---------- Built-in engine (no outside AI) ---------- */
let engine='local';
async function genQuestions({notes,n,diff,fmtv,mode}){await sleep(150);return Pit.makeQuestions(notes,{n,diff,fmtv,mode})}
async function grade(q,ans){await sleep(200);return Pit.grade(q,ans)}
function errText(e){return (e&&e.message)||'Something went wrong.'}
/* ---------- Circuit (8-bit) ---------- */
const cv=$('#scene'),ctx=cv.getContext('2d');const lo=document.createElement('canvas'),lx=lo.getContext('2d');const bg=document.createElement('canvas'),bx=bg.getContext('2d');
let W=0,H=0,LW=0,LH=0,path=[],cum=[],total=1,tw=8,ready=false;
const PTS=[[.28,.86],[.5,.88],[.68,.84],[.8,.74],[.9,.58],[.9,.36],[.82,.18],[.68,.12],[.58,.22],[.52,.42],[.42,.5],[.34,.36],[.28,.16],[.14,.12],[.06,.3],[.07,.6],[.13,.8]];
function rng(seed){return()=>((seed=(seed*16807)%2147483647)-1)/2147483646}
function size(){const r=cv.getBoundingClientRect();if(!r.width)return;W=r.width;H=r.height;const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  const ps=Math.max(2.5,Math.min(5,W/220));LW=Math.round(W/ps);LH=Math.round(H/ps);lo.width=bg.width=LW;lo.height=bg.height=LH;build();ready=true}
function at(s){s=((s%1)+1)%1;const d=s*total;let a_=0,hi=cum.length-1;while(a_<hi){const m=(a_+hi+1)>>1;if(cum[m]<=d)a_=m;else hi=m-1}
  const i=a_,j=(i+1)%path.length,seg=(j?cum[j]:total)-cum[i]||1,t=(d-cum[i])/seg,a=path[i],b=path[j];
  return {x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,a:Math.atan2(b[1]-a[1],b[0]-a[0])}}
function build(){
  const mx=LW*.05,my=LH*.08;const P=PTS.map(([x,y])=>[mx+x*(LW-2*mx),my+y*(LH-2*my)]);const n=P.length;path=[];
  for(let i=0;i<n;i++){const p0=P[(i-1+n)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n];
    for(let k=0;k<20;k++){const t=k/20,t2=t*t,t3=t2*t;path.push([0,1].map(j=>.5*(2*p1[j]+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3)))}}
  cum=[0];for(let i=1;i<path.length;i++)cum.push(cum[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  total=cum[cum.length-1]+Math.hypot(path[0][0]-path[path.length-1][0],path[0][1]-path[path.length-1][1]);
  tw=Math.max(7,Math.round(Math.min(LW*.05,LH*.09)));
  bx.imageSmoothingEnabled=false;
  for(let y=0;y<LH;y+=4)for(let x=0;x<LW;x+=4){bx.fillStyle=((x+y)/4)%2?'#2f8a3e':'#2a7d38';bx.fillRect(x,y,4,4)}
  const trace=c=>{c.beginPath();path.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath()};
  bx.lineJoin='round';bx.lineCap='butt';
  bx.strokeStyle='#d9cfa0';bx.lineWidth=tw+8;trace(bx);bx.stroke();
  bx.strokeStyle='#ffffff';bx.lineWidth=tw+3;trace(bx);bx.stroke();
  bx.setLineDash([3,3]);bx.strokeStyle='#e0262e';trace(bx);bx.stroke();bx.setLineDash([]);
  bx.strokeStyle='#4b4b58';bx.lineWidth=tw;trace(bx);bx.stroke();
  bx.setLineDash([2,4]);bx.strokeStyle='#5e5e6c';bx.lineWidth=1;trace(bx);bx.stroke();bx.setLineDash([]);
  const s0=at(0);bx.save();bx.translate(s0.x,s0.y);bx.rotate(s0.a);
  for(let i=-Math.ceil(tw/2);i<Math.ceil(tw/2);i++)for(let j=0;j<2;j++){bx.fillStyle=(i+j)%2?'#000':'#fff';bx.fillRect(j-1,i,1,1)}
  const off=tw/2+7;bx.fillStyle='#5a5a6a';bx.fillRect(-16,-off-7,40,7);bx.fillStyle='#38384a';bx.fillRect(-16,-off-9,40,2);
  const R=rng(7);const cols=['#ff3b3b','#ffd23f','#3fa7ff','#fff','#ff8a3d','#2fd35a'];for(let x=-15;x<23;x+=2)for(let y=-off-6;y<-off-1;y+=2){bx.fillStyle=cols[Math.floor(R()*cols.length)];bx.fillRect(x,y,1,1)}
  bx.restore();
  const T=rng(42);let placed=0;for(let k=0;k<400&&placed<30;k++){const x=Math.floor(T()*LW),y=Math.floor(T()*LH);let md=1e9;for(let i=0;i<path.length;i+=3)md=Math.min(md,Math.hypot(path[i][0]-x,path[i][1]-y));
    const g0=at(0),dsg=Math.hypot(g0.x-x,g0.y-y);if(md<tw+6||dsg<28||x<3||y<3||x>LW-5||y>LH-5)continue;placed++;
    bx.fillStyle='#173f1f';bx.fillRect(x+1,y+2,4,3);bx.fillStyle='#1f5e2a';bx.fillRect(x,y,4,4);bx.fillStyle='#3aa04a';bx.fillRect(x+1,y,2,1);bx.fillStyle='#6b4423';bx.fillRect(x+1,y+4,2,1)}
}
const ro=new ResizeObserver(size);ro.observe(cv);
const CAR=['.KK...KK.','RRRRRRRRW','WRRRYRRRW','RRRRRRRRW','.KK...KK.'];
function car(x,y,a,body,alpha=1){
  lx.save();lx.globalAlpha=alpha;lx.translate(Math.round(x),Math.round(y));lx.rotate(a);
  CAR.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='.')return;lx.fillStyle=ch==='K'?'#0b0b10':ch==='W'?'#ffffff':ch==='Y'?'#ffd23f':body;lx.fillRect(c-4.5,r-2.5,1,1)}));
  lx.restore();
}
const S={cars:[],parts:[],done:[],lastPuff:0,N:0,i:-1};
const mkCar=(key,color,me)=>({key,color,me,s:0,k:0,drive:null,queue:[]});
function resetCars(list,N){S.cars=list;S.done=[];S.parts=[];S.N=N||0;S.i=-1}
resetCars([mkCar('me','#ff3b3b',true)],0);
function startDrive(c,score,ghost){
  const N=S.N||1,i=c.k,tg=1500,spin=score<25,dur=spin?tg*1.4:tg*(1+(50-score)/50*.35);
  c.drive={s0:i/N,s1:(i+1)/N,score,t0:performance.now(),tg,dur,total:spin?dur+900:dur,spin,lock:score>=25&&score<45,ghost:!!ghost};
  return new Promise(r=>{c.drive.res=r});
}
function puff(x,y,c,n,sp){for(let k=0;k<n;k++)S.parts.push({x,y,vx:(Math.random()-.5)*sp,vy:(Math.random()-.5)*sp,life:.5+Math.random()*.5,c,sz:Math.random()<.5?1:2})}
const LANES=[0,-1.8,1.8,-3.4,3.4,-.9,.9,-2.6,2.6];
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!ready){requestAnimationFrame(frame);return}
  lx.clearRect(0,0,LW,LH);lx.drawImage(bg,0,0);
  const N=S.N||1;
  S.done.forEach((col,k)=>{if(!col)return;lx.strokeStyle=col;lx.lineWidth=2;lx.beginPath();for(let s=k/N;s<=(k+1)/N+1e-9;s+=.002){const p=at(s);s===k/N?lx.moveTo(p.x,p.y):lx.lineTo(p.x,p.y)}lx.stroke()});
  if(S.N)for(let k=1;k<S.N;k++){const p=at(k/S.N),nx=-Math.sin(p.a),ny=Math.cos(p.a);const on=k===S.i+1&&Math.floor(now/300)%2;
    lx.fillStyle=on?'#ffd23f':'#e8e8f0';lx.fillRect(Math.round(p.x-nx*(tw/2+4)),Math.round(p.y-ny*(tw/2+4)),2,2)}
  const draws=[],ghosts=[];const solo=S.cars.length===1;const lscale=Math.min(1,(tw/2-1.5)/3.4);
  S.cars.forEach((c,idx)=>{
    if(!c.drive&&c.queue.length&&c.k<(S.N||1))startDrive(c,c.queue.shift(),false);
    const lane=solo?1.5:LANES[idx%LANES.length]*lscale;let px,py,pa;
    if(c.drive){
      const d=c.drive,e=now-d.t0,{s0,s1}=d;let p,spinA=0,slide=0;
      if(d.spin){const half=d.dur/2;if(e<half)p=e/d.dur;else if(e<half+900){p=.5;const k=(e-half)/900;spinA=k*Math.PI*4;slide=Math.sin(k*Math.PI)*(tw*.6);if(Math.random()<.6){const q=at(s0+(s1-s0)*.5);puff(q.x,q.y,'#d8d8e0',1,30)}}else p=(e-900)/d.dur}
      else p=e/d.dur;
      p=Math.min(1,p);c.s=s0+(s1-s0)*p;
      const pg=Math.min(1,e/d.tg);if(d.ghost){const g=at(s0+(s1-s0)*pg);ghosts.push(g)}
      const q=at(c.s),nx=-Math.sin(q.a),ny=Math.cos(q.a);px=q.x+nx*(lane+slide);py=q.y+ny*(lane+slide);pa=q.a+spinA;
      if(d.score>=90&&p<1&&Math.random()<.8)S.parts.push({x:px-Math.cos(q.a)*5,y:py-Math.sin(q.a)*5,vx:-Math.cos(q.a)*20,vy:-Math.sin(q.a)*20,life:.35,c:Math.random()<.5?'#b14bff':'#fff',sz:1});
      if(d.lock&&e<350&&Math.random()<.7)puff(px,py,'#cfe4ff',1,25);
      if(p>=1&&(!d.ghost||pg>=1)&&e>Math.max(d.ghost?d.tg:0,d.total)+250){c.drive=null;c.s=s1;c.k++;d.res&&d.res()}
    }else{const q=at(c.s),nx=-Math.sin(q.a),ny=Math.cos(q.a);const shake=c.me?Math.floor(now/60)%2*.5:0;px=q.x+nx*lane;py=q.y+ny*lane+shake;pa=q.a;
      if(c.me&&now-S.lastPuff>180){S.lastPuff=now;S.parts.push({x:px-Math.cos(pa)*6,y:py-Math.sin(pa)*6,vx:-Math.cos(pa)*8+(Math.random()-.5)*6,vy:-Math.sin(pa)*8+(Math.random()-.5)*6,life:.6,c:'#8a8aa0',sz:1})}}
    draws.push([c.me?1:0,px,py,pa,c.color]);
  });
  for(const g of ghosts){const nx=-Math.sin(g.a),ny=Math.cos(g.a);car(g.x-nx*1.5,g.y-ny*1.5,g.a,'#b14bff',.55)}
  S.parts=S.parts.filter(p=>(p.life-=dt)>0);
  for(const p of S.parts){p.x+=p.vx*dt;p.y+=p.vy*dt;lx.globalAlpha=Math.min(1,p.life*2);lx.fillStyle=p.c;lx.fillRect(Math.round(p.x),Math.round(p.y),p.sz,p.sz)}lx.globalAlpha=1;
  draws.sort((a,b)=>a[0]-b[0]).forEach(([,x,y,a,col])=>car(x,y,a,col));
  ctx.imageSmoothingEnabled=false;ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(lo,0,0,cv.width,cv.height);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
function callout(text,col){const c=$('#callout');c.textContent=text;c.style.color=col;c.classList.remove('show');void c.offsetWidth;c.classList.add('show')}

/* ---------- Notes input ---------- */
let files=[];
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('Could not load a file reader.'));document.head.appendChild(s)})}
let pdfReady=null;
function pdfLib(){if(!pdfReady)pdfReady=loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js').then(()=>loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js')).then(()=>{pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';return pdfjsLib});return pdfReady}
async function readFile(f){const n=f.name.toLowerCase();
  if(n.endsWith('.pdf')){const lib=await pdfLib();const doc=await lib.getDocument({data:new Uint8Array(await f.arrayBuffer()),verbosity:0,isEvalSupported:false}).promise;let out='';for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i);const tc=await p.getTextContent();let line='',lastY=null;for(const it of tc.items){const y=it.transform?Math.round(it.transform[5]):null;if(lastY!=null&&y!=null&&Math.abs(y-lastY)>2&&line.trim()){out+=line.trim()+'\n';line=''}line+=it.str+(it.hasEOL?'\n':' ');lastY=y}out+=line.trim()+'\n\n'}return out}
  if(n.endsWith('.docx')){if(!window.mammoth)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');return (await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value}
  return await f.text()}
async function addFiles(list){for(const f of list){setStatus('#setupStatus','Reading '+f.name+'…');
  try{const t=(await readFile(f)).replace(/[ \t]+/g,' ').trim();if(!t)throw new Error('No text found in '+f.name+' (scanned PDFs need text, not images).');files.push({name:f.name,text:t})}
  catch(e){setStatus('#setupStatus',e.message||('Could not read '+f.name),true);renderChips();changed();return}}
  setStatus('#setupStatus','');if(!$('#raceName').value.trim()&&files.length)$('#raceName').value=files[0].name.replace(/\.[^.]+$/,'').slice(0,60);renderChips();changed()}
function renderChips(){const box=$('#chips');box.textContent='';files.forEach((f,i)=>{const c=el('span','chip');const s=el('span',null,f.name+' · '+f.text.length.toLocaleString()+' chars');
  const b=el('button',null,'×');b.type='button';b.setAttribute('aria-label','Remove '+f.name);b.onclick=()=>{files.splice(i,1);renderChips();changed()};c.append(s,b);box.append(c)});updateCount()}
const notesText=()=>[...files.map(f=>'## '+f.name+'\n'+f.text),$('#paste').value.trim()].filter(Boolean).join('\n\n');
let editing=true;
function renderNotesCard(){
  const n=notesText().length,has=n>=80;const showSum=!!LIB.cur&&has&&!editing;
  $('#noteSum').hidden=!showSum;$('#editor').hidden=showSum;
  $('#doneBtn').hidden=!has;
  if(!$('#pasteWrap').hidden||!$('#paste').value.trim())$('#pasteToggle').hidden=!$('#pasteWrap').hidden;else{$('#pasteWrap').hidden=false;$('#pasteToggle').hidden=true}
  if(showSum){$('#sumName').textContent=$('#raceName').value.trim()||'Untitled race';
    const fl=files.length,parts=[];if(fl)parts.push(fl+' file'+(fl===1?'':'s'));if($('#paste').value.trim())parts.push('pasted text');parts.push((n>=1000?Math.round(n/1000)+'k':n)+' characters');
    $('#sumMeta').textContent=parts.join(' · ')}
}
function updateCount(){$('#chars').textContent=notesText().length.toLocaleString()+' characters of notes';renderNotesCard()}
const drop=$('#drop'),fin=$('#file');
drop.onclick=()=>fin.click();drop.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fin.click()}};
fin.onchange=()=>{addFiles([...fin.files]);fin.value=''};
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');addFiles([...e.dataTransfer.files])};
$('#paste').oninput=()=>{updateCount();changed()};
$('#raceName').oninput=changed;
const SAMPLE=`Sample notes: Photosynthesis (Biology 101, week 4)

Overview
Photosynthesis converts light energy into chemical energy stored in glucose.
Overall equation: 6CO2 + 6H2O + light -> C6H12O6 + 6O2.
Photosynthesis happens in chloroplasts and has two stages: the light-dependent reactions and the Calvin cycle.

Chloroplast structure
The thylakoid membranes hold chlorophyll and run the light-dependent reactions.
The stroma is the fluid around the thylakoids, where the Calvin cycle runs.
Chlorophyll absorbs mostly red and blue light and reflects green light, which is why leaves look green.

Light-dependent reactions
The light-dependent reactions capture light energy and turn it into ATP and NADPH.
Photons excite electrons in chlorophyll, first in Photosystem II and then in Photosystem I.
Water is split (photolysis) to replace the lost electrons, which releases oxygen as a by-product.
The electron transport chain pumps H+ into the thylakoid space, and ATP synthase uses this gradient to make ATP.

Calvin cycle
The Calvin cycle uses ATP and NADPH from the light-dependent reactions to build sugar from CO2.
The enzyme RuBisCO fixes CO2 onto RuBP in the first step of the cycle.
The products are reduced to G3P, and some G3P leaves the cycle to make glucose.
The rest of the G3P is used to regenerate RuBP so the cycle can continue.

How the stages are linked
The light-dependent reactions supply ATP and NADPH to the Calvin cycle.
The Calvin cycle returns ADP and NADP+ so the light-dependent reactions can keep running.
Without light, ATP and NADPH run out and the Calvin cycle stops.

Limiting factors
The rate of photosynthesis is limited by light intensity, CO2 concentration and temperature.
Increasing light intensity raises the rate until another factor becomes limiting.
Temperature affects the rate because the Calvin cycle depends on enzymes such as RuBisCO.

Photorespiration
In hot, dry conditions, stomata close to save water, so CO2 in the leaf falls.
RuBisCO then binds oxygen instead of CO2, which wastes energy; this is called photorespiration.
C4 and CAM plants reduce photorespiration by concentrating CO2 before the Calvin cycle.

Summary
Photosynthesis stores light energy as chemical energy in glucose.
The light-dependent reactions make ATP and NADPH and release oxygen.
The Calvin cycle uses that ATP and NADPH to fix CO2 into sugar.`;
$('#pasteToggle').onclick=()=>{$('#pasteWrap').hidden=false;renderNotesCard();$('#paste').focus()};
$('#editBtn').onclick=()=>{editing=true;renderNotesCard();$('#raceName').focus()};
$('#doneBtn').onclick=async()=>{clearTimeout(LIB.timer);await saveNow();editing=false;renderNotesCard()};
$('#sampleBtn').onclick=()=>{$('#pasteWrap').hidden=false;$('#paste').value=SAMPLE;if(!$('#raceName').value.trim())$('#raceName').value='Sample: Photosynthesis';updateCount();changed()};

/* ---------- Race library (saved notes) ---------- */
const LIB={mode:'local',db:null,uid:null,races:[],cur:null,timer:0,saving:false,again:false};
const MAXBYTES=230000;
function snapshotRace(){return {name:($('#raceName').value.trim()||'Untitled race').slice(0,60),files:files.map(f=>({name:String(f.name).slice(0,120),text:f.text})),paste:$('#paste').value,updated:Date.now()}}
function fits(r){try{return new TextEncoder().encode(JSON.stringify(r)).length<=MAXBYTES}catch(e){return false}}
async function storePut(id,r){
  if(LIB.mode==='account'){try{await LIB.db.collection('data/users/'+LIB.uid).doc(id).set(r);return 'account'}catch(e){if(e&&e.code==='invalid_argument'&&fits(r)){LIB.mode='local';libNote()}else if(!(e&&e.code==='invalid_argument'))throw e}}
  const all=LS.get('races',{});all[id]=r;if(!LS.set('races',all))throw new Error('This browser is out of space for saved notes.');return 'local'}
async function storeDel(id){if(LIB.mode==='account'){try{await LIB.db.collection('data/users/'+LIB.uid).doc(id).delete()}catch(e){}}const all=LS.get('races',{});delete all[id];LS.set('races',all)}
async function storeList(){
  const local=LS.get('races',{});let list=Object.entries(local).map(([id,r])=>({id,...r}));
  if(LIB.mode==='account'){
    const snap=await Promise.race([LIB.db.collection('data/users/'+LIB.uid).get(),sleep(10000).then(()=>{throw new Error('timeout')})]);
    const acc=snap.docs.filter(d=>d.exists&&d.id.startsWith('race-')).map(d=>({id:d.id,...d.data()}));
    const ids=new Set(acc.map(r=>r.id));
    for(const r of list)if(!ids.has(r.id)){const {id,...body}=r;try{await LIB.db.collection('data/users/'+LIB.uid).doc(id).set(body);acc.push(r)}catch(e){acc.push(r)}}
    list=acc;
  }
  return list.filter(r=>r&&typeof r.name==='string').sort((a,b)=>(b.updated||0)-(a.updated||0));
}
function libNote(){$('#libNote').textContent=LIB.mode==='account'?'Races save to your account automatically.':'Races save in this browser automatically.'}
function renderLib(){
  const s=$('#raceSel');s.textContent='';
  const nw=el('option',null,LIB.races.length?'New race (not saved yet)':'New race');nw.value='';s.append(nw);
  LIB.races.forEach(r=>{const nc=(r.files||[]).reduce((a,f)=>a+String(f.text||'').length,0)+String(r.paste||'').length;const o=el('option',null,r.name+' · '+(nc>=1000?Math.round(nc/1000)+'k':nc)+' chars');o.value=r.id;s.append(o)});
  s.value=LIB.cur||'';$('#delRace').disabled=!LIB.cur;renderNotesCard();
}
function loadRace(id){
  const r=LIB.races.find(x=>x.id===id);LIB.cur=r?r.id:null;LS.set('cur',LIB.cur);
  files=r?(r.files||[]).filter(f=>f&&typeof f.text==='string').map(f=>({name:String(f.name||'notes'),text:f.text})):[];
  $('#paste').value=r?String(r.paste||''):'';$('#raceName').value=r?r.name:'';
  $('#saveState').textContent='';editing=!r||notesText().length<80;renderChips();renderLib();
}
function changed(){clearTimeout(LIB.timer);LIB.timer=setTimeout(saveNow,700)}
async function saveNow(){
  if(notesText().length<80&&!LIB.cur)return;
  if(LIB.saving){LIB.again=true;return}
  LIB.saving=true;const r=snapshotRace();
  if(!fits(r)){$('#saveState').textContent='Notes too large to save (still usable now)';LIB.saving=false;return}
  const id=LIB.cur||('race-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));
  $('#saveState').textContent='Saving…';
  try{await storePut(id,r);LIB.cur=id;LS.set('cur',id);const i=LIB.races.findIndex(x=>x.id===id);const full={id,...r};if(i>=0)LIB.races[i]=full;else LIB.races.unshift(full);renderLib();$('#saveState').textContent='Saved'}
  catch(e){$('#saveState').textContent='Not saved: '+(e.message||'storage unavailable')}
  LIB.saving=false;if(LIB.again){LIB.again=false;saveNow()}
}
$('#raceSel').onchange=async e=>{const want=e.target.value||null;clearTimeout(LIB.timer);if(LIB.cur)await saveNow();loadRace(want)};
$('#newRace').onclick=async()=>{clearTimeout(LIB.timer);if(LIB.cur)await saveNow();loadRace(null);$('#pasteWrap').hidden=true;renderNotesCard();$('#raceName').focus()};
let delArm=0;
$('#delRace').onclick=async()=>{if(!LIB.cur)return;const b=$('#delRace');
  if(Date.now()-delArm>3000){delArm=Date.now();b.textContent='Sure?';setTimeout(()=>{b.textContent='Delete'},3000);return}
  delArm=0;b.textContent='Delete';const id=LIB.cur;clearTimeout(LIB.timer);await storeDel(id);LIB.races=LIB.races.filter(r=>r.id!==id);loadRace(null)};
(async()=>{
  const [d,u]=await Promise.all([use('db'),use('user')]);
  if(d&&u){try{const id=await u.id();if(id){LIB.db=d;LIB.uid=id;LIB.mode='account'}}catch(e){}}
  try{LIB.races=await storeList()}catch(e){LIB.mode='local';try{LIB.races=await storeList()}catch(e2){LIB.races=[]}}
  libNote();const cur=LS.get('cur',null);
  if(!notesText()&&cur&&LIB.races.some(r=>r.id===cur))loadRace(cur);else renderLib();
})();

/* ---------- Solo settings ---------- */
const nq=$('#nq'),secs=$('#secs');nq.value=LS.get('nq',10);secs.value=LS.get('secs',30);let diffv=clampInt(LS.get('diff',3),1,5,3);
const diffEl=$('#diff');diffEl.value=diffv;diffEl.oninput=()=>{diffv=clampInt(diffEl.value,1,5,3);syncSet()};let mode=LS.get('mode','mixed'),fmtv=LS.get('fmt','written');
const syncSet=()=>{$('#nqV').textContent=nq.value;$('#secsV').textContent=secs.value;$('#diffV').textContent=diffv+' · '+DIFF[diffv][0];$('#diffD').textContent=DIFF[diffv][1];
  document.querySelectorAll('#mode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===mode));document.querySelectorAll('#fmt button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===fmtv));
  LS.set('nq',+nq.value);LS.set('secs',+secs.value);LS.set('diff',diffv);LS.set('mode',mode);LS.set('fmt',fmtv)};
nq.oninput=secs.oninput=syncSet;document.querySelectorAll('#mode button').forEach(b=>b.onclick=()=>{mode=b.dataset.v;syncSet()});document.querySelectorAll('#fmt button').forEach(b=>b.onclick=()=>{fmtv=b.dataset.v;syncSet()});syncSet();
function setStatus(sel,t,err){const s=$(sel);s.textContent=t;s.classList.toggle('err',!!err)}

/* ---------- Views & tabs ---------- */
let tab='solo';
const show=id=>{['setup','room','play','end'].forEach(s=>$('#'+s).hidden=s!==id);$('#tabs').hidden=id!=='setup';document.body.dataset.view=id};
let mpRole=LS.get('mpRole','join')==='host'?'host':'join';
function layout(){const notes=tab==='solo'||mpRole==='host';$('#notesCol').hidden=!notes;$('#setupGrid').classList.toggle('one',!notes);
  document.querySelectorAll('#mpRole button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===mpRole));$('#joinPane').hidden=mpRole!=='join';$('#hostPane').hidden=mpRole!=='host';
  const join=tab==='mp'&&mpRole==='join';$('#step2n').hidden=join;$('#step2h').textContent=tab==='solo'?'Race setup':join?'Multiplayer':'Host settings'}
function setTab(t){tab=t;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===t));$('#soloSet').hidden=t!=='solo';$('#mpSet').hidden=t!=='mp';LS.set('tab',t);layout();if(t==='mp'&&window.__mpReady)openLobby()}
document.querySelectorAll('#mpRole button').forEach(b=>b.onclick=()=>{mpRole=b.dataset.v;LS.set('mpRole',mpRole);setStatus('#mpMsg','');layout()});
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
setTab(LS.get('tab','solo')==='mp'?'mp':'solo');
const SEG=20;$('#bar').innerHTML='<i></i>'.repeat(SEG);
function drawBar(left,totalMs){$('#clock').textContent=Math.ceil(left/1000)+'s';const on=Math.ceil(left/totalMs*SEG);document.querySelectorAll('#bar i').forEach((x,k)=>x.classList.toggle('off',k>=on));
  const low=left<5000;$('#clock').classList.toggle('low',low);$('#bar').classList.toggle('low',low)}
function hudLabels(mp){$('#hDelL').textContent=mp?'Gap to leader':'Delta to pole';$('#hPosL').textContent=mp?'Race position':'Grid position'}
function showResult(q,res,d){
  const t=tierOf(res.score);const b=$('#rBadge');b.textContent=t.name;b.style.background=t.col;
  const rd=$('#rDel');rd.textContent=sgn(d)+'s';rd.style.color=d<=0?'#2fd35a':'#ff3b3b';
  $('#rScore').textContent=q.mc?(res.score>=80?'correct':'incorrect'):(res.ungraded?'not graded':'graded '+res.score+'/100'+(res.by==='local'?' · built-in marker':''));
  $('#rFeed').textContent=res.feedback;$('#rMiss').textContent=res.missed?(q.mc?res.missed:'Missing: '+res.missed):'';
  $('#rModel').textContent=res.explain||q.ideal;requestAnimationFrame(()=>{try{$('#result').scrollIntoView({block:'nearest',behavior:'smooth'})}catch(e){}});$('#rModelL').textContent=q.mc?'Why':(res.explain?'The correct answer':'A strong answer');$('#result').hidden=false;
}

/* ---------- Solo game ---------- */
const game={qs:[],i:0,res:[],delta:0,timer:0,deadline:0,busy:false,rivals:[],diff:3,secs:30};
const lapTime=()=>BASE+game.delta;
function hud(){
  $('#hSec').textContent=Math.min(game.i+1,game.qs.length)+'/'+game.qs.length;
  const t=lapTime(),pole=game.rivals[0].time,d=t-pole;
  $('#hLap').textContent=fmt(t);const hd=$('#hDel');hd.textContent=sgn(d);hd.style.color=d<=0?'#b14bff':d<.3?'#2fd35a':d<.7?'#ffd23f':'#ff3b3b';
  $('#hPos').textContent='P'+(game.rivals.filter(r=>r.time<t).length+1);
}
async function startGame(){
  clearTimeout(LIB.timer);const notes=notesText();
  if(notes.length<80){setStatus('#setupStatus','Add some notes first: upload a file, paste text, or try the sample notes.',true);return}
  saveNow();MP.lastWasMp=false;
  const n=+nq.value,t=+secs.value;const btn=$('#startBtn');btn.disabled=true;
  setStatus('#setupStatus','Warming the tyres: writing '+n+' question'+(n>1?'s':'')+' from your notes…');
  try{
    const eng=engine;const qs=await genQuestions({notes,n,secs:t,diff:diffv,fmtv,mode,eng});if(eng!=='local')Pit.prime(notes);
    const rivals=RIVALS.map(([name,col,time])=>({name,col,time:+(time+(Math.random()-.5)*.06).toFixed(3)})).sort((a,b)=>a.time-b.time);
    Object.assign(game,{qs,i:0,res:[],delta:0,secs:t,rivals,diff:diffv,eng});
    resetCars([mkCar('me','#ff3b3b',true)],qs.length);hudLabels(false);
    $('#standings').hidden=true;$('#quitBtn').textContent='Box, box';
    setStatus('#setupStatus','');show('play');nextQ();
  }catch(e){setStatus('#setupStatus',errText(e),true)}
  finally{btn.disabled=false}
}
$('#startBtn').onclick=startGame;
function nextQ(){
  const q=game.qs[game.i];S.i=game.i;
  $('#qnum').textContent='Sector '+(game.i+1)+' of '+game.qs.length+(q.mc?' · multiple choice':'');$('#qText').textContent=q.q;hud();
  $('#writeBox').hidden=q.mc;$('#mcBox').hidden=!q.mc;$('#fireBtn').hidden=q.mc;$('#nextBtn').hidden=false;$('#nextHint').textContent='Press Enter for the next sector';
  $('#keyHint').textContent=q.mc?'Press 1–4 or A–D to choose':'Ctrl/⌘ + Enter to send it';
  $('#result').hidden=true;setStatus('#playStatus','');
  if(q.mc){const box=$('#opts');box.textContent='';q.options.forEach((t,k)=>{const b=el('button','opt');b.type='button';b.append(el('span','k','ABCD'[k]||String(k+1)),el('span',null,t));b.onclick=()=>fire(false,k);box.append(b)});box.firstChild.focus({preventScroll:true})}
  else{const a=$('#ans');a.value='';a.disabled=false;$('#fireBtn').disabled=false;a.focus({preventScroll:true})}
  game.deadline=performance.now()+game.secs*1000;game.busy=false;tick();
}
function tick(){const left=Math.max(0,game.deadline-performance.now());drawBar(left,game.secs*1000);if(left<=0){fire(true);return}game.timer=requestAnimationFrame(tick)}
async function fire(timedOut,choice){
  if(game.busy)return;game.busy=true;cancelAnimationFrame(game.timer);
  const q=game.qs[game.i];let ans=q.mc?'':$('#ans').value.trim();$('#ans').disabled=true;$('#fireBtn').disabled=true;
  let res;
  if(q.mc){
    const left=Math.max(0,game.deadline-performance.now())/(game.secs*1000);
    document.querySelectorAll('#opts .opt').forEach((b,k)=>{b.disabled=true;if(k===q.answer)b.classList.add('right');else if(k===choice)b.classList.add('wrong');else b.classList.add('dim')});
    const right=q.options[q.answer];
    if(choice==null)res={score:0,feedback:'Time ran out before you picked an answer.',missed:'The answer was: '+right};
    else{ans='ABCD'[choice]+') '+q.options[choice];
      if(choice===q.answer)res=left>=.5?{score:95,feedback:'Correct, and quick: purple sector.',missed:''}:{score:80,feedback:'Correct. Answer in the first half of the clock for a purple sector.',missed:''};
      else res={score:10,feedback:'Not quite. You spun on that one.',missed:'The answer was: '+right}}
  }
  else if(!ans)res={score:0,feedback:timedOut?'Time ran out before you answered.':'No answer was given.',missed:''};
  else{
    setStatus('#playStatus',(timedOut?'Time! ':'')+'Race control is reviewing your answer…');
    try{res=await grade(q,ans,game.secs,game.eng)}
    catch(e){setStatus('#playStatus',errText(e),true);const b=el('button','linkbtn',' Retry grading');b.type='button';b.onclick=()=>{game.busy=false;fire(timedOut)};
      const lb=el('button','linkbtn',' Use the built-in marker');lb.type='button';lb.onclick=()=>{game.eng='local';game.busy=false;fire(timedOut)};$('#playStatus').append(b,lb);return}
  }
  setStatus('#playStatus','');
  const t=tierOf(res.score),d=+secDelta(res.score,game.qs.length).toFixed(3);
  const me=S.cars[0];await startDrive(me,res.score,true);
  S.done[game.i]=t.col;game.delta=+(game.delta+d).toFixed(3);
  callout(t.name.toUpperCase()+'  '+sgn(d),t.col);
  game.res.push({q:q.q,ans,ideal:q.ideal,...res,tier:t,d,mc:q.mc,right:q.mc?q.options[q.answer]:''});hud();
  showResult(q,res,d);
  $('#nextBtn').textContent=game.i+1<game.qs.length?'Next sector':'Cross the line';$('#nextBtn').focus({preventScroll:true});
}
$('#fireBtn').onclick=()=>MP.on?mpSubmit(false):fire(false);
$('#ans').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();MP.on?mpSubmit(false):fire(false)}};
$('#nextBtn').onclick=()=>{if(MP.on)return;game.i++;if(game.i<game.qs.length)nextQ();else endGame()};
$('#quitBtn').onclick=()=>{if(MP.on){leaveRace();return}cancelAnimationFrame(game.timer);if(game.res.length){game.qs=game.qs.slice(0,game.res.length);endGame()}else show('setup')};

/* ---------- Results (shared) ---------- */
function carIcon(col){const c=el('span','car');c.style.setProperty('--c',col);return c}
function renderResults({field,title,sub,review,gridTitle}){
  show('end');$('#eTitle').textContent=title;$('#eSub').textContent=sub;$('#gridH').textContent=gridTitle;
  const pole=field.length?field[0].time:0;
  const pod=$('#podium');pod.textContent='';
  [[1,90,'#c8c8d0'],[0,130,'#ffd23f'],[2,64,'#cd7f32']].forEach(([k,h,col])=>{const r=field[k];const d=el('div','pod'+(r&&r.you?' you':''));
    if(r)d.append(carIcon(r.col),el('div','who',r.name),el('div','t',r.done===false?'running…':fmt(r.time)));else d.append(el('div','who','—'),el('div','t',''));
    const blk=el('div','blk',String(k+1));blk.style.height=h+'px';blk.style.background=col;d.append(blk);pod.append(d)});
  const gw=$('#gridwrap');gw.textContent='';
  field.forEach((r,k)=>{const s=el('div','slot'+(r.you?' you':''));const tm=el('span','tm',fmt(r.time));tm.append(el('span','gp',k?sgn(r.time-pole):(field.length>1?'Leader':'')));
    s.append(el('span','p','P'+(k+1)),carIcon(r.col),el('span','nm',r.name+(r.note?' '+r.note:'')),tm);gw.append(s)});
  const ol=$('#review');ol.textContent='';
  review.forEach((r,k)=>{if(!r)return;const li=el('li');const q=el('div','rq');const dot=el('span','dot','S'+(k+1)+' · '+r.tier.name+' · '+sgn(r.d));dot.style.background=r.tier.col;q.append(dot,document.createTextNode(r.q));
    li.append(q,el('div','ra','You: '+(r.ans||'(no answer)')),el('div','rf',r.feedback+(r.missed&&!r.mc?' Missing: '+r.missed:'')));
    const m=el('div','ra',r.mc?'Answer: '+r.right+(r.ideal?'. '+r.ideal:''):'Strong answer: '+r.ideal);m.style.marginTop='6px';li.append(m);ol.append(li)});
}
function endGame(){
  cancelAnimationFrame(game.timer);
  const me={name:'You',col:'#ff3b3b',time:+lapTime().toFixed(3),you:true};
  const field=[...game.rivals,me].sort((a,b)=>a.time-b.time||(a.you?-1:1));const pos=field.indexOf(me)+1,pole=field[0].time;
  callout(pos===1?'POLE POSITION!':'LAP COMPLETE  P'+pos,pos===1?'#b14bff':'#ffd23f');$('#hPos').textContent='P'+pos;
  const purple=game.res.filter(r=>r.score>=90).length;
  $('#againBtn').textContent='New lap, same notes';$('#newBtn').hidden=false;
  renderResults({field,gridTitle:'Starting grid',review:game.res,
    title:pos===1?'Pole position!':pos<=3?'Front-row contender: P'+pos:pos<=6?'Solid lap: P'+pos:'Back to the simulator: P'+pos,
    sub:'Your lap '+fmt(me.time)+(pos===1?' · '+sgn(me.time-field[1].time)+' to P2':' · '+sgn(me.time-pole)+' to pole')+' · '+purple+' purple sector'+(purple===1?'':'s')+' of '+game.res.length+' · difficulty '+game.diff+' ('+DIFF[game.diff][0]+')'});
}
$('#againBtn').onclick=()=>{if(MP.lastWasMp){MP.lastWasMp=false;show('setup');setTab('mp');return}show('setup');startGame()};
$('#newBtn').onclick=()=>show('setup');

/* ---------- Multiplayer (talks to the Study Quali race server) ---------- */
const MP={on:false,lastWasMp:false,code:'',pid:'',token:'',es:null,lobbyEs:null,st:null,host:false,phaseKey:'',cur:null,res:[],timer:0,ended:false,overNote:''};
let nick=String(LS.get('nick','')||'').slice(0,16),myCol=safeCol(LS.get('col',PALETTE[Math.floor(Math.random()*PALETTE.length)]));
if(!nick)nick='Racer '+Math.floor(10+Math.random()*89);
const cleanNick=s=>String(s||'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g,'').trim().slice(0,16)||'Racer';
async function api(path,body){
  let r;try{r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{})})}catch(e){throw new Error('Can’t reach the race server. Check your connection.')}
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw new Error(j.error||('Server error ('+r.status+')'));return j;
}
const me=()=>({pid:MP.pid,token:MP.token});
let nickTimer=0;
$('#nick').value=nick;
$('#nick').oninput=()=>{nick=cleanNick($('#nick').value);LS.set('nick',nick);clearTimeout(nickTimer);if(MP.on)nickTimer=setTimeout(()=>api('/api/race/'+MP.code+'/update',{...me(),nick}).catch(()=>{}),500)};
function renderSwatches(){const box=$('#swatches');box.textContent='';PALETTE.forEach(c=>{const b=el('button');b.type='button';b.style.background=c;b.setAttribute('aria-label','Car colour '+c);b.setAttribute('aria-pressed',c===myCol);
  b.onclick=()=>{myCol=c;LS.set('col',c);renderSwatches();if(MP.on)api('/api/race/'+MP.code+'/update',{...me(),col:c}).catch(()=>{})};box.append(b)})}
renderSwatches();
const mpN=$('#mpN'),mpSecs=$('#mpSecs');mpN.value=LS.get('mpN',8);mpSecs.value=LS.get('mpSecs',30);let mpDiffv=clampInt(LS.get('mpDiff',3),1,5,3);
const mpDiffEl=$('#mpDiff');mpDiffEl.value=mpDiffv;mpDiffEl.oninput=()=>{mpDiffv=clampInt(mpDiffEl.value,1,5,3);syncMp()};
const syncMp=()=>{$('#mpNV').textContent=mpN.value;$('#mpSecsV').textContent=mpSecs.value;$('#mpDiffL').textContent=mpDiffv+' · '+DIFF[mpDiffv][0];$('#mpDiffV').textContent=DIFF[mpDiffv][1];LS.set('mpN',+mpN.value);LS.set('mpSecs',+mpSecs.value);LS.set('mpDiff',mpDiffv)};
mpN.oninput=mpSecs.oninput=syncMp;syncMp();
$('#mpOff').hidden=true;$('#mpOn').hidden=false;

/* lobby: live list of open races */
const validCode=c=>typeof c==='string'&&/^[a-z0-9]{5}$/.test(c);
function openLobby(){
  if(MP.lobbyEs)return;
  const es=new EventSource('/api/lobby');MP.lobbyEs=es;
  es.onmessage=e=>{try{const d=JSON.parse(e.data);if(Array.isArray(d.races))renderLobby(d.races);if($('#mpMsg').dataset.net){setStatus('#mpMsg','');delete $('#mpMsg').dataset.net}}catch(err){}};
  es.onerror=()=>{if(!$('#mpMsg').textContent){setStatus('#mpMsg','Connecting to the race server…');$('#mpMsg').dataset.net='1'}};
}
function renderLobby(list){
  const ul=$('#races');ul.textContent='';
  const rs=list.filter(h=>h&&validCode(h.code));
  if(!rs.length){ul.append(el('li','empty','No races open yet. Pick “Host a race” to start one.'));return}
  rs.forEach(h=>{const li=el('li');const rt=el('div','rt');
    rt.append(el('b',null,String(h.title||'Race').slice(0,60)),el('span',null,cleanNick(h.host)+' · '+clampInt(h.n,1,20,8)+' Qs · '+clampInt(h.secs,10,50,30)+'s · '+clampInt(h.count,1,99,1)+' racing · '+(h.status==='lobby'?'open':'in progress')));
    li.append(carIcon(safeCol(h.col)),rt);
    if(h.code===MP.code)li.append(el('span','hint','Yours'));
    else{const b=el('button',h.status==='lobby'?'btn alt':'btn ghost',h.status==='lobby'?'Join':'Watch');b.type='button';b.onclick=()=>joinRace(h.code);li.append(b)}
    ul.append(li)});
}
$('#joinBtn').onclick=()=>{const c=$('#joinCode').value.trim().toLowerCase();if(!validCode(c)){setStatus('#mpMsg','Race codes are 5 letters or numbers.',true);return}joinRace(c)};
$('#joinCode').onkeydown=e=>{if(e.key==='Enter')$('#joinBtn').click()};

/* host / join */
$('#hostBtn').onclick=async()=>{
  if(MP.on)return;clearTimeout(LIB.timer);const notes=notesText();
  if(notes.length<80){setStatus('#mpMsg','Add the notes for this race first: pick a saved race or upload notes.',true);return}
  saveNow();const btn=$('#hostBtn');btn.disabled=true;setStatus('#mpMsg','Writing the race questions…');
  try{
    const n=+mpN.value,t=+mpSecs.value,title=($('#raceName').value.trim()||'Study race').slice(0,60);
    const qs=Pit.makeQuestions(notes,{n,diff:mpDiffv,fmtv:'written',mode:'mixed'});
    const r=await api('/api/race',{title,nick,col:myCol,secs:t,diff:mpDiffv,notes:notes.slice(0,100000),questions:qs.map(q=>({q:q.q,ideal:q.ideal,core:q.core,points:q.points,kind:q.kind,term:q.term,broad:!!q.broad}))});
    setStatus('#mpMsg','');enterRace(r.code,r.pid,r.token);
  }catch(e){setStatus('#mpMsg',errText(e),true)}
  finally{btn.disabled=false}
};
async function joinRace(code){
  if(MP.on)return;setStatus('#mpMsg','Joining '+code.toUpperCase()+'…');
  try{const r=await api('/api/race/'+code+'/join',{nick,col:myCol});setStatus('#mpMsg','');enterRace(code,r.pid,r.token)}
  catch(e){setStatus('#mpMsg',errText(e),true)}
}
function enterRace(code,pid,token){
  Object.assign(MP,{on:true,code,pid,token,st:null,phaseKey:'',cur:null,res:[],ended:false,overNote:''});
  const es=new EventSource('/api/race/'+code+'/stream?pid='+encodeURIComponent(pid)+'&token='+encodeURIComponent(token));MP.es=es;
  es.onmessage=e=>{try{onState(JSON.parse(e.data))}catch(err){console.error(err)}};
  es.onerror=()=>{if(es.readyState===2&&MP.es===es&&!MP.ended){if(MP.st&&MP.st.status==='live')raceOver('Lost connection to the race.');else{leaveRace(true);setStatus('#mpMsg','The race is no longer available.',true)}}
    else if(MP.st&&MP.st.status==='live')setStatus('#playStatus','Reconnecting to the race…')};
  show('room');renderRoom();
}
async function leaveRace(silent){
  const code=MP.code,cred=me();cancelAnimationFrame(MP.timer);
  if(MP.es){MP.es.close();MP.es=null}
  if(code&&!silent)api('/api/race/'+code+'/leave',cred).catch(()=>{});
  Object.assign(MP,{on:false,code:'',pid:'',token:'',st:null,cur:null,phaseKey:''});
  resetCars([mkCar('me','#ff3b3b',true)],0);hudLabels(false);setTab('mp');show('setup');
}
$('#rmLeave').onclick=()=>leaveRace();
$('#copyCode').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(MP.code.toUpperCase()).then(()=>{$('#copyCode').textContent='Copied';setTimeout(()=>$('#copyCode').textContent='Copy code',1500)}).catch(()=>{})};
$('#rmReady').onclick=()=>{const p=myPlayer();if(p)api('/api/race/'+MP.code+'/update',{...me(),ready:!p.ready}).catch(e=>setStatus('#rmStatus',errText(e),true))};
$('#rmStart').onclick=()=>{$('#rmStart').disabled=true;api('/api/race/'+MP.code+'/start',me()).catch(e=>setStatus('#rmStatus',errText(e),true)).finally(()=>{$('#rmStart').disabled=false})};

/* race state from the server */
const myPlayer=()=>MP.st&&MP.st.players.find(p=>p.pid===MP.st.you);
const racers=()=>MP.st?MP.st.players.filter(p=>p.role!=='watch'):[];
function onState(st){
  if(!st||typeof st!=='object'||!Array.isArray(st.players))return;
  MP.st=st;MP.host=st.you&&st.you===st.hostId;
  if($('#playStatus').textContent.startsWith('Reconnecting'))setStatus('#playStatus','');
  if(st.status==='lobby'){if($('#room').hidden&&!$('#setup').hidden)show('room');renderRoom();return}
  if(st.status==='done'){
    if(MP.cur&&!MP.cur.sent)mpSubmit(true);
    if(!MP.ended){if(st.k<0||!racers().some(p=>p.sc.some(x=>x!=null))){MP.ended=true;leaveRace(true);setStatus('#mpMsg',st.note||'The race ended.',true);return}
      setTimeout(()=>raceOver(st.note),1200)}
    else if(!$('#end').hidden)renderMpEnd();
    syncCars();return}
  // live
  const key=st.k+':'+st.phase;
  if(key!==MP.phaseKey){MP.phaseKey=key;onPhase(st)}
  syncCars();renderStandings();mpHud();
}
function renderRoom(){
  const st=MP.st;$('#rmCode').textContent=MP.code.toUpperCase();
  $('#rmTitle').textContent=st?st.title:'Joining…';
  $('#rmInfo').textContent=st?(st.n+' written questions · '+st.secs+'s each · difficulty '+st.diff+' ('+DIFF[clampInt(st.diff,1,5,3)][0]+')'):'';
  const ul=$('#plist');ul.textContent='';
  (st?st.players:[]).forEach(p=>{const li=el('li');li.append(carIcon(safeCol(p.col)),el('span','nm',cleanNick(p.nick)+(p.pid===st.you?' (you)':'')));
    li.append(p.role==='host'?el('span','tag host','HOST'):p.role==='watch'?el('span','tag wait','WATCHING'):p.ready?el('span','tag ok','READY'):el('span','tag wait','WAITING'));
    if(!p.online)li.style.opacity='.5';ul.append(li)});
  const mine=myPlayer(),rs=racers(),rd=rs.filter(p=>p.ready).length;
  $('#rmReady').hidden=!mine||mine.role!=='player';$('#rmReady').textContent=mine&&mine.ready?'Not ready':'Ready up';
  $('#rmStart').hidden=!MP.host;$('#rmStart').textContent='Start race ('+rd+'/'+rs.length+' ready)';
  setStatus('#rmStatus',MP.host?'Share the code '+MP.code.toUpperCase()+' or the website link. Start when everyone’s in.':(mine&&mine.role==='watch'?'This race has started; you’re watching.':'Waiting for the host to start the race.'));
}
function beginRaceView(){
  if(!$('#play').hidden)return;
  resetCars([],MP.st.n);hudLabels(true);syncCars();
  show('play');$('#standings').hidden=false;$('#quitBtn').textContent='Leave race';$('#nextBtn').hidden=true;
  $('#writeBox').hidden=false;$('#mcBox').hidden=true;$('#fireBtn').hidden=false;$('#keyHint').textContent='Ctrl/⌘ + Enter to send it';
  renderStandings();mpHud();
}
const watching=()=>{const p=myPlayer();return !p||p.role==='watch'};
function onPhase(st){
  beginRaceView();
  if(st.phase==='count'){
    $('#qnum').textContent=st.title+' · race '+MP.code.toUpperCase();$('#qText').textContent=watching()?'You’re watching this race.':'Lights out in a few seconds. Get ready to answer.';
    $('#ans').value='';$('#ans').disabled=true;$('#fireBtn').disabled=true;$('#result').hidden=true;setStatus('#playStatus','');
    callout('GET READY','#ffd23f');const end=performance.now()+st.remaining;cancelAnimationFrame(MP.timer);
    const cd=()=>{const left=end-performance.now();drawBar(Math.max(0,left),4000);if(left>0&&MP.phaseKey===st.k+':count')MP.timer=requestAnimationFrame(cd)};cd();return}
  if(st.phase==='answer'){
    if(MP.cur&&!MP.cur.sent)mpSubmit(true);
    const k=st.k;MP.cur={k,q:{q:st.q,ideal:'',points:[]},deadline:performance.now()+Math.max(0,st.remaining-1500),sent:false};S.i=k;
    $('#qnum').textContent='Sector '+(k+1)+' of '+st.n+' · race '+MP.code.toUpperCase();$('#qText').textContent=st.q;$('#result').hidden=true;
    const a=$('#ans');a.value='';
    if(watching()){a.disabled=true;$('#fireBtn').disabled=true;setStatus('#playStatus','You’re watching. Answers are disabled for this race.')}
    else{a.disabled=false;$('#fireBtn').disabled=false;setStatus('#playStatus','');a.focus({preventScroll:true})}
    cancelAnimationFrame(MP.timer);mpTick();return}
  if(st.phase==='reveal'){
    cancelAnimationFrame(MP.timer);drawBar(0,1000);$('#ans').disabled=true;$('#fireBtn').disabled=true;
    revealResult(st);
    if(watching()&&st.reveal){$('#result').hidden=false;$('#rBadge').textContent='Answer';$('#rBadge').style.background='#b14bff';$('#rDel').textContent='';$('#rScore').textContent='';$('#rFeed').textContent='';$('#rMiss').textContent='';$('#rModel').textContent=st.explain||st.reveal;$('#rModelL').textContent='The correct answer'}
    $('#nextHint').textContent=st.k+1<st.n?'The next sector starts for everyone together.':'Last sector! Results are coming.';
  }
}
function mpTick(){const c=MP.cur;if(!c)return;const left=Math.max(0,c.deadline-performance.now());drawBar(left,(MP.st?MP.st.secs:30)*1000);
  if(left<=0){if(!c.sent&&!watching())mpSubmit(true);return}MP.timer=requestAnimationFrame(mpTick)}
async function mpSubmit(timedOut){
  const c=MP.cur;if(!c||c.sent||watching())return;c.sent=true;
  const ans=$('#ans').value.trim();c.ans=ans;$('#ans').disabled=true;$('#fireBtn').disabled=true;
  setStatus('#playStatus',ans?'Locking in your answer…':'');
  try{await api('/api/race/'+MP.code+'/answer',{...me(),k:c.k,answer:ans})}
  catch(e){if(MP.cur===c)setStatus('#playStatus',errText(e),true);return}
  if(MP.cur===c&&MP.st&&MP.st.phase==='answer')setStatus('#playStatus',ans?'✓ Answer locked in. Your mark and the correct answer appear when the timer runs out.':'No answer sent. The timer will run out for you.');
  renderStandings();
}
function revealResult(st){
  const c=MP.cur,k=st.k,n=st.n;if(!c||c.k!==k||watching())return;
  const m=st.mine&&st.mine.k===k?st.mine:null;
  const res=m?{score:clampInt(m.score,0,100,0),feedback:String(m.feedback||''),missed:String(m.missed||''),explain:st.explain}:{score:0,feedback:c.ans?'Your answer didn’t reach race control in time.':'Time ran out before you answered.',missed:'',explain:st.explain};
  const t=tierOf(res.score),d=+secDelta(res.score,n).toFixed(3);
  MP.res[k]={q:c.q.q,ans:m?String(m.answer||''):(c.ans||''),ideal:st.explain||st.reveal,...res,tier:t,d,mc:false};S.done[k]=t.col;
  setStatus('#playStatus','');showResult({q:c.q.q,ideal:st.reveal,mc:false},res,d);
  callout(t.name.toUpperCase()+'  '+sgn(d),t.col);
}
function scoresOf(p){return (Array.isArray(p.sc)?p.sc:[]).slice(0,MP.st.n).map(x=>typeof x==='number'&&isFinite(x)?Math.max(0,Math.min(100,x)):null)}
function lapOf(p){return +(BASE+scoresOf(p).reduce((s,x)=>s+(x==null?0:secDelta(x,MP.st.n)),0)).toFixed(3)}
function syncCars(){
  if(!MP.st)return;const rs=racers();const keys=new Set(rs.map(p=>p.pid));
  S.cars=S.cars.filter(c=>keys.has(c.key));
  rs.forEach(p=>{let c=S.cars.find(x=>x.key===p.pid);if(!c){c=mkCar(p.pid,safeCol(p.col),p.pid===MP.st.you);S.cars.push(c)}c.color=safeCol(p.col);c.me=p.pid===MP.st.you;
    const sc=scoresOf(p);let g=0;while(g<sc.length&&sc[g]!=null)g++;
    while(c.k+c.queue.length+(c.drive?1:0)<g){c.queue.push(sc[c.k+c.queue.length+(c.drive?1:0)])}});
  S.cars.sort((a,b)=>(a.me?1:0)-(b.me?1:0));
}
function standings(){return racers().map(p=>{const sc=scoresOf(p);return {p,name:cleanNick(p.nick),col:safeCol(p.col),time:lapOf(p),graded:sc.filter(x=>x!=null).length,you:p.pid===MP.st.you}}).sort((a,b)=>a.time-b.time||b.graded-a.graded)}
function renderStandings(){
  const ol=$('#standings');ol.textContent='';const st=standings();const lead=st.length?st[0].time:0;
  st.forEach((r,i)=>{const li=el('li',r.you?'me':null);const t=el('span','t',fmt(r.time));t.append(el('small',null,(MP.st.phase==='answer'&&r.p.answered?'✓ locked in · ':'')+(i?sgn(r.time-lead):'Leader')+' · '+r.graded+'/'+MP.st.n));
    li.append(el('span','p','P'+(i+1)),carIcon(r.col),el('span',null,r.name+(r.you?' (you)':'')),t);ol.append(li)});
}
function mpHud(){
  const st=standings();const mine=st.find(r=>r.you);
  $('#hSec').textContent=(MP.cur?MP.cur.k+1:0)+'/'+MP.st.n;
  if(!mine){$('#hLap').textContent='—';$('#hDel').textContent='—';$('#hPos').textContent='Watching';return}
  const i=st.indexOf(mine);$('#hLap').textContent=fmt(mine.time);
  const gap=i?mine.time-st[0].time:(st[1]?mine.time-st[1].time:0);const hd=$('#hDel');hd.textContent=sgn(gap);hd.style.color=gap<=0?'#b14bff':gap<.3?'#2fd35a':gap<.7?'#ffd23f':'#ff3b3b';
  $('#hPos').textContent='P'+(i+1)+'/'+st.length;
}
function raceOver(note){
  if(MP.ended&&!$('#end').hidden)return;MP.ended=true;MP.lastWasMp=true;cancelAnimationFrame(MP.timer);MP.overNote=note||'';
  renderMpEnd();
  const st=standings();const mine=st.find(r=>r.you);if(mine){const pos=st.indexOf(mine)+1;callout(pos===1?'RACE WIN!':'FINISHED  P'+pos,pos===1?'#b14bff':'#ffd23f')}
}
function renderMpEnd(){
  const st=standings();const mine=st.find(r=>r.you);const pos=mine?st.indexOf(mine)+1:0;const s=MP.st;
  const field=st.map(r=>({name:r.name+(r.you?' (you)':''),col:r.col,time:r.time,you:r.you,note:r.graded<s.n?'('+r.graded+'/'+s.n+')':''}));
  $('#againBtn').textContent='Back to the lobby';$('#newBtn').hidden=true;
  renderResults({field,gridTitle:'Final classification',review:MP.res,
    title:!mine?'Race finished':pos===1?'Winner! P1 of '+st.length:pos<=3?'Podium! P'+pos+' of '+st.length:'Finished P'+pos+' of '+st.length,
    sub:(MP.overNote?MP.overNote+' ':'')+s.title+(mine?' · your lap '+fmt(mine.time):'')+' · '+s.n+' questions · '+s.secs+'s each · difficulty '+s.diff+' ('+DIFF[clampInt(s.diff,1,5,3)][0]+')'});
}
$('#againBtn').addEventListener('click',()=>{if(MP.on)leaveRace(true)},true);
window.__mpReady=true;if(tab==='mp')openLobby();

document.addEventListener('keydown',e=>{
  if(!MP.on&&!$('#play').hidden&&!$('#mcBox').hidden&&!game.busy&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.length===1){const k='1234'.indexOf(e.key)>=0?'1234'.indexOf(e.key):'abcd'.indexOf(e.key.toLowerCase());const q=game.qs[game.i];if(k>=0&&q&&q.mc&&k<q.options.length){e.preventDefault();fire(false,k);return}}
  if(!MP.on&&e.key==='Enter'&&!$('#play').hidden&&!$('#result').hidden&&document.activeElement!==$('#nextBtn')&&document.activeElement.tagName!=='TEXTAREA'){e.preventDefault();$('#nextBtn').click()}
});
game.rivals=RIVALS.map(([name,col,time])=>({name,col,time}));
}
