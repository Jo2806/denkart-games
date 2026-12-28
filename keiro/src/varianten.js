// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Rechnungen füllen das ganze Feld"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  mal:{n:$t("Mal und Geteilt"),d:$t("Nur Malnehmen und Teilen"),r:$t("In diesem Rätsel wird nur malgenommen und geteilt. Plus und Minus kommen nicht vor.")},
  beide:{n:$t("Beide Seiten"),d:$t("Links und rechts steht eine Rechnung"),r:$t("Auf beiden Seiten vom Gleichheitszeichen steht eine Rechnung, zum Beispiel 3 + 5 = 2 × 4. Eine einzelne Zahl als Ergebnis zählt hier nicht.")},
  verdeckt:{n:$t("Verdeckt"),d:$t("Hinter jedem ? steckt eine Ziffer"),r:$t("Hinter jedem Fragezeichen steckt eine Ziffer. Welche, ergibt sich aus der Rechnung. In einem Weg liegt höchstens ein Fragezeichen. Steht zwischen zwei Feldern eine rote Mauer, geht dort kein Weg hindurch.")},
  mauern:{n:$t("Mauern"),d:$t("Durch rote Mauern führt kein Weg"),r:$t("Zwischen manchen Feldern steht eine rote Mauer. Dort geht kein Weg hindurch.")},
  luecken:{n:$t("Lücken"),d:$t("Das Spielfeld hat Löcher"),r:$t("Dem Spielfeld fehlen Felder. Die Wege müssen um die Löcher herum.")},
  uebrig:{n:$t("Übrig"),d:$t("Ein paar Ziffern bleiben übrig"),r:$t("Hier bleiben ein paar Ziffern übrig, die zu keiner Rechnung gehören. Wie viele, steht unter dem Spielfeld. Rechenzeichen bleiben nie übrig.")},
  randlos:{n:$t("Randlos"),d:$t("Über den Rand geht es gegenüber weiter"),r:$t("Ein Weg darf über den Rand laufen und kommt auf der gegenüberliegenden Seite wieder herein, in derselben Zeile oder Spalte. Steht zwischen zwei Feldern eine rote Mauer, geht dort kein Weg hindurch.")},
  waben:{n:$t("Waben"),d:$t("Sechsecke mit sechs Nachbarn"),r:$t("Die Felder sind Sechsecke. Ein Weg geht in eines der sechs Felder ringsum weiter. Steht zwischen zwei Feldern eine rote Mauer, geht dort kein Weg hindurch.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Rechnungen"),["mal","beide","verdeckt"]],[$t("Hindernisse"),["mauern","luecken","uebrig"]],[$t("Andere Nachbarn"),["randlos","waben"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in cells (width x height); portrait format for the larger ones
const SZ={klein:{n:$t("Klein"),w:5,h:5},mittel:{n:$t("Mittel##Größe"),w:6,h:7},gross:{n:$t("Groß"),w:8,h:10},mega:{n:$t("Mega"),w:10,h:13}},SZK=["klein","mittel","gross","mega"];
const SZX={waben:{klein:[4,5],mittel:[5,6],gross:[6,8],mega:[7,10]}};
const szOf=(m,z)=>SZX[m]&&SZX[m][z]||[SZ[z].w,SZ[z].h],dimTx=p=>p.size[0]+"×"+p.size[1];
// Examples for the start screen, the list and the help: small fixed puzzles (seed of the generator)
const EXS={classic:3,mal:2,beide:1,verdeckt:1,mauern:1,luecken:1,uebrig:1,randlos:4,waben:1},EXP={};
// k: the smaller one for the list, so that its digits stay readable
function exP(m,k){if(m==="daily")m=dType(dKey());const n=m+(k||"");if(!EXP[n])EXP[n]=KE.gen(m,k&&m!=="beide"&&m!=="luecken"?[4,3]:[4,4],"mittel",EXS[m]);return EXP[n]}
// ---- Drawing ----
const f1=x=>+x.toFixed(1),padOf=p=>p.mode==="randlos"?.22:.06;
const SY={"-":"−","*":"×","/":"÷"},nm=s=>String(s).replace(/[-*\/]/g,c=>SY[c]),spc=s=>nm(s).replace(/[−×÷+=]/g," $& ").trim();
const skey=L=>L.slice().sort((a,b)=>a-b).join(),isDig=c=>c>="0"&&c<="9",nWay=p=>p.ch.split("=").length-1;
// The middle line of a way in px. Over the edge (Randlos) it leaves the board and comes in on the other side
function lineOf(g,L,u,e=.62){let d="";L.forEach((c,i)=>{const q=g.C[c],b=i&&g.C[L[i-1]];
  if(b&&g.wr(L[i-1],c)){const X=Math.abs(q.x-b.x)>1.5?-Math.sign(q.x-b.x):0,Y=Math.abs(q.y-b.y)>1.5?-Math.sign(q.y-b.y):0;d+="L"+f1((b.x+X*e)*u)+" "+f1((b.y+Y*e)*u)+"M"+f1((q.x-X*e)*u)+" "+f1((q.y-Y*e)*u)+"L"}else d+=i?"L":"M";d+=f1(q.x*u)+" "+f1(q.y*u)});
  return L.length<2?d+"h.01":d}
// A way as a tube: a wide line in the colour of its edge and a narrower one inside. The small arrow behind the first cell shows where to start reading
function tube(g,L,u,k,m,o){const w=u*(g.hex?.66:.74),b=m?1.3:Math.max(1.8,u*.045),d=lineOf(g,L,u);let s='<g class="kw '+k+'"'+(o||"")+'><path class="a" d="'+d+'" stroke-width="'+f1(w)+'"/><path class="b" d="'+d+'" stroke-width="'+f1(w-2*b)+'"/>';
  if(!m&&L.length>1&&!g.wr(L[0],L[1])){const a=g.C[L[0]],z=g.C[L[1]],t=Math.atan2(z.y-a.y,z.x-a.x)*180/Math.PI;s+='<path class="c" transform="translate('+f1((a.x+z.x)/2*u)+" "+f1((a.y+z.y)/2*u)+") rotate("+f1(t)+") scale("+f1(u)+')" d="M-.035-.1L.045 0L-.035 .1"/>'}
  return s+"</g>"}
// st: the ways on the board. opt: u = px per cell, mini (list), won, cur = way being drawn, anim (start screen: one way after another appears),
// err, hin: sets of ways (skey) that are wrong or come from a hint, foc: cells in blue frames
function boardSVG(p,g,st,opt){opt=opt||{};const{C}=g,u=opt.u||40,m=opt.mini,pad=padOf(p)*u,W=g.W*u+2*pad,H=g.H*u+2*pad,X=v=>f1(v*u);let s="";
  const has=new Set(st.flat()),cur=opt.cur&&opt.cur.length?opt.cur:null,id="kc"+Math.round(W)+"x"+Math.round(H),shown=new Map();
  s+='<path class="kg" d="'+C.map(c=>"M"+c.v.map(a=>X(a[0])+" "+X(a[1])).join("L")+"Z").join("")+'" stroke-width="'+(m?.7:1.1)+'"/>';
  if(p.mode==="randlos")s+='<defs><clipPath id="'+id+'"><rect x="'+f1(-pad)+'" y="'+f1(-pad)+'" width="'+f1(W)+'" height="'+f1(H)+'"/></clipPath></defs><rect class="kd" x="0" y="0" width="'+X(g.W)+'" height="'+X(g.H)+'" stroke-width="'+(m?1:1.6)+'" stroke-dasharray="'+f1(u*.12)+" "+f1(u*.1)+'"/><g clip-path="url(#'+id+')">';
  st.forEach((L,i)=>{const k=skey(L);s+=tube(g,L,u,(opt.err&&opt.err.has(k)?"er":opt.hin&&opt.hin.has(k)?"hi":"")+(opt.anim?" lo":""),m,opt.anim?' style="--w:'+(.35+i*.55).toFixed(2)+'s"':"");if(p.hid){const r=KE.read(p,L);if(r&&r.h!==undefined)shown.set(r.h,r.d)}});
  if(cur)s+=tube(g,cur,u,"cu",m);if(p.mode==="randlos")s+="</g>";
  if(p.wall)for(const[a,b]of p.wall){const A=C[a],B=C[b],x=(A.x+B.x)/2,y=(A.y+B.y)/2,q=Math.hypot(B.x-A.x,B.y-A.y),l=g.hex?.25:.44,i=-(B.y-A.y)/q*l,j=(B.x-A.x)/q*l;s+='<path class="km" stroke-width="'+f1(u*(m?.13:.1))+'" d="M'+X(x-i)+" "+X(y-j)+"L"+X(x+i)+" "+X(y+j)+'"/>'}
  C.forEach((c,i)=>{let t=p.ch[i],k=isDig(t)?"kn":"kn s";if(p.hid&&p.hid.includes(i)){k="kn q";t=shown.has(i)?shown.get(i):opt.won?t:"?"}if(p.left&&!has.has(i)&&opt.won)k+=" x";
    s+='<text class="'+k+'" x="'+X(c.x)+'" y="'+X(c.y)+'" style="font-size:'+f1(u*(m?.56:g.hex?.44:.48))+'px">'+nm(t)+"</text>"});
  for(const v of opt.foc||[])s+='<circle class="kf" cx="'+X(C[v].x)+'" cy="'+X(C[v].y)+'" r="'+f1(u*.4)+'"/>';
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+f1(-pad)+" "+f1(-pad)+" "+f1(W)+" "+f1(H)+'" class="kb'+(m?" mini":"")+(opt.won&&!opt.still?" won":"")+'">'+s+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","mal","waben","mauern","beide","luecken","randlos","verdeckt","uebrig"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"ke-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=KE.gen(m,szOf(m,"mittel"),"mittel",h>>>0);if(p)p.day=k;return p}
