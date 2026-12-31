// Virenschutz (Bōheki): generator and exact solver. The page also runs it in a worker, so everything is inside VSF.
// A puzzle as the page keeps it: {mode, n, K: [kind per cell: 0 free, 1 rack, 2 computer, 3 virus, 4 virus of the second kind], k: number of firewalls, S: [cells of the solution],
// T: [1 = no firewall possible], W: [firewalls at the start], mv: how many of them stand wrong, J, E: the net of Leitungen}.
// Inside the solver m is the mode, C the cells [{x, y}], A the neighbours for a virus, B those for the network
const VSF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function board(m,n,R){const C=[],id=new Map();if(m==="waben"){for(let y=0;y<2*n-1;y++){const o=Math.abs(y-n+1);for(let i=0;i<2*n-1-o;i++)C.push({x:i*2+o,y})}}else for(let y=0;y<n;y++)for(let x=0;x<n;x++)C.push({x,y});
 C.forEach((c,i)=>id.set(c.x+","+c.y,i));const G=D=>C.map(c=>D.map(([a,b])=>id.get((c.x+a)+","+(c.y+b))).filter(q=>q!=null)),D4=[[1,0],[-1,0],[0,1],[0,-1]];
 if(m==="waben"){const A=G([[2,0],[-2,0],[1,1],[-1,1],[1,-1],[-1,-1]]);return{C,A,B:A}}const B=G(D4);if(m==="ecke")return{C,A:G([...D4,[1,1],[-1,1],[1,-1],[-1,-1]]),B};
 if(m==="leitung"){const A=C.map(()=>[]),add=(a,b)=>{A[a].push(b);A[b].push(a)};C.forEach((c,i)=>{c.j=[R()*.36-.18,R()*.36-.18];const r=c.x<n-1?i+1:null,d=c.y<n-1?i+n:null;if(r!=null&&R()<.84)add(i,r);if(d!=null&&R()<.84)add(i,d);if(r!=null&&d!=null&&R()<.3)R()<.5?add(i,d+1):add(r,d)});return{C,A,B:A}}
 return{C,A:B,B}}
const flood=(A,from,ok)=>{const s=new Uint8Array(A.length),q=[];for(const f of from)if(!s[f]){s[f]=1;q.push(f)}for(let i=0;i<q.length;i++)for(const b of A[q[i]])if(!s[b]&&ok(b)){s[b]=1;q.push(b)}return s};
// Vertex flow between two sets of cells: at least so many firewalls are needed. w: 1 = wall/rack, 2 = no firewall possible, 0 = open
function flow(p,w,src,dst,lim){const N=w.length,A=p.A,S=flood(A,src,b=>w[b]===2);for(const d of dst)if(S[d])return 1e9;const D=flood(A,dst,b=>w[b]===2);
 // through[i]: flow leaves i to nx[i] and came from pv[i]; layers: 2i = in, 2i+1 = out
 const nx=new Int16Array(N).fill(-1),pv=new Int16Array(N).fill(-1),f=new Map();let F=0;const inf=i=>w[i]===2;const fl=new Map(),ky=(a,b)=>a*N+b,thru=new Int16Array(N);
 for(;;){const P=new Int32Array(2*N).fill(-2),q=[];for(let i=0;i<N;i++)if(S[i]){P[2*i+1]=-1;q.push(2*i+1)}let end=-1;
  for(let h=0;h<q.length&&end<0;h++){const u=q[h],i=u>>1;if(u&1){for(const b of A[i]){if(w[b]===1||S[b])continue;if(P[2*b]===-2){P[2*b]=u;if(D[b]){end=2*b;break}q.push(2*b)}}if(end<0&&!S[i]&&thru[i]>0&&P[2*i]===-2){P[2*i]=u;q.push(2*i)}}
   else{if((inf(i)||thru[i]===0)&&P[2*i+1]===-2){P[2*i+1]=u;q.push(2*i+1)}for(const a of A[i])if(!S[a]&&P[2*a+1]===-2&&(fl.get(ky(a,i))||0)>0){P[2*a+1]=u;q.push(2*a+1)}}}
  if(end<0)return F;for(let v=end;P[v]>=0;v=P[v]){const u=P[v],a=u>>1,b=v>>1;if(a===b){(u&1)?thru[a]--:thru[a]++}else if(u&1)fl.set(ky(a,b),(fl.get(ky(a,b))||0)+1);else fl.set(ky(b,a),fl.get(ky(b,a))-1)}
  if(++F>lim)return F}}
// All sets of firewalls of size k (or smaller, none needless). Stops after max sets or when the work gets too much
function solve(p,k,max=2,opt={}){const N=p.C.length,w=new Uint8Array(N),V=[],V2=[],P=[];p.K.forEach((x,i)=>{w[i]=x===1?1:x>1||p.T&&p.T[i]?2:0;if(x===2)P.push(i);if(x===3)V.push(i);if(x===4)V2.push(i)});
 const out=[],net=!p.free&&!opt.nonet;let work=opt.work||20000,cut=false;const st=[];
 const path=()=>{const go=(src,goal)=>{const d=new Int16Array(N).fill(999),pr=new Int16Array(N).fill(-1);let q=[...src];q.forEach(i=>d[i]=0);while(q.length){const z=[],s=[];for(let h=0;h<q.length;h++){const i=q[h];for(const b of p.A[i]){if(w[b]===1)continue;const e=w[b]===0?1:0;if(d[i]+e<d[b]){d[b]=d[i]+e;pr[b]=i;if(goal(p.K[b])){const r=[];for(let c=b;c>=0;c=pr[c])if(w[c]===0)r.push(c);return r}e?z.push(b):q.push(b)}}}q=z}return null};
  return go(V,x=>x===2||x===4)||(V2.length?go(V2,x=>x===2||x===3):null)};
 const rec=()=>{if(out.length>=max)return;if(--work<0){cut=true;return}const r=k-st.length;
  if(net&&P.length>1){const I=flood(p.A,[...V,...V2],b=>w[b]===2),s=flood(p.B,[P[0]],b=>w[b]!==1&&!I[b]);if(P.some(q=>!s[q]))return}
  const z=path();if(!z){out.push(st.slice().sort((a,b)=>a-b));return}if(!z.length||!r)return;
  if(flow(p,w,V,[...P,...V2],r)>r||V2.length&&(flow(p,w,V2,[...P,...V],r)>r||flow(p,w,P,[...V,...V2],r)>r))return;
  for(let i=0;i<z.length;i++){w[z[i]]=1;st.push(z[i]);rec();st.pop();w[z[i]]=2;if(out.length>=max)break}for(const c of z)w[c]=0};
 rec();out.cut=cut;return out}
function least(p,hi,max,opt){for(let k=1;k<=hi;k++){const s=solve(p,k,max,opt);if(s.cut&&!s.length)return null;if(s.length)return{k,s}}return null}
const sick=(p,S)=>{const w=new Set(S),V=[],W=[];p.K.forEach((x,i)=>{if(x===3)V.push(i);if(x===4)W.push(i)});const ok=b=>p.K[b]!==1&&!w.has(b),a=flood(p.A,V,ok);if(!W.length)return a;const b=flood(p.A,W,ok);return a.map((x,i)=>b[i]?x?3:2:x)};
// Ausbruch: day on which the virus would reach every firewall; the i-th one placed must stand on day i
const days=(p,S)=>{const w=new Set(S),d=new Map(),q=[];p.K.forEach((x,i)=>{if(x===3){d.set(i,0);q.push(i)}});for(let h=0;h<q.length;h++)if(!w.has(q[h]))for(const b of p.A[q[h]])if(!d.has(b)&&p.K[b]!==1){d.set(b,d.get(q[h])+1);q.push(b)}return S.map(c=>[c,d.has(c)?d.get(c):99]).sort((a,b)=>a[1]-b[1])};
const inTime=(p,S)=>days(p,S).every((x,i)=>x[1]>=i+1);
const KR={6:[3,4],8:[4,6],10:[5,8],12:[7,10]},kr=(z,l)=>{const[a,b]=KR[z];return l===0?[a,Math.ceil((a+b)/2)]:l===2?[Math.floor((a+b)/2),b]:[a,b]},sg=(p,S)=>{const n=p.n,r=Array(n).fill(0),c=Array(n).fill(0);S.forEach(i=>{r[p.C[i].y]++;c[p.C[i].x]++});return r+"|"+c};
// Generator: grows one clean area and some infected ones, the cells between them become racks and firewalls.
// Every other solution found is broken by opening a rack inside one area, until only the wanted one is left
function attempt(m,n,R,l=1){const Z=m==="waben"?n*2:n,B=board(m,n,R),N=B.C.length,[lo,hi]=kr(Z,l),big=Z/2-3,p={m,n,...B,K:Array(N).fill(0)};if(m==="ausbruch")p.free=1;
 const nv=m==="zwei"?2+(big>1):m==="ausbruch"?1+(big>1):1+big-(big>1&&R()<.5),A=B.A,reg=new Int8Array(N).fill(-1),fr=[];
 const cls=r=>r===0?2:m==="zwei"&&r===2?4:3,sd=[];for(const i of shuf([...Array(N).keys()],R)){if(sd.length>nv)break;if(sd.some(j=>j===i||A[i].includes(j)||A[i].some(q=>A[j].includes(q))))continue;reg[i]=sd.length;sd.push(i);}
 if(sd.length<=nv)return null;const bad=(i,r)=>A[i].some(q=>reg[q]>=0&&reg[q]!==r);
 const area=sd.map(i=>[i]),live=sd.map(()=>1),want=.36+R()*.16;for(let g=0;g<N*20&&live.some(x=>x);g++){let r=R()<want?0:1+(R()*nv|0);if(!live[r])continue;const z=[];for(const a of area[r])for(const q of B.B[a])if(reg[q]<0&&!bad(q,r))z.push(q);if(!z.length){live[r]=0;continue}const q=z[R()*z.length|0];reg[q]=r;area[r].push(q)}
 if(area.some((a,i)=>a.length<(i?N*.05:N*.25)))return null;
 const edge=[];for(let i=0;i<N;i++)if(reg[i]<0){p.K[i]=1;const c=new Set(A[i].filter(q=>reg[q]>=0).map(q=>cls(reg[q])));if(c.size>1)edge.push(i)}
 const k=lo+(R()*(hi-lo+1)|0),S=[],cw=Array(nv+1).fill(0);const sd2=e=>{const f=A[e].filter(q=>reg[q]>=0),c=f.filter(q=>reg[q]===0).length;return Math.min(c,2)+Math.min(f.length-c,2)+R()*1.2};for(const[e]of edge.map(e=>[e,sd2(e)]).sort((a,b)=>b[1]-a[1])){if(S.length>=k)break;const t=S.filter(x=>A[e].includes(x)).length;if(t>1||t&&R()<.6)continue;const rs=[...new Set(A[e].map(q=>reg[q]).filter(q=>q>0))];if(rs.some(q=>cw[q]>=(nv===1?4:3)))continue;rs.forEach(q=>cw[q]++);S.push(e)}if(S.length<k)return null;
 for(let r=1;r<=nv;r++)if(!S.some(e=>A[e].some(q=>reg[q]===r)))return null;S.forEach(e=>p.K[e]=0);const w=new Set(S);
 // racks inside the areas; every area stays in one piece, every firewall keeps its two sides
 const dn=(m==="leitung"?.06:m==="ecke"||m==="waben"?.3:.2)+R()*.08,okA=()=>area.every((a,r)=>{const o=a.filter(i=>!p.K[i]);if(!o.length)return false;const f=flood(r?A:B.B,[o[0]],b=>reg[b]===r&&!p.K[b]);return o.every(i=>f[i])})&&S.every(e=>new Set(A[e].filter(q=>reg[q]>=0&&!p.K[q]).map(q=>cls(reg[q]))).size>1);
 let c=0;for(const i of shuf([...Array(N).keys()].filter(i=>reg[i]>=0),R)){if(c>=N*dn)break;p.K[i]=1;if(okA())c++;else p.K[i]=0}
 const deg=i=>A[i].filter(q=>p.K[q]!==1&&!w.has(q)).length,put=(r,x,c)=>{let t=0;for(const g of[1,0])for(const i of shuf(area[r],R).sort((a,b)=>deg(b)-deg(a))){if(t>=c)return;if(p.K[i]||A[i].some(q=>p.K[q]>1)||g&&A[i].some(q=>w.has(q)||A[q].some(z=>p.K[z]===x)))continue;p.K[i]=x;t++}return t};
 for(let r=1;r<=nv;r++){put(r,cls(r),cw[r]>2?2:1);if(!area[r].some(i=>p.K[i]>2))return null}put(0,2,2+Math.min(big,2));if(p.K.filter(x=>x===2).length<2)return null;
 if(m==="tabu")p.T=p.K.map((x,i)=>x===0&&!w.has(i)&&R()<.3?1:0);S.sort((a,b)=>a-b);p.k=k;p.S=S;
 {const key=S+"",lim=60;let r;for(let it=0;;it++){r=solve(p,k,2,{work:2500});if(r.cut&&r.length<2)return null;const o=r.find(x=>x+""!==key);if(!o)break;if(it>=lim)return null;
   const x=sick(p,o),ov=new Set(o);let done=false;const Q=[];
   for(const e of[...S.filter(i=>!ov.has(i)),...o.filter(i=>!w.has(i))])for(const q of A[e])if(p.K[q]===1){const u=new Set(A[q].filter(z=>p.K[z]!==1&&!w.has(z)).map(z=>cls(reg[z])));if(u.size===1)Q.push([q,A[q].filter(z=>w.has(z)).length*2+A[q].filter(z=>p.K[z]!==1&&!w.has(z)).length+R()])}
   if(Q.length&&R()<.85){const q=Q.sort((a,b)=>b[1]-a[1])[0][0],z=A[q].find(z=>p.K[z]!==1&&!w.has(z));p.K[q]=0;reg[q]=reg[z];area[reg[z]].push(q);done=true}
   if(!done){const t=sick(p,S),d=shuf([...Array(N).keys()].filter(i=>p.K[i]===0&&!w.has(i)&&!!x[i]!==!!t[i]&&!A[i].some(q=>p.K[q]>1)),R);if(!d.length||p.K.filter(x=>x>1).length>=(m==='ecke'||m==='waben'?7:6)+big*3+(big>1?2:0))return null;p.K[d[0]]=t[d[0]]?t[d[0]]===2?4:3:2;if(p.T)p.T[d[0]]=0}}
  const c0=solve(p,k-1,1,{nonet:1,work:2500});p.bind=c0.length?1:0;if(m==="tabu"){const z=solve({...p,T:null},k,2,{work:2500});if(z.length<2)return null}
  const e=solve(p,k+1,300,{work:4000}).filter(x=>x.length===k+1);p.score=e.length+60*p.bind}
 return fin(p,R)}
function fin(p,R){const{m,K,S}=p,N=K.length,s=sick(p,S),f=s.reduce((a,x)=>a+(x?1:0),0),fc=K.filter(x=>x!==1).length;if(f<fc*.22||f>fc*.75)return null;
 if(S.filter(i=>p.A[i].some(j=>K[j]>2)).length>S.length*.5)return null;
 return p}
// Randzahlen: a board with many solutions, the numbers at the edge leave one
function base(m,n,R){const p={m,n,...board(m,n,R)},N=n*n,big=n/2-3;p.K=Array(N).fill(0);const den=.25+R()*.1;for(let i=0;i<N;i++)if(R()<den)p.K[i]=1;
 let best=[0];const seen=new Uint8Array(N);for(let i=0;i<N;i++)if(!p.K[i]&&!seen[i]){const f=flood(p.B,[i],b=>!p.K[b]);let c=0;f.forEach((x,j)=>{if(x){seen[j]=1;c++}});if(c>best[0])best=[c,f]}if(best[0]<N*.55)return null;for(let i=0;i<N;i++)if(!best[1][i])p.K[i]=1;
return p}
function seed(p,x,c,R){const N=p.K.length;let t=0;for(const i of shuf([...Array(N).keys()],R)){if(t>=c)break;if(p.K[i]||p.K.some((y,j)=>y>1&&(p.A[i].includes(j)||y===x&&p.A[i].some(q=>p.A[j].includes(q)))))continue;p.K[i]=x;t++}return t===c}
function attemptR(n,R,l=1){const[lo,hi]=kr(n,l),big=n/2-3,p=base("rand",n,R);if(!p||!seed(p,3,1+big,R)||!seed(p,2,2+Math.min(2,big),R))return null;
 const r=least(p,hi,300,{work:6000});if(!r||r.k<lo||r.s.cut||r.s.length<4||r.s.length>=300)return null;const M=new Map();r.s.forEach(x=>{const g=sg(p,x);M.set(g,(M.get(g)||0)+1)});const u=r.s.filter(x=>M.get(sg(p,x))===1);if(!u.length)return null;p.k=r.k;p.S=u[R()*u.length|0];p.score=r.s.length;return fin(p,R)}
// Ausbruch: one firewall a day, then the virus spreads. Few of the possible walls are ready in time
function attemptA(n,R,l=1){const[lo,hi]=kr(n,l),big=n/2-3,p=base("ausbruch",n,R);if(!p||!seed(p,3,1,R)||!seed(p,2,2+big,R))return null;p.free=1;for(let k=2;k<=hi+1;k++){const s=solve(p,k,400,{work:3000}),g=s.filter(x=>inTime(p,x));if(!g.length)continue;if(k<lo||s.length<6||g.length>s.length*.2)return null;p.k=k;p.S=g[0];p.score=Math.round(s.length/g.length*10)/10;const q=fin(p,R);return q}return null}
// Umbauen: the firewalls of a normal puzzle, some of them moved nearby
function wrong(p,R){const N=p.K.length,q=[1,2,3,3][p.n/2-3],W=p.S.slice();for(const i of shuf([...W.keys()],R).slice(0,q)){const c=shuf([...Array(N).keys()].filter(j=>p.K[j]===0&&!W.includes(j)&&!p.S.includes(j)&&Math.abs(p.C[j].x-p.C[p.S[i]].x)+Math.abs(p.C[j].y-p.C[p.S[i]].y)<4),R);if(!c.length)return null;W[i]=c[0]}return{...p,m:"umbau",W,mv:q}}
const make=(m,n,R,l)=>{if(m==="rand")return attemptR(n,R,l);if(m==="ausbruch")return attemptA(n,R,l);if(m==="umbau"){const p=attempt("classic",n,R,l);return p&&wrong(p,R)}return attempt(m,n,R,l)};
// Levels: the score counts the tempting wrong ways (sets that need one firewall more; Randzahlen: sets that fit without the numbers;
// Ausbruch: walls that would hold, for each one that is ready in time). [up to here Leicht, from here Schwer] for the four sizes
const SC={classic:[[9,14],[13,26],[18,32],[30,46]],rand:[[8,18],[14,24],[22,95],[40,115]],tabu:[[2,6],[3,9],[7,15],[11,24]],zwei:[[11,19],[12,23],[20,36],[30,50]],ecke:[[5,9],[9,12],[11,17],[16,24]],ausbruch:[[6,9],[8.5,17],[12,30],[16,50]],waben:[[5,9],[6,11],[9,14],[17,23]],leitung:[[5,11],[9,18],[15,27],[23,38]]},LV=["leicht","mittel","schwer"];
// What the page keeps: the board itself is made again by fr(), only the net of Leitungen has to be stored (J: shifts, E: lines)
function pack(p,m){const o={mode:m,n:p.n,K:p.K,k:p.k,S:p.S};if(p.T)o.T=p.T;if(p.W){o.W=p.W;o.mv=p.mv}if(m==="leitung"){o.J=p.C.map(c=>c.j.map(x=>+x.toFixed(3)));o.E=p.A.flatMap((l,i)=>l.filter(b=>b>i).map(b=>[i,b]))}return o}
const FC=new Map(),WC=new WeakMap();
function fr(p){const{mode:m,n}=p;if(m==="leitung"){let f=WC.get(p);if(!f){const C=p.K.map((_,i)=>({x:i%n,y:i/n|0,j:p.J[i]})),A=C.map(()=>[]);p.E.forEach(([a,b])=>{A[a].push(b);A[b].push(a)});WC.set(p,f={C,A,B:A})}return f}
 const k=(m==="waben"||m==="ecke"?m:"x")+n;if(!FC.has(k))FC.set(k,board(m,n));return FC.get(k)}
const open=p=>({...fr(p),m:p.mode,n:p.n,K:p.K,T:p.T,k:p.k,S:p.S,free:p.mode==="ausbruch"?1:0});
// One puzzle of a level; the same seed gives the same puzzle. After some tries outside the level the nearest one is taken
function gen(mode,n,lv,seed){const R=rng(seed),l=LV.indexOf(lv),[a,b]=SC[mode==="umbau"?"classic":mode][mode==="waben"?n-3:n/2-3];let best=null,bd=1e9,ok=0;
 for(let i=0;i<60000&&ok<(n>10?3:8);i++){const p=make(mode,n,R,l);if(!p)continue;ok++;const s=p.score,d=l===0?Math.max(0,s-a):l===2?Math.max(0,b-s):Math.max(0,a-s,s-b);if(d<bd){bd=d;best=p}if(!d)break}return best&&pack(best,mode)}
// Is this set of firewalls a solution? rand: also the numbers at the edge. Ausbruch is watched by run()
function good(p,S){const q=open(p),s=sick(q,S),w=new Set(S),P=[];if(S.length!==p.k||S.some(i=>p.K[i]||p.T&&p.T[i]))return false;for(let i=0;i<p.K.length;i++){const x=p.K[i];if(x===2){if(s[i])return false;P.push(i)}if(x===3&&s[i]!==1||x===4&&s[i]!==2)return false}
 if(p.mode==="rand"&&sg(q,S)!==sg(q,p.S))return false;const f=flood(q.B,[P[0]],b=>p.K[b]!==1&&!w.has(b));return P.every(i=>f[i])}
// Ausbruch: the firewalls in the order in which they were set. After each one the viruses go one cell further, after the last one as far as they get.
// inf: infected cells (day + 1), nxt: the cells that come next, lost: a computer is reached, held: no computer can be reached any more
function run(p,O){const q=open(p),N=p.K.length,I=new Uint8Array(N),w=new Set();p.K.forEach((x,i)=>{if(x===3)I[i]=1});
 const nx=()=>{const r=new Set();for(let i=0;i<N;i++)if(I[i])for(const b of q.A[i])if(!I[b]&&p.K[b]!==1&&!w.has(b))r.add(b);return r};
 O.forEach((c,d)=>{w.add(c);nx().forEach(b=>I[b]=d+2)});for(let d=O.length;O.length>=p.k;d++){const r=nx();if(!r.size)break;r.forEach(b=>I[b]=d+2)}
 const f=flood(q.A,[...I.keys()].filter(i=>I[i]),b=>p.K[b]!==1&&!w.has(b));return{inf:I,nxt:nx(),lost:p.K.some((x,i)=>x===2&&I[i]),held:!p.K.some((x,i)=>x===2&&f[i])}}
// Ausbruch: firewalls that still save all computers from here, in the order in which they are needed; null if it is too late
function ahead(p,O){const r=run(p,O),left=p.k-O.length;if(r.held)return[];if(r.lost||left<1)return null;const K=p.K.map((x,i)=>r.inf[i]?3:O.includes(i)?1:x),q={...open(p),K,free:1};
 for(let k=1;k<=left;k++){const g=solve(q,k,400,{work:20000}).filter(x=>inTime(q,x));if(g.length)return days(q,(g.find(x=>x.every(i=>p.S.includes(i)))||g[0])).map(x=>x[0])}return null}
return{rng,shuf,board,flood,solve,sick,days,inTime,make,sg,pack,fr,open,gen,good,run,ahead,LV}},VS=VSF();
if(typeof module!=="undefined")module.exports=VS;
