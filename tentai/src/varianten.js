// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Jede Galaxie sieht auf dem Kopf genauso aus"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  loch:{n:$t("Schwarze Löcher"),d:$t("Diese Felder gehören zu keiner Galaxie"),r:$t("Ein schwarzes Loch gehört zu keiner Galaxie. Liegt gegenüber von einem Feld ein schwarzes Loch, kann auch dieses Feld nicht dazugehören.")},
  planet:{n:$t("Planeten"),d:$t("Jede Galaxie hat genau einen Planeten"),r:$t("In jeder Galaxie liegt genau ein Planet. Zwei Planeten gehören also nie zum selben Stern.")},
  gurt:{n:$t("Asteroiden"),d:$t("An einem Gürtel endet immer eine Galaxie"),r:$t("Ein Asteroidengürtel ist immer eine Grenze: Die beiden Felder links und rechts davon (oder darüber und darunter) gehören zu verschiedenen Galaxien.")},
  groesse:{n:$t("Gezählt"),d:$t("Die Zahl im Stern sagt, wie viele Felder"),r:$t("Steht in einem Stern eine Zahl, besteht seine Galaxie aus genau so vielen Feldern. Sterne ohne Zahl verraten nichts.")},
  farbe:{n:$t("Sternfarben"),d:$t("Gleiche Farben berühren sich nie"),r:$t("Zwei Galaxien mit derselben Farbe dürfen nirgends nebeneinander liegen. Nur an einer Ecke dürfen sie sich treffen.")},
  paar:{n:$t("Verbunden"),d:$t("Verbundene Felder gehören zusammen"),r:$t("Zwei verbundene Felder gehören immer zur selben Galaxie. Zu welcher, musst du herausfinden.")},
  waben:{n:$t("Waben"),d:$t("Sechseckige Felder"),r:$t("Das Spielfeld besteht aus Sechsecken. Auch hier sieht jede Galaxie genauso aus, wenn man sie auf den Kopf stellt.")},
  achse:{n:$t("Spiegelbild"),d:$t("Gespiegelt an der Linie statt gedreht"),r:$t("Hier wird nicht gedreht, sondern gespiegelt: Die blaue Linie im Stern ist der Spiegel. Auf beiden Seiten davon sieht die Galaxie gleich aus.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Im Weltall"),["loch","planet","gurt"]],[$t("Andere Hinweise"),["groesse","farbe","paar"]],[$t("Andere Formen"),["waben","achse"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in cells (width x height); portrait format for the larger ones
const SZ={klein:{n:$t("Klein"),w:5,h:5},mittel:{n:$t("Mittel##Größe"),w:7,h:7},gross:{n:$t("Groß"),w:8,h:11},mega:{n:$t("Mega"),w:10,h:14}},SZK=["klein","mittel","gross","mega"];
const SZX={waben:{klein:[5,6],mittel:[7,8]}};
const szOf=(m,z)=>SZX[m]&&SZX[m][z]||[SZ[z].w,SZ[z].h],dimTx=p=>p.size[0]+"×"+p.size[1];
// Examples for the start screen, the list and the help: small fixed puzzles (seed of the generator)
const EXS={classic:2,loch:3,planet:1,gurt:16,groesse:16,farbe:2,paar:1,waben:3,achse:4},EXP={};
function exP(m){if(m==="daily")m=dType(dKey());if(!EXP[m])EXP[m]=TN.gen(m,[4,4],"mittel",EXS[m]);return EXP[m]}
// ---- Drawing ----
const f1=x=>+x.toFixed(1),hash=n=>{n=Math.imul(n^n>>>15,2246822519);n=Math.imul(n^n>>>13,3266489917);return((n^n>>>16)>>>0)/4294967296};
const padOf=()=>.06;
// Rounded outline of a set of cells, moved inwards by d (in cells)
function outline(g,set,d,r,u){const E=new Map(),k=a=>Math.round(a[0]*48)+","+Math.round(a[1]*48);
  for(const i of set){const c=g.C[i],v=c.v,n=v.length;for(let j=0;j<n;j++){const a=v[j],b=v[(j+1)%n],x=g.B.at[k([a[0]+b[0]-c.x,a[1]+b[1]-c.y])];if(x!=null&&set.has(x))continue;const q=E.get(k(a))||[];q.push([a,b]);E.set(k(a),q)}}
  let D="";while(E.size){let[key,q]=E.entries().next().value,e=q[0];const L=[];for(;;){const s=E.get(k(e[0]));s.splice(s.indexOf(e),1);if(!s.length)E.delete(k(e[0]));L.push(e[0]);const t=E.get(k(e[1]));if(!t)break;const dx=e[1][0]-e[0][0],dy=e[1][1]-e[0][1];
      // Where two corners meet, turn so that the outline stays with its own cell
      e=t.length<2?t[0]:t.slice().sort((a,b)=>{const c=z=>dx*(z[1][1]-z[0][1])-dy*(z[1][0]-z[0][0]);return c(b)-c(a)})[0]}
    const P=L.filter((p,i)=>{const a=L[(i+L.length-1)%L.length],b=L[(i+1)%L.length];return Math.abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>1e-6}),n=P.length;
    const Q=P.map((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],N=(s,t)=>{const x=t[0]-s[0],y=t[1]-s[1],l=Math.hypot(x,y);return[-y/l,x/l]},n1=N(a,p),n2=N(p,b),c=1+n1[0]*n2[0]+n1[1]*n2[1];return[p[0]+(n1[0]+n2[0])*d/c,p[1]+(n1[1]+n2[1])*d/c]});
    Q.forEach((p,i)=>{const a=Q[(i+n-1)%n],b=Q[(i+1)%n],la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]),ra=Math.min(r,la/2),rb=Math.min(r,lb/2),z=(q,l,m)=>f1((p[0]+(q[0]-p[0])*m/l)*u)+" "+f1((p[1]+(q[1]-p[1])*m/l)*u);
      D+=(i?"L":"M")+z(a,la,ra)+"Q"+f1(p[0]*u)+" "+f1(p[1]*u)+" "+z(b,lb,rb)});D+="Z"}return D}
const starP=(x,y,r)=>{let d="";for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*.27:r;d+=(i?"L":"M")+f1(x+Math.sin(a)*q)+" "+f1(y-Math.cos(a)*q)}return d+"Z"};
// Symbols, also used in the help. x, y, u in px; m: small picture
const holeS=(x,y,u,m,s)=>{const h=hash(s)*6,arc=(r,a,b,w,o)=>'<path d="M'+f1(Math.cos(a)*r)+" "+f1(Math.sin(a)*r)+"A"+f1(r)+" "+f1(r)+" 0 0 1 "+f1(Math.cos(b)*r)+" "+f1(Math.sin(b)*r)+'" fill="none" stroke="var(--g2)" stroke-width="'+w+'" stroke-linecap="round" opacity="'+o+'"/>';
  return'<g transform="translate('+f1(x)+" "+f1(y)+')"><circle r="'+f1(u*.2)+'" fill="#000" stroke="var(--g2)" stroke-width="'+(m?1.1:2.2)+'"/>'+[0,2.1,4.2].map(q=>arc(u*.29,h+q,h+q+1.5,m?.9:1.6,.8)).join("")+(m?"":[0,2.1,4.2].map(q=>arc(u*.38,h+q+.9,h+q+2,1.3,.45)).join(""))+"</g>"};
const planetS=(x,y,u,m)=>{const r=u*.17,at=' cx="'+f1(x)+'" cy="'+f1(y)+'"';return"<circle"+at+' r="'+f1(r*1.9)+'" fill="var(--sp)"/><circle'+at+' r="'+f1(r)+'" fill="var(--sp)" stroke="var(--cl)" stroke-width="'+(m?1.3:2)+'"/><ellipse'+at+' rx="'+f1(r*1.85)+'" ry="'+f1(r*.5)+'" transform="rotate(-20 '+f1(x)+" "+f1(y)+')" fill="none" stroke="var(--cl)" stroke-width="'+(m?1:1.5)+'"/>'};
const linkS=(A,Z,u,m,bad)=>{const r=f1(u*.15),X=v=>f1(v*u);return'<g fill="var(--sp)" stroke="var(--'+(bad?"er":"cl")+')" stroke-width="'+(m?1.4:2)+'"><path d="M'+X(A.x)+" "+X(A.y)+"L"+X(Z.x)+" "+X(Z.y)+'"/><circle cx="'+X(A.x)+'" cy="'+X(A.y)+'" r="'+r+'"/><circle cx="'+X(Z.x)+'" cy="'+X(Z.y)+'" r="'+r+'"/></g>'};
// Belt between the cells A and Z: small stones along their common edge
const beltS=(A,Z,u,m,s)=>{const mx=(A.x+Z.x)/2,my=(A.y+Z.y)/2,l=Math.hypot(Z.x-A.x,Z.y-A.y),dx=-(Z.y-A.y)/l,dy=(Z.x-A.x)/l;let h="";for(let k=0;k<5;k++){const t=(k-2)*(A.v.length===6?.12:.2),j=(hash(s*7+k)-.5)*.09,r=u*(.05+.045*hash(s*31+k*5)),x=(mx+dx*t+dy*j)*u,y=(my+dy*t-dx*j)*u;let d="";for(let c=0;c<6;c++){const a=c*Math.PI/3+k,q=r*(.8+.45*hash(s+c*17+k*3));d+=(c?"L":"M")+f1(x+Math.cos(a)*q)+" "+f1(y+Math.sin(a)*q)}h+='<path d="'+d+'Z" fill="var(--ast)" stroke="var(--sp)" stroke-width="'+(m?.4:1)+'" paint-order="stroke"/>'}return h};
// st: star of every cell (-1 free). opt: u = px per cell, mini (list), won, anim (start screen: one galaxy after another appears),
// err, hin: sets of cells (wrong, just set by a hint), foc: cells in blue frames (long press), sel: chosen star
function boardSVG(p,g,st,opt){opt=opt||{};const{C,S}=g,u=opt.u||40,m=opt.mini,pad=padOf(p)*u,W=g.W*u+2*pad,H=g.H*u+2*pad,X=v=>f1(v*u);let s="";
  const reg=S.map(()=>new Set());st.forEach((q,v)=>q>=0&&reg[q].add(v));const br=m?{bad:new Set(),link:new Set()}:TN.broken(p,g,st);
  s+='<path d="'+C.map(c=>"M"+c.v.map(a=>X(a[0])+" "+X(a[1])).join("L")+"Z").join("")+'" fill="var(--sp)" stroke="var(--gr)" stroke-width="'+(m?.8:1.1)+'"/>';
  for(const h of p.holes||[])s+=holeS((h%p.size[0]+.5)*u,((h/p.size[0]|0)+.5)*u,u,m,h);
  const col=i=>p.col?"var(--g"+p.col[i]+")":"var(--hl)",dots=i=>p.col?col(i):"var(--cs)";
  // Finished or not, a galaxy gets its outline as soon as it is more than the cells its star touches, or cannot grow any more
  S.forEach((q,i)=>{const R=reg[i],bad=br.bad.has(i);if(!opt.won&&!m&&!opt.anim&&!bad&&R.size<=q.core.length&&TN.reachOf(g,st,i).length)return;
    let h='<path d="'+outline(g,R,m?.09:.075,.26,u)+'" fill="none" stroke="'+(bad?"var(--er)":col(i))+'" stroke-width="'+(m?1.5:Math.max(1.8,u*.05))+'"/>';
    if(!m){// Constellation: thin lines from the star through the cells, with the same symmetry as the galaxy
      const im=v=>q.orb[v][1]??v,D=v=>Math.hypot(C[v].x-q.x,C[v].y-q.y),seen=new Set(q.core),L=[...q.core],c=dots(i);let ln="",dt="";
      for(const v of q.core)if(D(v)>.1)ln+="M"+X(q.x)+" "+X(q.y)+"L"+X(C[v].x)+" "+X(C[v].y);
      while(L.length){L.sort((a,b)=>D(a)-D(b));const v=L.shift();for(const w of g.nb[v])if(R.has(w)&&!seen.has(w)){const a=[[v,w]];if(im(w)!==w)a.push([im(v),im(w)]);for(const[x,y]of a)if(!seen.has(y)){seen.add(y);L.push(y);ln+="M"+X(C[x].x)+" "+X(C[x].y)+"L"+X(C[y].x)+" "+X(C[y].y)}}}
      for(const v of R)if(D(v)>.1)dt+='<circle cx="'+X(C[v].x)+'" cy="'+X(C[v].y)+'" r="'+f1(u*(.055+.04*hash(Math.min(v,im(v))*77+i)))+'"/>';
      h+='<g><path d="'+ln+'" fill="none" stroke="'+c+'" stroke-width="'+f1(Math.max(1,u*.024))+'" opacity=".55"/><g fill="'+c+'">'+dt+"</g></g>"}
    s+=opt.anim?'<g class="lo" style="--w:'+(.3+i*.22).toFixed(2)+'s">'+h+"</g>":m?h:'<g data-gx="'+i+'">'+h+"</g>"});
  if(p.link)p.link.forEach(([a,b],k)=>s+=linkS(C[a],C[b],u,m,br.link.has(k)));
  if(p.wall)for(const[a,b]of p.wall)s+=beltS(C[a],C[b],u,m,a*19+b);
  if(p.pl)for(const v of p.pl)s+=planetS(C[v].x*u,C[v].y*u,u,m);
  const fr=(L,k)=>{for(const v of L||[])s+='<path class="'+k+'" d="'+outline(g,new Set([v]),.09,.2,u)+'"/>'};
  fr(opt.foc,"tfo");fr(opt.hin,"thi");fr(opt.err,"ter");
  S.forEach((q,i)=>{const x=q.x*u,y=q.y*u,r=u*(m?.36:.3),c=p.col?col(i):"var(--gold)",at='cx="'+f1(x)+'" cy="'+f1(y)+'"',sel=opt.sel===i;s+='<g class="gst">';
    if(sel)s+="<circle "+at+' r="'+f1(u*.41)+'" fill="var(--sp)" stroke="'+c+'" stroke-width="2"/>';
    if(q.ax!=null){const[a,b]=[[0,1],[1,0],[.707,.707],[.707,-.707]][q.ax],l=u*(m?.55:.43),d="M"+f1(x-a*l)+" "+f1(y-b*l)+"L"+f1(x+a*l)+" "+f1(y+b*l);s+='<path d="'+d+'" stroke="var(--sp)" stroke-width="'+(m?3:5)+'"/><path d="'+d+'" stroke="var(--cl)" stroke-width="'+(m?1.3:2.2)+'" stroke-linecap="round"/>'}
    if(p.cnt&&p.cnt[i])s+="<circle "+at+' r="'+f1(u*.3)+'" fill="var(--sp)" stroke="'+(br.bad.has(i)?"var(--er)":c)+'" stroke-width="'+(m?1.2:1.7)+'"/><text x="'+f1(x)+'" y="'+f1(y+u*(m?.155:.13))+'" class="tn" style="font-size:'+f1(u*(m?.44:.36))+'px" fill="'+(br.bad.has(i)?"var(--er)":c)+'">'+p.cnt[i]+"</text>";
    else s+='<path d="'+starP(x,y,r)+'" fill="'+c+'" stroke="var(--sp)" stroke-width="'+(m?1.6:4)+'" paint-order="stroke" stroke-linejoin="round"/>';
    s+="</g>"});
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+f1(-pad)+" "+f1(-pad)+" "+f1(W)+" "+f1(H)+'" class="tt'+(m?" mini":"")+(opt.won&&!opt.still?" won":"")+'">'+s+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","waben","loch","farbe","achse","planet","groesse","gurt","paar"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"tn-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=TN.gen(m,szOf(m,"mittel"),"mittel",h>>>0);if(p)p.day=k;return p}
