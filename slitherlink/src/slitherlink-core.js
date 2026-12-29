// Slitherlink: boards, solver and generator, without any drawing.
// A board is a graph g of corners (V), edges (E, the possible pieces of the way) and cells (C), so every shape of cell works the same.
//   g.V [x,y] · g.E [corner,corner] · g.C {v corners, e edges, x,y centre} · g.ec cells per edge (1 or 2) · g.ve edges per corner · g.W, g.H size
// A puzzle p: mode, size [w,h], cl (number per cell or null), sv (solution per edge, 0/1) and what the variant adds:
//   big [[cell,cell]] joined cells · must [corner] stations · beads [[corner,"w"|"b"]] · an [[cell,"s"|"w"]] sheep and wolves · off [edge] roadworks · two: two ways
// A state holds one value per edge: -1 open, 0 cross (no way here), 1 way.
const RW=(()=>{
// Group "Extrem" (Jo, 2026-12-28): types that combine the rules of others. has(mode, rule) asks for a rule, never compare the mode itself
const MIX={grosswaben:["waben","gross"],wabenpaar:["waben","two"],gehege:["two","tiere"]},has=(m,r)=>m===r||!!MIX[m]&&MIX[m].includes(r);
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// ---- Boards ----
function graph(polys){const V=[],vi=new Map(),E=[],ei=new Map(),C=[],ec=[],ve=[];
  polys.forEach((p,c)=>{
    const vs=p.map(([x,y])=>{const k=Math.round(x*100)+","+Math.round(y*100);if(!vi.has(k)){vi.set(k,V.length);V.push([x,y]);ve.push([])}return vi.get(k)});
    const es=vs.map((a,i)=>{const b=vs[(i+1)%vs.length],k=Math.min(a,b)+","+Math.max(a,b);if(!ei.has(k)){ei.set(k,E.length);ve[a].push(E.length);ve[b].push(E.length);E.push([a,b]);ec.push([])}
      const e=ei.get(k);ec[e].push(c);return e});
    C.push({v:vs,e:es,x:p.reduce((s,q)=>s+q[0],0)/p.length,y:p.reduce((s,q)=>s+q[1],0)/p.length})});
  const xs=V.map(v=>v[0]),ys=V.map(v=>v[1]),x0=Math.min(...xs),y0=Math.min(...ys);
  V.forEach(v=>{v[0]-=x0;v[1]-=y0});C.forEach(c=>{c.x-=x0;c.y-=y0});
  return{V,E,C,ec,ve,W:Math.max(...xs)-x0,H:Math.max(...ys)-y0}}
// Squares; big: pairs of neighbours that form one large cell
function square(w,h,big){const P=[],two=new Map();for(const[a,b]of big||[]){two.set(a,b);two.set(b,-1)}
  for(let c=0;c<w*h;c++){const x=c%w,y=Math.floor(c/w),d=two.get(c);if(d===-1)continue;
    P.push(d===undefined?[[x,y],[x+1,y],[x+1,y+1],[x,y+1]]:d===c+1?[[x,y],[x+1,y],[x+2,y],[x+2,y+1],[x+1,y+1],[x,y+1]]:[[x,y],[x+1,y],[x+1,y+1],[x+1,y+2],[x,y+2],[x,y+1]])}
  return graph(P)}
// big: pairs of neighbours (numbers without big) that form one large cell with ten sides
function hexes(w,h,big){const P=[],s=Math.sqrt(3)/2;
  for(let y=0;y<h;y++)for(let x=0;x<w-(y&1);x++){const cx=(x+(y&1)/2)*2*s,cy=y*1.5;P.push([[0,-1],[s,-.5],[s,.5],[0,1],[-s,.5],[-s,-.5]].map(q=>[cx+q[0],cy+q[1]]))}
  if(!big)return graph(P);
  const eq=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])<.01,gone=new Set();
  for(const[a,b]of big){const A=P[a],B=P[b],i=A.findIndex((q,k)=>B.some(x=>eq(x,q))&&B.some(x=>eq(x,A[(k+1)%6]))),j=B.findIndex(q=>eq(q,A[i]));
    P[a]=[1,2,3,4,5].map(k=>A[(i+k)%6]).concat([0,1,2,3,4].map(k=>k?B[(j+k)%6]:A[i]));gone.add(b)}
  return graph(P.filter((_,c)=>!gone.has(c)))}
// Octagons with small squares between them
function tiles(w,h){const P=[],a=Math.SQRT1_2,L=1+2*a;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)P.push([[a,0],[a+1,0],[L,a],[L,a+1],[a+1,L],[a,L],[0,a+1],[0,a]].map(q=>[x*L+q[0],y*L+q[1]]));
  for(let y=1;y<h;y++)for(let x=1;x<w;x++)P.push([[0,-a],[a,0],[0,a],[-a,0]].map(q=>[x*L+q[0],y*L+q[1]]));
  return graph(P)}
const board=p=>has(p.mode,"waben")?hexes(...p.size,p.big):has(p.mode,"fliesen")?tiles(...p.size):square(p.size[0],p.size[1],p.big);
// ---- Rules ----
// Number of closed ways of a set of edges, -1 when it does not consist of closed ways only
function loops(g,on){const n=g.V.length,nx=Array.from({length:n},()=>[]);
  for(let e=0;e<on.length;e++)if(on[e]===1){const[a,b]=g.E[e];nx[a].push(b);nx[b].push(a)}
  for(let v=0;v<n;v++)if(nx[v].length&&nx[v].length!==2)return -1;
  const s=new Uint8Array(n);let c=0;for(let v=0;v<n;v++)if(nx[v].length&&!s[v]){c++;const q=[v];s[v]=1;while(q.length)for(const u of nx[q.pop()])if(!s[u]){s[u]=1;q.push(u)}}
  return c}
// Do two edges at a corner run straight on?
function straight(g,v,e,f){const at=k=>g.V[g.E[k][0]===v?g.E[k][1]:g.E[k][0]],a=g.V[v],p=at(e),q=at(f);return Math.abs((p[0]-a[0])*(q[1]-a[1])-(p[1]-a[1])*(q[0]-a[0]))<1e-6}
// Which cells lie inside the way
function inside(g,s){const S=Array(g.C.length).fill(null),q=[],go=(c,v)=>{if(S[c]===null){S[c]=v;q.push(c)}};
  g.ec.forEach((c,e)=>{if(c.length===1)go(c[0],s[e]===1)});
  while(q.length){const c=q.pop();for(const e of g.C[c].e)for(const d of g.ec[e])if(d!==c)go(d,s[e]===1?!S[c]:S[c])}
  return S}
const sides=(g,s,c)=>{let n=0;for(const e of g.C[c].e)if(s[e]===1)n++;return n};
// Is the puzzle solved? Crosses don't count, only the way
function solved(p,g,s){
  if(loops(g,s)!==(p.two?2:1))return false;
  for(let c=0;c<g.C.length;c++)if(p.cl[c]!=null&&sides(g,s,c)!==p.cl[c])return false;
  for(const e of p.off||[])if(s[e]===1)return false;
  for(const v of p.must||[])if(!g.ve[v].some(e=>s[e]===1))return false;
  for(const[v,b]of p.beads||[]){const l=g.ve[v].filter(e=>s[e]===1);if(l.length!==2||straight(g,v,l[0],l[1])!==(b==="w"))return false}
  if(p.an){const S=inside(g,s);for(const[c,k]of p.an)if(S[c]!==(k==="s"))return false}
  return true}
// ---- Solver ----
// m = model(p): the puzzle prepared for the solver
function model(p,g){const n=g.V.length,must=new Uint8Array(n),bead=Array(n).fill(null);for(const v of p.must||[])must[v]=1;
  for(const[v,b]of p.beads||[]){const l=g.ve[v],o=[];for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++)if(straight(g,v,l[i],l[j])===(b==="w"))o.push([l[i],l[j]]);bead[v]=o}
  return{p,g,must,bead,E:g.E.length,ways:p.two?2:1,an:p.an||null}}
// All consequences of the state s, written into s. false: contradiction.
// lvl 1: numbers, corners and no way closed too early · lvl 2: also inside and outside. dirty: edges changed since the last call (none: look at everything)
function prop(m,s,lvl,dirty){const{p,g}=m,cl=p.cl,VQ=[],CQ=[],vq=new Uint8Array(g.V.length),cq=new Uint8Array(g.C.length);
  const touch=e=>{for(const v of g.E[e])if(!vq[v]){vq[v]=1;VQ.push(v)}for(const c of g.ec[e])if(!cq[c]&&cl[c]!=null){cq[c]=1;CQ.push(c)}};
  const set=(e,v)=>{s[e]=v;touch(e)};
  if(dirty)dirty.forEach(touch);else{for(let v=0;v<vq.length;v++){vq[v]=1;VQ.push(v)}for(let c=0;c<cq.length;c++)if(cl[c]!=null){cq[c]=1;CQ.push(c)}}
  for(;;){
    while(VQ.length||CQ.length){
      if(VQ.length){const v=VQ.pop(),l=g.ve[v];vq[v]=0;let a=0,u=0;for(const e of l)if(s[e]===1)a++;else if(s[e]<0)u++;
        if(a>2||a===1&&!u||m.must[v]&&a+u<2)return false;
        if(u){const all=a===2?0:a===1&&u===1?1:a===0&&u===1?0:m.must[v]&&a+u===2?1:-1;if(all>=0)for(const e of l)if(s[e]<0)set(e,all)}
        const b=m.bead[v];if(b){const ok=b.filter(o=>l.every(e=>s[e]<0||(s[e]===1)===o.includes(e)));if(!ok.length)return false;
          for(const e of l)if(s[e]<0){const k=ok.filter(o=>o.includes(e)).length;if(k===ok.length)set(e,1);else if(!k)set(e,0)}}}
      else{const c=CQ.pop(),l=g.C[c].e,k=cl[c];cq[c]=0;let a=0,u=0;for(const e of l)if(s[e]===1)a++;else if(s[e]<0)u++;
        if(a>k||a+u<k)return false;
        if(u){if(a===k){for(const e of l)if(s[e]<0)set(e,0)}else if(a+u===k)for(const e of l)if(s[e]<0)set(e,1)}}}
    let ch=false;
    // Pieces of the way: q = piece of a corner. Closing a piece is only allowed when nothing else is left
    {const q=g.V.map((_,i)=>i),f=x=>{while(q[x]!==x)x=q[x]=q[q[x]];return x};let cl0=0;const pc=new Set();
      for(let e=0;e<m.E;e++)if(s[e]===1){const a=f(g.E[e][0]),b=f(g.E[e][1]);if(a===b)cl0++;else q[a]=b}
      if(cl0>m.ways)return false;
      for(let e=0;e<m.E;e++)if(s[e]===1)pc.add(f(g.E[e][0]));
      if(cl0===m.ways){if(pc.size>m.ways)return false;for(let e=0;e<m.E;e++)if(s[e]<0){set(e,0);ch=true}}
      else if(cl0===m.ways-1&&pc.size)for(let e=0;e<m.E;e++)if(s[e]<0&&f(g.E[e][0])===f(g.E[e][1])){
        const t=s.slice();t[e]=1;if(pc.size!==m.ways||!solved(p,g,t)){set(e,0);ch=true}}}
    if(ch)continue;
    // Inside and outside: an edge of the way separates, a cross joins (union-find with parity, the last node is the outside)
    if(lvl>1||m.an){const n=g.C.length,q=Array.from({length:n+1},(_,i)=>i),d=new Uint8Array(n+1),
        f=x=>{let r=x,o=0;while(q[r]!==r){o^=d[r];r=q[r]}while(q[x]!==x){const y=q[x],k=d[x];q[x]=r;d[x]=o;o^=k;x=y}return r},
        un=(a,b,k)=>{const x=f(a),y=f(b),i=a===x?0:d[a],j=b===y?0:d[b];if(x===y)return(i^j)===k;q[x]=y;d[x]=i^j^k;return true};
      for(const[c,k]of m.an||[])if(!un(c,n,k==="s"?1:0))return false;
      for(let e=0;e<m.E;e++)if(s[e]>=0){const c=g.ec[e];if(!un(c[0],c.length>1?c[1]:n,s[e]))return false}
      for(let e=0;e<m.E;e++)if(s[e]<0){const c=g.ec[e],a=c[0],b=c.length>1?c[1]:n,x=f(a),y=f(b);if(x===y){set(e,(a===x?0:d[a])^(b===y?0:d[b]));ch=true}}}
    if(!ch)return true}}
const start=m=>{const s=new Int8Array(m.E).fill(-1);for(const e of m.p.off||[])s[e]=0;return s};
// Solve by logic alone. Every step is forced, so a result is the only solution; null: this level is not enough.
// lvl 3: try both values of an edge, a contradiction decides it
function logic(m,lvl){const s=start(m);if(!prop(m,s,lvl))return null;
  if(lvl>2)for(let e=0,n=0;n<=m.E;e=(e+1)%m.E,n++){if(s[e]>=0)continue;
    for(const v of[1,0]){const t=s.slice();t[e]=v;if(!prop(m,t,2,[e])){s[e]=1-v;if(!prop(m,s,2,[e]))return null;n=0;break}}}
  return s.includes(-1)?null:s}
// How far one has to think ahead: always the shortest chain that ends in a contradiction, their lengths added up. null: not solvable this way
function chain(m){const s=start(m);let sum=0;if(!prop(m,s,2))return null;
  while(s.includes(-1)){let b=null;for(let e=0;e<m.E;e++)if(s[e]<0)for(const v of[1,0]){const t=s.slice();t[e]=v;if(prop(m,t,2,[e]))continue;let n=0;for(let i=0;i<m.E;i++)if(t[i]!==s[i])n++;if(!b||n<b[0])b=[n,e,v]}
    if(!b)return null;sum+=b[0];s[b[1]]=1-b[2];if(!prop(m,s,2,[b[1]]))return null}
  return sum}
// Independent of logic(): number of solutions by search, stops at lim
function count(m,lim){let n=0;const go=(s,d)=>{if(!prop(m,s,2,d))return;const e=s.indexOf(-1);if(e<0){if(solved(m.p,m.g,s))n++;return}
    for(const v of[1,0]){if(n>=lim)return;const t=s.slice();t[e]=v;go(t,[e])}};go(start(m));return n}
// ---- Generator ----
const border=(g,S)=>g.ec.map(c=>(c.length===2?S[c[0]]!==S[c[1]]:S[c[0]])?1:0);
// A winding area, grown cell by cell: cells that would make it wide are mostly skipped
function area(g,r,fill,thin,two){const N=g.C.length,S=Array(N).fill(false),nb=g.C.map((c,i)=>c.e.flatMap(e=>g.ec[e].filter(d=>d!==i)));
  const grow=(st,goal,L)=>{S[st]=true;if(loops(g,border(g,S))!==L){S[st]=false;return 0}
    const mine=[st];let n=1,bad=0;while(n<goal&&bad<20*N){const c=mine[Math.floor(r()*n)],f=nb[c].filter(d=>!S[d]);if(!f.length){bad++;continue}
      const d=f[Math.floor(r()*f.length)],k=nb[d].filter(x=>S[x]).length;if(k>1&&r()<thin){bad++;continue}
      S[d]=true;if(loops(g,border(g,S))!==L){S[d]=false;bad++;continue}mine.push(d);n++}return n};
  if(!two)grow(Math.floor(r()*N),N*fill,1);
  else{grow(Math.floor(r()*N),N*fill*.55,1);let k=0;for(const c of shuffle([...Array(N).keys()],r))if(!S[c]&&!nb[c].some(d=>S[d])){k=grow(c,N*fill*.45,2);if(k)break}if(k<Math.max(3,N*.1))return null}
  return S}
// Share of numbers that stays at least
const KEEP={leicht:.6,mittel:.42,schwer:0},LVL={leicht:1,mittel:2,schwer:3};
function dominoes(w,h,n,r){const used=new Set(),B=[];for(const c of shuffle([...Array(w*h).keys()],r)){if(B.length>=n)break;const hz=r()<.5,d=hz?c+1:c+w;if(hz?c%w>w-2:c>=w*(h-1))continue;if(used.has(c)||used.has(d))continue;used.add(c);used.add(d);B.push([c,d])}return B}
// The same on honeycombs: n = share of the cells. Large combs never touch, otherwise one could not see which two belong together
function pairs(g,n,r){const used=new Set(),B=[],nb=x=>g.C[x].e.flatMap(e=>g.ec[e]);for(const c of shuffle(g.ec.filter(c=>c.length>1),r)){if(B.length>=Math.round(g.C.length*n))break;if(c.some(x=>used.has(x)))continue;c.forEach(x=>nb(x).forEach(y=>used.add(y)));B.push(c.slice().sort((a,b)=>a-b))}return B}
// One puzzle with exactly one solution that logic of this level finds. The same seed gives the same puzzle, unless limit is set:
// then taking numbers away ends after that many ms (large hard boards)
// "Extrem": more hints make a puzzle easier here, so hints that are not needed go, and "Schwer" takes the hardest of the puzzles found within limit ms
function generate(mode,size,lv,seed,limit){if(!MIX[mode]||lv!=="schwer"||!limit)return one(mode,size,lv,seed,limit);
  const t0=Date.now();let top=null,v=-1,long=0;for(let j=0;j<40&&(!top||Date.now()-t0+long*.6<limit);j++){const t=Date.now(),p=one(mode,size,lv,seed+j*7919,limit*(size[0]*size[1]>90?.9:.5)),c=p?chain(model(p,board(p))):null;if(c!==null&&c>v){v=c;top=p}long=Math.max(long,Date.now()-t);if(j>3&&!top)break}
  return top}
function one(mode,size,lv,seed,limit){const t0=Date.now(),r=rng(seed),two=has(mode,"two");
  // Very small boards don't always give the exact level: after 50 attempts a neighbouring one is good enough
  for(let k=0;k<150;k++){const near=k>=50,lvl=near?Math.max(2,LVL[lv]):LVL[lv],p={mode,size};if(has(mode,"gross"))p.big=has(mode,"waben")?pairs(hexes(...size),.16,r):dominoes(size[0],size[1],Math.round(size[0]*size[1]*.14),r);if(two)p.two=1;
    const g=board(p),nc=g.C.length;let S=null,best=1e9;
    // Of several ways the one that leaves the fewest cells untouched. Small boards sometimes need untouched cells
    // to be solvable by counting, so after a few attempts any way will do
    for(let j=k<8?14:k<25?4:1;j>0;j--){const T=area(g,r,two?.62:.56,k<8?.95:.85,two);if(!T||T.filter(x=>x).length<nc*.38)continue;const b=border(g,T);if(loops(g,b)!==(two?2:1))continue;
      const z=g.C.filter(c=>c.e.every(e=>!b[e])).length;if(z<best){best=z;S=T}}
    if(!S)continue;const sv=border(g,S);p.sv=sv;p.cl=g.C.map((_,c)=>sides(g,sv,c));
    const vs=shuffle(g.V.map((_,v)=>v).filter(v=>g.ve[v].some(e=>sv[e])),r);
    if(has(mode,"station"))p.must=vs.slice(0,Math.round(nc*.14));
    if(has(mode,"perlen")){const l={w:[],b:[]},q=Math.round(nc*.09);for(const v of vs)if(g.ve[v].length===4){const[a,b]=g.ve[v].filter(e=>sv[e]);l[straight(g,v,a,b)?"w":"b"].push([v,straight(g,v,a,b)?"w":"b"])}p.beads=[...l.w.slice(0,q),...l.b.slice(0,q)]}
    if(has(mode,"bau"))p.off=shuffle(sv.map((v,e)=>v?-1:e).filter(e=>e>=0),r).slice(0,Math.round(nc*.2));
    const ord=shuffle([...Array(nc).keys()],r);
    if(has(mode,"tiere")){const q=Math.round(nc*.1),l={s:0,w:0};p.an=[];for(const c of ord){const t=S[c]?"s":"w";if(l[t]<q){l[t]++;p.an.push([c,t]);p.cl[c]=null}}}
    let m=model(p,g);if(!logic(m,lvl))continue;
    if(MIX[mode]&&lvl>1)for(const k of["an"])if(p[k]){const lo=Math.max(2,Math.round(nc*.08));for(const h of shuffle(p[k].slice(),r)){if(p[k].length<=lo)break;const old=p[k];p[k]=old.filter(x=>x!==h);if(!logic(model(p,g),lvl))p[k]=old}}
    m=model(p,g);
    // Take numbers away as long as the level can still solve it, most of the zeros first
    const o=ord.filter(c=>p.cl[c]!=null),z=o.filter(c=>!p.cl[c]);z.splice(0,Math.ceil(z.length*.25));let n=o.length;const min=nc*KEEP[lv];
    for(const c of z.concat(o.filter(c=>!z.includes(c)))){
      // Mittel goes on until counting alone is no longer enough
      if(n<=min&&(lvl!==2||m.an||!logic(m,1)))break;
      if(limit&&Date.now()-t0>limit&&!logic(m,2))break;
      const v=p.cl[c];p.cl[c]=null;if(logic(m,lvl))n--;else p.cl[c]=v}
    if(!near&&lvl>1&&(lvl>2||!m.an)&&logic(m,lvl-1))continue;
    return p}
  return null}
return{has,chain,board,generate,model,logic,count,solved,inside,sides,loops,rng}})();
if(typeof module!=="undefined"&&module.exports)module.exports=RW;
