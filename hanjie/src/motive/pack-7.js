// Klein with 7x7 (Jo, 2026-12-26): writes ../motive-7.js in the format of BANK in motive-1.js. Needs bank_7.json, motif.json (sizes 7 and 20) and ns.json (order of the names) in the scratch folder
const fs=require('fs'),M=require(process.cwd()+'/motif.json'),ns=require(process.cwd()+'/ns.json'),AB="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_",G=7;
// only motifs whose outline survives (share of cells that are clearly in or out); these few are hard to recognise all the same
const clear=n=>{const c=M[n][G].cells;return c.reduce((a,[on])=>a+Math.abs(on-.5)*2,0)/c.length},out=['parachute','clinking-glasses','maracas','yarn','dodo','bouquet'];
const B=require(process.cwd()+'/bank_7.json').filter(o=>o.mono.length&&clear(o.n)>=.7&&!out.includes(o.n));
const T=f=>{const a=B.flatMap(f).filter(x=>x).sort((a,b)=>a-b);return[a[Math.floor(a.length*.34)],a[Math.floor(a.length*.68)]]},lv=(r,t)=>!r?0:r<=t[0]?1:r<=t[1]?2:3,
  tb=T(o=>[o.bunt]),tz=T(o=>o.zwei.map(z=>z[1])),tm=T(o=>o.mono.map(z=>z[1])),tf=T(o=>o.mono.map(z=>z[2])),cnt={bunt:[0,0,0,0],zwei:[0,0,0,0],mono:[0,0,0,0],frei:[0,0,0,0]};
const R=B.map(o=>{let c='';for(let i=0;i<o.v.length;i+=2)c+=AB[+o.v[i]*5+ +(o.v[i+1]||0)];const d=i=>+(o.m[i]-M[o.n]['20'].m[i]*G/20).toFixed(2),S={bunt:new Set(),zwei:new Set(),mono:new Set(),frei:new Set()},b=lv(o.bunt,tb);S.bunt.add(b);
  const z=o.zwei.map(q=>{const l=lv(q[1],tz);S.zwei.add(l);return AB[q[0]]+l}).join(''),m=o.mono.map(q=>{const l=lv(q[1],tm),f=lv(q[2],tf);S.mono.add(l);S.frei.add(f);return AB[q[0]]+l+f}).join('');for(const s in S)S[s].forEach(l=>cnt[s][l]++);
  return[ns.indexOf(o.n),o.pal,d(4),d(5),b,z,m,c].join(',')});
console.log('motifs',B.length,'per level',JSON.stringify(cnt));
fs.writeFileSync(__dirname+'/../motive-7.js','// Stock of pictures for 7x7, made by motive/pack-7.js; same format as BANK in motive-1.js\nBANK["7"]='+JSON.stringify(R.join('|'))+';\n');
