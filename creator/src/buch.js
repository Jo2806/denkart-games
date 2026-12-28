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
function stufe(B,g,i,n,r,gi){const m=cfgOf(B,g).lv||B.stufe;if(LVS.includes(m))return m;if(m==="steigend"&&n<3)return LVS[(gi+i)%3];if(m==="steigend")return LVS[Math.min(2,Math.floor(i*3/Math.max(1,n)))];return LVS[Math.floor(r()*3)]}
// n puzzle pages, shared out among the games in their order
function verteile(B,n){const G=B.spiele,fix=G.map(g=>cfgOf(B,g).n||0),open=G.filter((_,i)=>!fix[i]).length;let rest=n-fix.reduce((a,b)=>a+b,0);const out=fix.slice();if(open){const base=Math.max(0,Math.floor(rest/open));let ex=Math.max(0,rest-base*open);G.forEach((g,i)=>{if(!fix[i]){out[i]=base+(ex>0?1:0);ex--}})}return out}
function plane(B,n){const F=format(B),r=rngOf(B.wurf*7919+13),N=verteile(B,n),out=[];
  B.spiele.forEach((g,gi)=>{const m=N[gi],rr=rngOf(B.wurf*7919+gi*331+HASH(g));if(!m)return;const V=varAuswahl(B,g,rr).filter(v=>layouts(F,g,v,"mittel").length),order=vars(g).filter(v=>V.includes(v)),take=V.slice(0,Math.max(1,m)),use=order.filter(v=>take.includes(v));
    if(!use.length)return;let last="",k=0;use.forEach((v,vi)=>{const c=Math.floor(m/use.length)+(vi<m%use.length?1:0);for(let i=0;i<c;i++){const lv=stufe(B,g,c>2?i:k,c>2?c:m,rr,gi);k++;const lay=layoutWahl(F,B,g,v,lv,rr,last);last=lay;out.push({id:pid(),g,v,lv,lay,s:1+Math.floor(rr()*9e5)})}})});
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
const stil=()=>THEMA.stil||0,th=g=>{const n=stil();if(!n)return{c:INK,d:"#555555",l:"#f1f1f1",m:"#8b8b8b",t:INK};if(!BUNT)return GRAU;const f=n===4&&g?JEDEM[Math.max(0,THEMA.spiele.indexOf(g))%8]:THEMA.farbe;return thV(AKZENT[f],FARBEN[f].a)};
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
  if(m==="linien"){const u=h*.8,k=Math.floor(w/u),z=w/k,e=h*.24,K=[[0,h]];let up=1,i=0;while(i<k){const l=Math.min(k-i,1+Math.floor(r()*2.6));i+=l;const Y=up?h:0;K.push([i*z,Y]);if(i<k){up=1-up;K.push([i*z,up?h:0])}}const P=[];K.forEach((v,i)=>{const a=K[i-1],b=K[i+1];if(!a||!b){P.push(v);return}const D=(p,q)=>[Math.sign(q[0]-p[0]),Math.sign(q[1]-p[1])],d1=D(a,v),d2=D(v,b);for(let t=0;t<=6;t++){const f=t/6;P.push([v[0]-d1[0]*e*(1-f)**2+d2[0]*e*f*f,v[1]-d1[1]*e*(1-f)**2+d2[1]*e*f*f])}});G.po(P.map(([a,b])=>[x+a,y+b]),{s:T.c,w:h*.17,open:1,cap:1})}
  else if(m==="stadt"){let X=0;while(X<w-.5){const b=Math.min(w-X,h*(.42+.25*r())),t=h*(.35+.65*r());G.re(x+X,y+h-t,b*.9,t,{f:A[Math.floor(r()*3)]});for(let k=t-.55*h*.3;k>h*.25;k-=h*.26)G.re(x+X+b*.3,y+h-k,b*.3,h*.1,{f:WHITE});X+=b}G.ln(x,y+h,x+w,y+h,.3,T.c)}
  else if(m==="mosaik"){for(let i=0;i<n;i++){const X=x+i*q,a=A[Math.floor(r()*3)],b=A.filter(v=>v!==a)[Math.floor(r()*2)],t=Math.floor(r()*4),v=Math.floor(r()*4);G.re(X,y,q,h,{f:a});if(t===0)G.ci(X+q/2,y+h/2,h*.3,{f:b});else if(t===1)G.po([[X,y],[X+q,y],[X,y+h]],{f:b});else{const sx=v&1?-1:1,sy=v>>1?-1:1,cx=X+(v&1)*q,cy=y+(v>>1)*h,P=[[cx,cy]];for(let e=0;e<=10;e++){const u=e*Math.PI/20;P.push([cx+sx*q*Math.cos(u),cy+sy*h*Math.sin(u)])}G.po(P,{f:b})}}}
  else if(m==="inseln"){const k=Math.floor(w/(h*2.4)),z=w/k,Y=y+h/2,R=h*.42;for(let i=0;i<k-1;i++){const a=x+(i+.5)*z+R,b=a+z-2*R,v=Math.floor(r()*3);if(v)for(const o of v===2?[-.13*h,.13*h]:[0])G.ln(a,Y+o,b,Y+o,h*.09,T.c)}for(let i=0;i<k;i++)G.ci(x+(i+.5)*z,Y,R,{f:i%4?WHITE:T.c,s:T.c,w:h*.1})}
  else if(m==="kosmos"){G.ln(x,y+h/2,x+w,y+h/2,.2,T.m);let X=h*.6;while(X<w-h*.6){const g=r(),R=g<.25?h*.42:g<.55?h*.26:h*.12;G.ci(x+X,y+h/2,R+h*.12,{f:WHITE});g<.4&&g>.25?G.ci(x+X,y+h/2,R,{s:T.c,w:h*.1}):G.ci(x+X,y+h/2,R,{f:A[Math.floor(r()*2)]});X+=h*(1.1+r()*1.6)}}
  else if(m==="schlicht"){const k=Math.floor(w/(h*2.2)),Y=y+h/2;G.ln(x,Y,x+w,Y,.25,T.m);for(let i=0;i<k;i++){const X=x+(i+.5)*w/k;for(const[e,f]of[[.62,WHITE],[.5,i%2?WHITE:T.c]])G.po([[X,Y-e*h],[X+e*h,Y],[X,Y+e*h],[X-e*h,Y]],{f,s:e<.6?T.c:0,w:h*.09})}}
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
function regelFluss(B,F){const W=WU(F),H=(F.h-F.top-F.bot)/F.f+1,used=new Map();for(const s of B.seiten){if(!used.has(s.g))used.set(s.g,[]);const a=used.get(s.g);if(!a.includes(s.v))a.push(s.v)}
  const spiel=(g,eng)=>{const V=vars(g).filter(v=>v!=="classic"&&used.get(g).includes(v)),E=[spielKopf(g,W,eng)];if(V.length)E.push({h:eng?8.8:14,f:G=>pille(G,0,eng?1:4.6,V.length>1?"Spielvarianten":"Spielvariante",3.1,g)},...karten(g,V,W,eng));E.g=g;E.sum=E.reduce((a,e)=>a+e.h,0)-3;return E};
  const weiter=g=>({h:11,f(G){const n=SPIELE[g].n;G.tx(0,5,n,5.4,{f:"O",a:"s",base:1});G.tx(TW(n,5.4,"O")+2.6,5,"weitere Spielvarianten",3.6,{a:"s",base:1,c:"#666666"})}});
  // Free room on a page goes between its games, so that they stand clearly apart
  const luft=(page,rest)=>{const n=page.filter((p,i)=>i&&p.neu).length,d=n?Math.max(0,Math.min(10,rest/n)):0;let k=0;page.forEach((p,i)=>{if(i&&p.neu)k++;p.y+=k*d});for(let i=page.length;i-->1;)if(page[i].neu){const a=page[i-1].y+page[i-1].e.h-3,b=page[i].y,g=page[i].g;page.push({y:(a+b)/2,e:{f(G){stil()===3?streifen(G,th(),0,-1.3,W,2.6,g):G.ln(0,0,W,0,.5,th().c)}}})}};
  // A game starts on a new page when it fits there as a whole but not here
  const legen=T=>{const out=[];let page=[],y=0;const neu=()=>{luft(page,H-y+3);out.push(page);page=[];y=0};for(const E of T){const y0=y;if(y)y+=12;const n=E.sum<=H?E.sum:E.slice(0,3).reduce((a,e)=>a+e.h,0);if(page.length&&y+n>H){y=y0;neu()}E.forEach((e,i)=>{if(i&&y+e.h-3>H){neu();const w=weiter(E.g);page.push({y,e:w});y+=w.h}page.push({y,e,neu:!i,g:E.g});y+=e.h})}if(page.length)neu();return out};
  const G=[...used.keys()],weit=G.map(g=>spiel(g)),eng=G.map(g=>spiel(g,1)),A=[weit,weit.map((E,i)=>E.sum>H&&eng[i].sum<=H?eng[i]:E),eng].map(legen);return A.reduce((a,b)=>b.length<a.length?b:a)}
// ---- Contents page -----------------------------------------------------------
function inhaltListe(B,P){const R=[];let last=null;P.forEach((p,i)=>{if(p.t==="regeln"&&!R.some(r=>r.k==="regeln"))R.push({k:"regeln",n:"So geht’s",s:i+1});if(p.t==="raetsel"){const S=p.s;if(!last||last.g!==S.g){last={k:"spiel",g:S.g,n:SPIELE[S.g].n,s:i+1,v:[]};R.push(last)}const v=last.v[last.v.length-1];if(!v||v.v!==S.v)last.v.push({v:S.v,n:VARI[S.g].v[S.v].n,d:S.v==="classic"?"Die Grundregeln":VARI[S.g].v[S.v].d,s:i+1})}if(p.t==="loesung"&&!R.some(r=>r.k==="loesung"))R.push({k:"loesung",n:"Lösungen",s:i+1})});return R}
const seitenPille=(G,r,y,t,z,g)=>{const w=TW(t,z,"O")+z*1.75;G.re(r-w,y,w,z*1.75,{f:th(g).c,r:z*.875});G.tx(r-w/2,y+z*.875,t,z,{f:"O",c:WHITE})};
// A large card: a classic puzzle, the variants with a short line. pw: width of the puzzle
function inhaltGross(r,W,pw,ohne){const x=pw+13,zd=2.75,n=r.v.length,viele=ohne||n>6,tw=W-x-6,L=viele?[]:r.v.map(q=>TW(q.d,zd)>tw?wrap(q.d,zd,tw).slice(0,2):[q.d]),st=viele?5.1:Math.max(8.6,Math.min(10.2,(pw-10)/n)),hs=viele?r.v.map(()=>st):L.map(l=>st+(l.length-1)*3.7),h=Math.max(pw+8,16.5+hs.reduce((a,b)=>a+b,0));
  return{h:h+4,f(G){const T=th(r.g);feldK(G,0,0,W,h,3,T);G.re(4,4,pw,pw,{f:WHITE,r:2});bildVon(G,r.g,"classic",6.5,6.5,pw-5,pw-5,1);G.tx(x,10.6,r.n,6.6,{f:"O",a:"s",base:1,c:stil()===4?T.d:T.t});seitenPille(G,W-4,4.6,String(r.s),4,r.g);kartenMuster(G,T,x+TW(r.n,6.6,"O")+4,W-8-TW(String(r.s),4,"O")-7,6.8,2.8,r.g);let y=19;r.v.forEach((q,i)=>{G.tx(x,y,q.n,3.6,{f:"S",a:"s",base:1});G.tx(W-7.5,y,String(q.s),3.6,{f:"S",a:"e",base:1,c:stil()?T.d:INK});if(!viele)zeilen(G,x,y+3.9,L[i],zd,{c:"#666666"});y+=hs[i]})}}}
// A card over the whole width with a small puzzle, the variants in two columns
function inhaltMittel(r,W,pw){const x=pw+9,z=3.1,n=r.v.length>1?Math.ceil(r.v.length/2):0,h=Math.max(pw+4,12.5+n*4.9),sw=(W-x-7.5-7)/2;
  return{h:h+3,f(G){const T=th(r.g);feldK(G,0,0,W,h,2.5,T);G.re(2,(h-pw)/2,pw,pw,{f:WHITE,r:1.5});bildVon(G,r.g,"classic",3.2,(h-pw)/2+1.2,pw-2.4,pw-2.4,1);G.tx(x,7.6,r.n,5.2,{f:"O",a:"s",base:1});seitenPille(G,W-3,3,String(r.s),3.5,r.g);kartenMuster(G,T,x+TW(r.n,5.2,"O")+4,W-7-TW(String(r.s),3.5,"O")-6.1,4.7,2.4,r.g);if(n)r.v.forEach((q,i)=>{const X=x+(i/n|0)*(sw+7),Y=13.4+(i%n)*4.9;G.tx(X,Y,q.n,z,{a:"s",base:1,c:"#333333"});G.tx(X+sw,Y,String(q.s),z,{a:"e",base:1,c:"#333333"})})}}}
// A line for the rules and the solutions
const inhaltZeile=(R,W)=>({h:8,f(G){const cw=(W-4)/2;R.forEach((r,i)=>{const w=R.length>1?cw:W,x=i*(cw+4);feldK(G,x,0,w,8,2,th());G.tx(x+4,5.45,r.n,3.8,{f:"S",a:"s",base:1});G.tx(x+w-4,5.45,String(r.s),3.8,{f:"O",a:"e",base:1})})}});
function inhaltFluss(B,F,P){const W=WU(F),H=(F.h-F.top-F.bot)/F.f+1.5,R=inhaltListe(B,P),S=R.filter(r=>r.k==="spiel"),X=R.filter(r=>r.k!=="spiel"),Z=X.length?inhaltZeile(X,W):null,zh=Z?12:0;
  const legen=E=>{const out=[];let page=[],y=0;if(Z){page.push({y:0,e:Z});y=zh}for(const e of E){if(y+e.h-4>H&&page.length){out.push(page);page=[];y=0}page.push({y,e});y+=e.h}out.push(page);return out};
  // Always one column (Jo): large cards on one page, if need be with a smaller puzzle; a thicker book has two pages for them
  const gross=(n,ohne)=>{for(const pw of[46,40,34]){const A=legen(S.map(r=>inhaltGross(r,W,pw,ohne)));if(A.length<=n)return A}},ein=gross(1)||gross(1,1);if(ein)return ein;
  if(B.umfang>=20&&S.length<=(F.w<160?6:8)){const A=gross(2)||gross(2,1);if(A)return A}
  // many games: flat cards on as few pages as possible, with the largest puzzle that allows this
  return[30,28,26,24,22,20].map(pw=>legen(S.map(r=>inhaltMittel(r,W,pw)))).reduce((a,b)=>b.length<a.length?b:a)}
// ---- Order of all pages. Pads a booklet to a multiple of 4, a book to an even number ---------------------
// ---- Solutions ---------------------------------------------------------------
// Smallest scale of a solution against its puzzle: numbers at least about 5.5 pt, clues about 4.5 pt. Not in the list: .46
const LMIN={sudoku:.42,tentai:.42,kakuro:.56,kakurasu:.6,schiffe:.56,senro:.56,to:.55,kagami:.52,kazu:.52,denki:.56,hanjie:.48},LMAX=.66,ENG=.9; // ENG: a little smaller where that saves a page
// The solutions of one puzzle page in rows, W wide, all with the scale sc. null: too wide
const LBM=new Map(); // the same rows are asked for again and again while the number of pages is searched
function loesungBlock(F,s,W,sc){const k=[F.w,F.h,F.f,F.u,F.k,s.g,s.v,s.lv,s.lay,W,sc].join();if(!LBM.has(k)){if(LBM.size>6000)LBM.clear();LBM.set(k,loesungBlock1(F,s,W,sc))}return LBM.get(k)}
function loesungBlock1(F,s,W,sc){const L=layoutVon(F,s),f=F.f,gx=3.2*f,R=[];let k=0;for(const z of L.rows.join("")){const q=fuss(F,s.g,s.v,z),w=q[0]*sc,h=q[1]*sc,r=R[R.length-1];if(w>W+.2)return null;const e={k:k++,z,w,h};if(r&&r.w+gx+w<=W+.2&&Math.abs(r.h-h)<.35*Math.max(h,r.h)){r.e.push(e);r.w+=gx+w;r.h=Math.max(r.h,h)}else R.push({e:[e],w,h})}
  let y=6.6*f;const E=[];for(const r of R){const n=r.e.length,g=n>1?Math.min(9*f,(W-r.w+gx*(n-1))/(n-1)):0;let x=0;for(const e of r.e){E.push({...e,x,y,sc});x+=e.w+g}y+=r.h+5.6*f}return{h:y,E}}
const lmin=s=>LMIN[s.g]||.46;
// All solution pages: two puzzle pages side by side where both are narrow enough, else one below the other. What is left of a page makes its solutions larger.
function loesungFluss(F,L,mehr=0){const f=F.f,gx=6*f,gy=3*f,R=F.h-F.top-F.bot+4*f,cw=(F.u-gx)/2,out=[];
  const reihe=(I,t)=>{const b=I.map(p=>loesungBlock(F,p.s,I.length>1?cw:F.u,Math.min(LMAX,lmin(p.s)*t)));return b.some(q=>!q)?null:{I,b,h:Math.max(...b.map(q=>q.h))}};
  let page=[],y=0;const roh=[],zu=()=>{if(page.length)roh.push(page);page=[];y=0},fertig=page=>{let best=page;for(let t=1.4;t>.92;t-=.05){const Q=page.map(r=>reihe(r.I,t));if(Q.every(Boolean)&&Q.reduce((a,r)=>a+r.h+gy,-gy)<=R){best=Q;break}}out.push({it:best.flatMap(r=>r.I),rows:best})};
  for(let i=0;i<L.length;){let one=reihe([L[i]],ENG);for(let t=ENG-.05;(!one||one.h>R)&&t>.5;t-=.05)one=reihe([L[i]],t);const two=L[i+1]&&reihe([L[i],L[i+1]],ENG),nxt=two&&reihe([L[i+1]],ENG),r=two&&two.h<=R&&two.h<one.h+nxt.h+gy?two:one;if(page.length&&y+r.h>R)zu();page.push(r);y+=r.h+gy;i+=r.I.length}
  zu();for(;mehr>0;mehr--){const n=p=>p.reduce((a,r)=>a+r.I.length,0),i=roh.reduce((a,p,i)=>n(p)>n(roh[a])?i:a,0);let p=roh[i];if(!p||n(p)<2)break;if(p.length<2)p=p[0].I.map(q=>{let one=null;for(let t=ENG;(!one||one.h>R)&&t>.5;t-=.05)one=reihe([q],t);return one});const k=Math.ceil(p.length/2);roh.splice(i,1,p.slice(0,k),p.slice(k))}
  roh.forEach(fertig);return out}
function loesungSeite(G,F,x,p,get){const f=F.f,gx=6*f,karte=stil()===3,H=p.rows.reduce((a,r)=>a+r.h,0),R=F.h-F.top-F.bot+4*f,gy=p.rows.length>1?Math.min(9*f,(R-H)/(p.rows.length-1))-(karte?1.4*f/(p.rows.length-1):0):0;let Y=F.top-(karte&&gy?.1:1.5)*f; // frames stand a little lower, clear of the strip
  for(const r of p.rows){const cw=r.I.length>1?(F.u-gx)/2:F.u;r.I.forEach((q,j)=>{const X=x+j*(cw+gx),s=q.s,D=SPIELE[s.g],c=D.c*F.k,J=jobs(s),t="Seite "+q.n,nm=D.n+(s.v==="classic"?"":" "+VARI[s.g].v[s.v].n),w=TW(t,3*f,"B")+2*f;
      const n_=stil(),T=th(s.g);if(n_===2||n_===4){const w2=TW(t,2.8*f,"S")+3.4*f;G.re(X-.8*f,Y-1*f,cw+1.6*f,5.8*f,{f:T.l,r:1.4*f});G.re(X-.8*f,Y-1*f,w2,5.8*f,{f:T.c,r:1.4*f});G.tx(X-.8*f+w2/2,Y+1.9*f,t,2.8*f,{f:"S",c:WHITE});const zz=Math.min(2.9*f,2.9*f*(cw-w2-1.5*f)/TW(nm,2.9*f,"S"));G.tx(X+w2+1.2*f,Y+1.9*f,nm,zz,{a:"s",f:"S",c:T.t})}
      else{if(n_===3)G.re(X-2.2*f,Y-.9*f,cw+4.4*f,r.h,{s:T.m,w:.3,r:2*f});G.tx(X,Y+3*f,t,3*f,{a:"s",b:1,base:1,c:n_?T.d:INK});G.tx(X+w,Y+3*f,nm,Math.min(2.7*f,2.7*f*(cw-w)/TW(nm,2.7*f)),{a:"s",base:1,c:"#555555"});kartenMuster(G,T,X+w+Math.min(cw-w,TW(nm,2.7*f))+2.5*f,X+cw,Y+.9*f,2.2*f,s.g);G.ln(X,Y+4.6*f,X+cw,Y+4.6*f,n_?.35:.15,n_?T.c:"#8b8b8b")}
      for(const e of r.b[j].E){const sz=D.sz(s.v)[e.z],pz=get(J[e.k]);G.at(X+e.x,Y+e.y,()=>{pz?D.draw(G,pz,1,s.v,sz):leer(G,D.foot(s.v,sz))},c*e.sc);G.tx(X+e.x+(D.li?D.li(s.v,sz)*c*e.sc:0),Y+e.y+e.h+3.1*f,String(q.nr+e.k),2.6*f,{a:"s",b:1,base:1})}});Y+=r.h+gy}}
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
function seiteBunt(G,B,P,i,get){const F=format(B),p=P[i],o=B.opt,rechts=rechteSeite(B,i),x=rechts?F.i:F.a,C=farbe(B),f=F.f,W=F.w,H=F.h;
  if(p.t==="cover"){G.re(0,0,W,H,{f:C.a});const m=W*.085,[z,L]=titelZ(B.cover.titel||"Rätselbuch",W-2*m,W*.135,3);let y=m+z*.8;L.forEach((l,k)=>G.tx(m,y+k*z*1.04,l,z,{a:"s",b:1,base:1,c:C.t}));y+=(L.length-1)*z*1.04;if(B.cover.unter){const q=wrap(B.cover.unter,W*.04,W-2*m);q.slice(0,2).forEach((l,k)=>G.tx(m,y+W*(.066+k*.05),l,W*.04,{a:"s",base:1,c:C.c}));y+=W*(.066+(Math.min(2,q.length)-1)*.05)}
    const my=y+W*.075,mh=H-my-(B.cover.motiv==="stadt"?0:H*.085)-(B.cover.motiv==="stadt"?H*.0:0),full=B.cover.motiv==="stadt",mx=full?0:m;const foot=H-m*.72;
    G.clip(mx,my,W-2*mx,full?mh:mh,()=>motiv(G,B.cover.motiv,C,mx,my,W-2*mx,mh,B.cover.s));
    const fc=full?C.a:C.t;if(full)G.re(0,H-H*.07,W,H*.07,{f:C.c});G.tx(m,foot,B.cover.name||"",W*.034,{a:"s",base:1,c:fc,b:1});if(B.cover.band)G.tx(W-m,foot,"Band "+B.cover.band,W*.034,{a:"e",base:1,c:fc,b:1});return}
  if(p.t==="rueck"){G.re(0,0,W,H,{f:C.a});const m=W*.085,s=new Map();P.forEach(q=>{if(q.t==="raetsel")s.set(q.s.g,(s.get(q.s.g)||0)+q.s.lay.replace(/[~/]/g,"").length)});let y=m+W*.045;const n=[...s.values()].reduce((a,b)=>a+b,0),z=W*.047;
    G.tx(m,y,n+" Rätsel, "+s.size+(s.size===1?" Spiel":" Spiele"),z*1.25,{a:"s",b:1,base:1,c:C.t});y+=z*1.9;const zz=Math.min(z*.86,H*.4/s.size/1.6);for(const[g,k]of s){G.po([[m+zz*.3,y-zz*.65],[m+zz*.6,y-zz*.35],[m+zz*.3,y-zz*.05],[m,y-zz*.35]],{f:C.c});G.tx(m+zz*1.2,y,SPIELE[g].n,zz,{a:"s",base:1,c:C.t});G.tx(W-m,y,String(k),zz,{a:"e",base:1,c:C.c});y+=zz*1.6}
    const my=Math.max(y+z*.6,H*.55),full=B.cover.motiv==="stadt",mx=full?0:m;G.clip(mx,my,W-2*mx,H-my-(full?0:H*.085),()=>motiv(G,B.cover.motiv,C,mx,my,W-2*mx,H-my-(full?0:H*.085),B.cover.s+77));if(full)G.re(0,H-H*.07,W,H*.07,{f:C.c});G.tx(m,H-m*.72,"Selbst gemacht mit Logitopia",W*.03,{a:"s",base:1,c:full?C.a:C.c});return}
  const sg=B.stilG??2;THEMA={stil:BUNT?B.stil:sg===5?3:sg,muster:!BUNT&&sg===5,farbe:B.cover.farbe,motiv:B.cover.motiv,spiele:B.spiele};const K=(a,b,c,d,g)=>kopf(G,F,x,rechts,p.n,a,b,c,d,g,p.t==="inhalt"||p.t==="regeln");
  if(o.perf&&B.art==="buch"){const X=rechts?8:W-8;G.ln(X,0,X,H,.12,"#9a9a9a",[1.6,1.4])}
  if(o.loch&&B.art==="buch"){const X=rechts?(o.perf?12.5:10):W-(o.perf?12.5:10);for(const d of[-40,40]){G.ci(X,H/2+d,.5,{s:"#b0b0b0",w:.1});G.ln(X-1.6,H/2+d,X+1.6,H/2+d,.1,"#c4c4c4");G.ln(X,H/2+d-1.6,X,H/2+d+1.6,.1,"#c4c4c4")}}
  if(p.t==="inhalt"||p.t==="regeln"){K(p.t==="inhalt"?"Inhalt":"So geht’s");for(const{y,e}of p.t==="inhalt"?inhaltFluss(B,F,P)[p.i]||[]:p.r)G.at(x,F.top+y*f,()=>e.f(G),f);return}
  if(p.t==="notiz"){K("Notizen");const q=5;for(let a=0;a<=Math.floor(F.u/q);a++)for(let b=0;b<=Math.floor((H-F.top-F.bot)/q);b++)G.ci(x+(F.u%q)/2+a*q,F.top+b*q,.16,{f:"#b5b5b5"});return}
  if(p.t==="raetsel"){const s=p.s,V=VARI[s.g].v[s.v];K(SPIELE[s.g].n,V.n,s.v==="classic"?"":V.d,p.ls?"Lösung auf Seite "+p.ls:"",s.g);raetselFeld(G,F,x,F.top,p,get,0,rechts);return}
  if(p.t==="loesung"){K("Lösungen",p.it.length>1?"Seite "+p.it[0].n+" bis "+p.it[p.it.length-1].n:"Seite "+p.it[0].n);loesungSeite(G,F,x,p,get);return}}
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
    const mk=([a,b])=>{const parts=[pt(a,0),pt(b,hw)].filter(Boolean),G=new Zeichnung();if(o.linien){G.ln(hw,0,hw,4,.15,"#8b8b8b");G.ln(hw,h-4,hw,h,.15,"#8b8b8b")}parts.push({ops:G.o,x:0,y:0,w,h});return{w,h,parts}};
    if(druck(B)==="auto")front.forEach((f,k)=>S.push(mk(f),mk(back[k])));else{front.forEach(f=>S.push(mk(f)));back.forEach(f=>S.push(mk(f)))}return S}
  if(F.half){const[pw,ph]=PAPIER[B.papier],w=ph,h=pw,hw=w/2;for(let i=0;i<n;i+=2){const G=new Zeichnung(),parts=[];for(const k of[0,1])if(i+k<n)parts.push({ops:ops(i+k),x:k*hw+(hw-F.w)/2,y:(h-F.h)/2,w:F.w,h:F.h});if(o.linien)G.ln(hw,0,hw,h,.15,"#8b8b8b",[2,1.6]);parts.push({ops:G.o,x:0,y:0,w,h});S.push({w,h,parts})}return S}
  const blatt=i=>S.push({w:F.w,h:F.h,parts:[{ops:i<n?ops(i):[],x:0,y:0,w:F.w,h:F.h}]});
  // turned over by hand: all fronts, then all backs, with an empty one if the last sheet has none
  if(beide(B)&&druck(B)==="hand"){for(let i=0;i<n;i+=2)blatt(i);for(let i=1;i<=n;i+=2)if(i<n||n%2)blatt(i);return S}
  for(let i=0;i<n;i++)blatt(i);return S}
const blaetter=(B,P)=>B.art==="heft"?Math.ceil(P.length/4):format(B).half?Math.ceil(P.length/2):beide(B)?Math.ceil(P.length/2):P.length;
// A fresh book
const neuesBuch=()=>({spiele:["sudoku","bruecken","slitherlink"],art:"heft",papier:"A4",gross:false,zwei:false,umfang:16,arten:"einige",stufe:"steigend",groesse:"gemischt",je:{},wurf:1+Math.floor(Math.random()*9999),seiten:[],eigen:false,
  ton:"bunt",stil:2,stilG:2,cover:{motiv:"linien",farbe:"anthrazit",hell:false,titel:"Mein Rätselbuch",unter:"",name:"",band:"",s:1+Math.floor(Math.random()*999)},opt:{cover:true,rueck:true,inhalt:true,regeln:true,loesung:true,druck:"auto",linien:true,perf:false,loch:false}});
