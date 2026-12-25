// Akari: board, solver that only uses logical steps, generator. The same code for all types.
// A puzzle p: mode, size [w,h], walls, nums [[wall, number]], sol [[cell, 2 or 4]]; moon (Dunkelkammer), dbl (Doppellicht), dot [[cell, colour]] (Zwei Farben)
// D[c] = what cell c can still be: 1 no lamp, 2 gold lamp, 4 violet lamp. Constraints: between lo and hi of the cells hold a value in mask
// A function, so that its text can also run in a worker (see find() in akari.html)
const AKF=()=>{
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function grid(p){const[w,h]=p.size,hex=p.mode==="waben",wrap=p.mode==="randlos",n=w*h,id=(x,y)=>{if(wrap){x=(x+w)%w;y=(y+h)%h}return x<0||y<0||x>=w||y>=h?-1:y*w+x};
  const S3=Math.sqrt(3)/2,P=[];for(let c=0;c<n;c++){const x=c%w,y=c/w|0;P.push(hex?[(x+(y&1?.5:0)+.5),y*S3+1/Math.sqrt(3)]:[x+.5,y+.5])}
  const st=(c,d)=>{const x=c%w,y=c/w|0;if(hex){const o=y&1;return id(...[[x+1,y],[x+o,y+1],[x-1+o,y+1],[x-1,y],[x-1+o,y-1],[x+o,y-1]][d])}return id(...[[x+1,y],[x,y+1],[x-1,y],[x,y-1],[x+1,y+1],[x-1,y+1],[x-1,y-1],[x+1,y-1]][d])};
  return{w,h,n,hex,wrap,P,st,K:hex?6:4,W:hex?w+.5:w,H:hex?(h-1)*S3+2/Math.sqrt(3):h}}
function view(p,g){const wall=new Set(p.walls),max=p.mode==="kurz"?2:99;
  const ray=(c,d)=>{const o=[];let q=g.st(c,d);while(q>=0&&!wall.has(q)&&q!==c&&o.length<max){o.push(q);q=g.st(q,d)}return o};
  const rays=[],see=[];for(let c=0;c<g.n;c++){rays[c]=[];for(let d=0;d<g.K;d++)rays[c].push(ray(c,d));see[c]=[...new Set(rays[c].flat())]}
  const nb=c=>{const o=new Set();for(let d=0;d<(p.mode==="rundum"?8:g.K);d++){const q=g.st(c,d);if(q>=0&&!wall.has(q))o.add(q)}return[...o]};
  const near=new Map();for(const c of p.walls)near.set(c,p.mode==="weit"?see[c]:nb(c));return{wall,see,near,rays}}
function cons(p,g,v){const C=[],moon=new Set(p.moon||[]),dbl=new Set(p.dbl||[]);
  for(let c=0;c<g.n;c++)if(!v.wall.has(c)){const S=[c,...v.see[c]];if(moon.has(c))C.push([S,6,0,0]);else if(dbl.has(c)){C.push([[c],6,0,0]);C.push([v.see[c],6,2,2])}else C.push([S,6,1,99])}
  for(const[c,k]of p.dot||[]){const S=[c,...v.see[c]];C.push([S,k,1,99]);C.push([S,6-k,0,0])}
  for(const[c,k]of p.nums)C.push([v.near.get(c),6,k,k]);return C}
const one=x=>x===1||x===2||x===4;
function prep(p,g){const v=view(p,g),C=cons(p,g,v),of=Array.from({length:g.n},()=>[]);C.forEach((c,i)=>c[0].forEach(q=>of[q].push(i)));return{v,C,of,g,two:p.mode==="zwei"}}
// Apply everything that follows directly. false = contradiction. deep=false: only the first consequences are looked at
function prop(M,D,start,deep=true){const{C,of,v}=M,Q=[],inQ=new Uint8Array(C.length),lampQ=[];
  const touch=c=>{for(const i of of[c])if(!inQ[i]){inQ[i]=1;Q.push(i)}};
  const set=(c,m)=>{const x=D[c]&m;if(x===D[c])return true;if(!x)return false;const was=D[c]&1;D[c]=x;touch(c);if(was&&!(x&1))lampQ.push(c);return true};
  if(start){for(const c of start){touch(c);if(!(D[c]&1))lampQ.push(c)}}else for(let i=0;i<C.length;i++){inQ[i]=1;Q.push(i)}
  let first=true;
  while(Q.length||lampQ.length){
    while(lampQ.length){const c=lampQ.pop();if(!deep&&!first)continue;for(const q of v.see[c])if(!set(q,1))return false}first=false;
    if(!Q.length)break;const i=Q.pop();inQ[i]=0;const[S,m,lo,hi]=C[i];let sure=0,pos=0;for(const c of S){if(D[c]&m){pos++;if(!(D[c]&~m&7))sure++}}
    if(sure>hi||pos<lo)return false;if(!deep)continue;
    if(sure===hi&&pos>sure){for(const c of S)if(D[c]&~m&7&&!set(c,~m&7))return false}
    else if(pos===lo&&sure<pos){for(const c of S)if(D[c]&m&&!set(c,m))return false}}
  return true}
// lv 0: direct steps, 1: also "a lamp here would at once break something", 2: also with everything that follows from it
function solve(p,g,lv,part){const M=prep(p,g),D=new Uint8Array(g.n);for(let c=0;c<g.n;c++)D[c]=M.v.wall.has(c)?1:M.two?7:3;let used=0,cnt=[0,0];
  if(!prop(M,D))return null;
  for(;;){const open=[];for(let c=0;c<g.n;c++)if(!one(D[c]))open.push(c);if(!open.length)return{D,used,cnt};let hit=false;
    for(let l=1;l<=lv&&!hit;l++)for(const c of open){for(const b of[1,2,4])if(D[c]&b&&!one(D[c])){const E=D.slice();E[c]=b;if(!prop(M,E,[c],l>1)){D[c]&=~b;if(!prop(M,D,[c]))return null;hit=true;used=Math.max(used,l);cnt[l-1]++}}if(hit)break}
    if(!hit)return part?{open}:null}}
// ms: time limit (0: none, for the daily puzzle, which has to be the same on every device)
function gen(mode,size,level,seed,ms=0){const r=rng(seed),LV={leicht:0,mittel:1,schwer:2}[level],T=Date.now(),p0={mode,size},g=grid(p0);
  for(let tr=0;ms?Date.now()-T<ms:tr<3000;tr++){
    const dens={weit:.22,waben:.2,randlos:.23,kurz:.12,rundum:.2}[mode]||.21,walls=new Set();
    for(const c of shuf([...Array(g.n).keys()],r)){if(walls.size>=g.n*dens)break;const o=g.n-1-c;walls.add(c);if(!(g.hex&&!(g.h&1)))walls.add(o);}
    let prev=[],fine=null;for(let rep=0;rep<14&&!fine;rep++){
    const p={mode,size,walls:[...walls].sort((a,b)=>a-b),nums:[]},v=view(p,g);
    if([...Array(g.n).keys()].filter(c=>!walls.has(c)&&!v.see[c].length).length>1)break;
    const L=new Map(),lit=new Array(g.n).fill(0),ban=new Set();
    if(mode==="dunkel"){const fr=shuf([...Array(g.n).keys()].filter(c=>!walls.has(c)),r);for(const c of fr.slice(0,Math.round(g.n/16)))for(const q of[c,...v.see[c]])ban.add(q)}
    for(const c of[...prev,...shuf([...Array(g.n).keys()],r)]){if(walls.has(c)||L.has(c)||lit[c]||ban.has(c))continue;L.set(c,mode==="zwei"&&r()<.5?4:2);for(const q of v.see[c])lit[q]++}
    const un=[...Array(g.n).keys()].filter(c=>!walls.has(c)&&!lit[c]&&!L.has(c));
    if(mode==="dunkel"){if(un.length<Math.max(2,g.n/22)||un.length>g.n/7)continue;p.moon=un}else if(un.length)continue;
    p.nums=p.walls.map(c=>[c,v.near.get(c).filter(q=>L.has(q)).length]);
    if(mode==="doppel"){p.dbl=shuf([...Array(g.n).keys()].filter(c=>lit[c]===2&&!L.has(c)),r).slice(0,Math.round(g.n/9));if(p.dbl.length<3)continue}
    if(mode==="zwei"){p.dot=[];for(let c=0;c<g.n;c++)if(!walls.has(c)){const ks=L.has(c)?new Set([L.get(c)]):new Set(v.see[c].filter(q=>L.has(q)).map(q=>L.get(q)));if(ks.size===1)p.dot.push([c,[...ks][0]])}}
    const s=solve(p,g,LV,true);if(!s)break;if(s.open){prev=shuf([...L.keys()],r);if(walls.size>g.n*.34)break;const c=s.open[r()*s.open.length|0];walls.add(c);if(!(g.hex&&!(g.h&1)))walls.add(g.n-1-c);continue}
    fine={p,s,L}}
    if(!fine)continue;const{p,L}=fine;let s=fine.s;
    // Take clues away while the puzzle stays solvable at this level
    const keep=level==="leicht"?.5:level==="mittel"?.25:.0;
    for(const x of shuf(p.nums,r)){if(r()<keep*.5)continue;const q={...p,nums:p.nums.filter(y=>y!==x)};const z=solve(q,g,LV);if(z){p.nums=q.nums;s=z}}
    if(p.dot)for(const x of shuf(p.dot,r)){if(p.dot.length<=Math.max(3,L.size*keep))break;const q={...p,dot:p.dot.filter(y=>y!==x)};const z=solve(q,g,LV);if(z){p.dot=q.dot;s=z}}
    if(p.dbl)for(const x of shuf(p.dbl,r)){if(p.dbl.length<=Math.max(3,g.n/16))break;const q={...p,dbl:p.dbl.filter(y=>y!==x)};const z=solve(q,g,LV);if(z){p.dbl=q.dbl;s=z}}
    if(s.used!==LV)continue;if(p.nums.length<3)continue;
    p.sol=[...L];if([...s.D].some((d,c)=>walls.has(c)?0:(L.get(c)||1)!==d))throw Error("Loesung weicht ab");return p}
  return null}
// What follows directly from the state D of the player (see solve); null = contradiction
function follow(p,g,D){const M=prep(p,g),E=D.slice();return prop(M,E)?E:null}
// Does st (0 empty, 1 cross, 2 gold lamp, 4 violet lamp) fulfil every rule?
function solved(p,g,v,st){const lp=c=>st[c]>1,moon=new Set(p.moon||[]),dbl=new Set(p.dbl||[]);
  for(let c=0;c<g.n;c++){if(v.wall.has(c))continue;const n=v.see[c].filter(lp).length;
    if(lp(c)?n>0||moon.has(c)||dbl.has(c):moon.has(c)?n>0:dbl.has(c)?n!==2:n<1)return false}
  for(const[c,k]of p.dot||[])if([c,...v.see[c]].some(q=>lp(q)&&st[q]!==k))return false;
  return p.nums.every(([c,k])=>v.near.get(c).filter(lp).length===k)}
return{grid,view,solve,gen,follow,solved}},AK=AKF();
if(typeof module!=="undefined")module.exports=AK;
