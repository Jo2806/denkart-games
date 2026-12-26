// Bitmuster (Bitto): commands on rows of bits, solver, generator. No DOM in here.
// A row of n bits is a number, the left bit is the highest. Two patterns (Doppelt) are one number a*2^n+b. A square (Im Quadrat) is a string of 0 and 1, row by row.
// Commands: "S3" shift 3 to the left (in a circle), "S-2" 2 to the right, "V1" / "V-1" up / down (square), M mirror, I invert, H invert the right half, P plus one, A O X = and, or, xor with the mask, T quarter turn, Z invert the first row.
// Shifting several times in a row is ONE command, so large patterns are not just more tapping.
// Puzzle: {mode,n (bits, or side of the square),k (number of patterns),s,g,lim,min,sol:[commands], no: locked command, kit:[cards], pre:[commands or null], mask, mid}
const BM=(()=>{
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const kind=c=>c[0],isS=c=>!!c&&(c[0]==="S"||c[0]==="V"),amt=c=>+c.slice(1),mod=(a,n)=>(a%n+n)%n;
// ---- One command on one pattern ----
function one(p,c,x){const n=p.n,M=2**n-1;
  if(p.mode==="quad"){let o="";const k=isS(c)?amt(c):0;for(let y=0;y<n;y++)for(let q=0;q<n;q++){const v=c[0]==="S"?x[y*n+mod(q+k,n)]:c[0]==="V"?x[mod(y+k,n)*n+q]:c[0]==="T"?x[(n-1-q)*n+y]:c[0]==="Z"&&!y?(x[q]==="1"?"0":"1"):x[y*n+q];o+=v}return o}
  switch(c[0]){case"S":{const k=mod(amt(c),n);return((x<<k)|(x>>>(n-k)))&M}
    case"M":{let y=0;for(let i=0;i<n;i++)if(x>>i&1)y|=1<<(n-1-i);return y}
    case"I":return x^M;case"H":return x^(2**(n>>1)-1);case"P":return(x+1)&M;case"-":return(x-1)&M;case"A":return x&p.mask;case"O":return x|p.mask;case"X":return x^p.mask}}
const parts=(p,x)=>p.k===2?[Math.floor(x/2**p.n),x%2**p.n]:[x];
const act=(p,c,x)=>p.k===2?one(p,c,Math.floor(x/2**p.n))*2**p.n+one(p,c,x%2**p.n):one(p,c,x);
// Backwards: the pattern that the command turns into x. "and" and "or" have no way back
const back=(p,c,x)=>c[0]==="P"?act(p,"-",x):isS(c)?act(p,c[0]+-amt(c),x):c[0]==="T"?act(p,"T",act(p,"T",act(p,"T",x))):act(p,c,x);
const bits=(p,x)=>p.mode==="quad"?[...x].map(Number):Array.from({length:p.n},(_,i)=>x>>(p.n-1-i)&1);
const ones=(p,x)=>parts(p,x).map(v=>bits(p,v).reduce((a,b)=>a+b,0));
// Every amount of a shift, written the short way
const shifts=(n,k)=>Array.from({length:n-1},(_,i)=>k+(i+1<=n/2?i+1:i+1-n));
const KEYS={maske:["I","A","O","X"],quad:["T","Z"]};
const cmds=p=>p._c||Object.defineProperty(p,"_c",{value:[...shifts(p.n,"S"),...(p.mode==="quad"?shifts(p.n,"V"):[]),...(KEYS[p.mode]||["M","I","H","P"])].filter(c=>c!==p.no),configurable:true})._c;
const rows=(p,L,x)=>L.reduce((r,c)=>[...r,act(p,c,r[r.length-1])],[x]);
// ---- Shortest way: breadth first from all sources to one of the targets ----
// src, tgt: patterns. seen: the source has already met the pattern on the way (Zwischenziel). after: kind of the shift before the source.
// Shifts never follow each other. That only matters where a pattern has to be met on the way: two shifts would melt into one
function table(p){if(p._t)return p._t;const C=cmds(p),N=2**p.n,T=C.map(c=>{const a=new Uint16Array(N);for(let x=0;x<N;x++)a[x]=one(p,c,x);return a});Object.defineProperty(p,"_t",{value:T,configurable:true});return T}
function way(p,src,tgt,max,all){const C=cmds(p),mid=p.mid;
  if(p.mode==="quad"){const D=new Map(),q=[];for(const x of src)if(!D.has(x)){D.set(x,{x,d:0});q.push(x)}const G=new Set(tgt);
    for(let i=0;i<q.length;i++){const e=D.get(q[i]);if(!all&&G.has(e.x))return trace(e);if(e.d>=max)continue;for(const c of C){const y=act(p,c,e.x);if(!D.has(y)){D.set(y,{x:y,d:e.d+1,c,e});q.push(y)}}}
    return all?D:null}
  const T=table(p),n=p.n,N=2**n,two=p.k===2,V=two?N*N:N,Z=mid==null?1:4,d=new Int8Array(V*Z).fill(-1),pa=new Int32Array(V*Z),pc=new Uint8Array(V*Z),q=[],G=new Set(tgt.map(t=>typeof t==="number"?t:t.x)),free=new Set(tgt.filter(t=>t.seen).map(t=>t.x));
  // Index: pattern + V if the pattern on the way was met + 2V if the last command was a shift
  for(const s of src){const o=typeof s==="number"?{x:s}:s;let i=o.x;if(mid!=null)i+=(o.seen||o.x===mid?V:0)+(o.sh?2*V:0);if(d[i]<0){d[i]=0;pa[i]=-1;q.push(i)}}
  for(let h=0;h<q.length;h++){const i=q[h],x=i%V,f=i/V|0,D=d[i];
    if(!all&&G.has(x)&&(mid==null||f&1||free.has(x))){const L=[];let j=i;while(pa[j]>=0){L.unshift(C[pc[j]]);j=pa[j]}return{L,src:j%V,end:x}}
    if(D>=max)continue;
    for(let c=0;c<C.length;c++){const S=c<n-1;if(mid!=null&&S&&f&2)continue;let y=two?T[c][x/N|0]*N+T[c][x%N]:T[c][x];if(mid!=null)y+=(f&1||y===mid?V:0)+(S?2*V:0);if(d[y]<0){d[y]=D+1;pa[y]=i;pc[y]=c;q.push(y)}}}
  return all?{d,pa,pc,q,V,C}:null}
function trace(e){const L=[],end=e.x;while(e.e){L.unshift(e.c);e=e.e}return{L,src:e.x,end}}
// ---- State of a game: f = commands from the start, b = commands before the target in reading order (kit: numbers of the cards), c = all places (Lücken) ----
const cmdOf=(p,q)=>typeof q==="number"?p.kit[q]:q;
// Patterns from the start down and from the target up
function sides(p,R){if(R.c){const F=[p.s],B=[p.g];for(const c of R.c){if(!c)break;F.push(act(p,c,F[F.length-1]))}for(const c of R.c.slice().reverse()){if(!c)break;B.unshift(back(p,c,B[0]))}return{F,B}}
  const F=rows(p,R.f.map(q=>cmdOf(p,q)),p.s),B=[p.g];for(let i=R.b.length-1;i>=0;i--)B.unshift(back(p,cmdOf(p,R.b[i]),B[0]));return{F,B}}
function solved(p,R){const{F,B}=sides(p,R);if(R.c)return R.c.every(Boolean)&&F[F.length-1]===p.g;
  if(F[F.length-1]!==B[0]||p.kit&&R.f.length+R.b.length<p.kit.length)return false;return p.mid==null||F.includes(p.mid)||B.includes(p.mid)}
// Is there still a way with the commands left? Returns the rest: {L: commands in between, f / b: a changed amount of the last shift on that side} or null
function rest(p,R){
  if(R.c){let D=[new Map([[p.s,null]])];for(const c of R.c){const m=new Map();for(const x of D[D.length-1].keys())for(const k of c?[c]:cmds(p)){const y=act(p,k,x);if(!m.has(y))m.set(y,[x,k])}D.push(m)}
    if(!D[R.c.length].has(p.g))return null;const L=[];let x=p.g;for(let i=R.c.length;i>0;i--){const[a,k]=D[i].get(x);L.unshift(k);x=a}return{L}}
  const{F,B}=sides(p,R),x=F[F.length-1],y=B[0];
  if(p.kit){const left=p.kit.map((_,i)=>i).filter(i=>!R.f.includes(i)&&!R.b.includes(i));let r=null;(function go(v,L,l){if(r)return;if(!l.length){if(v===y)r=L;return}for(const i of l)go(act(p,p.kit[i],v),[...L,i],l.filter(j=>j!==i))})(x,[],left);return r&&{L:r}}
  const n=p.lim-R.f.length-R.b.length,lf=R.f[R.f.length-1],lb=R.b[0],seen=L=>p.mid!=null&&L.includes(p.mid),w=v=>p.mid==null?v:0,A=[],Z=[];
  const mk=(v,s,sh)=>p.mid==null?v:{x:v,seen:s,sh};
  A.push(mk(x,seen(F),isS(lf)));if(isS(lf)){const u=F[F.length-2];for(const c of cmds(p))if(kind(c)===kind(lf))A.push(mk(act(p,c,u),seen(F.slice(0,-1)),true))}
  Z.push(mk(y,seen(B),0));if(isS(lb))for(const c of cmds(p))if(kind(c)===kind(lb))Z.push(mk(back(p,c,B[1]),seen(B.slice(1)),0));
  const r=way(p,A,Z,n);if(!r)return null;const o={L:r.L};
  // A shift right before a shift on the other side would melt into it; the way is still fine, it only gets shorter
  if(r.src!==x)o.f=cmds(p).find(c=>kind(c)===kind(lf)&&act(p,c,F[F.length-2])===r.src);
  if(r.end!==y)o.b=cmds(p).find(c=>kind(c)===kind(lb)&&back(p,c,B[1])===r.end);return o}
// The fewest commands that have to go so that it works again: {f,b} = how many remain, or the places to empty (Lücken)
function wrong(p,R){if(rest(p,R))return null;
  if(R.c){const own=R.c.map((c,i)=>c&&!p.pre[i]?i:-1).filter(i=>i>=0);let best=null;for(let m=1;m<1<<own.length;m++){const L=own.filter((_,i)=>m>>i&1);if(best&&L.length>=best.length)continue;if(rest(p,{c:R.c.map((c,i)=>L.includes(i)?null:c)}))best=L}return{c:best||own}}
  const a=R.f.length,b=R.b.length;for(let t=1;t<=a+b;t++)for(let i=Math.min(t,a);i>=Math.max(0,t-b);i--){const q={f:R.f.slice(0,a-i),b:R.b.slice(t-i)};if(rest(p,q))return{f:a-i,b:b-(t-i)}}return{f:0,b:0}}
// ---- Generator ----
const SIZE={classic:[4,6,8,12],doppelt:[4,6,8,10],quad:[3,4,5,6]},SZI={klein:0,mittel:1,gross:2,mega:3},LVI={leicht:0,mittel:1,schwer:2};
// Shortest way per size and level; Leicht has two commands to spare, Mittel one, Schwer none
const MIN={sperr:[[3,3,3],[3,4,4],[3,4,5],[4,5,6]],classic:[[2,3,3],[3,4,4],[3,4,5],[4,5,6]],doppelt:[[3,3,4],[3,4,5],[4,5,5],[4,5,6]],zwischen:[[3,3,4],[3,4,5],[4,5,6],[5,6,7]],quad:[[2,3,4],[3,4,5],[4,5,5],[4,5,6]],kasten:[[3,4,4],[4,5,5],[4,5,6],[5,6,6]],luecke:[[3,3,4],[4,4,5],[4,5,5],[5,5,6]]};
const GAPS=[[2,2,3],[2,3,3],[2,3,4],[3,3,4]];
const sizeOf=(m,z)=>(SIZE[m]||SIZE.classic)[SZI[z]];
function make(mode,sz,lv,R){const z=SZI[sz],l=LVI[lv],n=sizeOf(mode,sz),r=k=>R()*k|0,N=2**n,p={mode,n,k:mode==="doppelt"?2:1},K=(MIN[mode]||MIN.classic)[z][l],slack=[2,1,0][l];
  const half=x=>ones(p,x).every(c=>Math.abs(c-n/2)<=Math.max(1,n/5)),pick=a=>a[r(a.length)],kinds=L=>new Set(L.map(kind)).size,fine=L=>{const q=rows(p,L,p.s);return new Set(q).size===q.length&&q.every(x=>ones(p,x).every(c=>c>0&&c<n))};
  if(mode==="quad"){const c=n*n;p.s=Array.from({length:c},()=>R()<.4?1:0).join("");const D=way(p,[p.s],[],K,true),L=[...D.values()].filter(e=>{if(e.d!==K)return false;const o=ones(p,e.x)[0];return o>=c*.25&&o<=c*.7});if(!L.length)return null;
    const e=pick(L),t=trace(e);if(!t.L.includes("Z")||kinds(t.L)<Math.min(K,3)||new Set(rows(p,t.L,p.s)).size<=K)return null;p.g=e.x;p.sol=t.L;p.min=K;p.lim=K+slack;return p}
  const rand=()=>{let x;do x=r(N);while(!half(x));return x};
  if(p.k===2){const a=r(N),b=r(N);p.s=a*N+b;if(a===b||!half(p.s))return null}else p.s=rand();
  if(mode==="kasten"){const kit=[];while(kit.length<K){const c=pick(R()<.4?shifts(n,"S"):["M","I","H","P","P"]);if(kit.filter(x=>kind(x)===kind(c)).length<2&&!(isS(c)&&kit.length&&isS(kit[kit.length-1])))kit.push(c)}
    if(kinds(kit)<3||!fine(kit))return null;p.sol=kit;p.g=rows(p,kit,p.s)[K];if(!half(p.g))return null;
    // Exactly one order works; the cards lie there mixed up
    const ok=new Set();(function go(v,L,rest){if(ok.size>1)return;if(!rest.length){if(v===p.g)ok.add(L.join());return}for(const c of new Set(rest)){const q=rest.slice();q.splice(q.indexOf(c),1);go(act(p,c,v),[...L,c],q)}})(p.s,[],kit);if(ok.size!==1)return null;
    p.kit=kit.slice();for(let i=K-1;i;i--){const j=r(i+1);[p.kit[i],p.kit[j]]=[p.kit[j],p.kit[i]]}if(p.kit.join()===kit.join())return null;p.lim=p.min=K;return p}
  if(mode==="luecke"){let best=null;const G=GAPS[z][l];
    // Of several programs the one that can be filled in the fewest ways
    for(let t=0;t<40&&!(best&&best.w===1);t++){p.s=rand();const L=[];while(L.length<K){const c=pick(R()<.35?shifts(n,"S"):["M","I","H","P"]);if(!L.length||kind(c)!==kind(L[L.length-1]))L.push(c)}
      if(kinds(L)<Math.min(3,K)||!fine(L))continue;const g=rows(p,L,p.s)[K];if(!half(g))continue;const pre=L.slice();let a=0;while(a<G){const i=r(K);if(pre[i]){pre[i]=null;a++}}
      let D=new Map([[p.s,1]]);for(const c of pre){const m=new Map();for(const[x,w]of D)for(const k of c?[c]:cmds(p)){const y=act(p,k,x);m.set(y,(m.get(y)||0)+w)}D=m}
      const w=D.get(g);if(!best||w<best.w)best={w,s:p.s,g,sol:L,pre}}
    if(!best)return null;Object.assign(p,best);p.lim=p.min=K;return p}
  if(mode==="maske"){do p.mask=r(N);while(!half(p.mask)||p.mask===p.s)}
  if(mode==="zwischen"){do p.mid=rand();while(p.mid===p.s)}
  if(mode==="sperr")p.no=pick(["M","I","H","P"]);
  const D=way(p,[p.s],[],K,true),V=D.V,L=[],gd=new Set();
  for(const i of D.q){const x=i%V;if(p.mid!=null&&!(i/V&1))continue;if(gd.has(x))continue;gd.add(x);if(D.d[i]===K&&half(x)&&x!==p.mid)L.push(i)}if(!L.length)return null;
  let i=pick(L);p.g=i%V;const S=[];while(D.pa[i]>=0){S.unshift(D.C[D.pc[i]]);i=D.pa[i]}
  if(kinds(S)<Math.min(K,n===4?2:3)||!fine(S))return null;
  // The rule of the type has to matter
  if(mode==="sperr"){const w=way({mode:"classic",n,k:1},[p.s],[p.g],K-1);if(!w)return null}
  if(mode==="maske"){if(!S.some(c=>c==="A"||c==="O"))return null;const e={mode:"maske",n,k:1,mask:p.mask};Object.defineProperty(e,"_c",{value:cmds(p).filter(c=>c!=="A"&&c!=="O")});if(way(e,[p.s],[p.g],K+slack))return null;if(rows(p,S,p.s).includes(p.mask))return null}
  if(mode==="zwischen"){const w=way({mode:"classic",n,k:1},[p.s],[p.g],K-1);if(!w)return null}
  p.sol=S;p.min=K;p.lim=K+slack;return p}
// Never depends on the clock: the puzzle of the day has to be the same on every device
function generate(mode,sz,lv,seed){const R=rng(seed);for(let t=0;t<4000;t++){const p=make(mode,sz,lv,R);if(p)return p}return null}
return{act,back,bits,parts,cmds,isS,amt,kind,rows,sides,solved,rest,wrong,way,generate,sizeOf,cmdOf,shifts}})();
if(typeof module!=="undefined")module.exports=BM;
