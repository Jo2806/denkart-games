// Kabelsalat (Karamari): puzzle generator and rules, without any drawing.
// Rings stand on places and are joined by cables. Solved: no cable crosses another, none runs behind a ring that is not its own, and none behind a cabinet.
// Puzzle p: size [w,h], P: places [x,y] in units of a cell, H: height of the board, E: cables [ring, ring], sol and start: place of every ring,
// block: places with a cabinet, fix: rings screwed down, col: colour of every cable (Zwei Farben), max: longest cable (Kurze Kabel), allow: crossings that stay (Eine Kreuzung),
// moves: number of moves (Wenige Züge), free: no places, a position is a point [x,y] (Freihand), turn: squares of four places turn (Drehscheibe), path: the turns that mixed it
const KS=(()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// Share of places taken and cables per ring. Schwer was .75 and 1.4, far too hard (Jo, 2026-12-30)
const LV={leicht:{n:.5,m:1.1},mittel:{n:.62,m:1.25},schwer:{n:.66,m:1.3}};
const zi=N=>N<=16?0:N<=25?1:N<=42?2:3,li=l=>l==="leicht"?0:l==="mittel"?1:2;
const ROW=[1.2,1.27,1.17,1.12]; // rows are further apart than columns, so the board fills a phone
const NEAR=.3,TOUCH=.24,CAB=.27; // a solution keeps NEAR between a cable and a foreign ring, in play only touching counts; CAB: half the width of a cabinet
const cross=(a,b,c,d)=>{const f=(p,q,s)=>(q[0]-p[0])*(s[1]-p[1])-(q[1]-p[1])*(s[0]-p[0]);return f(a,b,c)*f(a,b,d)<0&&f(c,d,a)*f(c,d,b)<0};
const dist=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],l=x*x+y*y,u=l?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/l)):0;return Math.hypot(p[0]-a[0]-u*x,p[1]-a[1]-u*y)};
// Do two cables cross in sight? Where one ends in a ring that the other one runs over, only the ring counts, and only the cable that runs over it is in trouble
const hit=(a,b,c,d)=>{if(!cross(a,b,c,d))return false;const x=b[0]-a[0],y=b[1]-a[1],u=d[0]-c[0],v=d[1]-c[1],t=((c[0]-a[0])*v-(c[1]-a[1])*u)/(x*v-y*u),p=a[0]+t*x,q=a[1]+t*y;return[a,b,c,d].every(e=>Math.hypot(e[0]-p,e[1]-q)>=TOUCH)};
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// Does the line run through the cabinet at q?
const inCab=(q,a,b)=>{let t0=0,t1=1;for(const i of[0,1]){const d=b[i]-a[i],l=q[i]-CAB-a[i],h=q[i]+CAB-a[i];if(Math.abs(d)<1e-9){if(l>0||h<0)return false}else{const u=l/d,v=h/d;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v))}}return t0<=t1};
const at=(p,s)=>p.free?s:p.P[s];
// State of a position. X: points of the rings. bad: how often each cable is in trouble, cr: all troubles, pts: pairs that cross, long: cables that are too long
function check(p,X){const E=p.E,bad=E.map(()=>0),pts=[],over=[],long=new Set();let cr=0;
  for(let i=0;i<E.length;i++){const[a,b]=E[i],A=X[a],B=X[b];
    for(let j=0;j<i;j++){if(p.col&&p.col[i]!==p.col[j])continue;const[c,d]=E[j];if(a===c||a===d||b===c||b===d)continue;if(hit(A,B,X[c],X[d])){bad[i]++;bad[j]++;cr++;pts.push([i,j])}}
    for(let v=0;v<X.length;v++)if(v!==a&&v!==b&&dist(X[v],A,B)<TOUCH){bad[i]++;cr++;over.push([i,v])}
    if(p.block)for(const q of p.block)if(inCab(p.P[q],A,B)){bad[i]++;cr++}
    if(p.max&&len(A,B)>p.max){bad[i]++;cr++;long.add(i)}}
  // The one crossing that may stay
  const ok=cr===0||!!p.allow&&cr===pts.length&&cr<=p.allow;if(ok&&cr)bad.fill(0);
  // over: [cable, ring it runs over]
  return{bad,cr,pts,over,long,ok,free:bad.filter(v=>!v).length}}
const pos=(p,st)=>st.map(s=>at(p,s));
// Moves the ring v to place q; a ring that stands there takes the old place
function move(st,v,q){const s=st.slice(),u=s.indexOf(q);if(u>=0)s[u]=s[v];s[v]=q;return s}
// Turns the four places right below place q (upper left corner), k: 1 clockwise, -1 back
const square=(p,q)=>{const w=p.size[0];return[q,q+1,q+w+1,q+w]};
function turn(p,st,q,k){const o=square(p,q);return st.map(s=>{const i=o.indexOf(s);return i<0?s:o[(i+k+4)%4]})}
// The way back to the solution: turns that cancel each other fall out, three the same way are one the other way
function addTurn(path,q,k){const a=path.slice(),l=a[a.length-1];if(l&&l[0]===q&&l[1]===-k)a.pop();else a.push([q,k]);const n=a.length;
  if(n>2&&[1,2,3].every(i=>a[n-i][0]===q&&a[n-i][1]===k))a.splice(n-3,3,[q,-k]);return a}
// ---- Board and cables ----
function places(w,h,R,calm){const sy=ROW[zi(w*h)]*(w*h<=9?.84:1),j=calm?.2:.44;for(;;){const P=[];for(let r=0;r<h;r++)for(let c=0;c<w;c++)P.push([+(c+(R()-.5)*j+(calm?0:r%2?.12:-.12)).toFixed(3),+((r+(R()-.5)*j)*sy).toFixed(3)]);
  if(P.every((p,i)=>P.every((q,k)=>k>=i||len(p,q)>=.72)))return{P,H:(h-1)*sy}}}
// Cables between the rings in X, first a tree, then up to m; short ones first. taken: cables already there (second colour)
function cables(X,m,R,o){const n=X.length,c=[],E=[],deg=Array(n).fill(0),uf=[...Array(n).keys()],F=x=>uf[x]===x?x:uf[x]=F(uf[x]);
  for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){const l=len(X[a],X[b]);if(l<(o.far||3.2)&&!X.some((q,i)=>i!==a&&i!==b&&dist(q,X[a],X[b])<NEAR)&&!o.cab.some(q=>inCab([q[0],q[1]],X[a],X[b])||dist(q,X[a],X[b])<CAB+.08)&&!(o.taken||[]).some(e=>e[0]===a&&e[1]===b))c.push([a,b,l+R()*1.1])}
  c.sort((x,y)=>x[2]-y[2]);const ok=e=>deg[e[0]]<5&&deg[e[1]]<5&&!E.some(g=>g[0]!==e[0]&&g[0]!==e[1]&&g[1]!==e[0]&&g[1]!==e[1]&&cross(X[e[0]],X[e[1]],X[g[0]],X[g[1]])),add=e=>{E.push([e[0],e[1]]);deg[e[0]]++;deg[e[1]]++;e[3]=1};
  if(!o.loose){for(const e of c)if(F(e[0])!==F(e[1])&&ok(e)){add(e);uf[F(e[0])]=F(e[1])}if(E.length!==n-1)return null}
  for(const e of c){if(E.length>=m)break;if(!e[3]&&ok(e))add(e)}
  return E.length>=m?E:null}
// ---- Can a net be drawn without a crossing? (Demoucron) Only for "Eine Kreuzung", which must really need its crossing ----
function planar(n,E){const nb=Array.from({length:n},()=>[]);E.forEach(([a,b])=>{nb[a].push(b);nb[b].push(a)});
  // Blocks: parts that hang together in more than one place
  const num=Array(n).fill(0),low=Array(n).fill(0),S=[],B=[];let t=0;
  const go=(v,u)=>{num[v]=low[v]=++t;for(const w of nb[v]){if(w===u)continue;if(!num[w]){S.push([v,w]);go(w,v);low[v]=Math.min(low[v],low[w]);if(low[w]>=num[v]){const b=[];for(;;){const e=S.pop();b.push(e);if(e[0]===v&&e[1]===w)break}B.push(b)}}else if(num[w]<num[v]){S.push([v,w]);low[v]=Math.min(low[v],num[w])}}};
  for(let v=0;v<n;v++)if(!num[v])go(v,-1);
  return B.every(blockOk)}
function blockOk(E){if(E.length<9)return true;const nb=new Map(),ad=(a,b)=>{if(!nb.has(a))nb.set(a,new Set());nb.get(a).add(b)};E.forEach(([a,b])=>{ad(a,b);ad(b,a)});if(E.length>3*nb.size-6)return false;
  const key=(a,b)=>a<b?a+"_"+b:b+"_"+a,path=(from,to,ban,first)=>{const pr=new Map([[from,null]]),q=[from];while(q.length){const v=q.shift();for(const w of nb.get(v)){if(pr.has(w)||v===from&&first&&!first(w)||ban(v,w))continue;pr.set(w,v);if(to(w)){const r=[w];let x=v;while(x!==null){r.push(x);x=pr.get(x)}return r.reverse()}q.push(w)}}return null};
  const[a0,b0]=E[0],cyc=path(a0,w=>w===b0,(v,w)=>key(v,w)===key(a0,b0)),inH=new Set(cyc),eH=new Set();cyc.forEach((v,i)=>eH.add(key(v,cyc[(i+1)%cyc.length])));let F=[cyc,cyc.slice()];
  while(eH.size<E.length){
    // Parts outside of what is drawn, with the places where they hang on
    const Q=[],seen=new Set();for(const[a,b]of E)if(!eH.has(key(a,b))&&inH.has(a)&&inH.has(b))Q.push({t:[a,b],i:new Set()});
    for(const v of nb.keys())if(!inH.has(v)&&!seen.has(v)){const i=new Set([v]),t=new Set(),q=[v];seen.add(v);while(q.length){const x=q.pop();for(const w of nb.get(x))if(inH.has(w))t.add(w);else if(!seen.has(w)){seen.add(w);i.add(w);q.push(w)}}Q.push({t:[...t],i})}
    let best=null;for(const f of Q){f.F=F.filter(c=>f.t.every(v=>c.includes(v)));if(!f.F.length)return false;if(!best||f.F.length<best.F.length)best=f}
    const f=best,u=f.t[0],r=f.i.size?path(u,w=>w!==u&&inH.has(w),(v,w)=>!f.i.has(v)&&v!==u||v===u&&!f.i.has(w)||w===u,w=>f.i.has(w)):[f.t[0],f.t[1]],e=r[r.length-1],c=f.F[0],i=c.indexOf(u),k=c.slice(i).concat(c.slice(0,i)),j=k.indexOf(e),mid=r.slice(1,-1);
    F=F.filter(x=>x!==c);F.push(k.slice(0,j+1).concat(mid.slice().reverse()),[u].concat(mid,k.slice(j)));
    r.forEach((v,x)=>{inH.add(v);if(x)eH.add(key(r[x-1],v))})}
  return true}
// ---- "Always the best next move": the measure for the levels and the first idea of a hint. Returns the moves, or null when it gets stuck or runs out of time (ms) ----
function greedy(p,st,ms,ban){const T=Date.now()+ms,E=p.E,N=p.P.length,P=p.P,C=new Map(),no=new Set(p.block||[]),lock=v=>ban&&ban.has(v);if(p.free||p.turn)return null;
  const X=(a,b,c,d)=>{if(a===c||a===d||b===c||b===d)return false;let i=a<b?a*N+b:b*N+a,j=c<d?c*N+d:d*N+c;if(i>j)[i,j]=[j,i];const k=i*N*N+j;let v=C.get(k);if(v===undefined)C.set(k,v=hit(P[a],P[b],P[c],P[d]));return v},
    near=new Map(),nr=(a,b)=>{const k=a<b?a*N+b:b*N+a;let v=near.get(k);if(!v){v=[];for(let q=0;q<N;q++)if(q!==a&&q!==b&&(no.has(q)?inCab(P[q],P[a],P[b]):dist(P[q],P[a],P[b])<TOUCH))v.push(q);near.set(k,v)}return v};
  st=st.slice();const occ=Array(N).fill(-1);st.forEach((q,v)=>occ[q]=v);let cr=check(p,pos(p,st)).cr;const out=[];
  const local=S=>{let c=0;const inc=E.map(e=>S.includes(e[0])||S.includes(e[1]));for(let i=0;i<E.length;i++){const a=st[E[i][0]],b=st[E[i][1]];if(!inc[i]){for(const q of nr(a,b))if(occ[q]>=0&&S.includes(occ[q]))c++;continue}
    for(let j=0;j<E.length;j++)if(j!==i&&(j<i||!inc[j])&&!(p.col&&p.col[i]!==p.col[j])&&X(a,b,st[E[j][0]],st[E[j][1]]))c++;for(const q of nr(a,b))if(occ[q]>=0||no.has(q))c++;if(p.max&&len(P[a],P[b])>p.max)c++}return c};
  while(cr>(p.allow||0)){let best=null,bd=0;for(let v=0;v<st.length;v++){if(Date.now()>T)return null;if(lock(v))continue;for(let q=0;q<N;q++){const u=occ[q],a=st[v];if(q===a||no.has(q)||u>=0&&(lock(u)||u<v))continue;
      const S=u>=0?[v,u]:[v],c0=local(S);st[v]=q;occ[q]=v;occ[a]=u;if(u>=0)st[u]=a;const d=local(S)-c0;st[v]=a;occ[a]=v;occ[q]=u;if(u>=0)st[u]=q;if(d<bd){bd=d;best=[v,q]}}}
    if(!best)return null;const[v,q]=best,u=occ[q],a=st[v];st[v]=q;occ[q]=v;occ[a]=u;if(u>=0)st[u]=a;cr+=bd;out.push(best)}
  return check(p,pos(p,st)).ok?out:null}
// Moves from st to the solution, as few as this solution needs: [ring, place]
function plan(p,st){const s=st.slice(),out=[];for(let g=0;g<s.length*2;g++){const w=[...s.keys()].filter(v=>s[v]!==p.sol[v]);if(!w.length)break;const v=w.find(v=>!s.includes(p.sol[v]))??w[0];out.push([v,p.sol[v]]);const u=s.indexOf(p.sol[v]);if(u>=0)s[u]=s[v];s[v]=p.sol[v]}return out}
// ---- Puzzle ----
const FIX=[2,4,5,7],CABS=[2,4,6,9],MOV=[[2,3,3],[3,4,5],[4,5,6],[5,7,8]],TRN=[[3,4,5],[4,6,7],[6,9,10],[8,12,14]];
function once(mode,size,lv,R){const[w,h]=size,N=w*h,z=zi(N),l=li(lv),L=LV[lv],tiny=N<=9,{P,H}=places(w,h,R,mode==="dreh"),p={mode,size:[w,h],P,H};
  const nb=mode==="schrank"?tiny?2:CABS[z]:0;let n=Math.min(Math.round(N*L.n),N-nb-1);if(tiny)n=6;let m=Math.round(n*(mode==="eine"?1.75:L.m));if(mode==="farben")m=Math.round(n*1.05);
  const pl=P.map((_,i)=>i);for(let i=N;i>1;){const j=R()*i--|0;[pl[i],pl[j]]=[pl[j],pl[i]]}
  p.sol=pl.slice(0,n);if(nb)p.block=pl.slice(n,n+nb);const X=pos(p,p.sol),cab=(p.block||[]).map(q=>P[q]);
  p.E=cables(X,m,R,{cab,far:tiny?2.4:3.2});if(!p.E)return null;
  if(mode==="farben"){const F=cables(X,Math.round(n*[.45,.6,.67][l]),R,{cab,taken:p.E,loose:1,far:tiny?2.4:2.9});if(!F||!p.E.some(e=>F.some(f=>cross(X[e[0]],X[e[1]],X[f[0]],X[f[1]])))||planar(n,p.E.concat(F))&&l&&!tiny)return null;p.col=p.E.map(()=>0).concat(F.map(()=>1));p.E=p.E.concat(F)}
  if(mode==="kurz")p.max=+(Math.max(...p.E.map(([a,b])=>len(X[a],X[b])))+.02).toFixed(3);
  if(mode==="eine"){p.allow=1;const c=[];for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)if(!p.E.some(e=>e[0]===a&&e[1]===b)&&len(X[a],X[b])<3.4){const q=Object.assign({},p,{E:p.E.concat([[a,b]])}),s=check(q,X);if(s.ok&&s.cr===1&&!X.some((r,i)=>i!==a&&i!==b&&dist(r,X[a],X[b])<NEAR)){
      // The crossing lies clearly between the rings
      const[g,k]=s.pts[0].map(i=>q.E[i].map(v=>X[v])),D=(g[1][0]-g[0][0])*(k[1][1]-k[0][1])-(g[1][1]-g[0][1])*(k[1][0]-k[0][0]),t=((k[0][0]-g[0][0])*(k[1][1]-k[0][1])-(k[0][1]-g[0][1])*(k[1][0]-k[0][0]))/D,x=[g[0][0]+t*(g[1][0]-g[0][0]),g[0][1]+t*(g[1][1]-g[0][1])];if(X.every(r=>len(r,x)>.36))c.push(q.E)}}
    while(c.length&&!p.x){const E=c.splice(R()*c.length|0,1)[0];if(!planar(n,E)){p.E=E;p.x=1}}if(!p.x)return null;delete p.x}
  if(mode==="fest")p.fix=[...Array(tiny?2:FIX[z]).keys()];
  if(mode==="frei")p.free=true;if(!check(Object.assign({},p,{free:false}),X).ok)return null;
  // Mixing
  let st=p.sol.slice();const no=new Set((p.block||[]).concat((p.fix||[]).map(v=>p.sol[v]))),spot=v=>{let q,t=0;do q=R()*N|0;while((no.has(q)||q===st[v])&&++t<99);return q},fx=new Set(p.fix||[]);
  if(mode==="dreh"){p.turn=true;p.path=[];const k=tiny?2:TRN[z][l];for(let g=0;p.path.length<k&&g<400;g++){const q=(R()*(h-1)|0)*w+(R()*(w-1)|0),d=R()<.5?1:-1;if(p.path.length&&p.path[p.path.length-1][0]===q)continue;const t=turn(p,st,q,d);if(t.filter((s,i)=>s!==st[i]).length<2)continue;st=t;p.path=addTurn(p.path,q,d)}}
  else if(mode==="zuege"){p.moves=tiny?2:MOV[z][l];const done=new Set();for(let k=0,g=0;k<p.moves&&g<600;g++){const v=R()*n|0;if(done.has(v))continue;const q=spot(v),u=st.indexOf(q);if(u>=0&&done.has(u))continue;
      // Every move of the mixing really tangles something
      const t=move(st,v,q);if(check(p,pos(p,t)).cr<=check(p,pos(p,st)).cr)continue;st=t;done.add(v);if(u>=0)done.add(u);k++}
    if(plan(p,st).length!==p.moves)return null}
  else for(let i=0;i<n*4;i++){const v=R()*n|0;if(!fx.has(v))st=move(st,v,spot(v))}
  p.start=p.free?st.map(q=>P[q].slice()):st;if(p.free)p.sol=p.sol.map(q=>P[q].slice());
  const s=check(p,pos(p,p.start));if(s.ok||s.free>p.E.length*(mode==="zuege"||mode==="dreh"?.85:.6))return null;return p}
// Leicht can be solved by always taking the best next move, Schwer can't (Klein and Mittel; the larger boards need more thought anyway)
function generate(mode,size,lv,seed,ms){const R=rng(seed),z=zi(size[0]*size[1]),T=Date.now()+(ms||900);let any=null;
  for(let k=0;k<900;k++){const p=once(mode,size,lv,R);if(!p){if(k%50===49&&Date.now()>T+4000)return any;continue}any=any||p;
    if(size[0]*size[1]<=9||z>1||p.free||p.turn||lv==="mittel"||mode==="zuege")return p;const g=!!greedy(p,p.start,1e9,new Set(p.fix||[]));if(g===(lv==="leicht"))return p;any=p;
    if(!ms||k>60){if(k>60)return p}}
  return any}
return{rng,check,pos,at,move,turn,square,addTurn,generate,planar,greedy,plan,len,dist,cross,TOUCH,CAB}})();
if(typeof module!=="undefined")module.exports=KS;
