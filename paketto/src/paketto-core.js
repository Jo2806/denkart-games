// Datenpakete (Paketto): generator and step-by-step solver. Runs in the page and in a worker, so it uses nothing from outside.
// Lines run from top (senders) to bottom (computers), a switch joins two lines: straight (0) or crossed (1).
// Every puzzle has exactly one solution, and prop() finds it by following what is still possible along lines and switches, without "what if"; only Gekoppelt and Umwege in Schwer may need one.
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
// Narrow the possibilities. lv 1: along the lines (all levels), 2: also "only one place left", 3: also "if this were straight, then ..." (Gekoppelt and Umwege in Schwer)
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
    if(!ch&&!bad&&lv>2){for(let i=0;i<S.length&&!ch;i++)if(S[i]===3)for(const t of[1,2]){const y={D:D.slice(),S:S.slice()};y.S[i]=t;if(!prop(p,y,2)){S[i]=3-t;ch=true;if(q.ord)q.ord.push(i);break}}}}
  return!bad}
const solved=(p,lv)=>{const q=init(p);return prop(p,q,lv)&&q.S.every(x=>x!==3)};
// Brute force, only for the test
function count(p){let n=0;const N=p.sw.length;for(let m=0;m<1<<N;m++){const S=p.sw.map((_,i)=>m>>i&1);if(p.grp&&p.grp.some(g=>g.some(i=>S[i]!==S[g[0]])))continue;
  const kk=p.hid.length?perms(p.hid.map(l=>p.kind[l])):[null];for(const h of kk){const q={...p,kind:p.kind.slice()};if(h)p.hid.forEach((l,i)=>q.kind[l]=h[i]);const v=run(q,S);if(!p.goal.every((k,l)=>v[p.at[p.R][l]]===k))continue;if(Object.keys(p.marks).some(w=>(v[w]===p.marks[w].k)===!!p.marks[w].not))continue;if(p.cnt){const c=bends(q,S);if(p.kinds.some(k=>(c[k.id]||0)!==p.cnt[k.id]))continue}n++}}return n}
const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(q=>[x,...q]));
const shuf=(a,g)=>{a=a.slice();for(let i=a.length;i-->1;){const j=g()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// One puzzle, or null if this attempt leads to none. from: a puzzle whose network, packets and settings are taken over, with one or two switches set the other way
function make(mode,n,R,g,lv,free,from){const p={mode,n,R,marks:{},hid:[],sw:from?from.sw.map(s=>({r:s.r,i:s.i,j:s.j})):net(n,R,g,mode==="fern")};wires(p);const N=p.sw.length;let S;
    if(from){p.kind=from.kind.slice();p.hid=from.hid.slice();if(from.grp)p.grp=from.grp;S=from.sv.slice();
      for(let k=g()<.5?1:2;k--;){const i=g()*N|0,x=1-S[i],o=p.grp&&p.grp.find(q=>q.includes(i));for(const j of o||[i])S[j]=x}}
    const nm=Array.from({length:n},(_,i)=>i);
    if(!from){p.kind=nm.slice();
    if(mode==="zwilling"){for(let i=0;i<n;i++)p.kind[i]=i>>1;p.kind=shuf(p.kind,g)}
    if(mode==="bruch"){const e=n>5?2:1;p.kind=shuf([...Array(n-e).keys(),...Array(e).fill(9)],g);let z=0;p.kind=p.kind.map(k=>k===9?9:z++)}
    // The order at the top is mixed, otherwise the missing names would be given away (Jo, 2026-12-28)
    if(mode==="unbekannt"){p.kind=shuf(p.kind,g);p.hid=shuf(nm,g).slice(0,n>5?4:n>4?3:2).sort()}}
    p.kinds=[...new Set(p.kind)].map(id=>({id,m:p.kind.filter(k=>k===id).length}));
    if(!from){S=p.sw.map(()=>+(g()<.5));
    if(mode==="koppel"){const o=shuf(p.sw.map((_,i)=>i),g);p.grp=[];const G=n>4?3:2;for(let k=0;k<G;k++)p.grp.push(o.splice(0,2));p.grp.forEach(x=>x.forEach(i=>S[i]=S[x[0]]))}}
    const f=S.reduce((a,b)=>a+b,0)/N;if(f<.38||f>.68)return null;
    const v=run(p,S);p.sv=S;p.goal=p.at[p.R].map(w=>v[w]);p.way=v;
    if(p.kinds.length>3&&p.goal.filter((k,l)=>k===p.kind[l]).length>1)return null;
    if(mode==="laufzeit"){const c=bends(p,S);p.cnt={};p.kinds.forEach(k=>p.cnt[k.id]=c[k.id]||0)}
    if(p.sw.some((s,i)=>v[s.in[0]]===v[s.in[1]]))return null;
    // Marks on the lines until every step can be deduced, then take away what is not needed
    const mid=shuf(p.W.map((_,w)=>w).filter(w=>p.W[w].a>0&&p.W[w].b<R),g),kinds=p.kinds.map(k=>k.id);
    const mk=w=>mode==="firewall"?{k:shuf(kinds.filter(k=>k!==v[w]),g)[0],not:1}:{k:v[w]};
    const usable=mode==="bruch"?mid.filter(w=>v[w]===9).concat(mid.filter(w=>v[w]!==9)):mid;
    let i=0;while(!solved(p,lv)&&i<usable.length){const w=usable[i++];p.marks[w]=mk(w)}if(mode==="firewall")for(i=0;!solved(p,lv)&&i<mid.length;i++)p.marks[mid[i]]={k:v[mid[i]]};if(!solved(p,lv))return null;
    // The signs that belong to the variant (bans, breaks) go last, and a few always stay
    const own=m=>m.not||m.k===9,left=()=>Object.values(p.marks).filter(own).length,keep=mode==="firewall"?n-1:n>5?3:n>4?2:1;
    for(const w of shuf(Object.keys(p.marks),g).sort((a,b)=>own(p.marks[a])-own(p.marks[b]))){const m=p.marks[w];if(own(m)&&left()<=keep)continue;delete p.marks[w];if(!solved(p,lv))p.marks[w]=m}
    // The puzzle has to need the rule of its variant; after many tries (hardly ever) one without that is better than none
    const plain={...p,grp:null,cnt:null,marks:Object.fromEntries(Object.entries(p.marks).filter(x=>!own(x[1])))};
    if(!free&&(mode==="koppel"||mode==="firewall"||mode==="bruch"||mode==="laufzeit")&&solved(plain,lv))return null;
    p.mid=mid;p.mk=mk;return p}
// Fehlersuche: every switch is set, some of them wrong
const wrongs=(p,g)=>{const x=shuf(p.sw.map((_,i)=>i),g).slice(0,{4:2,5:3,6:4,8:5}[p.n]);p.st0=p.sv.map((b,i)=>x.includes(i)?1-b:b);p.wrong=x.length};
// How much thinking a puzzle needs: always take the simplest step there is and count the harder ones, [_, direct, one packet, several, what if].
// Direct: above and below a switch it is certain which packet passes. One packet: followed through open switches it has only one way left.
// Several: packets have to be compared with each other. What if: a setting tried in the mind leads to a contradiction
function think(p){const N=p.sw.length,S=p.sw.map(()=>3),c=[0,0,0,0,0],one=x=>x&&!(x&x-1),base=()=>{const q=init(p);q.S=S.slice();return q};
  const col=D=>{let ch=true;const set=(w,m)=>{if(one(m)&&!one(D[w])){D[w]=m;ch=true}};while(ch){ch=false;p.sw.forEach((s,i)=>{if(S[i]===3)return;const[a,b]=s.in,[c,d]=s.out;for(const[x,y]of S[i]===1?[[a,c],[b,d]]:[[a,d],[b,c]]){set(y,D[x]);set(x,D[y])}})}return D};
  const direct=D=>{for(let i=0;i<N;i++)if(S[i]===3){const[a,b]=p.sw[i].in,[c,d]=p.sw[i].out;for(const[x,y,z]of[[a,c,1],[b,d,1],[a,d,2],[b,c,2]])if(one(D[x])&&one(D[y]))return[i,D[x]===D[y]?z:3-z]}};
  const single=D=>{for(const k of p.kinds){if(k.m>1)continue;const b=1<<k.id,F=p.W.map(()=>0),B=p.W.map(()=>0);for(const w of p.at[0])if(D[w]&b)F[w]=1;
    p.sw.forEach((s,i)=>{const[a,z]=s.in;s.out.forEach((o,j)=>{if(D[o]&b)F[o]=(S[i]&1&&F[j?z:a]||S[i]&2&&F[j?a:z])?1:0})});
    for(const w of p.at[p.R])if(D[w]&b)B[w]=1;for(let i=N;i--;){const s=p.sw[i],[c,d]=s.out;s.in.forEach((o,j)=>{if(D[o]&b)B[o]=(S[i]&1&&B[j?d:c]||S[i]&2&&B[j?c:d])?1:0})}
    const on=w=>F[w]&&B[w];for(let i=0;i<N;i++)if(S[i]===3){const s=p.sw[i],[a,z]=s.in,[c,d]=s.out,o=p.at[s.r].filter(on);if(!o.length||!o.every(w=>w===a||w===z))continue;
      const t=(on(a)&&on(c)||on(z)&&on(d)?1:0)|(on(a)&&on(d)||on(z)&&on(c)?2:0);if(t===1||t===2)return[i,t]}}};
  const deep=lv=>{const q=base();prop(p,q,lv);const i=S.findIndex((x,j)=>x===3&&q.S[j]!==3);return i<0?null:[i,q.S[i]]};
  for(;;){if(p.grp)for(const g of p.grp){const m=g.reduce((a,i)=>a&S[i],3);for(const i of g)S[i]=m}
    if(S.every(x=>x!==3))return c;const D=col(base().D);let r,k;if(r=direct(D))k=1;else if(r=single(D))k=2;else if(r=deep(1))k=3;else if(r=deep(3))k=4;else return c;c[k]++;S[r[0]]=r[1]}}
// Mittel and Schwer (Jo, 2026-12-27: far too easy): first the best of several puzzles, then small changes that are kept if they need more thinking.
// Counts instead of a time limit, so the daily puzzle stays the same everywhere. EXTRA: more rows, TRY: [puzzles, changes] for 4, 5, 6 and 8 lines
const EXTRA={mittel:[1,0,0,0],schwer:[2,2,2,0]},TRY={mittel:[[12,60],[20,150],[12,80],[8,40]],schwer:[[20,250],[30,800],[20,400],[10,320]]};
function hard(mode,n,R,level,g){const z=[4,5,6,8].indexOf(n),lv=level==="schwer"&&n<8&&(mode==="koppel"||mode==="laufzeit")?3:1,[A,B]=TRY[level][z],worth=p=>{const c=think(p);return c[2]+3*c[3]+6*c[4]};let best=null,sc=-1;R+=EXTRA[level][z];
  for(let t=0,ok=0;t<4000&&ok<A;t++){const p=make(mode,n,R,g,lv,t>=1500);if(!p)continue;ok++;const s=worth(p);if(s>sc){sc=s;best=p}}
  // What if (lv 3) takes longer to search, too long for Mega
  if(best)for(let t=lv>1?B>>2:B;t--;){const p=make(mode,n,R,g,lv,false,best);if(!p)continue;const s=worth(p);if(s>=sc){sc=s;best=p}}
  if(!best)return null;delete best.mid;delete best.mk;best.level=level;if(mode==="fehler")wrongs(best,g);return best}
// level "bild": the small fixed examples (EXS), made as Mittel was until 2026-12-27, so they stay the same
function generate(mode,[n,R],level,seed){const g=rng(seed*7919+13);
  if(level==="mittel"||level==="schwer")return hard(mode,n,R,level,g);
  let best=null,sc=1e9;const max=level==="leicht"?3:4;
  for(let t=0,ok=0;t<4000&&ok<max;t++){const p=make(mode,n,R,g,1,t>=1500);if(!p)continue;ok++;const N=p.sw.length,{mid,mk}=p;delete p.mid;delete p.mk;p.level=level;
    // Easy: a few marks more than needed
    if(level==="leicht"&&mode!=="laufzeit")for(const w of mid.filter(w=>!p.marks[w]).slice(0,n>5?3:n>4?2:1))p.marks[w]=mk(w);
    const M=Object.values(p.marks).reduce((x,m)=>x+(m.not?.5:1),0);
    if(mode==="fehler")wrongs(p,g);
    // Few marks for the number of switches
    const s=M-N*.3;if(s<sc){sc=s;best=p}}
  return best}
// The switch that follows most directly from the ones already set (st: null open, 0, 1), or -1
function next(p,st){for(const lv of[1,3]){const q=init(p);st.forEach((x,i)=>{if(x!=null)q.S[i]=x?2:1});q.ord=[];prop(p,q,lv);if(q.ord.length)return q.ord[0]}return-1}
return{generate,think,solved,init,prop,run,count,wires,bends,next}},PK=PKF();
if(typeof module!=="undefined")module.exports=PK;
