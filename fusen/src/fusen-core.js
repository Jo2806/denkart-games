// Auftrieb: generator and solver, runs in a worker, so no texts here and nothing from the page.
// One number per cell and kind: index c = balloon in cell c, c+N = stone. In the solver: -1 open, 0 no, 1 yes
const FUF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=(a,R)=>a[R()*a.length|0],shuf=(a,R)=>{for(let i=a.length;i>1;){const j=R()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// kind: 0 cell, 1 beam, 2 net (stones fall through). room: per cell number or -1. X.flip: columns with reversed forces
function mk(m,n,kind,room,X={}){const N=n*n,p={m,n,kind,room,X,N},wind=m==="wind",fl=X.flip||[];
 const go=(c,dx,dy,thru)=>{let x=c%n+dx,y=(c/n|0)+dy;for(;;){if(x<0||y<0||x>=n||y>=n)return-1;const q=y*n+x;if(!kind[q])return q;if(!(thru&&kind[q]===2))return-1;x+=dx;y+=dy}};
 p.bu=[];p.sd=[];for(let c=0;c<N;c++){if(kind[c]){p.bu.push(-1);p.sd.push(-1);continue}const f=fl.includes(c%n)?-1:1;p.bu.push(wind?go(c,1,0):go(c,0,-f));p.sd.push(go(c,0,f,1))}
 // v index: c = balloon, c+N = stone. imp: v true -> list true ; not: pairs that exclude each other
 p.imp=Array.from({length:2*N},()=>[]);p.rev=Array.from({length:2*N},()=>[]);p.ex=Array.from({length:2*N},()=>[]);
 const im=(a,b)=>{p.imp[a].push(b);p.rev[b].push(a)};
 for(let c=0;c<N;c++){if(kind[c])continue;if(p.bu[c]>=0)im(c,p.bu[c]);if(p.sd[c]>=0)im(c+N,p.sd[c]+N);p.ex[c].push(c+N);p.ex[c+N].push(c);
  if(m==="abstand"){const x=c%n,y=c/n|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,w=y+b;if(u>=0&&w>=0&&u<n&&w<n&&!kind[w*n+u]){p.ex[c].push(w*n+u+N);p.ex[c+N].push(w*n+u)}}}}
 return setR(p,room)}
function setR(p,room){const{m,N}=p;p.room=room;const k=Math.max(...room)+1;p.k=k;p.R=[];const per=m==="doppelt"?2:1;for(let r=0;r<k;r++){const cs=[];room.forEach((q,i)=>q===r&&cs.push(i));if(m==="oder")p.R.push({c:[...cs,...cs.map(i=>i+N)],s:1,t:"r"});else p.R.push({c:cs,s:per,t:"r"},{c:cs.map(i=>i+N),s:per,t:"r"})}return p}
function lines(p,sol){const{n,N,m}=p,L=[];for(let y=0;y<n;y++){const a=[],b=[];for(let i=0;i<n;i++){const c=y*n+i,d=m==="wind"?i*n+y:c;if(!p.kind[d])a.push(d);if(!p.kind[c])b.push(c+N)}const S=q=>q.reduce((s,i)=>s+sol[i],0);if(m==="summe")L.push({c:[...a,...b],s:S(a)+S(b),t:"n",y,w:2});else L.push({c:a,s:S(a),t:"n",y,w:0},{c:b,s:S(b),t:"n",y,w:1})}p.L=L;p.sol=sol;return p}
function start(p){const v=new Int8Array(2*p.N).fill(-1);for(let c=0;c<p.N;c++)if(p.kind[c])v[c]=v[c+p.N]=0;return v}
function set(p,v,i,x,Q){if(v[i]===x)return true;if(v[i]>=0)return false;v[i]=x;Q.push(i);return true}
function flush(p,v,Q){while(Q.length){const i=Q.pop();if(v[i]===1){for(const j of p.imp[i])if(!set(p,v,j,1,Q))return false;for(const j of p.ex[i])if(!set(p,v,j,0,Q))return false}else for(const j of p.rev[i])if(!set(p,v,j,0,Q))return false}return true}
// two of one room above each other: the lower balloon needs the upper one, so it is impossible
function first(p,v,L){const Q=[];for(const l of L)if(l.t==="r"){const S=new Set(l.c);for(const i of l.c){let k=1,j=i;const next=q=>p.imp[q][0];while((j=next(j))!=null)if(S.has(j))k++;if(k>l.s&&!set(p,v,i,0,Q))return false}}return flush(p,v,Q)}
// ops counts the work, so a search can end after the same amount of it on every device
let ops=0;
function prop(p,v,L,mx=1e9){ops++;let cn=0;for(let ch=1;ch;){ch=0;for(const l of L){let a=0,o=0;for(const i of l.c){if(v[i]===1)a++;else if(v[i]<0)o++}if(a>l.s||a+o<l.s)return false;if(!o)continue;const x=a===l.s?0:a+o===l.s?1:-1;if(x<0)continue;const Q=[];for(const i of l.c)if(v[i]<0&&!set(p,v,i,x,Q))return false;if(!flush(p,v,Q))return false;ch=1;if(++cn>=mx){for(const l of L){let a=0,o=0;for(const i of l.c){if(v[i]===1)a++;else if(v[i]<0)o++}if(a>l.s||a+o<l.s)return false}return true}}}return true}
const open=v=>{for(let i=0;i<v.length;i++)if(v[i]<0)return i;return-1};
function count(p,L,lim,v,R,out,bud){bud=bud||{n:4000};if(!v){v=start(p);if(!first(p,v,L))return 0}if(!prop(p,v,L)||--bud.n<0)return 0;let b=null,bo=99;for(const l of L){let o=0;for(const i of l.c)if(v[i]<0)o++;if(o&&o<bo){bo=o;b=l}}if(!b){if(open(v)>=0){const i=open(v);let r=0;for(const x of[1,0]){const w=v.slice(),Q=[];if(set(p,w,i,x,Q)&&flush(p,w,Q))r+=count(p,L,lim-r,w,R,out,bud);if(r>=lim)break}return r}if(out)out.push(v.slice());return 1}
 const o=b.c.filter(i=>v[i]<0),i=R?pick(o,R):o[0];let r=0;for(const x of R?shuf([1,0],R):[1,0]){const w=v.slice(),Q=[];if(set(p,w,i,x,Q)&&flush(p,w,Q))r+=count(p,L,lim-r,w,R,out,bud);if(r>=lim)break}return r}
// Way of thinking: 1 = one row or one room alone; 2 = try one cell and look only at what follows directly; 3 = follow it to the end
function solve(p,trace,max=3,rest){const L=[...p.R,...p.L.filter(l=>!l.hid)],v=start(p),h=[0,0,0,0];if(!first(p,v,L))return null;if(trace)trace.push([v.slice(),0]);
 const one=()=>{for(const l of L){let a=0,o=0;for(const i of l.c){if(v[i]===1)a++;else if(v[i]<0)o++}if(!o)continue;const x=a===l.s?0:a+o===l.s?1:-1;if(x<0)continue;const Q=[];for(const i of l.c)if(v[i]<0)set(p,v,i,x,Q);flush(p,v,Q);return true}return false};
 const bad=(w)=>{for(const l of L){let a=0,o=0;for(const i of l.c){if(w[i]===1)a++;else if(w[i]<0)o++}if(a>l.s||a+o<l.s)return true}return false};
 for(;;){if(one()){h[1]++;if(trace)trace.push([v.slice(),1]);continue}if(open(v)<0)break;let hit=0;for(let lv=2;lv<=max&&!hit;lv++)for(let i=0;i<v.length&&!hit;i++)if(v[i]<0)for(const x of[1,0]){const w=v.slice(),Q=[];let b=!(set(p,w,i,x,Q)&&flush(p,w,Q))||!prop(p,w,L,lv===2?2:1e9);if(b){const Q2=[];set(p,v,i,1-x,Q2);flush(p,v,Q2);h[lv]++;hit=1;if(trace)trace.push([v.slice(),lv,i,x]);break}}p.last=v;if(!hit)return rest?v.reduce((a,x)=>a+(x<0),0):null}
 if(rest)return 0;
 return{v,h}}
// What rows and rooms alone leave open: number of places, null if they contradict each other
function left(p){const L=[...p.R,...p.L],v=start(p);if(!first(p,v,L)||!prop(p,v,L))return null;p.last=v;let a=0;for(const x of v)a+=x<0;return a}
const nb=(c,n)=>{const x=c%n,r=[];if(x)r.push(c-1);if(x<n-1)r.push(c+1);if(c>=n)r.push(c-n);if(c<n*n-n)r.push(c+n);return r};
const conn=(room,r,n)=>{const a=[];room.forEach((q,i)=>q===r&&a.push(i));if(!a.length)return false;const S=new Set([a[0]]),Q=[a[0]];while(Q.length)for(const q of nb(Q.pop(),n))if(room[q]===r&&!S.has(q)){S.add(q);Q.push(q)}return S.size===a.length};
// random places that hold: every balloon has its support, every stone too. tot of each kind (oder: together)
function heights(p,tot,or,R){const{N}=p,v=Array(2*N).fill(0);let b=0,s=0;const tb=or?Math.round(tot*(.4+R()*.2)):tot,ts=or?tot-tb:tot;for(let g=0;g<4000&&(b<tb||s<ts);g++){const kd=b<tb&&(s>=ts||R()<.5)?0:1,c=R()*N|0,i=c+kd*N;if(p.kind[c]||v[c]||v[c+N])continue;const u=p.imp[i][0];if(u!=null&&(!v[u]||R()<.45))continue;if(p.ex[i].some(j=>v[j]))continue;v[i]=1;kd?s++:b++}return b<tb||s<ts?null:v}
// Rooms: every balloon and every stone grows an area of its own, then each balloon area joins a stone area beside it (matching)
function grow(sol,free,n,R){const N=n*n,room=free.map(f=>f?-1:-2),sz=[];let k=0,left=0;for(let i=0;i<N;i++){if(!free[i])continue;if(sol[i]||sol[i+N]){room[i]=k++;sz.push(1+R()*2.5)}else left++}
 // every area first takes one free cell beside it, those with the least choice first, so no room is a single cell
 {const fr=i=>nb(i,n).filter(q=>room[q]===-1),S=[];room.forEach((r,i)=>r>=0&&S.push(i));while(S.length){let b=0,bv=9;S.forEach((i,j)=>{const f=fr(i).length;if(f<bv){bv=f;b=j}});const i=S.splice(b,1)[0],F=fr(i);if(F.length){room[pick(F,R)]=room[i];sz[room[i]]++;left--}}}
 while(left){const z=[];for(let c=0;c<N;c++)if(room[c]===-1&&nb(c,n).some(q=>room[q]>=0))z.push(c);if(!z.length)return null;let b=null,bv=1e9;for(let t=0;t<4;t++){const c=pick(z,R),q=pick(nb(c,n).filter(q=>room[q]>=0),R);if(sz[room[q]]<bv){bv=sz[room[q]];b=[c,room[q]]}}room[b[0]]=b[1];sz[b[1]]++;left--}return room}
// partners for as many A as possible; to: B -> A
function match(room,A,B,n,R){const adj=new Map(A.map(a=>[a,new Set()])),bs=new Set(B);room.forEach((r,i)=>{if(adj.has(r))for(const q of nb(i,n))if(bs.has(room[q])&&room[q]!==r)adj.get(r).add(room[q])});const to=new Map(),tr=(a,seen)=>{for(const b of shuf([...adj.get(a)],R)){if(seen.has(b))continue;seen.add(b);if(!to.has(b)||tr(to.get(b),seen)){to.set(b,a);return true}}return false};const no=[];for(const a of shuf(A.slice(),R))if(!tr(a,new Set()))no.push(a);return{to,no}}
// what finds no partner is taken away again (always the last one of its chain), sol is changed
function rooms(p,sol,free,per,or,n,R,mx){const N=n*n;const drop=i=>{for(let j;(j=p.rev[i].find(j=>sol[j]))!=null;)i=j;sol[i]=0};
 for(let g=0;g<40;g++){let r=grow(sol,free,n,R);if(!r)return null;const A=[],B=[],at=new Map();for(let i=0;i<N;i++){if(sol[i]){A.push(r[i]);at.set(r[i],i)}if(sol[i+N]){B.push(r[i]);at.set(r[i],i+N)}}if(!or){const{to,no}=match(r,A,B,n,R),nb2=B.filter(b=>!to.has(b));if(no.length||nb2.length){if(g%3===2){if(no.length)drop(at.get(pick(no,R)));if(nb2.length)drop(at.get(pick(nb2,R)))}continue}r=r.map(x=>to.has(x)?to.get(x):x);if(per===2){const done=new Map();if(A.length%2)continue;/* pairs of rooms */const nbR=a=>{const S=new Set();r.forEach((x,i)=>x===a&&nb(i,n).forEach(q=>r[q]>=0&&r[q]!==a&&S.add(r[q])));return[...S]};const G=new Map(A.map(a=>[a,nbR(a)]));let L=new Set(A),ok=1;while(L.size){const a=[...L].sort((x,y)=>G.get(x).filter(q=>L.has(q)).length-G.get(y).filter(q=>L.has(q)).length)[0],f=G.get(a).filter(q=>L.has(q));if(!f.length){ok=0;break}const b=pick(f,R);done.set(b,a);L.delete(a);L.delete(b)}if(!ok)continue;r=r.map(x=>done.has(x)?done.get(x):x)}}
  const ids=[...new Set(r.filter(x=>x>=0))],sz=ids.map(x=>r.filter(y=>y===x).length);if(Math.min(...sz)<2||Math.max(...sz)>mx){if(or&&Math.min(...sz)<2)drop(at.get(ids[sz.indexOf(1)]));continue}return r.map(x=>x<0?-1:ids.indexOf(x))}return null}
const CF={6:{b:4,r:6},8:{b:9,r:10},10:{b:15,r:16},12:{b:22,r:23}};
function attempt(m,n,R,o={}){const N=n*n,cf={...CF[n],...o};let k=cf.r;if(n===12&&!o.r)k={oder:15,doppelt:16}[m]||k;if(m==="oder")k=Math.round(k*1.6);if(m==="doppelt")k=Math.round(k*.62);const kind=Array(N).fill(0);for(let i=0,g=0;i<cf.b&&g<999;g++){const c=R()*N|0,y=c/n|0;if(kind[c]||(m!=="wind"&&(y===0||y===n-1)&&R()<.85))continue;kind[c]=m==="netz"&&i%2?2:1;i++}
 // free cells must hang together
 const fr=kind.map(x=>x?-1:0);if(!conn(fr,0,n))return null;const X={};if(m==="welt")X.flip=shuf([...Array(n).keys()],R).slice(0,n>>1).sort((a,b)=>a-b);
 const X0=mk(m,n,kind,kind.map(x=>x?-1:0),X),per=m==="doppelt"?2:1;let sol=heights(X0,k*(m==="oder"?1:per),m==="oder",R);if(!sol)return null;
 let room=rooms(X0,sol,kind.map(x=>!x),per,m==="oder",n,R,N/k*2.6);if(!room)return null;k=Math.max(...room)+1;if(k<(o.kmin||{6:5,8:8,10:11,12:14}[n]*(m==="doppelt"?.5:m==="oder"?n>10?1.07:1.4:1)))return null;let p=mk(m,n,kind,room,X);lines(p,sol);
 // climb: move border cells between rooms until logic alone leads to the end
 const lim=o.lim||N/k*2.6;const cost=()=>left(p);let e0=cost();if(e0==null)return null;const fin=()=>e0===0;const own2=q=>{const a=[];q.forEach((x,i)=>x&&a.push(i));return a};let own=own2(p.sol),ok=fin();
 const sup=(q,i)=>{const u=p.imp[i][0];return u==null||q[u]},top=(q,i)=>!p.rev[i].some(j=>q[j]);
 const move=()=>{let r2=room,s2=p.sol;
  if(R()<.72){const c=R()*N|0,a=room[c];if(a<0||s2[c]||s2[c+N])return null;const v=p.last;if(e0>0&&v&&v[c]>=0&&v[c+N]>=0&&R()<.6)return null;const b=room[pick(nb(c,n),R)];if(b<0||b===a)return null;let za=0,zb=0;for(const r of room){za+=r===a;zb+=r===b}if(za<3||zb+1>lim)return null;r2=room.slice();r2[c]=b;if(!conn(r2,a,n))return null}
  else{/* a balloon or stone goes to another place in its room */const i=pick(own,R);if(!top(s2,i))return null;const S=i<N?0:N,r=room[i-S],to=[];s2=s2.slice();s2[i]=0;for(let c=0;c<N;c++)if(room[c]===r&&c+S!==i&&!s2[c]&&!s2[c+N]&&sup(s2,c+S)&&!p.ex[c+S].some(j=>s2[j]))to.push(c+S);if(!to.length)return null;s2[pick(to,R)]=1}
  return[r2,s2]};
 for(let g=0,f=0;f<(o.g||N*(n>8?9:4))&&g<N*200&&!ok;g++){const M=move();if(!M)continue;const[r2,s2]=M;f++;const s0=p.sol;setR(p,r2);if(s2!==s0)lines(p,s2);const e=cost();if(e!=null&&(e<=e0||R()<Math.exp((e0-e)/1.2)*.5)){room=r2;e0=e;own=own2(s2);ok=fin()}else{setR(p,room);if(s2!==s0)lines(p,s0)}}
 if(!ok)return null;
 // harder: keep moving as long as the puzzle stays solvable by logic and needs more thinking ahead
 const LV=o.lv||1;if(LV>1){const val=()=>{const e=solve(p,null,LV);return e?e.h[2]+(LV>2?4*e.h[3]:0)+e.h[1]*.02:-1},goal=o.goal||(LV>2?.16:.07)*N;let e=val();for(let g=0,f=0;f<(o.w||N*8)&&g<N*400&&e<goal;g++){const M=move();if(!M)continue;f++;const s0=p.sol;setR(p,M[0]);if(M[1]!==s0)lines(p,M[1]);const x=val();if(x>=e||x>=0&&R()<.03){e=x;room=M[0];own=own2(p.sol)}else{setR(p,room);if(p.sol!==s0)lines(p,s0)}}const x=solve(p,null,LV);if(!x||!x.h[2]&&!x.h[3])return null}
 if(m==="verdeckt"){let h=0;for(const l of shuf(p.L.slice(),R)){if(h>=n)break;l.hid=1;if(solve(p,null,LV))h++;else l.hid=0}if(h<n/2-1)return null}
 const e=solve(p);if(!e)return null;p.h=e.h;p.sz=N/k;p.lv=e.h[3]?3:e.h[2]?2:1;p.score=e.h[2]+4*e.h[3];return p}
// What the player enters in a cell: null open, 0 empty (cross), 1 balloon, 2 stone
const cell=(p,c)=>p.sol[c]?1:p.sol[c+p.N]?2:0,pack=p=>({mode:p.m,n:p.n,g:p.room,d:p.kind,X:p.X,z:p.kind.map((_,c)=>cell(p,c)),h:p.L.flatMap((l,i)=>l.hid?[i]:[]),k:p.h});
function build(q){const p=mk(q.mode,q.n,q.d,q.g,q.X||{});p.mode=q.mode;lines(p,[...q.z.map(x=>+(x===1)),...q.z.map(x=>+(x===2))]);(q.h||[]).forEach(i=>p.L[i].hid=1);p.val=q.z.slice();p.day=q.day;p.raw=q;return p}
// Same seed, same puzzle: the search is limited by its work, not by a clock. Schwer: the first one that needs a long chain, else the one with the most trial steps
const WORK={6:6e4,8:12e4,10:12e4,12:12e4};
function gen(mode,n,lv,seed){const R=rng(seed),k={leicht:1,mittel:2,schwer:3}[lv];let best=null;ops=0;
  for(let t=0;t<9000;t++){const p=attempt(mode,n,R,k===3?n===6?{lv:2,goal:9}:{lv:3}:{lv:k});if(p){if(k<3||p.h[3])return pack(p);if(!best||p.h[2]>best.h[2])best=p}if(best&&ops>WORK[n])break}
  return best&&pack(best)}
// The next balloon or stone that follows from the entries st, found with the fewest thoughts. null: nothing found
function next(p,st){const N=p.N,L=[...p.R,...p.L.filter(l=>!l.hid)],v=start(p),Q=[];if(!first(p,v,L))return null;
  for(let c=0;c<N;c++){if(p.kind[c]||st[c]==null)continue;if(!set(p,v,c,+(st[c]===1),Q)||!set(p,v,c+N,+(st[c]===2),Q))return null}if(!flush(p,v,Q))return null;
  const neu=()=>{for(let i=0;i<2*N;i++)if(v[i]===1&&st[i%N]!==(i<N?1:2))return i;return-1};
  const full=w=>L.some(l=>{let a=0,o=0;for(const i of l.c){if(w[i]===1)a++;else if(w[i]<0)o++}return a>l.s||a+o<l.s});
  for(let g=0;g<4*N;g++){let i=neu();if(i>=0){while(p.imp[i].length&&st[p.imp[i][0]%N]!==(i<N?1:2))i=p.imp[i][0];return i}
    let hit=false;for(const l of L){let a=0,o=0;for(const i of l.c){if(v[i]===1)a++;else if(v[i]<0)o++}if(!o)continue;const x=a===l.s?0:a+o===l.s?1:-1;if(x<0)continue;for(const i of l.c)if(v[i]<0&&!set(p,v,i,x,Q))return null;if(!flush(p,v,Q))return null;hit=true;break}
    for(let d=2;d<4&&!hit;d++)for(let i=0;i<2*N&&!hit;i++)if(v[i]<0)for(const x of[1,0]){const w=v.slice(),q=[];if(!(set(p,w,i,x,q)&&flush(p,w,q))||!prop(p,w,L,d===2?2:1e9)){set(p,v,i,1-x,Q);if(!flush(p,v,Q))return null;hit=true;break}}
    if(!hit||full(v))return null}return null}
return{rng,mk,lines,start,solve,count,attempt,conn,nb,shuf,cell,pack,open:build,gen,next,get ops(){return ops}}},FU=FUF();
if(typeof module!=="undefined")module.exports=FU;
