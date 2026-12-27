// makes src/motive-auswahl.js. Usage: node mk.js   (hand.txt, keep.txt; core and stock from the repo)
const fs=require('fs'),vm=require('vm'),D=process.env.HJ||'/home/user/denkart-games/hanjie/',A64="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_",COL='yrgbvponwk';
const c={};vm.createContext(c);vm.runInContext(fs.readFileSync(D+'src/hanjie-core.js','utf8')+fs.readFileSync(D+'motive-1.js','utf8')+';this.NG=NG;this.B=BANK;this.N=NAMES',c);const{NG,B:BANK,N:NAMES}=c;
let L,n;const board=k=>{const x=k[0]==='h'?NG.hex(+k[1]):null;L=x?x.L:NG.square(+k,+k);n=x?x.C.length:k*k;deg=x?6:4;const at=x&&new Map(x.C.map((c,i)=>[c.join(),i]));NB=[...Array(n).keys()].map(i=>x?[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]].map(([a,b])=>at.get([x.C[i][0]+a,x.C[i][1]+b].join())).filter(j=>j!==undefined):[i%k?i-1:-1,(i+1)%k?i+1:-1,i-k,i+ +k].filter(j=>j>=0&&j<n))};
// how hard: all lines at once per round; w = sum over rounds of 1/(share of lines that help). 0 = not solvable without guessing
function rate(v,k,free){const p=NG.make(L,v,k,{free}),m=new Array(n).fill((2<<k)-1);let r=0,w=0,left=n;for(;left;){r++;const t=m.slice();let h=0;for(let i=0;i<L.length;i++){const l=L[i],a=l.map(c=>m[c]);if(a.every(NG.one))continue;const o=NG.line(a,p.cl[i],free);let ch=0;l.forEach((c,j)=>{if(o[j]!==a[j]){t[c]&=o[j];ch=1}});h+=ch}
  if(!h)return 0;left=0;for(let c=0;c<n;c++){m[c]=t[c];if(!NG.one(m[c]))left++}w+=Math.min(6,L.length/h/2)}return Math.round((r+w)*10)}
// cells of the motif left empty that can be reached from outside the motif: such a picture looks chopped off
let NB;const cut=(v,w)=>{const seen=new Set(),q=[];for(let i=0;i<n;i++)if(!w[i]&&(NB[i].length<deg||!v[i])){q.push(i);seen.add(i)}while(q.length)for(const j of NB[q.pop()])if(!w[j]&&!seen.has(j)){seen.add(j);q.push(j)}return[...seen].filter(i=>v[i]).length};let deg;
const OPEN=new Set([77,134,139,142,144,285]); // open at the bottom by nature: rainbow, doors and entrances
const hand={},keep={},plus={};let k;for(const z of fs.readFileSync(__dirname+'/hand.txt','utf8').split('\n')){if(!z||z[0]==='#')continue;if(z[0]==='@'){k=z.slice(1);continue}const[id,ho,g]=z.split(' ');(hand[k]=hand[k]||[]).push({id:+id,ho,g})}
for(const z of fs.readFileSync(__dirname+'/keep.txt','utf8').split('\n')){if(!z||z[0]==='#')continue;const[a,...i]=z.split(' ');(a[0]==='+'?plus:keep)[a.replace('+','')]=new Set(i.map(Number))}
const out={},view={};for(const k of['7','10','15','20','h3','h4','h5','h6']){board(k);const hex=k[0]==='h',E=[];
  for(const{id,ho,g}of hand[k]||[]){const s=g.replace(/\//g,'');if(s.length!==n||!NAMES[id]){console.log('SIZE',k,id,NAMES[id],s.length,g.split('/').map(x=>x.length).join());continue}
    const cs=[...new Set(s.replace(/\./g,''))];if(cs.length>4||cs.some(q=>!COL.includes(q))){console.log('COLOURS',k,id,cs.join(''));continue}
    const v=[...s].map(q=>cs.indexOf(q)+1),K=cs.length,full=(1<<K)-1;let b=full;for(const q of ho)if(q!=='-')b&=~(1<<cs.indexOf(q));
    const wh=v.map(x=>x&&b>>(x-1)&1?1:0),q=cut(v,wh);if(q&&!OPEN.has(id))console.log('open hole, drawn',k,id,NAMES[id],q);E.push({id,neu:1,pal:cs.map(q=>COL.indexOf(q)).join(''),v,K,masks:[b],zw:!hex})}
  const seen=JSON.parse(fs.readFileSync('/tmp/ng/m/ok_'+k+'.json'));const have=new Set(E.map(e=>e.id));
  if(k!=='7')BANK[k].split('|').forEach(r=>{const a=r.split(','),id=+a[0],ok=keep[k].has(id),cp=plus[k]&&plus[k].has(id);if(!ok&&!cp)return;const v=[];for(const q of a[7]){const x=A64.indexOf(q);v.push(x/5|0,x%5)}v.length=n;const K=a[1].length;
    let best=null;if(ok)for(const b of seen[id]||[]){const w=v.map(x=>x&&b>>(x-1)&1?1:0),gone=v.filter((x,i)=>x&&!w[i]).length;if(!OPEN.has(id)&&cut(v,w))continue;if(!best||gone>best[1])best=[b,gone]}if(ok&&!best&&!cp)console.log('no mask',k,id,NAMES[id]);
    E.push({id,pal:a[1],v,K,masks:best?[best[0]]:[],zw:!hex})});
  for(const e of E){e.mono=e.masks.map(b=>{const w=e.v.map(x=>x&&b>>(x-1)&1?1:0);return[b,rate(w,1),rate(w,1,1),w]}).filter(q=>{if(!q[1])console.log('UNSOLVED mono',k,e.id,NAMES[e.id]);return q[1]});e.zwei=[];e.bunt=0;
    if(e.zw&&e.K>1){for(let b=1;b<(1<<e.K)-1;b+=2){const w=e.v.map(x=>x?(b>>(x-1)&1?1:2):0),s1=w.filter(x=>x===1).length,s2=w.filter(x=>x===2).length;if(Math.min(s1,s2)<(s1+s2)*.1)continue;const r=rate(w,2);if(r)e.zwei.push([b,r])}if(e.K>2)e.bunt=rate(e.v,e.K)}}
  const T=f=>{const a=E.flatMap(f).filter(x=>x).sort((a,b)=>a-b);return[a[Math.floor(a.length*.34)],a[Math.floor(a.length*.67)]]},lv=(r,t)=>!r?0:r<=t[0]?1:r<=t[1]?2:3,tb=T(e=>[e.bunt]),tz=T(e=>e.zwei.map(q=>q[1])),tm=T(e=>e.mono.map(q=>q[1])),tf=T(e=>e.mono.map(q=>q[2])),cnt={mono:[0,0,0,0],frei:[0,0,0,0],zwei:[0,0,0,0],bunt:[0,0,0,0]};
  const neu=[],alt=[];for(const e of E){const b=lv(e.bunt,tb);cnt.bunt[b]++;const z=e.zwei.map(q=>{const l=lv(q[1],tz);return A64[q[0]]+l}).join('');new Set(e.zwei.map(q=>lv(q[1],tz))).forEach(l=>cnt.zwei[l]++);const m=e.mono.map(q=>{const l=lv(q[1],tm),f=lv(q[2],tf);cnt.mono[l]++;cnt.frei[f]++;return A64[q[0]]+l+f}).join('');
    if(e.neu){let q='';for(let i=0;i<n;i+=2)q+=A64[e.v[i]*5+(e.v[i+1]||0)];neu.push([e.id,e.pal,0,0,b,z,m,q].join(','))}else alt.push([e.id,b,z,m].join(','))}
  out[k]=[neu.join('|'),alt.join('|')];view[k]=E.map(e=>({id:e.id,name:NAMES[e.id],pal:e.pal,v:e.v,neu:e.neu,w:e.mono[0]&&e.mono[0][3]}));
  console.log(k,'drawn',neu.length,'chosen',alt.length,'| motifs',new Set(E.map(e=>e.id)).size,'| levels',Object.entries(cnt).map(([a,q])=>a+' '+q.slice(1).join('/')+(a==='mono'||a==='frei'?'':' (0: '+q[0]+')')).join(', '))}
fs.writeFileSync('/tmp/ng/n/view.json',JSON.stringify(view));
fs.writeFileSync(D+'src/motive-auswahl.js','// Made by motive/auswahl/mk.js: pictures that can be recognised while playing (Jo, 2026-12-27).\n// Per board: [drawn by hand, in the format of BANK in motive-1.js ; chosen from BANK: "motif,level Bunt,Zwei Farben,one colour"]\nconst AUSWAHL='+JSON.stringify(out)+';\n');
