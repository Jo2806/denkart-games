// Datenring (Kanjō): boards, solver, generator, and what the player sees of the ring. No texts in here, and nothing that depends on the clock:
// the daily puzzle must be the same on every device.
// Rule: turn the tiles until ONE closed ring runs through every tile and meets the computers in the order 1, 2, 3 ... (either way round).
// Sides run clockwise from the right, K = 4 (squares) or 6 (hexagons). A strand [a,b] joins two sides of a tile; a position of a tile is a list of strands.
// Puzzle p: t[c] = the tile in one position ("?" = straight or curve, the player has to find out), sol[c], start[c] = number of a position in ops(g,p)[c],
// num[c] = number of the computer (0: none), k = how many | fix[c]: stands from the start | gap: tiles between two computers (Im Takt) | col, nc: ring of each
// computer and computers per ring (Zwei Ringe, each ring counts from 1) | ar[c]: tile with an arrow, its strand runs from the first side to the second | pair, mate: tiles that turn together | total = strands
const DR=(()=>{
const SZ={klein:[5,6],mittel:[6,8],gross:[7,10],mega:[9,12]},SZH={klein:[4,5],mittel:[5,6],gross:[6,8],mega:[8,10]};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const GC={};
function board(p){const m=p.mode,W=p.W,H=p.H,hex=m==="hex",wrap=m==="randlos",key=(hex?"h":wrap?"r":"q")+W+"x"+H;if(GC[key])return GC[key];const K=hex?6:4,at=new Map(),xy=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){at.set(x+","+y,xy.length);xy.push([x,y])}
  const nb=xy.map(([x,y])=>{const o=y&1;return(hex?[[1,0],[o,1],[o-1,1],[-1,0],[o-1,-1],[o,-1]]:[[1,0],[0,1],[-1,0],[0,-1]]).map(([a,b])=>{let X=x+a,Y=y+b;if(wrap){X=(X+W)%W;Y=(Y+H)%H}const q=at.get(X+","+Y);return q===undefined?-1:q})}),s3=Math.sqrt(3);
  // P: middle of each tile in units of its width, W and H: size of the board in the same units
  return GC[key]={n:xy.length,K,nb,hex,wrap,P:xy.map(([x,y])=>hex?[x+.5+(y&1)*.5,y*s3/2+1/s3]:[x+.5,y+.5]),W:hex?W+(H>1?.5:0):W,H:hex?(H-1)*s3/2+2/s3:H}}
const mask=o=>o.reduce((m,[a,b])=>m|1<<a|1<<b,0);
// A tile t = its strands in one position; all positions = its turns, without the ones that look the same. arrow: strands have a direction
const nk=(o,ar)=>o.map(([a,b])=>ar?a+">"+b:Math.min(a,b)+"-"+Math.max(a,b)).sort().join(),turn=(o,r,K)=>o.map(([a,b])=>[(a+r)%K,(b+r)%K]);
function kinds(K,t,ar){if(t==="?")return[1,2,3].filter(d=>d<=K/2).flatMap(d=>kinds(K,[[0,d]]));const o=[],S=new Set();for(let r=0;r<K;r++){const q=turn(t,r,K),k=nk(q,ar);if(!S.has(k)){S.add(k);o.push(q)}}return o}
// All positions of every tile; kept beside the puzzle, not saved with it
const ops=(g,p)=>p.ops||(Object.defineProperty(p,"ops",{value:p.t.map((t,c)=>kinds(g.K,t,p.ar&&p.ar[c])),enumerable:false,configurable:true}),p.ops);
// ---- walk along the ring from strand s of tile c, only over tiles that stand (cur[c] >= 0). Returns null if a rule is broken
let work=0; // steps of the solver, to end the search for a better puzzle (never the clock)
function check(p,g,cur,c0,ends){work++;const ops=p.ops,K=g.K;for(let s0=0;s0<ops[c0][cur[c0]].length;s0++){
  const st=ops[c0][cur[c0]][s0],half=out=>{const L=[];let c=c0,s=st,side=out;for(;;){const q=g.nb[c][side];if(q<0)return{L,end:-1,bad:true};if(cur[q]<0){if(ends)ends.add(q);return{L,end:q}};const f=(side+K/2)%K,o=ops[q][cur[q]],t=o.find(x=>x[0]===f||x[1]===f);if(!t)return{L,bad:true};
      if(q===c0&&t===st)return{L,loop:true};const fw=t[0]===f;L.push([q,fw]);side=fw?t[1]:t[0];c=q;if(L.length>999)return{L,bad:true}}};
  const A=half(st[1]);if(A.bad)return false;let ch,loop=false;if(A.loop){loop=true;ch=[[c0,true],...A.L]}else{const B=half(st[0]);if(B.bad)return false;ch=[...B.L.reverse().map(([c,f])=>[c,!f]),[c0,true],...A.L]}
  if(!rules(p,ch,loop))return false}return true}
// ends: the open tiles where the walked pieces stop; only there can something new become impossible
function rules(p,ch,loop){const N=p.total;let K=p.k;
  let dir=0;if(p.ar)for(const[c,f]of ch)if(p.ar[c]){const d=f?1:-1;if(dir&&d!==dir)return false;dir=d}
  if(p.col){let k=-1,z=0;for(const[c]of ch)if(p.col[c]>=0){if(k>=0&&p.col[c]!==k)return false;k=p.col[c];z++}if(loop&&(k<0||z<p.nc[k]))return false;K=k<0?0:p.nc[k]}
  else if(loop&&ch.length<N)return false;
  if(p.gap){const L=ch.length,ix=[];ch.forEach(([c],i)=>{if(p.num[c])ix.push(i)});if(!ix.length)return L<=p.gap;for(let i=1;i<ix.length;i++)if(ix[i]-ix[i-1]!==p.gap+1)return false;if(ix[0]>p.gap||L-1-ix[ix.length-1]>p.gap)return false;return!loop||ix[0]+L-ix[ix.length-1]===p.gap+1}
  if(K>1){let a=0,w=0;for(const[c]of ch){const b=p.num[c];if(!b)continue;if(a){const u=b===a%K+1,v=a===b%K+1;if(!u&&!v)return false;if(K>2){const d=u?1:-1;if(w&&d!==w)return false;w=d;if(p.ar&&dir&&d!==dir)return false}}a=b}}
  return true}
// ---- Solver: lvl 1 = neighbours, and a position that breaks a rule at once; lvl 2 = also "what follows if I turn it like this"
function solver(p,g){const O=ops(g,p),K=g.K,n=g.n,M=O.map(o=>o.map(mask)),full=O.map(o=>(1<<o.length)-1);
  const S=()=>{const D=Int32Array.from(full),cur=new Int32Array(n).fill(-1);return{D,cur,E:new Set()}},cp=s=>({D:s.D.slice(),cur:s.cur.slice(),E:new Set()});
  // propagate; false on contradiction
  const prop=(s,Q)=>{const{D,cur}=s;for(let h=0;h<Q.length;h++){const c=Q[h];let on=0,off=0;for(let r=0;r<M[c].length;r++)if(D[c]>>r&1){on|=M[c][r];off|=~M[c][r]}
      if(!D[c])return false;if(cur[c]<0&&!(D[c]&D[c]-1)){cur[c]=31-Math.clz32(D[c]);if(!check(p,g,cur,c,s.E))return false}
      if(mate[c]&&cur[c]>=0){const[q,x]=mate[c],N=D[q]&1<<((cur[c]+x)%M[q].length);if(N!==D[q]){D[q]=N;if(!N)return false;Q.push(q)}}
      for(let d=0;d<K;d++){const q=g.nb[c][d],f=(d+K/2)%K,a=on>>d&1,b=off>>d&1;if(q<0){if(!b)return false;continue}if(a&&b)continue;let N=D[q];for(let r=0;r<M[q].length;r++)if(N>>r&1&&(M[q][r]>>f&1)!==a)N&=~(1<<r);if(N!==D[q]){D[q]=N;if(!N)return false;Q.push(q)}}}return true};
  const mate=p.mate||{},start=()=>{const s=S();const Q=[];for(let c=0;c<n;c++){for(let d=0;d<K;d++)if(g.nb[c][d]<0)for(let r=0;r<M[c].length;r++)if(M[c][r]>>d&1)s.D[c]&=~(1<<r);if(p.fix&&p.fix[c])s.D[c]=1<<p.sol[c];Q.push(c)}return prop(s,Q)?s:null};
  // one: every open tile where a piece of the ring ends: positions that break a rule at once are out. Returns false on a contradiction
  const one=s=>{while(s.E.size){const c=s.E.values().next().value;s.E.delete(c);if(s.cur[c]>=0)continue;let hit=false;for(let r=0;r<M[c].length;r++)if(s.D[c]>>r&1){s.cur[c]=r;const ok=check(p,g,s.cur,c);s.cur[c]=-1;if(!ok){s.D[c]&=~(1<<r);hit=true}}
      if(hit&&!prop(s,[c]))return false}return true},
    // two: assume a position and see what follows. at: goes on behind the last tile that was solved
    two=(s,at)=>{for(let i=0;i<n;i++){const c=(at+i)%n;if(s.cur[c]>=0)continue;for(let r=0;r<M[c].length;r++)if(s.D[c]>>r&1){const x=cp(s);x.D[c]=1<<r;if(!prop(x,[c])||!one(x)){s.D[c]&=~(1<<r);return prop(s,[c])&&one(s)?c:-2}}}return-1},
    open=s=>s.cur.reduce((a,x)=>a+(x<0),0);
  const run=lvl=>{const s=start();if(!s)return{bad:true};const o0=open(s);if(!one(s))return{bad:true};const o1=open(s);let th=0,at=0;if(lvl>1)while(open(s)){at=two(s,at);if(at===-2)return{bad:true};if(at<0)break;th++}return{open:open(s),o0,o1,th,s}};
  // Full search: how many solutions (up to max)
  const count=(max=2)=>{let k=0,nodes=0;const sols=[];(function go(s){if(k>=max||nodes>2e5)return;nodes++;if(!one(s))return;let b=-1,bz=99;for(let c=0;c<n;c++)if(s.cur[c]<0){let z=0;for(let v=s.D[c];v;v&=v-1)z++;if(z<bz){bz=z;b=c}}if(b<0){k++;sols.push([...s.cur]);return}for(let r=0;r<M[b].length;r++)if(s.D[b]>>r&1){const x=cp(s);x.D[b]=1<<r;if(prop(x,[b]))go(x)}})(start());return{k:nodes>2e5?-1:k,sols}};
  return{run,count}}
// Im Takt in big boards has fewer tiles with two cables: every computer needs a tile with one, and they all have the same distance.
// The number of these tiles varies there from try to try, because the length of the ring has to be divisible by the number of computers
// ---- Generator: a random ring (backbite), then computers until logic alone solves it
function ring(g,W,H,R){const n=g.n,ri=k=>Math.floor(R()*k);let P=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)P.push(y*W+(y&1?W-1-x:x));
  const adj=(a,b)=>g.nb[a].includes(b);let k=0,min=n*25;for(;;){if(R()<.5)P.reverse();const e=P[n-1],N=g.nb[e].filter(q=>q>=0&&q!==P[n-2]),q=N[ri(N.length)],i=P.indexOf(q);if(i<0)continue;const T=P.slice(i+1).reverse();P=P.slice(0,i+1).concat(T);if(++k>min&&adj(P[0],P[n-1]))return P;if(k>n*3000)return null}}
// Tiles with two cables: faces of the board are turned over as long as every tile keeps 2 or 4 cables, then the pieces are joined to `want` rings
function lay(g,W,H,P,R,share,want,bridge){const n=g.n,K=g.K,ri=k=>Math.floor(R()*k),mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
  const on=Array.from({length:n},()=>Array(K).fill(0)),op=d=>(d+K/2)%K;P.forEach((c,i)=>{const q=P[(i+1)%n],d=g.nb[c].indexOf(q);on[c][d]=1;on[q][op(d)]=1});
  const deg=c=>on[c].reduce((a,b)=>a+b,0),flip=(c,d)=>{const q=g.nb[c][d];on[c][d]^=1;on[q][op(d)]^=1};
  const faces=[];for(let c=0;c<n;c++){if(K===4){const b=g.nb[c][0],d=g.nb[c][1];if(b>=0&&d>=0)faces.push([[c,0],[c,1],[b,1],[d,0]])}else for(const[i,j]of[[0,1],[1,2]]){const a=g.nb[c][i],b=g.nb[c][j];if(a>=0&&b>=0)faces.push([[c,i],[c,j],[a,(i+2)%6]])}}
  const goal=Math.round(n*share),fc=faces.map(f=>[...new Set(f.flatMap(([c,d])=>[c,g.nb[c][d]]))]);let z=0;for(let t=0;t<n*(K===6?200:60)&&z<goal;t++){const i=ri(faces.length),was=fc[i].filter(c=>deg(c)>K-2).length;faces[i].forEach(e=>flip(...e));const w=fc[i].filter(c=>deg(c)>K-2).length;if(fc[i].some(c=>deg(c)<2||deg(c)>K)||w<was&&R()<.85)faces[i].forEach(e=>flip(...e));else z+=w-was}
  if(z<goal*.75)return null;
  const sd=on.map(o=>o.map((x,d)=>x?d:-1).filter(d=>d>=0)),dbl=sd.map((s,c)=>s.length>2?c:-1).filter(c=>c>=0),br=new Set(dbl.filter(c=>sd[c].length===4&&R()<bridge)),A=s=>[[s[0],s[1]],[s[2],s[3]]],B=s=>[[s[1],s[2]],[s[3],s[0]]],X=(s,i)=>s.length===4?(i%2?B(s):A(s)):[[[0,1],[2,3],[4,5]],[[1,2],[3,4],[5,0]],[[0,1],[2,5],[3,4]],[[1,2],[3,0],[4,5]],[[2,3],[4,1],[5,0]]][i%5],v=Array(n).fill(0);
  const st=sd.map((s,c)=>s.length===2?[s]:br.has(c)?[[s[0],s[2]],[s[1],s[3]]]:X(s,v[c]=ri(s.length===4?2:5))),fl=(c,to)=>{const o=v[c];v[c]=to??(sd[c].length===4?1-o:(o+1+ri(4))%5);st[c]=X(sd[c],v[c]);return o};
  const loops=()=>{const id=new Map(),L=[];for(let c=0;c<n;c++)st[c].forEach((s,i)=>{if(id.has(c*3+i))return;let q=c,j=i,o=s[1];const w=[];do{id.set(q*3+j,L.length);w.push(q);q=g.nb[q][o];const f=op(o);j=st[q].findIndex(x=>x.includes(f));o=st[q][j][0]===f?st[q][j][1]:st[q][j][0]}while(!(q===c&&j===i));L.push(w)});return{L,id}},free=dbl.filter(c=>!br.has(c));
  let l=loops();for(let t=0;t<200&&l.L.length>want;t++){const j=mix(free.filter(c=>new Set(st[c].map((_,i)=>l.id.get(c*3+i))).size>1));if(!j.length)return null;const o=fl(j[0]),q=loops();if(q.L.length<l.L.length)l=q;else fl(j[0],o)}
  for(let t=0;t<200&&l.L.length<want;t++){if(!free.length)return null;const c=free[ri(free.length)],o=fl(c);const q=loops();if(q.L.length>want||q.L.length>l.L.length&&Math.min(...q.L.map(x=>x.length))<n*.3)fl(c,o);else l=q}
  if(l.L.length!==want||want>1&&Math.min(...l.L.map(x=>x.length))<n*.25)return null;
  return{st,L:l.L,free,v,step(){const c=free[ri(free.length)],o=fl(c);const q=loops();if(q.L.length!==want){fl(c,o);return false}this.L=q.L;return true}}}
function generate(m,[W,H],lv,seed){const g=board({mode:m,W,H}),small=W*H<=30&&m!=="hex"||W*H<=20,n=g.n,K=g.K,R=rng(Math.imul(seed,7919)+W*31+H),ri=k=>Math.floor(R()*k),mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
  const inner=g.nb.filter(l=>l.filter(q=>q>=0).length===K).length,share=inner/n*(m==="schlaufen"?.8:(small?{leicht:.42,mittel:.6,schwer:.8}:{leicht:.35,mittel:.5,schwer:.62})[lv]*(g.wrap||m==="hex"&&lv==="schwer"?.85:1)*(m==="takt"&&n>60?n>90?.7:.85:1)),noNum=m==="takt";
  let best=null,got=0;work=0;const lim=n>70?5e4:9e4;for(let tr=0;tr<80;tr++){if(work>(best?lim:60*lim))break;const P=ring(g,W,H,R);if(!P)continue;const Y=lay(g,W,H,P,R,noNum?share*(.88+.2*R()):share,m==="zwei"?2:1,m==="schlaufen"?0:.08);if(!Y)continue;
    let gap=0,set=[];const single=c=>Y.st[c].length===1;
    if(m==="takt"){const T=Y.L[0].length;let ok=false;const Gs=[];for(let k=4;k<=T/3;k++)if(T%k===0&&k>=n/(n>90?12:9.5)&&k<=n/4)Gs.push(T/k);if(!Gs.length)continue;for(let t=0;t<900&&!ok;t++){if(t)Y.step();const s=Y.L[0];for(const G of mix(Gs))for(let o=0;o<G&&!ok;o++){const q=s.filter((_,i)=>i%G===o);if(q.every(single)){ok=true;set=q;gap=G-1}}}if(!ok)continue}
    let st=Y.st.map(s=>s.map(x=>x.slice())),seq=Y.L[0].slice();
    const p={mode:m,W,H,lv,total:Y.L.reduce((a,l)=>a+l.length,0),num:Array(n).fill(0),fix:Array(n).fill(0),k:0,gap};
    p.t=st.map(s=>s.map(x=>x.slice()));const sing=[...Array(n).keys()].filter(single);
    if(m==="verdeckt")for(const c of mix(sing).slice(0,Math.round(sing.length*{leicht:.3,mittel:.45,schwer:.6}[lv])))p.t[c]="?";
    if(m==="einbahn"){p.ar=Array(n).fill(0);const on=new Set(mix(sing).slice(0,Math.round(sing.length*{leicht:.6,mittel:.45,schwer:.35}[lv])));if(ri(2))seq.reverse();seq.forEach((c,i)=>{if(on.has(c)){const q=seq[(i+1)%seq.length];let[a,b]=st[c][0];if(g.nb[c][b]!==q)[a,b]=[b,a];st[c][0]=[a,b];p.t[c]=[[a,b]];p.ar[c]=1}})}
    if(m==="paar"){const f=mix(Y.free),k=Math.min(26,Math.floor(f.length*.42));p.mate={};p.pair=[];for(let i=0;i<k;i++)p.pair.push([f[2*i],f[2*i+1]].sort((a,b)=>a-b));p.pair.sort((a,b)=>a[0]-b[0])}
    ops(g,p);p.sol=st.map((s,c)=>p.ops[c].findIndex(o=>nk(o,p.ar&&p.ar[c])===nk(s,p.ar&&p.ar[c])));if(p.sol.some(x=>x<0))continue;
    if(p.pair)for(const[a,b]of p.pair){const x=(p.sol[b]-p.sol[a]+2)%2;p.mate[a]=[b,x];p.mate[b]=[a,x]}
    const label=()=>{p.num.fill(0);if(m==="zwei"){p.col=Array(n).fill(-1);p.nc=[0,0];Y.L.forEach((l,i)=>{for(const c of l)if(set.includes(c)&&p.col[c]<0){p.col[c]=i;p.num[c]=++p.nc[i]}});return}let k=0;for(const c of seq)if(set.includes(c))p.num[c]=++k;p.k=k};
    const base=Math.max(4,Math.round(Math.sqrt(n)*({leicht:1,mittel:.8,schwer:.65}[lv]))),max=Math.round(n*(small?.4:.28));
    if(m==="zwei"){const z=Math.max(3,Math.round(base*.6));for(const l of Y.L){const q=mix(l.filter(single)).slice(0,z);set.push(...q)}if(set.length<2*z)continue}
    else if(!noNum){const o=ri(seq.length);seq=seq.slice(o).concat(seq.slice(0,o));for(let i=0;i<base;i++){let j=Math.round(i*seq.length/base);while(j<seq.length&&(!single(seq[j])||set.includes(seq[j])))j++;if(j<seq.length)set.push(seq[j])}if(set.length<4)continue}
    label();const S=solver(p,g),lvl=lv==="leicht"?1:2;let q=S.run(lvl),fixed=0;if(q.bad)continue;
    // more computers near the places where the logic is stuck, tiles that already stand only if that is not enough
    while(q.open){const op=[...Array(n).keys()].filter(c=>q.s.cur[c]<0),near=mix([...new Set(op.flatMap(c=>[c,...g.nb[c]]))].filter(c=>c>=0&&single(c)&&!set.includes(c)));if(!noNum&&set.length<max&&near.length){let b=null;for(const c of near.slice(0,4)){set.push(c);label();const z=S.run(lvl);set.pop();if(!b||z.open<b.z.open)b={c,z}}set.push(b.c);label();q=b.z}else{p.fix[mix(op)[0]]=1;q=S.run(lvl);if(++fixed>Math.max(2,n*.12))break}if(q.bad)break}
    if(q.open||q.bad)continue;
    // Take away what is not needed: first the tiles that stand from the start, then computers
    const less=()=>{const z=S.run(lvl);if(z.open||z.bad)return false;q=z;return true};
    for(const c of mix([...Array(n).keys()].filter(c=>p.fix[c]))){p.fix[c]=0;if(!less())p.fix[c]=1}
    if(!noNum)for(const c of mix(set)){if(set.length<=(lv==="leicht"?base:m==="zwei"?6:4))break;const old=set;set=set.filter(x=>x!==c);label();if(p.nc&&Math.min(...p.nc)<(n>20?3:2)||!less()){set=old;label()}}
    const nf=p.fix.reduce((a,b)=>a+b,0),sc=nf*3+(lv==="schwer"?-q.o1-q.th:lv==="mittel"?Math.abs(q.o1-n*.2):0);
    if(!best||sc<best.sc){const start=p.sol.map((s,c)=>{const k=p.ops[c].length;return p.fix[c]||k<2?s:(s+1+ri(k-1))%k});if(p.pair)for(const[a,b]of p.pair){const f=p.fix[a]||p.fix[b];start[a]=f?p.sol[a]:1-p.sol[a];start[b]=f?p.sol[b]:1-p.sol[b]}
      best={sc,p:{...p,start,num:p.num.slice(),fix:p.fix.slice(),info:{o0:q.o0,o1:q.o1,th:q.th,fix:nf,comp:set.length,tr,d:Y.free.length}}};if(p.col){best.p.col=p.col.slice();best.p.nc=p.nc.slice()}}
    if(++got>=(lv==="leicht"?2:small?14:n>50?3:8))break}
  return best&&best.p}
// ---- What the player sees ----
// The chains over the tiles as they lie now. col["c/i"] = colour of strand i of tile c (gold, r0 to r3, or missing: loose), num[c] = "ok" | "bad" | "" for a computer,
// chains, early = rings closed too early, link = strands that go on at both ends, solved
const TONES=4;
function look(p,g,cur){const O=ops(g,p),K=g.K,id=new Map(),CH=[],strand=(q,f)=>O[q][cur[q]].findIndex(x=>x.includes(f));
  for(let c=0;c<g.n;c++)O[c][cur[c]].forEach((st,i)=>{if(id.has(c*3+i))return;const walk=out=>{const L=[];let q=c,o=out;for(;;){const m=g.nb[q][o];if(m<0)return[L,0];const f=(o+K/2)%K,j=strand(m,f);if(j<0)return[L,0];if(m===c&&j===i)return[L,1];const s=O[m][cur[m]][j],fw=s[0]===f;L.push([m,j,fw]);o=fw?s[1]:s[0];q=m}},
      [A,l]=walk(st[1]),B=l?[]:walk(st[0])[0].map(([a,b,f])=>[a,b,!f]),w=[...B.reverse(),[c,i,true],...A];w.forEach(([a,b])=>id.set(a*3+b,CH.length));CH.push({w,loop:!!l})});
  const total=O.reduce((a,o,c)=>a+o[cur[c]].length,0),col={},num={},pn=c=>p.num[c],good=(a,b,d,k)=>b===(a-1+d+k)%k+1,early=[];let tone=0,link=0;
  // A ring keeps its colour while other tiles turn: the colour goes by its first tile
  const T=p.mode==="zwei"?[0,2,3]:[0,1,2,3],used=[],next=ch=>{const a=Math.min(...ch.w.map(x=>x[0]*3+x[1]));let k=a%T.length;for(let i=0;i<T.length&&used.includes(k);i++)k=(k+1)%T.length;if(used.length>=T.length-1)used.length=0;used.push(k);early.push(ch);return"r"+T[k]};
  for(const ch of CH){const w=ch.w,L=w.length,ix=[],set=(i,j,v)=>{for(let k=i;k<=j;k++){const[a,b]=w[k%L];col[a+"/"+b]=v}};w.forEach(([c],i)=>{if(pn(c))ix.push(i)});link+=ch.loop?L:Math.max(0,L-2);
    // Zwei Ringe: a chain takes the colour of its computers; both colours in one chain are wrong
    let KK=p.k,ok1="gold",cl=ch.loop&&L<total;if(p.col){const cs=new Set(ix.map(i=>p.col[w[i][0]]));if(cs.size>1){for(const i of ix)num[w[i][0]]="bad";if(ch.loop)set(0,L-1,next(ch));continue}
      if(!cs.size){if(ch.loop)set(0,L-1,next(ch));continue}const k=[...cs][0];KK=p.nc[k];ok1=["gold","r1"][k];cl=ch.loop&&ix.length<KK}
    if(cl)set(0,L-1,next(ch));const P=[],at=i=>pn(w[i%L][0]);for(let k=0;k+1<ix.length;k++)P.push([ix[k],ix[k+1]]);if(ch.loop&&ix.length>1)P.push([ix[ix.length-1],ix[0]+L]);
    // The direction of the numbers in this chain: with arrows it is given, otherwise the one that fits more pairs
    let d=0;if(p.ar)for(const[c,,f]of w)if(p.ar[c]){d=f?1:-1;break}if(!d&&KK){const up=P.filter(([a,b])=>good(at(a),at(b),1,KK)).length,dn=P.filter(([a,b])=>good(at(a),at(b),-1,KK)).length;d=up>=dn?1:-1}
    const cnt={};for(const q of P){const o=p.gap?q[1]-q[0]===p.gap+1:good(at(q[0]),at(q[1]),d,KK);if(o&&!cl)set(q[0],q[1],ok1);for(const i of q){const c=w[i%L][0];cnt[c]=cnt[c]||[0,0];cnt[c][o?0:1]++}}
    for(const c in cnt)num[c]=cnt[c][1]?"bad":cnt[c][0]>1?"ok":""}
  const solved=CH.every(c=>c.loop&&rules(p,c.w.map(x=>[x[0],x[2]]),true));return{col,num,CH,early,link,total,solved}}
return{SZ,SZH,board,ops,generate,solver,look,rng}})();
if(typeof module!=="undefined")module.exports=DR;
