// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Jedes Becken braucht genau seine Liter"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  halb:{n:$t("Halbe-halbe"),d:$t("Nur Gabeln, keine Kreuzungen und keine Pumpen"),r:$t("Hier gibt es nur Gabeln mit zwei Wegen. Das Wasser wird also immer nur halbiert, und die Becken brauchen 1, 2, 4, 8 oder mehr Liter.")},
  zaehler:{n:$t("Wasserzähler"),d:$t("Manche Rohre verlangen eine bestimmte Menge"),r:$t("In manchen Rohren sitzt ein Wasserzähler. Seine Zahl sagt, wie viele Liter durch dieses Rohr fließen müssen. Stimmt die Menge, wird sie grün.")},
  verdeckt:{n:$t("Verdeckte Zahlen"),d:$t("Manche Becken verraten ihre Liter nicht"),r:$t("Manche Becken zeigen nur ein Fragezeichen. Wasser brauchen sie trotzdem, aber wie viel es ist, ergibt sich erst aus den anderen Becken. Am Ende siehst du die richtige Zahl.")},
  warm:{n:$t("Warm und kalt"),d:$t("Zwei Quellen, jedes Becken will sein eigenes Wasser"),r:$t("Es gibt zwei Quellen, eine mit kaltem und eine mit warmem Wasser. Die Farbe eines Beckens zeigt, welches Wasser es braucht. Die beiden Netze dürfen sich nirgends berühren.")},
  ventil:{n:$t("Ventile"),d:$t("Hier fließt das Wasser nur in Pfeilrichtung"),r:$t("In manchen Rohren sitzt ein Ventil. Das Wasser kommt nur in Pfeilrichtung hindurch, von der anderen Seite bleibt es davor stehen.")},
  doppel:{n:$t("Doppelrohre"),d:$t("Manche Kacheln tragen zwei getrennte Rohre"),r:$t("Auf manchen Kacheln liegen zwei Rohre, die sich nicht berühren. Das Wasser wechselt dort nie von einem ins andere, und am Ende fließt durch beide Wasser.")},
  randlos:{n:$t("Randlos"),d:$t("Das Wasser läuft auch über den Rand hinaus"),r:$t("Das Spielfeld hat keinen Rand: Was rechts hinausläuft, kommt links wieder herein, und oben und unten genauso. Außen siehst du blass, was auf der anderen Seite liegt.")},
  hex:{n:$t("Waben"),d:$t("Sechseckige Kacheln, Rohre in sechs Richtungen"),r:$t("Die Kacheln sind Sechsecke. Rohre können in sechs Richtungen zeigen, eng oder weit abbiegen oder geradeaus laufen. Auch hier teilt jede Gabel das Wasser in gleiche Teile.")}};
// Order in the list and in the high scores: similar types together. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Anders rechnen"),["halb","zaehler"]],[$t("Andere Becken"),["verdeckt","warm"]],[$t("Andere Rohre"),["ventil","doppel"]],[$t("Anderes Spielfeld"),["randlos","hex"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in tiles (width x height); the numbers stand in suido-core.js
const SZ={klein:{n:$t("Klein")},mittel:{n:$t("Mittel##Größe")},gross:{n:$t("Groß")},mega:{n:$t("Mega")}},SZK=["klein","mittel","gross","mega"];
const szOf=(m,z)=>(m==="hex"?WW.SZH:WW.SZ)[z],dimTx=p=>p.W+"×"+p.H;
// Examples for the start screen and the help: small puzzles made beforehand (WW.generate with 4x4 or 3x4), as searching for them takes too long when the page opens
const EXP={"classic":{"mode":"classic","W":4,"H":4,"lv":"leicht","ar":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"pump":[0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0],"fix":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"t":[[[1]],[[0]],[[1,2]],[[1]],[[0,3]],[[0,1,2]],[[0,2,3]],[[2,3]],[[0,1]],[[0,1,2,3]],[[0,1,2]],[[2]],[[3]],[[3]],[[0,3]],[[2]]],"num":[6,12,0,0,0,0,0,0,0,0,0,1,4,2,0,1],"bc":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"src":[{"c":3,"q":24,"k":0}],"sol":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"start":[3,1,3,1,1,2,1,2,1,0,2,1,3,3,2,2]},"halb":{"mode":"halb","W":4,"H":4,"lv":"leicht","ar":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"pump":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"fix":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"t":[[[1]],[[0]],[[1,2]],[[1]],[[0,1,3]],[[1,2]],[[0,1,3]],[[2,3]],[[1,3]],[[3]],[[0,1,3]],[[2]],[[0,3]],[[0,2]],[[0,2,3]],[[2]]],"num":[1,2,0,2,0,0,0,0,0,1,0,0,0,0,0,2],"bc":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"src":[{"c":11,"q":8,"k":0}],"sol":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"start":[3,1,3,2,1,2,1,1,1,3,3,3,3,1,3,3]},"zaehler":{"mode":"zaehler","W":4,"H":4,"lv":"leicht","ar":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"pump":[0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0],"fix":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"t":[[[1]],[[0]],[[1,2]],[[1]],[[0,3]],[[0,1,2]],[[0,2,3]],[[2,3]],[[0,1]],[[0,1,2,3]],[[0,1,2]],[[2]],[[3]],[[3]],[[0,3]],[[2]]],"num":[6,12,0,0,0,0,0,0,0,0,0,1,4,2,0,1],"bc":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"src":[{"c":3,"q":24,"k":0}],"me":[0,0,12,0,0,0,0,0,0,0,0,0,0,0,1,0],"sol":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"start":[3,1,3,1,1,2,1,2,1,0,2,1,3,3,2,2]},"verdeckt":{"mode":"verdeckt","W":4,"H":4,"lv":"leicht","ar":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"pump":[0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0],"fix":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"t":[[[0]],[[0,1,2]],[[2]],[[1]],[[1]],[[0,1,3]],[[2]],[[1,3]],[[0,3]],[[0,1,2,3]],[[0,1,2]],[[1,2,3]],[[0]],[[2,3]],[[3]],[[3]]],"num":["?",0,1,6,8,0,2,0,0,0,0,0,4,0,0,"?"],"bc":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"src":[{"c":14,"q":24,"k":0}],"sol":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"start":[2,2,1,3,3,1,3,1,2,0,3,1,1,2,3,2]},"warm":{"mode":"warm","W":4,"H":4,"lv":"leicht","ar":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"pump":[0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0],"fix":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"t":[[[0,1]],[[0,2]],[[0,1,2]],[[2]],[[3]],[[0]],[[1,2,3]],[[1]],[[1]],[[0,1]],[[0,1,2,3]],[[2,3]],[[3]],[[3]],[[0,3]],[[2]]],"num":[0,0,0,1,1,2,0,4,0,0,0,0,12,8,0,0],"bc":[1,1,1,1,1,1,1,1,0,1,1,1,0,1,1,1],"src":[{"c":8,"q":12,"k":0},{"c":15,"q":12,"k":1}],"sol":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"start":[2,1,1,2,1,3,1,2,3,3,0,3,2,2,1,2]},"ventil":{"mode":"ventil","W":4,"H":4,"lv":"leicht","ar":[0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,1],"pump":[0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"fix":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"t":[[[1]],[[0,1]],[[2]],[[1]],[[0,3]],[[0,1,2,3]],[[0,1,2]],[[1,2,3]],[[0]],[[1,2,3]],[[3]],[[1,3]],[[0]],[[3,2]],[[0]],[[3,2]]],"num":[4,0,8,1,0,0,0,0,0,0,2,0,12,0,1,0],"bc":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"src":[{"c":8,"q":24,"k":0}],"sol":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"start":[1,1,1,2,1,0,3,2,2,2,2,1,3,2,3,2]},"doppel":{"mode":"doppel","W":4,"H":4,"lv":"leicht","ar":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"pump":[0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"fix":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"t":[[[1]],[[0,1]],[[1,2]],[[1]],[[0,3]],[[0,1,2,3]],[[0,3],[1,2]],[[2,3]],[[0]],[[1,2,3]],[[0,3]],[[2]],[[0]],[[0,2,3]],[[0,2]],[[2]]],"num":[8,0,0,16,0,0,0,0,4,0,0,0,2,0,0,2],"bc":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"src":[{"c":11,"q":24,"k":0}],"sol":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"start":[2,1,3,1,1,0,1,1,2,3,2,2,2,2,1,3]},"randlos":{"mode":"randlos","W":4,"H":4,"lv":"leicht","ar":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"pump":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0],"fix":[0,0,0,0,1,1,0,0,1,0,0,0,0,0,0,0],"t":[[[0,1,3]],[[2]],[[0,1]],[[2]],[[0,2,3]],[[2]],[[0,3]],[[0,1,2]],[[1]],[[0]],[[1,2]],[[3]],[[0,1,2,3]],[[2]],[[0,3]],[[0,2]]],"num":[0,3,0,0,0,6,0,0,1,2,0,12,0,1,0,0],"bc":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"src":[{"c":3,"q":24,"k":0}],"sol":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"start":[2,2,3,1,0,0,3,2,0,1,3,2,0,2,1,1]},"hex":{"mode":"hex","W":3,"H":4,"lv":"leicht","ar":[0,0,0,0,0,0,0,0,0,0,0,0],"pump":[0,0,0,0,0,0,0,0,0,1,0,0],"fix":[0,0,0,0,0,0,0,0,0,0,0,0],"t":[[[1]],[[0,1]],[[3]],[[0,1,4]],[[0,3,4]],[[3]],[[0]],[[0,2,3,4]],[[3]],[[0,5]],[[0,3]],[[3]]],"num":[4,0,2,0,0,2,8,0,0,0,0,16],"bc":[0,0,0,0,0,0,0,0,0,0,0,0],"src":[{"c":8,"q":24,"k":0}],"sol":[0,0,0,0,0,0,0,0,0,0,0,0],"start":[1,5,2,2,4,4,1,2,4,5,1,3]}};
const exP=m=>EXP[m==="daily"?dType(dKey()):m];
// Small pictures of the list: a board made by hand, the same for every variant, with the one thing that is different. Sides R D L U of every tile, water enters a valve at the first one
const EXM={};
function exM(m){if(m==="daily")m="classic";if(EXM[m])return EXM[m];if(m==="randlos"||m==="hex")return EXM[m]=exP(m);
  const L="RDLU",A=[["R","LDR","L"],["D",m==="ventil"?"UD":"DU","D"],["UR","LUR","LU"]],B={warm:[["R","LD","D"],["D","U","UD"],["UR","L","U"]],doppel:[["D","D","D"],["UR","LU/RD","LU"],["R","LU",""]]}[m]||A,
    N={verdeckt:{2:"?",3:2,5:"?"},warm:{4:8,7:8,8:8},doppel:{1:4,6:2},classic:{2:4,3:4,5:4}}[m]||{2:4,3:2,5:2},S={warm:[[0,8],[3,8,1],[2,8]],doppel:[[0,4],[2,2]]}[m]||[[0,8]],z=()=>Array(9).fill(0),
    p={mode:m,W:3,H:3,t:B.flat().map(s=>s?s.split("/").map(a=>[...a].map(c=>L.indexOf(c))):[[]]),num:z(),ar:z(),pump:z(),fix:z(),bc:z(),sol:z(),start:z(),src:S.map(([c,q,k])=>({c,q,k:k||0}))};
  for(const c in N)p.num[c]=N[c];if(m==="classic")p.pump[4]=1;if(m==="zaehler"){p.me=z();p.me[4]=4}if(m==="ventil")p.ar[4]=1;if(m==="warm")p.bc=[0,0,0,1,0,0,1,1,0];return EXM[m]=p}
// ---- State ----
// One number per tile: its position in ops() of the core (0 to 15), LK = locked by the player (or by a hint)
const LK=16,rotOf=s=>s.map(v=>v&15),solSt=p=>p.sol.slice(),kOf=(p,g,c)=>WW.ops(g,p)[c].length;
const right=(p,g,s,c)=>(s[c]&15)===p.sol[c];
// ---- Drawing ----
// Look accepted by Jo (2027-01-01): hollow grey pipes, the water inside as thick as its amount, drops where it runs out, a basin fills up; its number is green when right (as in Schiffe), red when wrong
const padOf=p=>p.mode==="randlos"?.42:.05,padMini=p=>p.mode==="randlos"?.25:.1;
// Litres at a fork. Wrong ways also give broken amounts: one decimal is enough there
const ltr=v=>Number.isInteger(v)?v:String(Math.max(.1,Math.round(v*10)/10)).replace(".",/^(de|es|fr)/.test(document.documentElement.lang)?",":".");
let clipN=0;
// A drop, s: height in tiles
const dropP=(x,y,s,k)=>'<path class="wf k'+k+' dp" transform="translate('+x.toFixed(3)+" "+y.toFixed(3)+") scale("+s+')" d="M0-.5C.18-.2 .34 0 .34.17A.34.34 0 0 1-.34.17C-.34 0-.18-.2 0-.5Z"/>';
// Width of the water for an amount v, Q = the source
const wdth=(v,Q,mini)=>(mini?.08:.05)+(mini?.13:.15)*Math.log2(v+1)/Math.log2(Q+1);
// Size of the basins on the board (Jo, 2027-01-01: smaller, twice); their numbers stay nearly as large as before
const BA=.79;
// Shape of a basin with its upper edge at dy
const cupP=dy=>"M-.32 "+dy+"V.18q0 .11 .11 .11H.21q.11 0 .11-.11V"+dy;
// st: state per tile. opt: u = px per tile, mini (list), won, anim (start screen: the tiles turn into place and the water follows), off: no water, nothing is shown as right,
// err, hin: sets of tiles (wrong, just turned by a hint), hi: tiles with a light frame (help), trn: Map tile -> steps it has just been turned, look: water given (symbols of the help), bare: tiles without a pipe are left out, rev: hidden basins show their litres
function boardSVG(p,g,st,opt){opt=opt||{};const u=opt.u||40,mini=opt.mini,K=g.K,hex=g.hex,rot=rotOf(st),O=WW.ops(g,p),pd=mini?padMini(p):padOf(p),W=(g.W+2*pd)*u,H=(g.H+2*pd)*u,f=v=>+v.toFixed(3),X=c=>(g.P[c][0]+pd)*u,Y=c=>(g.P[c][1]+pd)*u,
    no={v:{},inn:{},col:{},leak:[],clash:[],num:{}},S=opt.look||(opt.off?no:WW.look(p,g,rot)),inS=(q,c)=>q&&q.has(c),quiet=opt.won||opt.anim||mini,Q=Math.max(1,...p.src.map(s=>s.q)),two=p.src.length>1&&p.src.some(s=>s.k),A=d=>[Math.cos(d*2*Math.PI/K),Math.sin(d*2*Math.PI/K)],E=d=>f(A(d)[0]*.503)+" "+f(A(d)[1]*.503);
  const hx=r=>"M"+[0,1,2,3,4,5].map(k=>{const t=Math.PI/3*k+Math.PI/6;return f(r*Math.cos(t))+" "+f(r*Math.sin(t))}).join("L")+"Z",
    tile=(cls,i)=>hex?'<path class="'+cls+'" d="'+hx(1/Math.sqrt(3)-i*1.15)+'"/>':'<rect class="'+cls+'" x="'+f(i-.5)+'" y="'+f(i-.5)+'" width="'+f(1-2*i)+'" height="'+f(1-2*i)+'" rx=".13"/>',
    at=(c,h,k)=>'<g'+(k||"")+' transform="translate('+f(X(c))+" "+f(Y(c))+") scale("+f(u)+')">'+h+"</g>";
  const wt=new Map();if(opt.anim)WW.order(p,g).o.forEach((c,i)=>wt.set(c,.35+i*.17));
  const tw=mini?.2:.27,ti=tw-(mini?.05:.045);let base="",top="";
  for(let c=0;c<g.n;c++){const o=O[c][rot[c]],fx=p.fix&&p.fix[c],lk=!quiet&&st[c]&LK,sr=p.src.find(s=>s.c===c),pu=p.pump[c];if(opt.bare&&!o.flat().length)continue;
    let h=tile("t"+(lk?" lkd":""),.03),w="",z="",b="";
    if(fx&&!mini)for(let k=0;k<K;k++){const t=hex?Math.PI/3*k+Math.PI/6:Math.PI/2*k+Math.PI/4,r=hex?.43:.52;h+='<circle class="sc" cx="'+f(Math.cos(t)*r)+'" cy="'+f(Math.sin(t)*r)+'" r=".032"/>'}
    o.forEach((s,i)=>{if(!s.length)return;const k=c+"/"+i,v=S.v[k],wet=v!=null,co="k"+(S.col[k]||0),str=s.length===2,d=str?"M"+E(s[0])+(o.length>1?"A.5 .5 0 0 "+((s[1]-s[0]+4)%4===1?0:1)+" "+E(s[1]):"Q0 0 "+E(s[1])):s.map(a=>"M0 0L"+E(a)).join("");
      w+='<path class="po" d="'+d+'" stroke-width="'+tw+'"/>'+(str?"":'<circle class="pf" r="'+f(tw/2)+'"/>')+'<path class="pi" d="'+d+'" stroke-width="'+f(ti)+'"/>'+(str?"":'<circle class="ph" r="'+f(ti/2)+'"/>');
      if(wet){const inn=S.inn[k],n=Math.max(1,s.filter(a=>a!==inn).length),e=(pu?2:1)*v/n,wp=(d,v)=>'<path class="wa '+co+'" d="'+d+'" stroke-width="'+f(wdth(v,Q,mini))+'"/>';
        if(str)w+=wp(d,v)+(pu?wp("M0 0L"+E(s.find(a=>a!==inn)),2*v):"");else w+=s.map(a=>wp("M0 0L"+E(a),a===inn||sr?v:e)).join("")+'<circle class="wf '+co+'" r="'+f(wdth(v,Q,mini)/2)+'"/>'}
      // Valve: an arrow in the direction of the water
      if(p.ar[c]){const[ax,ay]=A(s[0]),[bx,by]=A(s[1]),q=Math.abs(s[0]-s[1])*2===K?0:.125,mx=(ax+bx)*q,my=(ay+by)*q,t=Math.atan2(by-ay,bx-ax),r=mini?.24:.19,P=(e,l)=>f(mx+Math.cos(t+e)*l)+" "+f(my+Math.sin(t+e)*l);z+='<path class="ar" d="M'+P(0,r*1.1)+"L"+P(2.3,r*1.1)+"L"+P(-2.3,r*1.1)+'Z"/>'}});
    // Sign in the fork (Jo asked for it 2027-01-01): ÷2, in crossings ÷3; once water comes, the litres of each arm and a small, quiet arrow into every pipe where it runs off (Jo)
    const sgn=(r,t,cl,sq)=>(sq?'<rect class="tk me '+cl+'" x="'+-r*1.12+'" y="'+-r+'" width="'+r*2.24+'" height="'+r*2+'" rx=".06"/>':'<circle class="tk '+cl+'" r="'+r+'"/>')+'<text class="tt '+cl+'" y="'+f(r*.37)+'" font-size="'+f(r*(String(t).length>3?.78:String(t).length>2?.9:1.12))+'">'+t+"</text>";
    // The rule stays beside it, small, in a free corner (Jo, 2027-01-02). Honeycombs: between two sides with as few pipes as possible, away from the one that is there
    const rul=(s,n)=>{let x=.325,y=-.33;if(hex){const a=[5,0,1,2,3,4].map(d=>[d,s.includes(d),s.includes((d+1)%6)]).sort((a,b)=>a[1]+a[2]-b[1]-b[2])[0],t=(a[0]+.5+(a[1]===a[2]?0:a[1]?.2:-.2))*Math.PI/3;x=Math.cos(t)*.4;y=Math.sin(t)*.4}else if(fx){x=.3;y=-.25}return'<text class="rg" x="'+f(x)+'" y="'+f(y+.052)+'"'+(u<50?' style="font-size:'+(hex?.165:.18)+'px"':"")+'>÷'+n+"</text>"};
    o.forEach((s,i)=>{if(s.length<3)return;const k=c+"/"+i,v=S.v[k],n=s.length-1;if(v!=null&&!mini)b+=s.filter(a=>a!==S.inn[k]).map(a=>'<path class="ou k'+(S.col[k]||0)+'" transform="rotate('+f(a*360/K)+')" d="M.31-.05L.36 0L.31 .05"/>').join("");b+=v!=null&&!mini?sgn(.23,ltr(v/n),"wt k"+(S.col[k]||0))+rul(s,n):sgn(mini?.29:.2,"÷"+n,mini?"wt k"+(S.col[k]||0):"")});
    if(p.me&&p.me[c])b+=sgn(mini?.3:.24,p.me[c],S.num[c]||"",1);
    if(pu)b+='<circle class="pu" r="'+(mini?.33:.25)+'"/><text class="put" y="'+(mini?.12:.095)+'" font-size="'+(mini?.34:.26)+'">×2</text>';
    if(sr)b+='<circle class="so k'+sr.k+'" r="'+(mini?.38:.34)+'"/>'+(mini?'<path class="ik" transform="scale(.42)" d="M0-.5C.18-.2 .34 0 .34.17A.34.34 0 0 1-.34.17C-.34 0-.18-.2 0-.5Z"/>':'<text class="ik" y="'+(sr.q>99?.1:.122)+'" font-size="'+(sr.q>99?.27:.34)+'">'+sr.q+"</text>");
    if(p.num[c]){const k=c+"/0",v=S.v[k],wet=v!=null,hd=p.num[c]==="?",q=S.num[c]||"",ok=q==="ok"&&(!hd||opt.rev),bad=!!q&&q!=="ok",lv=!wet?0:bad&&q==="low"?.36:q==="high"?1:.8,y=f(.29-.58*lv),co=S.col[k]||0,tx=hd&&opt.rev&&wet?v:p.num[c];
      b+='<g class="ba'+(ok?" ok":bad?" bad":hd?" hd":"")+(two?" k"+p.bc[c]:"")+(mini?'"':'" transform="scale('+BA+')"')+'><path class="bb" d="'+cupP(-.29)+'Z"/>'+(lv?'<path class="bw k'+co+'" d="'+cupP(y)+"q-.16-.07-.32 0t-.32 0Z"+'"/><path class="wl k'+co+'" d="M-.32 '+y+'q.16-.07 .32 0t.32 0"/>':"")+'<path class="bc" d="'+cupP(-.29)+'" stroke-width="'+(mini?.07:.054)+'"/>'+(q==="high"&&!mini?dropP(o[0][0]?.43:-.43,-.2,.17,co):"")+
        '<text y="'+(mini?.19:tx>99?.14:String(tx).length>1?.165:.18)+'" font-size="'+(mini?.42:tx>99?.33:String(tx).length>1?.385:.425)+'">'+tx+"</text></g>"}
    const tr=opt.trn&&opt.trn.get(c),dl=(p.sol[c]-p.start[c]+O[c].length)%O[c].length,ang=k=>"--a:"+f(-k*360/K)+"deg",
      an=opt.anim?' class="dr" style="--w0:'+wt.get(c).toFixed(2)+"s;"+ang(dl)+'"':tr?' class="tn" style="'+ang(tr)+'"':"";
    h+=(an?"<g"+an+">"+w+z+"</g>":w+z)+(b?opt.anim?'<g class="dw" style="--w0:'+wt.get(c).toFixed(2)+'s">'+b+"</g>":b:"");
    base+=at(c,h,' class="tl" data-c="'+c+'"');
    if(lk&&!fx)top+=at(c,'<g transform="translate('+(hex?"0 -.42":"-.385 -.39")+') scale(.9)"><rect class="lok" x="-.07" y="-.02" width=".14" height=".11" rx=".025"/><path class="loh" d="M-.042-.02V-.05A.042 .042 0 0 1 .042-.05V-.02"/></g>');
    if(inS(opt.hi,c))top+=at(c,tile("nt hh",.03));
    if(!quiet&&(inS(opt.err,c)||inS(opt.hin,c)))top+=at(c,tile(inS(opt.err,c)?"nt er":"nt hi",.03))}
  // Where it drips, and where two streams meet. At the edge of the board the drops stay inside
  if(!mini){// One drop per open end, beyond the arrows of the forks (Jo)
    for(const[c,d]of S.leak){const[a,b]=A(d),k=S.col[c+"/"+Math.max(0,O[c][rot[c]].findIndex(s=>s.includes(d)))]||0,[px,py]=g.P[c],in2=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));top+=at(c,dropP(in2(a*.57,.07-pd-px,g.W+pd-px-.07),in2(b*.57,.09-pd-py,g.H+pd-py-.09),.18,k),' class="lk"')}
    for(const[c,d]of S.clash){const[a,b]=A(d);top+=at(c,'<g transform="translate('+f(a*.5)+" "+f(b*.5)+')"><circle class="cx" r=".12"/><path class="cy" d="M-.045-.045l.09.09m0-.09l-.09.09"/></g>')}}
  let s=base+top;
  if(g.wrap){const id="wkw"+(++clipN),w=f(g.W*u),h=f(g.H*u),o=f(pd*u);
    s='<clipPath id="'+id+'i"><rect x="'+o+'" y="'+o+'" width="'+w+'" height="'+h+'"/></clipPath><clipPath id="'+id+'o"><path clip-rule="evenodd" d="M0 0H'+f(W)+"V"+f(H)+"H0ZM"+o+" "+o+"h"+w+"v"+h+"h-"+w+'z"/></clipPath><g clip-path="url(#'+id+'i)"><g id="'+id+'" class="kt">'+s+'</g></g><g class="gho" clip-path="url(#'+id+'o)">'+[[w,0],[-w,0],[0,h],[0,-h]].map(([a,b])=>'<use href="#'+id+'" x="'+a+'" y="'+b+'"/>').join("")+'</g><rect class="bdr" x="'+o+'" y="'+o+'" width="'+w+'" height="'+h+'" stroke-dasharray="'+f(u*.12)+" "+f(u*.1)+'" stroke-width="'+f(u*.025)+'"/>'}
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W.toFixed(1)+" "+H.toFixed(1)+'" class="kt'+(opt.won?" won":mini?" mini":"")+'" style="overflow:hidden">'+(mini?'<rect width="'+f(W)+'" height="'+f(H)+'" rx="'+f(u*.2)+'" class="mbg"/>':"")+s+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","zaehler","hex","warm","ventil","halb","randlos","verdeckt","doppel"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"wk-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k);let p=null;for(let j=0;j<20&&!p;j++)p=WW.generate(m,szOf(m,"mittel"),"mittel",((h>>>0)%1e6)+j);if(p)p.day=k;return p}
