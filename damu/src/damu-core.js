// ---- Stausee (Damu): puzzles and solver. Everything in one function, because its text also runs in the worker ----
// Columns 0 to n-1, rows from the ground: row 0 is the lowest. A cell holds a stone (or rock), water or air. The heights of the stacks say it all:
// rain fills every hollow up to its lower rim. For the solver every row has three masks of columns: S can be stone, W can be water, A can be air.
// p: mode, n, h rows, z heights (with rock), base rock heights, wl / wr dams at the sides, dr columns with a drain, st stones per row, wa water per row, su both together, co depth of a column, boat row of the boat; null = not given
const DAF=()=>{
let ops=0;
const pc=x=>{let c=0;for(;x;x&=x-1)c++;return c},top=x=>31-Math.clz32(x);
function rng(s){s=(s^0x9e3779b9)>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// How high the water stands in every column (the height of the stack where it is dry). full: before the dry season took a row away
function level(p,a,full){const{n}=p,V=[];for(let i=0;i<n;i++){const way=d=>{let m=a[i];for(let j=i;j>=0&&j<n;j+=d){if(a[j]>m)m=a[j];if(a[j]===0&&p.dr.includes(j))return m}return Math.max(m,d<0?p.wl:p.wr)};V[i]=Math.min(way(-1),way(1));if(p.mode==="trocken"&&!full&&V[i]>a[i])V[i]--}return V}
// All fillings of row k that fit its numbers: [solid, water, open drains, must be stone above, may be stone above]
function rows(p,k){const{n}=p,full=(1<<n)-1,out=[],dry=p.mode==="trocken",s=p.st[k],w=p.wa[k],t=p.su&&p.su[k];let rock=0,dr=0;for(let i=0;i<n;i++)if(p.base[i]>k)rock|=1<<i;for(const d of p.dr)dr|=1<<d;
  for(let m=0;m<=full;m++){if(m&rock)continue;const c=pc(m);if(s!=null&&c!==s||t!=null&&c>t)continue;const M=m|rock,put=(q,o,mu,ma)=>{const x=pc(q);if(w!=null&&x!==w||t!=null&&c+x!==t)return;out.push([M,q,o,mu,ma])};
    if(dry){// the water of this row reaches as far as the stones one row higher
      put(0,0,0,M);if(k<p.h-1){const b=[];for(let i=0;i<n;i++)if(M>>i&1)b.push(i);for(let x=0;x<b.length;x++)for(let y=x+1;y<b.length;y++){const r=(2<<b[y])-(1<<b[x]);if(r&~M)put(r&~M,0,1<<b[x]|1<<b[y],r&M)}}continue}
    const D=dr&~M;for(let o=D;;o=(o-1)&D){if(k>0||o===D){let q=0,cl=p.wl>k,run=0;for(let i=0;i<=n;i++){const so=i===n?p.wr>k:M>>i&1,op=i<n&&o>>i&1;if(i===n||so||op){if(so&&cl)q|=run;run=0;cl=!!so}else run|=1<<i}put(q,o,0,0)}if(!o)break}}
  return out}
function prep(p){const{n,h}=p;p.ca=p.ca||{};p.RW=[];for(let k=0;k<h;k++){const y=k+"_"+p.st[k]+"_"+p.wa[k]+"_"+(p.su?p.su[k]:"");if(!p.ca[y]){p.ca[y]=rows(p,k);ops+=1<<n}p.RW.push(p.ca[y])}
  p.CL=[];for(let i=0;i<n;i++){const L=[];for(let a=p.base[i];a<=h;a++)for(let w=0;a+w<=h;w++){if(p.co[i]!=null&&p.co[i]!==w)continue;if(p.boat[i]!=null&&(!w||a+w-1!==p.boat[i]))continue;const s=(1<<a)-1,q=((1<<w)-1)<<a;L.push([s,q,((1<<h)-1)&~(s|q),a])}p.CL.push(L)}return p}
const start=p=>{const f=(1<<p.n)-1,a=x=>Array(p.h).fill(x);return{S:a(f),W:a(f),A:a(f),H:Array(p.n).fill((2<<p.h)-1)}},copy=s=>({S:s.S.slice(),W:s.W.slice(),A:s.A.slice(),H:s.H.slice()});
// Lines are numbered: rows 0 to h-1, then the columns. Each looks at its line, takes away what fits no filling and notes in D which lines have to be looked at again. -1: nothing fits
function rowGo(p,s,k,D){const n=p.n,f=(1<<n)-1,R=p.RW[k],up=p.mode==="trocken"&&k<p.h-1?k+1:0,s0=s.S[0],n0=s.W[0]|s.A[0],sk=s.S[k],wk=s.W[k],ak=s.A[k];let S=0,W=0,A=0,ok=0,oa=f,oo=0,mu=f,ma=0,dr=0;for(const d of p.dr)dr|=1<<d;ops+=R.length;
  const N=up?s.W[up]|s.A[up]:0,g=up?f&~N:0,gr=g?(2<<top(g))-(g&-g):0;
  for(let j=0;j<R.length;j++){const r=R[j],M=r[0],q=r[1];if(M&~sk||q&~wk||f&~(M|q)&~ak)continue;const o=r[2],u=r[3],a=r[4];if(dr&&(o&~n0||dr&~o&~s0))continue;if(up){if(u){if(u&~s.S[up]||f&~a&~N)continue}else if(gr&~M)continue}
    ok++;S|=M;W|=q;A|=f&~(M|q);oa&=o;oo|=o;mu&=u;ma|=u?a:f}
  p.cnt=ok;if(!ok)return-1;let c=0;const set=(m,r,v)=>{const x=m[r]&v;if(x!==m[r]){let y=m[r]^x;m[r]=x;c=1;if(D){if(r!==k)D[r]=1;for(;y;y&=y-1)D[p.h+top(y&-y)]=1;if(up||r)D[r-1]=1;if(dr&&r===0)D.fill(1,0,p.h)}}};
  set(s.S,k,S);set(s.W,k,W);set(s.A,k,A);if(dr){const cl=f&~(dr&~oo);set(s.S,0,f&~oa);set(s.W,0,cl);set(s.A,0,cl)}if(up){if(mu){set(s.W,up,f&~mu);set(s.A,up,f&~mu)}set(s.S,up,ma)}return c}
function colGo(p,s,i,D){const b=1<<i,h=p.h,C=p.CL[i];let S=0,W=0,A=0,H=0,hc=0,cs=0,cw=0,ca=0;for(let k=0;k<h;k++){if(s.S[k]&b)cs|=1<<k;if(s.W[k]&b)cw|=1<<k;if(s.A[k]&b)ca|=1<<k}ops+=C.length;
  let Hm=s.H[i];if(p.mode==="nachbarn")for(const j of[i-1,i+1])if(j>=0&&j<p.n&&!(s.H[j]&s.H[j]-1))Hm&=~s.H[j];
  for(const[x,q,r,a]of C){if(!(Hm>>a&1)||x&~cs||q&~cw||r&~ca)continue;H|=1<<a;S|=x;W|=q;A|=r;hc++}p.cnt=hc;if(!H)return-1;let c=0;if(H!==s.H[i]){s.H[i]=H;c=1;if(D&&p.mode==="nachbarn"){if(i)D[h+i-1]=1;if(i<p.n-1)D[h+i+1]=1}}
  for(let k=0;k<h;k++){let z=0;const B=1<<k;if(cs&~S&B){s.S[k]&=~b;z=1}if(cw&~W&B){s.W[k]&=~b;z=1}if(ca&~A&B){s.A[k]&=~b;z=1}if(z){c=1;if(D){D[k]=1;if(k&&p.mode==="trocken")D[k-1]=1;if(!k&&p.dr.length)D.fill(1,0,h)}}}return c}
const lineGo=(p,s,k,D)=>k<p.h?rowGo(p,s,k,D):colGo(p,s,k-p.h,D),solved=s=>s.H.every(x=>!(x&x-1)),hts=s=>s.H.map(top);
// Does a finished valley fit everything that is given
function right(p,a){const V=level(p,a);for(let k=0;k<p.h;k++){let c=0,w=0;for(let i=0;i<p.n;i++){if(a[i]>k&&p.base[i]<=k)c++;if(a[i]<=k&&V[i]>k)w++}if(p.st[k]!=null&&c!==p.st[k]||p.wa[k]!=null&&w!==p.wa[k]||p.su&&p.su[k]!=null&&c+w!==p.su[k])return false}
  for(let i=0;i<p.n;i++)if(a[i]<p.base[i]||p.co[i]!=null&&V[i]-a[i]!==p.co[i]||p.boat[i]!=null&&(V[i]===a[i]||V[i]-1!==p.boat[i])||p.mode==="nachbarn"&&i&&a[i]===a[i-1])return false;return true}
// Goes round through the lines marked in D. 1 solved, 0 stuck or max rounds over, -1 contradiction
function prop(p,s,D,max){for(let r=0;;r++){let c=0;for(let k=0;k<D.length;k++)if(D[k]){D[k]=0;const x=lineGo(p,s,k,D);if(x<0)return-1;if(x)c=1}if(!c)break;if(max&&r+1>=max)break}return solved(s)?right(p,hts(s))?1:-1:0}
const all=p=>new Uint8Array(p.h+p.n).fill(1);
// Assumes something about one cell until a line no longer fits; at most mx rounds ahead. Returns what the assumption was, d: how far
function trial(p,s,mx){for(let d=1;d<=mx;d=d<3?d+1:d+6)for(let k=0;k<p.h;k++)for(let i=0;i<p.n;i++){const b=1<<i,K=["S","W","A"].filter(z=>s[z][k]&b);if(K.length<2)continue;for(const m of K){const q=copy(s),D=new Uint8Array(p.h+p.n);for(const z of K)if(z!==m)q[z][k]&=~b;D[k]=1;D[p.h+i]=1;if(k&&p.mode==="trocken")D[k-1]=1;if(!k&&p.dr.length)D.fill(1,0,p.h);if(prop(p,q,D,d)<0)return{k,i,m,d}}}return null}
const mark=(p,D,h)=>{D[h.k]=1;D[p.h+h.i]=1;if(h.k&&p.mode==="trocken")D[h.k-1]=1;if(!h.k&&p.dr.length)D.fill(1,0,p.h)};
// Can it be solved without guessing, looking at most mx rounds ahead (0: never)
function can(p,mx){prep(p);const s=start(p),D=all(p);for(;;){const x=prop(p,s,D);if(x)return x>0;if(!mx)return false;const h=trial(p,s,mx);if(!h)return false;s[h.m][h.k]&=~(1<<h.i);mark(p,D,h)}}
// The easiest way through: always the line with the fewest fillings that helps. f most fillings to compare, n steps, t assumptions, d how far ahead. stop(s): enough
function walk(p,s,stop){s=s||start(p);let F=0,N=0,t=0,d=0;const ln=p.h+p.n,C=Array(ln).fill(0),D=all(p);for(;;){let b=-1;for(let k=0;k<ln;k++){if(D[k]){const q=copy(s),x=lineGo(p,q,k);if(x<0)return null;C[k]=x?p.cnt:0;D[k]=0}if(C[k]&&(b<0||C[k]<C[b]))b=k}
    if(b>=0){C[b]=0;lineGo(p,s,b,D);D[b]=1;F=Math.max(F,C[b]||p.cnt);N++;if(stop&&stop(s))return{s};continue}
    if(solved(s))return right(p,hts(s))?{f:F,n:N,t,d,a:hts(s),s}:null;
    const h=trial(p,s,9);if(!h)return null;s[h.m][h.k]&=~(1<<h.i);mark(p,D,h);t++;d=Math.max(d,h.d);if(stop&&stop(s))return{s}}}
// A valley with lakes that are worth it
function valley(R,p){const{n,h}=p,ab=p.dr.length>0,lo=(p.mode==="trocken"?.1:ab?n<8?.1:.12:.16)*n*h;for(let z=0;z<500;z++){const a=[];for(let i=0;i<n;i++){let x=Math.min(h,Math.floor(Math.pow(R(),.95)*(h+1)));if(i===0||i===n-1)x=R()<.25?0:x;if(p.dr.includes(i))x=R()<(n<8?.35:.6)?0:Math.max(1,x);a.push(Math.max(p.base[i],x))}
    if(Math.max(...a)<h-1||a.some((x,i)=>i>1&&x===a[i-1]&&x===a[i-2])||p.mode==="nachbarn"&&a.some((x,i)=>i&&x===a[i-1])||ab&&n>7&&!p.dr.some(d=>!a[d]))continue;const V=level(p,a),w=V.map((v,i)=>v-a[i]),sum=w.reduce((x,y)=>x+y,0);if(sum<lo||sum>.4*n*h||w.filter(x=>x).length<n*(ab?.3:.45))continue;
    let lakes=0;for(let i=0;i<n;i++)if(w[i]&&(!i||!w[i-1]||V[i]!==V[i-1]))lakes++;if(lakes<(ab?n>7?2:1:n>7?3:2))continue;return a}return null}
const shuf=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const bare=(mode,n,h)=>({mode,n,h,base:Array(n).fill(0),wl:0,wr:0,dr:[],st:[],wa:[],su:null,co:Array(n).fill(null),boat:Array(n).fill(null)});
// The true numbers of a valley
function nums(p){const V=level(p,p.z);p.V=V;p.S0=[];p.W0=[];for(let k=0;k<p.h;k++){p.S0.push(p.z.filter((x,i)=>x>k&&p.base[i]<=k).length);p.W0.push(p.z.filter((x,i)=>x<=k&&V[i]>k).length)}p.C0=V.map((v,i)=>v-p.z[i]);return p}
// One puzzle, k level 1 to 3, or null
function attempt(mode,n,R,k){const h=n,p=bare(mode,n,h);
  if(mode==="fels"){let x=Math.floor(R()*3);for(let i=0;i<n;i++){p.base[i]=x;x=Math.max(0,Math.min(Math.ceil(n/3),x+Math.floor(R()*3)-1))}const lo=Math.min(...p.base);p.base=p.base.map(x=>x-lo);if(Math.max(...p.base)<2||p.base.filter(x=>!x).length>n/2)return null}
  if(mode==="mauer"){p.wl=1+Math.floor(R()*(h-2));p.wr=1+Math.floor(R()*(h-2));if(p.wl===p.wr)return null}
  if(mode==="abfluss"){const c=n<12?1:2;while(p.dr.length<c){const d=1+Math.floor(R()*(n-2));if(!p.dr.some(x=>Math.abs(x-d)<2))p.dr.push(d)}p.dr.sort((a,b)=>a-b)}
  p.z=valley(R,p);if(!p.z)return null;nums(p);if(mode==="summe"){p.su=p.S0.map((x,i)=>x+p.W0[i]);p.st=p.S0.map(()=>null);p.wa=p.st.slice()}else{p.st=p.S0.slice();p.wa=p.W0.slice()}p.co=p.C0.slice();
  const mx=k<3?0:3,hv=mode==="verdeckt";if(!can(p,0))return null;
  // Boats take the place of numbers as long as it still works out
  if(mode==="boote"){const m=Math.ceil(n*.45);let b=0;for(const i of shuf([...Array(n).keys()],R)){if(!p.C0[i]||b>=m)continue;p.boat[i]=p.V[i]-1;p.co[i]=null;if(can(p,0))b++;else{p.boat[i]=null;p.co[i]=p.C0[i]}}if(b<Math.max(2,Math.floor(n/3)))return null}
  // Then everything goes that is not needed; in Leicht some of it stays
  const J=shuf([...Array(n).keys()],R).filter(i=>p.co[i]!=null).map(i=>["co",i]);if(hv)J.unshift(...shuf([...Array(h).keys()].flatMap(y=>[["st",y],["wa",y]]),R));
  const keep=k===1?Math.ceil(n*(mode==="boote"?.2:.4)):0,mh=hv?Math.round(h*(.5+.25*k)):0;let left=J.filter(x=>x[0]==="co").length,hid=0;
  for(const[f,i]of J){const row=f!=="co",v=p[f][i];if(row?hid>=mh:left<=keep)continue;p[f][i]=null;if(can(p,mx&&!(hv&&n>8)?mx:0))row?hid++:left--;else p[f][i]=v}
  prep(p);p.g=walk(p);return p.g&&p.g.f<=40?p:null}
const score=p=>p.g.t*(20+10*Math.min(p.g.d,3))+p.g.f*3+p.g.n;
const pack=p=>({mode:p.mode,n:p.n,h:p.h,z:p.z,b:p.base,w:[p.wl,p.wr],d:p.dr,st:p.st,wa:p.wa,su:p.su,co:p.co,bo:p.boat,g:[p.g.f,p.g.n,p.g.t,p.g.d]});
// From what is stored to what the game needs. val, top row first: 1 stone, 2 water, 0 air, null rock
function open(r){const p=Object.assign(bare(r.mode,r.n,r.h),{raw:r,day:r.day,z:r.z,base:r.b,wl:r.w[0],wr:r.w[1],dr:r.d,st:r.st,wa:r.wa,su:r.su,co:r.co,boat:r.bo});nums(p);p.N=p.n*p.h;p.val=[...Array(p.N).keys()].map(c=>{const i=c%p.n,k=p.h-1-(c/p.n|0);return p.base[i]>k?null:p.z[i]>k?1:p.V[i]>k?2:0});return p}
// Leicht is the easiest of some puzzles, Mittel the one in the middle, Schwer the hardest. The amount of work decides how many, never the clock: the same seed gives the same puzzle everywhere
function gen(mode,n,lv,seed){const R=rng(seed),k={leicht:1,mittel:2,schwer:3}[lv],K=[5,5,10][k-1],L=[];ops=0;for(let i=0;i<6000&&L.length<K;i++){const p=attempt(mode,n,R,k);if(p)L.push(p);if(L.length&&ops>25e6)break}
  if(!L.length)return null;L.sort((a,b)=>score(a)-score(b));return pack(L[k===1?0:k===2?L.length>>1:L.length-1])}
// What follows next from the entries v (cells as in val, all of them right), found with the fewest thoughts: [column, height of its stack]
function next(p,v){const{n,h}=p;prep(p);const s=start(p),H=p.base.slice();v.forEach((x,c)=>{if(x==null)return;const i=c%n,k=h-1-(c/n|0),b=1<<i;if(x===1){s.W[k]&=~b;s.A[k]&=~b;H[i]=Math.max(H[i],k+1)}else{s.S[k]&=~b;if(x===2)s.A[k]&=~b}});
  let r=null;const see=q=>{for(let i=0;i<n;i++){let k=H[i];while(k<h&&q.S[k]>>i&1&&!((q.W[k]|q.A[k])>>i&1))k++;if(k>H[i]){r=[i,k];return true}}return false};if(!see(s))walk(p,s,see);return r}
return{rng,level,rows,prep,start,copy,walk,trial,prop,can,right,hts,attempt,score,pack,open,gen,next,nums,bare,get ops(){return ops}}};
const DA=DAF();
if(typeof module!=="undefined")module.exports=DA;
