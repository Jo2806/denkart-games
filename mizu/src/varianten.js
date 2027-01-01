// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Umgießen, bis jede Zielmenge da ist"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  ziel:{n:$t("Zielkrug"),d:$t("Jede Menge hat ihren festen Krug"),r:$t("Die Zielmenge muss in dem Krug stehen, unter dem sie angegeben ist. In einem anderen Krug zählt sie nicht.")},
  end:{n:$t("Endstand"),d:$t("Für jeden Krug ist die Menge vorgegeben"),r:$t("Unter jedem Krug steht, wie viel am Ende darin sein muss. Alle Krüge müssen gleichzeitig stimmen.")},
  rohre:{n:$t("Feste Wege"),d:$t("Jeder Krug gießt nur in bestimmte andere"),r:$t("Unter jedem Krug steht hinter dem Pfeil, in welche Krüge du ihn ausgießen darfst.")},
  knapp:{n:$t("Knappe Züge"),d:$t("Du hast nur so viele Züge wie nötig"),r:$t("Du hast genau so viele Züge, wie der kürzeste Weg braucht. Jeder Umweg ist einer zu viel.")},
  leck:{n:$t("Leck"),d:$t("Ein Krug verliert bei jedem Zug 1 Liter"),r:$t("Der Krug mit dem Riss verliert nach jedem Zug 1 Liter, auch wenn du andere Krüge benutzt.")},
  schwamm:{n:$t("Schwamm"),d:$t("In einem Krug bleibt immer 1 Liter zurück"),r:$t("Aus dem Krug mit dem Schwamm kannst du nie alles ausgießen. 1 Liter bleibt immer darin.")},
  hahn:{n:$t("Hahn und Abfluss"),d:$t("Krüge ganz füllen oder wegschütten"),r:$t("Am Anfang sind alle Krüge leer. Mit „Hahn“ füllst du einen Krug bis zum Rand, mit „Abfluss“ leerst du ihn ganz. Beides zählt als Zug.")},
  oel:{n:$t("Öl und Wasser"),d:$t("Zwei Flüssigkeiten, die sich nie mischen"),r:$t("Öl und Wasser dürfen nie in denselben Krug. Ein leerer Krug nimmt beides. Die Farbe des Ziels zeigt, was gemeint ist.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Ziele"),["ziel","end"]],[$t("Weniger Freiheit"),["rohre","knapp"]],[$t("Besondere Krüge"),["leck","schwamm"]],[$t("Nicht nur Umgießen"),["hahn","oel"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein"),w:3},mittel:{n:$t("Mittel##Größe"),w:4},gross:{n:$t("Groß"),w:5},mega:{n:$t("Mega"),w:6}},SZK=["klein","mittel","gross","mega"];
// The tap replaces a jug, oil needs one more
const jugs=n=>$n(n,"{n} Krug","{n} Krüge"),szN=(m,z)=>SZ[z].w,szTx=(m,z)=>jugs(SZ[z].w+(m==="hahn"?-1:m==="oel"?1:0)),dimTx=p=>jugs(p.n);
// ---- Drawing ----
const wf=x=>(+x).toFixed(2),TX=(x,y,t,s,c,e)=>'<text x="'+wf(x)+'" y="'+wf(y+s*.355)+'" font-size="'+wf(s)+'" fill="'+c+'" '+(e||"")+">"+t+"</text>";
const PA=(d,c,w,e)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+wf(w)+'" stroke-linecap="round" stroke-linejoin="round" '+(e||"")+"/>";
function wv(x,y,w,a){const k=Math.max(2,Math.round(w/17)),s=w/k;let d="M"+wf(x)+" "+wf(y);for(let i=0;i<k;i++)d+="q"+wf(s/4)+" "+wf(-a)+" "+wf(s/2)+" 0t"+wf(s/2)+" 0";return d}
// The glass: inner width w, c litres, u px per litre, RIM px above the highest litre, wall TW. Its own origin: inside at the bottom left, y goes up as minus
const RIM=12,TW=6.5,RAD=Math.PI/180;
// What stands above the height L when the glass is turned by th: area below the level line, by cutting the rectangle
function area(w,H,sn,cs,L){let P=[[0,0],[w,0],[w,-H],[0,-H]],Q=[];for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4],A=a[0]*sn+a[1]*cs-L,B=b[0]*sn+b[1]*cs-L;if(A>=0)Q.push(a);if(A*B<0){const t=A/(A-B);Q.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
  let s=0;for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length];s+=a[0]*b[1]-b[0]*a[1]}return Math.abs(s)/2}
// Height of the level in the turned glass for v litres. The water stays level, whatever the glass does
function lvlAt(w,H,u,v,th){if(!th)return-v*u;const sn=Math.sin(th),cs=Math.cos(th),C=[0,w*sn,w*sn-H*cs,-H*cs];let lo=Math.min(...C),hi=Math.max(...C);for(let i=0;i<22;i++){const m=(lo+hi)/2;if(area(w,H,sn,cs,m)>v*u*w)lo=m;else hi=m}return(lo+hi)/2}
// The angle at which v litres just reach the lip: this is how far a glass leans while it pours
function tilt(w,H,u,v){const A=v*u*w;if(A<=0)return Math.PI*.53;return Math.min(Math.PI*.53,Math.atan(A>=w*H/2?2*(w*H-A)/(w*w):H*H/(2*A)))}
let CI=0;
// One jug. a: litres (oil negative, also parts of a litre). o: th angle, sl how far the water swings, sel, leak, sponge, goal, k scale of the lines, mini, nonum, fly (hides what lies behind), am how rough the surface is
function jug(w,c,u,a,o={}){const k=o.k||1,oil=a<0||o.oil,A=Math.abs(a),n=Math.round(A),h=c*u,t=-h-RIM*k,H=h+RIM*k,th=o.th||0,col=oil?"var(--c-mo)":"var(--c-mw)",T=(o.mini?6:TW)*k,R=Math.min(w*.42,30*k),K=.5523,id="mzc"+(++CI%4000);
  const U=(d,top)=>{const q=R+d,g=q*(1-K);return"M"+wf(-d)+" "+wf(top)+"V"+wf(-R)+"C"+wf(-d)+" "+wf(d-g)+" "+wf(g-d)+" "+wf(d)+" "+wf(R)+" "+wf(d)+"H"+wf(w-R)+"C"+wf(w+d-g)+" "+wf(d)+" "+wf(w+d)+" "+wf(d-g)+" "+wf(w+d)+" "+wf(-R)+"V"+wf(top)};
  const ins=y=>{const d=-y;return d>=R?0:R-Math.sqrt(Math.max(0,R*R-(R-d)*(R-d)))};
  const wall=o.sel?"var(--mz-g)":"var(--mz-r)";let s='<clipPath id="'+id+'"><path d="'+U(0,t-5*k)+'Z"/></clipPath>';
  if(o.fly)s+='<path d="'+U(0,t)+'Z" fill="var(--mz-k)" opacity=".78"/>';
  if(o.sel)s+='<rect x="'+wf(-T-6*k)+'" y="'+wf(t-12*k)+'" width="'+wf(w+2*T+12*k)+'" height="'+wf(H+T+18*k)+'" rx="'+16*k+'" fill="var(--mz-g)" opacity=".13"/>';
  if(A>.02){const am=Math.min(2.8*k,u*.25)*(o.am||1),tw=th-(o.sl||0),sn=Math.sin(tw),cs=Math.cos(tw),X=[0,w*cs,w*cs+H*sn,H*sn],x0=Math.min(...X),x1=Math.max(...X),W=x1-x0,y=lvlAt(w,H,u,A,tw);
    let g='<path d="'+wv(x0,y,W,am)+"V"+wf(y+H+w)+"H"+wf(x0)+'Z" fill="'+col+'" opacity=".24"/>';
    for(let i=1;i<A-.25;i++){const yy=lvlAt(w,H,u,i,tw),e=tw?0:ins(yy)+5*k;if(W-2*e<12*k)continue;if(oil){const m=Math.max(2,Math.round(W/20));for(let j=0;j<m;j++)g+='<circle cx="'+wf(x0+W*(j+(i%2?.35:.7))/m)+'" cy="'+wf(yy)+'" r="'+1.9*k+'" fill="none" stroke="'+col+'" stroke-width="'+1.1*k+'" opacity=".65"/>'}else g+=PA(wv(x0+e,yy,W-2*e,Math.min(2.8*k,u*.25)*.8),col,1.2*k,'opacity=".45"')}
    g+=PA(wv(x0,y,W,am),col,2.8*k);s+='<g clip-path="url(#'+id+')"><g transform="rotate('+wf(-tw/RAD)+')">'+g+"</g></g>"}
  if(!o.mini)for(let i=1;i<c;i++){const y=-i*u,e=ins(y),l=(i%5?8:15)*k;if(-y>R*.12&&(u>6.5||i%5===0))s+=PA("M"+wf(w-e-l-k)+" "+wf(y)+"h"+wf(l),"var(--mz-t)",(i%5?2.2:3)*k,i<=A?'opacity=".75"':"")}
  if(o.sponge){const hh=Math.max(u*.92,10*k),b='x="'+wf(4*k)+'" y="'+wf(-hh-1.5*k)+'" width="'+wf(w-8*k)+'" height="'+wf(hh)+'" rx="'+wf(Math.min(R*.8,hh*.8))+'"';s+='<g clip-path="url(#'+id+')"><rect '+b+' fill="var(--mz-k)"/><rect '+b+' fill="var(--mz-s)" fill-opacity=".3" stroke="var(--mz-s)" stroke-width="'+1.6*k+'"/>'+[[.32,.35],[.42,.7],[.54,.36],[.66,.68]].map(([q,z])=>'<circle cx="'+wf(w*q)+'" cy="'+wf(-hh*z-1.5*k)+'" r="'+1.7*k+'" fill="var(--mz-s)"/>').join("")+"</g>"}
  s+=PA(U(T/2,t),wall,T)+PA("M"+wf(-T*.68)+" "+wf(t+18*k)+"V"+wf(-R)+"M"+wf(w+T*.32)+" "+wf(t+18*k)+"V"+wf(-R),"#fff",T*.24,'opacity=".5"')+PA("M"+wf(-T/2)+" "+wf(t)+"v"+8*k+"M"+wf(w+T/2)+" "+wf(t)+"v"+8*k,"var(--mz-g)",T);
  if(o.leak){const x=w*.6;s+=PA("M"+wf(x)+" "+wf(T)+"l"+-5*k+" "+-7*k+"l"+7*k+" "+-4*k+"l"+-5*k+" "+-7*k,"var(--mz-e)",2.8*k)+dripS(x,T+2*k,k)}
  if(o.goal!=null){const y=-o.goal*u,cc=!o.mini&&n===o.goal&&!th?"var(--okn)":"var(--mz-g)";s+=PA("M"+wf(2*k)+" "+wf(y)+"H"+wf(w-2*k),cc,2.6*k,'stroke-dasharray="'+5*k+" "+6*k+'"')+'<path d="M'+wf(k-T)+" "+wf(y)+"l"+-9*k+" "+-6.5*k+"v"+13*k+'Z" fill="'+cc+'"/>'}
  if(!o.nonum){const z=(o.fs||28)*k,y=-(o.sponge?Math.max(u,10*k)+z*.6:z*.62+k),ww=(n>9?1.32:.8)*z+5*k;s+='<g transform="rotate('+wf(-th/RAD)+" "+wf(w/2)+" "+wf(y)+')">'+(n?'<rect x="'+wf(w/2-ww/2)+'" y="'+wf(y-z*.5)+'" width="'+wf(ww)+'" height="'+wf(z)+'" rx="'+6*k+'" fill="var(--mz-k)" opacity=".74"/>':"")+TX(w/2,y,n,z,n?"var(--mz-x)":"var(--mz-h)")+"</g>"}
  return s}
const dripS=(x,y,k)=>'<path class="dr" d="M'+wf(x)+" "+wf(y)+"c"+4*k+" "+5*k+" "+4*k+" "+9*k+" 0 "+9*k+"s"+-4*k+" "+-4*k+" 0 "+-9*k+'Z" fill="var(--c-mw)"/>';
// ---- Layout: where every jug stands on a board of W x H px ----
const ROWS={2:[2],3:[3],4:[4],5:[3,2],6:[3,3],7:[4,3]},lenTx=t=>[...t].reduce((a,c)=>a+(c>"⺀"?1.75:1),0);
function layJ(p,W,H,o={}){const q=o.q||1,fixed=p.mode==="ziel"||p.mode==="end",top=(fixed||o.bare?4:54*q)+(o.to?20:0),foot=(fixed||p.pipes?62:38)*q+(p.leak>=0?11:0),head=20,R=ROWS[p.n],rows=[];let i=0;for(const r of R){rows.push([...Array(r).keys()].map(j=>i+j));i+=r}
  const sum=rows.reduce((a,r)=>a+p.cap[r[0]],0),free=H-top-rows.length*(foot+head)-(rows.length-1)*6,u=Math.max(3,Math.min(free/sum,34*q)),mx=rows.length>1?Math.max(...R):0,J=[];
  let y=top+Math.max(0,(H-top-(sum*u+rows.length*(foot+head)))/2);
  for(const r of rows){const y0=y,cw=W/Math.max(r.length,mx),w=Math.min(cw-(r.length>3?32:40)*Math.min(q,1.2),80*q),off=(W-cw*r.length)/2;y+=head+p.cap[r[0]]*u;r.forEach((j,k)=>{J[j]={x:off+cw*k+(cw-w)/2,b:y,w,c0:off+cw*k,c1:off+cw*(k+1),y0,y1:y+foot,top:y-p.cap[j]*u-RIM}});y+=foot+6}
  return{W,H,u,J,q,fixed}}
const jugAt=(G,x,y)=>G.J.findIndex(j=>x>=j.c0&&x<j.c1&&y>=j.y0&&y<=j.y1+4);
const jugOpt=(p,G,j,o)=>({sel:o.sel===j,leak:p.leak===j,sponge:p.sponge===j,goal:G.fixed?(p.g.find(g=>g.j===j)||{}).v:null,fs:Math.min(30*G.q,G.J[j].w*.52)});
// Places a jug: at home, or moved by dx, dy and turned by th around its left or right lip (side -1, 1)
const jugTf=(p,G,j,dx,dy,th,side)=>{const J=G.J[j],h=p.cap[j]*G.u+RIM;return"translate("+wf(J.x+dx)+" "+wf(J.b+dy)+")"+(th?" rotate("+wf(th/RAD)+" "+wf(side>0?J.w:0)+" "+wf(-h)+")":"")};
// Chips with the targets above the jugs
function goals(p,s,G){const q=G.q,mk=lb=>p.g.map(g=>{const ok=MZ.met(p,s,g),t=lb?g.v+" L":$t("Ziel {n} L",{n:g.v});return{ok,t,c:ok?"var(--okn)":p.mode==="oel"?g.t?"var(--c-mo)":"var(--c-mw)":"var(--mz-g)",w:(lenTx(t)*8.6+(ok?28:16))*q}}),sum=L=>L.reduce((a,c)=>a+c.w,0)+8*(L.length-1);
  let L=mk(false),pre=0;if(sum(L)>G.W-4){L=mk(true);pre=(lenTx($t("Ziele"))*8.2+12)*q}let x=(G.W-sum(L)-pre)/2,o="";if(pre){o=TX(x+(pre-8)/2,17*q,$t("Ziele"),15*q,"var(--mz-h)");x+=pre}
  for(const c of L){o+='<rect x="'+wf(x)+'" y="2" width="'+wf(c.w)+'" height="'+30*q+'" rx="'+15*q+'" fill="'+(c.ok?"var(--okt)":"var(--mz-p)")+'" stroke="'+c.c+'" stroke-width="1.6"/>'+(c.ok?PA("M"+wf(x+11*q)+" "+wf(2+15*q)+"l"+3.5*q+" "+4*q+"l"+6.5*q+" "+-8*q,c.c,2):"")+TX(x+c.w/2+(c.ok?8*q:0),2+15*q,c.t,15*q,c.c);x+=c.w+8}return o}
// Below each jug: what it holds, its target, where it may pour
function foots(p,s,G,o){const q=G.q;return G.J.map((J,j)=>{const x=J.x+J.w/2,y=J.b+25*q+(p.leak>=0?11:0);let t=TX(x,y,p.cap[j]+" L",19*q,"var(--mz-x)");const g=G.fixed?p.g.find(g=>g.j===j):null;
  if(g){const ok=s[j]===g.v;t+=TX(x,y+22*q,$t("Ziel {n}",{n:g.v}),(lenTx($t("Ziel {n}",{n:g.v}))>8?14:17)*q,ok?"var(--okn)":"var(--mz-g)")}
  if(p.pipes)t+=TX(x,y+21*q,"→ "+p.pipes.filter(e=>e[0]===j).map(e=>p.cap[e[1]]).sort((a,b)=>b-a).join(" · "),(p.n>4?15:16)*q,o.sel===j?"var(--mz-g)":"var(--mz-l)");return t}).join("")}
// The board. s: amounts, o: W, H size in px, sel chosen jug, bare without targets, to [from, to] arrow, hin [jugs] gold frame
function boardSVG(p,s,o={}){const G=layJ(p,o.W||260,o.H||230,o);let t='<g class="gl">'+(G.fixed||o.bare?"":goals(p,s,G))+"</g>";
  t+='<g class="ft">'+foots(p,s,G,o)+"</g>";
  G.J.forEach((J,j)=>{const far=o.sel>=0&&o.sel!==j&&p.pipes&&!p.pipes.some(e=>e[0]===o.sel&&e[1]===j);t+='<g class="jg" data-j="'+j+'" transform="'+jugTf(p,G,j,0,o.sel===j?-7:0,0,1)+'"'+(far?' opacity=".35"':"")+">"+jug(J.w,p.cap[j],G.u,s[j],jugOpt(p,G,j,o))+"</g>"});
  if(o.hin)for(const j of o.hin){if(j<0)continue;const J=G.J[j];t+='<rect class="ahi" x="'+wf(J.x-15)+'" y="'+wf(J.top-9)+'" width="'+wf(J.w+30)+'" height="'+wf(J.b-J.top+24)+'" rx="18" stroke-width="3"/>'}
  if(o.to){const[a,b]=o.to,A=G.J[a],B=G.J[b],d=B.x>A.x?1:-1,sx=A.x+A.w/2+d*8,sy=A.top-4,ex=B.x+B.w/2,ey=B.top+6,my=Math.min(A.top,B.top)-30;t+=PA("M"+wf(sx)+" "+wf(sy)+"C"+wf(sx+d*10)+" "+wf(my)+" "+wf(ex-d*4)+" "+wf(my)+" "+wf(ex)+" "+wf(ey)+"m-7-8l7 8l7-8","var(--mz-g)",2.8)}
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+G.W+" "+G.H+'" width="'+G.W+'" height="'+G.H+'" class="wsv">'+t+"</svg>"}
// Small puzzles by hand for the help and the pictures
const hand=(cap,st,g,X={})=>Object.assign({mode:"classic",n:cap.length,sz:3,cap,st,g:g.map(v=>({v,j:-1,t:0})),tap:false,leak:-1,sponge:-1,pipes:null,best:2},X);
// Tap and drain, 26 x 26
const TAPI='<path d="M2 9h13q7 0 7 7M9 9V3M4.500 3h9" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 18.500c3 4 2.600 6.500 0 6.500s-3-2.500 0-6.500Z" fill="var(--c-mw)"/>',DRAI='<path d="M2 5h22M5 5c0 8 4 9 6 10v8M21 5c0 8-4 9-6 10v8" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>';
const icS=(h,w=25)=>'<svg viewBox="0 0 26 26" width="'+w+'" height="'+w+'" aria-hidden="true">'+h+"</svg>";
// Small pictures of the types, 100 x 100, for the list, the start screen and the high scores
function miniSVG(k){if(k==="daily")k=dType(dKey());const at=(x,b,w,c,u,a,o={})=>'<g transform="translate('+x+" "+b+')">'+jug(w,c,u,a,{mini:1,nonum:1,k:1,...o})+"</g>",J=(x,w,c,a,o)=>at(x,90,w,c,8,a,o),G="var(--mz-g)";let s;
  if(k==="ziel")s=J(10,30,8,3)+J(56,30,8,5,{goal:5});
  else if(k==="end")s=J(14,18,8,3,{goal:5})+J(46,18,8,6,{goal:3})+J(78,18,8,1,{goal:2});
  else if(k==="rohre")s=J(8,28,6,4)+J(62,28,6,2)+PA("M25 20H74m-9-8l9 8l-9 8",G,3.6);
  else if(k==="knapp")s=J(12,30,6,4)+J(58,30,6,1)+[0,1,2,3].map(i=>'<circle cx="'+(20+i*20)+'" cy="14" r="6" fill="'+(i<2?G:"none")+'" stroke="'+G+'" stroke-width="2.6"/>').join("");
  else if(k==="leck")s=at(28,76,44,8,7.4,5,{k:1.5,leak:1});
  else if(k==="schwamm")s=at(28,90,44,4,18,2,{k:1.3,sponge:1});
  else if(k==="hahn")s=at(34,92,42,5,9,3)+'<g transform="translate(8 2) scale(1.7)" style="color:var(--mz-l)">'+TAPI+"</g>";
  else if(k==="oel")s=J(12,30,9,6)+J(58,30,9,-5);
  else s=J(8,26,8,6)+J(42,22,5,2)+J(72,20,3,0)+PA("M52 22C56 6 78 6 84 34m-7-5l7 6l5-7",G,3.4);
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="wsv mini">'+s+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","ziel","hahn","rohre","leck","end","oel","knapp","schwamm"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
const dArg=k=>{let h=1779033703;for(const ch of"mz-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;const m=dType(k);return[m,szN(m,"mittel"),"mittel",h>>>0]};
function makeDaily(k){const p=MZ.gen(...dArg(k));if(p)p.day=k;return p}
