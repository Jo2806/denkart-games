// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Räume das Feld leer, immer zwei Zahlen mit Summe 10"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  summe:{n:$t("Andere Summe"),d:$t("Jedes Rätsel hat seine eigene Summe, 12 bis 16"),r:$t("Zwei Zahlen passen zusammen, wenn sie die Summe ergeben, die über dem Feld steht. Sie liegt zwischen 12 und 16.")},
  mal:{n:$t("Malpaare"),d:$t("Zwei Zahlen passen, wenn ihr Produkt stimmt"),r:$t("Zwei Zahlen passen zusammen, wenn sie malgenommen die Zahl ergeben, die über dem Feld steht: 24, 48 oder 60.")},
  mauer:{n:$t("Mauern"),d:$t("Durch eine Mauer sieht keine Zahl hindurch"),r:$t("Mauern bleiben bis zum Schluss stehen. Durch sie sieht keine Zahl hindurch.")},
  schraeg:{n:$t("Schräg"),d:$t("Freie Sicht gilt auch schräg"),r:$t("Zwei Zahlen sehen sich auch schräg. Das gibt es bis Größe Groß.")},
  hex:{n:$t("Sechsecke"),d:$t("Freie Sicht in drei Richtungen"),r:$t("Das Feld besteht aus Sechsecken. Zahlen sehen sich waagerecht und in den beiden schrägen Richtungen.")},
  rund:{n:$t("Rundherum"),d:$t("Die Sicht geht am Rand gegenüber weiter"),r:$t("Das Feld hat keinen Rand: Wer rechts hinausschaut, schaut links wieder herein, und oben und unten genauso.")},
  schluss:{n:$t("Schlussstein"),d:$t("Die Zahl im Ring darf erst als letzte gehen"),r:$t("Eine Zahl trägt einen Ring. Sie darf erst mit dem allerletzten Paar verschwinden und versperrt bis dahin die Sicht.")},
  einzel:{n:$t("Einzelgänger"),d:$t("Eine Zahl bleibt am Ende übrig. Welche?"),r:$t("Eine Zahl hat keinen Partner und bleibt am Ende allein übrig. Tipp: Zähle nach, von welcher Zahl es eine zu viel gibt.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Rechnung"),["summe","mal"]],[$t("Andere Sicht"),["mauer","schraeg"]],[$t("Anderes Feld"),["hex","rund"]],[$t("Anderes Ende"),["schluss","einzel"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in cells (width x height). Schräg has no Mega: there every number has too many partners for a single solution
const SZ={klein:{n:$t("Klein"),s:[4,5]},mittel:{n:$t("Mittel##Größe"),s:[6,7]},gross:{n:$t("Groß"),s:[8,10]},mega:{n:$t("Mega"),s:[9,12]}},SZK=["klein","mittel","gross","mega"];
const hasZ=(m,z)=>m!=="schraeg"||z!=="mega",szE=(m,z)=>hasZ(m,z)?z:"gross",szOf=(m,z)=>SZ[z].s,dimTx=p=>p.size.join("×");
// Examples for the start screen, the list and the help: small fixed puzzles with some pairs already gone.
// ex: the board, st: state, hot: the pair shown in gold
const EXP={};
function exP(m){if(m==="daily")m="classic";if(EXP[m])return EXP[m];let p,s=3;while(!(p=TO.gen(m,[4,4],"mittel",s)))s++;
  const g=TO.geo(m,4,4),r=p.sol.slice(0,m==="einzel"?3:2),o=TO.empty(p,g);for(const[a,b]of r)o[a]=o[b]=1;
  // The most telling pair: across the edge, slanted, otherwise a long one
  const E=TO.edges(p,g).filter(e=>p.mate[e.a]===e.b&&TO.can(p,o,e)),f=e=>{const w=TO.free(e,o);return(w.wrap?9:0)+(m==="schraeg"&&w.d>1||m==="hex"&&w.d?5:0)+w.bt.length},e=E.sort((x,y)=>f(y)-f(x)||x.a-y.a)[0];
  return EXP[m]={p,g,st:{r,n:[]},hot:[e.a,e.b]}}
// ---- Drawing, in units of a cell ----
const padOf=p=>p.mode==="rund"?.32:.06;
// Place of the board in the picture: W and H with margins, T: height of the line above it that names the sum or product
function layOf(p,mini){const hex=p.mode==="hex",pd=mini?(p.mode==="rund"?.3:.14):padOf(p),T=!mini&&(p.mode==="summe"||p.mode==="mal")?.72:0,vh=hex?.88:1;
  return{hex,pd,T,vh,W:p.C+(hex?.5:0)+2*pd,H:(p.R-1)*vh+1+2*pd+T,X:i=>i%p.C+.5+pd+(hex?((i/p.C|0)&1)*.5:0),Y:i=>(i/p.C|0)*vh+.5+pd+T}}
const fx=x=>+x.toFixed(3),hexD=(x,y,r)=>"M"+[0,1,2,3,4,5].map(k=>{const t=Math.PI/3*k+Math.PI/6;return fx(x+r*Math.cos(t))+" "+fx(y+r*Math.sin(t))}).join("L")+"Z";
const tileS=(hex,x,y,cl,w)=>hex?'<path class="'+cl+'" stroke-linejoin="round" stroke-width="'+w+'" d="'+hexD(x,y,.5)+'"/>':'<rect class="'+cl+'" stroke-width="'+w+'" x="'+fx(x-.43)+'" y="'+fx(y-.43)+'" width=".86" height=".86" rx=".2"/>';
const wallS=(x,y)=>'<g class="tw" transform="translate('+fx(x)+" "+fx(y)+')"><rect x="-.43" y="-.43" width=".86" height=".86" rx=".12"/><path d="M-.43-.143h.86M-.43 .143h.86M0-.43v.287M-.215-.143v.286M.215-.143v.286M0 .143v.287"/></g>';
// Line of a pair. wrap: out over the edge and in again on the other side
function lineS(L,p,a,b,w,cl,bow,cut){let x0=L.X(a),y0=L.Y(a),x1=L.X(b),y1=L.Y(b);
  if(w&&w.wrap){x0=L.X(w.a);y0=L.Y(w.a);x1=L.X(w.b);y1=L.Y(w.b);const l=.03,t=L.T+.03;return'<path class="'+cl+'" d="'+(w.d?"M"+fx(x0)+" "+fx(y0+cut)+"V"+fx(L.H-.03)+"M"+fx(x1)+" "+fx(y1-cut)+"V"+fx(t):"M"+fx(x0+cut)+" "+fx(y0)+"H"+fx(L.W-l)+"M"+fx(x1-cut)+" "+fx(y1)+"H"+l)+'"/>'}
  const D=Math.hypot(x1-x0,y1-y0),ex=(x1-x0)/D,ey=(y1-y0)/D;x0+=ex*cut;y0+=ey*cut;x1-=ex*cut;y1-=ey*cut;
  return'<path class="'+cl+'" d="M'+fx(x0)+" "+fx(y0)+(bow?"Q"+fx((x0+x1)/2-ey*bow)+" "+fx((y0+y1)/2+ex*bow)+" ":"L")+fx(x1)+" "+fx(y1)+'"/>'}
// st: {r: pairs that are gone, n: pairs noted for later}. opt: u = px per cell, mini (list), sel: chosen cell in gold, the numbers that fit it are blue (filled = in sight, frame only = something lies between), bad: set of cells in red,
// hot: pair in gold, out: pair that is just vanishing, won: show all pairs as lines, anim: lines of the end are drawn one after another
function boardSVG(p,g,st,opt){opt=opt||{};const u=opt.u||40,mini=opt.mini,L=layOf(p,mini),o=TO.empty(p,g),by=new Map(),key=(a,b)=>Math.min(a,b)*g.n+Math.max(a,b);
  const E=TO.edges(p,g);for(const e of E)by.set(key(e.a,e.b),e);
  const way=(a,b)=>{const e=by.get(key(a,b));return e&&(TO.free(e,o)||e.w.reduce((x,y)=>x.bt.length<=y.bt.length?x:y))};
  let lines="",h="",tx="",dots="";const cls=new Map(),lw=mini?1.7:1;
  if(L.T)h+='<text class="tt" x="'+fx(L.W/2)+'" y=".37">'+$t("Immer zwei Zahlen mit {x}",{x:"<tspan>□ "+(p.op==="x"?"×":"+")+" □ = "+p.t+"</tspan>"})+"</text>";
  // The end: every pair as a line between two points, longer ones bent so they don't hide the others
  if(opt.won){st.r.forEach(([a,b],i)=>{const w=way(a,b),n=w?w.bt.length:0;lines+='<g'+(opt.anim?' class="tl" style="--w:'+(i*Math.min(.06,1.6/st.r.length)).toFixed(2)+'s"':"")+">"+lineS(L,p,a,b,w,"te",n?.2+n*.13:0,0)+"</g>";o[a]=o[b]=1})}
  else{for(const[a,b]of st.r)o[a]=o[b]=1;
    for(const[a,b]of st.n){const e=by.get(key(a,b));if(!e||o[a]||o[b])continue;const ok=TO.can(p,o,e),bad=opt.bad&&(opt.bad.has(a)&&opt.bad.has(b));lines+=lineS(L,p,a,b,way(a,b),bad?"tn tb":ok?"tn":"tn tf",0,.43);cls.set(a," nt");cls.set(b," nt")}
    if(opt.sel>=0){for(const e of E){if(e.a!==opt.sel&&e.b!==opt.sel)continue;const j=e.a===opt.sel?e.b:e.a;if(!o[j])cls.set(j,TO.can(p,o,e)?" pv":" pv no")}cls.set(opt.sel," se")}
    if(opt.hot){const[a,b]=opt.hot;cls.set(a," vi");cls.set(b," vi");if(a!==b)lines+='<g class="'+(opt.anim?"th":"")+'">'+lineS(L,p,a,b,way(a,b),"tn",0,.43)+"</g>"}}
  if(opt.bad)for(const c of opt.bad)cls.set(c," bad");
  const num=(c,x,y,cl)=>'<text class="tx'+cl+(p.v[c]>9?" t2":"")+'" x="'+fx(x)+'" y="'+fx(y)+'" dy="'+(p.v[c]>9?".137":".17")+'">'+p.v[c]+"</text>";
  for(let c=0;c<g.n;c++){const x=L.X(c),y=L.Y(c);
    if(p.wall&&p.wall[c]){h+=wallS(x,y);continue}
    if(p.v[c]==null||o[c]){dots+='<circle class="'+(opt.won&&p.v[c]!=null?"tp":"td")+'" cx="'+fx(x)+'" cy="'+fx(y)+'" r="'+(opt.won&&p.v[c]!=null?.085:mini?.06:.035)+'"/>';
      if(opt.out&&opt.out.includes(c)&&!opt.won)tx+='<g class="to" style="transform-origin:'+fx(x)+"px "+fx(y)+'px">'+tileS(L.hex,x,y,"tc se",.05)+num(c,x,y," se")+"</g>";continue}
    const k=cls.get(c)||(opt.won?" vi":"");h+=tileS(L.hex,x,y,"tc"+k,(k&&k!==" nt"?.05:.025)*lw);
    if(c===p.last)h+='<circle class="tr" cx="'+fx(x)+'" cy="'+fx(y)+'" r=".335"/>';
    tx+=num(c,x,y,k)}
  if(opt.out&&!opt.won)tx+='<g class="to">'+lineS(L,p,...opt.out,opt.way,"tn",0,.43)+"</g>";
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(L.W*u).toFixed(1)+" "+(L.H*u).toFixed(1)+'" class="tz'+(mini?" mini":"")+'">'+(mini?'<rect width="'+L.W*u+'" height="'+L.H*u+'" rx="'+u*.35+'" class="mbg"/>':"")+'<g transform="scale('+u+')">'+(opt.won?h+dots+lines+tx:dots+lines+h+tx)+"</g></svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","mauer","schluss","hex","summe","einzel","rund","mal","schraeg"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"to-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k);for(let i=0;i<9;i++){const p=TO.gen(m,szOf(m,"mittel"),"mittel",(h>>>0)+i);if(p){p.day=k;return p}}return null}
