// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Nie drei gleiche Zahlen nebeneinander"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  gleich:{n:$t("Gleich, ungleich"),d:$t("Zeichen zwischen den Feldern helfen"),r:$t("Bei = sind die beiden Felder gleich, bei ≠ sind sie verschieden. Dafür stehen nur ganz wenige Zahlen da.")},
  gatter:{n:$t("Logikgatter"),d:$t("Drei Felder rechnen UND, ODER, XOR"),r:$t("In jedem Rahmen ergeben die ersten beiden Felder das dritte. UND: Es ist 1, wenn beide 1 sind. ODER: Es ist 1, wenn mindestens eines 1 ist. XOR: Es ist 1, wenn genau eines 1 ist.")},
  rechnen:{n:$t("Binär rechnen"),d:$t("Zwei Binärzahlen ergeben die Summe"),r:$t("In jedem Rahmen stehen zwei Binärzahlen untereinander. Ihre Stellen zählen 4, 2 und 1, also ist 101 eine 5. Zusammen ergeben sie die Zahl in der Ecke.")},
  wechsel:{n:$t("Wechsel"),d:$t("Der Rand zählt, wie oft die Zahl wechselt"),r:$t("Die Zahl am Rand sagt, wie oft in dieser Reihe von 0 auf 1 oder von 1 auf 0 gewechselt wird. 110010 hat drei Wechsel.")},
  randlos:{n:$t("Randlos"),d:$t("Am Rand geht es gegenüber weiter"),r:$t("Rechts außen geht es links weiter, und unten geht es oben weiter. Auch über den Rand hinweg stehen nie drei gleiche Zahlen nebeneinander.")},
  bloecke:{n:$t("Speicherblöcke"),d:$t("Auch jeder Block ist ausgeglichen"),r:$t("Kräftige Linien teilen das Raster in Blöcke. Auch in jedem Block stehen gleich viele Nullen und Einsen.")},
  fehler:{n:$t("Bitfehler"),d:$t("In jeder Zeile ist eine Zahl falsch"),r:$t("Viele Zahlen stehen schon da, aber in jeder Zeile ist genau eine davon falsch. Finde sie und drehe sie mit einem Tipp um. In den Spalten kann es keine, eine oder mehrere falsche geben.")},
  waben:{n:$t("Waben"),d:$t("Sechsecke mit Reihen in drei Richtungen"),r:$t("Die Reihen laufen in drei Richtungen, und in keiner stehen drei gleiche Zahlen direkt hintereinander. Hat eine Reihe eine ungerade Zahl von Feldern, kommt eine der beiden Zahlen genau einmal mehr vor. Zwei gleiche Reihen sind hier erlaubt.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Mit Zeichen"),["gleich","gatter"]],[$t("Mit Zahlen"),["rechnen","wechsel"]],[$t("Anderes Feld"),["randlos","bloecke"]],[$t("Ganz anders"),["fehler","waben"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein"),w:6},mittel:{n:$t("Mittel##Größe"),w:8},gross:{n:$t("Groß"),w:10},mega:{n:$t("Mega"),w:12}},SZK=["klein","mittel","gross","mega"];
// Side of the board; Waben: side of the big hexagon (19, 37, 61, 91 cells)
const szOf=(m,z)=>m==="waben"?SZK.indexOf(z)+3:SZ[z].w,cellsOf=(m,n)=>m==="waben"?3*n*(n-1)+1:n*n;
const dimTx=p=>p.mode==="waben"?$t("{n} Waben",{n:p.sol.length}):p.n+"×"+p.n,szTx=(m,z)=>m==="waben"?String(cellsOf(m,szOf(m,z))):SZ[z].w+"×"+SZ[z].w;
// ---- State: one number per cell. 0 open, 1 the one, 2 the zero, +4 while it is only a guess. Given digits are not in it;
// in Bitfehler a given digit that was turned has its new value there ----
const digit=s=>s?(s&3)===1?1:0:null,valAt=(p,st,i)=>st[i]?digit(st[i]):p.giv[i],stOf=d=>d===1?1:2;
// Solved state
const solSt=p=>p.sol.map((x,i)=>p.giv[i]===x?0:stOf(x));
// ---- Drawing. One cell is one unit wide; HD: room for the edge at the top and on the left ----
const bf=x=>+(+x).toFixed(3),bt=(x,y,t,s,c)=>'<text class="bnt" x="'+bf(x)+'" y="'+bf(y+s*.355)+'" font-size="'+s+'" fill="'+c+'">'+t+"</text>";
const isH=p=>p.mode==="waben",HD=p=>isH(p)?0:p.mode==="wechsel"?.86:.74,EC=p=>p.mode==="wechsel"?.37:.31,dimOf=p=>isH(p)?[2*p.n-1,(2*p.n-2)*.866+1.155]:[p.n+HD(p),p.n+HD(p)];
const posOf=(p,c)=>{const C=BN.fr(p.mode,p.n).C[c],h=HD(p);return isH(p)?[C.x+.5,C.y*.866+.577]:[h+C.x+.5,h+C.y+.5]};
const hexP=r=>"M"+[0,1,2,3,4,5].map(i=>bf(r*Math.sin(i*Math.PI/3))+" "+bf(-r*Math.cos(i*Math.PI/3))).join("L")+"Z";
// The digits (Jo, 2026-12-30): 1 is a bar with a hint of a one at the top, 0 a ring. k: "t" guess, "e" part of three equal ones
const bit=(v,k)=>{const c=k==="e"?"var(--bne)":k==="t"?"var(--bns)":v?"var(--bn1)":"var(--bn0)",w=k==="m"?.045:0;
  return v?'<path d="M-.13-.1L.012-.195" fill="none" stroke="'+c+'" stroke-width="'+(.074+w)+'" stroke-linecap="round"/><path d="M.012-.19V.19" fill="none" stroke="'+c+'" stroke-width="'+(.098+w)+'" stroke-linecap="round"/>':'<circle r=".19" fill="none" stroke="'+c+'" stroke-width="'+(.064+w)+'"/>'};
// Signs of the variants in a calm colour of their own, so that blue stays the colour of the guesses
const eqS=(x,y,e,k,bad)=>{const c=bad?"var(--bne)":"var(--bnz)";return'<g transform="translate('+bf(x)+" "+bf(y)+") scale("+k+')"><circle r=".17" fill="var(--bnb)" stroke="'+c+'" stroke-width=".035"/><path d="M-.085-.04h.17M-.085 .045h.17'+(e?"":"M-.055 .105L.055-.1")+'" stroke="'+c+'" stroke-width=".042" stroke-linecap="round"/></g>'};
const pill=(x,y,t,s,w,bad)=>{const c=bad?"var(--bne)":"var(--bnz)";w=w||Math.max(.36,t.length*s*.68+.14);return'<rect x="'+bf(x-w/2)+'" y="'+bf(y-s*.68)+'" width="'+bf(w)+'" height="'+bf(s*1.36)+'" rx="'+bf(s*.6)+'" fill="var(--bnb)" stroke="'+c+'" stroke-width=".035"/>'+bt(x,y,t,s,c)};
const GN={and:$t("UND"),or:$t("ODER"),xor:$t("XOR")};
const box3=(p,g,pad,m)=>{const[a,b]=posOf(p,g[0]),[c,d]=posOf(p,g[g.length-1]);return'<rect class="bnf" x="'+bf(a-pad)+'" y="'+bf(b-pad)+'" width="'+bf(c-a+2*pad)+'" height="'+bf(d-b+2*pad)+'" rx=".21" stroke-width="'+(m?.06:.04)+'"/>'};
// Cells that stand in three equal digits in a row
function triples(p,st){const T=new Set(),w=p.mode==="randlos";for(const{c}of BN.fr(p.mode,p.n).L){const n=c.length,v=c.map(i=>valAt(p,st,i));
  for(let j=0;j<(w?n:n-2);j++){const a=[j,(j+1)%n,(j+2)%n];if(v[a[0]]!=null&&v[a[0]]===v[a[1]]&&v[a[1]]===v[a[2]])a.forEach(k=>T.add(c[k]))}}return T}
// Full rows or columns that are equal, which is not allowed (third rule): Map from the line to the other one. Not in Waben
function twinsOf(p,st){const M=new Map();if(isH(p))return M;const S=new Map();BN.fr(p.mode,p.n).L.forEach((l,i)=>{const v=l.c.map(c=>valAt(p,st,c));if(v.includes(null))return;const k=l.k+v.join("");if(S.has(k)){M.set(i,S.get(k));M.set(S.get(k),i)}else S.set(k,i)});return M}
// Is line i filled and right by the rules that can be seen in it?
function lineOk(p,i,st,T,E){const q=lineNow(p,i,st);return !E.has(i)&&(p.mode!=="fehler"||q.L.k!=="r"||q.L.c.filter(c=>p.giv[c]!=null&&st[c]).length===1)&&q.z+q.e===q.n&&Math.abs(q.z-q.e)<=q.n%2&&!q.L.c.some(c=>T.has(c))&&(!p.chg||p.chg[i]==null||p.chg[i]===q.ch)}
// Zeros and ones of line i, how often the digit changes, and whether everything is filled
function lineNow(p,i,st){const L=BN.fr(p.mode,p.n).L[i],v=L.c.map(c=>valAt(p,st,c));return{L,n:v.length,z:v.filter(x=>x===0).length,e:v.filter(x=>x===1).length,ch:v.filter((x,j)=>j&&x!=null&&v[j-1]!=null&&x!==v[j-1]).length}}
// opt: u px per cell, won, err / hin: sets of cells, sel: line tapped at the edge, bad: mark what breaks a rule (setting; not in Bitfehler, where wrong digits are given), eg: 0 = no digit at the edge (setting), bare: no edge, m: small picture
function boardSVG(p,st,opt){opt=opt||{};const m=opt.m,u=opt.u||40,F=BN.fr(p.mode,p.n),n=p.n,hx=isH(p),h=HD(p),[W,H]=dimOf(p),mk=opt.bad&&!opt.won&&p.mode!=="fehler",T3=triples(p,st),EQ=twinsOf(p,st),T=mk?T3:new Set(),V=c=>valAt(p,st,c),lw=m?.05:.028,fw=m?.1:.065;let s="",e="";
  const at=(c,t)=>{const[x,y]=posOf(p,c);return'<g transform="translate('+bf(x)+" "+bf(y)+')">'+t+"</g>"},full=c=>c.every(i=>V(i)!=null);
  // Cells of the given digits: a very light ground (Jo, 2026-12-30: as subtle as possible)
  F.C.forEach((_,i)=>{if(p.giv[i]!=null&&!m)s+=at(i,hx?'<path class="bng" d="'+hexP(.56)+'"/>':'<rect class="bng" x="-.5" y="-.5" width="1" height="1"/>')});
  if(hx)F.C.forEach((_,i)=>s+=at(i,'<path d="'+hexP(.577)+'" fill="none" stroke="var(--bnl)" stroke-width="'+(m?.05:.03)+'"/>'));
  else{let d="";for(let a=1;a<n;a++)d+="M"+bf(h+a)+" "+h+"v"+n+"M"+h+" "+bf(h+a)+"h"+n;s+='<path d="'+d+'" stroke="var(--bnl)" stroke-width="'+lw+'"/>';
    s+='<rect id="bnr" x="'+h+'" y="'+h+'" width="'+n+'" height="'+n+'" fill="none" stroke="var(--bnw)" stroke-width="'+fw+'"'+(p.mode==="randlos"?' stroke-dasharray="'+(m?".3 .2":".26 .24")+'" stroke-dashoffset=".13"':' rx=".06"')+"/>";
    if(p.blk){d="";F.C.forEach((c,i)=>{if(c.x<n-1&&p.blk[i]!==p.blk[i+1])d+="M"+bf(h+c.x+1)+" "+bf(h+c.y)+"v1";if(c.y<n-1&&p.blk[i]!==p.blk[i+n])d+="M"+bf(h+c.x)+" "+bf(h+c.y+1)+"h1"});s+='<path d="'+d+'" stroke="var(--bnw)" stroke-width="'+fw+'" stroke-linecap="round"/>'}}
  if(opt.sel!=null){const c=F.L[opt.sel].c,[a,b]=posOf(p,c[0]),[x,y]=posOf(p,c[c.length-1]);s+='<rect x="'+bf(a-.47)+'" y="'+bf(b-.47)+'" width="'+bf(x-a+.94)+'" height="'+bf(y-b+.94)+'" rx=".2" fill="none" stroke="var(--bnk)" stroke-width=".05"/>'}
  for(const g of p.gat||[])s+=box3(p,g.c,.45,m);for(const g of p.sum||[])s+=box3(p,g.c,.46,m);
  F.C.forEach((_,i)=>{const v=V(i),q=st[i];let t="";if(v!=null){const fl=p.giv[i]!=null&&q;t='<g class="bnc'+(opt.anim?" lo":"")+'"'+(opt.anim?' style="--w:'+(.3+i*.07).toFixed(2)+'s"':"")+">"+bit(v,T.has(i)?"e":q>3?"t":m?"m":"")+"</g>";if(fl)t+='<circle cx=".34" cy="-.34" r="'+(m?.15:.115)+'" fill="var(--bne)" stroke="var(--bnb)" stroke-width=".04"/>'}
    if(opt.hin&&opt.hin.has(i))t+='<rect class="ahi" x="-.44" y="-.44" width=".88" height=".88" rx=".2" stroke-width=".05"/>';if(opt.err&&opt.err.has(i))t+='<rect class="aer" x="-.44" y="-.44" width=".88" height=".88" rx=".2" stroke-width=".055"/>';if(t)s+=at(i,t)});
  const mid=(a,b)=>{const[x,y]=posOf(p,a),[X,Y]=posOf(p,b);return[(x+X)/2,(y+Y)/2,y===Y]};
  for(const g of p.sig||[]){const[x,y]=mid(g.a,g.b);s+=eqS(x,y,g.e,m?1.35:1,mk&&full([g.a,g.b])&&(V(g.a)===V(g.b))!==g.e)}
  for(const g of p.gat||[]){const bad=mk&&full(g.c)&&BN.GATE[g.t](V(g.c[0]),V(g.c[1]))!==V(g.c[2]),[x,y,row]=mid(g.c[0],g.c[1]),[X,Y]=mid(g.c[1],g.c[2]);s+=pill(x,row?y-.44:y,GN[g.t],m?.36:.24,0,bad)+eqS(X,Y,1,m?1.2:.95,bad)}
  for(const g of p.sum||[]){const b=g.c.map(V),bad=mk&&full(g.c)&&4*(b[0]+b[3])+2*(b[1]+b[4])+b[2]+b[5]!==g.s,[x,y]=posOf(p,g.c[0]);s+=pill(x-.22,y-.42,String(g.s),m?.5:.33,m?.75:.5,bad)}
  // Edge: the number of changes, or a point per line: green = finished (the green of Schiffe; Jo, 2026-12-30), red = breaks a rule, a digit in a ring = only this one is still missing.
  // Every item stands in a group of its own, so stick() can keep it in view on the enlarged board
  if(h&&!opt.bare){if(!m)e+=["l","t","tl"].map(d=>'<rect class="eb" data-s="'+d+'" x="0" y="0" width="'+(d==="t"?W:h)+'" height="'+(d==="l"?H:h)+'"/>').join("");
    F.L.forEach((l,i)=>{const q=lineNow(p,i,st),r=l.k==="r",fu=q.z+q.e===n,over=mk&&Math.max(q.z,q.e)>n/2,ok=lineOk(p,i,st,T3,EQ),gr=ok&&!m?'<circle r=".27" fill="var(--okt)"/>':"";let t="";
      if(p.mode==="wechsel"){const c=p.chg[i];if(c==null)return;const bad=mk&&(EQ.has(i)||fu&&q.ch!==c||q.ch>c);t=(gr?gr.replace(".27",".33"):"")+bt(0,0,c,m?.6:.5,bad?"var(--bne)":ok?"var(--okn)":"var(--bn0)")}
      else if(m)return;else if(ok)t=gr+'<circle r=".135" fill="var(--okn)"/>';else if(over||mk&&fu)t='<circle r=".135" fill="var(--bne)"/>';
      else if(!fu&&(q.z===n/2||q.e===n/2)&&p.mode!=="fehler"&&opt.eg!==0)t='<circle r=".25" fill="none" stroke="var(--bn2)" stroke-width=".04"/>'+bt(0,0,q.z===n/2?1:0,.36,"var(--bn2)");
      else t='<circle r=".085" fill="var(--bnh)"/>';
      e+='<g class="ei" data-s="'+(r?"l":"t")+'" data-i="'+l.i+'" transform="translate('+bf(r?EC(p):h+l.i+.5)+" "+bf(r?h+l.i+.5:EC(p))+')">'+t+"</g>"})}
  const o=m?.12:0;return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[-o*u,-o*u,(W+2*o)*u,(H+2*o)*u].map(bf).join(" ")+'" class="bn'+(m?" mini":"")+'"'+(m?' width="70" height="70"':"")+'><g transform="scale('+u+')">'+s+e+"</g></svg>"}
// Small pictures of the types, for the list, the start screen (anim: one digit after another) and the high scores. "ab" are digits of the player, "10" given ones
function miniP(k){const n=k==="waben"?2:4,p={mode:k,n,giv:[],sol:[]},Q=s=>[...s.replace(/ /g,"")].map(c=>c==="."?0:stOf(+c));let v;
  if(k==="waben")v=Q("1 0 0 1 0 . 1");else v=Q("10.0 01.0 .0.1 1.01");
  if(k==="gleich"){v=Q("10.. .1.. .100 ..1.");p.sig=[{a:0,b:1,e:false},{a:5,b:9,e:true},{a:10,b:11,e:true},{a:10,b:14,e:false}]}
  if(k==="gatter"){v=Q("101. .... .... .110");p.gat=[{c:[0,1,2],t:"or"},{c:[13,14,15],t:"xor"}]}
  if(k==="rechnen"){v=Q("101. 010. ..1. .0..");p.sum=[{c:[0,1,2,4,5,6],s:7}]}
  if(k==="wechsel"){v=Q("1010 0..1 .1.. ..0.");p.chg=[3,2,1,null,2,null,3,1]}
  if(k==="bloecke")p.blk=[0,0,1,1,0,1,1,2,0,3,2,2,3,3,3,2];
  if(k==="fehler"){v=Q("1001 0110 1010 0101");p.giv=v.map((x,i)=>[1,6,8,14].includes(i)?1-digit(x):digit(x));v=v.map((x,i)=>[1,6,8,14].includes(i)?x:0)}
  else p.giv=v.map(()=>null);
  return[p,v]}
function miniSVG(k,anim){if(k==="daily")k=dType(dKey());const[p,v]=miniP(k);return boardSVG(p,v,{m:1,u:14,anim,bare:k!=="wechsel"})}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","gleich","wechsel","bloecke","gatter","randlos","fehler","rechnen","waben"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"tk-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=BN.gen(m,szOf(m,"mittel"),"mittel",h>>>0);if(p)p.day=k;return p}
