// Senro: puzzles and the solver. A puzzle only counts as solvable if every cell follows step by step, without guessing; that also proves that there is exactly one solution.
// Directions 0 N, 1 E, 2 S, 3 W. The track in a cell is a mask of directions (0 = none); dom[c] holds the masks still possible, one bit per mask.
// p: w, h, mode, sp (signs and special cells: end A to D, st station, tun tunnel, sw switch, x crossing), giv (pieces given at the start),
// cols, rows (numbers at the edge, null = missing), stops (stations in their order, m = cells from A), sv (solution), way (cells from A to B)
// Levels: 1 = counting and what fits together, 2 = also no loops, no dead parts, order of the stations, 3 = also: try a piece, look one step ahead
const SR=(()=>{
const DX=[0,1,0,-1],DY=[-1,0,1,0],PC=n=>{let k=0;for(;n;n&=n-1)k++;return k};
const HAS=[0,0,0,0];for(let d=0;d<4;d++)for(let s=0;s<16;s++)if(s>>d&1)HAS[d]|=1<<s;
const bitsOf=t=>{let r=0;for(const s of t)r|=1<<s;return r},EMPTY=1,CURVE=bitsOf([3,6,12,9]),NORM=bitsOf([0,3,5,6,9,10,12]),ONE=bitsOf([1,2,4,8]),TRI=bitsOf([7,11,13,14]),CROSS=1<<15;
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const nb=(p,c,d)=>{const x=c%p.w+DX[d],y=(c/p.w|0)+DY[d];return x<0||y<0||x>=p.w||y>=p.h?-1:y*p.w+x};
const lines=p=>{const L=[];for(let x=0;x<p.w;x++)L.push([p.cols[x],[...Array(p.h).keys()].map(y=>y*p.w+x)]);for(let y=0;y<p.h;y++)L.push([p.rows[y],[...Array(p.w).keys()].map(x=>y*p.w+x)]);return L};
// Fixed cells: end (label, line), tunnel (pair), switch, crossing, stop (order or minute)
function start(p){const n=p.w*p.h,dom=Array(n).fill(NORM),sp=p.sp;for(const k in sp){const t=sp[k].t;dom[k]=t==="end"||t==="tun"?ONE:t==="sw"?TRI:t==="x"?CROSS:NORM&~EMPTY}for(const c in p.giv)dom[c]&=1<<p.giv[c];return dom}
const QS=new WeakMap();
function prep(p){if(QS.has(p))return QS.get(p);const n=p.w*p.h,N=[];for(let c=0;c<n;c++)N.push([0,1,2,3].map(d=>nb(p,c,d)));
  const tun=[],lab=new Map(),line=new Map(),ends=[];for(const k in p.sp){const s=p.sp[k],c=+k;if(s.t==="tun")(tun[s.i]=tun[s.i]||[]).push(c);if(s.t==="end"){ends.push(c);line.set(c,s.l||0)}}
  if(p.stops){lab.set(p.stops[0].c,p.stops[0]);for(const s of p.stops)lab.set(s.c,s)}
  const L=lines(p).filter(l=>l[0]!=null),of=Array.from({length:n},(_,c)=>L.map((l,i)=>l[1].includes(c)?i:-1).filter(i=>i>=0)),q={n,N,L,of,tun,lab,line,ends,two:p.mode==="zwei",x:Uint8Array.from({length:n},(_,c)=>p.sp[c]&&p.sp[c].t==="x"?1:0),tn:Int16Array.from({length:n},(_,c)=>p.sp[c]&&p.sp[c].t==="tun"?p.sp[c].i:-1)};QS.set(p,q);return q}
// Neighbours fit together, numbers at the edge. from: the only cell that has changed since the last time (all of them if left out)
function basic(p,q,dom,from){const KU=p.mode==="kurven",W=KU?CURVE:0xFFFE,todo=from==null?[...Array(q.n).keys()]:[from],inQ=new Uint8Array(q.n),LD=new Uint8Array(q.L.length);for(const c of todo){inQ[c]=1;for(const l of q.of[c])LD[l]=1}
  const set=(c,a)=>{dom[c]=a;for(const l of q.of[c])LD[l]=1;if(!inQ[c]){inQ[c]=1;todo.push(c)}};
  for(;;){
    while(todo.length){const c=todo.pop();inQ[c]=0;
      for(let d=0;d<4;d++){const e=q.N[c][d];let a=dom[c];
        if(e<0)a&=~HAS[d];else{const r=HAS[d^2];if(!(dom[e]&r))a&=~HAS[d];else if(!(dom[e]&~r))a&=HAS[d]}
        if(a!==dom[c]){if(!a)return false;set(c,a)}
        if(e>=0){let b=dom[e];const r=HAS[d^2];if(!(a&HAS[d]))b&=~r;else if(!(a&~HAS[d]))b&=r;if(b!==dom[e]){if(!b)return false;set(e,b)}}}}
    for(let i=0;i<LD.length;i++){if(!LD[i])continue;LD[i]=0;const k=q.L[i][0],cs=q.L[i][1];let lo=0,hi=0;for(const c of cs){const y=dom[c]&W;if(y)hi++;if(y===dom[c])lo++}
      if(lo>k||hi<k)return false;if(lo===hi)continue;
      if(lo===k||hi===k)for(const c of cs){const y=dom[c]&W;if(y&&y!==dom[c])set(c,lo===k?dom[c]&~y:y)}}
    if(!todo.length&&!LD.includes(1))return true}}
const nodeOf=(q,c,d)=>q.x[c]&&!(d&1)?c+q.n:c;
function okSeq(p,q,cs){let last=null,dir=0;for(let i=0;i<cs.length;i++){const s=q.lab.get(cs[i]);if(!s)continue;
  if(last){const k=s.k-last.s.k;if(Math.abs(k)!==1||(dir&&k!==dir))return false;dir=k;if(s.m!=null&&last.s.m!=null&&i-last.i!==(s.m-last.s.m)*k)return false}last={s,i}}return true}
// Loops, separate pieces, order of the stops
function net(p,q,dom){let ch=false;const n=q.n,uf=new Int16Array(2*n),f=a=>{while(uf[a]!==a)a=uf[a]=uf[uf[a]];return a};
  for(let i=0;i<2*n;i++)uf[i]=i;
  const must=c=>!(dom[c]&EMPTY),adj=q.lab.size?Array.from({length:n},()=>[]):null,open=[];
  for(const[a,b]of q.tun)uf[f(a)]=f(b);
  for(let c=0;c<n;c++)for(const d of[1,2]){const e=q.N[c][d];if(e<0||!(dom[c]&HAS[d])||!(dom[e]&HAS[d^2]))continue;
    if(!(dom[c]&~HAS[d])||!(dom[e]&~HAS[d^2])){const a=f(nodeOf(q,c,d)),b=f(nodeOf(q,e,d));if(a===b)return null;uf[a]=b;if(adj){adj[c].push(e);adj[e].push(c)}}else open.push([c,d,e])}
  const ln=new Int8Array(2*n).fill(-1),cnt=new Uint8Array(2*n);for(const c of q.ends){const r=f(c),l=q.line.get(c);if(ln[r]>=0&&ln[r]!==l)return null;ln[r]=l;cnt[r]++}
  // Pieces that are certain: u1 and u2 are the first two, more is true if there are others
  let u1=-1,u2=-1,more=false;const use=r=>{if(u1<0)u1=r;else if(r!==u1){if(u2<0)u2=r;else if(r!==u2)more=true}};
  for(let c=0;c<n;c++)if(must(c)){use(f(c));if(q.x[c])use(f(c+n))}
  const E=q.ends.length,frag=new Map();
  if(!q.two&&u2>=0)for(const c of q.ends)if(cnt[f(c)]===E)return null;
  if(adj){const seen=new Set();for(let c=0;c<n;c++)if(must(c)&&!seen.has(c)&&adj[c].length<2){const cs=[c];seen.add(c);for(let a=c;;){const b=adj[a].find(v=>!seen.has(v));if(b==null)break;seen.add(b);cs.push(b);a=b}if(!okSeq(p,q,cs))return null;frag.set(cs[0],cs);frag.set(cs[cs.length-1],cs.slice().reverse())}}
  for(const[c,d,e]of open){const a=f(nodeOf(q,c,d)),b=f(nodeOf(q,e,d));let bad=a===b||(ln[a]>=0&&ln[b]>=0&&ln[a]!==ln[b]);
    if(!bad&&!q.two&&cnt[a]+cnt[b]===E)bad=more||u1>=0&&u1!==a&&u1!==b||u2>=0&&u2!==a&&u2!==b;
    if(!bad&&adj&&frag.has(c)&&frag.has(e))bad=!okSeq(p,q,[...frag.get(c).slice().reverse(),...frag.get(e)]);
    if(bad){dom[c]&=~HAS[d];dom[e]&=~HAS[d^2];if(!dom[c]||!dom[e])return null;ch=true}}
  // Cells that no end can reach stay empty
  const R=new Uint8Array(n),st=[...q.ends];for(const c of st)R[c]=1;
  while(st.length){const c=st.pop(),N=q.N[c];for(let d=0;d<4;d++){const e=N[d];if(e>=0&&!R[e]&&dom[c]&HAS[d]&&dom[e]&HAS[d^2]){R[e]=1;st.push(e)}}if(q.tn[c]>=0)for(const e of q.tun[q.tn[c]])if(!R[e]){R[e]=1;st.push(e)}}
  for(let c=0;c<n;c++)if(!R[c]&&dom[c]!==EMPTY){if(!(dom[c]&EMPTY))return null;dom[c]=EMPTY;ch=true}
  return ch}
function prop(p,q,dom,lv,from){for(;;){if(!basic(p,q,dom,from))return false;from=null;if(lv<2)return true;const r=net(p,q,dom);if(r===null)return false;if(!r)return true}}
const done=dom=>dom.every(s=>!(s&s-1));
function solve(p,lv,dom){const q=prep(p);dom=(dom||start(p)).slice();if(!prop(p,q,dom,lv))return null;if(done(dom))return net(p,q,dom)===null?null:dom;if(lv<3)return dom;
  for(let ch=true;ch&&!done(dom);){ch=false;for(let c=0;c<q.n;c++){for(let s=dom[c];s&&dom[c]&dom[c]-1;s&=s-1){const b=s&-s,t=dom.slice();t[c]=b;if(!prop(p,q,t,2,c)){dom[c]&=~b;if(!prop(p,q,dom,2,c))return null;ch=true}}}}
  return dom}
// Counts the solutions by trying everything, only for tests
function count(p,lim=2){const q=prep(p);let k=0;const go=dom=>{if(k>=lim||!basic(p,q,dom))return;if(done(dom)){if(net(p,q,dom)!==null)k++;return}let b=-1;for(let c=0;c<q.n;c++)if(dom[c]&dom[c]-1&&(b<0||PC(dom[c])<PC(dom[b])))b=c;for(let s=dom[b];s;s&=s-1){const t=dom.slice();t[b]=s&-s;go(t)}};go(start(p));return k}

function layout(mode,w,h,R){const n=w*h,p={w,h,mode,sp:{},giv:{}},m=Array(n).fill(0),N=c=>[0,1,2,3].map(d=>nb(p,c,d)),ri=k=>R()*k|0,sp=p.sp,big=n>60;
  const path=(a,b)=>{const D=Array(n).fill(1e9),P=[],S=new Set();D[a]=0;for(;;){let c=-1;for(let i=0;i<n;i++)if(!S.has(i)&&D[i]<1e9&&(c<0||D[i]<D[c]))c=i;if(c<0)return false;S.add(c);if(c===b)break;N(c).forEach((e,d)=>{if(e>=0&&(!m[e]&&!sp[e]||e===b)){const v=D[c]+.25+R()*2;if(v<D[e]){D[e]=v;P[e]=[c,d]}}})}
    for(let c=b;c!==a;){const[e,d]=P[c];m[c]|=1<<(d^2);m[e]|=1<<d;c=e}return true};
  const free=()=>{for(let i=0;i<99;i++){const c=ri(n);if(!m[c]&&!sp[c])return c}return 0},edge=()=>{for(let i=0;i<99;i++){const c=free(),x=c%w,y=c/w|0;if(x===0||y===0||x===w-1||y===h-1)return c}return free()},put=(c,o)=>(sp[c]=o,c),dist=(a,b)=>Math.abs(a%w-b%w)+Math.abs((a/w|0)-(b/w|0));
  const A=put(edge(),{t:"end",s:"A"}),B=put(edge(),{t:"end",s:"B"});if(dist(A,B)<Math.max(w,h)/2)return null;
  if(mode==="zwei"){const C=put(edge(),{t:"end",s:"C",l:1}),D=put(edge(),{t:"end",s:"D",l:1});if(dist(C,D)<w/2||!path(A,B)||!path(C,D))return null}
  else if(mode==="tunnel"){let a=A;for(let i=0;i<(big?2:1);i++){const s=put(free(),{t:"tun",i}),e=put(free(),{t:"tun",i});if(dist(s,e)<Math.min(w,h)/2||!path(a,s))return null;a=e}if(!path(a,B))return null}
  else{if(!path(A,B))return null;
    if(mode==="weiche"){const C=put(edge(),{t:"end",s:"C"}),cs=[...m.keys()].filter(c=>m[c]&&!sp[c]&&dist(c,A)>1&&dist(c,B)>1&&dist(c,C)>1);if(!cs.length||m[C])return null;const s=put(cs[ri(cs.length)],{t:"sw"});if(!path(s,C))return null}
    if(mode==="kreuz"){let k=big?3:1+ri(2);for(let i=0;i<300&&k;i++){const c=ri(n);if(sp[c]||PC(m[c])!==2||!(CURVE>>m[c]&1))continue;const o=[0,1,2,3].filter(d=>!(m[c]>>d&1)),e=N(c)[o[0]],f=N(c)[o[1]];if(e<0||f<0)continue;const g=N(e)[o[1]];if(m[e]||m[f]||m[g]||sp[e]||sp[f]||sp[g])continue;
      m[c]=15;m[e]=1<<(o[0]^2)|1<<o[1];m[g]=1<<(o[1]^2)|1<<(o[0]^2);m[f]=1<<(o[1]^2)|1<<o[0];put(c,{t:"x"});k--}if(k>(big?1:0))return null}}
  // Grow detours until enough of the board is covered
  const goal=n*(.5+R()*.13);let u=m.filter(Boolean).length;
  for(let i=0;i<n*40&&u<goal;i++){const c=ri(n),d=ri(4);if(!(m[c]>>d&1))continue;const e=N(c)[d],s=(d+(R()<.5?1:3))%4,a=N(c)[s],b=N(e)[s];if(a<0||b<0||m[a]||m[b]||sp[a]||sp[b]||(sp[c]&&sp[c].t==="x")||(sp[e]&&sp[e].t==="x"))continue;
    m[c]^=1<<d|1<<s;m[e]^=1<<(d^2)|1<<s;m[a]=1<<(s^2)|1<<d;m[b]=1<<(s^2)|1<<(d^2);u+=2}
  if(u<goal*.9)return null;
  p.sv=m;p.A=A;const cu=c=>CURVE>>m[c]&1&&!sp[c],wt=mode==="kurven"?c=>cu(c)?1:0:c=>m[c]?1:0;p.cols=[...Array(w).keys()].map(x=>[...Array(h).keys()].reduce((s,y)=>s+wt(y*w+x),0));p.rows=[...Array(h).keys()].map(y=>[...Array(w).keys()].reduce((s,x)=>s+wt(y*w+x),0));
  p.way=trace(p,A);
  if([...Array(w).keys()].filter(x=>![...Array(h).keys()].some(y=>m[y*w+x])).length+[...Array(h).keys()].filter(y=>!m.slice(y*w,y*w+w).some(Boolean)).length>1)return null;
  if(mode==="bahnhof"||mode==="fahrplan"){const W=p.way,k=n<30?2:n<60?3:n<100?4:6;p.stops=[{c:A,k:0,m:mode==="fahrplan"?1:null}];for(let i=1;i<=k;i++){const j=Math.round(W.length*(i/(k+1)+(R()-.5)*.14)),c=W[j];if(sp[c])return null;sp[c]={t:"st",s:mode==="fahrplan"?j:i,m:mode==="fahrplan"};p.stops.push({c,k:i,m:mode==="fahrplan"?j+1:null})}p.stops.push({c:B,k:k+1,m:mode==="fahrplan"?W.length:null})}
  return p}
// The cells in the order the train passes them, from an end; at the switch it takes the branch br
function trace(p,a,br=0){const W=[a];let c=a,d=[0,1,2,3].find(d=>p.sv[a]>>d&1);for(let i=0;i<999;i++){c=nb(p,c,d);W.push(c);const s=p.sp[c];if(s&&s.t==="end")return W;const from=d^2;
  if(s&&s.t==="tun"){c=+Object.keys(p.sp).find(k=>+k!==c&&p.sp[k].t==="tun"&&p.sp[k].i===s.i);W.push(c);d=[0,1,2,3].find(d=>p.sv[c]>>d&1)}
  else if(s&&s.t==="x");else d=[0,1,2,3].filter(d=>p.sv[c]>>d&1&&d!==from)[s&&s.t==="sw"?br:0]}return W}
function generate(mode,[w,h],lv,seed,ms=20000){const R=rng(seed),L={leicht:1,mittel:2,schwer:3}[lv],t0=Date.now();
  while(Date.now()-t0<ms){const p=layout(mode,w,h,R);if(!p)continue;const n=w*h,ord=[...Array(n).keys()].map(c=>[R(),c]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]),lim=n*(mode==="luecken"?1.25:1)*(lv==="leicht"?.3:lv==="mittel"?.2:.14);
    if(mode==="luecken"){const T=[...Array(w+h).keys()].map(i=>[R(),i]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);for(const i of T.slice(0,Math.round((w+h)*(L===1?.25:.4))))(i<w?p.cols:p.rows)[i<w?i:i-w]=null}
    // Mega, hard: some pieces from the start, otherwise the search takes too long on a phone
    let k=0;if(n>99&&L===3)for(const c of ord.filter(c=>p.sv[c]&&!p.sp[c]).slice(0,mode==="kurven"?13:5)){p.giv[c]=p.sv[c];k++}
    let dom=solve(p,L);while(dom&&!done(dom)&&k<=lim){const c=ord.find(c=>dom[c]&dom[c]-1&&p.sv[c]);const z=c==null?ord.find(c=>dom[c]&dom[c]-1):c;p.giv[z]=p.sv[z];dom[z]=1<<p.sv[z];k++;dom=solve(p,L,dom)}
    if(!dom||!done(dom)||k>lim||dom.some((s,c)=>s!==1<<p.sv[c]))continue;
    const fin=()=>{const d=solve(p,L);return d&&done(d)};
    if(n<100||L<3)for(const c of Object.keys(p.giv)){const v=p.giv[c];delete p.giv[c];if(!fin())p.giv[c]=v}
    if(L>1){const d=solve(p,L-1);if(d&&done(d))continue}
    p.size=[w,h];return p}return null}
return{generate,solve,count,trace,nb,done,PC}})();
if(typeof module!=="undefined")module.exports=SR;
