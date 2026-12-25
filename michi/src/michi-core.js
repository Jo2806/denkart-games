// Michi: puzzles for every game type. A puzzle is a way through all cells, some of its numbers are given.
// Every step of thinned puzzles is checked by a solver that only deduces, so there is exactly one solution and no guessing.
// It is one function so that it can also run in a worker (see makeP in michi.html).
function MIcore(){
const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const D8=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
// Cells and neighbours. hole: set of positions that are not part of the board
function board(m,[W,H],hole){const at=new Map(),P=[],hex=m==='waben';for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!hole||!hole.has(y*W+x)){at.set(x+','+y,P.length);P.push([x,y])}
 const S=m==='schraeg'?D8:m==='springer'?KN:[[1,0],[0,1],[-1,0],[0,-1]],nb=P.map(([x,y])=>{const o=[];
  if(hex){const k=y&1;for(const[a,b]of[[1,0],[-1,0],[k,1],[k-1,1],[k,-1],[k-1,-1]])o.push(at.get((x+a)+','+(y+b)))}
  else if(m==='wegweiser')for(const[a,b]of D8)for(let i=1;i<Math.max(W,H);i++)o.push(at.get((x+a*i)+','+(y+b*i)));
  else for(const[a,b]of S)o.push(at.get(m==='randlos'?((x+a+W)%W)+','+((y+b+H)%H):(x+a)+','+(y+b)));return[...new Set(o.filter(v=>v!==undefined))]});
 return{W,H,P,nb,n:P.length,hex}}
// A way through all cells: grow at the end, otherwise turn a piece around (Posa)
function way(g,r,loop){for(let tr=0;tr<40;tr++){let q=[r()*g.n|0];const s=new Int16Array(g.n).fill(-1);s[q[0]]=0;
  for(let it=0;it<g.n*900;it++){const e=q[q.length-1];const f=g.nb[e].filter(c=>s[c]<0);
   if(q.length===g.n&&(!loop||g.nb[e].includes(q[0]))){if(it>g.n*12)return q}
   if(f.length&&r()<.95){let c=f[r()*f.length|0];s[c]=q.length;q.push(c)}
   else{const c=g.nb[e][r()*g.nb[e].length|0],i=s[c];if(i<0||i>=q.length-2)continue;const t=q.slice(i+1).reverse();q.length=i+1;for(const v of t){s[v]=q.length;q.push(v)}}
   if(r()<.03){q.reverse();q.forEach((c,i)=>s[c]=i)}}}return null}
// The same order in every browser (the daily puzzle must be the same everywhere), so no sort() with random numbers
const mix=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// link[k]: is number k followed by k+1; out[c]: cells the next number may be in, inn[c]: the previous one
function rules(p,g){const n=g.n,ok=p.wall&&p.wall.length?(()=>{const s=new Set(p.wall.map(([a,b])=>a*n+b));return(a,b)=>!s.has(a*n+b)&&!s.has(b*n+a)})():()=>true;
 let out=g.nb.map((l,c)=>l.filter(d=>ok(c,d)));if(p.arr)out=g.nb.map((l,c)=>p.arr[c]===null?[]:l.filter(d=>dir(g,c,d)===p.arr[c]));
 const inn=out.map(()=>[]);out.forEach((l,c)=>l.forEach(d=>inn[d].push(c)));const nx=Array.from({length:n},(_,k)=>k+1<n?k+1:-1);
 if(p.len.length>1){let s=0;for(const l of p.len){s+=l;nx[s-1]=-1}}if(p.loop)nx[n-1]=0;const pv=Array(n).fill(-1);nx.forEach((b,a)=>{if(b>=0)pv[b]=a});return{n,out,inn,nx,pv}}
const dir=(g,c,d)=>{const[x,y]=g.P[c],[a,b]=g.P[d];return D8.findIndex(z=>z[0]===Math.sign(a-x)&&z[1]===Math.sign(b-y))};
function solver(R){const n=R.n,w=(n+31)>>5,bits=l=>{const a=new Uint32Array(w);for(const c of l)a[c>>5]|=1<<(c&31);return a},O=R.out.map(bits),I=R.inn.map(bits),tmp=new Uint32Array(w),on=new Uint32Array(w),tw=new Uint32Array(w);
 const cnt=(A,k)=>{let s=0;for(let i=0;i<w;i++){let v=A[k*w+i];v-=v>>>1&0x55555555;v=(v&0x33333333)+(v>>>2&0x33333333);s+=Math.imul(v+(v>>>4)&0x0F0F0F0F,0x01010101)>>>24}return s};
 const start=cl=>{const A=new Uint32Array(n*w);for(let k=0;k<n;k++)for(let c=0;c<n;c++)A[k*w+(c>>5)]|=1<<(c&31);cl.forEach((c,k)=>{if(c>=0){A.fill(0,k*w,k*w+w);A[k*w+(c>>5)]=1<<(c&31)}});return A};
 // lv 0: for a number only one cell is left. lv 1: also, for a cell only one number is left. false = contradiction
 const step=(A,B,k,j)=>{tmp.fill(0);for(let i=0;i<w;i++){let v=A[j*w+i];while(v){const b=31-Math.clz32(v&-v);v&=v-1;const N=B[i*32+b];for(let q=0;q<w;q++)tmp[q]|=N[q]}}let ch=0,z=0;for(let i=0;i<w;i++){const o=A[k*w+i],v=(o&tmp[i])>>>0;if(v!==o){A[k*w+i]=v;ch=1}z|=v}return z?ch:-1};
 let runs=0;
 const run=(A,lv)=>{runs++;const done=new Uint8Array(n);for(let ch=1;ch;){ch=0;
   for(let k=0;k<n;k++)if(R.pv[k]>=0){const r=step(A,O,k,R.pv[k]);if(r<0)return false;ch|=r}
   for(let k=n-1;k>=0;k--)if(R.nx[k]>=0){const r=step(A,I,k,R.nx[k]);if(r<0)return false;ch|=r}
   for(let k=0;k<n;k++)if(!done[k]&&cnt(A,k)===1){done[k]=1;for(let j=0;j<n;j++)if(j!==k){let z=0;for(let i=0;i<w;i++){const o=A[j*w+i],v=(o&~A[k*w+i])>>>0;if(v!==o){A[j*w+i]=v;ch=1}z|=v}if(!z)return false}}
   if(!lv&&ch)continue;
   on.fill(0);tw.fill(0);for(let k=0;k<n;k++)for(let i=0;i<w;i++){const v=A[k*w+i];tw[i]|=on[i]&v;on[i]|=v}
   for(let c=0;c<n;c++)if(!(on[c>>5]>>>(c&31)&1))return false;
   if(lv)for(let k=0;k<n;k++)for(let i=0;i<w;i++){const u=(A[k*w+i]&~tw[i])>>>0;if(u&&(u!==A[k*w+i]||cnt(A,k)>1)){if(u&(u-1))return false;A.fill(0,k*w,k*w+w);A[k*w+i]=u;ch=1;break}}}
  return true};
 const full=A=>{for(let k=0;k<n;k++)if(cnt(A,k)!==1)return false;return true};
 // lv 2: also try a number in a cell and find the contradiction
 const solve=(cl,lv)=>{const A=start(cl);if(!run(A,Math.min(lv,1)))return null;if(lv<2)return full(A)?A:null;
  for(let ch=1;ch&&!full(A);){ch=0;for(let k=0;k<n&&!ch;k++){const m=cnt(A,k);if(m<2||m>3)continue;for(let c=0;c<n;c++)if(A[k*w+(c>>5)]>>>(c&31)&1){const B=A.slice();B.fill(0,k*w,k*w+w);B[k*w+(c>>5)]=1<<(c&31);if(!run(B,1)){A[k*w+(c>>5)]&=~(1<<(c&31));if(!run(A,1))return null;ch=1;break}}}}return full(A)?A:null};
 return{solve,runs:()=>runs}}
const LV={leicht:0,mittel:1,schwer:2};
// Leicht: with many neighbours the first solver keeps nearly every second number, so these types use the second one and stop at a share of given numbers
const EASY={schraeg:.42,waben:.33,springer:.3};
// How often a player has to think: walks along the known numbers as long as only one cell is free for the next one, and counts how often that ends
function thinks(p,R){const n=R.n,pos=Array(n).fill(-1),free=Array(n).fill(true),put=k=>{pos[k]=p.sv[k];free[p.sv[k]]=false};p.given.forEach(put);
 for(let t=0;;){let did=false,w=-1;for(let k=0;k<n;k++)if(pos[k]<0){const a=R.pv[k],b=R.nx[k],A=a>=0&&pos[a]>=0?R.out[pos[a]].filter(c=>free[c]):null,B=b>=0&&pos[b]>=0?R.inn[pos[b]].filter(c=>free[c]):null;if(!A&&!B)continue;if(w<0)w=k;
   if((A&&B?A.filter(c=>B.includes(c)):A||B).length===1){put(k);did=true}}
  if(!did){if(w<0)return t;t++;put(w)}}}
// Mittel and Schwer: the one of several puzzles that asks for the most thinking; Schwer takes longer in the large sizes, so they get fewer tries
function generate(m,size,level,seed){if(level==='leicht')return make(m,size,level,seed);const c=size[0]*size[1],t=level==='mittel'?3:c<=50?8:c<=70?4:c<=90?2:1;let b=null,v=-1;
 for(let i=0;i<t;i++){const p=make(m,size,level,seed+i*1000003);if(!p)continue;const q=t>1?thinks(p,rules(p,p.g)):0;if(q>v){v=q;b=p}}return b}
function make(m,size,level,seed){const r=rnd(seed*7919+13),[W,H]=size;let hole=null;
 for(let tr=0;tr<60;tr++){
  let g=board(m,size),q=null;
  // Holes: a way through the whole board gets shorter where it makes a U-turn; the two cells of the bend become a hole
  if(m==='luecken'){const w=way(g,r);if(!w)continue;hole=new Set();let t=Math.round(W*H*.07);if(r()<.5)hole.add(w.shift());
   for(const i of mix([...Array(w.length-3).keys()],r)){if(!t)break;const[a,b,c,d]=w.slice(i,i+4);if(a===undefined||b===undefined||c===undefined||d===undefined||!g.nb[a].includes(d))continue;
    if([b,c].some(x=>g.nb[x].some(y=>hole.has(y))))continue;hole.add(b);hole.add(c);w[i+1]=w[i+2]=undefined;t--}
   const o=w.filter(c=>c!==undefined),P=g.P;g=board(m,size,hole);const at=new Map(g.P.map(([x,y],c)=>[y*W+x,c]));q=o.map(c=>at.get(P[c][1]*W+P[c][0]))}
  else q=way(g,r,m==='ring');if(!q)continue;
  const p={mode:m,size,level,seed,hole:hole?[...hole]:null,loop:m==='ring',len:[g.n]};
  if(m==='zwei'){const a=(g.n>>1)+((r()*5|0)-2);p.len=[a,g.n-a]}
  if(m==='mauern'){const o=new Set(q.slice(1).flatMap((c,i)=>[c*g.n+q[i],q[i]*g.n+c])),E=[];g.nb.forEach((l,c)=>l.forEach(d=>{if(d>c&&!o.has(c*g.n+d))E.push([c,d])}));mix(E,r);p.wall=E.slice(0,Math.round(E.length*.4))}
  if(m==='wegweiser')p.arr=(()=>{const a=Array(g.n).fill(null);q.forEach((c,i)=>{if(i+1<g.n)a[c]=dir(g,c,q[i+1])});return a})();
  const R=rules(p,g),S=solver(R),cl=q.slice(),easy=level==='leicht'&&EASY[m],lv=easy?1:LV[level];if(!S.solve(cl,lv))continue;
  const keep=new Set([0,g.n-1]);if(m==='ring')keep.delete(g.n-1);if(m==='zwei'){keep.add(p.len[0]-1);keep.add(p.len[0])}
  const ord=mix([...Array(g.n).keys()].filter(k=>!keep.has(k)),r),floor=level==='leicht'?Math.round(g.n*(easy||.22)):0;let left=g.n;
  // quick first: with the plain solver; the last ones with the strong one
  const cap=g.n>100?5000:20000;for(const l of lv===2?[1,2]:[lv])for(const k of ord){if(cl[k]<0||left<=floor||S.runs()>cap)continue;const c=cl[k];cl[k]=-1;if(S.solve(cl,l))left--;else cl[k]=c}
  return{...p,sv:q,given:cl.map((c,k)=>c>=0?k:-1).filter(k=>k>=0),g}}
 return null}
// Numbers that can still be reached: poss[k] = cells number k can be in, seen from the numbers already placed on both sides (at[c]: number in cell c or -1)
function reach(R,at){const n=R.n,free=[],pos=Array(n).fill(-1);at.forEach((k,c)=>k<0?free.push(c):pos[k]=c);const S=pos.map(c=>new Set(c<0?free:[c]));
 const lim=(k,j,E)=>{if(j<0||pos[k]>=0)return;const o=new Set();for(const c of S[j])for(const d of E[c])if(S[k].has(d))o.add(d);S[k]=o};
 // once along the way and once back is exact; a ring needs a second round
 for(let t=0;t<2;t++){for(let k=0;k<n;k++)lim(k,R.pv[k],R.out);for(let k=n-1;k>=0;k--)lim(k,R.nx[k],R.inn)}
 return{pos,poss:S}}
return{generate,thinks,board,dir,D8,rules,solver,reach}}
const MI=MIcore();
if(typeof module!=='undefined')module.exports=MI;
