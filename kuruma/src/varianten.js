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
// Look "Rundlich" (Jo, 2027-01-01): flat colours, soft round shapes, no seams. Outline of a car of half length h and half width w, front on the right
const hull=(h,w)=>`M${f3(-h+.2)} ${-w}H${f3(h-.3)}Q${f3(h)} ${f3(-w+.01)} ${f3(h)} -.08V.08Q${f3(h)} ${f3(w-.01)} ${f3(h-.3)} ${w}H${f3(-h+.2)}Q${f3(-h)} ${w} ${f3(-h)} ${f3(w-.2)}V${f3(-w+.2)}Q${f3(-h)} ${-w} ${f3(-h+.2)} ${-w}Z`;
// Golden glow on the ground around the car that has to get out (Jo, 2027-01-01). Stacked outlines instead of a blur filter: sharp and quick on the iPhone
const SHINE=v=>{const h=v.L/2-.09,c=hc()?"#ffc400":lt()?"#e8a800":"#ffcf5e";return[.33,.29,.25,.21,.17,.13,.09,.05,.015].map((d,i)=>RR(-h-d,-.355-d,2*h+2*d,.71+2*d,.2+d,'fill="'+c+'" opacity="'+[.033,.038,.066,.105,.152,.204,.257,.303,.299][i]+'"')).join("")};
// One car, front to the right, its middle at 0,0. v.k: kind (limousine, cabriolet, pick-up; longer ones are lorries and buses)
function car(v,c,o){const h=v.L/2-.09,w=.355,m=o.mini,C=v.gold?"var(--gk)":c,big=v.L>2,H=hc(),ink=H?"#111":"#14161a",gl='fill="'+ink+'"',st=H?'stroke="#000" stroke-width="'+(m?.05:.03)+'"':"";let s="";
 if(!m)s+=P_(hull(h+.01,.37),'fill="var(--shd)" opacity="'+(lt()?.2:.38)+'" transform="translate('+f3(o.sx*.035)+" "+f3(o.sy*.035)+')"');
 const body=d=>P_(d,'fill="'+C+'" '+st),shade=mixC(C,82,"#000");
 if(big&&v.k%2){ // bus
  s+=body(hull(h,w+.005))+P_(`M${f3(h-.2)} -.27Q${f3(h-.07)} -.2 ${f3(h-.07)} 0Q${f3(h-.07)} .2 ${f3(h-.2)} .27Q${f3(h-.16)} 0 ${f3(h-.2)} -.27Z`,gl);
  const n=v.L*2-1,z=(2*h-.52)/n;for(let i=0;i<n;i++)for(const y of[-1,1])s+=RR(-h+.14+i*z,y*.295-.03,z-.08,.06,.025,gl);
  s+=RR(-h+.36,-.13,.36,.26,.06,'fill="'+shade+'"')
 }else if(big){ // lorry: cab and box
  const a=h-.56,bw=2*h-.66;s+=RR(a-.14,-.12,.2,.24,0,'fill="'+(H?"#000":"#0c0d0e")+'"');
  s+=body(`M${f3(a)} -.32H${f3(h-.22)}Q${f3(h)} -.31 ${f3(h)} -.15V.15Q${f3(h)} .31 ${f3(h-.22)} .32H${f3(a)}Q${f3(a-.04)} .32 ${f3(a-.04)} .28V-.28Q${f3(a-.04)} -.32 ${f3(a)} -.32Z`);
  s+=P_(`M${f3(h-.25)} -.26Q${f3(h-.1)} -.2 ${f3(h-.1)} 0Q${f3(h-.1)} .2 ${f3(h-.25)} .26Q${f3(h-.2)} 0 ${f3(h-.25)} -.26Z`,gl);
  s+=RR(-h,-w-.01,bw,2*w+.02,.1,'fill="'+(H?mixC(C,60,"#fff"):mixC(C,76,lt()?"#fff":"#d9d7d1"))+'" '+st);
  if(!m)s+=RR(-h+.08,-w+.07,bw-.16,2*w-.14,.05,'fill="none" stroke="'+mixC(C,38,"#0b0c0e")+'" stroke-width=".02" opacity=".4"')
 }else{s+=body(hull(h,w));const k=v.gold?0:v.k%3,glass=(a,b)=>`M${f3(a+.16)} -.285H${f3(b-.17)}Q${f3(b+.02)} -.27 ${f3(b+.03)} 0Q${f3(b+.02)} .27 ${f3(b-.17)} .285H${f3(a+.16)}Q${f3(a)} .28 ${f3(a-.01)} 0Q${f3(a)} -.28 ${f3(a+.16)} -.285Z`;
  if(k===1){ // cabriolet
   s+=P_(glass(-.5,.34),'fill="'+(H?"#3a302a":"#33261f")+'"')+P_("M.17 -.265Q.3 -.22 .325 -.14Q.345 0 .325 .14Q.3 .22 .17 .265Q.235 0 .17 -.265Z",gl);
   for(const y of[-1,1])s+=RR(-.22,y*.13-.095,.24,.19,.065,'fill="#b3977a"')+RR(-.24,y*.13-.095,.075,.19,.035,'fill="#c9b49e"')}
  else if(k===2)s+=P_(glass(-.17,.36),gl)+RR(-.03,-.215,.2,.43,.06,'fill="'+C+'"')+RR(-h+.09,-.26,.6,.52,.09,'fill="'+mixC(C,H?45:34,"#0b0c0e")+'"'); // pick-up
  else s+=P_(glass(-.6,.34),gl)+RR(-.42,-.215,.5,.43,.14,'fill="'+C+'"')}
 if(!m)for(const y of[-1,1])s+=EL(h-.08,y*.225,.042,.07,'fill="'+(H?"#000":"#fff1c4")+'"')+RR(-h+.02,y*.225-.065,.045,.13,.02,'fill="'+(H?"#000":"#cf5b50")+'"');
 return s}
function scooter(c,o){let s="";const H=hc();if(!o.mini)s+=EL(.04*o.sx,.04*o.sy,.37,.17,'fill="var(--shd)" opacity=".35"');
 s+=RR(-.42,-.05,.22,.1,.045,'fill="var(--tyr)"')+RR(.24,-.045,.2,.09,.045,'fill="var(--tyr)"');
 s+=P_("M-.35 0Q-.34 -.145 -.18 -.15L.02 -.125Q.1 -.115 .16 -.18Q.31 -.15 .34 0Q.31 .15 .16 .18Q.1 .115 .02 .125L-.18 .15Q-.34 .145 -.35 0Z",'fill="'+c+'" '+(H?'stroke="#000" stroke-width=".03"':""));
 s+=RR(-.27,-.085,.27,.17,.085,'fill="#2a2320"')+P_("M.16 -.25Q.2 -.1 .2 0Q.2 .1 .16 .25",'fill="none" stroke="'+(H?"#000":lt()?"#6d7078":"#c9cbd0")+'" stroke-width=".04" stroke-linecap="round"')+EL(.3,0,.035,.05,'fill="'+(H?"#000":"#fff1c4")+'"');
 return s}
// Exit, to the right of a cell with its middle at 0,0: a road through the pavement with a golden glow, a golden centre line and an arrow.
// gid: gradient (GLOW), hh: half width of the road, shut: barrier down
const GLOW=id=>'<linearGradient id="'+id+'" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="var(--gold)" stop-opacity=".5"/><stop offset="1" stop-color="var(--gold)" stop-opacity="0"/></linearGradient>';
const gate=(gid,hh,m,shut)=>{const e=m?.86:.9,G=(d,w)=>P_(d,'fill="none" stroke="var(--gold)" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"');
  return RR(.42,-hh,e-.42,2*hh,0,'fill="var(--flo)"')+P_(`M.56 ${-hh}H${e}M.56 ${hh}H${e}`,'stroke="var(--wal)" stroke-width="'+(m?.06:.03)+'" stroke-linecap="round"')+RR(.08,-hh+.06,m?.84:.98,2*hh-.12,.08,'fill="url(#'+gid+')"'+(shut?' opacity=".4"':""))+(shut?"":m?G("M.58 -.17L.75 0L.58 .17",.09):G("M.19 0H.32M.47 0H.6",.05)+G("M.75 -.14L.89 0L.75 .14",.06))};
const TONE=[0,2,1,4,3,5,6].map(i=>"var(--k"+i+")"),PADB=.56,PADM=.42;
const wOf=(p,pd=PADB)=>view(p).x1-view(p).x0+2*pd,hOf=(p,pd=PADB)=>view(p).y1-view(p).y0+2*pd;
let svgN=0;
// A golden car that is out is drawn only when the puzzle is solved and nobody stands at its exit.
// st: place of every track. opt: u = px per cell, mini (list), won, X: middles of the vehicles to show instead of those of st, show: a car that has left but is still on its way,
// open: barrier, fuel: moves left per vehicle, pick: chosen track, reach: [[direction, [cells]]] where it can go, hin: track that shines up after a hint
function boardSVG(p,st,opt){opt=opt||{};const w=view(p),g=w.g,hex=p.hex,K=g.K,m=opt.mini,pad=m?PADM:PADB,id="ku"+(++svgN),x0=w.x0-pad,x1=w.x1+pad,y0=w.y0-pad,y1=w.y1+pad,X=c=>w.xy[c][0],Y=c=>w.xy[c][1],ang=d=>d*360/K,A=w.dir,flo="var(--flo)";
  const S=AP.spots(p,w.T,st),Q=opt.X||posOf(p,st),op=opt.open!==undefined?opt.open:AP.open(g,p,w.T,st);let s="";
  s+='<defs>'+GLOW(id)+'</defs>';
  // Ground with marks between the places, wall around it, open at the exits
  const ex=w.ex.filter(Boolean),isEx=(c,d)=>ex.some(([a,b])=>a===c&&b===d);let rim,seams="";
  if(hex){const hx=(c,r)=>"M"+[0,1,2,3,4,5].map(k=>{const q=Math.PI/3*k+Math.PI/6;return f3(X(c)+r*Math.cos(q))+" "+f3(Y(c)+r*Math.sin(q))}).join("L")+"Z",r=1/Math.sqrt(3);let a="",b="";
    for(let c=0;c<g.n;c++){a+=hx(c,r+.05);b+=hx(c,r*.93)}
    // Once round the outline from wall to wall: next wall of the same cell (outer corner) or of the neighbour (inner corner). o: distance from the cells
    const isW=(c,d)=>g.nb[c][d]<0,nx=(c,d)=>{const e=(d+1)%6;return isW(c,e)?[c,e,0]:[g.nb[c][e],(d+5)%6,1]},L=[];let c0=0;while(!g.nb[c0].some(x=>x<0))c0++;let cd=[c0,g.nb[c0].findIndex(x=>x<0)];const k0=cd.join();do{const n=nx(...cd);L.push([...cd,n[2]]);cd=[n[0],n[1]]}while(cd.join()!==k0);
    const f=L.findIndex(q=>isEx(q[0],q[1])),R=L.slice(f+1).concat(L.slice(0,f+1)),pt=([c,d,inn],o)=>{const q=Math.PI/3*d+Math.PI/6,e=r+o/.866,q0=q-Math.PI/3,k=inn?2*o*.57735/e:0,B=[X(c)+e*Math.cos(q),Y(c)+e*Math.sin(q)],A=[X(c)+e*Math.cos(q0),Y(c)+e*Math.sin(q0)];return[B[0]+(A[0]-B[0])*k,B[1]+(A[1]-B[1])*k]};
    rim=o=>{let d="",z=pt(R[R.length-1],o),on=0;for(const q of R){const e=pt(q,o);if(isEx(q[0],q[1]))on=0;else{d+=(on?"L":"M"+z.map(f3).join(" ")+"L")+e.map(f3).join(" ");on=1}z=e}return d};
    seams=L.map(([c,d])=>{if(isEx(c,d))return"";const[ux,uy]=A(d),x=X(c)+ux*.5,y=Y(c)+uy*.5;return`M${f3(x+ux*.05)} ${f3(y+uy*.05)}L${f3(x+ux*.35)} ${f3(y+uy*.35)}`}).join("")+L.map((q,i)=>{const n=L[(i+1)%L.length];if(isEx(q[0],q[1])||isEx(n[0],n[1]))return"";const a=pt(q,.05),b=pt(q,.35);return`M${a.map(f3).join(" ")}L${b.map(f3).join(" ")}`}).join("");
    s+=P_(a,'fill="'+flo+'"')+P_(b,'fill="none" stroke="var(--mrk)" stroke-width="'+(m?.03:.018)+'" stroke-linejoin="round" opacity=".75"')}
  else{s+=RR(-.56,-.56,p.W+.12,p.H+.12,.16,'fill="'+flo+'"');
    let q="";for(let y=1;y<p.H;y++)for(let x=1;x<p.W;x++)q+=`M${x-.57} ${y-.5}h.14M${x-.5} ${y-.57}v.14`;for(let y=1;y<p.H;y++)q+=`M-.5 ${y-.5}h.1M${p.W-.5} ${y-.5}h-.1`;for(let x=1;x<p.W;x++)q+=`M${x-.5} -.5v.1M${x-.5} ${p.H-.5}v-.1`;s+=P_(q,'fill="none" stroke="var(--mrk)" stroke-width="'+(m?.04:.026)+'" stroke-linecap="round"');
    // Outline at the distance o from the cells, open at the exits. The corner next to an exit is tighter, so that the road keeps its width
    const exs=d=>ex.filter(q=>q[1]===d).map(q=>g.xy[q[0]][d&1?0:1]).sort((x,y)=>x-y),near=(d,k)=>exs(d).includes(k),X1=p.W-1,Y1=p.H-1,cn=[near(3,0)||near(2,0),near(3,X1)||near(0,0),near(1,X1)||near(0,Y1),near(1,0)||near(2,Y1)];
    rim=o=>{const a=-.5-o,b=p.W-.5+o,e=p.H-.5+o,R=cn.map(k=>k?Math.max(.03,o-.06):o+.16);let w="";
      const side=(d,lo,hi,mk)=>{let p0=lo;for(const k of exs(d)){if(k-.5>p0)w+=mk(p0,k-.5);p0=k+.5}if(hi>p0)w+=mk(p0,hi)};
      side(3,a+R[0],b-R[1],(x,y)=>`M${f3(x)} ${f3(a)}H${f3(y)}`);side(0,a+R[1],e-R[2],(x,y)=>`M${f3(b)} ${f3(x)}V${f3(y)}`);side(1,a+R[3],b-R[2],(x,y)=>`M${f3(x)} ${f3(e)}H${f3(y)}`);side(2,a+R[0],e-R[3],(x,y)=>`M${f3(a)} ${f3(x)}V${f3(y)}`);
      return w+`M${f3(a)} ${f3(a+R[0]+.01)}V${f3(a+R[0])}Q${f3(a)} ${f3(a)} ${f3(a+R[0])} ${f3(a)}h.01M${f3(b-R[1]-.01)} ${f3(a)}h.01Q${f3(b)} ${f3(a)} ${f3(b)} ${f3(a+R[1])}v.01M${f3(b)} ${f3(e-R[2]-.01)}v.01Q${f3(b)} ${f3(e)} ${f3(b-R[2])} ${f3(e)}h-.01M${f3(a+R[3]+.01)} ${f3(e)}h-.01Q${f3(a)} ${f3(e)} ${f3(a)} ${f3(e-R[3])}v-.01`};
    const sm=(d,n,mk)=>{for(let i=0;i<=2*n;i++){const x=i/2-.5;if(!exs(d).some(k=>Math.abs(x-k)<.51))seams+=mk(x)}},b=p.W-.5,e=p.H-.5;
    sm(3,p.W,x=>`M${x} -.55V-.85`);sm(1,p.W,x=>`M${x} ${e+.05}V${e+.35}`);sm(2,p.H,x=>`M-.55 ${x}H-.85`);sm(0,p.H,x=>`M${b+.05} ${x}H${b+.35}`)}
  // Pavement of light slabs around the car park, a fine line along its inner edge
  const pave=P_(rim(.2),'fill="none" stroke="'+(hc()?"#8d8d8d":mixC("var(--wal)",45,flo))+'" stroke-width=".26" stroke-linejoin="round"')+(m?"":P_(seams,'stroke="'+flo+'" stroke-width=".03"'))+P_(rim(.06),'fill="none" stroke="var(--wal)" stroke-width="'+(m?.06:.03)+'" stroke-linejoin="round"');
  const at=([c,d],h)=>'<g transform="translate('+f3(X(c))+" "+f3(Y(c))+") rotate("+ang(d)+')">'+h+"</g>";
  s+=pave;for(const e of ex)s+=at(e,gate(id,hex?.27:.5,m,p.plate&&!op));
  // Switch in the floor, pillars
  if(p.plate)for(const c of p.plate){const k=op?"var(--swg)":"var(--sw)",sw=m?.07:.04;s+=RR(X(c)-.4,Y(c)-.4,.8,.8,.14,'fill="'+mixC(k,12,flo)+'" stroke="'+k+'" stroke-width="'+sw+'"')+EL(X(c),Y(c),.2,.2,'fill="none" stroke="'+k+'" stroke-width="'+sw+'"')+EL(X(c),Y(c),.08,.08,'fill="'+k+'"')}
  const ps=hc()?"#000":lt()?"#8b8e97":"#73757d";
  for(const c of p.pil||[])s+=RR(X(c)-.37,Y(c)-.37,.74,.74,.1,'fill="'+(hc()?"#bbb":lt()?"#c9cbd2":"#3c3e44")+'" stroke="'+ps+'" stroke-width=".03"')+P_([0,1,2,3,4].map(i=>{const k=.13*i+.05;return`M${f3(X(c)-.3)} ${f3(Y(c)-.3+k)}L${f3(X(c)-.3+k)} ${f3(Y(c)-.3)}`}).join("")+[1,2,3,4].map(i=>{const k=.13*i-.08;return`M${f3(X(c)+.3)} ${f3(Y(c)-.3+k)}L${f3(X(c)-.3+k)} ${f3(Y(c)+.3)}`}).join(""),'stroke="'+ps+'" stroke-width=".022" opacity=".6"');

  // Vehicles. The outer group is moved while dragging (see shift())
  const pk=opt.pick!=null&&opt.pick>=0?w.T[opt.pick].v:[],hi=opt.hin!=null&&opt.hin>=0?w.T[opt.hin].v:[];
  const chv=(c,a)=>P_("M-.3 -.16L-.14 0L-.3 .16M-.07 -.16L.09 0L-.07 .16",'fill="none" stroke="'+c+'" stroke-width="'+a+'" stroke-linecap="round" stroke-linejoin="round"'),one=m=>chv("#0c0d0e",m?.17:.13)+chv("#fff",m?.1:.065);
  let cars="",golds="",marks="";p.v.forEach((v,i)=>{if(!S[i].length&&opt.show!==i&&(!opt.won||S.some(C=>C.includes(w.ex[i][0]))))return;const[x,y]=Q[i],a=ang(v.d),rad=a*Math.PI/180,c=TONE[v.t],a0=A(v.d),o={mini:m,id,sx:Math.cos(rad)+Math.sin(rad),sy:Math.cos(rad)-Math.sin(rad)};let e='<g class="cr'+(v.gold?" au":"")+'" data-i="'+i+'" transform="translate('+f3(x)+" "+f3(y)+')"><g transform="rotate('+f3(a)+')">'+(v.gold?SHINE(v):"")+(v.roll?scooter(c,o):car(v,c,o))+(v.one?one(m):"");
    if(pk.includes(i)||hi.includes(i)){const lx=v.L/2,ly=.47;e+='<rect class="'+(pk.includes(i)?"pk":"hnt")+'" x="'+(-lx+.02)+'" y="'+(-ly+.02)+'" width="'+(2*lx-.04)+'" height="'+(2*ly-.04)+'" rx=".16"/>'}e+="</g>";
    const fu=opt.fuel?opt.fuel[i]:v.fuel,tx=v.pair!=null?"AB"[v.pair]:fu!=null?fu:null;
    if(tx!=null){const b=v.L>2?.3:.17,bx=-a0[0]*b,by=-a0[1]*b,z=fu===0;e+=EL(bx,by,.215,.215,'fill="'+(hc()?"#fff":"#17181b")+'" stroke="'+(v.gold?"var(--gk)":z?"#8d8b86":c)+'" stroke-width="'+(m?.06:.035)+'"')+'<text x="'+f3(bx)+'" y="'+f3(by+(m?.13:.097))+'" font-size="'+(m?.36:.27)+'" fill="'+(hc()?"#000":z?"#8d8b86":"#f1ede4")+'">'+tx+"</text>"}
    if(v.roll&&!m)for(let d=0;d<4;d++){const[dx,dy]=A(d);e+=P_(`M${f3(dx*.42-dy*.055)} ${f3(dy*.42+dx*.055)}L${f3(dx*.475)} ${f3(dy*.475)}L${f3(dx*.42+dy*.055)} ${f3(dy*.42-dx*.055)}`,'fill="none" stroke="'+c+'" stroke-width=".03" stroke-linecap="round" stroke-linejoin="round"')}
    v.gold?golds+=e+"</g>":cars+=e+"</g>"});cars=golds+cars; // the golden cars first: their glow lies below the others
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
