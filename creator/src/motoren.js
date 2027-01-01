// Made by einbauen_motoren.py from the games. Do not change it here.
const M={
sudoku:()=>{// SudokuCore: geometry, solution counter, human-style logic solver and puzzle generator.
// Works for any box shape (6x6 with 2x3 boxes, 9x9, 12x12 with 3x4 boxes, 16x16).
// Digits are 1..N, 0 is an empty cell. Candidate sets are bit masks (bit d-1 = digit d).
var SudokuCore=(function(){
"use strict";
const SYM="123456789ABCDEFG";
function pc(m){let n=0;while(m){m&=m-1;n++}return n}
function bitD(m){return 32-Math.clz32(m&-m)}
function rng(seed){let a=seed>>>0;return function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}

// ---- Geometry ----
// Units: groups in which every digit appears exactly once (rows, columns, boxes or jigsaw regions, and depending on the
// game type the two diagonals or the four windows). Killer cages are extra groups without repeated digits and with a sum.
// o = {mode:"classic"|"diag"|"windoku"|"jigsaw"|"killer"|"king"|"knight"|"abst"|"par"|"gt"|"dots",
//      reg: region per cell (jigsaw), cages: [{c:[cells],s:sum}] (killer), mk: marks as a string of digits (par, gt, dots)}
// Marks: par has one character per cell (1 = odd, 2 = even, 0 = no mark). gt and dots have two per cell, for the right and the
// lower neighbour. gt: 1 = this digit is larger, 2 = smaller. dots: 1 = the digits are consecutive, 2 = one is twice the other.
// In dots every such pair is marked, so no mark means neither; 1 and 2 are both and carry the dot.
const LEAP={king:[[1,1],[1,-1],[-1,1],[-1,-1]],knight:[[1,2],[2,1],[1,-2],[2,-1],[-1,2],[-2,1],[-1,-2],[-2,-1]]};
const dotOf=(a,b)=>Math.abs(a-b)===1?1:a===2*b||b===2*a?2:0;
// Rule between two neighbours as a table: tab[d] = digits the neighbour may have when this cell holds d
const relCache={};
function relTab(N,k){const key=N+k;if(relCache[key])return relCache[key];
  const f={far:(a,b)=>Math.abs(a-b)>1,gt:(a,b)=>a>b,lt:(a,b)=>a<b,d0:(a,b)=>a!==b&&!dotOf(a,b),d1:(a,b)=>dotOf(a,b)===1,d2:(a,b)=>dotOf(a,b)===2}[k],t=[0];
  for(let a=1;a<=N;a++){let m=0;for(let b=1;b<=N;b++)if(f(a,b))m|=1<<(b-1);t.push(m)}return relCache[key]=t}
const geoCache={};let geoCount=0;
function geo(N,br,bc,o){o=o||{};const mode=o.mode||"classic",reg=o.reg||null,cages=o.cages&&o.cages.length?o.cages:null,mk=o.mk||"";
  const k=N+"|"+br+"|"+bc+"|"+mode+"|"+(reg?reg.join(","):"")+"|"+(cages?cages.map(c=>c.s+":"+c.c.join(".")).join(";"):"")+"|"+mk;
  if(geoCache[k])return geoCache[k];
  if(++geoCount>60){for(const x in geoCache)delete geoCache[x];geoCount=1}
  const n=N*N,units=[],kind=[],boxOf=new Int16Array(n),bpr=N/bc;
  for(let r=0;r<N;r++){const u=[];for(let c=0;c<N;c++)u.push(r*N+c);units.push(u);kind.push("row")}
  for(let c=0;c<N;c++){const u=[];for(let r=0;r<N;r++)u.push(r*N+c);units.push(u);kind.push("col")}
  if(reg){for(let q=0;q<N;q++){const u=[];for(let i=0;i<n;i++)if(reg[i]===q){u.push(i);boxOf[i]=q}units.push(u);kind.push("reg")}}
  else for(let b=0;b<N;b++){const r0=Math.floor(b/bpr)*br,c0=(b%bpr)*bc,u=[];
    for(let r=0;r<br;r++)for(let c=0;c<bc;c++){const i=(r0+r)*N+c0+c;u.push(i);boxOf[i]=b}units.push(u);kind.push("box")}
  if(mode==="diag"){const a=[],b=[];for(let t=0;t<N;t++){a.push(t*N+t);b.push(t*N+N-1-t)}units.push(a,b);kind.push("diag","diag")}
  if(mode==="windoku"&&N===9)for(const [r0,c0] of [[1,1],[1,5],[5,1],[5,5]]){const u=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)u.push((r0+r)*9+c0+c);units.push(u);kind.push("win")}
  const cu=[];for(let i=0;i<n;i++)cu.push([]);units.forEach((u,ui)=>{for(const i of u)cu[i].push(ui)});
  const cageOf=new Int16Array(n).fill(-1);if(cages)cages.forEach((cg,ci)=>{for(const i of cg.c)cageOf[i]=ci});
  const pm=new Uint8Array(n*n),peers=[];
  for(let i=0;i<n;i++){const s=new Set();for(const ui of cu[i])for(const j of units[ui])s.add(j);if(cages&&cageOf[i]>=0)for(const j of cages[cageOf[i]].c)s.add(j);
    if(LEAP[mode])for(const [a,b] of LEAP[mode]){const y=(i/N|0)+a,x=i%N+b;if(y>=0&&y<N&&x>=0&&x<N)s.add(y*N+x)}
    s.delete(i);for(const j of s)pm[i*n+j]=1;peers.push(Int16Array.from(s))}
  // leap: peers outside the units (König, Springer). rel: rules between neighbours as [cell, table, table back, mark]. m0: digits a mark allows (par)
  const leap=LEAP[mode]?peers.map((ps,i)=>Array.from(ps).filter(j=>!cu[i].some(u=>cu[j].includes(u)))):null;
  let rel=null,m0=null;
  if(mode==="abst"||((mode==="gt"||mode==="dots")&&mk.length===2*n)){rel=Array.from({length:n},()=>[]);
    const add=(i,j,q)=>{const [a,b]=mode==="abst"?["far","far"]:mode==="gt"?[,["gt","lt"],["lt","gt"]][q]||[]:["d"+q,"d"+q];if(a){const x=relTab(N,a),y=relTab(N,b);rel[i].push([j,x,y,q]);rel[j].push([i,y,x,q])}};
    for(let i=0;i<n;i++){if(i%N<N-1)add(i,i+1,+mk[2*i]);if(i<n-N)add(i,i+N,+mk[2*i+1])}}
  if(mode==="par"&&mk.length===n){let odd=0;for(let d=1;d<=N;d+=2)odd|=1<<(d-1);m0=Array.from(mk,c=>c==="1"?odd:c==="2"?((1<<N)-1)&~odd:(1<<N)-1)}
  // Killer: possible digit sets per cage, and "innies": cells of a unit that the cages inside the unit leave uncovered (rule of 45)
  let cc=null,innies=null;
  if(cages){cc=cages.map(cg=>sumSets(N,cg.c.length,cg.s));innies=[];const tot=N*(N+1)/2;
    units.forEach(u=>{const inU=new Set(u);let sum=0;const cov=new Set();
      cages.forEach(cg=>{if(cg.c.every(i=>inU.has(i))){sum+=cg.s;cg.c.forEach(i=>cov.add(i))}});
      const rest=u.filter(i=>!cov.has(i));if(rest.length>=1&&rest.length<=2)innies.push({c:rest,s:tot-sum})})}
  return geoCache[k]={N,br,bc,n,mode,reg,units,kind,cu,peers,pm,boxOf,ALL:(1<<N)-1,cages,cageOf,cc,innies,mk,leap,rel,m0}}
function sees(G,a,b){return a!==b&&G.pm[a*G.n+b]===1}
// All sets of k different digits 1..N with the sum s, as bit masks
const comboCache={};
function sumSets(N,k,s){const key=N+"|"+k+"|"+s;if(comboCache[key])return comboCache[key];const out=[];
  if(N<=9)for(let m=1;m<(1<<N);m++){if(pc(m)!==k)continue;let t=0;for(let d=1;d<=N;d++)if(m&(1<<(d-1)))t+=d;if(t===s)out.push(m)}
  return comboCache[key]=out}
// Digits still possible in the empty cells of cage ci, when the digits in mask pl are already placed in it
function cageAllow(G,ci,pl){let u=0;for(const M of G.cc[ci])if((M&pl)===pl)u|=M;return u&~pl}

// ---- Backtracking: count solutions (up to limit); optional random digit order to build a full grid ----
function search(G,v,limit,r,budget){const N=G.N,n=G.n,ALL=G.ALL,a=Int8Array.from(v),U=G.units,cu=G.cu,cgo=G.cageOf,K=G.cages;
  const um=new Int32Array(U.length),km=new Int32Array(K?K.length:0);
  for(let i=0;i<n;i++)if(a[i]){const b=1<<(a[i]-1);for(const u of cu[i]){if(um[u]&b)return{count:0,sol:null};um[u]|=b}
    if(K&&cgo[i]>=0){if(km[cgo[i]]&b)return{count:0,sol:null};km[cgo[i]]|=b}}
  if(K)for(let c=0;c<K.length;c++)if((cageAllow(G,c,km[c])|km[c])===0&&km[c]!==0)return{count:0,sol:null};
  const mask=i=>{let m=0;for(const u of cu[i])m|=um[u];m=ALL&~m;if(K){const c=cgo[i];if(c>=0)m&=cageAllow(G,c,km[c])}
    if(G.leap)for(const j of G.leap[i])if(a[j])m&=~(1<<(a[j]-1));if(G.rel)for(const [j,,t] of G.rel[i])if(a[j])m&=t[a[j]];if(G.m0)m&=G.m0[i];return m};
  let cnt=0,sol=null,work=0,ab=false;const cm=new Int32Array(n);
  (function rec(){
    if(++work>budget){ab=true;return}
    let best=-1,bm=0,bk=99;
    for(let i=0;i<n;i++)if(!a[i]){const m=mask(i),k=pc(m);cm[i]=m;if(k<bk){bk=k;best=i;bm=m;if(k<=1)break}}
    if(best<0){cnt++;if(!sol)sol=Array.from(a);return}
    if(!bk)return;
    // Branch on the cell with the fewest candidates, or on a digit with even fewer places in one unit (hidden single)
    let mv=null;
    if(bk>1&&!r)for(let ui=0;ui<U.length;ui++){const u=U[ui],seen=um[ui];
      for(let d=0;d<N;d++){const b=1<<d;if(seen&b)continue;const ps=[];
        for(const i of u)if(!a[i]&&(cm[i]&b)){ps.push(i);if(ps.length>=bk)break}
        if(!ps.length)return;
        if(ps.length<bk){bk=ps.length;mv=ps.map(i=>[i,b]);if(bk===1)break}}
      if(bk===1)break}
    if(!mv){mv=[];let m=bm;while(m){const b=m&-m;m^=b;mv.push([best,b])}if(r)shuffle(mv,r)}
    for(const [i,b] of mv){const c=K?cgo[i]:-1;a[i]=bitD(b);for(const u of cu[i])um[u]|=b;if(c>=0)km[c]|=b;rec();for(const u of cu[i])um[u]^=b;if(c>=0)km[c]^=b;a[i]=0;if(cnt>=limit||ab)return}
  })();
  return{count:cnt,sol,aborted:ab}}
function countSolutions(G,v,limit){return search(G,v,limit||2,null,5e6).count}
function fullGrid(G,r,tries){for(let t=0;t<(tries||(G.rel?400:50));t++){const s=search(G,new Array(G.n).fill(0),1,r,G.rel?G.n*30:20000+G.n*200);if(s.sol)return s.sol}return null}

// ---- Logic solver: only deductions a person can make, grouped in three levels ----
// Level 1: naked and hidden singles (Killer: also the digit sets that fit the cage sums).
// (Größer und Kleiner, Punkte und Ringe: also what the marks between neighbours leave over.)
// Level 2: locked candidates (a digit confined to the overlap of two units), naked and hidden pairs
// (Killer: the rule of 45 for one or two uncovered cells of a unit, and cage digits confined to one unit).
// (Abstand, and Punkte und Ringe where a mark is missing: also what two neighbouring empty cells leave each other.)
// Level 3: naked and hidden triples, X-Wing, Swordfish, XY-Wing.
function combos(n,k,fn){const idx=[];(function rec(s){if(idx.length===k){fn(idx);return}for(let i=s;i<=n-(k-idx.length);i++){idx.push(i);rec(i+1);idx.pop()}})(0)}
function candidates(G,v){const n=G.n,cand=new Int32Array(n);
  for(let i=0;i<n;i++)cand[i]=v[i]?0:G.ALL;
  for(let i=0;i<n;i++)if(v[i]){const b=~(1<<(v[i]-1));for(const p of G.peers[i])cand[p]&=b}
  if(G.cages)G.cages.forEach((cg,ci)=>{let pl=0;for(const i of cg.c)if(v[i])pl|=1<<(v[i]-1);const al=cageAllow(G,ci,pl);for(const i of cg.c)if(!v[i])cand[i]&=al});
  if(G.m0)for(let i=0;i<n;i++)cand[i]&=G.m0[i];
  if(G.rel){for(let i=0;i<n;i++)if(v[i])for(const [j,t] of G.rel[i])cand[j]&=t[v[i]];if(G.mk)arcs(G,cand,true)}
  return cand}
// Neighbour rules between empty cells: a digit stays only if the neighbour still has a digit that fits (5 > ? > ? leaves 2 to 4 in between)
// marked: only the pairs with a mark
function arcs(G,cand,marked){let ch=false,go=true;while(go){go=false;
  for(let i=0;i<G.n;i++)if(cand[i])for(const [j,t,,q] of G.rel[i]){if(!cand[j]||(marked&&!q))continue;let al=0;for(let m=cand[i];m;m&=m-1)al|=t[bitD(m)];const m=cand[j]&al;if(m!==cand[j]){cand[j]=m;ch=go=true;if(!m)return true}}}
  return ch}
function logic(G,v,maxLv){const N=G.N,n=G.n,units=G.units,peers=G.peers,a=Int8Array.from(v),cand=candidates(G,a);
  let left=0,lv=1,bad=false;for(let i=0;i<n;i++)if(!a[i])left++;
  const place=(i,d)=>{a[i]=d;cand[i]=0;left--;const b=~(1<<(d-1));for(const p of peers[i])cand[p]&=b;if(G.rel)for(const [j,t] of G.rel[i])cand[j]&=t[d]};
  function singles(){let prog=false;
    for(let i=0;i<n;i++)if(!a[i]){const m=cand[i];if(!m){bad=true;return false}if(!(m&(m-1))){place(i,bitD(m));prog=true}}
    if(prog)return true;
    for(const u of units){let seen=0;for(const i of u)if(a[i])seen|=1<<(a[i]-1);
      for(let d=1;d<=N;d++){const b=1<<(d-1);if(seen&b)continue;let pos=-1,k=0;
        for(const i of u)if(cand[i]&b){k++;pos=i}
        if(!k){bad=true;return false}
        if(k===1){place(pos,d);seen|=b;prog=true}}}
    return prog}
  // Cells of list ps that all lie in one unit besides "not": eliminate digit b from the rest of those units
  function confine(ps,b,skip){let ch=false;if(ps.length<2)return false;
    let com=G.cu[ps[0]];for(let t=1;t<ps.length&&com.length;t++){const o=G.cu[ps[t]];com=com.filter(x=>o.includes(x))}
    for(const ui of com){if(ui===skip)continue;for(const j of units[ui])if(cand[j]&b&&!ps.includes(j)&&!(skip===-2&&G.cageOf[j]===G.cageOf[ps[0]])){cand[j]&=~b;ch=true}}
    return ch}
  function locked(){let ch=false;
    for(let ui=0;ui<units.length;ui++){const u=units[ui];
      for(let d=1;d<=N;d++){const b=1<<(d-1),ps=[];let placed=false;
        for(const i of u){if(a[i]===d){placed=true;break}if(cand[i]&b)ps.push(i)}
        if(!placed&&confine(ps,b,ui))ch=true;
        // König, Springer: a cell that sees every place left for the digit in this unit cannot hold it
        if(G.leap&&!placed&&ps.length>1&&ps.length<5)for(const j of peers[ps[0]])if(cand[j]&b&&!ps.includes(j)&&ps.every(q=>sees(G,q,j))){cand[j]&=~b;ch=true}}}
    return ch}
  // Killer, level 1: each cage keeps only the digit sets that still fit its sum and its cells
  function cageSets(){let ch=false;
    G.cages.forEach((cg,ci)=>{let pl=0;const E=[];for(const i of cg.c){if(a[i])pl|=1<<(a[i]-1);else E.push(i)}if(!E.length)return;
      let un=0;for(const M of G.cc[ci]){if((M&pl)!==pl)continue;const R=M&~pl;let all=0,ok=true;for(const i of E){if(!(cand[i]&R)){ok=false;break}all|=cand[i]}if(ok&&(all&R)===R)un|=R}
      if(!un){bad=true;return}
      for(const i of E){const m=cand[i]&un;if(m!==cand[i]){cand[i]=m;ch=true}}});
    return ch}
  // Killer, level 2: rule of 45 (one or two cells of a unit not covered by the cages inside it) and cage digits confined to one unit
  function cage2(){let ch=false;
    for(const q of G.innies){const E=q.c.filter(i=>!a[i]);let s=q.s;for(const i of q.c)if(a[i])s-=a[i];
      if(E.length===1){const d=s;if(d<1||d>N||!(cand[E[0]]&(1<<(d-1)))){bad=true;return false}if(cand[E[0]]!==1<<(d-1)){cand[E[0]]=1<<(d-1);ch=true}}
      else if(E.length===2){const [x,y]=E,sw=sees(G,x,y);
        for(const [p,o] of [[x,y],[y,x]]){let m=0;for(let d=1;d<=N;d++){const e=s-d;if(!(cand[p]&(1<<(d-1)))||e<1||e>N||!(cand[o]&(1<<(e-1)))||(sw&&e===d))continue;m|=1<<(d-1)}
          if(m!==cand[p]){cand[p]=m;ch=true}}}}
    G.cages.forEach((cg,ci)=>{let pl=0;const E=[];for(const i of cg.c){if(a[i])pl|=1<<(a[i]-1);else E.push(i)}if(E.length<2)return;
      let req=G.ALL;for(const M of G.cc[ci])if((M&pl)===pl)req&=M;req&=~pl;
      for(let d=1;d<=N;d++){const b=1<<(d-1);if(!(req&b))continue;const ps=E.filter(i=>cand[i]&b);if(confine(ps,b,-2))ch=true}});
    return ch}
  function subsets(k){let ch=false;
    for(const u of units){const E=u.filter(i=>!a[i]);if(E.length<=k)continue;
      combos(E.length,k,idx=>{let m=0;for(const t of idx)m|=cand[E[t]];if(pc(m)!==k)return;
        for(let t=0;t<E.length;t++)if(!idx.includes(t)&&cand[E[t]]&m){cand[E[t]]&=~m;ch=true}});
      let seen=0;for(const i of u)if(a[i])seen|=1<<(a[i]-1);
      const D=[];for(let d=1;d<=N;d++)if(!(seen&(1<<(d-1))))D.push(d);
      const pos=D.map(d=>{let p=0;E.forEach((i,t)=>{if(cand[i]&(1<<(d-1)))p|=1<<t});return p});
      combos(D.length,k,idx=>{let p=0,dm=0;for(const t of idx){if(pos[t]===0||pc(pos[t])>k)return;p|=pos[t];dm|=1<<(D[t]-1)}if(pc(p)!==k)return;
        for(let t=0;t<E.length;t++)if(p&(1<<t)){const nm=cand[E[t]]&dm;if(nm!==cand[E[t]]){cand[E[t]]=nm;ch=true}}})}
    return ch}
  function fish(k){let ch=false;
    for(let d=1;d<=N;d++){const b=1<<(d-1);
      for(let tr=0;tr<2;tr++){const L=[];
        for(let x=0;x<N;x++){let m=0,c=0;for(let y=0;y<N;y++){const i=tr?y*N+x:x*N+y;if(cand[i]&b){m|=1<<y;c++}}if(c>=2&&c<=k)L.push([x,m])}
        if(L.length<k)continue;
        combos(L.length,k,idx=>{let m=0;const xs=idx.map(t=>L[t][0]);for(const t of idx)m|=L[t][1];if(pc(m)!==k)return;
          for(let y=0;y<N;y++)if(m&(1<<y))for(let x=0;x<N;x++){if(xs.includes(x))continue;const i=tr?y*N+x:x*N+y;if(cand[i]&b){cand[i]&=~b;ch=true}}})}}
    return ch}
  function xyWing(){
    for(let p=0;p<n;p++){const pm=cand[p];if(pc(pm)!==2)continue;
      for(const x of peers[p]){const xm=cand[x];if(pc(xm)!==2||xm===pm||!(xm&pm))continue;const c=xm&~pm,need=(pm&~xm)|c;
        for(const y of peers[p]){if(y===x||cand[y]!==need)continue;let ch=false;
          for(const z of peers[x])if(z!==y&&z!==p&&(cand[z]&c)&&sees(G,z,y)){cand[z]&=~c;ch=true}
          if(ch)return true}}}
    return false}
  const K=!!G.cages;
  while(left>0&&!bad){
    if(singles())continue;if(bad)break;
    if(K&&cageSets())continue;if(bad)break;
    if(G.mk&&G.rel&&arcs(G,cand,true))continue;
    if(maxLv<2)break;
    if(locked()||(G.rel&&arcs(G,cand))||subsets(2)||(K&&cage2())){if(bad)break;if(lv<2)lv=2;continue}
    if(maxLv<3)break;
    if(subsets(3)||fish(2)||fish(3)||xyWing()){lv=3;continue}
    break}
  return{solved:left===0&&!bad,lv,a,cand}}

// Next single for the hint button: a cell where only one digit fits (naked) or a digit with one place in a unit (hidden)
function nextSingle(G,v){const N=G.N,cand=candidates(G,v);
  for(let i=0;i<G.n;i++)if(!v[i]&&cand[i]&&!(cand[i]&(cand[i]-1)))return{i,d:bitD(cand[i]),how:G.cages&&G.cageOf[i]>=0?"cage":"naked"};
  for(let ui=0;ui<G.units.length;ui++){const u=G.units[ui];let seen=0;for(const i of u)if(v[i])seen|=1<<(v[i]-1);
    for(let d=1;d<=N;d++){const b=1<<(d-1);if(seen&b)continue;let pos=-1,k=0;for(const i of u)if(cand[i]&b){k++;pos=i}
      if(k===1)return{i:pos,d,how:"hidden",unit:G.kind[ui]}}}
  return null}

// ---- Jigsaw regions: start from the boxes and swap cells between neighbouring regions, keeping every region connected ----
function makeRegions(N,br,bc,r){const n=N*N,bpr=N/bc,nb=i=>{const y=i/N|0,x=i%N,o=[];if(y)o.push(i-N);if(y<N-1)o.push(i+N);if(x)o.push(i-1);if(x<N-1)o.push(i+1);return o};
  const box=[];for(let i=0;i<n;i++)box.push(Math.floor((i/N|0)/br)*bpr+Math.floor(i%N/bc));
  const conn=(reg,q)=>{let st=-1,cnt=0;for(let i=0;i<n;i++)if(reg[i]===q){cnt++;if(st<0)st=i}const seen=new Set([st]),todo=[st];
    while(todo.length){const i=todo.pop();for(const j of nb(i))if(reg[j]===q&&!seen.has(j)){seen.add(j);todo.push(j)}}return seen.size===cnt};
  for(let att=0;att<40;att++){const reg=box.slice();let moves=0;
    for(let t=0;t<n*60&&moves<n*2;t++){const p=Math.floor(r()*n),A=reg[p],bs=nb(p).filter(j=>reg[j]!==A);if(!bs.length)continue;const B=reg[bs[Math.floor(r()*bs.length)]];
      const cs=[];for(let i=0;i<n;i++)if(reg[i]===B&&nb(i).some(j=>reg[j]===A&&j!==p))cs.push(i);if(!cs.length)continue;const c=cs[Math.floor(r()*cs.length)];
      reg[p]=B;reg[c]=A;if(conn(reg,A)&&conn(reg,B))moves++;else{reg[p]=A;reg[c]=B}}
    let diff=0;for(let i=0;i<n;i++)if(reg[i]!==box[i])diff++;
    // Every region must differ from a straight row or column, and the shapes must differ clearly from the boxes
    if(diff<n*.35)continue;
    let line=false;for(let q=0;q<N&&!line;q++){const cs=[];for(let i=0;i<n;i++)if(reg[i]===q)cs.push(i);if(cs.every(i=>(i/N|0)===(cs[0]/N|0))||cs.every(i=>i%N===cs[0]%N))line=true}
    if(!line)return reg}
  return null}

// ---- Killer cages: grow cages of 2 to 5 cells over a full grid, without a repeated digit inside a cage ----
const CAGE_SZ={1:[2,2,2,3,3,3,4],2:[2,2,3,3,3,4,4,5],3:[2,3,3,4,4,5,5]};
function makeCages(sol,N,level,r){const n=N*N,nb=i=>{const y=i/N|0,x=i%N,o=[];if(y)o.push(i-N);if(y<N-1)o.push(i+N);if(x)o.push(i-1);if(x<N-1)o.push(i+1);return o};
  const sz=CAGE_SZ[level]||CAGE_SZ[2],maxS=N<9?4:5;let best=null,bs=1e9;
  for(let att=0;att<40;att++){const of=new Int16Array(n).fill(-1),cg=[];
    for(let s=0;s<n;s++){if(of[s]>=0)continue;const t=Math.min(maxS,sz[Math.floor(r()*sz.length)]),c=[s];of[s]=cg.length;
      while(c.length<t){const fr=[];for(const i of c)for(const j of nb(i))if(of[j]<0&&!fr.includes(j)&&!c.some(x=>sol[x]===sol[j]))fr.push(j);if(!fr.length)break;const j=fr[Math.floor(r()*fr.length)];of[j]=cg.length;c.push(j)}
      cg.push(c)}
    // Single cells join a neighbouring cage when its digits allow it
    let single=0;
    for(let q=0;q<cg.length;q++){if(cg[q].length!==1)continue;const i=cg[q][0];let done=false;
      for(const j of shuffle(nb(i),r)){const o=of[j];if(o===q||cg[o].length>=maxS+1||cg[o].some(x=>sol[x]===sol[i]))continue;cg[o].push(i);of[i]=o;cg[q]=[];done=true;break}
      if(!done)single++}
    const out=cg.filter(c=>c.length).map(c=>({c:c.sort((x,y)=>x-y),s:c.reduce((t,i)=>t+sol[i],0)}));
    if(!single)return out;if(single<bs){bs=single;best=out}}
  return best}

// ---- Generator ----
// Start from a random full grid and remove givens in point-symmetric pairs, as long as the puzzle stays solvable
// with the techniques of the wanted level. A puzzle that the logic solver can finish has exactly one solution.
// opt.tries: stop after this many attempts and never by the clock, so a seed gives the same puzzle on every device (Tagesrätsel)
// The level is accepted only if the puzzle is not solvable with the techniques of the level below.
// Killer: start without givens and add single givens where the logic gets stuck, then drop the ones that are not needed.
const FLOOR={1:.45,2:.34,3:0};
// Game types whose rule helps a lot need fewer givens
const FLOORS={king:{1:.42,2:.3,3:0},knight:{1:.4,2:.28,3:0},abst:{1:.34,2:.2,3:0},par:{1:.36,2:.26,3:0},gt:{1:.2,2:.08,3:0},dots:{1:.24,2:.04,3:0}};
// Marks of a full grid. par marks only a part of the cells, gt all neighbours inside a box, dots every pair that fits
function makeMarks(mode,sol,N,br,bc,r){const n=N*N;if(mode==="par")return Array.from(sol,d=>r()<.42?d&1?"1":"2":"0").join("");
  let s="";for(let i=0;i<n;i++)for(const [j,ok,in1] of [[i+1,i%N<N-1,(i%N+1)%bc!==0],[i+N,i<n-N,((i/N|0)+1)%br!==0]])s+=!ok?"0":mode==="dots"?dotOf(sol[i],sol[j]):in1?sol[i]>sol[j]?"1":"2":"0";
  return s}
// Small 6x6 grids almost never need pairs or locked candidates: there "Mittel" means any technique beyond singles
// (levels 2 and 3) with at least 30 % givens, "Schwer" needs level 3 with as few givens as possible.
const floorOf=(N,l,m)=>FLOORS[m]?FLOORS[m][l]:N<9&&l===2?.3:FLOOR[l];
const gradeOf=(G,v,level,small)=>small?(logic(G,v,1).solved?1:2):level>1&&logic(G,v,level-1).solved?(level>2&&logic(G,v,1).solved?1:level-1):level;
function generate(N,br,bc,level,seed,ms,opt){const mode=(opt&&opt.mode)||"classic",n=N*N,r=rng(seed==null?(Math.random()*4294967296)>>>0:seed),t0=Date.now(),max=(opt&&opt.tries)||0,lim=max?Infinity:ms||2500;
  let best=null;const small=N<9&&level===2,ml=small?3:level;
  for(let att=0;att<(max||400);att++){let G,reg=null,cages=null,mk="",sol;
    if(mode==="jigsaw"){reg=makeRegions(N,br,bc,r);if(!reg)continue;G=geo(N,br,bc,{mode,reg});sol=fullGrid(G,r,4);if(!sol)continue}
    else if(mode==="killer"){sol=fullGrid(geo(N,br,bc),r);if(!sol)continue;cages=makeCages(sol,N,level,r);G=geo(N,br,bc,{mode,cages})}
    else{G=geo(N,br,bc,{mode});sol=fullGrid(G,r);if(!sol)continue;if(mode==="par"||mode==="gt"||mode==="dots"){mk=makeMarks(mode,sol,N,br,bc,r);G=geo(N,br,bc,{mode,mk})}}
    let v,clues;
    if(mode==="killer"){v=new Array(n).fill(0);let res=logic(G,v,ml),g=0;
      while(!res.solved&&g++<n){let bi=-1,bk=-1;for(let i=0;i<n;i++)if(!res.a[i]){const k=pc(res.cand[i])+r();if(k>bk){bk=k;bi=i}}if(bi<0)break;v[bi]=sol[bi];res=logic(G,v,ml)}
      if(!res.solved)continue;
      const gv=[];for(let i=0;i<n;i++)if(v[i])gv.push(i);shuffle(gv,r);
      for(const i of gv){v[i]=0;if(!logic(G,v,ml).solved)v[i]=sol[i]}
      clues=v.filter(x=>x).length}
    else{v=sol.slice();clues=n;const minC=Math.ceil(floorOf(N,level,mode)*n);
      const order=[];for(let i=0;i<n;i++)if(i<=n-1-i)order.push(i);shuffle(order,r);
      for(const i of order){const j=n-1-i,k=i===j?1:2;if(clues-k<minC)continue;const bi=v[i],bj=v[j];v[i]=0;v[j]=0;
        if(logic(G,v,ml).solved)clues-=k;else{v[i]=bi;v[j]=bj}}}
    const got=gradeOf(G,v,level,small);
    const p={N,br,bc,mode,giv:v,sol,lv:got,clues};if(reg)p.reg=reg;if(cages)p.cages=cages;
    // A mark on a given says nothing
    if(mk)p.mk=mode==="par"?Array.from(mk,(c,i)=>v[i]?"0":c).join(""):mk;
    if(got===level)return p;
    if(!best||got>best.lv||(got===best.lv&&clues<best.clues))best=p;
    if(Date.now()-t0>lim)break}
  return best}
return{SYM,geo,sees,candidates,logic,nextSingle,countSolutions,fullGrid,generate,rng,pc,bitD,cageAllow}})();
return SudokuCore},
kakuro:()=>{// KakuroCore: geometry, human-style logic solver and puzzle generator.
// A puzzle is its size and its solution: sol[i] = digit 1 to 9, 0 = black cell (the first row and column are always black).
// Everything else (runs, sums) follows from it. Game types: diag, abst (rules between neighbours), par, gt (marks in x), pm (columns multiply), mal (all runs multiply), hid (some sums hidden),
// hex (three directions, see runsHex). x[i] = marks of a cell: hid: on the cell with the sums, 1 = the one of the row is hidden, 2 = the one of the column; par: 1 = shows whether the digit is even or odd; gt: 1 = sign to the right, 2 = sign below.
// Candidate sets are bit masks (bit d-1 = digit d).
var KakuroCore=(function(){
"use strict";
const ALL=511,PC=new Uint8Array(512),SU=new Uint8Array(512);
for(let m=1;m<512;m++)for(let d=0;d<9;d++)if(m>>d&1){PC[m]++;SU[m]+=d+1}
// CB[k][s]: all sets of k different digits with the sum s
const CB=[];for(let k=0;k<10;k++){CB.push([]);for(let s=0;s<46;s++)CB[k].push([])}
for(let m=0;m<512;m++)CB[PC[m]][SU[m]].push(m);
// For k cells with the sum s and the digits pl already entered: digits that still fit (low 9 bits) and digits every fitting set needs (next 9 bits)
const FT=new Int32Array(10*46*512).fill(-1);
function fit(k,s,pl){const x=(k*46+s)*512+pl;let f=FT[x];if(f<0){let un=0,r=ALL;for(const M of CB[k][s])if((M&pl)===pl){un|=M;r&=M}f=FT[x]=(un&~pl)|(un?(r&~pl)<<9:0)}return f}
// The same for products (game types "Plus und Mal" and "Malnehmen"). list: all digit sets of k cells with the result s (tp 1 = product)
const PR=new Int32Array(512).fill(1);for(let m=1;m<512;m++)for(let d=0;d<9;d++)if(m>>d&1)PR[m]*=d+1;
const PB=new Map(),FP=new Map();for(let m=1;m<512;m++){const x=PC[m]*1e6+PR[m];PB.has(x)?PB.get(x).push(m):PB.set(x,[m])}
// tp 2 = hidden: any set
const HB=[];for(let k=0;k<10;k++)HB.push(Array.from({length:512},(_,m)=>m).filter(m=>PC[m]===k));
const list=(k,s,tp)=>tp===2?HB[k]:tp?PB.get(k*1e6+s)||[]:CB[k][s];
function fitP(k,s,pl){const x=(k*1e6+s)*512+pl;let f=FP.get(x);if(f===undefined){let un=0,r=ALL;for(const M of list(k,s,1))if((M&pl)===pl){un|=M;r&=M}f=(un&~pl)|(un?(r&~pl)<<9:0);FP.set(x,f)}return f}
// Rules between two cells i and j: 0 = different, 1 = at least 2 apart, 2 = i is larger, 3 = i is smaller.
// SP[t][c]: digits that are possible in i when j has the candidates c. RV: the same rule seen from j
const SP=[0,1,2,3].map(t=>Int32Array.from({length:512},(_,c)=>{let o=0;for(let d=0;d<9;d++)for(let e=0;e<9;e++)if(c>>e&1&&(t===0?d!==e:t===1?Math.abs(d-e)>1:t===2?d>e:d<e))o|=1<<d;return o})),RV=[0,1,3,2];
const bitD=m=>32-Math.clz32(m&-m);
function rng(seed){let a=seed>>>0;return function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ---- Geometry ----
// units: the runs (cells), kind: "row" or "col", at: the black cell that carries the sum, sum: the sum, cu: the two runs of a cell
function runs(W,H,w){const u=[],kind=[],at=[];
  for(let r=1;r<H;r++)for(let c=1,q=[];c<=W;c++){const i=r*W+c;if(c<W&&w[i])q.push(i);else if(q.length){u.push(q);kind.push("row");at.push(q[0]-1);q=[]}}
  for(let c=1;c<W;c++)for(let r=1,q=[];r<=H;r++){const i=r*W+c;if(r<H&&w[i])q.push(i);else if(q.length){u.push(q);kind.push("col");at.push(q[0]-W);q=[]}}
  return{units:u,kind,at}}
// Hexagons: row y, place x along the row; every row lies half a cell further to the right than the one above. Runs go to the right, down right and
// down left; kinds "e", "se", "sw". The board has W = 2R+3 rows and places: white cells up to R steps from the middle, around them the ring with the sums
function runsHex(W,w){const u=[],kind=[],at=[];
  for(const[kd,st]of[["e",1],["se",W],["sw",W-1]])for(let i=0;i<W*W;i++)if(w[i]&&!w[i-st]){const q=[];for(let j=i;w[j];j+=st)q.push(j);u.push(q);kind.push(kd);at.push(i-st)}
  return{units:u,kind,at}}
const hexD=(W,i)=>{const c=(W-1)/2,x=i%W-c,y=(i/W|0)-c;return Math.max(Math.abs(x),Math.abs(y),Math.abs(x+y))};
// tp: 1 = the run multiplies, 2 = its sum is hidden. pair[i]: rules to other cells [j, t], m0[i]: digits that the mark in the cell allows
function geo(W,H,sol,mode,x){const n=W*H,g=mode==="hex"?runsHex(W,sol):runs(W,H,sol),cu=[],peers=[],cells=[],pair=[];
  for(let i=0;i<n;i++){cu.push([]);pair.push([])}g.units.forEach((u,k)=>u.forEach(i=>cu[i].push(k)));
  for(let i=0;i<n;i++){if(sol[i])cells.push(i);const s=new Set();cu[i].forEach(k=>g.units[k].forEach(j=>s.add(j)));s.delete(i);peers.push([...s])}
  const G={W,H,n,mode:mode||"classic",units:g.units,kind:g.kind,at:g.at,cu,peers,cells,pair,m0:new Int32Array(n).fill(ALL),tp:g.kind.map((k,q)=>mode==="mal"||mode==="pm"&&k==="col"?1:mode==="hid"&&x&&x[g.at[q]]&(k==="row"?1:2)?2:0)};
  if(mode==="diag")for(const i of cells)for(const j of[i+W+1,i+W-1])if(sol[j]){pair[i].push([j,0]);pair[j].push([i,0])}
  if(mode==="abst")for(const u of g.units)for(let q=1;q<u.length;q++){pair[u[q]].push([u[q-1],1]);pair[u[q-1]].push([u[q],1])}
  if(mode==="gt"&&x)for(const i of cells)for(const[b,j]of[[1,i+1],[2,i+W]])if(x[i]&b&&sol[j]){pair[i].push([j,2]);pair[j].push([i,3])}
  marks(G,sol,x);G.sum=g.units.map((u,k)=>res(G,k,u.reduce((m,i)=>m|1<<sol[i]-1,0)));return G}
// What the marks say depends on the digits: parity masks and the direction of the signs
function marks(G,v,x){if(!x)return;
  if(G.mode==="par"){for(const i of G.cells)if(x[i])G.m0[i]=v[i]&1?341:170}
  else if(G.mode==="gt")for(const i of G.cells)for(const p of G.pair[i])p[1]=v[i]>v[p[0]]?2:3}
const res=(G,k,m)=>G.tp[k]===1?PR[m]:SU[m],all=(G,k)=>list(G.units[k].length,G.sum[k],G.tp[k]);
// Digits that the rules to the neighbours and the mark leave for cell i
function near(G,v,i){let m=G.m0[i];for(const[j,t]of G.pair[i])m&=SP[t][v[j]?1<<v[j]-1:t<2?ALL:G.m0[j]];return m}
const sees=(G,a,b)=>G.peers[a].includes(b);
// Digit sets that still fit run k with the digits already entered
function sets(G,v,k){let pl=0;for(const i of G.units[k])if(v[i])pl|=1<<v[i]-1;return all(G,k).filter(M=>(M&pl)===pl)}

// ---- Logic solver: only deductions a person can make, in three levels ----
// Level 1: digit sets that fit the sums with the digits entered so far; only one digit fits, or a needed digit fits in one place only. No notes needed.
// Level 2: the same with notes that stay: what is ruled out for a cell also rules out digit sets of the crossing run.
// Level 3: all ways to spread the digits over a run (pairs, smallest and largest rest).
// Exact check of one run: keeps every digit that occurs in at least one way to fill it
const FW=[];for(let i=0;i<10;i++)FW.push(new Uint8Array(512));
const FL=[];for(let i=0;i<10;i++)FL.push(new Uint16Array(512));
function narrow(cd,u,S,tp){const T=tp?PR:SU;const k=u.length,FN=new Array(k+1).fill(0);
  for(let i=0;i<=k;i++)FW[i].fill(0);
  FW[0][0]=1;FL[0][0]=0;FN[0]=1;
  for(let i=0;i<k;i++){const A=FL[i],B=FL[i+1],F=FW[i+1],c=cd[u[i]],left=k-i-1;let n=0;
    for(let a=0;a<FN[i];a++){const m=A[a];let x=c&~m;while(x){const b=x&-x;x^=b;const q=m|b;if(!F[q]&&(tp?S%PR[q]===0:SU[q]+left<=S)){F[q]=1;B[n++]=q}}}FN[i+1]=n}
  // Backwards: 2 = the state leads to the sum
  let ch=0;for(let a=0;a<FN[k];a++)if(T[FL[k][a]]===S)FW[k][FL[k][a]]=2;
  for(let i=k-1;i>=0;i--){const A=FL[i],F=FW[i+1],c=cd[u[i]];let o=0;
    for(let a=0;a<FN[i];a++){const m=A[a];let x=c&~m,ok=0;while(x){const b=x&-x;x^=b;if(F[m|b]===2){ok=1;o|=b}}if(ok)FW[i][m]=2}
    if(o!==c){cd[u[i]]=o;ch|=1<<i}}
  return ch}
// Level 2 step of one run: digit sets of which every digit has a place and every cell a digit
function setStep(cd,u,L,hd){let un=hd?ALL:0,req=hd?0:ALL,ch=0;const k=u.length;
  let any=0;for(let i=0;i<k;i++)any|=cd[u[i]];
  if(!hd)for(const M of L){if((any&M)!==M)continue;let ok=true;for(let i=0;i<k;i++)if(!(cd[u[i]]&M)){ok=false;break}if(ok){un|=M;req&=M}}
  for(let i=0;i<k;i++){const m=cd[u[i]]&un;if(m!==cd[u[i]]){cd[u[i]]=m;ch|=1<<i}}
  // A cell with one digit left takes it from the others; a needed digit with one place goes there
  for(let i=0;i<k;i++){const m=cd[u[i]];if(m&&!(m&(m-1)))for(let j=0;j<k;j++)if(j!==i&&cd[u[j]]&m){cd[u[j]]&=~m;ch|=1<<j}}
  if(un){let r=req;while(r){const b=r&-r;r^=b;let p=-1,c=0;for(let i=0;i<k;i++)if(cd[u[i]]&b){c++;p=i}if(c===1&&cd[u[p]]!==b){cd[u[p]]=b;ch|=1<<p}}}
  return ch}
// Returns how much is left open (0 = solved) and the candidates
function logic(G,lv,part){const U=G.units,cd=new Int32Array(G.n);
  const pr=G.pair;if(lv===1){const v=new Uint8Array(G.n),xm=Int32Array.from(G.m0),pl=new Int32Array(U.length),al=new Int32Array(U.length),rq=new Int32Array(U.length);let left=G.cells.length;
    const upd=k=>{const f=G.tp[k]===2?ALL&~pl[k]:(G.tp[k]?fitP:fit)(U[k].length,G.sum[k],pl[k]);al[k]=f&ALL;rq[k]=f>>9};
    for(let k=0;k<U.length;k++)upd(k);for(const i of G.cells)for(const[j,t]of pr[i])if(t>1)xm[i]&=SP[t][ALL];
    const can=i=>{const c=G.cu[i];return al[c[0]]&al[c[1]]&xm[i]&(c.length>2?al[c[2]]:ALL)};
    const put=(i,b)=>{v[i]=1;left--;for(const k of G.cu[i]){pl[k]|=b;upd(k)}for(const[j,t]of pr[i])xm[j]&=SP[RV[t]][b]};
    for(let go=true;go&&left;){go=false;
      for(const i of G.cells)if(!v[i]){const m=can(i);if(!m)return{left:left+50,cd};if(!(m&(m-1))){put(i,m);go=true}}
      if(!go)for(let k=0;k<U.length;k++){let r=rq[k];while(r){const b=r&-r;r^=b;let p=-1,c=0;for(const i of U[k])if(!v[i]&&can(i)&b){c++;p=i}if(c===1){put(p,b);go=true}}}}
    if(left)for(const i of G.cells)if(!v[i])cd[i]=can(i);
    return{left,cd}}
  for(const i of G.cells)cd[i]=G.m0[i];
  const q=[],inq=new Uint8Array(U.length);for(let k=0;k<U.length;k++){q.push(k);inq[k]=1}
  // A change in cell i goes on to the cells that have a rule with it
  const pp=i=>{for(const[j,t]of pr[i]){const m=cd[j]&SP[RV[t]][cd[i]];if(m!==cd[j]){cd[j]=m;for(const x of G.cu[j])if(!inq[x]){inq[x]=1;q.push(x)}pp(j)}}};
  for(const i of G.cells)pp(i);
  for(let h=0;h<q.length;h++){const k=q[h],u=U[k];inq[k]=0;
    const ch=lv===2||G.tp[k]===2?setStep(cd,u,all(G,k),G.tp[k]===2):narrow(cd,u,G.sum[k],G.tp[k]);
    for(let i=0;i<u.length;i++)if(ch>>i&1){for(const x of G.cu[u[i]])if((x!==k||lv===2)&&!inq[x]){inq[x]=1;q.push(x)}pp(u[i])}}
  let left=0;for(const i of G.cells)left+=cd[i]?PC[cd[i]]-1:50;return{left,cd}}

// ---- Notes and hints during the game ----
// Digits that fit both sums with the digits entered so far
function candidates(G,v){const cd=new Int32Array(G.n),al=G.units.map((u,k)=>{let pl=0,un=0;for(const i of u)if(v[i])pl|=1<<v[i]-1;for(const M of sets(G,v,k))un|=M;return un&~pl});
  for(const i of G.cells)if(!v[i])cd[i]=G.cu[i].reduce((m,k)=>m&al[k],near(G,v,i));return cd}
// Next digit for the hint button: only one digit fits (naked), a needed digit has one place (hidden), or it follows from crossing sums (cross)
function nextSingle(G,v){const cd=candidates(G,v);
  for(const i of G.cells)if(!v[i]&&cd[i]&&!(cd[i]&(cd[i]-1)))return{i,d:bitD(cd[i]),how:"naked"};
  for(let k=0;k<G.units.length;k++){const u=G.units[k];let r=ALL;for(const M of sets(G,v,k))r&=M;for(const i of u)if(v[i])r&=~(1<<v[i]-1);
    while(r){const b=r&-r;r^=b;const ps=u.filter(i=>cd[i]&b);if(ps.length===1)return{i:ps[0],d:bitD(b),how:"hidden",k}}}
  const x=new Int32Array(G.n);for(const i of G.cells)x[i]=v[i]?1<<v[i]-1:G.m0[i];
  for(let go=true;go;){go=false;for(const i of G.cells)for(const[j,t]of G.pair[i]){const m=x[i]&SP[t][x[j]];if(m!==x[i]){x[i]=m;go=true;if(m&&!(m&(m-1)))return{i,d:bitD(m),how:"cross"}}}
    for(let k=0;k<G.units.length;k++)if(G.tp[k]===2?setStep(x,G.units[k],null,true):narrow(x,G.units[k],G.sum[k],G.tp[k])){go=true;const i=G.units[k].find(j=>!v[j]&&x[j]&&!(x[j]&(x[j]-1)));if(i!==undefined)return{i,d:bitD(x[i]),how:"cross"}}}
  return null}

// ---- Generator ----
// Pattern of black cells, point-symmetric; every run has 2 to mx cells, every row and column is used and all cells hang together
function layout(W,H,den,mx,r){const w0=W-1,h0=H-1,tg=Math.round(w0*h0*den);
  for(let t=0;t<3000;t++){const w=new Uint8Array(W*H);for(let y=1;y<H;y++)for(let x=1;x<W;x++)w[y*W+x]=1;let n=0;
    // Run through a cell in one direction (dx = 1 or W): its length to both sides
    const len=(i,s,mxs)=>{let k=0;for(let j=i+s,c=0;c<mxs&&w[j];j+=s,c++)k++;return k};
    for(let g=0;g<500&&n<tg;g++){const y=1+Math.floor(r()*h0),x=1+Math.floor(r()*w0),i=y*W+x,k=(H-y)*W+(W-x);if(!w[i])continue;w[i]=w[k]=0;
      const L=len(i,-1,x),R=len(i,1,W-1-x),T=len(i,-W,y),B=len(i,W,H-1-y);
      if((L===1||R===1||T===1||B===1)&&r()<.95){w[i]=w[k]=1}else n+=i===k?1:2}
    const u=runs(W,H,w).units;if(n<tg||u.some(q=>q.length<2||q.length>mx))continue;
    let ok=true;for(let y=1;y<H&&ok;y++){let c=0;for(let x=1;x<W;x++)c+=w[y*W+x];if(c<2)ok=false}for(let x=1;x<W&&ok;x++){let c=0;for(let y=1;y<H;y++)c+=w[y*W+x];if(c<2)ok=false}if(!ok)continue;
    const st=[w.indexOf(1)],seen=new Uint8Array(W*H);seen[st[0]]=1;let c=1;while(st.length){const i=st.pop();for(const j of[i-1,i+1,i-W,i+W])if(w[j]&&!seen[j]){seen[j]=1;c++;st.push(j)}}
    if(c===w.reduce((a,b)=>a+b,0))return w}
  return null}
// Short runs only (products get long): black cells go where a run is still too long. mx = longest row run, my = longest column run
function layoutS(W,H,mx,my,r){for(let t=0;t<4000;t++){const w=new Uint8Array(W*H);for(let y=1;y<H;y++)for(let x=1;x<W;x++)w[y*W+x]=1;let ok=true;
    for(let g=0;ok&&g<400;g++){const q=runs(W,H,w),L=q.units.filter((u,k)=>u.length>(q.kind[k]==="row"?mx:my));if(!L.length)break;
      const u=L[Math.floor(r()*L.length)],c=u.map(i=>[r(),i]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);ok=false;
      for(const i of c){const j=(H-(i/W|0))*W+(W-i%W);w[i]=w[j]=0;if(runs(W,H,w).units.every(z=>z.length>1)){ok=true;break}w[i]=w[j]=1}}
    if(!ok)continue;const st=[w.indexOf(1)],seen=new Uint8Array(W*H);seen[st[0]]=1;let c=1;while(st.length){const i=st.pop();for(const j of[i-1,i+1,i-W,i+W])if(w[j]&&!seen[j]){seen[j]=1;c++;st.push(j)}}
    if(c===w.reduce((a,b)=>a+b,0)&&runs(W,H,w).units.every(z=>z.length>1))return w}
  return null}
// Hexagons: black cells in point-symmetric pairs, every run has 2 to mx cells
function layoutHex(W,den,mx,r){const R=(W-3)/2,c0=[];for(let i=0;i<W*W;i++)if(hexD(W,i)<=R)c0.push(i);const tg=Math.round(c0.length*den);
  for(let t=0;t<6000;t++){const w=new Uint8Array(W*W);for(const i of c0)w[i]=1;let n=0;
    for(let g=0;g<200&&n<tg;g++){const i=c0[Math.floor(r()*c0.length)],k=W*W-1-i;if(!w[i])continue;w[i]=w[k]=0;
      if(runsHex(W,w).units.some(q=>q.length<2))w[i]=w[k]=1;else n+=i===k?1:2}
    if(runsHex(W,w).units.some(q=>q.length>mx))continue;
    const st=[w.indexOf(1)],seen=new Uint8Array(W*W);seen[st[0]]=1;let c=1;while(st.length){const i=st.pop();for(const j of[i-1,i+1,i-W,i+W,i-W+1,i+W-1])if(w[j]&&!seen[j]){seen[j]=1;c++;st.push(j)}}
    if(c===w.reduce((a,b)=>a+b,0))return w}
  return null}
// Hidden sums: about every sixth to tenth run, no two of them cross, so every cell keeps at least one sum
function hide(W,H,w,r){const g=geo(W,H,w),x=new Array(W*H).fill(0),hd=new Set(),n=Math.round(g.units.length*(W<10?.16:.1));
  for(let t=0;t<200&&hd.size<n;t++){const k=Math.floor(r()*g.units.length);if(hd.has(k)||g.units[k].some(i=>g.cu[i].some(q=>hd.has(q))))continue;hd.add(k);x[g.at[k]]|=g.kind[k]==="row"?1:2}return x}
// Hides as many sums of a finished puzzle as the logic of the level allows, at most n
function hideIn(p,lv,n){const r=rng(Math.random()*2**32),x=new Array(p.W*p.H).fill(0),g=geo(p.W,p.H,p.sol),o=g.units.map((_,k)=>[r(),k]).sort((a,b)=>a[0]-b[0]);let c=0;
  for(const[,k]of o){if(c>=n)break;const b=g.kind[k]==="row"?1:2;x[g.at[k]]|=b;if(logic(geo(p.W,p.H,p.sol,"hid",x),lv).left)x[g.at[k]]&=~b;else c++}p.x=x;return p}
// Digits are changed one by one until the logic of the level solves the whole grid. That also proves that there is only one solution.
const CFG={1:{den:[.24,.36,.36,.35],mx:[4,4,5,5]},2:{den:[.2,.32,.34,.32],mx:[5,5,5,6]},3:{den:[.16,.28,.31,.3],mx:[5,7,7,7]}};
// Hexagons per level: share of black cells and longest run for R = 2, 3, 4
const CFX={1:{den:[.1,.2,.26],mx:[5,5,5]},2:{den:[0,.16,.22],mx:[5,6,6]},3:{den:[0,.1,.18],mx:[5,7,7]}};
// tries: stop after this many attempts and never by the clock, so a seed gives the same puzzle on every device (Tagesrätsel)
function generate(W,H,lv,seed,ms,mode,tries){mode=mode||"classic";const hx=mode==="hex";const r=rng(seed==null?Math.random()*2**32:seed),T0=Date.now(),z=hx?(W-7)/2:W<=6?0:W<=9?1:W<=10?2:3,C=(hx?CFX:CFG)[lv];let back=null;
  for(let tr=0;tr<(tries||400);tr++){if(!tries&&Date.now()-T0>(ms||4000))return back;
    const w=hx?layoutHex(W,C.den[z],C.mx[z],r):mode==="pm"?layoutS(W,H,5,z?3:4,r):mode==="mal"?layoutS(W,H,4,4,r):mode==="abst"&&z===3?layout(W,H,lv===3?.31:.33,6,r):layout(W,H,C.den[z],C.mx[z],r);if(!w)continue;
    // Marks: some hidden sums, about every third cell (even or odd) or every third border between two cells (larger or smaller)
    const x=mode==="par"||mode==="gt"?Array.from(w,(c,i)=>!c?0:mode==="par"?+(r()<.32):(w[i+1]&&r()<.3?1:0)|(w[i+W]&&r()<.3?2:0)):mode==="hid"?hide(W,H,w,r):null;
    const G=geo(W,H,w,mode,x),v=new Uint8Array(W*H),pm=new Int32Array(G.units.length);
    const ne=mode==="diag"||mode==="abst",free=i=>{const c=G.cu[i];let m=ALL&~(pm[c[0]]|pm[c[1]]|(c.length>2?pm[c[2]]:0));if(ne)for(const[j,t]of G.pair[i])if(v[j])m&=SP[t][1<<v[j]-1];return m},set=(i,d)=>{for(const k of G.cu[i]){if(v[i])pm[k]&=~(1<<v[i]-1);if(d)pm[k]|=1<<d-1}v[i]=d};
    // Large and small digits first: their sums have few digit sets
    const TM=120,TT=.7,RW=lv===1?3:4;let noL=false,bud=20000;const fill=q=>{if(q===G.cells.length)return true;if(!--bud)return false;const i=G.cells[q],m=free(i),ds=[];for(let d=1;d<10;d++)if(m>>d-1&1)ds.push([r()*3-Math.abs(d-5),d]);ds.sort((a,b)=>a[0]-b[0]);
      for(const x of ds){set(i,x[1]);if(fill(q+1))return true;if(bud<1)return false}set(i,0);return false};
    if(!fill(0))continue;
    // Every digit set occurs only once in the whole puzzle (Jo's rule): each repetition counts like open cells
    const cnt=new Uint8Array(512),reps=()=>{cnt.fill(0);let q=0;for(const m of pm)if(cnt[m]++)q++;return q};
    const ev=()=>{const q=reps();if(q&&noL)return{left:q*RW,q,cd:null};for(let k=0;k<pm.length;k++)G.sum[k]=res(G,k,pm[k]);marks(G,v,x);const e=logic(G,lv);e.q=q;e.left+=q*RW;return e};
    let b=ev(),still=0,cnt0=cnt.slice();const max=G.cells.length*(lv===1?TM:25);
    for(let t=0;t<max&&b.left&&still<G.cells.length*(lv===1?TM:8);t++){let un=b.q&&(r()<.4||b.left===b.q*RW)?[].concat(...G.units.filter((u,k)=>cnt0[pm[k]]>1)):G.cells.filter(i=>PC[b.cd[i]]>1);const i=(un.length?un:G.cells)[Math.floor(r()*(un.length||G.cells.length))],old=v[i],m=free(i);if(!m)continue;
      const ds=[];for(let d=1;d<10;d++)if(m>>d-1&1)ds.push(d);set(i,ds[Math.floor(r()*ds.length)]);const c=ev();still++;
      if(c.left<b.left)still=0;if(c.left<=b.left||r()<(lv===1?Math.exp((b.left-c.left)/TT):.01)){b=c;cnt0.set(cnt)}else set(i,old)}
    if(b.left)continue;ev();
    const P={W,H,sol:Array.from(v),lv,tr:tr+1};if(x)P.x=x;
    // Mittel and Schwer must really need their level: enough of the grid stays open one level below
    const open=(g,l)=>{const e=logic(g,l);let op=0;for(const i of G.cells)if(PC[e.cd[i]]>1)op++;return op/G.cells.length};
    if(lv>1){P.open=open(G,lv-1);if(P.open<(lv===2?.3:.2)){back=back||P;continue}}
    // The rule or the marks of the game type must be needed too: without them part of the grid stays open
    if(G.pair.some(q=>q.length)||mode==="par"){P.need=open(geo(W,H,P.sol),3);if(P.need<.15){back=back||P;continue}}
    return P}
  return back}
return{geo,hideIn,sets,all,res,near,logic,candidates,nextSingle,generate,rng,sees,PC,bitD,hexD}})();
return KakuroCore},
kazu:()=>{// ZielCore: calculating with sets of numbers, solver and puzzle generator.
// A puzzle: N = given numbers, T = targets, mode = game type, sol = one solution as steps [a, sign, b, result] in the order of the targets.
// Extra fields: no = locked sign, max = most steps allowed (kurz), rows = numbers per target (zeichen), sg = signs of the solution (zeichen).
// Results are always whole numbers above 0. Signs: + - * /
var ZielCore=(function(){
"use strict";
const OPS="+-*/",CAP=20000;
function rng(seed){let a=seed>>>0;return function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pc=m=>{let c=0;while(m){m&=m-1;c++}return c};
// a sign b, or 0 when the result is not a whole number above 0
function calc(a,o,b){const v=o==="+"?a+b:o==="-"?a-b:o==="*"?a*b:a%b?0:a/b;return v>0&&Number.isSafeInteger(v)?v:0}
// Every value a subset of the numbers can make. R[mask]: value -> {w: number of ways, a, b: the two parts, x, y: their values, o: sign}
function reach(N,ops,max){const n=N.length,R=[];max=max||n;
  for(let m=1;m<1<<n;m++){const k=pc(m);if(k>max)continue;const M=R[m]=new Map();if(k===1){M.set(N[31-Math.clz32(m)],{w:1});continue}
    const put=(v,w,a,b,x,y,o)=>{if(v>CAP)return;const e=M.get(v);if(e)e.w+=w;else M.set(v,{w,a,b,x,y,o})};
    for(let a=(m-1)&m;a;a=(a-1)&m){const b=m^a;if(a<b)continue;
      for(const[x,p]of R[a])for(const[y,q]of R[b]){const w=p.w*q.w,h=x>y,A=h?a:b,B=h?b:a,X=h?x:y,Y=h?y:x;
        if(ops.includes("+"))put(X+Y,w,A,B,X,Y,"+");
        if(X>Y&&ops.includes("-"))put(X-Y,w,A,B,X,Y,"-");
        // Multiplying or dividing by 1 only wastes a number, but it is allowed and "Alle Zahlen" may need it
        if(ops.includes("*"))put(X*Y,w,A,B,X,Y,"*");
        if(ops.includes("/")&&X%Y===0)put(X/Y,w,A,B,X,Y,"/")}}}
  return R}
// Steps that make value v from the numbers in mask m
function path(R,m,v,out){out=out||[];const e=R[m].get(v);if(!e.o)return out;path(R,e.a,e.x,out);path(R,e.b,e.y,out);out.push([e.x,e.o,e.y,v]);return out}
// Fewest numbers that make v: {k, m, w: ways with that many numbers}; null if none
function fewest(R,v){let k=99,m=0,w=0;for(let i=1;i<R.length;i++){const e=R[i]&&R[i].get(v);if(!e)continue;const c=pc(i);if(c<k){k=c;m=i;w=e.w}else if(c===k)w+=e.w}return m?{k,m,w}:null}

// ---- Search from any position (hints) ----
// L: numbers still there, T: open targets, c: {ops, chain: a reached target is a number again and the order counts, all: every number is needed, max: steps left, bud: how often each sign may still be used}
// Returns the steps or null. For many numbers only short ways are tried, so null does not prove that there is none.
function solve(L,T,c){if(!T.length)return c.all&&L.length?null:[];
  if(c.bud)return solveBud(L,T,c);
  const n=L.length;if(!n)return null;const lim=c.all&&T.length===1?n:n>9?3:n>7?4:n>6?5:n;if(c.all&&T.length===1&&n>7)return null;
  const R=reach(L,c.ops,lim),end=Date.now()+700;
  const go=(R,L,free,T,left)=>{if(!T.length)return c.all&&free?null:[];const t=T[0],C=[];
    for(let m=1;m<R.length;m++)if(R[m]&&(m&free)===m&&R[m].has(t)&&(!c.all||T.length>1||m===free))C.push([pc(m),m]);
    C.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    for(const[k,m]of C.slice(0,60)){if(k-1>left||Date.now()>end)return null;const st=path(R,m,t);let r;
      if(c.chain){if(T.length===1)return st;const Q=L.filter((_,i)=>!(m>>i&1));Q.push(t);const q=Q.length;r=go(reach(Q,c.ops,q>9?3:q>7?4:q>6?5:q),Q,(1<<q)-1,T.slice(1),left-k+1)}
      else r=go(R,L,free&~m,T.slice(1),left-k+1);
      if(r)return st.concat(r)}
    return null};
  return go(R,L,(1<<n)-1,T,c.max===undefined?99:c.max)}
// Signs that may be used only a few times: plain search, shortest way first; only for one target and up to six numbers
function solveBud(L,T,c){if(T.length>1||L.length>6)return null;const t=T[0],end=Date.now()+700;
  const go=(L,B,d,st)=>{if(L.includes(t))return st;if(!d||Date.now()>end)return null;
    for(let i=0;i<L.length;i++)for(let j=0;j<L.length;j++){if(i===j)continue;const a=L[i],b=L[j];if(a<b)continue;
      for(const o of OPS){if(!B[o]||(a===b&&i>j))continue;const v=calc(a,o,b);if(!v||(b===1&&(o==="*"||o==="/")))continue;
        const Q=L.filter((_,k)=>k!==i&&k!==j);Q.push(v);const r=go(Q,Object.assign({},B,{[o]:B[o]-1}),d-1,st.concat([[a,o,b,v]]));if(r)return r}}
    return null};
  for(let d=1;d<=4&&d<L.length;d++){const r=go(L,c.bud,d,[]);if(r)return r}return null}

// ---- "Prüfen": can the targets still be reached? ----
// Exact, unlike solve(). Numbers in groups of up to 4 are worked out completely, larger groups are searched backwards from the target.
// L, T, c as in solve(); in a chain T holds the targets that were not calculated yet, with all every target, and max is the number of steps left.
// {each: [...], all}: true, false, or null when the time was not enough. In a chain each[j] means: all targets up to j, together
const TOP=9999999;
function can(L,T,c){const end=Date.now()+(c.ms||1500),PS=new Map(),B=c.bud,lim=c.max===undefined?99:c.max;let tick=0;
  const late=()=>{if(!(++tick&1023)&&Date.now()>end)throw late},one=o=>B?1<<4*OPS.indexOf(o):0,bl=B?[...OPS].map(o=>Math.max(0,B[o])):0;
  // How often each sign was used, 4 bits per sign; without a limit always 0
  const fits=k=>!B||bl.every((b,i)=>(k>>4*i&15)<=b),op=[...OPS].map(o=>c.ops.includes(o)?one(o):-1),NONE=new Set();
  function pool(L){const key=L.slice().sort((a,b)=>a-b).join();let Q=PS.get(key);if(Q)return Q;L=key.split(",").map(Number);const F=[],M=new Map(),n=L.length;
    // Every value of the numbers in m with the signs it takes
    const full=m=>{if(F[m])return F[m];const R=new Map();if(!(m&(m-1)))R.set(L[31-Math.clz32(m)],new Set([0]));
      else{const put=(v,p,q,o)=>{if(op[o]<0||v>TOP)return;let e=R.get(v);for(const i of p)for(const j of q){const k=i+j+op[o];if(fits(k)){if(!e)R.set(v,e=new Set());e.add(k)}}};
        for(let a=(m-1)&m;a;a=(a-1)&m){const b=m^a;if(a<b)continue;for(const[x,p]of full(a)){late();for(const[y,q]of full(b)){put(x+y,p,q,0);if(x!==y)put(Math.abs(x-y),p,q,1);put(x*y,p,q,2);if(x%y===0)put(x/y,p,q,3);else if(y%x===0)put(y/x,p,q,3)}}}}
      return F[m]=R};
    // Signs with which exactly the numbers in m make t
    const get=(m,t)=>{const k=pc(m);if(k<5)return full(m).get(t)||NONE;const id=m+":"+t;let r=M.get(id);if(r)return r;r=new Set();
      const S=[];for(let b=(m-1)&m;b;b=(b-1)&m){const q=pc(b);if(q*2<k||q*2===k&&b<(m^b))S.push([q,b])}S.sort((a,b)=>a[0]-b[0]);
      go:for(const[,b]of S){const a=m^b;for(const[y,q]of full(b)){const tr=(x,o)=>{late();if(op[o]<0||x<1||x>TOP||!Number.isInteger(x))return false;for(const i of get(a,x))for(const j of q){const u=i+j+op[o];if(fits(u)){r.add(u);if(!B)return true}}return false};
        if(tr(t-y,0)||tr(t+y,1)||tr(y-t,1)||tr(t/y,2)||tr(t*y,3)||tr(y/t,3))break go}}
      M.set(id,r);return r};
    const all=[];for(let m=1;m<1<<n;m++)all.push(m);all.sort((a,b)=>pc(a)-pc(b)||a-b);
    Q={key,L:L,n,get,all};PS.set(key,Q);return Q}
  // Separate groups for all targets. mx: largest group that is tried
  function split(Q,T,mx){const bad=new Set(),rec=(j,free,left,used)=>{if(j===T.length)return!c.all||!free;const id=j+":"+free+":"+left+":"+used;if(bad.has(id))return false;const last=c.all&&j===T.length-1;
      for(const m of last?[free]:Q.all){late();const k=pc(m);if(k>mx||k-1>left)break;if((m&free)!==m||!c.all&&k<2)continue;
        for(const u of Q.get(m,T[j]))if(fits(used+u)&&rec(j+1,free&~m,left-k+1,used+u))return true}
      bad.add(id);return false};return rec(0,(1<<Q.n)-1,lim,0)}
  // A chain: every target that was calculated is a number again. The order is free, because a later target counts as soon as the ones before it are there
  function link(L,T,mx,any){const bad=new Set(),rec=(L,T)=>{if(!T.length)return true;const Q=pool(L),id=Q.key+"|"+T;if(bad.has(id))return false;
      for(const t of any?T:[T[0]])for(const m of Q.all){late();const k=pc(m);if(k>mx)break;if(k<2||!Q.get(m,t).size)continue;if(rec(Q.L.filter((_,i)=>!(m>>i&1)).concat(t),T.filter(x=>x!==t)))return true}
      bad.add(id);return false};return rec(L,T)}
  // Small groups first: with many numbers left they nearly always do
  const ask=f=>{try{return f()}catch(e){if(e!==late)throw e;return null}},n=L.length;
  if(!T.length)return{each:[],all:c.all?!n:true};
  if(!n)return{each:T.map(()=>false),all:false};
  if(c.chain){const each=T.map(()=>false);let r=null;const f=T=>ask(()=>link(L,T,3)||n>4&&link(L,T,4)||link(L,T,99,true));
    r=f(T);if(r)return{each:T.map(()=>true),all:true};for(let j=0;j<T.length-1;j++){each[j]=f(T.slice(0,j+1));if(!each[j])return{each,all:each[j]===null?null:false}}each[T.length-1]=r;return{each,all:r}}
  const Q=pool(L),r=ask(()=>split(Q,T,4)||n>4&&split(Q,T,99));if(r)return{each:T.map(()=>true),all:true};
  const spare=c.all?T.length-1:0,each=T.map(t=>ask(()=>{for(const m of Q.all){late();const k=pc(m);if(k-1>lim||k>n-spare)break;if((k>1||c.all)&&Q.get(m,t).size)return true}return false}));
  return{each,all:each.includes(false)?false:r}}

// ---- Zeichen setzen ----
// Value of a row of numbers with signs, multiplication and division first
function evalRow(N,S){let s=0,c=N[0],g=1;for(let i=0;i<S.length;i++){const b=N[i+1];if(S[i]==="*")c*=b;else if(S[i]==="/")c/=b;else{s+=g*c;g=S[i]==="+"?1:-1;c=b}}const v=s+g*c;return Math.abs(v-Math.round(v))<1e-9?Math.round(v):v}

// ---- Generator ----
// Numbers per target and the numbers from 25, 50, 75, 100 per size
const SIZE={klein:{parts:[4],big:0},mittel:{parts:[6],big:1},gross:{parts:[4,5],big:2},mega:{parts:[4,4,4],big:3}};
const CHAIN={klein:[2,2],mittel:[2,2,2],gross:[2,2,2,3],mega:[2,2,2,3,3]};
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function numbers(n,big,r){const S=[],B=shuffle([25,50,75,100],r);for(let i=1;i<=10;i++)S.push(i,i);shuffle(S,r);return B.slice(0,big).concat(S.slice(0,n-big))}
// Smallest and largest target per level
const RANGE={klein:[[10,60],[10,99],[20,200]],other:[[30,250],[100,600],[100,999]],same:[[10,99],[10,300],[10,999]]};
// A way is dull when it multiplies or divides by 1 or only uses one kind of sign
const dull=(st,n)=>st.some(s=>s[2]===1&&(s[1]==="*"||s[1]==="/"))||n>1&&st.length>1&&new Set(st.map(s=>s[1])).size<2;
// One target from the numbers N: {t, st, k}. lv 1 to 3 sets how many numbers it takes at least
function target(N,lv,o,r){const n=N.length,R=reach(N,o.ops),rg=(o.same?RANGE.same:n===4&&!o.big?RANGE.klein:RANGE.other)[lv-1],C=[];
  const need=o.all?[n,n]:n===4?[[2,3],[3,4],[4,4]][lv-1]:n===5?[[3,3],[4,4],[4,5]][lv-1]:[[3,3],[4,4],[5,6]][lv-1];
  const full=(1<<n)-1,seen=new Map();for(let m=1;m<=full;m++)for(const[v,e]of R[m]){if(v<rg[0]||v>rg[1]||N.includes(v))continue;const k=pc(m),s=seen.get(v);if(!s||k<s.k)seen.set(v,{k,m,w:e.w});else if(k===s.k)s.w+=e.w}
  if(o.all){for(const[v,e]of R[full])if(v>=rg[0]&&v<=rg[1]&&!N.includes(v))C.push([v,e.w,full]);if(!C.length)return null;C.sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
    // Many ways = easy. The rare ones need every number for themselves
    const q=C.length,s=lv===1?C.slice(0,Math.ceil(q*.15)):lv===2?C.slice(Math.floor(q*.25),Math.ceil(q*.55)):C.slice(Math.floor(q*.65));C.length=0;C.push(...s)}
  else for(const[v,s]of seen)if(s.k>=need[0]&&s.k<=need[1]&&(n>4||lv===1||o.same||(lv===2?s.w>1||s.k===3:s.w<=6)))C.push([v,s.w,s.m]);
  for(let i=0;i<12&&C.length;i++){const[v,,m]=C.splice(Math.floor(r()*C.length),1)[0],st=path(R,m,v);if(!dull(st,o.same?1:2))return{t:v,st,k:pc(m)}}return null}
// Every sign at most once: calculate forwards with a random order of the signs
function once(N,lv,r){const L=shuffle(N.slice(),r).map(v=>v),S=shuffle([...OPS],r).slice(0,Math.min(4,N.length-1,lv+1)),st=[];let c=L.pop();
  for(const o of S){const b=L.pop();if(b===undefined)return null;const[x,y]=c>=b?[c,b]:[b,c],v=calc(x,o,y);if(!v||y===1&&(o==="*"||o==="/"))return null;st.push([x,o,y,v]);c=v}
  return{t:c,st,k:S.length+1}}
// Is step x the last one of its target?
function done(P,x){let j=0;for(const s of P.sol){const e=s[3]===P.T[j];if(e)j++;if(s===x)return e}return false}
function tryOne(z,lv,mode,r){const S=SIZE[z],P={mode};
  if(mode==="zeichen"){const parts=z==="gross"?[4,5]:S.parts;P.rows=parts;P.N=[];P.T=[];P.sg=[];
    for(const n of parts){let ok=null;for(let q=0;q<300&&!ok;q++){const N=numbers(n,0,r),al=lv===1?"+-*":OPS,G=[];let last="";
        if(N.includes(1))continue;for(let i=1;i<n;i++)G.push(al[Math.floor(r()*al.length)]);
        if(new Set(G).size<Math.min(n-1,lv===1?2:3))continue;const v=evalRow(N,G);if(!Number.isInteger(v)||v<(lv===1?5:10)||v>(lv===1?120:lv===2?300:999))continue;
        // Every division inside a product has to come out even
        let c=N[0],even=true;G.forEach((o,i)=>{if(o==="*")c*=N[i+1];else if(o==="/"){if(c%N[i+1])even=false;c/=N[i+1]}else c=N[i+1]});if(!even)continue;
        if(lv===3){let w=0;for(let m=0;m<4**(n-1);m++){const H=[];for(let i=0,x=m;i<n-1;i++,x>>=2)H.push(OPS[x&3]);if(evalRow(N,H)===v&&++w>1)break}if(w>1)continue}
        ok=[N,G,v]}
      if(!ok||P.T.includes(ok[2]))return null;P.N.push(...ok[0]);P.sg.push(...ok[1]);P.T.push(ok[2])}
    return P}
  if(mode==="kette"){const parts=CHAIN[z],n=parts.reduce((a,b)=>a+b),N=numbers(n,S.big,r);let i=0,prev=0;P.N=N.slice();shuffle(N,r);P.T=[];P.sol=[];
    for(let j=0;j<parts.length;j++){const L=N.slice(i,i+parts[j]).concat(prev?[prev]:[]);i+=parts[j];const R=reach(L,OPS),f=(1<<L.length)-1,C=[],hi=lv===1?150:lv===2?500:999;
      for(const v of R[f].keys())if(v>=10&&v<=hi&&!P.N.includes(v)&&!P.T.includes(v))C.push(v);C.sort((a,b)=>a-b);let st=null;
      for(let q=0;q<10&&C.length&&!st;q++){const v=C.splice(Math.floor(r()*C.length),1)[0],s=path(R,f,v);
        // Easy: only steps with small results
        if(!dull(s,1)&&!(lv===1&&s.some(x=>x[3]>300)))st=[v,s]}
      if(!st)return null;P.T.push(st[0]);P.sol.push(...st[1]);prev=st[0]}
    // No result on the way may already be a later target
    return P.sol.filter(s=>P.T.includes(s[3])).length===P.T.length?P:null}
  const same=mode==="gleich",no=mode==="sperr"?"+-*"[Math.floor(r()*3)]:"",ops=OPS.replace(no,""),n=S.parts.reduce((a,b)=>a+b);
  const N=same?Array(n).fill(2+Math.floor(r()*8)):numbers(n,S.big,r),Q=same?N:shuffle(N.slice(),r);P.N=N;P.T=[];P.sol=[];if(no)P.no=no;
  let i=0,steps=0;const ks=[];for(const k of S.parts){const L=Q.slice(i,i+k);i+=k;
    const g=mode==="einmal"?once(L,lv,r):target(L,lv,{ops,all:mode==="alle",same,big:L.some(v=>v>10)},r);
    if(!g||P.T.includes(g.t)||N.includes(g.t))return null;
    if(mode==="einmal"&&(g.t<10||g.t>999))return null;
    P.T.push(g.t);P.sol.push(...g.st);ks.push(g.k);steps+=g.st.length}
  // No result on the way may already be a target: it would be ticked off too early
  if(mode!=="alle"&&P.sol.some(x=>P.T.includes(x[3])&&!done(P,x)))return null;
  // Several targets: with all numbers to choose from it must not get easier than planned
  if(S.parts.length>1&&!same&&mode!=="alle"&&mode!=="einmal"&&lv>1){const mk=Math.min(...ks)-1;if(mk>1){const R=reach(N,ops,Math.min(3,mk));for(let j=0;j<ks.length;j++){const f=fewest(R,P.T[j]);if(f&&f.k<Math.min(4,ks[j]))return null}}}
  if(mode==="kurz"){P.max=steps;
    // Really the fewest steps: no target can be made with fewer numbers
    const R=reach(N,OPS,Math.min(n,Math.max(...ks)-1)||1);for(let j=0;j<ks.length;j++){const f=fewest(R,P.T[j]);if(f&&f.k<ks[j])return null}}
  return P}
// Always the same puzzle for the same seed: the number of attempts counts, not the time
function generate(z,lv,mode,seed){const r=rng(seed==null?Math.random()*2**32:seed);for(let i=0;i<4000;i++){const p=tryOne(z,lv,mode==="tag"||mode==="zeit"?"classic":mode,r);if(p){p.mode=mode;return p}}return null}
return{OPS,rng,calc,reach,path,fewest,solve,can,evalRow,generate,SIZE}})();
return ZielCore},
skyline:()=>{// SkyCore: Skyline puzzles. Heights are bit masks (bit h = height h, bit 0 = park/square without a house).
// A line is a street: its cells, the number seen from its start (a) and from its end (b), null = no number.
var SK=(function(){"use strict";
function rng(seed){let a=seed>>>0;return function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const shuf=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},pc=m=>{let k=0;for(;m;m&=m-1)k++;return k};
// What is seen: count or sum of the floors; equal heights hide each other
function see(v,mode){let b=0,k=0;for(const h of v)if(h>b){b=h;k+=mode==="stock"?h:1}return k}
const rev=a=>a.slice().reverse();
// Board: cells (hexagons: axial), lines and the places of the numbers
function board(mode,N){const L=[],P=[];let n;
  if(mode==="hex"){const R=(N-1)/2,id={};for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++)if(Math.abs(x+y)<=R){id[x+","+y]=P.length;P.push([x+y/2,y*.866,x,y])}n=P.length;
    for(const[dx,dy]of[[1,0],[0,1],[-1,1]])for(let i=0;i<n;i++){let[,,x,y]=P[i];if(id[(x-dx)+","+(y-dy)]!==undefined)continue;const c=[];while(id[x+","+y]!==undefined){c.push(id[x+","+y]);x+=dx;y+=dy}L.push({c,d:[dx+dy/2,dy*.866]})}}
  else{n=N*N;for(let i=0;i<n;i++)P.push([i%N,i/N|0]);const q=[...Array(N).keys()];
    for(const y of q)L.push({c:q.map(x=>y*N+x),d:[1,0],row:1});for(const x of q)L.push({c:q.map(y=>y*N+x),d:[0,1]});
    if(mode==="diag"){L.push({c:q.map(x=>x*N+x),d:[1,1],dg:1});L.push({c:q.map(x=>x*N+N-1-x),d:[-1,1],dg:1})}}
  const of=P.map(()=>[]);L.forEach((l,k)=>l.c.forEach(i=>of[i].push(k)));return{n,N,P,L,of}}
// Highest house: parks and squares take one place of a street, free heights stop at 3, 4 or 5 and equal ones never stand side by side
const top=(mode,N)=>mode==="park"||mode==="platz"?N-1:mode==="frei"?(N<5?3:N<7?4:5):N;
function solution(mode,N,r){const B=board(mode,N),M=top(mode,N),free=mode==="frei",v=new Array(B.n).fill(-1),lo=mode==="park"||mode==="platz"?0:1;
  if(free){for(let i=0;i<v.length;i++)do v[i]=1+Math.floor(r()*M);while((i%N&&v[i]===v[i-1])||(i>=N&&v[i]===v[i-N]));return v}
  let st=0;const used=B.L.map(()=>0);
  function go(){if(++st>60000)return false;let bi=-1,bm=0,bk=99;for(let i=0;i<B.n;i++)if(v[i]<0){let m=0;for(const k of B.of[i])m|=used[k];m=~m&((1<<M+1)-1)&~(lo?1:0);const k=pc(m);if(k<bk){bk=k;bi=i;bm=m}if(!k)return false}
    if(bi<0)return true;const o=[];for(let h=0;h<=M;h++)if(bm>>h&1)o.push(h);for(const h of shuf(o,r)){v[bi]=h;for(const k of B.of[bi])used[k]|=1<<h;if(go())return true;v[bi]=-1;for(const k of B.of[bi])used[k]&=~(1<<h)}return false}
  for(let t=0;t<200;t++){st=0;v.fill(-1);used.fill(0);if(go())return v}return null}
// ---- Logic: every step can be explained, nothing is guessed ----
// All ways to fill one street with the notes; use: 1 = start number, 2 = end number, 3 = both
function line(p,B,k,cd,use){const l=B.L[k],c=l.c,m=c.length,a=use&1?p.a[k]:null,b=use&2?p.b[k]:null,md=p.mode,perm=md!=="frei",sun=md==="sonne"&&l.row,o=new Array(m).fill(0),v=new Array(m);let cnt=0;
  const okEnd=()=>{if(md==="platz"){const z=v.indexOf(0);return(a==null||see(rev(v.slice(0,z)))===a)&&(b==null||see(v.slice(z+1))===b)}
    if(md==="luege"&&p.a[k]!=null&&p.b[k]!=null)return(see(v)===p.a[k])!==(see(rev(v))===p.b[k]);
    if(md==="frei")return(a==null||see(v)===a)&&(b==null||v.reduce((x,y)=>x+y)===b);
    return(a==null||see(v,md)===a)&&(b==null||see(rev(v),md)===b)};
  const cap=md==="platz"||md==="luege"?null:a;
  (function go(i,u,hi,s){if(i===m){if(okEnd()){cnt++;for(let j=0;j<m;j++)o[j]|=1<<v[j]}return}
    for(let x=cd[c[i]]&(perm?~u:-1);x;x&=x-1){const h=31-Math.clz32(x&-x),up=h>hi;if(sun&&h&&up!==!!p.lit[c[i]])continue;if(!perm&&i&&v[i-1]===h)continue;const s2=up?s+(md==="stock"?h:1):s;if(cap!=null&&s2>cap)continue;v[i]=h;go(i+1,u|1<<h,up?h:hi,s2)}})(0,0,0,0);
  return cnt?o:null}
// lv 1: one number at a time and the notes of its street, only streets with few open cells or a clear bound; 2: one number at a time; 3: both numbers of a street together, and rows against columns
function logic(p,lv,part){const B=p.B||(p.B=board(p.mode,p.N)),M=top(p.mode,p.N),full=(1<<M+1)-2,cd=new Array(B.n).fill(p.mode==="park"?full|1:full),perm=p.mode!=="frei";
  if(p.mode==="platz")p.sol.forEach((h,i)=>{if(!h)cd[i]=1});for(const i of p.giv||[])cd[i]=1<<p.sol[i];
  const set=(i,m)=>{if((cd[i]&m)!==cd[i]){cd[i]&=m;return true}return false};let steps=0;
  // First bounds
  if(["classic","diag","park","luege"].includes(p.mode)&&p.mode!=="luege")B.L.forEach((l,k)=>{for(const[q,c]of[[p.a[k],l.c],[p.b[k],rev(l.c)]])if(q!=null&&p.mode!=="park")c.forEach((i,d)=>set(i,(1<<Math.min(M,M-q+1+d)+1)-1))});
  for(let go=true;go;){go=false;
    if(perm)for(const l of B.L)for(const i of l.c)if(pc(cd[i])===1)for(const j of l.c)if(j!==i&&set(j,~cd[i]))go=true;
    if(perm)for(const l of B.L)if(l.c.length===M+(["park","platz"].includes(p.mode)?1:0))for(let h=0;h<=M;h++){const w=l.c.filter(i=>cd[i]>>h&1);if(w.length===1&&set(w[0],1<<h))go=true}
    if(go)continue;
    for(let k=0;k<B.L.length;k++){const c=B.L[k].c,op=c.filter(i=>pc(cd[i])>1).length;if(!op||lv===1&&op>(p.N<5?3:p.N<7?4:5)-(p.mode==="platz"?1:0))continue;
      for(const u of lv<3&&p.mode!=="platz"?[1,2]:[3]){if((u&1?p.a[k]:null)==null&&(u&2?p.b[k]:null)==null&&p.mode!=="sonne"&&p.mode!=="luege")continue;const o=line(p,B,k,cd,u);if(!o)return part?null:-1;c.forEach((i,j)=>{if(set(i,o[j]))go=true})}}
    if(go||lv<3||!perm||p.mode==="hex")continue;
    // A height with the same two places in two rows is gone from the rest of both columns (and the other way round)
    for(const w of[0,p.N])for(let h=0;h<=M;h++)for(let a=0;a<p.N;a++)for(let b=a+1;b<p.N;b++){const f=k=>B.L[w+k].c.map((i,j)=>cd[i]>>h&1?j:-1).filter(j=>j>=0),x=f(a),y=f(b);if(x.length===2&&x.join()===y.join())for(const j of x)B.L[(w?0:p.N)+j].c.forEach((i,q)=>{if(q!==a&&q!==b&&set(i,~(1<<h)))go=true})}}
  if(part)return cd;return cd.reduce((s,m)=>s+pc(m)-1,0)}
// Without notes (Jo, 2026-12-31: the puzzles were too hard): only the houses that stand count, and every step is one look at one street. Gives the number of open cells left.
// lv 1: streets with at most two open cells, or a number that says it all (1 or every house); 2: at most three open cells, also both numbers of a street together
function plain(p,lv){const B=p.B,md=p.mode,M=top(md,p.N),v=new Array(B.n).fill(-1),both=md==="platz"||md==="luege",whole=M+(md==="park"||md==="platz"?1:0);for(const i of p.giv)v[i]=p.sol[i];if(md==="platz")p.sol.forEach((h,i)=>{if(!h)v[i]=0});
  let open=v.filter(x=>x<0).length;const put=(i,m)=>{if(v[i]<0&&pc(m)===1){v[i]=31-Math.clz32(m);open--;return true}return false};
  for(let go=true;go&&open;){go=false;let cd=free(p,v);for(let i=0;i<B.n;i++)if(put(i,cd[i]))go=true;if(go)continue;
    if(md!=="frei"){for(const l of B.L)if(l.c.length===whole)for(let h=0;h<=M;h++){const w=l.c.filter(i=>cd[i]>>h&1);if(w.length===1&&put(w[0],1<<h))go=true}if(go)continue}
    const full=cd.map((m,i)=>v[i]>=0?1<<v[i]:m||1);
    for(const u of both?[3]:lv>1?[1,2,3]:[1,2]){for(let k=0;k<B.L.length;k++){const c=B.L[k].c,op=c.filter(i=>v[i]<0).length;if(!op)continue;const a=u&1?p.a[k]:null,b=u&2?p.b[k]:null;if(a==null&&b==null&&md!=="sonne")continue;
        if(op>lv+1&&!(["classic","diag"].includes(md)&&(a===1||b===1||a===M||b===M)))continue;
        const o=line(p,B,k,full,u);if(o)c.forEach((i,j)=>{if(cd[i]&&put(i,o[j]))go=true});if(go)break}if(go)break}}
  return open}
// The three levels: at most two open cells in a street, at most three, with notes (one number at a time)
const left=(p,lv)=>lv<3?plain(p,lv):logic(p,p.N>7?1:2);
function numbers(p){const B=p.B;p.a=[];p.b=[];B.L.forEach((l,k)=>{const v=l.c.map(i=>p.sol[i]);
  if(p.mode==="platz"){const z=v.indexOf(0);p.a.push(z?see(rev(v.slice(0,z))):null);p.b.push(z<v.length-1?see(v.slice(z+1)):null)}
  else if(p.mode==="sonne"&&l.row){p.a.push(null);p.b.push(null)}
  else{p.a.push(see(v,p.mode));p.b.push(p.mode==="frei"?v.reduce((x,y)=>x+y):see(rev(v),p.mode))}});
  if(p.mode==="sonne"){p.lit=[];for(const l of B.L)if(l.row){let b=0;for(const i of l.c){p.lit[i]=p.sol[i]>b;b=Math.max(b,p.sol[i])}}}
}
function generate(mode,N,lv,seed,ms){const m0=mode==="daily"?"classic":mode,r=rng(seed),T0=Date.now();ms=ms||20000;let best=null;
  for(let t=0;t<400&&Date.now()-T0<ms;t++){const sol=solution(m0,N,r);if(!sol)return null;const p={mode:m0,N,sol,giv:[]};p.B=board(m0,N);numbers(p);
    if(m0==="luege")p.B.L.forEach((l,k)=>{const s=r()<.5?"a":"b",o=p[s][k];const w=[-1,1,-1,1,2,-2].map(d=>o+d).filter(x=>x>0&&x<=N&&x!==o);p[s][k]=w[Math.floor(r()*2)%w.length];(p.wrong=p.wrong||[]).push(s)});
    const ord=shuf([...Array(p.B.n).keys()].filter(i=>sol[i]>0||m0==="park"),r);let g=0;
    while(left(p,lv)!==0){if(g>=ord.length)break;p.giv.push(ord[g++])}
    if(p.giv.length>p.B.n*(m0==="frei"?(lv===1?.42:.36):lv===1?.5:lv===2?.42:p.N>7?.27:.22))continue;
    // Take away what is not needed: first given houses, then numbers
    for(const i of p.giv.slice()){const o=p.giv;p.giv=o.filter(x=>x!==i);if(left(p,lv)!==0)p.giv=o}
    const cl=shuf(p.B.L.flatMap((_,k)=>[["a",k],["b",k]]),r),keep=lv===1?.7:lv===2?.45:.25;let kn=0;
    if(m0!=="luege")for(const[s,k]of cl)if(p[s][k]!=null){if(r()<keep){kn++;continue}const o=p[s][k];p[s][k]=null;if(left(p,lv)!==0){p[s][k]=o;kn++}}
    if(lv>1&&left(p,lv-1)===0){best=best||p;continue}
    p.lv=lv;return p}
  return best}
// ---- Storing: a puzzle as short text (heights ; given cells ; numbers at the starts ; at the ends) and back ----
const C64="0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_",cn=a=>a.map(x=>x==null?".":C64[x]).join(""),nc=t=>[...t].map(c=>c==="."?null:C64.indexOf(c));
const pack=p=>[p.sol.join(""),p.giv.slice().sort((a,b)=>a-b).map(i=>C64[i]).join(""),cn(p.a),cn(p.b)].join(";");
function unpack(mode,N,t){const[s,g,a,b]=t.split(";"),p={mode,N,sol:[...s].map(Number),giv:[...g].map(c=>C64.indexOf(c))};p.B=board(mode,N);if(p.sol.length!==p.B.n)throw 0;numbers(p);p.a=nc(a);p.b=nc(b);if(p.a.length!==p.B.L.length||p.b.length!==p.B.L.length)throw 0;return p}
// The same puzzle turned or mirrored: q bit 0 = left and right, bit 1 = top and bottom, bit 2 = rows and columns. Square boards only.
// The morning sun always rises on the left, so there only top and bottom may change places
function turn(p,q){if(p.mode==="sonne")q&=2;const N=p.N,B=p.B,old=i=>{let x=i%N,y=i/N|0;if(q&1)x=N-1-x;if(q&2)y=N-1-y;if(q&4)[x,y]=[y,x];return y*N+x},o={mode:p.mode,N,B,sol:p.sol.map((_,i)=>p.sol[old(i)]),giv:[]};
  for(let i=0;i<N*N;i++)if(p.giv.includes(old(i)))o.giv.push(i);numbers(o);const at=new Map();B.L.forEach((l,k)=>{at.set(l.c.join(),[k,0]);at.set(rev(l.c).join(),[k,1])});
  o.a=[];o.b=[];B.L.forEach(l=>{const[k,r]=at.get(l.c.map(old).join());o.a.push(r?p.b[k]:p.a[k]);o.b.push(r?p.a[k]:p.b[k])});if(p.lv)o.lv=p.lv;return o}
// ---- For the game: v[i] = height, 0 = park, -1 = open ----
// Heights a cell can still take when only the rule "every height once in a street" counts (free heights: not beside an equal one)
function free(p,v){const B=p.B,M=top(p.mode,p.N),all=(1<<M+1)-(p.mode==="park"?1:2),o=new Array(B.n).fill(0);
  for(let i=0;i<B.n;i++){if(v[i]>=0||(p.mode==="platz"&&!p.sol[i]))continue;let m=all;for(const k of B.of[i]){const c=B.L[k].c;if(p.mode==="frei"){const j=c.indexOf(i);for(const q of[c[j-1],c[j+1]])if(q!==undefined&&v[q]>=0)m&=~(1<<v[q])}else for(const j of c)if(v[j]>=0)m&=~(1<<v[j])}o[i]=m}return o}
// The next house that can be found from here, and why: only one height left, only one place in the street, one number at the edge, or several streets together
function next(p,v){const B=p.B,M=top(p.mode,p.N),cd=free(p,v),bit=m=>31-Math.clz32(m);
  for(let i=0;i<B.n;i++)if(v[i]<0&&pc(cd[i])===1)return{i,h:bit(cd[i]),how:"one"};
  if(p.mode!=="frei")for(let k=0;k<B.L.length;k++){const l=B.L[k];if(l.c.length!==M+(p.mode==="park"||p.mode==="platz"?1:0))continue;for(let h=0;h<=M;h++){const w=l.c.filter(i=>cd[i]>>h&1);if(w.length===1)return{i:w[0],h,how:"place",k}}}
  const full=cd.map((m,i)=>v[i]>=0?1<<v[i]:m||1);
  for(const u of p.mode==="platz"||p.mode==="luege"?[3]:[1,2,3])for(let k=0;k<B.L.length;k++){const c=B.L[k].c;if(u===3?p.a[k]==null&&p.b[k]==null&&p.mode!=="sonne":(u===1?p.a:p.b)[k]==null)continue;const o=line(p,B,k,full,u);if(!o)continue;for(let j=0;j<c.length;j++)if(cd[c[j]]&&pc(o[j])===1)return{i:c[j],h:bit(o[j]),how:"edge",k,u}}
  const q={mode:p.mode,N:p.N,B,sol:p.sol,a:p.a,b:p.b,lit:p.lit,giv:[]};for(let i=0;i<B.n;i++)if(v[i]>=0)q.giv.push(i);
  const o=logic(q,3,true);if(o)for(let i=0;i<B.n;i++)if(cd[i]&&pc(o[i])===1)return{i,h:bit(o[i]),how:"more"};return null}
// What is wrong on the board: cells (c) and numbers at the edge (e: line and "a" or "b"), and the numbers that are done (d)
function check(p,v){const B=p.B,md=p.mode,c=new Set(),e=new Set(),d=new Set();
  B.L.forEach((l,k)=>{const w=l.c.map(i=>v[i]),n=w.length;
    if(md==="frei"){for(let j=1;j<n;j++)if(w[j]>=0&&w[j]===w[j-1]){c.add(l.c[j]);c.add(l.c[j-1])}}
    else for(let j=0;j<n;j++)if(w[j]>=0&&!(md==="platz"&&w[j]===0))for(let q=0;q<j;q++)if(w[q]===w[j]){c.add(l.c[j]);c.add(l.c[q])}
    if(md==="sonne"&&l.row){let b=0;for(let j=0;j<n&&w[j]>=0;j++){if(w[j]>b!==!!p.lit[l.c[j]])c.add(l.c[j]);b=Math.max(b,w[j])}return}
    if(md==="platz"){const z=l.c.findIndex(i=>!p.sol[i]);for(const[s,q]of[["a",rev(w.slice(0,z))],["b",w.slice(z+1)]])if(p[s][k]!=null&&q.length&&!q.includes(-1))(see(q)===p[s][k]?d:e).add(k+s);return}
    if(w.includes(-1))return;
    if(md==="luege"){if((see(w)===p.a[k])===(see(rev(w))===p.b[k])){e.add(k+"a");e.add(k+"b")}else{d.add(k+"a");d.add(k+"b")}return}
    if(p.a[k]!=null)(see(w,md)===p.a[k]?d:e).add(k+"a");
    if(p.b[k]!=null)((md==="frei"?w.reduce((x,y)=>x+y):see(rev(w),md))===p.b[k]?d:e).add(k+"b")});
  return{c,e,d}}
return{pack,unpack,turn,free,next,check,rng,board,solution,generate,logic,plain,see,top,pc,rev,line}})();
return SK},
michi:()=>{// Michi: puzzles for every game type. A puzzle is a way through all cells, some of its numbers are given.
// Every step of thinned puzzles is checked by a solver that only deduces, so there is exactly one solution and no guessing.
// It is one function so that it can also run in a worker (see makeP in michi.html).
function MIcore(){
const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const D8=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
// Cells and neighbours. hole: set of positions that are not part of the board
function board(m,[W,H],hole){const at=new Map(),P=[],hex=m==='waben';for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!hole||!hole.has(y*W+x)){at.set(x+','+y,P.length);P.push([x,y])}
 const S=m==='schraeg'?D8:m==='springer'?KN:[[1,0],[0,1],[-1,0],[0,-1]],nb=P.map(([x,y])=>{const o=[];
  if(hex){const k=y&1;for(const[a,b]of[[1,0],[-1,0],[k,1],[k-1,1],[k,-1],[k-1,-1]])o.push(at.get((x+a)+','+(y+b)))}
  else if(m==='wegweiser')for(const[a,b]of D8)for(let i=1;i<Math.max(W,H);i++)o.push(at.get((x+a*i)+','+(y+b*i)));
  else for(const[a,b]of S)o.push(at.get(m==='randlos'?((x+a+W)%W)+','+((y+b+H)%H):(x+a)+','+(y+b)));return[...new Set(o.filter(v=>v!==undefined))]});
 return{W,H,P,nb,n:P.length,hex}}
// A way through all cells: grow at the end, otherwise turn a piece around (Posa)
function way(g,r,loop){for(let tr=0;tr<40;tr++){let q=[r()*g.n|0];const s=new Int16Array(g.n).fill(-1);s[q[0]]=0;
  for(let it=0;it<g.n*900;it++){const e=q[q.length-1];const f=g.nb[e].filter(c=>s[c]<0);
   if(q.length===g.n&&(!loop||g.nb[e].includes(q[0]))){if(it>g.n*12)return q}
   if(f.length&&r()<.95){let c=f[r()*f.length|0];s[c]=q.length;q.push(c)}
   else{const c=g.nb[e][r()*g.nb[e].length|0],i=s[c];if(i<0||i>=q.length-2)continue;const t=q.slice(i+1).reverse();q.length=i+1;for(const v of t){s[v]=q.length;q.push(v)}}
   if(r()<.03){q.reverse();q.forEach((c,i)=>s[c]=i)}}}return null}
// The same order in every browser (the daily puzzle must be the same everywhere), so no sort() with random numbers
const mix=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// link[k]: is number k followed by k+1; out[c]: cells the next number may be in, inn[c]: the previous one
function rules(p,g){const n=g.n,ok=p.wall&&p.wall.length?(()=>{const s=new Set(p.wall.map(([a,b])=>a*n+b));return(a,b)=>!s.has(a*n+b)&&!s.has(b*n+a)})():()=>true;
 let out=g.nb.map((l,c)=>l.filter(d=>ok(c,d)));if(p.arr)out=g.nb.map((l,c)=>p.arr[c]===null?[]:l.filter(d=>dir(g,c,d)===p.arr[c]));
 const inn=out.map(()=>[]);out.forEach((l,c)=>l.forEach(d=>inn[d].push(c)));const nx=Array.from({length:n},(_,k)=>k+1<n?k+1:-1);
 if(p.len.length>1){let s=0;for(const l of p.len){s+=l;nx[s-1]=-1}}if(p.loop)nx[n-1]=0;const pv=Array(n).fill(-1);nx.forEach((b,a)=>{if(b>=0)pv[b]=a});return{n,out,inn,nx,pv}}
const dir=(g,c,d)=>{const[x,y]=g.P[c],[a,b]=g.P[d];return D8.findIndex(z=>z[0]===Math.sign(a-x)&&z[1]===Math.sign(b-y))};
function solver(R){const n=R.n,w=(n+31)>>5,bits=l=>{const a=new Uint32Array(w);for(const c of l)a[c>>5]|=1<<(c&31);return a},O=R.out.map(bits),I=R.inn.map(bits),tmp=new Uint32Array(w),on=new Uint32Array(w),tw=new Uint32Array(w);
 const cnt=(A,k)=>{let s=0;for(let i=0;i<w;i++){let v=A[k*w+i];v-=v>>>1&0x55555555;v=(v&0x33333333)+(v>>>2&0x33333333);s+=Math.imul(v+(v>>>4)&0x0F0F0F0F,0x01010101)>>>24}return s};
 const start=cl=>{const A=new Uint32Array(n*w);for(let k=0;k<n;k++)for(let c=0;c<n;c++)A[k*w+(c>>5)]|=1<<(c&31);cl.forEach((c,k)=>{if(c>=0){A.fill(0,k*w,k*w+w);A[k*w+(c>>5)]=1<<(c&31)}});return A};
 // lv 0: for a number only one cell is left. lv 1: also, for a cell only one number is left. false = contradiction
 const step=(A,B,k,j)=>{tmp.fill(0);for(let i=0;i<w;i++){let v=A[j*w+i];while(v){const b=31-Math.clz32(v&-v);v&=v-1;const N=B[i*32+b];for(let q=0;q<w;q++)tmp[q]|=N[q]}}let ch=0,z=0;for(let i=0;i<w;i++){const o=A[k*w+i],v=(o&tmp[i])>>>0;if(v!==o){A[k*w+i]=v;ch=1}z|=v}return z?ch:-1};
 let runs=0;
 const run=(A,lv)=>{runs++;const done=new Uint8Array(n);for(let ch=1;ch;){ch=0;
   for(let k=0;k<n;k++)if(R.pv[k]>=0){const r=step(A,O,k,R.pv[k]);if(r<0)return false;ch|=r}
   for(let k=n-1;k>=0;k--)if(R.nx[k]>=0){const r=step(A,I,k,R.nx[k]);if(r<0)return false;ch|=r}
   for(let k=0;k<n;k++)if(!done[k]&&cnt(A,k)===1){done[k]=1;for(let j=0;j<n;j++)if(j!==k){let z=0;for(let i=0;i<w;i++){const o=A[j*w+i],v=(o&~A[k*w+i])>>>0;if(v!==o){A[j*w+i]=v;ch=1}z|=v}if(!z)return false}}
   if(!lv&&ch)continue;
   on.fill(0);tw.fill(0);for(let k=0;k<n;k++)for(let i=0;i<w;i++){const v=A[k*w+i];tw[i]|=on[i]&v;on[i]|=v}
   for(let c=0;c<n;c++)if(!(on[c>>5]>>>(c&31)&1))return false;
   if(lv)for(let k=0;k<n;k++)for(let i=0;i<w;i++){const u=(A[k*w+i]&~tw[i])>>>0;if(u&&(u!==A[k*w+i]||cnt(A,k)>1)){if(u&(u-1))return false;A.fill(0,k*w,k*w+w);A[k*w+i]=u;ch=1;break}}}
  return true};
 const full=A=>{for(let k=0;k<n;k++)if(cnt(A,k)!==1)return false;return true};
 // lv 2: also try a number in a cell and find the contradiction
 const solve=(cl,lv)=>{const A=start(cl);if(!run(A,Math.min(lv,1)))return null;if(lv<2)return full(A)?A:null;
  for(let ch=1;ch&&!full(A);){ch=0;for(let k=0;k<n&&!ch;k++){const m=cnt(A,k);if(m<2||m>3)continue;for(let c=0;c<n;c++)if(A[k*w+(c>>5)]>>>(c&31)&1){const B=A.slice();B.fill(0,k*w,k*w+w);B[k*w+(c>>5)]=1<<(c&31);if(!run(B,1)){A[k*w+(c>>5)]&=~(1<<(c&31));if(!run(A,1))return null;ch=1;break}}}}return full(A)?A:null};
 return{solve,runs:()=>runs}}
const LV={leicht:0,mittel:1,schwer:2};
// Leicht: with many neighbours the first solver keeps nearly every second number, so these types use the second one and stop at a share of given numbers
const EASY={schraeg:.42,waben:.33,springer:.3};
// How often a player has to think: walks along the known numbers as long as only one cell is free for the next one, and counts how often that ends
function thinks(p,R){const n=R.n,pos=Array(n).fill(-1),free=Array(n).fill(true),put=k=>{pos[k]=p.sv[k];free[p.sv[k]]=false};p.given.forEach(put);
 for(let t=0;;){let did=false,w=-1;for(let k=0;k<n;k++)if(pos[k]<0){const a=R.pv[k],b=R.nx[k],A=a>=0&&pos[a]>=0?R.out[pos[a]].filter(c=>free[c]):null,B=b>=0&&pos[b]>=0?R.inn[pos[b]].filter(c=>free[c]):null;if(!A&&!B)continue;if(w<0)w=k;
   if((A&&B?A.filter(c=>B.includes(c)):A||B).length===1){put(k);did=true}}
  if(!did){if(w<0)return t;t++;put(w)}}}
// Mittel and Schwer: the one of several puzzles that asks for the most thinking; Schwer takes longer in the large sizes, so they get fewer tries
function generate(m,size,level,seed){if(level==='leicht')return make(m,size,level,seed);const c=size[0]*size[1],t=level==='mittel'?3:c<=50?8:c<=70?4:c<=90?2:1;let b=null,v=-1;
 for(let i=0;i<t;i++){const p=make(m,size,level,seed+i*1000003);if(!p)continue;const q=t>1?thinks(p,rules(p,p.g)):0;if(q>v){v=q;b=p}}return b}
function make(m,size,level,seed){const r=rnd(seed*7919+13),[W,H]=size;let hole=null;
 for(let tr=0;tr<60;tr++){
  let g=board(m,size),q=null;
  // Holes: a way through the whole board gets shorter where it makes a U-turn; the two cells of the bend become a hole
  if(m==='luecken'){const w=way(g,r);if(!w)continue;hole=new Set();let t=Math.round(W*H*.07);if(r()<.5)hole.add(w.shift());
   for(const i of mix([...Array(w.length-3).keys()],r)){if(!t)break;const[a,b,c,d]=w.slice(i,i+4);if(a===undefined||b===undefined||c===undefined||d===undefined||!g.nb[a].includes(d))continue;
    if([b,c].some(x=>g.nb[x].some(y=>hole.has(y))))continue;hole.add(b);hole.add(c);w[i+1]=w[i+2]=undefined;t--}
   const o=w.filter(c=>c!==undefined),P=g.P;g=board(m,size,hole);const at=new Map(g.P.map(([x,y],c)=>[y*W+x,c]));q=o.map(c=>at.get(P[c][1]*W+P[c][0]))}
  else q=way(g,r,m==='ring');if(!q)continue;
  const p={mode:m,size,level,seed,hole:hole?[...hole]:null,loop:m==='ring',len:[g.n]};
  if(m==='zwei'){const a=(g.n>>1)+((r()*5|0)-2);p.len=[a,g.n-a]}
  if(m==='mauern'){const o=new Set(q.slice(1).flatMap((c,i)=>[c*g.n+q[i],q[i]*g.n+c])),E=[];g.nb.forEach((l,c)=>l.forEach(d=>{if(d>c&&!o.has(c*g.n+d))E.push([c,d])}));mix(E,r);p.wall=E.slice(0,Math.round(E.length*.4))}
  if(m==='wegweiser')p.arr=(()=>{const a=Array(g.n).fill(null);q.forEach((c,i)=>{if(i+1<g.n)a[c]=dir(g,c,q[i+1])});return a})();
  const R=rules(p,g),S=solver(R),cl=q.slice(),easy=level==='leicht'&&EASY[m],lv=easy?1:LV[level];if(!S.solve(cl,lv))continue;
  const keep=new Set([0,g.n-1]);if(m==='ring')keep.delete(g.n-1);if(m==='zwei'){keep.add(p.len[0]-1);keep.add(p.len[0])}
  const ord=mix([...Array(g.n).keys()].filter(k=>!keep.has(k)),r),floor=level==='leicht'?Math.round(g.n*(easy||.22)):0;let left=g.n;
  // quick first: with the plain solver; the last ones with the strong one
  const cap=g.n>100?5000:20000;for(const l of lv===2?[1,2]:[lv])for(const k of ord){if(cl[k]<0||left<=floor||S.runs()>cap)continue;const c=cl[k];cl[k]=-1;if(S.solve(cl,l))left--;else cl[k]=c}
  return{...p,sv:q,given:cl.map((c,k)=>c>=0?k:-1).filter(k=>k>=0),g}}
 return null}
// Numbers that can still be reached: poss[k] = cells number k can be in, seen from the numbers already placed on both sides (at[c]: number in cell c or -1)
function reach(R,at){const n=R.n,free=[],pos=Array(n).fill(-1);at.forEach((k,c)=>k<0?free.push(c):pos[k]=c);const S=pos.map(c=>new Set(c<0?free:[c]));
 const lim=(k,j,E)=>{if(j<0||pos[k]>=0)return;const o=new Set();for(const c of S[j])for(const d of E[c])if(S[k].has(d))o.add(d);S[k]=o};
 // once along the way and once back is exact; a ring needs a second round
 for(let t=0;t<2;t++){for(let k=0;k<n;k++)lim(k,R.pv[k],R.out);for(let k=n-1;k>=0;k--)lim(k,R.nx[k],R.inn)}
 return{pos,poss:S}}
return{generate,thinks,board,dir,D8,rules,solver,reach}}
const MI=MIcore();
return MI},
kakurasu:()=>{// Kakurasu (Gewichte): solver that only uses logical steps, generator. The same code for all types.
// A puzzle p: mode, size [w,h], cw / rw = weight of every column / row, rs / cs = sums of the rows / columns (null = hidden),
// sol = value per cell (0, 1; 2 = two weights in Stapel, blue in Zwei Farben). Only in some types: rs2 / cs2 = blue sums,
// mul = cells that count twice, hc / hr = columns / rows whose weight the player has to find.
// d[c] = bit mask of the values cell c can still have. Lines: first the rows, then the columns
// A function, so that its text can also run in a worker (see find() in kakurasu.html)
const GWF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const one=x=>(x&x-1)===0,val=x=>31-Math.clz32(x),maxOf=p=>p.mode==="stapel"||p.mode==="farben"?2:1;
function lines(p,cw=p.cw,rw=p.rw){const[w,h]=p.size,L=[];
  for(let r=0;r<h;r++)L.push({c:Array.from({length:w},(_,i)=>r*w+i),w:cw,s:p.rs[r],s2:p.rs2&&p.rs2[r]});
  for(let c=0;c<w;c++)L.push({c:Array.from({length:h},(_,i)=>i*w+c),w:rw,s:p.cs[c],s2:p.cs2&&p.cs2[c]});
  if(p.mul)for(const l of L)l.w=l.w.map((x,i)=>p.mul.includes(l.c[i])?2*x:x);return L}
// Sums of the filling g; k: only cells with this value count, once each (Zwei Farben)
const sums=(p,g,k)=>{const S=lines({...p,rs:[],cs:[]}).map(l=>l.c.reduce((a,c,i)=>a+(k?+(g[c]===k):g[c])*l.w[i],0));return[S.slice(0,p.size[1]),S.slice(p.size[1])]};
// All fillings of one line that agree with d: [mask of the values that occur, per cell; number of fillings]
function scan(p,l,d){return p.mode==="farben"?scan2(l,d):scan1(l,d,p.mode==="abstand")}
function scan1(l,d,gap){const n=l.c.length,w=l.w,D=l.c.map(c=>d[c]);let lo=0,hi=0;
  for(let i=0;i<n;i++){let a=1e9,b=-1e9;for(let x=0;x<3;x++)if(D[i]>>x&1){a=Math.min(a,x*w[i]);b=Math.max(b,x*w[i])}lo+=Math.min(a,0);hi+=Math.max(b,0)}
  const W=hi-lo+1,Z=2*W,F=new Float64Array((n+1)*Z),B=new Float64Array((n+1)*Z),m=new Array(n).fill(0);
  // F: ways from the left to a sum, B: ways from here to the end; second half of a row = the cell before holds a weight
  for(let s=0;s<W;s++)if(l.s==null||s+lo===l.s)B[n*Z+s]=B[n*Z+W+s]=1;
  for(let i=n-1;i>=0;i--)for(let q=0;q<2;q++)for(let s=0;s<W;s++){let v=0;for(let x=0;x<3;x++)if(D[i]>>x&1&&!(gap&&x&&q)){const t=s+x*w[i];if(t>=0&&t<W)v+=B[(i+1)*Z+(x?W:0)+t]}B[i*Z+q*W+s]=v}
  F[-lo]=1;for(let i=0;i<n;i++)for(let q=0;q<2;q++)for(let s=0;s<W;s++){const f=F[i*Z+q*W+s];if(!f)continue;for(let x=0;x<3;x++)if(D[i]>>x&1&&!(gap&&x&&q)){const t=s+x*w[i];if(t<0||t>=W)continue;const o=(i+1)*Z+(x?W:0)+t;F[o]+=f;if(B[o])m[i]|=1<<x}}
  return[m,B[-lo]]}
function scan2(l,d){const n=l.c.length,w=l.w,D=l.c.map(c=>d[c]),m=new Array(n).fill(0),v=new Array(n),A=new Array(n+1).fill(0),B=new Array(n+1).fill(0);let k=0;
  for(let i=n-1;i>=0;i--){A[i]=A[i+1]+(D[i]&2?w[i]:0);B[i]=B[i+1]+(D[i]&4?w[i]:0)}
  const go=(i,a,b)=>{if(a<0||b<0||a>A[i]||b>B[i])return;if(i===n){k++;for(let j=0;j<n;j++)m[j]|=v[j];return}
    for(let x=0;x<3;x++)if(D[i]>>x&1){v[i]=1<<x;go(i+1,x===1?a-w[i]:a,x===2?b-w[i]:b)}};go(0,l.s,l.s2);return[m,k]}
const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(q=>[x,...q]));
// All ways to spread the hidden weights H over their places
const fills=(w,H)=>perms((H||[]).map(i=>w[i])).map(q=>{const z=w.slice();(H||[]).forEach((i,j)=>z[i]=q[j]);return z});
const start=p=>new Array(p.size[0]*p.size[1]).fill((2<<maxOf(p))-1);
// Deduction: only lines with at most lim fillings are used. Every round compares all lines with the same state.
// Returns null (contradiction) or {d, n: rounds, ok: solved, first: cells found in round one}. W: weights still possible for columns, rows
function deduce(p,d,lim,rounds){d=d.slice();const h=p.size[1],W=[fills(p.cw,p.hc),fills(p.rw,p.hr)],hid=!!(p.hc||p.hr),base=lines(p);let n=0,dirty=base.map(()=>true);
  for(;;){const e=d.slice(),ch=[];let chW=false;for(let i=0;i<base.length;i++){if(!dirty[i])continue;const l=base[i],z=i<h?0:1;let m,k;
      if(!hid)[m,k]=scan(p,l,d);
      else{m=new Array(l.c.length).fill(0);k=0;const keep=[];for(const w of W[z]){const[a,q]=scan(p,{...l,w},d);if(q){keep.push(w);k+=q;a.forEach((x,j)=>m[j]|=x)}}
        if(k&&k<=lim&&keep.length<W[z].length){W[z]=keep;chW=true}}
      if(!k)return null;if(k>lim)continue;l.c.forEach((c,j)=>{const x=e[c]&m[j];if(x!==e[c]){if(!x)return;e[c]=x;ch.push(c)}});dirty[i]=false}
    if(ch.length||chW)n++;const w=p.size[0];for(const c of ch){dirty[c/w|0]=true;dirty[h+c%w]=true}if(chW)dirty=dirty.map(()=>true);d=e;
    if(!ch.length&&!chW||n===rounds)return{d,n,ok:d.every(one)&&W[0].length+W[1].length===2}}}
const KS=[1,2,3,4,5,6,8,10,12,15,20,25,30,40,60,100,200,500,1e9];
// Difficulty: 100 * the number of fillings that have to be compared at once + the rounds this takes
function score(p){const s=start(p);for(const k of KS){const r=deduce(p,s,k);if(!r)return null;if(r.ok)return 100*Math.min(k,900)+Math.min(r.n,99)}return null}
// Range of the difficulty per type and side length, for Leicht, Mittel, Schwer
const LEVELS={
  "abstand":{5:[[0,102],[103,103],[202,1e6]],6:[[0,102],[103,103],[202,1e6]],8:[[0,104],[105,203],[305,1e6]],10:[[0,205],[206,306],[408,1e6]]},
  "classic":{5:[[0,103],[104,104],[207,1e6]],6:[[0,199],[200,299],[311,1e6]],8:[[0,299],[300,499],[514,1e6]],10:[[0,399],[400,599],[811,1e6]]},
  "eigen":{5:[[0,102],[103,103],[203,1e6]],6:[[0,102],[103,103],[204,1e6]],8:[[0,207],[208,308],[508,1e6]],10:[[0,311],[312,512],[810,1e6]]},
  "farben":{5:[[0,102],[103,103],[203,1e6]],6:[[0,104],[105,203],[302,1e6]],8:[[0,405],[406,509],[1006,1e6]],10:[[0,2010],[2011,2514],[4012,1e6]]},
  "gegen":{5:[[0,102],[103,103],[205,1e6]],6:[[0,104],[105,205],[210,1e6]],8:[[0,210],[211,313],[508,1e6]],10:[[0,312],[313,415],[812,1e6]]},
  "geheim":{5:[[0,204],[205,306],[407,1e6]],6:[[0,610],[611,1208],[2007,1e6]],8:[[0,1216],[1217,2016],[2515,1e6]],10:[[0,2099],[2100,2999],[3018,1e6]]},
  "schwer":{5:[[0,102],[103,103],[203,1e6]],6:[[0,104],[105,204],[304,1e6]],8:[[0,307],[308,411],[1010,1e6]],10:[[0,510],[511,813],[1511,1e6]]},
  "stapel":{4:[[0,204],[205,205],[405,1e6]],5:[[0,207],[208,407],[510,1e6]],6:[[0,309],[310,508],[1010,1e6]],7:[[0,406],[407,611],[1510,1e6]]},
  "verdeckt":{5:[[0,104],[105,205],[208,1e6]],6:[[0,205],[206,208],[306,1e6]],8:[[0,309],[310,410],[510,1e6]],10:[[0,399],[400,515],[610,1e6]]}};
const near=(g,w,n,c)=>!!(c%w&&g[c-1]||c%w<w-1&&g[c+1]||c>=w&&g[c-w]||c<n-w&&g[c+w]);
// One attempt: a random filling is changed where the deduction gets stuck, until nothing stays open
function attempt(mode,[w,h],R){const n=w*h,mx=mode==="stapel"||mode==="farben"?2:1,pick=(A,k)=>shuf(A,R).slice(0,k),up=k=>Array.from({length:k},(_,i)=>i+1),p={mode,size:[w,h],cw:up(w),rw:up(h)};
  if(mode==="eigen"){p.cw=pick(up(12),w);p.rw=pick(up(12),h)}
  if(mode==="gegen"){const f=k=>{const s=pick(up(k),Math.round(k/3));return up(k).map(x=>s.includes(x)?-x:x)};p.cw=f(w);p.rw=f(h)}
  if(mode==="geheim"){p.cw=pick(up(w),w);p.rw=pick(up(h),h)}
  if(mode==="schwer")p.mul=pick([...Array(n).keys()],Math.round(n/5)).sort((a,b)=>a-b);
  const gap=mode==="abstand",dn=gap||mode==="farben"?.6:.45;let g=Array.from({length:n},()=>R()<dn?1+(R()*mx|0):0);
  if(gap)for(const c of shuf([...g.keys()],R))if(g[c]&&near(g,w,n,c))g[c]=0;
  const set=g=>{const q={...p};if(mode==="farben"){[q.rs,q.cs]=sums(p,g,1);[q.rs2,q.cs2]=sums(p,g,2)}else[q.rs,q.cs]=sums(p,g);return q},open=d=>d.reduce((a,x)=>a+!one(x),0);
  const look=q=>{const r=deduce(q,start(q),1e9);return r?r.d:null};
  let q=set(g),d=look(q),u=open(d);
  for(let it=0;u&&it<2*n;it++){const S=[];d.forEach((x,i)=>{if(!one(x))S.push(i)});const e=g.slice(),c=S[R()*S.length|0];e[c]=mx>1?(e[c]+1+(R()*2|0))%3:1-e[c];if(gap&&e[c]&&near(e,w,n,c))continue;
    const q2=set(e),d2=look(q2),u2=open(d2);if(u2<=u){g=e;q=q2;d=d2;u=u2}}
  const f=g.filter(Boolean).length/n;if(u||f<(gap?.2:.25)||f>.72)return null;
  for(let r=0;r<h;r++)if(!g.slice(r*w,r*w+w).some(Boolean))return null;for(let c=0;c<w;c++)if(!g.some((x,i)=>x&&i%w===c))return null;
  q.sol=g;
  // Hidden sums: one after another is taken away as long as the rest is enough
  if(mode==="verdeckt"){let k=0;for(const i of shuf([...Array(w+h).keys()],R)){const t={...q,rs:q.rs.slice(),cs:q.cs.slice()};i<h?t.rs[i]=null:t.cs[i-h]=null;if(deduce(t,start(t),1e9).ok){q=t;if(++k>=Math.round((w+h)*.35))break}}if(k<Math.max(2,Math.round((w+h)*.2)))return null}
  // Hidden weights: three per side, two on 5x5
  if(mode==="geheim"){let ok=false;for(let i=0;i<8&&!ok;i++){q.hc=pick([...Array(w).keys()],w<6?2:3);q.hr=pick([...Array(h).keys()],h<6?2:3);ok=deduce(q,start(q),1e9).ok}if(!ok)return null}
  const s=score(q);if(s===null)return null;q.k=s;return q}
// Makes the puzzle p harder: changes one cell after another, or two in one line, and keeps what is still solvable step by step and at least as hard,
// until the difficulty k is reached (Schwer, Jo 2026-12-26: a little harder). The hidden sums and weights stay the same ones
function harden(p,k,R,tries){const[w,h]=p.size,n=w*h,mx=maxOf(p),gap=p.mode==="abstand";
  for(let t=0;t<tries&&p.k<k;t++){const g=p.sol.slice(),c=R()*n|0,ch=[c];if(R()<.5)ch.push(R()<.5?(c/w|0)*w+(R()*w|0):(R()*h|0)*w+c%w);
    for(const x of new Set(ch))g[x]=mx>1?(g[x]+1+(R()*2|0))%3:1-g[x];
    if(gap&&g.some((x,i)=>x&&near(g,w,n,i)))continue;const f=g.filter(Boolean).length/n;if(f<(gap?.2:.25)||f>.72)continue;
    let e=false;for(let r=0;r<h;r++)if(!g.slice(r*w,r*w+w).some(Boolean))e=true;for(let q=0;q<w;q++)if(!g.some((x,i)=>x&&i%w===q))e=true;if(e)continue;
    const q={...p,sol:g},A=sums(p,g,p.mode==="farben"?1:0),hide=(a,b)=>a.map((x,i)=>b[i]==null?null:x);q.rs=hide(A[0],p.rs);q.cs=hide(A[1],p.cs);if(p.mode==="farben")[q.rs2,q.cs2]=sums(p,g,2);
    const r=deduce(q,start(q),1e9);if(!r||!r.ok)continue;const s=score(q);if(s>=p.k){q.k=s;p=q}}
  return p}
// Zwei Farben in Mega stays as it was: it is the hardest already, and each step takes too long there
// Same seed, same puzzle. If no attempt has the wanted difficulty, the nearest one counts
function gen(mode,size,lv,seed,limit){const R=rng(seed),b=((LEVELS[mode]||{})[size[0]]||[[0,1e9],[0,1e9],[0,1e9]])[{leicht:0,mittel:1,schwer:2}[lv]];let best=null,bd=1e9;
  const hard=lv==="schwer"&&!(mode==="farben"&&size[0]>9),mf=size[0]>9?hard||mode==="geheim"?5:14:size[0]>7?hard?15:40:250;
  for(let i=0,f=0;i<(limit||4000)&&f<mf;i++){let p=attempt(mode,size,R);if(!p)continue;f++;if(hard)p=harden(p,b[0],R,60);const x=p.k<b[0]?b[0]-p.k:p.k>b[1]?p.k-b[1]:0;if(x<bd){best=p;bd=x}if(!x)break}
  return best}
// Cells that follow from the state D of the player with the fewest fillings to compare: [[cell, value]], null = contradiction
function follow(p,D){for(const k of KS){const r=deduce(p,D,k,1);if(!r)return null;const a=[];r.d.forEach((x,c)=>{if(x!==D[c]&&one(x))a.push([c,val(x)])});if(a.length)return a;const f=deduce(p,D,k);if(f){const z=[];f.d.forEach((x,c)=>{if(x!==D[c]&&one(x))z.push([c,val(x)])});if(z.length)return z}}return[]}
// Number of solutions (tests): search without the deduction order
function count(p,cap=2){let t=0;for(const cw of fills(p.cw,p.hc))for(const rw of fills(p.rw,p.hr)){const q={...p,cw,rw,hc:null,hr:null};const go=d=>{if(t>=cap)return;const r=deduce(q,d,1e9);if(!r)return;const i=r.d.findIndex(x=>!one(x));if(i<0){if(ok(q,r.d.map(val)))t++;return}for(let x=0;x<3;x++)if(r.d[i]>>x&1){const e=r.d.slice();e[i]=1<<x;go(e)}};go(start(q))}return t}
// Does the filling g fulfil every sum and rule?
function ok(p,g){const[w,h]=p.size,two=p.mode==="farben",A=sums(p,g,two?1:0),e=(a,b)=>a.every((x,i)=>x==null||x===b[i]);if(!e(p.rs,A[0])||!e(p.cs,A[1]))return false;
  if(two){const B=sums(p,g,2);if(!e(p.rs2,B[0])||!e(p.cs2,B[1]))return false}return p.mode!=="abstand"||!g.some((x,c)=>x&&near(g,w,w*h,c))}
return{rng,shuf,lines,scan,fills,start,deduce,score,attempt,gen,follow,count,ok,near,one,val}},GW=GWF();
return GW},
slitherlink:()=>{// Slitherlink: boards, solver and generator, without any drawing.
// A board is a graph g of corners (V), edges (E, the possible pieces of the way) and cells (C), so every shape of cell works the same.
//   g.V [x,y] · g.E [corner,corner] · g.C {v corners, e edges, x,y centre} · g.ec cells per edge (1 or 2) · g.ve edges per corner · g.W, g.H size
// A puzzle p: mode, size [w,h], cl (number per cell or null), sv (solution per edge, 0/1) and what the variant adds:
//   big [[cell,cell]] joined cells · must [corner] stations · beads [[corner,"w"|"b"]] · an [[cell,"s"|"w"]] sheep and wolves · off [edge] roadworks · two: two ways
// A state holds one value per edge: -1 open, 0 cross (no way here), 1 way.
const RW=(()=>{
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// ---- Boards ----
function graph(polys){const V=[],vi=new Map(),E=[],ei=new Map(),C=[],ec=[],ve=[];
  polys.forEach((p,c)=>{
    const vs=p.map(([x,y])=>{const k=Math.round(x*100)+","+Math.round(y*100);if(!vi.has(k)){vi.set(k,V.length);V.push([x,y]);ve.push([])}return vi.get(k)});
    const es=vs.map((a,i)=>{const b=vs[(i+1)%vs.length],k=Math.min(a,b)+","+Math.max(a,b);if(!ei.has(k)){ei.set(k,E.length);ve[a].push(E.length);ve[b].push(E.length);E.push([a,b]);ec.push([])}
      const e=ei.get(k);ec[e].push(c);return e});
    C.push({v:vs,e:es,x:p.reduce((s,q)=>s+q[0],0)/p.length,y:p.reduce((s,q)=>s+q[1],0)/p.length})});
  const xs=V.map(v=>v[0]),ys=V.map(v=>v[1]),x0=Math.min(...xs),y0=Math.min(...ys);
  V.forEach(v=>{v[0]-=x0;v[1]-=y0});C.forEach(c=>{c.x-=x0;c.y-=y0});
  return{V,E,C,ec,ve,W:Math.max(...xs)-x0,H:Math.max(...ys)-y0}}
// Squares; big: pairs of neighbours that form one large cell
function square(w,h,big){const P=[],two=new Map();for(const[a,b]of big||[]){two.set(a,b);two.set(b,-1)}
  for(let c=0;c<w*h;c++){const x=c%w,y=Math.floor(c/w),d=two.get(c);if(d===-1)continue;
    P.push(d===undefined?[[x,y],[x+1,y],[x+1,y+1],[x,y+1]]:d===c+1?[[x,y],[x+1,y],[x+2,y],[x+2,y+1],[x+1,y+1],[x,y+1]]:[[x,y],[x+1,y],[x+1,y+1],[x+1,y+2],[x,y+2],[x,y+1]])}
  return graph(P)}
function hexes(w,h){const P=[],s=Math.sqrt(3)/2;
  for(let y=0;y<h;y++)for(let x=0;x<w-(y&1);x++){const cx=(x+(y&1)/2)*2*s,cy=y*1.5;P.push([[0,-1],[s,-.5],[s,.5],[0,1],[-s,.5],[-s,-.5]].map(q=>[cx+q[0],cy+q[1]]))}
  return graph(P)}
// Octagons with small squares between them
function tiles(w,h){const P=[],a=Math.SQRT1_2,L=1+2*a;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)P.push([[a,0],[a+1,0],[L,a],[L,a+1],[a+1,L],[a,L],[0,a+1],[0,a]].map(q=>[x*L+q[0],y*L+q[1]]));
  for(let y=1;y<h;y++)for(let x=1;x<w;x++)P.push([[0,-a],[a,0],[0,a],[-a,0]].map(q=>[x*L+q[0],y*L+q[1]]));
  return graph(P)}
const board=p=>p.mode==="waben"?hexes(...p.size):p.mode==="fliesen"?tiles(...p.size):square(p.size[0],p.size[1],p.big);
// ---- Rules ----
// Number of closed ways of a set of edges, -1 when it does not consist of closed ways only
function loops(g,on){const n=g.V.length,nx=Array.from({length:n},()=>[]);
  for(let e=0;e<on.length;e++)if(on[e]===1){const[a,b]=g.E[e];nx[a].push(b);nx[b].push(a)}
  for(let v=0;v<n;v++)if(nx[v].length&&nx[v].length!==2)return -1;
  const s=new Uint8Array(n);let c=0;for(let v=0;v<n;v++)if(nx[v].length&&!s[v]){c++;const q=[v];s[v]=1;while(q.length)for(const u of nx[q.pop()])if(!s[u]){s[u]=1;q.push(u)}}
  return c}
// Do two edges at a corner run straight on?
function straight(g,v,e,f){const at=k=>g.V[g.E[k][0]===v?g.E[k][1]:g.E[k][0]],a=g.V[v],p=at(e),q=at(f);return Math.abs((p[0]-a[0])*(q[1]-a[1])-(p[1]-a[1])*(q[0]-a[0]))<1e-6}
// Which cells lie inside the way
function inside(g,s){const S=Array(g.C.length).fill(null),q=[],go=(c,v)=>{if(S[c]===null){S[c]=v;q.push(c)}};
  g.ec.forEach((c,e)=>{if(c.length===1)go(c[0],s[e]===1)});
  while(q.length){const c=q.pop();for(const e of g.C[c].e)for(const d of g.ec[e])if(d!==c)go(d,s[e]===1?!S[c]:S[c])}
  return S}
const sides=(g,s,c)=>{let n=0;for(const e of g.C[c].e)if(s[e]===1)n++;return n};
// Is the puzzle solved? Crosses don't count, only the way
function solved(p,g,s){
  if(loops(g,s)!==(p.two?2:1))return false;
  for(let c=0;c<g.C.length;c++)if(p.cl[c]!=null&&sides(g,s,c)!==p.cl[c])return false;
  for(const e of p.off||[])if(s[e]===1)return false;
  for(const v of p.must||[])if(!g.ve[v].some(e=>s[e]===1))return false;
  for(const[v,b]of p.beads||[]){const l=g.ve[v].filter(e=>s[e]===1);if(l.length!==2||straight(g,v,l[0],l[1])!==(b==="w"))return false}
  if(p.an){const S=inside(g,s);for(const[c,k]of p.an)if(S[c]!==(k==="s"))return false}
  return true}
// ---- Solver ----
// m = model(p): the puzzle prepared for the solver
function model(p,g){const n=g.V.length,must=new Uint8Array(n),bead=Array(n).fill(null);for(const v of p.must||[])must[v]=1;
  for(const[v,b]of p.beads||[]){const l=g.ve[v],o=[];for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++)if(straight(g,v,l[i],l[j])===(b==="w"))o.push([l[i],l[j]]);bead[v]=o}
  return{p,g,must,bead,E:g.E.length,ways:p.two?2:1,an:p.an||null}}
// All consequences of the state s, written into s. false: contradiction.
// lvl 1: numbers, corners and no way closed too early · lvl 2: also inside and outside. dirty: edges changed since the last call (none: look at everything)
function prop(m,s,lvl,dirty){const{p,g}=m,cl=p.cl,VQ=[],CQ=[],vq=new Uint8Array(g.V.length),cq=new Uint8Array(g.C.length);
  const touch=e=>{for(const v of g.E[e])if(!vq[v]){vq[v]=1;VQ.push(v)}for(const c of g.ec[e])if(!cq[c]&&cl[c]!=null){cq[c]=1;CQ.push(c)}};
  const set=(e,v)=>{s[e]=v;touch(e)};
  if(dirty)dirty.forEach(touch);else{for(let v=0;v<vq.length;v++){vq[v]=1;VQ.push(v)}for(let c=0;c<cq.length;c++)if(cl[c]!=null){cq[c]=1;CQ.push(c)}}
  for(;;){
    while(VQ.length||CQ.length){
      if(VQ.length){const v=VQ.pop(),l=g.ve[v];vq[v]=0;let a=0,u=0;for(const e of l)if(s[e]===1)a++;else if(s[e]<0)u++;
        if(a>2||a===1&&!u||m.must[v]&&a+u<2)return false;
        if(u){const all=a===2?0:a===1&&u===1?1:a===0&&u===1?0:m.must[v]&&a+u===2?1:-1;if(all>=0)for(const e of l)if(s[e]<0)set(e,all)}
        const b=m.bead[v];if(b){const ok=b.filter(o=>l.every(e=>s[e]<0||(s[e]===1)===o.includes(e)));if(!ok.length)return false;
          for(const e of l)if(s[e]<0){const k=ok.filter(o=>o.includes(e)).length;if(k===ok.length)set(e,1);else if(!k)set(e,0)}}}
      else{const c=CQ.pop(),l=g.C[c].e,k=cl[c];cq[c]=0;let a=0,u=0;for(const e of l)if(s[e]===1)a++;else if(s[e]<0)u++;
        if(a>k||a+u<k)return false;
        if(u){if(a===k){for(const e of l)if(s[e]<0)set(e,0)}else if(a+u===k)for(const e of l)if(s[e]<0)set(e,1)}}}
    let ch=false;
    // Pieces of the way: q = piece of a corner. Closing a piece is only allowed when nothing else is left
    {const q=g.V.map((_,i)=>i),f=x=>{while(q[x]!==x)x=q[x]=q[q[x]];return x};let cl0=0;const pc=new Set();
      for(let e=0;e<m.E;e++)if(s[e]===1){const a=f(g.E[e][0]),b=f(g.E[e][1]);if(a===b)cl0++;else q[a]=b}
      if(cl0>m.ways)return false;
      for(let e=0;e<m.E;e++)if(s[e]===1)pc.add(f(g.E[e][0]));
      if(cl0===m.ways){if(pc.size>m.ways)return false;for(let e=0;e<m.E;e++)if(s[e]<0){set(e,0);ch=true}}
      else if(cl0===m.ways-1&&pc.size)for(let e=0;e<m.E;e++)if(s[e]<0&&f(g.E[e][0])===f(g.E[e][1])){
        const t=s.slice();t[e]=1;if(pc.size!==m.ways||!solved(p,g,t)){set(e,0);ch=true}}}
    if(ch)continue;
    // Inside and outside: an edge of the way separates, a cross joins (union-find with parity, the last node is the outside)
    if(lvl>1||m.an){const n=g.C.length,q=Array.from({length:n+1},(_,i)=>i),d=new Uint8Array(n+1),
        f=x=>{let r=x,o=0;while(q[r]!==r){o^=d[r];r=q[r]}while(q[x]!==x){const y=q[x],k=d[x];q[x]=r;d[x]=o;o^=k;x=y}return r},
        un=(a,b,k)=>{const x=f(a),y=f(b),i=a===x?0:d[a],j=b===y?0:d[b];if(x===y)return(i^j)===k;q[x]=y;d[x]=i^j^k;return true};
      for(const[c,k]of m.an||[])if(!un(c,n,k==="s"?1:0))return false;
      for(let e=0;e<m.E;e++)if(s[e]>=0){const c=g.ec[e];if(!un(c[0],c.length>1?c[1]:n,s[e]))return false}
      for(let e=0;e<m.E;e++)if(s[e]<0){const c=g.ec[e],a=c[0],b=c.length>1?c[1]:n,x=f(a),y=f(b);if(x===y){set(e,(a===x?0:d[a])^(b===y?0:d[b]));ch=true}}}
    if(!ch)return true}}
const start=m=>{const s=new Int8Array(m.E).fill(-1);for(const e of m.p.off||[])s[e]=0;return s};
// Solve by logic alone. Every step is forced, so a result is the only solution; null: this level is not enough.
// lvl 3: try both values of an edge, a contradiction decides it
function logic(m,lvl){const s=start(m);if(!prop(m,s,lvl))return null;
  if(lvl>2)for(let e=0,n=0;n<=m.E;e=(e+1)%m.E,n++){if(s[e]>=0)continue;
    for(const v of[1,0]){const t=s.slice();t[e]=v;if(!prop(m,t,2,[e])){s[e]=1-v;if(!prop(m,s,2,[e]))return null;n=0;break}}}
  return s.includes(-1)?null:s}
// Independent of logic(): number of solutions by search, stops at lim
function count(m,lim){let n=0;const go=(s,d)=>{if(!prop(m,s,2,d))return;const e=s.indexOf(-1);if(e<0){if(solved(m.p,m.g,s))n++;return}
    for(const v of[1,0]){if(n>=lim)return;const t=s.slice();t[e]=v;go(t,[e])}};go(start(m));return n}
// ---- Generator ----
const border=(g,S)=>g.ec.map(c=>(c.length===2?S[c[0]]!==S[c[1]]:S[c[0]])?1:0);
// A winding area, grown cell by cell: cells that would make it wide are mostly skipped
function area(g,r,fill,thin,two){const N=g.C.length,S=Array(N).fill(false),nb=g.C.map((c,i)=>c.e.flatMap(e=>g.ec[e].filter(d=>d!==i)));
  const grow=(st,goal,L)=>{S[st]=true;if(loops(g,border(g,S))!==L){S[st]=false;return 0}
    const mine=[st];let n=1,bad=0;while(n<goal&&bad<20*N){const c=mine[Math.floor(r()*n)],f=nb[c].filter(d=>!S[d]);if(!f.length){bad++;continue}
      const d=f[Math.floor(r()*f.length)],k=nb[d].filter(x=>S[x]).length;if(k>1&&r()<thin){bad++;continue}
      S[d]=true;if(loops(g,border(g,S))!==L){S[d]=false;bad++;continue}mine.push(d);n++}return n};
  if(!two)grow(Math.floor(r()*N),N*fill,1);
  else{grow(Math.floor(r()*N),N*fill*.55,1);let k=0;for(const c of shuffle([...Array(N).keys()],r))if(!S[c]&&!nb[c].some(d=>S[d])){k=grow(c,N*fill*.45,2);if(k)break}if(k<Math.max(3,N*.1))return null}
  return S}
// Share of numbers that stays at least
const KEEP={leicht:.6,mittel:.42,schwer:0},LVL={leicht:1,mittel:2,schwer:3};
function dominoes(w,h,n,r){const used=new Set(),B=[];for(const c of shuffle([...Array(w*h).keys()],r)){if(B.length>=n)break;const hz=r()<.5,d=hz?c+1:c+w;if(hz?c%w>w-2:c>=w*(h-1))continue;if(used.has(c)||used.has(d))continue;used.add(c);used.add(d);B.push([c,d])}return B}
// One puzzle with exactly one solution that logic of this level finds. The same seed gives the same puzzle, unless limit is set:
// then taking numbers away ends after that many ms (large hard boards)
function generate(mode,size,lv,seed,limit){const t0=Date.now(),r=rng(seed),two=mode==="two";
  // Very small boards don't always give the exact level: after 50 attempts a neighbouring one is good enough
  for(let k=0;k<150;k++){const near=k>=50,lvl=near?Math.max(2,LVL[lv]):LVL[lv],p={mode,size};if(mode==="gross")p.big=dominoes(size[0],size[1],Math.round(size[0]*size[1]*.14),r);if(two)p.two=1;
    const g=board(p),nc=g.C.length;let S=null,best=1e9;
    // Of several ways the one that leaves the fewest cells untouched. Small boards sometimes need untouched cells
    // to be solvable by counting, so after a few attempts any way will do
    for(let j=k<8?14:k<25?4:1;j>0;j--){const T=area(g,r,two?.62:.56,k<8?.95:.85,two);if(!T||T.filter(x=>x).length<nc*.38)continue;const b=border(g,T);if(loops(g,b)!==(two?2:1))continue;
      const z=g.C.filter(c=>c.e.every(e=>!b[e])).length;if(z<best){best=z;S=T}}
    if(!S)continue;const sv=border(g,S);p.sv=sv;p.cl=g.C.map((_,c)=>sides(g,sv,c));
    const vs=shuffle(g.V.map((_,v)=>v).filter(v=>g.ve[v].some(e=>sv[e])),r);
    if(mode==="station")p.must=vs.slice(0,Math.round(nc*.14));
    if(mode==="perlen"){const l={w:[],b:[]},q=Math.round(nc*.09);for(const v of vs)if(g.ve[v].length===4){const[a,b]=g.ve[v].filter(e=>sv[e]);l[straight(g,v,a,b)?"w":"b"].push([v,straight(g,v,a,b)?"w":"b"])}p.beads=[...l.w.slice(0,q),...l.b.slice(0,q)]}
    if(mode==="bau")p.off=shuffle(sv.map((v,e)=>v?-1:e).filter(e=>e>=0),r).slice(0,Math.round(nc*.2));
    const ord=shuffle([...Array(nc).keys()],r);
    if(mode==="tiere"){const q=Math.round(nc*.1),l={s:0,w:0};p.an=[];for(const c of ord){const t=S[c]?"s":"w";if(l[t]<q){l[t]++;p.an.push([c,t]);p.cl[c]=null}}}
    const m=model(p,g);if(!logic(m,lvl))continue;
    // Take numbers away as long as the level can still solve it, most of the zeros first
    const o=ord.filter(c=>p.cl[c]!=null),z=o.filter(c=>!p.cl[c]);z.splice(0,Math.ceil(z.length*.25));let n=o.length;const min=nc*KEEP[lv];
    for(const c of z.concat(o.filter(c=>!z.includes(c)))){
      // Mittel goes on until counting alone is no longer enough
      if(n<=min&&(lvl!==2||m.an||!logic(m,1)))break;
      if(limit&&Date.now()-t0>limit&&!logic(m,2))break;
      const v=p.cl[c];p.cl[c]=null;if(logic(m,lvl))n--;else p.cl[c]=v}
    if(!near&&lvl>1&&(lvl>2||!m.an)&&logic(m,lvl-1))continue;
    return p}
  return null}
return{board,generate,model,logic,count,solved,inside,sides,loops,rng}})();
return RW},
senro:()=>{// Senro: puzzles and the solver. A puzzle only counts as solvable if every cell follows step by step, without guessing; that also proves that there is exactly one solution.
// Directions 0 N, 1 E, 2 S, 3 W. The track in a cell is a mask of directions (0 = none); dom[c] holds the masks still possible, one bit per mask.
// p: w, h, mode, sp (signs and special cells: end A to D, st station, tun tunnel, sw switch, x crossing), giv (pieces given at the start),
// cols, rows (numbers at the edge, null = missing), stops (stations in their order, m = cells from A), sv (solution), way (cells from A to B)
// Levels: 1 = counting and what fits together, 2 = also no loops, no dead parts, order of the stations, 3 = also: try a piece, look one step ahead
const SR=(()=>{
const DX=[0,1,0,-1],DY=[-1,0,1,0],PC=n=>{let k=0;for(;n;n&=n-1)k++;return k};
const HAS=[0,0,0,0];for(let d=0;d<4;d++)for(let s=0;s<16;s++)if(s>>d&1)HAS[d]|=1<<s;
const bitsOf=t=>{let r=0;for(const s of t)r|=1<<s;return r},EMPTY=1,CURVE=bitsOf([3,6,12,9]),NORM=bitsOf([0,3,5,6,9,10,12]),ONE=bitsOf([1,2,4,8]),TRI=bitsOf([7,11,13,14]),CROSS=1<<15;
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const nb=(p,c,d)=>{const x=c%p.w+DX[d],y=(c/p.w|0)+DY[d];return x<0||y<0||x>=p.w||y>=p.h?-1:y*p.w+x};
const lines=p=>{const L=[];for(let x=0;x<p.w;x++)L.push([p.cols[x],[...Array(p.h).keys()].map(y=>y*p.w+x)]);for(let y=0;y<p.h;y++)L.push([p.rows[y],[...Array(p.w).keys()].map(x=>y*p.w+x)]);return L};
// Fixed cells: end (label, line), tunnel (pair), switch, crossing, stop (order or minute)
function start(p){const n=p.w*p.h,dom=Array(n).fill(NORM),sp=p.sp;for(const k in sp){const t=sp[k].t;dom[k]=t==="end"||t==="tun"?ONE:t==="sw"?TRI:t==="x"?CROSS:NORM&~EMPTY}for(const c in p.giv)dom[c]&=1<<p.giv[c];return dom}
const QS=new WeakMap();
function prep(p){if(QS.has(p))return QS.get(p);const n=p.w*p.h,N=[];for(let c=0;c<n;c++)N.push([0,1,2,3].map(d=>nb(p,c,d)));
  const tun=[],lab=new Map(),line=new Map(),ends=[];for(const k in p.sp){const s=p.sp[k],c=+k;if(s.t==="tun")(tun[s.i]=tun[s.i]||[]).push(c);if(s.t==="end"){ends.push(c);line.set(c,s.l||0)}}
  if(p.stops){lab.set(p.stops[0].c,p.stops[0]);for(const s of p.stops)lab.set(s.c,s)}
  const L=lines(p).filter(l=>l[0]!=null),of=Array.from({length:n},(_,c)=>L.map((l,i)=>l[1].includes(c)?i:-1).filter(i=>i>=0)),q={n,N,L,of,tun,lab,line,ends,two:p.mode==="zwei",x:Uint8Array.from({length:n},(_,c)=>p.sp[c]&&p.sp[c].t==="x"?1:0),tn:Int16Array.from({length:n},(_,c)=>p.sp[c]&&p.sp[c].t==="tun"?p.sp[c].i:-1)};QS.set(p,q);return q}
// Neighbours fit together, numbers at the edge. from: the only cell that has changed since the last time (all of them if left out)
function basic(p,q,dom,from){const KU=p.mode==="kurven",W=KU?CURVE:0xFFFE,todo=from==null?[...Array(q.n).keys()]:[from],inQ=new Uint8Array(q.n),LD=new Uint8Array(q.L.length);for(const c of todo){inQ[c]=1;for(const l of q.of[c])LD[l]=1}
  const set=(c,a)=>{dom[c]=a;for(const l of q.of[c])LD[l]=1;if(!inQ[c]){inQ[c]=1;todo.push(c)}};
  for(;;){
    while(todo.length){const c=todo.pop();inQ[c]=0;
      for(let d=0;d<4;d++){const e=q.N[c][d];let a=dom[c];
        if(e<0)a&=~HAS[d];else{const r=HAS[d^2];if(!(dom[e]&r))a&=~HAS[d];else if(!(dom[e]&~r))a&=HAS[d]}
        if(a!==dom[c]){if(!a)return false;set(c,a)}
        if(e>=0){let b=dom[e];const r=HAS[d^2];if(!(a&HAS[d]))b&=~r;else if(!(a&~HAS[d]))b&=r;if(b!==dom[e]){if(!b)return false;set(e,b)}}}}
    for(let i=0;i<LD.length;i++){if(!LD[i])continue;LD[i]=0;const k=q.L[i][0],cs=q.L[i][1];let lo=0,hi=0;for(const c of cs){const y=dom[c]&W;if(y)hi++;if(y===dom[c])lo++}
      if(lo>k||hi<k)return false;if(lo===hi)continue;
      if(lo===k||hi===k)for(const c of cs){const y=dom[c]&W;if(y&&y!==dom[c])set(c,lo===k?dom[c]&~y:y)}}
    if(!todo.length&&!LD.includes(1))return true}}
const nodeOf=(q,c,d)=>q.x[c]&&!(d&1)?c+q.n:c;
function okSeq(p,q,cs){let last=null,dir=0;for(let i=0;i<cs.length;i++){const s=q.lab.get(cs[i]);if(!s)continue;
  if(last){const k=s.k-last.s.k;if(Math.abs(k)!==1||(dir&&k!==dir))return false;dir=k;if(s.m!=null&&last.s.m!=null&&i-last.i!==(s.m-last.s.m)*k)return false}last={s,i}}return true}
// Loops, separate pieces, order of the stops
function net(p,q,dom){let ch=false;const n=q.n,uf=new Int16Array(2*n),f=a=>{while(uf[a]!==a)a=uf[a]=uf[uf[a]];return a};
  for(let i=0;i<2*n;i++)uf[i]=i;
  const must=c=>!(dom[c]&EMPTY),adj=q.lab.size?Array.from({length:n},()=>[]):null,open=[];
  for(const[a,b]of q.tun)uf[f(a)]=f(b);
  for(let c=0;c<n;c++)for(const d of[1,2]){const e=q.N[c][d];if(e<0||!(dom[c]&HAS[d])||!(dom[e]&HAS[d^2]))continue;
    if(!(dom[c]&~HAS[d])||!(dom[e]&~HAS[d^2])){const a=f(nodeOf(q,c,d)),b=f(nodeOf(q,e,d));if(a===b)return null;uf[a]=b;if(adj){adj[c].push(e);adj[e].push(c)}}else open.push([c,d,e])}
  const ln=new Int8Array(2*n).fill(-1),cnt=new Uint8Array(2*n);for(const c of q.ends){const r=f(c),l=q.line.get(c);if(ln[r]>=0&&ln[r]!==l)return null;ln[r]=l;cnt[r]++}
  // Pieces that are certain: u1 and u2 are the first two, more is true if there are others
  let u1=-1,u2=-1,more=false;const use=r=>{if(u1<0)u1=r;else if(r!==u1){if(u2<0)u2=r;else if(r!==u2)more=true}};
  for(let c=0;c<n;c++)if(must(c)){use(f(c));if(q.x[c])use(f(c+n))}
  const E=q.ends.length,frag=new Map();
  if(!q.two&&u2>=0)for(const c of q.ends)if(cnt[f(c)]===E)return null;
  if(adj){const seen=new Set();for(let c=0;c<n;c++)if(must(c)&&!seen.has(c)&&adj[c].length<2){const cs=[c];seen.add(c);for(let a=c;;){const b=adj[a].find(v=>!seen.has(v));if(b==null)break;seen.add(b);cs.push(b);a=b}if(!okSeq(p,q,cs))return null;frag.set(cs[0],cs);frag.set(cs[cs.length-1],cs.slice().reverse())}}
  for(const[c,d,e]of open){const a=f(nodeOf(q,c,d)),b=f(nodeOf(q,e,d));let bad=a===b||(ln[a]>=0&&ln[b]>=0&&ln[a]!==ln[b]);
    if(!bad&&!q.two&&cnt[a]+cnt[b]===E)bad=more||u1>=0&&u1!==a&&u1!==b||u2>=0&&u2!==a&&u2!==b;
    if(!bad&&adj&&frag.has(c)&&frag.has(e))bad=!okSeq(p,q,[...frag.get(c).slice().reverse(),...frag.get(e)]);
    if(bad){dom[c]&=~HAS[d];dom[e]&=~HAS[d^2];if(!dom[c]||!dom[e])return null;ch=true}}
  // Cells that no end can reach stay empty
  const R=new Uint8Array(n),st=[...q.ends];for(const c of st)R[c]=1;
  while(st.length){const c=st.pop(),N=q.N[c];for(let d=0;d<4;d++){const e=N[d];if(e>=0&&!R[e]&&dom[c]&HAS[d]&&dom[e]&HAS[d^2]){R[e]=1;st.push(e)}}if(q.tn[c]>=0)for(const e of q.tun[q.tn[c]])if(!R[e]){R[e]=1;st.push(e)}}
  for(let c=0;c<n;c++)if(!R[c]&&dom[c]!==EMPTY){if(!(dom[c]&EMPTY))return null;dom[c]=EMPTY;ch=true}
  return ch}
function prop(p,q,dom,lv,from){for(;;){if(!basic(p,q,dom,from))return false;from=null;if(lv<2)return true;const r=net(p,q,dom);if(r===null)return false;if(!r)return true}}
const done=dom=>dom.every(s=>!(s&s-1));
function solve(p,lv,dom){const q=prep(p);dom=(dom||start(p)).slice();if(!prop(p,q,dom,lv))return null;if(done(dom))return net(p,q,dom)===null?null:dom;if(lv<3)return dom;
  for(let ch=true;ch&&!done(dom);){ch=false;for(let c=0;c<q.n;c++){for(let s=dom[c];s&&dom[c]&dom[c]-1;s&=s-1){const b=s&-s,t=dom.slice();t[c]=b;if(!prop(p,q,t,2,c)){dom[c]&=~b;if(!prop(p,q,dom,2,c))return null;ch=true}}}}
  return dom}
// Counts the solutions by trying everything, only for tests
function count(p,lim=2){const q=prep(p);let k=0;const go=dom=>{if(k>=lim||!basic(p,q,dom))return;if(done(dom)){if(net(p,q,dom)!==null)k++;return}let b=-1;for(let c=0;c<q.n;c++)if(dom[c]&dom[c]-1&&(b<0||PC(dom[c])<PC(dom[b])))b=c;for(let s=dom[b];s;s&=s-1){const t=dom.slice();t[b]=s&-s;go(t)}};go(start(p));return k}

function layout(mode,w,h,R){const n=w*h,p={w,h,mode,sp:{},giv:{}},m=Array(n).fill(0),N=c=>[0,1,2,3].map(d=>nb(p,c,d)),ri=k=>R()*k|0,sp=p.sp,big=n>60;
  const path=(a,b)=>{const D=Array(n).fill(1e9),P=[],S=new Set();D[a]=0;for(;;){let c=-1;for(let i=0;i<n;i++)if(!S.has(i)&&D[i]<1e9&&(c<0||D[i]<D[c]))c=i;if(c<0)return false;S.add(c);if(c===b)break;N(c).forEach((e,d)=>{if(e>=0&&(!m[e]&&!sp[e]||e===b)){const v=D[c]+.25+R()*2;if(v<D[e]){D[e]=v;P[e]=[c,d]}}})}
    for(let c=b;c!==a;){const[e,d]=P[c];m[c]|=1<<(d^2);m[e]|=1<<d;c=e}return true};
  const free=()=>{for(let i=0;i<99;i++){const c=ri(n);if(!m[c]&&!sp[c])return c}return 0},edge=()=>{for(let i=0;i<99;i++){const c=free(),x=c%w,y=c/w|0;if(x===0||y===0||x===w-1||y===h-1)return c}return free()},put=(c,o)=>(sp[c]=o,c),dist=(a,b)=>Math.abs(a%w-b%w)+Math.abs((a/w|0)-(b/w|0));
  const A=put(edge(),{t:"end",s:"A"}),B=put(edge(),{t:"end",s:"B"});if(dist(A,B)<Math.max(w,h)/2)return null;
  if(mode==="zwei"){const C=put(edge(),{t:"end",s:"C",l:1}),D=put(edge(),{t:"end",s:"D",l:1});if(dist(C,D)<w/2||!path(A,B)||!path(C,D))return null}
  else if(mode==="tunnel"){let a=A;for(let i=0;i<(big?2:1);i++){const s=put(free(),{t:"tun",i}),e=put(free(),{t:"tun",i});if(dist(s,e)<Math.min(w,h)/2||!path(a,s))return null;a=e}if(!path(a,B))return null}
  else{if(!path(A,B))return null;
    if(mode==="weiche"){const C=put(edge(),{t:"end",s:"C"}),cs=[...m.keys()].filter(c=>m[c]&&!sp[c]&&dist(c,A)>1&&dist(c,B)>1&&dist(c,C)>1);if(!cs.length||m[C])return null;const s=put(cs[ri(cs.length)],{t:"sw"});if(!path(s,C))return null}
    if(mode==="kreuz"){let k=big?3:1+ri(2);for(let i=0;i<300&&k;i++){const c=ri(n);if(sp[c]||PC(m[c])!==2||!(CURVE>>m[c]&1))continue;const o=[0,1,2,3].filter(d=>!(m[c]>>d&1)),e=N(c)[o[0]],f=N(c)[o[1]];if(e<0||f<0)continue;const g=N(e)[o[1]];if(m[e]||m[f]||m[g]||sp[e]||sp[f]||sp[g])continue;
      m[c]=15;m[e]=1<<(o[0]^2)|1<<o[1];m[g]=1<<(o[1]^2)|1<<(o[0]^2);m[f]=1<<(o[1]^2)|1<<o[0];put(c,{t:"x"});k--}if(k>(big?1:0))return null}}
  // Grow detours until enough of the board is covered
  const goal=n*(.5+R()*.13);let u=m.filter(Boolean).length;
  for(let i=0;i<n*40&&u<goal;i++){const c=ri(n),d=ri(4);if(!(m[c]>>d&1))continue;const e=N(c)[d],s=(d+(R()<.5?1:3))%4,a=N(c)[s],b=N(e)[s];if(a<0||b<0||m[a]||m[b]||sp[a]||sp[b]||(sp[c]&&sp[c].t==="x")||(sp[e]&&sp[e].t==="x"))continue;
    m[c]^=1<<d|1<<s;m[e]^=1<<(d^2)|1<<s;m[a]=1<<(s^2)|1<<d;m[b]=1<<(s^2)|1<<(d^2);u+=2}
  if(u<goal*.9)return null;
  p.sv=m;p.A=A;const cu=c=>CURVE>>m[c]&1&&!sp[c],wt=mode==="kurven"?c=>cu(c)?1:0:c=>m[c]?1:0;p.cols=[...Array(w).keys()].map(x=>[...Array(h).keys()].reduce((s,y)=>s+wt(y*w+x),0));p.rows=[...Array(h).keys()].map(y=>[...Array(w).keys()].reduce((s,x)=>s+wt(y*w+x),0));
  p.way=trace(p,A);
  if([...Array(w).keys()].filter(x=>![...Array(h).keys()].some(y=>m[y*w+x])).length+[...Array(h).keys()].filter(y=>!m.slice(y*w,y*w+w).some(Boolean)).length>1)return null;
  if(mode==="bahnhof"||mode==="fahrplan"){const W=p.way,k=n<30?2:n<60?3:n<100?4:6;p.stops=[{c:A,k:0,m:mode==="fahrplan"?1:null}];for(let i=1;i<=k;i++){const j=Math.round(W.length*(i/(k+1)+(R()-.5)*.14)),c=W[j];if(sp[c])return null;sp[c]={t:"st",s:mode==="fahrplan"?j:i,m:mode==="fahrplan"};p.stops.push({c,k:i,m:mode==="fahrplan"?j+1:null})}p.stops.push({c:B,k:k+1,m:mode==="fahrplan"?W.length:null})}
  return p}
// The cells in the order the train passes them, from an end; at the switch it takes the branch br
function trace(p,a,br=0){const W=[a];let c=a,d=[0,1,2,3].find(d=>p.sv[a]>>d&1);for(let i=0;i<999;i++){c=nb(p,c,d);W.push(c);const s=p.sp[c];if(s&&s.t==="end")return W;const from=d^2;
  if(s&&s.t==="tun"){c=+Object.keys(p.sp).find(k=>+k!==c&&p.sp[k].t==="tun"&&p.sp[k].i===s.i);W.push(c);d=[0,1,2,3].find(d=>p.sv[c]>>d&1)}
  else if(s&&s.t==="x");else d=[0,1,2,3].filter(d=>p.sv[c]>>d&1&&d!==from)[s&&s.t==="sw"?br:0]}return W}
function generate(mode,[w,h],lv,seed,ms=20000){const R=rng(seed),L={leicht:1,mittel:2,schwer:3}[lv],t0=Date.now();
  while(Date.now()-t0<ms){const p=layout(mode,w,h,R);if(!p)continue;const n=w*h,ord=[...Array(n).keys()].map(c=>[R(),c]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]),lim=n*(mode==="luecken"?1.25:1)*(lv==="leicht"?.3:lv==="mittel"?.2:.14);
    if(mode==="luecken"){const T=[...Array(w+h).keys()].map(i=>[R(),i]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);for(const i of T.slice(0,Math.round((w+h)*(L===1?.25:.4))))(i<w?p.cols:p.rows)[i<w?i:i-w]=null}
    // Mega, hard: some pieces from the start, otherwise the search takes too long on a phone
    let k=0;if(n>99&&L===3)for(const c of ord.filter(c=>p.sv[c]&&!p.sp[c]).slice(0,mode==="kurven"?13:5)){p.giv[c]=p.sv[c];k++}
    let dom=solve(p,L);while(dom&&!done(dom)&&k<=lim){const c=ord.find(c=>dom[c]&dom[c]-1&&p.sv[c]);const z=c==null?ord.find(c=>dom[c]&dom[c]-1):c;p.giv[z]=p.sv[z];dom[z]=1<<p.sv[z];k++;dom=solve(p,L,dom)}
    if(!dom||!done(dom)||k>lim||dom.some((s,c)=>s!==1<<p.sv[c]))continue;
    const fin=()=>{const d=solve(p,L);return d&&done(d)};
    if(n<100||L<3)for(const c of Object.keys(p.giv)){const v=p.giv[c];delete p.giv[c];if(!fin())p.giv[c]=v}
    if(L>1){const d=solve(p,L-1);if(d&&done(d))continue}
    p.size=[w,h];return p}return null}
return{generate,solve,count,trace,nb,done,PC}})();
return SR},
akari:()=>{// Akari: board, solver that only uses logical steps, generator. The same code for all types.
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
return AK},
tentai:()=>{// Galaxien (Tentai): board, solver that only uses logical steps, generator. The same code for all types.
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
return TN},
kagami:()=>{// ---- Mirrors and light (Kagami / Spiegel): board, light, solvers and generator ----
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
return KG},
denki:()=>{// Denki: plan, solver and generator.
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
return SK},
to:()=>{// ---- Puzzle core of Zehnerpaare (Tō) ----
// Two numbers may go when they fit (sum or product) and see each other: only empty cells lie between.
// Every puzzle has exactly one set of pairs. The solver uses nothing but the player's logic, so it proves that and that no guessing is needed:
// (1) a number with one possible partner belongs to it, (2) a pair that can never get free sight is impossible (needed only in Schwer).
// A puzzle p: mode, C, R, size [C,R], v: number per cell (null = empty from the start), t and op: 10 "+" or another target, wall, last: cell of
// Schlussstein, lone: cell of the number that stays (Einzelgänger, else -1), mate: partner per cell, sol: the pairs in an order that works
const TOF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function geo(m,C,R){const xy=[],id={};for(let r=0;r<R;r++)for(let c=0;c<C;c++){id[c+","+r]=xy.length;xy.push([c,r])}
 const step=m==="hex"?[(c,r)=>[c+1,r],(c,r)=>[c+(r&1),r+1],(c,r)=>[c-1+(r&1),r+1]]:(m==="schraeg"?[[1,0],[0,1],[1,1],[-1,1]]:[[1,0],[0,1]]).map(([a,b])=>(c,r)=>[c+a,r+b]);
 const paths=[];xy.forEach(([c0,r0],a)=>step.forEach((f,d)=>{let c=c0,r=r0;const bt=[];for(;;){[c,r]=f(c,r);if(m==="rund"){c%=C;r%=R}const b=id[c+","+r];if(b==null||b===a)break;paths.push({a,b,bt:bt.slice(),d,wrap:m==="rund"&&(c<c0||r<r0)});bt.push(b)}}));
 return{xy,paths,n:xy.length}}
const fits=(p,x,y)=>p.op==="x"?x*y===p.t:x+y===p.t;
function edges(p,g){const by=new Map();for(const q of g.paths){const x=p.v[q.a],y=p.v[q.b];if(x==null||y==null||!fits(p,x,y)||p.wall&&q.bt.some(i=>p.wall[i]))continue;const a=Math.min(q.a,q.b),b=Math.max(q.a,q.b),k=a*g.n+b;let e=by.get(k);if(!e)by.set(k,e={a,b,w:[]});e.w.push(q)}return[...by.values()]}
const empty=(p,g)=>{const o=new Uint8Array(g.n);for(let i=0;i<g.n;i++)if(p.v[i]==null&&!(p.wall&&p.wall[i]))o[i]=1;return o};
const free=(e,o)=>e.w.find(w=>w.bt.every(x=>o[x]));
function reach(p,g,E,e){const o=empty(p,g),L=p.last,isL=L!=null&&(e.a===L||e.b===L);let ch=true;
 while(ch){ch=false;if(!isL&&free(e,o))return true;for(const f of E){if(f.a===e.a||f.a===e.b||f.b===e.a||f.b===e.b||f.a===L||f.b===L||o[f.a]&&o[f.b])continue;if(free(f,o)){o[f.a]=o[f.b]=1;ch=true}}}
 return isL?p.v.every((x,i)=>x==null||i===e.a||i===e.b||o[i])&&!!free(e,o):!!free(e,o)}
function solve(p,g,r2){let E=edges(p,g);const n=g.n,mate=Array(n).fill(-1),live=[];for(let i=0;i<n;i++)if(p.v[i]!=null)live.push(i);
 const log=[];let lone=-1,big=null,bigc=null;
 if(p.mode==="einzel"){const c={};live.forEach(i=>c[p.v[i]]=(c[p.v[i]]||0)+1);for(const x in c){const y=p.op==="x"?p.t/x:p.t-x;if(+x!==y&&c[x]>(c[y]||0)){big=+x}}if(big==null)return{ok:false,open:99}}
 let used2=0,round=0;const left=()=>live.filter(i=>mate[i]<0&&i!==lone);
 for(;;){const A=Array.from({length:n},()=>[]);for(const e of E){A[e.a].push(e);A[e.b].push(e)}
  let hit=false;for(const i of left())if(!A[i].length){if(lone<0&&p.v[i]===big){lone=i;log.push({lone:i});hit=true}else return{ok:false,open:99}}
  round++;for(const i of left()){if(mate[i]>=0||A[i].length!==1||p.v[i]===big&&lone<0)continue;const e=A[i][0];if(!E.includes(e))return{ok:false,open:99};mate[e.a]=e.b;mate[e.b]=e.a;log.push({i,e,round});hit=true;E=E.filter(x=>x===e||x.a!==e.a&&x.b!==e.a&&x.a!==e.b&&x.b!==e.b)}
  if(!left().length)break;if(hit)continue;
  if(!r2)break;const k=E.filter(e=>mate[e.a]<0&&!reach(p,g,E,e));if(!k.length)break;used2+=k.length;log.push({cut:k});E=E.filter(e=>!k.includes(e))}
 const open=left().length;return{ok:!open,open,mate,lone,used2,round,log}}
// Layout: clear a full board at random, longer pairs preferred
function layout(m,C,R,g,rnd,wall,hole,lone){const o=new Uint8Array(g.n);if(hole>=0)o[hole]=1;let left=g.n-(hole>=0?1:0);const out=[];if(wall)wall.forEach((w,i)=>{if(w)left--});
 while(left>(lone>=0?1:0)){const c=g.paths.filter(q=>!o[q.a]&&!o[q.b]&&q.a!==lone&&q.b!==lone&&!(wall&&(wall[q.a]||wall[q.b]))&&q.bt.every(x=>o[x]));if(!c.length)return null;let s=0;const w=c.map(q=>s+=1+3*q.bt.length);const z=rnd()*s,q=c[w.findIndex(x=>x>z)];o[q.a]=o[q.b]=1;out.push(q);left-=2}return out}
// Wrong pairs with free sight at the start (t) and right ones (good)
const traps=(p,g,mate)=>{const o=empty(p,g);let t=0,good=0;for(const e of edges(p,g))if(free(e,o)&&e.a!==p.last&&e.b!==p.last)mate[e.a]===e.b?good++:t++;return{t,good}};
function gen(m,size,lv,seed){const[C,R]=size,g=geo(m,C,R),rnd=rng(seed*7919+C*31+R),ri=k=>Math.floor(rnd()*k);
 let t=10,op="+",D=[1,2,3,4,5,6,7,8,9];if(m==="summe"){t=[12,13,14,15,16][ri(5)];D=[];for(let i=1;i<t;i++)D.push(i)}
 if(m==="mal"){op="x";t=g.n<30?24:g.n>90?60:[48,60][ri(2)];D=[];for(let i=2;i<=t/2;i++)if(t%i===0)D.push(i)}
 let best=null,miss=0;for(let tr=0;tr<40&&miss<4000;tr++){let wall=null,hole=-1,lone=-1;
  if(m==="mauer"){wall=Array(g.n).fill(0);let k=Math.round(g.n/20)*2;while(k>0){const i=ri(g.n);if(!wall[i]){wall[i]=1;k--}}}
  if(m==="einzel"){hole=ri(g.n);do lone=ri(g.n);while(lone===hole)}
  const L=layout(m,C,R,g,rnd,wall,hole,lone);if(!L){miss++;tr--;continue}
  const p={mode:m,size:[C,R],lv,C,R,t,op,wall,v:Array(g.n).fill(null)},d=L.map(()=>D[ri(D.length)]),inv=x=>op==="x"?t/x:t-x;
  const last=L[L.length-1];if(m==="schluss")p.last=rnd()<.5?last.a:last.b;
  const put=k=>{p.v[L[k].a]=d[k];p.v[L[k].b]=inv(d[k])};L.forEach((_,k)=>put(k));if(lone>=0){do p.v[lone]=D[ri(D.length)];while(p.v[lone]*2===t)}
  const mate=Array(g.n).fill(-1);L.forEach(q=>{mate[q.a]=q.b;mate[q.b]=q.a});
  const N=L.length,want={leicht:.12,mittel:.3,schwer:.5}[lv]*N;
  const cost=()=>{const s=solve(p,g,lv==="schwer"),T=traps(p,g,mate).t;let c=Math.min(s.open,60)*2;c+=lv==="leicht"?Math.max(0,T-want):Math.max(0,want-T);return{c,s,T}};
  let cur=cost();const lim=g.n>90?2500:1500;for(let k=0;k<lim&&cur.c>.5;k++){const j=ri(N),od=d[j],oj=ri(N),o2=d[oj];d[j]=D[ri(D.length)];put(j);if(rnd()<.3){d[oj]=D[ri(D.length)];put(oj)}const q=cost();if(q.c<=cur.c||rnd()<.01)cur=q;else{d[oj]=o2;put(oj);d[j]=od;put(j)}}
  if(!cur.s.ok)continue;const s1=solve(p,g,false),need=!s1.ok;p.mate=cur.s.mate;p.lone=cur.s.lone;p.sol=L.map(q=>[q.a,q.b]);p.traps=cur.T;p.need=need;
  if(p.mate.some((x,i)=>x!==mate[i]))throw"mate";
  const sc=(lv==="schwer"&&!need?5:0)+cur.c;if(!best||sc<best.sc)best={sc,p};if(sc<=.5||tr>(g.n>90?6:25)&&best)break}
 return best&&best.p}
// May the pair e go now? o: empty cells. The number of Schlussstein only goes with the last pair
const can=(p,o,e)=>!o[e.a]&&!o[e.b]&&!!free(e,o)&&(p.last==null||e.a!==p.last&&e.b!==p.last||p.v.every((x,i)=>x==null||o[i]||i===e.a||i===e.b));
// The easiest next pair for a state that still works out: what follows first, as far as it may go now. one: cell that has no other partner left
function next(p,g,o){const q={...p,v:p.v.map((x,i)=>o[i]?null:x)},s=solve(q,g,true);let k=0;
 // Cells cleared since the start are empty, walls stay
 for(const l of s.log){if(l.cut)k=1;if(l.e&&can(p,o,l.e))return{a:l.e.a,b:l.e.b,one:k||l.round>1?-1:l.i}}
 const e=edges(q,g).find(e=>p.mate[e.a]===e.b&&can(p,o,e));return e?{a:e.a,b:e.b,one:-1}:null}
// Exhaustive check for small boards (tests only): every way to clear the board uses the same pairs
function brute(p,g){g=g||geo(p.mode,p.C,p.R);const E=edges(p,g),o=empty(p,g),dead=new Map(),sols=new Set(),want=p.mode==="einzel"?1:0;let left=p.v.filter(x=>x!=null).length,nodes=0;
 const go=()=>{if(left===want)return[""];const key=o.join("");if(dead.has(key))return dead.get(key);if(++nodes>4e5)throw"big";const r=new Set();E.forEach((e,i)=>{if(o[e.a]||o[e.b]||!free(e,o)||left>2&&(e.a===p.last||e.b===p.last))return;o[e.a]=o[e.b]=1;left-=2;for(const s of go())r.add([...(s?s.split(","):[]),i].sort((a,b)=>a-b).join(","));o[e.a]=o[e.b]=0;left+=2});const a=[...r];dead.set(key,a);return a};
 return{n:go().length,nodes}}
return{geo,edges,empty,free,can,fits,solve,next,gen,brute,traps}},TO=TOF();
return TO},
keiro:()=>{// Rechenweg (Keiro): board, equations, generator and solver. The same code for all types.
// Every cell holds a digit or a sign. A snake is a way over neighbouring cells that reads as a true equation, and all snakes together fill the board.
// A puzzle p: mode, size [w,h], level, ch (one character per cell: 0-9 + - * / =), sol (the snakes, each a list of cells in reading order);
// holes (Lücken), wall (Mauern, pairs of cells; a few also in Waben, Randlos and Verdeckt), hid (Verdeckt: cells shown as ?), left (Übrig: how many digits stay over)
// A snake has 5 to LMAX cells: a rule the player knows, so the solver may rely on it.
// The generator uses no clock and no Math.random(), so the daily puzzle is the same on every device.
// A function, so that its text can also run in a worker (see find() in keiro.html)
const KEF=()=>{
const LMAX=9,LMIN=5;
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mix=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const HR=Math.sqrt(3)/2,HS=1/Math.sqrt(3);
// Cells with centre, corners and neighbours. W, H: size of the drawing in cells, nb: neighbours; wr(a,b): the step from a to b leads over the edge (Randlos)
function board(m,W,H,holes,wall){const hex=m==="waben",C=[],at=new Map(),cut=new Set((wall||[]).flatMap(([a,b])=>[a+","+b,b+","+a]));
  for(let r=0;r<H;r++)for(let c=0;c<W;c++){if(holes&&holes.includes(r*W+c))continue;const x=hex?c+.5+(r%2?.5:0):c+.5,y=hex?HS+r*HR:r+.5;at.set(c+","+r,C.length);C.push({x,y,c,r,id:r*W+c,
    v:hex?[0,1,2,3,4,5].map(k=>[x+HS*Math.sin(k*Math.PI/3),y-HS*Math.cos(k*Math.PI/3)]):[[x-.5,y-.5],[x+.5,y-.5],[x+.5,y+.5],[x-.5,y+.5]]})}
  const nb=C.map((q,i)=>{const k=q.r&1,D=hex?[[1,0],[-1,0],[k,1],[k-1,1],[k,-1],[k-1,-1]]:[[1,0],[0,1],[-1,0],[0,-1]];
    return[...new Set(D.map(([a,b])=>m==="randlos"?at.get((q.c+a+W)%W+","+(q.r+b+H)%H):at.get((q.c+a)+","+(q.r+b))))].filter(j=>j!==undefined&&!cut.has(i+","+j))});
  return{m,C,nb,n:C.length,hex,W:hex?W+.5:W,H:hex?2*HS+(H-1)*HR:H,wr:(a,b)=>m==="randlos"&&(Math.abs(C[a].c-C[b].c)>1||Math.abs(C[a].r-C[b].r)>1)}}
const view=p=>board(p.mode,p.size[0],p.size[1],p.holes,p.wall);
// Value of a calculation as a fraction [n,d]; null: can't be read, 0: divides by 0
function calc(s){if(!/^(0|[1-9]\d*)([-+*\/](0|[1-9]\d*))*$/.test(s))return null;const N=s.split(/[-+*\/]/),O=s.replace(/\d+/g,"");let sn=0,sd=1,tn=+N[0],td=1,sg=1;
  for(let i=0;i<O.length;i++){const o=O[i],b=+N[i+1];if(o==="*")tn*=b;else if(o==="/"){if(!b)return 0;td*=b}else{sn=sn*td+sg*tn*sd;sd*=td;tn=b;td=1;sg=o==="+"?1:-1}}
  return[sn*td+sg*tn*sd,sd*td]}
// Is this text a true equation of the type? Right of the = stands one number, in Beide Seiten a calculation on both sides
function isEq(s,m){const p=s.split("=");if(p.length!==2||!/[-+*\/]/.test(p[0]))return false;if(m==="beide"?!/[-+*\/]/.test(p[1]):!/^\d+$/.test(p[1]))return false;const a=calc(p[0]),b=calc(p[1]);return!!a&&!!b&&a[0]*b[1]===b[0]*a[1]}
// What a list of cells reads: [text, the digit behind a ?] or null. A snake may be drawn from either end
function read(p,L){for(const Q of[L,L.slice().reverse()]){const h=p.hid?Q.filter(c=>p.hid.includes(c)):[];if(h.length>1)return null;
    if(!h.length){const s=Q.map(c=>p.ch[c]).join("");if(isEq(s,p.mode))return{s,cells:Q}}
    else for(const d of[p.ch[h[0]],..."0123456789"]){const s=Q.map(c=>c===h[0]?d:p.ch[c]).join("");if(isEq(s,p.mode))return{s,cells:Q,h:h[0],d}}}return null}
// ---- Every snake that fits into the board, once per set of cells ----
function all(g,ch,m,hid){const n=g.n,H=new Uint8Array(n);if(hid)for(const c of hid)H[c]=1;const dig=c=>H[c]||ch[c]>="0"&&ch[c]<="9";
  // Steps to the nearest =, so that ways without one end early
  const D=new Int16Array(n).fill(99),q=[];for(let c=0;c<n;c++)if(ch[c]==="="&&!H[c]){D[c]=0;q.push(c)}for(let i=0;i<q.length;i++)for(const d of g.nb[q[i]])if(D[d]>D[q[i]]+1){D[d]=D[q[i]]+1;q.push(d)}
  const seen=new Set(),out=[],on=new Uint8Array(n),L=[],two=m==="beide";const add=()=>{const k=L.slice().sort((a,b)=>a-b).join();if(!seen.has(k)){seen.add(k);out.push(L.slice())}};
  // s: text so far, nm: digits of the current number, z: it began with 0, op: a sign was there, wild: a ? was used
  const right=(c,v,i,wild)=>{for(const d of g.nb[c]){if(on[d]||L.length>=LMAX||!dig(d)||H[d]&&wild||!H[d]&&ch[d]!==v[i])continue;on[d]=1;L.push(d);if(i+1===v.length)add();else right(d,v,i+1,wild||H[d]);L.pop();on[d]=0}};
  const both=(c,s,v,nm,z,op,wild)=>{for(const d of g.nb[c]){if(on[d]||L.length>=LMAX||H[d]&&wild)continue;on[d]=1;L.push(d);
      if(dig(d)){if(!(z&&nm))for(const x of H[d]?"0123456789":ch[d]){const t=s+x;if(op){const w=calc(t);if(w&&w[0]*v[1]===v[0]*w[1])add()}both(d,t,v,nm+1,nm?z:x==="0",op,wild||H[d])}}
      else if(nm&&ch[d]!=="=")both(d,s+ch[d],v,0,false,true,wild);L.pop();on[d]=0}};
  const left=(c,s,nm,z,op,wild)=>{for(const d of g.nb[c]){if(on[d]||L.length+D[d]>=LMAX-1||H[d]&&wild)continue;
      if(dig(d)){if(z||nm>2)continue;on[d]=1;L.push(d);for(const x of H[d]?"0123456789":ch[d])left(d,s+x,nm+1,!nm&&x==="0",op,wild||H[d]);L.pop();on[d]=0}
      else if(nm){if(ch[d]==="="){if(!op)continue;const v=calc(s);if(!v)continue;on[d]=1;L.push(d);if(two)both(d,"",v,0,false,false,wild);else if(v[0]>=0&&v[0]%v[1]===0){const t=String(v[0]/v[1]);if(L.length+t.length<=LMAX)right(d,t,0,wild)}L.pop();on[d]=0}
        else{on[d]=1;L.push(d);left(d,s+ch[d],0,false,true,wild);L.pop();on[d]=0}}}};
  for(let c=0;c<n;c++)if(dig(c)&&D[c]<LMAX-1){on[c]=1;L.push(c);for(const x of H[c]?"0123456789":ch[c])left(c,x,1,x==="0",false,H[c]);L.pop();on[c]=0}
  return out}
// ---- Which snakes fill the board? Up to max solutions, null when it takes too long. left: digits that stay over ----
function covers(g,E,must,left,max,lim){const n=g.n,at=Array.from({length:n},()=>[]),alive=new Int32Array(E.length),cnt=new Int32Array(n),used=new Uint8Array(n),sols=[],cur=[];let nodes=0,rest=n,over=false;
  E.forEach((e,i)=>e.forEach(c=>{at[c].push(i);cnt[c]++}));
  const put=i=>{for(const c of E[i]){used[c]=1;for(const j of at[c])if(!alive[j]++)for(const d of E[j])cnt[d]--}rest-=E[i].length},
    off=i=>{rest+=E[i].length;for(let k=E[i].length-1;k>=0;k--){const c=E[i][k];used[c]=0;for(const j of at[c])if(!--alive[j])for(const d of E[j])cnt[d]++}};
  const go=()=>{if(++nodes>lim){over=true;return}let b=-1,v=1e9,dead=0;for(let c=0;c<n;c++)if(!used[c]){if(must[c]){if(cnt[c]<v){v=cnt[c];b=c}}else if(!cnt[c])dead++}
    if(rest<left||dead>left)return;if(b<0){if(rest===left)sols.push(cur.slice());return}if(!v)return;
    for(const i of at[b])if(!alive[i]){cur.push(i);put(i);go();off(i);cur.pop();if(over||sols.length>=max)return}};
  go();return over&&sols.length<max?null:sols}
// How far logic alone gets. 1: a cell that only one snake can fill. 2: also, a snake that would leave a cell nobody can fill is out. 9: neither is enough
function grade(g,E,must){const n=g.n,al=E.map(()=>true),at=Array.from({length:n},()=>[]),done=new Uint8Array(n);E.forEach((e,i)=>e.forEach(c=>at[c].push(i)));let lv=1,k=0,rounds=0;const need=must.reduce((a,b)=>a+b,0);
  const hit=(i,f)=>{for(const c of E[i])for(const j of at[c])if(j!==i&&al[j])f(j)};
  for(;;){let ch=false;for(let c=0;c<n;c++)if(must[c]&&!done[c]){const A=at[c].filter(i=>al[i]);if(!A.length)return{lv:9,rounds};if(A.length===1){hit(A[0],j=>{al[j]=false});for(const d of E[A[0]])if(!done[d]){done[d]=1;if(must[d])k++}ch=true}}
    if(k===need)return{lv,rounds};rounds++;if(ch)continue;lv=2;
    for(let i=0;i<E.length&&!ch;i++)if(al[i]&&!done[E[i][0]]){const o=new Set(E[i]),x=new Set();hit(i,j=>x.add(j));const cs=new Set();for(const j of x)for(const d of E[j])if(must[d]&&!done[d]&&!o.has(d))cs.add(d);
      for(const d of cs)if(!at[d].some(j=>al[j]&&!x.has(j)&&j!==i)){al[i]=false;ch=true;break}}
    if(!ch)return{lv:9,rounds}}}
// ---- Equations for the generator, by length. Only whole numbers on the way, nothing below 0, no single 0, nothing times or divided by 1 ----
const pool={};
function eqs(m,lvl){const key=(m==="mal"||m==="beide"?m:"")+lvl;if(pool[key])return pool[key];const r=rng(77),B=Array.from({length:LMAX+1},()=>[]),S=new Set(),ops=m==="mal"?"**/":lvl==="leicht"?"+-":lvl==="mittel"?"++--**/":"+-**//",
    // Largest number to add or take away, largest result, how often one sign is enough (Jo, 2026-12-29: easier than the first draft)
    [top,most,one]=lvl==="leicht"?[20,m==="mal"?100:30,1]:lvl==="mittel"?[50,100,.85]:[80,200,.6];
  const side=k=>{let s="",sum=0,t=0,sg=1,o="";for(let i=0;i<=k;i++){const z=r(),mul=o==="*"||o==="/",nx=()=>z<(mul?.8:k>1?.72:.45)?2+(r()*8|0):10+(r()*(mul?lvl==="schwer"?15:3:top-9)|0);let x=nx();if(!mul&&z<.06)x=1;
        if(o==="/")for(let j=0;j<14&&(t%x);j++)x=nx();if(o==="/"&&t%x)return null;t=o==="*"?t*x:o==="/"?t/x:x;s+=x;if(sum+sg*t<0)return null;if(i===k)return[s,sum+sg*t];
        o=ops[r()*ops.length|0];
        // A division needs something to divide: a product of two small numbers
        if(o==="/"&&!i){const d=2+(r()*8|0),q=2+(r()*11|0);if(k===1){t=d*q;return[t+"/"+d,q]}if(t<10){t=d*q;s=String(t)}}
        if(o==="+"||o==="-"){sum+=sg*t;sg=o==="+"?1:-1;t=0}s+=o}};
  const by=new Map();for(let i=0;i<60000;i++){const a=side(m==="beide"?(r()<.8?1:2):r()<one?1:2);if(!a||!a[1]||a[1]>most)continue;
    if(m==="beide"){const l=by.get(a[1])||[];if(l.length){const b=l[r()*l.length|0],s=a[0]+"="+b;if([...a[0]].sort().join()!==[...b].sort().join()&&s.length<=LMAX&&!S.has(s)){S.add(s);B[s.length].push(s)}}if(l.length<30)l.push(a[0]);by.set(a[1],l);continue}
    const s=a[0]+"="+a[1];if(s.length<=LMAX&&!S.has(s)){S.add(s);B[s.length].push(s)}}
  return pool[key]=B}
// ---- One way through all cells, later cut into snakes: grow at the end, otherwise turn a piece around ----
function way(g,r){for(let tr=0;tr<30;tr++){const q=[r()*g.n|0],s=new Int16Array(g.n).fill(-1);s[q[0]]=0;
  for(let it=0;it<g.n*700;it++){const e=q[q.length-1];if(q.length===g.n&&it>g.n*12)return q;const f=g.nb[e].filter(c=>s[c]<0);
   if(f.length&&r()<.95){const c=f[r()*f.length|0];s[c]=q.length;q.push(c)}
   else if(g.nb[e].length){const c=g.nb[e][r()*g.nb[e].length|0],i=s[c];if(i<0||i>=q.length-2)continue;const t=q.splice(i+1).reverse();for(const v of t){s[v]=q.length;q.push(v)}}
   if(r()<.03){q.reverse();q.forEach((c,i)=>s[c]=i)}}}return null}
// Lengths of the snakes that add up to n
function lens(n,lo,hi,r){const ok=new Uint8Array(n+1);ok[0]=1;for(let i=1;i<=n;i++)for(let l=lo;l<=hi;l++)if(i>=l&&ok[i-l])ok[i]=1;if(!ok[n])return null;const o=[];while(n){const a=[];for(let l=lo;l<=hi;l++)if(n>=l&&ok[n-l])a.push(l);const l=a[r()*a.length|0];o.push(l);n-=l}return o}
const LEFT=n=>n<30?2:n<60?3:n<100?5:7;
function make(m,size,lvl,seed){const r=rng(seed),[W,H]=size,big=W*H,B=eqs(m,lvl),diff=lvl==="schwer";
  for(let tr=0;tr<40;tr++){let g=board(m,W,H),q=way(g,r),holes=null;if(!q)continue;
    // Holes: where the way makes a U-turn, the two cells of the bend are taken out
    if(m==="luecken"){const ho=new Set(),w=q.slice();let t=Math.max(1,Math.round(big*.05));for(const i of mix([...Array(w.length-3).keys()],r)){if(!t)break;const[a,b,c,d]=w.slice(i,i+4);if([a,b,c,d].includes(undefined)||!g.nb[a].includes(d)||[b,c].some(x=>g.nb[x].some(y=>ho.has(y))))continue;ho.add(b);ho.add(c);w[i+1]=w[i+2]=undefined;t--}
      if(!ho.size)continue;holes=[...ho].sort((a,b)=>a-b);const old=g.C;g=board(m,W,H,holes);const at=new Map(g.C.map((c,i)=>[c.id,i]));q=w.filter(c=>c!==undefined).map(c=>at.get(old[c].id))}
    const n=g.n,left=m==="uebrig"?LEFT(n):0,L=lens(n-left,m==="beide"?7:LMIN,m==="beide"||diff?LMAX:lvl==="leicht"?7:8,r);if(!L)continue;
    // The digits that stay over lie between the snakes
    const gap=L.map(()=>0);for(let i=0;i<left;i++)gap[r()*L.length|0]++;const S=[],free=[];{let i=0;L.forEach((l,k)=>{for(let j=0;j<gap[k];j++)free.push(q[i++]);const s=q.slice(i,i+l);i+=l;S.push(r()<.5?s:s.reverse())})}
    const ch=Array(n).fill("0"),own=new Int16Array(n).fill(-1);S.forEach((s,i)=>s.forEach(c=>own[c]=i));
    const fill=i=>{const l=B[S[i].length];if(!l.length)return false;const e=l[r()*l.length|0];S[i].forEach((c,k)=>ch[c]=e[k]);return true};if(!S.every((_,i)=>fill(i)))continue;for(const c of free)ch[c]=String(r()*10|0);
    let wall=null;if(m==="mauern"){const o=new Set();S.forEach(s=>s.forEach((c,k)=>{if(k)o.add(c+","+s[k-1]).add(s[k-1]+","+c)}));const E=[];g.nb.forEach((l,c)=>l.forEach(d=>{if(d>c&&!o.has(c+","+d))E.push([c,d])}));wall=mix(E,r).slice(0,Math.round(E.length*.35));g=board(m,W,H,null,wall)}
    let hid=null;const hide=i=>{const a=S[i].filter(c=>ch[c]>="0");return a[r()*a.length|0]};if(m==="verdeckt"){const k=mix(S.map((_,i)=>i),r).slice(0,Math.max(2,Math.round(S.length*(diff?.75:lvl==="mittel"?.5:.3))));hid=k.map(hide)}
    const key=c=>c.slice().sort((a,b)=>a-b).join(),mine=new Set(S.map(key));
    const must=()=>ch.map(c=>!left||!(c>="0"&&c<="9")?1:0),look=lim=>{const E=all(g,ch,m,hid);if(E.length>lim)return{E};const M=must(),so=covers(g,E,M,left,2,20000);return{E,so,G:so&&so.length===1?grade(g,E,M):null}},
      redo=i=>{fill(i);if(hid){const k=hid.findIndex(c=>own[c]===i);if(k>=0)hid[k]=hide(i)}if(left&&r()<.4){const c=free[r()*free.length|0];ch[c]=String(r()*10|0)}},
      snakes=L=>{const o=[];for(const c of L)if(own[c]>=0)o.push(own[c]);return o};
    // First until there is exactly one solution: a new equation for a snake where the solutions differ
    let A=null;for(let it=0;it<60;it++){A=look();if(A.G&&A.G.lv<9)break;let bad=[];if(A.so&&A.so.length>1)for(const s of A.so){for(const i of s)if(!mine.has(key(A.E[i])))bad.push(...snakes(A.E[i]));if(bad.length)break}
      if(!bad.length)bad=S.map((_,i)=>i);redo(bad[r()*bad.length|0]);A=null}
    if(!A)continue;
    // Then the number of decoys (true equations that don't belong to the solution) is brought to what the level asks for
    const D=()=>A.E.length-S.length,off=()=>Math.max(D()-T[1],T[0]-D(),0)+(lvl==="leicht"&&A.G.lv>1?3:0),T=target(n,lvl),tries=lvl==="leicht"?(n<60?260:320):n<60?150:100,help=m==="waben"||m==="randlos"||m==="verdeckt";
    for(let it=0;it<(help&&n>35?tries*.3:tries)&&off();it++){const o=off(),B0=A,c0=ch.slice(),h0=hid&&hid.slice();
      // Too many: mostly the snake that lies in most of the decoys
      let i=r()*S.length|0;if(D()>T[1]){const k=S.map(()=>0);for(const e of A.E)for(const c of e)if(own[c]>=0)k[own[c]]++;for(let j=0;j<3;j++){const x=r()*S.length|0;if(k[x]>k[i])i=x}}redo(i);
      A=look(D()>T[1]?A.E.length:1e9);if(!A.G||A.G.lv===9||off()>o){A=B0;c0.forEach((c,i)=>ch[i]=c);if(hid)hid=h0}}
    // With many neighbours, or with hidden digits, too many decoys stay. Then red walls between the ways take them away, first the wall that stops the most
    if(help&&D()>T[1]){wall=[];let E=A.E;const cnt=()=>E.length-S.length;
      while(cnt()>T[1]){const K=new Map();for(const e of E)if(!mine.has(key(e)))for(let k=1;k<e.length;k++){const a=Math.min(e[k],e[k-1]),b=Math.max(e[k],e[k-1]);if(own[a]!==own[b]&&!g.wr(a,b))K.set(a*1000+b,(K.get(a*1000+b)||0)+1)}
        let w=-1,v=0;for(const[k,n]of K)if(n>v){v=n;w=k}if(w<0)break;wall.push([w/1000|0,w%1000]);g=board(m,W,H,holes,wall);E=all(g,ch,m,hid)}
      A.E=E;A.G=grade(g,E,must())}
    return{mode:m,size,level:lvl,ch:ch.join(""),sol:S,dec:D(),...(holes?{holes}:{}),...(wall?{wall}:{}),...(hid?{hid}:{}),...(left?{left}:{}),lg:A.G.lv}}
  return null}
// How many decoys a level has: hardly any, a few, many (Jo, 2026-12-29: the decoys belong to the level, not to a type)
const target=(n,l)=>l==="leicht"?[0,Math.round(n*.03)]:l==="mittel"?[Math.round(n*.04),Math.round(n*.09)]:[Math.round(n*.12),Math.round(n*.2)];
const gen=make;
return{LMAX,LMIN,rng,mix,board,view,calc,isEq,read,all,covers,grade,gen,target}};
const KE=KEF();
return KE},
suiso:()=>{// Wasserstand (Suisō, known as Aquarium): generator and solver that only uses logical steps. One code for all variants, runs in a worker.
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
const hexm=m=>m==="waben";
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
  const used=new Set(),V=[];(X.pipe||[]).forEach(([a,b])=>{const cs=[...T[C[a].t].c,...T[C[b].t].c],y0=Math.min(T[C[a].t].y0,T[C[b].t].y0),y1=Math.max(T[C[a].t].y1,T[C[b].t].y1),o=[];used.add(C[a].t);used.add(C[b].t);for(let h=y1+1;h>=y0;h--)o.push(wet(cs,y=>y>=h?2:0));V.push({c:cs,o,y0,y1})});
  T.forEach((t,k)=>{if(used.has(k))return;const H=t.y1-t.y0+1,o=[];
    if(t.c.every(i=>rock.has(i)))o.push(new Map());
    else if(m==="oel"){for(let a=0;a<=H;a++)for(let b=0;a+b<=H;b++)o.push(wet(t.c,y=>y>t.y1-a?2:y>t.y1-a-b?3:0))}
    else if(m==="halb"){for(let a=0;a<=2*H;a++)o.push(wet(t.c,y=>Math.max(0,Math.min(2,a-2*(t.y1-y)))))}
    else for(let a=0;a<=H;a++)o.push(wet(t.c,y=>t.gas?(y<t.y0+a?2:0):(y>t.y1-a?2:0)));V.push({c:t.c,o,t:k,y0:t.y0,y1:t.y1,gas:t.gas})});
  p.V=V;const two=m==="oel";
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
  const go=i=>{if(k>1)return;if(i===n){k++;return}for(const a of add[i]){let ok=true;for(let j=0;j<L.length;j++){S[j]+=a[j];const T=okS(p,L[j]),M=Math.max(...T);if(p.m!=="oel"&&S[j]>M||last[j]===i&&!T.includes(S[j]))ok=false}if(ok)go(i+1);for(let j=0;j<L.length;j++)S[j]-=a[j]}};go(0);return k}
// Waben: three directions make it easy, so some numbers go away (part: 0 to .5)
const AVG=n=>n<=6?5:n<=8?5.6:n<=10?6.2:7;
function attempt(m,n,R,part=0){const B=board(m,n),N=B.C.length,g=tanks(B,R,hexm(m)?AVG(2*n-1)*.9:AVG(n)*(m==="oel"?1.15:1));let X={},p=mk(m,n,g,X);if(p.T.some(t=>t.y1-t.y0>(m==="oel"?5:6)))return null;
  if(p.T.filter(t=>t.y1===t.y0).length>p.T.length*.25)return null;
  if(m==="fels"){const r=[];for(const c of shuf([...Array(N).keys()],R)){if(r.length>=N*.13)break;const t=p.T[p.C[c].t];if(t.c.filter(i=>p.C[i].y===p.C[c].y&&!r.includes(i)).length>1)r.push(c)}X.rock=r;X.w=g.map(t=>[...new Set(g)].indexOf(t))}
  if(m==="dampf"){const e=shuf(p.T.map((t,i)=>i).filter(i=>p.T[i].y1>p.T[i].y0),R);X.gas=e.slice(0,Math.round(p.T.length*.42))}
  if(m==="rohr"){const P=[],u=new Set();for(const a of shuf([...Array(N).keys()],R)){const b=p.C[a].n[0];if(b==null)continue;const s=p.C[a].t,t=p.C[b].t;if(s===t||u.has(s)||u.has(t))continue;const y=p.C[a].y;if(y!==Math.min(p.T[s].y1,p.T[t].y1)||y<Math.max(p.T[s].y0,p.T[t].y0))continue;if(p.T[s].y0===p.T[s].y1&&p.T[t].y0===p.T[t].y1)continue;P.push([a,b]);u.add(s);u.add(t);if(P.length>=Math.round(p.T.length/4.2))break}if(P.length<2)return null;X.pipe=P}
  const N0=p.V.length;p=mk(m,n,X.rock?parts(B.C,g,new Set(X.rock)):g,X);let z=p.V.map(v=>{const H=v.o.length;return R()<.8&&H>2?1+(R()*(H-2)|0):R()*H|0});
  const lie=m==="daneben"?p.L.map(()=>R()<.5?-2:2):null;
  const set=z=>{sums(p,z);if(lie)p.L.forEach((l,i)=>{l.lie=1;let d=lie[i];if(l.s+d<0||l.s+d>2*l.c.length)d=lie[i]=-d;l.s0=l.s+d})},open=()=>{const r=deduce(p,full(p),1e9);return r.D.map(x=>one(x)?0:1)};
  set(z);let o=open(),u=o.reduce((a,b)=>a+b,0);for(let it=0;u&&it<60;it++){const w=o.flatMap((x,i)=>x?[i]:[]),i=w[R()*w.length|0],e=z.slice();e[i]=R()*p.V[i].o.length|0;set(e);const o2=open(),u2=o2.reduce((a,b)=>a+b,0);if(u2<=u){z=e;o=o2;u=u2}else set(z)}
  if(u)return null;set(z);p.z=z;const val=new Array(N).fill(0);p.V.forEach((v,i)=>v.o[z[i]].forEach((x,c)=>val[c]=x));p.sol=val;
  const f=val.reduce((a,x)=>a+(x?x===1?.5:1:0),0)/(N-p.rock.size);if(f<.32||f>.7)return null;
  if(p.V.filter((v,i)=>z[i]>0&&(m==="oel"||z[i]<v.o.length-1)).length<(X.rock?N0:p.V.length)*.42)return null;if(m==="oel"&&val.filter(x=>x===3).length<N*.14)return null;
  if(m==="verdeckt"||part){const M=part||.38;let k=0;for(const l of shuf(p.L,R)){l.hid=1;if(deduce(p,full(p),1e9).ok){if(++k>=p.L.length*M)break}else l.hid=0}if(k<p.L.length*M*.55)return null}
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
const TOP=3100,SIDE=m=>m==="waben"?3:6,STEP=m=>m==="waben"?1:2;
const pack=(p,mode)=>({mode,n:p.n,g:p.C.map(c=>c.t),X:p.X,z:p.z,h:p.L.flatMap((l,i)=>l.hid?[i]:[]),s0:p.L[0].lie?p.L.map(l=>l.s0):null,k:p.k});
function open(q){const p=mk(q.mode,q.n,q.g,q.X||{});p.mode=q.mode;p.z=q.z;sums(p,q.z);if(q.s0)p.L.forEach((l,i)=>{l.lie=1;l.s0=q.s0[i]});(q.h||[]).forEach(i=>p.L[i].hid=1);
  p.sol=p.C.map(()=>0);p.V.forEach((v,i)=>v.o[q.z[i]].forEach((x,c)=>p.sol[c]=x));p.own=[];p.V.forEach((v,i)=>v.c.forEach(c=>p.own[c]=i));p.k=q.k;p.day=q.day;p.raw=q;return p}
// Same seed, same puzzle. If no attempt has the wanted difficulty, the nearest one counts
function gen(mode,n,lv,seed){const R=rng(seed),j={leicht:0,mittel:1,schwer:2}[lv],i=(n-SIDE(mode))/STEP(mode),q=LEVELS[mode][i],lo=[0,q[2],q[4]][j],hi=[q[1],q[3],TOP][j],part=mode==="waben"?[0,.3,.55][j]:0;let best=null,bd=1e9;
  for(let t=0,f=0;t<6000&&f<[900,500,250,70][i];t++){const p=attempt(mode,n,R,part);if(!p||p.k==null)continue;f++;const d=p.k<lo?lo-p.k:p.k>hi?p.k-hi:0;if(d<bd){best=p;bd=d}if(!d)break}
  return best&&pack(best,mode)}
// What follows from the options D (bit masks) with the fewest fillings to compare: a new D, or null when something is wrong
function follow(p,D){for(const k of KS){const r=deduce(p,D,k,1);if(!r)return null;if(r.D.some((x,i)=>x!==D[i]))return r.D}return D}
return{rng,shuf,board,mk,deduce,full,one,scan,score,count,brute,attempt,okS,pack,open,gen,follow,LEVELS}},WS=WSF();
return WS},
takuzu:()=>{// Binär (Takuzu): generator and solver. The page also runs it in a worker, so everything is inside BNF.
// A puzzle as the page keeps it: {mode, n, sol: [0|1], giv: [0|1|null], sig: [{a, b, e}], gat: [{c: [3 cells], t}], sum: [{c: [6 cells], s}], chg: [per line], blk: [per cell]}.
// Inside the solver giv is a Map, m the mode, C the cells and L the lines (frame). val: null open, 0, 1
const BNF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,R)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pop=x=>{let n=0;while(x){n+=x&1;x>>>=1}return n};
const cache={};
// every filling of a line: never three equal, both digits equally often (odd length: one more)
function lineOpts(n,wrap){return cache[n+"_"+wrap]||(cache[n+"_"+wrap]=(()=>{const r=[];for(let m=0;m<1<<n;m++){if(Math.abs(2*pop(m)-n)>n%2)continue;let ok=true;for(let i=0;i<(wrap?n:n-2)&&ok;i++){const a=m>>i&1,b=m>>(i+1)%n&1,c=m>>(i+2)%n&1;if(a===b&&b===c)ok=false}if(ok)r.push(m)}return r})())}
const changes=(m,n)=>pop((m^m>>1)&(1<<n-1)-1);
const half=n=>cache["h"+n]||(cache["h"+n]=[...Array(1<<n).keys()].filter(m=>2*pop(m)===n));
const GATE={and:(a,b)=>a&b,or:(a,b)=>a|b,xor:(a,b)=>a^b};
function frame(m,n){const C=[],L=[];if(m==="waben"){const id={};for(let y=0;y<2*n-1;y++)for(let x=0;x<2*n-1;x++){const q=x-n+1,r=y-n+1;if(Math.abs(q+r)<n){id[[q,r]]=C.length;C.push({q,r,x:q+r/2+(n-1),y})}}
  const G=f=>{const M=new Map();C.forEach((c,i)=>{const k=f(c);M.has(k)||M.set(k,[]);M.get(k).push(i)});return[...M.values()]};
  for(const f of[c=>c.r,c=>c.q,c=>c.q+c.r])for(const c of G(f))L.push({c,k:"h"})}
 else{for(let y=0;y<n;y++)for(let x=0;x<n;x++)C.push({x,y});for(let i=0;i<n;i++)L.push({k:"r",i,c:C.map((_,j)=>j).filter(j=>C[j].y===i)});for(let i=0;i<n;i++)L.push({k:"c",i,c:C.map((_,j)=>j).filter(j=>C[j].x===i)})}
 return{m,n,C,L}}
function blocks(n,R){let g=[];const h=2,w=n/2;for(let y=0;y<n;y++)for(let x=0;x<n;x++)g.push(n%4&&0?y:(y/h|0)*2+(x/w|0));const nb=i=>{const x=i%n,y=i/n|0;return[x&&i-1,x<n-1&&i+1,y&&i-n,y<n-1&&i+n].filter((q,k)=>q!==false&&!(k===0&&!x)&&!(k===2&&!y))};
 const conn=t=>{const c=[...g.keys()].filter(i=>g[i]===t),S=new Set([c[0]]),q=[c[0]];while(q.length)for(const j of nb(q.pop()))if(g[j]===t&&!S.has(j)){S.add(j);q.push(j)}return S.size===c.length};
 for(let z=0,ok=0;z<4000&&ok<n*3;z++){const i=R()*n*n|0,a=g[i],b=g[nb(i)[R()*nb(i).length|0]];if(b==null||a===b)continue;const J=[...g.keys()].filter(j=>g[j]===b&&j!==i&&nb(j).some(k=>g[k]===a&&k!==i));if(!J.length)continue;const j=J[R()*J.length|0];g[i]=b;g[j]=a;if(conn(a)&&conn(b))ok++;else{g[i]=a;g[j]=b}}return g}
// constraints from frame + clues. giv: Map cell->shown digit
function cons(p){const Q=[],w=p.m==="randlos";for(const[li,l]of p.L.entries()){let o=lineOpts(l.c.length,w);if(p.m==="wechsel"&&p.chg[li]!=null)o=o.filter(m=>changes(m,l.c.length)===p.chg[li]);if(p.m==="fehler"&&l.k==="r"&&p.giv){const g=l.c.map((c,j)=>[j,p.giv.get(c)]).filter(x=>x[1]!=null);o=o.filter(m=>g.filter(([j,v])=>(m>>j&1)!==v).length===1)}Q.push({c:l.c,o,line:1,w,k:l.k,li})}
 if(p.blk)for(let t=0;t<p.n;t++)Q.push({c:p.C.map((_,i)=>i).filter(i=>p.blk[i]===t),o:half(p.n),cnt:1});
 for(const s of p.sig||[])Q.push({c:[s.a,s.b],o:s.e?[0,3]:[1,2],small:1});
 for(const s of p.gat||[]){const o=[];for(let m=0;m<8;m++)if(GATE[s.t](m&1,m>>1&1)===(m>>2&1))o.push(m);Q.push({c:s.c,o,small:1})}
 for(const s of p.sum||[]){const o=[];for(let m=0;m<64;m++){const b=i=>m>>i&1;if(4*(b(0)+b(3))+2*(b(1)+b(4))+b(2)+b(5)===s.s)o.push(m)}Q.push({c:s.c,o,frame:1})}return Q}
const start=p=>{const v=new Array(p.C.length).fill(null);if(p.giv&&p.m!=="fehler")p.giv.forEach((x,c)=>v[c]=x);return v};
// one constraint: simple rules, then comparison of all fillings if at most K are left. returns list of forced [cell,digit] or null (contradiction)
function force(q,v,K){const n=q.c.length,out=[];let mk=0,vl=0;for(let j=0;j<n;j++){const x=v[q.c[j]];if(x!=null){mk|=1<<j;if(x)vl|=1<<j}}const all=(1<<n)-1;if(mk===all)return q.o.includes(vl)?[]:null;
 if(q.line||q.cnt){const mx=Math.ceil(n/2),A=j=>v[q.c[(j+n)%n]],F=(j,x)=>out.push([q.c[(j+n)%n],x]);
  if(n%2===0){const one=pop(vl),z=pop(mk)-one;if(one===mx)q.c.forEach(c=>v[c]==null&&out.push([c,0]));else if(z===mx)q.c.forEach(c=>v[c]==null&&out.push([c,1]))}else{const one=pop(vl),z=pop(mk)-one;if(one===mx)q.c.forEach(c=>v[c]==null&&out.push([c,0]));else if(z===mx)q.c.forEach(c=>v[c]==null&&out.push([c,1]))}
  if(!out.length&&q.line)for(let j=0;j<(q.w?n:n-2);j++){const a=A(j),b=A(j+1),c=A(j+2);if(a!=null&&a===b&&c==null)F(j+2,1-a);if(b!=null&&b===c&&a==null)F(j,1-b);if(a!=null&&a===c&&b==null)F(j+1,1-a)}
  if(out.length)return out}
 let an=all,or=0,k=0;for(const o of q.o)if((o&mk)===vl){k++;an&=o;or|=o;if(!q.small&&k>K)return[]}
 if(!k)return null;for(let j=0;j<n;j++)if(!(mk>>j&1)){if(an>>j&1)out.push([q.c[j],1]);else if(!(or>>j&1))out.push([q.c[j],0])}return out}
function run(p,K,v=start(p),Q=cons(p),stop){let left=v.filter(x=>x==null).length;for(let ch=true;ch;){ch=false;for(const q of Q){const f=force(q,v,K);if(!f)return null;for(const[c,x]of f){if(v[c]==null){v[c]=x;ch=true;if(--left<=(stop||0)&&stop)return v}else if(v[c]!==x)return null}}}return v}
const done=v=>v&&v.every(x=>x!=null);
function fill(p,R,v0){const Q=cons(p);let bud=400;const go=v=>{if(--bud<0)return null;v=run(p,1e9,v,Q);if(!v)return null;const o=v.map((x,i)=>x==null?i:-1).filter(i=>i>=0);if(!o.length)return v;const c=o[R()*o.length|0],x=R()<.5?1:0;for(const y of[x,1-x]){const w=[...v];w[c]=y;const r=go(w);if(r)return r}return null};return go(v0||new Array(p.C.length).fill(null))}
// levels: K = how many fillings of one line are compared at most, look = how many digits one has to think ahead at most
const LIM={gleich:[[1,1,1,1],[2,2,3,4]],gatter:[[1,1,1,2],[2,3,3,4]],rechnen:[[2,2,2,3],[4,4,4,6]],wechsel:[[2,3,5,8],[4,6,14,30]],randlos:[[1,1,1,1],[1,2,2,3]],bloecke:[[1,1,1,2],[2,3,3,5]],fehler:[[2,3,4,6],[3,4,6,8]],waben:[[1,1,1,1],[1,2,2,3]],classic:[[1,1,1,1],[2,2,3,4]]};
// tw: Mittel looks at lines with two open cells, Schwer with up to four
const lim=(m,zi,lv)=>lv===0?{K:LIM[m][0][zi],look:0,tw:0}:{K:LIM[m][1][zi],tw:m==='waben'?0:lv===2?4:2,look:lv===2?(zi===0&&m==="randlos"?6:4):zi===0&&m==="randlos"?4:zi===0&&m==="waben"?2:0};
// assume digit x in cell c: do simple rules lead to a contradiction within s further digits?
function clash(v,Q,byc,c,x,s){const w=v.slice();w[c]=x;let q=[...byc[c]];const seen=[];while(q.length){const nx=new Set();for(const u of q){const f=force(u,w,1);if(!f)return seen;for(const[d,y]of f){if(w[d]==null){if(seen.length>=s)return null;w[d]=y;seen.push(d);byc[d].forEach(z=>nx.add(z))}else if(w[d]!==y)return seen}}q=[...nx]}return null}
// Third rule (Jo, 2026-12-30): no two rows and no two columns are equal. Where a line has at most T open cells, the fillings that are already
// taken by another line drop out. Returns forced [cell, digit], an empty list, or null (contradiction)
function twin(Q,v,T){const full={r:new Map(),c:new Map()},ls=Q.filter(q=>q.line&&full[q.k]);
 for(const q of ls){let m=0;if(q.c.every((c,j)=>{if(v[c])m|=1<<j;return v[c]!=null}))full[q.k].set(m,q.li)}
 for(const q of ls){const n=q.c.length;let mk=0,vl=0;q.c.forEach((c,j)=>{if(v[c]!=null){mk|=1<<j;if(v[c])vl|=1<<j}});const op=n-pop(mk);if(!op||op>T)continue;
  let an=(1<<n)-1,or=0,k=0,cut=-1;for(const o of q.o)if((o&mk)===vl){if(full[q.k].has(o)){cut=full[q.k].get(o);continue}k++;an&=o;or|=o}
  if(cut<0)continue;if(!k)return null;const out=[];for(let j=0;j<n;j++)if(!(mk>>j&1)){if(an>>j&1)out.push([q.c[j],1]);else if(!(or>>j&1))out.push([q.c[j],0])}if(out.length)return out}return[]}
// L: K, look, tw (open cells at most when the third rule is used, 0 = not used). It comes last, so v.tw counts how often it is really needed
function solve(p,L,stop){const Q=cons(p),byc=p.C.map(()=>[]);Q.forEach(q=>q.c.forEach(c=>byc[c].push(q)));let v=start(p),tw=0;
 for(;;){v=run(p,L.K,v,Q,stop);if(!v)return null;if(done(v)||(stop&&v.filter(x=>x==null).length<=stop)){v.tw=tw;return v}
  let hit=null;if(L.look)for(let c=0;c<v.length&&!hit;c++)if(v[c]==null)for(const x of[0,1])if(clash(v,Q,byc,c,x,L.look)){hit=[c,1-x];break}
  if(hit){v[hit[0]]=hit[1];continue}
  const f=L.tw?twin(Q,v,L.tw):[];if(!f)return null;if(!f.length){v.tw=tw;return v}tw++;for(const[c,x]of f)v[c]=x}}
// A start for the solution in which some rows and columns differ in two cells only, so that the third rule is needed later
function near(p,n,k,R){const v=new Array(p.C.length).fill(null),O=lineOpts(n,p.m==="randlos"),all=shuf([...Array(n).keys()],R),col=R()<.5;
 for(let t=0;t<k&&2*t+1<n;t++){const a=O[R()*O.length|0],B=O.filter(b=>pop(a^b)===2);if(!B.length)continue;const b=B[R()*B.length|0];
  [a,b].forEach((m,q)=>{const i=all[2*t+q];for(let j=0;j<n;j++)v[col?j*n+i:i*n+j]=m>>j&1})}return v}
// Two equal rows or two equal columns? The solution never has them (third rule)
function twins(p,sol){for(const k of["r","c"]){const a=p.L.filter(l=>l.k===k).map(l=>l.c.map(c=>sol[c]).join(""));if(new Set(a).size<a.length)return true}return false}
const TRY=12000;
// Pairs of nearly equal lines laid down at the start, and how often the third rule has to be needed: [from, to]
const PL=[0,[1,1,1,2],[1,2,3,3]],TW=[0,[[1,2],[1,2],[1,2],[1,2]],[[2,3],[2,4],[2,4],[2,4]]];
// Jo, 2026-12-30 (10:33): Mittel was too hard. It needs the third rule twice at most, Schwer more often but not too much. So the steps that are not
// simple are counted, too: CAP = [comparing up to four fillings of a line, comparing more, thinking ahead] at most, per size
const CAP=(m,zi,lv)=>(m==="wechsel"||m==="rechnen"?[[[2,0,0],[4,0,0],[6,1,0],[8,2,0]],[[4,0,1],[7,1,1],[10,2,2],[13,3,2]]]:
 [[[1,0,m==="waben"?1:0],[2,0,0],[3,0,0],[4,0,0]],[[3,0,1],[4,0,1],[6,0,2],[8,0,2]]])[lv-1][zi];
// Solves as a player does, the easiest step first, and notes every step that is not simple: {k: 0 compare, 1 compare more, 2 ahead, 3 third rule, f: what follows}. null: it can't be solved like this
function steps(p,lv){const Q=cons(p),byc=p.C.map(()=>[]),v=start(p),S=[],tw=p.m!=="waben";Q.forEach(q=>q.c.forEach(c=>byc[c].push(q)));
 const cmp=(a,b,k)=>{for(const K of a)for(const q of Q){const f=force(q,v,K);if(f&&f.length)return{k,f}}return b?b():null};
 for(;;){if(!run(p,1,v,Q))return null;if(done(v))return S;
  const h=cmp([2,3],()=>{const f=tw?twin(Q,v,2):[];return f&&f.length?{k:3,f}:null},0)||cmp([4],()=>{const f=tw&&lv===2?twin(Q,v,4):[];return f&&f.length?{k:3,f}:null},0)||(()=>{for(const s of[2,4])for(let c=0;c<v.length;c++)if(v[c]==null)for(const x of[0,1])if(clash(v,Q,byc,c,x,s))return{k:2,f:[[c,1-x]]};return null})()||cmp([6,10,20,50],null,1)||(()=>{for(let c=0;c<v.length;c++)if(v[c]==null)for(const x of[0,1])if(clash(v,Q,byc,c,x,99))return{k:1,f:[[c,1-x]]};return null})();
  if(!h)return null;S.push(h);for(const[c,x]of h.f)v[c]=x}}
// Bitfehler: every row has to be searched for its wrong digit, and further digits only make that longer. So the easiest of a few puzzles is taken
const FEW=[0,[10,10,6,4],[4,4,3,2]],load=(p,lv)=>{const S=steps(p,lv);if(!S)return null;const n=[0,0,0,0];S.forEach(h=>n[h.k]++);p.need=n;return n[0]+2*n[1]+3*n[2]};
// Gives further digits, always where a step above the limit was needed, until the puzzle is easy enough. false: that did not work
function ease(p,zi,lv,R){const cap=CAP(p.m,zi,lv),t=p.m==="waben"?[0,0]:TW[lv][zi];for(let g=0;g<80;g++){const S=steps(p,lv);if(!S)return false;const n=[0,0,0,0];S.forEach(h=>n[h.k]++);
  if(n[3]<t[0])return false;const o=S.filter(h=>h.k<3?n[h.k]>cap[h.k]:n[3]>t[1]);if(!o.length){p.need=n;return true}
  const h=o[R()*o.length|0],f=h.f.filter(([c])=>!p.giv.has(c));if(!f.length)return false;const[c,x]=f[R()*f.length|0];p.giv.set(c,x)}return false}
function make(m,n,lv,R){let best=null,few=0;const zi=m==='waben'?n-3:(n-6)/2,LL=lim(m,zi,lv),LO=lv&&lim(m,zi,lv-1);for(let tr=0;tr<TRY;tr++){const p=frame(m,n);if(m==="bloecke")p.blk=blocks(n,R);const pl=lv&&m!=="waben"?m==="bloecke"?Math.min(2,PL[lv][zi]):PL[lv][zi]:0,sol=fill({...p,chg:[]},R,pl?near(p,n,pl,R):null);if(!sol||m!=="waben"&&twins(p,sol))continue;p.sol=sol;p.giv=new Map(sol.map((x,i)=>[i,x]));p.bad=new Set();
 if(m==="wechsel")p.chg=p.L.map(l=>changes(l.c.reduce((a,c,j)=>a|sol[c]<<j,0),l.c.length));
 const at=(x,y)=>y*n+x;
 if(m==="gleich"){p.sig=[];p.C.forEach((c,i)=>{if(c.x<n-1&&R()<.3)p.sig.push({a:i,b:i+1,e:sol[i]===sol[i+1]});if(c.y<n-1&&R()<.3)p.sig.push({a:i,b:i+n,e:sol[i]===sol[i+n]})})}
 if(m==="gatter"){p.gat=[];const u=new Set();for(const i of shuf(p.C.keys(),R)){const{x,y}=p.C[i],d=R()<.5?1:n;if(d===1?x>n-3:y>n-3)continue;const c=[i,i+d,i+2*d];if(c.some(z=>u.has(z)))continue;const T=Object.keys(GATE).filter(t=>GATE[t](sol[c[0]],sol[c[1]])===sol[c[2]]);if(!T.length)continue;c.forEach(z=>u.add(z));p.gat.push({c,t:T[R()*T.length|0]});if(p.gat.length>=n*n/6)break}}
 if(m==="rechnen"){p.sum=[];const u=new Set();for(const i of shuf(p.C.keys(),R)){const{x,y}=p.C[i];if(x>n-3||y>n-2)continue;const c=[i,i+1,i+2,i+n,i+n+1,i+n+2];if(c.some(z=>u.has(z)))continue;c.forEach(z=>u.add(z));const b=c.map(z=>sol[z]);p.sum.push({c,s:4*(b[0]+b[3])+2*(b[1]+b[4])+b[2]+b[5]})}}
 if(m==="fehler")p.L.filter(l=>l.k==="r").forEach(l=>{const c=l.c[R()*n|0];p.bad.add(c);p.giv.set(c,1-sol[c])});
 const ok=()=>done(solve(p,LL));if(!ok())continue;
 // take away digits first, then the other clues
 for(const c of shuf(p.giv.keys(),R)){if(p.bad.has(c))continue;const r=p.L.find(l=>l.k==="r"&&l.c.includes(c));if(m==="fehler"&&r.c.filter(z=>p.giv.has(z)).length<=3)continue;const x=p.giv.get(c);p.giv.delete(c);if(!ok())p.giv.set(c,x)}
 for(const k of["sig","gat"])if(p[k])for(const s of shuf(p[k],R)){const a=p[k];p[k]=a.filter(z=>z!==s);if(p[k].length<(k==="gat"?n*.6:n)||!ok())p[k]=a}
 if(m==="wechsel")for(const i of shuf(p.chg.keys(),R)){const a=p.chg[i];if(p.chg.filter(z=>z!=null).length<=n)break;p.chg[i]=null;if(!ok())p.chg[i]=a}
 p.lv=lv;p.lim=LL;if(lv&&m!=='waben'){const x=solve(p,LL).tw;if(x<TW[lv][zi][0])continue}if(lv&&done(solve(p,LO)))continue;if(lv&&m==="fehler"){const w=load(p,lv);if(w==null||p.need[3]>TW[lv][zi][1]||p.need[3]<TW[lv][zi][0])continue;if(!best||w<best.w)best={p,w};if(++few<FEW[lv][zi])continue;return best.p}if(lv&&!ease(p,zi,lv,R))continue;if(!lv&&m!=='fehler'){const o=shuf(p.C.keys(),R).filter(c=>!p.giv.has(c));o.slice(0,o.length*.12|0).forEach(c=>p.giv.set(c,sol[c]))}return p}return best&&best.p}
// ---- What the page needs ----
const LV=["leicht","mittel","schwer"];
const pack=(p,mode)=>{const q={mode,n:p.n,sol:p.sol,giv:p.sol.map((_,i)=>p.giv.has(i)?p.giv.get(i):null)};for(const k of["sig","gat","sum","chg","blk"])if(p[k])q[k]=p[k];return q};
const FR={},fr=(m,n)=>FR[m+n]||(FR[m+n]=frame(m,n));
const open=q=>({...fr(q.mode,q.n),...q,m:q.mode,giv:new Map(q.giv.map((x,i)=>[i,x]).filter(x=>x[1]!=null))});
// Same seed, same puzzle. If the wanted level does not come up, the nearest easier one counts
function gen(mode,n,lv,seed){const R=rng(seed);for(let l=LV.indexOf(lv);l>=0;l--){const p=make(mode,n,l,R);if(p)return pack(p,mode)}return null}
// What follows next from v (digit or null per cell; in Bitfehler a given digit counts only once it is known): [cell, digit, 1 if the third rule says so] of a cell for which want is true.
// Easy steps first; what follows for the other cells is entered on the way
function next(q,v,want){const p=open(q),Q=cons(p),w=v.slice(),byc=p.C.map(()=>[]);Q.forEach(o=>o.c.forEach(c=>byc[c].push(o)));
 for(let g=0;g<999;g++){let hit=null;
  // The third rule comes before long comparisons, because it is the easier step to see
  for(const K of[1,2,3,4,0,6,10,20,50,1e9]){if(!K){const f=p.m!=='waben'?twin(Q,w,2):[];if(!f)return null;if(f.length){hit=[...(f.find(([c])=>want(c))||f[0]),1];break}continue}const all=[];for(const o of Q){const f=force(o,w,K);if(!f)return null;all.push(...f)}if(all.length){hit=all.find(([c])=>want(c))||all[0];break}}
  for(let c=0;c<w.length&&!hit;c++)if(w[c]==null)for(const x of[0,1])if(clash(w,Q,byc,c,x,99)){hit=[c,1-x];break}
  if(!hit&&p.m!=='waben'){const f=twin(Q,w,99);if(f&&f.length)hit=[...(f.find(([c])=>want(c))||f[0]),1]}
  if(!hit)return null;if(want(hit[0]))return hit;w[hit[0]]=hit[1]}return null}
return{rng,gen,make,open,pack,fr,next,run,start,cons,force,done,frame,changes,lim,solve,steps,twin,twins,GATE}},BN=BNF();
return BN},
bitto:()=>{// Bitmuster (Bitto): commands on rows of bits, solver, generator. No DOM in here.
// A row of n bits is a number, the left bit is the highest. Two patterns (Doppelt) are one number a*2^n+b. A square (Im Quadrat) is a string of 0 and 1, row by row.
// Commands: "S3" shift 3 to the left (in a circle), "S-2" 2 to the right, "V1" / "V-1" up / down (square), M mirror, I invert, H invert the right half, P plus one, A O X = and, or, xor with the mask, T quarter turn, Z invert the first row.
// Shifting several times in a row is ONE command, so large patterns are not just more tapping.
// Puzzle: {mode,n (bits, or side of the square),k (number of patterns),s,g,lim,min,sol:[commands], no: locked command, kit:[cards], pre:[commands or null], mask, mid}
const BM=(()=>{
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const kind=c=>c[0],isS=c=>!!c&&(c[0]==="S"||c[0]==="V"),amt=c=>+c.slice(1),mod=(a,n)=>(a%n+n)%n;
// ---- One command on one pattern ----
function one(p,c,x){const n=p.n,M=2**n-1;
  if(p.mode==="quad"){let o="";const k=isS(c)?amt(c):0;for(let y=0;y<n;y++)for(let q=0;q<n;q++){const v=c[0]==="S"?x[y*n+mod(q+k,n)]:c[0]==="V"?x[mod(y+k,n)*n+q]:c[0]==="T"?x[(n-1-q)*n+y]:c[0]==="Z"&&!y?(x[q]==="1"?"0":"1"):x[y*n+q];o+=v}return o}
  switch(c[0]){case"S":{const k=mod(amt(c),n);return((x<<k)|(x>>>(n-k)))&M}
    case"M":{let y=0;for(let i=0;i<n;i++)if(x>>i&1)y|=1<<(n-1-i);return y}
    case"I":return x^M;case"H":return x^(2**(n>>1)-1);case"P":return(x+1)&M;case"-":return(x-1)&M;case"A":return x&p.mask;case"O":return x|p.mask;case"X":return x^p.mask}}
const parts=(p,x)=>p.k===2?[Math.floor(x/2**p.n),x%2**p.n]:[x];
const act=(p,c,x)=>p.k===2?one(p,c,Math.floor(x/2**p.n))*2**p.n+one(p,c,x%2**p.n):one(p,c,x);
// Backwards: the pattern that the command turns into x. "and" and "or" have no way back
const back=(p,c,x)=>c[0]==="P"?act(p,"-",x):isS(c)?act(p,c[0]+-amt(c),x):c[0]==="T"?act(p,"T",act(p,"T",act(p,"T",x))):act(p,c,x);
const bits=(p,x)=>p.mode==="quad"?[...x].map(Number):Array.from({length:p.n},(_,i)=>x>>(p.n-1-i)&1);
const ones=(p,x)=>parts(p,x).map(v=>bits(p,v).reduce((a,b)=>a+b,0));
// Every amount of a shift, written the short way
const shifts=(n,k)=>Array.from({length:n-1},(_,i)=>k+(i+1<=n/2?i+1:i+1-n));
const KEYS={maske:["I","A","O","X"],quad:["T","Z"]};
const cmds=p=>p._c||Object.defineProperty(p,"_c",{value:[...shifts(p.n,"S"),...(p.mode==="quad"?shifts(p.n,"V"):[]),...(KEYS[p.mode]||["M","I","H","P"])].filter(c=>c!==p.no),configurable:true})._c;
const rows=(p,L,x)=>L.reduce((r,c)=>[...r,act(p,c,r[r.length-1])],[x]);
// ---- Shortest way: breadth first from all sources to one of the targets ----
// src, tgt: patterns. seen: the source has already met the pattern on the way (Zwischenziel). after: kind of the shift before the source.
// Shifts never follow each other. That only matters where a pattern has to be met on the way: two shifts would melt into one
function table(p){if(p._t)return p._t;const C=cmds(p),N=2**p.n,T=C.map(c=>{const a=new Uint16Array(N);for(let x=0;x<N;x++)a[x]=one(p,c,x);return a});Object.defineProperty(p,"_t",{value:T,configurable:true});return T}
function way(p,src,tgt,max,all){const C=cmds(p),mid=p.mid;
  if(p.mode==="quad"){const D=new Map(),q=[];for(const x of src)if(!D.has(x)){D.set(x,{x,d:0});q.push(x)}const G=new Set(tgt);
    for(let i=0;i<q.length;i++){const e=D.get(q[i]);if(!all&&G.has(e.x))return trace(e);if(e.d>=max)continue;for(const c of C){const y=act(p,c,e.x);if(!D.has(y)){D.set(y,{x:y,d:e.d+1,c,e});q.push(y)}}}
    return all?D:null}
  const T=table(p),n=p.n,N=2**n,two=p.k===2,V=two?N*N:N,Z=mid==null?1:4,d=new Int8Array(V*Z).fill(-1),pa=new Int32Array(V*Z),pc=new Uint8Array(V*Z),q=[],G=new Set(tgt.map(t=>typeof t==="number"?t:t.x)),free=new Set(tgt.filter(t=>t.seen).map(t=>t.x));
  // Index: pattern + V if the pattern on the way was met + 2V if the last command was a shift
  for(const s of src){const o=typeof s==="number"?{x:s}:s;let i=o.x;if(mid!=null)i+=(o.seen||o.x===mid?V:0)+(o.sh?2*V:0);if(d[i]<0){d[i]=0;pa[i]=-1;q.push(i)}}
  for(let h=0;h<q.length;h++){const i=q[h],x=i%V,f=i/V|0,D=d[i];
    if(!all&&G.has(x)&&(mid==null||f&1||free.has(x))){const L=[];let j=i;while(pa[j]>=0){L.unshift(C[pc[j]]);j=pa[j]}return{L,src:j%V,end:x}}
    if(D>=max)continue;
    for(let c=0;c<C.length;c++){const S=c<n-1;if(mid!=null&&S&&f&2)continue;let y=two?T[c][x/N|0]*N+T[c][x%N]:T[c][x];if(mid!=null)y+=(f&1||y===mid?V:0)+(S?2*V:0);if(d[y]<0){d[y]=D+1;pa[y]=i;pc[y]=c;q.push(y)}}}
  return all?{d,pa,pc,q,V,C}:null}
function trace(e){const L=[],end=e.x;while(e.e){L.unshift(e.c);e=e.e}return{L,src:e.x,end}}
// ---- State of a game: f = commands from the start, b = commands before the target in reading order (kit: numbers of the cards), c = all places (Lücken) ----
const cmdOf=(p,q)=>typeof q==="number"?p.kit[q]:q;
// Patterns from the start down and from the target up
function sides(p,R){if(R.c){const F=[p.s],B=[p.g];for(const c of R.c){if(!c)break;F.push(act(p,c,F[F.length-1]))}for(const c of R.c.slice().reverse()){if(!c)break;B.unshift(back(p,c,B[0]))}return{F,B}}
  const F=rows(p,R.f.map(q=>cmdOf(p,q)),p.s),B=[p.g];for(let i=R.b.length-1;i>=0;i--)B.unshift(back(p,cmdOf(p,R.b[i]),B[0]));return{F,B}}
function solved(p,R){const{F,B}=sides(p,R);if(R.c)return R.c.every(Boolean)&&F[F.length-1]===p.g;
  if(F[F.length-1]!==B[0]||p.kit&&R.f.length+R.b.length<p.kit.length)return false;return p.mid==null||F.includes(p.mid)||B.includes(p.mid)}
// Is there still a way with the commands left? Returns the rest: {L: commands in between, f / b: a changed amount of the last shift on that side} or null
function rest(p,R){
  if(R.c){let D=[new Map([[p.s,null]])];for(const c of R.c){const m=new Map();for(const x of D[D.length-1].keys())for(const k of c?[c]:cmds(p)){const y=act(p,k,x);if(!m.has(y))m.set(y,[x,k])}D.push(m)}
    if(!D[R.c.length].has(p.g))return null;const L=[];let x=p.g;for(let i=R.c.length;i>0;i--){const[a,k]=D[i].get(x);L.unshift(k);x=a}return{L}}
  const{F,B}=sides(p,R),x=F[F.length-1],y=B[0];
  if(p.kit){const left=p.kit.map((_,i)=>i).filter(i=>!R.f.includes(i)&&!R.b.includes(i));let r=null;(function go(v,L,l){if(r)return;if(!l.length){if(v===y)r=L;return}for(const i of l)go(act(p,p.kit[i],v),[...L,i],l.filter(j=>j!==i))})(x,[],left);return r&&{L:r}}
  const n=p.lim-R.f.length-R.b.length,lf=R.f[R.f.length-1],lb=R.b[0],seen=L=>p.mid!=null&&L.includes(p.mid),w=v=>p.mid==null?v:0,A=[],Z=[];
  const mk=(v,s,sh)=>p.mid==null?v:{x:v,seen:s,sh};
  A.push(mk(x,seen(F),isS(lf)));if(isS(lf)){const u=F[F.length-2];for(const c of cmds(p))if(kind(c)===kind(lf))A.push(mk(act(p,c,u),seen(F.slice(0,-1)),true))}
  Z.push(mk(y,seen(B),0));if(isS(lb))for(const c of cmds(p))if(kind(c)===kind(lb))Z.push(mk(back(p,c,B[1]),seen(B.slice(1)),0));
  const r=way(p,A,Z,n);if(!r)return null;const o={L:r.L};
  // A shift right before a shift on the other side would melt into it; the way is still fine, it only gets shorter
  if(r.src!==x)o.f=cmds(p).find(c=>kind(c)===kind(lf)&&act(p,c,F[F.length-2])===r.src);
  if(r.end!==y)o.b=cmds(p).find(c=>kind(c)===kind(lb)&&back(p,c,B[1])===r.end);return o}
// The fewest commands that have to go so that it works again: {f,b} = how many remain, or the places to empty (Lücken)
function wrong(p,R){if(rest(p,R))return null;
  if(R.c){const own=R.c.map((c,i)=>c&&!p.pre[i]?i:-1).filter(i=>i>=0);let best=null;for(let m=1;m<1<<own.length;m++){const L=own.filter((_,i)=>m>>i&1);if(best&&L.length>=best.length)continue;if(rest(p,{c:R.c.map((c,i)=>L.includes(i)?null:c)}))best=L}return{c:best||own}}
  const a=R.f.length,b=R.b.length;for(let t=1;t<=a+b;t++)for(let i=Math.min(t,a);i>=Math.max(0,t-b);i--){const q={f:R.f.slice(0,a-i),b:R.b.slice(t-i)};if(rest(p,q))return{f:a-i,b:b-(t-i)}}return{f:0,b:0}}
// ---- Generator ----
const SIZE={classic:[4,6,8,12],doppelt:[4,6,8,10],quad:[3,4,5,6]},SZI={klein:0,mittel:1,gross:2,mega:3},LVI={leicht:0,mittel:1,schwer:2};
// Shortest way per size and level; Leicht has two commands to spare, Mittel one, Schwer none
const MIN={sperr:[[3,3,3],[3,4,4],[3,4,5],[4,5,6]],classic:[[2,3,3],[3,4,4],[3,4,5],[4,5,6]],doppelt:[[3,3,4],[3,4,5],[4,5,5],[4,5,6]],zwischen:[[3,3,4],[3,4,5],[4,5,6],[5,6,7]],quad:[[2,3,4],[3,4,5],[4,5,5],[4,5,6]],kasten:[[3,4,4],[4,5,5],[4,5,6],[5,6,6]],luecke:[[3,3,4],[4,4,5],[4,5,5],[5,5,6]]};
const GAPS=[[2,2,3],[2,3,3],[2,3,4],[3,3,4]];
const sizeOf=(m,z)=>(SIZE[m]||SIZE.classic)[SZI[z]];
function make(mode,sz,lv,R){const z=SZI[sz],l=LVI[lv],n=sizeOf(mode,sz),r=k=>R()*k|0,N=2**n,p={mode,n,k:mode==="doppelt"?2:1},K=(MIN[mode]||MIN.classic)[z][l],slack=[2,1,0][l];
  const half=x=>ones(p,x).every(c=>Math.abs(c-n/2)<=Math.max(1,n/5)),pick=a=>a[r(a.length)],kinds=L=>new Set(L.map(kind)).size,fine=L=>{const q=rows(p,L,p.s);return new Set(q).size===q.length&&q.every(x=>ones(p,x).every(c=>c>0&&c<n))};
  if(mode==="quad"){const c=n*n;p.s=Array.from({length:c},()=>R()<.4?1:0).join("");const D=way(p,[p.s],[],K,true),L=[...D.values()].filter(e=>{if(e.d!==K)return false;const o=ones(p,e.x)[0];return o>=c*.25&&o<=c*.7});if(!L.length)return null;
    const e=pick(L),t=trace(e);if(!t.L.includes("Z")||kinds(t.L)<Math.min(K,3)||new Set(rows(p,t.L,p.s)).size<=K)return null;p.g=e.x;p.sol=t.L;p.min=K;p.lim=K+slack;return p}
  const rand=()=>{let x;do x=r(N);while(!half(x));return x};
  if(p.k===2){const a=r(N),b=r(N);p.s=a*N+b;if(a===b||!half(p.s))return null}else p.s=rand();
  if(mode==="kasten"){const kit=[];while(kit.length<K){const c=pick(R()<.4?shifts(n,"S"):["M","I","H","P","P"]);if(kit.filter(x=>kind(x)===kind(c)).length<2&&!(isS(c)&&kit.length&&isS(kit[kit.length-1])))kit.push(c)}
    if(kinds(kit)<3||!fine(kit))return null;p.sol=kit;p.g=rows(p,kit,p.s)[K];if(!half(p.g))return null;
    // Exactly one order works; the cards lie there mixed up
    const ok=new Set();(function go(v,L,rest){if(ok.size>1)return;if(!rest.length){if(v===p.g)ok.add(L.join());return}for(const c of new Set(rest)){const q=rest.slice();q.splice(q.indexOf(c),1);go(act(p,c,v),[...L,c],q)}})(p.s,[],kit);if(ok.size!==1)return null;
    p.kit=kit.slice();for(let i=K-1;i;i--){const j=r(i+1);[p.kit[i],p.kit[j]]=[p.kit[j],p.kit[i]]}if(p.kit.join()===kit.join())return null;p.lim=p.min=K;return p}
  if(mode==="luecke"){let best=null;const G=GAPS[z][l];
    // Of several programs the one that can be filled in the fewest ways
    for(let t=0;t<40&&!(best&&best.w===1);t++){p.s=rand();const L=[];while(L.length<K){const c=pick(R()<.35?shifts(n,"S"):["M","I","H","P"]);if(!L.length||kind(c)!==kind(L[L.length-1]))L.push(c)}
      if(kinds(L)<Math.min(3,K)||!fine(L))continue;const g=rows(p,L,p.s)[K];if(!half(g))continue;const pre=L.slice();let a=0;while(a<G){const i=r(K);if(pre[i]){pre[i]=null;a++}}
      let D=new Map([[p.s,1]]);for(const c of pre){const m=new Map();for(const[x,w]of D)for(const k of c?[c]:cmds(p)){const y=act(p,k,x);m.set(y,(m.get(y)||0)+w)}D=m}
      const w=D.get(g);if(!best||w<best.w)best={w,s:p.s,g,sol:L,pre}}
    if(!best)return null;Object.assign(p,best);p.lim=p.min=K;return p}
  if(mode==="maske"){do p.mask=r(N);while(!half(p.mask)||p.mask===p.s)}
  if(mode==="zwischen"){do p.mid=rand();while(p.mid===p.s)}
  if(mode==="sperr")p.no=pick(["M","I","H","P"]);
  const D=way(p,[p.s],[],K,true),V=D.V,L=[],gd=new Set();
  for(const i of D.q){const x=i%V;if(p.mid!=null&&!(i/V&1))continue;if(gd.has(x))continue;gd.add(x);if(D.d[i]===K&&half(x)&&x!==p.mid)L.push(i)}if(!L.length)return null;
  let i=pick(L);p.g=i%V;const S=[];while(D.pa[i]>=0){S.unshift(D.C[D.pc[i]]);i=D.pa[i]}
  if(kinds(S)<Math.min(K,n===4?2:3)||!fine(S))return null;
  // The rule of the type has to matter
  if(mode==="sperr"){const w=way({mode:"classic",n,k:1},[p.s],[p.g],K-1);if(!w)return null}
  if(mode==="maske"){if(!S.some(c=>c==="A"||c==="O"))return null;const e={mode:"maske",n,k:1,mask:p.mask};Object.defineProperty(e,"_c",{value:cmds(p).filter(c=>c!=="A"&&c!=="O")});if(way(e,[p.s],[p.g],K+slack))return null;if(rows(p,S,p.s).includes(p.mask))return null}
  if(mode==="zwischen"){const w=way({mode:"classic",n,k:1},[p.s],[p.g],K-1);if(!w)return null}
  p.sol=S;p.min=K;p.lim=K+slack;return p}
// Never depends on the clock: the puzzle of the day has to be the same on every device
function generate(mode,sz,lv,seed){const R=rng(seed);for(let t=0;t<4000;t++){const p=make(mode,sz,lv,R);if(p)return p}return null}
return{act,back,bits,parts,cmds,isS,amt,kind,rows,sides,solved,rest,wrong,way,generate,sizeOf,cmdOf,shifts}})();
return BM},
fusen:()=>{// Auftrieb: generator and solver, runs in a worker, so no texts here and nothing from the page.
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
return FU},
naname:()=>{// Schräglage: generator and solver. Runs in the page and, as text, in a worker (SLF), so nothing here may use the page.
// A tile has options, an option is a stroke between two corners (or none). Every puzzle has exactly one solution, and the solver of its level finds it step by step.
const SLF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// Board: corners V[{x,y}], tiles T[{x,y,o:[[a,b],..]}]. option 0 = \, 1 = /, 2 = empty (gaps). Rauten: three rhombi per hexagon
function board(m,w,h){const V=[],T=[],id=new Map(),v=(x,y)=>{const k=Math.round(x*50)+","+Math.round(y*50);if(!id.has(k)){id.set(k,V.length);V.push({x,y,t:[]})}return id.get(k)};
 if(m==="rauten"){for(let y=0;y<h;y++)for(let x=0;x<w-(y&1);x++){const X=x+(y&1)/2,Y=y*.866,C=[X+.5,Y+.57735],H=[[.5,0],[1,.288675],[1,.866],[.5,1.1547],[0,.866],[0,.288675]].map(([a,b])=>[X+a,Y+b]);for(const k of[0,2,4]){const q=[C,H[(k+5)%6],H[k],H[(k+1)%6]],P=q.map(c=>v(...c));T.push({x:(q[0][0]+q[2][0])/2,y:(q[0][1]+q[2][1])/2,r:y,P,q,k:k/2,o:[[P[0],P[2]],[P[1],P[3]]]})}}}
 else{const wr=m==="rundum",q=(x,y)=>v(wr?x%w:x,y);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const P=[q(x,y),q(x+1,y),q(x+1,y+1),q(x,y+1)];T.push({x,y,r:y,P,q:[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],o:[[P[0],P[2]],[P[1],P[3]]]});if(m==="luecken")T.at(-1).o.push(null)}}
 T.forEach((t,i)=>t.P.forEach(p=>V[p].t.push(i)));return{m,w,h,V,T}}
const find=(u,a)=>{while(u[a]!==a)a=u[a]=u[u[a]];return a};
const pc=[0,1,1,2,1,2,2,3];
// p.N: corner -> {n, k:"n" exact | "l" off by one | "s" size, c: colour}; p.col tile colours; p.grp coupled tiles; p.sy corner -> sign
function prep(p){p.L=[...p.N].filter(([,q])=>q.k!=="s").map(([v,q])=>({v,q,t:p.V[v].t.filter(i=>q.c==null||p.col[i]===q.c).map(i=>[i,p.T[i].o.reduce((a,o,j)=>a|(o&&o.includes(v)?1<<j:0),0)])}));p.S=[...p.N].filter(([,q])=>q.k==="s");p.K=p.grp?p.T.map((_,i)=>p.grp.findIndex(g=>g.includes(i))):null;p.sg=p.sy?[...p.sy]:[];return p}
// Propagation. D = possible options per tile. lv 0 only numbers, 1 also rings and connections. false = contradiction. st counts what was needed
function prop(p,D,lv,st,ord){const n=D.length;const cut=(i,m,w)=>{const d=D[i]&m;if(d===D[i])return 0;if(!d)return-1;D[i]=d;if(st)st[w]++;if(ord&&pc[d]===1)ord.push([i,w]);if(p.K&&p.K[i]>=0)for(const j of p.grp[p.K[i]])if(j!==i){const r=D[j]&d;if(!r)return-1;if(r!==D[j]){D[j]=r;if(ord&&pc[r]===1)ord.push([j,w])}}return 1};
 for(;;){let ch=0,r;
  for(const l of p.L){let lo=0,hi=0;for(const[i,m]of l.t){if(D[i]&m)hi++;if(D[i]&m&&!(D[i]&~m))lo++}
   const a=l.q.k==="l"?[l.q.n-1,l.q.n+1].filter(x=>x>=lo&&x<=hi):[l.q.n].filter(x=>x>=lo&&x<=hi);if(!a.length)return false;
   if(lo<hi){if(a.at(-1)===lo){for(const[i,m]of l.t)if(D[i]&m&&D[i]&~m){r=cut(i,~m,"num");if(r<0)return false;ch|=r}}else if(a[0]===hi){for(const[i,m]of l.t)if(D[i]&m&&D[i]&~m){r=cut(i,m,"num");if(r<0)return false;ch|=r}}}}
  if(p.m==="luecken")for(let y=0;y<p.h;y++){let s=0,c=0,q;for(let x=0;x<p.w;x++){const d=D[y*p.w+x];if(d&4){c++;q=y*p.w+x}if(d===4)s++}if(!c||s>1)return false;if(s&&c>1){for(let x=0;x<p.w;x++){const i=y*p.w+x;if(D[i]!==4&&D[i]&4){r=cut(i,3,"num");if(r<0)return false;ch|=r}}}else if(!s&&c===1){r=cut(q,4,"num");if(r<0)return false;ch|=r}}
  if(ch)continue;
  // what surely hangs together
  const u=p.V.map((_,i)=>i);for(let i=0;i<n;i++)if(pc[D[i]]===1){const o=p.T[i].o[Math.log2(D[i])];if(o){const a=find(u,o[0]),b=find(u,o[1]);if(a===b)return false;u[a]=b}}
  const sz=new Array(p.V.length).fill(0),cap=new Array(p.V.length).fill(null),sg=new Array(p.V.length).fill(null);for(let i=0;i<n;i++)if(pc[D[i]]===1){const o=p.T[i].o[Math.log2(D[i])];if(o)sz[find(u,o[0])]++}
  for(const[v,q]of p.S){const a=find(u,v);if(cap[a]!=null&&cap[a]!==q.n)return false;cap[a]=q.n;if(sz[a]>q.n)return false}
  for(const[v,s]of p.sg){const a=find(u,v);if(sg[a]!=null&&sg[a]!==s)return false;sg[a]=s}
  if(p.S.length||p.sg.length){const z=p.V.map((_,i)=>i);for(let i=0;i<n;i++)p.T[i].o.forEach((o,j)=>{if(o&&D[i]>>j&1)z[find(z,o[0])]=find(z,o[1])});
   if(p.S.length){const c=new Array(p.V.length).fill(0);for(let i=0;i<n;i++){const s=new Set;p.T[i].o.forEach((o,j)=>{if(o&&D[i]>>j&1)s.add(find(z,o[0]))});for(const q of s)c[q]++}for(const[v,q]of p.S)if(c[find(z,v)]<q.n)return false}
   const f={};for(const[v,s]of p.sg){const a=find(z,v);if(f[s]!=null&&f[s]!==a)return false;f[s]=a}}
  if(lv>0)for(let i=0;i<n;i++)if(pc[D[i]]>1)p.T[i].o.forEach((o,j)=>{if(r<0||!o||!(D[i]>>j&1))return;const a=find(u,o[0]),b=find(u,o[1]),bad=a===b||(cap[a]!=null&&(sz[a]+sz[b]+1>cap[a]||cap[b]!=null&&cap[a]!==cap[b]))||(cap[b]!=null&&sz[a]+sz[b]+1>cap[b])||(sg[a]!=null&&sg[b]!=null&&sg[a]!==sg[b]);if(bad){r=cut(i,~(1<<j),"ring");if(r>0)ch=1}});
  if(r<0)return false;if(!ch)return true}}
const full=p=>p.T.map(t=>(1<<t.o.length)-1),done=D=>D.every(d=>pc[d]===1);
// lv 0,1: no guess; 2: try one option of a tile, go on with the simple steps, contradiction rules it out
function solve(p,lv,D,ord,max=1e9){prep(p);D=D||full(p);const st={num:0,ring:0,look:0};const l=Math.min(lv,1);if(!prop(p,D,l,st,ord))return null;
 while(!done(D)){if(lv<2||st.look>=max)return{D,st,ok:false};let hit=false;
  // look near known tiles first: tiles in the order of open neighbours
  A:for(let i=0;i<D.length;i++)if(pc[D[i]]>1)for(let j=0;j<3;j++)if(D[i]>>j&1){const E=D.slice();E[i]=1<<j;if(p.K&&p.K[i]>=0)for(const q of p.grp[p.K[i]])E[q]&=1<<j;if(!prop(p,E,1)){D[i]&=~(1<<j);st.look++;if(ord&&pc[D[i]]===1)ord.push([i,"look"]);hit=true;if(!prop(p,D,1,st,ord))return null;break A}}
  if(!hit)return{D,st,ok:false}}return{D,st,ok:true}}
// A filling without rings
function fill(p,R){const u=p.V.map((_,i)=>i),g=new Array(p.T.length);const gap=p.m==="luecken"?new Set(Array.from({length:p.h},(_,y)=>y*p.w+(R()*p.w|0))):new Set;
 for(const i of shuf(p.T.map((_,i)=>i),R)){if(gap.has(i)){g[i]=2;continue}const c=p.T[i].o.map((o,j)=>j).filter(j=>p.T[i].o[j]&&find(u,p.T[i].o[j][0])!==find(u,p.T[i].o[j][1]));if(!c.length)return null;const j=c[R()*c.length|0],o=p.T[i].o[j];u[find(u,o[0])]=find(u,o[1]);g[i]=j}p.comp=p.V.map((_,i)=>find(u,i));return g}
const deg=(p,g,v,c)=>p.V[v].t.filter(i=>(c==null||p.col[i]===c)&&p.T[i].o[g[i]]&&p.T[i].o[g[i]].includes(v)).length;
// ---- Puzzle ----
// Every number starts out in the picture; they go away one by one as long as the level can still solve the rest.
// Given strokes (Jo, 2026-12-31): only needed ones. Without any one of them there is a second solution, and each ends at a number.
const MODES=["classic","farben","daneben","laenge","ziele","luecken","koppeln","rundum","rauten"];
// Least and most steps of the kind that makes the level, by size: rings in Mittel, one step ahead in Schwer
const NEED=[[1,2],[2,3],[2,4],[3,5]],MOST=[5,9,13,17],WANT=[4,6,9,12];
function start(p,G){const D=full(p);G.forEach(i=>D[i]=1<<p.sol[i]);return D}
// Is there a solution in which tile i lies the other way? true, false, or null when the search takes too long
function other(p,G,i,max=250){prep(p);const D=start(p,G.filter(j=>j!==i));D[i]&=~(1<<p.sol[i]);let k=0;
 const go=D=>{if(!prop(p,D,1))return false;let q=-1,b=-1;for(let j=0;j<D.length;j++)if(pc[D[j]]>1){let c=0;for(const v of p.T[j].P)for(const t of p.V[v].t)if(pc[D[t]]===1)c++;if(c>b){b=c;q=j}}if(q<0)return true;if(++k>max)return null;let r=false;
  for(let j=0;j<3;j++)if(D[q]>>j&1){const E=D.slice();E[q]=1<<j;if(p.K&&p.K[q]>=0)for(const x of p.grp[p.K[q]])E[x]&=1<<j;if(E.some(d=>!d))continue;const z=go(E);if(z)return true;if(z===null)return null}return r};return go(D)}
function attempt(m,w,h,lv,si,R){const p=board(m,w,h),g=fill(p,R);if(!g)return null;p.sol=g;p.N=new Map;const nT=p.T.length,all=p.V.map((_,i)=>i);
 if(m==="farben")p.col=p.T.map(()=>R()<.5?0:1);
 if(m==="koppeln"){p.grp=[];const pool=shuf(p.T.map((_,i)=>i),R),k=Math.max(2,Math.round(nT/12));for(let q=0;q<k;q++){const a=pool.pop(),b=pool.find(i=>g[i]===g[a]&&Math.abs(p.T[i].x-p.T[a].x)+Math.abs(p.T[i].y-p.T[a].y)>2);if(b==null)break;pool.splice(pool.indexOf(b),1);p.grp.push([a,b])}}
 const size=all.map(()=>0);p.T.forEach((t,i)=>{const o=t.o[g[i]];if(o)size[p.comp[o[0]]]++});
 if(m==="ziele"){p.sy=new Map;const cs=shuf([...new Set(p.comp)].filter(c=>size[c]>=4),R),k=Math.min(cs.length,nT<30?2:nT<60?3:4);if(k<2)return null;for(let q=0;q<k;q++){const vs=shuf(all.filter(v=>p.comp[v]===cs[q]),R),a=vs[0],d=v=>Math.hypot(p.V[v].x-p.V[a].x,p.V[v].y-p.V[a].y),b=vs.slice(1).sort((x,y)=>d(y)-d(x))[0];p.sy.set(a,q);p.sy.set(b,q)}}
 const S=new Set;if(m==="laenge"){const k=Math.max(3,Math.round(nT/9)),seen={};for(const v of shuf(all.slice(),R)){const s=size[p.comp[v]];if(S.size<k&&s>=2&&s<=9&&!seen[p.comp[v]]){seen[p.comp[v]]=1;S.add(v);p.N.set(v,{n:s,k:"s"})}}if(S.size<2)return null}
 for(const v of all){if(S.has(v)||p.sy&&p.sy.has(v))continue;if(m==="farben"){const c=[0,1].filter(c=>p.V[v].t.some(i=>p.col[i]===c)),q=c[R()*c.length|0];p.N.set(v,{n:deg(p,g,v,q),k:"n",c:q})}else if(m==="daneben"){const d=deg(p,g,v),a=[d-1,d+1].filter(x=>x>=0&&x<=p.V[v].t.length);p.N.set(v,{n:a[R()*a.length|0],k:"l"})}else p.N.set(v,{n:deg(p,g,v),k:"n"})}
 const N0=new Map(p.N),most=lv<2?0:MOST[si],look=G=>{const z=solve(p,lv,start(p,G),null,most);return z&&z.ok?z:null};
 const touch=i=>p.T[i].o[p.sol[i]].some(v=>p.N.has(v)),free=i=>p.sol[i]!==2&&!(p.grp&&p.grp.some(g=>g.includes(i)));
 // Strokes that may be given, never two side by side
 let G=[];const near2=(i,j)=>Math.abs(p.T[i].x-p.T[j].x)<1.1&&Math.abs(p.T[i].y-p.T[j].y)<1.1,add=i=>free(i)&&!G.some(j=>near2(i,j))&&G.push(i);
 for(const i of shuf(p.T.map((_,i)=>i),R))if(G.length<WANT[si]*1.6)add(i);
 // Where even all the numbers are not enough for the level, another stroke is given at the place where it goes no further
 for(let k=0;;k++){const z=solve(p,lv,start(p,G),null,most);if(!z)return null;if(z.ok)break;const o=shuf(z.D.map((d,i)=>pc[d]>1&&free(i)&&!G.includes(i)?i:-1).filter(i=>i>=0),R);if(k>nT/6||!o.length)return null;G.push(o.find(i=>!G.some(j=>near2(i,j)))??o[0])}
 // Numbers go, first those around the given strokes
 const nr=new Set(G.flatMap(i=>p.T[i].P)),vs=shuf([...p.N.keys()].filter(v=>!S.has(v)),R).sort((a,b)=>nr.has(b)-nr.has(a));
 let far=0;for(const v of vs){const q=p.N.get(v);p.N.delete(v);let ok=G.every(touch);if(ok){const z=solve(p,Math.min(lv,1),start(p,G));if(!z)return null;ok=z.ok;if(!ok&&lv>1&&far<MOST[si]){const y=look(G);if(y){ok=true;far=y.st.look}}}if(!ok)p.N.set(v,q)}
 // A stroke that is not needed goes. If the level then gets stuck, numbers come back where it does
 for(let i=0,ok=0;ok<G.length;){i=i%G.length;if(other(p,G,G[i])===true){ok++;i++;continue}G.splice(i,1);ok=0;
  for(;;){const z=solve(p,lv,start(p,G),null,most);if(!z)return null;if(z.ok)break;const c=[...new Set(z.D.flatMap((d,i)=>pc[d]>1?p.T[i].P:[]))].filter(v=>!p.N.has(v)&&N0.has(v));if(!c.length)return null;const v=c[R()*c.length|0];p.N.set(v,N0.get(v))}}
 if(G.length<2+(si>1?1:0)||!G.every(touch))return null;
 // Easier levels get numbers back as long as every given stroke stays needed
 const goal=[.6,.45,0][lv]*p.V.length;let miss=0;for(const v of shuf([...N0.keys()].filter(v=>!p.N.has(v)),R)){if(p.N.size>=goal||miss>12)break;p.N.set(v,N0.get(v));const D=nr.has(v)||si<2;if((D?G:G.slice().sort((a,b)=>Math.hypot(p.T[a].x-p.V[v].x,p.T[a].y-p.V[v].y)-Math.hypot(p.T[b].x-p.V[v].x,p.T[b].y-p.V[v].y)).slice(0,99)).some(i=>other(p,G,i)!==true)){p.N.delete(v);miss++}}
 const z=look(G);if(!z||lv&&z.st[lv<2?"ring":"look"]<NEED[si][lv-1])return z?{p,G,st:z.st,weak:1}:null;return{p,G,st:z.st}}
// si: 0 klein to 3 mega. The same seed always gives the same puzzle (daily puzzle), so nothing here asks the clock
const DIM=[[5,5],[7,7],[8,10],[10,13]],DIMR=[[3,3],[4,5],[5,7],[6,9]];
function gen(m,si,lv,seed){lv=typeof lv==="number"?lv:["leicht","mittel","schwer"].indexOf(lv);const R=rng(seed),[w,h]=(m==="rauten"?DIMR:DIM)[si];let weak=null;
 for(let k=0;k<400;k++){const a=attempt(m,w,h,lv,si,R);if(!a)continue;if(a.weak){weak=weak||a;if(k<25)continue}const q=a.weak?weak:a,p=q.p;
  return{mode:m,w,h,lv,sol:p.sol,giv:p.sol.map((x,i)=>q.G.includes(i)?x:null),N:[...p.N].map(([v,z])=>[v,z.n,z.k,z.c]),col:p.col,grp:p.grp,sy:p.sy&&[...p.sy],st:q.st}}
 return null}
// Board of a stored puzzle, with everything the solver and the drawing need
const FR={};let last,lastP;
function open(p){if(p===last)return lastP;const k=p.mode+p.w+"x"+p.h,b=FR[k]||(FR[k]=board(p.mode,p.w,p.h)),q=Object.assign({},b,{sol:p.sol,N:new Map(p.N.map(([v,n,k,c])=>[v,{n,k,c:c==null?undefined:c}])),col:p.col,grp:p.grp,sy:p.sy&&new Map(p.sy)});last=p;lastP=q;return q}
// Next stroke that follows from v (option per tile or null): [tile, why: num, ring, look]
function next(p,v){const q=open(p),D=full(q);v.forEach((x,i)=>{if(x!=null)D[i]=1<<x});for(const l of[0,1,2]){const o=[];if(!solve(q,l,D.slice(),o))return null;const e=o.find(([i])=>v[i]==null);if(e)return e}return null}
return{gen,open,next,board,fill,rng,deg,find,start,other,solve,prep,prop,full,pc,MODES}
};const SL=SLF();
return SL},
boheki:()=>{// Virenschutz (Bōheki): generator and exact solver. The page also runs it in a worker, so everything is inside VSF.
// A puzzle as the page keeps it: {mode, n, K: [kind per cell: 0 free, 1 rack, 2 computer, 3 virus, 4 virus of the second kind], k: number of firewalls, S: [cells of the solution],
// T: [1 = no firewall possible], W: [firewalls at the start], mv: how many of them stand wrong, J, E: the net of Leitungen}.
// Inside the solver m is the mode, C the cells [{x, y}], A the neighbours for a virus, B those for the network
const VSF=()=>{
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function board(m,n,R){const C=[],id=new Map();if(m==="waben"){for(let y=0;y<2*n-1;y++){const o=Math.abs(y-n+1);for(let i=0;i<2*n-1-o;i++)C.push({x:i*2+o,y})}}else for(let y=0;y<n;y++)for(let x=0;x<n;x++)C.push({x,y});
 C.forEach((c,i)=>id.set(c.x+","+c.y,i));const G=D=>C.map(c=>D.map(([a,b])=>id.get((c.x+a)+","+(c.y+b))).filter(q=>q!=null)),D4=[[1,0],[-1,0],[0,1],[0,-1]];
 if(m==="waben"){const A=G([[2,0],[-2,0],[1,1],[-1,1],[1,-1],[-1,-1]]);return{C,A,B:A}}const B=G(D4);if(m==="ecke")return{C,A:G([...D4,[1,1],[-1,1],[1,-1],[-1,-1]]),B};
 if(m==="leitung"){const A=C.map(()=>[]),add=(a,b)=>{A[a].push(b);A[b].push(a)};C.forEach((c,i)=>{c.j=[R()*.36-.18,R()*.36-.18];const r=c.x<n-1?i+1:null,d=c.y<n-1?i+n:null;if(r!=null&&R()<.84)add(i,r);if(d!=null&&R()<.84)add(i,d);if(r!=null&&d!=null&&R()<.3)R()<.5?add(i,d+1):add(r,d)});return{C,A,B:A}}
 return{C,A:B,B}}
const flood=(A,from,ok)=>{const s=new Uint8Array(A.length),q=[];for(const f of from)if(!s[f]){s[f]=1;q.push(f)}for(let i=0;i<q.length;i++)for(const b of A[q[i]])if(!s[b]&&ok(b)){s[b]=1;q.push(b)}return s};
// Vertex flow between two sets of cells: at least so many firewalls are needed. w: 1 = wall/rack, 2 = no firewall possible, 0 = open
function flow(p,w,src,dst,lim){const N=w.length,A=p.A,S=flood(A,src,b=>w[b]===2);for(const d of dst)if(S[d])return 1e9;const D=flood(A,dst,b=>w[b]===2);
 // through[i]: flow leaves i to nx[i] and came from pv[i]; layers: 2i = in, 2i+1 = out
 const nx=new Int16Array(N).fill(-1),pv=new Int16Array(N).fill(-1),f=new Map();let F=0;const inf=i=>w[i]===2;const fl=new Map(),ky=(a,b)=>a*N+b,thru=new Int16Array(N);
 for(;;){const P=new Int32Array(2*N).fill(-2),q=[];for(let i=0;i<N;i++)if(S[i]){P[2*i+1]=-1;q.push(2*i+1)}let end=-1;
  for(let h=0;h<q.length&&end<0;h++){const u=q[h],i=u>>1;if(u&1){for(const b of A[i]){if(w[b]===1||S[b])continue;if(P[2*b]===-2){P[2*b]=u;if(D[b]){end=2*b;break}q.push(2*b)}}if(end<0&&!S[i]&&thru[i]>0&&P[2*i]===-2){P[2*i]=u;q.push(2*i)}}
   else{if((inf(i)||thru[i]===0)&&P[2*i+1]===-2){P[2*i+1]=u;q.push(2*i+1)}for(const a of A[i])if(!S[a]&&P[2*a+1]===-2&&(fl.get(ky(a,i))||0)>0){P[2*a+1]=u;q.push(2*a+1)}}}
  if(end<0)return F;for(let v=end;P[v]>=0;v=P[v]){const u=P[v],a=u>>1,b=v>>1;if(a===b){(u&1)?thru[a]--:thru[a]++}else if(u&1)fl.set(ky(a,b),(fl.get(ky(a,b))||0)+1);else fl.set(ky(b,a),fl.get(ky(b,a))-1)}
  if(++F>lim)return F}}
// All sets of firewalls of size k (or smaller, none needless). Stops after max sets or when the work gets too much
function solve(p,k,max=2,opt={}){const N=p.C.length,w=new Uint8Array(N),V=[],V2=[],P=[];p.K.forEach((x,i)=>{w[i]=x===1?1:x>1||p.T&&p.T[i]?2:0;if(x===2)P.push(i);if(x===3)V.push(i);if(x===4)V2.push(i)});
 const out=[],net=!p.free&&!opt.nonet;let work=opt.work||20000,cut=false;const st=[];
 const path=()=>{const go=(src,goal)=>{const d=new Int16Array(N).fill(999),pr=new Int16Array(N).fill(-1);let q=[...src];q.forEach(i=>d[i]=0);while(q.length){const z=[],s=[];for(let h=0;h<q.length;h++){const i=q[h];for(const b of p.A[i]){if(w[b]===1)continue;const e=w[b]===0?1:0;if(d[i]+e<d[b]){d[b]=d[i]+e;pr[b]=i;if(goal(p.K[b])){const r=[];for(let c=b;c>=0;c=pr[c])if(w[c]===0)r.push(c);return r}e?z.push(b):q.push(b)}}}q=z}return null};
  return go(V,x=>x===2||x===4)||(V2.length?go(V2,x=>x===2||x===3):null)};
 const rec=()=>{if(out.length>=max)return;if(--work<0){cut=true;return}const r=k-st.length;
  if(net&&P.length>1){const I=flood(p.A,[...V,...V2],b=>w[b]===2),s=flood(p.B,[P[0]],b=>w[b]!==1&&!I[b]);if(P.some(q=>!s[q]))return}
  const z=path();if(!z){out.push(st.slice().sort((a,b)=>a-b));return}if(!z.length||!r)return;
  if(flow(p,w,V,[...P,...V2],r)>r||V2.length&&(flow(p,w,V2,[...P,...V],r)>r||flow(p,w,P,[...V,...V2],r)>r))return;
  for(let i=0;i<z.length;i++){w[z[i]]=1;st.push(z[i]);rec();st.pop();w[z[i]]=2;if(out.length>=max)break}for(const c of z)w[c]=0};
 rec();out.cut=cut;return out}
function least(p,hi,max,opt){for(let k=1;k<=hi;k++){const s=solve(p,k,max,opt);if(s.cut&&!s.length)return null;if(s.length)return{k,s}}return null}
const sick=(p,S)=>{const w=new Set(S),V=[],W=[];p.K.forEach((x,i)=>{if(x===3)V.push(i);if(x===4)W.push(i)});const ok=b=>p.K[b]!==1&&!w.has(b),a=flood(p.A,V,ok);if(!W.length)return a;const b=flood(p.A,W,ok);return a.map((x,i)=>b[i]?x?3:2:x)};
// Ausbruch: day on which the virus would reach every firewall; the i-th one placed must stand on day i
const days=(p,S)=>{const w=new Set(S),d=new Map(),q=[];p.K.forEach((x,i)=>{if(x===3){d.set(i,0);q.push(i)}});for(let h=0;h<q.length;h++)if(!w.has(q[h]))for(const b of p.A[q[h]])if(!d.has(b)&&p.K[b]!==1){d.set(b,d.get(q[h])+1);q.push(b)}return S.map(c=>[c,d.has(c)?d.get(c):99]).sort((a,b)=>a[1]-b[1])};
const inTime=(p,S)=>days(p,S).every((x,i)=>x[1]>=i+1);
const KR={6:[3,4],8:[4,6],10:[5,8],12:[7,10]},kr=(z,l)=>{const[a,b]=KR[z];return l===0?[a,Math.ceil((a+b)/2)]:l===2?[Math.floor((a+b)/2),b]:[a,b]},sg=(p,S)=>{const n=p.n,r=Array(n).fill(0),c=Array(n).fill(0);S.forEach(i=>{r[p.C[i].y]++;c[p.C[i].x]++});return r+"|"+c};
// Generator: grows one clean area and some infected ones, the cells between them become racks and firewalls.
// Every other solution found is broken by opening a rack inside one area, until only the wanted one is left
function attempt(m,n,R,l=1){const Z=m==="waben"?n*2:n,B=board(m,n,R),N=B.C.length,[lo,hi]=kr(Z,l),big=Z/2-3,p={m,n,...B,K:Array(N).fill(0)};if(m==="ausbruch")p.free=1;
 const nv=m==="zwei"?2+(big>1):m==="ausbruch"?1+(big>1):1+big-(big>1&&R()<.5),A=B.A,reg=new Int8Array(N).fill(-1),fr=[];
 const cls=r=>r===0?2:m==="zwei"&&r===2?4:3,sd=[];for(const i of shuf([...Array(N).keys()],R)){if(sd.length>nv)break;if(sd.some(j=>j===i||A[i].includes(j)||A[i].some(q=>A[j].includes(q))))continue;reg[i]=sd.length;sd.push(i);}
 if(sd.length<=nv)return null;const bad=(i,r)=>A[i].some(q=>reg[q]>=0&&reg[q]!==r);
 const area=sd.map(i=>[i]),live=sd.map(()=>1),want=.36+R()*.16;for(let g=0;g<N*20&&live.some(x=>x);g++){let r=R()<want?0:1+(R()*nv|0);if(!live[r])continue;const z=[];for(const a of area[r])for(const q of B.B[a])if(reg[q]<0&&!bad(q,r))z.push(q);if(!z.length){live[r]=0;continue}const q=z[R()*z.length|0];reg[q]=r;area[r].push(q)}
 if(area.some((a,i)=>a.length<(i?N*.05:N*.25)))return null;
 const edge=[];for(let i=0;i<N;i++)if(reg[i]<0){p.K[i]=1;const c=new Set(A[i].filter(q=>reg[q]>=0).map(q=>cls(reg[q])));if(c.size>1)edge.push(i)}
 const k=lo+(R()*(hi-lo+1)|0),S=[],cw=Array(nv+1).fill(0);const sd2=e=>{const f=A[e].filter(q=>reg[q]>=0),c=f.filter(q=>reg[q]===0).length;return Math.min(c,2)+Math.min(f.length-c,2)+R()*1.2};for(const[e]of edge.map(e=>[e,sd2(e)]).sort((a,b)=>b[1]-a[1])){if(S.length>=k)break;const t=S.filter(x=>A[e].includes(x)).length;if(t>1||t&&R()<.6)continue;const rs=[...new Set(A[e].map(q=>reg[q]).filter(q=>q>0))];if(rs.some(q=>cw[q]>=(nv===1?4:3)))continue;rs.forEach(q=>cw[q]++);S.push(e)}if(S.length<k)return null;
 for(let r=1;r<=nv;r++)if(!S.some(e=>A[e].some(q=>reg[q]===r)))return null;S.forEach(e=>p.K[e]=0);const w=new Set(S);
 // racks inside the areas; every area stays in one piece, every firewall keeps its two sides
 const dn=(m==="leitung"?.06:m==="ecke"||m==="waben"?.3:.2)+R()*.08,okA=()=>area.every((a,r)=>{const o=a.filter(i=>!p.K[i]);if(!o.length)return false;const f=flood(r?A:B.B,[o[0]],b=>reg[b]===r&&!p.K[b]);return o.every(i=>f[i])})&&S.every(e=>new Set(A[e].filter(q=>reg[q]>=0&&!p.K[q]).map(q=>cls(reg[q]))).size>1);
 let c=0;for(const i of shuf([...Array(N).keys()].filter(i=>reg[i]>=0),R)){if(c>=N*dn)break;p.K[i]=1;if(okA())c++;else p.K[i]=0}
 const deg=i=>A[i].filter(q=>p.K[q]!==1&&!w.has(q)).length,put=(r,x,c)=>{let t=0;for(const g of[1,0])for(const i of shuf(area[r],R).sort((a,b)=>deg(b)-deg(a))){if(t>=c)return;if(p.K[i]||A[i].some(q=>p.K[q]>1)||g&&A[i].some(q=>w.has(q)||A[q].some(z=>p.K[z]===x)))continue;p.K[i]=x;t++}return t};
 for(let r=1;r<=nv;r++){put(r,cls(r),cw[r]>2?2:1);if(!area[r].some(i=>p.K[i]>2))return null}put(0,2,2+Math.min(big,2));if(p.K.filter(x=>x===2).length<2)return null;
 if(m==="tabu")p.T=p.K.map((x,i)=>x===0&&!w.has(i)&&R()<.3?1:0);S.sort((a,b)=>a-b);p.k=k;p.S=S;
 {const key=S+"",lim=60;let r;for(let it=0;;it++){r=solve(p,k,2,{work:2500});if(r.cut&&r.length<2)return null;const o=r.find(x=>x+""!==key);if(!o)break;if(it>=lim)return null;
   const x=sick(p,o),ov=new Set(o);let done=false;const Q=[];
   for(const e of[...S.filter(i=>!ov.has(i)),...o.filter(i=>!w.has(i))])for(const q of A[e])if(p.K[q]===1){const u=new Set(A[q].filter(z=>p.K[z]!==1&&!w.has(z)).map(z=>cls(reg[z])));if(u.size===1)Q.push([q,A[q].filter(z=>w.has(z)).length*2+A[q].filter(z=>p.K[z]!==1&&!w.has(z)).length+R()])}
   if(Q.length&&R()<.85){const q=Q.sort((a,b)=>b[1]-a[1])[0][0],z=A[q].find(z=>p.K[z]!==1&&!w.has(z));p.K[q]=0;reg[q]=reg[z];area[reg[z]].push(q);done=true}
   if(!done){const t=sick(p,S),d=shuf([...Array(N).keys()].filter(i=>p.K[i]===0&&!w.has(i)&&!!x[i]!==!!t[i]&&!A[i].some(q=>p.K[q]>1)),R);if(!d.length||p.K.filter(x=>x>1).length>=(m==='ecke'||m==='waben'?7:6)+big*3+(big>1?2:0))return null;p.K[d[0]]=t[d[0]]?t[d[0]]===2?4:3:2;if(p.T)p.T[d[0]]=0}}
  const c0=solve(p,k-1,1,{nonet:1,work:2500});p.bind=c0.length?1:0;if(m==="tabu"){const z=solve({...p,T:null},k,2,{work:2500});if(z.length<2)return null}
  const e=solve(p,k+1,300,{work:4000}).filter(x=>x.length===k+1);p.score=e.length+60*p.bind}
 return fin(p,R)}
function fin(p,R){const{m,K,S}=p,N=K.length,s=sick(p,S),f=s.reduce((a,x)=>a+(x?1:0),0),fc=K.filter(x=>x!==1).length;if(f<fc*.22||f>fc*.75)return null;
 if(S.filter(i=>p.A[i].some(j=>K[j]>2)).length>S.length*.5)return null;
 return p}
// Randzahlen: a board with many solutions, the numbers at the edge leave one
function base(m,n,R){const p={m,n,...board(m,n,R)},N=n*n,big=n/2-3;p.K=Array(N).fill(0);const den=.25+R()*.1;for(let i=0;i<N;i++)if(R()<den)p.K[i]=1;
 let best=[0];const seen=new Uint8Array(N);for(let i=0;i<N;i++)if(!p.K[i]&&!seen[i]){const f=flood(p.B,[i],b=>!p.K[b]);let c=0;f.forEach((x,j)=>{if(x){seen[j]=1;c++}});if(c>best[0])best=[c,f]}if(best[0]<N*.55)return null;for(let i=0;i<N;i++)if(!best[1][i])p.K[i]=1;
return p}
function seed(p,x,c,R){const N=p.K.length;let t=0;for(const i of shuf([...Array(N).keys()],R)){if(t>=c)break;if(p.K[i]||p.K.some((y,j)=>y>1&&(p.A[i].includes(j)||y===x&&p.A[i].some(q=>p.A[j].includes(q)))))continue;p.K[i]=x;t++}return t===c}
function attemptR(n,R,l=1){const[lo,hi]=kr(n,l),big=n/2-3,p=base("rand",n,R);if(!p||!seed(p,3,1+big,R)||!seed(p,2,2+Math.min(2,big),R))return null;
 const r=least(p,hi,300,{work:6000});if(!r||r.k<lo||r.s.cut||r.s.length<4||r.s.length>=300)return null;const M=new Map();r.s.forEach(x=>{const g=sg(p,x);M.set(g,(M.get(g)||0)+1)});const u=r.s.filter(x=>M.get(sg(p,x))===1);if(!u.length)return null;p.k=r.k;p.S=u[R()*u.length|0];p.score=r.s.length;return fin(p,R)}
// Ausbruch: one firewall a day, then the virus spreads. Few of the possible walls are ready in time
function attemptA(n,R,l=1){const[lo,hi]=kr(n,l),big=n/2-3,p=base("ausbruch",n,R);if(!p||!seed(p,3,1,R)||!seed(p,2,2+big,R))return null;p.free=1;for(let k=2;k<=hi+1;k++){const s=solve(p,k,400,{work:3000}),g=s.filter(x=>inTime(p,x));if(!g.length)continue;if(k<lo||s.length<6||g.length>s.length*.2)return null;p.k=k;p.S=g[0];p.score=Math.round(s.length/g.length*10)/10;const q=fin(p,R);return q}return null}
// Umbauen: the firewalls of a normal puzzle, some of them moved nearby
function wrong(p,R){const N=p.K.length,q=[1,2,3,3][p.n/2-3],W=p.S.slice();for(const i of shuf([...W.keys()],R).slice(0,q)){const c=shuf([...Array(N).keys()].filter(j=>p.K[j]===0&&!W.includes(j)&&!p.S.includes(j)&&Math.abs(p.C[j].x-p.C[p.S[i]].x)+Math.abs(p.C[j].y-p.C[p.S[i]].y)<4),R);if(!c.length)return null;W[i]=c[0]}return{...p,m:"umbau",W,mv:q}}
const make=(m,n,R,l)=>{if(m==="rand")return attemptR(n,R,l);if(m==="ausbruch")return attemptA(n,R,l);if(m==="umbau"){const p=attempt("classic",n,R,l);return p&&wrong(p,R)}return attempt(m,n,R,l)};
// Levels: the score counts the tempting wrong ways (sets that need one firewall more; Randzahlen: sets that fit without the numbers;
// Ausbruch: walls that would hold, for each one that is ready in time). [up to here Leicht, from here Schwer] for the four sizes
const SC={classic:[[9,14],[13,26],[18,32],[30,46]],rand:[[8,18],[14,24],[22,95],[40,115]],tabu:[[2,6],[3,9],[7,15],[11,24]],zwei:[[11,19],[12,23],[20,36],[30,50]],ecke:[[5,9],[9,12],[11,17],[16,24]],ausbruch:[[6,9],[8.5,17],[12,30],[16,50]],waben:[[5,9],[6,11],[9,14],[17,23]],leitung:[[5,11],[9,18],[15,27],[23,38]]},LV=["leicht","mittel","schwer"];
// What the page keeps: the board itself is made again by fr(), only the net of Leitungen has to be stored (J: shifts, E: lines)
function pack(p,m){const o={mode:m,n:p.n,K:p.K,k:p.k,S:p.S};if(p.T)o.T=p.T;if(p.W){o.W=p.W;o.mv=p.mv}if(m==="leitung"){o.J=p.C.map(c=>c.j.map(x=>+x.toFixed(3)));o.E=p.A.flatMap((l,i)=>l.filter(b=>b>i).map(b=>[i,b]))}return o}
const FC=new Map(),WC=new WeakMap();
function fr(p){const{mode:m,n}=p;if(m==="leitung"){let f=WC.get(p);if(!f){const C=p.K.map((_,i)=>({x:i%n,y:i/n|0,j:p.J[i]})),A=C.map(()=>[]);p.E.forEach(([a,b])=>{A[a].push(b);A[b].push(a)});WC.set(p,f={C,A,B:A})}return f}
 const k=(m==="waben"||m==="ecke"?m:"x")+n;if(!FC.has(k))FC.set(k,board(m,n));return FC.get(k)}
const open=p=>({...fr(p),m:p.mode,n:p.n,K:p.K,T:p.T,k:p.k,S:p.S,free:p.mode==="ausbruch"?1:0});
// One puzzle of a level; the same seed gives the same puzzle. After some tries outside the level the nearest one is taken
function gen(mode,n,lv,seed){const R=rng(seed),l=LV.indexOf(lv),[a,b]=SC[mode==="umbau"?"classic":mode][mode==="waben"?n-3:n/2-3];let best=null,bd=1e9,ok=0;
 for(let i=0;i<60000&&ok<(n>10?3:8);i++){const p=make(mode,n,R,l);if(!p)continue;ok++;const s=p.score,d=l===0?Math.max(0,s-a):l===2?Math.max(0,b-s):Math.max(0,a-s,s-b);if(d<bd){bd=d;best=p}if(!d)break}return best&&pack(best,mode)}
// Is this set of firewalls a solution? rand: also the numbers at the edge. Ausbruch is watched by run()
function good(p,S){const q=open(p),s=sick(q,S),w=new Set(S),P=[];if(S.length!==p.k||S.some(i=>p.K[i]||p.T&&p.T[i]))return false;for(let i=0;i<p.K.length;i++){const x=p.K[i];if(x===2){if(s[i])return false;P.push(i)}if(x===3&&s[i]!==1||x===4&&s[i]!==2)return false}
 if(p.mode==="rand"&&sg(q,S)!==sg(q,p.S))return false;const f=flood(q.B,[P[0]],b=>p.K[b]!==1&&!w.has(b));return P.every(i=>f[i])}
// Ausbruch: the firewalls in the order in which they were set. After each one the viruses go one cell further, after the last one as far as they get.
// inf: infected cells (day + 1), nxt: the cells that come next, lost: a computer is reached, held: no computer can be reached any more
function run(p,O){const q=open(p),N=p.K.length,I=new Uint8Array(N),w=new Set();p.K.forEach((x,i)=>{if(x===3)I[i]=1});
 const nx=()=>{const r=new Set();for(let i=0;i<N;i++)if(I[i])for(const b of q.A[i])if(!I[b]&&p.K[b]!==1&&!w.has(b))r.add(b);return r};
 O.forEach((c,d)=>{w.add(c);nx().forEach(b=>I[b]=d+2)});for(let d=O.length;O.length>=p.k;d++){const r=nx();if(!r.size)break;r.forEach(b=>I[b]=d+2)}
 const f=flood(q.A,[...I.keys()].filter(i=>I[i]),b=>p.K[b]!==1&&!w.has(b));return{inf:I,nxt:nx(),lost:p.K.some((x,i)=>x===2&&I[i]),held:!p.K.some((x,i)=>x===2&&f[i])}}
// Ausbruch: firewalls that still save all computers from here, in the order in which they are needed; null if it is too late
function ahead(p,O){const r=run(p,O),left=p.k-O.length;if(r.held)return[];if(r.lost||left<1)return null;const K=p.K.map((x,i)=>r.inf[i]?3:O.includes(i)?1:x),q={...open(p),K,free:1};
 for(let k=1;k<=left;k++){const g=solve(q,k,400,{work:20000}).filter(x=>inTime(q,x));if(g.length)return days(q,(g.find(x=>x.every(i=>p.S.includes(i)))||g[0])).map(x=>x[0])}return null}
return{rng,shuf,board,flood,solve,sick,days,inTime,make,sg,pack,fr,open,gen,good,run,ahead,LV}},VS=VSF();
return VS},
damu:()=>{// ---- Stausee (Damu): puzzles and solver. Everything in one function, because its text also runs in the worker ----
// Columns 0 to n-1, rows from the ground: row 0 is the lowest. A cell holds a stone (or rock), water or air. The heights of the stacks say it all:
// rain fills every hollow up to its lower rim. For the solver every row has three masks of columns: S can be stone, W can be water, A can be air.
// p: mode, n, h rows, z heights (with rock), base rock heights, wl / wr dams at the sides, dr columns with a drain, st stones per row, wa water per row, su both together, co depth of a column, boat row of the boat; null = not given
const DAF=()=>{
let ops=0;
const pc=x=>{let c=0;for(;x;x&=x-1)c++;return c},top=x=>31-Math.clz32(x);
function rng(s){s=(s^0x9e3779b9)>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// How high the water stands in every column (the height of the stack where it is dry). full: before the dry season took a row away
function level(p,a,full){const{n}=p,V=[];for(let i=0;i<n;i++){const way=d=>{let m=a[i];for(let j=i;j>=0&&j<n;j+=d){if(a[j]>m)m=a[j];if(a[j]===0&&p.dr.includes(j))return m}return Math.max(m,d<0?p.wl:p.wr)};V[i]=Math.min(way(-1),way(1));if(p.mode==="trocken"&&!full&&V[i]>a[i])V[i]--}return V}
// All fillings of row k that fit its numbers: [solid, water, open drains, must be stone above, may be stone above]
function rows(p,k){const{n}=p,full=(1<<n)-1,out=[],dry=p.mode==="trocken",s=p.st[k],w=p.wa[k],t=p.su&&p.su[k];let rock=0,dr=0;for(let i=0;i<n;i++)if(p.base[i]>k)rock|=1<<i;for(const d of p.dr)dr|=1<<d;
  for(let m=0;m<=full;m++){if(m&rock)continue;const c=pc(m);if(s!=null&&c!==s||t!=null&&c>t)continue;const M=m|rock,put=(q,o,mu,ma)=>{const x=pc(q);if(w!=null&&x!==w||t!=null&&c+x!==t)return;out.push([M,q,o,mu,ma])};
    if(dry){// the water of this row reaches as far as the stones one row higher
      put(0,0,0,M);if(k<p.h-1){const b=[];for(let i=0;i<n;i++)if(M>>i&1)b.push(i);for(let x=0;x<b.length;x++)for(let y=x+1;y<b.length;y++){const r=(2<<b[y])-(1<<b[x]);if(r&~M)put(r&~M,0,1<<b[x]|1<<b[y],r&M)}}continue}
    const D=dr&~M;for(let o=D;;o=(o-1)&D){if(k>0||o===D){let q=0,cl=p.wl>k,run=0;for(let i=0;i<=n;i++){const so=i===n?p.wr>k:M>>i&1,op=i<n&&o>>i&1;if(i===n||so||op){if(so&&cl)q|=run;run=0;cl=!!so}else run|=1<<i}put(q,o,0,0)}if(!o)break}}
  return out}
function prep(p){const{n,h}=p;p.ca=p.ca||{};p.RW=[];for(let k=0;k<h;k++){const y=k+"_"+p.st[k]+"_"+p.wa[k]+"_"+(p.su?p.su[k]:"");if(!p.ca[y]){p.ca[y]=rows(p,k);ops+=1<<n}p.RW.push(p.ca[y])}
  p.CL=[];for(let i=0;i<n;i++){const L=[];for(let a=p.base[i];a<=h;a++)for(let w=0;a+w<=h;w++){if(p.co[i]!=null&&p.co[i]!==w)continue;if(p.boat[i]!=null&&(!w||a+w-1!==p.boat[i]))continue;const s=(1<<a)-1,q=((1<<w)-1)<<a;L.push([s,q,((1<<h)-1)&~(s|q),a])}p.CL.push(L)}return p}
const start=p=>{const f=(1<<p.n)-1,a=x=>Array(p.h).fill(x);return{S:a(f),W:a(f),A:a(f),H:Array(p.n).fill((2<<p.h)-1)}},copy=s=>({S:s.S.slice(),W:s.W.slice(),A:s.A.slice(),H:s.H.slice()});
// Lines are numbered: rows 0 to h-1, then the columns. Each looks at its line, takes away what fits no filling and notes in D which lines have to be looked at again. -1: nothing fits
function rowGo(p,s,k,D){const n=p.n,f=(1<<n)-1,R=p.RW[k],up=p.mode==="trocken"&&k<p.h-1?k+1:0,s0=s.S[0],n0=s.W[0]|s.A[0],sk=s.S[k],wk=s.W[k],ak=s.A[k];let S=0,W=0,A=0,ok=0,oa=f,oo=0,mu=f,ma=0,dr=0;for(const d of p.dr)dr|=1<<d;ops+=R.length;
  const N=up?s.W[up]|s.A[up]:0,g=up?f&~N:0,gr=g?(2<<top(g))-(g&-g):0;
  for(let j=0;j<R.length;j++){const r=R[j],M=r[0],q=r[1];if(M&~sk||q&~wk||f&~(M|q)&~ak)continue;const o=r[2],u=r[3],a=r[4];if(dr&&(o&~n0||dr&~o&~s0))continue;if(up){if(u){if(u&~s.S[up]||f&~a&~N)continue}else if(gr&~M)continue}
    ok++;S|=M;W|=q;A|=f&~(M|q);oa&=o;oo|=o;mu&=u;ma|=u?a:f}
  p.cnt=ok;if(!ok)return-1;let c=0;const set=(m,r,v)=>{const x=m[r]&v;if(x!==m[r]){let y=m[r]^x;m[r]=x;c=1;if(D){if(r!==k)D[r]=1;for(;y;y&=y-1)D[p.h+top(y&-y)]=1;if(up||r)D[r-1]=1;if(dr&&r===0)D.fill(1,0,p.h)}}};
  set(s.S,k,S);set(s.W,k,W);set(s.A,k,A);if(dr){const cl=f&~(dr&~oo);set(s.S,0,f&~oa);set(s.W,0,cl);set(s.A,0,cl)}if(up){if(mu){set(s.W,up,f&~mu);set(s.A,up,f&~mu)}set(s.S,up,ma)}return c}
function colGo(p,s,i,D){const b=1<<i,h=p.h,C=p.CL[i];let S=0,W=0,A=0,H=0,hc=0,cs=0,cw=0,ca=0;for(let k=0;k<h;k++){if(s.S[k]&b)cs|=1<<k;if(s.W[k]&b)cw|=1<<k;if(s.A[k]&b)ca|=1<<k}ops+=C.length;
  let Hm=s.H[i];if(p.mode==="nachbarn")for(const j of[i-1,i+1])if(j>=0&&j<p.n&&!(s.H[j]&s.H[j]-1))Hm&=~s.H[j];
  for(const[x,q,r,a]of C){if(!(Hm>>a&1)||x&~cs||q&~cw||r&~ca)continue;H|=1<<a;S|=x;W|=q;A|=r;hc++}p.cnt=hc;if(!H)return-1;let c=0;if(H!==s.H[i]){s.H[i]=H;c=1;if(D&&p.mode==="nachbarn"){if(i)D[h+i-1]=1;if(i<p.n-1)D[h+i+1]=1}}
  for(let k=0;k<h;k++){let z=0;const B=1<<k;if(cs&~S&B){s.S[k]&=~b;z=1}if(cw&~W&B){s.W[k]&=~b;z=1}if(ca&~A&B){s.A[k]&=~b;z=1}if(z){c=1;if(D){D[k]=1;if(k&&p.mode==="trocken")D[k-1]=1;if(!k&&p.dr.length)D.fill(1,0,h)}}}return c}
const lineGo=(p,s,k,D)=>k<p.h?rowGo(p,s,k,D):colGo(p,s,k-p.h,D),solved=s=>s.H.every(x=>!(x&x-1)),hts=s=>s.H.map(top);
// Does a finished valley fit everything that is given
function right(p,a){const V=level(p,a);for(let k=0;k<p.h;k++){let c=0,w=0;for(let i=0;i<p.n;i++){if(a[i]>k&&p.base[i]<=k)c++;if(a[i]<=k&&V[i]>k)w++}if(p.st[k]!=null&&c!==p.st[k]||p.wa[k]!=null&&w!==p.wa[k]||p.su&&p.su[k]!=null&&c+w!==p.su[k])return false}
  for(let i=0;i<p.n;i++)if(a[i]<p.base[i]||p.co[i]!=null&&V[i]-a[i]!==p.co[i]||p.boat[i]!=null&&(V[i]===a[i]||V[i]-1!==p.boat[i])||p.mode==="nachbarn"&&i&&a[i]===a[i-1])return false;return true}
// Goes round through the lines marked in D. 1 solved, 0 stuck or max rounds over, -1 contradiction
function prop(p,s,D,max){for(let r=0;;r++){let c=0;for(let k=0;k<D.length;k++)if(D[k]){D[k]=0;const x=lineGo(p,s,k,D);if(x<0)return-1;if(x)c=1}if(!c)break;if(max&&r+1>=max)break}return solved(s)?right(p,hts(s))?1:-1:0}
const all=p=>new Uint8Array(p.h+p.n).fill(1);
// Assumes something about one cell until a line no longer fits; at most mx rounds ahead. Returns what the assumption was, d: how far
function trial(p,s,mx){for(let d=1;d<=mx;d=d<3?d+1:d+6)for(let k=0;k<p.h;k++)for(let i=0;i<p.n;i++){const b=1<<i,K=["S","W","A"].filter(z=>s[z][k]&b);if(K.length<2)continue;for(const m of K){const q=copy(s),D=new Uint8Array(p.h+p.n);for(const z of K)if(z!==m)q[z][k]&=~b;D[k]=1;D[p.h+i]=1;if(k&&p.mode==="trocken")D[k-1]=1;if(!k&&p.dr.length)D.fill(1,0,p.h);if(prop(p,q,D,d)<0)return{k,i,m,d}}}return null}
const mark=(p,D,h)=>{D[h.k]=1;D[p.h+h.i]=1;if(h.k&&p.mode==="trocken")D[h.k-1]=1;if(!h.k&&p.dr.length)D.fill(1,0,p.h)};
// Can it be solved without guessing, looking at most mx rounds ahead (0: never)
function can(p,mx){prep(p);const s=start(p),D=all(p);for(;;){const x=prop(p,s,D);if(x)return x>0;if(!mx)return false;const h=trial(p,s,mx);if(!h)return false;s[h.m][h.k]&=~(1<<h.i);mark(p,D,h)}}
// The easiest way through: always the line with the fewest fillings that helps. f most fillings to compare, n steps, t assumptions, d how far ahead. stop(s): enough
function walk(p,s,stop){s=s||start(p);let F=0,N=0,t=0,d=0;const ln=p.h+p.n,C=Array(ln).fill(0),D=all(p);for(;;){let b=-1;for(let k=0;k<ln;k++){if(D[k]){const q=copy(s),x=lineGo(p,q,k);if(x<0)return null;C[k]=x?p.cnt:0;D[k]=0}if(C[k]&&(b<0||C[k]<C[b]))b=k}
    if(b>=0){C[b]=0;lineGo(p,s,b,D);D[b]=1;F=Math.max(F,C[b]||p.cnt);N++;if(stop&&stop(s))return{s};continue}
    if(solved(s))return right(p,hts(s))?{f:F,n:N,t,d,a:hts(s),s}:null;
    const h=trial(p,s,9);if(!h)return null;s[h.m][h.k]&=~(1<<h.i);mark(p,D,h);t++;d=Math.max(d,h.d);if(stop&&stop(s))return{s}}}
// A valley with lakes that are worth it
function valley(R,p){const{n,h}=p,ab=p.dr.length>0,lo=(p.mode==="trocken"?.1:ab?n<8?.1:.12:.16)*n*h;for(let z=0;z<500;z++){const a=[];for(let i=0;i<n;i++){let x=Math.min(h,Math.floor(Math.pow(R(),.95)*(h+1)));if(i===0||i===n-1)x=R()<.25?0:x;if(p.dr.includes(i))x=R()<(n<8?.35:.6)?0:Math.max(1,x);a.push(Math.max(p.base[i],x))}
    if(Math.max(...a)<h-1||a.some((x,i)=>i>1&&x===a[i-1]&&x===a[i-2])||p.mode==="nachbarn"&&a.some((x,i)=>i&&x===a[i-1])||ab&&n>7&&!p.dr.some(d=>!a[d]))continue;const V=level(p,a),w=V.map((v,i)=>v-a[i]),sum=w.reduce((x,y)=>x+y,0);if(sum<lo||sum>.4*n*h||w.filter(x=>x).length<n*(ab?.3:.45))continue;
    let lakes=0;for(let i=0;i<n;i++)if(w[i]&&(!i||!w[i-1]||V[i]!==V[i-1]))lakes++;if(lakes<(ab?n>7?2:1:n>7?3:2))continue;return a}return null}
const shuf=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const bare=(mode,n,h)=>({mode,n,h,base:Array(n).fill(0),wl:0,wr:0,dr:[],st:[],wa:[],su:null,co:Array(n).fill(null),boat:Array(n).fill(null)});
// The true numbers of a valley
function nums(p){const V=level(p,p.z);p.V=V;p.S0=[];p.W0=[];for(let k=0;k<p.h;k++){p.S0.push(p.z.filter((x,i)=>x>k&&p.base[i]<=k).length);p.W0.push(p.z.filter((x,i)=>x<=k&&V[i]>k).length)}p.C0=V.map((v,i)=>v-p.z[i]);return p}
// One puzzle, k level 1 to 3, or null
function attempt(mode,n,R,k){const h=n,p=bare(mode,n,h);
  if(mode==="fels"){let x=Math.floor(R()*3);for(let i=0;i<n;i++){p.base[i]=x;x=Math.max(0,Math.min(Math.ceil(n/3),x+Math.floor(R()*3)-1))}const lo=Math.min(...p.base);p.base=p.base.map(x=>x-lo);if(Math.max(...p.base)<2||p.base.filter(x=>!x).length>n/2)return null}
  if(mode==="mauer"){p.wl=1+Math.floor(R()*(h-2));p.wr=1+Math.floor(R()*(h-2));if(p.wl===p.wr)return null}
  if(mode==="abfluss"){const c=n<12?1:2;while(p.dr.length<c){const d=1+Math.floor(R()*(n-2));if(!p.dr.some(x=>Math.abs(x-d)<2))p.dr.push(d)}p.dr.sort((a,b)=>a-b)}
  p.z=valley(R,p);if(!p.z)return null;nums(p);if(mode==="summe"){p.su=p.S0.map((x,i)=>x+p.W0[i]);p.st=p.S0.map(()=>null);p.wa=p.st.slice()}else{p.st=p.S0.slice();p.wa=p.W0.slice()}p.co=p.C0.slice();
  const mx=k<3?0:3,hv=mode==="verdeckt";if(!can(p,0))return null;
  // Boats take the place of numbers as long as it still works out
  if(mode==="boote"){const m=Math.ceil(n*.45);let b=0;for(const i of shuf([...Array(n).keys()],R)){if(!p.C0[i]||b>=m)continue;p.boat[i]=p.V[i]-1;p.co[i]=null;if(can(p,0))b++;else{p.boat[i]=null;p.co[i]=p.C0[i]}}if(b<Math.max(2,Math.floor(n/3)))return null}
  // Then everything goes that is not needed; in Leicht some of it stays
  const J=shuf([...Array(n).keys()],R).filter(i=>p.co[i]!=null).map(i=>["co",i]);if(hv)J.unshift(...shuf([...Array(h).keys()].flatMap(y=>[["st",y],["wa",y]]),R));
  const keep=k===1?Math.ceil(n*(mode==="boote"?.2:.4)):0,mh=hv?Math.round(h*(.5+.25*k)):0;let left=J.filter(x=>x[0]==="co").length,hid=0;
  for(const[f,i]of J){const row=f!=="co",v=p[f][i];if(row?hid>=mh:left<=keep)continue;p[f][i]=null;if(can(p,mx&&!(hv&&n>8)?mx:0))row?hid++:left--;else p[f][i]=v}
  prep(p);p.g=walk(p);return p.g&&p.g.f<=40?p:null}
const score=p=>p.g.t*(20+10*Math.min(p.g.d,3))+p.g.f*3+p.g.n;
const pack=p=>({mode:p.mode,n:p.n,h:p.h,z:p.z,b:p.base,w:[p.wl,p.wr],d:p.dr,st:p.st,wa:p.wa,su:p.su,co:p.co,bo:p.boat,g:[p.g.f,p.g.n,p.g.t,p.g.d]});
// From what is stored to what the game needs. val, top row first: 1 stone, 2 water, 0 air, null rock
function open(r){const p=Object.assign(bare(r.mode,r.n,r.h),{raw:r,day:r.day,z:r.z,base:r.b,wl:r.w[0],wr:r.w[1],dr:r.d,st:r.st,wa:r.wa,su:r.su,co:r.co,boat:r.bo});nums(p);p.N=p.n*p.h;p.val=[...Array(p.N).keys()].map(c=>{const i=c%p.n,k=p.h-1-(c/p.n|0);return p.base[i]>k?null:p.z[i]>k?1:p.V[i]>k?2:0});return p}
// Leicht is the easiest of some puzzles, Mittel the one in the middle, Schwer the hardest. The amount of work decides how many, never the clock: the same seed gives the same puzzle everywhere
function gen(mode,n,lv,seed){const R=rng(seed),k={leicht:1,mittel:2,schwer:3}[lv],K=[5,5,10][k-1],L=[];ops=0;for(let i=0;i<6000&&L.length<K;i++){const p=attempt(mode,n,R,k);if(p)L.push(p);if(L.length&&ops>25e6)break}
  if(!L.length)return null;L.sort((a,b)=>score(a)-score(b));return pack(L[k===1?0:k===2?L.length>>1:L.length-1])}
// What follows next from the entries v (cells as in val, all of them right), found with the fewest thoughts: [column, height of its stack]
function next(p,v){const{n,h}=p;prep(p);const s=start(p),H=p.base.slice();v.forEach((x,c)=>{if(x==null)return;const i=c%n,k=h-1-(c/n|0),b=1<<i;if(x===1){s.W[k]&=~b;s.A[k]&=~b;H[i]=Math.max(H[i],k+1)}else{s.S[k]&=~b;if(x===2)s.A[k]&=~b}});
  let r=null;const see=q=>{for(let i=0;i<n;i++){let k=H[i];while(k<h&&q.S[k]>>i&1&&!((q.W[k]|q.A[k])>>i&1))k++;if(k>H[i]){r=[i,k];return true}}return false};if(!see(s))walk(p,s,see);return r}
return{rng,level,rows,prep,start,copy,walk,trial,prop,can,right,hts,attempt,score,pack,open,gen,next,nums,bare,get ops(){return ops}}};
const DA=DAF();
return DA},
jishaku:()=>{// Magnete: generator and solver, runs in a worker, so no texts here and nothing from the page.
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
return MG},
bruecken:()=>{const ROOT={};const $t=(s,o)=>{s=s.replace(/##.*$/,'');for(const k in o||{})s=s.split('{'+k+'}').join(o[k]);return s};
/* Hashi (Brückenrätsel): Generator, Löser, Eindeutigkeitsprüfung.
   Läuft im Browser (Web Worker) und in Node (für Tests). */
(function (root) {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ------------------------------------------------------------ Modell
  function buildModel(w, h, islands) {
    const n = islands.length;
    const pos = new Map();
    islands.forEach((p, i) => pos.set(p[1] * w + p[0], i));
    const ea = [], eb = [], cells = [], horiz = [];
    for (let i = 0; i < n; i++) {
      const [x, y] = islands[i];
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        let cx = x + dx, cy = y + dy;
        const path = [];
        while (cx < w && cy < h) {
          const j = pos.get(cy * w + cx);
          if (j !== undefined) { ea.push(i); eb.push(j); cells.push(path); horiz.push(dy === 0); break; }
          path.push(cy * w + cx);
          cx += dx; cy += dy;
        }
      }
    }
    const E = ea.length;
    const cross = Array.from({ length: E }, () => []);
    const cellOwner = new Map();
    for (let e = 0; e < E; e++) for (const c of cells[e]) {
      if (!cellOwner.has(c)) cellOwner.set(c, []);
      cellOwner.get(c).push(e);
    }
    for (const list of cellOwner.values()) {
      for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
        const e = list[a], f = list[b];
        if (horiz[e] !== horiz[f]) { cross[e].push(f); cross[f].push(e); }
      }
    }
    const inc = Array.from({ length: n }, () => []);
    for (let e = 0; e < E; e++) { inc[ea[e]].push(e); inc[eb[e]].push(e); }
    const need = islands.map(p => p[2]);
    return { n, E, ea, eb, inc, cross, need };
  }

  // ------------------------------------------------------------ Propagation
  // Lokale Regeln: Summen, Kreuzungen. Mit iso zusätzlich: zwei Inseln dürfen sich nicht
  // gegenseitig absättigen (z. B. zwei Einsen nicht verbinden).
  function localProp(m, lo, hi, iso = true) {
    const { n, E, inc, cross, need, ea, eb } = m;
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < n; i++) {
        let slo = 0, shi = 0;
        const ie = inc[i];
        for (let k = 0; k < ie.length; k++) { slo += lo[ie[k]]; shi += hi[ie[k]]; }
        if (slo > need[i] || shi < need[i]) return false;
        for (let k = 0; k < ie.length; k++) {
          const e = ie[k];
          const nlo = Math.max(lo[e], need[i] - (shi - hi[e]));
          const nhi = Math.min(hi[e], need[i] - (slo - lo[e]));
          if (nlo > nhi) return false;
          if (nlo !== lo[e] || nhi !== hi[e]) {
            slo += nlo - lo[e]; shi += nhi - hi[e];
            lo[e] = nlo; hi[e] = nhi; changed = true;
          }
        }
      }
      for (let e = 0; e < E; e++) {
        if (lo[e] > 0) {
          const cr = cross[e];
          for (let k = 0; k < cr.length; k++) {
            const f = cr[k];
            if (hi[f] > 0) { if (lo[f] > 0) return false; hi[f] = 0; changed = true; }
          }
        }
        if (iso && n > 2 && hi[e] > lo[e] && hi[e] === need[ea[e]] && hi[e] === need[eb[e]]) {
          hi[e]--; changed = true;
        }
      }
    }
    return true;
  }

  function uf(n) {
    const p = new Int32Array(n);
    for (let i = 0; i < n; i++) p[i] = i;
    const find = x => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; };
    return { find, union: (a, b) => { p[find(a)] = find(b); } };
  }

  // Globale Prüfung: alles muss verbindbar sein, keine abgeschlossene Teilgruppe.
  function globalOK(m, lo, hi) {
    const { n, E, ea, eb, inc, need } = m;
    const U = uf(n);
    let comps = n;
    for (let e = 0; e < E; e++) if (hi[e] > 0) {
      const a = U.find(ea[e]), b = U.find(eb[e]);
      if (a !== b) { U.union(a, b); comps--; }
    }
    if (comps > 1) return false;
    const L = uf(n);
    let lcomps = n;
    for (let e = 0; e < E; e++) if (lo[e] > 0) {
      const a = L.find(ea[e]), b = L.find(eb[e]);
      if (a !== b) { L.union(a, b); lcomps--; }
    }
    if (lcomps === 1) return true;
    const open = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let slo = 0, und = false;
      for (const e of inc[i]) { slo += lo[e]; if (hi[e] !== lo[e]) und = true; }
      if (und || slo !== need[i]) open[L.find(i)] = 1;
    }
    for (let i = 0; i < n; i++) if (L.find(i) === i && !open[i]) return false;
    return true;
  }

  // Stufe 1: nur Zählen + Kreuzungen. Stufe 2: zusätzlich Teilnetz-Schlüsse (Isolation, Zusammenhang).
  function propagate(m, lo, hi, tier = 2) {
    return tier < 2 ? localProp(m, lo, hi, false) : localProp(m, lo, hi, true) && globalOK(m, lo, hi);
  }

  // Stufe 2: Einen Schritt vorausdenken (Isolations- und Verbindungs-Schlüsse).
  function lookahead(m, lo, hi, stats) {
    let progress = true;
    while (progress) {
      progress = false;
      for (let e = 0; e < m.E; e++) {
        if (lo[e] === hi[e]) continue;
        for (const v of [lo[e], hi[e]]) {
          const l2 = lo.slice(), h2 = hi.slice();
          l2[e] = h2[e] = v;
          if (!propagate(m, l2, h2)) {
            if (v === lo[e]) lo[e]++; else hi[e]--;
            if (!propagate(m, lo, hi)) return false;
            if (stats) stats.steps++;
            progress = true;
            break;
          }
        }
      }
    }
    return true;
  }

  // Runden-Maß für die Schwierigkeit: Wie oft bleibt man mit den einfachen Regeln stecken und muss
  // vorausdenken? Je Runde werden alle Vorausdenk-Schlüsse gesammelt, die im aktuellen Stand möglich sind
  // (breite = wie viele es gab, wenige = schwer zu finden), danach wird normal weitergeschlossen.
  function hardRounds(m, lo, hi, prop) {
    let rounds = 0, width = 0;
    for (;;) {
      const D = [];
      for (let e = 0; e < m.E; e++) {
        if (lo[e] === hi[e]) continue;
        for (const v of [lo[e], hi[e]]) {
          const l2 = lo.slice(), h2 = hi.slice();
          l2[e] = h2[e] = v;
          if (!prop(l2, h2)) D.push([e, v === lo[e]]);
        }
      }
      if (!D.length) break;
      for (const [e, low] of D) { if (low) lo[e]++; else hi[e]--; }
      if (!prop(lo, hi)) return { ok: false, rounds, width };
      rounds++; width += D.length;
    }
    return { ok: true, rounds, width: rounds ? width / rounds : 0 };
  }

  function initDomains(m) {
    const lo = new Int8Array(m.E), hi = new Int8Array(m.E);
    for (let e = 0; e < m.E; e++) hi[e] = Math.min(2, m.need[m.ea[e]], m.need[m.eb[e]]);
    return { lo, hi };
  }
  const isSolved = (lo, hi) => { for (let e = 0; e < lo.length; e++) if (lo[e] !== hi[e]) return false; return true; };

  // Zählt Lösungen (bis limit) per Suche.
  function countSolutions(m, limit = 2, maxNodes = 200000) {
    const { lo, hi } = initDomains(m);
    let count = 0, nodes = 0, first = null, aborted = false;
    (function rec(lo, hi) {
      if (count >= limit || aborted) return;
      if (!propagate(m, lo, hi)) return;
      let best = -1, bestScore = 1e9;
      for (let e = 0; e < m.E; e++) if (lo[e] !== hi[e]) {
        const s = (hi[e] - lo[e]) * 10 - m.cross[e].length;
        if (s < bestScore) { bestScore = s; best = e; }
      }
      if (best < 0) { count++; if (!first) first = Array.from(lo); return; }
      if (++nodes > maxNodes) { aborted = true; return; }
      for (let v = hi[best]; v >= lo[best]; v--) {
        const l2 = lo.slice(), h2 = hi.slice();
        l2[best] = h2[best] = v;
        rec(l2, h2);
      }
    })(lo, hi);
    return { count: aborted ? -1 : count, solution: first, nodes };
  }

  // Logisches Lösen mit gestuften Techniken:
  // 1 = Zählen und Kreuzungen, 2 = + Teilnetz-Schlüsse, 3 = + einen Schritt vorausdenken.
  // Alle Schlüsse sind zwingend: ist danach alles entschieden, ist die Lösung eindeutig.
  function logicSolve(m, tier = 3) {
    const { lo, hi } = initDomains(m);
    if (!propagate(m, lo, hi, tier)) return { ok: false };
    if (isSolved(lo, hi) || tier < 3) return { ok: true, solved: isSolved(lo, hi), steps: 0, lo, hi };
    const stats = { steps: 0 };
    if (!lookahead(m, lo, hi, stats)) return { ok: false };
    return { ok: true, solved: isSolved(lo, hi), steps: stats.steps, lo, hi };
  }

  // ------------------------------------------------------------ Generator
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  function expo(rng, mean) { return -Math.log(1 - rng()) * mean; }

  function generateLayout(w, h, target, rng, dbl, loops, spread) {
    const occ = new Map();  // Zelle -> 'I' | 'H' | 'V'
    const pts = [];
    const bridges = new Map();
    const key = (a, b) => (a < b ? a * 100000 + b : b * 100000 + a);
    const start = [Math.floor(rng() * w), Math.floor(rng() * h)];
    pts.push(start); occ.set(start[1] * w + start[0], 'I');
    const freeForIsland = (x, y) => {
      if (occ.has(y * w + x)) return false;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && occ.get(ny * w + nx) === 'I') return false;
      }
      return true;
    };
    let tries = 0;
    while (pts.length < target && tries < target * 200) {
      tries++;
      const i = Math.floor(rng() * pts.length);
      const [x, y] = pts[i];
      const [dx, dy] = DIRS[Math.floor(rng() * 4)];
      const path = [];
      let cx = x + dx, cy = y + dy;
      while (cx >= 0 && cy >= 0 && cx < w && cy < h && !occ.has(cy * w + cx)) { path.push([cx, cy]); cx += dx; cy += dy; }
      if (path.length < 2) continue;
      const k = Math.min(path.length, 2 + Math.floor(expo(rng, spread)));
      const [nx, ny] = path[k - 1];
      if (!freeForIsland(nx, ny)) continue;
      pts.push([nx, ny]); occ.set(ny * w + nx, 'I');
      for (let t = 0; t < k - 1; t++) occ.set(path[t][1] * w + path[t][0], dy === 0 ? 'H' : 'V');
      bridges.set(key(i, pts.length - 1), rng() < dbl ? 2 : 1);
    }
    // Zusatzbrücken -> Kreise
    const pos = new Map(); pts.forEach((p, i) => pos.set(p[1] * w + p[0], i));
    pts.forEach(([x, y], i) => {
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        if (rng() > loops) continue;
        let cx = x + dx, cy = y + dy; const path = [];
        while (cx < w && cy < h && !occ.has(cy * w + cx)) { path.push(cy * w + cx); cx += dx; cy += dy; }
        if (cx < w && cy < h && occ.get(cy * w + cx) === 'I') {
          const j = pos.get(cy * w + cx);
          if (bridges.has(key(i, j))) continue;
          bridges.set(key(i, j), rng() < dbl ? 2 : 1);
          for (const c of path) occ.set(c, dy === 0 ? 'H' : 'V');
        }
      }
    });
    return { pts, bridges };
  }

  // Schwierigkeit = Anteil der Vorausdenk-Schritte je Insel (0 = nur einfache Abzählregeln)
  // tier = nötige Technikstufe (siehe logicSolve). Ein Rätsel gilt nur dann als mittel/schwer,
  // wenn es mit der Stufe darunter NICHT lösbar ist. schwer braucht zusätzlich spürbar viel Vorausdenken.
  const LEVELS = {
    leicht: { tier: 1, min: 0, dbl: 0.30, loops: 0.10 },
    mittel: { tier: 2, min: 0, open: 0.12, dbl: 0.38, loops: 0.22 },
    schwer: { tier: 3, min: 0.03, open: 0.12, dbl: 0.45, loops: 0.35 },
  };
  const DENSITY = 0.30;

  function connectedWith(m, sol) {
    const U = uf(m.n); let c = m.n;
    for (let e = 0; e < m.E; e++) if (sol[e] > 0) {
      const a = U.find(m.ea[e]), b = U.find(m.eb[e]);
      if (a !== b) { U.union(a, b); c--; }
    }
    return c === 1;
  }

  // Erzeugt ein eindeutiges Rätsel. Mehrdeutige Stellen werden repariert, indem die
  // geplante Lösung an einer unentschiedenen Brücke geändert wird.
  // opts.minRounds: für „schwer“ mindestens so viele Vorausdenk-Runden (siehe hardRounds), opts.maxWidth: höchstens
  // so viele gleichzeitig mögliche Vorausdenk-Schlüsse je Runde im Schnitt. Ohne opts unverändert (PDF-Generator).
  function generate(w, h, level, seed, maxAttempts = 400, opts) {
    const cfg = LEVELS[level];
    const rng = mulberry32(seed);
    const target = Math.max(4, Math.floor(w * h * DENSITY));
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const { pts, bridges } = generateLayout(w, h, target, rng, cfg.dbl, cfg.loops, 1.0);
      if (pts.length < target * 0.85) continue;
      let l = false, r = false, t = false, b = false;
      for (const [x, y] of pts) { if (x === 0) l = true; if (x === w - 1) r = true; if (y === 0) t = true; if (y === h - 1) b = true; }
      if (!(l && r && t && b)) continue;
      // Inseln in Lesereihenfolge
      const order = pts.map((p, i) => i).sort((i, j) => pts[i][1] - pts[j][1] || pts[i][0] - pts[j][0]);
      const remap = new Array(pts.length); order.forEach((old, nw) => { remap[old] = nw; });
      const P = order.map(i => pts[i]);
      const islands0 = P.map(p => [p[0], p[1], 1]);
      const m = buildModel(w, h, islands0);
      const eIndex = new Map();
      for (let e = 0; e < m.E; e++) eIndex.set(m.ea[e] * 100000 + m.eb[e], e);
      const sol = new Int8Array(m.E);
      let bad = false;
      for (const [k, v] of bridges) {
        let a = remap[Math.floor(k / 100000)], c = remap[k % 100000];
        if (a > c) [a, c] = [c, a];
        const e = eIndex.get(a * 100000 + c);
        if (e === undefined) { bad = true; break; }
        sol[e] = v;
      }
      if (bad) continue;
      for (let fix = 0; fix < 60; fix++) {
        const need = new Array(m.n).fill(0);
        for (let e = 0; e < m.E; e++) if (sol[e]) { need[m.ea[e]] += sol[e]; need[m.eb[e]] += sol[e]; }
        if (need.some(d => d === 0)) break;
        m.need = need;
        const res = logicSolve(m, cfg.tier);
        if (!res.ok) break;  // sollte nicht vorkommen
        if (res.solved) {
          const ratio = res.steps / m.n;
          if (ratio < cfg.min) break;
          if (cfg.tier > 1) {   // zu leicht für diese Stufe? Nach Stufe darunter muss genug offen bleiben.
            const low = logicSolve(m, cfg.tier - 1);
            let open = 0; for (let e = 0; e < m.E; e++) if (low.lo[e] !== low.hi[e]) open++;
            if (low.solved || open < cfg.open * m.E) break;
            if (cfg.tier === 3 && opts && opts.minRounds) {
              const hr = hardRounds(m, low.lo, low.hi, (l, h) => propagate(m, l, h));
              if (!hr.ok || hr.rounds < opts.minRounds || (opts.maxWidth && hr.width > opts.maxWidth)) break;
              res.rounds = hr.rounds; res.width = hr.width;
            }
          }
          const islands = P.map((p, i) => [p[0], p[1], need[i]]);
          const solution = [];
          for (let e = 0; e < m.E; e++) if (sol[e] > 0) solution.push([m.ea[e], m.eb[e], sol[e]]);
          return { w, h, level, islands, solution, steps: res.steps, rounds: res.rounds, width: res.width, attempts: attempt + 1 };
        }
        // Reparatur an einer unentschiedenen Brücke
        const und = [];
        for (let e = 0; e < m.E; e++) if (res.lo[e] !== res.hi[e]) und.push(e);
        let done = false;
        for (let tries = 0; tries < 12 && !done; tries++) {
          const e = und[Math.floor(rng() * und.length)];
          const vals = [0, 1, 2].filter(v => v !== sol[e]);
          const v = vals[Math.floor(rng() * vals.length)];
          if (v > 0 && m.cross[e].some(f => sol[f] > 0)) continue;
          const old = sol[e]; sol[e] = v;
          if (v === 0 && !connectedWith(m, sol)) { sol[e] = old; continue; }
          done = true;
        }
        if (!done) break;
      }
    }
    throw new Error(`Kein eindeutiges ${w}×${h}-Rätsel (${level}) gefunden`);
  }

  // Unabhängige Kontrolle einer Lösung (für Tests)
  function checkSolution(p) {
    const n = p.islands.length, deg = new Array(n).fill(0);
    const U = uf(n);
    for (const [a, b, v] of p.solution) { deg[a] += v; deg[b] += v; U.union(a, b); }
    if (deg.some((d, i) => d !== p.islands[i][2])) return false;
    const r = U.find(0);
    for (let i = 0; i < n; i++) if (U.find(i) !== r) return false;
    return true;
  }

  const api = { hardRounds, propagate, generateLayout, generate, buildModel, countSolutions, logicSolve, checkSolution, mulberry32, LEVELS };
  if (false) module.exports = api;
  else root.HashiCore = api;
})(ROOT);
const HashiCore=ROOT.HashiCore;
// ---- Spielvarianten (Varianten) ----
// Alle Spielvarianten nutzen dasselbe Modell: Kanten zwischen Inseln mit Wegpunkten (für Kreuzungen) und Zeichen-Segmenten.
// p.mode: Schlüssel aus MD · p.rocks: [[x,y]] · p.col: Farbe je Insel (0/1)
// p.hid: Inseln mit „?“ · p.sv: Lösung je Kante (in der Reihenfolge von buildV)
// p.buoys, p.ships: [[x,y]] · p.toll: [[x,y,Zahl]] · p.big: [[Insel,Breite,Höhe]], Inselfeld x,y ist oben links
// p.fl: Höhe einer Etage (Brett = obere Etage, eine Zeile Abstand, untere Etage) · p.stairs: Inseln auf beiden Etagen
// p.fog: {r,s:[[x,y]]} anfangs freie Stellen im Nebel · p.clr: Inseln, um die sich der Nebel schon gelichtet hat
// Klassische Rätsel kommen aus HashiCore.generate. Für die anderen Spielvarianten gibt es hier einen eigenen Löser,
// der die Zusatzregeln kennt, und einen Generator, der nur Rätsel mit genau einer Lösung liefert.
// n: Name, d: kurze Zeile in der Liste, r: Regel oben in der Anleitung
const MD={
  classic:{n:$t("Klassisch"),d:$t("Waagerecht, senkrecht, höchstens doppelt"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  felsen:{n:$t("Felsen"),d:$t("Felsen im Wasser sperren den Weg"),r:$t("Im Wasser liegen Felsen. Über einen Felsen führt keine Brücke, eine Insel dahinter musst du auf einem anderen Weg erreichen.")},
  drei:{n:$t("Drei Brücken"),d:$t("Bis zu drei Brücken zwischen zwei Inseln"),r:$t("Zwischen zwei Inseln dürfen bis zu drei Brücken liegen. Jedes Wischen legt eine Brücke mehr, nach der dritten wird die Verbindung wieder entfernt.")},
  frage:{n:$t("Fragezeichen"),d:$t("Manche Inseln verraten ihre Zahl nicht"),r:$t("Eine Insel mit „?“ verrät ihre Zahl nicht. Sie braucht mindestens eine Brücke, wie viele genau, ergibt sich aus den anderen Inseln.")},
  baum:{n:$t("Ohne Kreis"),d:$t("Kein Rundweg, jede Insel auf genau einem Weg"),r:$t("Die Brücken dürfen keinen Rundweg bilden: Von jeder Insel führt genau ein Weg zu jeder anderen. Eine doppelte Brücke zählt dabei nicht als Rundweg.")},
  kreuz:{n:$t("Kreuzungen"),d:$t("Brücken dürfen übereinander führen"),r:$t("Brücken dürfen übereinander führen und sich kreuzen. Alle anderen Regeln bleiben gleich.")},
  netze:{n:$t("Zwei Netze"),d:$t("Gold und Violett bilden je ein eigenes Netz"),r:$t("Goldene und violette Inseln bilden je ein eigenes Netz. Brücken verbinden nur Inseln gleicher Farbe und dürfen sich auch zwischen den Netzen nicht kreuzen."),hc:{d:$t("Schwarz und Violett bilden je ein eigenes Netz"),r:$t("Schwarze und violette Inseln bilden je ein eigenes Netz. Brücken verbinden nur Inseln gleicher Farbe und dürfen sich auch zwischen den Netzen nicht kreuzen.")}},
  diag:{n:$t("Diagonalen"),d:$t("Brücken auch schräg im 45°-Winkel"),r:$t("Brücken laufen auch schräg im 45°-Winkel. Du wischst dafür in acht Richtungen. Auch schräge Brücken dürfen sich nicht kreuzen.")},
  ring:{n:$t("Ringwelt"),d:$t("Brücken führen über den Rand hinaus"),r:$t("Das Brett ist an den Rändern verbunden: Eine Brücke darf am Rand hinaus und auf der gegenüberliegenden Seite wieder herein. Solche Brücken siehst du im Streifen um das Brett.")},
  bojen:{n:$t("Bojen"),d:$t("Über jede Boje muss eine Brücke führen"),r:$t("Im Wasser schwimmen Bojen. Über jede Boje muss am Ende eine Brücke führen, einfach oder doppelt. Eine überbrückte Boje wechselt die Farbe.")},
  schiffe:{n:$t("Schiffe"),d:$t("Jedes Schiff braucht freie Fahrt zum Rand"),r:$t("Jedes Schiff muss den Rand des Bretts erreichen können. Es fährt waagerecht und senkrecht über freies Wasser, nicht schräg. Inseln und Brücken versperren ihm den Weg, und über das Schiff selbst führt keine Brücke. Ein eingeschlossenes Schiff wird rot.")},
  maut:{n:$t("Maut"),d:$t("Rauten zählen die Brücken ringsum"),r:$t("Die Zahl in einer Raute sagt, auf wie vielen der vier Felder direkt daneben (oben, unten, links, rechts) eine Brücke liegt. Eine doppelte Brücke zählt dabei einfach, Inseln zählen nicht. Über die Raute selbst führt keine Brücke.")},
  gross:{n:$t("Große Inseln"),d:$t("Lange Inseln mit mehr Anlegestellen"),r:$t("Manche Inseln sind zwei oder drei Felder lang. An jedem ihrer Felder können Brücken anlegen, auch mehrere nebeneinander zur selben Nachbarinsel. Die Zahl zählt alle Brücken der ganzen Insel.")},
  etagen:{n:$t("Zwei Etagen"),d:$t("Zwei Bretter, durch Treppen verbunden"),r:$t("Zwei Bretter liegen übereinander. Eckige Inseln sind Treppen: Sie stehen auf beiden Etagen an derselben Stelle und haben auf jeder mindestens eine Brücke. Ihre Zahl zählt die Brücken beider Etagen zusammen. Über die Treppen müssen alle Inseln ein einziges Netz bilden.")},
  nebel:{n:$t("Nebel"),d:$t("Fertige Inseln lichten den Nebel"),r:$t("Anfangs siehst du nur einen Teil des Bretts. Von den nächsten Inseln im Nebel erkennst du den Umriss, aber keine Zahl. Bis dorthin kannst du schon bauen. Hat eine Insel genau die richtigen Brücken, lichtet sich der Nebel um sie herum und bei den verbundenen Inseln. Bleibt er liegen, stimmt dort noch etwas nicht. Raten musst du nie.")}};
// Reihenfolge in Auswahl und Bestenliste: Ähnliches beieinander, von klassisch bis ganz anders. [Überschrift, Spielvarianten]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Streng"),["baum","netze"]],[$t("Im Wasser"),["felsen","bojen","maut","schiffe"]],[$t("Andere Brücken"),["drei","kreuz","diag"]],[$t("Andere Hinweise"),["frage","nebel"]],[$t("Ganz anders"),["gross","ring","etagen"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const MXB=m=>m==="drei"?3:2;

function buildV(p){
  const w=p.w,h=p.h,I=p.islands,n=I.length,mode=p.mode||"classic",wrap=mode==="ring",col=p.col||[];
  // Felder je Insel: meist eins, große Inseln mehrere, Treppen eins je Etage
  const cells=I.map(q=>[[q[0],q[1]]]);
  for(const [i,bw,bh] of p.big||[]){cells[i]=[];for(let y=0;y<bh;y++)for(let x=0;x<bw;x++)cells[i].push([I[i][0]+x,I[i][1]+y])}
  for(const i of p.stairs||[])cells[i].push([I[i][0],I[i][1]+p.fl+1]);
  const pos=new Map();cells.forEach((l,i)=>l.forEach(c=>pos.set(c[1]*w+c[0],i)));
  const rock=new Set([...(p.rocks||[]),...(p.ships||[]),...(p.toll||[])].map(r=>r[1]*w+r[0]));
  if(p.fl)for(let x=0;x<w;x++)rock.add(p.fl*w+x);
  const dirs=mode==="diag"?[[1,0],[0,1],[1,1],[1,-1]]:[[1,0],[0,1]];
  const ea=[],eb=[],keys=[],dir=[],len=[],wr=[],sig=[],pa=[],pb=[];
  for(let i=0;i<n;i++)for(const c0 of cells[i])dirs.forEach(([dx,dy],di)=>{let x=c0[0],y=c0[1],L=0,k=[],wd=false;
    for(let s=0;s<Math.max(w,h);s++){
      let nx=x+dx,ny=y+dy;
      if(dx===1&&dy!==0)k.push("d"+(2*x+1)+","+(2*y+dy));      // Mittelpunkt eines Diagonalschritts
      if(nx<0||nx>=w||ny<0||ny>=h){if(!wrap)return;nx=(nx+w)%w;ny=(ny+h)%h;wd=true}
      L++;x=nx;y=ny;
      if(rock.has(y*w+x))return;
      const j=pos.get(y*w+x);
      if(j!==undefined){if(j===i)return;if(mode==="netze"&&(col[i]|0)!==(col[j]|0))return;
        ea.push(i);eb.push(j);keys.push(k);dir.push([dx,dy]);len.push(L);wr.push(wd);pa.push(c0);pb.push([x,y]);sig.push(i+"-"+j+"-"+di+(mode==="gross"||mode==="etagen"?"@"+(di?x:y):"")+(wd?"w":""));return}
      k.push("p"+x+","+y)}});
  const E=ea.length,xo=Array.from({length:E},()=>[]),own=new Map();
  for(let e=0;e<E;e++)for(const k of keys[e]){if(!own.has(k))own.set(k,[]);own.get(k).push(e)}
  for(const l of own.values())for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++){xo[l[a]].push(l[b]);xo[l[b]].push(l[a])}
  const cross=mode==="kreuz"?xo.map(()=>[]):xo;
  const inc=Array.from({length:n},()=>[]);for(let e=0;e<E;e++){inc[ea[e]].push(e);inc[eb[e]].push(e)}
  // Zeichen-Segmente in Gitterkoordinaten; über den Rand: zwei Stücke, die am Rand abgeschnitten werden
  const seg=[];for(let e=0;e<E;e++){const a=pa[e],b=pb[e],[dx,dy]=dir[e],L=len[e];
    seg.push(wr[e]?[[a[0],a[1],a[0]+dx*L,a[1]+dy*L],[b[0]-dx*L,b[1]-dy*L,b[0],b[1]]]:[[a[0],a[1],b[0],b[1]]])}
  const need=I.map(q=>q[2]);
  const m={n,E,ea,eb,inc,cross,xo,dir,wr,seg,sig,need,keys,cells,pa,pb,mx:MXB(mode)};
  // Treppen: Brücken je Etage; in der Lösung braucht jede Treppe auf beiden Etagen mindestens eine
  if(p.stairs)m.stf=p.stairs.flatMap(i=>[0,1].map(k=>inc[i].filter(e=>(pa[e][1]>p.fl?1:0)===k)));
  if(p.buoys)m.by=p.buoys.map(([x,y])=>own.get("p"+x+","+y)||[]);
  // Neben einer Mautstelle liegt je Seite höchstens eine mögliche Brücke (quer dazu), q[2] ist die Zahl
  if(p.toll)m.tl=p.toll.map(q=>({q,e:[[1,0],[-1,0],[0,1],[0,-1]].flatMap(([dx,dy])=>own.get("p"+(q[0]+dx)+","+(q[1]+dy))||[])}));
  if(p.ships){m.w=w;m.h=h;m.sh=p.ships.map(q=>q[1]*w+q[0]);m.wall=new Uint8Array(w*h);for(const c of pos.keys())m.wall[c]=1;
    m.ec=keys.map(k=>k.filter(s=>s[0]==="p").map(s=>{const [x,y]=s.slice(1).split(",").map(Number);return y*w+x}))}
  return m}
// Schiffe: kürzester Weg (Felder) vom Feld s über freies Wasser bis zu einem Randfeld, sonst null. bl: gesperrte Felder
function shipWay(m,bl,s){const{w,h}=m,from=new Int32Array(w*h).fill(-1),q=[s];from[s]=s;
  for(let k=0;k<q.length;k++){const c=q[k],x=c%w,y=(c-x)/w;
    if(!x||!y||x===w-1||y===h-1){const r=[c];let a=c;while(from[a]!==a)r.push(a=from[a]);return r.reverse()}
    for(const d of [c-1,c+1,c-w,c+w])if(from[d]<0&&!bl[d]){from[d]=c;q.push(d)}}
  return null}
const shipBl=(m,v)=>{const b=m.wall.slice();for(let e=0;e<m.E;e++)if(v[e]>0)for(const c of m.ec[e])b[c]=1;return b};
// Zusatzregeln der Spielvariante für eine Belegung: je Boje, Mautstelle und Schiff, ob sie erfüllt ist
const xState=(m,sv)=>({by:(m.by||[]).map(l=>l.some(e=>sv[e]>0)),tl:(m.tl||[]).map(t=>t.e.filter(e=>sv[e]>0).length),sh:m.sh?(b=>m.sh.map(s=>!!shipWay(m,b,s)))(shipBl(m,sv)):[]});
const stairOk=(m,sv)=>m.stf.every(l=>l.some(e=>sv[e]>0));
const xOk=(m,sv)=>{if(m.stf&&!stairOk(m,sv))return false;if(!m.by&&!m.tl&&!m.sh)return true;const x=xState(m,sv);return x.by.every(a=>a)&&x.sh.every(a=>a)&&x.tl.every((a,k)=>a===m.tl[k].q[2])};
const reToll=(m,sv)=>{for(const t of m.tl||[])t.q[2]=t.e.filter(e=>sv[e]>0).length};

const svOf=(m,pairs)=>{const sv=new Int8Array(m.E),k=new Map();for(let e=0;e<m.E;e++)k.set(Math.min(m.ea[e],m.eb[e])+"-"+Math.max(m.ea[e],m.eb[e])+(m.wr[e]?"w":""),e);
  for(const [a,b,v,w] of pairs){const e=k.get(Math.min(a,b)+"-"+Math.max(a,b)+(w?"w":""));if(e!==undefined)sv[e]=v}return Array.from(sv)};
const recount=(p,m,sv)=>{p.islands.forEach(q=>q[2]=0);for(let e=0;e<m.E;e++)if(sv[e]){p.islands[m.ea[e]][2]+=sv[e];p.islands[m.eb[e]][2]+=sv[e]}};
// Zufall und Uhr des Generators. Für das Tagesrätsel laufen beide nach Plan: Zufall aus einer festen Zahl und eine Uhr, die bei
// jedem Ablesen gleich weit vorrückt. So entsteht auf jedem Gerät dasselbe Rätsel, egal wie schnell es ist
let RND=Math.random,NOW=Date.now;
function seeded(seed,fn){let t=0;RND=HashiCore.mulberry32(seed);NOW=()=>t+=.5;try{return fn()}finally{RND=Math.random;NOW=Date.now}}
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(RND()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function compsOf(n,m,sv,skip){const p=Array.from({length:n},(_,i)=>i),f=x=>{while(p[x]!==x)x=p[x]=p[p[x]];return x};
  for(let e=0;e<m.E;e++)if(sv[e]&&e!==skip){const a=f(m.ea[e]),b=f(m.eb[e]);if(a!==b)p[a]=b}return Array.from({length:n},(_,i)=>f(i))}
// Lösungswerte über die Kanten-Kennung (sig) auf ein neu gebautes Modell übertragen
const remapSv=(m0,sv,m1)=>{const v=new Map();for(let e=0;e<m0.E;e++)if(sv[e])v.set(m0.sig[e],sv[e]);return m1.sig.map(s=>v.get(s)||0)};

// ---------------------------------------------------------------- Löser
// Wie der klassische Löser (Stufe 1: Zählen und Kreuzungen, 2: + Teilnetz-Schlüsse, 3: + einen Schritt vorausdenken),
// zusätzlich: Inseln mit „?“ (mindestens eine Brücke), bis zu drei Brücken, Netze je Farbe, kein Rundweg.
// Alle Schlüsse sind zwingend: ist danach alles entschieden, hat das Rätsel genau eine Lösung.
function ctxV(p,m){const n=m.n,hid=new Uint8Array(n),col=p.col||[],gs=[0,0],gsz=new Int32Array(n);
  for(const i of p.hid||[])hid[i]=1;for(let i=0;i<n;i++)gs[col[i]|0]++;for(let i=0;i<n;i++)gsz[i]=gs[col[i]|0];
  const z=p.free===undefined?-1:p.free;if(z>=0){hid[z]=1;gsz.fill(n-1)}return{hid,col,gsz,z,baum:p.mode==="baum"}}
function initV(m,c){const lo=new Int8Array(m.E),hi=new Int8Array(m.E),nh=i=>c.hid[i]?m.mx:m.need[i];
  for(let e=0;e<m.E;e++)hi[e]=Math.min(m.mx,nh(m.ea[e]),nh(m.eb[e]));return{lo,hi}}
function localV(m,lo,hi,iso,c){const{n,E,inc,cross,need,ea,eb}=m;let ch=true;
  while(ch){ch=false;
    for(let i=0;i<n;i++){const ie=inc[i],nl=i===c.z?0:c.hid[i]?1:need[i],nh=c.hid[i]?99:need[i];let slo=0,shi=0;
      for(const e of ie){slo+=lo[e];shi+=hi[e]}
      if(slo>nh||shi<nl)return false;
      for(const e of ie){const a=Math.max(lo[e],nl-(shi-hi[e])),b=Math.min(hi[e],nh-(slo-lo[e]));if(a>b)return false;
        if(a!==lo[e]||b!==hi[e]){slo+=a-lo[e];shi+=b-hi[e];lo[e]=a;hi[e]=b;ch=true}}}
    for(let e=0;e<E;e++){
      if(lo[e]>0)for(const f of cross[e])if(hi[f]>0){if(lo[f]>0)return false;hi[f]=0;ch=true}
      const a=ea[e],b=eb[e];
      if(iso&&!c.hid[a]&&!c.hid[b]&&c.gsz[a]>2&&hi[e]>lo[e]&&hi[e]===need[a]&&hi[e]===need[b]){hi[e]--;ch=true}}
    if(c.baum){const p=new Int32Array(n);for(let i=0;i<n;i++)p[i]=i;const f=x=>{while(p[x]!==x)x=p[x]=p[p[x]];return x};
      for(let e=0;e<E;e++)if(lo[e]>0){const a=f(ea[e]),b=f(eb[e]);if(a===b)return false;p[a]=b}
      for(let e=0;e<E;e++)if(lo[e]===0&&hi[e]>0&&f(ea[e])===f(eb[e])){hi[e]=0;ch=true}}
    if(m.by)for(const l of m.by){let k=0,f=-1;for(const e of l)if(hi[e]>0){k++;f=e}
      if(!k)return false;if(k===1&&!lo[f]){lo[f]=1;ch=true}}
    if(m.tl)for(const t of m.tl){let a=0,b=0;for(const e of t.e){if(lo[e]>0)a++;if(hi[e]>0)b++}
      if(a>t.q[2]||b<t.q[2])return false;
      if(a<b&&(a===t.q[2]||b===t.q[2]))for(const e of t.e)if(!lo[e]&&hi[e]>0){if(a===t.q[2])hi[e]=0;else lo[e]=1;ch=true}}
    // Schiffe: Brücken, die den letzten Weg zum Rand versperren würden, fallen weg (nur Brücken auf dem kürzesten Weg kommen in Frage)
    if(m.sh&&!ch){const bl=shipBl(m,lo);for(const s of m.sh){const way=shipWay(m,bl,s);if(!way)return false;const on=new Set(way);
      for(let e=0;e<E;e++)if(!lo[e]&&hi[e]>0&&m.ec[e].some(c=>on.has(c))){const b=bl.slice();for(const c of m.ec[e])b[c]=1;
        if(!shipWay(m,b,s)){hi[e]=0;ch=true}}}}}
  return true}
function globalV(m,lo,hi,c){const{n,E,ea,eb,inc,need}=m;
  const U=new Int32Array(n);for(let i=0;i<n;i++)U[i]=i;const f=x=>{while(U[x]!==x)x=U[x]=U[U[x]];return x};
  for(let e=0;e<E;e++)if(hi[e]>0)U[f(ea[e])]=f(eb[e]);
  const r=[-1,-1];for(let i=0;i<n;i++){if(i===c.z)continue;const k=c.col[i]|0,q=f(i);if(r[k]<0)r[k]=q;else if(r[k]!==q)return false}
  const L=new Int32Array(n);for(let i=0;i<n;i++)L[i]=i;const g=x=>{while(L[x]!==x)x=L[x]=L[L[x]];return x};
  for(let e=0;e<E;e++)if(lo[e]>0)L[g(ea[e])]=g(eb[e]);
  const open=new Uint8Array(n),size=new Int32Array(n);
  for(let i=0;i<n;i++){let s=0,u=false;for(const e of inc[i]){s+=lo[e];if(hi[e]!==lo[e])u=true}
    if(u||i===c.z||(c.hid[i]?s<1:s!==need[i]))open[g(i)]=1;size[g(i)]++}
  for(let i=0;i<n;i++)if(g(i)===i&&!open[i]&&size[i]<c.gsz[i])return false;
  return true}
const propV=(m,lo,hi,t,c)=>t<2?localV(m,lo,hi,false,c):localV(m,lo,hi,true,c)&&globalV(m,lo,hi,c);
function lookV(m,lo,hi,c,st){let pr=true;
  while(pr){pr=false;
    for(let e=0;e<m.E;e++){if(lo[e]===hi[e])continue;
      for(const v of [lo[e],hi[e]]){const l2=lo.slice(),h2=hi.slice();l2[e]=h2[e]=v;
        if(!propV(m,l2,h2,2,c)){if(v===lo[e])lo[e]++;else hi[e]--;if(!propV(m,lo,hi,2,c))return false;st.steps++;pr=true;break}}}}
  return true}
const doneV=(lo,hi)=>{for(let e=0;e<lo.length;e++)if(lo[e]!==hi[e])return false;return true};
function solveV(p,m,tier){const c=ctxV(p,m),{lo,hi}=initV(m,c);
  if(!propV(m,lo,hi,tier,c))return{ok:false};
  if(doneV(lo,hi)||tier<3)return{ok:true,solved:doneV(lo,hi),steps:0,lo,hi};
  const st={steps:0};if(!lookV(m,lo,hi,c,st))return{ok:false};
  return{ok:true,solved:doneV(lo,hi),steps:st.steps,lo,hi}}

// ---------------------------------------------------------------- Generator
// Ablauf wie beim klassischen Generator: Inseln und eine geplante Lösung auslegen, die Spielvariante einbauen,
// dann logisch lösen. Bleibt etwas offen, wird an einer offenen Stelle repariert (Brücke ändern, bei Felsen
// bevorzugt einen Felsen setzen), bis das Rätsel mit den Techniken der Stufe eindeutig lösbar ist.
const touchesAll=(pts,w,h)=>{let l=0,r=0,t=0,b=0;for(const [x,y] of pts){if(x===0)l=1;if(x===w-1)r=1;if(y===0)t=1;if(y===h-1)b=1}return l&&r&&t&&b};
// Zwei Etagen (je w×h): zwei Auslegungen; was auf beiden an derselben Stelle liegt, wird eine Treppe
function layFloors(w,h,cfg){const tg=Math.max(4,Math.floor(w*h*.3)),lay=()=>{for(let k=0;k<60;k++){const l=HashiCore.generateLayout(w,h,tg,RND,cfg.dbl,cfg.loops,1.0);if(l.pts.length>=tg*.85&&touchesAll(l.pts,w,h))return l}return null};
  const A=lay(),B=lay();if(!A||!B)return null;
  const at=new Map(A.pts.map((q,i)=>[q[1]*w+q[0],i])),idx=[],isl=A.pts.map(q=>[q[0],q[1],0]),stairs=[];
  B.pts.forEach((q,i)=>{const a=at.get(q[1]*w+q[0]);if(a!==undefined){idx[i]=a;stairs.push(a)}else{idx[i]=isl.length;isl.push([q[0],q[1]+h+1,0])}});
  if(stairs.length<2||stairs.length>Math.max(3,isl.length*.2))return null;
  const p={w,h:2*h+1,islands:isl,mode:"etagen",fl:h,stairs},m=buildV(p),sv=new Array(m.E).fill(0);
  const v=new Map(),put=(L,f,ix)=>{for(const [k,n] of L.bridges){const a=ix(Math.floor(k/100000)),b=ix(k%100000);v.set(f+":"+Math.min(a,b)+"-"+Math.max(a,b),n)}};
  put(A,0,i=>i);put(B,1,i=>idx[i]);
  for(let e=0;e<m.E;e++)sv[e]=v.get((m.pa[e][1]>h?1:0)+":"+Math.min(m.ea[e],m.eb[e])+"-"+Math.max(m.ea[e],m.eb[e]))||0;
  // Einige Brücken weglassen, die nur einen Rundweg über die Treppen schließen: so hängen die Etagen aneinander
  const dg=i=>m.inc[i].reduce((s,e)=>s+sv[e],0);
  for(const e of shuf([...Array(m.E).keys()])){if(!sv[e]||RND()<.35||dg(m.ea[e])<=sv[e]||dg(m.eb[e])<=sv[e])continue;
    const o=sv[e];sv[e]=0;const c=compsOf(m.n,m,sv,-1);if(c.some(x=>x!==c[0])||!stairOk(m,sv))sv[e]=o}
  return{p,m,sv}}
// Große Inseln: einzelne Inseln in freies Wasser oder entlang einer eigenen Brücke um ein oder zwei Felder verlängern
function growBig(p,m,sv,want){const{w,h}=p;p.big=[];
  for(const i of shuf([...Array(m.n).keys()])){if(p.big.length>=want)break;
    const occ=new Map(),br=new Map();m.cells.forEach((l,k)=>l.forEach(c=>occ.set(c[1]*w+c[0],k)));
    for(let e=0;e<m.E;e++)if(sv[e])for(const k of m.keys[e])br.set(k,e);
    const [x0,y0]=p.islands[i],goal=RND()<.3?3:2;
    for(const [dx,dy] of shuf([[1,0],[-1,0],[0,1],[0,-1]])){let k=0;
      while(k<goal-1){const x=x0+dx*(k+1),y=y0+dy*(k+1);if(x<0||y<0||x>=w||y>=h||occ.has(y*w+x))break;
        const e=br.get("p"+x+","+y);if(e!==undefined&&!((m.ea[e]===i||m.eb[e]===i)&&!!m.dir[e][0]===!!dx))break;
        if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const X=x+a,Y=y+b;if(X<0||Y<0||X>=w||Y>=h)return false;const o=occ.get(Y*w+X);return o!==undefined&&o!==i}))break;
        k++}
      if(!k)continue;
      p.islands[i][0]=Math.min(x0,x0+dx*k);p.islands[i][1]=Math.min(y0,y0+dy*k);p.big.push([i,dx?k+1:1,dy?k+1:1]);
      const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1;break}}
  return{m,sv}}
// Bojen und Schiffe müssen zur geplanten Lösung passen, Mautzahlen werden neu gezählt
const xOkRe=(m,sv)=>{reToll(m,sv);return xOk(m,sv)};
// Zwei Etagen: mindestens eine Etage zerfällt ohne die andere, die Treppen werden also wirklich gebraucht
function floorsNeed(p,m,sv){return[0,1].some(f=>{const on=e=>(m.pa[e][1]>p.fl?1:0)===f,v=Array.from(sv,(x,e)=>on(e)?x:0),c=compsOf(m.n,m,v,-1),s=new Set();
  m.cells.forEach((l,i)=>{if(l.some(q=>(q[1]>p.fl?1:0)===f))s.add(c[i])});return s.size>1})}
// Schiffe: Wie oft braucht man den Schluss „diese Brücke würde ein Schiff einschließen“? Zum Vergleich zählt ein Schiff nur als
// Hindernis (wie ein Felsen). n: Schiffe, ohne deren Einkreis-Schluss die Stufe nicht aufgeht · list: welche · all: ganz ohne geht es nicht auf
function shipNeed(p,tier,few){const rock=on=>Object.assign({},p,{ships:p.ships.filter((_,i)=>!on(i)),rocks:p.ships.filter((_,i)=>on(i))}),un=(q,k)=>{const s=solveV(q,buildV(q),k);return!s.ok||!s.solved};
  const all=un(rock(()=>true),3);let k=0;
  // few: nach so vielen gebrauchten Schiffen aufhören zu zählen
  const list=p.ships.map((_,i)=>all&&!(k>=few)&&un(rock(j=>j===i),tier)&&!!++k);return{all,list,n:list.filter(x=>x).length}}
// Wie viele Schiffe so gebraucht werden sollen (Mittel und Schwer): 2 auf dem kleinen, bis 6 auf dem größten Brett
// Schwer: eines genügt, pickHard verschärft danach weiter
const shipGoal=(w,h,tier)=>tier>2?1:w*h<60?2:w*h<100?3:w*h<150?4:6;
// Ein eindeutiges Schiffe-Rätsel umbauen, bis genug Schiffe gebraucht werden: eine Brücke ändern und, wenn es dadurch mehrdeutig
// wird, ein Schiff dorthin setzen, wo erst das Einkreisen wieder Eindeutigkeit schafft.
function shipClimb(p,cfg,until){const goal=shipGoal(p.w,p.h,cfg.tier),solvedAt=k=>{const s=solveV(p,buildV(p),k);return s.ok&&s.solved},
    // lv: schwer genug für die Stufe · s: Wertung beim Umbauen
    good=()=>{if(!solvedAt(cfg.tier))return null;const q=shipNeed(p,cfg.tier,goal);q.lv=!solvedAt(cfg.tier-1);q.s=q.n+(q.lv?1.5:0);return q},
    put=(ships,s0,v0)=>{p.ships=ships;p.sv=remapSv(buildV(Object.assign({},p,{ships:s0})),v0,buildV(p))};
  let cur=good(),last=NOW();if(!cur)return null;const stall=p.w*p.h>140?400:p.w*p.h>90?300:200; // so lange ohne Fortschritt: lieber neu anfangen
  while(NOW()<until&&NOW()<last+stall&&(!cur.lv||cur.n<goal)){const s0=p.ships,v0=p.sv,isl=p.islands.map(q=>q[2]);let q=null;
    const m=buildV(p),sv=v0.slice(),e=Math.floor(RND()*m.E),v=(sv[e]+1+Math.floor(RND()*2))%3;
      if(v&&m.cross[e].some(f=>sv[f]>0))continue;
      sv[e]=v;const c=compsOf(m.n,m,sv,-1);if(c.some(x=>x!==c[0])||!xOk(m,sv))continue;
      p.sv=sv;recount(p,m,sv);
      const r=solveV(p,buildV(p),cfg.tier);if(r.ok&&r.solved)q=good();
      else if(r.ok&&s0.length<shipWant(p.w,p.h))for(const c of shipCells(p,m,sv,r.hi).slice(0,5)){put(s0.concat([c]),s0,sv);if(solvedAt(cfg.tier)){q=good();if(q&&q.s>cur.s)break;q=null}p.ships=s0;p.sv=sv}
    if(q&&(q.s>cur.s||q.s===cur.s&&p.ships.length<=s0.length)){if(q.s>cur.s)last=NOW();cur=q}
    else{p.ships=s0;p.sv=v0;p.islands.forEach((a,k)=>a[2]=isl[k])}}
  return cur}
// Felder für ein neues Schiff mit freiem Weg zum Rand, nicht direkt am Rand; lange Wege bevorzugt, sie lassen sich leichter einkreisen
// hi: höchstmögliche Brücken; nur Felder, die mit ihnen eingeschlossen wären, denn nur dort hilft das Einkreisen
function shipCells(p,m,sv,hi){const {w,h}=p,rim=Math.min(w,h)<9?1:2,occ=new Set((p.ships||[]).map(q=>q[1]*w+q[0])),bl=shipBl(m,sv),bh=hi&&shipBl(m,hi),out=[];
  for(const l of m.cells)for(const c of l)occ.add(c[1]*w+c[0]);for(let e=0;e<m.E;e++)if(sv[e])for(const k of m.keys[e])if(k[0]==="p"){const [x,y]=k.slice(1).split(",").map(Number);occ.add(y*w+x)}
  for(let y=rim;y<h-rim;y++)for(let x=rim;x<w-rim;x++)if(!occ.has(y*w+x)){const l=shipWay(m,bl,y*w+x);if(l&&!(bh&&shipWay(m,bh,y*w+x)))out.push([RND()*l.length*Math.min(x,y,w-1-x,h-1-y),x,y])}
  return out.sort((a,b)=>b[0]-a[0]).map(q=>[q[1],q[2]])}
// Schiffe in Mittel und Schwer: ein leichtes Rätsel mit vielen Schiffen umbauen, bis das Einkreisen gebraucht wird
function deepShips(w,h,level){const cfg=HashiCore.LEVELS[level],goal=shipGoal(w,h,cfg.tier),t0=NOW(),
    // Schwer sucht kürzer, denn pickHard verschärft das Rätsel danach noch
    end=t0+(w*h>140?1900:1300)*(cfg.tier>2?.3:1);let best=null;
  do{const p=generateV("schiffe",w,h,"leicht");p.level=level;if(p.ships.length<shipWant(w,h)*.7&&NOW()<end)continue;
    const q=shipClimb(p,cfg,best?end:Math.max(end,NOW()+500));
    if(q&&q.lv&&q.n&&(!best||q.n>best.need)){p.need=q.n;best=p}
  }while(!(best&&(best.need>=goal||NOW()>=end))&&NOW()-t0<6000);
  if(!best)throw new Error("Kein eindeutiges Rätsel gefunden (schiffe, "+w+"×"+h+", "+level+")");return best}
// So viele Schiffe wie möglich ins offene Wasser setzen, mit Abstand zueinander. Die Lösung bleibt gültig und damit die einzige
const shipWant=(w,h)=>Math.round(w*h*.035)+2;
function fillShips(p){for(const gap of [2,1])for(;;){if(p.ships.length>=shipWant(p.w,p.h))return p;const m=buildV(p),
    c=shipCells(p,m,p.sv).filter(c=>p.ships.every(s=>Math.max(Math.abs(s[0]-c[0]),Math.abs(s[1]-c[1]))>gap));if(!c.length)break;
    p.ships=p.ships.concat([c[Math.floor(RND()*c.length)]]);p.sv=remapSv(m,p.sv,buildV(p))}
  return p}
function generateV(mode,w,h,level,maxAttempts){
  if(mode==="schiffe"&&HashiCore.LEVELS[level].tier>1)return deepShips(w,h,level);
  const cfg=HashiCore.LEVELS[level],target=Math.max(4,Math.floor(w*h*.3)),mx=MXB(mode);
  for(let att=0;att<(maxAttempts||400);att++){
    let p,m,sv;
    if(mode==="etagen"){const q=layFloors(w,h,cfg);if(!q)continue;({p,m,sv}=q)}
    else{
      const{pts,bridges}=HashiCore.generateLayout(w,h,target,RND,cfg.dbl,mode==="baum"||mode==="netze"?0:mode==="schiffe"?cfg.loops*.5:cfg.loops,1.0);
      if(pts.length<target*.85||!touchesAll(pts,w,h))continue;
      const order=pts.map((_,i)=>i).sort((i,j)=>pts[i][1]-pts[j][1]||pts[i][0]-pts[j][0]),re=[];order.forEach((o,k)=>re[o]=k);
      p={w,h,islands:order.map(i=>[pts[i][0],pts[i][1],0]),mode};
      m=buildV(p);const pairs=[];for(const [k,v] of bridges)pairs.push([re[Math.floor(k/100000)],re[k%100000],v]);
      sv=svOf(m,pairs)}
    const used=()=>{const s=new Set();for(let e=0;e<m.E;e++)if(sv[e])for(const k of m.keys[e])s.add(k);return s};
    const conn=()=>{const c=compsOf(m.n,m,sv,-1),col=p.col||[],rt=[-1,-1];for(let i=0;i<m.n;i++){const k=col[i]|0;if(rt[k]<0)rt[k]=c[i];else if(rt[k]!==c[i])return false}return true};
    // Spielvariante einbauen
    if(mode==="felsen"){ // Grundbestand an Felsen auf freien Feldern ungenutzter Brücken
      const U=used(),occ=new Set(p.islands.map(q=>q[1]*w+q[0])),cand=new Set();
      for(let e=0;e<m.E;e++)if(!sv[e])for(const k of m.keys[e])if(k[0]==="p"&&!U.has(k))cand.add(k.slice(1));
      p.rocks=shuf([...cand]).slice(0,Math.round(w*h*(level==="schwer"?.015:.04))).map(c=>c.split(",").map(Number)).filter(([x,y])=>!occ.has(y*w+x));
      const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1}
    if(mode==="drei")for(let e=0;e<m.E;e++)if(sv[e]===2&&RND()<.5)sv[e]=3;
    if(mode==="netze"){let best=-1,bs=0;
      for(let e=0;e<m.E;e++)if(sv[e]){const c=compsOf(m.n,m,sv,e),k=c.filter(x=>x===c[0]).length,s=Math.min(k,m.n-k);if(s>bs){bs=s;best=e}}
      if(bs<m.n*.3)continue;
      const c=compsOf(m.n,m,sv,best);p.col=c.map(x=>x===c[0]?0:1);if(p.col.filter(x=>x).length>m.n/2)p.col=p.col.map(x=>1-x);
      sv[best]=0;const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1}
    if(mode==="kreuz"||mode==="diag"||mode==="ring"){
      const want=mode==="kreuz"?Math.max(3,Math.round(m.n*.15)):mode==="diag"?Math.round(m.n*.4):Math.max(3,Math.round(m.n*.2));let add=0;
      for(const e of shuf([...Array(m.E).keys()])){if(add>=want)break;if(sv[e])continue;const U=used(),free=m.keys[e].every(k=>!U.has(k));
        const ok=mode==="kreuz"?m.xo[e].some(f=>sv[f])&&m.keys[e].length<7:mode==="diag"?m.dir[e][1]!==0&&m.dir[e][0]!==0&&free:m.wr[e]&&free;
        if(ok){sv[e]=RND()<cfg.dbl?2:1;add++}}
      if(mode==="ring"&&!add)continue}
    if(mode==="gross"){({m,sv}=growBig(p,m,sv,Math.max(2,Math.round(m.n*.22))));if(p.big.length<2)continue;
      const big=new Set(p.big.map(b=>b[0]));let add=Math.round(m.n*.25);
      for(const e of shuf([...Array(m.E).keys()])){if(!add)break;if(sv[e]||!big.has(m.ea[e])&&!big.has(m.eb[e]))continue;const U=used();
        if(m.keys[e].every(k=>!U.has(k))){sv[e]=RND()<cfg.dbl?2:1;add--}}}
    // Bojen, Schiffe, Maut: ein paar von Anfang an, weitere kommen beim Reparieren dazu, wo sie Mehrdeutiges klären
    const XF={bojen:"buoys",schiffe:"ships",maut:"toll"}[mode],A=w*h,xMin=XF?Math.max(2,Math.round(A*(mode==="schiffe"?.02:.03))):0,xMax=XF?Math.max(3,Math.round(A*(mode==="schiffe"?.04:mode==="bojen"?.08:.09))):0;
    if(XF){p[XF]=[];const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1}
    // Mögliche Felder; bei near nur solche, die eine noch offene Brücke betreffen
    const rim=mode==="schiffe"?Math.min(w,h)<9?1:2:0;
    const xCand=near=>{const U=used(),occ=new Set(p[XF].map(q=>q[1]*w+q[0]));for(const l of m.cells)for(const c of l)occ.add(c[1]*w+c[0]);const out=[],nk=near&&new Set(near.flatMap(e=>m.keys[e]));
      const bl=mode==="schiffe"&&shipBl(m,sv);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(occ.has(y*w+x))continue;const k="p"+x+","+y,on=U.has(k);
        if(mode==="bojen"){if(on&&(!nk||nk.has(k)))out.push([x,y])}
        else if(on)continue;
        else if(mode==="maut"){if(!nk||[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>nk.has("p"+(x+a)+","+(y+b))))out.push([x,y,0])}
        else if(Math.min(x,y,w-1-x,h-1-y)>=rim){const l=shipWay(m,bl,y*w+x);if(l)out.push([x,y,l.length])}}
      // Schiffe: lange Wege zum Rand bevorzugen, sie lassen sich leichter einkreisen
      if(mode==="schiffe")return out.map(q=>[RND()*q[2],q]).sort((a,b)=>b[0]-a[0]).map(q=>[q[1][0],q[1][1]]);
      return shuf(out)};
    const xAdd=c=>{p[XF]=p[XF].concat([c]);const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1;reToll(m,sv)};
    if(XF){for(let k=0;k<xMin;k++){const c=xCand();if(!c.length)break;xAdd(c[0])}if(p[XF].length<xMin)continue}
    // Reparieren, bis eindeutig
    for(let fix=0,FX=mode==="diag"?5000:300;fix<FX;fix++){
      const need=new Array(m.n).fill(0);for(let e=0;e<m.E;e++)if(sv[e]){need[m.ea[e]]+=sv[e];need[m.eb[e]]+=sv[e]}
      if(need.some(d=>d===0))break;
      p.islands.forEach((q,i)=>q[2]=need[i]);m.need=need;reToll(m,sv);
      // Stufe 3 ist teuer: solange nach Stufe 2 noch viel offen ist, gleich dort reparieren
      let res=null;if(cfg.tier===3&&m.E>70){const r2=solveV(p,m,2);if(!r2.ok)break;let u=0;for(let e=0;e<m.E;e++)if(r2.lo[e]!==r2.hi[e])u++;if(!r2.solved&&u>m.E*.2)res=r2}
      if(!res)res=solveV(p,m,cfg.tier);if(!res.ok)break;
      if(res.solved){
        if(res.steps/m.n<cfg.min)break;
        if(cfg.tier>1){const lo=solveV(p,m,cfg.tier-1);let op=0;for(let e=0;e<m.E;e++)if(lo.lo[e]!==lo.hi[e])op++;if(lo.solved||op<cfg.open*m.E)break}
        if(mode==="frage"){ // Zahlen verstecken, solange das Rätsel eindeutig und gleich schwer bleibt
          const hid=[],cap=Math.max(2,Math.round(m.n*.25));
          for(const i of shuf([...Array(m.n).keys()])){if(hid.length>=cap)break;p.hid=hid.concat(i);
            const s=solveV(p,m,cfg.tier);if(s.ok&&s.solved)hid.push(i)}
          p.hid=hid.sort((a,b)=>a-b);if(hid.length<Math.min(cap,3))break}
        if(mode==="felsen"&&!(p.rocks||[]).length)break;
        // Die Bojen, Schiffe oder Mautstellen müssen zum Lösen gebraucht werden
        if(XF){const q=Object.assign({},p,{[XF]:[]}),s=solveV(q,buildV(q),3);if(s.ok&&s.solved)break}
        if(mode==="etagen"&&!floorsNeed(p,m,sv))break;
        p.sv=Array.from(sv);p.level=level;return mode==="schiffe"?fillShips(p):p}
      const und=[];for(let e=0;e<m.E;e++)if(res.lo[e]!==res.hi[e])und.push(e);
      let done=false;
      // Felsen: einen Felsen auf ein freies Feld einer offenen Brücke setzen
      if(mode==="felsen"&&(p.rocks||[]).length<w*h*.09&&RND()<.85){const U=used(),occ=new Set(p.islands.map(q=>q[1]*w+q[0])),cand=[];
        for(const e of und)if(!sv[e])for(const k of m.keys[e])if(k[0]==="p"&&!U.has(k))cand.push(k.slice(1));
        if(cand.length){const [x,y]=cand[Math.floor(RND()*cand.length)].split(",").map(Number);
          if(!occ.has(y*w+x)){p.rocks=(p.rocks||[]).concat([[x,y]]);const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1;done=true}}}
      if(XF&&p[XF].length<xMax&&RND()<.6){const c=xCand(und);
        if(mode!=="schiffe"){if(c.length){xAdd(c[0]);done=true}}
        else{ // Schiff dort, wo es am meisten klärt
          let best=null,bu=und.length;for(const q of c.slice(0,8)){const p2=Object.assign({},p,{ships:p.ships.concat([q])}),m2=buildV(p2),s=solveV(p2,m2,Math.min(2,cfg.tier));if(!s.ok)continue;
            let u=0;for(let e=0;e<m2.E;e++)if(s.lo[e]!==s.hi[e])u++;
            if(u<bu){bu=u;best=q}}
          if(best){xAdd(best);done=true}}}
      for(let tr=0;tr<14&&!done;tr++){const e=und[Math.floor(RND()*und.length)],vals=[];for(let v=0;v<=mx;v++)if(v!==sv[e])vals.push(v);
        const v=vals[Math.floor(RND()*vals.length)];
        if(v>0&&m.cross[e].some(f=>sv[f]>0))continue;
        if(mode==="baum"&&v>0&&!sv[e]){const c=compsOf(m.n,m,sv,-1);if(c[m.ea[e]]===c[m.eb[e]])continue}
        const old=sv[e];sv[e]=v;if(v===0&&!conn()||!xOkRe(m,sv)){sv[e]=old;continue}
        done=true}
      if(!done)break}}
  throw new Error("Kein eindeutiges Rätsel gefunden ("+mode+", "+w+"×"+h+", "+level+")")}

// ---------------------------------------------------------------- Schwierigkeit „Schwer“
// Maß: Wie oft bleibt man nach den einfachen Regeln (Stufe 2) stecken und muss vorausdenken (Runden), und wie viele
// Vorausdenk-Schlüsse gibt es dann jeweils zur Auswahl (Breite, wenige = schwer zu finden). Siehe HashiCore.hardRounds.
// min: Wertung, die mindestens erreicht werden muss (spart die teure Prüfung der Schiffe)
function hardV(p,min){const m=buildV(p),c=ctxV(p,m);m.need=p.islands.map(q=>q[2]);
  const s3=solveV(p,m,3);if(!s3.ok||!s3.solved)return null;
  const s2=solveV(p,m,2);if(!s2.ok||s2.solved)return null;
  const r=HashiCore.hardRounds(m,s2.lo,s2.hi,(l,h)=>propV(m,l,h,2,c));if(!r.ok||!r.rounds)return null;
  const score=r.rounds-.05*Math.min(r.width,16);if(score<min)return null;
  // Schiffe: Auch nach dem Verschärfen muss das Einkreisen nötig sein
  if(p.need&&!shipNeed(p,3,1).n)return null;
  return{rounds:r.rounds,width:r.width,score}}
// Kleine Änderungen an der geplanten Lösung ausprobieren und behalten, wenn das Rätsel eindeutig bleibt und nicht
// leichter wird. Brücken, die die Spielvariante ausmachen (über den Rand, schräg, kreuzend), werden nicht entfernt.
function climbV(p,cur,until){const m=buildV(p),sv=p.sv.slice(),mx=m.mx,mode=p.mode||"classic",col=p.col||[];
  const feat=e=>mode==="ring"?m.wr[e]:mode==="diag"?m.dir[e][0]&&m.dir[e][1]:mode==="kreuz"?m.xo[e].some(f=>sv[f]>0):false;
  const okNet=()=>{const c=compsOf(m.n,m,sv,-1),rt=[-1,-1];for(let i=0;i<m.n;i++){const k=col[i]|0;if(rt[k]<0)rt[k]=c[i];else if(rt[k]!==c[i])return false}
    if(mode==="baum"){let u=0;for(let e=0;e<m.E;e++)if(sv[e])u++;if(u!==m.n-1)return false}return true};
  while(NOW()<until){const e=Math.floor(RND()*m.E),o=sv[e];if(o&&feat(e))continue;
    const vals=[];for(let v=0;v<=mx;v++)if(v!==o)vals.push(v);const v=vals[Math.floor(RND()*vals.length)];
    if(v>0&&m.cross[e].some(f=>sv[f]>0))continue;
    sv[e]=v;if(!okNet()||!xOkRe(m,sv)){sv[e]=o;continue}
    recount(p,m,sv);if(p.islands.some(q=>!q[2])){sv[e]=o;recount(p,m,sv);reToll(m,sv);continue}
    const s=hardV(p,cur.score);if(s){cur=s;continue}
    sv[e]=o;recount(p,m,sv);reToll(m,sv)}
  p.sv=Array.from(sv);return cur}
// „Schwer“: innerhalb der Zeit mehrere Rätsel erzeugen, jedes etwas verschärfen und das schwerste nehmen.
function pickHard(make,ms){const t0=NOW(),end=t0+(ms||1300);let best=null,bs=null;
  do{let p;try{p=make()}catch(e){continue}const s=hardV(p);if(!s)continue;
    const s2=climbV(p,s,Math.min(end,NOW()+Math.max(150,(end-t0)/(p.ships?1.5:4))));
    if(!bs||s2.score>bs.score){best=p;bs=s2}
    if(bs.rounds>=3&&bs.width<=6)break}while(NOW()<end);
  if(best)best.hard=bs;return best}

// ---------------------------------------------------------------- Nebel
// Der Nebel kommt nachträglich auf ein fertiges klassisches Rätsel. foggy() spielt es durch: Was sich nur aus dem Sichtbaren
// sicher folgern lässt, wird fertig gebaut und lichtet den Nebel. Geht es nicht weiter, kommt eine freie Stelle dazu.
const fogHole=(v,w,h,r,x,y)=>{const R=Math.ceil(r);for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++){const X=x+a,Y=y+b;if(a*a+b*b<=r*r&&X>=0&&Y>=0&&X<w&&Y<h)v[Y*w+X]=1}};
// Sichtbare Felder: freie Stellen vom Anfang, dazu um jede richtig fertige Insel (clr) und die Inseln, zu denen ihre Brücken
// führen, samt dem Wasser dazwischen. Liegt keine Insel mehr im Nebel, ist alles frei
function fogVis(p,m,clr){const w=p.w,h=p.h,v=new Uint8Array(w*h),I=p.islands;for(const [x,y] of p.fog.s)fogHole(v,w,h,p.fog.r,x,y);
  for(const i of clr||p.clr||[]){fogHole(v,w,h,1.5,I[i][0],I[i][1]);
    for(const e of m.inc[i])if(p.sv[e]){const j=m.ea[e]===i?m.eb[e]:m.ea[e];fogHole(v,w,h,1.5,I[j][0],I[j][1]);for(const c of keyCells(p,m,e))v[c]=1}}
  if(I.every(q=>v[q[1]*w+q[0]]))v.fill(1);return v}
const keyCells=(p,m,e)=>m.keys[e].map(s=>{const [x,y]=s.slice(1).split(",").map(Number);return y*p.w+x});
// vi: Insel sichtbar (mit Zahl). open: Brücke baubar, mindestens ein Ende ist sichtbar. sil: Nachbarinsel im Nebel, nur als Umriss zu sehen
function fogView(p,m,v){const vi=p.islands.map(q=>!!v[q[1]*p.w+q[0]]),open=m.keys.map((_,e)=>vi[m.ea[e]]||vi[m.eb[e]]),sil=new Set();
  for(let e=0;e<m.E;e++)if(open[e])for(const i of [m.ea[e],m.eb[e]])if(!vi[i])sil.add(i);return{vi,open,sil}}
// Wissensstand als Rätsel: sichtbare Inseln, Umrisse (wie „?“) und ein Sammelknoten free für alles, was der Nebel verbirgt
function fogModel(p,m,v){const g=fogView(p,m,v),ids=[],nx=[];p.islands.forEach((_,i)=>{if(g.vi[i]||g.sil.has(i)){nx[i]=ids.length;ids.push(i)}});
  const F=ids.length,ea=[],eb=[],hid=[],real=[],at=[];
  for(let e=0;e<m.E;e++)if(g.open[e]){at[e]=ea.length;ea.push(nx[m.ea[e]]);eb.push(nx[m.eb[e]]);real.push(e)}
  for(const i of g.sil){hid.push(nx[i]);ea.push(nx[i]);eb.push(F);real.push(-1)}
  const E=ea.length,cross=real.map(e=>e<0?[]:m.cross[e].filter(f=>g.open[f]).map(f=>at[f])),inc=Array.from({length:F+1},()=>[]);
  for(let e=0;e<E;e++){inc[ea[e]].push(e);inc[eb[e]].push(e)}
  return{ids,vi:g.vi,real,q:{hid,free:F},m:{n:F+1,E,ea,eb,inc,cross,mx:m.mx,need:ids.map(i=>p.islands[i][2]).concat(0)}}}
// Spielt von den freien Stellen s aus. add: bei Stillstand eine weitere Stelle öffnen (sonst null)
function fogTry(p,m,tier,s,add){p.fog={r:1.5,s};const clr=[],done=new Set();let stages=0;
  for(let guard=0;guard<200;guard++){const v=fogVis(p,m,clr);if(v.every(x=>x))return{s:p.fog.s,stages,free:fogVis(p,m,[]).reduce((a,b)=>a+b,0)};
    const k=fogModel(p,m,v),r=solveV(k.q,k.m,tier);if(!r.ok)return null;
    const nw=k.ids.filter((i,a)=>k.vi[i]&&!done.has(i)&&k.m.inc[a].every(e=>r.lo[e]===r.hi[e]));
    if(nw.length){stages++;for(const i of nw){done.add(i);clr.push(i)}continue}
    if(!add)return null;
    // Festgefahren: eine Insel aufdecken, die bisher nur als Umriss zu sehen ist
    const c=[...fogView(p,m,v).sil],i=c[Math.floor(RND()*c.length)];p.fog.s=p.fog.s.concat([[p.islands[i][0],p.islands[i][1]]])}
  return null}
// Startstellen ausprobieren, überflüssige wieder schließen, die Fassung mit dem meisten Nebel nehmen; null, wenn zu wenig bliebe
function foggy(p,level,ms){p.mode="nebel";p.clr=[];const m=buildV(p),tier=HashiCore.LEVELS[level].tier,A=p.w*p.h,end=NOW()+(ms||400);let best=null;
  for(let k=0;k<8&&(!k||NOW()<end);k++){const q=p.islands[Math.floor(RND()*m.n)];let f=fogTry(p,m,tier,[[q[0],q[1]]],true);if(!f)continue;
    for(const c of shuf(f.s.slice())){if(f.s.length<2||NOW()>end)break;const g=fogTry(p,m,tier,f.s.filter(x=>x!==c),false);if(g)f=g}
    if(!best||f.free<best.free)best=f}
  if(!best||best.free>A*.55||best.stages<3)return null;p.fog={r:1.5,s:best.s};return p}

// Kleine handgebaute Beispiele für Startseite und Auswahlliste
const EXV={
  classic:null,
  felsen:{w:6,h:6,isl:[[0,0],[5,0],[0,3],[3,3],[5,3],[0,5],[3,5]],br:[[0,2,2],[2,3,1],[3,4,2],[1,4,2],[2,5,1],[5,6,2],[3,6,1]],rocks:[[2,0],[4,1],[1,4]]},
  drei:{w:5,h:5,isl:[[0,0],[4,0],[0,2],[2,2],[4,2],[2,4],[4,4]],br:[[0,1,3],[0,2,2],[2,3,3],[3,4,1],[1,4,2],[4,6,3],[6,5,1],[3,5,2]]},
  frage:{w:6,h:6,isl:[[0,0],[3,0],[5,0],[0,2],[3,2],[5,3],[0,5],[3,5],[5,5]],br:[[0,1,2],[1,2,1],[0,3,1],[1,4,2],[3,4,1],[2,5,2],[4,7,1],[3,6,2],[6,7,1],[7,8,2],[5,8,1]],hid:[4,8]},
  baum:{w:5,h:5,isl:[[0,0],[3,0],[0,2],[3,2],[0,4],[3,4]],br:[[0,1,2],[0,2,1],[2,3,2],[3,5,1],[2,4,2]]},
  kreuz:{w:5,h:5,isl:[[0,0],[2,0],[4,0],[0,2],[4,2],[0,4],[2,4],[4,4]],br:[[3,4,1],[1,6,2],[0,1,1],[0,3,2],[3,5,1],[5,6,1],[6,7,2],[7,4,1],[1,2,1],[2,4,2]]},
  netze:{w:6,h:6,isl:[[0,0],[4,0],[2,1],[5,1],[0,3],[4,3],[0,5],[2,5],[5,5]],col:[0,0,1,1,0,0,1,1,1],br:[[0,1,2],[1,5,1],[0,4,2],[2,7,2],[7,8,1],[6,7,1],[3,8,2]]},
  diag:{w:5,h:5,isl:[[0,0],[2,0],[0,2],[2,2],[4,2],[0,4],[4,4]],br:[[0,1,1],[1,3,1],[0,3,2],[1,4,2],[3,4,1],[4,6,2],[3,6,1],[2,3,1],[5,2,2],[5,3,1]]},
  ring:{w:5,h:5,isl:[[1,0],[1,2],[4,2],[1,4],[4,4]],br:[[0,1,1],[1,2,2,1],[2,4,1],[0,3,2,1],[3,4,1,1]]}};
// Beispiele der neueren Spielvarianten, vollständig (mit Lösung je Kante)
const EXN={
  bojen:{w:6,h:6,islands:[[0,0,3],[2,0,3],[4,0,3],[0,2,5],[2,2,5],[4,2,4],[4,4,1],[0,5,2],[2,5,3],[5,5,1]],buoys:[[2,4],[2,1],[1,5]],sv:[1,2,1,1,2,2,1,1,1,1,1,1]},
  schiffe:{w:6,h:6,islands:[[0,0,3],[2,0,5],[5,0,2],[0,2,4],[2,2,5],[4,2,2],[0,4,4],[2,4,3],[4,4,1],[5,5,1]],ships:[[3,3],[3,4]],sv:[2,1,1,2,1,1,2,1,1,1,2]},
  maut:{w:6,h:6,islands:[[0,0,1],[1,1,2],[3,1,4],[5,1,2],[0,3,2],[3,3,5],[5,3,4],[1,5,1],[3,5,3],[5,5,2]],toll:[[4,2,3],[2,2,3],[4,4,4]],sv:[1,2,0,0,2,2,1,1,1,1,1,1]},
  gross:{w:6,h:6,islands:[[0,0,3],[5,0,2],[0,2,5],[2,0,4],[1,3,1],[3,3,5],[5,3,4],[0,5,3],[3,5,6],[5,5,3]],big:[[7,2,1],[3,1,3]],sv:[1,2,1,2,1,1,1,0,2,2,1,2,2]},
  etagen:{w:7,h:7,islands:[[6,0,2],[6,2,4],[2,2,3],[0,2,3],[3,0,1],[0,0,2],[4,4,1],[2,4,1],[4,6,4],[1,6,1]],fl:3,stairs:[1,5],sv:[1,1,2,1,0,1,1,1,0,2,1]},
  nebel:{w:6,h:6,islands:[[0,0,1],[3,0,3],[5,0,3],[0,2,4],[3,2,4],[5,2,1],[0,4,1],[1,5,1],[3,5,3],[5,5,1]],fog:{r:1.5,s:[[5,2],[5,5],[5,0],[1,5]]},clr:[],sv:[0,1,2,1,1,2,1,0,1,0,1,1]}};
const EXP={};
function exP(mode){if(mode==="daily")mode=dType(dKey());if(EXP[mode])return EXP[mode];let p;
  if(mode==="classic"){const b=HashiCore.generate(7,5,"leicht",20261216);p={w:b.w,h:b.h,islands:b.islands.map(q=>q.slice()),mode};p.sv=svOf(buildV(p),b.solution)}
  else if(EXN[mode]){p=Object.assign({mode},EXN[mode]);if(p.fog)p.clr=p.clr||[]}
  else{const x=EXV[mode];p={w:x.w,h:x.h,islands:x.isl.map(q=>[q[0],q[1],0]),mode,rocks:x.rocks,col:x.col,hid:x.hid};const m=buildV(p);p.sv=svOf(m,x.br);recount(p,m,p.sv)}
  return EXP[mode]=p}

// Prüfen, ob gelöst: Zahlen (bei „?“ mindestens eine Brücke), Zusammenhang (je Farbe), bei „Ohne Kreis“ kein Rundweg
function solvedV(p,m,st,deg){const hid=new Set(p.hid||[]);
  for(let i=0;i<m.n;i++){const d=deg(i);if(hid.has(i)?d<1:d!==p.islands[i][2])return false}
  const c=compsOf(m.n,m,st,-1),col=p.col||[],roots=new Map();
  for(let i=0;i<m.n;i++){const k=col[i]|0;if(!roots.has(k))roots.set(k,c[i]);else if(roots.get(k)!==c[i])return false}
  if(p.mode==="baum"){let u=0;for(let e=0;e<m.E;e++)if(st[e])u++;if(u!==m.n-1)return false}
  return xOk(m,st)}
return{HashiCore,generateV,buildV,svOf}},
schiffe:()=>{const rnd=n=>Math.floor(Math.random()*n);let WRAPX=false,Z=10;const GV={Leicht:.3,Mittel:.15,Schwer:0};
function shape(i,f,z){z=z||Z;const r=i/z|0,c=i%z,e=WRAPX?(a,b)=>!!f(((r+a+z)%z)*z+(c+b+z)%z):(a,b)=>r+a>=0&&r+a<z&&c+b>=0&&c+b<z&&f(i+a*z+b),N=e(-1,0),E=e(0,1),So=e(1,0),W=e(0,-1),k=N+E+So+W;
  if(k===0)return 2;if(k===2&&((N&&So)||(E&&W)))return 3;if(k===1)return N?6:E?7:So?4:5;return 0}
// Tetris-Schiffe use the same pieces: no neighbor = single, one neighbor = end piece, two or more (also around a bend) = middle piece
const shapeT=(i,f,z)=>shape(i,f,z)||3;
function free(s,i,z){const r=i/z|0,c=i%z;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const y=r+a,x=c+b;if(y>=0&&y<z&&x>=0&&x<z&&s[y*z+x])return false}return true}
// Place the fleet randomly; ships never touch, not even diagonally
function place(z,fl,bl){
  for(let a=0;a<300;a++){const s=Array(z*z).fill(0);let ok=true;
    for(const L of fl){let p=false;
      for(let t=0;t<200&&!p;t++){const h=Math.random()<.5,r=rnd(h?z:z+1-L),c=rnd(h?z+1-L:z),cs=[];
        for(let k=0;k<L;k++)cs.push((r+(h?0:k))*z+c+(h?k:0));
        if(cs.every(i=>free(s,i,z)&&!(bl&&bl.has(i)))){cs.forEach(i=>s[i]=1);p=true}}
      if(!p){ok=false;break}}
    if(ok)return s}
  return null}
const POP=new Uint8Array(1<<14);for(let i=1;i<POP.length;i++)POP[i]=POP[i>>1]+(i&1);
const patCache={};
// All row patterns of a given width, grouped by number of ship cells; horizontal runs only use ship lengths that exist
function patsFor(z,need){const key=z+"|"+need.join();if(patCache[key])return patCache[key];
  const out=Array.from({length:z+1},()=>[]);
  for(let m=0;m<1<<z;m++){let ok=true,run=0;
    for(let c=0;c<=z;c++){if(c<z&&(m>>c&1))run++;else{if(run>=2&&!need[run])ok=false;run=0}}
    if(ok)out[POP[m]].push(m)}
  return patCache[key]=out}
// Counts solutions (up to a limit) row by row, honoring the clues, the fleet, the diagonal rule and the given pieces
function solve(z,R,C,need,gv,limit,budget,rf){
  const reqOn=Array(z).fill(0),reqOff=Array(z).fill(0),mids=[];
  for(const i of rf||[])reqOff[i/z|0]|=1<<(i%z);
  const on=(r,c)=>{if(r>=0&&r<z&&c>=0&&c<z)reqOn[r]|=1<<c},off=(r,c)=>{if(r>=0&&r<z&&c>=0&&c<z)reqOff[r]|=1<<c};
  for(const [i,t] of gv){const r=i/z|0,c=i%z;on(r,c);
    if(t===2){off(r-1,c);off(r+1,c);off(r,c-1);off(r,c+1)}
    else if(t===4){on(r+1,c);off(r-1,c);off(r,c-1);off(r,c+1)}
    else if(t===5){on(r,c-1);off(r,c+1);off(r-1,c);off(r+1,c)}
    else if(t===6){on(r-1,c);off(r+1,c);off(r,c-1);off(r,c+1)}
    else if(t===7){on(r,c+1);off(r,c-1);off(r-1,c);off(r+1,c)}
    else mids.push([r,c])}
  let maxL=0;for(let L=1;L<need.length;L++)if(need[L]>0)maxL=L;
  const P=patsFor(z,need);
  const cand=[];for(let r=0;r<z;r++)cand.push((R[r]<=z?P[R[r]]:[]).filter(m=>(m&reqOn[r])===reqOn[r]&&!(m&reqOff[r])));
  const sols=[],rows=Array(z);let work=0,ab=false;
  const bit=(m,c)=>c<0||c>=z?0:(m>>c)&1;
  function dfs(r,prev,vp,col,used){
    if(sols.length>=limit||ab)return;
    if(r===z){const u=used.slice();
      for(let c=0;c<z;c++)if(bit(prev,c)&&!bit(prev,c-1)&&!bit(prev,c+1)){const L=vp[c];if(++u[L]>(need[L]||0))return}
      for(let L=1;L<need.length;L++)if(u[L]!==(need[L]||0))return;
      for(const [mr,mc] of mids){const h=bit(rows[mr],mc-1)&&bit(rows[mr],mc+1),v=mr>0&&mr<z-1&&bit(rows[mr-1],mc)&&bit(rows[mr+1],mc);if(!(h||v))return}
      sols.push(rows.slice());return}
    const left=z-1-r;
    for(const m of cand[r]){
      if(++work>budget){ab=true;return}
      if(((prev<<1)|(prev>>1))&m)continue;
      let ok=true;const nc=col.slice();
      for(let c=0;c<z;c++){const v=nc[c]-bit(m,c);if(v<0||v>left){ok=false;break}nc[c]=v}
      if(!ok)continue;
      const u=used.slice(),nv=new Array(z).fill(0);
      for(let c=0;c<z;c++){
        const b=bit(m,c),sg=b&&!bit(m,c-1)&&!bit(m,c+1),pb=bit(prev,c),psg=pb&&!bit(prev,c-1)&&!bit(prev,c+1);
        if(sg){nv[c]=pb?vp[c]+1:1;if(nv[c]>maxL){ok=false;break}}
        if(psg&&!b){const L=vp[c];if(++u[L]>(need[L]||0)){ok=false;break}}
        if(b&&!bit(m,c-1)){let L=1;while(bit(m,c+L))L++;if(L>=2&&++u[L]>(need[L]||0)){ok=false;break}}
      }
      if(!ok)continue;
      rows[r]=m;dfs(r+1,m,nv,nc,u);
      if(sols.length>=limit||ab)return;
    }
  }
  dfs(0,0,Array(z).fill(0),C.slice(),Array(7).fill(0));
  return{sols,ab}}
// Generate a puzzle: random solution, then add givens until only one solution remains
function makePuzzle(z,fl,diff,md){
  if(md==="tetris")return makeGen(z,fl,diff,{shape:"tetris"});
  if(md==="hidden")return makeGen(z,fl,diff,{shape:"line",hidden:true});
  if(md==="sonar")return makeGen(z,fl,diff,{shape:"line",sonar:true});
  if(md==="flow")return makeGen(z,fl,diff,{shape:"line",flow:true});
  if(md==="colors")return makeGen(z,fl,diff,{shape:"line",col:true});
  if(md==="secret")return makeGen(z,fl,diff,{shape:"line",secret:true});
  if(md==="ring")return makeGen(z,fl,diff,{shape:"line",wrap:true});
  const need=Array(7).fill(0);fl.forEach(L=>need[L]++);
  const deadline=Date.now()+2500;let best=null;
  for(let att=0;att<60&&Date.now()<deadline;att++){
    let RF=new Set();
    if(md==="riff"){const n=Math.max(2,Math.round(z*z*.075));while(RF.size<n)RF.add(rnd(z*z))}
    const S=place(z,fl,RF);if(!S)continue;
    const T=S.map((v,i)=>v?shape(i,j=>S[j],z):0);
    const R=Array(z).fill(0),C=Array(z).fill(0);S.forEach((v,i)=>{if(v){R[i/z|0]++;C[i%z]++}});
    const sid=Array(z*z).fill(-1),ln=[];
    for(let i=0;i<z*z;i++){if(!S[i]||sid[i]>=0)continue;const id=ln.length,q=[i];let n=0;sid[i]=id;
      while(q.length){const j=q.pop();n++;[[-1,0],[1,0],[0,-1],[0,1]].forEach(([a,b])=>{const y=(j/z|0)+a,x=j%z+b,k=y*z+x;if(y>=0&&y<z&&x>=0&&x<z&&S[k]&&sid[k]<0){sid[k]=id;q.push(k)}})}
      ln.push(n)}
    const cells=S.map((v,i)=>v?i:-1).filter(i=>i>=0).sort(()=>Math.random()-.5);
    const have=ln.map(()=>0),giv=new Set();
    const can=i=>S[i]&&!giv.has(i)&&ln[sid[i]]>1&&have[sid[i]]<ln[sid[i]]-1;
    const addG=i=>{giv.add(i);have[sid[i]]++};
    const base=Math.round(GV[diff]*cells.length);
    for(const i of cells){if(giv.size>=base)break;if(can(i))addG(i)}
    const Sm=Array(z).fill(0);S.forEach((v,i)=>{if(v)Sm[i/z|0]|=1<<(i%z)});
    let uniq=false;
    for(let it=0;it<cells.length+1;it++){
      const res=solve(z,R,C,need,[...giv].map(i=>[i,T[i]]),2,600000,RF);
      if(res.ab){ // search budget exhausted (e.g. very large fleets with few givens): add a few givens and try again
        if(Date.now()>deadline)break;
        const op=cells.filter(can);if(!op.length)break;
        for(let q=0;q<Math.max(1,Math.round(cells.length*.04))&&op.length;q++){const i=op.splice(rnd(op.length),1)[0];if(can(i))addG(i)}
        continue}
      if(!res.sols.length)break;
      if(res.sols.length===1){uniq=true;break}
      const alt=res.sols.find(s=>s.some((m,r)=>m!==Sm[r]))||res.sols[1];
      const opts=cells.filter(i=>can(i)&&!((alt[i/z|0]>>(i%z))&1));
      if(!opts.length)break;
      addG(opts[rnd(opts.length)])}
    const pz={S,T,R,C,giv,uniq,rf:RF};
    if(uniq)return pz;
    if(!best)best=pz;
  }
  return best}
// ---- Tetris-Schiffe: ships are polyominoes (bent shapes), rotated and mirrored freely ----
// Canonical key of a cell set [[r,c],...]: the smallest of its 8 rotations/mirrors, moved to the origin
function pNorm(a){const r0=Math.min(...a.map(q=>q[0])),c0=Math.min(...a.map(q=>q[1]));return a.map(q=>[q[0]-r0,q[1]-c0]).sort((x,y)=>x[0]-y[0]||x[1]-y[1])}
function pOrients(a){const out=[],seen=new Set();let b=a;
  for(let m=0;m<2;m++){for(let k=0;k<4;k++){b=b.map(([r,c])=>[c,-r]);const n=pNorm(b),s=n.join(";");if(!seen.has(s)){seen.add(s);out.push(n)}}b=b.map(([r,c])=>[r,-c])}
  return out}
const pKey=a=>pOrients(a).map(n=>n.join(";")).sort()[0];
// All free polyominoes of size 1 to 6
const POLY=[[],[[[0,0]]]];
for(let n=2;n<=6;n++){const m=new Map();
  for(const p of POLY[n-1])for(const [r,c] of p)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const y=r+a,x=c+b;if(p.some(q=>q[0]===y&&q[1]===x))continue;const q=pNorm(p.concat([[y,x]])),k=pKey(q);if(!m.has(k))m.set(k,q)}
  POLY.push([...m.values()])}
const isLine=p=>p.every(q=>q[0]===p[0][0])||p.every(q=>q[1]===p[0][1]);
// Ship shapes for a fleet: from length 3 on always bent, different shapes per length as far as possible
function pickShapes(fl){const used={};return fl.map(L=>{const all=POLY[L].filter(p=>L<3||!isLine(p));used[L]=used[L]||[];
  let c=all.filter(p=>!used[L].includes(pKey(p)));if(!c.length)c=all;const p=c[rnd(c.length)];used[L].push(pKey(p));return p})}
// Generic solver for all newer game types. Cells are decided in reading order: the first open cell is either water or the
// first cell (lowest index) of a new ship in any remaining shape and orientation; every ship gets a ring of water.
// op.hr / op.hc: hidden row / column counts (no limit). op.son: sonar values per cell (-1 = none; the cell itself is water,
// the value is the number of ship cells among its 8 neighbors). op.wrap: Ringwelt, left/right and top/bottom edges meet.
// gt: given piece per cell (checked against the piece the placed ship has there).
// op.arw: Strömung, arrow direction per cell (-1 = none, 0 up, 1 right, 2 down, 3 left). The cell itself is water; the first ship cell
// in its direction is nearer than the first one in each of the other three directions.
// op.col: Farbflotten, {R,C} = counts of the second fleet (R and C themselves hold both fleets together), gc: fleet of a given piece
// (1 or 2, 0 = none), kinds carry their fleet in k.c (0 or 1). Solutions then hold 1 or 2 per ship cell.
function solveT(z,R,C,kinds,on,off,limit,budget,gt,op){op=op||{};
  const W=!!op.wrap,N=z*z,BIG=10000,hr=op.hr||[],hc=op.hc||[],st=new Int8Array(N);
  const rn=Int16Array.from(R,(v,i)=>hr[i]?BIG:v),cn=Int16Array.from(C,(v,i)=>hc[i]?BIG:v),ru=Int16Array.from(R,(v,i)=>hr[i]?BIG+z:z),cu=Int16Array.from(C,(v,i)=>hc[i]?BIG+z:z);
  const nb=(j,a,b)=>{let y=(j/z|0)+a,x=j%z+b;if(W){y=(y+z)%z;x=(x+z)%z}else if(y<0||y>=z||x<0||x>=z)return -1;return y*z+x};
  // Sonar bookkeeping: per sonar cell the ship cells counted so far (sc) and the neighbors still open (su)
  const son=op.son,sv=new Int8Array(N).fill(-1),sc=new Int8Array(N),su=new Int8Array(N),sn=son?Array.from({length:N},()=>[]):null;
  if(son)for(let s=0;s<N;s++)if(son[s]>=0){sv[s]=son[s];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const j=nb(s,a,b);if(j>=0&&!sn[j].includes(s))sn[j].push(s)}}
  const lg=new Int32Array(N);let lp=0,okS=true;
  // Arrows: the cells in each direction, nearest first, and for every cell the arrows that see it
  const arw=op.arw,ray={},at=arw?Array.from({length:N},()=>[]):null;
  if(arw)for(let s=0;s<N;s++)if(arw[s]>=0)ray[s]=DIR4.map(([a,b])=>{const l=[];for(let k=1,j;(j=nb(s,a*k,b*k))>=0;k++){l.push(j);at[j].push(s)}return l});
  function arwOK(s){const q=ray[s],d=arw[s],a=q[d];let k=0;while(k<a.length&&st[a[k]]===2)k++;if(k===a.length)return false;
    for(let e=0;e<4;e++)if(e!==d)for(let t=0;t<=k&&t<q[e].length;t++)if(st[q[e][t]]===1)return false;return true}
  // Second fleet: open counts per fleet and the fleet of every ship cell
  const fc=op.col?[0,1].map(q=>({r:Int16Array.from(R,(v,i)=>q?op.col.R[i]:v-op.col.R[i]),c:Int16Array.from(C,(v,i)=>q?op.col.C[i]:v-op.col.C[i])})):null,cm=new Int8Array(N),gc=op.gc;
  function setC(j,v){st[j]=v;if(at&&okS)for(const s of at[j])if(!arwOK(s)){okS=false;break}const y=j/z|0,x=j%z;ru[y]--;cu[x]--;if(v===1){rn[y]--;cn[x]--}
    if(sn)for(const s of sn[j]){su[s]--;if(v===1)sc[s]++;if(sc[s]>sv[s]||sc[s]+su[s]<sv[s])okS=false}lg[lp++]=j}
  function undoTo(p){while(lp>p){const j=lg[--lp],v=st[j],y=j/z|0,x=j%z;ru[y]++;cu[x]++;if(v===1){rn[y]++;cn[x]++}if(sn)for(const s of sn[j]){su[s]++;if(v===1)sc[s]--}st[j]=0}}
  for(let i=0;i<N;i++)if(off[i])setC(i,2);
  if(sn){for(let s=0;s<N;s++)if(sv[s]>=0){const seen=new Set();su[s]=0;sc[s]=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const j=nb(s,a,b);if(j>=0&&!seen.has(j)){seen.add(j);if(!st[j])su[s]++}}if(su[s]<sv[s])return{sols:[],ab:false}}}
  if(arw)for(const s in ray)if(!arwOK(+s))return{sols:[],ab:false};
  lp=0;okS=true;
  const capOK=()=>{for(let y=0;y<z;y++)if(ru[y]<rn[y]||cu[y]<cn[y])return false;return true};
  if(!capOK())return{sols:[],ab:false};
  // Orientations: cells relative to their first cell, piece type per cell (2 single, 3 middle, 4..7 ends)
  const KO=kinds.map(k=>k.o.map(o=>{const f=o[0],cs=o.map(([r,c])=>[r-f[0],c-f[1]]),key=new Set(cs.map(q=>q[0]*64+q[1]));
    const ty=cs.map(([a,b])=>{const n=(key.has((a-1)*64+b)?1:0)+(key.has(a*64+b+1)?2:0)+(key.has((a+1)*64+b)?4:0)+(key.has(a*64+b-1)?8:0);return n===0?2:n===1?6:n===2?7:n===4?4:n===8?5:3});
    const rc={},cc={};cs.forEach(([a,b])=>{rc[a]=(rc[a]||0)+1;cc[b]=(cc[b]||0)+1});
    return{cs,ty,rc:Object.entries(rc).map(([a,n])=>[+a,n]),cc:Object.entries(cc).map(([b,n])=>[+b,n])}}));
  const left=kinds.map(k=>k.n),sols=[],js=new Int32Array(16),hs=new Int32Array(N),mark=new Int32Array(N);let stamp=0,work=0,ab=false;
  function dfs(pos){if(sols.length>=limit||ab)return;
    while(pos<N&&st[pos])pos++;
    if(pos===N){for(let y=0;y<z;y++)if((!hr[y]&&rn[y])||(!hc[y]&&cn[y]))return;sols.push(Array.from(st,(v,j)=>v===1?(fc?cm[j]+1:1):0));return}
    if(++work>budget){ab=true;return}
    const r=pos/z|0,c=pos%z;
    if(!on[pos]){const p0=lp;okS=true;setC(pos,2);if(okS&&ru[r]>=rn[r]&&cu[c]>=cn[c])dfs(pos+1);undoTo(p0);if(sols.length>=limit||ab)return}
    if(!rn[r]||!cn[c])return;
    for(let k=0;k<kinds.length;k++){if(!left[k])continue;const kc=kinds[k].c,F=fc&&fc[kc];
      for(const o of KO[k]){const L=o.cs.length;
        for(let q=0;q<(W?L:1);q++){let ok=true,mn=N;const qa=o.cs[q][0],qb=o.cs[q][1];
          // Quick test of the row and column counts before looking at single cells
          for(const [a,n] of o.rc){let y=r+a-qa;if(W)y=(y+z)%z;else if(y<0||y>=z){ok=false;break}if(rn[y]<n||(F&&F.r[y]<n)){ok=false;break}}if(!ok)continue;
          for(const [b,n] of o.cc){let x=c+b-qb;if(W)x=(x+z)%z;else if(x<0||x>=z){ok=false;break}if(cn[x]<n||(F&&F.c[x]<n)){ok=false;break}}if(!ok)continue;
          for(let t=0;t<L;t++){let y=r+o.cs[t][0]-qa,x=c+o.cs[t][1]-qb;
            if(W){y=(y+z)%z;x=(x+z)%z}else if(y<0||y>=z||x<0||x>=z){ok=false;break}
            const j=y*z+x;if(st[j]||(gt&&gt[j]&&gt[j]!==o.ty[t])||(gc&&gc[j]&&gc[j]!==kc+1)){ok=false;break}js[t]=j;if(j<mn)mn=j}
          if(!ok||mn!==pos)continue;
          stamp++;for(let t=0;t<L;t++){if(mark[js[t]]===stamp){ok=false;break}mark[js[t]]=stamp}if(!ok)continue;
          let hn=0;
          for(let t=0;t<L&&ok;t++)for(let a=-1;a<=1&&ok;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const j=nb(js[t],a,b);if(j<0||mark[j]===stamp)continue;
            if(st[j]===1||on[j]){ok=false;break}mark[j]=stamp;if(!st[j])hs[hn++]=j}
          if(!ok)continue;
          const p0=lp;okS=true;
          for(let t=0;t<L;t++)setC(js[t],1);
          for(let t=0;t<hn;t++)setC(hs[t],2);
          if(okS){for(let t=0;t<L+hn&&okS;t++){const j=t<L?js[t]:hs[t-L],y=j/z|0,x=j%z;if(ru[y]<rn[y]||cu[x]<cn[x])okS=false}}
          if(okS){left[k]--;const cs=F&&Array.from(js.subarray(0,L));if(F)for(const j of cs){F.r[j/z|0]--;F.c[j%z]--;cm[j]=kc}
            dfs(pos+1);left[k]++;if(F)for(const j of cs){F.r[j/z|0]++;F.c[j%z]++}}
          undoTo(p0);
          if(sols.length>=limit||ab)return}}}}
  dfs(0);return{sols,ab}}
// Neighbor mask of a ship cell: 1 = up, 2 = right, 4 = down, 8 = left
function nMask(i,f,z){const r=i/z|0,c=i%z;return(r>0&&f(i-z)?1:0)|(c<z-1&&f(i+1)?2:0)|(r<z-1&&f(i+z)?4:0)|(c>0&&f(i-1)?8:0)}
// Directions in the order of the arrows: up, right, down, left
const DIR4=[[-1,0],[0,1],[1,0],[0,-1]];
// Strömung: direction (0..3) of the nearest ship cell seen from i along its row and column, -1 if there is none or a tie
function flowDir(i,f,z){let best=99,d=-1;DIR4.forEach(([a,b],q)=>{for(let k=1;;k++){const y=(i/z|0)+a*k,x=i%z+b*k;if(y<0||x<0||y>=z||x>=z)return;if(f(y*z+x)){if(k<best){best=k;d=q}else if(k===best)d=-1;return}}});return d}
// Farbflotten: the chosen fleet is split into two of about the same size
function splitFleet(fl){const F=[[],[]],n=[0,0];fl.slice().sort((a,b)=>b-a).forEach(L=>{const q=n[1]<n[0]?1:0;F[q].push(L);n[q]+=L});return F}
// Unbekannte Flotte: random ships of length 1 to mx that together fill the given number of cells, at most four of a length
function rndFleet(sum,mx){for(let t=0;t<200;t++){const c={},out=[];let left=sum;
    while(left){const L=1+rnd(Math.min(mx,left));if((c[L]||0)>=4){if(Object.keys(c).filter(k=>+k<=left).every(k=>c[k]>=4)&&Object.keys(c).filter(k=>+k<=left).length>=Math.min(mx,left))break;continue}c[L]=(c[L]||0)+1;out.push(L);left-=L}
    if(!left&&Math.max(...out)>=mx-1&&out.length>=3)return out.sort((a,b)=>b-a)}
  return null}
// Generator for the newer game types: o.shape "tetris" (bent ships) or "line" (straight ships), o.wrap (Ringwelt),
// o.sonar (sonar cells), o.hidden (some counts hidden), o.flow (arrow cells), o.col (two fleets), o.secret (random fleet; the solver
// tries every possible fleet, so the solution is unique even though the player does not know the ships). Given pieces are added until the solver finds only one solution.
function makeGen(z,fl0,diff,o){const deadline=Date.now()+3000;let best=null;
  const nbz=(j,a,b)=>{let y=(j/z|0)+a,x=j%z+b;if(o.wrap){y=(y+z)%z;x=(x+z)%z}else if(y<0||y>=z||x<0||x>=z)return -1;return y*z+x};
  const freeW=(S,i)=>{if(S[i])return false;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const j=nbz(i,a,b);if(j>=0&&S[j])return false}return true};
  for(let att=0;att<40&&Date.now()<deadline;att++){
    const mx=Math.max(...fl0),F2=o.col?splitFleet(fl0):null,fl=o.secret?rndFleet(fl0.reduce((a,b)=>a+b,0),mx)||fl0:F2?F2.flat():fl0,cq=k=>F2&&k>=F2[0].length?1:0;
    const shp=o.shape==="tetris"?pickShapes(fl):fl.map(L=>Array.from({length:L},(_,k)=>[0,k])),S=Array(z*z).fill(0),sid=Array(z*z).fill(-1);let ok=true;
    shp.map((p,k)=>[p,k]).sort((a,b)=>b[0].length-a[0].length).forEach(([p,k])=>{if(!ok)return;const os=pOrients(p);let pl=false;
      for(let t=0;t<300&&!pl;t++){const q=os[rnd(os.length)],h=Math.max(...q.map(v=>v[0]))+1,w=Math.max(...q.map(v=>v[1]))+1;if(h>z||w>z)continue;
        const r0=o.wrap?rnd(z):rnd(z-h+1),c0=o.wrap?rnd(z):rnd(z-w+1),cs=q.map(([a,b])=>((r0+a)%z)*z+(c0+b)%z);
        if(new Set(cs).size===cs.length&&cs.every(i=>freeW(S,i))){cs.forEach(i=>{S[i]=1+cq(k);sid[i]=k});pl=true}}
      if(!pl)ok=false});
    if(!ok)continue;
    const R=Array(z).fill(0),C=Array(z).fill(0);S.forEach((v,i)=>{if(v){R[i/z|0]++;C[i%z]++}});
    const R2=o.col?Array(z).fill(0):null,C2=o.col?Array(z).fill(0):null;if(o.col)S.forEach((v,i)=>{if(v===2){R2[i/z|0]++;C2[i%z]++}});
    WRAPX=!!o.wrap;const T=S.map((v,i)=>v?shapeT(i,j=>S[j]>0,z):0);WRAPX=false;
    const m=new Map();shp.forEach((p,i)=>{const c=cq(i),k=pKey(p)+"|"+c;if(!m.has(k))m.set(k,{o:pOrients(p),n:0,c});m.get(k).n++});
    if(o.secret){m.clear();for(let L=1;L<=mx;L++)m.set(L,{o:pOrients(Array.from({length:L},(_,k)=>[0,k])),n:99,c:0})}
    const kinds=[...m.values()].sort((a,b)=>b.o[0].length-a.o[0].length);
    // Sonar cells on water, with the number of ship cells around them
    const son=new Int8Array(z*z).fill(-1),SON=new Map();
    if(o.sonar){const wat=S.map((v,i)=>v?-1:i).filter(i=>i>=0).sort(()=>Math.random()-.5),n=Math.max(3,Math.round(z*z*.07));
      for(const i of wat.slice(0,n)){let c=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const j=nbz(i,a,b);if(j>=0&&S[j])c++}son[i]=c;SON.set(i,c)}}
    // Arrow cells on water, only where one direction is clearly the nearest
    const arw=new Int8Array(z*z).fill(-1),ARW=new Map();
    if(o.flow){const n=Math.max(4,Math.round(z*z*.08));
      for(const i of S.map((v,i)=>v?-1:i).filter(i=>i>=0).sort(()=>Math.random()-.5)){if(ARW.size>=n)break;const d=flowDir(i,j=>S[j],z);if(d>=0){arw[i]=d;ARW.set(i,d)}}}
    // Hidden counts: about a third of all rows and columns
    const hr=Array(z).fill(false),hc=Array(z).fill(false);
    if(o.hidden){const ids=[...Array(2*z).keys()].sort(()=>Math.random()-.5).slice(0,Math.round(2*z*.33));ids.forEach(k=>{if(k<z)hr[k]=true;else hc[k-z]=true})}
    const ln=shp.map(p=>p.length),have=ln.map(()=>0),giv=new Set();
    const cells=S.map((v,i)=>v?i:-1).filter(i=>i>=0).sort(()=>Math.random()-.5);
    const can=i=>S[i]&&!giv.has(i)&&ln[sid[i]]>1&&have[sid[i]]<ln[sid[i]]-1;
    const addG=i=>{giv.add(i);have[sid[i]]++};
    // Unbekannte Flotte on large fields needs many givens anyway: start with a good share of them, that saves most of the search
    const base=Math.round(Math.max(GV[diff],o.secret&&z>=10?(z>=12?.3:.15):0)*cells.length*(o.shape==="tetris"?.8:1));
    for(const i of cells){if(giv.size>=base)break;if(can(i))addG(i)}
    let uniq=false;
    for(let it=0;it<cells.length+1;it++){
      // A given end piece or single fixes all four neighbors, a middle piece only says: at least two of them belong to the ship
      const on=new Uint8Array(z*z),off=new Uint8Array(z*z),gt=new Int8Array(z*z);SON.forEach((v,i)=>{off[i]=1});ARW.forEach((v,i)=>{off[i]=1});
      const gc=o.col?new Int8Array(z*z):null;if(gc)for(const i of giv)gc[i]=S[i];
      for(const i of giv){on[i]=1;gt[i]=T[i];if(T[i]===3)continue;const dir={2:0,6:1,7:2,4:4,5:8}[T[i]];
        [[-1,0,1],[0,1,2],[1,0,4],[0,-1,8]].forEach(([a,b,bit])=>{const j=nbz(i,a,b);if(j<0)return;if(dir&bit)on[j]=1;else off[j]=1})}
      const res=solveT(z,R,C,kinds,on,off,2,o.secret?40000:150000,gt,{hr,hc,son:o.sonar?son:null,wrap:o.wrap,arw:o.flow?arw:null,col:o.col?{R:R2,C:C2}:null,gc});
      if(res.ab){if(Date.now()>deadline)break;let op=cells.filter(can);if(!op.length)op=cells.filter(i=>!giv.has(i));if(!op.length)break;
        for(let q=0;q<Math.max(1,Math.round(cells.length*.05))&&op.length;q++){const i=op.splice(rnd(op.length),1)[0];if(!giv.has(i))addG(i)}continue}
      if(!res.sols.length)break;
      if(res.sols.length===1){uniq=true;break}
      const alt=res.sols.find(s=>s.some((v,i)=>v!==S[i]))||res.sols[1];
      let opts=cells.filter(i=>can(i)&&alt[i]!==S[i]);
      if(!opts.length)opts=cells.filter(i=>can(i)&&alt.some((v,j)=>v!==S[j]&&Math.abs((j/z|0)-(i/z|0))<=1&&Math.abs(j%z-i%z)<=1));
      if(!opts.length)opts=cells.filter(can);
      if(!opts.length)opts=cells.filter(i=>!giv.has(i)&&!alt[i]);
      if(!opts.length)opts=cells.filter(i=>!giv.has(i));
      if(!opts.length)break;
      addG(opts[rnd(opts.length)])}
    const pz={S,T,R,C,giv,uniq,shp:o.shape==="tetris"?shp:null,rf:new Set(),son:SON,hr,hc,wrap:!!o.wrap,arw:ARW,r2:R2,c2:C2,fl,mx};
    if(uniq)return pz;if(!best)best=pz}
  return best}
// ==== END ENGINE ====

// The line below "Weiterspielen" shows as much as fits: difficulty and size go first, type and time stay
return{makePuzzle}},
hanjie:()=>{// Built from Microsoft Fluent Emoji (MIT, see bilder/LIZENZ.txt). NAMES: motif names, in the order of the pictures in bilder/.
// BANK: per board (5..20 squares, h3..h6 honeycomb) "motif,palette,x,y,level Bunt,Zwei Farben,one colour,cells"; every entry was solved without guessing
const NAMES="Tigerkopf|Panda|Fuchs|Bär|Hamster|Mäuschen|Hase|Kätzchen|Hündchen|Katze|Hund|Kuhkopf|Wolf|Schweinchen|Äffchen|Frosch|Eule|Ente|Pinguin|Gans|Hahn|Schwan|Kleines Küken|Vogel|Küken im Ei|Adler|Pfau|Papagei|Flamingo|Wal|Schildkröte|Wal mit Fontäne|Fisch|Delfin|Tropenfisch|Krebs|Oktopus|Hummer|Schmetterling|Schnecke|Marienkäfer|Einhorn|Biene|Pferdekopf|Giraffe|Zebra|Faultier|Elefant|Känguru|Hirsch|Igel|Streifenhörnchen|Drachenkopf|T-Rex|Langhals-Dino|Tanne|Weihnachtsbaum|Dromedar|Kaktus|Palme|Laubbaum|Rose|Tulpe|Sonnenblume|Kirschblüte|Blüte|Hibiskus|Glücksklee|Ahornblatt|Fliegenpilz|Lachende Sonne|Topfpflanze|Sonne|Leuchtender Stern|Mond|Stern|Schneeflocke|Regenbogen|Schneemann|Feuer|Wolke|Regenschirm|Saturn|Vulkan|Erde|Birne|Apfel|Weintrauben|Kirschen|Erdbeere|Melone|Banane|Ananas|Zitrone|Kiwi|Pfirsich|Avocado|Aubergine|Karotte|Chilischote|Hamburger|Brokkoli|Pizza|Geburtstagskuchen|Cupcake|Keks|Erdbeertorte|Donut|Croissant|Eisbecher|Eistüte|Sushi|Brezel|Popcorn|Cocktail|Kaffee|Tee|Bonbon|Honigtopf|Weinglas|Segelboot|Pfannkuchen|Lutscher|Flugzeug|Rakete|Schiff|Taxi|Auto|Hubschrauber|Traktor|Feuerwehrauto|Motorroller|Bus|Fahrrad|Haus|Dampflok|Lieferwagen|Kirche|Polizeiauto|Schloss|Japanische Burg|Haus mit Garten|Zirkuszelt|Verschneiter Berg|Zelt|Pokal|Riesenrad|Tempel|Diamant|Geschenk|Krone|Gitarre|Glocke|Schlüssel|Trompete|Luftballon|Teddybär|Sanduhr|Geige|Saxofon|Teleskop|Trommel|Glühbirne|Aufgeschlagenes Buch|Wecker|Kamera|Farbpalette|Lupe|Bücher|Zylinderhut|Bleistift|Pinsel|Socken|Schere|Hammer|Handtasche|Pumps|Wanderstiefel|Gespenst|Schal|Rucksack|Kürbis|Anker|Kompass|Fußball|Pixelmonster|Roboter|Jo-Jo|Weihnachtsmann|Astronaut|Kerze|Basketball|Drachen|Löwe|Joystick|Herz|Angel|Klavier|Matroschka|Maiskolben|Hotdog|Krankenwagen|Funkeln|Ameise|Akkordeon|Football|Dachs|Amphore|Fledermaus|Küken|Banjo|Bierkrug|Baseball|Tischglocke|Biber|Bett|Schwarze Katze|Käfer|Paprika|Heidelbeeren|Schirmmütze|Bison|Blumenstrauß|Rabe|Kugelfisch|Bubble Tea|Wildschwein|Sekt|Zeltplatz|Bowling|Brot|Karpfenfahnen|Eimer|Burrito|Kastanie|Kanu|Karussellpferd|Filmklappe|Käse|Cocktailglas|Huhn|Schokolade|Sofa mit Lampe|Sektgläser|Clown|Grashüpfer|Kokosnuss|Komet|Gurke|Kuh|Wachsmalstift|Dodo|Kristallkugel|Krokodil|Drache|Einsame Insel|Limonade|Schaf|Esel|Taube|Fähre|Kleid|Teigtasche|Ufo|Herbstlaub|Füllhalter|Feuerwerk|Flöte|Fondue|Springbrunnen|Gemälde|Ziege|Pommes|Brille|Salat|Handschuhe|Gorilla|Flammendes Herz|Doktorhut|Kopfhörer|Pferd|Herz mit Schleife|Zweig|Schlittschuh|Nilpferd|Hütte|Tretroller|Hyazinthe|Japanische Puppen|Leopard|Qualle|Kimono|Lama|Leiter|Lippenstift|Lotusblüte|Eidechse|Vorhängeschloss|Djembe|Koffer|Maracas|Liebesbrief|Magnet|Spiegel|Mammut|Mikroskop|Mondkuchen|Campingbus|Geldsack|Motorrad|Elch|Affe|Fuji|Motorboot|Stadt bei Nacht|Nationalpark|Maus|Orang-Utan|Alter Schlüssel|Vogelnest|Auster|Otter|Zwiebel|Kreuzfahrtschiff|Fallschirm|Ochse|Theatermasken|Erbsenschote|Konfetti|Pick-up|Phönix|Erdnüsse|Bambus|Kuchen|Piñata|Eisbär|Tischtennisschläger|Schwein|Briefkasten|Pudel|Rutsche|Prinz|Eintopf|Billardkugel|Kaninchen|Prinzessin|Hähnchenkeule|Radio|Waschbär|Puzzleteil|Nashorn|Widder|Rennauto|Schleife|Ring|Papierlaterne|Rettungsring|Rollschuh|Reisbällchen|Rosette|Sandwich|Achterbahn|Robbe|Kleeblatt|Turnschuh|Hai|Schutzschild|Keimling|Sternschnuppe|Skateboard|Wassereis|Stinktier|Cooler Smiley|Garnele|Schlange|Schnellboot|Schlitten|Muschel|Medaille|Spaghetti|Tintenfisch|Nudelsuppe|Geländewagen|Mikrofon|Regenwetter|Freiheitsstatue|Sonnenbrille|Abend in der Stadt|Sonne und Wolken|Schwebebahn|Bambus mit Wünschen|Teekanne|Sonnenaufgang|Fernseher|Tiger|Taco|Tomate|Zug|Truthahn|Kamel|Turm in Tokio|Waffel|Welle|Straßenbahn|Hochzeitskapelle|Rad|Volleyball|Wind|Flügel|Armbanduhr|Schraubenschlüssel|Wollknäuel|Windspiel|Hochbahn|Posthorn|Landkarte|Hindutempel|Moschee|Schnellzug|Torii|Schule|Abakus|Hotel|Skyline|Synagoge|Filmkamera|Säge|Fabrik|T-Shirt|Badewanne|Filmprojektor|Einkaufswagen|Einkaufstüten|Garnrolle|Korb|Bagel".split("|"),BANK={"5":"0,689,0,0,1,1251,111511,66666668CD2C0|2,689,0,0,3,123151,122222311522612711,33065162BC2C0|4,05,0,0,0,12,111,B1C6716166160|5,85,0,-0.25,0,13,122311,617BC16065050|6,8,0,0,0,,111,1106516166160|8,078,0,0,1,113152,311522633,C7C676B6IG380|11,89,0,0,0,12,111311,B1AB526065160|12,98,0,0,0,11,133333,11065667BC0A0|13,58,0,0,0,12,111,B6C6766676160|14,7,0,-0.25,0,,111,1616666565000|15,209,0,0,2,113151,122311511612,111GG667CC2C0|16,789,-0.25,0,1,113152,123311523623722,663BF771CA1A0|17,892,0,0,3,133353,122333511722,300F016C67170|18,896,0,0,3,123252,122322522,2C085B6C67380|19,7,-0.5,0,0,,133,1005066065050|20,721,0,0,1,113153,333533733,I035C67A650F0|21,8,0,0,0,,123,6015016666160|22,0,0,0,0,,122,0506566565050|23,10,0,0,0,11,111322,15160656662A0|24,80,0,0,0,12,122211,2C2CC77666160|25,78,0,0.5,0,13,133333,00016B6060020|26,23,0,0,0,12,130311,161766B67B000|27,50,0,0,0,13,133333,701607A175160|29,38,0,0,0,13,123332,00061657C62B0|30,2,0,0.25,0,,111,0006566666000|32,3,0,0,0,,122,0506666666050|33,3,-0.25,0,0,,122,1616506065000|34,304,0,-0.25,2,113351,133333533630722,17367IBA65070|36,1,0,0,0,,111,1606516166160|38,96,0,0,0,13,132,506BB667BC725|39,70,0,0,0,11,122,A0266B67B6C6A|40,19,0,0,0,11,112233322,0A075BBABA160|41,835,0,0,1,113351,122322533622,050BA17G6D0CF|42,980,0,0,1,133151,121311533633722,0C0HA865G5000|43,79,0,0,0,11,122211,0506A67B6C0CA|47,98,0,-0.25,0,11,113321,7617666661000|50,70,0,-0.5,0,11,122222311,06066C67CC000|51,078,0,0,1,113153,322533633,10D6266AG736A|52,25,0,0,0,13,123322,1011566A6706A|53,2,0,0,0,,133,6005066565050|55,27,-0.25,0,0,11,133333,05060151652A0|56,2,-0.5,0,0,,133,0005015160150|60,2,0,0,0,,122,1516566165050|59,27,0,0,0,13,122322,666650A0200A0|63,072,-0.25,0,1,113153,322530622723,151C57B0603I0|61,12,-0.75,0,0,11,111311,65160650002A0|62,52,-0.5,0,0,11,111311,6616565050CA0|66,52,0,0,0,13,133,1516566567170|64,5,0,0,0,,122,0516666565160|65,820,-0.25,0,3,133353,133333533722,051851G0652C0|69,180,0,0,1,113351,133322522722,2716C6B5800F0|67,2,-0.25,0,0,,122,1616566065000|68,1,0,0,0,,122,0501066565000|70,06,0,0,0,12,111,2C267667672C0|72,60,0,0,0,12,211,161CB7C6CB160|73,0,0,0,0,,122,0506516065000|75,0,0,0,0,,122,0506566565160|77,014,0,0,3,133353,333533,02AB616H6FBF0|78,839,-0.25,0,3,133353,130322522733,35065HB175160|80,8,0,0.25,0,,133,0001566666160|79,60,-0.25,0,0,13,133221333,050657B1C52A0|83,968,0,0,1,113153,122311532622711,0F0I02C065665|82,068,0,0,3,133353,530611,015HG2B1BA600|85,02,0,0,0,13,133333,C506516566060|87,924,0,0,3,133153,122332522713,002C11I516015|90,12,0,0,0,13,122,10260B62662C0|89,12,-0.5,0,0,13,122322,002CA66165150|91,08,0,0,0,13,133,0A02A16565650|93,02,0,0,0,11,111,C606616566060|92,02,-0.25,0,0,13,122333,200B016065060|94,27,0,0,0,12,133,1616666B671C0|96,027,0,0,1,113351,133322533722,0B2678G16A2C0|95,62,0,0,0,12,111,2C16666666160|97,42,0,0,0,13,133333,C015066166165|99,12,0,0,0,13,133,0202C06015650|98,62,0,0,0,13,133,02A6C16165600|100,027,0,-0.25,3,123252,111311511611711,162BCG6I68000|102,01,0,0,0,13,122311,0156667576015|101,2,0,0,0,,122,1616566565100|103,68,0,0,0,11,111211,002CCCCB66665|104,538,0,0,1,113153,121323522622722,05065668IFCC0|109,38,0,0,0,11,322,050CA7CB66160|107,70,0,0,0,12,111,16176617672C0|108,06,0,0,0,13,133333,1616765150200|110,806,-0.25,0,3,133353,122333533722,05065660C03F0|115,879,0,0,2,113251,311633,3F2CB7C665160|111,186,0,-0.25,1,1153,122533611,3IFCC661652C0|113,018,-0.5,0,2,113351,333522622722,15165DH2IADH0|119,58,-0.5,0,0,13,133322,2A26A66000000|114,68,-0.75,0,0,11,113311,6527065060200|122,052,0,0,0,,633,2A3G57F0A5005|118,670,0,0,1,113251,112333512711,001I6667CA160|125,81,0,0,0,11,111,0101666666CCA|120,301,0,0,1,133351,333522622711,000202A0IF665|121,680,0,0,3,123252,111511611,1G166G6H87CCA|124,81,0,0,0,,333,01A16160B0CA0|132,038,0,-0.25,1,113151,111311512611,HIHCC66666000|127,139,0,0.25,1,113153,111311533733,0001B17666330|126,093,0,-0.5,1,113151,122311522711,0806G667BC000|135,910,0,0,3,113152,121311522711,3F06017A6CB65|130,139,0,0,2,123152,122311522,102B6C6666I3F|129,239,0,-0.25,1,113151,111333522711,0702A66G6I000|138,983,0,-0.25,1,113153,133322533622711,050IF7C676000|131,1,0,-0.5,0,,111,1006511666000|136,063,0,-0.25,2,123252,111311511711,06866G67CC000|134,021,0,0,2,113253,123311530,0F065G7G6BCBA|144,209,0,0,2,113352,122332522711,0200A161G6865|139,819,0,0,1,113151,111311512622711,0A0I0CHB66665|137,073,0,0,1,113251,311533622711,000BA162778D5|147,9,0,0,0,,111,0516616065665|142,819,0,0,2,113151,133311521622711,0001077787BGA|140,18,0,0,0,11,122,160CA16166C7A|143,728,0,0,3,123251,111311511,0F08566666CCA|148,834,0,-0.25,1,113151,121722,263G737010000|145,07,0,0,0,12,111233311,16065050CACC0|155,1,-0.5,0,0,,133,1516516050000|152,0,0,0,0,,111,0506516166665|149,01,0,0,0,11,111,2C1766B6766B5|156,68,0,0,0,11,122311,1607516176270|151,183,0,0,0,,322,0050F2F1C0600|161,8,0,0,0,,122,0506516065160|159,0,0,0,0,,133,0151065060150|164,801,0,0,3,113152,133311522633722,C2AGFG606F160|162,0,-0.75,0,0,,133,1516065050100|157,30,-0.5,0,0,13,322,661C0151C5CB0|167,39,0,0,0,,122,151656606A00A|165,98,0,0.25,0,11,121211,002CC66666C7A|168,231,0,0,1,113351,122511611,6516H68B6H0CA|176,1,0,0,0,,133,6015065065165|179,1,0,0,0,,133,1605516566600|169,91,0,0,0,11,112,16065161CB665|177,07,0,-0.5,0,11,121222311,C5160667CC000|182,3,0,0,0,,133,0501005111160|172,043,-0.25,0,2,123151,111323522722,1506F1828A2A0|180,1,-0.25,0,0,,122,1516566165660|185,3,0,0,0,,111,0006566565000|175,07,0,0,0,12,111322,0006566666CCA|188,801,0,0,3,133253,130533621,3I178CCA66160|186,891,0,0,2,113351,322533622,051CBHCG66160|189,890,-0.25,0,1,113151,333533621711,2A2IA3G1657B0|194,931,0,0,2,133151,130311530623722,0F030271C6160|184,84,0,0,0,13,113,271B66666B260|192,012,0,0,1,1133,621,D02G0I5010000|187,4,-0.25,0,0,,122,0000066165160|199,02,-0.25,0,0,13,122233333,06065B62CAC00|190,08,0,0,0,11,333,05010160C02A0|198,158,-0.25,0,3,133353,133320533622722,250D02H1I5160|193,708,0,0,3,1252,122511,666CB7H6DB160|205,78,0,0,0,13,133,0756C666B5650|197,89,0,0,0,11,121,CCBCB77666665|204,580,0,0,2,113151,133333511633,1I78GC65B6250|206,98,0,0,0,12,122322,00067B6566000|201,189,0,-0.25,2,113151,113311523622711,0656BCB7HH000|207,6,-0.5,0,0,,133,1506065060100|203,3,0,0,0,,133,0015016006015|209,0,0,0,0,,133,1516566565050|214,79,0,0,0,13,133,65166165B6CC0|217,20,0,0,0,13,122322,0506577565160|215,94,0,0.5,0,11,111311,001006CB66665|220,34,0,0.25,0,11,322,00015165C60A0|211,083,0,0,2,1352,122533,CA2BA66G68B70|223,43,0,0,0,13,133333,601507A066150|213,07,0,0,0,11,111,0506566666CCA|221,7,0,-0.25,0,,133,1516666566000|226,75,0,0,0,11,111,02066B6766005|224,80,0,0,0,13,333,0A0CA6CB65050|229,83,0,0,0,11,111311,06015267B6C65|219,49,0,0,0,13,122,166666756B060|232,38,0,-0.25,0,12,111,66666BB7B5160|222,502,0,0,0,1353,533,060C57D18F00F|230,860,0,0,2,123252,523633,2C17C67G6I180|235,36,0,-0.5,0,11,311,00000CCB66000|225,03,-0.5,0,0,13,122322,002CA66160150|233,089,0,0,1,113353,133323533733,151G567F7D0CF|228,20,0,0,0,11,133311,010A62C6CB665|240,801,0,0,3,123351,111333511,0I065B6766165|243,8,0,0,0,,133,0606511000000|234,70,0,0,0,11,111322,05065666662C0|241,718,0,0,1,113351,333533622,151656HAHC0C0|246,79,0,0,0,12,233,1B1CBCC6C6160|237,439,0,0,2,113252,122311522633,0C3A0HCD66G65|244,851,0,0,3,1252,112,G6G66666CB160|249,89,0,0,0,13,133,201CB1C566005|239,0,0,0,0,,122,0006515000050|247,81,0,0,0,13,133,00015162B0700|242,403,0,0,2,113152,121322522722,0000A00365G6A|256,81,-0.5,0,0,11,111322,00160CA160650|245,20,0,0.25,0,13,133333,00005BBA65000|252,98,0,0,0,13,133,16166766652C0|258,8,0,-0.25,0,,111,0015616050000|248,2,0,0,0,,133,0150606665650|255,263,0,0,2,123153,122311622722,1607505010HCF|251,9,0,0,0,,133,1005016565060|261,3,0,0,0,,111,1006016065665|259,82,0,0,0,13,133312,06666B62B6010|262,08,0,0,0,13,133,1617B7C170100|260,83,0,0,0,12,111,06517167CCBB5|268,109,0,0,1,113153,111311522733,002C0661603F0|263,809,0,-0.25,3,1333,622,061653I5C02A0|270,206,0,0,1,113151,511611,CCDCDHB666G6F|269,83,0,0,0,11,121311,2C00066565050|273,39,0,-0.5,0,11,122311,0017761500000|272,10,0,0,0,12,130,1B1CB7C666160|276,9,0,0,0,,133,1016016566105|271,0,0,0,0,,133,1015016566115|275,4,-0.25,0,0,,122,1516566065150|274,821,0,0,2,123252,311533611,2C3CH8C666160|278,9,0,0,0,,122,0516616015000|277,10,0,0,0,11,122322,0A26766565050|281,10,0,-0.25,0,13,130322,16776CCA65050|285,07,0,0,0,11,121211,05065667CCCCA|284,9,0,0.25,0,,133,0006566666050|294,590,-0.5,0,2,113351,332522611733,10060153I0CC0|297,08,-0.25,0,0,12,111311,2A06566165660|299,3,-0.75,0,0,,133,1516066165650|295,52,0,0,0,12,122,2726766767270|298,6,-0.25,0,0,,111,6616516060150|301,81,0,0.5,0,11,113,001667C6C6665|308,07,0,0,0,13,133333,050606B176160|303,08,-0.25,0,0,12,311,151C57B1C5150|307,843,0,0.25,1,113351,122222322522622733,0006ICCB66220|306,07,0,0,0,12,111,16166667672C0|312,948,0,0.25,1,113151,111322511711,0003F1716766A|309,91,0,0.25,0,11,122333,000502C176505|313,38,0,-0.25,0,12,122222311,02065CCB66000|314,93,0,0,0,11,111,CCB7C67B66665|321,70,0,0,0,13,130330,00151766C6160|319,703,0,0,1,113351,212333522611733,2C0IG2C176010|317,69,0,0,0,12,111,160756B676B6A|324,012,0,0,1,113151,522621722,2I1DG00010000|322,0,0,0,0,,133,0506566165150|327,2,0,0,0,,133,0151616165600|320,078,0,0,2,113152,323533633,2C0GIDGB6CBA0|323,83,0,0,0,11,111311,00516666662C5|333,096,0,0,3,1252,111511,16166668682C0|326,30,0,0,0,13,111,6516017A22020|329,1,0,0.25,0,,111,0006066666000|334,150,0,0,1,133353,322533633733,303F0165CB220|332,209,0,0,1,113353,133333522722,0F0G0181652C0|337,58,0,-0.5,0,11,111311,166661657B000|335,89,0,0,0,12,122,C7C6766666160|342,68,0,0,0,13,111322,16065B6ACA0A0|338,18,-0.5,0,0,12,111311,661C566165100|345,04,0,0,0,12,133311,050651606ACCA|343,98,0,0,0,12,111,161767C676160|341,03,0,0,0,11,122333,0506015065CC0|348,98,0,-0.25,0,12,112311,665656B6650A0|346,68,0,0,0,11,111,C02A006516065|344,89,0,0,0,11,113322,0A16B66566160|347,93,0,0,0,11,122,0016667B66665|352,19,0,-0.5,0,12,322,00006C6A00000|350,9,0,-0.5,0,,123,1516666561000|355,136,-0.5,0,2,113153,121321511622722,2A160II1602A0|354,83,-0.25,0,0,,330,2A06051105150|358,89,0,0,0,11,322,05065666CB2C0|357,19,0,0,0,11,111,B5160667CC615|362,98,0,-0.5,0,13,133311,60161766B5000|360,826,0,0,1,113151,333522622711,05166D8CDD0F0|368,970,0,0,1,113151,112511633,67B7C8HBIB665|366,83,0,0,0,12,122222333,262B5C62B5250|370,58,-0.5,0,0,13,133233322,15165CC0C0000|374,2,0,0,0,,123,0166155606165|372,09,0,0,0,12,122,162BC77666160|377,89,0,0,0,11,133,60265C65B72B5|376,0,0,0.25,0,,133,0006666550000|375,36,0,0.25,0,11,122321,00010CCB66000|379,801,0,0,1,113151,533621722,060208I7DC160|378,013,0,0,3,123151,121312512711,G1AGA16065160|382,389,0,-0.25,2,113151,111311522711,06066667HH000|383,8,-0.5,0,0,,111,1506065160150|385,28,-0.5,0,0,13,133311,50200C5170660|386,9,0,-0.5,0,,111,0016661500000|388,80,0,0,0,12,133,2A2C566666660|389,389,0,0,2,113151,311512622,IIF106667CCCA|387,319,0,0,1,113151,111,CCDG766G6G665|392,210,0,0,1,113151,121511611,CCCIHD8B66665|391,1,0,0,0,,133,0516566565150|395,02,0,0.5,0,11,111311,00025B6C66665|393,93,0,0,0,11,111311,001C67C666000|397,93,-0.5,0,0,11,112311,2A1C566260660|396,12,0,0,0,11,111311,220CA66666160|403,813,-0.5,0,2,123253,132322521633722,651I58G2CA650|402,38,0,0,0,11,133323,1517A60151665|401,06,0,0.5,0,11,133322,00010667B70A0|404,781,0,0,2,123252,311533622722,003AFCIHB6B65|409,43,0,0,0,12,122,1B265B6C651B0|407,83,0,0,0,11,122222311,CA2B0B5266B50|412,38,-0.75,0,0,13,333,15160200A0200|411,3,0,0,0,,111,0006516065000|415,382,0,0,1,113151,113533633,BBBGG6I666C7A|413,834,0,-0.25,2,113251,112311511711,0BB667IG56000|418,839,0,-0.25,3,123353,311513622,0B5CBG687CIIF|417,90,0,0,0,12,111,A0BCB66666665|416,67,0,0,0,12,122311,0001016065BBA|420,078,0,0,2,113251,133311511622722,000BABGB66GBF|424,098,0,0,1,123152,111311511633,2C065GBI68BBA|423,384,0,0,1,113151,111511621,CCDHC68B6G66A|427,891,0,0,3,123252,111322533611711,00300F67C6CB5|429,8,0,0,0,,111,0000066666160|428,20,0,-0.5,0,11,113311,666CB16065000|432,30,0,0,0,11,122322,0016067B6C67A|434,60,0,0,0,11,111222311,000A5CCA65160|435,086,0,0,1,113353,133323533,151G567A7C0I0","10":"0,689,0,0,1,113251,111311511,15615166651666516665686G6G6668G7CB8ICCCI17CB500C00|2,689,0,0,1,1151,111322511711,0I0I00606016665166651666516665666662CCCA2CCCA02CA0|1,893,0,0,2,123252,122511,2CCCAC666CB6667BI6I76H6D66I6I666666B66672666A02CA0|3,70,0,0,0,12,122,156157666B16665166656666666C6667CB666CB616C6501650|4,059,0,0,2,1253,130533,1501ACB07CCB67C7B67B0666516665166651666516I6506660|5,859,0,-0.5,1,1151,122322512722,160657B07BCC6CCCB67C2666A06660086G0066600165000000|6,85,0,0,0,,322,01050070B0020A001650066601666516665166651666506650|7,0659,0,0,1,115191D1,111311511711911B11D11F11,100052501A2666A1666516665196L5B666716I65B6I6716665|8,0781,0,0,1,11315191B2D1,133312511633922B11D12E33,2C6CACB67CC666CC666CB666718CG51III51ICI518OG500O00|9,068,0,0,3,1353,130333733,000150500116001672B166C65366650GI6501FB501AB501CB0|10,068,0,0,3,1353,133333533733,00015170516700166666066650666506IG516AB610AA100AA1|11,895,0,0,1,1152,322,00050BB7C72C6CA0CB600CBB00B66006660166650666000I00|12,98,0,0,0,12,133333,100051B0751B6751666516665666667C6CB2C6CA02CA000C00|13,58,0,0,0,11,112,2B67AC666CC666C7666B666666666617CB516C650666001650|14,75,0,0.5,0,,122321,000000165006660166656666666C6666C6616C650666001650|15,209,0,0,1,1151,121211522611,160651H6D51I6I5166656666667CB66CCC6CCCCC2CCCA0CCC0|16,7809,-0.5,0,2,12325393B2D3,330712B22E12,666609G6J0ON8N58G6I0666657CCC57CCC01CCB00CC500IIF0|17,8972,0,0,1,11315173,330533630730E30,0O0001OK006O0000O0001600C3G66CIG66CIH67C3GCCA06670|18,896,0,0,1,1152,111322520711,02CA00B6700B6700BI702B67AC666CC666C2666A0B6700HCD0|19,706,0,0,3,1353,133333533733,015003G500020000B0000B005066650B6650B6600065000000|20,7201,0,0,1,1132527393B3D3,133322530733D22E33F33,4K0004J0CAJI0CCNI0CC166CC1666516660066600160003I00|21,896,0,0,1,1152,311530711,1500066000H60003700027CB6166661666716667166650B670|22,06,0,0,0,12,111312,00600016500175006660166656666606660016500060002CA0|23,10,0,0,0,11,111321,0660016500B66001660016600166661666616666020000CC00|24,80,0,0,0,12,111222311,02CA00CCC00CCC0CCCCC2C6CA1666516665166650666001650|25,780,0,0,3,1353,133333733,0000000666016652B665H666001600016500F0C0000C000000|26,230,0,0,3,133353,133321523723,016500666016B6566D6668DG668DG667CB660CC60030000I00|27,5036,0,0,2,12315291D2,130333533930B33D33F11,06000BC500E650017A0067C0067C0068C0018H65068G50OA00|28,5,-0.5,0,0,,130,15000050001160056660666601666500500066000050000500|29,38,0,0,0,13,133333,0001000010000651660666656CC656CCB662CB662CB6507C60|30,20,0,0.5,0,12,122,0000000000016500666016665B6665B66672B67C2C02A00000|31,38,0,0,0,13,133333,0CA000CA10000651660666656CCB56CCB662CB662CC651CCB5|32,3,0,0,0,,122,00650006500665116666666666666516666166660660100000|33,38,-0.5,0,0,,123333,06665166606666001765007651516015660066501500010000|34,304,0,-0.5,1,113152,132322522711,016C03666A3G66AIG767IGC67IG7673G66A3666A016C000000|35,1,0,0,0,,112,06060060601501506660666661666566666066601165500000|36,159,0,0,2,12,120311520711,0165006660066603666F3666F16665166657B67B1666506060|37,1,0,0,0,,123,60006650166561615615066600666006660016600165001650|38,96,0,0,0,13,,600067501B7B67B7C6CB7B67B16665276BA7C6CB6C0C615015|39,706,0,0,2,1252,133533,IF000I0660CB665CB666CB666CB666CB666CB665CC6672CC7C|40,19,0,0,0,12,122322,0000000C0022CAA06C602BC7A26C6A166651C6C52666A01650|41,8345,0,0,2,125292D2,533611722933A33D33E22F33,000000C7A00C7C00B6CF066CJ166DJ667DJ107DJ017DJ017DJ|42,908,0,0,2,123353,123322533611721,003F000IF003IF01D8B06C7B56C7B56C7B50C7B0016B000000|43,79,0,0,0,12,122223322,00500026A00B6C00767A166CC166CC666CC007CC017C7017C7|44,06,0,0,0,13,,1000060000100001A000176600C765067B001A6A0106A0505A|45,89,0,0,0,13,133330,1A00017000A6A02065020666606666016660252B02521005A5|47,98,0,-0.5,0,13,123,17B6067C6567C6666B66666667666651616616060660600000|46,0789,0,0,2,11315191B1D1,123333533730923B23D33,5F6360G6H50C6C58G6C5OO6C5NJ6C6166I5166650666001650|50,706,0,0,2,1252,122521722,00000001600166506666176662C6667C666CCCCA0CIIA00000|49,0786,0,0,3,13335393B3D3,133333533733930B30F33,0C000250006500066015366653666506IG501K4601041022A2|51,078,0,0,3,133352,130322533711,0102C1602C8602CIG65C0G6B21667C1667C0I66C0366C0666C|52,2508,0,0,3,12335392B2D3,121322523712912B22D23F22,030003I03FF16G5616656666C6666C4L66C1666C00G6C03G7A|53,2,0,0,0,,133,66000665006650006501166011666606665016600055001650|57,06,0,0,0,11,133311,0100066060661650666606666066660166601C2601C2101221|55,27,-0.5,0,0,,122321,0150001500066000660016650166506666066660166600CC00|56,2071,0,0,3,13335292D3,132322522722911B11D22F22,00A0000A000050001B000160006950066501LB601666003I00|60,27,0,0,0,,122322,016000165016660166601666066665666651666002A0002A00|58,2,0,0,0,,113,00600016500165661656616666166066650166500165001650|59,276,0,0,2,133153,122323522722,16065666651666018I6515DG500C0000C0000C0000C0000C00|63,072,-0.5,0,3,133351,130333533622722,005000665067C601CCB06CCB517C601666001G003FIF00IIF0|61,12,-0.5,0,0,12,121333,066001660016600166001660006600020000200002CA002C00|62,52,0,0,0,13,130320,1551016660166601666016660066500160000A002AAC00CCA0|66,520,0,0,2,1252,122333522732,0160001600166606866566G651666A1666C1666A0667A000CA|64,58,0,0,0,,122333,0060001650166656666667CB666C6606660166651666506060|65,820,-0.5,0,3,133353,133333522723,01500016006666068I6518I6016G501666006B502ACA00CCA0|69,180,0,0,1,113251,111321512722,026502B6CA2667A66B7C67C6C666666666503I0003IF003IF0|67,2,-0.5,0,0,,133,06150166606666516660166606666516660066500050000100|68,1,0,0,0,,111,00000016500165001650666661666516665066600000000000|71,02,0,0,0,13,330,00000002200C2C02A0000C2A000C0006650166600665006650|70,069,0,0,3,1253,132312522722,00C000B6702G66AB86G7B6667B6667B6I672666A0B67000C00|72,06,0,0,0,12,122322,00C000C6C02666AB6667B6667B6667B66672666A0C6C000C00|73,0,0,0,0,,133,05610056100666016665166600665056651066600000000600|75,0,0,0,0,,111,00600006000165066666666661666506660066601666506060|77,0412,0,0,3,1333527293B3D3,532723933D22F22,0003I003G603G660I66O0G6OC369CC36MCAG6MA0G9CA0G9C00|76,3,0,0,0,,133,00000006001501515615010500105015615150150060000000|78,839,-0.5,0,3,1353,133332533732,0I0000I6000665016650G66601CCB0667B5667B51666006650|80,8,0,-0.5,0,,122,00000001600166516666666666666666666166650000000000|79,06,-0.5,0,0,13,133311,00A0002C002CCA02B7C0C66C0C6670B6670B6670266500B700|81,47,0,0,0,,111311,00600066601666566666666660000000000000000000002A00|83,968,0,0,2,123251,111311522622711,0060003IF00III002C000CCA007CA017660176656766566665|82,608,0,0,2,133352,330533,0000C0067C0I68A0G6HA366CF167D516CG52HD60CCG50C0000|86,12,0,0,0,,121,2C0002CA001666566666666666666666666666661666506660|84,32,0,0,0,12,130233,01CA017CCA1B7CA6CCCC7CC666CCB666C6616C651666501650|85,02,0,0,0,,133333,2A0002B6000165001660016650166606666016660166500660|88,12,0,0,0,13,122333,002C000ACA00A2A0A20A0A0001506566066666666606616065|87,924,0,0,2,113351,122711,00200002002CC00CCDG601II6068G606666006650016500015|90,128,0,0,3,133353,330533733,0A0002G000D6500D6600B6650D6660D66652G66H0DGIA02CC0|89,129,0,0,2,1252,111313511732,0000002CA02CCCA166651G6851666518665066600165000600|91,08,0,0,0,13,123332,0020000CA000CA000CC0166651666606665166656661016500|93,02,0,0,0,13,133,2C000CC6600166506665066660666601666016660066500060|92,026,-0.5,0,3,123253,533733,220002C0002CF000G650166501G6800666006G800186001G50|94,27,0,0,0,12,111,0665016660666656666766667666671666C1666C066CA02CC0|96,027,0,0,2,123352,133333533722,002C002B6526667B6667B8I6AB8I7AB8G7A166700B7C002CA0|95,62,0,0,0,12,121,2C0CA0CCC01666566666666666666666666166650666001650|97,423,0,0,1,1253,111332522733,2A000CC000CC00066000665006666F1666G166660666601665|99,12,0,0,0,13,133333,000A000CCA02CCA00CCA006650066000660016501665066500|98,62,0,0,0,13,133332,000CC000CC066CC0667C166601666016660166606650050000|100,0672,0,0.5,1,1131527291B1D1,311522622711933A11B21D11E11,00000066601666516665OOOOOMCCCEI666IIIIII2CCCA2CCCA|102,01,0,0,0,12,112311,00066006660666616676666CB6667606C660167B0016600016|101,2,0,0,0,,133,00650166606666566665666650666606665065601600005000|106,681,0,0,2,1152,733,00G0003ICA0CCC72C667B666C667CC7CB67C66676660060000|103,860,0,0,1,1151,111511,0F0300F03016665666666666666666CCCCC66666CCCCCCCCCC|104,538,0,0,2,133252,111311522622711,0060001650066601666066665666653IIIFCCCCA2CCCA2CCC0|109,8375,0,0,2,1231517193B3D2,311533633723933B22D11E33F33,0000F00O300168F3666KI666KI666OIG69OCCCCA2CCC002CA0|105,07,0,0,0,11,113,01650166B51C66566666667BB7676666666176C51666501650|107,70,0,0,0,13,130311,01650166606666567C656706566065B6665C666A2C6C002CA0|112,06,0,-0.5,0,,133323,06660156156060650601506017060B666661B0650165000000|108,06,0,0,0,12,111322,066501666A6666C6666C6660C6660066000160002CA000CA00|110,860,-0.5,0,1,113153,133322732,00500066000665016650166606666018IF00CCF00CC000CC00|115,879,0,0,2,1252,133312622721,03I001HCF03CCB52CCC17CCB66CCB566B65666601666006600|111,168,0,-0.5,2,123353,322533633712,0CCCA0CCCC0CCCC0IIIF1668F66660666653III03III000000|113,108,0,0,2,123252,122322522622711,00C0002CA00CCC01CCC5186G5186G5186G5086G0086G0086G0|119,85,0,0,0,13,311,0666006660166601CCC51CCC507CB001600000000000000600|114,6812,-0.5,0,3,13325392D3,132322522722B32D33F20,093F047D004CDA0066A00667026670066500B6A000A0002C00|116,872,0,0,1,113151,111311511711,000000005000000166651I6651I6651I6651666516665CCCCC|122,0245,0,0,3,1333537293B3D2,330533712D23E33,0IK003IL00CDL50676506NCA01NIA00NI50000000000500006|117,10,0,0,0,12,,0100016000176506B7C006B60076C007766027650006500050|118,670,0,0,2,123352,121323522632722,000A0003A01IIG568G6566666CCCCA2CCCA2CCCA1666006660|125,8139,0,0,1,12325191B2D1,122311511711911B11D11E33F11,0004K0001500166008664O66666666666662CCCC2CCCCIIIII|120,3061,0,0,2,1233537292B3D2,322511711911B22D11E11F21,0000000A0002A0002C0002CA00CCA03IIIF0OOOK6666666666|121,0687,0,0,1,1231517291B1D1,312511610711911A11B11D11E22,026A02B67A2E6MA2EOMA2COCAG6L68HCMCDG6668IG68I3IIIF|128,6308,0,0,2,1232527293B1D2,122322522722912B12F33,000004OOK10666627666CB650CB650III00166000000066660|123,83,0,0,0,13,322,0AA160CC6602B66006650067A0167B6650A1B00C2600001000|124,1893,0,0,3,13325393D3,330733B33,00016001C6007IB01COA07CC56C7C0167A0366006G50060500|132,8309,0,0.5,2,1131527292B2D1,311622711933A22B22D11E21,0000066666LCCCBECCCBBCCCB66666IIIIGJNIJN49ILK0K040|127,1938,0,-0.5,1,11325191B2D2,122322533722923B11D32F22,000000066503GI503GI866666L6666CC6CB2M0EA0000000000|126,0398,0,0,2,12315392B1D2,122332513733912B12D22F33,000000040002BC00CBCA16666668G6L66668L69G3F03F00000|135,9180,0,0,1,11325192B2D1,123322522623711923B22D22E23F11,065000OKCA065A2065A2066CC166CC166CC3IIII266GIC8G66|130,1389,0,0,1,1131527191B3D3,123323523712912B21D22F22,05000160002CI3FCCIIFCC666BB666G66686L6989J6NL4K04K|129,2938,0,-0.5,1,11325191B2D1,112333522733912B22D12F22,0066500II500II516665666656667C7B6EM9B6EM2A02A00000|138,9831,0,0.5,2,12325391B2D3,322611711B32D33E32,00000004000166003GI00IGIF6CCC6BCCC966C661BC7505010|133,8019,0,0,3,1333537393B3D3,F30,0000000000000K000000000F01J0I5542C4512C11601500000|131,197,0,0,1,1251,111322511722,00000070000600006II0066650616566666666662A02A00000|141,0217,0,-0.5,3,13335193B3D1,133323533712933B22D22F22,0130001GF00D6802G66FC6668C6OC5C6O7526O7A066CA00000|136,0693,0,-0.5,1,11315191B1D1,311533611711B11D33E22F11,00166006664L6664L666OL666CCCCC7HCDCD8CGH3F03F00000|134,0172,0,0,2,1232527291B1D1,311712B11,05C0017CA01C6C02B67AC666C1IGO51IGO51IG651IG65OOOOO|144,209,0,0,1,113251,122321511711,00020000C0000CA0666A06660166651G6651I6656I6666I666|139,8194,0,0,2,12315292B1D2,111312532722911B11D11E11F11,0000000C0000I000AI202DIHA2CICA666666666666O6666O66|137,0739,0,0,2,11315291B1D2,322533722933B13D12F11,0000000000026A001I5001I50026A02B66AB6O671IOI5CCCCC|147,98,0,0,0,,111,00C000B670B666716665166651666516665166651666566666|142,1895,0,0,2,12325292B1D2,322622711B22E22F11,001000000000M0004M502EC6A277BA6CIC66DIH66DIH66DIH6|140,189,0,0,2,123252,122311522611711,006000666002CA002CA0166650CCC006660166652HIDA2CICA|150,0613,0,0.5,3,135393,130311530722930B12D30F23,0000000600006005A6261B67516665166651GO851666506660|146,8043,0,0,3,13335193B3D1,620720E20F22,0060015I05320AFG0C06IAC2I246KA3GC8F016500000006665|143,728,0,0,1,113151,133311533633711,00I0003IF003I5006660166651666566666CC667CCCCCCCCCC|148,834,0,0.5,2,113152,133333721,000000CB602C665CC666IG67C3I6CA0I6C0036A000H0000000|145,076,0,0,1,113151,111311522623712,06650I668FF665F366800160000F0003I002CCC02B6C0CCCCA|155,14,0,0,0,,122333,0065006660066650666506665016600150002000020000C000|152,06,0,0,0,,111311,00600016500666006660066601666516665666666666600C00|149,01,0,0,0,11,111,2A02A2CCCA66C6666C6666C6616C6516C6516C6516C6516C65|158,798,0,0,3,1353,130,0000500006000200265003C5016H50668A06G500765CA16000|156,68,0,0,0,12,122311,01650066500666006C600165016C6567CB666C661CCC006660|151,183,0,0,3,1333,322,0000A0000600030015F0018I01CG506CC006CA006750016000|161,810,0,0,2,1253,133321732,00003366500G650086G016660266602666007CB007CB001650|159,089,0,0,3,13,133333533733,0007I001500010000B00066006610016600066000660001500|154,068,0,0,3,1353,330730,00010000150001600F70036C00G7B006CB027260H5B5001600|164,8109,0,0,2,12325192B2D1,113311630711933B11E30F11,3F03FIFC3IFCCC32BL7A26L6A26M6A2667A0B6C017CB016665|162,098,-0.5,0,3,13,121322722,016000665016660166601665006650016000270002I0003A00|157,0938,0,0,2,1232527292B2D1,311523711B11D11E32F21,2CCCA3IIJ00G6O00G6N000600008000I6N006690366902CCCA|167,39,0,0,0,13,111333,0CC00266A0B6670B6670B6670B6670266C00CCCA0002C0000C|165,98,0,-0.5,0,11,111,000002CCCACCCCC66666666666666666666666662CCCA00000|160,834,0,0,3,133353,330730,6F0008G6003G6600066800A0I02C0002A002AAA000AC020A00|170,6108,0,0,3,13335393D3,533730933D33F33,0002A000CC004MC0069A066600665016600G6500I6000IF000|168,2138,0,0,2,1233517392D2,333523622722922D23E11,66500667A0667C0667CI667CI667CI9OMCI0EMDI02DII004OO|173,189,0,0,3,133353,111330533733,160656105651651616561666500C000IHA00I0C03F02A3000A|163,83,0,-0.5,0,11,,16665666666666666666666666666666666B6667CCCCC00000|171,108,0,0,3,1333,333,0000600066000650016000660006000I5002D0002A000CA000|176,19,0,0,0,13,122332,1A000670006600066A0066700A66A0A1670A1660A1665A1666|166,8425,0,0,1,115191,112323522733920D10,0665016B6066B659L666666516G6566G66517B0006B0001600|174,78,0,0,0,13,,02A000C0002CA00CC5002C6000A65000160000650006600006|179,1,0,0,0,,132,01650066600606516065065650666606666666666660016000|169,91,0,0,0,,111,066600666006660066600666016665666666CCC66666616665|177,07,0,0,0,11,111311,00000CB600CB7006660066650666656666666666CCCCC00000|172,034,-0.5,0,2,123252,323632,06500067C0066I0067C0067C018HC0G6HD0IGCD03IHA003I00|180,10,-0.5,0,0,,111,016000660016B6067B60666656666566665666657666566660|185,39,0,0,0,,120320,05010010500165056661676B61666506660050100501001050|175,70,0,0,0,13,211,0165005010000602CCCAB7CB7CCCCCCCCCC666666666666666|183,8091,0,0,3,13335393D3,133323533933B23D33,00C0C0C7CC2667CB9G6AB986CB86G7B6IGA2666A2B67002CA0|188,801,0,0,3,3253,111332522,0III01666F1666I17C6IB7C6DBCCBD16663166661666006650|178,8954,0,0,2,125292D2,133333533722922B33D22F22,026A006660066B026O6AB6I6716I651666516665166651A625|186,8910,0,0,1,11325391B2D3,112311520911B11D10E12,F0O0306O6016665HCCCDH6C6DGCCC8G6668G666816C6506660|181,19,0,0,0,12,111,00100066601666516665666666CCC667CB667C661666506660|189,890,-0.5,0,1,113251,322513622722,066001CCA02IIB0CIIB01DIB007C5016650666606666567C65|194,9314,0,0,1,1232527292B2D1,132311522711922B22D12F21,03I0003I0003I0000500027002B6CAOB6CK69CL51666501600|184,84,0,0,0,12,113,026A02B6CA17675BCB67BC666B66C7B66C71C6C52C66A026A0|192,3012,0,0,2,3352B3D3,B30D30,40000IOK00IOA00I7A0067A0016A2A017050070A0000I00000|196,783,0,0,3,1353,,006500601005005000050C0052C0252C0C53I0C50IF053I005|187,439,-0.5,0,3,1352,123322522722,00000000000000001700166D06677567B7F6767F16680066A0|195,1,0,0,0,,122,16065666666666666666666661666506660016500060000000|199,02,-0.5,0,0,12,133223333,00050006600166006660C6650C6650C7CC0CCCA02CC002A000|190,80,0,0,0,12,311,00A0000C0000A000CCA00CCA00B6A0066A0066500665001650|198,1580,-0.5,0,2,1232527392B2D2,330511630722930B30D11E11F22,02C000BL000EOA00EMA00CHA02DHC06IIG56IIG518G6006650|202,0,0,0,0,,123,05050151500516000660016661166610160651501015000050|193,7089,0,0,1,11325191D1,123510611A22D13E33,166656C6C66CCC66CCC67ECMB7DOHB6DIH667CB616C6501650|200,06,0,0,0,13,122,002C000CCA02C660C6662B766CCB65C6665C66602665006500|205,78,0,0,0,12,,002B5016C60667B166BC16767C6B657C6656C66067B5016A00|197,89,0,0,0,11,111,CCCCCCCCCCBCCC76B6766B6766B6766B6766666666666BB677|204,5860,0,0,2,12325292B2D2,333533721933B22D33E33,01IG676OL676NL67B8L62B8L62B8G62C8G51C8G50C6G506000|206,98,0,0,0,12,112332,00000000000C16A26667C66670666706667055670000000000|201,1893,0,0.5,2,325291B2D2,112323633722933A30B23F33,0000000166026660O6C64O676CC6667CCCC8HCDG3DCHF0F030|207,67,0,0,0,12,111311,02C00016002160006650066500665006650016500160002C00|210,879,0,0,3,133253,322,0000A0002C0003A000002CIF016I00B6600167001670002000|209,06,0,0,0,,133333,0650016600B665016666166661666616665066650165002CA0|214,790,0,0,1,1352,133333533,06500B6600IG665IG66616666066660B6662CB652CCCA2CCC0|212,891,0,0,2,1252,110520,01B502666A1686566666B66866G6676666616G652666A01750|217,209,0,0,2,12,111322511722,00000106051165506I60676B61C6C516665166651666501650|215,948,0,0,1,1151,111322511722,0000050000500007C2CA8IHCC667CC66666666662000A00000|220,34,0,-0.5,0,12,133,00000006600166501666016660CB66CCCB6C2CA00000000000|211,803,0,0,2,1253,122211322522622,06500666506676076CBF77CB37CCB37CCB37CCBI7CCB066650|223,4389,0,0,1,115292D3,130333533733933B22D33F22,1600066I006600067A0067C0067CA066CCA06666005010OF00|213,0768,0,0,2,125292D2,133311522711933B11D22F11,0060001600066L0166L516665166656666516I652CCCACCCCC|221,709,0,-0.5,3,,120330523722,0B6007B650666651666666666166660666806F180105000000|226,75,0,0,0,11,133333,00065006C0016B606666B6666B6666BB666066660006600001|216,39,0,0,0,13,133333,0001505001160016616166665166650666501AB501AB501CB0|224,086,0,0,1,113151,332533622722,00500166001866016660C8I66CDI662CCC12CCC00CC0000A00|229,8391,0,0,2,12325292B2D2,130313522722922B13D22F22,006GF03665006G500OJK00OJF2H668CCB66CCB66CC6682C6GF|219,439,0,0,3,13,123333520730,06066166668G66666666666C5167IA017I5016C50166500660|227,208,0,0,3,53,,20000CF000370000CB0002B6001665006CB006C5001B000050|232,38,0,-0.5,0,12,110,6666616666166B516765B6765B6B65B76652B6650666500000|222,250,0,0,3,133353,330530633,000A000CB003HB003IA02II602CG60CC660166610010600005|230,860,0,0,3,123252,133311533622,02CA02CCCA67CCC667CC666CD666II668II668II168IF01800|235,3690,0,0,1,11315191B1D1,311511612711B11D11E11F11,00000000000000000000IIJIICCMCC7ECCB666666666600000|225,0384,0,0,1,11315292D1,111311711911B11F11,00K0000O003CCCF06660066600666006660066G0066G006660|233,8029,0,0,1,1233517393B3D1,333730B33D33E30,0I5003GC00I9MA0GOCB07MCB52CCB90CC69016690066O0016K|228,2068,0,0,2,12325291B1D2,123311513711913B11D13E11,000100O0654O066001660HCB56HDC68HCC68GCCB8GCC666666|236,0671,0,0,1,13335391B3D2,330512722923B33D12F22,150001800068500B6O6F16O6I66668676681A0B50A0C5000A0|240,8190,0,0,1,13325293D2,122322511711922B33D33,00CC002CC00B6600666F46665O6665O6668266682666608888|231,1305,0,0,1,1333517391B1D1,322530612723B12D30E23F23,I0000I000000HA232ICC02HCC000000015131O6631O6600L51|243,830,0,0,3,133353,330533730,0015002B500CB600IG600IF600I0600A0100A000200162A000|234,70,0,0,0,11,111322,00600016500666016665666666666666666CCCCC2CCCA0CCC0|241,718,0,0,2,123253,533,015000660016650666I0668HA16ICC08HCC03HCA00CC0002A0|246,798,0,0,3,133352,330533,0165008CG01HCD57CCD67CCD67CCD68CCB61II650666501660|237,439,0,0,3,133353,111322511722,0002A02CCAHCA0000000HCCCCI6666G6666G6666G6666I6666|244,8513,0,0,3,12315292B1D2,133312522923,3G68FI666IGO6O8J666N6L696666666CCC61C6B526C6A01650|249,895,0,0,3,1253,233322733,050001C000HCCC52BCCB0B7CB0BB660B666016G60122701200|239,802,0,0,3,1353,311711,00000666651C8650CDB007CA001C0000500005000050006650|247,81,0,0,0,13,,00001000150011501660066601C6507CB507CB007C50016000|253,2,0,0,0,,133,01650066601566500666006660016501665001650166606650|242,430,0,0,1,113151,111321511711,0000000000000I0000I00000016650B6670B6670B6670B667I|250,029,0,0,3,1353,130,0002A0006C00167006G501I6006I501660026000CB000C0000|256,81,0,0,0,12,111311,00C0000A00066502CCC00CCC00CCA006650066500665006650|245,20,0,0.5,0,12,,00000000000000020060C6C6CC6B6526665055100000000000|252,980,0,0,3,1353,122322522,0165016665166656G6866I6666I66616665166602CCC02CCC0|258,89,0,-0.5,0,13,133323,0000A0000017A1066A66166601666A0B65C260002500000000|248,2,0,0,0,,133,00065000660006600166001660166566665666606660016500|255,2639,0,0,3,1333527393B1D2,321522722922B12D21E22F21,060601666506L6006OL005O1000O0000O0002CA00CCCAIIIII|251,980,0,0,3,133353,322530722,0B000HC500IC5000100006666067B6067B5017B50065000IF0|261,3,0,0,0,,111,00050066500165001650066500666016660166656666566665|259,892,0,0,3,1353,133333533720,00CC70CC6717B6766665I6665I666A3G6660G66600C65000B0|254,205,0,0,3,133253,120323530733,00A005650066800168000BF002606FB5168B06B8B67186CA65|264,16,0,0,0,13,133333,02CA00CC010CC160C06600166C0166CA1662C1650016000150|262,08,0,0,0,13,133,00150066651666616CC617CCA67CC067CA017C0016A0006000|257,806,0,0,3,1353,130332530732,1500026000C6000C666616666166651666501566020I2020F2|266,90,0,0,0,11,,66666666666666666C6667CB667CB666C6666C666666666666|260,389,0,0,1,1151,111311522611,0020001CB601CB600DII01CCC0CCCC66666666662CCCC66666|268,1907,0,0,1,11315191B1D2,111311511711920B20D11E23F33,00KK000KK066G50IIIF06666566665666502CC00032002CC00|267,6107,0,0,3,53,,0000J00038000CF001700065004600065001L000C500070000|263,9803,0,-0.5,3,1232527293B3D3,333522733930B33F33,00OK004OK0CCCO067CCA166CA0666703I650II000II0000000|270,8260,0,0,1,1131517191B1D1,311512611911A11B11D11E12,OOOOOG6668G6O68G6968G667DGB6CDHCCCDHCCCDHCCCDIIIII|269,83,0,0,0,13,111311,02CA00CCC00C0C000000666666666616665066600060001650|265,38,0,0,0,13,,000060001B000670016A00B50017000650026500CA000C0000|273,398,0,0,1,113351,311511722,000000000000000B6067BIC8HB6C6716065000000000000000|272,10,0,0,0,11,130,0666016CB57CCCB6CCC66CCC667CB616665166651666506660|271,0679,0,0,3,13335291,122322522711922B11D23F21,040001O00066000666651666506665066650B5B60B0C60I0F3|275,4,-0.5,0,0,,133,01600166001665066665166601666006660066650166001500|279,89,0,0,0,13,333,01650150151000500005000055000065015C506AC606A2607A|274,8210,0,0,1,11315191B1D1,122313520933B23D22E32,00C001CMDF7CMDG8ICIB7IMEL6CMC666666666661666506660|278,90,0,0,0,11,122311,006000666066666167B5166750667006670000200002000020|277,10,0,0,0,13,133333,00A0022CC0C6C6AB6667B6667B666716665066600165000600|281,106,0,-0.5,1,1253,311533611,160651666666666CCCCCCCCCCICI6536B6021B600060000000|285,079,0,0,1,1151,111322511611711,0060001650066601666516665666662CCCA2CICA2CICA2CICA|280,79,0,0,0,13,333,1700017A0066A0C0661A066651666556665050650010500000|284,95,0,-0.5,0,12,133322,000000166016666166667CB667CB66167B6166650000000000|288,3109,0,-0.5,1,1232527292B1D2,321530711D23F11,0K0300K0O00J0NK1I0IA167IA1G7IF167DA167CAG67CD00000|283,83,0,0,0,13,323,16000160001600016500166502B6602CCCA2A2C11506166665|287,42,-0.5,0,0,13,133321,150001650016600166701667006670066700CBC000CC0000C0|291,398,0,0,2,1253,133311533,06I6066G6666G6667CB667CB61666506660066600666001650|286,39,0,0,0,12,320,0C000000000000010000100001500015000BB02CAA6672000A|290,43,0,0,0,13,122312,01750066601667516675066600B670AAC22CAC2C000000C0C0|294,590,0,0,2,123152,322511611711,0150001600016500165001650016500IIF00III02CCC02CCC0|289,0678,0,0.5,3,13335393D2,122332511733922B13D12F22,000000500015000L8000L666546865066650726807CB007260|293,7,0,0,0,,110,06006066660600506665150151501516660100606666060060|297,089,-0.5,0,3,1353,111311511711,02C000A2A00A2A0666606666568G6566G6566G656666566660|292,80,0,0,0,13,133330,0500025000C5000160001600616665066650161601511000A2|296,2,-0.5,0,0,,130,05000160001600065500660100666001610056100061000160|299,38,-0.5,0,0,12,122311,000000665016C601BCB01BBB01BBB01BBB01BBB01BBB006150|295,520,0,0,2,1252,522,0C6C02666AC666CC666CB6I67B6I67C666C2666A0B67002CA0|298,60,-0.5,0,0,12,111311,CCCC0666606666066660166500665006600066000665016650|302,18,0,0,0,12,111311,0165016665166656606665016650166501665016CA02CCA02C|301,81,0,0,0,11,111,0000066666676B66CCC66CCC667CB667CB6666666666600000|305,893,0,0,3,13,330730,001A000650016500166001510000053F0050000502H1ACCCCC|300,2031,0,0,3,3353B3D3,330730B32F33,0008F3F0B56M17KOB26517070260F00C200022000220002000|304,78,0,0,0,,112,00600166601666516666B6666B6666CB666106661165601656|308,07,0,0,0,11,110333,006000160000C000665016B6066C6566B6566C6516B6506660|303,80,-0.5,0,0,11,122311,02A000B700C66C0C66C0B6670B6670C6670C66C00B70002A00|307,8349,0,-0.5,1,1131517191B1D1,311533711912B13D11E22F32,00000066662CBCCC7BCCIIIII666669L69L4O0LK0000000000|310,70,0,0,0,13,133332,AA222CA2222A2CA0CCB0016606666566666666660666600666|306,078,0,0,2,1252,121311533,016501666066GG5866656G66566665B6865C666A2CBC002CA0|312,984,0,-0.5,2,123251,133322522711,0000002CA002CC00BCH0168IF6668I6666I6666I1666500000|311,7,0,0,0,,113,16000165166651016665066661666115661606666166061660|309,1968,0,-0.5,3,13325393B2D3,322621712B22E11F12,000000500006005367B506660CB67CEDIHMCAI2C0000000000|315,3298,0,0,1,11315191B1D1,121911,66666666866ONIGOO8II6668ICCCCCCB67C666666666666666|313,381,0,0.5,2,123252,111311611711,000000002000IC00166A3IIIFCIIHACCCCB666666666666666|318,06,0,0,0,13,,00065001560060600606006650161006500170006C0005A000|316,85,0,0,0,12,333,06A0017B5017B6566666666660166601666002B7002CA002C0|314,930,0,0,1,113151,121522611,CCCCCCCCCHB6CDHB66CC686CC68667666666666I6866I66666|321,70,0,0,0,13,,000100000566006660167616667B666CB666CB661666506660|319,0736,0,0,2,12315292B1D2,512623722923B33D11E22F11,0010009OL01NIJ71III718G6516665C666CCCCCC003C0003F0|317,69,0,0,0,11,122,0165007CB017CB516C6516C6516C6566C6666666B6667CCCCC|324,0213,0,0,2,1232527392B3D2,322722B22D33F22,00C003ICOK6ICO668CL6100050000000600006000050000000|322,06,0,0,0,,111311,01100016001666016660666656666566665166601666002C00|327,2,0,0,0,,122,00066001660066601666066651666016660666506660065000|320,7809,0,0,2,1233527392B2D3,330620733D22E32,009K007EM517ECA17DHL1CDJO1CDHB8IIHA8II658I66016000|325,79,0,0,0,,130333,10000160006666016666066660666606666016670115701150|330,016,0,0,2,133353,723,000001501510F056DF267BFCB7BHCB0DHCA00I30008I000150|323,839,0,0,1,1151,111311511711,000030005I00666016661666666666166661666616666CCCCC|328,3075,0,0,3,1333537393B3,330730E30F33,000000005004650041503J04O2NF601D605BCI0076D00BA000|333,069,0,0,2,1251,122311522,026A02666A16665B6667B6667B6667166652666A0H7D003IF0|326,30,0,0,0,11,111223332,60600666006660066600002CC167CC00CCC00C0A002CA000C0|329,1980,0,-0.5,1,11335191B2D1,122333733911B23F33,00000035000I5003I6CC66669766797B6DB2A02A0000000000|336,187,0,0,1,52,132333533,00C0002C600166506666066660G6660C6652CG60HC000I0000|334,3516,0,0,2,1233517292B3D3,322521711B33D23E32F22,0100006000OO0004O0004O00K3IIIG2CCCB16C651606516065|332,2098,0,0,1,12335291B3D1,111322511722912B21D11F22,00O0000I000N6000I6O0066I00666016666666662CCCA2CCCA|339,89,0,0,0,11,112333,01000160062B500CB7CA167CA167CA165CA0B02A0600606006|337,58,0,0,0,11,120323,000001666006666B6666B6666B66660666501CC50110000000|335,89,0,0,0,12,111,2A02ACB67CC666C16665666676666666666B6667166650B670|342,867,0,0,3,1353,622722,01C5007CB00DC701DHC55CHC167CB606C60066600165000600|340,183,0,0,3,133153,311712,II000IF0006C5006CB006CC0057C60667C0502C5651CA501CB|338,189,0,0,1,113151,111311511711,16660166601HCG017C6017B6016660166601666000I0000I00|345,048,0,0,1,1152,122311511622711,000000666001650066600666006660086F02BICACC6CCCCCCC|343,98,0,0,0,12,121,01650166651666567CB6676B6676B667CB6166651666501650|341,03,0,0,0,12,122311,005000665006B5006650066500165016660166602CCCACCCCA|348,98,0,-0.5,0,11,111322,156151666516665176B56BC767666B27CBA27CBA01C5000000|346,68,0,0,0,13,133333,2A000CA000CC0000B500016660066600666006660066600165|344,895,0,0,2,1251,133312521733,00A000CCA016IF0667C766666B66650B665066650B66506B60|351,806,0,0,2,123151,130332520733,150002IF00CBF00C666616666166651666501566020I2020F2|349,08,0,0,0,13,130,01500016150066A6066066665166B606707166001A650001A0|347,938,0,0,1,1151,122311522711,000050000066666666CB667CB6677B66666666GG6666610005|353,1,0,0,0,,111,65616666666666666666666666666606660060601606500000|352,918,0,0,2,123252,711,00000000000000000003000D716CG6B7BH6000000000000000|350,9,0,0,0,,112,00000015000166516666666666666616666016660661600000|356,18,0,0,0,12,322,000000B6702C6CA15015B5017B5017150152C6CA0B67000000|355,613,0,0,2,123252,311611711,03I00066501CCB02CCC016660166602CCC01CCB00665003I00|354,83,-0.5,0,0,13,,016000CC000160016650600605001050010600101505006600|359,60,0,0,0,11,222322,01650066601CCC51CCC56C6C67C6CB1C6C517CB516C6501650|358,89,0,0,0,12,130322,0060001650076600667016665B666767CB66CCCB17CB502CA0|357,198,0,0,1,1151,112311522711,CB6006660066600666506666566666CCCCCC7CBC1F03515015|362,98,0,0,0,11,133332,000001600066006665066B5167B6667B6652B6651C7C000000|361,169,0,0,3,1353,,00021000C5002B500C5002B000080001F00660000000000000|360,8260,0,0,2,1133527191B2D3,333730930B12D33F22,006000666016665G6668NG68JEN6JMCEOMC3HCDF0ICI000I00|365,98,0,0,0,13,323,00065066651666567C662CCCB001CB0100B015C50066000000|364,983,0,0,3,1352,733,0600036000CG800CD6502C6A00C67002B7000B65002B60002B|368,970,0,0,1,113151,111511633,666CC667CC66CCC67CCC6IICC6IICB8IIC66II666866666666|367,27,0,0,0,13,122323,6650016500066660066500500005000050002CA00CCC00CCC0|371,98,0,0,0,12,133333,001650166602CB60002B002CB26B6566665066650666505555|366,83,0,0,0,13,211322,066501CB607CB65CCB657CB657CB652CB601CB600CB5001600|370,583,0,0,1,1151,133321530722,01650066601666F166851C6D50CCC00CCC002CA000C0000A00|369,30,0,0,0,13,333,000150006600166006670166A06675166A0667006650017000|374,20,0,0,0,,133333,001660016626507B6606601566015760166150651666501666|373,16,0,0,0,11,133322,00000066C0666C5667C7667B70006C0002C00766017B5067C0|372,094,0,0,1,1151,120,01650HC6CDCBIC7CC6CC7C6CB6666617CB5166651666501650|377,89,0,0,0,13,333,B5000B6700C6B60C76602C6652B66B2B67B0C67B0CB6B02CB5|376,017,0,-0.5,1,113152,111311522721,000000666606666A6666166660IIIFA200ACCCCC0000000000|375,368,0,0.5,2,133252,111322533632711,000000000000I00HCIFA2IICC2CCDI66666666666666600000|379,0819,0,0,1,1131537192B1D1,323522630711930B33D11F22,00CC000BC0001000060028JGABIII7B8IG7B66672666A0OOO0|380,5,0,0,0,,121,00600016506666651651516510666016665116550666016665|378,0381,0,0,3,11325393B3D1,122333733F32,DJ0DJCJMIK2DCJ006660066601666516665166650666001650|382,398,0,-0.5,1,113351,112333513732,00B6501665066650666766667G66676B678HHIDD2A0C000000|383,89,0,0,0,11,121312,01600066500C7A0066501C7B01666011610066500160006660|381,170,0,0,1,1251,111333722,00CCC0300002ICC00000000006666566665166650666006650|385,286,0,0,3,1353,122311522711,0F0000F0000A000052000A6702C7C0167A0166501666016665|386,938,0,0,1,1151,311711,000000000000000B7C6768C6HB6C67170B5000000000000000|384,8406,0,0,2,115292D3,532722D22F11,0O0603I6653666666666666666666616665066502AAA0222A0|388,806,0,0,2,1251,133,03F003CD00HCCF02CB65HB6666666666666666666666516660|389,3890,0,0,1,1131517291B1D2,111312522622911D12E12,CDIHCIIIII00I006666666666666B7666B767CCCOOOOO2CCCC|387,3190,0,0,1,1131517191B1D1,132511911E11,CCCCCCCEOMDIOOMDG6OO666OO666IH666I6666I96668O66666|392,2106,0,0,1,11315191B1D1,111521611A11D11E11,CCCCCCCCCCCEIMCCNIJCCI8ICCG69C7666B666666666666666|391,1,0,0,0,,122,00500016505666066665666616666116665066600665001650|390,2053,0,0,3,1232527292B3D3,120333520713920B23D30F13,00001001510065650650506500067C2063ICB63IOL6504L600|395,021,0,0,2,123252,122333511711,0000000C0002BIF2G66FDG667D6666C6666666661666500000|394,689,0,0.5,3,13,123323533722,000000500015000B6000C6I652666506665061660666006160|393,93,0,0,0,11,111311,0000016665666666CCB67CCB67CCB66CCB6666661501510005|397,9340,0,0,2,12335193B3D2,130333533721930B33D33E33F21,0165007CB017CB027CBA26C7A196L0066600I6I008I6016665|396,12,0,0,0,11,111,000002CCCA2CCCA2CCCA666666666666666666661666506660|400,68,0,0,0,13,133,000000050000C000060002C000165001650016500666016060|399,067,0,0,2,1253,123323532723,0G00066000661103666536666066660166601C2601C2101221|398,7065,0,0,2,12335393D3,122323532733933B23D33F32,00017406674666746667L6667666676668H166IH0110001100|403,8913,0,0,1,1131517191B1D1,533611711911A22B11D11E22F11,06650166601CCB01OOO01OOL01666038I803III00CCA02CCC0|402,38,0,0,0,11,111311,06600166C066CCA66000650006600066001666666666666666|401,06,0,0,0,12,122322,00000006000666016665BB677C666C2B67A0CCC000C0000000|405,7,0,0,0,,130,01650161651001560006506066060160106150051666501650|404,8719,0,0,3,1233537292B3D3,733911B11D33F11,0A0000F000380IFG6F3016500168II167CC1O7774O7774O7CC|409,4380,0,0,2,125292D2,112323511630733912B23D11E30,066500CCC02BG7AC6G6AB6L6BB6L6BC866A2B6700CCC006650|408,98,0,0,0,12,133311,0000C0CCCB2CB662C6652B6652B66516660B6660B6600B6500|407,38,0,0,0,12,111233311,66500665006650067A0067A0067C206CC2C6CC2C6CA2A7CA00|412,38,-0.5,0,0,11,121322,005001665016660166500160000A000050002C0002C0000C00|411,30,0,0,0,,122333,0A000000002666006660066650666506660006000000000000|415,328,0,0,1,113153,111311510,3I0IFG66686C6CBHB7C66B7C666C666776666666GG688F0I03|414,01,0,0,0,13,122333,00165000600666015060100601005016B5066B000000002A00|413,834,0,0.5,2,123252,123311512722,0000000C6C02C7C16666166662CCCC68III110551105511055|418,839,0,-0.5,1,113151,123311512633711,0016600CCB02CCB07CB61666616666G67CCI6CCCIIIII00000|417,907,0,0,1,1151,111311511,2000AC0C0CI2CAI62CA663IF66666666666666666666666666|416,6709,0,0,1,11325191B2D1,111322522722912B22D11F11,000000060000600016500666006I6026I6A28IGA26O6AC6O6C|421,6250,0,0,3,1333527293B3D2,533711D32E11F11,16665000018II3G500017CC0B9OO0L500017CC2B5000116666|420,0873,0,0,1,1131517191B1D1,112311533711921B22D33E22F11,0040000000006003G68FIGC8IC6B6CO666OO666OC6I6CC6I6C|419,196,0,0,1,113152,311511611712,CCCCC166650FC30666660A0200F0300F0300F0300F0300A020|424,098,0,0,2,113151,122311511622,02CA002CA00666016C65I7CBII6C6II666II666II6C6IC7CBC|423,3840,0,0,1,11315191B1D1,111521621921A11D11E22,CCCCCCCCCCDICCCDG6CC696CCG96IH666I6666IO6968O66666|427,9813,0,0,1,11315191B1D1,111311511623711922B11D13E22F11,30F0020A0030F0020A0030FOM20BEC166CC666CC666CC666B7|422,8310,0,0,1,11315191B1D1,112322512921,00600IG68I668666666B66C667B67B69I667ECMB69CL668IG6|426,87,0,0,0,13,,150006600016500166000665001670016CA006A2001AA00020|430,98,0,-0.5,0,13,133322,002C01AA60B7110B7150166611666616666166660665100000|425,98,0,0,0,12,122311,161601616016160166501665166666666661CC661CC6600000|429,89,0,0,0,13,133333,000C0002000020A0500A1666A666661666516665066600A020|433,0438,0,0,2,12315191B2D2,111330511B23D10F22,000C06665O6669O3IIM02CE002CM002MC003II006665066650|428,20,0,0,0,11,111311,000001666566666666660CCC00666006660066600666000000|432,30,0,0,0,11,111311,00000000006660066600666CC666CC666CC666CC666CC002CC|434,60,0,0,0,11,123311,0105000000060100C0B0CCCCC1B765176B5276750B660066C0|431,983,0,0,3,1353,130333530720,00003666655000A5556A5001A5006516671000216666530030|435,0867,0,0,2,11335293D3,133322723922E33F33,06600166506667069L7A6667C166MC069MC02CCD03CCF00II0","15":"0,689,0,0,1,113351,111330511,06000150666666516666660166G6600666665066666656686866866G6G68I77IH78I67CHC68I6CCCB8IGCCCCBI16CCCB6002CCC00000CA000|2,689,0,0,1,113152,111311532611,00F00F000IF0IF00665665016666600666665016666600666665016666600686865166G6G66CCCIHCCACCCHCCA0CCDCCA00CCCCA0002CC000|1,893,0,0,2,123152,533,2C0CA2C2CC667CACB6666CCB66666C266666706IG6IG5B8HGHI6C6IG6IG766G76G6C6666667B667666A6666665266666700B666A000020000|3,709,0,0,1,1151,133522,0606515076666751B6666B066666651666666066666656686866666G6G66667DC66666CCB66667DC66566DDB65166CB660066665000065000|4,059,0,0,3,1353,,16500660CB506CACCB01CCCCC507CC7CB66CC57B666750666665016666600686865066G6G6516676660666B665166IG660166666001656600|5,859,0,-0.75,3,1353,322722,065006507B506C57CB56CC6CCB1CCB7CB66CC6CB666CB1B6666B016666600166660006G6G5001868600066B60000676500051605000000000|6,859,0,0,3,13,133332522722,0060150002A0C0000C02A0001A0B000076750001666000166660016666601686865066G6G6066676665666G665666IG665166665000666500|7,065,0,0,1,1151,311,1500006075000652C0001C0CB666CA2B6666C0666666516666660666666516666662B66G66C1666666066IIG65B66IG66A666666506666650|8,0781,0,0,2,12325191B3D1,133311511633923B21D21E33,2CB66CC2CC667CCCC6667CCCB666CCCB6666CCB6B6B6CC666667A66IDG6516IHIG606IIIIG518IHII606IHMIG506IONG5000JOF00000OK000|9,068,0,0,3,1253,133320530730,00000650050000006500005670000116700A0666A2766666BBB6066666650I6666603G8G665036II660017AB65006C2B50017AC6000622150|10,068,0,0,3,1253,323522723,0000016007A010606C0000567A00016665661666666650166665006666600166665006IIG6001652660162AC66050C2A15002AA0600022010|11,895,0,0,2,1251,133321533730,00101002CA5062CB766CC6ABCB6CBA0CCB66500CC665002CB76000CC6650026666000666650068686501666660016666000166600000IF000|12,98,0,0,0,12,133311,05000050160016007B01C501C667B0066666501666660166666606666665666666657CB6CC52CC67CC0CCC7CCA002BC00000BBA00002CC000|13,58,0,0,0,11,112,0C1662A0CB666CACC6667CCCB666CC2C6667C0CB666CA166666616666666166CB66066BBB6516777660167C66006666650066665000166000|14,759,0,0.25,2,,122322522722,000000000066500016666000666650066666506666665668GI666667C66666666665667C665066CB650166B66001666600016660000000000|15,029,0,0,1,1151,222511612,0CC02CA026A2B7028GABI70BI7C8GA2DHCCIC0CCCCCCACCCCCCCCCCCCCCCCC6667CCC66667C66666665666666516666660166666001666600|16,7809,0.25,0,1,11325191B2D1,123333530723913B11D33E22,1666666016666601NJ69IL0NOG6JN51JN68OG06I6G8G5166666607CB6CB51CCCCCB06CCCCB507CCCC5017CCC6001CCCB0003HCI0000IIIF00|17,8927,0,0,3,1331537293B3D3,333520630722933A33B33D11E23F22,03I000001II000018DF00016II000003I000003IF00000650002A4O6667C4O6666CAOL6667C4OB667CAOMB6CCA4O7CCCC04L666C004666A00|18,896,0,0,2,123252,122311711,000CA00002BBC0000B66A000B666A0026IG7000B8I6A00C6667A0CB666CA2B6666C2C66667CCB6666CA2B666C0026667000HB6CF00IICDIF0|19,706,-0.5,0,3,1353,120332530722,006000000G600003I6500000250000026000000B000000B50005026666600B6666502666660026666000B66600001660000003000000IF000|20,7210,0,0,3,1232517292B3D3,133333530730B33D33E30F30,0I000000JNF00003JN02CC4IJ00CCCIOO0CCC36652CCC1666CCCA66667CA1666665016666600666660006666000016500000K000000OOK000|21,89,0,0,0,13,120,2C0000026600000B6700002C6A00001B700000760000C0B52CCBA17B66660666666AB6666672666667AB66666506666670266667002B67A00|22,06,0,0,0,,111312,00065000006650000666500016B600006665000666650066666506666665666666655666655016666000166600001660000022000002CC000|23,10,0,0,0,12,122311,01665000166600006660002B666000B6665000666600016666000666650616666665666666616666665166666600A20000020A00002CCA000|24,80,0,0,0,11,111311,002CC00002CCC0000CCCA000CCCCA0CCCCCCCCCCC7CCC2CC67CC0676676516666660666666516666660166666006666650066665000166000|25,780,0,0.5,3,1253,132322533733,00000000000000000066665006666500666660CB66660HC666603CB66600006660000066500006665000I01CA000002CA000002A000000000|26,203,0,0,1,123251,122523722,00010000016G600066666501G666G0166I6660B6DCB6A167HC66167IHC6666DICB6567IIC65263IIG70603IIG50002A000000C000000CC000|27,5036,0,0,1,11315291D1,130313533711933B21D23F12,016000001C60000CC750002O7650001666000066C500066CC000167CA00066CCA00168CC00016ICB66066II6650168I66004L500004MCA000|29,38,0,0,0,13,333,000001000000050000006000000660066600606666015666660666666506CCCB6567CCCB6662CCC6665CCCB6650CCC66601CCB660062CB500|30,20,0,-0.25,0,11,111322,00000000000000000166000016665001666650166666026666662B666665C6666662B6666670CC02CC02CA02CA00000000000000000000000|31,38,0,0,0,12,133333,02CAC1002CCA0600CAA06000000660066600606666016666660666666506CCCB6567CCCB6662CCC6665CCCB6650CCC66606CCC665002CCA00|32,3,0,0,0,,111,00016500001660000066000066650606666565666666616666666666666566666660666666616666665166661601666015001500000000000|33,38,-0.75,0,0,,122311,016666501666660066666016666650CCB66650006C6600005B650101166006026650151665006666500066650006100000150000005000000|34,304,0,0.25,2,123152,133311533722,000000000166CA0016667A036666C03I6666A0IG666603IG7B67DII7C66C8IG7B67AIG6766C3I6666A03G666700G6667A006667C00006CC00|35,1,0,0,0,,113,00601500065065006500650150006005101050166666061666615666666506666651666666616666600066665005166150005050000100000|36,159,0,0,2,,130310530712,00166000016660001666600066666006666650I6666800G6666F006666600666665066666656CB66CB57B666C506666650166166006601600|37,1,0,0,0,,113,10156011651106666055166651606666065165656656506166150066665000666500016660001666600066665000666500006650000166000|38,96,0,0,0,11,,6000001665110667B5106C6CB666CB6CB66CB6C7B6C7B7C6BB7C67BB6BC61666666067B6C657CC67CC6CC667CB77B01C757C507C506500650|39,706,0,0,3,1252,,II000000IF000003I166602CB66660CC666662CB66665CC666667CB66666CC666667CB66666CC666667CC66665CCB66670CCC667C0CCCCCCA|40,91,0,0,0,12,223312,00000000001100000166000116661007CBCC500CB6CA016C67B61676676607C67C502CC7CC00B6CB6A0267C6701CCBCCB052C7C05102CC010|41,8345,0,0,2,335273B3D2,332722930B32F23,1000000020100000CC6C0000HB7C0002B6CDF00BG6CD001867CIK1666CIJ1666CDJL6667CIO6866CIJK0017DIO0017CIJK006CDIO0017CIJK|42,908,0,0,2,133352,321530633720,0003I000000II00000IIF0000III0012DII6006C67B5067B6C6516C67B6A67B6C6716C67B6017B6C6500C67B5000B6C500010115000500000|43,79,0,0,0,11,133230311,0005000000B7A0000C67A000C66CA002666CA006B67CA06666CCA6666C7C16667BCB6667CCC6656C77A0017BBC0017C77A006CBBC0017C77A|44,06,0,0,0,13,333,000000006500000B600000065000000C0000001A00000067665001CCCC5001C6B65007BCC6000666BA500701C2006216CA010A62A005C1020|45,89,0,0,0,13,130333,07A000006CA0000167A00C2667000C016A000A07666620266776506B677601666775016676600B52C6502B02A60025022A00B020500252A60|47,98,0,0.25,0,12,132,0000000067B665066CC665167CB66566CCB66167CC6666666666666666667B666666A16666660665166616601610665065066601601515060|46,0879,0,0,2,12315292B3D2,323712923B33D33F22,500101666C6676503G66I600I163G506565I61CC663G59MO65I64OOL63G57CB67H657C66CB506666660166666001666650016665000166000|48,0,0,0,0,,123,01500000160100066066501656665006666650166666006666655166666101566655051656100006165000151500065000001500000050000|50,706,0,-0.5,2,1252,122321521720,000000000001650000666600066B65006666601666666068B66652CC66662CC66666CCC6666CCCC6660CCCCCCA00C30FC0020F30A00000000|49,0687,0,0,3,13325393D3,130320533723920B30D33F33,00K000004O00000065000006600000L6500050I6666600G66666036666650G666660168II65006C0C65017A2A600620C05010A20100K0O00K|51,078,0,0,2,123253,133323522733,005002CA16502CC16600CC08G602CADD6602CDII6660C3IG6762A636675C2666662AB66666C00I6667A03G666C00I6667A03G667C016666C0|54,2,0,0,0,,123,66000001650000006000000150000006000010150000106666515166666606666665166666506666650166666001666650166656006156150|52,250,0,0,3,133352,123321522713,0000000030F00003IF13IF0F015IF030166661666666A666666CB666667C666666C03I6667C166666CA166667C000I66CA003G6CC03IG67C0|53,2,0,0,0,,122,16600001666000066650001666000006650005166500116666015666651616666665066666500666650006660000051000006050000656000|57,06,0,0,0,12,122333,005000006600650665066516601665015166650666666016666650666666006666650066666001C0265006A2B60012AC15005C2A60012AC10|55,27,0.25,0,0,,121311,0006000000160000016500000665000016600001665000166650006666000166660016666601666665066666600666665000CCA00002CC000|56,2701,0.5,0,2,12325292D2,130312533722923B22D21F11,00030000003F00000010000001500000065000006I5000016600001I6L000066950006666000668660019669L006L6660000CC500002CC000|60,27,0,0,0,,122322,001600000166000006660001666650166666006666660166666506666660666666516666665666666506666650002C000000CA000002C0000|58,20,0,0,0,,133323,000650000066500001660B00266516B5B6606660665166516666660B666565166601616650016666000B66660000666A00026650000166000|59,276,0,0,1,1252,111311511711,066016506661665666666601666660068H665068IDG60163CI650102C060000CA000002C000000CA000002C000000CA000002C000000CA000|63,072,0.25,0,2,123253,130622722,0001000001666000066650016CCB6006CCCB5017CCC6016CCCB6017CCC60017CC600166666000166000005G50003F30I000IIIIF000IIIF00|61,12,-0.25,0,0,11,111322,0151500016665000666600006665000666600016665000666600016665000166500000C0000002A000000C0000002CCA0000CCC00002CC000|62,52,0.5,0,0,13,122322,06060150161616006666650166666006666650166666006666600066665001666500006650000020000000A00002A22C000CCCCA000CCCA00|66,520,0,0,2,1253,133333532720,00160000016600000666000166665016I6665166G6665666I6661668G660166666C0166667C066666C01666670066667A001527C000002CC0|64,58,0,0,0,,122322,00065000006650000166000166666016666660666B6656667666666CCB66166CB660167766006666650166666006666650166166000601500|65,820,-0.75,0,2,123253,123313533722,001600000166000006650006666650668I665168II66016IIG60006IG500066665001666600066B650006215000C0ACA002CCCC0002CCC000|69,180,0,0,1,113251,111311522711,001660000C667A00CB66CA0CB667CA16666CC166CB6CC667C66CB667B666666666666666666003IF00000IIF00003II00003III00003II000|67,2,-0.75,0,0,,133,01506000165660016666601666666066666650166660016666601666666066666650666665006666500061150000010000000600000006000|68,1,0,0,0,,122,00010000010510000666000006650000166000156655066666665666666566666665666666501666600065565001010100000500000010000|71,027,0.5,0,3,1353,330730,0000A000000C00002A2A2A00CA2CA0002ACA002C0A2A002C22C0000CCC000003000003IIG0001666600066665001666500066660000666500|70,069,0,0,3,1352,122311522,000CA0000CCCCA00C666CA0286687028666872B8G8I6CC666667AB66666AC686867CB6II66C266666C026666700C666CA00CCCCA0000CA000|72,06,0,0,0,12,111,000CA0000CCCCA00CB66CA026666702B6666C2B66666CC666667AB66666AC666667CB66666C2B6666C026666700CB66CA00CCCCA0000CA000|73,0,0,0,0,,122,01060100151615000165000016650016666650666666006666650066665061666516566660601666500066160000500500000500000060000|75,0,0,0,0,,111,00065000001600000166000006650016666661666666666666665666666506666650166666001666600166666006666650166166001500600|77,0142,0,0,3,1231527192B1D3,311533722922B11F21,000002CA0002CCC0002C66500CB66600CB66650CB66OO02B69OOF2B69OII2B69NIIFC69NIIF266OII02B6OII00C69NI002B6OIF00C69IF000|78,839,-0.75,0,1,1153,133322520711,00I000000HI500003G660000666600066665001666600366665F0GCCCCI017CCC6F0666CB606667C651666CB6016666650666665001666000|80,8,0,-0.25,0,,133,00000000000000000006600006666000666660166666616666666666666666666666666666666666660666666006666600000000000000000|79,60,0.25,0,0,12,233322,00010000001600000166000056660006666600167C650167CC65067CCC6017CCCB506CCCC6017CCCC501CCCC6007CCCB0007CCB0000166000|81,479,0,0,3,13,111333522732,00030000066660006666650166666066666661666666666666666050505100030000000F00000030000000A0000002000002AA000002A0000|83,968,0,0,2,113253,111311522622721,0001500000IIF0003IIIF000IIIIF0003IF00002CCA0000CCC0000CCCC00017C7A0016BB6500676660066B666016766651666666566666660|82,608,0,0,1,133352,533,000000CA00002CC003G6C2A0IG66HA03G66IC03G66IC00G668CF01668CI00668CI50168CI602BICI600CICI650C2CI6002CC00000CA000000|86,12,0,0,0,,111,2CC000002CC00000CCC0000166666016666660666666566666666666666666666666666666666666666666666516666660166666001666600|84,32,0,0,0,11,133233,001C7000067CCA006CCCCA06CCCCCA1666CCC16CCCC7C6CCCB6767CCCB66667CC666667C666166CB660667B66506666650066665000166000|85,02,0,0,0,,122332,2CA00002CCB500000666000016650000666500016665000666660016666500666665016666600666665016666600666660006666000016600|88,12,0,0,0,13,111330,0000CC00002CCC0002A2CA002CA2CA00A202CA0A020A00200A0000C0000016601660665066566656666666166666656665665066506500650|87,924,0,0,2,1231,122332,0000A000000C000000200002CAA000CCCCA160CCAII66000IIG65016II650168IG65066666600666660001666500016660000066500000650|90,1289,0,0,2,12315292B1D1,133320521723B20F33,02A000002D500002D650000D665000CG965002G666500D6666502G6L6650D6666652D66L9652G66668ACG6668C0CI66IC00CDIHC0002CCA00|89,129,-0.5,0,2,1252,121312521721,000A0000002A00002CCCA002CCCCA02CC6CCA06666650186G6G5066666601666665068G865006666600068660000666000006600000060000|91,08,0,0,0,13,132322,0002A000000CA00000CCA00002CC00000CCA00002CC00066CCB60166666616666665066666006666650666666066665151666500006600000|93,02,0,0,0,,133333,0CA00002CCB66002CB66650016666000666660066666501666665066666600666665016666600666665006666000066650000666000000600|92,062,0.25,0,3,3353,120333530733,030F00000IIF0000IIF00003IIF00003GC60000266B0001667B00067B65001B666A00766C60006C6660026B67A00167B50006B75000026500|94,279,0,0,1,1153,110312533,00665000166660006G866006666G606G666671666666A6666687B666666C66666G7A6G6666C1666G6CA16666CA01666CA002CCCA0000CCA00|96,027,0,0,3,133253,123522733,0000CC00000B67000CB66702B6666C2666667A66I666CB6II66C268II6C0B6IIG7A266IG6C026666CA0B6667C00C66CC000CCCC00002CC000|95,62,0,0,0,13,122,0CC0CCA02CC2CA001666600166666016666661666666666666666666666666666666666666616666660166666001666600016660000065000|97,423,0,0,2,12,133333732,0C0000002C00000CCC00002CCA0000B76000016650000666500006666660166668G066666I616666665166666601666665016666500066600|99,12,0,0,0,13,122332,000020000000A00000CCCA000CCCCA002CCCC000CCCC000066650001666000066650001665000166600016660006666001666600066650000|98,62,0,0,0,13,133322,00002CC00002CCC0000CCCA0165CCC01667CCA06665CC066665C0166665006666600666665016666600666660066665001665000065000000|100,0726,0,0.25,1,1132527191B2D1,333522711933A11B33D11E11F11,000000000166600016666001666660066666506IG6IG5IIIIIIIIJONIOOI16666662CB666CCCCCCCCCACCCCCCA4OOOOOO04OOOOO000000000|102,01,0,0,0,11,132311,0000016000016660006666501666660166666566667C616667CB666667C666666765167C666006CB76500166C600006665000016600000160|101,2,0,0,0,,122,00066500006665016666651666666066666651666666066666660666666501666660056666501616650066500006600000160000001500000|106,681,0,0,1,1151,332522733,000G000000IGC0000DICCC00CCCCC70CCCB66ACCB6667C666667B66667CC666CCC6B6CCC667CCB6666CB66666066666001665000065000000|103,860,0,0,1,1151,111211511611,000300000I0F3F000010000060515066666666666666666666666666666676767677CCCCCCCCCCCCCCB6666666CCCCCCCCCCCCCCC2CCCCCC0|104,538,0,0,2,1251,122322511711,0006000000660000066600006666000666660016666501666666186666656666666066666603IIIIII2CCCCCCA2CCCCCA0CCCCCC00CCCCCA0|109,8375,0,0,3,13335393B2D3,321530730933A32B32D22F33,000000F0000O0300009530F016663F036668F0I666690IG6666O3I66669KII6669O3IG666OKCCCCCCC0CCCCCCA0CCCCCA00CCCC0000CCC000|105,07,0,0,0,13,133,00666500066665006B676506CB666567C6666666676666667C6B6666CB666C66B666666666666666C6566C67B506766650066665000666000|107,70,0,0,0,11,133,006660000666650166666506666660666C666166CC66566C0C661660066566606662666666AC6666670C6666C02CB67CA00CCCCA000CCC000|112,068,0,0.25,3,13,130333522733,000000000661650166B666060160156006501650360066006501G5016006600B5015C06652A6666666666001660CB017A0016660000365000|108,068,0,0,2,1353,311533722,005665001666670166G68C066666HA666668CA66666HC6G6660CB666602A666600016660000666000008IF00002CCA0000CCCA00000CA0000|110,860,0.25,0,2,133253,122322533733,00010000001500000666500066660001666600166665006666650666666016666650168IIF003IIIF0002CCC0000CCC00002CCA0000CCC000|115,879,0,0,3,1352,321722,0066500008II50008CCD5008CCCD651CCCCB157CCCC516CCCCB567CCCC6667CCC66166CB66066666650666666016666600166660000665000|111,816,0,-0.75,1,123351,332522623722,03IIIII00IIIIII0IIIIIIF3IIIIII01666660066666502CCC660CCCCCB0CCCCCCA2CCCCCC02CCCCC00666665016666600666665000000000|113,180,-0.5,0,1,113152,122310532622722,000I000000II00003IIIF000IIII000IIIII006HG8D6017C6CB506CB7C6016C6C65017B7B5006C6C60017B7B5006C6C60017B7B5001C6C500|119,85,-0.5,0,0,12,322,0166650006666000666660016666501CCCCB507CCCCB01CCCCC506CCCC5006CCC500017B50000060000001000000050000001000000666000|114,6820,-0.25,0,3,13325393D3,312713933B22D33F22,03I016003ON15000JCC70003MCBC0003B67A000B9670002666C0006666A0016L67000B666A002666A0000B7A0000020000000A000002CC000|116,872,0,0,2,1151,111311511711,000000000105100005105000105100000000006666665186666606IG666518I666606IG6665166666606666665066666500666650CCCCCCCA|122,0253,0,0,3,1333537393B3D3,530730B33D30E33F30,04OI00004ONG0004OOI6002CEN6500CCEG650166B660066JCCA016IOCA0018JOO0001IOO60000JK1600000016000000660000001600000015|117,10,0,0,0,12,,0060000066500001660000066C650066B675016B7CCA0027CB60006C67A0017BCC0007B7B660077B66500BC66500001660000066500001500|118,670,0,0,1,113151,111311511622722,0000C0000002A000000I0006IIII6016II666166I6G65666666616666665CCCCCCC0CCCCCCA2CCCCCA0CCCCCC006666650166665006666600|125,8139,0,0,2,12325192B1D2,112312511711911B11D11F11,000004K000001600000065000066660003IGG500066660OOOOOOL6666666666666656666GGG16666665CCCCCCC2CCCCCCA2CCCCCCIIIIIIIF|120,3061,0,0,2,12315292B2D2,311511711911B11D11E12F11,000000000020000000A000000CA000002CA00002CC00000CCC00002CCA0002CCCA0000200003IIIIII00OOOOO066666666666666666666665|121,0687,0,0,1,1132527391B2D1,322513722A33B22D12E20,000650000C667A00CB66CA0CE669CA2COLOMC0CEOOOCA1CEMOCB06CEECB5H66L667I7BO66C8G7CMCC6IG66666I3G6666I0IIIIIIF03IIII00|128,6038,0,0,2,12315372B3,133333532722B33F12,00000000OOOOO010040001500C00163G866665IGI6650II6G6503II6650066666001CCCC5002CCCA00016650000000K000000000066666600|123,83,0,0,0,12,333,000001602CC517602CCB67500CB666000C66600006660000667A000667CA506652C166650CA166500C01B5002A0B600020015000000100000|124,1893,0,0,3,135393D3,723F33,0000006500006B600007CB5001CICA001CENB001CCOH500CCDH5067CCCA017B7CB00666CB000667B000866600068660001686500065050000|132,3809,0,0.25,1,1131517191B1D1,311521613711922B21D21E11,00000002CCCCCCCOB6B6B6B76767676L6B6B6B96767676B6B6B6BCBCBCBCIIIIIIIIIIIIIIGIONIIONIJEIIJEI0MK00MK04O004O000000000|127,1938,0,-0.25,1,11315191B1D1,133312612722912B11D33E23F32,0000000000000000006665000I6IGF003G8I8003I6IGI03DG8G8G6666666L66666697C667C6CECCCECACMA0CMA0CA00CA0000000000000000|126,0938,0,-0.5,1,11325291B2D2,122312522733911B22D12F33,0000000000040000016660003I6II000IG8IF00G86IIF1666666666B7766L66B76696B666B66EB66EB5CM667MA0CA00CA0000000000000000|135,9180,0,0,1,11315191B1D1,123313521633711923B13D21E22F11,01660000066500004OO2CC00665A0C0166202A0160A0C01667CCA1666CCC06667CCA1666CCC06667CCA3IIIIII0B668G85C6I6I8GCB8G1560|130,1893,0,0,1,1132517292B1D2,123323512733912B12D11F21,010000000I0000016600000LO7CCCA49LA0000LO6CCCCO9L66669LO6666666666667CCCCCCC6666666C8I668I76HG66HG53D003D00IF00IF0|129,2938,0,0.25,1,11325191B2D1,122330522733913B11D12F22,00000000001666000038I50000GIG0000I8I5000IGIG0166666516666665B66667C266667CAB6667EMBCC66COC7OB67EMACC002CA000000A0|138,983,0,0.25,1,113252,322533633721,0000000000010000002A000006665000IG8I0003IGIF003II8IF06GDCII567CCCC6767CCC66667CC6666B7C6B607500750160016000000000|133,9810,0,-0.5,2,13337393D3,730F33,0000000002600000000000002A0600002020000300F0000F03F0068F016573A3GD260F5MOK15010OOK6A25070B1C5007B0000000000000000|131,197,0,-0.5,1,1151,122322522733,0000000007A00000150000006000000153IF00061666001566660060166516501666666666666666665BB666662C0002C0000000000000000|141,0217,0,-0.75,3,1333517293B3D1,323521712922A23B33D22F22,0000F000015IF00026I6F002BI68F00CI668F0CI6668F2D66668FCBOO7B0CC9OLC52CBOO7B0CC9OL6500LOO6CA04666CC2CCCCCCC00000000|136,0698,0,0.25,1,1131517191B1D1,112311523711922B11D12E11F21,00000000000666500066665001666609O6666569L666616O6666669L6666OOO66666CCCCCCC7DCCCDCBDICCDICCJHCCJHA3I003I003000300|134,0172,0,0,3,1331537193B2D3,123333522733911B23D21F11,00020000152C000067BC00017B6C0007B66C002B666C02B6666C2B8I6OLC08IG9O501II6OL008IG9L501II666008IG66501666660OOOOOOOK|144,209,0,0,1,1151,121311511711,00000A000000C0000002C000000CC000002CC0066667001666600166666006666650686666516G6666068G666566I6666668G666600000000|139,8194,0,0,2,11315192B2D1,111311511711911D11E21F11,00020000000A000000CA0000KIIF40003II0002AINFC00CDJICA0CCIIHCA2CDIICC16666666666666666666666666OL666669O666666OL665|137,0739,0,0,3,13315393D3,123311522722922B11D11F11,00020000000A0000002000000C7A0000B66A00018I600006IG500017C60000C67A000B666C02B6OL6C2689O86716GOLG60689O865CCCCCCCA|147,98,0,0,0,,111311,000CA00000B6A0002666700B66666A66666665666666506666650166666006666650166666006666650166666006666651666666666666665|142,8195,0,0,3,13325393B2D3,633B22E33F11,0001A0000005000000100000005000001LB00001O7B0006O67B506CB6CB52B6BB6C0C67C67A2B8II6C2C6IIG7CCB8II6CCB6IIG6CC68II67A|140,189,0,0,2,123252,122322611711,0006500000665000166660002CCC0000DCDA00066665016666660166666002HDCH000CCCCA06666666566666650DHIHIA02IDIDH00CCIHCA0|150,0361,0,0.25,3,135393,133533933D33,00000000000500000010000000500053F65I055I668F516G66G60666666516666660666B66529LCBO70B67C66A06666650166666000000000|146,8043,0,0,3,1232527293B2D3,730E30F10,0006500015DIA603IA40DI03JAKEI00AE44AA1602C016IJOCEOIF224E22005C97A50657C5650IB11DF0008I50000530500000000006666660|143,728,0,0,2,123251,123311533623711,000IF000003I000003II00003III00018G660006666500666665066666651666666166666667B666667CCB666CCCCCCCCCCCCCCCCCCCCCCCA|148,834,0,0.25,1,123251,333533633722,000000000CC66500CCB6650CCB66652CB66663II667CC3IG66CC03IG6CC003I67C000IG6CA000I67A0000I7A00000GA000000500000000000|145,076,0,0,2,133253,121321522622723,016665001666600IG6668F3066663F3G6668F00666600006660000065000000I000000II0000CCCCC00CCCCCA02CB67C00CCCCCC02CCCCCA0|155,145,-0.5,0,2,12,122333522733,00166000016660001668G0006668G006666650166666001666600066665000666500016500000C00000020000000A0000002000002CA00000|152,0,0,0,0,,111,00010000001600000666500066665001666600066665006666650166666006666650166666016666661666666666666666666666600065000|149,01,0,0,0,11,111,0CA00CA0CCCCCCA2CCCCCC1667C666666CB666667C666666CB665667C665166CB660667C665166CB660667C665166CB660667C665166CB660|158,79,0,0,0,13,,000000A000000152A0000BA00002C000067C0000B7C00001CC500106C6001766B5006666A006665000166700A02C6602A0C66000001600000|156,68,0,0,0,11,130311,006665000166600006665000666650016BB600067C650006765000666650166CB66166CCB66667CC665667C66507BCBC501C66C5001601600|151,183,0,0,3,1353,733,0000002000000B60000016000003G000053F000063F000018F00016DF00017CD60017CCC50067CB000167C500066CB000067B000006600000|161,810,0,0,2,123253,133311730,IF000000F06650F0G6666I00G666F006G66G0016G6G60066GG65016666600B6666A02B666C00BB667A007CHC5001CBCB00017H60000166000|159,098,0,0,3,13,132333532732,000008CA00036HC00036000000G00000015000000600001665000665600066615000666600006665000166600001665000066600000660000|154,068,0,0,3,53,330,00000100000006000000160000016500001665003B60000016C0003B7060001621500B7AC600172A60026C26A0HB5C6A03F1660000016A000|164,8109,0,0,3,12335292B2D2,130312630711932B12F21,3IF00IF3II003IFII2CC3IIFCCCC0I0CB66C002B9L6C02B6O66A0C69L67A2B67B6A0C6676C00C6667A00CB6CA006CCCB00666666016666650|162,089,-0.25,0,3,13,122322522722,0016500006666000166660016666500666660016666500666660006666000066600000660000016500000II000002CF00000CC000000I0000|157,0398,-0.5,0,1,11315192B1D1,312532721933B11D32F11,3IIIIIF02CCCCA00CCCCM002CCCEA00B6697000B697000026A000001500000C6C0000CB9M000C669C0026669A006666M0016666503IIIIIF0|167,39,0,0,0,13,122333,00CC00002B67A002B667A00B666700B666670266666A0B666670266666A026666A00C666CAA0C66CCC002CACCA00000CCA00000CC000000C0|165,98,0,-0.25,0,11,111311,0000000000000002C000CC2CCCCCCCCCCBCCCB6666666666666666667666666666666666666666666666666666CCCBCCCA000000000000000|170,6180,0,0,3,133393B3,933,000002A000002CA00003CCA0003ICC00018IC000168I000666800066660001666000166600016660000L660000OL600004OL000009K000000|168,2318,0,0,1,1131527291B1D3,111330511733922B11D32E11,6666000166650006666IF016668I006666IHCB6668ICC6666IHCB6668ICC6666IHCB6668ICC9OOOIHCA0JOOOCC00OOOMCA000CCCC0002OOOK|173,189,0,0,3,133353,333733,0650065066506656015601650615066015601666616661667B660007H500001CC00003ICC0003IFCC003IF0CC00IF00CA03F000C00F0000A0|163,83,0,-0.75,0,11,111,166666606666665B666666C6666667B666666C6666667B666666C6666667B666666C6666667B666666C6666667CCCCCCCACCCCCCA00000000|171,108,0,0,3,1333,,00000115000006600000665000066500006650000665000066600006650000G6500003G50000CIF0000CCF00002CC00000CC000002C000000|176,19,0,0,0,13,121332,06000000670000066C0000166A0000666A0001666A0006666A0016667A00A06670020166700A06667020166660A06666620166666A0166665|166,8452,0,0,1,115192,133333533723933B23D33F22,006650001676600167C6650667B6656IG666618I666066666601666665066O6665669O66665166B660066CB000067B5000016650000165000|174,78,0,0,0,13,,002C000002C000002C000002CC00002CCA0002CCC50002CB650002A6650002066500000665000006650000066500001665000006600000060|179,1,0,0,0,,121,00166000016660001666600160066006500650165016006651650166666501666665016666616666665666666616665000666000016500000|169,91,0,0,0,12,122,01666600066665001666600066665001666600066665001666600066665016666661666666667CCCC666CCCCB666CCCB65666666506666650|177,07,0,-0.5,0,11,111311,00000002CC66000CCB65002CB660006666A001666600066666001666666066666661666666666666667CCCCCCCCCCCCCCA000000000000000|182,3,0,0,0,,132,00065000001100000065000001600000666500016660000065000001600060065016601601665065065601601506565650066665000166000|172,034,0.25,0,1,113151,322511632711,00665000036800000667CA00166CCA00667CC00166CCA00667CC00666CCA066IHCC0166HCIF3I67CDF0II8CCD00IIICC0000IIC00000IF000|180,10,-0.75,0,0,,130311,00160000010600001CCB0002B66C00167C6601667666066666651666666066666651666666066666651666666076666651666666016666600|185,39,0,0,0,,120,01500600060015000101000016660051666606066665166B66B65676676516666660166666001666600050005001000100015060000101000|175,07,0,0,0,13,111330,002CC0000200C00020002000A000A0076667506B666B51C6667B07B666C516666666666666666666667CCCCCCCCCCCCCCCCCCCCCC2CCCCCC0|183,809,0,0,1,113252,113313533,000000C002CCC220CB67CCACB666C02B6866C2B66G67AC666G672BIG6I6AC686G672B6GIG6A266886C0C66G6C00C666CA00CCCCA0002CC000|188,801,0,0,1,113252,111320533623,00IIII003IIIIIF166666I0666668F077C6BI067CCC8FC67C6BD2BCCCC7A27CCCBD01C66C5F066I6630666666606666610166665000666000|178,8954,0,0,1,115191D1,111332511732922B33D11F32,002BC00001666000166660026B6B700B6666A016OOL60B69IJ66AB68I66A066IG650166666A26666670B66666A26666670B66666A2C0CA2C0|186,8910,0,0,1,11325391B2D3,123321530932B21D20E23,F00OK03I00OOK03F16666031666660G7CCCC637BCCBC8GC7CC7BI7BCCBC8G7CCCC6I6666668G666666F667C665166CB660166666001666600|191,69,0,0,0,11,112,00166000076675006B6B6507B6B66517B6666176C6B6C76B766666667666676B766666667661666676076666650B6666A0067665000166000|181,192,0,0,2,1252,111511,0003F000003I00001666600166666016666660666666516666661666666667CCCC6667CCC6666CCCB66666766616666660166666001666600|189,890,0.25,0,3,133153,311622711,0016600001CCB0001CCCB001DIIIB007IIIH501CIIHB007DGIB5007IIC50016CB60006666500666665016666601666666066CCB65167CC660|194,9134,0,0,2,12325292B2D2,133323523721930B30D22F22,002CA00000CCA0000CCC00000CCA00002CA00000150000036F0000I66I003D666II4NG668IK6OIIIO6166NJL6516666650066660000165000|184,84,0,0,0,13,122,002CC0000C667A00B667CA0B6667CA16CB67626CC6667B7CB666C67B66B7B6667CBC6666CC716667C60BCB67BA0CCB66A00CB67A0002CC000|192,0312,0,0,2,12527393D3,D33,4K000000JO000003JOO0003IOL5000II660003IB65000HCB60000CC650500CC6015002C506A002B00C0000A005000050IF000000000000650|196,783,-0.5,0,3,133353,323530723,001660000166600015006000500060020001500A0006002A00150CCA00602C702B50CCA2CB03CC0CC50IIF0C600IF001500I000603II00150|187,4309,-0.75,0,3,13335393D3,311712911B22D23F33,000I00000003F00000I000000000F0000003000667NF006667B006B6B7L06B66B7K167C76E066CB67K176676E017676E501666C500166E000|195,1,0,0,0,,133,06601650666166566666666666666666666666666666666666665666666516666660166666001666600016660000166000001600000000000|199,02,0.25,0,0,12,122232312,0000060000066500006660000666500066665001666500B666650CB666502C66CA00CB7CCC02C7CCCA02CCCC000CCCC0002CCA0000CA00000|190,80,0,0,0,13,322,000C0000002A000002CA00000CA000000600000CCCC0002CCCA000C6CC0002B67A000166C0000666000016650000666000016650000666000|198,1580,0.25,0,1,11315191B1D1,320511733923B33D11F33,000CA00000B6A0000B96A0002OOM0000COMA0002B6C0002CDCA000CCHCA00CCIHCA06IIIIG516IIIG6068III65068II650166665000666500|202,0,0,0,0,,133,01001000050150006506500050160000016600001665000666660016666605166660600665066016600650160005006500100150000001000|193,7089,0,0,2,12315292D2,122533611D23E11,0665665017B6C6067CCCC666CCCCB667CCCC667CCCCC66CEDECB67CDICC66CDONCB67DINIC666DHIB6666CCB66167CC660166666000065000|200,06,0,0,0,12,130332,0000CA00000CCC0000CBCC000CC76500CB66650CB7B660CC7B665CB6B665CC7B6662B6B6660CC666602C6666002B666000C66600000650000|205,78,0,0,0,11,,0000C6600067C6600667C6506667C6066667C56666B7C1667B67AB677665CB6C6661CBB66606CB666516CB665066CB650166CB000167A0000|197,89,0,0,0,11,111211,CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC67B76C666C6B7B667B76C666C6B7B667B76C666C6B7B6676767666666666666666666666666B7BCBC6A|204,5860,0,0,2,12325292B2,130322530930B11E23,0000F165169NO667B6NJL66CB9IO667C68JL65CB6IO662B68IL607B6IJ651CB6I6602C68G650CC6I6601C68G6507B6I6601CB506501500000|206,98,0,0,0,12,122332,0000000000000000000000007A00000CB66670B666667C666666A16666670666666A06666670166166A061561500000000000000000000000|201,8193,0,0.25,2,11325192B1D3,312533620711933A11B12D33E20F11,000000000006667002CCCCA017CCCC04OCC6CA4OMC67C0OOCC7CA667CCCC6667CCCC6666667BIG66IGB88668860GF00GF03I003I000000000|207,67,0.5,0,0,13,112,002CC000001600002C67C0020165200A1660002B666A0016666000BCB7A0017666000666600006665000066500001660000016000002CA000|210,8790,0,0,3,135393D3,,000000A0000007A000003CA00003I500003I000403I000CCDI000C68I000266IA004B6670002666E000B6670001667A0006CCA00000400000|203,39,0,0,0,12,133320,2A000000200000000000000160000016600000765000016665000666666000066662CC2A66600221665000A66600A21665000A66500021650|209,06,0,0,0,,122323,016500001665000166650026666000B6666650666666616666665666666606666665166666501666650016666000166500000200000CCC000|214,790,0,0,2,1153,121333511,006500006660000B6666503I666660II666660IG666662666666516666660166666501666660CC66660CCCB6652CCCCCA0CCCCCC00CCCCC00|212,891,0,0,3,133152,130310520,002CC0000B8G6A00B6666A0B66I66A1666B6626666G67D666686CGG666GHB8B6668C66G6667166B6660B68G66A0B6666A00B6I6A0002CC000|217,290,0,0,1,1151,123312522713,00055000100501005065050116661005CCCA50066B650168786611GGBGG1088788501G6B6G006676650166B66016676660566B65510156010|215,948,0,0.5,2,1152,111511,0000000000000005000000150000006A0000017CA2CC06IIHCCCBIIICCCC6IIHCCCB666666666666666666666666666665A00000A00000000|220,34,0,-0.25,0,11,122333,00000000000000000006700006666000166660016666500666665016666602CB66652CCCB66CCCCCC67C0CCC00000CC000000000000000000|211,803,0,0,3,1353,130211322533611,006500006666500666665016666650766CC601B67CBII7B7CC63GCCCCB5I7CCCC63GCCCCB5I7CCCC63GCCCCBII7CCCC601CCCCB5016666500|218,20,0,0,0,,111,0000C000000C000000CA001666666666666666666666666666666666666666666666666666616666660666666516666660666666506565650|223,4389,0,0,2,11325291D1,122322523711922B22D22F11,16500001688I000666I00016650000667A000167CA00066CCA00167CCA00667CCA00667CCC016666660066666600510015040F0010ONI0000|213,0768,0,0,2,125191D1,111311521711911B11D11F11,00065000000F000001660000666O5006669L00166666016666650666666516666660666666566666665003I0000CCCCCA0CCCCCCACCCCCCCA|221,709,0,-0.75,2,,133333533732,021600001B665006C6665017666665666666656666666166666656666666166666650666666016F066F068011800600510015050500000000|226,758,0,0,3,13,133322533732,0000065000017B000067C500066C6500666665066666616666667B666666C8666667BI66666B8I66665066666600166665000006600000015|216,39,0,0,0,13,130330,00000650050000006500005660000116600507665166666666660666666506666660166666501666660017AB65006C2B50017AC6000622150|224,086,0,0,1,123151,232333533711,00050000006500006665100186665006I6G600666G6507B8IG667CBII676CCDIG7B5CCDG7A62CCCCC00CCCCCA02CCCCC0000CA000000A0000|229,8391,0,0,2,11325291B2D2,111312732911B11F22,000IFIF000G6G6F0036668000G6G6F000989500016160000OKOK02CB6G6F2DCB666HDDC6668CCHB666HCCC6668CCCB666FCCB6G6F0CAIFIF0|219,493,0,0,2,12,133311522722,0000166016616661C6666667B666666C666666666666666668G606668CI00668CCG00168CD50066ID60016666500166650001666000016500|227,2086,0,0,3,93,,20000002EF000004I0000003G0000001C00000F2C65000026650000666500016675000667C500067CB50007CB500007B50000065000000500|232,38,0,-0.75,0,12,111,666666656666666166666606666B651666C660B6676652667B662B66B665A66C666216C6660CCC666502B6666006666650066666000000000|222,250,0,0,3,133353,530730,00002000000CC50000CCB00003HC6000IICA0003II6000DIIG500CIIG6502CCG6602CC666502CB66600661666001000165000001500000050|230,860,0,0,2,123152,132322511611,000CA0000CCCCA01CCCCCC167CCCCC6667CCCB6667CCC6666CCCB6666CDI6666DIIG6668III6666IIIF6668IIF1666III00668I0000160000|235,3690,0,-0.5,3,13335393B3D3,311511711B22D23E22F22,000000000000040000004K00000000000040000000000IIIIIIIHCCCMCCC2CEMCCC1C9O7C7B66666666666666666666665000000000000000|225,0837,-0.5,0,1,11325191B2D1,111312511712911B11D11F11,000I0000003F000000I0000CCDHCC00IIIII00166665006666B001666C5006667B001666B500666750016L9B000196M5000O9LE0001666500|233,8092,0,0,2,135192D2,733D30,00L500004OB50004OBGA000OBICA00OBI7C501BI7CB506I7CCB506CCCB6F0CCCC6800CCC66I0066668F006666I0006668F000668F000016F0|238,0,0,0,0,,133,00015000006660000666660066666606666661666666066666661666666666666666666666666666665666666616666651666500065000000|228,2068,0,0,2,12315191B2D1,122333533711922B30D33E22F21,0000065000001600OO01660OOK06650OO06665000166600CCCB600HCDCF0687DIC668GCDHB66I7CCC66IG7CCC68I6CCCB6666666616666660|236,0761,0,0,1,113192B2D1,333922B32D12F22,26010000B70500016C1000066A5000G67B000366OOL7A069OO6C0169O66C6666667B666666C13I136506I05G6503F10G500F05I6000010000|240,8190,0,0,2,12325292B1D2,111311522733911B33D11,0000CA0002CCCA000CCCC000C666F00C6666F026666600L666680O6I666FOL666684O6666650B666660C6666682B66666F366666803IIIII0|231,1308,0,0,3,1333537393B3D3,322522722921B22D23E22F23,3F000003I000000IF000000F04MC02302OCCCAG6EOCCA302OCCCAF0EMC0230000000F00000130166505F16666630666665F06665630016005|243,830,0,0,3,133353,530730,0000650000B660000CB650002C665002CC66000IIB65003IF66502IH065003I006000C00050020001000A000102A000067C00015502A00000|234,70,0,0,0,11,111322,00010000001600000166000016660001666600166666016666661666666666666666666666666666667CCCCCCC2CCCCCC02CCCCC002CCCC00|241,718,0,0,1,133153,330,00150000016500001665000166650016666F016666IA06666ICA0666IHCA066IHCCA06IHCCC00IHCCC000ICCC0000CCC00000CC000000C000|246,798,0,0,3,133353,330530633,0016600001IIG0001HCCG006ICCDG01HCCCD61HCCCCG58CCCCD66HCCCCG68CCCCG66HCCCD661ICCI6651IIG66501666650016665000066500|237,439,0,0,3,53,111332511722,000002C0000CCCA02CCCC03HCCA000IC00000000000003CCCCCCAHCCCCCC36666665G66666636666665G66666636666665G6666663G666660|244,8513,0,0,3,1331527293B1D2,333E30,3IICDII3IG666III666668IGOL6OLIGO6669LI9666698BO6669LC6O6G9L7B766676C6CCCCB717BCBC60B7B6C6A067CC6500B666A000CCC000|249,895,0,0,3,1352,323733,0050000007C000017C00003HC60000ICBCCC60267CC760167CBB50C67C7602BC66650B666B600666665015AI6700620C6A010C20500520A10|239,8026,0,0,3,135393D3,311711B22F22,000040000000K006666L660666N6600CCDIC500CCCC5000CCC50001CC500001C5000001500000060000001500000060000001500000666500|247,81,0,0,0,13,,00000005000005600000650000666500066650016665001666600166B6501CC665017CC65007CCB6001CCC60006CCB00006C6000006600000|253,2,0,0,0,,133,00166000016660006666600660666000066660006666600166665000666000016650006666000116650000666600166665066660601666000|242,4390,0,0,3,13537393B3,111311733922B11F20,000003F0000030F00000K300000OKF00004O300000OKF00000030000000F16666530666660FC6666732B6667AFC6666C32B6667DFB666674K|250,029,0,0,3,13,,000002A0000037A0000187A0001687000166500018G600018I600018I600018I600036I600028660000C8600002C800002CC00000CC000000|256,81,0.5,0,0,12,121311,0002C000000A000000200000166500066666000CCCCA002CCCC000CCCCA002CCCC00066665001666500066660001666500066660000666500|245,20,0,-0.25,0,12,133332,000000000000000016650001000150267CB6CCC67C67CCB6C6BC2C6666602B666660061505005560100110005000000000000000000000000|252,980,0,0,2,1253,133332533,0016600006G6650068666506666665666668G16I666G668I666668IG666668G6666068666651666665016666500CCCCC002CCCCC00CCCCCA0|258,89,0,0.25,0,13,130323,000000000000020000000000C0005006CA0151667A150B665666A66666600666660017666C002B66CC02B550000C50000021000000AA00000|248,2,0,0,0,,133,00000650000066500001665000166600006665000166600016665001666506666660666666066666601666665066666000666500006600000|255,2639,0,0,1,1132527292B2D2,323511711911B11D11E11F12,016016001661660066666500696650016OL600069OL50015OO600004O000000OK000004O000000OK00002CCC0002CCCCA0ICHCHDFIIIIIIIF|251,9806,0,0,3,13335393D3,133322520733933B23D33F23,006000000CB0000ICC50003HCB000000650000015650501666665066CB660167C665066CB660167CB500166B6000066500000KF00000OIF00|261,3,0,0,0,,111,00501000015050000666500016650000666000016650000666000066660001666600166665006666650666666016666661666666566666660|259,892,0,0,2,1252,111333521732,0002C2C0002CB670CCCB660B6CB665H66B6661B66666AIG666673I666670366667A0II666673DG6666A0B6666700CCB6600000B6000002C00|254,205,0,0,3,133352,130333533720,02AA0000C0C000011660000666F00006680000666I00002B800002B60IF0266066I2650666IB5017B6H6017A68B666A16F666A0656CCA1650|264,16,0,0,0,13,122333,002CC0000CCCA0102CCA0052CCC0160CCC06650000666000066650006666CC016667CC066662CA166602CA666500016650000665000016000|262,08,0,0,0,12,133322,000060000166660016666601666666166CCB6566CCCB6167CCCB067CCCC066CCCC0167CCC00167CC00066CC000166C0000166000001600000|257,806,0,0,2,11,112330520720,0150000066000000B600000B7500007B6506606666666166666651666666066666601666665016666600160666002F0F2A00A0I0200203F0A|266,901,0,0,1,1151,,16666661666666666666666666G66666GBBG66667C66666CCCB666GCCBG666CCCB6666CCB6666GCBG66666B66666676666666666616666660|260,38,0,0,0,11,110220,0000A000000C2CC00CCC665006CB66002CCCCA0066666001BCC7A027CCCC01CCCCCB66666666666666666666662CCCCCCB26C7B7B66666665|268,1907,0,0,2,12325293B3D1,511721930B30D10F11,00044000004KK00000040006666F008IIIG001IIIIG00666665016666665666665016666500166660002CCC0000C32000023FC0000CCCA000|267,6710,0,0,3,135373,,000000M000000LC00000J6K0000NOK00006IF000066K0000CB500006C500007B500006C500007B500006C50000I6500001I5000001F000000|263,9803,0,0.25,2,1232527392B3D2,333533722933A22B32D33E22F33,00000000004OK00004OOK000COOO002BCCEK01CC7CCA0167CCCA06667CCA066666CA016666600II666003II00003IIF0003III0000IIIF000|270,6820,0,0,1,1131517191B1D1,311511611911D11E11,OOOOOOOLOOOOOOL6CCCCCB67CBOCC66CC9MCB67CCCCC66CCCCDG67CCCDI66DICDIG68IIIII66IIIIIG68IIIII66IIIIIG6666666666666665|269,83,0,0,0,13,111320,00CACA200CCCCA002CCCC000CAACA000A20A00A00A00000000001666666666666665666666506666650066665000065000006600000666500|265,38,0,0,0,13,,00000060000007600000675000066C000066700006670000B6700006B5000066A0000665000066500002B500002B500002C000000C0000000|273,398,0,-0.5,1,1151,322722,000000000000000000000000000000CCC02CCC687C687B6IAB8GA6672685166AB660B6A0B6A02000000000000000000000000000000000000|272,10,0,0,0,11,133,00666500167B6601C6CCB617CCCCC66CCCCCB66CCCCC666CCCB6667CCC65167CC660666666516666660666666506666650166666006666650|271,0697,0,0,2,3292,122322533733922B21D33F33,00IF00000I00000185000016750000G6B00010G66666506666660166666501666660066666501666660015026600600C650150CA600O04K4K|275,4,-0.75,0,0,,133,00155000066600006666000666650066666651666666016666650666665006666600166666001666650066666000666650016650000150000|279,89,0,0,0,13,330,001660000651600060000006500010100000505000015100000005000010600000116500165C65006C2B60067A2B5016C0C6506C02B5017A0|274,8210,0,0,2,12315292B1D2,133322530612E22,000CA00006CCB501CCMCDG0CCEMDIA7ICCDIH6DIHCCMB7IIMCEM67DOCCC667CMCC66666666666666665666666516666660166666000666500|278,90,0,0,0,12,123311,0006500000665000166660066666656667B6656666B6506666B5016666600666665006666A000166C0000002A000000C0000002A000000000|277,10,0,0,0,12,333,000C000000CA2002CCCCCA0CBCCBCAC66766726666667B666666C6666667B666666AB66666A066666A0066665000666500006650000010000|281,106,0,0.25,1,113351,332611,00000000065066016656660666666616666667C77C666CCCCCCCCCCCCCCCICCDCCC3IHII6653I8G6650CBCB65000666500006650000015000|285,079,0,0,1,113151,111311511611,0006500000665000066650006666500666665016666601666666166666666B7676B5CCCCCCA2CCCCCC0CCDICCA2CDIICC0CCIIHCA2CDIICC0|280,79,0,0,0,12,120330,06C00000B7A0000167A000B66CA02C066C00C0066667001666650166666516666661566666511001660050061500506060000101000000100|284,95,0,-0.25,0,12,321,0000000000000000110000006666650666666016666661CCB6666BC766667CCB666666666660666CB65166666506166160000000000000000|288,3106,0,0.25,1,1131527191B1D1,310522611711911B20D22E22F11,00000000000030003500I000600150016016500IF0II008G02IA06662CCA16G5DIH06862IIA16G5CIC06662CCA1665CCC06662CCAOOOOOOOK|283,839,0,0,3,1353,133322533721,1660000066I00001665000066I000016650000666500016666000CB666502C666650CCCCCC02CACCCA02A0CCA105000516666666666666660|287,42,0.25,0,0,12,323,011000000660000066600001666500066660A00666620016667A006666C0006667A001666C00CC667A002CBC20000CCCA00002CC000000CA0|291,3958,0,0,1,11315192D2,122312512722922B11D33,016ML600669O66586696686666L6666GCCCBG667CCC6686CCCB8687CCC861666666016G6G6000666500016G6000066650001G6G0000666500|286,93,0,0,0,13,,016000000A000000200000020000000A00000020000000A00000020000000C00000022000001AC0006175C00665B0CCCA6650006615000060|290,438,0,0,3,1353,130333522733,001660000668B5006666B0016667B006666C5016668B006666I50066665002A65C020C222A2A2AAAC0ACA220CA000AA0000000A000CA002A0|294,590,-0.5,0,1,123152,111311511711,0060000006650000166500006665000166600006665000166600006665000166600006665000IIIIF003IIII002CCCCC00CCCCCA02CCCCC00|289,0678,0,0.25,1,125292D2,312512722B11D33F22,000000000600000065000006600000168000046668660166GGG6046686650L66666046666650175666006C2B68017AC60006CCB5000000000|293,7,0,0,0,,110,00600065066666601666660065006501600160166666506500650160016006500650666666016001600650065016666601666665065001500|297,089,0.25,0,3,1353,111311511711,000CA00000C2A0000C02A00020020000C02A00666666516666660666G665166IG660668I66516686660666G66516686660666666506666650|292,80,0,0,0,13,122333,0100000005000002B500002C60000006500000165000006600015166666606666660166666501666660016516600660615010510100A22A0A|296,2,0.25,0,0,,130,00600000065000006650000166000001600000665500006660050016011000166550001601000165050015601000016150000666000006600|299,389,-0.25,0,3,1352,111311511730,000IF00000F300001666600166C65006B7CB00176CC5006B76B00176B75006B76B00176B75006B76B00176B75006B76B00166665000I03000|295,520,0,0,2,1151,132532,02C12C002CB6CC02B6666C0C66667ACB6666CCB66G66CC66IG67C668I667C66IG67CB66666C2B6666C0C66667A0BB66BA00CB7CA0002CC000|298,690,0.25,0,1,1151,110311510711,3IIIIIF01B66660076666501B6666007666B501B6676006666B000766B500077B50002CCA0000666000016660000666500066660001666500|302,18,0,0,0,11,111311,00166000066665006666650666666566601666660016666500666660016666500666660016666500667CC002CCCCA00CCCCC002CCCCA00CCA|301,81,0,0.5,0,11,111,00000000000000066666666666666666CBCB666CCCCB667CCCC666CCCCB666CCCB6667CCC66667CC666667C66666666666666666600000000|305,893,0,0,3,133353,333730,0000700000067000006650000665000066600001666500066060002600600F0000503F000100IF0005000I0060003I0652CCCCCCCCCCCCCCA|300,0213,0,0,2,1333537393B2D3,333723E20F33,00000OK02K00CEK4OA0GG72C6F18IFIII0CC8367A17C02CC0CB006650O000CK010000L0650000505000010600000615000015000000600000|304,78,0,0,0,,111,000650001666500066666506666665166666606666666B66666676666666B7666667CB666662A166665606656616166065016651600656065|308,07,0,0,0,12,121322,0006000000660000016500000CC00000666000166665016666650667B6606676B661667B6656667B661667B665166C6650666666001666500|303,80,0.25,0,0,13,111322,000CA00000CCA0000B670002B667A02C666CA0C6666C02B6667A026666A02B6667A0C6666C02C6667A02B667A002B67A0002CCA00002CA000|307,8394,0,-0.25,1,1232517191B1D1,111311511712912B11D21E12F22,000000000000000016666652BC6CCC2C7C7CCACBC6CCC66666669OOOOOOO666666668I668I66GG66GG5I8F0I8F0IF00IF0000000000000000|310,70,0,0,0,12,122312,A200A20C0A020A2CC00AC2ACA02CCA0CCCCCA002CCC5000076650066666066666651666666666666666666666606666665016666600066665|306,087,0,0,1,123251,113333513,0066600016B765017666B50777BBB0666C66617CCB7C567666B61667B67566BC7663777BBBFI7666B80I6666I00IG68IF03IIIIF000III000|312,984,0,-0.25,1,113151,111311511711,000000000000000002CC00000CCC0000CCCA000CCCCA00666IIF01668II016666II166666II666666IG666668I6666668F000000000000000|311,75,0,0,0,,123323,06600000666006516660661676515017B60100676656006666560066665606666615651665615016616606666565166651616665015166000|309,9168,0,-0.25,2,11325291B2D2,332510732B23D23E23F33,00000000000000000500000060000007CA02C03DCB6CA02CCCCA002CCCA0167CC66196IIG966L8II6L6663I16616000160000000000000000|315,3298,0,0,1,11315191B1D1,933,16666661666666666666I666OOOII69OOLIIIOOOL8IIIL6L66IIGB6666IDCCCCCCCCCCCCCCC66666666666666666666666666666616666660|313,381,0,0.25,1,113251,322512613711,0000000000002F000000C0000CCCC0006676A00667B70IIIIIII3IIIIIIFCCCCCCC0CCCCCCB76767666666666666666666666666600000000|318,06,0,0,0,13,,0000165000066650001506500160060006501500160160006666000666600066500006600000660000066A000066CA00016C0000002A00000|316,85,0,0,0,12,133311,0165000016CA00006CC660016C666516666661666666666666665066666600666665016666600A0C6650000CCC0000CCA000020000000CC00|314,930,0,0,1,113151,122,2CCCCCC2HCCCDCCCC6DCCHC667HCDCB66CCIHC6666CCH66867CCB66667CC6688666B6666666866866IG6666666668666IG666666I16666660|321,70,0,0,0,12,111322,0000060000000600000006166000166650011666001666C50666667B1666667C666667CB66667CC666667CB66616666660666666501666600|319,0736,0,0,1,11325191B1D1,132333512623711911B22D11E23F11,00015000066665006OOOL501NIIILC06IIIG7A18III6C06IIGG50166666026666652C66667CCCB66CCCCCCCCCC00002C00000IHA00003I000|317,69,0,0,0,11,132,000650000166600017CC60016CCB60066CB650667C665166CB6606666665167CC660667C665666CB666666B66666666667CB666CC2CCCCCC0|324,0231,0,0,2,123271B2,333,000CA0000OCCDF01OMCCIG16OMCIG669OCDI6669M2I6615000060001100000000000006G50000085000000600000060000001500000000000|322,06,0,0,0,12,130333,001100000065000006650000B6660016666B0076666606666675166666B06666676166666B06B66665066667600766660007BC500002C0000|327,2,0,0,0,,133,00001660000166600006665001666600166665016666601666660166666016666600666665016666501666650066665001666000016000000|320,7089,0,0,2,1232527393B2D3,633722E32,00066500018ON5001IJOIF018IONI506ICCII568ICCJL18IICEO56IIHCOL17IICDI57CHCDI57CCCB661CCCB6607CC666007C6650006500000|325,7,0,0,0,,133,00000000165000016650001666650066666660166666601666665066666601666665066666600666665016516600660565015560500111010|330,016,0,0,2,123353,330633733,005005000500050160001606A300B5170I02616AIF0B66C6F0CB6CB8HCCB2C6ICCC02BIHCC000DIHDF0003I0F00018II00000680000001000|323,839,0,0,1,1251,111311511711,0000003F000000I000065IF002CCCC0016666502CCCCC066666656666666166666656666666166666656666666066666650DIDIDICCCCCCCA|328,3750,0,0,3,13335373,,00400000000010000F0100003F653000IG50002DF60000CI00IIF2DC53001NCC66509MC666549B7A001L9MC0006L9MA0046O60000O5000000|333,069,0,0,3,1353,122322532,00CCCA000B666A00B6666A0B66666A267676706666665B666666C66B6B6716666660B66666A2B6666C02B666C003B67D0003CHD00003II000|326,30,0,0,0,13,112323,65015001666600066665001611600016665000666500A1161CCCA6017CCC0667CCCA012CCCA0002A0C0000A00A0002CC200002CC000002C00|331,06,0,0,0,12,130,000026500006665000167B500176760006B665001666701676760666C66517B666026666000666B50017B760006C660000666500006700000|329,198,0,-0.25,1,113251,111323512730,00000000000000000G600000IG500003I600003IG7CCC666666636666665G6666681CC667C57IB66DB0CC002C00A000200000000000000000|336,187,0,0,3,3352,533733,000C000000CC600002CB650016B665036666650666666016666650G6666603666665026666502C66650CCDG650IHA00003I0000003F000000|334,1350,0,0,2,1333527293B3D3,322622711933B33D12E22F21,00C000000CA00000OO00004OOK0000OOO000004OK00000OOK00K016666650666667A3IIIIIC0IIIIIH02CCCCCA0CB01CA02C507C00CB01CA0|332,2089,0,0,2,1233527392B3D3,121333511722912B32D21F22,000IF000004O000000JK0000JII00003O65F000JL6JF001G69N000666JF00166660056666556666666166666600CCCCCA02CCCCC006666650|339,89,0,0,0,12,133322,006000001650006066000652B60006CC660002CB67CC00666CCA06667CC01666CCA01665CC001600CC002500CA006000650650066006000CA|337,581,0,-0.5,2,12,112321512721,000000001500000066666551666666166666676666666B66666676666666066666600666665006CCC60005F31500130F10000000000000000|335,89,0,0,0,12,122,2C0002C2CCCCCCCCC6667CCC66667C2666667066666651666666266B6B67B666666C666B667B666666C66BB66726666670266667000CCCA00|342,8672,0,0,3,13325393D3,323622711B23E22F11,0006500001CCB0001CCCB0007HEO5002DHCC006CIHCB552DICC0607CCC5166CECB65167M66001666600066665000666500016660000065000|340,183,0,0,3,133253,322711,I0I000033FF0000FI3000018CB500057CB00011CCB00066CC500167CC50051CCB601666CCB05052CC510107CC56651CCB10101CC550507CC5|338,189,0.5,0,1,1151,111311511711,066666501666660066CB65018CCI60067CD65016CC66006CCB6501666660066666501666660066666500666650000IF000003I000000IF000|345,048,0,0,1,1151,122311523621711,0001000000655000066650001666000066650006666000186660006666500166660006G6G0002868A00CC8I7CACCC67CCCCCC7CCC2CCCCCC0|343,98,0,0,0,13,133,001660000666650066666506666665167CC66167C7C6666C77B6667B6C6666C77B6667C7C66167CC660666666506666650066665000166000|341,03,0,0,0,11,112321,0005000001150000166650006766000166600006665000166600006665000066600001665000666660016B76502CC7CCA2CCBCCC0CCC7CCA0|348,98,0,0.25,0,12,113321,00000000651606516666660666666506666650166666016C67B616B776B66B6BB6B67677676267BC670B6CCB6A0B7676A001CCB0000020000|346,687,0,0,3,13,130330,0C0000002C00000CCA00002CC000002CB5000001650000066665000666G500066665001668G000666I5001666600066660000666500006600|344,895,0,0,3,1353,122311512722,000C000000CC0000CB66A00B68IH0016666AC2666CCB7B666666C6666667166666700B66665026666700B6666A026666500B76670027B6C00|351,806,0,0,2,123151,130330530733,0150000068F00002CII0000BB5F0007C8I06606666666166666651666666066666601666665016666600160666002F0F2A00A0I0200203F0A|349,08,0,0,0,13,130330,0015000001650600066567000B666A150667A16A6665066666650666666506667B6A066706C0666A0C0676650016A66A002A06C000000C000|347,938,0,0,2,1253,110312522,0000005000065000I6000008666665666666666667CC66666CCC666677CB6666BCC66666666666686G66666G8666666665666666505000050|353,1,0,0,0,,122,15000061666666666666666666666666666666666666666666666666666616666660066165001656600165066006601650015060000000000|352,1908,0,-0.5,2,1232517291B1D1,F11,0000000000000000000000000000000000004K0000B0I021629C52C666CC6EB6IHOB7C68I7C00000000000000000000000000000000000000|350,9,0,-0.5,0,,122,00000000006500000665000016666506666666166666666666666666666666666665016666600666665016606601665165000000000000000|356,18,0,0,0,13,122330,000CA00000C0A0002666C002C667C007C02C506700265B600016C6500067B600016A670026507C02C502C667C002666C0000A2A00000CA000|355,613,0.5,0,2,113351,122322511611722,003II00000IIF00006665000CCCCA0066666002CCCCC0066666502CCCCC0066666502CCCCC0066666000CCCCA00066650000IIF00003II000|354,83,0.25,0,0,13,130330,0016500002CCA00002CC000006600000666600065065006001650600006015000050600001515000150650006506500600066660000166500|359,60,0,0,0,12,222,001660000166600007BC65067CCC6517CCCC606CC7CB567B66C667C6B7C66CC67CB56CB6CB517CCCC6066CCB65067CC650066665000656500|358,98,0,0,0,13,311,0006500000CCA00007CC500077CC5002CCC7001CCCBB00CBCCCA06CCB7C57C666776CB666CB776667C6CB666BB2C6667C01B666B000666500|357,198,0,0,1,1151,130311511612711,CCB60002CC660006666A0016667000666660016666650666666516666665CCCCCCC2CCCCCCACCCCCCC2B7CCC6C185008608G001I506000150|362,98,0,-0.5,0,12,133322,000000001600000166000566660016666500667C6006666B601667C666666CB666667C666651CB666707C6767017C6CC00000000000000000|361,9160,0,0,3,133253B3D3,333730B23F22,0000030A00003HC00003MA50003FA10003MB05003LA51003LC10500LC051000C510500C1051CCA55106551105151055106051105151055105|360,8620,0,0,1,12315191B2D1,122630721933D33F22,00065000006650001666600166666016666660B66666A2C6667C3OC667ENIJMBCOIFIJMCOIF2DIONIC02CDICC002CIHC0000CCA00000CA000|365,98,0,0,0,13,323,000006500066660016666506666665666666616CCCBC61CCCC7B52CCCCCB000062C5015002B006502B00067CB000066600001600000060000|364,983,0,0,3,133353,533,0060000006500000I60F000CI6IF00CCI66002CDG67002CD67A002CB67A002CB6C0002C66A0002C6650002B6600000B6600000C66000002C0|368,970,0,0,1,113151,133533632,16667CC16667CCC6667CCCB667CCCC667CCCCB68CCCCC68IIHCCB6IIICCB6IIIHCB6IIIICB66IIIHB6668IIG6666I66666666666616666660|367,27,0,0,0,13,122333,666000016660000166606651666666000166600006660000100000005000000100000005000000CA00002CCC0002CCCA000CCCCA00CCCCC00|371,98,0,0,0,13,333,000066000006665006666600266666002CCC6500000C60000CCB52B0C67A266B6671666666566666660166666501666660066566506051560|366,83,0,0,0,13,322,016660000CC660017CB6601CCC66607CCB6661CCC66657CCB6651CCC66602CCB66507CC66601CCB66001CC665002CB650001C650000165000|370,583,-0.5,0,1,1151,133332533630722,0066500006B66000666660066B6680166668F06B668G01CB67I502CCCDA00CCCDC000CCCC0000CCC00002CCA00002CA000002A000000A0000|369,30,0,0,0,13,130333,0000016000001670000166A00016670001666A001666A0016667001666700166675016667001666700166670006667000266750002CA00000|374,20,0,0,0,,130330,00006665000666600016665266501716665065B5165176501606760065166500606B600166666006660660016006666600066666500166665|373,16,0,0,0,13,,00066505016600001667C006666CB066667C606667CB56667CB7A110567C011006CA00006CC00000CC5001C6650067C660016CC600167CA00|372,0948,0,0,1,11325292B2D1,133322933B22E11,001660000666650HCCGHCCICENICENHCEGHCEICCD8CCD3CC67CD18I668I61666666066C7B65166CB660666666506666650066665000166000|377,89,0,0,0,12,332,1B000002B760000B766C002766B6002B6B6600B7B66502CB66650CC666650CB666B02C666CB0CB667C52CB66CB02CB67C502CB675002CCB60|376,017,0,-0.25,1,1252,111311511711,000000000000000016666600666666016666670666666C1666667C66666603IIIII000A0020A02000A2CCCCCCCCCCCCCCA000000000000000|375,368,0,-0.25,1,123151,111522711,000000000000000000IF002A0IIF0AIHCCIFC0DIIHCCA2CCDIIIA2CCCCCI56767676666666666666666666666600000000000000000000000|379,0819,0,0,2,1232527192B2D2,330522722B33D22F22,000CCA00001CCCC0006CA0000150000006000000160000C8JIHA0B8INI6AB6JNJG6C68NIN67B66II66CB66666C2B6666C02CCCCC004OOOO00|380,5,0,0,0,,112,00065000006650010666511616661665666565516660510666510516660510666510166666000666500606651506666650011610016656660|378,0138,0,0,3,1332537393B2D3,122333533733923B33D33F21,IOC03JMDJOC3JMC3JMDJMC03JMIMC003G66C00066660006666600166666006666650666666006666650166666006666600066660000166000|382,3980,0,0.25,1,11315191B2D1,111313511733911B12D11F22,00000000002HCH000166660016666500666660066666501G6666A6666667O666666EL66666767666663HCIICCFIDDIHID02C00CC002000000|383,89,0.5,0,0,13,122312,0016600001666000066650002C7C000066650002C7C0005666650116676005666650116655001165600016660000065000066660001666600|381,170,0,0,2,1352,111333521733,00002CCA02HCCC00030000000DHCCC003I000000IF000003F0001666666566666661666666566666650666666006666600066660001666500|385,286,-0.5,0,2,1252,122323522723,030000003F000000C0000002A000000C00000015A22000B0660002AB67000CCCCC00767CA001667B000666660016666500166665006666650|386,938,0,-0.5,1,1151,312711,0000000000000000000000000000002CC02CC266HC66HB68AB68C66726671660166027A0C7000000000000000000000000000000000000000|384,8406,0,0,3,133293,122332,04K000004IJ66604IIG6660IG66665366666666666666666666666666666666666606666665066666500AC0C000C0C2A002AC2A000020C000|388,806,0,0,2,1253,133333,003000003HCI0000HCCF000HCCCF003CCCB600HCC66653C666660G66666616666666666666666666666666666666666660666666006666600|389,3890,0,0,1,11315191B2D1,111311511612911A11D11E11,003II003IIIIIIICCCDCCCA000F000002CC001666666666666666666676766766B6B66B6767667B7B7B66CCCCCOOOOOOOOCCCCCCC2CCCCCCA|387,3190,0,0,1,1131517191B1D1,312511E11,2CCCCCC2CCCCOCCCCIEOOMCIIJOOOMDIIOOOOCIG66OOM6I989OOB6G66ONM68998IIB6G66I6668898GOL6G6686668986GOL6G6686618666G60|392,2106,0,0,1,11315191B1D1,122522620933A22D22E22,2CCCCCC2CCCCCCCCCCOMCCCCENIOCCCCNIIMCCCNIIIMCCEIGIJCCCNG6IMCCOG66JMB7L666M666666666666666666666666666666616666660|391,16,0,0,0,,112312,00010000001600000B660000CCCCA061666601666666566666606666666166666665666666506666600066665001666500006650000666000|390,2350,0,0,2,12325292B2D3,120330530733923B23D23F23,000000050000006000165150006606000166A15016620600665A150165201B6664OK20165IFOO0663I0CA665IF2C166330CA6600022165000|395,021,0,0.5,2,1152,133312533711,000000000000000000CA00000CCDF002CB6IF0CC6668ACI66667CDG66667CG66666CD6666667B666661666666616666660666666500000000|394,689,0,0.25,2,1252,111322512721,000000000600000065000006600000B6600002CB888602B6GGG8026666650B66666026CC66F036ABG60066166801656600066665000000000|393,93,0,0,0,12,113313,00500000005000016666661666666667CCCB667CCCC666CCCCB667CCCC666CCCCB667CCCC6666666666666666606000150150006005000050|397,9340,-0.5,0,2,11315191D2,130323530721933B33D33F22,0066600007CC60006CCC6001CCCB5006CCC70027CCBA00B7CBC0016666A009L696001966LF00G666F000I68I0006III600666665016666650|396,12,0,0,0,12,,00020000CC0A2CA2CCCCCC02CCCCC00CCCCCA07CC7CC566666666666666666666666666666666666665666666516666660166666000666500|400,68,-0.5,0,0,13,333,00050000002A00000060000002A000000600000065000002CA00000CC00000665000016650000666000066660001665500110065016501600|399,067,0,0,3,1253,133323533723,0050000066000006650000166060500G56665036666650G666665366666603666665006666600170265006A2B60012AC15005C2A60012AC10|398,7056,0,0,2,12325292,121312521712911B11D11F11,0000016A00001673I16666AIG666670G66666AI666667G666666B66666676666666B66666O766666OOA6666OOC00165000005000000665000|403,8931,0.5,0,2,1132517292B1D2,323511621711911B11C33D11E33F11,016666000061500066666501CCCCB008IIII501IIIIG008IIII501IIII600L6666K04LO9LO00O9OO9K00OOOOK000CCCA000CCCCA00CCCCCA0|402,38,0,0,0,11,111311,006650001666700066CCC00667CCCA666CCCA166500006650A021660000066500001665000666650066666666666666666666666666666665|401,06,0,0.5,0,11,123322,00000000000000000065000006B5000166760017666601C666CB26B66667C676767CCB6B6CC0CB66CA00CCCCA0002CC000002C00000000000|406,89,0,0,0,12,122,002BC0000B666A00B6666A0B66666A166666626666667B666666B6666666B666666C666666716666660B66666A0B6666A00B666A0002BC000|405,70,0,0,0,13,330,00166000066665006520650670A26515C20061602AA1660C65CB6506B5066CA67A1660AC01615022060670AC6506520650066665000166000|404,8719,0,0,3,1333527293B3D2,322523722911B11D12F11,00000000000000003F000003IF0II0366F3IF3666F3F016650000666IIIF1668IIIF666CCCC1667BB7A9OLC76C1OO7BB7A9OLCCCC1OO7CCCA|409,4380,0,0,2,125292D2,130311511722933B12D11,0166650006CCB0002CCCC002B6G7C02B6I67A2B68G67AC66O66C7B69L67BC68J66C7B6G667A2B6667A02B667C002CCCC0006CCB0001666500|408,98,0,0,0,12,133321,0000002A00000CC02CCCCB52CCC6660CCB6660CCB66652CC66660CC666652C666650B66666026666602B666600B66660026666000B6650000|407,38,0,0,0,12,111223322,666500016665000666600016665000667C000167BA00066CC000167CA00066C702A167CC2CA66CC0CCB6CCA2CC67CC0CC16CCA0006CCA0000|412,3801,-0.25,0,2,125293D3,323723B22F22,000000000166500066695001666950066696000666600006660000030000000I00000000000002CA00000CC000002CA00000CC000000CA000|411,30,0,0,0,,133,020000000200000A2A65000A1666002B666600066666006666650166666001666650066665500666500001600000000010000000000065000|415,382,0,0,2,123252,120312522620,0CA00CA2C6CCB7CB666666C68G68I7BI868IGC8I6IIG7BIG8II6C666I6G7B6G8G8GC68GI667B6G668GC6666667B666666CCCC7CCCA002000A|414,01,0,0,0,13,,000066500000650000016000166100015065001500600050005001000100060015001500600667C600166CA0000022000000AA000002C0000|413,834,0,0.25,1,1152,312633720,000000000006666002CB7CA02CC6CC07CC67CA6666666166666657CCCCCC0CCCCCCB68IIIII15656560605051515101060605051500000000|418,839,0,0.25,1,113151,111311511,0000000000016660006666500CCCCB00CCCCB502CCCC601666665166666636666665G666666I6667CCDG66CCCCI66CCCCDIIIIIIIIIIIIIIF|417,907,0,0,2,1252,111511,20000022C00A02CCC0CA2CDIFCCAII65CCCA6662CCC16652CC066606651666666666666666666666666666666666666666666666666666665|416,6790,0,0,1,1131517192B1D1,532611711911B33D12E11F11,00040000000K00000065000002C000006665000166600006665000G9O6F0036OL8002BOOLC03I9CE8I0CBOOLCA2C7DC7C3HBDIBCICC7IH7CA|421,6032,0,0,3,13335393B3D3,330530730930B20D30F20,06666650500000560500006B666C6B505000063IIF0I15IIIF3F600000015CCCA2A62CCA0C150K00006EOOOCOB50K00015500000506666650|420,0873,0,0,3,13335193B3D1,312512711930B11D11F11,0003K000000J50000030000003800000368000II6B8IFII6DB8IHIG7C6IHCC6767CEOB666EOCC6667CEOB666EOCC6IG7CCCB8I6CCCC6IG7CA|419,916,0,0,1,113151,311511712,6666666566666650CCCCCA00F160F0CCCCCCCA2700270010001000F000F0030003000F000F0030003000F000F0030003000F000F006500650|424,098,0,0,1,113151,123311512622,000CA00002CCC0000CCCA000666650066CB65016C7B60I67C768II6BBB8IIG7BC6III66B68IIG6666III66668IIG6CB6IHC77C77CCBBCBBCA|423,3840,0,0,1,11315191B1D1,321522D22E11,2CCCCCC2CCCCCCCCCICCCCCIIHCCCCDIICCCCCIG66CCC6I987CCB6G66IIC68998IIB6G66I6698898GOL6G6686688986GOL6G6686O18666G60|427,9813,0,0,1,11325191B1D1,111312511613711912A11B11D12E11F11,0F3F000030I00000A2A000030I00000F3F000020C0CCC0F3F2EEA30I0CCM0B2A7OOA6566CCC66667OEB6666CCC66667CCB6666B6C6666767A|422,8013,0,0,1,1131517191B1D1,111312511911E30,000IF0000066500IIG66IIG678I76666B66B66OM667LL66BLLB6667667669OB86E9667IIH6699CMME96LMEECLL66CMMB6667CCC6666IIIG65|426,87,0,0,0,13,133,16000000660000066600000666000016660000166600001666000016660000666C000066CC000067CC00016C0C000170C00000CC000002C00|430,98,0,0.25,0,13,130333,000000000002C000C0211000005620B67A55A215A1670B6725500B666601066665651666B6606666665166666606666565166660601666000|425,98,0,0,0,11,112311,06506500665665016616600665665016616600166660001666005166661666666666666666656CCB6651BC7B6607CCC665166660600000000|429,89,0,0,0,13,122333,00002C0000020200000A0A0000CA20000000A00650020066665A1666666616666660666666516666660166666001666500016660002000200|433,0348,0,0,3,1332537293B3D2,310B22D20E33F21,00003F0000000OO666665OL66666O01CCCAOF02CCCOF00IIIN0003IIN0000CCMA0002EHC0000JIIF0002CCC00016666001666660066666000|428,20,0,-0.5,0,12,122321,000000001666660166666616666666166666606CCCCB502CCCC00066665001666600066665001666600066665001666600000000000000000|432,306,0,0,3,1353,133322533722,01650000100500000010001666600066666001666650066666CC166667CC66666CDB66667CH66666CDB66668HC66666CCB6666CCC0002CCCA|434,60,0,0,0,13,223311,00166000010010000500500010010000500502CCCCBCCCCCCC7CCCCCCCCC276BBB6076BBBB5076BBBA0266BBB0076BBB500666B5001666600|431,983,0,0,1,1253,123312520723,0000003F000000A66666671051056A666666C10510570510511A16666670610517B066106A500666710000000566666660I0000F03F000300|435,0867,0,0,2,12325392B3D3,122323923B33E22F33,0166000016660001666600166666A066OL67A169O66CA666667C066667CC16669MCA0669OCC00CCCCCF03CCCCD003CCCI0003III00003II00","20":"0,689,0,0,1,113252,312522,016000065006668G666016666666650666II666006668G6660016666665006666666601666666665166866G665666I66I666I66666666IIGCCIICC8IIG7CDHCB8II67CCCCB6IIG7CCCCB8IIGCCCCCC8I167CCCCB65066CCCC6600002CCA0000000CC0000|2,689,0,0,1,113151,111311533733,003F003F0000II00II0000II00II0001665166500166666650016666665001666666500166666650016666665001666666500166666650016866G650666866G66666666666662CCCDHCCCA2CCCDHCCCA0CCCDHCCC002CCHDCCA0002CCCCA000002CCA000|1,893,0,0,3,133253,133522,0CA0CC02C02CCC66CCCACCB66667CCCC666666CCCB6666667A266666666A268I66IG6A16II66II65B6IHG8DI67B6IHG8DI67B6II7BII67B6667B6667B666666667B666666667B666CC6665266666666A0B6666667002666666A0002C66CA000000000000|3,709,0,0,1,1151,111511,066000066016666666651C666666C51B666666751666666665166666666516666666651666666665166I66I665666I66I6666666CC66666667DHB666666CCCC666666CCCC6666668DHG6661667HDB6650666CC6660016666665000166665000000000000|4,059,0,0,2,1252,311,06600006601CB50017C57CC6006CCB7CC6006CCC7CCB006CCC7CC6666CCB7CC6666CCB17666666B5016666665001666666500166666650066I66I660066I66I660066666666016667B666506666666600666II66600666II666001666666500016516500|5,859,0,0,2,1252,322732,0000000000016500165016660066651CCB517CC57CCB517CCB7CCC51CCCB7CCB667CCB7CC6666CCB2CB66667CA1C666666C5066666666000666666000066666600006I66I600006I66I600006666650000167B650001667B665000166665000050000100|6,859,0,0,2,12,120322522722,0016006500001B017500001C51C500001C51C500001C51C500001C51C50000166660000016666500006666660001666666500666666650066I66I660066866G66016667B666016667B6660066886G6606666II6666016666665000666666000006666000|7,065,0,0,2,1252,132333533,050000001016000000651C500001C51CB00007C51CB66667C51C666666C51B6666667516666666651666666665166666666516666666651666666665C6668G666C1B6666667516668G66651B68IIG675C668IIG66C06668G666006666666600166666600|8,0789,0,0,1,11315291B1D1,133322511633923B22D11,0CCA002CC02CCB667CCACCC6666CCCCCC6666CCCCCB66667CCCC666666CCCC6966L6CCCB69L9L67CC66666666CC666II666C166IJNI665168IJNIG6516IIIIII6516IIJNII6516IIJNII65168JL9NG65068I66IG60016I66I650000366F0000000150000|9,068,0,0,3,1353,130320530730,0000000650005000066000500000150160000006067A0000061666000001166C007606666607766566667776651666776660036666666503G666666503I666666500I6II66650036IIG6650006CA26600006C0CB600006C0C15000062AC15000062AC150|10,068,0,0,3,1353,130333530733,00000006600000001665017C001006067C005006066C00000166665000066666666665166666666500666666600066666660006666666000666666600068IIG6600018C0H6600165C0C6650665C0CB650650C0C0150000C0C0150000CAC015000020A015|11,895,0,0,3,1353,112322522733,0001005000CA0100602CC7A65062BCB6C667CC6726CC66CC6A0CCCB67CC000CCC6660000CCC6660000CCC6C60000CCC6B60000CCC66600006666660001666666500168G8G65001666666500166666650016666665000666666000006II60000000II0000|12,98,0,0,0,12,311,0100000050015000015001B500175001C6006C5001CB667C5001B666675001666666500666666660066666666016666666651666666665666666666617CB667CB52CCC66CCCA2CCC67CCCA2CCCB7CCCA000CCCC0000002B7A00000027BA0000002CCA000|13,58,0,0,0,12,122,02A16652A00CB66667C02CB66667CACCB66667CCCCB66667CCCCB66667CC2CB66667CA1CB66667C517666666B5166666666516666666651667CCB6651667CCB66516677BB6650667CCB6600666CC66600166666650006666660000166665000000660000|14,759,0,0,3,,133333533732,00000000000001665000001666650000666666000166666650016666665016666666656668G8G6666668G8G6666666CB6666666666666616666666651667CCB6650666CC666001667B665000666666000066666600000666600000006600000000000000|15,029,0,0,1,1151,130233522611,00CA002C000CCC00CCC00B87A2BG702BIGA28I702BIGCC8I7A0BIGCC8I700C67CCB6C02CCCCCCCCA2CCCCCCCCACCCCCCCCCCCCCC66CCCCCCB6666CCCCC666666CC6666666666666666666616666666651666666665066666666001666666500016666500|16,7890,0,0,2,1232527292B2D2,330620712B10E22F11,1666006660066666666008IG668I501ION66OOG01JIO69NJI01JIJ69IIN01JIO66NJG008OL9L9N601666666660176666676017CCCCCC6017CCCCCC6017CCCCCC6007CCCCCC6006CCCCCB5001CCCCCB00007CCCC500001CCCB000004OOOO000004OOOO000|17,8972,0,0,2,1231527391B1D1,333522623722922A30B12D11E23F22,00OO00000001OOK0000006OOK0000016OEK0000066OOK0000016OOK0000000OO00000004OO000000016500000C0IIG6666CC0II66666CC3II66666CC3IG66667CC3IG66667CC3IHB666CCC3IGCB6CCCA3IG7CCCCCA0IG6CCCCC003G66667A000G6667A00|18,896,0,0,2,1252,121333511630711,0000CC0000000CCCC000002B667A000026666A0000C6666C0000B666670000B6II670002C6II6CA00CC6666CC00CB66667C02CB66667CA2C666666CACC666666CCCC666666CCC2666666AC02B66667A000C6666C0000HB667D0003ICCCCIF003IICCIIF0|19,706,0,0,3,133353,133333533733,0006500000003660000003I66000000II6600000000B500000002B500000002600000000C500000000B500005002B600016002B666666002B666666002B666666000B666665000C6666650002B6666000002666000000030F000000030F0000000IIF000|20,7210,0,0,1,1232527292B2D2,133311530730933B23D33E30F20,03F00000000JIF0000003OOI000CA03IJF00CCCA3IJK00CCCC3IOK02CCC2IOOO02CCCAI66602CCC0166667CCCC166666CCC006666666CA0666666650066666665001666666000066666600001666650000066650000004KK000000040K0000004OOOK000|21,89,0,0,0,12,112,0CC0000000266A000000B665000000B667000000CC6700000017670000001765000000026A00002C026A0002B7016CB666670B6B6666670B666666670B666666670B6666666C06666666750B6666676A0B66666660016666667002B6666700002CCCCA00|22,06,0,0,0,,121321,000066000000016650000006666000001666650000167B650000167B6500006666660000666666000166666650066666666016666666656666666666156666666500666666000016666500000666600000016650000000A200000002CCA000000CCCC000|23,10,0,0,0,,121311,00166650000166660000016665000006666500002666650000C6666600002666660000066666000006666650001666665006166666506616666666661666666666166666666606666666660166666666000A1A0000000A2A0000002A20000002CCCCA000|24,80,0,0,0,12,132333,0000CC0000000CCCC000002CCCCA00002CCCCA0000C7CCBC0000CCCCCC00CCCCCCCCCC2CCCB7CCCA0CCC66CCC006CB667C601676666B65166666666516666666651666666665066666666006666666600166666650006666660000166665000001665000|25,780,0,0,2,1252,111522723,0000000000000000000000006666660001666666000666666500066666600CB66666603CB6666600ICB6666600ICB6666500001666500000066650000006666000001666650000I6666700000002CC00000000CC000000000C0000000000000000000000|26,230,0,0,2,113252,130323523722,000015000000168G6500001G668500016666665008B66667G00666C666601666CG66651B68CIG675166HCII665166HCII665868HCIIG6G668HCDIG66166HCCI6651B6HCCC6751B52CCCB751500CCCA1500000I0000000003000000000300000003IIF000|27,5038,0,0,3,12315292B1D2,130333533712933B23D23F21,0066000000069650000006LO600000CCLO600000CC9L6000000B666000000666650000166CC50000667CCA0000667CCA0000668CCA0000668CCC0000668HCC0000166ICC0000166IHC66650668II66650166IIG66500166IG660000A20000002CCCC0000|28,59,0,0,0,,123313,0C650000000C66000000001600000000650000000160160000065166600016066666001666666650166666665016666666600666666660016666666000001550000000101000000666600000151500000000100000000010000000001000000000600000|29,38,0,0,0,13,323,0000000150000000065000000006000000006600000001665000000061600666660065166666506566666650166666666016CCCC666016CCCCC66066CCCCC666662CCCCB66662CCCCB66650CCCCB66650CCCCB666007CCCB6660017CCB66000052CC6000|30,20,0,0,0,12,111333,0000000000000000000000000000000001665000000666650000666666000066666650016666666006666666602666666660C666666660C666666665C66666666526666666670CCC002CCA0CCC002CC00000000000000000000000000000000000000000|31,38,0,0,0,13,133223323,00C2A2A00002CCC2015002CCC0065002AA201650200A00666000000061600666660065166666506666666650166666666016CCCC666016CCCCC66066CCCCC666662CCCCB66662CCCCB66650CCCCB666502CCCB666007CCCC6660167CCCB6650002CCC000|32,3,0,0,0,,121,00001660000000666000000066600000016650000066665006016666601606666665661666666666166666666666666666656666666660666666666516666666661666666666066666656601666665160066666016000165000000001500000000000000|33,38,0,0,0,,123333,0016661660006666666001666666500166666650166666665016666666600CCC6C666000006C6660000062B66000001266600160026660016001666001650666500065666600001666650000166660000066650000016500000001600000000150000000|34,304,0,0,2,123252,133322533711,0000000000000666CC000066667CA001666667A00I666667A00IG66666A03II66666A03II66B66523II67B665C8II67B667C8II6CB667C8II67B667C3II66B665C3II66666520IG66666A00I666667A001666667A00066666CA0000666CC000000000000|35,1,0,0,0,,122,00060060000066006600006600660001650016500160000650010000005001016650500166666656106666660516666666650666666660016666665066666666661666666665006666660001666666500156666150010600605000010050000000000000|36,159,0,0,2,,133311533711,00016650000016666500006666660000666666000166666650016666665001666666500I666666I00I666666I001666666500066666650066666666006666666606666666B666CC6666CC61CB66667C50166666650016666665006665166600066006600|37,1,0,0,0,,113,11065160556655501166665000016666500001666650150166665066016616506601650651665160015666615001666666500066666600005666610001166665000166666150010666605000616656000016666500000166500000016650000001665000|38,96,0,0,0,11,,150000001566005100666B500001766C651516CB6CB61567CB6CCB666CC666CC66CC666C7CB7CBCB6CC7B7BCCB6CC6666CC617BCB7C6B50666666660166C66C6651C7CB7CBC57CBC66C7CB7CC6666C7B76CB517C6B6BCB007C7617C6006CB50660000660|39,706,0,0,2,1252,,3IF0000000GIF000000033F01660003DF16666002CB6666650CCC6666660CCC6666665CCC6666665CCC6666666CCC6666666CCC6666666CCC6666666CCC6666666CCC6666666CCC6666665CCC6666665CCCB66666ACCCC66667C2CCCC667CC02CCCCCCCC|40,91,0,0,0,11,223311,00000100000000510000000066000001016650500106666050011666655001CCCCCC5002CC66CC00017B667B50667B667B66567B667B610CCC66CCC00CCCB7CCC00CB7CCB7C00C66CC66C00266CC66A007BCCCC7A015CCB7CC15152CB7CA150002CCA005|41,8345,0,0,2,135393D3,930,10000000000A0000000002A16C000002CC6CC00000DC6CCA0002CB67CD0000C667CDF0001I66CCI0006I66CCIK016666CDIO066666CDIO166667CDIO86666CCIIO66G667CIJO66G067CIJO00006CDIJO00016CDIJO00016CDIJO00066CDIJO00066CCIIO|42,908,0,0,2,133353,323530633720,00000IF00000003II0000000IIIF000000IIIF000003IIIF00102IIII50000CIIII60006CB67C650167B67C650667B67C670667B67C67A667B67C67A667B67C670167B67C65001CB67C60000CB67C600000B67C500001501060000050101000010015000|43,79,0,0,0,12,230311,000050000000016CA000000C67C000000C66CA00002B667B0000C6667BA0001B667CC0006C667CCA0166667BCC0666667BCC066666CBCC166666C7BC666667C7BC666667C7CC16006CC77C00006CBC7C00016CBC7C00016CBC7C00066CB77C00066CC7BC|44,06,0,0,0,13,,055000000016600000001650000000B650000000065000000007A000000006B000000001B000000001BA00000001B677760001CC77C650007C766660006C7CC755001C7666500006A017A60006C017C200062A15CC00152A152000152A60200010CA5020|45,89,0,0,0,11,322,01C00000000BCC000000066C0000001667A00020B666A0002A00CCA0000C0067A0000C006B6B776C00BB6BB7750076676BB7007766C66B00766667760016666B6C0006667B66000B502CCC000CA00C16000C500C0C000CA00C050002502A100002502065|47,98,0,0,0,12,111,0000000000066C666500166CC66650666CCB6660666CCB6665666CCC6665666CCC6666666CCC66666666666666666666666667666666667C6666666660166666666016666666650666016666166600661516660066006666006600651600660000000000|46,0879,0,0,1,12335292B2D2,312722B21D20F22,500015006666CF667D6606C6667B6500IF153I6500IF153I65018F153I6517C5153I652CCB653I659OEO653I659OEO653I659OOO663I657CCB67DC661CC666CB65066666CB60016666666001666666600066666650001666660000066665000000665000|50,706,0,0,2,1152,122332522732,0000000000000000000000000115000000066600000166B665000166B665001666676501666666660167666666016DB6666502CDB666660CCC6666662CCC6666667C7CB66666CCCCCB66652CCCCCCCCA02CCCCCCCA002A3F3FCA002A3F3FCA0000000000|49,0687,0,0,3,13335393B3D3,930B30D30F33,00K0K000000KOO00000004K0000000066500000016600000006660000050L6650000500I666666500I666666600I666666650I666666650I666666650166III6650016IIHB650006C00C660006CA0C1600062A0C0600052A2A0100050A2001000K0OO004|51,078,0,0,1,113353,120333533721,00050002CA0016000CCC0666000CCC0666000CCA18G6500CCA6HG6500CCCDII66650CCIII666602C3II666C52C0036667B2C1636666B2C2B66666B2C0B66666B2C003IG66B2C003IG66B2C003IG66B2C003IG66B2C003IG666CC00166666CC00666666CA|54,2,0,0,0,,122,66500000006650000000165000000006500000000650000010065000001506500000050650000006066666500606666665160666666666066666666606666666650666666660066666665001666666500066616650016161665001616161600161616160|52,250,0,0,3,133353,111321533733,003F000000000I0000000IFI000I303FIF15III0300060II0030016666603501666660666666666C66666667CC66666666CC66666666CC66666666CA0IIG6666CC00066666CC06666666CC06666666CC0000IG67CC0000I667CC0003I667CA00IIG667C0|53,2,0,0,0,,132,16660000006666500000666650000066665000006666500000016650000001665000010166660006066666500616666650161666666066016666666600666666650016666660000666665000066660000001506000000050600000015160000006565000|57,06,0,0,0,12,120330,000500000006650000001665006600666501665066650666600165066665006516666600666666650066666665006666666500666666650016666665000666666500067A0C6500067A0C6500067A0C1500067A0C1500067C2C1500065C2A1500065C2A15|55,27,0,0,0,12,112322,00006000000000650000000165000000016600000006665000000666500000066600000016666000006666600000666665000066666000016666660006666666501666666650166666665016666666500666666650006CCC6500000CCCA000000CCCA000|56,2071,0,0,2,12325292D2,120312530712922B11D22F22,0000C000000000C000000000C0000000006000000000600000000165000000067B000000067B00000006660000001766500000676O6000001669600000666660000166C665000666C6660006O6669L0006O66696000166666500000III0000000III0000|60,27,0,0,0,,121311,00016500000006660000001666500000166650000166666500066666660016666666501666666650166666665016666666501666666650666666666066666666606666666660166666665006666666000002C000000002C000000002C000000002C00000|58,20,0,0,0,,112311,0000660000000B667000000666600000066660B50006666066B50B666066660666B066660666606666066666666706666665660766666A66066660006606666000666666B000166666600026666660000006666000000B66600000066660000006666000|59,276,0,0,3,1353,123322522711,016500665016660166606666566665666666666501666666500666766650066IHB6650066IHDG6600663CII6600652CDF1500002CC00000002CC00000002CC00000002CC00000002CC00000002CC00000002CC00000002CC00000002CC00000002CC0000|63,072,0,0,2,123253,133320530622733,00001500000015656000001666650000166665000667CC6650066CCCB650017CCCC650067CCCC650167CCCC660167CCCC660016CCCB6000167CC660001666666500006665000000686500000013F000000I03F3I0003II3III0000IIIIIF00003IIII000|61,12,0,0,0,12,111322,0015160000006666000001666660000166666000006666500000666650000166666000016666600001666660000166666000006666500000166600000000A000000000C000000000A000000000A000000002ACCA000002CCCA000000CCC0000000CCA000|62,52,0,0,0,12,122322,060060060006616516000666666600066666660006666666000666666600066666660006666666000666666600016666660001666665000066666000001666500000006000000000C000000000C0000002C0C0CA0002CCC2CC0002CCCCCA0000CCCCC000|66,520,0,0,2,1252,121312522711,00016500000006660000001666500000166650000166666600166G666650666I66666066686666606666I666606666IG6660166686666016666666CC01666666CC01666666CA06666666C001666666A001666667A00066566CC0000002CCC0000000CCC0|64,58,0,0,0,,112321,00006600000001665000000666600000066660000006666000166666666516667B666516667B666566667B6666666CCCC6661666CC66651666CC66650166B766500166B76650016666665006666666600666666660016666665001665166500016006500|65,820,0,0,2,123152,123313522712,0000650000000166000000016650000001665000066666665016666666601668II66601668IIG6600668IIG6600068II66000066IG650000666666000166666600016666660000667B660000152A600000C02A2C0002CC2CCC0000CCCCCA00002CCCC000|69,180,0,0,1,113151,111311511633711,0001665000002B667A0002CB667CA00CCB667CC00CC6667CC01666667CCA1666C66CCA6667CB6CCC6667CB67CC6667CB66666666C66666666666666666666666660003II50000003IIF0000003IIF000000IIII000000IIII000000IIII000000IIII000|67,2,0,0,0,,133,00160165000066516500006656660006666666601666666660166666666006666666600066666600016666665016666666601666666660166666666006666666500066666500006666650000051560000000050000000006000000000150000000001000|68,1,0,0,0,,121,00000000000000150000000615600000066660000006666000000666600000016660000151665150166666666516666666650666666660666666666616666666650166666650006666660000661566000050150100000015000000001500000000150000|71,027,0,0,3,1353,330720,00000A000000002A000000002A000002C02A2C0002CC2ACC0000CC0CCA000C02CC00000CC0202C0002CA22CA00002A02C0000000CC00000000I00000003IIIF0000166666500016666650001666665000066666000006666600000666660000066666000|70,069,0,0,1,1151,123310522,00002A000000C0CC0C0002CC66CCA002C6666CA00286668GA00CG66668CACBGG66I87CCB8IG8IG7CC666666G6A266666666A266666666A266I66I66CCB68IIG67CCB6666667C2C666666C002666667A002C6666CA002CC66CCA000C0CC0C0000002A0000|72,06,0,0,0,11,122311,00002A00000002CCA00002CCCCCCA002C6666CA002B66667A00C666666C0CB6666667CCB6666667CC66666666C266666666A266666666AC66666666CCB6666667CCB6666667C0C666666C002B66667A002C6666CA002CCCCCCA00002CCA00000002A0000|74,0,0,0,0,,133,00000001000000000150000000016000000001650000000165000000016500000001660000000166000000066600000006660000001666000000666600000166655000166665666666666516666666600666666650016666660000666665000006665000|73,0,0,0,0,,122,00501506000160650650006166060000016600000006665000066666665016666666600666666660066666665001666666000066666500651666651665666665161066666505006666650000660165000015001500000015000000001500000000150000|75,0,0,0,0,,111,00001500000000660000000166500000016650000006666000001666650016666666656666666666666666666666666666661666666665066666666001666666500166666650016666665001666666500166666650016666665001660066500065001600|77,0142,0,0,3,1331537193B1D3,311723911B11D11F32,00000002CC000000CCCC00000CCC6600002CB6660002CB6666000CC66666002C66666O00CB6669OO00C6669OOO02C669ONII0CB66OOIII0C669OIIII2C669NIIIF2B66ONIIF02B66OIIF00CB69NII000C669NII000C669NIF000C66ONIF000C66ONI0000|76,3,0,0,0,,130,00001500000006156000000166500001506601500150150150165015016506601506601666666665650600601600060060000006006000650600601616666666650660150660165015016501501501500150660150000166500000061560000000150000|78,839,0,0,1,1153,123311512711,000IF00000003ID00000002DI65000003I66600000166865000066686600006666660000666666000F666666000F76667BI00I7CCCCBI0067CCCCB600666CCC660066667C660066667C660066666B6600666666660066666665001666666500016666000|80,8,0,0,0,,133,00000000000000000000000000000000000166000000166650000666666000166666650666666665166666666616666666666666666666666666666666666666666666666665166666666516666666600666666650006666650000000000000000000000|79,60,0,0,0,13,233,0000100000000066000000006650000001666000005666600001566665000166C666000667CC6600066CCCB650167CCCB65016CCCCC65016CCCCCB5016CCCCCB6017CCCCCB5017CCCCCB5006CCCCCB5006CCCCC600017CCCC500006CCC60000006660000|81,479,0,0,3,1353,112332512721,00003F000000066660000066666600016666665006666666601666666665166666666516666666656666666666616566165600003F000000003F000000003F000000003F000000002A000000002A000000002A0000000A2A0000000CCA00000002C00000|83,968,0,0,2,123253,111311522622722,00001500000000G80000000IIIF00000IIIIIF0000IIIIII00003IIIIF000002CC0000000CCCA000002CCCC000002CCCC000007CCCC500006CCB7500016C7B6600016C666600066C666650066C666650166C666660166C66666066666666656666666665|82,608,0,0,2,123351,533730,00000000CA00000002CC0000152CCC000IG66C2C003I666F2A00II666ICA03IG668HC003I6668CA0036666HCI0066668CDG006666HCD6001668CCI600166HCDG500B6ICCI6500C8HCIG6002C3CDI6500CACCI66000CCCAG60000CCA00000002C00000000|86,12,0,0,0,,122,0CCC0000000CCCA000000CCCC0000002C7C015000166666650066666666016666666651666666665666666666666666666666666666666666666666666666666666666666666666666666616666666651666666665066666666001666666500066666600|84,32,0,0,0,12,,0001C6A0000017CCCA0001667CCCA0067CCCCCC006CCBCCCC0166667CCCA166C7CCCCA67CCCCCB7B67CCCC767B67CCCC666666CCCCC6666667CCB6666667CCB6661666CC666516667C666506667B66600666766660016666665000166665000001665000|85,02,0,0,0,,122333,0CC0000000CCCA0000002CCB66000000066650000016665000001666600000166665000016666650000666666000066666650016666665001666666600166666660016666666001666666600166666650006666665000166666000006666500000066500|88,12,0,0,0,13,122330,000002CC0000002CCCA00000C0CCC00002A02CC0002CC02CCA002A2A0CCA00200A02CC00C00C000000C002000000A002A000016000C650066600666016665166656666516666666651666666665166666666516666166651666516660066650165001650|87,924,0,0,2,1231,,00000C000000000C000000000A000000000A000000CC0A00002CCCCA0160CCCCCC06652CCC0II66600003IIG6600168IIG6500168IIG6500666II66600666666660016666666000166666500001666600000166665000001666500000016600000000650|90,1289,0,0,2,12325292B2D2,120330512722932B30D33F33,00C000000002CF0000000CD60000000CG65000002D666000002I66650000CG69L60000CG66665000CG666L6000CG666L6500CG6O666600CG666696502G669696602D6696666F2DG666668C0CI66666HC02DG666ICA00CDIIIHC0002CCCCC000000CCC000|89,129,0,0,2,1252,123333521733,00002A000000002A000000002A000000CCCCCC0002CCCCCCA00CCCCCCCA00CCC66CCA0016666665006I68G6I5006I68G6I6006666666600666666660066866G650016866G650016666660000668G65000016866000000666500000016600000000650000|91,08,0,0,0,12,121322,00002C000000002CA00000002CC00000002CC00000002CC00000002CCA0000002CCA000000CCCA000065CCCB6006666666650666666666001666665000166666500166666650066666665016666666501666665650666666015006666000000166000000|93,02,0,0,0,,132323,02CA0000002CCC065500CCCC6666002CC66666500006666660001666666000166666650066666665006666666500666666660066666666001666666600166666660016666666000666666500066666650006666660000066665000000666500000001600|92,062,0,0,2,1253,120530733,00F0F0000000I3I0000000III000003IIIF000000IIIF0000003IGC60000002676600000CB66B500006666C5000166C676000176C66600017B66B6A0007B66C6500066C6C6600016C666B0002B7666C0000B66C6A0000666C6500001C676000000266000|94,279,0,0,3,1352,113313522,000666000000666660000166866500066G666600166666I6501866666670686666666A666666666A6666666I6C6I6666666C666666666C6666666G6C16G666667C16G666667C06686866CA01666667CA0066666CC0002666CCA0000CCCCC000000CCC000|96,027,0,0,3,133253,333533733,000002CC0000000C66A000002B6670002CB6667A02B666666C0B6666666C266666667C2668I6667CB66IIG66CAB68IIG67C0B68III67C0B68IIG67A0B66IIG67A02666666CA02666667CA00B66667CA002B667CC0000CCCCCA00002CCCC0000002CC0000|95,62,0,0,0,13,122322,02CC00CCA002CCA2CCA000CCCCCC0000666666000166666650066666666016666666656666666666666666666666666666666666666666666666666666666666661666666665066666666001666666500066666600001666650000066660000000660000|97,423,0,0,2,1252,133322522711,02A000000002A00000002CCA0000002CCC000000CCCC000000B7C70000006666000000666650000016665000001666650000166666666016666668I516666668I606666666G6066666666601666666660166666666006666666500066666600000666600|99,12,0,0,0,13,132333,000000A000000000A00000002CCC000002CCCCC00002CCCCC00002CCCCCA0002CCCCC00002C7C7C0000066665000006666500000666650000066665000006666000001666600000666650000166665000066666000166666000066666500001666000000|98,62,0,0,0,13,133322,0000002ACA000000CCCC000002CCCC000002CCCC000665CCCA0066662CCC0066667CCC00666662CA01666665CA01666666000166666600066666660006666666000666666600166666650016666665001666660000666650000066600000006500000000|100,0672,0,0,1,1131517191B1D1,611933A11B11D22E12F11,000000000000166665000066666600016666665006666666600666666660066666666009OO66OOL0OOOOOOOOOOOMCCOOCCEO0CCCCCCCC00666666660III6666IIIIIIIIIIIII3IIIIIIIIF0CCCCCCCC00CCCCCCCC00CCCCCCCC002CCCCCCA00000000000|102,01,0,0,0,12,123,00000001650000016665000016666600016666660016666666006666666601666666660666667CB61666667CC6666666CCC66666667CB616666667660666CB66660066CC66660006CB6CB60000666CB60000066766000000666600000006650000000065|101,2,0,0,0,,122,00001660000001666500016666660016666666501666666650666666666066666666606666666660666666666516666666650166666665006666666500566666650056566660006516665001666000000166000000066500000006650000000060000000|106,681,0,0,1,1151,333523633722,00001000000003I60000000DIGCCA0002DIHCCCA00CCICCCCC02CCCCC6670CCCCB66672CCB666667CC6666666C66666667CC666667CCCC6666CCCC6766CCCC6667CCCCB66667CCB6666667C6666666506666666000666660000066600000006500000000|103,860,0,0,1,1152,311,0030000F0000I03F0I0000303F0F00001015050000101505001666666665666666666666666666B66666666666666B66666666666666667B6C66C67B2CCCCCCCCA2CCCCCCCCA166666666516666666652CCCCCCCCA2CCCCCCCCA2CCCCCCCCA2CCCCCCCCA|104,5384,0,0,2,12325192B2D1,111311511711911B11D11F11,00006500000001660000000686500000066650000066666500016867660006666666000666668600166686666068666668656666666665666666666516666666603IIIIIIII03IIIHIDHI02CCCCCCCC02CCCCCCCC02CECECECA00CECECECA00CECECECA0|109,3875,0,0,3,1333537393B3D3,321530633733932A22B11D30E32F33,000000003000004K00F000004K03F00002EMAI0I000CCCCF3I002CCCCDF003HCCCCEK03IHCCCCCO03ICCCCCCOKIICCCCCCOKIIHCCCCEOKIIHCCCCEOKIIICCCCEOK6666666665666666666516666666600666666650016666660000166665000006666000|105,07,0,0,0,11,,00066660000066666600016666B650067B66C66016CC66666516CC666665667B66666666666C666666667CB6C666667CB6C667B67CB66667B666666666666666666666666B661667667C65166CB67C65066C666B60016666665000666666000001665000|107,70,0,0,0,12,133,0006665000006666650001666666000666666650166666666016666666606667CC6665666CCCB665666C02B665666A00B6656665006665B66666666AB66666666AC66666667A2B666666C02C666667C00CC6667CA002CCCCCC0000CCCCCA00000CCCA000|112,068,0,0,2,12,123333523723,0000000000006651660006667666500666B6666F1600660065350067001565006B00166501G65018650166501665016650166500B6001615006600152C066760CA66666B66666666006666067A002B6502D66667A0003666650000066660000000000000|108,068,0,0,2,1352,122313522732,000066600000686665000166G668A006666668C016668668CA16666G68CA16666G68CC36666867CC6G666660CC66G666002C668G65000066686000006666500000666650000016660000000IIH0000000CCCA0000002CCC0000000CCC00000000CC00000|110,860,0,0,3,133353,133332533733,00001500000000150000000166500000166660000066666000006666650001666666000166666600016666665006666666501666666650166666660006666IIF0000I8IIIF0000IIIIIF00002CCCC000002CCCC000002CCCA000000CCCA000000CCCA000|115,879,0,0,3,1353,530633722,0006650000006III500001IICIG00003HCCCI50008CCCCCG6007CCCCCG1507CCCCCB061CCCCCCB5617CCCCCB5667CCCCCB5666CCCCC665667CCCB660666CCB66606666666650166666665016666666500666666600016666650000666660000006660000|111,861,0,0,2,133253,311522622712,0000000000002CCCCCC000CCCCCCCA02CCCCCCCC02CCCCCCCC02CCCCCCCC00CCCCCCCA0066666665006666666500666666653IIIIIII603IIIIIIIF0IIIIIIIIF0IIIIIIIIF0IIIIIIIIF016666666001666666600166666660016666666000666666500|113,180,0,0,1,113152,112311523622711,00003F00000000IIF000000IIII000003IIIIF00003IIIII0000IIIIII0003IIIIIIF0067CG8CG60067C66CB60067C66CB60067C66CB60017C66CB50017C66CB50016C66C650016C66C650016C66C650016C66C650006C66C600006C67C600006CB7C600|119,85,0,0,0,11,322,00166665000066666500006666660001666666000166666650016666665007CCCCCC6007CCCCCCB007CCCCCC6006CCCCCC50017CCCCB50006CCCB60000067B60000000660000000015000000001500000000150000000015000000001500000006666000|114,6801,0,0,1,12315192B1D1,322533712B22D33F10,003I00OO0000IIF0O00003III4K00003ICCEM00003ICCEC00000ICCOCA000026667A000026867A0000B6666C0000B6686C0000B666670000B686670000B66667000026666C00002B667A000002C7A00000002A000000002A000000002A0000000CCCC000|116,872,0,0,3,1353,120320520720,00050515000005150500001515150000151010000010101000000000000006666666601666666665166666666516GI66666518II66666518II66666518II66666516II666665166666666506666666600666666660016666665000CCCCCC00CCCCCCCCCC|122,0623,0,0,3,1333537393B3D3,730B30D30E30F33,004O60000004OO6700000OOO67A0003OOO6CA0003IJO6CB000IIIO7C6000G66JC6600066C866600067BOIII0006C6ONII0002C6OONF0002C6OOOK0000C6OOOL0000069O16600000000160000000006500000000160000000016500000000160000000006|117,10,0,0,0,12,,00150000000016000000166600000006660000000667C65000667C666500667B6CCA0016C6CCCC0000B7CC660000B7C66600006CB6CC00006CB7CC00006C6CB665001C6C6666001C6C666600026C66600000006660000000666000000065000000001500|118,670,0,0,2,123152,111311511622732,000002A000000002C000000002A000000003F00006IIIIIG50068IIGI650168II66660666IG6I665666666I665666666666566666666652CCCCCCCCA2CCCCCCCC02CCCCCCCC00CCCCCCCC00CCCCCCCA00666666650016666665001666666000166666600|125,8139,0,0,2,12325191B1D1,112312511711912B12D11E22F11,00000004O000000009O000000006600000001660000006666600003II6G600003II6G6000016666604OOOOOOOO666666666666666666666666666666166688GI8G166666666616666666660CCCCCCCCC0CCCCCCCCC0CCCCCCCCCFCICDHCICDIIIIIIIIII|120,3018,0,0,1,1231517191B1D1,311511711911B11D12E11F11,0000K000000000K000000000M000000000M000000002MA00000002MA0000000CMC0000000CMC0000000CMCA000002CMCA000002CMCC00000OOOOOK000000K000002CCCCCCCCA03IIIIIII000IIIIIII06666666666666666666666666666666666666666|121,6087,0,0,1,1132517391B2D1,322530630722B22D20E13,00002A00000067CCB6000167CCB650066MCCE660069MCCEL60169OMEOL65169OOOOL65266OOOO66A2669OOL66A2B69L9L67A1CB9L9L7C5I7CEMCCCBIH6CEMCCC6DIB69L6667IIC666666CIIHCCCCCCDI3ICCCCCCIF3IIIIIIIIF0IIIIIIII000IIIIII00|128,6308,0,0,1,12315191B1D1,133312520712923B12D33F32,00010000000004K000004OOOOOOO0600040000160003F00066026666666L2CBCB666662CB7B66500CCC7B66000CCC6666000CCCB665000666666500066666650003IIIII00000IIIII0000016665000000000K0000000000000016666666006666666600|123,83,0,0,0,13,322,000000016502CC15066602CCCC167600CCCC6666000CCB66660002CB66650000166660000016667000006666C00001666CC00006666CC56016660CC566666502CA16666002CA06B65000CA02C60000CA0CB600002A0C1600000000060000000001500000|124,1893,0,0,3,135393D3,730B30F33,000000006500000006660000007C66000007CCB600001CDHC500007CJNC50001CDONC00007CCONB0001CCCIHB0017CCCCC50167CCCCB0016C66CCB0006667CC50001667C600003667B000018G665000066I6650000668G65000066506000006600100000|132,3089,0,0,1,1131517191B1D1,311522630711922A11B11D22,0000000000IIIIIIIIIIIIIIIIIIIION6666666868666666686O666666686O666666686O6666666868666666686IG6I68G6ICCCCCCCCCCCCCCCCCCCBCCCCCCCCCBCEOCCCCOMBCOJMCCENOC2OIMCCEIOA0OJK004NO004O0000OK000000000000000000000|127,1938,0,0,1,11325191B2D1,111521722912D22F22,000000000000000000000000000000000066666000036666600003I8II8F000II8II8F003II8II8F003DI8II8I166B6666666666666666L666666666L6B666676667CB667CB6CCOCCCCOCC2COCCCCOCA0CCA002CC002C0000CA000000000000000000000|126,0938,0,0,1,11315191B2D1,122323522722920B22D23F33,0000000000000000000000000K000000000L0000000II6IIF0003II8IIF0003II8III00038I8III0006666666516666666666667BB7666L66677B666L66677B666L7C6666CB66CCB667CC66COB667OC60CMA002EC002CA002CA000000000000000000000|135,9180,0,0,1,11315291B2D2,330522623722B30D22E20F21,0066650000006665000000OOOK2CCA00OOOKCCCA006665C00A006665C00A001660C00A001650C00A001666CCCA016666CCCA016666CCCA0L6666CCCA0L6666CCCA016666CCCA016666CCCA03IIIIGIGF026666868G0C6666IGIG2C6II6IG8GCCB5606515|130,1893,0,0,1,1131517292B2D2,112323511722912B12D11E33F22,006000000000I0000000066600000016665000004LOL7CCCCC4LOL520A204LOL520A204LOL7CCCCC4LOL666666OLOL666666OLOL666666B666666666CCCCCCCCCC6666666666B666666667B8I6666IG66IDG668HI61ICG668CI50IIF003II003I0000IF0|129,2938,0,0,2,12325392B3D2,122323511723923B21D22E33F22,00000000000000166650000016665000003III5000003III500000IIII500043IIII500043IIII5016966666606666666666B6666666B56666666CCAB666667CCA666666CEMC6CC666COOC6EM666COOC2EM666CEMC0CC0002CCA0CA0000CC00000000000|138,983,0,0,2,123152,533632733,00000000000000050000000005000000016665000006666600003II8II00003II8II00003II8IIF000I8I8IIF001I8I6III066CCCCCC66B6CCCCCC66C67CCCCB66B667CCB66666B7CCB76616C6CC6C6506B5001760016000065000000000000000000000|133,9810,0,0,3,1333537393B3D3,F30,00000000000000000000002B50000000200000000020006000000C006000000000A000000F00F000000F00I000003F00I0000683000G601AI8F31HC570FB3OM30B70FB0MOOKB500B0OOOK1700B00700B1A25001A2517B00007B500000000000000000000|131,1978,0,0,1,11325191D2,122322522722B21D21F12,00000000000000000000002C000000006C0000000065000000006500000000L53IIF0000L53IIG0000L51666600065166665006506666501650166651665016666666666666666666666662O666666662OC0000COA2CA00002CA00000000000000000000|141,0271,0,0,2,1332537292B2D2,322522623711911A30B21D11E30F11,0000000000000004000000060OK00000064LO00000C6O69K0002C9L66O0002CO6669K02CEL6666O02CO666669K2EL666666K2CB6IG7C602CB8IG7C60CCB8IG7C60CCB8IG7C60CCB8IG66602CB8IG67C000G8IG6CC000G6IG7CCA2CCCCCCCCACCCCCCCCCC|136,0689,0,0,1,1132517192B1D1,111311522620723933A11B11D21E11F11,0000000000000016666500001666660000166666000016666603IIG66666066IG66666066IG66666166IG66666166IG66666IIIIG66666CCCCCCCCCC7CCCCCCCCC7CCCCCCCCC7EOCCCCOMCCOJMCCENOC2OIMCCEIOA0OJK004NO004O0000OK00000000000|134,0172,0,0,2,1131517191B2D1,122322511722911B22D11F11,00002A00000160CC00000162CCA000016CB7C000017C66CA0001CB667C0002C6666CA00CB66667C02C666666CACB6666667CC6III9OO6C06III9OO6006III9OO6006III9OO6006III6666006III6666006III6666006III666600OOOOOOOO0OOOOOOOOOO|144,209,0,0,2,1252,111311511711,0000000A000000002A00000000CA00000000CC00000000CC00000000CCCA0016667CCA00666666C001666666500166666650018666665006866666600686666660068G666660168G666665168G666665168I666665668I666666668IG666660000000000|139,8194,0,0,2,11325192B1D1,111311511711911D11E12F11,000000000000002A000000002A00000000CC000000O3IIF4K00003IIF00000A3IIF20002A3JNF2A002C3JNFCA00CC3IIFCC00CCDIIHCC07CCBII7CCB66666666666666666666666666666666666666666666OO66666666OO66666666OO66666666OO6666|137,0739,0,0,2,12325292B2D2,130322533711933B21D23F11,000000000000002A0000000000000000002A00000002B7A000000C66C000002B8G7A0000068G600000068G60000006CC60000007B7B000002B667A0000C6666C000C669L66C0CB669L667CB68G9L8G67168G9L8G65168G9L8G6526DHEMDH6ACCCCCCCCCC|147,98,0,0,0,13,111,00002A00000002B7A000002B667A0000B66667000B66666670B66666666716666666651CBCB7C7C50666666660066666666006666666600666666660066666666006666666600666666660066666666006666666600CBCB7C7C066666666666666666666|142,8195,0,0,3,13325392B1D2,B22D33F11,000007000000000700000000050000000015000000004A00000000O700000009L7B000001OL7C600019OL6CB5016CC66CC6516CC66CC652C66CC66CA2C66CC66CA2C66II66CA2C68IIG6CA2C6IIII6CACB6IIII67CCB6IIII67CCB6IIII67CCB6IIII67C|140,189,0,0,1,113151,111311513611711,0000660000000166500000666666000016666500000CCCC000000DHDH000000CCCC00000666666001666666665066666666000CCCCCC0000DCDHCH0000CCCCCC005166666651666666666606666666600CICIICIC00CICIICIC00CICIICIC00CCCIICCC0|150,0361,0,0,2,12325292,122333522722911B33D22F23,00000000000000150000000015000000001500000030150F0060I0660F066031665F0616IG668I651686666G6516666666650666666660066666666006667B666026O6CC6O6A26O6CC6O6A06667B66600166666650016666665001666666500000000000|146,8043,0,0,3,13527393B3D3,B30F10,00006600000000II0000066AII26600IH00K0DI00IJ2CCANI0020E00M0A00224MEKAA06520CC0A16IJMOCCOENIIF20ME0A3I020E6LM0A0015C5LC1500691CC5L600IH1005DI0030C66C0F00005II10000005II1000001000050000100005000666666665|143,728,0,0,1,113151,133311533711,00003F00000000II00000003IIF000000IIII000000IIII000001IIG650000666666000066666600016666665006666666601666666665166666666566666666666666666666CCC6666667CCCCB6667CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC|148,834,0,0,1,123151,111311533633722,000000000000CCC6660002CCB666500CCCB666600CCC6666652CCB666665CCCB666666IIIG667CCC3IIG667CCA0IIG667CC003II66CCA000II66CC00003I66CA00000IG7C000000IG7C0000003G7A0000000G7000000003A000000000000000000000000|145,076,0,0,3,123352,111311511630711,006666650000666665003G666668F0I3666665I0F066666530IG666668I00I66666I000066666000001666500000066600000000IF00000000I000000003IF0000000IIIA0000CCCCCCC000CCCCCCC002CC666CC002CC666CCA02CCCCCCCA02CCCCCCCA0|155,145,0,0,3,13,533733,0000665000000666650000166666000016668I500066668I500066666I6000666666600066666660006666665000166666500016666600000666650000066650000002500000000C000000000A000000000A000000000A000000002A0000000CC0000000|152,0,0,0,0,,111,00001500000000150000000666600000166665000066666600006666660000666666000066666600016666665001666666500166666650016666665006666666600666666660166666666516666666656666666666666666666616666666650000660000|149,01,0,0,0,11,111,02C0000CA00CCACC2CC00CCCCCCCC00CCCCCCCC06666CC66666666CC66666666CC66666666CC66666666CC66661666CC66651666CC66651666CC66651666CC66651666CC66651666CC66651666CC66651666CC66651666CC66650666CC66600666CC6660|156,68,0,0,0,12,,0006156000001B6675000016666500001666650000666666000066CC66000067CC66000016CC650000167B6500001666650001666666500666CC66606667CCB666666CCCB6666667CCB6661676CC6B6501CBCC7C5001CB7BCC50007B667B000015006500|151,183,0,0,3,1353,733,000000002000000002B6000000016600000001600000000I500000603I00000160IF00000153I00000065IF00000178I0000067CIF000016CCD6600067CCCC600067CCC5000066CCC50000667CB00000666CB00000167C600000066B5000000165000000|161,810,0,0,3,133253,322533722,I00000000II00166500I000666600000G66668F000G66665000186666G00016G6686500168G8G6500168G8G650016666665002666666A002666666A002B66667A002B6666HA001BC66C750018CDCCG00008CB7CG00001CBCC50000066660000001665000|159,098,0,0,2,12,132333522722,00000008CA00000168CC00000G68A000000650000000365000000016000000003600000000360000001666000006661600006666160000666616000006666600000666660000016666000001666600000066660000006666000000166500000006600000|154,068,0,0,3,1353,330,00000006000000000600000000065000000006600000000665000000166600003065000000I16A000003267C00000H16AB50000267A15000H160C15000C67A2B5000B62C265002670CB6000C62A26700IC60C16000IF152670003F166600000006670000|164,810,0,0,3,133353,133322530630732,0II0000II03IIF003IIFIII0003IIFIIFCCCA3IIIF2CCCCAII30CB66CC0002C6666CA00CB66667A00C666667C00C666666C00C666666C00C666C66C00C666767C00CB66667A002C6666CA000CC67CC00017CCCCB000667CC665006666666500666666650|162,098,0,0,3,13,133333533733,0001660000001666600000666665000066666600016666660001666666500166666650016666665001666666000066666600001666650000066660000001665000000166000000016600000002CCA0000003IIF0000002CDF0000003IC000000002A0000|157,3098,0,0,2,12315292B1D2,311722A22E32F11,0IIIIIIII001666666500166666O500166666O500166666L50017CCCEL00007CCEOB00001CCEM5000006CB500000007A000000007B000000067B600000167EL5000067CCO600017CCCEL0001CCCCCL5001CCCCCO5001CCCCCM5003CCCCCC500IIIIIIII0|167,39,0,0,0,13,133,002CCA000002CB7CA0000C6666C0002B66667A002666667A00C666666A00C666666C00B666666C00B666666C00C666666C00C666666A002B66667A002B6666CC000CB667CCA000CCCCCCC0000CC0CCCA0000002CCC0000000CCC00000002CC000000002A|165,98,0,0,0,11,111311,0000000000000000000000000000000CA0002CC0CCCCCCCCCCCCCCCCCCCCCCCC66CCCC666666666666666666666666676666666667666666666666666666666666666666666666666666666666666666CCCC66CCCC2CCCCCCCCA00000000000000000000|170,6108,0,0,3,1333,,00000002A00000000CC00000002CCA000000MCCC000004OCCC000006OMCA0000169OC00000666OK0000166690000066665000016666000006666500000666600000566650000166660000036665000003G66000000II60000000IIG00000008F00000000|168,2318,0,0,2,1131537292B1D2,111313522712921B11D21E11,66666000006666650000666668I000666668IF00666668IF00666668IHCA666668IHCC666668IHCC666668IHCC666668IHCC666668IHCC666668IHCC666668IHCC9OOOONIHCC16666IIHCC00JOOOOMCC00JOOOOMCC00002CCCCC00002OOOOO00002OOOOO|173,189,0,0,3,133353,133530733,01650016501666006665166651666565065160166501515016650151501665065160161666516665066666666001617B56500000DF00000003HCA000000IICC000003IF2CA0000II00CC0003IF002CA00IIF000CC00IIF000CC00IF00002C003000000A0|163,83,0,0,0,11,111,0000000000066666666016666666651666666665B666666667B666666667B666666667B666666667B666666667B666666667B666666667B666666667B666666667B666666667B666666667B666666667B666666667CCCCCCCCCCCCCCCCCCCC00002A0000|176,19,0,0,0,13,111321,06500000001670000000167A000000666C00000066670000006666A000006666C0000066667A000066666A00006666670000C06666A000C01666C000C016667A00C016666C00C016666600C016666650C016666660C016666665C016666666C006666666|166,8452,0,0,2,1291,120330533733923B23D12F33,000666000000666660000166C666000667C666501667C6666018I666666568I666666568I666601666G6666006666666600666L666600669O666666619O666666519L66666601667C600000667C600000167C65000006666500000066650000000660000|179,1,0,0,0,,111,00016650000016666500006666660000665166000165006650016500165001650016600166001660016650166001666666500166666666006666666600166666660666666666666666666616666666661666660000666665000016665000001660000000|169,91,0,0,0,11,111,001666650000666666000066666600016666665000666666000066666600006666660000666666000066666600006666660001666666501666666665166666666566B666676666CCCCCC6666CCCCCC66667CCCCB66166666666516666666650166666650|177,07,0,0,0,11,111311,000000000000000000002CC6650000CCC6660000CCC66C0000CCC6660000666666000066666C00006666665000666666600066666666006666666660666666666566666666666666666666CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC00000000000000000000|172,034,0,0,1,113153,312532611722,0016650000003III00000016660000001666CCC0001666CCC0001666III0001666CCC0001666CCC0001666CCC0001666CCC00066IICCC00166IICCC006668HCCC03IG66CCII03II67CCIF03IIGHCCC000IIIIHCA000003IIC0000003IIA0000000II0000|180,10,0,0,0,,133311,000066000000010150000006665000001CCCB5000176667B0001B7CC67500767CC67501666666660166666666016666666601666666660166666666016666666601666666660166666666016666666601766666660176666666016666666600666666650|185,39,0,0,0,,120,00600006000060000600000100500000060160000006516000006666660050666666016166666656666B667666666B667666166B667665066666666001666666500066666600006666660000600006000060000600006000060000065160000006006000|175,70,0,0,0,13,211333,0000660000000601600000100005000060000600005000010000500001000C7CCCCBC02C7CCCCBCA2B6CCCC67A2B6CCCC67A2B7CCCCB7A2CCCCCCCCA2CCCCCCCCACCCCCCCCCC666666666666666666666666666666666666666666666666661666666665|183,809,0,0,3,1353,111522,000000002A000CCCA0A200CCCCCCC202CB667CCA0CB6666CC02C668667C02B668666C0CB6686667AC6668I667AC66668667AC6II68IG7AC66668667AC6688IG67A2B6686G6CA2B668666C02C668667C00CB6666CA002CB66CC0000CCCCCA000002CCA000|188,801,0,0,2,123252,112332512632,003IIIII0000IIIIIII0088GGG88I016666666IF16666666IF07C7CB76IF0767CB6BIF07CCCCCBIFC767CB6BCFC667CB6BCFC7CCCCCBCF27CCCCCBDF07C666CB3F0666IG663F0666I6661506666666660666666615066666660001666665000016665000|178,8954,0,0,3,135393D3,132322522711933B21D22F11,0002CCA000000B66700000B666670000B6666600026767B6A0026766B6A001666666500B69OOL670B669IIL6672668IIG66A0B66II66700B66II66700B666666700B66666670066666666006666666600666666660266666666A267C66CB6A0CA0CC02C0|186,8913,0,0,1,11325191B2D1,311533B11D33E11,I00000000II00666500I000166500F016666660F066666666F366666666F37CCCCCCBFICEMCCEMCIICEMCCEMCIICEMCCEMCII7ECCCCMBII6CCCCCC6II66666666II66666666II66666666F1667CCB6650667CCB660066666666006666666600066666600|191,69,0,0,0,11,113,00016650000026666A00017666C65006766766600C7676666016C6B6666516BC667CB5676BB7B66C6B6B7B6666B6767766666666B6B66666B6B676666666666B661766666B65176666676507666666B007666666B00166B666500016B665000001765000|181,19,0,0,0,13,,0000050000000015000000066660000066666600016666665006666666601666666665166B667665167B667B65166666666566C67B6C6666CCCCCC66667CCCCB66667CCCCB66666CCCC66666666766651666666665066666666001666666500016666500|189,890,0,0,2,123152,311722,00016600000017CC6000006CCCC500017CDHCB0001CIIIIB000BCHIHIB500BCIIIIB700BCIIIIB700BCIG8HBA0017IIHC600006CIHB5000066CB650000666665000166666600066666665006666666601666666660166CCCB660166CCCB660166CCCB660|194,9314,0,0,2,13325293B2D2,332522711933B11D33F21,0000IF0000000III0000000IIIF000000IIIF000000IIIF0000003II00000000IF000000001000000000BA0000002C67C00002C666CC002IC6667CC0OCC6667CEK6OCC6CCEL566OCCCOL656669MO66651666966660016666660000166660000000650000|184,84,0,0,0,13,133,0002CCA000002C666A0002C666CCA00B6666CCC00B66667CC0267CB66CBA16CCB66665B6CCB66667B6CCB66667B67CB66667B666666C67B66666CCB7B66666CCBC166666CCB5267B66CC6A0BCC666B700BCCB6667002CCB667A0002C667A000002CCA000|192,0312,0,0,3,1333537393B3D3,730F30,3K000000003OO00000003JOO0000003IOOO000003IOOL500003IJL650000IIG6650000IHC6650000ICC6650050CCCB6501000CCC65015002CC650650002CB5015A000CB500CA0000C500B000002A000000000000II000001003800000150100000001650|196,783,0,0,3,133353,330530730,0000666000000666650000165016000066000650001500015000200001600020000160002000016000IF00016002CC0001600CCCA001600CCCA0CC600CCCA0CCB00HCCA27BB00ICDF0C7B003II002B6003II00016000IF00016003II0001600IFIF00050|187,4309,0,0,2,13335392D3,333733930B22D30F33,00003IF000000030F000000030F00000003I03F000000000F000000000F00000000000001666EI000166667E50066CCB6CK006C66767L016B6B6B7E01767C6B6E5176CC6B6E51667C6B6E516B666B7E006766C67L0016CC66CK00066667O00000667E000|195,1,0,0,0,,122,01650016500666516660166666666566666666666666666666666666666666666666666666666666666666666616666666651666666665066666666001666666500066666600001666650000066660000001665000000066000000001500000000000000|199,02,0,0,0,12,133212323,000000160000000066000000666600000066660000016666000006666650001666665000066666000C666665000CB66666002CB66665002CB66CCA002CB6CCCC002CBCCCCCA02CCCCCCC000CCCCCC00002CCCCA00002CCCC00000CCCA0000002C0000000|190,80,0,0,0,13,,00002000000000CA00000002CA00000002CC00000002CA00000000CA0000000060000000CCCCC00000CCCCCA0000CB7CCA0000C67BCA0000C666CA00001666CA00001666C000001666600000166660000016666000001666600000166660000016665000|198,1580,0,0,1,11325191B2D1,323532733930B30D11F33,0002CC0000000CB7A000000B66C000002B9L7000002EOOM000002EOOM000002COOC000002B66C00000CB8BCA0000CCDHCC0002CCIHCC0002CDIICCA016IIIIIG6016IIIIIG60168IIIIG60168IIII660066IIIG650066666665000666666000016666000|202,0,0,0,0,,133,00500050000050016000016001600001650665000060066500005006650000001666000000666650000666666500166666660016666666060166666006001666001650166600666006650016500665000600016000060001600001000160000000005000|193,7089,0,0,1,11335191D1,122523612A22D23E11,0166516650016666665016CC66CC6566CCCCCC6666CCCCCC6666CCCCCC6666CCCCCC6667CCCCCCB66CCOCCOCC66CCODHOCC66CCCIICCC66CCIOOICC667CIJNICB666CIIIIC66666CCCC666666CCCC6661667CCB6650666CC666000666666000000660000|200,06,0,0,0,12,130322,00000CC00000002CCCA000002CCCC00000CC7CC00002CC7B6A000CCB7665002CB6B66600CCBCB66602CC6C66662CC67B6665CCC7C66665CCB7B66660CB6C666650CBC66666502CB66666002C666665002C666660002C6666000002B66500000006500000|205,78,0,0,0,12,130,000002B66000006CC665000167CB66001666CC660066667CB60166666CC6016667B7CB066666C6CC16666B667C26666C666A2B66C66665CC6B7666657CBC6666606CC766665067CB66665066CC666600667CB66500666CC650001667CB00000666A00000|197,98,0,0,0,11,111211,666666666666666666666666666666666666666666666666667C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7C6CB7CBCCCC7CB7CCCCCCCCB7CCCCCCCCB7CCCCCCCCB7CBCCCC7CB6666666666|204,5860,0,0,1,11335191B3D1,333722B33E23,00000331650066NNNL6617B6NNNL667C66NNNL667CB6NNNL667C668NNL661CC69NN6651CC69IN6651CB69IN6651CC69IN6650CBB6JI66507C66II66507CB6II66507CB6II66502CB68I66501C768I66501C668I66001CC68G66001C66000000060000000|206,98,0,0,0,11,122321,0000000000000000000000000000000000000000006A00000002CA16667A0CC666666A0B6666666C766666666CCCCB6666670166666667016666666700666666670066606667006660666701606060650150100060000000000000000000000000000000|201,8193,0,0,1,12325291B1D3,120312533630711930A22B12D33E30F11,0000000000000016666600002CCCCC0006CCCCCC00167CC7CC00OO7CB7CC04OO7C66CC04OO7CB7CC0OOL7CC7CC16667CCCCC16667CCCCCB666666666C666666667B8I6666IG76I8G668GI61I6G6686I50I8F003GI003I0000IF000000000000000000000|207,67,0,0,0,12,111332,000CCC000000016700000001650000022B67AC000A016702000A016602000C16665C000066666A00006666650002CCCC7A0002BBCB7A0001BB6B65000066666A00006666600000166650000006665000000666000000016600000002CA0000000CCC0000|210,8790,0,0,3,13335393D3,,000000005000000001CA00000002CA00000003CB0000000IH50000003I00000000IF00004K03I00000CCDIF0000M66IIF0000B66II00002666IH0000M666870000M66667A000266667K000266667000006666A000006667A000000CCA00000000O000000|203,39,0,0,0,13,122330,C00000000002A000000000A000000000A0000000006000000006650000001766000000176650000016666500001666661600016566666000026666652CAAC0666600022166660002216666000A2166660000206666000020666500A020666000A0201650|209,06,0,0,0,,133323,00165000000166600000066665000006666600002666660000C666666500166666666016666666661666666666066666666606666666660666666665016666666501666666600066666660001666665000066665000000B650000002A20000002CCCC000|214,790,0,0,2,1153,130312522722,00056000000166600000B666600000D666666500II666666503IG66666603II666666533I66666650B666666660B6666666601666666660066666666000666666602C66666650CCCB666650CCCCB66602CCCCCC6C00CCCCCCCA00CCCCCCCA002CCCCCC00|212,891,0,0,3,1353,110313510,0002CCA0000026866A000266H666A00B6676667006666I666026668B666A1666676665B66666G667BG66667867DC66666H67B6I6666GDCB66B666667B668G666671666B6666526668G666A06667666600B666B667002666I66A000266B6A000002CCA000|217,290,0,0,3,1353,123313523733,000051000000000000000600150060010166505001066660500106666050006CCCC60000667B660016667B6665666I7BI66656GI7BI86108GI7BI8G006G67B686006667B666006667B666006667B666006667B666015667B661515167B65150001515005|215,948,0,0,1,113251,111311511711,000000000000000000006000000000600000000060000000006CA00000006CCC0000006CCC2CCCCA6IIIHCCCCC6IIIHCCCCC6IIIHCCCCC666666666666666666666666666666666666666666666666662C000000CA0A0000002000000000000000000000|220,34,0,0,0,11,122333,0000000000000000000000000000000000001A000000666600000166666000066666600006666665001666666600166666660016666666002C66666602CCCC66660CCCCCC666CCCCCCCC65CCACCCCA002A00CCC00000000C000000000000000000000000|211,083,0,0,1,1251,111311511623,002CA0000002CCCCA0002CCCCCC000CCCCCCCA00CCCCCCCA00B7CC666A00B7CC666DI0B7CC666DIFB7CB666DIIB676666A0IB666666A0IB666666A0IB666666A0IB666666A0IB666666DIIB666666DIFB666666C00B666666A00C666667A002CCCCCCA00|218,20,0,0,0,,111,000002A00000000C000000002A00000002CCA0001666666665666666666666666666666666666666666666666666666666666666666666666666666616666666651666666665166666666516666666651666666665166666666516666666650660660660|223,4389,0,0,2,125292D2,133322533723933B23D33F21,06600000001686F000006686II00006666F0000066660000006667A00000666CC00000667CCA0000667CCC0000666CCCA000666CCCC000666CCCCA001667CCCCA016666CCCB00666666665006666666600151500160040300006004030000104ONIF0000|213,078,0,0,2,1251,111311511711,0000660000000066000000001500000006666000001666I500006668I600016666I65006666666600666666660066666666006666666601666666665166666666566666666666666666666000015000002CCB7CCA00CCCCCCCC02CCCCCCCCACCCCCCCCCC|221,70,0,0,0,,133322,000000000000A160000000C666000016C66660006CB66666006CB666666066666666651666666666166666666616666666661666666666166666666606666666660066666666006660166600665016660016501066000600101500060060150006006010|226,758,0,0,3,1353,122322522722,00000016500000006C500000167C50000166CC50000666CB65000666C666001666666600666666660666666666C666666666CB66666666CBG6666666CBI6666666C6IG666666168G66666600666666660016666666000000066600000000660000000006|216,39,0,0,0,13,130330,0000000650005000066000500000150160000006066500000616660000011766006606B66606666566666666651666666660016666666501666666650166666665006666666500166666650006CA26600006C0CB600006C0C15000062AC15000062AC150|224,086,0,0,2,123152,133313711,0000600000000060000001016500000666660600016G666600016G686600066G68660016668G66002C68IG66567C68IG66B67CCIIG66B62CCDIG67B62CCCIG6CA62CCCCCCC000CCCCCCC000CCCCCCC000CCCCCCC00000CCC00000000C000000000C00000|229,8391,0,0,1,11315291B1D2,120311533920B12D33,0000IF0IF0000366I680000366G660000166666F000366G660000366G6800003OO3ON000006836800000OO3ON002CD66G6800CCC66666F2CICB66668CDCCB66668CDDHC66668CCCCC66668CCCCC66668CCCCB666652CCCB6666F0CCC66I68000C0II0IF0|219,493,0,0,1,11,133322533733,00000066600166516665066666666617B66666666CC666666667B666666666666666666666666666666666IG65166668HIG006666ICCI001666HCCG000066HCCG000066ICDG5000668II6000066666600006666660000166665000006666000000066500|227,2086,0,0,2,125393D3,,0A300000002E30000000COI00000000NI00000000IG5000000II6C000000006CA000000F2CC65000000CC66500000CB6660000016666500001666C600001667CB5000066CCC6000067CCB5000017CC60000006CB50000001760000000065000000001000|232,38,0,0,0,12,111,00000000001666666666166666666616666666660666666665066666B665066667B665066667B66526666C666026666C6660C6667B6660C1667B6660C166C66660C167B66660C17C6666602CCB66666002B6666660016666665001666666500066666650|222,250,0,0,3,133353,333530633730,000000A00000000AC6000000CCC6000000CCCA000000ICCB50003IIHCB00003IICC5000A3III65000CDIII65000CIIII65002CDDI866002CCCI66600CCCB6666002CCB66660016B666660016601666600050000165000000016500000000600000000050|230,860,0,0,2,123252,133311522632,0000CC0000000CCCC00002CCCCCCA01CCCCCCCCA667CCCCCCC6667CCCCCC66666CCCCC166667CCCC166667CCCA166667CCDF166667CIIF166667IIIF166668IIIF166668IIIF166668IIIF166668IIIF166668III0016668II00001668F0000000650000|235,3690,0,0,3,13335393B3D3,111311511722B33E22F22,0000000000000000000000000000K00000000OK00000000K000000000K0000000000000000000000IF0004003IIIIIINIIIICCCCECCCCC2CCCMCCCCA2CCOMCCCCA5C6OL7C6C1666666666666666666666666666666666666666666666666660000000000|225,0873,0,0,1,1232517191D1,122311511721911B12D11F11,00004K000000004K000000004K000000004K00000CCCEMCCC004OOOOOOK001666666K001666666500166667B500166667B000166667B000166667B000066667B000066667B0000666676000068G8H6000068G8H600006G8G7G00008G8G8F000066666500|233,8092,0,0,1,11335291B3D2,323530722B23D30F33,001650000000OM6000000OOB6A00000OM6DC00004OB8GCA0009M6D7CC0009B7GCCC50076I7CCC60067GCCCC650187CCCC6800CCCCCC68F02CCCCB66F00CCCC666I001CCB666I000666666I000166668I000066668F000016668F00000666I00000006600|228,2068,0,0,1,11325292B2D2,133322532711923B22D23E11F11,00000006500000001650004K00166004OO0066650OOO0166650OOO01666500000166660000016666002CCCC66500HCCCCDF000ICCICDF066ICCIHC6668I7CIHC6668I7CCCC666II7CCCCB66II6CCCCB66II6CCCCC6666666666666666666661666666665|236,0761,0,0,2,1232527392B3D2,123322533720933B33D33F30,06501500002B701500002670150000166C150000166C1500006667B50000G669OOL0203669OOL6CA0169OOL67A0169OOL67A016666667A666666667C666666667C153I18G66A153F15G66015IF15366000I0153F6000I015IG5003F01531500000150000|240,8190,0,0,3,13335293B3D2,111322511722922B22D11F33,000002CA00000CCCCC00000CCCCC00002CCCCC0000CB666D0002C666680002B66666F0026666668004666666800O68G666804O68G66660OO6666666FOO6666666F0O6666666F0C666666652C666666682C666666680366666668036868686800IFIFIFIF|231,1308,0,0,3,13325393B1D3,333533622723933B12D33E11F12,3F00000000II00000000II000000003I000000003F004CC00C3F02OMCC0C3F07LMCCCC3G62OMCCCA3F07OMCCCC3F02OMCC0C3F004CC0023F000000003F000000013F016665063F016666063F166666663F166666653F016666663F016665063F00065001|243,830,0,0,3,133353,730,00000060000000166000000CB66500002CB66500002CC66500002CC6660000DIH6660000DIH1665000IIH1665002IIF1665002IIA0660000DI00060000CA00010000C000010000A000015000A000005002C0000566C2000006602CA000000000C0000000|234,70,0,0,0,11,111322,000015000000006600000001665000000666600000166665000066666600016666665006666666601666666665166666666566666666666666666666666666666666666666667CCCCCCCCB2CCCCCCCCA2CCCCCCCCA0CCCCCCCC002CCCCCCA000CCCCCC00|241,718,0,0,2,133153,330,0001500000000660000000166500000066660000016666500006666660001666666F006666668H00666666ICA0166668HCC006666ICCCA01668ICCCC0066IHCCCC0018ICCCCA000IHCCCC00003HCCCA00000CCCC0000002CCA0000000CC000000002A000|246,798,0,0,2,123252,,00016650000008II6000001ICDI500006HCCDG0006ICCCCG501IHCCCCI601HCCCCCD658HCCCCCD658CCCCCCD668CCCCCCI668CCCCCCG668HCCCCCG666HCCCCCG661ICCCCD66608ICCIG665018II666650066666660001666665000066666000000666000|237,439,0,0,3,3353,111333,00000000C0000000CCCA0000CCCCCA00CCCCCA00ICCCCA0000IHCA0000003F0000000000000000003HCCCCCCCC3HCCCCCCCC3HCCCCCCCC3G666666663G666666663G666666663G666666663G666666663G666666663G666666663G666666663G66666665|244,8513,0,0,3,13315393B1D3,133333522933D22,0IIICCIII03II6666IIFII666666IIIG6666668II6OO66OO6II9L66669LIG9L66669L8G9666666L8B9L66669L7B9L68G69L7B69L8G9L67B6C6666C67B6CCCCCC6716CCCCCC65267B667B6A267CB7CB6A0B67CCB67002666666A000C6666C000002CCA000|249,895,0,0,2,1152,323723,0010000000006CA00000017CA0000007CB000000IHCB500000IHCB7CCC603HCB7CCB6501667CCBC601667CCBC600C66CCBC600CBB6C6C600C6C6666600C6666C6600B6666666001666666600067AIG6700060A0B6700060A0A1700050A2A1500050A2015|239,8026,0,0,3,135393D3,312712B23F22,000000K000000000K000000000K000666669666516666I666007CCDNHC5001CCDICB00007CCCC500001CCCB000001CCC50000007CC00000001CB000000006500000000100000000010000000001000000000100000000010000000166660000016666000|247,81,0,0,0,13,,0000000001000000001500000001650000011660000006666000001666600005666650001666660000666666500166676600067676650017CC6660006CCCB660006CCCB660006CCCC650006CCCB600006CCCB5000017CC60000006665000000166000000|253,20,0,0,0,,123332,00006650000006666500001666660006666666001665166660010066CB650001666666000166CB660001566656000156C6560000066650000166765000066676500006666650000606665000001666660001666666001666660600666665000066665000|242,4309,0,0,2,1132537292B2D1,130311530722930B22D20F13,0000000OO00000000K0K000000000K0000003F0K000000II0K000000IIFK000003IIFK000000IIFK000000000K000000000K000000000K166666650K166666650KC666666C0KCB66666CAKCB66666CAKCB66666CAKCB66666CAKC666666CAF100000063I|250,029,0,0,3,,,00000002A000000007C00000001GCA000000687A00000166GC0000066685000016I660000068I65000018IG60000068I65000016II60000068I650000168G6000008666500002BG66000002C865000002CB6000000CCC5000000CCC0000000CA00000000|256,81,0,0,0,12,111311,00002CA0000000C000000000C0000000006000000016665000066666660002CCCCCB0002CCCCCA0002CCCCCA0002CCCCCA0002CCCCCA00016666650001666665000166666500006666650000666665000066666000006666600000666660000066666000|245,20,0,0,0,11,130323,0000000000000000000000000000000066665000010000060001000006000B6CCCB6CC2C67CC6BCCCC66CB6BCABC66C67BC0CC666666602C6666666001656606000065650100011510010006150001000000000000000000000000000000000000000000|252,980,0,0,2,1253,122312533,0001665000006666650001686666500668666660166666666016666668656686666IG5668G66686566IG66666668IIG6666666II666665668G666665168666666516666666600666666650016666660002CCCCCCA002CCCCCCA002CCCCCCA002CCCCCCA0|258,89,0,0,0,12,130,000000000000000000200000000050000000010000CA00060002CCA001500667C006006666C06667B6666666670666666650066666660006566666A001766666C000CB667CCA00C666002A02B600000002B0000000021000000002100000000220000000|248,2,0,0,0,,132,00000006600000006665000000666600000166660000016666000001666600000666660000066666000006666600001666650006666665016666666016666666506666666650666666660066666666006666666000166666000016666000000166000000|255,2639,0,0,2,1132517292B1D2,322512712921B11D11E11F11,006600660001665166500166666650066666666000666665000066OL66000069OOL6000065OOL60000604OK60000004O000000004O000000004O000000004O000000004O00000000CCA000002CCCCA0000CCCCCCA002CCCCCCC0IIIIIIIIIIIIIIIIIIII|251,9806,0,0,3,12325392D3,130323530930B23D30,001600000000CC5000003HCC600000IHBC600000IHCC600000IHCB500000000600000000161660650066666666006667666600666CB66600667CC66600667CB66500667CC66000166CC66000066666500000666500000016600000004KI0000004OIIF00|261,34,0,0,0,,112312,000500500000050050000016016000001666600000166660000006665000000CCCA0000006665000001666600000166660000066666500016666650001666666000666666600066666665016666666601666666660666666666566666666656565656560|259,892,0,0,2,1352,322522722,00002CA2CA0000CCCB650002CCB66502CCCC66650B67CB6665H667C6666A66B6B6666AH66666666AH866666670II66666670IG666666A03G666667CA3IIG6666673GIG6666673H8G66666700B6666665002CCC666A000000B670000000B6A0000000CA00|254,205,0,0,3,133353,130323530723,00CA00000002A2C00000200660000016666F000016668F000016668F000006668F000006668F000000268F000000C68F3I000C6600IIF02B6501668F266006666IC65016766IB60066AB6IC65067A16826666C016I16666A016I1666C0666065CC006600|264,16,0,0,0,13,111333,0002CCA000002CCCA00000CCCCA00100CCCC000102CCCC001602CCCA06660CCCA016660000016666000001666600000666660000066666CCA0166666CCC01666662CCA1666650CCA16666502CC1666600000166650000016660000001665000000165000|262,08,0,0,0,12,133333,0000065000000666665000166666600066666665016666666606666CC6661666CCCC661667CCCCB6166CCCCCC5166CCCCCC0666CCCCCA0667CCCCC00666CCCCA00166CCCC000166CCCA0001667CC00001666CA0000066670000001665000000066000000|257,806,0,0,3,1353,133330533720,0065000000066500000006650000000CB60000002BCB000000CCB65001507C66516665166666666606666666660166666666016666666601666666650166666665016666666500666666650006606666000CF03F2C000CF0IF0C000CF0I002000CF0F002|266,901,0,0,1,1151,,166666666566666666666666666666666666666666G66668666686666G66666GB786666666CC6666667CCCCB66666CCCC66688I7CCBIGG666CCCC666667CCCCB66666GCC86666686CC6G6666667B66666666666666666666666666666666661666666665|260,389,0,0,1,1151,120311522613,00000CA00000002CACCC0016667CCC002CCCC66600067CC6660002CCCCCC0002DIIIII00016666660001CCCCCC0006B77777002CCCCCCC03IIIIIIII66666666666666666666666666666666666666660CCCCCCCCC0CCCCCCCCC66666666666666666666|268,1907,0,0,3,13325393B2D3,112320511711923B30D22F21,0000404000000040O000000040K000000040K000066686F00066668860008IIIIIG0008IIIIIG0006IIIII6000666666666066666666606666666000666666600016666650000CCCCC00000CCCCA000002AI2A0000020I0A000002CCCC00000CCCCC0000|267,6017,0,0,3,13,,00000000CA000000019M0000000C6M0000003C67000000DHC5000001DIC00000067IF00000166C0000009L650000019O600000066L50000019L600000069L5000001O660000006OL5000003696000000IG650000008I600000006IF00000001800000000|263,9803,0,0,2,1131527292B3D1,333713B32E30F32,000000000000004OK0000000OOO0000004OOMK0002CCOOMK002C7CCEOK00CC7BCCCK0067CBC7CCA01667CCBCC016666CCB7A0666666CCA006666667C0006666666000II66665003III6600003III000000IIII000003IIIIF00003IIIIF00003IIII0000|270,8260,0,0,1,1131517191B1D1,311511911B11D11E22,OOOOOOOOOOJOOOOOOOONI66666666II6666G666II6669O666II666JO666II6669O666II6666666CII6666667CII666666CCII666667CCII7CC66CCCIICCCC7CCCIICCCCCCCCIICCCCCCCCIICCCCCCCCIICCCCCCCCIICCCCCCCCIIIIIIIIIIIIIIIIIIIII|269,83,0,0,0,13,111330,000CA2C00A002CCCCA0A00CCCCCC0000CC2ACC0000CA2ACC0000CA2A2C0020002A000020002A0000000000000066666666666666666666666666666616666666650666666660016666665000166665000001665000000166500000066650000006666000|265,38,0,0,0,13,,000000006500000002B600000006C6000000167A000000666C000001667C00000666CA00001666C00000C667A000017B600000066C500000666700000066650000016660000001665000000C660000002CB500000027A0000000CC00000000C000000000|273,398,0,0,1,113251,322711,000000000000000000000000000000000000000000000000000000000000CCCC00CCCCC666CC666C168I7B68I5168I5168I5166G5166G52666A2666A2666A2666A0B6700B67002C0000CA000000000000000000000000000000000000000000000000000|272,10,0,0,0,11,122,00166665000166CB66500666CB666017C6CCCB6517CCCCCCC567CCCCCCC667CCCCCCB666CCCCCC66667CCCCB66167CCCCB65166CCCC6651667CCB66516666666650666666660066666666006666666600666666660016666665001666666500166666650|276,9,0,0,0,,122,01600000000665000000166500000016665000001666650000666666000016666666600666666665016666666601666666660166666666016666666601666666660166666666016566666601650660660165000066016500006601650000660066000066|271,0679,0,0,2,3252,133320523722933B20D22F12,004OK00000004K00000001O000000006650000001675000000L67B000010666B500015466666666501666666650166666665016666666501666666650066666665006666666500166666650026502B660026502C660026002C06003I00HA0I003I00I00I|275,4,0,0,0,,122,00006000000006665000006666600001666660000166666000166666666516666666650666666660066666666001666666600166666650006666665000666666600016666660001666666000066666650006666660000666660000016650000000600000|279,89,0,0,0,13,330,00066650000066666500016500160006500006500600000050150000006010000000101000000010100000001015000000101500000010600000001566500006651660001660CB600016CACB650016CA2C650066C02C650067C02C660067C00C650067A0|274,8210,0,0,1,11315191B1D1,333633B32E22,0000CC00000017CCB500016CCCC8F017CCOCCIG51CCCOCDIH57ICCOCDIHB7IICCCIIHB7IIICCCEMB6DIIHCCOM66CIJMCCEM667CEOCCCB666CCCCCC6666666666666666666666166666666516666666650666666660066666666001666666000016666500|278,90,0,0,0,13,122322,0000150000000166500000166665000166666650066666666066666B666666666C6666066666C6600166667B500166666B500166666B500166666B500066666B000016666A000000002C000000000C000000000C000000002C000000000C000000000000|277,10,0,0,0,11,133,0000C000000002C02000020CCA2C000CCCCCCCA02CCCCCCCC02B667B667AC66666666AC66666666CB66666666CB666666667C66666666C266666666A266666666A0B6666667002666666A000B66667000016666500000666600000006600000000150000|281,106,0,0,1,1151,133523632730,000000000000660016500666506660166666666516666666661666666666CB667B6666CCCCCC6666CCCCCCCCCCCCCCCCCCCACCCCCCCCCAIICCIHCCCAIIHDIH66600IG8I666500CB7C666500CB7C666000206666500000166600000006600000000050000|285,079,0,0,1,113151,122321522611,000016000000016650000006666000001666650000166666000066666600016666665006666666601666666665166666666566666666666C6CB7C6C62CCCCCCCCA2CCCCCCCCA2CCCCCCCCA2CCDIIHCCA2CCDIIHCCA2CCDIIHCCA2CCDIIHCCA2CCDIIHCCA|280,79,0,0,0,13,133333,01000000002B7C000000066CC000021667C0000C6667CA00CC0166CA00CC0166C000C00166666650006666666000666666601666666665156666666510666666651061666665155000666500600060650015015060000001006000000101500000000100|284,95,0,0,0,12,122311,0000000000000000000000000000000052000000005666666001666666650166666665016666666616666666666CCCC666667BCBC666667CCCC6666667CCB66666166667C666016667CB6601616661650661666165000000000000000000000000000000|288,3160,0,0,1,1131517191B1D1,921A11B11D21E21F11,00000000000010000K00001K004O000010001K000065006650006500665000OO00OO5004OO00OOK006OL52EOC0066652CCC006966COOM016966COOMA16966COOMA16966CEOCA16966CCMCA16666CCCCA16666CCCCA06666CCCC0IIIIIIIIIIIIIIIIIIII|283,83,0,0,0,13,122323,06665000000666500000066650000006665000000666500000066650000006665000000666650000066666600006666666000CB66666500CC66666500CCCCCCCA00CCCCCCCA00CC02CCCA00BA00017060150001506166666666666666666651666666660|287,42,0,0,0,13,322,0150000000016600000001666000000666650000066666000001666650A001666660A001666662A001666667A000666667A000666667A000666667A000066667A00CCB6667A002CCB672A0002CCBCAA00002CC2CA000000CCCA0000000CCA00000000CA0|291,3958,0,0,1,115191D2,112313522712922B11D32,0066ME66000666ME666016669L666586669L666G66669666666866C666G6687CCCCBG6667CCCCB66867CCCCB6G667CCCCB6618666666G50666666660016866G650001866G500001666650000168G65000016666500001866G50000166665000016666500|286,93,0,0,0,13,,0066000000026500000002A000000002A000000002A000000002A0000000020000000002000000000200000000020000000002A000000002C00000000C2A0000000C2A0000601C5C0001656C62A006065C60CCCCC1606000060616500001650600000060|290,438,0,0,3,1353,130330533733,000166500000166HB50000666IB6000166667B500166666C500666666C600666666C600666666I500166668I5000666666000026666A000020B70A00C020A20A0CC020A20A0CC0C0A20C0C2CA0A202CA0000A200000002A2A000002C00CA0002CA002CA0|294,590,0,0,1,113151,111311511711,000650000000166500000016660000001666500000166650000016666000001666600000166660000016666000001666600000166660000016666000001666600000IIIIIF0000IIIIIF0003IIIIII000CCCCCCCA00CCCCCCCA00CCCCCCCA00CCCCCCCA0|289,0678,0,0,2,12325292,133311511711933B11D21F22,00000000000010000000009000000006600000000665000000166F000000L6666I6600L666G66G601666G86G6504666I66650466666665046666666504666666650066666665006CA2B6680067A2A65I0062A2A600006CACB60000000000000000000000|293,7,0,0,0,,110,00160000660016666666006666666600666666650066000165006500016501666666600166666660016666666001600006600660000650066666665006666666500666666650165000160016500066001666666600666666660066666665006600006500|297,089,0,0,2,1252,111311511711,0002CC0000000CCCA000002C00C000002A00C000002A00C000002A00C00001666666001666666660166666666016666666601666IG66601666II66601666IG66601666IG66601666IG66601666IG66601666866660166666666016666666600666666650|292,80,0,0,0,12,132311,0050000000006000000001600000002C600000007CB5000000CC6500000001650000000166000000016600001601666666660166666665016666666001666666650066666665001666666500166006660016600616001510150600251A250C002A2AC00C|296,2,0,0,0,,133,00150000000066000000016650000001665000000166500000016650000000660000001566150100066660010006666016500016601150000666615000016601500001660150000616016000151601600010165160000016665000000666500000016600|299,389,0,0,1,1152,122311520730,0000II000000000300000003II000000666B660001667C6650017B7CC650017B7CC650017B7C7650017B7B7650017B7B7650017B7B7650017B7B7650017B7B7650017B7B7650017B7B7650017B7B7650017B7B7650016B7676500066666600000F00I000|295,520,0,0,2,1252,130511,00CA002C0002CCB7CCA00CCB667CC00C666666C02C666666CA2C666666CACB6666667CCB668G667CC666II666CB668IIG667B668II6667CB66II667CCB668G667C2B666666CA2C666666CA0C666666C002666666A000CC66CC00002CB7CA000002CCA000|298,609,0,0,2,123252,111311511711,2CCCCCCCA00CCCCCCCA006G686665006G686665006G686665006G686665006G686665006G686865006668686000186866600006G86G5000018886000003IIIF0000016665000001666500000166660000066666000006666600000666665000066666500|302,18,0,0,0,12,111311,000166500000166665000166666650066666666016666666651666666665666600666666650016666660000666666000066666600006666660000666666000066666600006666660000666CCC0000CCCCCC0000CCCCCC0000CCCCCC0000CCCCCC0000CCC|301,81,0,0,0,11,111,0000000000000000000066666666666666666666666C66C666667CCCCB66667CCCCB6666CCCCCC6666CCCCCC66667CCCCB66667CCCCB66666CCCC666666CCCC6666667CCB6666666CC666666666666666666666666166666666500000000000000000000|305,893,0,0,3,133353,333733,000000A000000016C00000006660000000666000000166600000066660000006666000001666660000066516500026650150000C5001500I000000600IF000006003IF000060003I000160000IF001500000DF06502CCCCCCCCACCCCCCCCCCCCCCCCCCCC|300,0231,0,0,3,1333537293B3D3,330730D30E30F23,0000003IA0000000CII00II0046CCF3ICA049L7ACC660199LK6OO902C6OKLO9602CCB0L6CC016CC02CCC02C6502B6603HA0006CA01I00002DF01500000IF0150000015015000001506000000151600000016160000001606000000160000000006000000|308,07,0,0,0,12,120333,00001000000006665000000666000000016500000002CA00000001CB00000016666000016666660006667666501666C666501667CB666066676C66606667C6666566667B666566676C66656667CB66601666766660166676665006666666000066666000|303,80,0,0,0,12,122322,0002CA0000000CCC0000000CBCA00000C666C0000CC6667C002CB6667CA02C66666CA02C66666CA02C66666CA00C66666C000C66666C000C66666CA02C66666CA02C66666CA02CB6666CA00CB6667C0000C666C000002B67A000000CCC00000002CA0000|307,8349,0,0,1,1131517291B1D1,112311511712911B11E33F22,0000000000000000000000000000000066666666026666666602BCC7CCCC0CBCC7CCCC2CBCC7CCCC2C67B6CCCCIIIIIIIIIIIIIIIIIIII666666666666L666696669OL669OL66O9L669LO61O6L6696O50OOK004OK004O0000OK000000000000000000000|310,70,0,0,0,12,122312,C2A0020C0CC2A002AC0CC2A0020C0CCCA00C0C2C2CC00CCCCA0CCA2CCCC002CCCCCCA0000CCCC60000007B665000067666500666666650666666666066666666656666666666666666666616666666660666666666006666666600066666660000166666|306,087,0,0,1,113153,120333520,00066650000066666000067B66C60006B7BB6B50177BBBB7501B7BCBC6606B66BB66B56CCCBCCCB566B6666B656CCCBCCCB56B66BB66B56B7BBBC665G77BBBC76FI6B7BC6B8F367B66C6I03I666668F00II6668IF003IIIIII0000IIIII000000IIIF000|312,948,0,0,1,113151,111311511711,0000000000000000000000000000000003IIF0000003III000000IIIIF00003IIIIF0000IIIIII0000666CCCA0016667CCA0066667CCC0166666CCCA1666666CCA66666667CC66666666CC66666666CC666666667C666666666C00000000000000000000|311,7,0,0,0,,123,01660000000666500160066660066516666506156666650600166665060016666606500666666160016666656500666665150166666606066666660606606666061650166606160066666666016666656506666660650666660066066666000000000000|309,9168,0,0,1,11325191B2D1,330523723B12D21F12,00000000000000000000000000000000100000000060000000016000000001CCC002CA03CCC667CA03DHC667C000CCCCCCA0002CCCCA00166CCCC6656663IIF6666O63IIF6O66O63IIG6O66660IIF6661660000665060000006000000000000000000000|315,3298,0,0,1,11315191B1D1,133,166666666566666666666666666G666666668I6666O9OOIIG669OOO8IIIO9OOOL8IIIJO6OO68IIIIL69L668III7B66666IHI7B66C668HDCCCCCCCCCCCCCCCCCCCCB666666667666666666666666666666666666666666666666666666666661666666665|313,381,0,0,1,3151,111311511711,00000000000000000I000000002C000000IIIIF00002CCCCA0000667B6A0001667B6A000CCCCCCA0IIIIIIIII0IIIIIIIIIFCCCCCCCCCACCCCCCCCCB2CCCCCCCCB6B6766B676666666666666666666666666666666666666666600000000000000000000|316,85,0,0,0,12,122321,0066600000016CC50000016CC50000016CC66600016CC6666006666666651666666665B666666666666666666600666666660016666666001666666600166666660015066666002A0CC667000000002A000002CCC000000C000000000C0000000002CC00|314,930,0,0,1,1151,121,2CCCCCCCCACHCCCCDHCCCCCCCCCCCCCCB6CHCCDCC666CHCCICB666CCCIHCB66666CCCCB66666CCCHB66I66CCCC666666CCCC666666666C666I8G66676666666666866666668I66668G66II666666666666686666II666I6666II66666666661666666665|321,70,0,0,0,13,322,000000160000000006500000000160000000006566650000656665000016666500061666650016666CB5016666667B066666667C5666666667CB6666666CCB666666CCCB666666CCCB6666667CCB66661666666665066666666001666666500016666500|319,0736,0,0,3,13325391B2D2,133333533613722933B30D33E33F11,000015050000100161000069OOL650019ONJOL50019JIINL5C06NIIIIJ6C068IIIIG6C068IIIGG6C066III8660066666666001666666502B66666650CC666666CCCCC6666CCCCCCCCCCCCCCCCCCCCCCC000002CC0000000IHC0000000IF20000003IF000|317,69,0,0,0,11,133,000015000000066660000017CCB5000067CCB600016CCCC6500167CCB6500666CC66600666CC66601666CC666516667B666516667B66650667CCB6600666CC66606666CC666666667B666666667B66661666666665CCB66667CCCCBCCCC7CC2CCCCCCCCA|324,0231,0,0,3,133393B3,,0000CC000000OMCCDI0004OMCCDIF009OMCCDIG069OMCCDIG666OOCCII66669OCCIG66666K0036661600000065010051005000505106000060000500000151600000016G5000000066000000001600000000650000000055000000000500000000000000|322,06,0,0,0,12,122321,000105000000016500000001650000001666500000B76B70000666666600076B676B50166B6766506B6B6767606B6B6767606B6B6767606B6B6767606B6B676760666B676660176B676B501766666B5006B76B760000776BB500001CCC50000002CA0000|327,2,0,0,0,,133,00000016650000016666000001666600000166660000166666000166666600066666660016666665006666666501666666500666666650066666660016666666001666666500166666600066666650006666660000666660000066660000001650000000|320,7809,0,0,3,1332537393B2D2,330612723B30E33F33,00006660000001COO5000067COMB50007CCOMCB0017CEOMCB0016CIJCCC5066CIIHCCL067CCIIEOL067CCDIOOL06CCCDIJOL16CCCDIJMB18HCCIIHCB18ICDIICC56IIIIIGCB06IIIII66606IIII666606IIIG666001IIG66600016666000000165000000|325,70,0,0,0,,111323,0A200000000CC500000002C600000006666500006666665000666666666066666666650166666666006666666600666666660066666666006666666600666666660016666666001666666600066516660006551066000605101600060510150005156015|330,016,0,0,2,133353,632,000500100000600006000550000110065000016016A0F0026516A0IF026566A3IF026666C3IF0C666CC6F00CC66CC6F0CCC62CB6IHCCCA1CB6ICCCC50CC8ICCCC000C8IHCCF00001IIIIF000003I0IF0000150II00000068II0000001685000000015000|323,839,0,0,2,113152,111311511711,000000000I000000303I000000303I000001663I000016666600007CCCCC0006666666002CCCCCCC0066666666166666666616666B676616666B67661666666666166666666616IIIIIIII0666666666066666666603IIIIIIIIA2CDCCHCDCCCCCCCCCCC|328,3075,0,0,3,1333537393B3D3,B30F30,000A000000000000100000000010000K4K0060K00O0K1650K0000O115000000O16500003IO0100000DIO010OOO0DJNF04K000DONG000000COII6666017DIG6666526DI6800052BCG8I00002B7CIIF0A06C67DI0000B7C6CA0000C6CA0000002B00000000|333,069,0,0,2,1352,122332522,000CCCC000002B667A0000B66667000C666666C02B6666667A266B66766A266766B66A266666666AC66666666CC66667666CC66766B66C266B66766A266666666A2B6666667A0C666666C002B66667A003HB667DF000ICCCCI00003IIIIF000003IIF000|326,30,0,0,0,13,112223323,6500160000666666000066666600006666660000161516000016666500001666650000116655002A106607CCCC150017CCCC06516CCCCC01667CCACC0066CCCC2A00002CCCCA00002C00CA00002A002A000022CC2A00000CCCC000000CCCA0000000CC00|331,06,0,0,0,11,,000000C6500000066660000016666500001767B600001CB6B60000676666000066666700006667670016666CB506667B676516C67B666016C6666500B66666000066666600006666C6000067B6C5000067B6650000166665000006666000000167000000|329,198,0,0,1,113151,122313511733,0000000000000000000000000000000006600000003I65000000II65000000II65000003II67CCCC16666666656666666665G66666666FG66666666F6CC6666CB56DH6667DC57DH6667IC50CC0002CC00CA0000CA0000000000000000000000000000000|336,187,0,0,3,3353,133330533730,0000CA00000002CC00000002CC66000002CC66600006C66660001666666500G666666600G666666600G666666600G666666600G66666660036666665002B66666500CC66666002CCG666500CCC3G6600ICCA03I000IHC0000000IIA00000003I00000000|334,3510,0,0,1,1231527291B1D1,311512721933B23D23E21F11,0016500000001650000000665000004OOOK00000OO9OK00000OOOOK000004OOOK0000004OOK0000004OOK0000003IIIF04NF03IIIIIIGI03IIIIIIG602CCCCCCB602CCCCCCB502CCCCCCB501666666650166006650016600665001660066500166006650|332,2089,0,0,2,12325292B2D2,113323513713913B23D13F23,00003F00000000JN00000000JN00000000JN0000003III000000JN66000000JO663F0000JN66JN00008G66JN00006666JN00006666IG000066666600156666661616666666666666666665666666665002CCCCCCA002CCCCCCA002CCCCCCA00166666650|339,89,0,0,0,12,123323,000600000000665000000666500016066650006602C650001602C6600010CCB6650050CCB667CCA0066667CCC0066667CCC0066667CCC0066667CCC0066660CCC0016650CCC00026002CCA00260002CA00160000650066500166001600016600260000AA|337,518,0,0,2,,121311521711,0000000000000000000001500000000166666650016666666601666666660666666666G666666666G666666666G666666666G6666666660666666666016666666500666666650016IIIG6500062A2A6500060A2A1500060A201500000A20000000000000|335,89,0,0,0,13,132,0CA00002C02CC0CC0CCACCCB667CCCCCB66667CCCC666666CC2B6666667A266666666A266666666A1666666665B66C66C667B66766B667B6667B6667B6667B6667B666666667B66666666716677CB66A266666666A0B6666667002B66667A0000CCCC000|342,8672,0,0,3,13325393D3,333622733A33B32E22F32,00006600000007CCB000001CCCC500007CCCCB00007CCCOB0000CIHOOC0006CIHCCC6016CDIHCC6560CDIHCC06507CDCCB01607CCCCB06166CEMC6650667EMB6600066666600006666660000666666000016666500001666650000016650000000150000|340,813,0,0,3,133353,323530712,3F3F000000FII3000000F3I3000000F3I3000000CDG3C00000AB667A0000A2666A0000A2666C0000CCB6670000CCB6670000A0B666CA00A02B667C00CCCCB666A0CCC0C666A0A0202666C0A0202B6670CCC00B667ACCC00B666AA02002666AA020026667|338,189,0,0,3,133353,122311511722,016666660006666666500666666650068HCCG650068CCCI650068CCCI650066CCB6650066CCB6650067CCB66500666666650066666665006666666500666666650066666665006666666000068IG65000003II00000003II00000003II00000003II0000|345,048,0,0,1,1151,311511611711,00001000000000150000005666560000166665000016666000001666650000166665000016666500006866G600006666660000666666000066666600006866G500001866G50000C8G8HC002CCBII7CCACCCC66CCCCCCCCB7CCCCCCCCCCCCCA2CCCCCCCCA|343,98,0,0,0,13,122,000166500000166665000166666650066666666006666666601666CC6665166CCCC665666CB7C666667C7BCB66667C66CB66667C66CB66667C7BCB66666CB7C666166CCCC6651666CC666506666666600666666660016666665000166665000001665000|341,03,0,0,0,13,130320,000060000000006000000155660500006666600000666660000066C66000001666600000166650000066666000006666600000166650000016665000000666500006666666000666666600066C6C66002CCCCCCCA02CCCCCCCA0CCCCCCCCC0CCCCCCCCC0|348,98,0,0,0,11,322,00000000000650150160166666666516666666650666666660066666666001666666500666666660167CB7CB6516C6B76C6567B6CC67B66766CC66B66C66B766C61B67B7B6750B6CB7C6700B6CCCC670026C66C6A00017CCB5000001CC50000000000000|346,687,0,0,2,12,130333,02C00000000CC00000000CC0000000CCC0000000CCCA000000CCCB50000000C6600000001666150000166666500006666860000166686500016666660000666GIG00016666IG000066668600006666660000666665000016666500000666600000016600|344,895,0,0,3,1353,112332511722,0000CA00000002CA0000002CCCA00002B66660000B66IIGA002666IIG00016667CC26AB6666CCB67B666666667D666666667B66666666A266666666A00B666666A001666666A00166666600016666670001666667000B67666500066B666A002CCCCCC00|351,806,0,0,2,123252,330533720,00650000000665000000068II000000CDII000002BC63F0000CCCII001507CB8I16665166666666606666666660166666666016666666601666666650166666665016666666500666666650006606666000CF03F2C000CF0IF0C000CF0I002000CF0F002|349,08,0,0,0,13,130330,0001500000000660000000166506500016661660000C666670060066667016A06667A066A0666600666666665016666666600666666665016667C667006667016C016667017A06666600C0066B666000066A666A000170167A00000006C000000002A000|347,938,0,0,3,1352,122332521721,0000000010000000660000006500000IG50000000IF000000066666666666666666666666667CCC6666667CCC66666677CC66666677CC66666677CC66666666CC66666666666666666I6I6666666G6G66666666666666666666606000000600600000060|353,1,0,0,0,,122,16000000656661660666666666666666666666666666666666666666666666666666666666666666666666666666666666666666666666166666666500665166000066516600016651665001660066500166006650061600656000050010000005001000|352,9180,0,0,1,1131527391B2D2,F11,000000000000000000000000000000000000000000000000000000000000000000003I000000004O0000007D2C016CC07I670167CCCB6626I8CIOG86C6I7CEOB86CB67CEOB65005000001000000000000000000000000000000000000000000000000000|350,9,0,0,0,,122,00000000000000000000000160000000066500000016666650011666666501666666665666666666566666666666666666666666666666666666666616666666660006666666001666666600166601660016660166006616016600151500650000000000|356,18,0,0,0,13,330,0000CCA000000200A000000B66700002C6666CA002CB667CA00CCC66CCC0067A002B60266000066CC650000162A650000162A650000162A650000162266000066A067A002B600CCC66CCA002CB667CA002C6666C00000B667000000200A0000000CCA000|355,163,0,0,1,123352,111322511622722,000III0000000III0000002CCCA00000CCCCC00001666665000CCCCCCC00066666660006666666000CCCCCCC00066666660006666666000CCCCCCC00066666660006666666000CCCCCCC00016666650000CCCCC000002CCCA000000III0000000III0000|354,83,0,0,0,13,130,00016600000006665000000CCCA000000CCCA0000006660000000666500000666660000165006600065000160006000006501600000150150000016015000001601600000160160000015006000006500650001600066501650000666660000056660000|359,60,0,0,0,11,212321,0001665000000666600000166665000167BCB650066CCCC66016CCCCCC6516CCCCCC6516CCB7CC6566CB667C6667CB7B7CB667CB7B7CB617CC66CCB506CC66CC6006CCCCCC6006CCCCCC600667CCB6600667CCB660016666665000166665000006516000|358,98,0,0,0,13,230322,00006600000006CC60000007B7B000001CC7C500002BCCCA000076CCCB0001C7B7C75001CCCCC75007CBCCCCB00CCB7B7CC01BCCCCCCC57CC6666C7B7CB66667BB7BB66667CB7BB666677B7CB666677B1CB66667C507B66667B001666666500006666000|357,198,0,0,1,1151,122311522711,2CC6650000CCC6660000CCC666000066666C000066666C0000666666000066666650006666666600666666666066666666656666666665CCCCCCCCCACCCCCCCCCACCCCCCCCCACCCCCCCCCC266CCCC66A06G500186008G50018G006G50018600160000650|362,98,0,0,0,13,123322,0000000000000000000001650000001666000000166650005666665000666666500066677B50016667CB600166666665066667C666666667CB6666656CCB6666656CCB66666517CB66666017CB6B667017CB6C67A016CC67CA001002B600000000000000|361,9160,0,0,3,12325393D3,323730B30F22,00000003020000000J2C0000003NCB000000J7B1000003KC1100000JHC1100000LC1110000JCC1110003LCB1110004HC111100037A11110000C011110002A01111CCCC001111CCC500111155550011115555001111555500111155550011115555001111|360,8620,0,0,1,1131517191B2D1,133333630733930B33D33F11,000015000000016650000006666000006666660006666666601666666665266666666A2B6666667A2CB66667CKJMC6666CENIOMC66CEOIIIOCCCEOII3IJOCCONIF2CIJOONICA2CIIJNIICA0CCCIICCC000CCIICC00000CB7C0000002CCA00000002A0000|365,98,0,0,0,13,130333,0000000650000066665000166666500166666650066666666016666666656667B6B66566CCCCB7B61CCCCCC7C60CCCCCCCC600CCCCCCCB00000150CB00150050C500165002C50006600CB0000167CB60000066B600000066600000006500000000600000|364,983,0,0,3,133353,333533732,0016000000006600000003660000000IG65I00002DI66IF000CCIG68F000CCDI6660002CCI66C0000CCDG6CA0002CCG6650000CCB67C00002CB66600000CC66CA00002C66CA00000CB665000002B665000000C6665000002C6660000002C6600000002CA|368,970,0,0,1,113151,132533622,166666CCCA666667CCCC66666CCCCC66667CCCCC6666CCCCCC6667CCCCCC666CCCCCCC668HCCCCCC668IDICCCC668IIICCCB66IIIICCC668IIIICCB66IIIIICC666IIIIICB6666IIIIH666668IIIG666668IG66666666I66666666666666661666666665|367,27,0,0,0,12,122311,666600000066665000001666600000166660166601666666660000166665000016666500001666600000150000000015000000001500000000150000000015000000001A0000000CCCA000002CCCC00000CCCCCA0000CCCCCC0002CCCCCC0002CCCCCC00|371,98,0,0,0,13,322,00000066000000066660000066666500166666650026666666000CCCCC660000000CB600000002C6000002CCC500B50CB7C50267CB66C00B6666666076666666656666666665016666666501666666650066666665006660666500606066650160606065|366,83,0,0,0,13,321,0066666000007CB6600001CCB6650017CCB666506CCCB666607CCCB666607CCCB666607CCCB666607CCCB666607CCCB666607CCCB666601CCCB666501CCCB666500CCCB6665007CCB6660001CCB6660001CCB66500007CB660000017B650000001650000|370,583,0,0,1,1151,123333522732,00016650000016B665000066B6660001766666500166B666F006666666I006666668G00676667D6006CB667I6007CC66CHA002CCCCDHA000CCCCDC0000CCCCCA00002CCCCA00000CCCC000000CCCA0000002CCA0000000CC000000002A00000000200000|369,301,0,0,3,1353,530,000000016000000006650000001667000000666700000166670000066667000016666A000066666A000166667000066666D000166667I00066666A000166667000066666A000166667000066666A000066667A00006666DF00001667D000000CCA000000|374,20,0,0,0,,130323,0000016665000001666600000666660000066666026B6000670766660067266666006626506650676600165067B600065066B600066067660006606766000666666600016665165000666016650006000666666600016666666000166666660001666666|373,16,0,0,0,13,330,00001665010001000160001666C0000166667B00066666CC50666666CC60666667CC6A166667CB6A66666CCB7C16666CC67C01111066CC05501007CC00500067CC0000016CCB0000002CC500017CB66500067CB66000167CC65000167CCB0000167CC000|372,0948,0,0,1,11315191B1D1,311623B11E22,000166500000166665003III66IIIFHCCCG8CCCDHCEODHCCODHCCOB7CCONHCCCB7CCCDHCCCG8CCCD3CCCG8CCCF1HCD66HCD516I6666I651666666665166C66C6651667CCB665166666666506666666600166666650016666665000166665000001665000|377,89,0,0,0,12,322,1760000000BB6C500000C67B600000C6C66CA000C7B67B6500CC66C666002B67B666002B6C6666502B7B6666502CCB6666600CCB66666502CB6666C502CB6667C602CB6667C602CB666CCB02CC666CC600CCB667C600CCC667C5002CCC66B50002CCCB60|376,017,0,0,3,53,111330511730,0000000000000000000000000000000066666665006666666500666666650066666665A066666665C066666665CC666666652C6666666500IIIIIIIF000H0003D0A00C0000A0C00C0000A0C00C0002C02CCCCCCCCC000000000000000000000000000000|375,368,0,0,1,123151,333533621711,00000000000000000000000000000000003F00000000IIF02ACCA3III02AIIHCCDIFCA2IIIICCCC00CCDIIIHCC0CCCCCIIII02CCCCCCDI516CB7C6CB66666666666666666666666666666666666666660000000000000000000000000000000000000000|379,8019,0,0,2,12325291B1D1,530622711D30F21,000167650000006766660000B7666600016C650000000C000000000C000000000C00000000CCA000017IJNIB5016DIJNIH6517DIIIIHC56CDJNINHC66CDJNINHCB6CCIIIICCB6CCCCCCCC66CCCCCCCC617CCCCCCB5066666666004666666K0004OOOOO00|380,5,0,0,0,,120,00001500000000660000000166500015066660156516666516661666656665066660161506666015151666651515166665151516666515151666651506666666600166666650000666600016066660651166666655006566160006666666601666516665|378,0381,0,0,3,1333537393B3D3,133332722933B30D30F22,CIJO00CIIKCDIO02CIJO2CIJK2DIOK2CDJOCIJO00CCIMCIOK002CD66JO000026666K000066666500016666660001666666500666666650066666666006666666600666666660066666665001666666500166666650006666660000166665000001665000|382,398,0,0,1,123251,111311510732,00000000000000CIDHA000015000600006666665000666666500166666650016666665006G666667006G666667166G6666673666666667366666666736666666671666666667IHCDIIHCDFICHDIICHDFICIDIICIDF0CCA00CCA002C0002C000000000000|383,89,0,0,0,11,120313,000666000000166650000016666000006666600000CC6CC0000066667000006666600000CCBCC000066666610006CCCCC6000666666600066666660006166656000606660600015000150000666660000001CA0000006666600001666665000166666500|381,170,0,0,1,1251,111311511711,0000000CCC000DCCCCCC000D0000000003FF0000000CHHCCCC0003FF00CC0003FF00000003FF00000003F000000003F000006666666660666666666066666666606666666660166666666006666666500166666600006666600000666665000066666500|385,286,0,0,1,1151,122322522722,00F000000003I000000003I000000002CA000000027000000002700200000272020A000060022A00027016600002CC666C0002C067650002CC7CC7A007B57CC50006667CB00006666CB50006666665000166666500016666660001666666500166666660|386,938,0,0,2,1252,322711,0000000000000000000000000000000000000000000000000000000000002CCC00CCCAB666CC6687B66I7B668HB66I516687B666A266671666A26665266700B66A0CCA002CC0000000000000000000000000000000000000000000000000000000000000|384,8406,0,0,3,13325393D3,122330D22F20,004K0000000OIJK666000NIIG666604IIGG666654IG66666654G6666666646666666666666666666666666666666666666666666666666666666666516666666600666666650016666660000A0C0200002C0C0C00002A2C2C0000CACA2C0000C0C02A000|388,806,0,0,2,12,133333,000I00000003IIII000003CCCI000002CCCD00003HCCCCI0003CCCCCI5003CCCCB66503CCCB666603CC66666653CB66666653666666666166666666666666666666666666666666666666666666666656666666665166666666006666666500166666500|389,3809,0,0,1,1131517291B1D1,311511711911A11B11D11E11,0004OOK000CCCOOOOCCCOOOOOOOOOOCCCCEMCCCC00004K000000004K0000000CCCC0006666666666666666666666666666666667B676676667B676676667B676676667B6766C6667CCCCCC6667CCCCCCIIIIIIIIIIIIIIIIIIII2CCCCCCCCC0CCCCCCCCC|387,3910,0,0,1,1131517191B1D1,322512911,3IIIIIIIIFIIIIIIOIIIIIIIJOOONIIIHCJOOOOIICCCOOOOOIHCCCOOOOONHCC666OOONHCB666OOONGCBO7BOOON66B666OOON76B666CCCI66BO9LCCCD66B666CB6696B666CB6666BC9LCBOO66B6667B6676B6666BOO66B97B6BOO66B6666B6616B6666B65|392,2106,0,0,1,1131517191B1D1,511933A12D11E12,2CCCCCCCCACCCCCCCCCCCCCCCCCCCCCCCCOOCCCCCCEONJOMCCCCENIIJMCCCCOIIIIOCCCENIIIIJMCCENIIIIJMCCCNI66IJCCCENG668JMCCEN6666JMCBCL66669C767666666B6666666666666666666666666666666666666666666666666661666666665|391,16,0,0,0,,122312,00001000000000650000000166500000CCCCCA0000CCCCCA00606666650061666666606666666665666666665666666666516666666656666666665516666666650666666660016666660000666665000066666500000666600000066650000006665000|390,2350,0,0,3,13335393D3,130333530730920B23D23F30,00000000060000000006000006651600001665160000166016500016601560001660A065006665A065016665A065006660A015006650A00C66665OOO02006653IF0O006653IFOOO16653IF2CA16653IF2CA666630F2CA16650002CA166000020A6660000|395,021,0,0,2,1252,132333533711,000000000000000000000000CC00000002CCAF00000CCCIIF002CCB66IF02CCB6666IA2DI666667ACIG666666CCIG666666CCI66666667CD666666672C666666651C66666665166666666516666666651666666665066666666000000000000000000000|394,689,0,0,2,123252,123313522722,00000000000010000000006000000001600000000665000000H6G6000000CB66G86G00CCB6G86G602CB6G86G8F0266G86G8F0266666665026666668F026CCC668F0067CC6665006651666800G6515G580061515600006656660000000000000000000000|393,93,0,0,0,12,123323,00050050000001015000000155000016666666656666666666666666666667CCCCCB6667CCCCCB6667CCCCCB6667CCCCCB6667CCCCCB6667CCCCCB6667CCCCCB6666CCCCC666666666666616666666650160000650015000015001500001500100000050|397,9340,0,0,1,11325292D2,130330533733933B33D33E30F22,00016650000016CC6500006CCCC600017CCCC600017CCCC650017CCCC6A0026CCCC6A002BCCCC7A002B7CCB7A002B6CC67A00166666650019O66OLF0039L6696F003G666680000I6666I00008IG8IF000063IIF600016666665006000000600666666660|396,12,0,0,0,13,122,00002A000000002A00000CCC2ACCC00CCCCCCCC00CCCCCCCC002CCCCCCA007CCCCCCB017CCB6CCB5166666666566666666666666666666666666666666666666666666666666666666666616666666651666666665066666666001666666500006666000|400,68,0,0,0,13,332,000015000000002A000000002A0000000015000000002A00000000CA0000000066000000006600000002CCA0000002CCA0000001665000000666500000066660000005661000001666650000166665000061665500005600510001650016000665006650|399,067,0,0,2,1252,112333512723,000500000003I500000016650000006665000000666505010066651606500I656666600I666666650I666666660366666666036666666500G66666650006666665000666676500067A0C6500067A0C1500067A0C1500067C2C1500065C2A1500065C2A15|398,7065,0,0,2,11315191D1,112311511711911B11D11F11,000000016C000000066C0O0066666C2OK666666C2OL666666C0OL666666C046666666C4L6666666CO66666666CL66666666C666666666C6666666G6C6666666IGC6666666IIC1666668IIC066666IIIC0001580000000105000000010500000016665000|403,8913,0,0,1,1131537391B1D3,321522722921B12D22E20F22,006666650000166660000166666600066666665006CCCCCB5006CCCCCB5006OOOOOL5006OOOOOL5006OOOOOL5006OOOOOL5006666666500G666668F00IGIIIGIF00I68II68F00IIIIIII0003IIIIIF0000CCCCC00000C0002A0002A0000C000CCCCCCC00|402,38,0,0,0,12,111311,0006650000006666500001666670000666CCBC001667CCCCAA1667CCCCA06666CCACA06665000000666502000A666500000A6665000000666500000166660000066666500016666660016666666666666666666666666666666666666666666666666666|401,06,0,0,0,11,133322,000000000000000000000000650000000166500000167B6500006766B600066B66766016B6666CB5B7C6666CB7C66B66766CCB6C66C67CCC667B66CC2CC67B6CCA0CCC66CCC000CCB7CC00002CCCCA000002CCA00000002A000000000000000000000000|406,89,0,0,0,13,122,0002CCA0000026666A0002666666A00B666666700666666660266666666A1666666665B666666667B666666667B666666667B666666667B666666667B6666666671666666665266666666A06666666600B6666667002666666A00026666A000002CCA000|404,8719,0,0,2,1232517292B2D1,322523722911B11D12F21,00200000000020000000002000000000I000000003II00IIF00I68F0IIF0I666I03IF0G666800I001666500000166680000016668IIIII16668IIIII16667CCCCA16667C7C7A16OL7B6B7A19OO7B6B7A19OO7B6B7A19OO7C7B7A19OO7CCCCA1OOO7CCCCA|409,438,0,0,1,1151,123313521,00666665000066CB6500007CCCC50002CCCCCC000CC6867CA02C66866CA02C668667C0CB668666C0CB668666CAC666IG66CBC666IG66CBCB68G666CACB6I6666C02C666667C02C66666CA00CC6667CA002CCCCCC00007CCCC5000066CB65000066666500|408,98,0,0,0,12,122322,000000000C00000000CC000000CCCA00CCCCCC6602CCCCB6660CCCB666660CCCB666600CCCB666650CCC6666650CC66666652CC66666502C666666502B66666650266666660026666665002666666500C666665000C666665000C666560000B661500000|407,38,0,0,0,13,122222332,666660000066666500006666650000666665000066666000006666700000666CC00000667B7A0000667CCA0000667CCA0000667B6A0000667CCA0CA0667CCC0CCA667CCC0CCC667CCA0CCC667CCA2CCC66CCCACCCA66CCC002A067CCC000006CCCA00000|412,381,0,0,2,1252,321722,000010000000066650000066666500016666G6000166666G000166666600016666G60000666665000016666000000010000000002A00000000200000000010000000001000000002CC00000002DC00000002CC00000002CCA0000000CHA0000000CCA000|411,30,0,0,0,,133333,00A000000000C00000000000000000C00B6650002A066665002C6666660000666666000066666650016666665001666666500166666650006666665000666666100016666505000666600500001500050000000015000066665000000000000000660000|415,382,0,0,3,133153,133312,02CA002CA0CCCCCCCCCCC666CC666CB666666667B68I6688G7BII866IIG7BIG86IIIG7B8IG8III67B8I66III67B8668III67B6668I6667B68G8I6IG7B68I6G6667B66G6G68G7B6666668G7B666666667B666666667BCCC66CCC7CC0CCCC0CCA0002A0002|414,01,0,0,0,12,330,00000666600000016650000000660000000015000006661500006666650001600165000150006500065000150006000015000600001500015000650001600060006167C650006667C600006002C00000000220000000022000000002CA00000002CA0000|413,834,0,0,1,113151,111311511711,000000000000001666660000CC6CCC000CCC6CCC002CCC6CCC02CCCC67CC06666666660666666666166666666606666666660CCCCCCCCC668IIIIIII666IIIIIII6666666666160651606516065160651606516065160651606500000000000000000000|418,839,0,0,1,113151,111311511633,0000000000000006666600001666660000CCCCC60002CCCCCB000CCCCCC6002CCCCCB6002CCCCC66006666666601666666660G666666663G666666663G66666666IG66666666IG666CCCCCIG667CCCCC3G66CCCCCCIIIIIIIIIIIIIIIIIIII0000000000|417,907,0,0,1,1151,111511,0A000000202C000000CACCA02A02CCCCA2CCA2CCIIFCCCC3II665CCCC166665CCCC166665CCCC166665CCCC166665IIII1666651666166666666666666666666666666666666666666666666666666666666666666666666666666666666666666666666|416,6709,0,0,2,1232517291B1D1,312511622712A22B11E22F11,000000000000003F000000003F000000006600000000CC0000000666600000166665000016666500001666650000L69L690000B8IIG70004L6CC69K002B8IIG7A00MB8IIG7E00CBIIII7C00CBIIII7C04CB7EMB7CK2CB7EMB7CAOOL7EMB9OO2CB7EMB7CA|421,6825,0,0,2,1231527192B1D3,133322523711923B11D12E11F11,06666666601600000065600000000664OKKK04K67EOOOMCEMB54OOOK04K1500000000163IIIF03F67DIIIICDHB5000FF000150005500017B6666CB7B6166650156500000000153IIIF03F17DIIIHCDHB63IFFF03F6600000000616000000650666666660|420,0873,0,0,3,13335193B3D1,311522711922B11D22F11,00000O000000000O5000000000000000003F00000000G80000000366F0000IIG668II03II67B6IIF3IG6CC68IFIIG6CH68IICCB6CC67CCEEB66667MMEEB66667MMEEB66667MMEEB66667MMEEB66667MMEEB6II67MMCCB6II67CCCCB6II67CCCCB6II67CC|419,196,0,0,1,113251,311511611711,CCC0000CCC2CCCCCCCCA1666666665066666666000I02A0I0003I0CC0IF0666666666602C0000CA000C0000C0000I0000I0000I0000I0000I0000I0000I0000I0000I0000I0000I0000I0000I0000I0000I0000I0000I0000I0002I0000IA002C0000CA0|424,098,0,0,1,113151,123311512633,0000CC0000000CCCC000002CCCCA00002CCCCA00006666660001666666500166CC66500167B7B6503G677BB68FIG6C7BC68III6766B68III67CCB68III66CC668III6666668III6666668III6666668III66CC668III7BCC7B8ICC7BCC7BCCCC7BCC7BCC|423,3840,0,0,1,11315191B1D1,311521911D21E12,2CCCCCCCCACCCCCCCCCCCCCCCCCCCCCCDICCCCCCCIIICCCCCCDIIICCCCCCDII666CCCCDIG666CCCCBIGO8GCCCC66G666CCCC86G666IIIC66GO9LIIIH66G666IG6696G666IG9O66GI9LIGOO66G6668G6686G9666GOO66GO8G6GOO66G6666G6616G6666G65|427,8913,0,0,1,11315191B1D1,311511611711911A12B11D11E12F11,0I03F000000I03F00000060150000006015000000I03F000000I03F000000I03F0000006015066660I03F196660I03F1999L0I03F1666606C17B99OL0CC1CB6666CCCCCB99OLCCCCCB6666CCCCCB6666CCCCCB6666CCCCCB6CC6CCCCCB6CC6CCCCCB6CC6|422,8103,0,0,2,1231527292B2D2,113311512711911B11D11,0000CC0000000266A0002CCB667CCACCCB667CCC16667B6665166G66866516LG6689654LLG66899K16LGL98965166GL986654LLG66899K4LLG7B899K166HCCD665166HCCD6654LLIOJI99K1LLIOJI995166IOJI665166INJI665166IIII665166CCCC665|426,87,0,0,0,13,133,01500000000660000000166500000066660000001666500000166660000001666500000166660000016666500000166660000016666A000006667CA0000166CCC0000167CCCA000067CA2C000017C02C000017C02A000000C2C0000000CCA00000000C00|430,98,0,0,0,13,120323,0000000000000002CA0000000652002BC02056A0215A1665A0B6671605A0A5620166A0A6622660A0B16725120021666665012B66666516016666B566016666B6660166666666016666666601666666660166666566016666651601666665010000000000|425,98,0,0,0,,112311,0165016500066606660006660666001666666600166666660006660666000666666600006666600000666650010666666516566666666666666666666666666666566666666656CCCCB66606C7B7B66606CCCCB666066666656601666660060000000000|429,89,0,0,0,12,133322,000000CC00000002A2A000000200A000000CA0A000000CA0A000000000A000000000A000660000A001666665A001666666A0666666666616666666651666666665166666666506666666600666666660016666665000666666000020000B000000000200|433,0348,0,0,3,1132537292B3D3,122311B23D20E33F21,000000IF000000000I4O16666663J466666660OO66666664K01666666OF00CCCCC4NF00CCCCCOI000IIIIJN0000CCCEN00000IIIOI00000IIIII00000CDNCC00000IJIII00000CMCCC00000CCCCC00001666665000666666600066666660001666666000|428,20,0,0,0,11,132311,0000000000000000000001666666000666666660666666666666666666661666666665167CCCCB6506CCCCCC6000CCCCCC000066666600006666660000666666000066666600006666660000666666000066666600006666660000166665000000000000|432,306,0,0,3,1353,130330530730,0066500000010060000005000000000500050000166666000066666650006666665000666666500066666650006666667CCC6666667CCH6666667CCH6666667CCH6666667CDC6666667CIC6666668ICC6666667CCC6666667CCC16666CCCCC00002CCCCC|434,60,0,0,0,11,130311,0006666000001500150000100005000010000500001000050000100005000010000500CCCCCCC7CCCCCCCCC7CCCCCCCCCCCC1B76B76B752B76B76B75076B76C7B00B76B76B700B76B76B70026B76C7A00176B76B500176B76B50026B76C7A00076B76B00|431,983,0,0,3,1353,133312530733,000000003I000000003F166666667A666666667A5050505170605050517066666666C060505051C060505056A060505056A060505057A060505057B0165050671506666667050000016C050000000015666666666066666666500F00000I000F00000300|435,0867,0,0,3,13325392B3D2,133733933B33E13F22,00166000000166660000066666500016666660006666666A00666OL66CA0669OO66CC0669OL66CCA666O666CCA1666666CCC1666669CCC066666OMCC016669OMCC001BCCOCCD003CCCCCCD000HCCCCCF000ICCCCDF0003HCCDI00000IIIIF000000IIF00","h3":"0,68,0,0,0,,122,6666667BCA|2,68,0,0,0,,122,56656566CA|4,05,0,0,0,,111,AC6A656665|5,85,0,0,0,,111,576C676665|6,85,0,0,0,,111311,AA60656665|11,89,0,0,0,,111,BCB5B56665|12,98,0,0,0,,122,AB6666B7CA|15,209,0,0,0,,122511611,GG6666CCCA|16,879,0,0,0,,111521622,HICH676665|17,892,0,0,0,,311533622,F3F267B77A|18,89,0,0,0,,133222,BC6C67B765|21,8,0,0,0,,111,5100666665|24,80,0,0,0,,111233,CCCBBB6665|25,78,0,0,0,,133333,176565150A|26,230,0,0,0,,122521,66B6HG7B20|27,50,0,0,0,,122311,A151C07A65|29,38,0,0,0,,111,066161C6C5|30,2,0,0,0,,122,1166666600|34,340,0,0,0,,111,6767D8B665|38,96,0,0,0,,122222,676C67B7AA|39,70,0,0,0,,111,176766B6B5|40,19,0,0,0,,111,2167776665|41,384,0,0,0,,311512613,71BFC8C81F|42,908,0,0,0,,133322533633,3HI6B76BB5|43,79,0,0,0,,133222,BB6B6C6C2A|44,06,0,0,0,,122311,0100B51675|45,8,0,0,0,,122,5150661605|46,079,0,0,0,,111,BB6DGB6665|47,98,0,0,0,,111,C6B6661660|50,706,0,0,0,,133311511,0565B6C6DF|51,078,0,0,0,,111,5D6B6766G5|52,205,0,0,0,,133311511,AA66686825|54,2,0,0,0,,111,0100666665|55,2,0,0,0,,111,1060656665|56,2,0,0,0,,111,0050606565|57,06,0,0,0,,111,566566162A|59,27,0,0,0,,113322,66B5202020|61,12,0,0,0,,133322,616060202A|62,52,0,0,0,,133311,66656510CA|69,18,0,0,0,,133,BB6B761520|74,0,0,0,0,,122,0005060665|77,041,0,0,0,,122311522,35G5676C70|78,839,0,0,0,,132531,G668CA6B65|79,06,0,0,0,,111233,22CC6A6765|81,4,0,0,0,,122,6665100010|83,968,0,0,0,,111311511622,IFC0CA6665|84,32,0,0,0,,123211,7BCBC67B65|85,0,0,0,0,,111,6060661665|87,924,0,0,0,,122311533633722,22D58G1615|90,12,0,0,0,,111,51626566B5|91,08,0,0,0,,122332,2A20666660|92,02,0,0,0,,133311,A260651665|96,027,0,0,0,,131,B666I7676A|97,4,0,0,0,,122,5151656665|98,62,0,0,0,,122311,0B6A656660|99,12,0,0,0,,122311,2ACA151660|100,072,0,0,0,,111,666888CC65|103,86,0,0,0,,122,116666CCCA|104,583,0,0,0,,133533,616666CCIF|106,68,0,0,0,,122233,BCB66CC660|108,06,0,0,0,,111311,666B6260A0|109,835,0,0,0,,111311,366G6868CA|111,186,0,0,0,,311511612,IICA6766CA|113,081,0,0,0,,311533611,6665DDHDDA|114,68,0,0,0,,133322,7060651520|115,87,0,0,0,,122233,CCC6CB6665|117,10,0,0,0,,122322,51706A2B05|118,670,0,0,0,,113533,3GG666CC65|119,58,0,0,0,,133311,CB65652A00|120,603,0,0,0,,333511633722,00A0C066IF|121,607,0,0,0,,111522623,76I78766CA|122,054,0,0,0,,133322522622733,H161D0D500|123,83,0,0,0,,133311,C515176250|124,81,0,0,0,,133311,056765C5C0|125,81,0,0,0,,122,05166666CA|126,039,0,0,0,,133311522,10CB6666FF|127,193,0,0,0,,122333511633,15IG66B7AA|129,239,0,0,0,,111322511633,2ACB6666FF|130,138,0,0,0,,111511,528HB66665|132,389,0,0,0,,322522611,6667CCHDFF|134,017,0,0,0,,133311511622,B26CG786I5|135,910,0,0,0,,133321511633,IA506C676F|136,063,0,0,0,,111533,186866CC55|137,037,0,0,0,,133333522711,30608566DA|138,983,0,0,0,,122322521611,10IGCB7B55|139,819,0,0,0,,111322522622,20I2DC6665|140,18,0,0,0,,111,65C06566BA|141,021,0,0,0,,111511,826H66B765|142,819,0,0,0,,111312511622722,00C1BB8G85|143,72,0,0,0,,122,11666666CA|144,20,0,0,0,,111311,0A6A656665|145,07,0,0,0,,121311,6660101ABA|148,834,0,0,0,,122322511622711,B765GA3A10|149,01,0,0,0,,122222,CBC6767B75|153,0,0,0,0,,111,1515166000|155,1,0,0,0,,133,6665651000|156,68,0,0,0,,122223,65C0657BCA|157,03,0,0,0,,122311,CC6010B565|159,0,0,0,0,,111,1511606560|161,81,0,0,0,,111,666565B7CA|162,0,0,0,0,,111,6665651510|164,18,0,0,0,,122,6BC6BB7B65|165,98,0,0,0,,133,026B6666BA|167,39,0,0,0,,122,6B6165BC0A|168,213,0,0,0,,111633,6B7G6D6D6F|170,6,0,0,0,,122,0515656050|171,10,0,0,0,,322,001510C0A0|172,034,0,0,0,,311511611,6A6A8AGDIA|174,78,0,0,0,,333,A2A0B00605|175,07,0,0,0,,122,026B6666CA|176,1,0,0,0,,111,5151601565|177,07,0,0,0,,133,B1616566CA|184,84,0,0,0,,121,6BB6B667B5|186,98,0,0,0,,133211,CB6666CCBA|187,43,0,0,0,,133311,0001657765|188,80,0,0,0,,113,66B7CC6665|189,890,0,0,0,,122311533633,CCIA8A6665|190,08,0,0,0,,122322,1050652AC0|192,30,0,0,0,,122333,51A1701000|193,078,0,0,0,,121,6667878GBA|194,391,0,0,0,,311522622721,I0F07576CA|197,89,0,0,0,,122222,CC6BCB6665|198,185,0,0,0,,222312522633722,G0C0HF7B75|199,02,0,0,0,,133222,156765CCC0|200,06,0,0,0,,122,2AB7B6B660|201,183,0,0,0,,133512622,18G7B6CC55|204,580,0,0,0,,133321622,8H8786BGB5|205,78,0,0,0,,111,6B6B76B6B5|206,98,0,0,0,,133311,0267666600|208,7,0,0,0,,133,0005161665|210,879,0,0,0,,133333511711,0032806A60|211,083,0,0,0,,122511622,CC6G6D656A|214,79,0,0,0,,111,666566B6CA|215,94,0,0,0,,122322,02017C6600|220,34,0,0,0,,111311,006566CB20|222,520,0,0,0,,322522611722,15G1IA7C00|223,43,0,0,0,,122311,51A1C06B60|224,086,0,0,0,,122222522633,6167I6CCCA|225,038,0,0,0,,111333511,226A6F666F|226,75,0,0,0,,122,1A67666615|227,20,0,0,0,,133322,A1A015170A|228,02,0,0,0,,122,5A2A676665|229,83,0,0,0,,122,1565B6C6B5|230,860,0,0,0,,133522633,CB7B6D6I6F|233,08,0,0,0,,111,61616B1C2A|234,70,0,0,0,,122,11666666CA|235,63,0,0,0,,133311,000166B6CA|237,34,0,0,0,,133222,660266CCCA|241,718,0,0,0,,133311533611,61618C3C2A|242,40,0,0,0,,111322,0A2A006665|244,853,0,0,0,,112,686G667B75|246,978,0,0,0,,133533622,GG6B6767CA|247,81,0,0,0,,111311,056665C5B0|248,2,0,0,0,,111,0515166660|249,98,0,0,0,,123222,51B5672CBA|250,09,0,0,0,,123322,0525756050|251,98,0,0,0,,121311,A050666B15|253,2,0,0,0,,111,6565151615|255,267,0,0,0,,333511622722,66I0300FCA|256,81,0,0,0,,133222311,12C0CA6565|257,8,0,0,0,,111,5165666605|259,829,0,0,0,,122,I66765B615|260,83,0,0,0,,111,B56566CC65|261,3,0,0,0,,122,6060656665|262,08,0,0,0,,122211,66C6CA7A70|263,890,0,0,0,,122311511622,1667C63CI0|264,16,0,0,0,,122311,C2A516A615|265,3,0,0,0,,122,0515106050|266,90,0,0,0,,121,6666CB7B65|267,61,0,0,0,,122322,0A1A106050|268,10,0,0,0,,122311,02C16565B0|269,83,0,0,0,,122312,CA01666610|270,28,0,0,0,,133233,CCCCC66665|271,0,0,0,0,,111,5155661655|272,10,0,0,0,,122233,7CCBCB6665|274,821,0,0,0,,122522611,CDCGHB6665|278,90,0,0,0,,111311,666565170A|281,106,0,0,0,,133533,6667CCI615|283,83,0,0,0,,132311,515265CC05|284,95,0,0,0,,132,0167B66665|285,07,0,0,0,,111,666666CCCA|287,42,0,0,0,,133,616A65B72A|291,39,0,0,0,,122,66C6761565|294,509,0,0,0,,122322522611711,606060CAIF|299,38,0,0,0,,113,6675CA6665|301,81,0,0,0,,122,66C6CB7B65|302,18,0,0,0,,121321,66065651AA|303,80,0,0,0,,122,B26C65B76A|307,483,0,0,0,,133311522623,CDIG667B55|308,07,0,0,0,,112322,1061757665|310,70,0,0,0,,111,0CCA656665|312,948,0,0,0,,111311522633722,30I06C6765|313,831,0,0,0,,133311522612,05B6IGB7CA|314,93,0,0,0,,133,CB7B676665|315,398,0,0,0,,111,6DHB676665|316,85,0,0,0,,122,C66566160A|319,067,0,0,0,,133333511,CB6665G80F|320,807,0,0,0,,311521611,88786DCBDF|321,7,0,0,0,,122,0106666665|324,20,0,0,0,,133333,676A000A20|327,2,0,0,0,,133,0565656560|329,19,0,0,0,,122333,017166B700|332,209,0,0,0,,133333511711,30606F66CA|334,153,0,0,0,,122322522633711,F15066CCFF|336,18,0,0,0,,122,266566B6A0|338,18,0,0,0,,111,76B6656610|341,03,0,0,0,,122311,60606065CA|342,86,0,0,0,,121222,CBC6CB6665|343,98,0,0,0,,122,66C6CB7B65|345,04,0,0,0,,133311,65606515BA|346,68,0,0,0,,111321,A250161615|347,93,0,0,0,,132,01666C6665|351,86,0,0,0,,133311,A26566660A|352,91,0,0,0,,122333,00007B7600|355,16,0,0,0,,133233,77C765CB75|357,19,0,0,0,,122,616166CC55|358,89,0,0,0,,111,666C667BCA|359,06,0,0,0,,122,BB677766BA|360,802,0,0,0,,111521622,6667BCHD85|362,98,0,0,0,,111,515666B6B5|363,2,0,0,0,,122,6666665100|364,98,0,0,0,,133222322,5260BA2705|365,98,0,0,0,,133,6665CC1215|366,83,0,0,0,,111233,B7B7B5C6B5|367,27,0,0,0,,133323,60151000CA|368,709,0,0,0,,311511611,G868C6CDDF|369,3,0,0,0,,122,0515656560|370,58,0,0,0,,111233311,6665CA2A20|371,98,0,0,0,,111,652A776665|372,09,0,0,0,,122222,BCCBBB6665|373,16,0,0,0,,122,6B76670275|375,368,0,0,0,,322533633733,03IACD6600|377,89,0,0,0,,132,6167B6B7B5|378,037,0,0,0,,111311511,7760658G65|379,018,0,0,0,,122311522623733,1F03CD7B65|382,39,0,0,0,,122,15666666AA|385,28,0,0,0,,122311,A200B56A65|387,390,0,0,0,,111633,8H8G6CB665|388,80,0,0,0,,133,C2B7666665|389,309,0,0,0,,122322513,IF616676CA|392,210,0,0,0,,122312511611,DCICGH6665|393,93,0,0,0,,122211,67C6CB7B55|396,12,0,0,0,,111,CCCB666665|397,934,0,0,0,,133511,CBC56566I5|399,06,0,0,0,,111322,516566162A|401,06,0,0,0,,122,116767B720|402,38,0,0,0,,122312,7BCB506065|403,381,0,0,0,,132333533622,CB6C65II65|404,817,0,0,0,,133311522633,A15B7C6II5|407,83,0,0,0,,112321,C25260B165|408,98,0,0,0,,111,CCB7666660|409,34,0,0,0,,111211,67C6BBCB65|410,8,0,0,0,,122,5150100605|412,3,0,0,0,,122,6660100010|413,834,0,0,0,,122311522622,2666CC6I00|415,32,0,0,0,,122,677B7B6665|416,607,0,0,0,,132322523622711,306065HD85|417,90,0,0,0,,122,21C6666665|418,839,0,0,0,,111311511,15CA6666IF|420,078,0,0,0,,133311522,226D886675|423,384,0,0,0,,111533633,CD7B6HG665|424,098,0,0,0,,111511,CB68786675|426,87,0,0,0,,122322,5150651C1A|427,891,0,0,0,,333523622711,03F306C6C5|428,20,0,0,0,,122,6665CA1565|429,8,0,0,0,,111,0001666665|432,30,0,0,0,,133,01616C676A|433,048,0,0,0,,233312522633,67DHD0CA60|434,60,0,0,0,,111233,570CCC6665|435,087,0,0,0,,122311522633,61GB6C1H2A","h4":"0,68,0,0,0,,121,666666666667CB7C7CA|2,689,0,0,0,,132533,F3666665665666CHCCA|4,05,0,0,0,,122,A2B6B6656656666B665|5,85,0,0,0,,111,51C2C66B66616566665|6,85,0,0,0,,111311,A22206606656666B665|7,056,0,0,0,,122,00G6G6666666666B6C5|8,0871,0,0,0,,122533633922D33E11,G8G6G6667H67CBCHCOA|9,068,0,0,0,,133333533713,007015C5666G661I6AA|10,068,0,0,0,,133333533732,A06016656651I66C5A0|11,89,0,0,0,,111,BCC7AC60C6516566665|12,98,0,0,0,,113,51B6B66666676BC7AC0|13,58,0,0,0,,111,66B6C66B6666C67C665|15,209,0,0,0,,122522612,G8I8G6666667CBCCCCA|16,8709,0,0,0,,122311511633911A33D11E33,MENEHHDC665B6766B6A|17,8927,0,0,0,,133332533632711922B11D33E33F11,I0I00F00L67L67M6BCA|18,896,0,0,0,,111511633,B7B6A8G2B6CB67B6C6A|19,7,0,0,0,,111,6010050066516616510|20,72,0,0,0,,111,5252B5CB66C66666060|21,89,0,0,0,,111311,5060250076666666665|23,1,0,0,0,,111,6065165166166666600|24,80,0,0,0,,111,CCCCCCCA66666666665|25,78,0,0,0,,122332,16167662B6016002A0A|26,2309,0,0,0,,122333511922B11D11E11,669L67G68D68CG7C530|27,503,0,0,0,,123312522722,B06517017A08C08G685|28,5,0,0,0,,111,5066166166506516000|29,38,0,0,0,,123,01016656661CB6CB7B5|30,20,0,0,0,,122332,00166667666666C2A00|31,38,0,0,0,,123,C1016656661CB6CB7C5|33,3,0,0,0,,132,6666516551511666100|34,340,0,0,0,,113,68B67B67BG8C66B666F|35,1,0,0,0,,111,5150566166666666560|37,1,0,0,0,,111,0055615566516566560|38,96,0,0,0,,133233,00B6CC7BB6B666C7C0A|40,91,0,0,0,,112222,15160B71776CCC6B7CA|41,834,0,0,0,,123333513633,1AB7F67F67G67D07F7F|42,908,0,0,0,,113322533633,3I3I1BB1677776B7515|43,97,0,0,0,,122223,267B5CB5CB6CB60B5B5|44,06,0,0,0,,133333,005015007C52761BB05|45,89,0,0,0,,111311,5060066566616620A5A|46,0879,0,0,0,,133331511933D21,B755HB89O8GC6B66665|47,98,0,0,0,,111,C67B67B666616615660|48,0,0,0,0,,123,1666666566516101550|49,086,0,0,0,,133333533711,50502665B66BC61FG0F|50,706,0,0,0,,122511,06165665C66C66CB7IF|51,078,0,0,0,,133311511,52G0DG6AG67B6736865|52,205,0,0,0,,133,A2066666668668665B5|53,2,0,0,0,,111,6060165166116616550|54,2,0,0,0,,111,0050100066666666665|55,2,0,0,0,,111,1515065066066566665|56,20,0,0,0,,132321,2005015026016066665|57,06,0,0,0,,113321,515656656661661AA7A|58,2,0,0,0,,113,1516116616666066160|59,276,0,0,0,,122333522711,66666IG50A50C00A0C0|61,12,0,0,0,,122311,656606506600A0000CA|62,52,0,0,0,,111311,66666660660160002CA|63,072,0,0,0,,122332512612,667C6CC57C51651G3IF|65,820,0,0,0,,133313511,156668G58G01656B2CA|68,1,0,0,0,,111,1516066166666666500|69,180,0,0,0,,122311511,B766B76B6B66663I0I0|70,069,0,0,0,,111,B7G6GG676676I66676A|71,207,0,0,0,,133333523622733,056615100603I0CC2CA|73,0,0,0,0,,111,1566666566016566000|74,0,0,0,0,,122,0000500500601666665|76,3,0,0,0,,122,1555666511066655560|77,0412,0,0,0,,122311511633711922B11D11E33,0I365G6KG9CG9C6C1M0|78,839,0,0,0,,111511,I56606607C56CB67665|79,06,0,0,0,,132233,2ACC2B72B6AB6766B6A|81,4,0,0,0,,122,6666666555500005000|82,680,0,0,0,,133311511633,28C6C68F68A6DB8G8B0|83,968,0,0,0,,132332521622711,IF3I0CA0CC016576665|84,32,0,0,0,,133211,7C77BCCBCC66C66B665|85,0,0,0,0,,111,6516066016616616565|87,924,0,0,0,,122311522711,00CA2CI51I616606515|88,12,0,0,0,,132311,220AAAA0A2060661665|89,12,0,0,0,,122,2ACCB66566566666560|90,182,0,0,0,,111311533,A0651653665B66B68CA|91,08,0,0,0,,122333,0A0C02C066616666660|92,062,0,0,0,,111322512722,I0IA0B606B52661B565|96,027,0,0,0,,133511,2666686B8GA6G766CCA|97,42,0,0,0,,132311,A0C0160166566666665|98,62,0,0,0,,122322,0C17A66A66566566150|99,12,0,0,0,,122233322,2C2CA2CA06506516160|100,0271,0,0,0,,122331511623912D22E22,66667CCCOEMG68IIG65|102,01,0,0,0,,111,1666667B66B6B61BA15|103,860,0,0,0,,111532,F3666666666CCC667CA|104,538,0,0,0,,132,65666661666666ICHCA|106,68,0,0,0,,113,1CCC7B6666C7C666650|108,06,0,0,0,,111311,6666B66B652650602A0|109,8357,0,0,0,,322522633922B11D22E33,3F16O66JL6IL68CCCCA|110,806,0,0,0,,122333521732,1566166166567A3C3I0|111,186,0,0,0,,122311521612,IIIIFCCA66C666667CA|112,0,0,0,0,,122,6605015105156161665|113,108,0,0,0,,112311532633,CCCCBG8588586G88665|114,68,0,0,0,,133311,757C0670B6A16516000|115,879,0,0,0,,122233513622,HGCC7CC1CC66C666665|116,82,0,0,0,,121,51001666C6676666665|117,10,0,0,0,,133311,507617C076A1762B505|118,670,0,0,0,,122511622,0AII6866666CCCCCB65|119,85,0,0,0,,133222322,66666CC5CCA1C005000|120,0138,0,0,0,,322522732922B22D22E11F22,101501501604OKCCDIF|121,6078,0,0,0,,311533611933B11D11E11,7B8D6II78877HBB6EOK|122,0624,0,0,0,,333523723933A33B13D13E33F11,LAJB1B629I0BO000500|123,83,0,0,0,,133311,CB2B516A16C66260100|124,813,0,0,0,,133311533633711,0B085B85B65CB5C51A0|125,81,0,0,0,,122,01065066666666CCCCA|126,039,0,0,0,,133333511,0527A77B666666G6I0F|127,1398,0,0,0,,122332511721922B11D11,00275C76666666NIN0F|128,638,0,0,0,,112332532711,II667762B6066065000|129,2398,0,0,0,,133311511711923B11D11E33,070CAM7666666IG8N0F|130,1839,0,0,0,,133332511711922B11D22E22,50G03G68G66CCCL6O6K|131,1,0,0,0,,133,5050066056661666500|132,3089,0,0,0,,312512622922B11D22E12,88669668IIICCCMCO0K|133,90,0,0,0,,333,0001000051522A12B05|134,0713,0,0,0,,133311511933D11E23,8F66366I7987ELCB7B5|135,9180,0,0,0,,111311511633711911B11D22E23,O267060067C66CIIG6F|136,0689,0,0,0,,122311522633911B11D11E33,06I66I66866CCCMCO0K|137,0739,0,0,0,,132312523722922B12D12E33F22,002708G01B026A6L8OF|138,983,0,0,0,,133311512611,0538FI8GCCB7CB6B605|139,8914,0,0,0,,122311533611733911B22D12E12,3F2C32AFHCF666666O5|140,189,0,0,0,,133311533612,662C0660C7A2CA668IF|141,0127,0,0,0,,133333511913B33D31E33,5AH6DB6DB67GOGJL6OF|142,8195,0,0,0,,322533623711933B11D33E13F11,00050OB1C7BBC78I6I5|143,728,0,0,0,,122332532,3F3G0660665666B67CA|144,209,0,0,0,,121333511711,0202A66A66586686865|145,076,0,0,0,,122311511711,6666F6601500F0CCC6A|146,0834,0,0,0,,133322533712911B21D11E33F22,9L11266A050D6H2C000|148,834,0,0,0,,332533622711,C6C68G7AI7A36A37000|149,01,0,0,0,,111,CC6B67B66B66C66B6C5|150,06,0,0,0,,111,00051B7666666666665|151,813,0,0,0,,322533711,0000F2F0BF0B706A150|153,0,0,0,0,,122,0606516516515060000|154,068,0,0,0,,133333533733,0000536037515A716B0|155,1,0,0,0,,111,6666566516506010000|156,68,0,0,0,,133,666B57B06656C67C76A|157,038,0,0,0,,133311533633711,CDB8A6700502DAB6B65|158,798,0,0,0,,122313533713,00F0AGC01B066060150|159,0,0,0,0,,111,0605015165066065160|160,834,0,0,0,,333522733,G0G651650A00A000000|161,810,0,0,0,,111511,66G6G8G0665B65776C5|162,08,0,0,0,,122311,66665660660060050C0|164,8109,0,0,0,,133533633933A33D33E33,F3C7C96C6L5B77B6BC5|165,98,0,0,0,,111,00CCB666666666667CA|166,8452,0,0,0,,112313511912,76G68G61661O66751B0|167,39,0,0,0,,132311,65661662660B6ACCA0A|168,2138,0,0,0,,132311511622922B22D11E22,6C67G6CG67I67DOMF3F|169,91,0,0,0,,122,66665660665666CCB65|170,681,0,0,0,,122333533711,0307F17A16066065100|171,108,0,0,0,,733,00015060060350D0200|172,034,0,0,0,,133311533613,6718F67A6HA67CGCIHA|173,189,0,0,0,,122321522721,661116651B00H0I2D00|174,78,0,0,0,,322,C0C02B00A6001501500|175,07,0,0,0,,112233,00A0B666B6B666CCCCA|176,19,0,0,0,,111311,A060160165016A16665|177,07,0,0,0,,111,B5B51651660666667CA|182,3,0,0,0,,122,1505066005056155665|183,809,0,0,0,,111511,CC66B66C8876I76676A|184,84,0,0,0,,113,6776BC6676666CB7CB5|185,3,0,0,0,,111,0016166666666650500|186,8903,0,0,0,,111511911D21,8G667MEBCCB66666665|187,43,0,0,0,,122311,0000067066A6B766B65|188,801,0,0,0,,133511,66666CCHCC877D66665|189,890,0,0,0,,133311533633,CBDI6IHA8H0165666C5|190,80,0,0,0,,122311,200A0CA0BC016A16160|192,3021,0,0,0,,533733B33D22F11,I0NA47016A015205000|193,0786,0,0,0,,122511933,ME6666676G78IGB6C6A|194,931,0,0,0,,133311533633722,3F3F0100B70C6C7C665|196,873,0,0,0,,333512633733,C200A50A60A657I1800|197,89,0,0,0,,112233,CCCCBB76BBB76B66665|198,1580,0,0,0,,323521633721923B11D11E11,B54M0B70CHA8IG8I665|199,02,0,0,0,,122222311,16165662B60BCACC2C0|200,06,0,0,0,,133,2C2B5CB7BB6B66B6160|201,1839,0,0,0,,311521633911A22D11E11,16I68G77C66CCCMCO0K|202,0,0,0,0,,113,5656016516656556010|203,3,0,0,0,,111,0050160166506601505|204,5860,0,0,0,,133311511933D11E23,9OBN7BG6BN6C86C8785|205,78,0,0,0,,122,1C66B66C667B66B67B0|206,98,0,0,0,,111322,00C6666566616661500|207,6,0,0,0,,111,1515066066016516060|208,7,0,0,0,,122,0000501501606666665|210,897,0,0,0,,122322522721,0000AFC06A068065150|211,083,0,0,0,,111511,CCC61B7G66366A66G6A|214,790,0,0,0,,111511,60G68665666166C67CA|215,948,0,0,0,,122321522633711,00002DCBICC66666500|216,39,0,0,0,,133313,00601565666666166AA|217,209,0,0,0,,111,151606617H66666G665|219,439,0,0,0,,133,66G6666668A18H17A65|220,34,0,0,0,,122311,001656651662C6CCA20|222,205,0,0,0,,132312512622711,3I2D5CB0HB0I6566500|223,438,0,0,0,,122311522711,8F601C017C06CA66600|224,086,0,0,0,,133233533622,10666662DG6CGCCCCC0|225,038,0,0,0,,121311522711,00CCB66066516F6866F|226,75,0,0,0,,111,1717566766676666505|227,208,0,0,0,,133311523722,F0H00C5016506B07A15|228,2068,0,0,0,,311533632711923B11D33E22,K1O15065HCFIDBGCB65|229,8319,0,0,0,,111322521921B11D22E33,164953IFC69CB6C67B5|230,860,0,0,0,,132511611,CC7CB6CB67D68I68G8F|231,3180,0,0,0,,333533622713B33D33E33F33,001G48G90G10002CACA|233,0817,0,0,0,,133311511633721933A33B11D11E33F22,80963L7066A16C2CA2A|234,70,0,0,0,,132,15666666666666CCCCA|235,3609,0,0,0,,332522612712932A13B13D22E11F11,00000002EJCCHC66665|236,0716,0,0,0,,112333511733933B33D33F11,A07518GA6G76660990K|237,43,0,0,0,,122233333,2CC02001CCC66666665|239,082,0,0,0,,333533723,056IA6601700A00A0A0|240,8109,0,0,0,,122,CCB65668969G6666665|241,718,0,0,0,,122311511611722,606616806HA1HC3CA2A|242,403,0,0,0,,132333532733,0102A02000066566G6F|243,830,0,0,0,,133322533722,C6265I60I15200A0500|244,8359,0,0,0,,111311911,66B6C9LBBGB8IG88665|245,20,0,0,0,,133322,000077BC665B6600000|246,978,0,0,0,,133522623,B7G6B66D66CG6HGHCCA|247,81,0,0,0,,133311,01065660665CB0C6250|248,2,0,0,0,,111,0101506506666666660|249,89,0,0,0,,133,A0BCB6CAB761661660A|250,09,0,0,0,,122311,010151B51B06B060100|251,98,0,0,0,,121311,B0C006656C617617565|252,908,0,0,0,,131,6666BB66C66766668IF|253,2,0,0,0,,111,6656516506506616665|254,250,0,0,0,,133313533713,606A16A0G2A61658650|255,2679,0,0,0,,132322511622722922A22B13D32E22F11,666G58G00K00O02C2CA|256,81,0,0,0,,122333,20662CC0CC016566165|257,86,0,0,0,,111311,50B01665666666165AA|258,89,0,0,0,,133332,00C06715665767B5100|259,892,0,0,0,,133533,2B7B6668665I66G6525|260,38,0,0,0,,133222,6C1C52652CC666667CA|261,3,0,0,0,,111,6516065066066566665|262,08,0,0,0,,122233,666667CB7CA7CA7A1A0|263,9803,0,0,0,,333533633733933A33B33D33E33,4OCE1CC066C1663G3I0|264,16,0,0,0,,122311,CACA5015066C16A6515|265,38,0,0,0,,132333,0101506A1B015060000|267,671,0,0,0,,333533733,0103F0601B01A0B0100|268,1098,0,0,0,,122311511711922B11D11F11,006O2CA1665660IF000|269,83,0,0,0,,122,CCCCA00166666666560|270,286,0,0,0,,122232533611,CCCHCCC8CC866666665|271,0,0,0,0,,133,5060166566616611605|272,10,0,0,0,,112,7BCCBCC67C666666665|273,389,0,0,0,,122322522711,00001DGB71B6I600000|274,821,0,0,0,,122222522632,CCCCIHCBBCB66666665|276,9,0,0,0,,133,5065166566666666600|278,90,0,0,0,,132311,6666667566516500A0A|279,8,0,0,0,,133,5100000600050650605|280,79,0,0,0,,132332,706A066566616651510|281,106,0,0,0,,133511611,66667CB7CCCHI6C6560|282,2,0,0,0,,133,0110110155650056665|283,83,0,0,0,,122311,60601650665CCCACA05|284,95,0,0,0,,111,00666667C66C6667500|285,079,0,0,0,,122511611,15666666666CCCCHCIA|286,39,0,0,0,,333,00501000500600B0A15|287,42,0,0,0,,133311,6065066A66A167C6A2A|288,1390,0,0,0,,312522622722933A22B11D33E11,F4I3FK4MC1LEBLC67B5|289,06,0,0,0,,133311,50501665666166726C5|290,43,0,0,0,,132311,6666B6656652CAA0AC0|291,39,0,0,0,,121,66666CC67C666616165|292,8,0,0,0,,132,5050050066616616655|293,7,0,0,0,,131,6660666550566651665|294,509,0,0,0,,111311511711,65160650160165CC3IF|296,2,0,0,0,,113,6060150061506115515|297,098,0,0,0,,122332511,F00316666656C66B665|298,69,0,0,0,,111311,666666606601C016165|299,38,0,0,0,,113,666C6BC06B576A6B665|300,0213,0,0,0,,333533733933B33D33E33F13,KH82HA6A64041005110|301,81,0,0,0,,111,66776CC67C66C66B665|302,18,0,0,0,,111311,666665165066065070A|303,80,0,0,0,,111233,BAB6C67A66AB67B6C70|305,893,0,0,0,,122312533722,15160660105F01307CA|307,8349,0,0,0,,132311511612922B22D11E22,00C7C77DIII6666690K|308,07,0,0,0,,132,152A16616B56B66B665|309,196,0,0,0,,333513622711,005036C5665CICDIA00|310,70,0,0,0,,122,0CACA2B066566666665|311,7,0,0,0,,111,6065666566656506565|312,984,0,0,0,,132322511711,002C0CC068F66866665|313,831,0,0,0,,122311522622,012B5666II6666CCCCA|314,93,0,0,0,,111,CC6C667B66766666665|315,3298,0,0,0,,133311533922E12,68ONJLIH66HCCC66665|316,85,0,0,0,,111333,7566666516616602520|317,69,0,0,0,,111,7B7C67B66B66C66B665|318,0,0,0,0,,132,0605015516515060100|319,0736,0,0,0,,333532633911B33D32E33,OO8I6II5665B67CCA3A|320,8079,0,0,0,,311513622922B11D11E11,GLGL86CN67OC76CDHIF|321,70,0,0,0,,112311,005025167666B6CB665|324,1320,0,0,0,,732B22D33E22F22,8H6HE52K0000000K0K0|325,7,0,0,0,,111,6066566566616616505|326,30,0,0,0,,122223313,6565165107C1CC0A02A|327,2,0,0,0,,122,0606566566566566150|328,3750,0,0,0,,333533633733933B12D33E33F11,00362F5FC00MB66A1M0|329,198,0,0,0,,133333511623732,00I53GCB666B6CG2F00|330,160,0,0,0,,312521612721,00FAI70I8B86B60CAHA|331,0,0,0,0,,111,0606516566566065150|332,290,0,0,0,,122311511633722,2A250B7067F165668IF|334,5160,0,0,0,,122322512733922B11D12E22F33,K0O03I00CCC66666605|336,18,0,0,0,,111,2B165665666266C6700|338,189,0,0,0,,111311513,667D6C60665665665I0|339,89,0,0,0,,133222332,50B026CA67A65C10B00|340,81,0,0,0,,122233331,006A26A2B70C650B715|341,03,0,0,0,,111311,65660650660160667CA|342,867,0,0,0,,122522632,CCDBBDC67C66C666665|343,98,0,0,0,,112,666B6CC67767CB6B665|344,895,0,0,0,,111,CA6I166666616616665|345,048,0,0,0,,122311533,66160660665165DIC7A|346,68,0,0,0,,111311,A0B0066016606606565|347,93,0,0,0,,111,006666CB67B66C66665|348,98,0,0,0,,121,66666666BBBB677C6C5|349,08,0,0,0,,132322,610661616661716521A|351,86,0,0,0,,111,C0BA1665666666165AA|352,910,0,0,0,,733,000000007C66DI00000|354,83,0,0,0,,133323,CA15151100550100605|355,16,0,0,0,,133222,CACC1660665665CC2C0|356,18,0,0,0,,130,B7C7B516506606C7C6A|357,19,0,0,0,,111,65651661666CCCCCB05|358,98,0,0,0,,112222,7B7C6CC6CCBB67B6B65|359,60,0,0,0,,111,667CBB76BBB76B7C665|360,8602,0,0,0,,111321511622921A22D11E22,6666766DB6DNCJEJCCA|361,16,0,0,0,,333,0202526025005050000|362,98,0,0,0,,133,50602B06B66C66B677A|363,2,0,0,0,,132,6616166666660600000|364,983,0,0,0,,132333522622711,50G82B70C602B50B525|365,98,0,0,0,,122,66666CBACCC10215A65|366,83,0,0,0,,122222,C6C67C67C65CB6C67B5|367,27,0,0,0,,333,600650650500002C2CA|368,709,0,0,0,,311533611,I6G68B68CB8CC8HCHIF|369,3,0,0,0,,111,0101516516516565150|370,85,0,0,0,,122212,CCCCC7BA66516516060|371,98,0,0,0,,111332,162C500A5B766666665|372,094,0,0,0,,111511,G7BHCB7BB6B66666665|373,16,0,0,0,,113,6767B6C56670070B675|374,2,0,0,0,,111,0665115606151651665|375,386,0,0,0,,111333522622722,002C2CDFIIC66666500|376,071,0,0,0,,132322512711,006656686662CC30F00|377,89,0,0,0,,112,606B7B62B66C67C6CB5|378,0783,0,0,0,,133311511911,GNNN56606B56C66B665|379,018,0,0,0,,133322513633,3I050H837787CB66665|380,5,0,0,0,,111,1516066116166616165|381,170,0,0,0,,111333522711,203HA00166566666665|382,398,0,0,0,,122511,16165666666666DHC0A|383,8,0,0,0,,111,6566065066566566160|385,28,0,0,0,,122333,50A000A0C6AB7A66165|386,93,0,0,0,,122322,000017B661660600000|387,3906,0,0,0,,112322511933D11E33,OOCIH68GB7E66BB766A|388,806,0,0,0,,132511,CFCD2C6866666666665|389,3890,0,0,0,,122311521932B11D31E22,II0F166666666B7CEOK|390,25,0,0,0,,123313,0606016106056266B60|392,2106,0,0,0,,311511622911A22D32E22,CCEJCIICN8MB6766665|393,93,0,0,0,,112,66666CC6CC67CB66500|394,698,0,0,0,,113311511711,506037C56661I6B1665|395,021,0,0,0,,111,2A26I667G66B6666665|396,12,0,0,0,,112,CCCCBB7666666666665|397,934,0,0,0,,133311533,CB7C77B0665165G6GI5|399,06,0,0,0,,113321,505576656661661AA7A|400,68,0,0,0,,122322,000A01502C006016165|401,06,0,0,0,,122222,15666667777C6CCCAC0|402,38,0,0,0,,122322,676CB50150060066665|403,3891,0,0,0,,312533633711912A33B11C22D11E11,CCIIC66066AMEAOONIF|404,8179,0,0,0,,133313511622711911B11D11E13,0072B6216CC68IOG98F|405,70,0,0,0,,122313,665061562C15615A665|407,83,0,0,0,,113311,C0CA2602B50B66B5655|408,98,0,0,0,,111,0CC67B67B65B6666160|409,438,0,0,0,,111223533623,CCBGB86C6G7667B6CCA|410,8,0,0,0,,132,5060160005001601505|411,3,0,0,0,,111,5066066066516516000|412,38,0,0,0,,111311,666656600A00002A0C0|413,384,0,0,0,,122233311523622711,17677CCA666CII22000|414,01,0,0,0,,333,011610100005057A000|415,328,0,0,0,,113511,66C7CBC66B67766686F|416,607,0,0,0,,133311522633711,001606606B5GC8HCGI5|417,90,0,0,0,,121,2A7C62A666666666665|418,839,0,0,0,,112511622,162CACC56666666CDIF|419,619,0,0,0,,333733,CC5F5F3050500050500|420,0738,0,0,0,,133333512711933B33D21E33,00052B7EBLEG68G6GC5|421,0325,0,0,0,,322522722922B22D22E12F22,00OKMCAA100661IFF00|422,8130,0,0,0,,112332511911,B76B866G6666C6JJGO5|423,348,0,0,0,,112322511633,IICIH68GB7D66BB766A|424,098,0,0,0,,133511623,CC6667B87C8GC8666C5|425,98,0,0,0,,111,66665650666666CC7C5|426,87,0,0,0,,122322,5060165016006C0702A|427,891,0,0,0,,122311533622713,10301115316CC6CB7C5|428,20,0,0,0,,111,66666CC5CCA16566665|429,8,0,0,0,,111,0500050166666666665|431,98,0,0,0,,123313,6600500B51A65600B65|432,30,0,0,0,,132,0065165167C66C66B6A|433,0438,0,0,0,,311511611711922B11D11E11F33,6566NIM0CK0CC0IF160|434,60,0,0,0,,133,51002CBCCCC66666665|435,087,0,0,0,,111311511622,6586BI6B66C18H2CA7A","h5":"0,689,0,0,0,,111521,6668G66666666666687IBGCCB7CBCCA|2,689,0,0,0,,111511,I3G66666616651666186G7BGCCCCCHA|4,059,0,0,0,,111511,A0C51CB6C66661666186G66666666G5|5,859,0,0,0,,111511,617B7CB6CC66C2667066608856656B5|6,859,0,0,0,,121521,615A2066516651666186G66B6666665|7,065,0,0,0,,111,00266C66766661666166666666I66G5|8,0871,0,0,0,,111311533922D32E11,G6I66I668G66867H667CC6CHB7OBEOA|9,068,0,0,0,,122311522711,001A0150567C616660G665II61AB1CA|10,068,0,0,0,,133322522733,C01A016661666066606I657F65AB0C0|11,895,0,0,0,,111511,12CB7CC662C650C6506661886666665|12,98,0,0,0,,113,50766B6666666666666667C7CCCC270|15,209,0,0,0,,122521633,G1IG8GG6G6666666667CB7CCCCCCCCA|16,8790,0,0,0,,121522632933A22D11E32,HCIMDOHEJCCCCB6672666B667667B60|17,8927,0,0,0,,123311522622711933B21D32E23F11,I03I03I0015004L67EL66E667MBC6CA|18,89,0,0,0,,111,B6C66A665266A26672666C667B67B6A|19,706,0,0,0,,133311522733,G00B00B00250026660B6656661660I0|20,7201,0,0,0,,133311533711932B13D11F11,K0EF2DF2C66CC1667166616651653F0|21,89,0,0,0,,133333,5015025001A01166676666666666665|22,06,0,0,0,,132332,1606B06651665666666665665165220|23,1,0,0,0,,122,6516516506650166066666666666050|24,806,0,0,0,,122511622,CCCDHCCCCCB7C1B6B16666666666665|25,78,0,0,0,,111322,065667666C665066001650B6500C00A|26,230,0,0,0,,121311522,6666666B66HI66HIG68CG67C60CC000|27,5038,0,0,0,,123333522711922B21D22E33F22,L04L016506C006CA017C018C06I66I5|28,5,0,0,0,,132,6010511656665166606665050050050|29,38,0,0,0,,133311,005016651665166607CB67CB6CB6CB5|30,20,0,0,0,,122333,0006606661666B66616666666C0C000|31,38,0,0,0,,133,CA5016651665166607CB67CB6CB6CB5|33,38,0,0,0,,133322,666667C6601B6002605160665665500|34,304,0,0,0,,122,66B66D666I6B7IGB6DG76D66666666A|35,1,0,0,0,,111,6160061111665666656661666666110|37,1,0,0,0,,111,0011561611665066501650665165160|38,69,0,0,0,,123233,001CC67C66766BBBBCCCCB6B66C6725|39,70,0,0,0,,111,062667666C666C6667B667B66B66C65|40,91,0,0,0,,133222,050661C7B2B7A6B6B7C6CC7776C6C7A|41,834,0,0,0,,122333532633,1C2BC0B7D1G7D167D667DG67I07D1CF|42,908,0,0,0,,133311522622,0IF3I0DI57BC56B761C7BBB76C7B005|43,79,0,0,0,,133233,172B7A66C167C166CB66CB67707C1C5|44,06,0,0,0,,133333,00100200020001CC6077B06661A75A5|45,89,0,0,0,,122332,7017007001666066656665B6B25220A|46,0879,0,0,0,,133311513911D11,B6DG8H55GCB8GOO5G7C6C6666666665|47,98,0,0,0,,111,766CB67B66666766676665666160650|48,0,0,0,0,,122,0611666666665166655660011015050|49,068,0,0,0,,133333522733,A01001501G6663666066656FB1A20AA|50,706,0,0,0,,111311511,00516566616662D667C667C66CCCAFF|51,087,0,0,0,,132311511633,60H50HB63C6831B6FI666FC6G266C65|52,205,0,0,0,,133322511,A0A12A16666686668G666G6686660B5|53,2,0,0,0,,122,6016016001650166056665666165110|54,2,0,0,0,,133,0010010006000166666666666666665|55,27,0,0,0,,111322,15065016016600665066616666667B5|56,21,0,0,0,,121311,0001001500650066006651665B6B665|57,06,0,0,0,,133313,51656556616660666516651AB1C21AA|58,2,0,0,0,,112,1606611615666616661651660665160|59,276,0,0,0,,122333522632711,6666668B66HI612D100C002A00C02A0|61,12,0,0,0,,111311,66166066016601660016002000A02CA|62,52,0,0,0,,122311,66666666566651665066501500A0CCA|63,072,0,0,0,,133322513633,6667B6CC66CC61CC606C601600F0IIF|65,802,0,0,0,,132333532,1616667B66CB607B506661665105IIF|67,2,0,0,0,,111,6666666661665666616665665010000|68,1,0,0,0,,121,1606601601665166616666666666050|69,180,0,0,0,,133311522633,B6C67B66C67BC67B6666653I03I03I0|71,027,0,0,0,,322521632722,0A2ACA2C0202000C003I01665665660|72,06,0,0,0,,111,CCC66B666B667B666C666B666B67CCA|73,0,0,0,0,,111,6556516666665066516655665615050|74,0,0,0,0,,122,0000050010006000650065066666665|76,3,0,0,0,,112,1611560516661011011656051561160|77,0412,0,0,0,,122312511713911B11D11E33,03F3G5I66366O369MD69CB6MC6MA9C0|78,839,0,0,0,,111322511,IG066066516653CCD17CB667B66B665|79,06,0,0,0,,122222,2C0CC2C7AC67AC66C2667166766766A|81,4,0,0,0,,132,6666666666666055500000050000050|82,680,0,0,0,,133322533623732,05FB6CB6D267F168H06DB17H6DH5F50|83,968,0,0,0,,121322513633711,3I3IIF3H00CC00CCA07661765766665|84,32,0,0,0,,113232,6CCCCB6CC7CC77CC666C666B66C6665|85,0,0,0,0,,111,6506606650666066651665666166165|87,924,0,0,0,,133313511711,0A2AA2CA620I606IG568G5666066015|88,12,0,0,0,,122332,20AC0AAA220A0002016066616666615|89,12,0,0,0,,133,0A2CCCC7C6665166616661666665160|90,1892,0,0,0,,113321511721933B21D33F22,B01601850B660L665266G26G6B66MCA|91,08,0,0,0,,133333,0C02C00CA12C5166651661666666650|92,026,0,0,0,,112312522721,C02C00BG0168016G5066G06G6166185|96,027,0,0,0,,111511,0B76666666I676IG718I7166C66CCCA|97,423,0,0,0,,111311522711,A02A01600660066661668G666666665|98,62,0,0,0,,121311,02A62A66C166C166516661665665600|99,12,0,0,0,,122311,0CA2CA2CC0165006600660165165660|100,0627,0,0,0,,322511611911A12D21E22,666666666IIIIHCCCJ666OOOOCCCCCA|102,01,0,0,0,,122,065666666667C666C66B656B6067015|103,860,0,0,0,,112512,FFG0066666666666677CBCCCC666CCA|104,538,0,0,0,,121521,1616616656665666666668IIICCCCCA|106,681,0,0,0,,133512633,3HCDCCCB6C666666CB7CB7B66666650|107,70,0,0,0,,111,6666667B66CB6650666666666667CCA|108,068,0,0,0,,122311521711,66666G667666C6650B6501600H00CA0|109,8357,0,0,0,,111322511633921A33D21E33,0F066O668L668O668JL68HCCCCCCCCA|110,860,0,0,0,,121311521,1616616651665666616660IIF2CACC0|111,186,0,0,0,,312522611,IIIIIIIII2CCC1667B6661666CCCCCA|112,06,0,0,0,,112313,6651501605151516060606666B07665|113,108,0,0,0,,332522633,2C2CCCCCC6G861I8G086G1I8G86G885|114,6801,0,0,0,,121322532633732922A33B22D13E32F11,IJ3CM0B6A266A06650B670B6A0CA0A0|115,879,0,0,0,,123513622,II7CC7CCA7CC57CC667C66666666665|116,82,0,0,0,,111311,55500050066662C661C666B66666665|117,10,0,0,0,,133322,601751B7A27B5076A077C07C6076015|118,670,0,0,0,,122511633,023II6IG6668666667CCCCCCCCCC665|119,85,0,0,0,,133221311,666666CCB7CCB1CCB06C50050000050|120,0618,0,0,0,,322522722922B12D22E22F11,400100150065006600OOK2CCCIII665|121,6078,0,0,0,,311511632933B11D11E32,7C6HD6IIG6II6C887BCHC6866CCCOOK|122,0645,0,0,0,,333523633713933B23C33D13E32F11,IM3JB19B07G60CN602NI50N15001000|123,83,0,0,0,,123311,CC5CB50660167016C6662B602B00600|124,819,0,0,0,,123332522633711,025265186068H26672CB52C60HC0HA0|125,813,0,0,0,,111311511,0050650I80166666666666666CCCCCA|126,0398,0,0,0,,132311511632922B11D11E32,000C7AC7C177C666666G68G6IN6JF0F|127,1398,0,0,0,,133311512711933B11D13F11,00016527B0C7C666666668G6IN0JF0F|128,6308,0,0,0,,122311532711932B11D12E22F11,OOKF02766C660CB6016603II0650000|129,2938,0,0,0,,111333511913B11D13,06538F3IG66666666666CC66EL6EA0A|130,1839,0,0,0,,133333511933B12D21E22,503HADG0AIG66GG667CCCB666L69L6K|131,179,0,0,0,,133333533713,I015005CA1666056616066666666000|132,3809,0,0,0,,321523613933A23B21D11E11,CCB7696666766CCCCDIIIJNIOEIMK0K|133,9107,0,0,0,,722B33D33F32,00004004000201A2B3B27F0II105505|134,0173,0,0,0,,123311511633933B11D11E23,7C1B72B6CB667BI9LBIGO6IJLIG6I65|135,9180,0,0,0,,132333511632733912B11D11E32,OKB6206000622167CE66CB67CIII66F|136,0683,0,0,0,,121311511623933B11D11E11,065169I66OG66OI667CCCCCCCGC8505|137,0739,0,0,0,,322522711932A33B11D22E33F11,0A02A0B6A08G002C00C6C26L78OGGLF|138,983,0,0,0,,133322532613,050665I8F3I8F6CCB6CCC67C6BC7505|139,8914,0,0,0,,123321533633733922B11D32E32F11,0F42A02C032AF3HCI1G7866666669O5|140,189,0,0,0,,122512633,665CC02C066661CCB0CCC1666666HHF|141,0217,0,0,0,,123311522633923D22E23,0I2882D68D668C666HBOC79LBBO79LA|142,8195,0,0,0,,133322522623711923B22D22E23F11,0504A04701L756C7B76C6C8I78IG8I5|143,728,0,0,0,,111332521,3I0II08651665166616666666CB6CCA|144,209,0,0,0,,111322522711,00A02A01C1665166616666G66866I65|145,076,0,0,0,,121311511622711,6666636681660015000F02CCACCCB7A|146,8043,0,0,0,,322533630713933A33B33D33E33F32,AFDK4F0K0J2AN04E0176B8B6D1I5505|148,834,0,0,0,,133311523632721,C67B67B66IG7C3G6C0I6C03700H0050|149,01,0,0,0,,111,CCB7B67C667B667C666C667C66C67C5|150,061,0,0,0,,111311511,050150B6A766B166616666G6G666665|151,813,0,0,0,,311522711,00000F20F0CF02BF0266A2650650600|153,0,0,0,0,,111,0651650660166016601601600500000|154,068,0,0,0,,133333533722,005005005036A027B0G5B07A67C5560|155,1,0,0,0,,111,6666656661665066601650100100000|156,68,0,0,0,,133,6666657C507B0066516C667C6BC6BBA|157,038,0,0,0,,133333533633711,CCHCCA68F0B70005002CA0B8F668665|158,798,0,0,0,,122312533733,00000AA7A0GC011B516651630652600|159,0,0,0,0,,111,0150500600650666016101660660650|160,834,0,0,0,,323533722,G53660666026802A000C00A20AAA000|161,810,0,0,0,,112511,66866GG6G16651666066626677CB775|162,098,0,0,0,,111311522711,66666666616650665016501600C03H0|164,1809,0,0,0,,122222523622932A22D23E33,F0G6667C67EC61CMB1CBC6CCB6B6B6A|165,98,0,0,0,,111,002CCCC7C6666666666666666666CCA|166,845,0,0,0,,121,7B6768G6686616660666666667B0660|167,39,0,0,0,,122311,67166166A666AB66A266A267C2AC00A|168,2138,0,0,0,,311511633933B22D11E11,6716C167D66CI667DG67DJOMDEON0IF|169,91,0,0,0,,111,6666656651665166616666CCBCCC665|170,681,0,0,0,,133333533722,00F0CF06D016A066506601650650500|171,180,0,0,0,,333532733,0000150160060016002603C50H00F00|172,304,0,0,0,,332532633,IG0CDFCB60CB60CG62CI68C6IIG63G0|173,189,0,0,0,,123323523723,615660110666601B003HA0I2AI0C000|174,87,0,0,0,,332,60160160067A017C0002A002C00C000|175,07,0,0,0,,132,A0C00C666766B766766666666CCCCCA|176,19,0,0,0,,123321,A0150160066A06670016A066A166665|177,07,0,0,0,,111,B526A16606650666516666666CCCCCA|182,3,0,0,0,,133,0501506650150005010606051561665|183,8091,0,0,0,,122511633932D21E23,CCC66B6G7BOG7BI86B686B6I7667B7A|184,84,0,0,0,,122,B6B67BC667C66BB66666C667CC66C65|185,39,0,0,0,,111311,0006606656B76666666665665501000|186,8930,0,0,0,,112511933D12E22,4O1666CCBCHDC7HCH666666666C6665|187,4309,0,0,0,,111311511721921B32D11F22,030000000167F16691666M7B766766A|188,801,0,0,0,,133511,6666667BD7CC8BCCCGCCBG665666665|189,809,0,0,0,,122332511611,II8CC6CCGICC50HD5066516666668I5|190,08,0,0,0,,123221333,1501500501660076507C50CC02CACC0|192,032,0,0,0,,333522733,I03G01650C600CB510C510252010000|193,0786,0,0,0,,133533933D33E22,LBL667667B667B6G6C8CGC8I7B67C7A|194,9314,0,0,0,,311533632711933B11D33E32F11,3I0IF03F001000B7A2B6CECCB6O6665|196,873,0,0,0,,333522733,C0A00A002000C16021656B616I02F00|197,89,0,0,0,,111,CCCCCBBBB766B6BBB6B676BBB6666B5|198,5180,0,0,0,,322532622711922B11D11E22F22,160OL09L017B016G526I62IIHDIHCCA|199,02,0,0,0,,111232311,065165666B66526652B7A27CCCCACA0|200,06,0,0,0,,133,0CA2B52662BB6CBB67C667665665660|201,8193,0,0,0,,311533611932A23B11D33E22,0CA7CEOC7OMCC66CCB6668G6I86GF0F|202,0,0,0,0,,122,5110600650166066660661065515010|203,3,0,0,0,,133,0010016006600166600665016006015|204,5680,0,0,0,,133311533923E23,6OL9M8GCLI6E636C66G7B8G76G7BI75|205,78,0,0,0,,111,17B67B6776667B666C7667B66C66C60|206,98,0,0,0,,133322,001A02B66B6661666A6665666555000|207,67,0,0,0,,111311,150B5C66016602CCA06650660160150|208,7,0,0,0,,121,0000050060056001650665666666665|210,879,0,0,0,,322521711,00000F03F2AI026F016H016706706A0|211,083,0,0,0,,111533,CCCCC2B6A7B6IB66AG665166A66866A|213,0768,0,0,0,,111311511711911B11D11,05069169666661666166666660I0CCA|214,790,0,0,0,,111511,601668G661666166656667B66CC6CCA|215,948,0,0,0,,122333521622721,000002A00IICC8ICCB6666666666000|216,39,0,0,0,,133311,00150150566661666066656661AB1CA|217,209,0,0,0,,111,0506616G6666667H66C6C66G66666G5|219,493,0,0,0,,112,6676666666686667D068C518D166165|220,34,0,0,0,,111321,000165166066606665CB67CCB2CA000|222,205,0,0,0,,333522621722,0I52I5CD5HCB03CB53IB63G65516000|223,438,0,0,0,,122311522711,GF15017006CA06CC016CC16666665F0|224,086,0,0,0,,133332532633,15166666568G5CDG67CI77CCACCC2A0|225,0834,0,0,0,,133311522711922B11D22,0K2DCDINI1665166A066B066A66B66A|226,758,0,0,0,,111,06A6756661666B6667G666G66666005|227,208,0,0,0,,122311522711,F03500C000C6001660067516C01C015|228,0286,0,0,0,,111311511711922B11D11E32,F0DF2DF2C066C06692L96E666L66CCA|229,8319,0,0,0,,111321511711911B21D11E33,1651654JI03JJ2B66MCB69C66CB6C65|230,860,0,0,0,,122311511621,CCBCCB6CC66CC667DG68IG68I68I68F|231,3158,0,0,0,,323533723933B33D33E32F33,0000601L6K9L601L5900002HA1IC2HA|233,0817,0,0,0,,133333511622713933A33B11D11E33F22,8A1J53O6AJ66A166C066CK6CC0CC0CA|234,70,0,0,0,,122,1606616666666666666666666CCCCCA|235,3690,0,0,0,,112322522622712922B22D21E22F11,0000000000000CINHCECCB976666665|236,0617,0,0,0,,133322533722922B22D22F12,K51K018F018G916G6L666KA76A0BA5A|237,439,0,0,0,,111233521633,2CCCA2000HCCCHCCCD6666666666665|239,082,0,0,0,,333532733,012CHB6I726600160007000A00A00A0|240,8109,0,0,0,,122521921,CCCB6C6691669I96636666666666665|241,718,0,0,0,,122311511622722,65165166F668A16IC06ICA8CC0CC0CA|242,403,0,0,0,,132311511721,00002A02C000000001665166566866F|243,830,0,0,0,,322522733,265C65CB53I652I150D010000A00005|244,8539,0,0,0,,123311523912E32,668G8I9988L9G6GBG6B676CCB7CB665|245,20,0,0,0,,122311,0000017C7B7B7C66626666550000000|246,978,0,0,0,,122522622,D8D66B667G66HG66HD667D68CDHCCCA|247,81,0,0,0,,133321,005065166166516651C652C60CB0C50|248,2,0,0,0,,111,0150150160066016666666666665660|249,89,0,0,0,,133233311,C02A02BCB17C70B7C5BB656661560AA|250,092,0,0,0,,122322532722,00506506601C506B506B01650G50F00|251,98,0,0,0,,133333,C02B00600166606C6567B56C6166060|252,980,0,0,0,,121,866666G688G668I666I666666CCCCCA|253,2,0,0,0,,111,6665651660166006600660166066665|254,250,0,0,0,,123322532732,6016A16A016A0362A1616B06G5816F0|255,2697,0,0,0,,322533622723922B22D11E22F11,6666659O513O500F000I000I02CCCCA|256,81,0,0,0,,111311,0006516652CC02CCA06651665665665|257,80,0,0,0,,133311,502A02606666616665666666615620A|258,89,0,0,0,,123322,0020067016666166616660B6CB00500|259,892,0,0,0,,122522,2C6CB66666666I6663666BG66B66025|260,839,0,0,0,,133321511633,C75B6A18I016601668IIIHCCCCCC665|261,3,0,0,0,,111,6106606600660066506661666666665|262,08,0,0,0,,122233,6666666CB6CCB6CCC17CC17C06C0600|263,8903,0,0,0,,333533622722933A22B33D22E22,4O19O166KC6652CB65CCCAIHCII0II0|264,16,0,0,0,,122333,CC2CA2C06006600667A167A66C16065|265,38,0,0,0,,122322,005015016026A01B001701600600000|267,6710,0,0,0,,322722B22D32F33,00K03K01I016001B002B01B00600500|268,1097,0,0,0,,133311522711933B11D22E33F11,0O1752CC0CCB0666616651660II02F0|269,83,0,0,0,,122311,CCCA2A0A00000666666666666165160|270,8206,0,0,0,,121211522633911A21D11E33,6668G66G66667L66CMC6CCCCCCCCCCA|271,06,0,0,0,,133333,501501B00666616660666566610BB0A|272,10,0,0,0,,111221,7B7CCCCCC7CCB6CCB66C66666666665|273,398,0,0,0,,133323533721,000002A0C6HBGBG18B6C67506000000|274,8210,0,0,0,,122512611933D32E11,7C7ECIHDIDHCM7JCC677B6666666665|276,9,0,0,0,,133,5016016661666166656666666610500|277,10,0,0,0,,122,2ACCCB6B66666B666B6666666666160|278,90,0,0,0,,111311,6666666B61675166B0666066A00200A|279,8,0,0,0,,132,5050050000001500005016506506515|280,79,0,0,0,,132322,7017016A21665166616665016505010|281,106,0,0,0,,123511622,616666666CCCCCCCCDCI68866BB6160|282,2,0,0,0,,123,0056151005100605615561000566560|283,83,0,0,0,,132311,601501600665026652B662CCCA0C515|284,95,0,0,0,,113,00166666666667C667CB6667B666000|285,079,0,0,0,,122511611,161666666666666667CCCCCCCCICDIA|287,42,0,0,0,,111311,601651662166A066701672B672CC0CA|288,3190,0,0,0,,321533633733933A22B33D22E22F32,F0NF3FK3N4K4K162M167OBLCM67C6CA|289,06,0,0,0,,122311,50100160067661666066657267C17C5|290,43,0,0,0,,122311,66666B66B1665066500C00C2AAC2220|291,398,0,0,0,,111511,6G6866CCB6CC66CCB66665665165665|292,8,0,0,0,,133,5010015001500166656665666151555|293,7,0,0,0,,111,6665066061666150616661516506665|294,509,0,0,0,,133311533622711,6506506600660066001650CCACCDIIF|295,520,0,0,0,,122,B6B666666B8G768I6C6I6B667666B6A|296,2,0,0,0,,122,6016006006605060601660161161065|297,089,0,0,0,,111313511,A20A20A15666666G616I666G66G6665|298,69,0,0,0,,113,6666666666665166502C50660165665|299,389,0,0,0,,133533,3816B6BCB1B751BBB076B1BBB76B6B5|300,0213,0,0,0,,333533722933B33D33E33F33,K1C58II2CCA15154K0O050510110650|301,81,0,0,0,,121,666666CCB7CCB6CCB67CB67C6666665|302,18,0,0,0,,122321,6666666166006650665016506A02A0A|303,80,0,0,0,,111233,CC267C66CB66A26652667266CB6CB70|305,893,0,0,0,,121322533733,06016016006650B0130005F013F1CCA|307,8349,0,0,0,,123322533711912B22D11E22,00166777CC77CIIIIG6669L6O90LK0K|308,07,0,0,0,,111,1602A0660666567B6166666B66C6665|309,1963,0,0,0,,122322513711922B33D33E33F13,00400460116C606662B67BDIBAI2000|310,70,0,0,0,,121,02C0CCCCC02B5066616666666666665|311,7,0,0,0,,133,6066066561666166566661066066165|312,984,0,0,0,,122311522,000CC0CCA27IA168I1668G668666665|313,381,0,0,0,,311511622,00A2CA677IIIICIIC2CCCB666666665|314,930,0,0,0,,111521,CCB7CB6CC6G7C6666B86666G8666665|315,3928,0,0,0,,133321511933E23,66EOMEO7C9L7CG667DIIIG666666665|316,85,0,0,0,,111311,7A1C666666666066651665A7600C000|317,69,0,0,0,,111,7C6CC67C667B666B666C666B6666665|318,06,0,0,0,,122323,0651500500166016601601600700C00|319,0736,0,0,0,,122322513622911B33D22E32,9O6NJ6IIG6II6166626662B6CCCC03A|320,8079,0,0,0,,332522632922B11D11E22,GO86L86C6I6CO367ENB7B7CCGCDIDIF|321,708,0,0,0,,113311511721,001501501C5166I1668B66CB67B6665|323,89,0,0,0,,122,0001651660666666666666666666CCA|324,2031,0,0,0,,322633733B33D22E22F21,L6JL8HL6HC00C0000000002H00C00A0|325,7,0,0,0,,122,6016516661666066656665666156150|326,30,0,0,0,,111223311,6516516506552107CA67CA0C200A0CA|327,2,0,0,0,,111,0151651661666166616661665660650|328,3754,0,0,0,,332533722923B22D23E23F33,000F600602F0I2H5F4HB69B50LC0O50|329,198,0,0,0,,133311533633711,000G00G50IGCC66666B678B6CA0C000|330,160,0,0,0,,322523632711,00320I2A3GH08GHB6G8B657B70020HA|331,06,0,0,0,,111311,0651B5066066B16B616651650BB0650|332,2809,0,0,0,,122311522711911B11D11F11,0K0CA0M6A2B9K066K06661666666IIF|334,1356,0,0,0,,322522633721932A33B11D33E32F11,C04K04O004O0016665666DIIICCCB1A|336,18,0,0,0,,111311,2B57656661666066651665C66C16A00|337,581,0,0,0,,111511,0016666666666B666666656C612C1FF|338,189,0,0,0,,122311533,668CD6CB66C651666166616661I03F0|339,89,0,0,0,,122322,601502650B6CC167C167CB60C102600|340,813,0,0,0,,133313533633713,3037026A016A0C6700C672A67016A15|341,03,0,0,0,,113311,6616606601660066001601665776CCA|342,8627,0,0,0,,122511611932A11D13E21,7C6CD6ECB2OCA5CCA67IB5665666665|343,98,0,0,0,,121,6666667C66B766C7B676B67C6666665|344,895,0,0,0,,111,CC18I16C26666666676665666166665|345,048,0,0,0,,111311533711,6656606651665066506660885CICC7A|346,687,0,0,0,,133333511711,A02002B00066501665066F168066065|347,938,0,0,0,,111511,00350166666CC667C6677B66666G665|349,08,0,0,0,,132312,6556660676165166606716651765A6A|351,860,0,0,0,,133333522711,C037037A6666616665666666615630A|352,9108,0,0,0,,323722B23D22F22,000000000002317CB6LBGL7DB000000|354,83,0,0,0,,133333,CC06506601015100110016001001515|355,61,0,0,0,,122,662CC166566652CCA16661665CCA660|356,18,0,0,0,,133322,B6C66BA0B6006600165016A0BB67B6A|357,19,0,0,0,,111,651651660666566667CCCCCCC70B505|358,98,0,0,0,,122221,771CC6C7B7CCB6BBC7B67C667B67665|359,60,0,0,0,,133213,666CC6CCB7B7B7BBC6C6C6CCB6CB665|360,8062,0,0,0,,122312511622933B11E21,666666666G668CG6HOCICNMCNIOII8F|361,1960,0,0,0,,733B33F33,00F0J50I503600450007A15002CA000|362,98,0,0,0,,133,5015016017B0666666B667B66C66B7A|363,2,0,0,0,,112,6656611616666666666066051010010|364,983,0,0,0,,122232311533622711,5036F2G60CG702C6A02B602B70C6025|365,98,0,0,0,,133333,6666666667CCC2CCC5000A60206B060|366,83,0,0,0,,133222,C67C67C66CC66CC662CB62C66CB6C60|367,27,0,0,0,,122323,60166506601650050005000A02CACCA|368,709,0,0,0,,311513611,I68G68G66HB66ICB6HCC6HCC8HCIHIF|369,301,0,0,0,,121311511711,00501506601670668066516606706F0|370,853,0,0,0,,133222321533622,CCCCCCCCDB7BH166G06660665165150|371,98,0,0,0,,111,1656652CC002C25B726666666666665|372,094,0,0,0,,123511621,G6H8HCC7CCB7C8G6I676B67C6666665|373,16,0,0,0,,123333,67167B67B66C61667A002A00C0766C5|374,2,0,0,0,,112,0666016615051606160156016601665|375,368,0,0,0,,111311532622721,0003F3CIHCIIC2CCDG6666666666000|376,017,0,0,0,,122311522711,0016656661666C66653IIF202CCC000|377,89,0,0,0,,121,6516B1765BB652B660B66CB67C67C65|378,0713,0,0,0,,122311532932D11,8498LFL6F166516B617C667C6666665|379,0187,0,0,0,,311533623733922B11D33E12,3IF1500503CCFGCMBG7CL67C6666IIF|380,5,0,0,0,,112,1606606655661566566665665165665|381,170,0,0,0,,111321533722,300DCA3000000666616666666666665|382,398,0,0,0,,121533,1656656661G666666B666666BHICA0A|383,89,0,0,0,,112311,662BC06601665166511661155665660|384,840,0,0,0,,122,I686666666666666666666666AAA220|385,28,0,0,0,,132333,502002A0012602C650C7C16C5665665|386,938,0,0,0,,122311522711,000002A0C6HB8661666067A0C000000|387,3906,0,0,0,,132321533622923D23E22,OOMEIHBIIC68I666CLB6CB67BB666BA|388,806,0,0,0,,122511,CA2CD2CB6C666G66666666666666665|389,3809,0,0,0,,112322512722912B22D12E33,OOK0002C066666766666B676BCCCIIF|390,2035,0,0,0,,133333533733933B33D23F23,065060068516050631062C164G64160|392,2160,0,0,0,,311511622922A23D22E22,CCCIICJOHDOOHCL6MCG68B666666665|393,93,0,0,0,,133,151667CCB7CC67CCB6CCB6666666000|394,689,0,0,0,,113313511711,501001600C8G626660666F616661665|395,021,0,0,0,,122511,0A0CDHB68D666D666C6667666666665|396,12,0,0,0,,111,CCCCCCCCC6666666666666666666665|397,9340,0,0,0,,123311533621932D33E11,7C6CC7CC72CCA1666096L06658IG165|398,765,0,0,0,,122,06866866666666666B667666C66C100|399,067,0,0,0,,123332511711,501503566G66636665G6651A61C21AA|400,68,0,0,0,,133332,0A02A0050025002C001650660165110|401,06,0,0,0,,132233,050661666766BB666CBC7CC7C2CA0A0|402,38,0,0,0,,122311,66B7CB7CC65A0650016001601666665|403,1389,0,0,0,,311532612711922A33B11C33D11E11,IIJOOICCDHCCF3CCD16G61G8G665OOK|404,8179,0,0,0,,132312511632711932B32D11E32,F02A2B6AC660016CCB68IG6GGO86OGF|405,70,0,0,0,,133322,6660060A1715151B0606260A1501665|407,83,0,0,0,,122311,CA2C02B50C600C6502B617656666650|408,98,0,0,0,,111,02CCB7C66CB662B6626661665665660|409,4380,0,0,0,,123532632933A32D33E32,CC767C6G7B867B9L7C866C667B6CCC5|410,8,0,0,0,,132,5015016000600016000150016006005|411,30,0,0,0,,111322,A006626651665166606660665000000|412,380,0,0,0,,111311522711,666666665166000F000F002A00C02C0|413,834,0,0,0,,133311522,2B5CBB66666662CCCB8IIG616105110|414,01,0,0,0,,133323,01566151510101005050517B00A02A0|415,328,0,0,0,,111521,6G6B77C7C76CB66C667776667666I8F|416,607,0,0,0,,132332522633711,0A03F0665066006B50GC837C8HCD8I5|417,90,0,0,0,,111,0A2CCB2C15CC1616166666666666665|418,8396,0,0,0,,112321511622911D11E33,0652CACCC166616668O66667C6CCIIF|419,169,0,0,0,,333522633722,6673FB666300F0A0A0A020A0AA02A0A|420,0783,0,0,0,,123322532733932B32D13E33,0A02A0160C8GCI6G8JG68O669L697B5|421,0235,0,0,0,,323522722923B23D22F22,004OKK0008IFG500066615000CC2000|422,8013,0,0,0,,112311521912,G6G8G666BO66O666B66I668IB7OB7CA|423,3840,0,0,0,,312511622932B23D21E22,CCDHCDGCCIL7C666IBJ6IG6NJG666GF|424,098,0,0,0,,122511611,CCBCC66B6GCC8I7C8I6C6I668666BBA|426,87,0,0,0,,121311,50150165016500665016C017C06A02A|427,8913,0,0,0,,333633723933A22B33D33E33F22,100303300511633166A7OMCBOCC6CBA|428,20,0,0,0,,111,6666666667CCB0CCA06660665666665|429,89,0,0,0,,122311,0200A00021660666666666666666665|430,98,0,0,0,,133,01AC617176560166556666666666665|431,98,0,0,0,,121322,6650066670005666710076665000665|432,30,0,0,0,,121,0016516606650666CB66CB66C66C66A|433,4038,0,0,0,,323513622711922A33B32D11E33F33,CC2CCNIIL66O016K016601L50II0CC0|434,60,0,0,0,,133233311,505000505CCCCCCCCB666676B76C66A|435,0876,0,0,0,,111522633911D11E33,661661I676I6C666CA66HACCC4CC4CA","h6":"0,689,0,0,0,,111511,6666IG666666666686G66666687DHBG7DC67CCB7CC7CCA|2,689,0,0,0,,111532,I0I656666666666166651666606G8616666CDHCCDCCDHA|4,059,0,0,0,,133511,B07C01CB67CB66C166650666606G8616666676666668G5|5,859,0,0,0,,122522,606C57CC6CCB66CC666C2666706666066651G8567606B0|6,859,0,0,0,,122311522,70B257070B01660166601666516G861666666666IG6665|7,0569,0,0,0,,112311511912,000G01I666G6666666661969616L968676866666CB67B5|8,0879,0,0,0,,112512912D12E12,G68G66I666I6LL8G666867EC667EMB6CECB7EMB7676B75|9,068,0,0,0,,122333522711,0007001700170C566C66166660G6665GIG618I61C25720|10,068,0,0,0,,123323523723,C0570016001666616666066660166601IG662265C20220|11,895,0,0,0,,111511,106C6CCC67ACB652CBB50CB650B66606GG566666666665|12,98,0,0,0,,132,501C57B666666666666666666666667C67CCB7C2BC0B70|15,209,0,0,0,,122511611,G08I68IH6DG6666666666666667CCB6CCCBCCCCCCCCCCA|16,8709,0,0,0,,122311513632922A33D33E33,MCEICIJNCOJIDDHCCCCAC666726666C6667B667B66C660|17,8927,0,0,0,,333522632722933A33B21D22E32F33,IF0IF03I000I000160024O667EO667EL66CM66CMCCB7CA|18,896,0,0,0,,111511,B67B66A6660BIGA2B67A2B66C2B667C6667B667B66C66A|19,706,0,0,0,,122332522722,G50G500B000B000260000B6660B6660B66626662660030|20,7201,0,0,0,,133311522732922B33D33F33,O02I02EF0CDI0CC666CC1666C166661666566651660FF0|21,89,0,0,0,,113333,5006002700160001500B276665666666666666666B6665|22,06,0,0,0,,111311,16516606C6066651666516666166665666516651660000|23,1,0,0,0,,111,6606601660166506665016651666666666666666665000|24,80,0,0,0,,111211,CCCCCCACCC2CCCCCC6CC17676166666666666666666665|25,780,0,0,0,,111323522723,06606656667B666C6660F16500066001660I07A00CA000|26,230,0,0,0,,121312511,66666666B666DG668DG668DI668CDG68CD65CCB02C00F0|27,5038,0,0,0,,122322532733932B13D23E22F11,O50O50165016B006CC0067C0018CA018CA06IB66IG56I5|28,5,0,0,0,,122,6006001165116656666516666066665011006600100000|29,38,0,0,0,,132311,00100150056665166651666617CC667CC66CC66CC67CB5|30,20,0,0,0,,121322,00006606660666616666B66662666666666CA0CC02A000|31,38,0,0,0,,132,CA120150056665166651666617CC667CC66CC66CC67CB5|33,38,0,0,0,,122322,6666666666506B6005B6050B6060660616516656651000|34,340,0,0,0,,111,668666H666HB668CB868CB866HC6G6HB668B668666G66F|35,1,0,0,0,,113,6066016000516656666616666066661666616656665510|37,1,0,0,0,,122,0505006060656561165506665016650166016661660660|38,69,0,0,0,,132233,0C0C22B7CB667B666C76B6766CCCCCBB76B67B66AB6A25|39,70,0,0,0,,111,015B6676667B666CB666CB6667C6667B666C666C667B65|40,91,0,0,0,,123232,06016616665CBCA1C6C5676765CB7C2BBBCB7B7BBBCB7A|41,8345,0,0,0,,123313533622923B22D23E32,170C6C0B7CFB6CD086CI1667IL667DL66CIF1CI07DF6CF|42,908,0,0,0,,133311533623,0II0II0DII1C6B56B7B56C6C6176C6BC6C676C626C0055|43,79,0,0,0,,122233,27A267CB67A767C1667C16677B667CB66CC01C707BA6C5|44,06,0,0,0,,323,00050020001A000150000C7C507BC6077C507171216215|45,89,0,0,0,,132322,7006A02CA007A00167660667651666A1666060C250AB0A|46,0879,0,0,0,,122332513932D13,B67I13GF637C13GMO636OO63G2C67B6B67666666666665|47,98,0,0,0,,113,7B67C667C667CB666666666667B6665166616511651650|48,0,0,0,0,,122,0155666166666651666516666511660515600610150100|49,068,0,0,0,,133323522722,A0060015006600136666366660G66656II6070B1C0A0AA|50,706,0,0,0,,111511,001016516656666176662CG665CB667CB66CC66CCCCDFF|51,078,0,0,0,,132311511,602650D652DG662IG6B211665C666BC6G6C3G6B3G6DG65|52,250,0,0,0,,123311523,300013F066616666666C66667B6667A366766670I65365|53,2,0,0,0,,122,6506501650065001665116651566665666616660560110|54,2,0,0,0,,133,0005001000150001500116666566666666666666666665|55,27,0,0,0,,133311,1601650165016500666006660066651666566666666CC0|56,201,0,0,0,,113311511711,0A00600160017500160006BF001660066606765G686665|57,06,0,0,0,,132332,5066066516561661666606666516665166607AC170A5AA|58,2,0,0,0,,122,1651660165616616166661666656651666066606660660|59,276,0,0,0,,121332521733,616666666668HG668DG510CF5002A000CA002A00CA02A0|61,12,0,0,0,,111333,66566516650666016650066600165000A0002000AC0CCA|62,52,0,0,0,,121311,6666666666666651666016665016600165002000002CCA|63,072,0,0,0,,132321522,66667667CB67CC56CCB617CC506CB60666506600303IIF|65,802,0,0,0,,122313522712,165165666666CB667CB506CB0066650666518650303IIF|68,1,0,0,0,,133,1651660165006506666616666166666666616655115000|69,180,0,0,0,,133311523,B67B67B667B6C6C67C6C66C6666666666660II03IF0II0|70,069,0,0,0,,132,C6CB66C668B8GI6B66671666626G86B6I666666B66CB7A|71,02,0,0,0,,121323,0C0C22AC2C2A2002A0C002AA0001000666066656661660|72,06,0,0,0,,111,CCCB66C666B6666B6667B6666C6666B6666B667B66CCCA|73,0,0,0,0,,113,5610651666666661666506665116655666016656010100|74,0,0,0,0,,121,0000000000500060001600016500165016666666666665|76,3,0,0,0,,123,1655106000656565105101010105106565650015105660|77,0412,0,0,0,,322511622732921B11D11E22,03I0IG53G6536693G69O3G6OCDG6MCD69CC69CA6MC1MC0|78,8396,0,0,0,,132311512922D12,IG53660666069L5066603CCC817CCB166C666CB6666665|79,06,0,0,0,,111223,0C00CC2CCC2C6CACB6CA2666C2B6672666C6667666B66A|81,4,0,0,0,,132,6666666666666666666605105000000010000000100000|82,608,0,0,0,,133322512622,0023G6AI68AG68C366HA166HG068CG16HD5DCI6CD62050|83,968,0,0,0,,311511633711,3IFIIIFIII02CA00CCA00CCC006CC5177656B667666665|84,32,0,0,0,,111232,6CC7CCB67CBCCC77CC676CCB666CC666CB667B66766665|85,0,0,0,0,,111,6601650665016650666501666516665166616661665665|87,924,0,0,0,,132332511711,0200202CC07CCI600II6018I6516I65166606660165015|88,12,0,0,0,,122323,0AC2A2AAA2AA2020A2000A000165166656666666566515|89,129,0,0,0,,111511,0A0CCCCCCCB6667166851666606666166G666651860660|90,1829,0,0,0,,122333523711922B33D23,B00B50166026650B6650G96652666626966B666H66DHCF|91,08,0,0,0,,133333,0CA02C00CC002C015CC516666516660666566666656650|92,062,0,0,0,,133311512711,IF0IF03IB002660166B006765076770667617672665775|96,027,0,0,0,,122511,0B6C666666666666II6C68I6C18IG716G6C666C66CCCCA|97,423,0,0,0,,121311521711,A00C002C00165006650066666166686666866666666665|98,62,0,0,0,,133333,00C05CA66CA667C1666C16665066661666566656661500|99,12,0,0,0,,133311,02C0CCA2CCA0CCC0066500165001660066506656661650|100,0726,0,0,0,,321532721932A11E21,66666666666I68GIIIIIJOOOOH6666CCBCCCCCCOOOOOOK|102,01,0,0,0,,122,01616656666666B666CB6667C6666656C6607BC016A015|103,86,0,0,0,,111,A02510666666666666666666676B76CCCCC6666CCCCCCA|104,583,0,0,0,,122321511,16516616661666566B6566666166667CCCCCDDCIIIIIIF|106,681,0,0,0,,122523633,3GCCICCCCC7CB66B66666667CB67CB7CC66B6666661600|108,068,0,0,0,,121311511711,666666G666B666H6665C66600B6600165006500CA02C00|109,8375,0,0,0,,132311511911D11E33,0O0066F666IG669I666OI6669NG669NG66OCCCCCCCCCCA|110,806,0,0,0,,133322533733,1606660666166651666516666166660BCC02CC03II3II0|111,186,0,0,0,,322521611,IIIIIIIIIIFCCCC0CCCC1666C16666166666666CCCCCCA|112,068,0,0,0,,132332512711,6B6565506000G50506016065060150666666516C01D665|113,108,0,0,0,,123333511623,2CA2CCACCCBCBCC1I6I61868608G8G186I66G868GI6G85|114,6801,0,0,0,,133322522633722922A33B22D23E33F32,IFKHCM0CEC01670066700B66A018670B66A266A0CA0000|115,879,0,0,0,,133522621,IIFHCD7CCD7CCC57CCC56CCC667CC666B6666666666665|116,82,0,0,0,,132,511011000016666666661C6661CB666C66666666666665|117,10,0,0,0,,133322,6006C51C661B7CA26C6506B7A0BBCC077B61BB606B5015|118,670,0,0,0,,122511632,00AIII6IIG68G66666G6666667CCCCCCCCCCCCC6666665|119,85,0,0,0,,133221311,66666666666CCCB2CCCA1CCCB01CC50065000000100000|120,0136,0,0,0,,121321521721921B32D11E11F11,0500600160016500665001660016654OOOOCCCCHDCIIIF|121,6078,0,0,0,,311532633932D21E22,7CB8CD6ICI68II6B8IG7M6GG7LCDCC66G66B667CCCEOOK|122,0234,0,0,0,,133333523722933B32D33E22F11,O60IL52E651666068CA069HC016NI009N6000160005000|123,83,0,0,0,,132312,CC1CCB52B6501660066A0166C0165CB660C6502B001500|124,8193,0,0,0,,133322533633711923B32D33E33F11,00B026506J526JG0B6I52B6652BC652CB70HBA0HC03C00|125,8193,0,0,0,,111311511911B11D11,001006504L501663IIII6666666666666666666CCCCCCA|126,0398,0,0,0,,132311532922B13D22,0401665CBCA2BCC16666666866688666666I66IN68N00F|127,1398,0,0,0,,122321522733922B11D12E22F11,00006652BC52BCB0CBC766666666666G66GNIIJN03N00F|128,6308,0,0,0,,132311522711922B21D32E33F13,OOO0F026667CB66CC650CC650166603IIF066F05400000|129,2398,0,0,0,,122333522732912B12D33,06602CA0BCA0CCB66665666666666IG668NI68OL68N00F|130,1839,0,0,0,,132332511911D11E33,600G7CDGA03I7CCIG666GI666666667CCCC6666O69O66K|131,179,0,0,0,,133333522722,I006000500062C0056660616606016666666666G655000|132,3809,0,0,0,,321521632932B32D11E32,CCC66676B69666676B66CCCCCDIIIIINIINOIIOE04E00K|133,1089,0,0,0,,733B33D33F33,400000030K01000000500L06K3G105F82CA0KCC303400K|134,0713,0,0,0,,133332513633922B11D11E23,8IF8GI1G683G66II6668GCBOLF7C9L1CCOL7C66CC67C65|135,9108,0,0,0,,122332523722911B11D11E33,IF2II2165A01520066CC0667CA667CB667C667COO6669K|136,0683,0,0,0,,111311511622933D11E11,0660168I669NG66ON666ONG667CCCCCCCCC6CC6GCBG005|137,0739,0,0,0,,133311522711922B11D22E33F21,0000CA026A0186001I5001CB002B6A2B96C69L689889LF|138,983,0,0,0,,133322522622733,0101660IGI03GIF0IGIF6BCCB67CCB67CC66CC6B01B005|139,8194,0,0,0,,311511611711921B33D11E13,0C0KIF03IF0AIFA2DIHA2CIHC2C8GCB6666666669669L5|140,189,0,0,0,,122311512621,66616603CF02CC0666660CCCA0DCCH066656666CCCDDHF|141,0217,0,0,0,,133313523922B11D23E33,13F1I82D682D66ICG668CG666HBOLC2BO7BBOL6LO6B66A|142,8195,0,0,0,,133333532633733933B11D32E33F11,00001000M001LB01O6C51C67B2B7B7C6DB76II68II6II5|143,728,0,0,0,,111322511,3IF3II08I60666516665166661666666666C666CC6CCCA|144,209,0,0,0,,111323522711,00C002A00CA66671666516666086661866686668668G65|145,076,0,0,0,,121311511711,6666661666I666F06650006000030003IF0CCCAB6CC67A|146,0843,0,0,0,,333533623712933B23D33E30F12,6I6F10G10570LK2J96LN10LK10A7B23FEAI07B0232200A|148,834,0,0,0,,133311523622711,CB6CB67C668I66CIG67C3I67C03G7A03GC00G700GA03A0|149,01,0,0,0,,122,CCCCCCB6C666CB666C6616CB6167B666CB667B66CB67B5|150,0613,0,0,0,,113313511711913B13D11,0600100A620C67A6B67616666166666G96G89LG6666665|151,813,0,0,0,,311522711,000000F0A300AI0023F00C800266C0266A0B6006701700|153,0,0,0,0,,133,0160165066501660066600666016500660065005000000|154,068,0,0,0,,133332533732,00100050015006000B70036A50H62106225BAB75A61660|155,154,0,0,0,,113311532711,666667A66756666066650166500665015000F003000000|156,68,0,0,0,,122,66666656C606CB506C6006665167B666CB66CC6CCCCCCA|157,038,0,0,0,,122322533633711,CCDCCCH668AB6IA026A00010000BC00C6IAB66H666G665|158,7980,0,0,0,,122323523733922B22D22F33,000000DA120H6C0017B000H6016860166H0963K660B600|159,08,0,0,0,,132332,0260250010002500660066650165501665066506651650|160,834,0,0,0,,333522733,G50G6636660066600A6800C00002A0020A02220A020200|161,810,0,0,0,,132311532,165G66GG6858685186G5066650B6670G66ABB777BC6CC5|162,098,0,0,0,,111311511711,6666666666566651666506660006600065001500CF0HA0|164,189,0,0,0,,123222523622,A0216616C617DC66CHC51CDCB17C7B67CC66CC66667B7A|165,98,0,0,0,,112,000CCCCCCCB666666666666B6666666666666666667CCA|166,8452,0,0,0,,112,6B66C68G668G66666651666606O6666L6666C506B51660|167,398,0,0,0,,111311522711,66A68716871666A66670B666A2666A2667ACCCC002A00A|168,2138,0,0,0,,311513633933B21D11E11,67A66C167CG66CI667CI666CIG66CDJOOCI7CCDEOOF0IF|169,91,0,0,0,,111,666666666656665166650666516666666667CCBCCCB665|170,681,0,0,0,,122322532711,00300DF01CF067D0166A01660066601665066006501000|171,108,0,0,0,,322522722,0000015006500650066000660006500IG00CI00C002000|172,403,0,0,0,,322523633,6602CB5CC652CDI0CCIF0CBII0CB8I1CBI66DI666IF680|173,189,0,0,0,,132332533722,606055016511561666660085000HC003HC03F2AI02A000|174,78,0,0,0,,332,C00CA02CA02CB00CB6000A650001650006500160015000|175,07,0,0,0,,121233,A02A00C000BB66B7666B7B66B6666666666CCCCCCCCCCA|176,19,0,0,0,,111311,A0070016001670066700666A0016700166016661666665|177,07,0,0,0,,111,B60B652B60166A0666506666016666666666666CCCCCCA|182,3,0,0,0,,123,0600100060016600060000100101506010151515106665|183,8091,0,0,0,,123522923D22E33,CCCB67C666C9867B9N67BI6I6C6GG6B68G76867B66CB7A|184,84,0,0,0,,122,B6C667BC67BCB666CB66B766B6667C6667B767BCB67B65|185,39,0,0,0,,111311,0001560666066656666667676666665666566665005000|186,8903,0,0,0,,121511921D11E11,3IF66666667CCCC7MCEB7ECEC67CCB6666666666CB6665|187,4309,0,0,0,,133321523711923B22D23E33F11,0FI0000000F16EF1667K1766E1B67767C67BC77B6BBC6A|188,801,0,0,0,,122522623,III66676B6G6C68C7C7DBCCC7HCCCCG666568666666665|189,890,0,0,0,,133311532622,7CBCIH6DIH6DIIC1DIH507IC5017B50666566666666CC5|190,08,0,0,0,,122221333,1600600050016600666007B6001CB502CB02CC02CA2CC0|192,0321,0,0,0,,333723B33D32E21F32,I00IG04G504B600CB500CC6000CB5102B0202500000000|193,0786,0,0,0,,111511932D32E33,LC9L66M666C6667B76B7B6866C6HD6C8II7C66CC67CB7A|194,9314,0,0,0,,312532633713932B11D23F11,3IF3IF03I000100007000C6702C66CEC67E9CEL6O66665|196,873,0,0,0,,122323533722,CACC00A500A00020500A165021651716567GF16I00D000|197,89,0,0,0,,132,CCCCCCBBC76B76B6BC766B76B677BB6B76B766B6766665|198,5810,0,0,0,,322532611711933B33D33E33F11,16519609O501O6006D600676506CB63CCCIHCCDHCDIIIF|199,02,0,0,0,,111211311,066066516651665266602B6652B6CA2BCCACCCACCC2CA0|200,06,0,0,0,,133,0CC0CCA2C652BB62C766CB7667BB6676665B6656661650|201,8193,0,0,0,,133311533632922A22B11D33E32,0CC17CAOCBAO7B7OOCBC667CCB66666G66GI66I803800F|202,0,0,0,0,,122,5055060016001650166601666556666016560650060010|203,39,0,0,0,,111332,000A0016002650066600166660016650A6600160065015|204,5680,0,0,0,,133313533922D11E22,6EO6MC86OO8G7C6I67B63G7C66G6C66I6C6I6C6I6C8G55|205,78,0,0,0,,133,17C167B667B66BC66767B6B66C67667B666C666CB61C60|206,98,0,0,0,,132311,0000002C6676666B666616666A66665666616165510000|207,67,0,0,0,,111311,16026AA160A6660166600CCC0066650666016601650650|208,7,0,0,0,,111,0000005006500160011600066501665116666666666665|210,8970,0,0,0,,311521711921B21D21F11,000000A002A00C03IHA036CA0367F0166F0669066018K0|211,083,0,0,0,,111532,CCACCC2C671C66D7C67IB666AG666AG666A666D666B66A|213,07,0,0,0,,133,0601661666666666666516666166666666666660102CCA|214,790,0,0,0,,111511,65066686668G66616666166665166651666CB66CCB7CCA|215,948,0,0,0,,121311511622711,00000020002C2CC8IHCC8IHCCB66666666666666665000|216,39,0,0,0,,133311,0006001600160656666616666066665666616661C25720|217,209,0,0,0,,113511,060066116556865666666C87B5BB771686B66666866665|219,439,0,0,0,,122,666G66866666666666C6166DC066DH516IG06CC1665665|220,34,0,0,0,,111321,000016516651666066660166652B667CCB6CCCB0CC0000|222,250,0,0,0,,133322533633723,0CB0CC5IHC53IB02II602II652CD652C66566665015000|223,438,0,0,0,,123311522623711,GI0600160017C006CC0067CC016CCA167CC66661601300|224,086,0,0,0,,132533622,150666668616665B8I66CBI667CIG77CCCACCCACCCACA0|225,0837,0,0,0,,123311533722932B11D22,0F0CDCDIIIF666516675066750666B06675666A6LM967K|226,7589,0,0,0,,113511913,017067A16B5666619666B6L66766666I66686666665005|227,208,0,0,0,,122311523711,F00F0037000CB5002B60006650066B5067C017C01C5015|228,0268,0,0,0,,133333511623711933B33D11E23,K02OKCEO0CA00CC0666C0G66F2I6I8DG667I666G667CCA|229,8391,0,0,0,,111311511711913B22D11E22,36G066536G50JIN00O4K2C6662CB667DB66CC66CB67B65|230,860,0,0,0,,121511621,CCCCCCB7CCB66CC666CC666CDG668IG66II66II66IG6IF|231,3185,0,0,0,,533933B23D33E33F23,00000001G631I66F1I6600I6080000002A00EMC6OCAEMA|233,0817,0,0,0,,122322522633711922A33B11D11E23F11,8508M51JB539660JL67A2666C0666CK16CC0CCC0CCA0CA|234,70,0,0,0,,121,16516606661666666666666666666666666CCCCCCCCCCA|235,6309,0,0,0,,321522633711923A33B11D22E22F11,000000F00300000K030469NO66686668G66CCCCCCCCCCA|236,0167,0,0,0,,133333522722922B22D22F32,K00910195016CB417CB906CB6L6666L31G63036F13803F|237,439,0,0,0,,132332511632,0CCCCC2C0000000HCCCCICCCCD66668666666666666665|239,0826,0,0,0,,332732B32D22F32,00KCCMB69GA68GA0665002650001A00020002000200200|240,8190,0,0,0,,111911,2CC2B7CB66F666816668O6G6646666J666666666666665|241,718,0,0,0,,121311511611711,650665166516680666HA168HC068HCA1ICC0ICC0HCA0CA|242,403,0,0,0,,122311511711,000002A00CA00CA0000000000166651666F666I666G66F|243,830,0,0,0,,132322522722,2662B60CB60DH652IF650IF650DF050A00500010000005|244,8539,0,0,0,,111521911,6666668G68I9LO8896LG6I78G6766B6CCCB766B7CC6665|245,20,0,0,0,,133333,000500000126CB7B6C7CC6666266665660561000000000|246,978,0,0,0,,122532622,D8HD68D668B666HG666CG666HD666HD668CI6ICCHCCCCA|247,81,0,0,0,,122311,00100650665166516665167651CB602CB60CC60CB52B00|248,2,0,0,0,,111,0060065006500660016600666066666666666656661650|249,895,0,0,0,,123233322522633711,C00C002BCC7B7C716CCB0C6C7527665B666168617355AA|250,092,0,0,0,,133322522721,0010065016501C6017B001CB001C60166006600H503000|251,98,0,0,0,,132333,C50CA02B000150006666067B6566C6567B616C60665160|252,980,0,0,0,,121,8666666666G866G6I6668IG6668666666666666CCCCCCA|253,2,0,0,0,,111,6666166066506660166600166001660166605660666665|254,205,0,0,0,,123332533732,2506801680168000BI002B53F26566G5166517B66A66A0|255,2697,0,0,0,,111321532621713921B11D11E21F11,66666656N606OL505JL0003F0003F0003F002C0CCCCCCA|256,81,0,0,0,,111333,0A016516662CCCA2CCC00CCC0066650666066656661660|257,806,0,0,0,,132311513711,5007002600766666666616666566665666616661535A0F|258,89,0,0,0,,122333,0000002C0066A156666616665066670C66CB6506001000|259,892,0,0,0,,122522,2CB7CB67B666666I6667I666736667DI666D6661665025|260,389,0,0,0,,132321533621,66C17C52CCA08II01CCC02CCCAIIIIG666666666667CCA|261,34,0,0,0,,111311,605166066502CA00665006660066651666566666666665|262,08,0,0,0,,121222,666666667B66CCB67CCB67CCC17CCA17CC06CC06C01700|263,8903,0,0,0,,322533622722922A23B22D22E22,0OK1OL169O16665CB6652CCB65CCCC53CCC3IHAIIF3IF0|264,16,0,0,0,,121322,CCACCA2CA17C01600166001667A0667C166C0660165065|265,38,0,0,0,,122322,00000150065016700B6A00750016A0065006500B000000|266,901,0,0,0,,111511,666666666666CB66CCC66HCCG66CC666CB687BG6766665|267,6701,0,0,0,,322722B22D22F22,003004F00JF016K007600075001B5006B0075006000000|268,1098,0,0,0,,132311523711932B11D22E22F11,0FF04K16L52CCB07CC50666661666016660IIF0H300AF0|269,83,0,0,0,,121333,CCCC22AA02002000000066666666666666666660650150|270,8260,0,0,0,,111211521621911A22D11E22,66669666O666966G666DG666CICB7CHCCCCCCCCCCCCCCA|271,06,0,0,0,,122322,5006001B0016666166660666606666566661666152C50A|272,10,0,0,0,,111221,6C6CCCCCCCBCCCC6CCC667CC666CC66666666666666665|273,398,0,0,0,,132313532721,000000000016AB66IC6GB856IB651666AB6C00C0000000|274,8210,0,0,0,,533611933A23D33E11,7CBCOCICMDIICIHDICCM7DMCC67CCB6666666666666665|276,9,0,0,0,,123,5006501660166661666616666566666666661666001000|277,10,0,0,0,,111,2A2CCCB6C66666666666B6666B6666666666666B66A660|278,90,0,0,0,,121333,6666666666666B6166751666B0666B0666A000A000A00A|279,8,0,0,0,,133,5060005000500015000100001000006501660066016015|280,79,0,0,0,,122322,7A06A016C0A67021666516666166665666650166050050|281,106,0,0,0,,132522633,606666666676766CCCCCCCCCCDCDHCDII66BC661B60660|282,2,0,0,0,,133,0010515151105106005065066161661500060655665060|283,839,0,0,0,,132313512713,6008F016001660066650266652C6662CCCAC2CC0011665|284,95,0,0,0,,113,000666666666666666667CB667CC666666666CB5665000|285,079,0,0,0,,122522,16516616666666666666666667BB77CCCCCCCCCCIHCIIA|287,42,0,0,0,,122311,6506601665066621666A0666C016670166CCC6C0CCA0CA|288,3190,0,0,0,,311521632732922A22B33D22E22F32,F04I03II0IFO04K1L0EA165EM196EOB67EM66CM67CB6CA|289,0678,0,0,0,,122311522713922B11D22F11,5006001500166G666886466G60L666566661A266AA6CC5|290,438,0,0,0,,111311511711,68B667B6676666B16685066650215A0AAAAC2AC0AA0A20|291,3958,0,0,0,,111511911D11,6O669666L667CC6GCCC867CC6666665666516651861G85|292,8,0,0,0,,122,5005001500060001600106666566665666616661506605|293,7,0,0,0,,111,6666006500566661666615006166661666550065016665|294,509,0,0,0,,122311522622711,6601650665016600665001660016600CCC0CCCAIIIIIIF|295,520,0,0,0,,132,B67666666676667B6I67B6IG6C68G6C666766666667B7A|296,2,0,0,0,,123,6006501600161006650506515006610065616516155065|297,098,0,0,0,,121332511,I0F3030F0F166666666666766167B666C6667B66766665|298,69,0,0,0,,111311,667B6666676B665166650666501CB00165016606661665|299,38,0,0,0,,123,0106766BCC577C51B675077750766B07775766B7776665|300,0213,0,0,0,,133323533722933B23D33E33F32,K07C0I6I2BI6A7CCC0B5160O00E0100605010501151550|301,81,0,0,0,,111,6666666CCC6CCCB6CCC66CCCB67CCB66CB667B66666665|302,18,0,0,0,,111311,666666666666016650166500666006650066006A00C00A|303,80,0,0,0,,122,2CAB672667C666CC667A2666A2B66C2666CB66CB672BA0|305,839,0,0,0,,132333532733,0650660165016600661503506200012A0012A010C08IIF|306,087,0,0,0,,113,6666B66BBBC6B666667676B661777766B6B6676G66IIIF|307,8349,0,0,0,,133311522612711933B21D11E21,00066677BCCCBCCC7BCCIIIIIG66666L66LO66O9045000|308,07,0,0,0,,113,1600C002C00666066B6566C6616BB666C666BB66C66665|309,1968,0,0,0,,323523633723933B33D23E22F22,0005001A00165063G7C6066652C66CECIHEMIIEA30A000|310,70,0,0,0,,111311,022A0ACA2CACCCA00B6506665166661666666666666665|311,75,0,0,0,,133333,65166066511C6561666606665566656516551660665665|312,948,0,0,0,,122311511,0000II03II03IIF167CA166CC1667CB666C66676666665|313,381,0,0,0,,123311511613,0020IHA16BA66B7IIIIICIIIC2CCCCC7BC766666666665|314,930,0,0,0,,111533,CCCBDCB6CDG667C686CC66666B6G666666666686666G65|315,3298,0,0,0,,122311513933E33,6666O8JONIJOLII6L68IC666IHCCCCCB66C66666666665|316,85,0,0,0,,111,7B07C66666666666666606666516665166620C600CA0A0|317,69,0,0,0,,111,6C66CB67CB66CB666C666666666CC666CB667B66666665|318,06,0,0,0,,122322,0160150060001510066600666016500650065007A02A00|319,0376,0,0,0,,132333522623913B11D32E22,9OL9MO6CCC67CCB1CC7616666366663G66IIIII00IF0CF|320,0879,0,0,0,,322532623922A32B11D33E33,HEMHEMDC6CDHB6EICB6O3CC6OI7C67B666C668I68IGII0|321,708,0,0,0,,111311511711,000000150016006750666856666HB667C667C666B66665|323,893,0,0,0,,111311511,00000650IIF3666066666666666666666667CCC6667CCA|324,2031,0,0,0,,333633723A33B23D21E22F32,L68O68HO6ICE68CC000C00AA00000000DA002A00C00000|326,30,0,0,0,,112223312,660660166016600561CC101CCA66CCA02CC02A0022A0CA|327,2,0,0,0,,111,0160165166516661666616665166651666066606651600|328,3750,0,0,0,,133333533733923B32D33E33F22,0053160365031502D03I4DB001NC661M65197A09MA4900|329,198,0,0,0,,133332513623711,0003600I500I6CC8G6CC6666666666HB67CH66IA02A000|330,106,0,0,0,,312523632713,000A00C0F0C5I07B7F17B7I66B7D6657I650DII003F2DF|331,06,0,0,0,,113311,01601BA076506660667B1676617665166506750B601600|332,2098,0,0,0,,121311511711911B11D11E23F11,0I04NK0I600N68K0O6I00668K01665166666666CCCCCCA|334,1563,0,0,0,,321522633713922B11D33E32F33,O00IF03I003IF003IF001666656666MCCCCCCCCO59O51K|336,187,0,0,0,,121311511,2C61C6566656666366660G666536665C666CD66C3I2000|337,581,0,0,0,,111533,00066666666666666666B6666666665666617CB13305F0|338,189,0,0,0,,111311513,6668CD6HCG67C656CC6516665166661666566660I00IF0|339,89,0,0,0,,132233333,6006502B502B6CB667CA166CC166CC1652C250C1001500|340,813,0,0,0,,133312532633722,300FF016502660026700CB6A00266C2CB652266A2670B5|341,03,0,0,0,,133311,05166606B5066500665006660016601666566657CB7BCA|342,8672,0,0,0,,112522933D13E21,7CB7CC6DEM6DHCB1DHC557CC566EM65676516656666665|343,98,0,0,0,,111,66666666C667CC66C6C667BC667B7B67CC667B66666665|344,895,0,0,0,,133,2CA68G16IH167CB66666G6666C66665B6661666B666765|345,048,0,0,0,,111311511711,16516606660666006660066650166501660CIICC87CB7A|346,687,0,0,0,,111311511711,A00A002B0001600066650066G001665066801660665165|347,938,0,0,0,,111511,060F0016666667C666CC666CC6666CB666666886666665|348,98,0,0,0,,113,6666666666666666C6C66B66B6B7B776BB76CC67676CC5|349,08,0,0,0,,133322,65116650666A165666651666606676566066650766206A|351,860,0,0,0,,113311511,CA0GC03HA0866666666616666566665666616661525F0A|352,9108,0,0,0,,322721B22F21,0000000000000000007317CCL6LCNBL6CI600000000000|354,83,0,0,0,,122332,2CA2CA0165066601001510006100011000650015006565|355,61,0,0,0,,121233,665CCC16662CCCA666602CCCA166652CCCA6665CCC1660|356,18,0,0,0,,123311,26AB66CC6CB502660006150061500167026CB7CB66AB70|357,19,0,0,0,,113,B6066A16601666066665666667CCCCCCCCCCCCC6016005|358,89,0,0,0,,121,1651660766067651666516BB616CC767CC6CCCB7CC7CCA|359,06,0,0,0,,132232,CCCB67C666C6767C6C67B6BB6C67B6C6767B667C67CCCA|360,8620,0,0,0,,121333533622933D33E21,165666666666666C666CJC67EIOCCOIJMOIDJNHCIHACC0|361,1960,0,0,0,,733B33F33,00400J503G0046A03L5000G0A001A00150A62A0A00A2A0|362,98,0,0,0,,133311,5006001600665017B5066B6666C6667C666C666C667B7A|363,2,0,0,0,,113,6661661165666666666666666666666611650510000010|364,983,0,0,0,,133311521632733,600G8F2G8F2D660CD6C00CG7A02B6502B6A026602B5025|365,98,0,0,0,,123313,666666666667CB67CCBB2CCCC50012A1502060C06C5160|366,83,0,0,0,,133233,C66CB67C667CB66CC6667CB662CB662CB65CB65CB62B60|367,27,0,0,0,,123322,650661506650166006000010000100001000CC0CCC2CCA|368,790,0,0,0,,313533611,CB6CB67B667B666CI866CIIG6CIIG6DIIGCDIICDHCCHCA|369,301,0,0,0,,111311533711,00100150165016601667016680166A1667066506701800|370,583,0,0,0,,122233311521632722,6666666666G666G1B6D52CCDA0CCCA0CCC00CC00CA02A0|371,98,0,0,0,,112312,06616652CC5000C000CB0B267266666666666666666615|372,094,0,0,0,,122511632,G6IBDCCBICCCBCCCC6CC8I68I6666666CB666666666665|373,16,0,0,0,,123311,66A667B66C666CB667C700617A0607A006C002C17B66C5|374,20,0,0,0,,123333,01675176601665160151B0161600616006650166501665|375,368,0,0,0,,121333523632711,00003023IF3ICD2CDIIC2CCCIF6B76B666666666665000|376,017,0,0,0,,121311511711,00066656665666606666C666653IIIF20020A02CCCA000|377,89,0,0,0,,132,B50B7B26B627B65BC6652C6660C6677C66CC66CCB6CC65|378,0738,0,0,0,,122311511923D11,L3JJ8J8J6L56660166651676606CC616CB66CB66666665|379,0187,0,0,0,,133311532623711933B11D23E22,08I0G800600015037CBFI7EC6G7MEB67CC666666668IIF|380,5,0,0,0,,112,1651660666016605666151660616656666606606666155|381,107,0,0,0,,111333532722,2003HIF2C0F0A0002A0066666166666666666666666665|382,398,0,0,0,,111312533,0501665666566661666666666D666666666CIHCHIHH02A|383,89,0,0,0,,132332,6656660C7A0CCC00665016665116601165560151651660|385,28,0,0,0,,122233332,500A002A0005AA02A6700AB6A0CCC71B7C066B56661665|386,938,0,0,0,,121311521721,000000000016AB668C6866566665167702700000000000|387,3906,0,0,0,,311522633923D12E33,OOOMOIHCNIHB68IC86IJ6B67CLBG7CBB676BB7DB666G6A|388,806,0,0,0,,111511,CD0CCF2CCG2CC66HB666G6666666666666666666666665|389,3890,0,0,0,,121311512921B11D12,III03000I0166666666666B7666B6666B766CCCCCCEOOK|390,2053,0,0,0,,122323523723923B22D23F22,01501600660016451660606501566CE065IC653L65F650|392,2106,0,0,0,,311521622932D21E21,CCCEOOCNIJCNIIMEIIIMCN68MCN66JC666766666666665|393,93,0,0,0,,132,11066666666CCC67CCC66CCC66CCCB6CCC666666665000|394,689,0,0,0,,122312513711,50060016002BGG6C6I88266660B666F6CB615166556665|395,021,0,0,0,,111311511,0C00CDFC68HG668D6667D6666CG6667666666666665000|396,12,0,0,0,,111,C0CCCCCCCCCCBCC6666666666666666666666666666665|397,9340,0,0,0,,133332522622923B11D22E22,7CB7CC6CCB77CC527CBA2666509L9L06665366F8II6155|399,067,0,0,0,,122332532713,50060015618666616666366665G6665166607AB170A5AA|400,68,0,0,0,,122322,0A001000C00060002C0000CA0006600166016656660510|401,06,0,0,0,,123233,0601760666166667B67BB7676CB7B7CC67C2CCA2CC0000|402,38,0,0,0,,121332,6656CCB6CCB60AC6520066000160001600166066666665|403,8139,0,0,0,,322513613733933A33B22C33D11E22,666OOO9OOO6III58III51III52666726BBACCCCCCC404K|404,8179,0,0,0,,133333533633733932B22D11E33,000C02270CB672A66500167CCB66CCB68IIO6GGO869LGF|405,70,0,0,0,,132333,666620620260C015A62B507506C15A602A170015216665|407,83,0,0,0,,133311,CA0CC02C502B600C6500CB6002B6562B656B6566616600|408,98,0,0,0,,111,00CCCC7C667CB66CC6662B6662B6661666566656661650|409,4380,0,0,0,,132522632933A22D33E23,CCBC6CC6G7C6867B6G67B6O67C6J66C8667B66CC6CCCC5|410,8,0,0,0,,122,6006001600165000160000650001600006600160015015|411,30,0,0,0,,122322,A002662666066651666506666066660666506600000165|412,380,0,0,0,,121311511733,666666666606665066500030000300001000CA00CA02C0|413,8346,0,0,0,,132333523922B33D23E22,0C62CBCCC6B9L66666662CCCCB8IIIG666605101560510|414,01,0,0,0,,133333,00605156660501010010100100501506C606C500C00A00|415,328,0,0,0,,132511,6I66667C6CCC7CB7B7C6667BB676B76776666676668G8F|416,6709,0,0,0,,133311522733922B21D11E33F11,0000OK016501660066600B86A0L8G92BIGCBII7BCBBEM5|417,90,0,0,0,,111,0C0ACAB2CA62CC162CA661661666666666666666666665|418,839,0,0,0,,122511,0660CCA2CCA2CCB1666616666866666666666CC67CDIIF|419,619,0,0,0,,333533722,CCC53065I17CCCC3F03F05005060060500560065006005|420,0783,0,0,0,,133333522623733923B11D32E22,000020026A2C67CC6I6CIBIGDIL669JG66JL669GCBG7B5|421,2503,0,0,0,,522633732B33D22E22F12,000CC0CCC0A0K00JOO3NF0000IIIFIF0F0066516605000|422,8031,0,0,0,,112312532911E33,L69O66LBO66G66G6BI76666668H9LDG7OM6HDHD7HH7CC5|423,3840,0,0,0,,323511633932B32D11E33,CCCDCCDICCDG67CI96CCGG68IBGL8IGG686GG8JG666L6F|424,098,0,0,0,,111511623,CCCCCCB66666CB6G7CB8I6768I6CC6I6668666667677BA|426,87,0,0,0,,133333,50065016501660016650016600066C006CC017A01C002A|427,8913,0,0,0,,133333533622722933A33B33D33E33F22,15005033F01050033F6630F96556BOMAC9LCCB6CC67CBA|429,89,0,0,0,,111332,00002A0000A60001666A66666666666666666666666665|430,98,0,0,0,,133,02772667B11506566B5016660566756666666666666665|431,98,0,0,0,,123322,6665555055555070001A66667100076666A001A0001665|432,306,0,0,0,,111311511,000010166516650666506667CB666CG667C666D667B67A|433,0438,0,0,0,,322511632711932B11D22E32F33,6656661669NIIJA2CEK02CEA00CCA02JCA0IIF0IIF1660|434,06,0,0,0,,133233332,A020000A020602566676666666BC77CBBC7CC77BBC7CC5|435,0876,0,0,0,,133511621922D33E32,6656661867B8G6C6867C6666CA668HA67IC4CCC4CCAOCA"};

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
const $t=s=>s,LVK=['leicht','mittel','schwer'],SZ={klein:{w:7,s:3},mittel:{w:10,s:4},gross:{w:15,s:5},mega:{w:20,s:6}},hexN=s=>3*s*(s-1)+1;
const AUSWAHL={"7":["195,1,0,0,0,,133,1561666666666616601600100|134,1037,0,0,1,115191D1,332,010016016616662CC0DEA2CM0|55,27,0,0,0,,333,0100160166016016616660200|56,0217,0,0,1,3153B3D1,B22,01002C00DA0CCA2HH2CCC0400|69,108,0,0,2,1232,523,065076566B66660IF03I00IF0|81,47,0,0,0,11,312,0100160166166602000AA02C0|182,3,0,0,0,,122,0650110065105151066660100|58,27,0,0,0,13,330,0100550111065501600500CA0|75,0,0,0,0,,133,0100050666566516606151010|74,0,0,0,0,,133,0650650650160065006500660|77,103,0,0,3,133153,532,00001601CB1DIB7FH6D3B0000|88,21,0,0,0,,333,01500500550505CACCC2C2020|86,721,0,0,3,32,733,01000703II3IIIIIIFIIF0FF0|85,70,0,0,0,,321,01000A00CA02C02CC0CCA0CA0|90,192,0,0,3,1333,511,000166676766B6G66FG6F0IF0|89,210,0,0,3,133353,321,0650665CDCCHCH2DC02C00200|98,26,0,0,0,12,322,11101602CC0CCA0CA02C00200|110,50,0,0,0,11,332,065066566666662CC02C00200|107,57,0,0,0,,333,16606656016506C02ACCA0CA0|115,81,0,0,0,11,322,0001660CCCCCC2CCCCCC02C00|119,81,0,0,0,11,311,1660CCA2CC02C001000500650|239,82,0,0,0,12,322,6665CCA0CA00A001000501660|120,871,0,0,1,1331,711,010006001600660203III3II0|127,139,0,0,1,1131,522,00001601BB16666665I3F0000|132,039,0,0,2,123252,511,6666BBB77766666665I3F0000|124,8316,0,0,1,133391B1,D11,010016007501603683G6I0400|123,83,0,0,0,,320,01000500BA0C7AC12A0500BA0|139,937,0,0,1,11,111,5556666166077516606G51860|150,01,0,0,0,,111,000105151065566666BBB6665|145,07,0,0,0,11,322,6666161666516001001602CC0|148,38,0,0,0,,121,0000665767666616601600100|152,07,0,0,0,,311,0100160166066516616660200|153,0,0,0,0,,112,0650110065005001500500150|162,09,0,0,0,13,321,0650665166066506502C00200|164,918,0,0,2,1252,311,6115CCACDCCCICCCCACCA1010|167,97,0,0,0,,330,16510105051010160002A0020|174,97,0,0,0,12,332,666166666600A002000A00200|169,91,0,0,0,11,311,16606651660CCA16616660000|185,3,0,0,0,,123,0550665611666656551101010|186,1839,0,0,2,33537393D3,313,0100CCA2HH0CCA2OM0CCA0AA0|178,89,0,0,0,,122,06506651BB066516606651110|181,269,0,0,2,3152,313,01002C0CCCCHCHCCCCIIH2CC0|190,6087,0,0,1,33517191B1,F22,01000A00IF03I00IF03I04OO0|6,895,0,0,1,,111,101050510116666BB66G61660|7,095,0,0,3,,132,50065066666B6B68656650650|9,6,0,0,0,,133,5506601650666616605051010|10,7,0,0,0,,133,1501601166516606651010505|5,985,0,0,2,13,122,6016616666577518601600000|3,79,0,0,0,,111,6016666166177666666B61660|1,987,0,0,2,123352,322,6016CCBCCCCIDHCCCCCHC2CC0|15,281,0,0,1,1131,122,1561B6B66666668II56650000|13,597,0,0,3,,123,500666676766666GG66661660|47,9,0,0,0,,133,0660666666616656661010505|29,398,0,0,2,1232,532,0055005161166676666653IF0|32,39,0,0,0,,111,00001611666B6516651610000|30,20,0,0,0,13,333,0000160166166C667AA200000|35,19,0,0,0,,113,6016001166177616611110000|38,590,0,0,3,1353,721,60166B66HG56B507506B51010|39,70,0,0,0,12,323,165B512555B162602A67CCCC0|36,49,0,0,0,,111,06506651BB066566661115555|44,0,0,0,0,,133,6000500100066516605051010|57,0,0,0,0,,133,6001560116066606651010505|17,069,0,0,3,1353,333,0650D60C65015116656650650|21,86,0,0,0,,323,6502100050011616656650650|16,786,0,0,3,1353,532,60166667BC6C7B68656650FF0|53,28,0,0,0,,130,0160076016616566006500550|54,2,0,0,0,,133,6500600150066516656611050|59,270,0,0,1,113251,711,156166657550A002002A03II0|62,12,0,0,0,13,322,1110665166016022202C00200|65,802,0,0,2,1232,512,0550665075066505500F00IF0|67,2,0,0,0,,133,1561666166166615600500060|72,0,0,0,0,,132,5105160166166616601605105|70,09,0,0,0,12,111,1661666767666676767C61660|78,986,0,0,1,1151,311,06506650CA02C02DC0CCA0CA0|79,10,0,0,0,12,313,0100150065566667657C50CA0|384,83,0,0,0,11,311,060066566666660002222AAAA|91,70,0,0,0,13,333,006000A002A00C00CCCCA2CA0|92,20,0,0,0,13,323,61156650CA0CCA2CC0CCA0CA0|100,672,0,0,2,123252,311,06506656667IIHCCCB6661660|102,701,0,0,2,113252,322,6665CCA2HH02C00DA00A00200|104,1538,0,0,3,33527292B2D3,722,01002C02CC2CCC3NN0JJF0IF0|122,189,0,0,3,1353,530,06507C51BB07C516600F00300|149,031,0,0,2,123252,311,1560160CCCCIIHCDCCCHCCCCA|155,19,0,0,0,,322,0650665166066506500A00A00|157,70,0,0,0,12,311,6665CCA0CA00A00CA0CCA6665|165,93,0,0,0,11,121,06516666CB67766CB66660000|208,9,0,0,0,,122,5006111666666656550500000|211,80,0,0,0,11,322,1551660CCCCCC2CCACCCCCCA0|261,3,0,0,0,,121,1010615065016016616666665|428,20,0,0,0,13,321,601666666656652CC06651660|273,93,0,0,0,11,111,00000006566B6B65650000000|302,18,0,0,0,13,322,166166660165066016506C02A|293,7,0,0,0,,111,1010665101066510106651010|297,907,0,0,0,,311,06505051012CCCCDCCCHCCCCA|301,81,0,0,0,11,111,0001666767677667666660000|354,30,0,0,0,,330,06501600CA0A0A2020A0A0CA0|367,27,0,0,0,12,313,6016616166005001002C02CC0|393,973,0,0,0,31,313,1010110CCCCIIHDIICCCC2020|400,1,0,0,0,,130,0100160065011006505056015|405,7,0,0,0,,133,0650555510666651055550650|419,1,0,0,0,,111,6665505666550510105051010|427,970,0,0,1,52,311,5001000C2ACCCCDDDCCCCCCCA|434,76,0,0,0,,321,16605055007CCCCCCACCA2CC0|144,27,0,0,0,11,133,010016016606B567667C66CB5|374,2,0,0,0,,130,1601560006016015006010665|263,390,0,0,1,113151,322,00001600652CCCDDDACCA0000|299,970,0,0,2,123152,312,0650110CCCCHCHDCDCCCC0000|18,986,0,0,3,133351,533,065077518617C66CB56653FI0",""],"10":["195,18,0,0,0,,322,15015660667B66676666666661666506660016500060000000|134,1037,0,0,1,1132517291D1,322,00600016550666516665666662CCCA2ICOA2ICOA2CCOA2CCOA|55,27,0,0,0,,322,00600016500666001650066601666506660166656666600C00|56,0217,0,0,2,3252B2D2,B13,0060002CA00CHC002CA00CDC02DCCA0CCH02DCHACCCCC00O00|69,108,0,0,2,1232,532,01650066B01C6656C676666661666503IF003IF003IF00III0|81,47,0,0,0,13,333,006000666016665666665606100C0000C0020C0020C000CA00|182,3,0,0,0,,133,00600010500060006660006005060160606106051666501650|58,27,0,0,0,12,330,00600006051060510605106651660000600006000CCC002CA0|74,0,0,0,0,,130,01650065001600065000650006500066000165050666501660|77,103,0,0,3,133253,533,000000165006C6017CB56CIC67DIHB7D0HB7D0HB0000000000|88,21,0,0,0,,332,00660005600105001050050102C0CACCCCCCCCCC2C0CA00000|86,7218,0,0,1,,F21,00100007A0005003I3I0IIIIFJIIIFJIIIFIIIIF3III00I3F0|85,70,0,0,0,,322,001000050002C0002C000CCA02CCC0CCCCACCCCACCCCA0CCA0|90,192,0,0,1,1131,511,0000000000666666B76B66666G76B8I666I3G68F0III000000|89,210,0,0,1,113151,311,01650066602B67ACHCDCCCICCCHCDC2CHCA0CCH002CA000C00|110,50,0,0,0,12,322,01650066601666516665166650CCC00CCC002CA002CA000C00|107,5437,0,0,1,11315171,910,0666016B656668686066650166501B6B066L66694OOOK0OOO0|115,81,0,0,0,12,311,05100051000510000000CCCC0CCCCCCCCC2CCCCC2CCA00CC00|239,82,0,0,0,12,311,00000666662CCCA0CCC002CA000C0000600006000060006660|120,871,0,0,1,1132,721,00500006000065005660156656566600A00IIIII3IIIF0III0|127,139,0,0,2,123153,533,00000066501C7B01C7C56666666666666663F03F3F03F00000|132,0319,0,0,1,1131517191B1D1,D21,666667BC7B7BC7B66666IIIII66666666664K04K4K04K00000|124,8316,0,0,1,11315191B1,D22,00600016500165006C6006C60066603666FI666II165I00O00|123,83,0,0,0,,330,006000060000600026A00C6C02C6CACA62C00600026A00C0C0|139,937,0,0,1,1131,111,550116501666116666667666B7666B66I6668IG668IG668IG6|150,013,0,0,1,1151,121,0000050601606066165666666666667BI7B7BI7B6666600000|145,07,0,0,0,11,321,0666066666566615666116665016500060000600016500CCC0|148,38,0,0,0,,112,0000006660176B56B676666661666506660016500060000000|152,07,0,0,0,,311,006000165006660066600666006660166656666600C0000C00|153,0,0,0,0,,133,16500666006060066600165000150000600001600066500056|162,089,0,0,3,1333,722,0165006660176651B66516665066600165003IF003IF000I00|164,918,0,0,3,1353,313,1501562CA65CCC12CHCA2CHCA2CIHA2CCCA0CCC007CB015015|173,91,0,0,0,,330,5000160006160650606001650006002C0CAC20ACA20A2CC0CC|174,97,0,0,0,13,311,1666066665666661666000C0000C0000C0000C0000C0000C00|169,91,0,0,0,11,311,06660066600666006660066600CCC00CCC0666661666500000|185,3,0,0,0,,112,05010010500666015615666665666155011010500606000000|186,1839,0,0,2,315292B1D2,313,0060000C002CCCA2ICIA2ICIACCCCCCCCCC2OOOA2CCCA0C0C0|178,895,0,0,3,1253,122,0165006660166651C6C51C6C51666516I6516I651666511560|181,269,0,0,0,32,330,00150006000CCC02CCCACICICCICICCCCCCDDIHH2IIIA0CCC0|6,895,0,0,2,,110,0606006060060600606016665666666B67666I666666616665|7,095,0,0,2,1252,123,500016000666666666667B67B7B67B66I66666661666506660|9,6,0,0,0,,130,10505165011650116506066650666506665060150500505005|3,798,0,0,2,1252,133,600066666616665166656C6C66C6C66666668CG616I6506660|15,281,0,0,2,123352,110,150157B07B7B67B66666666668666G6III6166650666000000|13,5917,0,0,3,133393B3,522,6000666666166656B676666666III66JIN66III61666506660|47,39,0,0,0,,112,06660166656666676666666666166661666515155151561515|29,398,0,0,3,1333,533,00051000150660516656666667666566665II6603IIF000000|32,39,0,0,0,,133,000000160006651166666B6656666516666066510150000000|30,20,0,0,0,11,311,000000165006660166651667CB666C0CCC00C0C00C0C000000|35,19,0,0,0,,113,15015600065561166666076B01666556661066601105560006|38,509,0,0,1,113351,721,150156606667IB617IB506I6006I6017IB5160650501000000|36,49,0,0,0,13,123,0165006660166651C6C51C6C51666506660660665606105010|44,0,0,0,0,,122,15000660000600006000060000666006665060610606006060|21,86,0,0,0,,333,0650016600C060001600065000606506666066660166500660|17,2908,0,0,3,13335373,D30,016000665007650I665000OK40OOOO4OOOK4OOOK0OOO000FF0|16,780,0,0,2,1252,521,60006666667C6CB776BB7C6CB66I666666616665066600I0I0|59,270,0,0,3,133353,733,06060166656561661C6150C0100C0000C0002A0002A003IIIF|62,12,0,0,0,11,322,056100666006660066600165000C002AC2A2CCC002CA000C00|65,802,0,0,3,133352,530,015600666516CB506CB516CB5066650156000F003II0003I00|70,09,0,0,0,11,111,0666016665666666B6766B676666667666B6CCC61666506660|78,9836,0,0,2,125292D2,312,01650016500666002CA002IA002CA00CCC02CEMC2CCCC0CCC0|79,160,0,0,2,123351,722,005000060001605116551666566CB667CC66CIC61CIH50DIH0|384,83,0,0,0,12,312,01600066501666566666666660000020A20A20A020A2000000|92,20,0,0,0,13,311,0510501660066650065002CC00CCCA0CCCA0CCCA0CCCA02CC0|100,672,0,0,1,113151,311,06660166656666666666DIIIHCCCCCCCCCCDIIIH6666616665|102,701,0,0,1,113152,312,666667CCCB2DHCA2DHCA0CCH00CCC002HA002CA000C0000C00|104,1538,0,0,2,32527392B2D2,711,006000060002CA00CCC02CCCACCCCC3JINF3JINF0JIN00III0|149,031,0,0,1,113251,311,060601060506660CCCCCDIIIHCCICCCCICCCCICCCCICCCCCCC|155,189,0,0,0,,722,0165006660176651B6651666506660016500060000F0000300|157,780,0,0,2,113252,711,666662CCCA2IIIA0DIH002IA002IA00CIC02DIHA2IIIA66666|165,93,0,0,0,11,111,01650166656666667CB66C6C66B6766C6C667CB66666600000|211,860,0,0,2,123252,721,1565066660CCCCADDDCHDDDA2DDDA2DDDCHCCCCACCCA000000|273,93,0,0,0,11,133,0000000000166657C6CB7C6CB7C57B16065000000000000000|302,18,0,0,0,11,311,0666016665660666501665016650166501665016CA02CCA02C|297,907,0,0,3,1353,311,01650060600501005010CCCCCCCICCCCICCCCICCCCCCCCCCCC|301,81,0,0,0,11,111,00000666667666B6B676676B666C6666666666666666600000|354,380,0,0,3,1333,530,0165006B6001650006000III03F03F3F03F3F03F3I0IF03IF0|367,27,0,0,0,12,322,1506566166666651665000600006000060002CA00CCC02CCCA|393,9730,0,0,0,33B3,B22,050100105001650CCCCCDIIICDIIIEDIIICDIIIECCCCC0A020|400,1,0,0,0,,130,00600006000060001650010500165006060066601501565016|405,7,0,0,0,,122,01650056101060555611666666666655611106050561001650|427,970,0,0,1,113151,311,10500105001050010522CCCCCCCCCCDHIDHDHIDHCCCCCCCCCC|144,27,0,0,0,12,133,0060000600016500666006C6016C6517CB567CB66CCC66CCC6|263,390,0,0,2,123252,322,000000165006660066602CCCACCCCCDHIDH2CCCA0A0202000A|299,970,0,0,1,3151,311,0165001050CCCCCCHCDCCHCDCCHCDCCHCDCCHCDCCCCCC00000|53,28,0,0,0,,123,00165006B60066600665006505166066655166000660006150|75,0,0,0,0,,122,00600006000165066666166650666006660166651606510005|39,70,0,0,0,13,313,1665A6006251612550125561C5651C6006C1667A2CCCACCCC0|98,26,0,0,0,,322,0510501110016600CCC00CCC00CCC002CA002CA000C0000C00|167,937,0,0,3,133353,533,06600166506CC606CC606CC606CC6016650066I0000IF0003I|428,20,0,0,0,,111,15015660666666666C6616C650666006660066600666006660|119,81,0,0,0,12,311,066600CCC00CCC00CCC002CA00060000600006000165006660|10,79,0,0,0,,123,06000165016B50166606616655166501665015150100501006|5,958,0,0,3,,122,650167606B66666166651G6851666516C65066600165000000|1,987,0,0,1,133151,323,6000667CB66CCC62CCCACICICDICIHCCCCCCCICC2CCCA0CCC0|18,986,0,0,2,123252,511,0165006660076B006I601666567CB657CB107CB0066603I0IF|190,6087,0,0,2,33527292B2D3,F22,0060000C0000C0003IF003IF003IF003IF003IF04OOOK0OOO0|434,760,0,0,0,33,323,01650060601501510005CCCCCDDCHHDDCHHCCCCC2CCCA0CCC0|374,29,0,0,0,,133,066001B6501516000060006600660016000150061666506660|91,70,0,0,0,,333,000150002A0002C0002C000CC002CAA0CCACCCC02CCA00CA00","8,1,11315191B1D1,|14,0,,|18,1,1151,|37,0,,123|41,2,125292D2,|49,3,13335393B3D3,F33|57,0,11,321|63,3,133351,533|64,0,,122|96,2,123352,|97,1,1253,|113,2,123251,|114,3,13325392D3,|126,2,12315392B1D1,F33|129,1,11325191B2D1,|141,3,13335193B3D1,712|159,3,13,733|173,3,133353,733|169,0,,111|185,0,,120|189,1,113251,332|198,2,1232527392B2D2,|216,0,13,333|225,1,11315192D1,|249,3,1353,|256,0,12,|261,0,,111|257,3,1353,|269,0,13,311|279,0,13,333|293,0,,110|292,0,13,330|310,0,13,332|337,0,11,323|356,0,12,321|378,3,11325393B3D1,|391,0,,132|395,2,123252,|394,3,13,722|419,1,113152,712"],"15":["","0,1,113351,|2,1,113152,|1,3,123152,|3,1,1151,123|5,3,1353,322|6,3,13,332|7,1,1151,311|8,2,12325191B3D1,|9,3,1253,730|10,3,1353,723|11,2,1251,|12,0,12,|14,2,,112|16,1,11325191B2D1,|17,3,1331537293B3D3,F22|18,2,123252,|19,3,1353,722|20,3,1232517292B3D3,F30|22,0,,|24,0,11,|25,3,1253,733|26,1,123251,|27,1,11315291D1,|29,0,13,333|30,0,11,321|31,0,12,332|32,0,,111|33,0,,311|34,2,123152,|35,0,,113|36,2,,|37,0,,113|40,0,12,|41,2,335273B3D2,|42,2,133353,|43,0,11,|44,0,13,323|45,0,13,333|47,0,12,|46,2,12315292B3D2,|48,0,,123|50,2,1252,|49,3,13325393D3,F33|51,2,123253,|54,0,,112|52,3,133353,|53,0,,121|57,0,12,333|55,0,,311|56,2,12325292D2,F11|60,0,,321|58,0,,323|59,1,1252,711|63,2,123253,712|61,0,11,322|62,0,13,321|64,0,,122|65,2,123253,313|69,1,113251,711|67,0,,133|68,0,,121|71,3,1353,730|70,3,1353,311|73,0,,122|75,0,,111|77,3,1331537193B1D3,712|78,1,1153,520|80,0,,133|79,0,12,|81,3,13,722|83,2,113253,|85,0,,332|88,0,13,330|87,2,1231,|90,2,12315292B1D1,320|89,2,1252,312|91,0,13,|93,0,,|92,3,3353,|94,1,1153,|96,3,133253,|97,2,12,|99,0,13,322|98,0,13,|100,1,1132527191B2D1,|102,0,11,122|101,0,,|106,1,1151,|104,2,1251,|109,3,13335393B3D3,|105,0,13,133|112,3,13,733|110,2,133253,|115,3,1352,|113,1,113153,|119,0,12,322|114,3,13325393D3,|116,2,1151,311|122,3,1333537393B3D3,|118,1,113151,|125,2,12325192B1D2,|120,2,12315292B2D2,F11|121,1,1133527391B3D1,|128,2,12315372B3,F12|123,0,12,322|124,3,135393D3,723|127,1,11315191B1D1,F22|126,1,11325291B2D2,F33|135,1,11315191B1D1,F11|130,1,1132517292B1D2,|129,1,11325191B2D1,|138,1,113252,|133,2,13337393D3,F33|131,1,1151,723|141,3,1333517293B3D1,|136,1,1131517191B1D1,|134,3,1331537193B2D3,B22|144,1,1151,311|139,2,11315192B2D1,F11|137,3,13315393D3,311|147,0,,|142,3,13335393B2D3,B21|140,2,123252,|150,3,135393,|146,3,1333527293B3D3,|143,2,123251,|148,1,123251,722|145,2,133253,723|155,2,12,333|152,0,,111|156,0,11,130|151,3,1353,733|161,2,123253,|159,3,13,722|164,3,12335392B3D3,711|162,3,13,722|157,1,11315192B1D1,|167,0,13,323|165,0,11,|168,1,1131527291B1D3,|173,3,133353,733|176,0,13,332|166,1,115192,133|169,0,12,122|182,0,,122|172,1,113151,|180,0,,|185,0,,120|175,0,13,330|183,2,113252,|188,1,113252,|178,1,115191D1,332|186,1,11325391B2D3,D20|191,0,11,|181,2,1252,511|189,3,133153,311|194,2,12325292B2D2,|195,0,,132|199,0,12,|190,0,13,|198,1,11315191B1D1,|202,0,,133|200,0,12,|201,2,11325192B1D3,|209,0,,|212,3,133253,|217,1,1151,|220,0,11,333|223,2,11325291D1,F11|213,2,125191D1,F11|221,2,,|226,3,13,|216,0,13,330|224,1,123151,|229,3,11325291B2D2,|230,2,133152,|225,1,11325191B2D1,|233,3,135193D2,|236,1,113192B2D1,|243,3,133353,|241,2,133153,|249,3,1352,733|239,3,135393D3,B12|253,0,,|242,3,13537393B3,|256,0,12,|252,3,1253,|255,1,1132527292B2D2,|251,3,13335393D3,|261,0,,111|254,3,133352,720|257,2,11,720|263,2,1232527392B3D2,|270,1,1131517191B1D1,|269,0,13,320|273,1,1151,312|271,2,3292,F32|279,0,13,330|274,2,12315292B1D2,|278,0,12,|277,0,12,|281,1,113351,|285,1,113151,311|280,0,12,330|284,0,12,|288,1,1131527191B1D1,|283,3,1353,721|287,0,12,|290,3,1353,323|294,1,123152,|289,1,125292D3,|293,0,,110|297,3,1353,311|292,0,13,333|296,0,,130|299,3,1352,|298,1,1151,|302,0,11,311|305,3,133353,730|300,3,1333537393B2D3,F33|308,0,13,|307,1,1232517191B1D1,|310,0,12,312|306,1,123251,|312,1,113151,|311,0,,|309,2,11325291B2D2,732|315,1,11315191B1D1,|313,1,113251,|316,0,12,|321,0,12,|319,1,11325191B1D1,|317,0,11,|322,0,12,|325,0,,|330,2,123353,|323,1,1251,|326,0,13,|331,0,12,|329,1,113251,|336,3,3353,|334,2,1333527293B3D3,F11|332,2,1233527392B3D3,|339,0,12,322|337,2,12,721|342,3,13325393D3,|340,3,133253,|338,1,1151,|345,1,1151,|343,0,13,|341,0,11,|348,0,12,|346,3,13,|344,3,1353,|351,2,123151,|349,0,13,330|347,2,1253,|353,0,,|350,0,,|356,0,13,330|355,2,113351,|354,0,13,330|358,0,13,|357,1,1151,|362,0,12,|360,1,12315191B2D1,|365,0,13,|367,0,13,323|371,0,13,|366,0,13,|374,0,,330|376,1,1252,|379,2,1232527192B2D2,|378,3,1332537393B3D3,|382,1,11315191B2D1,|383,0,13,312|381,2,1352,|385,2,1252,|386,1,1151,311|391,0,,312|390,2,12325292B2D3,|395,2,1152,|394,2,1252,|393,0,13,|397,2,11315191D3,|400,0,13,333|399,3,1353,713|398,2,12325292,|403,2,1132517292B1D2,|401,0,11,|405,0,13,330|404,3,1333527293B3D2,|409,2,125292D2,|413,1,1152,|418,1,113151,|416,1,1131517192B1D1,|420,3,13335193B3D1,|419,1,113151,711|423,1,11315191B1D1,|427,1,11325191B1D1,711|433,3,1332537293B3D2,|428,0,12,311|434,0,13,311|431,1,1253,723|435,2,12325392B3D3,"],"20":["","0,1,113252,|2,1,113151,|1,3,133253,|3,1,1151,111|4,3,1352,311|5,2,1252,322|6,2,12,120|7,2,1252,333|8,1,11315291B1D1,|9,3,1353,730|10,3,1353,733|11,3,1353,|12,0,12,|13,0,12,|14,3,,133|15,1,1151,|16,2,1232527292B2D2,|17,2,1231527391B1D1,F22|18,2,1252,|19,3,133353,733|20,1,1232527292B2D3,F20|22,0,,|23,0,,|24,0,12,|25,2,1252,722|26,2,113252,|27,3,12315292B1D2,|28,0,,313|29,0,13,323|30,0,12,333|31,0,13,323|32,0,,111|33,0,,333|34,2,123252,|35,0,,122|36,2,,|37,0,,113|40,0,11,|41,2,135393D3,|42,2,133353,|43,0,12,|45,0,11,312|47,0,12,|46,1,12335292B2D2,|50,2,1152,732|49,3,13335393B3D3,F33|51,1,113353,721|54,0,,121|52,3,133353,|53,0,,132|57,0,13,330|55,0,12,322|56,2,12325392D3,712|60,0,,311|58,0,,311|59,3,1353,711|63,2,123253,530|61,0,12,322|62,0,12,312|66,2,1352,|64,0,,111|65,2,123152,313|69,1,113151,711|67,0,,133|68,0,,111|71,3,1353,720|70,1,1151,310|72,0,11,|74,0,,133|73,0,,122|75,0,,111|77,3,1331537193B1D3,723|76,0,,130|78,1,1153,|80,0,,133|79,0,13,|81,3,1353,721|83,2,123253,|82,2,123351,|86,0,,|84,0,12,|85,0,,333|88,0,13,330|87,2,1231,|90,2,12325292B2D2,721|89,2,1252,333|91,0,12,322|93,0,,|92,2,1253,732|94,3,1353,|96,3,133253,|95,0,13,|97,2,1252,322|99,0,13,333|98,0,13,321|100,1,1131517191B1D1,|102,0,12,133|101,0,,122|106,1,1151,|103,1,1152,|104,2,12325192B2D1,|109,3,1333537393B3D3,|112,2,12,723|108,2,1352,|110,3,133353,|115,3,1353,|113,1,113152,|119,0,11,322|114,1,12315192B1D1,|116,3,1353,310|118,2,123152,|125,3,12325191B1D1,|120,1,1231517191B1D1,F11|121,1,1132517391B2D1,|128,1,12315191B1D1,F32|123,0,13,322|124,3,135393D3,730|132,1,1131517191B1D1,|127,1,11325191B2D1,F22|126,1,11315191B2D1,F33|135,1,11315291B2D2,F11|130,1,1131517292B2D2,|129,2,12325392B3D2,|138,2,123152,|133,3,1333537393B3D3,F30|131,1,11325191D2,F11|141,2,1332537292B2D2,|136,1,1132517192B1D1,|134,1,1131517191B2D1,B21|144,2,1252,311|139,2,11325192B1D1,711|137,2,12325292B2D2,322|147,0,13,|142,3,13325392B1D2,B21|140,1,113151,|150,2,12325292,712|146,3,13527393B3D3,F10|143,1,113151,|148,1,123151,722|145,3,133352,711|155,3,13,732|152,0,,111|151,3,1353,733|161,3,133253,|159,2,12,722|164,3,133353,|162,3,13,733|157,2,12315292B1D2,722|165,0,11,|168,2,1131537292B1D2,|173,3,133353,733|176,0,13,321|166,2,1291,110|179,0,,|169,0,11,111|172,1,113153,|180,0,,|185,0,,120|175,0,13,333|183,3,1353,|188,2,123352,|178,3,135393D3,322|186,1,11325191B2D1,D33|191,0,11,|181,0,13,|189,2,123152,311|194,2,13335293B2D2,|192,3,1333537393B3D3,|196,3,133353,|187,2,13335392D3,|195,0,,122|199,0,12,|190,0,13,|198,1,11325191B2D1,|202,0,,133|200,0,12,|205,0,12,|197,0,11,|204,1,11335191B3D1,|201,1,12325291B1D3,|207,0,12,|210,3,13335393D3,|203,0,13,330|209,0,,322|214,2,1153,|212,3,1353,|217,3,1353,|215,1,113251,|220,0,11,332|211,1,1251,|223,2,125292D2,F11|213,2,1251,311|221,0,,|226,3,1353,|216,0,13,330|224,2,123152,313|229,1,11315291B1D2,|219,1,11,|227,2,125393D3,|222,3,133353,|230,2,123252,|225,1,1232517191D1,|233,1,11335291B3D2,|228,1,11325292B2D2,|236,2,1232527392B3D2,|240,3,13335293B3D2,|243,3,133353,730|241,2,133153,|249,2,1152,722|239,3,135393D3,B23|253,0,,|242,3,1132537392B2D1,|256,0,13,|252,2,1253,|248,0,,|255,2,1132517292B1D2,F11|251,3,12325392D3,|261,0,,311|254,3,133353,723|257,3,1353,720|268,3,13325393B2D3,|263,2,1131527292B3D1,|270,1,1131517191B1D1,|269,0,13,330|273,1,113251,322|276,0,,|271,2,3352,F12|279,0,13,330|274,1,11315191B1D1,|278,0,13,|277,0,11,|281,1,1151,|285,1,113151,311|280,0,13,333|284,0,12,|288,1,1131517191B1D1,|283,0,13,322|287,0,13,|290,3,1353,330|294,1,113151,|289,2,12325292,|293,0,,110|297,2,1252,311|292,0,12,311|296,0,,133|299,1,1152,|298,2,123252,|302,0,12,311|301,0,11,111|305,3,133353,733|300,3,1333537293B3D3,F33|308,0,12,333|303,0,12,|307,1,1131517291B1D1,|310,0,12,311|306,1,113153,|312,1,113151,|311,0,,122|309,1,11325191B2D1,722|315,1,11315191B1D1,|313,1,3151,|316,0,12,321|321,0,13,|319,3,13325391B2D2,|324,3,133393B3,|322,0,12,|320,3,1332537393B2D2,|325,0,,312|330,2,133353,|323,2,113152,|328,3,1333537393B3D3,|326,0,13,323|331,0,11,|329,1,113151,733|336,3,3353,|334,1,1231527291B1D1,F11|332,2,12325292B3D2,|339,0,12,323|337,2,,711|342,3,13325393D3,|340,3,133353,|338,3,133353,|345,1,1151,|343,0,13,132|341,0,13,|348,0,11,|346,2,12,333|344,3,1353,|351,2,123252,720|349,0,13,330|347,3,1353,|353,0,,122|350,0,,112|356,0,13,330|355,1,123352,|354,0,13,|359,0,11,|358,0,13,|357,1,1151,|362,0,13,|361,3,13325393D3,|360,1,1131517191B2D1,|365,0,13,|367,0,12,311|371,0,13,|366,0,13,|370,1,1151,|374,0,,323|373,0,13,|376,3,53,|379,2,12325291B1D1,|380,0,,|378,3,1333537393B3D3,|382,1,123251,|383,0,11,313|381,1,1251,|385,1,1151,|386,2,1252,321|384,3,13325393D3,|389,1,1131517291B1D1,|392,1,1131517191B1D1,|391,0,,312|390,3,13335393D3,|395,2,1252,|394,2,123252,|393,0,12,|397,1,11325292D2,|400,0,13,332|399,2,1253,722|398,1,11315191D1,|403,1,1131537391B1D3,|402,0,12,311|401,0,11,|404,2,1232517292B2D1,|409,1,1151,313|412,2,1253,|411,0,,|415,3,133153,|414,0,13,|413,1,113151,|418,1,113151,|416,2,1232517291B1D1,|421,2,1231527192B1D3,|420,3,13335193B3D1,|419,1,113251,711|423,1,11315191B1D1,|427,1,11315191B1D1,711|422,2,1231527292B2D2,|425,0,,|433,3,1132537392B3D3,|428,0,11,311|432,3,1353,|434,0,11,311|431,3,1353,733|435,3,13325392B3D2,"],"h3":["65,80,0,0,0,,111,5561761555|76,3,0,0,0,,111,6561111565|107,57,0,0,0,,311,666656CCCA|356,18,0,0,0,,333,670B01A265|343,98,0,0,0,,311,6606215165|55,27,0,0,0,,333,1060656620|195,1,0,0,0,,111,5665651510|69,18,0,0,0,,311,6666662ACA|120,81,0,0,0,,322,515160CCCA|157,70,0,0,0,,333,65C0202A65|74,0,0,0,0,,123,6651506065|185,3,0,0,0,,111,5666116655|7,0,0,0,0,,111,5666116665|208,9,0,0,0,,133,5666665100|367,27,0,0,0,,322,5665102ACA|302,18,0,0,0,,333,66665651AA|150,0,0,0,0,,133,0106566665|32,3,0,0,0,,112,0156666100|285,07,0,0,0,,322,116666A2AA|110,50,0,0,0,,333,1166662A20|81,47,0,0,0,,322,1166660AC0","21,0,,121|44,0,,322|54,0,,122|62,0,,321|145,0,,322|174,0,,333|235,0,,311"],"h4":["195,1,0,0,0,,122,5161666566516516060|107,57,0,0,0,,322,66666516506C0CCCCCA|356,18,0,0,0,,333,66A0B006001501A0B65|70,0,0,0,0,,111,6666615666656150665|343,98,0,0,0,,313,665062A62C15C150665|185,3,0,0,0,,111,5166615666666655605|7,0,0,0,0,,132,5161666655666661665|32,3,0,0,0,,132,0065666616566665500|208,9,0,0,0,,122,5155666666656105000|181,26,0,0,0,,331,15CCCCCCAACCCCA0CCA|285,07,0,0,0,,311,15161666666C0CA0C0A|69,18,0,0,0,,311,156666666660C02C0C0|150,0,0,0,0,,113,0055615666666666500","6,0,,311|9,0,,713|19,0,,122|21,0,,311|30,0,,333|35,0,,111|44,0,,333|45,0,,311|49,0,,711|54,0,,111|55,0,,122|56,0,,322|59,0,,721|62,0,,311|65,0,,313|74,0,,123|76,0,,122|81,0,,122|88,0,,322|112,0,,122|116,0,,122|119,0,,333|120,0,,F33|145,0,,711|157,0,,711|162,0,,311|171,0,,733|173,0,,722|174,0,,323|182,0,,133|189,0,,312|235,0,,F11|255,0,,F21|292,0,,133|293,0,,131|297,0,,511|302,0,,311|354,0,,333|367,0,,333|402,0,,322"],"h5":["195,1,0,0,0,,122,1516166166666166606660665165160|70,0,0,0,0,,112,6666666666156666661656506666665|7,0,0,0,0,,122,5065166666156616166666616666665|181,26,0,0,0,,313,050152CCCC2ACC2C2CCCCC002C0CCCA","9,0,,711|10,0,,733|17,0,,F11|19,0,,733|21,0,,333|28,0,,132|30,0,,333|35,0,,111|44,0,,333|45,0,,332|49,0,,733|53,0,,132|54,0,,133|55,0,,322|56,0,,311|57,0,,313|58,0,,112|59,0,,711|61,0,,311|62,0,,311|65,0,,532|71,0,,722|74,0,,122|76,0,,112|77,0,,713|81,0,,133|88,0,,332|112,0,,313|116,0,,311|119,0,,321|120,0,,F11|131,0,,713|145,0,,711|148,0,,722|150,0,,311|157,0,,721|159,0,,121|162,0,,711|173,0,,723|174,0,,333|182,0,,133|185,0,,111|189,0,,511|190,0,,333|202,0,,132|216,0,,311|249,0,,311|255,0,,F21|261,0,,111|269,0,,311|271,0,,333|273,0,,722|290,0,,311|292,0,,133|293,0,,111|297,0,,313|302,0,,322|343,0,,122|354,0,,333|356,0,,322|363,0,,122|367,0,,333|374,0,,112|386,0,,721|400,0,,332|405,0,,333|419,0,,722|434,0,,321"],"h6":["","6,0,,311|10,0,,723|17,0,,F33|19,0,,722|20,0,,F33|21,0,,333|28,0,,132|30,0,,332|33,0,,322|35,0,,113|37,0,,122|44,0,,323|45,0,,322|48,0,,122|49,0,,722|53,0,,122|54,0,,133|55,0,,311|56,0,,721|57,0,,332|58,0,,132|59,0,,733|61,0,,333|62,0,,311|65,0,,522|71,0,,323|74,0,,121|76,0,,123|77,0,,732|81,0,,132|88,0,,323|112,0,,711|116,0,,132|119,0,,311|120,0,,F11|127,0,,F11|131,0,,722|137,0,,F21|145,0,,711|146,0,,F12|148,0,,711|150,0,,313|157,0,,711|159,0,,333|160,0,,733|162,0,,711|173,0,,722|174,0,,333|182,0,,133|185,0,,111|189,0,,311|190,0,,333|202,0,,132|239,0,,B32|244,0,,521|255,0,,F11|261,0,,311|269,0,,333|271,0,,322|273,0,,313|290,0,,711|292,0,,122|293,0,,111|297,0,,511|302,0,,321|310,0,,311|343,0,,111|349,0,,322|354,0,,332|356,0,,311|363,0,,113|367,0,,332|374,0,,333|378,0,,D11|386,0,,721|394,0,,711|399,0,,713|400,0,,322|405,0,,333|419,0,,722|434,0,,333"]};
const HEX={},hexG=s=>HEX[s]=HEX[s]||NG.hex(s),SQ={},linesOf=p=>p.hex?hexG(p.hex).L:SQ[p.w+"x"+p.h]=SQ[p.w+"x"+p.h]||NG.square(p.w,p.h);
const PAL=["sand","rot","gruen","blau","lila","rosa","orange","braun","hell","grau"];
const A64="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_",BK={};
const levZ=t=>(t.match(/../g)||[]).map(q=>[A64.indexOf(q[0]),+q[1]]),levM=t=>(t.match(/.../g)||[]).map(q=>[A64.indexOf(q[0]),+q[1],+q[2]]);
function bank(k){if(BK[k])return BK[k];const[neu,alt]=AUSWAHL[k].map(t=>t?t.split("|").map(r=>r.split(",")):[]),B=new Map(alt.length?BANK[k].split("|").map(r=>{const a=r.split(",");return[a[0],a]}):[]),
  mk=(a,b,z,m)=>({id:+a[0],pal:a[1],x:+a[2],y:+a[3],bunt:+b,zwei:levZ(z),mono:levM(m),c:a[7]});
  return BK[k]=[...neu.map(a=>mk(a,a[4],a[5],a[6])),...alt.map(q=>mk(B.get(q[0]),q[1],q[2],q[3]))]}
const cellsOf=(e,n)=>{const v=[];for(const c of e.c){const q=A64.indexOf(c);v.push(q/5|0,q%5)}v.length=n;return v};
function pick(L,r,avoid){if(!avoid.length)return L[Math.floor(r()*L.length)];const at=new Map(avoid.map((x,i)=>[x,i+1]));let f=L.filter(e=>!at.has(e.id));
  if(!f.length)f=L.slice().sort((a,b)=>at.get(a.id)-at.get(b.id)).slice(0,Math.ceil(L.length/4));return f[Math.floor(r()*f.length)]}
function generate(m,z,lv,r,avoid){const wa=m==="waben",s=SZ[z],B=bank(wa?"h"+s.s:String(s.w)),n=wa?hexN(s.s):s.w*s.w,l=LVK.indexOf(lv)+1;
  for(let t=0;t<30;t++){
    // which grades of the stock belong to the level: gaps and fog make a picture harder by themselves
    const g=m==="luecke"||m==="nebel"?[[1],[1,2],[2,3]][l-1]:m==="mosaik"?[1,2,3]:[l],ix=m==="frei"?2:1;
    const L=B.filter(e=>m==="bunt"?e.bunt===l:(m==="zwei"?e.zwei:e.mono).some(q=>g.includes(q[ix])));if(!L.length)return null;
    const e=pick(L,r,avoid||[]),c=cellsOf(e,n),p={mode:m,w:wa?0:s.w,h:wa?0:s.w,hex:wa?s.s:0,k:1,id:e.id,x:e.x,y:e.y};
    if(m==="bunt"){p.k=e.pal.length;p.pal=[...e.pal].map(i=>PAL[i]);p.v=c}
    else if(m==="zwei"){const q=e.zwei.filter(q=>q[1]===l),b=q[Math.floor(r()*q.length)][0],cn=[0,0,0,0,0];c.forEach(x=>cn[x]++);
      p.k=2;p.v=c.map(x=>x?(b>>(x-1)&1?1:2):0);p.pal=[1,0].map(o=>{let j=-1;for(let i=0;i<e.pal.length;i++)if((b>>i&1)===o&&(j<0||cn[i+1]>cn[j+1]))j=i;return PAL[e.pal[j]]})}
    else{const q=e.mono.filter(q=>g.includes(q[ix])),b=q[Math.floor(r()*q.length)][0];p.v=c.map(x=>x&&b>>(x-1)&1?1:0)}
    if(m==="mosaik"){const o=NG.mosaic(p.v,p.w,p.h,[.72,.56,.4][l-1],r);if(!o)continue;p.mos=o.cl;return p}
    const q=NG.make(linesOf(p),p.v,p.k,m==="frei"?{free:true}:{});if(m==="frei")p.free=true;
    if(m==="luecke")NG.gaps(q,[.15,.3,.5][l-1],r);
    if(m==="nebel"){NG.fog(q,p.w,p.h,r);const more=[.35,.15,0][l-1];p.seen=q.L.map((_,i)=>i).filter(i=>q.vis.includes(i)||r()<more)}
    p.cl=q.cl;return p}
  return null}

return{generate,NG,NAMES:typeof NAMES==='undefined'?[]:NAMES}}};
