const fs=require('fs'),path=require('path');const which=process.argv[2];const P=require(which);
const out=[];const seen=new Set();
for(const f of fs.readdirSync('test/heldout').filter(f=>f.endsWith('.txt')).sort()){const t=fs.readFileSync('test/heldout/'+f,'utf8');
 for(const diff of [1,3,5])for(const fmtv of ['written','mc']){let qs=[];try{qs=P.makeQuestions(t,{n:10,diff,fmtv,mode:'mixed',seed:40+diff})}catch(e){}
  for(const q of qs){const key=f+'|'+q.q+' | '+(q.points||[]).join(' / ')+(q.options?' | '+q.options.join(' / '):'');if(seen.has(key))continue;seen.add(key);out.push({fixture:f,key,...q})}}}
console.log(JSON.stringify(out));
