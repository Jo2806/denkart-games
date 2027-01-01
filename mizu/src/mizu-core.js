// Umfüllen: pouring, shortest ways, generator. Runs in a worker, so no texts here and nothing from the page.
// Puzzle: mode, n jugs, sz size 3 to 6, cap litres of each jug, st amounts at the start (oil as negative numbers), g targets {v litres, j jug or -1 for any, t 1 = oil},
// tap (Hahn und Abfluss), leak and sponge: jug or -1, pipes [[from, to]] or null, best = moves of the shortest way, max = moves allowed (Knappe Züge)
const MZF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// state: amounts, oil as negative numbers. Move [a,b]: a=-1 tap, b=-1 drain
function pour(p,s,a,b){const r=s.slice(),A=a<0?0:Math.abs(s[a]),B=b<0?0:Math.abs(s[b]);
 if(a<0){if(!p.tap||B>=p.cap[b])return null;r[b]=p.cap[b]}
 else{const keep=p.sponge===a?1:0,have=A-keep;if(have<=0)return null;const sg=s[a]<0?-1:1;
  if(b<0){if(!p.tap)return null;r[a]=sg*keep}
  else{if(p.pipes&&!p.pipes.some(e=>e[0]===a&&e[1]===b))return null;if(s[b]&&(s[b]<0)!==(s[a]<0))return null;const q=Math.min(have,p.cap[b]-B);if(q<=0)return null;r[a]=sg*(A-q);r[b]=sg*(B+q);if(r[a]===0)r[a]=0}}
 if(p.leak>=0&&r[p.leak]>0)r[p.leak]--;
 for(let i=0;i<r.length;i++)if(r[i]===0)r[i]=0;
 return r}
function moves(p,s){const o=[];for(let a=p.tap?-1:0;a<p.n;a++)for(let b=p.tap?-1:0;b<p.n;b++)if(a!==b){const r=pour(p,s,a,b);if(r)o.push([a,b,r])}return o}
const met=(p,s,g)=>g.j>=0?s[g.j]===g.v*(g.t?-1:1):s.some(x=>x===g.v*(g.t?-1:1));
const won=(p,s)=>p.g.every(g=>met(p,s,g));
const key=s=>{let k=0;for(let i=0;i<s.length;i++)k=k*40+s[i]+20;return k};
// all states by distance, w = number of shortest ways
function flood(p,from,max,lim,stop){const D=new Map(),e0={s:from,d:0,w:1,pr:null};D.set(key(from),e0);let q=[e0],full=true;const all=[e0];
 for(let d=1;q.length;d++){if(d>max||all.length>lim){full=false;break}const nx=[];for(const e of q)for(const[a,b,r]of moves(p,e.s)){const k=key(r),x=D.get(k);if(!x){const y={s:r,d,w:e.w,pr:e,mv:[a,b]};D.set(k,y);nx.push(y);all.push(y);if(stop&&won(p,r))return{all,full,hit:y}}else if(x.d===d)x.w+=e.w}q=nx}return{all,full}}
// shortest way from a state; null if the goal is out of reach
function way(p,s){if(won(p,s))return[];const e=flood(p,s,60,900000,1).hit;if(!e)return null;const o=[];for(let x=e;x.pr;x=x.pr)o.unshift({mv:x.mv,s:x.s});return o}
const SP={3:[1,[5,12]],4:[2,[4,13]],5:[3,[3,15]],6:[4,[2,13]]};// number of goals, range of capacities
const LV={3:[[3,4],[5,7],[8,13]],4:[[4,5],[6,8],[9,14]],5:[[5,6],[7,8],[9,16]],6:[[6,7],[8,9],[10,16]]};
// sz = size 3 to 6. With a tap one jug less (the tap is the source), with oil one more
function attempt(mode,sz,R,o={}){const m=mode==="knapp"?"classic":mode;const n=m==="hahn"?sz-1:m==="oel"?sz+1:sz;const ri=(a,b)=>a+Math.floor(R()*(b-a+1)),[K,[lo,hi]]=SP[sz],k=o.k||K;
 const cap=[];while(cap.length<n){const c=ri(sz===3?2:lo,hi);if(!cap.includes(c))cap.push(c)}cap.sort((a,b)=>b-a);
 const p={mode,m,n,sz,cap,st:cap.map(()=>0),g:[],tap:m==="hahn",leak:-1,sponge:-1,pipes:null};
 if(m==="leck")p.leak=ri(1,n-1);if(m==="schwamm")p.sponge=ri(0,n-1);
 if(!p.tap){p.st[0]=cap[0];if(n>=5&&R()<.7)p.st[ri(1,2)]=-9;p.st=p.st.map((x,i)=>x===-9?cap[i]:x);if(m==="oel"){p.st[1]=-cap[1];if(n>3&&R()<.5)p.st[1]=-Math.ceil(cap[1]*.6)}if(m==="schwamm"&&p.st[p.sponge]===0)p.st[p.sponge]=1}
 if(m==="rohre"){const E=[];const pr=R()*.25+.4;// ring keeps every jug in reach
  const per=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=ri(0,i);[per[i],per[j]]=[per[j],per[i]]}for(let i=0;i<n;i++)E.push([per[i],per[(i+1)%n]]);for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(a!==b&&R()<(n===3?.3:.3)&&!E.some(e=>e[0]===a&&e[1]===b))E.push([a,b]);p.pipes=E}
 const[dl,dh]=o.d||LV[sz][o.lv==null?1:o.lv];const{all}=flood(p,p.st,dh,o.lim||40000);
 const seen=new Map(),C=[];const has=new Set(p.st.filter(Boolean)),caps=new Set(cap);
 const add=(key,e,g)=>{const x=seen.get(key);if(!x){const y={d:e.d,w:e.w,g};seen.set(key,y);if(e.d>=dl)C.push(y)}else if(x.d===e.d)x.w+=e.w};
 for(const e of all){const s=e.s;
  if(m==="end"){if(e.d>=dl)add(s.join(),e,s.map((v,j)=>({v:Math.abs(v),j,t:0})));continue}
  const ix=[];s.forEach((v,i)=>{if(!v||(k<4&&caps.has(Math.abs(v)))||has.has(v))return;ix.push(i)});
  const rec=(f,a)=>{if(a.length===k){let t=0,K=0;const vs=a.map(i=>{const v=s[i];if(v<0)t|=2;else t|=1;return(v+20)*(m==="ziel"?10:1)+(m==="ziel"?i:0)}).sort((x,y)=>x-y);if(m==="oel"&&k>1&&t<3)return;for(const v of vs)K=K*400+v;const x=seen.get(K);if(x){if(x.d===e.d)x.w+=e.w}else{const y={d:e.d,w:e.w,g:e.d<dl?null:a.map(i=>({v:Math.abs(s[i]),j:m==="ziel"?i:-1,t:+(s[i]<0)}))};seen.set(K,y);if(e.d>=dl)C.push(y)}return}for(let i=f;i<ix.length;i++)if(!a.some(j=>s[j]===s[ix[i]]))rec(i+1,[...a,ix[i]])};rec(0,[])}
 const ok=C.filter(c=>{if(m==="end")return c.g.filter(q=>q.v&&q.v<cap[q.j]).length>=2;return c.g.filter(q=>caps.has(q.v)).length<=(k>3?1:0)});
 if(!ok.length)return null;const c=ok[(o.pick||R)()*ok.length|0];p.g=c.g.sort((a,b)=>m==="end"?a.j-b.j:b.v-a.v);p.best=c.d;p.ways=c.w;if(mode==="knapp")p.max=c.d;p.ok=ok.length;return p}
// Some large puzzles are rare. For them the good starts are known: [variant + level]: seeds of attempt(), the target is then chosen among all that fit
const POOL={classic2:[1000154,1000189,1000212,1000239,1000298,1000319,1000364,1000399,1000478,1000496,1000546,1000570,1000591,1000614,1000712,1000731,1000752,1000764,1000930,1000975,1001131,1001205,1001213,1001220,1001354,1001362,1001401,1001514,1001532,1001576,1001656,1001763,1001827,1001973,1002003,1002028,1002057,1002080,1002126,1002129,1002133,1002158,1002176,1002229,1002245,1002274,1002301,1002366,1002427,1002717,1002732,1002738,1002786],leck1:[1000004,1000011,1000019,1000033,1000059,1000062,1000091,1000102,1000109,1000113,1000120,1000134,1000141,1000148,1000156,1000175,1000184,1000200,1000209,1000215,1000228,1000233,1000239,1000284,1000287,1000296,1000305,1000311,1000342,1000360,1000368,1000380,1000383,1000395,1000424,1000501,1000506,1000525,1000526,1000532,1000558,1000585,1000600],leck2:[1000217,1000644,1000991,1001079,1001356,1001540,1001925,1001942,1002536,1003203,1003517,1003523,1003589,2000166,2000309,2000618,3000095,3000769,3000856,3002019,3002237,3002262,3002502,3002666,3002796,3002862,3002949,3003391,3003398,3003432,3003460,4000121,4000843,4000853,4000898,4001191,4001645,4001988,4002446,4002590,4002616,4002769,4002934,4003091,4003094,4003129,4003290,5000313,5000398,5000588,5000631,5000653,5001110,5001243,5001330,5001727,5002050,5002226,5002229,5002807,5003092,5003214],oel1:[1000008,1000009,1000011,1000013,1000018,1000020,1000035,1000038,1000039,1000052,1000054,1000061,1000062,1000064,1000068,1000069,1000077,1000079,1000091,1000098,1000102,1000108,1000109,1000114,1000115,1000117,1000118,1000120,1000129,1000130,1000131,1000151,1000156,1000157,1000159,1000168,1000174,1000180,1000184,1000185,1000190,1000194,1000197,1000202,1000208,1000218,1000223,1000225,1000226,1000233,1000237,1000238,1000239,1000241,1000243,1000254,1000255,1000262,1000264,1000266,1000268,1000276,1000277,1000281,1000284,1000287,1000293,1000298,1000300],oel2:[1000180,1000581,1000795,1000969,1001099,1001139,1001373,1001403,1001412,1001508,1001588,1001596,1001652,2000313,2000340,2000484,2000547,2000593,2000626,2000703,2000747,2000750,2000802,2000851,2001055,2001084,2001085,2001100,2001192],schwamm2:[1000035,1000246,1000319,1000404,1000433,1000658,1000731,1000877,1001003,1001391,1001531,1001576,1001634,1001893,1002203,1002371,1002415,1002595,1002807,1002903,1003414,1003603,1003604,1003694,1003850,1004181,1004344,1004578,1004937,1005044,1005084,1005375,1005451,1005738,1006009,1006540,1006625,1006759,1006832,1006879,1006884,1006925,1007162,1007355,1007480,1007714,1007833,1008009,1008064,1008087,1008222,1008518,1008606,1008617,1008632,1008651,1008793,1008803]};
const LVN={leicht:0,mittel:1,schwer:2};
function gen(mode,sz,lv,seed){const l=LVN[lv],R=rng(seed),P=sz===6&&POOL[(mode==="knapp"?"classic":mode)+l];let p=null;
 for(let i=0;i<4000&&!p;i++)p=P?attempt(mode,sz,rng(P[R()*P.length|0]),{lv:l,pick:R}):attempt(mode,sz,R,{lv:l});
 if(!p)return null;delete p.m;delete p.ok;delete p.ways;return p}
// After the moves mv: [moves still needed or -1, steps back until it can be solved again, next move of a shortest way]
function check(p,mv){const S=[p.st];for(const[a,b]of mv)S.push(pour(p,S[S.length-1],a,b));const fit=i=>{const w=way(p,S[i]);return w&&(!p.max||i+w.length<=p.max)?w:null};
 const w=fit(mv.length);if(w)return[w.length,0,w.length?w[0].mv:null];let b=1;while(b<mv.length&&!fit(mv.length-b))b++;return[-1,b,null]}
return{rng,pour,moves,met,won,flood,way,attempt,gen,check,LV}},MZ=MZF();
if(typeof module!=="undefined")module.exports=MZ;
