// ---- Game types and drawing of the board and the program ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Freie Befehle, begrenzte Plätze"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neuer Weg"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  kasten:{n:$t("Baukasten"),d:$t("Alle Teile sind vorgegeben, du ordnest sie"),r:$t("Die Zeilen und die Pfeile stehen fest. Verteile die Pfeile richtig auf die Zeilen. Die kleine Zahl auf jeder Taste zeigt, wie viele davon noch übrig sind.")},
  weg:{n:$t("Wegplan"),d:$t("Der Weg ist bekannt, fasse ihn kurz genug"),r:$t("Der Weg ist eingezeichnet, und der Roboter muss genau ihn gehen. Finde heraus, was sich wiederholt, damit die Plätze reichen.")},
  luecke:{n:$t("Lücken"),d:$t("Ein Teil des Programms steht schon da"),r:$t("Das Programm ist schon geschrieben, aber einige Pfeile und Zahlen fehlen. Fülle die Lücken. Es gibt nur eine Lösung.")},
  sammeln:{n:$t("Sammeln"),d:$t("Unterwegs alle Punkte mitnehmen"),r:$t("Der Roboter muss über alle goldenen Punkte gehen und danach auf der Fahne stehen bleiben.")},
  zwei:{n:$t("Zwei Roboter"),d:$t("Beide folgen demselben Programm"),r:$t("Beide Roboter führen gleichzeitig dasselbe Programm aus. Am Ende muss jeder auf der Fahne in seiner Farbe stehen, und keiner darf anstoßen.")},
  wenn:{n:$t("Ausweichen"),d:$t("Bei Hindernis in eine andere Richtung"),r:$t("Ein neuer Befehl kommt dazu: Der Roboter geht in Richtung des großen Pfeils. Ist dort ein Hindernis oder der Rand, geht er stattdessen in Richtung des goldenen Pfeils.")},
  unter:{n:$t("Baustein"),d:$t("Eigene Befehlsfolge mehrmals nutzen"),r:$t("In die Zeile A schreibst du eine kurze Folge von Pfeilen. Im Programm darunter führt die Taste A diese ganze Folge aus und braucht nur einen Platz. Wiederholungen gibt es hier nicht.")},
  fehler:{n:$t("Fehlersuche"),d:$t("Genau ein Befehl ist falsch"),r:$t("Das Programm ist fertig, aber genau ein Pfeil ist falsch. Finde ihn, tippe ihn an und wähle den richtigen.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Vorgaben"),["kasten","weg","luecke"]],[$t("Anderes Ziel"),["sammeln","zwei"]],[$t("Andere Befehle"),["wenn","unter"]],[$t("Ganz anders"),["fehler"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in cells (width x height). Two robots and the block need a little more room in Klein
const SZ={klein:{n:$t("Klein"),w:4,h:4},mittel:{n:$t("Mittel##Größe"),w:6,h:6},gross:{n:$t("Groß"),w:7,h:8},mega:{n:$t("Mega"),w:8,h:10}},SZK=["klein","mittel","gross","mega"];
const szOf=(m,z)=>z==="klein"&&(m==="zwei"||m==="unter")?[5,5]:[SZ[z].w,SZ[z].h],dimTx=p=>p.w+"×"+p.h;
// ---- Drawing: lines only, no filled areas (Jo, 2026-12-24) ----
const f2=v=>(+v).toFixed(2),DV=[[0,-1],[1,0],[0,1],[-1,0]],DN4=[$t("hoch"),$t("rechts"),$t("runter"),$t("links")];
const AR=(d,z)=>'<svg width="'+(z||20)+'" height="'+(z||20)+'" viewBox="-12 -12 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path transform="rotate('+(d*90-90)+')" d="M-8 0H8M2-6l6 6-6 6"/></svg>';
// Ausweichen: a large arrow against a wall, a gold one that turns off
function IFA(d,e,z){const[a,b]=DV[d],[p,q]=DV[e],P=(u,v)=>f2(a*u+p*v)+" "+f2(b*u+q*v);
  return'<svg width="'+(z||26)+'" height="'+(z||26)+'" viewBox="-13 -13 26 26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M'+P(-10,-6)+"L"+P(3,-6)+"M"+P(-1,-10)+"L"+P(3,-6)+"L"+P(-1,-2)+'"/><path d="M'+P(8.5,-11)+"L"+P(8.5,-1)+'" stroke-width="3.4" opacity=".5"/><path stroke="var(--m-g)" d="M'+P(-4,0)+"L"+P(-4,10)+"M"+P(-8,6)+"L"+P(-4,10)+"L"+P(0,6)+'"/></svg>'}
const NLI='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 5v6a3 3 0 0 1-3 3H5M9 10l-4 4 4 4"/></svg>';
const cmdH=c=>c==null?"?":c==="A"?"A":c.f?IFA(c.f[0],c.f[1]):AR(c);
const cmdN=c=>c==null?$t("Lücke"):c==="A"?$t("Baustein A"):c.f?$t("{f}, bei Hindernis {f2}",{f:DN4[c.f[0]],f2:DN4[c.f[1]]}):DN4[c];
const robot=(x,y,u,c)=>'<g class="rb"><g transform="translate('+f2(x)+" "+f2(y)+") scale("+f2(u)+')" fill="none" stroke="'+(c||"var(--m-r)")+'" stroke-width=".06" stroke-linecap="round" stroke-linejoin="round"><rect x="-.27" y="-.14" width=".54" height=".4" rx=".13" fill="var(--bg)"/><path d="M0-.14V-.25M-.34 0V.12M.34 0V.12"/><circle cx="0" cy="-.29" r=".045" fill="'+(c||"var(--m-g)")+'" stroke="'+(c||"var(--m-g)")+'" stroke-width=".03"/><path d="M-.11 .03V.07M.11 .03V.07" stroke="'+(c||"var(--m-g)")+'" stroke-width=".1"/></g></g>';
const flag=(x,y,u,c)=>'<g transform="translate('+f2(x)+" "+f2(y)+") scale("+f2(u)+')" fill="none" stroke-width=".06" stroke-linecap="round" stroke-linejoin="round"><path d="M-.16 .29V-.3" stroke="var(--m-r)"/><path d="M-.16-.29L.25-.13L-.16 .04Z" stroke="'+(c||"var(--m-g)")+'" fill="'+(c?"none":"var(--m-gf)")+'"/><path d="M-.3 .3H-.02" stroke="var(--m-r)"/></g>';
// o: at = cells of the robots, tr = walked cells of every robot, err = [cell, direction] of a bump, mini = small picture, solid = walked way as a line
function boardSVG(E,u,o){o=o||{};const{w,h}=E,mn=o.mini,pd=mn?1:3,WW=w*u+2*pd,HH=h*u+2*pd,X=c=>pd+(c%w+.5)*u,Y=c=>pd+((c/w|0)+.5)*u,wall=new Set(E.wall),B="var(--m-b)";let s="";
  for(let c=0;c<w*h;c++){const x=X(c)-u/2,y=Y(c)-u/2,g=u*.05;
    if(wall.has(c)){const q=u*.075,z=u-2*q,a=x+q,b=y+q;
      s+='<rect x="'+f2(a)+'" y="'+f2(b)+'" width="'+f2(z)+'" height="'+f2(z)+'" rx="'+f2(u*.14)+'" fill="var(--m-wf)" stroke="var(--m-w)" stroke-width="'+f2(Math.max(1,u*.03))+'"/>'
        +(mn?"":'<path d="'+[.5,.86,1.22].map(t=>{const lo=Math.max(.14,t-.86),hi=Math.min(.86,t);return"M"+f2(a+lo*z)+" "+f2(b+(t-lo)*z)+"L"+f2(a+hi*z)+" "+f2(b+(t-hi)*z)}).join("")+'" stroke="var(--m-w)" stroke-width="'+f2(Math.max(1,u*.024))+'" opacity=".55" stroke-linecap="round"/>')}
    else s+='<rect x="'+f2(x+g)+'" y="'+f2(y+g)+'" width="'+f2(u-2*g)+'" height="'+f2(u-2*g)+'" rx="'+f2(u*.14)+'" fill="none" stroke="var(--m-c)" stroke-width="'+(mn?.8:1.2)+'"/>'}
  const line=(t,c,dash,cut)=>{const q=t.map(k=>[X(k),Y(k)]),n=q.length;if(cut&&n>1){const a=q[n-2],b=q[n-1];q[n-1]=[a[0]+(b[0]-a[0])*.55,a[1]+(b[1]-a[1])*.55]}
    return'<path d="M'+q.map(k=>f2(k[0])+" "+f2(k[1])).join("L")+'" fill="none" stroke="'+c+'" stroke-width="'+f2(u*(dash?.075:.06))+'" stroke-linejoin="round" stroke-linecap="round"'+(dash?' stroke-dasharray=".1 '+f2(u*.2)+'"':"")+"/>"};
  if(E.way)s+=line(E.way,"var(--m-r)",1,1);
  (o.tr||[]).forEach((t,i)=>{if(t.length>1)s+=line(t,i?B:"var(--m-g)",!E.way&&!o.solid)});
  (E.pts||[]).forEach(q=>{const got=o.tr&&o.tr[0].includes(q);s+='<circle cx="'+f2(X(q))+'" cy="'+f2(Y(q))+'" r="'+f2(u*.17)+'" fill="var(--bg)" stroke="var(--m-g)" stroke-width="'+f2(u*.055)+'"/>'
    +(got?'<path d="M'+f2(X(q)-u*.075)+" "+f2(Y(q))+"l"+f2(u*.055)+" "+f2(u*.06)+"l"+f2(u*.1)+" "+f2(-u*.12)+'" fill="none" stroke="var(--m-g)" stroke-width="'+f2(u*.055)+'" stroke-linecap="round" stroke-linejoin="round"/>':'<circle cx="'+f2(X(q))+'" cy="'+f2(Y(q))+'" r="'+f2(u*.06)+'" fill="var(--m-g)"/>')});
  const at=o.at||E.s;
  // The start stays marked after the robot has left; a robot on a flag leaves room for it
  E.s.forEach((q,i)=>{if(at[i]!==q)s+='<circle cx="'+f2(X(q))+'" cy="'+f2(Y(q))+'" r="'+f2(u*.12)+'" fill="var(--bg)" stroke="'+(i?B:"var(--m-g)")+'" stroke-width="'+f2(u*.05)+'"/>'});
  E.g.forEach((q,i)=>{const on=at.includes(q);s+=flag(X(q)+(on?u*.2:0),Y(q)-(on?u*.12:0),u*(on?.8:1),i?B:"")});
  at.forEach((q,i)=>{const on=E.g.includes(q);s+=robot(X(q)-(on?u*.12:0),Y(q)+(on?u*.08:0),u*(on?.95:1.08),i?B:"")});
  if(o.err){const[c,d]=o.err,a=DV[d],x=X(c)+a[0]*u*.47,y=Y(c)+a[1]*u*.47,t=[-a[1],a[0]],q=(f,g)=>f2(x+a[0]*f*u+t[0]*g*u)+" "+f2(y+a[1]*f*u+t[1]*g*u),l=(dd,k)=>'<path d="'+dd+'" fill="none" stroke="var(--m-e)" stroke-width="'+f2(u*k)+'" stroke-linecap="round"/>';
    s+=l("M"+q(0,-.3)+"L"+q(0,.3),.09)+l("M"+q(-.08,-.36)+"L"+q(-.18,-.46)+"M"+q(-.08,.36)+"L"+q(-.18,.46),.055)}
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+f2(WW)+" "+f2(HH)+'"'+(mn?"":' width="'+f2(WW)+'" height="'+f2(HH)+'"')+">"+s+"</svg>"}
// ---- Pictures of the game types ----
const EXB={w:4,h:4,wall:[0,1,4,7,11,13,15],s:[12],g:[3]},EXT=[[12,8,9,5,6,2,3]];
const EXP={sammeln:[{pts:[8,5,6]},EXT],weg:[{way:EXT[0]},null],zwei:[{wall:[0,3,4,15],s:[8,12],g:[2,6]},[[8,9,5,6,2],[12,13,9,10,6]]]};
// Types that are about the program show pieces of it
const EXK={kasten:[[1,0],[1,0]],luecke:[[1,"?"],["?",0]],wenn:[[{f:[1,0]}]],unter:[["A","A"],["A"]],fehler:[[1,0],["x",1]]};
function partsSVG(T){const u=26,c0=35;let s='<rect x="1" y="1" width="68" height="68" rx="13" fill="none" stroke="var(--m-c)" stroke-width="1.2"/>';
  T.forEach((r,j)=>r.forEach((c,i)=>{const z=c.f?44:u,x=c0+(i-(r.length-1)/2)*(u+5)-z/2,y=c0+(j-(T.length-1)/2)*(u+5)-z/2,bad=c==="x",g=c==="?"||c==="A",k=bad?"var(--m-e)":g?"var(--m-g)":"var(--m-w)";
    s+='<rect x="'+x+'" y="'+y+'" width="'+z+'" height="'+z+'" rx="7" fill="none" stroke="'+k+'" stroke-width="1.6"'+(c==="?"?' stroke-dasharray="4 3"':"")+"/>"
      +(typeof c==="string"?'<text x="'+(x+z/2)+'" y="'+(y+z/2+5.6)+'" font-size="16" font-weight="700" text-anchor="middle" font-family="Geist,sans-serif" fill="'+k+'">'+(bad?"!":c)+"</text>":'<g color="var(--tx)" transform="translate('+(x+z/2-(c.f?17:8.5))+" "+(y+z/2-(c.f?17:8.5))+')">'+(c.f?IFA(c.f[0],c.f[1],34):AR(c,17)).replace("<svg ",'<svg class="in" ')+"</g>")}));
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 70 70">'+s+"</svg>"}
function pic(m,tr){if(EXK[m])return partsSVG(EXK[m]);const[x,t]=EXP[m]||[{},EXT],E={...EXB,...x};return boardSVG(E,17,{mini:1,tr:tr?t:null})}
// Calendar sheet with today's date on the picture of the daily puzzle: the same block in every game, same size and corner.
// s: the finished picture, k: the part of its width that counts as the picture (Wordle has a wider margin)
const calTag=(s,k=1)=>{const[x,y,w,h]=/viewBox="([^"]+)"/.exec(s)[1].split(" ").map(Number),S=Math.max(w,h)*k,f=v=>v.toFixed(3);
  return s.replace(/<\/svg>$/,'<g transform="translate('+f(x+w/2+S*.09)+" "+f(y+h/2-S*.49)+") scale("+f(S*.4/22)+')"><rect width="22" height="22" rx="4" style="fill:#f4f1ea;stroke:#1b1c1e;stroke-width:1"/><path d="M.5 7V4A3.5 3.5 0 0 1 4 .5h14A3.5 3.5 0 0 1 21.5 4v3z" style="fill:#c9b17a;stroke:none"/><text x="11" y="18.5" style="font:700 11px Geist,sans-serif;text-anchor:middle;dominant-baseline:auto;letter-spacing:0;fill:#1b1c1e;stroke:none">'+new Date().getDate()+"</text></g></svg>")};
function mini(m){const h=pic(m,true);return m==="daily"?calTag(h):h}
// Example on the start screen: first the field, then the walked way fades in
const demoSVG=m=>EXK[m]||m==="weg"?pic(m):pic(m).replace("<svg ",'<svg class="dl" ')+pic(m,true).replace("<svg ",'<svg class="dl on" ');
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","weg","sammeln","kasten","wenn","luecke","zwei","unter","fehler"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
// No time limit here: every device has to find the same puzzle
function makeDaily(k){let h=1779033703;for(const ch of"mr-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=MR.generate(m,szOf(m,"mittel"),"mittel","mittel",h>>>0);if(p)p.day=k;return p}
