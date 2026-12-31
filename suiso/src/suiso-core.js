// Wasserstand (Suisō, known as Aquarium): generator and solver that only uses logical steps. One code for all variants, runs in a worker.
// gen() gives a compact puzzle that can be saved: {mode, n: size (Waben: length of a side), g: tank of every cell, X: {rock, gas, pipe}, z: solution
// (one option per variable), h: hidden lines, s0: shown numbers in "Knapp daneben", k: difficulty}. open() makes the full one out of it:
// C = cells [{x, y, t: tank, n: neighbours}], T = tanks [{c, y0, y1, gas}], V = variables, one per tank or per pair joined by a pipe
// [{c: cells, o: options, y0, y1, gas}], an option is a Map cell -> value, L = lines {k: r row, c column, d and u slanted, c: cells, s: sum}, sol = value of every cell.
// Felsen: a rock can cut a tank into parts, each with a water level of its own (Jo, 2026-12-30). g then holds the parts, every rock as a tank of its own,
// and X.w the tanks as drawn (C[i].w), so older versions of the app still read the puzzle. Puzzles without X.w keep one level per tank.
// Value of a cell: 0 dry, 1 half full, 2 full, 3 oil. Sums count 2 per cell; with oil: water + 64 * oil
const WSF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// "Extrem": types that combine the rules of others. Ask has(mode, rule), never mode === "oel" and the like
const MIX={dampfoel:["dampf","oel"],pipeline:["oel","rohr"],dampfwaben:["dampf","waben"]},has=(m,r)=>m===r||!!MIX[m]&&MIX[m].includes(r);
const hexm=m=>has(m,"waben");
// Cells and neighbours. Waben: a hexagon with side n, rows are level; x counts half steps
function board(m,n){const C=[],id=new Map();if(hexm(m)){for(let y=0;y<2*n-1;y++){const k=2*n-1-Math.abs(y-n+1);for(let i=0;i<k;i++)C.push({x:i*2+Math.abs(y-n+1),y})}}else for(let y=0;y<n;y++)for(let x=0;x<n;x++)C.push({x,y});
  C.forEach((c,i)=>id.set(c.x+","+c.y,i));const D=hexm(m)?[[2,0],[-2,0],[1,1],[-1,1],[1,-1],[-1,-1]]:[[1,0],[-1,0],[0,1],[0,-1]];
  C.forEach(c=>c.n=D.map(([a,b])=>id.get((c.x+a)+","+(c.y+b))));const L=[],by=f=>{const g=new Map();C.forEach((c,i)=>{const k=f(c);g.has(k)?g.get(k).push(i):g.set(k,[i])});return[...g.entries()].sort((a,b)=>a[0]-b[0]).map(e=>e[1])};
  if(hexm(m)){by(c=>c.y).forEach(c=>L.push({k:"r",c}));by(c=>c.x-c.y).forEach(c=>L.push({k:"d",c}));by(c=>c.x+c.y).forEach(c=>L.push({k:"u",c}))}else{by(c=>c.y).forEach(c=>L.push({k:"r",c}));by(c=>c.x).forEach(c=>L.push({k:"c",c}))}return{C,L}}
// Random tanks: grown cell by cell, small rests join a neighbour. Few flat ones, because they are only full or empty
function tanks(B,R,avg){const n=B.C.length,g=new Array(n).fill(-1);let k=0;const size=[];
  for(const s of shuf([...g.keys()],R)){if(g[s]>=0)continue;const A=[s];g[s]=k;const want=Math.max(3,Math.round(avg*(.55+R()*.95)));while(A.length<want){const z=A.flatMap(a=>B.C[a].n.filter(q=>q!=null&&g[q]<0).map(q=>[q,B.C[q].y!==B.C[a].y?1.5:1]));if(!z.length)break;const w=z.reduce((a,x)=>a+x[1],0);let r=R()*w,q=z[0][0];for(const x of z){r-=x[1];if(r<=0){q=x[0];break}}g[q]=k;A.push(q)}size[k++]=A.length}
  for(let ch=true;ch;){ch=false;for(let t=0;t<k;t++)if(size[t]&&size[t]<3){const nb=[...new Set(g.flatMap((x,i)=>x===t?B.C[i].n.filter(q=>q!=null&&g[q]!==t).map(q=>g[q]):[]))].sort((a,b)=>size[a]-size[b]);if(!nb.length)continue;g.forEach((x,i)=>{if(x===t)g[i]=nb[0]});size[nb[0]]+=size[t];size[t]=0;ch=true}}
  return g}
function mk(m,n,g,X){const B=board(m,n),ids=[...new Set(g)],C=B.C;C.forEach((c,i)=>{c.t=ids.indexOf(g[i]);c.w=X.w?X.w[i]:c.t});const T=ids.map((_,t)=>{const c=[...C.keys()].filter(i=>C[i].t===t),y=c.map(i=>C[i].y);return{c,y0:Math.min(...y),y1:Math.max(...y)}});
  const p={m,n,g,C,T,L:B.L,X},rock=new Set(X.rock||[]);p.rock=rock;(X.gas||[]).forEach(t=>T[t].gas=1);
  const wet=(cs,f)=>new Map(cs.filter(i=>!rock.has(i)).map(i=>[i,f(C[i].y)]).filter(e=>e[1]));
  const oils=(o,cs,y1,H)=>{for(let a=0;a<=H;a++)for(let b=0;a+b<=H;b++)o.push(wet(cs,y=>y>y1-a?2:y>y1-a-b?3:0))};
  const used=new Set(),V=[];(X.pipe||[]).forEach(([a,b])=>{const cs=[...T[C[a].t].c,...T[C[b].t].c],y0=Math.min(T[C[a].t].y0,T[C[b].t].y0),y1=Math.max(T[C[a].t].y1,T[C[b].t].y1),o=[];used.add(C[a].t);used.add(C[b].t);if(has(m,"oel"))oils(o,cs,y1,y1-y0+1);else for(let h=y1+1;h>=y0;h--)o.push(wet(cs,y=>y>=h?2:0));V.push({c:cs,o,y0,y1})});
  T.forEach((t,k)=>{if(used.has(k))return;const H=t.y1-t.y0+1,o=[];
    if(t.c.every(i=>rock.has(i)))o.push(new Map());
    else if(has(m,"oel")&&!t.gas)oils(o,t.c,t.y1,H);
    else if(m==="halb"){for(let a=0;a<=2*H;a++)o.push(wet(t.c,y=>Math.max(0,Math.min(2,a-2*(t.y1-y)))))}
    else for(let a=0;a<=H;a++)o.push(wet(t.c,y=>t.gas?(y<t.y0+a?2:0):(y>t.y1-a?2:0)));V.push({c:t.c,o,t:k,y0:t.y0,y1:t.y1,gas:t.gas})});
  p.V=V;const two=has(m,"oel");
  // per line: variables that touch it, their options grouped by what they add
  p.L.forEach(l=>{const vs=[];V.forEach((v,i)=>{const cs=l.c.filter(c=>v.c.includes(c)&&!rock.has(c));if(!cs.length)return;const G=new Map();v.o.forEach((o,j)=>{let a=0,b=0;cs.forEach(c=>{const x=o.get(c)||0;if(x===3)b+=2;else a+=x});const k=a+64*b;G.has(k)?G.get(k).push(j):G.set(k,[j])});vs.push({i,n:cs.length,G:[...G.entries()]})});l.v=vs});return p}
// Parts of the tanks that hang together beside the rocks
function parts(C,g,rock){const h=g.map(()=>-1);let k=0;g.forEach((_,s)=>{if(h[s]>=0)return;h[s]=k;const A=[s];if(!rock.has(s))while(A.length)for(const q of C[A.pop()].n)if(q!=null&&h[q]<0&&g[q]===g[s]&&!rock.has(q)){h[q]=k;A.push(q)}k++});return h}
// sums of a choice of options
function sums(p,z){p.L.forEach(l=>{l.s=l.v.reduce((a,v)=>a+v.G.find(g=>g[1].includes(z[v.i]))[0],0)})}
const okS=(p,l)=>l.lie?[l.s0-2,l.s0+2]:[l.s];
// One line: which groups of options still occur, and how many fillings there are. D[i] = bit mask of the options of variable i
function scan(p,l,D){const n=l.v.length,A=l.v.map(v=>v.G.map(g=>{let m=0;for(const j of g[1])if(D[v.i]>>>j&1)m|=1<<j;return[g[0],m]}).filter(x=>x[1]));
  const B=[];B[n]=new Map(okS(p,l).map(s=>[s,1]));for(let i=n-1;i>=0;i--){const q=B[i]=new Map();for(const[s,k]of B[i+1])for(const[a]of A[i])if(s-a>=0)q.set(s-a,(q.get(s-a)||0)+k)}
  const tot=B[0].get(0)||0;if(!tot)return[null,0];let F=new Set([0]);const out=[];for(let i=0;i<n;i++){let m=0;const N=new Set();for(const f of F)for(const[a,b]of A[i])if(B[i+1].has(f+a)){m|=b;N.add(f+a)}out.push(m);F=N}return[out,tot]}
const full=p=>p.V.map(v=>(1<<v.o.length)-1),one=x=>(x&x-1)===0;
function deduce(p,D,lim,rounds){D=D.slice();const L=p.L.filter(l=>l.s!=null&&!l.hid);let n=0;for(;;){const E=D.slice();let ch=0;for(const l of L){const[o,k]=scan(p,l,D);if(!k)return null;if(k>lim)continue;l.v.forEach((v,j)=>{const x=E[v.i]&o[j];if(x!==E[v.i]){E[v.i]=x;ch++}})}if(E.some(x=>!x))return null;D=E;if(ch)n++;if(!ch||n===rounds)return{D,n,ok:D.every(one)}}}
const KS=[1,2,3,4,5,6,8,10,12,15,20,25,30,40,60,100,200,500,1e9];
function score(p){for(const k of KS){const r=deduce(p,full(p),k);if(r&&r.ok)return 100*Math.min(k,900)+Math.min(99,r.n)}return null}
function count(p,max=2){let k=0;const L=p.L.filter(l=>l.s!=null&&!l.hid);const go=D=>{if(k>=max)return;const r=deduce(p,D,1e9);if(!r)return;if(r.ok){k++;return}let i=-1;r.D.forEach((x,j)=>{if(!one(x)&&(i<0||p.V[j].o.length<p.V[i].o.length))i=j});for(let j=0;j<p.V[i].o.length;j++)if(r.D[i]>>>j&1){const E=r.D.slice();E[i]=1<<j;go(E)}};go(full(p));return k}
// Independent check for small boards (tests): no deduction, plain search over all options
function brute(p){const L=p.L.filter(l=>!l.hid),n=p.V.length,last=L.map(l=>Math.max(...l.v.map(v=>v.i))),add=p.V.map((v,i)=>v.o.map(o=>L.map(l=>{let a=0;for(const c of l.c){const x=o.get(c)||0;a+=x===3?128:x}return a})));let k=0;const S=L.map(()=>0);
  const go=i=>{if(k>1)return;if(i===n){k++;return}for(const a of add[i]){let ok=true;for(let j=0;j<L.length;j++){S[j]+=a[j];const T=okS(p,L[j]),M=Math.max(...T);if(!has(p.m,"oel")&&S[j]>M||last[j]===i&&!T.includes(S[j]))ok=false}if(ok)go(i+1);for(let j=0;j<L.length;j++)S[j]-=a[j]}};go(0);return k}
// ALL as part: every number that is not needed goes away
const ALL=.99;
// Waben: three directions make it easy, so some numbers go away (part: 0 to .5)
const AVG=n=>n<=6?5:n<=8?5.6:n<=10?6.2:7;
function attempt(m,n,R,part=0){const B=board(m,n),N=B.C.length,g=tanks(B,R,hexm(m)?AVG(2*n-1)*.9:AVG(n)*(has(m,"oel")?1.15:1));let X={},p=mk(m,n,g,X);if(p.T.some(t=>t.y1-t.y0>(has(m,"oel")?5:6)))return null;
  if(p.T.filter(t=>t.y1===t.y0).length>p.T.length*.25)return null;
  if(m==="fels"){const r=[];for(const c of shuf([...Array(N).keys()],R)){if(r.length>=N*.13)break;const t=p.T[p.C[c].t];if(t.c.filter(i=>p.C[i].y===p.C[c].y&&!r.includes(i)).length>1)r.push(c)}X.rock=r;X.w=g.map(t=>[...new Set(g)].indexOf(t))}
  if(has(m,"dampf")){const e=shuf(p.T.map((t,i)=>i).filter(i=>p.T[i].y1>p.T[i].y0),R);X.gas=e.slice(0,Math.round(p.T.length*.42))}
  if(has(m,"rohr")){const P=[],u=new Set();for(const a of shuf([...Array(N).keys()],R)){const b=p.C[a].n[0];if(b==null)continue;const s=p.C[a].t,t=p.C[b].t;if(s===t||u.has(s)||u.has(t))continue;const y=p.C[a].y;if(y!==Math.min(p.T[s].y1,p.T[t].y1)||y<Math.max(p.T[s].y0,p.T[t].y0))continue;if(has(m,"oel")&&Math.max(p.T[s].y1,p.T[t].y1)-Math.min(p.T[s].y0,p.T[t].y0)>5)continue;if(p.T[s].y0===p.T[s].y1&&p.T[t].y0===p.T[t].y1)continue;P.push([a,b]);u.add(s);u.add(t);if(P.length>=Math.round(p.T.length/4.2))break}if(P.length<2)return null;X.pipe=P}
  const N0=p.V.length;p=mk(m,n,X.rock?parts(B.C,g,new Set(X.rock)):g,X);let z=p.V.map(v=>{const H=v.o.length;return R()<.8&&H>2?1+(R()*(H-2)|0):R()*H|0});
  const lie=m==="daneben"?p.L.map(()=>R()<.5?-2:2):null;
  const set=z=>{sums(p,z);if(lie)p.L.forEach((l,i)=>{l.lie=1;let d=lie[i];if(l.s+d<0||l.s+d>2*l.c.length)d=lie[i]=-d;l.s0=l.s+d})},open=()=>{const r=deduce(p,full(p),1e9);return r.D.map(x=>one(x)?0:1)};
  set(z);let o=open(),u=o.reduce((a,b)=>a+b,0);for(let it=0;u&&it<60;it++){const w=o.flatMap((x,i)=>x?[i]:[]),i=w[R()*w.length|0],e=z.slice();e[i]=R()*p.V[i].o.length|0;set(e);const o2=open(),u2=o2.reduce((a,b)=>a+b,0);if(u2<=u){z=e;o=o2;u=u2}else set(z)}
  if(u)return null;set(z);p.z=z;const val=new Array(N).fill(0);p.V.forEach((v,i)=>v.o[z[i]].forEach((x,c)=>val[c]=x));p.sol=val;
  const f=val.reduce((a,x)=>a+(x?x===1?.5:1:0),0)/(N-p.rock.size);if(f<.32||f>.7)return null;
  if(p.V.filter((v,i)=>z[i]>0&&(has(m,"oel")||z[i]<v.o.length-1)).length<(X.rock?N0:p.V.length)*.42)return null;if(has(m,"oel")&&val.filter(x=>x===3).length<N*.14)return null;
  if(m==="verdeckt"||part){const M=part||.38;let k=0;for(const l of shuf(p.L,R)){l.hid=1;if(deduce(p,full(p),1e9).ok){if(++k>=p.L.length*M)break}else l.hid=0}if(M<ALL&&k<p.L.length*M*.55)return null}
  p.k=score(p);return p}
// Difficulty: 100 * (most fillings of one line to compare at once) + number of rounds. For each size the ranges of Leicht, Mittel, Schwer, from the spread of random puzzles
const LEVELS={classic:[[0,102,103,103,203],[0,104,105,206,306],[0,108,207,406,508],[0,305,406,612,810]],
 verdeckt:[[0,103,105,204,305],[0,204,206,307,409],[0,211,309,414,615],[0,406,414,613,1010]],
 daneben:[[0,105,203,204,306],[0,205,207,308,411],[0,306,309,411,611],[0,313,410,611,1010]],
 fels:[[0,102,103,103,105],[0,104,105,107,305],[0,107,207,310,410],[0,208,309,512,810]],
 halb:[[0,103,104,204,305],[0,204,207,310,610],[0,311,415,1009,1510],[0,512,612,1512,1513]],
 dampf:[[0,102,103,103,204],[0,104,105,204,305],[0,107,207,310,510],[0,209,313,512,1010]],
 oel:[[0,102,103,103,204],[0,104,105,204,305],[0,203,206,307,506],[0,206,307,410,809]],
 rohr:[[0,102,103,103,104],[0,103,104,104,203],[0,104,105,205,306],[0,105,205,308,407]],
 waben:[[0,102,102,103,203],[0,102,103,105,206],[0,103,105,205,409],[0,104,206,308,810]]};
const TOP=3100,SIDE=m=>hexm(m)?3:6,STEP=m=>hexm(m)?1:2;
// Extrem: combined rules alone are easier than each one, because there are fewer fillings. So the numbers that are not needed go away
// (Leicht: some of them), and in Schwer the hardest of BEST puzzles counts. [up to here Leicht, Mittel from, to] for each size
const MIXL={dampfoel:[[103,104,203],[204,206,305],[207,305,409],[309,409,610]],pipeline:[[104,203,205],[204,206,306],[207,306,410],[306,408,612]],dampfwaben:[[102,104,203],[104,204,207],[106,210,311],[208,313,509]]},BEST=[260,180,90,40];
function genX(mode,n,j,i,R){const L=j<2&&MIXL[mode][i],lo=j?L&&L[1]:0,hi=j?L&&L[2]:L[0];let best=null,bd=1e9;
  for(let t=0,f=0;t<9000&&f<(j===2?BEST:[500,300,120,45])[i];t++){const p=attempt(mode,n,R,j?ALL:.35);if(!p||p.k==null)continue;f++;const d=j===2?-p.k:p.k<lo?lo-p.k:p.k>hi?p.k-hi:0;if(d<bd){best=p;bd=d}if(!d)break}
  return best&&pack(best,mode)}
const pack=(p,mode)=>({mode,n:p.n,g:p.C.map(c=>c.t),X:p.X,z:p.z,h:p.L.flatMap((l,i)=>l.hid?[i]:[]),s0:p.L[0].lie?p.L.map(l=>l.s0):null,k:p.k});
function open(q){const p=mk(q.mode,q.n,q.g,q.X||{});p.mode=q.mode;p.z=q.z;sums(p,q.z);if(q.s0)p.L.forEach((l,i)=>{l.lie=1;l.s0=q.s0[i]});(q.h||[]).forEach(i=>p.L[i].hid=1);
  p.sol=p.C.map(()=>0);p.V.forEach((v,i)=>v.o[q.z[i]].forEach((x,c)=>p.sol[c]=x));p.own=[];p.V.forEach((v,i)=>v.c.forEach(c=>p.own[c]=i));p.k=q.k;p.day=q.day;p.raw=q;return p}
// Same seed, same puzzle. If no attempt has the wanted difficulty, the nearest one counts
function gen(mode,n,lv,seed){const R=rng(seed),j={leicht:0,mittel:1,schwer:2}[lv],i=(n-SIDE(mode))/STEP(mode);if(MIX[mode])return genX(mode,n,j,i,R);const q=LEVELS[mode][i],lo=[0,q[2],q[4]][j],hi=[q[1],q[3],TOP][j],part=mode==="waben"?[0,.3,.55][j]:0;let best=null,bd=1e9;
  for(let t=0,f=0;t<6000&&f<[900,500,250,70][i];t++){const p=attempt(mode,n,R,part);if(!p||p.k==null)continue;f++;const d=p.k<lo?lo-p.k:p.k>hi?p.k-hi:0;if(d<bd){best=p;bd=d}if(!d)break}
  return best&&pack(best,mode)}
// What follows from the options D (bit masks) with the fewest fillings to compare: a new D, or null when something is wrong
function follow(p,D){for(const k of KS){const r=deduce(p,D,k,1);if(!r)return null;if(r.D.some((x,i)=>x!==D[i]))return r.D}return D}
return{MIX,has,rng,shuf,board,mk,deduce,full,one,scan,score,count,brute,attempt,okS,pack,open,gen,follow,LEVELS}},WS=WSF();
if(typeof module!=="undefined")module.exports=WS;
