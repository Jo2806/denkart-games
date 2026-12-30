// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Ringe verschieben, bis sich kein Kabel mehr kreuzt"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  fest:{n:$t("Verschraubt"),d:$t("Manche Ringe lassen sich nicht bewegen"),r:$t("Ringe mit vier Schrauben sitzen fest. Du kannst sie weder verschieben noch tauschen, alle anderen müssen sich nach ihnen richten.")},
  zuege:{n:$t("Wenige Züge"),d:$t("Du hast nur eine bestimmte Zahl von Zügen"),r:$t("Oben steht, wie viele Züge du noch hast. Verschieben und Tauschen zählen je einen Zug. Mit „Zurück“ bekommst du einen Zug wieder.")},
  kurz:{n:$t("Kurze Kabel"),d:$t("Kein Kabel reicht weiter als seine Länge"),r:$t("Die Kabel lassen sich nicht beliebig dehnen. Ein zu langes Kabel ist rot gestrichelt. Beim Ziehen zeigen goldene Punkte, wohin alle Kabel des Rings reichen.")},
  farben:{n:$t("Zwei Farben"),d:$t("Nur Kabel gleicher Farbe dürfen sich nicht kreuzen"),r:$t("Es gibt Kabel in zwei Farben. Kabel verschiedener Farbe dürfen sich kreuzen, Kabel derselben Farbe nicht.")},
  schrank:{n:$t("Schränke"),d:$t("Durch einen Schrank führt kein Kabel"),r:$t("Auf manchen Plätzen steht ein Schrank. Dorthin passt kein Ring, und kein Kabel darf über einen Schrank laufen.")},
  frei:{n:$t("Freihand"),d:$t("Ohne feste Plätze, du stellst alles frei hin"),r:$t("Es gibt keine festen Plätze. Du legst jeden Ring genau dorthin, wo du ihn loslässt. Getauscht wird hier nicht.")},
  dreh:{n:$t("Drehscheibe"),d:$t("Vier Plätze drehen sich gemeinsam"),r:$t("Einzelne Ringe kannst du hier nicht verschieben. Tippe auf einen Pfeil, und die vier Plätze darum drehen sich ein Stück nach rechts. Wischst du auf dem Pfeil nach links, drehen sie sich zurück.")},
  eine:{n:$t("Eine Kreuzung"),d:$t("Genau eine Kreuzung bleibt übrig"),r:$t("Ganz ohne Kreuzung geht dieses Rätsel nicht auf. Du bist fertig, wenn nur noch eine einzige übrig ist.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Weniger Freiheit"),["fest","zuege"]],[$t("Andere Kabel"),["kurz","farben"]],[$t("Anderer Raum"),["schrank","frei"]],[$t("Ganz anders"),["dreh","eine"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in places (width x height)
const SZ={klein:{n:$t("Klein"),w:4,h:4},mittel:{n:$t("Mittel##Größe"),w:5,h:5},gross:{n:$t("Groß"),w:6,h:7},mega:{n:$t("Mega"),w:7,h:9}},SZK=["klein","mittel","gross","mega"];
const szOf=(m,z)=>[SZ[z].w,SZ[z].h],dimTx=p=>p.size[0]+"×"+p.size[1];
// Examples for the start screen, the list and the help: small fixed puzzles
const EXS={classic:3,fest:8,zuege:5,kurz:4,farben:2,schrank:6,frei:9,dreh:1,eine:1},EXP={};
function exP(m){if(m==="daily")m=dType(dKey());if(!EXP[m])for(let k=0;k<20&&!EXP[m];k++)EXP[m]=KS.generate(m,m==="eine"?[4,4]:[3,3],"leicht",EXS[m]+k*100,1);return EXP[m]}
// ---- Drawing ----
// Jo's choice (2026-12-30, no. 13 of 20): a quiet thick ring, gold when all its cables are free, filled when the puzzle is solved
const RG=.17,RW=.1,PAD=.55,PADM=.5,PADB=.62;
const wOf=(p,pd)=>p.size[0]-1+2*pd,hOf=(p,pd)=>p.H+(pd===PADM?2*PADM:2*pd);
// Middles of the squares that turn (Drehscheibe): [upper left place, x, y]
const knobs=p=>{const o=[],[w,h]=p.size;for(let r=0;r<h-1;r++)for(let c=0;c<w-1;c++){const q=KS.square(p,r*w+c).map(i=>p.P[i]);o.push([r*w+c,q.reduce((a,b)=>a+b[0],0)/4,q.reduce((a,b)=>a+b[1],0)/4])}return o};
// X: points of the rings. opt: u = px per cell, mini (list), won, hid (nothing tells which cables are free),
// C: state to show instead of that of X, lock, hin: sets of rings, drag: {v, from: point, to: point or null}, pick: chosen ring, reach: set of places, knob: square that turns
function boardSVG(p,X,opt){opt=opt||{};const u=opt.u||40,mini=opt.mini,pd=mini?PADM:PAD,W=wOf(p,pd)*u,H=hOf(p,pd)*u,oy=mini&&H<W?(W-H)/2:0,ox=mini&&H>W?(H-W)/2:0,x=v=>((v+pd)*u+ox).toFixed(1),y=v=>((v+pd)*u+oy).toFixed(1),f=v=>(v*u).toFixed(2);
  const C=opt.C||KS.check(p,X),k=mini?1.35:1,free=i=>opt.won||!opt.hid&&!C.bad[i],d=opt.drag,cab=new Set(p.block||[]),used=new Set();
  const cir=(q,r,c,s)=>'<circle class="'+c+'" cx="'+x(q[0])+'" cy="'+y(q[1])+'" r="'+f(r)+'"'+(s||"")+"/>";
  let s=mini?'<rect width="'+Math.max(W,H)+'" height="'+Math.max(W,H)+'" rx="'+f(.3)+'" class="mbg"/>':"";
  // Places and cabinets
  if(!p.free)p.P.forEach((q,i)=>{if(cab.has(i)){const r=KS.CAB;s+='<g class="cab" transform="translate('+x(q[0])+" "+y(q[1])+") scale("+f(1)+')"><rect x="'+-r+'" y="'+-r+'" width="'+2*r+'" height="'+2*r+'" rx=".06"/><path d="M0-.2V.2M-.07-.05V.05M.07-.05V.05"/></g>'}
    else s+=opt.reach&&opt.reach.has(i)?cir(q,.13,"rch"):cir(q,mini?.045:.033,"spt")});
  if(opt.knob!==undefined&&opt.knob!==null)for(const i of KS.square(p,opt.knob))s+=cir(p.P[i],.33,"tgt");
  // Cables: the tangled ones below, the free ones above
  const E=p.E.map((_,i)=>i).sort((a,b)=>free(a)-free(b)||(p.col?p.col[a]-p.col[b]:0));
  for(const i of E){const[a,b]=p.E[i],me=d&&(a===d.v||b===d.v),n=p.col?p.col[i]:0,fr=free(i);
    s+='<line class="kb'+(fr?" l"+n:p.col?" o"+n:"")+(C.long.has(i)&&!opt.won?" lg":"")+(d&&!me?" dm":"")+'" stroke-width="'+f((mini?.095:.062)*(me?1.3:1))+'" x1="'+x(X[a][0])+'" y1="'+y(X[a][1])+'" x2="'+x(X[b][0])+'" y2="'+y(X[b][1])+'"'+(C.long.has(i)&&!opt.won?' stroke-dasharray="'+f(.13)+" "+f(.13)+'"':"")+"/>"}
  // The one crossing that stays
  if(p.allow&&C.ok&&C.pts.length===1){const[g,h]=C.pts[0].map(i=>p.E[i].map(v=>X[v])),D=(g[1][0]-g[0][0])*(h[1][1]-h[0][1])-(g[1][1]-g[0][1])*(h[1][0]-h[0][0]),t=((h[0][0]-g[0][0])*(h[1][1]-h[0][1])-(h[0][1]-g[0][1])*(h[1][0]-h[0][0]))/D;s+=cir([g[0][0]+t*(g[1][0]-g[0][0]),g[0][1]+t*(g[1][1]-g[0][1])],.15*k,"one",' stroke-width="'+f(mini?.07:.045)+'"')}
  if(p.turn&&!opt.won)for(const[q,a,b]of knobs(p))s+='<g class="knb'+(q===opt.knob?" on":"")+'" transform="translate('+x(a)+" "+y(b)+") scale("+f(mini?.24:.2)+')"><circle r="1"/><path d="M.45-.3A.54.54 0 1 0 .54.1M.52-.62V-.24H.14"/></g>';
  if(d){s+=cir(d.from,.24,"src");if(d.to)s+=cir(d.to,.36,"tgt")}
  // Rings
  const fx=new Set(p.fix||[]),order=[...X.keys()];if(d)order.push(order.splice(order.indexOf(d.v),1)[0]);
  const ok=X.map(()=>true);p.E.forEach(([a,b],i)=>{if(!free(i))ok[a]=ok[b]=false});
  for(const v of order){const q=X[v],big=(d&&d.v===v||opt.pick===v?1.4:1)*k,c=ok[v]?" l0":"";
    if(opt.pick===v)s+=cir(q,.4,"tgt");if(opt.hin&&opt.hin.has(v))s+=cir(q,.36,"hnt");
    if(fx.has(v))s+='<g class="scr" transform="translate('+x(q[0])+" "+y(q[1])+") scale("+f(mini?1.15:1)+')"><rect x="-.34" y="-.34" width=".68" height=".68" rx=".1"/>'+[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>'<circle cx="'+a*.25+'" cy="'+b*.25+'" r=".035"/>').join("")+"</g>";
    s+=opt.won&&!mini?cir(q,.3,"hal")+cir(q,RG+RW/2,"rgf"):cir(q,RG*big,"rg"+c,' stroke-width="'+f(RW*big)+'"');
    if(opt.lock&&opt.lock.has(v)&&!opt.won)s+='<g transform="translate('+x(q[0]+.24)+" "+y(q[1]-.24)+") scale("+f(1.75)+')"><rect class="lok" x="-.07" y="-.02" width=".14" height=".11" rx=".025"/><path class="loh" d="M-.042-.02V-.05A.042 .042 0 0 1 .042-.05V-.02"/></g>'}
  // A cable that runs over a ring that is not its own lies on top, with an edge, so it doesn't look as if it were plugged in there (Jo's screenshot, 2026-12-30)
  // The edge only where few cables run over the ring, or nothing would be left of it
  if(!opt.won)for(const[i,v]of C.over){const[A,B]=p.E[i].map(e=>X[e]),q=X[v],l=KS.len(A,B)||1,a=(B[0]-A[0])/l,b=(B[1]-A[1])/l,t=(q[0]-A[0])*a+(q[1]-A[1])*b,d=KS.dist(q,A,B);
    for(const[c,r,w]of[["kbe",.235*k,C.over.filter(e=>e[1]===v).length<2?.125:.095],["kb"+(p.col?" o"+p.col[i]:"")+(C.long.has(i)?" lg":""),.33*k,.062]]){if(c==="kbe"&&C.over.filter(e=>e[1]===v).length>2)continue;const h=Math.sqrt(Math.max(0,r*r-d*d)),m=[Math.max(0,t-h),Math.min(l,t+h)].map(e=>[A[0]+a*e,A[1]+b*e]);
      s+='<line class="'+c+'" stroke-width="'+f(mini?w*1.5:w)+'" x1="'+x(m[0][0])+'" y1="'+y(m[0][1])+'" x2="'+x(m[1][0])+'" y2="'+y(m[1][1])+'"/>'}}
  if(mini&&p.moves)s+='<g transform="translate('+(Math.max(W,H)-u*.42)+" "+(Math.max(W,H)-u*.42)+')"><circle class="bdg" r="'+f(.36)+'"/><text class="bdt" y="'+f(.17)+'" font-size="'+f(.5)+'">'+p.moves+"</text></g>";
  const S=mini?Math.max(W,H):0;
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(S||W).toFixed(1)+" "+(S||H).toFixed(1)+'" class="ks'+(opt.won?" won":mini?" mini":"")+'">'+s+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","dreh","farben","fest","kurz","frei","schrank","zuege","eine"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"km-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k);let p=null;for(let j=0;j<20&&!p;j++)p=KS.generate(m,szOf(m,"mittel"),"mittel",(h>>>0)+j);if(p)p.day=k;return p}
