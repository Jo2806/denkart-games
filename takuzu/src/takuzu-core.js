// Binär (Takuzu): generator and solver. The page also runs it in a worker, so everything is inside BNF.
// A puzzle as the page keeps it: {mode, n, sol: [0|1], giv: [0|1|null], sig: [{a, b, e}], gat: [{c: [3 cells], t}], sum: [{c: [6 cells], s}], chg: [per line], blk: [per cell]}.
// Inside the solver giv is a Map, m the mode, C the cells and L the lines (frame). val: null open, 0, 1
const BNF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,R)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pop=x=>{let n=0;while(x){n+=x&1;x>>>=1}return n};
const cache={};
// every filling of a line: never three equal, both digits equally often (odd length: one more)
function lineOpts(n,wrap){return cache[n+"_"+wrap]||(cache[n+"_"+wrap]=(()=>{const r=[];for(let m=0;m<1<<n;m++){if(Math.abs(2*pop(m)-n)>n%2)continue;let ok=true;for(let i=0;i<(wrap?n:n-2)&&ok;i++){const a=m>>i&1,b=m>>(i+1)%n&1,c=m>>(i+2)%n&1;if(a===b&&b===c)ok=false}if(ok)r.push(m)}return r})())}
const changes=(m,n)=>pop((m^m>>1)&(1<<n-1)-1);
const half=n=>cache["h"+n]||(cache["h"+n]=[...Array(1<<n).keys()].filter(m=>2*pop(m)===n));
const GATE={and:(a,b)=>a&b,or:(a,b)=>a|b,xor:(a,b)=>a^b};
function frame(m,n){const C=[],L=[];if(m==="waben"){const id={};for(let y=0;y<2*n-1;y++)for(let x=0;x<2*n-1;x++){const q=x-n+1,r=y-n+1;if(Math.abs(q+r)<n){id[[q,r]]=C.length;C.push({q,r,x:q+r/2+(n-1),y})}}
  const G=f=>{const M=new Map();C.forEach((c,i)=>{const k=f(c);M.has(k)||M.set(k,[]);M.get(k).push(i)});return[...M.values()]};
  for(const f of[c=>c.r,c=>c.q,c=>c.q+c.r])for(const c of G(f))L.push({c,k:"h"})}
 else{for(let y=0;y<n;y++)for(let x=0;x<n;x++)C.push({x,y});for(let i=0;i<n;i++)L.push({k:"r",i,c:C.map((_,j)=>j).filter(j=>C[j].y===i)});for(let i=0;i<n;i++)L.push({k:"c",i,c:C.map((_,j)=>j).filter(j=>C[j].x===i)})}
 return{m,n,C,L}}
function blocks(n,R){let g=[];const h=2,w=n/2;for(let y=0;y<n;y++)for(let x=0;x<n;x++)g.push(n%4&&0?y:(y/h|0)*2+(x/w|0));const nb=i=>{const x=i%n,y=i/n|0;return[x&&i-1,x<n-1&&i+1,y&&i-n,y<n-1&&i+n].filter((q,k)=>q!==false&&!(k===0&&!x)&&!(k===2&&!y))};
 const conn=t=>{const c=[...g.keys()].filter(i=>g[i]===t),S=new Set([c[0]]),q=[c[0]];while(q.length)for(const j of nb(q.pop()))if(g[j]===t&&!S.has(j)){S.add(j);q.push(j)}return S.size===c.length};
 for(let z=0,ok=0;z<4000&&ok<n*3;z++){const i=R()*n*n|0,a=g[i],b=g[nb(i)[R()*nb(i).length|0]];if(b==null||a===b)continue;const J=[...g.keys()].filter(j=>g[j]===b&&j!==i&&nb(j).some(k=>g[k]===a&&k!==i));if(!J.length)continue;const j=J[R()*J.length|0];g[i]=b;g[j]=a;if(conn(a)&&conn(b))ok++;else{g[i]=a;g[j]=b}}return g}
// constraints from frame + clues. giv: Map cell->shown digit
function cons(p){const Q=[],w=p.m==="randlos";for(const[li,l]of p.L.entries()){let o=lineOpts(l.c.length,w);if(p.m==="wechsel"&&p.chg[li]!=null)o=o.filter(m=>changes(m,l.c.length)===p.chg[li]);if(p.m==="fehler"&&l.k==="r"&&p.giv){const g=l.c.map((c,j)=>[j,p.giv.get(c)]).filter(x=>x[1]!=null);o=o.filter(m=>g.filter(([j,v])=>(m>>j&1)!==v).length===1)}Q.push({c:l.c,o,line:1,w,k:l.k,li})}
 if(p.blk)for(let t=0;t<p.n;t++)Q.push({c:p.C.map((_,i)=>i).filter(i=>p.blk[i]===t),o:half(p.n),cnt:1});
 for(const s of p.sig||[])Q.push({c:[s.a,s.b],o:s.e?[0,3]:[1,2],small:1});
 for(const s of p.gat||[]){const o=[];for(let m=0;m<8;m++)if(GATE[s.t](m&1,m>>1&1)===(m>>2&1))o.push(m);Q.push({c:s.c,o,small:1})}
 for(const s of p.sum||[]){const o=[];for(let m=0;m<64;m++){const b=i=>m>>i&1;if(4*(b(0)+b(3))+2*(b(1)+b(4))+b(2)+b(5)===s.s)o.push(m)}Q.push({c:s.c,o,frame:1})}return Q}
const start=p=>{const v=new Array(p.C.length).fill(null);if(p.giv&&p.m!=="fehler")p.giv.forEach((x,c)=>v[c]=x);return v};
// one constraint: simple rules, then comparison of all fillings if at most K are left. returns list of forced [cell,digit] or null (contradiction)
function force(q,v,K){const n=q.c.length,out=[];let mk=0,vl=0;for(let j=0;j<n;j++){const x=v[q.c[j]];if(x!=null){mk|=1<<j;if(x)vl|=1<<j}}const all=(1<<n)-1;if(mk===all)return q.o.includes(vl)?[]:null;
 if(q.line||q.cnt){const mx=Math.ceil(n/2),A=j=>v[q.c[(j+n)%n]],F=(j,x)=>out.push([q.c[(j+n)%n],x]);
  if(n%2===0){const one=pop(vl),z=pop(mk)-one;if(one===mx)q.c.forEach(c=>v[c]==null&&out.push([c,0]));else if(z===mx)q.c.forEach(c=>v[c]==null&&out.push([c,1]))}else{const one=pop(vl),z=pop(mk)-one;if(one===mx)q.c.forEach(c=>v[c]==null&&out.push([c,0]));else if(z===mx)q.c.forEach(c=>v[c]==null&&out.push([c,1]))}
  if(!out.length&&q.line)for(let j=0;j<(q.w?n:n-2);j++){const a=A(j),b=A(j+1),c=A(j+2);if(a!=null&&a===b&&c==null)F(j+2,1-a);if(b!=null&&b===c&&a==null)F(j,1-b);if(a!=null&&a===c&&b==null)F(j+1,1-a)}
  if(out.length)return out}
 let an=all,or=0,k=0;for(const o of q.o)if((o&mk)===vl){k++;an&=o;or|=o;if(!q.small&&k>K)return[]}
 if(!k)return null;for(let j=0;j<n;j++)if(!(mk>>j&1)){if(an>>j&1)out.push([q.c[j],1]);else if(!(or>>j&1))out.push([q.c[j],0])}return out}
function run(p,K,v=start(p),Q=cons(p),stop){let left=v.filter(x=>x==null).length;for(let ch=true;ch;){ch=false;for(const q of Q){const f=force(q,v,K);if(!f)return null;for(const[c,x]of f){if(v[c]==null){v[c]=x;ch=true;if(--left<=(stop||0)&&stop)return v}else if(v[c]!==x)return null}}}return v}
const done=v=>v&&v.every(x=>x!=null);
function fill(p,R,v0){const Q=cons(p);let bud=400;const go=v=>{if(--bud<0)return null;v=run(p,1e9,v,Q);if(!v)return null;const o=v.map((x,i)=>x==null?i:-1).filter(i=>i>=0);if(!o.length)return v;const c=o[R()*o.length|0],x=R()<.5?1:0;for(const y of[x,1-x]){const w=[...v];w[c]=y;const r=go(w);if(r)return r}return null};return go(v0||new Array(p.C.length).fill(null))}
// levels: K = how many fillings of one line are compared at most, look = how many digits one has to think ahead at most
const LIM={gleich:[[1,1,1,1],[2,2,3,4]],gatter:[[1,1,1,2],[2,3,3,4]],rechnen:[[2,2,2,3],[4,4,4,6]],wechsel:[[2,3,5,8],[4,6,14,30]],randlos:[[1,1,1,1],[1,2,2,3]],bloecke:[[1,1,1,2],[2,3,3,5]],fehler:[[2,3,4,6],[3,4,6,8]],waben:[[1,1,1,1],[1,2,2,3]],classic:[[1,1,1,1],[2,2,3,4]]};
// tw: Mittel looks at lines with two open cells, Schwer with up to four
const lim=(m,zi,lv)=>lv===0?{K:LIM[m][0][zi],look:0,tw:0}:{K:LIM[m][1][zi],tw:m==='waben'?0:lv===2?4:2,look:lv===2?(zi===0&&m==="randlos"?6:4):zi===0&&m==="randlos"?4:zi===0&&m==="waben"?2:0};
// assume digit x in cell c: do simple rules lead to a contradiction within s further digits?
function clash(v,Q,byc,c,x,s){const w=v.slice();w[c]=x;let q=[...byc[c]];const seen=[];while(q.length){const nx=new Set();for(const u of q){const f=force(u,w,1);if(!f)return seen;for(const[d,y]of f){if(w[d]==null){if(seen.length>=s)return null;w[d]=y;seen.push(d);byc[d].forEach(z=>nx.add(z))}else if(w[d]!==y)return seen}}q=[...nx]}return null}
// Third rule (Jo, 2026-12-30): no two rows and no two columns are equal. Where a line has at most T open cells, the fillings that are already
// taken by another line drop out. Returns forced [cell, digit], an empty list, or null (contradiction)
function twin(Q,v,T){const full={r:new Map(),c:new Map()},ls=Q.filter(q=>q.line&&full[q.k]);
 for(const q of ls){let m=0;if(q.c.every((c,j)=>{if(v[c])m|=1<<j;return v[c]!=null}))full[q.k].set(m,q.li)}
 for(const q of ls){const n=q.c.length;let mk=0,vl=0;q.c.forEach((c,j)=>{if(v[c]!=null){mk|=1<<j;if(v[c])vl|=1<<j}});const op=n-pop(mk);if(!op||op>T)continue;
  let an=(1<<n)-1,or=0,k=0,cut=-1;for(const o of q.o)if((o&mk)===vl){if(full[q.k].has(o)){cut=full[q.k].get(o);continue}k++;an&=o;or|=o}
  if(cut<0)continue;if(!k)return null;const out=[];for(let j=0;j<n;j++)if(!(mk>>j&1)){if(an>>j&1)out.push([q.c[j],1]);else if(!(or>>j&1))out.push([q.c[j],0])}if(out.length)return out}return[]}
// L: K, look, tw (open cells at most when the third rule is used, 0 = not used). It comes last, so v.tw counts how often it is really needed
function solve(p,L,stop){const Q=cons(p),byc=p.C.map(()=>[]);Q.forEach(q=>q.c.forEach(c=>byc[c].push(q)));let v=start(p),tw=0;
 for(;;){v=run(p,L.K,v,Q,stop);if(!v)return null;if(done(v)||(stop&&v.filter(x=>x==null).length<=stop)){v.tw=tw;return v}
  let hit=null;if(L.look)for(let c=0;c<v.length&&!hit;c++)if(v[c]==null)for(const x of[0,1])if(clash(v,Q,byc,c,x,L.look)){hit=[c,1-x];break}
  if(hit){v[hit[0]]=hit[1];continue}
  const f=L.tw?twin(Q,v,L.tw):[];if(!f)return null;if(!f.length){v.tw=tw;return v}tw++;for(const[c,x]of f)v[c]=x}}
// A start for the solution in which some rows and columns differ in two cells only, so that the third rule is needed later
function near(p,n,k,R){const v=new Array(p.C.length).fill(null),O=lineOpts(n,p.m==="randlos"),all=shuf([...Array(n).keys()],R),col=R()<.5;
 for(let t=0;t<k&&2*t+1<n;t++){const a=O[R()*O.length|0],B=O.filter(b=>pop(a^b)===2);if(!B.length)continue;const b=B[R()*B.length|0];
  [a,b].forEach((m,q)=>{const i=all[2*t+q];for(let j=0;j<n;j++)v[col?j*n+i:i*n+j]=m>>j&1})}return v}
// Two equal rows or two equal columns? The solution never has them (third rule)
function twins(p,sol){for(const k of["r","c"]){const a=p.L.filter(l=>l.k===k).map(l=>l.c.map(c=>sol[c]).join(""));if(new Set(a).size<a.length)return true}return false}
const TRY=12000;
// Pairs of nearly equal lines laid down at the start, and how often the third rule has to be needed: [from, to]
const PL=[0,[1,1,1,2],[1,2,3,3]],TW=[0,[[1,2],[1,2],[1,2],[1,2]],[[2,3],[2,4],[2,4],[2,4]]];
// Jo, 2026-12-30 (10:33): Mittel was too hard. It needs the third rule twice at most, Schwer more often but not too much. So the steps that are not
// simple are counted, too: CAP = [comparing up to four fillings of a line, comparing more, thinking ahead] at most, per size
const CAP=(m,zi,lv)=>(m==="wechsel"||m==="rechnen"?[[[2,0,0],[4,0,0],[6,1,0],[8,2,0]],[[4,0,1],[7,1,1],[10,2,2],[13,3,2]]]:
 [[[1,0,m==="waben"?1:0],[2,0,0],[3,0,0],[4,0,0]],[[3,0,1],[4,0,1],[6,0,2],[8,0,2]]])[lv-1][zi];
// Solves as a player does, the easiest step first, and notes every step that is not simple: {k: 0 compare, 1 compare more, 2 ahead, 3 third rule, f: what follows}. null: it can't be solved like this
function steps(p,lv){const Q=cons(p),byc=p.C.map(()=>[]),v=start(p),S=[],tw=p.m!=="waben";Q.forEach(q=>q.c.forEach(c=>byc[c].push(q)));
 const cmp=(a,b,k)=>{for(const K of a)for(const q of Q){const f=force(q,v,K);if(f&&f.length)return{k,f}}return b?b():null};
 for(;;){if(!run(p,1,v,Q))return null;if(done(v))return S;
  const h=cmp([2,3],()=>{const f=tw?twin(Q,v,2):[];return f&&f.length?{k:3,f}:null},0)||cmp([4],()=>{const f=tw&&lv===2?twin(Q,v,4):[];return f&&f.length?{k:3,f}:null},0)||(()=>{for(const s of[2,4])for(let c=0;c<v.length;c++)if(v[c]==null)for(const x of[0,1])if(clash(v,Q,byc,c,x,s))return{k:2,f:[[c,1-x]]};return null})()||cmp([6,10,20,50],null,1)||(()=>{for(let c=0;c<v.length;c++)if(v[c]==null)for(const x of[0,1])if(clash(v,Q,byc,c,x,99))return{k:1,f:[[c,1-x]]};return null})();
  if(!h)return null;S.push(h);for(const[c,x]of h.f)v[c]=x}}
// Bitfehler: every row has to be searched for its wrong digit, and further digits only make that longer. So the easiest of a few puzzles is taken
const FEW=[0,[10,10,6,4],[4,4,3,2]],load=(p,lv)=>{const S=steps(p,lv);if(!S)return null;const n=[0,0,0,0];S.forEach(h=>n[h.k]++);p.need=n;return n[0]+2*n[1]+3*n[2]};
// Gives further digits, always where a step above the limit was needed, until the puzzle is easy enough. false: that did not work
function ease(p,zi,lv,R){const cap=CAP(p.m,zi,lv),t=p.m==="waben"?[0,0]:TW[lv][zi];for(let g=0;g<80;g++){const S=steps(p,lv);if(!S)return false;const n=[0,0,0,0];S.forEach(h=>n[h.k]++);
  if(n[3]<t[0])return false;const o=S.filter(h=>h.k<3?n[h.k]>cap[h.k]:n[3]>t[1]);if(!o.length){p.need=n;return true}
  const h=o[R()*o.length|0],f=h.f.filter(([c])=>!p.giv.has(c));if(!f.length)return false;const[c,x]=f[R()*f.length|0];p.giv.set(c,x)}return false}
function make(m,n,lv,R){let best=null,few=0;const zi=m==='waben'?n-3:(n-6)/2,LL=lim(m,zi,lv),LO=lv&&lim(m,zi,lv-1);for(let tr=0;tr<TRY;tr++){const p=frame(m,n);if(m==="bloecke")p.blk=blocks(n,R);const pl=lv&&m!=="waben"?m==="bloecke"?Math.min(2,PL[lv][zi]):PL[lv][zi]:0,sol=fill({...p,chg:[]},R,pl?near(p,n,pl,R):null);if(!sol||m!=="waben"&&twins(p,sol))continue;p.sol=sol;p.giv=new Map(sol.map((x,i)=>[i,x]));p.bad=new Set();
 if(m==="wechsel")p.chg=p.L.map(l=>changes(l.c.reduce((a,c,j)=>a|sol[c]<<j,0),l.c.length));
 const at=(x,y)=>y*n+x;
 if(m==="gleich"){p.sig=[];p.C.forEach((c,i)=>{if(c.x<n-1&&R()<.3)p.sig.push({a:i,b:i+1,e:sol[i]===sol[i+1]});if(c.y<n-1&&R()<.3)p.sig.push({a:i,b:i+n,e:sol[i]===sol[i+n]})})}
 if(m==="gatter"){p.gat=[];const u=new Set();for(const i of shuf(p.C.keys(),R)){const{x,y}=p.C[i],d=R()<.5?1:n;if(d===1?x>n-3:y>n-3)continue;const c=[i,i+d,i+2*d];if(c.some(z=>u.has(z)))continue;const T=Object.keys(GATE).filter(t=>GATE[t](sol[c[0]],sol[c[1]])===sol[c[2]]);if(!T.length)continue;c.forEach(z=>u.add(z));p.gat.push({c,t:T[R()*T.length|0]});if(p.gat.length>=n*n/6)break}}
 if(m==="rechnen"){p.sum=[];const u=new Set();for(const i of shuf(p.C.keys(),R)){const{x,y}=p.C[i];if(x>n-3||y>n-2)continue;const c=[i,i+1,i+2,i+n,i+n+1,i+n+2];if(c.some(z=>u.has(z)))continue;c.forEach(z=>u.add(z));const b=c.map(z=>sol[z]);p.sum.push({c,s:4*(b[0]+b[3])+2*(b[1]+b[4])+b[2]+b[5]})}}
 if(m==="fehler")p.L.filter(l=>l.k==="r").forEach(l=>{const c=l.c[R()*n|0];p.bad.add(c);p.giv.set(c,1-sol[c])});
 const ok=()=>done(solve(p,LL));if(!ok())continue;
 // take away digits first, then the other clues
 for(const c of shuf(p.giv.keys(),R)){if(p.bad.has(c))continue;const r=p.L.find(l=>l.k==="r"&&l.c.includes(c));if(m==="fehler"&&r.c.filter(z=>p.giv.has(z)).length<=3)continue;const x=p.giv.get(c);p.giv.delete(c);if(!ok())p.giv.set(c,x)}
 for(const k of["sig","gat"])if(p[k])for(const s of shuf(p[k],R)){const a=p[k];p[k]=a.filter(z=>z!==s);if(p[k].length<(k==="gat"?n*.6:n)||!ok())p[k]=a}
 if(m==="wechsel")for(const i of shuf(p.chg.keys(),R)){const a=p.chg[i];if(p.chg.filter(z=>z!=null).length<=n)break;p.chg[i]=null;if(!ok())p.chg[i]=a}
 p.lv=lv;p.lim=LL;if(lv&&m!=='waben'){const x=solve(p,LL).tw;if(x<TW[lv][zi][0])continue}if(lv&&done(solve(p,LO)))continue;if(lv&&m==="fehler"){const w=load(p,lv);if(w==null||p.need[3]>TW[lv][zi][1]||p.need[3]<TW[lv][zi][0])continue;if(!best||w<best.w)best={p,w};if(++few<FEW[lv][zi])continue;return best.p}if(lv&&!ease(p,zi,lv,R))continue;if(!lv&&m!=='fehler'){const o=shuf(p.C.keys(),R).filter(c=>!p.giv.has(c));o.slice(0,o.length*.12|0).forEach(c=>p.giv.set(c,sol[c]))}return p}return best&&best.p}
// ---- What the page needs ----
const LV=["leicht","mittel","schwer"];
const pack=(p,mode)=>{const q={mode,n:p.n,sol:p.sol,giv:p.sol.map((_,i)=>p.giv.has(i)?p.giv.get(i):null)};for(const k of["sig","gat","sum","chg","blk"])if(p[k])q[k]=p[k];return q};
const FR={},fr=(m,n)=>FR[m+n]||(FR[m+n]=frame(m,n));
const open=q=>({...fr(q.mode,q.n),...q,m:q.mode,giv:new Map(q.giv.map((x,i)=>[i,x]).filter(x=>x[1]!=null))});
// Same seed, same puzzle. If the wanted level does not come up, the nearest easier one counts
function gen(mode,n,lv,seed){const R=rng(seed);for(let l=LV.indexOf(lv);l>=0;l--){const p=make(mode,n,l,R);if(p)return pack(p,mode)}return null}
// What follows next from v (digit or null per cell; in Bitfehler a given digit counts only once it is known): [cell, digit, 1 if the third rule says so] of a cell for which want is true.
// Easy steps first; what follows for the other cells is entered on the way
function next(q,v,want){const p=open(q),Q=cons(p),w=v.slice(),byc=p.C.map(()=>[]);Q.forEach(o=>o.c.forEach(c=>byc[c].push(o)));
 for(let g=0;g<999;g++){let hit=null;
  // The third rule comes before long comparisons, because it is the easier step to see
  for(const K of[1,2,3,4,0,6,10,20,50,1e9]){if(!K){const f=p.m!=='waben'?twin(Q,w,2):[];if(!f)return null;if(f.length){hit=[...(f.find(([c])=>want(c))||f[0]),1];break}continue}const all=[];for(const o of Q){const f=force(o,w,K);if(!f)return null;all.push(...f)}if(all.length){hit=all.find(([c])=>want(c))||all[0];break}}
  for(let c=0;c<w.length&&!hit;c++)if(w[c]==null)for(const x of[0,1])if(clash(w,Q,byc,c,x,99)){hit=[c,1-x];break}
  if(!hit&&p.m!=='waben'){const f=twin(Q,w,99);if(f&&f.length)hit=[...(f.find(([c])=>want(c))||f[0]),1]}
  if(!hit)return null;if(want(hit[0]))return hit;w[hit[0]]=hit[1]}return null}
return{rng,gen,make,open,pack,fr,next,run,start,cons,force,done,frame,changes,lim,solve,steps,twin,twins,GATE}},BN=BNF();
if(typeof module!=="undefined")module.exports=BN;
