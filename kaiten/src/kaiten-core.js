// Drehsummen (Kaiten): boards, solver, generator. No texts in here, and nothing that depends on the clock: the daily puzzle must be the same on every device.
// Directions run clockwise from the right, K = 4 (squares) or 6 (hexagons).
// Puzzle p: v[c][d] = number on side d of tile c at the START (0 = joker, a star that fits everything), sv[c] = turns from there to the solution.
// t = the sum (or product), op "+", "x" or "=" (equal numbers); alt[e] = 1: at contact e the other sum t2 counts (Zwei Summen); pair = tiles that turn together.
const KT=(()=>{
const SZ={klein:[3,4],mittel:[4,5],gross:[5,6],mega:[6,8]},SZH={klein:[3,3],mittel:[3,4],gross:[4,5],mega:[5,7]};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// The board: nb[c][d] neighbour or -1, ce[c][d] number of the contact or -1, E[e] = [tile, side, other tile, its side], P[c] = middle of a tile in units of its width
const GC={};
function board(p){const m=p.mode,W=p.W,H=p.H,key=m+W+"x"+H;if(GC[key])return GC[key];
  const hex=m==="hex",wrap=m==="randlos",K=hex?6:4,at=new Map(),xy=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){at.set(x+","+y,xy.length);xy.push([x,y])}
  const nb=xy.map(([x,y])=>{const o=y&1;return(hex?[[1,0],[o,1],[o-1,1],[-1,0],[o-1,-1],[o,-1]]:[[1,0],[0,1],[-1,0],[0,-1]]).map(([a,b])=>{let X=x+a,Y=y+b;if(wrap){X=(X+W)%W;Y=(Y+H)%H}const q=at.get(X+","+Y);return q===undefined?-1:q})}),ce=nb.map(l=>l.map(()=>-1)),E=[];
  nb.forEach((l,c)=>l.forEach((q,d)=>{if(q>=0&&ce[c][d]<0){const f=(d+K/2)%K;ce[c][d]=ce[q][f]=E.length;E.push([c,d,q,f])}}));
  const s3=Math.sqrt(3),P=xy.map(([x,y])=>hex?[x+.5+(y&1)*.5,y*s3/2+1/s3]:[x+.5,y+.5]);
  return GC[key]={n:xy.length,K,nb,ce,E,P,hex,wrap,W:hex?W+(H>1?.5:0):W,H:hex?(H-1)*s3/2+2/s3:H}}
const tOf=(p,e)=>p.alt&&p.alt[e]?p.t2:p.t,fits=(p,e,a,b)=>!a||!b||(p.op==="x"?a*b===p.t:p.op==="="?a===b:a+b===tOf(p,e)),inv=(p,e,a)=>p.op==="x"?p.t/a:p.op==="="?a:tOf(p,e)-a;
// The number tile c shows on side d after r turns
const val=(p,g,c,r,d)=>p.v[c][((d-r)%g.K+g.K)%g.K];
const okAt=(p,g,st,e)=>{const[a,d,b,f]=g.E[e];return fits(p,e,val(p,g,a,st[a],d),val(p,g,b,st[b],f))};
const solved=(p,g,st)=>g.E.every((_,e)=>okAt(p,g,st,e));
// ---- Solver: the logic of the player ----
// (1) a position is out if on some side no position left for the neighbour fits, (2) Schwer: a position is out if assuming it leads to a contradiction by (1).
// S[c][d*K+r]: the positions of the neighbour on side d that fit position r of c, as bits. It is kept between calls, only the tiles in `ch` are worked out anew
function table(p,g,T,ch){const K=g.K;T=T||{S:[],same:[]};const todo=new Set(ch||g.nb.keys());for(const c of[...todo])for(const q of g.nb[c])if(q>=0)todo.add(q);
  for(const c of todo){const s=T.S[c]||(T.S[c]=new Int32Array(K*K));for(let d=0;d<K;d++){const q=g.nb[c][d];if(q<0)continue;const e=g.ce[c][d],f=(d+K/2)%K;for(let r=0;r<K;r++){const a=val(p,g,c,r,d);let m=0;for(let k=0;k<K;k++)if(fits(p,e,a,val(p,g,q,k,f)))m|=1<<k;s[d*K+r]=m}}
    // same[r]: the positions that look like r
    const v=p.v[c],l=T.same[c]||(T.same[c]=new Int32Array(K));for(let r=0;r<K;r++){let m=0;for(let k=0;k<K;k++){let ok=true;for(let d=0;d<K&&ok;d++)ok=val(p,g,c,r,d)===val(p,g,c,k,d);if(ok)m|=1<<k}l[r]=m}}
  return T}
function solve(p,g,look,T){const K=g.K,n=g.n,full=(1<<K)-1,D=new Int32Array(n).fill(full),mate=new Int32Array(n).fill(-1);T=T||table(p,g);const S=T.S;for(const[a,b]of p.pair||[]){mate[a]=b;mate[b]=a}
  const done=(D,c)=>{const m=D[c],r=31-Math.clz32(m);return(m&~T.same[c][r])===0},inQ=new Uint8Array(n),
  prop=(D,Q)=>{inQ.fill(0);for(const c of Q)inQ[c]=1;for(let h=0;h<Q.length;h++){const c=Q[h],s=S[c];inQ[c]=0;let N=D[c];
      for(let d=0;d<K;d++){const q=g.nb[c][d];if(q<0)continue;const o=D[q];for(let r=0;r<K;r++)if(N>>r&1&&!(s[d*K+r]&o))N&=~(1<<r)}
      if(mate[c]>=0)N&=D[mate[c]];if(N!==D[c]){D[c]=N;if(!N)return false;for(let d=0;d<K;d++){const q=g.nb[c][d];if(q>=0&&!inQ[q]){inQ[q]=1;Q.push(q)}}const q=mate[c];if(q>=0&&!inQ[q]){inQ[q]=1;Q.push(q)}}}return true},
  all=()=>[...Array(n).keys()],left=()=>{let k=0;for(let c=0;c<n;c++)if(!done(D,c))k++;return k};
  // first: tiles that are clear at first sight, from the numbers of their neighbours alone
  let first=0;const one=[0];for(let c=0;c<n;c++){let N=full;const s=S[c];for(let d=0;d<K;d++)if(g.nb[c][d]>=0)for(let r=0;r<K;r++)if(!s[d*K+r])N&=~(1<<r);one[0]=N;if(N&&!(N&~T.same[c][31-Math.clz32(N)]))first++}
  prop(D,all());const open1=left();let think=0;
  if(look&&open1)for(let hit=true;hit;){hit=false;for(let c=0;c<n;c++){if(done(D,c))continue;for(let r=0;r<K;r++)if(D[c]>>r&1&&D[c]!==1<<r){const X=D.slice();X[c]=1<<r;const Q=[c];for(const q of g.nb[c])if(q>=0&&!Q.includes(q))Q.push(q);if(mate[c]>=0&&!Q.includes(mate[c]))Q.push(mate[c]);
      if(!prop(X,Q)){D[c]&=~(1<<r);think++;hit=true;prop(D,Q.slice())}}}if(!left())break}
  return{ok:!left(),open:left(),open1,first,think,D}}
// ---- Generator ----
// The numbers are laid contact by contact in the position of the solution. Where the logic gets stuck, contacts there get new numbers.
// Then single contacts are changed as long as the puzzle gets harder (Mittel: less is clear at first sight, Schwer: more needs thinking ahead)
function generate(m,dim,lv,seed){const[W,H]=dim,hexM=m==="hex",p={mode:m,W,H,lv,t:10,op:"+",v:[],sv:[]},g=board(p),K=g.K,n=g.n,hard=lv==="schwer",rnd=rng(Math.imul(seed,7919)+W*31+H),ri=k=>Math.floor(rnd()*k),
    mix=a=>{for(let i=a.length-1;i>0;i--){const j=ri(i+1),t=a[i];a[i]=a[j];a[j]=t}return a},big=n>40;
  let D=[1,2,3,4,5,6,7,8,9];
  if(m==="summe"){p.t=[8,9,11,12,13,14,15][ri(7)];D=[];for(let i=1;i<Math.min(p.t,13);i++)if(p.t-i<13)D.push(i)}
  if(m==="mal"){p.op="x";p.t=[24,36,48,60][ri(4)];D=[];for(let i=2;i<=p.t/2;i++)if(p.t%i===0)D.push(i)}
  if(m==="gleich")p.op="=";
  if(m==="zwei"){p.t2=13;p.alt=g.E.map(()=>+(rnd()<.45))}
  // The numbers of one puzzle: the fewer there are, the more positions look possible
  const part=k=>{let q=D.slice();while(q.length>k){const i=q[ri(q.length)],j=p.op==="="?i:p.op==="x"?p.t/i:p.t-i;q=q.filter(x=>x!==i&&x!==j)}return q.length?q:D},wide={leicht:9,mittel:hexM?8:6,schwer:3}[lv];
  let best=null,tries=0;
  for(let tr=0;tr<60;tr++){
    // Zwei Summen needs numbers that have partners for both sums; 2 8 and 5 5 make 10, 5 8 makes 13
    const A=m==="zwei"?{leicht:[1,2,3,4,5,6,7,8,9],mittel:[3,4,6,7,9],schwer:[2,5,8]}[lv]:part(wide),pick=e=>{let x,y;do{x=A[ri(A.length)];y=inv(p,e,x)}while(m==="zwei"&&!A.includes(y));return x},
      put=e=>{const[a,d,b,f]=g.E[e],x=pick(e);p.v[b][f]=x;p.v[a][d]=inv(p,e,x)};
    p.v=Array.from({length:n},()=>Array.from({length:K},()=>A[ri(A.length)]));g.E.forEach((_,e)=>put(e));
    const off=p.v.map(()=>1+ri(K-1));let jk=[];
    if(m==="joker")jk=mix([...Array(n).keys()]).slice(0,Math.round(n*{leicht:.35,mittel:.5,schwer:.55}[lv])).map(c=>[c,ri(K)]);
    if(m==="paar"){const k=Math.round(n*.36/2)*2,L=mix([...Array(n).keys()]).slice(0,k);p.pair=[];for(let i=0;i<k;i+=2){p.pair.push([L[i],L[i+1]].sort((a,b)=>a-b));off[L[i+1]]=off[L[i]]}p.pair.sort((a,b)=>a[0]-b[0])}
    const stars=()=>{for(const[c,d]of jk)p.v[c][d]=0};stars();
    let T=table(p,g),s=solve(p,g,hard,T),miss=0;
    // One contact (or a number at the edge) changes; back() undoes it
    const change=(c,d)=>{const e=g.ce[c][d],q=e<0?-1:g.nb[c][d],old=[[c,p.v[c].slice()]];if(q>=0)old.push([q,p.v[q].slice()]);if(e>=0)put(e);else p.v[c][d]=A[ri(A.length)];stars();const ch=old.map(o=>o[0]);table(p,g,T,ch);return()=>{for(const[c,v]of old)p.v[c]=v;table(p,g,T,ch)}};
    while(!s.ok&&miss<160){const op=[];for(let c=0;c<n;c++){const D=s.D[c];if(!D||D&~T.same[c][31-Math.clz32(D)])op.push(c)}const back=change(op[ri(op.length)],ri(K)),q=solve(p,g,hard,T);if(q.open<=s.open){if(q.open<s.open)miss=0;s=q}else back();miss++}
    if(!s.ok)continue;
    const worth=q=>hard?q.open1*3-q.first:-q.first;
    if(lv!=="leicht")for(let k=0,end=(hard?big?2000:1200:big?400:200)/(tr&&!hard?2:1);k<end;k++){if(hard?s.open1>=n*.6:s.first<=n*.3)break;const back=change(ri(n),ri(K)),q=solve(p,g,hard,T);if(q.ok&&worth(q)>=worth(s))s=q;else back()}
    const share=s.first/n,sc=lv==="leicht"?Math.abs(share-.75):-worth(s);
    if(!best||sc<best.sc)best={sc,v:p.v.map(l=>l.slice()),off,pair:p.pair,info:{first:s.first,think:s.think,open1:s.open1,tr}};
    if(hard?s.open1>=n*.3||++tries>=(big?2:4):lv==="mittel"?share<=.3||++tries>2:++tries>(big?3:8))break}
  if(!best)return null;
  // From the solution to the start: every tile is turned away from it
  p.v=best.v.map((l,c)=>l.map((_,d)=>l[(d-best.off[c]+K)%K]));p.sv=best.off.map(o=>K-o);p.pair=best.pair;p.info=best.info;if(!p.pair)delete p.pair;
  return solved(p,g,p.v.map(()=>0))?null:p}
// Full search, independent of the solver: how many different solutions (up to max)
function count(p,max=2){const g=board(p),K=g.K,r=Array(g.n).fill(-1),mate={};for(const[a,b]of p.pair||[]){mate[a]=b;mate[b]=a}let nodes=0;const pics=new Set(),key=(c,k)=>g.nb[c].map((_,d)=>val(p,g,c,k,d)).join();
  (function go(c){if(pics.size>=max||++nodes>3e6)return;if(c===g.n){pics.add(r.map((k,c)=>key(c,k)).join(";"));return}const seen=new Set();
    for(let k=0;k<K;k++){if(mate[c]<c&&r[mate[c]]!==k)continue;const s=key(c,k);if(mate[c]===undefined&&seen.has(s))continue;seen.add(s);let ok=true;for(let d=0;d<K&&ok;d++){const q=g.nb[c][d];if(q>=0&&q<c)ok=fits(p,g.ce[c][d],val(p,g,c,k,d),val(p,g,q,r[q],(d+K/2)%K))}if(ok){r[c]=k;go(c+1);r[c]=-1}}})(0);
  return nodes>3e6?-1:pics.size}
return{SZ,SZH,board,fits,val,okAt,solved,solve,generate,count}})();
if(typeof module!=="undefined")module.exports=KT;
