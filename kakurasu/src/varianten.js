// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help. {g} = "Gold", in Kontrast "Schwarz"
// The rules of the types in the group "Extrem" are combined in MIX (kakurasu-core.js); has(m, r) asks for them
const has=GW.has,MD={
  classic:{n:$t("Klassisch"),d:$t("Gewichte setzen, bis alle Summen stimmen"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  eigen:{n:$t("Freie Gewichte"),d:$t("Am Rand stehen Gewichte von 1 bis 12"),r:$t("Am Rand stehen nicht die Zahlen der Reihe nach, sondern beliebige Gewichte von 1 bis 12. Auf jeder Seite kommt jedes Gewicht höchstens einmal vor.")},
  gegen:{n:$t("Gegengewichte"),d:$t("Manche Gewichte ziehen etwas ab"),r:$t("Die blauen Ballons am Rand haben ein Minus. Ein Gewicht in ihrer Zeile oder Spalte zieht so viel ab, wie auf dem Ballon steht. Summen können deshalb auch 0 oder kleiner sein. Ein gestrichelter Ring heißt: Im Moment zählt es zu viel, aber das lässt sich noch ausgleichen.")},
  verdeckt:{n:$t("Verdeckte Summen"),d:$t("Einige Summen am Rand fehlen"),r:$t("Ringe mit Fragezeichen verraten ihre Summe nicht. Die übrigen Summen reichen für genau eine Lösung.")},
  geheim:{n:$t("Geheime Gewichte"),d:$t("Gemischt, und einige musst du herausfinden"),r:$t("Am Rand stehen die Zahlen ab 1 in gemischter Reihenfolge, jede einmal. Einige fehlen. Tippe auf ein Fragezeichen, um deine Zahl einzutragen. Der Ring zählt nur Gewichte, deren Zahl schon dasteht.")},
  schwer:{n:$t("Doppelt schwer"),d:$t("Felder mit ×2 zählen doppelt"),r:$t("Auf einem Platz mit ×2 zählt ein Gewicht doppelt, in der Zeile und in der Spalte.")},
  abstand:{n:$t("Abstand"),d:$t("Gewichte berühren sich nicht an der Seite"),r:$t("Zwei Gewichte liegen nie direkt nebeneinander oder übereinander. Schräg dürfen sie sich berühren.")},
  stapel:{n:$t("Stapel"),d:$t("Bis zu zwei Gewichte auf einem Feld"),r:$t("Auf jedem Platz liegen kein, ein oder zwei Gewichte. Zwei Gewichte zählen doppelt. Tippe noch einmal auf ein Gewicht, um ein zweites daraufzulegen.")},
  farben:{n:$t("Zwei Farben"),d:$t("{g} und Violett haben eigene Summen"),r:$t("Es gibt zwei Sorten von Gewichten. {g} und Violett werden getrennt gezählt: Außen steht die Summe für Violett, innen die für {g}.")},
  geheimlast:{n:$t("Geheimlast"),d:$t("Kombination aus Geheime Gewichte und Doppelt schwer"),r:$t("Am Rand stehen die Zahlen ab 1 in gemischter Reihenfolge, jede einmal. Einige fehlen. Tippe auf ein Fragezeichen, um deine Zahl einzutragen. Der Ring zählt nur Gewichte, deren Zahl schon dasteht. Auf einem Platz mit ×2 zählt ein Gewicht doppelt, in der Zeile und in der Spalte.")},
  gegenlast:{n:$t("Gegenlast"),d:$t("Kombination aus Freie Gewichte, Gegengewichte und Doppelt schwer"),r:$t("Am Rand stehen nicht die Zahlen der Reihe nach, sondern beliebige Gewichte von 1 bis 12. Auf jeder Seite kommt jedes Gewicht höchstens einmal vor. Die blauen Ballons am Rand haben ein Minus. Ein Gewicht in ihrer Zeile oder Spalte zieht so viel ab, wie auf dem Ballon steht. Summen können deshalb auch 0 oder kleiner sein. Ein gestrichelter Ring heißt: Im Moment zählt es zu viel, aber das lässt sich noch ausgleichen. Auf einem Platz mit ×2 zählt ein Gewicht doppelt, in der Zeile und in der Spalte.")},
  turmlast:{n:$t("Turmlast"),d:$t("Kombination aus Stapel und Doppelt schwer"),r:$t("Auf jedem Platz liegen kein, ein oder zwei Gewichte. Zwei Gewichte zählen doppelt. Tippe noch einmal auf ein Gewicht, um ein zweites daraufzulegen. Auf einem Platz mit ×2 zählt ein Gewicht doppelt, in der Zeile und in der Spalte. Zwei Gewichte auf ×2 zählen also vierfach.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Gewichte"),["eigen","gegen"]],[$t("Fehlende Angaben"),["verdeckt","geheim"]],[$t("Neue Regeln"),["schwer","abstand"]],[$t("Ganz anders"),["stapel","farben"]],[$t("Extrem"),["geheimlast","gegenlast","turmlast"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein"),w:5,h:5},mittel:{n:$t("Mittel##Größe"),w:6,h:6},gross:{n:$t("Groß"),w:8,h:8},mega:{n:$t("Mega"),w:10,h:10}},SZK=["klein","mittel","gross","mega"];
// Stapel has smaller boards: with three values per place the sums of a large one are not enough for a single solution
const SZX={stapel:{klein:[4,4],mittel:[5,5],gross:[6,6],mega:[7,7]}};SZX.turmlast=SZX.stapel;
const szOf=(m,z)=>SZX[m]&&SZX[m][z]||[SZ[z].w,SZ[z].h],dimTx=p=>p.size[0]+"×"+p.size[1];
// ---- State ----
// One number per place: 0 open, 1 cross (stays empty), 2 weight, 3 two weights (Stapel), 4 blue weight (Zwei Farben).
// Behind the places follow the weights the player has entered in Geheime Gewichte: first the columns, then the rows (0 = none)
const solSt=p=>p.sol.map(v=>v?p.mode==="farben"&&v===2?4:v+1:0),isW=v=>v>1,valOf=v=>v===4?2:v>1?v-1:0;
// Line i (first the rows, then the columns) as the player sees it: c cells, w weights (null = not known yet), s sum, k = weight is one to find
function lineOf(p,i,st){const[w,h]=p.size,row=i<h,c=Array.from({length:row?w:h},(_,j)=>row?i*w+j:j*w+i-h),H=(row?p.hc:p.hr)||[],W=row?p.cw:p.rw,o=w*h+(row?0:w);
  return{c,w:W.map((x,j)=>{const v=H.includes(j)?st[o+j]||null:x;return v&&p.mul&&p.mul.includes(c[j])?2*v:v}),s:row?p.rs[i]:p.cs[i-h],s2:p.rs2?row?p.rs2[i]:p.cs2[i-h]:null}}
// What lies in a line: a sum (k = 4: only blue, 2: only gold), u = a weight without a known number is among them
function sumOf(l,st,k){let a=0,u=false;l.c.forEach((c,j)=>{if(!isW(st[c])||k&&st[c]!==k)return;if(l.w[j]==null)u=true;else a+=l.w[j]*(k?1:valOf(st[c]))});return{a,u}}
// ---- Drawing ----
// Everything in units of a place. The places begin at EL (space for the weights at the edge), then follow the rings
const EL=.95,erOf=p=>p.mode==="farben"?1.78:1,dimOf=p=>[p.size[0]+EL+erOf(p),p.size[1]+EL+erOf(p)];
const gf=x=>(+x).toFixed(3),gt=(x,y,t,s,c)=>'<text class="gwt" x="'+gf(x)+'" y="'+gf(y+s*.355)+'" font-size="'+gf(s)+'" fill="'+c+'">'+t+"</text>";
// Cross on a place that stays empty, larger since 2026-12-27 (Jo)
const G_X='<path d="M-.14-.14L.14 .14M.14-.14L-.14 .14" fill="none" stroke="var(--gwx)" stroke-width=".06" stroke-linecap="round"/>';
// Plate: a round weight with a hole; those of the second color (Zwei Farben) have a notch on both sides, so the colour is not the only difference
const plate=(col,s=1)=>{const r=.36*s;return'<circle r="'+gf(r)+'" fill="'+col+'"/><circle r="'+gf(r*.72)+'" fill="none" stroke="var(--gwk)" stroke-width=".03" opacity=".5"/><circle r="'+gf(r*.27)+'" fill="var(--gwb)"/>'};
const notch='<path d="M-.36 0H-.12M.12 0H.36" stroke="var(--gwb)" stroke-width=".05"/>';
function weightS(v,o={}){const c=o.err?"var(--gwe)":v===4?"var(--gwv)":o.two?"var(--gwa)":o.won?"var(--gwg)":"var(--gw1)";
  return v===3?'<g transform="translate(.1 .1)">'+plate(c,.8)+'</g><circle cx="-.1" cy="-.1" r=".34" fill="var(--gwb)"/><g transform="translate(-.1 -.1)">'+plate(c,.8)+"</g>":plate(c,o.s||1)+(v===4&&!o.mini?notch:"")}
// Weight at the edge, larger the more it weighs: steel with a brass handle and edge (Jo, 2026-12-26); negative ones are balloons.
// The shine is a layer of its own (gradient #gwsh in the page), not in Kontrast. t: number or null (still to find), own: entered by the player
function iron(t,mx,o={}){const a=Math.abs(t||mx*.6)/mx,on=o.on,c=on?"var(--gwf)":"var(--gwl)",q=t==null,neg=t<0,h=neg?.34+.2*a:.36+.2*a,w=neg?.3+.24*a:.3+.16*a,y=.36,F=mx>9?.29:.32;
  const d='d="M'+gf(-w*.74)+" "+gf(y-h)+"H"+gf(w*.74)+"L"+gf(w*.92)+" "+gf(y)+"H"+gf(-w*.92)+'Z"',b='fill="none" stroke="var(--gw1)"';
  return(neg?'<ellipse cy="'+gf(y-h/2-.02)+'" rx="'+gf(w*.8)+'" ry="'+gf(h*.68)+'" fill="none" stroke="'+(on?"var(--gwf)":"var(--gw2)")+'" stroke-width="'+(on?.055:.035)+'"/><path d="M0 '+gf(y+h*.18)+'v.1" stroke="var(--gw2)" stroke-width=".035"/>'
    :'<path d="M'+gf(-w*.26)+" "+gf(y-h)+"v-.05q0-.06 .06-.06h"+gf(w*.52-.12)+'q.06 0 .06 .06v.05" '+b+' stroke-width=".045"/><path '+d+' fill="'+(q?"none":"var(--gww)")+'" stroke="'+c+'" stroke-width="'+(on?.05:.022)+'" stroke-linejoin="round"'+(q?' stroke-dasharray=".07 .06"/>':'/><path class="gsh" '+d+' fill="url(#gwsh)"/><path d="M'+gf(-w*.72)+" "+gf(y-h+.02)+"H"+gf(w*.72)+'" '+b+' stroke-width=".04"/>'))
    +gt(0,neg?y-h/2-.02:.375-h/2,q?"?":(neg?"−":"")+Math.abs(t),q?.3:F,o.err?"var(--gwe)":q||o.own?"var(--gwg)":neg?"var(--gw2)":"var(--gwt)")}
// Sum in a ring that fills up: the arc is exactly the share cur / s, from the top clockwise (Jo, 2026-12-26). It is drawn as an arc with
// straight ends, because round ends and dashes make it longer. cur: what lies there, u: there is a weight without a number,
// bad: too much. More than s although negative weights can still bring it down: the whole ring, dashed.
// Below the sum stands small what is still missing, or with a plus what is too much (Jo, 2026-12-26); not before the first weight.
// nd: without this number (setting of the game). tint: ring and number always in the color of their weights (Zwei Farben; Jo, 2026-12-27);
// a reached sum is then a full ring on a ground of its color
const RR=.4,arcS=(q,c,w)=>{const a=2*Math.PI*q;return'<path class="ga" d="M0 '+-RR+"A"+RR+" "+RR+" 0 "+(q>.5?1:0)+" 1 "+(RR*Math.sin(a)).toFixed(4)+" "+(-RR*Math.cos(a)).toFixed(4)+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>'};
function ring(cur,s,o={}){const col=o.col||"var(--gwg)",sel=o.sel?'<circle r=".47" fill="none" stroke="var(--gwf)" stroke-width=".05"/>':"",ci=(c,w,x)=>'<circle r="'+RR+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"'+(x||"")+"/>";
  if(s==null)return ci("var(--gwr)",.04,' stroke-dasharray=".09 .08"')+gt(0,0,"?",.34,"var(--gwl)");
  const ok=cur===s&&!o.u,bad=o.bad,q=s?cur/s:0,n=String(s).replace("-","−"),d=o.nd||!cur||cur===s||o.u?"":cur<s?s-cur:"+"+(cur-s);
  return sel+(o.tint&&!bad?(ok?'<circle r="'+RR+'" fill="'+col+'" opacity=".2"/>':"")+ci(col,.05,' opacity=".4"'):ci("var(--gwr)",.055))+(bad?ci("var(--gwe)",.07):ok?ci(col,.085):q>1?ci(col,.07,' stroke-dasharray=".1 .1094"'):q===1?ci(col,.055):q>0?arcS(q,col,.07):"")+gt(0,d?-.085:0,n,n.length>2?.29:d?.34:.37,bad?"var(--gwe)":ok||o.tint?col:"var(--gwt)")+(d?gt(0,.2,d,.24,bad?"var(--gwe)":"var(--gwd)").replace('class="gwt"','class="gwt gd"'):"")}
// Can no weight make the sum smaller again? Only then too much is really too much
const tooMuch=(l,a,s)=>s!=null&&a>s&&!l.w.some(x=>x<0);
// st: state. opt: u = px per place, won, err / hin: sets of places (wrong, just set by a hint; behind the places the entered weights),
// foc {r,c}: row and column under the finger, sel {i,k}: line whose sum was tapped
function boardSVG(p,st,opt){opt=opt||{};const u=opt.u||40,[w,h]=p.size,n=w*h,[W,H]=dimOf(p),two=p.mode==="farben",inS=(q,c)=>q&&q.has(c),mx=Math.max(...p.cw.map(Math.abs),...p.rw.map(Math.abs)),sel=opt.sel||{},foc=opt.foc||{};let s="",e="";
  const at=(x,y,t)=>'<g transform="translate('+gf(x)+" "+gf(y)+')">'+t+"</g>";
  s+='<rect x="'+EL+'" y="'+EL+'" width="'+w+'" height="'+h+'" rx=".28" fill="none" stroke="var(--gwq)" stroke-width=".04"/>';
  if(sel.i!=null){const r=sel.i<h;s+='<rect x="'+gf(EL+(r?.03:sel.i-h+.04))+'" y="'+gf(EL+(r?sel.i+.04:.03))+'" width="'+(r?w-.06:.92)+'" height="'+(r?.92:h-.06)+'" rx=".46" fill="none" stroke="var(--gwf)" stroke-width=".04"/>'}
  for(let i=0;i<n;i++){const x=EL+i%w+.5,y=EL+(i/w|0)+.5,v=st[i],m2=p.mul&&p.mul.includes(i),tch=p.mode==="abstand"&&isW(v)&&GW.near(st.slice(0,n).map(isW),w,n,i);
    let t=isW(v)?weightS(v,{won:opt.won,err:tch,two}):v===1&&!opt.won?G_X:'<circle r=".11" fill="none" stroke="var(--gwo)" stroke-width=".04"/>';
    if(m2)t='<circle r=".45" fill="none" stroke="var(--gwg)" stroke-width=".035" stroke-dasharray=".1 .076"/>'+t+'<g transform="translate(.33 .35)"><rect x="-.19" y="-.14" width=".38" height=".28" rx=".09" fill="var(--gwb)"/>'+gt(0,0,"×2",.27,"var(--gwg)")+"</g>";
    if(inS(opt.hin,i))t+='<rect class="ahi" x="-.45" y="-.45" width=".9" height=".9" rx=".2" stroke-width=".05"/>';if(inS(opt.err,i))t+='<rect class="aer" x="-.45" y="-.45" width=".9" height=".9" rx=".2" stroke-width=".055"/>';s+=at(x,y,t)}
  // Edge: every item stands in a group of its own, so stick() can keep it in view on the enlarged board
  const ei=(sd,i,x,y,t)=>{e+='<g class="ei" data-s="'+sd+'" data-i="'+i+'" transform="translate('+gf(x)+" "+gf(y)+')">'+t+"</g>"};
  const wt=(H,j,x,o)=>{const k=H&&H.includes(j);return k&&!opt.won?st[o+j]||null:x};
  const band=(sd,x,y,a,b)=>{e+='<rect class="eb" data-s="'+sd+'" x="'+gf(x)+'" y="'+gf(y)+'" width="'+gf(a)+'" height="'+gf(b)+'" fill="none"/>'},er=erOf(p);
  band("l",0,0,EL,H);band("r",EL+w,0,er,H);
  for(let r=0;r<h;r++){ei("l",r,.45,EL+r+.44,iron(wt(p.hr,r,p.rw[r],n+w),mx,{on:foc.r===r||sel.i>=h,own:p.hr&&p.hr.includes(r),err:inS(opt.err,n+w+r)}))}
  const sums=(i)=>{const l=lineOf(p,i,st),f=(k,s,col)=>{const q=sumOf(l,st,k);return ring(q.a,s,{nd:opt.nd,tint:two,u:q.u&&!opt.won,col,bad:tooMuch(l,q.a,s),sel:sel.i===i&&(sel.k||0)===k})};
    return two?[f(2,l.s,"var(--gwa)"),f(4,l.s2,"var(--gwv)")]:[opt.won&&l.s!=null?ring(l.s,l.s):f(0,l.s)]},z=two?.86:.96;
  for(let r=0;r<h;r++)sums(r).forEach((t,k)=>ei("r"+(k||""),r,EL+w+.55+.82*k,EL+r+.5,'<g transform="scale('+z+')">'+t+"</g>"));
  band("t",0,0,W,EL);band("b",0,EL+h,W,er);
  for(let c=0;c<w;c++){ei("t",c,EL+c+.5,.5,iron(wt(p.hc,c,p.cw[c],n),mx,{on:foc.c===c||sel.i<h,own:p.hc&&p.hc.includes(c),err:inS(opt.err,n+c)}));
    sums(h+c).forEach((t,k)=>ei("b"+(k||""),c,EL+c+.5,EL+h+.55+.82*k,'<g transform="scale('+z+')">'+t+"</g>"))}
  for(const q of["tl","tr","bl","br"])band(q,q[1]==="l"?0:EL+w,q[0]==="t"?0:EL+h,q[1]==="l"?EL:er,q[0]==="t"?EL:er);
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(W*u).toFixed(1)+" "+(H*u).toFixed(1)+'" class="gw"><g id="gwz" transform="scale('+u+')">'+s+e+"</g></svg>"}
// Small pictures of the types, for the list, the start screen (anim: one weight after another) and the high scores
function miniSVG(k,anim){if(k==="daily")k=dType(dKey());const V="var(--gwt)",Y="var(--gwg)",B="var(--gw2)",D="var(--gwl)";let n=3,g=[1,0,1,0,1,1,1,1,0],mul=[],tp=null,lf=null,rt=null,bt=null;
  if(k==="classic"||k==="schwer"){n=4;g=[0,1,1,0,1,0,1,1,0,0,1,0,1,1,0,1];if(k==="schwer")mul=[2,8,13]}
  if(k==="abstand"){n=4;g=[1,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0]}
  if(k==="stapel")g=[2,0,1,0,1,2,1,2,0];if(k==="farben")g=[1,0,3,3,1,0,0,3,1];
  if(k==="eigen"){tp=[[7,V],[3,V],[9,V]];lf=[[4,V],[8,V],[2,V]]}if(k==="gegen"){tp=[[1,V],["−2",B],[3,V]];lf=[[1,V],[2,V],["−3",B]]}
  if(k==="geheim"){tp=[[2,V],["?",Y],[1,V]];lf=[["?",Y],[3,V],[1,V]]}if(k==="verdeckt"){bt=[[5,Y],["?",D],[3,Y]];rt=[["?",D],[5,Y],[3,Y]]}
  if(k==="geheimlast"){tp=[["?",Y],[1,V],[3,V]];lf=[[2,V],["?",Y],[1,V]];mul=[2,3,7]}if(k==="gegenlast"){tp=[[7,V],["−4",B],[9,V]];lf=[["−8",B],[5,V],[2,V]];mul=[0,5,7]}if(k==="turmlast"){g=[1,2,0,0,1,2,2,0,1];mul=[1,3,8]}
  const x0=tp?1.05:0,W=n+(tp||bt?1.05:0),a=W+.5;let s="",q=0;
  g.forEach((v,i)=>{const o=mul.includes(i)?'<circle r=".45" fill="none" stroke="var(--gwg)" stroke-width=".05" stroke-dasharray=".1 .076"/>':"",t=v?weightS(v+1===4?4:v+1,{mini:1,two:k==="farben"}):'<circle r=".13" fill="none" stroke="var(--gwo)" stroke-width=".06"/>';
    s+='<g transform="translate('+(x0+i%n+.5)+" "+(x0+(i/n|0)+.5)+')">'+o+(v&&anim?'<g class="lo" style="--w:'+(.35+q++*.16).toFixed(2)+'s">'+t+"</g>":t)+"</g>"});
  const row=(A,f)=>A&&A.forEach(([t,c],i)=>{const[x,y]=f(i);s+=gt(x,y,t,.62,c)});row(tp,i=>[x0+i+.5,.5]);row(lf,i=>[.5,x0+i+.5]);row(bt,i=>[i+.5,n+.55]);row(rt,i=>[n+.55,i+.5]);
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 70 70" class="gw mini"><g transform="scale('+gf(70/a)+') translate(.25 .25)">'+s+"</g></svg>"}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","eigen","stapel","verdeckt","farben","gegen","abstand","geheim","schwer"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"gw-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=GW.gen(m,szOf(m,"mittel"),"mittel",h>>>0);if(p)p.day=k;return p}
// ---- Ways to fill a line ----
// All combinations of weights that give the sum, as [text, still possible]; the same numbers count once.
// k: 2 or 4 = only this colour. Returns {a, n: number still possible}
function waysOf(p,i,k,st){const seen=new Map(),[w,h]=p.size,row=i<h,o=w*h+(row?0:w),H=(row?p.hc:p.hr)||[],W=row?p.cw:p.rw,l=lineOf(p,i,st),s=k===4?l.s2:l.s,n=l.c.length,gap=p.mode==="abstand",st2=has(p.mode,"stapel"),
    given=H.filter(j=>st[o+j]).map(j=>st[o+j]),free=H.filter(j=>!st[o+j]),rest=H.map(j=>W[j]).filter(x=>!given.includes(x)),fl=W.map((x,j)=>H.includes(j)?st[o+j]||0:x);
  // Numbers the player has entered twice or wrongly leave no way to spread the rest
  const base=free.length?GW.fills((()=>{const z=fl.slice();free.forEach((j,q)=>z[j]=rest[q]);return z})(),free):[fl];
  if(rest.length!==free.length)return{a:[],n:0,dup:true};
  for(const w0 of base){const ww=w0.map((x,j)=>p.mul&&p.mul.includes(l.c[j])?2*x:x),lo=new Array(n+1).fill(0),hi=new Array(n+1).fill(0),mx=st2?2:1;
    for(let j=n-1;j>=0;j--){lo[j]=lo[j+1]+Math.min(0,ww[j]);hi[j]=hi[j+1]+Math.max(0,ww[j]*mx)}
    const go=(j,a,v,fit)=>{if(a+lo[j]>s||a+hi[j]<s)return;if(j===n){const t=v.map((x,q)=>[w0[q],x*(p.mul&&p.mul.includes(l.c[q])?2:1)]).filter(x=>x[1]).sort((x,y)=>(x[0]<0)-(y[0]<0)||Math.abs(x[0])-Math.abs(y[0])),key=t.map(x=>x.join("x")).join();if(!seen.has(key))seen.set(key,[t,fit]);else if(fit)seen.get(key)[1]=true;return}
      for(let x=0;x<=mx;x++){if(gap&&x&&j&&v[j-1])continue;const c=st[l.c[j]],f=k?(x?c===0||c===k:c!==k):c===0||valOf(c)===x||st2&&c===2&&x===2;if(!fit&&!f&&seen.size>400)continue;go(j+1,a+x*ww[j],[...v,x],fit&&f)}};go(0,0,[],true)}
  const a=[...seen.values()].map(([t,f])=>[t.length?t.map(([x,m],q)=>(q?x<0?" − ":" + ":x<0?"−":"")+(m>1?m+"·":"")+Math.abs(x)).join(""):$t("nichts"),f,t.length]).sort((x,y)=>y[1]-x[1]||x[2]-y[2]);
  return{a,n:a.filter(x=>x[1]).length}}
