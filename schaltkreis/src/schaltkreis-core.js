// Schaltkreis: plan, solver and generator.
// A plan has rows from bottom to top. Every element feeds the two elements above it, so no wire ever crosses another.
// p.N: elements. k: "S" switch, "A" UND, "O" ODER, "X" NUR 1 | r, x: row and column | a, b: element below left and right,
// ia, ib: inverter in this wire | lamp: has a lamp, t: it has to be on (1) or off (0) | open: the player chooses UND or ODER
// p.sv: value of every element in the solution, p.bad: the faulty gate, p.sum: switches that are on, p.pairs: coupled switches
// State of a game (st), one number per element: -1 nothing yet | switch: 1 on, 0 off | gate: 1, 0 = note "current", "no current",
// 4 = marked as faulty | open gate: 2 = UND, 3 = ODER
const SK=(()=>{
const F={A:(a,b)=>a&b,O:(a,b)=>a|b,X:(a,b)=>a^b};
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function plan(n,h,ring,pS,R){const N=[],row=[];
  for(let r=0;r<h;r++){const od=r%2,c=ring?n:n-od;row.push([]);
    for(let i=0;i<c;i++){let a,b;if(r){const q=row[r-1];if(ring){a=q[od?i:(i+n-1)%n];b=q[od?(i+1)%n:i]}else{a=q[od?i:i-1];b=q[od?i+1:i]}}
      // Switches: the bottom row, the ends of a row (only one neighbour below) and a few inside, never two side by side
      const sw=!r||a==null||b==null||(i>0&&i<c-1&&r<h-1&&N[row[r][i-1]].k!=="S"&&R()<pS);
      row[r].push(N.length);N.push(sw?{k:"S",r,x:i+od*.5}:{k:"A",r,x:i+od*.5,a,b,ia:0,ib:0})}}
  return N}
// Value of every element for given switches
function run(p,sw){const v=[];p.N.forEach((g,i)=>{let q=g.k==="S"?sw[i]:F[g.k](v[g.a]^g.ia,v[g.b]^g.ib);if(p.bad===i)q^=1;v[i]=q});return v}
// ---- Solver: v = value or -1, k = kind of the gate or null (open), o = order in which things became known ----
const start=p=>({v:p.N.map(g=>g.lamp?g.t:-1),k:p.N.map(g=>g.k==="S"||g.open?null:g.k),o:[]});
const copy=s=>({v:s.v.slice(),k:s.k.slice(),o:s.o.slice()}),full=(p,s)=>s.v.every(x=>x>=0)&&s.k.every((x,i)=>x||p.N[i].k==="S");
// Looks at one gate at a time, then at the coupled switches and at the total. false = contradiction
function prop(p,s,bad){const N=p.N,v=s.v;let ch=true;const set=(i,x)=>{if(v[i]===x)return;v[i]=x;s.o.push(i);ch=true};
  while(ch){ch=false;
    for(let i=0;i<N.length;i++){const g=N[i];if(g.k==="S")continue;const va=v[g.a],vb=v[g.b],z=v[i];let ma=0,mb=0,mz=0,mt="";
      for(const t of s.k[i]?[s.k[i]]:["A","O"])for(let a=0;a<2;a++)if(va<0||va===a)for(let b=0;b<2;b++)if(vb<0||vb===b){
        const q=F[t](a^g.ia,b^g.ib)^(bad===i?1:0);if(z<0||z===q){ma|=1<<a;mb|=1<<b;mz|=1<<q;if(!mt.includes(t))mt+=t}}
      if(!mt)return false;if(ma<3)set(g.a,ma>>1);if(mb<3)set(g.b,mb>>1);if(mz<3)set(i,mz>>1);
      if(mt.length===1&&!s.k[i]){s.k[i]=mt;s.o.push(i+"t");ch=true}}
    for(const[a,b]of p.pairs||[]){if(v[a]>=0&&v[b]>=0){if(v[a]!==v[b])return false}else if(v[a]>=0)set(b,v[a]);else if(v[b]>=0)set(a,v[b])}
    if(p.sum!=null){let on=0;const un=[];N.forEach((g,i)=>{if(g.k==="S"){if(v[i]===1)on++;else if(v[i]<0)un.push(i)}});
      if(on>p.sum||on+un.length<p.sum)return false;if(on===p.sum)un.forEach(i=>set(i,0));else if(on+un.length===p.sum)un.forEach(i=>set(i,1))}}
  return true}
// deep: also "what if" on a single element, until one of the two values leads to a contradiction
function logic(p,deep,bad){const s=start(p);if(!prop(p,s,bad))return null;
  while(deep&&!full(p,s)){let hit=false;
    for(let i=0;i<s.v.length&&!hit;i++)if(s.v[i]<0)for(const x of[0,1]){const c=copy(s);c.v[i]=x;if(!prop(p,c,bad)){s.v[i]=1-x;s.o.push(i);if(!prop(p,s,bad))return null;hit=true;break}}
    if(!hit)break}
  return s}
// Solvable without guessing, which also proves that there is only one solution. Fehlersuche: every other gate as the faulty one contradicts the lamps
function solves(p,deep){if(p.bad==null){const s=logic(p,deep);return!!s&&full(p,s)}
  let ok=false;for(let i=0;i<p.N.length;i++)if(p.N[i].k!=="S"){const s=logic(p,deep,i);if(!s)continue;if(i!==p.bad||!full(p,s))return false;ok=true}return ok}
// Counts the solutions by trying everything; shares no code with the solver and is only used in tests
function count(p,max){max=max||2;let c=0;const N=p.N,part=i=>{const q=(p.pairs||[]).find(q=>q.includes(i));return q?q[0]===i?q[1]:q[0]:-1};
  for(const bad of p.bad==null?[-1]:N.map((_,i)=>i).filter(i=>N[i].k!=="S")){const v=[];
    (function rec(i,on){if(c>=max)return;if(i===N.length){if(p.sum==null||on===p.sum)c++;return}const g=N[i];
      if(g.k==="S"){const o=part(i);for(const x of[0,1]){if(o>=0&&o<i&&v[o]!==x)continue;v[i]=x;rec(i+1,on+x)}return}
      for(const t of g.open?["A","O"]:[g.k]){v[i]=F[t](v[g.a]^g.ia,v[g.b]^g.ib)^(bad===i?1:0);if(!g.lamp||v[i]===g.t)rec(i+1,on)}})(0,0)}
  return c}
// ---- Game ----
const TY={2:"A",3:"O"},kind=(p,st,i)=>p.N[i].open?TY[st[i]]||"":p.N[i].k;
// Current as far as the switches set so far decide it: 1, 0 or -1
function live(p,st){const T={A:(a,b)=>a===0||b===0?0:a<0||b<0?-1:1,O:(a,b)=>a===1||b===1?1:a<0||b<0?-1:0,X:(a,b)=>a<0||b<0?-1:a^b},v=[],w=(x,i)=>x<0?-1:x^i;
  p.N.forEach((g,i)=>{if(g.k==="S"){v[i]=st[i];return}const a=w(v[g.a],g.ia),b=w(v[g.b],g.ib),t=kind(p,st,i);
    // Two equal inputs give the same with UND and ODER
    let q=t?T[t](a,b):a===b?a:-1;if(st[i]===4&&q>=0)q^=1;v[i]=q});return v}
function solved(p,st){const v=live(p,st);let on=0,bad=0;
  for(let i=0;i<p.N.length;i++){const g=p.N[i];if(v[i]<0||g.open&&!TY[st[i]]||g.lamp&&v[i]!==g.t)return false;if(g.k==="S")on+=v[i];else if(st[i]===4)bad++}
  return(p.sum==null||on===p.sum)&&bad===(p.bad==null?0:1)&&(p.pairs||[]).every(([a,b])=>st[a]===st[b])}
// The solution as a state; gates without a choice stay empty
const answer=p=>p.N.map((g,i)=>g.k==="S"?p.sv[i]:g.open?g.k==="A"?2:3:i===p.bad?4:-1);
// Everything that feeds element i; for a switch everything it feeds
function feed(p,i){const s=new Set([i]);if(p.N[i].k==="S")p.N.forEach((g,j)=>{if(g.k!=="S"&&(s.has(g.a)||s.has(g.b)))s.add(j)});
  else for(const j of s)if(p.N[j].k!=="S")s.add(p.N[j].a).add(p.N[j].b);return s}
// ---- Generator ----
// Share of gates that keep their lamp. In Fehlersuche many lamps make a faulty gate easier to find
const KEEP={leicht:.6,mittel:0,schwer:0},KEEPF={leicht:.88,mittel:.68,schwer:0};
function generate(mode,size,lv,seed){const R=rng(seed),[n,h]=size,small=n*h<9,deep=lv==="schwer",ring=mode==="ring",mark=mode==="nicht"||mode==="mix",xor=mode==="xor"||mode==="mix",
    sh=a=>{for(let i=a.length;i>1;){const j=R()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  for(let k=0;k<600;k++){const N=plan(n,h,ring,ring?.22:n<5?0:.12,R),p={mode,size,N},G=[],S=[],sw={};N.forEach((g,i)=>(g.k==="S"?S:G).push(i));
    for(const i of S)sw[i]=R()<.5?1:0;
    for(const i of G){const g=N[i];if(mark){if(R()<.2)g.ia=1;if(R()<.2)g.ib=1}g.k=xor&&R()<(mode==="xor"?.42:.25)?"X":R()<.5?"A":"O"}
    if(mode==="paar"){const q=sh(S.slice());p.pairs=[];for(let j=0;j<(S.length<5?1:Math.max(2,S.length>>2));j++){const a=Math.min(q[2*j],q[2*j+1]),b=Math.max(q[2*j],q[2*j+1]);sw[b]=sw[a];p.pairs.push([a,b])}p.pairs.sort((a,b)=>a[0]-b[0])}
    if(mode==="fehler")p.bad=G[R()*G.length|0];
    if(mode==="zaehl")p.sum=S.reduce((s,i)=>s+sw[i],0);
    // With a lamp on every gate all switches must be known; otherwise a gate above an unknown one gets the kind that tells more
    let ok=false;for(let j=0;j<70&&!ok;j++){const v=run(p,sw);for(const i of G){N[i].lamp=1;N[i].t=v[i]}p.sv=v;const s=start(p);prop(p,s,p.bad);
      const u=S.filter(i=>s.v[i]<0);if(!u.length){ok=true;break}
      const i=u[R()*u.length|0],c=G.filter(q=>N[q].a===i||N[q].b===i);if(!c.length)break;const g=N[c[R()*c.length|0]];g.k=(g.a===i?v[g.b]^g.ib:v[g.a]^g.ia)?"A":"O"}
    if(!ok)continue;
    const on=G.filter(i=>p.sv[i]).length/G.length;if(on<.3||on>.7)continue;
    const nx=G.filter(i=>N[i].k==="X").length,ni=G.reduce((s,i)=>s+N[i].ia+N[i].ib,0),mn=small?1:2;if(xor&&nx<mn||mark&&ni<mn)continue;
    if(mode==="offen"){const want=small?1:Math.max(3,Math.round(G.length*.3));let q=0;
      for(const i of sh(G.filter(i=>(p.sv[N[i].a]^N[i].ia)!==(p.sv[N[i].b]^N[i].ib)))){if(q>=want)break;N[i].open=1;if(solves(p,deep))q++;else delete N[i].open}
      if(q<Math.min(3,want))continue}
    if(!solves(p,deep))continue;
    // Take lamps away as long as the level can still solve it; the top row keeps its lamps
    let left=G.length;const min=Math.ceil(G.length*(mode==="fehler"?KEEPF:KEEP)[lv]);
    for(const i of sh(G.filter(i=>N[i].r<h-1))){if(left<=min)break;N[i].lamp=0;if(solves(p,deep))left--;else N[i].lamp=1}
    if(deep&&mode!=="fehler"&&solves(p,false))continue;
    // The rule of the variant is really needed
    if(mode==="paar"||mode==="zaehl"){const q={...p,pairs:null,sum:null};if(solves(q,true))continue}
    return p}
  return null}
return{generate,run,live,solved,answer,feed,kind,logic,count,solves}})();
if(typeof module!=="undefined"&&module.exports)module.exports=SK;
