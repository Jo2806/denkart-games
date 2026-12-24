// node bank.js <G|hS> : one size of the picture stock
const NG=require('./core.js'),M=require('./motif.json'),fs=require('fs');const A=process.argv[2],HEX=A[0]==='h',S=HEX?+A.slice(1):0,G=HEX?0:+A,H=HEX?NG.hex(S):null,L=HEX?H.L:NG.square(G,G),n=HEX?H.C.length:G*G;
// neighbours for repairs
const NB=[...Array(n).keys()].map(c=>HEX?(([q,r])=>[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]].map(([a,b])=>H.C.findIndex(k=>k[0]===q+a&&k[1]===r+b)).filter(i=>i>=0))(H.C[c]):[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>c%G+a>=0&&c%G+a<G&&(c/G|0)+b>=0&&(c/G|0)+b<G).map(([a,b])=>c+a+b*G));
// how hard: all lines at once per round; w = sum over rounds of 1/(share of lines that help)
function rate(v,k,free){const p=NG.make(L,v,k,{free}),m=new Array(n).fill((2<<k)-1);let r=0,w=0,left=n;for(;left;){r++;const t=m.slice();let h=0;for(let i=0;i<L.length;i++){const l=L[i],a=l.map(c=>m[c]);if(a.every(NG.one))continue;const o=NG.line(a,p.cl[i],free);let ch=0;l.forEach((c,j)=>{if(o[j]!==a[j]){t[c]&=o[j];ch=1}});h+=ch}
   if(!h)return 0;left=0;for(let c=0;c<n;c++){m[c]=t[c];if(!NG.one(m[c]))left++}w+=Math.min(6,L.length/h/2)}return Math.round((r+w)*10)}
const near={0:[6,8],1:[6,5],2:[3,0],3:[4,2],4:[3,5],5:[1,8],6:[0,1,7],7:[9,6],8:[0,5],9:[7,4]},out=[];const max=n<30?0:4;
for(const name in M){const{cells,tot,m}=M[name][A],T=tot.reduce((a,b)=>a+b),want=n<30?3:4;
 const v0=cells.map(([on,k])=>{if(on<.5)return-1;let b=0,z=-1;k.forEach((c,i)=>{const w=c*(tot[i]<T*.12?1.4:1);if(w>z){z=w;b=i}});return b});
 const cnt=new Array(10).fill(0);v0.forEach(x=>x>=0&&cnt[x]++);const F=v0.filter(x=>x>=0).length;let keep=[...cnt.keys()].filter(i=>cnt[i]>=Math.max(2,F*.025)).sort((a,b)=>cnt[b]-cnt[a]).slice(0,want);
 const map=x=>keep.includes(x)?x:(near[x].find(y=>keep.includes(y))??keep[0]);let v=v0.map(x=>x<0?0:1+keep.indexOf(map(x)));const K=keep.length;
 const fix=(v,k)=>{v=v.slice();for(let t=0;t<=max;t++){const s=NG.solve(NG.make(L,v,k));if(s.ok)return v;if(t===max)return null;const op=[...s.m.keys()].filter(i=>!NG.one(s.m[i]));let best=null;const R=NG.rng(t*7+1);for(const c of NG.shuffle(op,R).slice(0,14))for(const z of new Set(NB[c].map(d=>v[d])))if(z!==v[c]){const w=v.slice();w[c]=z;const q=NG.solve(NG.make(L,w,k));if(q.open===undefined)continue;if(!best||q.open<best[0])best=[q.open,w]}if(!best)return null;v=best[1]}};
 let bunt=0;if(K>1&&!HEX){const f=fix(v,K);if(f){v=f;if(K>2)bunt=rate(v,K)}}
 const c2=new Array(K+1).fill(0);v.forEach(x=>c2[x]++);
 // two colours: every way to join the colours in two groups
 const zwei=[];if(K>1&&!HEX)for(let b=1;b<(1<<K)-1;b++){if(!(b&1))continue;const w=v.map(x=>x?(b>>(x-1)&1?1:2):0);const s1=w.filter(x=>x===1).length,s2=w.filter(x=>x===2).length;if(Math.min(s1,s2)<(s1+s2)*.1)continue;const r=rate(w,2);if(r)zwei.push([b,r,Math.min(s1,s2)])}
 // one colour: every choice of colours that stays
 const mono=[];for(let b=1;b<1<<K;b++){const w=v.map(x=>x&&b>>(x-1)&1?1:0),s=w.reduce((a,b)=>a+b)/n,all=w.reduce((a,b)=>a+b)/F;if(s<(HEX?.25:.24)||s>(HEX?.78:.74)||all<.42)continue;const r=rate(w,1);if(r)mono.push([b,r,rate(w,1,1)])}
 if(!mono.length&&K>1&&!HEX){}
 if(!bunt&&!zwei.length&&!mono.length)continue;
 out.push({n:name,pal:keep.join(''),v:v.join(''),bunt,zwei,mono,m})}
const q=a=>{a=a.filter(x=>x).sort((a,b)=>a-b);return[a.length,...[0,.1,.33,.5,.67,.9,1].map(t=>a[Math.min(a.length-1,Math.floor(t*a.length))])].join(' ')};
console.log(A,'motifs',out.length,'| bunt',q(out.map(o=>o.bunt)),'| zwei',out.filter(o=>o.zwei.length).length,q(out.flatMap(o=>o.zwei.map(z=>z[1]))),'| mono',out.filter(o=>o.mono.length).length,q(out.flatMap(o=>o.mono.map(z=>z[1]))),'| frei',out.filter(o=>o.mono.some(z=>z[2])).length,q(out.flatMap(o=>o.mono.map(z=>z[2]))));
fs.writeFileSync('bank_'+A+'.json',JSON.stringify(out));
