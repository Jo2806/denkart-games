// joins the sizes to src/motive.js and writes the list for the sheets
const fs=require('fs'),de=require('./namen.js'),M=require('./motif.json');const AB="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
const K=['5','10','15','20','h3','h4','h5','h6'],B=Object.fromEntries(K.map(k=>[k,JSON.parse(fs.readFileSync('bank_'+k+'.json')).filter(o=>!['feather','chess-pawn','musical-notes'].includes(o.n))]));
// 5x5 and the smallest honeycomb: only motifs whose outline survives (share of cells that are clearly in or out)
const clear=(n,k)=>{const c=M[n][k].cells;return c.reduce((a,[on])=>a+Math.abs(on-.5)*2,0)/c.length};
const cut={'5':.62,'h3':.68};for(const k in cut)B[k]=B[k].filter(o=>clear(o.n,k)>cut[k]&&o.mono.length);
const ns=Object.keys(M).filter(n=>K.some(k=>B[k].some(o=>o.n===n)));const N=ns.map(de);
const dup=N.filter((x,i)=>N.indexOf(x)!==i);console.log('motifs',ns.length,'double names',dup.join());
const out={};for(const k of K){const T=f=>{const a=B[k].flatMap(f).filter(x=>x).sort((a,b)=>a-b);return[a[Math.floor(a.length*.34)],a[Math.floor(a.length*.68)]]},tb=T(o=>[o.bunt]),tz=T(o=>o.zwei.map(z=>z[1])),tm=T(o=>o.mono.map(z=>z[1])),tf=T(o=>o.mono.map(z=>z[2])),lv=(r,t)=>!r?0:r<=t[0]?1:r<=t[1]?2:3;
 const cnt={bunt:[0,0,0,0],zwei:[0,0,0,0],mono:[0,0,0,0],frei:[0,0,0,0]};
 out[k]=B[k].map(o=>{let c='';for(let i=0;i<o.v.length;i+=2)c+=AB[+o.v[i]*5+ +(o.v[i+1]||0)];const G=+k;const x=k[0]==='h'?0:o.m[4]-M[o.n]['20'].m[4]*G/20,y=k[0]==='h'?0:o.m[5]-M[o.n]['20'].m[5]*G/20;
  const S={bunt:new Set(),zwei:new Set(),mono:new Set(),frei:new Set()};const b=lv(o.bunt,tb);S.bunt.add(b);const z=o.zwei.map(q=>{const l=lv(q[1],tz);S.zwei.add(l);return AB[q[0]]+l}).join(''),m=o.mono.map(q=>{const l=lv(q[1],tm),f=lv(q[2],tf);S.mono.add(l);S.frei.add(f);return AB[q[0]]+l+f}).join('');for(const s in S)S[s].forEach(l=>cnt[s][l]++);
  return[ns.indexOf(o.n),o.pal,+x.toFixed(2),+y.toFixed(2),b,z,m,c].join(',')}).join('|');
 console.log(k,'motifs',B[k].length,'per level: mono',cnt.mono.slice(1).join('/'),'frei',cnt.frei.slice(1).join('/'),'zwei',cnt.zwei.slice(1).join('/'),'bunt',cnt.bunt.slice(1).join('/'))}
fs.writeFileSync('/home/user/denkart-games/hanjie/motive-1.js','// Built from Microsoft Fluent Emoji (MIT, see bilder/LIZENZ.txt). NAMES: motif names, in the order of the pictures in bilder/.\n// BANK: per board (5..20 squares, h3..h6 honeycomb) "motif,palette,x,y,level Bunt,Zwei Farben,one colour,cells"; every entry was solved without guessing\nconst NAMES='+JSON.stringify(N.join('|'))+'.split("|"),BANK='+JSON.stringify(out)+';\n');fs.writeFileSync('ns.json',JSON.stringify(ns));
