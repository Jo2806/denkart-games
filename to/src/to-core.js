// ---- Puzzle core of Zehnerpaare (Tō) ----
// Two numbers may go when they fit (sum or product) and see each other: only empty cells lie between.
// Every puzzle has exactly one set of pairs. The solver uses nothing but the player's logic, so it proves that and that no guessing is needed:
// (1) a number with one possible partner belongs to it, (2) a pair that can never get free sight is impossible (needed only in Schwer).
// A puzzle p: mode, C, R, size [C,R], v: number per cell (null = empty from the start), t and op: 10 "+" or another target, wall, last: cell of
// Schlussstein, lone: cell of the number that stays (Einzelgänger, else -1), mate: partner per cell, sol: the pairs in an order that works
const TOF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function geo(m,C,R){const xy=[],id={};for(let r=0;r<R;r++)for(let c=0;c<C;c++){id[c+","+r]=xy.length;xy.push([c,r])}
 const step=m==="hex"?[(c,r)=>[c+1,r],(c,r)=>[c+(r&1),r+1],(c,r)=>[c-1+(r&1),r+1]]:(m==="schraeg"?[[1,0],[0,1],[1,1],[-1,1]]:[[1,0],[0,1]]).map(([a,b])=>(c,r)=>[c+a,r+b]);
 const paths=[];xy.forEach(([c0,r0],a)=>step.forEach((f,d)=>{let c=c0,r=r0;const bt=[];for(;;){[c,r]=f(c,r);if(m==="rund"){c%=C;r%=R}const b=id[c+","+r];if(b==null||b===a)break;paths.push({a,b,bt:bt.slice(),d,wrap:m==="rund"&&(c<c0||r<r0)});bt.push(b)}}));
 return{xy,paths,n:xy.length}}
const fits=(p,x,y)=>p.op==="x"?x*y===p.t:x+y===p.t;
function edges(p,g){const by=new Map();for(const q of g.paths){const x=p.v[q.a],y=p.v[q.b];if(x==null||y==null||!fits(p,x,y)||p.wall&&q.bt.some(i=>p.wall[i]))continue;const a=Math.min(q.a,q.b),b=Math.max(q.a,q.b),k=a*g.n+b;let e=by.get(k);if(!e)by.set(k,e={a,b,w:[]});e.w.push(q)}return[...by.values()]}
const empty=(p,g)=>{const o=new Uint8Array(g.n);for(let i=0;i<g.n;i++)if(p.v[i]==null&&!(p.wall&&p.wall[i]))o[i]=1;return o};
const free=(e,o)=>e.w.find(w=>w.bt.every(x=>o[x]));
function reach(p,g,E,e){const o=empty(p,g),L=p.last,isL=L!=null&&(e.a===L||e.b===L);let ch=true;
 while(ch){ch=false;if(!isL&&free(e,o))return true;for(const f of E){if(f.a===e.a||f.a===e.b||f.b===e.a||f.b===e.b||f.a===L||f.b===L||o[f.a]&&o[f.b])continue;if(free(f,o)){o[f.a]=o[f.b]=1;ch=true}}}
 return isL?p.v.every((x,i)=>x==null||i===e.a||i===e.b||o[i])&&!!free(e,o):!!free(e,o)}
function solve(p,g,r2){let E=edges(p,g);const n=g.n,mate=Array(n).fill(-1),live=[];for(let i=0;i<n;i++)if(p.v[i]!=null)live.push(i);
 const log=[];let lone=-1,big=null,bigc=null;
 if(p.mode==="einzel"){const c={};live.forEach(i=>c[p.v[i]]=(c[p.v[i]]||0)+1);for(const x in c){const y=p.op==="x"?p.t/x:p.t-x;if(+x!==y&&c[x]>(c[y]||0)){big=+x}}if(big==null)return{ok:false,open:99}}
 let used2=0,round=0;const left=()=>live.filter(i=>mate[i]<0&&i!==lone);
 for(;;){const A=Array.from({length:n},()=>[]);for(const e of E){A[e.a].push(e);A[e.b].push(e)}
  let hit=false;for(const i of left())if(!A[i].length){if(lone<0&&p.v[i]===big){lone=i;log.push({lone:i});hit=true}else return{ok:false,open:99}}
  round++;for(const i of left()){if(mate[i]>=0||A[i].length!==1||p.v[i]===big&&lone<0)continue;const e=A[i][0];if(!E.includes(e))return{ok:false,open:99};mate[e.a]=e.b;mate[e.b]=e.a;log.push({i,e,round});hit=true;E=E.filter(x=>x===e||x.a!==e.a&&x.b!==e.a&&x.a!==e.b&&x.b!==e.b)}
  if(!left().length)break;if(hit)continue;
  if(!r2)break;const k=E.filter(e=>mate[e.a]<0&&!reach(p,g,E,e));if(!k.length)break;used2+=k.length;log.push({cut:k});E=E.filter(e=>!k.includes(e))}
 const open=left().length;return{ok:!open,open,mate,lone,used2,round,log}}
// Layout: clear a full board at random, longer pairs preferred
function layout(m,C,R,g,rnd,wall,hole,lone){const o=new Uint8Array(g.n);if(hole>=0)o[hole]=1;let left=g.n-(hole>=0?1:0);const out=[];if(wall)wall.forEach((w,i)=>{if(w)left--});
 while(left>(lone>=0?1:0)){const c=g.paths.filter(q=>!o[q.a]&&!o[q.b]&&q.a!==lone&&q.b!==lone&&!(wall&&(wall[q.a]||wall[q.b]))&&q.bt.every(x=>o[x]));if(!c.length)return null;let s=0;const w=c.map(q=>s+=1+3*q.bt.length);const z=rnd()*s,q=c[w.findIndex(x=>x>z)];o[q.a]=o[q.b]=1;out.push(q);left-=2}return out}
// Wrong pairs with free sight at the start (t) and right ones (good)
const traps=(p,g,mate)=>{const o=empty(p,g);let t=0,good=0;for(const e of edges(p,g))if(free(e,o)&&e.a!==p.last&&e.b!==p.last)mate[e.a]===e.b?good++:t++;return{t,good}};
function gen(m,size,lv,seed){const[C,R]=size,g=geo(m,C,R),rnd=rng(seed*7919+C*31+R),ri=k=>Math.floor(rnd()*k);
 let t=10,op="+",D=[1,2,3,4,5,6,7,8,9];if(m==="summe"){t=[12,13,14,15,16][ri(5)];D=[];for(let i=1;i<t;i++)D.push(i)}
 if(m==="mal"){op="x";t=g.n<30?24:g.n>90?60:[48,60][ri(2)];D=[];for(let i=2;i<=t/2;i++)if(t%i===0)D.push(i)}
 let best=null,miss=0;for(let tr=0;tr<40&&miss<4000;tr++){let wall=null,hole=-1,lone=-1;
  if(m==="mauer"){wall=Array(g.n).fill(0);let k=Math.round(g.n/20)*2;while(k>0){const i=ri(g.n);if(!wall[i]){wall[i]=1;k--}}}
  if(m==="einzel"){hole=ri(g.n);do lone=ri(g.n);while(lone===hole)}
  const L=layout(m,C,R,g,rnd,wall,hole,lone);if(!L){miss++;tr--;continue}
  const p={mode:m,size:[C,R],lv,C,R,t,op,wall,v:Array(g.n).fill(null)},d=L.map(()=>D[ri(D.length)]),inv=x=>op==="x"?t/x:t-x;
  const last=L[L.length-1];if(m==="schluss")p.last=rnd()<.5?last.a:last.b;
  const put=k=>{p.v[L[k].a]=d[k];p.v[L[k].b]=inv(d[k])};L.forEach((_,k)=>put(k));if(lone>=0){do p.v[lone]=D[ri(D.length)];while(p.v[lone]*2===t)}
  const mate=Array(g.n).fill(-1);L.forEach(q=>{mate[q.a]=q.b;mate[q.b]=q.a});
  const N=L.length,want={leicht:.12,mittel:.3,schwer:.5}[lv]*N;
  const cost=()=>{const s=solve(p,g,lv==="schwer"),T=traps(p,g,mate).t;let c=Math.min(s.open,60)*2;c+=lv==="leicht"?Math.max(0,T-want):Math.max(0,want-T);return{c,s,T}};
  let cur=cost();const lim=g.n>90?2500:1500;for(let k=0;k<lim&&cur.c>.5;k++){const j=ri(N),od=d[j],oj=ri(N),o2=d[oj];d[j]=D[ri(D.length)];put(j);if(rnd()<.3){d[oj]=D[ri(D.length)];put(oj)}const q=cost();if(q.c<=cur.c||rnd()<.01)cur=q;else{d[oj]=o2;put(oj);d[j]=od;put(j)}}
  if(!cur.s.ok)continue;const s1=solve(p,g,false),need=!s1.ok;p.mate=cur.s.mate;p.lone=cur.s.lone;p.sol=L.map(q=>[q.a,q.b]);p.traps=cur.T;p.need=need;
  if(p.mate.some((x,i)=>x!==mate[i]))throw"mate";
  const sc=(lv==="schwer"&&!need?5:0)+cur.c;if(!best||sc<best.sc)best={sc,p};if(sc<=.5||tr>(g.n>90?6:25)&&best)break}
 return best&&best.p}
// May the pair e go now? o: empty cells. The number of Schlussstein only goes with the last pair
const can=(p,o,e)=>!o[e.a]&&!o[e.b]&&!!free(e,o)&&(p.last==null||e.a!==p.last&&e.b!==p.last||p.v.every((x,i)=>x==null||o[i]||i===e.a||i===e.b));
// The easiest next pair for a state that still works out: what follows first, as far as it may go now. one: cell that has no other partner left
function next(p,g,o){const q={...p,v:p.v.map((x,i)=>o[i]?null:x)},s=solve(q,g,true);let k=0;
 // Cells cleared since the start are empty, walls stay
 for(const l of s.log){if(l.cut)k=1;if(l.e&&can(p,o,l.e))return{a:l.e.a,b:l.e.b,one:k||l.round>1?-1:l.i}}
 const e=edges(q,g).find(e=>p.mate[e.a]===e.b&&can(p,o,e));return e?{a:e.a,b:e.b,one:-1}:null}
// Exhaustive check for small boards (tests only): every way to clear the board uses the same pairs
function brute(p,g){g=g||geo(p.mode,p.C,p.R);const E=edges(p,g),o=empty(p,g),dead=new Map(),sols=new Set(),want=p.mode==="einzel"?1:0;let left=p.v.filter(x=>x!=null).length,nodes=0;
 const go=()=>{if(left===want)return[""];const key=o.join("");if(dead.has(key))return dead.get(key);if(++nodes>4e5)throw"big";const r=new Set();E.forEach((e,i)=>{if(o[e.a]||o[e.b]||!free(e,o)||left>2&&(e.a===p.last||e.b===p.last))return;o[e.a]=o[e.b]=1;left-=2;for(const s of go())r.add([...(s?s.split(","):[]),i].sort((a,b)=>a-b).join(","));o[e.a]=o[e.b]=0;left+=2});const a=[...r];dead.set(key,a);return a};
 return{n:go().length,nodes}}
return{geo,edges,empty,free,can,fits,solve,next,gen,brute,traps}},TO=TOF();
if(typeof module!=="undefined")module.exports=TO;
