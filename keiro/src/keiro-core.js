// Rechenweg (Keiro): board, equations, generator and solver. The same code for all types.
// Every cell holds a digit or a sign. A snake is a way over neighbouring cells that reads as a true equation, and all snakes together fill the board.
// A puzzle p: mode, size [w,h], level, ch (one character per cell: 0-9 + - * / =), sol (the snakes, each a list of cells in reading order);
// holes (Lücken), wall (Mauern, pairs of cells; a few also in Waben, Randlos and Verdeckt), hid (Verdeckt: cells shown as ?), left (Übrig: how many digits stay over)
// A snake has 5 to LMAX cells: a rule the player knows, so the solver may rely on it.
// The generator uses no clock and no Math.random(), so the daily puzzle is the same on every device.
// A function, so that its text can also run in a worker (see find() in keiro.html)
const KEF=()=>{
const LMAX=9,LMIN=5;
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mix=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const HR=Math.sqrt(3)/2,HS=1/Math.sqrt(3);
// Cells with centre, corners and neighbours. W, H: size of the drawing in cells, nb: neighbours; wr(a,b): the step from a to b leads over the edge (Randlos)
function board(m,W,H,holes,wall){const hex=m==="waben",C=[],at=new Map(),cut=new Set((wall||[]).flatMap(([a,b])=>[a+","+b,b+","+a]));
  for(let r=0;r<H;r++)for(let c=0;c<W;c++){if(holes&&holes.includes(r*W+c))continue;const x=hex?c+.5+(r%2?.5:0):c+.5,y=hex?HS+r*HR:r+.5;at.set(c+","+r,C.length);C.push({x,y,c,r,id:r*W+c,
    v:hex?[0,1,2,3,4,5].map(k=>[x+HS*Math.sin(k*Math.PI/3),y-HS*Math.cos(k*Math.PI/3)]):[[x-.5,y-.5],[x+.5,y-.5],[x+.5,y+.5],[x-.5,y+.5]]})}
  const nb=C.map((q,i)=>{const k=q.r&1,D=hex?[[1,0],[-1,0],[k,1],[k-1,1],[k,-1],[k-1,-1]]:[[1,0],[0,1],[-1,0],[0,-1]];
    return[...new Set(D.map(([a,b])=>m==="randlos"?at.get((q.c+a+W)%W+","+(q.r+b+H)%H):at.get((q.c+a)+","+(q.r+b))))].filter(j=>j!==undefined&&!cut.has(i+","+j))});
  return{m,C,nb,n:C.length,hex,W:hex?W+.5:W,H:hex?2*HS+(H-1)*HR:H,wr:(a,b)=>m==="randlos"&&(Math.abs(C[a].c-C[b].c)>1||Math.abs(C[a].r-C[b].r)>1)}}
const view=p=>board(p.mode,p.size[0],p.size[1],p.holes,p.wall);
// Value of a calculation as a fraction [n,d]; null: can't be read, 0: divides by 0
function calc(s){if(!/^(0|[1-9]\d*)([-+*\/](0|[1-9]\d*))*$/.test(s))return null;const N=s.split(/[-+*\/]/),O=s.replace(/\d+/g,"");let sn=0,sd=1,tn=+N[0],td=1,sg=1;
  for(let i=0;i<O.length;i++){const o=O[i],b=+N[i+1];if(o==="*")tn*=b;else if(o==="/"){if(!b)return 0;td*=b}else{sn=sn*td+sg*tn*sd;sd*=td;tn=b;td=1;sg=o==="+"?1:-1}}
  return[sn*td+sg*tn*sd,sd*td]}
// Is this text a true equation of the type? Right of the = stands one number, in Beide Seiten a calculation on both sides
function isEq(s,m){const p=s.split("=");if(p.length!==2||!/[-+*\/]/.test(p[0]))return false;if(m==="beide"?!/[-+*\/]/.test(p[1]):!/^\d+$/.test(p[1]))return false;const a=calc(p[0]),b=calc(p[1]);return!!a&&!!b&&a[0]*b[1]===b[0]*a[1]}
// What a list of cells reads: [text, the digit behind a ?] or null. A snake may be drawn from either end
function read(p,L){for(const Q of[L,L.slice().reverse()]){const h=p.hid?Q.filter(c=>p.hid.includes(c)):[];if(h.length>1)return null;
    if(!h.length){const s=Q.map(c=>p.ch[c]).join("");if(isEq(s,p.mode))return{s,cells:Q}}
    else for(const d of[p.ch[h[0]],..."0123456789"]){const s=Q.map(c=>c===h[0]?d:p.ch[c]).join("");if(isEq(s,p.mode))return{s,cells:Q,h:h[0],d}}}return null}
// ---- Every snake that fits into the board, once per set of cells ----
function all(g,ch,m,hid){const n=g.n,H=new Uint8Array(n);if(hid)for(const c of hid)H[c]=1;const dig=c=>H[c]||ch[c]>="0"&&ch[c]<="9";
  // Steps to the nearest =, so that ways without one end early
  const D=new Int16Array(n).fill(99),q=[];for(let c=0;c<n;c++)if(ch[c]==="="&&!H[c]){D[c]=0;q.push(c)}for(let i=0;i<q.length;i++)for(const d of g.nb[q[i]])if(D[d]>D[q[i]]+1){D[d]=D[q[i]]+1;q.push(d)}
  const seen=new Set(),out=[],on=new Uint8Array(n),L=[],two=m==="beide";const add=()=>{const k=L.slice().sort((a,b)=>a-b).join();if(!seen.has(k)){seen.add(k);out.push(L.slice())}};
  // s: text so far, nm: digits of the current number, z: it began with 0, op: a sign was there, wild: a ? was used
  const right=(c,v,i,wild)=>{for(const d of g.nb[c]){if(on[d]||L.length>=LMAX||!dig(d)||H[d]&&wild||!H[d]&&ch[d]!==v[i])continue;on[d]=1;L.push(d);if(i+1===v.length)add();else right(d,v,i+1,wild||H[d]);L.pop();on[d]=0}};
  const both=(c,s,v,nm,z,op,wild)=>{for(const d of g.nb[c]){if(on[d]||L.length>=LMAX||H[d]&&wild)continue;on[d]=1;L.push(d);
      if(dig(d)){if(!(z&&nm))for(const x of H[d]?"0123456789":ch[d]){const t=s+x;if(op){const w=calc(t);if(w&&w[0]*v[1]===v[0]*w[1])add()}both(d,t,v,nm+1,nm?z:x==="0",op,wild||H[d])}}
      else if(nm&&ch[d]!=="=")both(d,s+ch[d],v,0,false,true,wild);L.pop();on[d]=0}};
  const left=(c,s,nm,z,op,wild)=>{for(const d of g.nb[c]){if(on[d]||L.length+D[d]>=LMAX-1||H[d]&&wild)continue;
      if(dig(d)){if(z||nm>2)continue;on[d]=1;L.push(d);for(const x of H[d]?"0123456789":ch[d])left(d,s+x,nm+1,!nm&&x==="0",op,wild||H[d]);L.pop();on[d]=0}
      else if(nm){if(ch[d]==="="){if(!op)continue;const v=calc(s);if(!v)continue;on[d]=1;L.push(d);if(two)both(d,"",v,0,false,false,wild);else if(v[0]>=0&&v[0]%v[1]===0){const t=String(v[0]/v[1]);if(L.length+t.length<=LMAX)right(d,t,0,wild)}L.pop();on[d]=0}
        else{on[d]=1;L.push(d);left(d,s+ch[d],0,false,true,wild);L.pop();on[d]=0}}}};
  for(let c=0;c<n;c++)if(dig(c)&&D[c]<LMAX-1){on[c]=1;L.push(c);for(const x of H[c]?"0123456789":ch[c])left(c,x,1,x==="0",false,H[c]);L.pop();on[c]=0}
  return out}
// ---- Which snakes fill the board? Up to max solutions, null when it takes too long. left: digits that stay over ----
function covers(g,E,must,left,max,lim){const n=g.n,at=Array.from({length:n},()=>[]),alive=new Int32Array(E.length),cnt=new Int32Array(n),used=new Uint8Array(n),sols=[],cur=[];let nodes=0,rest=n,over=false;
  E.forEach((e,i)=>e.forEach(c=>{at[c].push(i);cnt[c]++}));
  const put=i=>{for(const c of E[i]){used[c]=1;for(const j of at[c])if(!alive[j]++)for(const d of E[j])cnt[d]--}rest-=E[i].length},
    off=i=>{rest+=E[i].length;for(let k=E[i].length-1;k>=0;k--){const c=E[i][k];used[c]=0;for(const j of at[c])if(!--alive[j])for(const d of E[j])cnt[d]++}};
  const go=()=>{if(++nodes>lim){over=true;return}let b=-1,v=1e9,dead=0;for(let c=0;c<n;c++)if(!used[c]){if(must[c]){if(cnt[c]<v){v=cnt[c];b=c}}else if(!cnt[c])dead++}
    if(rest<left||dead>left)return;if(b<0){if(rest===left)sols.push(cur.slice());return}if(!v)return;
    for(const i of at[b])if(!alive[i]){cur.push(i);put(i);go();off(i);cur.pop();if(over||sols.length>=max)return}};
  go();return over&&sols.length<max?null:sols}
// How far logic alone gets. 1: a cell that only one snake can fill. 2: also, a snake that would leave a cell nobody can fill is out. 9: neither is enough
function grade(g,E,must){const n=g.n,al=E.map(()=>true),at=Array.from({length:n},()=>[]),done=new Uint8Array(n);E.forEach((e,i)=>e.forEach(c=>at[c].push(i)));let lv=1,k=0,rounds=0;const need=must.reduce((a,b)=>a+b,0);
  const hit=(i,f)=>{for(const c of E[i])for(const j of at[c])if(j!==i&&al[j])f(j)};
  for(;;){let ch=false;for(let c=0;c<n;c++)if(must[c]&&!done[c]){const A=at[c].filter(i=>al[i]);if(!A.length)return{lv:9,rounds};if(A.length===1){hit(A[0],j=>{al[j]=false});for(const d of E[A[0]])if(!done[d]){done[d]=1;if(must[d])k++}ch=true}}
    if(k===need)return{lv,rounds};rounds++;if(ch)continue;lv=2;
    for(let i=0;i<E.length&&!ch;i++)if(al[i]&&!done[E[i][0]]){const o=new Set(E[i]),x=new Set();hit(i,j=>x.add(j));const cs=new Set();for(const j of x)for(const d of E[j])if(must[d]&&!done[d]&&!o.has(d))cs.add(d);
      for(const d of cs)if(!at[d].some(j=>al[j]&&!x.has(j)&&j!==i)){al[i]=false;ch=true;break}}
    if(!ch)return{lv:9,rounds}}}
// ---- Equations for the generator, by length. Only whole numbers on the way, nothing below 0, no single 0, nothing times or divided by 1 ----
const pool={};
function eqs(m,lvl){const key=(m==="mal"||m==="beide"?m:"")+lvl;if(pool[key])return pool[key];const r=rng(77),B=Array.from({length:LMAX+1},()=>[]),S=new Set(),ops=m==="mal"?"**/":lvl==="leicht"?"+-":lvl==="mittel"?"++--**/":"+-**//",
    // Largest number to add or take away, largest result, how often one sign is enough (Jo, 2026-12-29: easier than the first draft)
    [top,most,one]=lvl==="leicht"?[20,m==="mal"?100:30,1]:lvl==="mittel"?[50,100,.85]:[80,200,.6];
  const side=k=>{let s="",sum=0,t=0,sg=1,o="";for(let i=0;i<=k;i++){const z=r(),mul=o==="*"||o==="/",nx=()=>z<(mul?.8:k>1?.72:.45)?2+(r()*8|0):10+(r()*(mul?lvl==="schwer"?15:3:top-9)|0);let x=nx();if(!mul&&z<.06)x=1;
        if(o==="/")for(let j=0;j<14&&(t%x);j++)x=nx();if(o==="/"&&t%x)return null;t=o==="*"?t*x:o==="/"?t/x:x;s+=x;if(sum+sg*t<0)return null;if(i===k)return[s,sum+sg*t];
        o=ops[r()*ops.length|0];
        // A division needs something to divide: a product of two small numbers
        if(o==="/"&&!i){const d=2+(r()*8|0),q=2+(r()*11|0);if(k===1){t=d*q;return[t+"/"+d,q]}if(t<10){t=d*q;s=String(t)}}
        if(o==="+"||o==="-"){sum+=sg*t;sg=o==="+"?1:-1;t=0}s+=o}};
  const by=new Map();for(let i=0;i<60000;i++){const a=side(m==="beide"?(r()<.8?1:2):r()<one?1:2);if(!a||!a[1]||a[1]>most)continue;
    if(m==="beide"){const l=by.get(a[1])||[];if(l.length){const b=l[r()*l.length|0],s=a[0]+"="+b;if([...a[0]].sort().join()!==[...b].sort().join()&&s.length<=LMAX&&!S.has(s)){S.add(s);B[s.length].push(s)}}if(l.length<30)l.push(a[0]);by.set(a[1],l);continue}
    const s=a[0]+"="+a[1];if(s.length<=LMAX&&!S.has(s)){S.add(s);B[s.length].push(s)}}
  return pool[key]=B}
// ---- One way through all cells, later cut into snakes: grow at the end, otherwise turn a piece around ----
function way(g,r){for(let tr=0;tr<30;tr++){const q=[r()*g.n|0],s=new Int16Array(g.n).fill(-1);s[q[0]]=0;
  for(let it=0;it<g.n*700;it++){const e=q[q.length-1];if(q.length===g.n&&it>g.n*12)return q;const f=g.nb[e].filter(c=>s[c]<0);
   if(f.length&&r()<.95){const c=f[r()*f.length|0];s[c]=q.length;q.push(c)}
   else if(g.nb[e].length){const c=g.nb[e][r()*g.nb[e].length|0],i=s[c];if(i<0||i>=q.length-2)continue;const t=q.splice(i+1).reverse();for(const v of t){s[v]=q.length;q.push(v)}}
   if(r()<.03){q.reverse();q.forEach((c,i)=>s[c]=i)}}}return null}
// Lengths of the snakes that add up to n
function lens(n,lo,hi,r){const ok=new Uint8Array(n+1);ok[0]=1;for(let i=1;i<=n;i++)for(let l=lo;l<=hi;l++)if(i>=l&&ok[i-l])ok[i]=1;if(!ok[n])return null;const o=[];while(n){const a=[];for(let l=lo;l<=hi;l++)if(n>=l&&ok[n-l])a.push(l);const l=a[r()*a.length|0];o.push(l);n-=l}return o}
const LEFT=n=>n<30?2:n<60?3:n<100?5:7;
function make(m,size,lvl,seed){const r=rng(seed),[W,H]=size,big=W*H,B=eqs(m,lvl),diff=lvl==="schwer";
  for(let tr=0;tr<40;tr++){let g=board(m,W,H),q=way(g,r),holes=null;if(!q)continue;
    // Holes: where the way makes a U-turn, the two cells of the bend are taken out
    if(m==="luecken"){const ho=new Set(),w=q.slice();let t=Math.max(1,Math.round(big*.05));for(const i of mix([...Array(w.length-3).keys()],r)){if(!t)break;const[a,b,c,d]=w.slice(i,i+4);if([a,b,c,d].includes(undefined)||!g.nb[a].includes(d)||[b,c].some(x=>g.nb[x].some(y=>ho.has(y))))continue;ho.add(b);ho.add(c);w[i+1]=w[i+2]=undefined;t--}
      if(!ho.size)continue;holes=[...ho].sort((a,b)=>a-b);const old=g.C;g=board(m,W,H,holes);const at=new Map(g.C.map((c,i)=>[c.id,i]));q=w.filter(c=>c!==undefined).map(c=>at.get(old[c].id))}
    const n=g.n,left=m==="uebrig"?LEFT(n):0,L=lens(n-left,m==="beide"?7:LMIN,m==="beide"||diff?LMAX:lvl==="leicht"?7:8,r);if(!L)continue;
    // The digits that stay over lie between the snakes
    const gap=L.map(()=>0);for(let i=0;i<left;i++)gap[r()*L.length|0]++;const S=[],free=[];{let i=0;L.forEach((l,k)=>{for(let j=0;j<gap[k];j++)free.push(q[i++]);const s=q.slice(i,i+l);i+=l;S.push(r()<.5?s:s.reverse())})}
    const ch=Array(n).fill("0"),own=new Int16Array(n).fill(-1);S.forEach((s,i)=>s.forEach(c=>own[c]=i));
    const fill=i=>{const l=B[S[i].length];if(!l.length)return false;const e=l[r()*l.length|0];S[i].forEach((c,k)=>ch[c]=e[k]);return true};if(!S.every((_,i)=>fill(i)))continue;for(const c of free)ch[c]=String(r()*10|0);
    let wall=null;if(m==="mauern"){const o=new Set();S.forEach(s=>s.forEach((c,k)=>{if(k)o.add(c+","+s[k-1]).add(s[k-1]+","+c)}));const E=[];g.nb.forEach((l,c)=>l.forEach(d=>{if(d>c&&!o.has(c+","+d))E.push([c,d])}));wall=mix(E,r).slice(0,Math.round(E.length*.35));g=board(m,W,H,null,wall)}
    let hid=null;const hide=i=>{const a=S[i].filter(c=>ch[c]>="0");return a[r()*a.length|0]};if(m==="verdeckt"){const k=mix(S.map((_,i)=>i),r).slice(0,Math.max(2,Math.round(S.length*(diff?.75:lvl==="mittel"?.5:.3))));hid=k.map(hide)}
    const key=c=>c.slice().sort((a,b)=>a-b).join(),mine=new Set(S.map(key));
    const must=()=>ch.map(c=>!left||!(c>="0"&&c<="9")?1:0),look=lim=>{const E=all(g,ch,m,hid);if(E.length>lim)return{E};const M=must(),so=covers(g,E,M,left,2,20000);return{E,so,G:so&&so.length===1?grade(g,E,M):null}},
      redo=i=>{fill(i);if(hid){const k=hid.findIndex(c=>own[c]===i);if(k>=0)hid[k]=hide(i)}if(left&&r()<.4){const c=free[r()*free.length|0];ch[c]=String(r()*10|0)}},
      snakes=L=>{const o=[];for(const c of L)if(own[c]>=0)o.push(own[c]);return o};
    // First until there is exactly one solution: a new equation for a snake where the solutions differ
    let A=null;for(let it=0;it<60;it++){A=look();if(A.G&&A.G.lv<9)break;let bad=[];if(A.so&&A.so.length>1)for(const s of A.so){for(const i of s)if(!mine.has(key(A.E[i])))bad.push(...snakes(A.E[i]));if(bad.length)break}
      if(!bad.length)bad=S.map((_,i)=>i);redo(bad[r()*bad.length|0]);A=null}
    if(!A)continue;
    // Then the number of decoys (true equations that don't belong to the solution) is brought to what the level asks for
    const D=()=>A.E.length-S.length,off=()=>Math.max(D()-T[1],T[0]-D(),0)+(lvl==="leicht"&&A.G.lv>1?3:0),T=target(n,lvl),tries=lvl==="leicht"?(n<60?260:320):n<60?150:100,help=m==="waben"||m==="randlos"||m==="verdeckt";
    for(let it=0;it<(help&&n>35?tries*.3:tries)&&off();it++){const o=off(),B0=A,c0=ch.slice(),h0=hid&&hid.slice();
      // Too many: mostly the snake that lies in most of the decoys
      let i=r()*S.length|0;if(D()>T[1]){const k=S.map(()=>0);for(const e of A.E)for(const c of e)if(own[c]>=0)k[own[c]]++;for(let j=0;j<3;j++){const x=r()*S.length|0;if(k[x]>k[i])i=x}}redo(i);
      A=look(D()>T[1]?A.E.length:1e9);if(!A.G||A.G.lv===9||off()>o){A=B0;c0.forEach((c,i)=>ch[i]=c);if(hid)hid=h0}}
    // With many neighbours, or with hidden digits, too many decoys stay. Then red walls between the ways take them away, first the wall that stops the most
    if(help&&D()>T[1]){wall=[];let E=A.E;const cnt=()=>E.length-S.length;
      while(cnt()>T[1]){const K=new Map();for(const e of E)if(!mine.has(key(e)))for(let k=1;k<e.length;k++){const a=Math.min(e[k],e[k-1]),b=Math.max(e[k],e[k-1]);if(own[a]!==own[b]&&!g.wr(a,b))K.set(a*1000+b,(K.get(a*1000+b)||0)+1)}
        let w=-1,v=0;for(const[k,n]of K)if(n>v){v=n;w=k}if(w<0)break;wall.push([w/1000|0,w%1000]);g=board(m,W,H,holes,wall);E=all(g,ch,m,hid)}
      A.E=E;A.G=grade(g,E,must())}
    return{mode:m,size,level:lvl,ch:ch.join(""),sol:S,dec:D(),...(holes?{holes}:{}),...(wall?{wall}:{}),...(hid?{hid}:{}),...(left?{left}:{}),lg:A.G.lv}}
  return null}
// How many decoys a level has: hardly any, a few, many (Jo, 2026-12-29: the decoys belong to the level, not to a type)
const target=(n,l)=>l==="leicht"?[0,Math.round(n*.03)]:l==="mittel"?[Math.round(n*.04),Math.round(n*.09)]:[Math.round(n*.12),Math.round(n*.2)];
const gen=make;
return{LMAX,LMIN,rng,mix,board,view,calc,isEq,read,all,covers,grade,gen,target}};
const KE=KEF();
if(typeof module!=="undefined")module.exports=KE;
