// Meirei: worlds, programs, solver for the shortest program, generator. No DOM in here.
// Commands: 0 up, 1 right, 2 down, 3 left | {f:[d,e]}: step d, at an obstacle e instead | "A": the block p.A (Baustein)
// Program: rows {n,b}. The commands b run n times; every command takes one place, n > 1 takes one more. No repeats inside repeats (Jo, 2026-12-25).
// Puzzle: {mode,w,h,wall:[cells],s:[starts],g:[flags],pts:[cells],sol:[rows],A,lim,min}. Cell = y*w+x. Every robot has to END on its flag, a bump is an error.
const MR=(()=>{
const DX=[0,1,0,-1],DY=[-1,0,1,0],ALL=[0,1,2,3];
const world=p=>p.W||{w:p.w,h:p.h,wall:new Set(p.wall),s:p.s,g:p.g,pts:p.pts};
const nx=(W,c,d)=>{const x=c%W.w+DX[d],y=(c/W.w|0)+DY[d];if(x<0||y<0||x>=W.w||y>=W.h)return-1;const q=y*W.w+x;return W.wall.has(q)?-1:q};
const cost=R=>R.reduce((a,r)=>a+r.b.length+(r.n>1?1:0),0);
// All steps with the place they come from: [command, row, index]; steps of the block A carry row -1
const steps=(R,A)=>R.flatMap((r,i)=>Array.from({length:r.n},()=>r.b.flatMap((c,j)=>c==="A"?(A||[]).map(a=>[a,i,j]):[[c,i,j]])).flat());
const plain=(R,A)=>steps(R,A).map(s=>s[0]);
const pick=(W,ps,m)=>{if(W.pts)W.pts.forEach((q,i)=>{if(ps.includes(q))m|=1<<i});return m};
const first=W=>({p:W.s,m:pick(W,W.s,0)});
function step(W,s,c){const p=[];for(const q of s.p){let a;if(c.f){a=nx(W,q,c.f[0]);if(a<0)a=nx(W,q,c.f[1])}else a=nx(W,q,c);if(a<0)return null;p.push(a)}return{p,m:W.pts?pick(W,p,s.m):0}}
const go=(W,s,L)=>{for(const c of L)if(!(s=step(W,s,c)))return null;return s};
const goal=(W,s)=>s.p.every((q,i)=>q===W.g[i])&&(!W.pts||s.m===(1<<W.pts.length)-1);
const id=s=>s.p.join()+"|"+s.m;
// Run a program: tr = cells of every robot, at = [row, index] of every step, err = [robot, command] of a bump, ok = solved
function run(p,R,A){const W=world(p);let s=first(W);const tr=s.p.map(q=>[q]),at=[];
  for(const[c,i,j]of steps(R,A||p.A)){const t=step(W,s,c);if(!t){const k=s.p.findIndex(q=>!step({...W,pts:null},{p:[q],m:0},c));return{tr,at,err:[k,c.f?c.f[1]:c],bad:[i,j],ok:false}}s=t;s.p.forEach((q,k)=>tr[k].push(q));at.push([i,j])}
  return{tr,at,s,ok:goal(W,s)&&(!p.way||p.way.join()===tr[0].join())}}
// Shortest program (exact): cheapest first over the positions. From every position all bodies are walked that don't bump, each with 2 to 9 repeats.
// o: from = other start (see run().s), al = commands, max = give up above this cost, loops = false: without repeats, len = longest body, straight = no body that steps back (up and down, or left and right), many = most bodies with several arrows, A = block, seeds = several starts [cost, state], end = time limit (then undefined). A step straight back never helps unless points are to be collected.
// A state is one number: cells of the robots, collected points; beside it the bodies with several arrows used so far.
const turns=b=>b.includes(0)&&b.includes(2)||b.includes(1)&&b.includes(3);
function solve(W,o={}){const al=o.al||ALL,max=o.max??20,len=o.len||9,N=W.w*W.h,two=W.s.length>1,PB=two?N*N:N,K=PB*(W.pts?1<<W.pts.length:1),many=o.many??-1,best=new Uint8Array(K*(many+2)).fill(255),bk=[];
  const pt=new Int32Array(N);if(W.pts)W.pts.forEach((q,i)=>pt[q]|=1<<i);
  const mv=ALL.map(d=>Int32Array.from({length:N},(_,c)=>W.wall.has(c)?-1:nx(W,c,d))),tb=c=>c.f?mv[c.f[0]].map((q,i)=>q<0?mv[c.f[1]][i]:q):mv[c],T=al.map(tb),TA=o.A&&o.A.map(tb);
  const st=(u,t)=>{if(two){const a=t[u%N],b=t[u/N|0];return a<0||b<0?-1:a+N*b}const a=t[u%N];return a<0?-1:W.pts?a+PB*(u/PB|pt[a]):a};
  const run=(u,L)=>{for(let i=0;i<L.length&&u>=0;i++)u=st(u,L[i]);return u};
  const enc=s=>s.p[0]+(two?N*s.p[1]:0)+PB*s.m,gl=W.g[0]+(two?N*W.g[1]:0)+(W.pts?PB*((1<<W.pts.length)-1):0);
  const add=(d,u,k,prev,r)=>{if(d>max)return;const z=u+K*k;if(best[z]<=d)return;best[z]=d;(bk[d]=bk[d]||[]).push({u,k,prev,r})};
  if(o.seeds)for(const[d,q]of o.seeds)add(d,enc(q),0);else add(0,enc(o.from||first(W)),0);
  for(let d=0;d<=max;d++)for(let q=0;q<(bk[d]||[]).length;q++){if(o.end&&Date.now()>o.end)return;const e=bk[d][q];if(best[e.u+K*e.k]!==d)continue;
    if(e.u===gl){const R=[];for(let x=e;x.prev;x=x.prev)R.unshift(x.r);return{d,R:join(R)}}
    al.forEach((c,i)=>{const t=st(e.u,T[i]);if(t>=0)add(d+1,t,e.k,e,{n:1,b:[c]})});
    if(TA){const t=run(e.u,TA);if(t>=0)add(d+1,t,e.k,e,{n:1,b:["A"]})}
    if(o.loops===false)continue;
    const b=[],L=[],body=v=>{if(b.length>=len||d+2+b.length>max)return;for(let i=0;i<al.length;i++){const c=al[i];if(!W.pts&&b.length&&(b[b.length-1]+2)%4===c)continue;const t=st(v,T[i]);if(t<0)continue;b.push(c);L.push(T[i]);
      const k=e.k+(many>=0&&b.length>1?1:0),z=d+1+b.length;if(!(o.straight&&turns(b))){if(many<0||k<=many){let u=t;for(let n=2;n<=9;n++){u=run(u,L);if(u<0)break;if(best[u+K*k]>z)add(z,u,k,e,{n,b:b.slice()})}}body(t)}b.pop();L.pop()}};
    body(e.u)}
  return null}
// Neighbouring rows that run once belong together
function join(R){const o=[];for(const r of R){const l=o[o.length-1];if(l&&l.n===1&&r.n===1)l.b.push(...r.b);else o.push({n:r.n,b:r.b.slice()})}return o}
// Shortest program for one fixed way. ok: which bodies may be used
function pack(f,ok){const B=[{d:0,p:[]}];for(let i=1;i<=f.length;i++){B[i]={d:B[i-1].d+1,p:[...B[i-1].p,{n:1,b:[f[i-1]]}]};
  for(let l=1;l<=i/2;l++)for(let r=2;r<=9&&l*r<=i;r++){let same=true;for(let j=l;j<l*r&&same;j++)same=f[i-1-j]===f[i-1-j+l];if(!same||ok&&!ok(f.slice(i-l,i)))break;const z=B[i-l*r];if(z.d+1+l<B[i].d)B[i]={d:z.d+1+l,p:[...z.p,{n:r,b:f.slice(i-l,i)}]}}}
  return{d:B[f.length].d,R:join(B[f.length].p)}}
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// ---- Generator ----
const BASE={klein:[4,3],mittel:[6,4],gross:[7,4],mega:[8,5]};// places of the solution, most rows
const copy=R=>R.map(r=>({n:r.n,b:r.b.slice()}));
const dodges=ALL.flatMap(a=>[1,3].map(k=>({f:[a,(a+k)%4]})));
// A random program with C places in at most mr rows, for Leicht
const dirs=(R,l)=>{const b=[];while(b.length<l){const d=R()*4|0;if(!b.length||(b[b.length-1]+2)%4!==d)b.push(d)}return b};
function shape(R,C,mr){const r=n=>R()*n|0,o=[];let c=C,last=-1;
  while(c>0){if(o.length===mr)return null;const pl=last!==1&&(c===1||R()<.35),l=pl?Math.min(c,1+r(2)):Math.min(c-1,1+r(3));if(l<1)return null;
    o.push({n:pl?1:2+r(l===1?5:l===2?4:2),b:dirs(R,l)});c-=l+(pl?0:1);last=pl?1:0}
  return o.some(q=>q.n>1)?o:null}
// Mittel and Schwer (Jo, 2026-12-27: loops around obstacles, not "4 times up, 3 times right"). Rows of the solution, one of the lists by chance:
// D = the long loop (longest() arrows or one more), M = loop with two or three arrows, S = loop with one, digits = that many arrows once.
// Only points can force a loop that steps back on its way round an obstacle (T), without them there is nearly always a shorter one and the length of the loop decides
const HARD={klein:[["D1","1D","D2","2D"],["D2","2D","1D1","DM","MD"]],mittel:[["DM","MD","D1M"],["DM","MD","DM1","1MD","DD","D1M"]],gross:[["DM1","MD1","1DM","DMS"],["DD","DD1","D1D","DMM","MDM"]],mega:[["DMM","MDM","DD1","DMS1"],["DDM","DMD","MDD","DMM1"]]};
const HARDPT={...HARD,gross:[HARD.gross[0],["DM1","MD1","DMS"]],mega:[["DM1","MD1","DMS"],["DMS1","1DMS","DMM"]]};// Sammeln: looking for easier programs takes longest
const longest=(sz,l,m)=>l<1?2:l<2||sz==="klein"||m==="zwei"&&sz==="mittel"?3:4;
function loop(R,k,q){for(;;){const l=k==="S"?1:k==="M"?2+(R()*2|0):k==="T"?4+(R()*2|0):q+(R()*2|0),b=dirs(R,l);if(k==="T"&&!turns(b)||l>1&&((b[l-1]+2)%4===b[0]||!b.some(c=>c!==b[0]))||l===4&&b[0]===b[2]&&b[1]===b[3])continue;
  const x=b.reduce((a,c)=>a+DX[c],0),y=b.reduce((a,c)=>a+DY[c],0);if(x||y)return{n:2+(R()*(k==="S"?4:l>3?1.5:3)|0),b}}}
const hard=(R,sz,l,m)=>{const L=(m==="sammeln"?HARDPT:HARD)[sz][l-1];return[...L[R()*L.length|0]].map(k=>+k?{n:1,b:dirs(R,+k)}:loop(R,k==="D"&&m==="sammeln"?"T":k,longest(sz,l,m)))};
// What must not be possible within the places, so that a puzzle is as hard as its level says: no loops, only shorter loops, only one loop with several arrows
const bans=(W,lim,C,sz,l,m)=>[{loops:false,max:lim},{len:longest(sz,l,m)-1,max:lim},...l&&W.pts?[{straight:true,max:lim,len:5}]:[],...l&&sz!=="klein"&&!W.pts?[{many:1,max:lim,len:6}]:[],{max:C-1,len:7}];
function one(mode,w,h,sz,lv,R){const r=n=>R()*n|0,l=["leicht","mittel","schwer"].indexOf(lv),[bs,mr]=BASE[sz],slack=l<2?1:0,n=w*h,free=mode==="kasten"||mode==="luecke"||mode==="fehler";
  let sol,A=null,al=ALL,dod=null;
  if(mode==="wenn"){const C=Math.max(3,bs-1+l+r(2)-(sz==="klein"?0:1));dod=dodges[r(8)];const b=[dod,...dirs(R,l?1+r(2):r(2))],rest=C-1-b.length;if(rest<0)return null;const ex=rest?shape(R,rest,2)||[{n:1,b:dirs(R,rest)}]:[];
    sol=[{n:(l?2:3)+r(sz==="klein"?3:5),b}];for(const q of ex)R()<.5?sol.push(q):sol.unshift(q);sol=join(sol);if(sol.length>mr)return null;al=[...ALL,dod]}
  else if(mode==="unter"){A=dirs(R,longest(sz,l)+r(l?2:1));
    const m=(sz==="klein"?3:sz==="mittel"?4:sz==="gross"?5:6)-(l?1:0)+r(2)+(l>1?1:0),b=[];for(let i=0;i<m;i++)b.push(R()<.6?"A":r(4));if(b.filter(c=>c==="A").length<2)return null;sol=[{n:1,b}]}
  else{sol=l?hard(R,sz,l,mode):shape(R,bs+r(2),mr);if(!sol)return null;sol=join(sol)}
  const C=cost(sol)+(A?A.length:0),lim=C+(free?0:slack);
  const W={w,h,wall:new Set(),s:[],g:[]},f=plain(sol,A);if(f.length>45||f.length<=lim)return null;
  // Ausweichen: the way decides on its obstacles, at every new command one stands ahead or not. Later ones only lie beside the way, so it stays as it is
  if(dod){let c=r(n),hit=0,free=0;W.s=[c];const u=new Set([c]);for(const q of f){let t;if(q.f){t=nx(W,c,q.f[0]);if(t>=0&&!u.has(t)&&R()<.5){W.wall.add(t);t=-1}if(t<0){hit++;t=nx(W,c,q.f[1])}else free++}else t=nx(W,c,q);if(t<0||u.has(t))return null;u.add(c=t)}if(!hit||!free)return null}
  else{let x=0,y=0,a=0,b=0,c=0,d=0;for(const q of f){x+=DX[q];y+=DY[q];a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}
    const sx=b-a+1,sy=d-c+1;if(sx>w-(mode==="zwei"?1:0)||sy>h||sx+sy<(w+h)*(l?.6:.72))return null;W.s=[(r(h-sy+1)-c)*w+r(w-sx+1)-a];
    if(mode==="zwei"){const q=r(h-sy+1),v=r(w-sx+1);W.s.push((q-c)*w+v-a);if(W.s[0]===W.s[1])return null}}
  let s=first(W);const tr=[s.p];for(const c of f){s=step(W,s,c);if(!s)return null;tr.push(s.p)}
  for(const k in W.s)if(new Set(tr.map(q=>q[k])).size<tr.length)return null;
  if(mode==="zwei"&&tr.some(q=>q[0]===q[1]))return null;
  W.g=s.p.slice();if(new Set([...W.s,...W.g]).size<W.s.length*2)return null;
  const way=tr.map(q=>q[0]),used=new Set(tr.flat());
  if(mode==="sammeln"){const c=way.slice(1,-1);W.pts=[];const k=Math.min(c.length,{klein:2,mittel:3,gross:3,mega:3}[sz]);while(W.pts.length<k)W.pts.push(c.splice(r(c.length),1)[0])}
  if(dod){const X=way.map(q=>q%w),Y=way.map(q=>q/w|0);if(Math.max(...X)-Math.min(...X)+Math.max(...Y)-Math.min(...Y)<(w+h)*.4)return null}
  if(mode==="weg"){if(pack(f).d!==C||pack(f,b=>b.length<longest(sz,l)).d<=lim)return null;for(let i=0;i<n;i++)if(!used.has(i)&&R()<.3)W.wall.add(i)}
  else{// Every obstacle has a job: as long as an easier program solves the puzzle, one more is put in its way
    const easy=mode==="unter"?()=>{let q=solve(W,{loops:false,max:lim});for(let k=2;!q&&k<=Math.min(C-2,5);k++)for(const a of blocks(k)){const x=k<longest(sz,l)?lim-k:C-1-k;if(x>1&&(q=solve(W,{loops:false,A:a,max:x}))){q.A=a;break}}return q}
      :()=>{// Ausweichen: the new command has to be needed, from Mittel on together with others in one loop
        for(const o of dod?[{max:lim,len:5},...l?[{al,max:lim,len:1}]:[],{al,max:C-1,len:6}]:bans(W,lim,C,sz,l,mode)){const q=solve(W,o);if(q)return q}return null};
    for(let q,t=0;q=easy();t++){if(t>n)return null;let u=first(W);const c=[];for(const d of plain(q.R,q.A)){u=step(W,u,d);c.push(...u.p)}const o=c.filter(i=>!used.has(i));if(!o.length)return null;W.wall.add(o[r(o.length)])}
    // A few more, so that they don't give the way away
    const more=n*(.2+R()*.12);for(let t=0;t<n&&W.wall.size<more;t++){const i=r(n);if(!used.has(i))W.wall.add(i)}}
  const p={mode,w,h,wall:[...W.wall],s:W.s,g:W.g,sol,lim,min:C};if(W.pts)p.pts=W.pts;if(A)p.A=A;if(mode==="weg")p.way=way;
  if(dod){p.dod=[dod];if(l){let e;do e=dodges[r(8)];while(e.f.join()===dod.f.join());p.dod.push(e);p.dod.sort((a,b)=>a.f[0]*4+a.f[1]-b.f[0]*4-b.f[1])}}
  if(mode==="luecke")return gaps(p,W,l,R);if(mode==="fehler")return fault(p,W,R);return p}
const BL={};function blocks(k){if(BL[k])return BL[k];let r=[[]];for(let i=0;i<k;i++)r=r.flatMap(b=>ALL.filter(c=>!b.length||(b[b.length-1]+2)%4!==c).map(c=>[...b,c]));return BL[k]=r}
// Lücken: hide as many commands and numbers as leave one solution. gap: "row.index", "row.n" for a number
function gaps(p,W,l,R){const all=p.sol.flatMap((q,i)=>[...q.b.map((_,j)=>i+"."+j),...(q.n>1?[i+".n"]:[])]),want=Math.min(all.length-1,Math.round(p.min*[.45,.65,.85][l]));p.gap=[];
  // Count the solutions row by row, a row that bumps ends the branch
  const count=G=>{const T=copy(p.sol),by=T.map((_,i)=>G.filter(g=>+g.split(".")[0]===i).map(g=>g.split(".")[1]));let k=0,tot=0;
    const row=(i,s)=>{if(k>1)return;if(i===T.length){if(goal(W,s))k++;return}
      (function rec(x){if(k>1||++tot>60000){k=9;return}if(x===by[i].length){const t=go(W,s,plain([T[i]]));if(t)row(i+1,t);return}
        const j=by[i][x];if(j==="n")for(let n=2;n<=9&&k<2;n++){T[i].n=n;rec(x+1)}else for(let d=0;d<4&&k<2;d++){T[i].b[j]=d;rec(x+1)}})(0)};
    row(0,first(W));return k};
  while(all.length&&p.gap.length<want){const g=all.splice(R()*all.length|0,1)[0];if(count([...p.gap,g])===1)p.gap.push(g)}
  return p.gap.length>=Math.max(2,want-1)?p:null}
// Fehlersuche: one command is changed so that exactly one change repairs the program
function fault(p,W,R){const L=p.sol.flatMap((q,i)=>q.b.map((_,j)=>[i,j])),good=T=>{const s=go(W,first(W),plain(T));return!!s&&goal(W,s)};
  while(L.length){const[i,j]=L.splice(R()*L.length|0,1)[0];for(const k of[1,3,2].sort(()=>R()-.5)){const T=copy(p.sol);T[i].b[j]=(T[i].b[j]+k)%4;if(good(T))continue;let c=0;T.forEach((q,a)=>q.b.forEach((v,b)=>{for(let d=0;d<4;d++)if(d!==v){q.b[b]=d;if(good(T))c++}q.b[b]=v}));if(c===1){p.bad=T;p.at=[i,j];return p}}}
  return null}
function generate(mode,size,sz,lv,seed,ms){const R=rng(seed),t0=Date.now();for(let t=0;ms?Date.now()-t0<ms:t<400000;t++){const p=one(mode,size[0],size[1],sz,lv,R);if(p)return p}return null}
// ---- "Prüfen": can the program still be finished by writing on? ----
// R: rows of the game (Baustein: [A, program]). Writing on means: more commands behind the last one, new rows below, any row more often.
// Baukasten: every row may still grow, with the arrows that are left. Lücken and Fehlersuche have one solution, there every place is compared.
// true, false, or null when the time was not enough. Exact otherwise.
const eq=(a,b)=>a===b||!!(a&&b&&a.f&&b.f&&a.f.join()===b.f.join());
const wrongs=(p,R)=>R.flatMap((r,i)=>{const t=p.sol[i],L=r.b.map((c,j)=>j).filter(j=>r.b[j]!=null&&!eq(r.b[j],t.b[j]));return[...(r.n&&r.n!==t.n?[[i,"n"]]:[]),...L.map(j=>[i,j])]});
const back=(a,b)=>(a+2)%4===b;
function fits(p,R,ms=1500){const W=world(p),end=Date.now()+ms,late=()=>Date.now()>end;
  if(p.mode==="luecke")return!wrongs(p,R).length;
  if(p.mode==="fehler")return p.bad.every((r,i)=>r.b.every((c,j)=>eq(c,R[i].b[j])))||!wrongs(p,R).length;
  if(p.mode==="kasten"){const left=[0,0,0,0];for(const r of p.sol)for(const c of r.b)left[c]++;for(const r of R)for(const c of r.b)left[c]--;const dead=new Set();
    const row=(i,s)=>{if(i===R.length)return goal(W,s);const k=i+"/"+id(s)+"/"+left;if(dead.has(k))return false;if(late())return null;const n=R[i].n;
      const rec=(b,own)=>{let t=s;for(let q=0;q<n&&t;q++)t=go(W,t,b);if(t){const r=row(i+1,t);if(r!==false)return r}
        if(b.length&&!go(W,s,b))return false;
        for(const c of ALL)if(left[c]&&!(b.length>own&&back(b[b.length-1],c))){left[c]--;const r=rec([...b,c],own);left[c]++;if(r!==false)return r}return false};
      const r=rec(R[i].b,R[i].b.length);if(r===false)dead.add(k);return r};
    return row(0,first(W))}
  if(p.mode==="unter"){const[a,b]=R.map(r=>r.b),max=p.lim-b.length;let un=false;
    // Is one of the ways to write on in A good? Shorter blocks first
    for(let L=[a];L.length&&L[0].length<=max;){for(const A of L){if(late())return null;const s=A.length||!b.includes("A")?go(W,first(W),plain([{n:1,b}],A)):null;if(!s)continue;
        const r=solve(W,{from:s,loops:false,A:A.length?A:null,max:max-A.length,end});if(r)return true;if(r===undefined)un=true}
      L=L.flatMap(A=>ALL.filter(c=>!(A.length>a.length&&back(A[A.length-1],c))).map(c=>[...A,c]))}
    return un?null:false}
  // Rows up to the first empty one
  let k=R.findIndex(r=>!r.b.length);const L=R.slice(0,k<0?R.length:k),last=L.pop(),lim=p.lim,w=(r,n,l)=>l+(n>1?1:0);if(!last)return true;
  if(p.way){const f=p.way.slice(1).map((c,i)=>ALL.find(d=>nx(W,p.way[i],d)===c)),hit=(i,b)=>b.every((c,j)=>f[i+j]===c),suf=i=>pack(f.slice(i)).d;let S=[[0,0]];
    for(const r of L)S=S.flatMap(([i,c])=>{const o=[];for(let n=1,q=i;n<=9&&hit(q,r.b);n++){q+=r.b.length;if(n>=r.n)o.push([q,c+w(r,n,r.b.length)])}return o});
    return S.some(([i,c])=>{if(!hit(i,last.b))return false;if(last.n===1&&c+last.b.length+suf(i+last.b.length)<=lim)return true;
      for(let l=last.b.length;c+1+l<=lim&&i+2*l<=f.length;l++){const b=f.slice(i,i+l);for(let n=2,q=i+l;n<=9&&hit(q,b)&&q+l<=f.length;n++){q+=l;if(n>=last.n&&c+1+l+suf(q)<=lim)return true}}return false})}
  const al=[...ALL,...p.dod||[]];let S=[[0,first(W)]];
  for(const r of L){const m=new Map();for(const[c,s]of S){let t=s;for(let n=1;n<=9;n++){t=go(W,t,r.b);if(!t)break;const d=c+w(r,n,r.b.length);if(n>=r.n&&d<=lim){const o=m.get(id(t));if(!o||o[0]>d)m.set(id(t),[d,t])}}}S=[...m.values()]}
  const seeds=[],b=last.b;for(const[c,s]of S){const t=go(W,s,b);if(!t)continue;if(last.n===1)seeds.push([c+b.length,t]);
    (function body(B,t){if(c+1+B.length>lim)return;let u=t;for(let n=2;n<=9;n++){u=go(W,u,B);if(!u)break;if(n>=last.n)seeds.push([c+1+B.length,u])}
      for(const d of al){if(!W.pts&&B.length>b.length&&back(B[B.length-1],d))continue;const v=step(W,t,d);if(v)body([...B,d],v)}})(b,t)}
  if(!seeds.length)return false;const r=solve(W,{seeds,al,max:lim,end});return r?true:r===undefined?null:false}
// The places from which it does not work out any more, as [row, index] or [row, "n"] for the number of repeats; [] = all fine
function bad(p,R,ms){if(p.mode==="luecke")return wrongs(p,R);if(p.mode==="fehler")return fits(p,R)?[]:R.flatMap((r,i)=>r.b.map((c,j)=>eq(c,p.bad[i].b[j])?0:[i,j]).filter(Boolean));
  // One place after the other in reading order; the number of a row counts behind its commands
  const free=p.mode!=="kasten",L=R.flatMap((r,i)=>[...r.b.map((_,j)=>[i,j]),...(free&&r.n>1&&r.b.length?[[i,"n"]]:[])]),
    upto=k=>{const T=R.map(r=>({n:free?1:r.n,b:[]}));for(const[i,j]of L.slice(0,k))if(j==="n")T[i].n=R[i].n;else T[i].b.push(R[i].b[j]);return T};
  let a=0,b=L.length;while(b-a>1){const m=a+b>>1;if(fits(p,upto(m),ms)===false)b=m;else a=m}return L.slice(b-1)}
return{world,nx,cost,steps,run,solve,pack,generate,copy,fits,bad}})();
if(typeof module!=="undefined")module.exports=MR;
