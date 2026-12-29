// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
// The rules of the types in the group "Extrem" are combined in MIX (slitherlink-core.js); has(m, r) asks for them
const has=RW.has,MD={
  classic:{n:$t("Klassisch"),d:$t("Eine Linie, Zahlen zählen die Seiten"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  station:{n:$t("Stationen"),d:$t("Der Weg führt durch jeden Ring"),r:$t("Auf manchen Punkten liegt ein Ring. Der Weg muss durch jeden Ring führen. Ein erreichter Ring wird gold."),hc:{r:$t("Auf manchen Punkten liegt ein Ring. Der Weg muss durch jeden Ring führen. Ein erreichter Ring wird gelb.")}},
  bau:{n:$t("Baustellen"),d:$t("Gesperrte Strecken sind tabu"),r:$t("Rot-weiße Strecken sind gesperrt. Dort darf der Weg nicht verlaufen.")},
  tiere:{n:$t("Schafe und Wölfe"),d:$t("Schafe sind innen, Wölfe außen"),r:$t("Der Weg ist ein Zaun: Am Ende stehen alle Schafe innerhalb und alle Wölfe außerhalb.")},
  perlen:{n:$t("Perlen"),d:$t("Gefüllt heißt geradeaus, offen heißt abbiegen"),r:$t("Der Weg führt durch jede Perle. An einer gefüllten Perle läuft er geradeaus weiter, an einer offenen biegt er ab.")},
  gross:{n:$t("Große Felder"),d:$t("Manche Felder sind doppelt so groß"),r:$t("Manche Felder sind zwei Quadrate groß. Ihre Zahl zählt alle sechs Seiten, und durch das Feld hindurch führt kein Weg.")},
  waben:{n:$t("Waben"),d:$t("Sechsecke statt Quadrate"),r:$t("Das Spielfeld besteht aus Sechsecken. Eine Zahl zählt die sechs Seiten ihrer Wabe, an jedem Punkt treffen sich höchstens drei Strecken.")},
  fliesen:{n:$t("Fliesen"),d:$t("Achtecke und kleine Quadrate"),r:$t("Zwischen Achtecken liegen kleine Quadrate. Ein Achteck hat acht Seiten, ein Quadrat vier.")},
  two:{n:$t("Zwei Wege"),d:$t("Zwei getrennte Rundwege, die sich nie berühren"),r:$t("Gesucht sind genau zwei Rundwege. Sie berühren und kreuzen sich nicht, einer darf aber im anderen liegen. Der erste geschlossene Weg wird violett.")},
  grosswaben:{n:$t("Große Waben"),d:$t("Kombination aus Waben und Große Felder"),r:$t("Das Spielfeld besteht aus Sechsecken. Eine Zahl zählt die sechs Seiten ihrer Wabe, an jedem Punkt treffen sich höchstens drei Strecken. Manche Waben sind doppelt so groß. Ihre Zahl zählt alle zehn Seiten, und durch die Wabe hindurch führt kein Weg.")},
  wabenpaar:{n:$t("Wabenwege"),d:$t("Kombination aus Waben und Zwei Wege"),r:$t("Das Spielfeld besteht aus Sechsecken. Eine Zahl zählt die sechs Seiten ihrer Wabe, an jedem Punkt treffen sich höchstens drei Strecken. Gesucht sind genau zwei Rundwege. Sie berühren und kreuzen sich nicht, einer darf aber im anderen liegen. Der erste geschlossene Weg wird violett.")},
  gehege:{n:$t("Zwei Gehege"),d:$t("Kombination aus Zwei Wege, Schafe und Wölfe"),r:$t("Gesucht sind genau zwei Rundwege. Sie berühren und kreuzen sich nicht, einer darf aber im anderen liegen. Der erste geschlossene Weg wird violett. Beide Wege sind Zäune: Am Ende stehen alle Schafe innerhalb und alle Wölfe außerhalb. Liegt ein Zaun im anderen, gilt der Platz im inneren wieder als außerhalb.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Auf dem Weg"),["station","bau"]],[$t("Andere Hinweise"),["tiere","perlen"]],[$t("Anderes Spielfeld"),["gross","waben","fliesen"]],[$t("Ganz anders"),["two"]],[$t("Extrem"),["grosswaben","wabenpaar","gehege"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in cells (width x height); portrait format for the larger ones. Types with other cells have their own numbers
const SZ={klein:{n:$t("Klein"),w:5,h:5},mittel:{n:$t("Mittel##Größe"),w:7,h:7},gross:{n:$t("Groß"),w:8,h:11},mega:{n:$t("Mega"),w:10,h:14}},SZK=["klein","mittel","gross","mega"];
const SZX={waben:{klein:[4,5],mittel:[5,6],gross:[6,9],mega:[7,11]},fliesen:{klein:[3,4],mittel:[4,4],gross:[4,6],mega:[5,7]},two:{klein:[6,6]}};SZX.grosswaben=SZX.wabenpaar=SZX.waben;
const szOf=(m,z)=>SZX[m]&&SZX[m][z]||[SZ[z].w,SZ[z].h],dimTx=p=>p.size[0]+"×"+p.size[1];
// Examples for the start screen, the list and the help: small fixed puzzles
const EXS={classic:[[4,4],11],station:[[4,4],3],bau:[[4,4],8],tiere:[[4,4],14],perlen:[[4,4],25],gross:[[4,4],6],waben:[[4,4],5],fliesen:[[3,3],3],two:[[5,5],7],grosswaben:[[4,4],5],wabenpaar:[[4,5],5],gehege:[[5,5],7]},EXP={};
function exP(m){if(m==="daily")m=dType(dKey());if(!EXP[m])for(let k=0;k<20&&!EXP[m];k++)EXP[m]=RW.generate(m,EXS[m][0],"leicht",EXS[m][1]+k*100);return EXP[m]}
// ---- Drawing ----
// st: state per edge (-1 open, 0 cross, 1 way). opt: u = px per side of a cell, mini (list), won, anim (start screen: the way draws itself),
// err, hin, cm: sets of edges (wrong, just added by a hint, piece under the finger)
const padOf=p=>has(p.mode,"waben")||has(p.mode,"fliesen")?.21:.16;
const S_SHEEP='<path class="shp" d="M-.2 .08C-.32 .06-.33-.1-.22-.12C-.22-.25-.06-.29 0-.2C.1-.28 .24-.2 .2-.08C.3 0 .24 .13 .12 .12V.25H.05V.13H-.09V.25H-.16V.1Z"/><ellipse class="shf" cx=".21" cy="-.04" rx=".085" ry=".11"/><ellipse class="shp" cx=".22" cy="-.04" rx=".06" ry=".085"/>',
  S_WOLF='<path class="wlf" d="M-.26-.3L-.1-.17H.1L.26-.3L.27-.02L.13 .13L.05 .29H-.05L-.13 .13L-.27-.02Z"/><path class="shf" d="M-.16-.03L-.05 .03L-.13 .05ZM.16-.03L.05 .03L.13 .05ZM-.045 .2H.045L0 .25Z"/>';
// Solved (Jo, 2026-12-29): the sheep are happy, the wolves annoyed. Both faces are in the solved board, #brd.mood shows the new ones
const S_GLAD='<path class="shp" d="M-.2 .08C-.32 .06-.33-.1-.22-.12C-.22-.25-.06-.29 0-.2C.1-.28 .24-.2 .2-.08C.3 0 .24 .13 .12 .12V.25H.05V.13H-.09V.25H-.16V.1Z"/><ellipse class="shf" cx=".14" cy="-.05" rx=".175" ry=".17"/><path class="shp" d="M0-.12Q-.09-.14-.08-.06Q-.03-.03 .02-.06ZM.28-.12Q.37-.14 .36-.06Q.31-.03 .26-.06Z"/><ellipse class="shp" cx=".14" cy="-.05" rx=".145" ry=".14"/><path class="shm" d="M.045-.06q.035-.06 .07 0M.165-.06q.035-.06 .07 0M.075 .005q.065 .07 .13 0"/>',
  S_MAD='<path class="wlf" d="M-.26-.3L-.1-.17H.1L.26-.3L.27-.02L.13 .15L.09 .29H-.09L-.13 .15L-.27-.02Z"/><path class="shf" d="M-.2-.1L-.03 .015L-.06 .055L-.17 .02ZM.2-.1L.03 .015L.06 .055L.17 .02ZM-.04 .085H.04L0 .125Z"/><path class="shf" d="M-.1 .16H.1L.075 .25H-.075Z"/><path class="wlf" d="M-.085 .16L-.055 .205L-.025 .16ZM-.03 .16L0 .205L.03 .16ZM.025 .16L.055 .205L.085 .16Z"/>';
// Piece of the way per edge: {id: name of the piece, closed: pieces that are closed ways}
function pieces(g,st){const q=g.V.map((_,i)=>i),f=x=>{while(q[x]!==x)x=q[x]=q[q[x]];return x},cl=[];
  st.forEach((v,e)=>{if(v===1){const a=f(g.E[e][0]),b=f(g.E[e][1]);if(a===b)cl.push(e);else q[a]=b}});
  return{id:e=>f(g.E[e][0]),closed:cl.map(e=>f(g.E[e][0]))}}
// opt.lu: measure for grid lines, dots, way and crosses. Waben and Fliesen have shorter sides than the square board that
// fills the same space, so they take the measure of that board; otherwise everything on them is thinner (Jo, 2026-12-27)
function boardSVG(p,g,st,opt){opt=opt||{};const u=opt.u||40,mini=opt.mini,pd=mini?padOf(p)*2.2:padOf(p),W=(g.W+2*pd)*u,H=(g.H+2*pd)*u,X=v=>((v+pd)*u).toFixed(1),f=v=>(v*u).toFixed(2),show=opt.won||opt.anim||mini,lu=opt.lu||(!mini&&(has(p.mode,"waben")||has(p.mode,"fliesen"))?Math.max(u,Math.max(W,H)/4.32):u),l=v=>(v*lu).toFixed(2);let s="";
  const poly=c=>"M"+c.v.map(v=>X(g.V[v][0])+" "+X(g.V[v][1])).join("L")+"Z",
    line=(e,c,w,x)=>{const a=g.V[g.E[e][0]],b=g.V[g.E[e][1]];return'<line class="'+c+'" stroke-width="'+w+'" x1="'+X(a[0])+'" y1="'+X(a[1])+'" x2="'+X(b[0])+'" y2="'+X(b[1])+'"'+(x||"")+"/>"},
    dot=(v,c,r,w)=>'<circle class="'+c+'"'+(w?' stroke-width="'+l(w)+'"':"")+' cx="'+X(g.V[v][0])+'" cy="'+X(g.V[v][1])+'" r="'+l(r)+'"/>',
    cnt=v=>g.ve[v].filter(e=>st[e]===1).length;
  if(mini)s+='<rect width="'+W+'" height="'+H+'" rx="'+u*.35+'" class="mbg"/>';
  // Zwei Wege: the way that was closed first is violet
  const pc=p.two?pieces(g,st):null,vi=pc&&pc.closed.length?pc.closed[0]:-1,isV=e=>vi>=0&&pc.id(e)===vi;
  // Solved (and in the examples): the area inside is filled
  if(show){const S=RW.inside(g,st);let vIn=null;if(vi>=0){vIn=RW.inside(g,st.map((v,e)=>v===1&&isV(e)?1:0))}
    s+='<g class="ins">'+g.C.map((c,i)=>S[i]?'<path class="rin'+(vIn&&vIn[i]?" vi":"")+'" d="'+poly(c)+'"/>':"").join("")+"</g>"}
  else if(has(p.mode,"gross"))g.C.forEach(c=>{if(c.e.length>(has(p.mode,"waben")?6:4))s+='<path class="rbg" d="'+poly(c)+'"/>'});
  const off=new Set(p.off||[]),gw=Math.max(mini?.6:1,lu*.028).toFixed(2);
  g.E.forEach((_,e)=>{if(!off.has(e))s+=line(e,"gl",gw)});
  // Corners; red where the way would fork
  if(!mini)g.V.forEach((_,v)=>{s+=dot(v,"rd",.055)});
  off.forEach(e=>{const a=g.V[g.E[e][0]],b=g.V[g.E[e][1]],q=(k,t)=>X(a[k]+(b[k]-a[k])*t),l=(c,d)=>'<line class="'+c+'" stroke-width="'+f(.13)+'" x1="'+q(0,.2)+'" y1="'+q(1,.2)+'" x2="'+q(0,.8)+'" y2="'+q(1,.8)+'"'+(d?' stroke-dasharray="'+f(.12)+'"':"")+"/>";s+=l("rb1")+l("rb2",1)});
  const an=new Map(p.an||[]);
  g.C.forEach((c,i)=>{const a=an.get(i);if(a)s+='<g'+(opt.mood?' class="an '+a+'"':"")+' transform="translate('+X(c.x)+" "+X(c.y)+") scale("+f(mini?1.15:.98)+')">'+(opt.mood?'<g class="an0">'+(a==="s"?S_SHEEP:S_WOLF)+'</g><g class="an1" transform="scale(1.15)">'+(a==="s"?S_GLAD:S_MAD)+"</g>":a==="s"?S_SHEEP:S_WOLF)+"</g>";
    const n=p.cl[i];if(n==null||mini)return;const k=RW.sides(g,st,i),fs=u*(has(p.mode,"fliesen")?(c.e.length>4?.7:.45):has(p.mode,"waben")?.7:.5);
    s+='<text class="rn'+(k===n?" ok":k>n?" ov":"")+'" x="'+X(c.x)+'" y="'+(X(c.y)*1+fs*.355).toFixed(1)+'" font-size="'+fs.toFixed(1)+'">'+n+"</text>"});
  // The way. On the start screen every closed way is one single path, so the line grows evenly from one end;
  // one animation per side made it look broken (Jo, 2026-12-24)
  const ord=[],inS=(q,e)=>q&&q.has(e),bw=l(mini?.15:.11);
  if(opt.anim){const left=new Set(g.E.map((_,e)=>e).filter(e=>st[e]===1));
    while(left.size){let e=left.values().next().value,v=g.E[e][0];const c="bl dr"+(isV(e)?" vi":""),at=v=>X(g.V[v][0])+" "+X(g.V[v][1]);let d="M"+at(v);
      while(e!==undefined){left.delete(e);v=g.E[e][g.E[e][0]===v?1:0];d+="L"+at(v);e=g.ve[v].find(x=>left.has(x))}
      s+='<path class="'+c+'" stroke-width="'+bw+'" pathLength="1" d="'+d+'"/>'}}
  else st.forEach((v,e)=>{if(v===1)ord.push(e)});
  ord.forEach(e=>{s+=line(e,"bl"+(isV(e)?" vi":"")+(inS(opt.err,e)?" err":"")+(inS(opt.hin,e)?" hin":"")+(inS(opt.cm,e)?" cm":""),bw)});
  if(!show)st.forEach((v,e)=>{if(v!==0||off.has(e))return;const a=g.V[g.E[e][0]],b=g.V[g.E[e][1]],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,r=.085*lu/u;
    const c="rx"+(inS(opt.err,e)?" err":"")+(inS(opt.hin,e)?" hin":"");for(const z of[1,-1])s+='<line class="'+c+'" stroke-width="'+l(.045)+'" x1="'+X(x-r)+'" y1="'+X(y-r*z)+'" x2="'+X(x+r)+'" y2="'+X(y+r*z)+'"/>'});
  if(!mini)g.V.forEach((_,v)=>{if(cnt(v)>2)s+=dot(v,"rd ov",.13)});
  for(const v of p.must||[])s+=dot(v,"rst"+(cnt(v)===2?" ok":""),mini?.27:.16,mini?.09:.06);
  for(const[v,b]of p.beads||[])s+=dot(v,"rp"+b,mini?.27:.17,mini?.09:.055);
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W.toFixed(1)+" "+H.toFixed(1)+'"'+(opt.won?' class="won"':mini?' class="mini"':"")+">"+s+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","station","waben","tiere","bau","gross","perlen","fliesen","two"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"rw-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k);let p=null;for(let j=0;j<20&&!p;j++)p=RW.generate(m,szOf(m,"mittel"),"mittel",(h>>>0)+j);if(p)p.day=k;return p}
