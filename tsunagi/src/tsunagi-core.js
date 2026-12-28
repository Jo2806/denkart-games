// Tsunagi: boards, solver and generator, without any drawing.
// Board g: n cells with K directions each (clockwise from the right) · g.nb[c][d] neighbour or -1 · g.ce[c][d] edge or -1 · g.E [cell,dir,cell,dir] · g.P [x,y] centre · g.W, g.H
// Puzzle p: mode, size, t (per cell the cables in the start position, each a bit mask of directions; two cables only at crossings), sv (turns to the solution per cell),
//   srv [cell] servers · own (Zwei Netze: net per computer) · walls [edge] · dio [[edge,0|1]] one way from the first (0) or second (1) cell · radio [[cell,cell]] · pair [[cell,cell]] turn together · fix [cell] screwed down
// Solved: every cable is connected to a server, with two nets each computer to its own. The number of cables leaves no room for loops or loose ends then.
const NW=(()=>{
// Group "Extrem" (Jo, 2026-12-28): types that combine the rules of others. has(mode, rule) asks for a rule, never compare the mode itself
const MIX={fernfunk:["randlos","funk"],kurvenwaben:["kreuz","waben"],doppelnetz:["kreuz","zwei"]},has=(m,r)=>m===r||!!MIX[m]&&MIX[m].includes(r);
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// Do two cables on a hexagon cross?
const crossed=(a,b)=>{const d=[0,1,2,3,4,5].filter(d=>(a|b)>>d&1);return(a>>d[0]&1)===(a>>d[2]&1)};
const bits=m=>{let n=0;for(;m;m&=m-1)n++;return n},turn=(m,r,K)=>(m<<r|m>>K-r)&(1<<K)-1;
function board(p){const[w,h]=p.size,hex=has(p.mode,"waben"),wrap=has(p.mode,"randlos"),K=hex?6:4,P=[],at=new Map(),nb=[],ce=[],E=[];
  for(let y=0;y<h;y++)for(let x=0;x<w-(hex?y&1:0);x++){at.set(x+","+y,P.length);P.push(hex?[x+(y&1)/2+.5,y*Math.sqrt(3)/2+1/Math.sqrt(3)]:[x+.5,y+.5]);nb.push([])}
  for(const[k,c]of at){const[x,y]=k.split(",").map(Number),o=y&1?1:0,D=hex?[[1,0],[o,1],[o-1,1],[-1,0],[o-1,-1],[o,-1]]:[[1,0],[0,1],[-1,0],[0,-1]];
    D.forEach(([a,b],d)=>{let X=x+a,Y=y+b;if(wrap){X=(X+w)%w;Y=(Y+h)%h}const q=at.get(X+","+Y);nb[c][d]=q===undefined?-1:q})}
  nb.forEach((l,c)=>{ce[c]=ce[c]||Array(K).fill(-1);l.forEach((q,d)=>{if(q<0||ce[c][d]>=0)return;const b=(d+K/2)%K;ce[q]=ce[q]||Array(K).fill(-1);ce[c][d]=ce[q][b]=E.length;E.push([c,d,q,b])})});
  return{n:P.length,K,P,nb,ce,E,W:w,H:hex?(h-1)*Math.sqrt(3)/2+2/Math.sqrt(3):h,hex,wrap}}
// Net each cable is connected to: per cell and cable the number of the server or -1 (with a one-way arrow the data only runs along it)
function light(p,g,rot){const K=g.K,T=p.t.map((l,c)=>l.map(m=>turn(m,rot[c]%K,K))),L=T.map(l=>l.map(()=>-1)),W=new Set(p.walls||[]),D=new Map(p.dio||[]),R=new Map((p.radio||[]).flatMap(([a,b])=>[[a,b],[b,a]]));
  p.srv.forEach((s,i)=>{if(L[s][0]>=0)return;L[s][0]=i;const q=[[s,0]];while(q.length){const[c,j]=q.pop();const go=(a,b)=>{if(L[a][b]<0){L[a][b]=i;q.push([a,b])}};if(R.has(c))go(R.get(c),0);
    for(let d=0;d<K;d++)if(T[c][j]>>d&1){const e=g.ce[c][d],o=g.nb[c][d];if(e<0||W.has(e))continue;const b=(d+K/2)%K,k=T[o].findIndex(m=>m>>b&1);if(k<0)continue;if(D.has(e)&&g.E[e][D.get(e)*2]!==c)continue;go(o,k)}}});return{T,L}}
function solved(p,g,rot){const{T,L}=light(p,g,rot);if(L.some(l=>l.includes(-1)))return false;if(p.own)for(const[c,i]of p.own)if(L[c][0]!==i)return false;
  // Two nets must not touch
  if(p.srv.length>1)for(const[a,d,b,f]of g.E){const x=T[a].findIndex(m=>m>>d&1),y=T[b].findIndex(m=>m>>f&1);if(x>=0&&y>=0&&L[a][x]!==L[b][y])return false}return true}
// ---- Solver ---- state: D = possible turns per cell (bit mask), s = edges (-1 open, 0 none, 1 cable)
function model(p,g){const K=g.K,all=p.t.map(l=>l.reduce((a,b)=>a|b,0)),rt=all.map(m=>Array.from({length:K},(_,r)=>turn(m,r,K))),pr=new Map((p.pair||[]).flatMap(([a,b])=>[[a,b],[b,a]])),
    dbl=p.t.map(l=>l.length>1),id=p.t.map((l,c)=>l.length>1?rt[c].map((_,r)=>{const a=turn(l[0],r,K),b=turn(l[1],r,K);return Math.min(a,b)*64+Math.max(a,b)}):rt[c]),nd=[];let N=0;for(let c=0;c<g.n;c++){nd.push(Array.from({length:K},(_,d)=>dbl[c]?N+d:N));N+=dbl[c]?K:1}
  const lab=new Map();p.srv.forEach((s,i)=>lab.set(nd[s][0],i));(p.own||[]).forEach(([c,i])=>lab.set(nd[c][0],i));
  return{p,g,K,rt,id,pr,dbl,nd,N,lab,dio:new Map(p.dio||[]),two:p.srv.length>1,full:(1<<K)-1}}
function start(m){const{p,g}=m,D=Array(g.n).fill(m.full),s=new Int8Array(g.E.length).fill(-1);for(const c of p.fix||[])D[c]=1;for(const e of p.walls||[])s[e]=0;return{D,s}}
// Are the turns that are left all the same picture (a straight cable looks the same after half a turn)?
const decided=(m,D,c)=>{let v=-1;for(let r=0;r<m.K;r++)if(D[c]>>r&1){if(v<0)v=m.id[c][r];else if(v!==m.id[c][r])return false}return true};
// All consequences; false: contradiction. lvl 1: borders and neighbours · lvl 2: also no loops, nothing cut off, nets apart, arrows · lvl 3: also no turn that would cut something off
function prop(m,S,lvl,dirty){const{p,g,K,rt,pr,nd}=m,{D,s}=S,Q=dirty||[...Array(g.n).keys()],inQ=new Uint8Array(g.n);for(const c of Q)inQ[c]=1;
  const add=c=>{if(!inQ[c]){inQ[c]=1;Q.push(c)}},set=(e,v)=>{s[e]=v;add(g.E[e][0]);add(g.E[e][2])};
  for(;;){
    while(Q.length){const c=Q.pop();inQ[c]=0;let on=0,off=0,N=0,a=m.full,o=0;for(let d=0;d<K;d++){const e=g.ce[c][d];if(e<0||s[e]===0)off|=1<<d;else if(s[e]===1)on|=1<<d}
      for(let r=0;r<K;r++)if(D[c]>>r&1){const x=rt[c][r];if((x&on)===on&&!(x&off)){N|=1<<r;a&=x;o|=x}}
      if(!N)return false;if(N!==D[c]){D[c]=N}
      if(pr.has(c)){const b=pr.get(c),z=D[b]&N;if(!z)return false;if(z!==D[b]){D[b]=z;add(b)}if(z!==N){D[c]=z;add(c)}}
      for(let d=0;d<K;d++){const e=g.ce[c][d];if(e>=0&&s[e]<0){if(a>>d&1)set(e,1);else if(!(o>>d&1))set(e,0)}}}
    if(lvl<2)return true;let ch=false;
    // Joined pieces with their net (label)
    const q=Int32Array.from({length:m.N},(_,i)=>i),lb=new Int8Array(m.N).fill(-1);for(const[v,i]of m.lab)lb[v]=i;
    const f=x=>{while(q[x]!==x)x=q[x]=q[q[x]];return x},un=(a,b)=>{a=f(a);b=f(b);if(a===b)return false;if(m.two&&lb[a]>=0&&lb[b]>=0&&lb[a]!==lb[b])return false;q[a]=b;if(lb[a]>=0)lb[b]=lb[a];return true};
    for(const[a,b]of p.radio||[])if(!un(nd[a][0],nd[b][0]))return false;
    const und=[],dead=new Uint8Array(m.N);for(let c=0;c<g.n;c++)if(m.dbl[c]){if(decided(m,D,c)){let r=0;while(!(D[c]>>r&1))r++;for(const x of p.t[c]){const y=turn(x,r,K);const l=[];for(let d=0;d<K;d++)if(y>>d&1)l.push(nd[c][d]);if(!un(l[0],l[1]))return false}
      // On a hexagon two sides stay without a cable
      for(let d=0;d<K;d++)if(!(rt[c][r]>>d&1))dead[nd[c][d]]=1}else und.push(c)}
    for(let e=0;e<s.length;e++)if(s[e]===1){const[a,d,b,h]=g.E[e];if(!un(nd[a][d],nd[b][h]))return false}
    const op=new Int32Array(m.N);
    for(let e=0;e<s.length;e++)if(s[e]<0){const[a,d,b,h]=g.E[e],x=f(nd[a][d]),y=f(nd[b][h]);if(x===y||m.two&&lb[x]>=0&&lb[y]>=0&&lb[x]!==lb[y]){set(e,0);ch=true}else{op[x]++;op[y]++}}
    for(const c of und){for(let r=0;r<K;r++)if(D[c]>>r&1)for(const x of p.t[c]){const y=turn(x,r,K),l=[];for(let d=0;d<K;d++)if(y>>d&1)l.push(f(nd[c][d]));if(l[0]===l[1]||m.two&&lb[l[0]]>=0&&lb[l[1]]>=0&&lb[l[0]]!==lb[l[1]]){D[c]&=~(1<<r);ch=true;add(c)}}
      if(!D[c])return false;for(let d=0;d<K;d++)op[f(nd[c][d])]++}
    if(ch)continue;
    // Nothing may be cut off
    {const R=[];for(let i=0;i<m.N;i++)if(f(i)===i&&!dead[i])R.push(i);if(R.length>1)for(const r of R)if(!op[r]&&(!m.two||lb[r]<0))return false;if(m.two)for(const r of R)if(!op[r]&&!p.srv.some(x=>f(nd[x][0])===r))return false;
      // A cell whose turn would close a piece that is not finished yet
      if(lvl>2&&R.length>m.p.srv.length)for(let c=0;c<g.n;c++)if(!m.dbl[c]&&D[c]&D[c]-1){for(let r=0;r<K;r++)if(D[c]>>r&1){const x=rt[c][r],set1=new Set([f(nd[c][0])]);let far=0;for(let d=0;d<K;d++)if(x>>d&1){const o=g.nb[c][d];set1.add(f(nd[o][(d+K/2)%K]));}
          for(const z of set1)far+=op[z];
          // open ends that vanish with this turn: all open edges at c, and those of a neighbour that is an end piece
          let own=0;const seen=new Set();for(let d=0;d<K;d++){const e=g.ce[c][d];if(e<0||s[e]>=0)continue;own++;const o=g.nb[c][d],b=(d+K/2)%K,z=f(nd[o][b]);if(set1.has(z))own++;
            if(x>>d&1&&!m.dbl[o]&&bits(rt[o][0])===1&&!seen.has(o)){seen.add(o);for(let j=0;j<K;j++){const h=g.ce[o][j];if(h>=0&&s[h]<0&&j!==b&&g.nb[o][j]!==c){own++;if(set1.has(f(nd[g.nb[o][j]][(j+K/2)%K])))own=-99}}}}
          if(own>=0&&far-own<=0&&!(m.two&&p.srv.some(v=>set1.has(f(nd[v][0]))))&&set1.size<R.length){D[c]&=~(1<<r);ch=true;add(c)}}
        if(!D[c])return false}}
    // Arrows: data runs away from the server, so from its piece no cable may leave against an arrow
    if(m.dio.size){const in0=x=>p.srv.some(v=>f(nd[v][0])===f(x));for(const[e,w]of m.dio)if(s[e]<0){const[a,d,b,h]=g.E[e],fr=w?nd[b][h]:nd[a][d],to=w?nd[a][d]:nd[b][h];if(in0(to)&&!in0(fr)){set(e,0);ch=true}}
      const par=new Int32Array(g.n).fill(-2),st=[...p.srv];for(const v of st)par[v]=-1;while(st.length){const c=st.pop();for(let d=0;d<K;d++){const e=g.ce[c][d];if(e<0||s[e]!==1||par[g.nb[c][d]]!==-2)continue;if(m.dio.has(e)&&g.E[e][m.dio.get(e)*2]!==c)return false;par[g.nb[c][d]]=c;st.push(g.nb[c][d])}}}
    if(!ch)return true}}
const open=(m,S)=>{const l=[];for(let c=0;c<m.g.n;c++)if(D1(S.D[c])&&!decided(m,S.D,c))l.push(c);return l},D1=x=>x&x-1;
// logic.steps: how often it had to think ahead (level 4).
// Solve by logic alone. Every step is forced, so nothing open means exactly one solution. Returns the open cells, null: contradiction
function logic(m,lvl){let G=0;const S=start(m);if(!prop(m,S,Math.min(lvl,3)))return null;
  if(lvl>3)for(let again=true;again;){again=false;for(const c of open(m,S)){for(let r=0;r<m.K;r++)if(S.D[c]>>r&1&&D1(S.D[c])){const T={D:S.D.slice(),s:S.s.slice()};T.D[c]=1<<r;
      if(!prop(m,T,3,[c])){G++;S.D[c]&=~(1<<r);if(!prop(m,S,3,[c]))return null;again=true}}}}
  logic.steps=G;return open(m,S)}
// Independent check: number of solutions by search and solved(), stops at lim
function count(m,lim){let n=0;const go=(S,d)=>{if(!prop(m,S,1,d))return;const o=open(m,S);if(!o.length){const rot=S.D.map(x=>{let r=0;while(!(x>>r&1))r++;return r});if(solved(m.p,m.g,rot))n++;return}
    const c=o[0],seen=new Set();for(let r=0;r<m.K&&n<lim;r++)if(S.D[c]>>r&1){const k=m.id[c][r];if(seen.has(k)&&!m.pr.has(c))continue;seen.add(k);const T={D:S.D.slice(),s:S.s.slice()};T.D[c]=1<<r;go(T,[c])}};go(start(m));return n}
// ---- Generator ----
const LVL={leicht:1,mittel:2,schwer:4};
// Variants whose own rule only counts from level 2 on
const RULE2={einbahn:1,zwei:1,funk:1,kreuz:1,randlos:1};
function generate(mode,size,lv,seed,opt){opt=opt||{};const r=rng(seed),pick=a=>a[Math.floor(r()*a.length)];
  let top=null,tries=0;const t0=Date.now();for(let k=0;k<200;k++){const p={mode,size},g=board(p),K=g.K,n=g.n,lvl=Math.max(LVL[lv],Object.keys(RULE2).some(x=>has(mode,x))?2:1);
    const rot=Array.from({length:n},()=>1+Math.floor(r()*(K-1))),virt=[],cap=Array(n).fill(g.hex?4:3),keep=new Set(),ban=new Set(),X=new Map(),used=new Set();
    const take=f=>{for(let j=0;j<300;j++){const c=Math.floor(r()*n);if(!used.has(c)&&(!f||f(c))){used.add(c);return c}}return -1},far=(a,b)=>Math.hypot(g.P[a][0]-g.P[b][0],g.P[a][1]-g.P[b][1]),mid=(a,b)=>Math.abs(g.P[a][0]-g.W/2)<=g.W*b&&Math.abs(g.P[a][1]-g.H/2)<=g.H*b;
    p.srv=[take(c=>mid(c,.25))];if(has(mode,"zwei")){const a=p.srv[0]=take(c=>g.P[c][1]<g.H*.45),b=take(c=>g.P[c][1]>g.H*.55&&far(a,c)>=g.H*.4);if(b<0)continue;p.srv.push(b);virt.push([a,b])}
    if(has(mode,"funk")){p.radio=[];for(let i=0;i<Math.max(1,Math.round(n/30));i++){const a=take(),b=take(c=>far(a,c)>Math.min(g.W,g.H)*.45);if(b<0)break;p.radio.push([a,b]);cap[a]=cap[b]=1;virt.push([a,b])}}
    if(has(mode,"gekoppelt")){p.pair=[];for(let i=0;i<Math.round(n*.11);i++){const a=take(),b=take();if(b<0)break;p.pair.push([a,b]);rot[b]=rot[a]}}
    if(has(mode,"firewall"))p.walls=shuffle(g.E.map((_,e)=>e),r).slice(0,Math.round(g.E.length*.13)),p.walls.forEach(e=>ban.add(e));
    // opt.x: share of cells with two cables ("Kurven und Brücken" since 2026-12-27), they may lie side by side. Without it the sparse way of before,
    // which older daily puzzles and the examples need
    // A bridge looks the same in every position, there is nothing to turn. So only one in ten of these cells is one, at least one per board (Jo, 2026-12-27)
    const maxB=opt.x?Math.max(1,Math.round(n*opt.x*.1)):0,bridges=()=>[...X.values()].filter(t=>t[0]===5).length;
    // Hexagons: two cables take four of the six sides, no cable reaches the other two. One in ten of these cells is a bridge (two straight cables)
    const U=c=>X.get(c)[0]|X.get(c)[1];
    if(has(mode,"kreuz")&&g.hex){const lk=new Map(),F=x=>{while(lk.has(x))x=lk.get(x);return x},dg=Array(n).fill(0),nd=(c,d)=>X.has(c)?c+n*(X.get(c)[0]>>d&1?1:2):c,want=Math.round(n*opt.x),sh=[],br=[[9,18],[9,36],[18,36]],nb=Math.max(1,Math.round(want*.1));
      for(let a=0;a<63;a++)if(bits(a)===2)for(let b=a+1;b<63;b++)if(bits(b)===2&&!(a&b)&&!crossed(a,b))sh.push([a,b]);
      for(const c of shuffle([...Array(n).keys()].filter(c=>!used.has(c)&&g.nb[c].filter(o=>o>=0).length>3),r)){if(X.size>=want)break;
        const fit=shuffle((X.size<nb?br:sh).slice(),r).filter(([a,b])=>g.nb[c].every((o,d)=>{const u=(a|b)>>d&1;if(o<0)return!u;return X.has(o)?(U(o)>>(d+3)%6&1)===u:!u||dg[o]<3}));
        for(const t of fit.slice(0,4)){X.set(c,t);lk.clear();let ok=true;for(const e of new Set([...X.keys()].flatMap(v=>g.ce[v].filter((_,d)=>U(v)>>d&1)))){const[a,d,b,h]=g.E[e],u=F(nd(a,d)),v=F(nd(b,h));if(u===v){ok=false;break}lk.set(u,v)}
          if(!ok){X.delete(c);continue}
          used.add(c);g.ce[c].forEach((e,d)=>{if(e<0)return;if(U(c)>>d&1){keep.add(e);dg[g.nb[c][d]]++}else ban.add(e)});break}}}
    else if(has(mode,"kreuz")&&opt.x){const lk=new Map(),F=x=>{while(lk.has(x))x=lk.get(x);return x},dg=Array(n).fill(0),nd=(c,d)=>X.has(c)?c+n*(X.get(c)[0]>>d&1?1:2):c,want=Math.round(n*opt.x);
      for(const c of shuffle([...Array(n).keys()].filter(c=>!used.has(c)&&g.nb[c].every(o=>o>=0)),r)){if(X.size>=want)break;const o=g.nb[c],sv=[...X.entries()];if(o.some(q=>!X.has(q)&&dg[q]>=2))continue;
        X.set(c,bridges()<maxB?[5,10]:pick([[3,12],[6,9]]));lk.clear();const E=new Set([...X.keys()].flatMap(v=>g.ce[v]));let ok=true;for(const e of E){const[a,d,b,h]=g.E[e],u=F(nd(a,d)),v=F(nd(b,h));if(u===v){ok=false;break}lk.set(u,v)}
        if(!ok){X.clear();for(const[k,v]of sv)X.set(k,v);continue}
        used.add(c);o.forEach(q=>dg[q]++);g.ce[c].forEach(e=>keep.add(e))}}
    else if(has(mode,"kreuz")){for(let i=0;i<Math.round(n*.1);i++){const c=take(c=>g.nb[c].every(o=>o>=0&&!X.has(o)));if(c<0)break;X.set(c,r()<.4?[5,10]:pick([[3,12],[6,9]]));g.ce[c].forEach(e=>keep.add(e))}}
    const dset=has(mode,"einbahn")?shuffle(g.E.map((_,e)=>e),r).slice(0,Math.round(g.E.length*.2)):[];
    if(opt.fix||has(mode,"randlos")){p.fix=[p.srv[0]];const q=Math.round(n*(opt.fix||(lv==="leicht"?.12:lv==="mittel"?.08:.05)));while(p.fix.length<q){const c=take();if(c<0)break;p.fix.push(c)}p.fix.forEach(c=>rot[c]=0)}
    // Spanning tree over the nodes (a crossing has one node per cable)
    const node=(c,d)=>X.has(c)?c+n*(X.get(c)[0]>>d&1?1:2):c,ends=e=>{const[a,d,b,f]=g.E[e];return[node(a,d),node(b,f)]};
    const q=new Map(),f=x=>{while(q.has(x)&&q.get(x)!==x)x=q.get(x);return x},deg=Array(n).fill(0),on=new Uint8Array(g.E.length);let bad=false;
    const clear=()=>{q.clear();for(const[a,b]of virt)q.set(f(a),f(b))};
    const join=e=>{const[a,b]=ends(e).map(f);if(a===b)return false;q.set(a,b);on[e]=1;deg[g.E[e][0]]++;deg[g.E[e][2]]++;return true};
    for(const[a,b]of virt){const x=f(a),y=f(b);if(x===y)bad=true;q.set(x,y)}for(const e of keep)if(!join(e))bad=true;if(bad)continue;
    const okc=(c,x)=>X.has(c)||deg[c]+x<=cap[c];for(let c=0;c<n;c++)if(!okc(c,0))bad=true;if(bad)continue;
    for(const e of shuffle(g.E.map((_,e)=>e),r))if(!on[e]&&!ban.has(e)&&okc(g.E[e][0],1)&&okc(g.E[e][2],1))join(e);
    // With many crossings the caps often leave parts apart: join them anyway, then move cables away from cells that have too many
    if(opt.x){for(const e of shuffle(g.E.map((_,e)=>e),r))if(!on[e]&&!ban.has(e))join(e);
      for(let i=0;i<n*3;i++){const c=deg.findIndex((_,c)=>!okc(c,0));if(c<0)break;const l=g.ce[c].filter(e=>e>=0&&on[e]&&!keep.has(e));if(!l.length)break;const x=pick(l);on[x]=0;deg[g.E[x][0]]--;deg[g.E[x][2]]--;
        clear();for(let e=0;e<on.length;e++)if(on[e]){const[a,b]=ends(e).map(f);q.set(a,b)}
        const z=shuffle(g.E.map((_,e)=>e),r).filter(e=>!on[e]&&e!==x&&f(ends(e)[0])!==f(ends(e)[1])),y=z.find(e=>okc(g.E[e][0],1)&&okc(g.E[e][2],1));join(y===undefined?z.length?z[0]:x:y)}
      if(deg.some((_,c)=>!okc(c,0)))continue}
    const nodes=n+X.size,cnt=on.reduce((a,b)=>a+b,0);if(cnt+virt.length!==nodes-1)continue;
    const okAll=()=>deg.every(d=>d>0);if(!okAll())continue;
    // Path between two nodes in the tree (list of edges), to exchange one edge for another
    const path=(a,b)=>{const pr=new Map([[a,null]]),st=[a];while(st.length){const x=st.pop();if(x===b)break;const c=x%n;for(let d=0;d<K;d++){const e=g.ce[c][d];if(e<0||!on[e]||node(c,d)!==x)continue;const y=ends(e)[ends(e)[0]===x?1:0];if(!pr.has(y)){pr.set(y,[x,e]);st.push(y)}}for(const[u,v]of virt){const y=u===x?v:v===x?u:-1;if(y>=0&&!pr.has(y)){pr.set(y,[x,-1]);st.push(y)}}}
      const l=[];for(let x=b;pr.get(x);x=pr.get(x)[0])l.push(pr.get(x)[1]);return l};
    // Two curves (A-B, C-D) are clear only if the rest of the net links two sides next to each other: then turning the cell closes a loop.
    // If it links opposite sides, both positions work. And the link may only run through curves that are clear already, so that the player can
    // settle one after the other. Links that don't fit are laid another way before the search starts. twin() lists the curves that are not clear
    if(opt.x&&!g.hex){const twin=()=>{let l=[];for(const[c,t]of X)if(t[0]!==5){const w=path(c+n,c+2*n),v=new Set();for(const e of w)if(e>=0)for(const i of[0,2]){const o=g.E[e][i];if(o!==c&&X.has(o)&&X.get(o)[0]!==5)v.add(o)}
          l.push([c,(g.ce[c].indexOf(w[0])+g.ce[c].indexOf(w[w.length-1]))%2===0,v])}
        const left=new Set(l.map(a=>a[0]));for(let ch=true;ch;){ch=false;l=l.filter(([c,x,v])=>{if(x||[...v].some(o=>left.has(o)))return true;left.delete(c);ch=true;return false})}return[...left]};
      const put=(e,v)=>{on[e]=v;const z=v?1:-1;deg[g.E[e][0]]+=z;deg[g.E[e][2]]+=z};let tw=twin();
      for(let i=0;i<400&&tw.length;i++){const c=pick(tw),l=path(c+n,c+2*n).filter(e=>e>=0&&!keep.has(e)&&deg[g.E[e][0]]>1&&deg[g.E[e][2]]>1);if(!l.length)continue;const x=pick(l);put(x,0);
        clear();for(let e=0;e<on.length;e++)if(on[e]){const[a,b]=ends(e).map(f);q.set(a,b)}
        const z=[];for(let e=0;e<on.length;e++)if(!on[e]&&e!==x&&okc(g.E[e][0],1)&&okc(g.E[e][2],1)&&f(ends(e)[0])!==f(ends(e)[1]))z.push(e);
        if(!z.length){put(x,1);continue}const y=pick(z);put(y,1);const t=twin();if(t.length<=tw.length)tw=t;else{put(y,0);put(x,1)}}
      if(tw.length)continue}
    const make=()=>{p.t=Array.from({length:n},(_,c)=>{const l=X.get(c)||[g.ce[c].reduce((m,e,d)=>m|(e>=0&&on[e]?1<<d:0),0)];return l.map(m=>turn(m,(K-rot[c])%K,K))});p.sv=rot;
      if(dset.length){const dp=new Map(p.srv.map(s=>[s,0])),st=[...p.srv];while(st.length){const c=st.pop();for(let d=0;d<K;d++){const e=g.ce[c][d];if(e>=0&&on[e]&&!dp.has(g.nb[c][d])){dp.set(g.nb[c][d],dp.get(c)+1);st.push(g.nb[c][d])}}}p.dio=dset.map((e,i)=>[e,on[e]?(dp.get(g.E[e][0])<dp.get(g.E[e][2])?0:1):i&1])}
      if(p.srv.length>1){const L=light(p,g,rot).L;p.own=[];for(let c=0;c<n;c++)if(deg[c]===1&&!p.srv.includes(c))p.own.push([c,L[c][0]])}
      return model(p,g)};
    // "Schwer" with many crossings: the search runs on level 2, which is quick, and stops as soon as the few cells left open can be found by thinking ahead
    const sl=opt.x&&lvl>2?2:lvl,hard=()=>{if(sl===lvl||!best||best>6+n*.12)return false;const z=logic(make(),lvl);return!!z&&!z.length};let done=false;
    let o=logic(make(),sl),best=o?o.length:1e9;if(!o)continue;const lim=opt.steps||60+n*(opt.x?3:8);
    // A cell with two cables that stays open gets another kind (bridge, or two curves the other way) if the net stays one tree
    // The other way to join the same four sides of a hexagon without crossing; a bridge stays
    const other=c=>{if(crossed(...X.get(c)))return X.get(c);const l=[0,1,2,3,4,5].filter(d=>U(c)>>d&1).map(d=>1<<d),o=X.get(c);return[[l[0]|l[1],l[2]|l[3]],[l[0]|l[3],l[1]|l[2]]].find(t=>!t.includes(o[0]))};
    const tree=()=>{clear();for(let e=0;e<on.length;e++)if(on[e]){const[a,b]=ends(e).map(f);if(a===b)return false;q.set(a,b)}return true};
    for(let i=0;i<lim&&best&&!done;i++){const c=pick(o);if(opt.x&&X.has(c)){const old=X.get(c);X.set(c,g.hex?other(c):pick([[5,10],[3,12],[6,9]].filter(t=>t[0]!==old[0]&&(t[0]!==5||bridges()<maxB))));const z=tree()?logic(make(),sl):null;if(z&&z.length<=best){o=z;best=z.length;done=hard()}else X.set(c,old);continue}
      const d=Math.floor(r()*K),e=g.ce[c][d];if(e<0||on[e]||ban.has(e)||!okc(g.E[e][0],1)||!okc(g.E[e][2],1))continue;
      const l=path(...ends(e)).filter(x=>x>=0&&!keep.has(x)&&deg[g.E[x][0]]>1&&deg[g.E[x][2]]>1);if(!l.length)continue;const x=pick(l),ch=(e,v)=>{on[e]=v;const z=v?1:-1;deg[g.E[e][0]]+=z;deg[g.E[e][2]]+=z};ch(e,1);ch(x,0);
      const z=logic(make(),sl);if(z&&z.length<=best){o=z;best=z.length;done=hard()}else{ch(e,0);ch(x,1)}}
    if(best&&!done)continue;
    // "Extrem": change the net bit by bit as long as it gets harder and stays solvable by logic. The clock may count here, these types are never the daily puzzle
    if(opt.hard){let st0=0;const val=()=>{const m=make(),z=logic(m,lvl);if(!z||z.length||p.srv.some(s=>deg[s]<2))return-1;st0=logic.steps;return logic(m,1).length+(lvl>2?2*logic(m,3).length+3*st0:0)};
      const T=Date.now();let v=val(),st=st0;const top4=()=>lvl>3&&st>=(opt.goal||1e9);while(Date.now()-T<opt.hard&&!top4()){const c=Math.floor(r()*n);
        if(X.has(c)){if(!g.hex||crossed(...X.get(c)))continue;const old=X.get(c);X.set(c,other(c));const z=tree()?val():-1;if(z>=v){v=z;st=st0}else X.set(c,old);continue}
        const d=Math.floor(r()*K),e=g.ce[c][d];if(e<0||on[e]||ban.has(e)||!okc(g.E[e][0],1)||!okc(g.E[e][2],1))continue;
        const l=path(...ends(e)).filter(x=>x>=0&&!keep.has(x)&&deg[g.E[x][0]]>1&&deg[g.E[x][2]]>1);if(!l.length)continue;const x=pick(l),ch=(e,v)=>{on[e]=v;const z=v?1:-1;deg[g.E[e][0]]+=z;deg[g.E[e][2]]+=z};ch(e,1);ch(x,0);
        const z=val();if(z>=v){v=z;st=st0}else{ch(e,0);ch(x,1)}}
      make();if(v<0||solved(p,g,Array(n).fill(0)))continue;
      if(!top||v>top.v)top={v,p};if(++tries<(opt.tries||1))continue;return top.p}
    const m=make();if(p.srv.some(s=>deg[s]<2)&&k<60)continue;
    // Many crossings: puzzles that need thinking ahead are very rare, so "Schwer" takes the best of several: most cells left open by borders and neighbours alone.
    // The clock may count here, the daily puzzle is never "Schwer"
    if(opt.x&&lvl>2){if(solved(p,g,Array(n).fill(0)))continue;if(done)return p;const v=logic(m,1).length/n;if(!top||v>top.v)top={v,p};if(++tries<8&&Date.now()-t0<1500)continue;return top.p}
    if(lvl>1&&LVL[lv]>1&&k<80){const z=logic(m,lvl>2?2:1);if(z&&!z.length)continue}
    // The rule of the variant must be needed: without it cells stay open
    if((p.walls||p.dio||p.pair)&&k<150){const z=logic(model({...p,walls:null,dio:null,pair:null},g),lvl);if(z&&z.length<n*.1)continue}
    if(solved(p,g,Array(n).fill(0)))continue;return p}
  return top&&top.p}
return{has,board,generate,model,logic,count,solved,light,turn,bits}})();
if(typeof module!=="undefined"&&module.exports)module.exports=NW;
