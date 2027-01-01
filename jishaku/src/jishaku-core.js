// Magnete: generator and solver, runs in a worker, so no texts here and nothing from the page.
// pt: the other end of the tile of every cell, -1 iron, -2 middle of a long magnet. D in the solver: bit 1 plus possible, 2 minus possible, 4 empty possible
const MGF=()=>{
let ops=0;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=(a,R)=>a[R()*a.length|0],shuf=(a,R)=>{for(let i=a.length;i>1;){const j=R()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const sw=b=>(b&1)<<1|(b&2)>>1|b&4;
// touching cells. waben: every second row is moved by half a cell
function sides(m,n,c){const x=c%n,y=c/n|0,r=[],W=m==="randlos",A=(a,b)=>{if(W){a=(a+n)%n;b=(b+n)%n}if(a>=0&&b>=0&&a<n&&b<n)r.push(b*n+a)};A(x+1,y);A(x-1,y);if(m==="waben"){const o=y%2?0:-1;A(x+o,y-1);A(x+o+1,y-1);A(x+o,y+1);A(x+o+1,y+1)}else{A(x,y+1);A(x,y-1)}return r}
// pt: partner cell, -1 iron, -2 middle of a long magnet
function mk(m,n,pt,X={}){const N=n*n,p={m,n,N,pt,X};p.nb=[];p.ad=[];for(let c=0;c<N;c++){const s=sides(m,n,c);p.nb.push(s);const a=s.slice();if(m==="schraeg"){const x=c%n,y=c/n|0;for(const[i,j]of[[1,1],[1,-1],[-1,1],[-1,-1]])if(x+i>=0&&x+i<n&&y+j>=0&&y+j<n)a.push((y+j)*n+x+i)}p.ad.push(a)}p.fe=pt.map((q,i)=>q===-1?i:-1).filter(i=>i>=0);return p}
function lines(p,sol){const{n,m}=p;p.sol=sol;p.L=[];for(const k of"rc")for(let y=0;y<n;y++){const c=[...Array(n).keys()].map(i=>k==="r"?y*n+i:i*n+y),P=c.filter(i=>sol[i]===1).length,M=c.filter(i=>sol[i]===2).length,S=new Set(c);p.L.push({k,y,c,p:P,m:M,d:P-M,un:c.filter(i=>p.pt[i]<0||!S.has(p.pt[i])||p.pt[i]>i).map(i=>p.pt[i]>=0&&S.has(p.pt[i])?[i,p.pt[i]]:[i])})}return p}
const start=p=>{const D=new Uint8Array(p.N).fill(7);p.pt.forEach((q,i)=>{if(q<0)D[i]=4});for(const c of p.X.fix||[]){D[c]=p.sol[c];D[p.pt[c]]=p.sol[p.pt[c]]}return D};
function res(p,D,c,mask,Q){const v=D[c]&mask;if(v===D[c])return true;if(!v)return false;D[c]=v;Q.push(c);const q=p.pt[c];return q<0||res(p,D,q,sw(v),Q)}
function flush(p,D,Q){while(Q.length){const c=Q.pop();if(D[c]===1||D[c]===2)for(const q of p.ad[c])if(!res(p,D,q,7^D[c],Q))return false}return true}
const rs=(p,D,c,mask)=>{const Q=[];return res(p,D,c,mask,Q)&&flush(p,D,Q)};
// rules besides the numbers. returns -1 wrong, 0 nothing new, 1 something new
function extra(p,D){let ch=0;for(const f of p.fe){let a=0;const o=[];for(const q of p.nb[f]){if(!(D[q]&4))a++;else if(D[q]!==4)o.push(q)}if(a>1||a+o.length<1)return-1;if(!o.length)continue;if(a===1){for(const q of o)if(!rs(p,D,q,4))return-1;ch=1}else if(o.length===1){if(!rs(p,D,o[0],3))return-1;ch=1}}
 if(p.m==="kette"){const s=[];for(let c=0;c<p.N;c++)if(!(D[c]&4))s.push(c);if(s.length){const S=new Set([s[0]]),Q=[s[0]];while(Q.length)for(const q of p.nb[Q.pop()])if(D[q]!==4&&!S.has(q)){S.add(q);Q.push(q)}for(const c of s)if(!S.has(c))return-1;for(let c=0;c<p.N;c++)if(D[c]!==4&&!S.has(c)){if(!rs(p,D,c,4))return-1;ch=1}
  // a cell everything has to pass through
  if(!p.soft)for(let c=0;c<p.N;c++)if(D[c]!==4&&D[c]&4){const a=s[0],T=new Set([a,c,p.pt[c]]),Q=[a];while(Q.length)for(const q of p.nb[Q.pop()])if(D[q]!==4&&!T.has(q)){T.add(q);Q.push(q)}if(s.some(x=>!T.has(x))){if(!rs(p,D,c,3))return-1;ch=1}}}}
 return ch}
// counting in one line: bits = what is counted, units count once
function cnt(p,D,l){let ch=0;
 if(p.m==="ladung"){let lo=0,hi=0;const u=l.un.filter(a=>a.length===1&&p.pt[a[0]]>=0).map(a=>a[0]);const f=c=>[D[c]&2?-1:D[c]&4?0:1,D[c]&1?1:D[c]&4?0:-1];for(const c of u){const[a,b]=f(c);lo+=a;hi+=b}if(lo>l.d||hi<l.d)return-1;if(lo===hi)return 0;const B=v=>v<0?2:v?1:4;if(lo===l.d||hi===l.d)for(const c of u){const[a,b]=f(c),t=B(lo===l.d?a:b);if(D[c]!==t){if(!rs(p,D,c,t))return-1;ch=1}}return ch}
 for(const[b,s,h]of[[1,l.p,l.hp],[2,l.m,l.hm]]){if(h)continue;let a=0;const o=[];for(const u of l.un){const can=u.some(c=>D[c]&b),sure=u.length===2?!(D[u[0]]&4):D[u[0]]===b;if(sure)a++;else if(can)o.push(u)}if(a>s||a+o.length<s)return-1;if(!o.length)continue;if(a===s){for(const u of o)if(!rs(p,D,u[0],u.length===2?4:7^b))return-1;ch=1}else if(a+o.length===s){for(const u of o)if(!rs(p,D,u[0],u.length===2?3:b))return-1;ch=1}}
 if(!ch&&!p.soft&&!l.hp&&!l.hm){const s=p.n-l.p-l.m;let a=0;const o=[];for(const c of l.c){if(D[c]===4)a++;else if(D[c]&4)o.push(c)}if(a>s||a+o.length<s)return-1;if(o.length&&(a===s||a+o.length===s)){for(const c of o)if(D[c]&4&&D[c]!==4)if(!rs(p,D,c,a===s?3:4))return-1;ch=1}}
 return ch}
// All fillings of one line at once. State: the last two cells (0 plus, 1 minus, 2 empty each), pluses, minuses, as one number; in Ladung only their difference
const BIT=[1,2,4],SWI=[1,0,2],S0=9*169,LA=Array.from({length:13},()=>new Uint8Array(S0));
function scan(p,D,l){const C=l.c,n=C.length,hx=p.m==="ladung";let un=0;for(let i=0;i<n;i++){const v=D[C[i]];if(v!==1&&v!==2&&v!==4)un++}if(!un)return 0;
 const ix=l.ix||(l.ix=C.map((c,i)=>{const j=C.indexOf(p.pt[c]);return j>=0&&j<i&&i-j<3?i-j:0})),H=hx||l.hp,K=hx||l.hm;
 // to(i, s, v): next state or -1
 const to=(i,s,v)=>{if(!(D[C[i]]&BIT[v]))return-1;const M=s%13,P=(s/13|0)%13,ab=s/169|0,a=ab/3|0,b=ab%3;if(v<2&&v===b&&i)return-1;if(ix[i]&&SWI[ix[i]===1?b:a]!==v)return-1;let P2=P,M2=M;if(hx){/* P: difference + 6, kept in range */if(v===0)M2=M+1;else if(v===1)M2=M-1;if(M2<0||M2>12)return-1}else{if(!H&&v===0&&++P2>l.p)return-1;if(!K&&v===1&&++M2>l.m)return-1}return(b*3+v)*169+P2*13+M2};
 for(let i=0;i<=n;i++)LA[i].fill(0);LA[0][8*169+(hx?6:0)]=1;
 for(let i=0;i<n;i++){const A=LA[i],B=LA[i+1];for(let s=0;s<S0;s++)if(A[s])for(let v=0;v<3;v++){const t=to(i,s,v);if(t>=0)B[t]=1}}
 const E=LA[n];let any=0;for(let s=0;s<S0;s++)if(E[s]){const M=s%13,P=(s/13|0)%13;if(hx?M-6===l.d:(H||P===l.p)&&(K||M===l.m)){E[s]=2;any=1}}if(!any)return-1;
 const al=[];for(let i=n-1;i>=0;i--){const A=LA[i],B=LA[i+1];let m=0;for(let s=0;s<S0;s++)if(A[s])for(let v=0;v<3;v++){const t=to(i,s,v);if(t>=0&&B[t]===2){m|=BIT[v];A[s]=2}}al[i]=m}
 let ch=0;for(let i=0;i<n;i++)if((D[C[i]]&al[i])!==D[C[i]]){if(!rs(p,D,C[i],al[i]))return-1;ch=1}return ch}
// deep: also all fillings of one line
function prop(p,D,deep){for(;;){ops++;let ch=extra(p,D);if(ch<0)return false;for(const l of p.L){const r=cnt(p,D,l);if(r<0)return false;ch|=r}if(ch)continue;if(deep)for(const l of p.L){ops++;const r=scan(p,D,l);if(r<0)return false;if(r){ch=1;break}}if(!ch)return true}}
const left=(p,D)=>{let k=0;for(const v of D)k+=v!==1&&v!==2&&v!==4;return k};
// Way of thinking: 1 count, 2 all fillings of one line, 3 try one tile and see it fail, first by counting, then with steps 1 and 2. mx: with more open cells than this the third step is not begun
// st: entries of the player, stop(D): end as soon as this is true
function solve(p,max=3,mx=1e9,st,stop,dq=[0,1]){const D=start(p),h=[0,0,0,0];for(let c=0;c<p.N;c++)if(st&&st[c]!=null&&p.pt[c]>=0&&D[c]===7)D[c]=st[c]||4;for(let c=0;c<p.N;c++)if(D[c]!==7&&!flush(p,D,[c]))return null;
 a:for(;;){ops++;if(stop&&stop(D))break;const e=extra(p,D);if(e<0)return null;if(e){h[1]++;continue}for(const l of p.L){const r=cnt(p,D,l);if(r<0)return null;if(r){h[1]++;continue a}}if(!left(p,D))break;
  if(max>1)for(const l of p.L){ops++;const r=scan(p,D,l);if(r<0)return null;if(r){h[2]++;continue a}}
  if(max>2&&left(p,D)<=mx)for(const dp of dq)for(let c=0;c<p.N;c++){if(p.pt[c]<0||p.pt[c]<c)continue;for(const v of[1,2,4])if(D[c]&v&&D[c]!==v){const E=D.slice();ops++;if(rs(p,E,c,v)&&prop(p,E,dp))continue;if(!rs(p,D,c,7^v))return null;h[3]++;continue a}}break}
 return{D,h,left:left(p,D)}}
// How long the thread of a puzzle is that only needs counting: in every round all lines are read at once. Few rounds = much to do at the same time. Every round with less than two places to go on counts twice. 99: counting is not enough
function rounds(p){const D=start(p);let w=0;for(let c=0;c<p.N;c++)if(D[c]!==7&&!flush(p,D,[c]))return 99;for(let k=0;k<99;k++){const o=left(p,D);if(!o)return k+w;const E=D.slice(),F=D.slice();let m=0;if(extra(p,F)>0){F.forEach((v,i)=>E[i]&=v);m++}for(const l of p.L){const G=D.slice();if(cnt(p,G,l)>0){G.forEach((v,i)=>E[i]&=v);m++}}if(!m)return 99;if(m<2&&o>6)w++;D.set(E);for(let c=0;c<p.N;c++)if((D[c]===1||D[c]===2)&&!flush(p,D,[c]))return 99}return 99}
function pairing(m,n,R,X){const N=n*n,pt=Array(N).fill(null),free=Array(N).fill(true);for(const c of X.iron||[]){pt[c]=-1;free[c]=false}
 if(m==="lang")for(let g=0,k=0;k<2*Math.round(N/16)&&g<900;g++){const c=R()*N|0,h=R()<.5,d=h?1:n;if(h?c%n>n-3:c>=N-2*n)continue;const q=[c,c+d,c+2*d];if(q.some(x=>!free[x]))continue;q.forEach(x=>free[x]=false);pt[c]=q[2];pt[q[2]]=c;pt[q[1]]=-2;k++}
 // random matching with augmenting paths (every board can be 2-coloured except waben: there simple random trying)
 const nb=c=>sides(m,n,c).filter(q=>free[q]);const un=[...Array(N).keys()].filter(c=>free[c]);if(un.length%2)return null;
 for(let g=0;g<60;g++){for(const c of un)pt[c]=null;let ok=1;const S=new Set(un);while(S.size){let b=null,bo=99;for(const c of S){const o=nb(c).filter(q=>S.has(q)).length+R()*.9;if(o<bo){bo=o;b=c}}const o=nb(b).filter(q=>S.has(q));if(!o.length){ok=0;break}const q=pick(o,R);pt[b]=q;pt[q]=b;S.delete(b);S.delete(q)}if(ok)break;if(g===59)return null}
 // shake: turn pairs of parallel tiles
 if(m!=="waben")for(let g=0;g<N*6;g++)turn({pt,n,m},R()*N|0);
 return pt}
function turn(p,c){const{pt,n}=p,x=c%n;if(x===n-1||c>=n*n-n)return null;const a=c,b=c+1,d=c+n,e=d+1;if(pt[a]===b&&pt[d]===e){pt[a]=d;pt[d]=a;pt[b]=e;pt[e]=b;return[a,b,d,e]}if(pt[a]===d&&pt[b]===e){pt[a]=b;pt[b]=a;pt[d]=e;pt[e]=d;return[a,b,d,e]}return null}
const fits=(p,s,c,v)=>v===4||p.ad[c].every(q=>s[q]!==v||q===p.pt[c])&&p.ad[p.pt[c]].every(q=>s[q]!==sw(v)||q===c);
const good=(p,s)=>{for(const f of p.fe)if(p.nb[f].filter(q=>s[q]<4).length!==1)return false;if(p.m==="kette"){const a=[];s.forEach((v,i)=>v<4&&a.push(i));const S=new Set([a[0]]),Q=[a[0]];while(Q.length)for(const q of p.nb[Q.pop()])if(s[q]<4&&!S.has(q)){S.add(q);Q.push(q)}if(S.size!==a.length)return false}return true};
// Magnets that are there from the start, by size and level (Jo, 2027-01-01: much easier in Leicht); GIL: in Ladung. WG, WO: work for one attempt
const MX={6:1,8:1,10:1,12:.8},GIV={6:[4,2,1],8:[8,4,2],10:[12,6,3],12:[18,9,5]},GIL={6:[4,2,1],8:[7,4,3],10:[11,6,5],12:[16,10,9]},WG={6:600,8:1200,10:2000,12:2600},WO={6:2e4,8:4e4,10:8e4,12:12e4};
// Ladung, hard: trying and failing hardly ever settles anything there, so hard means few magnets given and this many steps with all fillings of a line
const WL=3,HL={6:3,8:4,10:4,12:4};
// How hard a level may be at most (Jo, 2027-01-01). RD: rounds of counting in Leicht, where only the two plain ways of counting are needed (p.soft), LM: steps with a whole line in Mittel and Schwer, TR: tries in Schwer
const RD={6:3,8:4,10:5,12:6},LM={6:[1,2],8:[2,4],10:[3,6],12:[4,8]},TR={6:1,8:1,10:2,12:2};
const DEN={classic:.62,verdeckt:.62,ladung:.6,lang:.6,eisen:.55,schraeg:.45,kette:.6,randlos:.62,waben:.5};
function fill(p,R,dn){const T=p.pt.map((q,i)=>q>i?i:-1).filter(i=>i>=0);for(let t=0;t<60;t++){const s=Array(p.N).fill(4);if(p.m==="kette"){const c0=pick(T,R);s[c0]=1;s[p.pt[c0]]=2;for(let g=0,k=1;g<4000&&k<T.length*dn;g++){const c=pick(T,R);if(s[c]<4)continue;if(!p.nb[c].concat(p.nb[p.pt[c]]).some(q=>s[q]<4))continue;const v=R()<.5?1:2;if(fits(p,s,c,v)){s[c]=v;s[p.pt[c]]=sw(v);k++}}}
  else{for(const c of shuf(T.slice(),R)){if(R()>dn*1.25)continue;for(const v of R()<.5?[1,2]:[2,1])if(fits(p,s,c,v)){const iron=q=>p.nb[q].some(f=>p.pt[f]===-1&&p.nb[f].some(z=>s[z]<4));if(p.fe.length&&(iron(c)||iron(p.pt[c])||p.nb[c].some(f=>p.pt[f]===-1&&p.nb[p.pt[c]].includes(f))))continue;s[c]=v;s[p.pt[c]]=sw(v);break}}}
  if(good(p,s))return s}return null}
function attempt(m,n,R,o={}){const N=n*n,X={},lv=o.lv||1;if(m==="eisen"){const k=2*Math.round(N/24),A=[0,0];X.iron=[];for(let g=0;g<999&&X.iron.length<k;g++){const c=R()*N|0,q=(c%n+(c/n|0))%2;if(A[q]>=k/2||X.iron.includes(c)||X.iron.some(d=>Math.abs(d%n-c%n)+Math.abs((d/n|0)-(c/n|0))<3))continue;A[q]++;X.iron.push(c)}if(X.iron.length<k)return null}
 const pt=pairing(m,n,R,X);if(!pt)return null;let p=mk(m,n,pt,X);p.soft=lv===1;const dn=(o.dn||DEN[m])*(.92+R()*.16);let s=fill(p,R,dn);if(!s)return null;const mg=shuf(pt.map((q,i)=>q>i&&s[i]<4?i:-1).filter(i=>i>=0),R);/* never more than 45 % of the magnets */X.fix=mg.slice(0,Math.min(m==="ladung"?99:mg.length*.45|0,m==="eisen"&&n===6&&lv===3?0:Math.round((m==="ladung"?GIL:GIV)[n][lv-1]*(m==="lang"&&n>8&&lv<3?1.35:1))));const held=new Set((X.fix||[]).flatMap(c=>[c,pt[c]]));lines(p,s);
 if(m==="verdeckt")for(const l of p.L){const r=R();if(r<.3)l.hp=1;else if(r<.6)l.hm=1}
 const hid=p.L.map(l=>[l.hp,l.hm]),re=(q,s)=>{lines(q,s);q.L.forEach((l,i)=>[l.hp,l.hm]=hid[i])};
 /* few: where good puzzles are rare, a little more is allowed */const few=m==="lang"&&(n>8||lv===3)||m==="eisen"&&(n===6||n===12)?1+(n>8):0,want=lv===2?{6:1,8:1,10:2,12:2}[n]:1,val=()=>{const L3=m==="ladung"&&lv===3,r=solve(p,L3?2:lv,N*(m==="ladung"?.5:n>6&&m==="verdeckt"?.3:MX[n]),null,null,[0]);over=0;if(!r)return 1e9;h3=r.h[L3?2:lv];if(r.left)return 100+r.left;if(m==="ladung"&&lv>1)return L3?Math.max(0,HL[n]-h3):Math.max(0,want-h3);over=lv===1?Math.max(0,rounds(p)-RD[n]-(m==="verdeckt"?1:m==="lang"?(n-6)/2:0)):Math.max(0,r.h[2]-LM[n][lv-2]-few)+(lv===3?2*Math.max(0,h3-TR[n]-few):0);return over+(lv===1?0:Math.max(0,want-h3))};let h3=0,over=0;
 let e=val(),T=pt.map((q,i)=>q>i?i:-1).filter(i=>i>=0),last=null;const dens=()=>s.filter(v=>v<4).length/(2*T.length);
 const o0=ops;let g=0;for(;e>0&&g<WG[n];g++){if(ops-o0>(m==="ladung"?WO[n]/[0,20,6,WL][lv]:WO[n]))break;const s0=s,pt0=p.pt.slice(),ov0=over;s=s.slice();let t;if(R()<.35&&m!=="waben"){{const c=R()*N|0;if(held.size&&[c,c+1,c+n,c+n+1].some(q=>held.has(q)))continue;t=turn(p,c)}if(!t)continue;t=[...new Set(t.map(c=>Math.min(c,p.pt[c])))]}else{const c=pick(T,R);t=[c];for(const q of shuf(p.nb[c].concat(p.nb[p.pt[c]]),R).slice(0,1+R()*2|0))if(p.pt[q]>=0)t.push(Math.min(q,p.pt[q]))}
  t=[...new Set(t)].filter(c=>!held.has(c));for(const c of t)s[c]=s[p.pt[c]]=4;for(const c of shuf(t,R)){if(R()<.3)continue;for(const v of R()<.5?[1,2]:[2,1])if(fits(p,s,c,v)){s[c]=v;s[p.pt[c]]=sw(v);break}}
  const d=dens();if(s.every((v,i)=>v===s0[i])&&p.pt.every((v,i)=>v===pt0[i])||!good(p,s)||d<dn*.8){s=s0;p.pt=pt0;continue}re(p,s);const x=val();if(x<=e||R()<Math.exp((e-x)/1.5)*.3){e=x;T=p.pt.map((q,i)=>q>i?i:-1).filter(i=>i>=0)}else{s=s0;p.pt=pt0;re(p,s);over=ov0}}
 // Ladung: one more magnet is given until everything follows, or an empty tile where only those are open
 if(m==="ladung"){for(let i=0;i<n*2;i++){const r=solve(p,Math.min(lv,2));if(!r)return null;if(!r.left)break;const o=T.filter(c=>!held.has(c)&&r.D[c]>2&&r.D[c]!==4),m4=o.filter(c=>s[c]<4),c=m4.length?m4:o;if(!c.length)break;const q=pick(c,R);X.fix.push(q);held.add(q).add(p.pt[q])}
  // hard: take away every given magnet that is not needed
  if(lv===3)for(const q of shuf(X.fix.slice(),R)){const f=X.fix;X.fix=f.filter(c=>c!==q);const r=solve(p,2);if(!r||r.left)X.fix=f}e=0}
 if(e>=100||over||e>=want)return null;const r=solve(p,lv,1e9,null,null,[0]);if(!r||r.left||(m==="ladung"&&lv===3?r.h[3]*3+r.h[2]<HL[n]:lv>1&&!r.h[lv]))return null;p.h=r.h;p.lv=lv;return p}
// What the player enters in a cell: null open, 0 empty, 1 plus, 2 minus, 3 a magnet whose direction is still open
const pack=p=>({mode:p.m,n:p.n,g:p.pt,X:p.X,z:p.sol.map(v=>v===4?0:v),h:p.L.flatMap((l,i)=>l.hp?[2*i]:l.hm?[2*i+1]:[]),k:p.h});
function build(q){const p=mk(q.mode,q.n,q.g,q.X||{});p.mode=q.mode;lines(p,q.z.map(v=>v||4));(q.h||[]).forEach(i=>p.L[i>>1][i&1?"hm":"hp"]=1);p.val=q.z.slice();p.fix=new Set((p.X.fix||[]).flatMap(c=>[c,p.pt[c]]));p.day=q.day;p.raw=q;return p}
// Same seed, same puzzle: the search is limited by its work, not by a clock
function gen(mode,n,lv,seed){const R=rng(seed),k={leicht:1,mittel:2,schwer:3}[lv];for(let t=0;t<6000;t++){const p=attempt(mode,n,R,{lv:k});if(p)return pack(p)}return null}
// A pole of the next magnet that follows from the entries st. null: nothing found
function next(p,st){let c=-1;solve(p,3,1e9,st,D=>(c=D.findIndex((v,i)=>v<3&&st[i]!==1&&st[i]!==2))>=0);return c<0?null:c}
return{rng,mk,lines,start,solve,rounds,attempt,good,shuf,pack,open:build,gen,next,get ops(){return ops}}},MG=MGF();
if(typeof module!=="undefined")module.exports=MG;
