// Galaxien (Tentai): board, solver that only uses logical steps, generator. The same code for all types.
// A star owns cells. orb[v] = cell v and its counterpart (turned around the star, in Spiegelbild mirrored at its line); both always belong to the same star.
// A puzzle p: mode, size [w,h], stars [[x,y,axis]], sol; holes (Schwarze Löcher), pl (Planeten), wall (Asteroiden), cnt (Gezählt), col (Sternfarben), link (Verbunden)
// The generator uses no clock and no Math.random(), so the daily puzzle is the same on every device.
// A function, so that its text can also run in a worker (see find() in tentai.html)
const TNF=()=>{
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const K=(x,y)=>Math.round(x*48)+","+Math.round(y*48),HR=Math.sqrt(3)/2,HS=1/Math.sqrt(3);
const HEX={waben:1};
// Cells with centre, corners and neighbours
function board(m,W,H,holes=[]){const hex=!!HEX[m],C=[],at={};
  for(let r=0;r<H;r++)for(let c=0;c<W;c++){if(holes.includes(r*W+c))continue;const x=hex?c+.5+(r%2?.5:0):c+.5,y=hex?HS+r*HR:r+.5;at[K(x,y)]=C.length;C.push({x,y,id:r*W+c,
    v:hex?[0,1,2,3,4,5].map(k=>[x+HS*Math.sin(k*Math.PI/3),y-HS*Math.cos(k*Math.PI/3)]):[[x-.5,y-.5],[x+.5,y-.5],[x+.5,y+.5],[x-.5,y+.5]]})}
  const E={},P={};C.forEach((c,i)=>{P[K(c.x,c.y)]={x:c.x,y:c.y,core:[i],t:0};const n=c.v.length;c.v.forEach((a,k)=>{const b=c.v[(k+1)%n],e=K((a[0]+b[0])/2,(a[1]+b[1])/2);(E[e]=E[e]||[]).push(i);const q=P["v"+K(...a)]=P["v"+K(...a)]||{x:a[0],y:a[1],core:[],t:2};q.core.push(i)})});
  const nb=C.map(()=>[]);for(const e in E)if(E[e].length===2){const[a,b]=E[e];nb[a].push(b);nb[b].push(a);P["e"+e]={x:(C[a].x+C[b].x)/2,y:(C[a].y+C[b].y)/2,core:[a,b],t:1}}
  return{m,W,H,C,nb,at,hex,w:hex?W+.5:W,h:hex?2*HS+(H-1)*HR:H,pos:Object.values(P)}}
// Images of a cell under the star's symmetry, null if one of them is off the board
function orbits(B,p,ax){const g=ax==null?(x,y)=>[-x,-y]:ax===0?(x,y)=>[-x,y]:ax===1?(x,y)=>[x,-y]:ax===2?(x,y)=>[y,x]:(x,y)=>[-y,-x];
  return B.C.map((c,i)=>{const o=[i];const[a,b]=g(c.x-p.x,c.y-p.y),j=B.at[K(p.x+a,p.y+b)];if(j==null)return null;if(j!==i)o.push(j);return o})}
function starList(B){const o=[];for(const p of B.pos){if(B.m==="waben"&&p.t===2)continue;if(p.t===2&&p.core.length<4)continue;
    for(const ax of B.m==="achse"?(p.t===1?[0,1]:[0,1,2,3]):[null]){const orb=orbits(B,p,ax);if(p.core.every(i=>orb[i]&&orb[i].every(j=>p.core.includes(j))))o.push({x:p.x,y:p.y,t:p.t,core:p.core,ax,orb})}}return o}
// lvl 1: reach and single candidates, 2: also narrow passages, 3: also "that would break something at once"
function solve(p,lvl,skip){const{B,S}=p,n=B.C.length,k=S.length,stat={l2:0,l3:0};const size=skip?null:p.cnt,col=skip?null:p.col,pl=skip?null:p.pl,ln=skip?null:p.link,wl=skip?null:p.wall;
  const mk=()=>({c:S.map(s=>Uint8Array.from(s.orb,o=>o?1:0)),n:new Uint8Array(n).fill(0),own:new Int16Array(n).fill(-1),bad:false,ch:false});
  const elim=(Z,s,v)=>{const c=Z.c[s];if(!c[v])return;for(const u of S[s].orb[v]){if(c[u]){c[u]=0;Z.ch=true;if(--Z.n[u]===0||Z.own[u]===s)Z.bad=true;}}};
  const set=(Z,s,v)=>{if(!Z.c[s][v]){Z.bad=true;return}for(const u of S[s].orb[v])if(Z.own[u]!==s){if(Z.own[u]>=0){Z.bad=true;return}Z.own[u]=s;Z.ch=true;for(let t=0;t<k;t++)if(t!==s)elim(Z,t,u)}};
  const reach=(Z,s,ban)=>{const R=new Uint8Array(n),q=[...S[s].core];for(const v of q)R[v]=1;for(let i=0;i<q.length;i++)for(const u of B.nb[q[i]])if(!R[u]&&Z.c[s][u]&&!(ban&&ban.includes(u))){R[u]=1;q.push(u)}R.q=q;return R};
  const prop=(Z,l)=>{do{Z.ch=false;
      for(let s=0;s<k&&!Z.bad;s++){const R=reach(Z,s);let own=0;for(let v=0;v<n;v++){if(Z.c[s][v]&&!R[v])elim(Z,s,v);if(Z.own[v]===s)own++}
        if(size&&size[s]){if(own>size[s]||R.q.length<size[s])Z.bad=true;else if(own===size[s]){for(let v=0;v<n;v++)if(Z.c[s][v]&&Z.own[v]!==s)elim(Z,s,v)}else if(R.q.length===size[s])for(const v of R.q)set(Z,s,v);
          if(!Z.bad)for(const v of R.q)if(Z.c[s][v]&&Z.own[v]!==s&&own+S[s].orb[v].length>size[s])elim(Z,s,v)}
        if(pl){const c=pl.filter(v=>Z.c[s][v]);if(!c.length)Z.bad=true;else if(c.length===1)set(Z,s,c[0]);const o=c.find(v=>Z.own[v]===s);if(o!=null)for(const v of c)if(v!==o)elim(Z,s,v);for(const v of c)if(S[s].orb[v].filter(u=>pl.includes(u)).length>1)elim(Z,s,v)}}
      for(let v=0;v<n&&!Z.bad;v++){if(Z.own[v]<0&&Z.n[v]===1){for(let s=0;s<k;s++)if(Z.c[s][v]){set(Z,s,v);break}}
        if(col&&Z.own[v]>=0)for(const u of B.nb[v])for(let t=0;t<k;t++)if(t!==Z.own[v]&&col[t]===col[Z.own[v]])elim(Z,t,u)}
      if(ln)for(const[a,b]of ln)for(let s=0;s<k;s++)if(Z.c[s][a]!==Z.c[s][b])elim(Z,s,Z.c[s][a]?a:b);
      if(wl)for(const[a,b]of wl){if(Z.own[a]>=0)elim(Z,Z.own[a],b);if(Z.own[b]>=0)elim(Z,Z.own[b],a)}
      if(!Z.ch&&!Z.bad&&l>1)for(let s=0;s<k&&!Z.ch;s++){const own=[];for(let v=0;v<n;v++)if(Z.own[v]===s)own.push(v);const F=new Set(S[s].core),q=[...S[s].core];for(let i=0;i<q.length;i++)for(const u of B.nb[q[i]])if(Z.own[u]===s&&!F.has(u)){F.add(u);q.push(u)}
        if(F.size===own.length)continue;for(let v=0;v<n;v++)if(Z.c[s][v]&&Z.own[v]<0){const R=reach(Z,s,S[s].orb[v]);if(own.some(u=>!R[u])){set(Z,s,v);stat.l2++;break}}}
    }while(Z.ch&&!Z.bad);return!Z.bad};
  const Z=mk();for(let v=0;v<n;v++)for(let s=0;s<k;s++)Z.n[v]+=Z.c[s][v];
  S.forEach((s,i)=>s.core.forEach(v=>set(Z,i,v)));const order=[];
  const cl=Z=>({c:Z.c.map(a=>a.slice()),n:Z.n.slice(),own:Z.own.slice(),bad:false,ch:false});
  while(prop(Z,Math.min(lvl,2))&&lvl>2){let hit=false;for(let v=0;v<n&&!hit;v++)if(Z.own[v]<0)for(let s=0;s<k;s++)if(Z.c[s][v]){const Y=cl(Z);set(Y,s,v);if(Y.bad||!prop(Y,1)){elim(Z,s,v);stat.l3++;hit=true;break}}if(!hit)break}
  return{own:Z.own,bad:Z.bad,open:Z.own.reduce((a,o)=>a+(o<0),0),stat}}
// Fills all free cells of g with galaxies
function fill(B,L,g,S,R,T,min){let f;while((f=[...g.keys()].filter(v=>g[v]<0)).length){let best=null;const v=f[R()*f.length|0],Q=L.by[v].filter(q=>q.core.every(u=>g[u]<0));
    for(let t=0;t<6;t++){let q=Q[R()*Q.length|0];if(t<5&&q.t===0&&R()<.45)q=Q[R()*Q.length|0];const A=new Set(q.core),want=T[0]+R()*(T[1]-T[0]);
      while(A.size<want){const F=[];for(const a of A)for(const u of B.nb[a])if(!A.has(u)&&g[u]<0&&q.orb[u]&&q.orb[u].every(w=>g[w]<0))F.push(u);if(!F.length)break;
        let u=F[R()*F.length|0];const touch=x=>B.nb[x].filter(y=>A.has(y)).length;for(let z=0;z<2;z++){const x=F[R()*F.length|0];if(touch(x)<touch(u))u=x}for(const w of q.orb[u])A.add(w)}
      const sc=Math.min(A.size,want)-(A.size<min?20:0)+R()*2;if(!best||sc>best.sc)best={sc,q,A}}
    const i=S.findIndex(s=>!s),k=i<0?S.length:i;S[k]=best.q;for(const a of best.A)g[a]=k}}
// The puzzle as plain data, so that it can be saved: stars [x, y, axis or null], sol: star of every cell
const pack=(p,size,holes)=>{const o={mode:p.mode,size,stars:p.S.map(q=>[q.x,q.y,q.ax]),sol:[...p.sol]};if(holes.length)o.holes=holes;for(const k of["cnt","col","pl","link","wall"])if(p[k])o[k]=p[k];return o};
// Board and stars of a puzzle: P centres of the cells, C cells, nb neighbours, S stars with core (cells they touch) and orb (cell and its counterpart)
function view(p){const B=board(p.mode,p.size[0],p.size[1],p.holes),S=p.stars.map(([x,y,ax])=>{const q={x,y,ax};q.orb=orbits(B,q,ax);const t=B.pos.find(z=>Math.abs(z.x-x)+Math.abs(z.y-y)<.01);q.core=t.core;return q});
  return{B,S,n:B.C.length,C:B.C,nb:B.nb,P:B.C.map(c=>[c.x,c.y]),W:B.w,H:B.h,hex:B.hex}}
const RULE={groesse:1,planet:1,paar:1,farbe:1,gurt:1},GOAL={leicht:3,mittel:9,schwer:99};
// Winding galaxies are more fun than plain bars and boxes
const shape=p=>p.cells.reduce((a,c)=>{const b=c.reduce((n,v)=>n+p.B.nb[v].filter(u=>!c.includes(u)).length,0),x=c.map(v=>p.B.C[v].x),y=c.map(v=>p.B.C[v].y),box=(Math.max(...x)-Math.min(...x)+1)*(Math.max(...y)-Math.min(...y)+1);return a+(c.length<3?-.8:!p.B.hex&&Math.round(box)===c.length?-.1:c.length>4?1.4:.9)},0)/p.cells.length*2.5;
const LV={leicht:1,mittel:2,schwer:3},cache={};
function gen(mode,[W,H],lv,seed){const R=rng(seed*7919+W*131+H),lvl=W*H>60?Math.min(2,LV[lv]):LV[lv],T=lv==="leicht"?[4,9]:lv==="mittel"?[5,12]:[6,15],n0=W*H,min=2;
  for(let round=0;round<60;round++){const holes=[];if(mode==="loch"){const k=Math.round(n0*.08);while(holes.length<k){const h=R()*n0|0;if(!holes.includes(h))holes.push(h)}}
    const B=board(mode,W,H,holes);if(mode==="loch"){const s=new Set([0]),q=[0];for(let i=0;i<q.length;i++)for(const u of B.nb[q[i]])if(!s.has(u)){s.add(u);q.push(u)}if(s.size<B.C.length)continue}
    const ck=mode+W+"x"+H+holes,L=cache[ck]||(()=>{const a=starList(B);a.by=B.C.map((_,v)=>a.filter(q=>q.core.includes(v)));return holes.length?a:cache[ck]=a})();
    let cur=null;const N=B.C.length,maxOne=mode==="planet"?0:Math.max(1,N/22|0);
    const mkp=(g,S)=>{const p={mode,B,S,sol:g,lv};const cells=S.map((_,s)=>[...g.keys()].filter(v=>g[v]===s));p.cells=cells;
      if(mode==="groesse")p.cnt=S.map((s,i)=>g.extra[i%g.extra.length]<.6?cells[i].length:0);
      if(mode==="planet")p.pl=cells.map((c,i)=>{const f=c.filter(v=>S[i].orb[v].length>1||c.length===1);return f[g.extra[i%g.extra.length]*f.length|0]});
      if(mode==="paar"){p.link=[];const u=new Set();for(let i=0;i<cells.length;i++){if(g.extra[i%97]>.75)continue;const f=[];for(const a of cells[i])for(const b of B.nb[a])if(a<b&&g[b]===i&&!(S[i].core.includes(a)||S[i].core.includes(b))&&!u.has(a)&&!u.has(b))f.push([a,b]);if(f.length){const e=f[g.extra[(i+40)%97]*f.length|0];p.link.push(e);u.add(e[0]);u.add(e[1])}}}
      if(mode==="gurt"){p.wall=[];const f=[];for(let a=0;a<g.length;a++)for(const b of B.nb[a])if(a<b&&g[a]!==g[b]&&!(S[g[a]].core.includes(a)&&S[g[b]].core.includes(b)))f.push([a,b]);f.forEach((e,i)=>g.extra[(i*7+e[0])%97]<.16&&p.wall.push(e))}
      if(mode==="farbe"){const ad=S.map(()=>new Set());g.forEach((s,v)=>B.nb[v].forEach(u=>g[u]!==s&&ad[s].add(g[u])));const c=[];let ok=0;const go=i=>{if(i===S.length)return true;if(++ok>4000)return false;const o=Math.floor(g.extra[i%97]*3);for(let t=0;t<4;t++){const x=t<3?(o+t)%3:3;if(![...ad[i]].some(j=>c[j]===x)){c[i]=x;if(go(i+1))return true;c[i]=undefined}}return false};if(!go(0))return null;p.col=c}
      return p};
    let it0=1e9;for(let it=0;it<(it0<1e9?1e9:N>80?500:200)&&it-it0<(N>120?250:N>80?400:600);it++){let g,S;if(!cur){g=new Int16Array(N).fill(-1);S=[]}else{g=cur.g.slice();S=cur.S.slice();const open=[...g.keys()].filter(v=>cur.r.own[v]<0),kill=new Set();const one=cur.p.cells.findIndex(c=>c.length<min);
          const v=open.length?open[R()*open.length|0]:cur.ones>maxOne?cur.p.cells.filter(c=>c.length<min)[0][0]:R()*N|0;kill.add(g[v]);for(const u of B.nb[v])if(R()<.7)kill.add(g[u]);
          for(let x=0;x<N;x++)if(kill.has(g[x]))g[x]=-1;for(const s of kill)S[s]=null}
      const ex=cur&&cur.g.extra;g.extra=ex&&R()<.7?ex:Array.from({length:97},R);fill(B,L,g,S,R,T,min);
      const m=new Map();S.forEach((s,i)=>s&&m.set(i,m.size));const S2=S.filter(Boolean);for(let x=0;x<N;x++)g[x]=m.get(g[x]);
      const p=mkp(g,S2);if(!p)continue;const ones=p.cells.filter(c=>c.length<min).length;if(cur&&!cur.sc&&ones>maxOne)continue;const r=solve(p,lvl);if(r.bad)throw Error("unsound "+mode);
      const sc=r.open+Math.max(0,ones-maxOne)*3;if(cur&&(sc>cur.sc))continue;let q=-99;
      if(!sc){p.rate=rate(p);q=p.rate.score+(r.stat.l2+r.stat.l3)*.7;p.free=1-S2.reduce((a,x)=>a+x.core.length,0)/N;q+=shape(p)+(p.free-.4)*25;if(RULE[mode]){p.need=solve(p,lvl,1).open/N;q+=p.need*8-(p.need<.1?9:0)}if(!cur||cur.sc)it0=it;else if(q<cur.q)continue}
      cur={g,S:S2,p,r,ones,sc,q};if(!sc){p.stat=r.stat;p.q=q;if(q>=GOAL[lv])break}}
    if(cur&&!cur.sc&&!(cur.p.need<.1))return pack(cur.p,[W,H],holes)
  }return null}
// ---- For the player. st: star of every cell, -1 free. A galaxy always hangs together and is always symmetric ----
const start=g=>{const st=Array(g.n).fill(-1);g.S.forEach((q,i)=>q.core.forEach(v=>st[v]=i));return st};
// Can cell v (and its counterpart) join star i? 1 yes, 0 not next to the galaxy, -1 no room opposite, -2 taken
function can(g,st,i,v){if(st[v]>=0)return-2;const o=g.S[i].orb[v];if(!o||o.some(u=>st[u]>=0))return-1;return g.nb[v].some(u=>st[u]===i)?1:0}
// Takes v and its counterpart away, and whatever is then cut off from the star
function cut(g,st,v){const i=st[v],q=g.S[i];if(i<0||q.core.includes(v))return false;for(const u of q.orb[v])st[u]=-1;const F=new Set(q.core),L=[...q.core];for(let k=0;k<L.length;k++)for(const u of g.nb[L[k]])if(st[u]===i&&!F.has(u)){F.add(u);L.push(u)}
  st.forEach((x,u)=>{if(x===i&&!F.has(u))st[u]=-1});return true}
// Free cells that star i can still reach
function reachOf(g,st,i){const q=g.S[i],F=new Set(q.core),L=[...q.core];for(let k=0;k<L.length;k++)for(const u of g.nb[L[k]])if(!F.has(u)&&(st[u]===i||st[u]<0)&&q.orb[u]&&q.orb[u].every(w=>st[w]<0||st[w]===i)){F.add(u);L.push(u)}return L.filter(v=>st[v]<0)}
// Free cells that only one star can reach: [cell, star]
function sure(g,st){const c=Array.from({length:g.n},()=>[]);g.S.forEach((_,i)=>reachOf(g,st,i).forEach(v=>c[v].push(i)));return c.flatMap((a,v)=>a.length===1?[[v,a[0]]]:[])}
// Galaxies and connections that break the rule of the variant
function broken(p,g,st){const bad=new Set(),link=new Set();
  if(p.cnt)p.cnt.forEach((n,i)=>{if(n&&st.filter(x=>x===i).length>n)bad.add(i)});
  if(p.pl){const c={};for(const v of p.pl)if(st[v]>=0&&(c[st[v]]=(c[st[v]]||0)+1)>1)bad.add(st[v])}
  if(p.col)st.forEach((i,v)=>{if(i>=0)for(const u of g.nb[v])if(st[u]>=0&&st[u]!==i&&p.col[st[u]]===p.col[i])bad.add(i)});
  if(p.wall)for(const[a,b]of p.wall)if(st[a]>=0&&st[a]===st[b])bad.add(st[a]);
  if(p.link)p.link.forEach(([a,b],k)=>{if(st[a]>=0&&st[b]>=0&&st[a]!==st[b])link.add(k)});return{bad,link}}
// Hard means: few cells are clear at the start and one thing follows from another in a long chain
function rate(p){const{B,S}=p,n=B.C.length,own=new Int16Array(n).fill(-1);let left=n;S.forEach((s,i)=>s.core.forEach(v=>{own[v]=i;left--}));const all=left||1;if(left<n*.3)return{first:1,waves:0,cand:0,rest:0,score:-9};let first=0,w=0,c0=0;
  for(;w<60;w++){const c=Array.from({length:n},()=>[]);S.forEach((s,i)=>{const F=new Set(s.core),q=[...s.core];for(let k=0;k<q.length;k++)for(const u of B.nb[q[k]])if(!F.has(u)&&s.orb[u]&&s.orb[u].every(x=>own[x]<0||own[x]===i)){F.add(u);q.push(u)}for(const v of q)c[v].push(i)});
    const set=[];for(let v=0;v<n;v++)if(own[v]<0){if(!w)c0+=c[v].length;if(c[v].length===1)set.push([v,c[v][0]])}if(!set.length)break;for(const[v,i]of set)for(const u of S[i].orb[v])if(own[u]<0){own[u]=i;left--}if(!w)first=1-left/all}
  return{first,waves:w,cand:c0/all,rest:left/all,score:c0/all*2+w*.8-first*6+left/all*3}}
// Independent count of solutions by plain search (small boards)
function count(p,lim=2){const{B,S}=p,n=B.C.length,g=new Int16Array(n).fill(-1);S.forEach((s,i)=>s.core.forEach(v=>g[v]=i));let c=0,steps=0;
  const ok=g=>{for(let s=0;s<S.length;s++){const q=[...S[s].core],F=new Set(q);for(let i=0;i<q.length;i++)for(const u of B.nb[q[i]])if(!F.has(u)&&(g[u]===s||g[u]<0)){F.add(u);q.push(u)}let k=0;for(let v=0;v<n;v++)if(g[v]===s){k++;if(!F.has(v))return false}
      if(p.cnt&&p.cnt[s]&&k>p.cnt[s])return false;if(p.pl&&p.pl.filter(v=>g[v]===s).length>1)return false}
    if(p.col)for(let v=0;v<n;v++)if(g[v]>=0)for(const u of B.nb[v])if(g[u]>=0&&g[u]!==g[v]&&p.col[g[u]]===p.col[g[v]])return false;
    if(p.link)for(const[a,b]of p.link)if(g[a]>=0&&g[b]>=0&&g[a]!==g[b])return false;if(p.wall)for(const[a,b]of p.wall)if(g[a]>=0&&g[a]===g[b])return false;return true};
  const go=()=>{if(c>=lim||++steps>3e5)return;let v=-1,bo=null;for(let x=0;x<n;x++)if(g[x]<0){const o=[];for(let s=0;s<S.length;s++){const b=S[s].orb[x];if(b&&b.every(u=>g[u]<0))o.push(s)}if(!bo||o.length<bo.length){v=x;bo=o}}
    if(v<0){if((!p.cnt||p.cnt.every((z,s)=>!z||z===g.reduce((a,x)=>a+(x===s),0)))&&(!p.pl||S.every((_,s)=>p.pl.filter(v=>g[v]===s).length===1)))c++;return}
    for(const s of bo){for(const u of S[s].orb[v])g[u]=s;if(ok(g))go();for(const u of S[s].orb[v])g[u]=-1}};if(ok(g))go();return steps>3e5?-1:c}
return{gen,view,solve,count,start,can,cut,reachOf,sure,broken}},TN=TNF();
if(typeof module!=="undefined")module.exports=TN;
