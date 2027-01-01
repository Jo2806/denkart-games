// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Bring das goldene Auto zur Ausfahrt"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  zwei:{n:$t("Zwei Ausfahrten"),d:$t("Zwei goldene Autos, zwei Ausfahrten"),r:$t("Es gibt zwei goldene Autos und zwei Ausfahrten. Jedes fährt geradeaus zu seiner eigenen Ausfahrt. Welches zuerst hinausfährt, ist egal.")},
  roller:{n:$t("Roller"),d:$t("Roller fahren in alle vier Richtungen"),r:$t("Ein Roller braucht nur ein Feld und fährt in alle vier Richtungen. In einem Zug fährt er geradeaus, abbiegen kostet den nächsten Zug.")},
  pfeiler:{n:$t("Tiefgarage"),d:$t("Feste Pfeiler stehen im Weg"),r:$t("Auf manchen Feldern steht ein Pfeiler. Er bewegt sich nie, und kein Auto kommt an ihm vorbei.")},
  hex:{n:$t("Waben"),d:$t("Die Autos stehen in drei Richtungen"),r:$t("Der Parkplatz besteht aus Sechsecken. Die Autos stehen in drei Richtungen und fahren auch hier nur vor und zurück.")},
  einbahn:{n:$t("Nur vorwärts"),d:$t("Autos mit Pfeil fahren nur vorwärts"),r:$t("Autos mit weißem Pfeil fahren nur in Pfeilrichtung. Überlege gut, denn sie kommen nicht zurück. Mit „Zurück“ nimmst du einen Zug wieder zurück.")},
  tank:{n:$t("Wenig Benzin"),d:$t("Jede Zahl sagt, wie oft es noch fährt"),r:$t("Jedes Auto trägt eine Zahl. So oft kann es noch fahren, egal wie weit. Bei 0 bleibt es stehen.")},
  schranke:{n:$t("Schranke"),d:$t("Ein Auto auf dem Schalter öffnet sie"),r:$t("Vor der Ausfahrt ist eine Schranke, und im Boden liegt ein Schalter mit einem Ring. Steht ein Auto auf dem Schalter, geht die Schranke auf. Du bist fertig, wenn sie offen ist und das goldene Auto direkt vor ihr steht.")},
  paar:{n:$t("Im Konvoi"),d:$t("Gleiche Buchstaben fahren zusammen"),r:$t("Zwei Autos mit gleichem Buchstaben fahren immer gleich weit, beide vorwärts oder beide rückwärts. Ist eines blockiert, steht auch das andere.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Fahrzeuge"),["zwei","roller"]],[$t("Anderer Parkplatz"),["pfeiler","hex"]],[$t("Neue Fahrregeln"),["einbahn","tank"]],[$t("Mit Tricks"),["schranke","paar"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein")},mittel:{n:$t("Mittel##Größe")},gross:{n:$t("Groß")},mega:{n:$t("Mega")}},SZK=["klein","mittel","gross","mega"];
// Waben: number of cells instead of width and height
const hexN=r=>3*r*(r-1)+1,szOf=(m,z)=>m==="hex"?[hexN(AP.HSZ[z])]:AP.SZ[z],dimTx=p=>p.hex?$n(hexN(p.W),"{n} Feld","{n} Felder"):p.W+"×"+p.H;
// Small fixed puzzles of 4x4 (Waben: 19 cells) for the start screen, the list and the help, in the form of AP.pack()
const EXS={"classic":"4.0012g0802n0712n0a32n0c03n...302101401002","zwei":"3.0902g0102g0833n0712n0f23n...102300002","roller":"4.0e32g0601r0122n0b33n0d22n0932n...102300103002","pfeiler":"4.0502g0b32n0103n0c32n0d03n.000a..301400100002","hex":"3.0522g0i53n0132n0e53n0c12n0d12n...400500003","einbahn":"3.0932g0612n0c33n0313o0002n...301402002","tank":"3.0612g10e02n10413n10b33n10222n0...200100002","schranke":"4.0622g0c03n0832n0903n0202n..00.101200002400","paar":"4.0112g0832a0f32a0d22n0e33n...101301200002"},EXP={};
function exP(m){if(m==="daily")m=dType(dKey());return EXP[m]||(EXP[m]=AP.unpack(EXS[m],m,"mini","leicht",0))}
// Everything that is worked out once per puzzle: grid, tracks, middle and edge of the board, exits [cell, direction]
const VC=new WeakMap(),VH2=Math.sqrt(3)/2;
function view(p){let w=VC.get(p);if(w)return w;const g=AP.geoOf(p),T=AP.tracks(g,p),xy=g.xy.map(([x,y])=>p.hex?[x+y/2,y*VH2]:[x,y]),xs=xy.map(q=>q[0]),ys=xy.map(q=>q[1]),yy=p.hex?.58:.5;
  w={g,T,xy,x0:Math.min(...xs)-.5,x1:Math.max(...xs)+.5,y0:Math.min(...ys)-yy,y1:Math.max(...ys)+yy,ex:p.v.map(v=>v.gold?[AP.line(g,v.c,v.d).slice(-1)[0],v.d]:null),dir:d=>[Math.cos(d*2*Math.PI/g.K),Math.sin(d*2*Math.PI/g.K)]};VC.set(p,w);return w}
// Middle of every vehicle in cells. One that has left the board stands outside its exit
function posOf(p,st){const w=view(p);return AP.spots(p,w.T,st).map((C,i)=>{const a=w.dir(p.v[i].d);if(!C.length){const q=w.xy[w.ex[i][0]];return[q[0]+a[0]*.75,q[1]+a[1]*.75]}const u=w.xy[C[0]],v=w.xy[C[C.length-1]];return[(u[0]+v[0])/2,(u[1]+v[1])/2]})}
// State after k moves of the known solution
const stAt=(p,k)=>{const s=AP.start(p);p.sol.slice(0,k).forEach(([i,q])=>s[i]=q);return s};
const fuelAt=(p,k)=>p.v.map((v,i)=>v.fuel-p.sol.slice(0,k).filter(([t])=>view(p).T[t].v.includes(i)).length);
// ---- Drawing ----
// Jo's choice (2027-01-01, look B of 5): small cars seen from above, in quiet colours, the golden one with stripes
const hc=()=>document.documentElement.classList.contains("hc"),lt=()=>document.documentElement.classList.contains("lt"),f3=x=>+x.toFixed(3);
const P_=(d,a)=>'<path d="'+d+'" '+a+"/>",RR=(x,y,w,h,r,a)=>'<rect x="'+f3(x)+'" y="'+f3(y)+'" width="'+f3(w)+'" height="'+f3(h)+'" rx="'+f3(r)+'" '+a+"/>",EL=(x,y,a,b,s)=>'<ellipse cx="'+f3(x)+'" cy="'+f3(y)+'" rx="'+f3(a)+'" ry="'+f3(b)+'" '+s+"/>";
const mixC=(a,n,b)=>"color-mix(in srgb,"+a+" "+n+"%,"+b+")";
// outline of a car of half length h and half width w, front on the right
const hull=(h,w)=>`M${f3(-h+.07)} ${f3(-w+.02)}C${f3(-h+.3)} ${f3(-w-.015)} ${f3(h-.55)} ${f3(-w-.015)} ${f3(h-.28)} ${f3(-w+.015)}Q${f3(h-.02)} ${f3(-w+.05)} ${f3(h)} -.12V.12Q${f3(h-.02)} ${f3(w-.05)} ${f3(h-.28)} ${f3(w-.015)}C${f3(h-.55)} ${f3(w+.015)} ${f3(-h+.3)} ${f3(w+.015)} ${f3(-h+.07)} ${f3(w-.02)}Q${f3(-h)} ${f3(w-.05)} ${f3(-h)} ${f3(w-.14)}V${f3(-w+.14)}Q${f3(-h)} ${f3(-w+.05)} ${f3(-h+.07)} ${f3(-w+.02)}Z`;
// One car, front to the right, its middle at 0,0. v.k: kind (limousine, cabriolet, pick-up; longer ones are lorries and buses)
function car(v,c,o){const h=v.L/2-.09,w=.355,g=v.gold,m=o.mini,C=g?"var(--gk)":c,id=o.id;let s="";
 const dark=hc()?"#000":mixC(C,38,"#0b0c0e"),B=C;
 const sw=m?.05:.018,st='stroke="'+(g&&!hc()?"var(--gk2)":dark)+'" stroke-width="'+(hc()?.03:sw)+'"',gl='fill="var(--gla)"',ln='fill="none" stroke="'+dark+'" stroke-width=".016" stroke-linecap="round" opacity=".7"';
 const big=v.L>2,shine='fill="url(#'+id+')"';
 // shadow and wheels
 if(!m)s+=P_(hull(h+.02,w+.035),'fill="var(--shd)" opacity="'+(lt()?.22:.42)+'" transform="translate('+f3(o.sx*.045)+" "+f3(o.sy*.045)+')"');
 if(!m)for(const x of big?[-h+.42,-h+.74,h-.4]:[-h+.36,h-.42])for(const y of[-1,1])s+=RR(x-.13,y*w-.045,.26,.09,.035,'fill="var(--tyr)"');
 if(!m&&!v.roll)for(const y of[-1,1])s+=RR(h-(big?.5:.78),y*(w+.035)-.028,.09,.056,.02,'fill="'+B+'" '+st);
 const lamps=()=>{if(m)return"";let q="";for(const y of[-1,1]){q+=EL(h-.075,y*.225,.045,.075,'fill="#fff1c4"');q+=RR(-h+.015,y*.225-.07,.045,.14,.02,'fill="#d4544a"')}return q};
 if(big){if(v.k%2){ // bus
   s+=P_(hull(h,w+.01),'fill="'+B+'" '+st)+P_(hull(h,w+.01),shine);
   s+=P_(`M${f3(h-.19)} -.26Q${f3(h-.07)} -.2 ${f3(h-.07)} 0Q${f3(h-.07)} .2 ${f3(h-.19)} .26Q${f3(h-.15)} 0 ${f3(h-.19)} -.26Z`,gl);
   const n=Math.round((2*h-.5)/.34),d=(2*h-.5)/n;for(let i=0;i<n;i++)for(const y of[-1,1])s+=RR(-h+.14+i*d,y*.3-.027,d-.07,.054,.02,gl);
   s+=RR(-h+.34,-.15,.42,.3,.05,ln)+RR(h-.95,-.13,.3,.26,.05,ln);if(!m)for(let i=1;i<4;i++)s+=P_(`M${f3(-h+.34+i*.105)} -.09V.09`,ln);if(v.L>3)s+=RR(-.2,-.12,.4,.24,.05,ln);s+=lamps()}
  else{ // lorry: cab and box
   s+=RR(h-.66,-.13,.2,.26,.03,'fill="#0c0d0e" '+st);
   s+=P_(`M${f3(h-.54)} -.33H${f3(h-.14)}Q${f3(h)} -.31 ${f3(h)} -.17V.17Q${f3(h)} .31 ${f3(h-.14)} .33H${f3(h-.54)}Q${f3(h-.58)} .33 ${f3(h-.58)} .28V-.28Q${f3(h-.58)} -.33 ${f3(h-.54)} -.33Z`,'fill="'+B+'" '+st);
   s+=P_(`M${f3(h-.24)} -.27Q${f3(h-.1)} -.2 ${f3(h-.1)} 0Q${f3(h-.1)} .2 ${f3(h-.24)} .27Q${f3(h-.2)} 0 ${f3(h-.24)} -.27Z`,gl);if(!m)s+=P_(`M${f3(h-.34)} -.2V.2`,ln);
   const bx=-h,bw=2*h-.66,BX=hc()?mixC(C,60,"#fff"):mixC(C,72,lt()?"#fff":"#d9d7d1");s+=RR(bx,-w-.015,bw,2*w+.03,.05,'fill="'+BX+'" '+st);s+=RR(bx,-w-.015,bw,2*w+.03,.05,shine);
   s+=RR(bx+.06,-w+.045,bw-.12,2*w-.09,.03,ln);const n=Math.round(bw/.24);if(!m)for(let i=1;i<n;i++)s+=P_(`M${f3(bx+.02+i*(bw-.04)/n)} ${f3(-w+.06)}V${f3(w-.06)}`,ln);s+=lamps()}
 }else{s+=P_(hull(h,w),'fill="'+B+'" '+st)+P_(hull(h,w),shine);const k=g?0:v.k%3;
  if(!m){s+=P_(`M${f3(h-.5)} -.235L${f3(h-.14)} -.17M${f3(h-.5)} .235L${f3(h-.14)} .17`,ln)}
  const glass=(a,b)=>`M${a} -.18Q${a+.02} -.285 ${a+.17} -.29L${b-.2} -.29Q${b-.03} -.27 ${b} -.17Q${b+.035} 0 ${b} .17Q${b-.03} .27 ${b-.2} .29L${a+.17} .29Q${a+.02} .285 ${a} .18Q${a-.02} 0 ${a} -.18Z`;
  if(k===1){ // cabriolet
   s+=P_(glass(-.5,.34),'fill="'+mixC("#3b2a22",lt()?60:90,"#000")+'" '+st)+P_("M.17 -.265Q.3 -.22 .325 -.14Q.345 0 .325 .14Q.3 .22 .17 .265Q.235 0 .17 -.265Z",gl);
   for(const y of[-1,1]){s+=RR(-.2,y*.13-.095,.22,.19,.06,'fill="#a98c6c"');s+=RR(-.235,y*.13-.095,.075,.19,.035,'fill="#c7ab88"')}if(!m)s+=RR(-.47,-.22,.12,.44,.05,ln)}
  else if(k===2){ // pick-up
   s+=P_(glass(-.17,.36),gl)+RR(-.03,-.235,.2,.47,.05,'fill="'+B+'" '+st);s+=RR(-h+.08,-.27,.62,.54,.04,'fill="'+mixC(C,30,"#0b0c0e")+'" '+st);if(!m)for(let i=0;i<4;i++)s+=P_(`M${f3(-h+.13)} ${f3(-.18+i*.12)}H${f3(-h+.65)}`,ln)}
  else{s+=P_(glass(-.6,.34),gl)+RR(-.42,-.24,.5,.48,.09,'fill="'+B+'" stroke="'+B+'" stroke-width=".01"');s+=RR(-.42,-.24,.5,.48,.09,shine);if(!m)s+=P_("M.07 -.2L.2 -.275M.07 .2L.2 .275M-.4 -.2L-.5 -.27M-.4 .2L-.5 .27",'stroke="'+B+'" stroke-width=".03"');
   if(g)for(const y of[-.075,.075])s+=P_(`M${f3(-h+.05)} ${y}H-.6M-.42 ${y}H.08M.37 ${y}H${f3(h-.03)}`,'stroke="'+(hc()?"#000":"#3a2e12")+'" stroke-width=".05" opacity=".85"')}
  s+=lamps()}
 return s}
function scooter(c,o){const C=c;let s="";if(!o.mini)s+=EL(.04*o.sx,.04*o.sy,.37,.17,'fill="var(--shd)" opacity=".4"');
 const st='stroke="'+mixC(C,45,"#0b0c0e")+'" stroke-width=".02"';
 s+=RR(-.42,-.045,.22,.09,.04,'fill="var(--tyr)"')+RR(.24,-.04,.2,.08,.04,'fill="var(--tyr)"');
 s+=P_("M-.34 0Q-.33 -.13 -.18 -.135L.02 -.11Q.1 -.1 .16 -.17Q.3 -.14 .33 0Q.3 .14 .16 .17Q.1 .1 .02 .11L-.18 .135Q-.33 .13 -.34 0Z",'fill="'+C+'" '+st);
 s+=RR(-.27,-.085,.27,.17,.07,'fill="#2a2320"');s+=P_("M.16 -.25Q.2 -.1 .2 0Q.2 .1 .16 .25",'fill="none" stroke="#c9cbd0" stroke-width=".035" stroke-linecap="round"')+EL(.3,0,.035,.05,'fill="#fff1c4"');
 return s}
const TONE=[0,2,1,4,3,5,6].map(i=>"var(--k"+i+")"),PADB=.56,PADM=.42;
const wOf=(p,pd=PADB)=>view(p).x1-view(p).x0+2*pd,hOf=(p,pd=PADB)=>view(p).y1-view(p).y0+2*pd;
let svgN=0;
// A golden car that is out is drawn only when the puzzle is solved and nobody stands at its exit.
// st: place of every track. opt: u = px per cell, mini (list), won, X: middles of the vehicles to show instead of those of st, show: a car that has left but is still on its way,
// open: barrier, fuel: moves left per vehicle, pick: chosen track, reach: [[direction, [cells]]] where it can go, hin: track that shines up after a hint
function boardSVG(p,st,opt){opt=opt||{};const w=view(p),g=w.g,hex=p.hex,K=g.K,m=opt.mini,pad=m?PADM:PADB,id="ku"+(++svgN),x0=w.x0-pad,x1=w.x1+pad,y0=w.y0-pad,y1=w.y1+pad,X=c=>w.xy[c][0],Y=c=>w.xy[c][1],ang=d=>d*360/K,A=w.dir,flo="var(--flo)";
  const S=AP.spots(p,w.T,st),Q=opt.X||posOf(p,st),op=opt.open!==undefined?opt.open:AP.open(g,p,w.T,st);let s="";
  s+='<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".22" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset=".78" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>';
  // Ground with marks between the places, wall around it, open at the exits
  const ex=w.ex.filter(Boolean),isEx=(c,d)=>ex.some(([a,b])=>a===c&&b===d);let wall="";
  if(hex){const hx=(c,r)=>"M"+[0,1,2,3,4,5].map(k=>{const q=Math.PI/3*k+Math.PI/6;return f3(X(c)+r*Math.cos(q))+" "+f3(Y(c)+r*Math.sin(q))}).join("L")+"Z",r=1/Math.sqrt(3);let a="",b="";
    for(let c=0;c<g.n;c++){a+=hx(c,r+.01);b+=hx(c,r*.93);for(let d=0;d<6;d++)if(g.nb[c][d]<0&&!isEx(c,d)){const q=Math.PI/3*d-Math.PI/6,q2=q+Math.PI/3,e=r+.06;wall+=`M${f3(X(c)+e*Math.cos(q))} ${f3(Y(c)+e*Math.sin(q))}L${f3(X(c)+e*Math.cos(q2))} ${f3(Y(c)+e*Math.sin(q2))}`}}
    s+=P_(a,'fill="'+flo+'"')+P_(b,'fill="none" stroke="var(--mrk)" stroke-width="'+(m?.03:.018)+'" stroke-linejoin="round" opacity=".75"')}
  else{s+=RR(-.56,-.56,p.W+.12,p.H+.12,.16,'fill="'+flo+'"');
    let q="";for(let y=1;y<p.H;y++)for(let x=1;x<p.W;x++)q+=`M${x-.57} ${y-.5}h.14M${x-.5} ${y-.57}v.14`;for(let y=1;y<p.H;y++)q+=`M-.5 ${y-.5}h.1M${p.W-.5} ${y-.5}h-.1`;for(let x=1;x<p.W;x++)q+=`M${x-.5} -.5v.1M${x-.5} ${p.H-.5}v-.1`;s+=P_(q,'fill="none" stroke="var(--mrk)" stroke-width="'+(m?.04:.026)+'" stroke-linecap="round"');
    const a=-.59,b=p.W-.41,e=p.H-.41,r=.18,G=(d,lo,hi,mk)=>{const cs=ex.filter(q=>q[1]===d).map(q=>g.xy[q[0]][d&1?0:1]).sort((x,y)=>x-y);let p0=lo;for(const k of cs){wall+=mk(p0,k-.47);p0=k+.47}wall+=mk(p0,hi)};
    G(3,a+r,b-r,(x,y)=>x<y?`M${f3(x)} ${a}H${f3(y)}`:"");G(1,a+r,b-r,(x,y)=>x<y?`M${f3(x)} ${f3(e)}H${f3(y)}`:"");G(2,a+r,e-r,(x,y)=>x<y?`M${a} ${f3(x)}V${f3(y)}`:"");G(0,a+r,e-r,(x,y)=>x<y?`M${f3(b)} ${f3(x)}V${f3(y)}`:"");
    wall+=`M${a} ${a+r}Q${a} ${a} ${a+r} ${a}M${f3(b-r)} ${a}Q${f3(b)} ${a} ${f3(b)} ${a+r}M${f3(b)} ${f3(e-r)}Q${f3(b)} ${f3(e)} ${f3(b-r)} ${f3(e)}M${a+r} ${f3(e)}Q${a} ${f3(e)} ${a} ${f3(e-r)}`}
  const at=([c,d],h)=>'<g transform="translate('+f3(X(c))+" "+f3(Y(c))+") rotate("+ang(d)+')">'+h+"</g>";
  // Golden arrows at the exits
  if(!p.plate||op)for(const e of ex)s+=at(e,(m?[.7]:[.68,.84]).map(k=>P_(`M${f3(k-.07)} -.15L${f3(k+.05)} 0L${f3(k-.07)} .15`,'fill="none" stroke="var(--gold)" stroke-width="'+(m?.09:.055)+'" stroke-linecap="round" stroke-linejoin="round"'+(k>.7&&!m?' opacity=".55"':""))).join(""));
  // Switch in the floor, pillars
  if(p.plate)for(const c of p.plate){const k=op?"var(--swg)":"var(--sw)",sw=m?.07:.04;s+=RR(X(c)-.4,Y(c)-.4,.8,.8,.14,'fill="'+mixC(k,12,flo)+'" stroke="'+k+'" stroke-width="'+sw+'"')+EL(X(c),Y(c),.2,.2,'fill="none" stroke="'+k+'" stroke-width="'+sw+'"')+EL(X(c),Y(c),.08,.08,'fill="'+k+'"')}
  const ps=hc()?"#000":lt()?"#8b8e97":"#73757d";
  for(const c of p.pil||[])s+=RR(X(c)-.37,Y(c)-.37,.74,.74,.1,'fill="'+(hc()?"#bbb":lt()?"#c9cbd2":"#3c3e44")+'" stroke="'+ps+'" stroke-width=".03"')+P_([0,1,2,3,4].map(i=>{const k=.13*i+.05;return`M${f3(X(c)-.3)} ${f3(Y(c)-.3+k)}L${f3(X(c)-.3+k)} ${f3(Y(c)-.3)}`}).join("")+[1,2,3,4].map(i=>{const k=.13*i-.08;return`M${f3(X(c)+.3)} ${f3(Y(c)-.3+k)}L${f3(X(c)-.3+k)} ${f3(Y(c)+.3)}`}).join(""),'stroke="'+ps+'" stroke-width=".022" opacity=".6"');
  s+=P_(wall,'fill="none" stroke="var(--wal)" stroke-width="'+(m?.1:.065)+'" stroke-linecap="round"');
  // Vehicles. The outer group is moved while dragging (see shift())
  const pk=opt.pick!=null&&opt.pick>=0?w.T[opt.pick].v:[],hi=opt.hin!=null&&opt.hin>=0?w.T[opt.hin].v:[];
  const chv=(c,a)=>P_("M-.3 -.16L-.14 0L-.3 .16M-.07 -.16L.09 0L-.07 .16",'fill="none" stroke="'+c+'" stroke-width="'+a+'" stroke-linecap="round" stroke-linejoin="round"'),one=m=>chv("#0c0d0e",m?.17:.13)+chv("#fff",m?.1:.065);
  let cars="",marks="";p.v.forEach((v,i)=>{if(!S[i].length&&opt.show!==i&&(!opt.won||S.some(C=>C.includes(w.ex[i][0]))))return;const[x,y]=Q[i],a=ang(v.d),rad=a*Math.PI/180,c=TONE[v.t],a0=A(v.d),o={mini:m,id,sx:Math.cos(rad)+Math.sin(rad),sy:Math.cos(rad)-Math.sin(rad)};let e='<g class="cr'+(v.gold?" au":"")+'" data-i="'+i+'" transform="translate('+f3(x)+" "+f3(y)+')"><g transform="rotate('+f3(a)+')">'+(v.roll?scooter(c,o):car(v,c,o))+(v.one?one(m):"");
    if(pk.includes(i)||hi.includes(i)){const lx=v.L/2,ly=.47;e+='<rect class="'+(pk.includes(i)?"pk":"hnt")+'" x="'+(-lx+.02)+'" y="'+(-ly+.02)+'" width="'+(2*lx-.04)+'" height="'+(2*ly-.04)+'" rx=".16"/>'}e+="</g>";
    const fu=opt.fuel?opt.fuel[i]:v.fuel,tx=v.pair!=null?"AB"[v.pair]:fu!=null?fu:null;
    if(tx!=null){const b=v.L>2?.3:.17,bx=-a0[0]*b,by=-a0[1]*b,z=fu===0;e+=EL(bx,by,.215,.215,'fill="'+(hc()?"#fff":"#17181b")+'" stroke="'+(v.gold?"var(--gk)":z?"#8d8b86":c)+'" stroke-width="'+(m?.06:.035)+'"')+'<text x="'+f3(bx)+'" y="'+f3(by+(m?.13:.097))+'" font-size="'+(m?.36:.27)+'" fill="'+(hc()?"#000":z?"#8d8b86":"#f1ede4")+'">'+tx+"</text>"}
    if(v.roll&&!m)for(let d=0;d<4;d++){const[dx,dy]=A(d);e+=P_(`M${f3(dx*.42-dy*.055)} ${f3(dy*.42+dx*.055)}L${f3(dx*.475)} ${f3(dy*.475)}L${f3(dx*.42+dy*.055)} ${f3(dy*.42-dx*.055)}`,'fill="none" stroke="'+c+'" stroke-width=".03" stroke-linecap="round" stroke-linejoin="round"')}
    cars+=e+"</g>"});
  // Barrier: red and white, opened by 68 degrees
  if(p.plate)for(const e of ex)cars+=at(e,(op?'<g transform="rotate(-68 .6 -.5)">':"<g>")+RR(.555,-.5,.1,1,.04,'fill="#e9e6df" stroke="#14161a" stroke-width=".015"')+[0,1,2].map(i=>RR(.555,-.42+i*.34,.1,.17,0,'fill="#c9564b"')).join("")+"</g>"+EL(.605,-.52,.1,.1,'fill="#5b5d64" stroke="#14161a" stroke-width=".02"'));
  // Where the chosen vehicle can go: a dot in every free cell, an arrow in the last one
  for(const[d,C]of opt.reach||[])C.forEach((c,i)=>{const[dx,dy]=A(d);if(i<C.length-1)marks+=EL(X(c),Y(c),.075,.075,'fill="var(--gold)"');else marks+='<g transform="translate('+f3(X(c)+dx*.08)+" "+f3(Y(c)+dy*.08)+") rotate("+ang(d)+')">'+P_("M-.06 -.17L.12 0L-.06 .17",'fill="none" stroke="var(--gold)" stroke-width=".075" stroke-linecap="round" stroke-linejoin="round"')+"</g>"});
  const W=x1-x0,H=y1-y0,M=Math.max(W,H),box=m?[x0-(M-W)/2,y0-(M-H)/2,M,M]:[x0,y0,W,H];
  return'<svg xmlns="http://www.w3.org/2000/svg" class="ku'+(m?" mini":"")+'" viewBox="'+box.map(f3).join(" ")+'"'+(opt.u?' width="'+Math.round(W*opt.u)+'" height="'+Math.round(H*opt.u)+'"':"")+">"+(m?RR(...box,M*.09,'class="mbg"'):"")+s+cars+marks+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","roller","paar","pfeiler","tank","hex","zwei","einbahn","schranke"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
const dSeed=k=>{let h=1779033703;for(const ch of"ku-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;return(h>>>0)%1e6};
