// The book: paper, layouts, order of the pages, drawing of every page and the sheets for the printer. All lengths in mm.
const PAPIER={A4:[210,297],A5:[148,210],Letter:[215.9,279.4]},HALB={A4:[148.5,210],Letter:[139.7,215.9]};
const LVW={leicht:$t("leicht"),mittel:$t("mittel"),schwer:$t("schwer")},LVS=["leicht","mittel","schwer"];
// Page of a book: size, margins (i inner, a outer), top and bottom of the room for puzzles, scale of the cells.
// fu: height of the line with the copyright above the edge (printers leave 3 to 4.23 mm free at the long side of A4, up to 5 mm and more at the short one), frei: what contents, rules and solutions leave free for it (puzzles end higher anyway; heb: on small pages they start a little higher for it).
// The A5 page is the one of Jo's Brücken Generator: narrow margins, a title bar at the top with the page number, the number of a puzzle below its frame.
function format(B){const half=B.art==="heft"||B.art==="blatt"&&B.zwei,[w,h]=half?HALB[B.papier]||HALB.A4:PAPIER[B.papier],big=B.gross&&!half&&B.papier!=="A5"?1.4:1,small=w<160;
  const buch=B.art==="buch",i=small?(buch?14.5:8.5):buch?20:big>1?14:17,a=small?7.5:big>1?12:buch?13:17,u=w-i-a,f=big>1?1.42:small?1:1.12,k=Math.min(big,u/124.6);
  return{w,h,i,a,u,k,big,f,top:small?23.5:big>1?32:28,bot:small?5:big>1?6.5:10,kopf:small?11:big>1?15:14,fu:small?(half?4.4:5.1):big>1?5.1:6.2,frei:small?(half?7:7.7):big>1?8.1:8.6,heb:small?(half?.8:1.4):0,half}}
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
  for(const q of Z)add(Array(Math.min(q.r,Math.floor(12/q.c))).fill(q.z.repeat(q.c))); // at most 12 on a page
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
    const W=WUNSCH[B.groesse],ab=l=>{const a=l.rows.join("").split("");return a.reduce((s,z)=>s+Math.min(...[...W].map(w=>Math.abs(ZK.indexOf(z)-ZK.indexOf(w)))),0)/a.length},d=Math.min(...L.map(ab));A=L;L=L.filter(l=>ab(l)<=d+.01);
    // too much empty paper: the wished size as the largest one, with a row of smaller ones
    if(!L.some(l=>l.fill>.52)){const mx=Math.max(...L.flatMap(l=>l.rows.join("").split("").map(z=>ZK.indexOf(z)))),q=A.filter(l=>{const a=l.rows.join("").split("").map(z=>ZK.indexOf(z));return Math.max(...a)===mx&&ab(l)<=1.5}),f=Math.max(...q.map(l=>l.fill));if(f>Math.max(...L.map(l=>l.fill))+.05)L=q.filter(l=>l.fill>f*.85)}}
  for(const m of[.62,.5,.4]){const q=L.filter(l=>l.fill>m);if(q.length>1||m===.4&&q.length){L=q;break}}
  const wt=l=>{let w=l.fill*l.fill;const big=l.rows.join("").split("").reduce((a,z)=>a+ZK.indexOf(z),0)/l.n;w*=lv==="leicht"?1.7-big*.45:lv==="schwer"?.7+big*.35:1.1;if(l.mix)w*=1.15;if(/x/.test(l.id))w*=.45;if(l.id===last)w*=.25;return Math.max(.03,w)};
  const W=L.map(wt),sum=W.reduce((a,b)=>a+b,0);let q=r()*sum;for(let i=0;i<L.length;i++)if((q-=W[i])<0)return L[i].id;return L[0].id}
// levels chosen for one game: none (as for the whole book), one or several, in rising order
const stufenVon=c=>LVS.filter(l=>[].concat(c&&c.lv||[]).includes(l));
// "gemischt": every three pages hold each level once, in an order of their own, so that a thin booklet is not all hard by chance
function stufe(B,g,i,n,pos,gi){const L=stufenVon(cfgOf(B,g)),m=B.stufe;if(L.length)return n<L.length?L[(gi+i)%L.length]:L[Math.min(L.length-1,Math.floor(i*L.length/n))];if(LVS.includes(m))return m;if(m==="steigend"&&n<3)return LVS[(gi+i)%3];if(m==="steigend")return LVS[Math.min(2,Math.floor(i*3/Math.max(1,n)))];const q=Math.floor(rngOf(B.wurf*31+Math.floor(pos/3)*977+5)()*6),a=q%3,o=q<3?1:2;return LVS[(a+pos%3*o)%3]}
// n puzzle pages, shared out among the games in their order
function verteile(B,n){const G=B.spiele,fix=G.map(g=>cfgOf(B,g).n||0),open=G.filter((_,i)=>!fix[i]).length;let rest=n-fix.reduce((a,b)=>a+b,0);const out=fix.slice();if(open){const base=Math.max(0,Math.floor(rest/open));let ex=Math.max(0,rest-base*open);G.forEach((g,i)=>{if(!fix[i]){out[i]=base+(ex>0?1:0);ex--}})}return out}
function plane(B,n){const F=format(B),r=rngOf(B.wurf*7919+13),N=verteile(B,n),out=[];
  B.spiele.forEach((g,gi)=>{const m=N[gi],rr=rngOf(B.wurf*7919+gi*331+HASH(g));if(!m)return;const V=varAuswahl(B,g,rr).filter(v=>layouts(F,g,v,"mittel").length),order=vars(g).filter(v=>V.includes(v)),take=V.slice(0,Math.max(1,m)),use=order.filter(v=>take.includes(v));
    if(!use.length)return;let last="",k=0;use.forEach((v,vi)=>{const c=Math.floor(m/use.length)+(vi<m%use.length?1:0);for(let i=0;i<c;i++){const lv=stufe(B,g,c>2?i:k,c>2?c:m,out.length,gi);k++;const lay=layoutWahl(F,B,g,v,lv,rr,last);last=lay;out.push({id:pid(),g,v,lv,lay,s:1+Math.floor(rr()*9e5)})}})});
  return out}
function HASH(s){let h=7;for(const c of s)h=Math.imul(h,31)+c.charCodeAt(0)|0;return h>>>1}
// ---- Rules pages ------------------------------------------------------------
// Everything on these pages is laid out in units of F.f mm, so that it grows with the paper. A block is {h,f(G)}: its height and how it is drawn.
// ---- Theme: in a colour print the inner pages take the colour of the cover (B.cover.farbe) in one of four styles (B.stil):
// 1 accents only, 2 light areas, 3 the motif of the cover as a strip, 4 every game has its own colour.
// A black and white book has its own four (B.stilG): 0 lines only, 2 grey areas, 3 the motif as a strip, 5 every game has its own pattern (drawn like 3, THEMA.muster)
// th(game): c accent, d darker for small text, l light area, m thin frame, t headings. Light areas only: ink (Jo)
const AKZENT={anthrazit:"#a3823a",titan:"#54708a",saphir:"#2a68b0",smaragd:"#26835f",amethyst:"#8550c0",petrol:"#15828c",espresso:"#a5622f",rubin:"#b53a58"},JEDEM=["saphir","espresso","smaragd","rubin","amethyst","petrol","anthrazit","titan"];
let THEMA={};const GRAU={c:"#4d4d4d",d:"#3a3a3a",l:"#ebebeb",m:"#a2a2a2",t:INK};const thV=(k,F)=>({c:k,d:mixc(k,"#000000",.22),l:mixc("#ffffff",k,.1),m:mixc("#ffffff",k,.45),t:mixc(F,"#000000",.15)});
const stil=()=>THEMA.stil||0,th=g=>{const n=stil();if(!n)return{c:INK,d:"#555555",l:"#f1f1f1",m:"#8b8b8b",t:INK};if(!BUNT)return GRAU;const f=n===4&&g?farbVon({farbe:JEDEM[Math.max(0,THEMA.spiele.indexOf(g))%8]}):THEMA.farbe;return thV(f.k,f.a)};
const feldK=(G,x,y,w,h,r,T)=>{const n=stil();n===1||n===3?G.re(x+.15,y+.15,w-.3,h-.3,{f:WHITE,s:T.m,w:.3,r}):G.re(x,y,w,h,{f:T.l,r})};
// The strip of a style: the motif of the cover, or the pattern of the game; without a game the patterns of all games side by side
const streifen=(G,T,x,y,w,h,g)=>{if(!THEMA.muster)return ornament(G,THEMA.motiv,T,x,y,w,h);const L=g?[g]:THEMA.spiele.slice(0,8),l=h*.5,b=(w-l*(L.length-1))/L.length;L.forEach((q,i)=>muster(G,Math.max(0,THEMA.spiele.indexOf(q))%8,T,x+i*(b+l),y,b,h))};
function muster(G,k,T,x,y,w,h){const c=T.c,l=h*.13,Y=y+h/2,viele=(q,f)=>{const n=Math.ceil(w/q)+1;for(let i=-1;i<=n;i++)f(x+i*q)};G.clip(x,y,w,h,()=>{
  if(k===0)viele(h*.42,X=>G.ln(X,y+h,X+h*.7,y,l,c));
  else if(k===1)viele(h*.5,X=>{G.ci(X,y+h*.25,h*.13,{f:c});G.ci(X+h*.25,y+h*.75,h*.13,{f:c})});
  else if(k===2)viele(h,X=>{G.re(X,y,h/2,h/2,{f:c});G.re(X+h/2,Y,h/2,h/2,{f:c})});
  else if(k===3)viele(h*.45,X=>G.ln(X,y,X,y+h,l*1.2,c));
  else if(k===4)viele(h,X=>{G.ln(X,y+h*.85,X+h/2,y+h*.15,l,c);G.ln(X+h/2,y+h*.15,X+h,y+h*.85,l,c)});
  else if(k===5)viele(h,X=>G.po([[X,y+h],[X+h/2,y],[X+h,y+h]],{f:c}));
  else if(k===6)viele(h,X=>{G.ln(X+h*.15,Y,X+h*.75,Y,l,c);G.ln(X+h*.45,Y-h*.3,X+h*.45,Y+h*.3,l,c)});
  else viele(h*1.05,X=>G.ci(X+h*.5,Y,h*.34,{s:c,w:l}))})}
// In the pattern style a card shows the pattern of its game between the name and the page number
const kartenMuster=(G,T,a,b,y,h,g)=>{if(THEMA.muster&&b-a>8)muster(G,Math.max(0,THEMA.spiele.indexOf(g))%8,T,a,y,b-a,h)};
// A strip in the motif of the cover, h high, standing on y+h
function ornament(G,m,T,x,y,w,h){const r=rngOf(41),n=Math.floor(w/h),q=w/n,A=[T.c,T.m,mixc("#ffffff",T.c,.22)];
  if(m==="slitherlink"){const u=h*.8,k=Math.floor(w/u),z=w/k,e=h*.24,K=[[0,h]];let up=1,i=0;while(i<k){const l=Math.min(k-i,1+Math.floor(r()*2.6));i+=l;const Y=up?h:0;K.push([i*z,Y]);if(i<k){up=1-up;K.push([i*z,up?h:0])}}const P=[];K.forEach((v,i)=>{const a=K[i-1],b=K[i+1];if(!a||!b){P.push(v);return}const D=(p,q)=>[Math.sign(q[0]-p[0]),Math.sign(q[1]-p[1])],d1=D(a,v),d2=D(v,b);for(let t=0;t<=6;t++){const f=t/6;P.push([v[0]-d1[0]*e*(1-f)**2+d2[0]*e*f*f,v[1]-d1[1]*e*(1-f)**2+d2[1]*e*f*f])}});G.po(P.map(([a,b])=>[x+a,y+b]),{s:T.c,w:h*.17,open:1,cap:1})}
  else if(m==="skyline"){let X=0;while(X<w-.5){const b=Math.min(w-X,h*(.42+.25*r())),t=h*(.35+.65*r());G.re(x+X,y+h-t,b*.9,t,{f:A[Math.floor(r()*3)]});for(let k=t-.55*h*.3;k>h*.25;k-=h*.26)G.re(x+X+b*.3,y+h-k,b*.3,h*.1,{f:WHITE});X+=b}G.ln(x,y+h,x+w,y+h,.3,T.c)}
  else if(m==="bruecken"){const k=Math.floor(w/(h*2.4)),z=w/k,Y=y+h/2,R=h*.42;for(let i=0;i<k-1;i++){const a=x+(i+.5)*z+R,b=a+z-2*R,v=Math.floor(r()*3);if(v)for(const o of v===2?[-.13*h,.13*h]:[0])G.ln(a,Y+o,b,Y+o,h*.09,T.c)}for(let i=0;i<k;i++)G.ci(x+(i+.5)*z,Y,R,{f:i%4?WHITE:T.c,s:T.c,w:h*.1})}
  else if(m==="kopf"){const k=Math.floor(w/(h*1.5)),z=(w-h*.6)/(k-1),P=Array.from({length:k},(_,i)=>[x+h*.3+i*z,y+h*(.18+.64*r())]);P.forEach((p,i)=>{if(i>1)G.ln(...P[i-2],...p,h*.05,A[2]);if(i)G.ln(...P[i-1],...p,h*.09,T.m)});P.forEach((p,i)=>G.ci(...p,h*(i%3?.13:.24),{f:i%3?T.m:T.c}))}
  else if(m==="raeder"){const R=h*.43,z=10,k=Math.floor(w/(2*R)),d=(w-2*h*.5)/(k-1);for(let i=0;i<k;i++){const X=x+h*.5+i*d,Y=y+h/2,P=[],e=2*Math.PI/z,p=i%2?e/2:0;for(let j=0;j<z;j++)for(const[q,u]of[[.7,-.3],[1.06,-.15],[1.06,.15],[.7,.3]])P.push([X+R*q*Math.cos(p+(j+u)*e),Y+R*q*Math.sin(p+(j+u)*e)]);G.po(P,{f:i%2?T.m:T.c});G.ci(X,Y,R*.32,{f:WHITE})}}
  else if(m==="dreieck"){const a=h*1.1547,k=Math.floor(w/a*2)-1,z=w/(k+1);for(let i=0;i<k;i++){const X=x+i*z;G.po(i%2?[[X,y],[X+2*z,y],[X+z,y+h]]:[[X,y+h],[X+2*z,y+h],[X+z,y]],{f:A[[0,2,1,2][i%4]],s:WHITE,w:.15})}}
  else if(m==="platine"){let X=x+h*.2;for(let i=0;X<x+w-h*2;i++){const l=Math.min(h*(3+r()*3),x+w-X-h*.2),u=i%2,a=y+h*(u?.2:.8),b=y+h*(u?.8:.2),v=l*.4;G.po([[X,a],[X+v,a],[X+v+h*.6,b],[X+l,b]],{s:i%3?T.m:T.c,w:h*.1,open:1,cap:1});for(const p of[[X,a],[X+l,b]])G.ci(...p,h*.13,{f:WHITE,s:i%3?T.m:T.c,w:h*.09});X+=l+h*.6}}
  else if(m==="rosette"){const k=Math.floor(w/(h*.62)),z=w/k,Y=y+h/2;for(let i=0;i<k;i++){const X=x+(i+.5)*z,f=i%2?[T.m,A[2]]:[T.c,T.m];G.po([[X,y],[X,y+h],[X-z/2,Y]],{f:f[0]});G.po([[X,y],[X,y+h],[X+z/2,Y]],{f:f[1]})}}
  else if(KOMBI[m]){const k=Math.floor(w/(h*1.9)),z=(w-h)/(k-1);for(let i=0;i<k;i++){const X=x+i*z,g=i%3===0;G.re(X,y,h,h,{f:g?T.c:A[2],r:h*.18});zeichenBild(G,(i*4)%9,X+h/2,y+h/2,h*1.15,g?WHITE:T.d,g?T.c:A[2])}}
  else if(m==="kakuro"){for(let i=0;i<n;i++){const X=x+i*q;if(i%3===2){G.re(X+.1,y+.1,q-.2,h-.2,{s:T.m,w:.2});G.tx(X+q/2,y+h/2,String(1+i*5%9),h*.66,{f:"S",c:T.d})}else{G.po([[X,y],[X+q,y],[X+q,y+h]],{f:T.c});G.po([[X,y],[X,y+h],[X+q,y+h]],{f:A[2]})}}}
  else if(m==="michi"){const k=Math.floor(w/(h*1.6)),z=(w-h)/(k-1),Y=y+h/2;G.ln(x+h/2,Y,x+w-h/2,Y,h*.62,A[2]);for(let i=0;i<k;i++){const X=x+h/2+i*z,g=i%4===0;if(g)G.ci(X,Y,h*.5,{f:T.c});G.tx(X,Y,String(i+1),h*.5,{f:"S",c:g?WHITE:T.d})}}
  else if(m==="kakurasu"){for(let i=0;i<n;i++)G.ci(x+(i+.5)*q,y+h/2,h*(.12+.34*Math.abs(Math.sin(i*.42))),i%4===3?{s:T.c,w:h*.08}:{f:i%2?T.c:T.m})}
  else if(m==="senro"){const Y=y+h/2;for(let X=x+h*.2;X<x+w;X+=h*.42)G.ln(X,y+h*.05,X,y+h*.95,h*.13,T.m);for(const s of[-1,1])G.ln(x,Y+s*h*.25,x+w,Y+s*h*.25,h*.11,T.c)}
  else if(m==="schiffe"){G.po(Array.from({length:121},(_,i)=>[x+w*i/120,y+h/2+Math.sin(i/120*w/h*2.2)*h*.16]),{s:T.m,w:h*.08,open:1});let X=x+h*.4;for(let i=0;X<x+w-h;i++){const l=Math.min([3,1,2,4][i%4]*h*.8,x+w-X);G.re(X-h*.15,y+h*.05,l+h*.3,h*.9,{f:WHITE});G.re(X,y+h*.12,l,h*.76,{f:i%2?T.m:T.c,r:h*.38});X+=l+h*1.1}}
  else if(m==="hanjie"){const u=h/3,k=Math.floor(w/u);for(let i=0;i<k;i++)for(let j=0;j<3;j++){const t=Math.sin(i*.55)+Math.sin(i*.23)*.6;if(j>=1.4-t*1.2)G.re(x+i*w/k,y+j*u,w/k-.12,u-.12,{f:j===2?T.c:T.m})}}
  else if(m==="akari"){for(let i=0;i<n;i++){const X=x+i*q,g=i%4===1;G.re(X+.15,y,q-.3,h,{f:i%4===3?T.c:g?T.m:A[2],r:h*.14});if(g){G.ci(X+q/2,y+h/2,h*.16,{f:WHITE});for(let t=0;t<8;t++){const u=t*Math.PI/4;G.ln(X+q/2+h*.25*Math.cos(u),y+h/2+h*.25*Math.sin(u),X+q/2+h*.36*Math.cos(u),y+h/2+h*.36*Math.sin(u),h*.07,WHITE)}}}}
  else if(m==="tentai"){let X=x+h*.5;for(let i=0;X<x+w-h*.4;i++){i%3?G.ci(X,y+h*(.3+.4*r()),h*(.06+.1*r()),{f:T.m}):G.po(star(X,y+h/2,h*.48),{f:T.c});X+=h*(i%3?.6:.95)}}
  else if(m==="kagami"){const k=Math.floor(w/(h*2)),z=w/k,P=[[x,y+h*.8]];for(let i=1;i<k;i++){const u=i%2;P.push([x+i*z,y+h*(u?.8:.2)],[x+i*z,y+h*(u?.2:.8)])}P.push([x+w,P[P.length-1][1]]);G.po(P,{s:A[2],w:h*.3,open:1});G.po(P,{s:T.c,w:h*.1,open:1});P.slice(1,-1).forEach(([a,b],i)=>{const s=(i>>1)%2?-1:1,e=h*.17;G.ln(a-e,b+e*s*-1,a+e,b+e*s,h*.1,T.t)})}
  else if(m==="denki"){const k=Math.floor(w/(h*2)),z=(w-h)/(k-1),Y=y+h/2;G.ln(x+h/2,Y,x+w-h/2,Y,h*.1,T.m);for(let i=0;i<k;i++){const X=x+h/2+i*z,g=i%2;G.ci(X,Y,h*.44,{f:g?T.c:WHITE,s:T.c,w:h*.09});G.tx(X,Y,g?"1":"0",h*.5,{f:"S",c:g?WHITE:T.d})}}
  else if(m==="to"){const k=Math.floor(w/(h*2.3)),z=w/k;for(let i=0;i<k;i++){const X=x+i*z+h*.1,a=1+(i*4+2)%9,g=i%2,c=g?T.d:WHITE;G.re(X,y,z-h*.2,h,{f:g?A[2]:T.c,r:h*.5});G.tx(X+z*.25,y+h/2,String(a),h*.62,{f:"S",c});G.tx(X+z*.66,y+h/2,String(10-a),h*.62,{f:"S",c})}}
  else if(m==="takuzu"){for(let i=0;i<n;i++){const X=x+(i+.5)*q,Y=y+h/2;if([1,0,0,1,1,0,1,0][i%8]){G.ln(X,Y-h*.32,X,Y+h*.32,h*.17,T.c);G.ln(X-h*.17,Y-h*.18,X,Y-h*.32,h*.13,T.c)}else G.ci(X,Y,h*.31,{s:T.m,w:h*.12})}}
  else if(m==="bitto"){for(let i=0;i<n;i++){const X=x+i*q,g=[1,1,0,1,0,0,1,0][i%8];G.re(X+h*.08,y,q-h*.16,h,{f:g?T.c:0,s:T.c,w:h*.07,r:h*.2});G.tx(X+q/2,y+h/2,String(g),h*.6,{f:"S",c:g?WHITE:T.d})}}
  else if(m==="fusen"){for(let i=0;i<n;i++){const X=x+(i+.5)*q,g=i%2,Y=y+h*(g?.52:.5+.07*Math.sin(i*1.3));if(g)G.po(gedreht(STEIN,0,X,Y+h*.06,h*.95),{f:i%4===1?A[2]:T.m});else{G.po(gedreht(SCHNUR,0,X,Y,h*1.02),{s:T.c,w:h*.05,open:1});G.po(gedreht(HUELLE,0,X,Y,h*1.02),{f:T.c})}}}
  else if(m==="damu"){const u=h/3,k=Math.floor(w/u),z=w/k;let a=2;for(let i=0;i<k;i++){a=[3,1,0,1,2,1,2,3,0,0,1,2][i%12];for(let j=0;j<3;j++)G.re(x+i*z+.06,y+(2-j)*u+.06,z-.12,u-.12,{f:j<a?T.c:i>0&&j<[0,3,3,3,3,3,3,0,2,2,2,0][i%12]&&i<k-k%12?A[2]:WHITE,r:u*.12})}}
  else if(m==="jishaku"){const k=Math.floor(w/(h*2.3)),z=w/k,Y=y+h/2;for(let i=0;i<k;i++){const X=x+i*z+h*.1,b=z-h*.2,g=i%2;G.re(X,y+h*.06,b,h*.88,{f:T.c,r:h*.2});G.re(X+(g?0:b/2),y+h*.06,b/2,h*.88,{f:A[2],r:h*.2});G.re(X+(g?b*.35:b/2),y+h*.06,b*.15,h*.88,{f:A[2]});for(const[e,v]of[[.25,!g],[.75,g]]){const q=X+b*e,c=v?WHITE:T.d;G.ln(q-h*.2,Y,q+h*.2,Y,h*.1,c);if(v)G.ln(q,Y-h*.2,q,Y+h*.2,h*.1,c)}}}
  else if(m==="naname"){let u=1;for(let i=0;i<n;i++){const X=x+i*q;G.ln(X,y+(u?h*.95:h*.05),X+q,y+(u?h*.05:h*.95),h*.13,i%3?T.c:T.m);if(r()<.72)u=1-u}for(let i=2;i<n;i+=5){const X=x+i*q;G.ci(X,y+h/2,h*.3,{f:WHITE,s:T.c,w:h*.07});G.tx(X,y+h/2,String(1+i%4),h*.4,{f:"S",c:T.d})}}
  else if(m==="boheki"){const k=Math.floor(w/(h*1.5)),z=w/k;for(let i=0;i<k;i++){const X=x+(i+.5)*z,Y=y+h/2;if(i%3===2){for(let t=0;t<8;t++){const a=t*Math.PI/4;G.ln(X,Y,X+h*.46*Math.cos(a),Y+h*.46*Math.sin(a),h*.09,T.m)}G.ci(X,Y,h*.29,{f:T.m})}else{G.re(X-z*.44,y+h*.06,z*.88,h*.88,{f:i%3?A[2]:T.c,r:h*.1});const c=i%3?T.c:WHITE;for(const d of[.35,.65])G.ln(X-z*.44,y+h*d,X+z*.44,y+h*d,h*.06,c);for(const[a,b]of[[0,.06],[-.2,.35],[.2,.35],[0,.65]])G.ln(X+a*z,y+h*(b+.02),X+a*z,y+h*(b+.27),h*.06,c)}}}
  else if(m==="suiso"){const k=Math.floor(w/(h*2.6)),z=w/k,e=h*.09;for(let i=0;i<k;i++){const X=x+i*z+h*.12,b=z-h*.24,o=y+h*[.3,.62,.45,.2][i%4],f=i%2?A[2]:T.m;G.po([...welle(X,o,b,h*.11,Math.round(b/h*1.6)),[X+b,y+h],[X,y+h]],{f});G.po([[X,y],[X,y+h],[X+b,y+h],[X+b,y]],{s:T.c,w:e,open:1,cap:1})}}
  else if(m==="keiro"){const V=["3+4=7","8−2=6","2×3=6","9÷3=3"],k=Math.floor(w/(h*4.6)),z=w/k;for(let i=0;i<k;i++){const X=x+i*z+h*.1,b=z-h*.2,g=i%2;G.re(X,y,b,h,{f:g?A[2]:T.c,r:h*.5});[...V[i%4]].forEach((t,j)=>G.tx(X+b*(j+.6)/5.2,y+h/2,t,h*.6,{f:"S",c:g?T.d:WHITE}))}}
  else if(m==="kazu"){const k=Math.floor(w/(h*1.5)),z=w/k,Y=y+h/2;for(let i=0;i<k;i++){const X=x+(i+.5)*z,c=i%2?T.d:T.c,l=h*.28;if(i%2){G.ln(X-l,Y,X+l,Y,h*.13,c);if(i%4===1)G.ln(X,Y-l,X,Y+l,h*.13,c)}else{G.ci(X,Y,h*.5,{f:A[2]});G.ci(X,Y,h*.32,{f:WHITE});G.ci(X,Y,h*.18,{f:T.c})}}}
  else if(m==="labyrinth"){const u=h/2,k=Math.floor(w/u),z=w/k;for(let i=0;i<=k;i++){const X=x+i*z;if(i<k){const t=r();for(const j of[0,1,2])if(j!==1||t<.5)if(t>.12||j===1)G.ln(X,y+j*u,X+z,y+j*u,h*.09,T.c)}if(r()<.55)G.ln(X,y+(i%2)*u,X,y+(i%2+1)*u,h*.09,T.c)}}
  else if(m==="teile"){for(let i=0;i<n;i++){const X=x+i*q;G.re(X,y,q-.15,h,{f:A[i%3]})}for(let i=0;i<n-1;i++)G.ci(x+(i+1)*q+h*.1,y+h/2,h*.17,{f:A[i%3]})}
  else if(m==="wuerfel"){const k=Math.floor(w/(h*.9)),z=w/k,b=h/4;for(let i=0;i<k;i++){const X=x+(i+.5)*z,a=z/2,Y=y+b;G.po([[X,y],[X+a,Y],[X,Y+b],[X-a,Y]],{f:A[2]});G.po([[X-a,Y],[X,Y+b],[X,y+h],[X-a,y+h-b]],{f:T.m});G.po([[X+a,Y],[X,Y+b],[X,y+h],[X+a,y+h-b]],{f:T.c})}}
  else if(m==="stift"){const Y=y+h/2,B=h*.7,E=Math.min(w*.3,h*9),X=x+w-E;G.po(Array.from({length:90},(_,i)=>[x+(w-E)*i/89,Y+Math.sin(i*.55)*h*.3*Math.min(1,(89-i)/12)]),{s:T.m,w:h*.09,open:1,cap:1});G.po([[X,Y],[X+B*1.2,Y-B/2],[X+B*1.2,Y+B/2]],{f:A[2]});G.po([[X,Y],[X+B*.4,Y-B/6],[X+B*.4,Y+B/6]],{f:T.t});G.re(X+B*1.2,Y-B/2,E-B*2,B,{f:T.c});G.re(x+w-B*.7,Y-B/2,B*.7,B,{f:T.m,r:B*.2})}
  else{for(let i=0;i<n;i++){const X=x+i*q,t=r();if(t<.2)G.re(X,y,q,h,{f:T.c});else if(t<.4)G.re(X,y,q,h,{f:A[2]});else if(t<.75)G.tx(X+q/2,y+h/2,String(1+(i*4)%9),h*.72,{f:"S",c:T.d})}for(let i=0;i<=n;i++)G.ln(x+i*q,y,x+i*q,y+h,.13,T.m);G.ln(x,y,x+w,y,.13,T.m);G.ln(x,y+h,x+w,y+h,.3,T.c)}}
const LG="#f1f1f1",WU=F=>F.u/F.f;
// Text in lines, y is the baseline of the first line
const zeilen=(G,x,y,L,z,o={})=>L.forEach((l,i)=>G.tx(x,y+i*z*(o.lh||1.4),l,z,{base:1,a:"s",...o}));
const pille=(G,x,y,t,z,g)=>{const w=TW(t,z,"S")+z*1.9;G.re(x,y,w,z*1.87,{f:th(g).c,r:z*.94});G.tx(x+w/2,y+z*.94,t,z,{f:"S",c:WHITE})};
// The part of a game: name, solved example, the rules in steps. eng: closer together, for two games on a page
function spielKopf(g,W,eng){const D=SPIELE[g],ft=D.foot("classic",D.sz("classic").k),pw=eng?35:Math.min(48,W*.37),k=Math.min(pw/ft[0],(eng?38:56)/ft[1]),ph=ft[1]*k,x=pw+7,tw=W-x-9.2,zt=eng?3:3.15,st=eng?5.3:5.9,S=D.schritte.map(([n,t])=>({n,L:wrap(t,zt,tw)})),TI=D.tipp?wrap(D.tipp,2.7,tw):[],sh=S.map(s=>st+s.L.length*zt*1.4),sum=sh.reduce((a,b)=>a+b,0),tih=TI.length?3+TI.length*2.7*1.4:0;
  const gap=S.length>1?Math.max(eng?1:1.8,Math.min(6,(ph-sum-tih)/(S.length-1))):0,top=eng?12:14,h=top+(eng?1:3)+Math.max(ph,sum+gap*(S.length-1)+tih);
  return{h,f(G){const T=th(g);G.tx(0,6.8,D.n,8.6,{f:"O",a:"s",base:1,c:stil()===4?T.d:T.t});const nw=TW(D.n,8.6,"O")+4,zz=Math.min(3.8,3.8*(W-nw)/TW(D.ziel,3.8));G.tx(nw,6.8,D.ziel,zz,{a:"s",base:1,c:"#666666"});G.at(0,top,()=>bildVon(G,g,"classic",0,0,pw,ph,1));
    let y=top;S.forEach((s,i)=>{G.ci(x+3,y+3,3,{f:T.c});G.tx(x+3,y+3,String(i+1),3.6,{f:"O",c:WHITE});G.tx(x+9.2,y+4.4,s.n,4.2,{f:"S",a:"s",base:1});zeilen(G,x+9.2,y+st+3.2,s.L,zt);y+=sh[i]+gap});
    if(TI.length)zeilen(G,x+9.2,y-gap+5.2,TI,2.7,{c:"#555555"})}}}
// Cards of the variants, two in a row; a long rule gets the whole width
function karten(g,vs,W,eng){const zn=4,zr=2.95,m=eng?17:22,gx=4,cw=(W-gx)/2,mk=(v,w)=>{const V=VARI[g].v[v],tw=w-m-10.5;return{v,w,N:wrap(V.n,zn,tw,"S"),L:wrap(V.r,zr,tw)}},hoehe=k=>Math.max(m+6,k.N.length*4.7+k.L.length*zr*1.4+7),R=[];
  // long rules come last, so that no card stands alone in between
  const K=vs.map(v=>mk(v,cw)),kurz=K.filter(k=>k.L.length<=6),lang=K.filter(k=>k.L.length>6);if(kurz.length%2)lang.unshift(kurz.pop());
  for(let i=0;i<kurz.length;i+=2)R.push(kurz.slice(i,i+2));for(const k of lang)R.push([mk(k.v,W)]);
  return R.map(r=>{const h=Math.max(...r.map(hoehe));return{h:h+3,f(G){const T=th(g);r.forEach((k,i)=>{const x=i*(cw+gx),t=k.N.length*4.7+k.L.length*zr*1.4,y=(h-t)/2+3.4;feldK(G,x,0,k.w,h,2.5,T);G.re(x+3,(h-m)/2,m,m,{f:WHITE,r:1.5});motiv3(G,g,k.v,x+5,(h-m)/2+2,m-4);k.N.forEach((l,j)=>G.tx(x+m+6.5,y+j*4.7,l,zn,{f:"S",a:"s",base:1}));zeilen(G,x+m+6.5,y+k.N.length*4.7+.1,k.L,zr)})}}})}
function regelFluss(B,F){const W=WU(F),H=Math.min((F.h-F.top-F.bot)/F.f+1,(F.h-F.top-F.frei)/F.f),used=new Map();for(const s of B.seiten){if(!used.has(s.g))used.set(s.g,[]);const a=used.get(s.g);if(!a.includes(s.v))a.push(s.v)}
  const spiel=(g,eng)=>{const V=vars(g).filter(v=>v!=="classic"&&used.get(g).includes(v)),E=[spielKopf(g,W,eng)];if(V.length)E.push({h:eng?8.8:14,f:G=>pille(G,0,eng?1:4.6,V.length>1?$t("Spielvarianten"):$t("Spielvariante"),3.1,g)},...karten(g,V,W,eng));E.g=g;E.sum=E.reduce((a,e)=>a+e.h,0)-3;return E};
  const weiter=g=>({h:11,f(G){const n=SPIELE[g].n;G.tx(0,5,n,5.4,{f:"O",a:"s",base:1});G.tx(TW(n,5.4,"O")+2.6,5,$t("weitere Spielvarianten"),3.6,{a:"s",base:1,c:"#666666"})}});
  // Free room on a page goes between its games, so that they stand clearly apart
  const luft=(page,rest)=>{const n=page.filter((p,i)=>i&&p.neu).length,d=n?Math.max(0,Math.min(10,rest/n)):0;let k=0;page.forEach((p,i)=>{if(i&&p.neu)k++;p.y+=k*d});for(let i=page.length;i-->1;)if(page[i].neu){const a=page[i-1].y+page[i-1].e.h-3,b=page[i].y,g=page[i].g;page.push({y:(a+b)/2,e:{f(G){stil()===3?streifen(G,th(),0,-1.3,W,2.6,g):G.ln(0,0,W,0,.5,th().c)}}})}};
  // A game starts on a new page when it fits there as a whole but not here
  const legen=T=>{const out=[];let page=[],y=0;const neu=()=>{luft(page,H-y+3);out.push(page);page=[];y=0};for(const E of T){const y0=y;if(y)y+=12;const n=E.sum<=H?E.sum:E.slice(0,3).reduce((a,e)=>a+e.h,0);if(page.length&&y+n>H){y=y0;neu()}E.forEach((e,i)=>{if(i&&y+e.h-3>H){neu();const w=weiter(E.g);page.push({y,e:w});y+=w.h}page.push({y,e,neu:!i,g:E.g});y+=e.h})}if(page.length)neu();return out};
  const G=[...used.keys()],weit=G.map(g=>spiel(g)),eng=G.map(g=>spiel(g,1)),A=[weit,weit.map((E,i)=>E.sum>H&&eng[i].sum<=H?eng[i]:E),eng].map(legen);return A.reduce((a,b)=>b.length<a.length?b:a)}
// ---- Contents page -----------------------------------------------------------
function inhaltListe(B,P){const R=[];let last=null;P.forEach((p,i)=>{if(p.t==="regeln"&&!R.some(r=>r.k==="regeln"))R.push({k:"regeln",n:$t("So geht’s"),s:i+1});if(p.t==="raetsel"){const S=p.s;if(!last||last.g!==S.g){last={k:"spiel",g:S.g,n:SPIELE[S.g].n,s:i+1,v:[]};R.push(last)}const v=last.v[last.v.length-1];if(!v||v.v!==S.v)last.v.push({v:S.v,n:VARI[S.g].v[S.v].n,d:S.v==="classic"?$t("Die Grundregeln"):VARI[S.g].v[S.v].d,s:i+1})}if(p.t==="loesung"&&!R.some(r=>r.k==="loesung"))R.push({k:"loesung",n:$t("Lösungen"),s:i+1})});return R}
const seitenPille=(G,r,y,t,z,g)=>{const w=TW(t,z,"O")+z*1.75;G.re(r-w,y,w,z*1.75,{f:th(g).c,r:z*.875});G.tx(r-w/2,y+z*.875,t,z,{f:"O",c:WHITE})};
// A large card: a classic puzzle, the variants with a short line. pw: width of the puzzle
function inhaltGross(r,W,pw,ohne){const x=pw+13,zd=2.75,n=r.v.length,viele=ohne||n>6,tw=W-x-6,L=viele?[]:r.v.map(q=>TW(q.d,zd)>tw?wrap(q.d,zd,tw).slice(0,2):[q.d]),st=viele?5.1:Math.max(8.6,Math.min(10.2,(pw-10)/n)),hs=viele?r.v.map(()=>st):L.map(l=>st+(l.length-1)*3.7),h=Math.max(pw+8,16.5+hs.reduce((a,b)=>a+b,0));
  return{h:h+4,f(G){const T=th(r.g);feldK(G,0,0,W,h,3,T);G.re(4,4,pw,pw,{f:WHITE,r:2});bildVon(G,r.g,"classic",6.5,6.5,pw-5,pw-5,1);G.tx(x,10.6,r.n,6.6,{f:"O",a:"s",base:1,c:stil()===4?T.d:T.t});seitenPille(G,W-4,4.6,String(r.s),4,r.g);kartenMuster(G,T,x+TW(r.n,6.6,"O")+4,W-8-TW(String(r.s),4,"O")-7,6.8,2.8,r.g);let y=19;r.v.forEach((q,i)=>{G.tx(x,y,q.n,3.6,{f:"S",a:"s",base:1});G.tx(W-7.5,y,String(q.s),3.6,{f:"S",a:"e",base:1,c:stil()?T.d:INK});if(!viele)zeilen(G,x,y+3.9,L[i],zd,{c:"#666666"});y+=hs[i]})}}}
// A card over the whole width with a small puzzle, the variants in two columns
function inhaltMittel(r,W,pw){const x=pw+9,z=3.1,n=r.v.length>1?Math.ceil(r.v.length/2):0,h=Math.max(pw+4,12.5+n*4.9),sw=(W-x-7.5-7)/2;
  return{h:h+3,f(G){const T=th(r.g);feldK(G,0,0,W,h,2.5,T);G.re(2,(h-pw)/2,pw,pw,{f:WHITE,r:1.5});bildVon(G,r.g,"classic",3.2,(h-pw)/2+1.2,pw-2.4,pw-2.4,1);G.tx(x,7.6,r.n,5.2,{f:"O",a:"s",base:1});seitenPille(G,W-3,3,String(r.s),3.5,r.g);kartenMuster(G,T,x+TW(r.n,5.2,"O")+4,W-7-TW(String(r.s),3.5,"O")-6.1,4.7,2.4,r.g);if(n)r.v.forEach((q,i)=>{const X=x+(i/n|0)*(sw+7),Y=13.4+(i%n)*4.9;G.tx(X,Y,q.n,Math.min(z,z*(sw-TW(String(q.s),z)-2)/TW(q.n,z)),{a:"s",base:1,c:"#333333"});G.tx(X+sw,Y,String(q.s),z,{a:"e",base:1,c:"#333333"})})}}}
// A line for the rules and the solutions
const inhaltZeile=(R,W)=>({h:8,f(G){const cw=(W-4)/2;R.forEach((r,i)=>{const w=R.length>1?cw:W,x=i*(cw+4);feldK(G,x,0,w,8,2,th());G.tx(x+4,5.45,r.n,3.8,{f:"S",a:"s",base:1});G.tx(x+w-4,5.45,String(r.s),3.8,{f:"O",a:"e",base:1})})}});
function inhaltFluss(B,F,P){const W=WU(F),H=Math.min((F.h-F.top-F.bot)/F.f+1.5,(F.h-F.top-F.frei)/F.f),R=inhaltListe(B,P),S=R.filter(r=>r.k==="spiel"),X=R.filter(r=>r.k!=="spiel"),Z=X.length?inhaltZeile(X,W):null,zh=Z?12:0;
  const legen=E=>{const out=[];let page=[],y=0;if(Z){page.push({y:0,e:Z});y=zh}for(const e of E){if(y+e.h-4>H&&page.length){out.push(page);page=[];y=0}page.push({y,e});y+=e.h}out.push(page);return out};
  // Always one column (Jo): large cards on one page, if need be with a smaller puzzle; a thicker book has two pages for them
  const gross=(n,ohne)=>{for(const pw of[46,40,34]){const A=legen(S.map(r=>inhaltGross(r,W,pw,ohne)));if(A.length<=n)return A}},ein=gross(1)||gross(1,1);if(ein)return ein;
  if(B.umfang>=20&&S.length<=(F.w<160?6:8)){const A=gross(2)||gross(2,1);if(A)return A}
  // many games: flat cards on as few pages as possible, with the largest puzzle that allows this
  return[30,28,26,24,22,20].map(pw=>legen(S.map(r=>inhaltMittel(r,W,pw)))).reduce((a,b)=>b.length<a.length?b:a)}
// ---- Order of all pages. Pads a booklet to a multiple of 4, a book to an even number ---------------------
// ---- Solutions ---------------------------------------------------------------
// Smallest scale of a solution against its puzzle: numbers at least about 5.5 pt, clues about 4.5 pt. Not in the list: .46
const LMIN={sudoku:.42,tentai:.42,kakuro:.56,kakurasu:.6,schiffe:.56,senro:.56,to:.55,kagami:.52,kazu:.52,denki:.56,hanjie:.48,keiro:.5,suiso:.5,takuzu:.45,bitto:.5,fusen:.5,damu:.5,jishaku:.5,naname:.5,boheki:.45},LMAX=.66,ENG=.9; // ENG: a little smaller where that saves a page
// The solutions of one puzzle page in rows, W wide, all with the scale sc. null: too wide
const LBM=new Map(); // the same rows are asked for again and again while the number of pages is searched
function loesungBlock(F,s,W,sc){const k=[F.w,F.h,F.f,F.u,F.k,s.g,s.v,s.lv,s.lay,W,sc].join();if(!LBM.has(k)){if(LBM.size>6000)LBM.clear();LBM.set(k,loesungBlock1(F,s,W,sc))}return LBM.get(k)}
function loesungBlock1(F,s,W,sc){const L=layoutVon(F,s),f=F.f,gx=3.2*f,R=[];let k=0;for(const z of L.rows.join("")){const q=fuss(F,s.g,s.v,z),w=q[0]*sc,h=q[1]*sc,r=R[R.length-1];if(w>W+.2)return null;const e={k:k++,z,w,h};if(r&&r.w+gx+w<=W+.2&&Math.abs(r.h-h)<.35*Math.max(h,r.h)){r.e.push(e);r.w+=gx+w;r.h=Math.max(r.h,h)}else R.push({e:[e],w,h})}
  let y=6.6*f;const E=[];for(const r of R){const n=r.e.length,g=n>1?Math.min(9*f,(W-r.w+gx*(n-1))/(n-1)):0;let x=0;for(const e of r.e){E.push({...e,x,y,sc});x+=e.w+g}y+=r.h+5.6*f}return{h:y,E}}
const lmin=s=>LMIN[s.g]||.46;
// All solution pages: two puzzle pages side by side where both are narrow enough, else one below the other. What is left of a page makes its solutions larger.
function loesungFluss(F,L,mehr=0){const f=F.f,gx=6*f,gy=3*f,R=F.h-F.top-F.bot+4*f-Math.max(0,F.frei-F.bot),cw=(F.u-gx)/2,out=[];
  const reihe=(I,t)=>{const b=I.map(p=>loesungBlock(F,p.s,I.length>1?cw:F.u,Math.min(LMAX,lmin(p.s)*t)));return b.some(q=>!q)?null:{I,b,h:Math.max(...b.map(q=>q.h))}};
  let page=[],y=0;const roh=[],zu=()=>{if(page.length)roh.push(page);page=[];y=0},fertig=page=>{let best=page;for(let t=1.4;t>.92;t-=.05){const Q=page.map(r=>reihe(r.I,t));if(Q.every(Boolean)&&Q.reduce((a,r)=>a+r.h+gy,-gy)<=R){best=Q;break}}out.push({it:best.flatMap(r=>r.I),rows:best})};
  for(let i=0;i<L.length;){let one=reihe([L[i]],ENG);for(let t=ENG-.05;(!one||one.h>R)&&t>.5;t-=.05)one=reihe([L[i]],t);const two=L[i+1]&&reihe([L[i],L[i+1]],ENG),nxt=two&&reihe([L[i+1]],ENG),r=two&&two.h<=R&&two.h<one.h+nxt.h+gy?two:one;if(page.length&&y+r.h>R)zu();page.push(r);y+=r.h+gy;i+=r.I.length}
  zu();for(;mehr>0;mehr--){const n=p=>p.reduce((a,r)=>a+r.I.length,0),i=roh.reduce((a,p,i)=>n(p)>n(roh[a])?i:a,0);let p=roh[i];if(!p||n(p)<2)break;if(p.length<2)p=p[0].I.map(q=>{let one=null;for(let t=ENG;(!one||one.h>R)&&t>.5;t-=.05)one=reihe([q],t);return one});const k=Math.ceil(p.length/2);roh.splice(i,1,p.slice(0,k),p.slice(k))}
  roh.forEach(fertig);return out}
function loesungSeite(G,F,x,p,get){const f=F.f,gx=6*f,karte=stil()===3,H=p.rows.reduce((a,r)=>a+r.h,0),R=F.h-F.top-F.bot+4*f-Math.max(0,F.frei-F.bot),gy=p.rows.length>1?Math.min(9*f,(R-H)/(p.rows.length-1))-(karte?(1.4*f+(F.frei>F.bot?1.9*f:0))/(p.rows.length-1):0):0;let Y=F.top-(karte&&gy?.1:1.5)*f; // frames stand a little lower, clear of the strip
  for(const r of p.rows){const cw=r.I.length>1?(F.u-gx)/2:F.u;r.I.forEach((q,j)=>{const X=x+j*(cw+gx),s=q.s,D=SPIELE[s.g],c=D.c*F.k,J=jobs(s),t=$t("Seite {a}",{a:q.n}),nm=D.n+(s.v==="classic"?"":" "+VARI[s.g].v[s.v].n),w=TW(t,3*f,"B")+2*f;
      const n_=stil(),T=th(s.g);if(n_===2||n_===4){const w2=TW(t,2.8*f,"S")+3.4*f;G.re(X-.8*f,Y-1*f,cw+1.6*f,5.8*f,{f:T.l,r:1.4*f});G.re(X-.8*f,Y-1*f,w2,5.8*f,{f:T.c,r:1.4*f});G.tx(X-.8*f+w2/2,Y+1.9*f,t,2.8*f,{f:"S",c:WHITE});const zz=Math.min(2.9*f,2.9*f*(cw-w2-1.5*f)/TW(nm,2.9*f,"S"));G.tx(X+w2+1.2*f,Y+1.9*f,nm,zz,{a:"s",f:"S",c:T.t})}
      else{if(n_===3)G.re(X-2.2*f,Y-.9*f,cw+4.4*f,Math.min(r.h,F.h-F.frei-Y+.9*f),{s:T.m,w:.3,r:2*f});G.tx(X,Y+3*f,t,3*f,{a:"s",b:1,base:1,c:n_?T.d:INK});G.tx(X+w,Y+3*f,nm,Math.min(2.7*f,2.7*f*(cw-w)/TW(nm,2.7*f)),{a:"s",base:1,c:"#555555"});kartenMuster(G,T,X+w+Math.min(cw-w,TW(nm,2.7*f))+2.5*f,X+cw,Y+.9*f,2.2*f,s.g);G.ln(X,Y+4.6*f,X+cw,Y+4.6*f,n_?.35:.15,n_?T.c:"#8b8b8b")}
      for(const e of r.b[j].E){const sz=D.sz(s.v)[e.z],pz=get(J[e.k]);G.at(X+e.x,Y+e.y,()=>{pz?D.draw(G,pz,2,s.v,sz):leer(G,D.foot(s.v,sz))},c*e.sc);G.tx(X+e.x+(D.li?D.li(s.v,sz)*c*e.sc:0),Y+e.y+e.h+3.1*f,String(q.nr+e.k),2.6*f,{a:"s",b:1,base:1})}});Y+=r.h+gy}}
// How the printer works: "auto" both sides by itself, "hand" the stack is turned over once, "ein" one side only. A booklet needs both sides. (duplex: books saved before)
const druck=B=>{const d=B.opt.druck||(B.opt.duplex===false?"ein":"auto");return d==="ein"&&B.art==="heft"?"hand":d},beide=B=>B.art==="heft"||B.art==="buch"&&druck(B)!=="ein";
// B.lsMehr: that many solution pages more than needed
function aufbau(B){BUNT=B.ton!=="grau";const F=format(B),o=B.opt,P=[];if(o.cover)P.push({t:"cover"});
  const toc=o.inhalt?1:0;let nt=toc;const make=nt=>{const P=[];if(o.cover)P.push({t:"cover"});for(let i=0;i<nt;i++)P.push({t:"inhalt",i});if(o.regeln&&B.seiten.length)regelFluss(B,F).forEach((r,i)=>P.push({t:"regeln",r,i}));
      let nr=1;const L=[];for(const s of B.seiten){const p={t:"raetsel",s,nr};nr+=s.lay.replace(/[~/]/g,"").length;P.push(p);L.push(p)}
      if(o.loesung)for(const l of loesungFluss(F,L,B.lsMehr||0)){P.push({t:"loesung",...l});const n=P.length;l.it.forEach(p=>p.ls=n)}
      const end=o.rueck&&o.cover?1:0;if(B.art==="heft")while((P.length+end)%4)P.push({t:"notiz"});else if(B.art==="buch"&&end&&beide(B)&&P.length%2===0)P.push({t:"notiz"}); // printed on both sides, the back cover must lie outside
      if(end)P.push({t:"rueck"});return P};
  let A=make(nt);if(toc){for(let k=0;k<3;k++){const n=inhaltFluss(B,F,A).length;if(n===nt)break;nt=n;A=make(nt)}}
  let i=0;A.forEach((p,k)=>{p.n=k+1;if(p.t==="raetsel")p.idx=i++});return A}
// As many puzzle pages as fit into the wanted number of pages
function auto(B){const seq=[];let best=null;const t=B.umfang;B.lsMehr=0;let lo=1,hi=t;const at=n=>{B.seiten=plane(B,n);return aufbau(B)};
  while(lo<hi){const m=lo+hi+1>>1,A=at(m);A.length<=t?lo=m:hi=m-1}let A=at(lo);for(let k=0;k<4;k++){const n=A.filter(p=>p.t==="notiz").length;if(!n)break;const C=at(lo+1);if(C.length<=t){lo++;A=C}else{A=at(lo);break}}
  // one more puzzle page can bring a solution page with it: then the solutions get the free page and more room, so that the number is met
  for(let m=t-A.length,k=1;m>0&&m<4&&k<=m;k++){B.lsMehr=k;const C=aufbau(B);if(C.length<=t)A=C}
  return A}
// ---- Colours and cover ---------------------------------------------------------
const FARBEN={anthrazit:{n:$t("Anthrazit##Farbe"),a:"#1d1e20",b:"#2b2c2f",c:"#c9b17a",t:"#f1ede4"},titan:{n:$t("Titan##Farbe"),a:"#3a3f45",b:"#4c525a",c:"#d5dbe2",t:"#ffffff"},saphir:{n:$t("Saphir##Farbe"),a:"#142640",b:"#1f3a5f",c:"#8fbbe8",t:"#f2f6fb"},smaragd:{n:$t("Smaragd##Farbe"),a:"#0f2e27",b:"#1a463b",c:"#8fd0b2",t:"#f0f7f3"},amethyst:{n:$t("Amethyst##Farbe"),a:"#2b1d3d",b:"#40305a",c:"#c5a6ea",t:"#f7f3fc"},petrol:{n:$t("Petrol##Farbe"),a:"#0c3238",b:"#164a52",c:"#7fd0d6",t:"#eef8f9"},espresso:{n:$t("Espresso##Farbe"),a:"#2e2018",b:"#463226",c:"#dcb48a",t:"#fbf5ef"},rubin:{n:$t("Rubin##Farbe"),a:"#3c1420",b:"#581f30",c:"#ec9fae",t:"#fdf3f5"}};
// Own colours (Jo, 2026-12-30): cover.farbe "eigen" and cover.eigen {h,m,k}: hue of the background, hue of the pattern (0 to 360), strength (0 to 100).
// All tones of a book are worked out in OKLCH with a fixed lightness, so title, headings and pattern can be read in every colour. Never let the reader choose the lightness
const oklch=(L,C,h)=>{const w=h*Math.PI/180;for(;;C-=.003){const a=C*Math.cos(w),b=C*Math.sin(w),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3,v=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];
  if(C<=0||v.every(x=>x>=-.0005&&x<=1.0005))return"#"+v.map(x=>{x=Math.min(1,Math.max(0,x));return Math.round((x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055)*255).toString(16).padStart(2,"0")}).join("")}};
const eigenTon={},eigenFarbe=({h,m,k})=>{const s=k/100,q=h+"|"+m+"|"+k;if(eigenTon.q!==q){eigenTon.q=q;eigenTon.f={a:oklch(.25+.17*s,.018+.13*s,h),b:oklch(.34+.15*s,.025+.135*s,h),c:oklch(.8+.05*s,.05+.09*s,m),t:oklch(.975,.008,h),k:oklch(.5,.03+.14*s,m)}}return eigenTon.f};
// Where the own colours start: at the hues of the colour chosen before
const EIGEN0={anthrazit:[265,87],titan:[250,250],saphir:[256,250],smaragd:[175,162],amethyst:[305,303],petrol:[210,205],espresso:[50,68],rubin:[8,8]};
// The colours of a cover: a paper, b soft area, c accent, t text, k accent on white
const farbVon=c=>{if(c.farbe==="eigen"&&c.eigen)return eigenFarbe(c.eigen);const f=FARBEN[c.farbe]?c.farbe:"anthrazit";return{...FARBEN[f],k:AKZENT[f]}};
const mixc=(a,b,t)=>{const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),x=p(a),y=p(b);return"#"+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,"0")).join("")};
// ---- One page ------------------------------------------------------------------
// Title bar of a page: game and variant at the binding side, the page number large at the outer edge, a line below
function kopf(G,F,x,rechts,nr,t1,t2,sub,ref,g0,gz){const f=F.f,S=stil(),T=th(g0),e=S===2?2.6*f:0,y0=F.kopf+(S===2?.5*f:0),y=y0+(S===2&&!sub&&!ref?2.6*f:0),X=x+e,U=F.u-2*e,R=X+U,Z0=6.4*f,NR=nr==null?"":String(nr),wb=S>1?Math.max(TW(NR,5*f,"O")+4.4*f,9*f):0,wn=nr==null?0:(S>1?wb:TW(NR,Z0,"O"))+(S>1?5:8)*f,w1=TW(t1,Z0,"O"),w2=t2?TW(t2,Z0)+2.4*f:0,q=Math.min(1,(U-wn)/(w1+w2)),z=Z0*q,x0=rechts?X:R-(w1+w2)*q,g=S?T.d:"#4a4a4a",gr="#4a4a4a";
  if(S===2)G.re(x,y0-6*f,F.u,13.6*f,{f:T.l,r:2.4*f});
  G.tx(x0,y,t1,z,{a:"s",f:"O",base:1,c:T.t});if(t2)G.tx(x0+(w1+2.4*f)*q,y,t2,z,{a:"s",base:1,c:g});const o=rechts?x+F.u:x,in_=rechts?-1:1;
  if(nr!=null){if(S===2){G.re(rechts?o-wb-1.6*f:o,y0-6*f,wb+1.6*f,13.6*f,{f:T.c,r:2.4*f});G.tx(o+in_*(wb+1.6*f)/2,y0+.8*f,NR,6*f,{f:"O",c:WHITE})}
    else if(S>2){const by=y-4.9*f,h=6.6*f;S===4?G.re(rechts?o-wb:o,by,wb,h,{f:T.c,r:h*.5}):G.re(rechts?o-wb+.2:o+.2,by,wb-.4,h,{s:T.c,w:.45*f,r:h*.5});G.tx(o+in_*wb/2,by+h/2,NR,4.7*f,{f:"O",c:S===4?WHITE:T.d})}
    else G.tx(rechts?R:X,y,NR,Z0,{a:rechts?"e":"s",f:"O",base:1,c:S?T.c:INK})}
  const off=S===2?in_*(wb+1.2*f):0,wr=ref?TW(ref,3*f,"B")+6*f:0,W2=U-Math.abs(off);if(sub){const zs=3*f*Math.min(1,(W2-wr)/TW(sub,3*f));G.tx(rechts?X:R,y+5*f,sub,zs,{a:rechts?"s":"e",base:1,c:gr})}if(ref)G.tx((rechts?R:X)+off,y+5*f,ref,3*f,{a:rechts?"e":"s",b:1,base:1,c:S?T.t:INK});
  if(S===3){const h=(gz?3.4:3)*f,w=gz?F.u:F.u*.36,yy=y+7.3*f,xo=gz?x:rechts?x+F.u-w:x;streifen(G,T,xo,yy,w,h,g0);if(!gz)rechts?G.ln(x,yy+h/2,xo-1.5*f,yy+h/2,.35,T.c):G.ln(xo+w+1.5*f,yy+h/2,x+F.u,yy+h/2,.35,T.c)}
  else if(S!==2)G.ln(x,y+7.4*f,x+F.u,y+7.4*f,S?.6:.35,T.c)}
// get(job): the puzzle or null while it is still being made
// A right-hand page, with the margin for binding on its left. Printed on one side only, every page is one
const rechteSeite=(B,i)=>B.art==="blatt"||!beide(B)||i%2===0;
// In a black and white book the page as it leaves the printer: every colour that is left becomes its grey
const grauVon=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),h=Math.round(v[0]*.299+v[1]*.587+v[2]*.114).toString(16).padStart(2,"0");return"#"+h+h+h};
function seite(G,B,P,i,get){BUNT=B.ton!=="grau";const n=G.o.length;seiteBunt(G,B,P,i,get);if(!BUNT)for(const o of G.o.slice(n))o.forEach((c,k)=>{if(!(o[0]==="t"&&k===3)&&typeof c==="string"&&/^#[0-9a-f]{6}$/i.test(c))o[k]=grauVon(c)})}
function seiteBunt(G,B,P,i,get){const F=format(B),p=P[i],o=B.opt,rechts=rechteSeite(B,i),x=rechts?F.i:F.a,f=F.f,W=F.w,H=F.h;
  if(p.t==="cover"||p.t==="rueck")return umschlag(G,B,P,W,H,p.t==="rueck");
  const sg=B.stilG??2;THEMA={stil:BUNT?B.stil:sg===5?3:sg,muster:!BUNT&&sg===5,farbe:farbVon(B.cover),motiv:motivVon(B),spiele:B.spiele};const K=(a,b,c,d,g)=>kopf(G,F,x,rechts,p.n,a,b,c,d,g,p.t==="inhalt"||p.t==="regeln");
  G.tx(rechts?x+F.u:x,H-F.fu,RECHTE(),1.65*f,{a:rechts?"e":"s",base:1,c:"#a3a3a3"});
  if(o.perf&&B.art==="buch"){const X=rechts?8:W-8;G.ln(X,0,X,H,.12,"#9a9a9a",[1.6,1.4])}
  if(o.loch&&B.art==="buch"){const X=rechts?(o.perf?12.5:10):W-(o.perf?12.5:10);for(const d of[-40,40]){G.ci(X,H/2+d,.5,{s:"#b0b0b0",w:.1});G.ln(X-1.6,H/2+d,X+1.6,H/2+d,.1,"#c4c4c4");G.ln(X,H/2+d-1.6,X,H/2+d+1.6,.1,"#c4c4c4")}}
  if(p.t==="inhalt"||p.t==="regeln"){K(p.t==="inhalt"?$t("Inhalt"):$t("So geht’s"));for(const{y,e}of p.t==="inhalt"?inhaltFluss(B,F,P)[p.i]||[]:p.r)G.at(x,F.top+y*f,()=>e.f(G),f);return}
  if(p.t==="notiz"){K($t("Notizen"));const q=5;for(let a=0;a<=Math.floor(F.u/q);a++)for(let b=0;b<=Math.floor((H-F.top-Math.max(F.bot,F.frei))/q);b++)G.ci(x+(F.u%q)/2+a*q,F.top+b*q,.16,{f:"#b5b5b5"});return}
  if(p.t==="raetsel"){const s=p.s,V=VARI[s.g].v[s.v];K(SPIELE[s.g].n,V.n,s.v==="classic"?"":V.d,p.ls?$t("Lösung auf Seite {a}",{a:p.ls}):"",s.g);raetselFeld(G,F,x,F.top-F.heb,p,get,0,rechts);return}
  if(p.t==="loesung"){K($t("Lösungen"),p.it.length>1?$t("Seite {a} bis {b}",{a:p.it[0].n,b:p.it[p.it.length-1].n}):$t("Seite {a}",{a:p.it[0].n}));loesungSeite(G,F,x,p,get);return}}
const layoutVon=(F,s)=>layouts(F,s.g,s.v,s.lv).find(l=>l.id===s.lay)||{id:s.lay,st:s.lay[0]==="~",rows:s.lay.replace("~","").split("/"),n:s.lay.replace(/[~/]/g,"").length};
const leer=(G,ft)=>{G.re(0,0,ft[0],ft[1],{f:"#f3f3f3",r:.2})};
function raetselFeld(G,F,x,y,p,get,sol,rechts){const s=p.s,D=SPIELE[s.g],L=layoutVon(F,s),J=jobs(s),c=D.c*F.k,f=F.f*(sol?1.2:1);plaetze(F,s.g,s.v,L,rechts).forEach((q,k)=>{const sz=D.sz(s.v)[q.z],pz=get(J[k]),X=x+q.x+(D.li?D.li(s.v,sz)*c:0),Y=y+q.y+q.h+3.9*f,r=1.35*f,l=LVN[s.lv];
    // below the frame: diamond (empty, half, full), number, level
    const P=[[X+.5+r,Y-1.1*f-r],[X+.5+2*r,Y-1.1*f],[X+.5+r,Y-1.1*f+r],[X+.5,Y-1.1*f]];const dc=stil()?th(s.g).c:INK;if(l===2)G.po([P[3],P[1],P[2]],{f:dc});G.po(P,{f:l===3?dc:0,s:dc,w:.22});
    const n=String(p.nr+k);G.tx(X+4.6*f,Y,n,3*f,{a:"s",b:1,base:1});if(!sol)G.tx(X+4.6*f+TW(n,3*f,"B")+1.6*f,Y,LVW[s.lv],2.7*f,{a:"s",base:1,c:"#666666"});
    G.at(x+q.x,y+q.y,()=>{pz?D.draw(G,pz,sol,s.v,sz):leer(G,D.foot(s.v,sz))},c)})}
// All puzzles that a list of pages needs
function braucht(B,P,i){const p=P[i];if(!p)return[];if(p.t==="raetsel")return jobs(p.s);if(p.t==="loesung")return p.it.flatMap(q=>jobs(q.s));return[]}
// ---- Sheets for the printer -----------------------------------------------------
function bogen(B,P,ops){const F=format(B),o=B.opt,n=P.length,S=[];
  if(B.art==="heft"){const[pw,ph]=PAPIER[B.papier],w=ph,h=pw,hw=w/2,front=[],back=[];const pt=(i,x)=>i<n?{ops:ops(i),x:x+(hw-F.w)/2,y:(h-F.h)/2,w:F.w,h:F.h}:null;
    for(let k=0;k<n/4;k++){front.push([n-1-2*k,2*k]);back.push([2*k+1,n-2-2*k])}
    // marks for folding: 10 mm, because most printers leave the outer 3 to 6 mm of the paper white
    const mk=([a,b])=>{const parts=[pt(a,0),pt(b,hw)].filter(Boolean),G=new Zeichnung();if(o.linien){G.ln(hw,0,hw,10,.2,"#8b8b8b");G.ln(hw,h-10,hw,h,.2,"#8b8b8b")}parts.push({ops:G.o,x:0,y:0,w,h});return{w,h,parts}};
    // printers turn the paper over its long edge unless told otherwise: then the back of a landscape sheet has to stand on its head. By hand the stack is turned over the short edge. um: the other way round
    const auto=druck(B)==="auto",kehr=s=>auto===!!o.um?s:{...s,parts:s.parts.map(t=>({...t,x:w-t.x-t.w,y:h-t.y-t.h,rot:true}))};
    if(auto)front.forEach((f,k)=>S.push(mk(f),kehr(mk(back[k]))));else{front.forEach(f=>S.push(mk(f)));back.forEach(f=>S.push(kehr(mk(f))))}return S}
  if(F.half){const[pw,ph]=PAPIER[B.papier],w=ph,h=pw,hw=w/2;for(let i=0;i<n;i+=2){const G=new Zeichnung(),parts=[];for(const k of[0,1])if(i+k<n)parts.push({ops:ops(i+k),x:k*hw+(hw-F.w)/2,y:(h-F.h)/2,w:F.w,h:F.h});if(o.linien)G.ln(hw,0,hw,h,.15,"#8b8b8b",[2,1.6]);parts.push({ops:G.o,x:0,y:0,w,h});S.push({w,h,parts})}return S}
  const blatt=i=>S.push({w:F.w,h:F.h,parts:[{ops:i<n?ops(i):[],x:0,y:0,w:F.w,h:F.h}]});
  // turned over by hand: all fronts, then all backs, with an empty one if the last sheet has none
  if(beide(B)&&druck(B)==="hand"){for(let i=0;i<n;i+=2)blatt(i);for(let i=1;i<=n;i+=2)if(i<n||n%2)blatt(i);return S}
  for(let i=0;i<n;i++)blatt(i);return S}
const blaetter=(B,P)=>B.art==="heft"?Math.ceil(P.length/4):format(B).half?Math.ceil(P.length/2):beide(B)?Math.ceil(P.length/2):P.length;
// A fresh book
// The theme set in the app (gemeinsam/farbwelt/) is the first choice for the cover; the high contrast one has no cover of its own. gew: chosen by hand in "Layout", then it stays; else it follows the app
const appFarbe=()=>{let t;try{t=localStorage.getItem("dk-thm")}catch(e){}return FARBEN[t]?t:"anthrazit"};
// The games of a fresh book: the favourites of the app (dk-fav) that can be printed, else three well known ones. vor: what was proposed, so a book not touched yet follows the favourites
const favs=()=>{let f;try{f=JSON.parse(localStorage.getItem("dk-fav"))}catch(e){}return Array.isArray(f)?f:[]};
const vorwahl=()=>{const a=favs(),f=Object.keys(SPIELE).filter(g=>a.includes(g));return f.length?f:["sudoku","bruecken","slitherlink"]};
// Letter where printers have it (the region of the device, not the language of the app), else A4
const papier0=()=>/[-_](US|CA|MX|CO|CL|VE|CR|GT|PA|DO|SV|NI|HN|PR|PH)\b/i.test(navigator.language||"")?"Letter":"A4",TITEL0=$t("Mein Rätselbuch");
const neuesBuch=()=>({spiele:vorwahl(),vor:vorwahl().join(),art:"heft",papier:papier0(),gross:false,zwei:false,umfang:16,arten:"einige",stufe:"gemischt",groesse:"gemischt",je:{},wurf:1+Math.floor(Math.random()*9999),seiten:[],eigen:false,
  ton:"bunt",stil:2,stilG:2,cover:{motiv:"teile",farbe:appFarbe(),gew:false,hell:false,titel:TITEL0,unter:"",band:"",s:1+Math.floor(Math.random()*999)},opt:{cover:true,rueck:true,inhalt:true,regeln:true,loesung:true,druck:"auto",linien:true,perf:false,loch:false,um:false}});
