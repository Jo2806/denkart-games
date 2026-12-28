// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Weichen stellen, bis jedes Paket ankommt"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  fern:{n:$t("Fernweichen"),d:$t("Manche Weichen überspringen eine Linie"),r:$t("Manche Weichen verbinden zwei Linien, zwischen denen noch eine dritte liegt. Die mittlere Linie läuft unter der Karte hindurch und bleibt, wo sie ist.")},
  koppel:{n:$t("Gekoppelt"),d:$t("Weichen mit gleicher Zahl stehen immer gleich"),r:$t("Weichen mit derselben Zahl stehen immer gleich: beide gerade oder beide gekreuzt. Stellst du die eine, stellt sich die andere mit.")},
  firewall:{n:$t("Firewall"),d:$t("Manche Stellen sperren ein Paket"),r:$t("Ein durchgestrichener Buchstabe auf einer Linie ist eine Sperre: Dieses Paket darf dort nicht durch, alle anderen schon.")},
  bruch:{n:$t("Kabelbruch"),d:$t("Wo das Kabel kaputt ist, kommt nichts durch"),r:$t("Es gibt weniger Pakete als Linien. An einer Bruchstelle darf kein Paket vorbei, dort muss also eine leere Leitung liegen.")},
  zwilling:{n:$t("Zwillinge"),d:$t("Gleiche Pakete, gleiche Ziele"),r:$t("Manche Buchstaben gibt es zweimal, als Paket und als Computer. Welches der beiden Pakete an welchem der beiden Computer ankommt, ist egal.")},
  unbekannt:{n:$t("Unbekannt"),d:$t("Bei manchen Paketen fehlt der Name"),r:$t("Bei Paketen mit Fragezeichen fehlt der Name. Oben stehen die Pakete gemischt, die Reihenfolge verrät also nichts. Du findest ihn heraus, wenn du vom Computer aus nach oben verfolgst, woher das Paket kommen muss.")},
  laufzeit:{n:$t("Umwege"),d:$t("Eine Zahl sagt, wie oft ein Paket die Linie wechselt"),r:$t("Die Zahl unter einem Computer sagt, wie oft sein Paket unterwegs die Linie wechselt, also durch eine gekreuzte Weiche läuft.")},
  fehler:{n:$t("Fehlersuche"),d:$t("Alles ist gestellt, aber ein paar Weichen sind falsch"),r:$t("Alle Weichen sind schon gestellt, aber ein paar davon falsch. Wie viele es sind, steht oben rechts. Weichen, die du geändert hast, tragen einen Punkt.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Weichen"),["fern","koppel"]],[$t("Störungen"),["firewall","bruch"]],[$t("Andere Pakete"),["zwilling","unbekannt"]],[$t("Andere Aufgabe"),["laufzeit","fehler"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes: number of lines and of rows with switches
const SZ={klein:{n:$t("Klein"),s:[4,4]},mittel:{n:$t("Mittel##Größe"),s:[5,7]},gross:{n:$t("Groß"),s:[6,9]},mega:{n:$t("Mega"),s:[8,12]}},SZK=["klein","mittel","gross","mega"];
const szOf=(m,z)=>SZ[z].s,dimTx=p=>$t("{n} Linien",{n:p.n});
// Examples for the start screen, the list and the help: small fixed puzzles
const EXS={classic:5,fern:4,koppel:3,firewall:3,bruch:2,zwilling:3,unbekannt:6,laufzeit:8,fehler:7},EXP={};
function exP(m){if(m==="daily")m=dType(dKey());if(!EXP[m])EXP[m]=PK.generate(m,[4,4],"bild",EXS[m]);return EXP[m]}
// ---- State ----
// One entry per switch: null open, 0 straight, 1 crossed
const newSt=p=>p.st0?p.st0.slice():p.sw.map(()=>null),AB="ABCDEFGH";
// What is known on the lines. v: packet on every wire, first from above, then from the computers and the stations (9 = empty line).
// bs, bg: stations and computers that a wrong packet has reached, bc: computers with a wrong number (Umwege), ok: computers with the right packet
function known(p,st){const N=p.sw.length,F=[],B=[],top=p.at[0],end=p.at[p.R];
  top.forEach((w,l)=>{if(!p.hid.includes(l))F[w]=p.kind[l]});end.forEach((w,l)=>{B[w]=p.goal[l]});
  const x=i=>{const[a,b]=p.sw[i].in,[c,d]=p.sw[i].out;return st[i]?[[a,d],[b,c]]:[[a,c],[b,d]]};
  // The switches stand in the order of the rows, so one pass in each direction is enough
  for(let i=0;i<N;i++)if(st[i]!=null)for(const[a,c]of x(i))if(F[a]!=null)F[c]=F[a];
  for(let i=N;i--;)if(st[i]!=null)for(const[a,c]of x(i))if(B[c]!=null)B[a]=B[c];
  const v=p.W.map((_,w)=>F[w]),has=(w,k)=>{if(v[w]==null)v[w]=k};
  end.forEach((w,l)=>has(w,p.goal[l]));for(const w in p.marks)if(!p.marks[w].not)has(w,p.marks[w].k);
  for(let i=0;i<N;i++)if(st[i]!=null)for(const[a,c]of x(i))if(v[a]!=null)has(c,v[a]);
  for(let i=N;i--;)if(st[i]!=null)for(const[a,c]of x(i))if(v[c]!=null)has(a,v[c]);
  const bs=new Set(),bg=new Set(),bc=new Set(),ok=new Set();
  for(const w in p.marks){const m=p.marks[w],k=F[w]!=null?F[w]:B[w];if(k!=null&&(k===m.k)===!!m.not)bs.add(+w)}
  end.forEach((w,l)=>{if(F[w]!=null)(F[w]===p.goal[l]?ok:bg).add(l)});
  // Umwege: how often the packet of a computer changes its line, once its whole way is known
  if(p.cnt)end.forEach((w,l)=>{if(!ok.has(l))return;let c=w,n=0;for(let i=N;i--;){const z=p.sw[i].out.indexOf(c);if(z>=0){n+=st[i];c=p.sw[i].in[st[i]?1-z:z]}}if(n!==p.cnt[p.goal[l]])bc.add(l)});
  return{v,bs,bg,bc,ok}}
// ---- Drawing ----
const f1=x=>+x.toFixed(2),pkS=(a,b,y0,y1)=>{const k=(y1-y0)*.5;return"C"+f1(a)+" "+f1(y0+k)+" "+f1(b)+" "+f1(y1-k)+" "+f1(b)+" "+f1(y1)};
const kC=k=>k==null||k===9?"kg":"k"+k;
const PT=(d,k,w,e="")=>'<path class="pl '+kC(k)+'" d="'+d+'" stroke-width="'+f1(w)+'"'+e+"/>";
// Measures for a board of W x H px: sx, rh = distance of the lines and rows, R = radius of a sender, hb = half the height of a card
function layP(p,W,H,mini){const R=mini?4.6:Math.max(9,Math.min(16,W/p.n*.35,H*.034)),T=2*R+(mini?4:14),B=(mini?5:9)+R*2.1+(p.cnt?mini?0:R*1.55:0),rh=(H-T-B)/p.R,sx=W/p.n;
  return{W,H,R,T,B,rh,sx,hb:rh*(mini?.36:.33),lw:mini?2.4:p.n>6?3.4:4.2,pad:Math.min(15,sx*.2),X:l=>(l+.5)*sx,Y:r=>T+r*rh}}
// The way of the packet that starts on line l
function wayOf(p,st,L,l){let c=l,d="M"+f1(L.X(l))+" "+f1(L.T-4);for(let r=0;r<p.R;r++){const j=p.sw.findIndex(q=>q.r===r&&(q.i===c||q.j===c));if(j<0||!st[j]){d+="V"+f1(L.Y(r+1));continue}
  const e=p.sw[j].i===c?p.sw[j].j:p.sw[j].i,y=L.Y(r+.5);d+="V"+f1(y-L.hb)+pkS(L.X(c),L.X(e),y-L.hb,y+L.hb)+"V"+f1(L.Y(r+1));c=e}return{d:d+"V"+f1(L.Y(p.R)+14),k:p.kind[l],to:c}}
const pack=(d,k,s,e="")=>[["pb",s*1.24],["pl "+kC(k),s],["pw",s*.44]].map(([c,w])=>'<path class="'+c+'" d="'+d+'" pathLength="1" stroke-dasharray="0.0001 2" stroke-width="'+f1(w)+'"'+e+"/>").join("");
// Sign on a line: a letter = this packet passes here, struck through = it must not (Firewall), a break = nothing passes (Kabelbruch)
function signS(m,x,y,r,bad){const c='<circle class="sb'+(bad?" bad":"")+'" cx="'+f1(x)+'" cy="'+f1(y)+'" r="'+f1(r+2)+'"/>',tx=(k,z)=>'<text class="'+k+'" x="'+f1(x)+'" y="'+f1(y+r*.06)+'" font-size="'+f1(z)+'">'+AB[m.k]+"</text>";
  if(m.k===9)return c+'<path class="'+(bad?"rw":"rs")+'" stroke-width="'+f1(r*.24)+'" d="M'+f1(x-r*.8)+" "+f1(y+r*.02)+"l"+f1(r*1.6)+" "+f1(-r*.62)+"M"+f1(x-r*.8)+" "+f1(y+r*.6)+"l"+f1(r*1.6)+" "+f1(-r*.62)+'"/>';
  if(m.not){const q=r*.7;return c+'<circle class="'+(bad?"rw":"rs")+'" cx="'+f1(x)+'" cy="'+f1(y)+'" r="'+f1(r)+'" stroke-width="1.8"/>'+'<path class="'+(bad?"rw":"rs")+'" stroke-width="1.8" d="M'+f1(x-q)+" "+f1(y+q)+"L"+f1(x+q)+" "+f1(y-q)+'"/>'+tx(bad?"tw no":"tt no",r*1.25)}
  return c+'<circle class="'+(bad?"rw":"sr "+kC(m.k))+'" cx="'+f1(x)+'" cy="'+f1(y)+'" r="'+f1(r)+'" stroke-width="1.8"/>'+tx(bad?"tw":"tc "+kC(m.k),r*1.25)}
// st: state per switch. opt: W, H = size in px, mini (list), won, err, hin: sets of switches (wrong, just set by a hint), anim (start screen: packets run once),
// val: what is known, ch: wires whose colour is just changing, an: switches that are just moving, now: time for both, run: share of the way the packets have done after the end
const FLIP=300,CROSS=260,GROW=170; // milliseconds: turning a card, crossing the lines, colour running along one piece of line
const ease=t=>t<.5?4*t*t*t:1-(2-2*t)**3/2,cl01=t=>Math.max(0,Math.min(1,t));
function boardSVG(p,st,opt){opt=opt||{};const mini=opt.mini,L=layP(p,opt.W,opt.H,mini),{W,H,R,T,rh,sx,hb,lw,pad,X,Y}=L,K=opt.val||known(p,st),val=K.v,ch=opt.ch||{},an=opt.an||{},now=opt.now||0,has=(q,i)=>q&&q.has(i);let s="",top="";
  const col=w=>{const c=ch[w];return c&&now<c.t?c.old:val[w]};
  const line=(d,k,w=1)=>PT(d,k,k==null||k===9?lw*.6*w:lw*w,k===9&&!mini?' stroke-dasharray=".1 7"':"");
  // Lines between the cards
  p.W.forEach((w,i)=>{const x=f1(X(w.l)),y0=w.a?Y(w.a-.5)+hb:T-4,y1=w.b<p.R?Y(w.b+.5)-hb:Y(p.R)+(mini?3:9),c=ch[i],g=c?cl01((now-c.t)/GROW/Math.max(1,(w.b-w.a)*.6+.5)):1,D=(a,b)=>"M"+x+" "+f1(a)+"V"+f1(b);
    if(g>=1){s+=line(D(y0,y1),val[i]);return}
    const m=c.down?y0+(y1-y0)*g:y1-(y1-y0)*g;s+=c.down?line(D(m,y1),c.old):line(D(y0,m),c.old);if(g>0)s+=c.down?line(D(y0,m),val[i]):line(D(m,y1),val[i])});
  // Cards
  p.sw.forEach((q,i)=>{const x0=X(q.i),x1=X(q.j),x=(x0+x1)/2,y=Y(q.r+.5),w=x1-x0+2*pad,a=an[i];let sh=st[i],z=1,sc=1;
    if(a&&a.from!=null&&a.to!=null){const t=cl01((now-a.t)/CROSS);sh=a.from+(a.to-a.from)*ease(t);sc=1+.05*Math.sin(Math.PI*t)}
    else if(a){const t=cl01((now-a.t)/FLIP),e=ease(t);z=Math.max(.02,Math.abs(Math.cos(Math.PI*e)));sc=1+.06*Math.sin(Math.PI*t);if(e<.5)sh=a.from}
    let h='<rect class="cd'+(z<1?" tn":"")+'" x="'+f1(x-w/2)+'" y="'+f1(y-hb)+'" width="'+f1(w)+'" height="'+f1(2*hb)+'" rx="'+f1(Math.min(10,hb*.5))+'"/>';
    if(sh==null)h+='<text class="qm" x="'+f1(x)+'" y="'+f1(y+hb*.05)+'" font-size="'+f1(hb*1.25)+'">?</text>';
    else{const u=sh>.5,[c,d]=u?[q.out[1],q.out[0]]:q.out,one=(xa,xb,wi,wo,over)=>{const D="M"+f1(xa)+" "+f1(y-hb)+pkS(xa,xb,y-hb,y+hb),k0=col(wi),k1=col(wo);
        let r=over&&sh>.04?'<path class="cg" d="'+D+'" stroke-width="'+f1(lw*2.3)+'"/>':"";r+=line(D,k0!=null?k0:k1);
        if(k0!=null&&k1!=null&&k0!==k1&&!mini)r+='<path class="pl '+kC(k1)+'" d="'+D+'" pathLength="1" stroke-dasharray="0 .5 .5 1" stroke-linecap="butt" stroke-width="'+f1(lw)+'"/>';return r};
      h+=one(x1,x1+(x0-x1)*sh,q.in[1],d)+one(x0,x0+(x1-x0)*sh,q.in[0],c,1)}
    if(a)h='<g transform="translate('+f1(x)+" "+f1(y)+") scale("+f1(z*sc)+" "+f1(sc)+") translate("+f1(-x)+" "+f1(-y)+')">'+h+"</g>";
    // Contacts where the lines go in and out
    if(!mini&&z===1)for(const px of[x0,x1])for(const g of[-1,1])h+='<circle class="ct" cx="'+f1(px)+'" cy="'+f1(y+g*hb*sc)+'" r="'+f1(Math.min(3.4,lw*.8,hb*.3))+'"/>';
    if(p.grp){const g=p.grp.findIndex(o=>o.includes(i)),r=mini?5.5:Math.min(9,hb*.78);if(g>=0)h+='<circle class="gb" cx="'+f1(x-w/2)+'" cy="'+f1(y)+'" r="'+f1(r)+'"/><text class="gt" x="'+f1(x-w/2)+'" y="'+f1(y+r*.08)+'" font-size="'+f1(r*1.35)+'">'+(g+1)+"</text>"}
    if(p.st0&&!mini&&st[i]!==p.st0[i])h+='<circle class="mv" cx="'+f1(x+w/2-6)+'" cy="'+f1(y-hb+6)+'" r="2.8"/>';
    for(const[o,c]of[[opt.hin,"phi"],[opt.err,"per"]])if(has(o,i))h+='<rect class="'+c+'" x="'+f1(x-w/2)+'" y="'+f1(y-hb)+'" width="'+f1(w)+'" height="'+f1(2*hb)+'" rx="'+f1(Math.min(10,hb*.5))+'"/>';
    s+=h});
  // Signs on the lines; where a line runs under a long card they stand beside it
  for(const w in p.marks){const q=p.W[w],m=p.marks[w];if(mini&&!m.not&&m.k!==9)continue;const mid=(q.a+q.b)/2,far=p.sw.some(o=>o.j-o.i>1&&o.i+1===q.l&&o.r>=q.a&&o.r<q.b);
    s+=signS(m,X(q.l),Y(far?q.a:mid),mini?5:Math.min(10,Math.max(6.4,rh*.19)),K.bs.has(+w))}
  // Senders and computers
  const run=opt.run,hit=j=>run==null||run*1.15-j*.05>=1;
  if(run!=null)p.kind.forEach((k,l)=>{const t=cl01(run*1.15-l*.05);if(k===9||t<=0||t>=1)return;const e=t<.5?2*t*t:1-(2-2*t)**2/2;top+=pack(wayOf(p,st,L,l).d,k,R*1.12,' stroke-dashoffset="'+-e.toFixed(4)+'"')});
  if(opt.anim)p.kind.forEach((k,l)=>{if(k!==9)top+='<g class="run" style="--w:'+(.35+l*.12).toFixed(2)+'s">'+pack(wayOf(p,st,L,l).d,k,R*1.12)+"</g>"});
  const land=new Map();if(run!=null)p.kind.forEach((k,l)=>land.set(wayOf(p,st,L,l).to,l));
  for(let l=0;l<p.n;l++){const x=X(l),y=R+(mini?1:3),hd=p.hid.includes(l),k=hd&&val[p.at[0][l]]==null?null:hd?val[p.at[0][l]]:p.kind[l],g=p.goal[l],w=R*2.25,h=R*1.55,yc=Y(p.R)+(mini?3:8);
    if(k===9)s+='<circle class="ne" cx="'+f1(x)+'" cy="'+f1(y)+'" r="'+f1(R-1)+'"/>';
    else if(hd&&!(opt.won&&!mini))s+='<circle class="'+(k==null?"nq":"sr "+kC(k))+'" cx="'+f1(x)+'" cy="'+f1(y)+'" r="'+f1(R-1)+'" stroke-width="'+(mini?1.4:2)+'"/>'+(mini&&k!=null?"":'<text class="'+(k==null?"gt":"tc "+kC(k))+'" x="'+f1(x)+'" y="'+f1(y+R*.06)+'" font-size="'+f1(R*(mini?1.6:1.1))+'">'+(k==null?"?":AB[k])+"</text>");
    else s+='<circle class="nd '+kC(k)+'" cx="'+f1(x)+'" cy="'+f1(y)+'" r="'+f1(R)+'"/>'+(mini?"":'<text class="ton" x="'+f1(x)+'" y="'+f1(y+R*.06)+'" font-size="'+f1(R*1.1)+'">'+AB[k]+"</text>");
    const bad=K.bg.has(l),lit=g!==9&&!mini&&opt.won&&hit(land.get(l)||0);
    if(g===9){s+='<rect class="ne" x="'+f1(x-w/2+1)+'" y="'+f1(yc)+'" width="'+f1(w-2)+'" height="'+f1(h)+'" rx="'+f1(R*.3)+'"/>';if(bad)s+='<rect class="per" x="'+f1(x-w/2)+'" y="'+f1(yc)+'" width="'+f1(w)+'" height="'+f1(h)+'" rx="'+f1(R*.3)+'"/>';continue}
    s+='<g class="'+(bad?"ke":kC(g))+'"><rect class="pc'+(lit?" lit":"")+'" x="'+f1(x-w/2)+'" y="'+f1(yc)+'" width="'+f1(w)+'" height="'+f1(h)+'" rx="'+f1(R*.3)+'" stroke-width="'+(mini?1.5:bad?2.8:2)+'"/><path class="pl" stroke-width="'+(mini?1.5:2.2)+'" d="M'+f1(x-R*.6)+" "+f1(yc+h+R*.42)+"h"+f1(R*1.2)+'"/></g>'
      +(mini?"":'<text class="'+(lit?"ton":"tc "+kC(g))+'" x="'+f1(x)+'" y="'+f1(yc+h*.54)+'" font-size="'+f1(R*1.02)+'">'+AB[g]+"</text>");
    if(p.cnt&&!mini)s+='<text class="'+(K.bc.has(l)?"te":K.ok.has(l)?"td":"tt")+'" x="'+f1(x)+'" y="'+f1(yc+h+R*1.45)+'" font-size="'+f1(Math.max(12,R*1.02))+'">'+p.cnt[g]+"×</text>"}
  if(mini&&p.cnt)top+='<text class="tb" x="'+W/2+'" y="'+H/2+'" font-size="21">2×</text>';
  if(mini&&p.st0)p.sw.forEach((q,i)=>{if(p.st0[i]!==p.sv[i])top+='<circle class="rs" stroke-width="2" cx="'+f1((X(q.i)+X(q.j))/2)+'" cy="'+f1(Y(q.r+.5))+'" r="8"/>'});
  const m=mini?7:0;return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+-m+" "+-m+" "+f1(W+2*m)+" "+f1(H+2*m)+'" class="pk'+(mini?" mini":"")+'">'+(mini?'<rect class="mbg" x="'+-m+'" y="'+-m+'" width="'+(W+2*m)+'" height="'+(H+2*m)+'" rx="8"/>':"")+s+top+"</svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","koppel","firewall","unbekannt","fern","fehler","zwilling","bruch","laufzeit"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"pk-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=PK.generate(m,szOf(m,"mittel"),"mittel",h>>>0);if(p)p.day=k;return p}
