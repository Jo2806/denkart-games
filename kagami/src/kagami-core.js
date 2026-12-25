// ---- Mirrors and light (Kagami / Spiegel): board, light, solvers and generator ----
// A puzzle p: mode, size [w,h], mir (cells with a mirror), spl (cells with a half mirror), fix [[cell, orientation]] (screwed down),
// cry [[cell, colour]] (crystals), ice (cells that stay dark), lamps and goals {c, d, col}, rand [per column, per row], room (per cell), k, sv, st0
// Directions: squares 0 E, 1 S, 2 W, 3 N; hexagons 0 E, 1 SE, 2 SW, 3 W, 4 NW, 5 NE (y points down).
// Mirror orientation: squares 0 "/", 1 "\"; hexagons 0..2 = the axis the mirror lies on
const KG=(()=>{
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const PLACE={setzen:1,raeume:1};
function board(p){const[w,h]=p.size,hex=p.mode==="waben",wrap=p.mode==="randlos",K=hex?6:4,n=w*h,P=[],nb=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)P.push(hex?[x+.5+(y&1)*.5,y*Math.sqrt(3)/2+.58]:[x+.5,y+.5]);
 for(let c=0;c<n;c++){const x=c%w,y=c/w|0;nb.push(Array.from({length:K},(_,d)=>{let a,b;if(hex){b=y+[0,1,1,0,-1,-1][d];a=x+(d===0?1:d===3?-1:(y&1)?(d===1||d===5?1:0):(d===1||d===5?0:-1))}else{a=x+[1,0,-1,0][d];b=y+[0,1,0,-1][d]}
  if(wrap){a=(a+w)%w;b=(b+h)%h}return a<0||b<0||a>=w||b>=h?-1:b*w+a}))}
 return{w,h,n,K,hex,wrap,P,nb,W:hex?w+.5:w,H:hex?(h-1)*Math.sqrt(3)/2+1.16:h,no:hex?3:2}}
const refl=(K,o,d)=>K===4?((o?1:3)-d+4)%4:(2*o-d+6)%6;
// Light with the mirrors as they are. at(c): -1 nothing there, -2 not decided yet, otherwise orientation
// -> per lamp: steps [cell, incoming direction or -1, outgoing direction or -1], ends {goal|out|stop|open}
function light(p,g,at){const spl=new Set(p.spl||[]),box=new Map();if(g.wrap){p.lamps.forEach((l,i)=>box.set(l.c,["l",i]));p.goals.forEach((l,i)=>box.set(l.c,["g",i]))}
 return p.lamps.map((l,li)=>{const S=[],ends=[],seen=new Set(),Q=[];
  if(g.wrap){S.push([l.c,-1,l.d]);Q.push([g.nb[l.c][l.d],l.d])}else Q.push([l.c,l.d]);
  while(Q.length){let[c,d]=Q.pop();for(;;){const k=c*6+d;if(seen.has(k))break;seen.add(k);
   if(box.has(c)){const[t,i]=box.get(c);S.push([c,d,-1]);ends.push(t==="g"&&p.goals[i].d===d?{t:"goal",i,c}:{t:"stop",c});break}
   const o=at(c);if(o===-2){ends.push({t:"open",c,d});break}
   let e=d;if(o>=0){e=refl(g.K,o,d);if(spl.has(c)&&e!==d){S.push([c,d,d]);const m=g.nb[c][d];if(m<0)ends.push(out(p,c,d));else Q.push([m,d])}}
   S.push([c,d,e]);const m=g.nb[c][e];if(m<0){ends.push(out(p,c,e));break}c=m;d=e}}
  return{S,ends,col:l.col||0}})}
const out=(p,c,d)=>{const i=p.goals.findIndex(z=>z.c===c&&z.d===d);return i<0?{t:"out",c,d}:{t:"goal",i,c}};
const cellAt=(p,g,st)=>{const m=new Set([...(p.mir||[]),...(p.spl||[])]);return PLACE[p.mode]?c=>st[c]?(st[c]&3)-1:-1:c=>m.has(c)?st[c]&15:-1};
// 1 solved, 0 not finished, -1 impossible
function judge(p,g,L){let open=false;const hit=new Map(),goal=new Set(),pos=new Map();
 for(let i=0;i<L.length;i++){const b=L[i];for(const e of b.ends){if(e.t==="open")open=true;else if(e.t!=="goal")return-1;else{const z=p.goals[e.i];if((z.col||0)!==b.col||(p.pair&&e.i!==i))return-1;goal.add(e.i)}}
  b.S.forEach(([c],k)=>{hit.set(c,(hit.get(c)||0)|1<<b.col);if(!pos.has(c))pos.set(c,k)})}
 for(const c of p.ice||[])if(hit.has(c))return-1;
 if(p.order){let last=-1,miss=false;for(const[c]of p.cry){if(!pos.has(c)){miss=true;continue}if(miss||pos.get(c)<last)return-1;last=pos.get(c)}}
 if(open)return 0;
 if(goal.size<p.goals.length)return-1;for(const[c,k]of p.cry||[])if(!((hit.get(c)||0)>>(k||0)&1))return-1;
 if(p.rand){const R=rand(p,g,hit);if(R[0].some((v,i)=>p.rand[0][i]>=0&&v!==p.rand[0][i])||R[1].some((v,i)=>p.rand[1][i]>=0&&v!==p.rand[1][i]))return-1}
 return 1}
// Hit mirrors per column and per row
function rand(p,g,hit){const a=Array(g.w).fill(0),b=Array(g.h).fill(0);for(const c of p.mir)if(hit.has(c)){a[c%g.w]++;b[c/g.w|0]++}return[a,b]}
const solved=(p,g,st)=>{const at=cellAt(p,g,st);if(judge(p,g,light(p,g,at))!==1)return false;
 if(p.mode==="raeume"){const n=Array(p.k).fill(0);st.forEach((v,c)=>{if(v)n[p.room[c]]++});return n.every(x=>x===1)}
 return p.mode!=="setzen"||st.filter(v=>v).length-(p.fix||[]).length<=p.k};
// Solver 1: follows the light and tries everything. Counts different ways of the light up to lim; Infinity = given up
function count(p,g,lim,max){const mir=new Set([...(p.mir||[]),...(p.spl||[])]),pl=PLACE[p.mode],v=new Map(),no=new Set([...(p.cry||[]).map(x=>x[0]),...(p.ice||[])]);let n=0,nodes=0,used=0,sol=null;
 const rs=p.room&&Array.from({length:p.k},(_,i)=>p.room.flatMap((r,c)=>r===i?[c]:[])),full=new Set();
 const at=c=>v.has(c)?v.get(c):pl?(no.has(c)||(p.room?full.has(p.room[c]):used>=p.k)?-1:-2):mir.has(c)?-2:-1;
 for(const[c,o]of p.fix||[])v.set(c,o);
 const go=()=>{if(n>=lim||nodes>max)return;nodes++;const L=light(p,g,at),j=judge(p,g,L);if(j<0)return;
  if(j){if(p.room){let f=1;for(let i=0;i<p.k;i++)if(!full.has(i))f*=2*rs[i].filter(c=>!v.has(c)).length;n+=f}else n++;sol=new Map(v);return}
  let c;for(const b of L){const e=b.ends.find(e=>e.t==="open");if(e){c=e.c;break}}
  if(!pl){for(let o=0;o<g.no;o++){v.set(c,o);go()}v.delete(c);return}
  if(p.room){const r=p.room[c],last=rs[r].every(q=>q===c||v.get(q)===-1);if(!last){v.set(c,-1);go()}full.add(r);for(let o=0;o<2;o++){v.set(c,o);go()}full.delete(r);v.delete(c);return}
  v.set(c,-1);go();used++;for(let o=0;o<2;o++){v.set(c,o);go()}used--;v.delete(c)};
 go();return{n:nodes>max?Infinity:n,nodes,sol}}
// Solver 2: only conclusions a player can draw. A segment is the straight way between two mirrors; it is dark or carries one colour
function model(p,g){const K=g.K,h=K/2,mir=p.mir,id=new Map(mir.map((c,i)=>[c,i])),seg=[],ps=mir.map(()=>Array(K).fill(-1)),thr=Array.from({length:g.n},()=>[]),box=new Map();
 if(g.wrap)for(const[l,k]of[...p.lamps.map(l=>[l,l.d]),...p.goals.map(l=>[l,(l.d+2)%4])])box.set(l.c,[k,1<<(l.col||0)+1]);
 const end=(c,d)=>{const f=p.lamps.find(l=>l.c===c&&(l.d+h)%K===d)||p.goals.find(l=>l.c===c&&l.d===d);return f?1<<(f.col||0)+1:1};
 mir.forEach((m,i)=>{for(let d=0;d<K;d++){if(ps[i][d]>=0)continue;const s=seg.length;let mk=7,c=m;ps[i][d]=s;for(;;){const q=g.nb[c][d];if(q<0){mk=end(c,d);break}c=q;if(id.has(c)){ps[id.get(c)][(d+h)%K]=s;break}if(box.has(c)){const[k,b]=box.get(c);mk=k===(d+h)%K?b:1;break}thr[c].push(s)}seg.push(mk)}});
 for(const c of p.ice||[])for(const s of thr[c])seg[s]&=1;
 if(!(p.lamps.some(l=>l.col)))for(let s=0;s<seg.length;s++)seg[s]&=3;
 return{p,g,ps,seg,thr,id}}
function prop(m,S){const{p,g,ps,thr}=m,K=g.K,h=K/2,{M,D}=S,N=ps.length;let ch=true;
 const set=(s,v)=>{const q=M[s]&v;if(!q)return false;if(q!==M[s]){M[s]=q;ch=true}return true};
 while(ch){ch=false;
  for(let i=0;i<N;i++){const al=Array(K).fill(0);let D2=0;for(let o=0;o<g.no;o++)if(D[i]>>o&1){let ok=true,on=!S.must[i];const f=[];for(let a=0;a<K;a++){const b=refl(K,o,(a+h)%K),x=M[ps[i][a]]&M[ps[i][b]];if(!x)ok=false;if(x>1)on=true;f.push(x)}
    if(ok&&on){D2|=1<<o;for(let a=0;a<K;a++)al[a]|=f[a]}}
   if(!D2)return false;if(D2!==D[i]){D[i]=D2;ch=true}for(let a=0;a<K;a++)if(!set(ps[i][a],al[a]))return false}
  for(const[c,k]of p.cry){const b=1<<(k||0)+1,l=thr[c].filter(s=>M[s]&b);if(!l.length)return false;if(l.length===1&&!set(l[0],b))return false}
  if(p.rand)for(let ax=0;ax<2;ax++)for(let q=0;q<p.rand[ax].length;q++){const n=p.rand[ax][q];if(n<0)continue;const l=p.mir.map((c,i)=>i).filter(i=>(ax?p.mir[i]/g.w|0:p.mir[i]%g.w)===q),sure=l.filter(i=>ps[i].some(s=>!(M[s]&1))),may=l.filter(i=>ps[i].some(s=>M[s]>1));
   if(sure.length>n||may.length<n)return false;if(sure.length===n){for(const i of l)if(!sure.includes(i))for(const s of ps[i])if(!set(s,1))return false}else if(may.length===n)for(const i of may)if(!S.must[i]){S.must[i]=1;ch=true}}
  // Follow every beam through the mirrors that are certain
  const L=light(p,g,c=>{const i=m.id.get(c);return i===undefined?-1:D[i]&D[i]-1?-2:31-Math.clz32(D[i])});S.L=L;S.j=judge(p,g,L);if(S.j<0)return false;
  if(!ch)L.forEach(b=>{if(b.ends[0].t!=="goal")return;const on=new Set();for(const[c,d,e]of b.S){const i=m.id.get(c);if(i!==undefined){on.add(ps[i][(d+h)%K]);on.add(ps[i][e])}}for(let s=0;s<M.length;s++)if(!on.has(s)&&M[s]>>(b.col+1)&1){if(!set(s,7&~(1<<b.col+1)))S.bad=true}});
  if(S.bad)return false}
 return true}
const cp=S=>({M:S.M.slice(),D:S.D.slice(),must:S.must.slice()});
// lvl 1: next step always visible. 2: also one step ahead where the light stops. 3: one step ahead anywhere
function logic(p,g,lvl,rest){const m=model(p,g),S={M:m.seg.slice(),D:m.ps.map(()=>(1<<g.no)-1),must:m.ps.map(()=>0)};let steps=0;for(const[c,o]of p.fix||[])S.D[m.id.get(c)]=1<<o;if(!prop(m,S))return null;
 for(;;){if(S.j===1)return{steps,S};if(lvl<2){if(rest)rest.push(...open(m,S));return null}let hit=false;const fr=new Set(S.L.flatMap(b=>b.ends.filter(e=>e.t==="open").map(e=>m.id.get(e.c))));if(lvl<3||fr.size)for(const i of lvl<3?fr:[...fr,...m.ps.keys()]){if(!(S.D[i]&S.D[i]-1))continue;
   for(let o=0;o<g.no&&!hit;o++)if(S.D[i]>>o&1){const T=cp(S);T.D[i]=1<<o;if(!prop(m,T)){S.D[i]&=~(1<<o);hit=true;steps++;if(!S.D[i]||!prop(m,S))return null}}if(hit)break}
  if(!hit){if(rest)rest.push(...open(m,S));return null}}}
// Mirrors still open, those where the light stops first
const open=(m,S)=>[...new Set([...S.L.flatMap(b=>b.ends.filter(e=>e.t==="open").map(e=>e.c)),...m.p.mir.filter((c,i)=>S.D[i]&S.D[i]-1&&m.ps[i].some(s=>!(S.M[s]&1)))])];
// Solver 3, the way people play: go to the mirror where the light stops, from the lamp or backwards from the goal, and follow every position with the eyes.
// dep: how many mirrors one has to think ahead. 1 = the wrong position leads straight to a dead end
function look(p,g,dep,rest){const h=g.K/2,v=new Map(p.fix||[]),M=new Set([...p.mir,...(p.spl||[])]),at=c=>v.has(c)?v.get(c):M.has(c)?-2:-1,q=[p];let steps=0;
 if(!p.order&&!p.spl){const e=x=>({c:x.c,d:(x.d+h)%g.K,col:x.col});q.push({...p,lamps:p.goals.map(e),goals:p.lamps.map(e)})}
 const op=L=>L.flatMap(b=>b.ends.filter(e=>e.t==="open").map(e=>e.c));
 const dead=(z,k)=>{const L=light(z,g,at),j=judge(z,g,L);if(j)return j<0;if(k<2)return false;const c=op(L)[0];let all=true;for(let o=0;o<g.no&&all;o++){v.set(c,o);all=dead(z,k-1)}v.delete(c);return all};
 for(;;){let hit=false;const fr=[];for(const z of q){const L=light(z,g,at),j=judge(z,g,L);if(j===1)return{steps};if(j<0)return null;for(const c of new Set(op(L)))fr.push([z,c])}
  for(const[z,c]of fr){if(v.has(c))continue;const l=[];for(let o=0;o<g.no;o++){v.set(c,o);if(!dead(z,dep))l.push(o)}v.delete(c);if(!l.length)return null;if(l.length===1){v.set(c,l[0]);steps++;hit=true}}
  if(!hit){if(rest)rest.push(...fr.map(x=>x[1]));return null}}}
// Take away as many clues as possible, half of them at once first
function shrink(l,min,ok){if(l.length<=min)return l;for(let k=Math.max(1,l.length>>1);;k=k>>1){for(let i=0;i<l.length&&l.length>min;){const z=Math.min(k,l.length-min),q=l.slice(0,i).concat(l.slice(i+z));if(ok(q))l=q;else i+=z}if(k<=1)return l}}
// The start: turned at random, but not nearly solved
function mix(p,g,r){const fx=new Set((p.fix||[]).map(f=>f[0]));if(PLACE[p.mode]){p.st0=Array(g.n).fill(0);for(const[c,o]of p.fix||[])p.st0[c]=o+1;return}
 const M=[...p.mir,...(p.spl||[])],hit=new Set();light(p,g,cellAt(p,g,p.sv)).forEach(b=>b.S.forEach(x=>hit.add(x[0])));p.st0=p.sv.slice();for(const c of M)if(!fx.has(c))p.st0[c]=Math.floor(r()*g.no);
 const fr=shuffle(M.filter(c=>!fx.has(c)&&hit.has(c)),r);let w=fr.filter(c=>p.st0[c]!==p.sv[c]).length;for(const c of fr){if(w>=fr.length*.4)break;if(p.st0[c]===p.sv[c]){p.st0[c]=(p.sv[c]+1)%g.no;w++}}
 if(fr.length&&judge(p,g,light(p,g,cellAt(p,g,p.st0)))===1)p.st0[fr[0]]=(p.sv[fr[0]]+1)%g.no}
// ---- Stock: puzzles that take too long to make on a phone ----
// One text per puzzle: cells|lamps|goals|k|rooms. Cells: . empty (a number = that many), a b c mirror, A B C screwed down, d e half mirror, * + crystal of colour 0 and 1, i ice
const pack=p=>{const n=p.size[0]*p.size[1],fx=new Set((p.fix||[]).map(f=>f[0])),spl=new Set(p.spl||[]),M=new Set([...p.mir,...spl]),pl=PLACE[p.mode],cy=new Map(p.cry),ice=new Set(p.ice||[]);let s="",z=0;
 for(let c=0;c<=n;c++){let k=".";if(c<n){if(pl?p.sv[c]:M.has(c)){const o=pl?p.sv[c]-1:p.sv[c];k=spl.has(c)?(fx.has(c)?"DE":"de")[o]:(fx.has(c)?"ABC":"abc")[o]}else if(cy.has(c))k=cy.get(c)?"+":"*";else if(ice.has(c))k="i";if(k==="."){z++;continue}}if(z)s+=z>1?z:".";z=0;if(c<n)s+=k}
 const l=a=>a.map(x=>[x.c,x.d,x.col||0].join(".")).join(",");return[s,l(p.lamps),l(p.goals),p.k||"",p.room?p.room.map(x=>x.toString(36)).join(""):""].join("|")};
function unpack(t,mode,size,lv){const[s,l,z,k,ro]=t.split("|"),p={mode,size,mir:[],lamps:[],goals:[],cry:[],lv},fix=[],spl=[],ice=[],sv=[],pl=PLACE[mode],q=x=>x.split(",").map(y=>{const[c,d,col]=y.split(".").map(Number);return{c,d,col}});
 for(const x of s.match(/\d+|./g)){const c=sv.length;if(/\d/.test(x)){for(let i=0;i<+x;i++)sv.push(0);continue}let o="abcde".indexOf(x.toLowerCase()),v=0;if(o>=0){const half=o>2;if(half)o-=3;if(x<"a")fix.push([c,o]);if(!pl)(half?spl:p.mir).push(c);v=pl?o+1:o}else if(x==="*"||x==="+")p.cry.push([c,x==="+"?1:0]);else if(x==="i")ice.push(c);sv.push(v)}
 p.lamps=q(l);p.goals=q(z);p.sv=sv;if(fix.length)p.fix=fix;if(spl.length)p.spl=spl;if(mode==="schatten")p.ice=ice;if(k)p.k=+k;if(ro){p.room=[...ro].map(x=>parseInt(x,36));p.pair=1}finish(p);return p}
// What follows from the solution: edge numbers and the order of the crystals
function finish(p){const g=board(p),L=light(p,g,cellAt(p,g,p.sv));if(p.mode==="rand"){const h=new Map();L[0].S.forEach(x=>h.set(x[0],1));p.rand=rand(p,g,h)}
 if(p.mode==="reihe"){p.order=1;const f=new Map();L[0].S.forEach(([c],k)=>{if(!f.has(c))f.set(c,k)});p.cry.sort((a,b)=>f.get(a[0])-f.get(b[0]))}}
// The same puzzle mirrored: h, v, t (rows and columns changed) for squares; only v for hexagons with an odd number of rows
function flip(p,how){const[w,h]=p.size,hx=p.mode==="waben",pl=PLACE[p.mode],t=how==="t",size=t?[h,w]:[w,h],P=c=>{const x=c%w,y=c/w|0;return t?x*h+y:how==="h"?y*w+w-1-x:(h-1-y)*w+x},D=d=>hx?(6-d)%6:t?[1,0,3,2][d]:how==="h"?[2,1,0,3][d]:[0,3,2,1][d],O=o=>t?o:hx?(3-o)%3:1-o;
 const M=new Set([...p.mir,...(p.spl||[])]),sv=Array(w*h).fill(0),e=x=>({c:P(x.c),d:D(x.d),col:x.col}),q={...p,size,mir:p.mir.map(P).sort((a,b)=>a-b),cry:p.cry.map(([c,k])=>[P(c),k]),lamps:p.lamps.map(e),goals:p.goals.map(e)};
 p.sv.forEach((v,c)=>sv[P(c)]=pl?(v?O(v-1)+1:0):M.has(c)?O(v):0);q.sv=sv;if(p.fix)q.fix=p.fix.map(([c,o])=>[P(c),O(o)]);if(p.spl)q.spl=p.spl.map(P);if(p.ice)q.ice=p.ice.map(P);if(p.room){q.room=[];p.room.forEach((v,c)=>q.room[P(c)]=v)}finish(q);return q}
function fromStock(t,mode,size,lv,r){let p=unpack(t,mode,size,lv);const sq=size[0]===size[1];for(const f of mode==="waben"?(size[1]%2?["v"]:[]):mode==="rand"?(sq?["t"]:[]):sq?["h","v","t"]:["h","v"])if(r()<.5)p=flip(p,f);
 mix(p,board(p),r);return p}
// ---- Generator ----
// Leicht and Mittel: solver 3 with one and two mirrors to think ahead. Schwer: solver 2, and solver 3 gets stuck.
// CR: crystals per cell, DN: mirrors per cell at the start, COV: part of the board the light passes
const LVL={leicht:1,mittel:2,schwer:3},CR={leicht:.16,mittel:.12,schwer:.09},DN={leicht:.2,mittel:.27,schwer:.36},COV={leicht:.32,mittel:.42};
// opt: ms = give up after this time, tries = or after this many attempts (Tagesrätsel: the same on every device)
function generate(mode,size,lv,seed,opt){opt=opt||{};const r=rng(seed),ri=n=>Math.floor(r()*n),t0=Date.now(),g=board({mode,size}),K=g.K,n=g.n,lvl=LVL[lv];
 const edge=()=>{for(;;){const c=ri(n),d=ri(K);if(g.nb[c][d]<0)return[c,d]}};
 for(let run=0;run<(opt.tries||1e9)&&!(opt.ms&&Date.now()-t0>opt.ms);run++){
  if(mode==="raeume"||mode==="setzen"){const p=(mode==="raeume"?rooms:setz)(g,size,lv,r,ri,opt.big);if(p){p.lv=lv;return p}continue}
  const p={mode,size,mir:[],lamps:[],goals:[],cry:[]},two=mode==="zwei"?2:1,st=Array(n).fill(0);
  if(g.wrap)p.lamps.push({c:ri(n),d:ri(4)});
  else for(let i=0;i<two;i++){let c,d,k=0;do{[c,d]=edge()}while(k++<200&&((mode==="rand"&&d>1)||p.lamps.some(l=>Math.hypot(g.P[l.c][0]-g.P[c][0],g.P[l.c][1]-g.P[c][1])<3)));p.lamps.push({c,d:(d+K/2)%K,col:i})}
  const dn=Math.min(DN[lv],mode==="teiler"||g.wrap?.27:1),M=new Set();
  for(let c=0;c<n;c++)if(r()<dn&&!(g.wrap&&c===p.lamps[0].c)){M.add(c);st[c]=ri(g.no)}
  const nSpl=mode==="teiler"?1+(n>40?1:0):0,spl=shuffle([...M],r).slice(0,nSpl);if(nSpl)p.spl=spl;p.mir=[...M].filter(c=>!spl.includes(c));if(p.mir.length<4)continue;
  // Climb: turn or move mirrors as long as the way of the light gets longer
  const ev=()=>{p.goals=[];const L=light(p,g,at0);let s=0;const h=new Set(),ex=new Set();for(const b of L){for(const e of b.ends){if(e.t!=="out"){if(!g.wrap)s-=99;continue}const k=e.c*6+e.d;if(ex.has(k)||p.lamps.some(l=>l.c===e.c&&(l.d+K/2)%K===e.d)||(mode==="rand"&&e.d>1))s-=20;ex.add(k)}for(const x of b.S)h.add(x[0])}
   s+=h.size;for(const c of M)if(h.has(c))s+=2;for(const c of spl)if(h.has(c))s+=8;if(two>1){const a=L.map(b=>new Set(b.S.map(x=>x[0])).size);s-=Math.abs(a[0]-a[1])*1.2}return{s,L}};
  const at0=c=>M.has(c)?st[c]:-1;let B=ev();const mv=[...M];
  for(let k=0,z=n*(n>100?9:12);k<z;k++){if(COV[lv]&&B.s>0&&(k&3)===0&&new Set(B.L.flatMap(b=>b.S.map(x=>x[0]))).size>=n*COV[lv]*1.1)break;const x=ri(mv.length),c=mv[x],o=st[c],e=ri(n);let un;if(r()<.6||M.has(e)||(g.wrap&&e===p.lamps[0].c)){st[c]=(o+1+ri(g.no-1))%g.no;un=()=>st[c]=o}
   else{const y=spl.indexOf(c),z=p.mir.indexOf(c),sw=(a,b)=>{M.delete(a);M.add(b);mv[x]=b;if(y>=0)spl[y]=b;else p.mir[z]=b};sw(c,e);st[e]=ri(g.no);st[c]=0;un=()=>{sw(e,c);st[e]=0;st[c]=o}}
   const E=ev();if(E.s>=B.s)B=E;else un()}
  let L=B.L;
  if(g.wrap){// The goal: a free cell the light passes once, late on its way
   const S=L[0].S,cn=new Map();S.forEach(x=>cn.set(x[0],(cn.get(x[0])||0)+1));let k=S.length-1;while(k>0&&(cn.get(S[k][0])>1||M.has(S[k][0])||S[k][0]===p.lamps[0].c))k--;if(k<n*(COV[lv]||.44)*.9)continue;p.goals=[{c:S[k][0],d:S[k][1]}]}
  else{if(B.s<0)continue;const gl=[];L.forEach(b=>b.ends.forEach(e=>gl.push({c:e.c,d:e.d,col:b.col})));p.goals=gl}
  L=light(p,g,at0);if(judge(p,g,L)!==1)continue;
  const hit=new Map();L.forEach(b=>b.S.forEach(([c])=>hit.set(c,(hit.get(c)||0)|1<<b.col)));if(hit.size<n*(COV[lv]?COV[lv]:n>100?.42:g.wrap||g.hex?.45:.52))continue;
  if(spl.some(c=>!hit.has(c)))continue;
  // Mirrors the light doesn't need: a few stay
  const un=p.mir.filter(c=>!hit.has(c)),keep=Math.round(p.mir.length*{leicht:0,mittel:.12,schwer:.18}[lv]);p.mir=p.mir.filter(c=>hit.has(c)||un.indexOf(c)<keep).sort((a,b)=>a-b);
  const isM=new Set([...p.mir,...spl]),bx=new Set(g.wrap?[p.lamps[0].c,p.goals[0].c]:[]);
  p.cry=shuffle([...hit.keys()].filter(c=>!isM.has(c)&&!bx.has(c)),r).map(c=>[c,hit.get(c)===2?1:0]);
  if(mode==="schatten"){const z=Math.round(n*.09);p.ice=shuffle([...Array(n).keys()].filter(c=>!hit.has(c)&&!isM.has(c)),r).slice(0,z);if(p.ice.length<Math.min(3,z))continue}
  if(mode==="rand")p.rand=rand(p,g,hit);
  const ok=lvl<3?()=>!!look(p,g,lvl):nSpl?()=>count(p,g,2,opt.big?25000:3000).n===1:()=>!!logic(p,g,2);
  // Screw down a few mirrors where the light could take another way
  if(!ok()){const mx=Math.max(1,Math.round(p.mir.length*(g.wrap?.75:nSpl?.3:.4)));p.fix=[];let good=false;
   while(p.fix.length<mx){const q=[];if(lvl<3)look(p,g,lvl,q);else if(nSpl)q.push(...shuffle(p.mir.slice(),r));else logic(p,g,2,q);const l=q.filter(c=>hit.has(c)&&!spl.includes(c)&&!p.fix.some(f=>f[0]===c));if(!l.length)break;const c=l[ri(Math.min(l.length,4))];p.fix.push([c,st[c]]);if(ok()){good=true;break}}
   if(!good)continue;p.fix=shrink(p.fix,0,q=>{const o=p.fix;p.fix=q;const z=ok();p.fix=o;return z});if(p.fix.length>p.mir.length*(g.wrap?(n>60?.5:.35):.22)+1)continue}
  const min=Math.max(3,Math.round(n*CR[lv]*(mode==="schatten"||mode==="rand"?.75:1)));
  p.cry=shrink(p.cry,min,q=>{const o=p.cry;p.cry=q;const z=ok();p.cry=o;return z});
  if(p.cry.length>min*1.9+1)continue;
  if(lvl>1&&look(p,g,lvl-1))continue;
  // Not too few mirrors to turn, a round should still be a round
  if(p.mir.filter(c=>hit.has(c)).length+spl.length-(p.fix||[]).length<(n<30?3:n<60?5:n<100?7:10)*(g.wrap?.4:1))continue;
  if(mode==="reihe"){const S=L[0].S,f=new Map();S.forEach(([c],k)=>{if(!f.has(c))f.set(c,k)});p.cry.sort((a,b)=>f.get(a[0])-f.get(b[0]));p.order=1;
   p.cry=shrink(p.cry,Math.max(4,Math.round(min*.8)),q=>{const o=p.cry;p.cry=q;const z=ok();p.cry=o;return z})}
  p.sv=st.map((v,c)=>isM.has(c)?v:0);mix(p,g,r);
  p.lv=lv;return p}
 return null}
// ---- "Spiegelvorrat": k mirrors, the player finds their places; some others are already screwed down ----
// Walks along the light and tries every place. Counts the solutions with at most k mirrors, up to lim; Infinity = given up
function countS(p,g,lim,max){const no=new Int8Array(g.n),v=new Int8Array(g.n).fill(-2),hits=new Int16Array(g.n),cr=new Uint8Array(g.n),nb=g.nb,G0=p.goals[0];let n=0,steps=0,need=p.cry.length;
 for(const[c]of p.cry){no[c]=1;cr[c]=1}for(const[c,o]of p.fix||[])v[c]=o;
 const go=(c,d,left)=>{const tr=[];for(;;){if(n>=lim||++steps>max)break;let o=v[c];const nw=o===-2;
   if(cr[c]&&!hits[c]++)need--;else if(!cr[c])hits[c]++;tr.push(c);
   if(nw){if(left>0&&!no[c])for(o=0;o<2;o++){v[c]=o;step(c,refl(4,o,d),left-1)}v[c]=-1;fr.push(c);const m=nb[c][d];if(m<0){if(c===G0.c&&d===G0.d&&!need)n++;break}c=m;continue}
   const e=o<0?d:refl(4,o,d),m=nb[c][e];if(m<0){if(c===G0.c&&e===G0.d&&!need)n++;break}c=m;d=e}
  for(const c of tr)if(!--hits[c]&&cr[c])need++};
 const fr=[];const step=(c,d,left)=>{const m=nb[c][d],k=fr.length;if(m<0){if(c===G0.c&&d===G0.d&&!need)n++}else go(m,d,left);while(fr.length>k)v[fr.pop()]=-2};
 go(p.lamps[0].c,p.lamps[0].d,p.k);return steps>max?Infinity:n}
function setz(g,size,lv,r,ri,big){const n=g.n,k={leicht:[2,3,3,4],mittel:[3,4,4,5],schwer:[4,5,5,5]}[lv][n<30?0:n<60?1:n<100?2:3],nf=[4,8,14,24][n<30?0:n<60?1:n<100?2:3]-k,st=Array(n).fill(0),p={mode:"setzen",size,mir:[],lamps:[],goals:[],cry:[],k};let c,d;do{c=ri(n);d=ri(4)}while(g.nb[c][d]>=0);p.lamps=[{c,d:(d+2)%4}];
 const all=shuffle([...Array(n).keys()],r).slice(0,k+nf);for(const c of all)st[c]=1+ri(2);const at=c=>st[c]?st[c]-1:-1;
 const ev=()=>{p.goals=[];const L=light(p,g,at)[0],e=L.ends[0],h=new Set(L.S.map(x=>x[0]));return{s:e&&e.t==="out"&&!(e.c===p.lamps[0].c&&(e.d+2)%4===p.lamps[0].d)?h.size+3*all.filter(c=>h.has(c)).length:-1,h,e}};let B=ev();
 for(let t=0;t<n*9;t++){const x=ri(all.length),c=all[x],o=st[c],e=ri(n);let un;if(r()<.4||st[e]){st[c]=3-o;un=()=>st[c]=o}else{st[c]=0;st[e]=1+ri(2);all[x]=e;un=()=>{st[e]=0;st[c]=o;all[x]=c}}const E=ev();if(E.s>=B.s)B=E;else un()}
 if(B.s<0||all.some(c=>!B.h.has(c))||B.h.size<n*(n>100?.4:.45))return null;p.goals=[{c:B.e.c,d:B.e.d}];p.fix=shuffle(all.slice(),r).slice(0,nf).map(c=>[c,st[c]-1]);
 const mx=n<60?150000:big?3e6:300000;p.cry=shuffle([...B.h].filter(c=>!st[c]),r).map(c=>[c,0]);const ok=q=>{const o=p.cry;p.cry=q;const z=countS(p,g,2,mx)===1;p.cry=o;return z};if(!ok(p.cry))return null;
 const min=Math.max(4,Math.round(n*{leicht:.2,mittel:.13,schwer:n>100?.1:.08}[lv]));p.cry=shrink(p.cry,min,ok);if(p.cry.length>min*1.7+1)return null;
 p.sv=st.slice();mix(p,g,r);return p}
// ---- "Spiegelräume": one mirror in every room, same letters at the edge are joined by light ----
// Conclusions only: what do all possible ways of one pair have in common, and exactly one mirror per room. C: bits per cell, 1 empty, 2 "/", 4 "\"
function logicR(p,g,cap,rest){const n=g.n,nb=g.nb,C=new Uint8Array(n).fill(7),R=Array.from({length:p.k},()=>[]);p.room.forEach((q,c)=>R[q].push(c));for(const[c,o]of p.fix||[])C[c]=2<<o;
 const room=()=>{let ch=true;while(ch){ch=false;for(const l of R){const s=l.filter(c=>!(C[c]&1)),m=l.filter(c=>C[c]&6);if(s.length>1||!m.length)return false;if(s.length)for(const c of l)if(c!==s[0]&&C[c]!==1){if(!(C[c]&1))return false;C[c]=1;ch=true}if(m.length===1&&C[m[0]]&1){C[m[0]]&=6;ch=true}}}return true};
 if(!room())return null;const sup=new Uint8Array(n),cnt=new Int32Array(n),as=new Uint8Array(n),used=new Uint8Array(p.k),dn=p.lamps.map(()=>false);let steps=0,tot=0;
 for(let ch=true;ch;){ch=false;for(let i=0;i<p.lamps.length;i++){if(dn[i])continue;const a=p.lamps[i],b=p.goals[i];sup.fill(0);cnt.fill(0);let ways=0;steps=0;const path=[];
   const go=(c,d)=>{if(++steps>cap)return;const f=as[c],opt=f||C[c];const fresh=!f;for(const bit of[1,2,4]){if(!(opt&bit))continue;const rm=p.room[c],mi=bit>1;if(fresh&&mi&&used[rm])continue;const e=mi?refl(4,bit>>2,d):d,m=nb[c][e];if(m<0&&!(c===b.c&&e===b.d))continue;
      if(fresh){as[c]=bit;path.push(c);if(mi)used[rm]=1}if(m<0){ways++;for(const q of path){cnt[q]++;sup[q]|=as[q]}}else go(m,e);if(fresh){as[c]=0;path.pop();if(mi)used[rm]=0}}};
   go(a.c,a.d);tot+=steps;if(steps>cap)continue;if(!ways)return null;if(ways===1)dn[i]=true;
   for(let c=0;c<n;c++)if(cnt[c]===ways&&(C[c]&sup[c])!==C[c]){C[c]&=sup[c];if(!C[c])return null;ch=true}if(ch&&!room())return null}}
 const op=[...Array(n).keys()].filter(c=>C[c]&C[c]-1);if(!op.length)return{C,tot};if(rest)rest.push(...op);return null}
function rooms(g,size,lv,r,ri,big){const n=g.n,k=Math.round(n/(n<60?5:n<100?6.5:7.5)),room=Array(n).fill(-1),sz=Array(k).fill(1);shuffle([...Array(n).keys()],r).slice(0,k).forEach((c,i)=>room[c]=i);
 for(let left=n-k;left;){const c=ri(n);if(room[c]>=0)continue;const q=g.nb[c].filter(x=>x>=0&&room[x]>=0);if(!q.length)continue;q.sort((a,b)=>sz[room[a]]-sz[room[b]]);room[c]=room[q[0]];sz[room[c]]++;left--}
 if(sz.some(z=>z<3||z>(n<60?9:13)))return null;
 const st=Array(n).fill(0),R=Array.from({length:k},()=>[]);room.forEach((q,c)=>R[q].push(c));for(const l of R)st[l[ri(l.length)]]=1+ri(2);
 const p={mode:"raeume",size,mir:[],lamps:[],goals:[],cry:[],room,k,pair:1},seen=new Set(),at=c=>st[c]?st[c]-1:-1;let A=[];
 for(let c=0;c<n;c++)for(let d=0;d<4;d++)if(g.nb[c][d]<0&&!seen.has(c*6+d)){let x=c,e=(d+2)%4,t=0;for(;;){const o=at(x);if(o>=0){e=refl(4,o,e);t++}if(g.nb[x][e]<0)break;x=g.nb[x][e]}seen.add(c*6+d);seen.add(x*6+e);A.push([{c,d:(d+2)%4},{c:x,d:e},t])}
 const put=l=>{p.lamps=l.map(x=>x[0]);p.goals=l.map(x=>x[1])},cap={leicht:150,mittel:n>100?1500:700,schwer:big?6000:3000}[lv];put(A);
 // Give away a few mirrors if the letters are not enough
 p.fix=shuffle([...Array(n).keys()].filter(c=>st[c]),r).slice(0,Math.round(k*{leicht:.35,mittel:.15,schwer:0}[lv])).map(c=>[c,st[c]-1]);for(;;){const q=[];if(logicR(p,g,cap,q))break;if(!q.length||p.fix.length>=k*(lv==="leicht"?.55:n<60?.3:.4))return null;const l=q.filter(c=>st[c]);if(!l.length)return null;const c=l[ri(l.length)];p.fix.push([c,st[c]-1])}
 if(!p.fix.length)delete p.fix;
 A=shrink(shuffle(A,r),Math.ceil(A.length*{leicht:1,mittel:.8,schwer:.5}[lv]),q=>{put(q);return!!logicR(p,g,cap)});A.sort((a,b)=>(a[0].d%2-b[0].d%2)||a[0].c-b[0].c);put(A);
 p.sv=st;mix(p,g,r);return p}
return{board,light,judge,solved,count,countS,logicR,pack,unpack,flip,fromStock,finish,mix,logic,look,generate,cellAt,refl,PLACE,rng}})();
