// Verschmelzen (Gattai): board, rules, solver, generator. No DOM in here.
// A push merges a number into a neighbour: the result stays on the cell pushed onto, the other cell stays empty for good.
// Gold fields (targets) never move and are empty at first (number -1): the first number just moves in (sign ""), every further one is merged with it. A target {r: cell, k: how many numbers flow into it, v: value} owns one group of exactly k numbers.
// Puzzle: {mode, sh: [columns, rows] or hx: [cells per row], a: [numbers], T: [targets], sol: [[from, to, sign]], walls: [[a, b]], sg: {"a_b": sign}, no: locked sign, sup: {sign: how often}}
// T without r (Freie Ziele): the place is open. T without v (Gleichstand): all targets must end up equal, the value is p.eq.
const GT=(()=>{
const OPS=["+","-","*","/"],MAX=999;
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// The larger number always comes first. 0 = not allowed (not whole, zero, too large)
const calc=(o,x,y)=>{if(y<0)return x;const z=o==="+"?x+y:o==="*"?x*y:o==="-"?Math.abs(x-y):Math.max(x,y)%Math.min(x,y)?0:Math.max(x,y)/Math.min(x,y);return z>MAX?0:z};
const hid=(o,k,v)=>(Object.defineProperty(o,k,{value:v,configurable:true}),v);
// ---- Board ----
// Places in units of one cell
const xy=p=>p._xy||hid(p,"_xy",p.hx?p.hx.flatMap((n,r)=>Array.from({length:n},(_,i)=>[i-(n-1)/2+(Math.max(...p.hx)-1)/2,r*.866])):Array.from({length:p.sh[0]*p.sh[1]},(_,i)=>[i%p.sh[0],i/p.sh[0]|0]));
const ek=(a,b)=>a<b?a+"_"+b:b+"_"+a;
const adj=p=>{if(p._adj)return p._adj;const X=xy(p),W=new Set((p.walls||[]).map(w=>ek(w[0],w[1])));return hid(p,"_adj",X.map((q,i)=>X.map((_,j)=>j).filter(j=>{const d=Math.hypot(q[0]-X[j][0],q[1]-X[j][1]);return d>.5&&d<1.1&&!W.has(ek(i,j))})))};
const tgAt=p=>p._tg||hid(p,"_tg",new Map(p.T.filter(t=>t.r!=null).map(t=>[t.r,t])));
// Where the number on cell i can go. s: numbers on the board, 0 = empty
function nbs(p,s,i){if(p.mode!=="rutschen")return adj(p)[i].filter(j=>s[j]);
  const[c,r]=p.sh,x=i%c,y=i/c|0,o=[];for(const[dx,dy]of[[-1,0],[1,0],[0,-1],[0,1]])for(let a=x+dx,b=y+dy;a>=0&&a<c&&b>=0&&b<r;a+=dx,b+=dy)if(s[b*c+a]){o.push(b*c+a);break}return o}
// into: the number on b, -1 = empty gold field
const opsOf=(p,a,b,into)=>into<0?[""]:p.sg?[p.sg[ek(a,b)]]:p.no?OPS.filter(o=>o!==p.no):OPS;
// State after the pushes L: s numbers, w how many numbers are inside, to where a number went, u signs used, bad: index of a push that is not possible
function state(p,L){const s=p.a.slice(),w=s.map(v=>v<0?0:1),to=s.map(()=>null),u={"+":0,"-":0,"*":0,"/":0},tg=tgAt(p);
  for(let i=0;i<L.length;i++){const[f,t,o]=L[i];if(!s[f]||!s[t]||tg.has(f)||!nbs(p,s,f).includes(t))return{bad:i};if(s[t]<0!==(o===""))return{bad:i};const z=calc(o,s[f],s[t]);if(!z||p.sup&&o&&u[o]>=p.sup[o])return{bad:i};s[t]=z;w[t]+=w[f];s[f]=0;w[f]=0;to[f]=t;if(o)u[o]++}
  return{s,w,to,u}}
// Is this number finished? Returns its target
function doneAt(p,S,i){if(!S.s[i])return null;const t=tgAt(p).get(i);if(t)return S.w[i]===t.k&&(t.v?S.s[i]===t.v:eqOk(p,S,i))?t:null;
  if(p.mode!=="frei")return null;const same=p.T.filter(q=>q.v===S.s[i]&&q.k===S.w[i]);if(!same.length)return null;const n=S.s.slice(0,i).filter((v,j)=>v===S.s[i]&&S.w[j]===S.w[i]).length;return same[n]||null}
// Gleichstand: a full field counts as soon as it equals another full one
const eqOk=(p,S,i)=>p.T.some(t=>t.r!==i&&S.w[t.r]===t.k&&S.s[t.r]===S.s[i]);
const nDone=(p,S)=>S.s.reduce((n,v,i)=>n+(doneAt(p,S,i)?1:0),0);
const solved=(p,L)=>{const S=state(p,L);return!S.s?false:S.s.filter(Boolean).length===p.T.length&&nDone(p,S)===p.T.length&&(p.mode!=="gleich"||new Set(p.T.map(t=>S.s[t.r])).size===1)};
// ---- What a group of numbers can become ----
// Groups are sums of powers of two (up to 37 cells, exact in a double). E: {s, w, A: neighbours among the numbers left, ops(a, b)}
const P2=Array.from({length:50},(_,i)=>2**i),stamp=new Uint32Array(MAX+1);let tick=0;
const env=(p,S,A)=>({p,s:S.s,w:S.w,A:A||S.s.map((v,i)=>v?adj(p)[i].filter(j=>S.s[j]):[]),ops:(a,b,y)=>opsOf(p,a,b,y),V:new Map(),K:new Map()});
// All ways to split the group C into a part that keeps the root r and a part that arrives from a neighbour j of r
function splits(E,C,r,fn){const L=C.filter(c=>c!==r),n=L.length,N=E.A[r];for(let m=1;m<1<<n;m++){const T=[],Q=[r];for(let i=0;i<n;i++)(m>>i&1?T:Q).push(L[i]);for(const j of N)if(T.includes(j)&&fn(T,j,Q))return true}return false}
const keyOf=C=>{let k=0;for(const c of C)k+=P2[c];return k};
function vals(E,C,r){if(C.length===1)return[E.s[r]];const k=keyOf(C);let m=E.V.get(k);if(!m)E.V.set(k,m=new Map());let v=m.get(r);if(v)return v;v=[];m.set(r,v);
  // Collected first and marked afterwards, because the parts use the same marks
  const parts=[];splits(E,C,r,(T,j,Q)=>{const A=vals(E,T,j);if(!A.length)return;const B=vals(E,Q,r);if(B.length)parts.push([A,B,E.ops(j,r,B[0])])});const t=++tick;
  for(const[A,B,O]of parts)for(const x of A)for(const y of B)for(const o of O){const z=calc(o,x,y);if(z&&stamp[z]!==t){stamp[z]=t;v.push(z)}}
  return v}
// The same with the signs used: Map value -> Set of codes (5 bits per sign). b: the signs that are left
const CD={"":0,"+":1,"-":32,"*":1024,"/":32768},code=u=>u["+"]+32*u["-"]+1024*u["*"]+32768*u["/"],fits=(c,b)=>(c&31)<=(b&31)&&(c>>5&31)<=(b>>5&31)&&(c>>10&31)<=(b>>10&31)&&(c>>15&31)<=(b>>15&31);
function kods(E,C,r,b){if(C.length===1)return new Map([[E.s[r],new Set([0])]]);const k=keyOf(C);let m=E.K.get(k);if(!m)E.K.set(k,m=new Map());let v=m.get(r);if(v)return v;v=new Map();m.set(r,v);
  splits(E,C,r,(T,j,Q)=>{const A=kods(E,T,j,b),B=kods(E,Q,r,b);for(const[x,cx]of A)for(const[y,cy]of B)for(const o of E.ops(j,r,y)){const z=calc(o,x,y);if(!z)continue;let q=v.get(z);if(!q)v.set(z,q=new Set());for(const c of cx)for(const d of cy){const e=c+d+CD[o];if(fits(e,b))q.add(e)}}});
  for(const[z,q]of v)if(!q.size)v.delete(z);return v}
// One way to make v out of the group C on r, as pushes. cd: with exactly these signs
function way(E,C,r,v,cd,b){const L=[];(function go(C,r,v,cd){if(C.length===1)return;splits(E,C,r,(T,j,Q)=>{
    if(cd==null){const A=vals(E,T,j),B=vals(E,Q,r);for(const x of A)for(const y of B)for(const o of E.ops(j,r,y))if(calc(o,x,y)===v){go(T,j,x);go(Q,r,y);L.push([j,r,o]);return true}return false}
    const A=kods(E,T,j,b),B=kods(E,Q,r,b);for(const[x,cx]of A)for(const[y,cy]of B)for(const o of E.ops(j,r,y))if(calc(o,x,y)===v)for(const c of cx)if(cy.has(cd-CD[o]-c)){go(T,j,x,c);go(Q,r,y,cd-CD[o]-c);L.push([j,r,o]);return true}return false})})(C,r,v,cd);return L}
// Connected groups with the weight k around the cell r. ban: cells that must not be in it
function groups(E,r,k,ban){const out=[],seen=new Set(),A=E.A,w=E.w;if(w[r]>k)return out;
  (function go(C,key,W,front){if(W===k){out.push(C.slice().sort((a,b)=>a-b));return}
    for(const d of front){if(w[d]+W>k)continue;const q=key+P2[d];if(seen.has(q))continue;seen.add(q);const f=front.filter(x=>x!==d);for(const y of A[d])if(!C.includes(y)&&!f.includes(y)&&!ban.has(y))f.push(y);go([...C,d],q,W+w[d],f)}})([r],P2[r],w[r],A[r].filter(y=>!ban.has(y)));return out}
// ---- Divisions: which numbers belong to which target ----
// Takes away what cannot be part of any division: a cell only one target can reach, a cell a target always needs
function thin(C,cells){for(let ch=1;ch;){ch=0;for(const x of cells){let w=-1,n=0;for(let i=0;i<C.length&&n<2;i++)if(C[i].some(S=>S.includes(x))){w=i;n++}if(!n)return false;if(n===1){const b=C[w].length;C[w]=C[w].filter(S=>S.includes(x));ch+=b-C[w].length}}
  for(let i=0;i<C.length;i++){const z=C[i];if(!z.length)return false;const all=z[0].filter(x=>z.every(S=>S.includes(x)));for(let j=0;j<C.length;j++)if(j!==i){const b=C[j].length;C[j]=C[j].filter(S=>!S.some(x=>all.includes(x)));ch+=b-C[j].length}}}return true}
// Calls fn for every division until it returns true. lim: steps allowed; returns true (stopped by fn), false (all seen) or null (limit)
function cover(C,fn,lim){const use=new Set(),cur=[],done=C.map(()=>0);let st=0;const go=()=>{if(++st>lim)return null;let b=null,n=1e9,bi=-1;for(let i=0;i<C.length;i++)if(!done[i]){const z=C[i].filter(S=>!S.some(x=>use.has(x)));if(z.length<n){n=z.length;b=z;bi=i;if(!n)return false}}if(!b)return fn(cur)?true:false;
    done[bi]=1;for(const S of b){for(const x of S)use.add(x);cur[bi]=S;const r=go();for(const x of S)use.delete(x);if(r!==false){done[bi]=0;return r}}done[bi]=0;return false};return go()}
const present=S=>S.s.map((v,i)=>v?i:-1).filter(i=>i>=0);
// Candidates per target. Value sets per group for the types whose value or place is open
function cands(E,p,T,cells){const ban=new Set(T.filter(t=>t.r!=null).map(t=>t.r));
  return T.map(t=>groups(E,t.r,t.k,new Set([...ban].filter(x=>x!==t.r))))}
// Every connected group of the weights ks, whatever its root
function allGroups(E,ks,cells){const by={};for(const k of ks){const m=new Map();cells.forEach((r,i)=>{const ban=new Set(cells.slice(0,i));for(const C of groups(E,r,k,ban))m.set(keyOf(C),C)});by[k]=[...m.values()]}return by}
// ---- Solver: the pushes still missing (L), false = impossible, null = not sure ----
function rest(p,L){const S=state(p,L);if(!S.s)return false;if(solved(p,L))return[];
  const f=onPath(p,L,S);if(f)return f;if(p.mode==="rutschen")return restSlide(p,L,S);if(p.mode==="ein")return restOne(p,L,S);
  const E=env(p,S),cells=present(S);let C,T=p.T;
  if(p.mode==="frei")return restFree(p,S,E,cells);
  C=cands(E,p,T,cells);if(C.some(z=>!z.length))return false;
  if(p.mode==="gleich"){if(!thin(C,cells))return false;const D=C.map((z,i)=>z.map(c=>[c,new Set(vals(E,c,T[i].r))]));let V=null;for(const z of D){const u=new Set(z.flatMap(x=>[...x[1]]));V=V?[...V].filter(v=>u.has(v)):[...u]}
    V.sort((a,b)=>(b===p.eq)-(a===p.eq)||a-b);let un=false;for(const v of V){const q=D.map(z=>z.filter(x=>x[1].has(v)).map(x=>x[0]));if(!thin(q,cells))continue;let got=null;const r=cover(q,c=>(got=c.slice(),true),2e4);if(r)return got.flatMap((c,i)=>way(E,c,T[i].r,v));if(r===null)un=true}return un?null:false}
  if(!thin(C,cells))return false;C=C.map((z,i)=>z.filter(c=>vals(E,c,T[i].r).includes(T[i].v)));if(!thin(C,cells))return false;
  if(p.sup){const b=code(Object.fromEntries(OPS.map(o=>[o,p.sup[o]-S.u[o]])));let got=null;const kd=(c,i)=>[...(kods(E,c,T[i].r,b).get(T[i].v)||[])];
    const r=cover(C,cv=>{const Q=cv.map(kd);if(Q.some(q=>!q.length))return false;const pk=[];const bad=new Set();const go=(i,l)=>{if(i===Q.length)return l===0;if(bad.has(i*1048576+l))return false;for(const c of Q[i])if(fits(c,l)){pk[i]=c;if(go(i+1,l-c))return true}bad.add(i*1048576+l);return false};if(!go(0,b))return false;got=cv.map((c,i)=>way(E,c,T[i].r,T[i].v,pk[i],b));return true},2e4);return r?got.flat():r}
  let got=null;const r=cover(C,c=>(got=c.slice(),true),2e4);return r?got.flatMap((c,i)=>way(E,c,T[i].r,T[i].v)):r}
function restFree(p,S,E,cells){const by=allGroups(E,[...new Set(p.T.map(t=>t.k))],cells),root=(c,v)=>c.find(r=>vals(E,c,r).includes(v)),C=p.T.map(t=>by[t.k].slice());if(!thin(C,cells))return false;const D=C.map((z,i)=>z.filter(c=>root(c,p.T[i].v)!=null));if(!thin(D,cells))return false;let got=null;const r=cover(D,c=>(got=c.slice(),true),2e4);
  return r?got.flatMap((c,i)=>way(E,c,root(c,p.T[i].v),p.T[i].v)):r}
// Does the position follow the stored solution? Every number on the board must be one that occurs in it
function onPath(p,L,S){if(!p.sol)return null;const out=[],M=L.map(m=>m.join());const left=p.sol.filter(m=>{const i=M.indexOf(m.join());if(i>=0){M.splice(i,1);return false}return true});if(M.length)return null;const q=[...L];while(left.length){const i=left.findIndex(m=>state(p,[...q,m]).s);if(i<0)return null;q.push(left[i]);out.push(left[i]);left.splice(i,1)}return solved(p,q)?out:null}
// Rutschen: gaps do not matter, but the way must be clear at that moment, so the order counts across all groups
function restSlide(p,L,S){const[c,r]=p.sh,tg=tgAt(p),cells=present(S),A=S.s.map(()=>[]);
  // In sight sooner or later: same row or column and no gold field in between
  for(const i of cells){for(const[dx,dy]of[[-1,0],[1,0],[0,-1],[0,1]])for(let a=i%c+dx,b=(i/c|0)+dy;a>=0&&a<c&&b>=0&&b<r;a+=dx,b+=dy){const j=b*c+a;if(S.s[j])A[i].push(j);if(tg.has(j))break}}
  const E=env(p,S,A),C=cands(E,p,p.T,cells);if(!thin(C,cells))return false;const D=C.map((z,i)=>z.filter(q=>vals(E,q,p.T[i].r).includes(p.T[i].v)));if(!thin(D,cells))return false;
  let got=null,un=false,tot=0;const rr=cover(D,cv=>{const own=[];cv.forEach((q,i)=>q.forEach(x=>own[x]=i));let st=0;const dead=new Set(),mv=[];
    const go=s=>{if(s.every((v,i)=>!v||tg.has(i)))return true;if(++st>400||++tot>2500){un=true;return false}const key=s.join();if(dead.has(key))return false;
      const e={...E,s,V:new Map()},now=own.map((g,i)=>i).filter(i=>own[i]!=null&&s[i]);
      for(const x of now){if(tg.has(x))continue;const g=own[x];for(const y of nbs(p,s,x)){if(own[y]!==g)continue;for(const o of opsOf(p,x,y,s[y])){const z=calc(o,s[x],s[y]);if(!z)continue;const n=s.slice();n[y]=z;n[x]=0;const G=now.filter(i=>own[i]===g&&i!==x),t=p.T[g];e.s=n;e.V.clear();if(!vals(e,G,t.r).includes(t.v))continue;mv.push([x,y,o]);if(go(n))return true;mv.pop()}}}
      dead.add(key);return false};
    if(go(S.s.slice())){got=mv.slice();return true}return tot>2500},3000);
  return got||(un||rr===null||tot>2500?null:false)}
// Ein Ziel: everything into one field with counted signs. Exact with few numbers left, otherwise a fixed number of attempts
// Are all numbers still connected with the cell r?
const linked=(p,s,r)=>{const q=[r],z=new Set(q);for(const x of q)for(const y of adj(p)[x])if(s[y]&&!z.has(y)){z.add(y);q.push(y)}return z.size===s.filter(Boolean).length};
function restOne(p,L,S){const t=p.T[0],EX=6,left=S=>code(Object.fromEntries(OPS.map(o=>[o,p.sup[o]-S.u[o]])));
  const exact=(S,M)=>{const E=env(p,S),c=present(S),b=left(S),K=kods(E,c,t.r,b).get(t.v);return K&&K.has(b)?[...M,...way(E,c,t.r,t.v,b,b)]:null};
  if(!linked(p,S.s,t.r))return false;if(present(S).length<=EX)return exact(S,[])||false;
  const R=rng(L.length*7919+S.s.reduce((a,v)=>a*31+v|0,7));
  for(let n=0;n<1500;n++){let Q=S,M=[];while(present(Q).length>EX){const mv=[];for(const x of present(Q))if(x!==t.r)for(const y of nbs(p,Q.s,x))for(const o of opsOf(p,x,y,Q.s[y]))if((!o||Q.u[o]<p.sup[o])&&calc(o,Q.s[x],Q.s[y]))mv.push([x,y,o]);let ok=null;for(let i=0;i<8&&!ok&&mv.length;i++){const m=mv[R()*mv.length|0],q=state(p,[...L,...M,m]);if(q.s&&linked(p,q.s,t.r)){ok=q;M.push(m)}}if(!ok){Q=null;break}Q=ok}
    if(Q){const r=exact(Q,M);if(r)return r}}
  return null}
// ---- Groups of pushes that belong to one number ----
const rootAt=(to,i)=>{while(to[i]!=null)i=to[i];return i};
// The pushes without those of the number on cell i
function without(p,L,i){const to=state(p,L).to,q=L.filter(m=>rootAt(to,m[0])!==i);return valid(p,q)}
// Only pushes that are still possible stay (Rutschen: a number put back can stand in the way)
function valid(p,L){for(let S;(S=state(p,L)).bad!=null;)L=L.filter((_,i)=>i!==S.bad);return L}
// The numbers with which it no longer works out: a small set of cells whose pushes have to go. [] = all fine, null = not sure
function wrong(p,L){const r=rest(p,L);if(r)return[];const S=state(p,L),G=[...new Set(L.map(m=>rootAt(S.to,m[0])))];if(r===null)return null;
  // Never let the player wait: after a second the answer is "not sure"
  const end=Date.now()+1000;for(const g of G){if(Date.now()>end)return null;const q=rest(p,without(p,L,g));if(q)return[g]}
  // Start with nothing and add one number after the other as long as it works
  let keep=[],bad=[];for(const g of G){if(Date.now()>end)return null;const q=valid(p,L.filter(m=>{const x=rootAt(S.to,m[0]);return x===g||keep.includes(x)}));if(rest(p,q))keep.push(g);else bad.push(g)}return bad}
// ---- Generator ----
const SZI={klein:0,mittel:1,gross:2,mega:3},LVI={leicht:0,mittel:1,schwer:2};
const SIZE={hex:[[3,4,3],[3,4,5,4,3],[5,6,5,6,5],[4,5,6,7,6,5,4]],ein:[[3,2],[3,3],[4,3],[4,4]]},SQ=[[3,3],[4,4],[5,5],[6,6]];
// How many cells belong to one target. The gold field itself is one of them, except in "Freie Ziele", where there is none
const KS=[[[3,3],[4,5],[4,5]],[[3,4],[4,5],[5,6]],[[3,4],[4,5],[5,6]],[[3,4],[4,5],[5,6]]],KSM={frei:[[[2,3],[3,4],[4,5]],[[2,3],[3,4],[4,5]],[[2,3],[3,4],[4,5]],[[2,3],[3,3],[3,4]]],hex:[[[3,4],[5,5],[5,5]],[[3,4],[3,5],[4,5]],[[3,4],[3,5],[4,5]],[[3,4],[3,5],[4,5]]],rutschen:[[[3,3],[4,5],[4,5]],[[3,4],[4,5],[5,6]],[[3,4],[3,5],[4,5]],[[3,4],[3,5],[4,5]]],gleich:[[[3,3],[4,5],[4,5]],[[3,4],[4,5],[5,6]],[[3,4],[4,5],[5,6]],[[3,4],[3,5],[4,5]]]};
const sizeOf=(m,z)=>(SIZE[m]||SQ)[SZI[z]],perOf=(m,z,l)=>(KSM[m]||KS)[SZI[z]][LVI[l]].map(n=>m==="frei"?n:n-1);
function blank(mode,z){const d=sizeOf(mode,z);return mode==="hex"?{mode,hx:d.slice()}:{mode,sh:d.slice()}}
function split(A,lo,hi,R){const n=A.length,o=Array(n).fill(-1),G=[],r=k=>R()*k|0;for(;;){const fr=[];for(let i=0;i<n;i++)if(o[i]<0)fr.push(i);if(!fr.length)return G;const free=c=>A[c].filter(d=>o[d]<0).length,mi=Math.min(...fr.map(free)),ed=fr.filter(c=>free(c)===mi),k=lo+r(hi-lo+1),g=[ed[r(ed.length)]];o[g[0]]=G.length;
  while(g.length<k){const e=[...new Set(g.flatMap(c=>A[c].filter(d=>o[d]<0)))];if(!e.length)break;const c=e[r(e.length)];o[c]=G.length;g.push(c)}if(g.length<lo)return null;G.push(g.sort((a,b)=>a-b))}}
function make(mode,sz,lv,R,late){const p=blank(mode,sz),n=xy(p).length,r=k=>R()*k|0,pick=a=>a[r(a.length)],z=SZI[sz],l=LVI[lv],[lo,hi]=(KSM[mode]||KS)[z][l],num=()=>1+r(9);
  if(mode==="ein")return makeOne(p,l,R);if(mode==="rutschen")return makeSlide(p,lo,hi,R);
  if(mode==="mauern"){const W=[],A=adj({...p});A.forEach((q,a)=>q.forEach(b=>{if(a<b&&R()<.3)W.push([a,b])}));p.walls=W;if(adj(p).some(q=>!q.length))return null}
  if(mode==="fest"){p.sg={};adj(p).forEach((q,a)=>q.forEach(b=>{if(a<b)p.sg[ek(a,b)]=pick(["+","+","-","*","*"])}))}
  if(mode==="sperr")p.no=pick(["+","-","*"]);
  let G=null;for(let i=0;i<60&&!G;i++)G=split(adj(p),lo,hi,R);if(!G)return null;
  const cells=[...Array(n).keys()],roots=G.map(pick),one=(g,i,f)=>{for(let t=0;t<40;t++){for(const c of g)p.a[c]=c===roots[i]&&mode!=="frei"?-1:num();const E=env(p,{s:p.a,w:p.a.map(()=>1)});const v=f(vals(E,g,roots[i]));if(v)return v}return 0};p.a=Array(n).fill(1);
  if(mode==="gleich"){const v=12+r(lv==="schwer"?70:40);for(let i=0;i<G.length;i++)if(!one(G[i],i,q=>q.includes(v)?v:0))return null;p.eq=v;p.T=G.map((g,i)=>({r:roots[i],k:g.length-1}))}
  else{const mn=mode==="fest"?5:10,V=[];for(let i=0;i<G.length;i++){const v=one(G[i],i,q=>{const z=q.filter(x=>x>=(l>1?mode==="frei"&&G[i].length<4?mn:n<11?48:40:mn)&&x<=(G[i].length>4?200:150)&&!V.includes(x));return z.length?pick(z):0});if(!v)return null;V.push(v)}p.T=G.map((g,i)=>({r:roots[i],k:g.length-(mode!=="frei"),v:V[i]}))}
  const E=env(p,{s:p.a,w:p.a.map(v=>v<0?0:1)});
  // Exactly one division, and it can be found by elimination alone
  if(mode==="frei"){const by=allGroups(E,[...new Set(p.T.map(t=>t.k))],cells),has=new Map();for(const k in by)for(const c of by[k]){const s=new Set();for(const x of c)for(const v of vals(E,c,x))s.add(v);has.set(c,s)}
    const C=p.T.map(t=>by[t.k].filter(c=>has.get(c).has(t.v)));let m=0;const q=cover(C,()=>++m>1,2e4);if(!late&&(q===null||m!==1))return null;p.sol=p.T.flatMap((t,i)=>way(E,G[i],t.r,t.v));p.T=p.T.map(t=>({k:t.k,v:t.v})).sort((a,b)=>a.v-b.v)}
  else if(mode==="gleich"){const D=cands(E,p,p.T,cells).map((z,i)=>z.map(c=>[c,new Set(vals(E,c,p.T[i].r))]));let m=0;const all=D.map(z=>new Set(z.flatMap(x=>[...x[1]])));for(const v of all[0]){if(!all.every(s=>s.has(v)))continue;const C=D.map(z=>z.filter(x=>x[1].has(v)).map(x=>x[0]));if(!thin(C,cells))continue;const q=cover(C,()=>++m>1,2e4);if(m>1||q===null)break}if(m!==1&&!late)return null;p.sol=p.T.flatMap((t,i)=>way(E,G[i],t.r,p.eq))}
  else{const C=cands(E,p,p.T,cells).map((z,i)=>z.filter(c=>vals(E,c,p.T[i].r).includes(p.T[i].v)));if(!thin(C,cells)||C.some(z=>z.length!==1))return null;p.sol=p.T.flatMap((t,i)=>way(E,C[i][0],t.r,t.v))}
  if(mode==="vorrat"){p.sup={"+":0,"-":0,"*":0,"/":0};for(const m of p.sol)if(m[2])p.sup[m[2]]++;if(OPS.filter(o=>p.sup[o]).length<(sz==="klein"?2:3))return null}
  // The rule of the type has to matter
  if(mode==="sperr"){if(!p.sol.some(m=>m[2]==="/"||m[2]==="-"||m[2]==="*"))return null}
  return p}
// Played backwards from the gold fields: a number appears next to one that is there already, best with a gap in between
function makeSlide(p,lo,hi,R){const[c,w]=p.sh,n=c*w,r=k=>R()*k|0,pick=a=>a[r(a.length)];let N=n,Q=[];while(N>0){let k=lo+r(hi-lo+1);if(N-k!==0&&N-k<lo)k=N<=hi?N:N-lo<=hi&&N-lo>=lo?N-lo:k;if(k>hi||k<lo)return null;Q.push(k);N-=k}if(N)return null;
  const own=Array(n).fill(-1),got=[],roots=[];for(let i=0;i<Q.length;i++){let x;do x=r(n);while(own[x]>=0);own[x]=i;got[i]=1;roots.push(x)}const back=[];let jumps=0;
  while(own.includes(-1)){const near=[],far=[];for(let y=0;y<n;y++){if(own[y]<0||got[own[y]]>=Q[own[y]])continue;for(const[dx,dy]of[[-1,0],[1,0],[0,-1],[0,1]])for(let a=y%c+dx,b=(y/c|0)+dy,d=1;a>=0&&a<c&&b>=0&&b<w&&own[b*c+a]<0;a+=dx,b+=dy,d++)(d>1?far:near).push([b*c+a,y])}
    if(!near.length&&!far.length)return null;// First the group that has the fewest ways to grow, otherwise it gets walled in
    const cnt={};for(const m of[...near,...far])cnt[own[m[1]]]=(cnt[own[m[1]]]||0)+1;if(roots.some((_,i)=>got[i]<Q[i]&&!cnt[i]))return null;const least=Math.min(...Object.values(cnt)),tight=m=>least>2||cnt[own[m[1]]]===least,N1=near.filter(tight),F1=far.filter(tight);
    const f=F1.length&&(R()<.45||!N1.length),[x,y]=pick(f?F1:N1);if(f)jumps++;own[x]=own[y];got[own[y]]++;back.push([x,y])}
  if(jumps<Math.max(1,n/9|0))return null;const mv=back.reverse();
  for(let t=0;t<30;t++){p.a=Array.from({length:n},(_,i)=>roots.includes(i)?-1:1+r(9));const s=p.a.slice(),L=[];let ok=true;for(const[x,y]of mv){const O=(s[y]<0?[""]:["+","+","-","*","*","/"]).filter(o=>{const z=calc(o,s[x],s[y]);return z>0&&z<=150});if(!O.length){ok=false;break}const o=pick(O);s[y]=calc(o,s[x],s[y]);s[x]=0;L.push([x,y,o])}
    if(!ok||roots.some(x=>s[x]<10))continue;p.T=roots.map((x,i)=>({r:x,k:Q[i]-1,v:s[x]}));p.sol=L;if(!state(p,L).s)return null;
    // Without sliding it must not work
    const q={mode:"classic",sh:p.sh,a:p.a,T:p.T};if(rest(q,[])!==false){delete p._tg;hid(p,"_tg",null);continue}hid(p,"_tg",null);return p}return null}
function makeOne(p,l,R){const n=xy(p).length,r=k=>R()*k|0,pick=a=>a[r(a.length)],O=[["+","+","+","-","*"],["+","+","-","*","/"],["+","-","*","*","/","/"]][l],t=r(n);p.a=Array.from({length:n},(_,i)=>i===t?-1:1+r(9));p.T=[{r:t,k:n-1,v:1}];p.sup={"+":99,"-":99,"*":99,"/":99};const L=[];
  for(let s=p.a.slice();L.length<n-1;){const mv=[];for(let x=0;x<n;x++)if(s[x]&&x!==t&&linked(p,s.map((v,i)=>i===x?0:v),t))for(const y of nbs(p,s,x))mv.push([x,y]);if(!mv.length)return null;const[x,y]=pick(mv),q=(s[y]<0?[""]:O).filter(o=>{const z=calc(o,s[x],s[y]);return z>0&&z<=150});if(!q.length)return null;const o=pick(q);s[y]=calc(o,s[x],s[y]);s[x]=0;L.push([x,y,o])}
  const S=state(p,L);if(!S.s||S.s[t]<20||S.s[t]>250)return null;const k=OPS.filter(o=>S.u[o]).length;if(k<(n<10?2:3))return null;p.sup=S.u;p.T[0].v=S.s[t];p.sol=L;return p}
// Never depends on the clock: the puzzle of the day has to be the same on every device
function generate(mode,sz,lv,seed){const R=rng(seed);for(let t=0;t<(mode==="ein"||mode==="rutschen"?20000:900);t++){const p=make(mode,sz,lv,R,t>(mode==="frei"?sz==="klein"||sz==="mittel"?20:4:40));if(p){p.tries=t+1;return p}}return null}
return{OPS,calc,xy,adj,nbs,opsOf,state,doneAt,nDone,solved,rest,wrong,without,valid,rootAt,tgAt,ek,generate,sizeOf,perOf}})();
if(typeof module!=="undefined")module.exports=GT;
