// Wasserwerk (Suidō): boards, solver, generator, and what the player sees of the water. No texts in here, and nothing that depends on the clock or on the
// browser (no Math.exp, no Math.log): the daily puzzle must be the same on every device.
// Rule: turn the pipes until the water reaches every tile and nothing drips; every fork halves it, and every basin gets exactly its litres.
// Sides run clockwise from the right, K = 4 (squares) or 6 (hexagons). A strand = the sides a pipe joins; a position of a tile is a list of strands.
// Puzzle p: t[c] = the tile in one position, sol[c], start[c] = number of a position in ops(g,p)[c], src = sources {c: tile, q: litres, k: colour},
// num[c] = litres of the basin (0: none, "?": hidden), bc[c] = colour of its water (Warm und kalt) | ar[c]: valve, the water runs from the first side to the second |
// pump[c]: doubles the water | me[c]: litres that have to run through this pipe (Wasserzähler, 0: none) | fix[c]: stands from the start
// Solver: every border between two tiles keeps the amounts and directions that are still possible. A fork turns v into v/2 on both other arms, so the amounts
// spread from the source and back from the basins. A ring can never get water, so only parts without a source have to be ruled out.
const WW=(()=>{
const SZ={klein:[5,6],mittel:[6,8],gross:[8,10],mega:[9,13]},SZH={klein:[5,5],mittel:[6,7],gross:[7,9],mega:[9,11]};
// Litres of the source by the number of tiles: as many forks one after the other as the board needs, and whole litres in the end
const quell=(m,n)=>{const i=n<20?0:n<=36?1:n<=56?2:3;return m==="warm"?[12,24,48,48][i]:MIX(m)?[24,48,72,144][i]:[8,16,32,64][i]};
// e to the power of x for x below 0, only with + and *, so that every browser gets the same
const ex=x=>{if(x<-30)return 0;let y=1+x/1024;for(let i=0;i<10;i++)y*=y;return y};
// Forks (two ways), crossings (three ways) and pumps together, so the litres are not only 1, 2, 4, 8
const MIX=m=>m!=="halb";
let work=0; // steps of the solver, to end the search for a better puzzle (never the clock)
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const GC={};
function board(p){const m=p.mode,W=p.W,H=p.H,hex=m==="hex",wrap=m==="randlos",key=(hex?"h":wrap?"r":"q")+W+"x"+H;if(GC[key])return GC[key];const K=hex?6:4,at=new Map(),xy=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){at.set(x+","+y,xy.length);xy.push([x,y])}
  const nb=xy.map(([x,y])=>{const o=y&1;return(hex?[[1,0],[o,1],[o-1,1],[-1,0],[o-1,-1],[o,-1]]:[[1,0],[0,1],[-1,0],[0,-1]]).map(([a,b])=>{let X=x+a,Y=y+b;if(wrap){X=(X+W)%W;Y=(Y+H)%H}const q=at.get(X+","+Y);return q===undefined?-1:q})}),s3=Math.sqrt(3);
  // P: middle of each tile in units of its width, W and H: size of the board in the same units
  return GC[key]={n:xy.length,K,nb,hex,wrap,P:xy.map(([x,y])=>hex?[x+.5+(y&1)*.5,y*s3/2+1/s3]:[x+.5,y+.5]),W:hex?W+(H>1?.5:0):W,H:hex?(H-1)*s3/2+2/s3:H}}
// positions of a tile: list of strand lists. Strand = sides; with a valve the first side is where the water comes in
const ops1=(K,t,ar)=>{const o=[],S=new Set();for(let r=0;r<K;r++){const q=t.map(s=>s.map(a=>(a+r)%K)),k=q.map(s=>ar?s.join(">"):[...s].sort().join("-")).sort().join();if(!S.has(k)){S.add(k);o.push(q)}}return o};
const OC=new Map(),opsC=(K,t,ar)=>{const k=K+":"+ar+":"+t.join("|");let o=OC.get(k);if(!o)OC.set(k,o=ops1(K,t,ar));return o};
// All positions of every tile; kept beside the puzzle, not saved with it
const ops=(g,p)=>{const o=p.ops;if(o&&o.of===p.t)return o;const q=p.t.map((t,c)=>opsC(g.K,t,p.ar[c]?1:0));q.of=p.t;Object.defineProperty(p,"ops",{value:q,enumerable:false,configurable:true,writable:true});return q};
// where the water goes as the tiles lie now: per strand amount, colour, side it comes from; leaks, meetings
function flow(p,g,cur){const O=ops(g,p),K=g.K,v={},inn={},leak=[],clash=[],col={};const st=[];
  for(const s of p.src){const k=s.c+"/0";v[k]=s.q;col[k]=s.k;inn[k]=-1;st.push([s.c,0])}
  while(st.length){const[c,i]=st.shift(),k=c+"/"+i,o=O[c][cur[c]][i],outs=o.filter(d=>d!==inn[k]);let w=v[k];if(p.pump[c])w*=2;const e=w/Math.max(1,outs.length);
    for(const d of outs){const q=g.nb[c][d],f=(d+K/2)%K;if(q<0){leak.push([c,d,e]);continue}const j=O[q][cur[q]].findIndex(s=>s.includes(f));if(j<0){leak.push([c,d,e]);continue}const z=q+"/"+j;
      if(v[z]!=null||p.ar[q]&&O[q][cur[q]][j][0]!==f){clash.push([c,d]);continue}v[z]=e;col[z]=col[k];inn[z]=f;st.push([q,j])}}
  let total=0,wet=0;O.forEach((o,c)=>o[cur[c]].forEach((_,i)=>{total++;if(v[c+"/"+i]!=null)wet++}));
  return{v,inn,col,leak,clash,total,wet}}
const good=(p,g,cur)=>{const f=flow(p,g,cur);if(f.leak.length||f.clash.length||f.wet<f.total)return false;for(const c in p.num)if(p.num[c]&&p.num[c]!=="?"&&(f.v[c+"/0"]!==p.num[c]||p.src.length>1&&f.col[c+"/0"]!==p.bc[c]))return false;return!p.me||p.me.every((x,c)=>!x||f.v[c+"/0"]===x)};
// ---- solver
function solver(p,g,plain,weak){const O=ops(g,p),K=g.K,n=g.n,N=n*K;
  // list of all amounts (with colour) that can occur
  const V=[],id=new Map(),add=(k,v)=>{const s=k+":"+v;if(!id.has(s)){id.set(s,V.length);V.push([k,v])}return id.get(s)};
  if(plain)add(0,1);else{for(const s of p.src)add(s.k,s.q);const pu=p.pump.some(x=>x),max=Math.max(...p.src.map(s=>s.q));for(let i=0;i<V.length;i++){const[k,v]=V[i];for(const z of[2,3])if(v%z===0&&(z===2||MIX(p.mode)))add(k,v/z);if(pu&&v*2<=max*2)add(k,v*2)}}
  if(V.length>31)throw Error("values");const ALL=(2**V.length-1)|0;
  const tab=f=>{const T=V.map(([k,v])=>{const x=plain?0:id.get(k+":"+f(v));return x==null?-1:x}),B=T.map((_,i)=>{let m=0;T.forEach((x,j)=>{if(x===i)m|=1<<j});return m});
    return[m=>{let r=0;for(let z=m;z;z&=z-1){const x=T[31-Math.clz32(z&-z)];if(x>=0)r|=1<<x}return r},m=>{let r=0;for(let z=m;z;z&=z-1)r|=B[31-Math.clz32(z&-z)];return r}]};
  const F1=[m=>m,m=>m],F2=tab(v=>v/2),F3=tab(v=>v/3),FP=tab(v=>v*2);
  const mOf=c=>{const x=!plain&&p.me&&p.me[c],i=x?id.get(p.src[0].k+":"+x):0;return x?i==null?0:1<<i:-1},srcAt=new Map(p.src.map(s=>[s.c,plain?1:1<<id.get(s.k+":"+s.q)])),want=c=>{if(plain)return ALL;const x=p.num[c];if(!x||x==="?"){if(p.src.length<2||!p.bc)return ALL;let m=0;V.forEach(([k],i)=>{if(k===p.bc[c])m|=1<<i});return m}const i=id.get((p.src.length>1?p.bc[c]:p.src[0].k)+":"+x);return i==null?0:1<<i};
  const mk=()=>({D:Int32Array.from(O.map(o=>(1<<o.length)-1)),no:new Uint8Array(N).fill(1),I:new Int32Array(N).fill(ALL),O:new Int32Array(N).fill(ALL)}),cp=s=>({D:s.D.slice(),no:s.no.slice(),I:s.I.slice(),O:s.O.slice()});
  const nn=new Uint8Array(K),nI=new Int32Array(K),nO=new Int32Array(K);
  const rev=(s,c)=>{work++;const b=c*K;nn.fill(0);nI.fill(0);nO.fill(0);let D=s.D[c];
    for(let r=0;r<O[c].length;r++){if(!(D>>r&1))continue;const st=O[c][r];let used=0,ok=true;for(const x of st)for(const d of x)used|=1<<d;for(let d=0;d<K;d++)if(!(used>>d&1)&&!s.no[b+d]){ok=false;break}
      const J=[];if(ok)for(const x of st){let any=false;
        if(x.length===1){const d=x[0];if(srcAt.has(c)){const m=s.O[b+d]&srcAt.get(c);if(m){any=true;J.push([d,0,m])}}else{const m=s.I[b+d]&want(c);if(m){any=true;J.push([d,m,0])}}}
        else for(let a=0;a<(p.ar[c]?1:x.length);a++){const F=x.length===3?F2:x.length===4?F3:p.pump[c]?FP:F1;let m=F[0](s.I[b+x[a]]);for(let z=0;z<x.length;z++)if(z!==a)m&=s.O[b+x[z]];if(!m)continue;const i=F[1](m)&s.I[b+x[a]]&mOf(c);if(!i)continue;any=true;J.push([x[a],i,0]);for(let z=0;z<x.length;z++)if(z!==a)J.push([x[z],0,m])}
        if(!any){ok=false;break}}
      if(!ok){D&=~(1<<r);continue}for(let d=0;d<K;d++)if(!(used>>d&1))nn[d]=1;for(const[d,i,o]of J){nI[d]|=i;nO[d]|=o}}
    if(!D)return-1;s.D[c]=D;let ch=0;
    // weak = what one sees at a glance: a border is surely closed, surely open, or its amount is exactly known; lists of possible amounts are forgotten
    if(weak)for(let d=0;d<K;d++){const k=b+d,i=nI[d],o=nO[d];if(!i&&!o)continue;const ex=!nn[d]&&(!i||!o)&&!((i|o)&((i|o)-1));if(!ex){nI[d]=s.I[k];nO[d]=s.O[k];if(nn[d])nn[d]=s.no[k]}}for(let d=0;d<K;d++){const q=g.nb[c][d],k=b+d;if(nn[d]!==s.no[k]||nI[d]!==s.I[k]||nO[d]!==s.O[k]){s.no[k]=nn[d];s.I[k]=nI[d];s.O[k]=nO[d];if(q>=0){const f=q*K+(d+K/2)%K;s.no[f]=nn[d];s.I[f]=nO[d];s.O[f]=nI[d];ch|=1<<d}}}return ch};
  const reach=s=>{const S=new Uint8Array(n),st=p.src.map(x=>x.c);st.forEach(c=>S[c]=1);let k=st.length;while(st.length){const c=st.pop();for(let d=0;d<K;d++)if(s.O[c*K+d]){const q=g.nb[c][d];if(q>=0&&!S[q]){S[q]=1;k++;st.push(q)}}}return k===n};
  const open=s=>{let k=0;for(let c=0;c<n;c++)if(s.D[c]&s.D[c]-1)k++;return k},cur=s=>Array.from(s.D,x=>31-Math.clz32(x));
  const prop=(s,Q)=>{const inq=new Uint8Array(n);Q=Q.slice();Q.forEach(c=>inq[c]=1);for(let h=0;h<Q.length;h++){const c=Q[h];inq[c]=0;const ch=rev(s,c);if(ch<0)return false;for(let d=0;d<K;d++)if(ch>>d&1){const q=g.nb[c][d];if(!inq[q]){inq[q]=1;Q.push(q)}}}
    if(!reach(s))return false;return open(s)||plain||good(p,g,cur(s))};
  const start=()=>{const s=mk();for(let c=0;c<n;c++){for(let d=0;d<K;d++)if(g.nb[c][d]<0){s.I[c*K+d]=0;s.O[c*K+d]=0}if(p.fix[c])s.D[c]=1<<p.sol[c]}return prop(s,[...Array(n).keys()])?s:null};
  const two=s=>{for(let c=0;c<n;c++){if(!(s.D[c]&s.D[c]-1))continue;for(let r=0;r<O[c].length;r++)if(s.D[c]>>r&1){const x=cp(s);x.D[c]=1<<r;if(!prop(x,[c])){s.D[c]&=~(1<<r);return prop(s,[c])?1:-1}}}return 0};
  const run=(lvl,lim=999)=>{if(lvl===0)return solver(p,g,0,1).run(1);const s=start();if(!s)return{bad:true};const o1=open(s);let th=0;if(lvl>1)while(open(s)&&th<lim){const t=two(s);if(t<0)return{bad:true};if(!t)break;th++}return{open:open(s),o1,th,s}};
  const count=(max=2)=>{let k=0,nodes=0;const sols=[];(function go(s){if(!s||k>=max||++nodes>2e5)return;let b=-1,bz=99;for(let c=0;c<n;c++){let z=0;for(let v=s.D[c];v;v&=v-1)z++;if(z>1&&z<bz){bz=z;b=c}}if(b<0){k++;sols.push(cur(s));return}for(let r=0;r<O[b].length;r++)if(s.D[b]>>r&1){const x=cp(s);x.D[b]=1<<r;if(prop(x,[b]))go(x)}})(start());return{k:nodes>2e5?-1:k,sols}};
  return{run,count,open}}
// ---- generator. The net is a tree that is changed step by step: one new pipe in, one pipe of the ring it makes out.
// First until every amount is a whole number, then around the places where the logic is stuck.
function net(g,R,o){const n=g.n,K=g.K,ri=k=>Math.floor(R()*k);const node=Array.from({length:n},(_,c)=>Array(K).fill(c)),cell=[...Array(n).keys()],forced=new Set();
  // double tiles: two curves, each a node of its own, all four pipes stay for ever
  for(const c of o.dbl||[]){const z=cell.length;cell.push(c);const a=ri(2);node[c][a?1:2]=node[c][a?2:3]=z;if(!a){node[c][2]=node[c][3]=z;node[c][0]=node[c][1]=c}else{node[c][1]=node[c][2]=z;node[c][0]=node[c][3]=c}}
  const m=cell.length,A=Array.from({length:m},()=>new Map()),E=[];for(let c=0;c<n;c++)for(let d=0;d<K/2;d++){const q=g.nb[c][d];if(q<0)continue;const a=node[c][d],b=node[q][d+K/2];E.push({a,b,c,d,q})}
  const P=Array.from({length:m},(_,i)=>i),fd=x=>{while(P[x]!==x)x=P[x]=P[P[x]];return x},isD=new Set(o.dbl||[]);const on=new Set(),link=e=>{on.add(e);A[e.a].set(e.b,e);A[e.b].set(e.a,e)},cut=e=>{on.delete(e);A[e.a].delete(e.b);A[e.b].delete(e.a)};
  for(const e of E)if(isD.has(e.c)||isD.has(e.q)){const a=fd(e.a),b=fd(e.b);if(a===b)return null;P[a]=b;link(e);forced.add(e)}
  const src=o.src;for(let i=1;i<src.length;i++){const a=fd(src[0]),b=fd(src[i]);if(a===b)return null;P[a]=b}
  const mix=a=>{for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};for(const e of mix(E.slice())){const a=fd(e.a),b=fd(e.b);if(a!==b){P[a]=b;link(e)}}
  const pump=o.pump||new Set(),lock=new Set();let val;
  const low=v=>{let k=0;while(v<1&&k<20){v*=2;k++}return k},calc=()=>{val=Array(m).fill(0);let bad=0,T=0,X=0;const top=o.x?4:3;src.forEach((s,i)=>{const st=[[s,-1,o.q[i]]];bad+=Math.abs(A[s].size-1)*3;while(st.length){const[a,f,v]=st.pop();val[a]=v;const k=A[a].size-(f<0?0:1);if(k+1>top)bad+=2*(k+1-top);if(k===2&&f>=0)T++;if(k===3)X++;const w=(pump.has(a)?2:1)*v/Math.max(1,k);if(v!==Math.floor(v)){if(k===0)bad+=.5+low(v);else if(pump.size)bad+=.5}if(pump.has(a)&&(k!==1||w>o.q[0]))bad+=2;for(const q of A[a].keys())if(q!==f)st.push([q,a,w])}});
    let t=Math.abs(T-o.T)*.35;if(o.x)t+=Math.abs(X-o.x)*.6;return{bad,cost:bad+t,T,X}};
  const path=(a,b)=>{const pr=new Map([[a,null]]),st=[a];while(st.length){const x=st.shift();if(x===b)break;for(const[y,e]of A[x])if(!pr.has(y)){pr.set(y,[x,e]);st.push(y)}const i=src.indexOf(x);if(i>=0)for(const y of src)if(!pr.has(y)){pr.set(y,[x,null]);st.push(y)}}const L=[];for(let x=b;pr.get(x);x=pr.get(x)[0])if(pr.get(x)[1])L.push(pr.get(x)[1]);return L};
  const swap=near=>{let e,k=0;do{e=E[ri(E.length)];if(++k>400)return null}while(on.has(e)||near&&!near.has(cell[e.a])&&!near.has(cell[e.b]));const L=path(e.a,e.b).filter(x=>!forced.has(x));if(!L.length)return null;const f=L[ri(L.length)];cut(f);link(e);return()=>{cut(e);link(f)}};
  const c0=calc();let c=c0;const steps=o.steps||6000;for(let i=0;i<steps&&!(c.bad===0&&c.cost<.8);i++){const u=swap();if(!u)continue;const z=calc(),t=.9*(1-i/steps)+.05;if(z.cost<=c.cost||R()<ex((c.cost-z.cost)/t))c=z;else{u();}}
  calc();if(c.bad)return null;
  return{A,cell,node,src,pump,val:()=>{calc();return val},swap,ok:()=>{const z=calc();return z.bad===0&&z.cost<1.5},T:c.T,
    tiles(){const t=Array.from({length:n},()=>[]),seen=new Set();for(let c=0;c<n;c++)for(let d=0;d<K;d++){const a=node[c][d],q=g.nb[c][d];if(q<0)continue;const b=node[q][(d+K/2)%K];if(!A[a].has(b)||!on.has(A[a].get(b)))continue;const ed=A[a].get(b);if(!(ed.c===c&&ed.d===d||ed.q===c&&ed.d===(d+K/2)%K))continue;const i=a<n?0:1;(t[c][i]=t[c][i]||[]).push(d)}return t}}}
// m: game type, [W,H], lv: level, seed. The same seed always gives the same puzzle. its: how often the net is changed (small examples need less)
function generate(m,[W,H],lv,seed,its=m==="hex"?7000:5000){const g=board({mode:m,W,H}),n=g.n,K=g.K,R=rng(Math.imul(seed,7919)+W*31+H),ri=k=>Math.floor(R()*k),mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
  const lvl=lv==="schwer"?2:1,Q0=quell(m,n),small=n<=36;let best=null,got=0;
  for(let tr=0;tr<60;tr++){
    const inner=[...Array(n).keys()].filter(c=>g.nb[c].every(q=>q>=0));let src=[ri(n)],q=[Q0];if(m==="warm"){const far=[...Array(n).keys()].filter(c=>Math.abs(g.P[c][0]-g.P[src[0]][0])+Math.abs(g.P[c][1]-g.P[src[0]][1])>=(W+H)/3);if(!far.length)continue;src.push(far[ri(far.length)]);q=[Q0,Q0]}
    let dbl=null;if(m==="doppel"){dbl=[];const k=Math.round(n*{leicht:.08,mittel:.1,schwer:.12}[lv]);for(const c of mix(inner))if(dbl.length<k&&!src.includes(c)&&!dbl.some(x=>g.nb[x].includes(c)))dbl.push(c)}
    const N=net(g,R,{src,q,dbl,T:Math.round(n*(MIX(m)?.2:.27)),x:MIX(m)?Math.max(1,Math.round(n*.03)):0});if(!N)continue;
    const p={mode:m,W,H,lv,ar:Array(n).fill(0),pump:Array(n).fill(0),fix:Array(n).fill(0)};
    if(MIX(m)){const k=Math.max(1,Math.round(n*.05)),v=N.val();for(const c of mix([...Array(n).keys()])){if(N.pump.size>=k)break;if(N.A[c].size!==2||src.includes(c)||dbl&&dbl.includes(c))continue;N.pump.add(c);if(!N.ok())N.pump.delete(c)}if(!N.pump.size)continue;N.pump.forEach(c=>p.pump[c]=1)}
    // without an edge there is no place to begin, so some pipes are screwed down
    if(m==="randlos")mix([...Array(n).keys()]).slice(0,Math.round(n*{leicht:.2,mittel:.13,schwer:.08}[lv])).forEach(c=>p.fix[c]=1);
    const build=()=>{const v=N.val();p.t=N.tiles();p.num=Array(n).fill(0);p.bc=Array(n).fill(0);p.src=src.map((c,i)=>({c,q:q[i],k:i}));
      // colour of every cell = its source
      if(src.length>1)src.forEach((s,i)=>{const st=[[s,-1]];while(st.length){const[a,f]=st.pop();p.bc[N.cell[a]]=i;for(const b of N.A[a].keys())if(b!==f)st.push([b,a])}});
      for(let c=0;c<n;c++)if(p.t[c].length===1&&p.t[c][0].length===1&&!src.includes(c))p.num[c]=v[c];
      if(m==="ventil"){p.ar=Array(n).fill(0);const par={};const st=[[src[0],-1]];while(st.length){const[a,f]=st.pop();par[a]=f;for(const b of N.A[a].keys())if(b!==f)st.push([b,a])}let k=0;for(const c of rank)if(p.t[c][0].length===2&&k++<vk){const[a,b]=p.t[c][0];if(g.nb[c][a]!==par[c])p.t[c][0]=[b,a];p.ar[c]=1}}
      if(m==="zaehler"){p.me=Array(n).fill(0);let k=0;for(const c of rank)if(p.t[c][0].length===2&&!p.pump[c]&&k++<mk)p.me[c]=v[c]}
      const O=ops(g,p),ks=(s,ar)=>s.map(x=>ar?x.join(">"):[...x].sort().join("-")).sort().join();p.sol=p.t.map((t,c)=>O[c].findIndex(o=>ks(o,p.ar[c])===ks(t,p.ar[c])))};
    const rank=mix([...Array(n).keys()]),vk=Math.round(n*{leicht:.2,mittel:.16,schwer:.13}[lv]),mk=Math.max(2,Math.round(n*.1));
    // Random nets have one way to lie even without any amount. So the net is changed for as long as that makes the amounts matter more:
    // net = tiles that stay open when the amounts are ignored, o1 = tiles that need thinking ahead, open = tiles the logic cannot settle (has to be 0)
    const look=()=>{const pl=solver(p,g,1).run(2),r=solver(p,g).run(lvl,40);if(r.bad||pl.bad)return null;const w=solver(p,g).run(0).open;
      return{r,net:pl.open,z:(lv==="leicht"?Math.min(pl.open,n*.34)*4-Math.max(0,w-n*.38)*2-r.open*3:lvl===2?pl.open*3+w*.5+r.o1*1.6+r.th*.5-r.open*1.6:Math.min(pl.open,n*.6)*4-r.open*2.5)+new Set(p.num.filter(x=>x)).size*2}};
    build();let L=look(),top=null,it=0;const W0=work;
    for(;it<its&&(!top||work-W0<its*400);it++){let near=null;if(R()<.5&&L.r.open){near=new Set();L.r.s.D.forEach((x,c)=>{if(x&x-1)near.add(c)})}
      const U=[];for(let k=1+ri(3);k--;){const u=N.swap(near);if(u)U.push(u)}const back=()=>{while(U.length)U.pop()()};if(!U.length||!N.ok()){back();continue}build();const z=look(),t=1.2*(1-it/its)+.05;
      if(z.z>=L.z||R()<ex((z.z-L.z)/t))L=z;else{back();continue}
      if(!L.r.open&&(!top||L.z>top.z))top={z:L.z,it,r:L.r,t:p.t,num:p.num,bc:p.bc,ar:p.ar,me:p.me,sol:p.sol}}
    if(!top)continue;Object.assign(p,{t:top.t,num:top.num,bc:top.bc,ar:top.ar,sol:top.sol},top.me?{me:top.me}:{});let S,r;const r0=top.it;
    S=solver(p,g);r=S.run(lvl);if(r.open)continue;
    // Basins without a number: taken away as long as the logic still settles everything, first where that makes one think further
    if(m==="verdeckt"){const B=mix([...Array(n).keys()].filter(c=>p.num[c])),w=Math.round(B.length*{leicht:.25,mittel:.4,schwer:.6}[lv]);for(const c of B){if(p.num.filter(x=>x==="?").length>=w)break;const o=p.num[c];p.num[c]="?";const z=solver(p,g).run(lvl);if(z.open)p.num[c]=o;else r=z}}
    const pl=solver(p,g,1).run(2),nums=new Set(p.num.filter(x=>x)).size;
    const info={w:solver(p,g).run(0).open,hid:p.num.filter(x=>x==='?').length,net1:solver(p,g,1).run(1).open,dbl:p.t.filter(t=>t.length>1).length,o1:r.o1,th:r.th,net:pl.open,it,r0,tr,nums,T:N.T,B:p.num.filter(x=>x).length};
    const sc=-(lvl===2?pl.open*2+r.o1+r.th:lv==="mittel"?pl.open*2:Math.min(pl.open,n*.34)*2-Math.max(0,info.w-n*.38))-nums*2.5;
    if(!best||sc<best.sc){best={sc,p:{...p,start:p.sol.map((s,c)=>{const k=ops(g,p)[c].length;return k<2||p.fix[c]?s:(s+1+ri(k-1))%k}),info}}}
    if(++got>=(small?2:1))break}
  return best&&best.p}
// ---- What the player sees ----
// Water as it runs now: v["c/i"] = litres in strand i of tile c (missing: dry), inn = side it comes from, col = its colour, leak, clash = [tile, side] where it drips or where two
// streams meet. num[c] = "ok" | "low" | "high" | "bad" (wrong colour) for a basin with water. ok of n basins are right
function look(p,g,cur){const f=flow(p,g,cur),num={};let n=0,ok=0;for(let c=0;c<g.n;c++){const x=p.num[c];if(!x)continue;n++;const v=f.v[c+"/0"];if(v==null)continue;
    num[c]=p.src.length>1&&f.col[c+"/0"]!==p.bc[c]?"bad":x==="?"||v===x?"ok":v<x?"low":"high";if(num[c]==="ok")ok++}
  (p.me||[]).forEach((x,c)=>{if(!x)return;n++;const v=f.v[c+"/0"];if(v!=null){num[c]=v===x?"ok":"bad";if(v===x)ok++}});
  return{...f,num,ok,n,solved:!f.leak.length&&!f.clash.length&&f.wet===f.total&&ok===n}}
// The tiles in the order in which the water reaches them in the solution, with the number of steps from the source
function order(p,g){const O=ops(g,p),K=g.K,st=p.src.map(s=>s.c),D=new Map(st.map(c=>[c,0]));for(let h=0;h<st.length;h++){const c=st[h];for(const d of O[c][p.sol[c]].flat()){const q=g.nb[c][d];if(q>=0&&!D.has(q)){D.set(q,D.get(c)+1);st.push(q)}}}return{o:st,D}}
return{SZ,SZH,board,generate,solver,flow,good,look,order,ops,rng}})();
if(typeof module!=="undefined")module.exports=WW;
