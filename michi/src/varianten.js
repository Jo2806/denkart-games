// Michi: list of game types, sizes and the drawing of the board
// d: line on the start screen, r: rule at the top of the help
const MD={classic:{n:$t("Klassisch"),d:$t("Aufeinanderfolgende Zahlen liegen nebeneinander")},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag gibt es ein neues Rätsel, für alle dasselbe. Die Spielvariante wechselt täglich. Gewertet wird die erste Lösung.")},
  schraeg:{n:$t("Schräg"),d:$t("Der Weg darf auch diagonal laufen"),r:$t("Die nächste Zahl liegt daneben, darüber, darunter oder schräg davon. Jedes Feld hat also bis zu acht Nachbarn.")},
  waben:{n:$t("Waben"),d:$t("Sechsecke mit sechs Nachbarn"),r:$t("Die Felder sind Sechsecke. Die nächste Zahl liegt in einem der sechs Felder ringsum.")},
  randlos:{n:$t("Randlos"),d:$t("Über den Rand geht es gegenüber weiter"),r:$t("Der Weg darf über den Rand laufen und kommt auf der gegenüberliegenden Seite wieder herein, in derselben Zeile oder Spalte.")},
  mauern:{n:$t("Mauern"),d:$t("Durch rote Mauern führt kein Weg"),r:$t("Zwischen manchen Feldern steht eine rote Mauer. Dort geht der Weg nie hindurch.")},
  luecken:{n:$t("Lücken"),d:$t("Das Spielfeld hat Löcher"),r:$t("Dem Spielfeld fehlen Felder. Der Weg muss um die Löcher herum.")},
  ring:{n:$t("Ring"),d:$t("Die letzte Zahl liegt wieder neben der 1"),r:$t("Der Weg ist geschlossen: Die größte Zahl liegt wieder neben der 1.")},
  zwei:{n:$t("Zwei Wege"),d:$t("Zwei Wege teilen sich das Feld"),r:$t("Zwei Wege füllen das Spielfeld gemeinsam, der eine in Weiß und Gold, der andere in Violett. Jeder zählt für sich ab 1, Anfang und Ende sind eingekreist.")},
  springer:{n:$t("Springer"),d:$t("Jeder Schritt ist ein Sprung wie im Schach"),r:$t("Die nächste Zahl liegt einen Springerzug entfernt: zwei Felder in eine Richtung und eines zur Seite.")},
  wegweiser:{n:$t("Wegweiser"),d:$t("Der Pfeil zeigt zur nächsten Zahl, egal wie weit"),r:$t("Jeder Pfeil zeigt in die Richtung der nächsten Zahl. Sie kann beliebig weit entfernt liegen.")}};
// Order in the list, the high scores and the help: from classic to exotic. [heading, types] (gemeinsam/spielarten.md)
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Nachbarn"),["schraeg","waben","randlos"]],[$t("Hindernisse"),["mauern","luecken"]],[$t("Anderer Weg"),["ring","zwei"]],[$t("Ganz anders"),["springer","wegweiser"]]],MDK=GRP.flatMap(g=>g[1]);
const SZ={klein:{n:$t("Klein")},mittel:{n:$t("Mittel##Größe")},gross:{n:$t("Groß")},mega:{n:$t("Mega")}},SZK=["klein","mittel","gross","mega"];
const SZT={waben:[[4,5],[6,7],[7,10],[9,13]],ring:[[6,5],[6,7],[8,11],[10,14]],springer:[[5,5],[6,6],[7,9],[8,12]],wegweiser:[[4,4],[5,5],[6,7],[7,9]]};
const szOf=(m,z)=>(SZT[m]||[[5,5],[7,7],[8,11],[10,14]])[SZK.indexOf(z)];
// ---- Helpers for a puzzle ----
// cut: first number of the second way; no(k): the number the player sees for k
const cutOf=p=>p.len.length>1?p.len[0]:1e9,noOf=(p,k)=>k>=cutOf(p)?k-cutOf(p)+1:k+1;
const isEnd=(p,R,k)=>k===0||k===cutOf(p)||R.nx[k]<0||p.loop&&k===R.n-1;
// Places of the cells and size of the drawing in units of one cell
function geo(p,mini){const g=p.g,hx=g.hex,pd=p.mode==="randlos"?mini?.28:.34:mini?.06:.04;
  return{pd,X:c=>g.P[c][0]+.5+(hx&&g.P[c][1]&1?.5:0)+pd,Y:c=>(hx?g.P[c][1]*.866+.577:g.P[c][1]+.5)+pd,W:g.W+(hx?.5:0)+2*pd,H:(hx?(g.H-1)*.866+1.155:g.H)+2*pd}}
// Draws the board. at[c]: number in cell c or -1; o: u = size of a cell, mini = preview, only = numbers shown in a preview,
// sel, selc = chosen cells, dots, nt = {cell: [numbers]}, ntc(c,k) = class of a note, bad = cells outlined red, cf = numbers in conflict,
// dl(k) = seconds after which a number appears (start screen), lv = variant level per cell, hn = numbers from hints, near = number around which Springer shows lines, line = false hides the line, k(c) = more classes of a cell
function boardSVG(p,at,o){const g=p.g,u=o.u,m=o.mini,R=p.R||(p.R=MI.rules(p,g)),n=g.n,hx=g.hex,G=geo(p,m),X=c=>G.X(c)*u,Y=c=>G.Y(c)*u,f=v=>v.toFixed(1),cut=cutOf(p),giv=p.gs||(p.gs=new Set(p.given)),pos=Array(n).fill(-1);
  at.forEach((k,c)=>{if(k>=0)pos[k]=c});
  const cell=(c,k,i,w)=>hx?'<path class="'+k+'" stroke-width="'+w+'" d="M'+[0,1,2,3,4,5].map(j=>{const a=(j+.5)*Math.PI/3,r=(.577-i)*u;return f(X(c)+Math.cos(a)*r)+" "+f(Y(c)+Math.sin(a)*r)}).join("L")+'Z"/>'
    :'<rect class="'+k+'" stroke-width="'+w+'" x="'+f(X(c)-u*(.5-i))+'" y="'+f(Y(c)-u*(.5-i))+'" width="'+f(u*(1-2*i))+'" height="'+f(u*(1-2*i))+'"/>';
  let s="",ln="",t="",top="";const cw=m?.8:1;
  for(let c=0;c<n;c++){const k=at[c],v=o.lv?o.lv[c]:0;s+=cell(c,"mc"+(c===o.selc?" s":k>=0&&giv.has(k)&&!m?" g":""),0,cw);if(v)s+=cell(c,"mh h"+v,0,0)}
  if(!hx&&p.mode!=="luecken")s+='<rect class="mb" '+(p.mode==="randlos"?'stroke-dasharray="'+f(u*.12)+" "+f(u*.1)+'" ':"")+'stroke-width="'+(m?1:1.6)+'" x="'+f(G.pd*u)+'" y="'+f(G.pd*u)+'" width="'+f(g.W*u)+'" height="'+f(g.H*u)+'"/>';
  // The way: a thin line between two numbers that follow each other; it stops short of the digits
  const far=p.mode==="springer"||p.mode==="wegweiser",gap=(k,dx,dy)=>{if(m&&o.only&&!o.only.has(k))return 0;const d=String(noOf(p,k)).length,e=isEnd(p,R,k)?.41:0,q=Math.abs(dx)/Math.hypot(dx,dy),w=m?.3:[.2,.34,.41][d-1],h=m?.34:.27;
    return Math.max(e,q>.01?Math.min(w/q,h/Math.sqrt(Math.max(1e-6,1-q*q))):h)*u};
  if(o.line!==false)for(let k=0;k<n;k++){const j=R.nx[k],a=pos[k],b=pos[j];if(j<0||a<0||b<0||!R.out[a].includes(b))continue;
    if(!m&&!o.won&&(p.arr||far&&(o.near===undefined||k<o.near-3||k>o.near+2)))continue;
    const x=X(a),y=Y(a),dx=X(b)-x,dy=Y(b)-y,v=k>=cut?" v":"",w='stroke-width="'+f(u*(m?.12:.07))+'"'+(o.won?' style="animation-delay:'+(k*Math.min(30,1800/n)|0)+'ms"':"");
    const dly=o.dl?Math.max(o.dl(k),o.dl(j)):0,seg=(x1,y1,dx,dy,g1,g2)=>{const L=Math.hypot(dx,dy);if(L-g1-g2>u*.05)ln+='<path class="mp'+v+(o.dl&&dly?' dl" style="animation-delay:'+dly.toFixed(2)+'s"':'"')+" "+w+' d="M'+f(x1+dx/L*g1)+" "+f(y1+dy/L*g1)+"L"+f(x1+dx-dx/L*g2)+" "+f(y1+dy-dy/L*g2)+'"/>'};
    if(p.mode==="randlos"&&Math.hypot(dx,dy)>u*1.5){const q=Math.abs(dx)>u*1.5?[-Math.sign(dx),0]:[0,-Math.sign(dy)],l=u*(m?.76:.8);seg(x,y,q[0]*l,q[1]*l,gap(k,q[0],q[1]),0);seg(X(b),Y(b),-q[0]*l,-q[1]*l,gap(j,q[0],q[1]),0)}
    else seg(x,y,dx,dy,gap(k,dx,dy),gap(j,dx,dy))}
  for(let c=0;c<n;c++){const k=at[c];if(k<0||m&&o.only&&!o.only.has(k))continue;const e=isEnd(p,R,k),v=k>=cut,tx=String(noOf(p,k)),fs=u*(m?.56:p.arr?[.4,.36,.28][tx.length-1]:[.5,.46,.36][tx.length-1]),lv=o.lv?o.lv[c]:0;
    if(e)t+='<circle class="mr'+(v?" v":"")+'" cx="'+f(X(c))+'" cy="'+f(Y(c))+'" r="'+f(u*(m?.4:p.arr?.27:.38))+'" stroke-width="'+f(u*(m?.06:.04))+'"/>';
    t+='<text class="mn'+(giv.has(k)||m?"":o.hn&&o.hn.has(k)?" hn":" o")+(v?" v":"")+(lv?" l"+lv:"")+(o.cf&&o.cf.has(k)?" cf":"")+(o.k?o.k(c,k):"")+(o.dl&&o.dl(k)?" dl":"")+'" x="'+f(X(c)-u*.01)+'" y="'+f(Y(c)+u*.02)+'" style="font-size:'+f(e&&tx.length>1?fs*.88:fs)+"px"+(o.dl&&o.dl(k)?";animation-delay:"+o.dl(k).toFixed(2)+"s":"")+'">'+tx+"</text>"}
  if(o.sel>=0)top+=cell(o.sel,"msr"+(o.lv&&o.lv[o.sel]?" l"+o.lv[o.sel]:""),.02,2.2);if(o.selc>=0)top+=cell(o.selc,"msr"+(o.lv&&o.lv[o.selc]?" l"+o.lv[o.selc]:""),.02,2.2);
  if(o.bad)for(const c of o.bad)top+=cell(c,"mer",.03,2.4);
  if(o.dots)for(const c of o.dots)if(at[c]<0&&!(o.nt&&o.nt[c]&&o.nt[c].length))top+='<circle class="md" cx="'+f(X(c))+'" cy="'+f(Y(c))+'" r="'+f(u*.085)+'"/>';else top+='<circle class="md" cx="'+f(X(c))+'" cy="'+f(Y(c))+'" r="'+f(u*.05)+'"/>';
  // Notes: two in a row, up to three rows; with an arrow in the cell they stay the same, the arrow lies at the edge
  if(o.nt)for(const c in o.nt){const l=o.nt[c],r=Math.ceil(l.length/2),w=hx?.2:.23,d=r>2?hx?.21:.25:.28;l.forEach((k,i)=>{const q=noOf(p,k),z=Math.min(d*.86,q>99?.225:.27)*u;
    t+='<text class="mt'+(k>=cut?" v":"")+(o.ntc?o.ntc(+c,k):"")+'" x="'+f(X(c)+(l.length===1?0:i%2?w:-w)*u)+'" y="'+f(Y(c)+((i>>1)-(r-1)/2)*d*u)+'" style="font-size:'+f(z)+'px">'+q+"</text>"})}
  if(p.arr)p.arr.forEach((d,c)=>{if(d===null)return;const[a,b]=MI.D8[d],k=at[c],l=Math.max(Math.abs(a),Math.abs(b)),q=m?0:.37;if(m&&(!o.only||o.only.has(k)))return;
    top+='<path class="ma'+(k>=0&&!m?" u":"")+'" transform="translate('+f(X(c)+a/l*q*u)+" "+f(Y(c)+b/l*q*u)+") rotate("+d*45+") scale("+f(u*(m?2.4:1))+')" d="M-.07-.09L.08 0L-.07 .09Z"/>'});
  for(const[a,b]of p.wall||[]){const x=(X(a)+X(b))/2,y=(Y(a)+Y(b))/2,v=Math.abs(X(a)-X(b))>1,l=u*.46,z=v?'x1="'+f(x)+'" x2="'+f(x)+'" y1="'+f(y-l)+'" y2="'+f(y+l)+'"':'y1="'+f(y)+'" y2="'+f(y)+'" x1="'+f(x-l)+'" x2="'+f(x+l)+'"';
    top+='<line class="mk" stroke-width="'+f(u*(m?.16:.12))+'" '+z+"/>";if(!m)top+='<line class="mkk" stroke-width="'+f(u*.12)+'" stroke-dasharray="'+f(u*.03)+" "+f(u*.2)+'" stroke-dashoffset="'+f(-u*.215)+'" '+z+"/>"}
  // The hatching of the variants
  const df=o.lv&&o.lv.some(x=>x)?"<defs>"+[1,2,3].map(i=>'<pattern id="mh'+i+'" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="8" style="fill:var(--v'+i+')" opacity=".2"/></pattern>').join("")+"</defs>":"";
  return'<svg class="mi'+(o.won?" won":"")+'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+f(G.W*u)+" "+f(G.H*u)+'" width="'+f(G.W*u)+'" height="'+f(G.H*u)+'" aria-hidden="true">'+df+s+ln+t+top+"</svg>"}
// Number per cell of the solution
const solAt=p=>{const a=Array(p.g.n).fill(-1);p.sv.forEach((c,k)=>a[c]=k);return a};
// ---- Small preview per game type ----
const PVS={classic:[[3,3],2],schraeg:[[3,3],5],waben:[[3,3],4],randlos:[[3,3],3],mauern:[[3,3],4],luecken:[[4,4],7],ring:[[4,4],2],zwei:[[4,4],3],springer:[[4,3],2],wegweiser:[[3,3],6]},PV={};
function exP(m){if(PV[m])return PV[m];const g=m==="daily"?"classic":m;for(let i=0;i<60;i++){const p=MI.generate(g,PVS[g][0],"mittel",PVS[g][1]+(m==="daily"?9:0)+i*50);
  // Randlos should show a step over the border
  if(p&&(g!=="randlos"||p.sv.some((c,j)=>j&&Math.abs(p.g.P[c][0]-p.g.P[p.sv[j-1]][0])+Math.abs(p.g.P[c][1]-p.g.P[p.sv[j-1]][1])>1)))return PV[m]=p}}
// Calendar sheet with today's date on the picture of the daily puzzle: the same block in every game, same size and corner.
// s: the finished picture, k: the part of its width that counts as the picture (Wordle has a wider margin)
const calTag=(s,k=1)=>{const[x,y,w,h]=/viewBox="([^"]+)"/.exec(s)[1].split(" ").map(Number),S=Math.max(w,h)*k,f=v=>v.toFixed(3);
  return s.replace(/<\/svg>$/,'<g transform="translate('+f(x+w/2+S*.09)+" "+f(y+h/2-S*.49)+") scale("+f(S*.4/22)+')"><rect width="22" height="22" rx="4" style="fill:#f4f1ea;stroke:#1b1c1e;stroke-width:1"/><path d="M.5 7V4A3.5 3.5 0 0 1 4 .5h14A3.5 3.5 0 0 1 21.5 4v3z" style="fill:#c9b17a;stroke:none"/><text x="11" y="18.5" style="font:700 11px Geist,sans-serif;text-anchor:middle;dominant-baseline:auto;letter-spacing:0;fill:#1b1c1e;stroke:none">'+new Date().getDate()+"</text></g></svg>")};
function mini(m){const p=exP(m),n=p.g.n,only=new Set([0,n-1]);if(p.len.length>1){only.add(p.len[0]-1);only.add(p.len[0])}else if(n<=9)only.add(4);const s=boardSVG(p,solAt(p),{u:20,mini:1,only});return m==="daily"?calTag(s):s}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","mauern","waben","ring","schraeg","luecken","randlos","zwei","springer","wegweiser"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00Z").getTime()/864e5-.5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"mi-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=MI.generate(m,szOf(m,"mittel"),"mittel",(h>>>0)%1e6);if(p)p.day=k;return p}
// ---- A puzzle as a short text object, for the saved game and the high scores: every number as two characters ----
const e2=a=>a.map(x=>x.toString(36).padStart(2,"0")).join(""),d2=s=>(s.match(/../g)||[]).map(x=>parseInt(x,36));
const packP=p=>{const o={m:p.mode,z:p.size,s:e2(p.sv),g:e2(p.given)};if(p.hole)o.h=e2(p.hole);if(p.wall)o.w=e2(p.wall.flat());if(p.len.length>1)o.l=p.len;if(p.day)o.d=p.day;return o};
function openP(o){const sv=d2(o.s),hole=o.h!==undefined?d2(o.h):null,g=MI.board(o.m,o.z,hole?new Set(hole):null),w=o.w!==undefined?d2(o.w):null;if(g.n!==sv.length||!MD[o.m])throw 0;
  const p={mode:o.m,size:o.z,hole,loop:o.m==="ring",len:o.l||[g.n],sv,given:d2(o.g),g};if(w)p.wall=w.flatMap((a,i)=>i%2?[]:[[a,w[i+1]]]);if(o.d)p.day=o.d;
  if(o.m==="wegweiser"){p.arr=Array(g.n).fill(null);sv.forEach((c,i)=>{if(i+1<g.n)p.arr[c]=MI.dir(g,c,sv[i+1])})}return p}
