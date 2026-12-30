// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Kacheln drehen, bis sich berührende Zahlen 10 ergeben"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  summe:{n:$t("Andere Summe"),d:$t("Jedes Rätsel hat seine eigene Summe, 8 bis 15"),r:$t("Statt 10 gilt in jedem Rätsel eine andere Summe zwischen 8 und 15. Sie steht über dem Spielfeld.")},
  mal:{n:$t("Malnehmen"),d:$t("Die Zahlen werden malgenommen statt addiert"),r:$t("Berührende Zahlen werden malgenommen statt addiert. Welches Ergebnis herauskommen muss, steht über dem Spielfeld: 24, 36, 48 oder 60.")},
  gleich:{n:$t("Gleiche Zahlen"),d:$t("Es berühren sich immer zwei gleiche Zahlen"),r:$t("Hier wird nicht gerechnet: Wo sich zwei Kacheln berühren, muss auf beiden Seiten dieselbe Zahl stehen.")},
  zwei:{n:$t("Zwei Summen"),d:$t("An blauen Stellen gilt 13, sonst 10"),r:$t("Zwischen manchen Kacheln sitzt ein blauer Ring. Dort müssen die beiden Zahlen zusammen 13 ergeben, überall sonst 10. Der Ring gehört zur Stelle und dreht sich nicht mit.")},
  randlos:{n:$t("Randlos"),d:$t("Auch über den Rand hinweg muss es passen"),r:$t("Das Spielfeld hat keinen Rand: Die Zahlen ganz rechts berühren die ganz links, und oben und unten genauso. Außen siehst du blass, was auf der anderen Seite liegt.")},
  hex:{n:$t("Sechsecke"),d:$t("Sechs Zahlen auf jeder Kachel"),r:$t("Die Kacheln sind Sechsecke mit sechs Zahlen. Jede hat sechs Stellungen und bis zu sechs Nachbarn.")},
  joker:{n:$t("Joker"),d:$t("Ein Stern passt zu jeder Zahl"),r:$t("Auf manchen Kacheln steht statt einer Zahl ein Stern. Er passt zu jeder Zahl, deshalb verrät er dir nichts.")},
  paar:{n:$t("Gekoppelt"),d:$t("Kacheln mit gleichem Buchstaben drehen sich zusammen"),r:$t("Zwei Kacheln mit demselben Buchstaben hängen zusammen: Drehst du die eine, dreht sich die andere mit. Am Ende müssen beide stimmen.")}};
// Order in the list and in the high scores: similar types together. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Rechnung"),["summe","mal"]],[$t("Andere Paare"),["gleich","zwei"]],[$t("Anderes Spielfeld"),["randlos","hex"]],[$t("Mit Tricks"),["joker","paar"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in tiles (width x height); the numbers stand in kaiten-core.js
const SZ={klein:{n:$t("Klein")},mittel:{n:$t("Mittel##Größe")},gross:{n:$t("Groß")},mega:{n:$t("Mega")}},SZK=["klein","mittel","gross","mega"];
const szOf=(m,z)=>(m==="hex"?KT.SZH:KT.SZ)[z],dimTx=p=>p.W+"×"+p.H;
// The rule of this puzzle above the board, where it changes from puzzle to puzzle
const ruleOf=p=>p.mode==="summe"?$t("Berührende Zahlen ergeben zusammen <b>{n}</b>",{n:p.t}):p.mode==="mal"?$t("Berührende Zahlen malgenommen ergeben <b>{n}</b>",{n:p.t}):p.mode==="zwei"?$t("Blaue Stellen <b class=\"bl\">13</b>, alle anderen <b>10</b>"):"";
// Examples: 2x2 for the list, 3x3 for the start screen and the help; small fixed puzzles
const EXS={mal:4},EXP={};
function exP(m,n){n=n||3;if(m==="daily")m=dType(dKey());const k=m+n;if(!EXP[k])for(let j=0;j<20&&!EXP[k];j++)EXP[k]=KT.generate(m,[n,n],"leicht",(EXS[m]||3)+j*100);return EXP[k]}
// ---- State ----
// One number per tile: turns since the start (0 to K-1), LK = locked by the player (or by a hint)
const LK=16,rotOf=s=>s.map(v=>v&15),solSt=p=>p.sv.slice();
// Does tile c show the picture of the solution? (a tile can look the same in two positions)
const right=(p,g,s,c)=>g.nb[c].every((_,d)=>KT.val(p,g,c,s[c]&15,d)===KT.val(p,g,c,p.sv[c],d));
const mate=(p,c)=>{for(const[a,b]of p.pair||[]){if(a===c)return b;if(b===c)return a}return -1};
// ---- Drawing ----
// Look chosen by Jo (2026-12-30, "6 mit den Rahmen von 14"): the tile always stays clearly visible. Two numbers that fit turn gold with a short thin line between them,
// and a tile that fits all round gets a soft gold frame. In Kontrast there is no gold: numbers that fit lie on a yellow disc
const padOf=p=>p.mode==="randlos"?.42:.05,padMini=p=>p.mode==="randlos"?.25:.12;
let clipN=0;
// st: state per tile. opt: u = px per tile, mini (list), won, anim (start screen: the tiles turn into place), off: nothing is shown as fitting,
// err, hin: sets of tiles (wrong, just turned by a hint), trn: Map tile -> steps it has just been turned, lone: draw only this tile
function boardSVG(p,g,st,opt){opt=opt||{};const u=opt.u||40,mini=opt.mini,K=g.K,hex=g.hex,rot=rotOf(st),pd=mini?padMini(p):padOf(p),W=(g.W+2*pd)*u,H=(g.H+2*pd)*u,f=v=>+v.toFixed(2),X=c=>(g.P[c][0]+pd)*u,Y=c=>(g.P[c][1]+pd)*u,
    A=[...Array(K)].map((_,d)=>[Math.cos(d*2*Math.PI/K),Math.sin(d*2*Math.PI/K)]),R=(hex?.345:.305)*u,fs=(hex?.225:.29)*u*(mini?1.14:1),fit=g.E.map((_,e)=>!opt.off&&KT.okAt(p,g,rot,e)),blue=e=>!!(p.alt&&p.alt[e]),inS=(q,c)=>q&&q.has(c),quiet=opt.won||opt.anim||mini;
  const hx=r=>"M"+[0,1,2,3,4,5].map(k=>{const t=Math.PI/3*k+Math.PI/6;return f(r*Math.cos(t))+" "+f(r*Math.sin(t))}).join("L")+"Z",
    tile=(cls,i)=>hex?'<path class="'+cls+'" d="'+hx(u*(1/Math.sqrt(3)-i*1.15))+'"/>':'<rect class="'+cls+'" x="'+f(-u*(.5-i))+'" y="'+f(-u*(.5-i))+'" width="'+f(u*(1-2*i))+'" height="'+f(u*(1-2*i))+'" rx="'+f(u*.13)+'"/>',
    star=(x,y,r,c)=>{let q="";for(let k=0;k<10;k++){const t=k*Math.PI/5-Math.PI/2,z=k&1?r*.45:r;q+=(k?"L":"M")+f(x+z*Math.cos(t))+" "+f(y+z*Math.sin(t))}return'<path class="st '+c+'" d="'+q+'Z"/>'},
    at=(c,h,k)=>'<g'+(k||"")+' transform="translate('+f(X(c))+" "+f(Y(c))+')">'+h+"</g>";
  // Start screen: the tiles turn one after another, from the upper left
  const wait=c=>.35+(g.P[c][0]+g.P[c][1]-1)*.24,pr=new Map((p.pair||[]).flatMap(([a,b],i)=>[[a,i],[b,i]]));
  let base="",link="",top="";
  for(let c=0;c<g.n;c++){const full=g.ce[c].every(e=>e<0||fit[e]);let h=tile("t"+(full?" ok":"")+(!quiet&&st[c]&LK?" lkd":""),.03);
    for(let d=0;d<K;d++){const v=KT.val(p,g,c,rot[c],d),e=g.ce[c][d],x=A[d][0]*R,y=A[d][1]*R,cl=e<0?"o":fit[e]?blue(e)?"f b":"f":"";
      if(e>=0&&fit[e])h+='<circle class="hl'+(blue(e)?" b":"")+'" cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(fs*.62)+'"/>';
      h+=v?'<text class="'+cl+'" x="'+f(x)+'" y="'+f(y+fs*.355)+'" font-size="'+f(fs*(v>9?.76:1))+'">'+v+"</text>":star(x,y,fs*.5,cl)}
    if(pr.has(c))h+=(mini||full?"":tile("cp",.03))+'<text class="cpt" y="'+f(u*(mini?.105:.085))+'" font-size="'+f(u*(mini?.3:.24))+'">'+String.fromCharCode(65+pr.get(c))+"</text>";
    const tr=opt.trn&&opt.trn.get(c),a=p.sv[c]>K/2?p.sv[c]-K:p.sv[c],an=opt.anim?' class="dr" style="--a:'+(-a*360/K)+"deg;--w:"+wait(c).toFixed(2)+'s"':tr?' class="tn" style="--a:'+(-tr*360/K)+'deg"':"";
    base+=at(c,an?"<g"+an+">"+h+"</g>":h,' class="tl"');
    if(!quiet&&st[c]&LK){const q=pr.has(c);top+='<g transform="translate('+f(X(c)+(q?u*(hex?.22:.36):0))+" "+f(Y(c)-u*(q?.35:.025))+") scale("+f(u*(q?1:1.12))+')"><rect class="lok" x="-.07" y="-.02" width=".14" height=".11" rx=".025"/><path class="loh" d="M-.042-.02V-.05A.042 .042 0 0 1 .042-.05V-.02"/></g>'}
    if(!quiet&&(inS(opt.err,c)||inS(opt.hin,c)))top+=at(c,tile(inS(opt.err,c)?"nt er":"nt hi",.03))}
  // The contacts. Over the edge (Randlos) both halves are drawn. An open blue place carries a ring, one that fits a blue line
  g.E.forEach(([a,d,b,q],e)=>{const pt=[[X(a)+A[d][0]*u/2,Y(a)+A[d][1]*u/2,d]],z=[X(b)+A[q][0]*u/2,Y(b)+A[q][1]*u/2,q];if(Math.hypot(pt[0][0]-z[0],pt[0][1]-z[1])>u*.5)pt.push(z);
    for(const[x,y,d]of pt){if(blue(e)&&!fit[e])link+='<circle class="bo" cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(u*(mini?.085:.062))+'"/>';
      if(fit[e])link+='<path class="ln'+(blue(e)?" b":"")+(opt.anim?" la":"")+'"'+(opt.anim?' style="--w:'+Math.max(wait(a),wait(b)).toFixed(2)+'s"':"")+' d="M'+f(x+A[d][1]*u*.17)+" "+f(y-A[d][0]*u*.17)+"L"+f(x-A[d][1]*u*.17)+" "+f(y+A[d][0]*u*.17)+'"/>'}});
  let s=base+link+top;
  if(g.wrap){const id="ktw"+(++clipN),w=f(g.W*u),h=f(g.H*u),o=f(pd*u);
    s='<clipPath id="'+id+'i"><rect x="'+o+'" y="'+o+'" width="'+w+'" height="'+h+'"/></clipPath><clipPath id="'+id+'o"><path clip-rule="evenodd" d="M0 0H'+f(W)+"V"+f(H)+"H0ZM"+o+" "+o+"h"+w+"v"+h+"h-"+w+'z"/></clipPath><g clip-path="url(#'+id+'i)"><g id="'+id+'" class="kt">'+s+'</g></g><g class="gho" clip-path="url(#'+id+'o)">'+[[w,0],[-w,0],[0,h],[0,-h]].map(([a,b])=>'<use href="#'+id+'" x="'+a+'" y="'+b+'"/>').join("")+'</g><rect class="bdr" x="'+o+'" y="'+o+'" width="'+w+'" height="'+h+'" stroke-dasharray="'+f(u*.12)+" "+f(u*.1)+'" stroke-width="'+f(u*.025)+'"/>'}
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W.toFixed(1)+" "+H.toFixed(1)+'" class="kt'+(opt.won?" won":mini?" mini":"")+'" style="--u:'+f(u)+'px;overflow:hidden">'+(mini?'<rect width="'+f(W)+'" height="'+f(H)+'" rx="'+f(u*.2)+'" class="mbg"/>':"")+s+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","summe","hex","gleich","randlos","mal","paar","zwei","joker"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"kt-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k);let p=null;for(let j=0;j<20&&!p;j++)p=KT.generate(m,szOf(m,"mittel"),"mittel",((h>>>0)%1e6)+j);if(p)p.day=k;return p}
