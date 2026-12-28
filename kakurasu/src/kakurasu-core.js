// Kakurasu (Gewichte): solver that only uses logical steps, generator. The same code for all types.
// A puzzle p: mode, size [w,h], cw / rw = weight of every column / row, rs / cs = sums of the rows / columns (null = hidden),
// sol = value per cell (0, 1; 2 = two weights in Stapel, blue in Zwei Farben). Only in some types: rs2 / cs2 = blue sums,
// mul = cells that count twice, hc / hr = columns / rows whose weight the player has to find.
// d[c] = bit mask of the values cell c can still have. Lines: first the rows, then the columns
// A function, so that its text can also run in a worker (see find() in kakurasu.html)
const GWF=()=>{
// Group "Extrem": types that combine the rules of single types. has(m, r): does type m follow the rule of type r?
const MIX={geheimlast:["geheim","schwer"],gegenlast:["eigen","gegen","schwer"],turmlast:["stapel","schwer"]},has=(m,r)=>m===r||!!MIX[m]&&MIX[m].includes(r);
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const one=x=>(x&x-1)===0,val=x=>31-Math.clz32(x),maxOf=p=>has(p.mode,"stapel")||p.mode==="farben"?2:1;
function lines(p,cw=p.cw,rw=p.rw){const[w,h]=p.size,L=[];
  for(let r=0;r<h;r++)L.push({c:Array.from({length:w},(_,i)=>r*w+i),w:cw,s:p.rs[r],s2:p.rs2&&p.rs2[r]});
  for(let c=0;c<w;c++)L.push({c:Array.from({length:h},(_,i)=>i*w+c),w:rw,s:p.cs[c],s2:p.cs2&&p.cs2[c]});
  if(p.mul)for(const l of L)l.w=l.w.map((x,i)=>p.mul.includes(l.c[i])?2*x:x);return L}
// Sums of the filling g; k: only cells with this value count, once each (Zwei Farben)
const sums=(p,g,k)=>{const S=lines({...p,rs:[],cs:[]}).map(l=>l.c.reduce((a,c,i)=>a+(k?+(g[c]===k):g[c])*l.w[i],0));return[S.slice(0,p.size[1]),S.slice(p.size[1])]};
// All fillings of one line that agree with d: [mask of the values that occur, per cell; number of fillings]
function scan(p,l,d){return p.mode==="farben"?scan2(l,d):scan1(l,d,p.mode==="abstand")}
function scan1(l,d,gap){const n=l.c.length,w=l.w,D=l.c.map(c=>d[c]);let lo=0,hi=0;
  for(let i=0;i<n;i++){let a=1e9,b=-1e9;for(let x=0;x<3;x++)if(D[i]>>x&1){a=Math.min(a,x*w[i]);b=Math.max(b,x*w[i])}lo+=Math.min(a,0);hi+=Math.max(b,0)}
  const W=hi-lo+1,Z=2*W,F=new Float64Array((n+1)*Z),B=new Float64Array((n+1)*Z),m=new Array(n).fill(0);
  // F: ways from the left to a sum, B: ways from here to the end; second half of a row = the cell before holds a weight
  for(let s=0;s<W;s++)if(l.s==null||s+lo===l.s)B[n*Z+s]=B[n*Z+W+s]=1;
  for(let i=n-1;i>=0;i--)for(let q=0;q<2;q++)for(let s=0;s<W;s++){let v=0;for(let x=0;x<3;x++)if(D[i]>>x&1&&!(gap&&x&&q)){const t=s+x*w[i];if(t>=0&&t<W)v+=B[(i+1)*Z+(x?W:0)+t]}B[i*Z+q*W+s]=v}
  F[-lo]=1;for(let i=0;i<n;i++)for(let q=0;q<2;q++)for(let s=0;s<W;s++){const f=F[i*Z+q*W+s];if(!f)continue;for(let x=0;x<3;x++)if(D[i]>>x&1&&!(gap&&x&&q)){const t=s+x*w[i];if(t<0||t>=W)continue;const o=(i+1)*Z+(x?W:0)+t;F[o]+=f;if(B[o])m[i]|=1<<x}}
  return[m,B[-lo]]}
function scan2(l,d){const n=l.c.length,w=l.w,D=l.c.map(c=>d[c]),m=new Array(n).fill(0),v=new Array(n),A=new Array(n+1).fill(0),B=new Array(n+1).fill(0);let k=0;
  for(let i=n-1;i>=0;i--){A[i]=A[i+1]+(D[i]&2?w[i]:0);B[i]=B[i+1]+(D[i]&4?w[i]:0)}
  const go=(i,a,b)=>{if(a<0||b<0||a>A[i]||b>B[i])return;if(i===n){k++;for(let j=0;j<n;j++)m[j]|=v[j];return}
    for(let x=0;x<3;x++)if(D[i]>>x&1){v[i]=1<<x;go(i+1,x===1?a-w[i]:a,x===2?b-w[i]:b)}};go(0,l.s,l.s2);return[m,k]}
const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(q=>[x,...q]));
// All ways to spread the hidden weights H over their places
const fills=(w,H)=>perms((H||[]).map(i=>w[i])).map(q=>{const z=w.slice();(H||[]).forEach((i,j)=>z[i]=q[j]);return z});
const start=p=>new Array(p.size[0]*p.size[1]).fill((2<<maxOf(p))-1);
// Deduction: only lines with at most lim fillings are used. Every round compares all lines with the same state.
// Returns null (contradiction) or {d, n: rounds, ok: solved, first: cells found in round one}. W: weights still possible for columns, rows
function deduce(p,d,lim,rounds){d=d.slice();const h=p.size[1],W=[fills(p.cw,p.hc),fills(p.rw,p.hr)],hid=!!(p.hc||p.hr),base=lines(p);let n=0,dirty=base.map(()=>true);
  for(;;){const e=d.slice(),ch=[];let chW=false;for(let i=0;i<base.length;i++){if(!dirty[i])continue;const l=base[i],z=i<h?0:1;let m,k;
      if(!hid)[m,k]=scan(p,l,d);
      else{m=new Array(l.c.length).fill(0);k=0;const keep=[];for(const w of W[z]){const[a,q]=scan(p,{...l,w:p.mul?w.map((x,j)=>p.mul.includes(l.c[j])?2*x:x):w},d);if(q){keep.push(w);k+=q;a.forEach((x,j)=>m[j]|=x)}}
        if(k&&k<=lim&&keep.length<W[z].length){W[z]=keep;chW=true}}
      if(!k)return null;if(k>lim)continue;l.c.forEach((c,j)=>{const x=e[c]&m[j];if(x!==e[c]){if(!x)return;e[c]=x;ch.push(c)}});dirty[i]=false}
    if(ch.length||chW)n++;const w=p.size[0];for(const c of ch){dirty[c/w|0]=true;dirty[h+c%w]=true}if(chW)dirty=dirty.map(()=>true);d=e;
    if(!ch.length&&!chW||n===rounds)return{d,n,ok:d.every(one)&&W[0].length+W[1].length===2}}}
const KS=[1,2,3,4,5,6,8,10,12,15,20,25,30,40,60,100,200,500,1e9];
// Difficulty: 100 * the number of fillings that have to be compared at once + the rounds this takes
function score(p){const s=start(p);for(const k of KS){const r=deduce(p,s,k);if(!r)return null;if(r.ok)return 100*Math.min(k,900)+Math.min(r.n,99)}return null}
// Range of the difficulty per type and side length, for Leicht, Mittel, Schwer
const LEVELS={
  "abstand":{5:[[0,102],[103,103],[202,1e6]],6:[[0,102],[103,103],[202,1e6]],8:[[0,104],[105,203],[305,1e6]],10:[[0,205],[206,306],[408,1e6]]},
  "classic":{5:[[0,103],[104,104],[207,1e6]],6:[[0,199],[200,299],[311,1e6]],8:[[0,299],[300,499],[514,1e6]],10:[[0,399],[400,599],[811,1e6]]},
  "eigen":{5:[[0,102],[103,103],[203,1e6]],6:[[0,102],[103,103],[204,1e6]],8:[[0,207],[208,308],[508,1e6]],10:[[0,311],[312,512],[810,1e6]]},
  "farben":{5:[[0,102],[103,103],[203,1e6]],6:[[0,104],[105,203],[302,1e6]],8:[[0,405],[406,509],[1006,1e6]],10:[[0,2010],[2011,2514],[4012,1e6]]},
  "gegen":{5:[[0,102],[103,103],[205,1e6]],6:[[0,104],[105,205],[210,1e6]],8:[[0,210],[211,313],[508,1e6]],10:[[0,312],[313,415],[812,1e6]]},
  "geheim":{5:[[0,204],[205,306],[407,1e6]],6:[[0,610],[611,1208],[2007,1e6]],8:[[0,1216],[1217,2016],[2515,1e6]],10:[[0,2099],[2100,2999],[3018,1e6]]},
  "schwer":{5:[[0,102],[103,103],[203,1e6]],6:[[0,104],[105,204],[304,1e6]],8:[[0,307],[308,411],[1010,1e6]],10:[[0,510],[511,813],[1511,1e6]]},
  "stapel":{4:[[0,204],[205,205],[405,1e6]],5:[[0,207],[208,407],[510,1e6]],6:[[0,309],[310,508],[1010,1e6]],7:[[0,406],[407,611],[1510,1e6]]},
  "geheimlast":{5:[[0,203],[204,306],[407,1e6]],6:[[0,610],[611,1208],[2007,1e6]],8:[[0,1210],[1211,2500],[3012,1e6]],10:[[0,2499],[2500,3999],[4015,1e6]]},
  "gegenlast":{5:[[0,101],[102,102],[203,1e6]],6:[[0,102],[103,103],[305,1e6]],8:[[0,205],[206,308],[1010,1e6]],10:[[0,508],[509,820],[2010,1e6]]},
  "turmlast":{4:[[0,203],[204,208],[405,1e6]],5:[[0,207],[208,411],[610,1e6]],6:[[0,407],[408,614],[1212,1e6]],7:[[0,509],[510,1013],[2009,1e6]]},
  "verdeckt":{5:[[0,104],[105,205],[208,1e6]],6:[[0,205],[206,208],[306,1e6]],8:[[0,309],[310,410],[510,1e6]],10:[[0,399],[400,515],[610,1e6]]}};
const near=(g,w,n,c)=>!!(c%w&&g[c-1]||c%w<w-1&&g[c+1]||c>=w&&g[c-w]||c<n-w&&g[c+w]);
// One attempt: a random filling is changed where the deduction gets stuck, until nothing stays open
function attempt(mode,[w,h],R){const n=w*h,mx=maxOf({mode}),pick=(A,k)=>shuf(A,R).slice(0,k),up=k=>Array.from({length:k},(_,i)=>i+1),p={mode,size:[w,h],cw:up(w),rw:up(h)};
  if(has(mode,"eigen")){p.cw=pick(up(12),w);p.rw=pick(up(12),h)}
  if(mode==="gegen"){const f=k=>{const s=pick(up(k),Math.round(k/3));return up(k).map(x=>s.includes(x)?-x:x)};p.cw=f(w);p.rw=f(h)}
  if(mode==="gegenlast")for(const W of[p.cw,p.rw])for(const i of pick([...W.keys()],Math.round(W.length/3)))W[i]*=-1;
  if(has(mode,"geheim")){p.cw=pick(up(w),w);p.rw=pick(up(h),h)}
  if(has(mode,"schwer"))p.mul=pick([...Array(n).keys()],Math.round(n/5)).sort((a,b)=>a-b);
  const gap=mode==="abstand",dn=gap||mode==="farben"?.6:.45;let g=Array.from({length:n},()=>R()<dn?1+(R()*mx|0):0);
  if(gap)for(const c of shuf([...g.keys()],R))if(g[c]&&near(g,w,n,c))g[c]=0;
  const set=g=>{const q={...p};if(mode==="farben"){[q.rs,q.cs]=sums(p,g,1);[q.rs2,q.cs2]=sums(p,g,2)}else[q.rs,q.cs]=sums(p,g);return q},open=d=>d.reduce((a,x)=>a+!one(x),0);
  const look=q=>{const r=deduce(q,start(q),1e9);return r?r.d:null};
  let q=set(g),d=look(q),u=open(d);
  for(let it=0;u&&it<2*n;it++){const S=[];d.forEach((x,i)=>{if(!one(x))S.push(i)});const e=g.slice(),c=S[R()*S.length|0];e[c]=mx>1?(e[c]+1+(R()*2|0))%3:1-e[c];if(gap&&e[c]&&near(e,w,n,c))continue;
    const q2=set(e),d2=look(q2),u2=open(d2);if(u2<=u){g=e;q=q2;d=d2;u=u2}}
  const f=g.filter(Boolean).length/n;if(u||f<(gap?.2:.25)||f>.72)return null;
  for(let r=0;r<h;r++)if(!g.slice(r*w,r*w+w).some(Boolean))return null;for(let c=0;c<w;c++)if(!g.some((x,i)=>x&&i%w===c))return null;
  q.sol=g;
  // Hidden sums: one after another is taken away as long as the rest is enough
  if(mode==="verdeckt"){let k=0;for(const i of shuf([...Array(w+h).keys()],R)){const t={...q,rs:q.rs.slice(),cs:q.cs.slice()};i<h?t.rs[i]=null:t.cs[i-h]=null;if(deduce(t,start(t),1e9).ok){q=t;if(++k>=Math.round((w+h)*.35))break}}if(k<Math.max(2,Math.round((w+h)*.2)))return null}
  // Hidden weights: three per side, two on 5x5
  if(has(mode,"geheim")){let ok=false;for(let i=0;i<8&&!ok;i++){q.hc=pick([...Array(w).keys()],w<6?2:3);q.hr=pick([...Array(h).keys()],h<6?2:3);ok=deduce(q,start(q),1e9).ok}if(!ok)return null}
  const s=score(q);if(s===null)return null;q.k=s;return q}
// Makes the puzzle p harder: changes one cell after another, or two in one line, and keeps what is still solvable step by step and at least as hard,
// until the difficulty k is reached (Schwer, Jo 2026-12-26: a little harder). The hidden sums and weights stay the same ones
function harden(p,k,R,tries){const[w,h]=p.size,n=w*h,mx=maxOf(p),gap=p.mode==="abstand";
  for(let t=0;t<tries&&p.k<k;t++){const g=p.sol.slice(),c=R()*n|0,ch=[c];if(R()<.5)ch.push(R()<.5?(c/w|0)*w+(R()*w|0):(R()*h|0)*w+c%w);
    for(const x of new Set(ch))g[x]=mx>1?(g[x]+1+(R()*2|0))%3:1-g[x];
    if(gap&&g.some((x,i)=>x&&near(g,w,n,i)))continue;const f=g.filter(Boolean).length/n;if(f<(gap?.2:.25)||f>.72)continue;
    let e=false;for(let r=0;r<h;r++)if(!g.slice(r*w,r*w+w).some(Boolean))e=true;for(let q=0;q<w;q++)if(!g.some((x,i)=>x&&i%w===q))e=true;if(e)continue;
    const q={...p,sol:g},A=sums(p,g,p.mode==="farben"?1:0),hide=(a,b)=>a.map((x,i)=>b[i]==null?null:x);q.rs=hide(A[0],p.rs);q.cs=hide(A[1],p.cs);if(p.mode==="farben")[q.rs2,q.cs2]=sums(p,g,2);
    const r=deduce(q,start(q),1e9);if(!r||!r.ok)continue;const s=score(q);if(s>=p.k){q.k=s;p=q}}
  return p}
// Zwei Farben in Mega stays as it was: it is the hardest already, and each step takes too long there
// Same seed, same puzzle. If no attempt has the wanted difficulty, the nearest one counts
function gen(mode,size,lv,seed,limit){const R=rng(seed),b=((LEVELS[mode]||{})[size[0]]||[[0,1e9],[0,1e9],[0,1e9]])[{leicht:0,mittel:1,schwer:2}[lv]];let best=null,bd=1e9;
  const hard=lv==="schwer"&&!(mode==="farben"&&size[0]>9),mf=size[0]>9?hard||has(mode,"geheim")?5:14:size[0]>7?hard?mode==="gegenlast"?8:15:40:hard&&mode==="gegenlast"?60:250;
  for(let i=0,f=0;i<(limit||4000)&&f<mf;i++){let p=attempt(mode,size,R);if(!p)continue;f++;if(hard)p=harden(p,b[0],R,60);const x=p.k<b[0]?b[0]-p.k:p.k>b[1]?p.k-b[1]:0;if(x<bd){best=p;bd=x}if(!x)break}
  return best}
// Cells that follow from the state D of the player with the fewest fillings to compare: [[cell, value]], null = contradiction
function follow(p,D){for(const k of KS){const r=deduce(p,D,k,1);if(!r)return null;const a=[];r.d.forEach((x,c)=>{if(x!==D[c]&&one(x))a.push([c,val(x)])});if(a.length)return a;const f=deduce(p,D,k);if(f){const z=[];f.d.forEach((x,c)=>{if(x!==D[c]&&one(x))z.push([c,val(x)])});if(z.length)return z}}return[]}
// Number of solutions (tests): search without the deduction order
function count(p,cap=2){let t=0;for(const cw of fills(p.cw,p.hc))for(const rw of fills(p.rw,p.hr)){const q={...p,cw,rw,hc:null,hr:null};const go=d=>{if(t>=cap)return;const r=deduce(q,d,1e9);if(!r)return;const i=r.d.findIndex(x=>!one(x));if(i<0){if(ok(q,r.d.map(val)))t++;return}for(let x=0;x<3;x++)if(r.d[i]>>x&1){const e=r.d.slice();e[i]=1<<x;go(e)}};go(start(q))}return t}
// Does the filling g fulfil every sum and rule?
function ok(p,g){const[w,h]=p.size,two=p.mode==="farben",A=sums(p,g,two?1:0),e=(a,b)=>a.every((x,i)=>x==null||x===b[i]);if(!e(p.rs,A[0])||!e(p.cs,A[1]))return false;
  if(two){const B=sums(p,g,2);if(!e(p.rs2,B[0])||!e(p.cs2,B[1]))return false}return p.mode!=="abstand"||!g.some((x,c)=>x&&near(g,w,w*h,c))}
return{has,rng,shuf,lines,scan,fills,start,deduce,score,attempt,gen,follow,count,ok,near,one,val}},GW=GWF();
if(typeof module!=="undefined")module.exports=GW;
