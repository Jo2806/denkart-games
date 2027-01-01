// Ausparken (Kuruma): puzzle generator, solver and rules, without any drawing. Also runs in a worker: no $t() here.
// Vehicles drive only forwards and back, the golden car must leave through the exit. One slide of any length is one move.
// Puzzle p: mode, size, W, H, hex, v: vehicles {c: last cell (the rear), d: direction it faces, L: length, gold, one: only forwards, roll: scooter, any direction, pair: same number drives together, fuel: moves left, t: colour, k: kind},
//   pil: cells with a pillar, plate: [cell] of the switch that opens the barrier, par: fewest moves, sol: [[track, place], ...] one shortest way
// Track: one vehicle (or a pair) with its places. P: cells of every place, nx: next place per direction. The last place of a golden car is [] = it has left the board (ex: the cells it drives over), with a barrier it stays on it.
// A state is an array with the place of every track.
const AP=(()=>{
class Tab{constructor(cap){let n=1024;while(n<cap*2.2)n*=2;this.m=n-1;this.k=new Float64Array(n).fill(-1);this.v=new Int32Array(n)}
 slot(x){let h=(Math.imul(x%4294967296|0,0x9E3779B1)^Math.imul(x/4294967296|0,0x85EBCA6B))>>>0;h=(h^h>>>15)&this.m;while(this.k[h]!==x&&this.k[h]!==-1)h=h+1&this.m;return h}
 has(x){return this.k[this.slot(x)]===x}get(x){const h=this.slot(x);return this.k[h]===x?this.v[h]:undefined}set(x,v){const h=this.slot(x);this.k[h]=x;this.v[h]=v}}
const rng=s=>{s=(s*2654435761)>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}};
// mini: the small examples of the start screen, the list and the help
const SZ={mini:[4,4],klein:[5,6],mittel:[6,7],gross:[7,8],mega:[8,9]},HSZ={mini:3,klein:3,mittel:4,gross:5,mega:6};
// moves needed: [from,to] per size and level
const LV={klein:{leicht:[4,7],mittel:[8,12],schwer:[13,40]},mittel:{leicht:[6,10],mittel:[11,17],schwer:[18,60]},gross:{leicht:[8,12],mittel:[13,20],schwer:[21,80]},mega:{leicht:[9,14],mittel:[15,23],schwer:[24,90]}};
function geo(W,H,hex){const xy=[],at={};if(hex){const r=W-1;for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(Math.abs(x+y)<=r){at[x+","+y]=xy.length;xy.push([x,y])}}else for(let y=0;y<H;y++)for(let x=0;x<W;x++){at[x+","+y]=xy.length;xy.push([x,y])}
 const D=hex?[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]]:[[1,0],[0,1],[-1,0],[0,-1]],K=D.length;
 return{W,H,hex,xy,at,D,K,n:xy.length,nb:xy.map(([x,y])=>D.map(([a,b])=>at[(x+a)+","+(y+b)]??-1))}}
// the whole line through c along axis d, in direction d
function line(g,c,d){const o=(d+g.K/2)%g.K;while(g.nb[c][o]>=0)c=g.nb[c][o];const L=[c];while(g.nb[c][d]>=0)L.push(c=g.nb[c][d]);return L}
// v: {c first cell, d direction it faces, L, gold, one, roll, pair} -> placements
function track(g,p,v){const blk=new Set(p.pil||[]);
 if(v.roll){const P=g.xy.map((_,c)=>blk.has(c)?null:[c]),nx=g.xy.map((_,c)=>g.nb[c].map(m=>m>=0&&P[m]?m:-1));return{P,nx,s:v.c}}
 const ln=line(g,v.c,v.d),P=[],i0=ln.indexOf(v.c);let a=i0,b=i0;const ok=i=>i>=0&&i+v.L<=ln.length&&ln.slice(i,i+v.L).every(c=>!blk.has(c));if(!ok(i0))return null;while(ok(a-1))a--;while(ok(b+1))b++;
 for(let i=a;i<=b;i++)P.push(ln.slice(i,i+v.L));if(v.gold){if(b+v.L!==ln.length)return null;if(!p.plate){v.ex=P[P.length-1];P[P.length-1]=[]}}
 return{P,nx:P.map((_,i)=>[i+1<P.length?i+1:-1,v.one?-1:i-1]),back:P.map((_,i)=>[i+1<P.length?i+1:-1,i-1]),s:i0-a,a,ex:v.ex}}
// two coupled vehicles: one vehicle with both sets of cells
function couple(A,B,opp){const P=[],s=A.s;let lo=-Infinity,hi=Infinity;lo=Math.max(-A.s,opp?-(B.P.length-1-B.s):-B.s);hi=Math.min(A.P.length-1-A.s,opp?B.s:B.P.length-1-B.s);for(let k=lo;k<=hi;k++){const x=A.P[A.s+k],y=B.P[B.s+(opp?-k:k)];if(x.some(c=>y.includes(c)))return null;P.push(x.concat(y))}const nx=P.map((_,i)=>[i+1<P.length?i+1:-1,i-1]);return{P,nx,s:-lo}}
function tracks(g,p){const T=[],used=new Set();for(let i=0;i<p.v.length;i++){if(used.has(i))continue;const v=p.v[i],t=track(g,p,v);if(!t)return null;t.v=[i];if(v.pair!=null){const j=p.v.findIndex((w,k)=>k>i&&w.pair===v.pair);const u=track(g,p,p.v[j]);if(!u)return null;used.add(j);const c=couple(t,u);if(!c||c.P.length<2)return null;c.v=[i,j];c.off=[t.s-c.s,u.s-c.s];c.sub=[t,u];T.push(c)}else T.push(t)}return T}
// every state reachable when all may go both ways, then the distance to "all golden cars are out"
function explore(g,p,cap){const T=tracks(g,p);if(!T)return null;const n=T.length,ZR=rng(4711),Z=T.map(t=>t.P.map(()=>Math.floor(ZR()*2097152)*67108864+Math.floor(ZR()*67108864)));
 // a state = sum of random numbers (47 bits) per vehicle and place, so that large boards fit; places are kept in `pool`
 const S0=T.reduce((a,t,i)=>a+Z[i][t.s],0),id=new Tab(cap+6000),Q=[S0],occ=new Uint8Array(g.n),pos=new Int32Array(n),pool=new Uint8Array((cap+6000)*n);T.forEach((t,i)=>pool[i]=t.s);
 id.set(S0,0);const load=s=>{occ.fill(0);for(const c of p.pil||[])occ[c]=1;const b=id.get(s)*n;for(let i=0;i<n;i++){pos[i]=pool[b+i];for(const c of T[i].P[pos[i]])occ[c]++}};
 const each=(s,key,f)=>{load(s);for(let i=0;i<n;i++){const t=T[i],N=t[key]||t.nx,p0=pos[i];if(!t.P[p0].length&&t.ex.some(c=>occ[c]))continue;for(const c of t.P[p0])occ[c]--;for(let d=0;d<N[p0].length;d++){let q=N[p0][d];while(q>=0){let f2=1;for(const c of t.P[q].length?t.P[q]:t.ex)if(occ[c]){f2=0;break}if(!f2)break;f(s-Z[i][p0]+Z[i][q],i,q,d);q=N[q][d]}}for(const c of t.P[p0])occ[c]++}};
 const gold=T.map((t,i)=>t.v.some(k=>p.v[k].gold)?i:-1).filter(i=>i>=0),goal=s=>{load(s);if(!gold.every(i=>pos[i]===T[i].P.length-1))return 0;if(p.plate){for(const c of p.plate)if(!occ[c])return 0}return 1};
 // A solved board is not followed any further: the game is over there, and without the golden car there would be far more states
 for(let h=0;h<Q.length;h++){if(goal(Q[h]))continue;each(Q[h],"back",(s,i,q)=>{if(!id.has(s)&&Q.length<cap+5990){const b=Q.length*n;pool.set(pos,b);pool[b+i]=q;id.set(s,Q.length);Q.push(s)}});if(Q.length>cap)return 0}

 const dist=new Int16Array(Q.length).fill(-1);let fr=[];Q.forEach((s,i)=>{if(goal(s)){dist[i]=0;fr.push(i)}});if(!fr.length)return null;
 // one-way: walk the arrows backwards
 const one=T.some(t=>t.v.some(k=>p.v[k].one));const rev=(s,f)=>{if(!one)return each(s,"nx",f);each(s,"back",(q,i,pp,d)=>{if(T[i].nx[pp][d?0:1]>=0||!p.v[T[i].v[0]].one)f(q)})};
 let order=fr.slice();for(let h=0;h<order.length;h++){const i=order[h];rev(Q[i],q=>{const j=id.get(q);if(j!==undefined&&dist[j]<0){dist[j]=dist[i]+1;order.push(j)}})}
 return{T,Z,id,Q,dist,order,each,S0,far:order[order.length-1],load,pos}}
// state -> the vehicles at their new places
function place(g,p,X,s){X.load(s);const ps=[...X.pos],v=p.v.map(x=>({...x}));X.T.forEach((t,i)=>{const set=(k,tr,q)=>{if(v[k].roll){v[k].c=q;return}const P=tr.P[q];if(P.length)v[k].c=P[0];else{v[k].out=1}};if(t.sub)t.sub.forEach((u,j)=>set(t.v[j],u,ps[i]+t.off[j]));else set(t.v[0],t,ps[i])});return{...p,v}}
function solve(g,p,X,s){const path=[s];let d=X.dist[X.id.get(s)];while(d>0){let nx=null;X.each(s,"nx",q=>{if(nx==null&&X.dist[X.id.get(q)]===d-1)nx=q});path.push(s=nx);d--}return path}
const cellsOf=(g,v)=>{if(v.out)return[];const C=[v.c];for(let i=1;i<v.L;i++)C.push(g.nb[C[i-1]]?.[v.d]??-1);return C};
// Would a vehicle (cell c, direction d, length L) stand on the lane of the golden car q in the same axis, and not behind it? Then it could never get out of the way
const ahead=(g,q,d,c,L)=>{if(q.d%(g.K/2)!==d%(g.K/2))return false;const i=q.l.indexOf(c);return i>=0&&(q.d===d?i+L-1:i)>=q.s};
function raw(mode,size,R){const hex=mode==="hex",[W,H]=hex?[HSZ[size],0]:SZ[size],g=geo(W,H,hex),p={mode,W,H,hex,size,v:[],pil:[]},occ=new Set(),pick=n=>Math.floor(R()*n);
 const put=v=>{const C=[v.c];for(let i=1;i<v.L;i++)C.push(g.nb[C[i-1]]?.[v.d]??-1);if(C.some(c=>c==null||c<0||occ.has(c)))return 0;C.forEach(c=>occ.add(c));p.v.push(v);return 1};
 const gl=[];const gold=()=>{const d=pick(g.K),b=[];for(let c=0;c<g.n;c++)if(g.nb[c][(d+g.K/2)%g.K]<0)b.push(c);const c=b[pick(b.length)],L=line(g,c,d);if(L.length<4||gl.some(q=>q.d===d&&q.L===L[0]||L.some(x=>q.l.includes(x)&&mode!=="zwei")))return 0;if(!hex&&(d&1?g.xy[c][0]===0||g.xy[c][0]===W-1:g.xy[c][1]===0||g.xy[c][1]===H-1)&&R()<.8)return 0;const s0=pick(size==="mega"||size==="gross"?Math.max(2,L.length-4):2);if(!put({c:L[s0],d,L:2,gold:1+gl.length}))return 0;gl.push({d,L:L[0],l:L,s:s0});return 1};
 let t=0;const need=mode==="zwei"?2:1;while(gl.length<need&&t++<200)gold();
 if(mode==="pfeiler"){const k={klein:2,mittel:3,gross:4,mega:6}[size];for(let i=0;p.pil.length<k&&i<200;i++){const c=pick(g.n);if(!occ.has(c)&&!gl.some(q=>q.l.includes(c))&&!g.nb[c].some(m=>p.pil.includes(m))){occ.add(c);p.pil.push(c)}}}
 if(mode==="roller"){const k={klein:2,mittel:3,gross:3,mega:3}[size];for(let i=0;i<k;i++)put({c:pick(g.n),d:pick(4),L:1,roll:1})}
 if(mode==="schranke"){for(let i=0;!p.plate&&i<99;i++){const c=pick(g.n);if(!gl[0].l.includes(c))p.plate=[c]}}
 const dens=(hex?.66:{klein:.68,mittel:.69,gross:.74,mega:.84}[size])+R()*.1;
 if(mode==="paar"){const k=size==="klein"?1:2;let j=0;for(let i=0;j<k&&i<300;i++){const a=p.v.length,d=pick(4);if(!put({c:pick(g.n),d,L:2,pair:j}))continue;let ok=0;for(let q=0;q<60&&!ok;q++)ok=put({c:pick(g.n),d,L:2+(R()<.2),pair:j});if(ok)j++;else{cellsOf(g,p.v[a]).forEach(c=>occ.delete(c));p.v.pop()}}}
 for(let i=0;occ.size<dens*g.n&&i<600;i++){const r=R(),L=size==="klein"?(r<.25?3:2):size==="mittel"?(r<.3?3:2):(r<.1?4:r<.38?3:2),d=pick(g.K),c=pick(g.n);const v={c,d,L};
  // a car on the golden line in the same axis would block it for ever
  const ln=line(g,c,d);if(gl.some(q=>ahead(g,q,d,c,L)))continue;put(v)}
 if(mode==="einbahn"){p.v.forEach(v=>{if(!v.gold&&R()<.45)v.one=1})}
 const more=()=>{for(let i=0;i<60;i++){const L=R()<.3?3:2,d=pick(g.K),c=pick(g.n),ln=line(g,c,d);if(gl.some(q=>ahead(g,q,d,c,L)))continue;if(put({c,d,L}))return 1}return 0};return{g,p,more}}
// one vehicle away, another one in: small steps towards more moves
function mutate(g,p,R){const q={...p,v:p.v.slice()},N=q.v.map((v,i)=>v.gold||v.roll||v.pair!=null?-1:i).filter(i=>i>=0);if(N.length)q.v.splice(N[Math.floor(R()*N.length)],1);if(R()<.3&&N.length>3){const M=q.v.map((v,i)=>v.gold||v.roll||v.pair!=null?-1:i).filter(i=>i>=0);q.v.splice(M[Math.floor(R()*M.length)],1)}
 const occ=new Set([...(p.pil||[]),...q.v.flatMap(v=>cellsOf(g,v))]),G=q.v.filter(v=>v.gold).map(v=>{const l=line(g,v.c,v.d);return{d:v.d,l,s:l.indexOf(v.c)}});let k=0;const want=1+(R()<.5)+(R()<.3);
 for(let i=0;i<80&&k<want;i++){const d=Math.floor(R()*g.K),c=Math.floor(R()*g.n),L=p.size==="klein"?(R()<.25?3:2):R()<.3?3:2,v={c,d,L},C=cellsOf(g,v);if(C.some(x=>x==null||x<0||occ.has(x))||G.some(q=>ahead(g,q,d,c,L)))continue;if(p.mode==="einbahn"&&R()<.45)v.one=1;C.forEach(x=>occ.add(x));q.v.push(v);k++}return q}
// o.ms: give up after this time (never for the daily puzzle, it must be the same everywhere)
function generate(mode,size,lv,seed,o={}){const T0=o.ms&&Date.now(),go=()=>!o.ms||Date.now()-T0<o.ms;const R=rng(seed*7919+13),[lo,hi]=o.range||(mode==='hex'&&size==='klein'?{leicht:[3,5],mittel:[6,8],schwer:[9,40]}[lv]:LV[size][lv]),big2=mode==="zwei"&&(size==="gross"||size==="mega"),cap=o.cap||{klein:2e4,mittel:2e4,gross:big2?3e4:15e3,mega:big2?6e4:15e3}[size];let t=0;
 for(;t<(o.tries||1e5);t++){if(!go())return null;const{g,p:p0,more}=raw(mode==="tank"||big2?"classic":mode,size,R),goal=lo+Math.floor(R()*Math.min(3,hi-lo));let p=p0;if(mode==="zwei"&&!big2&&p.v.filter(v=>v.gold).length<2)continue;let X=explore(g,p,cap);for(let k=0;X===0&&k<8&&more();k++)X=explore(g,p,cap);if(!X)continue;
  // Large boards with two exits: one of the other cars of a board that works becomes the second golden one
  if(big2){const C=[];p.v.forEach((v,i)=>{if(v.gold||v.L!==2)return;for(const d of[v.d,(v.d+g.K/2)%g.K]){const c=d===v.d?v.c:cellsOf(g,v)[1],l=line(g,c,d),s=l.indexOf(c);if(l.length-s>3&&!p.v.some((w,j)=>j!==i&&ahead(g,{d,l,s},w.d,w.c,w.L)))C.push({...p,mode,v:p.v.map((w,j)=>j===i?{c,d,L:2,gold:2}:w)})}});X=null;for(let k=0;k<8&&C.length&&go();k++){const q=C.splice(Math.floor(R()*C.length),1)[0],Y=explore(g,q,cap);if(Y&&(!X||Y.dist[Y.far]>X.dist[X.far])){X=Y;p=q}}if(!X)continue}
  let mx=X.dist[X.far];if(mx<3)continue;
  for(let k=0;k<150&&mx<goal&&go();k++,t++){const q=mutate(g,p,R),Y=explore(g,q,cap);if(!Y)continue;const m=Y.dist[Y.far];if(m>=mx){if(m>mx)k=0;mx=m;p=q;X=Y}}if(mx<lo)continue;
  const c=X.order.filter(i=>X.dist[i]>=lo&&X.dist[i]<=hi&&X.dist[i]>=Math.min(hi,mx)-2);const s=X.Q[c[Math.floor(R()*c.length)]];if(s==null)continue;const q=place(g,p,X,s);if(q.v.some(v=>v.out))continue;q.mode=mode;q.lv=lv;q.par=X.dist[X.id.get(s)];
  const X2=explore(g,q,cap*2);if(!X2)continue;const path=solve(g,q,X2,X2.S0),T=X2.T;q.sol=[];
  // every move: which track, and where to
  for(let i=1;i<path.length;i++)X2.each(path[i-1],"nx",(z,k,to)=>{if(z===path[i]&&q.sol.length<i)q.sol.push([k,to])});
  const uses=f=>q.sol.some(([i])=>T[i].v.some(k=>f(q.v[k])));
  if(mode==="tank")q.v.forEach((v,i)=>{v.fuel=q.sol.filter(([k])=>k===i).length||(R()<.6?1:0)});
  if(mode==="roller"&&!uses(v=>v.roll)||mode==="paar"&&!uses(v=>v.pair!=null)||mode==="einbahn"&&!uses(v=>v.one))continue;
  if(mode==="schranke"){const e=place(g,q,X2,path[path.length-1]);if(q.v.some(v=>!v.gold&&cellsOf(g,v).includes(q.plate[0])))continue}
  return paint(g,q)}return null}
// Colour and kind of every vehicle: neighbours differ, pairs are alike
function paint(g,p){const own={},t=[];p.v.forEach((v,i)=>cellsOf(g,v).forEach(c=>own[c]=i));p.v.forEach((v,i)=>{const nb=new Set(cellsOf(g,v).flatMap(c=>g.nb[c].map(x=>own[x]).filter(k=>k!=null&&k<i).map(k=>t[k])));let k=(i*3)%7;for(let z=0;z<7&&nb.has(k);z++)k=(k+1)%7;t[i]=v.pair!=null?[0,2,4][v.pair]:k;v.t=t[i];v.k=(i*5+v.L+v.c)%6});return p}
// ---- While playing ----
const start=p=>tracks(geoOf(p),p).map(t=>t.s),geoOf=p=>geo(p.W,p.H,p.hex);
// The cells of every vehicle (a pair counts as two), [] = it has left the board
const spots=(p,T,st)=>{const o=[];T.forEach((t,i)=>t.sub?t.sub.forEach((u,j)=>o[t.v[j]]=u.P[st[i]+t.off[j]]):o[t.v[0]]=t.P[st[i]]);return o};
const occOf=(g,p,T,st,but)=>{const o=new Uint8Array(g.n);for(const c of p.pil||[])o[c]=1;T.forEach((t,i)=>{if(i!==but)for(const c of t.P[st[i]])o[c]=1});return o};
// Places that track i can reach in direction d, nearest first
function reach(g,p,T,st,i,d){const o=occOf(g,p,T,st,i),t=T[i],L=[];if(!t.P[st[i]].length)return L;for(let q=t.nx[st[i]][d];q>=0;q=t.nx[q][d]){if((t.P[q].length?t.P[q]:t.ex).some(c=>o[c]))break;L.push(q)}return L}
const open=(g,p,T,st)=>!p.plate||!!occOf(g,p,T,st,-1)[p.plate[0]];
const done=(g,p,T,st)=>T.every((t,i)=>!p.v[t.v[0]].gold||st[i]===t.P.length-1)&&open(g,p,T,st);
// The solver for one puzzle: left(st) = fewest moves to the end or -1, next(st) = a best move [track, place]. fuel: moves left per vehicle (Wenig Benzin)
function solver(p){const g=geoOf(p),X=explore(g,p,4e5),T=tracks(g,p),key=st=>st.reduce((a,q,i)=>a+X.Z[i][q],0),d0=st=>{const i=X.id.get(key(st));return i===undefined?-1:X.dist[i]},
  moves=(st,fuel)=>{const out=[];T.forEach((t,i)=>{if(fuel&&fuel[i]<1||!t.P[st[i]].length)return;t.nx[st[i]].forEach((_,d)=>{for(const q of reach(g,p,T,st,i,d))out.push([i,q])})});return out};
  // With fuel: deeper step by step, the way without fuel is the lower limit. Gives up after many positions: undefined
  const deep=(st,fuel)=>{const h=d0(st);if(h<0)return null;const sum=fuel.reduce((a,b)=>a+b,0);let n=0,over=false;for(let D=h;D<=sum;D++){const seen=new Map(),go=(s,f,r)=>{const e=d0(s);if(!e)return[];if(e<0||e>r)return null;if(++n>6e4){over=true;return null}const k=s.join()+"|"+f.join();if((seen.get(k)||0)>=r)return null;seen.set(k,r);
      for(const[i,q]of moves(s,f).sort((a,b)=>d0(s.with?s.with(a[0],a[1]):at(s,a))-d0(s.with?s.with(b[0],b[1]):at(s,b)))){const w=go(at(s,[i,q]),f.map((v,j)=>j===i?v-1:v),r-1);if(w)return[[i,q],...w];if(over)return null}return null};const w=go(st,fuel,D);if(w)return w;if(over)return undefined}return null},
    at=(s,[i,q])=>{const r=s.slice();r[i]=q;return r};
  return{left(st,fuel){if(!fuel)return d0(st);const w=deep(st,fuel);return w===undefined?undefined:w?w.length:-1},
    next(st,fuel){if(fuel){const w=deep(st,fuel);return w&&w[0]||null}const h=d0(st);if(h<1)return null;return moves(st).find(m=>d0(at(st,m))===h-1)||null}}}
// ---- Stock for boards that take long to find: one text per puzzle, and turned or mirrored copies of it ----
const A36="0123456789abcdefghijklmnopqrstuvwxyz",two=n=>A36[n/36|0]+A36[n%36],un=s=>parseInt(s,36);
// cell (2), direction, length, kind of vehicle: g gold, o one way, r scooter, a b pair, n plain; fuel in place of the kind as 0 to 9
const pack=p=>p.par+"."+p.v.map(v=>two(v.c)+v.d+v.L+(v.gold?"g":v.one?"o":v.roll?"r":v.pair!=null?"ab"[v.pair]:"n")+(v.fuel!=null?v.fuel:"")).join("")+"."+(p.pil||[]).map(two).join("")+"."+(p.plate||[]).map(two).join("")+"."+p.sol.map(([i,q])=>A36[i]+two(q)).join("");
function unpack(s,mode,size,lv,turn){const[par,a,b,c,e]=s.split("."),hex=mode==="hex",[W,H]=hex?[HSZ[size],0]:SZ[size],g=geo(W,H,hex),w=mode==="tank"?6:5,p={mode,size,lv,W,H,hex,v:[],pil:b.match(/../g)||[]};p.pil=p.pil.map(un);if(c)p.plate=[un(c)];
  for(let i=0;i<a.length;i+=w){const k=a[i+4],v={c:un(a.slice(i,i+2)),d:+a[i+2],L:+a[i+3]};if(k==="g")v.gold=1;if(k==="o")v.one=1;if(k==="r")v.roll=1;if(k==="a")v.pair=0;if(k==="b")v.pair=1;if(w===6)v.fuel=+a[i+5];p.v.push(v)}
  p.par=+par;p.sol=(e.match(/.../g)||[]).map(m=>[A36.indexOf(m[0]),un(m.slice(1))]);
  // turn: hexagons by 60 degrees each, rectangles mirrored left to right (1) and top to bottom (2)
  const n=g.n,mp=hex?c=>{let[x,y]=g.xy[c];for(let i=0;i<turn;i++)[x,y]=[-y,x+y];return g.at[x+","+y]}:c=>{const[x,y]=g.xy[c];return g.at[(turn&1?W-1-x:x)+","+(turn&2?H-1-y:y)]},md=hex?d=>(d+turn)%6:d=>d&1?turn&2?d^2:d:turn&1?d^2:d;
  p.v.forEach(v=>{v.c=mp(v.c);v.d=md(v.d)});p.pil=p.pil.map(mp);if(p.plate)p.plate=p.plate.map(mp);
  // scooters have the cell itself as their place
  const T=tracks(g,p);p.sol=p.sol.map(([i,q])=>[i,p.v[T[i].v[0]].roll?mp(q):q]);return paint(g,p)}
return{rng,geo,geoOf,line,spots,generate,tracks,start,reach,open,done,solver,cellsOf,pack,unpack,SZ,HSZ,LV}})();
if(typeof module!=="undefined")module.exports=AP;
