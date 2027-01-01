// Schiebung: rules, mixing by real moves, ways, generator. Runs in a worker, so no texts here and nothing from the page.
// Puzzle: mode, W, H, s0 = tiles at the start, goal[cell] = tile (0 = gap), walls ["a-b"], dir {tile: "h"|"v"} (Schienen), row, col (Summen),
// w0 = a way from the start (Schienen, Große Kacheln), ord = order for the search with walls, n = pieces of the ring (Ring: a tile is a text of two directions, "o" is a tile without a line), pic (the page chooses it), low = at least so many moves, best = exactly so many (only where it is known), max = moves allowed (Wenige Züge)
// Große Kacheln: ps [{k, gx, gy, w, h}], a state is the cell of the upper left corner of every piece
// A move is the cell of the tile that goes into the gap; with large tiles it is piece * 4 + direction (right, down, left, up)
const ZUF=()=>{
const SZ={klein:[3,3],mittel:[4,4],gross:[5,5],mega:[6,6]},DX=[1,0,-1,0],DY=[0,1,0,-1];
const BIG={klein:{W:3,H:4,P:["AAB","AAC","DEF","G.."]},mittel:{W:4,H:5,P:["AABB","AACD","EEFG","HIJK","HL.."]},gross:{W:5,H:6,P:["AABBC","AADDC","EEFGH","JJIKL","PMNOQ","PRS.."]},mega:{W:6,H:7,P:["AABBCC","AABBDE","FGGHIJ","FKLHMN","OPQRST","XUVWYZ","X123.."]}};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const nbs=(W,H)=>Array.from({length:W*H},(_,c)=>[0,1,2,3].map(d=>{const x=c%W+DX[d],y=(c/W|0)+DY[d];return x<0||y<0||x>=W||y>=H?-1:y*W+x}));
const wk=(a,b)=>Math.min(a,b)+"-"+Math.max(a,b);
// neighbours without the ones behind a wall, kept per puzzle
const NC=new WeakMap();function nb(p){let N=NC.get(p);if(!N){N=nbs(p.W,p.H);if(p.walls)for(const k of p.walls){const[a,b]=k.split("-").map(Number);N[a]=N[a].map(x=>x===b?-1:x);N[b]=N[b].map(x=>x===a?-1:x)}NC.set(p,N)}return N}
const can=(p,t,d)=>!(p.dir&&p.dir[t])||(p.dir[t]==="h")===(d%2===0);
// ---- moves ----
const grid=(p,s)=>{const g=Array(p.W*p.H).fill(-1);p.ps.forEach((q,i)=>{for(let y=0;y<q.h;y++)for(let x=0;x<q.w;x++)g[s[i]+y*p.W+x]=i});return g};
function moves(p,s){const r=[];if(!p.ps){const g=s.indexOf(0),N=nb(p);for(let d=0;d<4;d++){const c=N[g][d];if(c>=0&&can(p,s[c],d))r.push(c)}return r}
  const g=grid(p,s);p.ps.forEach((q,i)=>{const x=s[i]%p.W,y=s[i]/p.W|0;for(let d=0;d<4;d++){const X=x+DX[d],Y=y+DY[d];if(X<0||Y<0||X+q.w>p.W||Y+q.h>p.H)continue;let ok=1;for(let j=0;j<q.h&&ok;j++)for(let k=0;k<q.w;k++){const o=g[(Y+j)*p.W+X+k];if(o>=0&&o!==i){ok=0;break}}if(ok)r.push(i*4+d)}});return r}
const put=(p,s,m)=>{const r=s.slice();if(p.ps)r[m>>2]+=DX[m&3]+DY[m&3]*p.W;else{r[s.indexOf(0)]=s[m];r[m]=0}return r};
// one move, null if it is not possible
const step=(p,s,m)=>moves(p,s).includes(m)?put(p,s,m):null;
// the move that takes m back, seen from the state before m
const back=(p,s,m)=>p.ps?(m&~3)+((m&3)+2)%4:s.indexOf(0);
// all tiles between the tile in c and the gap slide along: the list of moves, [] if something is in the way
function run(p,s,c){const g=s.indexOf(0),W=p.W,N=nb(p);if(c===g)return[];const d=(c/W|0)===(g/W|0)?c>g?0:2:c%W===g%W?c>g?1:3:-1;if(d<0)return[];const r=[];let a=g;while(a!==c){const b=N[a][d];if(b<0||!can(p,s[b],d))return[];r.push(b);a=b}return r}
// ---- goals ----
// chains of lines: closed when one loop holds all pieces
function lines(p,s){const N=nb(p),has=(c,d)=>c>=0&&typeof s[c]==="string"&&s[c].includes(d),id={},C=[];for(let c=0;c<s.length;c++){if(typeof s[c]!=="string"||s[c]==="o"||id[c]!=null)continue;const w=[],st=[c];id[c]=C.length;while(st.length){const a=st.pop();w.push(a);for(const d of s[a]){const b=N[a][d];if(has(b,(+d+2)%4)&&id[b]==null){id[b]=C.length;st.push(b)}}}
  C.push({w,loop:w.every(a=>[...s[a]].every(d=>has(N[a][d],(+d+2)%4)))})}return{C,id,done:C.length===1&&C[0].loop}}
const rowS=(p,s,y)=>{let a=0;for(let x=0;x<p.W;x++)a+=s[y*p.W+x];return a},colS=(p,s,x)=>{let a=0;for(let y=0;y<p.H;y++)a+=s[y*p.W+x];return a};
function won(p,s){if(p.ps)return p.ps.every((q,i)=>s[i]===q.gy*p.W+q.gx);if(p.mode==="ring")return lines(p,s).done;if(p.mode==="summen")return p.row.every((v,y)=>rowS(p,s,y)===v)&&p.col.every((v,x)=>colS(p,s,x)===v);return s.every((t,c)=>t===p.goal[c])}
// [what is right, of how many]: tiles at their place, sums that fit, or the longest line
function score(p,s){if(p.ps)return[p.ps.filter((q,i)=>s[i]===q.gy*p.W+q.gx).length,p.ps.length];if(p.mode==="ring"){const L=lines(p,s);return[L.done?p.n:Math.min(p.n,Math.max(0,...L.C.map(c=>c.w.length))),p.n]}
  if(p.mode==="summen")return[p.row.filter((v,y)=>rowS(p,s,y)===v).length+p.col.filter((v,x)=>colS(p,s,x)===v).length,p.W+p.H];return[s.filter((t,c)=>t&&t===p.goal[c]).length,s.length-1]}
// ---- ways ----
// how far from every cell to the cell g over the moves a tile may make
function field(p,g,t){const N=nb(p),D=Array(p.W*p.H).fill(99);D[g]=0;let q=[g];while(q.length){const n=[];for(const c of q)for(let d=0;d<4;d++){const b=N[c][d];if(b>=0&&D[b]===99&&can(p,t,d)){D[b]=D[c]+1;n.push(b)}}q=n}return D}
// Equal tiles can change places: gives every tile of s a number of its own and its place at the goal, so that the order can be reached
function plan(p,s){const n=s.length,lab=Array(n).fill(0),G=[-1],F=[null];if(p.ps)return null;const place={};p.goal.forEach((t,c)=>{if(t)(place[t]=place[t]||[]).push(c)});const own={};s.forEach((t,c)=>{if(t)(own[t]=own[t]||[]).push(c)});let dup=null;
  for(const t in place){const A=own[t].slice(),B=place[t].slice();if(A.length>1)dup=null;const pr=[];for(const a of A)for(const b of B)pr.push([Math.abs(a%p.W-b%p.W)+Math.abs((a/p.W|0)-(b/p.W|0)),a,b]);pr.sort((x,y)=>x[0]-y[0]);const ua=new Set(),ub=new Set(),ids=[];
    for(const[,a,b]of pr){if(ua.has(a)||ub.has(b))continue;ua.add(a);ub.add(b);lab[a]=G.length;ids.push(G.length);G.push(b);F.push(field(p,b,s[a]))}if(ids.length>1)dup=plan.d=ids;}
  const dd=[];for(const t in own)if(own[t].length>1){dd.push(...own[t].slice(0,2));break}
  // parity: a free board without walls and rails reaches only half of all orders
  if(dd.length){const tgt=lab.map((l,c)=>l?G[l]:p.goal.indexOf(0)),seen=Array(n).fill(0);let odd=0;for(let i=0;i<n;i++)if(!seen[i]){let k=i,l=0;while(!seen[k]){seen[k]=1;k=tgt[k];l++}odd^=(l+1)&1}
    const g=s.indexOf(0),h=p.goal.indexOf(0),md=Math.abs(g%p.W-h%p.W)+Math.abs((g/p.W|0)-(h/p.W|0));if((odd^md)&1){const[a,b]=dd,x=lab[a];lab[a]=lab[b];lab[b]=x}}
  return{lab,G,F}}
// pairs that block each other in the row or column they belong to cost two more moves each
function jam(W,H,lab,G){let m=0;const line=L=>{let k=0;const q=L.slice();for(;;){let mx=0,at=-1;for(let i=0;i<q.length;i++){let f=0;for(let j=0;j<q.length;j++)if(i!==j&&(i<j)!==(q[i]<q[j]))f++;if(f>mx){mx=f;at=i}}if(!mx)return k;q.splice(at,1);k+=2}};
  for(let y=0;y<H;y++){const L=[];for(let x=0;x<W;x++){const t=lab[y*W+x];if(t&&(G[t]/W|0)===y)L.push(G[t])}if(L.length>1)m+=line(L)}
  for(let x=0;x<W;x++){const L=[];for(let y=0;y<H;y++){const t=lab[y*W+x];if(t&&G[t]%W===x)L.push(G[t])}if(L.length>1)m+=line(L)}return m}
// at least so many moves to this goal
function bound(p,s){if(p.ps)return p.ps.reduce((a,q,i)=>a+Math.abs(s[i]%p.W-q.gx)+Math.abs((s[i]/p.W|0)-q.gy),0);const{lab,G,F}=plan(p,s);let m=0;lab.forEach((t,c)=>{if(t)m+=F[t][c]});return m+jam(p.W,p.H,lab,G)}
// Beam search: keeps the most promising states of every step. Returns the list of moves or null
// W8: 0 all tiles count the same, otherwise the ones far from the gap (or the large pieces) come first
function beam(p,s,width,deep,W8=0,only=null){const big=!!p.ps,pl=big?null:plan(p,s),W=p.W,H=p.H,n=W*H,N=nb(p),R=rng(7);
  const q=big?null:Object.assign({},p,{goal:null}),F=big?p.ps.map(q=>Array.from({length:n},(_,c)=>(Math.abs(c%W-q.gx)+Math.abs((c/W|0)-q.gy)))):pl.F,Z=Array.from({length:n},()=>Array.from({length:(big?p.ps.length:pl.G.length)+1},()=>Math.floor(R()*2**46)));
  const real=big?null:pl.lab.reduce((a,t,c)=>(a[t]=s[c],a),[]),h0=L=>{let m=0;if(big)L.forEach((c,i)=>{if(!only||only[i])m+=F[i][c]});else L.forEach((t,c)=>{if(t)m+=F[t][c]});return m};
  const a0=big?s.slice():pl.lab.slice();let L=[{a:a0,h:h0(a0),k:0,m:-1,l:-1,pr:null,g:big?0:a0.indexOf(0)}];const seen=new Set();if(!L[0].h&&won(p,s))return[];
  const gp=big?n-1:p.goal.indexOf(0),wgt=big?p.ps.map(q=>W8?(q.w*q.h>1?q.w*q.h*(1+W8*2):1)+W8*.25*(p.H-1-q.gy):q.w*q.h):W8?pl.G.map(g=>g<0?0:1+W8*(Math.abs(g%W-gp%W)+Math.abs((g/W|0)-(gp/W|0)))/4):null;
  const val=a=>{let v=0;for(let c=0;c<n;c++){const t=a[c];if(t)v+=F[t][c]*wgt[t]}return v};
  for(let d=0;d<deep&&L.length;d++){const X=[];
    for(const e of L){
      if(big){for(const m of moves(p,e.a)){const i=m>>2;if(m===e.l)continue;const c=e.a[i],b=c+DX[m&3]+DY[m&3]*W,a=e.a.slice();a[i]=b;let k=0;a.forEach((c,i)=>k+=Z[c][only&&!only[i]?p.ps.length:i]);if(seen.has(k))continue;seen.add(k);const h=only&&!only[i]?e.h:e.h+F[i][b]-F[i][c];let v=0;a.forEach((c,i)=>{if(!only||only[i])v+=F[i][c]*wgt[i]});const y={a,h,k,m,l:i*4+(m+2)%4,pr:e,v:v+R()*.9};if(!h)return trace(y);X.push(y)}continue}
      for(let d=0;d<4;d++){const c=N[e.g][d];if(c<0||c===e.l)continue;const t=e.a[c];if(!can(p,real[t],d))continue;const k=e.k+Z[e.g][t]-Z[c][t];if(seen.has(k))continue;seen.add(k);const h=e.h+F[t][e.g]-F[t][c],a=e.a.slice();a[e.g]=t;a[c]=0;const y={a,h,k,m:c,l:e.g,pr:e,g:c,v:0};if(!h)return trace(y);y.v=(W8?val(a):h)+jam(W,H,a,pl.G)+R()*.9;X.push(y)}}
    if(X.length>width){X.sort((a,b)=>a.v-b.v);X.length=width}L=X}
  return null;
  function trace(y){const r=[];for(;y.pr;y=y.pr)r.unshift(y.m);return r}}
// Piece by piece, for boards with walls: brings one or two tiles to their place by a full search, then leaves that part alone. The rest must stay a block with two ways to every cell
// The order is made together with the walls (p.ord): the board grows from the corner of the gap by single cells or pairs that hang on at two places. Walls stand only where this does not need the way
function grow(p,n,R){const{W,H}=p,N=nbs(W,H),t=W*H,S=new Set(),need=new Set(),O=[],m=t-W-2;for(let y=0;y<3;y++)for(let x=0;x<3;x++)S.add(t-1-x-y*W);
  const two=shuf([m-1,m+1,m-W,m+W],R).slice(0,2);for(const c of S)for(const d of N[c])if(S.has(d)&&(c!==m&&d!==m||two.includes(c)||two.includes(d)))need.add(wk(c,d));
  while(S.size<t){const A=[],B=[];for(let c=0;c<t;c++){if(S.has(c))continue;const u=N[c].filter(d=>S.has(d));if(u.length>1)B.push([[c],[[c,u[0]],[c,u[1]]]]);if(u.length)for(const d of N[c])if(d>c&&!S.has(d)){const v=N[d].filter(x=>S.has(x));if(v.length)A.push([[c,d],[[c,d],[c,u[R()*u.length|0]],[d,v[R()*v.length|0]]]])}}
    const L=A.length?A:B,[q,e]=L[R()*L.length|0];q.forEach(c=>S.add(c));e.forEach(([a,b])=>need.add(wk(a,b)));O.unshift(q)}
  const E=[];N.forEach((x,c)=>x.slice(0,2).forEach(d=>d>=0&&!need.has(wk(c,d))&&E.push(wk(c,d))));if(E.length<n)return false;p.walls=shuf(E,R).slice(0,n);p.ord=O;return true}
function staged(p,s){if(!p.ord)return null;const pl=plan(p,s),N=nb(p),n=s.length,a=pl.lab.slice(),G=pl.G,R=new Set([...Array(n).keys()]),out=[],at={};G.forEach((c,t)=>{if(t)at[c]=t});
  // ts: tiles that must arrive, all others count as equal
  const bring=ts=>{const st=[a.indexOf(0),...ts.map(t=>a.indexOf(t))],go=ts.map(t=>G[t]),K=v=>v.reduce((x,y)=>x*n+y,0),D=new Set([K(st)]),goal=v=>go.every((c,i)=>v[i+1]===c);if(goal(st))return true;let L=[{v:st,pr:null}];
    while(L.length){const X=[];for(const e of L)for(const c of N[e.v[0]]){if(c<0||!R.has(c))continue;const v=e.v.slice();for(let i=1;i<v.length;i++)if(v[i]===c)v[i]=e.v[0];v[0]=c;const k=K(v);if(D.has(k))continue;D.add(k);const y={v,pr:e};if(goal(v)){const w=[];for(let z=y;z.pr;z=z.pr)w.unshift(z.v[0]);for(const c of w){const g=a.indexOf(0);a[g]=a[c];a[c]=0;out.push(c)}return true}X.push(y)}L=X}return false};
  for(const hit of p.ord){if(!bring(hit.map(c=>at[c])))return null;hit.forEach(c=>R.delete(c))}
  const k0=a=>[...R].map(c=>a[c]).join(),D=new Set([k0(a)]),done=a=>{for(const c of R)if(a[c]&&G[a[c]]!==c)return false;return true};if(done(a))return trim(p,s,out);let L=[{a:a.slice(),g:a.indexOf(0),pr:null}];
  while(L.length){const X=[];for(const e of L)for(const c of N[e.g]){if(c<0||!R.has(c))continue;const b=e.a.slice();b[e.g]=b[c];b[c]=0;const k=k0(b);if(D.has(k))continue;D.add(k);const y={a:b,g:c,pr:e};if(done(b)){const w=[];for(let z=y;z.pr;z=z.pr)w.unshift(z.g);return trim(p,s,out.concat(w))}X.push(y)}L=X}return null}
// Leaves out everything between two visits of the same state
function trim(p,s,w){const D=new Map([[s.join(),0]]),r=[];let q=s;const K=[s.join()];for(const m of w){q=put(p,q,m);const k=q.join(),at=D.get(k);if(at!=null){while(r.length>at){r.pop();D.delete(K.pop())}continue}r.push(m);K.push(k);D.set(k,r.length)}return r}
// Large tiles in two steps: first the large ones, where all small ones count as equal. Then those stay, and the small ones go to their places one after the other through the two gaps.
// The layouts in BIG are made so that this always works: the small cells form one block with two ways to every cell (Klein has a full search and does not need it)
function two(p,s,quick){const big=p.ps.map(q=>q.w*q.h>1),n=p.W*p.H,N=nb(p);let w=[];if(!p.ps.every((q,i)=>!big[i]||s[i]===p.goal[i])){for(const b of quick?[300]:[300,1000]){w=beam(p,s,b,n*9,0,big);if(w)break}
    // otherwise one large piece after the other, each time all before it have to be right again
    if(!w){w=[];let q=s;const L=p.ps.map((q,i)=>i).filter(i=>big[i]).sort((a,b)=>p.goal[a]-p.goal[b]);for(let k=1;k<=L.length;k++){const on=big.map((_,i)=>L.indexOf(i)>=0&&L.indexOf(i)<k);if(L.slice(0,k).every(i=>q[i]===p.goal[i]))continue;let v=null;for(const[b,e]of quick?[[400,0],[400,1]]:[[400,0],[400,1],[1500,1],[4000,.5]]){v=beam(p,q,b,n*5,e,on);if(v)break}if(!v)return null;w=w.concat(v);for(const m of v)q=put(p,q,m)}}
    for(const m of w)s=put(p,s,m)}
  const R0=new Set([...Array(n).keys()]);p.ps.forEach((q,i)=>{if(big[i])for(let y=0;y<q.h;y++)for(let x=0;x<q.w;x++)R0.delete(p.goal[i]+y*p.W+x)});const far=field(p,n-1,0),rn=rng(5);
  const conn=S=>{const q=[[...S][0]],T=new Set(q);while(q.length)for(const d of N[q.pop()])if(S.has(d)&&!T.has(d)){T.add(d);q.push(d)}return T.size===S.size};
  const solid=S=>{for(const x of S){const Q=new Set(S);Q.delete(x);if(!conn(Q))return false}return true};
  for(let T=0;T<40;T++){let a=Array(n).fill(-1),out=[];s.forEach((c,i)=>{if(!big[i])a[c]=i});const R=new Set(R0);
    // ts: pieces that must arrive, the others count as equal, the two gaps too
    const bring=ts=>{const gp=[...R].filter(c=>a[c]<0),st=[...gp,...ts.map(t=>a.indexOf(t))],K=v=>{let x=Math.min(v[0],v[1])*n+Math.max(v[0],v[1]);for(let i=2;i<v.length;i++)x=x*n+v[i];return x},goal=v=>ts.every((t,i)=>v[i+2]===p.goal[t]),D=new Set([K(st)]);if(goal(st))return true;let L=[{v:st,pr:null}];
      while(L.length){const X=[];for(const e of L)for(let g=0;g<2;g++)for(const c of N[e.v[g]]){if(c<0||!R.has(c)||c===e.v[1-g])continue;const v=e.v.slice();for(let i=2;i<v.length;i++)if(v[i]===c)v[i]=e.v[g];v[g]=c;const k=K(v);if(D.has(k))continue;D.add(k);const y={v,pr:e,c,g:e.v[g]};if(goal(v)){const w=[];for(let z=y;z.pr;z=z.pr)w.unshift(z);for(const z of w){const t=a[z.c];a[z.g]=t;a[z.c]=-1;const q=z.g-z.c;out.push(t*4+(q===1?0:q===-1?2:q>0?1:3))}return true}if(D.size>400000)return false;X.push(y)}L=X}return false};
    let bad=false;while(R.size>6&&!bad){const C=[...R].filter(c=>c<n-2).map(c=>[c,far[c]+rn()*(T?1+T*.2:.1)]).sort((x,y)=>y[1]-x[1]).map(x=>x[0]);let hit=-1;for(const f of[solid,conn]){for(const c of C){R.delete(c);const o=f(R);R.add(c);if(o){hit=c;break}}if(hit>=0)break}
      if(hit<0||!bring([p.goal.findIndex((g,i)=>!big[i]&&g===hit)]))bad=true;else R.delete(hit)}
    if(!bad&&bring([...R].filter(c=>c<n-2).map(c=>p.goal.findIndex((g,i)=>!big[i]&&g===c))))return trim(p,w.reduceRight((q,m)=>put(p,q,(m&~3)+((m&3)+2)%4),s),w.concat(out))}
  return null}
// Small boards: full search from a start until the goal, or from all goals over everything
const key=s=>{let k=0;for(const t of s)k=k*12+(typeof t==="string"?TY.indexOf(t):t);return k},TY=["","01","02","03","12","13","23","o"];
function flood(p,from){const D=new Map(),S=[];let L=from.map(s=>s.slice());L.forEach(s=>{D.set(key(s),0);S.push([s,0])});for(let d=1;L.length;d++){const X=[];for(const s of L)for(const m of moves(p,s)){const t=put(p,s,m),k=key(t);if(D.has(k))continue;D.set(k,d);S.push([t,d]);X.push(t)}L=X}return S}
function short(p,s){if(won(p,s))return[];const D=new Set([key(s)]);let L=[{s,m:-1,pr:null}];while(L.length){const X=[];for(const e of L)for(const m of moves(p,e.s)){const t=put(p,e.s,m),k=key(t);if(D.has(k))continue;D.add(k);const y={s:t,m,pr:e};if(won(p,t)){const r=[];for(let z=y;z.pr;z=z.pr)r.unshift(z.m);return r}X.push(y)}L=X}return null}
// Exact shortest way of at most max moves (deeper and deeper); false = gave up
function exact(p,s,max){const pl=plan(p,s),{G,F}=pl,a=pl.lab.slice(),N=nb(p),W=p.W,H=p.H,way=[];let nodes=0;if(won(p,s))return[];
  const f=(g,l,d,h,lim)=>{if(d+h+jam(W,H,a,G)>lim)return 0;if(!h)return 1;if(++nodes>1500000)return 2;for(let i=0;i<4;i++){const c=N[g][i];if(c<0||c===l)continue;const t=a[c];a[g]=t;a[c]=0;way.push(c);const r=f(c,g,d+1,h+F[t][g]-F[t][c],lim);a[c]=t;a[g]=0;if(r)return r;way.pop()}return 0};
  let h=0;a.forEach((t,c)=>{if(t)h+=F[t][c]});for(let lim=h+jam(W,H,a,G);lim<=max;lim+=2){const r=f(a.indexOf(0),-1,0,h,lim);if(r===1)return way.slice();if(r)return false}return null}
// ---- generator ----
function walls(p,n,R){const N=nbs(p.W,p.H),E=[];N.forEach((a,c)=>a.slice(0,2).forEach(d=>d>=0&&E.push([c,d])));p.walls=[];
  const conn=x=>{const s0=x===0?1:0,S=new Set([s0]),st=[s0];while(st.length){const c=st.pop();for(const d of N[c])if(d>=0&&d!==x&&!S.has(d)&&!p.walls.includes(wk(c,d))){S.add(d);st.push(d)}}return S.size===p.W*p.H-(x>=0?1:0)};
  for(const[a,b]of shuf(E,R)){if(p.walls.length>=n)break;p.walls.push(wk(a,b));let ok=1;for(let x=-1;x<p.W*p.H&&ok;x++)ok=conn(x);if(!ok)p.walls.pop()}}
function loop(W,H,min,max,R){const N=nbs(W,H);for(let k=0;k<20000;k++){const s=R()*W*H|0,P=[s],S=new Set(P);let c=s;for(;;){const o=shuf(N[c].filter(d=>d>=0&&(!S.has(d)||d===s&&P.length>3)),R);if(!o.length)break;if(o.includes(s)&&P.length>=min)return P;c=o[0]===s?o[1]:o[0];if(c===undefined||P.length>=max)break;P.push(c);S.add(c)}}}
const RL={klein:[6,8],mittel:[10,12],gross:[16,20],mega:[24,30]},NW={klein:1,mittel:3,gross:5,mega:7},NR={klein:2,mittel:5,gross:8,mega:12},ZN={klein:[8,12,16],mittel:[10,14,20],gross:[12,17,24],mega:[14,20,28]};
function base(mode,sz,R){if(mode==="gross"){const{W,H,P}=BIG[sz],M={};P.forEach((r,y)=>[...r].forEach((k,x)=>{if(k===".")return;const q=M[k]||(M[k]={k,gx:x,gy:y,w:1,h:1});q.w=Math.max(q.w,x-q.gx+1);q.h=Math.max(q.h,y-q.gy+1)}));const ps=Object.values(M);return{mode,W,H,ps,goal:ps.map(q=>q.gy*W+q.gx)}}
  const[W,H]=SZ[sz],n=W*H,p={mode,W,H,goal:[...Array(n-1).keys()].map(i=>i+1).concat(0)};
  if(mode==="ring"){const N=nbs(W,H),P=loop(W,H,...RL[sz],R),t=Array(n).fill("");P.forEach((c,i)=>{t[c]=[N[c].indexOf(P[(i+1)%P.length]),N[c].indexOf(P[(i+P.length-1)%P.length])].sort().join("")});const em=t.map((x,c)=>x?-1:c).filter(c=>c>=0),g=em[R()*em.length|0];p.goal=t.map((x,c)=>c===g?0:x||"o");p.n=P.length}
  if(mode==="summen"){p.goal=Array.from({length:n-1},()=>1+(R()*9|0)).concat(0);p.row=Array.from({length:H},(_,y)=>rowS(p,p.goal,y));p.col=Array.from({length:W},(_,x)=>colS(p,p.goal,x))}
  if(mode==="mauern"){if(sz==="klein")walls(p,NW[sz],R);else if(!grow(p,NW[sz],R))return null}
  if(mode==="schienen"){p.dir={};shuf(p.goal.filter(t=>t),R).slice(0,NR[sz]).forEach((t,i)=>p.dir[t]=i%2?"h":"v")}
  return p}
// n real moves from s, never straight back
function walk(p,s,n,R,stop){let l=-1;for(let i=0;i<n;i++){let m=moves(p,s);if(!m.length)break;const f=m.filter(x=>x!==l);if(f.length)m=f;if(p.ps){const g=m.filter(x=>p.ps[x>>2].w*p.ps[x>>2].h>1);if(g.length&&R()<.5)m=g}const c=m[R()*m.length|0];l=back(p,s,c);s=put(p,s,c);if(stop&&stop(s))return s}return s}
// share of the farthest (small boards) or of the usual distance (larger ones) for the three levels
const QB=[[.24,.4],[.45,.62],[.74,1]],Q3=[[.32,.47],[.56,.71],[.77,1]],QN=[[.24,.4],[.52,.7],[.92,9]],LVN={leicht:0,mittel:1,schwer:2};
function gen(mode,sz,lv,seed){const l=LVN[lv],R=rng(seed);
  for(let T=0;T<40;T++){const p=base(mode,sz,R);if(!p)continue;
    if(mode==="zuege"){const n=ZN[sz][l];for(let i=0;i<300;i++){const s=walk(p,p.goal,n+(i%40?(i%3)*2:0),R);if(bound(p,s)>n)continue;const w=exact(p,s,n);if(w&&w.length===n){p.s0=s;p.low=p.best=p.max=n;return p}}continue}
    if(sz==="klein"){let A=flood(p,[p.goal]);if(A.length<4000)continue;
      if(mode==="ring"||mode==="summen"){const g=A.filter(e=>won(p,e[0])).map(e=>e[0]);if(g.length>40)continue;A=flood(p,g)}
      const M=A[A.length-1][1],C=A.filter(e=>e[1]>=Q3[l][0]*M&&e[1]<=Q3[l][1]*M);if(M<12||!C.length)continue;const e=C[R()*C.length|0];p.s0=e[0];p.low=p.best=e[1];return p}
    const full=p.W*p.H*60;let av=0;for(let i=0;i<8;i++)av+=bound(p,walk(p,p.goal,full,R))/8;
    // rails can jam the whole board
    if(p.dir){const c=Object.assign({},p,{dir:null});let a=0;for(let i=0;i<8;i++)a+=bound(c,walk(c,p.goal,full,R))/8;if(av<a*.45)continue}
    for(let i=0;i<60;i++){let s=p.goal;const Q=p.ps?QB:QN;if(l===2&&!p.ps)s=walk(p,s,full*2,R);else{const t=av*(Q[l][0]+(Q[l][1]-Q[l][0])*.8*R());s=walk(p,s,full*2,R,x=>bound(p,x)>=t)}
      const b=bound(p,s);if(b<av*Q[l][0]||b>av*Q[l][1]||won(p,s))continue;p.s0=s;if(mode!=="ring"&&mode!=="summen")p.low=b;if(p.dir||p.ps){p.w0=null;const w=way(p,s,1);if(!w)break;p.w0=w}return p}}
  return null}
// A way from the state s to the goal: shortest where that is known, otherwise a good one. null: none found
// quick: only the short searches, for the generator, which then rather takes another puzzle
function way(p,s,quick){if(won(p,s))return[];if(p.mode==="zuege"){const w=exact(p,s,p.max);if(w)return w}if(p.W===3)return short(p,s);const n=p.W*p.H;
  if(p.ps)return beam(p,s,150,n*6)||beam(p,s,300,n*6,1)||two(p,s,quick);
  if(p.walls)return beam(p,s,150,n*8)||beam(p,s,300,n*8,.5)||staged(p,s);
  // arrows: every tile of them has its line, so only the search helps; the way found when the puzzle was made is the last resort (the page goes back to the start for it)
  for(const[b,k]of quick?[[150,0],[300,.5]]:[[150,0],[300,.5],[300,1],[800,0],[2000,.5]]){const w=beam(p,s,b,n*16,k);if(w)return w}
  if(p.dir)return null;const q=Object.assign({},p);grow(q,0,rng(3));return staged(q,s)}
const after=(p,mv)=>{let s=p.s0;for(const g of mv)for(const m of g){s=step(p,s,m);if(!s)return null}return s};
// A way from where the player stands. Where the search finds none, back to the start and on from there (w0: the way found when the puzzle was made)
function find(p,mv){const s=after(p,mv),w=way(p,s);if(w||!p.w0)return w;const b=[];let q=p.s0;for(const g of mv)for(const m of g){b.unshift(back(p,q,m));q=put(p,q,m)}return trim(p,s,b.concat(p.w0))}
// Tipp and Prüfen: [moves of a way or -1, taps to take back, way]
const help=(p,mv)=>{if(p.mode==="zuege")return check(p,mv);const w=find(p,mv);return w&&[w.length,0,w]};
// Wenige Züge after the taps mv: [moves still needed or -1, taps to take back until it works out again, way]
function check(p,mv){const used=k=>mv.slice(0,k).reduce((a,g)=>a+g.length,0),fit=k=>{const r=p.max-used(k),w=exact(p,after(p,mv.slice(0,k)),r);return w&&w.length<=r?w:null};const w=fit(mv.length);if(w)return[w.length,0,w];let b=1;while(b<mv.length&&!fit(mv.length-b))b++;return[-1,b,null]}
return{SZ,BIG,DX,DY,rng,nb,moves,put,step,back,run,lines,rowS,colS,won,score,bound,beam,short,exact,way,walk,base,gen,after,check,help,grid}},ZU=ZUF();
if(typeof module!=="undefined")module.exports=ZU;
