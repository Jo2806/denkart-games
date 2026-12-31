// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Ein Ring verbindet alle Rechner der Reihe nach"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  takt:{n:$t("Im Takt"),d:$t("Ohne Zahlen: Die Rechner haben alle den gleichen Abstand"),r:$t("Die Rechner haben keine Zahlen. Dafür liegen im Ring zwischen zwei Rechnern immer gleich viele Felder. Wie viele es sind, steht über dem Spielfeld. Läuft der Ring zweimal über eine Kachel, zählt sie auch zweimal.")},
  zwei:{n:$t("Zwei Ringe"),d:$t("Zwei getrennte Ringe, jeder mit eigenen Zahlen"),r:$t("Am Ende gibt es zwei Ringe statt einem. Die Farbe eines Rechners zeigt, zu welchem Ring er gehört. Jeder Ring trifft seine eigenen Rechner in der Reihenfolge 1, 2, 3 …")},
  einbahn:{n:$t("Einbahn"),d:$t("Die Daten laufen nur in Pfeilrichtung um den Ring"),r:$t("Auf manchen Leitungen zeigt ein Pfeil, wohin die Daten laufen. Alle Pfeile müssen in dieselbe Richtung um den Ring zeigen, und in dieser Richtung kommen auch die Zahlen: 1, 2, 3 …")},
  schlaufen:{n:$t("Schlaufen"),d:$t("Fast nur Kacheln mit zwei Leitungen"),r:$t("Fast überall liegen Doppelkacheln, und der Ring läuft in vielen Schlaufen über das Spielfeld. Am Rand ist wenig zu holen, es kommt auf die Reihenfolge an.")},
  randlos:{n:$t("Randlos"),d:$t("Der Ring läuft auch über den Rand hinaus"),r:$t("Das Spielfeld hat keinen Rand: Was rechts hinausläuft, kommt links wieder herein, und oben und unten genauso. Außen siehst du blass, was auf der anderen Seite liegt.")},
  hex:{n:$t("Waben"),d:$t("Sechseckige Kacheln mit bis zu drei Leitungen"),r:$t("Die Kacheln sind Sechsecke. Leitungen können eng oder weit abbiegen oder geradeaus laufen, und auf einer Kachel liegen bis zu drei davon.")},
  verdeckt:{n:$t("Verdeckt"),d:$t("Bei manchen Kacheln fehlt das Bild: gerade oder Kurve?"),r:$t("Kacheln mit einem Fragezeichen verraten nicht, ob sie gerade oder eine Kurve sind. Jeder Tipp zeigt die nächste Möglichkeit: erst die vier Kurven, dann die beiden Geraden.")},
  paar:{n:$t("Gekoppelt"),d:$t("Kacheln mit gleichem Buchstaben drehen sich zusammen"),r:$t("Zwei Doppelkacheln mit demselben Buchstaben hängen zusammen: Drehst du die eine, dreht sich die andere mit. Am Ende müssen beide stimmen.")}};
// Order in the list and in the high scores: similar types together. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Rechner"),["takt","zwei"]],[$t("Andere Leitungen"),["einbahn","schlaufen"]],[$t("Anderes Spielfeld"),["randlos","hex"]],[$t("Mit Tricks"),["verdeckt","paar"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in tiles (width x height); the numbers stand in kanjo-core.js
const SZ={klein:{n:$t("Klein")},mittel:{n:$t("Mittel##Größe")},gross:{n:$t("Groß")},mega:{n:$t("Mega")}},SZK=["klein","mittel","gross","mega"];
const szOf=(m,z)=>(m==="hex"?DR.SZH:DR.SZ)[z],dimTx=p=>p.W+"×"+p.H;
// The rule of this puzzle above the board, where the board alone does not show it
const ruleOf=p=>p.mode==="takt"?$n(p.gap,"Zwischen zwei Rechnern immer <b>{n}</b> Feld","Zwischen zwei Rechnern immer <b>{n}</b> Felder"):p.mode==="zwei"?$t("Jeder Ring zählt für sich: 1, 2, 3 …"):p.mode==="einbahn"?$t("Reihenfolge 1, 2, 3 … in Pfeilrichtung"):"";
// Examples for the list, the start screen and the help: small fixed puzzles
const EXS={classic:["leicht",1],takt:["leicht",1],zwei:["leicht",1],einbahn:["leicht",3],schlaufen:["leicht",2],randlos:["leicht",3],hex:["leicht",2],verdeckt:["leicht",3],paar:["leicht",5]},EXP={};
function exP(m){if(m==="daily")m=dType(dKey());if(!EXP[m])for(let j=0;j<60&&!EXP[m];j++)EXP[m]=DR.generate(m,m==="hex"?[3,4]:[4,4],EXS[m]?EXS[m][0]:"leicht",(EXS[m]?EXS[m][1]:1)+j);return EXP[m]}
// ---- State ----
// One number per tile: its position in ops() of the core (0 to 15), LK = locked by the player (or by a hint)
const LK=16,rotOf=s=>s.map(v=>v&15),solSt=p=>p.sol.slice(),kOf=(p,g,c)=>DR.ops(g,p)[c].length;
const right=(p,g,s,c)=>(s[c]&15)===p.sol[c];
const mate=(p,c)=>{for(const[a,b]of p.pair||[]){if(a===c)return b;if(b===c)return a}return -1};
// The tiles in the order of the ring (Zwei Ringe: one ring after the other). part: the first piece of it is solved, the rest as at the start
const order=(p,g)=>[...new Set(DR.look(p,g,p.sol).CH.flatMap(c=>c.w.map(x=>x[0])))];
function part(p,g,f){const o=order(p,g),on=new Set(o.slice(0,Math.round(o.length*f)));for(const[a,b]of p.pair||[])if(on.has(a)||on.has(b)){on.add(a);on.add(b)}return p.sol.map((s,c)=>on.has(c)?s:p.start[c])}
// ---- Drawing ----
// Look accepted by Jo (2026-12-31): loose cables grey, a cable between two right neighbours gold, every ring closed too early in a colour of its own (--r0 to --r3),
// computers green when both neighbours are right (as in Schiffe), red when one is wrong
const padOf=p=>p.mode==="randlos"?.42:.05,padMini=p=>p.mode==="randlos"?.25:.1;
let clipN=0;
// A strand as a piece of a circle round the corner of the tile. ends, middle of the piece, path, and pt(0 to 1) for the animation; in units of the tile
const ARC={};
function arc(K,a,b){const k=K+"/"+a+"/"+b;if(ARC[k])return ARC[k];const v=d=>[Math.cos(d*2*Math.PI/K),Math.sin(d*2*Math.PI/K)],A=v(a),B=v(b),dd=Math.min((a-b+K)%K,(b-a+K)%K),E=.503,f=x=>+x.toFixed(4);
  if(dd*2===K)return ARC[k]={A,B,m:[0,0],d:"M"+f(A[0]*E)+" "+f(A[1]*E)+"L"+f(B[0]*E)+" "+f(B[1]*E),pt:t=>[A[0]*(.5-t),A[1]*(.5-t)]};
  const h=dd*Math.PI/K,R=.5*Math.tan(h),l=Math.hypot(A[0]+B[0],A[1]+B[1]),u=[(A[0]+B[0])/l,(A[1]+B[1])/l],C=.5/Math.cos(h),a0=Math.atan2(A[1]*.5-u[1]*C,A[0]*.5-u[0]*C);let w=Math.atan2(B[1]*.5-u[1]*C,B[0]*.5-u[0]*C)-a0;w=Math.atan2(Math.sin(w),Math.cos(w));
  return ARC[k]={A,B,m:[u[0]*(C-R),u[1]*(C-R)],d:"M"+f(A[0]*E)+" "+f(A[1]*E)+"A"+f(R)+" "+f(R)+" 0 0 "+(w>0?1:0)+" "+f(B[0]*E)+" "+f(B[1]*E),pt:t=>[u[0]*C+R*Math.cos(a0+w*t),u[1]*C+R*Math.sin(a0+w*t)]}}
// st: state per tile. opt: u = px per tile, mini (list), won, anim (start screen: the tiles turn into place along the ring), off: no colours, nothing is shown as right,
// err, hin: sets of tiles (wrong, just turned by a hint), hi: tiles with a light frame (help), trn: Map tile -> steps it has just been turned, look: colours given (symbols of the help)
function boardSVG(p,g,st,opt){opt=opt||{};const u=opt.u||40,mini=opt.mini,K=g.K,hex=g.hex,rot=rotOf(st),O=DR.ops(g,p),pd=mini?padMini(p):padOf(p),W=(g.W+2*pd)*u,H=(g.H+2*pd)*u,f=v=>+v.toFixed(3),X=c=>(g.P[c][0]+pd)*u,Y=c=>(g.P[c][1]+pd)*u,
    S=opt.look||(opt.off?{col:{},num:{}}:DR.look(p,g,rot)),inS=(q,c)=>q&&q.has(c),quiet=opt.won||opt.anim||mini,sw=mini?.13:.095,pr=new Map((p.pair||[]).flatMap(([a,b],i)=>[[a,i],[b,i]]));
  const hx=r=>"M"+[0,1,2,3,4,5].map(k=>{const t=Math.PI/3*k+Math.PI/6;return f(r*Math.cos(t))+" "+f(r*Math.sin(t))}).join("L")+"Z",
    tile=(cls,i)=>hex?'<path class="'+cls+'" d="'+hx(1/Math.sqrt(3)-i*1.15)+'"/>':'<rect class="'+cls+'" x="'+f(i-.5)+'" y="'+f(i-.5)+'" width="'+f(1-2*i)+'" height="'+f(1-2*i)+'" rx=".13"/>',
    at=(c,h,k)=>'<g'+(k||"")+' transform="translate('+f(X(c))+" "+f(Y(c))+") scale("+f(u)+')">'+h+"</g>",
    // Numbers stay upright while their tile turns
    up=(x,y,h)=>'<g transform="translate('+f(x)+" "+f(y)+')"><g class="up">'+h+"</g></g>";
  const wt=new Map();if(opt.anim)order(p,g).forEach((c,i)=>wt.set(c,.35+i*.17));
  let base="",top="";
  for(let c=0;c<g.n;c++){const o=O[c][rot[c]],one=o.length===1,fx=p.fix&&p.fix[c],q=p.t[c]==="?",lk=!quiet&&st[c]&LK;
    let h=tile("t"+(fx||lk?" lkd":"")+(q?" q":""),.03),w="",z="";
    if(fx&&!mini)for(let k=0;k<K;k++){const t=hex?Math.PI/3*k+Math.PI/6:Math.PI/2*k+Math.PI/4,r=hex?.42:.51;h+='<circle class="sc" cx="'+f(Math.cos(t)*r)+'" cy="'+f(Math.sin(t)*r)+'" r=".03"/>'}
    o.forEach(([a,b],i)=>{const s=arc(K,a,b),t=S.col[c+"/"+i]||"",[mx,my]=s.m;
      // The upper cable gets a small gap where it crosses another one
      if(i&&(hex||O[c].length===1))w+='<path class="gp" d="'+s.d+'" stroke-dasharray="0 .3 .4 9" stroke-width="'+(sw+.1)+'"/>';
      w+='<path class="w '+t+'" d="'+s.d+'" stroke-width="'+sw+'"/>';
      if(p.ar&&p.ar[c]&&!p.num[c]){const y=Math.atan2(s.B[1]-s.A[1],s.B[0]-s.A[0]),r=.16,P=(e,l)=>f(mx+Math.cos(y+e)*l)+" "+f(my+Math.sin(y+e)*l);z+='<path class="ar '+t+'" d="M'+P(0,r*1.1)+"L"+P(2.35,r*1.15)+"L"+P(-2.35,r*1.15)+'Z"/>'}
      if(p.num[c]&&one){const n=S.num[c]||"",r=mini?.27:.235,co=p.col?" c"+p.col[c]:"";
        if(p.ar&&p.ar[c]){const[bx,by]=s.B,Q=(k,e)=>f(bx*k-by*e)+" "+f(by*k+bx*e);z+='<path class="ar '+t+'" d="M'+Q(.5,0)+"L"+Q(.32,.105)+"L"+Q(.32,-.105)+'Z"/>'}
        z+='<g class="cm '+n+co+'"><circle class="cb" cx="'+f(mx)+'" cy="'+f(my)+'" r="'+r+'"/><circle class="cc" cx="'+f(mx)+'" cy="'+f(my)+'" r="'+r+'"/>'+up(mx,my,p.gap?'<path class="mo2" d="M-.115-.08Q-.115-.105-.09-.105H.09Q.115-.105 .115-.08V.025Q.115 .05 .09 .05H-.09Q-.115 .05-.115 .025ZM0 .05V.1M-.06 .1H.06"/>':'<text y="'+(mini?.12:.103)+'" font-size="'+(mini?.34:p.num[c]>9?.25:.29)+'">'+p.num[c]+"</text>")+"</g>"}});
    const tr=opt.trn&&opt.trn.get(c),dl=(p.sol[c]-p.start[c]+O[c].length)%O[c].length,ang=k=>";--b:"+f(k*360/K)+"deg;--a:"+f(-k*360/K)+"deg",
      an=opt.anim?' class="dr" style="--w:'+wt.get(c).toFixed(2)+"s"+ang(q?0:dl)+'"':tr?' class="tn" style="'+ang(tr).slice(1)+'"':"";
    h+=an?"<g"+an+">"+w+z+"</g>":w+z;
    if(q){const v=o[0].map(d=>[Math.cos(d*2*Math.PI/K),Math.sin(d*2*Math.PI/K)]),x=v[0][0]+v[1][0]>.1?-1:1,y=v[0][1]+v[1][1]>.1?-1:1;h+='<text class="qm" x="'+f(x*(mini?.3:.33))+'" y="'+f(y*(mini?.28:.32)+(mini?.12:.08))+'" font-size="'+(mini?.36:.23)+'">?</text>'}
    if(pr.has(c))h+='<circle class="cb" r=".135"/><text class="cpt" y="'+(mini?.105:.083)+'" font-size="'+(mini?.3:.23)+'">'+String.fromCharCode(65+pr.get(c))+"</text>";
    base+=at(c,h,' class="tl"');
    if(lk&&!fx)top+=at(c,'<g transform="translate('+(hex?"0 -.4":"-.34 -.35")+')"><rect class="lok" x="-.07" y="-.02" width=".14" height=".11" rx=".025"/><path class="loh" d="M-.042-.02V-.05A.042 .042 0 0 1 .042-.05V-.02"/></g>');
    if(inS(opt.hi,c))top+=at(c,tile("nt hh",.03));
    if(!quiet&&(inS(opt.err,c)||inS(opt.hin,c)))top+=at(c,tile(inS(opt.err,c)?"nt er":"nt hi",.03))}
  let s=base+top;
  if(g.wrap){const id="drw"+(++clipN),w=f(g.W*u),h=f(g.H*u),o=f(pd*u);
    s='<clipPath id="'+id+'i"><rect x="'+o+'" y="'+o+'" width="'+w+'" height="'+h+'"/></clipPath><clipPath id="'+id+'o"><path clip-rule="evenodd" d="M0 0H'+f(W)+"V"+f(H)+"H0ZM"+o+" "+o+"h"+w+"v"+h+"h-"+w+'z"/></clipPath><g clip-path="url(#'+id+'i)"><g id="'+id+'" class="kt">'+s+'</g></g><g class="gho" clip-path="url(#'+id+'o)">'+[[w,0],[-w,0],[0,h],[0,-h]].map(([a,b])=>'<use href="#'+id+'" x="'+a+'" y="'+b+'"/>').join("")+'</g><rect class="bdr" x="'+o+'" y="'+o+'" width="'+w+'" height="'+h+'" stroke-dasharray="'+f(u*.12)+" "+f(u*.1)+'" stroke-width="'+f(u*.025)+'"/>'}
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W.toFixed(1)+" "+H.toFixed(1)+'" class="kt'+(opt.won?" won":mini?" mini":"")+'" style="overflow:hidden">'+(mini?'<rect width="'+f(W)+'" height="'+f(H)+'" rx="'+f(u*.2)+'" class="mbg"/>':"")+s+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","takt","hex","einbahn","randlos","zwei","schlaufen","verdeckt","paar"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"dr-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k);let p=null;for(let j=0;j<20&&!p;j++)p=DR.generate(m,szOf(m,"mittel"),"mittel",((h>>>0)%1e6)+j);if(p)p.day=k;return p}
