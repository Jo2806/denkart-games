// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help. {g} and {v}: colours of the two nets (black and violet in Kontrast)
// The rules of the types in the group "Extrem" are combined in MIX (tsunagi-core.js); has(m, r) asks for them
const has=NW.has,MD={
  classic:{n:$t("Klassisch"),d:$t("Kabel drehen, bis alle Computer am Server hängen"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  firewall:{n:$t("Firewall"),d:$t("Durch rote Mauern führt kein Kabel"),r:$t("Zwischen manchen Feldern steht eine rote Mauer. Dort kann kein Kabel hindurch, auch wenn sich zwei Enden gegenüberliegen.")},
  einbahn:{n:$t("Einbahn"),d:$t("Daten fließen nur in Pfeilrichtung"),r:$t("An einem Pfeil fließen die Daten nur in eine Richtung, vom Server weg. Zeigt der Pfeil gegen den Strom, geht es dort nicht weiter. Nicht an jedem Pfeil liegt am Ende ein Kabel.")},
  zwei:{n:$t("Zwei Netze"),d:$t("Zwei Server, jeder versorgt seine Computer"),r:$t("Es gibt zwei Server. Die Farbe am Fuß eines Computers zeigt, zu welchem er gehört. Jedes Kabel gehört am Ende zu einem der beiden Netze, und die Netze dürfen sich nicht berühren.")},
  funk:{n:$t("Funk"),d:$t("Antennen mit gleicher Zahl sind verbunden"),r:$t("Zwei Antennen mit derselben Zahl sind über Funk verbunden. Was an der einen ankommt, geht bei der anderen weiter.")},
  randlos:{n:$t("Randlos"),d:$t("Kabel laufen über den Rand auf die andere Seite"),r:$t("Das Spielfeld hat keinen Rand: Was rechts hinausläuft, kommt links wieder herein, und oben und unten genauso. Außen siehst du blass, was auf der anderen Seite liegt. Felder mit vier Schrauben sitzen fest und stimmen schon.")},
  waben:{n:$t("Waben"),d:$t("Sechsecke statt Quadrate"),r:$t("Das Spielfeld besteht aus Sechsecken. Ein Feld hat sechs Stellungen, und Kabel können in sechs Richtungen laufen.")},
  kreuz:{n:$t("Kurven und Brücken"),d:$t("Zwei Kabel auf einem Feld, ohne Kontakt"),r:$t("Auf vielen Feldern liegen zwei Kabel, die sich nicht berühren: meist als zwei Kurven nebeneinander, selten als Brücke übereinander. Beide müssen am Ende verbunden sein.")},
  gekoppelt:{n:$t("Gekoppelt"),d:$t("Felder mit gleichem Buchstaben drehen sich zusammen"),r:$t("Zwei Felder mit demselben Buchstaben hängen zusammen: Drehst du das eine, dreht sich das andere mit. Am Ende müssen beide stimmen.")},
  fernfunk:{n:$t("Fernfunk"),d:$t("Kombination aus Randlos und Funk"),r:$t("Das Spielfeld hat keinen Rand: Was rechts hinausläuft, kommt links wieder herein, und oben und unten genauso. Außen siehst du blass, was auf der anderen Seite liegt. Felder mit vier Schrauben sitzen fest und stimmen schon. Zwei Antennen mit derselben Zahl sind über Funk verbunden. Was an der einen ankommt, geht bei der anderen weiter.")},
  wabennetz:{n:$t("Wabennetz"),d:$t("Kombination aus Waben, Kurven und Brücken"),r:$t("Das Spielfeld besteht aus Sechsecken. Ein Feld hat sechs Stellungen, und Kabel können in sechs Richtungen laufen. Auf vielen Feldern liegen zwei Kabel, die sich nicht berühren: meist als zwei Kurven nebeneinander, selten als Brücke übereinander. Beide müssen am Ende verbunden sein.")},
  doppelnetz:{n:$t("Doppelnetz"),d:$t("Kombination aus Zwei Netze, Kurven und Brücken"),r:$t("Es gibt zwei Server. Die Farbe am Fuß eines Computers zeigt, zu welchem er gehört. Jedes Kabel gehört am Ende zu einem der beiden Netze, und die Netze dürfen sich nicht berühren. Auf vielen Feldern liegen zwei Kabel, die sich nicht berühren: meist als zwei Kurven nebeneinander, selten als Brücke übereinander. Beide müssen am Ende verbunden sein. Auf einem Feld mit zwei Kabeln darf jedes zu einem anderen Netz gehören.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Hindernisse"),["firewall","einbahn"]],[$t("Mehr Geräte"),["zwei","funk"]],[$t("Anderes Spielfeld"),["randlos","waben"]],[$t("Ganz anders"),["kreuz","gekoppelt"]],[$t("Extrem"),["fernfunk","wabennetz","doppelnetz"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in cells (width x height); portrait format for the larger ones
const SZ={klein:{n:$t("Klein"),w:5,h:5},mittel:{n:$t("Mittel##Größe"),w:7,h:7},gross:{n:$t("Groß"),w:8,h:11},mega:{n:$t("Mega"),w:10,h:14}},SZK=["klein","mittel","gross","mega"];
const SZX={waben:{klein:[4,5],mittel:[6,7],gross:[7,10],mega:[9,13]}};SZX.wabennetz=SZX.waben;
// Share of cells with two cables in "Kurven und Brücken" (Jo, 2026-12-27: many more than the 10 % before); a little lower on large boards, where the search takes longer
// "Extrem": x is lower on hexagons, where these cells give away more. hard: time for the search for a harder puzzle (ms), tries: how many of them, goal: enough steps of thinking ahead
const EXO={wabennetz:{x:{klein:.16,mittel:.18,gross:.22,mega:.2},tries:{klein:8,mittel:4,gross:2,mega:1}},doppelnetz:{x:{klein:.2,mittel:.24,gross:.22,mega:.2},tries:{klein:3,mittel:1,gross:1,mega:1}},fernfunk:{x:{},tries:{klein:2,mittel:1,gross:1,mega:1}}},GOAL={klein:4,mittel:7,gross:10,mega:12};
const twoOf=(m,z,l)=>EXO[m]?{x:EXO[m].x[z],hard:l==="leicht"?0:(l==="mittel"?400:m==="doppelnetz"&&z==="mega"?1800:1000)/EXO[m].tries[z],tries:EXO[m].tries[z],goal:GOAL[z]}:m==="kreuz"?{x:{klein:.25,mittel:.28,gross:.24,mega:.2}[z]}:undefined;
const szOf=(m,z)=>SZX[m]&&SZX[m][z]||[SZ[z].w,SZ[z].h],dimTx=p=>p.size[0]+"×"+p.size[1];
// Examples for the start screen, the list and the help: small fixed puzzles
const EXS={classic:3,firewall:4,einbahn:6,zwei:9,funk:5,randlos:7,waben:3,kreuz:5,gekoppelt:8,fernfunk:3,wabennetz:3,doppelnetz:3},EXP={};
function exP(m){if(m==="daily")m=dType(dKey());if(!EXP[m])for(let k=0;k<20&&!EXP[m];k++)EXP[m]=NW.generate(m,[4,4],"leicht",EXS[m]+k*100,EXO[m]&&{x:.25});return EXP[m]}
// ---- State ----
// One number per cell: turns since the start (0 to K-1), LK = locked by the player (or by a hint). Games saved before 2026-12-25.5 can also hold a 32, it has no meaning any more
const LK=16,rotOf=s=>s.map(v=>v&15),solSt=p=>p.sv.slice();
// Does cell c show the picture of the solution? (a straight cable looks the same after half a turn)
const pic=(p,g,c,r)=>p.t[c].map(m=>NW.turn(m,r%g.K,g.K)).sort((a,b)=>a-b).join(),right=(p,g,s,c)=>pic(p,g,c,s[c]&15)===pic(p,g,c,p.sv[c]);
const mate=(p,c)=>{for(const[a,b]of p.pair||[]){if(a===c)return b;if(b===c)return a}return -1},radioOf=p=>new Map((p.radio||[]).flatMap(([a,b],i)=>[[a,i+1],[b,i+1]]));
// Cells with a computer
const comps=p=>{const r=radioOf(p);return p.t.map((_,c)=>c).filter(c=>p.t[c].length===1&&NW.bits(p.t[c][0])===1&&!p.srv.includes(c)&&!r.has(c))};
// ---- Drawing ----
// Symbols in units of a cell, centre 0,0 (Jo, 2026-12-24: monitor with a tick once connected, cabinet as server, no filled areas)
const sLn=d=>'<path class="qn" d="'+d+'"/>',sBx=(x,y,w,h,r)=>'<rect class="qb" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"/>',
  S_SRV=sBx(-.29,-.37,.58,.74,.07)+sLn("M-.29-.125H.29M-.29 .125H.29")+[-.245,0,.245].map(y=>sLn("M-.17 "+y+"H.02")+'<circle class="qd" cx=".17" cy="'+y+'" r=".04"/>').join(""),
  S_SCR=sBx(-.32,-.31,.64,.44,.06),S_FT='<path class="qb" d="M-.065 .13L-.09 .27H.09L.065 .13Z"/>'+sLn("M-.18 .28H.18"),S_TCK=sLn("M-.12-.09L-.035-.005L.13-.175");
const S_SMALL=.77,S_SRVK=.78,S_GLAD=.88; // computers and server leave room for their cables to be seen (Jo, 2026-12-28); a laughing computer stays larger
// net: number of the net or -1, own: net the computer belongs to (Zwei Netze) or undefined
const comp=(net,own)=>{const k=net<0?"":" l"+net;return'<g transform="scale('+S_SMALL+')"><g class="q'+(own===undefined?k:" l"+own)+'">'+S_FT+'</g><g class="q'+k+'">'+S_SCR+(net>=0&&(own===undefined||own===net)?S_TCK:"")+"</g></g>"};
// A laughing computer on the solved board (Jo, 2026-12-27). ink: colour of eyes and mouth. The success animation draws the same face
const glee=(net,ink)=>'<g transform="scale('+S_GLAD+')"><g class="q l'+net+'">'+S_FT+'</g></g><g class="q l'+net+'"><rect x="-.32" y="-.31" width=".64" height=".44" rx=".06" style="fill:currentColor;stroke:none"/>'+[-1,1].map(s=>'<ellipse cx="'+s*.109+'" cy="-.152" rx=".035" ry=".045" style="fill:'+ink+';stroke:none"/>').join("")+'<path d="M.0905 .0005A.128 .128 0 0 1-.0905 .0005" style="fill:none;stroke:'+ink+';stroke-width:.045;stroke-linecap:round"/></g>';
const antenna=(net,n)=>'<g class="q'+(net<0?"":" l"+net)+'"><circle class="qb" r=".2"/>'+sLn("M-.28-.16A.32 .32 0 0 0-.28 .16M.28-.16A.32 .32 0 0 1 .28 .16")+'<text class="qt" y=".097">'+n+"</text></g>";
const padOf=p=>has(p.mode,"randlos")?.32:.06,padMini=p=>has(p.mode,"randlos")?.2:.3;
let clipN=0;
// st: state per cell. opt: u = px per cell, mini (list), won, anim (start screen: the cells turn into place),
// lit: only cells up to so many steps from the server are drawn as connected (-1: none, missing: all),
// err, hin: sets of cells (wrong, just turned by a hint), trn: Map cell -> steps it has just been turned
function boardSVG(p,g,st,opt){opt=opt||{};const u=opt.u||40,mini=opt.mini,K=g.K,rot=rotOf(st),{T,L:L0}=NW.light(p,g,rot),near=opt.lit===undefined||opt.lit===Infinity?null:steps(p,g,T),L=near?L0.map((l,c)=>l.map((v,j)=>near[c][j]<=opt.lit?v:-1)):L0,pd=mini?padMini(p):padOf(p),W=(g.W+2*pd)*u,H=(g.H+2*pd)*u,X=v=>((v+pd)*u).toFixed(1),f=v=>(v*u).toFixed(2);
  const A=Array.from({length:K},(_,d)=>[Math.cos(d*2*Math.PI/K),Math.sin(d*2*Math.PI/K)]),at=(d,l)=>(A[d][0]*l).toFixed(3)+" "+(A[d][1]*l).toFixed(3),arc=(a,b)=>{const w=Math.min(b-a,K-b+a),r=(.5*Math.tan(w*Math.PI/K)).toFixed(3).replace(/^0|\.?0+$/g,"");return at(a,.5)+"A"+r+" "+r+" 0 0 "+(b-a===w?0:1)+" "+at(b,.5)},dirs=m=>[...Array(K).keys()].filter(d=>m>>d&1),col=n=>n<0?"":" l"+n;
  const own=new Map(p.own||[]),ra=radioOf(p),pr=new Map((p.pair||[]).flatMap(([a,b],i)=>[[a,i],[b,i]])),fx=new Set(p.fix||[]),wl=new Set(p.walls||[]),inS=(q,c)=>q&&q.has(c),show=opt.won||opt.anim||mini;
  const hex=(c,r)=>"M"+[0,1,2,3,4,5].map(i=>{const a=Math.PI/6+i*Math.PI/3;return X(g.P[c][0]+Math.cos(a)*r)+" "+X(g.P[c][1]+Math.sin(a)*r)}).join("L")+"Z",
    cell=(c,k,i,x)=>g.hex?'<path class="'+k+'"'+(x||"")+' d="'+hex(c,1/Math.sqrt(3)-i)+'"/>':'<rect class="'+k+'"'+(x||"")+' x="'+X(g.P[c][0]-.5+i)+'" y="'+X(g.P[c][1]-.5+i)+'" width="'+f(1-2*i)+'" height="'+f(1-2*i)+'" rx="'+f(.1)+'"/>',
    put=(c,h,k)=>'<g transform="translate('+X(g.P[c][0])+" "+X(g.P[c][1])+") scale("+(u*(k||1)).toFixed(2)+')">'+h+"</g>",
    line=(x1,y1,x2,y2,c,w,x)=>'<line class="'+c+'" stroke-width="'+w+'" x1="'+X(x1)+'" y1="'+X(y1)+'" x2="'+X(x2)+'" y2="'+X(y2)+'"'+(x||"")+"/>";
  let s=mini?'<rect width="'+W+'" height="'+H+'" rx="'+u*.35+'" class="mbg"/>':"",cb="",ic="";
  // Cells that are locked, screwed down, wrong or just turned by a hint
  if(!show)for(let c=0;c<g.n;c++){if(st[c]&LK||fx.has(c))s+=cell(c,"nt",.05);if(inS(opt.err,c)||inS(opt.hin,c))s+=cell(c,inS(opt.err,c)?"nt er":"nt hi",.05)}
  const gw=Math.max(mini?.6:1,u*.028).toFixed(2);
  if(g.hex)for(let c=0;c<g.n;c++)s+='<path class="gl" fill="none" stroke-width="'+gw+'" d="'+hex(c,1/Math.sqrt(3))+'"/>';
  else{for(let i=0;i<=g.W;i++)s+=line(i,0,i,g.H,"gl",gw);for(let i=0;i<=g.H;i++)s+=line(0,i,g.W,i,"gl",gw)}
  // Start screen: the cells turn one after another, from the server outwards
  const wait=opt.anim?far(p,g,T):null;
  for(let c=0;c<g.n;c++){const one=T[c].length===1,end=one&&NW.bits(T[c][0])===1;
    // An end without a partner stops before the edge of its cell
    const len=d=>{const e=g.ce[c][d],b=(d+K/2)%K;return e>=0&&!wl.has(e)&&T[g.nb[c][d]].some(m=>m>>b&1)?.5:end?.46:.4};
    let h="";if(one){const l=dirs(T[c][0]);h='<path class="nc'+col(L[c][0])+'" d="'+(l.length===2?"M"+at(l[0],len(l[0]))+"L0 0L"+at(l[1],len(l[1])):l.map(d=>"M0 0L"+at(d,len(d))).join(""))+'"/>'}
    else T[c].forEach((m,i)=>{const[a,b]=dirs(m),str=b-a===K/2;if(str&&i&&NW.bits(T[c][0]&(1<<K/2)-1)===1)h+='<path class="gap" d="M'+at(a,.2)+"L"+at(b,.2)+'"/>';
      h+='<path class="nc'+col(L[c][i])+'" d="M'+(str?at(a,len(a))+"L"+at(b,len(b)):arc(a,b))+'"/>'});
    const tr=opt.trn&&opt.trn.get(c),an=wait&&p.sv[c]?' class="rt dr" style="--a:'+(-(p.sv[c]>K/2?p.sv[c]-K:p.sv[c])*360/K)+"deg;--w:"+(.35+wait[c]*.13).toFixed(2)+'s"':tr?' class="rt tn" style="--a:'+(-tr*360/K)+'deg"':"";
    cb+=put(c,"<g"+an+">"+h+"</g>");
    const si=p.srv.indexOf(c);
    if(si>=0)ic+=put(c,'<g class="q l'+si+'" transform="scale('+S_SRVK+')">'+S_SRV+"</g>",mini?1.3:1);
    else if(ra.has(c))ic+=put(c,antenna(L[c][0],ra.get(c)),mini?1.2:1);
    else if(end)ic+=put(c,opt.anim?'<g class="dc" style="--w:'+(.35+wait[c]*.13).toFixed(2)+'s">'+comp(L[c][0],own.get(c))+"</g>":opt.glad&&L[c][0]>=0?glee(L[c][0],opt.glad):comp(L[c][0],own.get(c)),mini?1.45:1);
    if(pr.has(c)){ic+=cell(c,"cp",mini?.08:.06,' stroke-width="'+f(mini?.07:.035)+'"');if(!mini)ic+='<text class="cpt" font-size="'+f(.21)+'" x="'+X(g.P[c][0]-.4)+'" y="'+X(g.P[c][1]-.245)+'">'+String.fromCharCode(65+pr.get(c))+"</text>"}
    if(!show&&fx.has(c))for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])ic+='<circle class="scw" cx="'+X(g.P[c][0]+a*.38)+'" cy="'+X(g.P[c][1]+b*.38)+'" r="'+f(.035)+'"/>';
    else if(!show&&st[c]&LK)ic+='<g transform="translate('+X(g.P[c][0]+(g.hex?.22:.37))+" "+X(g.P[c][1]-(g.hex?.4:.36))+") scale("+u.toFixed(2)+')"><rect class="lok" x="-.07" y="-.02" width=".14" height=".11" rx=".025"/><path class="loh" d="M-.042-.02V-.05A.042 .042 0 0 1 .042-.05V-.02"/></g>'}
  if(has(p.mode,"randlos")){const id="tsr"+(++clipN),w=g.W*u,h=g.H*u;
    s+='<g id="'+id+'">'+cb+ic+'</g><g class="gho">'+[[w,0],[-w,0],[0,h],[0,-h]].map(([a,b])=>'<use href="#'+id+'" x="'+a.toFixed(1)+'" y="'+b.toFixed(1)+'"/>').join("")+'</g><rect class="bdr" stroke-dasharray="'+f(.14)+" "+f(.12)+'" stroke-width="'+f(.03)+'" x="'+X(0)+'" y="'+X(0)+'" width="'+w+'" height="'+h+'"/>'}
  else{s+=cb+ic;if(!g.hex&&!mini)s+='<rect class="bdr" stroke-width="'+f(.035)+'" x="'+X(0)+'" y="'+X(0)+'" width="'+f(g.W)+'" height="'+f(g.H)+'" rx="'+f(.05)+'"/>'}
  const mid=e=>{const[a,d]=g.E[e];return[g.P[a][0]+A[d][0]*.5,g.P[a][1]+A[d][1]*.5,d]};
  for(const e of p.walls||[]){const[x,y,d]=mid(e),[a,b]=A[d],q=[x-b*.45,y+a*.45,x+b*.45,y-a*.45];s+=line(...q,"wl1",f(mini?.2:.15));if(!mini)s+=line(...q,"wl2",f(.16),' stroke-dasharray="'+f(.03)+" "+f(.19)+'" stroke-dashoffset="'+f(-.21)+'"')}
  for(const[e,v]of p.dio||[]){const[x,y,d]=mid(e);s+='<g transform="translate('+X(x)+" "+X(y)+") rotate("+(d*360/K+(v?180:0))+") scale("+(u*(mini?1.4:1)).toFixed(2)+')"><path class="dio" d="M-.1-.15L.16 0L-.1 .15Z"/></g>'}
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W.toFixed(1)+" "+H.toFixed(1)+'" class="ts'+(opt.won?" won":mini?" mini":"")+'"'+(has(p.mode,"randlos")?' style="overflow:hidden"':"")+">"+s+"</svg>"}
// Steps from the server, along the cables
// The same per cable, for cells with two cables that don't touch: [cell][cable]
function steps(p,g,T){const K=g.K,w=T.map(l=>l.map(()=>1e9)),q=p.srv.map(c=>[c,0]),ra=new Map((p.radio||[]).flatMap(([a,b])=>[[a,b],[b,a]])),wl=new Set(p.walls||[]);q.forEach(([c])=>w[c][0]=0);
  for(const[c,j]of q){const go=(o,i)=>{if(w[o][i]===1e9){w[o][i]=w[c][j]+1;q.push([o,i])}};if(ra.has(c))go(ra.get(c),0);
    for(let d=0;d<K;d++)if(T[c][j]>>d&1){const o=g.nb[c][d];if(o<0||wl.has(g.ce[c][d]))continue;const i=T[o].findIndex(m=>m>>(d+K/2)%K&1);if(i>=0)go(o,i)}}return w}
function far(p,g,T){const w=Array(g.n).fill(0),seen=new Set(p.srv),q=[...p.srv],ra=new Map((p.radio||[]).flatMap(([a,b])=>[[a,b],[b,a]]));
  while(q.length){const c=q.shift(),go=e=>{if(!seen.has(e)){seen.add(e);w[e]=w[c]+1;q.push(e)}};if(ra.has(c))go(ra.get(c));for(let d=0;d<g.K;d++)if(g.nb[c][d]>=0&&T[c].some(m=>m>>d&1)&&T[g.nb[c][d]].some(m=>m>>(d+g.K/2)%g.K&1))go(g.nb[c][d])}
  return w}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","firewall","waben","funk","kreuz","einbahn","randlos","zwei","gekoppelt"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
// More bridges and curves only from 2027 on, so that the days before stay the same on devices that update later
function makeDaily(k){let h=1779033703;for(const ch of"ts-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k);let p=null;for(let j=0;j<20&&!p;j++)p=NW.generate(m,szOf(m,"mittel"),"mittel",(h>>>0)+j,k>="2027-01-01"?twoOf(m,"mittel"):undefined);if(p)p.day=k;return p}
