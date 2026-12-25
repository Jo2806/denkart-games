// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help. {g} = "goldene", in Kontrast "schwarze"
const MD={
  classic:{n:"Klassisch",d:"Lampen aufstellen, bis jedes Feld hell ist",r:""},
  daily:{n:"Tagesrätsel",d:"Jeden Tag ein neues Rätsel",r:"Jeden Tag ein neues Rätsel in Größe Mittel, die Spielart wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie."},
  rundum:{n:"Rundum",d:"Zahlen zählen auch schräge Nachbarn",r:"Eine Zahl zählt die Lampen auf allen acht Feldern um sie herum, auch auf den schrägen."},
  weit:{n:"Weitblick",d:"Zahlen zählen alle Lampen in Sichtweite",r:"Eine Zahl zählt alle Lampen, die man von ihr aus sieht: nach oben, unten, links und rechts, bis zur nächsten Mauer."},
  dunkel:{n:"Dunkelkammer",d:"Felder mit Mond müssen dunkel bleiben",r:"Auf ein Feld mit Mond darf kein Licht fallen, und dort steht auch keine Lampe. Alle anderen Felder müssen hell sein."},
  doppel:{n:"Doppellicht",d:"Felder mit Ring brauchen genau zwei Lampen",r:"Ein Feld mit Ring muss von genau zwei Lampen beleuchtet werden. Auf dem Ring selbst steht keine Lampe."},
  zwei:{n:"Zwei Farben",d:"Rauten zeigen, welches Licht dort ankommt",r:"Es gibt zwei Lampen, du wählst sie über den Tasten. Auf eine {g} Raute darf nur Licht dieser Farbe fallen, auf eine violette nur violettes. Steht dort selbst eine Lampe, hat auch sie diese Farbe. Zahlen zählen beide Farben, und auch verschiedene Lampen dürfen sich nicht anleuchten."},
  kurz:{n:"Kurzes Licht",d:"Jede Lampe leuchtet nur zwei Felder weit",r:"Das Licht einer Lampe reicht in jede Richtung nur zwei Felder weit. Lampen, die weiter auseinander stehen, stören sich nicht."},
  waben:{n:"Waben",d:"Licht läuft in sechs Richtungen",r:"Das Spielfeld besteht aus Sechsecken. Jede Lampe leuchtet in sechs Richtungen, und Zahlen zählen alle sechs Nachbarn."},
  randlos:{n:"Randlos",d:"Licht läuft über den Rand weiter",r:"Das Spielfeld hat keinen Rand: Licht, das rechts hinausläuft, kommt links wieder herein, und oben und unten genauso. Auch die Zahlen zählen über den Rand hinweg."}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[["Original",["classic","daily"]],["Andere Zahlen",["rundum","weit"]],["Besondere Felder",["dunkel","doppel"]],["Andere Lampen",["zwei","kurz"]],["Anderes Spielfeld",["waben","randlos"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in cells (width x height); portrait format for the larger ones
const SZ={klein:{n:"Klein",w:6,h:6},mittel:{n:"Mittel",w:8,h:8},gross:{n:"Groß",w:9,h:12},mega:{n:"Mega",w:10,h:14}},SZK=["klein","mittel","gross","mega"];
const SZX={waben:{klein:[5,6],mittel:[7,8],gross:[8,11],mega:[10,14]}};
const szOf=(m,z)=>SZX[m]&&SZX[m][z]||[SZ[z].w,SZ[z].h],dimTx=p=>p.size[0]+"×"+p.size[1];
// Examples for the start screen, the list and the help: small fixed puzzles
const EXS={classic:5,rundum:6,weit:7,dunkel:9,doppel:12,zwei:3,kurz:4,waben:6,randlos:5},EXP={};
function exP(m){if(m==="daily")m=dType(dKey());if(!EXP[m])EXP[m]=AK.gen(m,m==="waben"?[4,5]:[5,5],"leicht",EXS[m]);return EXP[m]}
// ---- State ----
// One number per cell: 0 empty, 1 cross (no lamp here), 2 gold lamp, 4 violet lamp. Walls stay 0
const solSt=p=>{const s=Array(p.size[0]*p.size[1]).fill(0);for(const[c,k]of p.sol)s[c]=k;return s},isLamp=v=>v>1;
// ---- Drawing ----
// Symbols in units of a cell, centre 0,0. k: 2 gold, 4 violet, "e" red because it breaks a rule
const sP=(d,w)=>'<path class="as" stroke-width="'+w+'" d="'+d+'"/>';
const S_RAY=[-150,-120,-90,-60,-30].map(a=>{const r=a*Math.PI/180,x=Math.cos(r),y=Math.sin(r),p=l=>(x*l).toFixed(3)+" "+(y*l-.055).toFixed(3);return"M"+p(.285)+"L"+p(.35)}).join("");
const bulb=k=>'<g class="a'+k+'"><circle class="as ab" cy="-.055" r=".205" stroke-width=".05"/>'+sP("M-.075 .235H.075M-.045 .315H.045",.05)+sP("M-.075-.04L-.03 .03L0-.05L.03 .03L.075-.04",.038)+(k==="e"?"":sP(S_RAY,.04))+"</g>";
// Mark on a lit cell: a gold dot (size chosen by Jo, 2026-12-25), one per colour
const A_DOT=.115,dotS=ks=>ks.length>1?'<g class="a2"><circle class="af" cx="-.14" r=".098"/></g><g class="a4"><circle class="af" cx=".14" r=".098"/></g>':'<g class="a'+ks[0]+'"><circle class="af" r="'+A_DOT+'"/></g>';
const S_X='<path class="ax" d="M-.085-.085L.085 .085M.085-.085L-.085 .085"/>',S_MOON=sP("M.06-.22A.23 .23 0 1 0 .22 .1A.19 .19 0 0 1 .06-.22Z",.05);
// Ring of Doppellicht: a: colours of the lamps that shine on it
const ringS=a=>{const n=a.length,e=n>2;return'<g class="'+(e?"ae":n===2?"a2":"aq")+'"><circle class="as" r=".25" stroke-width=".045"'+(n<2?' stroke-dasharray=".09 .095"':"")+"/></g>"+a.slice(0,2).map((k,i)=>'<g class="a'+(e?"e":k)+'"><circle class="af" cx="'+(i?.1:-.1)+'" r=".075"/></g>').join("")};
// Diamond of Zwei Farben, r: half its width
const diaS=(k,r,w)=>'<g class="a'+k+'">'+sP("M0-"+r+"L"+r+" 0L0 "+r+"L-"+r+" 0Z",w)+"</g>";
const padOf=p=>p.mode==="randlos"?.3:.06;
const A_R=1/Math.sqrt(3),hexP=r=>"M"+[0,1,2,3,4,5].map(i=>{const a=(i*60-90)*Math.PI/180;return(Math.cos(a)*r).toFixed(3)+" "+(Math.sin(a)*r).toFixed(3)}).join("L")+"Z";
// Which lamps shine on every cell: [{c: cell of the lamp, k: colour, i: distance - 1}]
function lightOf(g,v,st){const lit=Array.from({length:g.n},()=>[]);for(let c=0;c<g.n;c++)if(isLamp(st[c]))for(const r of v.rays[c])r.forEach((q,i)=>{if(q!==c&&!lit[q].some(z=>z.c===c))lit[q].push({c,k:st[c],i})});return lit}
// st: state per cell. opt: u = px per cell, mini (list), won, anim (start screen: one lamp after another goes on),
// err, hin: sets of cells (wrong, just set by a hint), foc: set of cells in a blue frame (long press), cal: calendar sheet of the daily puzzle
function boardSVG(p,g,st,opt){opt=opt||{};const u=opt.u||40,mini=opt.mini,v=g.v||(g.v=AK.view(p,g)),pd=mini?.12:padOf(p),W=(g.W+2*pd)*u,H=(g.H+2*pd)*u,has=(q,c)=>q&&q.has(c);
  const lit=lightOf(g,v,st),moon=new Set(p.moon||[]),dbl=new Set(p.dbl||[]),dot=new Map(p.dot||[]),lw=((mini?.6:1.1)/u).toFixed(3);
  const at=(c,h,x)=>'<g transform="translate('+g.P[c][0].toFixed(3)+" "+g.P[c][1].toFixed(3)+')">'+(x?"<g"+x+">"+h+"</g>":h)+"</g>";
  const box=(c,k,i,w)=>at(c,g.hex?'<path class="'+k+'" stroke-width="'+w+'" stroke-linejoin="round" d="'+hexP(A_R-i)+'"/>':'<rect class="'+k+'" stroke-width="'+w+'" x="'+(i-.5)+'" y="'+(i-.5)+'" width="'+(1-2*i)+'" height="'+(1-2*i)+'" rx=".13"/>');
  const ord=new Map(p.sol.map(([c],i)=>[c,i])),an=(c,i)=>opt.anim?' class="lo" style="--w:'+(.35+ord.get(c)*.3+i*.06).toFixed(2)+'s"':"";
  let h="";
  if(g.hex)for(let c=0;c<g.n;c++)h+=at(c,'<path class="gl" fill="none" stroke-width="'+lw+'" d="'+hexP(A_R)+'"/>');
  else{let d="";for(let i=1;i<g.w;i++)d+="M"+i+" 0V"+g.h;for(let i=1;i<g.h;i++)d+="M0 "+i+"H"+g.w;
    h+='<path class="gl" fill="none" stroke-width="'+lw+'" d="'+d+'"/><rect class="abd" stroke-width="'+(mini?.05:.03)+'" width="'+g.w+'" height="'+g.h+'" rx=".05"'+(g.wrap?' stroke-dasharray=".22 .28" stroke-dashoffset="-.14"':"")+"/>"}
  for(const c of p.walls)h+=box(c,"aw",g.hex?.08:.08,mini?.05:.03);
  for(const[c,k]of p.nums){const n=v.near.get(c).filter(q=>isLamp(st[q])).length;h+=at(c,'<text y=".17" class="an'+(n>k?" ae":n===k?" ok":"")+'">'+k+"</text>")}
  for(let c=0;c<g.n;c++){if(v.wall.has(c))continue;const a=lit[c],ks=[...new Set(a.map(z=>z.k))].sort(),lp=isLamp(st[c]),q=dot.get(c),near=opt.anim&&a.length?a.reduce((x,y)=>ord.get(y.c)<ord.get(x.c)?y:x):null;
    if(moon.has(c))h+=at(c,'<g class="'+(a.length?"ae":"aq")+'">'+S_MOON+"</g>");
    else if(dbl.has(c))h+=at(c,ringS(a.map(z=>z.k)));
    else if(q){const wr=lp?st[c]!==q:ks.some(k=>k!==q);h+=at(c,diaS(wr?"e":q,lp?.45:.23,lp?.04:.05));if(!lp&&a.length)h+=at(c,'<g class="a'+(wr?"e":q)+'"><circle class="af" r=".085"/></g>',near&&an(near.c,near.i+1))}
    else if(!lp&&a.length)h+=at(c,dotS(ks),near&&an(near.c,near.i+1));
    if(lp)h+=at(c,bulb(a.length||moon.has(c)||dbl.has(c)||q&&st[c]!==q?"e":st[c]),an(c,0));
    else if(st[c]===1&&(!a.length||has(opt.err,c))&&!moon.has(c)&&!dbl.has(c))h+=at(c,q?'<g transform="translate(.3 -.3) scale(.8)">'+S_X+"</g>":S_X)}
  // Light that runs across the edge: small arrows outside the board
  if(g.wrap&&!mini){const D=[[1,0],[0,1],[-1,0],[0,-1]],seen=new Set();for(let c=0;c<g.n;c++)if(isLamp(st[c]))for(let d=0;d<4;d++){let q=c;for(const z of v.rays[c][d]){const A=g.P[q],B=g.P[z];
    if(Math.abs(A[0]-B[0])>1.5||Math.abs(A[1]-B[1])>1.5)for(const[o,m]of[[A,.64],[B,-.64]]){const id=[o,d,m].join();if(!seen.has(id)){seen.add(id);h+='<g class="a'+st[c]+'" transform="translate('+(o[0]+D[d][0]*m)+" "+(o[1]+D[d][1]*m)+") rotate("+d*90+')">'+sP("M-.05-.09L.05 0L-.05 .09",.05)+"</g>"}}q=z}}}
  if(opt.foc)for(const c of opt.foc)h+=box(c,"afo",.06,.05);
  if(opt.hin)for(const c of opt.hin)h+=box(c,"ahi",.05,.05);
  if(opt.err)for(const c of opt.err)h+=box(c,"aer",.05,.055);
  const cal=opt.cal?'<g transform="translate('+(W-24)+' 2)"><rect width="22" height="22" rx="4" fill="#f4f1ea" stroke="#1b1c1e"/><path d="M4 0h14a4 4 0 0 1 4 4v3H0V4a4 4 0 0 1 4-4z" fill="#c9b17a"/><text x="11" y="18.5" font-size="11" font-weight="700" text-anchor="middle" fill="#1b1c1e" font-family="Geist,sans-serif">'+new Date().getDate()+"</text></g>":"";
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W.toFixed(1)+" "+H.toFixed(1)+'" class="ak'+(mini?" mini":"")+'">'+(mini?'<rect width="'+W+'" height="'+H+'" rx="'+u*.35+'" class="mbg"/>':"")+'<g transform="scale('+u+") translate("+pd+" "+pd+')">'+h+"</g>"+cal+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","rundum","waben","dunkel","zwei","weit","randlos","doppel","kurz"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString("de-DE",{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"ar-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=AK.gen(m,szOf(m,"mittel"),"mittel",h>>>0);if(p)p.day=k;return p}
