const Pit=(()=>{
/* ===== Built-in study engine: question maker + answer marker. Runs fully offline. ===== */
const STOP=new Set(('a an the and or but if then else of to in on at by for with from into onto over under about as is are was were be been being am do does did done have has had having it its this that these those there here which who whom whose what when where why how than so such not no nor too can could should would may might must will shall just also only both each either neither all any some many much other another same own up down out off again further once i me my we our you your he him his she her they them their one two three via per very toward towards upon among unless until whereas every rarely often usually always sometimes quickly slowly mostly etc e.g i.e like within without between during before after above below through while because since until although though whether yet').split(' '));
const NEG=new Set(['not','no','never','none','cannot',"can't","isn't","aren't","doesn't","don't","didn't","won't","wasn't","weren't",'without','neither','nor']);
const CAUSAL=/\b(because|therefore|thus|hence|so that|leads? to|led to|causes?|caused|results? in|resulting in|allows?|enables?|due to|in order to|depends? on|which means|so)\b/i;
const REASON=/\b(because|therefore|thus|hence|so|since|which|leads?|causes?|results?|allows?|enables?|due|means|by|in order|this is why|as a result)\b/i;
const SYN=[['increase','rise','grow','raise','boost','higher','more','greater','up','gain'],['decrease','drop','fall','reduce','lower','decline','less','fewer','smaller','down','loss'],['minimum','lowest','least','min','smallest allowed'],['maximum','highest','max'],['legal','law','government','official','mandated','regulated','legislated'],['substitute','switch','swap','alternative'],['cheap','inexpensive','affordable'],['surplus','excess','oversupply','glut'],['shortage','deficit','scarcity','undersupply'],['buy','purchase'],['producer','seller','supplier','firm','company','business','manufacturer'],['consumer','buyer','people','customer','shopper','household','person'],['make','produce','create','generate','form','build','synthesize','synthesise'],['use','utilize','utilise','employ'],['quantity','amount','number','volume'],['willing','want','wish','prepared','ready','eager'],['big','large','huge','major'],['small','little','tiny','minor'],['fast','quick','rapid','speedy'],['cause','lead','result','trigger','drive'],['need','require','necessary','essential'],['start','begin','initiate'],['end','finish','stop','terminate'],['split','break','divide','separate','cleave'],['join','combine','bind','attach','link'],['release','emit','give off','let out','discharge'],['absorb','take in','capture','soak up'],['move','transport','carry','shift','transfer'],['store','hold','keep','save'],['change','convert','transform','turn into'],['show','demonstrate','indicate','reveal'],['energy','power'],['similar','alike','same'],['different','distinct','unlike'],['important','key','crucial','vital','significant']];

/* ---- text basics ---- */
const PHR=[[/\b(go|goes|going|went|gone)\s+up\b/g,'increase'],[/\b(go|goes|going|went|gone)\s+down\b/g,'decrease'],[/\bswitch(es|ed|ing)?\s+(to|over to)\b/g,'substitute'],[/\btak(e|es|ing)\s+in\b|\btook\s+in\b/g,'absorb'],[/\bgiv(e|es|ing)\s+off\b|\bgave\s+off\b/g,'release'],[/\bturn(s|ed|ing)?\s+into\b/g,'convert'],[/\bset\s+by\s+law\b|\bby\s+law\b/g,'legal'],[/\bnot\s+enough\b/g,'shortage'],[/\btoo\s+much\b|\btoo\s+many\b/g,'surplus'],[/\bhow\s+(much|many)\b/g,'quantity']];
const phr=s=>{s=String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/gi,'o').replace(/æ/gi,'ae').replace(/ß/g,'ss').replace(/[\u2010-\u2015]/g,'-').toLowerCase();for(const [re,r] of PHR)s=s.replace(re,r);return s};
const norm=s=>phr(s).replace(/[’‘]/g,"'").replace(/[^a-z0-9'\s-]/g,' ').replace(/-/g,' ');
const words=s=>norm(s).split(/\s+/).filter(Boolean);
const STEMC=new Map();
function stem(w){const c=STEMC.get(w);if(c!==undefined)return c;const r=stem0(w);if(STEMC.size>50000)STEMC.clear();STEMC.set(w,r);return r}
function stem0(w){
  w=w.replace(/'s$/,'').replace(/'/g,'');
  if(w.length<4||/^\d/.test(w))return w;
  if(/sses$/.test(w))w=w.slice(0,-2);else if(/ie[sd]$/.test(w))w=w.slice(0,-3)+'y';else if(/[^su]s$/.test(w))w=w.slice(0,-1);
  const rules=[['ational','ate'],['tional','tion'],['ization','ize'],['isation','ize'],['iveness','ive'],['fulness','ful'],['ousness','ous'],['ations','ate'],['ation','ate'],['ements',''],['ement',''],['ments',''],['ment',''],['ness',''],['ities',''],['ity',''],['ingly',''],['ing',''],['edly',''],['ed',''],['ers',''],['er',''],['est',''],['ive',''],['al','']];
  if(/ly$/.test(w)&&w.length>=7)w=w.slice(0,-2);
  for(const [suf,rep] of rules){if(w.endsWith(suf)&&w.length-suf.length>=3){w=w.slice(0,-suf.length)+rep;break}}
  w=w.replace(/([bdfgmnprt])\1$/,'$1');
  if(w.length>4)w=w.replace(/e$/,'');
  return w;
}
const SYNW=new Map(),SYNMAP=new Map();
SYN.forEach((g,i)=>{const id='#'+i;g.forEach(x=>{if(x.includes(' '))return;const b=x.replace(/e$/,''),yb=x.replace(/y$/,'');
  [x,x+'s',x+'es',x+'ed',x+'d',x+'ing',b+'ing',x+'er',x+'ers',b+'er',b+'ers',x+'r',x+'rs',yb+'ies',yb+'ied',yb+'ier'].forEach(v=>{if(!SYNW.has(v))SYNW.set(v,id)});
  const st=stem(x);if(!SYNMAP.has(st))SYNMAP.set(st,id)})});
const canon=s=>SYNMAP.get(s)||s;
const tok=w=>SYNW.get(w)||canon(stem(w));
const ANT=[['increase','decrease'],['minimum','maximum'],['surplus','shortage'],['absorb','release'],['elastic','inelastic'],['positive','negative'],['above','below'],['before','after'],['inside','outside']].map(([a,b])=>[tok(a),tok(b),a,b]);
/* content stems of a text */
function ftok(w){if(SYNW.has(w))return SYNW.get(w);const st0=canon(stem(w));if(CORPUS&&CORPUS.df.has(st0))return st0;if(w.length>=6){for(const [k,id] of SYNW){if(k[0]===w[0]&&Math.abs(k.length-w.length)<=1&&lev(k,w)<=1)return id}}return canon(stem(w))}
function astems(t){const out=[];for(const w of words(t)){if(STOP.has(w)||NEG.has(w)||w.length<2)continue;out.push(ftok(w))}return out}
const CSC=new Map();
function cstems(t){t=String(t);const c=CSC.get(t);if(c)return c.slice();const r=cstems0(t);if(CSC.size>20000)CSC.clear();CSC.set(t,r);return r.slice()}
function cstems0(t){const out=[];for(const w of words(t)){if(STOP.has(w)||NEG.has(w)||w.length<2)continue;out.push(tok(w))}return out}
function lev(a,b){if(a===b)return 0;const m=a.length,n=b.length;if(Math.abs(m-n)>2)return 9;let prev=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const cur=[i];for(let j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur}return prev[n]}
const near=(a,b)=>a===b||(a.length>=5&&b.length>=5&&lev(a,b)<=1)||(a.length>=8&&b.length>=8&&lev(a,b)<=2)||(a.length>=6&&b.length>=6&&(a.startsWith(b)||b.startsWith(a)));
function hasStem(set,s){if(set.has(s))return true;if(s.length<5)return false;for(const x of set)if(near(x,s))return true;return false}

/* ---- corpus from notes ---- */
const VERBSTART=/^(is|are|was|were|has|have|had|can|will|does|do|occurs?|happens?|takes? place|produces?|uses?|makes?|creates?|forms?|converts?|requires?|needs?|causes?|leads?|results?|allows?|enables?|helps?|involves?|contains?|includes?|consists?|releases?|absorbs?|reduces?|increases?|decreases?|regulates?|controls?|carries|moves|stores?|breaks?|builds?|generates?|provides?|measures?|describes?|refers?|means|depends?|affects?|determines?|found|located|used|made|called|known|pumps?|transports?|regenerates?|captures?|yields?|splits?|fixes?|turns?|keeps?|shows?|explains?|protects?)\b/i;
const JUNK=/\b(https?|www|com|org|jpe?g|png|gif|pdf|pptx?|slide|slides|page|figure|fig|image|images|photo|source|sources|credit|credits|lecture|chapter|week|question|questions|blueprint|copyright|click|video|link|url|case|canvas|tutorial|textbook|discuss|outcomes|reality|review|recap|overview|intro|introduction|summary|agenda|example|practice|problem|exercise|activity|reading|readings)\b/i;
const ASK=/^(?:(?:how|what|why|when|where|which|who|whom|whose)\s+(?:is|are|was|were|do|does|did|can|could|would|should|will|might|has|have|not|about|if|happens?|would)\b|(?:can|could|should|would|do|does|did)\s+\w+|(?:discuss|consider|think|explain|describe|outline|list|define|identify|evaluate|analy[sz]e|compare|summari[sz]e|recall|review|distinguish|use|apply|understand|know|state|name|calculate|predict|recogni[sz]e|be able to|after this lecture)\b)/i;
// verbs: a term that contains one of these is a sentence fragment, not a concept ("learning disrupts", "memory holds")
const VERBS=new Set(('is are was were be been has have had does did happens happened disrupts disrupted groups grouped holds held moves moved stores stored works worked uses used makes made causes caused leads led reduces reduced increases increased decreases decreased protects protected helps helped allows allowed prevents prevented converts converted produces produced regenerates pumps pumped carries carried measures measured describes means meant refers occurs occurred forms formed contains includes included requires required needs needed depends affects affected determines determined controls regulates releases released absorbs absorbed signals matters stays stayed becomes became remains appears seems tends shows showed explains links linked sets starts started returns returned receives received supplies slips stretches breaks fractures proceeds shifts shifted speeds traps emits reflects drives powers captures yields splits fixes builds runs gives takes lets keeps puts gets goes comes says states suggests competed drew declared invaded divided demand demanded supplied excite excites oxidizes oxidized reach reaches dominate dominates appear come lowers lowered combines combined travel travels conducts conducts blocks blocked identifies identified retransmits opens opened amplifies amplified trap traps absorb re-emit stretch neck break begins began slip').split(' '));
'satisfies applies varies relies implies specifies modifies classifies simplifies multiplies supports reflects requires indicates represents involves'.split(' ').forEach(v=>VERBS.add(v));
const LEXB='be have do need say get make go know take see come think look want give use find tell ask work seem feel try leave call keep let begin help show hear play run move live believe hold bring happen write provide sit stand lose pay meet include continue set learn change lead understand watch follow stop create speak read allow add spend grow open walk win offer remember consider appear buy wait serve die send expect build stay fall cut reach kill remain suggest raise pass sell require report decide pull return explain hope develop carry break receive agree support hit produce eat cover catch draw choose cause point listen realise realize place close involve increase decrease reduce prevent protect control regulate release absorb convert transport store form contain measure describe determine affect depend occur rise sink slide melt flow push drive power capture yield split fix pump emit reflect trap travel conduct block identify divide combine oxidize oxidise react dissolve heat cool expand contract freeze boil evaporate condense spread enter exit attach bind bond collide accelerate resist oppose equal exceed lurch brake shift settle earn borrow lend owe invest save charge sign trigger invade declare compete signal separate express inherit mutate replicate transcribe translate encode retrieve rehearse decay displace link recall forget amplify warm generate transmit receive respond adapt evolve survive reproduce digest breathe circulate filter secrete excrete contract relax stimulate inhibit activate bind release spend sell trade compete target segment position satisfy apply vary rely imply specify modify classify simplify multiply indicate represent result lack differ depend tend matter exist belong contribute lower lift drop climb fill empty pour mix heat burn glow shine vibrate rotate spin orbit pull attract repel collapse erupt shake crack slip bend stretch compress deform fracture yield weigh balance cancel neutralise neutralize ionise ionize oxidize reduce donate accept gain share neck'.split(' ');
const LEX3=new Set(),LEXF=new Set();
LEXB.forEach(v=>{const s3=/(s|sh|ch|x|z|o)$/.test(v)?v+'es':/[^aeiou]y$/.test(v)?v.slice(0,-1)+'ies':v+'s';LEX3.add(s3);
  const ed=/e$/.test(v)?v+'d':/[^aeiou]y$/.test(v)?v.slice(0,-1)+'ied':v+'ed',ing=/[^e]e$/.test(v)?v.slice(0,-1)+'ing':v+'ing';[s3,ed,ing].forEach(x=>{LEXF.add(x);VERBS.add(x)})});
['is','was','has','does','goes'].forEach(x=>LEX3.add(x));
const LEXBASE=new Set(LEXB);
// a candidate concept is really a clause if it contains a verb ("magma rises", "plates move", "memory holds sensory")
function clauseLike(t){const w=words(t);if(w.length<2)return false;
  if(w.length>=3&&w.slice(1).some(x=>x.length>=5&&/ed$/.test(x)&&!/(eed|ered)$/.test(x)))return true;
  if(w.slice(0,-1).some(x=>LEX3.has(x)))return true;
  if(w.length>=3&&w.slice(1,-1).some((x,i)=>LEXBASE.has(x)&&/[^s]s$/.test(w[i])))return true;
  const last=w[w.length-1],prev=w[w.length-2];
  if(LEX3.has(last)&&!/ss$/.test(last)&&!/(ics|ness|sis|ous)$/.test(last)&&!/s$/.test(prev))return true;
  if(LEXBASE.has(last)&&/[^s]s$/.test(prev)&&!/(ics|ness|sis|ous|ss)$/.test(prev))return true;
  return false}
'lost held made kept left found given taken shown known seen built sent spent thought brought bought taught caught felt meant met paid said sold told won grown drawn driven fallen risen chosen broken spoken written eaten forgotten hidden frozen stolen sunk shrunk struck stuck spun hung dug fed led bled bred fled sped shot lit slid'.split(' ').forEach(v=>VERBS.add(v));
VERBS.delete('demand');VERBS.delete('supplied');
// filler words that are never a useful key idea on their own
const GENERIC=new Set('arrow arrows diagram diagrams graph graphs chart charts axis axes label labels box boxes picture pictures table tables legend icon icons colour color colours colors shape shapes line lines dot dots circle circles good goods side sides lost present version tendency making done having being getting going process form able value given leads causes continue yields protects measured past less second seconds around items start needed choosing serve company compared way part type kind thing things use used make made set lot amount number time times case example important main different similar same new old high low large small'.split(' '));
const SYMS=/[<>=≈~±×÷√∑∫∆Δσεμ°→⇌]|\?\?/;
function cleanNotes(t){return String(t||'').replace(/\r/g,'')
  .replace(/\bhttps?\s*:\s*\/\/\s*\S+(?:\s+\/\S+)*/gi,' ')
  .replace(/\bwww\.\S+/gi,' ')
  .replace(/\b[\w-]+(?:\.[\w-]+)*\.(?:com|org|net|edu|gov|io|ca|uk|au|info|co)\b(?:\s*\/\S*)?/gi,' ')
  .replace(/\b(?:File:)?[\w.-]+\.(?:jpe?g|png|gif|svg|webp|bmp|tiff?|pdf|pptx?|docx?|mp4|mov)\b/gi,' ')
  .replace(/^\s*(?:source|sources|image|images|photo|credit|credits|figure|fig\.?|retrieved from|adapted from)\b.*$/gim,'')
  .replace(/\b(?:slide|page)\s+\d+(?:\s+of\s+\d+)?\b/gi,' ')
  .replace(/\b(?:sources?|credits?|images?|photos?|retrieved from|adapted from)\s*:\s*/gi,' ')
  .replace(/\b(?:figure|fig\.?)\s*\d+(?:\.\d+)*[a-z]?\b\s*:?|^\s*(?:figure|fig\.)\s*:/gim,' ')
  .replace(/\((?:[A-Z]{2,}[\w\s.,-]*\d[\w\s.,-]*|[^()]*\b(?:ed\.|edition|et al\.?|see [a-z]+)[^()]*)\)/g,' ')
  .replace(/\b(?:think[- ]pair[- ]share|learning outcomes|discuss in tutorial|see (?:canvas|textbook|slides?|notes)[^.\n]*|practice problems?[^.\n]*|(?:textbook )?p\.\s*\d+)\s*:?/gi,' ')
  .replace(/^\s*(?:case|example|ex|q\d*|question|activity|exercise)\s*[:.].*$/gim,'')
  .replace(/\s*\((?:e\.g\.?|eg|i\.e\.?|for example|for instance|such as)[^)]*\)/gi,'')
  .replace(/\s+[·•▪]\s+/g,'\n• ')
  .replace(/^\s*\d+\s*$/gm,'')
  .replace(/©.*$/gm,'')
  .replace(/[ \t]{2,}/g,' ')}
function sentencesOf(notes){
  const out=[];let heading='';
  cleanNotes(notes).replace(/\r/g,'').split(/\n+/).forEach(raw=>{
    const bullet=/^\s*(?:[-*•·▪◦‣–]+(?=\s|[A-Za-z(])|\d+[.)](?=\s)|[a-z][.)](?=\s))\s*/i.test(raw)&&!/^\s*[a-z][.)]\s*$/i.test(raw);
    let line=raw.replace(/^\s*(?:[-*•·▪◦‣–]+(?=\s|[A-Za-z(])|\d+[.)](?=\s)|[a-z][.)](?=\s))\s*/i,'').replace(/\s*(?:→|->|=>)\s*/g,' becomes ').replace(/\s+/g,' ').trim();
    if(!line)return;
    if(bullet&&heading&&line.split(/\s+/).length<=20&&/\b(objectives?|outcomes?|learning goals?|goals|agenda|outline|plan|roadmap|contents)\b/i.test(heading))return;
    if(/^#+\s/.test(line)){heading=line.replace(/^#+\s*/,'').replace(/[:\s]+$/,'');return}
    if(!bullet&&line.split(' ').length<=6&&!/[.!?;]$/.test(line)&&!/:\s*\S/.test(line)){heading=line.replace(/[:\s]+$/,'');return}
    if(bullet&&heading&&!ASK.test(line)&&!/\s[–—-]\s|:/.test(heading)&&!/\b(summary|together|takeaways?|review|recap|conclusions?|example|case|why|what|how)\b|\?/i.test(heading)&&!/^[A-Z][a-z]+\s+[a-z]+s\s/.test(line)&&!/^(week|lecture|slide|chapter|unit|part|section|topic|sample notes)\b/i.test(heading)&&heading.split(' ').length<=6){heading=heading.replace(/^(stage|step|part|phase|section|unit|topic|module)\s*\d+\s*[:\u2013\u2014-]\s*/i,'').replace(/\s*\((cont\.?|continued)\)\s*/i,' ').trim();
      if(/^(a|an)\s+[a-z]/i.test(line)&&!REALV(line)&&/^(a|an)\s+(\S+\s+){0,3}(of|that|who|which|with|for|where|whose|used|in|between|from|to)\s/i.test(line)&&!/^(a|an)\s+(\S+\s+){0,2}\S+s\s+(?!of|that|who|which|with|for|where|whose|in|between|from|to)\S+/i.test(line)&&!new RegExp('^(a|an)\\s+'+heading.split(/\s+/)[0],'i').test(line)&&heading.split(/\s+/).length<=4&&!/[?:]/.test(heading))line=heading.replace(/\s*\(.*?\)\s*/g,' ').trim()+(plural(heading)?' are ':' is ')+line.charAt(0).toLowerCase()+line.slice(1);
      else if(/^[a-z]+ed\s+(by|in|to|for|as|at|from|with|when|on|into)\b/i.test(line)&&!/^(need|seed|feed|speed|bleed|breed|shed|bed|red|led)\b/i.test(line))line=heading.replace(/\s*\(.*?\)\s*/g,' ').trim()+(plural(heading)?' are ':' is ')+line.charAt(0).toLowerCase()+line.slice(1);
      else if(VERBSTART.test(line)&&!/^\w+\s+(for|of)\b/i.test(line))line=heading.replace(/\s*\(.*?\)\s*/g,' ').trim()+' '+line.charAt(0).toLowerCase()+line.slice(1);
      else if(/^[a-z]/.test(line))line=heading+': '+line;
    }
    line.replace(/\s+(?=(?:How|What|Why|When|Where|Which|Who|Can|Could|Should|Would|Does|Do|Did|Is|Are|Explain|Describe|Outline|List|Define|Identify|Discuss|Compare|Summari[sz]e)\s+[a-z])/g,'\n').replace(/(\b[a-z]{3,}\s+[a-z]{3,})\s+(?=(?:The|A|An|In|At|On|For|Without|With|Because|If|When)\s+[a-z])/g,'$1\n').split(/\n|(?<=[.!?])\s+(?=[A-Z0-9(])/).forEach(x=>{x=x.trim();if(!x||ASK.test(x)||/\?$/.test(x))return;out.push(/[.!?]$/.test(x)?x:x+'.')});
  });
  return out.map(s=>s.replace(/^(risk|solution|problem|goal|note|aim|purpose|benefit|limitation|implication|caution|tip|reminder|warning|key point|takeaway|signs|critics|defenders|supporters)\s*:\s*([a-z])/i,(m,a,c)=>c.toUpperCase())).filter(s=>s.length>=20&&s.length<=400&&/[a-z]/i.test(s)&&!/^(sample notes|notes?:)/i.test(s));
}
const HASVERB=/\b(is|are|was|were|be|been|has|have|had|can|will|would|may|might|must|should|does|do|did|grew|began|became|led|made|took|gave|went|came|fell|rose|drew|held|kept|left|lost|built|brought|spread|won|ran|saw|found|thought|told|sent|met|paid|sold|bought|caught|taught|fought|wrote|broke|chose|spoke|drove|knew|threw|shook|stood|struck|meant|felt|set|put|cut|let|hit|split|shut|bound|sought|swore|fled|bore|forbade|overthrew)\b|\b[a-z]{3,}(?:s|ed)\b/;
function isProse(s){const w=words(s);if(w.length<6||!HASVERB.test(s)||/\?\?/.test(s)||(s.match(/[<>=≈~±×÷√∑∫∆Δσεμ]/g)||[]).length>1)return false;if(/(?:\b[A-Z][a-zA-Z0-9-]*\s+){3,}[A-Z]/.test(s.replace(/^\S+\s+/,'')))return false;const st=w.filter(x=>STOP.has(x)).length/w.length;const dig=(s.match(/\d/g)||[]).length/Math.max(1,s.length);return st>=0.12&&dig<0.15&&!/https?:|www\./i.test(s)}
function buildCorpus(notes){
  const blocks=slideBlocks(notes),sents=[],sblock=[];blocks.forEach((b,i)=>{if(b.titleSlide||b.obj&&!b.sum)return;b.sents.forEach(s=>{if((s.match(/\s\/\s/g)||[]).length>=2)return;sents.push(s);sblock.push(i)})});const df=new Map(),tf=new Map();
  sents.forEach(s=>{const st=new Set(cstems(s));st.forEach(x=>df.set(x,(df.get(x)||0)+1));cstems(s).forEach(x=>tf.set(x,(tf.get(x)||0)+1))});
  const N=Math.max(1,sents.length);
  const idf=x=>Math.log(1+N/(1+(df.get(x)||0)))+0.3;
  return {sents,df,tf,N,idf,blocks,sblock};
}
let CORPUS=null; // last corpus, used for weighting when grading
const idfOf=x=>CORPUS?CORPUS.idf(x):1.5;

/* ---- key terms ---- */
const PRON=/^(it|this|that|these|those|they|he|she|which|there|here|we|you|i|one|each|some|many|most|all|both|such)$/i;
function cleanTerm(t){t=t.replace(/\s*\([^)]*\)\s*/g,' ').replace(/^\s*(the|a|an)\s+/i,'').replace(/[\s,;:]+$/,'').trim();return t}
function okTerm(t){const w=words(t);return !JUNK.test(t)&&!clauseLike(t)&&!/(^|\s)\d/.test(t)&&!SYMS.test(t)&&!w.slice(1).some(x=>VERBS.has(x))&&w.length>=1&&w.length<=4&&!PRON.test(w[0])&&!STOP.has(w[0])&&!STOP.has(w[w.length-1])&&w.slice(1,-1).every(x=>!STOP.has(x)||x==='of'||x==='and')&&t.length<=48&&/[a-z]/i.test(t)}
const PASSIVE=/^(not\s+)?(\w+ed|split|set|made|found|used|known|given|taken|held|run|done|seen|built|shown|kept|lost|cut|put|sent|spent|thought|called)\b/i;
const plural=t=>{const raw=String(t).trim().split(/\s+/).pop()||'';if(/^[A-Z0-9]{2,}$/.test(raw))return false;const l=words(t).pop()||'';return /s$/.test(l)&&!/(ss|us|is|sis)$/.test(l)};
const REALV=s=>/\b(is|are|was|were|has|have|had|can|could|will|would|may|might|must|should|does|do|did)\b/i.test(s)||words(s).some(w=>LEX3.has(w)||LEXF.has(w)||w.length>4&&/ed$/.test(w)&&!/(eed|ered)$/.test(w)||/^(grew|began|became|led|made|took|gave|went|came|fell|rose|drew|held|kept|left|lost|built|brought|spread|won|ran|saw|found|sent|met|paid|sold|bought|fought|wrote|broke|chose|knew|meant|felt|set|put|cut|let)$/.test(w));
const WEAKB=/^(not\s+)?(\w+(er|al|ic|ous|ive|ble|ent|ant|ful|less)|illegal|legal|higher|lower|faster|slower|more|less|often|usually|common|rare|important|necessary|possible|likely|unlikely|unstable|stable|permanent|temporary|key|central|essential|vital|about|controlled|limited|used|found|based)\b/i;
function stemSim(a,b){const A=new Set(cstems(a)),B=new Set(cstems(b));let i=0;A.forEach(x=>{if(B.has(x))i++});return i/Math.max(1,Math.min(A.size,B.size))}
function bodyOK(b){b=String(b);const w=words(b);if(w.length<=4&&!REALV(b)&&!/^(a|an|the)\s/i.test(b))return false;if(w.length<3||SYMS.test(b)||/\?/.test(b))return false;if((b.match(/\d/g)||[]).length/Math.max(1,b.length)>0.08)return false;if(/\s[-–—]\s.*\s[-–—]\s/.test(b)||/[|]/.test(b)||/^[A-Z][a-z]+\s+[a-z]+\s+[—–]/.test(b))return false;return true}
function definitions(sents){
  sents=sents.filter(s=>!JUNK.test(s.split(/[:–—]|\s(?:is|are|refers to|means)\s/)[0]));
  const defs=[];const seen=new Set();
  sents.forEach((s,i)=>{let m;
    if((m=s.match(/^([A-Za-z0-9][^:]{1,58}?)(?:\s*:|\s[—–-])\s*(.{12,})$/))&&okTerm(cleanTerm(m[1]))&&bodyOK(m[2])&&!/^[A-Z][a-z]*\s+[A-Z]/.test(m[2].trim())){const term=cleanTerm(m[1]);if(!seen.has(term.toLowerCase())){seen.add(term.toLowerCase());defs.push({term,body:m[2].trim(),sent:s,i,verb:':',strong:false})}return}
    if((m=s.match(/^((?:the |a |an )?[A-Za-z0-9][\w\s'()\/+-]{1,58}?)\s+(is|are|was|were|refers to|means|describes|represents|consists of|is defined as|are defined as)\s+(.{10,})$/i))){
      const term=cleanTerm(m[1]);const body=m[3].trim();const art=((m[1].match(/^\s*(the|a|an)\s/i)||[])[1]||'').toLowerCase();if(okTerm(term)&&bodyOK(body)&&!PASSIVE.test(body)&&!seen.has(term.toLowerCase())){seen.add(term.toLowerCase());defs.push({term,body,sent:s,i,verb:m[2].toLowerCase(),strong:true,art})}}
  });
  return defs;
}
function keyTerms(C,defs){
  const cand=new Map();
  C.sents.forEach((s,si)=>{s.split(/[:;,()\[\].!?]|\s[–—-]\s/).forEach(seg=>{const raw=seg.replace(/[^A-Za-z0-9'\s-]/g,' ').split(/\s+/).filter(Boolean);
    for(let n=1;n<=3;n++)for(let i=0;i+n<=raw.length;i++){const g=raw.slice(i,i+n);const lw=g.map(x=>x.toLowerCase());
      if(STOP.has(lw[0])||STOP.has(lw[n-1])||NEG.has(lw[0])||lw.some(x=>x.length<2)||/^\d+$/.test(lw.join(''))||lw.slice(1,-1).some(x=>STOP.has(x)&&x!=='of'&&x!=='and'))continue;
      if(n===1&&(lw[0].length<4&&!/[A-Z]{2}/.test(g[0])))continue;
      const key=lw.join(' ');const c=cand.get(key)||{term:g.join(' '),count:0,sents:new Set(),caps:0};c.count++;c.sents.add(si);if(/[A-Z]/.test(g.join('').slice(1))||/^[A-Z0-9]{2,}$/.test(g[0]))c.caps++;cand.set(key,c)}})});
  const defset=new Set(defs.map(d=>d.term.toLowerCase()));
  const list=[...cand.entries()].map(([k,c])=>{const st=cstems(k);const w=st.reduce((a,x)=>a+idfOf(x),0)/Math.max(1,st.length);
    let score=Math.min(c.count,6)*w*(1+0.45*(st.length-1))+(c.caps?2.5:0)+(defset.has(k)?6:0)+(/\d/.test(k)&&/[a-z]/.test(k)?1:0);if(c.count<2&&!defset.has(k)&&!c.caps)score*=0.5;if(st.length===1&&!c.caps&&!defset.has(k))score*=k.length>=8?0.75:0.45;return {key:k,term:c.term,score,count:c.count,sents:[...c.sents],len:st.length,def:defset.has(k)}})
    .filter(x=>{if(!x.len||JUNK.test(x.key)||/(^|\s)\d/.test(x.key)||(words(x.key).some(w=>VERBS.has(w)&&!LEXBASE.has(w)&&!/s$/.test(w))||clauseLike(x.key))&&!defset.has(x.key))return false;const c=cand.get(x.key),def=defset.has(x.key),named=c.caps>0&&words(x.term).every(w=>!STOP.has(w));
      if(def)return true;if(x.len>1)return c.count>=2||(named&&/^[A-Z]/.test(x.term)&&x.term.split(/\s+/).every(w=>/^[A-Z0-9]/.test(w)||/^(of|and|cycle|chain|system|reaction|reactions|theory|law|effect)$/i.test(w)));
      return named||c.count>=2})
    .sort((a,b)=>b.score-a.score);
  const out=[];for(const t of list){if(out.some(o=>o.key.includes(t.key)||t.key.includes(o.key)))continue;out.push(t);if(out.length>=60)break}
  return out;
}
function pointsFrom(text,max=4,avoid=''){const raw=pointsFrom0(text,max+1,avoid);const good=raw.filter(p=>{const w=p.trim().split(/\s+/);if(w.length>1)return true;const x=w[0].toLowerCase();return /[0-9+]/.test(x)||x.length>=5&&!GENERIC.has(x)&&!TSTOP.has(x)&&!VERBS.has(x)&&!LEXBASE.has(x)&&!LEX3.has(x)&&!/(ly|ing|ed)$/.test(x)});return (good.length?good:raw).slice(0,max).map(p=>p.replace(/(^|\s)([a-z])(?=\s|$)/g,(m,a,c)=>new RegExp('(^|[^A-Za-z])'+c.toUpperCase()+'(?![A-Za-z])').test(String(text))?a+c.toUpperCase():m))}
function pointsFrom0(text,max=4,avoid=''){
  const src=String(text||'').replace(/\b(such as|e\.g\.?|for example|for instance)\b[^.;:]*/gi,' '),av=new Set(cstems(avoid));const chunks=[];let cur=[];
  const raw=src.toLowerCase().replace(/[’‘]/g,"'").replace(/[,;:()\[\]/.!?]/g,' | ').replace(/[^a-z0-9'\s+|-]/g,' ').replace(/(^|\s)-+|-+(\s|$)/g,' ').split(/\s+/);
  const content=w=>w&&w!=='|'&&!STOP.has(w)&&!NEG.has(w)&&!/^\d+$/.test(w);
  raw.forEach((w,i)=>{
    if(w==='of'&&cur.length&&cur.length<3&&content(raw[i+1])){cur.push(w);return}
    if(!cur.length&&/^(two|three|four|five|six|seven|eight|nine|ten|both|single|double)$/.test(w)&&content(raw[i+1])){cur.push(w);return}
    if(!content(w)||(!cur.length&&(GENERIC.has(w)||LEX3.has(w)||(VERBS.has(w)&&!/(ing|ed)$/.test(w))))){if(cur.length){chunks.push(cur);cur=[]}return}
    cur.push(w);if(cur.filter(x=>x!=='of').length===3){chunks.push(cur);cur=[]}
  });
  if(cur.length)chunks.push(cur);
  const acr=w=>new RegExp('\\b'+w.replace(/[.*+?^${}()|[\]\\]/g,'')+'\\b').test(src.toUpperCase())&&new RegExp('\\b'+w.toUpperCase().replace(/[.*+?^${}()|[\]\\]/g,'')+'\\b').test(src);
  const AUXW=/^(is|are|was|were|be|been|has|have|had|can|could|will|would|may|might|must|should|does|do|did|get|gets|got)$/;
  const tidy=c=>{c=c.filter((x,i)=>c.indexOf(x)===i);
    // drop a dangling verb after its subject ("atp synthase uses"), but keep verb + object ("resist changes", "keep moving")
    while(c.length>1){const l=c[c.length-1],p=c[c.length-2];if(GENERIC.has(l)||AUXW.test(l)||l==='of'||/^(across|along|around|within|throughout|onto|via|tend|tends|given|vs)$/.test(l)||(LEX3.has(l)&&!LEXBASE.has(p)&&!/ing$/.test(p))||(/ed$/.test(l)&&VERBS.has(l)&&!LEXBASE.has(p)))c.pop();else break}
    while(c.length>1&&(GENERIC.has(c[0])||AUXW.test(c[0])||LEX3.has(c[0])||c[0]==='of'||/^(across|along|around|within|vs)$/.test(c[0])))c.shift();
    return c};
  const ok1=w=>!GENERIC.has(w)&&!VERBS.has(w)&&!VERBS.has(w+'s')&&!VERBS.has(w+'es')&&!EFFV.has(w)&&!/ing$/.test(w)&&!VERBSTART.test(w)&&(w.length>=4||acr(w)||/[a-z]\d|\d[a-z]|\+/.test(w));
  const scored=chunks.map(tidy).filter(c=>c.length>1?c.some(w=>!GENERIC.has(w)&&!/^(two|three|four|five|six|seven|eight|nine|ten|both|single|double)$/.test(w)&&w.length>=4):ok1(c[0])).map(c=>{const st=cstems(c.join(' '));const fresh=st.filter(x=>!av.has(x));return {p:c.join(' '),st:new Set(st),s:fresh.reduce((a,x)=>a+idfOf(x),0)+(c.length>1?0.5:0),n:fresh.length}}).filter(x=>x.n>0&&x.p.length>2);
  const out=[];for(const x of scored.sort((a,b)=>b.s-a.s)){if(out.some(o=>[...x.st].every(z=>o.st.has(z))||o.p===x.p))continue;out.push(x);if(out.length>=max)break}
  return out.map(x=>x.p);
}

const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
let RAW='',CNT='',ARTS=new Map();
const withArt=t=>{const a=ARTS.get(String(t).toLowerCase());if(a)return a+' '+t;const th=theTerm(t);if(th!==t||/^(the|a|an)\s/i.test(t))return th;
  // the notes usually say "the X" (the Old Regime, the Enlightenment): follow them
  const esc=String(t).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),all=(CNT.match(new RegExp('\\b'+esc+'\\b','gi'))||[]).length,withThe=(CNT.match(new RegExp('\\bthe\\s+'+esc+'\\b','gi'))||[]).length;
  if(all>=1&&withThe/all>=0.5||/^[A-Z][a-z]+(\s+[A-Z][a-z-]+)+$/.test(t)&&!plural(t)&&!/'s\b/.test(t))return 'the '+t;return t};
function tcase(t){const fh=String(t).split(/\s+/)[0];if(/^[A-Z][a-z]+-[a-z]+$/.test(fh)&&new RegExp('[a-z,;(]\\s+'+fh.toLowerCase().slice(0,Math.max(4,fh.length-2)).replace(/-/g,'\\-')).test(RAW+' '+CNT))return fh.toLowerCase()+String(t).slice(fh.length);const fw0=String(t).split(/\s+/)[0];if(/^[A-Z][a-z]+$/.test(fw0)&&String(t).includes(' ')&&new RegExp('[a-z,;]\\s+'+fw0+'\\b').test(RAW)&&!new RegExp('[a-z,;]\\s+'+fw0.toLowerCase()+'\\b').test(RAW))return t;if(/^[A-Z0-9+-]{2,}/.test(t)||/\s[A-Z][a-z]/.test(t)&&/^[A-Z]/.test(t)&&!new RegExp('\\b'+t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(RAW)||/[A-Z]/.test(t.slice(1).replace(/[^A-Za-z]/g,'').slice(0,1)))return t;const esc=t.slice(1).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const lowerSeen=new RegExp('(^|[^A-Za-z])'+t.charAt(0).toLowerCase()+esc+'\\b').test(RAW),midCap=new RegExp('[a-z,;]\\s+'+t.charAt(0)+esc+'\\b').test(RAW),count=(CNT.match(new RegExp('\\b'+t.charAt(0)+esc+'\\b','g'))||[]).length;
  if(/[A-Z][\w-]*'s\b/.test(t))return t;
  const lowWhole=new RegExp('(^|[^A-Za-z])'+t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(RAW);const fw=t.split(/\s+/)[0];const fwLow=fw.length>2&&new RegExp('(^|[^A-Za-z])'+fw.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'')+'\\b').test(RAW);
  if(lowWhole||(fwLow&&!midCap))return t.toLowerCase().replace(/\b([a-z]+)\b/g,(m0,w)=>new RegExp('\\b'+w.toUpperCase()+'\\b').test(RAW)&&w.length<=6?w.toUpperCase():w);
  const adjLike=/(ent|ant|al|ic|ive|ous|ary|ory|ing|ed|ful|less|able|ible|ar|form|ory)$/i.test(fw)&&!/^[A-Z][a-z]+s$/.test(fw);
  return midCap||(!lowerSeen&&!adjLike&&count>=2&&words(t).length>1)?t:t.charAt(0).toLowerCase()+t.slice(1)}
const endDot=s=>/[.!?]$/.test(s)?s:s+'.';
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function blankOut(sent,term){const re=new RegExp('\\b'+term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i');if(!re.test(sent))return null;return sent.replace(re,'_____')}
function distractors(term,terms,sent,k,r){
  const tl=term.toLowerCase(),wl=words(term).length,sl=sent.toLowerCase();
  const pool=terms.filter(t=>{const x=t.term.toLowerCase();return x!==tl&&!x.includes(tl)&&!tl.includes(x)&&!sl.includes(x)&&Math.abs(words(t.term).length-wl)<=1&&(t.len>1||t.score>=3||t.def)});
  return shuffle(pool.slice(0,14),r).slice(0,k).map(t=>/^[A-Z][a-z]/.test(t.term)&&!/^[A-Z]/.test(term)?t.term.charAt(0).toLowerCase()+t.term.slice(1):t.term);
}

/* ===== Question maker ===== */
function lowerFirst(s){s=String(s);if(/^[B-Z]\s/.test(s)||/^A\s+[A-Z]/.test(s))return s;if(/^(A|An|The)\s+[a-z]/.test(s))return s.charAt(0).toLowerCase()+s.slice(1);return /^[A-Z][a-z]/.test(s)&&!/^[A-Z][a-z]+\s+[A-Z]/.test(s)&&!new RegExp('[a-z,;]\\s+'+s.split(' ')[0]+'\\b').test(RAW)?s.charAt(0).toLowerCase()+s.slice(1):s}
const STRIP_LEAD=/^(?:the\s+[\w\s-]{1,40}?\s+(?:states|says|shows|suggests|explains|predicts)\s+that\s+|it is (?:known|thought|believed) that\s+|this means that\s+|in (?:other words|general|short),?\s+)/i;
const clause=s=>{s=String(s).replace(STRIP_LEAD,'').replace(/^[,;:\s]+|[,;:\s.]+$/g,'').trim();const m=s.match(/^(when|if|after|once|before|while)\s+([^,]{4,80}),\s*(.{8,})$/i);return m?m[3]+' '+m[1].toLowerCase()+' '+m[2]:s};
const doVerb=t=>/^(the\s+)?\w+ing\b/i.test(String(t).trim())&&!/^(the\s+)?\w+ings\b/i.test(String(t).trim())?'does':/\band\b/i.test(t)||plural(t)?'do':'does';
const theTerm=t=>/^(law|laws|principle|theory|rule|effect|concept|process|cycle) of\b/i.test(t)?'the '+t:/'s\b/.test(t)||/^(the|a|an)\s/i.test(t)||plural(t)||words(t).length<2||!/(cycle|chain|system|process|law|effect|theory|model|principle|reaction|pathway|membrane|matrix|structure|rule|method|equation)$/i.test(t)?t:'the '+t;
const EFFV=new Set('causes cause allows allow enables enable prevents prevent reduces reduce increases increase decreases decrease regenerates regenerate drives drive powers power helps help captures capture protects protect controls control regulates regulate supplies supply converts convert stores store transports transport carries carry produces produce'.split(' '));
function splitEffect(s){const e=splitEffect0(s);if(e&&/\b(who|which|that|whose|whom|say|says|said|argue|argues|claim|claims|think|thinks|believe|believes)\b/i.test(e.subj))return null;if(e){const sw=e.subj.trim().split(/\s+/);if(/^(lower|higher|more|less|most|many|few|some|other|others|each|both|all|first|second|last|new|old|too|thin|thick|larger|smaller|faster|slower|greater)$/i.test(sw[0])||sw.length===1&&/^[A-Za-z][a-z]+$/.test(sw[0])&&!/s$/.test(sw[0])&&!/(ing|ion|ism|ity)$/.test(sw[0]))return null}if(e&&/\b(who|which|that|whose|whom)\b/i.test(e.subj))return null;if(e&&/^(lower|higher|more|less|most|many|few|some|other|others|each|both|all|first|second|last|new|old)$/i.test(e.subj.trim()))return null;if(e){const ws=e.subj.split(/\s+/);if(ws.length>1&&/ly$/i.test(ws[ws.length-1])&&!/^(only|early|family|supply|apply|assembly|ally|rally|monopoly|oligopoly|anomaly|italy|july|fly|reply)$/i.test(ws[ws.length-1])){e.verb=ws.pop()+' '+e.verb;e.subj=ws.join(' ')}}return e}
function splitEffect0(s){
  const w=s.replace(/[.!?]$/,'').split(/\s+/);
  for(let i=1;i<Math.min(w.length-2,10);i++){
    const v=w[i].toLowerCase().replace(/[,;:]$/,''),subj=w.slice(0,i).join(' '),two=v+' '+String(w[i+1]||'').toLowerCase();
    if(/[,;:]$/.test(w[i-1]))return null;
    if(/^(leads?|led) to$|^results? in$/.test(two))return {subj,verb:two,rest:w.slice(i+2).join(' ')};
    if(EFFV.has(v)&&(/s$/.test(v)||plural(subj)||/\band\b/i.test(subj)))return {subj,verb:v,rest:w.slice(i+1).join(' ')};
    if(VERBS.has(v)&&/[^s]s$/.test(v)&&!/^(is|was|has|does|means|states|says|happens|seems|appears|remains|matters|tends|forms|occurs|begins|starts|develops|arises|stops|ends|depends|consists|includes|involves|contains|requires|equals|lies|belongs|differs|varies)$/.test(v)&&i<=6)return {subj,verb:v,rest:w.slice(i+1).join(' ')};
    if(VERBS.has(v)||/^(is|are|was|were|has|have|can|will)$/.test(v))return null;
  }
  return null;
}
const short=(s,n=110)=>{s=clause(s);if(s.length<=n)return s;const cut=s.slice(0,n);return cut.slice(0,Math.max(cut.lastIndexOf(','),cut.lastIndexOf(' ')))};
/* ===== Theme layer: lecture structure and big-picture questions =====
   Slides are blocks separated by a blank line (the PDF reader ends every page with one).
   Concepts are scored across the WHOLE document (how many slides, titles, objectives/summary),
   and the top ones become themes. Theme questions get model answers built from several slides. */
const T_OBJ=/\b(objectives?|outcomes?|learning goals?|goals|agenda|outline|plan for today|today'?s plan|roadmap|contents)\b/i;
const T_SUM=/\b(summary|key takeaways?|takeaways|review|recap|conclusions?|putting it together|wrap[- ]?up|key points)\b/i;
const T_EX=/\b(example|examples|e\.g|case|case study|scenario|worked|practice|clinical|illustration|demo|exercise|activity|poll|discussion|quiz|assignment|readings?|references?|for next week)\b/i;
const NUMQ=/(^|[\s(])(\d+(?:[.,]\d+)?%?|\$\d[\d.,]*)(?=[\s).,?;:]|$)|\b1[5-9]\d\d\b|\b20\d\d\b/;
function slideBlocks(notes){
  let parts=String(notes||'').replace(/\r/g,'').split(/\n[ \t]*\n/).filter(b=>b.trim());
  // notes with no blank lines: a heading line or a run of a few lines counts as a "slide"
  if(parts.length<3){const lines=String(notes||'').replace(/\r/g,'').split('\n').filter(x=>x.trim());if(lines.length>=5){parts=[];let cur=[];const flush=()=>{if(cur.length)parts.push(cur.join('\n'));cur=[]};
    lines.forEach(l=>{const t=l.trim();const head=t.length<=60&&!/[.!?;]$/.test(t)&&t.split(/\s+/).length<=7&&!/^[\s·•▪◦‣*–-]/.test(t);if(head&&cur.length)flush();cur.push(l);if(!head&&cur.length>=3)flush()});flush()}}
  const out=[];
  parts.forEach(b=>{
    const rawLines=b.split('\n').map(x=>x.trim()).filter(x=>x&&!/^\d+$/.test(x)&&!/^##\s/.test(x));
    if(!rawLines.length)return;
    const lines=cleanNotes(rawLines.join('\n')).split('\n').map(x=>x.replace(/^\s*(?:[-*•·▪◦‣–]+|\d+[.)])\s*/,'').trim()).filter(x=>x&&!/^\d+$/.test(x));
    const first=rawLines[0].replace(/^\s*(?:[-*•·▪◦‣–]+|\d+[.)])\s*/,'');
    const title=lines.length&&lines[0].length<=80&&!/[.!?]$/.test(lines[0])&&lines[0].split(/\s+/).length<=10?lines[0]:'';
    const ex=T_EX.test(first)||rawLines.slice(0,2).some(x=>/^(example|e\.g\.|case|ex|clinical case)\b/i.test(x));
    const titleSlide=!out.length&&rawLines.length<=6&&/\n[ \t]*\n[\s\S]*\n[ \t]*\n/.test(notes)&&/\b(lecture|lec|week|wk|topic|unit|chapter|module|session)\s*\d+|(^|\n)\s*[A-Z]{2,5}\s?\d{3,4}\b|\b(dr|prof)\.?\s+[A-Z]/i.test(b);
    out.push({titleSlide,title,first,obj:T_OBJ.test(first),sum:T_SUM.test(first),ex,text:lines.join('\n'),sents:sentencesOf(b)});
  });
  if(out.length<3)out.forEach(B=>{B.obj=B.sum=B.ex=B.titleSlide=false});
  out.forEach(B=>{if(B.text.split('\n').length>12){B.obj=false;B.ex=B.ex&&B.text.split('\n').length<=20}});
  let sec=-1;
  out.forEach((B,i)=>{const ls=B.text.split('\n').filter(Boolean);B.divider=!!B.title&&!B.sents.length&&ls.length<=2&&!B.obj&&!B.sum&&!B.titleSlide&&(/^[A-Z\s&-]{4,}$/.test(ls[0])||ls.length===1);if(B.divider)sec=i;else if(B.sum||B.obj)sec=-1;B.sec=B.divider?-1:sec});
  out.forEach((B,i)=>{B.i=i;B.stems=new Set(cstems(B.text));B.head=/\s(vs\.?|versus)\s/i.test(B.title||'')?'':(B.title||'').replace(/^(stage|step|part|phase|section)\s*\d+\s*[:\u2013\u2014-]\s*/i,'').replace(/\s*\(.*?\)\s*/g,' ').split(/\s*[:\u2013\u2014]\s*|\s-\s|\s+(?:vs\.?|versus)\s+/i)[0].trim().toLowerCase()});
  return out;
}
// the lecture's own topic, from the title slide ("Lecture 14: Cellular Respiration" -> "cellular respiration")
function docTopic(blocks){
  if(!blocks.length)return '';
  const lines=blocks[0].text.split('\n').concat(blocks[0].first?[]:[]);
  const PRE=/\b(?:lecture|lec|week|wk|topic|unit|chapter|ch|module|session|part|l)\s*\.?\s*\d+[a-z]?\s*[:.\-–—]?\s*/i;
  let pick='';
  for(let k=0;k<lines.length;k++){const L=lines[k];const m=L.match(PRE);if(m){const rest=L.slice(m.index+m[0].length).trim();pick=rest||(lines[k+1]||'');break}}
  if(!pick)pick=lines.find(x=>!/^[A-Z]{2,5}\s?\d{3,4}\b/.test(x)&&!/\b(dr|prof|professor|instructor)\b\.?/i.test(x))||'';
  pick=pick.replace(/^[A-Z]{2,5}\s?\d{3,4}\b\s*[:\-–—]?\s*/,'').replace(/\b(fall|winter|spring|summer|autumn)\s+\d{4}\b.*$/i,'').replace(/[:\-–—|].*$/,'').replace(/\b(dr|prof)\.?\s.*$/i,'').trim();
  if(!pick||pick.split(/\s+/).length>6||!/[a-z]/i.test(pick)||JUNK.test(pick)||/[,&\/]/.test(pick))return '';
  return pick.split(/\s+/).map((w,i)=>/^[A-Z0-9]{2,}$/.test(w)&&!/^[A-Z\s]+$/.test(pick)?w:/^[A-Z]/.test(w)&&new RegExp('[a-z,;]\\s+'+w.charAt(0)+w.slice(1).toLowerCase()+'\\b').test(RAW)?w.charAt(0)+w.slice(1).toLowerCase():w.toLowerCase()).join(' ');
}
const TSTRUCT=/^(causes?|consequences?|effects?|impacts?|implications?|legacy|origins?|types?|factors?|advantages?|limitations?|applications?|regulation|benefits?|risks?|functions?|significance)$/i;
const TSTOP=new Set('stage step phase response responses firms firm company companies run term long-term short-term contents data more people participants participant people person persons situation situations behaviour behavior decisions decision course state states results result example examples things thing problem problems role uses use stages steps levels changes change time part parts number amount way ways type types individual individuals others group members cells cell body study studies researchers student students rate rates value values level data information model models factor effect effects cause causes'.split(' '));
const hasAll=(set,st)=>st.length>0&&st.every(x=>set.has(x));
// score every candidate concept across the whole lecture
function concepts(C,terms,defs,topic){
  const B=C.blocks,defset=new Map(defs.map(d=>[d.term.toLowerCase(),d])),tst=cstems(topic||'');
  const list=[];const seenT=new Set(terms.map(t=>t.term.toLowerCase()));
  // slide headings are concepts too, even when no sentence repeats them
  const heads=[];B.forEach(b=>{if(!b.head||b.obj||b.sum||b.ex||/\?$/.test(b.title)||/^(why|what|how|when|which|who|where)\b/i.test(b.head))return;const h=b.head.replace(/^the\s+/,'');if(seenT.has(h)||h.split(/\s+/).length>4||!okTerm(h))return;seenT.add(h);const orig=(b.title.match(new RegExp(h.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'))||[h])[0];heads.push({term:/^[A-Z\s]+$/.test(orig)?h:orig,count:1,len:cstems(h).length})});
  for(const t of terms.concat(heads)){
    if(!okTerm(t.term)||JUNK.test(t.term)||/\d/.test(t.term))continue;
    const st=cstems(t.term);if(!st.length)continue;
    let sl=0,exSl=0,tit=0,os=0,hh=0;const lt=t.term.toLowerCase();
    for(const b of B){if(!hasAll(b.stems,st))continue;if(b.ex){exSl++;continue}sl++;if(b.title&&hasAll(new Set(cstems(b.title)),st))tit++;if(b.head){const hs=cstems(b.head);if(hs.length===st.length&&hasAll(new Set(hs),st)||st.length===1&&TSTRUCT.test(lt)&&b.head.startsWith(lt))hh++}if(b.obj||b.sum)os++}
    if(!sl)continue;
    const def=defset.has(lt),topicT=tst.length&&(hasAll(new Set(tst),st)||hasAll(new Set(st),tst));
    let score=sl+1*Math.min(2,tit)+2*Math.min(2,hh)+1.5*Math.min(2,os)+(def?1.5:0)+0.25*Math.min(t.count,10)+(st.length>1?0.5:0)+(topicT?4:0);
    const named=/^[A-Z0-9]{2,}/.test(t.term)||/[A-Z]/.test(t.term.slice(1));
    const lw=words(t.term),last=lw[lw.length-1]||'';
    const struct=st.length===1&&TSTRUCT.test(lt);
    const first=lw[0]||'';
    const vague=/^(stronger|weaker|larger|smaller|higher|lower|greater|better|worse|faster|slower|longer|shorter|more|less|most|least|very|much|many|few|several|other|same|different|new|old|high|low|large|small|good|bad|main|key|major|minor|only|first|second|last|next|each|every|real|typical|overall|general|specific)$/.test(first);
    let generic=(vague&&!hh)||(!def&&!hh&&(/\b(and|or)\b/.test(lt)||VERBS.has(first)||LEXBASE.has(first)&&!/(ing|ion|ance|ence|ment)$/.test(first)))||(st.length===1&&!def&&!hh&&tit<2&&!(named&&/^[A-Z0-9]{2,}$/.test(t.term)&&hh))||TSTOP.has(lt)||TSTOP.has(last)&&!def&&!hh||STOP.has(last)||NEG.has(last)||(VERBS.has(last)||LEX3.has(last)||/ed$/.test(last))&&!def;
    let disp=t.term;
    if(struct){generic=!(hh&&topic);disp=lt+' of '+topic}
    if(named&&/^[A-Z0-9]{2,}$/.test(t.term)&&!def&&!hh)generic=true;
    if(st.length===1&&!def&&!hh&&!named&&/s$/.test(lt))generic=true;
    if(!def&&!hh&&/(ic|al|ous|ive|ful|less|able|ible)$/.test(last)&&!/^(arrival|approval|interval|removal|survival|potential|material|capital|chemical|signal|animal|criminal|individual|professional|initiative|incentive|objective|narrative|alternative|representative|executive|derivative|detective|motive)$/.test(last))generic=true;
    if(generic)score*=0.5;
    list.push({defSent:def?defset.get(lt).sent:'',term:t.term,disp,key:t.key||t.term.toLowerCase(),st,sl,exSl,tit,hh,os,def,count:t.count,score,generic,topic:!!topicT});
  }
  list.sort((a,b)=>b.score-a.score);
  return list;
}
function pickThemes(cs,max=8){
  const out=[];
  for(const c of cs){
    if(out.length>=max)break;
    if(c.sl<2&&!(c.def&&(c.tit||c.os)))continue;
    if(c.score<3||c.generic||c.score<0.25*cs[0].score)continue;
    if(!(c.def||c.hh||c.tit>=2||(c.os>=1&&c.sl>=3)))continue;
    if(c.st.length===1&&!c.def&&!c.hh&&cs.some(o=>o!==c&&o.st.length>1&&o.st.includes(c.st[0])&&o.score>=0.5*c.score&&!o.generic))continue;
    if(out.some(o=>c.st.every(x=>o.st.includes(x))||o.st.every(x=>c.st.includes(x))))continue;
    out.push(c);
  }
  return out;
}
const TCAUSAL=/\b(because|so that|so |therefore|leads? to|results? in|causes?|allows?|enables?|which means|in order to|by |drives?|prevents?|increases?|reduces?|depends? on)\b/i;
const TANAPH=/\b(this|these)\s+(?=(is|are|was|were|into|in|to|for|of|from|with|by|can|will|may|helps?|means|shows|turns?|makes?|leads?|allows?|gives?)\b)|\bthose\s+(?=(is|are|was|were|can|will|may)\b)|\b(this|these|those)\s*[.,;:]|\b(turn|put|apply|bring)s?\s+(it|this|them)\b/i;
const TPRON=/^(it|its|they|their|this|these|those|that|such|he|she|both|each)\b/i;
// sentences that explain a theme, scored for how much they say about the big picture
function clusterOf(C,th,all,others){
  const out=[];const seen=new Set();
  C.sents.forEach((s,i)=>{
    const b=C.blocks[C.sblock[i]];if(!b||b.ex||b.obj&&!b.sum||seen.has(s)||/\s\/\s/.test(s))return;
    const ss=new Set(cstems(s));
    const tst=new Set(cstems(b.title||'')),inTitle=b.title&&hasAll(tst,th.st);
    const hw=th.st[th.st.length-1],inSection=th.st.length>1&&!!b.head&&tst.has(hw)&&ss.has(hw)&&!(others||all).some(o=>o!==th&&o.st.length>1&&b.head&&hasAll(new Set(cstems(b.head)),o.st));
    const dv=b.sec>=0&&C.blocks[b.sec],inDiv=!!dv&&dv.head&&hasAll(new Set(cstems(dv.head)),th.st)&&cstems(dv.head).length<=th.st.length+1;
    const hasT=th.st.length>1?new RegExp('\\b'+th.term.replace(/s$/i,'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/[-\s]+/g,'[-\\s]+')+'(s|es)?\\b','i').test(s):hasAll(ss,th.st);
    if(!hasT&&!inTitle&&!inSection&&!inDiv)return;
    if(!isProse(s)||!REALV(s)||/^(how|what|why|whether|which|who)\b/i.test(s)||TPRON.test(s)||TANAPH.test(s)||NUMQ.test(s)&&(s.match(/\d/g)||[]).length>2||s.split(/\s+/).length>40||/[?]/.test(s)||SYMS.test(s))return;
    seen.add(s);
    let sc=0;
    if(new RegExp('^(the\\s+|a\\s+|an\\s+)?'+th.term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'s?\\b','i').test(s))sc+=2.5;
    if(/\b(is|are|was|were|refers to|means)\b/.test(s)&&hasT)sc+=1;
    if(b.sum)sc+=1.5;
    if(th.defSent&&s===th.defSent)sc+=2.5;
    if(inTitle&&b.head&&hasAll(new Set(cstems(b.head)),th.st))sc+=1;
    if(TCAUSAL.test(s))sc+=0.8;
    sc+=0.3*Math.min(3,all.filter(o=>o!==th&&hasAll(ss,o.st)).length);
    if(!hasT)sc-=inTitle?0.8:inDiv?0.6:1.2;
    const sl0=s.toLowerCase().replace(/^(the|a|an)\s+/,'');
    if(!inTitle&&(others||all).some(o=>o!==th&&!th.st.every(x=>o.st.includes(x))&&sl0.startsWith(o.term.toLowerCase())))sc-=1.5;
    if(/\d/.test(s))sc-=0.8;
    sc-=0.04*Math.max(0,s.split(/\s+/).length-24);
    out.push({s,i,b:C.sblock[i],sc});
  });
  return out.sort((a,b)=>b.sc-a.sc);
}
function cohesion(C,pick,th,others){
  if(new Set(pick.map(c=>c.b)).size>=2||!pick.length)return pick;
  const raw=t=>words(t).filter(w=>!STOP.has(w)&&w.length>3&&!GENERIC.has(w)&&!TSTOP.has(w)).map(stem);
  const tw=new Set(raw(th.term));
  const ps=new Set(pick.flatMap(c=>raw(c.s)).filter(x=>!tw.has(x)));
  let best=null,bs=0;
  C.sents.forEach((s,i)=>{const b=C.sblock[i],bk=C.blocks[b];if(b===pick[0].b||!bk||bk.ex||bk.obj&&!bk.sum||!isProse(s)||!REALV(s)||TPRON.test(s)||TANAPH.test(s)||/\d/.test(s)||/\s\/\s/.test(s)||s.split(/\s+/).length>32)return;
    const ss=cstems(s),sset=new Set(ss);if((others||[]).some(o=>o!==th&&!o.st.every(x=>th.st.includes(x))&&hasAll(sset,o.st)&&!pick.some(p=>hasAll(new Set(cstems(p.s)),o.st))))return;
    const shared=[...new Set(raw(s))].filter(x=>ps.has(x));let sc=shared.length*1.5;if(hasAll(sset,th.st))sc+=3;else if(shared.length<2)return;if(bk.sum)sc+=0.5;if(TCAUSAL.test(s))sc+=0.5;
    if(shared.length>=1&&sc>bs){bs=sc;best={s,i,b,sc}}});
  return best&&bs>=4?[...pick.sort((a,b)=>a.i-b.i),best]:pick;
}
function synth(cl,maxS,maxW){
  const pick=[],usedB=new Set();let w=0;
  const jac=(a,b)=>{const A=new Set(cstems(a)),B=new Set(cstems(b));let i=0;A.forEach(x=>{if(B.has(x))i++});return i/Math.max(1,Math.min(A.size,B.size))};
  for(const c of cl){if(pick.length>=maxS)break;if(pick.some(p=>jac(p.s,c.s)>=0.6))continue;if(usedB.has(c.b)&&cl.some(o=>!usedB.has(o.b)&&!pick.includes(o)&&o.sc>=c.sc-1&&!pick.some(p=>jac(p.s,o.s)>=0.6)))continue;const n=c.s.split(/\s+/).length;if(w+n>maxW&&pick.length>=2)continue;pick.push(c);usedB.add(c.b);w+=n}
  return pick.sort((a,b)=>a.i-b.i);
}
function themePoints(pick,avoid,all,maxP){
  const pts=[];const seen=[];
  const imp=p=>{const ps=new Set(cstems(p));return all.some(o=>hasAll(ps,o.st))?1:0};
  pick.forEach(c=>{const cand=pointsFrom(c.s,3,avoid).filter(p=>!/\d/.test(p)&&!(p.split(/\s+/).length===1&&(GENERIC.has(p)||TSTOP.has(p)||p.length<5))).sort((a,b)=>imp(b)-imp(a)||b.split(/\s+/).length-a.split(/\s+/).length).slice(0,2);cand.forEach(p=>{const ps=cstems(p);if(seen.some(q=>ps.every(x=>q.includes(x))||q.every(x=>ps.includes(x))))return;seen.push(ps);pts.push(p)})});
  return pts.slice(0,maxP);
}
// "It ..." form of a sentence whose subject is the theme, for big-picture MC options
let C_SUM=()=>false;
function statementOf(cl,th){
  const ord=[...cl].sort((a,b)=>(b.s===th.defSent?3:0)+(/\b(is|are|means|refers to)\b/.test(b.s)?1:0)+(C_SUM(b)?1:0)-((a.s===th.defSent?3:0)+(/\b(is|are|means|refers to)\b/.test(a.s)?1:0)+(C_SUM(a)?1:0)));
  for(const c of ord){
    const m=c.s.match(new RegExp('^(?:the\\s+|a\\s+|an\\s+)?(?:[A-Za-z-]+\\s+)?'+th.term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(s)?\\s+(is|are|was|were|has|have|can|does|do|[a-z]+s)\\s+(.{12,})$','i'));
    if(!m)continue;const pl=plural(th.term)||!!m[1];
    let v=m[2].toLowerCase();if(pl&&v==='is')v='are';
    if(/^(is|are|was|were)$/.test(v)&&WEAKB.test(m[3])&&!/^(\w+er)\s+(of|for|that|who|which)\b/i.test(m[3]))continue;
    const txt=(pl?'They ':'It ')+v+' '+m[3].replace(/[;:].*$/,'').replace(/[.!?,]+$/,'');
    if(txt.split(/\s+/).length>26||txt.split(/\s+/).length<5)continue;
    return txt;
  }
  return '';
}
function themeQuestions(C,themes,diff,r,topic,cs){
  const others=(cs||themes).filter(c=>!c.generic&&(c.def||c.hh)).slice(0,40).concat(themes);
  const out=[];const all=themes;
  const maxS=diff<=2?3:diff===3?3:4,maxW=diff<=2?60:diff===3?75:95,maxP=diff<=2?4:5;
  const plUsed=th=>{if(plural(th.term)||ARTS.has(th.term.toLowerCase())||/^[A-Z0-9]{2,}$/.test(th.term))return false;const t=tcase(th.term),w=withArt(t);if(w!==t)return false;if(/(ion|ity|ism|ness|ics|ance|ence|ment|ure|th|gy|sis|ing|ship|dom|ure)$/i.test(th.term))return false;const esc=th.term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const T=CNT+' '+C.blocks.map(b=>b.title).join(' ');const np=(T.match(new RegExp('\\b'+esc+'s\\b','gi'))||[]).length,ns=(T.match(new RegExp('\\b'+esc+'\\b','gi'))||[]).length;return np>=1&&np>=0.5*ns};
  const ALLT=C.sents.join(' ');
  const lc=t=>{const f=String(t).split(/\s+/)[0];return /^[A-Z][a-z]+$/.test(f)&&/\s/.test(t)&&new RegExp('(^|[^A-Za-z])'+f.toLowerCase()+'\\b').test(ALLT)&&!new RegExp('\\b[a-z]+[,;]?\\s+'+f+'\\b').test(ALLT)?f.toLowerCase()+String(t).slice(f.length):t};
  const disp0=th=>th.disp&&th.disp!==th.term?'the '+th.disp:plUsed(th)?tcase(th.term)+'s':withArt(tcase(th.term));
  const disp=th=>lc(disp0(th));
  const cls=new Map(themes.map(th=>[th,clusterOf(C,th,all,others)]));
  C_SUM=c=>!!(C.blocks[c.b]&&C.blocks[c.b].sum);
  const stmts=new Map(themes.map(th=>[th,th.topic?'':statementOf(cls.get(th),th)]));
  for(const th of themes){
    const cl=cls.get(th);if(cl.length<2)continue;
    let pick=synth(cl,maxS,maxW);if(new Set(pick.map(c=>c.b)).size<2&&pick.length<2)continue;
    if(new Set(pick.map(c=>c.b)).size<2){pick=cohesion(C,pick.length>=maxS?pick.slice(0,maxS-1):pick,th,others.concat(themes))}
    const X=disp(th),XS=cap(X),pl=plural(th.term)||plUsed(th);
    const text=cl.map(c=>c.s).join(' ');
    const ptxt=pick.map(c=>c.s).join(' ');
    const proc=/(cycle|pathway|chain|stages|phases)$/i.test(th.term)||new Set((ptxt.match(/\b(first|then|next|stages?|steps?|phases?|followed by|in turn)\b/gi)||[]).map(x=>x.toLowerCase())).size>=2;
    const verb=pl?'are':'is',matter=pl?'they matter':'it matters';
    // a second theme this one is tied to (shares sentences), used for harder wording
    let link=null,linkS=null;
    for(const o of all){if(o===th)continue;const both=cl.find(c=>hasAll(new Set(cstems(c.s)),o.st));if(both){link=o;linkS=both;break}}
    const works=pl?'work':'works',it=pl?'they':'it',dep=pl?'they depend':'it depends';
    let q;
    const v=Math.floor(r()*2);
    const bare=!pl&&X===tcase(th.term)&&/\s/.test(th.term)&&/^[a-z]/.test(X);
    if(diff<=1)q=proc?(v?'Describe how '+X+' works overall.':'Explain the main steps of '+X+' and what '+(pl?'they achieve':'it achieves')+'.'):(v||bare?'Explain the main idea of '+X+'.':'What '+verb+' '+X+', and why '+(pl?'are they':'is it')+' important'+(topic&&!hasAll(new Set(cstems(th.disp||th.term)),cstems(topic))&&!hasAll(new Set(cstems(topic)),th.st)?' in '+topic:'')+'?');
    else if(diff===2)q=proc?'How does '+X+' work overall, and why does it matter?':bare?'Explain the main idea of '+X+' and why '+matter+'.':'Explain '+X+': what '+(pl?'they are':'it is')+' and why '+matter+'.';
    else if(diff===3)q=proc?(link?'Explain how '+X+' '+works+' and how '+(pl?'they connect':'it connects')+' to '+disp(link)+'.':'Explain how '+X+' '+works+' and why '+matter+'.'):(link?'Explain '+(bare?'the main idea of ':'')+X+' and how '+(pl?'they connect':'it connects')+' to '+disp(link)+'.':'Explain '+(bare?'the main idea of ':'')+X+' and why '+matter+'.');
    else{const how=proc?'how '+it+' '+works:'what '+(pl?'they are':'it is');q=bare?'Explain the main idea of '+X+' in depth: '+how.replace(/^what it is$/,'what it involves')+(link?', why '+matter+', and how it relates to '+disp(link):', and why '+matter)+'.':link?'Explain '+X+' in depth: '+how+', why '+matter+', and how '+(pl?'they relate':'it relates')+' to '+disp(link)+'.':'Explain '+X+' in depth: '+how+', what '+dep+' on, and why '+matter+'.'}
    let sel=pick;if(diff>=3&&linkS&&!sel.includes(linkS))sel=[...sel.slice(0,maxS-1),linkS].sort((a,b)=>a.i-b.i);
    const ideal=sel.map(c=>endDot(c.s)).join(' ');
    const points=themePoints(sel,th.term,all,maxP);if(points.length<2)continue;
    // big-picture MC: which statement describes this theme? distractors describe other themes
    let mc=null;const st=stmts.get(th);
    if(st){const ds=themes.filter(o=>o!==th&&stmts.get(o)&&!hasAll(new Set(cstems(stmts.get(o))),th.st)).map(o=>stmts.get(o));
      if(ds.length>=3)mc={mcq:(diff<=2?'Which statement best describes ':'Which statement about ')+X+(diff<=2?'?':' is correct?'),mcAnsText:st,mcThemeDs:ds}}
    out.push(Object.assign({kind:'theme',broad:true,lv:[1,2,3,4,5],src:'theme:'+th.term,term:th.term,theme:th.term,q,ideal,core:ideal,points,nslides:new Set(sel.map(c=>c.b)).size,cent:th.score},mc||{}));
  }
  // summary/review lines such as "Causes: privilege, Enlightenment ideas, fiscal crisis"
  if(topic){
    const past=(CNT.match(/\b(was|were|had)\b/g)||[]).length>(CNT.match(/\b(is|are|has)\b/g)||[]).length;
    C.sents.forEach((s0,i)=>{const bk=C.blocks[C.sblock[i]];if(!bk||!bk.sum)return;
      const m=s0.match(/^(causes?|consequences?|effects?|impacts?|legacy|origins?|stages|phases|types|factors|advantages|disadvantages|limitations|benefits|risks|functions)\s*:\s*(.{10,})$/i);if(!m)return;
      const items=m[2].replace(/[.!?]$/,'').split(/\s*(?:,|;|\band\b|\u2192|\bbecomes\b)\s*/).map(x=>x.trim()).filter(x=>x&&x.split(/\s+/).length<=6);if(items.length<3)return;
      const w=m[1].toLowerCase(),W=/s$/.test(w)||w==='legacy'?w:w+'s';
      const sup=[];items.forEach(it=>{const st=cstems(it).filter(x=>!GENERIC.has(x));if(!st.length)return;const f=C.sents.map((x,j)=>({s:x,i:j,b:C.sblock[j]})).find(c=>c.b!==bk.i&&!C.blocks[c.b].ex&&isProse(c.s)&&REALV(c.s)&&!TPRON.test(c.s)&&!TANAPH.test(c.s)&&!/\d/.test(c.s)&&st.every(x=>new Set(cstems(c.s)).has(x)));if(f&&!sup.some(o=>o.s===f.s))sup.push(f)});
      const pick=sup.slice(0,diff<=2?2:3);
      const lead='The main '+W+' '+(past?'were':'are')+' '+items.slice(0,-1).join(', ')+' and '+items[items.length-1]+'.';
      const q=(diff<=2?'What '+(past?'were':'are')+' the main '+W+' of '+topic+'?':'Explain the main '+W+' of '+topic+' and how they are connected.');
      out.push({kind:'theme',broad:true,lv:[1,2,3,4,5],src:'sum:'+i,term:w,theme:w+' of '+topic,q,ideal:[lead,...pick.map(c=>endDot(c.s))].join(' '),core:lead,points:items.slice(0,5).map(x=>x.toLowerCase()),nslides:1+new Set(pick.map(c=>c.b)).size,cent:8});
    });
  }
  for(let k=out.length-1;k>=0;k--){const o=out[k];if(o.kind==='theme'&&!/^sum:/.test(o.src)&&TSTRUCT.test(o.term)&&out.some(x=>/^sum:/.test(x.src)&&x.term===o.term.toLowerCase()))out.splice(k,1)}
  // a slide of bullet points about one titled idea: "What are the key points about X?"
  const skey=t=>cstems(t||'').sort().join(' ');const haveT=new Set(out.map(o=>skey(o.term)));
  C.blocks.forEach(bk=>{
    if(!bk.title||bk.obj||bk.sum||bk.ex||bk.titleSlide||bk.divider||/[?\d=|:]|\s(vs\.?|versus)\s/i.test(bk.title)||/^(why|what|how|when|which|who)\b/i.test(bk.title))return;
    const T0=bk.title.replace(/\s*\(.*?\)\s*/g,' ').trim();if(!okTerm(T0)||T0.split(/\s+/).length>5||TSTOP.has(T0.toLowerCase())||/^(introduction|overview|summary|review|recap|conclusion|outline|agenda|applications?|examples?|questions?|references?|readings?|discussion)$/i.test(T0)||haveT.has(skey(T0)))return;
    const items=bk.text.split('\n').slice(1).map(x=>x.replace(/^[\s·•▪◦‣*–-]+/,'').trim()).filter(x=>x.split(/\s+/).length>=3&&/[a-z]{3}/.test(x)&&!SYMS.test(x)&&!/[=|]/.test(x)&&(x.match(/\d/g)||[]).length<=2&&!JUNK.test(x)&&!/^(fig|figure|source|image)\b/i.test(x));
    if(items.length<2)return;
    const X=/^[A-Z](\s|$)|^[A-Z]{2,}/.test(T0)?withArt(T0):lc(withArt(tcase(T0))),pl=plural(T0);
    const ideal=cap(X)+': '+items.slice(0,5).map(x=>lowerFirst(x.replace(/[.;]+$/,'').replace(/\s*(?:→|->)\s*/g,' leads to '))).join('; ')+'.';
    const pts=[];items.slice(0,5).forEach(x=>{const p=pointsFrom(x,1,T0)[0];if(p&&!pts.includes(p)&&!/\d/.test(p))pts.push(p)});if(pts.length<2)return;
    const q=diff<=1?'What are the key points about '+X+'?':diff<=3?'Explain '+X+': what '+(pl?'they are':'it is')+' and what affects '+(pl?'them':'it')+'.':'Explain '+X+' in detail, covering each of the main points on this topic.';
    out.push({kind:'theme',broad:true,lv:[1,2,3,4,5],src:'slide:'+bk.i,term:T0,theme:T0,q,ideal,core:ideal,points:pts.slice(0,4),nslides:1,cent:2.5});
  });
  // links between two themes that are explained together on different slides
  const linkN=new Map();
  for(let a=0;a<themes.length;a++)for(let b=a+1;b<themes.length;b++){
    const A=themes[a],B=themes[b];
    if(A.st.some(x=>B.st.includes(x)))continue;
    if((linkN.get(A)||0)>=2||(linkN.get(B)||0)>=2)continue;
    const co=cls.get(A).filter(c=>{const ss=new Set(cstems(c.s));return hasAll(ss,B.st)&&themes.filter(o=>hasAll(ss,o.st)).length<=2&&!/,[^,]+,/.test(c.s)});if(!co.length)continue;
    linkN.set(A,(linkN.get(A)||0)+1);linkN.set(B,(linkN.get(B)||0)+1);
    const aBest=cls.get(A).find(c=>!co.includes(c)),bBest=cls.get(B).find(c=>!co.includes(c)&&c!==aBest);
    const sel=[co[0],aBest,bBest].filter(Boolean).filter((c,i,arr)=>arr.findIndex(o=>o.s===c.s)===i);
    if(new Set(sel.map(c=>c.b)).size<2)continue;
    const XA=disp(A),XB=disp(B);
    const points=themePoints(sel,A.term+' '+B.term,all,diff<=2?3:4);if(points.length<2)continue;
    out.push({kind:'relate',broad:true,lv:[1,2,3,4,5],src:'link:'+A.term+'|'+B.term,term:A.term,theme:A.term,theme2:B.term,q:'How '+(plural(A.term)||plUsed(A)?'are ':'is ')+XA+' related to '+XB+'?',ideal:sel.map(c=>endDot(c.s)).join(' '),core:co[0].s,points,nslides:new Set(sel.map(c=>c.b)).size,cent:(A.score+B.score)/2});
  }
  // explicit comparisons: "A vs B" slide titles, backed by each side's explanation elsewhere
  C.blocks.forEach(bk=>{
    const m=(bk.title||'').match(/^(.{3,40}?)\s+(?:vs\.?|versus)\s+(.{3,40})$/i);if(!m||bk.ex)return;
    let a=m[1].trim().replace(/\s*\(.*\)\s*/g,''),b=m[2].trim().replace(/\s*\(.*\)\s*/g,'');
    if(a.split(/\s+/).length===1&&b.split(/\s+/).length>1)a=a+' '+b.split(/\s+/).pop();
    else if(a.split(/\s+/).length===1&&b.split(/\s+/).length===1){const cnt={};C.sents.forEach(x=>{const re=new RegExp('\\b'+a+'\\s+([a-z]{4,})\\b','gi');let mm;while((mm=re.exec(x)))if(!STOP.has(mm[1].toLowerCase()))cnt[mm[1].toLowerCase()]=(cnt[mm[1].toLowerCase()]||0)+1});const nn=Object.entries(cnt).sort((x,y)=>y[1]-x[1])[0];if(nn){a=a+' '+nn[0];b=b+' '+nn[0]}}
    const A0=tcase(a.replace(/\s*\(.*\)\s*/g,'')),B0=tcase(b.replace(/\s*\(.*\)\s*/g,''));
    if(!okTerm(A0)||!okTerm(B0))return;
    const sa=cstems(A0),sb=cstems(B0);
    const inBlock=C.sents.map((s,i)=>({s,i,b:C.sblock[i]})).filter(c=>c.b===bk.i&&isProse(c.s)&&!TPRON.test(c.s)&&!/\d/.test(c.s));
    const else_=(st)=>C.sents.map((s,i)=>({s,i,b:C.sblock[i]})).find(c=>c.b!==bk.i&&!C.blocks[c.b].ex&&isProse(c.s)&&!TPRON.test(c.s)&&hasAll(new Set(cstems(c.s)),st)&&/\b(is|are)\b/.test(c.s));
    const extra=[else_(sa),else_(sb)].filter(Boolean);
    const sel=[...inBlock.slice(0,3),...extra].filter((c,i,arr)=>arr.findIndex(o=>o.s===c.s)===i).sort((x,y)=>x.i-y.i);
    if(sel.length<2)return;
    const points=themePoints(sel,A0+' '+B0,themes,diff<=2?3:4);if(points.length<2)return;
    const XA=withArt(lowerFirst(A0)),XB=withArt(lowerFirst(B0));
    out.push({kind:'compare',broad:true,lv:[1,2,3,4,5],src:'vs:'+bk.i,term:A0,theme:A0,theme2:B0,q:diff<=1?'What is the main difference between '+XA+' and '+XB+'?':'Compare '+XA+' and '+XB+'. How are they alike, and how are they different?',ideal:sel.map(c=>endDot(c.s)).join(' '),core:sel.map(c=>c.s).join(' '),points,nslides:new Set(sel.map(c=>c.b)).size,cent:5});
  });
  return out;
}

function makeQuestions(notes,{n=10,diff=3,fmtv='written',mode='mixed',seed}={}){
  const C=buildCorpus(notes);CORPUS=C;ARTS=new Map();RAW=C.sents.filter(isProse).join('\n');CNT=RAW;let s0=(seed||Date.now())%2147483647||7;const r=()=>((s0=(s0*16807)%2147483647)-1)/2147483646;
  const prose=C.sents.filter(isProse);
  if(prose.length<2)throw new Error('The built-in engine needs a few full sentences of notes to write questions. Bullet points are fine if they say what something is or does.');
  const defs=definitions(C.sents);const terms=keyTerms(C,defs);
  const topic=docTopic(C.blocks),cs=concepts(C,terms,defs,topic),themes=pickThemes(cs);
  // which concepts count as important for this lecture (themes plus well-supported concepts)
  const important=cs.filter(c=>!c.generic&&(c.def||c.hh||c.sl>=2)&&c.score>=Math.max(3,0.15*(cs[0]?cs[0].score:0))).slice(0,30);
  const sIdx=new Map();C.sents.forEach((x,i)=>{if(!sIdx.has(x))sIdx.set(x,i)});
  const nameBlocks=w=>C.blocks.length>2?C.blocks.filter(b=>b.text.includes(w)).length:C.sents.filter(x=>x.includes(w)).length;
  const central=terms.filter(t=>t.def||t.count>=2);
  const pool=[];
  const bad=t=>/https?|www\.|\.(com|org|net|jpe?g|png|gif|pdf)\b|_____\s*_____/i.test(t);
  const add=o=>{if(!o.q||!o.ideal||bad(o.q)||bad(o.ideal)||o.q.length>220||(o.term&&(JUNK.test(o.term)||!okTerm(o.term)&&o.kind!=='why'))||!isProse(o.ideal.length<40&&o.core?o.ideal+' '+o.core:o.ideal))return;o.points=(o.points&&o.points.length?o.points:pointsFrom(o.ideal,3,o.term||'')).slice(0,4);if(o.term){const ts=new Set(cstems(o.term));o.points=o.points.filter(p=>{const ps=cstems(p).filter(x=>!/^(mean|refer|defin|call)/.test(x));return ps.some(x=>!ts.has(x))})}if(!o.points.length||(o.points.length<2&&o.kind!=='cloze'))return;pool.push(o)};
  // 1. explain a concept in your own words (its definition plus one supporting line)
  defs.filter(d=>{const b=d.body;return (b.match(/[a-z]{3,}/gi)||[]).length>=3&&(b.match(/\d/g)||[]).length/b.length<0.12&&!/\b(because|since|due to)\b/i.test(b)}).forEach(d=>{
    if(!d.art&&/^(a|an)\s/i.test(d.body)&&!plural(d.term)&&!/^[A-Z]{2,}/.test(d.term)&&!/(ion|ity|ism|ness|ics|ance|ence|ment|ure|th|ty|gy|sis|ing)$/i.test(d.term.split(/\s+of\s+/i)[0].split(/\s+/).pop())){const aa=d.body.match(/^(a|an)\s/i)[1].toLowerCase();if(d.verb===':'||new RegExp('\\b(a|an)\\s+'+d.term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(CNT))d.art=aa}
    if(d.art&&d.art!=='the')ARTS.set(tcase(d.term).toLowerCase(),d.art);
    const t=d.art?d.art+' '+tcase(d.term):theTerm(tcase(d.term)),T=cap(t),body=d.body.replace(/[.!?]$/,''),pl=plural(d.term),past=/^(was|were)$/.test(d.verb);
    const more=prose.filter(s=>s!==d.sent&&s.toLowerCase().includes(d.term.toLowerCase())&&REALV(s)&&!/^(how|what|why|whether|which|it|its|they|this|these)\b/i.test(s)).slice(0,1);
    const verbBody=VERBSTART.test(body);
    const weak=/^(is|are|was|were)$/.test(d.verb)&&WEAKB.test(body)&&!/^(\w+er)\s+(of|for|that|who|which)\b/i.test(body);
    const ideal=endDot(d.verb===':'?(verbBody?T+' '+lowerFirst(body):T+': '+body):T+' '+d.verb+' '+body)+(more.length?' '+more[0]:'');
    const q=verbBody?'In your own words, what '+doVerb(d.term)+' '+t+' do'+(diff>=3?', and why does it matter?':'?'):past?'In your own words, what '+d.verb+' '+t+'?':diff<=2?'In your own words, what '+(pl?'are ':'is ')+t+'?':'Explain what '+t+' '+(pl?'are':'is')+' and why '+(pl?'they matter':'it matters')+'.';
    if(weak||TSTRUCT.test(d.term)||TSTOP.has(d.term.toLowerCase()))return;
    add({kind:'explain',lv:[1,2,3],src:d.sent,term:d.term,q,ideal,core:body,points:[...pointsFrom(body,diff<=2?2:3,d.term),...(diff>=4&&more[0]?pointsFrom(more[0],1,d.term+' '+body):[])],
      mcq:!verbBody&&!weak?'Which concept is described here: “'+short(body,160)+'”?':null,mcAns:d.term,mcType:'term'});
  });
  const EFFN=new Map();prose.forEach(x=>{const e=splitEffect(x);if(e){const k=cleanTerm(e.subj).toLowerCase();EFFN.set(k,(EFFN.get(k)||0)+1)}});
  prose.forEach(s=>{
    // 2. explain why: "<effect> because <cause>"
    let m=s.match(/^(.{12,}?)[,;]?\s+(because|since|due to|as a result of|owing to)\s+(.{8,})$/i);
    if(m){const eff=clause(m[1]),causeRaw=m[3].replace(/[.!?]$/,''),cause=causeRaw.replace(/^of\s+/i,'');
      if(eff.split(' ').length>=3&&!/^(this|it|they|these|that)\b/i.test(eff)&&!SYMS.test(eff)&&!/:/.test(eff))
        add({kind:'why',lv:[2,3,4,5],src:s,term:'',q:'Explain why '+lowerFirst(eff)+'.',ideal:endDot(cap(eff)+' '+m[2].toLowerCase()+' '+causeRaw),core:cause,points:pointsFrom(cause,diff<=2?2:3,eff),mcAnsText:short(cause),mcq:'Which of these explains why '+lowerFirst(eff)+'?',mcType:'clause'})}
    // 2b. "Because of X, Y" -> explain why Y
    let mb=s.match(/^(because of|due to|as a result of)\s+([^,]{4,80}),\s*(.{12,})$/i);
    if(mb&&!SYMS.test(mb[3])){const eff=mb[3].replace(/[.!?]$/,''),cause=mb[2];
      add({kind:'why',lv:[2,3,4,5],src:s,term:'',q:'Explain why '+lowerFirst(eff)+'.',ideal:endDot(cap(eff)+' because of '+cause),core:cause,points:pointsFrom(cause,diff<=2?2:3,'')||[],mcAnsText:short(cause),mcq:'Which of these explains why '+lowerFirst(eff)+'?',mcType:'clause'})}
    // 2c. "X is reached/formed/... when Y" -> when is X reached?
    let mw=s.match(/^(?:the\s+)?([A-Za-z][\w\s'-]{2,50}?)\s+(is|are)\s+(\w+ed|formed|made|built|reached|achieved|released|produced)\s+when\s+([^,;]{8,}?)(?:[,;].*)?$/i);
    if(mw&&okTerm(cleanTerm(mw[1]))){const T=theTerm(tcase(cleanTerm(mw[1])));
      add({kind:'when',lv:[1,2,3,4],src:s,term:cleanTerm(mw[1]),q:'When '+mw[2].toLowerCase()+' '+T+' '+mw[3].toLowerCase()+'?',ideal:endDot(s),core:mw[4],points:pointsFrom(mw[4],diff<=2?2:3,mw[1])})}
    let mo=s.match(/^(?:the\s+)?([A-Za-z][\w\s'-]{1,50}?)\s+(forms|occurs|happens|begins|starts|develops|arises|stops|ends|appears)\s+(when|if|after|once)\s+(.{8,})$/i);
    if(mo&&okTerm(cleanTerm(mo[1]))){const b=cleanTerm(mo[1]),T=withArt(tcase(b)),v=mo[2].toLowerCase().replace(/s$/,'').replace(/^happen$/,'happen');
      add({kind:'when',lv:[1,2,3,4],src:s,term:b,q:'When '+doVerb(b)+' '+T+' '+v+'?',ideal:endDot(s),core:mo[4],points:pointsFrom(mo[4],diff<=2?2:3,b)})}
    // 2d. "X states that Y\" -> what does X state?
    let ms=s.match(/^(?:the\s+)?([A-Z][\w\s'-]{2,50}?)\s+(states|says|predicts|shows)\s+that\s+(.{12,})$/);
    if(ms&&okTerm(cleanTerm(ms[1].replace(/'s\b/,'')))){const T=theTerm(tcase(cleanTerm(ms[1])));
      add({kind:'explain',lv:[1,2,3,4],src:s,term:cleanTerm(ms[1]),q:'What does '+T+' '+(ms[2]==='says'?'say':ms[2].replace(/s$/,''))+'?',ideal:endDot(s),core:ms[3],points:pointsFrom(ms[3],diff<=2?2:3,ms[1])})}
    // 2e. "<long subject> was/is the <short role>" -> what was the <role>?
    let mr=s.match(/^(.{12,120}?)\s+(is|was)\s+(the\s+(?:main|immediate|primary|key|first|final|largest|smallest|most|least|only)\s+[^,;.]{3,50})[.]?$/i);
    if(mr&&!SYMS.test(mr[1])){add({kind:'role',lv:[1,2,3],src:s,term:'',q:'What '+mr[2].toLowerCase()+' '+mr[3].replace(/[.]$/,'')+'?',ideal:endDot(s),core:mr[1],points:pointsFrom(mr[1],diff<=2?2:3,mr[3])})}
    // 3. what happens if / when
    m=s.match(/^(?:but\s+|however,?\s+)?(if|when|whenever)\s+([^,;]{6,80})[,;]\s*(?:then\s+)?(.{8,})$/i)||s.match(/\b(if|when|whenever)\s+([^,;]{6,70}?)\s+((?:it|this|they|there)\s+\w+\s.{4,})$/i);
    if(m&&(SYMS.test(m[2])||/^(so|because|and|but|which|while|if|when|then)\b/i.test(m[3])||m[2].split(' ').length>14||(m.index>0&&!/^(it|this|they|there)\b/i.test(m[3]))))m=null;
    if(m){let cond=m[2].trim(),res=m[3].replace(/[.!?]$/,'');const d=defs.find(x=>x.sent===s);const subj=d?((d.art?d.art+' ':'')+tcase(d.term)):'';
      if(/^(\w+ed|set|made|kept|cut|put|given|used|left|held)\b/i.test(cond)&&subj)cond=subj+' '+(plural(d.term)?'are':'is')+' '+cond;
      else if(/^(it|they|this|these)\b/i.test(cond)&&subj)cond=cond.replace(/^(it|they|this|these)\b/i,subj);
      if(!/^(it|they|this|these|that|you|we)\b/i.test(cond)&&cond.split(' ').length>=3){
        const w=m[1].toLowerCase();
        const pastT=/\b\w+ed\b|\b(was|were|had|began|took|went|came|made|led|drew|fell|rose)\b/i.test(cond)&&!/\b(is|are|has)\b/i.test(cond);
        add({kind:'whatif',lv:[1,2,3,4],src:s,term:'',q:'What '+(pastT?'happened':'happens')+' '+w+' '+lowerFirst(cond)+'?',ideal:endDot(cap(w)+' '+lowerFirst(cond)+', '+res),core:res,points:pointsFrom(res,diff<=2?2:3,cond),mcAnsText:short(res),mcq:'What '+(pastT?'happened':'happens')+' '+w+' '+lowerFirst(cond)+'?',mcType:'clause'})}}
    // 4. what does X do: find the sentence's main verb
    let ef=splitEffect(s);
    if(ef&&(EFFN.get(cleanTerm(ef.subj).toLowerCase())||0)>=2)ef=null;
    if(ef){const cut=ef.rest.search(/,\s*(while|whereas|but|however)\b|;\s/i);if(cut>0)ef.rest=ef.rest.slice(0,cut)}
    if(ef&&/^(a|an)\s+(\w+er|more|less|bigger|smaller)\s/i.test(ef.subj))ef=null;
    if(ef&&!/^(it|this|they|these|that|there|which|if|when)\b/i.test(ef.subj)&&ef.subj.split(' ').length<=8&&!/\b(because|if|when|since)\b/i.test(ef.subj)&&!SYMS.test(ef.subj)&&(okTerm(cleanTerm(ef.subj))||ef.subj.split(' ').length>=3)){
      const sArt=(ef.subj.match(/^(a|an|the)\s/i)||[])[1],base=cleanTerm(ef.subj).replace(/[,;:]$/,''),A=okTerm(base)?(sArt?sArt.toLowerCase()+' '+tcase(base):theTerm(tcase(base))):lowerFirst(ef.subj.replace(/[,;:]$/,'')),core=ef.verb+' '+ef.rest,dv=doVerb(base);
      add({kind:'effect',lv:[2,3,4],src:s,term:'',q:'What '+dv+' '+A+' do'+(diff>=3?', and why does it matter?':'?'),ideal:endDot(ef.subj+' '+core),core,points:pointsFrom(core,diff<=2?2:3,A),mcAnsText:short(core),mcq:'What '+dv+' '+A+' do?',mcType:'clause'})}
  });
  // 4b. describe a topic from the lines that start with it (slides: heading + bullets)
  const defTerms=new Set(defs.map(d=>d.term.toLowerCase()));
  central.slice(0,30).forEach(t=>{if(defTerms.has(t.key))return;const re=new RegExp('^(the\\s+)?'+t.key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i');
    if(t.len<2&&!/[A-Z]/.test(t.term))return;const ss=prose.filter(s=>{if(!re.test(s))return false;const nx=(s.replace(re,'').trim().split(/\s+/)[0]||'').toLowerCase();return VERBSTART.test(nx)&&(/s$|ed$/.test(nx)||/^(is|are|was|were|has|have|can|will|do|does)$/.test(nx)||plural(t.term))&&!(/^(control|supply|demand|rate|level|system|chain|cell)s?$/.test(nx))}).slice(0,3);if(!ss.length||ss.join(' ').split(' ').length<8)return;const T=theTerm(tcase(t.term));
    const one=ss.length===1,rest=one?ss[0].replace(re,'').trim():'';
    add({kind:'describe',lv:[1,2,3],src:ss[0],term:t.term,q:!one?'Describe '+T+': what happens, and what '+(plural(t.term)?'are they':'is it')+' for?':(/^(is|are|was|were)\b/i.test(rest)?'In your own words, describe '+T+'.':'What '+doVerb(t.term)+' '+T+' do?'),
      ideal:ss.join(' '),core:ss.map(x=>x.replace(re,'')).join(' '),points:pointsFrom(ss.map(x=>x.replace(re,'')).join(' '),diff<=2?2:3,t.term)})});
  // 5. how two key ideas are connected (harder)
  prose.forEach(s=>{if(!CAUSAL.test(s))return;const inS=central.filter(t=>(t.def||t.len>1||/[A-Z]/.test(t.term))&&s.toLowerCase().includes(t.key)).slice(0,3);if(inS.length<2)return;
    const low=s.toLowerCase().replace(/^(because of|due to|without|with)\s+/,'').replace(/^(the|a|an)\s+/,'');const lead=inS.find(t=>low.startsWith(t.key));if(!lead)return;const other=inS.find(t=>t!==lead);
    const A=withArt(tcase(lead.term)),B=withArt(tcase(other.term));add({kind:'relate',lv:[3,4,5],src:s,term:inS[0].term,q:'Explain how '+A+' and '+B+' are connected.',ideal:endDot(s),points:pointsFrom(s,3,'')})});
  // 6. compare related concepts (harder)
  const sdefs=defs.filter(d=>d.strong);
  for(let i=0;i<sdefs.length;i++)for(let j=i+1;j<sdefs.length&&j<=i+3;j++){const a=sdefs[i],b=sdefs[j];if(plural(a.term)!==plural(b.term))continue;
    if(a.term.toLowerCase().includes(b.term.toLowerCase())||b.term.toLowerCase().includes(a.term.toLowerCase()))continue;const ta=new Set(cstems(a.term)),sameName=cstems(b.term).some(x=>ta.has(x)),ha=cstems(a.body)[0],hb=cstems(b.body)[0];if(!sameName&&!(ha&&ha===hb))continue;
    const A=withArt(tcase(a.term)),B=withArt(tcase(b.term));
    add({kind:'compare',lv:[3,4,5],src:a.sent+'|'+b.sent,term:a.term,q:'Compare '+A+' and '+B+'. How are they alike, and how are they different?',
      ideal:endDot(cap(A)+': '+a.body.replace(/[.!?]$/,''))+' '+endDot(cap(B)+': '+b.body.replace(/[.!?]$/,'')),points:[...new Set([...pointsFrom(a.body,2,a.term+' '+b.body),...pointsFrom(b.body,2,b.term+' '+a.body)])]})}
  // 7. key-term recall: only for recall practice, or to fill gaps
  const cloze=[];const usedS=new Set();
  central.forEach((t,rank)=>{if(rank>25||!(t.def||t.len>1||/^[A-Z0-9+-]{2,}$/.test(t.term)))return;if(!t.def&&t.term.split(/\s+/).length>2)return;const si=t.sents.find(i=>!usedS.has(i)&&isProse(C.sents[i]));if(si==null)return;const sent=C.sents[si];const bl=blankOut(sent,t.term);if(!bl||/^_____\s*:/.test(bl))return;if(/\([^)]*_____|_____[^(]*\)|,\s*_____\s*,/.test(bl))return;const nx=(bl.split('_____')[1]||'').trim();const nw=(nx.match(/^[A-Za-z0-9+-]+/)||[''])[0].toLowerCase();if(nw&&!STOP.has(nw)&&!VERBSTART.test(nw))return;usedS.add(si);
    const tc=cs.find(c=>c.term.toLowerCase()===t.term.toLowerCase());
    if(bad(sent)||/^(this|these|that|those|it|they|other|another)\b/i.test(sent)||/\S\/\S/.test(sent)||JUNK.test(t.term)||!t.def&&LEXBASE.has(words(t.term)[0]||'')||C.blocks.length>3&&!(t.def||tc&&(tc.hh||tc.tit)))return;cloze.push({kind:'cloze',lv:[1,2],src:sent,term:t.term,q:'Which key term completes this? '+bl,ideal:tcase(t.term),context:sent,points:[t.term],mcq:'Which key term completes this? '+bl,mcAns:t.term,mcType:'term'})});
  const W={recall:{explain:3,describe:2.5,whatif:1.5,why:1.2,effect:1.2,when:2,role:2.5,relate:0.5,compare:0.5,cloze:2.2},reasoning:{explain:1.5,describe:1.2,whatif:3,why:3,effect:2.5,when:1.5,role:1,relate:2.5,compare:2.5,cloze:0.1}}[mode]||{explain:2.5,describe:2,whatif:2.5,why:2.5,effect:2,when:2,role:2,relate:1.5,compare:1.5,cloze:0.4};
  const wantMC=k=>fmtv==='mc'||(fmtv==='mix'&&k%2===1);
  // scope of a single-slide candidate: is it about an important concept? is it trivia?
  pool.concat(cloze).forEach(p=>{
    const subj=p.kind==='cloze'?p.term:(p.q||'').replace(/[\u201c"][^\u201d"]*[\u201d"]/g,' ')+' '+(p.mcType==='term'?p.mcAns||'':'');
    const ss=new Set(cstems(subj));
    p.imp=important.some(c=>hasAll(ss,c.st));p.impS=important.some(c=>(c.def&&(c.sl>=2||C.blocks.length<=3)||c.hh||themes.includes(c))&&hasAll(ss,c.st));
    const bi=C.sblock[sIdx.get(p.src)],bk=C.blocks[bi];
    p.exsrc=!!(bk&&bk.ex);
    const names=(subj.replace(/^\S+/,'').match(/\b[A-Z][a-z]{2,}(?:'s)?\b/g)||[]).filter(w=>!important.some(c=>c.term.toLowerCase().includes(w.toLowerCase().replace(/'s$/,'')))&&!new RegExp(w.replace(/'s$/,'')+"(?:'s)?\\s+(?:[A-Za-z-]+\\s+)?(principle|law|laws|theory|rule|equation|cycle|effect|model|hierarchy|constant|plan|test|scale|method|number)\\b",'i').test(subj));
    p.named1=names.some(w=>nameBlocks(w.replace(/'s$/,''))<=1)||p.term&&/^[A-Z][a-z]+$/.test(p.term)&&nameBlocks(p.term)<=1&&!p.imp;
    p.triv=NUMQ.test(p.q)||(p.exsrc&&!p.imp)||p.named1;
  });
  const okAt=p=>diff<=2?(p.impS&&!p.triv&&!p.exsrc):diff===3?(!p.triv):!(NUMQ.test(p.q)||p.named1);
  const share={1:0.7,2:0.7,3:0.5,4:0.4,5:0.4}[diff];
  const broadQ=themeQuestions(C,themes,diff,r,topic,cs);
  const all=[...pool,...cloze].filter(okAt);
  const scored=all.map(p=>({p,qs:qscore(p)})).filter(x=>x.qs>=QMIN).map(({p,qs})=>({p,w:(0.5+qs)*(W[p.kind]||1)*(p.lv.includes(diff)?2.2:0.25)*(fmtv==='mc'&&(p.mcq)?1.6:1)})).map(x=>({p:x.p,w:Math.pow(r(),1/Math.max(0.05,x.w))})).sort((a,b)=>b.w-a.w);
  const out=[],src=new Set(),kindN={},kcap=Math.max(2,Math.ceil(n*0.4));
  // big-picture questions first: one per theme, a few links and comparisons
  const bscored=broadQ.filter(p=>p.lv.includes(diff)).map(p=>({p,w:Math.sqrt(p.cent||1)*((p.nslides||1)>=2?4:1)*(/^slide:/.test(p.src)?0.35:1)*(p.kind==='theme'?1:0.8)*(fmtv==='mc'&&p.mcq?1.3:1)})).map(x=>({p:x.p,w:Math.pow(r(),1/Math.max(0.05,x.w))})).sort((a,b)=>b.w-a.w);
  const bTheme=new Set(),bN={};const bMax=Math.min(Math.ceil(n*share),Math.max(1,Math.round(bscored.length*0.6+r()*0.8)));
  for(const {p} of bscored){if(out.length>=bMax)break;const k=p.kind;if(k==='theme'&&bTheme.has(p.theme))continue;if(k!=='theme'&&(bN[k]||0)>=Math.max(1,Math.floor(n*0.2)))continue;if(k!=='theme'&&p.theme2&&out.some(o=>o.theme2&&[o.theme,o.theme2].sort().join()===[p.theme,p.theme2].sort().join()))continue;
    out.push(p);src.add(p.src);bN[k]=(bN[k]||0)+1;if(k==='theme')bTheme.add(p.theme)}
  const themeTerms=new Set([...bTheme].map(t=>t.toLowerCase()));let clozeN=0;const clozeCap=mode==='recall'?Math.ceil(n*0.4):Math.max(1,Math.floor(n*0.15));
  for(const {p} of scored){if(out.length>=n)break;if(src.has(p.src)||out.some(o=>o.q===p.q)||!p.lv.includes(diff))continue;if(diff<=2&&p.term&&(themeTerms.has(p.term.toLowerCase())||out.some(o=>o.broad&&o.term&&cstems(o.term).sort().join(' ')===cstems(p.term).sort().join(' '))))continue;if((kindN[p.kind]||0)>=kcap)continue;if(p.kind==='cloze'&&clozeN>=clozeCap)continue;
    src.add(p.src);kindN[p.kind]=(kindN[p.kind]||0)+1;if(p.kind==='cloze')clozeN++;out.push(p)}
  const termKey=p=>(p.term||'').toLowerCase();const usedT=new Set(out.map(termKey).filter(Boolean));const usedQ=new Set(out.map(p=>p.q));
  for(const {p} of scored){if(out.length>=n)break;if(out.includes(p)||usedQ.has(p.q)||src.has(p.src)||(termKey(p)&&usedT.has(termKey(p))&&p.kind!=='compare'))continue;out.push(p);usedQ.add(p.q);src.add(p.src);if(termKey(p))usedT.add(termKey(p))}
  // still short: more big-picture questions rather than slide trivia
  for(const {p} of bscored){if(out.length>=n)break;if(out.includes(p)||(p.kind==='theme'&&bTheme.has(p.theme)))continue;if(p.theme2&&out.some(o=>o.theme2&&[o.theme,o.theme2].sort().join()===[p.theme,p.theme2].sort().join()))continue;out.push(p);if(p.kind==='theme')bTheme.add(p.theme)}
  if(out.length<n){
    const loose=p=>!p.triv;loose.loose=true;const tiers=[p=>p.imp&&!p.triv&&!p.exsrc,p=>!p.triv&&!p.exsrc,p=>!p.triv,loose,...(diff>=3?[p=>!NUMQ.test(p.q)]:[])];
    for(const ok of tiers){if(out.length>=n)break;
      const extra=[...pool,...cloze].filter(p=>!out.includes(p)&&ok(p)).map(p=>({p,w:(W[p.kind]||1)*(p.lv.includes(diff)?2:1)*(0.6+r()*0.8)})).sort((a,b)=>b.w-a.w);
      const tk=t=>cstems(t||'').sort().join(' ');for(const {p} of extra){if(out.length>=n)break;if(out.some(o=>o.q===p.q||o.src===p.src||!ok.loose&&p.term&&o.term&&tk(o.term)===tk(p.term)))continue;if(p.kind==='cloze'&&out.filter(o=>o.kind==='cloze').length>=Math.max(1,Math.ceil(n*0.3)))continue;out.push(p)}}
  }
  if(out.length<n)for(const {p} of bscored){if(out.length>=n)break;if(out.includes(p)||out.some(o=>o.q===p.q))continue;out.push(p)}
  // still short (big set from small notes): ask about the same ideas from another angle
  if(out.length<n){
    const alt=[];[1,3,5].filter(d=>d!==diff).forEach(d=>{try{themeQuestions(C,themes,d,r,topic,cs).forEach(p=>alt.push(p))}catch(e){}});
    const seenQ=new Set(out.map(o=>o.q.toLowerCase()));
    const tcount=t=>out.filter(o=>(o.theme||o.term)===t).length;
    shuffle(alt,r).forEach(p=>{if(out.length>=n||seenQ.has(p.q.toLowerCase())||tcount(p.theme||p.term)>=2)return;seenQ.add(p.q.toLowerCase());out.push(Object.assign({},p,{src:p.src+'#alt'}))});
    const rest=shuffle([...pool,...cloze].filter(p=>!out.includes(p)&&!p.triv&&!NUMQ.test(p.q)),r);
    for(const p of rest){if(out.length>=n)break;if(seenQ.has(p.q.toLowerCase())||out.some(o=>o.src===p.src&&o.kind===p.kind))continue;seenQ.add(p.q.toLowerCase());out.push(p)}
  }
  // the player asked for n questions: keep going with other good kinds of question, then a review lap
  if(out.length<n&&out.length){
    const seenQ=new Set(out.map(o=>o.q.toLowerCase()));
    out.forEach(o=>{if(o.mcq)seenQ.add(o.mcq.toLowerCase())});
    const push=p=>{if(out.length>=n||seenQ.has(p.q.toLowerCase())||p.mcq&&seenQ.has(p.mcq.toLowerCase()))return;if(p.mcType==='term'&&out.some(o=>o.mcType==='term'&&o.mcAns&&o.mcAns.toLowerCase()===p.mcAns.toLowerCase()))return;seenQ.add(p.q.toLowerCase());if(p.mcq)seenQ.add(p.mcq.toLowerCase());out.push(p)};
    // name the term from its description
    shuffle(defs.slice(),r).forEach(d=>{const b=d.body.replace(/[.!?]$/,'');if(!bodyOK(b)||WEAKB.test(b)||TSTOP.has(d.term.toLowerCase())||TSTRUCT.test(d.term)||b.split(/\s+/).length<4||!okTerm(d.term))return;
      push({kind:'cloze',lv:[1,2,3,4,5],src:d.sent+'#name',term:d.term,q:'Which key term matches this description: \u201c'+short(b,160)+'\u201d?',ideal:d.term,core:d.term,points:[d.term],context:d.sent,mcq:'Which concept is described here: \u201c'+short(b,160)+'\u201d?',mcAns:d.term,mcType:'term'})});
    // how two important ideas are connected, when the notes put them in one sentence
    const imp2=important.filter(c=>!c.generic&&(c.def||c.hh||c.sl>=2));
    outer:for(const c of imp2)for(const o of imp2){if(out.length>=n)break outer;if(c===o||c.st.some(x=>o.st.includes(x)))continue;
      const s0=C.sents.find(x=>{const ss=new Set(cstems(x));return hasAll(ss,c.st)&&hasAll(ss,o.st)&&isProse(x)&&REALV(x)&&!TPRON.test(x)&&!TANAPH.test(x)&&!/\d/.test(x)&&!/,[^,]+,/.test(x)});if(!s0)continue;
      if(out.some(x=>(x.kind==='relate'||x.kind==='theme')&&(x.src===s0||String(x.src).startsWith(s0+'#')||String(x.ideal).includes(s0))))continue;
      const pts=pointsFrom(s0,3,c.term+' '+o.term);if(pts.length<2)continue;
      push({kind:'relate',lv:[1,2,3,4,5],src:s0+'#link',term:c.term,q:'How '+(plural(c.term)?'are ':'is ')+withArt(tcase(c.term))+' related to '+withArt(tcase(o.term))+'?',ideal:endDot(s0),core:s0,points:pts})}
    // review lap: the same questions again, marked, after the new ones
    const base=out.slice();let lap=0;
    while(out.length<n&&lap<20){lap++;for(const p of shuffle(base.slice(),r)){if(out.length>=n)break;const tag=lap===1?'Review: ':'Review '+lap+': ';out.push(Object.assign({},p,{q:tag+p.q,mcq:p.mcq?tag+p.mcq:p.mcq,src:p.src+'#lap'+lap,_review:true}))}}
  }
  if(!out.length)throw new Error('Couldn’t find clear ideas to ask about in these notes. Try notes with full sentences.');
  const ctype=p=>p.kind==='why'?'reason':'result';
  const clausePool=pool.filter(p=>p.mcAnsText&&!/^(so|if|because|and|but|which|when|of|to|than)\b/i.test(p.mcAnsText)&&!SYMS.test(p.mcAnsText)&&p.mcAnsText.split(' ').length>=3).map(p=>{const e=splitEffect(p.src);return {t:p.mcAnsText,src:p.src,ty:ctype(p),sub:new Set(e?cstems(e.subj).filter(x=>!GENERIC.has(x)):[])}});
  const mainQ=out.filter(p=>!p._review),revQ=out.filter(p=>p._review);
  return [...shuffle(mainQ,r),...revQ].slice(0,n).map((p,k)=>{
    if(wantMC(k)&&p.mcq){
      let ds=[],ans=p.mcType==='clause'?p.mcAnsText:p.mcAns;
      if(p.mcThemeDs){ans=cap(p.mcAnsText);ds=shuffle(p.mcThemeDs.filter(x=>stemSim(x,ans)<0.5),r).filter((x,i,a)=>a.findIndex(y=>stemSim(x,y)>=0.6)===i).slice(0,3).map(cap);if(ds.length===3){const opts=shuffle([ans,...ds],r);return {mc:true,kind:'mc',broad:true,theme:p.theme,q:p.mcq,options:opts,answer:opts.indexOf(ans),ideal:p.ideal,points:[],diff}}ds=[]}
      else if(p.mcType==='clause'&&!clausePool.some(c=>c.t===ans))ds=[];else if(p.mcType==='clause'){const L=ans.length;const pe=splitEffect(p.src),psub=pe?cstems(pe.subj):[];ds=shuffle(clausePool.filter(c=>c.ty===ctype(p)&&c.src!==p.src&&c.t!==ans&&stemSim(c.t,ans)<0.5&&stemSim(c.src,p.src)<0.5&&!psub.some(x=>c.sub.has(x))&&Math.abs(c.t.length-L)<L*0.8+20).map(c=>c.t),r).filter((x,i,a)=>a.indexOf(x)===i).slice(0,3).map(x=>cap(x))}
      else ds=distractors(p.mcAns,(important.length>=6?important.filter(c=>!(c.st.length===1&&!c.def&&cs.some(o=>o.st.length>1&&o.st.includes(c.st[0])))).map(c=>({term:c.term,def:true,count:c.count||2,len:c.st.length})):terms).filter(t=>(t.def||(t.count>=2&&t.len>1))&&okTerm(t.term)&&!/\d\S*\s|\s\S*\d/.test(t.term)),p.src,3,r).map(x=>tcase(x));
      if(ds.length===3){ans=p.mcType==='clause'?cap(ans):cap(tcase(ans));if(p.mcType!=='clause')ds=ds.map(cap);if(new Set([ans,...ds].map(x=>x.toLowerCase())).size<4)ds=[];}
      if(ds.length===3){const opts=shuffle([ans,...ds],r);const m={mc:true,kind:'mc',q:p.mcq,options:opts,answer:opts.indexOf(ans),ideal:p.kind==='cloze'?endDot(p.context):p.ideal,points:[],diff};if(qscore(m)>=QMIN)return m}}
    const o={mc:false,kind:p.kind,term:p.term,q:p.q,ideal:p.ideal,core:p.core||'',points:p.points,context:p.context||'',diff};if(p.broad){o.broad=true;o.theme=p.theme;o.nslides=p.nslides}return o;
  });
}

/* ===== Marker ===== */
function grade(q,answer){
  const D=clampD(q.diff);const ans=String(answer||'').trim();
  if(!ans)return {score:0,feedback:'No answer was given.',missed:''};
  const aw=words(ans),as=astems(ans),aset=new Set(as);
  // fill-in-the-blank: compare to the term
  if(q.kind==='cloze'&&q.term){
    const t=norm(q.term).trim(),a=norm(ans).trim(),ts=cstems(q.term),hit=ts.filter(x=>hasStem(aset,x)).length/Math.max(1,ts.length);
    if(a===t)return {score:100,feedback:'Exactly right.',missed:'',explain:explainOf(q)};
    const acr0=/^[A-Z0-9+-]{2,7}$/.test(String(q.term).trim());const hitX=acr0?(ts.every(x=>aset.has(x))?1:0):hit;
    if(ts.length&&hitX===1&&as.length<=ts.length+1)return {score:95,feedback:'Correct.',missed:''};
    if(ts.length&&hitX===1)return {score:85,feedback:'Correct term, with some extra words.',missed:''};
    const acr=/^[A-Z0-9+-]{2,7}$/.test(String(q.term).trim());
    if(!acr&&t.length>=5&&lev(a.replace(/^(the|a|an)\s+/,''),t)<=Math.max(1,Math.floor(t.length/6)))return {score:82,feedback:'Right idea, but check the spelling.',missed:'Correct spelling: '+q.term};
    if(!acr0&&hit>=0.5)return {score:55,feedback:'Partly right.',missed:'The full term is: '+q.term};
    return {score:8,feedback:'Not the term from the notes.',missed:'The answer was: '+q.term};
  }
  const ideal=String(q.ideal||'');const core=String(q.core||'')||ideal;const istems=[...new Set(cstems(core))];
  let points=(q.points||[]).filter(p=>cstems(p).length);if(!points.length)points=pointsFrom(ideal,3);
  // weighted recall of the model answer's content words
  let wTot=0,wHit=0;istems.forEach(x=>{const w=idfOf(x);wTot+=w;if(hasStem(aset,x))wHit+=w});
  const recall=wTot?wHit/wTot:0;
  // key points
  const cov=points.map(p=>{const ps=cstems(p);let h=ps.filter(x=>hasStem(aset,x)).length/ps.length;const flip=ps.some(x=>!aset.has(x)&&ANT.some(([u,v])=>(u===x&&aset.has(v))||(v===x&&aset.has(u))));if(flip)h*=0.4;return {p,h,ok:h>=0.5}});
  const pointCov=cov.length?cov.reduce((a,c)=>a+(c.h>=0.5?1:c.h*0.75),0)/cov.length:recall;
  // word order: shared content bigrams
  const big=arr=>{const s=new Set();for(let i=0;i+1<arr.length;i++)s.add(arr[i]+' '+arr[i+1]);return s};
  const ib=big(cstems(core)),ab=big(as);let bh=0;ib.forEach(b=>{if(ab.has(b))bh++});const bigr=ib.size?bh/ib.size:0;
  let score;
  if(q.broad||q.kind==='theme'||/^(relate|compare)$/.test(q.kind||'')&&(String(q.ideal||'').match(/[.!?](\s|$)/g)||[]).length>=2&&(q.points||[]).length>=4){
    // big-picture answers: full credit for covering enough of the key ideas, not all of them
    const need=Math.max(2,Math.min(cov.length,{1:3,2:3,3:3,4:4,5:4}[D]));
    const hits=cov.reduce((a,c)=>a+(c.h>=0.5?1:c.h*0.5),0);
    const pc=Math.min(1,hits/need);
    score=100*(0.75*pc+0.25*Math.min(1,recall*2.5));
    score=Math.min(100,score*1.1);
    score=100*Math.pow(score/100,{1:0.8,2:0.85,3:0.9,4:0.95,5:1}[D]);
  }else{
  score=100*(0.65*pointCov+0.25*Math.min(1,recall*1.25)+0.10*Math.min(1,bigr*2));
  score=Math.min(100,score*1.15); // a full paraphrase rarely hits every word
  // easier difficulties mark more generously
  score=100*Math.pow(score/100,{1:0.55,2:0.65,3:0.78,4:0.9,5:1}[D]);
  }
  const notes=[];
  // topic words from the question don't earn credit on their own
  const qset=new Set(cstems(q.q||''));const fresh=as.filter(x=>!qset.has(x));
  if(!fresh.length||(fresh.length<2&&as.length<4&&pointCov<0.5)){score=Math.min(score,30);notes.push('Add more detail than the question’s own words.')}
  // negation mismatch
  const negA=aw.some(w=>NEG.has(w)),negI=words(core).some(w=>NEG.has(w));
  if(negA!==negI&&recall>0.3){score-=30;notes.push('Careful: your answer '+(negA?'negates':'misses the “not” in')+' a key idea.')}
  // opposites: the answer says the reverse of a key idea
  const iset=new Set(cstems(core)),rawA=new Set(words(ans)),rawI=new Set(words(core));let flips=0;
  for(const [x,y,xr,yr] of ANT){const ix=iset.has(x)||rawI.has(xr),iy=iset.has(y)||rawI.has(yr),ax=aset.has(x)||rawA.has(xr),ay=aset.has(y)||rawA.has(yr);
    if((ix&&!iy&&ay&&!ax)||(iy&&!ix&&ax&&!ay))flips++;else if(ix&&iy&&ax!==ay)flips+=0.6}
  if(flips){score-=Math.min(45,Math.round(25*flips));notes.push('Careful: part of your answer says the opposite of the notes.')}
  // numbers that disagree
  const nums=t=>(String(t).match(/\b\d+(?:\.\d+)?\b/g)||[]);const iN=nums(ideal),aN=nums(ans);
  if(iN.length&&aN.length&&!aN.some(x=>iN.includes(x))){score-=12;notes.push('Check your numbers against the notes.')}
  // keyword lists instead of explanations
  const nStop=aw.filter(w=>STOP.has(w)).length;
  if(aw.length>=5&&(nStop===0||(nStop<=1&&aw.length>=6&&!/^(when|if|as|because|it|they|a|an|the|this|its|it's)\b/i.test(ans.trim())))&&!/[.!?]/.test(ans.slice(0,-1))){score=Math.min(score,D<=2?80:70);notes.push('Explain in a sentence rather than listing keywords.')}
  // explain/why questions want reasoning words
  if(D>=3&&/^(explain|describe|relate|compare)$/.test(q.kind||'')&&/\b(why|how|matter)\b/i.test(q.q||'')&&!REASON.test(ans)&&score>85){score=Math.min(score,86);notes.push('Say why or how to show your reasoning.')}
  if(D>=3&&q.kind==='compare'&&!/\b(while|whereas|but|unlike|however|instead|differ|different|both|than)\b/i.test(ans)&&score>80){score=Math.min(score,80);notes.push('Point out the difference directly.')}
  score=Math.max(0,Math.min(100,Math.round(score)));
  const got=cov.filter(c=>c.ok).map(c=>c.p),miss=cov.filter(c=>!c.ok).map(c=>c.p);
  let fb=score>=90?'Excellent, you covered the key ideas.':score>=70?'Good answer.':score>=45?'Partly there, with some key ideas.':score>=25?'A start, but key ideas are missing.':'This doesn’t match the notes yet.';
  if(got.length&&score<90)fb+=' You mentioned: '+got.slice(0,3).join(', ')+'.';
  if(notes.length)fb+=' '+notes[0];
  return {score,feedback:fb,missed:miss.length&&score<90?miss.slice(0,3).join(', '):'',explain:explainOf(q)};
}
function clampD(d){d=Math.round(+d);return d>=1&&d<=5?d:3}

/* ===== Question-quality scorer =====
   Logistic regression over simple features of a finished question.
   Weights are learned offline by test/train.js from hand-labelled questions
   and pasted between the QW markers. No runtime dependencies. */
const QKINDS=['explain','describe','effect','why','whatif','when','role','relate','compare','cloze','mc','theme'];
const QFURN=/\b(example|examples|overview|summary|recap|agenda|objectives?|outline|introduction|review|notes?|ed|edition|think-pair-share|discuss|activity)\b/i;
function qfeat(o){
  const q=String(o.q||''),ideal=String(o.ideal||''),pts=(o.points||[]).map(String),opts=(o.options||[]).map(String);
  const qw=q.split(/\s+/).filter(Boolean),iw=ideal.split(/\s+/).filter(Boolean);
  const body=q.replace(/[“"][^”"]*[”"]/g,' ').replace(/_____.*$/,'');
  const midCap=(body.match(/[a-z,]\s+[A-Z][a-z]{2,}/g)||[]).length;
  const items=opts.length?opts:pts;
  const vEnd=items.filter(p=>{const w=words(p);return w.length>1&&(VERBS.has(w[w.length-1])||clauseLike(p))}).length/Math.max(1,items.length);
  const one=pts.filter(p=>words(p).length<2).length/Math.max(1,pts.length);
  const furn=(QFURN.test(q)||items.some(p=>QFURN.test(p)||JUNK.test(p)))?1:0;
  const digits=(q.match(/[0-9]/g)||[]).length/Math.max(1,q.length);
  const badDo=/\bdoes\s+(?!the\b|a\b|an\b)\w+\s+\w+s\s+(?:do|in)\b/i.test(q)?1:0;
  const dupOpt=opts.length&&new Set(opts.map(x=>x.toLowerCase())).size<opts.length?1:0;
  const lw=p=>{const w=words(p);return w[w.length-1]||''},fw=p=>words(p)[0]||'';
  const verbLast=items.filter(p=>words(p).length>1&&(LEX3.has(lw(p))||/^(states|means|shows|includes)$/.test(lw(p)))).length/Math.max(1,items.length);
  const verbFirst=items.filter(p=>LEX3.has(fw(p))).length/Math.max(1,items.length);
  const poss=items.some(p=>/'s$/i.test(p.trim()))?1:0;
  const capQ=/\b(is|are|was|were|why|what|how)\s+[A-Z][a-z]{3,}/.test(body)?1:0;
  const furnIdeal=QFURN.test(ideal)||JUNK.test(ideal)?1:0;
  const k=o.mc?'mc':o.kind;
  const broad=o.broad||o.kind==='theme'||/^Which statement (best describes|about)/.test(q)?1:0;
  return [1,isProse(ideal)?1:0,Math.min(midCap,3)/3,furn,Math.min(digits*20,1),Math.min(pts.length,4)/4,
    Math.min(items.reduce((a,p)=>a+words(p).length,0)/Math.max(1,items.length),6)/6,vEnd,one,
    Math.min(qw.length,30)/30,Math.min(iw.length,40)/40,SYMS.test(q)?1:0,badDo,dupOpt,verbLast,verbFirst,poss,capQ,furnIdeal,
    // scope features: big-picture question, how many slides its answer uses, sentences in the answer, numbers/names, difficulty
    broad,Math.min(o.nslides||0,4)/4,Math.min((ideal.match(/[.!?](\s|$)/g)||[]).length,4)/4,(q.match(/\b[A-Z][a-z]+\b/g)||[]).length>2?1:0,(o.diff||3)/5,broad*((o.diff||3)<=2?1:0),
    ...QKINDS.map(x=>x===k?1:0)]}
const QW=/*QW*/[-0.07,0.372,-0.182,-0.856,-0.516,-0.705,0.202,-0.827,-0.429,-0.347,0.18,-0.444,0.047,0,-0.467,0.169,0,-0.399,-0.196,0.971,0.149,0.288,-0.255,0,0,-0.276,0.314,0.207,-0.168,-0.373,0.264,0.061,-0.07,-0.332,-0.001,0.531,-0.155]/*QW*/;
function qscore(o){const f=qfeat(o);if(QW.length!==f.length)return 1;let z=0;for(let i=0;i<f.length;i++)z+=QW[i]*f[i];return 1/(1+Math.exp(-z))}
const QMIN=0; // ranking only: on held-out notes a hard cut removed more good questions than bad (see test/train.js)
function explainOf(q){const pts=(q.points||[]).filter(Boolean);return String(q.ideal||'')+(pts.length&&q.kind!=='cloze'?' Key ideas: '+pts.join('; ')+'.':'')}
function prime(notes){CORPUS=buildCorpus(notes)}
function corpus(notes){return buildCorpus(notes)}
function setCorpus(c){CORPUS=c||null}
function themesOf(notes){const C=buildCorpus(notes);CORPUS=C;ARTS=new Map();RAW=C.sents.filter(isProse).join('\n');CNT=RAW;const defs=definitions(C.sents),terms=keyTerms(C,defs),topic=docTopic(C.blocks),cs=concepts(C,terms,defs,topic);return {topic,concepts:cs,themes:pickThemes(cs),C}}
return {_themes:themesOf,_themeQs:(notes,diff,seed)=>{const d=themesOf(notes);let s0=seed||7;const r=()=>((s0=(s0*16807)%2147483647)-1)/2147483646;return Object.assign(d,{qs:themeQuestions(d.C,d.themes,diff,r,d.topic,d.concepts)})},makeQuestions,grade,prime,corpus,setCorpus,_stem:stem,_cstems:cstems,_qfeat:qfeat,_qscore:qscore};
})();
if(typeof module!=='undefined')module.exports=Pit;
