// Schräglage: generator and solver. Runs in the page and, as text, in a worker (SLF), so nothing here may use the page.
// A tile has options, an option is a stroke between two corners (or none). Every puzzle has exactly one solution, and the solver of its level finds it step by step.
const SLF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// Board: corners V[{x,y}], tiles T[{x,y,o:[[a,b],..]}]. option 0 = \, 1 = /, 2 = empty (gaps). Rauten: three rhombi per hexagon
function board(m,w,h){const V=[],T=[],id=new Map(),v=(x,y)=>{const k=Math.round(x*50)+","+Math.round(y*50);if(!id.has(k)){id.set(k,V.length);V.push({x,y,t:[]})}return id.get(k)};
 if(m==="rauten"){for(let y=0;y<h;y++)for(let x=0;x<w-(y&1);x++){const X=x+(y&1)/2,Y=y*.866,C=[X+.5,Y+.57735],H=[[.5,0],[1,.288675],[1,.866],[.5,1.1547],[0,.866],[0,.288675]].map(([a,b])=>[X+a,Y+b]);for(const k of[0,2,4]){const q=[C,H[(k+5)%6],H[k],H[(k+1)%6]],P=q.map(c=>v(...c));T.push({x:(q[0][0]+q[2][0])/2,y:(q[0][1]+q[2][1])/2,r:y,P,q,k:k/2,o:[[P[0],P[2]],[P[1],P[3]]]})}}}
 else{const wr=m==="rundum",q=(x,y)=>v(wr?x%w:x,y);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const P=[q(x,y),q(x+1,y),q(x+1,y+1),q(x,y+1)];T.push({x,y,r:y,P,q:[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],o:[[P[0],P[2]],[P[1],P[3]]]});if(m==="luecken")T.at(-1).o.push(null)}}
 T.forEach((t,i)=>t.P.forEach(p=>V[p].t.push(i)));return{m,w,h,V,T}}
const find=(u,a)=>{while(u[a]!==a)a=u[a]=u[u[a]];return a};
const pc=[0,1,1,2,1,2,2,3];
// p.N: corner -> {n, k:"n" exact | "l" off by one | "s" size, c: colour}; p.col tile colours; p.grp coupled tiles; p.sy corner -> sign
function prep(p){p.L=[...p.N].filter(([,q])=>q.k!=="s").map(([v,q])=>({v,q,t:p.V[v].t.filter(i=>q.c==null||p.col[i]===q.c).map(i=>[i,p.T[i].o.reduce((a,o,j)=>a|(o&&o.includes(v)?1<<j:0),0)])}));p.S=[...p.N].filter(([,q])=>q.k==="s");p.K=p.grp?p.T.map((_,i)=>p.grp.findIndex(g=>g.includes(i))):null;p.sg=p.sy?[...p.sy]:[];return p}
// Propagation. D = possible options per tile. lv 0 only numbers, 1 also rings and connections. false = contradiction. st counts what was needed
function prop(p,D,lv,st,ord){const n=D.length;const cut=(i,m,w)=>{const d=D[i]&m;if(d===D[i])return 0;if(!d)return-1;D[i]=d;if(st)st[w]++;if(ord&&pc[d]===1)ord.push([i,w]);if(p.K&&p.K[i]>=0)for(const j of p.grp[p.K[i]])if(j!==i){const r=D[j]&d;if(!r)return-1;if(r!==D[j]){D[j]=r;if(ord&&pc[r]===1)ord.push([j,w])}}return 1};
 for(;;){let ch=0,r;
  for(const l of p.L){let lo=0,hi=0;for(const[i,m]of l.t){if(D[i]&m)hi++;if(D[i]&m&&!(D[i]&~m))lo++}
   const a=l.q.k==="l"?[l.q.n-1,l.q.n+1].filter(x=>x>=lo&&x<=hi):[l.q.n].filter(x=>x>=lo&&x<=hi);if(!a.length)return false;
   if(lo<hi){if(a.at(-1)===lo){for(const[i,m]of l.t)if(D[i]&m&&D[i]&~m){r=cut(i,~m,"num");if(r<0)return false;ch|=r}}else if(a[0]===hi){for(const[i,m]of l.t)if(D[i]&m&&D[i]&~m){r=cut(i,m,"num");if(r<0)return false;ch|=r}}}}
  if(p.m==="luecken")for(let y=0;y<p.h;y++){let s=0,c=0,q;for(let x=0;x<p.w;x++){const d=D[y*p.w+x];if(d&4){c++;q=y*p.w+x}if(d===4)s++}if(!c||s>1)return false;if(s&&c>1){for(let x=0;x<p.w;x++){const i=y*p.w+x;if(D[i]!==4&&D[i]&4){r=cut(i,3,"num");if(r<0)return false;ch|=r}}}else if(!s&&c===1){r=cut(q,4,"num");if(r<0)return false;ch|=r}}
  if(ch)continue;
  // what surely hangs together
  const u=p.V.map((_,i)=>i);for(let i=0;i<n;i++)if(pc[D[i]]===1){const o=p.T[i].o[Math.log2(D[i])];if(o){const a=find(u,o[0]),b=find(u,o[1]);if(a===b)return false;u[a]=b}}
  const sz=new Array(p.V.length).fill(0),cap=new Array(p.V.length).fill(null),sg=new Array(p.V.length).fill(null);for(let i=0;i<n;i++)if(pc[D[i]]===1){const o=p.T[i].o[Math.log2(D[i])];if(o)sz[find(u,o[0])]++}
  for(const[v,q]of p.S){const a=find(u,v);if(cap[a]!=null&&cap[a]!==q.n)return false;cap[a]=q.n;if(sz[a]>q.n)return false}
  for(const[v,s]of p.sg){const a=find(u,v);if(sg[a]!=null&&sg[a]!==s)return false;sg[a]=s}
  if(p.S.length||p.sg.length){const z=p.V.map((_,i)=>i);for(let i=0;i<n;i++)p.T[i].o.forEach((o,j)=>{if(o&&D[i]>>j&1)z[find(z,o[0])]=find(z,o[1])});
   if(p.S.length){const c=new Array(p.V.length).fill(0);for(let i=0;i<n;i++){const s=new Set;p.T[i].o.forEach((o,j)=>{if(o&&D[i]>>j&1)s.add(find(z,o[0]))});for(const q of s)c[q]++}for(const[v,q]of p.S)if(c[find(z,v)]<q.n)return false}
   const f={};for(const[v,s]of p.sg){const a=find(z,v);if(f[s]!=null&&f[s]!==a)return false;f[s]=a}}
  if(lv>0)for(let i=0;i<n;i++)if(pc[D[i]]>1)p.T[i].o.forEach((o,j)=>{if(r<0||!o||!(D[i]>>j&1))return;const a=find(u,o[0]),b=find(u,o[1]),bad=a===b||(cap[a]!=null&&(sz[a]+sz[b]+1>cap[a]||cap[b]!=null&&cap[a]!==cap[b]))||(cap[b]!=null&&sz[a]+sz[b]+1>cap[b])||(sg[a]!=null&&sg[b]!=null&&sg[a]!==sg[b]);if(bad){r=cut(i,~(1<<j),"ring");if(r>0)ch=1}});
  if(r<0)return false;if(!ch)return true}}
const full=p=>p.T.map(t=>(1<<t.o.length)-1),done=D=>D.every(d=>pc[d]===1);
// lv 0,1: no guess; 2: try one option of a tile, go on with the simple steps, contradiction rules it out
function solve(p,lv,D,ord,max=1e9){prep(p);D=D||full(p);const st={num:0,ring:0,look:0};const l=Math.min(lv,1);if(!prop(p,D,l,st,ord))return null;
 while(!done(D)){if(lv<2||st.look>=max)return{D,st,ok:false};let hit=false;
  // look near known tiles first: tiles in the order of open neighbours
  A:for(let i=0;i<D.length;i++)if(pc[D[i]]>1)for(let j=0;j<3;j++)if(D[i]>>j&1){const E=D.slice();E[i]=1<<j;if(p.K&&p.K[i]>=0)for(const q of p.grp[p.K[i]])E[q]&=1<<j;if(!prop(p,E,1)){D[i]&=~(1<<j);st.look++;if(ord&&pc[D[i]]===1)ord.push([i,"look"]);hit=true;if(!prop(p,D,1,st,ord))return null;break A}}
  if(!hit)return{D,st,ok:false}}return{D,st,ok:true}}
// A filling without rings
function fill(p,R){const u=p.V.map((_,i)=>i),g=new Array(p.T.length);const gap=p.m==="luecken"?new Set(Array.from({length:p.h},(_,y)=>y*p.w+(R()*p.w|0))):new Set;
 for(const i of shuf(p.T.map((_,i)=>i),R)){if(gap.has(i)){g[i]=2;continue}const c=p.T[i].o.map((o,j)=>j).filter(j=>p.T[i].o[j]&&find(u,p.T[i].o[j][0])!==find(u,p.T[i].o[j][1]));if(!c.length)return null;const j=c[R()*c.length|0],o=p.T[i].o[j];u[find(u,o[0])]=find(u,o[1]);g[i]=j}p.comp=p.V.map((_,i)=>find(u,i));return g}
const deg=(p,g,v,c)=>p.V[v].t.filter(i=>(c==null||p.col[i]===c)&&p.T[i].o[g[i]]&&p.T[i].o[g[i]].includes(v)).length;
// ---- Puzzle ----
// Every number starts out in the picture; they go away one by one as long as the level can still solve the rest.
// Given strokes (Jo, 2026-12-31): only needed ones. Without any one of them there is a second solution, and each ends at a number.
const MODES=["classic","farben","daneben","laenge","ziele","luecken","koppeln","rundum","rauten"];
// Least and most steps of the kind that makes the level, by size: rings in Mittel, one step ahead in Schwer
const NEED=[[1,2],[2,3],[2,4],[3,5]],MOST=[5,9,13,17],WANT=[4,6,9,12];
function start(p,G){const D=full(p);G.forEach(i=>D[i]=1<<p.sol[i]);return D}
// Is there a solution in which tile i lies the other way? true, false, or null when the search takes too long
function other(p,G,i,max=250){prep(p);const D=start(p,G.filter(j=>j!==i));D[i]&=~(1<<p.sol[i]);let k=0;
 const go=D=>{if(!prop(p,D,1))return false;let q=-1,b=-1;for(let j=0;j<D.length;j++)if(pc[D[j]]>1){let c=0;for(const v of p.T[j].P)for(const t of p.V[v].t)if(pc[D[t]]===1)c++;if(c>b){b=c;q=j}}if(q<0)return true;if(++k>max)return null;let r=false;
  for(let j=0;j<3;j++)if(D[q]>>j&1){const E=D.slice();E[q]=1<<j;if(p.K&&p.K[q]>=0)for(const x of p.grp[p.K[q]])E[x]&=1<<j;if(E.some(d=>!d))continue;const z=go(E);if(z)return true;if(z===null)return null}return r};return go(D)}
function attempt(m,w,h,lv,si,R){const p=board(m,w,h),g=fill(p,R);if(!g)return null;p.sol=g;p.N=new Map;const nT=p.T.length,all=p.V.map((_,i)=>i);
 if(m==="farben")p.col=p.T.map(()=>R()<.5?0:1);
 if(m==="koppeln"){p.grp=[];const pool=shuf(p.T.map((_,i)=>i),R),k=Math.max(2,Math.round(nT/12));for(let q=0;q<k;q++){const a=pool.pop(),b=pool.find(i=>g[i]===g[a]&&Math.abs(p.T[i].x-p.T[a].x)+Math.abs(p.T[i].y-p.T[a].y)>2);if(b==null)break;pool.splice(pool.indexOf(b),1);p.grp.push([a,b])}}
 const size=all.map(()=>0);p.T.forEach((t,i)=>{const o=t.o[g[i]];if(o)size[p.comp[o[0]]]++});
 if(m==="ziele"){p.sy=new Map;const cs=shuf([...new Set(p.comp)].filter(c=>size[c]>=4),R),k=Math.min(cs.length,nT<30?2:nT<60?3:4);if(k<2)return null;for(let q=0;q<k;q++){const vs=shuf(all.filter(v=>p.comp[v]===cs[q]),R),a=vs[0],d=v=>Math.hypot(p.V[v].x-p.V[a].x,p.V[v].y-p.V[a].y),b=vs.slice(1).sort((x,y)=>d(y)-d(x))[0];p.sy.set(a,q);p.sy.set(b,q)}}
 const S=new Set;if(m==="laenge"){const k=Math.max(3,Math.round(nT/9)),seen={};for(const v of shuf(all.slice(),R)){const s=size[p.comp[v]];if(S.size<k&&s>=2&&s<=9&&!seen[p.comp[v]]){seen[p.comp[v]]=1;S.add(v);p.N.set(v,{n:s,k:"s"})}}if(S.size<2)return null}
 for(const v of all){if(S.has(v)||p.sy&&p.sy.has(v))continue;if(m==="farben"){const c=[0,1].filter(c=>p.V[v].t.some(i=>p.col[i]===c)),q=c[R()*c.length|0];p.N.set(v,{n:deg(p,g,v,q),k:"n",c:q})}else if(m==="daneben"){const d=deg(p,g,v),a=[d-1,d+1].filter(x=>x>=0&&x<=p.V[v].t.length);p.N.set(v,{n:a[R()*a.length|0],k:"l"})}else p.N.set(v,{n:deg(p,g,v),k:"n"})}
 const N0=new Map(p.N),most=lv<2?0:MOST[si],look=G=>{const z=solve(p,lv,start(p,G),null,most);return z&&z.ok?z:null};
 const touch=i=>p.T[i].o[p.sol[i]].some(v=>p.N.has(v)),free=i=>p.sol[i]!==2&&!(p.grp&&p.grp.some(g=>g.includes(i)));
 // Strokes that may be given, never two side by side
 let G=[];const near2=(i,j)=>Math.abs(p.T[i].x-p.T[j].x)<1.1&&Math.abs(p.T[i].y-p.T[j].y)<1.1,add=i=>free(i)&&!G.some(j=>near2(i,j))&&G.push(i);
 for(const i of shuf(p.T.map((_,i)=>i),R))if(G.length<WANT[si]*1.6)add(i);
 // Where even all the numbers are not enough for the level, another stroke is given at the place where it goes no further
 for(let k=0;;k++){const z=solve(p,lv,start(p,G),null,most);if(!z)return null;if(z.ok)break;const o=shuf(z.D.map((d,i)=>pc[d]>1&&free(i)&&!G.includes(i)?i:-1).filter(i=>i>=0),R);if(k>nT/6||!o.length)return null;G.push(o.find(i=>!G.some(j=>near2(i,j)))??o[0])}
 // Numbers go, first those around the given strokes
 const nr=new Set(G.flatMap(i=>p.T[i].P)),vs=shuf([...p.N.keys()].filter(v=>!S.has(v)),R).sort((a,b)=>nr.has(b)-nr.has(a));
 let far=0;for(const v of vs){const q=p.N.get(v);p.N.delete(v);let ok=G.every(touch);if(ok){const z=solve(p,Math.min(lv,1),start(p,G));if(!z)return null;ok=z.ok;if(!ok&&lv>1&&far<MOST[si]){const y=look(G);if(y){ok=true;far=y.st.look}}}if(!ok)p.N.set(v,q)}
 // A stroke that is not needed goes. If the level then gets stuck, numbers come back where it does
 for(let i=0,ok=0;ok<G.length;){i=i%G.length;if(other(p,G,G[i])===true){ok++;i++;continue}G.splice(i,1);ok=0;
  for(;;){const z=solve(p,lv,start(p,G),null,most);if(!z)return null;if(z.ok)break;const c=[...new Set(z.D.flatMap((d,i)=>pc[d]>1?p.T[i].P:[]))].filter(v=>!p.N.has(v)&&N0.has(v));if(!c.length)return null;const v=c[R()*c.length|0];p.N.set(v,N0.get(v))}}
 if(G.length<2+(si>1?1:0)||!G.every(touch))return null;
 // Easier levels get numbers back as long as every given stroke stays needed
 const goal=[.6,.45,0][lv]*p.V.length;let miss=0;for(const v of shuf([...N0.keys()].filter(v=>!p.N.has(v)),R)){if(p.N.size>=goal||miss>12)break;p.N.set(v,N0.get(v));const D=nr.has(v)||si<2;if((D?G:G.slice().sort((a,b)=>Math.hypot(p.T[a].x-p.V[v].x,p.T[a].y-p.V[v].y)-Math.hypot(p.T[b].x-p.V[v].x,p.T[b].y-p.V[v].y)).slice(0,99)).some(i=>other(p,G,i)!==true)){p.N.delete(v);miss++}}
 const z=look(G);if(!z||lv&&z.st[lv<2?"ring":"look"]<NEED[si][lv-1])return z?{p,G,st:z.st,weak:1}:null;return{p,G,st:z.st}}
// si: 0 klein to 3 mega. The same seed always gives the same puzzle (daily puzzle), so nothing here asks the clock
const DIM=[[5,5],[7,7],[8,10],[10,13]],DIMR=[[3,3],[4,5],[5,7],[6,9]];
function gen(m,si,lv,seed){lv=typeof lv==="number"?lv:["leicht","mittel","schwer"].indexOf(lv);const R=rng(seed),[w,h]=(m==="rauten"?DIMR:DIM)[si];let weak=null;
 for(let k=0;k<400;k++){const a=attempt(m,w,h,lv,si,R);if(!a)continue;if(a.weak){weak=weak||a;if(k<25)continue}const q=a.weak?weak:a,p=q.p;
  return{mode:m,w,h,lv,sol:p.sol,giv:p.sol.map((x,i)=>q.G.includes(i)?x:null),N:[...p.N].map(([v,z])=>[v,z.n,z.k,z.c]),col:p.col,grp:p.grp,sy:p.sy&&[...p.sy],st:q.st}}
 return null}
// Board of a stored puzzle, with everything the solver and the drawing need
const FR={};let last,lastP;
function open(p){if(p===last)return lastP;const k=p.mode+p.w+"x"+p.h,b=FR[k]||(FR[k]=board(p.mode,p.w,p.h)),q=Object.assign({},b,{sol:p.sol,N:new Map(p.N.map(([v,n,k,c])=>[v,{n,k,c:c==null?undefined:c}])),col:p.col,grp:p.grp,sy:p.sy&&new Map(p.sy)});last=p;lastP=q;return q}
// Next stroke that follows from v (option per tile or null): [tile, why: num, ring, look]
function next(p,v){const q=open(p),D=full(q);v.forEach((x,i)=>{if(x!=null)D[i]=1<<x});for(const l of[0,1,2]){const o=[];if(!solve(q,l,D.slice(),o))return null;const e=o.find(([i])=>v[i]==null);if(e)return e}return null}
return{gen,open,next,board,fill,rng,deg,find,start,other,solve,prep,prop,full,pc,MODES}
};const SL=SLF();
if(typeof module!=="undefined")module.exports=SL;
