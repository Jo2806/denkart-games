// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:"Klassisch",d:"Schalter richtig stellen, UND und ODER",r:""},
  daily:{n:"Tagesrätsel",d:"Jeden Tag ein neuer Plan",r:"Jeden Tag ein neuer Plan in Größe Mittel, die Spielart wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie."},
  nicht:{n:"Umkehrer",d:"Ein Punkt in der Leitung dreht den Strom um",r:"Ein violetter Punkt in der Leitung dreht den Strom um: Kommt von unten Strom, geht oben keiner weiter. Kommt keiner, fließt oben Strom."},
  xor:{n:"Nur eins",d:"Neuer Baustein: Genau eine Leitung führt Strom",r:"Ein neuer Baustein kommt dazu: NUR 1 gibt Strom weiter, wenn genau eine der beiden Leitungen Strom führt. Bei keiner oder bei beiden bleibt er aus."},
  mix:{n:"Bunte Mischung",d:"Alle Bausteine und Umkehrer zusammen",r:"UND, ODER und NUR 1 kommen zusammen vor. NUR 1 braucht genau eine Leitung mit Strom, ein violetter Punkt in der Leitung dreht den Strom um."},
  zaehl:{n:"Stromzähler",d:"Es ist bekannt, wie viele Schalter an sind",r:"Oben rechts steht, wie viele Schalter am Ende an sind. Ohne diese Zahl ist der Plan nicht eindeutig."},
  paar:{n:"Doppelschalter",d:"Schalter mit gleichem Buchstaben stehen gleich",r:"Schalter mit dem gleichen Buchstaben gehören zusammen. Stellst du den einen, stellt sich der andere mit."},
  ring:{n:"Ringleitung",d:"Der linke und der rechte Rand sind verbunden",r:"Eine Leitung, die links aus dem Plan läuft, kommt in derselben Höhe rechts wieder herein. Der Plan hat also keinen Rand."},
  offen:{n:"Offene Bausteine",d:"Du setzt auch UND und ODER selbst ein",r:"Manche Bausteine sind leer. Tippe sie an und wähle UND oder ODER. Auch dafür gibt es nur eine Lösung."},
  fehler:{n:"Fehlersuche",d:"Genau ein Baustein arbeitet verkehrt herum",r:"Genau ein Baustein ist defekt: Er gibt Strom, wo er keinen geben dürfte, oder umgekehrt. Finde ihn, stelle die Schalter dazu passend und tippe ihn an, bis er ein Ausrufezeichen bekommt."}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[["Original",["classic","daily"]],["Andere Bausteine",["nicht","xor","mix"]],["Andere Hinweise",["zaehl","paar"]],["Anderes Spielfeld",["ring"]],["Ganz anders",["offen","fehler"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in elements (width x rows). The number of rows is always even, so the top row has no switches that feed nothing
const SZ={klein:{n:"Klein",w:4,h:4},mittel:{n:"Mittel",w:5,h:6},gross:{n:"Groß",w:6,h:8},mega:{n:"Mega",w:7,h:10}},SZK=["klein","mittel","gross","mega"];
const szOf=(m,z)=>[SZ[z].w,SZ[z].h],dimTx=p=>p.size[0]+"×"+p.size[1];
// Examples for the start screen, the list and the help: switches in a row and gates between them.
// g: [kind, inverter left, inverter right, open]
function small(sw,g,x){const n=sw.length,p={mode:"classic",size:[n,2],N:[...sw.map((_,i)=>({k:"S",r:0,x:i})),...g.map((q,i)=>({k:q[0],r:1,x:i+.5,a:i,b:(i+1)%n,ia:q[1]||0,ib:q[2]||0,lamp:1,open:q[3]||0}))],...x};
  p.sv=SK.run(p,sw);p.N.forEach((q,i)=>{if(q.lamp)q.t=p.sv[i]});return p}
const EXS={classic:[[1,1],[["A"]]],daily:[[0,1],[["O"]]],nicht:[[1,0],[["A",0,1]]],xor:[[0,1],[["X"]]],mix:[[1,1],[["X",0,1]]],zaehl:[[0,1],[["O"]],{sum:1}],paar:[[1,1],[["A"]],{pairs:[[0,1]]}],ring:[[1,1],[["A"],["O"]],{mode:"ring"}],offen:[[1,0],[["O",0,0,1]]],fehler:[[1,1],[["A"]],{bad:2}]},
  // The wider ones for the start screen
  EXW={classic:[[1,1,0],[["A"],["A"]]],daily:[[1,0,1],[["O"],["O"]]],nicht:[[1,0,0],[["A",0,1],["O"]]],xor:[[1,1,0],[["X"],["X"]]],mix:[[1,1,0],[["X",0,1],["A"]]],zaehl:[[1,1,0],[["A"],["A"]],{sum:2}],paar:[[1,0,1],[["O"],["O"]],{pairs:[[0,2]]}],ring:[[1,1],[["A"],["O"]],{mode:"ring"}],offen:[[1,1,0],[["A"],["O",0,0,1]]],fehler:[[1,1,0],[["A"],["A"]],{bad:4}]};
const exP=m=>small(...EXS[m]);
// ---- Drawing ----
// Sizes on the board. u: distance between two columns, v: between two rows
function dims(p,u,v,mini){const ring=p.mode==="ring",n=p.size[0],h=p.size[1],bh=Math.min((mini?.5:.46)*u,v*.5),lam=u*(mini?.17:.155),px=(ring?mini?.62:.66:.5)*u,top=lam*2.1+u*(mini?.12:.3);
  return{u,v,n,h,ring,bw:(mini?.74:.8)*u,bh,lam,W:(n-1+(ring?.5:0))*u+2*px,H:(h-1)*v+bh+top+u*(mini?.04:.14),X:g=>px+g.x*u,Y:g=>top+bh/2+(h-1-g.r)*v}}
const f1=x=>(+x).toFixed(1),GTX={A:"UND",O:"ODER",X:"NUR 1"};
const kP=(c,w,d,x)=>'<path class="'+c+'" stroke-width="'+f1(w)+'" d="'+d+'"'+(x||"")+"/>";
// Switch: a = 1 on, 0 off, -1 nothing yet. No filled areas, a soft glow instead (Jo, 2026-12-24)
function kSwitch(x,y,u,a){const w=u*.62,h=u*.36,sd=Math.max(1,u*.027),c=a===1?"k1":a===0?"k2":"k0",kx=x+(a<0?0:a?1:-1)*(w-h)/2;
  return(a===1?'<ellipse cx="'+f1(x)+'" cy="'+f1(y)+'" rx="'+f1(w*.76)+'" ry="'+f1(h*1.05)+'" fill="url(#gh)"/>':"")+'<rect class="ktr '+c+'" stroke-width="'+f1(sd)+'" x="'+f1(x-w/2)+'" y="'+f1(y-h/2)+'" width="'+f1(w)+'" height="'+f1(h)+'" rx="'+f1(h/2)+'"/>'
    +(a===1?kP("o k1",sd,"M"+f1(x-w*.27)+" "+f1(y)+"H"+f1(x-w*.02),' opacity=".75"'):"")+'<circle class="d '+c+'" cx="'+f1(kx)+'" cy="'+f1(y)+'" r="'+f1(h*.33)+'"/>'}
// Lamp: t = it has to be on. val = current, pop = it has just been lit
function kLamp(x,y,r,u,t,val,pop){const on=val===1,er=val>=0&&val!==t,c=t?"k1":val===0?"k2":"k3",lw=u*.04,ring=(k,w,q)=>'<circle class="'+k+'" stroke-width="'+f1(w)+'" cx="'+f1(x)+'" cy="'+f1(y)+'" r="'+f1(q)+'"/>',halo=m=>'<circle cx="'+f1(x)+'" cy="'+f1(y)+'" r="'+f1(r*m)+'" fill="url(#gh)"/>';
  // Wrong: filled bright red with "!" and a glow like a lit lamp (Jo, 2026-12-24), so that it can't be taken for a lamp that is off
  if(er)return halo(2.6).replace("#gh","#ge")+ring("d er",0,r*1.04)+kP("o er",lw*.8,"M"+f1(x-r*.42)+" "+f1(y+r*1.2)+"H"+f1(x+r*.42)+"M"+f1(x-r*.32)+" "+f1(y+r*1.48)+"H"+f1(x+r*.32))+kP("o wh",u*.045,"M"+f1(x)+" "+f1(y-r*.55)+"V"+f1(y+r*.08)+"M"+f1(x)+" "+f1(y+r*.5)+"V"+f1(y+r*.52));
  if(!t)return(on?halo(1.7):"")+ring("fg",0,r)+ring("o "+c,lw,r)+'<rect class="d '+c+'" x="'+f1(x-r*.42)+'" y="'+f1(y+r*.95)+'" width="'+f1(r*.84)+'" height="'+f1(r*.45)+'" rx="'+f1(r*.15)+'"/>'+(val===0?ring("o k2",lw*.7,r*.62):"")+kP("o "+c,lw,"M"+f1(x-r*.42)+" "+f1(y+r*.42)+"L"+f1(x+r*.42)+" "+f1(y-r*.42));
  const X=q=>f1(x+q*r),Y=q=>f1(y+q*r);
  return"<g"+(pop?' class="kpop"':"")+">"+(on?halo(2.4):"")+ring("fg",0,r)+(on?'<circle cx="'+f1(x)+'" cy="'+f1(y)+'" r="'+f1(r*.95)+'" fill="url(#gb)"/>'
    +kP("o fi",u*.032,"M"+X(-.24)+" "+Y(.85)+"V"+Y(.12)+"C"+X(-.62)+" "+Y(-.5)+" "+X(-.08)+" "+Y(-.6)+" "+X(0)+" "+Y(-.05)+"C"+X(.08)+" "+Y(-.6)+" "+X(.62)+" "+Y(-.5)+" "+X(.24)+" "+Y(.12)+"V"+Y(.85)):"")
    +ring("o "+c,lw*.85,r)+kP("o "+c,lw*.8,"M"+X(-.42)+" "+Y(1.1)+"H"+X(.42)+"M"+X(-.32)+" "+Y(1.38)+"H"+X(.32))+"</g>"}
// st: state per element (see denki-core.js). opt: u, v = distances, mini (list), hold = element under the finger,
// err, hin: sets of elements (wrong, just set by a hint), pop: set of lamps that have just been lit, cal: calendar sheet
function boardSVG(p,st,opt){opt=opt||{};const mini=opt.mini,u=opt.u||60,D=dims(p,u,opt.v||u,mini),{v,bw,bh,lam,W,H,X,Y}=D,N=p.N,val=SK.live(p,st),
    note=i=>val[i]<0&&N[i].k!=="S"&&(st[i]===0||st[i]===1),cls=i=>{const q=val[i]>=0?val[i]:note(i)?st[i]:-1;return q<0?"":q?" k1":" k2"},dash=i=>note(i)?' stroke-dasharray="'+f1(u*.07)+" "+f1(u*.07)+'"':"",
    lw=Math.max(mini?1.6:1.8,u*.05),l0=lw*.7,sd=Math.max(1.1,u*.032),feed=opt.hold>=0?SK.feed(p,opt.hold):null,out=N.map(()=>[]);
  // Two layers: b = everything else, h = what lights up blue during a long press
  let b="",h="";const add=(e,f)=>{if(f)h+=e;else b+=e},inF=i=>!!feed&&feed.has(i);
  N.forEach((g,i)=>{if(g.k!=="S"){out[g.a].push([i,0]);out[g.b].push([i,1])}});
  // Wires: up to the middle of the gap, sideways, up into the gate. In a Ringleitung they leave the plan on one side and come back on the other
  N.forEach((g,i)=>{const x=X(g),yo=Y(g)-bh/2,yj=yo-(v-bh)/2,c=cls(i);
    for(const[j,right]of out[i]){const t=N[j],tx=X(t)+(right?1:-1)*u*.2,ty=yo-(v-bh),f=inF(i)&&inF(j),far=Math.abs(X(t)-x)>u*.6,w=(d,k)=>add(kP("kw"+(k==null?c:k),c?lw:l0,d,k==null?dash(i):""),f);
      if(far){const s=right?-1:1;w("M"+f1(x)+" "+f1(yo)+"V"+f1(yj)+"H"+f1(s>0?W-1:1));w("M"+f1(s>0?1:W-1)+" "+f1(yj)+"H"+f1(tx)+"V"+f1(ty))}
      else if(right?t.ib:t.ia){const ym=(yj+ty)/2;w("M"+f1(x)+" "+f1(yo)+"V"+f1(yj)+"H"+f1(tx)+"V"+f1(ym));w("M"+f1(tx)+" "+f1(ym)+"V"+f1(ty),c===" k1"?" k2":c?" k1":"");
        add('<circle class="kiv" stroke-width="'+f1(u*.03)+'" cx="'+f1(tx)+'" cy="'+f1(ym+(v-bh)*.03)+'" r="'+f1(u*(mini?.1:.085))+'"/>',f)}
      else w("M"+f1(x)+" "+f1(yo)+"V"+f1(yj)+"H"+f1(tx)+"V"+f1(ty))}
    if(g.lamp&&!out[i].length)add(kP("kw"+c,c?lw:l0,"M"+f1(x)+" "+f1(yo)+"V"+f1(yj)),inF(i))});
  N.forEach((g,i)=>{const x=X(g),y=Y(g),yo=y-bh/2,yj=yo-(v-bh)/2,c=cls(i);let e="";
    if(g.k==="S"){const sh=u*.18;if(sh<bh/2&&out[i].length)e+=kP("kw"+c,c?lw:l0,"M"+f1(x)+" "+f1(yo)+"V"+f1(y-sh));e+=kSwitch(x,y,u,val[i]);
      const q=(p.pairs||[]).findIndex(q=>q.includes(i));if(q>=0){const px=x+u*.29,py=y+u*.16;e+='<circle class="kpl" cx="'+f1(px)+'" cy="'+f1(py)+'" r="'+f1(u*(mini?.17:.15))+'"/><text class="kpt" x="'+f1(px)+'" y="'+f1(py+u*.078)+'" font-size="'+f1(u*(mini?.25:.22))+'">'+"ABCDEFGH"[q]+"</text>"}}
    else{const t=SK.kind(p,st,i),bad=st[i]===4,x0=x-bw/2,x1=x+bw/2,y1=y+bh/2,q=bh*.34,ds=t?dash(i):' stroke-dasharray="'+f1(u*.05)+" "+f1(u*.06)+'"',fs=u*(mini?.235:.225)*(t==="X"?.9:1);
      // UND is a box, ODER a pill, NUR 1 a hexagon
      e+=t==="X"?kP("kb"+c+(bad?" bad":""),bad?sd*1.8:sd,"M"+f1(x0+q)+" "+f1(yo)+"H"+f1(x1-q)+"L"+f1(x1)+" "+f1(y)+"L"+f1(x1-q)+" "+f1(y1)+"H"+f1(x0+q)+"L"+f1(x0)+" "+f1(y)+"Z",ds)
        :'<rect class="kb'+c+(t?"":" op")+(bad?" bad":"")+'" stroke-width="'+f1(bad?sd*1.8:sd)+'"'+ds+' x="'+f1(x0)+'" y="'+f1(yo)+'" width="'+f1(bw)+'" height="'+f1(bh)+'" rx="'+f1(t==="O"?bh/2:bh*.2)+'"/>';
      e+='<text class="kt'+(g.open?" own":"")+(val[i]===1?" k1":val[i]===0?" k2":"")+'" x="'+f1(x)+'" y="'+f1(y+fs*.36)+'" font-size="'+f1(fs)+'">'+(GTX[t]||"?")+"</text>";
      if(bad){const q=u*.13,bx=x1-q*.35,by=y1-q*.2;e+='<circle class="d er" cx="'+f1(bx)+'" cy="'+f1(by)+'" r="'+f1(q)+'"/>'+kP("o wh",u*.04,"M"+f1(bx)+" "+f1(by-q*.52)+"V"+f1(by+q*.1)+"M"+f1(bx)+" "+f1(by+q*.52)+"V"+f1(by+q*.54))}
      if(g.lamp)e+=kLamp(x,out[i].length?yj:yj-lam*.25,lam,u,g.t,val[i],opt.pop&&opt.pop.has(i))}
    for(const k of["err","hin"])if(opt[k]&&opt[k].has(i))e+='<rect class="k'+k+'" stroke-width="'+f1(u*.045)+'" x="'+f1(x-u*.46)+'" y="'+f1(y-u*.29)+'" width="'+f1(u*.92)+'" height="'+f1(u*.58)+'" rx="'+f1(u*.2)+'"/>';
    add(e,inF(i))});
  let s=(feed?'<g class="kdim">'+b+'</g><g class="khl">'+h+"</g>":b),vb="0 0 "+f1(W)+" "+f1(H);
  if(mini){// square picture
    const q=Math.max(W,H)+2,x0=(W-q)/2,y0=(H-q)/2,tag=(t,h)=>'<g transform="translate('+f1(x0+q-19)+" "+f1(y0+1)+') scale(.8)">'+h+'<text x="11" y="'+(h.includes("path")?18:15.5)+'" font-size="'+(h.includes("path")?11:14)+'" font-weight="700" text-anchor="middle" fill="#1b1c1e" font-family="Geist,sans-serif">'+t+"</text></g>";
    vb=[x0,y0,q,q].map(f1).join(" ");
    if(opt.cal)s+=tag(new Date().getDate(),'<rect width="22" height="22" rx="4" fill="#f4f1ea" stroke="#1b1c1e"/><path d="M4 0h14a4 4 0 0 1 4 4v3H0V4a4 4 0 0 1 4-4z" fill="#c9b17a"/>');
    if(p.sum!=null)s+=tag(p.sum,'<rect width="22" height="20" rx="5" fill="#f4f1ea" stroke="#1b1c1e"/>')}
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb+'"'+(mini?' class="mini"':' width="'+f1(W)+'" height="'+f1(H)+'"')+">"+s+"</svg>"}
// Example on the start screen: first the plan without current, then the solution fades in
function demoSVG(m){const p=small(...EXW[m]),st=SK.answer(p),o={u:60,v:57},q=s=>s.replace("<svg ",'<svg class="dl" ');
  return q(boardSVG(p,st.map((x,i)=>p.N[i].open?x:-1),o))+boardSVG(p,st,o).replace("<svg ",'<svg class="dl on" ')}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","nicht","ring","zaehl","xor","offen","paar","mix","fehler"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString("de-DE",{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"sk-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k);let p=null;for(let j=0;j<20&&!p;j++)p=SK.generate(m,szOf(m,"mittel"),"mittel",(h>>>0)+j);if(p)p.day=k;return p}
