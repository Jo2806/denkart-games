// The book: paper, layouts, order of the pages, drawing of every page and the sheets for the printer. All lengths in mm.
const PAPIER={A4:[210,297],A5:[148,210],Letter:[215.9,279.4]},HALB={A4:[148.5,210],Letter:[139.7,215.9]};
const LVW={leicht:"leicht",mittel:"mittel",schwer:"schwer"},LVS=["leicht","mittel","schwer"];
// Page of a book: size, margins (i inner, a outer), top and bottom of the room for puzzles, scale of the cells.
// The A5 page is the one of Jo's Brücken Generator: narrow margins, a title bar at the top with the page number, the number of a puzzle below its frame.
function format(B){const half=B.art==="heft"||B.art==="blatt"&&B.zwei,[w,h]=half?HALB[B.papier]||HALB.A4:PAPIER[B.papier],big=B.gross&&!half&&B.papier!=="A5"?1.4:1,small=w<160;
  const buch=B.art==="buch",i=small?(buch?14.5:8.5):buch?20:big>1?14:17,a=small?7.5:big>1?12:buch?13:17,u=w-i-a,f=big>1?1.42:small?1:1.12,k=Math.min(big,u/124.6);
  return{w,h,i,a,u,k,big,f,top:small?23.5:big>1?32:28,bot:small?5:big>1?6.5:10,kopf:small?11:big>1?15:14,half}}
const lueckeY=F=>F.w<160?2:4; // least room between a label and the next frame
// Combinations that are too rare or take too long
function geht(g,v,z,lv){if(g==="hanjie"&&v==="bunt"&&(z==="k"||z==="m"&&lv!=="schwer"))return false;if(z==="x"){if(g==="kakuro")return lv!=="leicht"&&["classic","diag","par","gt"].includes(v);if(g==="bruecken"&&["drei","kreuz","gross"].includes(v))return lv==="leicht";if(g==="to"&&v==="hex")return lv==="leicht"}
  if(g==="bruecken"&&v==="diag"&&(z==="g"||z==="m"))return lv==="leicht";return true}
// ---- Layouts: rows of puzzle sizes that fit on a page. All puzzles of a game have the same cell size.
const CAP=5.2;
function fuss(F,g,v,z){const s=SPIELE[g].sz(v)[z];if(s==null)return null;const[w,h]=SPIELE[g].foot(v,s),c=SPIELE[g].c*F.k;return[w*c,h*c]}
const LC=new Map();
function layouts(F,g,v,lv){const key=[F.w,F.k,F.i,g,v,lv].join();if(LC.has(key))return LC.get(key);
  const H=F.h-F.top-F.bot,U=F.u+.4,cp=CAP*F.f,gx=6*F.f,gy=lueckeY(F),Z=[],out=[];
  for(const z of ZK){const f=fuss(F,g,v,z);if(!f||!geht(g,v,z,lv||"mittel")||f[0]>U||f[1]+cp>H)continue;Z.push({z,w:f[0],h:f[1],c:Math.min(4,Math.floor((U+gx)/(f[0]+gx))),r:Math.min(5,Math.floor((H+gy)/(f[1]+cp+gy)))})}
  const add=(rows,x={})=>{const id=(x.st?"~":"")+rows.join("/");if(rows.length>6||rows.join("").length>12)return;if(!out.some(o=>o.id===id)){let area=0,n=0;for(const r of rows)for(const c of r){const q=Z.find(o=>o.z===c);area+=q.w*(q.h+cp);n++}out.push({id,rows,n,fill:area/(U*H),st:!!x.st,mix:new Set(rows.join("")).size>1})}};
  for(const q of Z)add(Array(q.r).fill(q.z.repeat(q.c)));
  // one big puzzle and a row of smaller ones
  for(let a=Z.length-1;a>0;a--)for(let b=a-1;b>=0;b--){const A=Z[a],D=Z[b],ha=A.h+cp,hb=D.h+cp;for(let na=1;na<=A.r;na++){const nb=Math.min(3,Math.floor((H-na*(ha+gy)+gy)/(hb+gy)));if(nb<1)continue;const ra=Array(na).fill(A.z.repeat(A.c)),rb=D.z.repeat(D.c);add([...ra,...Array(nb).fill(rb)]);if(nb===2)add([rb,...ra,rb])}}
  // one narrow column: left and right in turn
  for(const q of Z)if(q.c===1&&q.r>1&&U-q.w>.16*U)add(Array(q.r).fill(q.z),{st:1});
  // a smaller one above, a larger one below, to the left and to the right
  for(const a of Z)for(const b of Z)if(ZK.indexOf(a.z)<ZK.indexOf(b.z)&&b.c===1&&a.h+b.h+2*cp+gy<=H)add([a.z,b.z],{st:1});
  // fewer puzzles, more air
  for(const q of Z)if(q.c>1&&q.r===1&&q.w>U*.42)add([q.z]);
  if(!out.length&&lv!=="mittel")return layouts(F,g,v,"mittel");
  LC.set(key,out);return out}
// Does a layout put together by hand fit?
function passt(F,g,v,rows){const cp=CAP*F.f,gy=lueckeY(F);let y=-gy;for(const r of rows){const f=fuss(F,g,v,r[0]);if(!f||[...r].some(z=>z!==r[0])||f[0]*r.length+3*F.f*(r.length-1)>F.u+.4)return false;y+=f[1]+cp+gy}return rows.length>0&&y<=F.h-F.top-F.bot}
// The layout of the same kind that fits best on another page (other paper, other variant)
function aehnlich(F,g,v,lv,id){const L=layouts(F,g,v,lv);if(!L.length)return null;if(L.some(l=>l.id===id))return id;const V=s=>{const a=[0,0,0,0,0];for(const c of s.replace(/[~/]/g,""))a[ZK.indexOf(c)]++;const n=a.reduce((x,y)=>x+y,0)||1;return a.map(x=>x/n)},a=V(id);let b=null,d=9;for(const l of L){const q=V(l.id).reduce((s,x,i)=>s+Math.abs(x-a[i]),0)-l.fill*.3;if(q<d){d=q;b=l.id}}return b}
// Position of every puzzle of a layout: [{z,x,y,w,h}], x and y from the corner of the room
// rechts: a right-hand page. Layouts with puzzles in turn are mirrored on the two pages of a spread
function plaetze(F,g,v,L,rechts){const H=F.h-F.top-F.bot,cp=CAP*F.f,rows=L.rows.map(r=>[...r].map(z=>({z,f:fuss(F,g,v,z)}))),hs=rows.map(r=>r[0].f[1]+cp),free=H-hs.reduce((a,b)=>a+b,0),n=rows.length,gap=n>1?Math.min(free/(n-1),(n===2?17:15)*F.f):0,rest=Math.max(0,free-gap*(n-1));let y=n===1?rest*.42:rest*.42;const out=[];
  rows.forEach((r,j)=>{const w=r[0].f[0],n=r.length,fr=F.u-w*n;let x,dx=0;if(n===1){const e=Math.min(6*F.f,fr/2);x=L.st?((j%2===0)!==!!rechts?e:fr-e):fr/2}else{dx=fr/(n+1);x=dx;if(dx<6*F.f){dx=fr/(n-1);x=0;if(dx>5*F.f){x=(dx-5*F.f)/2*(n-1)/ (n+1);dx=(fr-2*x)/(n-1)}}}
    for(const q of r){out.push({z:q.z,x,y,w:q.f[0],h:q.f[1]});x+=w+dx}y+=hs[j]+gap});return out}
// ---- What is on a page: jobs for the generator
const jobKey=j=>[j.g,j.v,j.z,j.lv,j.s].join("|");
const jobs=S=>{let i=0;return S.lay.replace("~","").split("/").join("").split("").map(z=>({g:S.g,v:S.v,z,lv:S.lv,s:1212*S.s+101*i++}))};
// ---- The plan made by the app -------------------------------------------------
const mix=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let PID=1;const pid=()=>"p"+(PID++)+Math.floor(Math.random()*1e5).toString(36);
const cfgOf=(B,g)=>B.je[g]||(B.je[g]={});
function varAuswahl(B,g,r){const c=cfgOf(B,g);if(c.v&&c.v.length)return c.v;const all=vars(g);if(B.arten==="klassik")return["classic"];const rest=mix(all.filter(v=>v!=="classic"),r);return B.arten==="bunt"?["classic",...rest]:["classic",...rest.slice(0,2)]}
const WUNSCH={klein:"nk",mittel:"m",gross:"gx"};
function layoutWahl(F,B,g,v,lv,r,last){let L=layouts(F,g,v,lv);const c=cfgOf(B,g);if(!L.length)return null;
  if(c.z&&c.z.length){const q=L.filter(l=>l.rows.join("").split("").every(z=>c.z.includes(z)));if(q.length)L=q}
  else if(WUNSCH[B.groesse]){// the wished size: pages with nothing else, or the ones that come closest
    const W=WUNSCH[B.groesse],ab=l=>{const a=l.rows.join("").split("");return a.reduce((s,z)=>s+Math.min(...[...W].map(w=>Math.abs(ZK.indexOf(z)-ZK.indexOf(w)))),0)/a.length},d=Math.min(...L.map(ab));L=L.filter(l=>ab(l)<=d+.01)}
  for(const m of[.62,.5,.4]){const q=L.filter(l=>l.fill>m);if(q.length>1||m===.4&&q.length){L=q;break}}
  const wt=l=>{let w=l.fill*l.fill;const big=l.rows.join("").split("").reduce((a,z)=>a+ZK.indexOf(z),0)/l.n;w*=lv==="leicht"?1.7-big*.45:lv==="schwer"?.7+big*.35:1.1;if(l.mix)w*=1.15;if(/x/.test(l.id))w*=.45;if(l.id===last)w*=.25;return Math.max(.03,w)};
  const W=L.map(wt),sum=W.reduce((a,b)=>a+b,0);let q=r()*sum;for(let i=0;i<L.length;i++)if((q-=W[i])<0)return L[i].id;return L[0].id}
function stufe(B,g,i,n,r,gi){const m=cfgOf(B,g).lv||B.stufe;if(LVS.includes(m))return m;if(m==="steigend"&&n<3)return LVS[(gi+i)%3];if(m==="steigend")return LVS[Math.min(2,Math.floor(i*3/Math.max(1,n)))];return LVS[Math.floor(r()*3)]}
// n puzzle pages, shared out among the games in their order
function verteile(B,n){const G=B.spiele,fix=G.map(g=>cfgOf(B,g).n||0),open=G.filter((_,i)=>!fix[i]).length;let rest=n-fix.reduce((a,b)=>a+b,0);const out=fix.slice();if(open){const base=Math.max(0,Math.floor(rest/open));let ex=Math.max(0,rest-base*open);G.forEach((g,i)=>{if(!fix[i]){out[i]=base+(ex>0?1:0);ex--}})}return out}
function plane(B,n){const F=format(B),r=rngOf(B.wurf*7919+13),N=verteile(B,n),out=[];
  B.spiele.forEach((g,gi)=>{const m=N[gi],rr=rngOf(B.wurf*7919+gi*331+HASH(g));if(!m)return;const V=varAuswahl(B,g,rr).filter(v=>layouts(F,g,v,"mittel").length),order=vars(g).filter(v=>V.includes(v)),take=V.slice(0,Math.max(1,m)),use=order.filter(v=>take.includes(v));
    if(!use.length)return;let last="",k=0;use.forEach((v,vi)=>{const c=Math.floor(m/use.length)+(vi<m%use.length?1:0);for(let i=0;i<c;i++){const lv=stufe(B,g,c>2?i:k,c>2?c:m,rr,gi);k++;const lay=layoutWahl(F,B,g,v,lv,rr,last);last=lay;out.push({id:pid(),g,v,lv,lay,s:1+Math.floor(rr()*9e5)})}})});
  return out}
function HASH(s){let h=7;for(const c of s)h=Math.imul(h,31)+c.charCodeAt(0)|0;return h>>>1}
// ---- Rules as a flowing text ------------------------------------------------
const BSP={sudoku:"k",kakuro:"k",skyline:"k",michi:"k",kakurasu:"k",bruecken:"k",slitherlink:"k",senro:"k",schiffe:"k",hanjie:"k",akari:"k",tentai:"k",kagami:"k",denki:"k",to:"k",kazu:"k"};
const bspJob=g=>({g,v:"classic",z:"k",lv:"leicht",s:4242});
function regelFluss(B,F){const z=3.05*F.f*(F.big>1?1.13:1),lh=1.45,E=[],used=new Map();for(const s of B.seiten){if(!used.has(s.g))used.set(s.g,[]);const a=used.get(s.g);if(!a.includes(s.v))a.push(s.v)}
  const bw=F.u*(F.w<160?.27:.22);
  for(const[g,vs]of used){const D=SPIELE[g],f=D.foot("classic",D.sz("classic").k),bh=bw*f[1]/f[0],tw=F.u-bw-6*F.f,P=D.base.map(t=>wrap(t,z,tw)),n=P.reduce((a,l)=>a+l.length,0),th=n*z*lh+(P.length-1)*z*.35,h=9.5*F.f+Math.max(th,bh)+3;
    E.push({h,keep:1,f(G,y){G.tx(0,y+4.2*F.f,D.n,5*F.f,{a:"s",b:1});let yy=y+9.5*F.f+z*.8;for(const L of P){for(const l of L){G.tx(0,yy,l,z,{a:"s",base:1});yy+=z*lh}yy+=z*.35}},bsp:{g,x:F.u-bw,dy:9.5*F.f-1,w:bw,h:bh}});
    for(const v of vs)if(v!=="classic"){const n=VARI[g].v[v],nw=TW(n.n+"  ",z,"B"),L=wrap(n.r,z,F.u-1,"R");
        // the name stands in front of the first line, so the first line is shorter
        const words=n.r.split(" "),first=[];let w=nw;while(words.length&&w+TW((first.length?" ":"")+words[0],z)<=F.u-.5){w+=TW((first.length?" ":"")+words[0],z);first.push(words.shift())}const R=words.length?wrap(words.join(" "),z,F.u-.5):[];
        E.push({h:(1+R.length)*z*lh+z*.5,f(G,y){G.tx(0,y+z,n.n,z,{a:"s",b:1,base:1});G.tx(nw,y+z,first.join(" "),z,{a:"s",base:1});R.forEach((l,i)=>G.tx(0,y+z+(i+1)*z*lh,l,z,{a:"s",base:1}))}})}
    E.push({h:5*F.f,gap:1})}
  E.forEach((e,i)=>{if(e.keep){e.all=0;for(let k=i;k<E.length&&!E[k].gap;k++)e.all+=E[k].h}});
  // break into pages
  const H=F.h-F.top-F.bot-3,out=[];let page=[],y=0;for(const e of E){if(e.gap){if(y)y+=e.h;continue}if((y+e.h>H||e.keep&&y+e.all>H&&e.all<=H)&&page.length){out.push(page);page=[];y=0}page.push({y,e});y+=e.h}if(page.length)out.push(page);return out}
// ---- Contents page -----------------------------------------------------------
function inhaltListe(B,P){const R=[];let last=null;P.forEach((p,i)=>{if(p.t==="regeln"&&!R.some(r=>r.k==="regeln"))R.push({k:"regeln",n:"So geht’s",s:i+1});if(p.t==="raetsel"){const S=p.s;if(!last||last.g!==S.g){last={k:"spiel",g:S.g,n:SPIELE[S.g].n,s:i+1,v:[]};R.push(last)}const v=last.v[last.v.length-1];if(!v||v.v!==S.v)last.v.push({v:S.v,n:VARI[S.g].v[S.v].n,s:i+1})}if(p.t==="loesung"&&!R.some(r=>r.k==="loesung"))R.push({k:"loesung",n:"Lösungen",s:i+1})});return R}
function inhaltFluss(B,F,P){const z=3*F.f,E=[];for(const r of inhaltListe(B,P)){const t=(r.v||[]).map(v=>v.n+" "+v.s),L=[];let l="",w=F.u-14*F.f;for(const q of t){const n=l?l+"   "+q:q;if(l&&TW(n,z)>w){L.push(l);l=q}else l=n}if(l&&r.v&&!(r.v.length===1&&r.v[0].v==="classic"))L.push(l);E.push({r,L,h:(6.6+(L.length?.4:0))*F.f+L.length*z*1.45+1.6*F.f})}
  const H=F.h-F.top-F.bot-2,out=[],T=E.reduce((a,e)=>a+e.h,0);if(T>H&&T<H*1.25)E.forEach(e=>e.h*=H/T*.999); // a few lines too many: closer together instead of a second page
  let page=[],y=0;for(const e of E){if(y+e.h>H&&page.length){out.push(page);page=[];y=0}page.push({y,e});y+=e.h}if(page.length)out.push(page);return out.length?out:[[]]}
// ---- Order of all pages. Pads a booklet to a multiple of 4, a book to an even number ---------------------
const PROL=4;
function aufbau(B){const F=format(B),o=B.opt,P=[];if(o.cover)P.push({t:"cover"});
  const toc=o.inhalt?1:0;let nt=toc;const make=nt=>{const P=[];if(o.cover)P.push({t:"cover"});for(let i=0;i<nt;i++)P.push({t:"inhalt",i});if(o.regeln&&B.seiten.length)regelFluss(B,F).forEach((r,i)=>P.push({t:"regeln",r,i}));
      let nr=1;const L=[];for(const s of B.seiten){const p={t:"raetsel",s,nr};nr+=s.lay.replace(/[~/]/g,"").length;P.push(p);L.push(p)}
      if(o.loesung)for(let i=0;i<L.length;i+=PROL){const q={t:"loesung",it:L.slice(i,i+PROL)};P.push(q);const n=P.length;q.it.forEach(p=>p.ls=n)}
      const end=o.rueck&&o.cover?1:0;if(B.art==="heft")while((P.length+end)%4)P.push({t:"notiz"});else if(B.art==="buch"&&end&&o.duplex&&P.length%2===0)P.push({t:"notiz"}); // printed on both sides, the back cover must lie outside
      if(end)P.push({t:"rueck"});return P};
  let A=make(nt);if(toc){for(let k=0;k<3;k++){const n=inhaltFluss(B,F,A).length;if(n===nt)break;nt=n;A=make(nt)}}
  let i=0;A.forEach((p,k)=>{p.n=k+1;if(p.t==="raetsel")p.idx=i++});return A}
// As many puzzle pages as fit into the wanted number of pages
function auto(B){const seq=[];let best=null;const t=B.umfang;let lo=1,hi=t;const at=n=>{B.seiten=plane(B,n);return aufbau(B)};
  while(lo<hi){const m=lo+hi+1>>1,A=at(m);A.length<=t?lo=m:hi=m-1}let A=at(lo);for(let k=0;k<4;k++){const n=A.filter(p=>p.t==="notiz").length;if(!n)break;const C=at(lo+1);if(C.length<=t){lo++;A=C}else{A=at(lo);break}}
  return A}
// ---- Colours and cover ---------------------------------------------------------
const FARBEN={anthrazit:{n:"Anthrazit",a:"#1d1e20",b:"#2b2c2f",c:"#c9b17a",t:"#f1ede4"},titan:{n:"Titan",a:"#3a3f45",b:"#4c525a",c:"#d5dbe2",t:"#ffffff"},saphir:{n:"Saphir",a:"#142640",b:"#1f3a5f",c:"#8fbbe8",t:"#f2f6fb"},smaragd:{n:"Smaragd",a:"#0f2e27",b:"#1a463b",c:"#8fd0b2",t:"#f0f7f3"},amethyst:{n:"Amethyst",a:"#2b1d3d",b:"#40305a",c:"#c5a6ea",t:"#f7f3fc"},petrol:{n:"Petrol",a:"#0c3238",b:"#164a52",c:"#7fd0d6",t:"#eef8f9"},espresso:{n:"Espresso",a:"#2e2018",b:"#463226",c:"#dcb48a",t:"#fbf5ef"},rubin:{n:"Rubin",a:"#3c1420",b:"#581f30",c:"#ec9fae",t:"#fdf3f5"}};
const mixc=(a,b,t)=>{const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),x=p(a),y=p(b);return"#"+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,"0")).join("")};
function farbe(B){const F=FARBEN[B.cover.farbe]||FARBEN.anthrazit;if(!B.cover.hell)return F;return{n:F.n,a:"#ffffff",b:mixc(F.a,"#ffffff",.9),c:mixc(F.a,F.c,.45),t:F.a}}
const MOTIVE={linien:"Rundweg",inseln:"Brücken",raster:"Raster",stadt:"Hochhäuser",kosmos:"Kosmos",mosaik:"Mosaik",schlicht:"Schlicht"};
// A random closed loop on a lattice, the edge of a grown area
function schleife(w,h,r){const S=new Set(),k=(x,y)=>y*w+x,inn=(x,y)=>x>=0&&y>=0&&x<w&&y<h;S.add(k(w>>1,h>>1));
  const ok=(x,y)=>{const n=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]].map(([a,b])=>inn(x+a,y+b)&&S.has(k(x+a,y+b))?1:0);let ch=0;for(let i=0;i<8;i++)if(n[i]!==n[(i+1)%8])ch++;return ch===2&&(n[0]+n[2]+n[4]+n[6])===1};
  let C=[];for(let t=0;t<w*h*26&&S.size<w*h*.56;t++){const x=Math.floor(r()*w),y=Math.floor(r()*h);if(!S.has(k(x,y))&&ok(x,y))S.add(k(x,y))}
  const E=new Map(),ad=(a,b)=>{E.set(a,(E.get(a)||[]).concat([b]));E.set(b,(E.get(b)||[]).concat([a]))},W=w+1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(S.has(k(x,y))){const has=(a,b)=>inn(a,b)&&S.has(k(a,b));if(!has(x,y-1))ad(y*W+x,y*W+x+1);if(!has(x,y+1))ad((y+1)*W+x,(y+1)*W+x+1);if(!has(x-1,y))ad(y*W+x,(y+1)*W+x);if(!has(x+1,y))ad(y*W+x+1,(y+1)*W+x+1)}
  const s=[...E.keys()][0];let p=-1,c=s;const P=[];do{P.push([c%W,c/W|0]);const n=E.get(c).find(v=>v!==p);p=c;c=n}while(c!==s&&P.length<9999);return P}
// Motif in a room x,y,w,h
function motiv(G,m,C,x,y,w,h,seed){const r=rngOf(seed*13+5),ln2=mixc(C.b,C.c,.25);
  if(m==="linien"){const n=11,q=w/(n+.4),k=Math.floor(h/q-.4),dot=mixc(C.b,C.c,.45);x+=q*.2;y+=(h-k*q)/2;for(let j=0;j<=k;j++)for(let i=0;i<=n;i++)G.ci(x+i*q,y+j*q,q*.045,{f:dot});const P=schleife(n,k,r).map(([a,b])=>[x+a*q,y+b*q]);G.po(P,{s:mixc(C.a,C.c,.35),w:q*.34});G.po(P,{s:C.c,w:q*.13})}
  else if(m==="inseln"){const n=9,q=w/(n-1+.8),k=Math.floor(h/q-.8)+1,oy=y+(h-(k-1)*q)/2,oc=new Map(),I=[],L=[],key=(a,b)=>b*n+a;const free=(a,b)=>a>=0&&b>=0&&a<n&&b<k&&!oc.has(key(a,b));I.push([4,k>>1]);oc.set(key(4,k>>1),1);
      for(let t=0;t<900&&I.length<n*k*.32;t++){const[a,b]=I[Math.floor(r()*I.length)],[dx,dy]=[[1,0],[0,1],[-1,0],[0,-1]][Math.floor(r()*4)],l=2+Math.floor(r()*3);let ok=true;for(let i=1;i<=l;i++)if(!free(a+dx*i,b+dy*i))ok=false;const e=[a+dx*l,b+dy*l];if(!ok||[[1,0],[0,1],[-1,0],[0,-1]].some(([u,v])=>oc.get(key(e[0]+u,e[1]+v))===1&&e[0]+u>=0&&e[0]+u<n))continue;for(let i=1;i<l;i++)oc.set(key(a+dx*i,b+dy*i),2);oc.set(key(...e),1);I.push(e);L.push([a,b,...e,1+Math.floor(r()*2)])}
      const cn=new Map(),X=a=>x+(a+.4)*q,Y=b=>oy+b*q;for(const[a,b,c,d,v]of L){for(const o of v===2?[-.1,.1]:[0]){const hz=b===d;G.ln(X(a)+(hz?0:o*q),Y(b)+(hz?o*q:0),X(c)+(hz?0:o*q),Y(d)+(hz?o*q:0),q*.045,C.c)}cn.set(key(a,b),(cn.get(key(a,b))||0)+v);cn.set(key(c,d),(cn.get(key(c,d))||0)+v)}
      I.forEach(([a,b],i)=>{const g=i%5===0;G.ci(X(a),Y(b),q*.36,{f:g?C.c:C.a,s:C.c,w:q*.05});G.tx(X(a),Y(b),String(cn.get(key(a,b))||1),q*.42,{b:1,c:g?C.a:C.c})})}
  else if(m==="raster"){const n=9,q=(w-.6)/n,k=Math.floor((h-.6)/q),Z=Math.floor(r()*9);x+=.3;y+=.3;for(let j=0;j<k;j++)for(let i=0;i<n;i++){const t=r();if(t<.13)G.re(x+i*q,y+j*q,q,q,{f:mixc(C.a,C.c,.18+.5*r())});else if(t<.17)G.re(x+i*q,y+j*q,q,q,{f:C.c});if(t>.42&&t<.8){G.tx(x+(i+.5)*q,y+(j+.5)*q,String(1+(i*4+(j/3|0)+j*3+Z+i/3|0)%9),q*.56,{c:t>.66?C.c:mixc(C.a,C.t,.62),b:t>.66})}}
      for(let i=0;i<=n;i++)G.ln(x+i*q,y,x+i*q,y+k*q,i%3?.18:.6,i%3?ln2:C.c);for(let j=0;j<=k;j++)G.ln(x,y+j*q,x+n*q,y+j*q,j%3?.18:.6,j%3?ln2:C.c)}
  else if(m==="stadt"){const n=9,q=w/n;for(const L of[0,1,2]){const c=[mixc(C.a,C.c,.14),mixc(C.a,C.c,.34),C.c][L];for(let i=-(L%2)*.5;i<n;i++){const t=(L?[.62,.36][L-1]:.92)*(.55+.45*r())*h,X=x+Math.max(0,i*q)+.35,W=Math.min(x+w,x+(i+1)*q)-X-.35;if(W<2)continue;G.re(X,y+h-t,W,t,{f:c});const u=W/3.6,win=L===2?C.a:mixc(c,C.c,.35);for(let b=y+h-t+u*1.1;b<y+h-u*1.6;b+=u*1.9)for(let a=0;a<2;a++)if(r()<.72)G.re(X+W*.18+a*W*.36,b,W*.26,u*.95,{f:win})}}
      G.ci(x+w*.78,y+h*.1,w*.075,{f:mixc(C.a,C.c,.5)})}
  else if(m==="kosmos"){const cx=x+w*.5,cy=y+h*.52,R=Math.min(w*.62,h*.55);for(let i=0;i<70;i++)G.ci(x+r()*w,y+r()*h,.12+r()*.38,{f:mixc(C.a,C.t,.35+r()*.5)});for(let i=1;i<=5;i++){const q=R*i/5;G.clip(x,y,w,h,()=>G.ci(cx,cy,q,{s:mixc(C.a,C.c,.3+.09*i),w:i===3?.55:.25,d:i%2?null:[1.6,1.4]}));const a=r()*6.28,z=[2.1,3.2,2.4,5,3.4][i-1]*w/110;const px=cx+q*Math.cos(a),py=cy+q*Math.sin(a);if(px>x+z&&px<x+w-z&&py>y+z&&py<y+h-z){G.ci(px,py,z,{f:i%2?C.c:mixc(C.a,C.c,.55)});if(i===4)G.po(Array.from({length:40},(_,k)=>{const t=k*Math.PI/20;return[px+z*1.75*Math.cos(t)*.94-z*.55*Math.sin(t)*.34,py+z*1.75*Math.cos(t)*.34+z*.55*Math.sin(t)*.94]}),{s:C.t,w:.35})}}
      G.ci(cx,cy,w*.055,{f:C.c})}
  else if(m==="mosaik"){const n=7,q=w/n,k=Math.floor(h/q+.05),T=[C.b,mixc(C.a,C.c,.2),mixc(C.a,C.c,.42),mixc(C.a,C.c,.7),C.c];for(let j=0;j<k;j++)for(let i=0;i<n;i++){const X=x+i*q,Y=y+j*q,t=Math.floor(r()*5),a=T[Math.floor(r()*r()*5)],b=T[Math.floor(r()*r()*5)];if(t===0){G.re(X,Y,q,q,{f:a});G.ci(X+q/2,Y+q/2,q*.3,{f:b===a?C.c:b})}else if(t===1){G.po([[X,Y],[X+q,Y],[X,Y+q]],{f:a});G.po([[X+q,Y],[X+q,Y+q],[X,Y+q]],{f:b})}else if(t===2){G.po([[X,Y],[X+q,Y],[X+q,Y+q]],{f:a});G.po([[X,Y],[X+q,Y+q],[X,Y+q]],{f:b})}else if(t===3){G.re(X,Y,q,q,{f:a});const A=Math.floor(r()*4),cx=X+(A&1)*q,cy=Y+(A>>1)*q,P=[[cx,cy]];for(let e=0;e<=12;e++){const u=e*Math.PI/24;P.push([cx+(A&1?-1:1)*q*Math.cos(u),cy+(A>>1?-1:1)*q*Math.sin(u)])}G.po(P,{f:b})}else{G.re(X,Y,q,q,{f:a});G.po([[X+q/2,Y],[X+q,Y+q/2],[X+q/2,Y+q],[X,Y+q/2]],{f:b})}}}
  else{const cx=x+w/2,cy=y+h/2,R=Math.min(w,h)*.3;for(let i=0;i<9;i++){const q=R*(1-i*.105);G.po([[cx,cy-q],[cx+q,cy],[cx,cy+q],[cx-q,cy]],{s:i%2?mixc(C.a,C.c,.4):C.c,w:i?.3:.6})}G.po([[cx,cy-R*.09],[cx+R*.09,cy],[cx,cy+R*.09],[cx-R*.09,cy]],{f:C.c})}}
// ---- One page ------------------------------------------------------------------
const titelZ=(t,w,z0,n)=>{let z=z0;for(;;z*=.94){const L=wrap(t,z,w,"B");if(L.length<=n&&L.every(l=>TW(l,z,"B")<=w)||z<4)return[z,L]}};
// Title bar of a page: game and variant at the binding side, the page number large at the outer edge, a line below
function kopf(G,F,x,rechts,nr,t1,t2,sub,ref){const f=F.f,y=F.kopf,R=x+F.u,Z0=6.4*f,wn=nr==null?0:TW(String(nr),Z0,"B")+8*f,w1=TW(t1,Z0,"B"),w2=t2?TW(t2,Z0)+2.4*f:0,q=Math.min(1,(F.u-wn)/(w1+w2)),z=Z0*q,x0=rechts?x:R-(w1+w2)*q,g="#4a4a4a";
  G.tx(x0,y,t1,z,{a:"s",b:1,base:1});if(t2)G.tx(x0+(w1+2.4*f)*q,y,t2,z,{a:"s",base:1,c:g});if(nr!=null)G.tx(rechts?R:x,y,String(nr),Z0,{a:rechts?"e":"s",b:1,base:1});
  const wr=ref?TW(ref,3*f,"B")+6*f:0;if(sub){const zs=3*f*Math.min(1,(F.u-wr)/TW(sub,3*f));G.tx(rechts?x:R,y+5*f,sub,zs,{a:rechts?"s":"e",base:1,c:g})}if(ref)G.tx(rechts?R:x,y+5*f,ref,3*f,{a:rechts?"e":"s",b:1,base:1});
  G.ln(x,y+7.4*f,R,y+7.4*f,.35,INK)}
// get(job): the puzzle or null while it is still being made
// A right-hand page, with the margin for binding on its left. Printed on one side only, every page is one
const rechteSeite=(B,i)=>B.art==="blatt"||B.art==="buch"&&!B.opt.duplex||i%2===0;
function seite(G,B,P,i,get){const F=format(B),p=P[i],o=B.opt,rechts=rechteSeite(B,i),x=rechts?F.i:F.a,C=farbe(B),f=F.f,W=F.w,H=F.h;
  if(p.t==="cover"){G.re(0,0,W,H,{f:C.a});const m=W*.085,[z,L]=titelZ(B.cover.titel||"Rätselbuch",W-2*m,W*.135,3);let y=m+z*.8;L.forEach((l,k)=>G.tx(m,y+k*z*1.04,l,z,{a:"s",b:1,base:1,c:C.t}));y+=(L.length-1)*z*1.04;if(B.cover.unter){const q=wrap(B.cover.unter,W*.04,W-2*m);q.slice(0,2).forEach((l,k)=>G.tx(m,y+W*(.066+k*.05),l,W*.04,{a:"s",base:1,c:C.c}));y+=W*(.066+(Math.min(2,q.length)-1)*.05)}
    const my=y+W*.075,mh=H-my-(B.cover.motiv==="stadt"?0:H*.085)-(B.cover.motiv==="stadt"?H*.0:0),full=B.cover.motiv==="stadt",mx=full?0:m;const foot=H-m*.72;
    G.clip(mx,my,W-2*mx,full?mh:mh,()=>motiv(G,B.cover.motiv,C,mx,my,W-2*mx,mh,B.cover.s));
    const fc=full?C.a:C.t;if(full)G.re(0,H-H*.07,W,H*.07,{f:C.c});G.tx(m,foot,B.cover.name||"",W*.034,{a:"s",base:1,c:fc,b:1});if(B.cover.band)G.tx(W-m,foot,"Band "+B.cover.band,W*.034,{a:"e",base:1,c:fc,b:1});return}
  if(p.t==="rueck"){G.re(0,0,W,H,{f:C.a});const m=W*.085,s=new Map();P.forEach(q=>{if(q.t==="raetsel")s.set(q.s.g,(s.get(q.s.g)||0)+q.s.lay.replace(/[~/]/g,"").length)});let y=m+W*.045;const n=[...s.values()].reduce((a,b)=>a+b,0),z=W*.047;
    G.tx(m,y,n+" Rätsel, "+s.size+(s.size===1?" Spiel":" Spiele"),z*1.25,{a:"s",b:1,base:1,c:C.t});y+=z*1.9;const zz=Math.min(z*.86,H*.4/s.size/1.6);for(const[g,k]of s){G.po([[m+zz*.3,y-zz*.65],[m+zz*.6,y-zz*.35],[m+zz*.3,y-zz*.05],[m,y-zz*.35]],{f:C.c});G.tx(m+zz*1.2,y,SPIELE[g].n,zz,{a:"s",base:1,c:C.t});G.tx(W-m,y,String(k),zz,{a:"e",base:1,c:C.c});y+=zz*1.6}
    const my=Math.max(y+z*.6,H*.55),full=B.cover.motiv==="stadt",mx=full?0:m;G.clip(mx,my,W-2*mx,H-my-(full?0:H*.085),()=>motiv(G,B.cover.motiv,C,mx,my,W-2*mx,H-my-(full?0:H*.085),B.cover.s+77));if(full)G.re(0,H-H*.07,W,H*.07,{f:C.c});G.tx(m,H-m*.72,"Selbst gemacht mit Logitopia",W*.03,{a:"s",base:1,c:full?C.a:C.c});return}
  const K=(a,b,c,d)=>kopf(G,F,x,rechts,p.n,a,b,c,d);
  if(o.perf&&B.art==="buch"){const X=rechts?8:W-8;G.ln(X,0,X,H,.12,"#9a9a9a",[1.6,1.4])}
  if(o.loch&&B.art==="buch"){const X=rechts?(o.perf?12.5:10):W-(o.perf?12.5:10);for(const d of[-40,40]){G.ci(X,H/2+d,.5,{s:"#b0b0b0",w:.1});G.ln(X-1.6,H/2+d,X+1.6,H/2+d,.1,"#c4c4c4");G.ln(X,H/2+d-1.6,X,H/2+d+1.6,.1,"#c4c4c4")}}
  if(p.t==="inhalt"){K("Inhalt");const L=inhaltFluss(B,F,P)[p.i]||[];for(const{y,e}of L){const Y=F.top+y+3.4*f,z=3.9*f,r=e.r,w=TW(r.n,z,"B");G.tx(x,Y,r.n,z,{a:"s",b:1,base:1});G.tx(x+F.u,Y,String(r.s),z,{a:"e",b:1,base:1});G.ln(x+w+2.5,Y-.3,x+F.u-TW(String(r.s),z,"B")-2.5,Y-.3,.14,"#9a9a9a",[.14,1.3]);e.L.forEach((l,k)=>G.tx(x,Y+(5*f)+k*3*f*1.45,l,3*f,{a:"s",base:1,c:"#555555"}))}return}
  if(p.t==="regeln"){K("So geht’s");for(const{y,e}of p.r){G.at(x,F.top+y,()=>{e.f(G,0);if(e.bsp){const b=e.bsp,j=bspJob(b.g),q=get(j),D=SPIELE[b.g],s=D.sz("classic").k,ft=D.foot("classic",s);G.at(b.x,b.dy,()=>{if(q)D.draw(G,q,1,"classic",s);else leer(G,ft)},b.w/ft[0])}})}return}
  if(p.t==="notiz"){K("Notizen");const q=5;for(let a=0;a<=Math.floor(F.u/q);a++)for(let b=0;b<=Math.floor((H-F.top-F.bot)/q);b++)G.ci(x+(F.u%q)/2+a*q,F.top+b*q,.16,{f:"#b5b5b5"});return}
  if(p.t==="raetsel"){const s=p.s,V=VARI[s.g].v[s.v];K(SPIELE[s.g].n,V.n,s.v==="classic"?"":V.d,p.ls?"Lösung auf Seite "+p.ls:"");raetselFeld(G,F,x,F.top,p,get,0,rechts);return}
  if(p.t==="loesung"){K("Lösungen",p.it.length>1?"Seite "+p.it[0].n+" bis "+p.it[p.it.length-1].n:"Seite "+p.it[0].n);const gx=6*f,gy=9*f,R=H-F.top-F.bot,cw=(F.u-gx)/2,ch=(R-gy)/2+2;p.it.forEach((q,k)=>{const X=x+(k%2)*(cw+gx),Y=F.top-1.5*f+(k>>1)*(ch+gy-4),s=q.s,D=SPIELE[s.g];
        G.tx(X,Y+3*f,"Seite "+q.n,3*f,{a:"s",b:1,base:1});const nm=D.n+" "+(s.v==="classic"?"":VARI[s.g].v[s.v].n),w=TW("Seite "+q.n,3*f,"B")+2*f,zz=Math.min(2.7*f,2.7*f*(cw-w)/TW(nm,2.7*f));G.tx(X+w,Y+3*f,nm,zz,{a:"s",base:1,c:"#555555"});G.ln(X,Y+4.6*f,X+cw,Y+4.6*f,.15,"#8b8b8b");
        // the page in small, cut to the puzzles on it
        const F2=F,L=layoutVon(F,s),re=rechteSeite(B,q.n-1),pl=plaetze(F2,s.g,s.v,L,re),x0=Math.min(...pl.map(a=>a.x)),y0=Math.min(...pl.map(a=>a.y)),x1=Math.max(...pl.map(a=>a.x+a.w)),y1=Math.max(...pl.map(a=>a.y+a.h))+CAP*f,av=ch-8*f,sc=Math.min(cw/(x1-x0),av/(y1-y0),.62);
        G.at(X+(cw-(x1-x0)*sc)/2-x0*sc,Y+6.4*f-y0*sc,()=>raetselFeld(G,F2,0,0,q,get,1,re),sc)})}}
const layoutVon=(F,s)=>layouts(F,s.g,s.v,s.lv).find(l=>l.id===s.lay)||{id:s.lay,st:s.lay[0]==="~",rows:s.lay.replace("~","").split("/"),n:s.lay.replace(/[~/]/g,"").length};
const leer=(G,ft)=>{G.re(0,0,ft[0],ft[1],{f:"#f3f3f3",r:.2})};
function raetselFeld(G,F,x,y,p,get,sol,rechts){const s=p.s,D=SPIELE[s.g],L=layoutVon(F,s),J=jobs(s),c=D.c*F.k,f=F.f*(sol?1.2:1);plaetze(F,s.g,s.v,L,rechts).forEach((q,k)=>{const sz=D.sz(s.v)[q.z],pz=get(J[k]),X=x+q.x+(D.li?D.li(s.v,sz)*c:0),Y=y+q.y+q.h+3.9*f,r=1.35*f,l=LVN[s.lv];
    // below the frame: diamond (empty, half, full), number, level
    const P=[[X+.5+r,Y-1.1*f-r],[X+.5+2*r,Y-1.1*f],[X+.5+r,Y-1.1*f+r],[X+.5,Y-1.1*f]];if(l===2)G.po([P[3],P[1],P[2]],{f:INK});G.po(P,{f:l===3?INK:0,s:INK,w:.22});
    const n=String(p.nr+k);G.tx(X+4.6*f,Y,n,3*f,{a:"s",b:1,base:1});if(!sol)G.tx(X+4.6*f+TW(n,3*f,"B")+1.6*f,Y,LVW[s.lv],2.7*f,{a:"s",base:1,c:"#666666"});
    G.at(x+q.x,y+q.y,()=>{pz?D.draw(G,pz,sol,s.v,sz):leer(G,D.foot(s.v,sz))},c)})}
// All puzzles that a list of pages needs
function braucht(B,P,i){const p=P[i];if(!p)return[];if(p.t==="raetsel")return jobs(p.s);if(p.t==="loesung")return p.it.flatMap(q=>jobs(q.s));if(p.t==="regeln")return p.r.filter(q=>q.e.bsp).map(q=>bspJob(q.e.bsp.g));return[]}
// ---- Sheets for the printer -----------------------------------------------------
function bogen(B,P,ops){const F=format(B),o=B.opt,n=P.length,S=[];
  if(B.art==="heft"){const[pw,ph]=PAPIER[B.papier],w=ph,h=pw,hw=w/2,front=[],back=[];const pt=(i,x)=>i<n?{ops:ops(i),x:x+(hw-F.w)/2,y:(h-F.h)/2,w:F.w,h:F.h}:null;
    for(let k=0;k<n/4;k++){front.push([n-1-2*k,2*k]);back.push([2*k+1,n-2-2*k])}
    const mk=([a,b])=>{const parts=[pt(a,0),pt(b,hw)].filter(Boolean),G=new Zeichnung();if(o.linien){G.ln(hw,0,hw,4,.15,"#8b8b8b");G.ln(hw,h-4,hw,h,.15,"#8b8b8b")}parts.push({ops:G.o,x:0,y:0,w,h});return{w,h,parts}};
    if(o.duplex)front.forEach((f,k)=>S.push(mk(f),mk(back[k])));else{front.forEach(f=>S.push(mk(f)));back.forEach(f=>S.push(mk(f)))}return S}
  if(F.half){const[pw,ph]=PAPIER[B.papier],w=ph,h=pw,hw=w/2;for(let i=0;i<n;i+=2){const G=new Zeichnung(),parts=[];for(const k of[0,1])if(i+k<n)parts.push({ops:ops(i+k),x:k*hw+(hw-F.w)/2,y:(h-F.h)/2,w:F.w,h:F.h});if(o.linien)G.ln(hw,0,hw,h,.15,"#8b8b8b",[2,1.6]);parts.push({ops:G.o,x:0,y:0,w,h});S.push({w,h,parts})}return S}
  for(let i=0;i<n;i++)S.push({w:F.w,h:F.h,parts:[{ops:ops(i),x:0,y:0,w:F.w,h:F.h}]});return S}
const blaetter=(B,P)=>B.art==="heft"?Math.ceil(P.length/4):format(B).half?Math.ceil(P.length/2):B.art==="buch"&&B.opt.duplex?Math.ceil(P.length/2):P.length;
// A fresh book
const neuesBuch=()=>({spiele:["sudoku","bruecken","slitherlink"],art:"heft",papier:"A4",gross:false,zwei:false,umfang:16,arten:"einige",stufe:"steigend",groesse:"gemischt",je:{},wurf:1+Math.floor(Math.random()*9999),seiten:[],eigen:false,
  cover:{motiv:"linien",farbe:"anthrazit",hell:false,titel:"Mein Rätselbuch",unter:"",name:"",band:"",s:1+Math.floor(Math.random()*999)},opt:{cover:true,rueck:true,inhalt:true,regeln:true,loesung:true,duplex:true,linien:true,perf:false,loch:false}});
