// Makes src/beispiele.json: one small puzzle for every variant, for the pictures in the app. Run: node beispiele.js
const {chromium}=require('playwright');const fs=require('fs');const S=__dirname+'/src/';
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('console',m=>console.log(m.text()));await p.setContent('<p>');
await p.addScriptTag({content:['motoren','spiele'].map(f=>fs.readFileSync(S+f+'.js','utf8')).join('\n')+'\nconst VAR='+fs.readFileSync(S+'varianten.json','utf8')+';'+fs.readFileSync(S+'regeln.js','utf8')+';Object.assign(window,{SPIELE,vars,rngOf})'});
const r=await p.evaluate(()=>{Math.random=rngOf(77);const o={};for(const g in SPIELE){o[g]={};for(const v of vars(g)){const sz=SPIELE[g].sz(v);let P=null;for(const z of['k','m'])for(const lv of['leicht','mittel','schwer'])for(let s=1;s<6&&!P;s++)if(sz[z]!=null){P=SPIELE[g].gen(v,sz[z],lv,4000+s*31,[]);if(P)o[g][v]=[z,JSON.parse(JSON.stringify(P,(k,v)=>k==='g'||k==='B'||k==='S'&&g!=='schiffe'?undefined:v))]}if(!P)console.log('none',g,v)}}return o});
fs.writeFileSync(S+'beispiele.json',JSON.stringify(r));console.log(fs.statSync(S+'beispiele.json').size);await b.close()})()
