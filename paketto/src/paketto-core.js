// Datenpakete (Paketto): generator and step-by-step solver. Runs in the page and in a worker, so it uses nothing from outside.
// Lines run from top (senders) to bottom (computers), a switch joins two lines: straight (0) or crossed (1).
// Every puzzle has exactly one solution, and prop() finds it by following what is still possible along lines and switches, never by "what if".
// No clock, no Math.random(), no random sort: the daily puzzle has to be the same on every device.
const PKF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pc=x=>{let n=0;while(x){x&=x-1;n++}return n};
// Wires: a line between two switches. W[k]={l,a,b} (rows a..b), at[r][l] = wire at the cut above row r (r=0..R)
function wires(p){const at=[],W=[],cur=[];for(let l=0;l<p.n;l++){cur[l]=W.length;W.push({l,a:0,b:p.R})}at.push(cur.slice());
  for(let r=0;r<p.R;r++){for(const s of p.sw)if(s.r===r){s.in=[cur[s.i],cur[s.j]];for(const l of[s.i,s.j]){W[cur[l]].b=r;cur[l]=W.length;W.push({l,a:r+1,b:p.R})}s.out=[cur[s.i],cur[s.j]]}at.push(cur.slice())}
  p.W=W;p.at=at}
function net(n,R,g,far){for(;;){const sw=[],src=Array.from({length:n},(_,l)=>-1-l);let id=0;
  for(let r=0;r<R;r++){const free=new Set(Array.from({length:n},(_,l)=>l)),o=[];for(let i=r%2;i<n-1;i+=2)o.push([i,i+1]);if(g()<.4)for(let i=1-r%2;i<n-1;i+=2)o.push([i,i+1]);
    if(far&&g()<.75){const i=g()*(n-2)|0;o.unshift([i,i+2])}
    for(const[i,j]of o){if(!free.has(i)||!free.has(j)||src[i]===src[j]&&src[i]>=0||g()<.1)continue;if(j-i===1&&[...sw].some(s=>s.r===r&&s.j-s.i===2&&(s.i<i&&i<s.j||s.i<j&&j<s.j)))continue;free.delete(i);free.delete(j);if(j-i===2)free.delete(i+1);sw.push({r,i,j});src[i]=src[j]=id++}}
  const u=Array(n).fill(0);for(const s of sw){u[s.i]++;u[s.j]++}
  if(u.every(x=>x>=(R>5?3:2))&&[...Array(R).keys()].every(r=>sw.some(s=>s.r===r)))return sw}}
// Which kind runs on which wire for a setting
function run(p,S){const v=Array(p.W.length);p.kind.forEach((k,l)=>v[p.at[0][l]]=k);p.sw.forEach((s,i)=>{const[a,b]=s.in,[c,d]=s.out;v[S[i]?d:c]=v[a];v[S[i]?c:d]=v[b]});return v}
const bends=(p,S)=>{const c={};const v=run(p,S);p.sw.forEach((s,i)=>{if(S[i])for(const w of s.in)c[v[w]]=(c[v[w]]||0)+1});return c};
// Narrow the possibilities. lv 1: along the lines (all the game uses), 2: also "only one place left", 3: also "if this were straight, then ..."
function init(p,given){const all=p.kinds.reduce((a,k)=>a|1<<k.id,0),D=p.W.map(()=>all),S=p.sw.map(()=>3);
  const hid=p.hid.reduce((a,l)=>a|1<<p.kind[l],0);
  for(let l=0;l<p.n;l++){D[p.at[0][l]]&=p.hid.includes(l)?hid:1<<p.kind[l];D[p.at[p.R][l]]&=1<<p.goal[l]}
  for(const w in p.marks){const m=p.marks[w];D[w]&=m.not?~(1<<m.k):1<<m.k}
  return{D,S}}
function prop(p,q,lv){const{D,S}=q;let ch=true,bad=false;const set=(w,m)=>{const x=D[w]&m;if(x!==D[w]){D[w]=x;ch=true;if(!x)bad=true}};
  while(ch&&!bad){ch=false;
    for(let i=0;i<p.sw.length&&!bad;i++){const s=p.sw[i],[a,b]=s.in,[c,d]=s.out;let A=0,B=0,C=0,E=0,z=0;
      if(S[i]&1&&D[a]&D[c]&&D[b]&D[d]){z|=1;A|=D[a]&D[c];C|=D[a]&D[c];B|=D[b]&D[d];E|=D[b]&D[d]}
      if(S[i]&2&&D[a]&D[d]&&D[b]&D[c]){z|=2;A|=D[a]&D[d];E|=D[a]&D[d];B|=D[b]&D[c];C|=D[b]&D[c]}
      if(!z){bad=true;break}if(z!==S[i]){S[i]=z;ch=true;if(z!==3&&q.ord)q.ord.push(i)}set(a,A);set(b,B);set(c,C);set(d,E)}
    if(p.grp)for(const g of p.grp){const m=g.reduce((a,i)=>a&S[i],3);if(!m)bad=true;for(const i of g)if(S[i]!==m){S[i]=m;ch=true}}
    for(let r=0;r<=p.R&&!bad;r++){const row=p.at[r];for(const k of p.kinds){const b=1<<k.id,one=row.filter(w=>D[w]===b),can=row.filter(w=>D[w]&b);
      if(can.length<k.m||one.length>k.m){bad=true;break}if(one.length===k.m&&can.length>k.m)for(const w of can)if(D[w]!==b)set(w,~b);
      if(lv>1&&can.length===k.m)for(const w of can)set(w,b)}}
    if(p.cnt&&!bad)for(const k of p.kinds){const b=1<<k.id,n=p.cnt[k.id];const F=p.W.map(()=>0),B=p.W.map(()=>0);
      for(const w of p.at[0])if(D[w]&b)F[w]=1;p.sw.forEach((s,i)=>{const[a,z]=s.in,[c,d]=s.out;if(S[i]&1){if(D[c]&b)F[c]|=F[a];if(D[d]&b)F[d]|=F[z]}if(S[i]&2){if(D[d]&b)F[d]|=F[a]<<1;if(D[c]&b)F[c]|=F[z]<<1}});
      for(const w of p.at[p.R])if(D[w]&b)B[w]=1<<n;for(let i=p.sw.length;i--;){const s=p.sw[i],[a,z]=s.in,[c,d]=s.out;if(S[i]&1){if(D[a]&b)B[a]|=B[c];if(D[z]&b)B[z]|=B[d]}if(S[i]&2){if(D[a]&b)B[a]|=B[d]>>1;if(D[z]&b)B[z]|=B[c]>>1}}
      p.W.forEach((_,w)=>{if(D[w]&b&&!(F[w]&B[w]))set(w,~b)})}
    if(!ch&&!bad&&lv>2){for(let i=0;i<S.length&&!ch;i++)if(S[i]===3)for(const t of[1,2]){const y={D:D.slice(),S:S.slice()};y.S[i]=t;if(!prop(p,y,2)){S[i]=3-t;ch=true;break}}}}
  return!bad}
const solved=(p,lv)=>{const q=init(p);return prop(p,q,lv)&&q.S.every(x=>x!==3)};
// Brute force, only for the test
function count(p){let n=0;const N=p.sw.length;for(let m=0;m<1<<N;m++){const S=p.sw.map((_,i)=>m>>i&1);if(p.grp&&p.grp.some(g=>g.some(i=>S[i]!==S[g[0]])))continue;
  const kk=p.hid.length?perms(p.hid.map(l=>p.kind[l])):[null];for(const h of kk){const q={...p,kind:p.kind.slice()};if(h)p.hid.forEach((l,i)=>q.kind[l]=h[i]);const v=run(q,S);if(!p.goal.every((k,l)=>v[p.at[p.R][l]]===k))continue;if(Object.keys(p.marks).some(w=>(v[w]===p.marks[w].k)===!!p.marks[w].not))continue;if(p.cnt){const c=bends(q,S);if(p.kinds.some(k=>(c[k.id]||0)!==p.cnt[k.id]))continue}n++}}return n}
const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(q=>[x,...q]));
const shuf=(a,g)=>{a=a.slice();for(let i=a.length;i-->1;){const j=g()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function generate(mode,[n,R],level,seed){const g=rng(seed*7919+13),lv=1;let best=null,sc=1e9;const max={leicht:3,mittel:4,schwer:40}[level];
  for(let t=0,ok=0;t<4000&&ok<max;t++){const p={mode,n,R,level,marks:{},hid:[],sw:net(n,R,g,mode==="fern")};wires(p);const N=p.sw.length;
    const nm=Array.from({length:n},(_,i)=>i);p.kind=nm.slice();
    if(mode==="zwilling"){for(let i=0;i<n;i++)p.kind[i]=i>>1;p.kind=shuf(p.kind,g)}
    if(mode==="bruch"){const e=n>5?2:1;p.kind=shuf([...Array(n-e).keys(),...Array(e).fill(9)],g);let z=0;p.kind=p.kind.map(k=>k===9?9:z++)}
    if(mode==="unbekannt")p.hid=shuf(nm,g).slice(0,n>5?4:n>4?3:2).sort();
    p.kinds=[...new Set(p.kind)].map(id=>({id,m:p.kind.filter(k=>k===id).length}));
    let S=p.sw.map(()=>+(g()<.5));
    if(mode==="koppel"){const o=shuf(p.sw.map((_,i)=>i),g);p.grp=[];const G=n>4?3:2;for(let k=0;k<G;k++)p.grp.push(o.splice(0,2));p.grp.forEach(x=>x.forEach(i=>S[i]=S[x[0]]))}
    const f=S.reduce((a,b)=>a+b,0)/N;if(f<.38||f>.68)continue;
    const v=run(p,S);p.sv=S;p.goal=p.at[p.R].map(w=>v[w]);p.way=v;
    if(p.kinds.length>3&&p.goal.filter((k,l)=>k===p.kind[l]).length>1)continue;
    if(mode==="laufzeit"){const c=bends(p,S);p.cnt={};p.kinds.forEach(k=>p.cnt[k.id]=c[k.id]||0)}
    if(p.sw.some((s,i)=>v[s.in[0]]===v[s.in[1]]))continue;
    // Marks on the lines until every step can be deduced, then take away what is not needed
    const mid=shuf(p.W.map((_,w)=>w).filter(w=>p.W[w].a>0&&p.W[w].b<R),g),kinds=p.kinds.map(k=>k.id);
    const mk=w=>mode==="firewall"?{k:shuf(kinds.filter(k=>k!==v[w]),g)[0],not:1}:{k:v[w]};
    const usable=mode==="bruch"?mid.filter(w=>v[w]===9).concat(mid.filter(w=>v[w]!==9)):mid;
    let i=0;while(!solved(p,lv)&&i<usable.length){const w=usable[i++];p.marks[w]=mk(w)}if(mode==="firewall")for(i=0;!solved(p,lv)&&i<mid.length;i++)p.marks[mid[i]]={k:v[mid[i]]};if(!solved(p,lv))continue;
    // The signs that belong to the variant (bans, breaks) go last, and a few always stay
    const own=m=>m.not||m.k===9,left=()=>Object.values(p.marks).filter(own).length,keep=mode==="firewall"?n-1:n>5?3:n>4?2:1;
    for(const w of shuf(Object.keys(p.marks),g).sort((a,b)=>own(p.marks[a])-own(p.marks[b]))){const m=p.marks[w];if(own(m)&&left()<=keep)continue;delete p.marks[w];if(!solved(p,lv))p.marks[w]=m}
    // The puzzle has to need the rule of its variant; after many tries (hardly ever) one without that is better than none
    const plain={...p,grp:null,cnt:null,marks:Object.fromEntries(Object.entries(p.marks).filter(x=>!own(x[1])))};
    if(t<1500&&(mode==="koppel"||mode==="firewall"||mode==="bruch"||mode==="laufzeit")&&solved(plain,lv))continue;
    ok++;
    // Easy: a few marks more than needed
    if(level==="leicht"&&mode!=="laufzeit")for(const w of mid.filter(w=>!p.marks[w]).slice(0,n>5?3:n>4?2:1))p.marks[w]=mk(w);
    const M=Object.values(p.marks).reduce((x,m)=>x+(m.not?.5:1),0);
    if(mode==="fehler"){const x=shuf(p.sw.map((_,i)=>i),g).slice(0,{4:2,5:3,6:4,8:5}[n]);p.st0=S.map((b,i)=>x.includes(i)?1-b:b);p.wrong=x.length}
    // Few marks for the number of switches
    const s=M-N*(level==='schwer'?.45:.3);if(s<sc){sc=s;best=p}}
  return best}
// The switch that follows most directly from the ones already set (st: null open, 0, 1), or -1
function next(p,st){const q=init(p);st.forEach((x,i)=>{if(x!=null)q.S[i]=x?2:1});q.ord=[];prop(p,q,1);return q.ord.length?q.ord[0]:-1}
return{generate,solved,init,prop,run,count,wires,bends,next}},PK=PKF();
if(typeof module!=="undefined")module.exports=PK;
