// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:"Klassisch",d:"Spiegel drehen, bis das Licht alle Brillanten trifft",r:""},
  daily:{n:"Tagesrätsel",d:"Jeden Tag ein neues Rätsel",r:"Jeden Tag ein neues Rätsel in Größe Mittel, die Spielart wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie."},
  zwei:{n:"Zwei Strahlen",d:"Gold und Violett, jeder hat eigene Brillanten",r:"Es gibt zwei Lampen mit verschiedenen Farben. Jeder Strahl muss alle Brillanten seiner Farbe treffen und in seinem eigenen Ziel ankommen. Ein Spiegel kann beide Strahlen lenken, einen auf jeder Seite."},
  teiler:{n:"Strahlteiler",d:"Halbe Spiegel teilen das Licht in zwei Strahlen",r:"Ein halber Spiegel mit gestrichelter Linie lässt das Licht geradeaus durch und lenkt es zugleich ab. So entstehen zwei Strahlen. Jeder Strahl muss am Ende in einem Ziel ankommen, und jedes Ziel braucht Licht."},
  schatten:{n:"Schatten",d:"Eiskristalle darf das Licht nicht berühren",r:"Die blauen Eiskristalle müssen dunkel bleiben. Läuft das Licht über einen hinweg, wird er rot."},
  reihe:{n:"Der Reihe nach",d:"Das Licht trifft die Brillanten in der Folge 1, 2, 3",r:"Die Brillanten tragen Zahlen. Von der Lampe aus muss das Licht zuerst die 1 treffen, dann die 2 und so weiter. Es leuchten nur Brillanten, die an der Reihe waren."},
  rand:{n:"Randzahlen",d:"So viele Spiegel der Reihe trifft das Licht",r:"Eine Zahl am Rand sagt, wie viele Spiegel dieser Zeile oder Spalte das Licht am Ende trifft. Ein Spiegel zählt einmal, auch wenn das Licht beide Seiten trifft. Stimmt die Zahl gerade, wird sie blass."},
  dunkel:{n:"Dunkelkammer",d:"Erst planen, dann dreimal Licht zur Probe",r:"Du siehst das Licht nicht. Verfolge seinen Weg im Kopf und stelle alle Spiegel ein. Die Taste „Licht“ schaltet die Lampe ein, bis du wieder etwas drehst. Dreimal ist das frei, danach kostet jede Probe 30 Sekunden. Gelöst ist das Rätsel, wenn beim Einschalten alles stimmt."},
  randlos:{n:"Randlos",d:"Licht läuft über den Rand auf die andere Seite",r:"Das Spielfeld hat keinen Rand: Was rechts hinausläuft, kommt links wieder herein, und oben und unten genauso. Lampe und Ziel stehen auf dem Spielfeld. Das Licht muss von der offenen Seite ins Ziel laufen."},
  waben:{n:"Waben",d:"Sechsecke, jeder Spiegel hat drei Stellungen",r:"Das Spielfeld besteht aus Sechsecken, und das Licht läuft in sechs Richtungen. Ein Spiegel hat drei Stellungen. Liegt er genau in der Richtung des Lichts, läuft es geradeaus weiter."},
  setzen:{n:"Spiegelvorrat",d:"Wenige Spiegel, du suchst die Plätze",r:"Du setzt die Spiegel selbst, auf ein beliebiges leeres Feld. Oben steht, wie viele du noch hast. Festgeschraubte Spiegel stehen schon richtig. Auf einen Brillanten passt kein Spiegel."},
  raeume:{n:"Spiegelräume",d:"Ein Spiegel je Raum, gleiche Buchstaben verbinden",r:"Dicke Linien teilen das Spielfeld in Räume. Setze in jeden Raum genau einen Spiegel. Das Licht, das bei einem Buchstaben hineinläuft, muss beim gleichen Buchstaben wieder herauskommen. Stehen zwei Spiegel in einem Raum, werden sie rot."}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[["Original",["classic","daily"]],["Mehr Licht",["zwei","teiler"]],["Strengere Regeln",["schatten","reihe"]],["Andere Hinweise",["rand","dunkel"]],["Anderes Spielfeld",["randlos","waben"]],["Selbst setzen",["setzen","raeume"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in cells (width x height); portrait format for the larger ones
const SZ={klein:{n:"Klein",w:5,h:5},mittel:{n:"Mittel",w:7,h:7},gross:{n:"Groß",w:8,h:11},mega:{n:"Mega",w:10,h:14}},SZK=["klein","mittel","gross","mega"];
const SZX={waben:{klein:[4,5],mittel:[6,7],gross:[7,10],mega:[9,13]},raeume:{mega:[9,12]}};
const szOf=(m,z)=>SZX[m]&&SZX[m][z]||[SZ[z].w,SZ[z].h],dimTx=p=>p.size[0]+"×"+p.size[1];
// Examples for the start screen, the list and the help: small fixed puzzles
const EXS=/*__EX__*/,EXP={};
function exP(m){if(m==="daily")m=dType(dKey());if(!EXP[m]){const[s,t]=EXS[m==="dunkel"?"classic":m],p=KG.unpack(t,m==="dunkel"?"classic":m,s,"leicht");p.mode=m;EXP[m]=p}return EXP[m]}
// ---- New puzzles ----
// Made on the device; the types, sizes and levels that take too long have a stock (SV), used when nothing was found in time
const SV=/*__STOCK__*/;
function make(m,z,l){const b=m==="dunkel"||m==="reihe"&&SV["classic-"+z+"-"+l]?"classic":m,s=szOf(m,z),sd=()=>Math.random()*4294967296>>>0,k=SV[b+"-"+z+"-"+l];
  let p=KG.generate(m==="dunkel"?"classic":m,s,l,sd(),{ms:k?700:5000});
  if(!p&&k){const t=k.split(" ");p=KG.fromStock(t[rnd(t.length)],b,s,l,KG.rng(sd()));if(m==="reihe"){p.mode=m;KG.finish(p)}}
  if(p&&m==="dunkel"){p.mode=m;p.lt=0}return p}
// ---- State ----
// One number per cell: position of the mirror (types with mirrors to place: 0 empty, 1 "/", 2 "\"), LK = locked by the player or by a hint
const LK=16,PL=p=>!!KG.PLACE[p.mode],solSt=p=>p.sv.slice(),fixOf=p=>p.fxs||(Object.defineProperty(p,"fxs",{value:new Set((p.fix||[]).map(f=>f[0]))}),p.fxs);
const mirOf=p=>p.mrs||(Object.defineProperty(p,"mrs",{value:new Set([...p.mir,...(p.spl||[])])}),p.mrs);
// Cells the light passes in the solution; a mirror elsewhere can stand as it likes
const wayOf=(p,g)=>{if(!p.wys){const w=[];KG.light(p,g,KG.cellAt(p,g,p.sv)).forEach(b=>b.S.forEach(([c])=>{if(!w.includes(c))w.push(c)}));Object.defineProperty(p,"wys",{value:w})}return p.wys};
const right=(p,g,s,c)=>PL(p)?(s[c]&3)===p.sv[c]:!mirOf(p).has(c)||(s[c]&15)===p.sv[c]||!wayOf(p,g).includes(c);
// What can be locked: cells with a mirror; where the player places them, every cell that can take one
const isFix=c=>fixOf(P).has(c),canSet=c=>PL(P)?!P.cry.some(x=>x[0]===c):mirOf(P).has(c);
// Light as it is now and what it reaches: ok of n. on: crystals that shine
function reach(p,g,st){const L=KG.light(p,g,KG.cellAt(p,g,st)),h=new Map(),pos=new Map(),on=new Set();L.forEach(b=>b.S.forEach(([c],k)=>{h.set(c,(h.get(c)||0)|1<<b.col);if(!pos.has(c))pos.set(c,k)}));
  let last=-1;for(const[c,k]of p.cry){if(!((h.get(c)||0)>>(k||0)&1)){if(p.order)break;continue}if(p.order){if(pos.get(c)<last)break;last=pos.get(c)}on.add(c)}
  const pr=p.pair?L.map((b,i)=>b.ends.some(e=>e.t==="goal"&&e.i===i)):[];return{L,h,on,pr,ok:p.pair?pr.filter(x=>x).length:on.size,n:p.pair?pr.length:p.cry.length}}
// ---- Drawing ----
// Symbols in units of a cell, centre 0,0. Brillant: Jo, 2026-12-25, 88 % of the first draft, the glow stays inside its cell
const BR=.88,S_BR='<g transform="scale('+BR+') translate(0 -.04)"><path class="cb" d="M-.2-.25H.2L.35-.07L0 .33L-.35-.07Z"/><path class="cf" d="M-.35-.07H.35M-.2-.25L-.12-.07L0-.25L.12-.07L.2-.25M-.12-.07L0 .33L.12-.07"/></g>';
const S_NR=n=>'<path class="cb" d="M-.2-.29H.2L.34-.08L0 .33L-.34-.08Z"/><text class="cn'+(n>9?" w":"")+'" y=".06">'+n+"</text>";
const S_ICE=[0,60,120].map(a=>'<path transform="rotate('+a+')" d="M0-.29V.29M-.085-.235L0-.15L.085-.235M-.085 .235L0 .15L.085 .235"/>').join("");
const S_LAMP='<rect class="lb" x="-.27" y="-.17" width=".36" height=".34" rx=".07"/><path class="lb" d="M.09-.09L.24-.15V.15L.09 .09Z"/><circle class="ld" cx="-.09" r=".055"/>',S_GOAL='<path class="gb" d="M-.12-.23A.24 .24 0 1 1-.12 .23"/><circle class="gd" r=".085"/>';
const S_MIR=(l,w)=>'<path class="mr"'+(w?' style="stroke-width:'+w+'"':"")+' d="M'+-l+" 0H"+l+'"/>',S_SPL=l=>'<rect class="sp" x="'+-l+'" y="-.085" width="'+2*l+'" height=".17" rx=".05"/><path class="sq" d="M'+(-l*.72).toFixed(3)+" 0H"+(l*.72).toFixed(3)+'"/>';
const padOf=p=>p.mode==="randlos"?.32:.62,padMini=p=>p.mode==="randlos"?.25:.62;
let clipN=0;
// st: state per cell. opt: u = px per cell, mini (list), won, anim (start screen: the light runs in), dark (no light),
// err, hin: sets of cells (wrong, just set by a hint), trn: Map cell -> degrees it has just been turned
function boardSVG(p,g,st,opt){opt=opt||{};const u=opt.u||40,mini=opt.mini,K=g.K,rm=!!p.pair,pd=mini?padMini(p):padOf(p),W=(g.W+2*pd)*u,H=(g.H+2*pd)*u,X=v=>((v+pd)*u).toFixed(1),f=v=>(v*u).toFixed(2),dark=opt.dark,show=opt.won||mini;
  const{L,h:hit,on:lit,pr}=reach(p,g,st),at=KG.cellAt(p,g,st),spl=new Set(p.spl||[]),fx=fixOf(p),has=(q,c)=>q&&q.has(c),A=Array.from({length:K},(_,d)=>[Math.cos(d*2*Math.PI/K),Math.sin(d*2*Math.PI/K)]);
  const put=(x,y,h,k)=>'<g transform="translate('+X(x)+" "+X(y)+") scale("+(u*(k||1)).toFixed(2)+')">'+h+"</g>",line=(a,b,c,d,k,w)=>'<line class="'+k+'" stroke-width="'+w+'" x1="'+X(a)+'" y1="'+X(b)+'" x2="'+X(c)+'" y2="'+X(d)+'"/>',
    hex=(c,r)=>"M"+[0,1,2,3,4,5].map(i=>{const a=Math.PI/6+i*Math.PI/3;return X(g.P[c][0]+Math.cos(a)*r)+" "+X(g.P[c][1]+Math.sin(a)*r)}).join("L")+"Z",
    cell=(c,k,i)=>g.hex?'<path class="'+k+'" d="'+hex(c,1/Math.sqrt(3)-i)+'"/>':'<rect class="'+k+'" x="'+X(g.P[c][0]-.5+i)+'" y="'+X(g.P[c][1]-.5+i)+'" width="'+f(1-2*i)+'" height="'+f(1-2*i)+'" rx="'+f(.1)+'"/>';
  let s=mini?'<rect width="'+W+'" height="'+H+'" rx="'+u*.35+'" class="mbg"/>':"",b="",ic="";
  // Cells that are locked, screwed down, wrong or just set by a hint
  if(!show)for(let c=0;c<g.n;c++){if(st[c]&LK||fx.has(c))s+=cell(c,"nt",.05);if(has(opt.err,c)||has(opt.hin,c))s+=cell(c,has(opt.err,c)?"nt er":"nt hi",.05)}
  const gw=Math.max(mini?.6:1,u*.028).toFixed(2);
  if(g.hex)for(let c=0;c<g.n;c++)s+='<path class="gl" fill="none" stroke-width="'+gw+'" d="'+hex(c,1/Math.sqrt(3))+'"/>';
  else{for(let i=0;i<=g.W;i++)s+=line(i,0,i,g.H,"gl",gw);for(let i=0;i<=g.H;i++)s+=line(0,i,g.W,i,"gl",gw)}
  if(rm)for(let c=0;c<g.n;c++)for(const d of[0,1]){const q=g.nb[c][d],[x,y]=g.P[c];if(q>=0&&p.room[q]!==p.room[c])s+=d?line(x-.5,y+.5,x+.5,y+.5,"rml",f(mini?.1:.07)):line(x+.5,y-.5,x+.5,y+.5,"rml",f(mini?.1:.07))}
  if(!dark){
    // Soft light round a crystal that is hit, inside its cell
    if(!mini&&lit.size){const id="kgl"+(++clipN);b+="<defs>"+[0,1].map(k=>'<radialGradient id="'+id+k+'" class="l'+k+'"><stop class="g0" offset=".12"/><stop class="g1" offset=".5"/><stop class="g2" offset="1"/></radialGradient>').join("")+"</defs>"+p.cry.filter(x=>lit.has(x[0])).map(([c,k])=>'<circle class="kgl" cx="'+X(g.P[c][0])+'" cy="'+X(g.P[c][1])+'" r="'+f(.5)+'" fill="url(#'+id+(k||0)+')"/>').join("")}
    // The light: one path per beam, a soft wide line below a thin one. Spiegelräume: only joined pairs shine
    let gl="",co="",off="";L.forEach((q,qi)=>{let d="",len=0,px="",py="";const ok=!rm||pr[qi];if(!ok&&mini)return;const go=(x,y,x2,y2)=>{const a=X(x)+" "+X(y);d+=(a===px?"":"M"+a)+"L"+X(x2)+" "+X(y2);px=X(x2)+" "+X(y2);len+=Math.hypot(x2-x,y2-y)};
      for(const[c,i,o]of q.S){const[x,y]=g.P[c],e=(i+K/2)%K,z=k=>g.nb[c][k]<0?.62:.5;if(i>=0)go(x+A[e][0]*z(e),y+A[e][1]*z(e),x,y);if(o>=0)go(x,y,x+A[o][0]*z(o),y+A[o][1]*z(o))}
      const w=rm&&L.length>2?.75:1,an=opt.anim?' pathLength="1"':"";if(!ok){off+='<path class="kbo" stroke-width="'+f(.03)+'" d="'+d+'"/>';return}
      if(!mini)gl+='<path class="kbg l'+q.col+'" stroke-width="'+f(.24*w)+'" d="'+d+'"/>';co+='<path class="kbm l'+q.col+(opt.anim?" run":"")+'"'+an+' stroke-width="'+f((mini?.12:.066)*w)+'" d="'+d+'"/>'});b+=off+gl+co}
  // Mirrors
  const cnt=rm&&!show?st.reduce((a,v,c)=>{if(v&3)a[p.room[c]]=(a[p.room[c]]||0)+1;return a},{}):{};
  for(let c=0;c<g.n;c++){const o=at(c),lk=!show&&!fx.has(c)&&st[c]&LK;let h="";
    if(o>=0){const a=K===4?(o?45:-45):o*60,l=g.hex?.36:.37,on=!dark&&hit.has(c)&&(!rm||pr.some((v,i)=>v&&L[i].S.some(x=>x[0]===c))),t=opt.trn&&opt.trn.get(c);
      h='<g class="'+(on?"on":"")+(cnt[p.room&&p.room[c]]>1&&!fx.has(c)?" two":"")+(t?' tn" style="--a:'+-t+'deg':"")+'"><g transform="rotate('+a+')">'+(spl.has(c)?S_SPL(l):S_MIR(l))+"</g></g>"}
    else if(lk)h='<circle class="scw" r=".055"/>';
    if(!mini&&fx.has(c))h+=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>'<circle class="scw" cx="'+i*(g.hex?.26:.38)+'" cy="'+j*(g.hex?.32:.38)+'" r=".035"/>').join("");
    if(lk)h+='<g transform="translate('+(g.hex?".22 -.4":".37 -.36")+')"><rect class="lok" x="-.07" y="-.02" width=".14" height=".11" rx=".025"/><path class="loh" d="M-.042-.02V-.05A.042 .042 0 0 1 .042-.05V-.02"/></g>';
    if(h)ic+=put(g.P[c][0],g.P[c][1],h)}
  p.cry.forEach(([c,k],i)=>{ic+=put(g.P[c][0],g.P[c][1],'<g class="kr l'+(k||0)+(k||p.lamps.length>1?" c2":"")+(!dark&&lit.has(c)?" on":"")+'">'+(p.order?S_NR(i+1):S_BR)+"</g>",mini?1.25:1)});
  for(const c of p.ice||[])ic+=put(g.P[c][0],g.P[c][1],'<g class="ice'+(!dark&&hit.has(c)?" bad":"")+'">'+S_ICE+"</g>",mini?1.25:1);
  // Lamps and goals, or the letters of the pairs
  const box=(q,d,h)=>{const[x,y]=g.P[q.c],e=g.wrap?0:.8;return put(x+A[d][0]*e,y+A[d][1]*e,h)};
  if(rm)p.lamps.forEach((l,i)=>{for(const[q,d]of[[l,(l.d+2)%4],[p.goals[i],p.goals[i].d]])ic+=box(q,d,'<text class="ltr'+(pr[i]&&!dark?" on":"")+'" y=".13">'+(i<26?String.fromCharCode(65+i):"ÄÖÜ"[i-26])+"</text>")});
  else{p.lamps.forEach(l=>{ic+=box(l,g.wrap?l.d:(l.d+K/2)%K,'<g class="l'+(l.col||0)+'" transform="rotate('+l.d*360/K+')">'+S_LAMP+"</g>")});
    p.goals.forEach((z,i)=>{const on=!dark&&L.some(q=>q.col===(z.col||0)&&q.ends.some(e=>e.t==="goal"&&e.i===i));ic+=box(z,z.d,'<g class="gz l'+(z.col||0)+(z.col||p.lamps.length>1?" c2":"")+(on?" on":"")+'" transform="rotate('+z.d*360/K+')">'+S_GOAL+"</g>")})}
  if(p.rand)for(let ax=0;ax<2;ax++)p.rand[ax].forEach((v,i)=>{let k=0;for(const c of p.mir)if((ax?c/g.w|0:c%g.w)===i&&hit.has(c))k++;ic+=put(ax?-.32:i+.5,ax?i+.5:-.32,'<text class="rn'+(!dark&&!mini&&!opt.won&&k===v?" on":"")+'" y=".125">'+v+"</text>")});
  if(g.wrap){const id="kgr"+(++clipN),w=g.W*u,h=g.H*u;s+='<g id="'+id+'">'+b+ic+'</g><g class="gho">'+[[w,0],[-w,0],[0,h],[0,-h]].map(([a,q])=>'<use href="#'+id+'" x="'+a.toFixed(1)+'" y="'+q.toFixed(1)+'"/>').join("")+'</g><rect class="bdr" stroke-dasharray="'+f(.14)+" "+f(.12)+'" stroke-width="'+f(.03)+'" x="'+X(0)+'" y="'+X(0)+'" width="'+w+'" height="'+h+'"/>'}
  else s+=(g.hex?"":'<rect class="bdr" stroke-width="'+f(mini?.06:.035)+'" x="'+X(0)+'" y="'+X(0)+'" width="'+f(g.W)+'" height="'+f(g.H)+'" rx="'+f(.05)+'"/>')+b+ic;
  if(opt.cal)s+='<g transform="translate('+(W-24)+' 2)"><rect width="22" height="22" rx="4" fill="#f4f1ea" stroke="#1b1c1e"/><path d="M4 0h14a4 4 0 0 1 4 4v3H0V4a4 4 0 0 1 4-4z" fill="#c9b17a"/><text x="11" y="18.5" font-size="11" font-weight="700" text-anchor="middle" fill="#1b1c1e" font-family="Geist,sans-serif">'+new Date().getDate()+"</text></g>";
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W.toFixed(1)+" "+H.toFixed(1)+'" class="kg'+(opt.won?" won":mini?" mini":"")+'"'+(g.wrap?' style="overflow:hidden"':"")+">"+s+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days. No time limit and no stock here: every device must find the same puzzle
const DTYPES=["classic","schatten","raeume","zwei","rand","waben","teiler","dunkel","setzen","reihe"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString("de-DE",{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"kg-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=KG.generate(m==="dunkel"?"classic":m,szOf(m,"mittel"),"mittel",h>>>0,{tries:3000});if(p){p.day=k;if(m==="dunkel"){p.mode=m;p.lt=0}}return p}
