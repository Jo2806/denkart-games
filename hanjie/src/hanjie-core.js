// Hanjie: solver without drawing. Cell state = bit mask: 1 = empty, 2/4/8.. = colour 1/2/3. A puzzle is unique when the deductions below finish it.
const NG=(()=>{
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// blocks of a line: [[length,colour]...]
const clue=v=>{const o=[];let l=0;for(const c of v){if(c&&c===l)o[o.length-1][0]++;else if(c)o.push([1,c]);l=c}return o};
// narrows a line; length 0 = unknown number; free = the order of the blocks is unknown. null = contradiction
function line(m,cl,free){const n=m.length,out=new Array(n).fill(0),memo=new Map(),K=cl.length,full=(1<<K)-1;
  const f=(p,s,last)=>{if(p>=n)return s===full;const key=(p*(1<<K)+s)*8+last;if(memo.has(key))return memo.get(key);let ok=false;
    if(m[p]&1&&f(p+1,s,0)){out[p]|=1;ok=true}
    const tried=new Set();
    for(let k=0;k<K;k++){if(s>>k&1)continue;const[L,c]=cl[k],t=L*8+c;if(c!==last&&!tried.has(t)){tried.add(t);let q=p;
        while(q<n&&m[q]>>c&1){q++;const len=q-p;if(L&&len>L)break;if((!L||len===L)&&f(q,s|1<<k,c)){for(let i=p;i<q;i++)out[i]|=1<<c;ok=true}}}
      if(!free)break}
    memo.set(key,ok);return ok};
  return f(0,0,0)?out:null}
const square=(w,h)=>{const L=[];for(let y=0;y<h;y++)L.push([...Array(w).keys()].map(x=>y*w+x));for(let x=0;x<w;x++)L.push([...Array(h).keys()].map(y=>y*w+x));return L};
// hexagon with side s: cells [q,r]; lines in three directions
const hex=s=>{const C=[],at=new Map();for(let r=1-s;r<s;r++)for(let q=Math.max(1-s,1-s-r);q<=Math.min(s-1,s-1-r);q++){at.set(q+','+r,C.length);C.push([q,r])}
  const D=[[],[],[]];for(let k=1-s;k<s;k++){D[0].push(C.map((c,i)=>i).filter(i=>C[i][1]===k));D[1].push(C.map((c,i)=>i).filter(i=>C[i][0]===k));D[2].push(C.map((c,i)=>i).filter(i=>C[i][0]+C[i][1]===k))}
  return{C,L:D.flat(),s}};
const one=x=>(x&x-1)===0;
// p: L lines, cl clues, n cells, k colours, free, vis (Nebel: lines visible at the start, nb(i) = lines that a finished line uncovers)
function run(p,m,vis){let rounds=0;const seen=vis?new Set(vis):null;for(let ch=true;ch;){ch=false;rounds++;for(let i=0;i<p.L.length;i++){if(seen&&!seen.has(i))continue;const l=p.L[i],a=l.map(c=>m[c]);if(a.every(one)&&!seen)continue;const o=line(a,p.cl[i],p.free);if(!o)return null;l.forEach((c,j)=>{if(o[j]!==m[c]){m[c]=o[j];ch=true}})}
    if(seen)for(let i=0;i<p.L.length;i++)if(p.L[i].every(c=>one(m[c])))for(const j of p.nb(i))if(!seen.has(j)){seen.add(j);ch=true}}
  return{rounds,seen}}
// lv: 1 lines only, 3 = needs "what if" on a cell
function solve(p,deep){const all=(2<<p.k)-1,m=new Array(p.n).fill(all);let r=run(p,m,p.vis);if(!r)return{ok:false};let rounds=r.rounds,pr=0;
  if(deep)for(let ch=true;ch&&!m.every(one);){ch=false;for(let c=0;c<p.n&&!ch;c++)if(!one(m[c]))for(let b=0;b<=p.k;b++)if(m[c]>>b&1){const t=m.slice();t[c]=1<<b;if(!run(p,t)){m[c]&=~(1<<b);pr++;if(!run(p,m))return{ok:false};ch=true;break}}}
  return{ok:m.every(one),rounds,pr,m,open:m.filter(x=>!one(x)).length}}
const make=(L,v,k,o)=>({L,cl:L.map(l=>clue(l.map(c=>v[c]))),n:v.length,k,v,...o});
// some numbers become "?"
function gaps(p,share,r){const A=[];p.cl.forEach((c,i)=>c.forEach((_,j)=>A.push([i,j])));let n=0;const T=A.length*share;for(const[i,j]of shuffle(A,r)){if(n>=T)break;const s=p.cl[i][j];p.cl[i][j]=[0,s[1]];if(solve(p).ok)n++;else p.cl[i][j]=s}return n/A.length}
function fog(p,w,h,r){p.nb=i=>i<h?[i-1,i+1].filter(j=>j>=0&&j<h):[i-1,i+1].filter(j=>j>=h&&j<h+w);let v=p.L.map((_,i)=>i);for(const i of shuffle(v.slice(),r)){const t=v.filter(j=>j!==i);p.vis=t;if(solve(p).ok)v=t}p.vis=v;return v.length/p.L.length}
// Mosaik: a number counts the filled cells of its 3x3 surroundings
function mosaic(v,w,h,share,r){const n=w*h,N=[...Array(n).keys()].map(c=>{const x=c%w,y=c/w|0,o=[];for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(x+a>=0&&x+a<w&&y+b>=0&&y+b<h)o.push(c+a+b*w);return o}),num=N.map(l=>l.reduce((s,c)=>s+(v[c]?1:0),0));
  const sol=cl=>{const m=new Array(n).fill(-1);for(let ch=true;ch;){ch=false;for(let c=0;c<n;c++){if(cl[c]==null)continue;let f=0;const o=[];for(const d of N[c])m[d]===1?f++:m[d]<0&&o.push(d);if(!o.length)continue;const z=cl[c]===f?0:cl[c]-f===o.length?1:-1;if(z>=0){o.forEach(d=>m[d]=z);ch=true}}
      if(!ch)for(let a=0;a<n&&!ch;a++)if(cl[a]!=null)for(const b of new Set(N[a].flatMap(c=>N[c])))if(b!==a&&cl[b]!=null){const A=N[a].filter(c=>m[c]<0),B=N[b].filter(c=>m[c]<0),ra=cl[a]-N[a].filter(c=>m[c]===1).length,rb=cl[b]-N[b].filter(c=>m[c]===1).length,oa=A.filter(c=>!B.includes(c)),ob=B.filter(c=>!A.includes(c));if(oa.length&&ra-rb===oa.length){oa.forEach(c=>m[c]=1);ob.forEach(c=>m[c]=0);ch=true;break}}}
    return m};
  const cl=num.slice();if(!sol(cl).every((x,i)=>x===(v[i]?1:0)))return null;let k=n;for(const c of shuffle([...cl.keys()],r)){if(k<=n*share)break;const s=cl[c];cl[c]=null;if(sol(cl).every(x=>x>=0))k--;else cl[c]=s}return{cl,share:k/n}}
return{rng,shuffle,clue,line,square,hex,solve,make,gaps,fog,mosaic,one}})();
